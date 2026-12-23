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
const blend=a=>{
 const t=Math.max(0,Math.min(1,(1.32-a)/.861))
 return t*t*(3-2*t)
}
// On a portrait phone the right-hand sill is outside the default view.
// Face along the shore on arrival only. Keep the map and swim entry fixed.
export function arrival(stop,w,h){
 if(stop.id!=='cistern'||w/h>=1.32)return stop
 const s=blend(w/h),[x,z,bearing,y,pitch,distance]=stop.spawn
 return {...stop,spawn:[x,z,bearing-45*s,y,pitch+6*s,distance+.069*s]}
}
export function reframe(state,w,h){
 const pick=crops[state.i]
 if(!pick||w/h>=1.32||pick[0]===0&&pick[1]===0)return state
 const s=blend(w/h)
 return {...state,moveX:(state.moveX||0)+pick[0]*s,moveY:(state.moveY||0)+pick[1]*s}
}
export function framing(state,w,h){
 const i=state.i,aspect=w/h
 if(state.airborne)return Math.min(1,aspect)
 if(state.traveller)return Math.min(1,aspect)*(1+.157*blend(aspect))
 if(i===18)return Math.min(1.69,Math.max(1,1.737/Math.max(1,aspect)))
 if([12,27,28].includes(i)){
    const fit=i===12?41/32:i===27?46/34:39/22
    return Math.min(1.84,Math.max(1,fit/Math.max(1,aspect)))
 }
 const scale=state.distance&&h>w?Math.max(.62,Math.pow(aspect,.53)):1
 return scale*(crops[i]?1+(crops[i][2]-1)*blend(aspect):1)
}
