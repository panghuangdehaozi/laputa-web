import * as T from 'three'
import {compass,rest} from '../停机坪.js'
import {aircraftScale as K,wingPose,suspension,couple,sillTravel} from './flapter.js'
import {boardingRail,clutchLink,quadrant,stick} from './handles.js'
import {drawStep} from './coaming.js'

const V=(...args)=>new T.Vector3(...args)
const up=V(0,1,0)
function fittings(n,b){
 // Only the occupied side moves. The short travel at the end of the
 // brass tubes is real extension, not a stretch of the leather grip.
 for(const side of ['F','R']){
    const boy=side==='F',m=b?.active===side?b:null,rail=n['stepGrip'+side]
    const {center,travel}=boardingRail(boy)
    const stroke=travel.clone().multiplyScalar((m?.stroke||0)/K)
    const axis=travel.normalize()
    const pivot=center.divideScalar(K).add(V((boy?.107:.098)+.015,0,0))
    const anchor=pivot.clone().addScaledVector(axis,-.024)
    const segment=(.024+stroke.length())*.25
    rail.rotation.z=(1-(m?.rail||0))*1.497
    rail.position.copy(pivot).applyQuaternion(rail.quaternion).negate().add(pivot).add(stroke)
    drawStep(n,side,m?.tread||0,(m?.drop||0)/K)
    n['sill'+side].position.x=-sillTravel*(m?.hold||0)
    for(let i=0;i<4;i++){
       const rod=n['railTube'+side+i],stop=n['railStop'+side+i]
       rod.position.copy(anchor).addScaledVector(axis,i*segment)
       rod.scale.y=segment+.0024
       rod.quaternion.setFromUnitVectors(up,axis)
       stop.position.copy(anchor).addScaledVector(axis,(i+1)*segment)
       stop.quaternion.copy(rod.quaternion)
    }
 }
 for(const s of [-1,1]){
    const gate=s<0?b:null,turn=gate?.twist||0
    n['guard'+s].rotation.y=-1.986*(gate?.open||0)
    const {axis,pin,guide,hinge}=clutchLink(s,turn)
    n['clutch'+s].quaternion.setFromAxisAngle(axis,turn)
    const cable=n['cable'+s],line=pin.clone().sub(guide)
    cable.position.copy(guide).sub(hinge)
    cable.scale.y=line.length()
    cable.quaternion.setFromUnitVectors(up,line.normalize())
    n['bolt'+s].position.y=.015+.049*(gate?.bolt||0)
 }
 const lock=b?.stow||0,pull=.272*Math.hypot(.448,.046)/.448*lock
 n.stickBase.position.z=.116+.257*lock**1.238
 n.guide.position.copy(n.stickBase.position)
 n.piston.scale.y=1-pull/.450355
 n.yoke.position.set(0,-pull,0).applyQuaternion(n.guide.quaternion).add(n.stickBase.position)
 if(!b)return
 // Keep the entrance clear while the rider's head passes the wing hinge.
 const fold=T.MathUtils.smoothstep(b.phase,.354,1.86)
 for(const s of [-1,1])for(const f of [-1,1]){
    const q=n['wing'+s+'_'+f].rotation
    q.set(q.x*(1-fold)+(f>0?.05:-.028)*fold,
       q.y*(1-fold)-s*fold*(f>0?.711:.777),
       q.z*(1-fold)+s*fold*(f>0?.784:1.066),'ZXY')
    couple(n,s,f)
 }
}

// Use one hierarchy and the same linkage pose on the apron and in flight.
export function rigging(joints){
 const n={},nodes=[]
 for(let j of joints){
    const o=new T.Object3D()
    n[j.name]=o;o.position.set(...j.pt);nodes.push(o)
    if(j.parent!==-1)n[j.parent].add(o)
 }
 n.root.scale.setScalar(K)
 suspension(n)
 let secured=false
 function apply({phase,power,steer,control,fold,board}){
    wingPose(n,phase,power,fold)
    n.yoke.rotation.set(...stick(control,steer,'cruise'),'YXZ')
    if(board?.stow)n.yoke.rotation.x+=.124*board.stow
    n.guide.quaternion.copy(n.yoke.quaternion)
    n.guide.rotateX(-Math.atan(.046/.448))
    if(!secured||board){fittings(n,board);secured=!board}
    const lever=quadrant(power,0)
    n.rack.position.z=n.throttle.position.z=lever.z
    n.throttle.rotation.x=lever.turn
    n.root.updateMatrixWorld(true)
 }
 apply(rest)
 const frame=new T.Matrix4().makeRotationY(compass.yaw).scale(V(.1,.1,.1))
 frame.setPosition(compass.x,compass.y,compass.z)
 const bind=nodes.map(o=>frame.clone().multiply(o.matrixWorld))
 return {nodes,apply,bind}
}
