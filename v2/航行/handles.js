import {Vector3} from 'three'
// Physical grip centre and axis towards the thumb. The mesh, IK targets,
// release checks and wrist clearance all take their dimensions from here.
export function grip(boy,s){
  const axis=boy?new Vector3(-s*.117,.035,.019):new Vector3(-s*.876,.214,.429)
  axis.normalize()
  const center=boy?new Vector3(s*.227,.581,-.015):new Vector3(s*.296,.676,-.807)
  const radius=boy?.01531:.01388,half=boy?.077:.081
  const at=x=>center.clone().addScaledVector(axis,x)
  return {center,axis,at,radius,half}
}
// Dimensions in metres, relative to the parked airframe. These rails run
// outboard, within reach of the trailing hand as each rider steps down.
export function boardingRail(boy,stroke=0){
  const travel=new Vector3(-.252,boy?-.296:-.281,boy?-.051:0)
  const center=new Vector3(-.515,boy?.474:.459,boy?.089:-.589).addScaledVector(travel,stroke)
  const axis=new Vector3(-1,0,0)
  const radius=boy?.01286:.01167
  return {center,axis,radius,travel}
}
// A fixed pilot's grab above the seat truss, and the passenger's
// curved rail. The latter is also the moving edge of the safety gate.
export const pilotGrab={outside:-.624,inside:-.301,y:.517,z:-.486}
export const guardTop=[[.428,.617,-.884],[.414,.665,-.927],
   [.397,.709,-1.075],[.388,.743,-1.296],[.39,.732,-1.357]]
export function elbowBias(boy,side,bank=0){
  const k=side*bank
  const amount=boy?.537-.319*k:.352-.638*k
  return new Vector3(side*amount,-1,-.43)
}

// The end of the eccentric is fixed to the rotating leather grip. A short
// exposed length of steel wire runs to a fairlead mounted on the guard.
// Both endpoints are given in the rigid frame of the gate before it opens.
export function clutchLink(s,twist=0){
 const {axis,at,half}=grip(false,s)
 const out=new Vector3().crossVectors(axis,new Vector3(0,0,s)).normalize().applyAxisAngle(axis,-s*.737+twist)
 const axle=at(-half+.009)
 const pin=axle.clone().addScaledVector(out,.0475)
 const guide=new Vector3(s*.418,.573,-.764)
 const hinge=new Vector3(s*.39,-.142,-1.357)
 return {axis,out,axle,pin,guide,hinge}
}
const relaxed=clutchLink(-1)
const slack=relaxed.pin.distanceTo(relaxed.guide)+.00410617
export function gatePull(twist){
 const {pin,guide}=clutchLink(-1,twist)
 // After the initial slack is gone the take-up pulley lifts the pin
 // against a spring. The pin is retained until the panel clears.
 return Math.max(0,Math.min(1,(pin.distanceTo(guide)-slack)/.01216873))
}

// The red ball and the pilot's palm follow a single detented quadrant.
export function quadrant(push=0,rest=0){
 const u=(1.-rest)*push
 return {turn:.91*rest+.329*u,z:-.004+.261*rest+.014*u}
}
export function redKnob(push){
 const {turn,z}=quadrant(push),c=Math.cos(turn),s=Math.sin(turn)
 return new Vector3(-.36,.035+.322*c+.001*s,z+.322*s-.001*c)
}

// The grip frame and the live column must have the same mechanical
// advantage. Values are independent of camera speed and shutter samples.
export function stick(control,steer,acting){
  if(!acting)return [control*.042,steer*.046,steer*.045]
 // The pilot starts a little further forward during the chase. The
 // soft stop engages before the cross-pin can reach the instrument hood.
 const preload=acting==='squall'||acting==='exercise'?.049:0
 const pitch=preload+control*.163, stop=.081, travel=.023
 const bent=pitch<=stop?pitch:stop+travel*Math.tanh((pitch-stop)/travel)
 return [bent,steer*.151,steer*.092]
}
