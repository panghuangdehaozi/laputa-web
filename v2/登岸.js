import {DynamicDrawUsage} from 'three'
import {rng,TAU,sin,cos} from './造型.js'

// A unit of model length is ten metres. Join the two side hatches to
// the centre hatch by way of the flagstones. All turns lie on the deck
// or in the shadow of a ship's doorway. Nothing enters the reserved hall.
const {PI,min,max,floor,abs,sqrt}=Math
const run=.519,turn=.108,inside=.235,berth=6.53
const threshold=-35.091,crossing=-31.917
const course=[]
let x=berth-turn,z=threshold,a=0,length=0
function append(l,angle=0){
   const r=angle?l/angle:0
   course.push({x,z,a,r,l,start:length})
   if(angle){x+=r*(cos(a)-cos(a+angle));z+=r*(sin(a+angle)-sin(a))}
   else{x+=l*sin(a);z+=l*cos(a)}
   length+=l
   a+=angle
}
for(let j of [-1,1]){
   const r=run+j*turn
   append(crossing-run-threshold)
   append(PI*.5*r,j*PI*.5)
   append(berth-inside-2*run)
   append(PI*.5*r,j*PI*.5)
   append(crossing-run-threshold)
   append(PI*turn,PI)
}
export function travelled(p,t){
   return p.origin+t*p.speed+.009*sin(t*1.271+p.phase)
}
export function passage(p,d,q){
   let t=d-length*floor(d/length),j=0
   while(j+1<course.length&&t>=course[j+1].start)j++
   const {x,z,a,r,start}=course[j]
   const e=t-start,b=r?a+e/r:a
   const s=sin(b),c=cos(b)
   const offset=p.lane+.013*sin(t*TAU*4/length+p.phase)
   q.x=p.side*(x+(r?r*(cos(a)-c):e*s)+offset*c)
   q.z=z+(r?r*(s-sin(a)):e*c)-offset*s
   q.s=p.side*s;q.c=c
   q.y=q.z< -33.109?1.252:1.262
   return q
}
export function streams(){
   const rnd=rng(701325),paths=[]
   for(const side of [-1,1]){
      const count=side===1?54:58,speed=side===1?.1347:.1473
      const gap=length/count,mark=rnd(.01,gap)
      for(let i=0;i<count;i++){
         const phase=rnd(0,TAU)
         const p={side,phase,speed,lane:rnd(-.021,.021),
            step:rnd(.12,.154),origin:mark+i*gap+rnd(-.303,.304)*gap}
         paths.push(p)
      }
   }
   return paths
}
// Leave room for luggage as well as elbows. Only the fixed waiting
// groups need to query the space swept by the moving queues.
export function offRoute(){
   const row={lane:0,phase:0,side:1},P={}
   const near=[]
   for(let i=0;i<360;i++){
      passage(row,length*i/360,P)
      near.push(P.x,P.z)
   }
   return (x,z)=>{
      x=abs(x)
      for(let j=0;j<near.length;j+=2)if((near[j]-x)**2+(near[j+1]-z)**2<.145**2)return false
      return true
   }
}

