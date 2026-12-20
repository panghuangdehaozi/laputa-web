import {v,polar,PI,TAU,sin,cos,rng,lerp,max,min} from './造型.js'

// Water bridges are part of the walkable exterior. All tread faces, parapets,
// cheek walls, cross-vaults and rails belong to the exported scene as well.
export function crossing(W,B){
 const {ci,j,w,d,az,H,half,width,crest,bulge,floor,N,L,going,across,landings}=B
 const {beam,box,put,raw,tint,lathe,cyl}=W
 const R=rng(89661+ci*273+j*6127)
 const base=j===1?23.49:12.48
 const Pt=(x,y,z=0)=>across(x,d+z,y)
 const tile=()=>R()<.317?'lane':R()<.878?'paver':'oldPaving'
 const block=(name,x,y,z,X,Y,Z)=>{
    tint(name);box(Pt(x,y,z),X,Y,Z,az)
 }
 // The curved bed is filled continuously under the joints. Separate flags
 // carry a cut bevel that catches light across each edge of the span.
 function joint(name,top,depth,edge=.0014){
    const verts=[],idx=[]
    const face=q=>{
       let k=verts.length/3
       for(let p of q)verts.push(p.x,p.y,p.z)
       for(let j=2;j<q.length;j++)idx.push(k,k+j-1,k+j)
    }
    const down=(p,h)=>p.clone().add(v(0,-h,0))
    let normal=v().subVectors(top[1],top[0]).cross(v().subVectors(top[2],top[0]))
    if(normal.y<0)top.reverse()
    const bottom=top.map(p=>down(p,depth))
    const n=top.length
    if(!edge)face(top)
    else{
       const bevel=top.map((p,i)=>{
          const to=q=>q.clone().sub(p).setY(0).normalize()
          return p.clone().addScaledVector(to(top[(i+1)%n]),edge).addScaledVector(to(top[(i+n-1)%n]),edge)
       })
       face(bevel)
       top=top.map(p=>down(p,edge*.769))
       for(let i=0;i<n;i++){
          const l=(i+1)%n
          face([top[i],top[l],bevel[l],bevel[i]])
       }
    }
    for(let i=0;i<n;i++){
       const l=(i+1)%n
       face([top[i],bottom[i],bottom[l],top[l]])
    }
    face(bottom.reverse())
    tint(name);put(raw(verts,idx))
 }
 function band(name,f,t0,t1,a,b,k,depth,edge){
    joint(name,[f(t0,a,k),f(t0,b,k),f(t1,b,k),f(t1,a,k)],depth,edge)
 }
 function baluster(p,size,finial=false){
    const point=h=>p.clone().add(v(0,size*h,0))
    const sh=(name,h0,h1,r0,r1=r0)=>{
       tint(name);beam(point(h0),point(h1),r0*size,r1*size,8)
    }
    sh('moor',-.016,.013,.019,.018)
    sh('bronze',.013,.024,.017,.0127)
    sh('patina',.024,.066,.012,.008)
    sh('moor',.066,.084,.008,.013)
    sh('moorRail',.084,.104,.017,.017)
    if(finial){
       sh('bronze',.104,.121,.014,.0084)
       sh('patina',.121,.142,.011,.003)
    }
 }
 function lamp(p,k){
    const profile=[[.034,-.012],[.034,.023],[.026,.036],[.023,.055],[.014,.079],
       [.013,.138],[.022,.153],[.039,.157],[.041,.162],[.028,.169]]
    const q=(r,a,h)=>polar(r*k,a,h*k).add(p)
    tint('patina');lathe(p,profile.map(([x,y])=>[k*x,k*y]),8)
    tint('lamp');beam(q(0,0,.168),q(0,0,.222),.025*k,.03*k,8)
    tint('moorRail');lathe(p,[[.029,.215],[.043,.223],[.046,.229],[.016,.247],
       [.006,.267],[.007,.274],[0,.282]].map(([x,y])=>[k*x,k*y]),8)
    tint('moor')
    for(let j=0;j<6;j++)beam(q(.025,az+j*PI/3,.164),q(.03,az+j*PI/3,.228),.0026*k,.0036*k,5)
 }
 const curve=t=>crest+bulge*sin(PI*t)
 const path=(t,q,k=0)=>Pt((t-.5)*width,curve(t)+k,q)
 const bays=ci===1?10:12
 // Bronze rails on dressed stone. A raised ogee and a separate handrail
 // describe the curve from below. Occasional warm caps repeat at the ends.
 for(let j=0;j<bays;j++){
    const l=j/bays,h=(j+1)/bays
    for(let s of [-1,1]){
       const z=.424*s
       const pp=(f,a,dx=0)=>path(lerp(l,h,f),z+s*dx,a)
       band('stone',path,l,h,z-.062,z+.062,-.021,.202,0)
       band('oldPaving',path,l+.00056,h-.00056,z-.039,z+.039,.031,.064,.0026)
       tint('moorRail');beam(pp(0,.124),pp(1,.124),.008,.008,9)
       tint('patina');beam(pp(0,.086),pp(1,.086),.0032,.0032,6)
       tint('bronze');beam(pp(0,-.139,.064),pp(1,-.139,.064),.0082,.0082,7)
       if(j>0)baluster(pp(0,.031),1,j%4===0)
       for(let i=0;i<3;i++)for(let k=0;k<4;k++){
          const edge=t=>pp((i+.5+.484*cos(t))/3,.032+.052*sin(t))
          beam(edge(k*PI/4),edge((k+1)*PI/4),.0039,.0039,6)
       }
    }
 }
 const parts=2*bays
 for(let i=0;i<parts;i++){
    const l=i/parts,h=(i+1)/parts
    band('vault',path,l,h,-.423,.423,-.0048,.171,0)
    const bounds=[-.407,-.327,R(-.209,-.131),R(-.032,.063),R(.131,.246),.327,.407]
    for(let j=1;j<bounds.length;j++){
       const material=j===1||j===bounds.length-1?(i%4?'dockSlate':'lane'):tile()
       band(material,path,l+.00024,h-.00024,bounds[j-1]+.001,bounds[j]-.001,R(-.0004,.0006),.017,.0017)
    }
 }
 for(let s of [-1,1]){
    // A true abutment on the bank, outside the wetted section.
    const off=(x,y,z=0)=>Pt(s*(half+x),y,z)
    const x=s*(w*.5+.522)
    block('vault',x,H-.111,0,.469,.601,.903)
    block('stone',x,H+.174,0,.498,.074,.986)
    block('pier',x,H+.207,0,.525,.033,1.013)
    block('vault',s*(half-.173),H-.154,0,.362,.628,.933)
    block('dockSlate',s*(half-.171),H+.153,0,.443,.116,.966)
    const pitch=(crest-floor)/N
    for(let i=0;i<N;i++){
       const level=crest-i*pitch,along=(i+.5)*going
       const depth=level-base+.078
       const a=i*going,b=a+going
       const step=(x,z,k)=>off(x,level+k,z)
       block('stone',s*(half+along),level-depth*.5-.004,0,going+.0002,depth,.888)
       const cuts=[-.413,R(-.252,-.148),R(-.107,.033),R(.121,.282),.413]
       for(let l=1;l<cuts.length;l++){
          band(tile(),step,a-.0013,b+.0008,cuts[l-1]+.00081,cuts[l]-.00081,0,.017,.0016)
       }
       for(let side of [-1,1]){
          const z=side*.432
          block('oldPaving',s*(half+along),level-.016,z,going+.00028,.093,.089)
       }
    }
    for(let side of [-1,1]){
       const z=side*.429
       const pr=(t,k=0)=>off(L*t,lerp(crest,floor,t)+.028+k,z)
       const div=4
       for(let i=0;i<div;i++){
          const start=i/div,end=(i+1)/div
          const strip=(t,q,k)=>off(L*t,lerp(crest,floor,t)+.039+k,z+q)
          band('paver',strip,start+.0012,end-.0012,-.054,.054,0,.029,.0028)
          tint('moorRail');beam(pr(start,.11),pr(end,.11),.008,.008,8)
          tint('patina');beam(pr(start,.062),pr(end,.062),.0036,.0036,7)
          if(i)baluster(pr(start,.01),1.06)
          baluster(pr(start+1/(2*div),.01),.991)
       }
       for(let h of [0,1]){
          const p=pr(h,-.031)
          tint(h?'dockSlate':'vault')
          box(p.clone().add(v(0,.038,0)),.089,.202,.094,az)
          tint('paver');box(p.clone().add(v(0,.135,0)),.106,.019,.107,az)
          const top=p.clone().add(v(0,.148,0))
          if((ci===0&&!h)||(ci===1?h:(s===side&&!h)))lamp(top,ci===0?1.07:.91)
          else{
             tint('bronze');cyl(top,.035,.043,.013,8)
             tint('patina');lathe(top,[[.031,0],[.03,.028],[.009,.049],[0,.056]],8)
          }
       }
    }
 }
 // Approach the existing streets from the outside of the aqueduct. Where
 // the old arcade is open, the inside edge stands on brackets with a rail.
 for(let {nose,reach,side,point,inside} of landings){
    const ext=ci===0&&j===1&&side>0
    const open=ci===0&&j===1
    const halfWidth=ext?.456:.378
    const n=Math.max(6,Math.ceil((reach-nose)/.161))
    const path=(t,z,k)=>point(t,z,k)
    for(let i=0;i<n;i++){
       const l=i/n,h=(i+1)/n
       band('stone',path,l,h,-halfWidth-.019,halfWidth+.019,-.006,open?.242:.093,0)
       const cuts=[-halfWidth,-halfWidth+.06,R(-.196,-.134),R(-.071,.071),R(.134,.192),halfWidth-.06,halfWidth]
       for(let k=1;k<cuts.length;k++)band(k===1||k===cuts.length-1?'dockSlate':tile(),path,
          l+.0038/n,h-.0038/n,cuts[k-1]+.001,cuts[k]-.001,R(-.0006,.0008),.027,.0015)
       if(!open)continue
       const r=(u,off)=>point(u,-halfWidth+.008,off)
       band('lane',path,l,h,-halfWidth-.048,-halfWidth+.054,.023,.063,.0021)
       const p=r(l,.021)
       tint('moorRail');beam(r(l,.117),r(h,.117),.0084,.0084,8)
       tint('patina');beam(r(l,.064),r(h,.064),.0041,.0041,7)
       baluster(p,1,i%6===3)
       if(i===n-1)baluster(r(h,.021),1,true)
       if(i%3===0&&(!inside?i<11:true)){
          const p=r(h,-.172),q=point(h,.321,-.667)
          tint('vault');beam(p,q,.062,.082,8)
          tint('dockSlate');beam(p,point(h,.314,-.182),.084,.116,7)
       }
    }
 }
}
