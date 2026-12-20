import {ponds} from '../庭院.js'
import {cistern} from '../汲水庭.js'
import {clamp} from './pattern.js'

const {sin,cos,abs,atan2,hypot,sqrt,min,max}=Math

// The curbs guide a walker only at foot level. The air, archways
// and overhanging timber above all three pools stay traversable.
export const rim=cistern.level+.068
export const skim=cistern.level+.123
export const pools=ponds.map(([x,z,r])=>({x,z,r:r-.075}))
const basin={x:cistern.x,z:cistern.z,a:cistern.a+.034,b:cistern.b+.034}
export function overWater(x,z,extra=0){
   if(abs(x-basin.x)<basin.a+extra&&abs(z-basin.z)<basin.b+extra)return basin
   for(const p of pools){
      if((x-p.x)**2+(z-p.z)**2<(p.r+extra)**2)return p
   }
   return null
}

// With no input after a long drop, glide towards a real section of
// paving. A nearby column or the fountain spout can hide the closest
// section. A stick or keyboard input always overrides this course.
function bank(w,pool){
   const {x,z}=pool,u=w.at.x-x,v=w.at.z-z
   const usable=(a,b)=>{
      const ground=w.nav,h=ground.probe(a,b,rim,.008,.072)
      if(!Number.isFinite(h)||ground.contact(a,h,b,.062))return false
      const dx=a-w.at.x,dz=b-w.at.z,d=hypot(dx,dz)
      for(let k=.058;k<min(d,.61);k+=.058){
         if(ground.contact(a-dx*k/d,skim,b-dz*k/d,.066))return false
      }
      return true
   }
   if(pool.r){
      const r=pool.r+.153,a=hypot(u,v)>.002?atan2(u,v):w.heading
      for(let j=0;j<=32;j++){
         const q=a+(j%2?j+1:-j)*.024
         const px=x+r*sin(q),pz=z+r*cos(q)
         if(usable(px,pz))return {x:px,z:pz}
      }
      return {x:x+r*sin(a),z:z+r*cos(a)}
   }
   const {a,b}=pool,s=u>=0?1:-1,t=v>=0?1:-1
   for(let i=0;i<=12;i++){
      const offset=(i%2?i+1:-i)*.077
      const edgeX={x:x+s*(a+.134),z:z+clamp(v+offset,.12-b,b-.12)}
      const edgeZ={x:x+clamp(u+offset,.12-a,a-.12),z:z+t*(b+.134)}
      const first=a-abs(u)<b-abs(v)?edgeX:edgeZ
      if(usable(first.x,first.z))return first
   }
   return {x:x+s*(a+.134),z:z+clamp(v,.12-b,b-.12)}
}

export function coasting(w,input){
   const j=w.leap
   if(!j.pool||input.amount||w.at.y>skim+.29){j.bankGoal=null;return null}
   const target=j.bankGoal??=bank(w,j.pool)
   const dx=target.x-w.at.x,dz=target.z-w.at.z
   return {heading:atan2(dx,dz),speed:min(4.71,sqrt(92.*max(.024,hypot(dx,dz)-.103)))}
}
