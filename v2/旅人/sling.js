import {T,V,unit,lerp,clamp,bell,spow,smooth,tau,spline,table,leather,ink,linen} from './pattern.js'
const {sin,cos,PI,round,max,min}=Math
const divisions=132
export const bagPos=[66.43,272,-13],bagAngles=[.065,1.27,.22,'YXZ']
const pivot=V(62,300,-9),turn=new T.Quaternion().setFromEuler(new T.Euler(...bagAngles))
const end=s=>V(s*25.186,34.4,0).applyQuaternion(turn).add(V(...bagPos)).sub(pivot)
const ends=[end(1),end(-1)]
// Put one cross-section of the leather strap on each small bone. All
// sections share their origin in the pattern so they can be resampled
// along the chest and back without shearing the edge stitching.
export function sling(b){
 b.bone('tape','waist',0,313,0)
 for(let j=0;j<=divisions;j++)b.bone('sling'+j,'waist',0,313,0)
 b.at('tape')
 b.bend((x,y)=>'sling'+round(y-313),()=>1,()=>{
    const width=v=>lerp(3.174,5.23,smooth(.022,.098,min(v,1-v)))*(1.-.444*bell(v*divisions-117,5.46))
    const edge=(u,v,x,rz,z=.0)=>[x+rz*spow(sin(u*tau),.48),313+v*divisions,z]
    b.patch(divisions,24,(u,v)=>{
       const p=edge(u,v,0,width(v),1.384*spow(cos(u*tau),.492))
       return p
    },leather(0x70614d))
    for(let s of [-1,1]){
       b.patch(divisions,7,(u,v)=>edge(u,v,s*width(v)*.961,.54,.67+.69*cos(u*tau)),ink(0x402e27))
       b.patch(divisions,6,(u,v)=>edge(u,v,s*width(v)*.697,.19,1.29+.213*cos(u*tau)),linen(0xb19972))
    }
 })
}
const temp=new T.Matrix4(),across=V(),normal=V(),rot=new T.Quaternion()
function cubic(a,b,c,d,t){
   return a.clone().multiplyScalar((1-t)**3/6)
      .addScaledVector(b,(4-6*t*t+3*t*t*t)/6)
      .addScaledVector(c,(1+3*t+3*t*t-3*t*t*t)/6)
      .addScaledVector(d,t*t*t/6)
}
// Canted cross-sections follow the convex shoulder rather than bridging
// to the outer edge of the arm. Knot values are the station along the
// leather, local roll in degrees and inset in pattern units.
const cant=[
   [26,0,0],
   [31,-2,1.16],
   [33,-4,1.19],
   [35,-6,0.91],
   [38,-12,0.87],
   [40,-16,1.047],
   [43,-21,2.22],
   [47,-29,3.36],
   [52,-34,3.632],
   [55,-35,3.661],
   [58,-33,3.226],
   [60,-32,3.046],
   [63,-33,3.12],
   [67,-36,3.559],
   [70,-33,3.288],
   [73,-26,3.145],
   [75,-23,3.076],
   [77,-21,1.825],
   [80,-13,0.467],
   [83,-6,0.29],
   [85,-3,1.071],
   [87,-2,0.74],
   [90,0,0]
]
export function laySling(n){
 if(!n.tape)return
 const q=n.waist.quaternion.clone().invert(),root=n.pouch
 let [R,F]=ends.map(v=>v.clone().multiply(root.scale).multiplyScalar(unit).applyQuaternion(root.quaternion)
   .add(root.position).sub(n.waist.position).applyQuaternion(q).multiplyScalar(1/unit).add(V(0,313,0)))
 // A bag turned to show the flap can still hang from a taut sash.
 // Separate the resting twist from the amount of weight on the seat.
 const loadAngle=root.rotation.y-(root.userData.claspYaw||0)
 const u=smooth(.29,1.47,loadAngle)
 const orient=v=>v.applyQuaternion(turn).applyQuaternion(root.quaternion).applyQuaternion(q)
 const up=orient(V(0,1,0)),slot=orient(V(0,0,-1))
 const lift=max(0,F.y-298.),rise=max(0,R.y-308.)
 const path=[
   R,R,R.clone().addScaledVector(up,6.194),
   V(lerp(R.x,46.47,.38),315.24+rise*.91,min(-36.43,R.z+2.33)),
   V(44.76-4.53*u,331.35+.58*rise,-36.84-2.57*u),
   V(23.63-3.06*u,350,-39.54),V(.61,382,-40.88),V(-19.46,414,-39.43),V(-32.36,437.62,-31.25),
   V(-36.2,444.46,-24.99),V(-36.73,450.163,-14.84),V(-36.88,449.875,0),V(-36.23,450.196,16.53),
   V(-34,444.51,26.94),V(-29.41,425.32,37.29),V(-17.1,397,40.57),V(0,368,36.37),
   V(20.7,340+.036*lift,37.88),V(28.1,331.8+.24*lift,40.74),V(40.67,318.21+.443*lift,37.38),
   V(54.91+u*3.16,309.28+.746*lift,29.17+2.25*u),
   V(lerp(F.x,62.03+10.74*u,.786),309.382+.948*lift,lerp(F.z,23.931,.757)),
   F.clone().addScaledVector(up,6.981),F,F
 ]
 // The cloth is pulled taut between the buckle and the shoulder
 // when he is upright. Blend into the seated curve under the forearm.
 const foot=smooth(.294,.679,loadAngle)
 // The upper corner rises with his knee when he ducks in the storm.
 // Lay the loose leather over the top of the gusset before the
 // shoulder pulls it taut, preserving the stitched endpoint.
 const high=smooth(314,332,F.y)*(1.-foot)
 path[19].y+=4.72*high
 path[20].y+=9.68*high
 path[20].z+=3.28*high
 path[21].y+=2.4*high
 path[21].z+=3.97*high
 if(foot>0){
   const shift=F.y-290
   path[4].z-=4.28*foot
   path[5].z-=1.35*foot
   path[16].lerp(V(1.23,369.97,36.38),foot)
   path[17].lerp(V(21.7,341.31+.142*shift,38.82),foot)
   path[18].lerp(V(31.56,329.23+.248*shift,40.37),foot)
   // When the knee drives the bag upwards the leather follows
   // the raised gusset. At a walk it runs wider around the belt.
   const slack=root.userData.sling?1-smooth(.08,.632,root.userData.sling[1]+.67*root.userData.sling[0]):1
   path[19].lerp(V(42.82+.85*slack,318.621+.395*shift,36.647+2.119*slack),foot)
   path[20].lerp(V(56.74+.4*slack+.165*(F.x-81),307.53+.577*shift,29.55+1.12*slack),foot)
   const round=slack*smooth(-7,-26,F.z)
   path[21].lerp(V(lerp(F.x,64.06+3.12*round,.692),299.915+.714*shift,lerp(F.z,21.18+3.06*round,.859)),foot)
 }
 // Pass behind the elbow and travel diagonally to the back eyelet.
 if(root.userData.claspYaw){
   path[3].set(R.x*.631+9.24,R.y*.704+108.62,R.z*.52-18.314)
   path[4].set(R.x*.333+10.43,339.82,-40.31)
   path[5].set(13.1,361.8,-40.8)
   // The front span runs diagonally off the waist to the near
   // loop. Keep tension up to the eyelet, even seen edge on.
   path[18].set(32.76,331.75,39.51)
   path[19].set(44.51,321.133,36.24)
   path[20].set(56.21,309.08,27.933)
   path[21].set(lerp(56.77,F.x,.583),lerp(309.33,F.y,.611),lerp(28.13,F.z,.48))
   path[22].lerp(path[21],.112)
   if(root.userData.pullGrip){
      const pull=root.userData.pullGrip
      // The leather pulls taut under the hand first. The free span
      // above the buckle then rolls over the back of the vest.
      const lift=root.userData.slingAir||0
      path[2].add(V(1.04,.83,-1.937).multiplyScalar(lift))
      path[3].add(V(2.37,2.71,-5.397).multiplyScalar(lift))
      path[4].add(V(1.44,1.215,-3.787).multiplyScalar(lift))
      // The bag comes up before the weight leaves the shoulder.
      // Excess length bows out from the jacket instead of folding
      // into a rigid corner level with the top of the gusset.
      const lifted=smooth(309,351,R.y)*smooth(0.,.11,pull)
      const air=smooth(.142,1.262,pull)
      const lag=air*lift
      path[3].add(V(1.94*lifted,4.19*lifted,-5.96*lifted-1.98*lag))
      path[4].add(V(2.15*lifted,14.76*lifted,-9.41*lifted-4.39*lag))
      path[5].add(V(1.81*lifted,6.81*lifted,-5.15*lifted-4.04*lag))
      path[6].add(V(.89*lifted,2.27*lifted,-1.46*lifted-1.22*lag))
      path[17].add(V(.982,1.38,.781).multiplyScalar(pull))
      path[18].add(V(2.672,3.379,1.707).multiplyScalar(pull))
      path[19].add(V(5.43,7.12,2.291).multiplyScalar(pull))
      path[20].add(V(11.42,15.141,5.683).multiplyScalar(pull))
      path[21].add(V(14.397,19.386,5.93).multiplyScalar(pull))
      path[22].add(V(10.24,10.16,2.778).multiplyScalar(pull))
   }
 }
 if(root.userData.sling){
   const [reach,knee]=root.userData.sling
   // As the leather turns the hip, let the free span take up slack at the rear.
   const release=smooth(86,48,R.x)*smooth(-37,-57,R.z)
   const pull=V(R.x*.754+6.71,R.y*.749+350*.251,R.z*.741-10.11)
   path[3].lerp(pull,release)
   path[4].lerp(V(R.x*.401+13.7,R.y*.400+350*.600,min(-40.74,R.z*.396-24.6)),release)
   // Let the front span slide over the raised thigh. Spread the change
   // down the leather and keep the last two stations parallel to the tabs.
   const sag=reach*(1-.62*knee)
   path[17].y+=8*knee+2.3*reach
   path[18].y+=14*knee+3.1*reach
   // The strap rides on the lapel binding when the torso turns
   // over the planted boot. Leave room for the welt under the leather.
   path[18].z+=.142*knee+.361*sag+1.71*(1.-reach)
   path[19].y+=20*knee+3.8*reach
   path[19].z+=.355*knee+.88*sag
   path[20].add(V(2.18*sag-1.044*reach-1.508*knee,32*knee+4*reach,.497*knee+3*reach+.73*sag))
   path[21].add(V(2.7*sag-1.16*reach-1.276*knee,32*knee+3*reach,4.01*sag))
 }
 const points=Array.from({length:divisions+1},(_,i)=>{
    const t=i/divisions*(path.length-1),j=Math.floor(t)
    return cubic(path[max(0,j-1)],path[j],path[min(path.length-1,j+1)],path[min(path.length-1,j+2)],t-j)
 })
 // Relax the free ends without changing the support across the jacket.
 for(let k=0;k<10;k++){
    const copy=points.slice()
    for(let i=1;i<25;i++){
       for(const j of [i,divisions-i]){
          const z=copy[j-1].clone().lerp(copy[j+1],.5)
          points[j]=copy[j].clone().lerp(z,.549*smooth(25,15,i)*smooth(0,5,i))
       }
    }
 }
 // Unroll each end around its brass pin. Keep the first stations
 // straight so the inner rail cannot cut back through the sewn return.
 for(const j of [0,divisions]){
    const sign=j?-1:1,pin=points[j]
    const outer=orient(V(sign,0,0))
    for(let i=1;i<21;i++){
       const pt=points[j+sign*i],len=pt.distanceTo(pin)
       const reach=len+.243*i*smooth(8.5,2.5,i)
       pt.lerp(pin.clone().addScaledVector(up,reach),smooth(10.95,3.1,i))
       const v=pt.clone().sub(pin),height=v.dot(up),d=v.dot(outer)
       const safe=.843*smooth(1.51,4.34,height)*smooth(10.2,5.11,height)*smooth(13.,5.24,Math.abs(v.dot(slot)))
       pt.addScaledVector(outer,Math.max(0,safe-d)*smooth(19,13,i)*smooth(.315,2.47,safe+height)*smooth(13.61,7.7,height))
    }
 }
 // Straighten the short length of folded leather inside the grip.
 if(root.userData.snug){
    const anchor=points[117].clone(),axis=points[119].clone().sub(points[115]).multiplyScalar(.25)
    for(let j=111;j<=123;j++)
       points[j].lerp(anchor.clone().addScaledVector(axis,j-117),root.userData.snug*smooth(6.9,2.97,Math.abs(j-117)))
 }
 // Rotate the ribbon outwards from the shoulder. Using one independent
 // projected axis for every link makes the leather flip as the bag rises.
 const axis=points.map((p,j)=>points[min(divisions,j+1)].clone().sub(points[max(0,j-1)]).normalize())
 const middle=Math.round(.46*divisions)
 const acrossAt=[]
 acrossAt[middle]=V(-1,0,0).addScaledVector(axis[middle],axis[middle].x).normalize()
 for(let dir of [-1,1]){
    const step=dir<0?-1:1,limit=dir<0?0:divisions
    for(let j=middle+step;j>=0&&j<=divisions;j+=step){
       const before=j-step
       rot.setFromUnitVectors(axis[before],axis[j])
       let ribbon=acrossAt[before].clone().applyQuaternion(rot)
       const v=j/divisions
       const cloth=smooth(.118,.21,v)*smooth(.883,.755,v)
       ribbon.lerp(V(-1,0,0),.373*cloth)
       ribbon.addScaledVector(axis[j],-ribbon.dot(axis[j])).normalize()
       acrossAt[j]=ribbon
    }
    const end=axis[limit],from=acrossAt[limit]
    const to=slot.clone().addScaledVector(end,-slot.dot(end)).normalize()
    const twist=Math.atan2(end.dot(V().crossVectors(from,to)),from.dot(to))
    for(let i=0;i<=34;i++){
       let j=limit-i*step
       acrossAt[j].applyAxisAngle(axis[j],twist*smooth(33,1.7,i))
    }
 }
 for(let j=0;j<=divisions;j++){
    const id=n['sling'+j],tangent=axis[j]
    normal.crossVectors(acrossAt[j],tangent).normalize()
    if(j>cant[0][0]&&j<cant[cant.length-1][0]){
       const [,roll,inset]=table(cant,j)
       points[j].addScaledVector(normal,-inset)
       acrossAt[j].applyAxisAngle(tangent,-roll*PI/180)
       normal.crossVectors(acrossAt[j],tangent).normalize()
    }
    across.crossVectors(tangent,normal).normalize()
    id.quaternion.setFromRotationMatrix(temp.makeBasis(across,tangent,normal))
    id.position.copy(points[j]);id.position.y-=313
    id.position.addScaledVector(tangent,-j).multiplyScalar(unit)
 }
}
