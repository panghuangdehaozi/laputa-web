import {edgeLimit,exportSize,linkFor} from './构图.js'

const el=id=>document.getElementById('vf-'+id)

// Copy before the WebGL presentation buffer is discarded. The frame, guides,
// buttons and preview have never been drawn on that buffer.
export function develop(model,stage,frame,ratio,portable=true){
 const gl=model.gl.getContext()
 if(gl.isContextLost())throw Error('绘图设备已断开')
 const limit=Math.min(model.gl.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
 const [width,height]=exportSize(ratio,edgeLimit(limit,navigator))
 const paper=document.createElement('canvas')
 paper.width=width;paper.height=height
 const ink=paper.getContext('2d',{alpha:false})
 if(!ink)throw Error('当前内存不足，请减小画幅')
 model.draw({...frame,live:false},width,height)
 if(gl.isContextLost()||gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height)throw Error('无法生成这张照片')
 ink.drawImage(stage,0,0)
 const encode=(sheet,type)=>new Promise(resolve=>sheet.toBlob(resolve,type,.91))
 // Encode a light, separate JPEG for the share sheet. Both files come
 // from this one exposure and no additional 3D pass is needed.
 const png=encode(paper,'image/png')
 let small=null,jpeg=null
 if(portable){
    try{
       const f=Math.min(1,2048/Math.max(width,height))
       small=document.createElement('canvas')
       small.width=Math.round(width*f);small.height=Math.round(height*f)
       const ctx=small.getContext('2d',{alpha:false})
       ctx.imageSmoothingQuality='high'
       ctx.drawImage(paper,0,0,small.width,small.height)
       jpeg=encode(small,'image/jpeg').catch(()=>null)
    }catch{}
 }
 return Promise.all([png,jpeg]).then(([file,light])=>{
    if(!file)throw Error('无法生成照片，请重试')
    const compact=light?.type==='image/jpeg'?{file:light,width:small.width,height:small.height}:null
    return {file,width,height,compact}
 }).finally(()=>{
    paper.width=paper.height=1
    if(small)small.width=small.height=1
 })
}

export function darkroom(tell,leave){
 const panel=el('print'),preview=el('image'),manual=el('manual')
 const native=el('send-image'),copy=panel.querySelector('#vf-copy')
 const caption=el('caption')
 let print=null,tip=0
 function note(text,ms=2350){
    if(!print){tell(text);return}
    clearTimeout(tip)
    caption.textContent=text
    if(ms)tip=setTimeout(()=>{if(print)caption.textContent=print.description},ms)
 }
 function clear(){
    clearTimeout(tip)
    panel.hidden=true
    preview.removeAttribute('src')
    manual.value='';manual.hidden=true
    if(print)URL.revokeObjectURL(print.url)
    print=null
 }
 function close(){clear();leave()}
 function save(photo){
    const a=document.createElement('a'),url=URL.createObjectURL(photo.file)
    a.href=url;a.download=photo.name
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
    note((photo.file.type==='image/jpeg'?'已生成分享图':'已生成原图')+'　'+photo.width+' × '+photo.height)
 }
 el('download').onclick=()=>save(print)
 el('back').onclick=close
 copy.onclick=async()=>{
    const current=print
    if(!current)return
    try{
       await navigator.clipboard.writeText(current.link)
       if(print===current){
          manual.hidden=true
          note(current.online?'风景链接已复制，可以发给朋友了。':'已复制取景码。在「摄影 → 辅助」里可以打开。')
       }
    }catch{
       if(print!==current)return
       manual.hidden=false
       manual.value=current.link
       manual.focus();manual.select()
       manual.setSelectionRange(0,manual.value.length)
       note('浏览器没有允许复制，请复制下方选中的内容。',0)
    }
 }
 native.onclick=async()=>{
    const current=print
    if(!current?.compact)return
    if(!current.data)return save(current.compact)
    try{await navigator.share(current.data)}
    catch(e){
       if(e.name!=='AbortError'&&print===current){
          current.data=null
          labelShare()
          note('系统分享不可用，可以先保存分享图。')
       }
    }
 }
 function labelShare(){
    const {compact,data}=print
    native.hidden=!compact
    if(!compact)return
    native.querySelector('span').textContent=data?'分享图片':'保存分享图'
    native.querySelector('use').setAttribute('href',data?'#vf-send':'#vf-file')
    native.title='JPEG · '+compact.width+' × '+compact.height+' · '+Math.ceil(compact.file.size/1024)+' KB'
 }
 function show(photo,plate,title,quick){
    const date=new Date()
    const stamp=[date.getHours(),date.getMinutes(),date.getSeconds()].map(x=>String(x).padStart(2,'0')).join('')
    const day=[date.getFullYear(),date.getMonth()+1,date.getDate()].map(x=>String(x).padStart(2,'0')).join('')
    photo.name='拉普达_'+title+'_'+day+'_'+stamp+'.png'
    if(quick){save(photo);return}
    const online=/^https?:$/.test(location.protocol)
    let link
    try{link=linkFor(plate,location.href)}catch{link=null}
    clear()
    print={...photo,url:URL.createObjectURL(photo.file),online,link}
    panel.classList.toggle('vf-upright',photo.height>photo.width)
    preview.src=print.url
    el('photo-title').textContent=title
    el('pixels').textContent=[photo.width+' × '+photo.height,'PNG',(photo.file.size/1048576).toFixed(1)+' MB'].join('　·　')
    copy.hidden=!link
    copy.querySelector('span').textContent=online?'复制风景链接':'复制取景码'
    caption.textContent=print.description=!link?'这处机位超出分享范围，仍可保存原图。':online?'链接保留机位、画幅与天气。想留下人物和此刻的动作，请保存原图。':
       '在摄影模式的「辅助」里打开取景码，可重访这处风景。人物和动作保留在原图里。'
    const {compact}=print
    if(compact)compact.name=photo.name.replace('.png','_分享.jpg')
    if(compact&&navigator.canShare&&navigator.share){
       try{
          const data={files:[new File([compact.file],compact.name,{type:compact.file.type})],title:'拉普达 · '+title}
          if(navigator.canShare(data))print.data=data
       }catch{}
    }
    labelShare()
    panel.hidden=false
    panel.querySelector('section').scrollTop=0
    el('download').focus({preventScroll:true})
 }
 return {show,close,clear,get active(){return !panel.hidden}}
}
