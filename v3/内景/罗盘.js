import {unitM,route,hall,tree,memorial,gate,shrine,crystal,coreLevel,sanctum,deckWidth} from '../中轴.js'

const {PI,sin,cos}=Math
const sand='#f5d99f',ink='#113945'
const track=route.map(([x,,z])=>[x,z])
const rim=[]
for(let z=18;z<108;z+=3)rim.push([deckWidth(z),z],[deckWidth(z),z+3])
const deck=[...rim,...rim.map(([x,z])=>[-x,z]).reverse()]

// Draw in the same metre coordinates as the walkthrough. A map of the
// overlying terraces would hide both the drop and the way out of the room.
export function insideChart(c,id,dx,dz,scale,detail){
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
 if(detail){c.fillStyle=heart?'#122c42':'#183f40';c.fillRect(-320,-320,640,640)}
 if(heart){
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
