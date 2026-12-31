import {forecast,skies} from '../四时.js'
import {journey,duration} from './游程.js'

export const el=id=>document.getElementById('vf-'+id)
const pressed=(button,value)=>button.setAttribute('aria-pressed',String(value))
const number=i=>String(i).padStart(2,'0')
const clock=t=>Math.floor(t/60)+':'+number(Math.floor(t%60))
function fill(bar,n){
 bar.value=String(n)
 bar.style.setProperty('--level',100*(n-bar.min)/(bar.max-bar.min)+'%')
}
function choice(name){
 const b=document.createElement('button')
 b.textContent=name
 return b
}

export function controls(dialog,act){
 const settings=el('settings'),tools=el('tools'),flight=el('flight'),places=el('places')
 const groups=Array.from(tools.querySelectorAll('[aria-controls]'))
 const list=el('route-list'),bar=el('progress'),play=el('playback')
 const zoom=el('zoom'),people=el('people')
 let opened=null,button=null,stop=-1,playing='',clockText='',preset='current'
 let panning=false,lines=false
 function fold(focus=false){
    if(!opened)return false
    if(focus)button.focus({preventScroll:true})
    button.setAttribute('aria-expanded','false')
    opened.hidden=settings.hidden=true
    opened=button=null
    return true
 }
 function open(b){
    const panel=document.getElementById(b.getAttribute('aria-controls'))
    const same=b===button
    fold()
    if(same)return
    opened=panel;button=b
    b.setAttribute('aria-expanded','true')
    if(panel===list){
       list.hidden=false
       list.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
    }else panel.hidden=settings.hidden=false
 }
 for(const b of [...groups,places])b.onclick=()=>open(b)
 el('enter').onclick=()=>{
    opened.hidden=true;opened=el('import');opened.hidden=false
    el('address').focus()
 }
 el('import').onsubmit=e=>{
    e.preventDefault()
    if(!act.load(el('address').value)){el('address').select();return}
    el('address').value='';fold(true)
 }
 const sizes=Array.from(el('ratios').children)
 function selectRatio(label){
    for(const b of sizes)pressed(b,b.dataset.size===label)
 }
 for(const b of sizes)b.onclick=()=>{
    const [w,h]=b.dataset.size.split(':').map(Number)
    act.aspect(w?w/h:0);selectRatio(b.dataset.size)
 }
 const lights=el('skies')
 function selectSky(id){
    preset=id
    for(const b of lights.children)pressed(b,b.dataset.sky===id)
 }
 for(const [id,label] of [['current','当前'],...skies.slice(1)]){
    const b=choice(label)
    b.dataset.sky=id
    b.onclick=()=>{
       selectSky(id)
       act.weather(preset==='current'?null:forecast(preset))
    }
    lights.append(b)
 }
 function syncZoom(value){
    fill(zoom,Math.round(Math.log2(value)*100))
    el('lens').querySelector('output').textContent=value.toFixed(1)+'×'
 }
 zoom.oninput=()=>act.zoom(2**(+zoom.value/100))
 el('reset').onclick=act.reset
 function setLines(value){
    lines=value;pressed(el('lines'),lines);el('grid').hidden=!lines
 }
 function setPan(value){
    panning=value;pressed(el('pan'),panning);dialog.classList.toggle('panning',panning)
 }
 el('lines').onclick=()=>setLines(!lines)
 el('pan').onclick=()=>setPan(!panning)
 people.onclick=()=>pressed(people,act.subjects())
 el('exit').onclick=act.exit
 el('clean').onclick=act.clean
 el('photo').onclick=el('instant').onclick=act.freeze
 el('tour').onclick=act.tour
 el('shutter').onclick=el('share').onclick=()=>act.snap(false)

 journey.forEach((station,i)=>{
    const b=choice(station.name),n=document.createElement('small')
    n.textContent=number(i+1);b.prepend(n)
    b.onclick=()=>{fold(true);act.seek(station.start)}
    list.append(b)
 })
 el('prev').onclick=()=>act.next(-1)
 el('next-stop').onclick=()=>act.next(1)
 play.onclick=act.toggle
 bar.max=String(duration)
 bar.oninput=()=>act.seek(+bar.value,true)
 function progress(t,index,run){
    if(stop!==index){
       stop=index
       const title=journey[index].name
       places.querySelector('small').textContent=number(index+1)+' / '+journey.length
       places.querySelector('strong').textContent=title
       places.title='游览地点 · '+title
       Array.from(list.children).forEach((b,i)=>b.setAttribute('aria-current',String(i===index)))
       el('prev').disabled=!index
       el('next-stop').disabled=index===journey.length-1
    }
    const action=t>=duration?'retry':run?'pause':'play'
    if(action!==playing){
       playing=action
       const label={retry:'重播',pause:'暂停',play:'播放'}[action]
       play.title=label+' · 空格'
       play.setAttribute('aria-label',label)
       play.querySelector('use').setAttribute('href','#vf-'+action)
    }
    fill(bar,t)
    const label=journey[index].name+'　'+clock(t)+' / '+clock(duration)
    if(clockText!==label){
       bar.setAttribute('aria-valuetext',label)
       bar.title=label;clockText=label
    }
 }
 function mode(touring,subjects=false){
    fold()
    dialog.classList.toggle('touring',touring)
    pressed(el('tour'),touring);pressed(el('photo'),!touring)
    if((touring?tools:flight).contains(document.activeElement))el(touring?'tour':'photo').focus({preventScroll:true})
    tools.hidden=touring;flight.hidden=!touring
    setPan(false)
    if(!touring){
       selectSky('current');selectRatio('0');syncZoom(1)
       people.disabled=!subjects;pressed(people,subjects)
    }
 }
 function start(){
    setLines(false)
    el('address').value=''
 }
 return {mode,start,progress,syncZoom,fold,get panning(){return panning},get open(){return !!opened}}
}
