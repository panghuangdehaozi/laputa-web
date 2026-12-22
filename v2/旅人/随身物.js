import {T,V,unit,lerp,bell,smooth} from './pattern.js'
import {arm,ori,loc,euler} from './pose.js'
import {laySling} from './sling.js'
const {sin,PI}=Math
const quat=()=>new T.Quaternion()
const project=(v,n)=>v.clone().addScaledVector(n,-v.dot(n))

// Two details from the project's full-size performance rig. Here they
// run on a free standing body and can be interrupted on any simulation
// tick. Both hands start from the current arm swing, including its twist.
function reachable(n,s,pt){
   const delta=pt.clone().sub(loc(n['arm'+s]))
   const d=delta.length(),end=n['elbow'+s].position.length()+n['hand'+s].position.length()
   if(d>end-.027)pt.addScaledVector(delta.normalize(),end-.027+.018*Math.tanh((d-end+.027)/.018)-d)
   return pt
}

// During a quiet glide the open palm comes up under the light. Solve
// relative to the actual stone after strap sway and shoulder banking.
// Never attach the hand to a fixed point in front of the camera.
export function feelLight(p,j,orb,t){
 const n=p.link,s=-1,upper=n['arm-1'],wrist=n['hand-1'],elbow=n['elbow-1']
 const h=j.cradle*j.glide*(1.-smooth(.016,.74,j.braceLeft||0))
 if(h<.0001)return
 const start=[],body=ori(n.waist)
 upper.traverse(node=>start.push([node,node.quaternion.clone()]))
 const arc=sin(PI*h),soft=.5+.5*sin(4.73*t+.43)
 const palm=V(-.089-.058*arc,-.077-.058*arc+.008*soft,.006+.041*arc)
 if(p.m.boy)palm.x-=.013
 const target=palm.applyQuaternion(body).add(orb)
 const pole=V(-.64-.29*arc,-1.,-.119-.24*arc).applyQuaternion(body)
 const up=V(-.784,-.212-.13*soft,-.501).normalize()
 const normal=project(V(.073,.891,-.473),up).normalize()
 const side=normal.clone().cross(up)
 const pose=quat().setFromRotationMatrix(new T.Matrix4().makeBasis(normal,up,side)).premultiply(body)
 arm(p,s,reachable(n,s,target),pose,.09,pole)
 // Share pronation with the forearm. The wrist keeps its world rotation.
 const roll=quat().slerp(quat().set(0,wrist.quaternion.y,0,wrist.quaternion.w).normalize(),.79)
 elbow.quaternion.multiply(roll)
 wrist.quaternion.premultiply(roll.invert())
 for(let i=0;i<4;i++){
    const key='finger-1_'+i,curve=.032+.028*i+.073*sin(t*3.53-.437*i)
    n[key].rotation.x=(i-1.5)*.115+.021*soft
    n[key].rotation.z=.052+.73*curve
    n[key+'b'].rotation.z=.09+curve
    n[key+'c'].rotation.z=.062+.48*curve
 }
 n['thumb-1'].quaternion.slerp(euler(-.419,.076,.082),.8)
 for(const [node,rest] of start)node.quaternion.slerp(rest,1.-h)
}

