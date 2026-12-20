// Small figures are a removable ruler, independent of the building.
// Units for the pattern are centimetres. Soles and cap always land on
// y=0 and y=170 so a distant person and a nearby one stay comparable.
import {DataTexture,RedFormat,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {colored} from './彩绘.js'
import {v,TAU,rng,cos,sin} from './造型.js'
import {berth} from './下城.js'
const coats=[0xb99f75,0x9e5638,0x315264,0x758768,0xb59261,0x465770,0xd4a75b,0x793f38,0xdac5a1,0x5b7376]
const trousers=[0x44484f,0x3e4540,0x404e62,0x736653,0x725341]
const leather=[0x603c2c,0x563930,0x734736,0x584439]
const colors=new Map()
function tint(k){
 if(!colors.has(k))colors.set(k,[k>>16&255,k>>8&255,k&255].map(n=>(n/255)**2.2))
 return colors.get(k)
}
// Three narrow strips under the bridge approaches, allocated only with
// the removable scale model. World coordinates keep shadows on the boards
// or apron without floating discs or polygon offset against the stone.
function footprintSheet(){
 const width=512*3,height=896,ink=new Uint8Array(width*height)
 function drop(x,z,w,d,a,power){
    const lane=Math.round(x/6.53)
    const u=(lane+1)*512+256+(x-6.53*lane)*200
    const v=(z+35.22)*200
    const c=cos(a),s=sin(a),r=Math.ceil(Math.max(w,d)*3.)
    for(let y=Math.max(0,Math.floor(v-r));y<Math.min(height,v+r);y++){
       for(let i=Math.max(0,Math.floor(u-r));i<Math.min(width,u+r);i++){
          const X=i+.5-u,Z=y+.5-v
          const dx=(X*c-Z*s)/w,dz=(Z*c+X*s)/d
          const dark=power*Math.exp(-(dx*dx+dz*dz))
          const h=y*width+i
          ink[h]=Math.round(ink[h]+(255-ink[h])*dark)
       }
    }
 }
 return {drop,texture(){
    const t=new DataTexture(ink,width,height,RedFormat)
    t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter
    t.needsUpdate=true;return t
 }}
}
export function harbourCrew(root){
 const shadow=footprintSheet()
 const {floor,zInner}=berth
 const B=colored('figures','泊岸人群 · 尺度参照'),id='people'
 const queue=rng(16227),rnd=rng(207),pose=rng(75148),form=rng(782951)
 const pick=a=>a[form(0,a.length)|0]
 let personCount=0
 function person(x,z,f,steer){
   const gait=form(),travelling=gait<.73
   const turnBack=!travelling&&gait>.868
   const yaw=steer+(travelling?pose(-.394,.367):pose(-1.096,1.196))+(turnBack?2.82:0)
   const stride=(travelling?form(12,31):form(1,9))*(rnd()<.5?-1:1)
   const turn=form(-.67,.841)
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
   const at=(u,y,w)=>v(x+(u*cos(yaw)+w*sin(yaw))*.001,f+y*.001,z+(w*cos(yaw)-u*sin(yaw))*.001)
   personCount++
   // A smooth radial section through each layer. Colour changes only at
   // sewn seams. Hem, toe and hat overhangs all have their own profiles.
   const shell=(n,col,rows,ang=0)=>{
     const ca=cos(ang),sa=sin(ang)
     const shape=rows.map(([x0,y0,z0,w,d],i)=>{
       const p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+1)]
       const slope=(p[3]+p[4]-q[3]-q[4])*.5/Math.max(1,Math.abs(p[1]-q[1]))
       const hue=tint(col)
       const start=B.get(id).ps.length/3
       for(let j=0;j<n;j++){
         const a=TAU*j/n,dx=sin(a),dz=cos(a)
         const tr=dx*w*ca+dz*d*sa,fd=dz*d*ca-dx*w*sa
         const pt=at(x0+tr,y0,z0+fd)
         const normal=v(sin(yaw+ang+a),slope,cos(yaw+ang+a))
         const val=(.739+.31*i/(rows.length-1))*(.962+.048*cos(a+.6))
         B.vert(id,pt,normal,[hue[0]*val,hue[1]*val,hue[2]*val])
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
   const style=travelling?pick([0,0,1,1,2,3,4,6]):pick([0,2,4,5,7,8,9])
   // A box against the chest, a heavy case at one side, rolled charts,
   // a hand at the brow, friends in conversation, or loose arms in motion.
   const handed=pose()<.5?-1:1
   const w=form(.885,1.114)*(lady?.901:1)
   const load=style===2?sock:jacket
   shadow.drop(x+.005,z-.002,7.6,8.9,yaw,.304)
   for(let k of [-1,1]){
      const heel=stride*k,tx=k*form(travelling?7.3:9.1,travelling?10.2:13.5),toe=form(.067,.231)*k
      const raised=heel< -15?Math.min(6,-.36*(heel+15)):0
      const knee=heel*.442+3.5+.75*raised
      const foot=at(tx,0,heel+3)
      shadow.drop(foot.x,foot.z,1.9,3.85,yaw+toe,.71)
      shadow.drop(foot.x,foot.z,3.2,4.8,yaw+toe,.283)
      shell(7,boots,[[tx,0,heel+4,6.4,13.28],[tx,4,heel+4,6.81,14.1],[tx,9,heel+1,5.41,9],[tx,13,heel,5.2,6.6]],toe)
      shell(7,sock,[[tx,12,heel,7.2,7.38],[tx,16,heel,8,8.54],[k*9,42,knee,6.87,7.4],[k*9,49,knee,7.871,8.306],[k*9.24,71,1,10.8*w,11.4],[k*8.8,86,0,10.11*w,9.6]])
      if(worker||coat)shell(6,boots,[[tx,10,heel,7.33,8.401],[tx,15,heel,8.63,9.21],[tx,26,heel*.8+2.27,9.01,10.057],[tx,28,heel*.755+2.37,8.613,9.041]])
      const dx=(k*22+delta)*w,ex=(k*25+.71*delta)*w,walk=-k*stride
      const shoulder=[dx,125,tilt+walk*.108]
      let elbow=[ex,104,tilt-.96+walk*.451],hand=[ex+k*.37,79+Math.abs(walk)*.31,tilt+walk*.819+7]
      let end=[ex,hand[1]+7,hand[2]-1]
      if(style===2){
         elbow=[k*24,102,tilt+6];hand=[k*16,97,tilt+32];end=[k*23,97,tilt+26]
      }else if(k===handed){
         if(style===1){elbow=[k*28,103,tilt];end=[k*33,86,tilt+1];hand=[k*33,80,tilt+2]}
         if(style===3||style===6){elbow=[k*27,101,tilt+3];end=[k*17,111,tilt+21];hand=[k*12,115,tilt+23]}
         if(style===4){elbow=[k*31,104,tilt-7];end=[k*20,94,tilt+4];hand=[k*19,93,tilt+8]}
         if(style===5){elbow=[k*31,124,tilt+12];end=[k*17,144,tilt+18];hand=[k*11,150,tilt+19]}
         if(style===7){elbow=[k*26,111,tilt+16];end=[k*24,115,tilt+35];hand=[k*23,119,tilt+39]}
         if(style===8){elbow=[k*37,114,tilt+13];end=[k*52,114,tilt+24];hand=[k*57,114,tilt+27]}
         if(style===9){elbow=[k*33,123,tilt-1];end=[k*28,143,tilt+1];hand=[k*25,151,tilt+4]}
      }
      const cuff=end.map((v,i)=>v*.821+elbow[i]*.179)
      bead(jacket,...shoulder,7.806,7.24,7.912,7)
      rod(jacket,shoulder,elbow,7.69,6.41,7)
      bead(jacket,...elbow,6.357,6.5,6.27,6)
      rod(worker?skin:jacket,elbow,end,6.123,4.26,7)
      rod(worker?jacket:lining,cuff,end,5.45,5.47,6)
      rod(skin,end,hand,3.14,3.94,6);bead(skin,...hand,3.933,4.46,4.24)
   }
   const hem=coat?form(49,64):form(72,80),side=delta*.82
   shell(10,load,[[0,hem,-.08*tilt,(coat?27:21)*w,coat?24:15.7],[0,hem+2,0,(coat?27:22)*w,coat?24.5:16.2],[.4,92,1,17.61*w,12.6],[side,113,tilt*.68,20*w,15.48],[side,127,tilt,23.3*w,14.6],[delta,134,tilt,14.7,10.1]])
   shell(9,belt,[[.1,89,1,19.81*w,14.27],[.1,94,1,19.64*w,14.21]])
   shell(4,brass,[[1,89,15.11,5.17,1.59],[1,94,15.24,5.04,1.57]])
   shell(9,lining,[[delta,128,tilt,14.81,12.46],[delta,135.6,tilt,10.28,10],[delta,139,tilt,8.51,9.4]])
   shell(7,skin,[[delta,135,tilt,6.46,6.39],[delta,143,tilt+2,6.47,6.22]])
   if(!worker){
      for(let i=0;i<3;i++)bead(brass,delta*.735,101+i*7.8,16.39+tilt*.68,.91,1,.87,4)
   }else{
      for(let k of [-1,1])rod(bag,[k*14,101,11+tilt*.61],[k*12+side,132,10+tilt],2.06,2.11,5)
   }
   const hx=delta+.43*turn,hz=tilt+2.74,hy=turn
   const face=(u,t,d)=>[hx+u*cos(hy)+d*sin(hy),t,hz-u*sin(hy)+d*cos(hy)]
   shell(10,skin,[...[[139,4,5.37,6.78],[144,2.4,8.28,9.53],[151,1.1,9.37,10.69],[160,.2,9.43,9.62]].map(([y,d,r,b])=>[...face(0,y,d),r,b])],hy)
   shell(10,hair,[[...face(0,144,-6),6.77,4.59],[...face(0,151,-4.78),10.04,7.88],[...face(0,157,-1.82),10.657,10.559],[...face(0,160,0),9.211,9.52],[...face(0,164,0),7.47,7.633]],hy)
   bead(skin,...face(0,148,11.67),1.38,1.92,1.667)
   rod(0x955537,face(-1.58,144.12,11.72),face(1.65,144.18,11.72),.278)
   for(let k of [-1,1]){
     bead(0x372e2a,...face(k*4.031,151.38,10.793),.879,1.579,.94,5)
     rod(hair,face(k*2.371,154,11.41),face(k*6.014,154.257,9.17),.437,.519)
     bead(skin,...face(k*9.164,149.61,.72),1.991,3.054,2.314)
     rod(hair,face(k*8.084,157,4.46),face(k*8.279,149.499,5.77),3.74,.703,5)
     if(worker)rod(hair,face(0,146.433,11.677),face(k*4.446,145.626,10.677),.887,1.087,5)
   }
   if(cap){
      const wide=variant===1,brim=wide?form(15.86,18.711):form(11.74,13.333)
      shell(11,shade,[[...face(0,156.71,wide?1:3.62),brim,brim*1.09],[...face(0,158.34,wide?1:3.92),brim+.11,brim*1.08],[...face(0,158.74,0),11.74,11.81],[...face(0,165,worker?1.69:-.54),worker?13:10.7,11.93],[...face(0,170,-.83),8.53,8.34]],hy)
      shell(10,worker?bag:lining,[[...face(0,158.72,0),12.157,12.16],[...face(0,160.182,0),11.977,12.45]],hy)
      if(worker)for(let k of [-1,1]){
        bead(bag,...face(k*5.989,161.6,11.458),4.879,4.833,2.697)
        bead(0x75acb1,...face(k*5.989,161.71,13.136),3.788,3.756,2.114)
      }
   }else{
      shell(10,hair,[[...face(0,156.04,-.1),11.36,12.55],[...face(0,162,-1),11.77,12.21],[...face(0,167,-1.1),8.777,9.698],[...face(0,170,-1),4.27,4.61]],hy)
      for(let i=-1;i<=1;i++)rod(hair,face(i*6,159,7.858),face(i*5.379+2,154.426+Math.abs(i),11.2-i*i),3.63,1.083,6)
      if(variant===4){
         bead(hair,...face(0,152,-15),7.1,7.653,6.658)
         rod(lining,face(-4,150,-13),face(4.8,150,-13),3.049)
      }else if(variant===9){
         rod(hair,face(0,152,-11),face(6.8,122,-15),5.477,2.337,7)
         bead(lining,...face(6,125,-15),3.552,2.269,3.811)
      }else if(variant===8)bead(hair,...face(0,142,-8.47),11.063,12.69,7.438)
   }
   if(style===2){
      const box=0xb37646
      shell(4,box,[[0,91,tilt+21,23,17],[0,113,tilt+21,23,17]],.764)
      for(let y of [92,110])shell(4,belt,[[0,y,tilt+21,23.86,17.91],[0,y+2,tilt+21,23.97,17.86]],.764)
   }else if(style===1){
      const a=handed*33
      for(let side of [-1,1])rod(belt,[a,81,tilt+3*side],[a,74,tilt+6*side],1.48)
      shell(4,bag,[[a,46,tilt,11,28],[a,49,tilt,12,29],[a,71,tilt,12,29],[a,75,tilt,11,28]],.778)
      for(let y of [49,68])shell(4,lining,[[a,y,tilt,12.69,30],[a,y+1,tilt,12.66,30]],.778)
   }else if(style===6){
      rod(0xefd3a2,[-9,106,tilt+21],[21,121,tilt+20],4.23,4.18,8)
      rod(0xae4835,[4,112.5,tilt+20.6],[7,114,tilt+20.5],4.48,4.48,8)
   }else if(style!==4&&style!==8){
      const size=form()<.47?1:.626
      const x0=delta*.71+2
      shell(7,bag,[[x0,90,-12,13.27*size,6.1*size],[x0,94,-15,16*size,7.37*size],[x0,91+34*size,tilt-19,15.6*size,7.6*size],[x0,94+34*size,tilt-15,14*size,6.11*size]])
      shell(6,belt,[[x0,90+19*size,-17,15.51*size,7.14*size],[x0,90+30*size,tilt-18,16*size,7.77*size]])
      bead(brass,x0,92+19*size,-17-6.77*size,1.46,1.67,1.13)
      shell(5,belt,[[-12.,87,10.91,2.147,2.77],[delta,108,16.71+tilt*.47,2.782,3.13],[delta+14.,129,tilt+9.22,2.74,2.91],[delta+15,132,tilt+3.77,2.37,2.79]])
      if(size===1&&form()>.28)rod(lining,[x0-15,127,tilt-19],[x0+15,127,tilt-19],6.11,6.11,7)
   }
 }
 // Small groups spread out between the boarding bridge and the apron.
 for(let j of [-1,0,1]){
    const planted=[]
    const bridge=[37,32,39][j+1]
    for(let n=0;n<72;n++){
       const gangway=n<bridge
       let x,z,turn,free=false
       for(let pass=0;pass<480;pass++){
          z=gangway?queue(-34.879,zInner-.071):queue(zInner+.095,-31.492+.291*Math.abs(j))
          const curve=sin((z+34.9)*3.57+1.63*j)
          let lane=(z<zInner?1:Math.min(-z/32,1))*j*6.53
          const width=gangway?.375:Math.min(.753,.506+.274*(z-zInner))
          const leader=planted[n-1]
          const friends=n%4!==0&&n!==bridge&&pass<8
          x=lane+queue(-width,width)+curve*(gangway?.073:.111)
          if(friends){
             const phase=queue(0,TAU),dist=queue(.139,.258)
             x=leader.x+sin(phase)*dist;z=leader.z+cos(phase)*dist
             if(gangway&&(z>zInner-.054||z< -34.889)||!gangway&&(z<zInner+.083||z> -31.489+.293*Math.abs(j)))continue
          }
          lane=(z<zInner?1:Math.min(-z/32,1))*j*6.53
          if(Math.abs(x-lane)>(gangway?.444:z< -32.786?.58:.766))continue
          if(gangway&&pass<49&&Math.abs(z-(-33.861+j*.377))<.108)continue
          if(planted.some(q=>Math.hypot(q.x-x,q.z-z)<(pass<190?.141:.124)))continue
          turn=gangway?curve*.223:-j*.206+curve*.376
          free=true;break
       }
       if(!free)throw Error('Passenger spacing')
       planted.push({x,z})
       person(x,z,z<zInner?floor+.002:floor+.012,turn)
    }
 }
 B.commit(root)
 root.footholds=shadow.texture()
 return personCount
}
