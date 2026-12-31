import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,BoxGeometry,BufferAttribute,BufferGeometry,Frustum,Group,Matrix4,Mesh,PerspectiveCamera,Quaternion,Scene,Vector3,Vector4} from 'three'
import {programs,settle,uploadCity,boardPassengers} from '../v2/预热.js'
import {workshop} from '../v2/造型.js'
import {forDisplay,pack,recover,retirePaint} from '../v2/装箱.js'
import {arrival} from '../v2/取景.js'
import {koi,shoal} from '../v2/锦鲤.js'
import {terrace} from '../v2/上城.js'
import {survey} from '../v2/旅人/踏勘.js'
import {airspace} from '../v2/航行/空域.js'
import {wingWake} from '../v2/航行/翼流.js'
import {waterLevelAt} from '../v2/旅人/掠水.js'
import {navigation} from '../v2/航行/领航.js'
import {freeLens} from '../v3/潜望.js'
import {drownedStreet} from '../v3/沉城.js'
import {silver} from '../v3/银鱼.js'
import {level,basins,edge,shore,reservoir,hilltop,outpost,sill,causeway,watchSteps,crest,observatory,mirrorRadius,steadyMirror} from '../v3/水系.js'
import {lookoutView} from '../v3/塔窗.js'
import {family,colony,skim} from '../v3/池畔.js'
import {tails,joints} from '../v3/尾随.js'
import {shoreLife} from '../v3/水庭小兽.js'
import {visits,gaze,onShore,steerGaze,waterSide} from '../v3/水庭漫游.js'
import {afloat} from '../v3/浮水.js'
import {partitions,districtsOf,detailRange,waterOverlay} from '../v2/分区.js'
import {sections,boxes} from '../v2/索引段.js'

test('The wide harbour shot binds each passenger buffer once and leaves a skip intact',()=>{
 for(const stop of [0,2,5,'error']){
    const g=new BoxGeometry()
    g.setAttribute('color',new BufferAttribute(new Uint8Array(3*g.attributes.position.count),3,true))
    g.setDrawRange(3,6)
    g.computeBoundingSphere()
    const original={...g.attributes,index:g.index}
    const calls=[],sun={needsUpdate:true}
    const display={}
    let target=display,proxy
    const board=boardPassengers({shadowMap:sun,getRenderTarget:()=>target,setRenderTarget:t=>target=t,
       render(scene){
          const [mesh]=scene.children
          proxy=mesh.geometry
          assert.notEqual(proxy,g)
          assert.equal(mesh.frustumCulled,false)
          assert.deepEqual(proxy.drawRange,{start:0,count:0})
          assert.deepEqual(g.drawRange,{start:3,count:6})
          assert.notEqual(target,display)
          sun.needsUpdate=false
          const present={...proxy.attributes}
          if(proxy.index)present.index=proxy.index
          for(const [key,value] of Object.entries(present))assert.equal(value,original[key])
          calls.push(Object.keys(present).length)
          if(stop==='error')throw Error('interrupted passenger upload')
       }
    },g)
    const state={elapsed:0,watching:false,wideUntil:9}
    board(state)
    assert.equal(calls.length,0)
    if(stop==='error'){
       assert.throws(()=>board({...state,watching:true,elapsed:4}),/interrupted passenger upload/)
    }else{
       for(let step=1;step<=stop;step++)board({...state,elapsed:step*1.5,watching:true})
       board({...state,elapsed:8})
       assert.deepEqual(calls,Array.from({length:stop},(_,i)=>i+1))
    }
    assert.equal(target,display)
    assert.equal(sun.needsUpdate,true)
    if(proxy){
       assert.deepEqual(Object.keys(proxy.attributes),[])
       assert.equal(proxy.index,null)
       const count=calls.length
       board({...state,watching:true,elapsed:8})
       assert.equal(calls.length,count)
    }
    assert.deepEqual(g.drawRange,{start:3,count:6})
    for(const a of Object.values(original))assert.ok(a.array.byteLength>0)
    g.dispose()
 }
})

test('Only the page can relinquish private colour buffers after the GPU upload',()=>{
   function city(){
      const root=new Group(),box=new BoxGeometry()
      box.computeBoundingBox();box.computeBoundingSphere()
      const mesh=new Mesh(box)
      root.add(mesh)
      const [body,buffers]=pack(root)
      return structuredClone(body,{transfer:buffers})
   }
   for(const owns of [false,true]){
      const root=recover(city(),{privatePaint:owns})
      const g=root.children[0].geometry
      const paint=g.attributes.normal,original=paint.array,bytes=original.byteLength
      const p=g.attributes.position.array,ix=g.index.array
      retirePaint(root)
      assert.ok(bytes>0&&original.byteLength===bytes)
      paint.onUploadCallback()
      assert.equal(paint.array,null)
      assert.equal(original.byteLength,owns&&typeof ArrayBuffer.prototype.transfer==='function'?0:bytes)
      assert.ok(p.byteLength>0&&ix.byteLength>0)
      assert.equal(g.attributes.position.array,p)
      assert.equal(g.index.array,ix)
      paint.onUploadCallback()
   }
})

test('Only display foliage can release private vertex and index storage',()=>{
   const root=new Group()
   const surfaces=['frond','bark','loam','planter','frond','frond','frond','frond']
   for(const [i,surface] of surfaces.entries()){
      const box=new BoxGeometry()
      box.computeBoundingBox();box.computeBoundingSphere()
      const o=new Mesh(box)
      o.userData={source:i===4?'flapter':i===5?'sentinel':'flowerbeds',surface,foliage:i!==6}
      root.add(o)
   }
   // A leaf and its planter share views in this synthetic packet.
   const soil=root.children[3].geometry,leaf=root.children[7].geometry
   leaf.setIndex(new BufferAttribute(soil.index.array,1))
   leaf.setAttribute('position',new BufferAttribute(soil.attributes.position.array,3))
   const [body,buffers]=pack(root)
   const model=recover(structuredClone(body,{transfer:buffers}),{privatePaint:true})
   retirePaint(model)
   for(const [i,{geometry:g}] of model.children.entries()){
      for(const a of [g.attributes.position,g.index]){
         const view=a.array,bytes=view.byteLength
         assert.ok(bytes>0)
         a.onUploadCallback()
         assert.equal(view.byteLength,i===0&&typeof ArrayBuffer.prototype.transfer==='function'?0:bytes)
         assert.equal(a.array,i===0||i===7?null:view)
         assert.ok(a.count>0)
      }
   }
})

test('Partial, shared and motion buffers survive a static paint upload',()=>{
   const root=new Group(),box=new BoxGeometry()
   box.computeBoundingBox();box.computeBoundingSphere()
   const extra=new BoxGeometry()
   extra.computeBoundingBox();extra.computeBoundingSphere()
   extra.setAttribute('uv',new BufferAttribute(box.attributes.uv.array,2))
   box.setAttribute('color',new BufferAttribute(new Uint8Array(80).subarray(4,76),3,true))
   const actor=new Mesh(extra)
   actor.userData.source='flapter'
   root.add(new Mesh(box),actor)
   const [body,buffers]=pack(root)
   const model=recover(structuredClone(body,{transfer:buffers}),{privatePaint:true})
   const a=model.children[0].geometry.attributes
   const b=model.children[1].geometry.attributes
   const shared=a.uv.array,part=a.color.array
   const normal=b.normal.array
   assert.equal(shared.buffer,b.uv.array.buffer)
   retirePaint(model)
   for(const attr of [a.uv,a.color,b.uv,b.normal])attr.onUploadCallback()
   assert.ok(shared.byteLength>0&&part.byteLength===72&&normal.byteLength>0)
   assert.equal(b.normal.array,normal)
   assert.equal(b.uv.array.byteLength,shared.byteLength)
})

test('Display normals retain signed rounding at every byte boundary and both saturation limits',()=>{
 const g=new BufferGeometry(),sample=new Float32Array(1),bits=new Uint32Array(sample.buffer)
 const values=[-Infinity,-1.01,-1,-0,0,1,1.01,Infinity,NaN]
 // For either sign, the three encodings straddle the half-byte threshold.
 for(let n=-127;n<127;n++){
    sample[0]=(n+.5)/127
    const centre=bits[0]
    for(const offset of [-1,0,1]){
       bits[0]=centre+offset
       values.push(sample[0])
    }
 }
 const input=new Float32Array(values)
 const expected=Int8Array.from(input,v=>Math.max(-127,Math.min(127,Math.round(v*127))))
 g.setAttribute('normal',new BufferAttribute(input,3))
 const root={children:[{geometry:g,userData:{}}]}
 forDisplay(root)
 const a=g.attributes.normal
 assert.equal(a.normalized,true)
 assert.equal(a.itemSize,3)
 assert.deepEqual(a.array,expected)
 forDisplay(root)
 assert.equal(g.attributes.normal,a)
})

test('Wing pressure follows both folded spars and clears on parking, cuts and reduced motion',()=>{
 const plane={at:new Vector3(0,level+.22,0),rotation:new Quaternion(),power:.51,phase:1.1,fold:[1,.25]}
 const wash=wingWake(),waves=[new Vector4(),new Vector4()]
 wash.update(plane,0)
 wash.overWater(waves,level)
 assert.ok(waves[0].x>.14&&waves[1].x<-.09&&waves[1].x>-.11)
 assert.ok(waves[0].w>waves[1].w&&waves[1].w>0)
 for(const y of [level+.32,level-.95]){
    wash.overWater(waves,y)
    assert.equal(waves[0].w+waves[1].w,0)
 }
 plane.rotation.setFromAxisAngle(new Vector3(0,1,0),Math.PI/2)
 plane.at.x=.1
 wash.update(plane,1/60)
 assert.ok(wash.centre.x>0&&wash.centre.x<.1)
 assert.ok(wash.jets[0].z<-.14&&wash.jets[1].z>.09)
 const sample=wash.jets[0].clone()
 wash.update(plane,1/60)
 assert.deepEqual(wash.jets[0],sample)
 plane.at.x=24
 wash.update(plane,2/60)
 assert.equal(wash.centre.x,24)
 plane.at.x=23.8
 wash.update(plane,0)
 assert.equal(wash.centre.x,23.8)
 for(const [p,quiet] of [[plane,true],[{...plane,parked:true}],[null],[{...plane,power:0}]]){
    wash.update(plane,0)
    wash.update(p,1/60,quiet)
    wash.overWater(waves,level)
    assert.equal(wash.centre,null)
    assert.equal(wash.jets[0].w+wash.jets[1].w+waves[0].w+waves[1].w,0)
 }
})

