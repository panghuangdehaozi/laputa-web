import {measureBounds,measureBox} from '../v2/包围.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {workshop} from '../v2/造型.js'
import {colored} from '../v2/彩绘.js'
import {pigment,library} from '../v2/材质.js'
import {fortress} from '../v2/城体.js'
import {wharf} from '../v2/泊台.js'
import {port} from '../v2/下城.js'
import {routesIn} from '../v2/旅人/随行.js'
import {companions,shadowKit} from '../v2/旅人/同行者.js'
import {buildPort} from '../v2/尺度.js'
import {greet} from '../v2/港客.js'
import {arrival} from '../v2/北港.js'
import {survey} from '../v2/旅人/踏勘.js'
import {interiorLight} from '../v3/内景/天光.js'
globalThis.LOOMS=['A','B'].map(name=>new Uint8Array(readFileSync(new URL('../v2/旅人/'+name+'.ao',import.meta.url))))
test('A gangway finishes exactly at its stop on the clock boundary and in a photograph',()=>{
   const eye={x:0,y:1,z:-31}
   for(const dt of [.125,.0625,.25,15]){
      const link=new T.Mesh()
      link.userData.source='gangways'
      const port=arrival({children:[link]})
      for(let i=1;i<15/dt;i++)port.advance(dt,eye)
      assert.ok(port.dz<0)
      port.advance(dt,eye)
      assert.equal(port.elapsed,15)
      assert.ok(port.dz===0&&port.bridge.z===0&&link.position.z===0,'bridge stopped short by '+port.dz)
      port.advance(2,eye)
      assert.ok(port.dz===0&&port.traffic>0)
      assert.ok(port.present(14.96).dz<0)
      assert.ok(port.present(15).dz===0&&port.present(15.5).dz===0)
      assert.ok(port.present().dz===0&&link.position.z===0)
   }
})

test('Only the last step of an extending bridge triggers a connection notice',()=>{
   const eye={x:0,y:1,z:-31}
   for(const hz of [8,16,24,30,45,60,90,120,144,240]){
      const port=arrival({children:[]})
      let notices=0
      while(port.elapsed<16){
         const opening=port.dz<0
         port.advance(1/hz,eye)
         if(opening&&port.dz===0)notices++
         if(port.elapsed<15)assert.ok(port.dz<0,'premature stop at '+[hz,port.elapsed,port.dz])
         else assert.ok(port.dz===0)
      }
      assert.equal(notices,1,'connection count at '+hz+' Hz')
   }
})

test('Projection keeps the first corner order across three axes and a shared unwrap',()=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute([1,2,3, 2,2,3, 1,3,3, 1,2,4],3))
   g.setAttribute('grainMap',new T.Float32BufferAttribute([.25,.75, NaN,0, NaN,0, NaN,0],2))
   g.setIndex([0,1,2, 0,2,3, 0,3,1, 1,2,0])
   g.computeVertexNormals()
   const o=new T.Mesh(g)
   o.userData={surface:'limeFlag',source:'trim'}
   pigment(new T.Group().add(o))
   const {index,attributes:{position,normal,uv}}=o.geometry
   const order=[0,1,2,2,3,3,1]
   assert.deepEqual(Array.from(index.array),[0,1,2, 0,3,4, 0,5,6, 1,2,0])
   const pitch=1/library.limeFlag[2]
   assert.deepEqual(uv.array,new Float32Array([.25,.75,...[2,2, 1,3, 3,3, 4,2, 1,4, 2,3].map(n=>n*pitch)]))
   for(const a of [position,normal]){
      const src=a===position?g.attributes.position:g.attributes.normal
      assert.deepEqual(Array.from(a.array),order.flatMap(i=>Array.from(src.array.subarray(i*3,i*3+3))))
   }
})

test('Projection scratch stays local to a batch and leaves each finished mesh independent',()=>{
   function piece(n,i){
      const g=new T.PlaneGeometry(i+1,1,n,n)
      if(i%2)g.setAttribute('grainMap',g.attributes.uv.clone())
      const o=new T.Mesh(g)
      o.userData={source:'wall'+i,surface:'limeFlag'}
      return o
   }
   // Include a 32-bit bound that compacts to 16 bits, one that stays
   // 32-bit, then shrink and reuse the bank on mixed small pieces.
   const sizes=[2,149,256,1,13,4]
   const group=new T.Group()
   sizes.forEach((n,i)=>group.add(piece(n,i)))
   pigment(group)
   const seen=new Set()
   for(const [i,o] of group.children.entries()){
      const single=new T.Group()
      single.add(piece(sizes[i],i))
      const g=o.geometry,ref=pigment(single).children[0].geometry
      assert.equal(g.index.array.constructor,sizes[i]===256?Uint32Array:Uint16Array)
      for(const k of ['position','normal','color','uv','index']){
         const a=k==='index'?g.index:g.attributes[k]
         const b=k==='index'?ref.index:ref.attributes[k]
         assert.deepEqual(a.array,b.array,k)
         assert.equal(a.array.byteLength,a.array.buffer.byteLength)
         assert.ok(!seen.has(a.array.buffer))
         seen.add(a.array.buffer)
      }
   }
})

