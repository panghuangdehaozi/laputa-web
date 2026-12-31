import {listen,acoustics} from './旅人/耳畔.js'
import {navigation} from './航行/领航.js'
import {weather} from './天风.js'
import {firstPlatform} from './旅人/随行.js'
import {cutCloth} from './旅人/同行者.js'
import {assemble,prepare} from './造城.js'
import {programs,settle} from './预热.js'
import {generate} from './模型.js'
import {palettes,fieldTexture} from './绘制.js'
import {studio,renderer,lighting,screens} from './灯光.js'
import {views} from './机位.js'
import {start,fill,reveal,failover,step,map} from './交互.js'

const canvas=document.getElementById('model')
const online=typeof PAGES!=='undefined'&&PAGES
const params=new URLSearchParams(online?'':location.search)
const hi=!online&&params.has('capture')

// Upload a small set of immutable textures at a time while the builders
// are busy. Do not extend the critical path when the model finishes first.
async function loadWorld(building,ready,gl,tex){
 let pending=true
 const group=building.finally(()=>{pending=false})
 const prefill=async()=>{
    await ready
    const links=programs(gl)
    let count=gl.info.programs.length
    for(const map of [...Object.values(tex),...Object.values(tex.weather||{})]){
       if(!pending||document.hidden)return
       if(!map?.isTexture)continue
       if(count<gl.info.programs.length){
          links.push(...programs(gl,count))
          count=gl.info.programs.length
       }
       settle(links)
       gl.initTexture(map)
       await new Promise(resolve=>setTimeout(resolve,16))
    }
    while(pending&&links.length&&!document.hidden){
       settle(links)
       await new Promise(resolve=>setTimeout(resolve,16))
    }
 }
 const [scene]=await Promise.all([group,prefill()])
 return scene
}
export async function run(){
 if(!hi){
    start(params)
    fill(6,'展开图卷')
    // Give the cover the first two frames before the builders compete
    // with the browser compositor on a cold launch.
    await step()
    if(online&&!document.getElementById('failure').hidden)return
 }
 let sequence=6
 const report=(percent,title)=>{
   if(hi||percent<sequence)return
   sequence=percent;fill(percent,title)
 }
 const playback=params.get('capture')==='live'
 const threaded=!hi||params.get('capture')==='parallel'||playback
 // Four-core phones still use one city builder. Let it index the terrain
 // before handing the model to the UI instead of surveying on each tap.
 const capacity=Math.min(navigator.deviceMemory??8,navigator.hardwareConcurrency??2)
 const warm=threaded&&typeof Worker!=='undefined'&&(params.has('walk')||
    (online?capacity>=4:innerWidth>=840&&capacity>=6))
 const boy=params.get('walk')==='pazu'
 const platform=warm?firstPlatform(Number(params.get('view'))||9):null
 // Start worker module downloads before the first WebGL context handshake.
 let receive
 const lake=online&&typeof Worker!=='undefined'&&new Promise(done=>receive=done)
 const early=lake&&assemble(report,platform,undefined,true,receive,location.hash.startsWith('#view=')?null:map)
 // A fallback builder can finish without a separate water delivery.
 if(early)early.then(()=>receive(),()=>receive())
 // While the opaque departure cover is up, the canvas has no image
 // to present. Compositing it here can force a synchronous pixel read
 // behind all pending shader links. Keep its layout and WebGL context.
 if(online)canvas.classList.add('assembling')
 if(!hi&&!canvas.getContext('webgl2',{powerPreference:'high-performance',alpha:true,antialias:false,preserveDrawingBuffer:false}))return failover()
 const building=early||(threaded?assemble(report,platform,undefined,!!online):null)
 // Pre-link shaders using the local field texture. The warm-up meshes
 // never draw, and painter supplies a white map until the paintings arrive.
 const tex={field:fieldTexture()}
 const gl=renderer(canvas,hi)
 // Three caches this driver query. Ask before queuing shader links,
 // rather than forcing a fence when the first paint texture uploads.
 if(online)gl.capabilities.getMaxAnisotropy()
 const stage=lighting(gl,tex,hi&&!playback)
 const ready=hi&&!playback?null:prepare(gl,tex,stage.env)
 if(online)await window.voyage.scenery
 const sky=weather(WEATHER)
 if(warm){
    cutCloth(boy).catch(()=>{})
    if(online||!matchMedia('(pointer:coarse)').matches){
       cutCloth(!boy).catch(()=>{})
    }
 }
 await palettes(IMAGES,p=>report(7+2*p,'调配色彩'),tex)
 report(10,'砌筑城垣')
 if(warm&&!hi){
    stage.wardrobe.load(boy).catch(()=>{})
    if(online||!matchMedia('(pointer:coarse)').matches)stage.wardrobe.load(!boy).catch(()=>{})
 }
 tex.weather=await sky
 if(!hi)stage.screens=screens(gl,tex,stage,false,true,await lake)
 const group=early?await loadWorld(early,ready,gl,tex):building?await building:generate()
 if(!group)return
 if(!hi){report(87,'引入天光');await step()}
 let clear=await ready
 // Restore presentation before rehearsing either camera or drawing
 // the first postcard, including a direct link to an interior.
 if(online)canvas.classList.remove('assembling')
 const scene=studio(canvas,group,hi&&!playback,tex,gl,stage,hi)
 if(warm&&hi)scene.wardrobe.load(boy).catch(()=>{})
 if(!hi){report(94,'点亮云海');await step()}
 if(hi){
   const info=group.children.map(o=>({name:o.name,faces:o.geometry.index.count/3}))
   window.study={info,views,scene,listen,acoustics,navigation:()=>navigation(scene.air(),scene.travel.rooms),
   render(i,size=1300,over={}){
     const s={...views[i],...over,albumStill:true}
     scene.draw(s,size,over.height||size)
     // In a live capture, the first plate may be inside. Keep the city
     // programs warm until an exterior eye owns them.
     if(clear&&!s.traveller?.nav.room){clear();clear=null}
     return canvas.toDataURL('image/jpeg',.97).split(',')[1]
   }}
 }else{await reveal(scene);clear?.()}
}
if(!online)run().catch(e=>{
 window.failed=e.message
 console.error(e.stack)
 if(!hi)failover()
})
