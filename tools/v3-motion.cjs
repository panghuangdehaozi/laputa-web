'use strict'
// Run after npm run build:offline, with the same LAPUTA_OUTPUT_DIR.
// Without --movie, render a handful of real frames for pose inspection.
// --shore follows two visitors to the waterside and back.
// --keeper records a meeting on the interior patrol route with the
// ordinary follow lens. No influence on the keeper clock or its AI.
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
async function capture(){
 const movie=process.argv.includes('--movie')
 const width=movie?1920:Number(process.env.LAPUTA_SAMPLE_WIDTH||1024)
 const root=process.env.LAPUTA_V3_SHOTS||out('动作检查')
 const shore=process.argv.includes('--shore')
 const keeper=process.argv.includes('--keeper')
 if(keeper&&shore)throw Error('Select one route per clip')
 const cuts=await routes(shore,keeper)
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
        process.env.LAPUTA_CLIP||out(keeper?'园丁巡行_动作实测_60fps.mp4':shore?'水庭小兽_动作小样_1080p60.mp4':'双人上阶_动作实测_60fps.mp4')],{windowsHide:true,stdio:['pipe','ignore','pipe']})
       end=new Promise(resolve=>{
          processVideo.on('error',e=>{err+=e.message;resolve(-1)})
          processVideo.on('close',resolve)
       })
       processVideo.stdin.on('error',e=>errors.push(e.message))
       processVideo.stderr.on('data',b=>{err+=b})
    }
    for(const [i,cut] of cuts.entries()){
       if(only.length&&!only.includes(i+1))continue
       await page.evaluate(take,{cut,width})
       const stills=keeper?[0,60,130,180,220,250,275,300,350,400,430,440,470,520,550,580,620,650,690,724,779]:shore?[0,60,100,149,180,240,300,335,368,405,437,480,540,600,660,720,820,930,1023,1128,1199]:[0,37,81,109,114,119,125,133,139,145,175,208,259,321,385,cut.count-1]
       for(let j=0;j<cut.count;j++){
          if(!movie&&!stills.includes(j))continue
          const bytes=Buffer.from(await page.evaluate(k=>sample(k),j),'base64')
          if(errors.length||err||bytes.length<8000)throw Error(errors.join('\n')||err||'Empty frame')
          if(!movie)fs.writeFileSync(join(root,(keeper?'keeper':shore?'shore':'test')+(i+1)+'-'+j+'.jpg'),bytes)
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
module.exports={routes,take}
