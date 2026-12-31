'use strict'
const {tokenizer,parse}=require('acorn')
const {gzipSync,deflateRawSync}=require('node:zlib')

// esbuild deliberately preserves shader strings. Work on actual JS tokens
// to leave interpolations, HTML, URLs, comments and encoded assets alone.
// Keep every line boundary for directives and Three's include expansion.
module.exports=function compactShaders(source){
 let out='',start=0
 for(const token of tokenizer(source,{ecmaVersion:'latest',sourceType:'module',allowReturnOutsideFunction:true})){
   const kind=token.type.label
   if(kind!=='template'&&kind!=='string')continue
   const s=token.value
   if(!s||!s.includes('\n')||!/\b(vec[234]|mat[234]|uniform|varying|gl_FragColor|gl_Position)\b/.test(s))continue
   if(s.includes('://')||s.includes('${')||s.includes('`')||s.includes('\\')||s.includes('/*'))continue
   const cooked=s.replace(/\/\/[^\n]*/g,'').replace(/[ \t]+/g,' ')
     .replace(/ *([(),;{}=]) */g,'$1').replace(/ *\n */g,'\n')
   if(cooked===s)continue
   out+=source.slice(start,token.start)+(kind==='string'?JSON.stringify(cooked):cooked)
   start=token.end
 }
 return out+source.slice(start)
}

// The pages bundle contains hundreds of shaders, with repeated names
// shared between their vertex/fragment stages. A local string table keeps
// their spelling intact (including the names Three looks up at runtime).
// It needs no requests, binary decoder, dynamic code or CSP exceptions.
module.exports.dictionary=function dictionary(source){
 const id='__laputaGL',markers='@~$`'
 if(source.includes(id))return source
 const eligible=[],counts=new Map()
 const terms=/\);\n|;\n|\}\n|>\n|\)\{\n|#include <|[a-zA-Z_]\w{2,}(?:\(| )?/g
 for(const token of tokenizer(source,{ecmaVersion:'latest',sourceType:'module',allowReturnOutsideFunction:true})){
    const kind=token.type.label,s=token.value
    if((kind!=='string'&&kind!=='template')||!s||s.length<120||!s.includes('\n'))continue
    if(/[@~$`']|:\/\//.test(s)||!/(?:\b(?:vec[234]|mat[234]|uniform|varying|gl_FragColor|gl_Position)\b|#include <)/.test(s))continue
    for(const [key] of s.matchAll(terms))counts.set(key,(counts.get(key)||0)+1)
    eligible.push(token)
 }
 // Newlines cost two bytes in JSON. Use one reserved printable byte for
 // the most common ending. A quote inside a two-byte code is consumed
 // by the first branch of the decoder before that rule can match.
 const savings=k=>(JSON.stringify(k).length-4)*counts.get(k)-k.length-3
 const keys=[...counts.keys()].filter(k=>savings(k)>0).sort((a,b)=>savings(b)-savings(a)).slice(0,95*markers.length)
 if(!keys.length)return source
 const codes=new Map(keys.map((k,i)=>[k,markers[Math.floor(i/95)]+String.fromCharCode(32+i%95)]))
 let out='',start=0
 const values=[],index=new Map()
 for(const {value:s,start:a,end:b,type} of eligible){
    const text=s.replace(terms,k=>k===");\n"?"'":codes.get(k)||k)
    if(text.length+22>=s.length)continue
    let i=index.get(text)
    if(i===undefined){i=values.length;index.set(text,i);values.push(text)}
    const lookup=id+'['+i+']'
    out+=source.slice(start,a)+(type.label==='template'?'${'+lookup+'}':lookup)
    start=b
 }
 const head='const '+id+'=(()=>{const d='+JSON.stringify(keys.join('|'))+'.split("|");return '+JSON.stringify(values)+
    '.map(s=>s.replace(/([@~$`])([ -~])|\\x27/g,(_,a,b)=>a?d["@~$`".indexOf(a)*95+b.charCodeAt(0)-32]:");\\n"))})();\n'
 const packed=head+out+source.slice(start)
 return Buffer.byteLength(packed)<Buffer.byteLength(source)?packed:source
}

