import * as T from 'three'
import {v,polar,PI,TAU,D,sin,cos,rng,max,min,lerp} from './造型.js'

// Sight ports on two different azimuths. The absence of a central bay is
// deliberate. On the solstices the cloud line is visible through the ring.
const axis=polar(1,2.94,.71).normalize(),center=v(-30.95,32.428,1.5)
export const origins=[]
// The weighted bead on the equatorial ring is a point of interest at
// eye level. Use its actual bearing for attention and the striking train.
export const sidereal=t=>-.093*t+.0023*sin(12.56637*t)
const north=axis.clone().cross(v(0,1,0)).normalize()
const east=north.clone().cross(axis).normalize()
export const jewelOffset=.718
export function movingStar(t,out){
 const a=jewelOffset-sidereal(t)
 return out.copy(center).addScaledVector(north,.167*cos(a)).addScaledVector(east,.167*sin(a))
}
export function clockwork(root){
 const parts=root.children.filter(o=>o.userData.source==='calendar')
 return t=>{
   const angle=sidereal(t)
   for(let p of parts){
     p.quaternion.setFromAxisAngle(axis,angle)
     p.position.copy(center).applyQuaternion(p.quaternion).negate().add(center)
   }
 }
}
export function sightPorts(W,P){
 const {tint,lathe,cyl,beam,box,put}=W,R=rng(18052)
 origins.length=0
 // Two iris altars, in the sun and the moon courts. The pierced drum below
 // the sill is tucked behind the lower colonnade.
 for(const [wing,r,first,last,n,height] of [[0,4.35,-62.4,-34.73,2,1.465],[1,4.83,-112.34,-157.85,3,1.184]]){
   const rx=(last-first)*D/n
   const pat=wing?'patina':'bronze',body=wing?'chalk':'ivory'
   const Y=v(0,1,0)
   const span=r*Math.sin(Math.abs(rx)/2)*2
   const cap=height+.21
   for(let j=0;j<=n;j++){
     const a=first*D+rx*j,O=P(r,a)
     const damaged=wing===1&&j>=2||!wing&&j===n
     const h=j===n&&wing?.263:damaged&&j===n?.966:height
     const p=(s,y)=>(s?O.clone().add(polar(s,a,y)):O.clone().addScaledVector(Y,y))
     tint('slab')
     box(p(0,.037),.526,.091,.575,a)
     tint('chalk')
     box(p(0,.099),.464,.074,.522,a)
     lathe(O,[[.235,.129],[.21,.158],[.209,.181],[.141,.214],[.126,.227],[.16,.242],[.165,.269],[.137,.291]],20)
     tint(pat);cyl(p(0,.217),.162,.149,.013,18)
     if(h<.3){
       tint(body);cyl(p(.041,.317),.124,.143,.129,8)
       origins.push({O,a,h:.352,d:.152,j,site:wing})
       continue
     }
     tint(body)
     lathe(O,[[.128,.267],[.108,.369],[.092,h-.134],[.101,h-.088],[.123,h-.072],[.128,h-.038],[.116,h-.02],[.119,h],[0,h]],16)
     for(let i=0;i<12;i++){
       const th=TAU*i/12
       const q=(d,y)=>p(0,y).add(polar(d,th,0))
       tint(i%4?'chalk':pat)
       beam(q(.109,.332),q(.09,h-.124),i%4?.011:.007,.0071,6)
     }
     tint('paver')
     lathe(O,[[.147,.278],[.168,.285],[.156,.312],[.133,.319],[.126,.376],[.106,.388]],14)
     tint(pat)
     cyl(p(0,h-.102),.124,.117,.027,16)
     if(damaged&&j===n){
       for(let k=0;k<5;k++){
         const th=k*TAU/5
         tint(k%2?'paver':'stone')
         box(p(0,h-.012+R(0,.045)).add(polar(.068,th,0)),.087,.098,.081,th)
       }
       origins.push({O,a,h:h+.038,d:.112,j,site:wing})
       continue
     }
     tint('slab')
     lathe(O,[[.114,h-.026],[.157,h+.007],[.168,h+.079],[.19,h+.091],[.191,h+.106],[0,h+.106]],16)
     tint(body);box(p(0,h+.123),.391,.078,.405,a)
     tint(pat);box(p(0,h+.165),.402,.017,.411,a)
     tint('chalk');box(p(0,h+.198),.351,.079,.373,a)
     tint(body);box(p(0,h+.333),.251,.218,.316,a)
     tint('paver');box(p(0,h+.441),.353,.048,.379,a)
     tint(pat)
     lathe(p(0,h+.46),[[.149,-.013],[.142,.042],[.126,.053],[.11,.079],[.106,.094],[0,.094]],18)
     if(j===0){
       // A pair of open, bronze sighting vanes. Counterweight below the
       // central needle and two pivots engage both sides of the mount.
       const c=p(0,h+.698)
       const rim=(R,t,z=0)=>c.clone().add(polar(R*sin(t),a+PI/2,R*cos(t))).add(polar(z,a,0))
       tint(pat);put(new T.TorusGeometry(.135,.014,6,32),c,a)
       tint('oldGold');put(new T.TorusGeometry(.086,.006,5,28),c,a)
       for(let i=0;i<4;i++){
         const t=i*.5*PI
         tint('oldGold');beam(rim(.123,t),rim(i===0?.252:.169,t),.019,.0027,8)
         if(wing&&i!==1||i===0||i===2){
           tint('patina');beam(rim(.025,t),rim(.132,t),.007,.009,7)
         }
       }
       tint('oldGold');beam(rim(0,0,-.023),rim(0,0,.023),.036,.036,12)
       tint('celeste');put(new T.SphereGeometry(.027,10,8),rim(0,0,-.016))
     }else{
       tint('patina')
       lathe(p(0,h+.546),[[.118,0],[.063,.027],[.047,.086],[0,.141]],14)
     }
     const A=a+PI
     const o=p(-.181,h+.31)
     const tile=(d,t,f)=>o.clone().add(polar(d*sin(t),A+PI/2,d*cos(t))).add(polar(f,A,0))
     tint(pat);beam(tile(0,0,-.046),tile(0,0,.01),.073,.076,16)
     tint('harbour');beam(tile(0,0,.008),tile(0,0,.022),.059,.062,16)
     for(let i=0;i<6;i++){
       const t=TAU*i/6
       tint(i%2?'oldGold':'inlay')
       put(W.raw([tile(.058,t,.023),tile(.022,t-.64,.023),tile(.022,t+.64,.023),tile(.004,t,.037)].flatMap(p=>p.toArray()),[0,1,3,0,3,2,1,2,3]))
     }
     origins.push({O,a,h:h+.478,d:.201,j,site:wing})
   }
   for(let j=0;j<n;j++){
     const stub=j===n-1
     const left=first*D+rx*j
     const mid=left+rx*.5
     const O=P(r*cos(rx*.5),mid)
     const U=polar(Math.sign(rx),mid+PI/2,0)
     const N=polar(1,mid,0)
     const pt=(u,y,t=0)=>O.clone().addScaledVector(Y,y).addScaledVector(U,u).addScaledVector(N,t)
     const pie=(f,y,z)=>pt(-.5*span*cos(f),cap+y+.242*sin(f),z)
     // The outer end of each portico has lost its last span. One side
     // carries a short, surviving spring stone, the longer side two.
     const count=stub?(wing?2:4):14
     for(let k=0;k<count;k++){
       const a=PI*k/14+.0039,b=PI*(k+1)/14-.0038
       const bulge=R(-.017,.013)
       const rows=Array.from({length:4},(_,j)=>{
          const t=lerp(a,b,j/3)
          const u=-.5*span*cos(t),y=cap+.247*sin(t)
          return [pt(u,y-.013,-.113),pt(u,y-.013,.114),pt(u,cap+.34+bulge,.114),
                  pt(u,cap+.347+bulge,-.116)]
       })
       tint(k%4===0?'paver':body)
       for(let m=0;m<4;m++)put(W.skin(rows.map(p=>[p[m],p[(m+1)%4]]),false,false))
       for(let q of [0,3])put(W.raw(rows[q].flatMap(p=>p.toArray()),[0,1,2,0,2,3]))
       tint(pat)
       beam(pie(a,0,-.118),pie(b,0,-.118),.02,.019,7)
     }
     if(stub)continue
     tint('slab');box(pt(0,cap+.35),span-.002,.073,.303,mid)
     tint('patina');box(pt(0,cap+.395),span-.003,.019,.321,mid)
     for(let k=0;k<6;k++){
       tint(R()<.81?'chalk':'stone')
       box(pt(span*((k+.5)/6-.5),cap+.431+R(-.008,.004)),span/6-.004,.068,.37,mid)
     }
     // Old astrolabe ties carry several hanging dividers and little glass
     // droplets. Leave the underside of the arch open to the sky.
     const pend=(s,l)=>{
       const a=pt(s,cap+.255,-.011),b=pt(s,cap+.194-l,-.01)
       tint(pat);beam(a,b,.004,.004,5)
       const q=b.clone().addScaledVector(Y,-.052)
       tint('oldGold')
       put(new T.TorusGeometry(.059,.008,5,24),q,mid)
       beam(q.clone().addScaledVector(Y,-.057),q.clone().addScaledVector(Y,-.187),.023,.0014,8)
       beam(q.clone().addScaledVector(Y,.057),q.clone().addScaledVector(Y,.021),.011,.005,7)
       tint('celeste');put(new T.SphereGeometry(.027,10,8),q)
     }
     if(j===0)pend(0,.114)
     else for(let i=-1;i<=1;i++)pend(.209*i,i===0?.234:.15)
   }
 }
}

