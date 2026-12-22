import {swardMaterial} from './草叶.js'
import {linkRig} from './航行/载具.js'
import {nectar} from './花境.js'
import * as T from 'three'
import {pigment} from './材质.js'
import {construct} from './模型.js'
import {painter} from './绘制.js'

import {recover,forDisplay} from './装箱.js'

async function sameThread(progress){
 const generator=construct()
 for(;;){
    const s=generator.next()
    if(s.done)return forDisplay(s.value)
    progress(...s.value)
    await new Promise(resolve=>requestAnimationFrame(resolve))
 }
}
export function assemble(progress,platform=null,parallel=navigator.hardwareConcurrency>=6&&(navigator.deviceMemory??8)>=6){
 if(typeof Worker==='undefined')return sameThread(progress)
 return new Promise((resolve,reject)=>{
   const link=URL.createObjectURL(new Blob([WORKSHOP],{type:'text/javascript'}))
   let ended=false
   const crew=[]
   function close(){
     ended=true;for(const worker of crew)worker.terminate()
     URL.revokeObjectURL(link)
   }
   function fallback(err){
     if(ended)return
     close()
     console.warn('建模线程已切换到兼容模式',String(err?.message||err?.data?.failure||err||''))
     if(parallel)assemble(progress,platform,false).then(resolve,reject)
     else sameThread(progress).then(resolve,reject)
   }
   function helper(task){
     const worker=new Worker(link,{name:'Laputa-'+task})
     crew.push(worker)
     worker.onerror=e=>{e.preventDefault();fallback(e)}
     worker.onmessageerror=fallback
     worker.onmessage=fallback
     return worker
   }
   try{
     const feeders={}
     const worker=helper('city')
     worker.onmessage=({data})=>{
        if(ended)return
        if(data.failure){fallback(data.failure);return}
        if(data.progress){progress(...data.progress);return}
        try{
           close()
           nectar.length=0
           if(data.flowers)nectar.push(...data.flowers)
           const model=pigment(recover(data),true)
           // Bind the parcel ranges to geometry while the order is still the
           // worker's. Rigging the keeper later replaces three children with
           // separate limbs and changes the order of all subsequent meshes.
           if(data.parcels){
             model.parcels=new WeakMap()
             data.parcels.forEach((part,i)=>{
               if(part)model.parcels.set(model.children[i].geometry,part)
             })
           }
           if(data.walk)model.walkIndex=data.walk
           resolve(model)
        }catch(err){reject(err)}
     }
     if(parallel&&typeof MessageChannel!=='undefined'){
        for(const task of ['canopy','dwellings','waters']){
           const {port1,port2}=new MessageChannel()
           feeders[task]=port1
           helper(task).postMessage({task,pipe:port2},[port2])
        }
     }
     worker.postMessage({task:'city',feeders,platform},Object.values(feeders))
   }catch(e){fallback(e)}
 })
}

// Compile the shared and specialized paints while the workers build the meshes.
// A frame in an empty target establishes the actual clipping and light counts.
export function prepare(gl,tex){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(60,1,.1,32)
 const plane=new T.Plane(new T.Vector3(0,1,0),512)
 const buffer=new T.WebGLRenderTarget(2,2)
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap
 gl.shadowMap.autoUpdate=false
 gl.clippingPlanes=[plane]
 gl.setRenderTarget(buffer)
 const lamps=[new T.DirectionalLight(),new T.DirectionalLight()]
 for(const o of lamps){
    o.castShadow=true;o.shadow.mapSize.set(8,8)
    scene.add(o,o.target)
 }
 scene.add(new T.HemisphereLight())
 gl.render(scene,eye)
 const g=new T.BoxGeometry(),a=new T.Group()
 scene.add(a)
 const surfaces=['wall','spray','bronze','ivory','bark','bush','lawn','lane','teak',
    'pool','corolla','deckLamp','enamel']
 const rig=!matchMedia('(pointer:coarse)').matches
 if(rig)surfaces.push('vessel')
 for(let surface of surfaces){
    const o=new T.Mesh(g)
    o.receiveShadow=o.castShadow=true
    o.userData={surface,foliage:surface==='spray'}
    a.add(o)
 }
 const sample={...tex,plan:tex.field,wood:tex.field,canopy:tex.field,fans:tex.field}
 pigment(a,true);painter(a,sample,{})
 if(rig)linkRig(a.children.at(-1))
 // Prepare the instanced lawn shader alongside the city. The same
 // signature is used by the first grass tile after taking a character.
 const lawn=new T.Mesh(g,swardMaterial(sample,{}).mat)
 lawn.receiveShadow=true
 a.add(lawn)
 return gl.compileAsync(scene,eye).then(()=>{
   gl.setRenderTarget(null)
   return ()=>{
     for(const o of a.children)o.material.dispose()
     g.dispose();buffer.dispose()
     for(const light of lamps)light.dispose()
   }
 },()=>{gl.setRenderTarget(null);buffer.dispose();return ()=>{}})
}