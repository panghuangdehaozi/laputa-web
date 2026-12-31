import * as T from 'three'

// Query shader locations between draws. Doing this for the first time
// after a large geometry upload forces a round trip through the driver.
// Poll only with non-blocking completion queries on the pinned renderer.
export function programs(gl,start=0){
 return gl.extensions.has('KHR_parallel_shader_compile')?gl.info.programs.slice(start):[]
}
export function settle(pending){
 const end=performance.now()+2
 while(pending.length){
    const p=pending[0]
    if(!p.isReady())break
    pending.shift()
    p.getUniforms()
    if(performance.now()>=end)break
 }
}

function staging(gl){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera()
 const ink=new T.ShaderMaterial({
   vertexShader:'void main(){gl_Position=vec4(position,1.);}',
   fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
 })
 const tile=new T.WebGLRenderTarget(1,1)
 function draw(){
    const previous=gl.getRenderTarget(),refresh=gl.shadowMap?.needsUpdate
    try{
       gl.setRenderTarget(tile)
       gl.render(scene,eye)
    }finally{
       if(gl.shadowMap)gl.shadowMap.needsUpdate=refresh
       gl.setRenderTarget(previous)
    }
 }
 return {scene,ink,draw,dispose(){ink.dispose();tile.dispose()}}
}

// The passengers first enter view together as the camera cuts to the
// quay. Reserve a few separate moments of the wide shot for their five
// large buffers. A skip still takes the usual synchronous render path.
export function boardPassengers(gl,geometry){
 const steps=['position','index','normal','uv','color']
 let stage,copy,next=0
 function close(){
    // Only the proxy is temporary. The live mesh and ink lines share
    // the attributes, so detach them before disposing its binding state.
    copy.setIndex(null)
    for(const name of Object.keys(copy.attributes))copy.deleteAttribute(name)
    copy.dispose()
    stage.dispose()
    stage=copy=null
    next=steps.length
 }
 return state=>{
    if(next===steps.length)return
    if(!state.watching){
       if(stage)close()
       return
    }
    if(state.elapsed<state.wideUntil*(next+1)/(steps.length+1))return
    if(!stage){
       stage=staging(gl)
       copy=new T.BufferGeometry()
       copy.boundingSphere=geometry.boundingSphere
       copy.setDrawRange(0,0)
       const proxy=new T.Mesh(copy,stage.ink)
       proxy.frustumCulled=false
       stage.scene.add(proxy)
    }
    const name=steps[next++]
    if(name==='index')copy.setIndex(geometry.index)
    else copy.setAttribute(name,geometry.attributes[name])
    try{stage.draw()}catch(error){close();throw error}
    if(next===steps.length)close()
 }
}

// Binding a zero-count range uploads both vertex and index buffers
// without painting a triangle. Keep each range change synchronous and
// restore it before yielding, including during a lost WebGL context.
export async function uploadCity(gl,city,active=null){
 // During a moving tour there is time for only a small batch per frame.
 // A shared skinned mesh (e.g. a row of old keepers) needs binding once.
 const seen=new Set(),budget=(active?8:32)*1024*1024
 const stage=staging(gl),{scene,ink}=stage
 const ranges=[]
 function flush(){
    try{
       for(const [g] of ranges)g.setDrawRange(0,0)
       stage.draw()
    }finally{
       for(const [g,start,count] of ranges)g.setDrawRange(start,count)
       ranges.length=0
       scene.clear()
    }
 }
 try{
    let bytes=0
    for(const o of city.children){
       if(active&&!active())return false
       const g=o.geometry
       if(!g?.index||!o.visible||seen.has(g))continue
       seen.add(g)
       const copy=new T.Mesh(g,ink)
       copy.frustumCulled=false
       scene.add(copy)
       ranges.push([g,g.drawRange.start,g.drawRange.count])
       bytes+=g.index.array.byteLength
       for(const a of Object.values(g.attributes))bytes+=a.array.byteLength
       if(bytes>=budget){
          flush()
          if(document.hidden)return false
          bytes=0
          await new Promise(r=>setTimeout(r,active?24:0))
       }
    }
    if(ranges.length)flush()
    return true
 }finally{stage.dispose()}
}