test('Finished positions retain the same exact box and radius as Three, including after edits',()=>{
 for(const a of [[],[0,0,0],[.1,-21,5,11,14,3,5,33,-8,-6,5,7],[-5,-3,-2,-2,-1,-8]]){
    const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(a,3))
    for(let k=0;k<2;k++){
       if(k&&a.length)g.attributes.position.setX(0,13.3)
       const ref=g.clone()
       ref.computeBoundingBox();ref.computeBoundingSphere()
       const previous=g.boundingSphere
       measureBox(g)
       assert.deepEqual(g.boundingBox,ref.boundingBox)
       assert.equal(g.boundingSphere,previous)
       measureBounds(g)
       assert.deepEqual(g.boundingBox,ref.boundingBox)
       assert.deepEqual(g.boundingSphere,ref.boundingSphere)
    }
 }
})
const W=workshop()
port(W)
wharf(W)
for(const [progress] of fortress(W))if(progress===20)break
const city=W.finish()
for(const m of city.children)m.geometry.computeBoundingBox()

test('The lower shell hides only boxes safely behind the solid keel during a live approach',async()=>{
   const {partitions}=await import('../v2/分区.js')
   const scene=new T.Scene(),root=new T.Group(),camera=new T.PerspectiveCamera(74,1,.028,210)
   camera.position.set(0,-22,-66)
   camera.lookAt(0,0,10)
   camera.updateMatrixWorld()
   const mirror=camera.clone()
   scene.add(root)
   root.parcels=new WeakMap()
   const keel=city.children.find(o=>o.userData.source==='keel'&&o.userData.surface==='edge').clone()
   keel.geometry=keel.geometry.clone()
   root.add(keel)
   function panel(name,x,y,z,split=false){
      const g=new T.BoxGeometry(.5,.5,.5)
      g.clearGroups()
      g.translate(x,y,z)
      g.computeBoundingBox()
      const m=new T.Mesh(g)
      m.name=name
      m.userData={source:'dock',surface:'wall'}
      if(split)root.parcels.set(g,[[0,g.index.count,x-.3,y-.3,z-.3,x+.3,y+.3,z+.3]])
      root.add(m)
      return m
   }
   const parts=[panel('near',0,-13,-42),panel('far',0,0,12),panel('block',0,0,14,true),panel('edge',42,0,14,true)]
   const calls=[],gl={shadowMap:{needsUpdate:false},renderBufferDirect(c,s,g,m,o){calls.push(o.name)}}
   const pick=partitions(gl,root,camera,mirror)
   scene.updateMatrixWorld(true)
   function pass(c=camera,live=true,fixed=true,light=false){
      calls.length=0
      pick(c,live,fixed)
      for(const o of parts)if(o.visible)gl.renderBufferDirect(light?mirror:c,null,o.geometry,o.material,o,null)
      pick(null)
      assert.ok(parts.every(o=>o.visible))
      return calls.slice()
   }
   const all=parts.map(o=>o.name)
   // The authored shell itself must intercept every ray to the hidden boxes.
   const ray=new T.Raycaster()
   for(const [i,m] of parts.entries()){
      const b=m.geometry.boundingBox
      for(let k=0;k<8;k++){
         const end=new T.Vector3(k&1?b.min.x:b.max.x,k&2?b.min.y:b.max.y,k&4?b.min.z:b.max.z)
         const d=end.sub(camera.position)
         ray.far=d.length()
         ray.set(camera.position,d.normalize())
         assert.equal(ray.intersectObject(keel,false).length>0,i===1||i===2)
      }
   }
   for(let i=0;i<4;i++)assert.deepEqual(pass(),['near','edge'])
   gl.shadowMap.needsUpdate=true
   assert.deepEqual(pass(camera,true,true,true),all)
   gl.shadowMap.needsUpdate=false
   // The pool mirror already excludes everything below its own plane.
   assert.deepEqual(pass(mirror),[])
   assert.deepEqual(pass(camera.clone()),all)
   assert.deepEqual(pass(camera,false),all)
   assert.deepEqual(pass(camera,true,false),all)
   keel.visible=false
   assert.deepEqual(pass(),all)
   keel.visible=true
   assert.deepEqual(pass(),['near','edge'])
   keel.geometry.setDrawRange(0,0)
   assert.deepEqual(pass(),all)
   keel.geometry.setDrawRange(0,Infinity)
   keel.matrixWorld.makeTranslation(70,0,0)
   assert.deepEqual(pass(),all)
   keel.matrixWorld.identity()
   assert.deepEqual(pass(),['near','edge'])
   root.remove(keel)
   assert.deepEqual(pass(),all)
})

const {body,rows}=buildPort(true)
const ship=greet(body,rows)
const wardrobe=companions(new T.Scene(),shadowKit(),{},new T.DirectionalLight(),false)
const travel=routesIn(city,wardrobe,()=>ship)
const service=arrival(ship)
const dismount=(pos,summoned=false,vx=0,bearing=0,boy=false)=>
   travel.enter(boy,9,0,null,true,{mode:'pilot',pos,bearing,vel:[vx,0,0],summoned})
function tick(dt=1/30,motion={}){
   service.advance(dt,null,travel.hero,null,travel.friend)
   travel.step(dt,motion)
}
function standing(w,kind,minY,maxY){
   const {x,y,z}=w.at
   const where=JSON.stringify(w.at)
   assert.ok(!w.leap&&y>=minY&&y<=maxY,'airborne or wrong floor at '+where)
   assert.ok(Math.abs(y-w.nav.probe(x,z,y,.012,.045))<.021,'no floor at '+where)
   assert.match(w.nav.surface()||'',kind,where)
   assert.ok(!w.nav.contact(x,y,z,.025),'inside an obstacle at '+where)
}

