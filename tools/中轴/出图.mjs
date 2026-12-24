// node tools/中轴/出图.mjs [output-directory] [--shots]
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve,dirname,join} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {sample} from './实景.mjs'

const root=dirname(fileURLToPath(import.meta.url))
const folder=resolve(process.argv.slice(2).find(a=>!a.startsWith('-'))||'.work/axis')
mkdirSync(folder,{recursive:true})
const output=join(folder,'00_巨树之下_空间样板.html')
const bundled=await build({entryPoints:[join(root,'查勘.js')],format:'iife',bundle:true,minify:true,write:false,charset:'utf8'})
const template=readFileSync(join(root,'样板.html'),'utf8')
const page=template.replace('__BUNDLE__',()=>bundled.outputFiles[0].text).replace('__PACK__',()=>JSON.stringify(sample()))
writeFileSync(output,page)
console.log(output)
if(process.argv.includes('--shots')){
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})})
 try{
   const tab=await browser.newPage({viewport:{width:1920,height:1080}})
   const errors=[]
   tab.on('pageerror',e=>{errors.push(e.message);console.error(e)})
   tab.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
   await tab.goto(pathToFileURL(output).href)
   await tab.waitForFunction(()=>window.study||document.querySelector('#status').textContent.includes('无法打开'),{},{timeout:25000})
   if(errors.length)throw Error(errors[0])
   await tab.evaluate(()=>document.body.classList.add('clean','print'))
   const shots=await tab.evaluate(()=>window.study.views.map(v=>v[0]))
   for(const [i,title] of shots.entries()){
      await tab.evaluate(i=>{window.study.activate(i);window.study.draw()},i)
      const image=await tab.screenshot({type:'jpeg',quality:95})
      writeFileSync(join(folder,String(i+1).padStart(2,'0')+'_'+title+'.jpg'),image)
   }
   if(errors.length)throw Error('Scene failed to render')
 }finally{await browser.close()}
}
