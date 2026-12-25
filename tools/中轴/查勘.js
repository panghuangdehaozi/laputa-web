import * as T from 'three'
import {shrine,memorial,portal,visitor,keel,crystal,machinery,coreLevel,chamberPose,sanctum,rootWalk,stations,stepAt,forward,spanAt} from '../../v3/中轴.js'
import {unpack,mesh,v,PI,sin,cos} from '../../v3/内景/造型.js'
import {grove} from '../../v3/内景/林地.js'
import {hallDoor,shell,sky} from '../../v3/内景/门厅.js'
import {wood,stele} from '../../v3/内景/树身.js'
import {heart,cutaway} from '../../v3/内景/深根.js'
import {chambers} from './中枢.js'
import {roomViews,heroView,coreView,coreStops,narrowFrame,rootHall} from '../../v3/内景/根厅.js'
import {drawPlan} from './图版.js'

const $=s=>document.querySelector(s)
const canvas=$('canvas'),status=$('#status'),scroller=$('#position')
const views=[
 ['南塔石桥','水庭南塔','沿现有石桥入门。门洞净宽 9.4 米，起拱净高 10 米。',portal(-1.25,2.7,-29.4),portal(0,4,2),49],
 ['门内','拱廊尽头','通过门洞后，拱廊逐渐放宽。沿同一条路走到林缘。',portal(0,visitor.eye,21),portal(.6,4,59),56],
 ['初见巨树','走出拱廊','从林缘走到碑前，树脚的水平视角从约 '+Math.round(spanAt(stations.forest))+'° 增至 '+Math.round(spanAt(stations.end))+'°。',shrine(-36,visitor.eye,105),shrine(8,21,41),55],
 ['林下','巨树之下','从草地观察人物、板根和墓碑的比例。前方为树根间的空地。',shrine(-22,2.12,93),shrine(-2,9.6,56),47],
 ['仰望','树梢的天光','墙与顶向内透光。薄线表示屋面尺度和弧度，尚未定下玻璃分格。',shrine(-35,visitor.eye,88),shrine(25,83,49),65],
 ['碑前','两道根之间','身高以项目原模型为准。石碑宽 4.8 米、高 11.6 米，停步处离碑面 16 米。',shrine(5,2.1,80),shrine(-.3,5.23,55),41],
 ['整城剖面','巨树与黑色半球','沿树干向下，主根绕过半球内的巨石机房，在第二层包住飞行石。',[100,-26,1190],[0,-150,0],47],
 heroView,
 ['平面与尺寸','从水庭到树心','俯视图与纵剖面各按比例绘制。'],
 ['半球分层','半球内部','一层是巨石机房。树根在二层中枢室包住飞行石，再向下伸到壳底。',[0,keel.y-56,303],[0,keel.y-84,0],42],
 ...roomViews
]
const S=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.055,2700)
const group=()=>{const g=new T.Group();S.add(g);return g}
const outside=group(),inside=group(),level=group(),timber=group(),figures=group()
const depth=group(),section=group(),hall=group()
let sanctuary,switched=true
const top=sky(S)
const hemi=new T.HemisphereLight(0xf0fcff,0x889583,1)
const sun=new T.DirectionalLight(0xffedd2,2.14)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.042
sun.shadow.bias=-.00031
sun.shadow.radius=2
S.add(sun,sun.target,hemi)
const render=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})
render.shadowMap.enabled=true
render.shadowMap.type=T.PCFSoftShadowMap
render.shadowMap.autoUpdate=false
const master=new T.Vector3()
let index=3,distance=0,walk=false,needs=false,offset=0,lift=0,zoom=1,startFov
let approach,step,actors,portrait=false
function lighting(i){
 const under=coreView(i),diagram=i===6||i===9
 sanctuary.show(under)
 outside.visible=i<=1
 inside.visible=i<6;level.visible=i<6;figures.visible=i>=2&&i<6&&!walk
 depth.visible=diagram||under;section.visible=diagram
 timber.visible=!under&&i!==9
 top.visible=!diagram&&!under
 S.background=new T.Color(under?0x06191e:0x152e33)
 S.fog=under?new T.FogExp2(0x081e23,.012):diagram?null:new T.FogExp2(0xa5c5bd,.0048)
 sun.color.setHex(under?0x89d2e9:0xfff5d4)
 const pos=diagram?[0,-124,0]:under?[0,crystal.y,0]:i<2?portal(0,0,-7):shrine(-6,3,72)
 sun.target.position.set(...pos)
 sun.position.copy(sun.target.position).add(v(-104,159,89))
 const r=i<2?45:80
 Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:7,far:425})
 sun.shadow.camera.updateProjectionMatrix()
 render.shadowMap.enabled=!under&&!diagram
 render.shadowMap.needsUpdate=true
 sun.intensity=under?.89:diagram?2.24:2.41
 hemi.intensity=under?.81:diagram?1.22:1.09
}
function sectionNotes(){
 const host=$('#levels')
 if(index!==9||cam.aspect<1.46||canvas.clientWidth<910){
   host.replaceChildren()
   return
 }
 const w=cam.aspect*900
 let marks=''
 function mark(room,side,title,subtitle,color){
   const p=v(side*(room.r+3),(room.floor+room.ceiling)/2,0).project(cam)
   const x=(1+p.x)*w/2,y=(1-p.y)*450
   const edge=x+side*102,tx=edge+side*15
   if(p.z>1||y<191||y>785||tx<186||tx>w-186)return
   marks+=`<g fill="${color}" text-anchor="${side===1?'start':'end'}">
    <path d="M${x} ${y}H${edge}" stroke="${color}" stroke-width="1.35"/>
    <circle cx="${x}" cy="${y}" r="4"/>
    <text x="${tx}" y="${y-4}" font-size="23" font-weight="600">${title}</text>
    <text x="${tx}" y="${y+26}" fill="#d7e4db" font-size="17">${subtitle}</text>
   </g>`
 }
 const depth=y=>(keel.y-y).toFixed(0)
 mark(machinery,-1,'一层　巨石机房','深 '+depth(machinery.ceiling)+'–'+depth(machinery.floor)+' 米','#ffda90')
 mark(coreLevel,1,'二层　中枢室','石心深 '+depth(crystal.y)+' 米','#83eee1')
 host.innerHTML=`<svg viewBox="0 0 ${w} 900">${marks}</svg>`
}
function draw(){
 needs=false
 if(index===8)return
 cam.rotation.set(T.MathUtils.clamp(lift,-1.548,1.548),offset,0,'YXZ')
 cam.fov=T.MathUtils.clamp(startFov*zoom,19,87)
 cam.updateProjectionMatrix()
 render.render(S,cam)
 sectionNotes()
}
function request(){if(!needs){needs=true;requestAnimationFrame(draw)}}
function resize(){
 const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
 render.setPixelRatio(Math.min(devicePixelRatio||1,2,2250/Math.max(w,h)))
 render.setSize(w,h,false)
 const narrow=w/h<.81
 cam.aspect=w/h
 if(portrait!==narrow){
   portrait=narrow
   if(!walk&&index!==8){
     frame(index)
     if(coreView(index))setDistance(sanctum.entrance-cam.position.z)
   }
   else if(walk&&coreView(index))visit(distance)
 }
 request()
}
function aim(p,q,fov){
 cam.position.set(...p)
 master.set(...q)
 cam.lookAt(master)
 const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
 offset=e.y;lift=e.x;zoom=1;startFov=fov
}
function caption(title,body){
 $('#title').textContent=title
 $('#note').textContent=body
}
function frame(i){
 const [,,,p,q,lens]=views[i]
 if(portrait&&i===3)aim(shrine(-15,1.66,103),shrine(-1.18,10.1,59),63)
 else if(portrait&&i===5)aim(shrine(.6,1.66,89),shrine(-1.85,6.75,60),56)
 else if(portrait&&i===6)aim([140,27,2310],q,53)
 else if(portrait&&i===9)aim([0,keel.y-56,510],q,54)
 else if(portrait&&coreView(i))aim(...(narrowFrame(i)||[p,q,83]))
 else aim(p,q,lens)
}
function activate(i){
 index=i;walk=false
 $('#levels').replaceChildren()
 $('#board').hidden=i!==8
 $('#track').hidden=i>=6&&!coreView(i)
 scroller.max=coreView(i)?rootWalk:stations.end
 $('#track label').textContent=coreView(i)?'中枢石桥':'步行路线'
 if(coreView(i))setDistance(portrait&&narrowFrame(i)?sanctum.entrance-narrowFrame(i)[0][2]:coreStops[i])
 $('#stage').classList.toggle('map',i===8)
 document.querySelectorAll('nav button').forEach((b,k)=>b.setAttribute('aria-pressed',i===k))
 const [,title,desc]=views[i]
 caption(title,desc)
 if(i===8)return
 const s=[2,stations.door+21,stations.forest+7,stations.end-32,stations.end-41,stations.end-6][i]
 if(s!=null)setDistance(s)
 lighting(i)
 frame(i);resize()
}
function setDistance(s){
 distance=s;scroller.value=s
 $('output').textContent=Math.round(s)+' m'
}
function visit(s){
 if(coreView(index)){
   walk=true
   setDistance(T.MathUtils.clamp(s,0,rootWalk))
   const [p,q,lens]=chamberPose(distance)
   aim(p,q,portrait?85:lens)
   caption('沿着石桥','视高 1.45 米。轻触控制黑石或按 E 切换光线。')
   request()
   return
 }
 const was=walk;walk=true
 const a=stations.door,b=stations.forest
 const k=s<a+4?0:s<b-3?1:2
 if(index!==k||!was){
   index=k;lighting(k);document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed','false'))
 }
 s=T.MathUtils.clamp(s,0,stations.end)
 setDistance(s)
 const [x,,z]=stepAt(s)
 // The existing bridge rises above the water, then returns to the sill.
 const y=s<a+1.6?step(x,z):0
 const az=forward(s),turn=T.MathUtils.smoothstep(s,b-5,b+11)
 const final=T.MathUtils.smoothstep(s,stations.end-13,stations.end)
 const target=shrine(0,0,55)
 const goal=Math.atan2(target[0]-x,target[2]-z)
 const angle=az+Math.atan2(sin(goal-az),cos(goal-az))*turn*(.79+.21*final)
 const look=.052+turn*.19
 aim([x,visitor.eye+y,z],[x+sin(angle),visitor.eye+y+look,z+cos(angle)],60)
 caption(s<a?'走过水庭石桥':s<b?'门后的拱廊':s<stations.end-15?'林缘与树干':'碑前空地',
    '视高 1.45 米　·　拖动查看四周　·　离停步处 '+(stations.end-s).toFixed(1)+' 米')
 figures.visible=s>=b-5&&s<stations.end-5
 request()
}
let changeFrame=0
function toggleStone(){
 if(!coreView(index))return
 switched=!switched
 const target=switched?1:0,power=sanctuary.kit.active
 const t0=performance.now(),initial=power.value
 cancelAnimationFrame(changeFrame)
 const ms=matchMedia('(prefers-reduced-motion: reduce)').matches?0:520
 const set=t=>{
   const k=ms?T.MathUtils.smoothstep(t-t0,0,ms):1
   power.value=T.MathUtils.lerp(initial,target,k)
   request()
   if(k<1)changeFrame=requestAnimationFrame(set)
 }
 set(t0)
}
function controls(){
 const nav=$('nav')
 views.forEach(([name],i)=>{
    const b=document.createElement('button')
    b.textContent=name;b.onclick=()=>activate(i);nav.appendChild(b)
 })
 scroller.max=stations.end
 scroller.addEventListener('input',()=>visit(+scroller.value))
 let pointer,tap
 canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   tap=pointer=[e.clientX,e.clientY]
 }
 canvas.onpointerup=e=>{
   if(!coreView(index)||!tap||Math.hypot(tap[0]-e.clientX,tap[1]-e.clientY)>6)return
   const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster()
   ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},cam)
   const hit=ray.intersectObjects(sanctuary.buttons,false)[0]
   if(hit){
     ray.far=hit.distance-.02
     if(!ray.intersectObjects([sanctuary.secondary,sanctuary.edges,sanctuary.wall],false).length)toggleStone()
   }
 }
 canvas.onpointermove=e=>{
   if(!pointer)return
   const dx=e.clientX-pointer[0],dy=e.clientY-pointer[1]
   offset+=dx*.004*zoom;lift+=dy*.004*zoom
   pointer=[e.clientX,e.clientY];request()
 }
 canvas.onlostpointercapture=()=>{pointer=null}
 canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(.001*e.deltaY),.4,1.7);request()}
 window.onresize=resize
 window.onkeydown=e=>{
   if(e.key==='Escape'){document.body.classList.remove('clean');activate(index);return}
   if(e.key==='h'||e.key==='H')document.body.classList.toggle('clean')
   if(/^[0-9]$/.test(e.key))activate(e.key==='0'?9:+e.key-1)
   if(!e.repeat&&e.key.toLowerCase()==='e')toggleStone()
   if(['w','s','W','S'].includes(e.key)&&(index<6||coreView(index)))visit(distance+(e.key.toLowerCase()==='w'?1:-1)*(e.shiftKey?4:.6))
 }
 $('#hide').onclick=()=>document.body.classList.toggle('clean')
 $('#reset').onclick=()=>activate(index)
}
async function start(){
 const [bank,...people]=await Promise.all(window.surveyData.map(unpack))
 delete window.surveyData
 approach=mesh(outside,bank,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
 const ray=new T.Raycaster()
 step=(x,z)=>{
   ray.set(v(x,1.7,z),v(0,-1,0));ray.far=2.7
   return ray.intersectObject(approach,false)[0]?.point.y||0
 }
 actors=people.map((g,i)=>{
   const o=mesh(figures,g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
   o.position.set(...shrine(...[[-4,0,69.7],[-1.85,0,71.2],[-1.02,0,71.3]][i]))
   o.rotation.y=memorial.angle+PI-[.31,.04,.04][i]
   return o
 })
 hallDoor(inside);shell(level);grove(level)
 stele(timber,{trunk:wood(timber)})
 const source=heart(depth)
 sanctuary=rootHall(hall,source)
 cutaway(section);chambers(section)
 drawPlan($('#board'),source.lines);controls()
 status.hidden=true
 activate(7)
 window.study={activate,visit,draw,actors,step,render,cam,S,views,sanctuary}
}
start().catch(e=>{status.hidden=false;status.textContent='无法打开尺度样板　'+e.message;console.error(e)})
