import * as T from 'three'
import {airspace} from '../../v2/航行/空域.js'
import {survey} from '../../v2/旅人/踏勘.js'
import {workshopScript} from '../../v2/线程.js'
import {unitM,groundM,gate,portal,crystal,sanctum} from '../中轴.js'
import {southStairs} from '../水系.js'
import {batch,mesh} from './造型.js'
import {grove,underRoots} from './林地.js'
import {hallDoor,shell,sky} from './门厅.js'
import {wood,stele} from './树身.js'
import {lowerCity} from './深宫.js'
import {rootHall} from './根厅.js'
import {heart,gemstone} from './深根.js'
import {revive,transport,groveFrom} from './转运.js'
import {restingGround,sleepUnderTree} from './守望.js'
import {gardener} from './向导.js'

// Interior meshes use metres from the white tower sill. The actors, the
// survey and the city camera all stay in the same city coordinates.
function surveyRoom(bounds,solids,grid){
 const root={children:[]}
 const m=new T.Matrix4().makeScale(1/unitM,1/unitM,1/unitM)
 m.setPosition(0,groundM/unitM,0)
 const transform=new T.Matrix4()
 for(const [o,surface] of solids){
    const geometry=new T.BufferGeometry()
    const saved=grid?.shapes[root.children.length]
    if(saved){
       geometry.setAttribute('position',new T.BufferAttribute(saved[0],3))
       geometry.boundingBox=new T.Box3().copy(saved[1])
    }else{
       o.updateWorldMatrix(true,false)
       transform.multiplyMatrices(m,o.matrixWorld)
       geometry.setAttribute('position',o.geometry.attributes.position.clone().applyMatrix4(transform))
       geometry.computeBoundingBox()
    }
    geometry.setIndex(o.geometry.index)
    root.children.push({geometry,name:o.name||surface,userData:{source:bounds.name,surface}})
 }
 const nav=survey(root,false,grid,bounds)
 // Pass the surveyed coordinates themselves along with the grid. The
 // worker already transformed them and the flight field uses them too.
 nav.shapes=root.children.map(({geometry:g})=>[g.attributes.position.array,g.boundingBox])
 // Reuse the transformed collision mesh. Build only the air tiles visited
 // by a pilot in this room, never the city's solid exterior proxy.
 let field
 // A short, rounded volume follows the patrol after the static lookup.
 // The pilot, folding wings and chase boom all read the very same field.
 function keeperSpace(x,y,z){
    const p=nav.keeper
    if(!p)return Infinity
    const h=y*unitM-groundM-p.y,u=x*unitM-p.x,v=z*unitM-p.z
    if(h>6.1||h< -2.6||Math.abs(u)>3.45||Math.abs(v)>3.45)return Infinity
    const dy=h<.89?h-.89:Math.max(0,h-2.61)
    return (Math.sqrt(u*u+dy*dy+v*v)-.892)/unitM
 }
 nav.flight=()=>field??=airspace(root,undefined,bounds.name==='grove'?keeperSpace:null)
 return nav
}

function doorReturn(group){
 const q=batch()
 q.box(portal(0,-.162,.52),[10.91,.32,5.22],0xa69471,gate.angle)
 for(const {x,y,z,w,d} of southStairs.slice(0,5)){
   q.box([x*unitM,y*unitM-groundM-.35,z*unitM],[(w-.006)*unitM,.7,d*unitM],0x878980)
 }
 for(const s of [-1,1]){
   q.box(portal(s*5.569,5.08,.24),[1.21,10.41,4.79],0x9e9077,gate.angle)
 }
 // Continue the arch back across the live portal. The shadowed
 // soffit hides the edge of the sky when looking out from the hall.
 for(const [depth,w,cap,color] of [[-1.54,4.96,5.47,0x74664f],[1.5,4.96,5.47,0xa8997c],
    [1.69,4.95,5.46,0x706349],[2.34,5.33,5.89,0x85755c],[2.37,6.27,7.1,0x706650]]){
    for(let j=0;j<=32;j++){
       const a=Math.PI*j/32
       q.point(portal(w*Math.cos(a),10.13+cap*Math.sin(a),depth),color,.76+(j%3)*.034)
    }
    if(depth>0)q.strip(33,false,true)
 }
 return q.put(group)
}

function sanctuary(packet,progress){
 const scene=new T.Scene(),hall=new T.Group()
 scene.add(hall)
 const aperture=doorReturn(hall)
 const garden=packet?groveFrom(hall,packet.garden):{}
 const arch=hallDoor(hall,garden.arch)
 const {wall,glass,ribs}=shell(hall,packet?.roof.map(revive))
 if(!packet){
   progress?.(1)
   grove(hall,garden)
   progress?.(2)
   garden.trunk=wood(hall)
   underRoots(garden)
   garden.tablet=stele(hall,garden)
 }
 const resting=restingGround(hall)
 const {grass,trunk,tablet}=garden
 // The landing test counts oriented intersections overhead. Include the
 // top of every limb so an upper fork never subtracts a ground root.
 const nav=surveyRoom({name:'grove',box:[-13,13,-14,18],minY:31.68,maxY:(groundM+192)/unitM},[
   [aperture,'stone'],[arch,'paver'],[wall,'stone'],[glass,'skypane'],[grass,'lawn'],
   [garden.stems,'stem'],[trunk,'bark'],[tablet,'stone'],[resting,'stone']
 ],packet?.nav)
 progress?.(3)
 const heaven=sky(scene)
 const guide=gardener(hall,nav,packet?.guide)
 return {scene,nav,hall,aperture,arch,wall,glass,ribs,heaven,guide,...garden,...sleepUnderTree(hall,guide,packet,garden.overgrowth)}
}

