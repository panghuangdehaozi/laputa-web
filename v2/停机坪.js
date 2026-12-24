import {hilltop,padU,padV,padY,causeway} from '../v3/水系.js'
// The compass rose, grounded skids, boarding and first flight pose
// all use this frame. The nose of both meshes is local +Z.
export const aircraftScale=.84
export const rest={phase:1.015,power:.004,fold:[.343,.377],steer:0,control:0}
export const foot={half:.0788*aircraftScale,reach:.109*aircraftScale,drop:.0992*aircraftScale}
const [padX,padZ]=hilltop(padU,padV)
export const compass={x:padX,y:padY+.01022+foot.drop,z:padZ,yaw:causeway+Math.PI+.243}

// The map, the current location and G agree on the same boarding area.
export const apronRadius=1.66
export function atPad(p,radius=apronRadius){
   return p&&Math.abs(p.y-compass.y)<.265&&
      (p.x-compass.x)**2+(p.z-compass.z)**2<radius*radius
}

// The parked mesh and the aircraft on its way back use the same berth.
// Only put the ground collider back when the skids are low over the rose.
export const occupiesPad=craft=>!craft?.homebound||craft.parked||(
   atPad(craft.at,.139)&&craft.at.y<compass.y+.118
)

// Project the two skid contacts and the softer belly shadow onto the
// compass. The empty berth keeps its hardware, never a painted silhouette.
export function padShadow(out,parked,plane){
   if(parked){
      out.set(compass.x,compass.z,compass.yaw,0)
      return
   }
   if(!plane||!atPad(plane.at,.62)){
      out.w=1
      return
   }
   const {x,y,z,w}=plane.rotation
   const yaw=Math.atan2(2*(x*z+w*y),1-2*(x*x+y*y))
   out.set(plane.at.x,plane.at.z,yaw,Math.max(0,plane.at.y-compass.y))
}

// All three detail levels share the same vertices, joints and silhouette.
export function aircraftRange(o,distance){
   const {geometry:g,userData:{levels}}=o
   if(!levels)return
   const [full,mid,far]=levels
   if(distance<3)g.setDrawRange(0,full)
   else if(distance<12)g.setDrawRange(full,mid)
   else g.setDrawRange(full+mid,far)
}

// Separate the low runners and stern from the two folded wing roots.
// Heights are the upper contact limits in scene units (10 m per unit).
const {x,z,yaw}=compass,s=Math.sin(yaw),c=Math.cos(yaw)
const pad=(u,v,r,height)=>[x+aircraftScale*(c*u+s*v),z+aircraftScale*(-s*u+c*v),
   aircraftScale*r,compass.y+aircraftScale*(height-32.17)]
export const parked=[
   pad(0,-.119,.062,32.235),pad(0,-.046,.083,32.269),
   pad(0,.044,.089,32.267),pad(0,.121,.071,32.253),
   ...[-1,1].flatMap(side=>[
      pad(side*.113,-.003,.059,32.297),pad(side*.093,.079,.047,32.278),
      pad(side*.049,.146,.032,32.135),pad(side*.051,-.108,.03,32.117)
   ])
]
