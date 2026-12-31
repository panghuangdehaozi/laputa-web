'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const pack=require('./shader-pack.cjs')

test('City profiles stay private, exact and independently mutable in the synchronous builder',()=>{
 const path='['+'[-0,.108,-.27,0xff,4.6e-9,1e4],'.repeat(1700)+']'
 const points=Array.from({length:84},(_,i)=>'['+i+','+-i+']').join(',')
 const src='let i=3;const path=()=>{return'+path+'},first=path();first[0][1]=0;'+
    'const nested=[['+points+'],i++,,'+path+'];return [first[0],path()[0],nested[0][63],nested[1],2 in nested,i,typeof'+path+']'
 const packed=pack.shared(src,true)
 assert.ok(packed.length<src.length*.2)
 assert.doesNotMatch(packed,/\bawait\b|DecompressionStream|new Function|\beval\(/)
 assert.deepEqual(new Function(packed)(),new Function(src)())
 assert.equal(pack.shared(src),src)
 assert.equal(pack.shared('const __laputaPath=2;'+src,true),'const __laputaPath=2;'+src)
})

for(const n of [4,6,8])test('Repeated '+n+'-point profiles shrink without sharing the points of separate branches',()=>{
 const bend='['+Array.from({length:n},(_,k)=>'['+k+',.314,-.28]').join(',')+']'
 const [lo,hi]=({4:[50,80],6:[80,104],8:[104,160]})[n]
 assert.ok(bend.length>=lo&&bend.length<hi)
 const paths=Array.from({length:n===4?640:320},(_,k)=>bend.replace('['+(n-1)+',','['+k+','))
 const src='const bends=['+paths.map(p=>'{left:'+p+',right:'+p+'}').join(',')+
   '];bends[3].left[3][2]=10;return [bends[3].right[3],bends[3].left[3]]'
 const packed=pack.shared(src,true)
 assert.deepEqual(new Function(packed)(),[[3,.314,-.28],[3,.314,10]])
 assert.doesNotMatch(packed,/\[0,\.314,-\.28\]/)
})

test('City packing does not reinterpret computed keys, spread, holes, nonfinite numbers or live expressions',()=>{
 const flat='1,2,3,4,5,6,'.repeat(32)
 const path='['+flat.repeat(92)+']'
 const src='const a='+path+';let i=1;const b=['+flat+',...a,1e999,i++];'+
   'const obj={["x"+3]:7};return [b.length,b.at(-2),b.at(-1),i,192 in b,obj[('+flat+'"x"+3)],'+
   'a[('+flat+'2)],"'+path+'".length]'
 const packed=pack.shared(src,true)
 assert.ok(packed.length<src.length*.8)
 assert.deepEqual(new Function(packed)(),new Function(src)())
})

test('A shared shader archive installs synchronously in a worker, including Unicode and interpolations',()=>{
 const glsl=Array.from({length:2100},(_,i)=>'vec3 forest'+i+' = normalize(mist * viewRay);\n').join('')+'// 雨后\n'
 const code='const n=43;return [`'+glsl+'${n}`,'+JSON.stringify(glsl)+']'
 const small=pack.shared(code)
 assert.doesNotMatch(small,/\bawait\b|DecompressionStream|new Function|\beval\(/)
 assert.ok(Buffer.byteLength(small)<Buffer.byteLength(code)*.15)
 assert.deepEqual(new Function(small)(),[glsl+'43',glsl])
})

test('Only static GLSL goes in the browser table, substitutions stay live and exact',async()=>{
 const glsl='uniform vec2 flow;\n#include <opaque_fragment>\n'.repeat(40)
 const source='let n=0;const main='+JSON.stringify(glsl)+';return [main,`'+glsl+'${++n}'+glsl+'${++n}`,n]'
 const packed=pack.entry(source)
 const AsyncFunction=(async()=>{}).constructor
 assert.ok(packed.length<source.length*.3)
 assert.match(packed,/DecompressionStream/)
 assert.deepEqual(await new AsyncFunction(packed)(),new Function(source)())
 for(const small of ['const __laputaGL = 0;'+source,'const x="other";','const x='+JSON.stringify(glsl.slice(0,140))])assert.equal(pack.entry(small),small)
})

test('The Pages dictionary round trips static and interpolated shader fragments byte for byte',()=>{
 const code='float longDistance = dot(normalize(mountainNormal), vWorldPosition);\n'.repeat(55)
 const src=[
   'const fov = 4, literal = '+JSON.stringify(code+'uniform float x;'),
   'const unrelated = "look@here://~";',
   'return [literal, `uniform mat4 viewMatrix;\\n'+code+'${fov+2} .0;\\n'+code+'varying vec3 q;`,unrelated]'
 ].join('\n')
 const a=pack(src),b=pack.dictionary(a)
 assert.ok(b.length<a.length*.75)
 assert.deepEqual(new Function(b)(),new Function(a)())
 for(const text of ['/* blank */','const tiny="vec2 p;";','const __laputaGL = 3;']){
    assert.equal(pack.dictionary(text),text)
 }
})

test('Newline opcodes survive dictionary punctuation and preserve GLSL line starts',()=>{
 const loops=Array.from({length:480},(_,i)=>('float daylight_'+i+'=mix(0.,1.,uv.x);\n').repeat(4)).join('')
 const main='uniform vec2 uv;\nvoid main(){\n#include <normal_fragment_begin>\n'+loops+'}\n'
 const source='return '+JSON.stringify([main,main+"// keep the editor's apostrophe",main+'@~$`'])
 const packed=pack.dictionary(source)
 assert.deepEqual(new Function(packed)(),new Function(source)())
 const dense='return '+JSON.stringify('uniform float time;\n'+'p(t);\n'.repeat(1200))
 assert.deepEqual(new Function(pack.dictionary(dense))(),new Function(dense)())
 assert.ok(Buffer.byteLength(pack.dictionary(dense))<Buffer.byteLength(dense)*.726)
})

test('Only shader text shrinks, including around interpolations and Three includes',()=>{
 const raw=[
   'const url="https://host/path // not code", space=`plain   text`, a=2.1',
   'const code=`',
   '  uniform float time; // this goes away',
   '  void main() {',
   '  #include <color_fragment>',
   '  vec3 light = vec3( ${a} );',
   '  light *= .86 - -1.;',
   '  gl_FragColor = vec4( light, 1.0 );',
   '  #include <opaque_fragment>',
   '  }',
   '`',
   'return {code,url,space}'
 ].join('\n')
 const run=x=>new Function(x)()
 const result=run(pack(raw)),before=run(raw)
 assert.equal(result.url,before.url)
 assert.equal(result.space,before.space)
 assert.match(result.code,/void main\s*\(\s*\)\s*\{/,'preserve the Three material hook')
 assert.match(result.code,/\n#include <color_fragment>\n/)
 assert.match(result.code,/- -1\.;/)
 assert.equal(result.code.replace(/\s/g,''),before.code.replace(/\/\/[^\n]*/g,'').replace(/\s/g,''))
 assert.ok(result.code.length<.87*before.code.length)
})

test('The browser loads its exact material palette once, without including source code or base64',async()=>{
 const glsl='uniform vec3 view;\n#include <opaque_fragment>\n'.repeat(52)
 const source='const name="行旅",x=7;return [name,'+JSON.stringify(glsl)+',`'+glsl+'${x}`]'
 let blob,emitted=0,reads=0
 const body=pack.entry(source,data=>{emitted++;blob=data;return '/assets/palette.bin'})
 assert.equal(emitted,1)
 assert.deepEqual(JSON.parse(require('node:zlib').gunzipSync(blob)),[glsl])
 assert.doesNotMatch(body,/atob|opaque_fragment/)
 const app={voyage:{palette:async url=>{reads++;assert.equal(url,'/assets/palette.bin');return blob}}}
 const run=Object.getPrototypeOf(async()=>{}).constructor
 assert.deepEqual(await new run('globalThis',body)(app),['行旅',glsl,glsl+7])
 assert.equal(reads,1)
 assert.equal(pack.entry('const a=1',()=>assert.fail()),'const a=1')
})
