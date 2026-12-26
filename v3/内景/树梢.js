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
    p.y+=p.y>0?.012:.002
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
 const cub=squirrel(scene,true,.562,2.01)
 cub.shadow.visible=false
 const {bones}=guide
 const track=foxTrail(nav),total=track.getLength()
 const a=new Vector3(),b=new Vector3(),p=new Vector3(),roost=new Vector3()
 const perch=new Quaternion(),pivot=new Quaternion(),head=new Vector3(),local=new Vector3()
 const memory=new Vector3(),towards=new Vector3()
 const ledge=.166,refuge=.098,initial=track.getPointAt(ledge)
 let angle=memorial.angle-.41,turn=0,elapsed=0,phase=ledge,speed=0,pitch=.23,bank=0,drop=0,wait=2.34,parked=1
 // Four short samples find the surface under the paws, even while
 // turning across the ridge. Ignore the opposite side of a deep cleft.
 function support(p,x,z){
    const u=p.x+cos(angle)*x+sin(angle)*z,v=p.z-sin(angle)*x+cos(angle)*z
    const y=nav.sample(u/unitM,v/unitM,(groundM+p.y)/unitM,.03,.036)*unitM-groundM
    return Number.isFinite(y)?clamp(y-p.y,-.208,.208):0
 }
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
    if(!cub.root.visible)guide.duty.paws.set(0,-100,0)
    if(cub.root.visible){
       const {root,pose}=cub
       bones.trunk.getWorldQuaternion(perch)
       // As the keeper kneels, brace against the upper arc of its
       // spherical shoulder, shifting the paws towards the back.
       const crouch=.88*guide.duty.reach
       bones.trunk.localToWorld(roost.set(-.548,.745+.148*cos(crouch),.021-.16*sin(crouch)))
       perch.multiply(pivot.setFromAxisAngle(right,-crouch))
       root.position.copy(roost)
       guide.duty.paws.copy(roost)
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
    if(room.runner)room.runner.w=0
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
       if(nap>.63&&phase>refuge+.004&&direction>0){direction=-1;wait=.31}
       if(phase<=refuge+.0001&&direction<0){direction=1;wait=3.6+3*nap}
       if(phase>=.9949&&direction>0){direction=-1;wait=5.78}
       const free=wait<=0&&!(nap>.56&&phase<refuge+.002)
       const target=direction>0?.995:refuge
       const reach=abs(target-phase)*total
       const gap=direction>0&&phase>.39?min(reach,max(.025,near-1.62)):reach
       // Gather before the bend in the flowers. Lengthen the next few
       // bounds across the opening and shorten them on the last bank.
       const bend=smooth((phase-.667)/.084)*smooth((.849-phase)/.07)
       const dash=smooth((phase-.399)/.148)*smooth((.68-phase)/.088)
       // Shorten the last bound while the forepaws are still reaching.
       // Keep the shoulders low until both hocks have caught up.
       const braking=free?smooth((1.38-gap)/1.13):1
       const trot=smooth((phase-.605)/.119)*smooth((.884-phase)/.096)
       const span=1+.078*dash-.143*bend-.209*braking-.244*trot
       parked=free?0:parked+dt
       const ready=smooth((parked-.115)/.268)*smooth(wait/.241)
       const brace=free?smooth((.53-gap)/.357):1-smooth(parked/.22)
       // Gather the hindfeet at the foot of the root. The first stride
       // on the grass pushes forward before it carries the animal up.
       const stepDown=smooth((.53-q.y)/.437)*smooth((.506-phase)/.088)
       const pace=3.04+.23*dash-1.09*bend-.43*smooth((phase-.866)/.071)-.972*stepDown
       const h=free?min(pace,Math.sqrt(2*4.6*gap))*(1-.19*night):0
       // Anticipate a bend by the response time of the spine. Following
       // the current tangent leaves the forepaws pointing off the trail.
       const lead=phase+direction*speed*.071/total
       const edge=clamp(lead+direction*.016,0,1)
       track.getPointAt(edge,a)
       track.getPointAt(clamp(lead-direction*.013,0,1),b)
       towards.subVectors(a,b)
       const bearing=atan2(towards.x,towards.z)
       const toHead=attention(q)
       const yaw=free?bearing:parked<.13?angle:near<8?toHead:memorial.angle-.12+.31*sin(t)
       const step=wrap(yaw-angle)
       const rate=clamp(step*(free?13:5),-8.31,8.31)
       angle=wrap(angle+clamp(rate*dt,-abs(step),abs(step)))
       turn=ease(turn,clamp(rate*.098,-1,1),dt*9)
       // The body can still settle after reaching the end of a run.
       // Never spend that residual speed walking backwards on a turn.
       const alignment=smooth((1.51-abs(step))/1.04)
       speed=ease(speed,h*alignment,dt*(12.71+11*braking))
       const move=free?min(reach,dt*speed*alignment):0
       phase=clamp(phase+direction*move/total,0,1)
       if(!free)wait-=dt
       tread+=move/(adult.size*stride*span)
       const running=clamp(speed/(2.64-.64*trot-.68*stepDown),0,1)
       stroll=ease(stroll,running,dt*13)
       track.getPointAt(phase,q)
       const lean=-atan2(towards.y,hypot(towards.x,towards.z))
       const incline=smooth((q.y+.011)/.12)
       let tilt=clamp(lean,-.87,.87)*cos(angle-bearing)*incline,roll=0,offset=0
       if(incline>.001){
          const l=support(q,-.066,-.089),r=support(q,.066,-.089)
          const a=support(q,-.066,.089),b=support(q,.066,.089)
          const forward=atan2(l+r-a-b,.356)
          roll=clamp(atan2((b+r-l-a)*cos(forward),.264),-.49,.49)*incline
          offset=clamp((a+b+l+r)*.25,-.042,.06)*incline
          tilt+=(forward-tilt)*incline*(1-.53*stroll)
       }
       pitch=ease(pitch,tilt,dt*23)
       bank=ease(bank,roll,dt*23)
       drop=ease(drop,offset,dt*32)
       // The forefeet are on the grass while the rear pair is still on
       // the root. Soften the shoulders until the spine levels out.
       const impact=direction>0?smooth((.21-q.y)/.151)*smooth(pitch/.49)*stroll:0
       const bounce=bound(tread,stroll)*(1-.405*bend+.141*dash-.36*incline)*(1-.82*braking)*(1-.993*trot)*(1-.669*stepDown)
       root.position.copy(q)
       if(room.runner)room.runner.set(q.x,q.y,q.z,1-.47*bounce)
       root.position.y+=drop+.069*bounce
       shadow.position.y=(.005-.069*bounce)/adult.size
       shadow.material.uniforms.weight.value=1-.69*bounce
       root.rotation.set(pitch,angle,bank,'YXZ')
       look=ease(look,clamp(wrap(toHead-angle),-.864,.864)*presence*(1-stroll),dt*8)
       forage=ease(forage,smooth((cos(2.11*t)-.43)/.57)*(1-stroll),dt*6)
       pose({time:t,night,tread,trail:true,span,trot,brace:max(brace,impact),run:stroll,look:look+.107*sin(1.45*t),
          listen:(.58+.32*cos(2.8*t))*(1-forage)*ready,sniff:forage*.61*ready,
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
