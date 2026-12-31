import {ivyBlade} from '../常春藤.js'
import {rng} from '../../v2/造型.js'
import {Uint8BufferAttribute} from 'three'
import {memorial,shrine,portal} from '../中轴.js'
import {facade,spring,width,wells} from './门厅.js'
import {batch,tau,sin,cos,PI,min,max} from './造型.js'
import {basalLeaf,offering} from './碑前.js'

// Place each small frond around its stalk, not on camera-facing cards.
function spray(plant,origin,R,scale,shade=false,near=false,onFlags=false,light=1){
 const count=4+Math.floor(R(0,4))
 const [x,y,z]=origin
 const green=shade?[0x237054,0x337346,0x4a8339,0x4c914b]:[0x428540,0x91ac42,0x73a840,0x3b8c4b,0x60993b]
 const key=R(0,tau)
 // Patch-scale variation without changing the seeded sequence. A tight
 // upright tuft and a spreading rosette have different blade proportions.
 // Narrow grasses stand above spreading leaves. Spoon-shaped blades
 // broaden towards the tip, heart-shaped ones near the stem.
 const habit=onFlags ? .5+.5*sin(4.37*x+1.87*z+1.64*key) : 0
 const grass=habit>.72,spoon=habit<.29
 for(let i=0;i<count;i++){
   const a=key+i*2.38+(onFlags?.42*sin(2.77*i+key):0),da=R(-.5,.5),rise=R(.06,.69),fall=R(.17,.78)
   const l=scale*R(.44,1.09),w=l*R(.125,.29)
   const k=green[Math.floor(R(0,green.length))]
   if(near&&l>.218){
      basalLeaf(plant,origin,a,da,rise,fall,l,w,k)
      continue
   }
   const n=4
   if(onFlags){
      // A heavy leaf loses height near its tip, but cannot grow through
      // the stone. The two fans free up a fourth section through
      // the blade at the original sixteen triangles per leaf.
      const curl=sin(3.57*a+.73*i)
      const erect=habit*habit*(.64+.36*cos(a-key))
      // Fan each cluster toward its own patch of daylight.
      const lean=.33*sin(1.61*z+.79*x+key)
      // Lay the older outer blades near the stone. Vary their bearing
      // with each seed so they overlap the upright shoots at the crown.
      const basal=i===0||(count>=5&&i===3)
      const tip=basal?.039+.035*(1.+curl):max(.017+.082*(.5+.5*curl),rise-fall)+(grass?.714:.353)*erect
      const bend=basal?.069+.106*rise:.074+.205*rise+.061*cos(2.83*a)+.042*erect
      const span=l*(basal?.883:1.-.36*erect),breadth=w*(basal?1.16:grass?.375:spoon?1.11:1.019)
      const tint=light*(.778+.134*habit+.092*sin(3.71*key+1.41*i))
      // One point at the stalk and one at the tip. Three coincident
      // vertices there used to form slivers with unreliable normals.
      const stalk=plant.point(origin,k,tint*.174)
      const twist=.38*curl+.17*sin(3.1*a)
      const turn=da+lean
      for(let j=1;j<=4;j++){
         const t=j===1?.146:j===2?.393:j===3?.681:.884
         const h=a+t*turn,u=span*t,arc=sin(PI*t)
         const width=basal?.89+.14*curl:grass?1.24-.61*t:spoon?.286+1.32*t:1.53-1.1*t
         const r=breadth*arc**(grass&&!basal?.77:.574)*width
         const px=x+u*sin(h),pz=z+u*cos(h)
         const height=l*(tip*t+bend*arc)
         // The section follows the tangent of the curved stem. Roll
         // the two edges in opposite directions around the midrib.
         const tangent=h+Math.atan(t*turn)
         const roll=twist*(t-.29)
         const value=tint*(basal?.84:1)*(.304+.476*arc+.437*t)*(j===1?.64:1)
         for(const s of [-1,0,1]){
            const wing=s*r*(1.+.154*s*curl*arc)
            const fold=s?(.11*cos(PI*t)+s*roll)*r:.213*r
            const lift=max(.009,height+fold)
            const tone=value*(s?(.923+s*(.182+.42*roll)+.086*curl):1.536)
            plant.point([px+cos(tangent)*wing,y+lift,pz-sin(tangent)*wing],k,tone)
         }
         if(j===1)plant.faces.push(stalk+2,stalk,stalk+1,stalk+3,stalk,stalk+2)
         else plant.strip(3,false,true)
      }
      const end=plant.point([x+span*sin(a+turn),y+max(.009,l*tip),z+span*cos(a+turn)],k,tint*.769)
      plant.faces.push(end-3,end,end-2,end-2,end,end-1)
      continue
   }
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
 const N=356,step=.16,u=new Float32Array(p.count*3),depth=new Float32Array(N*N).fill(-24)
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
// Small starflowers and their angled stalks are part of the same batch
// as the hanging leaves. The petals turn out towards the glade.
function bell(q,x,y,z,a,r){
 const c=q.point([x,y,z],0xffcd59)
 for(let k=0;k<5;k++){
    const h=a+tau*k/5,dx=r*cos(h),dy=r*sin(h)
    const i=q.point([x+dx*.5-dy*.31,y+dy*.49+dx*.29,z-dy*.36],0xfffef5)
    q.point([x+dx,y+dy,z+r*.21-dy*.47],0xfdfbe7)
    q.point([x+dx*.5+dy*.31,y+dy*.49-dx*.29,z-dy*.36],0xfff4d8)
    q.faces.push(c,i,i+1,c,i+1,i+2)
 }
}

// Shade-loving ivy spills out of the sills. Keep the stems fixed to
// the stone and give the leaf tips some thickness in a grazing view.
function galleryPlants(p){
 const R=rng(1965),leaf=rng(6541)
 const greens=[0x1f573b,0x365e30,0x3b703d,0x588039,0x6b873c]
 for(const s of [-1,1]){
    function tendril(u,y,z,len,w,lean){
       const n=5+Math.floor(6*len),phase=R(0,tau)
       const site=(x,dy,d)=>portal(s*x,dy,d)
       // An open, tapered stem shares each triangular section between
       // consecutive internodes. Hide its first ring inside the wall.
       const stem=(x,h,d,r)=>{
          let end
          for(let j=0;j<3;j++)end=p.point(site(x+r*cos(tau*j/3),h,d+r*sin(tau*j/3)),0x516238)
          return end-2
       }
       let prev=stem(width(z)+.07,y+.07,z,.031)
       for(let k=0;k<=n;k++){
          const t=k/n,a=phase+5*t,b=k%2?1:-1
          const d=z+t*lean+.12*sin(a),h=y-t*len
          const x=u-.12*cos(a*1.81)-.16*t
          const ring=stem(x,h,d,.021-.013*t)
          // The intervening leaf indices are not adjacent to the last
          // stem ring. Join the two triangular sections explicitly.
          for(let j=0;j<3;j++){
             const m=(j+1)%3
             p.faces.push(prev+j,prev+m,ring+m,ring+m,ring+j,prev+j)
          }
          prev=ring
          const r=R(.68,1.22)*w*(1.-.67*t),c=greens[Math.floor(leaf(0,5))]
          // A raised midrib, turned shoulders and the two small side
          // lobes catch different light as the camera passes the wall.
          const yaw=b*leaf(.12,1.04),tilt=leaf(.09,.49),twist=leaf(-.68,.68)
          const wide=leaf(.69,1.14),bend=leaf(-.36,.33),curl=leaf(.08,.29)
          function tip(u,v,f,g){
             const q=u*wide+v*v*bend
             const away=f+v*tilt+q*twist+sin(v*2.5)*curl
             return p.point(site(x-r*away,h-r*(v*cos(yaw)-q*sin(yaw)),d+r*(v*sin(yaw)+q*cos(yaw))),c,g)
          }
          ivyBlade(tip,p.faces,leaf)
       }
    }
    for(const {d,r,h} of wells){
       const u=width(d)
       for(let j=0;j<8;j++){
          const z=d+R(-r,r)
          spray(p,portal(s*(u+R(-.17,.71)),1.27,z),R,R(.14,.57),j%2===0)
       }
       for(let j=0;j<(d>21?5:2);j++){
          const z=d+(j%2?-r:r)*R(.56,1.26)
          tendril(u-.19,1.29,z,R(.41,1.24),R(.18,.29),R(-.65,.65))
       }
       if((d>30&&s>0)||(d<23&&s<0)){
          for(let i=0;i<9;i++){
             const a=R(.1,1.85)
             tendril(u-.201,h+(r+.1)*sin(a),d+(r+.076)*cos(a),R(.89,3.4),R(.18,.42),R(-.56,.42))
          }
       }
    }
    for(let i=0;i<94;i++){
       const d=R(20,facade)
       if(d<36&&R(0,1)<.68)continue
       const t=(d-20)/(facade-20)
       // Leave pockets of bare stone between clumps. Deeply recessed
       // leaves catch less skylight than the ones beside a window.
       const z=d+.499*sin(2.81*d+.93*s)+.109*sin(4.13*d)
       const gap=R(.03,.61)*(.63+t)
       const u=width(z)-gap
       const reveal=wells.reduce((v,w)=>max(v,1-Math.abs(z-w.d)/(w.r+2.8)),0)
       const light=.493+.204*min(1,gap*1.4)+.225*reveal+.104*t*t
       const patch=.826+.254*cos(1.479*z-.641*s)+.138*sin(.587*z+1.38*i)
       spray(p,portal(s*u,-.006,z),R,R(.23,.87)*(.32+t)*patch,i%4===0||reveal<.13,false,true,light)
    }
    for(const [d,x,y] of [[38,3.98,7.47],[46,4.4,7.3],[facade-.42,6.1,10.82]]){
       if(d<42&&s===1)continue
       for(let i=0;i<12;i++)tendril(x+R(-.45,.16),y+R(-.68,.57),d+R(-.33,.6),R(.67,4.64),R(.26,.57),R(-1.14,.72))
    }
 }
}

export function ivy(group,trunk){
 const R=rng(987),plants=batch(),beds=[]
 const bark=barkSurface(trunk)
 const p=(x,y,z)=>shrine(x,y,z+memorial.face)
 function vine(n,len,branch,radius=1){
   let last
   for(let i=0;i<=n;i++){
     const t=i/n,b=branch(t,len*t)
     if(last&&Math.hypot(...last.map((x,k)=>b[k]-x))<1.47)
        plants.beam(last,b,radius*(.017*(1.-t)+.003),0x385b32,.011*radius,4)
     last=b
     if(i%2===0||i===n)spray(plants,b,R,radius*(.52-.34*t),i%3===0)
   }
 }
 // A sloping swarm of fern rosettes grows from a low cushion. Its
 // silhouette frays towards the tips instead of ending in a round cap.
 function pillow(x,y,spread,amount,flower,edge=false){
    const a=R(-.6,.61),depth=edge?.05:bark(x,y)
    if(depth< -11)return
    beds.push([x,y,spread])
    for(let j=0;j<amount;j++){
       const ang=2.4*j,t=R(.15,1)*spread
       const u=x+cos(ang)*t*.92,v=y+sin(ang)*t*.99+a*(u-x)
       if(!edge&&Math.abs(u)<2.47&&v<11.65)continue
       const h=edge?.024:bark(u,v)
       if(!(h>-10)||Math.abs(h-depth)>spread*1.38+1)continue
       const w=(spread*.14+.087)*R(.56,1.45)
       const height=(spread-t)*.116+w*.42
       const pos=p(u,v,h-.084)
       plants.egg(pos,[w*1.15,1.09*w,height*.89],j%2?0x224f2d:0x386b3c,memorial.angle,0)
       spray(plants,p(u,v+.19*w,h+height*.61),R,w*R(1.07,2.21),j%3===1)
       if(flower&&j%3!==0&&Math.abs(u)>2.21){
          const tip=p(u+R(-.14,.17),v+w*R(.68,1.47),h+height*1.76)
          plants.beam(pos,tip,.012,0x81ad4f,.007,3)
          bell(plants,...tip,ang,R(.026,.088))
       }
    }
 }
 for(const side of [-1,1]){
    for(let i=0;i<13;i++){
      const x=side*R(.55,2.62),y=memorial.height+R(-.08,.09),z=R(.01,.23)
      const len=R(.13,.58)+(Math.abs(x)>2.12?R(.27,2.43):0)
      vine(6+Math.round(4*len),len,(t,d)=>p(x+.109*sin(i+t*5.2),y-d,z+.083*sin(i-t*3.71)),R(.51,.96))
    }
    pillow(side*1.38,11.63,.77,17,false,true)
    const patches=side<0?
      [[3.33,10.96,1.53],[5.13,13.6,2.53],[6.63,12.72,1.34],[8.15,9.64,1.94],[9.11,10.46,1.12],
       [3.72,5.47,1.1],[5.21,5.98,1.4],[13.87,15.15,2.9],[18.5,9.74,1.76],[24,18.4,2.24]]:
      [[3.58,14.4,1.27],[6.11,14.1,1.53],[4.13,9.29,1.63],[5.39,8.72,1.51],[7.1,9.23,1.62],
       [7.91,4.66,1.14],[10.4,12,2.3],[14.06,8.82,1.41],[16.1,7.37,1.77],[23.6,5.73,1.16]]
    for(let i=0;i<patches.length;i++){
       const [x,h,w]=patches[i]
       pillow(side*x,h,w,37,i<7&&i!==1)
       for(let j=0;j<(i<7?5:2);j++){
          const u=x+R(-.76,.76)*w,len=R(.64,2.67)*w,v=h+R(.06,.43)
          const spread=R(-.66,.66),ang=R(0,tau)
          vine(11,min(v-.11,len),(t,d)=>{
             const k=side*max(2.61,u+t*spread+.18*sin(7*t+ang))
             return p(k,v-d,bark(k,v-d)+.127+.073*sin(t*13))
          },R(.67,1.57))
       }
    }
    for(let i=0;i<80;i++){
       const x=R(2.17,10.72),d=R(.33,3.81)
       spray(plants,p(side*x,-.016,d+.47*(x-2)),R,R(.29,1.38),i%3===1,x<5.8)
    }
    for(let i=0;i<24;i++){
      const a=R(.04,PI*.465),w=width(facade)+R(1.54,1.94)
      const x=side*cos(a)*w,y=spring+sin(a)*w
      const length=R(1.08,3.32)+min(0,1.3-Math.abs(x))*.115
      vine(13,max(.48,length),(t,d)=>portal(x+.11*cos(i+t*6),y-d,facade+.09+.51*t),R(.67,1.13))
    }
 }
 // The large returning roots have little ledges of their own.
 // A few isolated rosettes trace them, avoiding the two sentinels.
 for(const [x,y,w] of [[-8.54,2.14,.67],[-9.22,2.02,.37],[-11.46,1.23,.83],
     [3.17,3.67,.49],[3.37,3.83,.31],[5.91,2.47,.54],[6.48,2.18,.32],[8.61,1.66,.93],[9.53,1.54,.41]]){
    pillow(x,y,w,14,false)
 }
 // Creeping tips thread through the cracks between the exposed flutes.
 // Stop a tendril at a change of depth rather than stretching a stalk
 // across the gap to the next buttress.
 const sprout=rng(5529)
 for(const [x,y,r,n] of [[2.99,3.59,.192,14],[3.36,3.62,.132,9],
    [2.99,1.84,.127,5],[5.97,2.45,.198,7],[-5.99,2.93,.151,9],[-8.95,1.95,.184,11]]){
    let u=x,v=y,h=bark(u,v)
    if(h<0)continue
    let last=p(u,v,h-.12)
    for(let j=0;j<n;j++){
       const t=j/n,s=j%2?1:-1
       u+=sprout(-.062,.04)
       v-=r*sprout(.42,.81)
       const depth=bark(u,v)
       if(Math.abs(h-depth)>.52)break
       h=depth
       const node=p(u,v,h+.047),l=r*sprout(.78,1.28)*(1-.64*t)
       plants.beam(last,node,.009,0x809451,.005,4)
       const a=s*sprout(.29,1.42),c=j%3?0x529145:0x8daa42
       ivyBlade((i,k,d,f)=>plants.point(p(u+l*(i*cos(a)+k*sin(a)),v+l*(i*sin(a)-k*cos(a)),
           h+.046+l*(d+.52*k+.27*i)),c,f),plants.faces,sprout)
       last=node
    }
 }
 // Fade from fronds to moss in the same places, even when viewed
 // from below. Do this once in the geometry worker.
 const pos=trunk.geometry.attributes.position
 const coat=new Uint8Array(pos.count),sn=sin(memorial.angle),cs=cos(memorial.angle)
 for(let i=0;i<pos.count;i++){
   const y=pos.getY(i)
   if(y>27||pos.getZ(i)<29)continue
   const x=cs*pos.getX(i)-sn*pos.getZ(i)
   let t=0
   for(const [u,v,r] of beds){
      t=max(t,1-((x-u)**2+.65*(y-v)**2)/((r*1.33+1)**2))
   }
   coat[i]=Math.round(t*255)
 }
 trunk.geometry.setAttribute('lichen',new Uint8BufferAttribute(coat,1,true))
 offering(plants,p)
 galleryPlants(plants)
 const leaves=plants.put(group,{},false)
 leaves.userData.soft=true
 leaves.name='hangingGarden'
 return leaves
}
