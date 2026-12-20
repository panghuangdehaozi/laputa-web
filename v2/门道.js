import {v,polar,PI,TAU,sin,cos,rng} from './造型.js'

// Round-topped voussoirs. Use individual faces on the stone so the joints
// remain crisp. Local +Z is always the exposed face of the opening.
function arch(W,point,spring,width,rise,thickness,z,depth,count,stone,relief=0){
 const steps=[]
 for(let i=0;i<6;i++){
    const j=4*i
    steps.push(j,j+1,j+2,j,j+2,j+3)
 }
 const q=(t,w,k)=>point((width+w)*cos(t),spring+(rise+w)*sin(t),k)
 for(let j=0;j<count;j++){
    const t0=(j+.023)*PI/count,t1=(j+.977)*PI/count
    const key=j*2===count-1,lip=key?relief:0
    let verts=[]
    const ring=d=>[q(t0,-lip*.47,d),q(t0,thickness+lip,d),q(t1,thickness+lip,d),q(t1,-lip*.47,d)]
    const F=ring(z+depth*.5+lip*.61),B=ring(z-depth*.5)
    for(const list of [F,B.slice().reverse(),...F.map((p,i)=>[p,B[i],B[(i+1)%4],F[(i+1)%4]])]){
       for(let p of list)verts.push(p.x,p.y,p.z)
    }
    W.tint(typeof stone==='string'?stone:stone(j,key))
    W.put(W.raw(verts,steps))
 }
}

// Only the exposed wall thickness and the step. The rear of each entrance
// is kept open, including the keyed depth for a future floor.
export function whiteDoor(W,center,a,r,H,slot){
 const {tint,box,cyl,beam}=W
 const p=(x,y,z)=>polar(r+z,a,32+y,center.x,center.z).add(polar(x,a+PI*.5,0))
 const b=(ink,x,y,z,w,h,l)=>{tint(ink);box(p(x,y,z),w,h,l,a)}
 const rise=H-.456
 arch(W,p,rise,.255,.337,.086,-.296,.127,15,(j,key)=>key?'inlay':j%4?'chalk':'ivory',.019)
 arch(W,p,rise,.252,.333,.035,-.369,.029,15,'stone')
 for(const sign of [-1,1]){
    for(let j=0;j<6;j++){
       const step=(rise-.057)/6
       b(j%3?'ivory':'chalk',.294*sign,.057+step*(j+.5),-.3,.081,step-.004,.128)
    }
    b('chalk',.3*sign,.111,-.281,.118,.106,.216)
    b('stone',.274*sign,rise-.035,-.209,.067,.061,.172)
    b('oldGold',.257*sign,rise-.048,-.271,.03,.015,.228)
    b('paver',.265*sign,.422,-.142,.018,.694,.023)
    b('chalk',.273*sign,.183,-.159,.04,.248,.049)
    for(let y of [.164,.401])for(let i=0;i<2;i++){
       tint('oldGold')
       const origin=polar(r+.032,a+sign*.355/r,32+y+i*.021,center.x,center.z)
       cyl(origin,.057,.059,.012,20)
       if(i===0){
          tint('oldPaving')
          cyl(origin.clone().add(v(0,.011,0)),.056,.056,.012,16)
       }
    }
    for(let j=0;j<4;j++){
       const z=.317-j*.164
       b('oldGold',.269*sign,.0604,z,.026,.003,.16)
       b('harbour',.236*sign,.0603,z,.011,.003,.16)
       tint('oldGold');cyl(p(.236*sign,.062,z),.011,.013,.004,8)
    }
    b('chalk',.417*sign,.116,.223,.088,.113,.339)
    b('ivory',.422*sign,.179,.216,.107,.031,.371)
 }
 // The step has a worn outer part and a return band that fades into shade.
 const cap=H-.004
 const disk=(C,rad,lo,hi)=>{tint(C);beam(p(0,cap,lo),p(0,cap,hi),rad,rad,20)}
 disk('harbour',.058,.087,.118)
 disk('oldGold',.053,.117,.123)
 disk('recess',.043,.122,.126)
 disk('oldGold',.014,.125,.131)
 tint('oldGold')
 for(let k=0;k<6;k++){
    const u=k*PI/3
    beam(p(.013*cos(u),cap+.013*sin(u),.127),p(.036*cos(u),cap+.036*sin(u),.128),.006,.002,6)
 }
 b('stone',0,.005,.133,.932,.094,1.056)
 b('recess',0,.015,-.604,.817,.071,.554)
 for(let k=0;k<7;k++){
    const z=.578-k*.16
    let cuts=(k&1)?[-.392,-.164,.144,.392]:[-.392,-.263,-.048,.216,.392]
    for(let j=1;j<cuts.length;j++){
       const u=cuts[j-1],v=cuts[j]
       b(k===6?'recess':k>3?'oldPaving':k%2?'paver':'chalk',(u+v)*.5,.053,z,v-u-.002,.014,.157)
    }
 }
 b('oldGold',0,.057,.492,.789,.011,.022)
 b('oldGold',0,.057,.071,.783,.011,.01)
 b('ivory',0,.024,.692,.927,.071,.084)
 b('paver',0,.008,.787,.972,.053,.112)
 const mark=p(0,.0624,.319)
 for(let [id,y,s] of [['harbour',-.0021,.113],['oldGold',-.001,.104],['recess',0,.081]]){
    tint(id);cyl(mark.clone().add(v(0,y,0)),s,s,.0015,32)
 }
 tint('oldGold')
 for(let j=0;j<5+slot%3;j++){
    const u=j*TAU/(5+slot%3)
    box(mark.clone().add(polar(.047,u,.00123)),.016,.0008,.047,u)
 }
 tint('ivory')
}

