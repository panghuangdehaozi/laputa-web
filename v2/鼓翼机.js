import {colored} from './彩绘.js'
import * as T from 'three'
import {V,tau,Workshop,seeded,iron,copper,cloth,hide,skin,glass,wing,lacquer,glow} from './旧城部件.js'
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
       b.rod([.706*s,-.636,.759],[.729*s,-.683,.706],.052,gunmetal,.042,10)
       b.rod([.729*s,-.679,.709],[.788*s,-.936,.482],.031,shine,.021)
       b.rod([.788*s,-.943,.432],[.788*s,-.943,.539],.056,gunmetal,.053,12)
       b.rod([.788*s,-.943,.456],[.788*s,-.943,.471],.058,brass,.057,12)
       b.rod([.788*s,-.943,.512],[.788*s,-.943,.522],.055,brass,.054,12)
       for(let k=0;k<=4;k++){
          const p=V(.706*s,-.636,.759).lerp(V(.615*s,-.417,z),.188*k)
          const a=V(-.003*s,.009,.008)
          b.rod(p.clone().sub(a),p.clone().add(a),.039,brass,.039,11)
       }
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
     // Small branching cells end exactly at the trailing edge, alternating
     // with shorter veins that terminate on their neighbouring rib.
     for(let i=0;i<6;i++){
        let t=.114+i*.129
        let h=sin(i*2.17)*.045
        vein([[t,.03],[t+.033,.231+h],[t+.018,.511],[t+.055,.731],[t+.061,.993]],.00196,0xd7c28e)
        vein([[t+.018,.511],[t-.002,.688+h],[t-.033,.926]],.00154,0xf4e4b5)
        vein([[t+.06,-.261],[t+.087,-.471+h],[t+.064,-.661],[t+.101,-.965]],.0022,0xa09269)
        vein([[t+.064,-.661],[t+.029,-.75],[t+.013,-.964]],.00176,0xe5ce93)
     }
     for(let j=0;j<6;j++)vein([[.067+j*.079,-.729],[.099+j*.083,-.875],[.151+j*.089,-.961]],.0022,0xc7b69d)
   })
 }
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
// A parked, unoccupied machine on the old garden compass. There is no pilot
// rig, flight controller or interior scene in this separate exterior study.
export const compass={x:17.96,z:10.93,yaw:-2.196}
export function land(root){
 const {x,z,yaw}=compass
 const b=new Workshop()
 base(b);hull(b);skids(b);cabin(b);dashboard(b);flappers(b)
 const model=b.finish(),nodes=[],n={}
 for(let j of model.joints){
   const o=new T.Object3D()
   o.position.set(...j.pt)
   if(j.parent!==-1)n[j.parent].add(o)
   n[j.name]=o
   nodes.push(o)
 }
 wingsAt(n,1.015,.004,[.343,.377])
 n.root.rotation.y=yaw
 n.root.scale.setScalar(.1)
 n.root.position.set(x,32.17,z)
 n.root.updateMatrixWorld(true)
 const p=V(),N=V(),c=new T.Color()
 const B=colored('flapter','庭院 · 停在罗盘上的鼓翼机')
 for(const obj of [model.body,model.translucent]){
    const g=obj.geometry
    const {position,normal,glaze,links}=g.attributes
    const ids=['vessel','enamel','flapLight','windscreen','membrane','hide']
    const out=new Int32Array(position.count)
    const index=k=>k===7?3:k===8?4:k===10?5:k===4?2:k>=1&&k<3?0:1
    for(let j=0;j<position.count;j++){
       const mat=nodes[links.getX(j)].matrixWorld
       p.fromBufferAttribute(position,j).applyMatrix4(mat)
       N.fromBufferAttribute(normal,j).transformDirection(mat)
       c.setRGB(glaze.getX(j),glaze.getY(j),glaze.getZ(j),T.SRGBColorSpace)
       const k=glaze.getW(j),id=ids[index(k)]
       out[j]=B.vert(id,p,N,c.toArray(),[k,p.y-32.071])
    }
    const I=g.index.array
    for(let i=0;i<I.length;i+=3)B.tri(ids[index(glaze.getW(I[i]))],out[I[i]],out[I[i+1]],out[I[i+2]])
    g.dispose()
 }
 B.commit(root)
}
