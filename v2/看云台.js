import {sin,cos,PI,TAU,v,polar,D,rng,min,max} from './造型.js'

import {hilltop,observatory} from '../v3/水系.js'
const a=118.937*D
const centre=49.19
export const lookout=polar(centre,a,12.687)
export const vane=polar(centre+.034,a-.32/centre,12.687)
// The tiny struts of the mast are thinner than the terrain collision grid.
// Let the boom shorten gradually over an arc, before a strut fills the lens.
export function passMast(target,yaw,tilt,length){
 if(Math.abs(target.y-vane.y)>.404)return length
 const dx=vane.x-target.x,dz=vane.z-target.z
 if(Math.abs(dx)>1.11||Math.abs(dz)>1.11)return length
 const r=Math.hypot(dx,dz),along=(dx*sin(yaw)+dz*cos(yaw))/max(.011,r)
 const s=(v,a,b)=>{const t=min(1,max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
 const far=s(r,.18,.59)
 const width=s(along,-.184+.521*far,.777+.135*far)
 const base=.093+.063*s(tilt,.18,.541)+.028*s(-tilt,.04,.271)
 const arm=max(.084,r-base)
 const gap=length-arm
 const limit=length-(gap>.036?gap:max(0,gap+.036)**2/.144)
 return length+(limit-length)*width
}
export function walkLine(t){
 const w=t*t*(3-2*t)
 return [47.674+1.241*t,(118.312+.625*w)*D]
}
export function belvedere(W){
 const {group,tint,lathe,box,cyl,beam,raw,put,oval,skin}=W
 const R=rng(75433)
 group('saltWind','东岬 · 通往看云台的磨石径','oldPaving')
 // As the path leaves the stair, stagger the broken flagstones. The
 // centre is well trodden. Both sides of the turn have uneven shoulders.
 const rows=[]
 for(let j=0;j<=11;j++){
    const t=j/11
    const [r,b]=walkLine(t)
    const width=.145+.081*(1-t)**4+.027*sin(t*4.53)
    const c=polar(r,b,12.6654+.008*t)
    const f=(d,h)=>c.clone().add(polar(d,b+PI*.5,h))
    rows.push([f(-width-R(-.011,.022),-.001),f(R(-.061,.039),.002),f(width+R(-.009,.033),-.001)])
 }
 const points=[],tris=[]
 for(let j=0;j<=11;j++)for(let k=0;k<3;k++){
    const u=rows[j][k],z=points.length/3
    points.push(u.x,u.y-.006,u.z)
    if(j&&k<2)tris.push(z-3,z,z+1,z-3,z+1,z-2)
 }
 put(raw(points,tris))
 for(let j=0;j<11;j++)for(let k=0;k<2;k++){
    const l=rows[j],r=rows[j+1]
    const P=[l[k],r[k],r[k+1],l[k+1]]
    const q=v()
    for(let t of P)q.addScaledVector(t,.25)
    tint(R()<.361?'limeFlag':R()<.476?'silverFlag':'goldFlag')
    const crown=R(.0002,.0027)
    const verts=[],I=[]
    for(let i=0;i<4;i++){
       const p=P[i].clone().lerp(q,.0121)
       const u=P[(i+3)%4],n=P[(i+1)%4]
       const b=R(.031,.131)
       for(let t of [p.clone().lerp(u,b),p.clone().lerp(n,b*.842)]){
          const z=verts.length/3,w=(z+3)%24
          const top=t.clone().lerp(q,.021)
          verts.push(t.x,t.y-.034,t.z,t.x,t.y,t.z,top.x,top.y+.002,top.z)
          I.push(z,w,z+1,w,w+1,z+1,z+1,w+1,z+2,w+1,w+2,z+2,z+2,w+2,24)
       }
    }
    verts.push(q.x,q.y+crown+.002,q.z)
    put(raw(verts,I))
 }
 const loc=(r,b,h)=>polar(r,b,h).add(lookout)
 const plate=(mat,rad,y,d,s=64)=>{
    tint(mat);cyl(lookout.clone().add(v(0,y-d*.5,0)),rad,rad+.003,d,s)
 }
 plate('oldPaving',.366,-.004,.104)
 plate('goldFlag',.34,0,.013)
 plate('harbour',.237,.001,.014)
 plate('oldGold',.215,.0019,.012)
 plate('sash',.206,.0027,.014)
 const xy=(r,b,h=.0036)=>loc(r,b,h)
 for(let j=0;j<32;j++){
    const t=j*PI/16
    tint('oldGold');beam(xy(.223,t),xy(.233,t),.0021,.002,4)
    if(j%4)continue
    const R=j%8===0?.198:.139
    for(let sign of [-1,1]){
       tint(sign===1?'harbour':'oldGold')
       put(raw([xy(.014,t),xy(R,t),xy(.058,t+.358*sign)].flatMap(q=>q.toArray()),sign===1?[0,1,2]:[0,2,1]))
    }
 }
 plate('pipe',.031,.004,.011,16)
 plate('oldGold',.024,.005,.012,16)
 // The open rail is lower than the horizon from a child's viewpoint.
 const P=(x,y,d=.312)=>polar(centre+d,a+x/centre,lookout.y+y)
 for(let j=-3;j<=3;j++){
    const x=.171*j,end=Math.abs(j)===3
    const p=P(x,0)
    tint('oldPaving')
    lathe(p,[[0,-.105],[.039,-.105],[.039,.002],[.033,.014],[.03,.019],[.029,end?.131:.053],[.034,end?.134:.056],[.036,end?.15:.061],[0,end?.151:.062]],8)
    const top=end?.154:.061
    tint('harbour')
    lathe(p,end?[[.033,.148],[.034,.156],[.008,.176],[0,.183]]:[[.022,.06],[.022,.076],[.01,.079],[.01,.102],[.016,.108],[.016,.125],[0,.132]],10)
    tint('oldGold')
    cyl(P(x,top+.007),end?.036:.023,end?.035:.022,.008,10)
    if(end)oval(P(x,.174),.012,.019,.012,a,1)
    if(j===3)continue
    tint('harbour')
    beam(P(x,-.008),P(x+.171,-.008),.028,.028,5)
    beam(P(x,.113),P(x+.171,.113),.007,.007,7)
    if(j===2||j===-3)beam(P(x,.067),P(x+.171,.067),.004,.004,7)
    else{
       tint('pipe')
       for(let side of [-1,1]){
          let p=P(x+.085,.048)
          for(let k=1;k<=10;k++){
             const b=PI*.5*k/10,q=P(x+.085+side*.088*(1-cos(b)),.048+.064*sin(b))
             beam(p,q,.003,.003,5);p=q
          }
       }
       tint('oldGold')
       oval(P(x+.085,.052),.008,.009,.008,a,1)
    }
 }
 // Capped copper wind gauge. A fixed cardinal cross, three hemispherical
 // cups and a separately balanced weather arrow share the brass spindle.
 const q=(r,b,h)=>polar(r,b,h).add(vane)
 const axial=(m,p,n=16)=>{tint(m);lathe(vane,p,n)}
 axial('oldPaving',[[0,-.084],[.147,-.084],[.147,.009],[.136,.017],[.129,.05],[.11,.055],[.073,.055],[.06,.077],[.067,.084],[.066,.098],[.046,.107],[0,.107]],10)
 axial('pipe',[[.138,.011],[.142,.015],[.142,.023],[.134,.026]],12)
 for(let i=0;i<8;i++){
    const t=i*PI*.25
    const p=q(.093,t,.059)
    tint('oldGold');cyl(p,.009,.011,.012,6)
    tint('harbour');beam(q(.093,t,.055),q(.054,t,.099),.007,.012,5)
 }
 axial('harbour',[[.059,.097],[.06,.112],[.037,.127],[.027,.161],[.014,.166],[.012,.236],[.028,.262],[.028,.268],[.014,.276],[.011,.281],[.006,.489],[0,.492]])
 for(let h of [.118,.162,.241,.268,.321,.355,.456]){
    tint('oldGold')
    const R=h<.13?.051:h<.279?.023:.014
    cyl(q(0,0,h),R,R,.0051,14)
 }
 for(let i=0;i<4;i++){
    const b=i*PI/2
    tint('pipe')
    beam(q(0,0,.261),q(.119,b,.261),.005,.0027,6)
    tint('oldGold')
    const ray=[q(.067,b,.261),q(.091,b,.278),q(.134,b,.261),q(.091,b,.244)]
    put(raw(ray.flatMap(u=>u.toArray()),[0,1,2,0,2,3]))
 }
 group('vaneRotor','东岬 · 三叶风杯','oldGold')
 axial('harbour',[[.012,.324],[.019,.326],[.018,.353],[.013,.354]],12)
 for(let j=0;j<3;j++){
    const b=TAU*j/3
    tint('oldGold');beam(q(0,b,.34),q(.088,b,.34),.0048,.003,7)
    const core=q(.113,b,.34)
    function cup(m,r){
       const loops=[]
       for(let i=0;i<=7;i++){
          const ring=[],t=(.001+i*.999/7)*PI*.5
          const z=core.clone().add(polar(r*cos(t),b+PI*.5,0))
          for(let k=0;k<16;k++){
             const u=k*PI/8
             ring.push(z.clone().add(polar(r*sin(t)*cos(u),b,r*sin(t)*sin(u))))
          }
          loops.push(ring)
       }
       tint(m);put(skin(loops,m==='harbour'))
       return loops.at(-1)
    }
    const A=cup('oldGold',.034),B=cup('harbour',.032)
    tint('pipe');put(skin([A,B]))
 }
 group('vaneArrow','东岬 · 风信羽','oldGold')
 const b=a-PI*.5
 const F=(r,h,l=0)=>q(r,b,.437+h).add(polar(l,b+.5*PI,0))
 tint('harbour')
 beam(F(-.19,0),F(.193,0),.0055,.004,8)
 axial('oldGold',[[.012,.417],[.019,.426],[.019,.441],[.011,.454]],14)
 const fin=(m,x,y,z,w,l=.002)=>{
    tint(m)
    for(let s of [-1,1])put(raw([x,y,z,w].flatMap(([r,t])=>F(r,t,l*s).toArray()),s===1?[0,1,2,2,3,0]:[0,2,1,2,0,3]))
 }
 for(let s of [-1,1]){
    for(let i=0;i<5;i++){
       const l=.091+.019*i,h=s*(.039+.008*i)
       fin(i%2?'patina':'pipe',[-l,0],[-l-.017,0],[-l-.056,h],[-l-.037,h])
       tint('oldGold');beam(F(-l,0),F(-l-.037,h),.0016,.0012,5)
    }
    fin('oldGold',[.084,0],[.226,0],[.139,s*.036],[.152,s*.014])
 }
 tint('oldGold');oval(F(0,.044),.015,.019,.015,0,1)
}

export function turnWindGauge(root){
 const parts=root.children.filter(o=>/^vane(Rotor|Arrow)$/.test(o.userData.source))
 const up=v(0,1,0)
 const [x,z]=hilltop(observatory.u,observatory.z)
 const spindle=v(x,observatory.base+.21,z)
 const rings=root.children.filter(o=>o.userData.source==='vaneOrbit')
 return t=>{
    for(const o of rings){
       o.quaternion.setFromAxisAngle(up,t*.127)
       o.position.copy(spindle).applyQuaternion(o.quaternion).negate().add(spindle)
    }
    const angle=.31*sin(.798*t)+.074*sin(2.17*t+.618*sin(1.56*t))
    // Integrate a varying wind speed. No reversal when a gust subsides.
    const cups=-4.7*t-1.59*sin(1.341*t)-1.02*sin(.52*t)
    for(const o of parts){
       o.quaternion.setFromAxisAngle(up,o.userData.source==='vaneRotor'?cups:angle)
       o.position.copy(vane).applyQuaternion(o.quaternion).negate().add(vane)
    }
 }
}

// Daisies nestled into the two shoulder joints. Seed the drifts separately
// from the orchards, so moving the instrument cannot reshuffle other trees.
export function headland(S){
 const R=rng(74151),key='headland'
 for(let side of [-1,1]){
    for(let i=0;i<73;i++){
       const t=R(0,1)
       const [r,b]=walkLine(t),bias=R(.03,.216)
       const x=side*(bias+.158+.081*(1-t)**4+.027*sin(t*4.53))
       const p=polar(r,b+x/r,12.641+R(-.008,.004))
       if(Math.hypot(p.x-lookout.x,p.z-lookout.z)<.372)continue
       const bright=side===-1?.471-.381*sin(t*7.36):.467+.344*cos(t*9.12)
       const n=R(.649,1.054)*(.751+.43*bright)
       const h=R(.036,.103)*n
       const k=R(0,TAU)
       const stalk=polar(.814,k,.581).normalize()
       for(let j=0;j<5;j++){
          const alpha=k+2.41*j,w=R(.009,.041)
          const y=p.clone().add(polar(w,alpha,0))
          S.blade(key,y,alpha,R(.0013,.0041),R(.018,.07)*n,R(.012,.034),R()<.384?0x799e56:0x9bbc63)
       }
       if(R()<.46){
          S.frond(key,p,stalk,h*.817,k,n+.138,R()>.427?0x618c3b:0x7c9f42)
          const dir=polar(.744,k,.62)
          S.patch(key,'spray',R(0,16)|0,p.clone().addScaledVector(dir,h*.136),polar(h*1.28,k+PI*.5,.023),polar(.496*h,k,.628*h),dir,.39*h,0xaece70,1.17*n,2,2,R()<.5)
       }
       if(R()<.22*bright+.059){
          const tip=p.clone().add(polar(h*.29,k,h*1.21))
          const neck=tip.clone().lerp(p,.399).add(v(.007,.003,-.003))
          S.tendril(key,[p,neck,tip],.0017)
          S.bloom(tip,k,R(.008,.022),R()<.241?0xffc640:0xfffbea,key)
       }
    }
 }
}
