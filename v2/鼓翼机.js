import * as T from 'three'
import {panels} from './航行/蒙皮.js'
import {rigging} from './航行/机架.js'
export {compass} from './停机坪.js'

// The pose on the wind rose is the shared bind pose. The viewer can use
// its world-space vertices for both the unmanned craft and the live one.
// Only the joint palette and draw range change when the pilot takes over.
export function land(root){
 const {parts,joints}=panels()
 const {bind}=rigging(joints)
 const normals=bind.map(m=>new T.Matrix3().getNormalMatrix(m))
 const p=new T.Vector3(),q=p.clone(),r=p.clone()
 for(const {surface,a,b,color,joint,uv,index,limit,far} of parts){
    for(let j=0;j<joint.length;j++){
       const offset=3*j,id=joint[j]
       p.fromArray(a,offset).applyMatrix4(bind[id]).toArray(a,offset)
       q.fromArray(b,offset).applyNormalMatrix(normals[id])
       if(q.lengthSq()<.5)q.set(0,1,0)
       q.toArray(b,offset)
    }
    // Collapsed caps of the turned parts have no area. Filter them
    // without reordering the detailed faces after the distance cutoff.
    let count=0,base=0,coarse=0
    for(let k=0;k<index.length;k+=3){
       const i0=index[k],i1=index[k+1],i2=index[k+2]
       p.fromArray(a,3*i0)
       q.fromArray(a,3*i1).sub(p)
       r.fromArray(a,3*i2).sub(p)
       if(q.cross(r).lengthSq()<1.e-19)continue
       index[count++]=i0;index[count++]=i1;index[count++]=i2
       if(k<limit)base=count
       if(k<far)coarse=count
    }
    const g=new T.BufferGeometry()
    for(const [name,array,n] of [['position',a,3],['normal',b,3],['color',color,3],['uv',uv,2],['joint',joint,1]])
       g.setAttribute(name,new T.BufferAttribute(array,n,name==='color'))
    g.setIndex(new T.BufferAttribute(index.subarray(0,count),1))
    g.computeBoundingSphere()
    g.computeBoundingBox()
    const o=new T.Mesh(g)
    o.name='flapter_'+surface
    o.userData={title:'庭院 · 停在罗盘上的鼓翼机',source:'flapter',surface,painted:true,limit:base,far:coarse}
    if(surface==='vessel')o.userData.joints=joints
    o.castShadow=o.receiveShadow=true
    root.add(o)
 }
}
