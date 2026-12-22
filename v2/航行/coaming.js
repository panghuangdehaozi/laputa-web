// A rolled sill, two spun bell pedestals and a pressed tread pan.
// The cockpit floor, seat pads, trunnions and step axes are the datums.
// All the visible edges are three-dimensional with returned lips.
import {V,tau,copper,lacquer} from '../旧城部件.js'
const {min,max,sin,cos,abs,pow,PI}=Math
const clamp=t=>min(1,max(0,t))
const step=t=>{const x=clamp(t);return x*x*(3-2*x)}
const bump=t=>Math.exp(-t*t)
const red=copper(0xac5b35),honey=copper(0xdf975b),cu=copper(0xc87948),brass=copper(0xf0ba76)
const enamel=lacquer(0x4a504d),steel=lacquer(0x69665b),seal=0x34322d,lip=0x592d22
const sides=[-1,1]
function trace(b,at,a,c,r,ink,n=64){
 b.tube(Array.from({length:n+1},(_,i)=>at(a+(c-a)*i/n)),r,ink,Math.ceil(n*1.34),8)
}
export function coaming(b,rivet){
 for(let s of sides){
    // Follow the same superellipse as the cockpit stamping. Stay low at
    // the two cut-outs in front of the chairs, rising into the aft rail.
    const profile=(z,rise,thick)=>{
       const taper=pow(max(.055,1-abs((z-.022)/1.523)**(2/.654)),.654/2)
       const line=.021+.069*bump((z+.54)/.21)+.078*step((-z-.953)/.39)
          +.114*step((z-.216)/.412)+.026*bump((z+.981)/.101)
       const letIn=step((z+1.457)/.147)*step((.863-z)/.138)
       // A boot crosses the two boarding sills under load. The rolled
       // edge dips into the tread, emerging again at the gate bush.
       const bow=step((z+.524)/.181)*step((.133-z)/.21)
       const aft=step((z+1.369)/.132)*step((-.653-z)/.162)
       const low=max(bow,aft)
       const y=-.192+rise*letIn*((line+.027)*(1-low)+low*.015)
       const x=(.561-.034*rise+.0214*sin(PI*rise))*taper+thick
       return [s*x,y,z]
    }
    const row=[[-.18,-.041],[-.206,.009],[0,0],[.24,.007],[.541,.005],[.899,.004],
        [1,0],[1,-.021],[.83,-.029],[.29,-.026],[-.13,-.024],[-.18,-.041]]
    b.patch(row.length-1,102,(u,v,i)=>profile(-s*(u-.5)*2.318-.297,...row[i]),cu,false)
    // Roll the tubular edge instead of shading a flat strip.
    trace(b,z=>profile(z,1.008,-.007),-1.432,.831,.0147,honey,92)
    trace(b,z=>profile(z,.658,.009),-1.411,.815,.0038,lip)
    b.fine(()=>{
       trace(b,z=>profile(z,.608,.009),-1.387,.799,.0026,brass)
       for(let z of [-1.352,-1.29,-.729,-.594,-.479,.047,.211,.352,.497,.671]){
          const p=profile(z,.337,.0086)
          rivet(b,p,[s,.33,0],.0082)
       }
    })
 }
}
// The threaded spindle and collar carry the pan into a flared cast base.
// Front and rear pedestals deliberately share only the mounting planes.
export function pedestal(b,h,rivet){
 const y=-h-.151
 b.shell([[y-.009,0],[y-.008,.211,.172,-.027],[y+.008,.213,.173,-.027],
    [y+.024,.201,.163,-.027],[y+.026,.173,.153,-.027],[y+.027,0]],enamel,48,.761)
 const back=h>.246
 const shell=[
    [y+.018,0],[y+.018,.171,.143,-.023],[y+.027,.168,.141,-.023],[y+.046,.155,.134,-.028],
    [y+.086,.125,.111,-.033],[y+.104,.114,.098,-.035],[y+.112,.112,.096,-.035],
    [y+.12,.105,.094,-.035],[y+.122,0]]
 b.shell(shell,red,46,.86)
 b.shell([[y+.019,.171,.144,-.023],[y+.024,.172,.145,-.023],[y+.031,.168,.141,-.023],
    [y+.034,.164,.14,-.023]],honey,44,.859)
 b.rod([0,y+.096,-.035],[0,-.128,-.035],.078,steel,.081,32)
 b.rod([0,y+.107,-.035],[0,y+.137,-.035],.113,enamel,.108,36)
 b.rod([0,y+.119,-.035],[0,y+.13,-.035],.115,honey,.114,36)
 b.rod([0,-.169,-.035],[0,-.138,-.035],.096,red,.093,27)
 b.shell([[-.163,0],[-.157,.086,.096,-.041],[-.134,.125,.117,-.039],[-.112,.184,.144,-.036],
    [-.092,.238,.171,-.036],[-.075,.252,.174,-.036],[-.066,0]],enamel,51,.692)
 b.shell([[-.097,.237,.171,-.036],[-.09,.245,.174,-.036],[-.079,.254,.176,-.036],[-.074,.25,.176,-.036]],cu,52,.698)
 for(let j=0;j<10;j++){
    const a=tau*j/10
    rivet(b,[sin(a)*.19,y+.021,cos(a)*.16-.027],[0,1,0],.011)
 }
 b.fine(()=>{
   for(const s of sides){
      const at=(t,z)=>[s*(.159-.054*t),y+.041+t*.078,z-.028]
      for(const z of [-.041,.022,.058])trace(b,t=>at(t,z),0,.89,.0068,cu,11)
      b.rod([.074*s,-.19,-.035],[.131*s,-.19,-.035],.018,red,.0168,22)
      b.rod([.123*s,-.19,-.035],[.135*s,-.19,-.035],.014,brass,.014,6)
   }
   if(back)for(let i=0;i<3;i++){
     const a=y+.15+i*.023
     b.rod([0,a,-.035],[0,a+.009,-.035],.087,seal,.086,28)
   }
 })
}
export function stepPan(b,s,rivet){
 // Deep crown facing outwards in flight. The outer footprint is rounded
 // but the full rubber support and the load ribs are retained.
 const section=[[-.031,0],[-.029,.081,.063],[-.023,.129,.098],[-.014,.164,.119],
    [-.004,.18,.133],[.013,.188,.143],[.023,.187,.14],[.029,.18,.132],[.029,0]]
 // The toe of the lead boot faces inwards while the following heel
 // lands behind it. Extend the non-slip pan past both support patches.
 const plank=ns=>ns.map(([a,x,y])=>[a,x*.827,(y||0)*1.366,0,.219*s])
 b.shell(plank(section),red,52,.596)
 b.shell(plank([[.008,.187,.143],[.013,.19,.144],[.018,.191,.146],[.024,.187,.14]]),honey,48,.596)
 b.shell(plank([[.026,.174,.131],[.037,.172,.127],[.041,.157,.114],[.041,0]]),seal,46,.391)
 b.fine(()=>{
    for(const z of [-.144,-.078,0,.078,.144]){
       const ridge=u=>[s*(.216+.141*u),-.032+.021*u*u+.013*(z/.158)**2,z*(1-.136*u*u)]
       trace(b,ridge,-1,1,z===0?.0067:.0043,cu,22)
       for(let u of [-.746,.746])rivet(b,ridge(u),[s*u*.14,-1,0],.0081)
    }
 })
}

export function drawStep(n,side,board,drop=0){
    const boy=side==='F'
    // First come off the curved chine, then turn to meet the boot.
    // Both ferrules on a step move with the hinge pin. The stays remain
    // attached to the anchor on the hull even through partial deployment.
    for(const s of [-1,1]){
       const key=s+side,tread=n['tread'+key],hinge=n['hinge'+key]
       const recess=(boy?.044:.112)*(1-step(board/.72))
       tread.position.x=hinge.position.x=s*(.659-recess)
       tread.position.y=hinge.position.y=-.568-drop
       tread.rotation.z=s*(boy?1.197:1.117)*(1-step((board-.149)/.851))
       for(const d of [-.102,.102]){
          const arm=n['jack'+key+d]
          const shaft=hinge.position.clone().add(V(0,0,d)).sub(arm.position)
          arm.scale.y=shaft.length()
          arm.quaternion.setFromUnitVectors(V(0,1,0),shaft.normalize())
       }
    }
}