test('Changing leader at the gate holds the gangway axis until the party walks away',async()=>{
   const {landmarks}=await import('../v2/旅人/见闻.js')
   const dock=landmarks.find(p=>p.id==='dock')
   const path=routesIn(city,wardrobe,()=>ship)
   const first=await path.enter(false,9,0,dock.spawn,true)
   const second=path.friend
   assert.ok(first.nav.berth&&second&&first.at.distanceTo(second.at)>.12)
   const initial=path.frame()
   const pose=[first.at.clone(),second.at.clone()]
   for(let i=0;i<5;i++){
      path.change(path.friend.actor)
      const view=path.frame()
      assert.equal(view.traveller,i%2?first:second)
      assert.ok(first.at.equals(pose[0])&&second.at.equals(pose[1]))
      assert.ok(Math.abs(view.focus[0]-initial.focus[0])<.001,'leader switch panned across the crowd')
      assert.ok(Math.abs(view.focus[2]-initial.focus[2])<.001,'leader switch changed the gate clearance')
      assert.ok(Math.abs(initial.el-view.el)<.025&&Math.abs(initial.az-view.az)<.025)
   }
   path.orbit(.49,.07)
   for(let j=0;j<35;j++)path.frame()
   const turned=path.frame()
   assert.ok(Math.abs(turned.az-initial.az)>12)
   assert.ok(Math.abs(turned.focus[0]-second.at.x)<.018,'player did not regain the camera')
   // Leaving the gangway along the broad apron must not release a full
   // shoulder width in one frame. Check each step, including the blend out.
   const start=await path.enter(true,9,0,dock.spawn,true)
   path.change(path.friend.actor)
   let last=path.frame()
   for(let j=0;j<96;j++){
      path.step(1/60,{amount:1,heading:Math.PI*1.5,run:true})
      const next=path.frame()
      assert.ok(Math.abs(next.focus[0]-last.focus[0])<.028,'sudden camera release at '+j)
      last=next
   }
   assert.ok(Math.abs(path.hero.at.x-dock.x)>.45&&path.friend===start)
   assert.ok(Math.abs(last.focus[0]-path.hero.at.x)<.03)
   path.exit()
})

test('A north-facing return to the central quay leaves the gate above both travellers in view',async()=>{
   const {fromCraft}=await import('../v2/旅人/下机.js')
   const surface={berth:true,probe:()=>1.262,contact:()=>false}
   const exit=(x,z,bearing=0,ship=true)=>fromCraft(surface,
      {pos:[x,1.714,z],bearing,pickup:[x,1.262,z],pitch:0},ship?{}:null)
   const gate=exit(-.139,-32.574)
   assert.deepEqual(gate.p.toArray(),[-.139,1.262,-32.574])
   assert.deepEqual([gate.az,gate.pitch,gate.r],[Math.PI,4,.57])
   for(const view of [exit(-.139,-32.574,1),exit(6.53,-32.574),exit(0,-35),exit(0,-32.574,0,false)])
      assert.deepEqual([view.pitch,view.r],[10,.46])
})

test('A queue pickup keeps the horizon clear and hands the boom back without steering the craft',async()=>{
   const {navigation}=await import('../v2/航行/领航.js')
   const deck=1.262
   const air={dist:p=>p.y-deck,beam:(o,v,d)=>d,normal:()=>new T.Vector3(0,1,0)}
   function start(x,reduced=false){
      const camera=new T.PerspectiveCamera()
      const w={at:new T.Vector3(x,deck,-32.574),nav:{berth:true},heading:0}
      const pilot=navigation(air)
      assert.notEqual(pilot.take(reduced,false,camera,w),false)
      return pilot
   }
   for(const hz of [30,60,120]){
      const pilot=start(-.139)
      const state=pilot.status()
      assert.ok(Math.abs(state.viewB)<.08,'too steep over the waiting passengers')
      assert.ok(state.viewA<-.60&&state.viewA>-.64,'clear the door lamps behind both seats')
      assert.equal(start(-.139,true).status().viewA,0,'no lateral reveal with reduced motion')
      assert.ok(state.eye[1]>state.pos[1]&&state.eye[1]-state.pos[1]<.10)
      for(let i=0;i<hz;i++)pilot.advance(1/hz)
      const hover=pilot.status()
      assert.equal(hover.yaw,0)
      assert.equal(hover.pitch,0)
      assert.equal(hover.viewA,state.viewA)
      assert.ok(hover.viewB<-.05,'leave space between the left wing and the lights')
      assert.ok(hover.arm>.68&&Math.abs(hover.viewB)<.08)
      assert.ok(Math.abs(hover.pos[1]-1.715)<.015)
      pilot.key({code:'KeyW'})
      let last=hover
      for(let i=0;i<hz;i++){
         pilot.advance(1/hz)
         const frame=pilot.status()
         assert.ok(Math.abs(frame.viewB-last.viewB)<.64/hz)
         assert.ok(Math.abs(frame.viewA-last.viewA)<1/hz)
         assert.equal(frame.yaw,0)
         assert.equal(frame.pitch,0)
         last=frame
      }
      assert.equal(last.pickup,null)
      assert.equal(last.viewA,0)
      assert.ok(last.viewB<-.105)
      assert.ok(last.pos[2]<hover.pos[2]-.1)
      assert.ok(start(9).status().viewB<-.15,'ordinary handover must keep its view')
   }
})

