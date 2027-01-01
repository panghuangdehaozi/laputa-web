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
// External navigation is opt-in. No script, preload or image may use the repository URL.
const sourceLinks=/<a id="(coverSource|updatesSource)" href="https:\/\/github\.com\/panghuangdehaozi\/laputa-web" target="_blank" rel="noopener noreferrer"/g
const withoutSourceLinks=html.replace(sourceLinks,'<a')

test('Pages artifact only references local, content-addressed assets',()=>{
  assert.deepEqual([...html.matchAll(sourceLinks)].map(m=>m[1]),['coverSource','updatesSource'])
  assert.doesNotMatch(withoutSourceLinks,/@@\w+@@|(?:src|href)="(?:https?:)?\/\/|type="file"/i)
  const files=readdirSync(join(root,'dist/assets'))
  const scripts=files.filter(f=>f.endsWith('.js'))
  assert.equal(files.length,Object.keys(manifest).length+2+scripts.length)
  assert.ok(scripts.reduce((n,file)=>n+load('assets/'+file).length,0)<2400000,'Shared modules were duplicated')
  assert.match(html,/<script id="world" type="module" data-city="\/assets\/[a-f0-9]{20}\.js" data-tailor="\/assets\/[a-f0-9]{20}\.js"/)
  assert.doesNotMatch(html,/<video\b|\.(mp4|webm|mov)\b/i)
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
test('The front page and guide share one dated journal, latest entry first',()=>{
  assert.equal((html.match(/aria-controls="updates"/g)||[]).length,2)
  assert.equal((html.match(/<dialog id="updates"/g)||[]).length,1)
  const journal=html.match(/<dialog id="updates"[\s\S]*?<\/dialog>/)[0]
  const notes=[...journal.matchAll(/<details( open)?>\s*<summary>\s*<time datetime="([\d-]+)">([^<]+)<\/time>/g)]
  assert.ok(notes.length>=2)
  const release='V'+require('../package.json').version.replace(/\.0$/,'')
  assert.ok(html.includes('<title>天空之城 · 拉普达 '+release+'</title>'))
  assert.equal(journal.match(/<details open>[\s\S]*?<small>([^<]+)<\/small>/)[1],release)
  assert.match(journal,/V3\.1/)
  assert.match(journal,/狐松鼠/)
  assert.equal(notes.length,(journal.match(/<details\b/g)||[]).length)
  for(const [i,[,open,date,label]] of notes.entries()){
    assert.equal(!!open,i===0)
    assert.equal(new Date(date).toISOString().slice(0,10),date)
    assert.equal(label,date.replaceAll('-','.'))
    if(i)assert.ok(date<=notes[i-1][2])
  }
  assert.match(journal,/<details open>[\s\S]*?id="updatesSource"/)
  assert.doesNotMatch(journal.replace(sourceLinks,'<a'),/\b(?:src|href)=/,'the journal shares the existing cover image')
})
test('All three Pages entries use the same shorthand for math methods, keeping public data keys',()=>{
  const T=require('three'),{mathMethods,internal}=require('./pages.cjs')
  const prototypes=[T.Vector3,T.Sphere,T.Matrix3,T.Matrix4,T.Quaternion,T.Object3D,T.Box3,T.Plane,T.Frustum,T.PerspectiveCamera,
     T.BufferGeometry,T.BufferAttribute,T.Mesh,T.Color,T.Vector2,T.Vector4,T.Euler].map(t=>t.prototype)
  assert.ok(mathMethods.length>0)
  const names=new Set(mathMethods),{tokenizer}=require('acorn')
  assert.equal(names.size,mathMethods.length)
  for(const method of ['copy','fromArray','setXYZ','_onChangeCallback'])assert.ok(names.has(method),method)
  // Native objects can travel through the loaders and audio graph.
  for(const name of ['clone','equals','toArray','getObjectByName','normalize','setPosition','setParameter','add','remove','set','has','toJSON'])assert.ok(!names.has(name),name)
  for(const name of names){
    assert.ok(prototypes.some(p=>typeof p[name]==='function'),name)
  }
  assert.ok(internal.includes('__webglTexture'))
  for(const key of internal){
    assert.match(key,/^_{1,2}[a-z]\w{3,}[a-zA-Z0-9]$/)
    assert.ok(!names.has(key))
    names.add(key)
  }
  const chunks=readdirSync(join(root,'dist/assets')).filter(k=>k.endsWith('.js')).map(k=>load('assets/'+k).toString())
  assert.ok(chunks.length>=4)
  for(const s of chunks){
    // Also catch hardcoded string lookups not subject to property renaming.
    for(const {type,value} of tokenizer(s,{ecmaVersion:'latest',sourceType:'module'})){
      if(type.label==='name'||type.label==='string')assert.ok(!names.has(value),String(value))
    }
  }
  for(const name of ['position','quaternion','rotation','userData','setAttribute','addEventListener','matrixWorld']){
    assert.ok(!names.has(name))
    assert.ok(chunks.some(s=>s.includes('.'+name)),name)
  }
})
test('A blocked optional script cannot abort startup, but missing scene code does',()=>{
  const scripts=Array.from(html.matchAll(/<script [^>]*defer src="([^"]+)"/g),m=>m[1])
  assert.equal(scripts.length,2)
  const boot={src:'https://site.test'+scripts[0]},world={src:'https://site.test'+scripts[1]}
  const node={hidden:true,classList:{toggle(){},remove(){}},querySelector(){return node}}
  const elements={world,manifest:{textContent:'{}'}}
  const document={currentScript:boot,body:node,getElementById:id=>elements[id]||node,dispatchEvent(){}}
  const window={addEventListener(type,listener){if(type==='error')this.report=listener}}
  runInNewContext(load(scripts[0]).toString(),{window,document,Event,clearTimeout,navigator:{userAgent:''},matchMedia:()=>({matches:false})})
  const analytics={src:'https://static.cloudflareinsights.com/beacon.min.js'}
  window.report({target:analytics})
  window.report({target:window,filename:analytics.src,error:new Error('third party')})
  assert.equal(node.hidden,true)
  window.report({target:world})
  assert.equal(node.hidden,false)
  assert.match(node.textContent,/下载失败/)
})
test('Load progress counts overlapping requests and build milestones exactly once',async()=>{
  const share=html.match(/<body [^>]*data-download-share="(\d+)"/)?.[1]
  assert.ok(share>0&&share<50)
  const src=html.match(/<script [^>]*defer src="([^"]+)"/)[1]
  const levels=[],decodes=[]
  const node={style:{setProperty(){}},classList:{toggle(){},remove(){}},querySelector(){return node},
    dataset:{downloadShare:share},setAttribute(name,v){if(name==='aria-valuenow')levels.push(v)},decode(){}}
  const elements={world:{src:'world'},manifest:{textContent:JSON.stringify({one:{url:'1',bytes:4},two:{url:'2',bytes:4}})}}
  const document={currentScript:{src},body:node,getElementById:id=>elements[id]||node,dispatchEvent(){}}
  const window={addEventListener(){}},pending={}
  const fetch=url=>new Promise(resolve=>{pending[url]=()=>resolve(new Response(new Uint8Array(4)))})
  runInNewContext(load(src).toString(),{window,document,fetch,Event,AbortController,clearTimeout,setTimeout:(...args)=>setTimeout(...args).unref(),navigator:{userAgent:''},matchMedia:()=>({matches:false})})
  const {load:request,growth}=window.voyage
  const finish=request(k=>decodes.push(k))
  growth(20)
  growth(10)
  assert.equal(levels.at(-1),Math.floor((99-share)*.2))
  pending['2']()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(levels.at(-1),Math.floor(share/2+(99-share)*.2))
  growth(100)
  assert.ok(levels.at(-1)<99)
  pending['1']()
  await finish
  assert.deepEqual(decodes,['two','one'])
  assert.equal(levels.at(-1),99)
  assert.ok(levels.every((v,i)=>v<=99&&(!i||levels[i-1]<v)))
})

test('Interrupted texture packs retry once without recounting bytes or releasing the soundtrack gate',async()=>{
  const src=html.match(/<script [^>]*defer src="([^"]+)"/)[1]
  assert.ok(html.includes('rel="preload" as="script" href="'+src+'"'))
  const levels=[],pictures={},step={}
  const node={style:{setProperty(){}},classList:{toggle(){},remove(){}},querySelector(){return node},
    dataset:{downloadShare:19},setAttribute(name,v){if(name==='aria-valuenow')levels.push(v)},decode(){}}
  const input={paint0:{url:'sky',bytes:7,parts:[['ink',3],['tile',4]]},theme:{url:'sound',bytes:3}}
  const elements={world:{src:'world'},manifest:{textContent:JSON.stringify(input)},step}
  const document={currentScript:{src},body:node,getElementById:id=>elements[id]||node,dispatchEvent(){}}
  let resume,attempts=0,ready=false
  const window={addEventListener(){}}
  const fetch=(url,opts)=>{
    if(url==='sound')return new Promise(resolve=>{resume=()=>resolve(new Response('mp3'))})
    assert.equal(opts.cache,attempts?'reload':'default')
    return new Response(++attempts===1?'half':'pigment')
  }
  runInNewContext(load(src).toString(),{window,document,fetch,Event,AbortController,clearTimeout,setTimeout:(...args)=>setTimeout(...args).unref(),navigator:{userAgent:''},matchMedia:()=>({matches:false})})
  const voyage=window.voyage
  const complete=voyage.load((id,bytes)=>{pictures[id]=Buffer.from(bytes).toString()}).then(()=>{ready=true})
  voyage.growth(100,'接通下城')
  await voyage.scenery
  assert.equal(attempts,2)
  assert.deepEqual(pictures,{ink:'pig',tile:'ment'})
  assert.equal(ready,false)
  assert.match(step.textContent,/配乐/)
  assert.equal(levels.at(-1),Math.floor(80+19*7/10))
  resume()
  await complete
  assert.equal(pictures.theme,'mp3')
  assert.equal(levels.at(-1),99)
})

// Drive the compiled Pages entry. Time only advances on tick(), so neither
// a stuck reader nor the module watchdog has to sleep in the test process.
function mobileBoot(input,fetch){
  const src=html.match(/<script [^>]*defer src="([^"]+)"/)[1]
  const levels=[],timers=new Map(),events=new EventTarget()
  let now=0
  const nodes=new Map()
  function find(id){
    if(!nodes.has(id))nodes.set(id,{hidden:true,textContent:'',style:{setProperty(){}},
      classList:{toggle(){},remove(){}},dataset:{downloadShare:'19'},
      querySelector:s=>find(id+s),setAttribute(k,v){if(k==='aria-valuenow')levels.push(v)},decode(){}})
    return nodes.get(id)
  }
  find('world').src='world'
  find('manifest').textContent=JSON.stringify(input)
  const document={currentScript:{src},getElementById:find,body:find('body'),dispatchEvent(){}}
  const window={document,navigator:{userAgent:'Android',onLine:true},Event,AbortController,Response,Blob,
    Uint8Array,TextDecoder,fetch,matchMedia:()=>({matches:true}),addEventListener:events.addEventListener.bind(events),
    removeEventListener:events.removeEventListener.bind(events),
    setTimeout(fn,ms){const handle={fn,at:now+ms};timers.set(handle,handle);return handle},
    clearTimeout(id){timers.delete(id)}}
  window.window=window
  runInNewContext(load(src).toString(),window)
  const flush=()=>new Promise(done=>setImmediate(done))
  async function tick(ms){
    await flush()
    const end=now+ms
    for(;;){
      const due=[...timers.keys()].sort((a,b)=>a.at-b.at)[0]
      if(!due||due.at>end)break
      now=due.at
      timers.delete(due)
      due.fn()
      await flush()
    }
    now=end
  }
  return {window,find,levels,tick,events}
}

