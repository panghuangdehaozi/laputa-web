import * as T from 'three'
import {friendship} from './perch.js'
import {circuits,trail} from './paths.js'
import {V,tau,Workshop,seeded,iron,cloth,lacquer,glow,moss,copper} from './workshop.js'
const {sin,cos,abs,max,min,floor,sqrt,hypot,PI}=Math
const old=iron(0xa68163),ochre=iron(0xb5906e),dull=iron(0x87654d),edge=iron(0xd3ae7c)
const dark=0x463933,groove=0x382d24,shaft=0x635344
const enamel=lacquer(0x645549),ruby=glow(0xff6336),gold=iron(0xeec782)
const sides=[-1,1],r90=PI/2
const yUp=V(0,1,0),down=V(0,-1,0),clamp=T.MathUtils.clamp
const hipY=1.515,femur=.68,tibia=.645
const torsoY=1.945,shoulderY=.747
const axis=[r90,0,0]
const armWidth=[.107,.115,.121,.127,.124,.119,.106]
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
function chestPoint(a,y,overshoot=.001){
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
    b.ring([0,y,0],.12-.004*j,.12-.004*j,.0044,groove,axis)
 }
 for(let s of sides){
   // Raised oval plates, each following the transverse curve of the chest.
   b.place([.277*s,.555,.349],[0,.461*s,0],()=>{
     b.ball(0,0,0,.092,.164,.052,groove,null,21,14)
     b.ball(0,0,.012,.085,.153,.063,ochre,null,22,15)
     b.ring([0,0,.022],.081,.146,.0036,dull,null,30)
   })
   b.ball(.459*s,shoulderY-.016,0,.069,.138,.152,dark,[0,0,-.11*s],20,15)
   b.ball(.586*s,shoulderY,0,.15,.147,.146,old,null,21,15)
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
 // A recessed amber heart under coloured glass, with two nested bezels.
 b.place([0,.711,.404],[-.242,0,0],()=>{
   const shape=[[-.037,.031],[0,.04],[.037,.031],[.031,-.007],[.013,-.032],[0,-.044],[-.016,-.032],[-.031,-.007]]
   b.plaque(shape,-.01,.013,.007,groove)
   b.plaque(shape,.004,.007,.0016,gold)
   b.plaque(shape.map(([x,y])=>[x*.811,y*.827]),.012,.005,.0018,0x9e3c1f)
   b.ball(0,.005,.02,.023,.026,.011,ruby)
   b.ball(-.004,.011,.03,.011,.015,.004,glow(0xffda72))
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
 const bronze=[0xad896b,1.256],maskAlloy=[0xdbb780,1.339]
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
 let mask=[[-.155,.193],[-.141,.204],[-.112,.215],[-.056,.227],[-.009,.241],[.044,.269],[.072,.274],
 [.105,.267],[.133,.253],[.153,.225],[.165,.19],[.166,.161],[.156,.13],[.141,.11],[.119,.092],[.09,.084],
 [.059,.086],[.039,.083],[.01,.066],[-.033,.063],[-.083,.068],[-.126,.081],[-.15,.102],[-.163,.136],[-.163,.169]]
 b.plaque(mask,.077,.117,.011,dull)
 for(let s of sides){
   b.place([s*.133,.155,.083],[0,s*r90,0],()=>{
     b.ball(.023*s,.002,0,.093,.064,.047,old)
     b.rod([.047*s,0,.026],[.047*s,0,.049],.021,groove,.019)
     b.bead([.047*s,0,.049],.012,ochre)
   })
 }
 b.plaque(mask,.19,.018,.011,groove)
 b.plaque(mask,.206,.018,.0056,maskAlloy)
 for(let [x,y,r] of [[-.097,.146,.042],[.083,.187,.063]]){
   b.place([x,y,.226],null,()=>{
     b.rod([0,0,-.005],[0,0,.013],r*1.08,groove,r*1.06,26)
     b.ring([0,0,.014],r*.958,r*.958,r*.092,enamel)
     b.rod([0,0,.012],[0,0,.015],r*.826,0x281f16,r*.798,26)
     b.ring([0,0,.016],r*.647,r*.647,r*.071,dull)
     b.ball(0,0,.017,.58*r,.58*r,r*.266,lacquer(0x10282a),null,20,12)
     b.ring([0,0,.028],r*.413,r*.413,r*.032,lacquer(0x976534))
     b.ball(-r*.11,.176*r,.031,r*.166,r*.123,.0035,glow(0xffefbf))
     b.ball(r*.232,-r*.19,.032,r*.061,r*.057,.003,glow(0xceeedc))
   })
 }
 for(let y of [.118,.177])b.ball(-.021,y,.228,.011,.011,.0048,groove,null,12,7)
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
 [y0-.01,x*(.916+bulge),z*.926],[y0,x*(.808+bulge),z*.821],[y0,0]],ink,15,.816)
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
   const path=[[x,-.227,0],[x-.006*s,-.232-length*.41,.004],[x-.024*s,-.231-length*.736,.031],[x-.059*s,-.228-length,.062]]
   const r=[.031,.032,.031,.0275][finger]
   for(let i=0;i<3;i++){
      b.bead(path[i],r*.933,groove,8,5)
      let f=V(...path[i]).lerp(V(...path[i+1]),.112)
      let t=V(...path[i]).lerp(V(...path[i+1]),.905)
      b.rod(f,t,r,old,i===2?r*.712:r*.96,9)
   }
   b.bead(path[3],r*.658,old,9,6)
 }
 let thumb=[[-.082*s,-.071,.02],[-.148*s,-.133,.032],[-.197*s,-.205,.051],[-.212*s,-.29,.086]]
 for(let j=0;j<3;j++){
    b.bead(thumb[j],.039,shaft)
    b.rod(V(...thumb[j]).lerp(V(...thumb[j+1]),.12),V(...thumb[j]).lerp(V(...thumb[j+1]),.916),.041-.004*j,ochre,.039-.004*j)
 }
 b.bead(thumb[3],.028,old)
}