export function runners(S){
 const R=rng(78904),owner='chosenBeds'
 for(let {O,a,h,d,j,site} of origins){
   const base=v(O.x,O.y+h,O.z)
   const lush=site&&j===1||!site&&j===0||h<1.5
   const n=lush?15:6
   for(let k=0;k<n;k++){
     const branch=k/n*2-.81
     const off=branch*d*1.36
     const az=a+PI
     const at=(u,t,r)=>base.clone().add(polar(u,a+PI/2,t)).add(polar(r,az,0))
     const len=R(.205,lush?1.279:.606)*min(1,h*.901)
     const hue=[0x6b9937,0x397d43,0x91b945,0x4e812d,0x89a454][k%5]
     const r=d+R(.012,.049)
     const x=off
     const reach=R(-.226,.226),sag=R(.023,.065)
     const nodes=[at(off*.479,-.092,.039),at(x*.91,.007,r*.691)]
     const count=Math.ceil(9+len*11)
     for(let i=0;i<=count;i++){
       const t=i/count
       const u=x+reach*t*t+.026*sin(8*t+a)
       const q=at(u,-len*t,r+sag*sin(PI*t))
       nodes.push(q)
       const size=R(.017,.047)*(1-.562*t)
       S.ivy(owner,q,az,(i%2?-1:1)*R(.492,1.591),size,size*1.447,hue,R(.716,1.165))
       if(i===0||i===2||R()<.127)S.frond(owner,q,polar(.91,az,.09),size*R(1.464,3.719),az+R(-2.211,2.34),R(.927,1.247),hue)
       if(lush&&R()<.096)S.bloom(q,az,R(.014,.024),R()<.56?0xe3d1ff:0xfff5bb,owner)
     }
     S.tendril(owner,nodes,R(.0036,.0061))
   }
 }
}