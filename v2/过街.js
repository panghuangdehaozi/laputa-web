import {benchWood} from './木椅.js'
import * as T from 'three'
import {rng,v,D,polar,sin,cos,PI,TAU,max,min,lerp} from './造型.js'

// The middle section joins the two helical stairs at their actual stone
// landings. Metres read from a plan alone miss the lip of the battlements.
const a0=-56.08*D+.48/43.748
const h=23.49
const courses=[[39.328,.166],[39.158,.165],[38.997,.165],
   [38.924,.164],[38.86,.146],[38.798,.127],[38.683,.109],[38.529,.108],
   [38.391,.108],[38.257,.108],[38.102,.109],[38.044,.089],[37.986,.069],
   [37.928,.049],[37.869,.029],[37.809,.011]]
// Broad coping on the inward walk. A single footfall can otherwise miss
// the first of these short flights at full sprint. Keep the step extents
// in the same coordinate system as the individual paving courses.
export const passageFlights=[[5,3],[15,10]].map(([lo,hi])=>{
   const [l,y]=courses[lo],[end,top]=courses[hi],L=end-l
   return {r:(l+end)*.5,l,h:end,a:a0,y:h+y,H:h+top,width:.627,
     L,N:lo-hi,radial:true,broad:true}
})
passageFlights.push({r:39.53,l:39.39,h:39.73,a:a0,y:h+.1645,H:h+.22,
     width:.92,L:.34,N:5,radial:true,broad:true})

// Eleven worn steps lead down from the landing by the west windlass.
// The path makes a bend around the existing plum instead of cutting
// through it. These same waypoints are plotted on the field map.
const descent=-87.066*D
const lower=12.493,upper=12.691
passageFlights.push({r:46.66,l:46.417,h:46.901,a:descent,y:lower,H:upper,
      width:.329,L:.484,N:11,radial:true,broad:true})
export const lowerWay=[
    [47.625,-86.28],[47.625,-87.066],[46.901,-87.066],
    [46.417,-87.066],[46.221,-87.078],[45.927,-87.197],
    [45.668,-87.434],[45.301,-87.588],[45.132,-87.622],
    [44.824,-87.623],[44.585,-87.635],[44.41,-87.688],[44.308,-87.826],
    [44.129,-87.961],[43.748,-87.99],[43.748,-87.66]
].map(([r,a],i)=>polar(r,a*D,i===0?12.724:i<3?upper:i<8?lower:12.504))

const b0=-31.6*D
export const waypoints=[
 [37.809,a0/D],[37.12,a0/D],[36.339,a0/D],[35.874,a0/D],
 [35.462,-55.24],[35.191,-54.85],[35.103,-54.232],
 [35.089,-52.11],[35.12,-49.724],[35.092,-46.98],[35.11,-44.09],
 [35.132,-41.344],[35.117,-38.51],[35.123,-36.217],[35.252,-35.134],
 [35.562,-34.267],[35.837,-33.49],[35.9,-32.64],[35.902,-31.6]]
