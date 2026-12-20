import * as T from 'three'
// GPU boundary only. Geometry, contact tests and file export retain
// their float positions. Normalise the final normals and use a compact UV
// format only where it preserves sub-texel precision or encodes leaf veins.
export function forDisplay(root){
 for(const o of root.children){
    const g=o.geometry,N=g.attributes.normal,uv=g.attributes.uv
    if(N?.array instanceof Float32Array){
       const a=N.array,out=new Int8Array(a.length)
       for(let i=0;i<a.length;i++){
          const v=a[i]
          out[i]=v>=1?127:v<=-1?-127:Math.round(v*127)
       }
       g.setAttribute('normal',new T.BufferAttribute(out,3,true))
    }
    if(!uv||!(uv.array instanceof Float32Array))continue
    const a=uv.array
    let i=0
    while(i<a.length&&a[i]===0)i++
    if(i===a.length){
       g.setAttribute('uv',new T.BufferAttribute(new Uint8Array(i),2,true))
       continue
    }
    if(o.userData.surface==='frond'&&o.userData.foliage){
       const b=new T.Float16BufferAttribute(a.length,2)
       for(let j=i;j<a.length;j++)b.array[j]=T.DataUtils.toHalfFloat(a[j])
       g.setAttribute('uv',b)
       continue
    }
    let j=i
    while(j<a.length&&a[j]>=0&&a[j]<=1)j++
    if(j===a.length){
       const b=new Uint16Array(a.length)
       for(j=i;j<a.length;j++)b[j]=Math.round(a[j]*65535)
       g.setAttribute('uv',new T.BufferAttribute(b,2,true))
    }
 }
 return root
}

// Relinquish the typed arrays at each boundary. Only the small hierarchy
// and material labels are cloned during a transfer.
export function pack(group,flowers){
 const buffers=new Set()
 const pieces=group.children.map(mesh=>{
   const g=mesh.geometry
   const attributes=Object.entries({...g.attributes,index:g.index}).map(([key,a])=>{
      buffers.add(a.array.buffer)
      return [key,a.array,a.itemSize,a.normalized,!!a.isFloat16BufferAttribute]
   })
   return {
     attributes,box:[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()],
     sphere:g.boundingSphere&&[...g.boundingSphere.center.toArray(),g.boundingSphere.radius],
     name:mesh.name,data:mesh.userData,cast:mesh.castShadow,receive:mesh.receiveShadow,order:mesh.renderOrder
   }
 })
 return [{pieces,name:group.name,data:group.userData,flowers},Array.from(buffers)]
}
export function recover({pieces,name,data}){
 const root=new T.Group()
 root.name=name;root.userData=data
 for(const q of pieces){
    const g=new T.BufferGeometry()
    for(let [id,array,dim,normalized,half] of q.attributes){
       const a=half?new T.Float16BufferAttribute(array.byteLength===array.buffer.byteLength?array.buffer:array,dim):
          new T.BufferAttribute(array,dim,normalized)
       if(id==='index')g.setIndex(a)
       else g.setAttribute(id,a)
    }
    g.boundingBox=new T.Box3(new T.Vector3().fromArray(q.box),new T.Vector3().fromArray(q.box,3))
    if(q.sphere)g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(q.sphere),q.sphere[3])
    const o=new T.Mesh(g)
    o.name=q.name;o.userData=q.data
    o.receiveShadow=q.receive;o.castShadow=q.cast;o.renderOrder=q.order
    root.add(o)
 }
 return root
}
