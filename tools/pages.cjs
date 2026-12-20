'use strict'
const fs=require('node:fs')
const {gzipSync}=require('node:zlib')
const {buildSync,transformSync}=require('esbuild')
const {sourceImages}=require('../v2/构建.cjs')
const {screen,style}=require('../v2/面板.cjs')
const target=['chrome95','safari16.4','firefox113']
function script(file){
  return buildSync({entryPoints:[file],bundle:true,format:'iife',write:false,
    platform:'browser',minify:true,target,charset:'utf8',define:{PAGES:'true'},
    sourcemap:false,legalComments:'none'}).outputFiles[0].text
}
module.exports=async function pages(emit){
  const media={}
  function add(id,content,ext){
    media[id]={url:emit(content,ext),bytes:content.length}
  }
  for(const [k,bytes] of Object.entries(await sourceImages()))add(k,bytes,'webp')
  for(const k of ['banks','towers','tufts'])add(k,fs.readFileSync('v2/素材/'+k+'.bin'),'bin')
  for(const k of ['A','B'])add('ao'+k,gzipSync(fs.readFileSync('v2/旅人/'+k+'.ao'),{level:9}),'bin')
  add('theme',fs.readFileSync('media/theme.mp3'),'mp3')
  const workers={WARDROBE:'旅人/裁衣线程',AIRFRAME:'航行/装配线程',WORKSHOP:'造城线程'}
  const constants=Object.entries(workers).map(([k,v])=>k+'='+JSON.stringify(script('v2/'+v+'.js')))
  const program='const IMAGES={},LOOMS=[],WEATHER={},BOOK={},'+constants.join(',')+';\n'+script('ui/launch.js')
  return {media,template:screen(),engine:emit(program,'js'),css:style(transformSync)}
}
