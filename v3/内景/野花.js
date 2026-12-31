import * as T from 'three'
import {rng} from '../../v2/造型.js'
import {shrine,hall,memorial,distanceToPath,stations,stepAt} from '../中轴.js'
import {batch,PI,tau,cos,sin,abs,max,min,hypot,atan2} from './造型.js'
import {bank} from './积水.js'

const {floor}=Math
const {clamp}=T.MathUtils
function instances(group,name,shape,items){
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:shape.hasAttribute('color')})
 const p=new T.InstancedMesh(shape,material,items.length)
 const m=new T.Matrix4(),e=new T.Euler(0,0,0,'YXZ'),shade=new T.Color()
 let index=0
 for(const [x,y,z,sx,sy,sz,a,b,color,roll] of items){
   m.makeRotationFromEuler(e.set(b,a,roll||0,'YXZ'))
   m.scale({x:sx,y:sy,z:sz});m.setPosition(x,y,z)
   p.setMatrixAt(index,m)
   p.setColorAt(index++,shade.set(color))
 }
 p.receiveShadow=true;p.name=name;p.userData.soft=true
 p.computeBoundingSphere()
 group.add(p)
 return p
}

// The shade mass and the fine sprays use the same axes. All the sprays
// have fixed bearings, including those seen from directly underneath.
const lathe=[[-.975,.21],[-.57,.87],[.04,1],[.58,.79],[1,.19]]
const lobes=[[-.99,.125],[-.83,.54],[-.48,.876],[-.049,1],[.386,.919],[.77,.613],[.983,.163]]
export function canopy(group){
 const q=batch(),R=rng(5031),under=rng(137),drape=rng(6032),clusters=[],spray=[],wisps=[]
 function mass([x,y,z],[w,h,d],color,seed){
   const outside=y>134
   const over=y>66&&!outside,near=y>46&&!outside
   const low=y>6&&y<=46&&w>=2
   // Spend the facets under the walking line. Distant sprays and very
   // narrow pendants supply their silhouette through the leaf fans.
   const small=w<=1.264,far=outside&&w<12
   const n=small?6:far?8:outside?11:over||low?12:9
   const jolt=near?h*.153:outside?h*.239:low?h*.17:w*(y>16?.212:.16)
   const rings=(y>46||low)&&!small&&!far?lobes:lathe
   for(let j=0;j<rings.length;j++){
     const [b,r]=rings[j]
     for(let k=0;k<n;k++){
       const a=k*tau/n+seed+(y>46?.146:.34)*(j%2)
       const lobe=rings===lobes?b:j
       const m=(outside?.863:1)*r*(1+.097*sin(4*a+lobe+seed)+.08*cos(5*a+1.63*lobe))
       const tint=1+.19*sin(a*3-j+seed)
       const p=[x+w*m*sin(a),y+h*b+jolt*sin(a*3+seed)*r,z+d*m*cos(a)]
       q.point(p,color,(.81+b*.43)*tint)
       // Tufts at real points on the lower lip break the long facets of
       // each shaded mass. Their stems stay inside the same crown.
       if(low&&(j===1||j===2&&k%2||j===0&&y<25&&k%3!==0)){
          const u=a*4.71+j*1.92,xs=w*(j?.48+.12*cos(u):.39+.124*sin(u))
          wisps.push([p[0],p[1]-.102*xs,p[2],xs,xs*.81,xs,
             a,(j?.94:1.42)+.68*sin(u),new T.Color(color).multiplyScalar(1.113+.474*sin(u+2)),cos(u)])
       }
     }
     if(j)q.strip(n)
   }
   const end=q.point([x,y+h,z],color,1.32)
   const lo=q.point([x,y-h,z],color,.36)
   for(let i=0;i<n;i++){
     q.faces.push(end,end-n+i,end-n+(i+1)%n,lo,end-n*rings.length+(i+1)%n,end-n*rings.length+i)
   }
   // Gold-green cups on top, cool drooping shoots on the shaded edge.
   const list=w>4.7?spray:wisps
   const N=outside?9:over?17:w>3.5?12:8
   for(let i=0;i<N;i++){
     const a=tau*i/N+seed+R(-.21,.21),t=over&&i%2?R(-1.08,-.78):R(-.66,.74)
     const rad=.918-.39*t*t,reach=R(1.18,2.09)*w*(outside?.746:over?.741:.852)
     const dye=new T.Color(color).lerp(new T.Color(0xcfe9b2),.36+.22*t)
     const b=over?R(1.1,1.96):outside?R(.82,1.71):i%3?R(-.11,.61):R(.7,1.14)
     list.push([x+sin(a)*w*rad,y+h*t,z+cos(a)*d*rad,reach,reach*R(.56,.86),reach,a,b,dye,R(-.36,.36)])
   }
   if(y<2&&w<2)for(let j=0;j<9;j++){
      const a=j*2.39+seed,t=.77+.21*sin(a*5),span=w*(.64+.19*cos(a))
      const tint=new T.Color(color).multiplyScalar(1.27+.71*cos(3*a))
      wisps.push([x+w*t*sin(a),y+h*(1.33-t),z+d*t*cos(a),span,span,span,
         a,.48+.301*cos(a+seed),tint,.35*sin(a*4.)])
   }
   // Smaller side shoots soften the joints in the pendant ropes of
   // foliage. Leave an exposed twig between neighbouring tufts.
   if(near&&w<=1.264)for(let j=0;j<4;j++){
      const a=seed+j*2.39,bend=drape(.23,1.49),scale=w*drape(1.32,2.14)
      wisps.push([x+.69*w*sin(a),y-h*drape(.21,.73),z+.68*d*cos(a),
         scale,scale*.89,scale,a,bend,new T.Color(color).multiplyScalar(1.64),drape(-.7,.52)])
   }
   // The flat side of a spray vanishes when seen from below. Anchor
   // smaller, tilted fans right under the low boughs and fold their
   // outer edges back into the wood, leaving gaps between the shoots.
   if(y-h>4&&w>1.264){
      const seen=y>129?6:7
      for(let j=0;j<seen;j++){
         const a=seed+2.398*j+under(-.37,.37)
         const t=j?under(.239,.866):.07
         const r=under(.66,1.177)*w
         const dye=new T.Color(color).lerp(new T.Color(0x94c07e),under(.19,.58))
         const p=y+h*(.421*t*t-under(.992,1.174))
         const list=j%3?wisps:spray
         list.push([x+.92*t*w*sin(a),p,z+d*t*cos(a),r,r*under(.619,.991),r,
            a,1.574+under(-.32,.344),dye,under(-.7,.77)])
      }
   }
 }
 // Overlapping, folded sprays follow the wood instead of drawing
 // separate balls around a dangling root. The same instances as the crown
 // carry the leaves right out to the fine tips, with no extra render pass.
 function fringe(path,width,seed,span){
    for(let j=0;j<span;j++){
       const u=j/span,t=(j+.41)/span,a=seed+2.398*j
       const [x,y,z]=path(u)
       const w=width*(1-.68*t)*(.92+.32*cos(4*a))
       const c=new T.Color(j%3?0x3b703b:0x809849).multiplyScalar(1.5+.61*cos(a*3.14))
       wisps.push([x+w*.151*sin(a),y-w*.13,z+w*.149*cos(a),w,w*(.71+.27*sin(a*.71)),w,
          a,(j%3?.47:1.16)+.61*sin(a*1.64+.56),c,.538*cos(1.74*a)])
    }
 }
 function finish(){
   const leaves=q.put(group)
   leaves.name='foliage'
   leaves.userData.soft=true
   for(const [name,items] of [['groveSpray',spray],['groveTips',wisps]]){
     // A slight fold catches the flank of the tree when the traveller turns.
     const g=new T.PlaneGeometry(1,1,2,1)
     const p=g.attributes.position
     for(let i=0;i<p.count;i++)if(i%3===1)p.setZ(i,.103)
     g.computeVertexNormals()
     const cluster=instances(group,name,g,items)
     cluster.visible=false
     clusters.push(cluster)
   }
   return {shade:leaves,spray:clusters}
 }
 return {mass,fringe,finish}
}

