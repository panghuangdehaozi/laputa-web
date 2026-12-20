import {throughEast} from './青巷.js'
import {junction} from './过街.js'
import {v,polar,D,PI,TAU,min,max,cos,sin,rng} from './造型.js'
import {streets,laneUnder,behindSteps} from './阶街.js'
import {waterway,overSpan} from './水渠.js'
import {freeLot} from './地块.js'
import {colored} from './彩绘.js'

// Leave the old apertures between the load-bearing arches open. In the
// other bays, side gardens descend from the back doors to the main walk.
export const lowDeck=[[-180,-150],[-124,-55],[-21,19],[48,92],[110,133],[150,180]].map(([l,h])=>[l*D,h*D])
export const highDeck=[[-1.044,.09],[.28,.81],[1.093,1.377],[1.92,2.53],[-3.33,-2.726],[-2.52,-1.86]]
const wrap=(a,b)=>a+Math.round((b-a)/TAU)*TAU
const rows=streets.map(([r,y,L,H,w,section],id)=>{
   const lo=D*L,hi=D*H
   const inner=min(r-.5*w-.033,...section.map(q=>q.rad-.5*q.d*q.s-.068))-.161
   const outer=max(r+.5*w+.195,...section.map(q=>q.rad+.5*q.d*q.s+.173))
   return {r,id,y,lo,hi,w,section,top:section[0]?.y??y,inner,outer}
})
function sound(r,a,y,m){
 const upper=y>20,ring=upper?highDeck:lowDeck
 if(r-m< (upper?34.265:41.241)||r+m>(upper?41.527:49.47))return false
 const az=wrap(a,0)/D
 if(!upper&&(az>-54-m/r/D&&az<-36+m/r/D||r+m>47.738&&az>62.9-m/r/D&&az<71.6+m/r/D))return false
 if(r-m>(upper?39.13:47.183))return true
 for(const [L,H] of ring){
   const t=wrap(a,(L+H)*.5)
   if((t-L)*r>m+.027&&(H-t)*r>m+.027)return true
 }
 return false
}
const stairs=[]
for(const row of rows){
 const {id,r,lo,hi,y,w,top,inner,outer}=row
 if(top<y+.05)continue
 for(let side of [-1,1]){
    if((id===0||id===17)&&side===1||(id===1||id===18)&&side===-1)continue
    const az=side<0?lo:hi,L=.458
    // Check the foot of the stairs, including the ends nearest a drop.
    if(!sound(r,az+side*L/r,y,w*.24))continue
    stairs.push({row,side,r,a:az,az:az+.27*side/r,y,top,w:w*.747,L,h:.268})
 }
}
const landings=[]
for(let row of rows){
 const {section,inner,outer,id,r,lo,hi,top,y}=row
 if(top-y<.17)continue
 for(let q of section){
   let sign=q.rad>r?1:-1
   let edge=sign>0?outer:inner
   let az=q.az
   const L=sign>0?.522:.692
   let base=polar(edge+sign*L,az,y)
   if(!sound(edge+sign*L,az,y,.19)||!freeLot(base,.114)||waterway(base,.21)||behindSteps(edge+.32*sign,az,y,.17))continue
   let E=sign<0?edge-.025:edge+.028
   landings.push({row,r:E,a:az,sign,top:top+.022,y,w:.271,L})
 }
}
// Share the actual riser and tread dimensions with the locomotion solver.
// Both sets below are described from the lower landing up.
function transverse({top,y,r,side,L,w,a}){
   const floor=level(r,y)
   return {r,l:a+side*L/r,h:a,y:floor,H:top+.019,width:w,L,N:floor-y>.04?6:11}
}
function radial({top,y,r,a,L,w,sign}){
   const base=level(r+L*sign+.014,y)+.013
   return {r,a,l:r+L*sign,h:r,y:base+.006,H:top+.006,width:w,L,N:base-y>.04?5:11,radial:true}
}
export const streetSteps=[...stairs.map(transverse),...landings.map(radial)]
export function descent(W){
 const {box,tint,group,beam,lathe}=W
 group('sills','坡道 · 跨街短梯、雨篷石柱与露台','oldPaving')
 for(const {side:s,r,a,y,top,w,L,row} of stairs){
    const c=u=>a+s*u/r
    const p=(z,h,x)=>polar(r+x,c(z),y+h)
    const {H:ceiling,y:base,N}=transverse({top,y,r,L,w,a,side:s})
    const t=ceiling-y,rise=base-y
    for(let k=0;k<N;k++){
       const level=t*(1-k/N)+rise*(k/N),z=L*(k+.5)/N
       tint(k%4?'paver':'lane')
       box(p(z,level*.5-.018,0),L/N+.002,level+.036,w,c(z))
    }
    for(let i=0;i<2;i++){
       tint('lane')
       const z=L+.092+.181*i
       if(sound(r,c(z),y,.121))box(p(z,rise-.004,0),.176,.061,w+.18,c(z))
    }
    for(let dir of [-1,1]){
       const x=(.5*w+.025)*dir
       tint('oldPaving')
       for(let j=0;j<4;j++){
          const z=L*(j+.5)/4,level=t*(1-j/4)+rise*j/4+.057
          box(p(z,level*.5-.021,x),L*.25+.002,level+.043,.062,c(z))
       }
       for(let [z,h] of [[.023,t],[L-.02,.033+rise]]){
          box(p(z,h+.046,x),.078,.134,.081,c(z))
          tint('paver');box(p(z,h+.12,x),.084,.028,.089,c(z))
          tint('oldPaving')
       }
       if(row.id%3!==2){
          tint('moor')
          beam(p(.024,t+.146,x),p(L-.025,.174+rise,x),.008,.008,7)
       }
    }
 }
 for(let {r,a,sign,top,y,w,L} of landings){
    const f=h=>polar(r+sign*h,a,y)
    const {y:foot,N}=radial({top,y,r,a,L,w,sign})
    const deck=foot-.006-y
    for(let j=0;j<N;j++){
       const l=L*(j+.5)/N
       const h=(top-y)*(1-j/N)+deck*j/N+.006
       const p=f(l);p.y+=h*.5-.013
       tint(j%3?'lane':'paver')
       box(p,w+.067*j/N,h+.026,L/N+.002,a)
    }
    // Capped newels weather at different rates alongside a narrow flight.
    for(let s of [-1,1]){
       const p=f(.029).add(polar((w*.5+.015)*s,a+PI/2,0))
       const h=top-y+.076
       tint('oldPaving');lathe(p,[[.043,0],[.044,h-.042],[.049,h-.021],[.049,h],[0,h]],7)
    }
 }
 // Across a narrow seam in the south block the two walks are almost level.
 tint('lane')
 box(polar(44.89,-6.007*D,12.664),.111,.098,1.09,-6.007*D)
}

