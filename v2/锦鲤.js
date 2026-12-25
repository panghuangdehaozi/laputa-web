import {ponds} from './庭院.js'
import {v,rng,min} from './造型.js'
import {colored} from './彩绘.js'
import * as T from 'three'
const {cos,sin,max,atan2,PI,sqrt}=Math,tau=PI*2
// The carp from the first edition. Each fish keeps its full fins, curved body,
// separate eyes and their bronze rings in the portable model.
function carp(geom){
 const ps=[],ns=[],uv=[],ink=[],idx=[]
 const add=(x,y,z,nx,ny,nz,q,k,part)=>{
    ps.push(x,y,z);ns.push(nx,ny,nz);uv.push(q,k);ink.push(part)
    return ps.length/3-1
 }
 const face=(a,b,c,d)=>idx.push(a,b,c,a,c,d)
 const rings=35,columns=20
 for(let j=0;j<=rings;j++){
    let s=j/rings,t=PI*s
    let u=.79*s
    let f=Math.pow(.012+sin(t),.818)*(.631+.412*cos(t))+.047+.128*s
    let y=.013*sin(t*1.513)
    for(let k=0;k<=columns;k++){
       let a=tau*k/columns,h=.145*f
       let i=add(h*sin(a)*.806,h*cos(a)+y,.36-u,sin(a),cos(a),.512*cos(t*1.21),u,a,0)
       if(j&&k)face(i-columns-2,i-columns-1,i,i-1)
    }
 }
 // Eyes and their rings of bronze.
 for(let d of [-1,1])for(let j=0;j<=6;j++)for(let k=0;k<=8;k++){
    let a=tau*k/8,b=PI*j/6,x=cos(b)*d,y=sin(b)*cos(a),z=sin(b)*sin(a)
    const i=add(.0703*d+.0162*x,.061+.0194*y,.222+.0191*z,x,y,z,.138,b,2)
    if(j&&k)face(i-10,i-9,i,i-1)
 }
 function fin(M,N,f,type){
    for(let j=0;j<=M;j++)for(let k=0;k<=N;k++){
       let s=j/M,t=k/N
       let [x,y,u]=f(s,t)
       let i=add(x,y,.36-u,0,1,0,u,t,type+s*.159)
       if(j&&k)face(i-N-2,i-N-1,i,i-1)
    }
 }
 fin(9,15,(s,t)=>{
    let h=2*t-1
    return [.021*s*s*sin(t*4.281)+.031*s*h,-.009+.023*h+.109*s*h,.699+s*(.218+.096*h*h+.008*sin(t*34)*s)]
 },1)
 for(let d of [-1,1]){
    fin(7,13,(s,t)=>[d*((.054+.009*t)+s*(.093+.039*sin(3.19*t))),-.006-s*(.016+.029*t+.006*sin(t*26))*s,.198+.081*t+s*(.029+.051*t+.043*sin(t*3.14159))],3)
    fin(4,7,(s,t)=>[d*(.039+s*(.044+.012*sin(3.68*t))),-.041-s*.027,.426+.074*t+s*(.022+.057*t)],3)
 }
 fin(3,11,(s,t)=>[.018*sin(3.642*t)*s,.129-.117*t+.019*sin(t*3.141)+s*(.067-.026*t),.274+.371*t+.064*s],4)
 // Two tapering barbels emerge at the corners of the mouth.
 for(let d of [-1,1])fin(5,1,(s,t)=>[d*(.024+.036*s+.004*(1-s)*t),-.014-.017*s+.003*t,.027-.025*s+.077*s*s],5)
 return geom({position:[ps,3],normal:[ns,3],uv:[uv,2],fin:[ink,1]},idx)
}

