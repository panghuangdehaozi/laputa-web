import * as T from 'three'
import {Workshop,V,tau} from './workshop.js'
export {T,V,tau}
// Scene units. The body and the sole have to agree on which curbs are walkable.
export const maxRise=.028
export const unit=.0025, both=[-1,1], clamp=(t,a=0,b=1)=>Math.min(b,Math.max(a,t)), lerp=(a,b,t)=>a+(b-a)*t,
 bell=(x,w=1)=>Math.exp(-x*x/(w*w)), spow=(x,p)=>Math.sign(x)*Math.abs(x)**p,
 smooth=(lo,hi,x)=>{let t=clamp((x-lo)/(hi-lo));return t*t*(3-2*t)},
 hz=(c,k=0)=>[c,k],skin=c=>hz(c,1),linen=c=>hz(c,2),leather=c=>hz(c,3),hair=c=>hz(c,4),ink=(c=0x382126)=>hz(c,5),white=c=>hz(c,6),brass=c=>hz(c,7.5),lens=c=>hz(c,9),gem=c=>hz(c,10),blush=c=>hz(c,11)
const {sin,cos,min,max,abs,PI,sqrt}=Math
// Finite-slope cubic interpolation. Sample spacing follows the draftsman's knots.
export function cubic(a,b,c,d,t){
 const d0=(c-a)*.5,d1=(d-b)*.5
 return b+t*(d0+t*(3*(c-b)-2*d0-d1+t*(d0+d1-2*(c-b))))
}
export function spline(p,t,cycle=false){
 let n=p.length,f=clamp(t)*(cycle?n:n-1),j=Math.floor(f)
 const at=i=>p[cycle?(i+n)%n:clamp(i,0,n-1)]
 return at(j).map((x,k)=>cubic(at(j-1)[k],x,at(j+1)[k],at(j+2)[k],f-j))
}
export function table(rows,y){
 let i=0
 while(i<rows.length-2&&rows[i+1][0]<y)i++
 const b=rows[i],c=rows[i+1],a=rows[max(0,i-1)],d=rows[min(rows.length-1,i+2)]
 let dy=c[0]-b[0],t=clamp((y-b[0])/dy),k=t*t*(3-2*t)
 return b.map((x,j)=>lerp(x,c[j],k)+dy*t*(1-t)*((1-t)*(c[j]-a[j])/(c[0]-a[0])-t*(d[j]-x)/(d[0]-b[0])))
}
export function oval(rows,power=1,warp=null){
 const data=rows.map(([y,rx,rz=rx,z=0,x=0])=>[y,rx,rz,z,x])
 return function(a,y){
  let [,w,d,z,x]=table(data,y),q=typeof power==='function'?power(a,y):power
  let pt=[x+w*spow(sin(a),q),y,z+d*spow(cos(a),q)]
  return warp?warp(pt,a,y):pt
 }
}
export function interpolate(path,n=30,cycle=false){return Array.from({length:n+1},(_,i)=>spline(path,i/n,cycle))}
export const offset=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z], mirror=(s,p)=>p.map(v=>[v[0]*s,...v.slice(1)])
export class Draft extends Workshop{
 constructor(){
   super()
   this.pivots={root:V()};this.deform=null
 }
 // All pattern coordinates are measured from the sole in the common front elevation.
 bone(name,parent,x=0,y=0,z=0){
   let v=this.pivots[name]=V(x,y,z),delta=v.clone().sub(this.pivots[parent]).multiplyScalar(unit)
   super.node(name,parent,...delta.toArray())
   return this
 }
 piece(g,ink,local){
   super.piece(g,ink,local)
   this.parts.at(-1).deform=this.deform
   return g
 }
 bend(to,weight,build){
   const old=this.deform;this.deform={to,weight};build();this.deform=old
 }
 loft(rows,col,n=48,steps=3,power=1,warp=null,range=[0,tau]){
   let f=oval(rows,power,warp)
   this.patch((rows.length-1)*steps,n,(u,v,j)=>{
     let k=min(rows.length-2,Math.floor(j/steps)),y=lerp(rows[k][0],rows[k+1][0],j/steps-k)
     return f(lerp(...range,u),y)
   },col,range[1]-range[0]===tau)
   return f
 }
 // A tapered stroke or a sculpted lock of hair. Project the preferred normal
 // onto successive tangent planes, so thickness and direction stay continuous.
 stroke(path,r,col,{plane=[0,0,1],n=8,steps=max(9,3*path.length),depth=1,loop=false,twist=0}={}){
   const points=interpolate(path,steps,loop)
   let rings=[],last
   for(let i=0;i<=steps;i++){
     let A=points[i],v=i/steps
     let t=V(...points[i===steps?loop?1:i:i+1]).sub(V(...points[i===0?loop?steps-1:0:i-1])).normalize()
     let back=V(...(typeof plane==='function'?plane(A,v):plane))
     let left=V().crossVectors(t,back)
     if(left.lengthSq()<.00001)left=last?last.clone():V().crossVectors(t,V(0,1,0))
     if(left.lengthSq()<.00001)left=V(1,0,0)
     if(last&&left.dot(last)<0)left.negate()
     last=left.normalize()
     let w=typeof r==='function'?r(v):r
     let wd=typeof depth==='function'?depth(v):depth
     let a=typeof twist==='function'?twist(v):twist*v
     let L=last.clone().applyAxisAngle(t,a),B=V().crossVectors(L,t).normalize()
     rings.push([V(...A),L.multiplyScalar(w*(A[3]??1)),B.multiplyScalar(w*wd*(A[4]??A[3]??1))])
   }
   return this.patch(steps,n,(u,v,j)=>{
     const [p,L,B]=rings[j]
     return p.clone().addScaledVector(L,sin(u*tau)).addScaledVector(B,cos(u*tau))
   },col)
 }
 contour(path,width=.54,c=0x46272a,options={}){
   this.stroke(path,width,ink(c),{n:6,...options})
 }
 cut(path,width=.56,c=0x46272a,options={}){
   this.stroke(path,t=>width*(.056+.944*Math.sin(t*PI)**.52),ink(c),{n:7,...options})
 }
 edge(f,lo=0,hi=tau,div=42){return Array.from({length:div+1},(_,i)=>f(lerp(lo,hi,i/div)))}
 // Rounded rectangle in its own plane, also used to trace piping and seams.
 trim(center,rx,ry,r,col,p=.56,tilt=null,n=64){
   this.place(center,tilt,()=>{
     const pts=Array.from({length:40},(_,i)=>[rx*spow(cos(i*tau/40),p),ry*spow(sin(i*tau/40),p),0])
     this.stroke(pts,r,col,{loop:true,steps:n})
   })
 }
 // Vertex positions are stored in local joint coordinates, second pivot and
 // influence travel alongside them. No parent transformations are baked twice.
 finish(){
   for(let part of this.parts){
     let {g,id,deform}=part,src=this.pivots[this.joints[id].name],a=g.attributes.position
     let weights=part.mix=new Float32Array(4*a.count)
     if(part.rig){
        // A welded subdivision surface can span several individual fingers.
        // Keep its shared edge indices, with an independent parent per vertex.
        const map=new Map(this.joints.map(({name},i)=>[name,i]))
        part.origin=new Uint16Array(a.count)
        for(let j=0;j<a.count;j++){
           const [first,second,t]=part.rig[j],anchor=this.pivots[first]
           part.origin[j]=map.get(first)
           if(!anchor)throw Error('Unbound point in '+first)
           a.setXYZ(j,(a.getX(j)-anchor.x)*unit,(a.getY(j)-anchor.y)*unit,(a.getZ(j)-anchor.z)*unit)
           if(t>0){
             const dest=this.pivots[second]
             weights[j*4]=(dest.x-anchor.x)*unit;weights[j*4+1]=(dest.y-anchor.y)*unit
             weights[j*4+2]=(dest.z-anchor.z)*unit;weights[j*4+3]=map.get(second)+clamp(t)*.99
           }
        }
        continue
     }
     if(deform){
        let {to,weight}=deform
        for(let j=0;j<a.count;j++){
          let x=a.getX(j),y=a.getY(j),z=a.getZ(j),target=typeof to==='function'?to(x,y,z):to
          let f=target?clamp(weight(x,y,z,j,a.count)):0
          if(f>0){
           let dest=this.pivots[target],k=this.joints.findIndex(v=>v.name===target)
           if(!dest||k<=0)throw Error('No joint '+target)
           weights[j*4]=(dest.x-src.x)*unit;weights[j*4+1]=(dest.y-src.y)*unit;weights[j*4+2]=(dest.z-src.z)*unit;weights[j*4+3]=k+f*.99
          }
        }
     }
     g.translate(-src.x,-src.y,-src.z);g.scale(unit,unit,unit)
   }
   const model=super.finish()
   for(const [obj,clear] of [[model.body,false],[model.translucent,true]]){
     if(!obj)continue
     const attrs=new Float32Array(obj.geometry.attributes.position.count*4)
     let off=0
     for(let p of this.parts.filter(p=>clear===(p.ink[1]===7||p.ink[1]===8)).sort((a,b)=>a.detail-b.detail)){
       if(p.origin)for(let i=0;i<p.origin.length;i++)obj.geometry.attributes.links.setX(off/4+i,p.origin[i])
       attrs.set(p.mix,off);off+=p.mix.length
     }
     const a=new T.BufferAttribute(attrs,4)
     obj.geometry.setAttribute('jointMix',a);obj.simple.setAttribute('jointMix',a)
   }
   return model
 }
}