test('Summoning above the boarding queue clears heads and returns to the original hover',async()=>{
   const {cruiser}=await import('../v2/航行/巡航.js')
   const deck=1.262
   const air={dist:p=>p.y-deck,beam:(o,v,d)=>d,normal:()=>new T.Vector3(0,1,0)}
   const box=ship.children.find(o=>o.userData.source==='figures').geometry.boundingBox
   for(const x of [-6.53,-.139,0,6.53])for(const hz of [30,60,120]){
      const w={at:new T.Vector3(x,deck,-32.574),nav:{berth:true}}
      const pilot=cruiser(air,true)
      assert.ok(pilot.summon(w,0))
      for(let i=0;i<2*hz;i++){
         // Include the lower rounded runner probes, even on the first frame.
         assert.ok(pilot.plane.at.y-.119>box.max.y,'runner enters the queue at '+i+'/'+hz)
         pilot.move(1/hz,0,0,0,0,0,false)
      }
      const {pos,speed}=pilot.status()
      assert.ok(Math.abs(pos[1]-1.715)<.015&&speed<.01,'unexpected hover '+pos)
      assert.ok(Math.abs(pos[0]-x)<1e-7&&Math.abs(pos[2]-w.at.z)<1e-7)
   }
   const pilot=cruiser(air,true)
   const w={at:new T.Vector3(-.139,deck,-32.574),nav:{berth:false}}
   assert.ok(pilot.summon(w,0))
   assert.ok(Math.abs(pilot.status().pos[1]-deck-.151)<1e-6)
   w.nav.berth=true
   assert.ok(pilot.summon(w,0))
   pilot.move(1/60,0,0,0,-1,0,false)
   assert.ok(pilot.vel.y<0,'manual descent must interrupt lift')
})

test('Reboarding in the landing crouch clears the quay queue without lifting a glider twice',async()=>{
   const {cruiser}=await import('../v2/航行/巡航.js')
   const deck=1.262,heads=ship.children.find(o=>o.userData.source==='figures').geometry.boundingBox.max.y
   const air={dist:p=>p.y-deck,beam:(o,v,d)=>d,normal:()=>new T.Vector3(0,1,0)}
   for(const hz of [30,60,120])for(const [stage,dy] of [['land',0],['air',.021],['air',.12],['air',.174]]){
      const w={at:new T.Vector3(-.139,deck+dy,-32.574),nav:{berth:true,probe:()=>deck},leap:{stage,sailing:true}}
      const craft=cruiser(air,true)
      assert.ok(craft.summon(w,0))
      const y=craft.status().pos[1]
      for(let i=0;i<=hz*2;i++){
         assert.ok(craft.plane.at.y-.119>heads,'runner in passenger height range '+[stage,dy,i,hz,craft.plane.at.y-.119,heads])
         craft.move(1/hz,0,0,0,0,0,false)
      }
      const {pos,speed}=craft.status()
      assert.ok(speed<.01)
      if(stage==='land')assert.ok(Math.abs(pos[1]-1.715)<.015)
      else assert.ok(Math.abs(y-pos[1])<1e-6,'an airborne pickup must not gain assisted lift')
   }
   for(const [x,z,berth,dy]of [[8,-32,true,0],[0,-27,true,0],[0,-32,false,0],[0,-32,true,.25]]){
      const w={at:new T.Vector3(x,deck+dy,z),nav:{berth,probe:()=>deck},leap:{stage:'air'}}
      const craft=cruiser(air,true)
      assert.ok(craft.summon(w,0))
      assert.ok(Math.abs(craft.status().pos[1]-deck-dy-.151)<1e-6)
   }
})

test('independent street lots keep the index width, unused vertices and material order',()=>{
   function make(split){
      const B=colored('quarters','lane'),root=new T.Group()
      const n=new T.Vector3(0,0,1),p=n.clone()
      for(let part=0;part<4;part++){
         const size=[65535,6,16503,3][part]
         for(let i=0;i<size;i++){
            const j=B.vert('beam',p.set(i%3===1?1:0,i%3===2?1:0,part),n,[.2,.5,1],[i,part])
            if(i%3===2)B.tri('beam',j-2,j-1,j)
         }
         if(!part)B.face('beam',[p,p,n],[0,0,0]) // kept vertices, rejected triangle
         B.face('glass',[new T.Vector3(),n,p],[1,1,1])
         if(split){
            B.finishPiece()
            if(part===0)assert.equal(B.get('beam').ps.length,3*(size+3))
            if(part===1||part===2)assert.equal(B.get('beam').ps.length,0)
         }
      }
      B.commit(root)
      return root.children
   }
   const full=make(false),split=make(true)
   assert.deepEqual(split.map(o=>o.name),['quarters_beam','quarters_glass'])
   for(const [i,{geometry:g}] of split.entries()){
      const plain=full[i].geometry
      assert.deepEqual(g.index.array,plain.index.array)
      assert.ok(g.index.array instanceof (i?Uint16Array:Uint32Array))
      for(const key of ['position','normal','uv','color']){
         assert.deepEqual(g.attributes[key].array,plain.attributes[key].array)
      }
   }
})

test('packing independent passengers keeps one mesh with the original vertices and triangle order',()=>{
   function build(split){
      const B=colored('figures','北港旅客'),root=new T.Group(),id='people'
      const batch=B.get(id)
      for(let i=0;i<3;i++){
         const a=new T.Vector3(i,0,0),b=new T.Vector3(i,1,0),c=new T.Vector3(i,0,1)
         B.face(id,[a,b,c],[.7,.5,.3],[[0,1],[.25,0],[1,.75]])
         B.face(id,[a,a,c],[.1,.3,.9]) // rejected triangle, vertices kept
         if(split&&i<2){
            assert.deepEqual(B.seal(id),{base:i*18,from:i*3,to:(i+1)*3})
            assert.equal(batch.ps.length,0)
            assert.equal(batch.ii.length,0)
         }
      }
      B.commit(root)
      assert.equal(root.children.length,1)
      return root.children[0].geometry
   }
   const plain=build(false),packed=build(true)
   for(const [k,a] of Object.entries(plain.attributes)){
      assert.deepEqual(packed.attributes[k].array,a.array,k)
      assert.equal(packed.attributes[k].normalized,a.normalized)
   }
   assert.deepEqual([...packed.index.array],[...plain.index.array])
   assert.deepEqual(packed.boundingBox,plain.boundingBox)
   assert.deepEqual(packed.boundingSphere,plain.boundingSphere)
})

