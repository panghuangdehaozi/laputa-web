import * as T from 'three'
import {drawStep,coaming,pedestal,stepPan} from './coaming.js'
import {squab,welt} from './saddlery.js'
import {mapPocket,compass,journal} from './fixtures.js'
import {lace} from './wing-web.js'
import {grip,boardingRail,clutchLink,guardTop,pilotGrab} from './handles.js'
import {V,tau,Workshop,seeded,iron,copper,cloth,hide,skin,glass,wing,lacquer,glow} from '../旧城部件.js'
const {cos,sin,sqrt,abs,max,min,floor,PI,atan2,hypot,tan}=Math
import {aircraftScale} from '../停机坪.js'
export {aircraftScale}
const sides=[-1,1],Y=V(0,1,0),r90=PI/2,along=[r90,0,0]
const {clamp,lerp}=T.MathUtils
const cu=copper(0xc87c54),amber=copper(0xd68e5c),rim=copper(0xf1b77c),burnt=copper(0x9e502f),underside=copper(0x8e5136)
const dark=0x4a352b,cut=0x402a20,steel=lacquer(0x766e62),gunmetal=lacquer(0x534f49),shine=lacquer(0xc7bbb0)
const brass=copper(0xd19b51),seal=0x353631,leather=hide(0x905638),cushion=hide(0xaf6c42)
const pow=(x,y)=>Math.sign(x)*Math.pow(Math.abs(x),y)
const shape=(rx,rz,power,z,t,y)=>[rx*pow(sin(t),power),y,z+rz*pow(cos(t),power)]
const rimLine=(b,y,rx,rz,z,r,col,pow=.67)=>b.tube(Array.from({length:40},(_,j)=>shape(rx,rz,pow,z,tau*j/40,y)),r,col,68,6,true)
function rivet(b,p,axis,r=.013){
 let v=V(...p),d=V(...axis).normalize()
 b.rod(v.clone().addScaledVector(d,-.006),v.clone().addScaledVector(d,.0021),r*1.17,cut,r,9)
 b.rod(v,v.clone().addScaledVector(d,.0049),r*.96,brass,r*.697,9)
}
// Copper plating follows the actual longitudinal profile, including the
// narrowing stern. Fasteners use shell normals, not a flat belly plane.
const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}
// The bow is swept up into a shallow V. Deck level and the rear half
// stay unchanged so the crew, step pivots and shock mounts keep their fit.
function flare([x,y,z]){
 const end=ease((z-1.03)/.48)
 const chine=.124*(1-ease(abs(x)/.57))-.018
 const rail=ease((-z-.788)/.739)*.058*ease((y+.572)/.25)
 const camber=.036*ease((abs(x)-.217)/.384)*ease((y+.49)/.174)*cos(3.05*z+.967)
 const turn=rail*ease((abs(x)-.052)/.236)+camber
 return [x,y+end*ease((y+.586)/.239)*chine+turn,z+.049*ease((-1.396-z)/.239)-.026*ease((z-1.545)/.117)]
}
function serviceSkin(b,profile){
 function at(t,u,extra=.002){
    const i=Math.min(profile.length-2,Math.floor(t)),f=t-i
    let [y,r,l,h]=profile[i].map((k,j)=>lerp(k,profile[i+1][j],f))
    const pt=V(...flare(shape(r,l,.651,h,u,y)))
    const normal=V(sin(u)*.75,-1.,cos(u)*.45).normalize()
    return pt.addScaledVector(normal,extra).toArray()
 }
 const edge=(a,c,trace,r,k,n)=>b.tube(Array.from({length:n+1},(_,j)=>trace(lerp(a,c,j/n))),r,k,n*2,6)
 b.fine(()=>{
   for(let t of [2.28,4.72]){
     edge(-PI,PI,u=>at(t,u,.003),.00489,cut,67)
     edge(-PI,PI,u=>at(t+.069,u,.003),.00398,amber,67)
     for(let i=0;i<28;i++){
        let u=tau*(i+.5)/28
        rivet(b,at(t+.146,u,.005),[sin(u),-1,cos(u)*.54],.0097)
     }
   }
   for(let a of [.06,.778,1.489,2.632,3.904,4.812,5.626]){
      edge(2.26,6.006,t=>at(t,a,.0025),.00531,burnt,18)
      for(let n of [2.72,3.35,4.09,5.05,5.673])rivet(b,at(n,a+.052,.004),[sin(a),-1,cos(a)*.54],.0087)
   }
 })
 // Screw-fastened inspection cover, drawn lip and a flush recessed handle.
 b.place([0,-.646,.393],null,()=>{
   b.pad(0,.012,0,.211,.017,.323,cut,.439,null,44)
   b.pad(0,.007,0,.201,.017,.314,cu,.433,null,44)
   rimLine(b,-.0077,.179,.28,0,.0056,brass,.438)
   for(let i=0;i<16;i++)rivet(b,shape(.168,.271,.54,0,i*tau/16,-.009),[0,-1,0],.0086)
   b.ring([0,-.012,.114],.094,.094,.007,brass,along,42)
   b.rod([0,-.009,.114],[0,-.016,.114],.085,gunmetal,.081,42)
   b.tube([[-.051,-.016,.114],[-.049,-.028,.114],[-.036,-.031,.114],[.036,-.031,.114],[.049,-.028,.114],[.051,-.016,.114]],.0083,shine,24,8)
   for(let i=-2;i<=2;i++){
      b.pad(0,-.011,-.124+.041*i,.11,.0027,.011,cut,.486)
      b.rod([-.105,-.013,-.129+.041*i],[.105,-.013,-.129+.041*i],.0067,burnt,.0067,8)
   }
 })
 // Cantilevered steps swing down after touchdown. The rubber, nosing
 // and ribs share the hinge transform. The shock mounts remain static.
 for(let s of sides)for(let z of [-.293,-1.116]){
   const x=.659*s,h=-.568,side=z>-.5?'F':'R'
   b.at('root')
   for(let d of [-.102,.102]){
      const edge=.533*max(.007,1.-abs((z+d-.108)/1.401)**(2/.651))**(.651/2)
      b.at('root')
      const pivot=[s*(edge+.008),-.457,z+d]
      b.rod([s*(edge-.077),-.421,z+d],pivot,.052,steel,.036,19)
      b.bead(pivot,.032,cu,16,10)
      b.node('jack'+s+side+d,'root',...pivot)
      b.rod([0,0,0],[0,1,0],.0187,steel,.015,16)
      b.rod([0,.029,0],[0,.67,0],.0242,gunmetal,.0227,20)
      b.rod([0,.579,0],[0,.653,0],.025,amber,.025,18)
   }
   b.node('hinge'+s+side,'root',x,h,z)
   for(let d of [-.102,.102])b.rod([0,0,d-.024],[0,0,d+.024],.031,steel,.031,18)
   b.rod([0,0,-.151],[0,0,.151],.0166,brass,.0166,19)
   for(let k of sides){
      b.rod([0,0,.142*k],[0,0,.151*k],.023,cut,.02,22)
      b.rod([0,0,.149*k],[0,0,.16*k],.016,brass,.0149,6)
   }
   b.rod([0,0,-.076],[0,0,.076],.026,cu,.026,24)
   b.node('tread'+s+side,'root',x,h,z)
   // A slotted pair of ears leaves a clear path for the telescopic
   // stays. The load travels through the central bronze knuckle.
   for(const d of [-.045,.045]){
      b.pad(.042*s,-.003,d,.026,.013,.019,cu,.579)
      b.rod([.023*s,.002,d],[.073*s,.009,d],.0118,brass,.014,16)
   }
   stepPan(b,s,rivet)
   for(let j=-5;j<=5;j++){
      const round=(j/5)**4
      b.rod([(.083+.023*round)*s,.043,.032*j],[(.347-.019*round)*s,.043,.032*j],.0057,steel,.0057,10)
   }
   b.rod([.367*s,.013,-.149],[.367*s,.013,.149],.012,brass,.012,15)
 }
 b.at('root')
}
function base(b){
 b.at('root')
 // A keeled brass shell, narrowing to the stern, with a rolled flange
 // round the cockpit. Profiles follow the longitudinal and top drawings.
 const keel=[[-.647,0,0,.423],[-.635,.251,.457,.384],[-.612,.359,.766,.309],
 [-.578,.412,.971,.261],[-.504,.476,1.268,.152],[-.411,.557,1.452,.088],
 [-.338,.603,1.584,.054],[-.311,.606,1.621,.03],[-.292,.584,1.572,.03]]
 b.shell(keel,underside,142,.651,flare)
 serviceSkin(b,keel)
 coaming(b,rivet)
 b.shell([[-.327,.578,1.54,.02],[-.309,.615,1.625,.019],[-.289,.634,1.643,.019],
 [-.272,.63,1.632,.019],[-.203,.582,1.557,.022],[-.185,.559,1.528,.021],[-.178,.511,1.469,.029],[-.178,0]],cu,144,.654,flare)
 const strake=(y,r,l,c,t,m)=>b.tube(Array.from({length:144},(_,j)=>flare(shape(r,l,.654,c,tau*j/144,y))),t,m,200,8,true)
 strake(-.305,.619,1.631,.019,.009,cut)
 strake(-.286,.635,1.645,.019,.0069,amber)
 strake(-.184,.563,1.532,.023,.0079,burnt)
 b.fine(()=>{
    for(const s of sides){
       const path=(u,v)=>flare(shape(.558+v*.077,1.526+v*.119,.654,.021,s*u,-.18-.106*v))
       for(const a of [.725,1.211,1.655,2.285,2.807]){
           b.tube(Array.from({length:15},(_,i)=>path(a+.049*i/14,i/14)),.0036,burnt,18,7)
           for(let v of [.217,.78])rivet(b,path(a+.053*v+.036,v),[s*sin(a),.86,cos(a)],.0084)
       }
    }
    b.tube(keel.slice(1).map(([y,r,l,c])=>flare([0,y,l+c+.0024])),.0045,burnt,42)
 })
 // The footwell is a separate dark patinated sheet.
 b.shell([[-.18,.481,1.438,.008],[-.164,.478,1.439,.008],[-.161,0]],gunmetal,36,.609)
 rimLine(b,-.164,.483,1.445,.008,.0115,cut,.61)
 b.fine(()=>{
   for(let j=0;j<36;j++){
      let a=(j+.5)*tau/36,q=flare(shape(.607,1.598,.654,.021,a,-.232))
      rivet(b,q,[sin(a),.762,.39*cos(a)],.012)
   }
   for(let j=-6;j<=6;j++)b.box(.056*j,-.153,-.752,.029,.009,1.164,j%2?steel:gunmetal)

 })
 // Swept, tapered stern below the aft coaming. Its top chord disappears
 // into the keel. A rolled trailing edge turns down into a shallow fin.
 b.place([0,-.374,-1.229],null,()=>{
   const fair=[[-.302,.012,.018,-.164],[-.294,.048,.065,-.156],
     [-.271,.074,.132,-.119],[-.196,.095,.23,-.009],[-.126,.116,.294,.086],
     [-.048,.116,.328,.104],[.037,.142,.313,.111],[.056,0]]
   b.shell(fair,cu,40,.723)
   b.tube(fair.slice(0,-1).map(([y,,a,z])=>[0,y,z-a]),.0074,brass,19,9)
   b.fine(()=>{
      for(let s of sides){
        b.tube(fair.slice(2,7).map(([y,x,w,c])=>[s*x*.829,y,c-w*.681]),.0039,burnt,16,6)
        for(let [y,x,,c] of fair.slice(2,6))rivet(b,[x*s,y,c],[s,0,0],.0067)
      }
   })
 })
 for(let s of sides){
    b.tube([[.528*s,-.331,.966],[.49*s,-.427,.929],[.398*s,-.54,.854],[.277*s,-.616,.743]],.007,dark)
    b.tube([[.515*s,-.357,-.45],[.418*s,-.473,-.422],[.301*s,-.572,-.394]],.0061,burnt)
 }
}
const bonnet=[
 [-.192,.509,.829,.698],[-.157,.495,.805,.714],[-.079,.492,.742,.761],
 [.084,.523,.698,.8],[.238,.552,.674,.832],[.385,.567,.659,.861],
 [.486,.565,.65,.876],[.553,.556,.633,.876],[.624,.536,.611,.865],
 [.692,.502,.577,.855],[.75,.469,.539,.849],[.808,.421,.487,.837],
 [.847,.367,.415,.813],[.881,.284,.332,.781],[.9,.195,.234,.744],
 [.91,.098,.105,.707],[.913,.044,.048,.695],[.9135,0,0,.692]]
