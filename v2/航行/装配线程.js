import {panels} from './蒙皮.js'
onmessage=()=>{
 const packet=panels()
 postMessage(packet,packet.parts.flatMap(p=>[p.a,p.b,p.color,p.joint,p.uv,p.index].map(a=>a.buffer)))
}
