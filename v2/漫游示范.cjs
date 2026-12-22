// 角色漫游的实机动作检查。所有移动均走网页的固定步长、地表、避障和跟随镜头。
// 可单独重跑一段。小图检查只抽取绘制帧，输入、动作和声音仍然以 60 Hz 计时。
const {chrome,pageURL}=require('./出图.cjs')
const {out}=require('./构建.cjs')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {spawn,spawnSync}=require('node:child_process'),{once}=require('node:events')
const fps=60,rate=48000
// input  [begin, end, run, stick angle offset]
// drag   [begin, end, horizontal degrees, vertical degrees, final lens ratio, compensate stick]
// jump   [press, release] in seconds. Hold length and current stride drive the leap.
// gesture [time] is the same T action as in the viewer.
const cuts=[
 {i:15,boy:false,sec:15,sun:137,clock:1,
  jump:[[3.28,3.34],[9.62,10.01]],move:[[.46,8.43],[8.43,11.37,1],[11.37,13.52]],
  drag:[[.19,1.42,0,-2.3,.838,1],[2.85,6.82,-184,-2.1,.874,1],[8.04,12.88,-166,4.1,1.133,1]]},
 {i:38,boy:true,sec:17,sun:-43,clock:5,
  jump:[[8.28,8.66],[15.13,15.22]],move:[[.31,7.34],[7.34,10.37,1],[10.37,11.31],[11.92,14.04,0,180],[14.04,16.28,1,180]],
  drag:[[.08,1.26,0,-3.6,.886,1],[2.96,6.41,179,1.8,.923,1],[8.72,11.47,34,-1,1.183,1],[13.26,16.56,69,1.6,1.04,1]]},
 {i:41,boy:true,sec:8,sun:-39,clock:4,move:[[.2,2.47],[2.47,5.97,1],[5.97,7.67]],
  drag:[[0,4.98,-63,8,1.34,1],[5,7.83,12,-6,1.02,1]]},
 {i:39,boy:false,sec:17,sun:53,clock:3,resonate:12.09,
  move:[[.41,1.41],[1.41,9.81,1],[9.81,11.4]],
  drag:[[.1,2.51,0,-2,1.19],[11.79,16.71,106,2,.91]]},
 {i:33,boy:false,sec:9,sun:33,clock:16,move:[[.25,4.59]],
  drag:[[1.42,8.19,-52,9,.83,1]]},
 {i:34,boy:true,sec:10,sun:-3,clock:0,move:[[.28,1.36,1],[1.36,2.3]],
  drag:[[.2,2.18,-12,-11,1.24,1],[2.22,9.34,-47,3.5,1.44,1]]},
 {i:23,boy:false,sec:11,sun:56,clock:2,gesture:[.36,8.27],
  drag:[[5.32,10.61,39,-2.7,.91]]},
 {i:49,start:[32.70515,34.10461,223.8,12.63073],boy:false,sec:19,sun:0,clock:3,sink:15.25,
  jump:[[.605,1.108]],move:[[.32,1.85,1],[16.06,18.54]],
  drag:[[1.91,6.02,127,-17,.83],[6.02,9.76,93,5,.91],[9.76,14.69,140,18,1.24],[14.73,18.82,0,-7,1.01]]},
 {i:46,boy:true,sec:32,sun:-33,clock:16,move:[[.4,7.31,1],[7.31,8.61],[28.18,29.57],[29.57,31.63,1]],gesture:[9.13],
  drag:[[0,3.3,0,-8.12,1.38],[5.13,8.32,0,4.2,.99],[9.67,16.64,72,3,1.1],[17.15,24.5,98,-5,1.01],[24.91,28.13,10,-4,.94]]},
 {i:9,flight:true,sec:12,sun:42,clock:9}
]
async function init({cut,fps,rate,width}){
 const {i,boy,sec,clock,move=[],jump=[],drag=[],gesture=[],dusk=false,sun}=cut
 const {scene}=study,{travel:R}=scene
 const dt=1/fps,canvas=scene.gl.domElement
 const audio=new OfflineAudioContext(2,sec*rate,rate),sound=study.acoustics(audio)
 const rad=Math.PI/180
 const F=cut.flight?study.navigation():null
 const w=F?null:await R.enter(boy,i,clock,cut.start)
 const beats=[]
 if(F){await scene.outfit();F.take(false)}
 sound.hush(false,0)
 const ease=u=>(u=Math.max(0,Math.min(u,1)),u*u*(3-2*u))
 const state={minCam:1,maxCam:0,foot:0,peak:0,ev:[],marks:[],minSpeed:100}
 let scale=1,turn=0,pitch=0,glance=0
 const short=v=>+v.toFixed(3)
 const event=s=>{if(!state.ev.includes(s))state.ev.push(s)}
 const scaleKeys=drag.map((e,j)=>j?drag[j-1][4]:1)
 // The last pass uses G, W, boost and mouse deltas in the same flight
 // controller as the viewer. There is no separate camera path or pose track.
 const fly=async j=>{
    const t=j*dt,key=(code,on)=>on?F.key({code}):F.up({code})
    if(j===57)key('KeyW',true)
    if(j===127)key('ShiftLeft',true)
    if(j===439)key('ShiftLeft',false)
    if(j===557)key('KeyW',false)
    const dx=-173*ease((t-1.31)/1.96)-209*ease((t-3.65)/2.59)-156*ease((t-6.68)/2)
    const dy=49*ease((t-1.62)/1.06)-79*ease((t-3.)/2.61)+54*ease((t-6.13)/1.87)
    if(j<547){
       if(dx!==turn||dy!==pitch)F.turn(dx-turn,dy-pitch)
       turn=dx;pitch=dy
    }else{
       const arc=ease((t-9.12)/2.42)
       F.turn((arc-glance)*-291,(arc-glance)*72,true)
       glance=arc
    }
    const d=1+.317*ease((t-2.23)/2.13)-.412*ease((t-8.19)/2.91)
    if(d!==scale)F.wheel(d/scale)
    scale=d
    F.advance(dt)
    const v=F.frame(study.views[i],width,width*9/16)
    const a=F.status(),craft=F.plane
    if(a.contact||a.gap<.001)throw Error('Obstacle on approach at '+t)
    state.minCam=Math.min(state.minCam,v.distance)
    state.maxCam=Math.max(state.maxCam,v.distance)
    if(j%fps===fps-1)state.marks.push([...a.pos,a.speed,a.bearing,a.gap].map(short))
    const k=craft.power
    sound.mix({wind:.548+.917*k,wet:0,trees:false,rush:k,pan:0,touch:0},t)
    beats.push([craft.phase,k,craft.bank])
    return {...v,live:true,sun,time:t+clock}
 }
 const walk=async j=>{
    const t=j*dt
    for(let k of gesture)if(j===Math.round(k*fps)){
       if(!await R.ride())throw Error('T action unavailable at '+t+'s for '+i)
    }
    let yaw=0,el=0,dist=1,shift=0
    for(let k=0;k<drag.length;k++){
       const [a,b,x,y,d,s]=drag[k],u=ease((t-a)/(b-a))
       yaw+=rad*x*u;el+=rad*y*u
       dist+=(d-scaleKeys[k])*u
       if(s)shift+=rad*x*u
    }
    if(yaw!==turn||el!==pitch)R.orbit(yaw-turn,el-pitch)
    if(scale!==dist)R.lens(dist/scale)
    turn=yaw;pitch=el;scale=dist
    const key=move.find(([a,b])=>a<=t&&t<b)
    const theta=shift-(key?.[3]||0)*rad
    const pressed=jump.some(([a,b])=>a<=t&&t<b)
    const input=key?{x:Math.sin(theta),y:Math.cos(theta),run:!!key[2]}:{run:t<cut.sink}
    R.step(dt,{...input,jump:pressed})
    if(w.leap?.stage==='air')event('leap')
    if(w.leap?.glide>.8)event('glide')
    // The same journal action as pressing T at the wind vane.
    if(cut.resonate!=null&&j===Math.round(cut.resonate*fps)){
       const stone=scene.book.touch(w,.22,true)
       if(stone?.id!=='wind')throw Error('Outside resonance range at '+t)
       sound.cue('resonate',t)
       event('resonate')
    }
    const v=R.frame(dt,sun,dusk,j===0)
    sound.mix(study.listen(w,R.facing),t)
    state.foot=Math.max(w.measure.error,state.foot)
    state.minCam=Math.min(v.distance,state.minCam)
    state.maxCam=Math.max(v.distance,state.maxCam)
    if(key&&t>key[0]+.63)state.minSpeed=Math.min(state.minSpeed,w.speed)
    if(w.appeal>.631)event(w.boy?'strap':'stone')
    if(w.horizon&&w.settle>.15)event('sky')
    if(w.wave&&w.settle>.15)event('wave')
    if(w.peer>.28)event('carp')
    if(w.rest?.wait>.09)event('sit')
    if(w.ferry?.ride)event('lift')
    if(R.aboard&&i===46&&!state.boarded)state.boarded=short(t)
    if(j%fps===fps-1)state.marks.push([w.distance,w.at.y,w.speed,v.az,v.el].map(short))
    return v
 }
 const frame=async(j,draw)=>{
    const v=F?await fly(j):await walk(j)
    if(!draw)return
    scene.draw(v,width,width*9/16,false)
    return canvas.toDataURL('image/jpeg',width>1280?.969:.937).split(',')[1]
 }
 const finish=async()=>{
    sound.hush(true,sec-.177)
    const buf=await audio.startRendering(),pcm=new Int16Array(buf.length*2)
    // Pressure on each downstroke, quieter return, and a continuously
    // running motor. Interpolate actual wing phase in the audio timebase.
    if(F){
       let sam=639251094,low=0,high=0
       const tau=Math.PI*2,duration=buf.length
       const a=buf.getChannelData(0),b=buf.getChannelData(1)
       for(let i=0;i<duration;i++){
          const frame=i*fps/rate,n=Math.floor(frame),u=frame-n
          const [phase,k,pan]=beats[n],next=beats[n+1]||beats[n]
          const x=phase+(next[0]-phase)*u
          const noise=2*((sam=Math.imul(1664525,sam)+1013904223>>>0)/4294967296)-1
          low+=.031*(noise-low)
          high+=.137*(noise-high)
          const swish=Math.pow(.5+.5*Math.cos(x+.42),2.9)
          const back=Math.pow(.5+.5*Math.cos(x-2.54),4.6)
          const env=Math.min(1,i/(.21*rate),(duration-i)/(.29*rate))
          const wing=.24*(.096+.7*swish+.327*back)*(1.39*low+.565*(high-low))
          const hum=.017*Math.sin(8*x+.19*Math.sin(x))+.008*Math.sin(24*x-.17)+.007*Math.sin(tau*202*i/rate+.24*Math.cos(2*x))
          const value=env*(.46+.44*k)*(wing+hum)
          a[i]+=value*(1-pan);b[i]+=value*(1+pan)
       }
    }
    let energy=0
    for(let c=0;c<2;c++){
       const v=buf.getChannelData(c)
       for(let k=0;k<v.length;k++){
          const x=v[k]*2.16
          energy+=x*x
          state.peak=Math.max(state.peak,Math.abs(x))
          pcm[2*k+c]=Math.round(Math.max(-1,Math.min(1,x))*32767)
       }
    }
    state.rms=Math.sqrt(energy/pcm.length);state.count=w?.touch??0
    if(w?.greeting?.steps)state.turns=w.greeting.steps
    if(state.minSpeed===100)state.minSpeed=null
    state.end=F?F.status().pos.map(short):[w.at.x,w.at.y,w.at.z,w.heading/rad,w.distance,w.speed].map(short)
    for(let k of Object.keys(state))if(typeof state[k]==='number')state[k]=short(state[k])
    const bytes=new Uint8Array(pcm.buffer),parts=[]
    for(let k=0;k<bytes.length;k+=32768)parts.push(String.fromCharCode(...bytes.subarray(k,k+32768)))
    if(w)R.exit()
    delete window.motionCheck
    return {state,b64:btoa(parts.join(''))}
 }
 window.motionCheck={frame,finish}
}