const hoodPower=.789
// The seams, badge, grille and cooling scoops all ride the same pressing.
// A monotone slope per channel avoids scallops at the shoulder and crown.
function bonnetRow(y){
 const row=i=>bonnet[i]
 const slope=(i,j)=>(row(i+1)[j]-row(i)[j])/(row(i+1)[0]-row(i)[0])
 function tangent(i,j){
    if(i===0)return slope(0,j)
    if(i===bonnet.length-1)return slope(i-1,j)
    const a=slope(i-1,j),d=slope(i,j)
    if(a*d<=0)return 0
    const l=row(i)[0]-row(i-1)[0],r=row(i+1)[0]-row(i)[0]
    return 3*(l+r)/((2*r+l)/a+(r+2*l)/d)
 }
 let i=0
 while(i<bonnet.length-2&&row(i+1)[0]<y)i++
 let a=row(i),d=row(i+1),h=d[0]-a[0],u=clamp((y-a[0])/h,0,1)
 return [y,...[1,2,3].map(j=>lerp(a[j],d[j],ease(u))+u*(1-u)*h*((1-u)*tangent(i,j)-u*tangent(i+1,j)))]
}
function hull(b){
 b.at('root')
 const pressed=bonnet.slice(1).flatMap(([y],i)=>Array.from({length:6},(_,k)=>bonnetRow(lerp(bonnet[i][0],y,k/6))))
 pressed.push(bonnet.at(-1))
 // Let the boots slide under the instrument panel. The cowl is relieved
 // at its rear centre only, leaving both side louvres and rolled edges intact.
 b.shell(pressed,cu,136,hoodPower,([x,y,z],u)=>{
   let a=clamp((.454-abs(x))/.123,0,1),d=clamp((.544-y)/.16,0,1)
   return [x,y,z+(cos(u)<0?.401*a*a*(3-2*a)*d*d*(3-2*d):0)]
 })
 // Copper pressing, side panels and curved rolled edges.
 const at=(s,y,z,o=0)=>{
   const [,a,h,c]=bonnetRow(y)
   return [(a*max(0,1.-abs((z-c)/h)**(2/hoodPower))**(hoodPower*.5)+o)*s,y,z]
 }
 for(let s of sides){
    const curve=[[-.177,-.017],[-.153,.008],[-.101,.049],[.005,.098],[.168,.135],[.38,.202],[.59,.251],[.729,.311]]
    b.tube(curve.map(([y,z])=>[s*(.443+.036*cos(y*3.)),y,z]),.036,cut,44,18)
    b.tube(curve.map(([y,z])=>[s*(.451+.035*cos(y*3.)),y+.001,z+.007]),.033,amber,44,18)
    const capH=u=>[s*(.428-.071*u),.727+.923*u,.312+.376*u]
    b.rod(capH(-.033),capH(.006),.042,brass,.042,32)
    b.rod(capH(.005),capH(.012),.039,cu,.036,28)
    b.rod(capH(.011),capH(.015),.024,cut,.022,19)
    b.rod(capH(.014),capH(.019),.018,brass,.016,6)
    b.rod([s*.421,.713,.315],[s*.359,.713,.32],.026,cu,.033,21)
    // Stamp the scoops into the local pressing. The base and the rim use
    // the same varying body radius as the panel below the openings.
    for(let k=0;k<4;k++){
       const z0=.449+k*.103
       const surface=(u,v,lip)=>{
          let y=-.061+.343*u
          let scale=max(0,sin(PI*u))**.483
          let z=z0+scale*v+.011*(u-.49)
          return at(s,y,z,lip*scale)
       }
       b.patch(42,14,(v,u)=>surface(u,lerp(-.047,.028,v),.0018+.009*sin(v*PI)),cut,false)
       b.patch(43,18,(v,u)=>surface(u,lerp(-.016,.056,v),.043*cos(v*1.59)-.002*v),amber,false)
       b.tube(Array.from({length:33},(_,j)=>surface(j/32,-.015,.043)),.0027,rim,40,7)
       b.tube(Array.from({length:33},(_,j)=>surface(j/32,.052,.0028)),.0028,burnt,40,7)
    }
    const port=(u,r,d)=>at(s,.015+r*sin(u),1.104+r*cos(u),d)
    b.patch(6,42,(u,v)=>port(tau*u,.051*v,.0035+.004*sin(PI*v)),cu)
    b.tube(Array.from({length:40},(_,i)=>port(tau*i/40,.05,.005)),.0062,burnt,68,10,true)
    b.tube(Array.from({length:40},(_,i)=>port(tau*i/40,.0428,.0061)),.0026,brass,59,8,true)
    for(let k=0;k<4;k++)rivet(b,port(k*PI/2+.712,.0379,.009),[s,0,.212],.0047)
    b.fine(()=>{
       const panel=at.bind(null,s)
       let rows=[-.167,-.061,.084,.214,.332,.445,.56]
       b.tube(rows.map(y=>panel(y,1.201,.003)),.0069,burnt,14)
       b.tube([.27,.337,.453,.617,.827,1.033,1.196].map(z=>panel(.551,z,.002)),.0052,burnt,17)
       for(let y of rows.slice(1))rivet(b,panel(y,1.248,.005),[s,.018,.387])
       for(let z of [.361,.552,.719,.907,1.112])rivet(b,panel(.591,z,.005),[s,.18,.047])
       for(let z of [.355,.657,.982,1.15])rivet(b,panel(-.109,z,.004),[s,-.051,.047])
    })
 }
 const trimY=-.087
 const [,rx,rz,zc]=bonnetRow(trimY)
 b.tube(Array.from({length:95},(_,i)=>shape(rx+.0028,rz+.0027,hoodPower,zc,-1.824+3.648*i/94,trimY)),.0061,burnt,118,7)
 // The lamp reflector, seal and amber glass sit inside a rolled eyebrow.
 for(let s of sides){
   b.place([s*.447,.602,1.207],[.025,s*.061,-s*.148],()=>{
     b.place([0,0,0],along,()=>{
       b.shell([[-.651,0],[-.617,.036,.039],[-.563,.057,.066],[-.48,.084,.093],
          [-.32,.117,.122],[-.161,.153,.158],[-.063,.174,.175],[.034,.181,.186],
          [.088,.18,.189],[.114,.179,.189],[.13,.178,.188],[.148,.176,.186],
          [.172,.173,.182],[.198,.167,.177],[.218,.162,.172],[.235,.157,.167],
          [.248,.152,.158],[.253,.148,.154],[.252,.142,.148],[.218,.134,.136],
          [.202,0]],amber,84,1,([x,y,z])=>[x-s*z*.118,y,z])
     })
     const band=(d,a,c,r,ink)=>b.tube(Array.from({length:74},(_,j)=>{
        const t=tau*j/74,y=c*cos(t)
        return [a*sin(t)+s*y*.118,y,d]
     }),r,ink,114,9,true)
     band(.111,.18,.189,.0046,burnt)
     band(.118,.179,.188,.0021,brass)
     band(.247,.151,.158,.0037,cu)
     b.rod([0,0,.198],[0,0,.244],.145,cut,.14,54)
     b.rod([0,0,.239],[0,0,.258],.135,brass,.124,62)
     b.ring([0,0,.25],.136,.136,.0064,cu,null,78)
     b.ring([0,0,.258],.121,.121,.0052,burnt,null,70)
     b.ball(0,0,.249,.118,.118,.059,[0xffd393,4.19],null,66,41)
     for(let i=0;i<6;i++)rivet(b,[.131*sin(i*tau/6),.131*cos(i*tau/6),.253],[0,0,1],.0041)
     b.fine(()=>{
       b.ring([0,0,.265],.114,.114,.0025,rim,null,72)
       const arc=Array.from({length:17},(_,i)=>{
          const t=i*.061-.258
          return [-.092*sin(t),.092*cos(t),.2866]
       })
       b.tube(arc,.0023,glow(0xfff7dc),26,7)
     })
   })
 }
 // Recessed teardrop grille with a continuous lip, raised ribs and a screen.
 const gap=t=>.243*sin(t)*(.982+.147*cos(t))
 const brow=t=>.254+.277*cos(t)
 const nose=(x,y)=>{
    const [,r,d,z]=bonnetRow(y)
    return z+d*max(0,1-abs(x/r)**(2/hoodPower))**(.5*hoodPower)
 }
 const grille=(t,r=1,d=.021)=>{
    const x=r*gap(t),y=.254+r*(brow(t)-.254)
    return [x,y,nose(x,y)+d]
 }
 b.patch(12,132,(u,v)=>grille(u*tau,v,.0031),0x221f20)
 b.patch(4,132,(u,v)=>grille(u*tau,.951+v*.126,.0315-.038*v*v),burnt)
 const trace=(r,d)=>Array.from({length:92},(_,i)=>grille(i*tau/92,r,d))
 b.tube(trace(1,.018),.0223,cut,128,12,true)
 b.tube(trace(1.019,.027),.0124,cu,129,13,true)
 b.tube(trace(.962,.032),.0036,rim,127,9,true)
 const spoke=(x,r,col,depth)=>{
   let top=-10,low=10
   for(let j=0;j<=320;j++){
      const t=PI*j/320
      if(gap(t)+.00004>=abs(x)){
          top=max(top,brow(t))
          low=min(low,brow(t))
      }
   }
   b.tube(Array.from({length:19},(_,j)=>{
      const y=lerp(low,top,j/18)
      return [x,y,nose(x,y)+depth]
   }),r,col,28,9)
 }
 for(let j=-5;j<=5;j++)spoke(j*.0435,.01,lacquer(0x908578),.0156)
 b.fine(()=>{
    for(let i=0;i<12;i++){
       const a=tau*(i+.5)/12,p=grille(a,1.015,.038)
       rivet(b,p,[p[0],.023,1],.0042)
    }
    for(let j=-5;j<5;j++)spoke((j+.5)*.0435,.0019,gunmetal,.0068)
    for(let k=1;k<19;k++){
       const a=Math.acos(1-2*k/19),L=gap(a),y=brow(a)
       b.tube(Array.from({length:15},(_,j)=>{
          const x=L*(2*j/14-1)
          return [x,y,nose(x,y)+.0066]
       }),.00149,0x605348,24,6)
    }
 })
 b.place([0,.616,nose(0,.616)],[-.464,0,0],()=>{
    b.ball(0,0,.003,.064,.039,.015,cut)
    b.ball(0,0,.013,.059,.033,.017,brass)
    b.ball(-.013,.012,.028,.024,.007,.004,rim)
 })
}

