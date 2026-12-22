import {coping} from './墙头.js'
import {v,polar,D,PI,rng,lerp,sin,cos,max,min} from './造型.js'
// Each voussoir follows the same arch curve as the reveal behind it. The
// mortar joints are recessed in geometry and follow the circular ring.
export function finishBay(W,r,a,span,y,h,t,style,openings,j,n){
 const {box,arc,put,raw}=W,R=rng(11271+239*j+n*427),L=span*r
 const wall=r+t*.5
 const point=(u,b,out=0)=>polar(wall+out,a+u/r,y+b)
 const slab=(u,z,w,b,H,thick)=>box(point(u,b,z),w,H,thick,a+u/r)
 const corners=[0,1,2,3,3,2,6,7,7,6,5,4,4,5,1,0,1,5,6,2,4,0,3,7]
 function stone(A,B,C,E,depth,back){
   const p=[...([A,B,C,E].map(([x,q])=>point(x,q,depth))),...([A,B,C,E].map(([x,q])=>point(x,q,back)))]
   const vertices=[],I=[]
   for(let i=0;i<24;i+=4){
      const offset=vertices.length/3
      for(let q=0;q<4;q++)vertices.push(...p[corners[i+q]].toArray())
      I.push(offset,offset+1,offset+3,offset+1,offset+2,offset+3)
   }
   put(raw(vertices,I))
 }
 const count=Math.round(L/R(.82,1.33)),pitch=L/count,cornersRng=rng(j*169781+n*73257)
 // A recessed, curved bedding course under the stones keeps the
 // chipped joints traversable. The two genuine breaches have no bed.
 if(n===18||n===20){
    W.tint('kelpStone')
    arc(r,t+.112,a-span*.5,a+span*.5,y+h+.023,y+h+.119,2*count+3)
 }
 W.tint(n===18||n===20?'walkstone':'stone')
 for(let k=0;k<count;k++){
   const u=-L/2+(k+.5)*pitch
   const z=R(-.027,.028),d=R(.186,.252)
   coping(W,point,u,-t*.5+z,pitch,h+.034,d,t+.346+R(-.012,.047),cornersRng)
 }
 W.tint('stone')
 const footer=style==='harbour'?.533:.507
 for(let i=0;i<count;i++){
   const u=-L/2+pitch*(i+.5)
   slab(u,.038,pitch-.023,footer,.196,.243+R(-.046,.038))
 }
 if(Array.isArray(openings)){
   const thick=style==='harbour'?.419:style==='gate'?.362:.182
   const isBig=style==='harbour'||style==='gate'||style==='twins'
   for(const [x,lo,w,H,form=1] of openings){
      const half=w/2,u=min(half*1.28,H*.36),s=lo+H-u
      if(style==='terraceDoor'&&x===0)continue
      const p=(t,k)=>{
         if(form===1)return [x+(half+k)*cos(PI*t),s+(u+k)*sin(PI*t)]
         const f=t<=.5?t*2:2-t*2
         return [x+(t<=.5?1:-1)*(half+k)*(1.-f*f),s+(u+k)*f*(1.45-.45*f)]
      }
      const stones=isBig?17:11
      for(let m=0;m<stones;m++){
         const q=m===((stones-1)/2),t0=(m+.013)/stones,t1=(m+.985)/stones
         let wide=thick*(q?1.29:R(.936,1.063))
         stone(p(t0,.001),p(t0,wide),p(t1,wide),p(t1,.001),R(.052,.137)+(q?.068:0),-.18)
      }
      for(let side of [-1,1]){
         const rows=Math.round((s-lo)/R(.63,1.1)),dh=(s-lo)/rows
         for(let k=0;k<rows;k++){
           const start=x+side*(half+.5*thick)
           slab(start,-.014,thick,lo+(k+.5)*dh,dh-R(.009,.034),R(.159,.27))
         }
         if(isBig){
           slab(x+side*(half+.55*thick),.053,1.41*thick,s-.116,.227,.326)
           slab(x+side*(half+.58*thick),.084,1.62*thick,s+.029,.102,.319)
           slab(x+side*(half+.58*thick),.06,1.38*thick,lo+.329,.658,.45)
         }
       }
   }
 }else if(style==='double'||style==='single'){
   const p=L*.41,signs=style==='double'?[-1,1]:[0]
   for(let sign of signs){
     const mid=sign*p*.5,b=sign?p*.945:p*1.82
     const qty=Math.round(b/.754)
     for(let k=0;k<qty;k++){
        const u=mid+b*((k+.5)/qty-.5)
        slab(u,-.24,b/qty-.024,.73,.151,.91)
     }
     // Sunken lintel stones anchor the upper light slot.
     slab(mid,-.386,.645,h-1.031,.189,.194)
   }
 }
 W.tint()
}