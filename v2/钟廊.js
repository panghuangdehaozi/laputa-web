import * as T from 'three'
import {v,polar,D,PI,TAU,sin,cos,max,min,lerp,rng} from './造型.js'
import {lots} from './地块.js'

// The module of a door is three metres. Buildings are set out from the same
// pavement survey as the little houses, even where two parcels share a court.
function local(W,origin,a){
 const p=(x,y,z)=>v(origin.x+x*cos(a)+z*sin(a),origin.y+y,origin.z+z*cos(a)-x*sin(a))
 const stone=(id,x,y,z,w,h,d,q=0)=>{W.tint(id);W.box(p(x,y,z),w,h,d,a+q)}
 const rod=(id,P,Q,u,w=u,n=7)=>{W.tint(id);W.beam(p(...P),p(...Q),u,w,n)}
 const trim=(id,x,y,z,path,n=16)=>{W.tint(id);W.lathe(p(x,y,z),path,n)}
 function section(id,points,depth){
    const back=points.map(([x,y,z])=>p(x,y,z-depth))
    const front=points.map(q=>p(...q))
    const N=points.length,idx=[]
    for(let j=1;j<N-1;j++)idx.push(0,j+1,j,N,N+j,N+j+1)
    for(let i=0;i<N;i++){
       const j=(i+1)%N
       idx.push(i,j,j+N,i,j+N,i+N)
    }
    W.tint(id)
    W.put(W.raw([...back,...front].flatMap(q=>q.toArray()),idx))
 }
 function arch(x,y,z,r,head,t=.046,d=.09,n=11,wall=false){
    const arc=(q,R)=>[x+cos(q)*R,y+head+R*sin(q),z]
    const tone=['lane','paver','chalk','lane']
    for(let i=0;i<n;i++){
       const a=i*PI/n+.006,b=(i+1)*PI/n-.006
       const key=2*i===n-1,h=r+t*(key?1.248:1.)
       section(tone[(i+1)%4],[arc(a,r),arc(a,h),arc(b,h),arc(b,r)],d)
       if(wall){
          const u=a-.006,v=b+.006,rim=r+.59*t
          const top=x=>[x,y+head+r+t+.059,z-.016]
          section('chalk',[[...arc(u,rim).slice(0,2),z-.016],top(arc(u,rim)[0]),top(arc(v,rim)[0]),[...arc(v,rim).slice(0,2),z-.016]],d*.74)
       }
    }
    for(let u of [-1,1]){
       const xx=x+u*(r+t*.51)
       stone('paver',xx,y+head*.5,z-d*.5,t*1.031,head,d)
       stone('chalk',xx,y+head,z-d*.5,t*1.43,.015,d+.022)
       stone('lane',xx,y+.017,z-d*.5,t*1.244,.035,d+.012)
    }
 }
 function window(x,y,z,w,h,door=false,tinted=false){
    const r=w*.5,s=h-r,F=z+.028
    const id=door?'oldWood':tinted?'skypane':'oldpane'
    stone('gloom',x,y+s*.5,z+.004,w+.021,s+.015,.021)
    stone(id,x,y+s*.5,z+.016,w,s,.016)
    arch(x,y,z+.05,r,s,.026,.061,9)
    const mid=p(x,y+s,z+.016)
    W.tint(id);W.beam(mid,p(x,y+s,z+.024),r+.003,r+.003,20)
    stone('paver',x,y+.003,z+.033,w+.106,.03,.106)
    if(door){
       for(let j=-2;j<=2;j++)stone('sash',x+j*w*.18,y+s*.5,F,.006,s,.007)
       for(let j of [.184,.764])stone('harbour',x,y+s*j,F+.005,w,.012,.014)
       rod('oldGold',[x+r*.431,y+s*.484,F],[x+r*.431,y+s*.484,F+.024],.012,.016)
    }else{
       stone('sash',x,y+h*.5,F,.011,h,.009)
       for(let h0 of [s*.451,s])stone('sash',x,y+h0,F,w,.011,.011)
       for(let j of [-1,1])rod('sash',[x,y+s,F],[x+j*.729*r,y+s+.71*r,F],.005)
    }
 }
 function column(x,y,z,H,w){
    trim('lane',x,y,z,[[0,0],[1.63,0],[1.63,.045],[1.51,.067],[1.14,.082],[1,.109],[.956,H-.107],[1.056,H-.076],[1.308,H-.064],[1.242,H-.048],[1.675,H-.024],[1.675,H],[0,H]].map(([r,y])=>[r*w,y]),13)
    for(let b of [.045,H-.053])trim('chalk',x,y+b,z,[[w*1.34,0],[w*1.616,.007],[w*1.462,.012]],12)
 }
 function rail(u,vv,y,z,rh=.158,finish='sash'){
    const n=Math.ceil((vv-u)/.089)
    stone('chalk',(u+vv)/2,y+.022,z,vv-u+.04,.044,.072)
    stone(finish,(u+vv)/2,y+rh,z,vv-u+.049,.032,.067)
    for(let j=0;j<=n;j++){
       const x=lerp(u,vv,j/n)
       if(j===n||j%6===0){
          stone('lane',x,y+rh*.5,z,.069,rh,.074)
          stone('paver',x,y+rh+.008,z,.083,.032,.086)
       }else{
          rod(finish,[x,y+.029,z],[x,y+rh,z],.011,.009,5)
          rod('bronze',[x,y+rh*.648,z],[x,y+rh*.832,z],.013,.015,6)
       }
    }
 }
 function roof(x,y,z,w,d,lift,C='fireClay',hip=.17){
    const pt=(t,i,j)=>[x+j*(w*.5-hip*t),y+t*lift-.047*sin(t*PI),z+i*d*.5*(1-t)]
    const ridge=Math.max(.01,w*.5-hip)
    const at=(a,b,t)=>a.map((h,i)=>lerp(h,b[i],t))
    stone('oldWood',x,y-.041,z,w-.067,.092,d-.083)
    const panels=[[-1,-1,-1,1],[-1,1,1,1],[1,1,1,-1],[1,-1,-1,-1]]
    for(let [sa,ha,sb,hb] of panels){
       const rows=8
       const A=t=>pt(t,sa,ha),B=t=>pt(t,sb,hb)
       const loc=(f,t,h)=>{const a=at(A(t),B(t),f);a[1]+=h;return p(...a)}
       for(let j=0;j<rows;j++){
          const s=j/rows,t=(j+1)/rows
          const a0=[loc(0,s,-.04),loc(1,s,-.04),loc(1,s,.014),loc(0,s,.014)]
          const b0=[loc(0,t,-.053),loc(1,t,-.053),loc(1,t,.006),loc(0,t,.006)]
          W.tint(C);W.put(W.skin([a0,b0]))
       }
       const n=Math.ceil((ha===hb?d:w)/.068)
       for(let j=1;j<n;j++){
          let l=j/n
          if(ha===hb&&j%2===0)continue
          const last=ha===hb?.791:.966
          const q=[0,.334,.57,last].map(t=>loc(l,t,.012))
          W.tint(C)
          for(let k=1;k<q.length;k++)W.beam(q[k-1],q[k],.014-k*.001,.013-k*.001,5)
       }
       W.tint('bronze')
       W.sweep([0,.273,.546,.78,1].map(t=>loc(0,t,.024)),[.023,.019,.02,.023,.024],7,9)
    }
    rod('oldWood',[x-ridge,y+lift,z],[x+ridge,y+lift,z],.036)
    for(let i of [-1,1])rod('bronze',[x-ridge-.042,y+lift+.021,z+.012*i],[x+ridge+.042,y+lift+.021,z+.012*i],.019)
 }

 return {p,a,stone,rod,trim,arch,window,column,section,rail,roof,face:(x,y,z,q=0)=>local(W,p(x,y,z),a+q)}
}
// Open bell stage. The sill supports the hanging yoke, with daylight
// through all four arches and a counterweight on one side.
function bellStage(W,site,size,blue){
 const {stone,trim,column,rod,rail,arch,p,face}=site
 const b=size*.5,r=b-.079,h=.402
 stone('oldPaving',0,-.037,0,size+.058,.112,size+.058)
 stone('chalk',0,.021,0,size+.109,.041,size+.109)
 for(let k=0;k<4;k++){
    const f=face(0,0,0,k*PI/2),z=b-.043
    f.column(z,.031,z,h+.037,.043)
    f.arch(0,.035,z+.052,r,h,.049,.106,13,true)
    f.rail(-r+.023,r-.023,.041,z-.009,.112,'moor')
    f.stone('bronze',0,h+r+.093,z+.061,.061,.105,.037)
    f.rod('moor',[-r,.44,z-.093],[r,.44,z-.093],.013)
 }
 const H=h+r+.136
 stone('lane',0,H,0,size+.03,.082,size+.03)
 stone('paver',0,H+.054,0,size+.114,.052,size+.114)
 for(let i of [-1,1])for(let j of [-1,1])rod('sash',[i*(b-.043),h+.03,j*(b-.043)],[i*(b-.043),H-.021,j*(b-.043)],.036)
 const btm=.166,rr=r*.658
 stone('oldWood',0,H-.145,0,b*1.822,.094,.109)
 rod('moor',[0,H-.158,0],[0,btm+.248,0],.017)
 trim('oldGold',0,btm,0,[[.99,.023],[1.061,.038],[1.,.058],[.931,.064],[.657,.151],[.604,.231],[.586,.266],[.497,.296],[.229,.307],[.129,.334],[0,.334]].map(([rad,y])=>[rr*rad,y]),26)
 trim('bronze',0,btm,0,[[rr*.931,.06],[rr*1.037,.069],[rr*.883,.081]],25)
 trim('harbour',0,btm,0,[[rr*.956,.027],[0,.134]],24)
 rod('oldGold',[0,btm+.142,0],[.018,btm-.004,.016],.013,.016)
 W.tint('bronze');W.oval(p(.02,btm-.023,.018),.037,.046,.038,0,1)
 if(blue){
    trim('patina',0,H+.058,0,[[0,0],[b*1.57,0],[b*1.44,.061],[b*1.074,.148],[b*.947,.215],[b*.817,.312],[b*.622,.412],[b*.241,.479],[0,.52]],22)
    for(let j=0;j<8;j++){
       const b0=(j+.5)*PI/4
       const q=[[b*1.54,.071],[b*1.19,.183],[b*1.073,.211],[b*.962,.279],[b*.845,.368],[b*.614,.476],[b*.263,.546]]
       for(let k=1;k<q.length;k++){
          const at=([r,h])=>[r*cos(b0),h+H,r*sin(b0)]
          rod('bronze',at(q[k-1]),at(q[k]),.012,.011,6)
       }
    }
    trim('bronze',0,H+.524,0,[[0,0],[.123,0],[.109,.054],[.052,.088],[.067,.153],[.03,.201],[.014,.314],[0,.326]],11)
 }else{
    site.roof(0,H+.122,0,size+.26,size+.267,.349,'fireClay',b+.054)
    trim('bronze',0,H+.465,0,[[.087,0],[.051,.072],[.01,.194],[0,.206]],9)
 }
}
function easternCourt(W,ivy){
 W.group('eastCourt','东坡 · 钟廊、连院与石阶','lane')
 const site=local(W,polar(46.04,53.512*D,12.701),53.512*D)
 const {p,stone,rod,window,column,arch,face,rail,trim,roof}=site
 // Joining the shallow south range and the tall wing makes a small L.
 const hall=face(-.557,0,-.061)
 hall.stone('lane',0,.04,0,1.146,.137,.726)
 hall.stone('chalk',0,.548,0,1.125,.986,.707)
 hall.stone('oldPaving',0,.578,0,1.162,.046,.744)
 const front=hall.face(0,0,.356),rear=hall.face(0,0,-.356,PI)
 for(let [i,F] of [front,rear].entries()){
    F.window(0,.017,0,.19,.331,true)
    for(let x of [-.363,.363])F.window(x,.146,0,.122,.193)
    for(let x of [-.349,0,.349])F.window(x,.674,0,.149,.243,false,x===0)
    F.stone('paver',0,1.028,0,1.229,.032,.093)
    F.stone('sash',0,.402,0,1.133,.034,.067)
 }
 ivy.push([rear,1.109,.942,16],[towerEnd(),.791,1.588,17])
 function towerEnd(){return face(.891,0,.03,PI/2)}
 const walk=hall.face(0,0,.688)
 walk.stone('oldPaving',0,.023,-.169,1.157,.092,.41)
 for(let i=0;i<4;i++){
    const x=(i-1.5)*.351
    walk.column(x,.068,-.023,.266,.036)
    if(i<3)walk.arch(x+.1755,.069,0,.14,.257,.038,.094,9,true)
 }
 walk.stone('lane',0,.564,-.168,1.186,.077,.439)
 walk.rail(-.552,.556,.596,-.025,.166)
 // The stairs rise along the outside of the cloister. The ramp leads
 // directly to a landing with its own return and the open gallery.
 for(let k=0;k<18;k++){
    const t=(k+.5)/18,h=.591*(k+1)/18
    hall.stone(k%3?'lane':'oldPaving',-.711,h*.5,-.348+.826*t,.269,h,.047)
    hall.stone('paver',-.711,h+.011,-.355+.826*t,.279,.022,.052)
    if(k%4===0)hall.stone('sash',-.836,h+.071,-.33+.826*t,.022,.147,.023)
 }
 hall.stone('oldPaving',-.711,.301,.583,.275,.606,.251)
 hall.stone('paver',-.711,.597,.591,.292,.043,.242)
 hall.rod('sash',[-.837,.176,-.332],[-.837,.751,.467],.015)
 hall.face(-.829,0,.603,-PI/2).rail(-.142,.147,.598,.021)
 hall.roof(0,1.084,0,1.328,.922,.314,'fireClay',.218)
 // Bell tower and round bay on the outer corner.
 const tower=face(.438,0,.03)
 tower.stone('oldPaving',0,.109,0,.969,.238,.953)
 tower.stone('chalk',0,.926,0,.897,1.519,.911)
 for(let y of [.25,.608,1.073,1.611]){
    tower.stone(y===1.073?'oldPaving':'lane',0,y,0,.958,.044,.962)
    tower.stone('paver',0,y+.032,0,.987,.019,.981)
 }
 for(let i=0;i<4;i++){
    const F=tower.face(0,0,0,i*PI/2)
    if(i===2)F.window(0,.01,.476,.254,.422,true)
    if(i===1)for(const x of [-.204,.204])F.window(x,.332,.461,.097,.181)
    if(i>0&&i!==3)for(let j of [-1,1])F.window(.163*j,.759,.459,.154,.264)
    F.window(0,1.202,.459,.188,.338)
    for(let s of [-1,1]){
       F.stone('lane',s*.411,1.343,.441,.071,.483,.077)
       F.rod('sash',[s*.38,1.509,.477],[s*.38,1.637,.55],.024,.029)
    }
 }
 bellStage(W,tower.face(0,1.674,0),.932,true)
 const apse=face(.531,0,.497)
 apse.trim('oldPaving',0,0,0,[[0,-.013],[.474,-.013],[.47,.106],[.44,.141],[.441,.167],[0,.185]],21)
 apse.trim('paver',0,0,0,[[.428,.112],[.432,.177],[.414,.198],[.413,.842],[.442,.881],[.456,.9],[.452,.936],[0,.937]],26)
 for(let k=-2;k<=2;k++){
    const F=apse.face(0,0,0,k*.523)
    F.window(0,.311,.411,.109,.389,false,true)
    F.stone('lane',.109,.519,.401,.034,.771,.044)
 }
 apse.trim('fireClay',0,.91,0,[[0,0],[.494,0],[.463,.069],[.347,.158],[.197,.204],[0,.234]],22)
 for(let j=-3;j<=3;j++){
    const F=apse.face(0,0,0,j*.446)
    F.rod('oldWood',[0,.943,.48],[0,1.139,.126],.013)
 }
 for(let [x,z,w] of [[-.293,.892,.237],[-1.024,.829,.176],[1.151,.445,.291],[1.392,-.196,.104]]){
    const pot=face(x,0,z)
    const bowl=pot.stone
    bowl('oldPaving',0,.017,0,2.12*w,.052,1.484*w)
    bowl('lane',0,.053,0,1.87*w,.062,1.284*w)
    for(let side of [-1,1]){
       for(let [h,thick,wide,material] of [[.149,.028,1.509,'paver'],[.131,.016,1.455,'patina'],[.103,.056,1.37,'lane']]){
          bowl(material,0,h,side*(.47*wide*w),2.113*w,thick,.137*w)
          bowl(material,side*.987*w,h,0,.145*w,thick,wide*w)
       }
       for(let i=-1;i<=1;i++){
          const off=i*w*.662
          pot.rod('bronze',[off,.079,side*.697*w],[off,.114,side*.741*w],.016,.01)
          pot.rod('paver',[off,.051,side*.638*w],[off,.087,side*.692*w],.019,.02)
       }
    }
    bowl('moor',0,.123,0,1.889*w,.033,1.236*w)
    ivy.urns.push([pot,w])
 }
}
function northWatch(W,ivy){
 W.group('harbourWatch','北岸 · 信号楼与飞廊','chalk')
 const lot=lots[40],F=local(W,v(lot.x,lot.y,lot.z),lot.a)
 const {stone,window,rod,trim,p,rail,column,face}=F
 stone('oldPaving',0,.029,0,1.053,.134,.978)
 stone('lane',0,.636,0,.98,1.206,.909)
 for(let i=0;i<4;i++){
    const S=face(0,0,0,i*PI*.5)
    const z=i%2?.491:.457
    if(i%2===0)S.window(0,.031,z,.197,.368,true)
    else for(let x of [-.176,.176])S.window(x,.19,z,.117,.272)
    S.stone('paver',0,.563,z-.008,1.067,.069,.147)
    for(let x of [-.281,0,.281])S.window(x,.681,z,.124,.398)
    for(let x of [-.413,.413]){
       S.stone('sash',x,.637,z,.062,1.264,.065)
       S.rod('sash',[x,.894,z+.047],[x,1.27,z+.244],.036)
    }
    S.rail(-.633,.633,1.363,.631,.188,'oldWood')
 }
 for(let k=0;k<3;k++)stone(k===2?'paver':k===1?'harbour':'oldWood',0,1.248+.049*k,0,1.22+.088*k,.06,1.209+.084*k)
 ivy.push([face(0,0,.454),.947,1.222,47])
 // Recessed windows and lantern panes. Brass rails sit in front of glass.
 trim('harbour',0,1.327,0,[[0,0],[.471,0],[.438,.116],[.415,.768],[.516,.798],[.521,.866],[0,.874]],12)
 for(let i=0;i<12;i++){
    const face=F.face(0,0,0,i*TAU/12)
    face.stone(i%3?'skypane':'ocherPane',0,1.815,.421,.199,.424,.039)
    face.stone('oldGold',0,1.826,.442,.224,.021,.023)
    face.stone('bronze',.112,1.838,.429,.024,.546,.035)
    face.rod('oldWood',[0,1.947,.464],[0,2.149,.574],.022)
 }
 bellStage(W,face(0,2.212,0),.797,false)
 // Weather vane above the roof ridge.
 rod('oldGold',[0,3.549,0],[0,3.99,0],.019,.008)
 rod('bronze',[-.352,3.863,0],[.325,3.863,0],.016)
 F.section('patina',[[-.428,3.86,.012],[-.293,3.931,.012],[-.316,3.863,.012],[-.293,3.792,.012]],.019)
 F.section('oldGold',[[.179,3.863,.014],[.374,3.97,.014],[.32,3.739,.014]],.024)
}
// The overshot wheel sits in the spillway after the foam, with its lower
// paddles just below water. The horizontal shaft crosses the stone cheeks
// on two piers. Only the visible end of the shaft enters the mill.
function cornMill(W,ivy){
 W.group('spillMill','南浔 · 水磨、齿圈与木构晒台','oldWood')
 const frame=local(W,polar(43.334,9.858*D,12.701),9.858*D)
 const core=frame.face(-3.813,0,0)
 const {p,stone,rod,section,window,face,roof,rail}=core
 stone('oldPaving',0,.081,0,2.318,.201,1.138)
 stone('paver',0,.16,0,2.352,.061,1.18)
 stone('lane',0,.473,0,2.241,.595,1.088)
 stone('chalk',0,1.016,0,2.238,.652,1.082)
 const slopes=[-.595,.595]
 for(let side of [-1,1]){
    const end=face(side*1.118,0,0,side*PI*.5)
    end.section('chalk',[[-.539,1.336,.001],[.539,1.336,.001],[0,1.848,.001]],.083)
    for(let j of [-1,1]){
       end.rod('oldWood',[j*.547,1.309,.011],[0,1.836,.011],.034)
       end.rod('oldWood',[j*.344,1.356,.016],[j*.166,1.66,.016],.016)
    }
    end.window(0,1.371,.004,.19,.296)
    end.rod('sash',[0,.731,.034],[0,1.163,.034],.033)
    end.stone('oldWood',0,1.316,.009,1.127,.071,.064)
    for(let i of [-.386,.386]){
       end.window(i,.873,.002,.151,.267)
       end.window(i,.257,.002,.142,.328)
    }
    const front=face(0,0,.544*side,side>0?0:PI)
    const {stone:slab,window:light}=front
    for(let h of [.688,.744,1.302])slab(h===.744?'sash':'oldWood',0,h,0,2.328,.053,.093)
    for(let i=0;i<5;i++){
       const x=(i-2)*.544
       slab('oldWood',x,.735,0,.058,1.171,.078)
       if(i===4)continue
       slab('sash',x+.273,1.072,0,.024,.456,.064)
       for(let j of [.14,.407])light(x+j,.858,.012,.157,.296,false,i%2)
       if(i===1&&side===1)light(x+.273,.049,.007,.304,.497,true)
       else light(x+.273,.244,.005,.202,.323)
       for(let a of [0,1]){
          const u=x+a*.545
          front.rod('oldWood',[u,.451,.028],[u+(a?-.128:.128),.675,.028],.021)
       }
    }
    if(side<0)ivy.push([front,2.18,1.277,18])
 }
 roof(0,1.358,0,2.556,1.465,.607,'patina',.018)
 for(let i=0;i<11;i++)for(let z of slopes)stone('oldWood',(i-5)*.232,1.301,z,.046,.082,.222)
 // Upper grain doors and a projecting hoist. A separate little roof
 // guards the pulley and the end of the lifting chain from the rain.
 const loft=face(.219,0,.694)
 loft.stone('oldWood',0,1.486,-.221,.723,.418,.397)
 loft.window(0,1.37,-.014,.322,.397,true)
 loft.roof(0,1.815,-.196,.812,.728,.223,'fireClay',.138)
 loft.stone('oldWood',.012,1.838,.184,.067,.069,.639)
 loft.rod('oldGold',[.007,1.832,.43],[.006,.884,.43],.0059)
 loft.rod('harbour',[-.042,1.801,.43],[.042,1.801,.43],.046,.046,15)
 loft.rod('bronze',[.006,.888,.43],[.006,.816,.44],.014)
 for(let i=0;i<5;i++){
    const x=-.78+i*.37
    loft.rod('oldWood',[x,.397,-.138],[x,.694,.441],.037)
    loft.stone('sash',x,.694,.139,.072,.079,.59)
 }
 for(let i=0;i<8;i++)loft.stone('oldWood',-.035,.748,-.103+i*.083,1.631,.033,.079)
 loft.rail(-.849,-.281,.755,.492,.142)
 loft.rail(.281,.743,.755,.492,.142)
 for(let i of [-.847,.744])loft.face(i,0,.202,PI*.5).rail(-.289,.291,.761,0)
 // A small forecourt and stair going up to the main door.
 for(let j=0;j<3;j++)stone('paver',-.271,.009+j*.019,.789-j*.081,.493,.031,.084)
 const b=frame.face(-.484,.823,.053)
 const barrel=(x,d,r,C,n=18)=>b.rod(C,[x-d*.5,0,0],[x+d*.5,0,0],r,r,n)
 const turn=()=>W.group('millWheel','南浔 · 水轮、木齿、转轴','oldWood')
 turn()
 barrel(-.931,3.373,.063,'oldWood')
 barrel(-2.167,.169,.205,'harbour',26)
 barrel(-2.037,.152,.152,'bronze',24)
 barrel(.378,.046,.103,'bronze')
 // Broad oak axle with iron straps, wooden tenons and sand-cast end caps.
 for(let x of [-1.857,-1.743,-1.231,-.862,-.761,.761]){
    barrel(x,.055,.072,'harbour',18)
    barrel(x-.016,.011,.076,'oldGold',18)
    for(let i=0;i<6;i++){
       const a=TAU*i/6
       b.rod('oldGold',[x+.009,.071*sin(a),.071*cos(a)],[x+.009,.079*sin(a),.079*cos(a)],.008,.006,6)
    }
 }
 for(let i=0;i<8;i++){
    const a=TAU*i/8
    b.rod('sash',[-1.925,.061*cos(a),.061*sin(a)],[-.671,.061*cos(a),.061*sin(a)],.006,.005,5)
 }
 W.group('spillMill','南浔 · 水磨、齿圈与木构晒台','oldWood')
 for(let x of [-.939,.59]){
    const {stone,rod}=b
    const c=x<0?-.54:.626
    const z=x>0?.121:0
    // The cheek goes down past the bottom of the sluice, including at low water.
    stone('oldPaving',c,-.536,z,.224,.635,.411)
    stone('moor',c,-.566,z,.243,.047,.431)
    stone('oldPaving',c,-.711,z,.277,.268,.469)
    stone('paver',c,-.227,z,.266,.061,.451)
    for(let j of [-1,1]){
       rod('oldWood',[c,-.21,z+j*.169],[c,.021,0],.041)
       rod('moor',[c,-.212,z+j*.139],[c,-.21,z+j*.201],.059)
    }
    barrel(c,.236,.106,'harbour')
    barrel(c-.076,.035,.131,'bronze')
 }
 turn()
 barrel(-.004,.686,.119,'harbour')
 const rim=(x,r,k,dd=0)=>[x,r*cos(k),r*sin(k)+dd]
 const n=18
 for(let i=0;i<n;i++){
    const a=TAU*i/n+.171,t=a+TAU/n
    for(let x of [-.279,.279]){
       const s=Math.sign(x)
       for(let [r,c] of [[.518,'oldWood'],[.628,'oldWood'],[.611,'bronze'],[.526,'bronze']]){
          let d=c==='bronze'?.032*s:0
          b.rod(c,rim(x+d,r,a),rim(x+d,r,t),c==='bronze'?.012:.028)
       }
       if(i%2===0){
          b.rod('sash',rim(x,.091,a+.412),rim(x,.546,a),.039,.044)
          b.rod('moor',rim(x,.097,a-.401),rim(x,.543,a),.018)
       }
       b.rod('oldGold',rim(x,.617,a),rim(x+s*.065,.617,a),.019)
    }
    const blade=r=>rim(0,r,a+.307*(.626-r))
    const q=blade(.581)
    const h=new T.Quaternion().setFromAxisAngle(v(1,0,0),a-.137)
    h.premultiply(new T.Quaternion().setFromAxisAngle(v(0,1,0),b.a))
    const tangent=v(0,1,0).applyQuaternion(h)
    const midpoint=b.p(...q)
    for(let sign of [-1,1]){
       W.tint((i+sign+1)%4?'oldWood':'sash')
       W.box(midpoint.clone().addScaledVector(tangent,.046*sign),.591,.089,.034,h)
       W.tint('moor')
       W.box(midpoint.clone().addScaledVector(tangent,.087*sign),.596,.011,.041,h)
       for(let x of [-.217,.217]){
          const pt=midpoint.clone().add(v(x,sign*.045,0).applyQuaternion(h))
          W.tint('harbour')
          W.beam(pt.clone().add(v(0,0,-.027).applyQuaternion(h)),pt.clone().add(v(0,0,.027).applyQuaternion(h)),.011,.012,7)
       }
       W.tint('bronze')
       W.box(midpoint.clone().add(v(.219*sign,0,0).applyQuaternion(h)),.024,.181,.038,h)
       b.rod('harbour',rim(.337*sign,.567,a),rim(.357*sign,.567,a),.024,.021,8)
    }
    b.rod('harbour',rim(-.342,.567,a),rim(.342,.567,a),.014)
 }
 for(let i=0;i<25;i++){
    let a=TAU*i/25
    b.rod('oldGold',rim(-2.083,.157,a),rim(-2.083,.193,a),.018,.016,5)
 }
}
// Three bays of the old chart room form a short arcade facing the harbour.
// Its top floor is set behind the parapet, with an octagonal belvedere.
function chartRoom(W,ivy){
 W.group('harbourWatch','北港 · 藏图廊、外阶与望台','chalk')
 const site=local(W,polar(44.526,183.171*D,16.216),183.171*D)
 const {p,stone,rod,column,arch,face,rail,trim,roof,window}=site
 stone('oldPaving',0,.051,-.024,2.634,.125,1.189)
 stone('lane',0,.33,-.193,2.618,.566,.891)
 stone('paver',0,.593,-.016,2.669,.106,1.23)
 stone('lane',0,.656,-.025,2.745,.05,1.303)
 // Front colonnade with visible returns. Profiled jambs meet the capitals.
 for(let i=0;i<6;i++){
    const x=(i-2.5)*.501
    column(x,.084,.531,.351,.039)
    if(i===5)break
    const c=x+.2505
    arch(c,.094,.576,.203,.244,.046,.124,11,true)
    window(c,i===3?.092:.208,.257,i===3?.221:.158,i===3?.366:.261,i===3)
    const rear=face(0,0,-.632,PI)
    rear.window(c,.185,0,.193,.306)
    const u=face(0,0,.568)
    u.stone('bronze',c,.477,.039,.033,.077,.023)
 }
 for(let sign of [-1,1]){
    const f=face(sign*1.307,0,-.167,sign*PI*.5)
    for(let z of [-.233,.177])f.window(z,.207,0,.173,.283)
    f.rod('sash',[0,.618,.06],[0,.419,-.052],.025)
 }
 rail(-1.297,1.314,.674,.584,.16,'moor')
 const hall=face(-.206,.678,-.151)
 hall.stone('chalk',0,.423,0,2.227,.857,.886)
 for(let j=0;j<2;j++){
    const wing=hall.face(0,0,0,j*PI)
    for(let i=-2;i<=2;i++){
       let x=i*.425
       wing.window(x,.162,.443,.248,.486,false,j||i===-1)
       wing.stone('paver',x,.693,.451,.319,.037,.067)
    }
    for(let i of [-1,1])wing.stone('lane',i*1.069,.394,.439,.111,.816,.088)
    wing.stone('lane',0,.811,.447,2.387,.089,.133)
    wing.stone('paver',0,.874,.436,2.446,.047,.181)
    wing.face(-1.113,0,0,-PI/2).window(0,.148,0,.29,.497)
    if(j===1)ivy.push([wing.face(0,-.082,.449),2.147,.875,4])
 }
 hall.roof(0,.943,0,2.526,1.202,.457,'moor',.377)
 const a=face(-.728,1.669,-.13)
 a.trim('chalk',0,0,0,[[.449,.01],[.471,.219],[.401,.409],[.427,.426],[.426,.452],[.386,.469],[.386,.99],[.45,1.036],[.452,1.11],[0,1.116]],8)
 for(let i=0;i<8;i++){
    const s=a.face(0,0,0,(i+.5)*PI/4)
    s.window(0,.56,.36,.156,.342,false,true)
    s.stone('paver',.148,.732,.351,.046,.57,.047)
 }
 a.trim('patina',0,1.111,0,[[.492,0],[.518,.046],[.352,.138],[.279,.268],[.169,.387],[.073,.492],[0,.534]],8)
 for(let i=0;i<8;i++){
    let q=i*PI/4
    const f=a.face(0,0,0,q)
    f.rod('bronze',[0,1.149,.521],[0,1.246,.357],.014)
    f.rod('bronze',[0,1.246,.357],[0,1.598,.082],.014)
 }
 a.trim('bronze',0,1.571,0,[[.092,0],[.061,.123],[.077,.152],[.027,.181],[0,.326]],11)
 // Terrace with a set-back stair tower. Curved tiles follow the wall.
 const t=face(1.123,0,-.191)
 t.trim('oldPaving',0,.65,0,[[.351,0],[.39,.071],[.383,.103],[.344,.157],[.341,.949],[.398,.983],[.386,1.02],[0,1.037]],20)
 for(let k=-1;k<4;k++){
    const f=t.face(0,0,0,k*.732)
    f.window(0,k===0?.705:1.007,.339,.138,k===0?.441:.371,k===0)
 }
 t.trim('fireClay',0,1.652,0,[[0,0],[.431,0],[.433,.038],[.331,.117],[.264,.203],[.122,.281],[0,.333]],17)
 // Copper caps and two lifted hatches are landmarks visible from above.
 t.trim('bronze',0,1.941,0,[[.064,0],[.077,.063],[.036,.087],[0,.171]],11)
 for(let i of [-.088,.416]){
    const f=face(i,1.626,.224)
    f.stone('oldWood',0,.127,-.091,.33,.253,.251)
    f.window(0,.028,.036,.16,.208)
    f.roof(0,.263,-.097,.373,.438,.136,'fireClay',.169)
 }
 ivy.push([face(0,0,.568),2.56,.617,15])
}
// The two arches open into a tiny school court in front of the upper gate.
// The circular reading room touches the long wing tangentially.
function gateCourt(W,ivy){
 W.group('eastCourt','上城 · 钟廊与台门前庭','lane')
 const F=local(W,polar(37.139,112.938*D,23.697),112.16*D)
 const {stone,arch,window,face,trim,rod,column,roof,rail}=F
 const t=face(-.753,0,-.032)
 t.trim('oldPaving',0,0,0,[[0,-.024],[.799,-.024],[.797,.121],[.748,.194],[0,.195]],32)
 t.trim('chalk',0,.152,0,[[0,.012],[.743,.015],[.736,.169],[.691,.236],[.686,1.669],[.632,1.743],[.651,1.814],[.623,2.184],[0,2.254]],34)
 for(let [y,r] of [[.226,.755],[.848,.724],[1.74,.732],[2.319,.671]]){
    t.trim('lane',0,y,0,[[r-.155,0],[r,0],[r+.039,.029],[r+.034,.078],[r-.031,.096]],31)
 }
 for(let i=0;i<13;i++){
    const a=i*TAU/13
    if(i>1&&i<6)continue
    const f=t.face(0,0,0,a)
    if(i===0)f.window(0,.176,.725,.216,.429,true)
    else f.window(0,.422,.691,.113,.262)
    f.window(0,1.106,.688,.184,.442,false,i%2)
    f.rod('paver',[.164,.913,.687],[.164,1.711,.68],.041,.034)
    f.window(0,1.966,.637,.083,.194)
 }
 ivy.push([t.face(0,0,0,-.483).face(0,0,.69),.235,1.837,2])
 t.trim('umber',0,2.399,0,[[0,0],[.836,0],[.801,.098],[.72,.167],[.621,.239],[.551,.309],[.421,.392],[.319,.421],[.227,.442],[0,.485]],34)
 for(let i=0;i<11;i++){
    const s=t.face(0,0,0,i*TAU/11)
    s.rod('bronze',[0,2.459,.824],[0,2.722,.557],.013)
    s.rod('bronze',[0,2.722,.557],[0,2.877,.127],.013)
 }
 t.trim('bronze',0,2.807,0,[[.169,0],[.151,.092],[.048,.19],[0,.223]],11)
 for(let j=0;j<6;j++)t.stone('paver',0,j*.031,.899-.043*j,.632-j*.033,.039,.057)
 const wing=face(.588,0,-.279)
 wing.stone('oldPaving',0,.067,0,1.571,.179,.872)
 wing.stone('chalk',0,.69,-.03,1.529,1.186,.787)
 wing.stone('lane',0,.675,.008,1.669,.091,.853)
 for(let s of [-1,1]){
    const f=wing.face(0,0,s===1?.369:-.422,s<0?PI:0)
    f.window(.307,.106,0,.189,.377,true)
    f.window(-.312,.222,0,.151,.337)
    for(let x of [-.499,-.01,.491])f.window(x,.848,0,.227,.323)
    f.stone('lane',0,1.256,0,1.711,.072,.081)
    f.stone('paver',0,1.302,0,1.74,.043,.159)
 }
 for(let x of [-.69,0,.69])wing.column(x,.019,.743,.35,.052)
 for(let x of [-.345,.345])wing.arch(x,.02,.817,.293,.269,.059,.151,15,true)
 wing.stone('lane',0,.697,.592,1.608,.096,.509)
 wing.rail(-.718,.738,.741,.787,.146)
 wing.face(.763,0,-.076,PI/2).window(0,.799,0,.225,.364)
 wing.face(.763,0,-.076,PI/2).window(0,.213,0,.181,.321)
 wing.roof(0,1.362,-.027,1.894,1.073,.311,'fireClay',.41)
 ivy.push([wing.face(0,0,.815),1.472,.727,4])
}
export function clockYards(W){
 const ivy=[]
 ivy.urns=[]
 easternCourt(W,ivy)
 northWatch(W,ivy)
 cornMill(W,ivy)
 chartRoom(W,ivy)
 gateCourt(W,ivy)
 return ivy
}