// The road follows the back gardens. Its grade changes at the coping of
// the stone wall. No bridges are conjured across holes in the terrace.
function coping(y){return y>20?38.838:46.852}
function level(r,y){return r<coping(y)?y:y>20?23.654:12.655}
function lanes(row){
 const {inner,outer,r,section}=row
 const sides=[]
 for(const sign of [-1,1]){
    if(!section.some(q=>(q.rad-r)*sign>0))continue
    const edge=sign<0?inner:outer,rc=edge+(sign<0?-.92:.794)
    sides.push([sign,edge,rc])
 }
 return sides
}
function slips(row,r,a,margin=0){
   const {id,lo,hi,top,y}=row
   if(top-y<.17)return false
   const Q=wrap(a,(lo+hi)*.5)
   for(const [s,edge,R] of lanes(row)){
      if((Q-lo)*R<.03-margin||(hi-Q)*R<.03-margin||Math.abs(r-R)>.209+margin)continue
      return true
   }
   return false
}
function stepZone(r,a,y,m=0){
   for(const {row,r:R,az,w,h} of stairs){
      if(y!==row.y||Math.abs(r-R)>.5*w+.104+m)continue
      if(Math.abs(wrap(a,az)-az)*r<h+.155+m)return true
   }
   for(const {row,r:R,a:A,w,sign,L} of landings){
      if(y!==row.y||Math.abs(r-(R+sign*L*.5))>.5*L+.083+m)continue
      if(Math.abs(wrap(a,A)-A)*r<.5*w+.044+m)return true
   }
   return false
}
export function ribbons(W){
 const {box,tint,group}=W
 group('oldPaths','背街 · 侧院与踏石','oldPaving')
 const R=rng(716523)
 for(let row of rows){
    const {lo,hi,y,top}=row
    if(top-y<.11)continue
    for(const [sign,edge,rc] of lanes(row)){
       const l=lo-.069/rc,t=hi+.057/rc,span=(t-l)*rc
       let j=0
       while(j<span-.02){
          const gap=min(span-j,R(.17,.329)),b=l+(j+gap*.5)/rc
          const p=polar(rc,b,y)
          if(sound(rc,b,y,.254)&&!waterway(p,.193)&&!behindSteps(rc,b,y,.139)&&freeLot(p,.064)){
             const half=R(.17,.22),count=R()<.41?2:1
             for(let k=0;k<count;k++){
                const radial=rc+2*half*((k+.5)/count-.5)
                const h=level(radial+half/count,y)-y+R(.015,.026)
                tint(R()<.273?'paver':R()<.47?'lane':'oldPaving')
                box(polar(radial,b,y+h*.5-.021),gap-.006,h+.042,2*half/count-.003,b+R(-.016,.016))
             }
          }
          j+=gap
       }
    }
 }
}
function walkZone(r,a,y,pad){
 if(junction(r,a,y,pad)||stepZone(r,a,y,pad))return true
 for(let row of rows){
    if(row.y!==y)continue
    const b=wrap(a,(row.lo+row.hi)*.5)
    if(b<row.lo-pad/r||b>row.hi+pad/r)continue
    if(r<row.outer+pad&&r>row.inner-pad&&row.top>row.y+.1)return true
    if(slips(row,r,b,pad))return true
 }
 return laneUnder(r,a,y,pad)||behindSteps(r,a,y,pad)
}
// A miniature of the meadow follows each walk. Geometry lobes grow in
// pockets of soil. Fronds, flowering spikes and low leaves are attached
// to the exact fan which produced the mound.
export function verges(root,S,doorstep){
 const owner='verge'
 const B=colored(owner,'环城坡地 · 石缝草与露台边的花灌木')
 const R=rng(710133),bank=rng(147324)
 const colors=[0xe9ee84,0xd2e374,0x92ce87,0xd4e577,0xefefac,0xb4d99c]
 function plant(p,b,w,h,hue,thick){
    const N=polar(.64,b,.763)
    S.patch(owner,'spray',R(0,16)|0,p,polar(w,b+PI/2,R(-.171,.163)*w),polar(.449*h,b,h),N,bend(w,thick),hue,R(1.08,1.319),2,1,R()<.5,0,.531)
 }
 const bend=(w,thick)=>w*(thick?.581:.403)
 function mound(r,a,y,rx,rz,height,sgn){
    height*=.62
    const q=polar(r,a,level(r,y)-.016)
    const trim=y<14&&throughEast(r,a,max(rx,rz)*1.167)
    function bankLine(p){
       if(!trim)return
       const d=Math.hypot(p.x,p.z),x=Math.atan2(p.x,p.z)
       if(!throughEast(d,x,.27))return
       const edge=Math.abs(d*sin(x-118.312*D))
       const from=.261+(d-46.95)*.049
       const t=max(0,min(1,(edge-from)*4.63))
       p.y=min(p.y,y-.061+.518*t)
    }
    if(overSpan(q,max(rx,rz)*.813))return
    const offset=R(0,TAU),n=13,twist=R(-.392,.41)+a
    const T=polar(1,twist+PI/2,0),N=polar(1,twist,0)
    const top=(u,h,w)=>q.clone().addScaledVector(T,u).addScaledVector(N,w).add(v(0,h,0))
    const hue=colors[Math.floor(R()*colors.length)],t=R(.712,1.104)
    const palettes=[[.289,.713,.173],[.354,.688,.292],[.239,.476,.117],[.318,.541,.131],[.331,.611,.167]]
    const tint=palettes[R(0,palettes.length)|0]
    const blade=(p,n,k)=>{
       const m=t*(.742+.164*k+.167*sin(2*p.x+p.z))
       return B.vert('lawn',p,n,tint.map(x=>x*m),[p.x/2.16,p.z/2.16])
    }
    const upperRing=[],lip=[],u0=top(sgn*rx*.09,height,0)
    bankLine(u0)
    const i0=blade(u0,v(0,1,0),1)
    for(let j=0;j<n;j++){
       const z=TAU*j/n
       const uneven=.891+.14*cos(z*3.+offset)+.109*sin(z*4.-offset)+.061*sin(z*6.-offset)
       const X=rx*cos(z)*uneven,Z=rz*sin(z)*uneven
       const p=top(X*.656,height*(.638+.194*sin(2*z+offset)+R(-.123,.112)),Z*.675)
       const e=top(X,-.034,Z)
       e.y=min(e.y,Math.hypot(e.x,e.z)<coping(y)+.08?y-.028:e.y-.012)
       bankLine(p);bankLine(e)
       const side=T.clone().multiplyScalar(cos(z)).addScaledVector(N,sin(z))
       upperRing.push([p,blade(p,side.clone().multiplyScalar(.478).add(v(0,1,0)),.883)])
       lip.push([e,blade(e,side.clone().add(v(0,.718,0)),.42)])
    }
    // Round steep grass shoulders and break the hard crease of the old
    // fan. Thin shoots leak down a damp wall, but never into the stairs.
    const steep=upperRing.some(([p],j)=>p.y-lip[j][0].y>.144)
    const shoulders=[]
    if(steep)for(let j=0;j<n;j++){
       const p=upperRing[j][0],e=lip[j][0]
       const mid=p.clone().lerp(e,.399+.067*sin(2.62*j+offset))
       mid.y+=.0312*(.953+sin(2.641*j+offset))
       const dir=e.clone().sub(q);dir.y=0;dir.normalize()
       mid.addScaledVector(dir,.016*cos(3.52*j-offset));bankLine(mid)
       shoulders.push([mid,blade(mid,dir.clone().add(v(0,1.16,0)),.67)])
       if(trim||p.y-e.y<.157||bank()<.634)continue
       const az=Math.atan2(dir.x,dir.z),w=bank(.055,.141)
       const b=mid.clone().addScaledVector(dir,.014)
       S.tendril(owner,[p,b],.0026)
       S.frond(owner,b,dir,w,az,bank(.79,1.156),bank()<.5?0x6aac52:0x94b340)
       for(let k=0;k<3;k++)S.ivy(owner,b.clone().addScaledVector(dir,w*.17),az,bank(-1.63,1.339),w*bank(.092,.182),w*bank(.313,.67),0x76a144,.969)
    }
    const lush=R()<.389
    const col=[0xffcc55,0xfff3d8,0xffd1ea,0xefe4fc,0xff9b6d][R(0,5)|0]
    for(let j=0;j<n;j++){
       const k=(j+1)%n,[p,i]=upperRing[j],[e,l]=lip[j],b=upperRing[k][1],m=lip[k][1]
       B.tri('lawn',i0,b,i)
       if(steep){
          const u=shoulders[j][1],o=shoulders[k][1]
          B.tri('lawn',i,b,o);B.tri('lawn',i,o,u)
          B.tri('lawn',u,o,m);B.tri('lawn',u,m,l)
       }else{B.tri('lawn',i,b,m);B.tri('lawn',i,m,l)}
       const spread=R(.027,.947)
       const P=p.clone().lerp(upperRing[k][0],spread).lerp(u0,R(.004,.881))
       const angle=R(0,TAU),s=R(.072,.197)*min(1.28,.549+rz)
       const center=P.clone().add(polar(.056*s,angle,.24*s))
       if(lush||R()<.641)plant(center,angle,s*1.449,s*R(.711,1.219),hue,lush)
       if(lush&&j%3===1){
          const w=s*R(.436,1.1)
          const stem=P.clone().add(polar(.17*w,angle,w))
          S.tendril(owner,[P,stem],.0028)
          S.bloom(stem,angle,s*R(.081,.173),col,owner)
       }else if(R()<.164)S.frond(owner,P,polar(.799,angle,.603),s,angle,R(.94,1.28),R()<.55?0x699842:0xabc437)
       if(R()<.761){
          const l=P.clone().lerp(p,.26)
          for(let h=0;h<3;h++)S.blade(owner,l,R(0,TAU),R(.0014,.0057),R(.039,.132),R(.02,.077),hue)
       }
    }
 }
 const check=(r,a,y,m)=>{
    if(!sound(r,a,y,m)||walkZone(r,a,y,m*.664))return false
    const p=polar(r,a,y)
    if(waterway(p,m*.536)||doorstep(p,m)||!freeLot(p,max(0,m-.162)))return false
    return true
 }
 for(const y of [12.48,23.49]){
    const low=y<18
    for(let n=0;n<(low?1093:807);n++){
       const az=R(-PI,PI),r=R(low?41.714:34.513,low?49.04:41.196)
       const x=r*sin(az),z=r*cos(az)
       const wind=.443*sin(x*.517+z*.271+y*.082)+.339*cos(x*.857-.773*z)+.224*cos(.914*x+.97*z)
       if(wind<-.191||!check(r,az,y,.461))continue
       const size=R(.386,1.054)*(.939+wind*.34)
       if(!sound(r,az,y,size*1.09))continue
       const ht=R(.114,.295)
       const taper=R(.347,.821)
       mound(r,az,y,size,size*taper,ht,1)
       if(wind>.276){
           const t=r+R(-.493,.523),b=az+.837*size/r
           if(check(t,b,y,.503))mound(t,b,y,size*.62,size*.451,ht*.751,-1)
       }
    }
 }
 // A denser accumulation of earth at the foot of raised blocks. Run
 // shorter drifts behind the newels and leave access to the side lanes.
 for(let row of rows){
    const {lo,hi,inner,outer,section,y,top}=row
    if(y!==12.48&&y!==23.49)continue
    for(let edge of [inner,outer]){
       const side=edge===inner?-1:1
       const L=(hi-lo)*edge
       for(let u=.127;u<L-.093;u+=R(.248,.622)){
          const a=lo+u/edge,r=edge+side*(top===y?R(.058,.319):R(.181,.366))
          const sz=R(.236,.749)
          if(stepZone(r,a,y,.091)||!sound(r,a,y,sz*1.03)||doorstep(polar(r,a,y),sz)||waterway(polar(r,a,y),sz*.354))continue
          if(!freeLot(polar(r,a,y),.023)||laneUnder(r,a,y,.267))continue
          mound(r,a,y,sz,R(.185,.433),R(.093,.247),side)
       }
    }
 }
 B.commit(root)
}
