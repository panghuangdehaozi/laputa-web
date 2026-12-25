'use strict'
// Run after npm run build:offline, with the same LAPUTA_OUTPUT_DIR.
// Without --movie, render a handful of real frames for pose inspection.
// --shore follows two visitors to the waterside and back.
// --keeper records a meeting on the interior patrol route with the
// ordinary follow lens. No influence on the keeper clock or its AI.
// --controls captures walking, jumping, reversing, a local takeoff,
// flight through the south arch, swimming and a profile of the patrol.
// --movie pipes the same sixty fixed steps per second to a silent MP4.
const fs=require('node:fs')
const {join}=require('node:path')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {chrome,pageURL}=require('../v2/出图.cjs')
const {out}=require('../v2/构建.cjs')
const fps=60

async function routes(shore=false,keeper=false){
 if(keeper){
    const {world,portal}=await import('../v3/中轴.js')
    const [x,y,z]=world(portal(-1.16,0,41.31)),[a,,b]=world(portal(-1.16,0,29))
    const heading=Math.atan2(a-x,b-z)
    return [{entry:{room:'grove',spawn:[x,z,heading*180/Math.PI,y,2.5,.621]},boy:false,
       count:780,keeper:true,heading}]
 }
 if(shore){
    const {sill}=await import('../v3/水系.js')
    const {x,y,z}=sill
    return [{entry:{spawn:[x-.791,z+.127,90,y+.01,7,.43]},boy:false,count:1200,shore:sill}]
 }
 const {tour}=await import('./v3-walk.mjs')
 const {slopes}=await import('../v2/旅人/梯距.js')
 const {descent,dock,engine,deck,sea}=await import('../v3/内景/地脉.js')
 const b=slopes[0],a=b.l+((b.n-2)*b.L+.12)/b.r
 const city=[b.r*Math.sin(a),b.r*Math.cos(a),a*180/Math.PI+90,b.y+(b.n-2)*b.N*b.rise+.08,7,.42]
 const h=sea(engine+(dock-engine)*(-58.1-descent.end)/(descent.z-descent.end))
 return [
    {entry:tour[17].entry,boy:true,count:432,walk:19,run:58,stop:361},
    {entry:{room:'heart',spawn:[0,-5.81,180,h+.034,3,.571]},boy:false,count:270,run:14,side:true},
    {entry:{room:'heart',spawn:[4,15.1,180,sea((engine+deck)/2),3,.466]},boy:true,count:270,run:7},
    {entry:{spawn:city},boy:false,count:408,run:19,stop:386}
 ]
}

