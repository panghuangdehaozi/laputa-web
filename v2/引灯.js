import * as T from 'three'
import {polar,v,rng,D,PI,TAU,sin,cos,max,min} from './造型.js'
import {lift} from './云梯.js'

// Along the open arcade, a recessed track of salt-worn stone and fired
// tiles connects the unloading quay to the west windlass. Its turning
// circle clears the last of the roof piers. Nothing crosses the ship box.
const H=1.25,at=(r,a)=>polar(r,a*D,H)
const way=[
   v(-16.899,H,-31.994),v(-17.919,H,-31.983),v(-18.572,H,-31.808),
   v(-19.539,H,-30.78),at(36.37,-145)
]
for(let a=-142;a<=-81;a+=2)way.push(at(36.37,a))
way.push(at(36.382,-80.571),at(36.459,-79.728),at(36.686,-78.979),
   at(37.198,-78.327),at(37.74,-78.026))
for(let r of [38.35,40.27,41.38,43.19,45.73,47.58])way.push(polar(r,lift.angle,H))
const route=new T.CatmullRomCurve3(way)
route.arcLengthDivisions=1300
const length=route.getLength()
export const portWay=route.getSpacedPoints(246)
const aim=(p,z=0)=>p.clone().add(v(0,z,0))
function along(m){
   const t=min(1,max(0,m/length)),q=route.getPointAt(t),dir=route.getTangentAt(t)
   const az=Math.atan2(dir.x,dir.z),fore=polar(1,az,0),east=polar(1,az+PI*.5,0)
   const w=(x,h=0,z=0)=>aim(q,h).addScaledVector(east,x).addScaledVector(fore,z)
   return {w,az,q}
}
function landing(W){
 const {tint,box,raw,put,cyl,lathe,beam}=W
 const R=rng(571233)
 // The individual courses follow the bend; they are not chords of a
 // single large planar decal. Stone edges are chipped in plan and section.
 function stone(P,base,face){
    tint(face)
    let x=[],idx=[]
    const plane=(p,q,r,s)=>{
       const k=x.length/3
       for(let e of [p,q,r,s])x.push(e.x,e.y,e.z)
       idx.push(k,k+1,k+2,k,k+2,k+3)
    }
    const O=P.reduce((a,b)=>a.add(b),v(0,0,0)).multiplyScalar(.25)
    const top=P.map(p=>p.clone().lerp(O,.019))
    const lip=P.map(p=>aim(p,-.0028))
    plane(...top)
    for(let j=0;j<4;j++){
       const n=(j+1)%4
       plane(top[n],top[j],lip[j],lip[n])
       plane(lip[n],lip[j],base[j],base[n])
    }
    const g=raw(x,idx),uv=[],a=R(0,TAU),b=R(1.11,2.44)
    for(let k=0;k<x.length;k+=3)uv.push(x[k]*b+a,x[k+2]*b+a*.287)
    g.setAttribute('grainMap',new T.Float32BufferAttribute(uv,2))
    put(g)
 }
 const stamp=(s,r)=>{
    const {q,az,w}=along(s)
    tint('harbour')
    cyl(aim(q,.0088),r,r,.0127,28)
    tint('oldGold')
    lathe(q,[[r-.015,.0156],[r,.0156],[r,.0123]],28)
    // A winged point towards the lift, a smaller upward glint on the tip.
    const spot=(x,z,y)=>w(x*r,y,z*r)
    const triangle=(P,mat)=>{
       tint(mat)
       put(raw(P.flatMap(p=>p.toArray()),[0,1,2]))
    }
    for(let side of [-1,1]){
       triangle([spot(0,.863,.016),spot(.546*side,-.385,.016),spot(0,-.129,.019)],side===1?'ceramic':'oldGold')
       for(let j=0;j<4;j++){
          const a=side*(.734+j*.497)
          tint('bronze')
          beam(spot(.695*sin(a),.695*cos(a),.016),spot(.84*sin(a),.84*cos(a),.016),.0034,.0034,5)
       }
    }
    tint('deckLamp')
    cyl(spot(0,-.476,.016),.011,.012,.003,9)
 }
 let low=0,index=0
 while(low<length-.002){
    let end=min(length,low+R(.132,.281))
    if(length-end<.089)end=length
    const {w:a}=along(low+.00094),{w:b}=along(end-.00094)
    const cut=[-.413,-.336,-.29,-.108+R(-.048,.043),.105+R(-.042,.043),.29,.336,.413]
    for(let k=0;k<7;k++){
       const x=cut[k]+.00091,y=cut[k+1]-.00091
       const bevel=k===0||k===6
       const band=k===1||k===5
       const mat=band?(index%9===0?'oldGold':index%17===3?'patina':'ceramic'):
          bevel?'dockSlate':R()<.093?'silverFlag':R()<.612?'limeFlag':'goldFlag'
       const h=band?.011:bevel?.008:R(.0084,.0108)
       const plane=z=>[a(x,z),b(x,z),b(y,z),a(y,z)]
       stone(plane(h),plane(-.002),mat)
    }
    if(index%4===2){
       const {w,az}=along((low+end)/2)
       for(let side of [-1,1]){
          tint('oldGold')
          box(w(.313*side,.0118),.024,.005,.024,az+.7854)
       }
    }
    index++;low=end
 }
 let i=0
 for(let s=.399;s<length-.2;s+=3.192)stamp(s,i++%4===0?.228:.137)
}

