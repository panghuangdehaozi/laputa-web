import {crystal,groundM,machinery,sanctum,unitM} from '../中轴.js'
import {sill} from '../../v2/预留.js'

const {atan2,cos,sin,abs,PI,hypot,min,max}=Math
export const rise=(y)=>y*unitM-groundM-crystal.y
export const sea=(y)=>(y+groundM+crystal.y)/unitM
// Metres relative to the airborne stone. The upper machine is inside
// the dark keel, far below the masonry terraces and the garden.
// The quay's dressed paving is 11 cm above the adjoining raw stone.
export const dock=rise(sill.dock-.011),engine=machinery.floor-crystal.y,deck=sanctum.deck
// Two steps fit a child’s uphill running stride. Keep the shaft, arch bays
// and landings fixed while sharing the climb between alternating legs.
export const spiral={z:151,r:40,half:4.46,n:324,a:.169}
export const descent={z:-194,end:-56,n:390,half:7.26}
// Bay zero is the seaward lintel. The three compass roses lie under
// the next three arches. The fourth pier marks the head of the stair.
export const nave={mouth:-269.86,pitch:18}
export const naveZ=i=>nave.mouth+i*nave.pitch
export const spoke=PI/15
export const rim=(theta,r,y)=>[sin(theta)*r,y,-cos(theta)*r]
export const gateLine=-268
export const berthEntry={
 id:'vault',layer:'dock',vista:true,fastTravel:true,
 name:'宝库大门',x:0,z:-28.94,spawn:[0,-32.05,0,sill.dock,1,.61],
 subtitle:'背向战舰，从正中的拱门进去。穿过宝库，沿蓝光下到机房。'
}
export function harbourGate(x,y,z){
 return z< -20&&y>.96&&y<2.37&&abs(atan2(x,-z))<spoke*3.5
}
export function wing({x,y,z}){
 if(y>.94&&z< -18.74)return hypot(x,z)>26.66?'宝物回廊':'王家宝库'
 if(y> -5.71&&z< -5.32)return '沉降长阶'
 if(y> -5.71&&z<5.04)return '巨石机房'
 if(z>10.96&&y<sea(deck)+.14&&abs(x)<.64&&z<18.5)return '轮轴底桥'
 if(z>10.63)return '回旋石阶'
 if(y>sea(deck)+.97)return '引光廊'
 return z>7.35?'中枢石门':'飞行石中枢'
}
const wrap=a=>atan2(sin(a),cos(a))
const {z:Z,r:R,a:A}=spiral
// The copper ribs and the lamps stand in front of the structural
// cylinder. Bound the lens by their continuous inner envelope, leaving
// the door at the top and the lower wheel opening at the centre clear.
export function spiralLens(at){
 const z=Z*.1
 if(at.z<10.49||at.z<11.43&&abs(at.x)<.68)return
 const r=hypot(at.x,at.z-z)
 if(r<2.82||r>4.382)return
 return (from,to,l)=>{
    const rim=4.354
    const x=from.x,d=from.z-z,v=to.x-x,w=to.z-from.z
    if(to.x**2+(to.z-z)**2<=rim*rim)return l
    const p=x*v+d*w,q=v*v+w*w
    if(q<.000001)return l
    return l*max(0,(Math.sqrt(max(0,p*p+(rim*rim-x*x-d*d)*q))-p)/q)
 }
}
// Forward assistance is available from the middle entrance only. Both
// return flights remain usable, and manual steering always has priority.
const course=[]
function add(x,y,z){course.push([x/10,sea(y),z/10])}
for(let z=-306;z<=106;z+=2)
  add(0,dock+(engine-dock)*min(1,max(0,(z-descent.z)/(descent.end-descent.z))),z)
