// Small figures are a removable ruler, independent of the building.
// Units for the pattern are centimetres. Soles and cap always land on
// y=0 and y=170 so a distant person and a nearby one stay comparable.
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
export function harbourCrew(root){
 const {floor,zInner}=berth
 const B=colored('figures','泊岸人群 · 尺度参照'),id='people'
 const queue=rng(16227),rnd=rng(207),pose=rng(75148),form=rng(782951)
 const pick=a=>a[form(0,a.length)|0]
 let personCount=0
 function person(x,z,f,steer){
   const phase=rnd(-1,1)
   const yaw=steer+(pose()>.192?pose(-.584,.508):pose(-1.941,1.806))
   const stride=phase*25
   const turn=form(-.514,.64)
   const delta=form(-3.1,3.1),tilt=form(1.3,6.1)
   const jacket=pick(coats),sock=pick(trousers),bag=pick(leather)
   personCount++
   const cap=Math.floor(4*form())
   const skin=pick([0xe3b188,0xb8835b,0xd59b64,0xcb896d])
   const hair=pick([0x532f21,0x78604e,0x644337,0xba8660,0x453427])
   const boots=pick(leather)
   const shade=cap===0?hair:cap===1?0xae8655:cap===2?sock:jacket
   const cuff=cap===1?0xe1c89b:cap===3?0x8c392c:0x534a38
   const belt=pick(leather)
   const at=(u,y,w)=>v(x+(u*cos(yaw)+w*sin(yaw))*.001,f+y*.001,z+(w*cos(yaw)-u*sin(yaw))*.001)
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
   const w=form(.92,1.09)
   for(let k of [-1,1]){
     const heel=stride*k,tx=k*form(9.5,12.2),toe=form(1,4)*k
     const knee=heel*.48+4.166
     shell(7,boots,[[tx,0,heel+4,6.7,13.6],[tx,5,heel+5,6.94,14.27],[tx,9,heel+1,5.64,9],[tx,18,heel,5.2,6.6]],toe*.071)
     shell(7,sock,[[tx,11,heel,7.34,8.1],[tx,15,heel,8.64,8.94],[k*10,44,knee,7.22,7.8],[k*10,49,knee,8.571,9.307],[k*9.64,73,1,10.8*w,11.4],[k*9.1,86,0,10.11*w,9.6]])
     const dx=(k*23.1+delta)*w,ex=(k*26.7+.71*delta)*w
     const direction=-k*stride
     const elbow=tilt-.74+direction*.47
     const gesture=pose()
     const carry=gesture<.162
     const reach=carry?tilt+21:tilt+direction*.82+6
     const wrist=carry?100+pose(-2,6):81+Math.abs(direction)*.293
     const wx=ex+(carry?-k*6.27:k*.43)
     shell(6,jacket,[[wx,wrist,reach,5.6,5.8],[ex,103,elbow,7,7.73],[dx,123,tilt,8.2,9],[dx*.9,130,tilt,6.,6.]])
     shell(6,cuff,[[wx,wrist-.42,reach,6,6.01],[wx,wrist+3.1,reach,6.22,6.27]])
     shell(6,skin,[[wx,wrist-10.62,reach+1.47,2.43,3.21],[wx,wrist-7.8,reach+1.24,4.,5.63],[wx,wrist+1,reach,3.8,4.]])
   }
   const hem=form(71.8,81.3),side=delta*.82
   shell(9,jacket,[[0,hem,0,21.58*w,15.7],[0,hem+2,0,22*w,16.2],[.4,92,1,18.3*w,12.6],[side,113,tilt*.68,21*w,16.35],[side,127,tilt,23.7*w,15.6],[delta,134,tilt,14.7,10.1]])
   shell(9,belt,[[.1,89,1,19.81*w,14.27],[.1,94,1,19.64*w,14.21]])
   shell(8,cuff,[[delta,128,tilt,13.9,10.81],[delta,135.6,tilt,10.28,10],[delta,139,tilt,8.51,9.4]])
   shell(7,skin,[[delta,135,tilt,6.46,6.39],[delta,143,tilt+2,6.47,6.22]])
   shell(8,skin,[[delta,139,tilt+4,5.27,6.97],[delta,146,tilt+3,9.14,10.91],[delta,156,tilt+2.6,10.89,11.31],[delta,162,tilt+2.6,9.39,9.04]],turn)
   shell(8,hair,[[delta,145,tilt-3.62,8.38,5.51],[delta,156,tilt-.32,11.29,9.71],[delta,162,tilt+.5,10.81,8.09]],turn)
   const brim=cap===1?form(15.9,19.7):cap?form(11.,14.4):10.71
   shell(10,shade,[[delta,155.83,tilt+3,brim,brim*1.09],[delta,157.54,tilt+3,brim+.11,brim*1.08],[delta,158,tilt+1.47,11.66,11.44],[delta,165,tilt+1.31,11.3,10.95],[delta,170,tilt+.71,7.87,7.35]],turn)
   const size=form()<.307?1:.53
   const x0=delta*.71-5
   shell(6,bag,[[x0,90,-14,13.27*size,6.1*size],[x0,94,-15,16*size,7.37*size],[x0,91+34*size,tilt-19,15.6*size,7.6*size],[x0,94+34*size,tilt-15,14*size,6.11*size]])
   shell(5,belt,[[-12.,87,10.91,2.147,2.77],[delta,108,16.71+tilt*.47,2.782,3.13],[delta+14.,129,tilt+9.22,2.74,2.91],[delta+15,132,tilt+3.77,2.37,2.79]])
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
 return personCount
}
