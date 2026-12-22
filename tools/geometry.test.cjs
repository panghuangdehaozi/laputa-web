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
  let harbour
  try{
    const model=await new Promise((resolve,reject)=>{
      function spawn(){
        const w=new Worker(source,{eval:true})
        crew.push(w)
        w.on('error',reject)
        w.on('message',data=>{
          if(data.failure)reject(Error(data.failure))
          if(data.port){
            const parts=data.port.pieces.map(p=>digest(p.name,p.data,p.box,...p.attributes.map(a=>a[1])))
            harbour={people:data.rows.length,source:digest(data.rows,parts)}
          }
          if(data.pieces)resolve(data)
        })
        return w
      }
      const master=spawn(),feeders={}
      if(parallel)for(const task of ['canopy','dwellings','waters']){
        const {port1,port2}=new MessageChannel()
        feeders[task]=port1
        spawn().postMessage({task,pipe:port2,harbour:task==='dwellings'},[port2])
      }
      master.postMessage({task:'city',feeders,platform:'garden',harbour:true},Object.values(feeders))
    })
    const {walk,parcels,flowers,pieces}=model
    assert.equal(harbour?.people,216,'The harbour must be ready before the geometry workers close')
    assert.equal(parcels.length,pieces.length)
    assert.ok(walk.count&&walk.dock?.count&&walk.dock.berth&&flowers.length)
    assert.ok(walk.dock.shore?.byteLength>0)
    // Compare all original buffers without retaining two cities in memory.
    return {
      pieces:pieces.map(({name,box,attributes,order,cast,receive})=>[name,digest(
        box,order,cast,receive,...attributes.map(([id,a,n,normalized,half])=>
          digest([id,a.constructor.name,a.length,n,normalized,half],a)))]),
      parcels:digest(parcels),flowers:digest(flowers),harbour,
      dockSection:digest(walk.dock.shore),
      walk:[walk,walk.dock].map(w=>digest(w.names,w.count,w.fine.ids,w.fine.offsets,w.wide.ids,w.wide.offsets))
    }
  }finally{await Promise.all(crew.map(w=>w.terminate()))}
}

test('Workers preserve city geometry, pigments, draw ranges, garden anchors and walkable surfaces',async()=>{
  const baseline=await city(false)
  assert.deepEqual(await city(true),baseline)
})

// A gate may be nested below a rotated wall sector. Check world-space
// clearance, all three sill rays and the separate volume kept for future rooms.
test('A rotated portal still detects a raised sill, an intruder and a blocked interior',()=>{
  const T=require('three')
  const {checkEntries}=require('../v2/构建.cjs').nodeFile('净空.js')
  const scene=new T.Group(),entries=new T.Group(),point=new T.Object3D()
  point.position.set(35,21,-6)
  point.rotation.y=.946
  point.userData={widthM:1.5,clearHeightM:2.25,depthM:3.2}
  point.name='Gate'
  entries.add(point)
  scene.add(entries)
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide})
  const sill=new T.Mesh(new T.BoxGeometry(.18,.016,.36,35,23,18),mat)
  sill.name='paving'
  const gate=new T.Group()
  gate.position.copy(point.position)
  gate.rotation.copy(point.rotation)
  sill.position.set(0,-.008,0)
  gate.add(sill)
  scene.add(gate)
  const obstacle=new T.Mesh(new T.BoxGeometry(.04,.08,.04,16,29,11),mat)
  obstacle.name='piece'
  gate.add(obstacle)
  const check=()=>checkEntries(scene,entries)
  obstacle.position.set(.122,.055,.019)
  assert.doesNotThrow(check)
  sill.position.y+=.001
  assert.throws(check,/Sill Gate/)
  sill.position.y-=.001
  obstacle.position.x=.084
  assert.throws(check,/Gate \/ piece/)
  obstacle.position.x=.312
  assert.doesNotThrow(check)
  scene.add(obstacle)
  obstacle.position.set(3,12.5,3)
  assert.throws(check,/Reserved volume/)
  obstacle.position.set(37,12,11)
  assert.doesNotThrow(check)
  assert.deepEqual(sill.geometry.drawRange,{start:0,count:Infinity})
})