test('Opaque districts preserve index type and triangle order across alternating mesh sizes',()=>{
 // A visible walk triangle is addressed by its post-sort slot. Repeated
 // visits to the same two cells must keep the original order within each.
 const city=new Group(),expected=[]
 for(const [n,Type] of [[9771,Uint32Array],[8513,Uint16Array],[12438,Uint16Array],[8460,Uint32Array]]){
    const g=new BoxGeometry(),p=g.getAttribute('position')
    const vertices=[]
    for(const x of [-32,32])vertices.push(x,0,0,x+.5,1,0,x,0,.5)
    const ids=[],left=[],right=[]
    for(let j=0;j<n;j++){
       const side=(j%17)<9?3:0,turn=j%3
       const tri=[turn+side,(turn+1)%3+side,(turn+2)%3+side]
       ids.push(...tri);(side?right:left).push(...tri)
    }
    g.setAttribute('position',new p.constructor(vertices,3))
    g.setIndex(new BufferAttribute(new Type(ids),1))
    g.clearGroups();g.computeBoundingBox()
    const o=new Mesh(g)
    o.userData.source='quay';o.userData.surface='wall'
    city.add(o)
    expected.push({array:g.index.array,out:new Type(left.concat(right)),cut:left.length})
 }
 const plans=districtsOf(city)
 for(const [i,{array,out,cut}]of expected.entries()){
    assert.equal(city.children[i].geometry.index.array,array)
    assert.deepEqual(array,out)
    assert.deepEqual(plans[i].map(q=>q.slice(0,2)),[[0,cut],[cut,array.length]])
 }
})
test('Transparent spill crests and the scaled gallery retain their face order and full shared draw range',()=>{
 const g=new BoxGeometry(),o=new Mesh(g),city=new Group(),calls=[]
 const a=g.getAttribute('position')
 // Two disjoint pieces in view, four outside it. The last piece is
 // deliberately incomplete to exercise the tail of the index buffer.
 const points=[],ids=[]
 for(let j=0;j<6;j++){
    for(let i=0;i<3;i++)points.push(j===0||j===5?i:70,i%2,-8)
    for(let i=0;i<(j===5?451:1024);i++)ids.push(j*3,j*3+1,j*3+2)
 }
 g.setAttribute('position',new a.constructor(points,3))
 g.setIndex(ids);g.clearGroups();g.computeBoundingBox()
 o.userData.surface='spume';o.material.transparent=true
 city.add(o)
 const rows=districtsOf(city)[0]
 assert.equal(rows.length,6)
 assert.deepEqual(Array.from(g.index.array),ids)
 city.parcels=new WeakMap([[g,rows]])
 const cam=new PerspectiveCamera(54,16/9,.01,300)
 let fail=false
 const gl={renderBufferDirect(){
    if(fail)throw Error('test draw interrupted')
    calls.push([g.drawRange.start,g.drawRange.count])
 }}
 const prepare=partitions(gl,city,cam)
 const draw=()=>gl.renderBufferDirect(cam,null,g,o.material,o,null)
 const visible=[[0,3072],[5*3072,451*3]]
 prepare(cam,true,true);draw()
 assert.deepEqual(calls,visible)
 assert.deepEqual(g.drawRange,{start:0,count:Infinity})
 // The gallery copy is translated and scaled. Local culling must
 // follow that transform even if the exterior camera is inactive.
 prepare(null)
 g.userData.sections=boxes(sections(g))
 calls.length=0
 o.scale.setScalar(.1);o.position.x=-7;o.updateMatrixWorld(true)
 draw()
 assert.deepEqual(calls,[[3072,4*3072]])
 g.setDrawRange(6,12);draw()
 assert.deepEqual(calls.at(-1),[6,12])
 g.setDrawRange(0,Infinity)
 fail=true;assert.throws(draw,/interrupted/)
 assert.deepEqual(g.drawRange,{start:0,count:Infinity})
})

test('Whole-mesh detail thresholds preserve overlapping owner and surface limits',()=>{
 for(const source of ['terraces','flapter','sentinel','shallowsA','garden',undefined])
 for(const key of ['frond','corolla','pad','fallen','carp','tuft','pollen','twigs','moor','sash','wall'])
 for(const quick of [false,true])for(const d of [0,19,20,32,32.1,33,34,73,74,82,83,115,116]){
    const old=(d>19&&key==='fallen')||(d>33&&(key==='carp'||key==='pad'&&source?.startsWith('shallows')))||
       (d>82&&(source==='sentinel'||source==='flapter'))||(d>32&&key==='corolla')||
       (d>33&&(key==='tuft'||key==='pollen'||key==='twigs'))||
       (d>73&&(key==='frond'||key==='moor'||key==='sash')&&source!=='terraces')||
       (quick&&d>115&&key==='frond')
    assert.equal(d>detailRange(source,key,quick),!!old,[source,key,quick,d].join(' '))
 }
})

test('Fallen leaves keep their full wind envelope and disappear only outside the walk frustum',()=>{
 const world=new Scene(),city=new Group(),eye=new PerspectiveCamera(90,1,.01,120),light=eye.clone()
 world.add(city)
 const g=new BoxGeometry(80,.01,2)
 g.clearGroups()
 g.translate(0,13,-8)
 g.computeBoundingBox();g.computeBoundingSphere()
 const leaves=new Mesh(g)
 leaves.userData={source:'alleyLeaves',surface:'fallen'}
 city.add(leaves)
 city.parcels=new WeakMap()
 world.updateMatrixWorld()
 const calls=[]
 const gl={shadowMap:{needsUpdate:false},renderBufferDirect(c){calls.push(c)}}
 const pick=partitions(gl,city,eye)
 const draw=(c=eye)=>gl.renderBufferDirect(c,world,g,leaves.material,leaves,null)
 const original=g.boundingBox.clone()
 const testEye=()=>{
    eye.updateMatrixWorld()
    return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
 }
 // The sphere of the whole street reaches the quay. None of its leaves do.
 assert.ok(testEye().intersectsSphere(g.boundingSphere))
 assert.ok(!testEye().intersectsBox(original))
 pick(eye,true,true);draw()
 assert.equal(calls.length,0)
 draw(light)
 assert.deepEqual(calls,[light])
 // A gust can carry a leaf just over a clip plane.
 eye.position.y=3.98
 assert.ok(!testEye().intersectsBox(original))
 pick(eye,true,true);draw()
 assert.deepEqual(calls,[light,eye])
 // A translated mesh needs its own transform. Preserve its order,
 // original bounds and any partial range prepared by another pass.
 eye.position.y=0;leaves.position.y=-6;leaves.updateMatrixWorld()
 g.setDrawRange(3,6)
 pick(eye,true,true);draw()
 assert.deepEqual(calls,[light,eye,eye])
 assert.deepEqual(g.drawRange,{start:3,count:6})
 assert.ok(g.boundingBox.equals(original))
 assert.equal(leaves.matrixAutoUpdate,true)
})

test('The water overlay reuses the opaque frame and restores automatic transforms after a failed draw',()=>{
 const scene=new Scene(),eye=new PerspectiveCamera(),parent=new Group(),wheel=new Group()
 scene.add(parent);parent.add(wheel)
 const spray=5,gl={
   autoClear:true,
   render(world,cam){
     if(world.matrixWorldAutoUpdate)world.updateMatrixWorld()
     assert.equal(this.autoClear,false)
     assert.equal(cam.layers.mask,(1<<1)|(1<<spray))
     assert.equal(wheel.matrixWorld.elements[13],this.y)
     if(this.fail)throw new Error('test draw failed')
   }
 }
 let traversals=0
 const update=scene.updateMatrixWorld
 scene.updateMatrixWorld=function(...args){traversals++;return update.apply(this,args)}
 for(const auto of [true,false])for(const fail of [false,true]){
   scene.matrixWorldAutoUpdate=auto
   parent.position.y+=.125
   wheel.position.y+=.25
   gl.fail=fail;gl.y=parent.position.y+wheel.position.y
   // The opaque pass prepares the same transforms used for the overlay.
   scene.updateMatrixWorld()
   const before=traversals
   if(fail)assert.throws(()=>waterOverlay(gl,scene,eye,spray),/test draw failed/)
   else waterOverlay(gl,scene,eye,spray)
   assert.equal(traversals,before)
   assert.equal(scene.matrixWorldAutoUpdate,auto)
   assert.equal(eye.layers.mask,1)
   assert.equal(gl.autoClear,true)
 }
})

test('Fixed exterior matrices stay valid while the escapement, lift and pond animate',()=>{
 const stage=new Scene(),city=new Group(),cam=new PerspectiveCamera()
 stage.add(city)
 for(const [source,surface] of [['citadel','wall'],['windBalance-1','oldGold'],['hoistCart','wall'],
      ['garden','carp'],['millWheel','iron'],['vaneRotor','ivory'],['calendar','bronze'],['sentinel','keeper']]){
    const g=new BoxGeometry()
    g.clearGroups()
    g.computeBoundingBox()
    const mesh=new Mesh(g)
    Object.assign(mesh.userData,{source,surface})
    city.add(mesh)
 }
 partitions({shadowMap:{needsUpdate:false},renderBufferDirect(){}},city,cam)
 const [stone,...moving]=city.children
 stage.updateMatrixWorld()
 assert.equal(stone.matrixAutoUpdate,false)
 let updates=0
 const multiply=stone.matrixWorld.multiplyMatrices
 stone.matrixWorld.multiplyMatrices=function(...args){updates++;return multiply.apply(this,args)}
 for(let i=1;i<=8;i++){
    for(const o of moving)o.position.y=i*.13
    stage.updateMatrixWorld()
    for(const o of moving)assert.equal(o.matrixWorld.elements[13],i*.13,o.userData.source)
 }
 assert.equal(updates,0)
 city.position.y=4
 city.updateMatrix()
 stage.updateMatrixWorld()
 assert.equal(stone.matrixWorld.elements[13],4)
})

