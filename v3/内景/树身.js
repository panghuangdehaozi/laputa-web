import {memorial as M,shrine,tree,bole,distanceToPath} from '../中轴.js'
import {ivy} from './蔓生.js'
import {batch,v,tau,sin,cos,abs,atan2,hypot,max,min,shaderDetail} from './造型.js'
import {rootExposure} from './遮光.js'
import {rng} from '../../v2/造型.js'

const profile=[[-12,tree.foot-2],...bole,[106,50],[131,42],[169,33],[190,23]]
function flute(a,y){
 const t=a+.026*sin(y*.107+a*7)+.0021*y
 return .86*sin(9*t)+.58*cos(16*t+.34)+.42*sin(29*t-.83)+.27*cos(33*t+y*.044)
}
function surface(a,y,extra=0){
 let k=profile.findIndex(row=>row[0]>=y)
 k=max(1,k<0?profile.length-1:k)
 const [lo,r]=profile[k-1],[hi,R]=profile[k]
 const t=(y-lo)/(hi-lo),rad=r+(R-r)*t
 const fold=flute(a,y),u=atan2(sin(a),cos(a))
 const recess=10*Math.exp(-((u/.147)**2)-((max(0,y-10)/8)**2))
 const radius=rad+(2.15+1.06*Math.exp(-y*.085))*fold+.39*sin(57*a+.024*y)-recess+extra
 return shrine(radius*sin(a),y,radius*cos(a))
}

// A buttress widens on its way down, then divides into long fingers
// that disappear under the grass at different points. Keep the minor
// ridges on the same centre line so the grain follows the weight.
function buttress(wood,spine,radii,seed,density){
 const R=rng(3783+seed)
 const tint=[0x7b6651,0x795e47,0x907958,0x675444,0x948668]
 const near=density===17,toe=density===4,steps=near?90:toe?71:density>9?59:39
 const close=near||toe
 wood.tube(spine,radii,tint[seed%5],near?32:toe?27:density>9?27:17,steps,seed,toe?.093:near?.121:.144,close)
 // Transport a pair of perpendicular axes down each centreline. When
 // a toe turns across the slope, ridges wrap around its flank instead
 // of staying parallel to an imagined radial line through the tree.
 let side=v(spine[0][2],0,-spine[0][0]).normalize()
 const frames=spine.map((p,j)=>{
    const tangent=v(...spine[min(j+1,spine.length-1)]).sub(v(...spine[max(0,j-1)])).normalize()
    const outer=v().crossVectors(tangent,side).normalize()
    side=v().crossVectors(outer,tangent)
    return [side,outer]
 })
 for(let i=0;i<density;i++){
   const angle=(i+R(.04,.97))*tau/density,slip=R(.07,.49)
   const width=R(.063,.218)*(i%3?1:1.28),twist=R(-.9,1.1)
   const line=[],sizes=[]
   for(let j=0;j<spine.length;j++){
     const [x,y,z]=spine[j],radius=radii[j],k=j/(spine.length-1)
     const a=angle+.31*sin(seed+i*4+j*1.35)+k*twist
     // Around the clearing most ridges dive back under the bark at
     // different heights. Only a few follow the full length of the toe.
     const fold=near&&i%4!==1?min(1,max(0,(k-.415-.205*sin(i*7.6+seed))*4)):0
     const d=radius*(.86+slip*.28+.106*cos(j*2+angle)-.56*fold)
     const [l,n]=frames[j]
     const u=d*sin(a),h=d*cos(a)
     const s=k**4*(i%2?1:-1)*slip
     line.push([x+u*l.x+h*n.x+s,y+u*l.y+h*n.y,z+u*l.z+h*n.z-s*.47])
     sizes.push(max(.013,radius*width*(1+.33*sin(.98*j+i*2))*(1-.77*fold)))
   }
   wood.tube(line,sizes,tint[(seed+i)%5],close?14:6,close?Math.round(steps*.81):steps-6,i,close?.054:.095,close)
 }
}

