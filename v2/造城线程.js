import {nectar} from './花境.js'
import {pigment} from './材质.js'
import {construct,grow} from './模型.js'
import {districtsOf} from './分区.js'
import {survey} from './旅人/踏勘.js'
import {pack,recover,forDisplay} from './装箱.js'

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
   if(data.task!=='city'){
      data.pipe.postMessage(...pack(grow(data.task)))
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
   const supply=feeders.map(async([key,port])=>[key,recover(await receive(port))])
   const generator=construct(supply.length>0,true)
   let step=generator.next()
   while(!step.done){
      if(step.value){
         postMessage({progress:step.value})
         step=generator.next()
      }else step=generator.next(Object.fromEntries(await Promise.all(supply)))
   }
   postMessage({progress:[81,'铺设石色']})
   const parcels=supply.length?await distribute(step.value,Object.values(data.feeders)):finish(step.value)
   const [result,buffers]=pack(step.value,nectar)
   result.parcels=parcels
   if(data.platform){
       postMessage({progress:[84,'铺设步道']})
       const chart=berth=>{
          const entry=survey(step.value,berth).packet()
          for(const t of [entry.fine,entry.wide])buffers.push(t.offsets.buffer,t.ids.buffer)
          if(entry.shore)buffers.push(entry.shore.buffer)
          return entry
       }
       result.walk=chart(data.platform==='dock')
       // A descent may cross the high/low boundary in a single replay
       // tick. Prepare the receiving floor on the worker as well.
       if(!result.walk.berth)result.walk.dock=chart(true)
   }
   postMessage(result,buffers)
 }catch(e){postMessage({failure:String(e.message)})}
}