// Sample the rendered radial mesh, including its diagonal, rather than
// evaluating a height function at a different sample rate from the lawn.
function turfHeight(meadow,n){
 const p=meadow.geometry.attributes.position
 return (x,z)=>{
   const a=x/hall.rx,b=z/hall.rz,angle=(atan2(a,b)+tau)%tau*n/tau
   const i=floor(angle),u=angle-i,j=(i+1)%n
   const f=clamp((hypot(a,b)-.24)/.76*48,0,47.999),k=floor(f)*n,t=f-floor(f)
   const A=p.getY(k+i),B=p.getY(k+j),C=p.getY(k+n+i),D=p.getY(k+n+j)
   return A+(D-A)*min(t,u)+(B-A)*max(u-t,0)+(C-A)*max(t-u,0)
 }
}

function fern(){
 const q=batch(),R=rng(20414)
 for(let i=0;i<7;i++){
    const a=i*2.39,t=R(.3,1),h=R(.78,1.14)*(1-.49*t)
    const z=R(.14,.35),twist=R(-.42,.42)
    const pos=(u,w,k=0)=>{
       const angle=a+twist*u,l=t*(.24*u+.85*u*u)
       return [l*cos(angle)-w*sin(angle),h*(u*1.31-.93*u*u*u)+k-.016,l*sin(angle)+w*cos(angle)]
    }
    // Midrib and alternating leaflets share the same curved stem.
    for(let j=0;j<=7;j++){
       const u=j/7,b=.009-.007*u
       for(const s of [-1,1])q.point(pos(u,b*s),0xaabe49,.26+.68*u)
       if(j)q.strip(2,false)
    }
    for(let j=0;j<11;j++){
       const s=j%2?1:-1,u=.215+.059*j
       const w=s*(.13+.13*z)*sin(PI*(u-.021))**.81
       const c=i%2?0x68ad55:0x378450
       const k=q.point(pos(u,0),c,.53)
       q.point(pos(u+.049,.71*w,.014),c,.97)
       q.point(pos(u+.139,w,-.008),0xb2c954,.86)
       q.point(pos(u+.092,.12*w),c,.72)
       q.faces.push(k,k+1,k+3,k+1,k+2,k+3)
    }
 }
 return q.geometry()
}
function shape(kind){
 const r=rng(442+kind),q=batch(),bloom=kind===1
 const n=bloom?3:8
 for(let i=0;i<n;i++){
    const a=i*2.38,t=r(.18,1),ht=r(.77,1.16)*(1-.56*t*t)
    const l=t*.97,b=bloom?.088:r(.019,.057)
    const x=bloom?0:r(-.42,.42),z=bloom?0:r(-.42,.42)
    const steps=bloom?3:2
    for(let j=0;j<=steps;j++){
       const u=j/steps,w=b*(.005+(1.-u)*(.73+1.17*u))
       const reach=l*(.36*u+.64*u*u)
       const y=ht*(u-.19*u*u*u*t)*(bloom?.67:1)-.014
       const px=x+reach*cos(a),pz=z+reach*sin(a)
       const h=a+u*.53
       q.point([px-w*sin(h),y,pz+w*cos(h)],bloom?0x478747:0x28935d,.19+u*.8)
       q.point([px+w*sin(h),y,pz-w*cos(h)],i%2?0x93c95e:0x72b975,.28+u*.72)
       if(j)q.strip(2,false)
    }
 }
 if(bloom){
   const x=.127
   q.tube([[0,0,0],[.119,.63,-.041],[x,.965,0]],[.017,.012,.009],0x77a34c,3,3)
   const c=q.point([x,.995,0],0xfcb329)
   for(let i=0;i<5;i++){
     const a=i*tau/5+r(-.054,.054),scale=r(.89,1.08)
     const petal=(d,w,h,col)=>{
        const u=scale*d*cos(a)+w*sin(a)
        return q.point([x+u,.979+u*.51+h,scale*d*sin(a)-w*cos(a)],col)
     }
     const p=petal(.092,0,.021,0xffdf82)
     petal(.068,.056,.033,0xffedb6)
     petal(.148,.089,.072,0xfff8e2)
     petal(.194,.059,.081,0xffffed)
     petal(.205,.004,.077,0xfffef3)
     petal(.193,-.057,.09,0xfffffc)
     petal(.144,-.086,.058,0xfffbeb)
     petal(.06,-.061,.022,0xffedc5)
     for(let j=1;j<7;j++)q.faces.push(p,p+j,p+j+1)
     q.faces.push(c,p,p+1,c,p+7,p)
   }
 }
 return q.geometry()
}

