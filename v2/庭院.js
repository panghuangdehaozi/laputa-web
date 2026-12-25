import {rectangle} from './汲水庭.js'
import {shore,causeway} from '../v3/水系.js'
import {westernCourt} from './西台.js'
import {rose} from './风向盘.js'
import * as T from 'three'
import {v,polar,rng,D,sin,cos,hypot,TAU,PI,lerp} from './造型.js'
export const towers=[
 [-16.4,-3.5,4.95,40.26],
 [-12,3.66,5.37,43.41],
 [-5,7.19,4.67,42.27],
 [2,6,4.9,42.45],
 [8.43,2.95,4.3,39.81],
 [12.6,-3.73,4.9,42.49],
 [10,-11.2,4.2,40.85],
 [4.1,-16.63,5.1,42.12],
 [-4.5,-17.76,4.3,41.61],
 [-11.9,-14.1,5.36,41.87],
 [-17.8,-10.23,3.37,39.32],
 [-7.1,12.7,3.28,38.152],
 [0.94,12.51,3.61,37.014],
 [8.35,10.73,2.12,36.078],
 [-17.96,5.5,2.78,37.613],
 [12.54,-12.7,2.6,37.41],
 [-12.76,12.2,2.06,37.283],
 [14.46,3.1,2.1,35.32],
 [-20.6,-1.49,2.11,35.17],
 [12.7,-20.68,2.16,36.44],
 [15.9,-19.84,1.52,37.26],
 [-6.72,-22.89,2.03,35.56]
]
export const ponds=[[17.3,19.65,4.61],[24.35,-5.24,4.15]]
export const pillars=[[11,15.1,6.08],[.5,21.9,7.12],[-10.5,23,1.13],[21.3,7.81,8.08],[6.07,25.75,.78],[-18.65,14,3.55],[-17,20.26,.68],[25,-16,1.9]]
// Ground plan. The paths join the thresholds, circle the two pools, then
// disappear under grass at the broken western colonnade.
export const roads=[
 [[-24.95,1.5],[-26.72,1.5],[-24.13,5.56],[-21.63,7.75],[-19.6,11.51],[-17.2,12.51],[-15.22,15.95],[-10.9,18.84],[-7.04,19.02],[-1.4,19.02],[6.48,19.02],[11.7,19.73]],
 [[-6.98,15.87],[-7.04,19.02],[-7.16,22.38],[-6.16,25.2],[-4.1,29.52],[-3.94,31.12]],
 [[3.61,14.73],[6.48,19.02],[6.8,22.35],[8.83,24.81],[12.11,25.52],[15.29,24.93]],
 [[-15.22,15.95],[-15.35,18.1],[-11.62,26.86],[-7.89,29.78],[-4.1,29.52]],
 [[6.48,19.02],[10.13,17.19],[13.68,15.43]],
 [[16.14,3.97],[18,4.92],[18.07,8.45],[17.96,10.93],[17.26,13.94]],
 [[18,4.92],[22.07,3.88],[23.59,.23]],
 [[17.96,10.93],[22.88,11.51],[26.06,9.37],[27.79,6.1]],
 [[20.06,-2.05],[18.331,-3.38],[18.272,-5.88],[17.17,-7.717],[16.16,-10.84],[16.18,-16.44],[18.48,-19.37],[17.76,-23.22],[16.47,-21.07]],
 [[13.4,-22.48],[14.91,-25.25],[12.39,-26.78],[6.28,-28.47],[2.15,-28.49],[-2.44,-27.67],[-7.81,-26.21],[-7.28,-24.73]],
 [[14.91,-25.25],[17.76,-23.22]],
 [[-7.81,-26.21],[-10.88,-25.82],[-16.53,-23.31],[-20.3,-19.15],[-23.51,-14.8],[-25.19,-10.46],[-26.1,-5.2],[-26.72,1.5]],
 [[-20.22,6.84],[-21.63,7.75]],
 // Chords of the old bend from the rose to the footbridge. Keep a
 // straight lead at each end and share the survey with the lawn mask.
 [[-4.1,29.52],[-2.549,29.345],[-2.272,29.378],[-2.014,29.455],[-1.81,29.569],
  [-1.654,29.718],[-1.537,29.901],[-1.452,30.129],[-1.401,30.394],[-1.382,30.693]],
 [[-15.35,18.1],[-17.86,18.107],[-19.16,19.512],[-19.681,22.318],[sin(causeway)*33.28,cos(causeway)*33.28]]
]
// Signed distance to the actual outer kerb. Widen the round landings at forks.
const joins=new Map()
const segments=roads.flatMap((row,j)=>row.slice(1).map(([x,z],k)=>{
  const [a,b]=row[k],dx=x-a,dz=z-b
  for(const pt of [[a,b],[x,z]])joins.set(pt.join(),(joins.get(pt.join())||0)+1)
  return [a,b,dx,dz,1/(dx*dx+dz*dz),([0,1,5].includes(j)?.54:.4)+.18]
}))
const forks=[...joins].filter(w=>w[1]>2).map(([xy])=>xy.split(',').map(Number))
// The last landing spans the turning lip of the garden and joins the
// upper flight. Keep the paving visible right up to both stone rails.
const turn=-3.36*D+.48/35.902,st=sin(turn),ct=cos(turn)
export function landingEdge(x,z){
 if(z<29.3||z>37.5)return 9
 const q=st*x+ct*z
 return Math.max(Math.abs(ct*x-st*z)-.522,30.412-q,q-36.436)
}
// A point and the centre of its two-unit square are at most sqrt(2)
// apart. Distances to the same road vary by at most that much. A segment
// trailing the closest one by over twice that bound cannot win anywhere
// in the square. This is only a shortlist, never a sampled height field.
const nearby=new Map()
function margin(row,x,z){
 const dx=row[2],dz=row[3],u=x-row[0],v=z-row[1]
 const t=Math.min(1,Math.max(0,(u*dx+v*dz)*row[4]))
 return Math.sqrt((u-t*dx)**2+(v-t*dz)**2)-row[5]
}
function roadsAt(x,z){
 const i=Math.floor(x*.5),j=Math.floor(z*.5)
 if(Math.abs(i)>31||Math.abs(j)>31)return {lines:segments,joins:forks}
 const key=i*64+j
 let local=nearby.get(key)
 if(!local){
    const a=2*i+1,b=2*j+1
    const ds=segments.map(s=>margin(s,a,b))
    // Also keep the nearest centreline. Road half-widths differ by .14.
    const reach=Math.min(...ds)+2*Math.SQRT2+.141
    const lines=segments.filter((_,id)=>ds[id]<=reach)
    const joins=forks.filter(([u,v])=>Math.hypot(a-u,b-v)-.942<=reach)
    nearby.set(key,local={lines,joins})
 }
 return local
}
export function kerb(x,z){
 const {lines,joins}=roadsAt(x,z)
 let best=landingEdge(x,z)
 for(const s of lines)best=Math.min(best,margin(s,x,z))
 for(const [a,b] of joins)best=Math.min(best,Math.hypot(x-a,z-b)-.942)
 for(const [a,b,r] of ponds)best=Math.min(best,Math.hypot(x-a,z-b)-r-1.367)
 return Math.min(best,Math.max(Math.abs(x-20.2)-2.204,Math.abs(z+14)-3.65),Math.hypot(x+30.95,z-1.5)-5.62)
}
export function onRoad(x,z,limit=.72){
 if(landingEdge(x,z)<limit-.495)return true
 for(const [a,b,dx,dz] of roadsAt(x,z).lines){
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    if((x-a-t*dx)**2+(z-b-t*dz)**2<limit*limit)return true
 }
 return false
}
export const inGarden=(x,z,pad=0)=>{
 if(Math.hypot(x,z)>31.62-pad||Math.hypot(x+30.95,z-1.5)<6.25+pad)return false
 if(shore(x,z)<Math.max(.096,pad+.18))return false
 if(Math.abs(x-20.2)<2.203+pad&&Math.abs(z+14)<3.62+pad)return false
 for(const [a,b,r] of towers)if((x-a)**2+(z-b)**2<(r+pad)**2)return false
 for(const [a,b,r] of ponds)if((x-a)**2+(z-b)**2<(r+1.53+pad)**2)return false
 for(const [a,b] of pillars)if(Math.abs(a-x)<1.14+pad&&Math.abs(b-z)<1.14+pad)return false
 return true
}
// The branches are cut at their angle bisectors. At a narrow fork two
// rectangles at the same elevation would otherwise overlap for metres.
function outlets(){
 const ends=new Map()
 for(const route of roads)for(let i=1;i<route.length;i++){
    const A=route[i-1],B=route[i]
    const add=(p,q)=>{
       const list=ends.get(p.join())||[]
       const d=hypot(q[0]-p[0],q[1]-p[1])
       list.push(v((q[0]-p[0])/d,0,(q[1]-p[1])/d))
       ends.set(p.join(),list)
    }
    add(A,B);add(B,A)
 }
 return ends
}
function bisect(tile,o,towards,bearings){
 const along=towards.clone().sub(o).normalize()
 for(const dir of bearings){
    const n=along.clone().sub(dir)
    if(n.lengthSq()<.001)continue
    n.normalize()
    const vertices=[]
    const dot=p=>(p.x-o.x)*n.x+(p.z-o.z)*n.z-.0017
    let a=tile.at(-1),d0=dot(a)
    for(const p of tile){
       const d=dot(p)
       if(d0*d<0)vertices.push(a.clone().lerp(p,d0/(d0-d)))
       if(d>=0)vertices.push(p)
       a=p;d0=d
    }
    if(vertices.length<3)return []
    tile=vertices.filter((p,j)=>p.distanceTo(vertices[(j+1)%vertices.length])>.0034)
    if(tile.length<3)return []
 }
 return tile
}
export const cracks=[]
export function paving(W){
 const edges=outlets(),scuff=rng(283420)
 cracks.length=0
 const R=rng(74256)
 W.tint('path')
 // Each corner shares its mitre. The centre stones of forks meet a separate
 // circular landing so that neither the dark joints nor the edgings cross it.
 const qty=new Map(),nodes=new Map()
 for(const path of roads)for(let i=0;i<path.length;i++){
   const k=path[i].join()
   qty.set(k,(qty.get(k)||0)+(i>0)+(i<path.length-1))
   if(qty.get(k)>2)nodes.set(k,path[i])
 }
 const wear=rng(247039)
 function flag(points,y,chip=.24,base=31.975,age=0){
    const corners=[]
    for(const [k,p] of points.entries()){
       const to=points[(k+1)%points.length],from=points[(k+points.length-1)%points.length]
       const deep=wear()<chip
       const radius=deep?wear(.012,age===1?.046:.069):wear(.0027,.0136)
       for(const end of [from,to]){
          const f=Math.min(.369,radius*wear(.5,1.19)/p.distanceTo(end))
          const q=p.clone().lerp(end,f)
          q.y=(typeof y==='function'?y(q):y)-.0007-(deep?wear(.001,.0039):.0004)
          corners.push(q)
       }
    }
    let pos=[],faces=[]
    const put=p=>pos.push(...p.toArray())
    const pivot=corners.reduce((p,r)=>p.add(r),v()).divideScalar(corners.length)
    pivot.y=(typeof y==='function'?y(pivot):y)+.0016
    put(pivot)
    const ring=corners.map(p=>p.clone().lerp(pivot,.041))
    ring.forEach(put)
    const len=corners.length
    for(let j=0;j<len;j++){
       const k=(j+1)%len
       faces.push(0,j+1,k+1)
       const a=pos.length/3
       const A=corners[j].clone(),B=corners[k].clone()
       A.y-=.0031;B.y-=.0031
       put(ring[j]);put(A);put(B);put(ring[k])
       put(A);put(v(A.x,base,A.z));put(v(B.x,base,B.z));put(B)
       faces.push(a,a+1,a+2,a,a+2,a+3,a+4,a+5,a+6,a+4,a+6,a+7)
    }
    const slab=W.raw(pos,faces)
    if(age){
       // A separate cut from the chalk sheet for each flag. The seed also
       // warms or cools the whole stone in the portable version.
       const grain=new Float32Array(pos.length/3*2)
       const dx=scuff(.021,.979),dz=scuff(.021,.979)
       for(let i=0,j=0;i<pos.length;i+=3,j+=2){
          grain[j]=(pos[i]+.367*pos[i+2])*.871+dx
          grain[j+1]=(pos[i+2]-.367*pos[i])*.871+dz
       }
       slab.setAttribute('grainMap',new T.BufferAttribute(grain,2))
       const freq=.49+.31*cos(1.68*pivot.x-1.128*pivot.z)+.47*sin(1.21*pivot.x+1.36*pivot.z)
       for(let k=1;k<corners.length;k+=2){
          if(scuff()>(age===1?.289:.76)*Math.max(.07,freq))continue
          const a=corners[k],b=corners[(k+1)%corners.length]
          if(a.distanceTo(b)>.069)cracks.push([a,b,age])
       }
    }
    W.put(slab)
 }
 for(const [index,route] of roads.entries()){
   const coords=route.map(([x,z])=>v(x,0,z)),rights=[]
   for(let i=1;i<coords.length;i++){
     const step=coords[i].clone().sub(coords[i-1]).normalize()
     rights.push(v(step.z,0,-step.x))
   }
   const width=[0,1,5].includes(index)?1.08:.8
   const bend=i=>{
     if(!i)return rights[0]
     if(i===coords.length-1)return rights[i-1]
     const off=rights[i].clone().add(rights[i-1]).normalize()
     return off.multiplyScalar(1/Math.max(.52,off.dot(rights[i])))
   }
   for(let i=1;i<coords.length;i++){
     const src=coords[i-1],dst=coords[i],d=src.distanceTo(dst)
     const A=nodes.has(route[i-1].join()),B=nodes.has(route[i].join())
     const a=A?Math.min(.94/d,.68):0,b=B?1-Math.min(.94/d,.68):1
     if(a>=b)continue
     const m=A?rights[i-1]:bend(i-1),n=B?rights[i-1]:bend(i)
     const count=Math.max(1,Math.ceil(d*(b-a)/R(.164,.286)))
     const turn=dst.clone().sub(src).normalize()
     // The end of each row is concentric with the medallion. In the
     // next few courses the curved joint gradually straightens.
     // Shape each shoulder independently. Use the same curve for both
     // edges of a joint and for the bedding below, easing back to the
     // surveyed width where paths meet. Keep the centreline unchanged.
     const metres=d*(b-a)
     const lost=index===1&&i===coords.length-1
     function wash(t,side){
        if(index===13){
           const u=i-1+lerp(a,b,t)
           return Math.min(1,Math.max(0,(u-.56)*1.75),Math.max(0,(9-u)*.82))*(.47+.22*sin(1.32*u+side*1.68))
        }
        const s=metres*t
        const ramp=Math.min(1,s*.93,(metres-s)*.93)
        const phase=src.x*1.741+src.z*.438+side*1.323
        const cut=.403+.326*sin(phase+.991*s)+.218*cos(1.812*s-phase*.74)+.118*sin(3.924*s+.747*phase)
        return Math.max(0,Math.min(1,cut))*ramp*ramp*(3-2*ramp)
     }
     function at(t,w){
        if(w)w*=1-(width>1?.393:.346)*wash(t,Math.sign(w))
        const delta=.94-Math.sqrt(Math.max(.063,.94*.94-w*w))
        const shift=(B?t**3*delta:0)-(A?(1.-t)**3*delta:0)
        return src.clone().lerp(dst,lerp(a,b,t)).addScaledVector(m.clone().lerp(n,t),w).addScaledVector(turn,shift)
     }
     if(![3,9,11].includes(index)||i===1){
       W.tint('grout')
       const margin=width*.5-.008
       const spans=Math.max(5,Math.ceil((b-a)*d/.355))
       const grid=[]
       for(let j=0;j<=spans;j++){
          const t=j/spans
          grid.push([-margin,-margin*.5,0,margin*.5,margin].map(offset=>{
             const p=at(t,offset)
             p.y=32.035+.00039*sin(p.x*7.347+p.z*2.673)-(lost?(.012+.012*t+.018*Math.abs(offset))*t*t:0)
             return p
          }))
       }
       W.put(W.skin(grid,true,false))
       W.tint('path')
    }
    for(let j=0;j<count;j++){
       const f=j/count,g=(j+1)/count
       const decay=[3,9,11].includes(index)&&i>1
       const cols=width>1?(R()<.59?5:6):(R()<.51?4:5),l=[-.5]
       for(let v=1;v<cols;v++)l.push(v/cols-.5+R(-.22,.22)/cols)
       l.push(.5)
       const gap=Math.min(R(.00096,.00206)/(d*(b-a)),.04/count)
       function tile(L,Rt,y,chip=.16,kerb=false){
          let cell=[at(f+gap,L),at(g-gap,L),at(g-gap,Rt),at(f+gap,Rt)]
          if(A)cell=bisect(cell,src,dst,edges.get(route[i-1].join()))
          if(B&&cell.length>2)cell=bisect(cell,dst,src,edges.get(route[i].join()))
          if(cell.length<3)return
          let s=0
          for(let k=0;k<cell.length;k++){
             const p=cell[k],q=cell[(k+1)%cell.length]
             s+=p.z*q.x-p.x*q.z
          }
          if(s<.0014)return
          flag(cell,y,chip,31.975,kerb?2:1)
       }
       for(let k=1;k<l.length;k++){
          if(decay&&R()<.043)continue
          const mid=(l[k-1]+l[k])*.5,bank=wash((f+g)*.5,Math.sign(mid))
          const weather=(k===1||k===cols)?bank:0
          // The spur beyond the sundial disappears into the turf one
          // course at a time. The neighbouring bridge remains intact.
          const worn=lost?Math.max(0,g+.19*sin(5*k)+.47*Math.abs(mid))**3:0
          const top=32.041+R(.0001,.0037)-.0043*weather-.012*worn
          if(top>32.033)tile(width*l[k-1]+.00175,width*l[k]-.00175,top,.16+.426*weather+.227*worn)
       }
       for(const sign of [-1,1]){
         if(decay&&R()<.42)continue
         const q=(width/2+.085)*sign
         const sample=at((f+g)*.5,q)
         const patch=.61*sin(.73*sample.x+sample.z*1.52)+.39*cos(sample.x*1.84-sample.z*.73)
         const wet=wash((f+g)*.5,sign)
         const chipped=patch+.821*wet>.024
         const w=chipped&&wear()<.36?wear(.041,.073):.081
         const alt=32.046+R(.001,.005)
         if(chipped&&wear()<.131+.879*wet*wet||lost&&g>(sign>0?.53:.68))continue
         tile(q-w,q+w,alt-(chipped?wear(.0,.01):.0)-.012*wet,chipped?.59:.18,true)
       }
     }
   }
 }
 for(const [x,z] of nodes.values()){
    // Shared bedding slopes with the rings. It remains visible inside
    // the bedding joints when two chipped corners happen to meet.
    W.tint('grout')
    W.lathe(v(x,32,z),[[0,.017],[.937,.022],[.941,.0384],[.882,.0391],[.371,.057],[.182,.056],[0,.051]],66)
    W.tint('path')
    const base=v(x,32.018,z)
    W.cyl(base,.372,.366,.086,24)
    const N=33
    for(let j=0;j<N;j++){
      const a=j*TAU/N+.0025,b=(j+1)*TAU/N-.0025
      const joint=R(.0006,.0026)
      const top=q=>32.062+joint-.0181*Math.min(1,Math.max(0,(hypot(q.x-x,q.z-z)-.37)/.525))
      const split=.617+.026*cos(j*3.83)
      for(const [lo,hi] of [[.374,split-.002],[split+.002,.9385]])
        flag([polar(lo,a,0,x,z),polar(hi,a,0,x,z),polar(hi,b,0,x,z),polar(lo,b,0,x,z)],top,.097,31.989,1)
    }
    const ways=[]
    for(let [a,b,dx,dz] of segments){
        if(Math.hypot(a-x,b-z)<.001)ways.push(Math.atan2(dx,dz))
        if(Math.hypot(a+dx-x,b+dz-z)<.001)ways.push(Math.atan2(-dx,-dz))
    }
    rose(W,x,z,ways)
    W.tint('path')
 }
 W.tint()
 for(const [x,z,r] of ponds){
    const n=Math.round(TAU*(r+.89)/.351)
    for(let j=0;j<n;j++){
      const a=TAU*j/n
      const wedge=(inside,outside,limit,y,wear,foot)=>{
         const start=a-PI/n+limit,end=a+PI/n-limit
         const p=(d,s)=>polar(r+d,s,0,x,z)
         flag([p(inside,start),p(outside,start),p(outside,end),p(inside,end)],y,wear,foot)
      }
      W.tint('path')
      const split=R(.878,1.013)
      wedge(.606,split,.00058,32.047+R(-.002,.005),.103,31.998)
      // Let the exposed flags wear at different rates on the outer
      // verge. The polished inner steps keep their measured rise.
      const wave=.462*sin(4*a+z)+.347*sin(9*a+x)+.274*cos(21*a-x)+.196*sin(j*4.021)
      const edge=Math.max(0,wave-.143)
      const rough=.035*sin(j*6.19)+.017*cos(j*4.3)
      const width=Math.max(split+.114,1.327+rough-.143*edge)
      wedge(split+.006,width,.00058+.00137*edge,32.043+R(-.001,.004)-.0067*edge,.124+.283*edge,31.982)
      W.tint('chalk')
      wedge(.424,.6,.00049,32.063+R(-.0009,.0017),.064,32.012)
      wedge(.271,.419,.00047,32.08+R(-.0008,.0015),.026,32.033)
      wedge(.122,.266,.00043,32.097+R(-.0008,.0011),.036,32.062)
      wedge(-.018,.117,.00036,32.114+R(-.0005,.0013),.029,32.081)
      wedge(-.137,-.021,.00031,32.133+R(-.0005,.0012),.019,32.096)
    }
 }
 westernCourt(W,flag)
 rectangle(W,flag)
}
