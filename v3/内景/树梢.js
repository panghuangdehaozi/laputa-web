import {CatmullRomCurve3,Vector3,Quaternion} from 'three'
import {squirrel,stride,bound} from '../狐松鼠.js'
import {shrine,groundM,unitM,memorial} from '../中轴.js'

const {atan2,cos,sin,abs,hypot,max,min,exp}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const wrap=x=>atan2(sin(x),cos(x))
const ease=(x,y,t)=>x+(y-x)*(1-exp(-t))
const smooth=x=>x<0?0:x>=1?1:x*x*(3-2*x)
const point=(...args)=>new Vector3(...shrine(...args))

// The small, eastern buttress that runs into the grass just beyond
// the first old sentinel. Sample the ridges at load, not each frame.
export function foxTrail(nav){
 const guide=new CatmullRomCurve3([
    point(6.83,2.83,62.93),point(6.69,2.44,63.42),point(6.41,1.8,63.81),
    point(5.85,1.37,64.34),point(5.93,.644,65.04),point(6.29,.102,65.46),
    point(6.48,-.024,65.86),point(5.51,-.024,67.65),point(3.76,-.024,68.12),
    point(2.1,-.024,67.92),point(1.14,-.023,69.47)
 ])
 const points=[]
 for(let i=0;i<=50;i++){
    const p=guide.getPoint(i/50)
    const h=nav.sample(p.x/unitM,p.z/unitM,(groundM+p.y)/unitM,.031,.042)*unitM-groundM
    if(Number.isFinite(h)&&Math.abs(h-p.y)<.31)p.y=h
    p.y+=.012
    points.push(p)
 }
 // Average the footprint, not the entire path. This keeps the paws
 // clear of grooves but preserves the knuckle halfway down the root.
 const curve=new CatmullRomCurve3(points.map((p,i)=>{
    if(i>0&&i<50)p.y+=.23*(points[i-1].y+points[i+1].y-2*p.y)
    return p
 }))
 curve.arcLengthDivisions=385
 return curve
}

