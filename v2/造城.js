import {swardMaterial} from './草叶.js'
import {linkRig} from './航行/载具.js'
import {nectar} from './花境.js'
import * as T from 'three'
import {pigment} from './材质.js'
import {construct} from './模型.js'
import {painter} from './绘制.js'

import {recover,forDisplay} from './装箱.js'
import {workshopScript} from './线程.js'
import {greet} from './港客.js'

async function sameThread(progress){
 const generator=construct()
 for(;;){
    const s=generator.next()
    if(s.done)return forDisplay(s.value)
    progress(...s.value)
    await new Promise(resolve=>requestAnimationFrame(resolve))
 }
}
function concurrency(){
 const capacity=Math.min(navigator.hardwareConcurrency??2,navigator.deviceMemory??8)
 return capacity>=6?true:capacity>=4?'paired':false
}
export function assemble(progress,platform=null,parallel=concurrency(),harbour=false,water,atlas=null){
 if(typeof Worker==='undefined')return sameThread(progress)
 return new Promise((resolve,reject)=>{
   const link=workshopScript(WORKSHOP)
   let ended=false,port=null
   const crew=[]
   function cancel(){close();resolve(null)}
   if(harbour)document.addEventListener('voyage-end',cancel,{once:true})
   function close(finishing=null){
     ended=true
     if(harbour)document.removeEventListener('voyage-end',cancel)
     for(const worker of crew){
        if(worker===finishing){
           // The model has already been transferred. The city worker
           // closes itself as soon as its optional local write completes.
           worker.onerror=worker.onmessageerror=worker.onmessage=null
        }else worker.terminate()
     }
     crew.length=0
     link.close()
   }
   function fallback(err){
     if(ended)return
     close()
     console.warn('建模线程已切换到兼容模式',String(err?.message||err?.data?.failure||err||''))
     if(parallel)assemble(progress,platform,false,harbour,water).then(resolve,reject)
     else sameThread(progress).then(resolve,reject)
   }
   // The harbour usually arrives well before the city. Prepare its
   // rig and contact atlas in that gap, before lighting and terrain
   // compete for the first interactive frame on the UI thread.
   function receivePort({port:pieces,rows}){
     try{port=greet(pigment(recover(pieces),true),rows)}
     catch(err){close();reject(err)}
   }
   function helper(task){
     const worker=link.create('Laputa-'+task)
     crew.push(worker)
     worker.onerror=e=>{e.preventDefault();fallback(e)}
     worker.onmessageerror=fallback
     worker.onmessage=({data})=>{
        if(ended)return
        if(data.water)water(data.water)
        else if(data.port)receivePort(data)
        else if(data.overview)atlas.accept(data.overview)
        else if(data.dials)atlas.dials=data.dials
        else fallback(data.failure)
     }
     return worker
   }
   try{
     const feeders={},paired=parallel==='paired'&&typeof MessageChannel!=='undefined'
     const worker=helper('city')
     worker.onmessage=({data})=>{
        if(ended)return
        if(data.failure){fallback(data.failure);return}
        if(data.water){water(data.water);return}
        if(data.port){receivePort(data);return}
        if(data.progress){progress(...data.progress);return}
        try{
           close(data.saving?worker:null)
           nectar.length=0
           if(data.flowers)nectar.push(...data.flowers)
           const model=pigment(recover(data,{privatePaint:true}),true)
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
           if(data.wash)model.wash=data.wash
           if(port)model.harbour=port
           resolve(model)
        }catch(err){reject(err)}
     }
     if(parallel&&typeof MessageChannel!=='undefined'){
        // On four-core devices share one helper among the three independent
        // garden jobs. Keep a separate pipe per job for the return trip.
        const shared=paired&&helper('gardens')
        for(const task of ['waters','canopy','dwellings']){
           const {port1,port2}=new MessageChannel()
           feeders[task]=port1
           const runner=shared||helper(task)
           const berth=harbour&&task==='dwellings'
           const overview=berth&&!paired?atlas?.pageSize():undefined
           runner.postMessage({task,pipe:port2,paired,harbour:berth,overview,water:!!water&&task==='waters'},[port2])
        }
     }
     worker.postMessage({task:'city',feeders,platform,harbour,paired,water:!!water&&!feeders.waters},Object.values(feeders))
   }catch(e){fallback(e)}
 })
}

// Compile the shared and specialized paints while the workers build the meshes.
// A frame in an empty target establishes the actual clipping and light counts.
export function prepare(gl,tex,env){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(60,1,.1,32)
 const plane=new T.Plane(new T.Vector3(0,1,0),512)
 const buffer=new T.WebGLRenderTarget(2,2)
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap
 gl.shadowMap.autoUpdate=false
 gl.setRenderTarget(buffer)
 const lamps=[new T.DirectionalLight(),new T.DirectionalLight()]
 for(const o of lamps){
    o.castShadow=true;o.shadow.mapSize.set(8,8)
    scene.add(o,o.target)
 }
 scene.add(new T.HemisphereLight())
 const g=new T.BoxGeometry(),a=new T.Group()
 // Shadow casters do not see the water clipping plane. Compile both
 // the solid and leaf cutout depth variants before enabling it.
 const depths=[0,.41].map(alphaTest=>new T.MeshDepthMaterial({
    map:tex.field,side:T.DoubleSide,depthPacking:T.RGBADepthPacking,alphaTest
 }))
 gl.compile(new T.Mesh(g,depths),eye,scene)
 gl.clippingPlanes=[plane]
 gl.render(scene,eye)
 scene.add(a)
 // Shore leaves and petals react to the six animals. Their vertex
 // signatures differ from the ordinary bush and water programs.
 const surfaces=['wall','spray','bronze','ivory','bark','bush','lawn','lane','teak',
    'pool','corolla','deckLamp','enamel','petal','frond']
 const rig=typeof PAGES!=='undefined'&&PAGES||!matchMedia('(pointer:coarse)').matches
 if(rig)surfaces.push('vessel')
 for(let surface of surfaces){
    const o=new T.Mesh(g)
    o.receiveShadow=o.castShadow=true
    o.userData={surface,foliage:surface==='spray'}
    a.add(o)
 }
 const sample={...tex,plan:tex.field,wood:tex.field,canopy:tex.field,fans:tex.field}
 pigment(a,true);painter(a,sample,env)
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
     for(const m of depths)m.dispose()
     g.dispose();buffer.dispose()
     for(const light of lamps)light.dispose()
   }
 },()=>{gl.setRenderTarget(null);buffer.dispose();return ()=>{}})
}
