import * as T from 'three'
import {v,polar,rng,PI,TAU,D,sin,cos,lerp,facade} from './造型.js'

export const courts=[
 // radius, initial bearing, platform, height, column spacing, surviving lengths
 [43.476,52,12.48,3.45,.055,[1,1,1,.71,.21,.056,.217,1,1]],
 [37.56,127,23.49,3.23,.061,[1,1,1,.18,.69]],
 [43.36,-18,12.48,3.58,.0647,[.42,1,1,1,1,.33]]
]
// Rolled acanthus tips and a narrow abacus cast separate shadows onto
// the flutes. The broken corners retain their worn central bead.
function capital(W,p,theta,which,i){
 const {tint,lathe,beam,oval,sweep}=W
 const R=rng(2073+53*which+7*i),n=which===1?12:16
 const at=(a,d,h)=>polar(d,a,p.y+h,p.x,p.z)
 tint('paver')
 lathe(p,[[.291,-.276],[.307,-.27],[.313,-.249],[.323,-.236],[.321,-.226],[.315,-.219],[.293,-.207]],36)
 if(which===2)return
 tint('lane')
 lathe(p,[[.297,-.117],[.319,-.089],[.341,-.083],[.342,-.071],[.319,-.061]],34)
 for(let j=0;j<n;j++){
   const a=theta+TAU*j/n
   const broken=R()<.086
   const x=(u,d,z)=>at(a+u*TAU/n,d,z)
   if(which===0){
      const course=[[.49,.303,-.117],[.446,.342,-.064],[.263,.368,-.013],[.427,.439,.049],[.339,.482,.078],[.208,.491,.063],[.047,.481,.045]]
      const rings=course.slice(0,broken?R()>.5?4:2:7).map(([w,d,z],k)=>{
         const taper=k<2?.79:k>4?.73:1.
         let row=[]
         for(let u of [-1,-.698,-.226,0,.226,.698,1]){
             const ridge=.021*taper*(1.-Math.abs(u)**.423)
             const m=k<4?1:k===4?0:-1
             row.push(x(u*w,d+ridge*m-.002,z+Math.max(0,1-Math.abs(m))*ridge))
         }
         return row
      })
      tint(j%3?'stone':'paver')
      W.put(W.skin(rings,false,false))
      if(!broken){
         tint('stone')
         sweep([[.296,-.136],[.341,-.081],[.386,.004],[.464,.078],[.496,.059],[.488,.038]].map(([d,h])=>x(0,d,h)),[.011,.008,.012,.014,.013,.003],5,11)
      }
   }else{
      tint('lane')
      beam(x(0,.331,-.058),x(0,.453,.087),.023,.044,9)
      tint('paver')
      oval(x(0,.461,.078),.047,.031,.034,a,1)
   }
   if(!broken&&j%4){
      tint('pier')
      oval(x(.5,.319,-.173),.031,.023,.016,a,1)
   }
 }
 for(let sign of [-1,1]){
    const angle=theta+(sign<0?PI:0)
    tint('lane')
    for(let k of [-.336,.336]){
       const x=(h,z)=>at(angle,.457+z,h).add(polar(k,angle+PI/2,0))
       beam(x(.179,-.114),x(.179,.024),.068,.071,14)
       tint('paver');beam(x(.179,.022),x(.179,.037),.047,.039,12)
       tint('lane')
    }
 }
 tint('stone')
}
export function fragments(W){
 const {box,tint,beam,lathe,put,skin,sweep,oval}=W
 const R=rng(1042381)
 for(const [index,[r,deg,y,h,pitch,parts]] of courts.entries()){
   const b=deg*D,step=r*pitch
   const pt=(u,q,d=0)=>polar(r+d,b+pitch*u,y+q)
   const block=(u,q,d,w,H,D)=>box(pt(u,q,d),w,H,D,b+pitch*u)
   for(let [i,f] of parts.entries()){
     const p=pt(i,-.037),whole=f===1,H=h*f
     const style=index===2||i===7||i===8
     const theta=b+pitch*i
     if(index===1&&i===3)continue
     tint('slab')
     if(style)block(i,.063,0,1.02,.168,1.02)
     lathe(p,[[0,0],[.591,0],[.62,.078],[.596,.174],[.49,.217],[.479,.285],[.394,.322],[.387,.377],[.351,.428],[0,.428]],22)
     if(f<.13)continue
     tint(index===1?'pier':'stone')
     const n=98
     const levels=[[.271,.36],[.423,.35],[.501,.344]]
     if(f>.4)levels.push([.856,.338],[h*.33,.326])
     if(f>.79)levels.push([h*.666,.311])
     levels.push([H,.294])
     const lean=whole?0:R(-.154,.19)
     const rows=levels.map(([level,width],row)=>Array.from({length:n},(_,k)=>{
        const a=TAU*k/n+theta
        const fall=whole||row!==levels.length-1?0:.215*sin(2*a+.467)+.113*sin(5*a+i)+.21*cos(a)*f+R(-.072,.046)
        const warp=whole?0:level/H*lean
        const groove=[.974,.991,1.,1.,.982,.954,.952][k%7]
        return polar(width*groove,a,y+level+fall,p.x+warp,p.z-warp*.51)
     }))
     if(!whole)rows.push(Array.from({length:n},()=>v(p.x+lean,y+H-.085,p.z-lean*.51)))
     // Duplicate the back seam for cylindrical UVs. The piers use smaller
     // units than the large stones in the facade behind them.
     const column=skin(rows.map(row=>[...row,row[0]]),false,false)
     const uv=new Float32Array(column.attributes.position.count*2)
     for(let j=0;j<rows.length;j++)for(let k=0;k<=n;k++){
        const c=j*(n+1)+k
        uv[c*2]=k/n+i*.116
        uv[c*2+1]=(rows[j][k%n].y-y)*.377+.441*i
     }
     column.setAttribute('grainMap',new T.BufferAttribute(uv,2))
     put(column)
     if(!whole){
        if(index===0&&i===3){
           tint('bush')
           for(let m=0;m<9;m++){
             const w=R(.062,.158)
             oval(pt(i+R(-.171,.128),H+R(-.241,.031),R(-.211,.257)),w*1.21,w,w*.86,theta,1)
           }
        }
        continue
     }
     const top=pt(i,h)
     lathe(top,[[.286,-.23],[.325,-.202],[.325,-.134],[.305,-.125],[.33,-.043],[.371,-.018],[.396,.018],[.467,.104],[.451,.173],[0,.173]],24)
     block(i,h+.179,0,.929,.112,.91)
     capital(W,top,theta,index,i)
     if(style){
        tint('inlay')
        for(const s of [-1,1])beam(pt(i+s*.123,h+.036,.243),pt(i+s*.123,h+.036,.435),.073,.083,12)
     }
     if(parts[i+1]!==1)continue
     const width=step+.091
     tint('stone')
     block(i+.5,h+.252,0,width,.081,.892)
     block(i+.5,h+.417,0,width,.281,.738)
     block(i+.5,h+.557,0,width,.092,.887)
     block(i+.5,h+.649,0,width+.04,.124,1.072)
     tint('pier')
     const nkeys=index===1?7:9
     for(let j=0;j<nkeys;j++){
        if(R()<(style?.079:.156))continue
        const u=i+(j+.5)/nkeys
        block(u,h+.481,.428,.117,.14,.146)
     }
     // A small masonry gable on the intact east porch.
     if(index===0&&i===0||index===2&&i===2){
        const pitchU=index===0?2:1
        const w=pitchU*step,mid=i+.5*pitchU
        const start=pt(i-.138,h+.71),end=pt(i+pitchU+.138,h+.71)
        const rise=pt(mid,h+.793+w*.174)
        const layers=[]
        for(let offset of [-.375,.375]){
           const line=[start,end,rise].map(p=>p.clone().add(polar(offset,b+pitch*mid,0)))
           layers.push(line)
           const tri=W.raw(line.flatMap(q=>q.toArray()),[0,1,2])
           put(tri)
        }
        put(skin(layers))
        for(let k of [-1,1]){
           const a=pt(mid,h+.801+w*.174,.282),to=pt(mid+k*(pitchU*.5+.175),h+.713,.281)
           beam(a,to,.127,.144,8)
           beam(pt(mid,h+.781+w*.174,-.31),pt(mid+k*(pitchU*.5+.181),h+.704,-.31),.127,.139,8)
        }
        tint('patina')
        beam(pt(mid,h+.974,.273),pt(mid,h+.974,.474),.185,.166,15)
     }
   }
   // The lintel has dragged one section of the shaft down with it. The
   // fragments sit on the terrace, outside the footprint of the approach.
   const debris=index===0?[[4.51,.433,.78,.76,.49],[5.793,.348,.525,-.21,.462]]:
      index===1?[[3.11,.279,.31,-.31,.37]]:[[.426,.264,-.296,.34,.48]]
   for(let [u,q,d,t,w] of debris){
      const a=pt(u-t*.55,q-.102,d-.593),c=pt(u+t*.53,q+.067,d+.68)
      const dir=c.clone().sub(a)
      tint('stone')
      beam(a,c,w*.803,w*.76,17)
      const v0=a.clone().addScaledVector(dir,.23),v1=a.clone().addScaledVector(dir,.34)
      beam(a,v0,w,w*.94,17)
      beam(v0,v1,w*.91,w*.87,17)
      for(let k=0;k<14;k++){
        const size=R(.051,.271)
        const off=R(-.633,.445),depth=R(-.83,.93)
        const twist=new T.Quaternion().setFromEuler(new T.Euler(R(-.61,.543),b+off*1.11,R(-.46,.46),'YXZ'))
        box(pt(u+off,.27*size,d+depth),size*1.41,size*.81,size*R(.84,1.93),twist)
      }
   }
   for(let [mid,length,span] of (index===0?[[.11,1.633,.57],[1.91,2.485,.87],[7.644,1.446,.42]]:index===1?[[.14,.873,.746],[1.743,1.285,.36]]:[[1.58,1.456,.89],[3.86,2.381,.616]])){
     tint('bush')
     for(let j=0;j<9;j++){
        const w=R(.052,.149)
        oval(pt(mid+R(-.5,.5)*span,h+.692+w*.074,R(-.114,.204)),w*1.518,w*.741,w,R(0,PI))
     }
   }
 }
 W.tint()
}