// Oil lamps occupy one verge at a time except where the road turns.
// The upper and lower metal caps protect a hand-blown, faceted shade.
export const wayLights=[]
for(let j=0;j<=11;j++){
   const a=-145+5.8*j,side=[-1,1,1,-1,1,-1,-1,1,1,-1,1,-1][j]
   wayLights.push([at(36.37+.502*side,a),j===2||j===7?.374:j%3?.242:.164])
}
for(let k of [38.99,42.24,45.49]){
   for(let side of [-1,1]){
      if(k===42.24&&side>0)continue
      wayLights.push([polar(k,lift.angle+side*.552/k,H),k===42.24?.389:.233])
   }
}
function beacons(W){
 const {box,tint,cyl,beam,lathe}=W
 for(let [j,[q,h]] of wayLights.entries()){
    const a=Math.atan2(q.x,q.z)
    const p=(d,y,t=0)=>aim(q,y).add(polar(d,t+a,0))
    tint('dockSlate')
    box(aim(q,.014),.139,.049,.139,a)
    tint('paver')
    box(aim(q,.043),.124,.016,.124,a)
    tint('harbour')
    lathe(q,[[.057,.043],[.057,.061],[.044,.069],[.036,.079],[.019,h-.087],[.03,h-.073],[.031,h-.059],[.063,h-.043],[.055,h-.039]],8)
    tint('moorRail')
    for(let [d,r] of [[.068,.044],[h-.079,.026],[h-.048,.065]]){
       cyl(aim(q,d),r+.001,r,.007,9)
    }
    tint('deckLamp')
    lathe(q,[[.031,h-.041],[.047,h-.023],[.04,h+.034],[.023,h+.043]],8)
    tint('oldGold')
    for(let k=0;k<7;k++){
       const u=k*TAU/7
       beam(p(.051,h-.047,u),p(.043,h+.038,u),.004,.0025,5)
    }
    tint(j%5===1?'bronze':'patina')
    lathe(q,[[0,h+.037],[.068,h+.037],[.071,h+.044],[.057,h+.048],[.026,h+.07],[.013,h+.09],[0,h+.093]],8)
    tint('oldGold')
    lathe(q,[[.068,h+.041],[.07,h+.043],[.069,h+.047]],8)
    beam(aim(q,h+.076),aim(q,h+.109),.017,.003,7)
 }
}

