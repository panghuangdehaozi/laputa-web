import {listen,acoustics} from './旅人/耳畔.js'
import {weather} from './天风.js'
import {firstPlatform} from './旅人/随行.js'
import {cutCloth} from './旅人/同行者.js'
import {assemble,prepare} from './造城.js'
import {generate} from './模型.js'
import {palettes} from './绘制.js'
import {studio,renderer} from './灯光.js'
import {views} from './机位.js'
import {start,fill,reveal,failover,step} from './交互.js'

const canvas=document.getElementById('model')
const params=new URLSearchParams(location.search)
const hi=params.has('capture')
async function run(){
 if(!hi){
    start(params)
    fill(6,'展开图卷')
    await step()
    if(!canvas.getContext('webgl2',{powerPreference:'high-performance',alpha:true,antialias:false,preserveDrawingBuffer:true}))return failover()
 }
 const sky=weather(WEATHER)
 let sequence=6
 const report=(percent,title)=>{
   if(hi||percent<sequence)return
   sequence=percent;fill(percent,title)
 }
 const threaded=!hi||params.get('capture')==='parallel'
 const warm=threaded&&typeof Worker!=='undefined'&&((innerWidth>=840&&(navigator.deviceMemory??8)>=6&&navigator.hardwareConcurrency>=6)||params.has('walk'))
 const boy=params.get('walk')==='pazu'
 const platform=warm?firstPlatform(Number(params.get('view'))||9):null
 const building=threaded?assemble(report,platform):null
 if(warm)cutCloth(boy)
 const tex=await palettes(IMAGES,p=>report(7+29*p,'调配色彩'))
 report(39,'砌筑城垣')
 const gl=renderer(canvas)
 const ready=hi?null:prepare(gl,tex)
 const group=building?await building:generate()
 if(!hi){report(87,'引入天光');await step()}
 tex.weather=await sky
 const clear=await ready
 const scene=studio(canvas,group,hi,tex,gl)
 if(warm)scene.wardrobe.load(boy).catch(()=>{})
 if(!hi){report(94,'点亮云海');await step()}
 if(hi){
   const info=group.children.map(o=>({name:o.name,faces:o.geometry.index.count/3}))
   window.study={info,views,scene,listen,acoustics,
   render(i,size=1300,over={}){
     const s={...views[i],...over}
     scene.draw(s,size,over.height||size)
     return canvas.toDataURL('image/jpeg',.97).split(',')[1]
   }}
 }else{await reveal(scene);clear?.()}
}
run().catch(e=>{
 window.failed=e.message
 console.error(e.stack)
 if(!hi)failover()
})