test('alternating paints and reusing a cleared builder retain independent vertex offsets',()=>{
   const draw=colored('sample','materials'),root=new T.Group()
   const make=x=>new T.Vector3(x,x*x,0)
   for(let pass=0;pass<2;pass++){
      for(const id of ['light','dark','light'])draw.face(id,[make(0),make(1),make(2)],[.7,.3,.1])
      draw.commit(root)
   }
   assert.deepEqual(root.children.map(o=>o.geometry.index.count),[6,3,6,3])
   assert.deepEqual([...root.children[2].geometry.index.array],[0,1,2,3,4,5])
})

test('each passenger owns its draw range and all its animation marks after packing',()=>{
   const g=ship.children.find(m=>m.userData.source==='figures').geometry
   let vertex=0,index=0
   for(const {from,to,bound,hands,eyes,speaker,lips,rim,folding} of rows){
      const [a,b,c,d,f,head,bag,end]=bound
      assert.equal(a,vertex*3)
      assert.equal(from,index)
      assert.ok(b<hands[0]&&hands[0]<c&&d<hands[1]&&hands[1]<f)
      if(folding)assert.ok(folding.first>=b&&folding.first<f)
      assert.ok(speaker?lips>=head&&lips<rim:lips===0)
      assert.ok(rim>=head&&rim<bag)
      for(const [lo,hi,pupil,fleck] of eyes)assert.ok(head<=lo&&lo<pupil&&pupil<fleck&&fleck<hi&&hi<=bag)
      for(let i=from;i<to;i++){
         const v=g.index.array[i]
         if(v<vertex||v>=end/3)assert.fail('triangle crosses passenger boundary at '+i)
      }
      vertex=end/3
      index=to
   }
   assert.equal(vertex,g.attributes.position.count)
   assert.equal(index,g.index.count)
})

test('a crowd edit keeps unchanged triangles and pending updates across simulation steps',()=>{
   const mesh=ship.children.find(o=>o.userData.source==='figures')
   const {index}=mesh.geometry
   const original=index.array.slice(0,rows[7].to)
   const gpu=new Uint32Array(original.length)
   let time=20
   function pose(ids){
      let i=0
      ship.tide(time+=.02,null,null,{intersectsSphere:()=>ids.includes(i++)})
      assert.equal(i,rows.length)
      let offset=0
      for(const id of ids){
         const {from,to}=rows[id]
         assert.deepEqual(index.array.subarray(offset,offset+to-from),original.subarray(from,to))
         offset+=to-from
      }
      assert.equal(mesh.geometry.drawRange.count,offset)
      assert.equal(mesh.children[0].geometry.drawRange.count,0)
   }
   function sync(){
      for(const {start,count} of index.updateRanges)gpu.set(index.array.subarray(start,start+count),start)
      const n=mesh.geometry.drawRange.count
      assert.deepEqual(gpu.subarray(0,n),index.array.subarray(0,n))
      index.clearUpdateRanges()
   }
   pose([1,2,3,7]);sync()
   pose([1,2,4,7])
   assert.equal(index.updateRanges[0].start,rows[2].to-rows[1].from)
   pose([1,2,4,6]);sync()
   const v=index.version
   pose([1,2])
   assert.equal(index.version,v,'a shorter draw range did not change the indices')
   sync()
   pose([])
   pose([0,3,6]);sync()
   // Restore the complete batch for the next visitor.
   ship.tide(0)
})

test('an arriving vessel carries both travellers and planted feet when they land from above',async()=>{
   service.advance(5,null,null,{x:0,y:1.72,z:-38.4})
   await dismount([0,1.715,-38.4],true)
   let rode=false
   for(let i=0;i<450;i++){
      tick()
      const {hero,friend}=travel
      if(hero.leap||friend.leap)continue
      if(service.dy<-.12)rode=true
      assert.ok(Math.abs(hero.at.y-friend.at.y)<.15,'companion left behind on ascent')
      for(const w of [hero,friend])for(const f of w.feet){
         if(!f.air)assert.ok(Math.abs(w.at.y-f.mark.y)<.08,'planted foot left below deck')
      }
   }
   assert.ok(rode&&service.dy===0,'passengers prevented docking')
   for(const w of [travel.hero,travel.friend])standing(w,/^ship_/,2.9,3.5)
})

for(const [name,pos,summoned,vx,bearing,boy] of [
   ['a moving summoned craft',[-.345,1.7166,-34.07],true,-2.09,0,true],
   ['a pad departure',[-.37,1.81,-34.2],false,0,0,false],
   ['a passenger on the outboard side',[-.52,1.76,-34.15],true,0,0,false],
   ['a turn over the starboard bridge',[6.92,1.71,-34.05],false,1.3,Math.PI,true],
   ['the port bridge at low clearance',[-6.97,1.51,-34.2],false,0,0,false]
])test('both passengers stay on the extended gangway after dismount from '+name,async()=>{
   service.advance(22,{x:0,y:1,z:-31})
   await dismount(pos,summoned,vx,bearing,boy)
   for(let i=0;i<120;i++){
      tick()
      for(const w of [travel.hero,travel.friend])assert.ok(w.at.y>1.22,'fell through at '+JSON.stringify(w.at))
   }
   for(const w of [travel.hero,travel.friend])standing(w,/^gangways_/,1.24,1.28)
})

