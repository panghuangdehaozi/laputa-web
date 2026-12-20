import * as T from 'three'
import {v,polar,D,PI,TAU,sin,cos,rng,lerp,min,max,hypot} from './造型.js'
import {sightPorts,jewelOffset} from './星廊.js'
import {ferns} from './长阶.js'

// A small weathered meridian in the western prospect. The dimensions of
// the original balcony and the two adjoining wall turrets are unchanged.
export const prospect={x:-30.95,z:1.5,r:6.54}
const {x,z}=prospect,base=32.05
const polarAt=(d,a,h=0)=>polar(d,a,base+h,x,z)

export function westernCourt(W,flag){
 const {put,lathe,tint,cyl,beam,box}=W
 const R=rng(673025)
 // The round pavement ends against a threshold shared with the garden.
 // Trim the sectors at the three garden branches instead of laying two
 // intersecting tile fields on top of one another.
 const stone=(r,a,h=0)=>polarAt(r,a,h)
 tint('grout')
 lathe(v(x,32,z),[[0,.033],[6.206,.033],[6.224,.039],[6.08,.0425],[5.1,.043],[0,.0426]],144)
 const east=(a,r)=>{
    const u=r*sin(a),v=r*cos(a)
    const X=u-4.23
    return min(hypot(X,v)-.973,Math.max(.13-X,Math.abs(v)-.717),
       Math.max(.39-X,Math.abs(v-X*1.566)-1.34,-v),Math.max(Math.abs(X+.093*v)-.578,v))
 }
 // Four broken concentric courses of blue glazed stone and lighter ochre
 // link the smaller radial fields. The visible joints grow little ferns.
 const stops=[.32,.463,.657,.841,1.036,1.183,1.235,1.468,1.76,2.053,2.327,2.447,
    2.614,2.939,3.23,3.428,3.71,3.893,4.224,4.499,4.86,5.14,5.24,5.468,5.763,5.89,6.119]
 for(let j=1;j<stops.length;j++){
    const a=stops[j-1],b=stops[j],r=(a+b)*.5
    const line=[6,11,16,22,25].includes(j)
    const count=Math.max(12,Math.round(TAU*r/(line?.208:j<8?.221:R(.269,.472))))
    const turn=R(-.233,.316)
    const edges=Array.from({length:count},(_,k)=>(k+(line?0:R(-.178,.178))+turn)*TAU/count)
    for(let k=0;k<count;k++){
       const p=edges[k],q=k+1<count?edges[k+1]:edges[0]+TAU
       const th=(p+q)*.5
       const trim=east(th,r)
       if(trim<-.074)continue
       const worn=.58*sin(3.7*r+th*7)+.26*cos(th*13-r*.79)+.16*sin(1.54*r+th*11)
       const missing=worn>.417&&R()<(r>4.5?.24:.057)
       const joint=R(.00083,.0024)/r
       const h=base+.0026-.0014*line+.00077*worn+R(-.0016,.0012)
       const inner=a+.0014,outer=b-.0014
       if(missing||trim<.079&&r>=3.3){
          if(trim<.003)continue
          tint('oldPaving')
          const A=stone(inner,p+joint),B=stone(inner,q-joint),C=stone(outer,p+joint),D=stone(outer,q-joint)
          flag(R()<.5?[A,C,B]:[D,B,C],h-.0029,.319,32.031,1)
          if(R()<.366)ferns.push([stone(r,th,-.008),th+1.53,R(.87,1.54)])
          continue
       }
       tint(line?(R()<.17?'oldPaving':j===11||j===22?'ceramic':'dockSlate'):(R()<.163?'lane':R()<.119?'chalk':'path'))
       const l=stone(inner,p+joint),r0=stone(outer,p+joint)
       const l1=stone(inner,q-joint),r1=stone(outer,q-joint)
       if(!line&&worn>.24&&R()<.234){
          flag([l,r0,l1],h,.24,32.032,1);flag([r0,r1,l1],h-.0024,.21,32.033,1)
       }else flag([l,r0,r1,l1],h,Math.max(.047,.135+worn*.109),32.025,1)
    }
 }
 // A raised edge is kept where the shelter has survived. Between the
 // stone piers, the coping is low enough to see the cloud deck on foot.
 const a0=-163.9*D,a1=-9.7*D,n=41
 for(let j=0;j<n;j++){
    const a=lerp(a0,a1,(j+.5)/n)
    const L=(a1-a0)*6.24/n
    const high=j<4||j>35||j===8||j===11
    const h=high?R(.158,.301):R(.054,.074)
    tint(j%5?'chalk':'oldPaving');box(stone(6.239,a,h*.5-.018),L-.006,h+.037,.282,a)
    tint('paver');box(stone(6.239,a,h+.006),L+.004,.018,.298,a)
    if(high)continue
    const left=a-(a1-a0)/(2*n),right=a+(a1-a0)/(2*n)
    const span=t=>lerp(left,right,t)
    for(let h of [.101,.138]){
       tint(h>.11?'moorRail':'patina')
       beam(stone(6.221,left,h),stone(6.221,right,h),.0056,.0056,8)
    }
    for(let i=0;i<3;i++){
       const th=span(i/3),p=stone(6.221,th,.051)
       if(j%3===0&&!i){
          tint('chalk');lathe(p,[[.028,0],[.026,.032],[.019,.047],[.017,.067],[.029,.081],[.033,.096]],9)
          tint('bronze');cyl(stone(6.221,th,.147),.026,.031,.013,10)
       }else{
          tint('patina');beam(p,stone(6.221,th,.141),.008,.0058,7)
       }
    }
    if(j%6===2){
       const bush=stone(6.135,a,h+.009)
       ferns.push([bush,a+2.858,1.57],[bush,a+1.302,1.024])
    }
 }
 sightPorts(W,polarAt)
 instrument(W,R)
 W.tint()
}

