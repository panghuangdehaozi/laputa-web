import * as T from 'three'
import {v,polar,PI,TAU,cos,sin,rng,max,min} from './造型.js'
export const alleyCracks=[]
// Flags are cut along the actual arc of each street. The near edge is
// shorter than the far edge and stones meet their neighbours at one radial
// joint. A continuous, recessed bed of mortar carries the smallest chips.
export function causeways(W){
 const wear=rng(777155),scuff=rng(377323)
 alleyCracks.length=0
 function flag(p00,p01,p11,p10,top,age){
    // Walk around the crown in +Z, +X, -Z, -X order.
    const corners=[p00,p01,p11,p10]
    const verts=[],index=[],ring=[]
    const grain=[],du=scuff(.024,.972),dv=scuff(.024,.972)
    const grainK=.642,grainD=.267
    function vertex(p,y=p.y){
       verts.push(p.x,y,p.z)
       grain.push((p.x+grainD*p.z)*grainK+du,(p.z-grainD*p.x)*grainK+dv)
    }
    const pivot=p00.clone().lerp(p11,.5)
    const twist=wear(-.0027,.0024),roll=wear(-.0016,.0026)
    const damage=wear()<.069*age
    for(let [j,p] of corners.entries()){
       const broken=wear()<.162*age
       const s=broken?wear(.008,.027):wear(.0017,.0072)
       const h=top-(broken?wear(.0007,.0023):.0005)+twist*(p.x-pivot.x)+roll*(p.z-pivot.z)
       for(let q of [corners[(j+3)%4],corners[(j+1)%4]]){
          const a=p.clone().lerp(q,min(.35,wear(.681,1.231)*s/p.distanceTo(q)))
          a.y=h
          ring.push(a)
       }
    }
    pivot.y=top+(damage?-.001:.0004)
    vertex(pivot)
    for(let a of ring)vertex(a.clone().lerp(pivot,.039))
    for(let a of ring)vertex(a,a.y-.00134)
    for(let k=0;k<8;k++){
       const i=k+1,j=(k+1)%8+1
       index.push(0,i,j,i,i+8,j,j,i+8,j+8)
       if(k%2===0||wear()>(age>.96?.159:.041))continue
       const a=ring[k],b=ring[(k+1)%8]
       const freq=.538*sin(a.x*2.714+a.z*1.561)+.463*cos(a.z*1.145+.782*a.x)
       if(freq>-.128&&a.distanceTo(b)>.048)alleyCracks.push([a,b,age>1.136?2:1])
    }
    // The dark return continues just inside the mortar. Keep a separate
    // vertex crease so the bevel lights independently from the riser.
    let start=verts.length/3
    for(let a of ring)vertex(a,a.y-.00134)
    for(let a of ring)vertex(a,top-.016)
    for(let k=0;k<8;k++){
       const i=start+k,j=start+(k+1)%8
       index.push(i,i+8,j,j,i+8,j+8)
    }
    const slab=W.raw(verts,index)
    slab.setAttribute('grainMap',new T.Float32BufferAttribute(grain,2))
    W.put(slab)
 }
 return (street,r,z0,z1,a0,a1,y,special)=>{
    const gap=wear(.00051,.00145),lo=z0+gap,hi=z1-gap
    const point=(a,z)=>polar(r+z,a,0)
    flag(point(a0,lo),point(a0,hi),point(a1,hi),point(a1,lo),y,special)
 }
}
