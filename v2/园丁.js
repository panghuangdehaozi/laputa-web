import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {colored} from './彩绘.js'
import {songbird} from './黄雀.js'
import * as T from 'three'
import {V,tau,Workshop,seeded,iron,cloth,lacquer,glow,moss,copper} from './旧城部件.js'
const {sin,cos,abs,max,min,floor,sqrt,hypot,PI}=Math
const old=iron(0x9e7756),ochre=iron(0xb79067),dull=iron(0x76533b),edge=iron(0xdcb67b)
const dark=0x3b302b,groove=0x281f19,shaft=0x51443c
const enamel=lacquer(0x645549),ruby=glow(0xff6336),gold=iron(0xeec782)
const sides=[-1,1],r90=PI/2
const yUp=V(0,1,0),down=V(0,-1,0),clamp=T.MathUtils.clamp
const hipY=1.515,femur=.68,tibia=.645
const torsoY=1.945,shoulderY=.747
const axis=[r90,0,0]
const armWidth=[.137,.141,.149,.152,.147,.136,.119]
const cuffHeights=[.324,.223,.223,.223,.224,.219,.221]
const chest=[
 [0,0,0],[0,.258,.242],[.008,.288,.247],[.021,.301,.256],[.094,.349,.286],
 [.193,.407,.327],[.321,.461,.366],[.452,.494,.391],[.544,.506,.408],
 [.558,.505,.409],[.57,.493,.402],[.574,.477,.39],
 [.577,.499,.399],[.585,.508,.41],[.635,.505,.41],[.691,.493,.402],
 [.763,.467,.382],[.823,.423,.347],[.875,.356,.301],[.917,.262,.231],
 [.945,.154,.15],[.951,.113,.109],[.951,0,0]
]
function shellR(y){
  for(let j=2;j<chest.length;j++){
    let a=chest[j-1],b=chest[j]
    if(y<=b[0]){
       let t=clamp((y-a[0])/(b[0]-a[0]),0,1)
       return [T.MathUtils.lerp(a[1],b[1],t),T.MathUtils.lerp(a[2],b[2],t)]
    }
  }
  return [.095,.093]
}
export function chestPoint(a,y,overshoot=.001){
   const [x,z]=shellR(y)
   return [sin(a)*(x+overshoot),y,cos(a)*(z+overshoot)]
}
function pin(b,x,y,z,s=.01){
 b.ball(x,y,z,s,s,.39*s,groove,null,9,5)
 b.ball(x,y+.0006,z+s*.23,.7*s,.7*s,.49*s,edge,null,9,5)
}
function patina(b){
 const u=seeded(92122)
 // Irregular lichen follows the exact radius of each shell course.
 for(let [a,h,x,y] of [[.413,.337,.256,.172],[-1.04,.64,.11,.081],[-.932,.46,.14,.051],[2.72,.514,.174,.217],[-2.51,.63,.232,.156]]){
   const l=Array.from({length:21},()=>u(.62,1.16))
   b.patch(4,21,(s,t,j,i)=>{
      let w=t*l[i]*u(.94,1.066)
      return chestPoint(a+sin(s*tau)*x*w,h+cos(s*tau)*y*w,.0024)
   },iron(0x90845a))
   for(let j=0;j<8;j++){
      let dir=u(0,tau),rad=u(.63,1.43),angle=a+x*rad*sin(dir)
      const p=chestPoint(angle,h+y*rad*cos(dir),.003)
      b.ball(...p,u(.007,.022),u(.008,.025),.003,iron(u()>.4?0x938051:0x819155),[0,angle,0],7,4)
   }
 }
}
function chestShell(b){
 b.node('trunk','hip',0,torsoY-hipY,0)
 b.shell(chest,old,44)
 b.shell([[.559,.489,.391],[.567,.504,.408],[.577,.499,.402],[.581,.478,.39]],groove,44)
 b.shell([[.001,.182,.191],[.002,.272,.241],[.012,.291,.25],[.023,.295,.247]],dark,36)
 b.shell([[.923,.093],[.948,.15],[.957,.145],[.962,.121],[1.006,.107],[1.078,.093],[1.113,.11]],shaft,25)
 for(let j=0;j<6;j++){
    let y=.961+j*.021
    // Two retaining hoops bracket the flexible rings of the neck.
    const hoop=j===1||j===4
    b.ring([0,y,0],.12-.004*j,.12-.004*j,hoop ? .0061 : .0044,hoop?ochre:groove,axis)
 }
 for(let s of sides){
   // Raised oval plates, each following the transverse curve of the chest.
   b.place([.277*s,.555,.349],[0,.461*s,0],()=>{
     b.ball(0,0,0,.092,.164,.052,groove,null,21,14)
     b.ball(0,0,.012,.085,.153,.063,ochre,null,22,15)
     b.ring([0,0,.022],.081,.146,.0036,dull,null,30)
   })
   b.ball(.459*s,shoulderY-.016,0,.069,.138,.152,dark,[0,0,-.11*s],20,15)
   b.ball(.586*s,shoulderY,0,.15,.147,.146,old,null,31,21)
   b.ring([.589*s,shoulderY,0],.131,.137,.008,dull,[0,r90,0])
   b.place([.302*s,.629,-.307],[0,s*(PI-.61),.023*s],()=>{
     b.pad(0,0,0,.076,.126,.027,groove,.42)
     b.pad(0,.002,.007,.069,.122,.029,old,.42)
     pin(b,.039*s,-.066,.036,.012)
   })
   b.fine(()=>{
     let path=[]
     for(let [a,y] of [[2.423,.568],[2.417,.47],[2.409,.389],[2.278,.344],[2.20,.306],[2.17,.242],[2.047,.193]])path.push(chestPoint(s*a,y,.002))
     b.tube(path,.00438,groove,12,5)
     for(let [a,y] of [[.293,.616],[.689,.575],[1.07,.57],[2.136,.60],[2.94,.622],[2.436,.35],[1.31,.334]]){
       const xyz=chestPoint(s*a,y,.0037)
       b.place(xyz,[0,a*s,0],()=>pin(b,0,0,0,.012))
     }
   })
 }
 // Enamel signal recessed below the bronze, a worn triangle inside
 // two bevels. The small bright line is the exposed edge of the glass.
 b.place([0,.702,.403],[-.218,0,0],()=>{
   const shape=[[-.046,.025],[-.039,.036],[.037,.036],[.046,.023],[.039,.006],[.012,-.032],[0,-.041],[-.014,-.031],[-.041,.007]]
   b.plaque(shape,-.014,.022,.006,groove)
   const inner=f=>shape.map(([x,y])=>[x*f,y*f])
   b.plaque(inner(.9),.004,.007,.003,dull)
   b.plaque(inner(.784),.011,.004,.002,glow(0x9d1920))
   b.plaque(inner(.48),.016,.003,.002,glow(0xda322d))
   b.ball(-.008,.011,.022,.009,.004,.002,glow(0xffcb92))
 })
 b.fine(()=>{
   patina(b)
   const u=seeded(737432)
   for(let i=0;i<38;i++){
     let a=u(0,tau),y=u(.072,.864),s=u(.003,.044),d=u(-.034,.034)
     b.tube([chestPoint(a,y),chestPoint(a+d*.7,y+s*.47),chestPoint(a+d,y+s)],u(.0006,.0021),i%3?dull:edge,3,4)
   }
 })
}
function head(b){
 const bronze=[0x73634a,1.256],maskAlloy=[0xcfaf71,1.339]
 b.node('head','trunk',0,1.072,0)
 // The helmet is a spun, gently sloping bell, wider along its lower edge.
 b.shell([[-.009,0],[-.009,.156,.163,-.018],[-.002,.181,.182,-.016],
   [.009,.184,.184,-.015],[.093,.184,.184,-.011],[.184,.175,.171,-.009],[.245,.163,.153,-.004],
   [.295,.144,.135,0],[.341,.116,.11,.003],[.382,.076,.071,.003],
   [.402,.038,.036,.005],[.408,0]],bronze,51)
 b.shell([[-.012,.102],[-.01,.172,.175,-.015],[-.005,.183,.184,-.015],[.003,.183,.184,-.015]],groove,36)
 b.ring([0,.013,-.015],.182,.182,.0048,dull,axis,34)
 // An off-axis double eyepiece. The two lenses differ in diameter, depth
 // and height, as on the supplied front and profile sheets.
 const mask=[[-.155,.193],[-.141,.204],[-.112,.215],[-.056,.227],[-.009,.241],[.044,.269],[.072,.274],
 [.105,.267],[.133,.253],[.153,.225],[.165,.19],[.166,.161],[.156,.13],[.141,.11],[.119,.092],[.09,.084],
 [.059,.086],[.039,.083],[.01,.066],[-.033,.063],[-.083,.068],[-.126,.081],[-.15,.102],[-.163,.136],[-.163,.169]]
 // Roll light around the sides of the pressed visor while leaving
 // the bevels and the flat optical front as separate machined faces.
 // Cut each corner on the same contour for all three laminations.
 // The outer bevel then has a continuous arc across the high eyebrow.
 const outline=mask.flatMap(([x,y],i)=>{
    const [a,b]=mask[(i+1)%mask.length]
    return [[.75*x+.25*a,.75*y+.25*b],[.25*x+.75*a,.25*y+.75*b]]
 })
 const plate=(...args)=>toCreasedNormals(b.plaque(outline,...args),.61)
 plate(.077,.117,.011,dull)
 for(let s of sides){
   b.place([s*.133,.155,.083],[0,s*r90,0],()=>{
     b.ball(.023*s,.002,0,.093,.064,.047,old)
     b.rod([.047*s,0,.026],[.047*s,0,.049],.021,groove,.019)
     b.bead([.047*s,0,.049],.012,ochre)
   })
 }
 plate(.19,.018,.011,groove)
 plate(.206,.018,.0056,maskAlloy)
 for(let [x,y,r] of [[-.097,.146,.045],[.083,.187,.069]]){
   b.place([x,y,.226],null,()=>{
     b.rod([0,0,-.005],[0,0,.013],r*1.08,groove,r*1.06,26)
     b.ring([0,0,.014],r*.958,r*.958,r*.092,enamel)
     b.rod([0,0,.012],[0,0,.015],r*.826,0x281f16,r*.798,26)
     b.ring([0,0,.016],r*.647,r*.647,r*.071,dull)
     b.ball(0,0,.017,.638*r,.638*r,r*.26,lacquer(0x0e191a),null,20,12)
     b.ring([0,0,.017+.192*r],r*.413,r*.413,r*.025,lacquer(0x775538))
     b.ball(-r*.25,.252*r,.017+.217*r,r*.086,r*.062,.0022,glow(0xaba889))
     b.ball(r*.232,-r*.19,.017+.234*r,r*.031,r*.023,.0013,glow(0x688392))
   })
 }
 for(let y of [.119,.174]){
   b.ball(-.021,y,.228,.014,.014,.0048,groove,null,12,7)
   b.ball(-.021,y,.231,.01,.01,.006,glow(0xc83933),null,12,7)
   b.ball(-.024,y+.004,.236,.003,.0034,.002,glow(0xffc6a6),null,7,4)
 }
 b.rod([-.011,.064,.161],[-.011,.064,.232],.016,groove,.013,13)
 for(let i=0;i<3;i++){
    const z=.171+.006*i
    b.rod([-.027,.016+i*.011,z],[.006,.016+i*.011,z],.0024,groove,.0024,8)
 }
 b.fine(()=>{
   for(let i=0;i<4;i++){
     let y=.04+.009*i
     b.tube(Array.from({length:8},(_,j)=>{let a=.8+.061*j;return [.185*sin(a),y,.185*cos(a)-.012]}),.0019,dull,9,4)
   }
   for(let a of [-1.4,-.71,1.28,2.9])b.tube([[.181*sin(a),.125,.18*cos(a)-.012],[.175*sin(a+.035),.175,.175*cos(a+.035)-.01],[.172*sin(a+.036),.194,.173*cos(a+.036)-.008]],.0013,dull,4,4)
 })
}
function hip(b){
 b.node('hip','root',0,hipY,0)
 b.shell([[-.086,.061,.088],[-.08,.115,.137],[-.036,.17,.187],[.036,.239,.221],[.106,.287,.242],[.164,.308,.249],[.237,.304,.243],[.27,.296,.237],[.285,.271,.218],[.285,0]],old,32)
 b.shell([[.274,.249,.213],[.283,.277,.225],[.293,.267,.223],[.295,.213,.203]],groove,28)
 b.shell([[.283,.182],[.297,.202],[.355,.214],[.421,.211],[.451,.189]],shaft)
 b.pad(0,.202,.237,.097,.101,.026,groove,.66)
 b.pad(0,.205,.25,.089,.092,.024,ochre,.6)
 b.ring([0,.411,0],.205,.205,.0086,dark,axis)
}
// Slightly convex, flared arm and leg courses with an undercut around the cuff.
function segment(b,y0,y1,x,z,ink,bulge=0){
 let h=y0-y1
 b.shell([[y1,0],[y1,x*.776,z*.767],[y1+.006,x*.926,z*.912],
 [y1+.019,x*.98,z*.974],[y1+h*.46,x,z],[y0-.028,x*.965,z*.962],
 [y0-.01,x*(.916+bulge),z*.926],[y0,x*(.808+bulge),z*.821],[y0,0]],ink,24,.832)
 // Raised lips catch the key light above the dark cuff.
 b.shell([[y1+.006,x*.916,z*.904],[y1+.009,x*.953,z*.932],
          [y1+.011,x*.966,z*.951],[y1+.0125,x*.947,z*.931]],dull,24,.832)
 b.shell([[y0-.013,x*.931,z*.939],[y0-.011,x*.937,z*.947],
          [y0-.008,x*.923,z*.916],[y0-.006,x*.861,z*.871]],iron(0xc49769),24,.832)
}
function knee(b,s){
 b.node('thigh'+s,'root')
 b.ball(0,0,0,.132,.134,.125,shaft)
 b.rod([0,.001,0],[0,-femur,0],.094,groove,.089)
 b.shell([[-.227,0],[-.22,.131,.118],[-.201,.146,.121],[-.1,.146,.127],[-.016,.134,.123],[.057,.11,.09],[.084,.081,.062],[.087,0]],old,18,.757,
    (p,a,i)=>[p[0]+s*(i<=3?.022:.04),p[1]+s*p[0]*(i<3?0:i===3?.45:.944),p[2]])
 segment(b,-.223,-.432,.145,.122,ochre)
 segment(b,-.445,-femur+.014,.137,.118,old)
 b.node('shin'+s,'root')
 b.ball(0,0,0,.111,.11,.103,shaft)
 b.rod([0,0,0],[0,-tibia-.005,0],.084,groove,.08)
 for(let side of sides){
    b.rod([side*.094,0,0],[side*.127,0,0],.066,dark,.06)
    b.rod([side*.12,0,0],[side*.131,0,0],.048,enamel,.046)
 }
 segment(b,-.013,-.219,.131,.119,old)
 segment(b,-.232,-.421,.125,.115,ochre)
 segment(b,-.433,-.611,.115,.112,old)
 b.node('foot'+s,'root')
 b.ball(0,.211,0,.096,.093,.091,shaft)
 const profile=[[.006,.117,.228,.099],[.016,.131,.25,.11],[.048,.135,.254,.11],[.075,.136,.239,.095],[.097,.132,.206,.067],[.127,.129,.178,.044],[.147,.125,.147,.017],[.188,.111,.119,.008],[.216,.099,.096],[.226,.059,.058],[.227,0]]
 b.shell(profile,old,22,.568)
 b.shell([[.002,0],[.003,.121,.235,.107],[.009,.135,.246,.11],[.023,.135,.251,.11],[.032,.13,.241,.11]],dark,22,.57)
 for(let k of sides)b.pad(.067*k,.054,.302,.069,.049,.084,k===s?ochre:old,.47)
 b.tube([[-.129,.028,.183],[-.121,.098,.167],[0,.128,.153],[.121,.098,.167],[.129,.028,.183]],.0061,groove)
 b.tube([[-.124,.045,.082],[-.11,.144,.064],[0,.178,.052],[.11,.144,.064],[.124,.045,.082]],.0041,dull)
}
function forelimb(b,s){
 for(let j=0;j<7;j++){
   const name='sleeve'+s+'_'+j,r=armWidth[j],len=cuffHeights[j]
   if(j===0)b.node(name,'trunk',s*.589,shoulderY,0)
   else b.node(name,'sleeve'+s+'_'+(j-1),0,-cuffHeights[j-1],0)
   b.rod([0,.004,0],[0,-len-.031,0],r*.709,groove,r*.737)
   b.rod([0,-len+.04,0],[0,-len-.015,0],r*.788,shaft,r*.741)
   segment(b,j===0?-.111:-.009,-len+.014,r,.84*r,j%3===1?ochre:old)
   // A burnished edge on the upper arm, a recessed service plate on
   // the forearm. Keep both on their own casting as the sleeve bends.
   if(j===1||j===4||j===5){
      const worn=j===1
      const centre=(worn?.78:.43)*s
      const trim=(shift,start,finish,radius,depth,ink)=>{
         b.patch(6,6,(u,t)=>{
            const a=centre+shift+(2*u-1)*radius*(.79+.21*sin(PI*t))
            const y=start+(finish-start)*t
            // Follow the flared sleeve. The ends tuck into the casting.
            const lip=depth+.003*sin(PI*t)-.012*abs(t-.5)**2
            const round=x=>Math.sign(x)*abs(x)**.832
            return [(r+lip)*round(sin(a)),y,(r*.84+lip)*round(cos(a))]
         },ink,false)
      }
      if(worn){
         trim(.07*s,-.18,-.035,.051,.0008,iron(0xc49963))
      }else{
         const width=j===4?.257:.185
         trim(0,-len+.035,-.031,width,.002,groove)
         trim(0,-len+.044,-.039,width*.78,.005,j===4?copper(0xb1845b):iron(0x86704b))
         const x=Math.sign(centre)*abs(sin(centre))**.832,z=cos(centre)**.832
         for(const y of [-len+.067,-.064]){
            const stud=d=>[x*(r+d),y,z*(r*.84+d)]
            b.rod(stud(.003),stud(.012),.012,shaft,.011,8)
            b.rod(stud(.012),stud(.015),.0087,edge,.008,6)
         }
      }
   }
   // A flanged bearing at the elbow and a narrow ferrule at the
   // wrist. They rotate with the existing joint, in the same mesh.
   if(j===0){
      // A vertical yoke turns with the arm under its moss-covered cap.
      // Keep the bearing concentric with the actual shoulder pivot.
      // A dark, worn bronze seat picks up a narrow reflected edge
      // between the shoulder ball and the bright outer washer.
      b.ring([0,-.127,0],.131,.112,.013,iron(0x584334),axis,22,5)
      b.ring([0,-.142,0],.134,.113,.008,ochre,axis,22,5)
      const pivot=z=>[0,0,z]
      // A rounded copper seat picks up a different arc of sky as the
      // joint rolls. Only a thin line of the recessed seat stays dark.
      b.rod(pivot(.114),pivot(.151),.072,dull,.066,20)
      // The pin polishes the high spots as it turns. Mark the bearing
      // surfaces separately from the unworked, oxidised casting.
      const turned=ink=>[ink,2.23]
      b.ring(pivot(.149),.063,.063,.007,turned(0xdeae6b),null,24,6)
      b.rod(pivot(.151),pivot(.159),.054,turned(0xbb8b56),.05,20)
      // An unpolished bronze counterbore between the washer and bolt.
      b.rod(pivot(.159),pivot(.163),.038,[0x5b4332,2.37],.036,12)
      b.rod(pivot(.163),pivot(.166),.022,turned(0xc2965a),.02,6)
   }else if(j===3){
      // A split collar ties the outboard pin to a forward-facing
      // keeper. Its dark inlay remains legible from the visitor side.
      b.ring([0,-.113,0],r*1.011,r*.856,.022,groove,axis,24,5)
      b.ring([0,-.113,0],r*1.078,r*.926,.013,copper(0xc79854),axis,24,6)
      const pin=z=>[0,-.113,z]
      b.rod(pin(.115),pin(.153),.046,groove,.043,12)
      b.rod(pin(.153),pin(.162),.034,ochre,.031,12)
      b.rod(pin(.162),pin(.166),.018,shaft,.016,6)
      const cap=(d)=>[s*d,-.103,.012]
      b.rod(cap(r*.77),cap(r+.009),.074,groove,.069,14)
      b.rod(cap(r+.009),cap(r+.018),.061,ochre,.057,14)
      b.rod(cap(r+.018),cap(r+.024),.036,shaft,.033,10)
      b.rod(cap(r+.024),cap(r+.028),.021,edge,.019,6)
   }else if(j===6){
      // Recessed gasket against a rolled brass lip. Both sit just
      // outside the sleeve, so the seam reads from the palm side.
      b.ring([0,-len+.069,0],r*.994,r*.852,.011,groove,axis,20,5)
      b.ring([0,-len+.046,0],r*.991,r*.838,.014,copper(0xc99959),axis,20,6)
   }
   if(j===2+(s>0?1:0))b.fine(()=>{
     b.ball(.041*s,-.177,.094,.054,.023,.009,iron(0x83904b),[0,s*.306,0],9,5)
     b.ball(.029*s,-.146,.096,.033,.026,.006,iron(0x9b945b),[0,s*.304,0],8,5)
   })
 }
 b.node('hand'+s,'sleeve'+s+'_6',0,-cuffHeights[6],0)
 b.shell([[-.254,0],[-.247,.111,.067],[-.231,.122,.074],[-.134,.119,.081],[-.057,.106,.072],[-.021,.081,.06],[-.017,0]],ochre,16,.701)
 b.shell([[-.149,.117,.08],[-.142,.122,.083],[-.137,.119,.081]],dull,15,.718)
 b.rod([0,.021,0],[0,-.026,0],.076,groove,.068)
 for(let finger=0;finger<4;finger++){
   const x=s*(finger-1.5)*.059
   const length=[.274,.305,.281,.227][finger]
   b.node('digit'+s+'_'+finger,'hand'+s,x,-.227,0)
   const path=[[0,0,0],[-.006*s,-.005-length*.41,.004],[-.024*s,-.004-length*.736,.031],[-.059*s,-.001-length,.062]]
   const r=[.031,.032,.031,.0275][finger]
   for(let i=0;i<3;i++){
      b.bead(path[i],r*.933,groove,8,5)
      let f=V(...path[i]).lerp(V(...path[i+1]),.112)
      let t=V(...path[i]).lerp(V(...path[i+1]),.905)
      b.rod(f,t,r,old,i===2?r*.712:r*.96,9)
   }
   b.bead(path[3],r*.658,old,9,6)
 }
 b.node('thumb'+s,'hand'+s,-.082*s,-.071,.02)
 let thumb=[[0,0,0],[-.066*s,-.062,.012],[-.115*s,-.134,.031],[-.13*s,-.219,.066]]
 for(let j=0;j<3;j++){
    b.bead(thumb[j],.039,shaft)
    b.rod(V(...thumb[j]).lerp(V(...thumb[j+1]),.12),V(...thumb[j]).lerp(V(...thumb[j+1]),.916),.041-.004*j,ochre,.039-.004*j)
 }
 b.bead(thumb[3],.028,old)
}