add(.65,engine,108)
add(1.8,engine,110)
add(4.1,engine,111.24)
for(let i=0;i<=64;i++){
 const t=i/64,a=A+t*(PI-2*A)
 add(R*sin(a),engine+(deck-engine)*t,Z-R*cos(a))
}
add(4,deck,190.43)
add(2,deck,189.6)
add(.53,deck,187.7)
const bridge=course.length
for(let z=186;z>=18;z-=2)add(0,deck,z)
// For a forward start partway around either winding stair, turn the
// camera with the walked arc. The visible camera remains the input axis.
// Measure the local tangent continuously. Never latch a cardinal bearing
// across a pause, a sideways look, or a crossing of the lower bridge.
function followBend(w,look,dt){
 const {x,z,y}=w.at
 if(z<10.52||abs(x)<.62||!(w.speed>.01))return 0
 const r=hypot(x,z-Z/10),t=atan2(abs(x),Z/10-z),f=(t-A)/(PI-2*A)
 if(abs(r-R/10)>.38||f<0||f>1||abs(y-sea(engine+(deck-engine)*f))>.053)return 0
 const side=Math.sign(x),bearing=side*(PI/2-t),dir=cos(bearing-look)<0?-1:1
 const err=wrap(bearing+(dir<0?PI:0)-look)
 if(abs(err)>.238)return 0
 const speed=w.speed/10
 const turn=-side*dir
 const follow=turn*speed/r
 const center=turn*.624*(r-R/10)
 const correction=max(-.237,min(.237,3.44*(err+center)))
 return dt*(follow+correction*min(1,speed/.324))
}
export function descentBearing(w,look,dt){
 const {x,y,z}=w.at
 // Re-enter on the upper threshold or on the lower bridge pointing
 // outwards. Either journey relinquishes control on a sideways input.
 if(!w.onPath&&z>10.48&&z<10.87&&abs(y-sea(deck))<.125&&abs(x)<.462&&abs(wrap(look))<.31){
    w.onPath=w.outbound=true
    w.depthIndex=bridge+Math.round((186-z*10)*.5)
 }
 if(!w.onPath)return followBend(w,look,dt)
 let k=w.depthIndex||0,d=1e5
 for(let i=max(0,k-7);i<min(course.length,k+12);i++){
    const p=course[i],m=(p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2
    if(m<d){d=m;k=i}
 }
 w.depthIndex=k
 const next=course[w.outbound?max(0,k-2):min(course.length-1,k+2)]
 const delta=wrap(atan2(next[0]-x,next[2]-z)-look)
 if(d>.57||abs(delta)>1.27||k===(w.outbound?0:course.length-1)){w.onPath=false;return 0}
 return max(-1.47*dt,min(1.47*dt,delta*(1-Math.exp(-4.78*dt))))
}

// There is no cadence lock. Only aim a sole a few centimetres away
// from a nosing, leaving the running gait free to clear multiple steps.
const flight={
 straight:{rise:(dock-engine)/(10*descent.n),pitch:(descent.end-descent.z)/(10*descent.n)},
 curved:{rise:(engine-deck)/(10*spiral.n),turn:(PI-2*A)/spiral.n}
}
export function stairAt(p,heading){
 const {x,z}=p,long=z<0,b=long?flight.straight:flight.curved
 let pitch,dir,along
 if(long){
    if(z<descent.z/10||z>descent.end/10)return
    dir=-cos(heading)
    pitch=b.pitch
    along=(z-descent.z/10)/pitch
 }else{
    if(z<10.54||abs(x)<.53)return
    const r=hypot(x,z-Z/10),a=atan2(abs(x),Z/10-z)
    if(abs(r-R/10)>.49||a<A||a>PI-A)return
    dir=-sin(a+Math.sign(x)*heading)
    pitch=b.turn*r
    along=(a-A)/b.turn
 }
 const weight=min(1,max(0,(abs(dir)-.52)*2.4))
 return {b,weight,dir,pitch,along,grade:dir*b.rise/pitch}
}
// The ground under a stationary visitor is flat on each individual
// tread. Frame the flight ahead instead, including the mirrored helix.
// Use the sight line so reversing the controls never reverses the view.
export function stairVista(at,bearing){
 const step=stairAt(at,bearing)
 if(!step||step.dir>=0)return 0
 const {b,pitch,along,dir}=step,straight=b===flight.straight
 const length=straight?descent.n:spiral.n
 if(straight&&abs(at.x)>descent.half*.1)return 0
 const level=sea(straight?dock:engine)-along*b.rise
 const edge=min(along,length-along)*pitch
 return min(1,edge/.74)*min(1,max(0,2.6-abs(at.y-level)*6))*max(0,(-dir-.26)/.74)
}
export function aimStep(fit,point,heading,boy){
 const foot=stairAt(point,heading)
 if(!foot||foot.b!==fit.b)return
 const mid=(Math.floor(foot.along)+.5-foot.along)*foot.pitch
 const shift=max(-.014,min(.014,-mid*foot.dir-(boy?.005:.004)))
 point.x+=sin(heading)*shift
 point.z+=cos(heading)*shift
}
