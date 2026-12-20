'use strict'
const fs=require('node:fs')
const {gzipSync}=require('node:zlib')
const {buildSync,transformSync}=require('esbuild')
const {sourceImages}=require('../v2/构建.cjs')
const read=file=>fs.readFileSync(file,'utf8')
const target=['chrome95','safari16.4','firefox113']
function script(file){
  return buildSync({entryPoints:[file],bundle:true,format:'iife',write:false,
    platform:'browser',minify:true,target,charset:'utf8',define:{PAGES:'true'},
    sourcemap:false,legalComments:'none'}).outputFiles[0].text
}
function between(s,begin,end){
  const i=s.indexOf(begin),j=s.indexOf(end,i)
  if(i<0||j<i)throw Error('Missing interface slot '+begin)
  return s.slice(i,j)
}
function screen(){
  // Both editions use the same cover, progress sprite, cloud transition and
  // sound button. Keep the gallery and the export workflow offline.
  const shell=read('ui/index.html'),gallery=read('v2/界面.html')
  const audio=between(shell,'<button id="audio"','<svg')+
    '<svg aria-hidden="true" viewBox="0 0 28 28"><path d="M10 20V8l11-3v12M10 11l11-3"/><ellipse cx="7.5" cy="20" rx="2.8" ry="2.3"/><ellipse cx="18.5" cy="17.5" rx="2.8" ry="2.3"/><path d="M4 4l20 20" class="off"/></svg></button>'
  const intro=between(shell,'<!doctype html>','<nav id="hud"').replace('<body>','<body class="boot pages">')
  const stage=between(gallery,'<svg width="0"','<section id="studyLoading"')
    .replace('<div class="hud">','<div id="hud" class="hud" hidden>')
    .replace(/<button id="help".*?<\/button>/,
       '<button id="help" type="button" aria-controls="guide"><span class="desktop">按 <kbd>H</kbd> 查看操作指南</span><span class="touch">观赏指南</span></button>'+audio)
    .replace(/<dl id="gestureGuide">[\s\S]*?<\/dialog>/,()=>read('ui/guide.html')+'</dialog>')
  return intro+stage+shell.slice(shell.indexOf('<script id="manifest"'))
}
function style(){
  const css=read('ui/screen.css')
  const cover=between(css,'canvas,#start','#hud{')
    .replace('canvas,#start','#start').replace(/^canvas.*$/gm,'')
  const mobile=css.slice(css.indexOf('@media(max-aspect-ratio:13/10)'))
  const start=(cover+mobile).replace(/(^|\s)h1\{/gm,'$1#start h1{')
  const viewer=read('v2/观景.css').replace('/*COVER*/','none')
  return transformSync(viewer+'\n'+start+'\n'+read('ui/voyage.css'),{loader:'css',minify:true,charset:'utf8'}).code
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
  return {media,template:screen(),engine:emit(program,'js'),css:style()}
}