const schools=[]
const random=rng(7359206)
for(const [i,[x,z,r]] of ponds.entries()){
   const groups=i===0?
    [[-.794,3.56,3,.179],[.493,2.745,3,-.161],[3.461,2.193,3,.119],[4.611,1.377,2,-.102],[.244,3.58,2,.179],[2.077,3.49,3,.179]]:
    [[.348,3.01,3,.141],[1.655,2.142,3,-.165],[-1.162,3.01,3,.141],[-.631,1.173,2,-.112],[2.841,3.04,3,.141]]
   for(let [az,R,n,speed] of groups){
     for(let j=0;j<n;j++){
        const s=random(.058,.094)*([1,10,13,22,23].includes(schools.length)?1.121:1.)
        const phase=az+j*(speed>0?.201:.287)/R,seed=random(1.316,8.93)
        const h=random(32.055,32.0575)
        let d=j%2?.049:-.068
        schools.push({x,z,limit:r-.71,phase,seed,r:R+d,rad:R,speed,h,s,pattern:schools.length%5})
     }
   }
}
// The two banks share the same patrol as the gaze rig and the bow waves.
// Keep the outside shoal separate from the slower schools in the deep water.
const foragers=[]
for(const [bank,[x,z,rim]] of ponds.entries()){
   let j=0
   for(const angle of [0,.064,.619,1.393,2.185,3.286,3.354,4.373,5.438]){
      const seed=.173+1.925*j+.937*bank
      const rad=rim-.887-(j===1||j===6?.167:0)
      const phase=(bank?-.986:-1.648)+angle
      const f={bank,phase,seed,x,z,limit:rim-.71,rad,r:rad,speed:bank?-.143:.153,h:32.056+.001*cos(seed),
         s:.078+.012*cos(seed*3.),pattern:[2,4,0,1,2,3,4,0,1][j++]}
      foragers.push(f)
      schools.push(f)
   }
}
// A slow inner eddy turns against the outer pairs. Stagger the turns
// so fish still pass both banks when someone watches from the steps.
for(let i=0;i<8;i++){
 const side=i<5
 schools.push({spring:true,bank:2,phase:[.1,.493,1.894,3.312,4.817,.98,2.577,4.961][i],seed:.41+1.824*i,
    x:20.2,z:-14,h:32.058,limit:2.684,rad:side?2.397:1.59,
    speed:side?.109:-.078,s:.081+.014*cos(i*1.782),pattern:(i*3+2)%5})
}
function glide(f,t,out){
   const {x,z,h,seed,speed,rad,phase}=f
   const beat=.439*t+seed
   const u=t+.341*sin(beat)+.462*cos(.213*t+1.377*seed)
   if(f.spring){
      const a=phase+u*speed,S=sin(a),C=cos(a)
      const w=rad*.419+.067*cos(seed)
      out.p.set(x+w*S,h+.001*cos(beat),z+rad*C)
      out.heading=atan2(w*C*speed,-rad*S*speed)
      return out
   }
   const a=phase+u*speed/(f.bank?3.72:4.18)
   const turn=.29*t+.871*seed,follow=.573*t+1.309*seed
   const R=rad+.126*cos(turn)+.041*sin(follow)
   const tilt=atan2(-.03654*sin(turn)+.023493*cos(follow),Math.abs(speed))
   const heading=a+(speed<0?-1:1)*(PI/2-tilt)
   out.p.set(x+R*sin(a),h+.001*sin(.667*t+seed)+.0004*cos(beat),z+R*cos(a))
   out.heading=heading
   return out
}
const gaze={p:v(),heading:0}
export function findCarp(bank,t,at,heading,prior){
   let best=0,result=null
   const cx=sin(heading),cz=cos(heading)
   for(const f of foragers){
      if(f.bank!==bank)continue
      const {p}=glide(f,t,gaze)
      const x=p.x-at.x,z=p.z-at.z
      if(Math.abs(x)>1.187||Math.abs(z)>1.187)continue
      const angle=atan2(cz*x-cx*z,cx*x+cz*z),d=Math.hypot(x,z)
      const weight=(1.-T.MathUtils.smoothstep(d,.453,1.187))*(1.-T.MathUtils.smoothstep(Math.abs(angle),.536,1.22))
      const score=weight*(f===prior?1.486:1.)
      if(score>best){
         result={f,weight,angle,tilt:atan2(p.y-at.y-.114,d)}
         best=score
      }
   }
   return result
}
function frame(f,t,out={p:v(),heading:0}){
    if(f.bank!=null)return glide(f,t,out)
    const {phase,seed,x,z,h,r,speed,rad}=f
    const time=t+.176*sin(.389*t+seed)+.237*sin(.197*t+seed*2.132)
    const a=phase+time*speed/(rad>2.9?(z>0?3.56:3.01):rad),R=r+.057*sin(2.51*a+seed)+.063*cos(2.6*a-seed*4+.253*t)
    out.p.set(x+R*sin(a),h+.0012*sin(seed+1.53*a+.21*t),z+R*cos(a))
    const heading=a+(speed<0?-1:1)*PI/2+.114*sin(3.16*a+seed+.29*t)
    out.heading=heading
    return out
}
function pattern(t,w,part,seed,k){
    if(part>=2&&part<3)return w<.564?[.002,.002,.007]:w<1.39?[.874,.411,.029]:[.023,.02,.016]
    const fin=part>0
    if(part>=5)return [.591,.242,.111]
    const a=fin?w*PI:w
    const ph=.97*sin(23.63*t+seed+.582*sin(a))+sin(11.113*t+a+seed)+.27*cos(36.*t-2.*a+seed)
    const shade=.818+.166*cos(a)
    const white=[1.,.889,.736],red=k===2?[1.,.433,.012]:[1.,.036,.003],black=[.016,.042,.06]
    let rgb=ph>.1?red:white
    if(k===0)rgb=t<.188||ph>.812?red:white
    if(k===1)rgb=ph>.78?black:ph<-.54||t<.139?red:white
    if(k===3)rgb=ph>-.462?red:white
    if(k===4)rgb=ph>.54?black:t<.168?red:white
    if(fin){
       const r=(part%1)/.159,d=.371+.375*r+.123*cos(41*w)
       return rgb.map((c,i)=>((1-d)*c+d*white[i])*(.777+.137*cos(w*41)))
    }
    const fleck=.046*Math.max(0,cos(109*t)*cos(a*13))
    return rgb.map(c=>c*shade+fleck)
}
export function koi(root){
 const base=carp((m,I)=>({P:m.position[0],N:m.normal[0],Q:m.uv[0],K:m.fin[0],I}))
 const F=new T.Vector3(),Y=new T.Vector3(0,1,0)
 for(const [i,f] of schools.entries()){
    const B=colored('carp'+i,'莲池 · 游鱼 '+(i+1))
    const {p,heading}=frame(f,0)
    for(let k=0;k<base.K.length;k++){
       const t=base.Q[k*2],w=base.Q[k*2+1],part=base.K[k]
       const q=F.fromArray(base.P,3*k)
       q.x+=.124*t*t*sin(6.12*t-3.452*f.seed)+.012*sin(3.452*f.seed+1.91)
       q.y*=.61
       q.multiplyScalar(f.s).applyAxisAngle(Y,heading).add(p)
       const N=v().fromArray(base.N,k*3)
       N.y/=.61;N.normalize().applyAxisAngle(Y,heading)
       B.vert('carp',q,N,pattern(t,w,part,f.seed,f.pattern),[t,f.seed])
    }
    for(let k=0;k<base.I.length;k+=3)B.tri('carp',...base.I.slice(k,k+3))
    B.commit(root)
    root.children.at(-1).castShadow=false
 }
}
export function shoal(root){
 const list=root.children.filter(o=>o.userData.surface==='carp').map(o=>{
    const f=schools[Number(o.userData.source.slice(4))],origin=frame(f,0)
    const count=o.geometry.attributes.position.count
    const flow=new Float32Array(count*2)
    for(let i=0;i<count;i++){
       flow[i*2]=origin.heading
       flow[i*2+1]=.124*f.s
    }
    o.geometry.setAttribute('school',new T.BufferAttribute(flow,2))
    return {o,f,origin,dx:0,dz:0,turn:0}
 })
 const shift=v(),sample={p:v(),heading:0}
 let last=-Infinity
 const wet=p=>p&&p.y>=32.0349&&p.y<=32.075
 return (seconds,waves,first,second)=>{
    const a=wet(first)?first:null,b=wet(second)?second:null
    const dt=seconds-last,reset=dt<0||dt>1
    last=seconds
    let n=0
    for(let i=0;i<list.length;i++){
       const fish=list[i],{o,f,origin}=fish
       const {p}=frame(f,seconds,sample)
       let heading=sample.heading
       if(reset)fish.dx=fish.dz=fish.turn=0
       let tx=0,tz=0
       const visitor=b&&(!a||(p.x-b.x)**2+(p.z-b.z)**2<(p.x-a.x)**2+(p.z-a.z)**2)?b:a
       if(visitor&&(visitor.x-f.x)**2+(visitor.z-f.z)**2<(f.limit+.31)**2){
          const dx=p.x-visitor.x,dz=p.z-visitor.z,d=Math.hypot(dx,dz)
          if(d<.55){
             // Choose a passing side in the fish's local frame, including
             // a head-on encounter. Steer clear of the submerged stair.
             const nx=cos(heading),nz=-sin(heading),side=dx*nx+dz*nz
             const sign=Math.abs(side)<.025?(nx*(p.x-f.x)+nz*(p.z-f.z)>0?-1:1):Math.sign(side)
             const force=.32*(1-d/.55)**2
             tx=force*(sign*nx+.32*dx/(.04+d))
             tz=force*(sign*nz+.32*dz/(.04+d))
          }
       }
       const gain=reset?1:1-Math.exp(-(tx||tz?6:2.1)*dt)
       fish.dx+=(tx-fish.dx)*gain
       fish.dz+=(tz-fish.dz)*gain
       const bend=(tx-fish.dx)*cos(heading)-(tz-fish.dz)*sin(heading)
       fish.turn+=(Math.atan2(bend,.077)-fish.turn)*gain
       heading+=fish.turn
       const x=p.x+fish.dx-f.x,z=p.z+fish.dz-f.z
       const scale=min(1,f.limit/Math.max(.001,Math.hypot(x,z)),f.spring?1.298/max(.001,Math.abs(x)):1)
       p.x=f.x+scale*x;p.z=f.z+scale*z
       if(waves&&f.bank!=null&&n<4&&
          (first&&Math.abs(p.x-first.x)<1.96&&Math.abs(p.z-first.z)<1.96||
           second&&Math.abs(p.x-second.x)<1.96&&Math.abs(p.z-second.z)<1.96)){
           waves[n++].set(p.x,p.z,sin(heading),cos(heading))
        }
       o.rotation.y=heading-origin.heading
       shift.copy(origin.p).applyQuaternion(o.quaternion)
       o.position.copy(p).sub(shift)
    }
    if(waves)while(n<4)waves[n++].set(100,100,0,1)
 }
}
