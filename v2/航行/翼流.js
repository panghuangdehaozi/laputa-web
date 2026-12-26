import {MathUtils,Vector3,Vector4} from 'three'

const {smoothstep}=MathUtils
const {sin,cos,exp}=Math

// Two patches of air follow the wing roots, one on either side of the hull.
// The folded span, bank and downstroke come from the live rig. The air
// settles much more slowly than a wingbeat, even at a low frame rate.
export function wingWake(){
 const jets=[new Vector4(0,0,0,0),new Vector4(0,0,0,0)],point=new Vector3(),centre=new Vector3()
 let last=null,time=0
 function update(craft,now,quiet=false){
    if(!craft||craft.parked||quiet||!craft.rotation||!craft.at||!(craft.power>.013)){
       last=null
       jets[0].w=jets[1].w=0
       return
    }
    const {at,rotation,phase=0,fold,power=0}=craft
    const dt=now-time
    const snap=craft!==last||dt<0||dt>.24||centre.distanceToSquared(at)>1
    if(!snap&&!dt)return
    last=craft;time=now
    if(snap)centre.copy(at)
    else centre.lerp(at,1-exp(-19*dt))
    const load=smoothstep(power,.013,.194)*(.685+.315*power)
    const pulse=.96-.112*cos(phase-.68)+.04*sin(phase+.83)
    for(let i=0;i<2;i++){
       const spread=fold?.[i]??1
       point.set((i?-1:1)*(.082+.074*spread),-.006,-.027).applyQuaternion(rotation).add(centre)
       const j=jets[i],gain=load*(.43+.57*spread)*pulse
       j.set(point.x,point.y,point.z,snap?gain:gain+(j.w-gain)*exp(-14*dt))
    }
 }
 // Feed equal, opposite slopes to the existing 60 Hz wave solver.
 // The wind spreads with height and never reaches a pool overhead.
 function overWater(out,y){
    for(let i=0;i<2;i++){
       const j=jets[i],h=j.y-y
       const power=h>0?j.w*(1-smoothstep(h,.146,.721)):0
       out[i].set(j.x,j.z,.067+.117*Math.max(0,h),.023*power)
    }
 }
 return {jets,update,overWater,get centre(){return last?centre:null}}
}
