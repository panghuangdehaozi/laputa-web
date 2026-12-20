import {nectar} from './花境.js'
import {construct,grow} from './模型.js'
import {districtsOf} from './分区.js'
import {survey} from './旅人/踏勘.js'
import {pack,recover,forDisplay} from './装箱.js'

const receive=p=>new Promise((resolve,reject)=>{
 p.onmessage=({data})=>{resolve(data);p.close()}
 p.onmessageerror=()=>reject(Error('Local geometry transfer failed'))
})
onmessage=async({data})=>{
 try{
   if(data.task!=='city'){
      data.pipe.postMessage(...pack(grow(data.task)))
      data.pipe.close()
      close()
      return
   }
   const feeders=Object.entries(data.feeders)
   const supply=feeders.map(async([key,port])=>[key,recover(await receive(port))])
   const generator=construct(supply.length>0)
   let step=generator.next()
   while(!step.done){
      if(step.value){
         postMessage({progress:step.value})
         step=generator.next()
      }else step=generator.next(Object.fromEntries(await Promise.all(supply)))
   }
   const parcels=districtsOf(step.value)
   const [result,buffers]=pack(forDisplay(step.value),nectar)
   result.parcels=parcels
   if(data.platform){
       postMessage({progress:[84,'铺设步道']})
       const chart=survey(step.value,data.platform==='dock').packet()
       for(const t of [chart.fine,chart.wide])buffers.push(t.offsets.buffer,t.ids.buffer)
       result.walk=chart
   }
   postMessage(result,buffers)
 }catch(e){postMessage({failure:String(e.message)})}
}