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
    // One carved circular boss on the deepest face, visible only in
    // oblique views. It hangs from the arch, clear of the reserved volume.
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
