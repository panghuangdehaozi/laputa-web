import * as T from 'three'
import {site,anchorLeg} from './园丁.js'
const {sin,cos,abs,hypot,atan2,exp,PI}=Math
const {clamp,smoothstep}=T.MathUtils
const fade=(v,target,h,dt)=>target+(v-target)*exp(-dt*h)
// The two soles hold independent angles around the paving stone.
// Never steer a planted boot. Each new step starts after the previous
// heel has taken the full weight, even if the visitor changes direction.
const wrap=t=>atan2(sin(t),cos(t))
const sCurve=t=>(t=clamp(t,0,1),t*t*t*(10+t*(6*t-15)))
const smooth=(x,l,h)=>smoothstep(x,l,h)
const {min,max,sqrt}=Math
const feet=[-1,1]
const offerFlex=[-.219,-.198,-.318,-.463,-.349,-.222,-.097]
const offerSplay=[.091,.067,-.022,-.037,-.051,-.034,-.023]
function turnBody(v,toward,near,dt){
  const tracking=near>.115
  v.lost=tracking?0:v.lost+dt
  v.heard=tracking?v.heard+dt:0
  const front=wrap(toward-v.face)
  const returning=v.lost>2.489
  if(returning)v.wish=v.face+wrap(-v.face)
  else if(v.heard>.197&&near>.242){
     // Hold a little twist in the trunk rather than shuffling on a
     // change of a few degrees. Resolve the blind direction only once.
     let delta=front
     const winding=wrap(v.wish-v.face)
     if(abs(delta)>2.736&&abs(winding)>.615&&delta*winding<0)delta-=Math.sign(delta)*2*PI
     if(abs(delta)>.963||v.step||abs(winding)>.483)
        v.wish=v.face+delta-clamp(delta,-.266,.266)
  }
  const diff=v.wish-v.face
  const split=v.boot[1]-v.boot[0]
  if(!v.step&&(abs(diff)>.226||abs(split)>.128)){
     let side=abs(split)>.127?-v.last:Math.sign(diff)
     const a=side===1?1:0,b=1-a
     const begin=v.boot[a]
     const end=clamp(v.wish,v.boot[b]-.692,v.boot[b]+.692)
     if(abs(end-begin)>.051){
        const span=abs(end-begin)
        v.step={a,side,from:begin,to:end,time:0,length:.632+.183*span+(v.steps===0?.121:0),hit:false}
        v.last=side
     }else if(abs(split)>.128)v.last=-v.last
  }
  const active=v.step
  let sway=0,lift=0,lean=0,impact=0,drive=0
  if(active){
     active.time+=dt
     const {a,side,from,to,time,length}=active
     const t=time/length,u=sCurve((t-.158)/.644)
     const arc=sin(PI*clamp((t-.115)/.733,0,1))**2
     const strength=.547+.453*smooth(abs(to-from),.16,1.213)
     v.boot[a]=from+(to-from)*u
     v.air[a]=arc*(.115+.046*cos(PI*t))*strength
     v.pitch[a]=(.078*cos(PI*t)+.016)*arc
     sway=-side*sin(PI*clamp((t-.018)/.919,0,1))**2
     lift=arc*strength
     lean=.072*side*arc
     drive=(to-from)*sin(PI*clamp((t-.049)/.792,0,1))**2
     impact=Math.exp(-(((t-.869)/.088)**2))*strength
     if(t>.833&&!active.hit){v.steps++;active.hit=true}
     if(t>=1){
        v.boot[a]=to;v.pitch[a]=v.air[a]=0
        v.step=null
     }
  }
  const middle=(v.boot[0]+v.boot[1])*.5
  v.face=fade(v.face,middle,11.8,dt)
  v.load=fade(v.load,sway,12.72,dt)
  v.roll=fade(v.roll,lean,8.638,dt)
  v.down=fade(v.down,impact*.065+.056*lift+.022*abs(sway),16.84,dt)
  v.force=fade(v.force,drive,5.924,dt)
}
// The bird looks first. A footfall from behind makes the head turn
// before the chest and pelvis catch up. Wait for eye contact to nod.
export function noticeVisitor(w,dt){
 const x=w.at.x-site.x,z=w.at.z-site.z
 if(!w.greeting&&(abs(x)>1.56||abs(z)>1.56||w.at.y<31.48))return
 const v=w.greeting??={neck:0,torso:0,nod:0,tilt:0,weight:0,beat:0,seen:false,
    boot:[0,0],pitch:[0,0],air:[0,0],load:0,roll:0,down:0,face:0,force:0,wish:0,
    heard:0,lost:0,last:1,steps:0,offer:0,sign:0,reply:0}
 const d=hypot(x,z)
 const bearing=atan2(x,z)-site.yaw+.136
 const near=(1.-smooth(d,.566,1.448))*smooth(w.at.y,31.48,31.86)
 turnBody(v,bearing,near,dt)
 let turn=wrap(bearing-v.face)
 if(abs(turn)>2.704&&turn*v.neck<0)turn-=Math.sign(turn)*2*PI
 const possible=1.-smooth(abs(turn),1.021,1.84)
 const watch=near*possible
 const pan=clamp(turn,-1.383,1.383)*near
 const lean=(atan2(.185,d)-.319)*watch
 v.sign=fade(v.sign,clamp(turn,-1.,1.)*near,6.33,dt)
 const respond=!!(w.wave&&w.settle>.12&&w.hat<1.42)
 const called=w.visit?.kind==='wave'&&!w.visit.cancel
 if(watch>.538&&!v.seen&&((w.idle>.31&&d<.785)||respond||called)){
    v.seen=true;v.beat=0
 }
 if(near<.085){v.seen=false;v.beat=0}
 if(v.seen&&!respond&&v.beat>7.241&&w.idle<.016)v.seen=false
 if(v.seen)v.beat+=dt
 const nod=v.seen?sin(PI*clamp((v.beat-.739)/1.683,0,1))**2:0
 const contact=watch*nod
 v.weight=fade(v.weight,watch,3.214,dt)
 v.torso=fade(v.torso,.429*pan-.036*v.force,2.177,dt)
 v.neck=fade(v.neck,.591*pan+.179*near,3.49,dt)
 v.nod=fade(v.nod,clamp(lean,-.207,.459)+.196*contact,4.473,dt)
 v.tilt=fade(v.tilt,.092*sin(turn)*near-.084*watch-.062*contact,2.157,dt)
 const reach=watch*smooth(d,.176,.344)*(1-smooth(abs(turn),.638,1.24))
 // The forearm opens into the space beside the body. A beat of stillness
 // keeps the end of the greeting readable before the wrist drifts down.
 const wait=v.seen?sCurve((v.beat-.82)/1.83)*(1.-sCurve((v.beat-3.46)/1.938)):0
 v.offer=fade(v.offer,reach*wait,6.28,dt)
 v.reply=fade(v.reply,v.offer,5.421,dt)
}
// Measure from each hip to the actual ankle ball. The supporting leg
// limits the hip height near the end of the swing, before the toe touches.
function legs(n,rim){
 const home=n.hip.position.clone()
 const mark=feet.map(s=>n['foot'+s].position.clone())
 const zBasis=new T.Vector3(0,1,0)
 const pose=feet.map(()=>new T.Vector3()),stock=new T.Vector3(),hinge=new T.Vector3()
 const boot=new T.Euler(0,0,0,'YXZ'),hip=new T.Euler(0,0,0,'YXZ')
 const floor=b=>{
    const x=(((b/(2*PI))%1+1)%1)*rim.length,i=Math.floor(x)
    return rim[i]+(rim[(i+1)%rim.length]-rim[i])*(x-i)
 }
 const zero=mark.map(p=>floor(site.yaw+atan2(p.x,p.z)))
 let still=true
 return v=>{
    if(!v&&still)return
    still=!v
    const yaw=v?.face||0,load=v?.load||0,offer=v?.offer||0
    n.root.rotation.y=site.yaw+yaw
    n.hip.position.copy(home)
    n.hip.position.x+=.119*load-.011*offer
    n.hip.position.z+=.031*abs(load)-.044*offer
    n.hip.rotation.copy(hip.set(.026+.017*abs(load),-.041+.046*(v?.force||0),-.032+(v?.roll||0)))
    let base=home.y-(v?.down||0)-.047*offer
    for(let i=0;i<2;i++){
       const s=feet[i],p=pose[i].copy(mark[i])
       const rel=(v?.boot[i]||0)-yaw,lift=v?.air[i]||0
       p.applyAxisAngle(zBasis,rel)
       p.y+=floor(site.yaw+yaw+atan2(p.x,p.z))-zero[i]+lift
       p.x+=s*.286*lift
       stock.set(.24*s,0,0).applyQuaternion(n.hip.quaternion)
       const start=n.hip.position
       const footTurn=(s===-1?-.126:-.060)+rel
       boot.set(v?.pitch[i]||0,s*.118+footTurn,0)
       hinge.set(0,.212,0).applyEuler(boot).add(p).sub(stock)
       const cap=hinge.y+sqrt(max(.1,1.323**2-(hinge.x-start.x)**2-(hinge.z-start.z)**2))
       base=min(base,cap)
    }
    n.hip.position.y=base
    for(let j=0;j<2;j++){
       const side=feet[j],delta=(v?.boot[j]||0)-yaw
       anchorLeg(n,side,pose[j],(side===-1?-.126:-.060)+delta,v?.pitch[j]||0)
    }
 }
}
export function keeper(group){
 const meshes=group.children.filter(o=>o.userData.source==='sentinel')
 const rig=meshes.find(o=>o.userData.rig)
 const table=rig?.userData.rig
 if(!table)return ()=>{}
 const joints=[],n={},bind=[],packs=[]
 for(const {name,parent,matrix} of table){
    const o=new T.Object3D()
    o.name=name
    o.matrix.fromArray(matrix).decompose(o.position,o.quaternion,o.scale)
    o.userData.rest=o.quaternion.clone()
    n[name]=o
    joints.push(o)
    if(parent!==-1)n[parent].add(o)
 }
 n.root.updateMatrixWorld(true)
 for(const bone of joints)bind.push(bone.matrixWorld.clone().invert())
 for(const o of meshes){
    const batches=new Map(),g=o.geometry,indices=g.index.array
    for(let [bone,begin,count] of o.userData.spans){
       let part=batches.get(bone)
       if(!part)batches.set(bone,part=[])
       for(let i=0;i<count;i++)part.push(indices[begin+i])
    }
    for(const [key,ii] of batches){
       const slot=new T.BufferGeometry()
       for(const [attr,value] of Object.entries(g.attributes))slot.setAttribute(attr,value)
       slot.setIndex(ii)
       const bounds=new T.Box3(),P=new T.Vector3()
       for(let i of ii)bounds.expandByPoint(P.fromBufferAttribute(g.attributes.position,i))
       slot.boundingBox=bounds;slot.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
       const mesh=new T.Mesh(slot,o.material)
       mesh.name=o.name+'_'+joints[key].name
       mesh.userData={source:'sentinel',surface:o.userData.surface}
       mesh.castShadow=o.castShadow;mesh.receiveShadow=o.receiveShadow
       mesh.renderOrder=o.renderOrder;mesh.matrixAutoUpdate=false
       group.add(mesh)
       packs.push({mesh,bone:joints[key],inverse:bind[key]})
    }
    group.remove(o)
 }
 const delta=new T.Quaternion(),euler=new T.Euler(0,0,0,'YXZ')
 const adjust=(b,x,y,z)=>{
    b.quaternion.copy(b.userData.rest)
    b.quaternion.multiply(delta.setFromEuler(euler.set(x,y,z,'YXZ')))
 }
 const step=legs(n,rig.userData.rim)
 let last=-1
 return state=>{
    const t=state.time||0,r=state.traveller?.greeting
    if(!r&&last===t)return
    last=r?-1:t
    const sway=.023*sin(t*.768)-.013*sin(t*1.21),listen=r?.weight||0
    step(r)
    const gaze=r?.neck||0,tilt=r?.nod||0,signal=r?.offer||0,force=r?.force||0
    adjust(n.trunk,sway*.36+tilt*.213+.047*signal,r?.torso||0,-sway*.28-.026*gaze-.48*(r?.roll||0))
    adjust(n.head,sway*.628+tilt*.849,.042*sin(.517*t)+gaze,(r?.tilt||0)+.017*sin(.863*t))
    for(let s of [-1,1]){
       for(let j=0;j<7;j++){
          const lag=sin(.762*t-.31*j+.66*s)-sin(-.31*j+.66*s)
          const forward=s>0?offerFlex[j]:0
          const delay=s>0?j*.143:0
          const extend=(1.-delay)*signal+delay*(r?.reply||0)
          const drag=force*s*(.061-.0087*j)
          const balance=s>0?offerSplay[j]:j<2?-.038:0
          adjust(n['sleeve'+s+'_'+j],.005*lag-.028*tilt+.012*listen*(s-j*.231)+forward*extend+drag,
                 (j<2?-.022*force:0)+(s>0?.021*extend:0),.0043*s*lag+balance*extend)
       }
       const palm=s>0?r?.reply||0:0
       adjust(n['hand'+s],.029*sin(t*1.44)+.103*s*listen-.247*palm,
              .076*gaze-.107*palm,.017*sin(1.241*t)+.178*palm)
    }
    // Short, discontinuous head turns with a longer rest on the perch.
    // The feet remain fixed even at the top of the little wing stretch.
    const turn=.371*Math.tanh(5.1*sin(1.394*t+.268*sin(t*2.93)))
    const trill=exp(-(((t+2.14)%9.211-4.)**2)*1.932)
    const flick=exp(-(((t+4.11)%13.46-6.71)**2)*6.146)
    const hop=sin(t*4.618),night=(state.climate?.night||0)*(1-listen)
    const blink=Math.max(night,1-abs((t+.851)%3.743-1.9)/.1,1-abs(t%6.17-1.7)/.09)
    const stretch=flick*(1-night)
    const open=stretch*(.57+.37*sin(t*27.81))
    n.finch.position.y=.052+.0037*hop-.012*night
    adjust(n.finch,.052*hop+.19*stretch+.129*night,.039*sin(t*2.741),-.074*stretch)
    adjust(n.birdhead,.093*sin(t*2.67)+.232*listen-.18*trill+.251*night,
        (turn+.336*gaze+.371*(r?.sign||0))*(1-night)+1.76*night,.071*hop)
    adjust(n.warble,.228*trill*(1-cos(t*38.82))*(1-night),0,0)
    adjust(n.fanTail,.133*sin(t*4.618-.57)+.25*stretch,.092*sin(2.41*t)-.18*turn,0)
    n.fanTail.scale.x=1+.57*stretch
    for(let s of [-1,1]){
       n['finchEye'+s].scale.y=1-.948*blink
       adjust(n['winglet'+s],-.168+.26*stretch,-s*(.039+.82*stretch),s*(.06+.88*open))
       adjust(n['cover'+s],0,0,s*1.18*stretch)
       adjust(n['primaries'+s],-.096+.18*stretch,s*(.245-.26*stretch),-.14*s*open)
       n['primaries'+s].scale.set(1,.636+.69*stretch,.826+.184*stretch)
    }
    n.root.updateMatrixWorld(true)
    for(const {mesh,bone,inverse} of packs){
       mesh.matrix.multiplyMatrices(bone.matrixWorld,inverse)
       mesh.matrixWorldNeedsUpdate=true
    }
    return n.hand1.matrixWorld
 }
}
