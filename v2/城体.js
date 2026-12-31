import {quayFoot,jambFoot} from './潮痕.js'
import {bayDesign,stonePlan,carving} from './壁龛.js'
import {wallRooms} from './深廊.js'
import {laterWorks} from './棱堡.js'
import {armature} from './穹壳.js'
import {beacons} from './门灯.js'
import {crenel,capStyle,patchBay,reinforce} from './望楼.js'
import {fracture} from './残垣.js'
import {finishBay} from './砌筑.js'
import {v,polar,lerp,rng,sin,cos,PI,TAU,D,facade,dims,max,min} from './造型.js'

export function* fortress(W){
 const {group,put,box,cyl,lathe,skin,arc,beam,oval,sweep}=W
 const dice=rng(47739346)
 const at=(r,a,y,w,h,d)=>box(polar(r,a,y),w,h,d,a)
 group('keel','半球底座')
 // Individually laid meridian plates, with shallow steps between neighboring panels.
 const R=dims.base/2
 const profile=[]
 for(let i=64;i>=0;i--){const a=i*PI/128;profile.push([(R-.27)*cos(a),-(R-.27)*sin(a)])}
 profile.push([0,0])
 W.tint('edge')
 lathe(v(0,0,0),profile,176)
 W.tint()
 armature(W,R)
 yield [13,'托起穹壳']
 lathe(v(),[[0,-28.309],[1.29,-28.292],[2.98,-28.29],[3.26,-28.07],[3.29,-27.94],[0,-27.84]],64)
 lathe(v(0,0,0),[[28.25,-2.1],[28.57,-2.04],[28.61,-1.91],[28.5,-1.75],[28.52,-.6],[29.5,-.54],[29.74,.2],[30.2,.62],[30.3,1.06],[27,1.11]],162)
 W.tint('bronze')
 for(let j=0;j<84;j++){
   const a=TAU*j/84
   at(28.54,a,-.94,j%3===0?.69:.3,.96,.36)
 }

 // Only the visible wall returns and the underside of the garden roof.
 // Reserve the full volume inside the thresholds for future work.
 group('heart','内环外壳与预留门洞')
 lathe(v(),[[0,-.96],[29.92,-.96],[31.25,-.31],[31.68,.58],[30.25,.88],[23,.91],[0,.91]],168)
 lathe(v(),[[29.8,10.12],[30.42,10.12],[31.21,10.55],[31.36,10.83],[31.22,11.04],[31.04,21.61],[32.35,21.97],[32.36,22.82],[32.06,23],[29.82,23],[29.8,10.12]],192)
 lathe(v(),[[0,31.306],[32.73,31.306],[33.21,31.32],[33.21,31.73],[0,31.73]],192)
 arc(31.99,4.45,0,TAU,22.61,23.47,196)
 const step=TAU/30
 yield [16,'雕刻门洞']
 const threshold=facade(W,30.72,step,.66,10.52,1.28,[[0,.19,3.72,7.38,1,.13]])
 const window=facade(W,30.72,step,.66,10.52,1.28,'arcade')
 for(let j=0;j<30;j++){
    const a=j*step
    put((j>=12&&j<=18)||[0,1,7,9,22,24,25,29].includes(j)?threshold:window,v(),a)
    const p=polar(30.96,a+step*.5,1.25)
    if(j>=11&&j<=18)quayFoot(W,p,a+step*.5,j-11)
    else lathe(p,[[.99,0],[.99,.34],[.8,.46],[.64,1.15],[.57,7.84],[.78,8.1],[.95,8.18],[1.1,9.1]],18)
    if(j>=12&&j<=18){
      // Cut-stone archivolts mark the berth doors. The paired low bands also give a scale cue.
      for(let u of [-1,1]){
        const side=a+u*.065
        jambFoot(W,polar(31.35,side,1.25),side,j*2+(u>0?1:0))
        for(let h of [1.71,2.92,4.03,4.67])at(31.355,a+.082*u,h,1.04,.15,.37)
      }
      for(let k=0;k<18;k++){
        const A=k*PI/18,B=(k+1)*PI/18
        const q=t=>polar(31.401,a+2.006*cos(t)/30.72,5.905+2.454*sin(t))
        beam(q(A),q(B),.161,.161,8)
      }
    }
 }
 for(const h of [11.2,17.72,21.81])arc(31.04,1.01,0,TAU,h,h+.35,194)

 function drum(p,R,h,style='plain',n,j){
   const old=[[0,-.35],[1,-.35],[1.04,-.25],[1.04,.49],[.96,.61]]
   // Each buttress has its own rhythm of raised stone courses.
   const rr=rng(Math.round(p.x*371+p.z*531+h*703))
   const pts=old.slice(0,5),rows=Math.floor((h-1)*rr(.82,1.23))
   let last=.96
   for(let j=1;j<=rows;j++){
      const y=.61+(h-1.217)*j/rows,r=.962-.028*j/rows+rr(-.017,.017)
      pts.push([last,y-.063],[last-.024,y-.021],[r-.027,y+.004],[r,y+.041]);last=r
   }
   pts.push([last,h-.381],[1.016,h-.316],[1.042,h-.236],[1.042,h+.029],[.971,h+.121],[.859,h+.135])
   W.tint("pier")
   lathe(p,pts.map(([r,y])=>[r*R,y]),26)
   if(laterWorks(W,p,R,h,n,j))return
   crenel(W,p,R,h,style,n,j)
   reinforce(W,p,R,h,style,n,j)
   W.tint()
 }
 // All three rings share the same axis. Every bay is explicitly scheduled
 // so gateways, blind niches, terraces and the two short scars do not line up.
 function arches(kind,width,h){
   const spread=(N,bottom,w,H,form=1)=>Array.from({length:N},(_,k)=>[(k-(N-1)/2)*(width-2.35)/N,bottom,w,H,form])
   if(kind==='harbour')return [[-9.9,1.02,5.31,7.99,1],[0,1.02,12.04,10.15,1,.28],[9.9,1.02,5.31,7.99,1]]
   if(kind==='gate')return [[0,.98,width*.57,h-2.6,0,.22]]
   if(kind==='terraceDoor')return [[0,.93,3.1,4.89,1,.142],[-3.76,2.72,1.32,3.73],[3.76,2.72,1.32,3.73]]
   if(kind==='loggia')return spread(3,1.36,width*.197,h*.675)
   if(kind==='twins')return spread(2,1.17,width*.308,h*.748,0)
   if(kind==='cloister')return spread(4,2.1,width*.13,h*.53,1)
   return stonePlan(kind,width,h)
 }
 function belt(key,title,r,n,y,h,t,p,offset,choices){
   group(key,title)
   const step=TAU/n,outer=n===20
   const ranges=outer?key==='outerEast'?[0,10]:[-10,0]:[-Math.floor(n/2),Math.ceil(n/2)]
   const [from,to]=ranges
   for(let j=from;j<to;j++){
     const a=j*step+offset,b=a+step
     if(outer&&j===-10)continue // the harbour spans two bays
     const style=bayDesign(n,j,choices[j]||'double')
     const span=style==='harbour'?2*step:step
     const center=a+span/2
     if(style==='scar'||style==='chip'){
       fracture(W,r,a,b,y,h,t,style==='scar'?1:2)
     }else{
       // Set the inside reveals back at the two corners of the docking well.
       // The outer skin continues on the exact same circle.
       const reveal=outer&&(j===8||j===-9)?.49:0
       const plan=arches(style,r*span,h)
       if(plan.panels)wallRooms(plan.panels,n,j)
       put(facade(W,r+reveal/2,span,0,h,t-reveal,plan),v(0,y,0),center)
       finishBay(W,r,center,span,y,h,t,style,plan,j,n)
       patchBay(W,r,center,span,y,h,t,style,j,n)
       carving(W,r,center,span,y,h,t,style,j,n,plan)
       if(style==='terraceDoor'){
         const q=t=>polar(r+twall,center+1.68*cos(t)/r,y+4.02+1.94*sin(t))
         const twall=t/2+.057
         for(const s of [-1,1]){
           const p=polar(r+twall,center+s*1.68/r,y+1.089)
           lathe(p,[[.34,0],[.34,.127],[.252,.25],[.195,.331],[.148,2.561],[.247,2.711],[.258,2.905],[.17,3.007]],14)
         }
         for(let m=0;m<16;m++)beam(q(m*PI/16),q((m+1)*PI/16),.162,.162,7)
       }
       if(style==='harbour'){
         for(const side of [-1,1]){
           const p0=polar(r+.71,center+side*7.04/r,y)
           drum(p0,1.075,h+.5)
           // Weathered round pilasters to frame the quay, leaving the doors clear.
           lathe(p0,[[1.15,h+.4],[1.24,h+.67],[1.22,h+.87],[.79,h+1.04],[.58,h+1.68],[0,h+1.96]],24)
         }
       }
       if(style==='cloister'||style==='loggia'){
         arc(r+.21,t+.96,a+.015,b-.015,y+1.21,y+1.46,13)
       }
       for(const [u,H,z] of [[.18,.12,h-.41],[.32,.27,h-.21]]){
         arc(r,t+u,a,a+span,y+z,y+z+H,12*(span>step?2:1))
       }
     }
     {
       const top=capStyle(n,j)
       const watch=['watch','beacon'].includes(top)
       const base=polar(r+.497,a,y)
       const cap=watch?(top==='watch'?1.013:.11):top==='torn'?dice(-.47,-.064):dice(-.28,.26)
       drum(base,watch?p*1.105:p,h+cap,top,n,j)
     }
     // The harbour pair already ends in two projecting round plinths.
     if(style==='scar'){
       for(const d of [1.424,13.101]){
         at(r,a+d/r,y-.26,2.804,.522,t*.86)
         at(r,a+d/r,y-.661,1.831,.29,t*.688)
       }
     }else if(style!=='harbour')for(const sign of [-1,1]){
       at(r,center+sign*span*.209,y-.33,3.04,.63,t*.9)
       at(r,center+sign*span*.209,y-.73,2.36,.19,t*.78)
     }
   }
   for(const [u,H,z] of [[.23,.44,.1],[.05,.12,.49]]){
     const start=from*step+offset+(outer&&from===-10?step:0)
     const end=to*step+offset+(outer&&to===10?step:0)
     // Coping below the unbuilt landings.
     if(key==='outerWest'){
       arc(r,t+u,start,-49.641*D,y+z,y+z+H,138)
       arc(r,t+u,-39.845*D,end,y+z,y+z+H,48)
     }else arc(r,t+u,start,end,y+z,y+z+H,Math.round((end-start)*68))
   }
 }
 yield [20,'筑起内城']
 belt('citadel','花园外墙',33.05,17,22.33,9.17,2.25,1.31,.104,
   {'-8':'cloister','-7':'single','-3':'terraceDoor','-1':'twins',1:'cloister',4:'single',5:'terraceDoor',6:'cloister',8:'single'})
 yield [26,'砌起拱廊']
 belt('middle','第二层环墙',40.32,18,10.81,12.69,2.53,1.54,-.032,
   {'-9':'eye','-8':'single','-6':'gate','-5':'twins','-3':'cloister',0:'loggia',1:'single',3:'gate',5:'cloister',6:'single',8:'doves'})
 yield [32,'建造东墙']
 belt('outerEast','下城外墙 · 东段',48.3,20,0,12.5,2.48,1.57,0,
   {1:'twins',2:'gate',3:'chip',5:'sockets',6:'drains',8:'infill',9:'harbour'})
 yield [36,'修筑西垒']
 belt('outerWest','下城外墙 · 西段',48.3,20,0,12.5,2.48,1.57,0,
   {'-9':'highPair','-7':'cloister','-5':'gate','-4':'loggia','-3':'scar','-1':'store'})
 beacons(W)
}
