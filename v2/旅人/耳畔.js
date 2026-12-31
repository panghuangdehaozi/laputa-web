import {rng,TAU,sin,cos,max,min,hypot,D,v} from '../造型.js'
import {unitM,groundM} from '../../v3/中轴.js'
import {site} from '../园丁.js'
import {sidereal} from '../星廊.js'
import {prospect} from '../西台.js'
import {chime,pendulum} from '../旧渡.js'
import {ponds} from '../庭院.js'
import {basins,level} from '../../v3/水系.js'
import {channels} from '../水渠.js'

// No downloads and no prerecorded loops. The live walk and the offline
// motion study both feed the exact same heel strikes to this sound stage.
const {exp,abs,tanh,sqrt}=Math
const limit=x=>max(0,min(x,1))
const springs=channels.flatMap(({angle,top})=>[33.61,41.72,49.64].slice(top).map((r,j)=>[
   sin(angle*D)*r,cos(angle*D)*r,[32.11,23.6,12.72][j+top],3.86]))
const beds=[[20.2,-16.669,32.254,1.37],...springs,...ponds.map(([x,z,r])=>[x,z,32.,.45,r]),
   ...basins.map(({x,z,r})=>[x,z,level,.69,r*.74])]
const roost=v()
export function listen(w,view,guide){
 const [x,y,z]=[w.at.x,w.at.y,w.at.z],dir=view
 let wet=0,left=0
 for(const [a,b,h,reach,r=0] of beds){
    const d=hypot(a-x,b-z)
    if(abs(h-y)>7.6||d>18.)continue
    const gap=max(0,d-r)
    const power=(r?.417:1.)/(1.+(.91*gap*gap+(h-y)**2*.86)/(reach*reach))
    if(power<=wet)continue
    wet=power
    left=(cos(dir)*(a-x)-sin(dir)*(b-z))/max(.01,d)
 }
 const d=hypot(chime.x-x,chime.z-z,chime.y-y-.136)
 const bell=d<9.536?{d,hit:Math.abs(pendulum(w.clock-d/34.3))>.373,
    pan:-.798*(cos(dir)*(chime.x-x)-sin(dir)*(chime.z-z))/d}:null
 const star=hypot(prospect.x-x,prospect.z-z,32.428-y-.136)
 const dial=star<4.751?{
   d:star,index:Math.floor(-sidereal(w.clock-star/34.3)*96/TAU),
   pan:-.776*(cos(dir)*(prospect.x-x)-sin(dir)*(prospect.z-z))/max(.11,star)
 }:null
 const delta=hypot(site.x-x,site.z-z)
 const keeper=w.greeting&&y>31.62&&delta<3.15?{
    steps:w.greeting.steps,d:delta,
    pan:-.818*(cos(dir)*(site.x-x)-sin(dir)*(site.z-z))/max(.011,delta)
 }:null
 // Match the nearest animal in the player's coordinate system. The
 // interior keeps metres relative to the grove, the tower uses world units.
 const local=p=>{
    const dx=p.x-x,dz=p.z-z,d=hypot(dx,dz,p.y-y-.126)
    if(d>.87)return null
    return {gain:(1.-limit(d/.87))/(1+3.1*d*d),
       pan:-.86*(cos(dir)*dx-sin(dir)*dz)/max(.11,d)}
 }
 const paws=w.squirrel&&w.patter!=null?local(w.squirrel):null
 if(paws)paws.step=w.patter
 let finch=null
 if(guide&&w.nav?.room==='grove'){
    guide.bones.perch.getWorldPosition(roost)
    roost.y+=groundM
    finch=local(roost.multiplyScalar(1/unitM))
    if(finch){
       const {beat,open,voice}=guide.bird
       finch.down=beat<0&&open>.51
       finch.call=voice>.16
    }
 }
 const m=w.impact
 const swim=w.swim||0,rush=w.running*(1.-.8*swim),glide=w.leap?.glide||0
 const submerged=limit((level-(w.gaze?.sample?.pos.y??33)+.05)*3.6)
 const stroke=(.64+.36*sin((w.stroke||0)*TAU))*(.291+.709*limit(w.speed/1.82))
 const quay=y<9,trees=y>31.91
 return {wet,paws,finch,wade:(w.inWater||0)*(limit(w.speed/.45)*(1.-swim)+swim*stroke),submerged,
    bell,dial,keeper,ferry:w.ferry?.ride?{gate:w.ferry.gate,height:w.ferry.height,velocity:w.ferry.velocity}:null,pan:-.711*left,quay,trees,rush,glide,wind:.58+.728*glide+.34*rush+(quay?.27:0)+.24*cos(.846*w.clock+x-.31*z),
    clock:w.clock,touch:w.touch,speed:w.speed,boy:w.boy,turn:w.heading-view,
    // The same state arrives here during a live walk or a fixed-step render.
    keepsake:!!w.keepsake&&w.settle>.515?Number(w.hat):0,
    event:m&&w.clock-m.t<.128?m:null}
}