// The same masonry order serves four positions along the haunch, with
// courses of overlaid basalt, cast bronze and occasional green enamel.
// Below each collar are short downward fins, some lost to weathering.
function heels(W){
 const {box,lathe,tint,put,raw,beam}=W
 const R=rng(567322)
 for(let i=-7;i<=7;i++){
    const a=i*20*D-.032,q=polar(38.83,a,H)
    const heavy=i%3===0,r=heavy?1.28:.92
    const p=(radius,y,b)=>q.clone().add(polar(radius*r,a+b,r*y))
    const at=(mat,A,n=24)=>{
       tint(mat)
       lathe(q,A.map(([d,y])=>[d*r,y*r]),n)
    }
    at('dockSlate',[[1.091,.002],[heavy?1.221:1.291,.002],[heavy?1.213:1.288,.087],[heavy?1.209:1.249,.128],[1.166,.13],[1.162,.301],[1.137,.341],[1.102,.341]])
    at('harbour',[[1.127,.231],[1.172,.231],[1.175,.27],[1.134,.28]])
    at('oldGold',[[1.156,.264],[1.177,.268],[1.174,.281],[1.129,.281]])
    at('brine',[[1.164,.135],[1.175,.141],[1.178,.207],[1.164,.213]])
    at('kelpStone',[[1.155,.29],[1.167,.302],[1.069,.401],[.982,.405]])
    at('limeFlag',[[.902,.401],[1.067,.401],[1.031,.467],[.971,.478],[.959,.524],[.846,.541]])
    at('saltGrey',[[.906,.498],[.965,.527],[.939,.639],[.929,.69],[.896,.712]])
    at('harbour',[[.875,.699],[.949,.699],[.957,.754],[.931,.813],[.877,.816],[.828,.896],[.819,.887]])
    const wrap=heavy?1.116:1.392
    at(i%2?'pipe':'harbour',[[.744,wrap],[.811,wrap],[.839,wrap+.046],[.815,wrap+.422],[.765,wrap+.499]])
    for(let h of [wrap+.054,wrap+.378]){
       at('moorRail',[[.799,h],[.843,h],[.841,h+.034],[.808,h+.057]])
    }
    for(let j=0;j<24;j++){
       const t=TAU*(j+.5)/24
       const w=TAU/24
       if(j%2||R()<.71){
          tint('oldGold')
          beam(p(.831,wrap+.202,t),p(.852,wrap+.202,t),.043*r,.039*r,6)
       }
       if(R()<.115)continue
       // An overlapping cast scale, with a raised beaded edge. Give it a
       // proper return above the stone shaft even on a heavily worn band.
       const flat=heavy||i%3===1
       const height=wrap-.084-R(.061,flat?.183:.306)
       const point=(u,h,k=0)=>p(.807+.026*sin(h*PI)+k,wrap+.013+(height-wrap-.013)*h,t+u*w)
       const sections=flat?[[0,.402],[.414,.397],[.722,.289],[.94,.126],[1.,.042]]
          :[[0,.391],[.169,.409],[.429,.271],[.705,.132],[.926,.071],[1.,.021]]
       const x=[],I=[]
       function strip(a,b,c,d){
          const k=x.length/3
          for(let e of [a,b,c,d])x.push(e.x,e.y,e.z)
          I.push(k,k+1,k+2,k,k+2,k+3)
       }
       for(let k=1;k<sections.length;k++){
          const [y0,u0]=sections[k-1],[y1,u1]=sections[k]
          for(let sign of [-1,1]){
             const A=point(u0*sign,y0),B=point(u1*sign,y1)
             const top=point(0,y0,.021),tip=point(0,y1,.021)
             strip(top,A,B,tip)
             strip(A,point(u0*sign,y0,-.077),point(u1*sign,y1,-.077),B)
          }
       }
       tint(flat?'pipe':'harbour')
       put(raw(x,I))
       tint('moorRail')
       for(let sign of [-1,1]){
          for(let k=1;k<sections.length;k++){
             const [y0,u0]=sections[k-1],[y1,u1]=sections[k]
             beam(point(u0*sign,y0,.001),point(u1*sign,y1,.001),.005*r,.005*r,5)
          }
       }
       tint(j%3===0?'oldGold':'bronze')
       beam(point(0,.214,.022),point(0,.831,.022),.017*r,.003*r,6)
    }
    if(i%4!==2){
       const N=heavy?32:24
       const h=.167+.043*R()
       for(let j=0;j<N;j++){
          const b=j*TAU/N,d=1.277+h*.5
          if(R()<.081)continue
          tint(j%6===0?'dockSlate':R()<.385?'saltGrey':'kelpStone')
          box(p(d,.004,b),TAU*r*1.239/N,.019,h*r,a+b)
       }
    }
    // Higher up, a recessed course and alternating ring catch the cold skylight.
    const high=heavy?4.321:5.871
    at('dockStone',[[.737,high],[.801,high],[.803,high+.042],[.863,high+.108],[.861,high+.208],[.772,high+.262]])
    at('bronze',[[.839,high+.127],[.876,high+.127],[.877,high+.152],[.832,high+.157]])
 }
}
export function westGallery(W){
 W.group('lampway','下城 · 西门引灯道、海蓝嵌砖与铜星','dockSlate')
 landing(W)
 beacons(W)
 W.group('pierCollars','下城 · 券柱护脚与铜箍','dockStone')
 heels(W)
}