function handhold(b,boy,s){
 const {axis,at,radius:r,half:h}=grip(boy,s)
 const rot=new T.Quaternion().setFromUnitVectors(V(0,0,1),axis)
 const rubber=()=>{
 b.rod(at(-h),at(h),r,leather,r,24)
 for(let j=0;j<=11;j++){
   const end=j===0||j===11
   b.ring(at((2*j/11-1)*(h-.0011)),r*.988,r*.988,end?.0031:.00053,end?brass:cut,rot,20,5)
 }
 if(!boy){
   // A raised enamel witness on the rotating sleeve and a fixed stop on
   // the brass ferrule. Both rotate with the gate about its rear hinge.
   const {axle:d,out}=clutchLink(s)
   const next=(l,o=0)=>d.clone().addScaledVector(out,l).addScaledVector(axis,o)
   b.rod(at(-h+.002),at(-h+.016),r*1.34,burnt,r*1.24,26)
   // The red crank is part of the twistgrip. A fine spiral of lighter
   // stitching makes the motion of the leather visible under the fingers.
   const red=lacquer(0xc7311c)
   b.rod(next(.014),next(.0475),.0102,brass,.0076,19)
   b.rod(next(.021,.004),next(.046,.004),.0071,red,.0067,16)
   b.rod(next(.0475,-.009),next(.0475,.012),.0113,red,.0116,20)
   b.rod(next(.0475,-.011),next(.0475,.014),.0063,gunmetal,.006,18)
   b.bead(next(.0475,.014).toArray(),.005,shine,16,9)
   b.bead(next(.0475,-.011).toArray(),.0041,brass,14,8)
   b.rod(next(r*.986,.01),next(r*.986,.044),.00255,red,.00193,11)
   for(let j=0;j<3;j++){
      let eye=out.clone().applyAxisAngle(axis,s*(j-1)*1.778)
      b.tube(Array.from({length:7},(_,k)=>at(-h+.016+.014*k/3).addScaledVector(
        eye.clone().applyAxisAngle(axis,.131*k),r*1.054).toArray()),.00112,brass,12,7)
   }
 }
 }
 if(!boy){
    const c=at(0)
    b.node('clutch'+s,'guard'+s,c.x-s*.39,c.y+.142,c.z+1.357)
    b.place([s*.39-c.x,-.142-c.y,-1.357-c.z],null,rubber)
    b.at('guard'+s)
 }else rubber()
 for(let side of sides){
   b.rod(at(side*h),at(side*(h+.009)),r*1.39,brass,r*1.27,19)
   b.rod(at(side*(h+.008)),at(side*(h+.011)),r*1.28,burnt,r*1.1,19)
 }
 if(boy){
    b.rod(at(-h-.011),at(-h-.015),r,gunmetal,.011,16)
    b.rod(at(h+.009),at(h+.017),.012,gunmetal,.009,18)
    b.bead(at(h+.016).toArray(),.0084,lacquer(s>0?0x405959:0xb54020))
    b.tube([at(h+.006),[s*.122,.616,-.017],[s*.099,.612,-.011]],.0161,shine,13,10)
 }else{
    const socket=[s*.418,.665,-.927]
    b.tube([at(-h-.007),at(-h-.018),[s*.406,.662,-.867],socket],.0139,amber,22,18)
    b.rod([s*.411,.663,-.89],socket,.0193,brass,.0231,26)
    b.bead(socket,.0348,cu,26,19)
    rivet(b,[s*.45,.665,-.927],[s,0,0],.0124)
    b.tube([at(h+.008),at(h+.025),[s*.188,.68,-.71],[s*.235,.634,-.716],[s*.315,.562,-.769],[s*.435,.533,-.854]],.0124,amber,36,16)
    b.rod([s*.405,.54,-.811],[s*.435,.533,-.854],.017,brass,.024,21)
 }
}
function skids(b){
 for(let s of sides){
   const base=b.node('shoeRail'+s,'root')
   const runner=[[-1.281,-.875],[-1.202,-.928],[-1.109,-.943],[-.991,-.951],[-.78,-.951],[.731,-.951],[1.151,-.951],[1.326,-.943],[1.495,-.901],[1.664,-.801],[1.724,-.726]]
   const path=runner.map(([z,y])=>[s*.788,y,z])
   b.tube(path,.041,steel,76,16)
   b.tube(path.map(([x,y,z])=>[x+s*.019,y-.019,z]),.02,gunmetal,78,10)
   b.bead(path[0],.042,gunmetal)
   b.bead(path.at(-1),.041,shine)
   b.fine(()=>{
      for(let i of [1,7,9])b.ring(path[i],.043,.043,.006,brass,[i===1?.193:i===9?-.68:-.15,0,0])
      b.tube(path.slice(1,10).map(([x,y,z])=>[x+s*.039,y+.004,z]),.0041,brass,50,6)
   })
   for(let z of [-.748,.941]){
     const a=[.503*s,-.406,z],q=[.788*s,-.905,z+(z>0?.15:-.104)]
     b.at('root')
     b.rod([.413*s,-.409,z],[.59*s,-.409,z],.118,cut,.115,32)
     b.rod([.458*s,-.409,z],[.616*s,-.409,z],.106,amber,.099,32)
     b.rod([.544*s,-.409,z],[.633*s,-.409,z],.084,steel,.069,24)
     b.fine(()=>{
       for(let j=0;j<6;j++)rivet(b,[.634*s,-.409+.049*sin(tau*j/6),z+.049*cos(tau*j/6)],[s,0,0],.0077)
       b.rod([.626*s,-.409,z],[.648*s,-.409,z],.037,brass,.03,6)
     })
     const name=s+'_'+Math.sign(z)
     // Local +Y follows the actual line between the trunnions. Only the
     // helix changes pitch. Steel sleeves keep their diameter and length.
     const shock=b.node('shock'+name,'root',...a)
     const at=y=>[0,y,0]
     // Allow the upper sleeve to telescope fully on the short stroke.
     b.rod(at(-.01429),at(.137),.04414,gunmetal,.04061,26)
     b.rod(at(.132),at(.193),.04121,steel,.04001,25)
     b.rod(at(.177),at(.197),.04301,brass,.04301,25)
     b.rod(at(.053),at(.071),.05038,steel,.06392,28)
     b.rod(at(.071),at(.088),.06467,brass,.06392,28)
     b.fine(()=>{
       for(let v of [.099,.113,.126,.168])b.ring(at(v),.04113,.04113,.00241,steel,along,24,7)
     })
     b.node('coil'+name,shock,0,.088,0)
     const turns=Array.from({length:185},(_,i)=>{
        const u=i/184,t=5.851*tau*u
        const ramp=x=>.5-.5*cos(PI*min(1,x/.072))
        return [.05475*cos(t),.24*u+.0038*ramp(u)-.0038*ramp(1-u),.05475*sin(t)]
     })
     b.tube(turns,.00699,brass,176,9)
     b.node('slider'+name,shock,0,.59,0)
     b.rod(at(-.441),at(-.01203),.02805,shine,.02805,22)
     b.rod(at(-.269),at(-.252),.06317,brass,.06317,28)
     b.rod(at(-.253),at(-.236),.06317,steel,.04587,28)
     b.rod(at(-.236),at(-.192),.04587,steel,.03459,26)
     b.rod(at(-.191),at(-.183),.03459,cut,.03459,26)
     b.rod(at(-.04738),at(-.01504),.03158,brass,.04136,26)
     b.bead(at(0),.0482,gunmetal,20,13)
     if(z>0){
        const toe=b.node('stay'+s,'root',.605*s,-.415,z)
        b.rod(at(0),at(.281),.024,steel,.019,20)
        b.rod(at(.249),at(.297),.024,brass,.025,20)
        b.rod(at(.273),at(.293),.027,gunmetal,.027,18)
        b.node('stayEnd'+s,toe,0,.656,0)
        b.rod(at(-.415),at(-.008),.0153,shine,.0153,20)
        b.rod(at(-.081),at(0),.023,steel,.031,18)
        b.at(base)
        b.rod([.739*s,-.923,.558],[.833*s,-.923,.558],.042,gunmetal,.041,26)
        b.ring([.788*s,-.94,.558],.043,.045,.0055,brass,null,26,7)
        b.rod([.831*s,-.923,.558],[.844*s,-.923,.558],.021,brass,.018,6)
     }
     b.at(base)
     b.rod([.714*s,-.905,q[2]],[.865*s,-.905,q[2]],.041,shine,.041)
     b.rod([.839*s,-.905,q[2]],[.871*s,-.905,q[2]],.029,gunmetal,.026)
     rivet(b,[.872*s,-.905,q[2]],[s,0,0],.018)
   }
 }
 b.at('root')
}
export const railTravel=.138
export function suspension(n,squeeze=0,cross=0){
 for(let s of sides){
    let d=clamp(squeeze+cross*s,0,railTravel)
    n['shoeRail'+s].position.y=d
    for(let f of sides){
       const name=s+'_'+f
       const link=n['shock'+name],joint=n['slider'+name],helix=n['coil'+name]
       const socket=V(.788*s,-.905+d,f>0?1.091:-.852).sub(link.position)
       const L=socket.length()
       link.quaternion.setFromUnitVectors(Y,socket.normalize())
       joint.position.y=L
       helix.scale.y=(L-.269-.088)/.24
    }
    const arm=n['stay'+s],foot=n['stayEnd'+s]
    const v=V(.788*s,-.923+d,.558).sub(arm.position)
    foot.position.y=v.length()
    arm.quaternion.setFromUnitVectors(Y,v.normalize())
 }
}
function stepRail(b,boy){
 const {center,radius,travel}=boardingRail(boy),[x,y,z]=center.multiplyScalar(1/aircraftScale).toArray()
 const E=boy?.107:.098,R=radius/aircraftScale
 const grip=v=>[x+v,y,z]
 const key=boy?'F':'R'
 b.node('stepGrip'+key,'root')
 b.rod(grip(-E),grip(E),R,leather,R,23)
 for(let k=0;k<=13;k++){
   const v=E*(k/6.5-1)
   b.ring(grip(v),R,R,k===0||k===13?.00398:.00059,k===0||k===13?brass:cut,[0,r90,0],20,6)
 }
 for(let s of sides)b.rod(grip(s*E),grip(s*(E+.018)),R*1.32,brass,R*1.21,19)
 b.ball(x-E-.016,y,z,.018,.018,.018,brass,null,21)
 const knuckle=V(...grip(E+.015))
 const dir=travel.clone().normalize(),hub=knuckle.clone().addScaledVector(dir,-.024)
 b.bead(knuckle.toArray(),.024,gunmetal,21,13)
 b.at('root')
 b.bead(hub.toArray(),.027,brass,21,13)
 // Four sliding sleeves. End collars stay round as the exposed portion of
 // each cylinder changes. The grip is a rigid part, on a separate link.
 for(let i=0;i<4;i++){
    const r=.023-i*.0032
    b.node('railTube'+key+i,'root',...hub.toArray())
    b.rod([0,0,0],[0,1,0],r,i<2?amber:shine,r-.00054,16)
    b.node('railStop'+key+i,'root',...hub.toArray())
    b.rod([0,-.004,0],[0,.006,0],r+.0031,i%2?gunmetal:brass,r+.0026,18)
 }
 b.at('root')
 const column=x+E+.055
 const end=boy?[column,.568,.335]:[-.427,-.142,z+.104]
 const pipe=boy?[hub.toArray(),grip(E+.035),[column,y,.128],[column,.574,.18],end]:
      [hub.toArray(),grip(E+.036),[column,y-.025,z+.041],[column,y-.07,z+.102],[column,.123,z+.104],end]
 b.tube(pipe,.0178,amber,44,16)
 if(boy){
    b.rod([column,y,.202],end,.033,brass,.041,21)
 }else{
    b.pad(-.431,-.136,z+.104,.049,.032,.068,gunmetal,.531)
    b.rod([column,.075,z+.104],[-.431,-.135,z+.104],.024,copper(0xab7357),.033,22)
    b.rod([column,y-.103,z+.104],[column,y-.083,z+.104],.0226,brass,.0242,17)
 }
}
function grabLoop(b){
 const {outside,inside,y,z}=pilotGrab
 const site=x=>[x/aircraftScale,y/aircraftScale,z/aircraftScale]
 const a=site(outside),c=site(inside),e=[-.317,.403,c[2]+.027]
 b.at('root')
 b.tube([[-.215,.294,-.446],e,[c[0]-.013,c[1]-.03,c[2]],c],.0171,amber,25,13)
 b.rod(a,c,.0195,leather,.0195,21)
 b.tube([a,[a[0]-.02,a[1]-.017,a[2]],[a[0]-.009,a[1]-.05,a[2]],
   [-.62,.401,c[2]],[e[0]-.052,e[1]-.072,e[2]],[-.212,.321,-.455]],.0146,amber,44,13)
 for(let i=0;i<=14;i++){
   const point=site(lerp(outside,inside,i/14)),end=i===0||i===14
   b.ring(point,.0196,.0196,end?.004:.00087,end?brass:cut,[0,r90,0],19,6)
 }
 b.bead(e,.023,brass,19,9)
}
function cabin(b){
 grabLoop(b)
 for(let boy of [true,false])stepRail(b,boy)
 for(let s of sides){
    const pipe=[[.444*s,-.006,-.733],[.445*s,.063,-.733],[.447*s,.254,-.755],[.426*s,.485,-.827],
      ...guardTop.map(([x,y,z])=>[x*s,y,z]),[.39*s,.701,-1.383],[s*.39,.628,-1.383],[.39*s,.321,-1.369],
      [s*.39,-.142,-1.357]]
    b.node('guard'+s,'root',s*.39,-.142,-1.357)
    b.place([-s*.39,.142,1.357],null,()=>{
      b.tube(pipe,.025,amber,119,24)
      // Rear pivot and replaceable bronze bushing.
      const [x,y,z]=pipe.at(-1)
      b.rod([x,y-.057,z],[x,y+.066,z],.051,brass,.041,27)
      rivet(b,[x+.045*s,y+.008,z],[s,0,0],.0113)
      b.ring([x,-.086,z],.042,.042,.0032,burnt,along,34)
      // Leave a clear cylinder for the sliding bolt. The cable clips to
      // the side of the casting above the spring keeper.
      b.place([.444*s,0,-.733],null,()=>{
         b.shell([[-.055,.0365],[-.054,.042],[-.052,.051],[-.049,.052],[-.009,.047],
             [.008,.0394],[.009,.031],[.004,.028],[-.043,.0346],[-.055,.0365]],brass,39)
         b.ring([0,-.047,0],.0512,.0512,.00186,rim,along,41)
         b.ring([0,-.039,0],.05,.05,.00176,burnt,along,41)
         for(let k of [-1,1])rivet(b,[k*.048,-.021,0],[k,0,0],.0106)
         b.rod([0,.004,0],[0,.039,0],.0341,burnt,.0354,29)
         b.rod([0,.029,0],[0,.053,0],.035,brass,.032,31)
         for(let k of [0,.008,.016])b.ring([0,.007+k,0],.035,.035,.0026,gunmetal,along,36)
      })
    })
    // The red witness collar remains visible throughout the full stroke.
    b.node('bolt'+s,'guard'+s,s*.054,.015,.624)
    b.shell([[-.03,0],[-.03,.026],[-.029,.028],[-.023,.033],[-.019,.034],[.092,.033]],shine,39)
    b.shell([[.006,.034],[.007,.042],[.01,.045],[.017,.045],[.019,.043],[.019,.034]],lacquer(0xd63622),38)
    b.ring([0,.009,0],.044,.044,.0015,brass,along,38)
    b.ring([0,-.017,0],.0338,.0338,.00133,steel,along,36)
    b.at('root')
    b.place([.444*s,0,-.733],null,()=>{
       b.shell([[-.168,.079],[-.159,.079],[-.144,.071],[-.131,.07],
          [-.125,.063],[-.125,.045],[-.13,.04],[-.161,.039],[-.164,0]],gunmetal,42)
       b.shell([[-.127,.061],[-.129,.069],[-.126,.069],[-.123,.064],[-.123,.044],
          [-.13,.039],[-.141,.039]],brass,42)
       b.ring([0,-.123,0],.058,.058,.00119,rim,along,37)
       b.ring([0,-.144,0],.071,.071,.00194,steel,along,39)
       for(let i of [0,1,2]){
          const r=.0514,u=i*tau/3+s*.295
          const k=[r*sin(u),-.122,r*cos(u)]
          b.rod(k,[k[0],-.124,k[2]],.0046,burnt,.0047,6)
       }
    })
    b.rod([s*.39,-.177,-1.357],[s*.39,-.125,-1.357],.065,gunmetal,.061,23)
    b.ring([s*.39,-.122,-1.357],.06,.06,.0047,brass,along,26)
 }
 for(let [z,h] of [[-.282,.20],[-1.102,.267]]){
   b.place([0,h,z],null,()=>{
      // Enamel pedestal, leather piping, stitched ribs, padded back rest.
      pedestal(b,h,rivet)
      b.pad(0,-.051,-.036,.253,.037,.18,cut,.543)
      b.node(z>-.76?'panB':'panA','root',0,h-.07,z-.036)
      b.place([0,.07-h,.036-z],null,()=>squab(b,cushion))
      if(z>-.76)b.node('seatBack','root',0,.20,-.243)
      else b.node('restA','root')
      b.place(z>-.76?[0,.064,-.048]:[0,.208,-.279],[-.21,0,0],()=>{
         b.pad(0,0,0,.249,.288,.055,gunmetal,.608)
         if(z<-.76)mapPocket(b)
         b.pad(0,.016,.038,.244,.269,.072,leather,.553)
         for(let i=-1;i<=1;i++)welt(b,i,i?leather:cushion,z>-.76)
         b.pad(0,z<-.76?.256:.301,.005,.173,.079,.051,cut,.66)
         b.pad(0,z<-.76?.266:.311,.024,.164,.076,.056,cushion,.61)
         b.fine(()=>{
           for(let s of sides){
             b.box(s*.178,-.025,-.057,.032,.449,.014,steel)
             for(let y of [-.204,.146])rivet(b,[.178*s,y,-.064],[0,0,-1],.0091)
             for(let k=0;k<6;k++){
                let y=-.167+.061*k
                b.rod([s*.178,y,-.062],[s*.178,y,-.0647],.0071,brass,.0062,14)
             }
          }
         })
      })
      b.at('root')
      for(let s of sides){
        b.tube([[s*.204,-.075,.121],[s*.211,-.071,-.182],[s*.209,-.014,-.24],[s*.209,.031,-.24]],.018,steel)
        b.bead([s*.209,.031,-.24],.028,brass)
        if(z>-.76)b.at('seatBack')
        const dx=z>-.76?-.20:0,dz=z>-.76?.243:0
        b.tube([[s*.209,.031+dx,-.24+dz],[s*.21,.114+dx,-.252+dz],[s*.176,.422+dx,-.318+dz]],.018,steel)
        b.at('root')
      }
   })
 }
 for(let s of sides){
   b.tube([[.388*s,.636,-1.383],[.298*s,.628,-1.398],[.205*s,.621,-1.465]],.027,gunmetal)
   b.rod([.39*s,.598,-1.383],[.39*s,.666,-1.385],.042,brass,.041,19)
   b.tube([[.39*s,-.055,-1.357],[.364*s,-.07,-1.361],[.341*s,-.091,-1.349]],.024,brass)
   b.rod([s*.193,-.154,-1.357],[s*.398,-.154,-1.357],.043,steel,.038,14)
   b.tube([[.281*s,-.224,-1.297],[.37*s,-.201,-1.312],[.39*s,-.166,-1.357]],.021,gunmetal)
   // A rubber nonslip tread on either side of each seat.
   for(let [y,z] of [[-.107,-.151],[-.139,-.933]]){
      if(s<0){
         for(const dz of [-.053,.053]){
            b.rod([-.269,y-.04,z+dz],[-.488,y-.04,z+dz],.0165,brass,.0165,14)
         }
         b.node('sill'+(z>-.58?'F':'R'),'root')
      }
      const half=z>-.58?.151:.126,mid=.258+half
      b.pad(mid*s,(y-.204)*.5-.006,z,half,(y+.204)*.5,.109,steel,.33)
      b.pad(mid*s,y-.007,z,half-.007,.006,.103,seal,.29)
      for(let k=-5;k<=5;k++)b.rod([.271*s,y-.003,z+.018*k],[(.245+2*half)*s,y-.003,z+.018*k],.003,brass,.003,9)
      b.at('root')
   }
 }
 b.tube([[-.205,.621,-1.465],[-.26,.62,-1.505],[0,.61,-1.572],[.26,.62,-1.505],[.205,.621,-1.465]],.033,cu)
 b.tube([[-.341,-.091,-1.349],[-.265,-.069,-1.496],[0,-.062,-1.549],[.265,-.069,-1.496],[.341,-.091,-1.349]],.026,cu)
}
function dashboard(b){
 b.at('root')
 // Curved half-dome of thin glass. The frame and pane have one common
 // parametrisation so a pilot can look straight across their joint.
 const canopy=(v,u)=>{
    let angle=PI*u,arch=Math.pow(max(0,sin(angle)),.821)
    return [.366*cos(angle)*(1.-.065*v),.721+.147*arch+v*(.061+.26*arch),
         .251+.41*arch-v*(.022+.304*arch)+.023*sin(v*PI)*arch]
 }
 // Dress the gap between the curved glazing and the flat dash with a
 // continuous cowl. Its bottom row is buried inside the hood pressing.
 b.patch(12,100,(u,v)=>{
    const [x,y,z]=canopy(0,u)
    const bridge=sin(PI*u)
    return [x*(1-.114*v),lerp(y,.548+.108*bridge,v),lerp(z,.459+.189*bridge,v)+.013*sin(PI*v)]
 },cu,false)
 b.patch(9,100,(u,v)=>{
    const [x,y,z]=canopy(0,u)
    return [x*(1-.032*v),lerp(y,.646+.116*sin(PI*u),v)-.009*sin(PI*v),lerp(z,.298,v)]
 },leather,false)
 b.patch(31,100,(u,v)=>canopy(v,u),glass(0xaddfdf),false)
 const glazingEdge=(v,count=67)=>Array.from({length:count},(_,i)=>canopy(v,i/(count-1)))
 b.tube(glazingEdge(1),.0168,amber,110,16)
 b.tube(glazingEdge(.984).map(([x,y,z])=>[x,y-.007,z-.009]),.0082,cut,110,9)
 b.tube(glazingEdge(0),.0352,cu,103,16)
 b.tube(glazingEdge(.052),.0089,leather,104,9)
 for(let s of [0,1]){
    const pt=canopy(0,s),top=canopy(1,s)
    b.rod(pt,top,.026,burnt,.017,19)
    b.bead(top,.0168,amber,18,12)
    b.bead(pt,.0349,amber,20,13)
 }
 for(let k=0;k<=12;k++){
   const u=.027+.946*k/12
   const [x,y,z]=canopy(0,u),d=V(cos(PI*u),.422,.782*sin(PI*u)).normalize()
   rivet(b,V(x,y,z).addScaledVector(d,.033).toArray(),d.toArray(),.00761)
 }
 // Instruments face the pilot. Both large dials have working needles.
 b.place([0,.668,.214],[-.222,PI,0,'YXZ'],()=>{
    const panel=[[-.408,-.075],[-.391,.045],[-.328,.096],[-.181,.134],[0,.151],[.183,.135],[.333,.099],[.39,.037],[.406,-.073],[.21,-.091],[.12,-.131],[-.119,-.13],[-.216,-.09]]
    b.plaque(panel,-.141,.142,.018,cut)
    b.plaque(panel.map(([x,y])=>[x*.982,y*.912]),-.021,.029,.015,gunmetal)
    for(let i=-1;i<=1;i++){
       const x=i*.176,y=.037-.014*abs(i),r=i?.058:.084
       b.rod([x,y,.021],[x,y,.045],r,cut,r,22)
       b.ring([x,y,.048],r*.916,r*.916,.0071,brass,null,52,11)
       b.rod([x,y,.041],[x,y,.049],r*.81,i===1?lacquer(0x284c4c):0xffe7b6,r*.81,28)
       compass(b,i,x,y,r)
    }
    for(let s of sides){
      b.rod([.303*s,-.004,.018],[.303*s,-.004,.032],.034,gunmetal,.0305,28)
      b.ring([.303*s,-.004,.031],.027,.027,.0068,steel)
      b.ball(.303*s,-.004,.036,.02,.02,.014,glow(s===1?0x9fe6af:0xff6335))
      rivet(b,[s*.371,-.028,.023],[0,0,1],.011)
    }
 })
 for(let i=-1;i<=1;i++){
   let y=.037-.014*abs(i),r=i?.058:.084
   let p=V(-i*.176,.668+y*cos(.222)+.057*sin(.222),.214+y*sin(.222)-.057*cos(.222))
   b.node('dial'+i,'root',...p.toArray())
   b.rod([0,-r*.182,0],[0,r*.692,0],.0034,i===1?rim:0x9f3216,.0013,9)
   b.bead([0,-r*.174,0],.0038,brass,14,8)
   b.rod([0,0,-.017],[0,0,.003],.0057,brass,.0052,17)
   b.bead([0,0,0],.008,cut)
 }
 b.at('root')
 // Recessed linear guide. The pedestal and controller lock forward together.
 b.pad(0,-.131,.251,.057,.054,.173,gunmetal,.37)
 b.pad(0,-.071,.251,.062,.022,.178,steel,.55)
 for(let z of [.1,.394])for(let s of sides)rivet(b,[s*.052,-.125,z],[s,0,0],.0076)
 for(let s of sides)b.rod([.052*s,-.058,.088],[.052*s,-.058,.438],.009,brass)
 b.node('stickBase','root',0,.118,.116)
 b.pad(0,-.062,.005,.074,.099,.055,gunmetal,.57)
 b.pad(0,-.157,.005,.069,.014,.042,steel,.34)
 for(let side of sides){
    b.pad(side*.051,-.174,.003,.012,.011,.033,burnt,.38)
    b.rod([side*.051,-.176,-.026],[side*.051,-.176,.035],.008,brass,.008,15)
 }
 for(let sign of sides){
    b.rod([sign*.063,-.147,.005],[sign*.074,-.147,.005],.015,brass,.012,15)
    b.bead([sign*.074,-.147,.005],.0055,shine)
 }
 b.rod([-.076,0,0],[.076,0,0],.043,brass,.043,30)
 for(let s of sides){
    const x=a=>[s*a,0,0]
    b.rod(x(.075),x(.078),.0331,cut,.0328,23)
    b.rod(x(.078),x(.082),.0281,steel,.0224,23)
    b.rod(x(.082),x(.089),.0178,brass,.015,6)
 }
 b.node('guide','root',0,.118,.116)
 b.rod([0,0,0],[0,.142,0],.035,steel,.034,19)
 b.rod([0,.098,0],[0,.145,0],.038,brass,.034,20)
 b.node('piston','guide')
 b.rod([0,0,0],[0,.450355,0],.026,shine,.024,18)
 b.node('yoke','root',0,.118,.116)
 b.place([0,-.118,-.116],null,()=>{
 // A cross pin and two cheek plates cover the transition from the
 // polished column to the swept-back yoke. Washer and hex cap share the pin.
 b.rod([0,.517,.075],[0,.563,.07],.0287,steel,.0314,28)
 b.rod([0,.524,.0743],[0,.533,.0734],.0301,brass,.0308,26)
 b.rod([0,.566,.07],[0,.601,.021],.026,gunmetal,.025,24)
 b.rod([-.038,.566,.07],[.038,.566,.07],.0368,gunmetal,.0368,32)
 for(const s of sides){
    const ax=k=>[s*k,.566,.07]
    b.rod([.032*s,.566,.07],[.039*s,.596,.031],.0185,steel,.024,18)
    b.rod(ax(.033),ax(.043),.0294,steel,.0266,28)
    b.rod(ax(.041),ax(.047),.0188,brass,.0187,26)
    b.rod(ax(.0467),ax(.05),.0121,cut,.0119,24)
    b.rod(ax(.049),ax(.052),.0094,shine,.0084,6)
 }
 b.tube([[-.125,.618,-.039],[-.099,.612,-.011],[0,.609,.022],[.099,.612,-.011],[.125,.618,-.039]],.0179,shine,22,11)
 b.pad(0,.589,.013,.069,.044,.046,gunmetal,.523)
 for(let s of sides){
   handhold(b,true,s)
 }
 })
 b.at('root')
 for(let s of sides){
   // Footboards, control cable covers, heel stops and passenger handholds.
   for(let [y,z] of [[-.112,-.009],[-.079,-.808]]){
     b.node('footboard'+(z>-.55?'B':'A')+s,'root')
     b.pad(s*.127,y-.022,z,.087,.044,.137,gunmetal,.462,[.104,0,0])
     b.pad(s*.127,-.139,z,.071,.047,.077,steel,.42)
     b.pad(s*.127,y+.022,z,.081,.009,.133,steel,.391,[.104,0,0])
     const slope=Math.atan(.104)
     // Rubber insert and shallow chevrons track the same plane as each
     // sole. Brass clamps hold the heel corners down against the plate.
     b.pad(s*.127,y+.0312,z,.078,.00405,.129,seal,.427,[slope,0,0])
     for(let i=-6;i<=6;i++){
        let X=s*.127,dz=i*.0185
        for(const a of sides){
           const tip=[X+a*.069,y+.033225-.104*(dz-.006),z+dz-.006]
           b.rod([X,y+.033225-.104*dz,z+dz],tip,.00266,cut,.00266,12)
        }
     }
     for(let a of sides)for(let d of [-.117,.117]){
       const x=s*.127+a*.076
       b.rod([x,y+.026-d*.104,z+d],[x,y+.035-d*.104,z+d],.0063,brass,.0052,16)
     }
   }
   b.at('guard'+s).place([-s*.39,.142,1.357],null,()=>{
     handhold(b,false,s)
     const {guide,pin}=clutchLink(s)
     const drive=pin.clone().sub(guide).normalize()
     const sockets=t=>guide.clone().addScaledVector(drive,t)
     b.rod([s*.431,.58,-.871],sockets(-.012),.0147,brass,.0111,18)
     b.rod(sockets(-.031),sockets(-.003),.0119,burnt,.0086,21)
     b.rod(sockets(-.007),sockets(.002),.0102,shine,.0108,20)
     // Outer sheath and the bands securing it to the forward rail.
     let hose=[sockets(-.014).toArray(),[s*.427,.488,-.774],[s*.428,.332,-.759],
         [s*.428,.194,-.723],[s*.429,.111,-.697],[s*.447,.059,-.721]]
     b.tube(hose,.0091,seal,36,14)
     for(let j of [1,2,3]){
       let [x,y,z]=hose[j]
       b.rod([x,y+.009,z],[x,y-.009,z],.0118,brass,.0122,17)
       b.rod([x,y,z],[.442*s,y,[-.82,-.84,-.797,-.76][j]],.0077,burnt,.0119,16)
     }
   })
   // A steel inner cable slides into the sheath, terminated by a ferrule.
   b.node('cable'+s,'guard'+s)
   b.rod([0,0,0],[0,1,0],.00321,shine,.00312,13)
   b.rod([0,.817,0],[0,.96,0],.00509,brass,.0047,16)
   b.at('root')
   for(let k of [-1,1]){
     b.tube([[.176*s,.681,.234],[.352*s,.536,.261],[.351*s,.349,.233],[.337*s,.103,.205],[s*.284,-.125,.106],[s*.361,-.147,-.281]].map(([x,y,z])=>[x+k*.016,y,z]),.009,k>0?steel:burnt,25,6)
   }
 }
 // Throttle quadrant slides toward the nose on a separate channel.
 b.pad(-.421,.035,.232,.023,.036,.089,gunmetal,.447)
 b.pad(-.444,.037,.231,.006,.017,.078,cut,.49)
 for(const y of [.015,.058])b.rod([-.447,y,.151],[-.447,y,.294],.0064,brass,.0064,13)
 for(const z of [.162,.264]){
    b.pad(-.424,-.048,z,.018,.11,.019,steel,.359)
    b.pad(-.424,-.142,z,.037,.025,.036,gunmetal,.48)
 }
 b.node('rack','root',-.422,.035,-.004)
 b.rod([0,0,0],[0,0,.184],.0128,steel,.0128,19)
 b.rod([0,0,.011],[0,0,.045],.0168,brass,.0168,19)
 b.bead([0,0,0],.021,steel,16,11)
 b.node('throttle','root',-.354,.035,-.004)
 b.rod([-.039,0,0],[-.463+.354,0,0],.017,shine,.015,19)
 b.rod([-.086,0,0],[-.113,0,0],.021,brass,.02,22)
 b.rod([-.112,0,0],[-.118,0,0],.015,steel,.014,6)
 b.place([.354,-.035,.004],null,()=>{
 b.pad(-.354,.035,-.004,.057,.047,.142,steel,.372)
 for(let s of sides){
    let pt=[-.36,.318+.039*s,-.061+.056*s]
    b.rod([-.36,.061,s*.061],pt,.014,gunmetal,.0097,8)
    b.ball(...pt,.033,.037,.033,s===1?copper(0xc64426):lacquer(0x42342f),[0,0,-s*.083],24,17)
 }
 })
 b.at('root')
}