function clip(ctx,length,channels=1){return ctx.createBuffer(channels,Math.round(ctx.sampleRate*length),ctx.sampleRate)}
// Damped, short-lived air pockets. Random panning and a cubic amplitude
// distribution leave a few distinct droplets above a broad spray bed.
function bubbles(buf,r,count,start,end,gain,tail=false){
 const L=buf.getChannelData(0),R=buf.getChannelData(1),rate=buf.sampleRate
 for(let k=0;k<count;k++){
    const at=Math.floor(rate*r(start,end)),pan=r(-.81,.81)
    const decay=r(95,260),bend=r(.04,.18),f=r(380,3400)
    const size=Math.floor(rate*(tail?r(.005,.010):r(.004,.011)))
    const amp=gain*r()**3,loss=exp(-decay/rate)
    let angle=0,env=amp
    for(let i=0;i<size;i++){
       const u=i/size,j=(at+i)%L.length
       angle+=TAU*f/rate*(1.+bend*u)
       const v=sin(angle)*env*min(1,i*.083,(1-u)*6)
       L[j]+=v*(1-pan);R[j]+=v*(1+pan)
       env*=loss
    }
 }
}

// A second-order bandpass with noise excitation. No pitched oscillator
// sustains the pressure pulse or the sheet of water behind the shoe.
function splashBand(buf,r,start,duration,from,to,q,level){
 const L=buf.getChannelData(0),R=buf.getChannelData(1),rate=buf.sampleRate
 const pan=r(-.46,.46),first=Math.floor(start*rate)
 let x1=0,x2=0,y1=0,y2=0
 for(let i=0;i<duration*rate;i++){
    const u=i/(duration*rate),a=TAU*(to+(from-to)*(1-u)**2)/rate
    const alpha=sin(a)/(2*q),x=r(-1,1)
    const y=(alpha*(x-x2)+2*cos(a)*y1-(1-alpha)*y2)/(1+alpha)
    x2=x1;x1=x;y2=y1;y1=y
    const sample=y*level*min(1,i*.04)*(1-u)**2
    L[first+i]+=sample*(1-pan);R[first+i]+=sample*(1+pan)
 }
}
function waterStep(ctx,r){
 const b=clip(ctx,.40,2)
 splashBand(b,r,0,.045,260,150,1.8,2.4)
 bubbles(b,r,Math.floor(r(90,141)),.010,.115,.138)
 for(let i=0;i<17;i++)splashBand(b,r,r(.007,.154),r(.012,.047),r(3200,5200),r(1800,3600),1.45,.21)
 splashBand(b,r,.083,.31,1220,471,.91,.155)
 bubbles(b,r,Math.floor(r(4,7)),.13,.34,.037,true)
 return b
}
function waterPlunge(ctx,r){
 const b=clip(ctx,.62,2)
 splashBand(b,r,0,.097,232,107,1.8,2.73)
 splashBand(b,r,.032,.24,590,215,1.2,1.04)
 bubbles(b,r,220,.01,.247,.153)
 for(let i=0;i<29;i++)splashBand(b,r,r(.012,.25),r(.021,.085),r(3400,5200),r(1800,3200),1.31,.241)
 splashBand(b,r,.17,.445,1480,339,.81,.43)
 bubbles(b,r,28,.24,.566,.037,true)
 return b
}
function wading(ctx,seed){
 const b=stream(ctx,3.82,1,seed),r=rng(seed+131)
 for(let i=0;i<2;i++){
    const a=b.getChannelData(i)
    for(let k=0;k<a.length;k++)a[k]*=.41
 }
 bubbles(b,r,2700,0,b.duration,.169)
 return b
}
function foot(ctx,surface,variant,boy){
 const r=rng(11371+variant*17267+Number(boy)*81+surface.length*3493)
 if(surface==='water')return waterStep(ctx,r)
 if(surface==='plunge')return waterPlunge(ctx,r)
 const grass=surface==='turf',iron=surface==='brass',quay=surface==='quay'
 const rate=ctx.sampleRate,S=clip(ctx,.318),s=S.getChannelData(0)
 const f0=(boy?86:118)*r(.82,1.178),sole=r(.63,1.115)
 const heelDecay=r(37,57)*(boy?.921:1.21),scuff=r(.71,1.24)
 const toeWeight=r(.448,1.159),drag=r(.045,.093)
 const rough=r(69,156),shift=r(0,TAU),tread=r(.45,.88)
 const step=r(.03,.059),tone=r(.914,1.133)
 let a=0,b=0,c=0,d=0,phase=0
 for(let i=0;i<s.length;i++){
    const t=i/rate,hit=max(0,t-step)
    // A low heel impulse and a smaller, wider forefoot. Pitch drops
    // during compression. The edge noise dies faster than the body.
    const x=2*r()-1
    a+=.367*(x-a)
    b+=.19*(a-b)
    c+=.053*(b-c)
    d+=.021*(c-d)
    phase+=TAU*f0*(.861+.887*exp(-84*t))/rate
    const thump=(1.-exp(-722*t))*exp(-t*heelDecay)
    const toe=(1.-exp(-396*hit))*exp(-hit*(37+5*scuff))*toeWeight
    const rub=max(0,t-drag)
    const cloth=(1.-exp(-57*rub))*exp(-24*rub)
    const hf=.54*(x-a)+1.42*(a-b)
    const deep=.513*sin(phase)+.168*sin(phase*1.664)+2.11*(c-d)
    // A soft drag on release, with different grit under each step.
    const grit=(.188*(b-d)+.117*(a-b)+.035*(x-b))*
       (.665+.291*cos(rub*rough)+.16*sin(rub*316+shift))*scuff
    let q=(.266*deep+.424*(b-c)+hf*.127)*thump
    q+=(.441*(c-d)+.19*(a-b)+.048*hf)*toe
    q+=grit*cloth
    if(grass){
       const scatter=.48+.26*sin(233*t)+.16*cos(613*t)
       q=.398*q+scatter*(.312*(b-c)+.149*hf+.09*(x-b))*(.454*thump+.53*toe+2.38*cloth)
    }else{
       const click=(1.-exp(-1620*t))*exp(-(boy?170:246)*t)
       q+=sole*click*(.068*hf+.048*sin(phase*5.678)+.022*sin(phase*9.84))
       q+=(.283*(b-d)+.031*sin(phase*2.03))*thump
       q+=grit*(tread*toe+.394*cloth)
    }
    if(surface==='board'){
       const note=TAU*t*tone
       const wood=.163*sin(163*note)+.083*sin(322*note)+.057*sin(508*note)+.022*sin(1167*note)
       q=.703*q+wood*(1.-exp(-546*t))*exp(-21.78*t)+.063*hf*toe
    }
    if(quay||iron){
       const f=iron?719:263
       const v=TAU*f*t*tone
       q+=(.031*sin(v)+.018*sin(2.391*v)+.012*sin(4.513*v))*(1.-exp(-810*t))*exp(-(iron?21:27)*t)
    }
    // A little leather and brass on the falling side of the bag.
    if(boy){
       const snap=max(0,t-.113)
       q+=(1.-exp(-1918*snap))*exp(-79*snap)*(.012*sin(14017*snap*tone)+.021*hf)
    }
    s[i]=.77*tanh(q*1.56)*limit((.317-t)*128)
 }
 return S
}
function stream(ctx,time,kind,seed){
 const b=clip(ctx,time,2),r=rng(seed)
 for(let j=0;j<2;j++){
    const ch=b.getChannelData(j),lim=ch.length+5731
    let x=0,y=0,z=0,d=0
    for(let k=-2753;k<lim;k++){
       const v=2*r()-1
       x+=.254*(v-x);y+=.087*(x-y);z+=.019*(y-z);d+=.0064*(z-d)
       if(k<0)continue
       const i=k%ch.length
       const a=kind===0?(z-d)*3.83+.173*(x-y):kind===1?(y-z)*1.324+.83*(x-y)+.078*v:(x-y)*.719+.234*(v-x)
       const fade=k>=ch.length?cos(i/5731*1.570796):k<5731?sin(k/5731*1.570796):1
       ch[i]+=a*fade
    }
 }
 return b
}

