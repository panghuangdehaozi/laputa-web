import {ferns} from './长阶.js'
import * as T from 'three'
import {sin,cos,lerp,v,polar,TAU,PI,rng} from './造型.js'

// The northern bays now lead onto the covered walk. End the balustrade
// against the two jambs instead of fencing off those seven entrances.
export function wharf(W){
 const {group,tint,box,arc,cyl,beam,lathe,put,raw}=W
 const R=rng(85236)
 group('balustrade','雾港 · 井口扶栏和碎石铺地','harbour')
 const fern=rng(82351)
 const rim=29.026,segments=360
 for(let j=0;j<30;j++){
    if(j>=12&&j<=18)continue
    const ang=(j-.5)*TAU/30,end=ang+TAU/30
    tint('dockSlate')
    arc(rim,.192,ang+.00016,end-.00016,1.235,1.272,12)
    tint('harbour')
    arc(rim,.026,ang,end,1.311,1.324,12)
    arc(rim,.021,ang,end,1.377,1.39,12)
    tint('oldGold')
    arc(rim,.025,ang,end,1.39,1.398,12)
    for(let n=0;n<12;n++){
       const a=ang+n*TAU/segments,q=h=>polar(rim,a,h)
       const lamp=n%6===0
       tint('harbour')
       box(q(1.335),lamp?.042:.022,.164,lamp?.045:.027,a)
       tint('ropeIron')
       box(q(1.286),lamp?.061:.034,.035,lamp?.071:.041,a)
       if(!lamp)continue
       tint('oldGold')
       cyl(q(1.418),.024,.043,.017,8)
       if(j%3!==1&&n===0)continue
       tint('honeyGlass')
       cyl(q(1.454),.026,.024,.064,8)
       tint('harbour')
       cyl(q(1.494),.024,.036,.023,8)
       tint('moorRail')
       cyl(q(1.51),.004,.011,.018,7)
    }
 }
 // The transverse walk is repaved around the older trapezoidal lines
 // of the three gangways. Chamfered tops catch the light from the quay.
 function flag(a,b,A,B,z,Z,i,side){
    const c=.5*(a+b),C=.5*(A+B)
    const chipped=R()<.131,t=R(1.256,1.261)
    const tip=chipped?R(.012,.041):R(.004,.009)
    const joints=[[a+.003,z+.004],[A+.004,Z-.003],[B-.004,Z-.004],[b-.003,z+.003]]
    const ring=[]
    for(let j=0;j<4;j++){
       const [x,y]=joints[j]
       for(let n of [3,1]){
          const [u,v]=joints[(j+n)%4]
          const l=(i%4===j?tip:R(.003,.011))/Math.hypot(u-x,v-y)
          ring.push([lerp(x,u,l),lerp(y,v,l)])
       }
    }
    const low=ring.map(([x,y])=>v(x,1.243,y)),hi=ring.map(([x,y])=>v(x,t-.005,y))
    const top=ring.map(([x,y])=>v(lerp(x,(c+C)/2,.024),t,lerp(y,(z+Z)/2,.04)))
    const index=[],verts=[]
    const face=(...ps)=>{
       let n=verts.length/3
       for(let p of ps)verts.push(p.x,p.y,p.z)
       for(let j=2;j<ps.length;j++)index.push(n,n+j-1,n+j)
    }
    for(let n=0;n<8;n++){
       const k=(n+1)%8
       face(low[n],low[k],hi[k],hi[n])
       face(hi[n],hi[k],top[k],top[n])
    }
    face(...top)
    if(fern()<(side?.128:.054)){
       // Keep the mature frond clear even at its full spread. The three
       // straight boarding lanes intersect the annular promenade here.
       const p=hi[0].clone().setY(t-.004),ang=fern(-.317,.347)
       const nearLane=[-1,0,1].some(j=>Math.abs(p.x-j*6.53*Math.min(-p.z/32,1))<.639)
       const onRing=Math.abs(Math.hypot(p.x,p.z)-32.337)<.442
       const onLip=Math.abs(p.x)<17.51&&p.z< -32.948
       if(!onRing&&!nearLane&&!onLip)ferns.push([p,ang,-1])
    }
    tint(side||R()<.297?'dockSlate':'dockStone')
    put(raw(verts,index))
 }
 const slab=(z,Z,L,H,trim)=>{
    const len=H(z)-L(z)
    const num=Math.round(len/R(.299,.432)),width=1/num
    let start=0
    for(let i=0;i<num;i++){
       const end=i===num-1?1:(i+R(.77,1.23))*width
       const x=(v,u)=>lerp(L(v),H(v),u)
       flag(x(z,start),x(z,end),x(Z,start),x(Z,end),z,Z,i,trim)
       start=end
    }
 }
 const limit=(j,s)=>z=>j*6.53*Math.min(1,-z/32)+s*(.879+.241*(z+33.15)/3.34)
 let z=-32.369
 for(let k=0;k<9;k++){
    const Z=z+(k===0?.131:k===5?.099:R(.168,.271))
    for(let i=0;i<4;i++)slab(z,Z,i===0?()=>-17.24:limit(i-2,1),i===3?()=>17.24:limit(i-1,-1),k===0||k===5)
    z=Z
 }
 z=-44.426
 const width=z=>Math.min(17.17,Math.sqrt(47.076**2-z*z))
 for(let j=0;j<9;j++){
    const Z=z-R(.198,.268)
    slab(Z,z,z=>-width(z),width,j===0||j===6)
    z=Z
 }
 // Drainage channels with an offset pair of casting strips. Three sizes
 // of lid and an occasional elongated one at a seam break the rhythm.
 for(let dir of [-1,1]){
    const dz=dir<0?-43.65:-33.15
    const arr=dir<0?[[-14.33,14.33]]:[[-17.093,-7.748],[-5.328,-1.289],[1.289,5.328],[7.748,17.093]]
    for(let [a,b] of arr){
       const z=dz+1.286*dir
       let x=a+R(.23,1.23)
       while(x<b-.263){
          const len=Math.min(b-x,R(.282,.442)),m=x+len/2
          tint('ropeIron')
          box(v(m,1.259,z),len-.007,.011,.122)
          tint('harbour')
          const axis=new T.Quaternion().setFromAxisAngle(v(0,1,0),.451*dir)
          const n=Math.floor(len/.027)
          for(let i=0;i<n;i++){
             box(v(x+.043+i*(len-.086)/(n-1),1.2649,z),.012,.008,.112,axis)
          }
          tint('moorRail')
          for(let side of [-1,1]){
             box(v(m,1.266,z+side*.067),len-.006,.009,.014)
             cyl(v(x+.034,1.271,z+side*.048),.007,.008,.004,6)
          }
          for(let side of [-1,1])box(v(m+side*(len-.031)/2,1.266,z),.026,.009,.121)
          x+=len+R(2.31,4.163)
       }
    }
 }
 // Cast rings, keys, and a slack chain still lying against one drum.
 const ring=new T.TorusGeometry(.0106,.00271,6,12)
 for(const [x,z,dir,s,n] of [[-2.23,-32.838,1,1,24],[5.47,-32.838,1,-1,16],[-10.64,-32.838,1,-1,28],
      [8.29,-32.838,1,1,19],[-5.47,-43.962,-1,1,19],[2.23,-43.962,-1,-1,22],[13,-43.962,-1,-1,15]]){
    const p=t=>v(x+s*(.08+t*.019),1.278+.013*Math.max(0,1-t/3)**2,z+dir*(.116+.044*sin(t*.244)))
    for(let i=0;i<n;i++){
       const q=p(i)
       if(i%2)q.y-=.00845
       const t=p(i+.1).sub(q).normalize()
       const a=new T.Quaternion().setFromUnitVectors(v(1,0,0),t)
       const turn=new T.Quaternion().setFromAxisAngle(t,PI*.5*(i%2)+R(-.251,.274))
       tint(i%8===0?'moorRail':'ropeIron')
       put(ring,q,turn.multiply(a),[1.459,.935,1])
    }
    const hook=p(n-.09)
    hook.y=1.268
    tint('oldGold')
    cyl(hook,.041,.05,.01,12)
    tint('harbour')
    beam(hook,hook.clone().add(v(0,.028,0)),.022,.026,6)
 }
}