test('a quay bollard cannot strand a gliding passenger above the paving',async()=>{
   service.advance(22,{x:0,y:1,z:-31})
   await dismount([2.26,1.81,-33.03],true)
   for(let i=0;i<150;i++)tick()
   for(const w of [travel.hero,travel.friend])standing(w,/^quay/,1.24,1.29)
})

test('the low tailplane supports feet but the open slip beside it stays open',async()=>{
   service.advance(22,{x:0,y:1,z:-31})
   const w=await dismount([13,.81,-36.4],true)
   for(let i=0;i<90;i++)tick()
   for(const traveller of [w,travel.friend])standing(traveller,/^ship_/,.58,.61)
   await dismount([2.1,1.79,-34.12],true)
   for(let i=0;i<90;i++)tick()
   assert.ok(travel.hero.at.y<1.15&&travel.hero.leap?.sailing,'invented a floor across empty air')
})

test('a narrow resting blade keeps both chosen footfalls until the player moves',async()=>{
   service.advance(22,{x:0,y:1,z:-31})
   for(const [x,y,z,bearing] of [[-6.53,4.9953,-37.3,1.391],[6.53,4.6063,-38.4,1.517]]){
      await dismount([x,y,z],false,-1.4,bearing)
      for(let i=0;i<180;i++)tick()
      for(const w of [travel.hero,travel.friend])standing(w,/^propeller/,3.99,4.19)
   }
})

test('rewinding a photograph cannot retract the live gangway beneath the pair',async()=>{
   service.advance(22,{x:0,y:1,z:-31})
   const w=await dismount([0,1.439,-34.03],true)
   try{
      service.present(0)
      assert.ok(Math.abs(w.nav.probe(0,-34.03,1.25)-1.252)<.002,'paving moved with the preview')
      assert.ok(w.nav.contact(.575,1.252,-34.03,.034),'rail moved with the preview')
   }finally{service.present()}
})

test('a flight without an album overlay still uses the live ship',async()=>{
   service.advance(22,{x:0,y:1,z:-31})
   await travel.enter(false,9,0,null,false,{mode:'pilot',pos:[0,1.702,-34.1],bearing:0,summoned:true})
   for(let i=0;i<120;i++)tick()
   for(const w of [travel.hero,travel.friend])standing(w,/^gangways_/,1.24,1.28)
})

// Move the simulation to an ordinary first approach without touching
// individual meshes. The ship is still well below its final position.
function approach(t=8.02){
   service.elapsed=0
   service.advance(t,{x:0,y:1,z:-31})
}
for(const [x,z,y,t,dt] of [
   [-.15,-34.043,1.752,8.02,1/60],[-6.68,-34.69,1.58,5,1/24],[6.87,-34.11,1.81,12.2,1/12],
   [.177,-34.84,1.395,7.3,1/30],[6.74,-34.15,1.365,7.3,1/15],[-6.72,-33.55,1.421,12.8,1/30],
   [-5.952,-34.84,1.395,7.3,1/30],[.59,-34.15,1.735,7.3,1/24],[5.982,-34.15,2.4,7.3,1/15]
]){
   test('a first flight at '+x+' before the gangway arrives glides to dry land without a jump cut',async()=>{
      approach(t)
      const w=await dismount([x,y,z],true,-.56)
      assert.ok(Math.abs(w.at.z-z)<.06&&w.leap?.sailing)
      const mate=travel.friend
      for(let i=0;i<Math.ceil(6/dt);i++){
         const start=w.at.clone(),buddy=mate.at.clone()
         tick(dt)
         assert.equal(mate===travel.friend,true,'companion was respawned')
         assert.ok(w.at.distanceTo(start)<dt*1.16&&mate.at.distanceTo(buddy)<dt*1.16,'cut straight to the shore')
         assert.ok(Math.min(w.at.y,mate.at.y)>1.22,'slipped below the lip of the pier')
      }
      for(const who of [w,mate]){
         standing(who,/^quay/,1.24,1.29)
         assert.ok(who.at.z> -33.105)
      }
      for(let i=0;i<400;i++)tick()
      assert.ok(service.dy===0&&service.dz===0,'the visitors blocked the arrival')
   })
}

test('releasing underneath the pier lip cannot pull the pair up through the quay',async()=>{
   approach(6)
   const w=await dismount([0,1.22,-34.41],true)
   for(let i=0;i<30;i++)tick()
   for(const person of [w,travel.friend])assert.ok(person.leap?.sailing&&person.at.y<1.14)
})

test('the open slip just outside a retracted plank stays clear for descent',async()=>{
   approach(7)
   const w=await dismount([.678,1.81,-34.11],true)
   assert.ok(!w.leap?.shore)
   for(let i=0;i<100;i++)tick()
   assert.ok(w.leap?.sailing&&w.at.y<1.19)
})

test('steering after release cancels assistance, even when the stick is released again',async()=>{
   approach()
   const w=await dismount([0,1.75,-34.15],true)
   for(let i=0;i<5;i++)tick()
   assert.ok(w.at.z> -34.14,'no approach to interrupt')
   for(let i=0;i<32;i++)tick(1/30,{amount:1,heading:Math.PI*.5,run:true})
   for(let i=0;i<75;i++)tick()
   assert.ok(w.at.x>.6&&w.at.z< -33.6&&w.at.y<1.22&&w.leap?.sailing,'steering was overridden')
})

