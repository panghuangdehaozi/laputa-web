import * as T from 'three'
import {V,tau,Workshop,seeded,iron,copper,cloth,hide,skin,glass,wing,lacquer,glow} from './workshop.js'
const {cos,sin,sqrt,abs,max,min,floor,PI,atan2,hypot,tan}=Math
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
function base(b){
 b.at('root')
 // A keeled brass shell, narrowing to the stern, with a rolled flange
 // round the cockpit. Profiles follow the longitudinal and top drawings.
 b.shell([[-.647,0,0,.423],[-.635,.251,.457,.384],[-.612,.359,.766,.309],
 [-.578,.412,.971,.261],[-.504,.476,1.268,.152],[-.411,.557,1.452,.088],
 [-.338,.603,1.584,.054],[-.311,.606,1.621,.03],[-.292,.584,1.572,.03]],underside,48,.651)
 b.shell([[-.327,.578,1.54,.02],[-.309,.612,1.625,.019],[-.285,.623,1.635,.019],
 [-.264,.621,1.625,.019],[-.203,.579,1.557,.022],[-.185,.559,1.528,.021],[-.178,.511,1.469,.029],[-.178,0]],cu,48,.654)
 rimLine(b,-.305,.616,1.626,.019,.009,cut)
 rimLine(b,-.277,.624,1.632,.019,.008,amber)
 rimLine(b,-.184,.563,1.532,.023,.009,brass)
 // The footwell is a separate dark patinated sheet.
 b.shell([[-.18,.481,1.438,.008],[-.164,.478,1.439,.008],[-.161,0]],gunmetal,36,.609)
 rimLine(b,-.164,.483,1.445,.008,.0115,cut,.61)
 b.fine(()=>{
   for(let j=0;j<36;j++){
      let a=(j+.5)*tau/36,q=shape(.601,1.588,.657,.021,a,-.232)
      rivet(b,q,[sin(a),.762,.39*cos(a)],.012)
   }
   for(let j=-6;j<=6;j++)b.box(.056*j,-.153,-.752,.029,.009,1.164,j%2?steel:gunmetal)
   for(let t of [-.938,-.179,.214,.829]){
     b.tube([[0,-.599,t],[-.344,-.558,t],[-.474,-.492,t],[-.581,-.37,t]],.006,burnt)
   }
 })
 // Lower rear tail fairing.
 b.place([0,-.437,-1.311],[.24,0,0],()=>{
   b.shell([[-.274,.02,.026,-.041],[-.256,.079,.133,-.022],[-.217,.086,.227],
     [-.109,.119,.391,.093],[-.021,.137,.409,.119],[.042,.131,.39,.13],[.052,0]],cu,24,.804)
 })
 for(let s of sides){
    b.tube([[.528*s,-.331,.966],[.49*s,-.427,.929],[.398*s,-.54,.854],[.277*s,-.616,.743]],.007,dark)
    b.tube([[.515*s,-.357,-.45],[.418*s,-.473,-.422],[.301*s,-.572,-.394]],.0061,burnt)
 }
}
const bonnet=[
 [-.192,.527,.829,.698],[-.157,.538,.819,.706],[-.079,.539,.759,.763],
 [.084,.542,.705,.811],[.238,.549,.674,.841],[.376,.547,.661,.855],
 [.553,.535,.633,.878],[.624,.514,.613,.883],[.705,.488,.579,.887],
 [.776,.453,.536,.896],[.826,.391,.474,.896],[.862,.286,.394,.879],[.876,.189,.295,.841],[.887,.041,.086,.776],[.888,0,0,.77]]
