'use strict'
const {tokenizer}=require('acorn')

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
