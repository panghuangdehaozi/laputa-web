import {Float32BufferAttribute} from 'three'
import {v,polar,TAU,cos,sin,rng} from '../v2/造型.js'

// Shaft, head and arch are generated in different workshops.
export const brokenPier=j=>j===3||j===4
export const archSurvives=j=>j>=0&&j<9&&!brokenPier(j)&&!brokenPier(j+1)

// The fallen drum and the standing shafts belong to the same colonnade.
// One continuous unwrap follows each groove across staggered course joints.
export function fluted(W,base,end,r0,r1,n,fallen=false){
 const R=rng(n*153),axis=end.clone().sub(base),length=axis.length()
 axis.normalize()
 const u=axis.clone().cross(Math.abs(axis.y)>.97?v(0,0,1):v(0,1,0)).normalize()
 const w=u.clone().cross(axis)
 const N=n*5,rows=[],ink=[]
 const chip=Array.from({length:N},(_,k)=>R(-.067,.066)+.122*sin(TAU*k/N))
 const groove=Array.from({length:n},(_,k)=>R(.821,1.047)*(n===22&&k%7===0?.19:1))
 function course(y,shrink=0,wear=0){
    const row=[],t=y/length
    for(let j=0;j<=N;j++){
       const k=j%N,a=TAU*k/N,f=k%5
       const h=y+wear*chip[k]
       const cut=[0,.019,.032,.019,0][f]*groove[Math.floor(k/5)]
       const r=r0+(r1-r0)*t-shrink-cut*(.963+.094*sin(k*3.3+y))
       row.push(base.clone().addScaledVector(axis,h).addScaledVector(u,r*sin(a)).addScaledVector(w,r*cos(a)))
       ink.push(j/N+.19*base.x,h/3.85)
    }
    rows.push(row)
 }
 const count=fallen?4:7
 course(0,.037,fallen?1:0)
 course(.043,0,fallen?.96:0)
 for(let i=1;i<count;i++){
    const y=(i+R(-.129,.126))*length/count
    course(y-.019);course(y-.006,.012);course(y+.003,.016);course(y+.018)
 }
 course(length-.061,0,fallen?-.89:0)
 course(length,.029,fallen?-1:0)
 const geo=W.skin(rows,false,false)
 geo.setAttribute('grainMap',new Float32BufferAttribute(ink,2))
 W.put(geo)
 if(fallen)for(const far of [false,true]){
    const rim=rows[far?rows.length-1:0]
    const pivot=(far?end:base).clone().addScaledVector(u,.062).addScaledVector(w,-.039)
    // Erode the outer lip. Flatten the core of the broken stone so
    // chipped flutes don't make a radial pinwheel across the cut face.
    const face=[rim]
    for(const f of [.89,.783,.42,.13,0]){
       face.push(rim.map((point,j)=>{
          const p=pivot.clone().lerp(point,f)
          const relief=f>.8?.46:f>.7?.22:.107
          return p.addScaledVector(axis,(far?1:-1)*(relief*chip[j%N]-Math.min(.061,.421*(1.-f))))
       }))
    }
    face[face.length-1].fill(face.at(-1)[0])
    W.put(W.skin(face,!far,false))
 }
}

// A chipped break through a column. Separate its exposed face from the
// sides so a common vertex normal never smears a dark streak to the centre.
export function splitColumn(W,p,r,low,high,angle,R,flutes=0){
 const sides=[[],[],[],[]],top=[p.x,p.y+high-.036*r,p.z],cells=[]
 const n=flutes?flutes*3:29
 for(let j=0;j<n;j++){
    const a=j*TAU/n,flute=flutes&&j%3===0?.054:0
    const height=p.y+high+r*(.501*sin(a+angle)+.123*sin(4*a)+R(-.19,.201))
    const at=(width,h)=>polar(r*width,a,h,p.x,p.z)
    sides[0].push(at(1-flute,p.y+low))
    sides[1].push(at(.98-flute,height-.306*r))
    sides[2].push(at(R(.84,1.022)-flute,height-.108*r))
    const q=at(R(.576,.848),height)
    sides[3].push(q)
    top.push(...q.toArray())
    cells.push(0,j+1,(j+1)%n+1)
 }
 W.put(W.skin(sides))
 W.put(W.raw(top,cells))
}

// Chipped sandstone paving. Keep the top continuous enough for the shoe
// solver, but let the grass come back along individual fractures.
export function flagstone(W,p,w,d,a,R){
 const top=(x,z,h)=>v(p.x+x*cos(a)+z*sin(a),p.y+h,p.z+z*cos(a)-x*sin(a))
 const plan=[],rows=[[],[],[],[]]
 const seam=R(.08,.18)
 for(const [s,t] of [[1,1],[1,-1],[-1,-1],[-1,1]]){
    const cut=R(.029,.154)
    for(let i=0;i<2;i++){
       const short=(s*t>0)===(i===0)
       const x=s*w*(.5-(short?cut:0)),z=t*d*(.5-(short?0:seam))
       plan.push(x,z)
    }
 }
 const face=[p.x,p.y,p.z],tri=[]
 for(let i=0;i<8;i++){
    const x=plan[i*2],z=plan[i*2+1]
    const chip=R(.026,.089)
    rows[0].push(top(.958*x,.958*z,-.107))
    rows[1].push(top(x,z,-.021))
    rows[2].push(top(x,z,-.006))
    const q=top(x*(1-chip),z*(1-chip),-.0012)
    rows[3].push(q)
    face.push(...q.toArray())
    tri.push(0,i+1,(i+1)%8+1)
 }
 W.put(W.skin(rows))
 W.put(W.raw(face,tri))
}
