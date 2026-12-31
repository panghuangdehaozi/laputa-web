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
   const manifest=asset('package.json')
   const release=fs.existsSync(manifest)?' V'+require(manifest).version.replace(/\.0$/,''):''
   const stage=between(gallery,'<svg width="0"','<dialog id="guide"')
      .replace(/<button id="help".*?<\/button>/,'')
      .replace(/<div id="notice".*?<\/div>/,'')
   return shell.replace('<body>','<body class="boot pages" data-download-share="19">')
      .replace('</title>',release+'</title>')
      .replace('</nav>',()=>'</nav>\n  '+ui('updates.html'))
      .replace(/<div class="desktop">[\s\S]*?<footer>/,()=>ui('guide.html')+'<footer>')
      .replace('<!-- voyage -->',()=>`
        <button id="mixButton" aria-label="分轨音量" aria-expanded="false">⌄</button>
        <div id="soundPanel" class="glass" hidden><button id="music" aria-pressed="true">配乐 <kbd>N</kbd></button></div>
        <button id="weather" title="切换天气"><svg class="icon"><use href="#i-flow"/></svg><span>流转</span></button>`)
      .replace('  <script id="manifest"',()=>stage+ui('scenery.html')+'  <script id="manifest"')
}
function style(transform){
   const css=study('观景.css')
   const map=between(css,'#atlas{','#arrival{')+css.slice(css.indexOf('/* Compass */'))
   return transform([ui('screen.css'),map,ui('voyage.css'),ui('updates.css'),ui('scenery.css')].join('\n'),{loader:'css',minify:true,charset:'utf8'}).code
}
module.exports={screen,style,asset,ui}
