import {lowDeck,highDeck} from './台地.js'
import {winch,quayApron} from './泊岸.js'
import {sill} from './预留.js'
import * as T from 'three'
import {v,polar,D,TAU,PI,lerp,sin} from './造型.js'

// The docking box is free of permanent structure from below. A 10 m design
// unit is used for clearance studies, not an assertion of canonical scale.
export const berth={length:34.5,width:10.5,cz:-38.4,floor:1.25,zInner:-33.15,zOuter:-43.65}
export const bollards=[-15.91,-13,-10.64,-8.29,-5.47,-2.23,2.23,5.47,8.29,10.64,13,15.91]
export function port(W){
 const {group,put,box,beam,lathe,arc}=W
 const at=(r,a,y,w,h,d)=>box(polar(r,a,y),w,h,d,a)
 const {floor,zInner,zOuter,cz}=berth
 group('quay','下城 · 靠泊开口与门前平台')
 const deck=new T.Shape()
 deck.absarc(0,0,47.68,0,TAU,false)
 const hole=new T.Path()
 hole.moveTo(-17.25,-zInner-.118);hole.lineTo(17.25,-zInner-.118);hole.lineTo(17.25,-zOuter+.118);hole.lineTo(-17.25,-zOuter+.118);hole.closePath()
 deck.holes.push(hole)
 // The southwest span has lost a patch of its lower apron too. Keep
 // a wide continuous inside walk and both radial structural beams.
 const breach=new T.Path()
 for(const [i,[theta,r]] of [[-48.49,42.52],[-48.07,43.29],[-48.73,44.92],
   [-48.17,45.18],[-47.97,46.28],[-46.11,46.45],[-45.38,46.19],[-44.63,46.29],
   [-43.88,46.02],[-42.57,46.25],[-41.76,46.05],[-41.69,45.44],[-41.24,44.28],
   [-41.81,43.69],[-41.47,42.37],[-42.17,41.776],[-44.58,41.739],[-45.16,42.179],
   [-46.13,41.791],[-47.25,41.92]].entries()){
   const p=polar(r,theta*D,0)
   breach[i?'lineTo':'moveTo'](p.x,-p.z)
 }
 breach.closePath()
 deck.holes.push(breach)
 const well=new T.Path()
 well.absarc(0,0,28.86,0,TAU,true);deck.holes.push(well)
 const plate=new T.ExtrudeGeometry(deck,{depth:1.17,bevelEnabled:false,curveSegments:142})
 plate.rotateX(-PI/2);put(plate,v(0,floor-1.17,0))
 // Retaining lip and a pair of continuous routes to the entry portals.
 for(const [z,dir] of [[zOuter,-1],[zInner,1]]){
    for(let i=-23;i<23;i++){
      box(v((i+.5)*.75,floor-.469,z+dir*.356),.742,.958,.472)
      if(i%2===0)box(v((i+.5)*.75,.278,z+dir*.381),.222,1.02,.53)
    }
    box(v(0,.004,z+dir*.336),34.53,.39,.52)
    box(v(0,.972,z+dir*.194),34.508,.293,.319)
    box(v(0,1.18,z+dir*.154),34.506,.143,.281)
    for(const X of bollards){
      const p=v(X,floor,z+dir*.312)
      winch(W,p,.076*sin(X*4.31),Math.cos(X*1.46)>.019)
    }
    // Railings interrupted at the three gangways.
    const intervals=dir===1?[[-17.25,-7.41],[-5.67,-.802],[.802,5.67],[7.41,17.25]]:[[-17.25,17.25]]
    for(const [a,b] of intervals){
      const count=Math.ceil((b-a)/.5)
      for(let i=0;i<=count;i++)box(v(lerp(a,b,i/count),floor+.071,z+dir*.086),.018,.149,.022)
      for(let H of [.068,.145])box(v((a+b)/2,floor+H,z+dir*.086),b-a,.017,.019)
    }
 }
 for(let s of [-1,1]){
   box(v(s*17.56,.477,cz),.61,1.51,10.51)
   for(let j=0;j<6;j++)box(v(s*17.578,.16,cz-4.5+1.8*j),.62,1.02,.19)
   box(v(s*17.55,.04,cz),.6,.38,10.55)
   const xs=s*17.39
   for(let j=0;j<23;j++)box(v(xs,1.327,cz-5.17+j*.47),.027,.155,.026)
   box(v(xs,1.404,cz),.031,.028,10.34)
 }
 quayApron(W,berth)
 // The markers in the GLB are on the finished sill, including masonry
 // that crosses a change of floor finish. Keep the three approach lanes clear.
 for(const i of [14,15,16])at(30.72,TAU*i/30,sill.dock-.059,2.52,.118,1.712)
 for(const k of [-81,45])at(48.3,k*D,sill.outer-.103,5.76,.206,2.641)
 for(const j of [-3,5])at(33.05,(j+.5)*TAU/17+.104,sill.upper-.114,2.69,.228,2.33)
 // Recessed annular ceiling ribs stop short of the vertical ship box.
 for(const r of [32,35.4,42.12,46.63]){
    const trim=r===32?0:r===46.63?.392:r<36?.59:.452
    if(r===42.12){
      arc(r,.31,-PI+trim,-48.63*D,-.324,.116,72)
      arc(r,.31,-41.23*D,PI-trim,-.324,.116,124)
    }else arc(r,.31,-PI+trim,PI-trim,-.324,.116,196)
 }
 for(let i=-15;i<=15;i++){
   const a=i*10*D
   at(38.83,a,-.076,.58,.6,17.2)
   at(38.31,a,-.41,.34,.16,14.61)
   at(45.96,a,-.36,.94,.87,2.17)
 }
 group('ties','可见承重券、横梁与外廊')
 function support(a,r,span,size=1){
    const p=polar(r,a,floor)
    lathe(p,[[0,0],[1.16,0],[1.16,.31],[.93,.51],[.9,.78],[.78,1.08],[.68,6.68],[.76,6.92],
      [.96,7.05],[.96,7.36],[1.48,8.4],[1.5,8.97],[0,8.97]].map(([w,y])=>[size*w,y]),24)
    for(let d of [-1,1]){
      const p0=polar(r,a,7.87),p1=polar(r,a+d*span,10.41)
      beam(p0,p1,.38*size,.63*size,10)
    }
 }
 // A 360° load path above the port bay. No columns run through the apron.
 arc(40.28,2.08,-PI,PI,9.93,10.94,192)
 arc(40.28,2.89,-PI,PI,10.36,10.66,192)
 for(let i=-7;i<=7;i++)support(i*20*D-.032,38.83,.123,i%3===0?1.28:.92)
 // The dock roof uses cross beams between the hall and the outer wall.
 for(let x of [-16.28,-12.54,-7.05,-2.891,2.891,7.05,12.54,16.28]){
   const zi=-Math.sqrt(31.18**2-x**2)+.22,zo=-Math.sqrt(47.12**2-x**2)
   box(v(x,10.34,(zi+zo)/2),.58,.79,zi-zo)
   box(v(x,9.864,(zi+zo)/2),.78,.22,zi-zo)
   if(Math.abs(x)>4){
      beam(v(x,7.89,zi),v(x,10.04,zi-3.6),.22,.355)
      beam(v(x,8.16,zo),v(x,10.04,zo+2.66),.21,.32)
   }
 }
 // Sections of open sky alternate with planted walks above the lower hall.
 for(let [lo,hi] of lowDeck){
   arc(44.23,7.36,lo,hi,11.92,12.48,45)
   arc(44.2,7.75,lo,hi,11.72,12.02,45)
 }
 for(let i=-9;i<9;i++){
   const a=i*18*D
   if(i===-2||i===3)continue
   at(44.37,a,11.69,1.53,1.19,8.22)
   at(44.37,a,12.375,1.61,.206,8.22)
   for(const s of [-1,1])at(44.35,a+s*.0175,12.574,.146,.207,8.04)
 }
 // Leave landing edges behind the outer doors. No internal stair or floor plan.
 for(let k of [-6,3]){
    const a=(k+.5)*20*D-.032
    arc(39.46,6.38,a-.093,a+.093,11.938,12.49,19)
    for(let j of [-1,1])at(38.55,a+j*.087,11.787,.434,.38,4.44)
 }
 // Connecting walks sit against the second ring, outside the reserved rooms.
 for(let [a,b] of highDeck){
    arc(36.8,5.17,a,b,23.06,23.49,48)
    arc(38.61,.59,a,b,22.88,23.16,48)
    for(let u=a+.055;u<b;u+=.151)at(37.49,u,22.86,.613,.636,4.78)
 }
}