test('Mobile boot retries a silent partial stream without crediting its prefix twice',async()=>{
  let attempts=0
  const {window,levels,tick}=mobileBoot({paint:{url:'ink',bytes:4}},(url,{signal})=>{
    if(++attempts>1)return new Response('abcd')
    return new Response(new ReadableStream({start(c){
      c.enqueue(new Uint8Array([97,98]))
      signal?.addEventListener('abort',()=>c.error(signal.reason))
    }}))
  })
  const out=[]
  const done=window.voyage.load((key,bytes)=>out.push(Buffer.from(bytes).toString()))
  await tick(60000)
  assert.deepEqual(out,['abcd'])
  await done
  assert.equal(attempts,2)
  assert.deepEqual(levels,[9,19])
})

test('Mobile boot bounds a silent request and exposes a usable retry after two attempts',async()=>{
  let attempts=0
  const {window,tick,find}=mobileBoot({paint:{url:'ink',bytes:2}},(url,{signal})=>{
    attempts++
    return new Promise((_,reject)=>signal?.addEventListener('abort',()=>reject(signal.reason)))
  })
  const done=window.voyage.load(()=>assert.fail('no bytes received')).catch(e=>e)
  await tick(90000)
  assert.equal(find('failure').hidden,false)
  assert.match(find('failurespan').textContent,/超时/)
  assert.equal(typeof find('retry').onclick,'function')
  assert.equal(attempts,2)
  assert.ok(await done)
})

test('Mobile boot gives a slow stream a fresh idle interval on each chunk',async()=>{
  let controller,attempts=0
  const {window,tick,find}=mobileBoot({paint:{url:'ink',bytes:6}},()=>{
    attempts++
    return new Response(new ReadableStream({start(c){controller=c}}))
  })
  const done=window.voyage.load(()=>{})
  for(let i=0;i<6;i++){await tick(10000);controller.enqueue(new Uint8Array([i]))}
  controller.close()
  await done
  assert.equal(find('failure').hidden,true)
  assert.equal(attempts,1)
})

test('Mobile boot recovers when a connection returns before the retry',async()=>{
  let attempts=0
  const {window,tick,events}=mobileBoot({paint:{url:'ink',bytes:3}},()=>{
    attempts++
    if(attempts===1)return Promise.reject(new TypeError('disconnected'))
    return window.navigator.onLine?new Response('ink'):Promise.reject(new TypeError('still offline'))
  })
  window.navigator.onLine=false
  const out=[]
  const done=window.voyage.load((k,v)=>out.push(v.byteLength)).catch(()=>{})
  await tick(1000)
  window.navigator.onLine=true
  events.dispatchEvent(new Event('online'))
  await tick(2000)
  assert.deepEqual(out,[3])
  await done
  assert.equal(attempts,2)
})

test('Mobile boot accepts complete responses without a stream reader but rejects a short body',async()=>{
  let attempts=0
  const {window,tick}=mobileBoot({paint:{url:'ink',bytes:3}},()=>({
    ok:true,body:null,arrayBuffer:async()=>new Uint8Array(++attempts===1?[1]:[1,2,3]).buffer
  }))
  const out=[]
  const done=window.voyage.load((k,b)=>out.push(...new Uint8Array(b))).catch(()=>{})
  await tick(5000)
  assert.deepEqual(out,[1,2,3])
  assert.equal(attempts,2)
  await done
})

test('Mobile boot offers recovery for a silent module or builder without aborting late progress',async()=>{
  const {window,tick,find}=mobileBoot({paint:{url:'ink',bytes:3}},()=>new Response('ink'))
  await tick(60000)
  const slow=find('slowRetry')
  assert.equal(slow.hidden,false)
  assert.equal(typeof slow.onclick,'function')
  assert.match(find('step').textContent,/程序/)
  await window.voyage.load(()=>{})
  window.voyage.growth(10,'砌筑城垣')
  assert.equal(slow.hidden,true)
  await tick(60000)
  assert.equal(slow.hidden,false)
  assert.match(find('step').textContent,/场景/)
  window.voyage.growth(60,'架设泊位')
  assert.equal(find('failure').hidden,true)
  assert.equal(slow.hidden,true)
  assert.equal(find('step').textContent,'架设泊位')
})

