import {shoalGardens} from '../v3/浅滩.js'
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
 // The inlet holds a tight bud by the reeds, a new pink cup, and an
 // older bloom whose nearly white petals have opened towards the light.
 const inlet=[
    [21.779,-4.278,.073,.916,.529,.297,-.471],
    [21.514,-4.049,.586,.926,.69,.235,.898],
    [21.432,-3.916,1.,.293,.599,.159,-1.42],
    [21.902,-3.808,.911,.57,.638,.124,-.52],
    [22.273,-3.659,.359,.58,.502,.077,2.314]
 ]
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
      // Closed tips turn back in towards the axis. Outer petals emerge
      // before the inner whorls. The whole cup can lean towards the sun.
      const extent=u(.0256,.0412),colorMix=u(),rise=u(.213,.496)
      const chosen=inlet.find(([a,b])=>Math.hypot(x-a,z-b)<.001)
      const growth=chosen?.[2]??local(.083,1.081)
      const rose=chosen?.[3]??colorMix
      const diameter=chosen?r*chosen[4]:min(r*.67,extent)
      const tilt=chosen?.[5]??local(.039,.288),dir=chosen?.[6]??local(0,tau)
      const bud=growth<.318,open=min(1,growth)
      const fold=1-open,height=diameter*(.93+.347*fold+.166*rise)
      const ct=cos(tilt),st=sin(tilt),sa=sin(dir),ca=cos(dir)
      const lift=.0029+diameter*(.046+.242*fold+.173*st)
      function head(X,y,Z,tag,tint,s,t){
         const offset=X*sa+Z*ca
         const dx=(ct-1)*offset+st*y
         return vertex(X+dx*sa,lift+y*ct-offset*st,Z+dx*ca,tag,tint,s,t)
      }
      function blade(point,steps){
         const start=point(0,0)
         let last
         for(const t of steps){
            const row=[-1,-.53,0,.53,1].map(i=>point(i,t))
            for(let i=1;i<row.length;i++){
               if(last)face(last[i-1],row[i-1],row[i],last[i])
               else face(start,row[i-1],row[i])
            }
            last=row
         }
         const tip=point(0,1)
         for(let i=1;i<last.length;i++)face(last[i-1],tip,last[i])
      }
      // Outer calyx, joined to the pad even when the flower is banked.
      for(let j=0;j<5;j++){
         const a=phase+tau*j/5+.172,s=sin(a),c=cos(a),peak=local(.62,.826)
         blade((i,t)=>{
            const edge=i*sin(PI*t)**.685
            const d=diameter*(.037+(.223+.476*open)*t+(.126+.207*fold)*sin(PI*t)-.051*edge*edge)
            const dx=diameter*.201*edge
            const y=-lift*(1-t)+diameter*(.165*t+.071*edge*edge+.106*st*sin(PI*t))+height*peak*fold*t**1.785
            const col=rgb(bud?0x689833:0x589442,.536+.572*t+.084*(1.-Math.abs(edge))-.094*edge)
            return head(d*s+dx*c,y,d*c-dx*s,1,col,.5+i*.471,t)
         },[.082,.179,.295,.433,.579,.702,.819,.912,.967])
      }
      for(let tier=0;tier<3;tier++){
         const count=10-tier-(bud?4:floor(local(0,2.999)))
         const width=diameter*(.373-.043*tier)*(10-tier)/count
         const scale=(1.14-.234*tier)
         const spreading=max(.014,min(1,open*1.19-tier*.1))
         // Generate the full complement of petal sites before selecting
         // those that grow. Unrelated pads keep their own positions.
         for(let j=0;j<10-tier;j++){
            const a=j*tau/count+phase+tier*2.4+u(-.129,.129),c=cos(a),s=sin(a)
            const length=diameter*scale*u(.874,1.096),arc=rise-.041+.342*tier+u(-.126,.167)
            const brightness=u(.963,1.047)
            if(j>=count)continue
            const curl=local(.075,.146),twist=local(-.27,.24)*(.34+.66*open)
            const lance=local(.532,.832),tear=local(.83,1.108),arch=local(.015,.129)
            const top=height*local(.976,1.139)*(1.-.037*tier)
            const bend=local(.73,1.17)
            blade((i,t)=>{
               const f=i*max(0,sin(PI*t))**lance*(.861+.286*t)
               const rib=.021*f*twist+.034*f*f
               const flat=diameter*(arc*(.43*t+.63*t*t)+.182*t*(1-t)+curl*f*f+rib-arch*t**8)
               const h=max(.00017,lerp(top*t,flat,spreading))
               const cup=diameter*((.312-.043*tier)*sin(PI*t)**.869+.018*t-rib*1.682)
               const d=diameter*.046+lerp(cup,length*t,spreading)
               const dx=width*(f*tear*(.582+.421*open)+twist*t*t)
               const blush=rose*(.728*(1.-t)+.197+.126*tier+.218*f*f+.149*bend*t**5)
               const value=(.687+.373*t+.047*i-.069*f*f+.096*(1.-Math.abs(i))**4)*brightness
               const col=[1.177,1.024-.718*blush,1.004-.36*blush-.093*(1-rose)].map(k=>k*value)
               return head(d*s+dx*c,h,d*c-dx*s,1,col,.5+i*.48,t)
            },[.096,.204,.342,.498,.632,.766,.881,.959])
         }
      }
      // Deep saffron bases and a short pollen-bearing tip.
      for(let j=0;j<31;j++){
         const l=diameter*(.098+.164*j/31)*max(.32,open)
         const h=diameter*u(.429,.764)*(.924+.193*fold)
         if(bud)continue
         const a=j*2.39996+phase
         const point=(r,t,w,color)=>head(l*r*sin(a)+w*diameter*cos(a),h*t,
               l*r*cos(a)-w*diameter*sin(a),2,rgb(color),.5,t)
         const q=point(.35,.05,.0,0xc76511)
         const l0=point(.915,.747,-.019,0xe58819),l1=point(.884,.747,.02,0xffc536)
         const a0=point(1,.912,-.037,0xffca23),a1=point(1,.931,.031,0xffe04f)
         const tip=point(1.037,1.028,.0,0xffee8b)
         face(q,l0,l1)
         face(l0,a0,a1,l1)
         face(a0,tip,a1)
      }
   }
    for(let k=0;k<ii.length;k+=3){
       let i=ii[k],j=ii[k+1],l=ii[k+2]
       let N=ps[j].clone().sub(ps[i]).cross(ps[l].clone().sub(ps[i]))
       if(tags[i]==='pad'&&N.y<0){ii[k+2]=j;ii[k+1]=l;N.negate()}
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
 shoalGardens(root)
}