async function take({cut,width}){
 const r=study.scene.travel,dt=1/60
 const w=await r.teleportTo(cut.entry,cut.boy,cut.shore?0:2.5),friend=r.friend
 const canvas=study.scene.gl.domElement
 let index=0,stand
 const keeper=cut.keeper&&r.rooms.get('grove').guide
 function meet(){
    const p=keeper.bones.root.position
    const gap=Math.hypot(p.x/10-w.at.x,p.z/10-w.at.z)
    if(!stand&&gap<.434)stand=index
    if(index<15||stand&&index<stand+256||index>734)return {}
    return {heading:cut.heading,amount:1}
 }
 const shore=cut.shore
 function visit(){
    const x=w.at.x-shore.x
    if(index<145||index<543&&x>-.009||index>=543&&x<-.821)return {}
    return {heading:index<543?Math.PI/2:-Math.PI/2,amount:1}
 }
 function bank(t){
    const ease=x=>Math.max(0,Math.min(1,x))
    const phase=ease((t-3.21)/2.32)*ease((15.48-t)/2.43)
    const u=phase*phase*(3-2*phase)
    const {x,y,z}=shore
    const dx=.127+.142*u,dz=-.225-.203*u,dy=.158+.096*u
    const deg=180/Math.PI,d=Math.hypot(dx,dy,dz)
    return {focus:[x+.016-.086*u,y+.009+.045*u,z+.009+.062*u],
       distance:d,span:d*(.736+.224*u),az:deg*Math.atan2(dx,dz),el:deg*Math.atan2(dy,Math.hypot(dx,dz))}
 }
 window.sample=goal=>{
    let v
    for(;index<=goal;index++){
       const run=index>=cut.run,forward=(run||index>=cut.walk)&&!(index>=cut.stop)
       r.step(dt,keeper?meet():shore?visit():forward?{y:1,run}:{})
       v=r.frame(dt,48,false,index===0)
       if(r.friend!==friend||w.leap||friend.leap||shore&&(w.inWater||friend.inWater))throw Error('Lost footing at frame '+index)
    }
    if(shore)Object.assign(v,bank(goal*dt))
    if(keeper&&goal===cut.count-1&&(!stand||!w.nodded||!friend.greeted))throw Error('Missing greeting on patrol')
    if(cut.side){
       // Keep the side lens level with the moving hips. Never modify
       // pose, animation phase, geometry or frame rate for the inspection.
       Object.assign(v,{focus:[w.at.x-.033,w.level+.064,w.at.z+.035],
          distance:.414,span:.365,az:60,el:9})
    }
    study.scene.draw(v,width,width*9/16,false)
    return canvas.toDataURL('image/jpeg',.969).split(',')[1]
 }
}
async function rehearsals(){
 const stair=await routes()
 const {world,portal,gate}=await import('../v3/中轴.js')
 const front=(u,d,back=false)=>{
    const [x,y,z]=world(portal(u,0,d))
    return {room:d>0?'grove':undefined,spawn:[x,z,gate.angle*180/Math.PI+(back?0:180),y+(d<0?.109:0),2.5,.54]}
 }
 return [
    {entry:stair[1].entry,boy:false,count:318,control:'climb'},
    {entry:stair[3].entry,boy:true,count:300,control:'mount',summon:145},
    {entry:front(0,-27.5),boy:false,count:336,control:'porch',summon:117},
    {entry:{spawn:[-5.13,16.995,180,32.065,29,.459]},boy:true,count:264,control:'swim'},
    {entry:front(-2.86,52,true),boy:false,count:282,control:'patrol'}
 ]
}

async function playControls({cut,width}){
 const s=study.scene,r=s.travel,n=study.navigation(),dt=1/60
 if(cut.summon)await s.outfit()
 if(cut.control==='porch')await r.rooms.prepare('grove')
 const w=await r.teleportTo(cut.entry,cut.boy,0)
 const g=cut.control==='patrol'&&r.rooms.get('grove').guide.bones.root
 let index=0,flying=false,tookOff=false,landed=false,flood=false
 function input(t){
    switch(cut.control){
       case 'climb': return {y:t<14||t>286?0:t<204?1:-1,run:t<204||t>227,jump:t>=74&&t<96}
       case 'mount': return {y:t<12?0:1,run:true,jump:t>=36&&t<55}
       case 'porch': return {y:t<14?0:1,run:true}
       case 'swim': return {y:t<24||t>=194?0:1,x:t>=138&&t<208?-.47:0,run:t<101}
       default: return {}
    }
 }
 const sample=()=>{
    const t=index
    if(t===cut.summon){
       if(n.take(false,false,s.camera,w)===false)throw Error('Blocked at '+cut.control)
       const d=n.plane.at.distanceTo(w.at)
       if(d>1.11)throw Error('Distant mount '+d)
       flying=true
       r.exit()
    }
    if(flying){
       const elapsed=t-cut.summon,gate=cut.control==='porch'
       n.advance(dt,{z:elapsed>19&&(gate?elapsed<163:true)?1:0,climb:!gate&&elapsed<98?1:0})
       return n.frame({sun:48,dt,time:t*dt},width,width*9/16)
    }
    r.step(dt,input(t))
    if(w.leap?.stage==='air')tookOff=true
    if(tookOff&&!w.leap)landed=true
    if(w.inWater>.65)flood=true
    const v=r.frame(dt,48,false,t===0)
    if(g){
       const bearing=g.rotation.y*180/Math.PI
       Object.assign(v,{focus:[g.position.x/10,32.06+.178,g.position.z/10],
          distance:.568,span:.467,az:bearing+88-48*(t/cut.count),el:5})
    }
    return v
 }
 window.sample=goal=>{
    let v
    for(;index<=goal;index++){
       v=sample()
       // Set the camera to the last walking frame even when inspecting
       // sparse stills. The interactive takeoff inherits this exact eye.
       if(index===cut.summon-1&&index<goal)s.draw(v,width,width*9/16,false)
    }
    if(goal===cut.count-1){
       if(['climb','mount'].includes(cut.control)&&!landed)throw Error('Missing landing in '+cut.control)
       if(cut.control==='porch'&&n.status().room!=='grove')throw Error('Missing gallery')
       if(cut.control==='swim'&&!flood)throw Error('No water entry')
    }
    s.draw(v,width,width*9/16,false)
    return s.gl.domElement.toDataURL('image/jpeg',.969).split(',')[1]
 }
}