// Lay the moving section of strap first. Its geometric tangent
// fixes the axis of the grip in character space. Never run a stateful
// spring here, because exposures are sampled out of order.
export function steadyBag(p,t,gain){
 t=t*.891
 const n=p.link,pack=n.pouch
 const gather=smooth(.293,.974,t)*(1.-smooth(2.068,2.974,t))
 if(gather<=0)return
 const lift=gain*smooth(.921,1.434,t)*(1.-smooth(1.674,2.366,t))
 const tug=gain*gather*(bell(t-1.426,.225)-.431*bell(t-1.777,.284))
 const drop=gain*gather*(bell(t-2.237,.18)-.481*bell(t-2.661,.212))
 const lead=bell(t-.684,.21)
 pack.position.y+=.056*lift+.016*tug-.02*drop
 pack.position.x+=.038*lift+.016*tug+.023*drop
 pack.position.z+=.025*lift+.023*drop
 pack.rotation.x+=.245*lift+.114*tug-.27*drop
 pack.rotation.z+=.132*lift-.146*drop
 pack.userData.pullGrip=lift+.284*tug+.132*gain*bell(t-.939,.159)
 pack.userData.slingAir=.421*lift+gain*bell(t-1.717,.308)-.351*drop
 pack.userData.snug=gain*smooth(.694,.979,t)*(1.-smooth(1.881,2.41,t))
 laySling(n)
 const mark=j=>n['sling'+j].localToWorld(V(0,j*unit,0))
 const grip=mark(117)
 // A hand grips a span of leather, not one point. Average the tangent
 // over the palm to avoid a wrist flip at the fold above the buckle.
 const body=ori(n.waist)
 const z=mark(112).sub(mark(122)).normalize()
 const near=mark(109).sub(mark(124)).normalize()
 z.lerp(near,.42).normalize()
 // Parallel-transport the palm from a diagonal strap. At the top of
 // the tug the strap itself is almost horizontal in the torso frame.
 const neutral=V(-.767,.49,.419).normalize()
 const up=V(1,.123,-.043)
 const reference=project(up,neutral).normalize()
 const toward=quat().setFromUnitVectors(neutral.applyQuaternion(body),z)
 const outside=reference.applyQuaternion(body).applyQuaternion(toward)
 const y=z.clone().cross(outside).normalize(),x=y.clone().cross(z)
 const aim=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 aim.multiply(euler(0,0,-.111+.051*lift))
 const position=grip.sub(V(-.0366,-.05235,.002).applyQuaternion(aim))
 const engage=smooth(.943,1.211,t)*(1.-smooth(1.772,2.116,t))
 const free=sin(gather*PI)
 position.x+=.077*free
 position.y+=.042*free+.027*lead
 position.z+=.068*free
 const joints=[n.arm1,n.elbow1,n.hand1]
 const digits=Object.keys(n).filter(k=>/^(?:finger|thumb|thumbTip|palm)1/.test(k)).map(k=>n[k])
 const rest=digits.map(j=>[j.position.clone(),j.quaternion.clone()])
 const before=joints.map(j=>j.quaternion.clone())
 const tip=ori(n.hand1).slerp(aim,smooth(.384,.934,t)*(1.-smooth(2.196,2.81,t)))
 const bias=V(.261+.405*tug+.249*drop,-1.096+.408*tug,-1.523+.129*lift+.439*drop)
 arm(p,1,reachable(n,1,position),tip,engage,bias)
 // Open the web of his thumb before brushing the leather.
 const web=smooth(.561,.815,t)*(1.-smooth(2.191,2.528,t))
 n.thumb1.rotation.z-=1.179*web*(1.-engage)
 n.thumb1.rotation.x-=.521*web*(1.-engage)
 const q=n.hand1.quaternion
 const roll=new T.Quaternion().slerp(new T.Quaternion(0,q.y,0,q.w).normalize(),.84)
 n.elbow1.quaternion.multiply(roll);q.premultiply(roll.invert())
 for(let [i,j] of joints.entries())j.quaternion.slerp(before[i],1.-gather*gain)
 for(let i=0;i<4;i++){
    const key='finger1_'+i
    const spread=bell(t-.829-.029*i,.184)+bell(t-2.31+.043*i,.209)
    n[key].rotation.x+=(i-1.5)*.079*spread
    n[key+'b'].rotation.z+=.126*spread
 }
 for(let [i,j] of digits.entries()){
    j.position.lerp(rest[i][0],1.-gather*gain)
    j.quaternion.slerp(rest[i][1],1.-gather*gain)
 }
}