function chamber(packet,progress){
 const scene=new T.Scene(),base=new T.Group(),hall=new T.Group()
 scene.add(base,hall)
 const source=packet?gemstone(base,mesh(base,revive(packet.root),new T.MeshStandardMaterial())):heart(base)
 if(packet)source.roots.name='主根 · 绕过机房与中枢相接，垂入半球底部'
 progress?.(1)
 const sanctuary=rootHall(hall,source,packet)
 sanctuary.show(true)
 const {path,edges,buttons,wall,secondary,branches}=sanctuary
 progress?.(2)
 const below=lowerCity(scene,packet,sanctuary.kit.stone.uniforms.soles,progress&&(()=>progress(3)))
 progress?.(4)
 const y=(crystal.y+groundM+sanctum.deck)/unitM
 const nav=surveyRoom({name:'heart',box:[-21,21,-31.6,20.51],minY:y-1.6,maxY:7},[
   [path,'paver'],[edges,'stone'],[wall,'stone'],[source.roots,'bark'],
   [secondary,'stem'],[branches,'stem'],...below.solids,...buttons.map(o=>[o,'stone'])
 ],packet?.nav)
 return {scene,nav,base,source,hall,...sanctuary,...below}
}

export function assembleRoom(name,packet,progress){
 if(name==='grove')return sanctuary(packet,progress)
 if(name==='heart')return chamber(packet,progress)
 throw Error('未知的内景')
}
export function prebuild(name,progress){
 return transport(assembleRoom(name,undefined,progress),true)
}

export function interiors(){
 const cache=new Map(),pending=new Map()
 let lit=true,hall=null
 function get(name){
   if(!cache.has(name))cache.set(name,assembleRoom(name))
   return cache.get(name)
 }
 function build(id){
   if(typeof Worker==='undefined'||typeof WORKSHOP==='undefined')return Promise.resolve().then(()=>get(id))
   return new Promise((resolve,reject)=>{
      const script=workshopScript(WORKSHOP)
      let worker,done=false
      // Shader compilation can block the UI thread past the deadline
      // even with a completed worker reply waiting on the message queue.
      // Allow for a late event loop, then give the message a turn before
      // rebuilding. A genuinely stalled worker still has a hard timeout.
      // On a busy device a room can take longer than the silence
      // interval. Renew only for completed construction stages. Bound
      // the total wait as well as the time without a new stage.
      const start=performance.now(),limit=start+32000,stages=id==='heart'?4:3
      let built
      if(id==='heart')hall=new Promise(resolve=>{built=resolve})
      let timer,stage=0
      function watch(){
         const now=performance.now(),deadline=Math.min(limit,now+16000)
         timer=setTimeout(()=>{
            timer=setTimeout(()=>finish(null),Math.min(6000,180+Math.max(0,performance.now()-deadline)))
         },Math.max(0,deadline-now))
      }
      watch()
      function finish(packet){
         if(done)return
         done=true
         if(built)hall=null
         clearTimeout(timer)
         worker?.terminate()
         script.close()
         if(cache.has(id))return resolve(cache.get(id))
         try{
            if(!packet||packet.failure)throw Error(packet?.failure||'worker unavailable')
            const room=assembleRoom(id,packet)
            cache.set(id,room)
            resolve(room)
         }catch(error){
            console.warn('内景转入兼容模式',error.message)
            try{resolve(get(id))}catch(e){reject(e)}
         }
      }
      try{
         worker=script.create('Interior:'+id)
         worker.onerror=e=>{e.preventDefault();finish(null)}
         worker.onmessageerror=()=>finish(null)
         worker.onmessage=({data})=>{
            if(data?.roomStep==null)return finish(data)
            if(done||data.roomStep!==stage+1||stage>=stages||performance.now()>=limit)return
            stage++
            if(stage===2&&built)built(performance.now()-start)
            clearTimeout(timer)
            watch()
         }
         worker.postMessage({task:'interior',room:id,checkpoints:true})
      }catch{finish(null)}
   })
 }
 function prepare(id,opening=0){
    if(cache.has(id))return Promise.resolve(cache.get(id))
    if(!pending.has(id))pending.set(id,build(id).finally(()=>pending.delete(id)))
    const full=pending.get(id)
    if(id!=='heart'||!hall||!opening)return full
    // The first shot looks up at the hull from below the city. Only
    // overlap the remaining work if the worker has built the crystal
    // and its hall within half the shot's duration. A return trip or
    // doorway still observes the full promise and the same deadline.
    return Promise.race([full,hall.then(ms=>ms<opening*500?undefined:full)])
 }
 function approach(id){
    if(!cache.has(id)&&!pending.has(id))prepare(id).catch(()=>{})
 }
 function touch(still){
    lit=!lit
    if(still)get('heart').kit.active.value=+lit
 }
 function advance(dt){
    const hall=cache.get('heart')
    if(!hall)return
    const light=hall.kit.active
    const dv=+lit-light.value
    light.value+=Math.sign(dv)*Math.min(Math.abs(dv),Math.max(0,dt)*1.32)
 }
 return {get,touch,advance,prepare,approach,ready:id=>cache.has(id)}
}
