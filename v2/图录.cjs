const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
module.exports=async function({src,out,page,sections,scenes,get}){
 const rows=scenes.map(({serial,i,part,file,title,note,dusk},idx)=>({serial,i,file,title,note,dusk,part:dusk?sections.length:part}))
 const names=[...sections.map(a=>a[0]),'黄昏']
 // Browsing the contact sheets should not decode all of the 4K images.
 // Full-resolution originals remain the source for printing and the lightbox.
 const sharp=get('sharp')
 for(const [j,item] of rows.entries()){
    const width=item.dusk?1184:816
    const buffer=await sharp(out(item.file)).resize(width).webp({quality:89}).toBuffer()
    item.thumb='data:image/webp;base64,'+buffer.toString('base64')
 }
 const album=fs.readFileSync(src('图录模板.html'),'utf8').replace('/*SCENES*/',()=>JSON.stringify(rows)).replace('/*NAMES*/',()=>JSON.stringify(names))
 const file=out('00_外观图录.html')
 fs.writeFileSync(file,album)
 await page.setViewportSize({width:3374,height:1180})
 for(const [key,name] of [['panorama','环城八景'],['detail','花园与港口'],['inspect','城与云'],['walk','旧街与水道'],['close','庭院拾景'],['town','升降台与街巷'],['tide','泉池与断桥']]){
    await page.goto(pathToFileURL(file).href+'?sheet='+key,{timeout:60000})
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images).filter(m=>m.getAttribute('src')).map(m=>m.decode()))})
    await page.mouse.move(1,1)
    const target=out('预览_'+name+'.jpg')
    let ready=false
    for(let pass=0;pass<4&&!ready;pass++){
       await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
       const raster=await page.locator('main').screenshot({type:'jpeg',quality:95})
       if(await require('./画页检查.cjs')(sharp,raster)){
          fs.writeFileSync(target,raster)
          ready=true
       }else await page.waitForTimeout(180*(pass+1))
    }
    if(!ready)throw new Error('Missing rendered tile '+name)
    console.log('Sheet:',key)
 }
}
