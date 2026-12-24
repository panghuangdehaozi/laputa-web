import {unitM,route,hall,tree,memorial,gate,shrine,crystal,coreLevel,sanctum,deckWidth} from '../中轴.js'

import {spoke,engine,descent,sea,spiral} from './地脉.js'

const {PI,sin,cos}=Math
const sand='#f5d99f',ink='#113945'
const track=route.map(([x,,z])=>[x,z])
const rim=[]
for(let z=18;z<108;z+=3)rim.push([deckWidth(z),z],[deckWidth(z),z+3])
const deck=[...rim,...rim.map(([x,z])=>[-x,z]).reverse()]

// The top and bottom walks share the same plan coordinates. Choose the
// occupied storey as the turn passes midway down the shaft, and separate
// the corresponding trail so it never appears to cross a ceiling.
export const lowerSheet=w=>!!w.nav.berth||w.nav.room==='heart'
export const underBridge=at=>at?.y<sea(.5*(engine+sanctum.deck))
function palace(c,path,disk,point,at,detail){
 const deep=underBridge(at),dim='#43646a',copper='#895833',gold='#fff4bf'
 const line=(u,w=11,h='#99794e')=>{path(u,w+3,sand);path(u,w,h)}
 const span=(t,theta,R)=>[Math.sin(t*theta)*R,-Math.cos(t*theta)*R]
 const sample=(n,project)=>Array.from({length:n+1},(_,i)=>project(i/n,i))
 const ring=(x,z,r,n=36)=>sample(n,t=>[x+sin(t*PI*2)*r,z+cos(t*PI*2)*r])
 if(!detail){
    disk(0,0,289,'#416467')
    disk(0,0,281,'#224754')
    for(const r of [243,251,268])path(ring(0,0,r,100),1.61,'#75a39970')
    for(let i=0;i<48;i++)disk(...span(i,PI/24,263),i%4?1.42:3.41,'#a1c8ac6b')
 }
 c.save()
 if(deep)c.globalAlpha=.43
 const half=3.5*spoke
 const bow=(r,inv=1)=>sample(52,t=>span(inv*(2*t-1),half,r))
 path([...bow(299),...bow(265,-1)],1.77,sand,'#9c865f')
 path(bow(281),2.87,'#87d5c6')
 for(let i=-3;i<=3;i++){
    line([span(i,spoke,319),span(i,spoke,288)],19)
    for(const q of [-.27,.27])disk(...span(i+q,spoke,286),3.05,copper)
 }
 const {z,end}=descent
 path([[-42,-267],[42,-267],[42,z],[-42,z]],1.8,sand,'#c59a5d')
 for(const s of [-1,1]){
    for(let i=0;i<5;i++){
       const d=-267+16*i
       disk(15*s,d,3.16,copper)
       disk(32*s,d,5.18,'#f3c967')
    }
 }
 path([[0,-279],[0,-195]],4.17,gold)
 line([[0,z],[0,end+10]],descent.half*2)
 for(let i=z+4;i<end;i+=5)path([[-6.9,i],[6.9,i]],1.2,sand)
 for(const t of [-.34,.34])path([[t*15,-151],[0,-145]],1.88,gold)
 c.restore()
 const {r,z:axis}=spiral
 const round=ring(0,axis,r,58)
 disk(0,axis,48,'#18313d')
 line(round,2*spiral.half,'#728d81')
 for(let i=0;i<36;i++){
    const t=i*PI/18
    path([[sin(t)*36,axis+cos(t)*36],[sin(t)*44,axis+cos(t)*44]],1.5,sand)
 }
 if(!deep){
    line([[0,0],[0,axis-r]],12,dim)
    disk(0,0,48,sand)
    disk(0,0,46,'#48717a')
    for(const d of [13,27,36])path(ring(0,0,d),.85,'#90c9b8')
    for(let i=0;i<12;i++)if(i%6)disk(...span(i,PI/6,27),4.3,'#163942')
    path([[0,-44],[0,44]],2.17,gold)
    point(0,0,5)
 }
 if(deep)line([[0,92],[0,axis+r]],11.66,'#588482')
 else{
    c.setLineDash([3,3])
    path([[0,119],[0,axis+r]],2.23,'#7cafad')
    c.setLineDash([])
 }
 point(0,axis+(deep?r:-r),4.22)
}
// Draw in the same metre coordinates as the walkthrough. A map of the
// overlying terraces would hide both the drop and the way out of the room.
export function insideChart(c,id,dx,dz,scale,detail,at){
 c.save()
 c.translate(dx,dz)
 c.scale(scale/unitM,scale/unitM)
 c.lineJoin=c.lineCap='round'
 const path=(p,w,color,fill)=>{
   c.beginPath()
   for(const point of p)c.lineTo(...point)
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 const disk=(x,y,r,fill,rz=r)=>{
   c.beginPath();c.ellipse(x,y,r,rz,0,0,PI*2);c.fillStyle=fill;c.fill()
 }
 const point=(x,y,r)=>{disk(x,y,r,ink);disk(x,y,r*.72,'#ffbb47')}
 const heart=id==='heart'
 if(detail){c.fillStyle=heart?'#122c42':'#183f40';c.fillRect(-391,-398,782,797)}
 if(heart){
   palace(c,path,disk,point,at,detail)
   if(!underBridge(at)){c.restore();return}
   const r=coreLevel.r
   disk(0,0,r+1,sand)
   const shade=c.createRadialGradient(0,0,0,0,0,r)
   shade.addColorStop(0,'#319099');shade.addColorStop(.41,'#1f545c');shade.addColorStop(1,'#122c42')
   disk(0,0,r,shade)
   for(let i=0;i<28;i++){
      const a=i*PI/14
      disk(sin(a)*(r-3),cos(a)*(r-3),3,'#60807d')
   }
   path(deck,1.45,'#eccd87','#788981')
   for(let z=22;z<108;z+=3){
      const w=deckWidth(z)-.8
      path([[-w,z],[w,z]],.56,'#57655d')
   }
   const {x,z}=sanctum.console
   point(x,z,3.85)
   point(0,sanctum.entrance,4.1)
   const b=crystal.r
   path([[0,-b],[-.76*b,-3],[-6,6],[0,b],[6,6],[.76*b,-3]],1.2,'#92f9fd','#007dba')
   path([[0,-b],[-2,2],[0,b],[4,0]],.4,'#fff8d4','#eaffff')
 }else{
   disk(0,0,hall.rx+2,sand,hall.rz+2)
   disk(0,0,hall.rx,'#89b687',hall.rz)
   for(let i=0;i<51;i++){
     const a=i*2.4
     if(a%(2*PI)>5.37)continue
     const r=tree.foot+20+i%6*5
     disk(sin(a)*r,cos(a)*r,7+i%9,i%2?'#658d63':'#538361')
   }
   disk(0,0,tree.foot,'#4f693f')
   for(let i=0;i<19;i++){
     const a=i*2*PI/19
     path([[sin(a)*32,cos(a)*32],[sin(a+.1)*53,cos(a+.1)*53],[sin(a)*65,cos(a)*65]],4,'#665d38')
   }
   disk(0,0,tree.shaft,'#675c38')
   path(track.slice(3,8),13,sand)
   path(track.slice(3,8),11,'#8e8066')
   path(track,4.4,'#ffe6ae')
   const [x,,z]=shrine(0,0,memorial.face)
   point(x,z,5);point(gate.x,gate.z,5)
 }
 c.restore()
}
