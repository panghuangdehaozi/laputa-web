import * as T from 'three'
import {PI,TAU,v,polar,cos,sin,lerp} from './造型.js'

// Removable scale object. Its bow, fins, bridge and doorframes stay inside
// the same outer envelope used by the clearance tests.
export function hatch(W,p,x,side){
 const {tint,box,beam,cyl,lathe,put,sweep}=W
 const q=(a,y,z)=>p(x+a,y,side*z)
 const plate=(id,a,y,z,w,h,d)=>{tint(id);box(q(a,y,z),w,h,d)}
 const bar=(id,a,b,r,t=r,n=7)=>{tint(id);beam(q(...a),q(...b),r,t,n)}
 const mid=x===0
 const cut=new T.Shape()
 cut.moveTo(-1.188,1.116)
 cut.lineTo(1.188,1.116)
 cut.lineTo(1.188,1.648)
 cut.quadraticCurveTo(1.188,1.814,1.026,1.814)
 cut.lineTo(-1.026,1.814)
 cut.quadraticCurveTo(-1.188,1.814,-1.188,1.648)
 cut.closePath()
 const hole=new T.Path()
 hole.moveTo(-.506,1.225)
 hole.lineTo(-.506,1.567)
 hole.quadraticCurveTo(-.506,1.671,-.408,1.671)
 hole.lineTo(.408,1.671)
 hole.quadraticCurveTo(.506,1.671,.506,1.567)
 hole.lineTo(.506,1.225)
 hole.closePath()
 cut.holes.push(hole)
 const edge=new T.ExtrudeGeometry(cut,{curveSegments:5,depth:.967,bevelThickness:.009,bevelSize:.009,bevelSegments:1})
 tint('band')
 put(edge,q(0,0,2.344),side>0?0:PI)
 // The outer doors reveal a short, sealed airlock. Riveted inner
 // leaves close the hull beyond the passengers' turnaround.
 plate('ropeIron',0,1.45,3.117,1.093,.498,.02)
 if(side===1){
    for(let s of [-1,1]){
       plate('pipe',s*.224,1.434,3.128,.442,.387,.008)
       plate('harbour',s*.229,1.321,3.133,.428,.119,.006)
       plate('oldGold',s*.013,1.43,3.135,.008,.372,.006)
       plate('moorRail',s*.422,1.43,3.138,.026,.388,.017)
       for(let k of [-1,1]){
          const u=s*(.246+.097*k),cy=1.469
          bar('oldGold',[u,cy,3.131],[u,cy,3.139],.059,.056,24)
          bar('ropeIron',[u,cy,3.138],[u,cy,3.142],.048,.049,24)
          bar('cargoGlass',[u,cy,3.141],[u,cy,3.144],.044,.044,24)
          bar('oldGold',[u-.03,cy+.031,3.144],[u+.006,cy+.042,3.144],.0021)
          for(let i=0;i<10;i++){
             const a=TAU*i/10,X=u+.052*cos(a),Y=cy+.052*sin(a)
             bar('ropeIron',[X,Y,3.138],[X,Y,3.141],.0022)
          }
       }
       for(let i=0;i<6;i++){
          const u=s*(.068+.059*i)
          plate('ropeIron',u,1.322,3.138,.008,.103,.005)
          for(let y of [1.283,1.36])bar('oldGold',[u,y,3.14],[u,y,3.143],.0027)
       }
       plate('oldGold',s*.232,1.386,3.134,.422,.004,.006)
       for(let y of [1.289,1.53])plate('moorRail',s*.063,y,3.136,.052,.019,.013)
    }
    // Spoked handwheel on the central locking bar.
    const hub=mid?1.423:1.401
    bar('oldGold',[0,hub,3.128],[0,hub,3.148],.016,.012,14)
    const rim=a=>[.046*cos(a),hub+.046*sin(a),3.146]
    for(let i=0;i<24;i++){
       const a=TAU*i/24
       bar('moorRail',rim(a),rim(a+TAU/24),.0046)
       if(i%4===0)bar('oldGold',[0,hub,3.146],rim(a),.0034)
    }
    for(const x of [-.327,0,.327]){
       plate('ropeIron',x,1.575,3.134,.12,.027,.011)
       plate('deckLamp',x,1.574,3.142,.106,.012,.009)
    }
 }
 plate('harbour',0,1.238,3.248,1.098,.024,.297)
 plate('ropeIron',0,1.839,2.931,2.471,.116,.889)
 plate('oldGold',0,1.892,2.95,2.475,.022,.904)
 plate('band',0,1.166,3.23,2.54,.164,.486)
 for(let j of [-1,1]){
    plate('moorRail',j*.596,1.47,3.388,.115,.48,.21)
    plate('band',j*.906,1.524,3.34,.32,.143,.09)
    plate('harbour',j*1.151,1.493,3.34,.034,.456,.089)
    for(let y of [1.302,1.657]){
       plate('oldGold',j*.891,y,3.342,.448,.017,.061)
       for(let k=0;k<5;k++){
          const u=j*(.705+.096*k)
          bar('harbour',[u,y,3.363],[u,y,3.387],.01,.009,6)
       }
    }
    // Sliding leaves part in the middle, showing the unlit recess behind
    // the hull rather than a painted rectangle across the gangway.
    const extent=side===1?(mid?.137:j*(x<0?1:-1)<0?.139:.073):.508
    const u=j*(.514-extent*.5)
    plate('pipe',u,1.47,3.239,extent,.473,.042)
    for(let sign of [-1,1])plate('oldGold',u+j*sign*(extent*.5-.009),1.461,3.266,.012,.459,.021)
    const inner=j*(.54-extent)
    for(let y of [1.288,1.451,1.599])plate('harbour',u,y,3.255,extent-.014,.016,.021)
    if(extent>.192)plate('cargoGlass',u,1.537,3.277,.383,.087,.023)
    bar('oldGold',[inner,1.389,3.276],[inner,1.491,3.276],.007)
    for(let y of [1.389,1.491])bar('oldGold',[inner,y,3.275],[inner,y,3.247],.009)
    const corner=[q(j*.464,1.257,3.411),q(j*.464,1.501,3.411),q(j*.463,1.566,3.411),q(j*.407,1.628,3.411),q(j*.35,1.633,3.411),q(.21*j,1.633,3.411),q(0,1.633,3.411)]
    tint('oldGold');sweep(corner,corner.map(()=>.013),7,14)
    plate('harbour',.488*j,1.419,3.358,.039,.377,.138)
    plate('ropeIron',.431*j,1.621,3.355,.134,.089,.113)
    bar('oldGold',[j*1.086,1.158,3.452],[j*1.221,.482,3.3],.033,.048)
    for(let k=0;k<5;k++){
       plate('harbour',j*(.663+k*.105),1.166,3.481,.071,.118,.022)
       plate('oldGold',j*(.663+k*.105),1.191,3.494,.062,.011,.012)
    }
    bar('harbour',[j*1.132,1.817,3.282],[j*1.132,2.361,1.099],.037,.055)
    for(let k of [0,1]){
       const A=[j*.673,1.786,3.281-k*.49],B=[j*1.168,1.819,3.332-k*.469]
       bar('harbour',A,B,.016)
    }
 }
 plate('band',0,1.726,3.37,1.29,.104,.19)
 plate('oldGold',0,1.666,3.369,.895,.024,.166)
 plate('deckLamp',.034,1.611,3.135,.219,.012,.024)
 if(side===1)thresholds(W,q,x,plate,bar)
}

