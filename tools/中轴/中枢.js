import * as T from 'three'
import {machinery as top,coreLevel as lower,crystal} from '../../v3/中轴.js'
import {rng} from '../../v2/造型.js'
import {batch,PI,cos,sin} from '../../v3/内景/造型.js'

// The viewer looks in from the south. Leave the forward half of the
// drum open, including the floor, so the whole root profile stays legible.
export function chambers(group){
 const stone=batch(),inlay=batch(),R=rng(813)
 const ring=(r,y,angle)=>[r*cos(angle),y,-r*sin(angle)]
 function profile(a,b,c,d,color){
   for(let j=0;j<=64;j++){
     const u=j*PI/64
     stone.point(ring(a,b,u),color)
     stone.point(ring(c,d,u),color)
     if(j)stone.strip(2,false)
   }
 }
 function band(r,y,t,h,color){
   profile(r,y,r,y+h,color)
   profile(r+t,y,r+t,y+h,color)
   profile(r,y,r+t,y,color)
   profile(r,y+h,r+t,y+h,color)
   for(const s of [-1,1])stone.box([s*(r+t/2),y+h/2,0],[t,h,.44],color)
 }
 for(const room of [top,lower]){
   const {floor:b,ceiling:t,r}=room
   const isCore=room===lower
   const trim=isCore?0x75d5ca:0xbca474
   const thickness=3,inner=isCore?55:12
   band(r,b,thickness,t-b,0x23363e)
   band(inner,b-2.5,r+thickness-inner,2.5,0x435257)
   band(isCore?77:8,t,r+thickness-(isCore?77:8),2.3,0x48585c)
   band(r-.82,b,4.5,1.32,trim)
   band(r-.82,t-1.32,4.5,1.32,trim)
   for(const side of [-1,1]){
     for(const y of [t,b]){
       const rin=y===b?inner:isCore?77:8
       inlay.box([side*(r+3+rin)/2,y,0],[r+3-rin,.74,1.04],trim)
     }
     inlay.box([side*(r+1.5),(t+b)/2,.4],[.63,t-b,.48],trim)
   }
   const sectors=isCore?23:17
   for(let j=0;j<sectors;j++){
     const angle=PI*(j+.5)/sectors,yaw=-PI/2+angle
     const h=(t-b-5)/(isCore?4:5)
     for(let i=0;i<(isCore?4:5);i++){
        stone.box(ring(r-.17,b+2.5+h*(i+.5),angle),
          [r*PI/sectors-.38,h-.42,.72],[0x263c46,0x2b434e,0x354d56][(j*17+i*7)%3],yaw)
     }
     if(!isCore)continue
     // Shallow, dark recesses below the upper cornice.
     const w=4.55
     stone.box(ring(r-1,b+24,angle),[w*2,48,.97],0x102632,yaw)
     const arch=[]
     for(let i=0;i<=14;i++){
       const a=PI*i/14
       arch.push(ring(r-1.7,b+48+w*sin(a),angle+w*cos(a)/(r-1.7)))
     }
     arch.unshift(ring(r-1.7,b,angle+w/(r-1.7)))
     arch.push(ring(r-1.7,b,angle-w/(r-1.7)))
     stone.tube(arch,Array(arch.length).fill(.77),0x40575c,6,44,j,0)
   }
 }
 // A ring of fixed sockets surrounds an open well. Suspended pieces
 // are separate solids with staggered heights and inset linear glyphs.
 const pieces=[]
 function monolith(x,y,z,w,h,d,a,active){
   const block=active?0x405764:0x293e49
   const ink=active?0x85bac1:0x516b78
   const detail=(u,v,l,b)=>inlay.box([x+u*cos(a)+(d/2+.04)*sin(a),y+v,z-u*sin(a)+(d/2+.04)*cos(a)],[l,b,.1],ink,a)
   stone.box([x,y,z],[w,h,d],block,a)
   stone.box([x,y+h/2,z],[w-.2,.2,d-.2],active?0x8db5bf:0x526671,a)
   for(const sign of [-1,1]){
     detail(0,sign*h*.428,w*.86,.15)
     detail(sign*w*.42,0,.15,h*.85)
   }
   for(let i=0;i<4;i++){
     const side=(i%2?1:-1),u=(i-1.5)*w*.165
     const len=h*R(.17,.5),y0=side*h*.308
     detail(u,y0-side*len/2,.18,len)
     detail(u+.07*w,y0-side*len,.14*w,.18)
   }
   pieces.push({x,y,z,w,h,d})
 }
 const {r,floor:b}=top
 for(let j=0;j<13;j++){
   const a=PI*(j+.5)/13
   const [x,,z]=ring(r-8,0,a)
   monolith(x,b+R(6,11),z,8.45,10,10,a-PI/2,false)
 }
 for(const [x,h,z,w,yaw] of [
   [-36,27,-8,11,.28],[-22,20,4,8,-.34],[-14,33,-4,9,.25],
   [-1,24,1,9,-.22],[11,32,-6,8,.31],[19,16,4,10,-.44],
   [31,25,0,8,.22],[39,35,-8,6,-.13],[-33,10,6,8,.23],[35,9,6,9,-.21]
 ])monolith(x,b+h,z,w,w*1.15,w*.94,yaw,true)
 band(10,b-1,2,2.2,0x649caa)
 for(let i=0;i<7;i++){
   const a=PI*i/6
   const h=R(3,10)
   stone.box(ring(8,b+h/2,a),[2.6,h,2.6],0x73adbb,a)
 }
 const wall=stone.put(group,{},false)
 wall.name='半球内壁 · 上层机房与下层中枢室'
 inlay.put(group,{emissive:0x173639},false)
 const light=new T.PointLight(0x61d7ff,1350,62,1.8)
 light.position.set(crystal.x,b+9,crystal.z+8)
 group.add(light)
 return {wall,pieces}
}
