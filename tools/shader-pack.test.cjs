'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const pack=require('./shader-pack.cjs')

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