// Only opt in the city builder. Its paths, profiles and index tables are
// built once per city, not every frame. Work on complete expressions (never
// computed properties or destructuring) and keep each evaluation mutable.
function contours(source,store){
 const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',allowReturnOutsideFunction:true})
 const index=new Map()
 let out='',start=0
 function literal(n){
    if(!n)return null
    if(n.type==='Literal'&&Number.isFinite(n.value))return String(n.value)
    if(n.type==='UnaryExpression'&&n.operator==='-'&&n.argument.type==='Literal'&&Number.isFinite(n.argument.value))return '-'+n.argument.value
    if(n.type!=='ArrayExpression')return null
    const values=[]
    for(const item of n.elements){
       const s=literal(item)
       if(s===null)return null
       values.push(s)
    }
    return '['+values.join(',')+']'
 }
 function visit(node){
    // Short mouldings and sets of control points make up much of the
    // tapered woodwork. Skip tiny literals: a call plus an index would
    // cost more than inlining the numbers compressed with the script.
    if(!node||!node.type||node.end-node.start<50)return
    if(node.type==='ArrayExpression'){
       const numbers=literal(node)
       if(numbers!==null){
          if(!index.has(numbers)){index.set(numbers,store.length);store.push(numbers)}
          out+=source.slice(start,node.start)+'(__laputaPath('+index.get(numbers)+'))'
          start=node.end
          return
       }
    }
    for(const key in node){
       const child=node[key]
       if(Array.isArray(child))child.forEach(visit)
       else if(child&&typeof child==='object')visit(child)
    }
 }
 visit(ast)
 return out+source.slice(start)
}

// Only the browser entry can await a decode. A shared renderer also runs
// in the builders, where the message listener must be installed synchronously.
// Store plain shader text, never JS or the values of runtime expressions.
function table(original,shared,city=false,emit){
 const id='__laputaGL'
 if(original.includes(id)||city&&original.includes('__laputaPath'))return original
 const shaders=[],indexes=new Map()
 const source=city?contours(original,shaders):original
 const paths=shaders.length?'const __laputaPath=i=>JSON.parse('+id+'[i]);\n':''
 let out='',start=0
 for(const {type,value:s,start:a,end:b} of tokenizer(source,{ecmaVersion:'latest',sourceType:'module',allowReturnOutsideFunction:true})){
   const template=type.label==='template'
   if((!template&&type.label!=='string')||!s||s.length<120||!s.includes('\n'))continue
   if(s.includes('://')||!/(?:\b(?:vec[234]|mat[234]|uniform|varying|gl_FragColor|gl_Position)\b|#include <)/.test(s))continue
   if(!indexes.has(s)){indexes.set(s,shaders.length);shaders.push(s)}
   const ref=id+'['+indexes.get(s)+']'
   out+=source.slice(start,a)+(template?'${'+ref+'}':ref)
   start=b
 }
 if(!shaders.length)return original
 const raw=JSON.stringify(shaders)
 if(shared&&raw.length<32000)return original
 // Pages fetches this small gzip archive with the other immutable assets.
 // Its URL becomes part of the entry hash. Workers still decode synchronously.
 const archive=(shared?deflateRawSync:gzipSync)(raw,{level:9})
 const remote=emit&&!shared&&raw.length>=1024
 const unpack=remote?'await globalThis.voyage.palette('+JSON.stringify(emit(archive))+')':
    'Uint8Array.from(atob("'+archive.toString('base64')+'"),c=>c.charCodeAt(0))'
 const header=shared?'const '+id+'=JSON.parse(new TextDecoder().decode(('+decoder()+')('+unpack+')));\n':
   'const '+id+'=await (async()=>{try{const b='+unpack+';'+
   (remote?'if(globalThis.voyage.unpack)return JSON.parse(new TextDecoder().decode(await globalThis.voyage.unpack(b)));':'')+
   'return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).json()}'+
   'catch(e){globalThis.voyage?.fail("画面解压失败，请更新浏览器后重试。");throw e}})();\n'
 const packed=header+paths+out+source.slice(start)
 return remote||Buffer.byteLength(packed)<Buffer.byteLength(original)?packed:original
}
// Take just the raw inflater from the pinned Three distribution. Keep
// its local variables private to the expression that decodes the table.
let inflate
function decoder(){
 if(!inflate){
   const code=require('esbuild').buildSync({
     stdin:{contents:"import {inflateSync} from 'three/addons/libs/fflate.module.js';export default inflateSync",resolveDir:__dirname},
     format:'iife',globalName:'shaderZ',bundle:true,write:false,platform:'browser',minify:true,legalComments:'none'
   }).outputFiles[0].text
   inflate='(()=>{'+code+'return shaderZ.default})()'
 }
 return inflate
}
module.exports.entry=(source,emit)=>table(source,false,false,emit)
module.exports.shared=(source,city=false)=>{
 const small=module.exports.dictionary(source)
 const dense=table(source,true,city)
 return Buffer.byteLength(dense)+4096<Buffer.byteLength(small)?dense:small
}