test('Only the hidden camera warm-up can bind exterior and its temporary key depth with a single triangle',()=>{
 const world=new Scene(),city=new Group(),eye=new PerspectiveCamera(48,1,.01,90),mirror=eye.clone()
 world.add(city)
 const g=new BoxGeometry(),o=new Mesh(g),light=eye.clone()
 g.clearGroups()
 g.translate(0,0,-8)
 g.computeBoundingBox()
 o.userData={source:'citadel',surface:'wall'}
 city.add(o)
 city.parcels=new WeakMap([[g,[[0,36,-.6,-.6,-8.6,.6,.6,-7.4]]]])
 let fail=false
 const calls=[],gl={shadowMap:{needsUpdate:false,autoUpdate:false},
    renderBufferDirect(c,s,g){
       calls.push([g.drawRange.start,g.drawRange.count])
       if(fail)throw Error('interrupted')
    }}
 const pick=partitions(gl,city,eye,mirror)
 world.updateMatrixWorld(true)
 const submit=cam=>gl.renderBufferDirect(cam,world,g,o.material,o,null)
 const shadow=eye.clone()
 pick.shadow(eye.clone(),shadow)
 pick(eye,true,true,1,false,true)
 submit(eye)
 submit(shadow)
 submit(light)
 assert.deepEqual(calls,[[0,3],[0,3],[0,Infinity]])
 assert.deepEqual(g.drawRange,{start:0,count:Infinity})
 fail=true
 assert.throws(()=>submit(eye),/interrupted/)
 assert.throws(()=>submit(shadow),/interrupted/)
 assert.deepEqual(g.drawRange,{start:0,count:Infinity})
 fail=false
 pick(null)
 pick(eye,true,true)
 submit(eye)
 assert.deepEqual(calls.at(-1),[0,36])
 submit(shadow)
 assert.deepEqual(calls.at(-1),[0,Infinity])
 pick(null)
 submit(shadow)
 assert.deepEqual(calls.at(-1),[0,Infinity])
 assert.deepEqual(g.drawRange,{start:0,count:Infinity})
})

test('A stationary eye can skip empty exterior draws without suppressing a shadow, mirror or change of lens',()=>{
 const world=new Scene(),city=new Group(),eye=new PerspectiveCamera(48,1,.01,90),mirror=eye.clone()
 world.add(city)
 city.parcels=new WeakMap()
 function stone(name,x,split=false){
    const g=new BoxGeometry()
    g.clearGroups()
    g.translate(x,0,-8)
    g.computeBoundingBox()
    const mesh=new Mesh(g)
    mesh.name=name
    mesh.userData={source:'citadel',surface:'wall'}
    if(split)city.parcels.set(g,[[0,g.index.count,x-.6,-.6,-8.6,x+.6,.6,-7.4]])
    city.add(mesh)
    return mesh
 }
 const far=stone('arch',6),panel=stone('tiles',6,true),near=stone('step',0),off=stone('off',6)
 off.visible=false
 const calls=[],gl={shadowMap:{needsUpdate:false,autoUpdate:false},
    renderBufferDirect(c,s,g,m,o){calls.push(o.name)}}
 const pick=partitions(gl,city,eye,mirror)
 world.updateMatrixWorld(true)
 function pass(c=eye,live=true,fixed=true,draw=true){
    calls.length=0
    pick(c,live,fixed)
    const list=city.children.filter(o=>o.visible)
    if(draw)for(const o of list)gl.renderBufferDirect(c,null,o.geometry,o.material,o,null)
    pick(null)
    assert.deepEqual(city.children.map(o=>o.visible),[true,true,true,false])
    return list.map(o=>o.name)
 }
 const all=['arch','tiles','step']
 for(let i=0;i<2;i++){
    assert.deepEqual(pass(),all)
    assert.deepEqual(calls,['step'])
 }
 assert.deepEqual(pass(),['step'])
 assert.deepEqual(calls,['step'])
 gl.shadowMap.needsUpdate=true
 assert.deepEqual(pass(),all)
 gl.shadowMap.needsUpdate=false
 gl.shadowMap.autoUpdate=true
 assert.deepEqual(pass(),all)
 gl.shadowMap.autoUpdate=false
 assert.deepEqual(pass(mirror),all)
 assert.deepEqual(pass(eye,false),all)
 assert.deepEqual(pass(eye,true,false),all)
 eye.userData.windowClip={}
 assert.deepEqual(pass(eye,true,true,false),all)
 delete eye.userData.windowClip
 eye.fov=92;eye.updateProjectionMatrix()
 assert.deepEqual(pass(),all)
 assert.deepEqual(calls,all)
 eye.fov=48;eye.updateProjectionMatrix()
 pass();pass()
 assert.deepEqual(pass(),['step'])
 // Objects acquiring local contents cannot be skipped with their children.
 panel.add(new Group())
 far.matrix.makeTranslation(-6,0,0);far.matrixWorldNeedsUpdate=true
 world.updateMatrixWorld()
 assert.deepEqual(pass(),all)
 assert.deepEqual(calls,['arch','step'])
 eye.position.x=6
 assert.deepEqual(pass(),all)
 assert.ok(calls.includes('tiles'))
})

test('Sheltered views release the exterior before shadow updates and never reveal a hidden mesh',()=>{
 const city=new Group(),cam=new PerspectiveCamera()
 for(const name of ['heart','quay','leaf','outside']){
    const o=new Mesh(new BoxGeometry())
    o.name=name;o.visible=name!=='outside';city.add(o)
 }
 const gl={shadowMap:{needsUpdate:false},renderBufferDirect(){}}
 const update=partitions(gl,city,cam)
 const visible=()=>city.children.map(o=>o.visible)
 update(cam,true,true,1,true)
 assert.deepEqual(visible(),[true,true,false,false])
 update(null)
 assert.deepEqual(visible(),[true,true,true,false])
 gl.shadowMap.needsUpdate=true
 update(cam,true,true,1,true)
 assert.deepEqual(visible(),[true,true,true,false])
})

test('The warm-up queue does not query locations until the driver has linked the program',()=>{
 let ready=false,queries=0
 const shader={isReady:()=>ready,getUniforms:()=>queries++}
 const gl={extensions:{has:name=>name==='KHR_parallel_shader_compile'},info:{programs:[null,shader]}}
 const pending=programs(gl,1)
 settle(pending)
 assert.equal(queries,0)
 assert.equal(pending.length,1)
 ready=true
 settle(pending)
 assert.equal(queries,1)
 assert.equal(pending.length,0)
 assert.equal(gl.info.programs.length,2)
 gl.extensions.has=()=>false
 assert.deepEqual(programs(gl),[])
})

test('Indoor prefetch skips duplicate rigs, respects cancellation and keeps the pending sun pass',async()=>{
 const hall=new Group(),sun={needsUpdate:true}
 const limb=new Mesh(new BoxGeometry())
 limb.geometry.setDrawRange(1,4)
 hall.add(limb,limb.clone())
 let count=0
 const gl={
    shadowMap:sun,getRenderTarget:()=>null,setRenderTarget:()=>{},
    render(scene){
       count++
       assert.equal(scene.children.length,1)
       assert.deepEqual(limb.geometry.drawRange,{start:0,count:0})
       sun.needsUpdate=false
    }
 }
 assert.equal(await uploadCity(gl,hall,()=>false),false)
 assert.equal(count,0)
 assert.equal(await uploadCity(gl,hall,()=>true),true)
 assert.equal(count,1)
 assert.equal(sun.needsUpdate,true)
 assert.deepEqual(limb.geometry.drawRange,{start:1,count:4})
 limb.geometry.dispose();limb.material.dispose()
})

test('Buffer warm-up leaves visibility, subranges and the target intact even when a draw fails',async()=>{
 const city=new Group(),prior={}
 const visible=new Mesh(new BoxGeometry()),hidden=visible.clone()
 visible.geometry.setDrawRange(6,12)
 hidden.visible=false
 city.add(visible,hidden)
 let target=prior,fail=false,draws=0,disposed=0
 const gl={
    getRenderTarget:()=>target,
    setRenderTarget:t=>target=t,
    render(scene){
       draws++
       assert.notEqual(target,prior)
       assert.equal(scene.children.length,1)
       const [copy]=scene.children
       assert.equal(copy.geometry,visible.geometry)
       assert.deepEqual(copy.geometry.drawRange,{start:0,count:0})
       target.addEventListener('dispose',()=>disposed++)
       copy.material.addEventListener('dispose',()=>disposed++)
       if(fail)throw Error('interrupted')
    }
 }
 for(fail of [false,true]){
    if(fail)await assert.rejects(uploadCity(gl,city),/interrupted/)
    else await uploadCity(gl,city)
    assert.deepEqual(visible.geometry.drawRange,{start:6,count:12})
    assert.equal(visible.parent,city)
    assert.equal(hidden.visible,false)
    assert.equal(target,prior)
    assert.equal(disposed,draws*2)
 }
 assert.equal(draws,2)
})

