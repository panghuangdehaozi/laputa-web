// Passenger geometry is built once, independently of the city survey.
// The standing pattern uses centimetres. Its crown is 170 cm above the sole.
import {streams,offRoute,embark} from './登岸.js'
import {DataTexture,RedFormat,LinearFilter} from 'three'
import {colored} from './彩绘.js'
import {v,TAU,rng,cos,sin} from './造型.js'
import {tailoring} from './栈桥裁衣.js'
import {berth} from './下城.js'
const coats=[0xb99f75,0x9e5638,0x315264,0x758768,0xb59261,0x465770,0xd4a75b,0x793f38,0xdac5a1,0x5b7376]
const trousers=[0x44484f,0x3e4540,0x404e62,0x736653,0x725341]
const leather=[0x603c2c,0x563930,0x734736,0x584439]
const colors=new Map()
function tint(k){
 if(!colors.has(k))colors.set(k,[k>>16&255,k>>8&255,k&255].map(n=>(n/255)**2.2))
 return colors.get(k)
}
// Keep the contact wash in deck coordinates, with a permanent layer
// for waiting passengers and a second one for every moving foot.
function footprintSheet(){
 const width=2048,height=576,scale=128
 const ink=new Uint8Array(width*height)
 const fixed=ink.slice()
 const table=new Uint8Array(1024)
 for(let i=0;i<table.length;i++)table[i]=Math.round(255*Math.exp(-i/128))
 function paint(x,z,w,d,c,s,power){
    const u=(x+8)*scale,v=(z+35.42)*scale,r=Math.ceil(Math.max(w,d)*2.5)
    const x0=Math.max(0,Math.floor(u-r)),x1=Math.min(width,u+r)
    for(let y=Math.max(0,Math.floor(v-r));y<Math.min(height,v+r);y++){
       const Z=y+.5-v
       for(let i=x0;i<x1;i++){
          const X=i+.5-u
          const dx=(X*c-Z*s)/w,dz=(Z*c+X*s)/d
          const l=Math.floor((dx*dx+dz*dz)*128)
          if(l>1023)continue
          const dark=power*table[l]/255,h=y*width+i
          ink[h]=Math.round(ink[h]+(255-ink[h])*dark)
       }
    }
 }
 const texture=new DataTexture(ink,width,height,RedFormat)
 texture.generateMipmaps=false;texture.minFilter=LinearFilter;texture.magFilter=LinearFilter
 // While the gangways extend, heads and arms keep moving even when
 // all the feet are still. Compare the exact ordered paint inputs, not
 // just the traffic clock. A turn, a step aside or a fade also counts.
 const stamps=[]
 let frozen=false,live,used,same
 function drop(x,z,w,d,c,s,power){
    if(!frozen)return paint(x,z,w,d,c,s,power)
    const i=used
    used+=7
    if(same&&stamps[i]===x&&stamps[i+1]===z&&stamps[i+2]===w&&stamps[i+3]===d&&
       stamps[i+4]===c&&stamps[i+5]===s&&stamps[i+6]===power)return
    same=false
    stamps[i]=x;stamps[i+1]=z;stamps[i+2]=w;stamps[i+3]=d
    stamps[i+4]=c;stamps[i+5]=s;stamps[i+6]=power
 }
 function begin(active){
    used=0;same=live===!!active;live=!!active
 }
 function finish(){
    if(same&&used===stamps.length)return
    stamps.length=used
    if(live)ink.fill(0)
    else ink.set(fixed)
    for(let i=0;i<used;i+=7)paint(stamps[i],stamps[i+1],stamps[i+2],stamps[i+3],stamps[i+4],stamps[i+5],stamps[i+6])
    texture.needsUpdate=true
 }
 return {drop,texture,freeze(){fixed.set(ink);frozen=true},begin,finish}
}
export function harbourCrew(root,arrivals=false){
 const {floor,zInner}=berth
 const B=colored('figures','北港旅客'),id='people'
 const {tube,sleeve,trunk}=tailoring(B,id,tint)
 const queue=rng(16227),rnd=rng(207),pose=rng(75148),form=rng(782951)
 const pick=a=>a[form(0,a.length)|0]
 // The same small rings occur on every layer of every traveller.
 // Cache only the azimuth terms, before applying the cut and pose.
 const rings=[]
 function section(n){
    return rings[n]??=Array.from({length:n},(_,j)=>{
       const a=TAU*j/n
       return {a,dx:sin(a),dz:cos(a),light:.962+.048*cos(a+.6)}
    })
 }
 const pt=v(),normal=v(),ink=[0,0,0]
 let personCount=0
 const rows=[],idle=rng(17371)
 function person(x,z,f,steer,path=null,talking=false,speaker=false){
   const habit=rng(87171+personCount*696831)
   const stanceShift=habit(-1,1),temper=habit()
   const gait=form(),travelling=!!path
   const turnBack=!travelling&&gait>.868
   const yaw=path?0:talking?steer+pose(-.288,.289):steer+(travelling?pose(-.394,.367):pose(-1.096,1.196))+(turnBack?2.82:0)
   const stride=path?0:form(1,10)*(rnd()<.5?-1:1)
   const turn=talking?form(-.238,.237):form(-.67,.841)*(path?.692:1)
   const delta=form(-3.4,3.4),tilt=form(1.5,5.1)+(travelling?2.1:0)
   const variant=form()*10|0,worker=variant===3||variant===7
   const lady=variant===4||variant===8||variant===9
   const coat=variant===0||variant===4||variant===6
   const jacket=pick(coats),sock=pick(trousers),bag=pick(leather)
   const lining=pick([0xf4d597,0xd8c7a8,0x72382e,0x824130,0x32546b,0x616d68,0x514545])
   const skin=pick([0xe9b58d,0xb37e54,0xd59b68,0xc78c5f,0xefc6a4])
   const hair=pick([0x513021,0x836347,0x654337,0xb0794e,0x453427,0x392a23])
   const boots=pick(leather),belt=pick(leather)
   const shade=worker?0x546576:variant===1?0xc79967:variant===0?sock:jacket
   const brass=0xc89252,cap=variant<4||variant===6||variant===7
   const at=(u,y,w)=>v(u*.001,y*.001,w*.001)
   const stitch=rng(41173+personCount*712141),bound=[],mark=()=>bound.push(B.get(id).ps.length)
   personCount++
   // A smooth radial section through each layer. Colour changes only at
   // sewn seams. Hem, toe and hat overhangs all have their own profiles.
   const shell=(n,col,rows,ang=0,wash)=>{
     const ca=cos(ang),sa=sin(ang),ring=section(n),hue=tint(col)
     const shape=rows.map(([x0,y0,z0,w,d],i)=>{
       const p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+1)]
       const slope=(p[3]+p[4]-q[3]-q[4])*.5/Math.max(1,Math.abs(p[1]-q[1]))
       const start=B.get(id).ps.length/3,level=.739+.31*i/(rows.length-1)
       for(let j=0;j<n;j++){
         const {a,dx,dz,light}=ring[j]
         const tr=dx*w*ca+dz*d*sa,fd=dz*d*ca-dx*w*sa
         // Both wash and vert consume the current sample immediately.
         pt.set((x0+tr)*.001,y0*.001,(z0+fd)*.001)
         normal.set(ang?sin(ang+a):dx,slope,ang?cos(ang+a):dz)
         const val=level*light
         ink[0]=hue[0]*val;ink[1]=hue[1]*val;ink[2]=hue[2]*val
         if(wash)wash(ink,i,dx,dz,pt,normal)
         B.vert(id,pt,normal,ink)
       }
       return start
     })
     for(let i=1;i<shape.length;i++)for(let j=0;j<n;j++){
       const a=shape[i-1],b=shape[i],k=(j+1)%n
       B.tri(id,a+j,a+k,b+j);B.tri(id,b+j,a+k,b+k)
     }
     const s=shape[0],t=shape.at(-1)
     for(let j=1;j<n-1;j++){
       B.tri(id,s,s+j+1,s+j)
       B.tri(id,t,t+j,t+j+1)
     }
   }
   function rod(col,h,t,w,r=w,n=5){
      const p=at(...h),q=at(...t),y=q.clone().sub(p).normalize()
      const x=v(0,Math.abs(y.y)>.9?0:1,Math.abs(y.y)>.9?1:0).cross(y).normalize()
      const z=v().crossVectors(x,y)
      const start=B.get(id).ps.length/3
      for(const [c,s] of [[p,w],[q,r]])for(let j=0;j<n;j++){
         const a=TAU*j/n,dir=x.clone().multiplyScalar(sin(a)).addScaledVector(z,cos(a))
         B.vert(id,c.clone().addScaledVector(dir,.001*s),dir,tint(col))
      }
      for(let i=0;i<n;i++){
         const j=(i+1)%n
         B.tri(id,start+i,start+j,start+n+i);B.tri(id,start+n+i,start+j,start+n+j)
      }
      for(let i=1;i<n-1;i++){
         B.tri(id,start,start+i+1,start+i);B.tri(id,start+n,start+n+i,start+n+i+1)
      }
   }
   const bead=(ink,x,y,z,r,h=r,d=r,n=6)=>shell(n,ink,[[x,y-h,z,.39*r,.38*d],[x,y,z,r,d],[x,y+h,z,.38*r,.37*d]])
   // Only one member of a pair tells the story. The other listens,
   // carrying luggage, checking a ticket or leaning a hand on a pocket.
   let style=travelling?pick([0,0,0,0,1,1,2,2,3,6,10,11]):
      talking?speaker?pick([0,1,3,4,7,7,7,8,9,10,11,13]):pick([0,0,0,1,2,3,4,10,11,12,12,13]):
      pick([0,1,2,4,5,6,7,9,10,11,12,13])
   // Adjacent neighbours should not repeat a conspicuous gesture.
   if(!path&&(style===5||style===8||style===9)&&rows.some(e=>
      !e.path&&(e.style===5||e.style===8||e.style===9)&&Math.hypot(x-e.x,z-e.z)<.951))
      style=temper<.27?10:temper<.49?3:temper<.78?11:0
   let folding=null
   const height=habit(-.0096,.0089)+(worker?.002:lady?-.0038:0)
   // A box against the chest, a heavy case at one side, rolled charts,
   // a hand at the brow, friends in conversation, or loose arms in motion.
   const handed=pose()<.5?-1:1
   // Fit the features, hair and frames to the same skull. Bone width,
   // expression and posture vary separately from the coat pattern.
   const age=.5+.5*cos(temper*29.87+variant*7.43)
   const strong=worker||!lady&&age>.72
   const browWeight=strong?1.48:lady?.71:1.07
   const bulk=(worker?.63:lady?-.83:0)+.974*stanceShift
   const w=form(.869,1.084)*(1+bulk*.072)
   const load=style===2?sock:jacket
   const stamps=[],hands=[]
   const stamp=(...values)=>stamps.push(values)
   if(!path)stamp(x+.005,z-.002,5.36,6.4,cos(yaw),sin(yaw),.304)
   const stance=[-1,1].map(k=>[k,k*form(travelling?7.3:9.1,travelling?10.2:13.5),form(.067,.231)*k])
   const hem=coat?form(49,64):form(72,80)
   const side=delta*.82
   const swing=coat?28.71:23.154,length=coat?24.417:16.913
   const coatRows=[
      [0,hem,-.11*tilt,swing*w,length],[0,hem+1.72,0,(swing+.391)*w,length+.518],
      [0,86,.711,20.42*w,14.693],[.33,90,1,18.265*w,13.317],
      [.4,94,1,17.672*w,12.72],[.45,96,1.3,18.449*w,13.571],
      [side*.571,98,1.13,18.72*w,13.616],[side,113,tilt*.68,20.87*w,15.48],
      [side,124,tilt*.952,(23.871+bulk*.46)*w,15.24],[delta,128,tilt,(22.26+bulk*.791)*w,13.958],
      [delta,132,tilt,18.416*w,11.84],[delta,134,tilt,13.442,10.371]
   ]
   // Lay out the leather and fingers in the same tangent frame. U is
   // across the strap and V follows the seam up to the shoulder. The
   // document uses a separate, tilted plane with the thumb behind it.
   const card=(u,y,d=0)=>[handed*(11.551+u),118.93+y,tilt+28.435+.443*y+d]
   const grip=style===10?(u,v,z)=>card(.36+.86*u+.401*v,-1.68-.51*u+.86*v,z)
      :(u,v,z)=>chest(handed*(8.17+.839*u+.544*v),120.7-.544*u+.839*v,3.791+z)
   for(const [k,tx,toe] of stance){
      mark()
      const heel=stride*k
      const knee=heel*.442+3.5
      if(!path){
         const X=x+.001*(tx*cos(yaw)+(heel+3)*sin(yaw))
         const Z=z+.001*((heel+3)*cos(yaw)-tx*sin(yaw))
         stamp(X,Z,1.67,3.02,cos(yaw+toe),sin(yaw+toe),.785)
      }
      const fore=(a,h,b)=>[tx+a*cos(toe)+b*sin(toe),h,heel-a*sin(toe)+b*cos(toe)]
      shell(9,0x403437,[[...fore(0,0,4),6.167,13.771],[...fore(0,2,4),6.878,14.384],[...fore(0,2.527,4),6.78,14.041]],toe)
      shell(9,boots,[[...fore(0,2.34,4),6.55,13.875],[...fore(0,4.48,4.461),6.607,13.35],
         [...fore(0,6.141,4.127),6.069,12.112],[...fore(0,8.217,1.363),5.74,8.786],[tx,13,heel,5.484,6.774]],toe)
      // The leg enters the coat just above its hem. Continuing a
      // separate cylinder to the waist used to cut through the cloth
      // at the far hip as the passenger twisted or took a long step.
      const thigh=coat?[[k*8.17,hem+4.1,.86,7.73*w,7.221]]:[
         [k*9.21,65,1,9.881*w,10.56],[k*8.1,hem+4,0,8.714*w,8.917]]
      shell(8,sock,[[tx,10.792,heel,7.17,7.396],[tx,13.81,heel,8.131,8.652],[tx,16.083,heel,7.735,8.297],
         [tx,17.829,heel+.56,8.428,8.796],[k*9,39,knee,6.87,7.4],[k*9,44,knee+.56,7.603,7.796],
         [k*9,46,knee,7.249,7.63],[k*9,49,knee,7.884,8.318],...thigh])
      if(worker||coat){
         shell(8,boots,[[tx,8.16,heel,6.347,8.263],[tx,15,heel,8.63,9.21],[tx,26,heel*.8+2.27,9.01,10.057],[tx,28,heel*.755+2.37,8.613,9.041]])
         shell(8,belt,[[tx,24.1,heel*.81+2,9.358,10.332],[tx,26.661,heel*.79+2.371,9.428,10.523]])
      }else{
         for(let i=0;i<2;i++)rod(bag,fore(-2.787,7.41+i*1.53,11.781-i*2.37),fore(2.787,7.372+i*1.54,11.792-i*2.37),.379,.468,4)
      }
      mark()
      const dx=k*19.94*w+delta,ex=(k*24.97+.71*delta)*w,walk=-k*stride
      const shoulder=[dx,123.272+bulk+stitch(-.72,.781)+k*stanceShift+(style===11&&k===handed?1.14:0),tilt+walk*.174]
      let elbow=[ex,104+stitch(-1.34,1.12),tilt-3.27+walk*.587],hand=[ex+k*2.48,79+Math.abs(walk)*.317,tilt+walk*.896+stitch(3.4,10.764)]
      let end=[ex,hand[1]+7,hand[2]-1]
      const close=k===handed?1:-1
      if(!path){
         const slip=k*stanceShift
         elbow[2]+=slip*6.363+close*2.211
         hand[2]+=slip*7.241+close*3.241
         end[2]=hand[2]-1.37
      }
      if(style===2){
         elbow=[k*24,102,tilt+6];hand=[k*16,97,tilt+32];end=[k*23,97,tilt+26]
      }else if(style===12){
         elbow=[k*23.55,103,tilt-13.5];end=[k*8,89+close*2.737,-21.7];hand=[k*3.01,89+close*2.765,-21.19]
      }else if(k===handed){
         if(style===1){elbow=[k*28,103,tilt];end=[k*35,87,tilt+.63];hand=[k*34,81,tilt+1]}
         if(style===3){elbow=[k*27,101,tilt+3];end=[k*17,111,tilt+21];hand=[k*12,115,tilt+23]}
         if(style===6){elbow=[k*27,102,tilt+5];end=[k*15,106.75,tilt+24.68];hand=[k*13,112.93,tilt+29.662]}
         if(style===4){elbow=[k*30,106,tilt-5];end=[k*21,99,tilt+7];hand=[k*18,95,tilt+10.97]}
         if(style===5){elbow=[k*31,124,tilt+12];end=[k*19,145,tilt+18];hand=[k*13.31,150,tilt+18]}
         if(style===7){
            const lift=temper*13.78
            elbow=[k*(23.4+habit(0,4)),104+lift*.32,tilt+6.694]
            end=[k*(19.3+lift*.56),99+lift,tilt+26.11];hand=[k*(19+lift*.53),101+lift,tilt+32.9]
         }
         if(style===8){
            elbow=[k*30,109,tilt+11.756];end=[k*34,116,tilt+31.127];hand=[k*36,117,tilt+35.4]
         }
         if(style===9){
            elbow=[k*(38+4*temper),118+temper*4.1,tilt+6.7]
            end=[k*(34+6*temper),137,tilt+13];hand=[k*(33+6*temper),144,tilt+14.3]
         }
         if(style===10){
            elbow=[k*27.171,103,tilt+4.31];end=[k*17,111.842,tilt+23.448];hand=[k*14.147,115.4,tilt+28.763]
         }
         if(style===11){
            elbow=[k*27.433,104.48,tilt+9.17]
            end=[delta*.82+k*18.303,114.663,tilt+17.337];hand=[delta*.36+k*12.936,121.433,tilt+17.684]
         }
         if(style===13){
            elbow=[k*29.443,104,-5.88];end=[k*21.557,90.414,5.835];hand=[k*18.111,85.621,8.663]
         }
      }
      const first=B.get(id).ps.length
      hands.push(sleeve(k,style===2||style===12||k===handed?style:0,shoulder,elbow,end,hand,load,lining,skin,worker,grip))
      if(k===handed&&style>=7&&style<=9)folding={first,elbow:elbow.map(z=>.001*z)}
   }
   mark()

   // Paint the folds into the fitted section. The breast stays flat
   // under the straps. Ease behind the belt fans out towards the hem.
   const shadeRow=[.87,.98,.654,.83,.65,1.088,.936,1.07,1,.952,.718,.497]
   shell(14,load,coatRows,0,(ink,i,u,v,p)=>{
      const cut=sin(9*u+1.4*v+.31*(i>1?i:0)+delta)
      const fold=i<2?cut*(coat?.232:.187):i===5||i===6?.216*cut:i<10?.142*cut:0
      const joint=Math.abs(u)**5*(i>=6?.36:.115)
      const rail=shadeRow[i]*(1+fold-joint)
      ink[0]*=rail;ink[1]*=rail;ink[2]*=rail+.14*joint
      if(i<2&&!(worker||coat)){
         p.y+=.00198*cut+.00211*u*stanceShift
         p.z+=.0012*cut*v
      }
   })
   // Cut each lapel and strap on the chest itself. A straight strap
   // used to disappear into jackets with a broad shoulder or waist.
   function chest(x,y,l=.473){
      const j=coatRows.findIndex((r,i)=>i>0&&r[1]>=y)
      const A=coatRows[j-1],C=coatRows[j],f=(y-A[1])/(C[1]-A[1])
      const at=i=>A[i]+(C[i]-A[i])*f
      const u=Math.asin(Math.min(.965,Math.abs(x)/at(3)))*14/TAU
      const n=Math.floor(u),a=n*TAU/14,b=(n+1)*TAU/14
      const f0=(Math.abs(x)/at(3)-sin(a))/(sin(b)-sin(a))
      const depth=cos(a)+(cos(b)-cos(a))*f0
      return [at(0)+x,y,at(2)+at(4)*depth+l]
   }
   function strip(color,row,l=.563){
      let last
      for(const [u,y,w,z=l] of row){
         const line=[-1,-.83,0,.83,1].map(k=>{
            const lateral=u+k*w,edge=Math.abs(k)===1
            const p=at(...chest(lateral,y,z+(edge?-.061:k?.131:.261)))
            const dye=tint(color).map(c=>c*(edge?.317:k<0?1.19:k?.879:1.022))
            return B.vert(id,p,v(lateral*.043+(edge?k*.53:0),y>125?.284:.012,1),dye)
         })
         if(last)for(let i=0;i<line.length-1;i++){
            B.tri(id,last[i],last[i+1],line[i+1])
            B.tri(id,last[i],line[i+1],line[i])
         }
         last=line
      }
   }
   const trim=worker?lining:variant===0||variant===2?bag:lining
   shell(14,belt,[[.1,88,1,19.866*w,14.725],[.1,89,1,20.081*w,14.73],[.24,94,1,19.64*w,14.21],[.33,94.572,1,18.738*w,13.757]])
   trunk(brass,1,91.44,15.667,7.883,5.924,1.559,.513)
   trunk(belt,1,91.4,16.369,6.149,3.364,.416,.131)
   shell(12,lining,[[delta,129,tilt,14.81,12.46],[delta,135.21,tilt,10.871,10.673],
      [delta,137.516,tilt-.861,10.307,10.218],[delta,138.32,tilt-.894,9.414,9.583],
      [delta,138.421,tilt-.391,7.716,8.057]],0,(ink,i,u,d,p)=>{
      if(i>1)p.y-=.00236*d
      if(i===4)for(let j=0;j<3;j++)ink[j]*=.401
   })
   shell(12,skin,[[delta,135,tilt,7.911,7.138],[delta,139,tilt+.415,6.226,6.644],
      [delta,141.47,tilt+.762,5.81,6.515],[delta,144.123,tilt+1.517,6.831,7.14]],
      0,(ink,i,u,d)=>{
         const occlusion=[.41,.713,.537,.33][i]*(.875-.159*d)
         for(let j=0;j<3;j++)ink[j]*=occlusion*(1-.053*j)
      })
   if(!worker){
      strip(trim,[[.04,94.468,.427],[.29,96,.38],[.35,103,.416],[.23,113,.431],[0,124,.581],[0,129,.68]],.34)
      for(let i=0;i<3;i++)bead(brass,...chest(-1.039,100+i*7.711,.599),.863,.906,.697,5)
      if((variant===5||variant===2)&&style!==2){
         strip(trim,[[10.121,110,.183],[10.121,112,3.918],[10.121,113,4.01],[10.121,117.24,4.081]],.524)
         strip(load,[[10.121,114.338,2.109],[10.141,115.496,3.789],[10.121,118,3.924]],1.016)
         bead(brass,...chest(10.121,115.629,1.357),.842,.833,.618,5)
      }
   }else{
      for(const k of [-1,1]){
         strip(bag,[[k*10.7,94.42,1.707],[k*10.916,99,1.82],[k*12.078,113,1.93],[k*12.31,124,1.93],[k*12.61,127.864,1.963],[k*12.89,131,1.993],[k*12.38,132,1.95],[k*11.881,133,1.819]],.961)
         tube(6,bag,[[chest(k*12.254,132.3,1.075),1.771],[[delta+k*12.321,134.382,tilt+3.991],1.96],
            [[delta+k*12.331,134.281,tilt-3.118],1.982],[[side+k*12.117,128,tilt-12.833],1.83],
            [[side+k*10.286,113,tilt*.68-14.221],1.892],[[.41+k*9.224,94,-10.746],1.66]])
         strip(brass,[[k*11.737,108.128,1.994],[k*11.872,109.851,2.016]],1.073)
         bead(brass,...chest(k*10.72,96.458,.991),1.018,1.091,.711)
      }
   }
   if(worker){
      // The pennant of the harbour watch sits above both braces.
      if(variant===3)strip(lining,[[0,118.4,.214],[0,125.7,.457],[0,131,.504]],.607)
      if(variant===3)for(const y of [119.3,123.6])bead(brass,...chest(-1.057,y,.657),.714,.72,.487,5)
      for(const k of [-1,1]){
         strip(lining,[[k*3.48,122.85,.052],[k*5.647,125.16,1.963],[k*7.43,127.4,2.637],[k*8.11,129.823,2.963]],.791)
         strip(belt,[[k*11.101,105.2,1.96],[k*11.24,108.28,1.97]],1.269)
      }
      shell(14,lining,[[0,hem+.32,0,(swing+.32)*w,length+.42],[0,hem+1.48,.02,(swing+.682)*w,length+.71]])
   }
   const scarf=variant===4?0x982a4d:variant===1?0xb24931:variant===7?0x973c2a:0x326b72
   if(variant===1||variant===4||variant===8||variant===7){
      shell(12,scarf,[[delta,127.24,tilt,14.917,15.233],[delta,129.2,tilt,15.461,14.894],[delta,132,tilt,15.02,13.411],
         [delta,134.71,tilt,13.121,11.84],[delta,137,tilt,10.6,10.9]])
      strip(scarf,[[4.818,114.669,.134],[3.779,116,1.671],[1.486,123,2.612],[-2.107,127.6,2.558,2.271],[-3.17,130,1.842,2.672]],1.37)
      bead(scarf,...chest(-2.492,128.927,2.716),3.131,2.38,2.107,8)
   }else if(!worker){
      for(const k of [-1,1])strip(lining,[[k*1.7,117.1,.091],[k*4.73,121.8,1.429],
         [k*7.873,127,2.379],[k*7.308,128.343,1.538],[k*10.073,129.63,3.007],[k*9.15,133.271,2.869]],1.273)
   }
   if(coat){
      shell(14,belt,[[0,hem+.276,0,29.437*w,25.11],[0,hem+2.163,0,29.583*w,25.124]])
      strip(lining,[[.35,hem+1,.604,1.11],[.33,hem+1.71,.665],[0,86,.584],[.17,88,.423]])
   }
   mark()
   const hx=delta+.43*turn,hz=tilt+2.74,hy=style===10?turn*.31+handed*.139:turn
   const face=(u,t,d)=>[hx+u*cos(hy)+d*sin(hy),t,hz-u*sin(hy)+d*cos(hy)]
   const chiselled=stitch()>.643&&!lady||strong
   const cheeks=1+.112*cos(variant*1.73+delta)+(strong?.038:0)
   const jaw=strong?1.043:chiselled?.917:lady?.664+.1*temper:.729+.128*temper
   const head=(n,col,profile,shade)=>shell(n,col,profile.map(([y,d,r,b,u=0])=>[...face(u,y,d),r,b]),hy,shade)
   const oval=(ink,u,y,d,w,h,r,n=6)=>shell(n,ink,[
      [...face(u,y-h,d),w*.33,r*.33],[...face(u,y-.34*h,d),w*.964,r*.968],
      [...face(u,y+.37*h,d),.935*w,r*.947],[...face(u,y+h,d),w*.332,r*.342]
   ],hy)
   head(20,skin,[
      [138.76+stanceShift*.48,5.03,3.938*jaw,5.227],[139.741,4.77,6.032*jaw,6.52],[141.25,3.34,7.711*jaw,8.17],[143.98,2.48,(chiselled?8.591:7.984)*cheeks,9.491],
      [147.92,1.69,9.12*cheeks,10.57],[151,1.197,9.594,10.718],[155,.671,9.89,10.776],[160,.24,9.572,9.62]
   ],(ink,i,u,v)=>{
      // Warm cheeks and the cool occlusion beneath a cap or fringe.
      const value=[.561,.811,.959,1.054,1.128,1.014,cap?.424:.657,.44][i]
      const cheek=i===4&&v>0?(lady?.277:.196)*Math.abs(u*v)*2:0
      ink[0]*=value+cheek*.31
      ink[1]*=value-cheek
      ink[2]*=value+.121*(1-value)-cheek*.64
   })
   // A single hairline follows the head turn. Sweep the lower rings
   // into irregular points over the neck. The small value shifts die
   // away towards the cap instead of outlining a separate set of locks.
   head(38,hair,[
      [143.513,-5.424,5.883,3.468],[144.962,-6.15,7.781,5.492],[147.887,-5.681,9.067,6.917],
      [151.719,-4.37,10.337,8.713],[153.686,-4.104,10.461,9.12],[155.431,-3.817,10.569,9.171],
      [158.557,-2.194,10.521,10.091],[161,-.52,10.391,11.29],[164.314,-.73,7.141,8.31]
   ],(ink,i,u,d,p,N)=>{
      const t=Math.max(0,1-i*.16),a=Math.atan2(u,-d)+.049*i*stanceShift
      const tuft=.566*cos(9*a+turn)+.423*sin(5*a+delta)+.292*cos(14*a+2*temper)
      const sheen=.8+.629*cos(10*a+delta)+.419*sin(4*a+.33*i)
      const shine=[.517,.699,.867,1.057,1.271,.936,.731,.694,.714][i]*(1+.321*t*tuft+.088*cos(4*a)+.39*sheen*sin(.67*i))
      const fall=.41+Math.max(0,1-Math.abs(i-3)*.271)
      const wave=.534*cos(8*a+delta)+.27*sin(11*a+.274*i)
      for(let j=0;j<3;j++)ink[j]*=Math.max(.25,shine*(1+wave*.431))
      N.x+=.319*fall*wave*cos(hy)
      N.z-=.319*fall*wave*sin(hy)
      p.y+=.00093*fall*wave
      p.z+=.000733*wave*d
      p.y+=.001*t*(1.797*d-1.338*tuft+.551*u)
      const lean=.001*t*(2.281*stanceShift+.862*sin(turn+1.179)+tuft*u*.645),rise=.00073*t*tuft*d
      p.x+=lean*cos(hy)+rise*sin(hy)
      p.z+=rise*cos(hy)-lean*sin(hy)
   })
   // Protrude the nose from the bridge. Set mouth and eyes directly
   // on the curved face, including those looking over their shoulder.
   const size=strong?.923:lady?.627:.763
   head(10,skin,[[146.574,11.812,.452,.416],[147.216,12.067,1.174*size,1.204*size],
      [147.902,12.26,1.211*size,1.358*size],[148.539,12.028,.862*size,.897*size],
      [150.03,11.437,.433,.496]])
   const read=style===10,bright=talking||temper<.287
   const smile=read?.283:bright?.947+.25*stanceShift:strong?-.33+.547*temper:.192+.531*stanceShift
   const grin=read?.81:bright?1.203:strong?1.132:.962
   const eyes=[]
   const skinStart=()=>B.get(id).ps.length
   const lips=speaker?skinStart():0
   if(lips)oval(0x692a2a,0,143.613,12.052,1.611,.739,.322,8)
   const rim=skinStart()
   const lashes=lady?0x49252a:0x422927
   const irisSpacing=3.877+.327*cos(delta)
   const specs=!worker&&variant!==9&&stitch()<.132
   const aperture=read?.883:strong?.734+.16*temper:lady?1.089+.199*stanceShift:.99+.216*stanceShift
   const slant=(temper-.47)*.87+(strong?.11:0)
   if(specs)rod(bag,face(-1.486,150.94,12.629),face(1.486,150.94,12.629),.181,.179,4)
   for(const k of [-1,1]){
      const iris=k*irisSpacing,high=151.067+stitch(-.085,.089)
      const me=face(0,143.671,12.227),corner=face(k*2.273*grin,143.695+smile,11.849-.49*(grin-1))
      const lip=face(k*1.411*grin,143.596+.34*smile,12.103)
      rod(0x692f28,me,lip,.201,.209,5)
      rod(0x692f28,lip,corner,.232,.105,4)
      const shade=age>.63?0x39252a:age>.31?0x24333a:0x55352c
      const startEye=skinStart()
      const line=high+aperture*1.45
      const radius=strong?1.738:1.841
      const z=10.816-.414*(irisSpacing-3.842)
      const u=iris+(read?handed*.251:.306*sin(.473+turn*3.5))
      oval(0xfff6e4,iris,high,z,radius,1.582*aperture,1.045,10)
      const pupil=skinStart(),lift=read?-.04:.021
      oval(shade,u,high+lift,z+.621,strong?.941:1.146,1.268*aperture,.749,10)
      oval(0xfffef4,u-.294,high+lift+.591*aperture,z+1.286,.319,.341,.217,5)
      const fleck=skinStart()
      const arc=face(iris+.215*k,line,z+.561)
      rod(lashes,face(iris-k*1.431,line-.51-slant,11.664),arc,.162,.321,4)
      rod(lashes,arc,face(iris+1.758*k,line-.637+slant,10.262),.314,.131,4)
      eyes.push([startEye,skinStart(),pupil,fleck])
      const brow=line+1.866+.296*cos(delta+.22*k)+.526*stanceShift*k
      const slope=read?.081:strong?.58:bright?-.216:.213+slant
      const tip=face(k*4.579,brow,10.426)
      rod(hair,face(k*1.92,brow-slope,11.678),tip,.275*browWeight,.392*browWeight,5)
      rod(hair,tip,face(k*6.464,brow-.543+.623*slant,9.089),.404*browWeight,.171,5)
      oval(skin,k*9.221,149.61,.682,1.912,3.035,2.045)
      oval(0xbf7352,k*10.012,149.718,1.322,1.192,1.805,1.185)
      head(6,hair,[[lady?147.77:149.04,6.727,.362,.539,k*8.261],
         [152.92,5.365,1.647,2.638,k*8.454],[157.422,3.418,2.712,4.033,k*8.109]])
      if((worker&&(temper>.43||variant===7))||chiselled&&variant===0){
         tube(6,hair,[[face(0,146.389,11.767),.768],[face(k*2.523,146.41,11.553),1.141],
            [face(k*4.447,145.142,10.783),.678],[face(k*4.59,144.327,10.621),.176]])
      }
      if(specs){
         const frame=(j)=>{
            const u=TAU*j/12
            return face(k*(4.219+2.91*cos(u)),150.83+2.774*sin(u),12.094-1.043*cos(u))
         }
         for(let j=0;j<12;j++)rod(bag,frame(j),frame(j+1),.17,.17,4)
         rod(bag,frame(0),face(k*10.101,152.116,.011),.18,.259,4)
      }
   }
   if(cap){
      // Small, uneven locks catch the warm edge beneath the visor.
      if(!worker||temper<.36)for(let i=-1;i<=1;i++){
         const u=4.76*i,tip=u+1.977*stanceShift+.942*sin(delta+i)
         const z=11.59-.063*tip*tip,h=155.317+.872*cos(3*temper+i*.9)
         head(6,hair,[[h,z,.217,.407,tip],[h+1.456,z-.014,1.417,1.147,tip-.888*stanceShift],
            [158.52,10.512-.067*u*u,2.317,1.716,u]])
      }
      const wide=variant===1,brim=wide?form(15.86,18.711):form(11.74,13.333)
      const peak=wide?1:variant===0?.964:worker?3.403:3.932
      const lean=stanceShift*(worker?1.009:2.673)
      head(16,shade,[[156.923,peak,brim-.63,brim*1.081],[157.41,peak,brim+.081,brim*1.131],
         [158.37,peak,brim,brim*1.109],[158.82,0,11.997,12.404],[162.211,0,worker?12.81:11.845,12.833],
         [165.422,worker?1.37:-.632,worker?13.342:11.31,11.894,lean*.446],[167.437,-.207,11.398,11.651,lean*.648],
         [168.64,-.571,10.369,10.12,lean*.772],[169.918+temper,-.832,7.871,8.053,lean],[170.276+temper,-.854,4.389,4.69,lean]])
      head(16,bag,[[157.395,peak,brim+.111,brim*1.143],[157.728,peak,brim+.099,brim*1.129]])
      head(14,worker?bag:lining,[[158.776,0,12.462,12.693],[159.714,0,12.533,13.062],[160.79,0,12.492,13.185]])
      if(worker)for(const k of [-1,1]){
         oval(bag,k*5.989,161.98,11.874,4.697,4.494,2.672,9)
         oval(0x75acb1,k*5.982,162.12,13.381,3.629,3.53,1.916,9)
         oval(0xc5f3eb,k*5.982-1.472,163.25,14.927,1.114,.579,.216)
      }else if(!wide&&variant%2===0){
         oval(brass,0,162.651,12.972,1.821,2.04,.521,8)
         oval(belt,0,162.651,13.397,1.253,1.474,.268,8)
         for(const k of [-1,1])rod(brass,face(0,162.421,13.626),face(k*.996,163.265,13.598),.282,.12)
      }
   }else{
      head(15,hair,[[156.878,-.121,10.826,12.243],[159.365,-.833,11.602,12.498],
         [162.73,-1,11.724,12.691],[166.106,-1.14,9.74,10.791],[168.614,-1.11,6.78,7.819],
         [170.29,-1.037,3.151,3.752]])
      const side=stitch()<.5?-1:1
      for(let i=-2;i<=2;i++){
         const u=i*4.007,l=stitch(153.681,155.795)+Math.abs(i)*.34,z=10.692-.921*i*i
         head(6,hair,[[l,z+.697,.413,.514,u+side*2.17],[l+1.69,z+.362,1.653,1.194,u+.987*side],
            [159.417,z-.247,2.798,1.838,u],[163.154,z-2.561,2.133,1.617,u-.931*side]])
      }
      if(variant===4){
         oval(hair,0,153.81,-15,7.781,7.81,6.913,10)
         rod(lining,face(-4,150,-13),face(4.8,150,-13),3.049)
      }else if(variant===9){
         tube(8,hair,[[face(0,152,-11),5.567],[face(.973,144,-14),4.798],
            [face(5.341,131,-16.692),3.834],[face(6.872,122,-16.74),1.352]])
         oval(lining,6.09,126.24,-16.237,3.88,2.417,4.164)
      }else if(variant===8){
         head(14,hair,[[137.384,-8.889,7.703,3.51],[139.151,-8.621,10.277,6.216],
            [142.19,-7.138,11.242,7.418],[147.75,-6.774,10.988,7.889],[155.774,-5.81,10.144,7.313]])
         for(let k=-2;k<=2;k++){
            const u=k*3.81
            tube(6,hair,[[face(u,151.8,-10.531+Math.abs(k)),2.939],[face(u+.47,144,-13.58+Math.abs(k)),2.494],
              [face(u-1.116*side,136.447+1.07*cos(k*3.37),-11.779+Math.abs(k)),.849]])
         }
      }
   }
   const width=(lady?.966:worker?1.052:1)+.106*sin(44.7*temper+variant)
   const stretch=1+.086*stanceShift+(worker?-.032:0)
   const ps=B.get(id).ps
   for(let j=bound[5];j<ps.length;j+=3){
      // Taper through the neck. Scaling across the local ear axis
      // keeps ears, eyelashes and the lifted cap brim together at yaw.
      const h=ps[j+1]*1000
      const s=Math.min(1,Math.max(0,(h-137)*.13))
      const u=(ps[j]-.001*hx)*cos(hy)-(ps[j+2]-.001*hz)*sin(hy)
      const m=u*s*(width-1)
      ps[j]+=m*cos(hy);ps[j+2]-=m*sin(hy)
      ps[j+1]+=(stretch-1)*.001*(h-139)*s
   }
   mark()
   if(style===2){
      const box=0xb37646
      trunk(box,0,102,tilt+24.621,29.67,21.7,18.351,1.21)
      for(let s of [-1,1])rod(0xe4bb7e,[13.43*s,92,tilt+33.71],[13.43*s,111,tilt+33.71],1.543,1.447)
      rod(0xeabe81,[-12.873,92,tilt+33.91],[12.873,111,tilt+33.91],1.397,1.383)
      for(let y of [92,111])trunk(belt,0,y,tilt+24.62,30.31,2.072,19.531,.743)
   }else if(style===1){
      const a=handed*33.57
      for(let side of [-1,1])rod(belt,[a,79.5,tilt+1+5*side],[a,74,tilt+6*side],1.164)
      rod(belt,[a,79.4,tilt-4.77],[a,79.4,tilt+6.77],1.234)
      trunk(bag,a,60.7,tilt,15.731,28.62,43.83,1.984)
      for(let side of [-1,1]){
         const z=tilt+side*13.661
         trunk(belt,a,60.7,z,16.69,29.319,3.294,.471)
         trunk(brass,a+handed*8.596,65.1,z,1.042,3.051,3.469,.28)
         for(const h of [48.83,72.433])trunk(belt,a,h,tilt+side*19.177,16.24,5.07,6.477,1.732)
      }
   }else if(style===6){
      // Roll the chart under the carrying arm on either side. The
      // paper, string and seal share the hand's side and pitch.
      const map=t=>[handed*(12.4+t),115.43-t*.47,tilt+26.18-.16*t]
      rod(0xefd3a2,map(-18.92),map(17.61),3.806,3.794,12)
      for(let t of [-12.8,9.96])rod(0xa85a34,map(t),map(t+1.541),3.932,3.946,12)
      for(let t of [-18.92,17.61])rod(0x9a7353,map(t),map(t+.134*Math.sign(t)),2.221,2.339,10)
   }else if(style===10){
      // The lower corner clears the folded third finger, with thumb and
      // fingertips on opposite faces of the card throughout the gesture.
      const ticket=(u,y,d=0)=>card(u-2.18,y+.81,d-.017)

      for(const [ink,u,z,y] of [[0xf5dcaa,-5.1,5.1,10.5],[0x864137,-5.11,5.11,1.8]]){
         const a=ink===0xf5dcaa?-2.171:.411
         const n=B.get(id).ps.length/3
         for(const [x,t] of [[u,a],[z,a],[z,y],[u,y]])
            B.vert(id,at(...ticket(x,t,a>0?.103:0)),v(0,-.387,.922),tint(ink))
         B.tri(id,n,n+1,n+2);B.tri(id,n,n+2,n+3)
      }
      rod(0x775644,ticket(-3,7.19,.096),ticket(2.941,7.19,.096),.267,.264,5)
      for(let j=0;j<2;j++)rod(0xa27043,ticket(-3,5.419-j,.153),ticket(.41+j,5.419-j,.153),.142,.159,4)
      bead(0x9a3727,...ticket(2.778,4.122,.248),1.173,1.143,.471,8)
   }else if(style!==4&&style!==8&&style!==12){
      const size=form()<.47?1:.626
      const x0=delta*.71+2
      shell(7,bag,[[x0,90,-12,13.27*size,6.1*size],[x0,94,-15,16*size,7.37*size],[x0,91+34*size,tilt-19,15.6*size,7.6*size],[x0,94+34*size,tilt-15,14*size,6.11*size]])
      shell(6,belt,[[x0,90+19*size,-17,15.51*size,7.14*size],[x0,90+30*size,tilt-18,16*size,7.77*size]])
      bead(brass,x0,92+19*size,-17-6.77*size,1.46,1.67,1.13)
      const sideBag=style===11?handed:1
      const over=row=>row.map(([u,...rest])=>[sideBag*u,...rest])
      strip(belt,over([[-11.231,87.756,1.886,1.614],[-9.37,91.346,2.172,2.636],
         [-7.38,94.77,2.318,2.422],[-5.94,97,2.357],[-3.664,102,2.342],[1.571,110,2.303],
         ...style===11?[[4.665,115.32,2.28],[6.416,118,2.23,3.47],[8.17,120.7,2.21,3.69],[10.31,124,2.192,3.047],[11.46,126.2,2.14,1.89]]
             :[[6.416,118,2.231],[10.31,124,2.192]],[12.316,128,2.021],[13.416,131,2.013],[12.319,133.681,1.94]]),1.672)
      strip(brass,over(style===11?[[2.48,111.43,2.53],[3.316,112.777,2.53]]:[[8.742,121.59,2.498],[9.663,123.207,2.543]]),2.143)
      tube(6,belt,[[chest(12.319*sideBag,133.681,1.94),2.091],[[delta+11.719*sideBag,134,tilt],2.149],
         [[delta+11.527*sideBag,127.617,tilt-11.22],2.13],[[x0+10*size*sideBag,87+32*size,tilt-17.39],2.161]])
      for(const k of [-1,1]){
         const u=x0+k*8.523*size
         rod(belt,[u,92+10*size,-15.08-6.77*size],[u,93+29*size,tilt-17.184-7.741*size],1.41,1.43,6)
         bead(brass,u,92+14*size,-16.27-7.251*size,1.173,1.159,.647)
      }
      if(size===1&&form()>.28){
         const roll=(t,d=0,h=0)=>[x0+t,126.719+.386*sin(t*.51)+h,tilt-19.067-.047*t+d]
         const blanket=[[-15.84,4.862],[-15.24,5.947],[-11,6.174],[-8,5.479],
            [-5.09,6.272],[-4.26,6.067],[-3.93,6.311],[.51,6.113],[.928,6.432],[3.78,6.124],[8,5.479],[11,6.174],[15.28,5.961],[15.81,5.238]]
         tube(10,lining,blanket.map(([t,r])=>[roll(t),r,r*.965]))
         // Follow the same section as the edge of the roll under each buckle.
         tube(5,bag,blanket.slice(1,-1).map(([t,r])=>[roll(t,-.957*r,-.298*r),.187]))
         for(const k of [-1,1]){
            rod(belt,roll(k*7.27),roll(k*9.682),6.046,6.018,10)
            const clasp=(t,d,h)=>roll(k*8.456+t,d,h)
            trunk(brass,...clasp(0,-5.879,0),3.32,2.499,.466,.298)
            trunk(belt,...clasp(0,-6.132,0),2.415,1.541,.213,.179)
            rod(brass,clasp(0,-6.259,1.074),clasp(0,-6.267,-.368),.173,.131)
            bead(brass,...clasp(0,-5.153,-2.923),.339,.338,.381)
            rod(bag,roll(k*15.73),roll(k*15.95),3.844,3.847,9)
            rod(lining,roll(k*15.894),roll(k*16.023),2.832,2.814,8)
         }
      }
   }
   mark()
   // Animation marks count position components, while draw ranges count
   // indices. Rebase the marks once, preserving zero for a closed mouth.
   const {base,from,to}=B.seal(id)
   for(const marks of [bound,hands,...eyes])for(let j=0;j<marks.length;j++)marks[j]+=base
   if(folding)folding.first+=base
   rows.push({x,z,y:f,path,stamps,from,to,talking,speaker,variant,eyes,lips:lips?lips+base:0,rim:rim+base,
      hands,height,folding,stanceShift,temper,phase:idle(0,TAU),yaw,bound,style,handed,tilt:tilt*.001})
 }
 // The outbound and returning passengers share a hatch. Wait for a
 // friend in the spaces to either side, never on the moving line.
 const clear=offRoute()
 for(let j of [-1,0,1]){
    const planted=[],count=j===0?26:39,bridge=arrivals||j===0?0:16
    for(let n=0;n<count;n++){
       let x,z,turn,free=false
       const gangway=n<bridge
       for(let pass=0;pass<600;pass++){
          z=gangway?queue(-34.949,zInner-.079):queue(zInner+.107,-31.194-.047*Math.abs(j))
          const curve=sin((z+34.9)*3.57+1.63*j)
          const lane=j*6.53*Math.min(-z/32,1)
          const s=n%2===0?-1:1
          x=gangway?lane+s*queue(.317,.462):
             lane+queue(-.717,.716)
          if(n>0&&n!==bridge&&n%3!==0&&pass<34){
             const lead=planted[n-1]
             const b=queue(.041,TAU),d=queue(.156,.219)
             const x0=lead.x+sin(b)*d,z0=lead.z+cos(b)*d
             const far=gangway?.476:.718
             if(Math.abs(x0-lane)>far||z0<(gangway?-34.933:zInner+.112)||z0>(gangway?zInner-.084:-31.194-.047*Math.abs(j)))continue
             x=x0;z=z0
          }
          if(arrivals&&Math.hypot(x,z+32.6)<.258)continue
          // Keep the sight line from each gangway to the inner arch
          // free for a pair. The travelling queues may cross the aisle.
          if(!gangway&&Math.abs(x-j*6.53)<.285)continue
          if(!clear(x,z)||planted.some(q=>Math.hypot(q.x-x,q.z-z)<(pass<120?.153:.126)))continue
          if(!gangway){
             if(z< -32.74&&Math.abs(x-lane)>.526)continue
             if(Math.hypot(Math.abs(x-lane)-.763,z+32.254)<.175)continue
          }
          turn=gangway?-s*.832+curve*.382:-j*.206+curve*.683
          free=true;break
       }
       if(!free)throw Error('Passenger spacing '+[j,n])
       planted.push({x,z,turn})
    }
    for(let [i,p] of planted.entries()){
       if(i!==bridge&&i%3&&i>0){
          const q=planted[i-1]
          const dx=q.x-p.x,dz=q.z-p.z
          if(Math.hypot(dx,dz)<.272){
             p.turn=Math.atan2(dx,dz);p.talking=true
             if(!q.talking){q.turn=p.turn+Math.PI;q.talking=true;q.speaker=queue()<.48}
             p.speaker=!q.speaker
          }
       }
    }
    for(const p of planted)person(p.x,p.z,p.z<zInner?floor+.002:floor+.012,p.turn,null,p.talking,p.speaker)
 }
 for(const path of streams())person(0,0,0,0,path)
 B.commit(root)
 return rows
}

// Rebind the fixed footprints and animation after the worker relinquishes
// its buffers. Textures and scene objects never cross the worker boundary.
export function greet(root,rows){
 const shadow=footprintSheet()
 for(const row of rows)for(const stamp of row.stamps)shadow.drop(...stamp)
 shadow.freeze()
 root.footholds=shadow.texture
 embark(root,rows,shadow)
 return root
}
