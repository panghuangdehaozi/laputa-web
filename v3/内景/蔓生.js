import {rng} from '../../v2/造型.js'
import {memorial,shrine,portal} from '../中轴.js'
import {facade,spring,width} from './门厅.js'
import {batch,tau,sin,cos,PI,min,max} from './造型.js'

// Place each small frond around its stalk, not on camera-facing cards.
function spray(plant,origin,R,scale,shade=false){
 const count=5+Math.floor(R(0,4))
 const [x,y,z]=origin
 const green=shade?[0x237054,0x337346,0x4a8339,0x4c914b]:[0x428540,0x91ac42,0x73a840,0x3b8c4b,0x60993b]
 const key=R(0,tau)
 for(let i=0;i<count;i++){
   const a=key+i*2.38,da=R(-.5,.5),rise=R(.06,.69),fall=R(.17,.78)
   const l=scale*R(.44,1.09),w=l*R(.125,.29)
   const k=green[Math.floor(R(0,green.length))]
   const n=6
   for(let j=0;j<=n;j++){
      const t=j/n,h=a+t*da,u=l*t,r=w*(.001+sin(t*PI)**.76)*(j%2===0?.67:1)
      const px=x+u*sin(h),py=y+u*(rise-t*fall),pz=z+u*cos(h)
      const f=.34+.71*t
      for(const s of [-1,0,1])plant.point([px+s*cos(h)*r,py+(s?.12:.37)*r,pz-s*sin(h)*r],k,f*(s===0?1.28:.87))
      if(j)plant.strip(3,false)
   }
 }
}
// Project just the fluted faces beside the tablet onto a small height
// field. Every hanging runner can now follow the *outer* bark, including
// the ridges of individual roots, without thousands of scene raycasts.
function barkSurface(trunk){
 const {position:p}=trunk.geometry.attributes,index=trunk.geometry.index.array
 const N=204,step=.15,u=new Float32Array(p.count*3),depth=new Float32Array(N*N).fill(-24)
 const ca=cos(memorial.angle),sa=sin(memorial.angle)
 for(let j=0;j<p.count;j++){
   const x=p.getX(j),z=p.getZ(j)
   u[3*j]=(x*ca-z*sa)/step+N/2
   u[3*j+1]=p.getY(j)/step
   u[3*j+2]=x*sa+z*ca-memorial.face
 }
 for(let j=0;j<index.length;j+=3){
   const a=3*index[j],b=3*index[j+1],c=3*index[j+2]
   if(max(u[a+2],u[b+2],u[c+2])< -13)continue
   const x=u[a],y=u[a+1],z=u[a+2],X=u[b],Y=u[b+1],U=u[c],V=u[c+1]
   const i0=max(0,Math.ceil(min(x,X,U))),i1=min(N-1,max(x,X,U))
   const j0=max(0,Math.ceil(min(y,Y,V))),j1=min(N-1,max(y,Y,V))
   if(i0>i1||j0>j1)continue
   const inv=1/((X-x)*(V-y)-(Y-y)*(U-x))
   if(!Number.isFinite(inv))continue
   for(let t=j0;t<=j1;t++)for(let k=i0;k<=i1;k++){
     const s=((k-x)*(V-y)-(t-y)*(U-x))*inv
     const r=((t-y)*(X-x)-(k-x)*(Y-y))*inv
     if(s<0||r<0||s+r>1)continue
     const i=t*N+k
     depth[i]=max(depth[i],z+(u[b+2]-z)*s+(u[c+2]-z)*r)
   }
 }
 return (x,y)=>depth[N*max(0,Math.round(y/step))+Math.round(x/step+N/2)]
}
export function ivy(group,trunk){
 const R=rng(987),plants=batch()
 const bark=barkSurface(trunk)
 const p=(x,y,z)=>shrine(x,y,z+memorial.face)
 function vine(n,len,branch,radius=1){
   let last
   for(let i=0;i<=n;i++){
     const t=i/n,b=branch(t,len*t)
     if(last)plants.beam(last,b,radius*(.013*(1.-t)+.003),0x385b32,.011*radius,4)
     last=b
     if(i%2===0||i===n)spray(plants,b,R,radius*(.52-.34*t),i%3===0)
   }
 }
 for(let side of [-1,1]){
    for(let i=0;i<14;i++){
      const x=side*R(.61,2.63),y=memorial.height+R(-.11,.04),z=R(.01,.23)
      const len=R(.13,.73)+(Math.abs(x)>1.9?R(0,1.91):0)
      vine(6+Math.round(5*len),len,(t,d)=>p(x+.109*sin(i+t*5.2),y-d,z+.083*sin(i-t*3.71)),R(.46,.96))
    }
    // Trace the buttresses in three dimensions. The dense offshoots stay
    // outside the visitor's field of view of the lettering.
    const clusters=[3.53,5.41,7.11,10.7].map(x=>[x+R(-.39,.39),R(7.31,14.3)])
    for(let i=0;i<36;i++){
       const [u,v]=clusters[i%clusters.length]
       const x=u+R(-.66,.66)
       const h=v+R(-2.37,3.34)
       const length=min(h-.71,R(2.37,6.73))
       const spread=R(-.66,.66)
       vine(14,length,(t,d)=>{
          const u=side*max(2.83,x+t*spread+.23*sin(7*t+i))
          const z=bark(u,h-d)
          return p(u,h-d,z+.107+.104*sin(t*13))
       },R(1.03,2.36))
       if(i%3===1){
          for(let j=0;j<9;j++){
             const y=h+R(-1.83,.43),a=side*max(2.93,x+R(-.87,.87))
             spray(plants,p(a,y,bark(a,y)+.11),R,R(.36,1.19),j<3)
          }
       }
    }
    for(let i=0;i<98;i++){
       const x=R(2.17,10.72)
       const y=R(.04,.39),d=R(.33,3.81)
       spray(plants,p(side*x,y,d+.47*(x-2)),R,R(.29,1.24),i%3===1)
    }
    for(let i=0;i<24;i++){
      const a=R(.04,PI*.465),w=width(facade)+R(1.54,1.94)
      const x=side*cos(a)*w,y=spring+sin(a)*w
      const length=R(1.08,3.32)+min(0,1.3-Math.abs(x))*.115
      vine(13,max(.48,length),(t,d)=>portal(x+.11*cos(i+t*6),y-d,facade+.09+.51*t),R(.67,1.13))
    }
 }
 const leaves=plants.put(group,{},false)
 leaves.userData.soft=true
 leaves.name='hangingGarden'
 return leaves
}
