'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {Worker,MessageChannel}=require('node:worker_threads')
const {join}=require('node:path')
const {buildSync}=require('esbuild')

// Exercise the real transfer lists. A mock that copies buffers can hide a
// detached vertex array or a lost attachment point in a different worker.
const bridge=`
 const {parentPort}=require('node:worker_threads')
 globalThis.self=globalThis
 globalThis.postMessage=(value,list)=>parentPort.postMessage(value,list)
 globalThis.close=()=>parentPort.close()
 globalThis.onmessage=null
 parentPort.on('message',data=>onmessage({data}))
`
const source=bridge+buildSync({entryPoints:[join(__dirname,'../v2/造城线程.js')],
    bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text
function digest(...values){
  const hash=createHash('sha256')
  for(const v of values)hash.update(ArrayBuffer.isView(v)?v:JSON.stringify(v))
  return hash.digest('hex')
}
async function city(parallel){
  const crew=[]
  try{
    const model=await new Promise((resolve,reject)=>{
      function spawn(){
        const w=new Worker(source,{eval:true})
        crew.push(w)
        w.on('error',reject)
        w.on('message',data=>{
          if(data.failure)reject(Error(data.failure))
          if(data.pieces)resolve(data)
        })
        return w
      }
      const master=spawn(),feeders={}
      if(parallel)for(const task of ['canopy','dwellings','waters']){
        const {port1,port2}=new MessageChannel()
        feeders[task]=port1
        spawn().postMessage({task,pipe:port2},[port2])
      }
      master.postMessage({task:'city',feeders,platform:'garden'},Object.values(feeders))
    })
    const {walk,parcels,flowers,pieces}=model
    assert.equal(parcels.length,pieces.length)
    assert.ok(walk.count&&walk.dock?.count&&walk.dock.berth&&flowers.length)
    assert.ok(walk.dock.shore?.byteLength>0)
    // Compare all original buffers without retaining two cities in memory.
    return {
      pieces:pieces.map(({name,box,attributes,order,cast,receive})=>[name,digest(
        box,order,cast,receive,...attributes.map(([id,a,n,normalized,half])=>
          digest([id,a.constructor.name,a.length,n,normalized,half],a)))]),
      parcels:digest(parcels),flowers:digest(flowers),
      dockSection:digest(walk.dock.shore),
      walk:[walk,walk.dock].map(w=>digest(w.names,w.count,w.fine.ids,w.fine.offsets,w.wide.ids,w.wide.offsets))
    }
  }finally{await Promise.all(crew.map(w=>w.terminate()))}
}

test('Workers preserve city geometry, pigments, draw ranges, garden anchors and walkable surfaces',async()=>{
  const baseline=await city(false)
  assert.deepEqual(await city(true),baseline)
})