function mossGarden(b){
 const u=seeded(3572101)
 const colors=[0x354d2a,0x536b32,0x708540,0x899f4f,0xabc15e,0xc7d674]
 // Unfurl the pinnae in decreasing pairs around a curved rachis. The
 // outer fronds fall over the seam, short sprouts grow towards the light.
 const frond=seeded(499247),creep=seeded(871749),carpet=[0x394e22,6.48]
 // Ground each little fan in shadow. The two folded sides catch
 // different light, baked into the existing vertex swatches.
 function fanInk(color,rows,lean,finish=1){
    const ink=[]
    for(let j=0;j<=rows;j++)for(let side=-1;side<=1;side++){
       const t=j/rows,k=(.536+.52*t**.64)*(1.+.126*side*lean*t)*finish
       const channel=i=>min(255,Math.round((color>>i&255)*k))
       ink.push(channel(16)<<16|channel(8)<<8|channel(0))
    }
    return ink
 }
 // Tiny lobed leaves grow out of the lip of the cushion. The folded
 // centre, uneven shoulders and turned-down tips catch different light.
 function sorrel(p,a,l,shade,pick=creep){
    const x=sin(a),z=cos(a),k=pick(-.9,.9),tilt=pick(-.84,.31)
    b.patch(4,2,(s,t)=>{
       // Give the tip and stem a tiny width. A collapsed end row would
       // leave one side with a zero normal in the light and outline passes.
       const w=(2*s-1)*max(.042,sin(PI*t)**.53),d=l*(t+.139*w*w)
       const y=l*(.34*sin(t*PI)-.201*abs(w)+tilt*t+k*w*.32)
       return [p[0]+d*x+.479*l*w*z,p[1]+y,p[2]+d*z-.479*l*w*x]
    },[fanInk(colors[shade],4,k),6.14+.063*shade],false)
 }
 function bracken(p,a,size,drop){
    const x=sin(a),z=cos(a),slant=frond(.44,1.28),arc=frond(.65,1.23)
    const spine=(t,w=0,h=0)=>{
       const d=(t*.65+.39*t*t)*size
       return [p[0]+x*d+z*w,p[1]+size*(arc*t-drop*t*t)+h+w*slant*.28,p[2]+z*d-x*w]
    }
    b.tube(Array.from({length:6},(_,i)=>spine(i/5)),.00139,moss(0x8b9635),6,3)
    for(let j=0;j<5;j++)for(const s of sides){
       const start=.14+.158*j+.025*s,span=size*.224*(1.09-.14*j)
       b.patch(3,2,(f,t)=>{
          const edge=(f*2-1)*sin(t*PI)*.069
          return spine(start+t*.189+edge,s*span*t,span*(.28*sin(t*2.9)-.16*abs(edge)*10))
       },moss(colors[Math.floor(frond(1+j*.53,5.95))]),false)
    }
 }
 function tuft(p,len,angle,color){
    let x=sin(angle),z=cos(angle),w=len*u(.073,.176),bend=u(.127,.952)
    const lean=sin(3.173*angle+56*p[1]+9*p[0]),reach=.89+.317*lean
    b.patch(3,2,(f,t)=>{
      let o=t*t*bend*len*reach,dy=t*len*(1.-t*(.26+.134*lean))
      let s=w*(2*f-1)*(.03+sin(PI*(.153+.842*t)))
      return [p[0]+s*z+o*x,p[1]+dy+abs(s)*.33,p[2]-s*x+o*z]
    },moss(fanInk(color,3,lean,.93+.14*lean)),false)
 }
 b.at('trunk')
 for(let sign of sides){
    const start=sign===1?.259:.362,end=sign===1?2.943:2.883
    const edge=s=>{
      let a=s*PI,f=s*tau*3.3+sign*2.1
      const run=.214*Math.pow(max(0,sin(a)),.63)+.121*max(0,sin(f))**3
      const burst=.026*sin(f*3.7)+.014*cos(f*6.2)+.008*sin(337*s+sign)
      // A sliver of bare casting separates the collar from the arm
      // sockets. Let the larger break fall on the side of the raised hand.
      const notch=T.MathUtils.smoothstep(s,.133,.285)*(1-T.MathUtils.smoothstep(s,.315,.517))
      return .928-(.069+run+burst)*min(1,17*s,24*(1.-s))*(1-(sign===1?.66:.45)*notch)
    }
    const anchor=(s,t,o=0)=>{
      let h=T.MathUtils.lerp(edge(s),.944+.006*cos(s*19.),t)
      return chestPoint(sign*(start+(end-start)*s+.026*sin(t*21.+s*5.)+.039*sin(t*7.+s*9.)),h,o)
    }
    b.patch(13,139,(s,t)=>anchor(s,t,.004+.012*sin(t*PI)*creep(.23,1.)),carpet,false)
    for(let i=0;i<50;i++){
       const s=creep(.014,.984),a=sign*(start+s*(end-start))
       const p=anchor(s,creep(-.022,.128),.012)
       for(const j of sides)sorrel(p,a+j*creep(.56,1.51),creep(.016,.047),floor(creep(.2,4.64)))
    }
    for(let i=0;i<96;i++){
       let s=u(.02,.98),a=sign*(start+s*(end-start)),t=Math.pow(u(),1.18)
       const p=anchor(s,t,.009)
       const r=u(.008,.022)
       const tint=colors[min(5,floor(t*3.72+u(0,2.34)))]
       b.ball(...p,r*u(.81,1.694),r*.46,r*.591,moss(tint),[-.697,a,u(-.83,.83),'YXZ'],7,4)
       if(i%9===1)bracken(p,a+frond(-1.5,1.5),frond(.054,.117),frond(.629,1.381))
    }
    b.fine(()=>{
      for(let j=0;j<193;j++){
         let s=u(.01,.99),t=u(),p=anchor(s,t,.018)
         let tint=colors[floor(u(.7,5.97))]
         const height=(.71+.26*cos(28*s+sign*1.7))*(t>.72?1.39:1.)
         for(let k=0;k<2;k++)tuft(p,u(.019,.053)*height,u(0,tau),tint)
      }
      for(let j=0;j<62;j++){
         let s=u(.011,.97),p=anchor(s,u(-.027,1),.013)
         let size=u(.004,.012)
         b.ball(...p,size,size*1.32,size*1.15,moss(colors[floor(u(1,6))]),null,6,4)
      }
    })
    // A mat of saxifrage spreads over the cap of each round shoulder.
    for(let j=0;j<28;j++){
       if(sign===-1&&j>=17)break
       let a=u(0,tau),r=u(.009,sign===1?.091:.069)
       let p=[.586*sign+r*cos(a),shoulderY+sqrt(.144**2-r*r),r*sin(a)]
       let tint=colors[floor(u(1,5.8))]
       b.ball(...p,.025,.008,.022,moss(tint),[sin(a)*.62,0,-cos(a)*.62],10,6)
       b.fine(()=>{
          for(let t=0;t<3;t++)tuft(p,u(.019,.061),u(0,tau),tint)
       })
    }
 }
 // A continuous cushion over each socket, broken at the front into
 // softer clumps, joins the steep shell to the joint at arm's length.
 for(const s of sides){
    const edge=(f,t)=>{
       const a=f*tau
       // A shallow notch above the forward bearing keeps its lip clear
       // when the gardener raises a shoulder to offer the bird.
       const clear=T.MathUtils.smoothstep(cos(a),.18,.885)
       const r=(.144+.004*sin(11*a)+.003*sin(21*a)-.064*clear)*(1-t)
       const x=.574*s+r*sin(a),z=r*cos(a)
       const k=.009*sin(7*a+2*t)+.006*cos(13*a-t)
       return [x,.748+sqrt(max(.001,.156**2-r*r))+k+.019*t-.021*(1-t)**15*(1-clear),z]
    }
    b.patch(8,83,edge,carpet)
    for(let i=0;i<31;i++){
       const f=creep(),a=f*tau
       const p=edge(f,creep(.031,.206))
       const lip=1-.72*T.MathUtils.smoothstep(cos(a),.27,.872)
       for(const j of sides)sorrel(p,a+j*creep(0,1.418),lip*creep(.017,.048),floor(creep(0,4.28)))
    }
    for(let j=0;j<23;j++){
       const p=edge(u(),u(.04,.69)),r=u(.012,.039)
       b.ball(...p,r*.82,r*.371,r*.72,moss(colors[floor(u(0,4))]),null,6,4)
       // Keep the leading edge of the socket open from below. Sprigs
       // behind the lip still grow to their full length.
       const trim=1-.68*T.MathUtils.smoothstep(p[2],.018,.083)
       if(j%4===1)bracken(p,frond(-1.29,1.59),trim*frond(.047,.113),frond(.61,1.41))
       for(let k=0;k<6;k++)tuft(p,trim*frond(.012,.049),frond(0,tau),colors[k%5])
    }
    // A shaded, scalloped bed between the chest and the moving yoke.
    // Pin the short fronds to the same surface, without displacing the
    // sockets, flower stalks or the flight and landing points above.
    const fringe=seeded(52748+s)
    const bed=(a,t)=>{
       const r=sin(PI*t),y=-cos(PI*t)
       const fold=sin(6*a+.8*y+s)+.49*cos(9*a-1.56*y)
       const lip=r*(1+.089*fold*r)
       const x=.112*lip*sin(a)
       return [.445*s+x,.849+.054*y+.16*s*x+.008*fold*r,.116*lip*cos(a)]
    }
    const tones=[]
    b.patch(8,20,(f,t)=>{
       const a=f*tau
       const k=t+.125*sin(PI*t)*sin(6*a+s)
       tones.push(k<.244?0x2d4229:k<.49?0x394f2a:k<.708?0x496333:0x698042)
       return bed(a,t)
    },moss(tones))
    b.fine(()=>{
       for(let k=0;k<7;k++){
          const a=(k-3)*.35+fringe(-.116,.116)
          const p=bed(a,fringe(.51,.687))
          for(const side of sides)sorrel(p,a+side*fringe(.21,1.19),fringe(.017,.036),floor(fringe(1,5)),fringe)
       }
    })
    for(let k=0;k<5;k++){
       const x=s*(.428+k*.016),z=.087*cos(.72*k)
       bracken([x,.883+.009*sin(k),z],s*frond(.27,2.91),frond(.061,.115),.678)
    }
 }
 // Trailing pennywort. Each creeping stem is wrapped to the actual chest
 // profile, so the roots stay seated while the body turns and bows.
 b.fine(()=>{
    for(let [sign,a,y,len] of [[1,.806,.867,.215],[-1,.732,.869,.248],[-1,1.023,.871,.371],[1,2.429,.868,.218],[-1,2.41,.865,.308]]){
       let angle=u(0,tau)
       const edge=(k,off)=>chestPoint((a+.048*sin(angle+k*11.87))*sign,y-k*len,off)
       const row=Array.from({length:11},(_,i)=>edge(i/10,.01))
       b.tube(row,.00234,moss(0x648233),13,4)
       for(let i=2;i<=11;i++){
          let h=i*.084,d=.017+.018*u()*(1.03-h),w=(i%2?.128:-.137),val=u()
          let leaf=val>.57?0x73892e:val<.37?0x547835:0x9ea43c
          b.patch(8,6,(s,t)=>{
             let k=h+t*d*1.635/len
             let side=(s-.5)*d*Math.pow(sin(PI*t),.761)*(1.122+.131*sin(19*t+s*2.3))
             let q=y-k*len+side
             let base=(a+.048*sin(h*11.87+angle))*sign
             let ridge=.009+.009*t+.011*sin(PI*t)+.006*(1.-abs(2*s-1))
             return chestPoint(base+sign*(w*t*(1.-.414*h)+side*3.24),q,ridge)
          },moss(leaf),false)
       }
    }
 })
 // Small white saxifrages growing above the old armour seam.
 b.fine(()=>{
   for(let j=0;j<4;j++){
     let p=chestPoint(-.944-j*.154,.865+j*.015,.017)
     let q=[p[0]-.009,p[1]+u(.042,.097),p[2]+.016]
     b.rod(p,q,.0023,moss(0x789c46),.00139,5)
     for(let k=0;k<5;k++){
       let a=tau*k/5
       b.ball(q[0]+.011*cos(a),q[1]+.009*sin(a),q[2],.009,.006,.007,cloth(0xfff5db),[0,0,a],6,4)
     }
     b.bead([q[0],q[1],q[2]+.005],.006,glow(0xf6b93d),7,4)
   }
 })
}
export function gardenerSculpt(){
 const b=new Workshop()
 hip(b);chestShell(b);head(b);mossGarden(b);songbird(b)
 for(let s of sides){knee(b,s);forelimb(b,s)}
 return b.finish()
}
export function anchorLeg(n,s,foot,angle=0,bend=0){
 const origin=V(.24*s,0,0).applyQuaternion(n.hip.quaternion).add(n.hip.position)
 let boot=n['foot'+s]
 boot.position.copy(foot);boot.rotation.set(bend,.118*s+angle,0,'YXZ')
 let ankle=V(0,.212,0).applyQuaternion(boot.quaternion).add(foot)
 let axis=ankle.clone().sub(origin),dist=axis.length();axis.normalize()
 let joint=clamp((dist*dist+femur*femur-tibia*tibia)/(2*dist),0,femur)
 let forward=V(.133*s,0,1);forward.addScaledVector(axis,-axis.dot(forward)).normalize()
 let mid=origin.clone().addScaledVector(axis,joint).addScaledVector(forward,sqrt(max(0,femur*femur-joint*joint)))
 let upper=n['thigh'+s],lower=n['shin'+s]
 upper.position.copy(origin)
 upper.quaternion.setFromUnitVectors(down,mid.clone().sub(origin).normalize())
 lower.position.copy(mid)
 lower.quaternion.setFromUnitVectors(down,ankle.clone().sub(mid).normalize())
}
// Reuse the original full sculpt, including the seven articulated sleeves,
// shoulder moss and nesting finch. Freeze one relaxed, weight-bearing stance
// for the exterior, on top of the actual (slightly worn) paving flags.
export const site={x:8.468,z:18.058,yaw:1.294}
export function sentinel(root){
 const {x,z,yaw}=site
 // All 99 sample rays are vertical and fit inside a circle about 0.6 m
 // across. Keep the original indices of just the overlapping paving flags.
 const flags=[],padding=.037
 for(const o of root.children){
   if(o.userData.source!=='garden'||o.userData.surface!=='path')continue
   const g=o.geometry,P=g.attributes.position.array,I=g.index.array,local=[]
   for(let i=0;i<I.length;i+=3){
      const a=3*I[i],b=3*I[i+1],c=3*I[i+2]
      if(Math.min(P[a],P[b],P[c])>x+padding||Math.max(P[a],P[b],P[c])<x-padding||
         Math.min(P[a+2],P[b+2],P[c+2])>z+padding||Math.max(P[a+2],P[b+2],P[c+2])<z-padding)continue
      local.push(I[i],I[i+1],I[i+2])
   }
   if(local.length){
     const sample=new T.BufferGeometry()
     sample.setAttribute('position',g.attributes.position)
     sample.setIndex(local)
     sample.boundingBox=g.boundingBox
     sample.boundingSphere=g.boundingSphere||new T.Sphere(V(x,32.05,z),1)
     flags.push(new T.Mesh(sample,o.material))
   }
 }
 const ray=new T.Raycaster(V(x,32.86,z),down,0,1)
 function top(px,pz){
    ray.ray.origin.set(px,32.86,pz)
    return ray.intersectObjects(flags,false)[0]?.point.y??32.04
 }
 const model=gardenerSculpt(),n={},bones=[]
 for(let {name,parent,pt} of model.joints){
   let node=new T.Object3D()
   node.position.set(...pt)
   n[name]=node
   bones.push(node)
   if(parent!==-1)n[parent].add(node)
 }
 n.hip.position.set(-.047,1.488,.013)
 n.hip.rotation.set(.026,-.041,-.032,'YXZ')
 n.trunk.rotation.set(.114,-.092,.038,'YXZ')
 n.head.rotation.set(.216,-.218,.113,'YXZ')
 n.perch.rotation.y=.374
 n.finch.rotation.set(-.096,.107,0,'YXZ')
 n.birdhead.rotation.set(-.139,-.492,.146,'YXZ')
 const ground=top(x,z)
 for(const s of sides){
   const local=V(s*.241,0,-s*.167)
   const p=local.clone().multiplyScalar(.1).applyAxisAngle(yUp,yaw)
   local.y=(top(x+p.x,z+p.z)-ground)*10-.012
   anchorLeg(n,s,local,s===-1?-.126:-.060)
   let prev=0,bend=0
   for(let j=0;j<7;j++){
     const tilt=(s===-1?[.356,.289,.228,.127,-.091,-.181,-.219]:[.269,.227,.191,.142,.077,-.008,-.088])[j]
     const reach=(s===-1?[.008,-.034,-.113,-.191,-.431,-.642,-.816]:[.166,.161,.148,.089,.017,-.024,-.111])[j]
     const flex=.015*sin(1.27+.92*s-.29*j)
     n['sleeve'+s+'_'+j].rotation.set(reach-bend,-.013*s,(tilt-prev)*s+flex*.46,'ZXY')
     prev=tilt;bend=reach
   }
   n['hand'+s].rotation.set(s===-1?.112:-.126,.23*s,-.109*s,'ZXY')
 }
 n.root.scale.setScalar(.1)
 n.root.position.set(x,ground,z)
 n.root.rotation.y=yaw
 n.root.updateMatrixWorld(true)
 const B=colored('sentinel','池畔 · 园丁与肩上的小客人')
 const {geometry:g}=model.body
 const {position,normal,links,glaze}=g.attributes
 const p=V(),nu=V(),c=new T.Color(),lookup=new Int32Array(position.count)
 const ids=['keeper','lamp','shoulder']
 const surface=i=>floor(glaze.getW(i))===4?1:floor(glaze.getW(i))>=5?2:0
 for(let i=0;i<position.count;i++){
    const m=bones[links.getX(i)].matrixWorld
    p.fromBufferAttribute(position,i).applyMatrix4(m)
    nu.fromBufferAttribute(normal,i).transformDirection(m)
    c.setRGB(glaze.getX(i),glaze.getY(i),glaze.getZ(i),T.SRGBColorSpace)
    const k=glaze.getW(i),id=surface(i)
    const height=p.y-ground
    const ox=p.x-x,oz=p.z-z
    // Bake broad stains once in the bind pose. Texture coordinates travel
    // with the rig even when a hand or plate turns toward a visitor.
    const speck=.074*sin(97*height+42*oz)+.047*cos(89*ox-119*height)
    const lower=1.-T.MathUtils.smoothstep(height,0,.072)
    if(k>=1&&k<3){
       const wear=T.MathUtils.smoothstep(nu.y,.41,.911)
       c.multiplyScalar(.79+speck+.326*wear-.181*lower)
       c.g*=1.+.085*lower
    }
    const group=k<1?-4:k<3?0:4
    const uv=k>=6?[8.63+23*(ox+.376*oz),19*(height+.381*oz)]:
       id?[k,height]:[group+8.6*(ox+.754*oz),8.6*(height+.357*oz)]
    lookup[i]=B.vert(ids[id],p,nu,c.toArray(),uv)
 }
 const index=g.index.array
 // Record the contiguous index ranges while the source still has its
 // joints. This avoids a second copy of the robot in the viewer.
 const spans=ids.map(()=>[])
 for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],d=index[i+2]
    const k=surface(a),group=spans[k],bone=links.getX(a),I=B.get(ids[k]).ii
    const first=I.length
    B.tri(ids[k],lookup[a],lookup[b],lookup[d])
    if(I.length===first)continue
    const last=group.at(-1)
    if(last&&last[0]===bone)last[2]+=3
    else group.push([bone,first,3])
 }
 const start=root.children.length
 B.commit(root)
 const rest=model.joints.map(({name,parent},i)=>({
    name,parent,matrix:bones[i].matrix.toArray()
 }))
 for(const mesh of root.children.slice(start)){
    const k=ids.indexOf(mesh.userData.surface)
    mesh.userData.spans=spans[k]
    if(k===0){
       mesh.userData.rig=rest
       // Sample a ring of floor heights once. Both boots start on this
       // radius. A turn in the browser must stay on these same flags.
       const radius=hypot(.241,.167)*.1
       mesh.userData.rim=Array.from({length:96},(_,j)=>{
          const b=j*2*PI/96
          return (top(x+radius*sin(b),z+radius*cos(b))-ground)*10-.012
       })
    }
 }
 g.dispose()
}
