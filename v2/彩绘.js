import * as T from 'three'
import {v} from './造型.js'
// Statically coloured small objects. GLB and WebGL share the exact same
// vertices. In particular no window, piece of garden equipment or flower
// depends on a custom fragment shader to have a silhouette.
export function colored(owner,title){
 const batches=new Map(),p=v(),n=v(),ab=v(),ac=v(),normal=v()
 function get(id){
   if(!batches.has(id))batches.set(id,{ps:[],ns:[],uv:[],cs:[],ii:[]})
   return batches.get(id)
 }
 function vert(id,P,N,c,uv=[0,0]){
   const batch=get(id),i=batch.ps.length/3
   batch.ps.push(P.x,P.y,P.z)
   n.copy(N).normalize()
   if(n.lengthSq()<.5)n.set(0,1,0)
   batch.ns.push(n.x,n.y,n.z);batch.uv.push(uv[0],uv[1])
   for(let k=0;k<3;k++)batch.cs.push(Math.min(255,Math.max(0,Math.round(c[k]*255))))
   return i
 }
 function tri(id,a,b,c){
    const {ps,ii}=get(id)
    p.fromArray(ps,3*a);ab.fromArray(ps,3*b).sub(p);ac.fromArray(ps,3*c).sub(p)
    if(normal.crossVectors(ab,ac).lengthSq()<1.e-19)return
    ii.push(a,b,c)
 }
 function face(id,points,rgb,uvs,normal){
    const [A,B,C]=points,N=normal||B.clone().sub(A).cross(C.clone().sub(A)).normalize()
    const idx=points.map((p,k)=>vert(id,p,N,Array.isArray(rgb[0])?rgb[k]:rgb,uvs?.[k]))
    for(let j=1;j<=idx.length-2;j++)tri(id,idx[0],idx[j],idx[j+1])
 }
 function commit(root){
    for(let [id,{ps,ns,cs,uv,ii}] of batches){
       if(!ii.length)continue
       const g=new T.BufferGeometry()
       g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('normal',new T.Float32BufferAttribute(ns,3))
       g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Uint8BufferAttribute(cs,3,true))
       g.setIndex(ii);g.computeBoundingSphere();g.computeBoundingBox()
       const o=new T.Mesh(g)
       o.name=owner+'_'+id;o.userData={title,source:owner,surface:id,painted:true}
       o.castShadow=true;o.receiveShadow=true
       root.add(o)
    }
    batches.clear()
 }
 return {get,vert,tri,face,commit}
}
