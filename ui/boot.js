const byId=id=>document.getElementById(id)
const panel=byId('start'), go=byId('go'), loading=byId('loading'), failure=byId('failure')
const rail=loading.querySelector('.rail')
const mobile=matchMedia('(pointer:coarse)').matches || (/Android|iPhone|iPad|iPod/.test(navigator.userAgent)) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)
document.body.classList.toggle('mobile',mobile)
const lowMotion=matchMedia('(prefers-reduced-motion:reduce)').matches
let failed=false,entered=false,level=0
function fail(message){
  if(failed)return
  failed=true
  document.body.classList.remove('leaving')
  panel.hidden=false
  loading.hidden=go.hidden=byId('hud').hidden=true
  failure.querySelector('span').textContent=message
  failure.hidden=false
  document.dispatchEvent(new Event('voyage-end'))
}
byId('retry').onclick=()=>location.reload()
// A CDN or extension can insert additional scripts. Only our own entry points
// are required to start the scene, even if an injected script violates CSP.
const world=byId('world')
const sources=new Set([document.currentScript.src,world.src])
window.addEventListener('error',e=>{
  if(entered||failed)return
  if(e.target===world)fail('3D 程序下载失败，请检查网络后重试。')
  else if(e.filename && sources.has(e.filename))fail('页面启动时发生错误，请重新加载。')
},true)
function progress(value,caption){
  if(failed)return
  const p=Math.max(level,Math.floor(value))
  if(caption&&byId('step').textContent!==caption)byId('step').textContent=caption
  if(p===level)return
  level=p
  loading.style.setProperty('--p',p+'%')
  rail.setAttribute('aria-valuenow',p)
  byId('number').textContent=p+'%'
}
const nextPaint=()=>new Promise(resolve=>{
  if(document.hidden)setTimeout(resolve,0)
  else requestAnimationFrame(()=>setTimeout(resolve,0))
})
async function stage(value,caption){
  if(failed)throw Error('Aborted')
  progress(value,caption)
  await nextPaint()
}
async function ready(start,enable,hold=400){
  if(failed)return
  await stage(100,'拉普达就在眼前')
  setTimeout(()=>{
    if(failed)return
    loading.hidden=true
    go.hidden=false
    go.onclick=()=>{
      if(entered||failed)return
      go.disabled=true
      start()
      entered=true
      document.body.classList.add('leaving')
      setTimeout(()=>{
        if(failed)return
        panel.hidden=byId('mist').hidden=true
        document.body.classList.remove('leaving')
        byId('hud').hidden=false
        enable()
      },lowMotion?0:2280)
    }
  },lowMotion?0:hold)
}
const manifest=JSON.parse(byId('manifest').textContent)
const total=Object.values(manifest).reduce((s,b)=>s+b.bytes,0)
// Keep the byte and construction counters independent. V2 builds its city
// on the visitor's machine, often while the last inputs are still arriving.
const downloadShare=Number(document.body.dataset?.downloadShare)||54
let received=0,built=0,phase=''
const pending=new Set(Object.keys(manifest))
function growth(percent,caption){
  built=Math.max(built,Math.min(100,percent))
  if(caption)phase=caption
  let label=phase
  if(built>=80&&received<total){
    const last=pending.size===1?pending.values().next().value:''
    const name=last==='theme'?'配乐':last.startsWith('ao')?'人物':last.startsWith('paint')?'纹理':
      ['banks','tufts','towers'].includes(last)?'云海':'资源'
    label='载入'+name+' · '+(received/1e6).toFixed(1)+' / '+(total/1e6).toFixed(1)+' MB'
  }
  progress((total?received/total:1)*downloadShare+(99-downloadShare)*built/100,label)
}
// Retry only the failed asset once. Count its high water mark so a dropped
// stream followed by a successful retry never advances the bar twice.
async function read(key,{url,bytes}){
  const output=new Uint8Array(bytes)
  let counted=0
  for(let retry=0;;retry++){
    let reader,permanent=false
    try{
      const response=await fetch(url,{credentials:'omit',cache:retry?'reload':'default'})
      if(!response.ok){
        permanent=response.status<500
        throw Error('Resource unavailable: '+url)
      }
      reader=response.body.getReader()
      let offset=0
      for(;;){
        const {value,done}=await reader.read()
        if(done)break
        output.set(value,offset)
        offset+=value.byteLength
        if(offset>counted){
          received+=offset-counted
          counted=offset
          growth(0)
        }
      }
      if(offset!==bytes)throw Error('Incomplete resource: '+url)
      pending.delete(key)
      growth(0)
      return output.buffer
    }catch(e){
      reader?.cancel().catch(()=>{})
      if(permanent||retry||failed)throw e
    }
  }
}
const downloads=new Map(Object.entries(manifest).map(([key,entry])=>[key,read(key,entry).catch(e=>{
  console.error(e)
  fail('云端资源没有载入完整，请检查网络后重试。')
  return null
})]))
window.voyage={stage,progress,growth,ready,fail,mobile,lowMotion,load:async decode=>{
  const data=new Map()
  async function deliver(key,download){
    const bytes=await download
    downloads.delete(key)
    if(!bytes)throw Error('Download failed')
    const entry=manifest[key]
    if(!entry.parts)return decode(key,bytes,entry)
    let offset=0
    const slices=entry.parts.map(([id,size])=>{
      const start=offset
      offset+=size
      return [id,new Uint8Array(bytes,start,size)]
    })
    if(offset!==bytes.byteLength)throw Error('Invalid image pack: '+key)
    await Promise.all(slices.map(([id,slice])=>decode(id,slice,entry)))
  }
  for(const [key,download] of downloads)data.set(key,deliver(key,download))
  const sound=data.get('theme')
  data.delete('theme')
  window.voyage.scenery=Promise.all(data.values())
  await Promise.all([window.voyage.scenery,sound,byId('art').decode()])
}}
