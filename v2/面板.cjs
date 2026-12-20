'use strict'
// Reuse the original cover and HUD for both Pages and a double-clicked
// local file. The source-only distribution carries the same files in 网页.
const fs=require('node:fs'),path=require('node:path')
const local=path.join(__dirname,'网页')
const root=fs.existsSync(path.join(__dirname,'../ui/index.html'))?path.resolve(__dirname,'..'):local
const asset=name=>path.join(root,name)
const ui=name=>fs.readFileSync(asset('ui/'+name),'utf8')
const study=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
function between(s,begin,end){
   const i=s.indexOf(begin),j=s.indexOf(end,i)
   if(i<0||j<i)throw Error('Missing interface slot '+begin)
   return s.slice(i,j)
}
function screen(){
   const shell=ui('index.html'),gallery=study('界面.html')
   // Keep model-inspection bindings inert and outside the site's HUD.
   // The only live controls are the two buttons in the original navigation.
   const stage=between(gallery,'<svg width="0"','<dialog id="guide"')
      .replace('<div class="hud">','<div hidden inert><div class="hud">')
      .replace(/<button id="help".*?<\/button>/,'')
      .replace(/<div id="notice".*?<\/div>/,'')
      .replace('<dialog id="atlas"','</div><dialog id="atlas"')
   return shell.replace('<body>','<body class="boot pages">')
      .replace('<kbd>G</kbd> 接管鼓翼机 / 交回巡航','<kbd>G</kbd> 接管鼓翼机　<kbd>P</kbd> 漫游')
      .replace('      <div class="touch">',()=>ui('guide.html')+'      <div class="touch">')
      .replace('  <script id="manifest"',()=>stage+'  <script id="manifest"')
}
function style(transform){
   const map=between(study('观景.css'),'#atlas{','#arrival{')
   return transform(ui('screen.css')+'\n'+map+'\n'+ui('voyage.css'),{loader:'css',minify:true,charset:'utf8'}).code
}
module.exports={screen,style,asset,ui}