function instrument(W,R){
 const {put,lathe,tint,beam,cyl,box}=W
 const P=polarAt,O=P(0,0)
 const plate=(pts,name)=>{
    const idx=[]
    for(let j=2;j<pts.length;j++)idx.push(0,j-1,j)
    tint(name);put(W.raw(pts.flatMap(p=>p.toArray()),idx))
 }
 const ring=(r,h,w,n,name)=>{
    tint(name)
    const grid=Array.from({length:n+1},(_,i)=>[P(r,TAU*i/n,h),P(r+w,TAU*i/n,h)])
    put(W.skin(grid,false,false))
 }
 tint('harbour');cyl(P(0,0,-.013),.326,.334,.041,56)
 ring(.288,.0087,.0121,64,'oldGold')
 ring(.317,.0081,.0083,64,'inlay')
 // Three solar rings, elongated arrows and a broken set of bronze dates.
 for(let k=0;k<12;k++){
    const a=k*TAU/12,b=a-PI/24,c=a+PI/24
    const N=k%3===0,L=N?1.071:k%2?.527:.869
    const h=.0057
    if(k!==5){
       const A=P(.347,b,h),B=P(L,a,h),C=P(.347,c,h),D=P(.367,a,h+.0018)
       plate([A,B,D],k%3===0?'oldGold':'patina')
       plate([D,B,C],k%3===0?'inlay':'harbour')
    }
    for(let s=0;s<5;s++){
       const th=a+s*TAU/60
       if(R()>.166){
          const w=s?.0045:.0071,l=s?1.213:1.258
          plate([P(1.147,th-w,.0051),P(l,th-w*.43,.0052),
             P(l,th+w*.43,.0052),P(1.147,th+w,.0051)],s?'pipe':'oldGold')
          if(!s){
             tint('inlay');cyl(P(1.211,th,.0043),.0091,.0095,.0033,7)
          }
       }
    }
    if(!N)continue
    tint('patina')
    const h1=P(1.358,a,.0033)
    cyl(h1,.078,.084,.0118,24)
    tint('oldGold');cyl(P(1.358,a,.0091),.052,.061,.0051,16)
    tint('ceramic');cyl(P(1.358,a,.0119),.044,.047,.0054,12)
 }
 // The fulcrum sits outside the paving. Brass pivots the size of a hand,
 // small flutes in the drum, and peened copper plates weather differently.
 tint('chalk')
 lathe(O,[[.251,-.007],[.255,.012],[.246,.023],[.196,.026],[.18,.043],[.166,.049],
    [.154,.066],[.132,.077],[.114,.146],[.134,.162],[.161,.164],[.167,.174],[.154,.181]],32)
 tint('ceramic');lathe(O,[[.181,.032],[.195,.036],[.184,.049],[.164,.051]],32)
 for(let k=0;k<18;k++){
    const a=k*TAU/18
    tint('paver');beam(P(.134,a,.076),P(.116,a,.148),.012,.008,7)
    tint('bronze');cyl(P(.226,a,.0231),.0073,.008,.0038,8)
    tint('oldGold');box(P(.126,a,.158),.016,.013,.027,a)
 }
 tint('patina');lathe(O,[[.166,.169],[.176,.181],[.166,.189],[.096,.19],[0,.19]],40)
 tint('bronze');cyl(P(0,0,.19),.144,.145,.0062,48)
 tint('harbour');cyl(P(0,0,.1918),.127,.133,.0094,40)
 // A field of riveted radial plates, visibly slotted under the meridian.
 ring(.124,.1971,.0081,56,'orrery')
 for(let j=0;j<32;j++){
    const a=j*TAU/32
    tint('orrery');cyl(P(.151,a,.1894),.0042,.0048,.0073,7)
    if(j%2)continue
    const long=j%4===0
    plate([P(.112,a-.039,.1972),P(.119,a,.1973),P(.112,a+.039,.1972),P(long?.061:.094,a,.1974)],long?'inlay':'oldGold')
 }
 tint('patina');cyl(P(0,0,.196),.051,.054,.0086,24)
 tint('orrery');cyl(P(0,0,.201),.023,.027,.009,12)
 const center=P(0,0,.378)
 const Y=v(0,1,0)
 // Meridian, equator, ecliptic and inner clockwork around the same axle.
 const axis=polar(1,2.94,.71).normalize()
 const north=axis.clone().cross(Y).normalize()
 const east=north.clone().cross(axis).normalize()
 const ringPoint=(u,vv,r,a,b=0)=>center.clone().addScaledVector(u,r*cos(a)).addScaledVector(vv,r*sin(a))
    .addScaledVector(u.clone().cross(vv),b)
 function band(u,vv,r,w,t,material,detail){
    const pt=(h,a,b)=>ringPoint(u,vv,h,a,b)
    const N=96
    const profile=[[r-w,-t],[r-.0011,-t],[r,-t+.0011],[r,t-.0011],[r-.0011,t],[r-w,t],[r-w,-t]]
    tint(material)
    const rows=Array.from({length:N+1},(_,j)=>profile.map(([h,z])=>pt(h,TAU*j/N,z)))
    put(W.skin(rows,false,false))
    if(!detail)return
    const badges=r<.164&&w>.007
    for(let k=0;k<48;k++){
       const a=k*TAU/48
       const size=k%6===0?.00191:.00089
       tint(k%6?'inlay':'oldGold')
       beam(pt(r+.00031,a,-t*.869),pt(r+.00031,a,k%6?t*.142:t*.846),size,size,5)
       if(badges&&k%4===2){
          for(let j of [-1,1]){
             const a0=pt(r,a+.067,0),b0=pt(r,a-.067,0),o=pt(r+.0018,a,0),tip=pt(r+.0004,a,j*t*.842)
             plate([a0,tip,o],j===1?'orrery':'patina')
             plate([b0,o,tip],j===1?'inlay':'orrery')
          }
          const p=pt(r+.0004,a,0)
          tint('celeste');put(new T.SphereGeometry(.0047,9,7),p)
       }
       if(k%6)continue
       tint('pipe')
       for(let s of [-1,1])beam(pt(r-.006,a,s*t),pt(r-.006,a,s*(t+.0037)),.0047,.0035,7)
    }
 }
 const meridian=axis.clone().cross(north).normalize()
 band(axis,meridian,.203,.012,.0091,'patina',true)
 W.group('calendar','西庭 · 黄道仪与内环','bronze')
 band(north,east,.178,.009,.0084,'orrery',true)
 band(north,east.clone().applyAxisAngle(north,.457),.153,.011,.0161,'harbour',true)
 band(north,axis,.128,.006,.005,'orrery',false)
 // The bead rides in a brass saddle. Its two cheeks and the matching
 // counterweight stay inside the meridian and outside the ecliptic.
 for(let k=0;k<8;k++){
   const a=jewelOffset+TAU*k/8
   const tip=(r,b=0)=>ringPoint(north,east,r,a,b)
   const large=k===0||k===4
   tint('oldGold')
   beam(tip(.174),tip(.165),large?.016:.006,.009,12)
   beam(tip(.167,-.009),tip(.167,.009),large?.014:.007,large?.014:.006,12)
   tint(k===0?'celeste':k===4?'bronze':'inlay')
   put(new T.SphereGeometry(large?.0115:.0057,14,10),tip(.167,.006))
   put(new T.SphereGeometry(large?.0115:.0057,14,10),tip(.167,-.006))
 }
 W.group('garden','上层庭院、水池与断柱')
 const point=(d)=>center.clone().addScaledVector(axis,d)
 tint('orrery');beam(point(-.231),point(.244),.0054,.0047,10)
 for(let s of [-1,1]){
    tint('harbour');beam(point(s*.187),point(s*.211),.021,.019,10)
    tint('bronze');beam(point(s*.21),point(s*.225),.015,.011,10)
    tint('patina');beam(point(s*.224),point(s*.251),.011,.0009,10)
    tint('bronze');beam(center,center.clone().addScaledVector(north,.182*s),.0037,.0041,8)
 }
 tint('celeste');put(new T.SphereGeometry(.045,32,24),center)
 band(north,east,.047,.007,.005,'inlay',false)
}