export const chordSteps=32,spanSteps=108
// Four hinged, cambered membranes. Span is local x and the chord is
// parallel to z. The taper, vein junctions and leading edge are shared.
function flappers(b){
 for(let s of sides)for(let fore of [1,-1]){
   b.at('root')
   let lead=fore===1,h=lead?-.176:-.226,z=lead?.453:.123
   let metal=lead?amber:cu
   b.rod([.441*s,h,z],[.614*s,h,z],.142,cut,.117,42)
   b.rod([.452*s,h,z],[.632*s,h,z],.134,metal,.104,42)
   b.rod([.604*s,h,z],[.683*s,h,z],.087,gunmetal,.086,46)
   b.rod([.626*s,h,z],[.648*s,h,z],.094,brass,.094,38)
   // Split clevis and eccentric link share the flap spindle. Bronze washers
   // remain on the driving shaft and the moving fork pivots about local Z.
   b.fine(()=>{
      for(let k of sides){
         b.pad(.646*s,h,z+.078*k,.078,.064,.0185,metal,.5)
         b.rod([.678*s,h,z+.096*k],[.678*s,h,z+.105*k],.039,cut,.037,24)
         b.rod([.678*s,h,z+.098*k],[.678*s,h,z+.117*k],.026,brass,.022,6)
      }
      for(let j=0;j<8;j++)rivet(b,[.641*s,h+.083*cos(j*tau/8),z+.083*sin(j*tau/8)],[s,0,0],.0087)
      b.tube([[.523*s,h+.096,z],[.571*s,h+.142,z],[.605*s,h+.119,z+.068*fore],[.626*s,h+.061,z+.069*fore]],.0079,burnt)
   })
   journal(b,s,fore,h,z)
   const span=lead?1.819:1.744
   const skinAt=(t,w)=>{
     let row=Math.pow(Math.max(0,sin(PI*t)),.615)*(.271+.103*t)
     row*=(lead?.974:.864)*(.29+.71*ease((t-.056)/.186))
     let sweep=lead?.545:-.351,curve=lead?-.168:-.042
     // A scallop on the two inboard edges lets the spars feather past
     // one another as the arms sweep into the folded detents.
     let relief=(1.-ease((t-.155)/.426))*.238*max(0,-fore*w)
     let chord=t*sweep+(1.-t)*t*curve+row*w*(1.-relief)
     let arch=t*(1.-t)*(.085+.071*fore)+.035*(1-w*w)*sin(PI*t)
     return [span*s*t,arch+.033*w*(1.-t)*sin(PI*t),chord]
   }
   b.node('wing'+s+'_'+fore,'root',.752*s,h,z)
   b.bead([0,0,0],.045,steel,34,21)
   b.rod([.012*s,0,0],skinAt(.105,.101),.046,steel,.021,19)
   b.bead(skinAt(.104,.101),.0215,amber,16,9)
   b.fine(()=>{
      for(let k of sides){
        const foot=[.032*s,0,.035*k],fork=skinAt(.106,k*.51),blade=skinAt(.157,k)
        b.rod(foot,fork,.0187,brass,.0098,15)
        b.rod(fork,blade,.0108,metal,.0063,14)
        b.bead(blade,.0086,brass,12,9)
        b.bead(fork,.0116,brass,15,10)
        b.rod(foot,skinAt(.135,k),.0141,metal,.0084,14)
      }
      b.rod(skinAt(.062,.071),skinAt(.083,.082),.041,brass,.033,24)
   })
   b.patch(chordSteps,spanSteps,(t,w)=>skinAt(.5-.5*cos(PI*t),w*2-1),wing(lead?0xffefd8:0xc9ebff),false)
   lace(b,skinAt,fore,brass,steel,amber)
 }
}
// The vehicle contains only the vehicle. Both occupants have complete,
 // independently posed bodies that can leave the cabin.