// Short doublets from the trees. A glissando and a breathy partial give
// each call a different contour. The approach to a fountain favours water.
function song(ctx,rand,single=false){
 const length=single?.14:.57,R=ctx.sampleRate,b=clip(ctx,length)
 const y=b.getChannelData(0),pitch=rand(2061,3268)
 let start=0
 for(let j=0;j<3;j++){
    const n=rand(.073,.132),up=rand(-.493,.519),bend=rand(.176,.44)
    const s=rand(.016,.033),base=pitch*rand(.79,1.17)
    let phase=rand(0,TAU)
    for(let i=0;i<n*R;i++){
       const t=i/(n*R)
       phase+=TAU*base/R*(.862+up*t+bend*sin(3.14159*t)+.047*sin(27.67*t))
       y[i+Math.floor(start*R)]+=s*sin(3.14159*t)**1.47*(sin(phase)+.141*sin(2*phase+.62*t)+.043*(rand()-.5))
    }
    if(single)break
    start+=n+rand(.034,.099)
    if(start>.438||j===1&&rand()>.34)break
 }
 return b
}

// A filtered air stroke, or two much shorter brushes against the turf.
// Generate a tiny buffer only the first time the sound is actually heard.
function rustle(ctx,wings){
 const buf=clip(ctx,wings?.087:.061),samples=buf.getChannelData(0)
 const rand=rng(wings?3847:9764)
 let lo=0,hi=0
 for(let i=0;i<samples.length;i++){
    const t=i/samples.length,noise=2*rand()-1
    lo+=.082*(noise-lo)
    hi+=(wings?.31:.55)*(noise-hi)
    const envelope=wings?sin(Math.PI*t)**2:exp(-264*(t-.143)**2)+.71*exp(-164*(t-.54)**2)
    samples[i]=.133*(hi-lo)*envelope
 }
 return buf
}