test('a pair on the solid end of an extending bridge does not block its connection to shore',async()=>{
   approach(13.65)
   const w=await dismount([.18,1.46,-34.69],true)
   for(let i=0;i<100;i++)tick()
   assert.ok(service.dz===0,'gangway stayed retracted')
   for(const who of [w,travel.friend])standing(who,/^gangways_/,1.24,1.28)
})

test('releasing higher up over the mooring still lands both on the same level, with no rescue',async()=>{
   for(const [t,y,z,x] of [[5,3.8,-34.15,6.5],[8,3.8,-33.19,-.377],[10.5,2.45,-34.84,.3236],[20,3.8,-33.55,-.44]]){
      approach(t)
      const w=await travel.enter(true,9,0,null,true,{mode:'pilot',pos:[x,y,z],bearing:.037,
         vel:[-1.8,-.21,1.07],summoned:false})
      const partner=travel.friend
      let low=y
      for(let i=0;i<340;i++){
         tick(1/24)
         low=Math.min(low,w.at.y,partner.at.y)
      }
      assert.ok(partner===travel.friend&&low>1.2,'missed the boarding lane at '+[x,y,z])
      assert.ok(service.dz===0,'blocked the arrival at '+[x,y,z])
      for(const who of [w,partner])standing(who,/^(quay|gangways_|ship_)/,1.24,2.5)
   }
})

test('the lower gallery and open rim take a moving aircraft anywhere around the ring',async()=>{
   approach(24)
   for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.75]){
      const u=Math.sin(angle),v=-Math.cos(angle)
      const w=await travel.enter(false,9,0,null,true,{mode:'pilot',summoned:true,
         pos:[47.39*u,1.76,47.39*v],vel:[2*u,0,2*v],bearing:Math.PI/2-angle})
      for(let i=0;i<120;i++)tick()
      for(const who of [w,travel.friend])standing(who,/^quay/,1.23,1.28)
   }
   // Deliberately walking off the same ledge must still engage the stone.
   for(let i=0;i<55;i++)tick(1/30,{amount:1,heading:Math.PI*1.25,run:true})
   assert.ok(travel.hero.leap?.sailing&&travel.hero.at.y<1.23,'invisible cliff wall')
})

test('approaching an upper rotor parks its blades before touchdown and never stalls the lift',async()=>{
   approach(9)
   const blade=ship.children.find(o=>o.userData.rotor?.axis==='y')
   assert.notEqual(blade.quaternion.w,1)
   const w=await dismount([-6.53,3.004,-37.3],true)
   const mate=travel.friend
   let aboard=false
   for(let i=0;i<300;i++){
      tick()
      if(!w.leap||w.leap.stage==='land'){
         assert.equal(blade.quaternion.w,1,'the visible blade is out of line with the landing')
         assert.ok(Math.abs(blade.position.y-service.dy)<1e-6)
         if(service.dy<-.1)aboard=true
      }
   }
   assert.ok(aboard&&service.dy===0&&service.dz===0)
   for(const person of [w,mate])standing(person,/^propeller/,4,4.16)
})

test('descending onto a low engine nacelle targets the rising hull, not a fixed quay height',async()=>{
   approach(5)
   const w=await travel.enter(false,9,0,null,true,{mode:'pilot',pos:[8.61,1.79,-41.53],bearing:1.16,
      vel:[1.4,0,-1.84],summoned:true})
   const mate=travel.friend
   for(let i=0;i<480;i++)tick()
   assert.ok(service.dz===0&&mate===travel.friend)
   for(const person of [w,mate])standing(person,/^ship_/,.28,.55)
})

test('calling G again on a narrow part of the hull leaves both walkers on supported ground',async()=>{
   approach(22)
   const pickup=[12.961302,1.625499,-37.608728]
   await travel.enter(true,9,0,null,true,{mode:'pilot',summoned:true,pickup,bearing:.1247,
      pos:[pickup[0],2.1674,pickup[2]],vel:[0,.043,0]})
   const {hero,friend}=travel
   for(let j=0;j<150;j++)tick()
   assert.ok(hero.at.distanceTo(new T.Vector3(...pickup))<.008)
   assert.ok(hero.at.distanceTo(friend.at)>.08&&friend===travel.friend)
   for(const person of [hero,friend])standing(person,/^ship_/,1.53,1.71)
})

test('approach work is incremental, invisible until activation and safe to interrupt with G',()=>{
   approach(20)
   for(const interrupt of [true,false]){
      const chart=survey(new T.Group(),true)
      const next=()=>chart.prepareShip(ship)
      assert.equal(next(),false,'one frame did all of the ship survey')
      if(!interrupt){
         let budget=120
         while(!next())assert.ok(--budget>0,'ship survey did not converge')
      }
      assert.equal(chart.probe(0,-34.11,1.26),-Infinity,'hidden bridge became solid')
      chart.setShip(ship)
      assert.ok(Math.abs(chart.probe(0,-34.11,1.26)-1.252)<.001)
      assert.ok(Math.abs(chart.probe(0,-38.4,3.21)-3.209)<.001&&chart.onHull())
      assert.equal(next(),true)
      chart.setShip(null)
      assert.equal(chart.probe(0,-34.11,1.26),-Infinity)
      chart.setShip(ship)
      assert.ok(Math.abs(chart.probe(13,-36.4,.61)-.595)<.001)
   }
})

