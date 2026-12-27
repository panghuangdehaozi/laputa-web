import {v,polar,TAU,sin,cos,PI} from './造型.js'

// Each roof keeps the footprint of the approved drum. The oldest shallow
// saucers sit close to the roots; the sunlit window towers carry lanterns.
export const crowns=[
 'aged','rib','bell','aged','eave','rib','bell','aged','rib','aged','eave',
 'lantern','aged','rib','bell','eave','aged','lantern','rib','eave','lantern','rib'
]
// Same vertical profile for the crown plates and roots travelling over
// them. The near drums are steeper and the old recessed sanctuary lower.
export function roofRise(slot){
  const factor=({bell:.731,aged:.701,rib:.789,eave:.662,lantern:.802})[crowns[slot]]
  return slot===12?.816:slot===16?.939:slot===11?.904:slot===17?.971:factor
}
export function dome(W,x,z,r,top,slot){
  const style=crowns[slot],base=v(x,top,z)
  const {lathe,box,tint,beam}=W
  const point=(rad,phi,q)=>polar(rad,phi,top+q,x,z)
  const scale=roofRise(slot)
  const height=r*scale
  const rim=1.039
  const course=[[.973,-.251],[1.036,-.203],[1.012,-.088],[1.019,-.043],[rim,.024],[rim-.014,.146],[1.,.183]]
  const outline=t=>{
    let c=cos(t*PI*.5),s=sin(t*PI*.5)
    if(style==='bell')return [c*(.983-.322*s+.106*s*s),.18+height*s]
    if(style==='eave')return [c*(1.039-.101*s),.179+height*(.65*s+.35*t)]
    return [c*.995,.182+height*s]
  }
  const N=({bell:11,aged:16,rib:14,eave:12,lantern:15})[style]
  const tile=({aged:'verdigris',rib:'sunTile',bell:'roof',eave:'umber',lantern:'roof'})[style]
  for(let i=1;i<=N;i++){
     const [s,y]=outline(i*.838/N)
     if(style!=='eave'||i!==5&&i!==9)course.push([s,y])
     else{
       const thick=.022
       course.push([s,y],[s+thick,y+.008],[s+thick*.644,y+.049])
     }
  }
  const cap=.18+height
  course.push([.212,cap],[.212,cap+.076],[.12,cap+.118],[0,cap+.121])
  tint(tile)
  lathe(base,course.map(([q,h])=>[q*r,h]),Math.max(42,Math.ceil(r*12.75)))
  if(style!=='aged'||slot===12||slot===16){
    const n=style==='rib'?16:style==='eave'?8:style==='lantern'?14:12
    tint(style==='eave'?'bronze':'umber')
    for(let i=0;i<n;i++){
       const phi=TAU*i/n+.04*slot
       const curve=t=>{
         let [s,y]=outline(t)
         return point((s+.006)*r,phi,y+.011)
       }
       for(let k=0;k<9;k++){
         const w=(style==='rib'?.033:.024)*(1.27-.056*k)
         if(style==='eave'&&k>7)continue
         beam(curve(k*.096),curve((k+1)*.096),w,w*.876,5)
       }
    }
    // Small, hooded oculi punctuate the weathered eaves. The sockets
    // sit on the local tangent, so the recess never floats off the bell.
    const oculus=slot>=11&&slot<=17||slot===1||slot===2||slot===5
    if(oculus&&r>2.021){
       // The high row skips every other panel and sits much closer to
       // the copper. Its shallow bronze lips read as insets in profile.
       const high=slot===11||slot===14
       for(const t of high?[.119,.375]:[.119]){
          const [s,y]=outline(t),q0=outline(t-.005),q1=outline(t+.005)
          const tilt=Math.atan2((q0[0]-q1[0])*r,q1[1]-q0[1])
          for(let i=0;i<n;i++){
             if((i+slot)%13===2||t>.25&&i%2===0)continue
             const a=TAU*(i+.5)/n+.04*slot
             const o=point(s*r,a,y)
             const axis=polar(cos(tilt),a,sin(tilt))
             const pos=d=>o.clone().addScaledVector(axis,d)
             const b=t>.25?.104:high?.162:slot===12?.153:.119
             const lip=t>.25?.015:.059
             tint(t>.25?'bronze':'chalk')
             beam(pos(-.056),pos(lip),b,.877*b,12)
             tint('gloom');beam(pos(lip-.002),pos(lip+.009),.613*b,.605*b,12)
             if(slot===12&&i%3!==2){
                // Flat-browed vents on the broad drum. Sink their
                // inner third into the slope behind each stone ring.
                const q=pos(.044)
                q.y+=.158
                tint('umber')
                box(q,.429,.056,.283,a)
                tint('bronze')
                q.y+=.032
                box(q,.443,.025,.31,a)
             }
          }
       }
    }
    tint('bronze')
    lathe(base,[[r*rim,-.034],[r*(rim+.006),.036],[r*(rim+.004),.061],[r*1.037,.076]],52)
  }
  if(style==='lantern'){
    // The ventilating crown sits on a low curb, open on all sides.
    const b=r*.169
    tint('chalk')
    lathe(base,[[b*1.18,cap+.046],[b*1.29,cap+.093],[b*1.27,cap+.15],[b,cap+.198],[0,cap+.198]],18)
    for(let j=0;j<7;j++){
      const a=TAU*j/7
      beam(point(b*.936,a,cap+.182),point(b*.936,a,cap+.449),.044,.039,8)
      box(point(b*.927,a,cap+.433),.112,.067,.119,a)
    }
    tint('umber')
    lathe(base,[[0,cap+.443],[b*1.317,cap+.431],[b*1.33,cap+.497],[b*.852,cap+.611],[.105,cap+.724],[0,cap+.765]],20)
    tint('inlay')
    lathe(base,[[.073,cap+.729],[.109,cap+.807],[.067,cap+.884],[0,cap+.972]],14)
  }else if(style==='aged'){
    tint('patina')
    lathe(base,[[.194*r,cap+.055],[.204*r,cap+.114],[.15*r,cap+.126],[0,cap+.151]],24)
  }else{
    tint('inlay')
    const w=Math.min(.247,.097*r)
    lathe(base,[[w*1.4,cap+.05],[w*1.48,cap+.123],[w*.947,cap+.154],[w*.798,cap+.199],[.056,cap+.286],[0,cap+(style==='bell'?.521:.329)]],17)
  }
  tint()
}
