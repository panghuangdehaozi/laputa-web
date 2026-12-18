// Generate two streams locally instead of downloading additional PCM audio.
const {floor,max,min,sin,cos,sqrt,PI}=Math
const tau=2*PI,limit=(x,l,h)=>max(l,min(h,x))
const ctx={sampleRate:22050,createBuffer(n,len,sr){const a=new Float32Array(len);return {sampleRate:sr,getChannelData:()=>a}}}
function stream(seed){
  let a=seed
  return (x=0,y=1)=>x+(y-x)*((a=Math.imul(1664525,a)+1013904223)>>>0)/4294967296
}

 // A bed of small pressure pulses. Larger bubbles are deeper and ring
 // slightly longer. Vary their onset and density between the two sides.
 function liquid(seed,rate){
    let coin=stream(seed),length=floor(ctx.sampleRate*rate)
    let loop=ctx.createBuffer(1,length,ctx.sampleRate),buf=loop.getChannelData(0)
    const sr=ctx.sampleRate
    for(let i=0;i<rate*437;i++){
       const start=floor(coin(0,length)),time=start/sr
       const eddy=.71+.162*sin(tau*(3*time/rate+.43))+.164*cos(tau*11*time/rate)
       const f=coin()>.29?coin(414,873)*1.98**coin(-.82,1.47):coin(957,3543)
       const level=.084*(.313+.69*coin()**3)*eddy*limit(787/f,.351,1.16)
       const decay=coin(74,197)*limit(f/1136,.58,1.62)
       const span=min(.174,6.191/decay)
       const bend=coin(.027,.272)
       let theta=0,intensity=1
       const sweep=tau*f/sr,loss=Math.exp(-decay/sr)
       for(let j=0;j<sr*span;j++){
          const t=j/(sr*span)
          theta+=sweep*(1.+bend*t*(2.-t))
          const at=start+j
          buf[at<length?at:at-length]+=level*intensity*min(1,j*.073)*sin(theta)
          intensity*=loss
       }
    }
    let rms=0
    for(let j=0;j<length;j++)rms+=buf[j]*buf[j]
    const scale=.104/sqrt(rms/length)
    for(let j=0;j<length;j++)buf[j]*=scale
    return loop
 }

export function splashes(){
 return [[48035,3.624],[722451,4.163]].map(([seed,dur])=>liquid(seed,dur).getChannelData(0))
}
