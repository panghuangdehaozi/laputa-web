import {irises} from './菖蒲.js'
import * as T from 'three'
import {D,rng,polar,PI,TAU,sin,cos,max,min,lerp,v} from './造型.js'
import {ponds} from './庭院.js'
import {colored} from './彩绘.js'
const tau=TAU,{floor}=Math,rgb=(n,k=1)=>[((n>>16)&255)*k/255,((n>>8)&255)*k/255,(n&255)*k/255]
// First edition: a notched, upturned pad and three spirals of cupped petals.
export function lilies(root){
 const u=rng(9764),R=rng(46627),spots=[],B=colored('lotus','睡莲 · 叶脉、萼片和花蕊')
 for(const [x,z,r] of ponds){
   const occupied=[],drift=rng(Math.round(15957*x))
   for(let [angle,num] of [[-65,47],[108,41],[181,23]]){
     for(let j=0;j<num;j++){
        const a=angle*D+R(-.39,.4),q=R()**1.64,L=R(.023,.082)
        const p=polar(r-.27-1.54*q,a,32.0723+R(0,.0014),x,z)
        const space=j%9===0?max(L,.069):L
        const free=()=>!occupied.some(([x,z,s])=>(x-p.x)**2+(z-p.z)**2<(s+space+.011)**2)
        for(let trial=0;!free()&&trial<51;trial++){
           p.copy(polar(r-.313-drift(.0,1.58),angle*D+drift(-.51,.51),p.y,x,z))
        }
        if(!free())continue
        occupied.push([p.x,p.z,space])
        spots.push({x:p.x,z:p.z,radius:space,flower:j%9===0})
     }
   }
 }
 // An additional clump follows the inlet current where the fish turn.
 for(let [x,z,r,bloom] of [
    [21.514,-4.049,.057,1],[21.799,-4.221,.053,1],[21.971,-4.193,.036,0],
    [21.613,-4.301,.057,0],[21.541,-4.129,.024,0],
    [21.902,-3.808,.054,1],[21.991,-3.756,.043,0]
 ]){
   if(spots.some(p=>Math.hypot(p.x-x,p.z-z)<p.radius+r+.005))continue
   spots.push({x,z,radius:r,flower:bloom})
 }
 for(let q of spots){
    if(Math.hypot(q.x-21.779,q.z+4.278)<.01||Math.hypot(q.x-21.432,q.z+3.916)<.01)q.flower=true
 }
 // Sheltered against the southeast corner, a small nursery of floating pads.
 // Keep the mosaic and the spring clear in the middle.
 const qPool=rng(241056)
 const patches=[[19.093,-15.891,18],[21.036,-15.813,6],[19.161,-12.234,12],[21.21,-11.538,12],[21.383,-13.019,9],[18.93,-14.041,6]]
 for(let [X,Z,n] of patches)for(let j=0;j<n;j++){
    const flower=j%7===0&&j!==n-1,r=flower?qPool(.045,.067):qPool(.026,.069)
    for(let i=0;i<19;i++){
       const a=qPool(0,tau),d=j?qPool(.071,.568):0
       const x=X+sin(a)*d*.692,z=Z+cos(a)*d
       if(Math.abs(x-20.2)+r>1.379||Math.abs(z+14)+r>2.861)continue
       if(spots.some(p=>Math.hypot(p.x-x,p.z-z)<p.radius+r+.012))continue
       spots.push({x,z,radius:r,flower})
       break
    }
 }
 for(let {x,z,radius:r,flower} of spots){
   const phase=u(0,tau),angle=u(0,tau),tone=u(.89,1.094)
   const ps=[],cs=[],ns=[],ii=[],tags=[],uvs=[]
   function vertex(dx,y,dz,type,color,s,t){
      const i=ps.length
      ps.push(v(x+dx,32.081+y,z+dz))
      uvs.push(type===0?[s*t*veins,t]:type===1?[s,t]:[.5,-1])
      const vein=type===0?.95+.154*Math.pow(.5+.5*cos(veins*tau*s-1.732*t),4):1.
      cs.push(color.map(b=>Math.pow(Math.max(.0,b*vein),2.08)))
      tags.push(type===0||type===3?'pad':'petal')
      ns.push(v())
      return i
   }
   
   function face(a,b,c,d){ii.push(a,b,c);if(d!=null)ii.push(a,c,d)}
   let colors=[0x65934c,0x6b9e57,0x447c4d,0x79a84e,0x448965,0x81a049,0x578c44]
   const color=colors[floor(u(0,colors.length))]
   // Each pad has a wide lobe, a second receding lobe and a soft fold
   // along the notch. Fine ribbing runs outwards from the stem scar.
   const local=rng(Math.abs(Math.round((.713*x+.938*z)*14637)))
   const N=r>.066?67:r>.044?49:34,interval=u(.113,.448),ry=u(.754,1.047)
   const lean=local(-.087,.123),stem=local(-.17,.095)
   const roll=local(.018,.082),edge=local(.023,.093)
   const veins=local(12,18)|0
   const base=.0033
   let center=vertex(0,-.0017,0,0,rgb(color,.71),0,0)
   function leaf(t,k){
      const curl=phase+2*tau*t
      const end=Math.pow(Math.abs(2*t-1),10)
      const a=angle+t*(tau-interval)+lean*(t-.5)*k*k+.12*sin(curl-1.5*k)
      const undulation=1.+.043*sin(4*a+phase)+.024*cos(9*a)+.022*sin(5*a-2*phase)+.011*cos(21*a+phase)
      const lobe=1.-end*.281+.147*Math.cos(t*tau-.23)+.218*Math.sin(PI*t)+.033*cos(2*a+phase)
      const L=r*k*undulation*lobe*.882
      const dx=L*sin(a)+stem*r*k*k*sin(angle),dz=ry*L*cos(a)+stem*r*k*k*cos(angle)
      const fold=roll*Math.pow(k,3)*(.72*sin(4*a+phase)+.53*cos(7.*a-.117))
      const rib=Math.pow(.5+.5*cos(veins*t*tau-1.732*k),6)
      const h=base*k+r*(flower?.358:1.)*(fold+(edge+.103*end)*Math.pow(k,8)+.014*rib*k-.009*k)
      const value=tone*(.777+.217*k+.115*cos(2*a+.1))*(1.-.166*end)
      return {dx,dz,h,value}
   }
   let prev=null
   for(let j=0;j<=N;j++){
      const row=[]
      for(let k of [.201,.487,.792,.966,1]){
         const t=j/N,p=leaf(t,k)
         const value=p.value*(k===1?1.167:k===.966?.939:1.)
         const idx=vertex(p.dx,p.h,p.dz,0,rgb(color,value),t,k)
         const b=row.length
         if(prev){
            if(!b)face(center,prev[0],idx)
            else face(prev[b-1],prev[b],idx,row[b-1])
         }
         row.push(idx)
      }
      prev=row
   }
   // Primary and forked veins follow the pad's radial coordinates. The
   // ribs are in the leaf itself, so two layers cannot flicker at grazing views.
   // Send every pad through the shared normal and index pass. Only the
   // additional spirals of petals and stamens depend on an open flower.
   if(flower){
   const diameter=Math.min(r*.65,u(.0256,.0412)),rose=u(),lift=u(.213,.496)
   // Three spirals of individually cupped petals, uneven on the water side.
   for(let tier=0;tier<3;tier++){
     const count=10-tier,rad=diameter*(1.15-.279*tier),w=diameter*(.336-.04*tier)
     for(let j=0;j<count;j++){
        const a=j*tau/count+phase+tier*2.4+u(-.109,.109),c=cos(a),s=sin(a)
        let length=rad*u(.816,1.126),tilt=lift-.024+.334*tier+u(-.148,.139)
        let key=u(.931,1.061)
        const curl=local(.086,.154),twist=local(-.243,.242)
        const lance=local(.584,.824),tear=local(.948,1.18),arch=local(.015,.129)
        const pt=(i,t)=>{
          const fraction=i*Math.pow(Math.max(0,sin(PI*t)),lance)*(.797+.36*t)
          const h=.0045+diameter*(tilt*(.41*t+.63*t*t)+.178*t*(1.-t)+curl*fraction*fraction+.076*fraction*twist-arch*t**8)
          const dist=diameter*.068+length*t
          const dx=w*(fraction*tear+twist*t*t)
          const blush=(.394+.674*rose)*(1.-t*.771)+.039*tier+.096*fraction*fraction
          const value=(.751+.322*t+.046*i-.07*fraction*fraction+.079*Math.pow(1.-Math.abs(i),4))*key
          const col=[1.184,1.015-.761*blush,1.056-.416*blush].map(k=>k*value)
          return vertex(dist*s+dx*c,h,dist*c-dx*s,1,col,.5+i*.48,t)
        }
        const root=pt(0,0)
        let last
        for(let t of [.106,.229,.363,.517,.654,.779,.89,.968]){
          const row=[-1,-.53,0,.53,1].map(i=>pt(i,t))
          for(let i=1;i<row.length;i++){
             if(last)face(last[i-1],row[i-1],row[i],last[i])
             else face(root,row[i-1],row[i])
          }
          last=row
        }
        const tip=pt(0,1)
        for(let i=1;i<last.length;i++)face(last[i-1],tip,last[i])
     }
   }
   for(let j=0;j<31;j++){
     let a=j*2.39996,l=diameter*(.117+.177*j/31),h=diameter*u(.429,.764)
     let p=(t,s,w)=>vertex(l*t*sin(a+s),.006+h*t,l*t*cos(a+s),2,rgb(0xffbd30,w),0,t)
     let q=p(0,0,.7),l0=p(.871,-.208,1.031),l1=p(.863,.207,.946),c=p(1.081,.069,1.379)
     face(q,l0,c,l1)
   }
   }
    for(let k=0;k<ii.length;k+=3){
       let i=ii[k],j=ii[k+1],l=ii[k+2]
       let N=ps[j].clone().sub(ps[i]).cross(ps[l].clone().sub(ps[i]))
       if(N.y<0){ii[k+2]=j;ii[k+1]=l;N.negate()}
       ns[i].add(N);ns[j].add(N);ns[l].add(N)
    }
    const ind=ps.map((p,j)=>B.vert(tags[j],p,ns[j].normalize(),cs[j],uvs[j]))
    for(let k=0;k<ii.length;k+=3)B.tri(tags[ii[k]],ind[ii[k]],ind[ii[k+1]],ind[ii[k+2]])
 }
 // A breeze has carried small, loose petals across the open water.
 const scatter=rng(1741)
 for(let [x,z,r] of ponds){
    for(let j=0;j<96;j++){
       const p=polar(.78+scatter(.01,r-.978),scatter(0,TAU),32.0788,x,z)
       if(spots.some(q=>(p.x-q.x)**2+(p.z-q.z)**2<(q.radius+.064)**2))continue
       const k=scatter(.004,.019),a=scatter(0,TAU)
       const points=[[0,0,.21],[.27,.367,.38],[.181,.907,.56],[0,1,.736],[-.229,.807,.652],[-.29,.433,.39]]
       const loc=(u,t,l)=>p.clone().add(polar(t*k,a,.017*k*l)).add(polar(u*k,a+PI*.5,0))
       const hue=scatter()<.67?[.949,.687,.624]:[.911,.843,.631]
       const q=B.vert('petal',loc(0,.565,0),v(0,1,0),hue.map(k=>k*.856))
       for(let [u,t,l] of points)B.vert('petal',loc(u,t,l),v(.36*u,1,.26*t),hue)
       for(let n=0;n<6;n++)B.tri('petal',q,q+1+(n+1)%6,q+1+n)
    }
 }
 // Reeds and seed heads occur only in the sheltered patches against stone.
 const green=[[.081,.271,.075],[.225,.439,.058],[.277,.502,.105]]
 for(let [X,Z,R] of ponds){
    for(let [az,c] of [[-.793,7],[2.167,5],[3.51,3]]){
       for(let j=0;j<c;j++){
          const a=az+u(-.118,.118)
          const pt=polar(R-u(.113,.291),a,32.003,X,Z)
          if(spots.some(p=>(pt.x-p.x)**2+(pt.z-p.z)**2<(p.radius+(p.flower?.132:.09))**2))continue
        for(let k=0;k<37;k++){
             const h=u(.091,.228),w=u(.003,.0091),b=u(0,TAU)
             const foot=polar(u(.01,.115),b,0).add(pt),side=polar(w,b+PI/2,0)
             const top=polar(u(.026,.122),b,h).add(foot)
             const mid=foot.clone().lerp(top,.47);mid.y+=h*.136
             const tint=green[k%3]
             const norm=polar(.64,b,.767)
             const p=mid.clone().sub(side),q=mid.clone().add(side)
             B.face('pad',[foot.clone().addScaledVector(side,-.68),foot.clone().addScaledVector(side,.68),q,p],tint,null,norm)
             B.face('pad',[p,q,top],tint.map(n=>n*1.124),null,norm)
             if(k===0){
                const H=u(.223,.274)
                B.face('petal',[pt,pt.clone().addScaledVector(side,.72),pt.clone().add(v(0,H,0))],[.34,.29,.076])
                B.face('petal',[pt.clone().add(v(0,H,0)),pt.clone().add(v(0,H+.024,0)).sub(side),pt.clone().add(v(0,H+.051,0)),pt.clone().add(v(0,H+.024,0)).add(side)],[.243,.095,.016])
             }
          }
       }
    }
 }
 irises(B)
 B.commit(root)
}