const up=new Vector3(0,1,0),right=new Vector3(1,0,0)
export function treetop(room){
 const {scene,guide,nav}=room
 const adult=squirrel(scene,true,1.045,1.65)
 const cub=squirrel(scene,true,.738,2.01)
 cub.shadow.visible=false
 const {bones}=guide
 const track=foxTrail(nav),total=track.getLength()
 const a=new Vector3(),b=new Vector3(),p=new Vector3(),roost=new Vector3()
 const perch=new Quaternion(),pivot=new Quaternion(),head=new Vector3(),local=new Vector3()
 const memory=new Vector3(),towards=new Vector3()
 const initial=track.getPointAt(.14)
 let angle=memorial.angle-.41,turn=0,elapsed=0,phase=.14,speed=0,pitch=.57,wait=2.34
 let direction=1,look=0,forage=0,stroll=0,tread=0,ear=0,watch=0,nod=0,listen=0,answer=0
 const attention=(m)=>atan2(head.x-m.x,head.z-m.z)
 function draw(cam,state,w){
    const night=state.climate?.night||0
    const dt=state.reduceMotion?0:clamp(state.dt??.016,0,.126)
    elapsed+=dt
    const t=elapsed
    if(w?.nav?.room==='grove'){
       head.copy(w.at).multiplyScalar(unitM)
       head.y+=1.36-groundM
    }else head.copy(cam)
    let nearest=Infinity
    // The small one rides on the side opposite the finch. It is
    // attached to the chest, not to the world or to the swinging arm.
    cub.root.visible=cam.distanceToSquared(bones.root.position)<24**2
    if(cub.root.visible){
       const {root,pose}=cub
       bones.trunk.getWorldQuaternion(perch)
       // As the keeper kneels, brace against the upper arc of its
       // spherical shoulder, shifting the paws towards the back.
       const crouch=.88*guide.duty.reach
       bones.trunk.localToWorld(roost.set(-.548,.745+.148*cos(crouch),.021-.16*sin(crouch)))
       perch.multiply(pivot.setFromAxisAngle(right,-crouch))
       root.position.copy(roost)
       const dist=roost.distanceTo(head)
       const presence=smooth((8.9-dist)/6.4)
       const walk=min(1,guide.speed*.737)
       local.subVectors(head,roost).applyQuaternion(pivot.copy(perch).invert())
       const target=clamp(atan2(local.x,local.z),-1.19,.73)*presence
       // Follow the flutter with the ears and eyes before the whole
       // body turns. The cub stays braced on its own patch of moss.
       const {state:flight,voice,reply}=guide.bird
       const notice=flight!=='rest'?1:reply
       watch=ease(watch,notice,dt*(notice>watch?6.6:3.7))
       // The sound reaches the cub while it is still watching the bird.
       // Turn one ear first and let the head cant linger after the call.
       listen=ease(listen,voice*reply,dt*(voice>listen?25:3.9))
       answer=ease(answer,listen,dt*8)
       let bearing=target,dip=.41*presence
       if(watch>.001){
          bones.perch.getWorldPosition(towards)
          local.subVectors(towards,roost).applyQuaternion(pivot)
          bearing+=(clamp(atan2(local.x,local.z),-.74,1.39)-target)*watch
          dip+=(clamp(atan2(-local.y+.088,hypot(local.x,local.z)),-.26,.72)-dip)*watch
       }
       ear=ease(ear,bearing,dt*(5+watch*8))
       nod=ease(nod,dip,dt*10)
       const facing=(-.46+.186*sin(t*.791)+min(.18,ear*.4))*(1-watch)+.32*ear*watch
       root.quaternion.copy(perch).multiply(pivot.setFromAxisAngle(up,facing))
       const nap=smooth((night-.61)/.39)*(1-.97*presence)*(1-walk*.62)
       pose({time:t,night,look:ear*(.76-.08*watch)+.31*sin(t*1.63)*(1-watch),pitch:nod+.029*sin(t*5.11)-.16*answer,
           listenEar:listen,cant:-.53*answer,
           listen:(.49+.19*sin(t*2.7)+.23*watch)*(1-walk),turn:sin(t*2.7)*.208,
           tilt:-.053-.074*walk*cos(t*5.01),grip:.12*walk,nap:max(nap,crouch*.29)})
       nearest=dist
       memory.copy(roost)
    }
    adult.root.visible=cam.distanceToSquared(initial)<31**2
    if(adult.root.visible){
       const {root,pose,shadow}=adult
       const q=track.getPointAt(phase,p)
       const near=q.distanceTo(head)
       const presence=smooth((9.8-near)/6.2)
       const nap=smooth((night-.57)/.43)*(1-presence)
       // Turn first, then bound back to shelter. Keep a quiet perch
       // when visitors are only watching the old keeper from afar.
       if(near<1.66&&phase>.49&&direction===1){
          direction=-1;wait=.186
       }
       if(nap>.63&&phase>.17&&direction>0){direction=-1;wait=.31}
       if(phase<=.0741&&direction<0){direction=1;wait=3.6+3*nap}
       if(phase>=.9949&&direction>0){direction=-1;wait=5.78}
       const free=wait<=0&&!(nap>.56&&phase<.16)
       const target=direction>0?.995:.074
       const reach=abs(target-phase)*total
       const gap=direction>0&&phase>.39?min(reach,max(.025,near-1.62)):reach
       const h=free?min(3.23,Math.sqrt(2*4.6*gap))*(1-.19*night):0
       const edge=clamp(phase+direction*.016,0,1)
       track.getPointAt(edge,a)
       track.getPointAt(clamp(phase-direction*.013,0,1),b)
       towards.subVectors(a,b)
       const bearing=atan2(towards.x,towards.z)
       const toHead=attention(q)
       const yaw=free?bearing:near<8?toHead:memorial.angle-.12+.31*sin(t)
       const step=wrap(yaw-angle)
       const rate=clamp(step*(free?13:5),-8.31,8.31)
       angle=wrap(angle+clamp(rate*dt,-abs(step),abs(step)))
       turn=ease(turn,clamp(rate*.098,-1,1),dt*9)
       // The body can still settle after reaching the end of a run.
       // Never spend that residual speed walking backwards on a turn.
       const alignment=smooth((1.51-abs(step))/1.04)
       speed=ease(speed,h*alignment,dt*12.71)
       const move=free?min(reach,dt*speed*alignment):0
       phase=clamp(phase+direction*move/total,0,1)
       if(!free)wait-=dt
       tread+=move/(adult.size*stride)
       const running=clamp(speed/2.64,0,1)
       stroll=ease(stroll,running,dt*13)
       track.getPointAt(phase,q)
       const lean=-atan2(towards.y,hypot(towards.x,towards.z))
       const tilt=clamp(lean,-.87,.87)*cos(angle-bearing)
       pitch=ease(pitch,tilt,dt*15)
       const bounce=bound(tread,stroll)
       root.position.copy(q)
       root.position.y+=.069*bounce
       shadow.position.y=(.011-.069*bounce)/adult.size
       shadow.material.uniforms.weight.value=1-.69*bounce
       root.rotation.set(pitch,angle,-.17*turn,'YXZ')
       look=ease(look,clamp(wrap(toHead-angle),-.864,.864)*presence*(1-stroll),dt*8)
       forage=ease(forage,smooth((cos(2.11*t)-.43)/.57)*(1-stroll),dt*6)
       pose({time:t,night,tread,run:stroll,look:look+.107*sin(1.45*t),
          listen:(.58+.32*cos(2.8*t))*(1-forage),sniff:forage*.61,
          pitch:-.33*presence-.41*pitch,air:bounce,turn,nap,groom:smooth((wait-2.55)/.8)*smooth((4.92-wait)/.71)})
       if(near<nearest){
          memory.copy(q);nearest=near
          if(w)w.patter=Math.floor(tread-.132)
       }
    }
    if(nearest<5.44){
       memory.y+=groundM+.221
       return memory.multiplyScalar(1/unitM)
    }
 }
 return {draw,adult,cub}
}
