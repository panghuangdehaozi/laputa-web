// The drowned street, the wall of water at the south gate and the old
// rim conduits share one waterline. Lengths are in the city's 10 m units.
// Outlines use positive signed area in XZ (+Z down on the plan).
const {sin,cos,PI,sqrt,min,max,floor}=Math
export const level=32.075
// The last flag of the south quay. The lip, resting animals and their
// contact shadows need one datum, even when built in separate workers.
export const sill={x:1.119,z:28.161,y:level+.0321}
export const causeway=-40.4*PI/180
export const outpost=49.31
export function hilltop(u=0,r=0){
 return [u*cos(causeway)+(outpost+r)*sin(causeway),(outpost+r)*cos(causeway)-u*sin(causeway)]
}
export const crest=32.526
export const watchSteps={u:1.286,z:-2.03,n:19,rise:.025,pitch:.101,wide:true}
export const observatory={u:.857,z:1.523,base:crest-.456}

export const padU=.477,padV=-.52,padY=crest+.049
export const padClear=(u,z,r=0)=>Math.hypot(u-padU,z-padV)>.403+r
export const stairsCut=(u,z)=>max(Math.abs(u-1.286)-.346,Math.abs(z+.887)-1.107)
export const springCut=(u,z)=>max(Math.abs(u+1.399)-.303,Math.abs(z+.731)-.623)
export function knoll(u,z){
 const g=smooth((Math.hypot(u,z)-.368)*.471)
 const wild=crest+.016*g+.036*g*sin(2.16*u+.504*z)*cos(2.011*z)+.013*sin(u*5.38-z*3.19)
 // The grass banks gently against the shallow step of the wind rose.
 // Keep the same elevation for the stones, grass and character survey.
 const margin=smooth((Math.hypot(u-padU,z-padV)-.456)/.29)
 const ground=padY-.017+(wild-padY+.017)*margin
 // Settle the turf just under the headstone, including the sampling
 // margin of the radial lawn grid. The survey and blades use this too.
 const landing=max(Math.abs(u-watchSteps.u)-.58,Math.abs(z-watchSteps.z+.087)-.16)
 return ground-max(0,ground-crest+.009)*(1-smooth(landing/.22))
}
const [tx,tz]=hilltop(),cs=cos(causeway),sn=sin(causeway)
export const nearTower=(x,z,r=10)=>(x-tx)**2+(z-tz)**2<r*r
export const towerAxis=t=>-.155*smooth((t+2.868)/3.102)
export const missingTile=(i,side)=>side<0?i===4||i===11||i===14:i===6||i===9||i===10
export function openGrass(u,t,margin=0){
 if(!padClear(u,t,margin)||u*u+t*t>3.042**2||stairsCut(u,t)<.246+margin||springCut(u,t)<.235+margin)return false
 if(Math.abs(u+.686)<.551+margin&&Math.abs(t-1.66)<.558+margin)return false
 if(Math.abs(u-towerAxis(t))<.327+margin&&t<1.51+margin){
    // Low blades reclaim the missing half of a course. The taller
    // wildflowers stay outside this margin.
    const i=Math.round((t+2.868)/.282),z=i*.282-2.868,x=u-towerAxis(z)
    if(margin||!missingTile(i,x)||Math.abs(t-z)>.107||Math.abs(x)<.112)return false
 }
 const a=Math.atan2(u,t)
 return !(a>.13&&a<1.91&&Math.abs(Math.hypot(u,t)-2.813)<.108+margin)
}
export function islandTurf(x,z){
 const a=x-tx,b=z-tz
 const u=a*cs-b*sn,t=a*sn+b*cs
 return openGrass(u,t)?knoll(u,t):0
}
export const mouth=[
 // Slumped ends of the old aqueduct. Use this same line for the
 // swim test, the footing of the grass and the submerged streets.
 [-4.39,21.516],[-4.171,21.139],[-3.749,20.771],[-3.57,20.43],
 [-2.66,20.43],[-2.66,21.775],[-2.905,22.233],[-2.884,23.02],[-2.607,23.419],[-1.77,23.68],
 [-1.21,23.41],[1.142,23.41],[1.708,23.596],[2.18,23.9],[2.94,23.82],[3.61,23.88],[3.61,24.96],
 [4.42,24.96],[4.42,25.65],[4.152,26.208],[3.598,26.55],[3.24,27.13],
 [2.97,27.79],[2.13,27.79],[2.13,28.28],[-2.31,28.28],
 [-2.31,28.01],[-3.222,28.01],[-3.53,26.71],[-4.39,26.71],
 [-4.39,24.86],[-4.01,24.543],[-4.01,23.174],[-4.39,23.174]
]
// Keep the old planted embankment around the tower. At the south gate
// the stone abutment, rather than a second grassy bank, bounds the moat.
const cloister=[
 [-12.13,14.04],[-10.68,14.04],[-10.68,12.84],[-8.3,12.84],
 [-8.3,14.93],[-5.77,14.93],[-5.77,14.13],[-1.66,14.13],
 [-1.66,13.5],[2.28,13.5],[2.28,16.85],[.37,16.85],
 [.37,17.65],[-10.77,17.65],[-10.77,16.46],[-12.13,16.46]
]
export const cloisterBank=outline(cloister,1)
// The second walker may still be a tread or two behind as the leading
// walker crosses. Both navigation meshes share these top surfaces.
export const southStairs=(()=>{
 const cuts=[15.887,16.03,16.133,16.237,16.342,16.682,17.045,17.399,17.75,17.868,17.99,18.11,18.27]
 return [.057,.077,.099,.119,.138,.141,.143,.139,.12,.1,.079,.057].map((h,i)=>{
   const z=(cuts[i]+cuts[i+1])/2
   return {x:-7.006-(z-16)*.018,y:32+h,z,w:i>=4&&i<8?1.33:1.438,d:cuts[i+1]-cuts[i]}
 })
})()
const moat=[...cloister.slice(0,5),
 [-7.693,14.93],[-7.693,16.319],[-6.317,16.319],[-6.317,14.93],
 ...cloister.slice(5)]
