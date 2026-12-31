// One clock belongs to the visit. Doorways, pilot changes, photos and
// teleports have their own timelines and must not restart the weather.
export const skies=[
 ['flow','流转'],['dusk','黄昏'],['night','星夜'],['rain','阵雨'],['arc','雨霁'],['sun','晴日']
]
export const period=360
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const ramp=(a,b,t)=>smooth((t-a)/(b-a))
const fresh=()=>({hour:0,night:0,cloud:0,rain:0,wet:0,arc:0})
const presets={
 sun:fresh(),dusk:{...fresh(),hour:1},night:{...fresh(),night:1},
 rain:{...fresh(),rain:1,cloud:1,wet:1},arc:{...fresh(),cloud:.06,wet:.91,arc:1,hour:.16}
}
export function forecast(mode,time=0,out=fresh()){
 if(mode!=='flow')return Object.assign(out,presets[mode]||presets.sun)
 const t=time%period
 // Rain starts in the shade, then sunlight and a bow return before
 // the last droplets have dried. Keep the first complete vista bright.
 out.cloud=ramp(36,65,t)*(1-ramp(99,132,t))
 out.rain=ramp(54,71,t)*(1-ramp(97,113,t))*(.94+.06*Math.sin(t*.56))
 out.wet=ramp(55,78,t)*(1-ramp(133,186,t))
 out.arc=ramp(106,123,t)*(1-ramp(141,164,t))
 out.night=ramp(222,257,t)*(1-ramp(303,339,t))
 out.hour=.16*out.arc+ramp(167,208,t)*(1-ramp(220,255,t))+.55*ramp(311,339,t)*(1-ramp(339,360,t))
 return out
}
export function almanac(mode='flow'){
 let t=0,mix=1
 const last=fresh(),goal=fresh(),value=forecast(mode,t)
 return {
    get mode(){return mode},
    value,
    choose(id){
       if(id===mode||!skies.some(k=>k[0]===id))return
       Object.assign(last,value)
       mode=id;mix=0
    },
    advance(dt,quiet=false){
       t=(t+dt)%period
       forecast(mode,t,goal)
       mix=quiet?1:Math.min(1,mix+dt/1.8)
       if(mix===1)return Object.assign(value,goal)
       const a=smooth(mix)
       for(const k in last)value[k]=last[k]+(goal[k]-last[k])*a
       return value
    }
 }
}
