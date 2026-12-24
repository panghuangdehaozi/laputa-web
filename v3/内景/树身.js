import {memorial as M,shrine,tree,bole,distanceToPath} from '../中轴.js'
import {ivy} from './蔓生.js'
import {batch,tau,sin,cos,abs,atan2,hypot,max,min,shaderDetail} from './造型.js'
import {rng} from '../../v2/造型.js'

const profile=[[-12,tree.foot-2],...bole,[106,50],[131,42],[169,33],[190,23]]
function flute(a,y){
 const t=a+.019*sin(y*.12+a*7)+.0021*y
 return .81*sin(9*t)+.55*cos(16*t+.34)+.48*sin(29*t-.83)+.42*cos(33*t+y*.044)
}
function surface(a,y,extra=0){
 let k=profile.findIndex(row=>row[0]>=y)
 k=max(1,k<0?profile.length-1:k)
 const [lo,r]=profile[k-1],[hi,R]=profile[k]
 const t=(y-lo)/(hi-lo),rad=r+(R-r)*t
 const fold=flute(a,y),u=atan2(sin(a),cos(a))
 const recess=10*Math.exp(-((u/.147)**2)-((max(0,y-10)/8)**2))
 const radius=rad+(1.9+.84*Math.exp(-y*.085))*fold+.39*sin(57*a+.024*y)-recess+extra
 return shrine(radius*sin(a),y,radius*cos(a))
}
export function wood(group){
 const r=rng(6289),wood=batch(),N=264
 for(let i=0;i<=112;i++){
   const y=-12+(i/112)**1.22*202
   for(let j=0;j<N;j++){
     const a=j*tau/N,f=flute(a,y)
     wood.point(surface(a,y),0x978063,.78+.217*f+.12*sin(42*a+y*.025))
   }
   if(i)wood.strip(N)
 }
 // Vertical ridges continue through the forks. In front, the two closest
 // buttresses part above the inscription and descend either side of it.
 for(let i=0;i<143;i++){
   const a=tau*(i+r(.03,.88))/143,l=r(22,119),size=r(.31,1.41)
   const pts=[],width=[]
   for(let j=0;j<=13;j++){
     const y=-2+l*j/13,b=a+.049*sin(a*11+y*.087)+.013*cos(a*16+y*.214)
     pts.push(surface(b,y,-.24))
     width.push(size*(j===13?.022:.76+.29*sin(j*.74)+.15*sin(j*1.83)))
   }
   wood.tube(pts,width,[0x78654d,0x8a7051,0x84714d][i%3],9,40,i)
 }
 for(let i=1;i<21;i++){
   const a=i*tau/21+r(-.064,.06),pts=[],w=[]
   const length=i<=3||i>=18?r(65,71):r(73,88),weight=r(1.76,3.71)
   for(const [y,offset,t] of [[43,-3,.2],[30,-.7,.8],[17,.15,1],[8,1.4,1.46],[3,1,1.17],[.5,0,.72],[-1.4,0,.2]]){
     let q=surface(a-.0017*y+.032*sin(y*.21+i),y,offset)
     if(y<4)q=shrine(sin(a)*length*(y<1?1:.914),y,cos(a)*length*(y<1?1:.914))
     const clearance=distanceToPath(q[0],q[2])
     pts.push(q)
     w.push(min(t*weight,max(.04,clearance-3.4)))
   }
   wood.tube(pts,w,0x928063,18,52,i,.136)
 }
 for(const side of [-1,1]){
   const spine=[[0,28,49],[4,21,51],[5.6,15.3,53],[6.3,9,56],[7.3,3.8,58],[9.4,1,62],[14,-.65,66],[18,-1,68]]
   wood.tube(spine.map(([x,y,z])=>shrine(side*x,y,z)),[.2,2.14,2.99,3.1,3.55,2.54,1.05,.02],0x8e795e,26,70,side,.087)
   for(let i=0;i<10;i++){
     const dx=r(-2,2),dz=r(1.6,3.72)
     const pts=spine.map(([x,y,z],j)=>shrine(side*(x+dx+.42*sin(j*2+i)),y+.15*sin(j+i),z+dz-.32*cos(i+1.7*j)))
     wood.tube(pts,[.02,.41,.63,.49,.71,.57,.18,.01],i%3?0x786246:0x657448,8,48,i)
   }
 }
 for(let i=0;i<14;i++){
   const a=i*tau/14+r(-.09,.09),height=tree.firstFork+r(0,16)
   const pts=[[28,height-16],[41,height],[55,height+15],[80,height+38],[131,height+59],[168,height+76]]
     .map(([d,y],j)=>shrine(d*sin(a+.064*j),y,d*cos(a+.064*j)))
   wood.tube(pts,[12,9,8,6,4,.7],i%2?0x77634c:0x766452,18,32,i)
 }
 // The thin roots merge into the two buttresses in unequal bundles.
 const cable=rng(7363)
 for(const side of [-1,1])for(let i=0;i<36;i++){
   const offset=cable(-2.03,2.61),fade=cable(.6,1.45)
   const sweep=[[0,24,-5],[3.6,20,-1.5],[4.5,15,-.16],[4.39,11,1.42],[4.9,7.5,3.33],
     [5.14,5.3,4.4],[6.41,2.68,5.39],[8.3,1.21,7.31],[10,.4,9.2],[15,-.41,11.5]]
   const p=sweep.map(([x,y,z],j)=>{
     const k=.6*sin(i*1.3+j*.89)+.22*cos(j*1.09+i*.738)
     const dx=side*max(y>17?0:2.72,x+offset*.8+k+(j>6?.21*offset*(j-6):0))
     return shrine(dx,y+k*.44,55+z+offset*.73+.47*sin(j*1.74+i))
   })
   const w=i%6===0?.55:i%3?.114:.26
   wood.tube(p,[.07,.41,.74,.96,1.,.81,.64,.49,.23,.003].map(v=>v*w*fade),
      [0x918061,0x705943,0x685235,0x615936][i%4],7,48,i,.13)
 }
 const trunk=wood.put(group)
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
