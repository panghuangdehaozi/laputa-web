import {v,polar,rng,D,PI,TAU,cos,sin} from './造型.js'

// The west sill is not aligned to the hoist: the travelling platform is
// to the right in the next radial frame. Dress the fixed landing only.
export function outerLanding(W){
 const {group,tint,raw,put,beam,cyl,box,lathe,oval,sweep}=W
 group('westApron','西门 · 风舷埠与绞缆柱','dockSlate')
 const a=-81*D,H=1.262,C=polar(48.3,a,H),R=rng(5463784)
 const p=(x,y,z)=>C.clone().add(v(x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)))
 const slab=(key,x,y,z,w,h,d,rot=0)=>{tint(key);box(p(x,y,z),w,h,d,a+rot)}
 const rod=(ink,A,B,w,r=w,n=7)=>{tint(ink);beam(p(...A),p(...B),w,r,n)}
 const base=(ink,x,y,z,r,h,n=16)=>{tint(ink);cyl(p(x,y,z),r,r,h,n)}
 const sphere=(key,x,y,z,r,ry=r,rz=r)=>{tint(key);oval(p(x,y,z),r,ry,rz,a,1)}
 function flag(A,B,F,G,ink,top){
    const w=R(.0032,.0064),b=R(.0013,.0021)
    const quad=(d,h)=>[p(A+d,h,F+d),p(A+d,h,G-d),p(B-d,h,G-d),p(B-d,h,F+d)]
    const foot=quad(b,-.022),rim=quad(b,top-.0033),cap=quad(w,top)
    const V=[],I=[]
    function face(Q){
       const i=V.length/3
       for(const q of Q)V.push(...q.toArray())
       I.push(i,i+1,i+2,i,i+2,i+3)
    }
    face(cap);face([...foot].reverse())
    for(let i=0;i<4;i++){
       const j=(i+1)%4
       for(const [bot,up] of [[foot,rim],[rim,cap]])face([bot[i],bot[j],up[j],up[i]])
    }
    tint(ink);put(raw(V,I))
 }
 // An unbroken bed under the dressed surface. The inset is flush at the
 // centreline used by the entry markers and stays clear above the sill.
 slab('slab',0,-.113,.006,8.212,.206,2.688)
 for(const s of [-1,1]){
    slab('vault',3.59*s,-.124,.01,1.479,.223,2.704)
    slab('saltGrey',3.656*s,-.043,-.373,1.529,.066,1.984)
    slab('harbour',3.611*s,-.114,1.387,1.186,.062,.097)
 }
 for(let j=0;j<14;j++){
    const f=-1.32+j*.188,g=f+.188
    const copper=j===0||j===13||j===8
    let l=-4.091
    // Changing course length and slightly worn long edges break up the
    // glancing reflection. Do not cover the survey seam at z=0.
    for(let i=0;l<4.075;i++){
       let r=l+(i===0&&j%2?.169:R(.271,.49))
       if(r>3.912)r=4.094
       const m=copper?'dockSlate':R()<.043?'goldFlag':R()<.227?'oldPaving':R()<.37?'limeFlag':'silverFlag'
       const start=j===7?.017:f,end=j===6?-.017:g
       flag(l,r,start,end,m,R(.0021,.00345))
       l=r
    }
 }
 for(const z of [-1.21,-.012,.012,.255,1.217]){
    const len=7.971
    slab('harbour',0,.0011,z,len,.004,.016)
    if(Math.abs(z)>.08){
       slab('oldGold',0,.0042,z,len,.003,.006)
       for(let j=-7;j<=7;j++)base('oldGold',j*.518,.00414,z,.013,.003,7)
    }
 }
 // Stone corbels with dark recesses and copper fasteners seen from below.
 for(let i=-13;i<=13;i++){
    const x=i*.31
    slab(i%4?'brine':'flint',x,-.089,1.311,.306,.179,.132)
    if(i%3===2||i%3===-2)continue
    slab('harbour',x,-.152,1.332,.101,.236,.114)
    rod('moorRail',[x,-.247,1.419],[x,-.581,1.107],.056,.082,8)
    slab('vault',x,-.561,1.012,.201,.158,.413)
    for(let h of [-.223,-.062])rod('oldGold',[x,h,1.36],[x,h,1.413],.022,.021,8)
 }
 for(const x of [-1.93,1.928]){
    for(const s of [-1,1])slab(s>0?'oldGold':'harbour',x+s*.009,.0036,0,.012,.0034,2.453)
    for(let j=-3;j<=3;j++)slab('oldGold',x,.00436,j*.311+.063,.043,.00263,.035,PI*.25)
 }
 // Compass rose, embedded in the flat stone. Two alternating cuts on
 // each ray read from above as well as with the eye near the ground.
 const z=-.631
 for(let [ink,y,r] of [['harbour',.00344,.476],['moorRail',.00388,.456],['dockSlate',.00427,.389],['oldGold',.00474,.345],['harbour',.00511,.339]]){
    base(ink,0,y,z,r,.00163,64)
 }
 for(let i=0;i<24;i++){
    const t=i*TAU/24
    const m=i%3===0
    slab(m?'ivory':'harbour',.42*sin(t),.005112,z+.42*cos(t),m?.035:.014,.0016,m?.036:.031,t+(m?.7854:0))
    if(!m)continue
    const r=i%6?.197:.326
    for(const d of [-1,1]){
       const point=(x,h)=>p(h*sin(t)+x*cos(t),.00632,z+h*cos(t)-x*sin(t))
       const v=[point(0,0),point(.052*d,.0765),point(0,r)]
       tint(d>0?'ceramic':'oldGold')
       put(raw(v.flatMap(q=>q.toArray()),d>0?[0,2,1]:[0,1,2]))
    }
 }
 base('oldGold',0,.00554,z,.071,.0028,16)
 // Dressed iron edge, interrupted on the axis and at the hoist. The
 // open sightline straight through the arch is the approach for large loads.
 function post(x,z,light=false){
    const q=p(x,.002,z)
    tint('harbour')
    lathe(q,[[.067,0],[.067,.029],[.044,.047],[.038,.063],[.026,.079],[.022,.194],[.042,.203],[.037,.223],[0,.232]],10)
    for(let h of [.043,.151,.201])base('oldGold',x,h,z,.043,.01,10)
    if(!light){sphere('moorRail',x,.242,z,.037,.043);return}
    tint('moorRail')
    lathe(q,[[.026,.21],[.078,.239],[.078,.256],[.053,.263]],10)
    tint('honeyGlass')
    lathe(q,[[.053,.253],[.062,.272],[.047,.378],[.027,.392]],10)
    for(let t=0;t<6;t++)rod('harbour',[x+.069*sin(t*PI/3),.253,z+.069*cos(t*PI/3)],[x+.053*sin(t*PI/3),.388,z+.053*cos(t*PI/3)],.0054)
    tint('harbour')
    lathe(q,[[.089,.369],[.092,.38],[.072,.394],[.038,.427],[.01,.435],[0,.448]],10)
    base('oldGold',x,.381,z,.091,.006,10)
    sphere('oldGold',x,.452,z,.014,.03)
 }
 function edge(A,B,z,n){
    for(let i=0;i<=n;i++){
       const x=A+(B-A)*i/n,l=(B-A)/n
       post(x,z,i===0||i===n)
       if(i===n)break
       for(let h of [.069,.185])rod(h>.12?'moorRail':'harbour',[x,h,z],[x+l,h,z],.011)
       const pts=[]
       for(let k=0;k<=6;k++)pts.push(p(x+k*l/6,.137-.041*sin(k*PI/6),z))
       tint('oldGold');sweep(pts,[.005,.005],5,7)
       const count=Math.max(3,Math.ceil(l/.091))
       for(let j=1;j<count;j++){
          const q=x+j*l/count
          rod('harbour',[q,.03,z],[q,.19,z],.0047)
          if(j%2)sphere('oldGold',q,.144,z,.011,.021)
       }
    }
 }
 edge(-3.919,-1.912,1.213,4)
 edge(3.377,4.013,1.119,2)
 post(1.911,1.109,true)
 // The inside of either jamb carries wear plates and a capstan stop.
 // These guard the fixed stone, not the movable platform.
 for(const side of [-1,1]){
    const x=side*3.908,z=-.55
    slab('flint',x,.123,z,.571,.228,.842)
    slab('saltGrey',x,.245,z,.616,.081,.887)
    slab('dockSlate',x,.293,z,.517,.041,.821)
    const q=p(x,.308,z)
    tint('harbour');lathe(q,[[.244,0],[.245,.019],[.187,.046],[.171,.088],[.127,.144],[.124,.321],[.193,.358],[.207,.374],[.182,.399],[0,.407]],24)
    for(let i=0;i<6;i++){
       const h=.456+.026*i
       // Six turns around the drum; the rope tails turn back into a fairlead.
       const loop=[]
       for(let j=0;j<=16;j++){
          const a=j*TAU/16
          loop.push(p(x+side*.142*sin(a),h+.026*j/16,z+.14*cos(a)))
       }
       tint('hawser');sweep(loop,[.0126,.0126],6,20)
    }
    for(let h of [.386,.673,.707])base('moorRail',x,h,z,h>.69?.094:.205,.012,20)
    base('oldGold',x,.735,z,.063,.032,8)
    const anchor=x+side*.224
    tint('hawser');sweep([p(x,.612,z+.14),p(x+side*.166,.59,z+.231),p(anchor,.478,z+.314),p(anchor,.298,z+.562)],
       [.0126,.013],6,13)
    slab('harbour',anchor,.292,z+.454,.103,.109,.342)
    rod('oldGold',[anchor,.33,z+.376],[anchor,.312,z+.612],.037)
    // Paired channels run into the stone jamb rather than ending in air.
    for(let j=0;j<2;j++){
       const z=.366+j*.271
       slab('vault',side*4.164,1.112,z,.397,2.11,.219)
       const x=side*(3.981+.044*j)
       const h=side===1?4.531:3.827
       const q=p(x,0,z)
       tint(j?'pipe':'harbour')
       lathe(q,[[.199,0],[.205,.146],[.156,.174],[.146,.269],[.097,.304],[.081,h-.377],[.123,h-.286],[.116,h-.109],[.191,h-.05],[.185,h],[0,h]],12)
       for(let k=0;k<6;k++){
          const y=.255+(h-.622)*k/5
          base('oldGold',x,y,z,.124,.049,12)
          slab('harbour',side*4.23,y,z,.54,.098,.117)
          rod('oldGold',[x-side*.12,y,z],[x-side*.145,y,z],.031,.021,8)
       }
       slab('slab',side*4.227,h+.023,z,.912,.147,.27)
    }
    const X=side*3.729
    for(let j=0;j<3;j++){
       const y=.439+j*1.41,Z=.432
       const bar=(h,t)=>p(X+.31*side*t,h,Z)
       tint('harbour')
       beam(bar(y+.067,1),bar(y+.323,.066),.043,.03,7)
       beam(bar(y+.327,.06),bar(y+.32,2.46),.058,.038,8)
       const foot=p(X,y+.291,Z)
       tint('oldGold')
       lathe(foot,[[.044,0],[.031,.083],[.081,.093],[.099,.113],[.074,.136]],8)
       tint('deckLamp');lathe(foot,[[.061,.134],[.071,.149],[.067,.271],[.043,.325]],8)
       tint('harbour');lathe(foot,[[.078,.272],[.111,.288],[.087,.303],[.022,.368],[0,.396]],8)
       for(let f=0;f<6;f++)rod('oldGold',[X+.081*cos(f*PI/3),y+.418,Z+.081*sin(f*PI/3)],[X+.076*cos(f*PI/3),y+.571,Z+.076*sin(f*PI/3)],.00476)
    }
 }
}
