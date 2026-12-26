import {Vector3,MathUtils} from 'three'
import {shrine} from '../中轴.js'
import {batch} from './造型.js'
import {basalLeaf,bloom} from './碑前.js'
const {sin,cos}=Math
const {smoothstep}=MathUtils
const place=(x,y,z)=>new Vector3(...shrine(x,y,z))
// The socket at the base of the thumb, sampled at the two pauses in the
// route. The bunch is continuous through pickup, transport and release.
const patch=place(1.762,.279,74.781),rest=place(4.306,.27,65.167)
export function sprig(guide,p){
 return guide.bones['hand-1'].localToWorld(p.set(-.034,-.269,.046))
}

function flowers(q){
 const p=(x,y,z)=>[x,y,z]
 for(let i=0;i<7;i++){
    const a=i*2.39,d=i?.096+.041*sin(i*3.7):0
    const x=d*cos(a),z=d*sin(a)
    const y=i?.216+.086*cos(a*1.34):.337
    q.tube([p(-x*.5,-.294,-.2*z),p(-x*.26,-.132,-z*.17),p(.06*x,.014,.041*z),
       p(x*.57,y*.661,z*.392),p(x,y,z)],[.006,.008,.006,.004,.003],0x69a441,5,13,a)
    bloom(q,p,x,y,z,.056+.023*sin(a*.67),a,i%3===0)
    const k=q.point(p(.24*x,.062,.13*z),0x224629)
    q.point(p(.87*x+.032,.115,.73*z+.014),0x549838)
    q.point(p(1.62*x,.143,1.32*z),0xc3cf62)
    q.point(p(.87*x-.031,.108,.73*z-.015),0x638431)
    q.point(p(.87*x,.121,.73*z),0x92ba53)
    for(let j=0;j<4;j++)q.faces.push(k+4,k+j,k+(j+1)%4)
 }
}

export function wildflowers({scene,guide}){
 const q=batch(),bed=batch(),held=new Vector3()
 flowers(q)
 for(const [j,o] of [patch,rest].entries()){
    for(let k=0;k<24;k++){
       const a=k*2.39+.44*j,r=.037+.11*(1+sin(1.74*k))
       const c=[o.x+r*cos(a),-.028,o.z+r*sin(a)]
       const h=.279+.173*sin(1.77*k+.324)
       basalLeaf(bed,c,a,.29*cos(a),h,.52*h,h*.754,.079,k%2?0x56923a:0x3c762a)
       if(k%4===3){
          const [x,y,z]=c,t=.586*h+.112
          bed.beam(c,[x+.127*cos(a),t,z+.127*sin(a)],.006,0x90b942,.003,5)
          bloom(bed,(x,y,z)=>[x,y,z],x+.127*cos(a),t,z+.127*sin(a),.043,a,j===0&&k%3===0)
       }
    }
 }
 const grass=bed.put(scene,{},false)
 const buds=q.put(scene,{},false),laid=buds.clone(),picked=buds.clone()
 scene.add(laid,picked)
 const {duty}=guide
 buds.position.copy(patch)
 laid.position.copy(rest)
 return cam=>{
    const {age,pickedAt,laidAt}=duty
    const near=cam.distanceToSquared(patch)<29**2
    grass.visible=near
    buds.visible=near&&age-pickedAt>33
    laid.visible=near&&duty.laid
    picked.visible=near&&duty.held
    if(!near)return
    buds.scale.setScalar(smoothstep(age-pickedAt,33,51))
    if(buds.visible)buds.rotation.z=.041*sin(age*1.46)
    if(picked.visible){
       const lift=smoothstep(age-pickedAt,0,.32)
       sprig(guide,held)
       picked.position.lerpVectors(patch,held,lift)
       picked.rotation.z=lift*(.056*sin(age*3.84)-.32*(1-duty.reach))
       picked.rotation.y=-(1-duty.reach)*.46
    }
    if(laid.visible){
       const t=age-laidAt
       laid.rotation.z=.316*smoothstep(t,.08,.74)+.049*sin(t*8)*Math.exp(-t)
       laid.rotation.x=-.119*smoothstep(t,.16,.8)
       laid.position.y=rest.y-.053*smoothstep(t,.05,.64)
    }
 }
}