// Lock each foot to the track in world space for the whole support
// phase, including a change of heading. The other foot travels in an
// arc. Evaluate absolute time, so paused and exported views agree.
const P={},A={},B={},foot={},next={}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
function stride(p,d,side,q){
   let on=d/p.step+p.phase+(side>0?.5:0)
   const u=on-floor(on),start=d+(.277-u)*p.step
   passage(p,start,A)
   passage(p,start+p.step,B)
   const v=min(1,max(0,(u-.554)/.446)),k=smooth(v)
   const lane=side*.00827
   const x=A.x+lane*A.c+(B.x-A.x+lane*(B.c-A.c))*k
   const z=A.z-lane*A.s+(B.z-A.z-lane*(B.s-A.s))*k
   const h=sin(PI*v)**2
   q.x=(x-P.x)*P.c-(z-P.z)*P.s-lane
   q.z=(x-P.x)*P.s+(z-P.z)*P.c
   q.y=A.y+(B.y-A.y)*k+.0114*h-P.y
   const s=A.s+(B.s-A.s)*k,c=A.c+(B.c-A.c)*k
   const n=1./max(.3,sqrt(s*s+c*c))
   q.c=(P.c*c+P.s*s)*n;q.s=(P.c*s-P.s*c)*n
   q.wx=x;q.wz=z;q.ws=s*n;q.wc=c*n;q.lift=h
   return q
}
function articulate(mesh,rows,ink){
   const {position,normal}=mesh.geometry.attributes
   const bind=position.array.slice(),directions=normal.array.slice()
   const out=position.setUsage(DynamicDrawUsage).array,rot=normal.setUsage(DynamicDrawUsage).array
   // Transform contiguous pieces in one pass. Hats, coats, straps and
   // parcels move with the part carrying them. No per-person draw calls.
   function rigid(lo,hi,c,s,x,y,z,angle=0,lift=.127,depth=0){
      const C=cos(angle),S=sin(angle)
      for(let j=lo;j<hi;j+=3){
         const a=bind[j],b=bind[j+1]-lift,k=bind[j+2]-depth
         const f=depth+k*C+b*S
         out[j]=x+a*c+f*s
         out[j+1]=y+lift+b*C-k*S
         out[j+2]=z+f*c-a*s
         const u=directions[j],v=directions[j+1],w=directions[j+2],m=w*C+v*S
         rot[j]=u*c+m*s;rot[j+1]=v*C-w*S;rot[j+2]=m*c-u*s
      }
   }
   function leg(lo,hi,q,side,bob){
      const hip=side*.00827
      const drop=.073+bob-q.y
      const gap=max(0,.039*.039-.25*(drop*drop+q.z*q.z+q.x*q.x))
      const forward=sqrt(gap)-.0035
      const knee=.5*q.z+forward,up=.5*(q.y+bob)+q.z*forward/.075
      for(let j=lo;j<hi;j+=3){
         const h=bind[j+1],r=bind[j]-hip,m=bind[j+2]
         const boot=1-min(1,max(0,(h-.014)*31.25))
         const thigh=min(1,max(0,(h-.046)*25.64))
         const middle=1-boot-thigh
         const dx=(q.x+q.s*m+(q.c-1)*r)*boot+.52*q.x*middle
         const dz=(q.z-q.s*r+(q.c-1)*m)*boot+middle*knee
         const x=r+hip+dx,z=m+dz
         out[j]=P.x+x*P.c+z*P.s
         out[j+1]=P.y+h+boot*q.y+middle*up+thigh*bob
         out[j+2]=P.z+z*P.c-x*P.s
         rot[j]=directions[j]*P.c+directions[j+2]*P.s
         rot[j+1]=directions[j+1]
         rot[j+2]=directions[j+2]*P.c-directions[j]*P.s
      }
   }
   let last=-Infinity
   return t=>{
      if(t===last)return
      last=t
      ink.begin()
      for(const e of rows){
         const {x,y,z,path,phase,yaw,bound,style,handed,tilt}=e
         const [a,b,c,d,f,g,h,end]=bound
         const breath=sin(t*1.539+phase)
         const glance=sin(t*.724+phase)+.463*sin(t*1.811+3.61*phase)
         let step=0,rock=0
         if(path){
            const distance=travelled(path,t)
            passage(path,distance,P)
            stride(path,distance,-1,foot);stride(path,distance,1,next)
            const cycle=TAU*(distance/path.step+path.phase)
            step=-cos(cycle-.153)
            rock=-.00264-.00229*cos(2*(cycle-.185))
            leg(a,b,foot,-1,rock);leg(c,d,next,1,rock)
            ink.drop(P.x+.006,P.z-.004,5.4,6.2,P.c,P.s,.346)
            for(const q of [foot,next])ink.drop(q.wx,q.wz,1.82,3.1,q.wc,q.ws,.768-.431*q.lift)
         }else{
            P.x=x;P.y=y;P.z=z;P.c=cos(yaw);P.s=sin(yaw)
            rigid(a,b,P.c,P.s,x,y,z);rigid(c,d,P.c,P.s,x,y,z)
         }
         const turn=.071*step+.028*glance,drift=path?.0027*sin(phase+t*.748):.0026*glance
         const X=P.x+drift*P.c,Z=P.z-drift*P.s,Y=P.y+rock+.00068*breath
         const C=P.c*cos(turn)-P.s*sin(turn),S=P.s*cos(turn)+P.c*sin(turn)
         const arm=k=>{
            if(style===2||k===handed&&style>=3&&style<=6)return 0
            if(path)return k*step*(style===1&&k===handed?.103:.406)
            if(k===handed&&style>=7)return .274*sin(t*2.73+phase)*(.5+.5*sin(t*1.463+phase))
            return .039*breath+.026*glance
         }
         const L=arm(-1),R=arm(1)
         rigid(b,c,C,S,X,Y,Z,L,.125,tilt)
         rigid(d,f,C,S,X,Y,Z,R,.125,tilt)
         rigid(f,g,C,S,X,Y,Z)
         const look=.186*glance*(style===5?.24:1)
         const lc=cos(look),ls=sin(look)
         rigid(g,h,C*lc-S*ls,S*lc+C*ls,X,Y,Z,.059*breath,.139,tilt+.002)
         if(end>h)rigid(h,end,C,S,X,Y,Z,style===1?(handed===1?R:L):0,.125,tilt)
      }
      position.needsUpdate=true;normal.needsUpdate=true
      ink.finish()
   }
}
export function embark(root,rows,ink){
   const mesh=root.children.find(o=>o.userData.source==='figures')
   mesh.castShadow=false
   root.tide=articulate(mesh,rows,ink)
   root.tide(0)
   mesh.geometry.computeBoundingBox()
   const box=mesh.geometry.boundingBox
   box.min.set(-7.56,1.241,-35.32)
   box.max.set(7.56,1.457,-31.094)
   box.getBoundingSphere(mesh.geometry.boundingSphere)
}