test('Bank reflections keep full reach up close and track the actual water footprint from the tower',()=>{
 const [x,z]=hilltop(-.056,.965)
 for(const b of basins){
    assert.ok(b.area>0)
    assert.equal(mirrorRadius(b,b),b.r)
    for(const [x,z] of b.path)assert.equal(mirrorRadius(b,{x,z}),b.r)
    const r=mirrorRadius(b,{x,z})
    assert.ok(r>0&&r<=b.r)
    const distance=(x-b.x)**2+(z-b.z)**2
    assert.ok(900*2.15*r*(32.661-level)/Math.max(1,distance-b.r*b.r)<4.5,'edge-on channel '+b.id)
 }
 const pond=basins[1],d=Math.max(7,2*pond.r)
 const at=x=>mirrorRadius(pond,{x:pond.x+x,z:pond.z})
 assert.ok(Math.abs(at(d+.001)-at(d))<.00001)
 assert.ok(Math.abs(at(d+6)-at(d+5.999))<.00001)
})

test('Reflection reuse tolerates settling, but tracks slow travel, turns and skimming the surface',()=>{
 const cam=new PerspectiveCamera(50,16/9,.004,360)
 cam.position.set(2,level+.34,26)
 cam.updateMatrixWorld()
 const last=cam.matrixWorld.clone()
 function reuse(x,yaw=0){
    cam.position.x=2+x
    cam.rotation.y=yaw
    cam.updateMatrixWorld()
    return steadyMirror(cam,last,450)
 }
 assert.ok(reuse(.000001,2e-7))
 assert.ok(reuse(.00002))
 for(let i=1;i<20;i++)reuse(i*.00001)
 assert.ok(!reuse(.0002),'compare to the last render so motion accumulates')
 assert.ok(!reuse(0,.001))
 cam.position.y=level+.016
 reuse(0)
 last.copy(cam.matrixWorld)
 assert.ok(!reuse(.00002),'close to the water, parallax invalidates a smaller move')
})

test('The lookout retains every line of sight through all three windows and above the last tread',()=>{
 const test=lookoutView(),camera=new PerspectiveCamera(76,1.78,.028,200)
 const at=(u,t,h)=>{
    const [x,z]=hilltop(u,t)
    return new Vector3(x,observatory.base+h,z)
 }
 const aim=(eye,target)=>{
    camera.position.copy(eye)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    const f=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    return test.update(eye,f)
 }
 const box=p=>new Box3(p.clone(),p.clone()).expandByScalar(.006)
 for(const [u,t,h] of [[1.55,2,.12],[.73,1.53,.19],[1.286,.59,.07],[1.681,1.64,.302]]){
    const eye=at(u,t,h)
    for(let i=1;i<=3;i++)for(const k of [-1,0,1])for(const y of [.079,.225,.309]){
       const angle=(i+.5)*Math.PI/16+k*(i===2?.19:.16)/2.845
       const ray=at(2.69*Math.sin(angle),2.69*Math.cos(angle),y)
       assert.ok(aim(eye,ray))
       assert.ok(!test.hides(box(eye.clone().lerp(ray,38))))
    }
    const gate=at(watchSteps.u,.47,.33)
    assert.ok(aim(eye,gate))
    const aboveTread=h+(.33-h)*(t-watchSteps.z)/(t-.47)
    assert.equal(test.hides(box(eye.clone().lerp(gate,32))),aboveTread<crest-.052-observatory.base)
    assert.ok(!test.hides(box(at(.37,-1.8,.46))))
    assert.ok(test.hides(box(at(watchSteps.u,-23,-.4))))
 }
 for(const eye of [at(1,.47,.2),at(1,.8,.52),at(1.29,2.65,.17),at(.29,.9,.18)]){
    assert.ok(!aim(eye,at(0,-30,1)))
 }
})

test('All four wing films keep the span and chord marks on their own moving hinge',async()=>{
 const {panels}=await import('../v2/航行/蒙皮.js')
 const {parts}=panels()
 const {joint,uv,index}=parts.find(p=>p.surface==='membrane')
 const range=new Map()
 for(let i=0;i<joint.length;i++){
    const id=joint[i],u=uv[i*2],v=uv[i*2+1]
    if(!range.has(id))range.set(id,[1,0,1,0])
    const [l,r,a,b]=range.get(id)
    range.set(id,[Math.min(l,u),Math.max(r,u),Math.min(a,v),Math.max(b,v)])
 }
 assert.equal(range.size,4)
 for(const box of range.values())assert.deepEqual(box,[0,1,0,1])
 for(let i=0;i<index.length;i+=3){
    const id=joint[index[i]]
    assert.ok(id===joint[index[i+1]]&&id===joint[index[i+2]])
 }
})

test('Dense walking ranges preserve clipped cells, wall bits, mesh slots and large outliers',()=>{
 // Compare an ordinary pass against the same indices padded to a dense
 // mesh with one face beyond both decks. No grid entry may change.
 for(const dock of [false,true]){
    const y=dock?1.62:32
    const faces=[
       [.01,0,.02, .02,0,.29, .43,0,.04],      // tread
       [-.4,0,-.3, -.4,.94,-.3, -.4,0,.35],  // upright
       [57.8,0,57.8, 59,0,57.8, 57.8,0,59],   // clipped on two edges
       [-63,0,-3, -62,0,1, -62,0,4],          // fully outside
       [-1,0,-1, -1,3,1, 1,1,1],              // coarse, compact
       [-23,0,-1, -23,0,1, 23,0,1],           // coarse, long run
       [-.01,0,0, .01,.01,0, 0,0,.01],         // tiny metal detail
       [-.9,-1,.99, -.1,.2,.99, -.75,.39,.19]
    ]
    const p=new Float32Array(faces.concat([[0,95,0, 0,95,1, 1,95,0]]).flat())
    for(let j=1;j<p.length;j+=3)p[j]+=y
    const scan=n=>{
       const index=new Uint16Array(n*3)
       for(let i=0;i<n;i++){
          const k=(i===2047?faces.length:i%faces.length)*3
          index.set([k,k+1,k+2],i*3)
       }
       const mesh=(name,indices)=>{
          const g=new BufferGeometry()
          g.setAttribute('position',new BufferAttribute(p,3))
          g.setIndex(new BufferAttribute(indices,1))
          g.computeBoundingBox()
          const m=new Mesh(g)
          m.name=name
          m.userData={source:'fittings',surface:'bronze'}
          return m
       }
       const root=new Group().add(mesh('pier',new Uint16Array([0,1,2])),mesh('rails',index))
       return survey(root,dock).packet()
    }
    const plain=scan(2047),dense=scan(2048)
    assert.deepEqual(dense,plain)
    assert.ok(dense.wide.ids.length>0&&dense.fine.ids.some(id=>id>=0x80000000))
    assert.ok(dense.fine.ids.includes(1048576))
 }
})

const W=workshop()
terrace(W)
const surface=W.finish()
const street=drownedStreet()
for(const m of surface.children)m.geometry.computeBoundingBox()
const track=survey(surface)
const air=airspace(surface)
air.lens=freeLens(street)

test('Every side pool has a submerged return, a real drop and schools clear of the banks',async()=>{
 const {subchannels}=await import('../v3/支渠.js')
 const {halls,routes}=subchannels()
 assert.equal(halls.length,basins.length-1)
 const fish=silver({},routes)
 const {orbit,channel,stamp}=fish.geometry.attributes
 assert.ok(fish.geometry.instanceCount>=basins.length*5)
 const counts=new Uint16Array(basins.length)
 for(let i=0;i<fish.geometry.instanceCount;i++){
    const x=orbit.getX(i),z=orbit.getZ(i),b=reservoir(x,z)
    assert.ok(b&&b.id,'must not replace the main cistern')
    counts[b.id]++
    const radius=channel.getW(i)*.70
    assert.ok(orbit.getY(i)+.064+radius<level)
    const recoil=Math.abs(stamp.getW(i))>.001?.057:.152
    const u=stamp.getW(i),c=Math.cos(u),s=Math.sin(u)
    for(let j=0;j<32;j++){
       const a=Math.PI*j/16,l=channel.getX(i)*Math.sin(a),r=channel.getY(i)*Math.cos(a)
       assert.ok(edge(b,x+c*l-s*r,z+s*l+c*r)<-Math.max(.113,radius+recoil),'shoal crosses bank '+b.id)
    }
 }
 for(const [i,group] of halls.entries()){
    assert.ok(counts[i+1]>=5)
    const surfaces=new Set(group.children.map(m=>m.userData.surface))
    assert.ok(surfaces.has('limestone')&&surfaces.has('fronds')&&surfaces.has('recess'))
    let low=Infinity
    for(const m of group.children){
       m.geometry.computeBoundingBox()
       const {min,max}=m.geometry.boundingBox
       assert.ok(max.y<level+.001,'protrudes through water '+(i+1))
       low=Math.min(low,min.y)
    }
    assert.ok(low<level-2.5)
    if([1,2,5,8,10,14].includes(i+1)){
       // Steep, open wells must continue past the darkest visible
       // storey. Their far wall used to end in a rectangular cut.
       const stone=group.children.filter(m=>m.userData.surface==='limestone')
       assert.ok(stone.some(m=>m.geometry.boundingBox.min.y<=level-9.8),'exposed wall foot '+(i+1))
    }
 }
})

test('The surface, shore lookup, and separate geometry of the submerged street agree',()=>{
 const water=surface.children.find(o=>o.userData.surface==='tarn').geometry
 let area=0
 for(const b of basins){
    const sum=b.lines.reduce((a,e)=>a+e.x*e.w-e.z*e.u,0)
    assert(sum>0)
    area+=sum*.5
    for(const e of b.lines){
       const x=e.x+.5*e.a,z=e.z+.5*e.b
       const inside=[x-.01*e.nx,z-.01*e.nz]
       assert.equal(reservoir(...inside),b)
       assert(shore(...inside)<0)
       assert(edge(b,x+.01*e.nx,z+.01*e.nz)>0)
       assert.equal(waterLevelAt(inside[0],level-.023,inside[1]),level)
       assert.notEqual(waterLevelAt(inside[0],12.5,inside[1]),level)
    }
 }
 const pts=water.attributes.position
 let sum=0
 for(let j=0;j<water.index.count;j+=3){
    const [a,b,c]=[0,1,2].map(k=>new Vector3().fromBufferAttribute(pts,water.index.getX(j+k)))
    assert(Math.abs(a.y-level)<.00001)
    sum+=b.sub(a).cross(c.sub(a)).y*.5
 }
 assert(Math.abs(area-sum)<.001)
 for(const o of street.children){
    const g=o.geometry
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    assert([min.x,min.y,min.z,max.x,max.y,max.z].every(Number.isFinite))
    assert(max.y<level+1)
    assert(!surface.children.includes(o))
 }
 assert(street.children.some(o=>o.geometry.boundingBox.min.y<0))
})