// Each boarding bridge can be recognised from the ground by its roof.
// The skylight, forward shutters and cargo winch remain inside the beam
// of the vessel. Nothing descends through the passenger headroom.
function thresholds(W,q,x,plate,bar){
 const {tint,put,box,beam,lathe,sweep}=W
 const pipe=(ink,path,r=.008,n=20)=>{
    tint(ink)
    sweep(path.map(p=>q(...p)),path.map(()=>r),7,n)
 }
 const panel=(color,x,y,z,w,h,d,tilt=0)=>{
    tint(color)
    box(q(x,y,z),w,h,d,new T.Quaternion().setFromAxisAngle(v(0,0,1),tilt))
 }
 function roundel(x,y,z,R,signal=false){
    bar('harbour',[x,y,z-.038],[x,y,z+.016],R*1.167,R*1.113,22)
    bar(signal?'safetyPaint':'oldGold',[x,y,z+.014],[x,y,z+.026],R,R*.94,27)
    bar(signal?'honeyGlass':'cargoGlass',[x,y,z+.026],[x,y,z+.031],R*.827,R*.789,27)
    if(signal)return
    for(let j=0;j<8;j++){
       const a=j*PI/4,w=R*(j%2?.482:.761)
       bar('moorRail',[x,y,z+.034],[x+w*cos(a),y+w*sin(a),z+.036],.008,.004)
       const p=x+R*.904*cos(a),H=y+R*.904*sin(a)
       bar('ropeIron',[p,H,z+.024],[p,H,z+.031],.004,.0033,6)
    }
    bar('oldGold',[x,y,z+.028],[x,y,z+.04],R*.176,R*.13,13)
 }
 function lamp(x,y,z){
    const P=q(x,y,z)
    tint('honeyGlass')
    lathe(P,[[.014,-.063],[.04,-.04],[.046,.019],[.034,.048],[.019,.052]],11)
    tint('harbour')
    lathe(P,[[.031,.029],[.065,.04],[.065,.046],[.031,.066],[.015,.081],[.015,.097]],12)
    tint('moorRail')
    lathe(P,[[.004,-.073],[.034,-.058],[.039,-.051],[.028,-.044]],12)
    for(let i=0;i<4;i++){
       const a=.73+i*PI/2
       beam(polar(.039,a,y-.057,P.x,P.z),polar(.055,a,y+.037,P.x,P.z),.004,.004,6)
    }
 }
 if(x===0){
    // Barrel roof and an arched fanlight. The fan bars carry a small
    // brass sun on axis with the two moving leaves of the door.
    const arch=(a,z,f=0)=>[(1.174+f)*cos(a),1.871+(.49+f)*sin(a),z]
    for(let k=0;k<22;k++){
       const t0=k*PI/22,t1=(k+1)*PI/22
       const c=(t0+t1)*.5
       const point=(a,z)=>q(...arch(a,z))
       const front=3.701,back=2.37
       const mid=q(0,1.872,front)
       const a=point(t0,front),b=point(t1,front),d=point(t0,back),e=point(t1,back)
       tint(k%2?'ceramic':'patina')
       put(W.raw([a,b,d,e].flatMap(p=>p.toArray()),[0,1,2,2,1,3]))
       tint('skypane')
       put(W.raw([a,b,mid].flatMap(p=>p.toArray()),[0,1,2]))
       for(const z of [2.431,3.118,3.716]){
          bar(z>3.6?'oldGold':'harbour',arch(t0,z),arch(t1,z),.027,.027,7)
       }
       if(k%2===0){
          bar('harbour',arch(t0,2.394,.009),arch(t0,3.746,.009),.018)
          bar('moorRail',[0,1.871,3.719],arch(t0,3.716),.014)
       }
       if(k%2)bar('deckLamp',arch(c,3.732,-.049),arch(c,3.733,-.056),.009,.011)
    }
    for(let side of [-1,1]){
       plate('harbour',side*1.166,1.864,3.57,.13,.126,.449)
       pipe('moorRail',[[side*1.139,1.57,3.364],[side*1.137,1.746,3.503],[side*1.144,1.813,3.719]],.024)
       lamp(side*1.041,1.739,3.609)
    }
    plate('harbour',0,1.884,3.62,2.447,.049,.234)
    plate('oldGold',0,1.903,3.736,2.419,.018,.016)
    roundel(0,2.039,3.72,.131)
 }else if(x<0){
    // Small forward cabin with rounded portholes and a shallow green visor.
    for(let side of [-1,1]){
       const x=side*.891
       plate('ceramic',x,1.506,3.457,.423,.368,.026)
       plate('oldGold',x,1.329,3.473,.421,.024,.038)
       roundel(x,1.503,3.489,.132)
       for(let k of [-1,1])plate('moorRail',x+.171*k,1.511,3.488,.01,.328,.008)
       bar('harbour',[side*1.136,1.478,3.38],[side*1.137,1.759,3.614],.026,.021)
       lamp(side*1.132,1.677,3.578)
    }
    for(let i=-6;i<=6;i++){
       const w=.1969,b=2.414,e=3.679-.248*(Math.abs(i)/6)**5
       plate(i%4===1?'patina':'ceramic',w*i,1.906,(b+e)*.5,w-.002,.048,e-b)
       plate('harbour',w*i,1.838,e,w+.005,.119,.038)
       plate('oldGold',w*i,1.78,e+.018,w+.006,.022,.022)
       bar('moorRail',[w*(i-.43),1.93,b],[w*(i-.43),1.932,e],.0078)
    }
    for(let i=-5;i<=5;i++){
       const h=1.904+.231*(1.-Math.abs(i)/5.56),l=1.895
       plate('harbour',i*.096,(h+l)*.5,3.572,.097,h-l,.121)
       panel('moorRail',i*.096,h,3.634,.113,.021,.035,-.392*Math.sign(i))
    }
    roundel(0,1.952,3.664,.138)
 }else{
    // A stern cargo davit. The tackle is parked above the right jamb.
    const y=2.366
    plate('harbour',.708,1.939,3.08,.48,.099,.541)
    tint('moorRail')
    lathe(q(.708,1.951,3.08),[[.189,0],[.193,.068],[.116,.088],[.102,.296],[.083,.361]],16)
    for(const side of [-1,1]){
       const k=.708+.067*side
       bar('harbour',[k,2.041,3.087],[k,y,3.98],.042,.031)
       bar('harbour',[k,2.074,3.031],[k,2.646,3.167],.052,.037)
       bar('oldGold',[k,2.638,3.164],[k,2.403,4.004],.011)
       bar('moorRail',[k,2.402,3.12],[k,2.395,3.878],.014)
       bar('harbour',[k,2.053,3.083],[k,2.471,3.103],.044,.032)
       bar('ropeIron',[k,2.646,3.161],[k,1.926,2.578],.01)
    }
    for(const [y1,z,w] of [[2.43,3.11,.14],[2.361,3.973,.079],[2.118,3.964,.052]]){
       bar('oldGold',[.616,y1,z],[.802,y1,z],w,w,18)
       for(const x of [.624,.797])bar('ropeIron',[x-.012,y1,z],[x+.013,y1,z],w*1.143,w*1.129,17)
    }
    for(let i=0;i<8;i++){
       const u=.638+.021*i
       bar('ropeIron',[u-.004,2.43,3.116],[u+.005,2.43,3.116],.142,.143,16)
    }
    for(const k of [.604,.814]){
       bar('oldGold',[k-.022,2.43,3.11],[k+.021,2.43,3.11],.057,.056,12)
       bar('oldGold',[k-.01,2.361,3.973],[k+.019,2.361,3.973],.029,.032,12)
    }
    for(const z of [3.923,4.014])bar('ropeIron',[.71,2.356,z],[.71,2.115,z],.007)
    pipe('oldGold',[[.711,2.103,3.962],[.709,2.043,3.962],[.704,1.997,3.941],[.704,1.989,3.967],[.712,2.012,4.023]],.012)
    for(let j=0;j<5;j++){
       plate('harbour',-.677+j*.169,1.931,2.979,.122,.084,.499)
       for(let d=0;d<6;d++)plate('moorRail',-.679+j*.169,1.983,2.783+d*.071,.121,.021,.02)
    }
    for(let k of [-1,1]){
       roundel(k*1.06,1.824,3.485,.067,true)
       plate('harbour',.891*k,1.692,3.353,.498,.109,.081)
       for(let j=0;j<6;j++)panel(j%2?'safetyPaint':'ropeIron',k*(.704+j*.073),1.697,3.383,.068,.073,.028,.348*k)
    }
 }
}