async function capture(){
 const movie=process.argv.includes('--movie')
 const width=movie?1920:Number(process.env.LAPUTA_SAMPLE_WIDTH||1024)
 const root=process.env.LAPUTA_V3_SHOTS||out('动作检查')
 const shore=process.argv.includes('--shore')
 const keeper=process.argv.includes('--keeper')
 const controls=process.argv.includes('--controls')
 if(+keeper+shore+controls>1)throw Error('Select one route per clip')
 const cuts=controls?await rehearsals():await routes(shore,keeper)
 const only=process.argv.slice(2).filter(s=>/^\d+$/.test(s)).map(Number)
 if(!movie)fs.mkdirSync(root,{recursive:true})
 const errors=[],browser=await chrome()
 let processVideo,end,err=''
 try{
    const page=await browser.newPage({viewport:{width:1440,height:900}})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,550))})
    await page.goto(pageURL+'?capture=live',{timeout:90000})
    await page.waitForFunction(()=>window.study||window.failed,null,{timeout:120000})
    const failure=await page.evaluate(()=>window.failed)
    if(failure)throw Error(failure)
    if(movie){
       processVideo=spawn(process.env.FFMPEG||'ffmpeg',['-v','error','-y','-f','image2pipe',
        '-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-pix_fmt','yuv420p',
        '-c:v','libx264','-preset','medium','-threads','6','-crf','20','-movflags','+faststart',
        process.env.LAPUTA_CLIP||out(controls?'相机跳跃与飞行_实测_60fps.mp4':keeper?'园丁巡行_动作实测_60fps.mp4':shore?'水庭小兽_动作小样_1080p60.mp4':'双人上阶_动作实测_60fps.mp4')],{windowsHide:true,stdio:['pipe','ignore','pipe']})
       end=new Promise(resolve=>{
          processVideo.on('error',e=>{err+=e.message;resolve(-1)})
          processVideo.on('close',resolve)
       })
       processVideo.stdin.on('error',e=>errors.push(e.message))
       processVideo.stderr.on('data',b=>{err+=b})
    }
    for(const [i,cut] of cuts.entries()){
       if(only.length&&!only.includes(i+1))continue
       await page.evaluate(controls?playControls:take,{cut,width})
       const stills=controls?[0,38,57,80,96,108,116,117,128,144,145,148,157,175,198,203,215,229,246,268,280,307,cut.count-1]:keeper?[0,60,130,180,220,250,275,300,350,400,430,440,470,520,550,580,620,650,690,724,779]:shore?[0,60,100,149,180,240,300,335,368,405,437,480,540,600,660,720,820,930,1023,1128,1199]:[0,37,81,109,114,119,125,133,139,145,175,208,259,321,385,cut.count-1]
       for(let j=0;j<cut.count;j++){
          if(!movie&&!stills.includes(j))continue
          const bytes=Buffer.from(await page.evaluate(k=>sample(k),j),'base64')
          if(errors.length||err||bytes.length<8000)throw Error(errors.join('\n')||err||'Empty frame')
          if(!movie)fs.writeFileSync(join(root,(controls?'play':keeper?'keeper':shore?'shore':'test')+(i+1)+'-'+j+'.jpg'),bytes)
          else if(!processVideo.stdin.write(bytes))await once(processVideo.stdin,'drain')
          if(j%60===0||j===cut.count-1)console.log('shot',i+1,j+1,'/',cut.count)
       }
    }
 }finally{
    processVideo?.stdin.end()
    await browser.close()
    if(end&&await end!==0)throw Error(err.slice(-680))
 }
}
if(require.main===module)capture().catch(e=>{console.error(e);process.exitCode=1})
module.exports={routes,take,rehearsals,playControls}
