import {both,V,clamp,lerp,bell,spow,smooth,tau,table,spline,offset,mirror,hz,ink,skin,hair,linen,leather} from './pattern.js'
const {sin,cos,PI,abs,hypot,max,min,sqrt}=Math
const umber=0x321e20
export function portraitHead(b,boy,h){
 const hue=boy?0xfbd1a5:0xfbd9b9,face=hz(hue,boy?12:11),dermis=skin(hue)
 b.bone('head','neck',0,h+26,0)
 const shape=[
   [.01,.37,.7,29.87],[.21,3.15,3.62,29.72],[1.57,6.49,7.69,28.48],[4,11.72,13.06,24.67],[9,19.47,21.31,17.61],
   [15,26.38,29.31,11.84],[21,30.69,33.64,9.09],[28,34.2,37.43,6.62],[34,36.1,39.6,4],
   [43,37.26,41.42,1.84],[50,38.8,42.9,1.36],[59,40.2,44.8,.76],[68,40,45.3,-.3],
   [79,36.6,42,-.4],[90,30.6,33,.8],[97,23,24.4,1],[103,10,10.7,1],[104,.02,.02,1]]
 for(let r of shape){
   if(boy){r[1]*=1.014+.104*bell(r[0]-10,9.21);r[2]*=1.026;r[0]*=1.034}
   else r[1]*=1.-.0174*bell(r[0]-27,22.)
   // Widen the very bottom gradually into the jaw, leaving the cheeks in place.
   const base=r[0],tip=smooth(0,3.5,base)
   r[1]+=(boy?1.43:1.916)*bell(base-6,12.17)*(.63*smooth(0,1.,base)+.37*tip)
   r[0]+=h+(boy?1.21:3.07)*smooth(23,0,r[0])
 }
 b.loft(shape,face,128,4,(a,y)=>.96-.07*bell(y-h-40,24),([x,y,z],a)=>{
    let t=y-h-(boy?1.72:0),u=abs(x)
    if(cos(a)>.04){
       z+=bell(x,boy?5.21:4.93)*((boy?6.27:6.089)*bell(t-32.68,boy?4.682:4.414)+(boy?2.19:1.68)*bell(t-38.7,7.273))
        +bell(x,7.46)*.84*bell(t-29.6,2.37)
        +bell(x,7.36)*((boy?1.57:1.21)*bell(t-20.14,3.12)+(boy?1.41:1.06)*bell(t-16.15,2.11)
           -.223*bell(t-12.63,1.99)-.321*bell(t-24.51,2.176)+.873*bell(t-7.72,4.04))
        +bell(u-22,10)*1.52*bell(t-32,7.9)-bell(u-18.2,10)*.57*bell(t-43,6)
    }
    // Lift the angle of the mandible into the earlobe. Keep the tip
    // rounded from below, and carry the fullness into the far cheek.
    if(!boy)z+=.147*bell(t-31.,2.98)*bell(x,3.11)
    // The chin is shorter in depth than the bottom lip. Roll into the
    // underside of the jaw and round the corner as it turns to profile.
    z-=smooth(17,36,z)*(1-smooth(2,19,t))*(boy?1.076:.919)
    y-=smooth(18,32,z)*bell(t-4,6.55)*(boy?.18:.137)
    y+=.341*(1-smooth(0,14,t))*smooth(5,21,u)
    y+=smooth(34,4,z)*bell(t-9.7,13.6)*(boy?3.94:3.128)*(.84+.16*bell(u-21,8))
    return [x,y,z]
 })
 // Rounded pinna with a helix, lobe and recessed concha.
 for(let s of both){
   b.place([s*(boy?38.04:36.63),h+(boy?37.98:37.06),boy?-1.79:-3.04],[.154,s*(boy?1.04:.829),-s*(boy?.593:.425)],()=>{
     b.ball(0,0,0,boy?9.88:9.36,boy?13.68:12.86,5.21,dermis,null,38,24)
     b.ball(s*.85,1,3.09,5.96,8.41,2.31,skin(0xeaa586),null,20,14)
     b.ball(-s*.74,-3.319,4.61,2.73,4.39,1.39,dermis,null,28,16)
     b.stroke(mirror(s,[[-3.7,3.6,3,.08],[-1.8,7.1,3.53,1.1],[2.1,8.35,3.47,1.18],[5.48,4.8,3.28,.87],[5.23,.6,3.42,.11]]),1.56,dermis)
     b.cut(mirror(s,[[4.38,2.48,5.01],[3.135,4.81,5.31],[.22,4.998,5.43],[-1.17,1.57,5.79],[.34,-1.15,5.91],[1.64,-2.757,5.57]]),.53,0x6d362c)
   })
 }
 const scalpStart=b.parts.length
 scalp(b,boy,h)
 const scalpEnd=b.parts.length
 if(!boy){
    for(let {g} of b.parts.slice(scalpStart,scalpEnd)){
       const v=g.attributes.position
       for(let i=0;i<v.count;i++){
          const x=v.getX(i),y=v.getY(i)-h,z=v.getZ(i)
          const crown=smooth(78,98,y)*(1.-smooth(105,112,y))
          const part=bell(x-4,6.)*smooth(95,115,y)
          const sweep=bell(y-64.3,10.)*smooth(36,52,z)
          const slope=smooth(21.,33.,z)*smooth(79.,98.,y)
          v.setXYZ(i,x*(1.-.086*crown+.077*smooth(104,110,y)),h+y-1.68*part-3.79*slope,z+1.389*sweep-.427*slope)
       }
       g.computeVertexNormals()
    }
    plaits(b,h)
 }
 else{
    // Tuck the outer tips under the tilted hatband. Locks below the band
    // keep their silhouette and the short, uncombed temple wisps.
    for(let {g} of b.parts.slice(scalpStart)){
       let pts=g.attributes.position
       for(let i=0;i<pts.count;i++){
          let x=pts.getX(i),y=pts.getY(i),z=pts.getZ(i)+3.2
          let a=Math.atan2(x/49,z/57.3)
          let lower=512.9+18.62*cos(a)-.911*sin(a)*cos(a*2)+8.821*smooth(5,-39,z)
          let rr=hypot(x/45.3,(z-2.77)/(z>0?54.31:47.3))
          const near=smooth(lower-4.25,lower-.38,y)
          const inside=smooth(lower+1.,lower+15.,y),rear=smooth(3,-31,z)
          let f=lerp(1.,1./max(1.,rr),near)*(1.-inside*(.116+.21*rear))
          let tuck=(1-smooth(lower-13,lower-.42,y))*rear
          const turn=smooth(-6,-26,z)*(1.-smooth(lower-4.,lower+.71,y))
          const side=smooth(25,39,abs(x))*smooth(461,501,y)
          const brush=bell(y-521,9.88)*smooth(35,49,z)
          pts.setXYZ(i,x*f*(1.+.039*turn*side),y-.22*inside*max(0,y-528)-1.276*turn,(z-2.77)*f-.43+5.44*tuck+.48*turn+2.227*brush)
       }
       g.computeVertexNormals()
    }
 }
 if(boy){
   // The short layers touching the back of the collar turn up when the
   // pilot looks overhead. Leave their roots and the cap on the skull.
   b.bone('nape','head',0,h+31.53,-5.77).at('head')
   for(const piece of b.parts.slice(scalpStart,scalpEnd))if(!piece.deform){
     piece.deform={to:'nape',weight:(_,y,z)=>smooth(h+38.6,h+16.78,y)*smooth(-4.1,-18.22,z)}
   }
 }
 // Both the cap of hair and its engraved strokes pass behind the ear.
 // Use the same continuous hollow for the fine strokes and the broad locks.
 for(let {g} of b.parts.slice(scalpStart,scalpEnd)){
    const a=g.attributes.position
    let changed=false
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i)-h,z=a.getZ(i)
      if(abs(x)<30||abs(z)>29||y>67)continue
      const v=y-(boy?37.98:37.06),u=z+(boy?1.79:3.04)
      const d=hypot((u+.268*v)/(boy?10.88:9.72),v/(boy?14.56:13.15))
      if(d>1.48)continue
      a.setX(i,x-Math.sign(x)*max(0,abs(x)-33.21)*smooth(1.48,.813,d))
      changed=true
    }
    if(changed)g.computeVertexNormals()
 }
 if(boy)windLocks(b,h)
}
// These locks emerge from below the band. Their short overhanging tips
// turn behind the pinna instead of passing through the carved ear hollow.
function windLocks(b,h){
 const layers=[
   [[34,60,-14,.061],[39.31,56.61,-14,1.22],[43.56,52.61,-14.61,1.685],[48.42,50.31,-12.49,.887],[54.71,45.712,-10.53,.014]],
   [[31,57,-15,.212],[37.78,50.21,-17,1.174],[42.14,47.29,-17.43,1.37],[45.7,42.97,-17.32,.771],[48.96,34.62,-15.12,.011]],
   [[12,49,-33,.152],[14.56,41.17,-39.31,1.32],[15.42,35.31,-43.38,1.04],[15.81,33.54,-45.78,.592],[13.73,31.46,-53.12,.013]],
   [[18.35,45,-33,.41],[19.21,37.66,-38.64,1.15],[19.17,32.32,-40.56,1.16],[20.74,27.81,-41.17,.917],[21.36,21.36,-43.27,.013]],
   [[28,49,-21,.172],[32.12,42.38,-28.14,.891],[34.29,37.46,-29.28,1.42],[35.62,30.23,-28.04,.664],[38.77,26.51,-32.26,.017]],
   [[23,54,-23,.081],[26.81,47.72,-31.46,.852],[27.52,42.128,-35.41,1.18],[29.263,37.63,-38.27,.713],[32.191,36.91,-44.891,.013]]
 ]
 for(const s of both)for(const [i,pts] of layers.entries()){
    const strand=pts.map(([x,y,z,r],j)=>[x*s,h+y+s*(.821*sin(i*4+j)+.137*j),z-.376*s*sin(j+i*2.73),r])
    b.stroke(strand,[3.471,3.91,3.862,4.17,3.17,3.21][i],hz(i%2?0x563629:0x5a3b2c,4.019),{plane:i>1?[s*.886,.067,-.45]:[s*.34,.04,1],depth:i<=1?.72:.867,n:21,steps:37})
 }
}
// Successive locks originate inside the crown. Each one tapers to its own
// overhanging tip, with the parting deliberately offset to the right.
function scalp(b,boy,h){
 const base=hair(boy?0x563629:0x4c352a),mid=hair(boy?0x62422f:0x52382e),shadow=hair(0x311c1c)
 const w=boy?47.28:45.79,depth=boy?51.27:49.63,cz=boy?-.72:-.316
 // A continuous scalloped nape under the pilot's cap. The smaller locks
 // share the same lower edge, including the two tufts behind the ear.
 const tooth=a=>abs(sin((a-PI)*11.27+.456*sin(a*3.17)-.486*cos(a*5.61)+.27*sin(10*a)))
 const shortHair=a=>{
    const v=cos(a),arc=abs(PI-a)
    const neck=9.521+11.31*arc*arc+.511*sin(11*a)+.473*sin(7*a)
    return lerp(neck+powTooth(a)*(.762+.147*bell(arc,.396)),75,smooth(-.341,.263,v))
 }
 const powTooth=a=>Math.pow(tooth(a),.754)*(5.71+1.631*sin(4.11*a)+1.031*cos(7.22*a))
 const lower=a=>{
    if(boy)return shortHair(a)
    const r=abs(PI-a),w=bell(r-.48,.593)
    // A V at the parting and a scalloped edge behind the two ears.
    const nape=17.611-.267*r+.718*cos(4*a)-w*(4.24+.624*sin(17*a)+.427*cos(29*a)+.342*sin(39*a))-1.582*bell(r-.381,.207)+2.293*bell(r,.212)
    const bangs=69.167+2.196*cos(5*a+.7)+1.12*sin(13*a)+.723*cos(21*a)+4.93*bell((a>PI?a-tau:a)-.233,.281)
    return lerp(nape,bangs,smooth(-.32,.628,cos(a)))
 }
 function cap(a,t){
    let y=lerp(lower(a),boy?111:113.12,t)
    let rr=sqrt(max(0,1-((y-61)/(boy?50.01:52.13))**2))
    if(boy&&y<63){
       const roll=table([[6,.514],[12,.64],[22,.786],[31,.884],[46,.959],[63,.999]],y)[1]
       rr=lerp(roll,rr,smooth(41,63,y))
    }
    let furrow=(1.05*sin(7*a+1.82*t)+.54*sin(12*a+3.4*t)+.16*sin(27*a-.45*t))*(boy?1.:1.-.68*smooth(.66,.931,t))
    const atCrown=a>PI?a-tau:a
    let gap=bell(atCrown-.219-.24*t,.044+.064*t)+.637*bell(a-PI-.017*cos(7*t),.072)
    if(boy){
       const twirl=a+.016*sin(2.7*a+5*t)+.04*sin(6*t)
       furrow=lerp(.633*sin(8*twirl)+1.23*sin(17*twirl+1.23)+.419*sin(39*twirl-.721),furrow,smooth(.081,.267,t))
       gap=.23+tooth(a)**4*1.436*(1.-smooth(0,.182,t))
    }
    if(!boy&&cos(a)<0){
       let r=abs(PI-a),q=y+7.8*r+18.32*r*r+2.6*sin(4.15*r+t*1.26)+2.91*sin(5.2*t+3.2*r)+2.61*sin(3.28*a-.749*t)
       let relief=.414*sin(.261*q)+.111*cos(.483*q)+.09*cos(.771*q)
       furrow=lerp(furrow,relief,smooth(1.55,.71,r))
    }
    if(!boy){
       let r=abs(a-PI),u=y+52.56*(r-1.079)+2.721*sin(6*r+1.9*t)
       let relief=.626*sin(.392*u)+.187*cos(.692*u+.762*t*t)+.087*sin(.849*u)
       let weight=smooth(.702,1.48,r)*smooth(2.385,1.762,r)
       furrow=lerp(furrow,relief,.947*weight)
       gap+=.667*bell(a-PI-.008*sin(16*t),.071)*smooth(.05,.362,t)+1.934*bell(a-PI,.57)*bell(y-41,16.6)
    }
    let part=boy?0:12.281*bell(atCrown-.234,.201)*smooth(.34,.04,t)-.755*bell(a-PI,.413)*smooth(.685,.961,t)+(1.619*bell(atCrown-.77,.604)+1.733*bell(atCrown+.882,.457))*smooth(.544,.795,t)*(1.-smooth(.852,.969,t))
    // The gathered hair draws the scalp out toward the first crossing.
    // Give the surface and the ink lines exactly the same volume here.
    const root=boy?0:bell(abs(a-PI)-.841,.423)*bell(y-21.19,13.73)
    return [(w+furrow-gap+(boy?0:-.79*bell(y-38,15)+1.419*bell(y-93,15)))*rr*sin(a)+6.991*root*sin(a),h+y+part*(boy?1.:1.-.523*smooth(.653,.951,t)),
            (depth+furrow-1.07*gap-(boy?0:1.681*bell(y-74,25.1)))*rr*cos(a)+cz-9.182*root]
 }
 b.patch(93,boy?288:260,capUV,base)
 b.ball(0,h+(boy?107.61:109.383),cz,13.96,3.657,14.28,base,null,40,11)
 function capUV(u,v){return cap(u*tau,v)}
 {
   // Turn the hairline under instead of leaving a paper-thin edge.
   b.patch(6,288,(u,v)=>{
      const [x,y,z]=cap(u*tau,0),k=1-v
      return [x*(1-.387*k),y+4.27*k,z*(1-.661*k)]
   },base)
   if(boy)for(let m=-8;m<=8;m++){
      const a=PI+m*.14+.024*cos(m*4.6)
      const start=19.23+6.74*abs(a-PI)+2.41*sin(m*3.4)+1.63*cos(m)
      const path=b.edge(v=>{
         const dir=a+Math.sign(m)*(.097*v+.033*sin(v*4.117))+.0151*v*sin(8.1*m)
         const y=lerp(start,max(35.42+3.61*sin(m*6.14),start+7),v)
         const p=cap(dir,clamp((y-lower(dir))/(111-lower(dir))))
         return offset(p,.274*sin(dir),0,.274*cos(dir))
      },0,1,19)
      if(m%4!==3)b.stroke(path,t=>(1.167+.56*sin(m*3.67))*sin(PI*t)**.552,hz(m%3?0x593829:0x6a462d,5.19),{n:8,steps:22,plane:[sin(a),0,cos(a)],depth:.294})
   }
 }
 if(!boy){
   // Braid the two sides into the centre part. Each stroke is displaced
   // on the scalp, with tapered ends and the same coordinates as the cap.
   const at=(a,y,d=0)=>{
     let p=cap(a,clamp((y-lower(a))/(113.12-lower(a))))
     return offset(p,d*sin(a),d*(y-60)*.014,d*cos(a))
   }
   const paint=(sample,r,c,n=35)=>{
      let path=b.edge(t=>sample(t,.296),0,1,n)
      if(c>0x584033)b.stroke(path,t=>r*(.036+.964*sin(PI*t)**.63),hz(c,5.19),{n:6,steps:n+2})
      else b.cut(path,r,c,{n:6,steps:n+2})
   }
   paint((u,d)=>at(PI-.015*sin(u*12.76)-.009*u,16.41+94.73*u,d),.427,0x311f1d,66)
   for(const [lo,hi] of [[63.4,75.24],[77.3,86.2],[89.24,104.41],[105.3,110.12]]){
     paint((u,d)=>at(PI+.017*sin(u*3.4+hi)-.003*u,lerp(lo,hi,u),d+.153),.403,0x936750,28)
   }
   for(const s of both){
     const arc=(x,y,d)=>at(PI-s*x,y,d)
     paint((u,d)=>arc(.058+.014*Math.cos(16*u),53.13+3.32*s+9*s*u+40.74*u,d),.281,0x765343)
     // The hair over the occiput gathers into each plait in three
     // overlapping sweeps. Follow the curvature of the head so the
     // highlight can be read in both profile and silhouette.
     for(let i=0;i<3;i++){
        const pull=(t,d)=>{
          const arcAt=.026+.009*s+(.757+.107*i)*t+.053*sin(t*PI)
          const height=17.74+7.314*i+s*.671+(5.33-6.04*i)*t*t-4.071*sin(t*PI-.26*i)+.851*sin(3.078*t+i*.63)
          return arc(arcAt,height,d)
        }
        const strand=b.edge(t=>pull(t,-.203),0,1,41)
        b.stroke(strand,t=>(2.634+.388*i)*(.017+.983*sin(PI*t)**.71),hair(i===1?0x43291f:0x462d23),
             {n:14,steps:42,depth:.316,plane:[.416*s,.02,-1]})
        paint((t,d)=>pull(.24+.631*t,d+(.427+.118*i)*sin(PI*(.24+.631*t))),.243,0x35201c,44)
        paint((t,d)=>pull(.311+.257*t+.039*s,d+(.468+.141*i)*sin(PI*(.311+.257*t+.039*s))),.261,0x6c4a37,26)
     }
     const low=[20.2,23.58,24.13,19.82,32.3,54.7,31.98]
     const high=[27.89,37.85,57.78,73.72,107.6,110.63,84.81]
     for(let i=0;i<7;i++){
        const phase=.034*s*sin(i*5.34)
        const along=(v,d)=>{
           let a=.069+.018*cos(7*v+i)+phase+[.656,.819,.835,.949,1.26,1.416,1.81][i]*v
           let y=lerp(high[i]+s*2.72,low[i]-s*1.98,v**(1.661+.671*sin(i)))+sin(v*PI)*(3.41-i*.851)+s*1.83*sin(5*v+i)
           return arc(a,y,d)
        }
        const [start,stop]=[[.062,.991],[.041,.928],[.349,.903],[.113,.846],[.552,.854],[.129,.373],[.61,.961]][i]
        paint((t,d)=>along(lerp(start,stop,t),d),[.315,.339,.366,.385,.32,.31,.293][i],i<3?0x35231e:0x362320)
        if(i===3)paint((t,d)=>{
            let pt=along(lerp(.284,.661,t),d)
            const a=PI-s*(.287+.473*t)
            return offset(pt,.167*sin(a),1.,.467*cos(a))
        },.277,0x664939)
     }
     // Curved flyaway marks below the temple, converging toward the braid.
     for(let j=0;j<3;j++){
       paint((t,d)=>{
         let x=1.649-.649*t+.274*j+.041*s-.136*t*j
         let y=75.716+2.13*s+2.613*j-(42.4-j*7.81)*t**(1.124+.332*j)
         return arc(x,y,d)
       },[.434,.327,.204][j],0x31201b,52)
     }
     // The highlights follow the sweep into the plait. Layer broader
     // strokes in pairs so a turned temple keeps its continuous contour.
     for(let j=0;j<6;j++){
       const center=1.063+.313*Math.floor(j/2)+.105*(j%2)+.038*s
       const k=sin(4.679*j+s*.646),y=83.7+.99*k+2.47*(j%2)
       paint((f,d)=>arc(center+.418*(.5-f)+.019*sin(4*f+j),
          y-(f-.5)*(10.1+1.73*k)+1.76*sin(PI*f),d),.683+.371*(k*.5+.5),
          j%2?0x593b2e:0x5e3e2d,18)
     }
     for(let j=0;j<6;j++){
       let m=.249+.103*j+.0195*s,drift=sin(j*.861+2.21*s)
       const path=(t,d)=>arc(m+.123*(t-.5)*(.88+.45*drift),82.39+s*1.79+2.136*drift-(6.376+drift*2.104)*(t-.5),d)
       paint(path,.847+.477*drift,j%3===0?0x936952:0x785540,24)
     }
     // Slender hair at the parting and a pair of short wisps at the temple.
     paint((t,d)=>arc(.29+.478*t,106.61-10.18*t*t+1.014*sin(t*3.43),d),.363,0x2a1a17)
   }
 }else{
   for(let s of both){
      const locks=[
        [[32,54,-25,.31],[34.17,48.42,-27.11,1.13],[33.74,42.64,-32.83,1.16],[31.44,36.11,-38.83,.883],[29.72,25.44,-43.89,.012]],
        [[24.4,43.8,-24,.31],[27.42,30.21,-29.92,1.27],[28.94,21.94,-21.981,.784],[33.881,15.121,-15.781,.011]],
        [[19.17,31.3,-25.41,.46],[19.83,22.43,-29.06,1.14],[15.52,15.24,-28.18,.703],[17.13,10.891,-35.649,.012]],
        [[31.08,43.9,-21.73,.24],[35.76,36.86,-25.32,1.12],[36.95,28.93,-29.23,.62],[36.897,22.49,-35.41,.013]],
        [[32.44,54.76,-16,.14],[39.26,43.18,-16.41,.821],[39.51,33.42,-15.76,.731],[40.74,25.53,-18.45,.016]],
        [[30.41,42.61,-19.77,.24],[33.29,30.16,-20.47,1.1],[32.14,24.08,-18.79,.713],[34.087,17.61,-16.594,.012]],
      ]
      for(const [j,lock] of locks.entries()){
         const i=j+2
         b.stroke(lock.map(([x,y,z,r])=>[s*x,y+h+(s*(.79+.667*sin(i*3.47))+i*.122),z,r]),i===3?5.193:4.38,i%2?mid:base,
              {n:18,steps:31,depth:.463,plane:[s*.528,0,-1]})
      }
   }
 }
 // The hairline turns around the pinna, then meets the temple lock
 // at a narrow point. The tucked-in base is continuous in profile.
 for(let side of both){
   const temple=boy?
   [[33.25,64,14,.2],[37.68,55.35,10.34,.969],[39.81,45.62,8.29,.746],[37.57,34.47,12.28,.019]]:
   [[35.71,66,13,.32],[39.37,55.91,10.04,1.204],[38.62,46.18,7.64,.749],[36.56,36.16,8.97,.016]]
   b.stroke(temple.map(([x,y,z,r])=>[side*x,y+h,z,r]),7.57,base,{plane:[side,.12,.33],n:22,steps:35,depth:.711})
 }
 const bangs=boy?[
 [[-4,97,35,.1],[-26,79,38,1.14],[-37,61,21,1.22],[-35.87,40.12,8.01,.017]],
 [[-2,93,42,.15],[-18,79,44,1.4],[-27.39,69,37.031,.917],[-32.23,56.39,34.39,.02]],
 [[-14,93,36,.12],[-16,79,43,.78],[-14.94,69,47,.87],[-9.31,58.62,48.64,.017]],
 [[-15,99,35,.1],[-10,82,46,1.14],[-2.82,69,49,1.19],[4.63,53.16,49.84,.017]],
 [[-8,99,35,.1],[-1,81,47,1.22],[8.65,69,47,.986],[13.75,60.58,46.91,.011]],
 [[-1,95,37,.03],[14,82,46,1.33],[24.46,69.37,39.12,1.183],[32.36,56.48,34.29,.02]],
 [[5,94,31,.1],[27,79,37,1.52],[36,62,22,1.33],[34.72,39.71,9.46,.02]],
 [[14,88,35,.107],[23.83,71.74,36.26,.825],[27.05,64.91,41.64,.917],[29.74,60.33,46.03,.771],[30.747,56.78,47.911,.013]]
 ]:[
 [[11,106,22,.02],[-16,98,35,1.31],[-37,85,31,1.23],[-47.69,69,23,.56],[-50.8,52.32,19.7,.002]],
 [[10,108,24,.1],[-24,95,35,1.31],[-40,75,28,1.11],[-42,56,14.37,1.244],[-35.47,33.41,5.71,.019]],
 [[10,110,21,.06],[-15,99,39,1.41],[-30.57,81,39,1.33],[-35,65,33,.971],[-32.61,51.91,29.63,.021]],
 [[11,110,20,.04],[-5,101,36,1.22],[-21,84,46,1.29],[-27.41,67.1,42,.893],[-23.46,57.78,38.41,.013]],
 [[11,109,20,.04],[1,97,38,1.27],[-9,85,47.88,1.2],[-15.78,69.53,47.05,.982],[-16.68,58.244,43.23,.014]],
 [[11,110,19,.01],[9,98,37,1.18],[5.34,83,50,1.37],[-2.41,68,51.64,.857],[-8.163,55.24,46.64,.018]],
 [[12,110,20,.01],[14,97,35,.96],[12,84,47,1.12],[10.84,73.88,51.35,.557],[8.571,65.79,53.9,.399],[3.03,60.38,54.41,.011]],
 [[13,109,20,.02],[19,98,34,1.21],[21.36,85,42.7,1.17],[20.87,69.5,45,.803],[27.66,57.97,39.636,.019]],
 [[14,111,17,.02],[28,94,31,1.39],[32,81,37,1.1],[31,67,35,.987],[32.13,53.36,28.3,.018]],
 [[14,110,18,.1],[33,92,25,1.47],[40,71,27,1.27],[41,57,16.51,1.22],[35.61,35.23,6.17,.02]]
 ]
 for(const [j,arr] of bangs.entries()){
   // Lock IDs are also animation channels. The pilot keeps five springy
   // strands (2 to 6) between the temple locks and one fixed parting.
   const i=boy?(j<7?j+1:9):j
   let v=arr.map(([x,y,z,r])=>[x,y+h+(boy?-.64:1.34)*bell(y-65,11),z+(boy?1.88:.35)*bell(z-41,10)+(boy?2.9:1.58)*bell(y-72,17),r])
   if(!boy){v[0][1]-=4.71;v[0][2]-=6.72;v[1][1]-=.88;v[1][2]-=.91}
   let plane=[Math.sign(arr.at(-1)[0])*.17,0,1]
   if(boy&&i>=9)plane=[1,0,.27]
   if(boy&&i===4){v.at(-2)[0]-=2.22;v.at(-1)[2]+=2.963;v.at(-1)[1]-=1.41}
   if(boy&&i===5){v.at(-2)[0]-=3.28;v.at(-1)[0]-=1.42}
   if(boy&&i>=2&&i<=6){
      const a=v.at(-2),z=v.at(-1)
      const curl=[-.947,1.08,1.721,1.16,-1.21][i-2]
      // Sweep out from under the band, then hook each point back
      // across the brow with a different radius.
      v.splice(-1,0,[lerp(a[0],z[0],.593)+curl,lerp(a[1],z[1],.557),lerp(a[2],z[2],.627)+1.896,z[3]+.556])
   }
   if(boy)for(let pt of v){let t=smooth(525,535,pt[1]);pt[0]*=1-.105*t;pt[2]-=4.13*t}
   if(!boy&&i>=3&&i<=6){let p=v.at(-1);p[0]-=i===6?2.39:i===4?2.04:3.23;p[1]-=i===5?-.74:.727}
   if(!boy&&i===4)v.at(-2)[0]-=1.56
   if(!boy){
     // The reference fringe sweeps in one direction to the right part.
     // Ease the raised front locks into a shallow arc in profile.
     for(const [k,pt] of v.entries()){
       const t=k/(v.length-1)
       pt[2]+=.531*bell(t-.531,.231)+.781*smooth(.794,1,t)
       pt[1]+=(1.68+.642*sin(i*1.51))*bell(t-.267,.241)
       pt[3]*=1-(i===6?.272:.161+.113*cos(i*2.18))*smooth(.56,1,t)
       if(i>=2&&i<=8){
          pt[0]+=1.871*sin(i*1.749)*bell(t-.787,.184)
          pt[2]+=.937*sin(2.19*i+.17)*bell(t-.718,.174)
       }
       if(i>1&&i<8)pt[0]-=.69*smooth(.37,.86,t)*(i>5?.37:1.)
       if(i===7||i===8){pt[0]+=.619*bell(t-.667,.272);pt[1]-=1.737*smooth(.58,1,t)}
       if(i===3||i===4||i===6)pt[0]-=t*t*.886
       if(i>=3&&i<=8)pt[0]+=1.997*bell(t-.714,.159)*(i<=6?1.:-.7)
       if(i>=2&&i<=8)pt[3]*=1.-.138*smooth(.573,.867,t)
       if(i===1||i===9)pt[1]+=1.876*smooth(.699,1.,t)
     }
   }
   if(!boy&&i===0){v.at(-2)[0]-=.87;v.at(-1)[0]-=1.02}
   if(!boy&&i===8)v.at(-1)[0]+=1.632
   const lockStart=b.parts.length
   const lock=b.stroke(v,t=>(boy?(i>=9?4.96:6.42):6.41)*(1.-(boy?.372:.298)*smooth(.617,1.,t)),i%3===2?mid:base,{plane,depth:boy?.471:.351,steps:46,n:22})
   if(!boy){
     // A broken band of reflected skylight follows the curvature of each lock.
     if(i!==0&&i!==9)for(let j=0;j<(i%3===0?1:2);j++){
        // Interpolate the same two triangles as the strand. From the
        // side these tapered strokes remain flush with the moving head.
        const {position,normal}=lock.attributes
        const base=.346+.038*sin(i*2.59+j)+.04*(i%4===2?1:0)
        b.patch(33,5,(across,f)=>{
          const V0=46*(base+(.137+.042*cos(i*5.98+j))*f)
          const mid=(j?.766:-.723)+.236*sin(i*6.65)+.489*(f-.5)
          const width=(.652+.233*cos(i*2+j))*Math.pow(.001+sin(PI*f),.743)
          const U0=22+mid+(across*2.-1.)*width
          const ix=Math.floor(U0),iy=Math.floor(V0),r=U0-ix,t=V0-iy,a=iy*22+ix%22,b0=iy*22+(ix+1)%22
          const P=V(),N=V()
          for(let [k,w] of [[a,1-max(r,t)],[b0+22,min(r,t)],[r>t?b0:a+22,abs(r-t)]]){
             P.addScaledVector(V().fromBufferAttribute(position,k),w)
             N.addScaledVector(V().fromBufferAttribute(normal,k),w)
          }
          return P.addScaledVector(N.normalize(),N.z<0?-.061:.061)
        },ink(j?0x87624c:0x946f58),false)
     }
   }
   // Keep the roots on the head. The ends carry the same low-amplitude
   // bend as the highlights and the moving outline, even in profile.
   if(i>=2&&i<=(boy?6:8)){
      const tip=v.at(-1),hinge=v.at(-3),key='lock'+i
      b.bone(key,'head',...hinge.slice(0,3)).at('head')
      for(const piece of b.parts.slice(lockStart))piece.deform={to:key,weight:(_,y)=>smooth(hinge[1]-1.9,tip[1]+.66,y)}
   }
 }
}
function plaits(b,h){
 const browns=[0x5c3e30,0x50352b,0x5b4033]
 // Three continuously interleaved strands trace a figure of eight: at
 // each crossing the sign of the depth alternates. Flexible every 14 units.
 for(let s of both){
    const center=v=>[s*(29.41+12.32*smooth(0,.86,v)+.868*sin(8.8*v+.28*s)-4.76*(1-smooth(0,.165,v))),h+27.19-(80.19+.616*s)*v,-22.41-25.32*smooth(-.021,.6,v)+1.622*sin(6*v+.389*s)-5.61*bell(v-.136,.129)+4.72*bell(v-.493,.159)]
    b.at('head')
    // Bring the outer lock over the first plait. It lies inside the
    // cap until it is close to the nape and then curves across the root.
    const gathered=[
      [[38,47.27,-19.13,.05],[36.31,37.46,-23.72,.717],[34.09,28.6,-27.55,1.047],[30.09,20.276,-34.69,.917],[25.43,15.91,-35.82,.546],[23.72,7.91,-33.083,.014]],
      [[14,44,-41,.03],[19.72,35.67,-37.28,.744],[23.29,30.14,-35.87,1.24],[29.463,23.97,-32.477,1.04],[34.21,18.775,-31.79,.741],[35.965,8.145,-28.95,.019]],
      [[37.47,42.3,-17.33,.028],[36.81,33.54,-18.46,.821],[37.4,25.49,-23.28,1.431],[36.83,20.38,-25.12,1.113],[32.82,8.412,-28.71,.013]]
    ]
    for(const [i,points] of gathered.entries()){
       const lock=points.map(([x,y,z,r],k)=>[x*s,y+h+s*.76*sin(i*2.1+k*.876),z,r])
       const plane=[[s*.519,.124,-1],[s*.217,.042,-1],[s,.02,-.28]][i],tint=[0x50362a,0x51352b,0x52362b][i]
       b.stroke(lock,[6.093,4.293,4.638][i],hair(tint),{plane,depth:[.491,.41,.511][i],n:23,steps:43,twist:.243*s})
       // An interrupted curve sweeps from the crown down into the plait.
       const path=lock.map(([x,y,z,f],k)=>[x+plane[0]*3.16*f+s*(.79-.214*k)*f,y,z+(i===2?-.62:i===0?-3.126:-2.38)*f,f])
       b.stroke(path,t=>(i===1?.262:.369)*sin(PI*t)**.895,hair(i?0x39201d:0x382520),{n:7,steps:43,depth:.861})
    }
    for(let j=0;j<=6;j++)b.bone('braid'+s+'_'+j,j?'braid'+s+'_'+(j-1):'head',...center(j/6))
    for(let j=0;j<6;j++){
       b.at('braid'+s+'_'+j)
       let strand=(i,v)=>{
         let ph=2*PI*((1.749+.029*s)*v+i/3+.09+.0367*sin(v*5.52+s)+.0233*sin(v*11.4+s*.713)),p=center(v),size=(1.054-v*.301+.061*cos(7.67*v+i*.72+s*1.37)+.043*sin(13.2*v+2.137*i-.414*s))*(.68+.32*smooth(-.027,.116,v))
         return [p[0]+cos(ph)*5.826*size,p[1],p[2]+sin(2*ph)*3.5*size,size]
       }
       b.bend('braid'+s+'_'+(j+1),(x,y,z,k,n)=>smooth(.084,.982,Math.floor(25*k/n)/24),()=>{
         for(let i=0;i<3;i++){
           // Build both ends of adjacent sections from the same continuous
           // centreline and tangent. The last ring of one and the first
           // ring of the next now coincide even when the joints swing.
           const frames=Array.from({length:25},(_,k)=>{
             let v=(j+k/24)/6
             const [x,y,z,r]=strand(i,v)
             const t=V(...strand(i,v+.00015)).sub(V(...strand(i,v-.00015))).normalize()
             const a=V().crossVectors(t,V(.143*sin(4*v),0,1)).normalize()
             const d=V().crossVectors(a,t).normalize()
             return {p:V(x,y,z),a,d,r,v}
           })
           const radius=(angle,v)=>4.968+.141*cos(6*angle+v*12)+.247*sin(3*angle-v*4+i)+.063*cos(13*angle+v*6.14)+.247*sin(13.726*v+i*2.67+s*.79)
           const point=(f,th,dr=0)=>{
             const {p,a,d,r,v}=f
             return p.clone().addScaledVector(a,sin(th)*r*(radius(th,v)+dr)).addScaledVector(d,cos(th)*r*(radius(th,v)+dr))
           }
           b.patch(24,22,(u,v,k)=>point(frames[k],u*tau),hair(browns[i]))
           for(let [l,c] of [[0,0x36201c],[-.24,0x7e5741],[2.13,0x674436]]){
             b.patch(24,6,(u,v,k)=>{
                let f=frames[k],a=PI+l+.34*sin(7.64*f.v+i*.867+s*.407)
                return point(f,a+(l===0?.049:.071)*sin(tau*u),.129*cos(tau*u))
             },hair(c))
           }
         }
       })
    }
    b.at('braid'+s+'_6')
    // The tuft bends in the opposite direction to the knot. There is
    // one broad incurved lock between two shorter, separated wisps.
    b.place(center(1),[.072*s+.046,.184*s-.051,.164*s+.034],()=>{
      const tail=[
        [[-.9,1,1,.42],[-2.6,-7,1.3,1.04],[-6.4,-14.31,.49,.99],[-10.06,-22.88,.1,.448],[-10.89,-32.8,-1.12,.013]],
        [[0,.7,-1,.49],[.29,-7.92,-1.45,1],[-.283,-15.24,-2.014,1.15],[.547,-23.42,-1.51,.831],[3.23,-31.87,-.41,.43],[6.95,-37.14,.66,.016]],
        [[1.42,-1,.23,.417],[4.29,-6.63,.18,.91],[6.13,-12.51,.57,1],[8.56,-20.139,1.13,.618],[8.51,-29.63,3.27,.014]]
      ]
      for(const [i,lock] of tail.entries()){
         // After the tie each lock can trail the other two. They all
         // start at the same pivot inside the ribbon and keep its swing.
         b.bone('braid'+s+'_tail'+i+'_6','braid'+s+'_6',...center(1))
         const strand=lock.map(([x,y,z,r])=>[(x+y*.073)*s,y+.418*s*i,z+(.147*s-.061)*y+.42*i,r])
         b.stroke(strand,i===1?5.43:3.637,hair(browns[[0,2,1][i]]),{plane:[0,0,-1],depth:i===1?.883:1.102,n:23,steps:31,twist:.114*s})
         const fringe=strand.map(([x,y,z,r],j)=>[x+s*r*(i===0?-2.724:i===1?2.823:2.41),y+smooth(2,5,j)*(i===1?-1.278:1.34),z-r*(i===1?3.56:2.69),r])
         b.stroke(fringe,.784,hair(i===1?0x815a46:0x654432),{depth:.654,n:9,steps:26})
      }
      b.at('braid'+s+'_6')
      // A ribbon is a folded strip, with an actual hollow at each end.
      // The two edges of the strip turn toward the knot underneath it.
      const red=linen(0xe85346)
      b.ball(0,.35,.39,6.531,4.22,6.64,linen(0xb23e35),null,24,16)
      for(let l of both){
        // The knot holds the two layers in place while they turn.
        const knot=V(l*2.41,.473,-5.816).applyMatrix4(b.frame)
        b.bone('braid'+s+'_loop'+l+'_6','braid'+s+'_6',...knot.toArray())
        const size=14.523+.87*l*s-.471*l
        function loop(f,a,d){
          const ang=f*PI
          const across=spow(sin(ang),.81)
          const half=lerp(1.78,6.03+.62*l-.32*s,across)+.972*sin(PI*across)
          const off=.57-.61*s*l+(.741+.432*l-.373*s)*across
          const dent=.446+1.633*(1.-across)
          const crease=bell(a-.16*across+.116,.239+.123*across)*dent
          const x=2.21+size*across-.871*(a**4)*across+d*sin(ang)
          const y=off+half*a-3.341*across*across+1.53*across*(1-across)+l*.37*sin(ang*2)+.844*across*a*a*(.95+.246*l)
          const z=-5.641-(2.25+1.18*across+d)*cos(ang)
                    +(.16-.67*a)*across+1.34*a*a*across+(1.787*s*l+.724*l)*across*across+crease*(.61+.39*cos(ang))
                    +.849*sin(PI*across)*(.52+.41*l*s)*sin(1.463*PI*a+across)
          return [l*x,y,z]
        }
        b.patch(52,42,(u,f)=>loop(f,spow(sin(u*tau),.593),.321*spow(cos(u*tau),.48)),red)
        for(let r of both){
          const edge=b.edge(t=>loop(t,r,.091),.006,.986,57)
          b.cut(edge,.214,0x7e2626,{n:7,steps:83})
        }
        const ridge=b.edge(t=>loop(t,-.093+.112*sin(t*PI),.366),.015,.297,19)
        b.cut(ridge,.246,0x972733)
        const lip=b.edge(t=>loop(t,.794-.56*t,.375),.093,.34,15)
        b.cut(lip,.171,0xff8b68)
      }
      b.at('braid'+s+'_6')
      b.pad(0,.52,-6.68,3.26,3.663,2.984,linen(0xf05b45),.693,[.07,.053*s,-.147*s],38)
      b.cut([[-2.48,2.79,-8.03],[-1.3,3.37,-8.24],[.37,3.208,-8.91],[1.73,2.72,-8.75]],.247,0xff8b74)
    })
 }
}
