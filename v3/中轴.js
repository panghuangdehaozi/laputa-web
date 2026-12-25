// Shared metre plan. X and Z use the city axis. Elevations
// below are relative to the south sill. The exterior runs at 10 m per unit.
import {dims} from '../v2/造型.js'
import {anchors} from '../v2/预留.js'

const {sin,cos,sqrt,atan2,hypot,PI}=Math
const south=anchors().getObjectByName('Entry_Tower_South')
export const unitM=10
export const groundM=unitM*south.position.y
export const axis=[dims.axis[0]*unitM,dims.axis[2]*unitM]
export const gate={
  name:south.name, x:south.position.x*unitM,z:south.position.z*unitM,
  angle:south.rotation.y, width:south.userData.widthM, height:south.userData.clearHeightM,
  reserve:south.userData.depthM
}
export const hall={rx:120,rz:130,wall:54,apex:108}
export const tree={foot:59,shaft:47,shoulder:52,firstFork:88,top:dims.top*unitM-groundM}
export const bole=[[0,tree.foot],[9,56],[24,51],[46,tree.shaft],[62,48],[76,49],[tree.firstFork,tree.shoulder]]
export const memorial={angle:-14*PI/180,face:55,width:4.8,height:11.6,stop:71}
export const keel={y:-groundM,r:dims.base*unitM/2,lining:2.7,city:dims.outer*unitM/2}
// Visible terrace intervals, measured from the garden sill. The upper
// wall includes the cap between the last terrace and the sill.
export const rings=[keel.city,40.32*unitM,33.05*unitM].map((r,i)=>({
 r, floor:keel.y+dims.levels[i]*unitM, ceiling:i===2?0:keel.y+dims.levels[i+1]*unitM
}))
// Count down INSIDE the dark shell. Neither chamber belongs to the
// masonry terraces. The film establishes the order, not metric depths.
// Leave the existing 9.6 m underside of the harbour deck intact above I.
function belowRim(top,bottom,r){
 return {ceiling:keel.y-top,floor:keel.y-bottom,r}
}
export const machinery=belowRim(12,56,48)
export const coreLevel=belowRim(62,138,96)
export const crystal={x:axis[0],z:axis[1],y:(coreLevel.floor+coreLevel.ceiling)/2,r:12,h:32,angle:.33}
export const visitor={eye:1.45,keeper:3.44} // Walking camera and conservative standing clearance.

// Walkable inspection deck in the second chamber. Its coordinates are
// local to the same stone that appears in the longitudinal section.
export const sanctum={
 deck:-crystal.h/2-3.2, entrance:coreLevel.r+4, end:21, bridge:5.6,
 console:{x:5.35,z:34,angle:-.35,width:3.42,height:4.68}
}
export const rootWalk=sanctum.entrance-sanctum.end
export const toChamber=([x,y,z])=>[crystal.x+x,crystal.y+y,crystal.z+z]
export function deckWidth(z){
 const i=Math.floor((z-18)/3)
 return i<0||i>=30?0:i<3?8+i*4:i<9?16:i<12?16-(i-8)*2.5:i<22?sanctum.bridge:7
}
export const pathX=z=>-1.8*Math.sin(Math.PI*(sanctum.entrance-z)/rootWalk)
export function chamberPose(s){
 const d=Math.min(rootWalk,Math.max(0,s)),z=sanctum.entrance-d
 const x=pathX(z)
 const pitch=Math.atan2(-sanctum.deck-visitor.eye-3,z)
 return [toChamber([x,sanctum.deck+visitor.eye,z]),toChamber([0,-3,0]),50+12*Math.sin(pitch)]
}

export function world([x,y,z]){return [x/unitM,(y+groundM)/unitM,z/unitM]}
// The two bearings are independent. Do not rotate the palace to face the stele.
function fromLocal(u,y,r,a,x,z){return [x+cos(a)*u+sin(a)*r,y,z-sin(a)*u+cos(a)*r]}
export const portal=(u,y,inward)=>fromLocal(u,y,-inward,gate.angle,gate.x,gate.z)
export const shrine=(u,y,r)=>fromLocal(u,y,r,memorial.angle,...axis)
export function inPortal(x,z){
 const dx=x-gate.x,dz=z-gate.z,c=cos(gate.angle),s=sin(gate.angle)
 return [dx*c-dz*s,-dx*s-dz*c]
}
// Prepare the grove on the far bank, before the opening fills the
// view. Only this approach needs the worker, not an orbit of the city.
export function approachGrove({x,y,z}){
 return Math.abs(x*unitM-gate.x)<49&&Math.abs(y*unitM-groundM-6)<25&&
    z*unitM>gate.z-14&&z*unitM<gate.z+152
}
// The exterior and the covered walk share the original flagstones.
// Drop only the broad tower proxy here. The carved jambs, sill and
// arch are still tested at triangle resolution on the outside.
export function southMouth(x,y,z){
 if(y<groundM/unitM-.083||y>groundM/unitM+1.57||Math.abs(x+7)>1.1||Math.abs(z-15.8)>1.62)return false
 const [u,d]=inPortal(x*unitM,z*unitM)
 return Math.abs(u)<gate.width*.5+.48&&d> -15&&d<5.04
}
export function reach([x,y,z]){
 return hypot((x-axis[0])/hall.rx,(z-axis[1])/hall.rz)
}
export function vault(p){
 return hall.wall+(hall.apex-hall.wall)*sqrt(Math.max(0,1-reach(p)**2))
}
// Meet the first intersection of the door axis and the interior perimeter.
export function innerEdge(u=0){
 let a=0,b=gate.z
 for(let i=0;i<44;i++){
   const k=(a+b)/2
   if(reach(portal(u,0,k))>1)a=k
   else b=k
 }
 return b
}
export const corridor=innerEdge()
export const route=[
  // Start at the ancient path crossing. Bend with the slight skew in the
  // existing stone bridge, then hold the door axis through the short reveal.
  [-70.4,0,190.2],[-70.2,0,180],[-70.1,0,169],
  portal(0,0,-4),portal(0,0,0),portal(0,0,gate.reserve),
  portal(0,0,corridor-6),portal(0,0,corridor),
  shrine(-40,0,107),shrine(-30,0,93),shrine(-17,0,82),
  shrine(-7,0,74),shrine(0,0,memorial.stop)
]
export const distance=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]))
export const lengths=[0]
for(let i=1;i<route.length;i++)lengths.push(lengths.at(-1)+distance(route[i-1],route[i]))
export const stations={door:lengths[4],forest:lengths[7],end:lengths.at(-1)}
export function stepAt(s){
 s=Math.max(0,Math.min(stations.end,s))
 const i=lengths.findIndex(a=>a>=s)
 if(!i)return route[0].slice()
 const t=(s-lengths[i-1])/(lengths[i]-lengths[i-1])
 return route[i].map((q,j)=>q*t+route[i-1][j]*(1-t))
}
// Horizontal angle of the nominal root collar, before fluting and buttresses.
export function spanAt(s){
 const [x,,z]=stepAt(s)
 return 360/PI*Math.asin(Math.min(1,tree.foot/hypot(x-axis[0],z-axis[1])))
}
export function forward(s){
 const [x,,z]=stepAt(s-3),[X,,Z]=stepAt(s+3)
 return atan2(X-x,Z-z)
}
export function distanceToPath(x,z){
 let d=Infinity
 for(let i=1;i<route.length;i++){
   const [u,,v]=route[i-1],dx=route[i][0]-u,dz=route[i][2]-v
   const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
   d=Math.min(d,hypot(x-u-t*dx,z-v-t*dz))
 }
 return d
}
