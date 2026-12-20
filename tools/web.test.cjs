'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const {readFileSync,readdirSync}=require('node:fs')
const {gunzipSync}=require('node:zlib')
const {createHash}=require('node:crypto')
const {join,resolve}=require('node:path')
const {runInNewContext}=require('node:vm')
const {buildSync}=require('esbuild')
const root=resolve(__dirname,'..')
const html=readFileSync(join(root,'dist/index.html'),'utf8')
const manifest=JSON.parse(html.match(/<script id="manifest" type="application\/json">(.+?)<\/script>/)[1])
const load=url=>readFileSync(join(root,'dist',url))

test('Pages artifact only references local, content-addressed assets',()=>{
  assert.doesNotMatch(html,/@@\w+@@|(?:src|href)="https?:|type="file"/)
  const files=readdirSync(join(root,'dist/assets'))
  assert.equal(files.length,Object.keys(manifest).length+4)
  for(const name of files){
     assert.match(name,/^[0-9a-f]{20}\.(js|mp3|webp|bin)$/)
     assert.ok(html.includes('/assets/'+name),name)
     const bytes=load('assets/'+name)
     assert.equal(name.split('.')[0],createHash('sha256').update(bytes).digest('hex').slice(0,20))
     if(name.endsWith('.js'))assert.doesNotMatch(bytes.toString(),/sourceMappingURL|window\.(?:visit|stats)\s*=|showOpenFilePicker|C:\\Users\\/)
  }
  const headers=load('_headers').toString()
  assert.match(headers,/frame-ancestors 'none'/)
  assert.match(headers,/Cross-Origin-Resource-Policy: same-origin/)
  assert.match(headers,/! Access-Control-Allow-Origin/)
  assert.match(headers,/max-age=31536000, immutable/)
  assert.match(headers,/public, no-cache, no-transform/)
  assert.match(headers,/script-src 'self';/)
})
test('A blocked optional script cannot abort startup, but missing scene code does',()=>{
  const scripts=Array.from(html.matchAll(/<script [^>]*defer src="([^"]+)"/g),m=>m[1])
  assert.equal(scripts.length,2)
  const boot={src:'https://site.test'+scripts[0]},world={src:'https://site.test'+scripts[1]}
  const node={hidden:true,classList:{toggle(){},remove(){}},querySelector(){return node}}
  const elements={world,manifest:{textContent:'{}'}}
  const document={currentScript:boot,body:node,getElementById:id=>elements[id]||node,dispatchEvent(){}}
  const window={addEventListener(type,listener){if(type==='error')this.report=listener}}
  runInNewContext(load(scripts[0]).toString(),{window,document,Event,navigator:{userAgent:''},matchMedia:()=>({matches:false})})
  const analytics={src:'https://static.cloudflareinsights.com/beacon.min.js'}
  window.report({target:analytics})
  window.report({target:window,filename:analytics.src,error:new Error('third party')})
  assert.equal(node.hidden,true)
  window.report({target:world})
  assert.equal(node.hidden,false)
  assert.match(node.textContent,/下载失败/)
})
test('The two runners share a preloaded transparent eight-frame strip per character',()=>{
  const sprites=Array.from(html.matchAll(/<span class="(?:sheeta|pazu)"><img src="([^"]+)"/g),m=>m[1])
  assert.equal(sprites.length,2)
  assert.equal(sprites[0],sprites[1])
  assert.ok(html.includes('rel="preload" as="image" href="'+sprites[0]+'"'))
  const bytes=load(sprites[0])
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X')
  assert.ok(bytes[20]&0x10,'Expected an alpha channel')
  const width=1+bytes.readUIntLE(24,3),height=1+bytes.readUIntLE(27,3)
  assert.equal(width/8,height/2)
  assert.equal(width%8,0)
})
test('Full-size resources survive packing and decompression',()=>{
  for(const [key,{url,bytes}] of Object.entries(manifest)){
    const data=load(url)
    assert.equal(bytes,data.length,key)
    if(url.endsWith('.bin')){
       const raw=gunzipSync(data)
       assert.ok(raw.length>0)
       if(['banks','towers','tufts'].includes(key)){
          assert.equal(raw.length%2,0)
          assert.equal(raw.find(x=>x>63),undefined)
       }
       if(key==='light')assert.equal(raw.length,384*128*384)
    }
    if(url.endsWith('.webp'))assert.equal(data.toString('ascii',8,12),'WEBP')
  }
  assert.ok(manifest.theme.url.endsWith('.mp3'))
})
test('Classic regression — a continuous tandem flight can be taken over and released without teleporting',()=>{
  // Exercise the production integrator with the actual city clearance grid.
  const source=buildSync({
     stdin:{contents:"export {ornithopter} from './src/flapter.js';export {airspace} from './src/airspace.js';export {traveler} from './src/traveler.js';",resolveDir:root},
     bundle:true,write:false,format:'cjs',platform:'node',external:['three']
  }).outputFiles[0].text
  const api={exports:{}}
  new Function('module','exports','require',source)(api,api.exports,require)
  const {ornithopter,airspace,traveler}=api.exports
  const T=require('three')
  const cam=new T.PerspectiveCamera(58,16/9,.12,2200)
  const air=airspace(gunzipSync(readFileSync(join(root,'media/clearance.bin'))))
  const actors=[]
  const shop={make({joints}){
     const link={}
     for(const {name,parent,pt} of joints){
        const o=link[name]=new T.Object3D()
        o.position.set(...pt)
        if(parent!==-1)link[parent].add(o)
     }
     actors.push(link)
     return {link,refresh(){link.root.updateMatrixWorld(true)},opaque:{material:{uniforms:{}}},footprints:[new T.Vector4(),new T.Vector4()]}
  }}
  const craft=ornithopter({shop,cam,air}),rider=traveler({shop,cam})
  const dt=1/30
  let last=craft.root.position.clone(),phase=0,minAltitude=Infinity,maxAltitude=0,turn=0,lastAngle=0
  for(let i=0;i<2100;i++){
     if(i===1530)craft.handBack()
     if(i>=1500 && i<1530)craft.move(dt,{yaw:craft.status().bearing,pitch:-.15,sx:0,sy:0,sz:1,boost:false})
     else craft.cruise(dt)
     rider.ride(dt,i*dt,craft)
     const pos=craft.root.position
     assert.ok(pos.distanceTo(last)<.7,'frame '+i)
     assert.ok(phase<craft.phase && craft.status().gap>0)
     assert.ok(actors[1].root.position.distanceTo(pos)<1e-6)
     assert.ok(actors[1].pelvis.position.z<-.8)
     assert.ok(Number.isFinite(actors[0].pilotHead.rotation.x))
     const a=Math.atan2(pos.x,pos.z)
     if(i>0)turn+=Math.atan2(Math.sin(a-lastAngle),Math.cos(a-lastAngle))
     lastAngle=a
     minAltitude=Math.min(minAltitude,pos.y)
     maxAltitude=Math.max(maxAltitude,pos.y)
     last.copy(pos)
     phase=craft.phase
  }
  assert.ok(maxAltitude-minAltitude>5)
  assert.ok(turn>Math.PI*2)
})

function loadV2(){
  const source=buildSync({
    stdin:{contents:`
      export * as T from 'three'
      export {navigation} from './v2/航行/领航.js'
      export {pack,recover,forDisplay} from './v2/装箱.js'
      export {airspace} from './v2/航行/空域.js'
      export {workshop} from './v2/造型.js'
      export {westHoist,liftPoint} from './v2/云梯.js'
      export {survey} from './v2/旅人/踏勘.js'
      export {walker} from './v2/旅人/步法.js'
      export {player} from './v2/旅人/players.js'
      export {views} from './v2/机位.js'
      export {porch} from './v2/檐下.js'
      export {streets} from './v2/阶街.js'
      export {dwellings} from './v2/街屋.js'
    `,resolveDir:root},
    bundle:true,write:false,format:'cjs',platform:'node'
  }).outputFiles[0].text
  const mod={exports:{}}
  new Function('module','exports','require',source)(mod,mod.exports,require)
  return mod.exports
}
const {T,navigation,airspace,walker,player,workshop,westHoist,liftPoint,survey,views,porch,streets,dwellings,pack,recover,forDisplay}=loadV2()
test('The GPU transfer retains collision positions, wall UVs and the folded-leaf sign',()=>{
  const group=new T.Group()
  const front=new T.Vector3(.311,.517,-.603).normalize()
  const samples=[
    ['frond',[-.225,-3.124,.5,3.794,1.14,3]],
    ['spray',[.31,.674,.13,1.,0,.0007]],
    ['pollen',[0,0,0,0,0,0]],
    ['wall',[2.344,71.4,-91.08,.148,83.823,.281]]
  ]
  for(const [surface,ink] of samples){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([34.111,12.2,17,34.21,12.182,17,34.108,12.311,17.424],3))
    g.setAttribute('normal',new T.Float32BufferAttribute([...front.toArray(),0,1,0,...front.toArray()],3))
    g.setAttribute('uv',new T.Float32BufferAttribute(ink,2))
    g.setIndex([0,1,2]);g.computeBoundingBox()
    const o=new T.Mesh(g)
    o.userData={surface,foliage:surface!=='wall'}
    group.add(o)
  }
  const before=group.children.map(o=>o.geometry)
  const positions=before.map(g=>Array.from(g.attributes.position.array))
  const [out,buffers]=pack(forDisplay(group))
  const after=recover(structuredClone(out,{transfer:buffers})).children
  for(const [i,o] of after.entries()){
    const g=o.geometry,n=g.attributes.normal,uv=g.attributes.uv
    assert.deepEqual(Array.from(g.attributes.position.array),positions[i])
    assert.deepEqual(Array.from(g.index.array),[0,1,2])
    assert.ok(new T.Vector3().fromBufferAttribute(n,0).distanceTo(front)<.007)
    assert.equal(n.getY(1),1)
    assert.equal(uv.array.BYTES_PER_ELEMENT,[2,2,1,4][i])
    const tolerance=[.002,.00001,1e-8,.00001][i]
    for(let k=0;k<3;k++){
      assert.ok(Math.abs(uv.getX(k)-samples[i][1][2*k])<tolerance)
      assert.ok(Math.abs(uv.getY(k)-samples[i][1][2*k+1])<tolerance)
    }
    assert.ok(g.boundingBox.containsPoint(new T.Vector3().fromBufferAttribute(g.attributes.position,2)))
  }
})
test('Street and courtyard doorways fit their plots and meet their radial street',()=>{
  const built=new T.Group(),houses=[]
  for(const [radius,,start,end,width,lots] of streets)for(const lot of lots){
    if(lot.style==='court')continue
    houses.push(lot)
    const front=porch(lot),back=porch(lot,-1)
    if(lot.style==='terrace')assert.equal(!!front.style,!!back.style,'terrace '+lot.id)
    for(const side of [front,back])assert.ok(Math.abs(side.x)+side.width*.5<lot.w*.5,'jamb '+lot.id)
    const u=front.x*lot.s,d=lot.d*lot.s*.5
    const x=lot.x+Math.cos(lot.a)*u+Math.sin(lot.a)*d
    const z=lot.z+Math.cos(lot.a)*d-Math.sin(lot.a)*u
    const delta=Math.atan2(x,z)-lot.az
    const bearing=(lot.az+Math.atan2(Math.sin(delta),Math.cos(delta)))*180/Math.PI
    assert.ok(start<bearing&&bearing<end,'street angle '+lot.id)
    assert.ok(Math.abs(radius-Math.hypot(x,z))>width*.5,'street width '+lot.id)
  }
  const plan=dwellings(built,houses)
  assert.ok(plan.beds.length&&plan.trails.length)
  for(const {geometry} of built.children){
    for(const attr of Object.values(geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
    for(const i of geometry.index.array)assert.ok(i<geometry.attributes.position.count)
  }
})

test('V2 opens the same two-seat craft and returns to the current eye position',()=>{
  const air=airspace(new T.Group()),controller=navigation(air)
  const s=views[9]
  const frames=(n,rate=60)=>{for(let i=0;i<n;i++)controller.advance(1/rate)}
  let pos=new T.Vector3().fromArray(controller.status().pos),total=0,previous=Math.atan2(pos.x,pos.z)
  for(let i=0;i<170;i++){
    frames(30,30)
    let next=new T.Vector3().fromArray(controller.status().pos)
    const theta=Math.atan2(next.x,next.z)
    total+=Math.atan2(Math.sin(theta-previous),Math.cos(theta-previous));previous=theta
    assert.ok(pos.distanceTo(next)<2.54)
    assert.ok(Math.hypot(next.x,next.z)>56)
    pos.copy(next)
  }
  assert.ok(total>Math.PI*2)
  assert.equal(controller.mode,'orbit')
  const craft=controller.plane
  controller.take();assert.equal(controller.mode,'pilot')
  assert.deepEqual(controller.status().pos,pos.toArray())
  assert.equal(controller.frame(s,1920,1080).plane,craft)
  const yaw=controller.status().yaw
  controller.turn(127,0,true);frames(12);assert.equal(controller.status().yaw,yaw)
  controller.turn(112,-102);frames(40);assert.notEqual(controller.status().yaw,yaw)
  controller.key({code:'KeyE'},s,1600,900);frames(60)
  const current=controller.status()
  assert.ok(current.pos[1]>pos.y+1)
  controller.take();assert.equal(controller.mode,'free')
  const handover=controller.status()
  assert.deepEqual(handover.pos,current.pos)
  assert.deepEqual(handover.eye,current.eye)
  assert.equal(handover.phase,current.phase)
  assert.equal(handover.viewA,current.viewA)
  controller.advance(.13);assert.deepEqual(controller.status().eye,current.eye)
  controller.panorama();assert.equal(controller.mode,'orbit')
  controller.key({code:'KeyW'},s,1920,1080)
  assert.equal(controller.mode,'free')
})
test('Flight uses a fixed simulation step, regardless of frame rate',()=>{
  const samples=[30,60,120,144].map(rate=>{
    const pilot=navigation(airspace(new T.Group()))
    pilot.take();pilot.turn(-143,21)
    pilot.key({code:'KeyW'},views[9],1920,1080)
    for(let i=0;i<2*rate;i++)pilot.advance(1/rate)
    const {pos,phase,bank,bearing,climb}=pilot.status()
    return {pos,phase,bank,bearing,climb}
  })
  for(let item of samples.slice(1))assert.deepEqual(item,samples[0])
})
test('Swept cameras slide off walls but pass through a narrow arch opening',()=>{
  const gate=new T.Group()
  for(const x of [-1,1]){
    const o=new T.Mesh(new T.BoxGeometry(1.2,4,.035).translate(x,0,.001))
    gate.add(o)
  }
  gate.add(new T.Mesh(new T.BoxGeometry(2,1,.02).translate(0,1.5,0)))
  const air=airspace(gate)
  const p=new T.Vector3(-1,0,-1)
  assert.equal(air.move(p,new T.Vector3(-.27,0,3)),true)
  assert.ok(p.z<-.04&&p.x< -1.25)
  p.set(0,0,-1)
  assert.equal(air.move(p,new T.Vector3(0,0,3)),false)
  assert.ok(p.z>1.98)
  assert.ok(air.beam(p.set(0,1.34,-1),new T.Vector3(0,0,1),2)<1)
  assert.ok(air.beam(p.set(0,.482,-1),new T.Vector3(0,0,1),2)===2)
})

// Run the shipped joint hierarchy and pose solver without a GL context.
const ground={land:()=>0,probe:()=>0,surface:()=>'flagstone',contact:()=>null,move(p,x,z){p.x+=x;p.z+=z;return Math.hypot(x,z)}}
function rig(boy){
  return player({make({joints},{extra}){
    const link={}
    for(const {name,parent,pt} of joints){
      const node=new T.Object3D()
      link[name]=node;node.name=name;node.position.set(...pt)
      if(parent!==-1)link[parent].add(node)
    }
    return {link,nodes:Object.values(link),root:new T.Group(),uniforms:extra,footprints:[new T.Vector4(),new T.Vector4()],
      refresh(){link.root.updateMatrixWorld(true)}}
  }},boy)
}
function stepTrace(actor,press,run){
  const w=walker(ground,actor,new T.Vector3(),0),frames=[],stages=[]
  const position=key=>new T.Vector3().setFromMatrixPosition(actor.link[key].matrixWorld)
  for(let t=0;t<365;t++){
    const jump=t>=180&&t<180+press
    w.step({amount:1,heading:0,run,jump},1/120)
    w.pose()
    const stage=w.leap?.stage??'ground'
    if(stages.at(-1)!==stage)stages.push(stage)
    const lead=joint=>position(joint+'1').z-position(joint+'-1').z
    frames.push({stage,lead:w.leap?.side,velocity:w.leap?.velocity,y:10*w.at.y,z:10*w.at.z,offset:position("shoe1").y-position("shoe-1").y,arm:lead('hand'),knee:lead('knee'),
      width:position('shoe1').x-position('shoe-1').x,bend:w.leap?.duck||0})
  }
  assert.deepEqual(stages,['ground','load','air','land','ground'])
  const speed=(frames[179].z-frames[119].z)*2
  const peak=Math.max(...frames.map(f=>f.y))
  assert.equal(frames.at(-1).y,0)
  assert.ok(frames.slice(120,180).every(f=>f.width>.069&&f.width<.147))
  for(const state of ['load','land'])assert.ok(frames.some(f=>f.stage===state&&f.bend>.35))
  return {speed,peak,air:frames.filter(f=>f.stage==='air')}
}
test('Both walkers sprint, gather, keep one lead knee and absorb one touchdown per press',()=>{
  for(const boy of [false,true]){
    const actor=rig(boy)
    const walk=stepTrace(actor,1,false)
    const sprint=stepTrace(actor,168,true)
    assert.ok(walk.speed>1.25&&walk.speed<1.7)
    assert.ok(sprint.speed>6.2&&sprint.speed<7.1)
    assert.ok(walk.peak>.249&&walk.peak<.371)
    assert.ok(sprint.peak>.62&&sprint.peak<.71)
    // One arc: no mid-flight kick or extra upward impulse after release.
    for(const step of [walk,sprint]){
      const {air}=step
      assert.ok(air.every((f,i)=>!i||f.velocity<air[i-1].velocity))
      assert.equal(air.filter((f,i)=>i&&air[i-1].velocity>0&&f.velocity<=0).length,1)
    }
    assert.ok(sprint.air.length>walk.air.length*1.45)
    const peak=sprint.air.reduce((a,b)=>a.y>b.y?a:b)
    assert.ok(Math.abs(peak.offset)>.054,'the two boots should read separately from behind at the apex')
    const sign=peak.lead
    assert.ok(sign*peak.knee>.19&&sign*peak.arm<-.34)
    const middle=sprint.air.slice(17,-10)
    assert.ok(middle.every(f=>f.lead===sign&&sign*f.knee>.12&&sign*f.arm<-.22),
      'the high knee and its opposite arm should not trade sides before the catch')
  }
})
test('A standing jump absorbs the last step down without bouncing back up on first contact',()=>{
  for(const boy of [false,true]){
    const actor=rig(boy)
    for(const press of [1,96]){
      const w=walker(ground,actor,new T.Vector3(),0)
      const trace=[]
      for(let i=0;i<194;i++){
        w.step({amount:0,heading:0,jump:i>=26&&i<26+press},1/120)
        trace.push([w.leap?.stage,w.balance.world])
      }
      const touch=trace.findIndex(([s])=>s==='land')
      assert.ok(touch>26&&trace[touch-1][0]==='air')
      const contact=trace.slice(touch-1,touch+8).map(t=>t[1])
      assert.ok(contact.every((h,i)=>!i||h-contact[i-1]<.004),contact)
      assert.ok(contact.at(-1)<contact[1]-.023,contact)
      assert.equal(w.leap,null)
    }
  }
})
test('Walk off a ledge, light the stone, steer to a lower deck and stop at real wood',()=>{
  const group=new T.Group()
  const solid=(name,surface,at,size)=>{
    const g=new T.BoxGeometry(...size).translate(...at)
    g.computeBoundingBox()
    const m=new T.Mesh(g)
    m.name=name
    m.userData={source:name,surface}
    group.add(m)
  }
  solid('upper','slab',[0,14.77,-.8],[3,.06,2])
  solid('lower','slab',[0,14.15,1.8],[4,.1,3.6])
  solid('leaves','bush',[0,14.42,1.12],[2,.43,.4])
  solid('root','bark',[0,14.21,1.7],[1.3,.02,.35])
  solid('trunk','stem',[0,14.71,2],[1.4,1.04,.14])
  const map=survey(group)
  assert.ok(Math.abs(map.probe(0,1.68,14.22)-14.22)<.0001)
  assert.equal(map.surface(),'root')
  assert.equal(map.contact(0,14.2,1.12),null)
  assert.equal(map.contact(0,14.2,1.91)?.wall,'trunk')
  for(const boy of [false,true]){
    const w=walker(map,rig(boy),new T.Vector3(0,14.8,0),0)
    let turned=0,lit=0,landed=0,from=0,lastY=w.at.y
    for(let i=0;i<1260;i++){
      const flying=w.leap?.sailing
      w.step({amount:i<1120?1:0,heading:flying&&i<297?.49:0,run:false,jump:false},1/120)
      w.pose()
      if(w.leap?.stage==='air'){
        assert.ok(w.at.y-lastY<.0001)
        assert.ok(w.leap.velocity<=0)
        if(w.actor.uniforms.rising.value.w>.73)lit++
        if(w.at.x>.043)turned++
        from=1
      }else if(from){landed++;from=0}
      lastY=w.at.y
    }
    assert.ok(lit>112&&turned>42,JSON.stringify({lit,turned,at:w.at}))
    assert.equal(landed,1)
    assert.ok(w.stone<.002&&w.at.z>1.7&&w.at.z<1.93,JSON.stringify({at:w.at,stone:w.stone}))
    const pos=w.at.clone()
    for(let j=0;j<240;j++)w.step({amount:0,heading:0},1/120)
    assert.ok(w.at.distanceTo(pos)<.0001)
    assert.equal(w.leap,null)
  }
})
test('Flight approaches open sills without entering the unfinished space past the wall',()=>{
  const root=new T.Group(),marker=new T.Object3D()
  marker.userData.source='dockReturns'
  root.add(marker)
  const air=airspace(root)
  for(const [level,end] of [[1.52,28.74],[24.55,29.73]]){
    const eye=new T.Vector3(0,level,-32)
    assert.ok(air.move(eye,new T.Vector3(0,0,8)))
    // The last swept step may stop up to .026 scene units short.
    assert.ok(eye.z<=-end+.002&&eye.z>=-end-.026)
    assert.ok(!air.move(eye,new T.Vector3(0,0,-3)))
  }
  assert.equal(air.move(new T.Vector3(0,33,-31),new T.Vector3(0,0,9)),false)
})
test('A slow approach cannot fall through bevels to the lower street under the hoist ramp',()=>{
  const kit=workshop()
  westHoist(kit)
  kit.group('stonePaths','street under the ramp','oldPaving')
  kit.box(liftPoint(0,12.666,-2.56),3,.10,2)
  const nav=survey(kit.finish(),false)
  for(const x of [0,.169,-.217,.279,-.362]){
    for(let i=0;i<=1920;i++){
      const along=-2.799+i*.0005
      const y=12.731+.088*Math.min(1,(along+2.817)/.689)
      const p=liftPoint(x,y,along)
      const h=nav.land(p.x,p.z,y)
      assert.ok(h>y-.006&&h<y+.009,'unsupported tile at '+[x,along,h])
    }
  }
})
test('Keyboard taps, held jumps and a standard gamepad take a single stride input per press',()=>{
  const source=buildSync({entryPoints:[join(root,'v2/旅人/行走.js')],
    bundle:true,write:false,format:'iife',globalName:'controls',platform:'browser'}).outputFiles[0].text
  const keys={},widgets={}
  const pad={mapping:'standard',connected:true,buttons:Array.from({length:14},()=>({pressed:false})),axes:[0,0,0,0]}
  const env={navigator:{getGamepads:()=>[null,pad]},
    document:{getElementById:id=>widgets[id]??={setAttribute(){},classList:{remove(){}},style:{}},addEventListener(){}},
    window:{addEventListener:(event,fn)=>keys[event]=fn}}
  runInNewContext(source,env)
  let sample,swaps=0,steer
  const input=env.controls.motionInput({resume(){},swap:()=>swaps++})
  const poll=(blocked=false)=>{input.poll({step:(_,s)=>sample=s,orbit:(x,y)=>steer=[x,y]},1/60,blocked);return sample}
  input.activate(true)
  input.down({code:'Space'});keys.keyup({code:'Space'})
  assert(poll().jumpTap&&!sample.jump)
  assert(!poll().jumpTap)
  input.down({code:'KeyW'});input.down({code:'ShiftLeft'})
  input.down({code:'Space'})
  assert(poll().jumpTap&&sample.jump&&sample.run&&sample.y===1)
  input.down({code:'Space',repeat:true})
  assert(!poll().jumpTap&&sample.jump)
  keys.blur()
  assert(!poll().jump&&sample.y===0&&!sample.run)
  pad.axes=[.14,-1,.56,-.72]
  pad.buttons[7].pressed=pad.buttons[0].pressed=true
  assert(poll().run&&sample.y===1&&sample.x===0&&sample.jumpTap&&sample.jump)
  assert(steer[0]<0&&steer[1]<0)
  pad.buttons[2].pressed=true
  assert(poll().jump&&!sample.jumpTap)
  poll();assert.equal(swaps,1)
  pad.connected=false
  assert(!poll().jump&&!sample.run&&sample.y===0)
  pad.connected=true
  assert(poll().jumpTap)
  assert.equal(swaps,2)
  assert(!poll(true).jump&&!sample.run&&sample.y===0)
})
test('Pages contains V2 navigation, both original light maps, and the launch screen',()=>{
  assert.match(html,/id="go"/)
  const classic=readFileSync(join(root,'ui/index.html'),'utf8')
  const cover=source=>source.slice(source.indexOf('<main id="start"'),source.indexOf('<nav id="hud"'))
     .replace(/(?:src="[^"]+"|@@PENDANT@@|<svg[\s\S]*?<\/svg>)/g,'').replace(/\s+/g,' ')
  assert.equal(cover(html),cover(classic))
  const controls=source=>source.slice(source.indexOf('<nav id="hud"'),source.indexOf('<section id="help"'))
  assert.equal(controls(html),controls(classic))
  assert.match(html,/<div hidden inert><div class="hud">/)
  assert.match(html,/按 <kbd>H<\/kbd>/)
  assert.match(html,/<kbd>P<\/kbd>/)
  assert.match(html,/<kbd>空格<\/kbd>/)
  assert.doesNotMatch(html,/00_外观图录\.html/)
  assert.match(load('_headers').toString(),/worker-src 'self' blob:/)
  assert.equal(manifest.clearance,undefined)
  for(let id of ['A','B']){
    assert.deepEqual(gunzipSync(load(manifest['ao'+id].url)),readFileSync(join(root,'v2/旅人/'+id+'.ao')))
  }
})