function rim(degree,plan){
 const a=degree*PI/180,c=cos(a),s=sin(a)
 return plan.map(([u,r])=>[s*r+c*u,c*r-s*u])
}
function cut(a,w,r,R){
 return rim(a,[[-w,r],[w,r],[w,R],[-w,R]])
}
const westernWell=Array.from({length:52},(_,i)=>{
 const a=2*PI*i/52
 return [-21.37+1.437*cos(a),16.84+1.437*sin(a)]
})
// A silted half, a breach and a dog-leg are more legible in flight than
// repeatedly subtracting the same box. Leave uninterrupted stretches of
// turf, especially beside the two springs and the western observatory.
export const traces=[
 mouth,moat,westernWell,
 rim(-47.28,[[-2.31,31.94],[-1.49,30.95],[-.89,30.95],[-.89,30.21],[.55,30.21],[1.04,30.575],[2.49,30.61],[2.49,32.53],[-2.31,32.53]]),
 cut(-36.37,1.10,31.28,32.44),
 rim(-28.43,[[-2.61,30.39],[-1.31,30.39],[-1.31,31.21],[.07,31.21],[.413,30.962],[1.796,31.064],[2.81,31.934],[2.81,32.57],[-1.962,32.57],[-2.61,32.12]]),
 cut(-18.15,1.72,31.84,32.76),
 cut(-12.55,.56,31.76,32.65),
 // Near the east return, an old feeder takes two turns inland.
 rim(64.3,[[-4.26,31.286],[-3.62,30.454],[-2.961,30.28],[-1.6,30.42],[-1.6,28.17],[-3.79,28.17],[-3.79,26.16],
   [-1.01,26.16],[-1.01,30.42],[1.31,30.42],[1.858,30.946],[3.04,30.83],[3.04,32.29],[-4.26,32.29]]),
 cut(74.94,1.36,31.04,32.62),
 rim(81.7,[[-1.92,31.48],[.11,31.48],[.86,31.795],[1.92,31.795],[1.92,32.59],[-1.243,32.59],[-1.92,32.13]]),
 cut(107.4,.79,31.11,32.54),
 cut(117.32,1.76,31.13,32.61),
 cut(124.0,.82,31.23,32.49),
 rim(133.44,[[-3.08,30.9],[.83,30.9],[.83,29.67],[2.18,29.67],[2.94,30.17],[2.94,32.42],[-.96,32.42],[-1.731,32.05],[-3.08,31.96]]),
 cut(-168,1.46,30.33,32.32),
 cut(-101.55,1.39,31.13,32.4)
]
function outline(path,id){
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
 const lines=path.map(([x,z],i)=>{
    x0=min(x,x0);x1=max(x,x1);z0=min(z,z0);z1=max(z,z1)
    const [u,w]=path[(i+1)%path.length],a=u-x,b=w-z
    const length=sqrt(a*a+b*b)
    return {x,z,u,w,a,b,L:length,inv:1/(a*a+b*b),nx:b/length,nz:-a/length}
 })
 const x=(x0+x1)/2,z=(z0+z1)/2,r=Math.hypot(x1-x,z1-z)
 const area=Math.abs(lines.reduce((s,e)=>s+e.x*e.w-e.z*e.u,0))*.5
 return {x0,x1,z0,z1,x,z,r,id,path,lines,area}
}
export const basins=traces.map(outline)
// A channel's diagonal can be many times its depth along the line
// of sight. Divide its wet area by its span across the view. Near a
// bank keep the full footprint, including the wide end of a dog-leg.
export function mirrorRadius(b,eye){
 const dx=eye.x-b.x,dz=eye.z-b.z,d=Math.hypot(dx,dz)
 const fade=smooth((d-Math.max(7,2*b.r))/6)
 if(!fade)return b.r
 let lo=Infinity,hi=-Infinity
 for(const e of b.lines){
    const side=e.x*dz-e.z*dx
    lo=min(lo,side);hi=max(hi,side)
 }
 return b.r+fade*(min(b.r,b.area*d/(2*(hi-lo)))-b.r)
}
// Compare with the last *drawn* view, never the previous frame. Bound
// parallax at the nearest wave crest and rotation at the screen corners
// to a fifth of one reflection texel. A slow pan still accumulates.
export function steadyMirror(cam,from,height){
 if(!cam.isPerspectiveCamera)return from.equals(cam.matrixWorld)
 const a=cam.matrixWorld.elements,b=from.elements,p=cam.projectionMatrix.elements
 let turn=0,travel=0
 for(let i=0;i<12;i++)turn+=(a[i]-b[i])**2
 for(let i=12;i<15;i++)travel+=(a[i]-b[i])**2
 const near=Math.max(cam.near,Math.min(a[13],b[13])-level-.014)
 const limit=.38/(height*p[5]*(1+1/p[0]**2+1/p[5]**2))
 return 2*(turn+travel/(near*near))<limit*limit
}
const lookup=new Map()
for(const p of basins){
 for(let k=floor((p.x0-2)*.5);k<=floor((p.x1+2)*.5);k++){
    for(let j=floor((p.z0-2)*.5);j<=floor((p.z1+2)*.5);j++){
       const key=k*64+j
       if(!lookup.has(key))lookup.set(key,[])
       lookup.get(key).push(p)
    }
 }
}
export function edge(p,x,z){
 let inside=false,d=Infinity
 for(const e of p.lines){
    if((e.z>z)!==(e.w>z)&&x<e.x+(z-e.z)*e.a/e.b)inside=!inside
    const dx=x-e.x,dz=z-e.z,t=min(1,max(0,(dx*e.a+dz*e.b)*e.inv))
    const u=dx-e.a*t,v=dz-e.b*t
    d=min(d,u*u+v*v)
 }
 return inside?-sqrt(d):sqrt(d)
}
// Narrow-band signed distance, shared by terrain, plants and footsteps.
export function shore(x,z){
 if(x*x+z*z>36*36)return 2
 const list=lookup.get(floor(x*.5)*64+floor(z*.5))
 if(!list)return 2
 let d=2
 for(const b of list)d=min(d,edge(b,x,z))
 return d
}
export function reservoir(x,z,pad=0){
 if(x*x+z*z>36*36)return
 const list=lookup.get(floor(x*.5)*64+floor(z*.5))
 if(list)for(const b of list)if(edge(b,x,z)<pad)return b
}
export const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t)
// Near a lip a single coarse meadow triangle can bridge both banks.
// Lower that part of the radial fan. The fitted collar then forms the
// actual overhanging turf silhouette over the exposed masonry.
export function bankHeight(x,z,ground){
 // The paving under the arch must not sprout a mound of turf.
 if(x> -7.49&&x< -6.522&&z>=14.93&&z<=16.239)return 31.968
 const d=shore(x,z)
 if(d>=.86)return ground
 if(d<.01)return 31.968
 const y=31.968+.142*smooth((d-.01)/.315)
 return y+(ground-y)*smooth((d-.325)/.535)
}
