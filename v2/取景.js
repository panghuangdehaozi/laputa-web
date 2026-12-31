import {nearParty,consoleBearing} from '../v3/内景/门径.js'
import {gate,unitM} from '../v3/中轴.js'

// Native framing in narrow windows. Offset in the camera plane, never
// in world axes. Keep the subject between the upper and lower controls.
const crops={
  11:[0,0,1.091],
  25:[0,0,1.078],
  26:[0,0,1.096],
  29:[.33,.011,1.382],
  31:[-.668,.032,1.235],
  32:[-.055,.025,1.356],
  33:[-.048,.019,1.406],
  34:[.273,.02,1.06],
  36:[.008,-.013,1.492],
  37:[.031,.011,1.544],
  39:[-.285,.063,1.313],
  42:[.799,.012,1.167],
  43:[.429,.064,1.102]
}
const blend=(a,wide=1.32,narrow=.459)=>{
 const t=Math.max(0,Math.min(1,(wide-a)/(wide-narrow)))
 return t*t*(3-2*t)
}
// Adjust only the arrival pose. The tablet needs a wider transition
// for the off-centre console than for the sill and the gardener.
export function arrival(stop,w,h){
 if(stop.id!=='cistern'&&stop.room!=='heart'&&stop.room!=='grove')return stop
 const s=stop.room==='heart'?blend(w/h,1.68,.88):blend(w/h)
 if(!s)return stop
 const [x,z,bearing,y,pitch,distance]=stop.spawn
 if(stop.room==='grove')return {...stop,spawn:[x,z,bearing-12*s,y,pitch,distance+.14*s]}
 if(stop.room==='heart'){
   const aim=consoleBearing(x,z)
   // From the short causeway, frame the blue stone between the two
   // heads while keeping a straight approach to the inscription.
   const narrow=stop.id==='heart'?blend(w/h,.89,.46):0
   return {...stop,spawn:[x,z,bearing+(aim-bearing)*s*(1-.405*narrow),y,pitch,distance+.084*s+.05*narrow]}
 }
 return {...stop,spawn:[x,z,bearing-45*s,y,pitch+6*s,distance+.069*s]}
}
export function reframe(state,w,h){
 const pick=crops[state.i]
 if(!pick||w/h>=1.32||pick[0]===0&&pick[1]===0)return state
 const s=blend(w/h)
 return {...state,moveX:(state.moveX||0)+pick[0]*s,moveY:(state.moveY||0)+pick[1]*s}
}
// A companion trails slightly farther behind during a sprint. On a
// narrow screen slide the lens towards that shoulder, without moving the
// camera into masonry or changing the direction of travel. The film
// offset is preserved by both portal copies and the reflected camera.
export function partyLens(cam,view,width,other){
 cam.filmOffset=0
 if(cam.view)cam.view.enabled=false
 if(!other||!view.traveller||view.distance<.15)return
 if(cam.aspect>=.94){
    // Frame the offered hand between the two figures. A shallow push
    // along the film plane keeps the same eye and collision-tested boom.
    // Ease to a stop at the lateral limit, even at an oblique approach.
    if(view.keeperSide&&view.traveller.nav?.room==='grove'&&width>0){
       const wide=1-blend(cam.aspect,1.71,1.14)
       const amount=wide*(1-blend(view.distance,.404,.219))
       const turn=Math.max(-Math.PI/2,Math.min(Math.PI/2,14.16*view.keeperSide/width))
       const shift=.075*Math.sin(turn)*amount
       if(Math.abs(shift)>1e-6){
          const inset=.045*blend(Math.abs(shift),0,.075),scale=1-2*inset
          cam.setViewOffset(cam.aspect,1,(inset+shift*scale)*cam.aspect,
             inset-.39*Math.abs(shift)*scale,scale*cam.aspect,scale)
       }
    }
    return
 }
 // Shift the vertical crop in portrait so the paving ends just under
 // the heels. Keep the same eye, steering and reflection planes.
 const actor=view.traveller
 const into=actor.nav?.room==='grove'?blend(actor.at.z,gate.z/unitM-.09,gate.z/unitM-1.63):0
 const lift=.071*into*blend(cam.aspect,.89,.569)*blend(Math.abs(view.el),31,12)
    *(1-blend(view.distance,.407,.244))
 if(lift>0)cam.setViewOffset(cam.aspect,1,0,-lift,cam.aspect,1)
 const a=view.az*Math.PI/180,b=view.el*Math.PI/180
 const x=other.at.x-view.focus[0],z=other.at.z-view.focus[2]
 const across=x*Math.cos(a)-z*Math.sin(a)
 const depth=view.distance-(x*Math.sin(a)+z*Math.cos(a))*Math.cos(b)
   -(other.at.y+.1-view.focus[1])*Math.sin(b)
 const half=width/(2*view.distance)
 // When a running pair fans out again after passing the keeper, the
 // trailing actor briefly fills more of a narrow frame. Shift along the
 // film plane, leaving the horizontal field and steering axis intact.
 const run=view.traveller.nav?.room==='grove'?(view.traveller.running||0)*blend(view.distance,.73,.52)*(1-blend(view.distance,.418,.261)):0
 const shift=Math.max(0,Math.abs(across)-.62*half*depth)/Math.max(depth,.12)
 cam.filmOffset=cam.getFilmWidth()*Math.sign(across)*Math.min(shift,(.268+.309*run)*half)
   *blend(cam.aspect,.94,.54)*(1-blend(depth,.21,.05))*nearParty(view.traveller)
}
export function framing(state,w,h){
 const i=state.i,aspect=w/h
 if(state.airborne)return Math.min(1,aspect)
 if(state.traveller){
   const native=Math.min(1,aspect)*(1+.157*blend(aspect))
   // Keep the two walkers in a single frame without altering the lens
   // in landscape or making the camera boom clip into a wall.
   const lift=state.traveller.nav?.room==='heart'?0:blend(aspect,.94,.54)
   // Ease open as the pair approaches a tall patrol. Distance to the
   // keeper varies smoothly, unlike the instantaneous gap between feet.
   const actor=state.traveller,k=actor.nav?.keeper
   const pass=k&&lift&&actor.nav.room==='grove'?lift*(actor.running||0)*
      blend(Math.hypot(actor.at.x-.1*k.x,actor.at.z-.1*k.z),.976,.406):0
   const extra=Math.min(.81+.09*lift+.169*pass,aspect*(2.16+.25*lift+.438*pass))-native
   return extra>0?native+extra*nearParty(state.traveller):native
 }
 if(i===18)return Math.min(1.69,Math.max(1,1.737/Math.max(1,aspect)))
 if([12,27,28].includes(i)){
    const fit=i===12?41/32:i===27?46/34:39/22
    return Math.min(1.84,Math.max(1,fit/Math.max(1,aspect)))
 }
 const scale=state.distance&&h>w?Math.max(.62,Math.pow(aspect,.53)):1
 return scale*(crops[i]?1+(crops[i][2]-1)*blend(aspect):1)
}
