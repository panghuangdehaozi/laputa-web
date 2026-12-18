'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const {readFileSync,readdirSync}=require('node:fs')
const {gunzipSync}=require('node:zlib')
const {createHash}=require('node:crypto')
const {join,resolve}=require('node:path')
const {buildSync}=require('esbuild')
const root=resolve(__dirname,'..')
const html=readFileSync(join(root,'dist/index.html'),'utf8')
const manifest=JSON.parse(html.match(/<script id="manifest" type="application\/json">(.+?)<\/script>/)[1])
const load=url=>readFileSync(join(root,'dist',url))

test('Pages artifact only references local, content-addressed assets',()=>{
  assert.doesNotMatch(html,/@@\w+@@|(?:src|href)="https?:|type="file"/)
  const files=readdirSync(join(root,'dist/assets'))
  assert.equal(files.length,Object.keys(manifest).length+3)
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
test('A continuous tandem flight can be taken over and released without teleporting',()=>{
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
  const air=airspace(gunzipSync(load(manifest.clearance.url)))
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
