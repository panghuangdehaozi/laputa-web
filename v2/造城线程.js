import {nectar} from './花境.js'
import {gardenWing,meadowWing} from './植被.js'
import {pigment} from './材质.js'
import {construct,grow} from './模型.js'
import {districtsOf} from './分区.js'
import {survey} from './旅人/踏勘.js'
import {pack,recover,forDisplay} from './装箱.js'
import {buildPort} from './尺度.js'
import {loadSurvey,saveSurvey} from './地形缓存.js'
import {prebuild} from '../v3/内景/筑室.js'

function sendPort(){
   const {body,rows}=buildPort(true)
   // The people keep their floating point bind pose for joint animation.
   forDisplay({children:body.children.filter(o=>o.userData.source!=='figures')})
   const [port,buffers]=pack(body)
   postMessage({port,rows},buffers)
}

const receive=p=>new Promise((resolve,reject)=>{
 p.onmessage=({data})=>{p.onmessage=null;resolve(data)}
 p.onmessageerror=()=>reject(Error('Local geometry transfer failed'))
})
// The three builders are idle after delivering their tree, houses and
// water. Reuse them for the independent UV, visibility and normal passes.
// The travel grid encodes an object slot and a triangle number, so restore
// all slots before surveying the walkable ground.
function finish(group){
   pigment(group)
   const parcels=districtsOf(group)
   forDisplay(group)
   return parcels
}
async function distribute(root,ports){
   const lanes=Array.from({length:ports.length+1},()=>({children:[],slots:[],work:0}))
   const bins=root.children.map((o,i)=>{
      const g=o.geometry
      const work=g.index.count+g.attributes.position.count*(o.userData.painted||o.userData.foliage?1:6)
      return {o,i,work}
   }).sort((a,b)=>b.work-a.work)
   for(const {i,o,work} of bins){
      const lane=lanes.reduce((a,b)=>a.work<=b.work?a:b)
      lane.children.push(o);lane.slots.push(i);lane.work+=work
   }
   const sorted=new Array(bins.length)
   function place(lane,group,parcels){
      lane.slots.forEach((slot,i)=>{
         root.children[slot]=group.children[i]
         sorted[slot]=parcels[i]
      })
   }
   const batches=ports.map(async(pipe,i)=>{
      const lane=lanes[i]
      pipe.postMessage(...pack(lane))
      const result=await receive(pipe)
      pipe.close()
      place(lane,recover(result),result.parcels)
   })
   const own=lanes[ports.length]
   place(own,own,finish(own))
   await Promise.all(batches)
   return sorted
}
onmessage=async({data})=>{
 try{
   if(data.task==='interior'){
      postMessage(...prebuild(data.room))
      close()
      return
   }
   if(data.task!=='city'){
      const wing=grow(data.task)
      const plants=wing.userData
      data.pipe.postMessage(...pack(wing))
      if(data.task==='canopy'||data.task==='dwellings'){
         const {job}=await receive(data.pipe)
         data.pipe.postMessage(...pack(gardenWing(data.task,job,plants)))
      }else if(data.task==='waters'){
         const ground=recover(await receive(data.pipe))
         data.pipe.postMessage(...pack(meadowWing(ground)))
      }
      // The street builder has delivered the balconies by now. Use its
      // idle interval while the other three workers finish planting.
      if(data.harbour)sendPort()
      const pieces=recover(await receive(data.pipe))
      const parcels=finish(pieces)
      const [result,buffers]=pack(pieces)
      result.parcels=parcels
      data.pipe.postMessage(result,buffers)
      data.pipe.close()
      close()
      return
   }
   const feeders=Object.entries(data.feeders)
   const version=data.harbour&&data.platform==='garden'&&typeof MODULE_WORKERS!=='undefined'&&
      MODULE_WORKERS&&self.location.pathname
   // Overlap I/O with construction, never wait on a slow storage provider.
   let cached,reading=!!version
   if(version)loadSurvey(version).then(walk=>{cached=walk;reading=false})
   const supply=feeders.map(async([key,port])=>[key,recover(await receive(port))])
   // While the quay is being finished the street and tree workers
   // have free time. Plant the window boxes, climbing flowers and
   // arboretum there. Their results have a separate turn on each pipe.
   function startGardens(jobs){
      const orders=Object.entries(jobs).map(async([key,job])=>{
         const pipe=data.feeders[key]
         pipe.postMessage({job})
         // The first delivery on this channel is the architecture.
         const i=feeders.findIndex(([name])=>name===key)
         await supply[i]
         return [key,recover(await receive(pipe))]
      })
      return Promise.all(orders).then(sides=>Object.fromEntries(sides))
   }
   // The water builder can tend the ground while the city builder places
   // the hedges. Copy just the sampling surfaces (not the full city).
   startGardens.ground=root=>{
      const pipe=data.feeders.waters
      const children=root.children.filter(m=>['bark','stem','bush','lawn'].includes(m.userData.surface))
      const [sample]=pack({children})
      for(const part of sample.pieces)part.attributes=part.attributes.filter(([key])=>
         key==='position'||key==='normal'||key==='index')
      pipe.postMessage(sample)
      return receive(pipe).then(recover)
   }
   const parallel=supply.length>0
   if(!parallel&&data.harbour)sendPort()
   const generator=construct(parallel,true,parallel?startGardens:null)
   let step=generator.next()
   while(!step.done){
      if(!step.value)step=generator.next(Object.fromEntries(await Promise.all(supply)))
      else if(step.value.then)step=generator.next(await step.value)
      else{
         postMessage({progress:step.value})
         // Parallel builders naturally yield at their transfer points.
         // A single builder would otherwise monopolise the worker until
         // after the survey, starving the IndexedDB and stream callbacks.
         if(!parallel&&reading)await new Promise(resume=>setTimeout(resume,0))
         step=generator.next()
      }
   }
   postMessage({progress:[81,'铺设石色']})
   const parcels=supply.length?await distribute(step.value,Object.values(data.feeders)):finish(step.value)
   const [result,buffers]=pack(step.value,nectar)
   result.parcels=parcels
   if(data.platform){
       postMessage({progress:[84,cached?'展开步道图':'铺设步道']})
       const chart=(berth,saved)=>{
          let entry
          if(saved){
             try{entry=survey(step.value,berth,saved).packet()}
             catch{cached=null}
          }
          entry??=survey(step.value,berth).packet()
          for(const t of [entry.fine,entry.wide])buffers.push(t.offsets.buffer,t.ids.buffer)
          if(entry.shore)buffers.push(entry.shore.buffer)
          return entry
       }
       result.walk=chart(data.platform==='dock',cached)
       // A descent may cross the high/low boundary in a single replay
       // tick. Prepare the receiving floor on the worker as well.
       if(!result.walk.berth){
          postMessage({progress:[86,'接通下城']})
          result.walk.dock=chart(true,cached?.dock)
       }
   }
   const saving=version&&!cached&&result.walk?.dock&&saveSurvey(version,result.walk)
   result.saving=!!saving
   postMessage(result,buffers)
   if(saving){await saving;close()}
 }catch(e){postMessage({failure:String(e.message)})}
}