// The roots form the sides and the roof of a deep, asymmetric niche.
// Spread the two toes away from the little clearing in front of it.
function niche(wood){
 const R=rng(481)
 for(const s of [-1,1]){
    const pts=s<0?[
       [-2,37,43],[-4,27,47],[-6.2,19,49],[-6.7,13,52],[-5.4,8.8,53.8],
       [-6.3,5.4,54.6],[-7.8,2.84,57.1],[-10.2,1.08,60.4],[-14.3,.24,63.4],[-18.7,-1,64.6]
    ]:[
       [2,39,43],[3.3,29,45],[3.4,22,49.1],[4.1,16,53.4],[5.8,11,55.3],
       [5.84,7.11,56.39],[5.42,3.68,58.16],[6.73,1.14,61.59],[9.9,.54,62.93],[12.12,-.1,65.47],[17,-1.1,67.4]
    ]
    const widths=s<0?[.38,2.2,3.1,3.38,2.46,2.71,3.08,2.14,.79,.05]:
       [.23,1.4,2.37,2.72,2.81,2.65,2.55,2.11,.96,.45,.03]
    buttress(wood,pts.map(p=>shrine(...p)),widths,119+3*s,17)
    // Branches come over the shoulders. Some return behind the main
    // root, others sweep forwards and stand free of it for several metres.
    for(let i=0;i<18;i++){
       const offset=R(-.9,2.51),reach=R(.51,1.69),phase=R(0,tau)
       const path=pts.map(([x,y,z],j)=>{
         const w=max(0,1-y/7.4)
         const edge=2.48+max(0,z-57)*(s<0?.63:.27)
         const u=max(edge,abs(x)+.78*sin(j*1.84+phase)+offset+w*w*R(-2.2,2.21))
         const recede=i%4===1?0:w*(1+.46*sin(i*5+1.2))
         return shrine((u+.85*w*sin(i+1.5*j))*s,y+.46*sin(j+phase)-w*w*(i%5)*.47-2*recede,
             z+widths[j]*(.82+.29*cos(j*1.49+phase)-.91*recede)+w*reach)
       })
       const d=i%4===2?.174:i%3?.073:.039
       wood.tube(path,widths.map((r,j)=>max(.01,r*d*reach*(.84+.21*cos(j*2+phase)))),0x857050,10,39,i,.072,true)
    }
 }
 // Secondary toes take their own paths into the turf. Leave the
 // guide's standing stone and the depression in front of the slab clear.
 const forks=[
    [[5.85,10.2,56],[4.76,6.53,58.8],[4.2,4.29,59.94],[3.59,2.11,60.15],[3.19,1.12,60.95],[3.28,.56,62.48],[2.71,-.43,63.03]],
    [[5.3,5.92,57.28],[5.7,3.75,60.17],[6.86,2.28,62.91],[6.41,1.18,63.81],[5.85,.84,64.34],[5.93,.28,65.04],[6.94,-.53,66.17]],
    [[-6,11.7,52],[-4.24,8.27,56.12],[-5.33,4.19,57.27],[-5.54,3.05,58.12],[-6.62,2.12,59.38],[-6.92,.69,61.5],[-6.31,-.48,62.96]],
    [[-6.8,5.72,55.36],[-6.94,4.51,57.82],[-8.36,2.82,60.12],[-8.57,1.73,61.4],[-9.94,.71,62.43],[-12.32,-.52,63.63]]
 ]
 for(const [i,line] of forks.entries()){
    const widths=line.map((p,j)=>j?j===line.length-1?.025:1.06*(1-j/line.length)*(.79+.29*sin(j*1.7+i)):.18)
    buttress(wood,line.map(p=>shrine(...p)),widths,49+i,4)
 }
 // A pair of low forks runs across the slope and sinks into the
 // turf, separate from the supporting fan behind the old sentinels.
 for(const [line,radii] of [
   [[[7.4,5.14,57.65],[8.4,4.2,59.03],[9.84,2.83,59.83],[9.51,1.73,61.27],[8.25,1.29,62.73],[8.1,.89,64.44],[9.03,.08,65.74],[9.26,-.48,67.33]],
     [.19,.74,1.01,1.12,.86,.41,.29,.06]],
   [[[-9.82,8.21,54.01],[-9.46,5.72,55.23],[-9.88,4.39,56.82],[-9.63,2.73,58.37],[-10.43,1.63,60.9],[-10.08,.92,62.27],[-8.98,.23,63.21],[-8.89,-.68,64.23]],
     [.15,.39,.72,.94,.69,.46,.23,.08]]
 ])buttress(wood,line.map(p=>shrine(...p)),radii,62,4)
 // Knit the crest into the bark without hiding the wings.
 for(let i=0;i<11;i++){
    const s=i%2?1:-1,w=R(.12,.55)
    const p=[[-.1,28,45],[-1.25,21,49],[-.46,17.21,50.55],[1.4,13.7,52.72],[3.2,12.13,54.41],[4.19,9.3,53.6]]
    wood.tube(p.map(([x,y,z],j)=>shrine(s*(x+.21*i)+.19*sin(j*1.32+i),y+.45*i+.67*sin(i*3+j),z+.63*sin(i+j*1.51)-.18*i)),
       [.1,w*.91,w,w*.88,w*.59,.017],0x745942,8,27,i)
 }
}

