// Sound follows the listener. The device can be prepared in silence.
// No sound source or output is connected until a trusted gesture.
import {gust} from './gust.js'
import {splashes} from './streams.js'
const {sin,cos,abs,min,max,hypot,sqrt,floor,PI}=Math
const limit=(v,a=0,b=1)=>max(a,min(b,v))
const fade=(d,r)=>1/(1+(d/r)**2)
const tau=PI*2
function stream(seed){
  let a=seed
  return (x=0,y=1)=>x+(y-x)*((a=Math.imul(1664525,a)+1013904223)>>>0)/4294967296
}
function room(ctx,out,splashes){
 const rng=stream(71041)
 const add=(output,v=1)=>{let n=ctx.createGain();n.gain.value=v;if(output)n.connect(output);return n}
 const move=(p,value,t=.056,a=ctx.currentTime)=>p.setTargetAtTime(value,a,t)
 const filter=(type,freq,q=.711)=>{
    const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=freq;n.Q.value=q;return n
 }
 const pan=(n,p)=>{let r=ctx.createStereoPanner();r.pan.value=limit(p,-1,1);r.connect(n);return r}
 const bus=add(out,.91)
 const field=filter('highpass',47,.742);field.connect(bus)
 const echo=ctx.createConvolver()
 const impulse=ctx.createBuffer(2,floor(ctx.sampleRate*1.218),ctx.sampleRate)
 for(let h=0;h<2;h++){
    let a=impulse.getChannelData(h),v=0
    for(let i=0;i<a.length;i++){
       const t=i/impulse.sampleRate
       v+=.403*(rng(-1,1)-v)
       if(t>.031)a[i]=v*Math.exp(-(t-.031)*6.46)
    }
 }
 echo.buffer=impulse;echo.connect(add(field,.221))
 const near=add(field)
 near.connect(echo)
 const bed=ctx.createBuffer(1,238337,ctx.sampleRate)
 const hiss=bed.getChannelData(0)
 for(let i=0;i<hiss.length;i++)hiss[i]=rng(-1,1)
 function liquid(index){
    const waves=splashes[index],clip=ctx.createBuffer(1,waves.length,22050)
    let channel=clip.getChannelData(0)
    for(let i=0;i<waves.length;i++)channel[i]=waves[i]
    return clip
 }
 function make(p,type,hz,width,rate,sample=bed){
    let image=pan(field,p),level=add(image,0),timbre=filter(type,hz,width),n=ctx.createBufferSource()
    n.buffer=sample;n.loop=true;n.playbackRate.value=rate
    n.connect(timbre).connect(level);n.start(0,rng(.035,3.7))
    return {level:level.gain,pan:image.pan,tone:timbre.frequency}
 }
 function tone(freq,kind,p){
    let n=ctx.createOscillator();n.type=kind;n.frequency.value=freq
    let w=add(pan(field,p),.000001)
    n.connect(w);n.start()
    return {level:w.gain,hz:n.frequency}
 }
 // Slightly different rates keep the open sky wide and uncorrelated.
 let highL=make(-.697,'bandpass',689,.84,.862),highR=make(.737,'bandpass',712,.89,1.052)
 let lowL=make(-.63,'lowpass',228,.537,.675),lowR=make(.566,'lowpass',233,.529,.83)
 let leafL=make(-.776,'bandpass',3245,.594,.827),leafR=make(.654,'bandpass',2705,.58,.989)
 let brook=make(.2,'bandpass',1391,.728,1.071),pool=make(-.2,'bandpass',3227,.881,.946)
 let glissL=make(-.23,'lowpass',2913,.659,.931,liquid(0))
 let glissR=make(.26,'lowpass',3138,.659,.849,liquid(1))
 let foam=make(.34,'bandpass',764,.67,.79),rumble=make(-.081,'lowpass',354,.686,.947)
 let wash=make(0,'lowpass',730,.872,.722),sweep=make(.1,'bandpass',1173,1.1,1.172)
 let piston=tone(67.3,'sine',-.113),hum=tone(134.6,'triangle',.086),reed=tone(201.6,'sine',-.21)
 function puff(time,panAt,volume,hz,width,attack,decay,type='bandpass',rate=1,out=near){
    if(volume<.00003)return
    let n=ctx.createBufferSource(),gain=ctx.createGain(),shape=filter(type,hz,width)
    n.buffer=bed;n.playbackRate.value=rate
    let env=gain.gain
    env.setValueAtTime(0,time);env.linearRampToValueAtTime(volume,time+attack)
    env.exponentialRampToValueAtTime(.000005,time+attack+decay)
    n.connect(shape).connect(gain).connect(pan(out,panAt))
    n.start(time,rng(.036,bed.duration-1.25));n.stop(time+attack+decay+.016)
 }
 function pitch(time,p,v,l,h,attack,decay,type='sine',out=near){
    if(v<.000016)return
    let n=ctx.createOscillator(),g=ctx.createGain()
    n.type=type
    n.frequency.setValueAtTime(l,time)
    n.frequency.exponentialRampToValueAtTime(h,time+attack+decay*.415)
    g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(v,time+attack)
    g.gain.exponentialRampToValueAtTime(.000005,time+attack+decay)
    n.connect(g).connect(pan(out,p));n.start(time);n.stop(time+attack+decay+.008)
 }
 function sparrow(time,p,level,phrase=0){
    let calls=[
     [[0,.107,2430,3890,3140],[.159,.119,3080,3615,2495],[.331,.163,2260,3290,2341]],
     [[0,.149,1755,2850,2680],[.212,.142,3080,3231,1988]],
     [[0,.094,2384,2481,2136],[.13,.091,2130,3591,2966],[.253,.101,2111,3552,2884],[.393,.135,2095,3381,2316]],
     [[0,.172,2011,2822,2581],[.242,.173,2484,3897,2713],[.451,.104,3442,3289,2181]]
    ][phrase%4]
    const scale=rng(.796,1.042),bend=rng(.86,1.236)
    for(let [delay,len,a,b,c] of calls){
       let start=time+delay*bend,end=start+len*bend
       let osc=ctx.createOscillator(),g=ctx.createGain(),speed=osc.frequency
       let peak=level*rng(.719,1.069)
       speed.setValueAtTime(a*scale,start)
       speed.exponentialRampToValueAtTime(b*scale,start+.45*len*bend)
       speed.exponentialRampToValueAtTime(c*scale,end)
       g.gain.setValueAtTime(.000001,start)
       g.gain.linearRampToValueAtTime(peak,start+.013)
       g.gain.exponentialRampToValueAtTime(peak*.53,end-.029)
       g.gain.linearRampToValueAtTime(.000001,end)
       osc.connect(g).connect(pan(near,p));osc.start(start);osc.stop(end+.003)
       puff(start,p,peak*.51,3175,.96,.014,.135)
    }
 }
 function gardener(time,p,strength){
    const d=strength,r=rng(.94,1.06)
    pitch(time,p,.083*d,111*r,51*r,.014,.359)
    puff(time,p,.84*d,165,.667,.006,.281,'lowpass',.734)
    puff(time+.019,p,.27*d,718*r,1.65,.005,.135)
    pitch(time+.026,p,.028*d,372*r,296*r,.003,.232)
    pitch(time+.029,p,.009*d,1063*r,1043*r,.003,.201)
    pitch(time+.121,p,.019*d,629,531,.029,.262)
    puff(time+.117,p,.09*d,1236*r,1.86,.018,.234)
 }
 function splash(time,p,level){
    let f=rng(548,1536)
    pitch(time,p,.017*level,f,f*rng(1.163,1.469),.002,.119)
    puff(time,p,.022*level,1653,.827,.004,.151)
 }
 function wings(time,p,d){
    puff(time,p,.102*d,975*rng(.896,1.1),.828,.021,.177)
    puff(time+.062,-.4*p,.076*d,1512,1.19,.012,.119)
 }


 // Two soles meet the metal tread, followed by the cockpit latch.
 // Use the physical contact clock. A faster takeoff must not leave
 // a delayed footstep playing over the first flap.
 const boardingCues=[[4.338,.93,187],[3.565,.68,218],[1.657,.43,472]]
 let tread=null
 const keep=[]
 let nextTime=0,call=.7,drip=.549,flap=-1,previousMode=null,last=null,distance=0,previousSpeed=0
 let rainL,rainR,tap=0
 function paint({dt,t,mode,cam,craft,keepers,basins,falls,boarding,submerged=0,climate,outside=1}){
    if(ctx.state!=='running')return
    const now=ctx.currentTime,p=cam.position
    let {x,y,z}=p
    if(previousMode!==mode){last=null;distance=0;previousSpeed=0;flap=-1}
    let length=last?p.distanceTo(last):0
    if(!last)last=p.clone()
    distance+=min(length,11.)
    previousMode=mode;last.copy(p)
    if(boarding&&tread&&boarding.boy===tread.boy){
       const range=p.distanceTo(craft.root.position)
       for(const [at,weight,hz] of boardingCues){
          if(tread.phase<=at||boarding.phase>at)continue
          const pan=boarding.boy?.132:-.232,k=weight*fade(max(0,range-6),7)
          puff(now+.002,pan,.182*k,487,.63,.004,.146,'lowpass')
          pitch(now+.005,pan,.031*k,hz,hz*.87,.003,.159)
          puff(now+.017,pan,.056*k,2473,1.27,.003,.077)
          pitch(now+.022,pan,.009*k,hz*4.73,hz*4.69,.002,.202)
       }
    }
    tread=boarding
    if(now<nextTime)return
    let interval=max(.011,now-nextTime+.028)
    let speed=min(78,distance/interval)
    distance=0;nextTime=now+.028
    speed=previousSpeed=.4*speed+.6*previousSpeed
    const flight=craft.status(), range=p.distanceTo(craft.root.position)
    let altitude=limit((y-33)/32.),radius=hypot(x,z),across=cam.matrixWorld.elements
    const stage=(a,b)=>limit((a*across[0]+b*across[2])/max(1.92,hypot(a,b)),-.92,.92)
    let garden=limit((61.-radius)/13.)*fade(abs(y-31.04),7.)*(1.-submerged)
    let breeze=limit(gust(x,z,t),0,1.31)
    let slip=limit(speed/32)
    let open=limit((radius-43)/86+altitude)
    const gusty=.62+.287*sin(t*.991+1.038*sin(t*.314))+.287*cos(t*.542+.271*cos(t*.47))
    const air=(.34+.41*open+.513*slip+.471*breeze)*(1.-.78*submerged)
    move(lowL.level,.081*air,.196);move(lowR.level,.078*air,.191)
    move(lowL.tone,152+123*gusty+165*slip,.114)
    move(lowR.tone,206+102*gusty+134*slip,.14)
    move(highL.level,.016*air+.009*slip,.203);move(highR.level,.013*air+.008*slip,.236)
    move(highL.tone,551+178*gusty+253*slip,.211)
    move(highR.tone,557+262*gusty+317*slip,.181)
    // The same ambience bus as wind and water. Under a canopy the
    // diffuse hiss loses its high frequencies and the close taps stop.
    const rain=(climate?.rain||0)*outside*(1-submerged)
    if(rain>.001&&!rainL){
       rainL=make(-.73,'bandpass',2905,.77,1.19)
       rainR=make(.71,'bandpass',3054,.81,.967)
    }
    if(rainL){
       const intensity=rain*(mode==='walk'?2.68:1)
       move(rainL.level,.061*intensity,.22);move(rainR.level,.057*intensity,.26)
       move(rainL.tone,561+2344*outside,.27);move(rainR.tone,592+2462*outside,.31)
       if(rain>.11&&outside>.5&&now>tap){
          puff(now+.002,rng(-.96,.96),rng(.016,.069)*intensity,rng(1309,4612),rng(.87,2.37),.003,rng(.032,.112))
          tap=now+rng(.04,.28)/(rain+.18)
       }
    }
    if(garden>.001){
       move(leafL.level,(.0015+.019*limit(gust(x-1.96,z-2.,t)))*garden,.086)
       move(leafR.level,(.0015+.018*limit(gust(x+1.41,z+2.6,t)))*garden,.078)
    }else{
       move(leafL.level,0,.21);move(leafR.level,0,.21)
    }
    // Locate each basin at its centre. A cascade occupies a vertical line,
    // so crossing the lip and descending past the spray remain continuous.
    let spring=0,panWell=0,waterfall=0,panFall=0
    if(radius<74.&&abs(y-31.)<22.){
       for(let b of basins){
          const a=b.x-x,c=b.z-z,r=b.r
          let power=fade(hypot(max(0,hypot(a,c)-r*.535),y-30.911),4.71)*(r>6?.282:1.)
          if(power>spring){spring=power;panWell=stage(a,c)}
       }
    }
    if(radius<168&&y<58){
       for(let [r,b,top,end,w] of falls){
          let a=r*sin(b)-x,c=r*cos(b)-z
          if(abs(a)>48||abs(c)>48)continue
          let d=hypot(a,c,limit(y,end,top)-y)
          let power=fade(max(0,d-w*.391),10.81)
          if(power>waterfall){waterfall=power;panFall=stage(a,c)}
       }
    }
    if(submerged>0){
       spring*=1.-submerged
       waterfall*=1.-submerged
       if(now>drip&&submerged>.618){
          const a=rng(-.761,.753),f=rng(124,351)
          pitch(now+.003,a,.023*submerged,f,f*1.42,.009,.119)
          if(rng()>.32)pitch(now+.081,a*.91,.014*submerged,1.24*f,1.65*f,.012,.101)
          drip=now+rng(1.46,3.72)
       }
    }
    move(brook.pan,.611*panWell,.061);move(pool.pan,.816*panWell,.067)
    move(brook.level,.053*spring*(.95+.11*sin(t*2.32)+.076*cos(t*4.61)),.121)
    move(pool.level,.018*spring*(.91+.144*cos(t*1.71)),.094)
    move(glissL.level,.081*spring+.013*waterfall,.147)
    move(glissR.level,.081*spring+.012*waterfall,.181)
    move(glissL.pan,.574*panWell-.273,.082);move(glissR.pan,.642*panWell+.229,.085)
    move(foam.pan,.717*panFall,.078);move(rumble.pan,.422*panFall,.116)
    move(foam.level,.068*waterfall*(1+.101*cos(.94*t)),.195)
    move(rumble.level,(.152*waterfall+.097*submerged)*(1+.096*cos(2.613*t)),.167)
    move(foam.tone,883+196.*gusty+34.*cos(t*3.58),.204)
    if(now>drip&&spring>.082){
       splash(now+.003,limit(panWell*.692+rng(-.246,.246),-.93,.93),sqrt(spring))
       drip=now+rng(.071,.299)
    }
    if(now>call&&garden>.103&&!(climate?.night>.45||climate?.rain>.43)){
       let a=rng(-.822,.832)
       sparrow(now+.003,a,rng(.0096,.0167)*garden,floor(rng(0,4)))
       if(rng()>.578)sparrow(now+rng(.688,1.432),-a*.87,rng(.004,.007)*garden,floor(rng(0,4)))
       call=now+rng(4.5,11.3)

    }
    const engine=flight&&!boarding?fade(max(0,range-10),16)*(.709+.291*limit(flight.speed/26))*(flight.seat?.742:1):0
    if(engine>.0002){
       const ratio=.77+.33*limit(flight.speed/32.)+.037*sin(flight.phase)
       move(piston.hz,71*ratio,.077);move(hum.hz,142.61*ratio,.052);move(reed.hz,212.84*ratio,.073)
       let beat=floor((flight.phase+.76)/PI)
       if(flap>-1&&flap!==beat){
          // Sync the membrane rustle to the upstroke and downstroke.
          wings(now+.004,(beat%2?1:-1)*.266,engine*(beat%2?.617:1))

       }
       flap=beat
    }
    move(piston.level,.019*engine,.148);move(hum.level,.0097*engine,.137);move(reed.level,.00271*engine,.161)
    move(wash.level,engine*.075,.12)
    move(sweep.level,engine*.032*(.72+.27*sin(2.*(flight?.phase||0))),.029)
    // The machines make a soft two-part clunk exactly as their feet lower.
    for(let k=0;k<keepers.family.length;k++){
       let {actor,companion}=keepers.family[k],q=actor.link.root.position
       let d=hypot(q.x-x,q.y+1.-y,q.z-z),p=stage(q.x-x,q.z-z)
       let state=keep[k]??={weights:[1,1],clock:-1}
       for(let j=0;j<2;j++){
          let f=actor.footprints[j]
          if(d<12&&state.weights[j]<.916&&f.w>=.916){
             gardener(now+.005,p,.846*fade(d,4.12))

          }
          state.weights[j]=f.w
       }
       if(companion){
          let n=companion.timing
          if(d<12.8&&state.clock>0){
             for(let at of [2.27,5.68])if(state.clock<at&&n>=at){
                for(let j=0;j<5;j++)wings(now+.002+j*.111,p,.685*fade(d,5.2))
             }
             if(state.clock<3.692&&n>=3.692){
                sparrow(now+.006,p,.029*fade(d,6.1),2);call=now+3.96

             }
          }
          state.clock=n
       }
    }

 }
 return {paint}
}