test('Mobile boot unpacks the real shader table without native gzip streams',async()=>{
  const input={palette:manifest.palette}
  const archive=load(input.palette.url)
  const {window}=mobileBoot(input,()=>new Response(archive))
  const expected=JSON.parse(gunzipSync(archive))
  const source='uniform vec3 view;\n#include <opaque_fragment>\n'.repeat(52)
  const body=require('./shader-pack.cjs').entry('return '+JSON.stringify(source),()=>input.palette.url)
  const palette=await runInNewContext('(async()=>{'+body+'})()',window)
  assert.equal(palette,expected[0])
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
test('Full-size resources survive packing and decompression',async()=>{
  const {predictVolume}=await import('../v2/云纹.js')
  const originals=await require('../v2/构建.cjs').sourceImages()
  assert.equal(Object.keys(originals).length,13)
  assert.ok(Object.keys(manifest).length<=10)
  for(const [key,{url,bytes,parts}] of Object.entries(manifest)){
    const data=load(url)
    assert.equal(bytes,data.length,key)
    if(parts){
       let offset=0
       for(const [id,size] of parts){
          const part=data.subarray(offset,offset+size)
          assert.equal(part.toString('ascii',8,12),'WEBP')
          assert.ok(originals[id]?.equals(part),id)
          delete originals[id]
          offset+=size
       }
       assert.equal(offset,bytes)
    }else if(url.endsWith('.bin')){
       const raw=gunzipSync(data)
       assert.ok(raw.length>0)
       if(['banks','towers','tufts'].includes(key)){
          assert.equal(raw.length%2,0)
          assert.equal(raw.find(x=>x>63),undefined)
          assert.equal(manifest[key].predicted,true)
          assert.deepEqual(predictVolume(key,raw),gunzipSync(readFileSync(join(root,'v2/素材/'+key+'.bin'))))
       }
       if(key==='light')assert.equal(raw.length,384*128*384)
    }
    if(url.endsWith('.webp'))assert.equal(data.toString('ascii',8,12),'WEBP')
  }
  assert.deepEqual(Object.keys(originals),[])
  const glsl=JSON.parse(gunzipSync(load(manifest.palette.url)))
  assert.ok(glsl.length>10&&glsl.every(s=>typeof s==='string'&&s.includes('\n')))
  assert.ok(readdirSync(join(root,'dist/assets')).filter(f=>f.endsWith('.js'))
    .some(f=>load('assets/'+f).includes(manifest.palette.url)))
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
      export {compass,rest,padShadow,occupiesPad} from './v2/停机坪.js'
      export {berthShadow} from './v2/机坪日影.js'
      export {navigation} from './v2/航行/领航.js'
      export {pack,recover,forDisplay} from './v2/装箱.js'
      export {airspace} from './v2/航行/空域.js'
      export {workshop} from './v2/造型.js'
      export {westHoist,liftPoint} from './v2/云梯.js'
      export {survey} from './v2/旅人/踏勘.js'
      export {walker} from './v2/旅人/步法.js'
      export {startGlide} from './v2/旅人/跃步.js'
      export {skyStone} from './v2/旅人/苍光.js'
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
const {T,compass,rest,padShadow,occupiesPad,berthShadow,navigation,airspace,walker,startGlide,skyStone,player,workshop,westHoist,liftPoint,survey,views,porch,streets,dwellings,pack,recover,forDisplay}=loadV2()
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
test('Pilot boost widens the chase lens gradually and releases without a jump',()=>{
  const nav=navigation(airspace(new T.Group()))
  nav.take(true)
  const frame=()=>nav.frame(views[9],1920,1080)
  const base=frame().span
  nav.key({code:'ShiftLeft'})
  nav.advance(.1)
  assert.equal(frame().rush,0)
  nav.key({code:'KeyW'})
  for(let i=0;i<60;i++){
    const prev=frame().rush
    nav.advance(1/60)
    const {rush,span}=frame()
    assert.ok(rush>=prev&&rush-prev<.1&&rush<=1)
    assert.ok(Math.abs(span/base-1-.1*rush)<1e-6)
  }
  assert.ok(frame().rush>.98)
  nav.up({code:'ShiftLeft'})
  nav.advance(1/60)
  assert.ok(frame().rush>.8&&frame().rush<.95)
  for(let i=0;i<100;i++)nav.advance(1/60)
  assert.equal(frame().rush,0)
  assert.equal(frame().span,base)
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
test('Berth sun patch contains the entire airframe and restores the city viewport',()=>{
  const city=new T.Group(),light=new T.DirectionalLight(),{shadow}=light
  const vertices=[]
  for(const side of [-1,1]){
    const body=new T.Mesh(new T.BoxGeometry(.174,.243,.336).translate(compass.x+side*.12,compass.y,compass.z))
    body.castShadow=true
    body.userData.source='flapter'
    city.add(body)
    const points=body.geometry.attributes.position
    for(let i=0;i<points.count;i++)vertices.push(new T.Vector3().fromBufferAttribute(points,i))
  }
  const patch=berthShadow(city,shadow)
  assert.equal(patch.begin(),false)
  Object.assign(shadow.camera,{left:-64,right:64,top:64,bottom:-64,near:45,far:328})
  shadow.camera.updateProjectionMatrix()
  for(const n of [1024,2048,4096]){
    shadow.map=new T.WebGLRenderTarget(n,n)
    shadow.map.scissor.set(1,2,n-3,n-3)
    const previous=shadow.map.scissor.clone()
    for(const height of [62,146]){
      light.position.set(84,height,97)
      light.updateMatrixWorld()
      shadow.updateMatrices(light)
      const original=shadow.camera.projectionMatrix.clone()
      assert.ok(patch.begin())
      const {x,y,z:w,w:h}=shadow.map.scissor
      assert.ok(shadow.map.scissorTest&&w*h<.001*n*n)
      assert.equal(patch.begin(),false)
      for(const p of vertices){
        const texel=p.clone().applyMatrix4(shadow.matrix).multiplyScalar(n)
        assert.ok(texel.x>=x&&texel.x<=x+w&&texel.y>=y&&texel.y<=y+h)
        assert.ok(shadow.camera.userData.windowClip.bounds.containsPoint(p))
      }
      patch.end()
      assert.ok(original.equals(shadow.camera.projectionMatrix))
      assert.ok(!shadow.camera.userData.windowClip&&!shadow.map.scissorTest)
      assert.ok(previous.equals(shadow.map.scissor))
    }
    shadow.map.dispose()
  }
})

test('One takeoff tile covers both wings at grid corners without changing clearance or moving obstacles',()=>{
  const hall=new T.Group()
  const plinth=new T.Mesh(new T.BoxGeometry(.33,.32,.66).rotateY(.47).translate(-.68,.538,1.91))
  plinth.userData.source='boughs'
  hall.add(plinth,new T.Mesh(new T.BoxGeometry(1.58,.08,.7).translate(-.61,.48,1.94)))
  let gap=.21
  const reference=airspace(hall),air=airspace(hall,undefined,()=>gap)
  const p=new T.Vector3(-.64,.64,1.92)
  const compare=()=>{
    for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++)for(let k=-5;k<=5;k++){
      const point=[p.x+i*.039,p.y+j*.039,p.z+k*.039]
      assert.equal(air.at(...point),Math.min(gap,reference.at(...point)))
    }
  }
  air.primeLaunch(p.x,p.y-.36,p.z)
  compare()
  assert.equal(air.stats().tiles,1)
  assert.equal(reference.stats().tiles,8)
  gap=.009
  air.primeLaunch(p.x,p.y-.36,p.z)
  compare()
  assert.equal(air.stats().tiles,1)
  gap=.23
  for(const noTree of [true,false]){
    air.layers(null,0,noTree)
    reference.layers(null,0,noTree)
    compare()
  }
  for(const x of [-2.557,-2.599,-.002,.01]){
    p.x=x
    air.primeLaunch(p.x,p.y-.36,p.z)
    compare()
  }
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
    // A still at the top can miss a trailing boot that swaps order
    // with the lead in the adjacent frames. Check a tap and a partial
    // hold as well as the full, sustained sprint jump.
    for(const {air} of [sprint,stepTrace(actor,1,true),stepTrace(actor,24,true)]){
      const top=air.indexOf(air.reduce((a,b)=>a.y>b.y?a:b))
      assert.ok(air.slice(top-1,top+2).every(f=>f.lead*f.offset>.054),
        'front shoe stays above the trailing shoe through the crest')
    }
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
test('Touch flight holds a vertical axis and clears it on capture loss, blur and exit',()=>{
  const source=buildSync({entryPoints:[join(root,'v2/旅人/行走.js')],
    bundle:true,write:false,format:'iife',globalName:'controls',platform:'browser'}).outputFiles[0].text
  const widgets={},keys={}
  const env={navigator:{},document:{addEventListener(){},getElementById:id=>widgets[id]??={
     style:{},classList:{add(){},remove(){}},setAttribute(){},setPointerCapture(){}}},
    window:{addEventListener:(event,fn)=>keys[event]=fn}}
  runInNewContext(source,env)
  const input=env.controls.motionInput({resume(){}})
  const {jump,descend}=widgets
  const finger=pointerId=>({pointerId})
  input.activate(true)
  // A hidden flight control must not turn a walking press into a jump.
  descend.onpointerdown(finger(7))
  assert.equal(input.flight.climb,0)
  input.activate(true,true)
  descend.onpointerdown(finger(7))
  assert.equal(input.flight.climb,-1)
  descend.onpointerup(finger(8))
  assert.equal(input.flight.climb,-1)
  jump.onpointerdown(finger(8))
  assert.equal(input.flight.climb,0)
  descend.onlostpointercapture(finger(7))
  assert.equal(input.flight.climb,1)
  jump.onpointercancel(finger(8))
  assert.equal(input.flight.climb,0)
  descend.onpointerdown(finger(9))
  keys.blur()
  assert.equal(input.flight.climb,0)
  descend.onpointerdown(finger(10))
  input.activate(true)
  assert.equal(input.flight.climb,0)
  input.poll({step:(_,s)=>assert.ok(!s.jump&&!s.jumpTap)},1/60)
  input.activate(false)
  descend.onpointerdown(finger(11))
  assert.equal(input.flight.climb,0)
})
test('Pages contains V2 navigation, both original light maps, and the launch screen',async()=>{
  assert.match(html,/id="go"/)
  const classic=readFileSync(join(root,'ui/index.html'),'utf8')
  const cover=source=>source.slice(source.indexOf('<main id="start"'),source.indexOf('<nav id="hud"'))
     .replace(/(?:src="[^"]+"|@@PENDANT@@|<svg[\s\S]*?<\/svg>)/g,'').replace(/\s+/g,' ')
  assert.equal(cover(html),cover(classic))
  assert.doesNotMatch(html,/<div hidden inert><div class="hud">/)
  for(const id of ['minimap','north','qualityPanel','drs','fpsToggle','weather','stick','jump','descend','dash','progressText','travelTo'])
     assert.ok(html.includes('id="'+id+'"'),id)
  assert.equal((html.match(/data-preset=/g)||[]).length,4)
  assert.doesNotMatch(withoutSourceLinks,/(?:href|src)="https?:/)
  assert.match(html,/<kbd>H<\/kbd>/)
  assert.match(html,/<kbd>P<\/kbd>/)
  assert.match(html,/<kbd>空格<\/kbd>/)
  assert.doesNotMatch(html,/00_外观图录\.html/)
  assert.match(load('_headers').toString(),/worker-src 'self';/)
  assert.equal(manifest.clearance,undefined)
  const {predictLight}=await import('../v2/云纹.js')
  for(let id of ['A','B']){
    const entry=manifest['ao'+id]
    assert.equal(entry.predicted,true)
    assert.deepEqual(predictLight(gunzipSync(load(entry.url))),readFileSync(join(root,'v2/旅人/'+id+'.ao')))
  }
})

test('Quality selection, persistence and sustained DRS hysteresis',()=>{
  const source=buildSync({entryPoints:[join(root,'v2/画质.js')],bundle:true,write:false,format:'cjs'}).outputFiles[0].text
  const env={module:{exports:{}},navigator:{hardwareConcurrency:8,deviceMemory:8}}
  runInNewContext(source,env)
  const {PRESETS,detectQuality,loadQuality,saveQuality,createDRS}=env.module.exports
  const gpu=name=>({getExtension:()=>({}),getParameter:()=>name})
  assert.equal(loadQuality().preset,'medium')
  assert.equal(saveQuality('low'),false)
  assert.equal(detectQuality(gpu('ANGLE SwiftShader')),'low')
  assert.equal(detectQuality(gpu('Intel Iris Xe')),'medium')
  assert.equal(detectQuality(gpu('NVIDIA GeForce RTX 3080')),'high')
  env.navigator.deviceMemory=4
  assert.equal(detectQuality(gpu('NVIDIA RTX')),'low')
  const storage=new Map()
  env.localStorage={getItem:key=>storage.get(key),setItem:(key,q)=>storage.set(key,q)}
  for(const preset of ['low','medium','high','ultra']){
     assert.ok(saveQuality(preset))
     const q=loadQuality()
     assert.equal(q.preset,preset)
     assert.equal(q.drs,PRESETS[preset].defaultDrs)
  }
  saveQuality({preset:'medium',drs:false})
  assert.equal(loadQuality().drs,false)
  storage.set('laputa_v2_quality_v1','invalid')
  assert.equal(loadQuality().preset,'low')
  const drs=createDRS()
  for(let i=0;i<59;i++)drs.update(25)
  assert.equal(drs.scale,1)
  assert.equal(drs.update(25),.94)
  assert.equal(drs.fps,40)
  for(let i=0;i<600;i++)drs.update(25)
  assert.equal(drs.scale,.7)
  for(let i=0;i<300;i++)drs.update(10)
  assert.equal(drs.scale,.7)
  for(let i=0;i<3000;i++)drs.update(10)
  assert.equal(drs.scale,1)
  drs.update(25,false)
  assert.equal(drs.scale,1)
})

test('The apron pose, contact shadows and return agree at 30, 60 and 120 Hz',()=>{
  const snaps=[]
  for(const hz of [30,60,120]){
    const nav=navigation(airspace(new T.Group())),shadow=new T.Vector4(),dt=1/hz
    const f=nav.plane,{x,y,z,yaw}=compass
    nav.take(false,true)
    assert.ok(f.homebound&&!f.parked&&occupiesPad(f))
    assert.deepEqual(f.at.toArray(),[x,y,z])
    assert.deepEqual(f.fold,rest.fold)
    const atRest=new T.Vector4()
    padShadow(atRest,true)
    padShadow(shadow,false,f)
    assert.ok(shadow.sub(atRest).length()<1e-6)
    for(let j=0;j<hz*1.5;j++)nav.advance(dt)
    padShadow(shadow,false,f)
    assert.ok(shadow.w>.155&&!occupiesPad(f))
    snaps.push(f.at.clone())
    nav.releaseToCruise()
    for(let j=0;j<hz*3&&!f.parked;j++)nav.cruiseOnly(dt)
    assert.ok(f.parked&&occupiesPad(f))
    assert.ok(f.at.distanceTo(new T.Vector3(x,y,z))<1e-6)
    padShadow(shadow,false,f)
    assert.ok(shadow.sub(new T.Vector4(x,z,yaw,0)).length()<1e-6)
    assert.ok(Math.cos(f.phase-rest.phase)>.99999)
    f.fold.forEach((k,i)=>assert.ok(Math.abs(k-rest.fold[i])<.00001))
  }
  for(const p of snaps)assert.ok(p.distanceTo(snaps[0])<.0001)
})
test('A steering press eases out of the takeoff arc without delaying the rudder',()=>{
  const air=airspace(new T.Group())
  for(const rate of [30,60,120])for(const [delay,board,boy] of [[.9,false,false],[.4,true,true],[2.43,true,false],[2.73,true,true]]){
    const nav=navigation(air)
    nav.take(false,board,null,board?{boy}:null)
    let a=nav.status().viewA,b=nav.status().viewB,x=0,y=0
    for(let i=0;i<rate*4;i++){
       if(i===Math.floor(delay*rate))nav.key({code:'KeyW'})
       if(i===Math.floor((delay+.17)*rate))nav.reset()
       nav.advance(1/rate)
       const {viewA,viewB}=nav.status(),vx=(viewA-a)*rate,vy=(viewB-b)*rate
       assert.ok(Math.hypot(vx-x,vy-y)*rate<13,'Camera velocity jumped during handoff')
       a=viewA;b=viewB;x=vx;y=vy
    }
    const result=nav.status()
    assert.ok(Math.abs(a-result.yaw)<.001)
    const touch=navigation(air)
    touch.take()
    touch.advance(1/rate,{z:1})
    assert.equal(touch.status().looking,false,'Touch control should start the same recovery')
    const yaw=touch.status().yaw
    touch.turn(60,0)
    assert.ok(touch.status().yaw<yaw-.13,'Manual turn was delayed')
  }
})

test('Collecting a shard sends one ripple and lights each chest without taking off',async()=>{
  const {journal}=await import('../v2/旅人/见闻.js')
  for(const boy of [false,true]){
     const book=journal(null),actor=rig(boy)
     const y=32.042,nav={...ground,land:()=>y,probe:()=>y}
     const w=walker(nav,actor,new T.Vector3(20.2,y,-13.828),Math.PI)
     assert.equal(book.touch(w,.11),undefined)
     assert.equal(book.touch(w,.22,true).id,'star')
     assert.equal(book.touch(w,.22,true),undefined)
     assert.equal(w.waterEvents.length,1)
     const hit=w.waterEvents.shift()
     assert.ok(hit.y>y&&hit.y<y+.08&&hit.x===20.2&&hit.z===-14)
     const lamp=actor.uniforms.rising.value
     let peak=0
     for(let i=0;i<240;i++){
        w.step({amount:0,heading:Math.PI},1/120)
        w.pose()
        peak=Math.max(peak,lamp.w)
        assert.ok(!w.leap&&w.at.y===y&&w.stone===0)
     }
     assert.ok(peak>.54&&peak<.77&&lamp.w===0)
     assert.deepEqual([...book.lit],['star'])
  }
})

test('The launch camera inherits the approach and yields to manual steering',()=>{
  const air=airspace(new T.Group()),camera=new T.PerspectiveCamera()
  const {x,y,z,yaw}=compass
  for(const offset of [0,-1.4,1.4,Math.PI,-2.5,2.7]){
    const nav=navigation(air),angle=yaw+Math.PI+offset
    camera.position.set(x+.66*Math.sin(angle),y+.132,z+.66*Math.cos(angle))
    nav.take(false,true,camera)
    let az=nav.status().viewA
    assert.ok(Math.cos(az-angle)>.999999)
    for(let i=0;i<147;i++){
       if(i===22&&offset<0)nav.key({code:'KeyW'})
       nav.advance(1/60)
       const {viewA,bearing}=nav.status()
       assert.ok(Math.abs(viewA-az)<2.76/60,'Sudden swing on takeoff')
       assert.ok(Math.cos(bearing-yaw-Math.PI)>.99999,'View steered the nose')
       az=viewA
    }
    assert.ok(Math.abs(az-nav.status().yaw)<.724)
  }
})
test('Taking the yoke during a return keeps the airborne plane and its way home',()=>{
  const air=airspace(new T.Group())
  for(const delay of [0,6,20,33,41,55,98]){
    const nav=navigation(air),dt=1/60
    nav.take(false,true)
    for(let j=0;j<100;j++)nav.advance(dt)
    nav.releaseToCruise()
    for(let j=0;j<delay;j++)nav.cruiseOnly(dt)
    const pos=nav.plane.at.clone(),rotation=nav.plane.rotation.clone()
    nav.take(false,true)
    assert.ok(nav.plane.at.distanceTo(pos)<1e-6)
    assert.ok(nav.plane.rotation.angleTo(rotation)<1e-6)
    assert.ok(!nav.status().retracing&&!nav.plane.parked)
    for(let j=0;j<112;j++)nav.advance(dt)
    assert.ok(nav.plane.at.y-compass.y>.107)
    nav.releaseToCruise()
    for(let j=0;j<180;j++)nav.cruiseOnly(dt)
    assert.ok(nav.plane.parked)
  }
})
test('Air exit preserves nose direction, component ratios and both ankles',()=>{
  const nav=navigation(airspace(new T.Group()))
  nav.take(true)
  const status=nav.status()
  assert.equal(status.vel.length,3)
  assert.ok(Math.abs(Math.hypot(...status.vel)-status.speed)<1e-8)
  for(const boy of [true,false]){
    const w=walker({...ground,probe:()=>-Infinity,land:()=>-Infinity},rig(boy),new T.Vector3(12,40,8),status.bearing+Math.PI)
    startGlide(w,{vx:.3,vy:.1,vz:-.4})
    const j=w.leap
    assert.deepEqual([j.speedX,j.velocity,j.speedZ,j.launch],[3,.4,-4,40.5])
    assert.deepEqual([j.stage,j.sailing,j.open,j.glide,w.stone],['air',true,.42,.85,1])
    assert.ok(j.base.equals(w.at)&&j.source.length===2&&j.ankles.every(a=>Object.values(a).every(Number.isFinite)))
    assert.ok(w.actor.nodes.every(n=>n.matrixWorld.elements.every(Number.isFinite)))
  }
})
test('Ankle-deep steps trigger in 4 cm of water and keep the last 16 ripples',()=>{
  const y=32.071,nav={...ground,land:()=>y,probe:()=>y}
  const w=walker(nav,rig(false),new T.Vector3(20.2,y,-14),0)
  assert.ok(w.inWater>.08&&w.inWater<.15)
  for(let i=0;i<120&&!w.touch;i++)w.step({amount:1,heading:0},1/120)
  assert.equal(w.impact.kind,'water')
  const q=w.waterEvents
  for(let i=0;i<20;i++)q.push({x:i,z:0},32.075,.2,0)
  assert.equal(q.length,16)
  for(let i=4;i<20;i++)assert.equal(q.shift().x,i)
  assert.equal(q.length,0)
})
test('Glide light follows the jewel through a turn, a dive, touchdown and teleport',()=>{
  const scene=new T.Scene(),shine=skyStone(scene),jewel=new T.Vector3(3,4,2)
  const trail=scene.getObjectByName('飞行石流光'),ring=scene.getObjectByName('滑翔落点')
  const g=trail.geometry,attr=g.attributes,pt=i=>new T.Vector3().fromBufferAttribute(attr.position,i)
  const w={at:jewel,clock:0,heading:0,leap:{stage:'air',sailing:true},
    actor:{uniforms:{rising:{value:{w:1}}}},nav:{probe:()=>2}}
  const frame=(x,y,z,bank=0,boost=false)=>{
     w.clock+=1/60
     jewel.x+=x/600;jewel.y+=y/600;jewel.z+=z/600
     shine(w,jewel,1/60,x,y,z,bank,boost)
     for(const a of Object.values(attr))assert.ok(a.array.every(Number.isFinite))
     assert.ok(Math.abs(pt(0).y-jewel.y+.032)<1e-5&&Math.abs(pt(56).y-jewel.y+.032)<1e-5)
     assert.ok(Math.abs(pt(0).distanceTo(pt(56))-.056)<1e-5,'Wake starts on opposite sides of the waist')
     assert.ok(pt(112).distanceTo(jewel)<1e-5,'Only the star sits on the pendant')
     for(let i=0;i<112;i+=2)assert.ok(pt(i).y<jewel.y+.006&&pt(i).y>=jewel.y-.1)
  }
  shine.setQuality(.35)
  assert.equal(g.drawRange.count,6*(54+4+13))
  frame(0,-2,0)
  assert.equal(trail.material.uniforms.pulse.value,0)
  for(let i=1;i<30;i++)frame(0,-2,0)
  assert.equal(trail.material.uniforms.pulse.value,1)
  assert.ok(ring.visible&&Math.abs(ring.position.y-2.004)<1e-8)
  assert.ok(pt(24).y<jewel.y-.07&&pt(48).y>pt(24).y&&pt(24).distanceTo(pt(80))>.16)
  for(let i=112;i<128;i++)assert.ok(pt(i).distanceTo(jewel)<1e-5,'All light layers follow the actual gem')
  assert.ok(attr.style.getY(22)<.02&&attr.style.getY(112)>.4,'Hover must read from the pendant')
  assert.ok(trail.material.depthTest&&!trail.material.depthWrite,'Stone must respect the torso silhouette')
  const hover=pt(24).sub(jewel)
  for(let i=0;i<20;i++)frame(0,-2,0)
  assert.ok(hover.distanceTo(pt(24).sub(jewel))>.05,'Hover should circulate under the waist')
  shine.setQuality(1)
  for(let i=0;i<30;i++)frame(0,-2,6)
  assert.ok(pt(48).z<jewel.z-.2)
  for(let i=0;i<14;i++)frame(6,-2,0,.8)
  const tail=pt(50).sub(jewel),middle=pt(22).sub(jewel)
  assert.ok(Math.abs(tail.x*middle.z-tail.z*middle.x)>.01,'Turn should retain the earlier heading')
  assert.ok(attr.style.getX(22)>attr.style.getX(78)&&attr.style.getY(22)>attr.style.getY(78))
  assert.ok(pt(22).y<pt(78).y,'Outside wing banks down')
  for(let i=0;i<30;i++)frame(8,-8,0,0,true)
  assert.ok(pt(48).x<jewel.x-.39&&pt(48).y<jewel.y-.032)
  for(let i=0;i<112;i+=2)assert.ok(pt(i).y>=jewel.y-.06001,'Dive stays in the waist band')
  const stamp=Array.from(attr.position.array)
  shine(w,jewel,1/60,8,-8,0,0,true)
  assert.deepEqual(Array.from(attr.position.array),stamp,'Rerendering a frame must not advance particles')
  w.boy=true
  w.actor={uniforms:{rising:{value:{w:1}}}}
  const loose=scene.getObjectByName('浮空飞行石')
  assert(!loose.visible)
  frame(0,-1,0)
  assert.ok(loose.visible&&loose.position.equals(jewel),'Pilot gem must move with its source')
  const gain=ring.material.uniforms.gain.value
  w.leap={stage:'land'}
  w.actor.uniforms.rising.value.w=.5
  shine(w,jewel,0)
  assert.ok(ring.visible&&Math.abs(ring.material.uniforms.gain.value-.5*gain)<1e-7,
    'The light reflected off the floor must fade with the pendant on touchdown')
  w.actor.uniforms.rising.value.w=1
  jewel.x+=10;w.nav.probe=()=>-Infinity
  frame(0,-1,0)
  assert.ok(!ring.visible)
  for(let i=0;i<attr.position.count;i++)assert.ok(pt(i).distanceTo(jewel)<.2)
  w.actor.uniforms.rising.value.w=0;w.leap=null
  shine(w,jewel,1/60)
  assert.ok(!trail.visible&&!ring.visible&&!loose.visible)
  assert.doesNotThrow(()=>shine(null))
})

test('Exploration only records nearby discoveries and tolerates unavailable storage',async()=>{
  const {journal,landmarks,crystals}=await import('../v2/旅人/见闻.js')
  assert.equal(landmarks.length,20)
  assert.equal(landmarks.filter(p=>p.fastTravel).length,8)
  assert.equal(crystals.length,10)
  const saved=new Map()
  const store={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
  const hangar=landmarks.find(p=>p.id==='hangar')
  const approach={...compass,x:compass.x+hangar.radius+.001}
  const visit=journal(null)
  assert.equal(visit.discover(approach),undefined)
  approach.x-=.002
  assert.equal(visit.discover(approach),hangar)
  const silent=journal(store)
  for(const p of crystals)assert.equal(silent.resonate(p,.22,true),p)
  assert.equal(silent.claimMilestone(),undefined)
  assert.equal(journal(store).claimMilestone(),undefined)
  assert.equal(journal(store).lit.size,crystals.length)
  saved.clear()
  const book=journal(store)
  assert.equal(book.discover({...landmarks[0],y:60}),undefined)
  for(const p of landmarks)assert.equal(book.discover(p),p)
  assert.equal(book.discover(landmarks[0]),undefined)
  for(const p of crystals){
    const hand={...p,x:p.x+.18}
    assert.equal(book.resonate(hand,.11),undefined)
    assert.equal(book.resonate(hand),p)
    assert.equal(book.resonate(p),undefined)
  }
  assert.equal(book.claimMilestone().milestone,'views')
  const again=journal(store)
  assert.equal(again.claimMilestone().milestone,'stones')
  assert.equal(again.claimMilestone(),undefined)
  assert.equal(journal(store).claimMilestone(),undefined)
  assert.equal(journal(store).seen.size,20)
  assert.equal(journal(store).lit.size,10)
  saved.set('laputa_v2_journal_v1',JSON.stringify({seen:['meadow'],lit:crystals.map(p=>p.id)}))
  const legacy=journal(store)
  assert.ok(legacy.seen.has('meadow')&&!legacy.milestones.size)
  assert.equal(legacy.claimMilestone().milestone,'stones')
  assert.equal(journal(store).claimMilestone(),undefined)
  saved.set('laputa_v2_journal_v1','{')
  assert.equal(journal(store).seen.size,0)
  const blocked=journal({getItem(){throw Error()},setItem(){throw Error()}})
  assert.equal(blocked.discover(landmarks[0]),landmarks[0])
  assert.equal(blocked.resonate(crystals[0]),crystals[0])
})

test('Readers of either handedness keep the paper between their fingertips as they raise it',async()=>{
  const {Vector3}=await import('three')
  const {buildPort}=await import('../v2/尺度.js')
  const {greet}=await import('../v2/港客.js')
  const {body,rows}=buildPort(true)
  const {attributes:{position},index}=body.children.find(o=>o.userData.source==='figures').geometry
  const at=i=>new Vector3().fromArray(position.array,i)
  const readers=rows.filter(e=>e.style===10)
  assert.deepEqual(new Set(readers.map(e=>e.handed)),new Set([-1,1]))
  const probes=readers.map(e=>{
    const first=e.hands[e.handed>0?1:0],end=e.bound[e.handed>0?4:2],paper=e.bound[6]
    const project=()=>{
      const origin=at(paper),u=at(paper+3).sub(origin),v=at(paper+9).sub(origin)
      const w=u.length(),h=v.length(),n=new Vector3().crossVectors(u.normalize(),v.normalize())
      const points=Array.from({length:(end-first)/3},(_,i)=>{
        const p=at(first+3*i).sub(origin)
        return new Vector3(p.dot(u),p.dot(v),p.dot(n))
      })
      return {w,h,points}
    }
    const {w,h,points}=project()
    const within=p=>p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h
    // Contact on both faces, with no triangle edge cutting through the paper.
    for(const side of [-1,1])
      assert.ok(points.some(p=>within(p)&&side*p.z>0&&side*p.z<.00036))
    for(let i=e.from;i<e.to;i+=3){
      const j=index.getX(i)-first/3
      if(j<0||j>=points.length)continue
      const vertex=k=>points[index.getX(i+k)-first/3]
      for(let k=0;k<3;k++){
        const a=vertex(k),b=vertex((k+1)%3)
        if(a.z*b.z<0)assert.ok(!within(a.clone().lerp(b,a.z/(a.z-b.z))),'finger through ticket')
      }
    }
    return ()=>{
      const live=project().points
      assert.ok(points.every((p,i)=>p.distanceTo(live[i])<.000025),'paper slipped out of the grip')
    }
  })
  const port=greet(body,rows)
  for(const t of [.12,1.73,3.9,6.4]){
    port.tide(t,null,null,null,0)
    for(const check of probes)check()
  }
})

test('The arrivals leave room for two walkers and an obscured passenger takes their shadow with them',async()=>{
  const {Vector3}=await import('three')
  const {buildPort}=await import('../v2/尺度.js')
  const {greet}=await import('../v2/港客.js')
  const {body,rows}=buildPort(true)
  const port=greet(body,rows)
  const planted=rows.filter(p=>!p.path)
  for(const p of planted)
    assert.ok(Math.abs(p.x-6.53*Math.round(p.x/6.53))>=.285,'blocked arrival')
  const {data,width}=port.footholds.image
  for(const p of planted.filter(p=>Math.abs(p.x)<1).slice(0,3)){
    // Test full occlusion on the sightline, outside the yielding range.
    const mate=new Vector3(p.x,1.262,p.z+.369),lead=mate.clone()
    lead.x+=.377
    const eye=new Vector3(p.x,1.398,p.z-.268)
    const u=Math.floor(128*(p.x+8)),v=Math.floor(128*(p.z+35.42))
    const at=()=>data[u+width*v]
    port.tide(2.5,lead,eye,null,0)
    const before=at()
    assert.ok(before>60)
    port.tide(2.5,lead,eye,null,0,mate)
    assert.equal(p.veil,1)
    assert.equal(at(),0)
    port.tide(2.5,mate,eye,null,0,lead)
    assert.equal(at(),0,'visibility changed on switching control')
    port.tide(2.5,null,null,null,0)
    assert.equal(at(),before)
  }
  // Cross a stationary passenger broadside. Changing sides must not warp
  // either the legs or their contact shadow by a body width in one frame.
  const person=planted.find(p=>Math.abs(p.x)<1&&p.bound[0]<p.bound[1])
  const {x,z,yaw,bound:[a,,c]}=person
  const mesh=port.children.find(o=>o.userData.source==='figures')
  const xyz=mesh.geometry.attributes.position.array
  // Foreground outlines draw a contiguous prefix of the very same stream.
  // UV paint must survive dithering a person completely out of the way.
  const line=mesh.children.find(o=>o.name==='北港 · 衣缘')
  const {index,attributes}=mesh.geometry
  assert.equal(line.geometry.index,index)
  for(const [k,v] of Object.entries(attributes))assert.equal(line.geometry.attributes[k],v)
  const paint=attributes.uv.array
  for(let j=0;j<paint.length;j+=2)if(!(paint[j]>.011&&paint[j]<.989))assert.fail('paint overflows coverage at '+j)
  for(const p of rows){
    const [a,b,c,d,f,g,h]=p.bound
    assert.ok(b<p.hands[0]&&p.hands[0]<c&&d<p.hands[1]&&p.hands[1]<f)
    for(const j of p.hands)assert.equal(Math.floor(paint[j/3*2+1]),2)
    assert.equal(Math.floor(paint[g/3*2+1]),1)
    assert.ok(g<h&&paint[a/3*2+1]<1)
  }
  const seed=paint[a/3*2]
  const partner=new Vector3(x,1.262,z+.369),observer=new Vector3(x,1.398,z-.268)
  const leader=partner.clone();leader.x+=.377
  port.tide(2,leader,observer,null,0)
  assert.ok(line.visible&&line.geometry.drawRange.count>0&&line.geometry.drawRange.count<index.count)
  const count=()=>rows.reduce((n,p)=>n+(p.drawEdges&&p.inView?p.to-p.from:0),0)
  assert.equal(count(),line.geometry.drawRange.count)
  port.tide(2,leader,observer,null,0,partner)
  assert.equal(person.drawEdges,false)
  assert.equal(count(),line.geometry.drawRange.count)
  assert.ok(Math.abs(paint[a/3*2]-512-seed)<4e-5)
  port.tide(2,null,new Vector3(3,33,0),null,0)
  assert.equal(paint[a/3*2],seed)
  assert.ok(!line.visible&&line.geometry.drawRange.count===0)
  const slice={intersectsSphere:({center:q})=>Math.hypot(q.x-x,q.z-z)<.001}
  // An oblique bystander can face the companion even though the path
  // misses by 1.45 m. Turning the body mustn't invent a crossing.
  const forward=yaw+.529
  for(let n=0;n<=90;n++){
    const along=(n-45)*.0104
    const guest=new Vector3(x+.145*Math.cos(forward)+along*Math.sin(forward),1.262,
      z-.145*Math.sin(forward)+along*Math.cos(forward))
    port.tide(n/60,guest,null,slice,0)
    assert.equal(person.shift,0,'scissor step on a clear path')
  }
  // Once a shoulder clears the closer end of the sight cone, the face
  // should be solid. An unobstructed, very close hand is not a cutout.
  const viewer=new Vector3(x+.037,1.369,z+.133)
  const walker=new Vector3(x+.037,1.262,z-.335)
  port.tide(2,walker,viewer,slice,0)
  assert.equal(person.veil||0,0,'unneeded screen-door pattern')
  let prev,peak=0,excursion=0,first,lift=0,otherLift=0
  for(let n=0;n<=116;n++){
    const pos=Math.min(.414,n*.008-.414)
    const hero=new Vector3(x+pos*Math.cos(yaw),1.262,z-pos*Math.sin(yaw))
    port.tide(3+n/60,hero,null,slice,0)
    const foot=[xyz[a],xyz[a+2]]
    if(prev)peak=Math.max(peak,Math.hypot(foot[0]-prev[0],foot[1]-prev[1]))
    first??=foot
    lift=Math.max(lift,xyz[a+1]-person.y)
    otherLift=Math.max(otherLift,xyz[c+1]-person.y)
    excursion=Math.max(excursion,Math.hypot(foot[0]-first[0],foot[1]-first[1]))
    prev=foot
  }
  assert.ok(excursion>.067,'visitor did not step aside '+excursion)
  assert.ok(Math.min(lift,otherLift)>.005,'stationary feet '+[lift,otherLift])
  assert.ok(peak<.014,'foot jumped in a frame '+peak)
  assert.ok(Math.hypot(prev[0]-first[0],prev[1]-first[1])<.002)
})

test('The arriving pair can run between the queues without clipping or a flash of disappearing passengers',async()=>{
  const {Vector3}=await import('three')
  const {buildPort}=await import('../v2/尺度.js')
  const {greet}=await import('../v2/港客.js')
  const {body,rows}=buildPort(true),port=greet(body,rows)
  const xyz=port.children.find(o=>o.userData.source==='figures').geometry.attributes.position.array
  const eye=new Vector3(),mate=new Vector3(),hero=new Vector3()
  const slice={intersectsSphere:({center:q})=>Math.abs(q.x-hero.x)<.71&&Math.abs(q.z-hero.z)<.91}
  const short=(x,z,v)=>Math.hypot(x-v.x,z-v.z)
  for(const lane of [0,6.53,-6.53]){
    const seen=new Map()
    port.tide(0,null,null,slice)
    for(let n=0;n<=172;n++){
      // At 6.46 m/s the leader steps into the first cross-current after
      // the initial acceleration. The follower runs 1.7 m behind.
      const s=n/60,d=.646*(s-.2*(1-Math.exp(-5*s)))
      hero.set(lane,1.262,-32.43+d)
      mate.set(lane+.145,1.262,-32.43+Math.max(-.026,d-.173))
      eye.set(lane,1.344,hero.z-.521)
      port.tide(s+3.75,hero,eye,slice,null,mate)
      for(const p of rows){
        if(!p.inView)continue
        const before=seen.get(p)
        if(before)assert.ok(Math.abs((p.veil||0)-before.opacity)<.101,'single-frame cutout')
        seen.set(p,{opacity:p.veil||0})
        const a=p.bound[4],b=p.bound[5]
        let x=0,z=0,count=0
        for(let k=a;k<b;k+=12){
          if(xyz[k+1]<1.344||xyz[k+1]>1.412)continue
          x+=xyz[k];z+=xyz[k+2];count++
        }
        assert.ok(count>0)
        const gap=Math.min(short(x/count,z/count,hero),short(x/count,z/count,mate))
        assert.ok(gap>.071,'overlap at '+[lane,n,gap])
        if(lane===0)assert.ok(!p.veil,'unneeded cutout in the main aisle')
      }
    }
    assert.ok(seen.size>10)
  }
})

test('North port lifts the ship, docks three walkable bridges and only then releases the queues',async()=>{
  const T=await import('three')
  const {buildPort}=await import('../v2/尺度.js')
  const {greet}=await import('../v2/港客.js')
  const {pack,recover,forDisplay}=await import('../v2/装箱.js')
  const {arrival}=await import('../v2/北港.js')
  const {survey}=await import('../v2/旅人/踏勘.js')
  const {airspace}=await import('../v2/航行/空域.js')
  const {body,rows:crew}=buildPort(true)
  forDisplay({children:body.children.filter(o=>o.userData.source!=='figures')})
  const [packet,transfer]=pack(body)
  const {copy,rows}=structuredClone({copy:packet,rows:crew},{transfer})
  const port=greet(recover(copy),rows),sea=arrival(port)
  const crowd=port.children.find(o=>o.userData.source==='figures')
  const dock=survey(new T.Group(),true),air=airspace(new T.Group())
  dock.setShip(port)
  air.layers(port)
  const visitor=new T.Vector3(0,1.262,-32.6)
  const {travelled,passage}=await import('../v2/登岸.js')
  const rotors=port.children.filter(m=>m.userData.rotor)
  const links=port.children.filter(m=>m.userData.source==='gangways')
  assert.equal(rows.length,216)
  assert.equal(rows.filter(e=>e.path).length,112)
  assert.equal(new Set(rotors.map(m=>m.userData.rotor.centre.join(','))).size,6)
  assert.ok(links.length>0)
  sea.advance(40,new T.Vector3(0,35,-21))
  sea.advance(40,new T.Vector3(0,1,-180))
  assert.ok(!sea.started&&sea.elapsed===0)
  sea.advance(5,visitor)
  assert.ok(sea.dy> -16&&sea.dy<0&&rotors.every(m=>m.quaternion.w!==1))
  assert.ok(links.every(m=>!m.visible))
  for(const x of [-6.53,0,6.53]){
    assert.equal(dock.probe(x,-34.11,1.26),-Infinity)
    assert.ok(air.at(x,1.252,-34.11)>.16)
  }
  port.tide(5,visitor,null,null,sea.traffic)
  for(const e of rows){
    if(!e.inView)continue
    const pos=e.path?passage(e.path,travelled(e.path,0),{}):e
    assert.ok(pos.z> -33.109,'No passenger may stand on an absent bridge')
  }
  const visible=crowd.geometry.drawRange.count
  assert.ok(visible>0&&visible<crowd.geometry.index.count)
  const plane=new T.Vector3(0,sea.dy,-38.4)
  sea.advance(1,visitor,null,plane)
  assert.equal(sea.elapsed,5,'Give aircraft crossing the lift priority')
  sea.advance(7.5,visitor)
  assert.ok(sea.dy===0&&sea.dz<0&&links.every(m=>m.visible&&m.position.z===sea.dz))
  assert.ok(rotors.every(m=>m.quaternion.w===1&&m.position.length()<1e-6))
  assert.equal(sea.traffic,0)
  sea.advance(2.5,visitor)
  const bounds=crowd.geometry.boundingBox
  assert.equal(sea.conceals(new T.Vector3(-5.52,-15.66,-69.1),bounds),true)
  assert.equal(sea.conceals(new T.Vector3(35,-1,-52),bounds),false)
  assert.equal(sea.conceals(visitor,bounds),false)
  for(const x of [-6.53,0,6.53]){
    assert.ok(Math.abs(dock.probe(x,-34.11,1.26)-1.252)<.001)
    assert.ok(dock.surface().startsWith('gangways'))
    assert.ok(air.at(x,1.252,-34.11)<.02)
  }
  for(let i=1;i<=60;i++){
    sea.advance(1/60,visitor)
    assert.ok(Math.abs(sea.traffic-.5*(i/60)**2)<1e-10)
  }
  sea.advance(122,visitor)
  // The quay box can cross the lens while every actual person is out
  // of frame. Marking an empty update range dirty uploads a full buffer.
  const {index,attributes:{position,normal,uv}}=crowd.geometry
  const uploads=()=>[position,normal,index,uv,port.footholds].map(a=>a.version)
  const before=uploads()
  for(let i=0;i<2;i++){
    port.tide(sea.elapsed+i/60,visitor,null,{intersectsSphere:()=>false},sea.traffic)
    assert.equal(crowd.geometry.drawRange.count,0)
    assert.deepEqual(uploads(),before,'hidden crowds queued a full upload')
  }
  port.tide(sea.elapsed+.1,visitor,null,null,sea.traffic)
  assert.ok(uploads().every((n,i)=>i===3||n>before[i]),'on re-entry the crowd must refresh')
  assert.equal(crowd.geometry.drawRange.count,crowd.geometry.index.count)
  assert.ok(rows.every(e=>e.inView))
  dock.setShip(null)
  assert.equal(dock.probe(0,-34.11,1.26),-Infinity)
  const calm=arrival(port,true)
  assert.ok(calm.started&&!calm.watching&&calm.dy===0&&calm.dz===0&&calm.traffic>100)
})

test('Survey compression preserves unsigned triangle IDs after the worker transfers live buffers',async()=>{
  const {compressGrid,expandGrid,loadSurvey}=await import('../v2/地形缓存.js')
  for(const ids of [[],[0,0,1,3,3,7,8],[0x80000000,32,0xffffffff,0x80000002,0,0,9]]){
    const a=new Uint32Array(ids),pending=compressGrid(a)
    structuredClone(a,{transfer:[a.buffer]})
    assert.deepEqual([...await expandGrid(await pending)],ids)
  }
  // The live view can start after a prefix and end in a partial chunk.
  // Include unsigned wraps at both boundaries, then detach immediately.
  const n=512*1024/4,store=new Uint32Array(2*n+17)
  store.fill(0xabcdef00)
  const view=store.subarray(4,2*n+9)
  for(let i=0;i<view.length;i++)view[i]=(i*1337)^(i%5?0x80000000:0)
  view.set([0xffffffff,0,0,1],n-1)
  view.set([1,0xffffffff,0x80000000,7],2*n-1)
  const expected=view.slice(),pending=compressGrid(view)
  structuredClone(store,{transfer:[store.buffer]})
  assert.deepEqual(await expandGrid(await pending),expected)
  await assert.rejects(expandGrid(new Uint8Array([1,2,3])))
  assert.equal(await loadSurvey('no-indexeddb'),undefined)
})

test('A missing or damaged static light layer can be regenerated without the walk cache',async()=>{
  const {compressLight,expandLight}=await import('../v2/地形缓存.js')
  assert.equal(compressLight({plan:new Uint8Array(7)}),undefined)
  assert.equal(await expandLight(),undefined)
  assert.equal(await expandLight(require('node:zlib').gzipSync(Buffer.alloc(32))),undefined)
  await assert.rejects(expandLight(new Uint8Array([1,2,3])))
})