// Permanently bolted ribs follow the hull stations, with separate
// strakes on the gondola, intakes and cockpit window bars on the bridge.
export function keelDetail(W,p,stations){
 const {tint,put,box,cyl,beam,oval,skin,sweep,lathe}=W
 const rod=(id,A,B,r,w=r,n=8)=>{tint(id);beam(A,B,r,w,n)}
 const plate=(id,x,y,z,w,h,d,a=0)=>{tint(id);box(p(x,y,z),w,h,d,a)}
 const ell=(id,x,y,z,rx,ry,rz,n=1)=>{tint(id);oval(p(x,y,z),rx,ry,rz,0,n)}
 const shell=(x,t,r=0)=>{
   let j=stations.findIndex(([X])=>X>x)
   if(j<1)j=stations.length-1
   const a=stations[j-1],b=stations[j]
   const line=i=>lerp(a[i],b[i],(x-a[0])/(b[0]-a[0]))
   return p(x,line(1)+(line(2)+r)*cos(t),(line(3)+r)*sin(t))
 }
 for(let s of [-1,1]){
    const side=t=>PI+s*t
    for(let a of [.549,1.04,1.168,1.692,2.382]){
       const path=stations.slice(1,-1).map(([x])=>shell(x,side(a),.004))
       for(let n=1;n<path.length;n++)rod(a>2?'moorRail':'ropeIron',path[n-1],path[n],.016,.016,6)
    }
    for(let [a,b] of [[-12.19,-9.15],[-8.41,-6.399],[-4.93,-.69],[1.128,4.813],[6.67,9.771]]){
       const count=Math.floor((b-a)/.47)
       for(let k=0;k<count;k++){
          const x=lerp(a,b,(k+.5)/count)
          const t=side(1.105)
          rod('moorRail',shell(x,t,-.084),shell(x,t,.038),.127,.126,17)
          rod('harbour',shell(x,t,.032),shell(x,t,.043),.105,.094,14)
          rod(k%7===2?'deckLamp':'cargoGlass',shell(x,t,.041),shell(x,t,.051),.076,.076,14)
       }
    }
    for(let [n,[x,y,h,w]] of stations.entries()){
       if(n<2||n>=stations.length-2)continue
       const margin=n===7||n===9?.213:.143
       for(let k=1;k<20;k++){
          const t=side(.169+k*.123)
          rod('oldGold',shell(x+margin,t,-.055),shell(x+margin,t,.039),.023,.024,5)
       }
    }
    for(let [x,y,w] of [[-13.2,-.15,1.75],[-10.9,-.08,2.73],[-3,.015,3.33],[5.7,.1,3.25],[10.8,.17,2.69]]){
       for(let k=0;k<9;k++){
          let t=side(.57+k*.066)
          rod('harbour',shell(x+.313,t,.002),shell(x+.313,side(.636+k*.066),.003),.029)
       }
    }
    // The command cabin has its own deck rails and exterior bracing.
    for(let k=0;k<7;k++){
       const x=-4.47+k*.347
       plate('cargoGlass',x,3.355,.875*s,.243,.17,.027)
       plate('moorRail',x,3.25,.882*s,.302,.026,.049)
       plate('oldGold',x,3.458,.882*s,.312,.021,.047)
       plate('harbour',x-.157,3.361,.862*s,.033,.317,.089)
       plate('oldGold',x,3.364,.891*s,.014,.185,.014)
    }
    plate('ropeIron',-.137,3.091,.844*s,9.41,.12,.618)
    plate('oldGold',-.137,3.135,1.134*s,9.46,.053,.052)
    for(let k=0;k<29;k++){
       const x=-4.747+k*.327
       rod('harbour',p(x,3.097,s*1.114),p(x,3.301,s*1.114),.014)
       if(k%2===0)rod('harbour',p(x,3.144,s*1.123),p(x,2.594,s*1.328),.029,.042)
    }
    for(let y of [3.219,3.302])rod('oldGold',p(-4.75,y,s*1.114),p(4.421,y,s*1.114),.011)
    for(let x of [-11.037,10.022]){
       for(let k=0;k<6;k++){
          const u=x+.147*k
          plate('harbour',u,1.481,s*1.798,.076,.467,.712)
          plate('oldGold',u,1.733,s*1.798,.085,.046,.717)
       }
    }
    for(let x of [-7.98,8.58]){
       const w=s*3.05
       for(let u of [-.483,-.191,.098,.388]){
          rod('harbour',p(x+u,-.32,w),p(x+u+.047,-.32,w),.769,.769,28)
       }
       for(let dx of [-1.261,.739]){
          rod('harbour',p(x+dx,-.32,w),p(x+dx+.122,-.32,w),.842,.839,28)
          rod('moorRail',p(x+dx+.013,-.32,w),p(x+dx+.043,-.32,w),.849,.849,28)
       }
       for(let i=0;i<24;i++){
          const t=TAU*i/24
          const k=(u,h)=>p(x+u,-.32+h*cos(t),w+h*sin(t))
          rod('oldGold',k(-1.202,.811),k(-1.202,.878),.023,.022,6)
          rod('oldGold',k(.811,.814),k(.811,.882),.023,.022,6)
          rod('harbour',k(-1.732,.414),k(-1.281,.769),.022)
       }
       rod('ropeIron',p(x-1.829,-.32,w),p(x-1.757,-.32,w),.356,.414,28)
       rod('oldGold',p(x-1.848,-.32,w),p(x-1.81,-.32,w),.275,.304,24)
       ell('deckLamp',x-1.848,-.32,w,.048,.153,.153)
    }
    for(let k=0;k<8;k++){
       const x=10.72+k*.492
       const z=3.019+.05*k
       rod('moorRail',p(x,.311,s*2.16),p(x-.463,.331,s*z),.016,.039)
    }
    for(let x of [-8.14,6.92]){
       for(let i=0;i<4;i++){
          const x0=x-.306+i*.208
          rod('ropeIron',p(x0,3.244,s*.266),p(x0,.671,s*3.158),.026)
       }
       rod('harbour',p(x,3.663,s*.147),p(x+s*1.922,2.707,s*1.16),.024)
    }
 }
 // Concentric inspection plates along the recessed keel.
 for(let [j,x] of [-6.3,-4.5,-1,2,4.5].entries()){
    for(let [key,y,r,h] of [['harbour',-3.819,.449,.147],['oldGold',-3.879,.424,.039],['ropeIron',-3.879,.364,.04]]){
       tint(key);cyl(p(x,y,0),r,r,h,28)
    }
    // Preserve the limit of the original heel casting.
    tint('harbour');cyl(p(x,-3.847,0),.44,.444,.057,28)
    tint('moorRail');cyl(p(x,-3.867,0),.389,.391,.043,28)
    for(let k=-3;k<=3;k++){
       const l=.261*Math.sqrt(1.-(k/4)**2)
       plate('oldGold',x+k*.065,-3.89,0,.034,.02,2*l)
    }
 }
 // Windows under the forward observation blister follow the copper shell.
 for(let k=-6;k<=6;k++){
    const a=k*.207
    const y=-2.43-.83*cos(a),z=1.47*sin(a)
    const P=(t,u)=>p(-9.22+u,-2.43-.83*Math.sqrt(1.-(u/1.61)**2)*cos(t),1.47*Math.sqrt(1.-(u/1.61)**2)*sin(t))
    const frame=(u,d)=>P(a,u).add(v(0,-d*cos(a),d*sin(a)))
    for(let u of [-.894,.914]){
       rod('oldGold',frame(u,.012),P(a+.206,u),.039)
    }
    for(let u of [-.532,0,.532]){
       rod('ropeIron',frame(u,-.03),frame(u,.058),.167,.156,14)
       rod(k%4===1?'deckLamp':'cargoGlass',frame(u,.05),frame(u,.063),.131,.129,14)
    }
 }
}