const hoodPower=.721
function bonnetRow(y){
   for(let i=1;i<bonnet.length;i++){
     if(bonnet[i][0]<y)continue
     let a=bonnet[i-1],b=bonnet[i],v=(y-a[0])/(b[0]-a[0])
     return b.map((t,j)=>lerp(a[j],t,v))
   }
   return bonnet.at(-1)
}
function hull(b){
 b.at('root')
 const pressed=[...bonnet,...[-.165,-.137,-.099,.044,.158,.289,.343,.414,.499,.539,.566,.608,.659].map(bonnetRow)].sort((a,b)=>a[0]-b[0])
 b.shell(pressed,cu,72,hoodPower)
 // Copper pressing, side panels and curved rolled edges.
 const at=(s,y,z,o=0)=>{
   const [,a,h,c]=bonnetRow(y)
   return [(a*max(0,1.-abs((z-c)/h)**(2/hoodPower))**(hoodPower*.5)+o)*s,y,z]
 }
 for(let s of sides){
    const curve=[[-.177,-.124],[-.153,-.106],[-.101,-.031],[.005,.067],[.168,.135],[.38,.202],[.59,.251],[.729,.311]]
    b.tube(curve.map(([y,z])=>[s*(.443+.036*cos(y*3.)),y,z]),.036,cut,22)
    b.tube(curve.map(([y,z])=>[s*(.451+.035*cos(y*3.)),y+.001,z+.007]),.033,amber,22)
    // Four louvres, curved away from the side panel.
    for(let k=0;k<4;k++){
       let z=.439+k*.108,y=.124
       let x=at(s,y,z,.006)[0]
       b.place([x,y,z],[0,-s*(.212-.05*k),0],()=>{
         b.ball(0,.006,0,.019,.175,.036,cut,null,13,9)
         b.ball(s*.011,.006,.018,.034,.171,.034,amber,[0,s*.191,0],16,10)
         b.tube([[s*.008,-.153,-.009],[s*.037,-.044,-.014],[s*.031,.103,-.009],[s*.009,.154,-.006]],.0054,burnt,10,5)
       })
    }
    b.place(at(s,.009,1.101,.002),[0,s*1.261,0],()=>{
       b.ring([0,0,0],.05,.05,.0065,burnt)
       b.rod([0,0,-.002],[0,0,.005],.041,cu,.043,21)
    })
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
 rimLine(b,-.142,.542,.818,.706,.0084,burnt,hoodPower)
 // Two eyebrows cover the recessed warm headlamps.
 for(let s of sides){
   b.place([s*.404,.557,1.201],[0,s*.021,-s*.073],()=>{
     b.place([0,0,0],along,()=>{
       b.shell([[-.461,0],[-.396,.046,.061],[-.272,.094,.103],[-.111,.137,.146],
         [.019,.16,.166],[.096,.155,.154],[.116,.155,.151],[.129,.153,.149],[.145,.151,.146],[.159,.148,.142],[.217,.134,.121],[.259,.108,.094],[.27,.078,.074],[.27,0]],amber,26)
     })
     b.ring([0,0,.127],.154,.151,.0052,burnt,null,36)
     b.rod([0,0,.251],[0,0,.271],.094,cut,.091,20)
     b.ring([0,0,.271],.083,.083,.0116,brass,null,23)
     b.ball(0,0,.271,.073,.073,.034,[0xffcf83,4.34],null,24,15)
     b.ball(-.022,.026,.297,.022,.024,.006,glow(0xfff4bf))
     b.fine(()=>b.ring([0,0,.281],.071,.071,.0024,rim))
   })
 }
 // Recessed teardrop grille with a continuous lip, raised ribs and a screen.
 let gap=t=>.247*sin(t)*(.964+.195*cos(t))
 let grille=t=>[gap(t),.212+.261*cos(t),1.551-.066*(gap(t)/.24)**2]
 b.patch(8,36,(u,v)=>{
   let [x,y,z]=grille(u*tau)
   return [x*v,.212+(y-.212)*v,1.551-(1.551-z)*v*v]
 },0x252424)
 b.tube(Array.from({length:36},(_,i)=>grille(tau*i/36)),.026,cut,56,8,true)
 b.tube(Array.from({length:36},(_,i)=>{let [x,y,z]=grille(tau*i/36);return [x,y,z+.015]}),.018,rim,56,8,true)
 for(let i=-5;i<=5;i++){
   let x=i*.0424,z=1.556-.066*(x/.24)**2
   let ceiling=-10,base=10
   for(let j=0;j<154;j++){
      let t=PI*j/153
      if(gap(t)>abs(x)){let y=.212+.259*cos(t);ceiling=max(ceiling,y);base=min(base,y)}
   }
   b.rod([x,base,z],[x,ceiling,z],.01,steel,.01,7)
 }
 b.place([0,.613,1.504],[.19,0,0],()=>{
    b.ball(0,0,.003,.064,.039,.015,cut)
    b.ball(0,0,.013,.059,.033,.017,brass)
    b.ball(-.013,.012,.028,.024,.007,.004,rim)
 })
}

function skids(b){
 for(let s of sides){
   let runner=[[-1.253,-.925],[-1.176,-.944],[-.988,-.951],[.981,-.951],[1.302,-.949],[1.495,-.916],[1.664,-.811],[1.717,-.758]]
   const path=runner.map(([z,y])=>[s*.788,y,z])
   b.tube(path,.041,steel,34,10)
   b.tube(path.map(([x,y,z])=>[x+s*.019,y-.019,z]),.02,gunmetal,37,7)
   b.bead(path[0],.042,gunmetal)
   b.bead(path.at(-1),.04,shine)
   for(let z of [-.748,.941]){
     let a=[.471*s,-.406,z],m=[.628*s,-.666,z+.091],q=[.788*s,-.908,z+.15]
     b.rod([.413*s,-.409,z],[.59*s,-.409,z],.118,cut,.115,20)
     b.rod([.458*s,-.409,z],[.616*s,-.409,z],.106,amber,.099,20)
     b.rod([.544*s,-.409,z],[.633*s,-.409,z],.084,steel,.069,20)
     b.rod(a,q,.056,steel,.042)
     b.rod(a,m,.079,gunmetal,.063)
     b.rod(m,q,.048,shine,.041)
     b.bead(m,.063,steel)
     b.bead(q,.072,gunmetal)
     b.rod([.714*s,-.905,q[2]],[.865*s,-.905,q[2]],.041,shine,.041)
     b.rod([.839*s,-.905,q[2]],[.871*s,-.905,q[2]],.029,gunmetal,.026)
     if(z>0){
       b.rod([.615*s,-.417,z],[.71*s,-.644,.753],.031,steel,.036)
       b.rod([.71*s,-.644,.753],[.729*s,-.67,.712],.047,gunmetal)
     }
   }
 }
}
function cabin(b){
 for(let s of sides){
    const pipe=[[.444*s,-.153,-.636],[.446*s,.049,-.625],[.443*s,.58,-.564],[.417*s,.736,-.722],
      [.335*s,.778,-1.239],[.259*s,.771,-1.426],[s*.17,.592,-1.453],[.221*s,.26,-1.409],[s*.296,-.142,-1.357]]
    b.tube(pipe,.039,cut,35,10)
    b.tube(pipe.map(([x,y,z])=>[x+s*.005,y+.006,z-.007]),.037,amber,35,11)
    for(let j of [0,8]){
      let [x,y,z]=pipe[j]
      b.rod([x,y-.057,z],[x,y+.062,z],.059,brass,.047,14)
      rivet(b,[x+.055*s,y+.008,z],[s,0,0])
    }
 }
 for(let [z,h] of [[-.282,.20],[-1.102,.22]]){
   b.place([0,h,z],null,()=>{
      // Enamel pedestal, leather piping, stitched ribs, floating back rest.
      b.pad(0,-.175,-.017,.167,.149,.139,steel,.52)
      b.pad(0,-.324,-.012,.196,.028,.169,gunmetal,.513)
      b.pad(0,-.051,-.008,.267,.045,.224,cut,.426)
      b.pad(0,.006,0,.254,.076,.215,cushion,.514)
      rimLine(b,.007,.254,.218,0,.0058,leather,.514)
      b.fine(()=>{
          let stitch=cloth(0xeab779)
          for(let j=0;j<58;j++){
             let t=j*tau/58,end=t+.55*tau/58
             const q=u=>shape(.246,.206,.514,0,u,.057)
             b.rod(q(t),q(end),.00187,stitch,.00183,4)
          }
      })
      b.place([0,.264,-.239],[-.174,0,0],()=>{
         b.pad(0,0,0,.257,.288,.062,gunmetal,.482)
         b.pad(0,.016,.038,.248,.269,.072,leather,.47)
         for(let i=-1;i<=1;i++)b.pad(i*.147,.019,.106,.073,.239,.027,i?leather:cushion,.447)
         b.fine(()=>{
           const seam=cloth(0xd59a6a)
           for(let s of sides){
             for(let j=0;j<15;j++){
               let y=-.181+j*.02852
               const point=t=>[s*(.147+.052-.008*Math.pow(Math.abs(t)/.18,4)),.019+t,.1329-.0011*Math.pow(Math.abs(t)/.2,4)]
               b.rod(point(y),point(y+.013),.0021,seam,.0018,5)
               const thread=t=>[s*.059,.019+t,.132]
               b.rod(thread(y),thread(y+.013),.0018,seam,.0017,5)
             }
           }
         })
         b.pad(0,.301,.005,.173,.079,.051,cut,.66)
         b.pad(0,.311,.024,.164,.076,.056,cushion,.61)
         b.fine(()=>{
           for(let s of sides){
             b.box(s*.178,-.025,-.061,.032,.449,.012,steel)
             for(let y of [-.204,.146])rivet(b,[.18*s,y,-.073],[0,0,-1],.014)
             for(let k=0;k<10;k++){
                let y=-.163+.039*k
                b.rod([.142*s,y,-.061],[.142*s,y+.017,-.061],.0022,leather,.0022,5)
             }
           }
         })
      })
      for(let s of sides)b.tube([[s*.204,-.075,.121],[s*.211,-.071,-.182],[s*.209,.114,-.24],[s*.176,.422,-.298]],.018,steel)
   })
 }
 b.tube([[-.205,.621,-1.465],[-.26,.62,-1.505],[0,.61,-1.572],[.26,.62,-1.505],[.205,.621,-1.465]],.033,cu)
 b.tube([[-.341,-.091,-1.349],[-.265,-.069,-1.496],[0,-.062,-1.549],[.265,-.069,-1.496],[.341,-.091,-1.349]],.026,cu)
}
function dashboard(b){
 b.at('root')
 // Curved half-dome of thin glass. The frame and pane have one common
 // parametrisation so a pilot can look straight across their joint.
 const canopy=(v,u)=>{
    let angle=PI*u,arch=Math.pow(sin(angle),.821)
    return [.398*cos(angle)*(1.-.036*v),.741+.135*arch+v*(.046+.314*arch),.254+.413*arch-v*(.021+.294*arch)]
 }
 b.patch(9,36,(u,v)=>canopy(v,u),glass(0xaddfdf),false)
 let outline=Array.from({length:28},(_,i)=>canopy(1,i/27))
 b.tube(outline,.017,cut,41,7)
 b.tube(outline.map(([x,y,z])=>[x,y+.003,z+.004]),.0156,amber,38,7)
 b.tube(Array.from({length:28},(_,i)=>canopy(0,i/27)),.039,cu,39,7)
 for(let k=1;k<=10;k++)rivet(b,canopy(.057,k/11),[0,1,.69],.0096)
 // Instruments face the pilot. Both large dials have working needles.
 b.place([0,.668,.214],[-.222,PI,0,'YXZ'],()=>{
    const panel=[[-.408,-.075],[-.391,.045],[-.328,.096],[-.181,.134],[0,.151],[.183,.135],[.333,.099],[.39,.037],[.406,-.073],[.21,-.091],[.12,-.131],[-.119,-.13],[-.216,-.09]]
    b.plaque(panel,-.141,.142,.018,cut)
    b.plaque(panel.map(([x,y])=>[x*.982,y*.912]),-.021,.029,.015,gunmetal)
    for(let i=-1;i<=1;i++){
       const x=i*.176,y=.037-.014*abs(i),r=i?.058:.084
       b.rod([x,y,.021],[x,y,.045],r,cut,r,22)
       b.ring([x,y,.048],r*.916,r*.916,.0081,brass)
       b.rod([x,y,.041],[x,y,.049],r*.81,i===1?lacquer(0x284c4c):0xffe7b6,r*.81,28)
       for(let j=0;j<14;j++){
          let a=-2.22+4.44*j/13,l=j%3?.583:.45
          b.rod([x+r*l*sin(a),y+r*l*cos(a),.05],[x+r*.771*sin(a),y+r*.771*cos(a),.05],.0018,i===1?rim:cut,.002,5)
       }
    }
    for(let s of sides){
      b.ring([.303*s,-.004,.031],.027,.027,.0068,steel)
      b.ball(.303*s,-.004,.036,.02,.02,.014,glow(s===1?0x9fe6af:0xff6335))
      rivet(b,[s*.371,-.028,.023],[0,0,1],.011)
    }
 })
 for(let i=-1;i<=1;i++){
   let y=.037-.014*abs(i),r=i?.058:.084
   let p=V(-i*.176,.668+y*cos(.222)+.057*sin(.222),.214+y*sin(.222)-.057*cos(.222))
   b.node('dial'+i,'root',...p.toArray())
   b.rod([0,0,0],[0,r*.604,0],.0038,i===1?rim:0x9f3216,.0018,6)
   b.bead([0,0,0],.008,cut)
 }
 b.at('root')
 b.rod([0,.118,.116],[0,.566,.07],.031,steel)
 b.tube([[-.256,.572,-.071],[-.146,.613,-.02],[0,.609,.022],[.146,.613,-.02],[.256,.572,-.071]],.0179,shine,22,7)
 b.pad(0,.589,.013,.069,.044,.046,gunmetal,.523)
 for(let s of sides){
   b.rod([s*.167,.608,-.03],[s*.284,.562,-.09],.023,leather,.028,11)
   b.rod([s*.16,.611,-.018],[s*.184,.604,-.031],.034,brass)
   b.tube([[s*.154,.624,-.029],[s*.198,.648,-.052],[s*.269,.617,-.107]],.009,gunmetal,7,6)
 }
 b.pad(-.354,.035,-.004,.057,.047,.142,steel,.372)
 for(let s of sides){
    let pt=[-.36,.318+.039*s,-.061+.056*s]
    b.rod([-.36,.061,s*.061],pt,.014,gunmetal,.0097,8)
    b.bead(pt,.034,s===1?copper(0xc64426):lacquer(0x42342f))
 }
}

// Four hinged, cambered membranes. Span is local x and the chord is
// parallel to z. The taper, vein junctions and leading edge are shared.
function flappers(b){
 for(let s of sides)for(let fore of [1,-1]){
   b.at('root')
   let lead=fore===1,h=lead?-.137:-.226,z=lead?.614:.123
   let metal=lead?amber:cu
   b.rod([.441*s,h,z],[.614*s,h,z],.142,cut,.117,16)
   b.rod([.452*s,h,z],[.632*s,h,z],.134,metal,.104,18)
   b.rod([.604*s,h,z],[.683*s,h,z],.087,gunmetal,.086,14)
   b.rod([.626*s,h,z],[.648*s,h,z],.094,brass,.094,14)
   b.node('wing'+s+'_'+fore,'root',.678*s,h,z)
   b.bead([0,0,0],.073,steel)
   b.rod([.012*s,0,0],[.16*s,0,.029*fore],.046,steel,.026)
   const span=lead?1.735:1.662
   const skinAt=(t,w)=>{
     let row=Math.pow(Math.max(0,sin(PI*t)),.624)*(.29+.043*t)
     let sweep=lead?.685:-.478,curve=lead?-.151:.045
     let chord=t*sweep+(1.-t)*t*curve+row*w
     let arch=t*(1.-t)*(.085+.071*fore)+.035*(1-w*w)*sin(PI*t)
     return [span*s*t,arch+.033*w*(1.-t)*sin(PI*t),chord]
   }
   b.patch(10,27,(t,w)=>skinAt(t,w*2-1),wing(lead?0xfaf6e5:0xe9f4eb),false)
   for(let side of [-1,1]){
      let line=Array.from({length:26},(_,i)=>skinAt(i/25,side))
      b.tube(line,side===1?.0084:.0055,side===1?0x806143:0x8b7964,39,6)
      b.tube(line.slice(0,15),side===1?.0136:.0086,side===1?brass:steel,22,6)
   }
   const vein=(data,r=.0046,col=0x948468)=>b.tube(data.map(([u,w])=>skinAt(u,w)),r,col,max(5,data.length*3),5)
   vein([[.01,0],[.092,.066],[.26,.158],[.418,.18],[.664,.25],[.82,.33],[.96,.116]],.006)
   vein([[.02,0],[.15,-.387],[.244,-.486],[.386,-.49],[.591,-.436],[.717,-.251],[.93,-.25]])
   vein([[.196,.952],[.236,.423],[.26,.158],[.244,-.486],[.331,-.98]])
   vein([[.551,1],[.49,.54],[.418,.18],[.386,-.49],[.431,-.99]])
   vein([[.674,.981],[.686,.731],[.664,.25],[.591,-.436],[.616,-1]])
   vein([[.82,.97],[.82,.33],[.717,-.251],[.76,-1]])
   vein([[.147,.734],[.233,.757],[.476,.71],[.644,.78],[.855,.891]],.0033,0xf8e7c1)
   vein([[.687,.939],[.735,.835],[.796,.927]],.012,amber)
   b.fine(()=>{
     for(let j=0;j<6;j++)vein([[.067+j*.079,-.729],[.099+j*.083,-.875],[.151+j*.089,-.961]],.0022,0xc7b69d)
   })
 }
}
// A small aviator, dressed for the cold air above the aqueducts. In the
// seat view only the outstretched arms and gloves remain in front of the eye.
function pilot(b){
 const coat=cloth(0x78422b),shirt=cloth(0xffe9c9),blue=cloth(0x3e697a)
 const shadow=cloth(0x2c495d),sole=0x493126,mitt=cloth(0x744023),skin0=skin(0xf3b277)
 const scarf=cloth(0xce402a),hair=cloth(0x432d23),cap=cloth(0xba864c),trim=cloth(0x563326)
 b.at('root')
 b.masked(()=>{
   b.pad(0,.364,-.298,.179,.103,.14,shadow,.628)
   b.shell([[.363,.111,.076,-.309],[.418,.152,.122,-.317],[.482,.154,.123,-.316],
    [.636,.19,.129,-.304],[.762,.195,.117,-.281],[.794,.163,.108,-.276],[.833,.091,.08,-.276],[.835,0,0,-.276]],coat,21,.867)
   b.ball(0,.681,-.198,.117,.173,.043,shirt,[-.093,0,0])
   b.shell([[.808,.08,.064,-.273],[.895,.063,.052,-.256],[.931,.073,.059,-.257]],skin0)
   for(let side of sides){
     b.tube([[.147*side,.744,-.358],[.092*side,.608,-.419],[.113*side,.443,-.409]],.021,trim)
     b.tube([[.127*side,.765,-.353],[.078*side,.605,-.422],[.099*side,.444,-.411]],.0048,cap)
     b.tube([[.058*side,.796,-.177],[.032*side,.627,-.155],[.043*side,.527,-.18]],.011,coat)
     b.box(.107*side,.506,-.425,.041,.049,.013,brass)
     b.box(.107*side,.506,-.433,.029,.032,.009,coat)
   }
   b.ball(0,.837,-.284,.138,.049,.117,scarf,[.06,0,.056])
   b.ball(.066,.823,-.387,.048,.057,.037,cloth(0xa92a1d),[-.36,0,.118])
   for(let k=0;k<6;k++)b.node('scarf'+k,k===0?'root':'scarf'+(k-1),k===0?.066:0,k===0?.84:0,k===0?-.391:-.116)
   b.at('scarf0')
   // Shared edge loops keep the cloth continuous even in a hard bank.
   b.patch(18,8,(f,t)=>{
      const v=t*6,u=(f-.5)*.10*(1.-v*.021)
      return [u,.024*sin(PI*f)+.012*cos(PI*v)*(f-.52),-.116*v+Math.max(0.,v-5.)**2*abs(u)*.726]
   },scarf,false)
   b.at('scarf5')
   b.patch(1,8,(f,t)=>[(f-.5)*.087,.024*sin(PI*f)+.012*cos(PI*(.73+5))*(f-.52)+.0021,-.091+.011*t+abs(f-.5)*.034],cloth(0xffc57c),false)
   b.node('pilotHead','root',0,.873,-.267)
   b.shell([[0,.039,.052,.033],[.017,.081,.079,.034],[.05,.112,.098,.034],[.102,.141,.124,.021],
      [.149,.147,.135,.014],[.211,.144,.133],[.261,.116,.114],[.292,0]],skin0,28)
   b.ball(0,.184,-.041,.159,.161,.151,hair)
   const u=seeded(1233)
   for(let i=-6;i<=6;i++){
     let a=i*.218
     b.ball(.148*sin(a),.081+u(-.021,.02),-.157*cos(a)-.019,.043,.083,.039,hair,[.08,-a,.21*sin(a)],11,7)
   }
   // The leather flying cap has turned seams, ear pads, a stitched band
   // and a pair of blue, brass-rimmed goggles pulled up over the brow.
   b.shell([[.17,.166,.191,-.017],[.209,.178,.209,-.018],[.26,.176,.199,-.019],
      [.303,.153,.182,-.019],[.34,.119,.151,-.019],[.367,.061,.091,-.021],[.373,0,0,-.021]],cap,31)
   const band=[.206,.18,.213,-.018]
   b.shell([[.19,.173,.205,-.017],band,[.235,.18,.21,-.018],[.251,.175,.203,-.02]],trim,32)
   rimLine(b,.191,.174,.208,-.017,.0074,mitt,1)
   rimLine(b,.241,.179,.209,-.017,.0069,leather,1)
   for(let s of sides){
     b.tube([[.086*s,.211,-.201],[.081*s,.321,-.157],[.057*s,.368,-.018],[.082*s,.331,.107],[.087*s,.242,.157]],.0047,mitt,21,5)
     b.ball(.145*s,.124,.018,.039,.095,.064,trim,[.066,0,.043*s])
     b.ball(.166*s,.116,.017,.021,.058,.054,cap)
     b.rod([.18*s,.132,.008],[.19*s,.132,.008],.018,brass,.017,10)
     b.place([.076*s,.246,.175],[-.26,.316*s,-.092*s,'YXZ'],()=>{
       b.pad(0,0,0,.075,.056,.022,trim,.656)
       b.pad(0,0,.009,.067,.05,.027,brass,.676)
       b.pad(0,0,.023,.058,.042,.022,lacquer(0x264c5e),.679)
       b.ball(-.019,.008,.045,.018,.011,.0026,glow(0xc2edf1),[0,0,.342],9,6)
     })
     b.node('lids'+s,'pilotHead',.055*s,.112,.144)
     b.ball(0,0,0,.021,.026,.007,skin(0xffefd1),[0,.27*s,0])
     b.ball(-.001*s,0,.008,.015,.026,.006,0x342522,[0,.27*s,0])
     b.bead([-.001*s-.004,.01,.014],.0051,glow(0xfffbe3),7,4)
     b.at('pilotHead')
     b.tube([[.029*s,.149,.147],[.054*s,.156,.143],[.082*s,.154,.131]],.0047,hair,8,5)
     b.ball(.082*s,.078,.115,.023,.011,.005,skin(0xe99060),[0,.476*s,0])
     b.ball(.103*s,.168,.116,.019,.05,.016,hair,[0,.51*s,.52*s])
   }
   b.rod([-.026,.251,.201],[.026,.251,.201],.0095,brass)
   b.ball(0,.083,.147,.014,.011,.015,skin0)
   b.tube([[-.023,.051,.133],[0,.044,.134],[.023,.051,.133]],.0027,0x7c3a27,8,4)
   for(let i=-2;i<=2;i++){
     let x=i*.032
     b.ball(x,.18+u(-.014,.014),.142-.39*x*x,.026,.038,.023,hair,[0,0,.55+u(-.34,.32)],11,7)
   }
 })
 b.at('root')
 for(let s of sides){
   let hip=[s*.098,.359,-.296],knee=[s*.131,.292,.023],ankle=[s*.154,-.053,-.055]
   b.rod(hip,knee,.098,blue,.078,14);b.bead(knee,.082,blue)
   b.rod(knee,ankle,.076,blue,.058,13)
   b.rod(ankle,[s*.151,.107,-.027],.06,mitt,.073)
   b.pad(.152*s,-.116,.021,.069,.051,.142,sole,.51)
   b.ball(s*.21,.698,-.288,.086,.117,.084,shirt,[-.44,0,s*.217])
   b.rod([s*.224,.669,-.285],[s*.243,.549,-.229],.078,shirt,.058)
   b.bead([s*.24,.551,-.237],.061,shirt)
   b.rod([s*.243,.554,-.231],[s*.245,.564,-.196],.059,cloth(0xf6d8b4),.062)
   b.rod([s*.239,.555,-.199],[s*.227,.593,-.076],.049,skin0,.034)
   b.rod([s*.234,.568,-.128],[s*.229,.584,-.076],.046,mitt,.039)
   b.ball(s*.23,.592,-.065,.058,.037,.045,mitt,[.27,0,-.29*s])
   for(let f=0;f<4;f++)b.ball(s*(.197+.021*f),.59-.008*f,-.038-.01*f,.015,.026,.026,leather,[.23,0,0],8,6)
 }
}
function drivePose(n,time,power,roll,tandem=false){
   const blink=T.MathUtils.smoothstep(sin(time*1.693+.462*sin(time*.793)),.9924,.99963)
   for(let s of sides)n['lids'+s].scale.y=1.-.94*blink
   n.pilotHead.rotation.set(.032+sin(time*1.61)*.038,clamp(roll*-.75,-.42,.42)+.106*sin(time*.791),.019*cos(time*.8))
   for(let j=0;j<6;j++){
     let a=time*5.4-j*.93
     n['scarf'+j].rotation.set((j===0?.735:j===1?-.14:j===2?-.33:j===3?-.207:-.037)+sin(a)*.072*(1.+power),
       tandem?((j===0?-1.004:.053)+.052*cos(.803*a)):(j===0?-.72:.062)+.112*cos(.803*a),
       sin(time*3.418-j*.623)*(tandem?.096:.173))
   }
}

function build(){
 const b=new Workshop()
 base(b);hull(b);skids(b);cabin(b);dashboard(b);flappers(b);b.hide=.35;pilot(b);b.hide=0
 const model=b.finish(),start=model.joints.findIndex(o=>o.name==='scarf0')
 const {position,links}=model.body.geometry.attributes
 for(let i=0;i<links.count;i++)if(links.getX(i)===start){
    const z=position.getZ(i),k=clamp(Math.floor(-z/.116+.0001),0,5)
    links.setX(i,start+k);position.setZ(i,z+k*.116)
 }
 return model
}
function wingsAt(n,phase,power=0,fold=[1,1]){
 for(let s of sides)for(let f of sides){
   let front=f===1,joint=n['wing'+s+'_'+f]
   let stroke=sin(phase+(front?0:PI+.339))
   let w=fold[s===1?0:1]
   joint.rotation.set((front?.058:-.052)-.146*cos(phase)*f,0,
      s*(w*((front?.136:-.024)+(.242+.225*power)*stroke)+(1.-w)*1.295),'ZXY')
 }
 for(let i=-1;i<=1;i++)n['dial'+i].rotation.set(-.222,PI,1.94-power*3.879+i*1.229+.023*sin(phase+i),'YXZ')
}
const blend=(a,b,r,dt)=>lerp(a,b,1-Math.exp(-r*dt))
const delta=(a,b)=>atan2(sin(b-a),cos(b-a))
const hullTest=[
 [0,.161,1.01,1.008],[0,.124,-.926,1.015],[0,.044,0,1.002],
 [0,1.439,-.754,.414],[0,.947,-.223,.516],[0,.81,.36,.662],[0,-.269,-1.337,.644],
 [0,.574,-1.231,.626],[0,-.229,1.337,.677],[0,-.391,.278,.659],
 [.252,.946,-.823,.531], [0,-.401,.736,.511]
]
// Cover the angled shock absorbers as well as the two curved skid tips.
for(let side of sides){
  for(let z of [-1.123,-.593,-.038,.507,1.013,1.542])hullTest.push([side*.746,-.868,z,.479])
  hullTest.push([side*.514,-.383,.775,.535],[side*.624,-.128,.555,.307],[side*.502,-.329,-.621,.492])
}
// Sampling the stroke envelope keeps the tips clear even between frame
// samples. In narrow spaces the two pairs can rise independently.
function envelope(x,fold){
 let t=0
 for(let side of sides){
   const w=fold[side===1?0:1]
   for(let fore of sides){
     let f=fore===1,angle=(1-w)*1.307+w*(f?.136:-.024)
     for(let r of [.49,1.045,1.56]){
        const p=x[t++]||[]
        p[0]=side*(.678+cos(angle)*r)
        p[1]=(f?-.091:-.209)+sin(angle)*r
        p[2]=(f?.614:.123)+(f?.361:-.279)*r
        p[3]=.602+r*w*(f?.286:.233)
        x[t-1]=p
     }
   }
 }
}
export function ornithopter({shop,cam,air}){
 const actor=shop.make(build(),{width:7.4,height:.11,age:.101})
 const n=actor.link,root=n.root
 const pos=V(),vel=V(),q=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ')
 const resolution=V(),testPoint=V(),at=V(),trial=V(),nextQ=new T.Quaternion()
 const left=V(),front=V(),slide=V(),desired=V(),passenger=V()
 const boomAxis=V(),anchor=V(),lookEye=V(),lastAxis=V(),bend=V(),sweep=V()
 let bearing=0,climb=0,bank=0,phase=0,power=0,touch=false,lowest=0

 let seatMotion=0,inside=false,auto=false,looking=false
 let lookA=0,lookB=0,distance=7.54,wanted=7.54,arm=7.54,transition=0
 let spread=[1,1],edge=[1,1]
 const wingTips=[]
 function setRot(m,a,b,r){return m.setFromEuler(angles.set(-b,a+PI,r,'YXZ'))}
 function probe(p,rot,parts,from=0,to=parts.length){
   let closest=99
   for(let j=from;j<to;j++){
      let a=parts[j]
      testPoint.set(a[0],a[1],a[2]).applyQuaternion(rot).add(p)
      let d=air.dist(testPoint)-a[3]
      if(d<closest){closest=d;at.copy(testPoint)}
   }
   return closest
 }
 function space(p,rot){
   const deck=probe(p,rot,hullTest)
   resolution.copy(at)
   edge[0]=probe(p,rot,wingTips,6,12)
   if(edge[0]<deck)resolution.copy(at)
   edge[1]=probe(p,rot,wingTips,0,6)
   const d=min(deck,edge[0],edge[1])
   if(d===edge[1])resolution.copy(at)
   return d
 }
 function advance(dt,yaw,pitch,sx,sy,sz,boost){
   const diff=delta(bearing,yaw),nearby=space(pos,q)
   let slow=clamp(.237+max(0,nearby)*.948,.249,1)
   const turn=clamp(diff*9.,-3.6,3.6)
   let speed=(boost?32.2:13.86)*slow
   let f=clamp(pitch,-1.482,1.482)
   front.set(-sin(yaw)*cos(f),sin(f),-cos(yaw)*cos(f))
   left.set(cos(yaw),0,-sin(yaw))
   desired.copy(front).multiplyScalar(sz).addScaledVector(left,sx)
   desired.y+=sy
   desired.normalize().multiplyScalar(speed)
   vel.lerp(desired,1-Math.exp(-dt*(speed<vel.length()?5.973:3.86)))
   if(vel.length()<.017)vel.setScalar(0)
   const speedRatio=clamp(vel.length()/18.,0.,1.)
   power=blend(power,.031+speedRatio*.738+(sy>0?.106:0),4.26,dt)
   // Detect a lateral approach before a wing meets stone. Taking short
   // substeps prevents passing through thin rails with Shift held down.
   let da=turn*dt
   let desiredTilt=((inside||auto?f:f*(.231+.42*speedRatio))-.037*sz+.072*sy)
   let db=blend(climb,clamp(desiredTilt,-1.482,1.482),8.55,dt)-climb
   let dr=blend(bank,clamp(-.091*turn+.222*sx,-.38,.38),5.721,dt)-bank
   let count=max(1,Math.ceil((vel.length()*dt+2.4*(abs(da)+abs(db)+abs(dr)))/.213))

   touch=false
   for(let i=0;i<count;i++){
     setRot(nextQ,bearing+da/count,climb+db/count,bank+dr/count)
     slide.copy(vel).multiplyScalar(dt/count);trial.copy(pos).add(slide)
     space(trial,nextQ)
     const oldLeft=spread[0],oldRight=spread[1]
     for(let j=0;j<2;j++){
        let k=j===0?6:0
        // Fold only if the obstruction lies to the side. Below a ceiling
        // the expanded, shallow stroke often has more headroom.
        let now=edge[j],old=spread[j],delta=dt/count
        let proposal=clamp(old+(now<.356?-4.75:1.88)*delta,.029,1.)
        if(proposal===old)continue
        spread[j]=proposal;envelope(wingTips,spread)
        let newGap=probe(trial,nextQ,wingTips,k,k+6)
        if(proposal<old?newGap<now+.0003:newGap<.023){
           spread[j]=old;envelope(wingTips,spread)
        }
     }
     let gap=space(trial,nextQ)
     for(let j=0;j<6&&gap<.003;j++){
        let hitNormal=air.normal(resolution)
        if(hitNormal.lengthSq()<.5)break
        let correction=min(.257,.008-gap)
        trial.addScaledVector(hitNormal,correction)
        let inward=vel.dot(hitNormal)
        if(inward<0)vel.addScaledVector(hitNormal,-inward)
        gap=space(trial,nextQ);touch=true
     }
     if(gap>=-.004&&trial.distanceTo(pos)<.326){
        pos.copy(trial)
        q.copy(nextQ);bearing+=da/count;climb+=db/count;bank+=dr/count
     }else{
        if(oldLeft!==spread[0]||oldRight!==spread[1]){
           spread[0]=oldLeft;spread[1]=oldRight;envelope(wingTips,spread)
        }
        touch=true;vel.multiplyScalar(.55);break
     }
   }
   pos.clampLength(0,890)
   lowest=space(pos,q)
   pose(dt)
 }
 function pose(dt){
   phase+=dt*tau*(7.2+2.82*power)
   root.position.copy(pos)
   root.position.y+=(.067*sin(2.49*phase/20.)+.024*sin(.286*phase))*clamp(lowest*3.72,0,1)
   root.quaternion.copy(q)
   wingsAt(n,phase,power,spread)
   drivePose(n,phase/47.,power,bank,true)
 }
 function camera(dt,yaw,pitch){
    if(!looking){
       lookA=blend(lookA,0,3.93,dt)
       lookB=blend(lookB,0,6.43,dt)
    }
    transition=blend(transition,looking?1:0,7.8,dt)
    const a=yaw+lookA,b=clamp(pitch+lookB,-1.508,1.488)
    const fovy=clamp(2*Math.atan(tan(.552)*max(1,1.41/cam.aspect)),1.104,1.58)
    const pull=clamp(b-.326+.197*transition,-1.778+.15*transition,1.41)
    boomAxis.set(sin(a)*cos(pull),-sin(pull),cos(a)*cos(pull))
    anchor.copy(root.position);anchor.y+=.251
    distance=blend(distance,wanted,6.8,dt)
    // Soft collision mantle around the boom. Start to reel in while a
    // pillar is still off axis, before it can cross the viewing ray.
    let safe=air.beam(anchor,boomAxis,distance,.337)
    bend.copy(boomAxis).sub(lastAxis).divideScalar(max(.012,dt)).clampLength(0,2.15)
    if(dt===0)bend.setScalar(0)
    lastAxis.copy(boomAxis)
    for(let k=1.52;k<distance;k+=.373){
       lookEye.copy(anchor).addScaledVector(boomAxis,k)
       let gap=air.dist(lookEye)
       let soft=T.MathUtils.smoothstep(gap,.34,1.68)
       safe=min(safe,k+(distance-k)*soft)
       sweep.copy(vel).addScaledVector(bend,k).multiplyScalar(.248).clampLength(0,4.25)
       let advance=sweep.length()
       if(advance>.14){
          // A single leading probe can miss a thin branch as both the
          // pilot and the chase camera descend at speed. Sweep the gap.
          let intervals=Math.ceil(advance/1.18)
          sweep.divideScalar(intervals)
          for(let j=1;j<=intervals;j++){
             lookEye.add(sweep)
             let beyond=air.dist(lookEye)
             let limit=k+.091+.075*advance*j/intervals
             safe=min(safe,limit+(distance-limit)*T.MathUtils.smoothstep(beyond,.365,1.694))
          }
       }
    }
    const hard=air.beam(anchor,boomAxis,distance,.319)
    arm=dt===0?safe:min(hard,clamp(blend(arm,safe,safe<arm?16.53:4.86,dt),arm-14.76*dt,arm+10.81*dt))
    auto=arm<2.39
    // As the boom runs out of room, ease over the headrest to the same
    // point as the first-person camera. The horizon remains level.
    seatMotion=clamp(seatMotion+(inside?1:-1)*dt*2.969,0,1)
    const blendIn=max(T.MathUtils.smoothstep(seatMotion,0,1),1.-T.MathUtils.smoothstep(arm,1.82,4.31))
    passenger.set(0,1.439,-.754).applyQuaternion(q).add(root.position)
    cam.position.copy(anchor).addScaledVector(boomAxis,arm).lerp(passenger,blendIn)
    if(blendIn>.001&&blendIn<.999){
       cam.position.y+=.664*4*blendIn*(1-blendIn)
       air.fit(cam.position,.32)
    }
    const pitchAdjust=clamp(.62*(pitch-climb),-.074,.119)
    const pilotPitch=clamp(climb+pitchAdjust-.086+lookB,-1.555,1.463)
    const pilotYaw=bearing+clamp(delta(bearing,yaw)+lookA,-1.431,1.431)
    const frame=clamp((arm-3.24)/4.2,0,1)
    let pitchChase=clamp(pull+.224*frame*(1.-.934*transition),-1.555,1.45)
    cam.rotation.set(lerp(pitchChase,pilotPitch,blendIn),a+delta(a,pilotYaw)*blendIn,bank*.29*blendIn,'YXZ')
    let cockpitFov=clamp(81.6+20.*(1.6-cam.aspect),81.6,97)
    const close=1.-T.MathUtils.smoothstep(distance,4.81,6.64)
    cam.fov=lerp(fovy*180/PI-14.41*close,cockpitFov,blendIn)
    cam.near=lerp(.082,.043,blendIn)
    cam.updateProjectionMatrix()
    actor.refresh(blendIn>.581)
 }
 // The same airframe, passengers, velocity and wing phase survive handover.
 // Steering follows a periodic curve, with radial correction for a new entry.
 const course=V()
 const radius=a=>89+14*cos(a*2+.4)+5*sin(3*a)
 const height=a=>51+6*sin(a*2+.8)+3*sin(a*3+.22)
 function courseAt(a){
    const u=a+.145, r=radius(u)
    course.set(r*sin(u)-pos.x,height(u)-pos.y,r*cos(u)-pos.z)
    const d=hypot(pos.x,pos.z)
    if(d<60 && pos.y<94){
       course.set(sin(a)*28,28,cos(a)*28)
    }else if(pos.y<47 && d>132){
       course.set(0,42,0)
    }else if(pos.y<45)course.y=max(course.y,14)
    course.normalize()
    return [atan2(-course.x,-course.z),Math.asin(clamp(course.y,-.91,.91))]
 }
 const start=-1.15
 pos.set(radius(start)*sin(start),height(start),radius(start)*cos(start))
 const [heading,angle]=courseAt(start)
 bearing=heading
 climb=angle*.5
 vel.copy(course).multiplyScalar(13.86)
 setRot(q,bearing,climb,bank)
 envelope(wingTips,spread)
 power=.6
 lowest=space(pos,q)
 pose(0)
 // In covered lanes the safe way back to the sky is the corridor the
 // pilot actually flew. Save poses only below the open airspace.
 const trail=[]
 let retracing=false
 function exposed(){
    const d=hypot(pos.x,pos.z)
    return pos.y>100 || d>154 || (d>64 && pos.y>48)
 }
 function remember(){
    if(exposed())trail.length=0
    const last=trail[trail.length-1]
    if(!last || last.p.distanceToSquared(pos)>.026 || last.q.angleTo(q)>.074){
       trail.push({p:pos.clone(),q:q.clone(),a:bearing,b:climb,r:bank,w:spread.slice()})
    }
 }
 function handBack(){
    retracing=trail.length>1 && !exposed()
    auto=looking=false
    lookA=lookB=transition=0
 }
 function backtrack(dt){
    let budget=dt*7.4
    const old=pos.clone()
    while(trail.length && budget>0){
       const target=trail[trail.length-1]
       const dist=max(pos.distanceTo(target.p),q.angleTo(target.q)*3,.001)
       const t=min(1,budget/dist)
       pos.lerp(target.p,t)
       bearing+=delta(bearing,target.a)*t
       climb=lerp(climb,target.b,t)
       bank=lerp(bank,target.r,t)
       setRot(q,bearing,climb,bank)
       for(let i=0;i<2;i++)spread[i]=lerp(spread[i],target.w[i],t)
       budget-=dist*t
       if(t>=1)trail.pop()
    }
    if(dt>0)vel.subVectors(pos,old).divideScalar(dt)
    envelope(wingTips,spread)
    lowest=space(pos,q)
    pose(dt)
    retracing=trail.length>0
 }
 function cruise(dt){
    if(retracing)backtrack(dt)
    else {
       const [a,b]=courseAt(atan2(pos.x,pos.z))
       advance(dt,a,b,0,0,1,false)
    }
    actor.refresh()
 }
 function move(dt,{yaw,pitch,sx,sy,sz,boost}){
    if(!trail.length)remember()
    retracing=false
    advance(dt,yaw,pitch,sx,sy,sz,boost)
    remember()
    camera(dt,yaw,pitch)
 }
 return {actor,root,move,cruise,camera,handBack,
   get phase(){return phase},
   frameCrew(){looking=true;lookA=1.095;lookB=-.038;transition=1},
   zoom(delta){wanted=clamp(wanted*Math.exp(delta*.0011),4.81,14.6)},
   look(dx,dy){looking=true;lookA=delta(0,lookA-dx);lookB=clamp(lookB-dy,-1.311,1.238)},
   release(){looking=false},
   status:()=>({pos:pos.toArray(),speed:vel.length(),touch,bearing,climb,bank,arm,seat:inside,auto,phase,gap:lowest,spread:spread.slice(),distance})
 }
}