// Grow the tips and their canopy from one centreline. The major limbs
// alternately reach across the prevailing wind and bend back into it.
export const limbs=Array.from({length:14},(_,i)=>{
 const a=i*tau/14+.15*sin(i*2.47),h=tree.firstFork+11+10*sin(3.85*i)
 const bend=.31*cos(i*2.17),s=.092*sin(2.72*i+.3),hill=3.43*sin(i*2.68)
 return [[31,-13,0],[45,0,s*.69],[58,16,s*.31+.12*bend],[77,28+hill,.383*bend-s*.62],
     [99,42+hill,.68*bend-s*.89],[131,59,.83*bend+s*.17],[165,72,bend]]
   .map(([r,y,u])=>[r*sin(a+u),h+y,r*cos(a+u)])
})

export function wood(group){
 const R=rng(6289),wood=batch({bark:true}),N=276
 for(let i=0;i<=91;i++){
   const y=-12+(i/91)**1.32*202
   for(let j=0;j<N;j++){
     const a=j*tau/N,f=flute(a,y)
     wood.point(surface(a,y),0x81634d,.78+.217*f+.13*sin(42*a+y*.025))
   }
   if(i)wood.strip(N)
 }
 // Wind the flutes over the living column. Buried ends let them divide
 // and join again without a cut cylinder visible from the path.
 for(let i=0;i<174;i++){
   const a=tau*(i+R(.03,.88))/174,l=R(30,120),size=R(.38,1.49),pos=[],radii=[]
   for(let j=0;j<=19;j++){
     const y=-3+l*(j/19)**1.22,b=a+.036*sin(a*11+y*.093)+.006*cos(a*16+y*.248)
     const r=size*(.78+.27*sin(j*.74)+.193*sin(j*1.83))
     pos.push(surface(b,y,j===19?-2.5:r*.24))
     radii.push(j===19?.021:r)
   }
   wood.tube(pos,radii,i%3?0x78654d:0x927452,7,31,i,.149)
 }
 const D=rng(2966)
 for(let i=1;i<23;i++){
   const a=(i+D(-.19,.19))*tau/23,front=cos(a)>.2
   const span=front?D(66,76):D(75,93),size=D(1.81,3.69)
   const drift=D(-.116,.116),pts=[],widths=[]
   const sweep=[[44,-2,.21],[29,.52,.81],[18,1.4,1],[10,1.86,1.14],
     [5.4,2.6,1.06],[2.82,3.5,.93],[1.13,4.2,.61],[.45,6,.34],[.05,7,.165],[-.9,8,.03]]
   for(let j=0;j<sweep.length;j++){
     const [y,offset,t]=sweep[j],b=a+drift*(j-4)/6+.027*sin(i+j*1.74)
     const q=surface(b,y,offset)
     if(j>=4){
       const u=(j-4)/5,d=span-(span-60)*(1-u),w=min(1,.23+1.7*u)
       q[0]+=(d*sin(M.angle+b)-q[0])*w
       q[2]+=(d*cos(M.angle+b)-q[2])*w
     }
     const clear=distanceToPath(q[0],q[2])
     pts.push(q);widths.push(min(t*size,max(.04,(clear-3.5)*.69)))
   }
   buttress(wood,pts,widths,200+i,front?11:5)
 }
 niche(wood)
 for(const [i,pts] of limbs.entries()){
   const r=R(.8,1.23)
   wood.tube(pts,[13,11.4,8.4,6.7,5.1,3.5,.7].map(k=>k*r),i%2?0x77634c:0x766452,33,61,i,.122,true)
   // Tall ribs fan out of the bole under each fork and curve into
   // its underside. Both ends disappear into the parent wood.
   const a=atan2(pts[1][0],pts[1][2])-M.angle,h=pts[1][1]
   for(const s of [-1,0,1]){
      const split=(j,drop,w)=>{
         const [x,y,z]=pts[j],d=Math.hypot(x,z)
         return [x+s*w*z/d,y-drop*r,z-s*w*x/d]
      }
      const k=2.5+.92*cos(i*1.98+s*1.7)
      const path=[surface(a+s*.28,h-48+6*s,-4),surface(a+s*.214,h-24+4*s,.72),
         surface(a+s*.143,h-6,1.97),split(2,s?6.1:8.1,4.9*r),
         split(3,s?5.2:6.3,3.66*r),split(4,s?3.8:4.68,2.47*r),split(5,1.2,1.31)]
      wood.tube(path,[.23,k*.89,k*1.31,k,k*.62,k*.34,.072],s?0x8d714c:0x72654d,14,42,i*3+s,.126,true)
   }
 }
 const trunk=wood.put(group)
 rootExposure([trunk],true)
 shaderDetail(trunk.material,'bark')
 return trunk
}

