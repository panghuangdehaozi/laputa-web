import {V,tau,cloth} from '../旧城部件.js'
const {sin,cos,abs,floor,PI,min,max}=Math
const power=(t,a)=>Math.sign(t)*abs(t)**a
const mix=(a,d,t)=>a+(d-a)*t
// Sample the stitched leather and its thread on exactly the same triangles.
// The needle pierces the cushion at both ends of each short length of waxed
// linen. This also holds on the flanks where a flat projected seam would float.
function sewn(b,at,radii,p,color,n=72,m=42,shape=null){
 const [rx,ry,rz]=radii
 const vertex=(i,j)=>{
    let a=(j/m-.5)*PI,u=tau*i/n
    const f=power(cos(a),p)
    const q=V(at[0]+rx*power(sin(u),p)*f,at[1]+ry*power(sin(a),p),at[2]+rz*power(cos(u),p)*f)
    return shape?shape(q):q
 }
 b.patch(m,n,(u,v,j,i)=>vertex(i,j),color)
 return (az,y)=>{
   let a=n*(az-Math.floor(az)),h=m*(.5+Math.asin(power(min(1,max(-1,y)),1/p))/PI)
   let x=floor(a),z=min(m-1,floor(h)),du=a-x,dv=h-z
   // patch() uses the lower left to upper right diagonal.
   const A=vertex(x,z),D=vertex(x+1,z+1)
   const B=du>=dv?vertex(x+1,z):vertex(x,z+1)
   return A.multiplyScalar(1-max(du,dv)).addScaledVector(B,abs(du-dv)).addScaledVector(D,min(du,dv))
 }
}
function measure(curve,n=850){
 const distance=[0]
 let prev=curve(0)
 for(let i=1;i<=n;i++){
   const q=curve(i/n)
   distance.push(distance.at(-1)+prev.distanceTo(q))
   prev=q
 }
 return fraction=>{
   let lo=0,hi=n,goal=fraction*distance[n]
   while(hi-lo>1){
      let mid=(lo+hi)>>1
      if(distance[mid]<=goal)lo=mid
      else hi=mid
   }
   return (lo+(goal-distance[lo])/(distance[hi]-distance[lo]))/n
 }
}
function stitch(b,curve,normal,r,c){
 const path=[0,.22,.49,.78,1].map(t=>{
   const d=t===0||t===1?-r*1.06:sin(PI*t)*r*.86
   return curve(t).addScaledVector(normal,d)
 })
 b.tube(path,r,c,7,7)
}
// Cushion travel in the vehicle's unscaled coordinates. Empty leather
// recovers above the nominal seat. The pelvis and leather share this load.
const step=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const pulse=(x,w)=>Math.exp(-(x*x)/(w*w))
export function settleSeat(boy,impact=-10,empty=0){
 const u=impact-(boy?0:.031)
 const strike=step((u+.031)/.08)*(pulse(u-.139,.098)-.344*pulse(u-.357,.124)+.098*pulse(u-.621,.173))
 return empty*(boy?.022:.019)-(boy?.0115:.0101)*strike*(1-empty)
}
export function upholstery(n,boy,drop){
 const pan=n[boy?'panB':'panA']
 pan.scale.y=1+drop/.152
}
export function squab(b,cushion){
 const shell=sewn(b,[0,.006,-.036],[.254,.076,.179],.514,cushion,92)
 b.fine(()=>{
    const col=cloth(0xe8b77d)
    const path=(t,h=.716)=>shell(t,h)
    const count=79,length=measure(path)
    for(let j=0;j<count;j++){
       const curve=x=>path(length((j+.05+x*(.642+.019*cos(7.08*j)))/count))
       let u=tau*length((j+.37)/count)
       stitch(b,curve,V(.5*sin(u),.866,.5*cos(u)),.00142,col)
    }
    // Piping returns into the split between the pan and the top cover.
    const pts=Array.from({length:120},(_,i)=>shell(i/120,-.118))
    b.tube(pts,.0038,cloth(0x754730),190,8,true)
 })
}
export function welt(b,i,c,boy){
 // Convex lumbar roll. Its slip stitches are drawn on the reshaped
 // triangles, with a relief on the pilot's right for the bag gusset.
 const bolster=q=>{
    const x=Math.abs(q.x)
    const shape=boy?.042*(1-step((x-.041)/.106)):.0205*(1-step((x-.078)/.114))
    const width=boy?.163:.193
    q.z+=shape*pulse(q.y+.083,width)*step((q.z-.079)/.053)
    return q
 }
 const shell=sewn(b,[i*.147,.019,.106],[.073,.239,.027],.447,c,78,53,bolster)
 const col=cloth(i?0xc88e60:0xd59865)
 b.fine(()=>{
    for(let s of [-1,1]){
       const at=y=>shell(s*(.078+.0042*cos(3.64*y)),y)
       const n=V(.24*s,0,.971),low=-.892,high=.893
       const span=(high-low)/20
       for(let j=0;j<20;j++){
          const y=low+j*span
          stitch(b,t=>at(y+span*(.127+t*(.629+.025*sin(j*1.81)))),n,.00134,col)
       }
    }
 })
}