// Tiny cues at the moment an object takes weight. The pendant rings in
// two slightly detuned modes. The satchel has a soft rasp, then the clasp.
function hardware(ctx,isBag,seed){
 const rate=ctx.sampleRate,b=clip(ctx,isBag?1.15:2.31),data=b.getChannelData(0)
 const noise=rng(seed)
 let a=0,c=0,d=0
 const hit=(t,d,k)=>(1.-exp(-k*t))*exp(-d*t)
 for(let i=0;i<data.length;i++){
    const t=i/rate,x=2*noise()-1
    a+=.312*(x-a);c+=.106*(a-c);d+=.038*(c-d)
    const start=max(0,t-.132)
    if(isBag){
       const cinch=(1.-exp(-17*t))*exp(-5.317*t)*(.76+.19*sin(147.5*t)+.14*sin(381*t))
       const buckle=max(0,t-.318),after=max(0,t-.414),slide=max(0,t-.813)
       const ring=(u)=>.089*sin(TAU*u*1625.2)+.042*sin(TAU*u*3117.4)+.054*(x-a)
       data[i]=(.743*(c-d)+.246*(a-c)+.024*sin(TAU*t*(136.+41.*sin(t*6.32))))*cinch+
          ring(buckle)*hit(buckle,62,1518)+.67*ring(after)*hit(after,73,2123)+
          (1.124*(c-d)+.141*(a-c))*hit(slide,17.,43.)
    }else{
       const tone=(hz,u)=>sin(TAU*hz*u)
       const jewel=(.083*tone(1043.33,t)+.057*tone(1046.76,t)+.031*tone(2651.8,t))*hit(t,3.19,137)
       const taper=.059*tone(1568.19,start)*hit(start,3.94,64)+.023*tone(3470.21,start)*hit(start,10,98)
       const sound=(.076*tone(522.7,t)+.047*tone(784.6,t))*hit(t,2.57,7.61)
       data[i]=jewel+taper+sound+.04*(a-c)*hit(t,10.,178.)
    }
    data[i]*=limit((data.length-i)/(.091*rate))
 }
 return b
}
// Use a quiet pair of slowly beating modes and quicker-decaying upper
// partials. The distance delay is included in listen() above, so sound
// cannot precede the blow even when heard from the western stairs.
function toll(ctx){

 const out=clip(ctx,5.183),data=out.getChannelData(0),hz=ctx.sampleRate
 const modes=[[183.18,.072,.93],[366.44,.193,1.132],[365.84,.131,1.085],
   [436.25,.089,1.771],[552.13,.061,2.18],[741.76,.046,3.003],
   [1053.717,.043,4.014],[1503.14,.032,7.67],[2748.94,.036,23.1]]
 for(const [freq,amount,decay] of modes){
    const stop=min(6./decay*hz,data.length)
    for(let i=0;i<stop;i++){
       const t=i/hz
       data[i]+=sin(TAU*freq*t)*amount*exp(-decay*t)
    }
 }
 for(let i=0;i<data.length;i++)data[i]*=limit(i/(.007*hz))*limit((data.length-i)/(.276*hz))
 return out
}
// A massive sole has a soft pad and a metal toe. The toe and the empty
// shin casing ring just after the initial, low blow on the flagstone.
function escapement(ctx,glass){
 const rate=ctx.sampleRate,buf=clip(ctx,glass?2.19:.28),m=buf.getChannelData(0)
 const R=rng(418971),f=glass?733.327:2478.26
 let old=0
 for(let i=0;i<m.length;i++){
   const t=i/rate,p=TAU*t*f,h=max(0,t-.017)
   const raw=R(-1,1),snap=(raw-old)*exp(-487*t)+.183*raw*exp(-328*h)*(t>=.017)
   old=raw
   const ring=glass?.337*sin(p)*exp(-2.488*t)+.256*sin(1.0023*p+.04)*exp(-3.871*t)+
      .163*sin(2.7937*p)*exp(-5.12*t)+.081*sin(5.426*p)*exp(-11.2*t):
      .246*sin(p)*exp(-141*t)+.286*sin(p*.739)*exp(-241*h)*(t>=.017)+.329*sin(p*.453)*exp(-56.9*t)
   m[i]=(snap*.31+ring)*(1-exp(-3200*t))*limit((m.length-i)/(.026*rate))
 }
 return buf
}
function ironBoot(ctx){
 const b=clip(ctx,.841),s=b.getChannelData(0),rate=ctx.sampleRate,random=rng(77136)
 let p=0,m=0,n=0
 for(let j=0;j<s.length;j++){
    const t=j/rate,a=t-.056
    p+=(random(-1,1)-p)*.218
    m+=(p-m)*.089
    n+=(m-n)*.039
    const low=sin(TAU*(61*t+.641*(1.-exp(-36*t))))
    const pad=(.407*low+.222*sin(TAU*87.66*t)+1.59*n+.71*m)*limit(t/.008)*exp(-11.44*t)
    const toe=a<0?0:limit(a/.004)*(.131*sin(TAU*131.47*a)+.088*sin(TAU*212.6*a)+.265*(p-n))*exp(-13.378*a)
    const caseRing=.082*sin(TAU*291.813*t)+.029*sin(TAU*614.471*t)+.015*sin(TAU*1221.983*t)
    s[j]=tanh(pad+toe+caseRing*limit(t/.015)*exp(-5.2*t))*limit((s.length-j)/(.075*rate))
 }
 return b
}
// A low, beating bearing and the individual rack clicks. The motor is
// created only for a real ride. Its pitch follows rope speed, while the
// teeth count distance. No tick can sound while the platform is stopped.
function bearing(ctx){
 const buffer=clip(ctx,2.5),out=buffer.getChannelData(0),rand=rng(997338)
 let a=0,b=0
 for(let j=0;j<out.length;j++){
    const f=TAU*j/out.length
    a+=.068*(2*rand()-1-a);b+=.013*(a-b)
    const key=sin(6*f+.74*sin(3*f))
    out[j]=.139*sin(127*f+.28*key)+.094*sin(253*f+.47*key)+.037*cos(637*f)+
       .047*sin(903*f+key)+.039*sin(441*f)+(.151*(a-b)+.041*sin(191*f+.413*key))*(1.+.19*key)
 }
 return buffer
}
function brake(ctx,chain=false){
 const b=clip(ctx,chain?.189:.618),out=b.getChannelData(0),rand=rng(97116)
 let a=0,c=0
 for(let j=0;j<out.length;j++){
    const t=j/ctx.sampleRate
    const n=2*rand()-1;a+=.462*(n-a);c+=.13*(a-c)
    const tap=(u,hz)=>{
       if(u<0)return 0
       const k=TAU*hz*u
       return (1-exp(-1310*u))*((.38*sin(k)+.143*sin(3.17*k)+.078*sin(4.09*k))*exp(-24.*u)+
          .543*(a-c)*exp(-58*u)+.14*sin(7.931*k)*exp(-38.*u))
    }
    out[j]=(chain?.261*tap(t,278)+.21*tap(t-.027,399):.69*tap(t,119)+.45*tap(t-.097,138)+
        .136*tap(t-.201,279)+.19*c*exp(-6.1*t))*limit((out.length-j)/(.024*ctx.sampleRate))
 }
 return b
}
export function acoustics(ctx,seed=453216){
 const random=rng(seed),main=ctx.createGain()
 const veil=ctx.createBiquadFilter()
 veil.type='lowpass';veil.frequency.value=Math.min(20700,ctx.sampleRate*.47);veil.Q.value=.18
 main.gain.value=0;main.connect(veil);veil.connect(ctx.destination)
 const beds=ctx.createGain()
 beds.connect(main)
 const split=ctx.createGain(),damp=ctx.createBiquadFilter(),echoes=ctx.createGain()
 split.connect(main)
 damp.type='lowpass';damp.frequency.value=2160
 damp.connect(echoes);echoes.gain.value=0;echoes.connect(main)
 for(const [time,wet,pan] of [[.039,.48,-.39],[.074,.26,.61],[.135,.14,-.28],[.198,.071,.416]]){
    const d=ctx.createDelay(.4),g=ctx.createGain(),p=ctx.createStereoPanner()
    d.delayTime.value=time;g.gain.value=wet;p.pan.value=pan
    split.connect(d);d.connect(g);g.connect(p);p.connect(damp)
 }
 const clips=new Map()
 const one=(sound,t,level,pan,rate=1,slide=false)=>{
    const s=ctx.createBufferSource(),v=ctx.createGain(),p=ctx.createStereoPanner()
    s.buffer=sound;s.playbackRate.value=rate
    if(slide){
       s.playbackRate.setValueAtTime(rate*.981,t)
       s.playbackRate.exponentialRampToValueAtTime(rate,t+.13)
    }
    v.gain.value=level;p.pan.value=pan
    s.connect(v);v.connect(p);p.connect(split)
    s.onended=()=>{s.disconnect();v.disconnect();p.disconnect()}
    s.start(t)
 }
 function layer(kind,time,hz){
    const s=ctx.createBufferSource(),v=ctx.createGain(),f=ctx.createBiquadFilter(),p=ctx.createStereoPanner()
    s.loop=true;s.buffer=kind===4?wading(ctx,seed+851):kind===3?bearing(ctx):stream(ctx,time,kind,seed+kind*12717111)
    f.type='lowpass';f.frequency.value=hz;f.Q.value=.192
    s.connect(f);f.connect(v);v.connect(p);p.connect(beds);v.gain.value=0;s.start()
    return {v:v.gain,pan:p.pan,frequency:f.frequency,rate:s.playbackRate}
 }
 const wind=layer(0,5.411,556),water=layer(1,4.128,3682),leaves=layer(2,6.137,6810),wade=layer(4,3.82,3100)
 let motor=null,cog=null,bar=0,throttle=-1
 let wasAtLip=null,lastBoot=null,gear=null,quietUntil=-1
 const wildlife=rng(seed+4731)
 let toe=null,down=null,calling=null
 const steps=rng(seed+8593),recent=[]
 let aloft=false,clutch=0,step=-1,next=-1,side=1,previous=-10,elapsed=-1,mute=true
 const curve=(node,x,t,b=.13)=>node.setTargetAtTime(x,t,b)
 let bedsQuiet=false
 function hush(on,quietBeds=false){
    // Offline tours pass an absolute fade time as the second argument.
    const t=typeof quietBeds==='number'?quietBeds:ctx.currentTime
    const quiet=quietBeds===true
    if(quiet!==bedsQuiet){
       bedsQuiet=quiet
       curve(beds.gain,quiet?0:1,t,quiet?.026:.113)
    }
    if(mute===on)return
    mute=on;wasAtLip=lastBoot=gear=toe=down=calling=null
    curve(main.gain,on?0:.71,t,on?.026:.113)
    step=-1
 }
 function mix(s,t=ctx.currentTime){
    if(!s||mute)return
    if(elapsed<0||t-elapsed>.033){
       const gust=(.5+.232*sin(.712*t)+.163*cos(1.968*t)-.105*sin(5.661*t))
       const quiet=t<quietUntil
       const deep=s.submerged||0
       curve(veil.frequency,Math.min(20700,ctx.sampleRate*.47)*Math.exp(-3.79*deep),t,.096)
       curve(wind.v,(.031+.083*s.wind)*(quiet?.49:1),t,quiet?.064:.289)
       curve(wind.pan,.303*sin(.377*t),t)
       curve(wind.frequency,338+245*gust+394*s.rush+366*(s.glide||0),t)
       curve(water.v,.146*s.wet+.009*s.rush+.003+.214*deep,t,.177)
       curve(water.pan,s.pan,t)
       curve(wade.v,(s.wade||0)*(.269+.108*s.rush),t,.073)
       curve(wade.frequency,2460+1610*s.rush,t,.118)
       curve(wade.rate,.86+.28*s.rush,t,.16)
       curve(water.frequency,2578+3417*s.wet+1132*gust,t)
       curve(leaves.v,s.trees?.017+.048*gust+.03*s.rush:.007+.014*gust,t)
       curve(leaves.pan,.416*cos(t*.883),t,.21)
       curve(echoes.gain,s.quay?.536:s.trees?.148:.336,t)
       elapsed=t
    }
    if(s.bell&&wasAtLip===false&&s.bell.hit){
       const {pan,d}=s.bell
       if(!clips.has('toll'))clips.set('toll',toll(ctx))
       one(clips.get('toll'),t+.002,.447*(1.-limit(d/9.536))/(1.+.216*d*d),pan)
    }
    wasAtLip=s.bell?.hit??null
    if(s.dial){
       const {index,d,pan}=s.dial
       if(gear!==null&&index>gear){
         const vol=(1.-limit(d/4.751))/(1+.83*d*d)
         if(!clips.has('escapement'))clips.set('escapement',escapement(ctx,false))
         one(clips.get('escapement'),t+.002,.129*vol,pan,index%2?.842:1.09)
         if(index%8===0){
           if(!clips.has('crystal'))clips.set('crystal',escapement(ctx,true))
           const pitch=[1,1.1225,1.4983,1.3348,1.,.8409][(index/8)%6]
           one(clips.get('crystal'),t+.021,.218*vol,pan,pitch)
         }
       }
       gear=index
    }else gear=null
    if(s.ferry){
       const {gate,height,velocity}=s.ferry
       const spin=abs(velocity)/.882
       if(!motor){
          motor=layer(3,2.5,1415)
          clips.set('latch',brake(ctx))
          clips.set('tooth',brake(ctx,true))
       }
       if((gate>.96&&bar<=.96)||(gate<.057&&bar>=.057)){
          one(clips.get('latch'),t+.003,.414,-.174,gate<.1?1.087:.961)
       }
       const frame=Math.floor((height-1.266)*3.956)
       if(cog!=null&&frame!==cog&&spin>.061){
          one(clips.get('tooth'),t+.002,.121+.113*spin,frame%2?.544:-.627,.61+spin*.461)
       }
       if(t-throttle>.029){
          curve(motor.rate,.43+.61*spin,t,.084)
          curve(motor.v,.154*spin+.024*gate,t,.136)
          curve(motor.frequency,621+1318.*spin,t)
          throttle=t
       }
       cog=frame;bar=gate
    }else if(cog!=null){
       if(bar>=.057)one(clips.get('latch'),t+.001,.413,.133,1.06)
       curve(motor.v,0,t,.082)
       cog=null;bar=0
    }
    if(s.paws&&toe!=null&&s.paws.step===toe+1){
       if(!clips.has('paws'))clips.set('paws',rustle(ctx,false))
       one(clips.get('paws'),t+.003,.39*s.paws.gain,s.paws.pan,wildlife(.94,1.16))
    }
    toe=s.paws?.step
    if(s.finch){
       const {gain,pan}=s.finch
       if(down===false&&s.finch.down){
          if(!clips.has('wing'))clips.set('wing',rustle(ctx,true))
          one(clips.get('wing'),t+.002,.71*gain,pan,wildlife(.92,1.08))
       }
       if(calling===false&&s.finch.call&&!s.quiet){
          one(song(ctx,wildlife,true),t+.002,1.36*gain,pan)
          next=max(next,t+2.8)
       }
    }
    down=s.finch?.down
    calling=s.finch?.call
    if(s.keeper){
       const {steps,d,pan}=s.keeper
       if(lastBoot!=null&&steps!==lastBoot&&steps>0){
          if(!clips.has('ironBoot'))clips.set('ironBoot',ironBoot(ctx))
          const level=.76*(1.-limit(d/3.15))/(1.+.931*d*d)
          one(clips.get('ironBoot'),t+.005+d/34.3,level,pan,steps%2?.926:.971)
       }
       lastBoot=steps
    }else lastBoot=null
    if(s.glide>.323&&!aloft){
       aloft=true
       if(!clips.has('pendant'))clips.set('pendant',hardware(ctx,false,seed+17))
       const ring=clips.get('pendant')
       one(ring,t+.004,.294,0,.821)
       one(ring,t+.146,.184,.138,1.231)
       one(ring,t+.354,.117,-.191,1.641)
    }else if(!s.glide)aloft=false
    const cue=s.boy?1.234:1.028
    if(s.keepsake>=cue&&clutch<cue&&s.keepsake<cue+.217){
       const key=s.boy?'clasp':'pendant'
       if(!clips.has(key))clips.set(key,hardware(ctx,s.boy,seed+17))
       one(clips.get(key),t+.004,s.boy?.503:.312,s.boy?-.166:0)
    }
    clutch=s.keepsake||0
    if(step!==s.touch){
       const a=s.event
       if(step>=0&&a&&t-previous>.076){
          const water=a.kind==='water',plunge=water&&a.landing>.3
          const kind=plunge?'plunge':a.kind
          let n=Math.floor(steps(0,10))
          while(recent.includes(n))n=(n+3)%10
          recent.push(n)
          if(recent.length>4)recent.shift()
          const name=kind+'_'+Number(s.boy)+'_'+n
          if(!clips.has(name))clips.set(name,foot(ctx,kind,n,s.boy))
          const strength=water?.418:kind==='turf'?.336:kind==='board'?.261:kind==='quay'?.247:.279
          const cadence=limit((.31-t+previous)*7)
          const level=strength*(.47+.53*limit(a.speed/1.23))*steps(.772,1.102)*
             (a.gather?.453:1)*(a.landing?1+.517*a.landing:1-.167*cadence)*
             ((a.side>0)===!!s.boy?.963:1.054)
          const pan=-a.side*.132*cos(s.turn)
          const pitch=steps(.913,1.068)*(water?1+.09*s.rush:a.landing?.857:1-.059*s.rush)
          one(clips.get(name),t+.004,level*(plunge?1.13:1),pan,pitch)
          previous=t
       }
       step=s.touch
    }
    if(next<0)next=t+random(1.837,4.783)
    if(t>next&&!s.quiet&&s.trees&&s.wet<.762&&!s.submerged&&!s.finch){
       side=-side
       one(song(ctx,random),t+.018,.519,side*random(.347,.816))
       next=t+random(5.31,13.61)
    }
 }
 function cue(kind,t=ctx.currentTime){
    if(kind==='resonate')quietUntil=t+.96
    if(kind==='bell'){
       if(!clips.has('toll'))clips.set('toll',toll(ctx))
       one(clips.get('toll'),t,.56,0)
       return
    }
    if(!clips.has('crystal'))clips.set('crystal',escapement(ctx,true))
    if(kind==='glide'){
       // The cabin exit replaces the ordinary airborne pendant strike.
       aloft=true
       ;[.75,1.125,1.5].forEach((pitch,i)=>one(clips.get('crystal'),t+.112*i,.16-.026*i,(i-1)*.13,pitch,true))
       return
    }
    if(kind==='milestone'){
       ;[.667,1,1.26,1.5,2].forEach((pitch,i)=>one(clips.get('crystal'),t+.118*i,.202-.016*i,(i-2)*.1,pitch))
       return
    }
    const notes=kind==='resonate'?[1,1.26,1.5,2]:kind==='rescue'?[.84,1.26,1.68]:[1.5,2]
    notes.forEach((pitch,i)=>one(clips.get('crystal'),t+.104*i,.25-i*.022,(i-1)*.114,pitch))
 }
 return {mix,hush,cue}
}