test('a flight towards the quay keeps the exterior visible until the arcade finishes linking',()=>{
   let linked=false,requested=false,built=false,queries=0
   const program={isReady:()=>linked,getUniforms:()=>queries++}
   const gl={
      extensions:{has:()=>true},info:{programs:[]},getRenderTarget:()=>null,setRenderTarget(){},
      compile(){if(!this.info.programs.length)this.info.programs.push(program)}
   }
   const stage={cast:new T.Scene(),scene:new T.Scene(),env:{uArcade:{value:0}}}
   const hall={palace:new T.Group(),courses:[],sunDust:new T.Group(),kit:{active:{}},updatePalace(){}}
   const rooms={ready:id=>built&&id==='heart',get:()=>hall,approach:id=>{requested=id==='heart'}}
   const eye=new T.PerspectiveCamera()
   const inside=interiorLight(gl,stage,{rooms},{},eye,{},{doorMix:{}})
   const state={pilot:{nav:{},at:eye.position}}
   const sample=(x,y,z)=>{
      eye.position.set(x,y,z)
      assert.equal(inside(state,eye,{}),false)
      return stage.env.uArcade.value
   }
   assert.equal(sample(0,31,-35),0)
   assert.equal(requested,false,'a distant flyover loaded the interior')
   assert.equal(sample(-11,14,-54),0)
   assert.ok(requested,'the approach did not start the room worker')
   assert.equal(sample(0,7,-54),0)
   built=true
   assert.equal(sample(0,6,-52),0,'a draw forced a synchronous link')
   assert.equal(queries,0)
   linked=true
   assert.equal(sample(0,5,-49),1)
   assert.equal(queries,1)
   assert.equal(sample(0,26,-35),0)
   assert.equal(sample(0,4,-34),1)
   assert.equal(queries,1)
})

test('waiting passengers reuse identical contact shadows until a footprint changes',()=>{
   const texture=ship.footholds
   const view={intersectsSphere:({center:p})=>Math.abs(p.x)<1.1&&p.z< -32}
   const hero=new T.Vector3(0,1.262,-32.6),mate=new T.Vector3(-.139,1.262,-32.574)
   const eye=new T.Vector3(0,1.508,-32.003)
   const pose=(t,traffic,clip=view)=>ship.tide(t,hero,eye,clip,traffic,mate)
   pose(10,0)
   const fixed=texture.image.data.slice(),version=texture.version
   const mesh=ship.children.find(o=>o.userData.source==='figures')
   const positions=mesh.geometry.attributes.position
   const before=positions.version
   pose(10.1,0)
   assert.equal(texture.version,version,'identical shadow queued for upload')
   assert.ok(positions.version>before,'the rest of the animation stopped')
   assert.deepEqual(texture.image.data,fixed)
   pose(10.2,0,{intersectsSphere:({center:p})=>p.x<0&&view.intersectsSphere({center:p})})
   assert.ok(texture.version>version,'lost a change in the visible set')
   assert.notDeepEqual(texture.image.data,fixed)
   pose(10.3,0)
   assert.deepEqual(texture.image.data,fixed)
   pose(16,1)
   assert.notDeepEqual(texture.image.data,fixed)
   pose(10,0)
   assert.deepEqual(texture.image.data,fixed,'seeking back left stale footprints')
})


test('Only a first unbroken wide approach can overlap the lower gallery build',async()=>{
   const {landmarks}=await import('../v2/旅人/见闻.js')
   const dock=landmarks.find(p=>p.id==='dock')
   const path=routesIn(city,wardrobe,()=>ship)
   await path.enter(false,9,0,dock.spawn,true)
   const waits=[]
   let viewing=true
   const window=()=>viewing?8.66:0
   path.rooms.prepare=async(id,seconds=0)=>{
      waits.push([id,seconds])
      if(seconds)viewing=false
   }
   const go=()=>path.teleportTo(dock,false,0,true,window)
   const first=await go()
   assert.ok(first.nav.berth&&path.friend.nav===first.nav)
   assert.deepEqual(waits,[['heart',8.66],['heart',0]],'reduced motion changed during the survey')
   waits.length=0
   await go()
   assert.deepEqual(waits,[['heart',0]],'return visits wait for the complete gallery')
   waits.length=0
   path.rooms.prepare=async(id,seconds=0)=>{waits.push([id,seconds])}
   viewing=true
   await go()
   assert.deepEqual(waits,[['heart',8.66]],'opening may use the worker checkpoint')
   waits.length=0
   await path.teleportTo(dock,false,0,false,window)
   assert.deepEqual(waits,[['heart',0]],'no ship means no approach')
})

test('a map trip prepares the moving deck before activation and can be cancelled mid-survey',async()=>{
   const {landmarks}=await import('../v2/旅人/见闻.js')
   const dock=landmarks.find(p=>p.id==='dock')
   let available=false
   const path=routesIn(city,wardrobe,()=>available?ship:null)
   const start=await path.enter(false,9,0,dock.spawn,false)
   const chart=start.nav,step=chart.prepareShip
   path.rooms.prepare=async()=>{}
   available=true
   let slices=0,finished=false
   chart.prepareShip=group=>{
      if(++slices===1)queueMicrotask(()=>path.exit())
      finished=step(group)
      return finished
   }
   const cancelled=await path.teleportTo(dock,false,0,true)
   assert.ok(slices>0&&!finished,'the ship survey never yielded')
   assert.equal(cancelled,null)
   assert.equal(chart.probe(0,-34.11,1.26),-Infinity)
   const again=await path.teleportTo(dock,false,0,true)
   assert.ok(finished&&chart===again.nav)
   assert.equal(path.friend.nav,chart)
   assert.ok(Math.abs(again.at.y-dock.y)<.002)
})