const centerline=new T.CatmullRomCurve3(waypoints.map(([r,a])=>polar(r,a*D,h)),false)
centerline.arcLengthDivisions=400
export const middleLine=centerline.getSpacedPoints(166)
export function junction(r,a,y,m){
 if(y<18)return a>=-88.46*D-m/r&&a<=-87.636*D+m/r&&r>43.263-m&&r<45.064+m
 const reach=m+.371
 if(a<a0-.1||a>b0+.14)return false
 if(r>35.419&&r<39.73&&Math.abs(a-a0)*r<reach+.216)return true
 if(r<35.26&&Math.abs(a+.820)*r<reach+.245)return true
 const x=sin(a)*r,z=cos(a)*r
 return middleLine.some(p=>Math.abs(p.x-x)<reach&&Math.abs(p.z-z)<reach&&
       (p.x-x)**2+(p.z-z)**2<reach*reach)
}
export function walkways(W){
 const {group,box,tint,beam,lathe,put,raw,cyl}=W
 const R=rng(6571914)
 group('passage','廊院 · 穿过西侧拱廊的旧御道','oldPaving')
 // A warm edging course on a worn, slightly concave block. Creased
 // corners and the drained joints distinguish the paving from the cliff.
 function slab(mat,corners,depth,bevel=.0019){
    tint(mat)
    const C=corners.reduce((q,p)=>q.add(p),v(0,0,0)).multiplyScalar(.25)
    const vtx=[],idx=[]
    const face=q=>{
       const k=vtx.length/3
       for(let p of q)vtx.push(p.x,p.y,p.z)
       for(let i=2;i<q.length;i++)idx.push(k,k+i-1,k+i)
    }
    const stone=corners.map(p=>p.clone().lerp(C,.0063))
    const lip=stone.map(p=>p.clone().add(v(0,-bevel,0)))
    const base=stone.map(p=>p.clone().add(v(0,-depth,0)))
    const cap=stone.map(p=>p.clone().lerp(C,min(.12,bevel/p.distanceTo(C))))
    face(cap)
    for(let i=0;i<4;i++){
       const j=(i+1)%4
       face([lip[i],lip[j],cap[j],cap[i]])
       face([base[i],base[j],lip[j],lip[i]])
    }
    face(base.reverse())
    const g=raw(vtx,idx),uv=[],dx=R(0,1),dz=R(0,1),k=R(1.964,3.11)
    for(let j=0;j<vtx.length;j+=3)uv.push(dx+vtx[j]*k,dz+(vtx[j+2]+.93*vtx[j+1])*k)
    g.setAttribute('grainMap',new T.Float32BufferAttribute(uv,2))
    put(g)
 }
 const mix=()=>R()<.283?'lane':R()<.654?'oldPaving':'paver'
 function stamped(origin,rad,yaw){
    // Glazed blue-green tesserae and a beaten bronze star, worn almost
    // flush with the tread. The longer point indicates the uphill walk.
    tint('dockSlate');cyl(origin.clone().add(v(0,-.008,0)),rad,rad*1.02,.018,32)
    const k=(r,a,h)=>origin.clone().add(polar(rad*r,a+yaw,h))
    tint('oldGold')
    lathe(origin,[[rad*.936,.0016],[rad,.0016],[rad,.0006]],40)
    for(let j=0;j<16;j++){
       const A=j*PI/8,da=PI/16-.019
       tint(j%2?'patina':'moor')
       const pts=[k(.738,A-da,.002),k(.884,A-da,.002),k(.884,A+da,.002),k(.738,A+da,.002)]
       put(raw(pts.flatMap(p=>p.toArray()),[0,1,2,0,2,3]))
    }
    for(let j=0;j<8;j++){
       const A=j*PI/4
       const top=k(!j?.926:j%2?.45:.693,A,.0029),base=k(.053,A,.0039)
       for(let side of [-1,1]){
          tint(side===1?'bronze':'oldGold')
          const q=k(.272,A+.369*side,.0023)
          put(raw([base,top,q].flatMap(p=>p.toArray()),side===1?[0,1,2]:[0,2,1]))
       }
    }
    tint('bronze');lathe(origin,[[0,.0048],[.126*rad,.0048],[.16*rad,.0031],[.16*rad,0]],16)
 }
 const direction=(az=0)=>v(cos(az),0,-sin(az))
 function causeway(path,length,width,relief=0,drain=true){
    let d=0,row=0
    const section=a=>{
       const [p,angle]=path(a)
       const r=direction(angle)
       return (z,y)=>p.clone().addScaledVector(r,z).add(v(0,y,0))
    }
    const half=.5*width
    while(d<length-.0001){
       let end=min(length,d+R(.081,.177))
       if(length-end<.078)end=length
       const fillet=drain?.037:0
       const body=half-fillet
       const from=section(d+.0006),to=section(end-.0006)
       let x=-body,n=Math.max(2,Math.round(width/R(.123,.23)))
       for(let i=0;i<n;i++){
          const z=i===n-1?body:-body+(i+R(.804,1.169))*2*body/n
          const y=relief+R(.0091,.0116)
          const a=x+.00069,b=z-.00069
          slab(mix(),[from(a,y),to(a,y),to(b,y),from(b,y)],.036,R(.0011,.0024))
          x=z
       }
       if(drain)for(let side of [-1,1]){
          const a=side>0?body+.0007:-half,b=side>0?half:-body-.0007
          const y=relief+R(.011,.0131)
          slab(row%11===1?'paver':'dockSlate',[from(a,y),to(a,y),to(b,y),from(b,y)],.04)
       }
       row++;d=end
    }
 }
 // Descend the coping and cross the existing stone threshold at the first arch.
 const ground=(r,x,y)=>polar(r,a0,h+y).addScaledVector(direction(a0),-x)
 for(let j=1;j<courses.length;j++){
    const [a,y]=courses[j-1],[b]=courses[j]
    const span=x=>.315+.068*min(1,max(0,(x-37.91)*3.21))
    const N=j%2?3:4
    const low=min(span(a),span(b))
    // Continuous mortar below the joints lets a shoe straddle the seam.
    tint('dockSlate')
    box(polar((a+b)*.5,a0,h+y*.5-.0062),2*low-.002,y+.0059,a-b+.003,a0)
    for(let q=0;q<N;q++){
       const x=2*q/N-1,z=2*(q+1)/N-1
       const level=y+R(-.00048,.00041)
       const pt=(r,t)=>ground(r,t*span(r),level)
       slab(j===3||j===10?'paver':mix(),[pt(a,x),pt(b,x),pt(b,z),pt(a,z)],y+.021,.0018)
    }
 }
 const length=centerline.getLength()
 const sample=d=>{
    const t=d/length,p=centerline.getPointAt(t),a=centerline.getTangentAt(t)
    return [p,Math.atan2(a.x,a.z)]
 }
 causeway(sample,length,.63)
 const gateAngle=-2.5*TAU/17+.104
 causeway(d=>[polar(34.193+d,gateAngle,h),gateAngle],.579,.537,0,false)
 for(let [d,size] of [[2.81,.181],[8.07,.144],[length-1.21,.161]]){
    const [p,yaw]=sample(d)
    stamped(p.add(v(0,.012,0)),size,yaw)
 }
 // Wide turning court at the bottom links the old street and first tread.
 const corner=-87.66*D
 causeway(d=>[polar(44.547-d,corner-.249/43.748,12.48),corner+PI],1.238,.462,.00068,false)
 stamped(polar(43.748,corner-.248/43.748,12.494),.137,corner+PI/2)
 // A handful of low lanterns guide the inner bend in the shade.
 for(let [x,side] of [[.224,1],[.224,-1],[2.12,1],[4.926,-1],[7.219,1],[10.428,-1],[13.219,1],[16.353,-1],[length-.524,1]]){
    if(x>=length)continue
    const [p,angle]=sample(x)
    p.addScaledVector(direction(angle),side*.396)
    const wood=R(.133,.211)
    tint('oldPaving')
    box(p.clone().add(v(0,.039,0)),.112,.108,.105,angle)
    tint('paver')
    lathe(p,[[.061,.073],[.064,.092],[.048,.094],[.04,.107],[.035,wood],[.049,wood+.007],[.047,wood+.015],[0,wood+.015]],8)
    tint('oldGold')
    lathe(p,[[.041,wood-.027],[.042,wood-.015],[.041,wood-.006],[.052,wood+.006]],8)
    tint('patina')
    lathe(p,[[.043,wood+.005],[.046,wood+.021],[.031,wood+.027]],8)
    tint('deckLamp')
    lathe(p,[[.021,wood+.021],[.032,wood+.084],[.024,wood+.092],[0,wood+.099]],6)
    tint('bronze')
    for(let j=0;j<6;j++){
       const a=j*PI/3
       const pt=(q,t)=>p.clone().add(polar(q,a,wood+t))
       beam(pt(.021,.021),pt(.032,.086),.002,.0024,5)
    }
    tint('patina')
    lathe(p,[[0,wood+.087],[.043,wood+.087],[.044,wood+.094],[.014,wood+.114],[.005,wood+.129],[0,wood+.132]],6)
 }
 // A small staircase at the west landing, on the far side of the plum.
 // Edge stones continue past the flight to protect the low retaining wall.
 const reach=(r,x,y)=>polar(r,descent,y).addScaledVector(direction(descent),-x)
 const wide=r=>r>47.4?.182:.164
 function step(r0,r1,y,N,i){
    const half=wide(r0)
    tint('dockSlate')
    const base=r0>46.91?12.591:12.461
    box(reach((r0+r1)*.5,0,(base+y)*.5-.0026),half*2-.003,y-base-.005,r0-r1+.001,descent)
    for(let j=0;j<N;j++){
       const x=2*j/N-1,z=2*(j+1)/N-1
       const k=(r,t)=>reach(r,t*half,y)
       slab(i===0||i===5?'paver':mix(),[k(r0,x),k(r1,x),k(r1,z),k(r0,z)],y-base+.004,.00162)
    }
 }
 for(let j=0;j<8;j++)step(47.861-.12*j,47.741-.12*j,upper,j%2?2:3,j)
 stamped(reach(47.55,0,upper+.0004),.131,descent+PI)
 for(let j=0;j<11;j++)step(46.901-.044*j,46.857-.044*j,upper-.018*j,j%3?2:3,j)
 for(let side of [-1,1]){
    for(let j=0;j<6;j++){
       const r=46.995-j*.1,h=upper+.021-.036*j
       tint(j%3?'oldPaving':'paver')
       box(reach(r,side*.188,(h+12.458)*.5),.048,h-12.458,.1,descent)
    }
    for(let j=0;j<=4;j++){
       const r=46.979-.134*j,h=upper-max(0,min(.198,(46.901-r)*.412))
       const q=reach(r,.188*side,h),top=reach(r,.188*side,upper+.158-j*.05)
       tint('moor')
       beam(q,top,j===0||j===4?.011:.007,.006,7)
       tint('oldGold')
       cyl(top,.011,.011,.022,9)
       if(!j||j===4){
          tint('oldPaving')
          box(q,.059,.118,.057,descent)
          tint('paver')
          box(q.clone().add(v(0,.061,0)),.062,.017,.061,descent)
          tint('bronze')
          lathe(top,[[.019,0],[.017,.017],[.01,.028],[0,.032]],8)
       }
    }
    tint('patina')
    beam(reach(47.003,.188*side,upper+.167),reach(46.418,.188*side,lower+.146),.009,.009,8)
 }
 const footpath=new T.CatmullRomCurve3(lowerWay.slice(3,13).map((p,i)=>{
    const q=p.clone();q.y=[12.482,12.482,12.482,12.482,12.483,12.501,12.501,12.501,12.497,12.483][i]
    return q
 }))
 const extent=footpath.getLength()
 causeway(d=>{
     const t=d/extent,m=footpath.getTangentAt(t)
     return [footpath.getPointAt(t),Math.atan2(m.x,m.z)]
 },extent,.399)
 // A rough oak bench below the little tree, recessed from the steps.
 benchWood(W)
}