// The recessed stone reveal has a bevel at both ends. Draw the ribs
// and fittings entirely within the wall return. Leave the dock axes free.
function deepReveal(W,k,p,at){
 const {tint,lathe,beam,box,cyl,oval,sweep}=W
 const rail=(ink,s,e,w,t=w,n=7)=>{tint(ink);beam(p(...s),p(...e),w,t,n)}
 const boss=(ink,x,y,z,r,d,n=16)=>rail(ink,[x,y,z],[x,y,z+d],r,r,n)
 const curve=(ink,points,w,n=6,steps=14)=>{
    tint(ink);sweep(points.map(q=>p(...q)),[w,w],n,steps)
 }
 const ring=(ink,x,y,z,r,w,from=0,to=TAU)=>{
    curve(ink,Array.from({length:17},(_,i)=>{
       const f=from+(to-from)*i/16
       return [x+r*cos(f),y+r*sin(f),z]
    }),w,7,to-from>PI*1.5?32:18)
 }
 const center=k===0,outer=Math.abs(k)>1
 const height=outer?5.188:5.865
 const rise=center?1.82:outer?1.57:1.63
 const width=center?1.424:outer?1.17:1.286
 arch(W,p,height,width,rise,outer?1.432:.812,-1.687,.392,21,(i,key)=>key?'oldGold':(i+k)%4?'flint':'slab',.038)
 arch(W,p,height,width+.082,rise+.082,.172,-1.382,.318,23,'vault')
 arch(W,p,height,width-.045,rise-.045,.123,-1.559,.275,19,'harbour')
 arch(W,p,height,width-.052,rise-.057,.039,-1.444,.042,17,'oldGold')
 for(let side of [-1,1]){
    const rows=outer?9:11
    const step=(height-1.25)/rows
    for(let i=0;i<rows;i++){
       const y=1.25+step*(i+.5)
       at((i*side+k)%5?'flint':'vault',side*(width+.46),y,-1.626,.92,step-.008,.461)
       at('vault',side*(width+.28),y,-1.28,.406,step-.009,.31)
    }
    const x=width*side
    tint('harbour')
    lathe(p(x,1.251,-1.419),[[.167,0],[.172,.121],[.131,.168],[.119,.321],[.082,.351],
       [.077,height-1.56],[.141,height-1.489],[.149,height-1.3],[.21,height-1.276],[.21,height-1.236]],12)
    for(let y of [1.392,1.586,height-.239,height-.111]){
       tint('oldGold');cyl(p(x,y,-1.419),.158,.161,.034,12)
    }
    const light=(y,s)=>{
       at('harbour',x,y,-1.339,s*.267,.19*s,.21*s)
       rail('oldGold',[x,y,-1.346],[x-.172*side*s,y,-1.032],.039*s)
       const foot=p(x-.172*side*s,y,-1.032)
       tint('oldGold');lathe(foot,[[0,-.133],[.071,-.091],[.094,-.072],[.089,-.042],[0,-.042]],10)
       tint('honeyGlass');lathe(foot,[[.061,-.046],[.084,.054],[.049,.141],[0,.161]],10)
       tint('harbour');lathe(foot,[[.085,.078],[.076,.112],[.085,.126],[.047,.173],[0,.217]],10)
       for(let i=0;i<5;i++){
          const f=i*TAU/5
          beam(foot.clone().add(polar(.075,f,-.064)),foot.clone().add(polar(.083,f,.096)),.006,.008,4)
       }
    }
    light(1.61,.94)
    if(!outer)light(k<0?4.92:k>0?4.12:5.111,1.323)
    for(let z of [-1.387,-.926,-.41,.611]){
       at('harbour',side*(width-.273),1.256,z,.251,.018,.063)
       at('oldGold',side*(width-.273),1.266,z,.237,.004,.017)
    }
 }
 if(outer){
    const s=k>0?1:-1,h=height+rise-.031
    rail('harbour',[s*.851,h-.51,-1.38],[s*.54,h-.953,-1.38],.038)
    rail('oldGold',[s*.537,h-.964,-1.38],[s*.537,h-.17,-1.38],.022)
    boss('harbour',s*.537,h-.927,-1.46,.173,.159)
    boss('oldGold',s*.537,h-.927,-1.296,.149,.031)
    boss('cargoGlass',s*.537,h-.927,-1.265,.123,.047)
    boss('honeyGlass',s*.537,h-.927,-1.219,.074,.017)
    return
 }
 if(center){
    // Winged navigator above the broad central arch. The suspension and
    // the inner two arcs are separated so a changing view reveals the rim.
    const y=7.112
    at('harbour',0,7.811,-.599,.148,.42,.391)
    rail('oldGold',[0,7.884,-.458],[0,y+.273,-.458],.053)
    ring('harbour',0,y,-.49,.413,.038)
    ring('oldGold',0,y,-.43,.397,.014)
    ring('oldGold',0,y,-.47,.28,.026,-.767,PI+.767)
    for(let side of [-1,1]){
       for(let i=0;i<3;i++){
          const wing=[[.244,-.251],[.434,-.157],[.634,.012],[.79,.193],[1.132,.267]]
          const pt=wing.map(([x,h],j)=>[side*(x+.048*i),y+h-.112*i,-.431-.058*i-.029*j])
          curve(i===0?'oldGold':'harbour',pt,i===0?.036:.045)
          if(i===1)curve('oldGold',pt.map(([x,h,z])=>[x,h,z+.037]),.011,5)
       }
       rail('harbour',[.374*side,y+.128,-.479],[1.234*side,7.461,-.927],.062,.043)
       rail('oldGold',[.316*side,y-.259,-.515],[1.422*side,7.106,-.521],.022,.034)
       rail('oldGold',[.394*side,y-.134,-.495],[.394*side,y-.518,-.566],.021,.037)
       rail('harbour',[.764*side,y+.114,-.612],[.868*side,y-.214,-.692],.033)
       tint('oldGold');oval(p(.413*side,y-.417,-.513),.053,.056,.047)
       rail('oldGold',[0,y,-.469],[.393*side,y-.249,-.479],.016,.037)
    }
    for(let i=0;i<12;i++){
       const a=i*TAU/12,r=i%3?.326:.18
       rail('oldGold',[.402*sin(a),y+.402*cos(a),-.456],[r*sin(a),y+r*cos(a),-.456],.024,i%3?.013:.036,6)
    }
    boss('harbour',0,y,-.531,.201,.113)
    boss('oldGold',0,y,-.425,.172,.042)
    boss('cargoGlass',0,y,-.384,.147,.025)
    tint('honeyGlass');oval(p(0,y,-.354),.111,.138,.062,PI,2)
    rail('oldGold',[0,y-.369,-.46],[0,y-.738,-.46],.063,.004)
    for(let i=0;i<2;i++)ring('oldGold',0,y-.407-.083*i,-.456,.087-.017*i,.011)
    return
 }
 if(k>0){
    // Paired guide sheaves for the landing tackle. The free chain rests
    // in a shallow curve where the unloaded hook would be tied back.
    const f=.633
    for(let y of [6.122,6.373])at('harbour',0,y,-.782,3.286,.076,.172)
    for(let i=0;i<11;i++){
       const a=(i-5)*.257
       rail('oldGold',[a-.117,6.144,-.724],[a+.117,6.361,-.724],.029)
    }
    for(let [x,y,r] of [[f,6.05,.359],[-.841,6.333,.23]]){
       boss('ropeIron',x,y,-.997,r,.237,24)
       ring('oldGold',x,y,-.714,r*.89,.039)
       for(let j=0;j<8;j++){
          const t=TAU*j/8
          rail('harbour',[x,y,-.666],[x+r*sin(t),y+r*cos(t),-.691],.027,.012,6)
       }
       boss('oldGold',x,y,-.728,.092,.104,10)
       boss('harbour',x,y,-.628,.032,.027,6)
       const seat=x>0?7.82:7.685
       rail('harbour',[x,y,-.822],[x,seat+.161,-.822],.053)
       tint('oldGold');lathe(p(x,seat,-.822),[[.055,-.231],[.078,-.182],[.081,-.121],[.151,-.048],[.151,.081]],9)
    }
    boss('harbour',-1.521,4.71,-1.386,.176,.701)
    boss('oldGold',-1.521,4.71,-.709,.078,.059,9)
    at('harbour',-1.654,4.71,-.713,.38,.312,.116)
    curve('hawser',[[-1.521,4.693,-.754],[-1.413,4.71,-.757],[-1.083,6.25,-.753],[-.952,6.542,-.753],[-.558,6.54,-.753],[.689,6.398,-.737]],.027)
    rail('ropeIron',[f+.28,6.121,-.828],[f+.28,4.181,-.828],.025)
    for(let i=0;i<30;i++){
       const y=6.104-i*.0631
       if(i%2===1)ring('oldGold',f+.28,y,-.821,.04,.008)
       else rail('ropeIron',[f+.28,y-.052,-.808],[f+.28,y+.052,-.808],.013)
    }
    const x=f+.28
    tint('harbour');lathe(p(x,4.115,-.824),[[.031,-.129],[.124,-.077],[.164,.019],[.126,.117],[.051,.174]],8)
    tint('oldGold');cyl(p(x,4.146,-.824),.174,.171,.041,8)
    curve('oldGold',[[x,4.046,-.82],[x+.028,3.952,-.82],[x-.099,3.846,-.82],[x-.06,3.728,-.82],[x+.075,3.735,-.82],[x+.119,3.832,-.82]],.027)
 }else{
    // Twin patinated ducts swept around the relief valve, with staggered
    // bolted sleeves and a small pair of inspection leads.
    for(let i=0;i<2;i++){
       const x=-1.337+i*.204,h=6.17-i*.276,z=-.891-i*.149
       const route=[[x,1.273,z],[x,3.47,z],[x,h-.264,z],[x+.136,h+.014,z],
          [x+.46,h+.047,z],[-.322,h+.025,z],[.157,h+.092,z],[.417,h+.341,z],[.433,h+.712,z],[.433,8.077,z]]
       curve(i?'oldGold':'pipe',route,i?.054:.097,10,27)
       tint('harbour');lathe(p(.433,7.85,z),[[.107,-.21],[.13,-.146],[.126,-.052],[.167,-.027],[.167,.132]],10)
       tint('oldGold');cyl(p(.433,7.756,z),.141,.145,.032,10)
       for(let y of [1.477,2.33,3.1,4.41,h-.31]){
          tint('harbour');cyl(p(x,y,z),.129-i*.046,.124-i*.046,.104,11)
          tint('oldGold');cyl(p(x,y+.052,z),.131-i*.046,.122-i*.046,.019,11)
       }
    }
    curve('ropeIron',[[-1.757,6.271,-.793],[-.91,5.763,-.747],[.371,5.66,-.763],[1.12,6.306,-.928],[1.214,7.467,-.964]],.019)
    boss('oldGold',-1.559,6.172,-.918,.087,.184)
    at('harbour',1.201,7.297,-.97,.162,.25,.165)
    for(let y of [2.337,4.372,5.759]){
       at('harbour',-1.441,y,-.816,.617,.063,.071)
       for(let x of [-1.593,-1.125])boss('oldGold',x,y,-1.354,.043,.602,7)
    }
    for(let i=0;i<2;i++){
       const y=4.451+i*1.592,r=.248-i*.082
       const x=-1.322+i*1.244
       boss('harbour',x,y,-1.247,r*.701,.547)
       boss('oldGold',x,y,-.731,r*.52,.117)
       ring('valve',x,y,-.53,r,.022)
       for(let j=0;j<6;j++)rail('valve',[x,y,-.574],[x+r*cos(j*PI/3),y+r*sin(j*PI/3),-.53],.019)
       boss('oldGold',x,y,-.686,.048,.204,9)
    }
 }
}