function build(){
 const b=new Workshop()
 base(b)
 // Short pieces in the suspension, inlet and lamp housings form the
 // outline together. Keep the assembly connected at every distance.
 const shell=b.parts.length
 hull(b);skids(b)
 const cabinStart=b.parts.length
 cabin(b);dashboard(b)
 const wingStart=b.parts.length
 flappers(b)
 // Keep complete fittings together. A distant draw uses a prefix of
 // the same index buffer, never a second copy of the vehicle.
 const medium=[0,0]
 for(const [index,part] of b.parts.entries()){
    const g=part.g
    g.computeBoundingBox()
    const {min:a,max:z}=g.boundingBox
    const size=max(z.x-a.x,z.y-a.y,z.z-a.z)
    const structural=index>=shell&&index<cabinStart||index>=wingStart||part.ink[1]===7||part.ink[1]===10
    part.detail=part.detail||!structural&&size<.148?2:!structural&&size<.489?1:0
    if(part.detail!==2){
       const clear=part.ink[1]===7||part.ink[1]===8
       medium[+clear]+=g.index?.count??g.attributes.position.count
    }
 }
 // Workshop sorts by detail and keeps the first interval as 'simple'.
 const model=b.finish()
 model.body.medium=medium[0];model.translucent.medium=medium[1]
 return model
}
export const sillTravel=.14
export {build as aircraftModel,wingsAt as wingPose}
// The vertical actuator is pinned at both ends. Both sleeves retain
// their lengths and slide along the line joining the two eyes.
export function couple(n,s,f){
 const k=s+'_'+f,joint=n['wing'+k],cam=n['cam'+k]
 const carrier=n['knuckle'+k],pump=n['pump'+k]
 cam.rotation.z=carrier.rotation.z=joint.rotation.z
 joint.position.set(.074*s,0,0).applyQuaternion(carrier.quaternion).add(carrier.position)
 const line=V(.035*s,.005,.028*f).applyQuaternion(cam.quaternion).add(cam.position).sub(pump.position)
 n['pushrod'+k].position.y=line.length()
 pump.quaternion.setFromUnitVectors(Y,line.normalize())
}
function wingsAt(n,phase,power=0,fold=[1,1]){
 for(let s of sides)for(let f of sides){
   let front=f===1,joint=n['wing'+s+'_'+f]
   let stroke=sin(phase+(front?0:PI+.826))
   let w=fold[s===1?0:1]
   // Fore-and-aft rocker at the wrist. Each tip makes one shallow
   // figure eight per downstroke and recovery. The front and rear
   // spars sweep together where they pass, then diverge near reversal.
   // Unfold the two vanes into separate tracks in the airstream.
   // The rear pair trails the front one's reversal by 47 degrees.
   const sweep=w*(.062*power*sin(2.*phase-.761+(front?0:.33))+.021*f*sin(phase-.141)-f*(.071+.052*power))
   joint.rotation.set((front?.064:-.078)-.214*cos(phase+(front?0:.826))*f,s*sweep,
      s*(w*((front?.165:-.058)+(.242+.225*power)*stroke)+(1.-w)*1.295),'ZXY')
   couple(n,s,f)
 }
 for(let i=-1;i<=1;i++)n['dial'+i].rotation.set(-.222,PI,1.94-power*3.879+i*1.229+.023*sin(phase+i),'YXZ')
}
