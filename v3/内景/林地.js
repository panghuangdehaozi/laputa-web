import * as T from 'three'
import {rng} from '../../v2/造型.js'
import {hall,portal,inPortal,distanceToPath} from '../中轴.js'
import {canopy,glade} from './野花.js'
import {limbs} from './树身.js'
import {batch,shaderDetail,tau,sin,cos,max,abs,hypot,atan2} from './造型.js'

const N=242,rows=48

// Rasterise low roots onto the nearby rings of the actual turf once.
// Ground colour can then follow the toes even in the low shadow preset.
export function underRoots({grass,trunk}){
 const p=grass.geometry.attributes.position,q=trunk.geometry.attributes.position
 const cover=new Uint8Array(p.count)
 for(let i=0;i<q.count;i++){
    const y=q.getY(i)
    if(y<-.25||y>4.4)continue
    const x=q.getX(i),z=q.getZ(i),u=x/hall.rx,v=z/hall.rz
    const column=Math.round(N*atan2(u,v)/tau)
    const row=Math.round(rows*(hypot(u,v)-.24)/.76)
    for(let j=row-3;j<=row+3;j++){
       if(j<0||j>rows)continue
       for(let k=column-3;k<=column+3;k++){
          const h=j*N+(k+N)%N
          const d=(p.getX(h)-x)**2+(p.getZ(h)-z)**2+1.39*(p.getY(h)-y)**2
          if(d<36)cover[h]=max(cover[h],Math.round(255*(1-T.MathUtils.smoothstep(d,1,36))))
       }
    }
 }
 grass.geometry.setAttribute('cover',new T.Uint8BufferAttribute(cover,1,true))
}