export function glade(group,meadow,n){
 const at=turfHeight(meadow,n)
 const R=rng(51615),stalks=[],flowers=[],ferns=[]
 const petals=[0xfffbeb,0xfff9db,0xffffff,0xfffffa,0xf7df8c,0xffb8a2,0xd8d9ff]
 for(let i=0;i<1580;i++){
   const inner=i<1070
   const a=R(0,tau),d=R(65,112)
   const [u,,v]=inner?shrine(R(-68,44),0,R(57,109)):[d*sin(a),0,d*cos(a)]
   if(hypot(u/hall.rx,v/hall.rz)>.951||hypot(u,v)<56)continue
   const petal=petals[floor(R(0,petals.length))],size=R(.5,1.25)
   const near=inner||v>30&&u<0
   const k=near?15:6
   for(let j=0;j<k;j++){
     const x=u+R(-2,2),z=v+R(-1.58,1.58)
     const along=near?distanceToPath(x,z):24
     const s=R(.085,.244)*size*(along<1.05?.31:1)
     const y=at(x,z)
     stalks.push([x,y,z,s*1.23,s,s*1.23,R(0,tau),0,j%3?0xe1ffce:0xfff69f])
     if(j<(near?7:4)&&i%(near?3:2)===0&&along>1.15){
       const h=R(.163,.37)*size
       flowers.push([x,y,z,h,h,h,R(0,tau),0,petal])
     }
     if(j<2&&along>6&&(!inner||v>87||hypot(x,z)<67)){
       const f=R(.25,1.06)*size
       ferns.push([x,y,z,f,f,f,R(0,tau),0,0xc3dbb8])
     }
   }
 }
 // Bands of woodruff drift along either edge of the footpath. Tufts
 // retreat to tiny shoots at the centre; low leaves remain underfoot.
 const spread=rng(3816)
 for(let i=0;i<318;i++){
   const s=spread(stations.forest+5,stations.end+1)
   const [a,,b]=stepAt(s),[c,,d]=stepAt(s-1)
   const angle=atan2(a-c,b-d),side=i%2?1:-1
   const r=spread(1.22,7.6),x0=a+side*r*cos(angle),z0=b-side*r*sin(angle)
   const k=spread(.54,1.15),tint=petals[floor(spread(0,petals.length))],light=i%5?0xfcffef:tint
   const patch=.6+.55*cos(s*.47)+.33*sin(.91*s+side)
   for(let j=0;j<18;j++){
      const x=x0+spread(-1.73,1.73),z=z0+spread(-1.52,1.52)
      if(hypot(x/hall.rx,z/hall.rz)>.962)continue
      const y=at(x,z),w=distanceToPath(x,z)
      const h=spread(.083,.258)*k*(.41+.72*clamp(w-1,0,1))
      stalks.push([x,y,z,h*1.43,h,h*1.43,spread(0,tau),0,j%2?0xdcffdd:0xffedb8])
      if(w>1.14&&j<5*patch){
        const q=spread(.136,.343)*k
        flowers.push([x,y,z,q,q,q,spread(0,tau),spread(-.21,.2),light])
      }
   }
 }
 // The first few metres of grass after the arcade are often seen
 // beneath the camera. Break the rim with a succession of shallow drifts.
 const spring=rng(68291)
 for(let i=0;i<102;i++){
    const s=stations.forest+spring(.67,36),r=spring(-4.17,4.17)
    const [x,,z]=stepAt(s),[a,,b]=stepAt(s-.41)
    const h=atan2(x-a,z-b),light=i%3?0xd2e3ad:0xffdda7
    for(let j=0;j<6;j++){
       const u=x+r*cos(h)+spring(-.46,.46),v=z-r*sin(h)+spring(-.38,.38)
       const y=at(u,v),w=spring(.061,.138)*(.613+.551*clamp(abs(r)-.38,0,1))
       stalks.push([u,y,v,w*1.784,w,w*1.478,spring(0,tau),0,light])
       if(j<2&&i%4===2&&abs(r)>1.53)
          flowers.push([u,y,v,w,w*1.234,w,spring(0,tau),.05,0xfff6c2])
    }
 }
 // Soft masks at the foot of each buttress break up the junction
 // between bark and soil. Do not fill the space occupied by the guide.
 for(let i=0;i<820;i++){
    const a=spread(0,tau),r=spread(60,83),x=r*sin(a),z=r*cos(a)
    if(distanceToPath(x,z)<5.2)continue
    const [u,,v]=shrine(3.8,0,65)
    if(hypot(x-u,z-v)<4.8)continue
    const y=at(x,z),q=spread(.38,1.46)
    ferns.push([x,y,z,q,q,q,spread(0,tau),0,i%2?0xb5e4cb:0xd5e098])
    for(let j=0;j<4;j++){
      const b=spread(.11,.44)
      stalks.push([x,y,z,b*1.72,b,b*1.72,spread(0,tau),0,0xcaf2be])
    }
 }
 // Small colonies of white flowers nestle around the two flanking roots.
 for(const s of [-1,1])for(let i=0;i<116;i++){
   const [x,,z]=shrine(s*R(2.7,13.8),0,memorial.face+R(4,12))
   const r=R(.16,.33)
   flowers.push([x,at(x,z),z,r,r,r,R(0,tau),0,i%5?0xfffbec:0xf5d588])
 }
 for(let i=0;i<1160;i++){
    const [x,,z]=shrine(spread(-5.55,4.12),0,spread(59.57,64.42)),d=bank(x,z)
    if(d<1.01||d>1.21)continue
    const y=at(x,z),r=spread(.09,.25)*(.78+.44*cos(x*3.42+z*.41))
    stalks.push([x,y,z,r*1.46,r,r,spread(0,tau),0,0xb1dda5])
    if(i%6===0)flowers.push([x,y,z,r,r,r,spread(0,tau),0,0xfffbec])
    else if(i%7===2)ferns.push([x,y,z,r*2,r*2,r*2,spread(0,tau),0,0xbdeda9])
 }
 // On the shaded side small clusters follow the hollows between the
 // roots, leaving some of the hummocks as uninterrupted green.
 for(let i=0;i<278;i++){
    const a=1.39+3.5*(i+spread(0,1))/278,d=spread(71,90)+3.35*cos(14*a)
    const u=d*sin(a),v=d*cos(a),h=spread(.19,.35),c=i%6?0xfffbee:0xc2cfff
    for(let j=0;j<13;j++){
       const x=u+spread(-2.06,2.06),z=v+spread(-1.16,1.16)
       const t=h*spread(.53,1.19),y=at(x,z),phi=spread(0,tau)
       stalks.push([x,y,z,t,t*.8,t,phi,0,0xcceba9])
       if(j<6)flowers.push([x,y,z,t,t,t,phi,0,c])
       else if(j===6)ferns.push([x,y,z,t*2,t*2,t*2,phi,0,0xc1e1b4])
    }
 }
 // Plants in the same drift share a colour, but not their age. Keep
 // the centre in the original local frame so a settling butterfly still
 // finds the anthers when the flower instances are compacted.
 const seed=rng(29036)
 for(const row of flowers){
    const [x,,z,s]=row
    const group=sin(x*1.13+.68*z)+.64*cos(z*2.03-x*.41)
    const size=clamp(seed(.61,1.24)+.174*group,.42,1.31)
    row[3]*=size
    row[5]*=size*seed(.86,1.06)
    row[4]*=seed(.89,1.15)
    row[7]+=seed(-.18,.35)
    row[9]=seed(-.28,.31)
    if(group<-.91)row[8]=s>.22?0xffd3c7:0xffe5c6
    else if(group>1.04)row[8]=z>0?0xffdf92:0xf4dcb5
    else if(group>.59&&x<0)row[8]=0xe4e5ff
 }
 // Pale woodruff catches the light around the resting machines and
 // follows the two banks back to the visitor. Use broken, tilted drifts
 // with a low fringe. Leave the view across the water and the path open.
 const bloom=rng(93755)
 for(const [u,v,w,d,amount] of [
    [-5.7,58.8,2.94,1.24,63],[5.3,59.3,2.56,1.37,49],[-4.9,62.9,1.21,1.94,31],
    [3.6,64.7,1.62,.89,36],[1.76,66.6,.94,1.28,22],[-3.19,67.2,1.88,1.16,43],
    [-2.1,69.2,.98,.81,21],[2.67,70.31,1.86,1.13,32],[1.33,72.17,.73,.84,21],
    [-1.46,72.64,.74,.53,17],[.85,73.89,.48,.77,11]
 ]){
    const hue=bloom()<.6?0xffefc3:0xcccaff
    for(let i=0;i<amount;i++){
       const t=bloom(-1,1),s=bloom(-1,1)*Math.sqrt(1-t*t)
       const [x,,z]=shrine(u+w*(t+.21*s),0,v+d*(s+.34*sin(t*4.186+u)))
       if(distanceToPath(x,z)<.81||bank(x,z)<1.035)continue
       const y=at(x,z),h=bloom(.138,.323)*(1-.39*(s*s+t*t)),a=bloom(0,tau)
       flowers.push([x,y,z,h,h,h,a,bloom(-.29,.19),i%4?0xfffceb:hue,bloom(-.2,.21)])
       if(i%6===1){
          const f=1.58*h
          ferns.push([x,y,z,f,.81*f,f,a,0,0xc3de9d])
       }else stalks.push([x,y,z,1.24*h,.51*h,1.24*h,a,0,0xf1f4b5])
    }
 }
 const dry=rows=>rows.filter(([x,,z])=>bank(x,z)>.99)
 return {
   tufts:instances(group,'sward',shape(0),dry(stalks)),
   flowers:instances(group,'woodruff',shape(1),dry(flowers)),
   ferns:instances(group,'underleaf',fern(),dry(ferns))
 }
}