// Opt-in only. No audio context or oscillators exist while browsing.
// Stop output as soon as the user pauses, opens the map or leaves the tab.
export function listening(){
 let room=null,sound=null,enabled=false,paused=true,timer,version=0
 function pause(next,quietBeds=false){
    if(!sound)return
    sound.hush(next,quietBeds)
    if(next===paused)return
    clearTimeout(timer)
    paused=next
    if(next)timer=setTimeout(()=>{if(paused&&room?.state==='running')room.suspend().catch(()=>{})},216)
    else room.resume().catch(()=>{})
 }
 function close(){
    version++
    clearTimeout(timer)
    const old=room
    sound?.hush(true)
    room=sound=null;enabled=false;paused=true
    if(old)setTimeout(()=>old.close().catch(()=>{}),144)
 }
 async function toggle(){
    if(enabled||room){close();return false}
    const key=++version
    const C=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!C)return false
    try{
       room=new C({latencyHint:'interactive'})
       await room.resume()
       if(key!==version)return false
       sound=acoustics(room);enabled=true
       return true
    }catch(e){if(key===version)close();throw e}
 }
 return {toggle,close,pause,cue(kind){if(!paused)sound?.cue(kind)},get active(){return enabled},advance(view,climate){
    if(!enabled||paused||!view.hero)return
    const guide=view.hero.nav?.room==='grove'?view.rooms.get('grove').guide:null
    const s=listen(view.hero,view.facing,guide)
    if(climate?.night>.45||climate?.rain>.43)s.quiet=true
    sound.mix(s)
 }}
}