// Keep the view of the inscription open where the gallery first meets the
// forest. Only woody stems, stone and the actual terrain stop a traveller.
export function grove(group,parts={}){
 const R=rng(2394),turf=batch(),grove=batch({bark:true}),leaves=canopy(group)
 const ring=(a,k=1,y=0)=>[hall.rx*sin(a)*k,y,hall.rz*cos(a)*k]
 function clearing(x,z){
    const [u,d]=inPortal(x,z)
    return (abs(u)<12&&d<74)||distanceToPath(x,z)<9||
      (z>36&&z<100&&x>-70&&x<23)
 }
 const wear=[],{smoothstep}=T.MathUtils
 for(let j=0;j<=rows;j++){
   const k=.24+j*.76/rows
   for(let i=0;i<N;i++){
     const [x,,z]=ring(i*tau/N,k)
     const d=distanceToPath(x,z),[u,v]=inPortal(x,z)
     const shadow=.36+.64*smoothstep(hypot(x,z),49,73)
     // Ease the banks down to the measured flagstones, the guide's
     // footfalls and the small flat space occupied by the shrine.
     const bank=smoothstep(d,3.5,10)*smoothstep(hypot(x,z),67,79)*
       smoothstep(max(abs(u),v-50),10,16)
     const hummock=.46+.24*sin(.25*x-.09*z)+.18*cos(.23*z+.12*x)+.11*sin(.41*z)
     const lift=bank*(hummock+max(0,k-.71)*(sin(x*.17)+cos(z*.2)+3.1))
     turf.point([x,-.026+lift,z],0x76ae65,shadow*(1-.37*T.MathUtils.smoothstep(k,.68,.94)))
     wear.push(d)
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
 // Split each limb at an actual control point. Small off-axis sprays trail
 // past its tip, leaving a strip of sky between neighbouring branches.
 const twig=rng(871),tuft=rng(71913)
 for(let j=0;j<16;j++){
   const a=tau*j/16+.23
   if(sin(a)>.31&&cos(a)>.2||j===9||j===14)continue
   const y=81+sin(j*2.82)*11+4.5*cos(j*1.987),t=twig(-.119,.097)
   const joint=ring(a+.075+t*.74,.52,y-3),elbow=ring(a+t+.004,.59,y-1)
   // A limb grows up the side of the bole before it turns out. Let
   // the outer two seams swing around the inside of the crook, carrying
   // the load into the wood well below the first visible fork.
   const turn=sin(a*3.93),offset=.069*turn+t*.17
   const start=ring(a+.175+offset,.298,y-31)
   const swell=ring(a+.198+offset,.361,y-16.1+2.6*turn)
   const elbowIn=ring(a+.204+offset,.401,y-6.2+2.1*turn)
   const fork=ring(a+.147+t*.51,.451,y-2.16+2.3*turn)
   grove.tube([start,swell,elbowIn,fork,joint,elbow],
      [4.15,5.23,4.71,3.55,1.97,.861],0x7a6146,23,47,j,.132,true)
   for(const s of [-1,0,1]){
      const nudge=(p,k,h)=>[p[0]+s*k*cos(a)+h*.43*sin(a),p[1]-h,p[2]-s*k*sin(a)+h*.43*cos(a)]
      const bulge=.49*sin(21*a+s),k=1-.51*abs(s)
      grove.tube([start,nudge(swell,4.68+bulge,4.46),nudge(elbowIn,3.43+bulge,4.9*k),
         nudge(fork,2.79-bulge,3.62*k),nudge(joint,1.09,1.48*k),elbow],
         [.38,1.91+bulge,1.56,1.03+bulge*.47,.482,.027],s>0?0x846648:0x5b4331,11,34,j+s,.132,true)
   }
   // Beneath a few of the forks a spur lives in the shade. Follow the
   // underside back into the crook so the ivy catches the silhouette
   // against the shaft and does not hang in a straight vertical chain.
   if(j%4!==2){
      const side=turn>0?1:-1,k=1.8+.53*cos(j*1.77)
      const point=(p,u,h)=>[p[0]+u*side*cos(a),p[1]-h,p[2]-u*side*sin(a)]
      const bend=point(fork,4.31,4.6)
      const tip=point(fork,9.1+2.3*turn,2.76-turn)
      grove.tube([elbowIn,point(fork,1.12,3.04),bend,point(fork,6.16,5.11),tip],
        [1.21,1.05,.624,.29,.058],0x604734,8,19,j,.132,true)
      leaves.fringe(u=>point(bend,u*(4.19+turn*2.16),u*(-1.84-turn)),3.16*k,a,14)
      for(let i=0;i<8;i++){
         const v=2.39*i+j,w=k*(i<3?.95:.61)
         const [x,y,z]=i<3?tip:bend
         leaves.mass([x+w*1.53*sin(v),y+w*.91*cos(3.1*v),z+w*1.39*cos(v)],
            [w,w*(i%2?1.37:.76),w*1.24],i%2?0x506830:0x2d5739,v)
      }
   }
   // High up, new wood turns back towards the light. Its smaller
   // forks and trailing roots give the lower canopy an uneven edge.
   const [fx,fy,fz]=joint
   for(const side of [-1,1]){
      const run=tuft(7,17),rise=tuft(5,19)
      const lateral=u=>[fx+run*side*u*cos(a)+5*u*sin(a),
         fy+rise*u-3.18*sin(u*3.2),fz-run*side*u*sin(a)+5*u*cos(a)]
      const tip=lateral(1)
      grove.tube([joint,lateral(.24),lateral(.61),tip],[1.48,1.06,.57,.068],0x5e4939,11,18,j,.098,true)
      for(let k=0;k<3;k++){
         const phi=k*2.431+side,w=tuft(1.97,4.11)
         leaves.mass([tip[0]+w*.64*sin(phi),tip[1]+tuft(-1.61,.88),tip[2]+w*.58*cos(phi)],
            [w*1.3,.68*w,w],k?0x35704b:0x789746,phi)
      }
      const deep=tuft(6,22),root=lateral(.17+side*.14)
      const curl=u=>[root[0]+u*side*1.14+.56*sin(u*6.1),root[1]-deep*u,
         root[2]+.53*sin(u*5.2)+.97*u*cos(u*2.41)]
      grove.tube([0,.19,.42,.68,.86,1].map(curl),[.371,.31,.193,.112,.071,.013],0x6a5333,6,19,j+side,.178)
      leaves.fringe(curl,2.86+1.21*sin(4*a+side),j+side,18)
      for(let k=0;k<3;k++){
         const u=.032+.132*k+.039*sin(5*k+side*j),w=tuft(.57,1.39)*(1-u)
         const p=curl(u)
         p[0]+=w*.56*sin(2.49*k)
         p[2]+=w*.42*cos(2.49*k)
         leaves.mass(p,[w,w*(k%3?1.29:1.91),w*.91],k%2?0x547b38:0x274d35,j-k*.84)
      }
   }
   for(let i=0;i<5;i++){
     const b=a+t+.065*(i-2)+twig(-.031,.031),d=twig(.65,.78),h=y+twig(-4,7)
     const p=ring(b,d,h),w=twig(5.6,10.3)
     const from=i>0&&i<4?elbow:joint,m=i-2
     const branch=(u,v,h)=>[from[0]+(p[0]-from[0])*u+v*cos(b),h,from[2]+(p[2]-from[2])*u-v*sin(b)]
     const knuckle=branch(.45,m*.996+.74,.6*from[1]+.4*h-2.6+1.18*sin(j+i))
     grove.tube([from,branch(.193,.24*m-.335,from[1]-.98),knuckle,branch(.82,.484*m-.22,.29*from[1]+.71*h-1.96),p],
        [1.38,.983,.711,.316,.054],0x735337,10,19,i,.121,true)
     grove.tube([knuckle,branch(.693,1.553*m,h-2.08),branch(.79,2.61*m,h-.59)],[.432,.261,.068],0x51402f,6,8,j+i)
     leaves.mass(p,[w,w*.44,w*1.09],i%2?0x597a3e:0x3a6436,b)
     for(let k=0;k<5;k++){
        const phi=b+k*2.39,s=w*twig(.31,.69)
        leaves.mass([p[0]+w*.8*sin(phi),h-w*twig(.15,.43),p[2]+w*.84*cos(phi)],
          [s,s*.62,s*1.2],k%2?0x537342:0x296553,phi)
     }
   }
 }
 for(let i=0;i<17;i++){
   const p=portal(-8.9-R(0,7),R(.65,3.75),R(59,64))
   leaves.mass(p,[2.44,2.01,2.2],i%3?0x346340:0x447f45,i,2)
 }
 // Lower woodland fills the space between the tall columns of foliage.
 // The gallery still opens onto a continuous stretch of light.
 const shade=rng(7843)
 for(let j=0;j<91;j++){
    const a=(j+shade(-.37,.43))*tau/91
    const [x,,z]=ring(a,shade(.891,.993)),[u,d]=inPortal(x,z)
    if(d<83&&abs(u)<13.8)continue
    const ht=shade(6.9,17.4)+2.1*sin(5*a)
    for(let i=0;i<3;i++){
       const w=shade(3.1,7.1),y=ht*(.21+i*.29)
       leaves.mass([x+shade(-3.2,3.2),y,z+shade(-3.6,3.6)],
         [1.14*w,w*1.08,w],i===2?0x337e59:i===1?0x176253:0x194b39,a+j*.36+i*1.79)
    }
 }
 for(const [x,z,h,left] of [[-87,84,26,-1],[-42.1,108,21,1],[-34,111,28,1],
    [-23,107,15,1],[14,93,18,-1],[-92,47,24,-1],[52,73,21,1]]){
    const lean=shade(1.1,3.3)*left
    grove.tube([[x,-.6,z],[x+lean*.63,h*.42,z+1.4],[x+lean,h*.8,z-.94],[x,h,z]],
       [1.13,.53,.42,.08],0x51433a,8,16,h)
    for(let k=0;k<8;k++){
       const b=2.39*k+h,w=shade(2.1,5.7)
       const q=[x+lean+sin(b)*w,h*(.52+.066*k),z+cos(b)*w]
       grove.tube([[x+lean*.81,h*.51,z+.58],[q[0],q[1]-2,q[2]],q],[.29,.21,.032],0x5d4a39,6,6,k)
       leaves.mass(q,[w*1.2,.77*w,w],k%2?0x17664a:0x498356,b)
    }
    // Low shrubs cluster around the sheltered side of the trunk. Keep
    // the sprouts nearest the path below a traveller's line of sight.
    for(let i=0;i<17;i++){
       const a=h+2.397*Math.floor(i/5),w=shade(.51,1.57)
       const u=x+3.6*sin(a)+shade(-1.7,1.7),v=z+3.1*cos(a)+shade(-1.76,1.76)
       const t=w*(.32+.26*smoothstep(distanceToPath(u,v),6,18))
       leaves.mass([u,t*.78,v],[w*1.24,t,w*.9],i%2?0x246941:0x378147,i)
    }
 }
 // Under-canopy masses cover the ends of the long boughs from below.
 const buds=rng(481)
 for(const [i,arm] of limbs.entries()){
    const tip=arm.at(-1),a=atan2(tip[0],tip[2])
   const [x,y,z]=arm[2]
   leaves.fringe(u=>[x+u*(arm[3][0]-x)+cos(a)*2.9,y-7.2+u*(arm[3][1]-y),
      z+u*(arm[3][2]-z)-sin(a)*2.9],10.74+3.12*cos(3.3*i),i*2.47,17)
   // Short, shaded offshoots at the shoulder of the crown. Unlike the
   // leader each one dips below a rib then curls up into the open sky.
   if(i%5!==2){
      const side=i%3?-1:1
      const shoot=(u,s,h)=>{
         const [x,y,z]=arm[2],end=arm[4]
         return [x+u*(end[0]-x)+s*side*cos(a),y+u*(end[1]-y)-h,
            z+u*(end[2]-z)-s*side*sin(a)]
      }
      const run=.79+.28*sin(i*2.54)
      const fork=shoot(.41*run,8,14)
      const branch=[arm[2],shoot(.16*run,3.81,9.3),fork,shoot(.62*run,9.86,16.1),shoot(.84*run,16.7,14.7),shoot(run,22.1,8.2)]
      grove.tube(branch,[3.7,2.8,1.61,1.04,.53,.12],0x68482e,13,31,i,.148,true)
      const other=shoot(.65*run,24,22.1),heel=shoot(.52*run,14.82,19.3)
      grove.tube([fork,heel,shoot(.58*run,19.8,23.21),other],[1.59,.89,.56,.076],0x604636,10,19,i,.112,true)
      for(let k=0;k<13;k++){
         const [x,y,z]=k<8?branch[5]:other
         const t=2.39*k+a,r=(k<8?4:2.36)*(1+.29*sin(i*2.1+k*1.81))
         leaves.mass([x+1.29*r*sin(t),y+1.14*r*cos(3.83*t),z+1.56*r*cos(t)],
           [r*1.31,r*.81,r],k%2?0x577141:0x37604a,t)
      }
   }
    for(let j=0;j<9;j++){
      const d=R(129,183),b=a+R(-.165,.165),w=R(16,31)
      const [x,y,z]=j?[d*sin(b),tip[1]+R(-12,16),d*cos(b)]:tip
      leaves.mass([x,y,z],[w*.98,w*.59,w*.89],i%2?0x23533e:0x426538,b,2)
      for(let k=0;k<6;k++){
         const phi=b+k*tau/6,h=w*buds(.19,.53)
         const u=x+w*.82*sin(phi),v=z+w*.79*cos(phi)
         leaves.mass([u,y-w*buds(.09,.53),v],[h,.86*h,.94*h],k%2?0x39704f:0x648949,phi)
      }
    }
 }
 parts.stems=grove.put(group)
 parts.stems.name='limbs'
 parts.leaves=leaves.finish()
 Object.assign(parts,glade(group,meadow,N))
 return meadow
}
