import {Plane,Vector3} from 'three'
import {causeway,hilltop,observatory,watchSteps,crest} from './水系.js'

// Only the rectangular stair and three arches connect the lookout
// with the outside. Enclose each arch in an oversized rectangle at
// the inner face, so the test never clips its bevel or the sky.
export function lookoutView(){
 const [x,z]=hilltop(),c=Math.cos(causeway),s=Math.sin(causeway)
 const base=observatory.base
 const point=(u,t,y)=>{
    const [X,Z]=hilltop(u,t)
    return new Vector3(X,y,Z)
 }
 const apertures=[],visible=[]
 function opening(u,t,a,width,door=false){
    const corner=(k,h)=>point(u+k*width*Math.cos(a),t-k*width*Math.sin(a),base+h)
    const edges=[corner(-1,-.026),corner(1,-.026),corner(1,.403),corner(-1,.403)]
    const planes=edges.map(()=>new Plane())
    // Rays exiting the stair also have to clear the last stone tread.
    const top=k=>point(u+k,watchSteps.z,crest-.052)
    const left=door&&top(-1),right=door&&top(1)
    const centre=corner(0,.2)
    if(door)planes.push(new Plane())
    apertures.push((eye,frustum)=>{
       // Skip the near plane. A close camera can see through an
       // aperture even when the inner face is behind the near cut.
       for(let j=0;j<4;j++){
          const p=frustum.planes[j]
          if(edges.every(v=>p.distanceToPoint(v)<-.002))return
       }
       for(let j=0;j<4;j++){
          const p=planes[j].setFromCoplanarPoints(eye,edges[j],edges[(j+1)%4])
          if(p.distanceToPoint(centre)<0)p.negate()
       }
       if(door&&planes[4].setFromCoplanarPoints(eye,left,right).normal.y<0)planes[4].negate()
       visible.push(planes)
    })
 }
 opening(watchSteps.u,.47,0,.305,true)
 for(let i=1;i<=3;i++){
    const a=(i+.5)*Math.PI/16
    opening(2.69*Math.sin(a),2.69*Math.cos(a),a,i===2?.226:.20)
 }
 function update(eye,frustum){
    const h=eye.y-base
    if(h<.01||h>.373)return false
    const dx=eye.x-x,dz=eye.z-z
    if(dx*dx+dz*dz>2.54**2)return false
    const u=dx*c-dz*s,t=dx*s+dz*c
    if(t<.56||u<.61||u>1.86)return false
    visible.length=0
    for(const set of apertures)set(eye,frustum)
    return true
 }
 function hides(box){
    const l=box.min,h=box.max
    // Keep the entire tower, its ivy and both ends of the stair.
    if(l.x<x+3.6&&h.x>x-3.6&&l.z<z+3.6&&h.z>z-3.6)return false
    next:for(let i=0;i<visible.length;i++){
       const planes=visible[i]
       for(let j=0;j<planes.length;j++){
          const p=planes[j],n=p.normal
          if(n.x*(n.x>0?h.x:l.x)+n.y*(n.y>0?h.y:l.y)+n.z*(n.z>0?h.z:l.z)+p.constant<-.001)continue next
       }
       return false
    }
    return true
 }
 return {update,hides}
}