// The ground colour already carries distant grass. A moving window
// compacts each species into one draw without rerolling a single plant.
// The shader tapers blades before the edge. Allow for both axes of a cell.
export function meadowWindow({tufts,flowers,ferns}){
 const cell=5
 function patch(o,range){
    const mat=o.instanceMatrix,tint=o.instanceColor,n=o.count
    const matrices=mat.array.slice(),colors=tint.array.slice()
    const radius2=(range+cell*.72)**2
    mat.setUsage(T.DynamicDrawUsage)
    tint.setUsage(T.DynamicDrawUsage)
    return (x,z)=>{
       let kept=0
       for(let i=0;i<n;i++){
          const dx=matrices[16*i+12]-x,dz=matrices[16*i+14]-z
          if(dx*dx+dz*dz>radius2)continue
          for(let k=0;k<16;k++)mat.array[16*kept+k]=matrices[16*i+k]
          for(let k=0;k<3;k++)tint.array[3*kept+k]=colors[3*i+k]
          kept++
       }
       o.count=kept
       for(const a of [mat,tint]){
          a.clearUpdateRanges()
          if(kept)a.addUpdateRange(0,a.itemSize*kept)
          a.needsUpdate=true
       }
    }
 }
 const patches=[tufts,flowers,ferns].map(o=>patch(o,sight[o.name]))
 let lastX,lastZ
 return eye=>{
    const x=Math.round(eye.x/cell),z=Math.round(eye.z/cell)
    if(lastX===x&&lastZ===z)return
    lastX=x;lastZ=z
    for(const update of patches)update(x*cell,z*cell)
 }
}
export const sight={sward:22,underleaf:31,woodruff:43}
