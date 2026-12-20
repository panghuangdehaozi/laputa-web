const fs=require('node:fs'),path=require('node:path'),{join}=path
const locations=[path.join(__dirname,'node_modules'),path.join(__dirname,'../node_modules'),path.resolve(__dirname,"../../.studio/node_modules")]
const get=id=>require(require.resolve(id,{paths:locations}))
const esbuild=get('esbuild'),sharp=get('sharp')
const src=f=>join(__dirname,f)
const out=f=>join(__dirname,'..',f)
const bundle=(file,opt={})=>esbuild.buildSync({entryPoints:[src(file)],nodePaths:locations,bundle:true,platform:'browser',write:false,minify:true,format:"iife",legalComments:'inline',...opt}).outputFiles[0].text
function nodeFile(file){
 const code=bundle(file,{platform:'node',format:'cjs',minify:false})
 const temp={exports:{}}
 new Function('module','exports','require',code)(temp,temp.exports,require)
 return temp.exports
}
async function sourceImages(){
 const maps={}
 for(let id of ['aerial','tile','stone','meadow','bark','camphor','sprigs','trails','varieties']){
   maps[id]=fs.readFileSync(src('素材/'+id+'.webp'))
 }
 // UV islands of the project's existing four-panel ground-cover atlas.
 const source=src('素材/vellum.webp')
 const {width,height}=await sharp(source).metadata()
 for(const [id,x,y] of [['wash',0,1],['rust',1,1]]){
   maps[id]=await sharp(source).extract({left:x*width/2+3,top:y*height/2+3,width:width/2-6,height:height/2-6}).webp({quality:89}).toBuffer()
 }
 await require('./笔触.cjs')(sharp,maps)
 return maps
}
async function build(){
 const maps=await sourceImages()
 const weather=Object.fromEntries(['tufts','banks','towers'].map(name=>[name,fs.readFileSync(src('素材/'+name+'.bin')).toString('base64')]))
 const data=Object.fromEntries(Object.entries(maps).map(([k,v])=>[k,'data:image/webp;base64,'+v.toString('base64')]))
 const {views,evenings}=nodeFile('机位.js'),book={}
 const frames=[...views,...evenings.map(v=>({i:'dusk'+v.i,file:v.file}))]
 await Promise.all(frames.map(async v=>{
    const file=out(v.file)
    if(fs.existsSync(file))book[v.i]='data:image/webp;base64,'+(await sharp(file).resize(412,232).webp({quality:79}).toBuffer()).toString('base64')
 }))
 const poster=out(views[9].file)
 const art=fs.existsSync(poster)?'url(data:image/webp;base64,'+(await sharp(poster).resize(1600,900).webp({quality:84}).toBuffer()).toString('base64')+')':'none'
 const html=fs.readFileSync(src('界面.html'),'utf8').replace('/*STYLE*/',()=>fs.readFileSync(src('观景.css'),'utf8').replace('/*COVER*/',()=>art))
 const looms=['A','B'].map(id=>fs.readFileSync(src('旅人/'+id+'.ao')).toString('base64'))
 const js='const LOOMS='+JSON.stringify(looms)+',WARDROBE='+JSON.stringify(bundle('旅人/裁衣线程.js'))+';\nconst AIRFRAME='+JSON.stringify(bundle('航行/装配线程.js'))+',WORKSHOP='+JSON.stringify(bundle('造城线程.js'))+';\n'+bundle('展台.js')
 const lic=fs.readFileSync(path.resolve(path.dirname(require.resolve('three',{paths:locations})),"../LICENSE"),'utf8')
 const musicPath=[out('media/theme.mp3'),src('素材/theme.mp3')].find(f=>fs.existsSync(f))
 const theme=musicPath?'data:audio/mpeg;base64,'+fs.readFileSync(musicPath).toString('base64'):''
 const file=html.replace('/*ENTRY*/',()=>('const MUSIC='+JSON.stringify(theme)+',WEATHER='+JSON.stringify(weather)+',BOOK='+JSON.stringify(book)+',IMAGES='+JSON.stringify(data)+';\n'+js.split('</script').join('<\\/script'))).replace('<!--LICENSE-->',()=>'<!--'+lic+'-->')
 fs.writeFileSync(out('00_拉普达外观.html'),file)
 console.log('Built HTML',Math.round(Buffer.byteLength(file)/1024),'KiB')
 if(process.argv.includes('--mesh')){
   const obj=nodeFile('模型.js').generate()
   let n=0
   for(const m of obj.children){
     n+=m.geometry.index.count/3
     console.log([m.name,m.userData.surface,m.geometry.index.count/3].join(' '))
   }
   console.log('Triangles',n)
 }
 if(process.argv.includes('--glb'))await require('./导出.cjs')({out,src,nodeFile,sharp,maps,get})
}
module.exports={out,src,get,nodeFile,sourceImages}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