export function landingGates(W){
 const {group,tint,box,beam,lathe,oval,cyl}=W
 const R=rng(38167)
 group('dockReturns','船坞 · 拱腹券石与门槛','flint')
 for(let k=-3;k<=3;k++){
    const a=PI+k*TAU/30
    const p=(x,y,z)=>polar(30.72+z,a+x/30.72,y)
    const at=(id,x,y,z,w,h,d)=>{tint(id);box(p(x,y,z),w,h,d,a+x/30.72)}
    // Three depths of arch stone build up the exposed, returned edge.
    arch(W,p,5.865,1.629,2.119,.247,-.846,.589,27,(i,key)=>key?'moorRail':i%5?'vault':'flint',.042)
    arch(W,p,5.865,1.592,2.092,.099,-.554,.112,29,'vault')
    arch(W,p,5.865,1.644,2.128,.156,.44,.25,27,'stone',.074)
    arch(W,p,5.865,1.674,2.152,.201,-.07,.817,23,(i,key)=>key?'moorRail':(i%4===1?'flint':'slab'))
    for(let z of [-.488,.324]){
       const trace=t=>p(1.667*cos(t),5.865+2.139*sin(t),z)
       for(let i=0;i<32;i++){
          tint(z>0?'moorRail':'harbour')
          beam(trace(PI*i/32),trace(PI*(i+1)/32),.034,.034,7)
       }
    }
    for(let side of [-1,1]){
       for(let [z,depth,wh,dr,mat] of [[-.862,.591,1.982,.684,'vault'],[-.565,.131,1.737,.253,'vault'],[-.094,.815,1.78,.185,'flint'],[.435,.211,1.773,.243,'slab']]){
          for(let i=0;i<9;i++){
             let rel=R(-.005,.007)
             at(mat,side*(wh+rel),1.25+(i+.5)*.513,z,dr,.502,depth)
          }
          at(mat,side*wh,1.492,z,dr+.109,.442,depth+.067)
          at(mat,side*wh,5.77,z,dr+.163,.161,depth+.082)
       }
       for(let z of [-.516,.313]){
          const shaft=p(1.717*side,1.226,z)
          tint('vault')
          lathe(shaft,[[.178,0],[.17,.411],[.146,.493],[.113,.53],[.079,4.333],[.11,4.37],[.134,4.431],[.138,4.527]],12)
          for(let y of [1.77,5.573]){
             tint(z<0?'harbour':'moorRail')
             cyl(p(1.717*side,y,z),.123,.116,.054,12)
          }
       }
       for(let m=0;m<7;m++)at(m%2?'vault':'oldPaving',side*1.341,1.23,.738-m*.264,.437,.065,.254)
       for(let z of [.689,-.42,-.953])at('moorRail',side*1.333,1.263,z,.451,.009,.038)
    }
    deepReveal(W,k,p,at)
    // Slim fixing studs mark the first rib of the stone return.
    for(let i=0;i<17;i++){
       const t=(i+.5)*PI/17
       const at=(d,z)=>p((1.63+d)*cos(t),5.865+(2.118+d)*sin(t),z)
       tint('harbour');beam(at(.039,-.927),at(-.047,-.927),.059,.04,9)
       if(i===8||i===4||i===12){
          tint('honeyGlass');oval(at(-.061,-.927),.035,.037,.035,0,1)
       }
    }
 }
}
