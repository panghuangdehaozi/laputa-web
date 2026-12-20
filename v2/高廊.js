import * as T from 'three'
import {D,rng,polar,PI,TAU,sin,cos,lerp,v} from './造型.js'

// The quay arcade, western belvedere and far-side walk each have a
// different relationship to the street. The stone steps stay outside
// the reserved thresholds. All stair lengths follow the actual curves.
export const routes=[
 // radius, azimuth at foot and head, base, rise to, clear width, flights, toward deck
 [39.475,-54.74,-47.39,23.65,26.731,.676,7,-1],
 [46.299,-96.316,-103.41,12.48,15.427,.57,7,-1],
 [42.492,171.57,179.73,12.48,16.251,.662,9,1]
]

const spans=seeds=>routes.map(row=>{
   const rest=seeds(.138,.193)
   const rails=Array.from({length:row[6]},()=>[seeds(),seeds()])
   return {rest,rails}
})
export const landings=spans(rng(9618781)).map(o=>o.rest)
export function galleries(W,runners){
 const {tint,beam,box,arc,lathe,sweep,oval}=W
 const R=rng(9618781),repairs=spans(R)
 const north=n=>n===2
 for(const [id,[r,start,end,base,top,w,n,dir]] of routes.entries()){
    const H=top-base,angle=(end-start)*D
    const count=Math.ceil(H/(.021*n)),rise=H/(n*count)
    const da=angle/n,sign=Math.sign(da),L=Math.abs(da)*r
    const rest=repairs[id].rest,pitch=(L-rest)/count
    const az=t=>start*D+t*sign/r
    const pos=(t,h,x=0)=>polar(r+x,az(t),base+h)
    const set=(u,y,x,l,b,d)=>box(pos(u,y,x),l,b,d,az(u))
    const width=w*.5
    const height=u=>H*u/n
    // Each flight is a seated stone stringer and a stack of independent
    // treads. Bronze straps cross the ends of the earlier courses.
    for(let i=0;i<n;i++){
       const u=i*L,q=height(i)
       tint('stone')
       const slant=Math.atan2(H/n,L-rest)
       const axis=new T.Quaternion().setFromEuler(new T.Euler(0,az(u+.5*(L-rest)),sign*slant,'YXZ'))
       box(pos(u+.5*(L-rest),q+.5*H/n-.128),Math.hypot(H/n,L-rest)+.058,.192,w+.01,axis)
       // Bed the landing into the final riser without covering the tread below it.
       set(u+L-rest*.5,q+H/n-.105,0,rest+.01,.212,w+.076)
       for(let k=0;k<count;k++){
          const t=u+(k+.5)*pitch
          tint(k%9?i%4===1?'oldPaving':'paver':'lane')
          set(t,q+rise*(k+1)-.028,0,pitch*1.048,.056,w)
          if(k===0||k===count-1){
             tint(k?'patina':'bronze');set(t,q+rise*(k+1)+.0014,0,.009,.003,w-.092)
          }
       }
       for(let side of [-1,1]){
          const x=side*(width-.025),crown=q+H/n
          const p=(t,k)=>pos(u+t,q+k,x)
          const toe=p(.003,.026),cap=p(L-rest,H/n+.029)
          const hand=p(.003,.165),high=p(L-rest,H/n+.165)
          tint('stone')
          beam(toe,cap,.038,.038,6)
          beam(cap,p(L,H/n+.029),.04,.04,6)
          if(i===0){
             set(.005,.062,x,.135,.194,.131)
             set(.005,.181,x,.152,.043,.152)
          }
          const d=u+L-rest*.447
          tint('pier')
          set(d,crown+.059,x,.121,.206,.113)
          set(d,crown+.169,x,.141,.039,.132)
          tint('bronze')
          set(d,crown+.193,x,.061,.018,.061)
          if(repairs[id].rails[i][side<0?0:1]<.236&&id!==2)continue
          const endPoint=p(L,H/n+.162)
          tint(i%3===0?'bronze':'patina')
          beam(hand,high,.0117,.0124,8);beam(high,endPoint,.012,.012,7)
          for(let j=0;j<6;j++){
             const s=j/6
             beam(toe.clone().lerp(cap,s),hand.clone().lerp(high,s),j%3?.005:.009,.0068,5)
          }
       }
       // Open underneath, so the stairs do not mask the arch behind them.
       const d=u+L-rest*.47,crown=q+H/n
       tint('stone')
       for(const side of [-1,1]){
          const x=side*(width-.041)
          set(d,crown*.5-.125,x,.159,crown+.091,.146)
          for(let [y,h,w] of [[.074,.179,.243],[.173,.043,.219],[crown-.259,.111,.202]])
            set(d,y,x,w,h,w*.906)
          if(i>1){
            beam(pos(d,crown-.593,x),pos(d+.349,crown-.103,x),.075,.057,7)
            beam(pos(d,crown-.604,x),pos(d-.311,crown-.316,x),.065,.061,7)
          }
       }
       set(d,crown-.201,0,.274,.146,w+.079)
    }
    // A landing reaches the next floor. Leave a gap in the outer rail here.
    const last=n*L
    const across=dir*(north(id)?1.487:1.262)
    tint('paver')
    set(last+.207,H-.081,across*.5,.676,.161,Math.abs(across)+w)
    for(let side of [-1,1]){
       const p=pos(last+.46,H-.12,across*side*.29+.5*across)
       lathe(pos(last+.428,-.136,across*side*.29+.5*across),[[.244,0],[.249,.277],[.179,.34],[.161,.45],[.133,H-.39],[.183,H-.341],[.223,H-.158],[.252,H-.127],[.255,H+.045]],14)
       if(side===dir)beam(p,pos(last-.126,H-.67,.057),.082,.093,6)
    }
    tint('slab')
    set(last+.517,H+.074,across*.5,.106,.204,Math.abs(across)+w)
    set(last+.516,H+.188,across*.5,.131,.047,Math.abs(across)+w+.028)
 }
 // Keys and jambs are built around the actual openings in the old arcades.
 // Their back faces are visible between the through-arches from the inner walk.
 for(const [id,[r,a,b,y,h,n,depth]] of [
    [38.47,-57,-31,23.49,2.99,6,3.51],[45.32,-114,-96,12.48,2.7,6,2.59],[46.44,158,191,12.48,3.52,9,3.64]
 ].entries()){
   const span=(b-a)*D/n,rise=(h-.31)*.36,vertical=y+h-.292-rise
   const start=a*D
   const length=r*span,half=length*.357
   const at=(u,q,d=0)=>polar(r+d,start+u*span,q)
   const lay=(u,q,d,w,z,l)=>box(at(u,q,d),w,z,l,start+u*span)
   for(let j=0;j<=n;j++){
      const full=j>0&&j<n
      const p=at(j,y,.259)
      tint(id===2?'slab':'pier')
      const w=length*(full?.091:.073)
      const e=vertical-y
      lathe(p,[[0,-.025],[w*1.32,-.025],[w*1.31,.167],[w*1.19,.229],[w*.91,.296],[w*.788,e-.202],[w*.915,e-.147],[w*1.15,e-.118],[w*1.219,e+.034],[w*.986,e+.096],[0,e+.096]],13)
      if(j===n&&id===0)continue
      tint('stone')
      if(id===0||north(id)&&j%2===1){
         lay(j,y+h-.228,.39,.376,.518,.266)
         lay(j,y+h-.347,.37,.421,.083,.303)
         lay(j,y+h-.429,.312,.278,.093,.265)
      }
      if(!full&&j===n)continue
      for(let k=0;k<13;k++){
         const phi=(k+.5)*PI/13
         const cx=(half+.064)*cos(phi),cy=vertical+(rise+.063)*sin(phi)
         const bearing=start+span*(j+.5+cx/length)
         const Q=new T.Quaternion().setFromEuler(new T.Euler(0,bearing,phi-PI/2,'YXZ'))
         const len=Math.hypot((half+.064)*sin(phi),(rise+.063)*cos(phi))*PI/13
         tint(k===6?'slab':'stone')
         box(at(j+.5+cx/length,cy,.337),len*.984,k===6?.199:R(.119,.146),k===6?.24:.122,Q)
      }
      if(j%3===2||north(id)&&j%3===1){
         tint('patina')
         beam(at(j+.5,vertical+rise+.11,.417),at(j+.5,vertical+rise+.11,.533),.067,.081,10)
      }
   }
   // The flat roof at the end of the west street was once a small court.
   // Its missing rail, choked drains and displaced stones leave a clear path.
   const top=y+h+.216
   const broken=id===0
   const u0=id===1?3.67:id===2?3.846:0,u1=id===2?6.211:n
   for(let j=0;j<n*4;j++){
      let u=(j+.5)/4
      const w=length/4
      tint(j%5===0?'paver':'pier')
      lay(u,top-.166,.276,w-.008,.151,.573)
      if(u<u0||u>u1||broken&&u>1.827&&u<2.46||id===1&&u<4.193)continue
      const left=broken&&u>3.93
      const lost=left&&R()<.63
      if(lost)continue
      const x=left?R(.057,.173):north(id)?.15:.271
      tint('slab')
      lay(u,top+.5*x-.009,.176,w-.017,x+.017,.272)
      if(left)continue
      tint(j%5===0?'oldPaving':'paver')
      lay(u,top+x+.023,.174,w-.01,.057,.311)
   }
   if(id===2){
      // A little court between the two inhabited-looking rows. No shop signs
      // or furniture obstruct the sightline from the street to the port.
      tint('oldPaving')
      for(let j=0;j<13;j++)lay(3.768+(j+.5)*.192,top+.013,-.667,.184*length,.039,1.003)
      continue
   }
   if(id===1){
      for(let j=0;j<9;j++){
         let u=3.494+.261*j
         tint(j%3?'paver':'lane')
         lay(u,top+.007,-.566,.261*length-.009,.044,1.244)
      }
      continue
   }
   for(let j=0;j<n*5;j++){
      const u=(j+.5)*.2
      for(let k=0;k<4;k++){
         if(R()<.071)continue
         tint(R()>.22?'oldPaving':'paver')
         lay(u,top+.011+R(-.007,.01),-.286-k*.807,.192*length-.021,.043,.791)
      }
   }
   // Chipped columns with low fluting. Stumps begin on individual square
   // bases. The two tallest ones still carry part of their stone beam.
   for(let [j,H] of [[.24,.616],[1.112,.39],[3.115,1.627],[4.048,1.627],[5.011,.636],[5.695,.406]]){
      const pos=at(j,top,-2.622)
      tint('paver')
      lay(j,top+.044,-2.622,.748,.086,.712)
      lathe(pos,[[0,.078],[.294,.078],[.294,.196],[.256,.22],[.247,.277],[.217,.323],[.193,H],[0,H]],16)
      if(H<1)continue
      for(let i=0;i<11;i++){
         const k=TAU*i/11
         const start=polar(.215,k,top+.33,pos.x,pos.z)
         beam(start,polar(.192,k,top+H-.12,pos.x,pos.z),.018,.016,5)
      }
      lathe(pos,[[.181,H-.163],[.218,H-.121],[.249,H+.017],[.284,H+.049],[.322,H+.177],[0,H+.177]],16)
      lay(j,top+H+.216,-2.622,.687,.112,.643)
   }
   tint('slab')
   arc(r-2.622,.611,start+span*2.926,start+span*4.187,top+1.883,top+2.181,12)
   arc(r-2.622,.72,start+span*3.02,start+span*4.153,top+2.179,top+2.269,11)
   tint('chalk')
   beam(at(4.69,top+.182,-1.72),at(5.261,top+.197,-2.077),.18,.222,15)
   for(let [az,d,s] of [[.39,-1.837,.568],[.198,-.178,.691],[1.29,-2.487,.679],[3.764,-2.778,.546],[4.847,-.046,.661],[5.454,-.263,.724],[5.674,-2.418,.374]]){
      const t=start+az*span
      for(let i=0;i<14;i++){
         tint('bush')
         const w=s*R(.17,.508),m=R(-.416,.416)*s
         const u=az+m/length,z=d+s*R(-.443,.423)
         oval(at(u,top+.039+.11*w,z),w*1.371,w*.873,w,t,1)
      }
      for(let i=0;i<7;i++){
         tint('pier')
         const yaw=t+R(-.719,.627),w=s*R(.079,.465)
         box(at(az+R(-.289,.289),top+.017+w*.163,d+R(-.284,.261)),w,.46*w,.64*w,yaw)
      }
      // Slender roots descend the outer return into the surviving arch.
      if(d<-.611)continue
      for(let i=0;i<3;i++){
         const l=R(.54,1.689),u=az+R(-.138,.094)
         const pt=(v,q,x)=>at(u+v,top+q,x)
         const line=[pt(.028,.078,-.18),pt(-.038,.396,.216),pt(-.066,.046,.611),pt(.012,-.38*l,.577),pt(.104,-.81*l,.488),pt(.117,-l,.46)]
         tint('bark')
         sweep(line,[.043,.037,.034,.026,.022,.003],7,20,.056)
         runners.push({line,a:t,width:.078})
      }
   }
 }
 W.tint()
}
