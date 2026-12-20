import * as T from 'three'
// Relinquish the typed arrays at each boundary. Only the small hierarchy
// and material labels are cloned during a transfer.
export function pack(group,flowers){
 const buffers=new Set()
 const pieces=group.children.map(mesh=>{
   const g=mesh.geometry
   const attributes=Object.entries({...g.attributes,index:g.index}).map(([key,a])=>{
      buffers.add(a.array.buffer)
      return [key,a.array,a.itemSize,a.normalized]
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
    for(let [id,array,dim,normalized] of q.attributes){
       const a=new T.BufferAttribute(array,dim,normalized)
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
