import {execFileSync} from 'node:child_process'
import {existsSync,mkdtempSync,rmdirSync,unlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {shrine,world} from '../v3/中轴.js'
import {descent,dock,engine,gateLine,sea} from '../v3/内景/地脉.js'

const [x,y,z]=world(shrine(-1.12,0,72)),[u,,v]=world(shrine(-.43,0,60))
const stairY=dock+(engine-dock)*15/(descent.end-descent.z)
const cellar=(z,h,pitch,arm)=>({room:'heart',spawn:[0,z/10,0,sea(h),pitch,arm]})
const routes=[
 ['港口正门',cellar(gateLine-4,dock,4,.51),104],
 ['宝库跑跳 · 希达',cellar(-252,dock,9,.39),160],
 ['宝库跑跳 · 巴鲁',cellar(-252,dock,9,.39),160,true],
 ['沉降长阶',cellar(descent.z+15,stairY,12,.44),104],
 ['巨石机房',cellar(-41,engine,-2,.45),104],
 ['碑前涉水',{room:'grove',spawn:[x,z,Math.atan2(u-x,v-z)*180/Math.PI,y,29,.604]},151]
]

// Runs in the offline viewer, where the simulation and render target are
// independent of the display refresh rate. There is no clock override on Pages.
async function measure({routes,entry}){
 const s=window.study.scene,{gl,travel}=s
 const ctx=gl.getContext(),pixel=new Uint8Array(4),dt=1/60
 const rows={}
 gl.info.autoReset=false
 function draw(){
    const state={...study.views[0],...travel.frame(dt,48,false,true),height:720}
    gl.info.reset()
    const start=performance.now()
    s.draw(state,1280,720)
    const submit=performance.now()
    // Sync the GPU once per frame. This measures draw cost, not game FPS.
    ctx.readPixels(0,0,1,1,ctx.RGBA,ctx.UNSIGNED_BYTE,pixel)
    return {ms:performance.now()-start,cpu:submit-start,tri:gl.info.render.triangles}
 }
 await travel.rooms.prepare('heart')
 const palace=travel.rooms.get('heart').palace
 let first
 for(const z of [-30.1,-29,-28.5,-27.2,-26.1,-25.7,-25.3,-24.6,-23.9,-23,-22,-21,-20]){
    entry.spawn[1]=z
    await travel.teleportTo(entry,false,0)
    for(let i=0;i<4;i++){
       const sample=draw()
       if(!first&&palace.children.some(o=>o.isInstancedMesh&&o.visible&&o.name==='金币 · 浮雕'))first=sample
    }
 }
 if(!first)throw Error('未检测到金堆首次入镜')
 for(const [name,pose,n,boy=false] of routes){
    await travel.teleportTo(pose,boy,2.5)
    const samples=rows[name]=[],start=travel.hero.at.clone()
    for(let i=-11;i<n;i++){
       if(i>0){
          const jump=pose.room==='heart'&&i>=46&&i<=57
          travel.step(dt,{y:1,run:true,jump,jumpTap:jump&&i===46})
       }
       const frame=draw()
       if(i>=0)samples.push(frame)
    }
    const moved=travel.hero.at.distanceTo(start)
    if(!(moved>.25)||!samples.every(f=>f.tri>0))throw Error(name+' 未完成移动或绘制')
    if(ctx.isContextLost()||ctx.getError()!==ctx.NO_ERROR)throw Error(name+' WebGL 绘制失败')
 }
 return {first,rows}
}

async function probe(file){
 const options=process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}
 const browser=await chromium.launch({...options,headless:true,args:['--mute-audio']})
 try{
    const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|切换到兼容模式/.test(m.text()))errors.push(m.text())})
    await page.goto(pathToFileURL(file).href+'?capture=live',{timeout:120000})
    await page.waitForFunction(()=>window.study||window.failed,null,{timeout:150000})
    const failure=await page.evaluate(()=>window.failed)
    if(failure)throw Error(failure)
    const {first,rows}=await page.evaluate(measure,{routes,entry:cellar(-301,dock,9,.39)})
    if(errors.length)throw Error(errors.join('\n'))
    console.log('室内离线绘制 1280 × 720，每帧等候 GPU 完成。结果用于同机比较。')
    console.log('下城就绪后，首次绘制门内金币的一帧耗时',first.ms.toFixed(1),'ms')
    const table={}
    for(const [name,frames] of Object.entries(rows)){
       const q=(k,p)=>frames.map(f=>f[k]).sort((a,b)=>a-b)[Math.floor(frames.length*p)]
       table[name]={帧数:frames.length,'提交中位 ms':+q('cpu',.5).toFixed(1),'绘制中位 ms':+q('ms',.5).toFixed(1),
          '绘制 P95 ms':+q('ms',.95).toFixed(1),三角形中位数:q('tri',.5)}
    }
    console.table(table)
 }finally{await browser.close()}
}

const source=process.env.LAPUTA_TEST_OFFLINE
if(source)await probe(source)
else{
 const dir=mkdtempSync(join(tmpdir(),'laputa-interiors-'))
 const file=join(dir,'00_拉普达外观.html')
 try{
    execFileSync(process.execPath,[fileURLToPath(new URL('../v2/构建.cjs',import.meta.url))],
       {stdio:'inherit',env:{...process.env,LAPUTA_OUTPUT_DIR:dir}})
    await probe(file)
 }finally{
    if(existsSync(file))unlinkSync(file)
    rmdirSync(dir)
 }
}
