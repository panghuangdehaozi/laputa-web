'use strict'
const fs=require('node:fs')
const {basename}=require('node:path')
const {gzipSync,gunzipSync}=require('node:zlib')
const {buildSync,transformSync}=require('esbuild')
const {minify_sync}=require('terser')
const compactShaders=require('./shader-pack.cjs')
const {sourceImages}=require('../v2/构建.cjs')
const {screen,style}=require('../v2/面板.cjs')
const target=['chrome95','safari16.4','firefox113']
// All three entries and Three itself are built by a single esbuild call.
// Only shorten directly invoked math methods and Three's private fields.
// Leave DOM names, uniforms, scene records and worker payloads alone.
const mathMethods=[
  'addScaledVector','multiplyScalar','divideScalar','applyQuaternion',
  'fromBufferAttribute','applyMatrix4','applyMatrix3','setFromMatrixPosition',
  'setFromMatrixScale','subVectors','addVectors','multiplyVectors',
  'distanceTo','distanceToSquared','distanceToPoint','manhattanDistanceTo',
  'multiplyMatrices','crossVectors','lerpVectors','setFromUnitVectors',
  'setFromAxisAngle','setFromEuler','applyAxisAngle','applyNormalMatrix',
  'setFromRotationMatrix','intersectsSphere','transformDirection','setFromProjectionMatrix',
  'expandByPoint','setScalar','setFromMatrixColumn','setFromNormalAndCoplanarPoint',
  'projectOnVector','projectOnPlane','clampScalar','updateMatrixWorld',
  'updateWorldMatrix','updateProjectionMatrix','computeVertexNormals','computeBoundingSphere',
  'computeBoundingBox','getWorldPosition','getWorldDirection',
  // Leave methods called by the unbundled scene viewer public.
  'copy','fromArray','setXYZ','setIndex','lerp','multiply','sub','invert','premultiply',
  'lengthSq','dot','lookAt','makeEmpty','updateMatrix','decompose','getVertexPosition',
  'setDrawRange','isEmpty','getObjectByProperty','addUpdateRange','setFromBufferAttribute',
  'deleteAttribute','negate','slerp','setUsage','getIndex','getNormalMatrix','addGroup',
  'localToWorld','getCenter','intersectsBox','makeRotationFromEuler','setFromMatrix3Column',
  'makeRotationFromQuaternion','makeTranslation','clearUpdateRanges','setHex','getHex',
  'setComponents','_onChangeCallback'
]
// Restrict the extra names to the pinned renderer, not every leading
// underscore in project code. Exclude magic names and quoted lookups.
function rendererFields(){
  const src=fs.readFileSync(require.resolve('three'),'utf8')
  const quoted=new Set(Array.from(src.matchAll(/['"](_\w+)['"]/g),m=>m[1]))
  const names=new Set()
  for(const [,key] of src.matchAll(/\.(_{1,2}[a-z]\w{3,}[a-zA-Z0-9])\b/g)){
    if(!quoted.has(key)&&!mathMethods.includes(key))names.add(key)
  }
  return [...names]
}
const internal=rendererFields()
const mangleProps=new RegExp('^('+[...mathMethods,...internal].join('|')+')$')
// Bundle the entry and the two workers together. Store shared code (notably
// Three.js and the two fallback builders) exactly once. Hash the final bytes
// including rewritten import URLs so immutable caching is safe across deploys.
function scripts(emit,add){
  const build=buildSync({
    entryPoints:{world:'ui/launch.js',city:'v2/造城线程.js',tailor:'v2/旅人/裁衣线程.js'},
    inject:['ui/inputs.js'],define:{PAGES:'true',MODULE_WORKERS:'true'},
    bundle:true,format:'esm',splitting:true,outdir:'dist',write:false,metafile:true,
    platform:'browser',minify:true,mangleProps,target,charset:'utf8',sourcemap:false,legalComments:'none'
  })
  const files=new Map(build.outputFiles.map(f=>{
    const name=basename(f.path)
    const pack=name==='world.js'?s=>compactShaders.entry(s,b=>add('palette',b,'bin')):compactShaders.shared
    const city=Object.hasOwn(build.metafile.outputs['dist/'+name].inputs,'v2/模型.js')
    return [name,pack(compactShaders(f.text),city)]
  }))
  const urls=new Map(),active=new Set(),shared=new Set()
  function publish(file){
    if(urls.has(file))return urls.get(file)
    if(active.has(file))throw Error('Circular bundle import: '+file)
    active.add(file)
    let code=files.get(file)
    for(const dep of build.metafile.outputs['dist/'+file].imports){
      const name=basename(dep.path),from=JSON.stringify('./'+name)
      if(dep.external||!code.includes(from))throw Error('Unexpected import '+dep.path)
      const url=publish(name)
      shared.add(url)
      code=code.replaceAll(from,JSON.stringify(url))
    }
    // Optimise within each ES module after substituting the child hashes.
    // Keep property names intact across the worker and renderer boundary.
    if(code.length>10000){
       const packed=minify_sync(code,{module:true,ecma:2020,compress:{passes:2},format:{comments:false}}).code
       if(Buffer.byteLength(packed)<Buffer.byteLength(code))code=packed
    }
    const url=emit(code,'js')
    active.delete(file)
    urls.set(file,url)
    return url
  }
  const engine=publish('world.js'),city=publish('city.js'),tailor=publish('tailor.js')
  const preload=Array.from(shared,url=>'<link rel="modulepreload" href="'+url+'">').join('\n  ')
  const template=screen().replace('<script id="world"',preload+'\n  <script id="world" type="module" data-city="'+city+'" data-tailor="'+tailor+'"')
  return {template,engine}
}
module.exports=async function pages(emit){
  const media={}
  function add(id,content,ext){
    media[id]={url:emit(content,ext),bytes:content.length}
    return media[id].url
  }
  // Start the material palette first so it is ready at module evaluation.
  // Three balanced packs keep all original WebPs and the same request count.
  const code=scripts(emit,add)
  add('theme',fs.readFileSync('media/theme.mp3'),'mp3')
  const {volumes,predictVolume,predictLight}=await import('../v2/云纹.js')
  for(const k of Object.keys(volumes).sort((a,b)=>volumes[b][0]-volumes[a][0])){
    const raw=gunzipSync(fs.readFileSync('v2/素材/'+k+'.bin'))
    add(k,gzipSync(predictVolume(k,raw,true),{level:9}),'bin')
    media[k].predicted=true
  }
  for(const k of ['A','B']){
    const raw=fs.readFileSync('v2/旅人/'+k+'.ao')
    add('ao'+k,gzipSync(predictLight(raw,true),{level:9}),'bin')
    media['ao'+k].predicted=true
  }
  const images=await sourceImages()
  const packs=[
    ['camphor','spray','stone','meadow','aerial'],
    ['sprigs','trails','wash','rust'],
    ['varieties','scumble','tile','bark']
  ]
  for(const [i,names] of packs.entries()){
    const key='paint'+i
    add(key,Buffer.concat(names.map(id=>images[id])),'bin')
    media[key].parts=names.map(id=>[id,images[id].length])
    for(const id of names)delete images[id]
  }
  if(Object.keys(images).length)throw Error('Missing textures in Pages manifest: '+Object.keys(images))
  return {media,...code,css:style(transformSync)}
}
module.exports.mathMethods=mathMethods
module.exports.internal=internal
