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
  let harbour,water
  try{
    const model=await new Promise((resolve,reject)=>{
      function spawn(){
        const w=new Worker(source,{eval:true})
        crew.push(w)
        w.on('error',reject)
        w.on('message',data=>{
          if(data.failure)reject(Error(data.failure))
          if(data.water)water=data.water
          if(data.port){
            const parts=data.port.pieces.map(p=>digest(p.name,p.data,p.box,...p.attributes.map(a=>a[1])))
            harbour={people:data.rows.length,source:digest(data.rows,parts)}
          }
          if(data.pieces)resolve(data)
        })
        return w
      }
      const master=spawn(),feeders={},paired=parallel==='paired',shared=paired&&spawn()
      if(parallel)for(const task of ['waters','canopy','dwellings']){
        const {port1,port2}=new MessageChannel()
        feeders[task]=port1
        const worker=shared||spawn()
        worker.postMessage({task,pipe:port2,paired,harbour:task==='dwellings',water:task==='waters'},[port2])
      }
      master.postMessage({task:'city',feeders,paired,platform:'garden',harbour:true,water:!parallel},Object.values(feeders))
    })
    const {walk,parcels,flowers,pieces}=model
    assert.equal(harbour?.people,216,'The harbour must be ready before the geometry workers close')
    assert.equal(parcels.length,pieces.length)
    assert.ok(walk.count&&walk.dock?.count&&walk.dock.berth&&flowers.length)
    assert.ok(walk.dock.shore?.byteLength>0)
    // The resting keeper and its turn must fit the worn flags, not
    // the nominal floor returned when the terrain is missing.
    const rim=pieces.find(p=>p.data.source==='sentinel'&&p.data.surface==='keeper')?.data.rim
    assert.equal(rim?.length,96)
    assert.ok(rim.every(Number.isFinite)&&Math.max(...rim)>Math.min(...rim),
       'the keeper did not sample its turning circle')
    const {recover}=await import('../v2/装箱.js')
    const signature=(group,routes=group.routes)=>digest(routes||[],...group.children.map(o=>
       digest(o.userData.surface,o.geometry.index.array,...Object.values(o.geometry.attributes).map(a=>a.array))))
    const galleries=water.map(part=>signature(recover(part),part.routes))
    if(!parallel){
      const {drownedStreet}=await import('../v3/沉城.js')
      const {subchannels}=await import('../v3/支渠.js')
      assert.deepEqual(galleries,[drownedStreet(),...subchannels().halls].map(group=>signature(group)))
    }
    // The single-worker path calculates the washes on the complete
    // city. Compare with the compact position stream sent to the baker.
    let fields=model.wash
    if(!parallel){
      // Check the fitted crown actually shipped to the player, after
      // worker transfer and fitting to the walkable branch coordinates.
      const crown=pieces.find(p=>p.data.source==='crown'&&p.data.surface==='leaves')
      const leaves=crown.attributes.find(a=>a[0]==='position')[1]
      let west=0,east=0,low=100,left=0,right=0
      for(let j=0;j<leaves.length;j+=3){
         const x=leaves[j],y=leaves[j+1],z=leaves[j+2]
         assert(Number.isFinite(x+y+z))
         if(x< -6)west=Math.max(west,y)
         if(x>5)east=Math.max(east,y)
         left=Math.min(left,x);right=Math.max(right,x);low=Math.min(low,y)
      }
      assert(west>60&&west<63.3&&east>54&&east<west-1.25,'the two leaders should not form a flat canopy')
      assert(low>37&&left< -27&&right>20,'the spreading branches should stay clear of the garden')
      const {bake}=await import('../v2/静光.js')
      fields=bake(pieces.map(p=>[p.name,p.data.surface,p.data.source,
          p.attributes.find(a=>a[0]==='position')[1]]))
    }
    assert.ok(fields?.wood&&fields.plan&&fields.canopy&&fields.fans)
    if(parallel){
      const {compressLight,expandLight}=await import('../v2/地形缓存.js')
      const rawSize=Object.values(fields).reduce((sum,field)=>sum+field.byteLength,0)
      const pending=compressLight(fields)
      structuredClone(fields,{transfer:Object.values(fields).map(a=>a.buffer)})
      const packed=await pending
      assert.ok(packed.byteLength<rawSize/2,'light cache should save at least half of the uncompressed bytes')
      fields=await expandLight(packed)
      assert.equal(new Set(Object.values(fields).map(a=>a.buffer)).size,1)
    }
    // Compare all original buffers without retaining two cities in memory.
    return {
      light:digest(fields.plan,fields.wood,fields.canopy,fields.fans),
      galleries,keeper:digest(rim),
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
  assert.deepEqual(await city('paired'),baseline)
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