test('The lowest free camera still looks into the well, with a causeway and shoals at two depths',async()=>{
 const {Raycaster,DoubleSide}=await import('three')
 const proxy=street.children.map(o=>{
    const m=new Mesh(o.geometry)
    m.material.side=DoubleSide
    m.name=o.userData.surface
    return m
 })
 const down=new Raycaster(new Vector3(0,16.34,23.59),new Vector3(0,-1,0))
 const crossing=down.intersectObjects(proxy,false).find(h=>h.object.name==='coping')
 assert(crossing&&crossing.point.y<12.5&&crossing.point.y>11)
 const around=new Raycaster()
 for(let j=0;j<64;j++){
    const a=j*Math.PI/32
    around.set(down.ray.origin,new Vector3(Math.cos(a),0,Math.sin(a)))
    assert(around.intersectObjects(proxy,false).length,'daylight leak at '+a)
 }
 for(const m of proxy)m.material.dispose()
 const fish=silver({}),{orbit}=fish.geometry.attributes
 let near=0,far=0
 for(let k=0;k<orbit.count;k++){
    const y=orbit.getY(k)
    if(y<17&&y>15)near++
    if(y<14&&y>12.5)far++
 }
 assert(near>3&&far>3)
 fish.material.dispose()
 fish.geometry.dispose()
})

test('Trailing plants share one submerged draw and leave the crown of the first arch clear',()=>{
 const leaves=street.children.filter(o=>o.userData.surface==='fronds')
 assert.equal(leaves.length,1)
 const g=leaves[0].geometry
 assert(g.index.count/3<46000)
 assert(street.children.reduce((total,o)=>total+o.geometry.index.count/3,0)<400000)
 const p=g.attributes.position
 let east=0,west=0
 for(let j=0;j<p.count;j++){
    const x=p.getX(j)+.224,z=p.getZ(j)-21.435,y=p.getY(j)-25.517
    assert([x,y,z].every(Number.isFinite))
    assert(y+25.517<level-.024,'wave motion must stay submerged')
    const u=x*Math.cos(.123)+z*Math.sin(.123),d=z*Math.cos(.123)-x*Math.sin(.123)
    if(d<.52||d>.98||y<.38||y>2.43)continue
    if(Math.abs(u)<.86)assert(y>2.12,'blades intrude on central view')
    if(Math.abs(u)>1.32&&Math.abs(u)<2.73&&y<1.81){
       if(u<0)west++
       else east++
    }
 }
 assert(west>120&&east>120,'growth should reach below both springing stones')
})

test('Ribbon weed spills from the upper and lower courses on both sides of the flooded street',()=>{
 const p=street.children.find(o=>o.userData.surface==='fronds').geometry.attributes.position
 for(const side of [-1,1]){
    let high=0,low=0,piers=0,deep=0
    for(let i=0;i<p.count;i++){
       const x=side*(p.getX(i)+.224),y=p.getY(i),z=p.getZ(i)
       if(x>2.12&&x<3.8&&y>23.41&&y<25.41&&z>21.45&&z<22.96)piers++
       if(side*p.getX(i)>2.89&&y>14.76&&y<19.7&&z>18&&z<28)deep++
       if(side*p.getX(i)<2.8||p.getZ(i)<20||p.getZ(i)>27)continue
       if(p.getY(i)>30.61)high++
       if(p.getY(i)<22.31&&p.getY(i)>20.52)low++
    }
    assert.ok(high>32&&low>42,'only an arch or balcony has plants on side '+side)
    assert.ok(piers>24&&deep>150,'missing growth below a springing stone or on the deep drum '+side)
 }
})

test('Fry, perch and ribbon fish share one draw with articulated fins and paired eyes',()=>{
 const fish=silver({}),{attributes,instanceCount}=fish.geometry
 const {ray,species,position}=attributes
 assert.equal(species.count,instanceCount)
 assert.deepEqual([...new Set(species.array)].sort(),[0,1,2])
 assert.equal(ray.count,position.count)
 const sides=id=>new Set(Array.from(ray.array,(n,i)=>n===id?Math.sign(position.getZ(i)):0).filter(Boolean))
 for(const id of [2,4])assert.deepEqual(sides(id),new Set([-1,1]),'missing pectoral or eye')
 for(const id of [1,3]){
    const y=Array.from(ray.array,(n,i)=>n===id?position.getY(i):0)
    assert(Math.min(...y)<-.1&&Math.max(...y)>.1,'missing upper or lower fin')
 }
 const low=Array.from(species.array,(n,i)=>level-attributes.orbit.getY(i)).filter(d=>d>20)
 assert(low.length>=6,'the lowest arch has no passing shoal')
 fish.material.dispose()
 fish.geometry.dispose()
})

test('All shoals clear the arch stones and submerged roots across their full orbits',()=>{
 const wet=airspace(street),fish=silver({})
 const {orbit,channel}=fish.geometry.attributes
 assert(orbit.count>100)
 for(let k=0;k<orbit.count;k++){
    const length=channel.getW(k)
    const y=orbit.getY(k)
    // Include the full spread of the ribbon tail, yaw, bank and fin beat.
    assert(y+.064+length*.70<level)
    for(let i=0;i<128;i++){
       const a=i*Math.PI/64
       const x=orbit.getX(k)+channel.getX(k)*Math.sin(a)
       const z=orbit.getZ(k)+channel.getY(k)*Math.cos(a)
       for(const height of [y-.063,y,y+.063]){
          assert(wet.at(x,height,z)>length*.70,'Fish '+k+' intersects masonry near '+[x,height,z])
       }
    }
 }
 fish.material.dispose()
 fish.geometry.dispose()
})

test('The collapsed ends are real dry banks with room to swim past their toes',()=>{
 // Probe the turf and the adjacent blind channel from the same frame.
 const deg=Math.PI/180
 for(const [a,u,z,wet] of [[0,-3.91,20.637,-3.44],[0,3.967,26.53,3.19],
     [-47.28,-1.98,31.18,-1.31],[-28.43,2.52,31.43,1.89],[64.3,-3.94,30.539,-3.18]]){
    const at=l=>[l*Math.cos(a*deg)+z*Math.sin(a*deg),z*Math.cos(a*deg)-l*Math.sin(a*deg)]
    const bank=at(u),channel=at(wet)
    assert(shore(...bank)>.092,'collapsed end '+a+' at '+bank)
    assert(track.probe(bank[0],bank[1],level,.173,.21)>level,'no walkable return')
    assert.equal(reservoir(...bank),undefined)
    travel([[...bank,level],channel,bank])
    assert(shore(...channel)<-.144,'narrowed the swim channel '+a)
    assert.equal(waterLevelAt(channel[0],level-.04,channel[1]),level)
 }
})

test('Swimmers can scramble onto open turf around the entire network without a false fall',()=>{
 let approaches=0
 // Start below the waterline, step onto the silt and continue up to the
 // lawn. Use the moving character footprint rather than safe spawn space.
 for(const b of basins)for(const e of b.lines){
    for(let s=.197;s<e.L-.115;s+=.228){
       const x=e.x+s*e.a/e.L,z=e.z+s*e.b/e.L
       const point=t=>[x+t*e.nx,z+t*e.nz]
       if(edge(b,...point(-.354))>-.345||edge(b,...point(.208))<.174)continue
       const [u,v]=point(-.354),y=track.probe(u,v,level,.168,.206)
       if(!Number.isFinite(y)||y>level-.066)continue
       const p=new Vector3(u,y,v),walker={}
       for(let j=0;j<92;j++){
          const moved=track.move(p,.007*e.nx,.007*e.nz,walker)
          assert(!walker.leftGround,'lost footing at '+b.id+' / '+p.toArray())
          if((p.x-x)*e.nx+(p.z-z)*e.nz>.165){
             approaches++
             break
          }
          if(moved<.002||j===91){
             // The column bases, the animal ledge and tower walls are
             // solid. An overhang of grass cannot act like a wall.
             const ahead=track.contact(p.x+.008*e.nx,p.y,p.z+.008*e.nz,.051)
             assert.match(ahead?.wall??'',/^(post|tower|shoreline_)/,'blocked by the bank at '+p.toArray())
             break
          }
       }
    }
 }
 assert.ok(approaches>590,'too few clear returns '+approaches)
})

function travel(stops){
 let [u,v,y=32.08]=stops[0]
 const p=new Vector3(u,track.probe(u,v,y,.2,.23),v)
 for(let i=1;i<stops.length;i++){
    const [x,z]=stops[i],dx=x-p.x,dz=z-p.z,n=Math.ceil(Math.hypot(dx,dz)/.016)
    for(let j=0;j<n;j++){
       const last=p.y
       const moved=track.move(p,dx/n,dz/n)
       if(!Number.isFinite(p.y)||moved<.51*Math.hypot(dx,dz)/n||Math.abs(last-p.y)>.029)
          assert.fail('Unwalkable step at '+p.toArray()+' from '+last+' on '+track.surface())
    }
    assert(Math.hypot(p.x-x,p.z-z)<.045,p.toArray()+' failed to reach '+[x,z])
 }
 return p
}
test('Adjoining blocks under the tower flowers form one weathered sill without vertical sky slits',async()=>{
 const {Raycaster}=await import('three')
 const pieces=surface.children.filter(m=>m.userData.source==='grassTower'&&['stone','flint','facing','recess','walkstone','paver'].includes(m.userData.surface))
 const [x,z]=hilltop(),ray=new Raycaster()
 for(let k=0;k<9;k++){
    const a=causeway+.231+(k+.5)*.175
    const near=new Vector3(Math.sin(a),0,Math.cos(a))
    ray.set(new Vector3(x,crest+.082,z).addScaledVector(near,2.57),near)
    const d=ray.intersectObjects(pieces,false)[0]?.distance
    assert.ok(d>.068&&d<.349,'open vertical joint '+[k,d])
 }
})

