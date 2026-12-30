import {measureBounds} from './包围.js'
import * as T from 'three'
import {v} from './造型.js'
// Statically coloured small objects. GLB and WebGL share the exact same
// vertices. In particular no window, piece of garden equipment or flower
// depends on a custom fragment shader to have a silhouette.
export function colored(owner,title){
 const batches=new Map(),n=v(),origin=[0,0]
 let current,previous
 function get(id){
   if(current&&previous===id)return current
   previous=id
   current=batches.get(id)
   if(!current){
      current={ps:[],ns:[],uv:[],cs:[],ii:[]}
      batches.set(id,current)
   }
   return current
 }
 const byte=x=>Math.min(255,Math.max(0,Math.round(x*255)))
 function vert(id,P,N,c,uv=origin){
   const batch=get(id),i=batch.ps.length/3
   batch.ps.push(P.x,P.y,P.z)
   n.copy(N).normalize()
   if(n.lengthSq()<.5)n.set(0,1,0)
   batch.ns.push(n.x,n.y,n.z);batch.uv.push(uv[0],uv[1])
   batch.cs.push(byte(c[0]),byte(c[1]),byte(c[2]))
   return i
 }
 function tri(id,a,b,c){
    const {ps,ii}=get(id)
    // Keep the area test in the original double precision. More
    // than a million small faces share this path at the harbour.
    const i=3*a,j=3*b,k=3*c
    const x=ps[i],y=ps[i+1],z=ps[i+2]
    const u=ps[j]-x,v=ps[j+1]-y,w=ps[j+2]-z
    const l=ps[k]-x,m=ps[k+1]-y,n=ps[k+2]-z
    const dx=v*n-w*m,dy=w*l-u*n,dz=u*m-v*l
    if(dx*dx+dy*dy+dz*dz<1.e-19)return
    ii.push(a,b,c)
 }
 function face(id,points,rgb,uvs,normal){
    const [A,B,C]=points,N=normal||B.clone().sub(A).cross(C.clone().sub(A)).normalize()
    const idx=points.map((p,k)=>vert(id,p,N,Array.isArray(rgb[0])?rgb[k]:rgb,uvs?.[k]))
    for(let j=1;j<=idx.length-2;j++)tri(id,idx[0],idx[j],idx[j+1])
 }
 // Seal an independent part only after its last vertex edit. Keep the
 // scratch arrays local to that part, including double-precision positions
 // for triangle rejection. Indices in the final mesh stay in authored order.
 function seal(id){
    const b=get(id),base=b.coords||0,from=b.count||0
    const ii=new Uint32Array(b.ii)
    for(let j=0;j<ii.length;j++)ii[j]+=base/3
    const parts=(b.parts??=[])
    parts.push({ps:new Float32Array(b.ps),ns:new Float32Array(b.ns),
       cs:new Uint8Array(b.cs),uv:new Float32Array(b.uv),ii})
    b.coords=base+b.ps.length
    b.count=from+ii.length
    b.ps.length=b.ns.length=b.cs.length=b.uv.length=b.ii.length=0
    return {base,from,to:b.count}
 }
 // At a house or flower-bed boundary no later face references these
 // vertices. Start sealing only once a real triangle already needs
 // Uint32 indices, so smaller batches keep Three's original index type.
 function finishPiece(){
    for(const [id,b] of batches){
       if(b.ps.length<3*16384)continue
       if(b.parts||b.ii[b.ii.length-1]>=65535)seal(id)
    }
 }
 function commit(root){
    for(const [id,b] of batches){
       const {parts}=b
       if(parts&&b.ps.length)seal(id)
       if(!b.ii.length&&!b.count)continue
       // The attribute constructors take an ArrayBuffer without copying it.
       function data(key){
          if(!parts)return b[key]
          const Type=parts[0][key].constructor
          const array=new Type(parts.reduce((n,q)=>n+q[key].length,0))
          let start=0
          for(const q of parts){array.set(q[key],start);start+=q[key].length}
          return array.buffer
       }
       const g=new T.BufferGeometry()
       g.setAttribute('position',new T.Float32BufferAttribute(data('ps'),3))
       g.setAttribute('normal',new T.Float32BufferAttribute(data('ns'),3))
       g.setAttribute('uv',new T.Float32BufferAttribute(data('uv'),2))
       g.setAttribute('color',new T.Uint8BufferAttribute(data('cs'),3,true))
       g.setIndex(parts?new T.Uint32BufferAttribute(data('ii'),1):b.ii)
       measureBounds(g)
       const o=new T.Mesh(g)
       o.name=owner+'_'+id;o.userData={title,source:owner,surface:id,painted:true}
       o.castShadow=true;o.receiveShadow=true
       root.add(o)
    }
    batches.clear()
    current=previous=undefined
 }
 return {get,vert,tri,face,seal,finishPiece,commit}
}
