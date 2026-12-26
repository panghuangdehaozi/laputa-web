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

// Binding a zero-count range uploads both vertex and index buffers
// without painting a triangle. Keep each range change synchronous and
// restore it before yielding, including during a lost WebGL context.
export async function uploadCity(gl,city){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera()
 const ink=new T.ShaderMaterial({
   vertexShader:'void main(){gl_Position=vec4(position,1.);}',
   fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
 })
 const tile=new T.WebGLRenderTarget(1,1)
 const ranges=[]
 function flush(){
    const previous=gl.getRenderTarget()
    try{
       for(const [g] of ranges)g.setDrawRange(0,0)
       gl.setRenderTarget(tile)
       gl.render(scene,eye)
    }finally{
       gl.setRenderTarget(previous)
       for(const [g,start,count] of ranges)g.setDrawRange(start,count)
       ranges.length=0
       scene.clear()
    }
 }
 try{
    let bytes=0
    for(const o of city.children){
       const g=o.geometry
       if(!g?.index||!o.visible)continue
       const copy=new T.Mesh(g,ink)
       copy.frustumCulled=false
       scene.add(copy)
       ranges.push([g,g.drawRange.start,g.drawRange.count])
       bytes+=g.index.array.byteLength
       for(const a of Object.values(g.attributes))bytes+=a.array.byteLength
       if(bytes>=32*1024*1024){
          flush()
          if(document.hidden)return
          bytes=0
          await new Promise(r=>setTimeout(r,0))
       }
    }
    if(ranges.length)flush()
 }finally{ink.dispose();tile.dispose()}
}
