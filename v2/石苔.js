import {alleyCracks} from './街雨.js'
import {ferns} from './长阶.js'
import * as T from 'three'
import {cracks} from './庭院.js'
import {v,rng,PI,TAU,sin,cos,polar} from './造型.js'
import {colored} from './彩绘.js'

// At foot height the little green shapes on the mortar have silhouettes.
// A strip starts below both chipped edges, sinks at each end, then splits
// into a few independently curving blades and the occasional saxifrage.
export function cushions(root){
 const B=colored('inTheJoints','庭径 · 石缝青苔与虎耳草')
 const U=v(0,1,0),R=rng(145794)
 const wild=rng(783329)
 // Three little heart-shaped leaflets share a thin petiole. Their fold
 // changes from deep green underneath to a pale edge above the mortar.
 function clover(centre,angle,L){
    const root=centre.clone()
    root.y-=.0044
    const fan=root.clone().add(polar(L*.413,angle,L*.929))
    const across=polar(.00048,angle+PI/2,0)
    B.face('corolla',[root.clone().sub(across),root.clone().add(across),fan],[.064,.171,.043],null,U)
    const colour=new T.Color().setHSL(wild(.184,.267),wild(.499,.742),wild(.177,.278))
    for(let k=0;k<3;k++){
       const a=angle+k*TAU/3+wild(-.16,.16),slip=wild(.55,.947),w=wild(.521,.967)*L
       const n=polar(.56,a,.871)
       const V=(r,s,h,shade)=>{
          const p=fan.clone().add(polar(r*w,a,h*w)).add(polar(s*w,a+PI/2,0))
          return B.vert('corolla',p,n,mix(colour,shade),[0,-1.21])
       }
       const row=[V(0,0,0,.56),V(.472,-.445,.238*slip,.796),V(.967,-.326,.377*slip,1.23),
        V(.881,0,.217*slip,1.17),V(.949,.289,.358*slip,1.37),V(.493,.427,.252*slip,1.132)]
       const heart=V(.56,0,.161*slip,1.71)
       for(let j=0;j<6;j++)B.tri('corolla',row[j],row[(j+1)%6],heart)
    }
 }
 const mix=(c,k)=>c.clone().multiplyScalar(k).toArray()
 for(const [a,b,age] of [...cracks,...alleyCracks]){
    const beam=b.clone().sub(a),across=v(beam.z,0,-beam.x).normalize()
    const q=R(.076,.428),end=R(.499,.967),x=age===2
    const dense=x&&R()<.476
    const r=R(.0023,dense?.014:.0079),high=R(.0013,.0043)+r*.17
    const hue=R()
    const color=new T.Color().setHSL(.181+hue*.093,.424+hue*.25,.064+.099*R())
    let prior
    for(let i=0;i<6;i++){
       const t=i/5,s=sin(PI*t)**.631
       const c=a.clone().lerp(b,q+(end-q)*t)
       const ids=[]
       for(const j of [-1,0,1]){
          const pt=c.clone().addScaledVector(across,r*(s+.06)*j*R(.59,1.27))
          pt.y+=s*(high*(1.-1.39*Math.abs(j)))*R(.59,1.47)-.0026*(1-s)
          const normal=U.clone().addScaledVector(across,j*.77)
          ids.push(B.vert('corolla',pt,normal,mix(color,j===0?R(.922,1.55):.461),[j,t]))
       }
       if(prior)for(let j=0;j<2;j++){
          B.tri('corolla',prior[j],ids[j],ids[j+1])
          B.tri('corolla',prior[j],ids[j+1],prior[j+1])
       }
       prior=ids
    }
    if(wild()<(dense?.53:x?.235:.041)){
       const n=Math.floor(wild(2,6)),start=wild(.129,.647)
       for(let i=0;i<n;i++){
          const origin=a.clone().lerp(b,start+wild(-.051,.118))
          clover(origin,2.397*i+origin.x*.658,wild(.011,.023))
       }
    }
    const leafy=R()<(dense?.718:x?.478:.119)
    if(!leafy)continue
    const pivot=a.clone().lerp(b,R(q,end)),leaves=Math.floor(R(3,dense?11:7))
    const angle=R(0,TAU)
    pivot.y-=.0009
    for(let j=0;j<leaves;j++){
       const A=angle+j*2.394,R0=R(.0028,dense?.017:.0093),hop=R(.003,dense?.027:.0122)
       const side=polar(R(.0012,.0031),A+PI/2,0)
       const elbow=polar(R0*.448,A,hop*.72).add(pivot)
       const tip=polar(R0,A,hop).add(pivot)
       const shade=new T.Color().setHSL(.175+R()*.099,.626,.134+.14*R())
       const l=elbow.clone().sub(side),h=elbow.clone().add(side)
       const p=elbow.clone();p.y+=.00089
       const tint=[mix(shade,.36),mix(shade,.738),mix(shade,1.34),mix(shade,1.039),mix(shade,1.721)]
       const verts=[pivot,l,p,h,tip].map((u,k)=>B.vert('corolla',u,U,tint[k],[0,-1.4]))
       for(const [l,m,h] of [[0,1,2],[0,2,3],[1,4,2],[2,4,3]])B.tri('corolla',verts[l],verts[m],verts[h])
    }
    if(!dense||R()>.24)continue
    const heart=pivot.clone().add(polar(.004,angle,R(.017,.027)))
    const stem=across.clone().multiplyScalar(.00045)
    B.face('corolla',[pivot.clone().sub(stem),pivot.clone().add(stem),heart],[.184,.318,.074])
    const c=R()<.33?[.951,.668,.091]:[.966,.898,.719]
    for(let j=0;j<5;j++){
       const A=j*TAU/5+angle
       const petal=k=>heart.clone().add(polar(k===0?.0046:.0031,A+k*.49,.0014+.00062*cos(A)))
       B.face('corolla',[heart,petal(-1),petal(0),petal(1)],[[.975,.571,.13],c,c,c],null,U)
    }
 }
 const quayside=rng(937353)
 for(let [p,a,s] of ferns){
    const onQuay=p.y<2
    const R=onQuay?quayside:wild
    const sun=R(.74,1.23)*(onQuay?.72:1.)
    const L=onQuay?R(1.62,3.79):1
    const leaf=(u,y,z)=>p.clone().add(polar(z*s*L,a,y*L)).add(polar(L*u,a+PI/2,0))
    for(let j=0;j<7;j++){
       const f=R(.003,.03),h=R(.003,.017),x=R(-.011,.021)
       const base=R(-.016,.018)
       const A=leaf(-.001,-.001,base)
       const D=leaf(x,h*.83,base-f)
       const C=leaf(x*.49-.0025,h,base-f*.481),E=leaf(x*.46+.0028,h*.97,base-f*.51)
       const M=C.clone().lerp(E,.5);M.y+=.00136
       const diag=new T.Color(R()<.46?0x8eaa36:0x578b46)
       const ids=[A,C,M,E,D].map((o,k)=>B.vert('corolla',o,U,mix(diag,sun*[.347,.846,1.26,.711,1.62][k]),[0,-1.7]))
       for(let [l,m,h] of [[0,1,2],[2,3,0],[2,1,4],[2,4,3]])B.tri('corolla',ids[l],ids[m],ids[h])
    }
 }
 B.commit(root)
 ferns.length=0
 alleyCracks.length=0
 cracks.length=0
}