export function boxgardens(S,urns){
 const Q=rng(9881),owner='evergreen'
 for(let [{p,a},r] of urns){
    const strong=r>.197
    const choice=strong?[0xfffbea,0xffb5c1,0xff8e92]:[0xffd56a,0xff8616,0xffe79a]
    for(let j=0;j<47;j++){
       const yaw=j*2.397,b=a+yaw,d=Q(.082,.881)
       const origin=p(r*d*sin(yaw),.121,r*d*.624*cos(yaw))
       const length=r*Q(.238,.861)*(1.272-.713*d)
       const bow=Q(-.3,.4)
       const reach=origin.clone().add(polar(r*.441,b,length))
       const high=origin.clone().lerp(reach,.658)
       high.y+=r*Q(.001,.111)
       const bend=d>.627&&Q()<.436
       if(bend){
          reach.y=.139+origin.y-.123-r*d*.417
          reach.add(polar(.272*r,b,0))
       }
       S.tendril(owner,[origin,high,reach],r*.0116)
       const w=Q(.291,.768)*r
       const face=polar(.74,b,bend?-.21:.67).normalize()
       const side=polar(1,b+PI/2,bow)
       const vertical=face.clone().cross(side).normalize()
       const light=Q(.911,1.341)
       S.patch(owner,'spray',Q(0,16)|0,high,side.multiplyScalar(w),vertical.multiplyScalar(w*.717),face,
          w*.291,strong?0xdaeda2:0xffebaf,light,2,2,j%2===1)
       for(let side of [-1,1])S.frond(owner,high.clone().lerp(reach,side<0?.13:.561),face,w*Q(.357,.721),b+.863*side,light,side<0?0x538047:0x87b657)
       if(bend){
          const tip=reach.clone().add(polar(.106*r,b,-.204*r))
          S.tendril(owner,[reach,tip],r*.0087)
          S.ivy(owner,tip,b,1.128,.069*r,.213*r,0x6ba840,1.1)
       }else if(Q()<.648){
          S.bloom(reach,b,.072*r*Q(.643,1.487),choice[j%3],owner)
          if(d<.41){
             const branch=high.clone().add(polar(.193*r,b-1.671,.378*r))
             S.tendril(owner,[high,branch],r*.0071)
             S.bloom(branch,b-.511,.067*r,choice[(j+1)%3],owner)
          }
       }
    }
 }
}
