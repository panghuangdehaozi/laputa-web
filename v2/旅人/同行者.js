import {skyStone} from './苍光.js'
import * as T from 'three'
import {shaders,fitClass} from './衣纹.js'
import {lighter,seam} from './轻装.js'
import {player,tailor} from './players.js'

function assemble(boy){
 const cloth=LOOMS[+boy]
 const light=typeof cloth==='string'?Uint8Array.from(atob(cloth),c=>c.charCodeAt(0)):cloth
 const same=()=>lighter(tailor(boy),light)
 if(typeof Worker==='undefined')return Promise.resolve().then(same)
 return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(new Blob([WARDROBE],{type:'text/javascript'}))
    let worker,done=false
    const close=()=>{worker?.terminate();URL.revokeObjectURL(url);done=true}
    const fallback=()=>{if(!done){close();Promise.resolve().then(same).then(resolve,reject)}}
    try{
       worker=new Worker(url,{name:'Tailor'})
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
 return {uWalker:{value:new T.Vector4()},uGlide:{value:new T.Vector4()},uLSole:{value:v()},uRSole:{value:v()},uStrideInk:{value:null},uStepMatrix:{value:m()}}
}
// Both puppets use the same light atlas. The fast local pass contains only
// the active character. The large city maps stay cached while the feet move.
export function companions(scene,env,gl,rim,hi){
 const shine=skyStone(scene)
 const atlas=new T.WebGLRenderTarget(512,512,{
   depthTexture:new T.DepthTexture(512,512,T.UnsignedIntType),
   minFilter:T.NearestFilter,magFilter:T.NearestFilter
 })
 const stamp=new T.Scene(),sun=new T.OrthographicCamera(-1.18,1.18,1.18,-1.18,.2,7)
 const origin=v().set(0,.756,0),bias=m().makeScale(.5,.5,.5).setPosition(.5,.5,.5)
 const common={ownShade:{value:m()},castInk:{value:atlas.depthTexture},dayEnd:env.uHour,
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
    const uniforms={...extra,...common,gardenPose:{value:new T.Matrix4()},light:{value:v()},toLocal:{value:m()},
       paletteTex:{value:tex},district:{value:null},cityShade:{value:m()}}
    const root=new T.Group();root.scale.setScalar(.1);root.visible=false
    scene.add(root)
    const mesh=(parent,fragmentShader,options={})=>{
       const mat=new T.ShaderMaterial({vertexShader:shaders.sleeves,fragmentShader,uniforms,
          side:T.DoubleSide,defines:{PATTERN:1},...options})
       const o=new T.Mesh(g,mat);o.frustumCulled=false
       parent.add(o)
       return o
    }
    const surface=mesh(root,shaders.paints+outfit)
    const line=mesh(root,shaders.edges,{side:T.BackSide,defines:{PATTERN:1,LINES:1}})
    line.renderOrder=1
    const mask=mesh(stamp,'void main(){gl_FragColor=vec4(1.);}',{colorWrite:false})
    mask.visible=false
    surface.onBeforeRender=()=>{
       uniforms.district.value=rim.shadow.map?.texture??null
       uniforms.cityShade.value.multiplyMatrices(rim.shadow.matrix,root.matrixWorld)
    }
    return {link,nodes,root,mask,uniforms,surface,line,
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
             jobs=[gl.compileAsync(actor.root,sun,scene),gl.compileAsync(actor.mask,sun,stamp)]
          }finally{gl.setRenderTarget(before)}
          await Promise.all(jobs)
       }
       cache.set(boy,actor)
       return actor
    }).finally(()=>pending.delete(boy)))
    return pending.get(boy)
 }
 let active=null,crew=null
 function light(actor){
    actor.root.updateMatrixWorld(true)
    actor.uniforms.gardenPose.value.copy(actor.root.matrixWorld)
    actor.uniforms.toLocal.value.copy(actor.root.matrixWorld).invert()
    actor.uniforms.light.value.copy(env.uSun.value).transformDirection(actor.uniforms.toLocal.value)
 }
 function shadows(p,air=false){
    const u=p.uniforms
    origin.set(0,air?.451:.756,air?-.503:0)
    sun.position.copy(origin).addScaledVector(u.light.value,4)
    sun.lookAt(origin);sun.updateMatrixWorld()
    common.ownShade.value.multiplyMatrices(bias,sun.projectionMatrix).multiply(sun.matrixWorldInverse)
    if(!air){
       env.uStepMatrix.value.copy(common.ownShade.value).multiply(u.toLocal.value)
       env.uStrideInk.value=atlas.depthTexture
    }
    const refresh=gl.shadowMap.needsUpdate
    gl.shadowMap.needsUpdate=false
    gl.setRenderTarget(atlas)
    gl.render(stamp,sun)
    gl.setRenderTarget(null)
    gl.shadowMap.needsUpdate=refresh
 }
 function aboard(actors,plane){
    if(actors!==crew){
       if(crew)for(let p of crew){p.root.visible=false;p.mask.visible=false}
       crew=actors
    }
    if(!crew)return
    display(null)
    for(let p of actors){
       p.root.visible=true;p.mask.visible=true
       p.root.position.copy(plane.at)
       p.root.quaternion.copy(plane.rotation)
       light(p)
    }
    shadows(crew[0],true)
 }
 function display(data){
    shine(data)
    const p=data?.actor
    if(active&&active!==p){active.root.visible=false;active.mask.visible=false;active=null}
    if(!p){env.uWalker.value.w=0;return}
    active=p
    const {root}=p,at=data.poseAt||data.at
    root.visible=true;p.mask.visible=true
    root.position.copy(at)
    root.rotation.set(0,data.heading,0)
    light(p)
    env.uWalker.value.set(at.x,at.y,at.z,1+(data.rest?.weight||0))
    env.uGlide.value.set(Math.sin(data.heading),Math.cos(data.heading),data.speed,data.stone||0)
    for(let i=0;i<2;i++){
       const mark=p.footprints[i],out=i?env.uRSole:env.uLSole
       out.value.set(mark.x,mark.y,mark.z).applyMatrix4(root.matrixWorld)
    }
    shadows(p)
 }
 return {load,display,cache,aboard}
}
