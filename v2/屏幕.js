// The canvas, map and viewfinder all use the same logical screen. The browser
// transforms hit targets, but client coordinates stay in physical page axes.
let turned=false
export const viewport={
 get width(){return turned?innerHeight:innerWidth},
 get height(){return turned?innerWidth:innerHeight},
 point(e){
   return turned?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY}
 },
 origin(rect){
   return turned?{x:rect.top,y:innerWidth-rect.right}:{x:rect.left,y:rect.top}
 }
}

// In a locked portrait browser the device media queries do not rotate with
// the canvas. Adapt just our bundled stylesheet, once, and restore it verbatim
// on a real rotation. Do not copy the WebGL context or reload the page.
export function landscapeStyle(css){
 const swap={width:'height',height:'width',landscape:'portrait',portrait:'landscape',
   top:'right',right:'bottom',bottom:'left',left:'top'}
 // In portrait, 100vh can extend behind the browser's own toolbar.
 const across=globalThis.CSS?.supports('width','100dvh')?'dvh':'vh'
 return css.replace(/@media[^{]+/g,rule=>rule.replace(/\b(width|height|portrait|landscape)\b/g,key=>swap[key])
    .replace(/(min|max)-aspect-ratio:\s*(\d+)\/(\d+)/g,(_,side,w,h)=>(side==='min'?'max':'min')+'-aspect-ratio:'+h+'/'+w))
   .replace(/(\d)([sld]?v)(w|h)\b/g,(_,n,v,axis)=>n+(axis==='h'?v+'w':v==='v'?across:v+'h'))
   .replace(/safe-area-inset-(top|bottom|left|right)/g,(_,side)=>'safe-area-inset-'+swap[side])
}

export function displayControls({icon,notice,changed}){
 const $=id=>document.getElementById(id)
 const body=document.body,root=document.documentElement
 const button=$('full'),wide=$('landscape'),tools=$('screenTools')
 const mobile=!!tools&&body.classList.contains('mobile')
 const element=()=>document.fullscreenElement||document.webkitFullscreenElement
 const enter=root.requestFullscreen||root.webkitRequestFullscreen
 const exit=document.exitFullscreen||document.webkitExitFullscreen
 const screenLabel=document.createElement('span')
 let force=false,focus=false,locked=false,normalCSS,wideCSS
 function syncFull(){
   const on=!!element()||focus
   body.classList.toggle('screenFocus',focus)
   icon(button,on?'compact':'full')
   button.title=(on?'退出全屏':'进入全屏')+(mobile?'':'  F')
   button.setAttribute('aria-label',button.title)
   button.setAttribute('aria-pressed',String(on))
   screenLabel.textContent=on?'退出':'全屏'
 }
 function layout(){
   const next=force&&innerWidth<innerHeight
   if(next){
     body.style.setProperty('--across',innerHeight+'px')
     body.style.setProperty('--short',innerWidth+'px')
   }
   if(next===turned)return
   const style=$('voyageStyle')
   if(!normalCSS){
     normalCSS=style.textContent
     wideCSS=landscapeStyle(normalCSS)
   }
   turned=next
   style.textContent=turned?wideCSS:normalCSS
   body.classList.toggle('sideways',turned)
   changed()
 }
 function orient(){
   layout()
   // Use a system lock only inside an explicitly requested fullscreen.
   // The page already works sideways if this API is absent or denied.
   const want=force&&!!element()
   if(want===locked)return
   locked=want
   try{
     if(want)window.screen.orientation?.lock?.('landscape')?.catch(()=>{})
     else window.screen.orientation?.unlock?.()
   }catch{}
 }
 if(mobile){
   tools.append(button)
   button.append(screenLabel)
   wide.onclick=()=>{
     force=!force
     wide.setAttribute('aria-pressed',String(force))
     wide.title=force?'恢复自动方向':'横屏显示'
     wide.querySelector('span').textContent=force?'还原':'横屏'
     orient()
   }
   window.addEventListener('resize',layout)
   window.addEventListener('pageshow',layout)
 }
 const available=()=>enter&&exit&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true)
 button.hidden=!mobile&&!available()
 function refresh(){
   if(element())focus=false
   syncFull()
   if(mobile)orient()
   changed()
 }
 const hint='无法全屏，已精简界面'
 function unavailable(){
   if(mobile&&!element()){
     focus=true
     notice(hint,2500)
   }else notice('浏览器未允许切换全屏')
 }
 button.onclick=async()=>{
   if(focus){
     if($('notice').textContent===hint)$('notice').style.opacity=0
     focus=false;refresh();return
   }
   try{
     if(element())await exit.call(document)
     else if(available())await enter.call(root)
     else unavailable()
   }catch{
     unavailable()
   }
   refresh()
 }
 document.addEventListener('fullscreenchange',refresh)
 document.addEventListener('webkitfullscreenchange',refresh)
 document.addEventListener('webkitfullscreenerror',()=>{unavailable();refresh()})
 syncFull()
}