export function stele(group,garden){
 const q=batch(),{width:w,height:h,face:f,angle:a}=M
 const panel=(u,y,r)=>shrine(u,y,f+r)
 const stem=0x4d6f72,metal=0x9fae99,dark=0x304446,r=rng(302)
 // The face stands proud of a much older block. The lip at its foot has
 // sunk into the earth; fine bevels pick up the narrow shaft of light.
 q.box(panel(0,h*.485,-1.92),[w,h*.97,3.8],0x536865,a)
 q.box(panel(0,h*.985,-1.93),[w-.16,.03*h,3.73],stem,a)
 q.box(panel(0,h*.489,-.023),[w-.27,h*.963,.046],0x58757a,a)
 for(const s of [-1,1]){
   q.box(panel(s*(w/2-.161),h*.493,.018),[.045,h-.52,.073],0x7b8c80,a)
   q.box(panel(s*(w/2-.232),h*.493,.007),[.013,h-.58,.035],0x344c49,a)
   // Each wing is modelled as overlapping weathered quills, with a
   // narrow rim on the crest, so the design reads at a grazing angle.
   for(let k=0;k<11;k++){
     const t=k/10
     const x=.62+t*1.23,y=7.65+t*2.88
     const dx=.18+.28*sin(t*2.8)
     const p=[[.23,7.96],[.52+.22*t,8.12+t*.65],[x+dx*.67,y-.23],[x,y]]
       .map(([u,v],j)=>panel(s*u,v,.072-.028*t+(j===1?.029:0)))
     q.tube(p,[.04,.135,.179,.025],k%3?0x83968c:0x94a797,9,14,2,.01)
     const line=p.map((_,j)=>{
        const [x,y,z]=p[j]
        return [x+.135*(j===0?0:sin(a)),y,z+.14*cos(a)]
     })
     q.tube(line,[.003,.026,.021,.003],0xadb294,5,11,2,.01)
   }
   const pts=[[.3,8.14],[.68,8.34],[1.05,8.96],[.995,9.83],[.78,10.46]]
     .map(([u,y])=>panel(s*u,y,.197))
   q.tube(pts,[.156,.224,.227,.137,.011],metal,10,28,0,.009)
 }
 q.egg(panel(0,9.38,.134),[.202,.202,.143],metal,0,3)
 for(let i=0;i<4;i++){
   const radius=.738-i*.166,y=7.59+i*.308
   q.beam(panel(0,y,.116),panel(0,y+.305,.116),radius,0x718781,radius*.846,36)
   q.beam(panel(0,y,.116),panel(0,y+.058,.116),radius+.034,metal,radius+.034,36)
   for(let j=1-i;j<=5-i;j++){
     const ang=(j-2+i)*.497
     const p=panel((radius-.054)*sin(ang),y+.157,.122+(radius-.048)*cos(ang))
     q.box(p,[.043,.124,.041],dark,a+ang)
   }
 }
 q.beam(panel(0,7.368,.155),panel(0,7.543,.155),.33,stem,.69,28)
 q.egg(panel(0,7.145,.113),[.17,.131,.118],metal,0,2)
 for(const [u,y,d,b] of [[0,.16,5.13,.314],[0,.33,4.92,.19],[0,.487,4.79,.117]]){
    q.box(panel(u,y,-1.42),[d,b,3.37-b],stem,a)
 }
 // Incised pictograms have their own highlights along one side. Ink is
 // part of the relief; there is no flat placard in front of the stone.
 const glyphs=['036741','01678','207618','06351','127403','81436','34702','164580','06382','763154','57410','20346','04785','10264','20657','03571','162785']
 const lines=[19,17,21,20,19,21,18,13,0,20,21,16,18,21,20,17,14]
 for(let j=0;j<lines.length;j++){
   const y=6.62-j*.296
   for(let i=0;i<lines[j];i++){
     const x=(i-(lines[j]-1)*.5)*.171
     const str=glyphs[Math.floor(r(0,glyphs.length))]
     let last=null
     for(const code of str){
        const u=x+(code%3-1)*.056,v=y+(1-Math.floor(code/3))*.072
        if(last){
           const [p,h]=last
           const ink=(x,y,s)=>panel(x,y+s,.007)
           q.beam(ink(p,h,0),ink(u,v,0),.012,dark,.012,4)
           q.beam(ink(p,h,-.016),ink(u,v,-.016),.005,0x869690,.005,3)
        }
        last=[u,v]
     }
   }
 }
 garden.ivy=ivy(group,garden.trunk)
 const face=q.put(group)
 face.name='reliquary'
 return face
}