test('No rounded bed of turf or flower stalk hangs unsupported inside the tower stair',()=>{
 const sn=Math.sin(causeway),cs=Math.cos(causeway)
 let checked=0
 for(const m of surface.children){
    if(m.userData.source!=='grassTower'||!['bush','petal'].includes(m.userData.surface))continue
    const p=m.geometry.attributes.position
    for(let i=0;i<p.count;i++){
       const u=cs*p.getX(i)-sn*p.getZ(i)-watchSteps.u,z=sn*p.getX(i)+cs*p.getZ(i)-outpost
       if(z>.48&&Math.hypot(u+watchSteps.u,z)<2.66&&u+watchSteps.u>.44&&u+watchSteps.u<2.07)assert.ok(p.getY(i)>crest-.066,'beds penetrating the vault')
       if(z<watchSteps.z+.04||z>-.15||p.getY(i)<crest-.11||Math.abs(u)>.77)continue
       checked++
       assert.ok(Math.abs(u)>.343,'floating '+m.userData.surface+' at '+u+', '+z)
    }
 }
 assert.ok(checked>120,'test expected a planted border')
})

test('The garden, bridge, tower and gate steps work in both directions',()=>{
 const at=r=>hilltop(0,r-outpost)
 for(const route of [
    [[-15.35,18.1],[-17.86,18.107],[-19.16,19.512],[-19.681,22.318],at(33.28),[...at(49.42),32.54]],
    [[.75,29.8],[.73,28.32],[.7,25.38],[.63,23.07]],
    [[0,25.42,31.96],[0,28.46]],
    [[-7.04,19.36],[-7.04,16.45,32.14]]
 ]){
    travel(route)
    travel(route.reverse())
 }
 for(const {spawn:[x,z,,y],id} of visits){
    const support=track.probe(x,z,y,.12,.12)
    assert(Math.abs(support-y)<.046)
    assert.equal(waterSide({x,z,y:support}),id==='cistern')
 }
})
test('The sundial lane curves into the small bridge with no blind mitre or missing footing',async()=>{
 const {roads}=await import('../v2/庭院.js')
 const line=roads.find(row=>row.at(-1)[1]===30.693)
 const path=line.map(([x,z])=>[x,z])
 let last
 for(let i=1;i<path.length;i++){
    const [x,z]=path[i],a=path[i-1]
    const angle=Math.atan2(x-a[0],z-a[1])
    if(last!=null)assert.ok(Math.abs(angle-last)<.38,'abrupt change of bearing '+(angle-last))
    last=angle
 }
 travel(path)
 travel(path.reverse())
})

test('A weathered garden avenue keeps its centre while its shoulders recede in distinct patches',()=>{
 const flags=surface.children.find(o=>o.userData.surface==='path').geometry.attributes.position
 const spans=Array.from({length:20},()=>[0,0])
 for(let i=0;i<flags.count;i++){
    const x=flags.getX(i),dz=flags.getZ(i)-19.02
    if(x< -5||x>=5||Math.abs(dz)>.764||flags.getY(i)<32.038)continue
    const band=spans[Math.floor((x+5)*2)],side=+(dz>0)
    band[side]=Math.max(band[side],Math.abs(dz))
 }
 for(const [a,b] of spans)assert.ok(Math.min(a,b)>.287&&Math.max(a,b)<.727)
 const widths=spans.map(([a,b])=>a+b)
 assert.ok(Math.max(...widths)-Math.min(...widths)>.337,'uniform pavement')
 assert.ok(spans.filter(([a,b])=>Math.abs(a-b)>.075).length>5)
 travel([[-5,19.02,32.06],[5,19.02]])
})

test('The sill is walkable and the map landing leaves the colony undisturbed',()=>{
 const stop=visits.find(v=>v.id==='cistern')
 const [x,z,bearing,y]=stop.spawn
 const narrow=arrival(stop,412,879)
 assert.deepEqual(narrow.spawn.slice(0,2),[x,z])
 assert(narrow.spawn[2]<bearing-32)
 assert.equal(arrival(stop,1920,1080).spawn[2],bearing)
 assert.equal(arrival(visits[1],390,844),visits[1])
 const visitor={at:new Vector3(x,y,z),speed:0}
 for(const a of family)assert(Math.abs(track.probe(a.x,a.z,sill.y,.115,.142)-sill.y)<.001)
 const route=[[x,z,y],[.73,28.336],[sill.x,sill.z+.063]]
 travel(route)
 travel(route.reverse())
 const sample=colony()
 for(let j=0;j<=180;j++)assert(sample(j/30,visitor).every(p=>p.run===0))
})

test('A small and a grown shore creature can turn on the shared ledge without swapping order',()=>{
 const list=colony()
 const sizes=family.map(v=>v.size)
 assert.ok(Math.max(...sizes)>1.72*Math.min(...sizes))
 for(let i=0;i<900;i++){
    const group=list(i/36)
    for(let j=1;j<group.length;j++){
       const a=group[j-1],b=group[j]
       assert.ok(b.x>a.x&&Math.hypot(a.z-b.z,a.x-b.x)>.25*(a.size+b.size),'overlapping bodies at '+[i,j])
    }
 }
})

test('Coats keep shoulder room both while drinking and when startled together',()=>{
 const visit={at:new Vector3(sill.x,sill.y,sill.z+.058),speed:2},poses=colony()
 const widths=family.map(a=>a.breadth)
 assert.ok(Math.max(...widths)>1.15*Math.min(...widths))
 for(let i=0;i<60*45;i++){
    const t=i/60
    visit.at.x=sill.x+.17*Math.sin(5*t)
    const list=poses(t,t>35&&t<43?visit:null)
    for(let j=1;j<list.length;j++){
       const a=list[j-1],b=list[j]
       const contact=.36*(a.size*a.breadth+b.size*b.breadth)
       assert.ok(Math.hypot(a.z-b.z,a.x-b.x)>contact,'coat overlap at '+[t,j])
    }
 }
})

test('Individual drinks reach the pool and the nearest dragonfly draws a delayed pounce',()=>{
 const sample=colony(),still=colony(),drinking=new Set(),hunters=new Set()
 let previous
 for(let j=0;j<60*33;j++){
    const t=j/60,list=sample(t),quiet=still(t,null,true)
    assert(quiet.every(p=>!p.dive&&!p.lift))
    for(const [i,p] of list.entries()){
       if(previous){
          const a=previous[i]
          assert(Math.hypot(p.x-a.x,p.z-a.z,p.y-a.y)<.006,'abrupt motion at '+t)
       }
       if(p.dive>.99){
          drinking.add(i)
          assert(p.z<sill.z&&p.pitch<-.8)
          const chin=p.y+p.size*(.527*p.stretch*Math.sin(p.pitch)-.062*p.inhale*Math.cos(p.pitch))
          assert(Math.abs(chin-level)<.006)
       }
       if(p.lift>.85){
          hunters.add(i)
          const d=skim(t-.119)
          assert(Math.hypot(d.x-p.x,d.z-p.z)<.089)
       }
    }
    previous=list
 }
 assert.equal(drinking.size,3)
 assert.equal(hunters.size,2)
})

test('Kits doze at different times and wake as footsteps approach the bank',()=>{
 const sample=colony()
 const sleeping=new Set()
 for(let k=0;k<60*16;k++){
    const t=k/60,group=sample(t)
    for(const i of [2,5])if(!sleeping.has(i)&&group[i].eyes<.18&&group[i].inhale<.90&&group[i].stretch<.93){
       const neighbour=group[i===2?5:2]
       if(neighbour.eyes<.75||neighbour.stretch<.93)continue
       sleeping.add(i)
       const visit=colony(),a=family[i]
       visit(t)
       let awake
       for(let j=1;j<=20;j++)awake=visit(t+j/60,{at:new Vector3(a.x,sill.y,a.z+.256),speed:1})[i]
       assert(awake.inhale>.911&&awake.stretch>.935,'still curled up beside the walker')
       if(sleeping.size===2)return
    }
 }
 assert.fail('both kits must have a turn sleeping independently')
})

test('The taper is closed even at the final latitude and turns around the animal instead of forming a stiff extension',()=>{
 const group=new Group(),sample=colony(),rig=tails()
 shoreLife(group,{uSun:{value:new Vector3(0,1,0)},uHour:{value:0},uScurry:{value:family.map(()=>new Vector3())}},{hit:()=>{}})
 const {position,normal,brush}=group.children[0].children[0].geometry.attributes
 let cap=0,base=0,shoulder=0
 for(let i=0;i<position.count;i++){
    if(brush.getX(i)!==1)continue
    const r=Math.hypot(position.getX(i),position.getY(i)),u=position.getZ(i)
    assert.ok(Number.isFinite(r+normal.getX(i)+normal.getY(i)+normal.getZ(i)))
    if(!u)base=Math.max(base,r)
    if(u>.807&&u<.854)shoulder=Math.max(shoulder,r)
    if(u===1){assert.ok(r<1e-6);cap++}
 }
 assert.ok(cap>12&&shoulder<.751*base&&shoulder>.586*base)
 const list=sample(3.782,null,true)
 rig.update(3.782,list)
 const turns=list.map((_,i)=>{
    const b=rig.bones.slice(i*(joints+1),(i+1)*(joints+1))
    return b[2].clone().sub(b[0]).angleTo(b.at(-1).clone().sub(b.at(-3)))
 })
 assert.ok(turns.filter(t=>t>.9).length>=4)
 for(const m of group.children[0].children){m.geometry.dispose();m.material.dispose()}
})

