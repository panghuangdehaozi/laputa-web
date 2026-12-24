import * as T from 'three'
import {rng} from '../../v2/造型.js'
import {hall,portal,inPortal,distanceToPath} from '../中轴.js'
import {canopy,glade} from './野花.js'
import {batch,shaderDetail,tau,sin,cos,max,abs,hypot} from './造型.js'

// Keep the view of the inscription open where the gallery first meets the
// forest. Only woody stems, stone and the actual terrain stop a traveller.
export function grove(group,parts={}){
 const R=rng(2394),turf=batch(),grove=batch(),leaves=canopy(group)
 const ring=(a,k=1,y=0)=>[hall.rx*sin(a)*k,y,hall.rz*cos(a)*k]
 function clearing(x,z){
    const [u,d]=inPortal(x,z)
    return (abs(u)<12&&d<74)||distanceToPath(x,z)<9||
      (z>36&&z<100&&x>-70&&x<23)
 }
 const N=218,wear=[]
 for(let j=0;j<=48;j++){
   const k=.24+j*.76/48
   for(let i=0;i<N;i++){
     const [x,,z]=ring(i*tau/N,k)
     const shadow=.36+.64*T.MathUtils.smoothstep(hypot(x,z),49,73)
     const lift=clearing(x,z)?0:max(0,k-.61)*(sin(x*.17)+cos(z*.2)+3.1)
     turf.point([x,-.026+lift,z],0x76ae65,shadow*(1-.37*T.MathUtils.smoothstep(k,.68,.94)))
     wear.push(distanceToPath(x,z))
   }
   if(j)turf.strip(N)
 }
 const meadow=parts.grass=turf.put(group,{},false)
 meadow.geometry.setAttribute('trail',new T.Float32BufferAttribute(wear,1))
 meadow.name='understory'
 shaderDetail(meadow.material,'grass')
 for(let i=0;i<108;i++){
   const a=i*tau/108+R(-.027,.023),k=R(.82,.981)
   const [x,,z]=ring(a,k)
   if(clearing(x,z)||distanceToPath(x,z)<15)continue
   const tall=i%4<2,ht=tall?R(24,51):R(6,24),lean=R(-3.7,3.7),spread=ht*.17+2
   const top=[x+lean,ht,z-2]
   grove.tube([[x,0,z],[x+lean*.35,ht*.52,z+1],top],[ht*.038,ht*.019,.16],0x564d3a,8,12,i)
   for(let j=0;j<(tall?6:3);j++){
     const angle=j*2.39+i,u=spread*R(.34,.94)
     const q=[x+lean+u*sin(angle),ht*(.71+j*.053),z-2+u*cos(angle)]
     grove.tube([[x+lean*.48,ht*.51,z],[q[0]-.59*u*sin(angle),ht*.65,q[2]-.58*u*cos(angle)],q],
       [ht*.014,ht*.009,.1],0x62533d,6,6,i+j)
     const radius=R(.62,1.12)*spread
     const hue=[0x245147,0x236049,0x3d7856,0x609055,0x478355,0x7b9b51][j]
     leaves.mass(q,[radius,.74*radius,radius*.98],hue,angle,1)
     for(let m=0;m<4;m++){
       const w=radius*R(.34,.62),ang=2.61*m+angle
       leaves.mass([q[0]+radius*.74*sin(ang),q[1]+R(-.1,.61)*radius,q[2]+radius*.74*cos(ang)],[w,w*.87,w],hue,ang,1)
     }
   }
 }
 for(let i=0;i<250;i++){
   const [x,,z]=ring(R(0,tau),R(.723,.993))
   if(clearing(x,z))continue
   const d=R(.8,5.3)
   leaves.mass([x,d*.66,z],[d,d*1.11,d*.92],i%2?0x345b35:0x4a7740,i,1)
 }
 // Sparse overhanging leaves break up the dome without hiding all the blue.
 for(let j=0;j<16;j++){
   const a=tau*j/16+.23
   if(sin(a)>.31&&cos(a)>.2)continue
   const q=ring(a,.73,84+sin(j*3)*4)
   const b=ring(a+.22,.405,89)
   grove.tube([b,ring(a+.09,.56,85),q],[3.33,1.8,.3],0x69533a,12,16,j)
   for(let i=0;i<9;i++){
     const e=ring(a+R(-.123,.15),R(.53,.82),q[1]+R(-1,8))
     const w=R(4,12)
     leaves.mass(e,[w,w*.46,w*.9],i%2?0x597a3e:0x3a6436,i,1)
   }
 }
 for(let i=0;i<17;i++){
   const p=portal(-8.9-R(0,7),R(.65,3.75),R(59,64))
   leaves.mass(p,[2.44,2.01,2.2],i%3?0x346340:0x447f45,i,2)
 }
 parts.stems=grove.put(group)
 parts.stems.name='limbs'
 // Under-canopy masses cover the ends of the long boughs from below.
 const buds=rng(481)
 for(let i=0;i<14;i++){
    const a=i*tau/14+.32
    for(let j=0;j<9;j++){
      const d=R(129,183),b=a+R(-.115,.115),w=R(16,31)
      const x=d*sin(b),z=d*cos(b)
      const y=167+R(-12,25)
      leaves.mass([x,y,z],[w*.98,w*.59,w*.89],i%2?0x23533e:0x426538,b,2)
      for(let k=0;k<6;k++){
         const phi=b+k*tau/6,h=w*buds(.19,.53)
         const u=x+w*.82*sin(phi),v=z+w*.79*cos(phi)
         leaves.mass([u,y-w*buds(.09,.53),v],[h,.86*h,.94*h],k%2?0x39704f:0x648949,phi)
      }
    }
 }
 parts.leaves=leaves.finish()
 Object.assign(parts,glade(group,meadow,N))
 return meadow
}