function mossGarden(b){
 const u=seeded(3572101)
 const colors=[0x435f32,0x526f37,0x668b36,0x819837,0x94af44,0xb2c453]
 function tuft(p,len,angle,color){
    let x=sin(angle),z=cos(angle),w=len*u(.073,.176),bend=u(.127,.952)
    b.patch(3,2,(f,t)=>{
      let o=t*t*bend*len,dy=t*len*(1.-t*.26)
      let s=w*(2*f-1)*(.03+sin(PI*(.153+.842*t)))
      return [p[0]+s*z+o*x,p[1]+dy+abs(s)*.33,p[2]-s*x+o*z]
    },moss(color),false)
 }
 b.at('trunk')
 for(let sign of sides){
    const start=sign===1?.547:.642,end=sign===1?2.761:2.559
    const edge=s=>{
      let a=s*PI,f=s*tau*3.3+sign*2.1
      return .908-.157*Math.pow(max(0,sin(a)),.48)-.109*Math.pow(max(0,sin(f)),3)-.018*sin(f*3.7)-.009*cos(f*6.2)
    }
    const anchor=(s,t,o=0)=>{
      let h=T.MathUtils.lerp(edge(s),.944+.006*cos(s*19.),t)
      return chestPoint(sign*(start+(end-start)*s+.019*sin(t*42.+s*5.)),h,o)
    }
    b.patch(10,61,(s,t)=>anchor(s,t,.006+.009*sin(t*PI)*u(.2,1.)),moss(0x617831),false)
    for(let i=0;i<96;i++){
       let s=u(.02,.98),a=sign*(start+s*(end-start)),t=Math.pow(u(),1.18)
       const p=anchor(s,t,.009)
       const r=u(.008,.022)
       const tint=colors[min(5,floor(t*3.72+u(0,2.34)))]
       b.ball(...p,r*u(.81,2.271),r*.63,r*.76,moss(tint),[-.697,a,u(-.83,.83),'YXZ'],7,4)
    }
    b.fine(()=>{
      for(let j=0;j<193;j++){
         let s=u(.01,.99),t=u(),p=anchor(s,t,.018)
         let tint=colors[floor(u(.7,5.97))]
         for(let k=0;k<2;k++)tuft(p,u(.019,.053)*(t>.72?1.74:1.),u(0,tau),tint)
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
       let a=u(0,tau),r=u(.009,sign===1?.11:.07)
       let p=[.586*sign+r*cos(a),shoulderY+sqrt(.144**2-r*r),r*sin(a)]
       let tint=colors[floor(u(1,5.8))]
       b.ball(...p,.025,.008,.022,moss(tint),[sin(a)*.62,0,-cos(a)*.62],10,6)
       b.fine(()=>{
          for(let t=0;t<3;t++)tuft(p,u(.019,.061),u(0,tau),tint)
       })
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
          let old=val>.57?0x7e9833:val<.37?0x589242:0xa2ab3c
          b.patch(4,4,(s,t)=>{
             let k=h+t*d*1.635/len
             let side=(s-.5)*d*sin(PI*t)
             let q=y-k*len+side
             let base=(a+.048*sin(h*11.87+angle))*sign
             return chestPoint(base+sign*(w*t*(1.-.414*h)+side*3.24),q,.016+.011*sin(PI*t)+.009*abs(s-.5))
          },moss(old),false)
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
function songbird(b){
 const plume=c=>[c,5.287]
 const yellow=plume(0xfacf50),amber=plume(0xe6a13d),chest=plume(0xffefb5),tail=plume(0x956132),wood=0x644838
 b.node('perch','trunk',.351,.888,.016)
 // Feet and hooked toes rest on a small cushion of moss.
 for(let s of sides){
   let x=.022*s
   b.rod([x,.001,0],[x,.064,-.009],.0056,wood,.0048)
   for(let a of [-.85,.32,.86])b.tube([[x,-.002,0],[x+.009*a,.004,.017],[x+.018*a,-.004,.025]],.00262,wood,4,4)
 }
 b.node('finch','perch',0,.051,-.009)
 b.ball(0,.039,.006,.054,.056,.081,yellow,[-.39,0,0],22,15)
 b.ball(0,.029,.022,.051,.049,.069,chest,[-.291,0,0],22,14)
 for(let s of sides){
   b.node('winglet'+s,'finch',.041*s,.057,.017)
   b.ball(0,-.014,-.036,.021,.036,.075,plume(0xd88836),[-.302,s*.084,0],17,12)
   // The outer primaries are longer and darker, with the short pale
   // coverts overlapping their bases. They share the shoulder hinge.
   for(let k=0;k<6;k++){
     let x=.005+.011*sin(PI*k/5),y=-.037+.0081*k,z=-.071-.008*cos(k*.67)
     const tone=[0x68482d,0x87512d,0xa57039,0xbb7b36,0xce8636,0xdb9748][k]
     b.ball(x*s,y,z,.0063,.0094,.062-.00566*k,plume(tone),[-.25-k*.02,s*(.144-.064*k),0],11,6)
     b.fine(()=>{
       const length=.041-.0047*k
       b.ball((x+.006)*s,y-.003,z-.007,.0017,.0014,length,plume(0xf2bb61),[-.211-.028*k,s*(.138-.061*k),0],7,4)
     })
   }
   for(let k=0;k<5;k++){
     let t=k/4
     b.ball(s*(.017+.005*sin(t*PI)),-.027+t*.031,-.036+.014*t,.006,.009,.035-t*.008,plume([0xd08531,0xe09a36,0xefad3f,0xffc84f,0xffdf64][k]),[-.439+.13*t,s*-.054,0],11,6)
   }
   b.ball(.012*s,-.005,-.013,.014,.024,.041,yellow,[-.26,-s*.048,0],14,9)
   b.fine(()=>{
     for(let k=0;k<4;k++){
       let i=k/3
       b.ball((.022+.003*sin(i*PI))*s,-.019+.028*i,-.028+i*.017,.004,.0073,.02,plume([0xe6a435,0xf9bb47,0xffcf58,0xfedf78][k]),[-.54+.134*i,s*-.025,0],8,5)
     }
   })
   b.at('finch')
   b.ball(.012*s,-.003,-.095,.015,.009,.089,tail,[-.352,-.077*s,0],11,5)
   b.ball(.012*s,.004,-.095,.011,.007,.079,amber,[-.355,-.052*s,0],11,5)
 }
 b.node('birdhead','finch',0,.079,.053)
 b.ball(0,.015,0,.046,.047,.047,yellow,null,24,16)
 b.ball(0,-.001,.017,.036,.032,.036,cloth(0xffdf71))
 for(let s of sides){
   b.bead([.035*s,.022,.028],.0087,0x251b10)
   b.bead([.038*s,.025,.034],.00291,glow(0xffffdf),6,4)
   b.ball(.036*s,.004,.016,.0087,.0094,.012,plume(0xf2a139),[0,s*.26,0],15,8)
   b.fine(()=>{
     // Pale eyebrow, fine catch light and the three contour feathers.
     b.ball(s*.031,.032,.029,.004,.003,.013,plume(0xffed9e),[-.41,s*.598,0],9,5)
     b.ball(s*.0377,.018,.032,.00176,.00186,.00133,plume(0xc89140),null,7,5)
     for(let k=0;k<3;k++)b.ball(s*.039,.001+.004*k,.011+k*.004,.0031,.0027,.007,plume(0xffbd39),[-.231,.147*s,0],7,4)
   })
 }
 b.node('warble','birdhead',0,.012,.041)
 b.rod([0,0,0],[0,-.005,.041],.0138,wood,.0005,7)
 b.at('birdhead')
 b.rod([0,.014,.041],[0,.009,.081],.011,amber,.0005,7)
}

function sculpt(){
 const b=new Workshop()
 hip(b);chestShell(b);head(b);mossGarden(b);songbird(b)
 for(let s of sides){knee(b,s);forelimb(b,s)}
 return b.finish()
}
function anchorLeg(n,s,foot,angle=0,bend=0){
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
function groundY(p,h){
 if(h!==30.14)return h
 const r=Math.hypot(p.x,p.z),a=Math.atan2(p.x,p.z)
 const n=Math.round(a*6/PI)
 if(Math.abs(Math.sin(a-n*PI/6)*r)<(n%2?1.6:1.15))return 30.109
 if(Math.abs(r-38.9)<1.91||Math.abs(r-47)<1.069)return 30.091
 return 30.035
}
const forward=a=>V(sin(a),0,cos(a)),across=a=>V(cos(a),0,-sin(a))
const yawOf=p=>Math.atan2(p.x,p.z),delta=(a,b)=>Math.atan2(sin(b-a),cos(b-a))
const ease=u=>u*u*(3-2*u)
const soften=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-dt*r))
function makeKeeper(model,shop,route,index,air){
 const {speed,h,stops,start,shuttle,kind}=route
 const curve=trail(route),length=curve.getLength()
 const u=seeded(103039+index*29),offset=index*2.271
 const actor=shop.make(model,{age:.29+.118*index})
 const n=actor.link
 const root=n.root
 let s=start*length,sign=1,pace=speed*.73,rest=0,look=0,bow=.143,lean=0,turn=0
 let stride=0,stepping=false,leg=index%2?1:-1,stepTime=.53,travel=0
 let arm=0,read=0,salute=0,cooldown=0,previous=0,pose=0,anticipation=speed
 const visibleBird=index===0||index===5
 const companion=visibleBird?friendship(n,air,index):null
 if(!visibleBird)n.perch.scale.setScalar(.00003)
 const location=d=>shuttle?clamp(d/length,0,1):(d/length%1+1)%1
 const point=d=>curve.getPointAt(location(d))
 const face=(d,k=sign)=>yawOf(point(d+k*.48).sub(point(d-k*.35)))
 let heading=face(s),omega=0
 function stand(p,dir,side){
    let next=p.clone().addScaledVector(across(dir),.248*side)
    next.y=groundY(next,h)
    return {p:next,yaw:dir}
 }
 let feet={'-1':stand(point(s),heading,-1),'1':stand(point(s),heading,1)},from,to
 const stopAt=(t)=>Math.abs(s-t*length)
 const steps=()=>{
    let prev=s,now=s+sign*travel
    if(shuttle&&(now>=length||now<=0)){
       s=clamp(now,0,length);rest=u(1.1,2.7);pace=0;sign=-sign
       turn=sign*PI
       return
    }
    for(let t of stops){
      let q=t*length
      if((prev-q)*sign<0&&(now-q)*sign>=0){
        rest=u(1.22,3.73);s=q;pace=0;return
      }
    }
    s=location(now)*length
 }
 function gait(dt){
   // The foot on the outside of a bend steps further. The supporting foot
   // stays in world space until its partner has accepted the load.
   const walking=abs(omega)>.165||pace>.168
   if(!stepping){
     const a=stand(root.position,heading,leg),b=stand(root.position,heading,-leg)
     let d1=feet[leg].p.distanceTo(a.p),d2=feet[-leg].p.distanceTo(b.p)
     if(walking||max(d1,d2)>.109){
       if(!walking&&d2>d1)leg*=-1
       from=feet[leg];stepTime=walking?clamp(.462/speed-.054*abs(omega),.334,.673):.383
       if(walking&&max(d1,d2)<.167)stepTime*=.646
       let advance=(pace*.371+anticipation*.629)*stepTime*1.48
       let target=point(s+advance*sign)
       let direction=heading+clamp(omega*stepTime*.821,-.62,.62)
       if(abs(turn)<.019&&pace>.21)direction=face(s+advance*sign)
       to=stand(target,direction,leg)
       stepping=true;stride=0
     }
   }
   let lift=0
   if(stepping){
      stride=min(1,stride+dt/stepTime)
      if(stride<.806){
        const advance=(pace*.48+anticipation*.52)*stepTime*(1.495-stride)
        const dir=abs(turn)<.019&&pace>.083?face(s+advance*sign):heading+clamp(omega*stepTime*(1.256-stride),-.595,.595)
        let goal=stand(point(s+advance*sign),dir,leg)
        const alpha=(1-ease(clamp((stride-.35)/.463,0,1)))*(1-Math.exp(-18*dt))
        to.p.lerp(goal.p,alpha);to.yaw+=delta(to.yaw,goal.yaw)*alpha
      }
      let f=ease(stride)
      let arc=Math.pow(sin(stride*PI),1.37)
      lift=arc*min(.158,.034+.154*from.p.distanceTo(to.p))
      let heel=from.p.clone().lerp(to.p,f);heel.y+=lift
      let yaw=from.yaw+delta(from.yaw,to.yaw)*f
      feet[leg]={p:heel,yaw}
      if(stride>=1){stepping=false;leg*=-1;stride=0}
   }
   const weight=stepping?sin(PI*stride):0
   const sway=-leg*weight
   n.hip.position.set(.041*sway,1.481+.025*weight+.018*max(0,1.-pace/speed),0)
   n.hip.rotation.set(0,-.049*sway,.027*sway,'YXZ')
   const local=[]
   for(let side of sides){
     let foot=feet[side],p=foot.p.clone().sub(root.position).applyAxisAngle(yUp,-heading)
     local.push(p)
     let axis=V(.24*side,0,0).applyQuaternion(n.hip.quaternion)
     let x=p.x-axis.x-n.hip.position.x
     let maxY=.212+p.y+sqrt(max(.7,(tibia+femur-.006)**2-x*x-(p.z-axis.z)**2))-axis.y
     n.hip.position.y=min(n.hip.position.y,maxY)
   }
   for(let j=0;j<2;j++){
     let side=sides[j],foot=feet[side]
     anchorLeg(n,side,local[j],delta(heading,foot.yaw),stepping&&leg===side?.163*sin(2*PI*stride)*weight:0)
     const ankle=foot.p
     actor.footprints[j].set(ankle.x+.078*sin(foot.yaw),ankle.y+.029,ankle.z+.078*cos(foot.yaw),clamp(1.-lift*(leg===side?4.:0.),.2,1))
   }
   arm=soften(arm,clamp((local[1].z-local[0].z)*.48,-.25,.25),11,dt)
   return sway
 }
 function tick(dt,t,view){
   const time=t+offset,where=point(s),p=view.position
   let diff=p.clone().sub(where),r=hypot(diff.x,diff.z)
   let a=delta(heading,yawOf(diff)),height=diff.y
   let see=height>-.3&&height<6.6&&r<10.9
   let near=see&&((r<3.51&&abs(a)<1.57)||r<1.45)
   if(rest>0)rest=max(0,rest-dt)
   let desired=speed*(1.+.061*sin(time*.52))
   const paused=companion?.begin(dt,view,where,heading,see&&abs(a)<1.57&&height<4.26,abs(turn)>.027)
   const halted=rest>0||abs(turn)>.033||near||paused
   if(halted)desired=0
   else{
      let dist=shuttle?(sign===1?length-s:s):1000
      for(let t of stops)if((t*length-s)*sign>0)dist=min(dist,stopAt(t))
      desired*=clamp(.23+dist*1.08,.33,1)
      if(see&&r<4.46&&abs(a)<1.51)desired*=clamp((r-3.11)*.77,.224,1)
   }
   anticipation=desired
   pace=soften(pace,desired,halted?6.3:3.59,dt)
   if(near&&r<2.05||pace<.002)pace=0
   travel=dt*pace
   if(travel>0)steps()
   const oldHeading=heading
   if(!paused&&rest<=0&&abs(turn)>.0001){
      let correction=Math.sign(turn)*min(abs(turn),dt*(.422+1.34*sin(abs(turn))))
      heading+=correction;turn-=correction
   }else if(!paused&&abs(turn)<.001){
      let step=delta(heading,face(s+.15*sign))
      heading+=clamp(step*(1.-Math.exp(-dt*10.)),-dt*1.3,dt*1.3)
   }
   omega=soften(omega,dt>0?delta(oldHeading,heading)/dt:0,12,dt)
   root.position.copy(point(s));root.rotation.y=heading
   const sway=gait(dt)
   const looking=see&&abs(a)<1.86&&r>1.26
   let eye=looking?clamp(a,-.87,.87):.306*sin(time*.57)+.102*sin(time*.99)
   let incline=looking?clamp(Math.atan2(3.17-height,r),-.338,.567):rest>.2?.431:.082+.062*sin(time*.471)
   let tilt=looking?.108*sin(time*.93):.035*sin(time*1.27)
   if(paused)[eye,incline,tilt]=companion.eyes(eye,incline,tilt)
   look=soften(look,eye,2.74,dt);bow=soften(bow,incline,2.87,dt)
   lean=soften(lean,tilt,2.47,dt)
   n.trunk.rotation.set(.036+.019*sin(time*1.37)+.044*pace,.091*sway+.126*look,-.027*sway,'YXZ')
   n.head.rotation.set(bow-.043+.019*sin(time*2.4),look+.087*sway,lean,'YXZ')
   // A quiet greeting, with the wrist following the shoulder a moment later.
   if(cooldown>0)cooldown-=dt
   if(!paused&&looking&&(!companion||r<2.35)&&r<4.27&&abs(a)<1.31&&cooldown<=0&&index<3){
     cooldown=13.9;read=3.22
   }
   read=max(0,read-dt)
   salute=soften(salute,read>.63?1:0,read>.63?3.1:2.77,dt)
   for(let side of sides){
     const wave=side===-1?salute:0
     let prev=0
     for(let j=0;j<7;j++){
       const joint=n['sleeve'+side+'_'+j]
       const tilt=[.222,.158,.133,.063,.014,-.059,-.114][j]
       const flex=.018*sin(time*1.72+side*1.1-.29*j)
       let lift=[-.439,-.146,-.271,-.462,-.396,-.347,-.331][j]*wave
       joint.rotation.set((j===0?.834*side*arm-.071:.092*side*arm+flex*.51)+lift,
                          -.051*wave*sin(time*3.1+j*.15),
                          (tilt-prev)*side+flex*.48-wave*(j<2?.132:-.01),'ZXY')
       prev=tilt
     }
     n['hand'+side].rotation.set(-.129-.052*sin(time*2.13)+wave*(-.492+.168*sin(time*5.)),0,-.023*side+.192*wave*sin(time*6.2),'ZXY')
   }
   if(paused){read=0;companion.offer()}
   if(companion)companion.bird(time,sway)
   actor.refresh()
 }
 return {actor,tick,companion}
}
export function gardeners({shop,cam,air}){
 const model=sculpt()
 const family=circuits.map((config,i)=>makeKeeper(model,shop,config,i,air))
 function tick(dt,time,viewer=cam){for(let a of family)a.tick(dt,time,viewer)}
 function proximity(x,y,z){
   let d=1.875
   for(let {actor,companion} of family){
     let p=actor.link.root.position,dy=y-p.y
     if(dy< -1.9||dy>5.34||abs(x-p.x)>3.1||abs(z-p.z)>3.1)continue
     if(companion)d=min(d,companion.distance(x,y,z))
     let radius=dy>2.81?.295:dy<.77?.512:.791
     d=min(d,hypot(x-p.x,z-p.z,max(0.,dy-3.1,.54-dy))-radius)
   }
   return d
 }
 air.setDynamic(proximity)
 return {tick,family}
}