test('At rest the two exposed tails curl apart and cast a shadow from the same articulated bones',()=>{
 const sample=colony(),rig=tails(),spread=[]
 for(let f=0;f<300;f++){
    const list=sample(f/60,null,true)
    rig.update(f/60,list)
    if(f%45!==0)continue
    const offsets=list.map(({heading,size},i)=>{
       const start=i*(joints+1),a=rig.bones[start],b=rig.bones[start+joints]
       const lateral=(b.x-a.x)*Math.cos(heading)+(b.z-a.z)*Math.sin(heading)
       return lateral/size
    })
    spread.push(offsets[0]-offsets.at(-1))
 }
 assert(Math.min(...spread)>.224,'resting tails should not point in parallel')
 const world=new Group()
 const env={uSun:{value:new Vector3(0,1,0)},uHour:{value:0},uScurry:{value:family.map(()=>new Vector3())}}
 shoreLife(world,env,{hit:()=>{}})
 const [animals,shadow]=world.children[0].children
 assert.equal(animals.material.uniforms.joints,shadow.material.uniforms.joints)
 assert.equal(animals.material.uniforms.sill,shadow.material.uniforms.sill)
 for(const m of world.children[0].children){m.geometry.dispose();m.material.dispose()}
})

test('The litter scatters, pauses and returns in stages across frame rates with trailing, flexible tails',()=>{
 const visitor={at:new Vector3(sill.x,sill.y,sill.z+.07),speed:3}
 const passes=[24,60,120].map(hz=>{
    const sample=colony(),rig=tails(),out=[],home=[]
    for(let f=0;f<=10*hz;f++){
       const t=f/hz,list=sample(t,t>=1&&t<=3?visitor:null)
       rig.update(t,list)
       if(t>=2&&t<=4)assert(list.every(p=>p.run===1&&p.z>sill.z+.25))
       for(const [i,p] of list.entries()){
          if(p.run>.5&&!out[i])out[i]=t
          if(t>3&&!p.run&&!home[i])home[i]=t
          const start=i*(joints+1)
          for(let j=start+1;j<=start+joints;j++){
             const d=rig.bones[j].distanceTo(rig.bones[j-1])
             assert(d>.3*p.size/joints&&d<1.22*p.size/joints,'tail joint at '+t+' / '+i)
          }
       }
    }
    assert.equal(out.length,6)
    assert.equal(home.length,6)
    assert(Math.max(...out)-Math.min(...out)>.08)
    assert(Math.max(...home)-Math.min(...home)>2)
    return [...out,...home]
 })
 for(const times of passes)times.forEach((t,i)=>assert(Math.abs(t-passes[0][i])<.072))
})

test('Tails trail into the flowers before either visitor steps past the sill',()=>{
 function cross(hz,pace,sign,z,other){
  const sample=colony(),rig=tails()
  const p={x:0,y:sill.y,z:sill.z+z},alone={at:p,speed:pace},pair={at:{x:sill.x+2,y:sill.y,z:sill.z},speed:0,companion:p,companionSpeed:pace}
  let shortest=1
  for(let j=0;j<hz*(.71+13.6/pace);j++){
    const t=j/hz
    p.x=sill.x+sign*((t-.6)*pace*.1-.68)
    const list=sample(t,other?pair:alone)
    rig.update(t,list)
    for(const [i,a] of list.entries()){
     for(let k=0;k<=joints;k++){
       const b=rig.bones[i*(joints+1)+k]
       // Include the front foot, not just the centre of the visitor.
       const dx=sign*(b.x-p.x),dz=b.z-p.z
       const d=Math.hypot(Math.max(0,dx-(.032+pace*.002),-dx-.022),dz)-.18*a.size
       shortest=Math.min(shortest,d)
     }
    }
  }
  return shortest
 }
 for(const [hz,speed] of [[24,1.46],[60,6.31],[90,1.27]]){
    for(const sign of [-1,1]){
       const gap=cross(hz,speed,sign,.127,sign>0)
       assert(gap>.022,'tail crossed a planted boot at '+[hz,speed,sign,gap])
    }
 }
})

test('The animals crouch under cover until the visitor leaves the flowers too',()=>{
 const sample=colony(),a=family[4]
 const near={at:new Vector3(a.x,sill.y,a.z),speed:0}
 const within={at:new Vector3(a.nestX,sill.y,a.nestZ),speed:0}
 for(let f=0;f<=12*30;f++){
    const t=f/30
    const p=sample(t,t<2?near:t<8?within:null)[a.i]
    if(t>1&&t<=8.8){
       assert.equal(p.run,1)
       assert(p.inhale<.87)
    }
    if(t>11.5)assert.equal(p.run,0)
 }
})

test('The litter takes shelter short of boots already planted in the rear flower bed',()=>{
 for(const hz of [24,60,120]){
    const sample=colony(),a=family[4],b=family[1]
    const w={at:new Vector3(a.nestX,sill.y,a.nestZ),speed:0,
       companion:new Vector3(b.nestX,sill.y,b.nestZ),companionSpeed:0}
    let last
    for(let j=0;j<3*hz;j++){
       // First startle the litter from the stone. Both travellers
       // then step back and wait on the normal hiding places.
       const visitor=j<hz?{...w,at:new Vector3(sill.x,sill.y,sill.z+.095),speed:3}:w
       const poses=sample(j/hz,visitor)
       if(j>hz&&last)assert.ok(Math.abs(poses[a.i].z-last)<.089)
       if(j>1.65*hz)for(const body of poses){
          for(const p of [w.at,w.companion])assert.ok(Math.hypot(p.x-body.x,p.z-body.z)>.076)
       }
       last=poses[a.i].z
    }
 }
})

test('Both travellers independently scatter the litter, including a companion waiting among the flowers',()=>{
 const sample=colony(),a=family[4]
 const child=new Vector3(a.x,sill.y,a.z)
 const w={at:new Vector3(a.x+1,sill.y,a.z),speed:0,companion:child,companionSpeed:3.2}
 for(let f=0;f<=360;f++){
    const t=f/30
    if(f===60)child.set(a.nestX,sill.y,a.nestZ)
    if(f===240)child.y+=2
    const p=sample(t,w)[a.i]
    if(t>1&&t<8.8)assert.equal(p.run,1)
    if(t>11.5)assert.equal(p.run,0)
 }
})

test('Three wading pools have rooted underwater leaves, stones below the swimmers and open sightlines',async()=>{
 const {shoalGardens}=await import('../v3/浅滩.js')
 const root=new Group()
 shoalGardens(root)
 assert.equal(root.children.length,3)
 const pools=[[17.3,19.65,4.61],[24.35,-5.24,4.15],[20.2,-14,0]]
 for(const [i,{geometry:g,userData:o}] of root.children.entries()){
    const [x,z,r]=pools[i]
    const {position:p,uv}=g.attributes
    let roots=0,tips=0,scree=0
    const directions=new Set()
    for(let j=0;j<p.count;j++){
       const u=p.getX(j)-x,v=p.getZ(j)-z,y=p.getY(j)
       const far=r?Math.hypot(u,v):Math.max(Math.abs(u)/1.641,Math.abs(v)/3.078)
       assert.ok(far<(r||1)&&y<32.074&&y>=32.029,'geometry escaped the water '+[i,u,y,v])
       directions.add(Math.floor(5*Math.atan2(u,v)/Math.PI))
       if(uv.getX(j)<-500){
          scree++
          assert.ok(y<(r?32.048:32.05))
       }else if(uv.getY(j)>.9)tips++
       else if(uv.getY(j)<.001)roots++
    }
    assert.equal(o.surface,'pad')
    assert.ok(roots>75&&scree>120&&tips>80&&directions.size>=6)
    assert.ok(g.index.count<100000)
 }
})

test('Koi avoid the same submerged foot before and after a change of leader',()=>{
 const world=new Group()
 koi(world)
 const move=shoal(world),fish=world.children[0]
 fish.geometry.computeBoundingBox()
 const foot=fish.geometry.boundingBox.getCenter(new Vector3())
 foot.y=32.04
 const far=foot.clone().add(new Vector3(2,0,2)),dry=foot.clone()
 dry.y+=.16
 const simulate=(a,b)=>{
    move(0,null,far,far)
    move(.16,null,a,b)
    return fish.position.clone()
 }
 const still=simulate(far,far),first=simulate(foot,far),second=simulate(far,foot)
 assert(first.distanceTo(still)>.052)
 assert(second.distanceTo(first)<1e-6)
 assert(simulate(dry,foot).distanceTo(second)<1e-6)
 assert(simulate(far,dry).distanceTo(still)<1e-6)
})

test('The rectangular spring has a shoal inside the submerged coping through turns and avoidance',()=>{
 const world=new Group()
 koi(world)
 const move=shoal(world)
 const spring=world.children.flatMap(o=>{
    o.geometry.computeBoundingBox()
    const p=o.geometry.boundingBox.getCenter(new Vector3())
    return Math.abs(p.z+14)<3.08?[{p,o}]:[]
 })
 assert(spring.length>=6,'no life under the pads in the spring')
 const visitor=new Vector3(),fish=new Vector3()
 let span=0
 for(let i=0;i<720;i++){
    visitor.set(20.2+1.21*Math.sin(.037*i),32.042,-14+2.6*Math.cos(.037*i))
    move(i/10,null,i%2?visitor:null,i%2?null:visitor)
    for(const {p,o} of spring){
       fish.copy(p).applyQuaternion(o.quaternion).add(o.position)
       assert.ok(Math.abs(fish.x-20.2)<1.328&&Math.abs(fish.z+14)<2.761)
       assert.ok(fish.y>32.05&&fish.y<32.065)
       span=Math.max(span,fish.distanceTo(p))
    }
 }
 assert.ok(span>3)
})

