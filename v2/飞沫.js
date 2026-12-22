import * as T from 'three'
import {v,PI,TAU,sin,cos,rng,polar} from './造型.js'

// The stream, rim, free spray and rivulets use separate ranges of the
// second coordinate. Keep a complete, plausible pose for static import.
export function pour(W,trajectory,seed,lip=.021){
 const R=rng(seed),base=trajectory(1),entry=trajectory(0)
 const side=v(0,1,0).cross(base.clone().sub(entry)).normalize()
 const phase=R(.03,TAU),yaw=Math.atan2(base.x-entry.x,base.z-entry.z)
 const velocity=trajectory(.001).distanceTo(entry)
 W.tint('springVein')

 function strip(n,m,sample,reverse=false){
    const points=[],index=[],ink=[]
    for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
       const [q,a,b]=sample(j/m,TAU*i/n)
       points.push(q.x,q.y,q.z);ink.push(a,b)
       if(j===0)continue
       const left=j*n+i,right=j*n+(i+1)%n
       if(reverse)index.push(left-n,left,right-n,left,right,right-n)
       else index.push(left-n,right-n,left,right-n,right,left)
    }
    const g=W.raw(points,index)
    g.setAttribute('grainMap',new T.Float32BufferAttribute(ink,2))
    W.put(g)
 }

 // Constant discharge. A section shrinks as it accelerates, with two
 // fluted highlights from the grooves in the copper mouth.
 strip(28,54,(u,theta)=>{
    const t=1.036*u
    const v0=trajectory(t+.001).sub(trajectory(t))
    const r=lip*Math.sqrt(velocity/v0.length())
    const up=v0.normalize().cross(side)
    const a=theta+.312*t+.097*sin(6.21*t+phase)
    const swell=.062*sin(3*theta+phase+6.5*t)+.039*cos(8*theta-2*t)+.033*t*sin(31*t+theta)
    const width=r*(1+swell+.097*sin(5.*theta+.3)*t+.048*t*sin(3.*a+19.*t+phase))*(1.-.131*t)
    const q=trajectory(t).addScaledVector(side,width*cos(a)).addScaledVector(up,width*sin(a))
    return [q,cos(theta)+.177*sin(theta),t]
 })

 // Rivulets separate from the lower surface after leaving the rim.
 // Their sections contract with speed and follow the same parabola
 // as the jet, with a slight fan from the flutes of the spout.
 for(let i=0;i<5;i++){
    const yaw=phase+i*TAU/5,sideJet=cos(yaw),baseWidth=lip*(.109+.057*sin(17.83*yaw))
    strip(6,32,(u,theta)=>{
       const t=.123+u*.884
       const v0=trajectory(t+.001).sub(trajectory(t))
       const r=lip*Math.sqrt(velocity/v0.length())
       const up=v0.normalize().cross(side)
       const angle=yaw+.47*t+.17*sin(phase+5.73*t+i*4.)
       const gap=(.636+.38*t+.986*t*t)*r
       const width=baseWidth*(.793+.21*sin(17.*t+phase)+.11*cos(45.*t+i))*(1.-.33*t)
       const q=trajectory(t).addScaledVector(side,gap*cos(angle)+width*cos(theta))
          .addScaledVector(up,gap*sin(angle)+width*sin(theta)-lip*t*t*(.195+.282*sideJet))
       return [q,i+.21*cos(theta),6+t]
    })
 }

 // The whole rim rises out of the water. Uneven crests point away from
 // the jet, with separate thin breakers on the downstream side.
 const size=lip/.021
 strip(103,13,(t,a)=>{
    const b=a+.046*sin(a*7+phase)+.116*t
    const k=.38*sin(4*b+phase)+.23*cos(8*b-.11)+.27*sin(13*b+phase)+.119*sin(23*b)
    const swell=.011+.011*k+.003*cos(b-yaw)
    const radius=.004+.057*t+.017*t*k+.005*sin(t*PI)*k
    const rise=Math.exp(-((t-.381-.065*k)**2)/.043)
    const height=-.007+.011*sin(PI*t)+swell*rise
    const q=base.clone().add(polar(size*radius,b,size*height))
    return [q,sin(3.2+b)*.194+.803*k,2+t]
 },true)
 for(let i=0;i<14;i++){
    const phi=i*2.4+phase
    const rad=R(.025,.066),arc=R(.026,.151),length=R(.004,.011)
    const width=R(.0019,.0046)
    const n=10
    const row=[],ind=[],coordinates=[]
    for(let j=0;j<=n;j++){
       const u=j/n,angle=phi+arc*(u-.5)
       const depth=.17+.82*Math.pow(sin(PI*u),.612)
       const rr=rad+.0014*sin(4*u+phi)
       for(let k=0;k<3;k++){
          const q=base.clone().add(polar((rr+width*(k-1)*depth)*size,angle,(k===1?length*depth:-.005)*size))
          row.push(q.x,q.y,q.z);coordinates.push(sin(phi),2.922+.065*u)
          if(j&&k){
             const a=j*3+k
             ind.push(a-4,a-3,a-1,a-1,a-3,a)
          }
       }
    }
    const film=W.raw(row,ind)
    film.setAttribute('grainMap',new T.Float32BufferAttribute(coordinates,2))
    W.put(film)
 }
 // Independent ballistic arcs. Their origin and end are submerged, so a
 // bead never teleports in view when its time wraps. The shader offsets
 // the rest pose without stretching the normal field.
 const droplet=new T.IcosahedronGeometry(1,1)
 for(let i=0;i<71;i++){
    const age=R(.0,.999),a=R(-PI,PI),radius=R(.00087,.00261)
    const seconds=.434+.176*sin(4*a)+.026*cos(7*a)
    const reach=.042+.031*sin(5*a)+.046*cos(a)**2
    const y=-.009+.4905*seconds*seconds*age*(1-age)
    const centre=base.clone().add(polar(.023+reach*age,a,y))
    const bead=droplet.clone().scale(radius,radius*R(.94,1.59),radius)
    const ink=new Float32Array(2*bead.attributes.position.count)
    for(let j=0;j<ink.length;j+=2){ink[j]=a;ink[j+1]=4+age}
    bead.setAttribute('grainMap',new T.BufferAttribute(ink,2))
    W.put(bead,centre)
 }
 droplet.dispose()
}
