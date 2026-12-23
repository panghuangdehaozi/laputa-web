import {Vector3,MathUtils} from 'three'
import {airspace} from '../v2/航行/空域.js'
import {level,basins,edge} from './水系.js'

// Only the free lens enters the old street. The glider, walker, port and
// hoist retain their regular collision chart, even directly underneath it.
export function freeLens(street){
 const move=new Vector3(),candidate=new Vector3()
 let wet
 function inside(p,margin=.14){
    return p.x> -4.4&&p.x<4.44&&p.z>20.43&&p.z<28.28&&edge(basins[0],p.x,p.z)<-margin
 }
 function atLip(p){
    return p.y>level-.01&&p.y<level+.29&&inside(p)
 }
 function gap(air,p,immersed){
    if(immersed)return wet?.dist(p)??.24
    if(atLip(p))return .18
    return air.dist(p)
 }
 function accept(p){
    if(!p||p.y>level+.101||!inside(p))return false
    wet??=airspace(street)
    return wet.dist(p)>.074
 }
 function travel(air,p,delta,immersed){
    if(!immersed&&(!atLip(p)||delta.y>=0&&p.y>level+.115)){
       air.move(p,delta)
       return false
    }
    wet??=airspace(street)
    const n=Math.max(1,Math.ceil(delta.length()/.037))
    for(let i=0;i<n;i++){
       move.copy(delta).multiplyScalar(1/n)
       if(!immersed&&(!atLip(p)||p.y>level+.162&&move.y>0)){
          air.move(p,move)
          continue
       }
       // Slide past the lip smoothly when skimming sideways, but never
       // trade the free lens for a point inside masonry or the dry deck.
       candidate.copy(p).add(move)
       if(candidate.y>level-.125&&!inside(candidate,.103)){
          if(p.y>level+.103){immersed=false;air.move(p,move);continue}
          if(inside(p,.103)){
             // Glide along a kerb instead of losing both horizontal axes.
             if(inside(candidate.set(p.x,0,p.z+move.z),.103))move.x=0
             else if(inside(candidate.set(p.x+move.x,0,p.z),.103))move.z=0
             else move.x=move.z=0
          }else move.y=Math.min(0,move.y)
       }
       // If the camera has risen beneath the apron, let it duck under
       // the last projecting stone on its way back towards the light.
       if(p.y>level-.811&&p.y<level-.105&&!inside(p,0)){
          const d=edge(basins[0],p.x,p.z)
          const next=edge(basins[0],p.x+move.x,p.z+move.z)
          // Under a cross-rib a purely horizontal move could pin the
          // eye against the next beam. Look ahead and ease beneath it.
          const length=Math.hypot(move.x,move.z)
          if(length>.00001&&p.y>level-.536){
             const lead=.117/length
             if(wet.at(p.x+move.x*lead,p.y,p.z+move.z*lead)<.092)
                move.y=Math.min(move.y,Math.max(level-.536-p.y,-length*1.21))
          }
          if(d<1.26&&next<d)move.y=Math.min(move.y,Math.max(level-.811-p.y,(next-d)*1.42))
       }
       wet.move(p,move,.073)
       p.x=MathUtils.clamp(p.x,-4.36,4.38)
       p.z=MathUtils.clamp(p.z,17.84,28.23)
       p.y=Math.max(p.y,16.34)
       if(immersed&&p.y>level-.125&&!inside(p,.085))p.y=level-.125
       // Hysteresis keeps a wheel tick or a key release on the right side
       // of the upper terrain chart until the lens has cleared the water.
       if(!immersed&&p.y<level+.102)immersed=true
       if(immersed&&p.y>level+.156)immersed=false
    }
    return immersed
 }
 return {gap,travel,accept}
}
