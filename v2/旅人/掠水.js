import {ponds} from '../庭院.js'
import {reservoir} from '../../v3/水系.js'
import {cistern} from '../汲水庭.js'
import {laneDepth,reaches} from '../水渠.js'

const {abs,max}=Math
export const rippleSlots=16
export const rim=cistern.level+.068
export const pools=ponds.map(([x,z,r])=>({x,z,r:r-.40}))
const basin={x:cistern.x,z:cistern.z,a:cistern.a-.20,b:cistern.b-.20}
export function overWater(x,z,extra=0){
   if(abs(x-basin.x)<basin.a+extra&&abs(z-basin.z)<basin.b+extra)return basin
   for(let i=0;i<pools.length;i++){
      const p=pools[i]
      if((x-p.x)**2+(z-p.z)**2<(p.r+extra)**2)return p
   }
   return null
}

// Limit each column to the exposed water between the tread and surface.
// A small tolerance covers Float32 vertices on the bed.
export function waterLevelAt(x,y,z){
   if(y>=31.962&&y<=cistern.level&&reservoir(x,z))return cistern.level
   if(y>=32.0349&&y<=cistern.level){
      const p=overWater(x,z)
      if(p&&(p!==basin||y>=32.0419))return cistern.level
   }
   for(let i=0;i<reaches.length;i++){
      const {s,c,start,end,w,H}=reaches[i]
      if(y>H||y<H-laneDepth-.0001)continue
      const along=x*s+z*c
      // Include the exposed lip of the water block at each stair opening.
      if(along>=start-.0065&&along<=end+.0065&&abs(x*c-z*s)<=w*.5+.0145)return H
   }
   return -Infinity
}
export function waterDepthAt(x,y,z){
   return max(0,waterLevelAt(x,y,z)-y)
}
