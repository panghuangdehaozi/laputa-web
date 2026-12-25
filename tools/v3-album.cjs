'use strict'
const fs=require('node:fs')
const {join}=require('node:path')
const {execFileSync}=require('node:child_process')

// The album, its local copy of the game and all full-size frames
// stay together. None of these files are part of the Pages download.
process.env.LAPUTA_OUTPUT_DIR ||= join(__dirname,'..','.work','v3')
const {out,get}=require('../v2/构建.cjs')
const {chrome,pageURL}=require('../v2/出图.cjs')
const sharp=get('sharp')
const width=2560,height=1440

// Title, eye, target, vertical span at unit distance, optional lighting.
// The opening plate reuses the original whole-city viewpoint.
const views=[
 ['云上的城',9],
 ['枝叶下的白塔',[-38.21,52.65,67.71],[-1.22,34.014,7.22],0.798],
 ['临云塔与悬桥',[-21,44.61,50.7],[-25.84,31.78,30.76],0.81],
 ['桥下看云',[-46,24,30],[-26.5,27,32],1.13],
 ['水庭旧址',[-13.5,43,37],[0,32,21],0.87],
 ['指向天空的风标',[3.12,33.57,28.47],[6.15,33.95,25.71],1.012],
 ['半座回廊',[14,33.325,19.9],[21.37,33.367,22.77],1.025],
 ['暮色里的铜顶',[-22,44,45.7],[-9.1,34.619,12.78],0.825,{dusk:true,sun:4.91}],
 ['池畔',[1.03,32.379,28.15],[-0.743,32,24.778],1.175,{time:8.891}],
 ['沉没的街道',[0,35.68,27.6],[0,32,25.76],1.17],
 ['桥洞里的银鱼',[0.27,28.789,26.526],[-0.1,27.166,23.71],1.21,{diving:true}],
 ['回望天光',[-0.175,20.054,25.453],[-1.075,30.13,23.42],1.21,{diving:true}],
 ['石沿上的小客人',[1.342,32.258,27.964],[1.157,32.115,28.132],.799,{time:2.386}],
 ['蜻蜓掠过',[.906,32.257,27.953],[1.109,32.101,28.161],.855,{time:1.719}],
 ['粉花丛边',[.72,32.256,28.462],[1.124,32.151,28.172],.727,{time:3.782}],
 ['掬一口晚霞',[1.304,32.132,27.941],[1.113,32.114,28.162],.812,{time:2.49,dusk:true,sun:299}]
]
function camera([title,from,focus,fov,options],index){
 const serial=String(index+1).padStart(2,'0')
 const file='实景/'+serial+'_'+title+'.jpg'
 const state={height,time:12.63,live:true,...options}
 if(typeof from==='number')return {title,serial,file,i:from,state}
 const [x,y,z]=from.map((v,j)=>v-focus[j])
 const distance=Math.hypot(x,y,z),deg=180/Math.PI
 Object.assign(state,{focus,distance,span:fov*distance,
    az:Math.atan2(x,z)*deg,el:Math.atan2(y,Math.hypot(x,z))*deg})
 return {title,serial,file,i:0,state}
}
async function capture(){
 execFileSync(process.execPath,[require.resolve('../v2/构建.cjs')],{stdio:'inherit'})
 const check=process.argv.includes('--inspect'),folder=check?'检查':'实景'
 const list=check?[]:views.map(camera)
 const {tour,arrive,inspections}=await import('./v3-walk.mjs')
 for(const plate of check?inspections:tour){
    const serial=String(list.length+1).padStart(2,'0')
    list.push({title:plate.title,plate,serial,file:folder+'/'+serial+'_'+plate.title+'.jpg'})
 }
 const subset=process.argv.slice(2).filter(arg=>arg!=='--inspect').map(Number)
 if(subset.some(n=>!Number.isInteger(n)||n<1||n>list.length))throw Error('Unknown plate')
 const browser=await chrome()
 try{
    const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{
       if(e.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(e.text()))errors.push(e.text().slice(0,500))
    })
    await page.goto(pageURL+'?capture=live',{timeout:90000})
    await page.waitForFunction(()=>window.study||window.failed,undefined,{timeout:120000})
    const failure=await page.evaluate(()=>window.failed)
    if(failure)throw Error(failure)
    fs.mkdirSync(out(folder),{recursive:true})
    for(const {file,i,state,plate,serial} of list){
       if(subset.length&&!subset.includes(+serial))continue
       const payload=plate?await page.evaluate(arrive,{plate,width,height}):
         await page.evaluate(args=>study.render(...args),[i,width,state])
       if(errors.length)throw Error(errors.join('\n'))
       const bytes=Buffer.from(payload,'base64')
       const image=sharp(bytes),meta=await image.metadata()
       const small=await image.resize(120,68).removeAlpha().raw().toBuffer()
       if(meta.width!==width||meta.height!==height||Math.max(...small)-Math.min(...small)<30)
          throw Error('Empty frame or wrong dimensions in '+file)
       fs.writeFileSync(out(file),bytes)
       console.log(file)
    }
 }finally{await browser.close()}
 if(check||subset.length)return
 const album=fs.readFileSync(join(__dirname,'v3-album.html'),'utf8')
 const plates=list.map(({title,serial,file})=>({title,serial,file}))
 const dest=out('实景图册.html')
 fs.writeFileSync(dest,album.replace('<!--PLATES-->',JSON.stringify(plates)))
 console.log(dest)
}
capture().catch(e=>{console.error(e);process.exitCode=1})
