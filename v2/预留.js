import * as T from 'three'
import {v,polar,TAU,D} from './造型.js'

// +Z faces out, Y is the sill, local -Z leads in. A rectangular
// clearance stops at the springing line, below the arch crown.
export const sill={outer:1.262,middle:12.49,upper:23.504,dock:1.261,tower:32.06}
export const towerDoors=[
  ['South',-7.1,12.7,3.28, .04],
  ['Garden',.94,12.51,3.61, .87],
  ['West',-17.96,5.5,2.78,-1.04],
  ['East',14.46,3.1,2.1,1.12],
  ['NorthEast',12.7,-20.68,2.16,2.78],
  ['Watch',15.9,-19.84,1.52,2.71],
  ['NorthWest',-6.72,-22.89,2.03,3.44]
]
export function anchors(){
 const group=new T.Group()
 group.name='Reserved_Entries'
 function add(name,p,yaw,w,h,l){
   const node=new T.Object3D()
   node.name='Entry_'+name
   node.position.copy(p)
   node.rotation.y=yaw
   node.userData={widthM:w*10,clearHeightM:h*10,depthM:l*10,localInward:'-Z'}
   group.add(node)
 }
 for(let [i,a] of [-81,45].entries())add('Outer_'+i,polar(48.3,a*D,sill.outer),a*D,3.6,4,3.2)
 for(let [i,j] of [-6,3].entries()){
   const a=(j+.5)*20*D-.032
   add('Middle_'+i,polar(40.32,a,sill.middle),a,2.85,3,3.3)
 }
 for(let [i,j] of [-3,5].entries()){
   const a=(j+.5)*TAU/17+.104
   add('Upper_'+i,polar(33.05,a,sill.upper),a,1.56,2.6,3.16)
 }
 for(const j of [14,15,16]){
   const a=j*TAU/30
   add('Dock_'+(j-13),polar(30.72,a,sill.dock),a,1.42,2.2,2.37)
 }
 for(const [id,x,z,r,a] of towerDoors){
   const main=id==='South'
   add('Tower_'+id,polar(r-.146,a,sill.tower,x,z),a,main?.94:.34,main?1.0:.6,.83)
 }
 return group
}
