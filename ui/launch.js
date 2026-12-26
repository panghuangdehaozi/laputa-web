import {Vector3} from 'three'
import {run} from '../v2/展台.js'
import {paintTexture} from '../v2/绘制.js'
import {predictLight} from '../v2/云纹.js'
import {basins as oldCanals,level} from '../v3/水系.js'
import {orchestra,soundtrack} from '../src/soundscape.js'

// Use the existing Pages loader and the existing local arrangement. Only
// compressed inputs cross the network. The scene and rigs are built locally.
const voyage=window.voyage
const blobs=new Set()
const release=()=>{for(const url of blobs)URL.revokeObjectURL(url);blobs.clear()}

async function unpack(bytes){
  if(!globalThis.DecompressionStream)throw Error('请更新浏览器后重试')
  const raw=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(raw).arrayBuffer())
}

const audioEye=new Vector3(),source=new Vector3()
const keepers={family:[]}
const basins=[{x:17.3,z:19.65,r:4.5},{x:24.35,z:-5.24,r:4.1},{x:20.2,z:-14,r:3.45}]
for(const {x,z,r} of oldCanals)basins.push({x,z,r})
const falls=[]
function soundscape(sound){
  const listener={position:audioEye,matrixWorld:null}
  let flight=null,onFoot=false
  const craft={root:{position:source},status:()=>flight}
  return (dt,t,walking,cam,nav,traveller,climate,exposure)=>{
    if(onFoot!==walking){onFoot=walking;sound.setAmbienceScale(walking?.15:1)}
    // The new scene uses decametres. Keep the original engine distances
    // and velocities in metres while anchoring the pools to their new sites.
    const mode=walking?'walk':nav.mode
    listener.matrixWorld=cam.matrixWorld
    audioEye.copy(cam.position)
    audioEye.y=30.911+(audioEye.y-32.079)*2.8
    source.copy(nav.plane.at).sub(cam.position).multiplyScalar(10).add(audioEye)
    flight=walking||nav.plane.parked?null:{phase:nav.plane.phase,speed:nav.speed*10}
    const submerged=(walking?traveller?.gaze:nav.diving)?Math.min(1,Math.max(0,(level-cam.position.y+.05)*3.6)):0
    const room=walking&&traveller?.nav?.room
    const outside=room?room==='grove'?.21:0:exposure===0?audioEye.y<12?0:.29:1
    sound.tick({dt,t,mode,submerged,climate,outside,cam:listener,craft,keepers,basins,falls,boarding:walking?null:nav.plane.board})
  }
}

if(voyage){
  document.addEventListener('voyage-end',release,{once:true})
  voyage.assets=voyage.load(async(key,bytes,entry)=>{
    if(key==='theme'){
      voyage.sound=orchestra(await soundtrack(bytes))
      voyage.tick=soundscape(voyage.sound)
    }else if(key==='banks'||key==='tufts'||key==='towers'){
      WEATHER[key]=entry?.predicted?{predicted:bytes}:bytes
    }else if(key==='aoA'||key==='aoB'){
      const ao=await unpack(bytes)
      LOOMS[key==='aoA'?0:1]=entry?.predicted?predictLight(ao):ao
    }else{
      const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
      blobs.add(url)
      try{IMAGES[key]=await paintTexture(key,url)}
      finally{URL.revokeObjectURL(url);blobs.delete(url)}
    }
  })
  Promise.all([voyage.assets,run()]).then(release,error=>{
    release()
    console.error(error)
    voyage.fail('城市没有载入完整，请使用支持 WebGL 2 的浏览器并重新加载。')
  })
}
