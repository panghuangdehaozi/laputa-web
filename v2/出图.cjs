const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {out,src,nodeFile,get}=require('./构建.cjs')
const {chromium}=get('playwright-core')
const sharp=get('sharp')
const {views,sections,order,evenings}=nodeFile('机位.js')
const pageURL=pathToFileURL(out('00_拉普达外观.html')).href
const scenes=order.map(k=>({...views[k]}))
scenes.push(...evenings)
// Write beside the original and replace it atomically. A thumbnail decoder
// or a browser may have the old view open briefly on Windows.
async function saveStill(file,jpg){
  const swap=file+'.'+process.pid+'.partial'
  try{
    await fs.promises.writeFile(swap,jpg)
    for(let i=0;;i++){
       try{await fs.promises.rename(swap,file);return}
       catch(e){
         if(!['EBUSY','EPERM','EACCES'].includes(e.code)||i>=11)throw e
         await new Promise(resolve=>setTimeout(resolve,140+i*59))
       }
    }
  }finally{
    if(fs.existsSync(swap))await fs.promises.unlink(swap)
  }
}
async function render(page,subset){
 await page.goto(pageURL+'?capture=1',{timeout:90000})
 await page.waitForFunction(()=>window.study||window.failed,undefined,{timeout:60000})
 const message=await page.evaluate(()=>window.failed)
 if(message)throw Error(message)
 const SIZE=3840
 for(let view of scenes){
    const {i,file,dusk,title,serial}=view
    if(subset.length&&!subset.includes(+serial))continue
    const target=out(file)
    fs.mkdirSync(path.dirname(target),{recursive:true})
    const start=Date.now()
    const data=await page.evaluate(({i,dusk,size})=>study.render(i,size,{height:size*9/16,dusk}),{i,dusk,size:SIZE})
    const jpg=Buffer.from(data,'base64'),inspect=sharp(jpg)
    const {width,height}=await inspect.metadata()
    if(width!==SIZE||height!==SIZE*9/16)throw Error('Capture size '+serial)
    const small=await inspect.clone().resize(208,117).removeAlpha().raw().toBuffer()
    if(small.every(v=>Math.abs(v-small[0])<10))throw Error('Blank still '+serial)
    await saveStill(target,await inspect.jpeg({quality:94,chromaSubsampling:'4:4:4',mozjpeg:true}).toBuffer())
    console.log(serial,title,+((Date.now()-start)/1000).toFixed(1)+' s',Math.round(fs.statSync(target).size/1024)+' KiB')
 }
}
const chrome=async()=>chromium.launch({headless:true,args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})})
async function run(){
 const args=process.argv.slice(2)
 const subset=args.filter(v=>/^\d+$/.test(v)).map(Number)
 const browser=await chrome()
 try{
    const page=await browser.newPage({viewport:{width:1400,height:850},deviceScaleFactor:1})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,256))})
    if(!args.includes('--album'))await render(page,subset)
    if(errors.length)throw Error(errors.join('\n').slice(0,1300))
    if(fs.existsSync(src('图录.cjs'))&&scenes.every(v=>fs.existsSync(out(v.file)))){
       await require('./图录.cjs')({get,out,src,page,sections,scenes})
    }
 }finally{await browser.close()}
}
module.exports={chrome,scenes,pageURL}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