test('Carp cross both ends of the long pool even while the visitor waits quietly',()=>{
 const pool=new Group()
 koi(pool)
 const move=shoal(pool)
 const school=pool.children.flatMap(o=>{
    o.geometry.computeBoundingBox()
    const p=o.geometry.boundingBox.getCenter(new Vector3())
    return Math.abs(p.z+14)<3.08?[{p,o}]:[]
 })
 // A few seconds without a fish is natural. An entire turn without
 // a single nearby fish used to make the end by the steps look empty.
 const waits=[0,0,0,0],edges=[[0,2.79],[0,-2.79],[1.55,0],[-1.55,0]]
 const at=new Vector3()
 for(let frame=0;frame<1200;frame++){
    move(frame*.2)
    for(const [k,[x,z]] of edges.entries()){
       const near=school.some(({p,o})=>{
          at.copy(p).applyQuaternion(o.quaternion).add(o.position)
          return Math.hypot(at.x-20.2-x,at.z+14-z)<1.52
       })
       waits[k]=near?0:waits[k]+1
       assert.ok(waits[k]<45,'empty bank '+k+' at '+frame*.2)
    }
 }
})

test('A sip creates one wake even when the mirror draws again, and distant cameras stop the rig',()=>{
 const world=new Group(),camera=new PerspectiveCamera(),hits=[]
 const env={uSun:{value:new Vector3(0,1,0)},uHour:{value:0},uScurry:{value:family.map(()=>new Vector3())}}
 const frame=shoreLife(world,env,{hit:at=>hits.push(at)})
 const [group]=world.children
 camera.position.set(sill.x,sill.y+.25,sill.z-.43)
 frame(0,camera,{})
 assert(group.visible)
 assert.equal(group.children[0].geometry.instanceCount,6)
 assert.equal(hits.length,0)
 for(let i=1;i<=60;i++)frame(i/60,camera,{})
 frame(1,camera,{})
 assert.equal(hits.length,1)
 assert(hits[0].z<sill.z&&hits[0].strength>0)
 const traveller={at:new Vector3(sill.x,sill.y,sill.z+.075),speed:4}
 for(let i=61;i<=83;i++)frame(i/60,camera,{traveller})
 assert(env.uScurry.value.some(p=>p.z>.4))
 camera.position.set(0,40,-12)
 frame(2,camera,{traveller})
 assert(!group.visible&&env.uScurry.value.every(p=>!p.z))
 for(const m of group.children){m.geometry.dispose();m.material.dispose()}
})

test('The free lens dives only at the submerged street and can resurface at different frame rates',()=>{
 function swim(hz,x){
    const nav=navigation(air)
    function hold(key,t){
       nav.key({code:key},{focus:[x,32.44,24.68],span:1.681,distance:1.44,az:0,el:0,moveX:0,moveY:0},1460,840)
       for(let i=0;i<Math.round(t*hz);i++)nav.advance(1/hz)
       nav.up({code:key})
       return nav.status()
    }
    const down=hold('KeyQ',5.5)
    assert(down.eye.every(Number.isFinite))
    const up=hold('KeyE',6.6)
    assert(!up.diving&&up.eye[1]>level)
    return down
 }
 const dives=[30,60,120].map(fps=>swim(fps,.03))
 for(const d of dives){
    assert(d.diving&&d.eye[1]<level-5)
    assert(Math.abs(d.eye[1]-dives[0].eye[1])<.048)
 }
 assert(!swim(60,-6.53).diving)
})
test('A visitor at the side canal can look into the street without crossing the column',()=>{
 const at=new Vector3(-3.314,level-.098,21.29)
 const w={clock:0,at:at.clone()},cuts=[]
 const frame={traveller:w,az:103,el:22,span:.5,distance:.4,focus:[-3.24,32.153,21.28]}
 assert(waterSide(w.at))
 assert(!waterSide(new Vector3(at.x,23.5,at.z)))
 gaze(w,false,t=>cuts.push(t))
 onShore(frame)
 assert(w.gaze.sample.pos.z>27.5)
 gaze(w,false,t=>cuts.push(t))
 assert.equal(onShore(frame),frame)
 assert(at.equals(w.at))
 assert.equal(cuts.length,2)
})
test('The bank tour keeps the traveller on the ground, returns cleanly and respects reduced motion',()=>{
 const w={clock:0}
 const frame={traveller:w,az:179,el:15,span:.63,distance:.55,focus:[.73,32.21,28.46]}
 const read=t=>{w.clock=t;return onShore(frame)}
 gaze(w,false)
 let last
 for(let i=0;i<=20*60;i++){
    const shot=read(i/60)
    assert(shot.diving)
    const cam=w.gaze.sample.pos
    if(last)assert(last.distanceTo(cam)<.071)
    last=cam
 }
 assert(last.y<level-11)
 assert(read(42).el< -72)
 assert(w.gaze.sample.pos.equals(last))
 gaze(w,false)
 assert.equal(read(w.clock+2),frame)
 assert(!w.gaze)
 gaze(w,true)
 const still=read(22.1)
 assert.deepEqual(read(24).focus,still.focus)
 gaze(w,true)
 assert.equal(read(24),frame)
})
test('A swimmer eases into the stroke, pushes water with both arms and stands again',()=>{
 const swimmer={swim:0,paddle:0,stroke:0,speed:2.26,heading:.74,
    at:new Vector3(.2,31.968,25),waterEvents:{marks:[],push(p,h){this.marks.push({...p,h})}}}
 for(let j=0;j<180;j++)afloat(swimmer,1/60,.107)
 assert(swimmer.swim>.999&&swimmer.paddle>.999)
 const events=swimmer.waterEvents.marks
 assert(events.length>=4&&events.length%2===0)
 const [l,r]=events
 assert.equal(l.h,level)
 assert(Math.abs(Math.hypot(r.x-l.x,r.z-l.z)-.086)<.0001)
 swimmer.at.y=level-.03
 for(let j=0;j<46;j++)afloat(swimmer,1/60,.03)
 assert.equal(swimmer.swim,0)
 assert.equal(swimmer.paddle,0)
})
test('The free lens can swim home from beneath the vault and cannot exit through the grass',()=>{
 const p=new Vector3(.03,level+.146,26)
 let wet=false
 function move(y,z,n){
    const step=new Vector3(0,y/n,z/n)
    for(let i=0;i<n;i++)wet=air.lens.travel(air,p,step,wet)
 }
 move(-6.1,0,311)
 move(0,-5.83,285)
 assert(wet&&p.z<21&&p.y<level-5)
 move(6.8,0,318)
 assert(wet&&p.y<level-.11&&edge(basins[0],p.x,p.z)>1)
 move(0,6,302)
 assert(p.z>25&&edge(basins[0],p.x,p.z)<-1)
 move(1.9,0,99)
 assert(!wet&&p.y>level+.15)
})
test('Q/E, drag and zoom take over the tour without moving the character or resuming the rail',()=>{
 const w={clock:0,at:new Vector3(.73,32.119,28.46)}
 const origin=w.at.clone(),frame={traveller:w,az:0,el:21,span:.52,distance:.55,focus:[.73,32.21,28.46]}
 assert.equal(steerGaze(w,1),false)
 gaze(w,false)
 onShore(frame)
 w.clock=7.46
 const start=onShore(frame)
 const eye=w.gaze.sample.pos
 assert(steerGaze(w,.411,-.37,.79))
 const pan=onShore(frame)
 assert(w.gaze.sample.pos.equals(eye)&&pan.span<start.span)
 assert.notEqual(pan.az,start.az)
 w.clock+=8
 assert.deepEqual(onShore(frame).focus,pan.focus)
 steerGaze(w,0,0,1,4)
 onShore(frame)
 assert(w.gaze.sample.pos.y<eye.y-1.5)
 steerGaze(w,0,0,1,-7)
 onShore(frame)
 assert(w.gaze.sample.pos.y>level)
 gaze(w,false)
 w.clock+=2
 assert.equal(onShore(frame),frame)
 assert(w.at.equals(origin))
})
test('P hands every point on the submerged route to the free lens without a cut',()=>{
 const nav=navigation(air),traveller={clock:0}
 const frame={traveller,az:0,el:25,span:.74,distance:.63,focus:[.72,32.19,28.4]}
 gaze(traveller,false)
 let passed=0
 for(let i=0;i<360;i++){
    traveller.clock=i/18
    const route=onShore(frame),{sample}=traveller.gaze
    if(sample.pos.y>=level)continue
    assert(nav.enterStreet(sample,1536,864))
    const eye=nav.status().eye
    assert(nav.diving&&nav.mode==='free')
    assert(new Vector3(...eye).distanceTo(sample.pos)<.00001)
    const moved=nav.frame({},1536,864)
    assert(Math.abs(moved.az-route.az)<1e-5&&Math.abs(moved.el-route.el)<1e-5)
    assert(Math.abs(moved.span/moved.distance-route.span)<1e-5)
    passed++
 }
 assert(passed>200)
 nav.panorama()
 assert(!nav.diving)
})

test('Workshop shell normals match Three at shared edges, poles and the Uint32 boundary',()=>{
 const w=workshop()
 function check(g){
    const ref=new BufferGeometry()
    ref.setIndex(g.index)
    ref.setAttribute('position',g.attributes.position)
    ref.computeVertexNormals()
    const a=g.attributes.normal,b=ref.attributes.normal
    assert.equal(a.version,b.version)
    assert.equal(a.itemSize,b.itemSize)
    assert.deepEqual(a.array,b.array)
 }
 const p=[0,1,0, 0,0,1, 1,0,-2, 1e-7,.138,1, 0,0,1, 4,1,2]
 check(w.raw(p,null))
 check(w.raw(p,[0,1,2,2,1,3,2,4,3,0,2,2,0,4,1]))
 assert.equal(w.raw(p,[0,1,2],false).attributes.normal,undefined)
 const large=new Float32Array(65536*3)
 large.set(p)
 large.set([2,-.013,5],65535*3)
 check(w.raw(large,[0,1,65535,65535,0,2,1,2,3]))
 const rings=Array.from({length:7},(_,j)=>Array.from({length:11},(_,i)=>
    new Vector3(j*Math.cos(i*.6),.11*j,j*Math.sin(i*.6))))
 for(const flip of [true,false])for(const close of [true,false])check(w.skin(rings,flip,close))
})
