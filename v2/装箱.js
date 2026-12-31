import * as T from 'three'
import {compass,aircraftScale} from './停机坪.js'

// Keep the full stamped surfaces in the export. Only the display copy
// gets extra index ranges. Merge subpixel samples on the same rigid part,
// never across a wing hinge, a piston, glass or a different paint finish.
function reduceFrame(o){
 const g=o.geometry,{position,color,joint}=g.attributes
 const indices=g.index.array,p=position.array,c=color.array,N=g.attributes.normal.array
 const fwd=new T.Vector3(Math.sin(compass.yaw),0,Math.cos(compass.yaw))
 const remap=new Uint32Array(position.count)
 const temp=new indices.constructor(o.userData.limit)
 function reduce(count,pitch){
    const points=new Map()
    remap.fill(0)
    function vertex(i){
       if(remap[i])return remap[i]-1
       const j=3*i
       const x=p[j]-compass.x,y=p[j+1]-compass.y,z=p[j+2]-compass.z
       // Closely spaced plates at the intake must stay in front of the
       // cowling. Even at distance keep the ribs deeper than one cell.
       const cell=x*fwd.x+z*fwd.z>.144*aircraftScale ? .00053 : pitch
       const a=Math.round(x/cell),b=Math.round(y/cell),d=Math.round(z/cell)
       const shade=(c[j]>>5)*16+(c[j+1]>>6)*4+(c[j+2]>>6)
       // Opposite sides of a tube may fit inside the same cell.
       // Partition by normal octant to retain a continuous cross section.
       const sector=(N[j]>0?1:0)+(N[j+1]>0?2:0)+(N[j+2]>0?4:0)
       const key=((((joint.array[i]*128+shade)*8+sector)*2048+a)*2048+b)*2048+d
       let v=points.get(key)
       if(v===undefined){points.set(key,i);v=i}
       remap[i]=v+1
       return v
    }
    let n=0
    for(let j=0;j<count;j+=3){
       const a=vertex(indices[j]),b=vertex(indices[j+1]),c=vertex(indices[j+2])
       if(a===b||b===c||a===c)continue
       temp[n++]=a;temp[n++]=b;temp[n++]=c
    }
    return temp.slice(0,n)
 }
 const mid=reduce(o.userData.limit,.00102),far=reduce(o.userData.far,.00267)
 const all=new indices.constructor(indices.length+mid.length+far.length)
 all.set(indices)
 all.set(mid,indices.length)
 all.set(far,indices.length+mid.length)
 o.userData.levels=[indices.length,mid.length,far.length]
 g.setIndex(new T.BufferAttribute(all,1))
 g.setDrawRange(0,indices.length)
}

// GPU boundary only. Geometry, contact tests and file export retain
// their float positions. Normalise the final normals and use a compact UV
// format only where it preserves sub-texel precision or encodes leaf veins.
export function forDisplay(root){
 for(const o of root.children){
    if(o.userData.source==='flapter'&&!o.userData.levels)reduceFrame(o)
    const g=o.geometry,N=g.attributes.normal,uv=g.attributes.uv
    if(N?.array instanceof Float32Array){
       const a=N.array,out=new Int8Array(a.length)
       // A Float32 times 127 fits exactly in a double. Offsetting by
       // half a unit before flooring keeps ties toward positive infinity,
       // including negative inputs. Signed zero packs to the same byte.
       for(let i=0;i<a.length;i++){
          const v=a[i]
          out[i]=v>=1?127:v<=-1?-127:Math.floor(v*127+.5)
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

// The web player reloads the scene after losing its WebGL context. Once an
// immutable attribute is on the GPU there is no need to keep its CPU copy.
// Keep every collision, airspace and animation input. Inspection/export
// paths deliberately retain the complete source geometry.
const pageTransfers=new WeakSet()
export function retirePaint(root){
 const releasable=new WeakSet()
 // Only a transferred page packet can give up ownership. A copy used
 // for export, a shared view, or a replacement attribute stays intact.
 const unique=pageTransfers.has(root)&&typeof ArrayBuffer.prototype.transfer==='function'
    ?new Set():null
 if(unique){
    const seen=new Set()
    for(const o of root.children){
       const g=o.geometry
       if(!g)continue
       for(const a of [g.index,...Object.values(g.attributes)]){
          const v=a?.array,b=v?.buffer
          if(!b)continue
          if(seen.has(b))unique.delete(b)
          else if(b instanceof ArrayBuffer&&!b.resizable&&v.byteLength===b.byteLength)unique.add(b)
          seen.add(b)
       }
    }
 }
 function uploaded(){
    const array=this.array
    this.array=null
    // bufferData has copied the bytes before Three calls onUpload.
    // Drop the backing store now instead of waiting for the next major
    // GC. A non-detachable buffer still takes the normal collection path.
    if(releasable.has(array)&&array.byteLength){
       try{array.buffer.transfer(0)}catch{}
    }
 }
 for(const o of root.children){
    const {source,surface,foliage}=o.userData,g=o.geometry
    if(!g||!g.boundingBox||!g.boundingSphere||source==='flapter'||source==='sentinel')continue
    // The walk grid and airspace skip these soft leaves. Only they
    // already drop CPU positions and indices on a successful upload.
    const leaves=foliage&&surface!=='bark'&&surface!=='loam'&&surface!=='planter'
    for(const name of ['normal','color','uv','position','index']){
       if(!leaves&&(name==='position'||name==='index'))continue
       const a=name==='index'?g.index:g.attributes[name]
       if(a?.usage===T.StaticDrawUsage&&!a.isInterleavedBufferAttribute){
          if(unique?.has(a.array?.buffer))releasable.add(a.array)
          a.onUpload(uploaded)
       }
    }
 }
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
export function recover({pieces,name,data},options){
 const root=new T.Group()
 if(options?.privatePaint)pageTransfers.add(root)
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
    if(q.data.levels)g.setDrawRange(0,q.data.levels[0])
    o.name=q.name;o.userData=q.data
    o.receiveShadow=q.receive;o.castShadow=q.cast;o.renderOrder=q.order
    root.add(o)
 }
 return root
}