export function heartbeat(p,t,gain){
 const f=1.032+t
 if(t<.055||t>4.04)return
 const n=p.link,s=-1,w=n['hand-1']
 const back=1.-smooth(2.449,3.834,t)
 const reach=gain*smooth(.052,.731,t)*(1.-smooth(3.061,4.026,t))
 const rest=[]
 n['arm-1'].traverse(j=>rest.push([j,j.quaternion.clone()]))
 const take=back*smooth(1.167,2.009,f)
 const release=smooth(1.041,1.374,f)
 const swing=sin(PI*take)
 const airy=bell(f-1.361,.185)
 const draw=bell(f-2.203,.217)-.417*bell(f-2.556,.248)
 // Let the weight of the drop settle onto the lower finger first,
 // then turn it to the sun. The cord stays taut on the collar.
 const lift=smooth(1.957,2.468,f)
 const balance=bell(f-2.364,.317)-.42*bell(f-2.892,.221)
 const turnBack=bell(f-2.709,.201)-.538*bell(f-3.12,.178)
 n.stone.rotation.x-=gain*back*(.326*lift+.078*balance-.123*smooth(2.682,3.427,f))
 n.stone.rotation.y-=gain*back*(.58*lift+.058*draw-.283*smooth(2.868,3.543,f)+.071*turnBack)
 n.stone.rotation.z-=gain*back*(.132*lift-.031*balance)
 const stone=ori(n.stone)
 const y=V(-.90478,-.59211,-.00785).normalize()
 const palm=V(0,0,-1).applyAxisAngle(y,-.05791)
 const x=project(palm,y).normalize()
 const z=x.clone().cross(y)
 const pose=quat().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).premultiply(stone)
 const hand=ori(w).slerp(pose,(1.-smooth(2.566,3.572,t))*smooth(1.169,1.849,f))
 const palmAt=V(-.04724,-.11591,.03543)
 const target=loc(w).lerp(n.stone.localToWorld(palmAt),take)
 target.x-=.017*airy+.027*swing
 target.y+=.047*airy+.081*swing
 target.z+=.044*swing+.021*airy
 const pole=V(-.282,-1,-.493).lerp(V(-.291,-1.221,-.427),back*smooth(1.136,1.831,f))
 pole.x-=.129*swing
 pole.applyQuaternion(ori(n.waist))
 arm(p,s,reachable(n,s,target),hand,1-release,pole)
 // As the elbow sweeps forward the wrist relaxes along the forearm.
 // Preserve forearm roll. Her fingers finish turning toward the stone.
 const dir=V(0,-1,0).applyQuaternion(hand)
 const forearm=loc(w).sub(loc(n['elbow-1'])).normalize()
 const drift=smooth(1.191,1.454,f)*(1-smooth(1.614,1.943,f))
 const guide=quat().slerp(quat().setFromUnitVectors(dir,forearm),.763*(drift+.866*bell(t-3.412,.26)))
 hand.premultiply(guide)
 w.quaternion.copy(ori(n['elbow-1']).invert().multiply(hand))
 for(let i=0;i<4;i++){
    const digit='finger-1_'+i
    const open=(1.-smooth(2.764,3.672,t))*smooth(1.533+.023*i,1.842+.013*i,f)
    const joints=[[-.057,.392,.212,.101],[-.002,.211,.675,.442],[.111,.228,.547,.346],[.229,.275,.486,.284]][i]
    // The thumb and index finger hold the stone. The other three
    // draw in a little later, then soften again as the glint fades.
    // Keep the travelling thumb and index in the stone's own
    // frame. The light opens the middle and ring fingers, while
    // the little finger is still hooked against her palm.
    const curl=bell(f-2.197-.091*i,.191+.039*i)
    const feel=bell(f-2.587-.144*i,.252-.012*i)
    const soften=smooth(2.841+.149*i,3.233+.172*i,f)
    const free=[0,.346,.776,1.043][i]*curl-[0,.323,.474,.311][i]*feel
       +[0,.179,.392,.721][i]*soften
    const fan=[0,.061,.123,.213][i]*(.783*feel+.417*smooth(2.416,3.132,f))
    const base=n[digit].rotation
    base.x=lerp(base.x,joints[0]+.061*free+fan,open)
    base.y=lerp(base.y,[-.081,-.021,.027,.084][i]-.517*fan,open)
    const tuck=smooth(1.862+.037*i,2.041+.047*i,f)
    for(let j=0;j<3;j++){
       const rotation=n[digit+['','b','c'][j]].rotation
       rotation.z=lerp(rotation.z,joints[j+1]*(.226+.774*tuck)+.044*(1.-tuck)+[.293,.524,.359][j]*free,open)
    }
 }
 const brace=back*smooth(1.622,2.053,f)
 n['thumb-1'].quaternion.slerp(euler(-.292,.052,.081),brace)
 n['thumbTip-1'].quaternion.slerp(euler(.171,-.013,.054),brace)
 for(const [j,q] of rest)j.quaternion.slerp(q,1.-reach)
 p.life.w+=gain*(1.147*bell(f-2.437,.424)+.417*bell(f-2.993,.557))
}
