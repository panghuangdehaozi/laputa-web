import {plan,principal,harbour} from './旅图.js'
import {landmarks,crystals} from './见闻.js'
import {insideChart,lowerSheet} from '../../v3/内景/罗盘.js'
const {PI,atan2,hypot,abs}=Math
const tau=2*PI
export function compass(book,open,onChange,bases=[]){
 const canvas=document.getElementById('minimap'),c=canvas.getContext('2d')
 const north=document.getElementById('north'),zoom=document.getElementById('mapZoom')
 const trail=[]
 let follow=true,rotate=false,dirty=true,oldX,oldY,oldZ,oldLayer,oldYaw,oldHeading,oldMode,oldAngle,oldPulse,oldCount
 north.onclick=()=>{rotate=!rotate;north.setAttribute('aria-pressed',String(rotate));dirty=true;onChange?.()}
 zoom.onclick=()=>{
    follow=!follow
    zoom.toggleAttribute('data-overview',!follow)
    zoom.textContent=follow?'看全城':'看附近'
    zoom.title=follow?'看全城，缩小地图比例':'看附近，放大地图比例'
    zoom.setAttribute('aria-label',zoom.title)
    dirty=true;onChange?.()
 }
 canvas.parentElement.onclick=open
 function circle(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function paint(hero,camera,pilot,route){
    const {at,heading}=hero,{x,y,z}=at,room=hero.nav.room,port=lowerSheet(hero)||!room&&y<10,layer=room||port
    const size=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2))
    if(!size)return
    const m=camera.matrixWorld.elements
    const yaw=atan2(-m[8],-m[10]),angle=Math.atan(1/camera.projectionMatrix.elements[0])
    const count=book.seen.size+book.lit.size
    const pulse=!room&&book.nearby(at,3)?Math.floor(performance.now()/96):0
    if(!dirty&&size===canvas.width&&oldLayer===layer&&oldMode===pilot&&abs(y-oldY)<.1&&abs(x-oldX)<.012&&abs(z-oldZ)<.012&&
       abs(yaw-oldYaw)<.005&&abs(heading-oldHeading)<.005&&angle===oldAngle&&pulse===oldPulse&&count===oldCount)return
    if(oldLayer!==layer||oldMode!==pilot||hypot(x-oldX,z-oldZ)>3)trail.length=0
    oldLayer=layer;oldMode=pilot;oldX=x;oldY=y;oldZ=z;oldYaw=yaw;oldHeading=heading;oldAngle=angle
    oldPulse=pulse;oldCount=count;dirty=false
    if(size!==canvas.width)canvas.width=canvas.height=size
    c.setTransform(size/164,0,0,size/164,size/2,size/2)
    c.clearRect(-82,-82,164,164)
    circle(0,0,82,'#b68546');circle(0,0,80,'#f6df98');circle(0,0,79,'#174340')
    const turn=rotate?yaw+PI:0
    const scale=!follow?1.18:room==='heart'?11.2:room?7.2:2.2,ox=follow?x:0,oz=follow?z:0
    const px=(x-ox)*scale,pz=(z-oz)*scale
    c.save();c.rotate(turn)
    c.save();circle(0,0,66,'#dce7d9');c.clip()
    if(room&&follow)insideChart(c,room,-ox*scale,-oz*scale,scale,true,at)
    else{
       // A missing or detached transfer still takes the local path.
       if(!bases[+port]?.width)bases[+port]=plan(port,false,512)
       const base=bases[+port]
       c.drawImage(base,(-56-ox)*scale,(-56-oz)*scale,112*scale,112*scale)
       if(room==='heart')insideChart(c,room,0,0,scale,false,at)
       for(const [,u,v] of port?harbour:principal)circle((u-ox)*scale,(v-oz)*scale,1.12,'#644522')
    }
    let nearest=null,best=Infinity
    if(!room)for(const p of landmarks)if(port===(p.layer==='dock')){
       if(!book.seen.has(p.id)){
          const d=(p.x-x)**2+(p.z-z)**2+(p.y-y)**2
          if(d<best){nearest=p;best=d}
          continue
       }
       circle((p.x-ox)*scale,(p.z-oz)*scale,2.5,'#17584d')
       circle((p.x-ox)*scale,(p.z-oz)*scale,1.5,'#ffce6b')
    }
    if(pilot){
       const last=trail.at(-1)
       if(!last||hypot(last[0]-x,last[1]-z)>.27){trail.push([x,z]);if(trail.length>100)trail.shift()}
       route=trail
    }
    c.beginPath()
    for(let i=Math.max(0,route.length-360);i<route.length;i++){
       const [u,v,start]=route[i]
       c[start?'moveTo':'lineTo']((u-ox)*scale,(v-oz)*scale)
    }
    c.strokeStyle='#aa4226';c.lineWidth=1.6;c.setLineDash([3,2]);c.stroke();c.setLineDash([])
    c.translate(px,pz)
    c.beginPath();c.moveTo(0,0);c.arc(0,0,49,PI/2-yaw-angle,PI/2-yaw+angle);c.closePath()
    c.fillStyle='#fffae19c';c.fill()
    c.rotate(-heading)
    c.fillStyle=pilot?'#eda632':'#c83d22';c.strokeStyle='#fff6d0';c.lineWidth=1.7
    c.beginPath()
    const path=pilot?[[0,10],[3,4],[11,0],[10,-4],[3,-2],[1,-8],[-1,-8],[-3,-2],[-10,-4],[-11,0],[-3,4]]:[[0,10],[6,-7],[0,-4],[-6,-7]]
    for(const [a,b] of path)c.lineTo(a,b)
    c.closePath();c.stroke();c.fill()
    c.rotate(heading)
    if(!room)for(const p of crystals)if(port===(p.layer==='dock')){
       const lit=book.lit.has(p.id)
       if(!lit&&hypot(p.x-x,p.y-y,p.z-z)>3)continue
       // Keep nearby pings clear of the arrow's tip at map scale.
       const d=hypot(p.x-x,p.z-z)
       const k=Math.max(scale,19/Math.max(.000001,d))
       const u=d<.000001?19:(p.x-x)*k,v=d<.000001?0:(p.z-z)*k
       if(!lit)circle(u,v,5+2*Math.sin(pulse*.51),'#00dfff77')
       circle(u,v,2.7,'#006e74');circle(u,v,1.8,lit?'#ffe588':'#92ffff')
    }
    c.restore()
    if(nearest){
       const a=atan2(nearest.z-z,nearest.x-x)
       c.beginPath();c.arc(0,0,66.5,a-.108,a+.108)
       c.strokeStyle='#fce095ae';c.lineWidth=2.7;c.stroke()
    }
    c.textAlign='center';c.textBaseline='middle';c.font='bold 10px Georgia'
    for(let i=0;i<72;i++){
       if(i%18===0){
          c.fillStyle=i?'#ffecc1':'#ffb46b'
          c.fillText('NESW'[i/18],0,-72)
       }else if(i%18!==1&&i%18!==17){
          c.fillStyle='#e1c78f';c.fillRect(-.54,-76,1.08,i%3?3:6)
       }
       c.rotate(tau/72)
    }
    c.restore()
    north.style.transform='rotate('+turn+'rad) translateY(-44%)'
 }
 return paint
}
