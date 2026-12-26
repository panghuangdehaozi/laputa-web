import {tailor} from './players.js'
import {lighter} from './轻装.js'
self.onmessage=({data:{boy,ao}})=>{
   const packet=lighter(tailor(boy),ao)
   const buffers=[packet.index.buffer,packet.shadow.buffer,...Object.values(packet.attributes).map(x=>x[0].buffer)]
   postMessage({boy,packet},buffers)
}
