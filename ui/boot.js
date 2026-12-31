import {gunzipSync} from 'three/addons/libs/fflate.module.js'

const byId=id=>document.getElementById(id)
const panel=byId('start'), go=byId('go'), loading=byId('loading'), failure=byId('failure')
const rail=loading.querySelector('.rail')
const mobile=matchMedia('(pointer:coarse)').matches || (/Android|iPhone|iPad|iPod/.test(navigator.userAgent)) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)
document.body.classList.toggle('mobile',mobile)
const lowMotion=matchMedia('(prefers-reduced-motion:reduce)').matches
let failed=false,entered=false,level=0
const slowRetry=byId('slowRetry')
const transfers=new Set()
let slowTimer,decoding=false
// The journal must work before the world module (or WebGL) is available.
// Both entrances use one dialog. Its departure button follows the normal
// readiness gate, so finishing a download never interrupts the reader.
const updates=byId('updates')
function syncUpdates(){
  if(!updates?.open)return
  const boarding=byId('updatesBoarding')
  boarding.hidden=entered
  if(boarding.hidden)return
  if(failed){
    byId('updatesStep').textContent='加载未完成，请关闭日志后重试。'
    byId('updatesPercent').hidden=byId('updatesGo').hidden=true
    return
  }
  byId('updatesStep').textContent=byId('step').textContent
  byId('updatesPercent').textContent=byId('number').textContent
  byId('updatesPercent').hidden=!go.hidden
  byId('updatesGo').hidden=go.hidden
}
if(updates?.showModal){
  function openUpdates(){
    if(updates.open||document.body.classList.contains('leaving'))return
    const art=byId('updatesArt')
    if(!art.src)art.src=byId('art').src
    updates.showModal()
    syncUpdates()
  }
  byId('coverUpdates').onclick=byId('guideUpdates').onclick=openUpdates
  byId('closeUpdates').onclick=()=>updates.close()
  byId('updatesGo').onclick=()=>{
    if(entered||failed||go.hidden||go.disabled)return
    updates.close()
    go.click()
  }
  // A drag that starts in the scrollable pages must not dismiss the book.
  function outside(e){
    if(e.target!==updates)return false
    const r=updates.getBoundingClientRect()
    return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
  }
  let backdrop=false
  updates.onpointerdown=e=>{backdrop=outside(e)}
  updates.onclick=e=>{if(backdrop&&outside(e))updates.close()}
  for(const entry of updates.querySelectorAll('details')){
    entry.ontoggle=()=>{
      if(entry.open&&updates.open)entry.scrollIntoView({block:'nearest'})
    }
  }
  // Only an explicit journal link opens the book on arrival.
  if(location.hash==='#updates')openUpdates()
}
function fail(message){
  if(failed)return
  failed=true
  clearTimeout(slowTimer)
  for(const request of transfers)request.abort()
  document.body.classList.remove('leaving')
  panel.hidden=false
  loading.hidden=go.hidden=byId('hud').hidden=true
  failure.querySelector('span').textContent=message
  failure.hidden=false
  syncUpdates()
  document.dispatchEvent(new Event('voyage-end'))
}
slowRetry.onclick=byId('retry').onclick=()=>location.reload()
// A module import or a worker can stay pending with no error event. Offer
// recovery without killing a slow phone that is still preparing the scene.
function watchScene(){
  clearTimeout(slowTimer)
  slowRetry.hidden=true
  if(failed||pending.size||level>=100)return
  slowTimer=setTimeout(()=>{
    byId('step').textContent=decoding?'场景准备时间较长':'3D 程序仍未响应'
    slowRetry.hidden=false
    syncUpdates()
  },30000)
}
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
  const changed=caption&&byId('step').textContent!==caption
  if(changed)byId('step').textContent=caption
  if(p===level&&!changed)return
  if(p!==level){
    level=p
    loading.style.setProperty('--p',p+'%')
    rail.setAttribute('aria-valuenow',p)
    byId('number').textContent=p+'%'
  }
  watchScene()
  syncUpdates()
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
    syncUpdates()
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
function waitForNetwork(){
  return new Promise(resolve=>{
    const timer=setTimeout(resume,15000)
    function resume(){
      clearTimeout(timer)
      window.removeEventListener('online',resume)
      resolve()
    }
    window.addEventListener('online',resume)
  })
}
// Retry only the failed asset once. Count its high water mark so a dropped
// stream followed by a successful retry never advances the bar twice.
async function read(key,{url,bytes}){
  const output=new Uint8Array(bytes)
  let counted=0
  for(let retry=0;;retry++){
    let reader,permanent=false,timer
    const request=new AbortController()
    transfers.add(request)
    // Bound silence, not total download time. This also covers waiting for
    // headers and a stream that never delivers its final chunk.
    function arm(){
      clearTimeout(timer)
      timer=setTimeout(()=>request.abort(),15000)
    }
    try{
      arm()
      const response=await fetch(url,{credentials:'omit',cache:retry?'reload':'default',signal:request.signal})
      if(!response.ok){
        permanent=response.status<500&&response.status!==408&&response.status!==429
        throw Error('Resource unavailable: '+url)
      }
      arm()
      reader=response.body?.getReader?.()
      let offset=0
      function append(value){
        output.set(value,offset)
        offset+=value.byteLength
        if(offset>counted){
          received+=offset-counted
          counted=offset
          growth(0)
        }
      }
      if(reader){
        for(;;){
          const {value,done}=await reader.read()
          if(done)break
          if(value.byteLength){arm();append(value)}
        }
      }else append(new Uint8Array(await response.arrayBuffer()))
      if(request.signal.aborted||offset!==bytes)throw Error('Incomplete resource: '+url)
      pending.delete(key)
      // The final chunk may have advanced the meter before EOF arrived.
      if(!pending.size)watchScene()
      growth(0)
      return output.buffer
    }catch(e){
      reader?.cancel().catch(()=>{})
      if(failed)throw e
      if(permanent||retry){
        if(request.signal.aborted)fail('资源载入超时，请检查网络后重新加载。')
        throw e
      }
      clearTimeout(timer)
      if(navigator.onLine===false){
        progress(level,'网络已断开，等待重新连接')
        await waitForNetwork()
        if(failed)throw e
      }
      progress(level,'正在重试未完成的资源')
    }finally{
      clearTimeout(timer)
      transfers.delete(request)
    }
  }
}
const downloads=new Map(Object.entries(manifest).map(([key,entry])=>[key,read(key,entry).catch(e=>{
  console.error(e)
  fail('云端资源没有载入完整，请检查网络后重试。')
  return null
})]))
// The renderer needs the palette before it can register image decoders.
// Share the in-flight download, retries and progress with the asset loader.
async function palette(url){
  const data=downloads.get('palette')
  if(!data||manifest.palette.url!==url)throw Error('Mismatched material archive')
  downloads.delete('palette')
  const bytes=await data
  if(!bytes)throw Error('Missing material archive')
  return bytes
}
// Older WebKit has WebGL 2 and module workers but no gzip stream API.
// Reuse the inflater already shipped with the pinned Three distribution.
async function unpack(bytes){
  if(!globalThis.DecompressionStream)return gunzipSync(new Uint8Array(bytes))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
window.voyage={stage,progress,growth,ready,fail,mobile,lowMotion,palette,unpack,load:async decode=>{
  decoding=true
  watchScene()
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
