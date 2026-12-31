import {level,reservoir} from '../../v3/水系.js'
import {skyStone} from './苍光.js'
import * as T from 'three'
import {shaders,fitClass} from './衣纹.js'
import {lighter,seam} from './轻装.js'
import {player,tailor} from './players.js'
import {workshopScript} from '../线程.js'

function assemble(boy){
 const cloth=LOOMS[+boy]
 const light=typeof cloth==='string'?Uint8Array.from(atob(cloth),c=>c.charCodeAt(0)):cloth
 const same=()=>lighter(tailor(boy),light)
 if(typeof Worker==='undefined')return Promise.resolve().then(same)
 return new Promise((resolve,reject)=>{
    const script=workshopScript(WARDROBE)
    let worker,done=false
    const close=()=>{worker?.terminate();script.close();done=true}
    const fallback=()=>{if(!done){close();Promise.resolve().then(same).then(resolve,reject)}}
    try{
       worker=script.create('Tailor')
       worker.onerror=e=>{e.preventDefault();fallback()}
       worker.onmessageerror=fallback
       worker.onmessage=({data})=>{if(!done){close();resolve(data.packet)}}
       worker.postMessage({boy,ao:light})
    }catch{fallback()}
 })
}
// Start fitting while the city geometry is still in the other workers.
const patternQueue=new Map()
export function cutCloth(boy){
 if(!patternQueue.has(boy)){
    const job=assemble(boy)
    patternQueue.set(boy,job)
    job.catch(()=>{if(patternQueue.get(boy)===job)patternQueue.delete(boy)})
 }
 return patternQueue.get(boy)
}
const v=()=>new T.Vector3(),m=()=>new T.Matrix4()
export function shadowKit(){
 return {uScull:{value:new T.Vector4()},uMateScull:{value:new T.Vector4()},uWalker:{value:new T.Vector4()},uGlide:{value:new T.Vector4()},uPendant:{value:new T.Vector4()},uLSole:{value:v()},uRSole:{value:v()},
    uCompanion:{value:new T.Vector4()},uCompanionL:{value:v()},uCompanionR:{value:v()},uCompanionGlide:{value:new T.Vector4()},uStrideInk:{value:null},uStepMatrix:{value:m()},uMateMatrix:{value:m()}}
}
// One sampler and two scissored tiles. A walking partner has an independent
// depth stamp even when a stationary leader reuses the left half. Flight
// still draws both seats into a single common projection.
export function companions(scene,env,gl,rim,hi){
 const shine=skyStone(scene),jewelWorld=v()
 // A seated companion must not sample the walking actor's local shadow.
 const unshadowed=m().makeScale(0,0,0).setPosition(0,0,-1)
 const partner=m(),atlas=new T.WebGLRenderTarget(1024,512,{
   depthTexture:new T.DepthTexture(1024,512,T.UnsignedIntType),
   minFilter:T.NearestFilter,magFilter:T.NearestFilter
 })
 atlas.scissorTest=true
 const stamp=new T.Scene(),sun=new T.OrthographicCamera(-1.18,1.18,1.18,-1.18,.2,7)
 const origin=v().set(0,.756,0),bias=m().makeScale(.5,.5,.5).setPosition(.5,.5,.5)
 const common={ownShade:{value:m()},castInk:{value:atlas.depthTexture},dayEnd:env.uHour,roomLight:env.uRoom||{value:0},
   writing:env.uWriting||{value:new T.Vector4()},
   stillAir:env.uStill||{value:0},
   sunDirection:env.uSun,leafField:env.leafField||{value:null},sunTime:env.uTime||{value:0},upperLeaves:env.uTree||{value:0}}
 const cache=new Map(),pending=new Map()
 function make({body,joints},{outfit,extra}){
    const palette=new Float32Array(joints.length*16),g=body.geometry
    const tex=new T.DataTexture(palette,4,joints.length,T.RGBAFormat,T.FloatType)
    const link={},nodes=[]
    for(const {name,parent,pt} of joints){
       const o=new T.Object3D()
       o.name=name;nodes.push(o);link[name]=o;o.position.set(...pt)
       if(parent!==-1)link[parent].add(o)
    }
    const indices=g.attributes.links,classes=joints.map(fitClass)
    const key=new T.BufferAttribute(new Float32Array(indices.count),1)
    const sel=new T.BufferAttribute(new Float32Array(indices.count*2),2)
    const offsets=nodes.map(n=>n.getWorldPosition(v()))
    for(let i=0;i<indices.count;i++){
       const j=indices.getX(i),pt=offsets[j]
       key.setX(i,classes[j]);sel.setXY(i,pt.x,pt.y)
    }
    g.setAttribute('fitPart',key);g.setAttribute('selvage',sel)
    // A 2.36 m stamp covers at most 512 texels. Its maximum geometric
    // error is below half a texel. Only the index buffer changes.
    let coarse=g
    if(body.shadow){
       coarse=new T.BufferGeometry()
       for(const [key,a] of Object.entries(g.attributes))coarse.setAttribute(key,a)
       coarse.setIndex(new T.BufferAttribute(body.shadow,1))
    }
    const uniforms={...extra,...common,ownShade:{value:common.ownShade.value},shadowTile:{value:0},gardenPose:{value:new T.Matrix4()},light:{value:v()},toLocal:{value:m()},
       paletteTex:{value:tex},district:{value:null},cityShade:{value:m()},wetness:{value:new T.Vector3()}}
    const root=new T.Group();root.scale.setScalar(.1);root.visible=false
    scene.add(root)
    const boarding=new T.Sphere(v(),4.5),walking=new T.Sphere(v().set(0,.736,0),1.79)
    const mesh=(parent,fragmentShader,options={})=>{
       const mat=new T.ShaderMaterial({vertexShader:shaders.sleeves,fragmentShader,uniforms,
          side:T.DoubleSide,clipping:parent===root,defines:{PATTERN:1},...options})
       const o=new T.Mesh(g,mat)
       // Pose textures can move the crew off the centre of the gondola.
       // Include the full boarding reach. The local sole stamp has its
       // own coordinates and must stay independent of camera culling.
       if(parent===root)o.boundingSphere=boarding
       else o.frustumCulled=false
       parent.add(o)
       return o
    }
    const surface=mesh(root,shaders.paints+outfit)
    const line=mesh(root,shaders.edges,{side:T.BackSide,defines:{PATTERN:1,LINES:1}})
    line.renderOrder=1
    const mask=mesh(stamp,'void main(){gl_FragColor=vec4(1.);}',{colorWrite:false})
    mask.geometry=coarse
    mask.visible=false
    surface.onBeforeRender=()=>{
       uniforms.district.value=rim.shadow.map?.texture??null
       if(rim.castShadow&&!common.roomLight.value)uniforms.cityShade.value.multiplyMatrices(rim.shadow.matrix,root.matrixWorld)
       else uniforms.cityShade.value.makeScale(0,0,0) // Outside townLight's shadow bounds.
    }
    return {link,nodes,root,mask,uniforms,surface,line,
       fit(pixels,aboard){
          // Keep outline and fabric on the same knots. Two cutoffs
          // prevent repeated changes while the camera gently follows.
          const far=pixels<(surface.geometry===coarse?191:157)
          surface.geometry=line.geometry=far?coarse:g
          surface.boundingSphere=line.boundingSphere=aboard?boarding:walking
       },
       footprints:[new T.Vector4(),new T.Vector4()],
       refresh(){
          link.root.updateMatrixWorld(true)
          for(let i=0;i<nodes.length;i++)palette.set(nodes[i].matrixWorld.elements,16*i)
          tex.needsUpdate=true
       }}
 }
 function load(boy){
    boy=!!boy
    if(cache.has(boy))return Promise.resolve(cache.get(boy))
    if(!pending.has(boy))pending.set(boy,cutCloth(boy).then(async packet=>{
       patternQueue.delete(boy)
       const actor=player({make},boy,null,seam(packet))
       // Warm both material variants while the album is still visible.
       // The silhouette uses the same light count as the city. The sole
       // shadow uses its own empty scene and a depth-only target.
       if(gl.compileAsync&&gl.extensions.has('KHR_parallel_shader_compile')){
          const before=gl.getRenderTarget()
          let jobs
          try{
             gl.setRenderTarget(atlas)
             // The cast is a group. Its parent owns the two shadow lights.
             // Warming against the group alone compiles an unused unlit variant.
             const lit=scene.parent?.isScene?scene.parent:scene
             jobs=[gl.compileAsync(actor.root,sun,lit),gl.compileAsync(actor.mask,sun,stamp)]
          }finally{gl.setRenderTarget(before)}
          await Promise.all(jobs)
       }
       cache.set(boy,actor)
       return actor
    }).finally(()=>pending.delete(boy)))
    return pending.get(boy)
 }
 let active=null,crew=null,stillActor=null
 const lastLight=v()
 function setQuality(size,particleScale){
    shine.setQuality(particleScale)
    if(atlas.height===size)return
    atlas.setSize(2*size,size)
    stillActor=null
 }
 let eye,pixelScale=0
 const look=v(),offset=v()
 function lens(cam,h){
    eye=cam
    look.set(0,0,-1).applyQuaternion(cam.quaternion)
    pixelScale=.05*h*Math.abs(cam.projectionMatrix.elements[5])
 }
 function light(actor,aboard=false){
    // Use the nearest plausible part of the body. A close camera or
    // a large print keeps the original full-resolution surface.
    const d=eye?.isPerspectiveCamera?
       offset.copy(actor.root.position).sub(eye.position).dot(look)-(aboard?.232:.127):1
    actor.fit(eye?pixelScale/Math.max(.001,d):Infinity,aboard)
    actor.root.updateMatrixWorld(true)
    actor.uniforms.gardenPose.value.copy(actor.root.matrixWorld)
    actor.uniforms.toLocal.value.copy(actor.root.matrixWorld).invert()
    actor.uniforms.light.value.copy(env.uSun.value).transformDirection(actor.uniforms.toLocal.value)
 }
 function shadows(p,air=false,mate=false){
    const u=p.uniforms,local=u.ownShade.value
    origin.set(0,air?.451:.756,air?-.503:0)
    sun.position.copy(origin).addScaledVector(u.light.value,4)
    sun.lookAt(origin);sun.updateMatrixWorld()
    local.multiplyMatrices(bias,sun.projectionMatrix).multiply(sun.matrixWorldInverse)
    if(!air){
       const tile=mate?env.uMateMatrix:env.uStepMatrix
       tile.value.copy(local).multiply(u.toLocal.value)
       env.uStrideInk.value=atlas.depthTexture
    }
    const size=atlas.height,refresh=gl.shadowMap.needsUpdate
    const prior=gl.getRenderTarget(),auto=gl.autoClear
    atlas.viewport.set(mate?size:0,0,size,size)
    atlas.scissor.copy(atlas.viewport)
    try{
       gl.shadowMap.needsUpdate=false
       gl.autoClear=true
       gl.setRenderTarget(atlas)
       gl.render(stamp,sun)
    }finally{
       gl.setRenderTarget(prior)
       gl.autoClear=auto
       gl.shadowMap.needsUpdate=refresh
    }
 }
 function aboard(actors,plane,excludeActor){
    if(actors!==crew){
       if(crew)for(const p of crew){
          if(p!==active){p.root.visible=false;p.mask.visible=false}
       }
       crew=actors
    }
    if(!crew)return
    if(!excludeActor)display(null)
    // On a character swap the previous walker is now a passenger. Relinquish
    // that root before display() can hide it, and reserve the atlas for walking.
    if(active&&active!==excludeActor)active=null
    for(const p of actors){
       if(p===excludeActor)continue
       p.root.visible=true;p.mask.visible=!excludeActor
       p.uniforms.wetness.value.set(0,0,0)
       p.uniforms.ownShade.value=excludeActor?unshadowed:common.ownShade.value
       p.uniforms.shadowTile.value=0
       p.root.position.copy(plane.at)
       p.root.quaternion.copy(plane.rotation)
       light(p,true)
    }
    if(!excludeActor)shadows(crew[0],true)
 }
 const port=v(),starboard=v()
 function damp(p,data){
    const {x,y,z}=data.at
    const submerged=y<level&&y>level-.119&&reservoir(x,z,.04)
    p.uniforms.wetness.value.set(data.wetness||0,data.soak??.38,submerged?10*(level-y):0)
 }
 function footing(p,data,where,left,right,glide,scull){
    const at=data.poseAt||data.at
    where.value.set(at.x,at.y,at.z,1+(data.rest?.weight||0))
    // The palette is in metres relative to the actor, while the
    // pool shader runs in world coordinates. Keep separate strokes
    // so a change of lead never borrows the other child's splash.
    if(data.swim>.01){
       port.setFromMatrixPosition(p.link['hand-1'].matrixWorld).applyMatrix4(p.root.matrixWorld)
       starboard.setFromMatrixPosition(p.link.hand1.matrixWorld).applyMatrix4(p.root.matrixWorld)
       scull.value.set(port.x,port.z,starboard.x,starboard.z)
    }else scull.value.set(100,100,100,100)
    const leap=data.leap?.stage==='air'?data.leap:null
    const vx=leap?.speedX??0,vz=leap?.speedZ??0
    const speed=Math.hypot(vx,vz)
    glide.value.set(speed>.15?vx/speed:Math.sin(data.heading),
       speed>.15?vz/speed:Math.cos(data.heading),leap?speed:data.speed*data.swim||0,data.stone||0)
    for(let i=0;i<2;i++){
       const mark=p.footprints[i],out=i?right:left
       out.value.set(mark.x,mark.y,mark.z).applyMatrix4(p.root.matrixWorld)
    }
 }
 function display(data,dt){
    const p=data?.actor
    if(active&&active!==p){active.root.visible=false;active.mask.visible=false;active=null}
    if(!p){stillActor=null;env.uWalker.value.w=env.uPendant.value.w=0;shine(null);return}
    active=p
    const {root}=p,at=data.poseAt||data.at
    damp(p,data)
    root.visible=true;p.mask.visible=true
    p.uniforms.ownShade.value=common.ownShade.value
    p.uniforms.shadowTile.value=0
    root.position.copy(at)
    root.rotation.set(0,data.heading,0)
    light(p)
    footing(p,data,env.uWalker,env.uLSole,env.uRSole,env.uGlide,env.uScull)
    const leap=data.leap?.stage==='air'?data.leap:null
    const vx=leap?.speedX??0,vy=leap?.velocity??0,vz=leap?.speedZ??0
    root.localToWorld(jewelWorld.copy(p.uniforms.jewel.value))
    env.uPendant.value.copy(jewelWorld)
    env.uPendant.value.w=p.uniforms.rising.value.w
    shine(data,jewelWorld,dt,vx,vy,vz,data.twist||0,!!data.hurry)
    const still=!data.active&&!data.leap&&!data.rest&&!(data.swim>.001)&&(data.stone||0)<.01
    if(still&&stillActor===p&&lastLight.equals(p.uniforms.light.value)){
       // Translation changes the footprint transform but not the local depth map.
       env.uStepMatrix.value.copy(common.ownShade.value).multiply(p.uniforms.toLocal.value)
       return
    }
    shadows(p)
    stillActor=still?p:null
    lastLight.copy(p.uniforms.light.value)
 }
 let guest
 function accompany(data){
    const p=data?.actor
    if(guest&&guest!==p&&guest!==active)guest.root.visible=guest.mask.visible=false
    guest=p
    if(!p||p===active){env.uCompanion.value.w=0;return}
    p.mask.visible=false
    p.root.visible=true
    p.uniforms.ownShade.value=active?partner:unshadowed
    p.uniforms.shadowTile.value=1
    damp(p,data)
    p.root.position.copy(data.poseAt||data.at)
    p.root.rotation.set(0,data.heading,0)
    light(p)
    footing(p,data,env.uCompanion,env.uCompanionL,env.uCompanionR,env.uCompanionGlide,env.uMateScull)
    if(active){
       active.mask.visible=false
       p.mask.visible=true
       try{shadows(p,false,true)}
       finally{active.mask.visible=true;p.mask.visible=false}
    }
 }
 return {load,display,cache,aboard,accompany,setQuality,lens}
}