export async function soundtrack(bytes){
 const decoder=new OfflineAudioContext(2,1,32000)
 return decoder.decodeAudioData(bytes)
}

export function orchestra(track){
 const water=splashes()
 const control=document.getElementById('audio')
 let ctx,engine,mix,music,ambience,duck,playing=true
 function reflect(){
    control.setAttribute('aria-pressed',String(playing))
    control.setAttribute('aria-label',playing?'静音':'开启声音')
 }
 function start(){
    try{
       ctx=new AudioContext({latencyHint:'playback'})
       ctx.resume().catch(()=>{playing=false;reflect()})
       const limiter=ctx.createDynamicsCompressor()
       limiter.threshold.value=-5
       limiter.attack.value=.004
       limiter.ratio.value=12
       limiter.knee.value=3
       limiter.release.value=.193
       mix=ctx.createGain()
       mix.gain.value=0
       mix.connect(limiter).connect(ctx.destination)
       music=ctx.createGain()
       music.gain.value=.44
       music.connect(mix)
       const player=ctx.createBufferSource()
       player.buffer=track
       player.loop=true
       player.connect(music)
       player.start()
       mix.gain.setTargetAtTime(.81,ctx.currentTime,.038)
       duck=ctx.createGain();duck.connect(mix)
       ambience=ctx.createGain();ambience.connect(duck)
       engine=room(ctx,ambience,water)
    }catch(error){
       console.warn(error)
       playing=false
       reflect()
    }
 }
 function toggle(){
    if(!ctx)return
    playing=!playing
    if(playing)ctx.resume().catch(()=>{playing=false;reflect()})
    mix.gain.setTargetAtTime(playing?.81:0,ctx.currentTime,.05)
    reflect()
 }
 control.addEventListener('click',toggle)
 document.addEventListener('visibilitychange',()=>{
   if(!ctx || ctx.state==='closed')return
   if(document.hidden)ctx.suspend().catch(()=>{})
   else if(playing)ctx.resume().catch(()=>{playing=false;reflect()})
 })
 document.addEventListener('voyage-end',()=>ctx?.close(),{once:true})
 return {start,toggle,get playing(){return playing},
    setMusic(on){music?.gain.setTargetAtTime(on?.44:0,ctx.currentTime,.06)},
    setAmbience(on){ambience?.gain.setTargetAtTime(on?1:0,ctx.currentTime,.06)},
    setAmbienceScale(v){duck?.gain.setTargetAtTime(Math.max(0,Math.min(1,v)),ctx.currentTime,.18)},
    tick(data){if(playing)engine?.paint(data)}}
}
