import {D,PI,polar,rng,cos,sin,lerp,min,max} from './造型.js'

// The two levels of the broken western crossing share the same opening.
// The worn strip at the bottom describes the surviving stone, including
// a real drop either side. No rails or invisible path between the lips.
export function windBridge(W){
 const {box,tint,beam,put,raw,arc}=W,R=rng(8055181)
 W.group('quay','下城 · 靠泊开口与门前平台','slab')
 const az=-37.8*D
 const along=(r,y,x=0)=>polar(r,az,y,x*cos(az),-x*sin(az))
 const slab=(r,y,x,w,h,d)=>box(along(r,y,x),w,h,d,az)
 const pitch=5.318/28
 for(let i=0;i<28;i++){
    const r=41.289+pitch*(i+.5)
    const s=R(),split=i!==5&&(i%4===2||s>.81)
    const width=R(.355,.407)
    const flags=split?[-width/2,R(-.062,.074),width/2]:[-width/2,width/2]
    for(let k=1;k<flags.length;k++){
       tint(s<.3?'silverFlag':s>.87?'goldFlag':'brine')
       slab(r,1.239+R(-.00046,.00043),(flags[k]+flags[k-1])/2,
          flags[k]-flags[k-1]-.0019,.041,pitch-.0027)
    }
    for(let side of [-1,1]){
       if((i===11||i===12||i===6)&&side<0||side>0&&i>=17&&i<=21)continue
       tint(i%3===0?'kelpStone':'saltGrey')
       slab(r,1.237,side*(width*.5+.026),.045,.043,pitch-.003)
       if(i===1||i===9||i===18||i===26){
          tint('harbour')
          slab(r,1.257,side*.183,.099,.01,.037)
          tint('moorRail')
          for(const l of [.163,.213])W.cyl(along(r,1.263,l*side),.009,.011,.007,7)
       }
    }
 }
 tint('dockStone')
 slab(44.023,.065,0,.527,.437,5.61)
 tint('harbour')
 slab(44.038,-.137,0,.363,.087,5.637)
 for(let i=0;i<11;i++){
    const mid=43.93+(i-5)*.511
    tint(i%3===1?'kelpStone':'brine')
    slab(mid,-.258,0,.287,.213,.504)
    if(i===0||i===10||i===5){
       tint('dockStone')
       slab(mid,-.131,0,.781,.524,.542)
       tint('harbour')
       slab(mid,-.39,0,.802,.096,.537)
    }
 }

 W.group('outerWest','西南断桥、石阶与城墙','wall')
 // A shallow asymmetric arch, sprung from the underside of the middle
 // ring. Fit the high end into the actual corbel, above the open quay.
 const a=-30.69*D,r0=41.74,r1=46.956
 const p=(r,y,x=0)=>polar(r,a,y,x*cos(a),-x*sin(a))
 const lay=(r,y,x,w,h,d)=>box(p(r,y,x),w,h,d,a)
 // Independent mortar lines and normal breaks at the arrises. A prism
 // has two cross sections ordered from the lower left, facing out.
 function block(A,B){
    const xyz=[],idx=[]
    function quad(s,t,u,v){
       const k=xyz.length/3
       for(const x of [s,t,u,v])xyz.push(x.x,x.y,x.z)
       idx.push(k,k+1,k+2,k,k+2,k+3)
    }
    quad(A[0],A[3],A[2],A[1]);quad(...B)
    for(let i=0;i<4;i++){
       const j=(i+1)%4
       quad(A[i],A[j],B[j],B[i])
    }
    put(raw(xyz,idx))
 }
 const row=(r,l,h,x,w)=>[p(r,l,x-w),p(r,l,x+w),p(r,h,x+w),p(r,h,x-w)]
 // The terrace slabs and the mossy coping at the outer end have
 // different elevations. Spring the pavement between their walking faces.
 const first=42.269,last=47.071,M=19
 const grade=r=>{
    const t=min(1,max(0,(r-first)/(46.89-first)))
    return 12.571+.057*t+.111*sin(PI*t)
 }
 const curve=t=>{
    const k=.5-.5*cos(t*PI)
    return [lerp(r0,r1,k),lerp(10.603,9.215,k)+1.817*sin(PI*t)]
 }
 const N=21
 for(let i=0;i<N;i++){
    const [u,b]=curve(i/N),[v,c]=curve((i+1)/N)
    tint(i>15?'wall':'stone')
    block(row(u,b,grade(u)-.139,0,.563),row(v,c,grade(v)-.139,0,.563))
    for(const side of [-1,1]){
       const key=i===(N-1)/2,t=i/N,w=R(.059,.088)+(key?.035:0)
       const corner=f=>{
          const [r,h]=curve(f)
          const lean=cos(f*PI),height=sin(f*PI)
          const l=r+.083*lean,H=r-(key?.394:.243)*lean
          const z=h-.083*height,y=h+(key?.394:.243)*height
          const x=side*.571
          return [p(l,z,x-w),p(l,z,x+w),p(H,y,x+w),p(H,y,x-w)]
       }
       tint(key?'pier':i%5===3?'flint':'wall')
       block(corner(t+.00077),corner((i+1)/N-.00069))
       if(key){
          const m=.5*(u+v),y=.5*(b+c)
          tint('brine')
          lay(m,y+.161,side*.677,.092,.432,.278)
          tint('patina')
          beam(p(m,y+.182,side*.716),p(m,y+.182,side*.748),.108,.089,14)
          tint('oldGold')
          beam(p(m,y+.182,side*.746),p(m,y+.182,side*.757),.059,.053,10)
       }
    }
 }
 // Key the bridge into the two walls at different heights.
 for(const [r,y,foot,w,d] of [[41.713,12.294,10.419,1.584,.925],[47.17,12.418,9.05,1.644,1.067]]){
    tint('wall')
    lay(r,(foot+y)/2,0,w,y-foot,d)
    for(let side of [-1,1]){
       tint('stone')
       lay(r,(foot+y)/2,(w*.5-.14)*side,.381,y-foot,.083+d)
    }
    tint('slab')
    lay(r,foot+.063,0,w+.25,.194,d+.211)
    tint('brine')
    lay(r,foot-.071,0,w+.09,.118,d+.059)
 }
 const h=12.571
 // A length of the inner walk survives at the blind end. Its missing
 // corner and dissimilar brackets expose the descending joints.
 for(let i=-6;i<=9;i++){
    const c=a+.0089*i,r=(i===9?41.761:i===-6?41.815:41.916)+R(-.009,.009)
    const depth=R(.956,1.081)
    tint(i%3===2?'slab':'wall')
    box(polar(r,c,h-.343),.378,.44,depth,c)
    tint(i%4===0?'goldFlag':i%4===1?'silverFlag':'limeFlag')
    box(polar(r+.011,c,h-.068+R(-.0004,.00034)),.366,.135,depth+.048,c)
    if(i===-5||i===-4||i===4||i===5||i===8){
       tint('pier')
       box(polar(r-.097,c,h-.804),.372,.501,.916,c)
       tint('stone')
       box(polar(r-.22,c,h-1.201),.346,.324,.786,c)
       tint('flint')
       box(polar(r-.103,c,h-1.024),.405,.061,.917,c)
    }
    if(i>2||i< -2){
       if(i===6||i===7||i===-6)continue
       const k=i===8||i===-5?.287:i===9?.047:.129+R(-.013,.023)
       tint('brine')
       box(polar(r+depth*.5-.079,c,h+k*.5-.021),.361,k+.036,.189,c)
       tint('silverFlag')
       box(polar(r+depth*.5-.078,c,h+k+.002),.365,.051,.21,c)
    }
 }
 // Crown and two bands of edge stones. Leave two broken lengths open
 // so a running traveller can step directly into the air.
 for(let i=0;i<M;i++){
    const u=lerp(first,last,i/M),v=lerp(first,last,(i+1)/M)
    tint('kelpStone')
    block(row(u,grade(u)-.262,grade(u)-.006,0,.681),row(v,grade(v)-.262,grade(v)-.006,0,.681))
    const left=i%3===1?.225:-.125,cut=i%4===1?[-.617,.611]:[-.619,left,.621]
    for(let k=1;k<cut.length;k++){
       const r=R(),x=.5*(cut[k]+cut[k-1]),w=(cut[k]-cut[k-1])*.5-.0016
       const offset=R(-.0008,.0017)
       tint(r<.39?'goldFlag':r<.72?'limeFlag':'silverFlag')
       const crown=s=>row(s,grade(s)-.056,grade(s)+offset,x,w)
       block(crown(u+.0019),crown(v-.0019))
    }
    for(let side of [-1,1]){
       const chipped=side<0?i>=4&&i<=11:i>=12&&i<=15
       const y=chipped?-.003:(i===0||i===17||i===18?.145:R(.054,.094))
       const x=side*(chipped&&i%3===0?.621:.641)
       const edge=r=>row(r,grade(r)-.177,grade(r)+y,x,chipped?.043:.066)
       tint(chipped?'brine':i%4===2?'limeFlag':'slab')
       block(edge(u+.003),edge(v-.002))
    }
 }
}