const args=process.argv.slice(2),draft=args.includes('--draft'),trace=args.includes('--trace')
const chunks=args.filter(s=>/^\d+$/.test(s)).map(Number)
const folder=process.env.LAPUTA_TEST_OUT||path.join(os.tmpdir(),'laputa-travel')
const work=name=>path.join(folder,name)
const exe=process.env.FFMPEG_PATH||'ffmpeg'
const opts=['-hide_banner','-loglevel','error','-y']
function video(file){
 const child=spawn(exe,[...opts,'-f','image2pipe','-r',String(fps),'-vcodec','mjpeg','-i','-','-an',
    '-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
    '-c:v','libx264','-preset','fast','-crf','20','-threads','6','-video_track_timescale','15360',file],
   {stdio:['pipe','ignore','inherit'],windowsHide:true})
 let error
 child.stdin.on('error',e=>error=e)
 const done=new Promise(resolve=>{child.on('close',resolve);child.on('error',e=>{error=e;resolve(1)})})
 return {
    async push(data){
       if(error)throw error
       if(!child.stdin.write(data))await Promise.race([once(child.stdin,'drain'),done.then(()=>{throw Error('Encoder stopped')})])
    },
    async close(){
       child.stdin.end()
       if(await done||error)throw error||Error('H.264 encoder failed')
    }
 }
}
function assemble(){
 const parts=cuts.map((_,k)=>'travel'+k)
 const sound=parts.map((file,i)=>{
    const pcm=fs.readFileSync(work(file+'.pcm'))
    if(pcm.length!==cuts[i].sec*rate*4||!fs.existsSync(work(file+'.mp4')))throw Error('Incomplete cut '+i)
    return pcm
 })
 fs.writeFileSync(work('cues.txt'),parts.map(name=>"file '"+name+".mp4'").join('\n'))
 fs.writeFileSync(work('field.pcm'),Buffer.concat(sound))
 const target=out('漫游示范.mp4'),stage=target+'-new.mp4'
 try{
   const result=spawnSync(exe,[...opts,'-f','concat','-safe','0','-i','cues.txt',
      '-f','s16le','-ar',String(rate),'-ac','2','-i','field.pcm',
      '-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',stage],
      {cwd:folder,stdio:'inherit',windowsHide:true})
   if(result.status!==0)throw result.error||Error('Mux failed')
   fs.renameSync(stage,target)
 }finally{if(fs.existsSync(stage))fs.unlinkSync(stage)}
}
async function run(){
 fs.mkdirSync(folder,{recursive:true})
 if(args.includes('--mux'))return assemble()
 if(!draft&&!trace&&spawnSync(exe,['-version'],{windowsHide:true}).status!==0)throw Error('Set FFMPEG_PATH to an FFmpeg executable with libx264.')
 const width=draft?800:1920
 const browser=await chrome()
 try{
    const page=await browser.newPage({viewport:{width,height:width*9/16},deviceScaleFactor:1})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(pageURL+'?capture=1',{timeout:90000})
    await page.waitForFunction(()=>window.study||window.failed,null,{timeout:90000})
    const problem=await page.evaluate(()=>window.failed)
    if(problem)throw Error(problem)
    for(const [i,cut] of cuts.entries()){
       if(chunks.length&&!chunks.includes(i))continue
       const start=Date.now(),id='travel'+i
       await page.evaluate(init,{cut,fps,rate,width})
       const writer=draft||trace?null:video(work(id+'.part.mp4'))
       const step=trace?180:draft?30:4
       try{
          for(let j=0;j<cut.sec*fps;j+=step){
             const data=await page.evaluate(async({j,to,draft,trace})=>{
                const result=[]
                for(;j<to;j++){
                   const data=await motionCheck.frame(j,!trace&&(!draft||j%30===0))
                   if(data)result.push(data)
                }
                return result
             },{j,to:Math.min(j+step,cut.sec*fps),draft,trace})
             if(errors.length)throw Error(errors.join('\n').slice(-1200))
             for(let b64 of data){
                const bytes=Buffer.from(b64,'base64')
                if(bytes.length<5800)throw Error('Blank '+id+' at '+j)
                if(draft)fs.writeFileSync(work('draft'+i+'_'+(j/30)+'.jpg'),bytes)
                else await writer.push(bytes)
             }
             if(writer&&j%600===596)console.log(id,(j+4)/fps,'s')
          }
       }finally{if(writer)await writer.close()}
       const {b64,state}=await page.evaluate(()=>motionCheck.finish())
       fs.writeFileSync(work(id+'.json'),JSON.stringify(state))
       delete state.marks
       console.log(id,JSON.stringify(state),Math.round((Date.now()-start)*.001)+'s')
       if(state.peak>=1||!state.rms)throw Error('Bad audio level')
       if(writer){
          fs.writeFileSync(work(id+'.pcm'),Buffer.from(b64,'base64'))
          fs.renameSync(work(id+'.part.mp4'),work(id+'.mp4'))
       }
    }
 }finally{await browser.close()}
 if(!draft&&!trace&&!chunks.length)assemble()
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
module.exports={init,cuts,rate,fps}
