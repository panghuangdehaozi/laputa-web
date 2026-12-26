import {rushes} from './野岸.js'
import {rose} from '../v2/风向盘.js'
import {lookoutBench} from '../v2/木椅.js'
import {cos,sin,PI,facade,rng,lerp} from '../v2/造型.js'
import {crest,causeway,observatory} from './水系.js'

const Y=crest-.456
const step=PI/16
const mid=1.286

// Three matching openings run through both leaves of the tower wall.
// Measurements for the courses and the lining share the same datum.
export function towerWindow(i,low){
 return [0,Y+(i===2?.058:.076)-low,i===2?.394:.334,i===2?.308:.268,1,.009]
}
export function lookout(W,local){
 const {group,tint,box,cyl,beam,put,skin,lathe}=W
 const R=rng(909114)
 const pt=(x,z,h=0)=>local(x,z,Y+h)
 const ray=(a,r,h=0)=>pt(r*sin(a),r*cos(a),h)
 const brick=(m,x,z,h,w,H,d,a=0)=>{
    tint(m)
    box(pt(x,z,h),w,H,d,causeway+a)
 }
 const line=(m,a,b,r,R=r,k=8)=>{tint(m);beam(a,b,r,R,k)}
 const wall=(m,x,z,u,v,low,h,d)=>{
    brick(m,(x+u)*.5,(z+v)*.5,low+h*.5,Math.hypot(x-u,z-v)+.002,h,d,-Math.atan2(v-z,u-x))
 }
 const shaft=(x,z,r,h,metal=false)=>{
    const p=pt(x,z)
    tint('facing')
    lathe(p,[[r*1.59,0],[r*1.59,.015],[r*1.23,.018],[r*1.21,.026],[r,.035],
       [r*.89,h-.043],[r*1.2,h-.037],[r*1.5,h-.019],[r*1.5,h]],14)
    for(const y of [.025,h-.034]){
       tint(metal?'oldGold':'patina')
       cyl(pt(x,z,y),r*1.34,r*1.35,.006,14)
    }
 }
 group('lookout','临云塔 · 望云室','facing')
 // The rectangular stair opens onto a short fan-shaped room.
 const rear=.47,L=.377,B=2.137
 const front=u=>step*(1+3*u)
 const plane=(u,t,h)=>{
    const a=front(u)
    return pt(lerp(lerp(L,B,u),2.82*sin(a),t),lerp(rear,2.82*cos(a),t),h)
 }
 const row=(t,h)=>Array.from({length:19},(_,i)=>plane(i/18,t,h))
 tint('walkstone')
 put(skin([row(0,0),row(1,0)],true,false))
 tint('flint')
 put(skin([row(0,.39),row(1,.39)],false,false))
 for(const s of [-1,1]){
    const x=s<0?L:B,a=s<0?step:step*4
    const u=2.751*sin(a),v=2.751*cos(a)
    const door=mid+s*.263
    wall('facing',x,rear,door,rear,0,.4,.117)
    wall('flint',x,rear,u,v,-.04,.45,.119)
    for(const y of [.032,.332]){
       wall('stone',x,rear,u,v,y-.043,.081,.162)
       wall('patina',x,rear,u,v,y+.033,.009,.179)
    }
    brick('flint',mid+s*.451,.288,.175,.383,.42,.371)
    for(const z of [.15,.546])shaft(mid+s*.256,z,.037,.283,true)
    // Short pilasters along the flanks break up the old masonry.
    for(let i=1;i<4;i++){
       const t=i/4
       shaft(lerp(x,u,t)-s*.073,lerp(rear,v,t),.038,.394)
    }
 }
 // A barrel arch over the door, within the depth of the old lawn.
 const portal=(z,k=0)=>Array.from({length:25},(_,j)=>{
    const a=j*PI/24
    return pt(mid+(.246+k)*cos(a),z,.248+(.092+k)*sin(a))
 })
 tint('walkstone')
 put(skin([portal(.128),portal(.548)],false,false))
 for(const z of [.125,.553]){
    tint('facing')
    put(skin([portal(z),portal(z,.038)],z<.4,false))
    const pts=portal(z,.003)
    for(let j=0;j<24;j++)line('oldGold',pts[j],pts[j+1],.004)
 }
 for(let j=0;j<23;j++){
    const a=j*PI/23,b=(j+1)*PI/23
    const h=.255+.09*Math.max(Math.sin(a),Math.sin(b))
    brick('flint',mid+.245*(cos(a)+cos(b))/2,.333,(h+.384)/2,.245*(cos(a)-cos(b))+.004,.384-h,.393)
 }
 lookoutBench(W)
 const windowPlants=rushes(W,96048,true),weather=rng(469582)
 for(let i=1;i<=3;i++){
    const a=(i+.5)*step,k=i===2?.058:.076
    // Gradual approaches to the three raised stone sills. Stop the
    // last lip exactly on the window course, below the brass inlay.
    const steps=i===2?4:5
    for(let j=1;j<steps;j++){
       const h=(k-.001)*j/steps,r=2.564-(steps-j+.004)*.046
       tint('walkstone')
       box(ray(a,r+.023,h/2-.002),.459-.013*j,h+.004,.0464,a+causeway)
       tint('patina')
       box(ray(a,r+.001,h-.005),.438-.013*j,.003,.003,a+causeway)
    }
    // An unbroken return from the sill to the floor beneath it.
    tint('flint')
    box(ray(a,2.69,k*.5-.021),.455,k+.014,.229,a+causeway)
    tint('facing')
    const frame=towerWindow(i,Y)
    put(facade(W,2.845,step+.001,-.016,.41,.296,[frame]),pt(0,0),a+causeway)
    tint('walkstone')
    box(ray(a,2.663,k-.022),.491,.042,.198,a+causeway)
    tint('patina')
    box(ray(a,2.558,k-.016),.493,.009,.017,a+causeway)
    for(const j of [-1,1]){
       const b=a+j*step*.5
       if(i===1||j===1)shaft(2.65*sin(b),2.65*cos(b),.051,.39,true)
    }
    // Brass sighting scales fitted to the inner curve of the masonry.
    // A thin patinated fillet catches the light around the sky opening.
    const span=frame[2]/2,rise=frame[3]*.36,spring=k-.016+frame[3]-rise
    const jamb=(u,h,d=0)=>ray(a+u/2.845,2.692-d,h)
    const arch=(j,r,d)=>jamb((span+r)*cos(j*PI/36),spring+(rise+r)*sin(j*PI/36),d)
    for(const [m,r,w] of [['patina',.024,.009],['oldGold',.011,.003]]){
       for(let j=0;j<36;j++)line(m,arch(j,r,0),arch(j+1,r,0),w,w,6)
       for(const dir of [-1,1]){
          const col=h=>jamb(dir*(span+r),h)
          line(m,col(k),col(spring),w)
       }
    }
    for(let j=0;j<=36;j+=2){
       const strong=j%6===0
       line(strong?'dial':'oldGold',arch(j,.015,.009),arch(j,strong?.035:.025,.009),strong?.0024:.0013)
    }
    tint('oldGold');W.oval(arch(18,.019,.016),.016,.019,.006,a+causeway)
    tint(i===2?'honeyGlass':'celeste');W.oval(arch(18,.017,.021),.009,.012,.006,a+causeway)
    // The windward end is wetter. Keep the middle of each sill clear.
    for(const dir of [-1,1]){
       const u=dir*(span+.009)
       for(let j=0;j<(i===1?7:3);j++){
          const b=jamb(u+dir*weather(0,.021),k-.004,weather(-.047,.119))
          windowPlants.spray(b,weather(.019,.048),j===0&&dir===1)
       }
       if(i===2&&dir<0||i===3&&dir>0)continue
       for(let j=0;j<(i===1?6:3);j++){
          const seed=u-dir*weather(-.018,.075),length=weather(.069,i===1?.229:.143)
          const point=t=>jamb(seed+.012*sin(t*4+j),.394-length*t,.045+.023*sin(2.91*t+j*.27))
          let last=point(0)
          for(let n=1;n<=9;n++){
             const b=point(n/9)
             line('twigs',last,b,.0016,.0013,5)
             windowPlants.ivyLeaf(b,causeway+a+PI+weather(-.38,.38),weather(.008,.017)*(1.28-.064*n),n%2?1:-1)
             last=b
          }
       }
    }
 }
 windowPlants.finish()
 // Paired gilded ribs and a cove on the ceiling. A single run of
 // pilasters alternates with astrolabe fragments in the old recesses.
 const stars=(x,z,az,r,n)=>{
    const P=(i,k,d)=>pt(x+cos(az)*sin(i)*k*r+sin(az)*d,z-sin(az)*sin(i)*k*r+cos(az)*d,.187+cos(i)*k*r)
    for(const [k,d,m] of [[1,0,'patina'],[.84,.004,'oldGold'],[.56,.007,'patina']]){
       for(let j=0;j<24;j++){
          const a=j*PI/12,b=(j+1)*PI/12
          line(m,P(a,k,d),P(b,k,d),j%3?.0021:.003)
       }
    }
    tint('patina');W.oval(P(0,0,.001),r*.58,r*.58,.006,causeway+az,1)
    for(let i=0;i<n;i++){
       const a=i*PI*2/n,b=i%2?.423:.79
       line('oldGold',P(a,b,.014),P(a+.32,.146,.014),.0012,.0048,6)
       line('oldGold',P(a,b,.014),P(a-.32,.146,.014),.0012,.0048,6)
       tint('oldGold');W.oval(P(a,.962,.004),r*.059,r*.059,.004,causeway+az,0)
    }
    tint('honeyGlass');W.oval(P(0,0,.017),r*.141,r*.141,.006,causeway+az,1)
 }
 stars(.681,.541,0,.116,12)
 // A rolling chart over the eastern archive, its horizon drawn from
 // coordinates on the same sheet as the wall-mounted guide stars.
 function atlas(origin,width,high,moon=false){
    const point=(u,h,k=0)=>origin(u*width,h*high,k)
    const border=(h,m,r,w=1)=>line(m,point(-w,h),point(w,h),r,r,12)
    const rows=Array.from({length:14},(_,i)=>[-1,1].map(u=>point(u,i/13*2-1,-.002)))
    tint('indigo')
    put(skin(rows,false,false));put(skin(rows,true,false))
    for(const s of [-1,1]){
       border(s,'oldWood',.007,1.055)
       border(s*.893,'oldGold',.0013)
       for(const t of [-1,1])line('oldGold',point(1.036*t,s),point(1.113*t,s),.009,.005,9)
       line('oldGold',point(s*.94,-.89),point(s*.94,.89),.0013)
    }
    if(moon){
       // The terminator sweeps from left to right over a lunar month.
       for(let i=-3;i<=3;i++){
          const phase=.734*i
          const shape=Array.from({length:16},(_,k)=>{
             const a=PI*k/15,m=i*.249,t=.187*sin(a)*high/width,h=.159+.174*cos(a)
             return [point(m+(i<0?-t:t),h,.002),point(m+(i<0?t:-t)*cos(phase),h,.002)]
          })
          tint(i?'dial':'honeyGlass')
          put(skin(shape,false,false));put(skin(shape,true,false))
          const x=.249*i
          for(let k=-2;k<=2;k++)line('patina',point(x+.04*k,-.54,.002),point(x+.04*k,k?-.46:-.32,.002),.001)
       }
       for(const h of [-.57,.65])border(h,'oldGold',.0013,.88)
       return
    }
    for(const [k,b] of [[.54,0],[.69,0],[.64,.63]]){
       const edge=Array.from({length:41},(_,j)=>point(k*cos(j*PI/20)*high/width,k*cos(b*2)*sin(j*PI/20),.0003))
       tint(b?'dial':'patina');W.sweep(edge,edge.map(()=>.0009),4)
    }
    const asterism=[[-.818,.214],[-.54,.427],[-.34,.33],[-.208,.026],[.053,-.182],[.32,-.12],[.61,-.36],[.66,-.59],[.381,-.67],[.32,-.12]]
    let last
    for(const [u,h] of asterism){
       const a=point(u,h,.001)
       if(last)line('dial',last,a,.0012)
       last=a
       tint('dial');W.oval(a,.0043,.0043,.0043,0,0)
    }
    for(let i=0;i<34;i++){
       const p=point(.893*sin(i*8.63),.762*cos(i*3.885),.0009)
       tint(i%3?'oldGold':'dial');W.oval(p,.002,.002,.002,0,0)
    }
 }
 atlas((x,y,z)=>pt(1.844+x,.548+z,.231+y),.168,.114)
 // A narrow moon register between the two western piers.
 const wallPlate=(u,h,d)=>pt(.555+.079*u+.996*d,1.903+.996*u-.079*d,.187+h)
 atlas(wallPlate,.198,.115,true)
 stars(.479,1.218,1.498,.122,8)
 stars(2.009,.973,-1.43,.091,10)
 // Inset polar chart above the bench. Its compass points to the same
 // sightlines as the windows. The declination arcs and pointers occupy
 // the gap between the rotating instrument and the vault.
 const pole=(a,r,h=.365)=>pt(1.364+sin(a)*r,1.478+cos(a)*r,h)
 for(const [r,y,m] of [[.462,.383,'patina'],[.453,.374,'indigo'],[.181,.37,'ceramic']]){
    tint(m);cyl(pole(0,0,y),r,r,.016,64)
 }
 for(const r of [.45,.402,.378,.212,.139,.086]){
    const arc=Array.from({length:65},(_,j)=>pole(PI*j/32,r))
    tint(r===.402?'patina':'oldGold');W.sweep(arc,arc.map(()=>r===.45?.005:.0022),6)
 }
 for(let j=0;j<48;j++){
    const a=PI*j/24+step*2.5,major=j%6===0
    line(major?'dial':'oldGold',pole(a,.442),pole(a,major?.348:j%2?.423:.408),major?.0036:.0022)
    if(major){
       for(const s of [-1,1]){
          line('oldGold',pole(a+.44*s,.059),pole(a,j%12?.197:.319),.008,.0013)
          line('patina',pole(a+.44*s,.059),pole(a,.009),.008,.0021)
       }
       tint('honeyGlass');W.oval(pole(a,.369,.358),.008,.005,.008,0,1)
    }
 }
 const starsR=rng(5299)
 for(let j=0;j<8;j++){
    let a
    for(let k=0;k<6;k++){
       const b=pole(j*PI/4+k*.082+.073,starsR(.235,.35),.364)
       if(k&&k!==3)line('patina',a,b,.0015)
       tint(k===3?'dial':'oldGold');W.oval(b,.0047,.004,.0047,0,0)
       a=b
    }
 }
 // The western window, first sight on the chart. The heavy pier
 // and the chart chest are part of the same survey as the floor.
 // Aim into the outer half of the window. A barrel square to the
 // stairs projects its brass rim into the return path at head height.
 const scope=(t,h=0,u=0)=>pt(.684+.136*t+.991*u,2.258+.991*t-.136*u,.179+.227*t+h)
 tint('flint')
 lathe(pt(.684,2.258),[[.078,0],[.078,.016],[.061,.02],[.051,.031],[.046,.078],
    [.054,.087],[.051,.102],[.027,.116],[0,.116]],16)
 for(const h of [.02,.077,.104]){
    tint('oldGold')
    cyl(pt(.684,2.258,h),.056,.056,.005,16)
 }
 for(const s of [-1,1]){
    line('patina',pt(.684,2.258,.093),scope(0,-.053,.046*s),.016,.011)
    line('oldGold',scope(0,-.053,.046*s),scope(0,0,.046*s),.01)
    line('oldGold',scope(0,0,.03*s),scope(0,0,.059*s),.019,.015,12)
    line('ropeIron',scope(0,0,.06*s),scope(0,0,.063*s),.008,.007,8)
 }
 for(const [k,l,r,s,m] of [[-.224,-.173,.009,.009,'patina'],[-.177,-.082,.016,.019,'oldGold'],
    [-.087,.072,.024,.031,'ropeIron'],[.069,.164,.031,.039,'oldGold'],[.16,.205,.04,.04,'patina'],
    [.205,.208,.034,.033,'aquamarine'],[-.237,-.222,.012,.013,'oldGold']])
    line(m,scope(k),scope(l),r,s,20)
 for(const [k,r] of [[-.218,.013],[-.138,.021],[-.087,.027],[.069,.035],[.16,.044],[.191,.044],[.204,.044]])
    line('dial',scope(k-.004),scope(k+.004),r,r,20)
 line('aquamarine',scope(-.245),scope(-.236),.009,.009)
 // Two dovetailed drawers per bay. The scroll, dividers and cue
 // lamp are placed clear of the rising passage and of the seat.
 function pull(x,z,y,size=1){
    const point=(u,h,d=0)=>pt(x+u*size,z+d*size,y+h*size)
    brick('patina',x,z,y,.052*size,.018*size,.003)
    for(const u of [-.019,.019])line('oldGold',point(u,0),point(u,0,.006),.003*size)
    const bail=Array.from({length:12},(_,i)=>{
       const a=PI*i/11
       return point(.019*cos(a),-.009*sin(a),.005+.004*sin(a))
    })
    tint('oldGold');W.sweep(bail,[.0017*size,.0026*size,.0017*size],6)
 }
 function cabinet(x,w,h){
    brick('teak',x,.634,h*.5,w,h,.147)
    for(const y of [.013,h])brick('oldWood',x,.634,y,w+.022,.013,.159)
    for(const u of [-1,0,1])brick('patina',x+u*w*.471,.709,h*.5,.011,h,.013)
    for(const s of [-1,1])for(const j of [0,1]){
       const u=x+s*w*.232,y=h*(.368+j*.37)
       brick('oldWood',u,.712,y,w*.397,h*.298,.012)
       pull(u,.72,y,.98)
       for(const e of [-1,1])line('oldGold',pt(u+.066*e,.717,y),pt(u+.066*e,.721,y),.0025)
    }
 }
 cabinet(.704,.397,.092)
 // Open-sided map case under the tall chart. One bay holds rolls
 // projecting toward the room, the other holds a stack of field books.
 for(const h of [.009,.063,.108])brick('oldWood',1.828,.634,h,.353,.012,.154)
 for(const x of [1.666,1.837,1.985]){
    brick('teak',x,.634,.053,.014,.105,.147)
    brick('patina',x,.705,.055,.012,.102,.009)
 }
 // A vellum roll has an inner spiral and a loose outer edge. A wooden
 // tube has a recessed brass cap. Keep their ends at different depths.
 function dispatch(x,y,end,r,kind=0,skew=0,across=false){
    const paper=kind===0
    const at=(d,u=0,h=0)=>across?pt(x+d,end-u+d*skew,y+h):pt(x+u+d*skew,end+d,y+h)
    const cover=['dial','fireClay','patina','teak'][kind]
    line(cover,at(-.117),at(0),r,r,16)
    if(paper){
       const spiral=Array.from({length:28},(_,k)=>{
          const f=k/27,a=13.43*f+27*end
          return at(.00031,(.28+.677*f)*r*cos(a),(.28+.677*f)*r*sin(a))
       })
       tint('sash');W.sweep(spiral,[.00046,.00027],3)
       line('oldWood',at(0),at(.0006),r*.237,r*.216,8)
       line('fireClay',at(-.036),at(-.033),r+.00105)
       line('fireClay',at(-.032),at(-.031),r+.00101)
       line('oldGold',at(-.034,0,r-.001),at(-.035,-.001,r+.0019),.002)
    }else{
       for(const d of [-.077,-.02,-.004])line('oldGold',at(d),at(d+.0036),r*1.031,r*1.041,12)
       line('oldGold',at(-.001),at(.0013),r*1.035,r*.887,12)
       line('ropeIron',at(.0013),at(.002),r*.731,r*.721,12)
       line('oldGold',at(.0019),at(.0033),r*.384,r*.32,6)
    }
 }
 brick('teak',1.823,.564,.054,.309,.094,.006)
 for(const [x,z,r,kind,skew] of [[1.686,.697,.011,2],[1.71,.717,.012,0],
    [1.733,.706,.0089,0,-.018],[1.767,.69,.0146,3],[1.799,.711,.014,1]]){
    dispatch(x,.015+r,z,r,kind,skew)
 }
 dispatch(1.699,.043,.709,.0091,0)
 dispatch(1.721,.043,.693,.0096,0)
 // One narrow drawer is ajar. On the other side a loose chart sits
 // on two scrolls brought to the front of the bay.
 for(const [i,z] of [[0,.734],[1,.709]]){
    const x=1.7+.046*i
    brick('teak',x,z-.063,.084,.043,.029,.126)
    brick('oldWood',x,z,.084,.044,.031,.004)
    pull(x,z+.003,.085,.54)
 }
 dispatch(1.774,.081,.708,.0119,0,.021)
 dispatch(1.802,.082,.689,.013,2)
 for(let i=0;i<3;i++){
    const x=1.906+.006*cos(i*2),a=.05*sin(i)
    brick('dial',x,.637,.023+i*.014,.104,.011,.103,a)
    brick(i===1?'aquamarine':'teak',x,.637,.029+i*.014,.109,.005,.109,a)
 }
 for(let j=0;j<4;j++)brick(j%2?'sash':'ceramic',1.865+.03*j,.654,.084,.028,.029,.079)
 brick('dial',.698,.657,.101,.227,.0027,.113,-.102)
 for(const s of [-1,1]){
    const x=.697+.108*s,z=.655+.011*s
    line('dial',pt(x+.006,z-.057,.112),pt(x-.006,z+.057,.112),.011,.011,13)
    line('oldGold',pt(x+.006,z-.064,.112),pt(x-.006,z+.064,.112),.0045)
 }
 for(let i=0;i<3;i++){
    const r=.017+.013*i
    const circle=Array.from({length:24},(_,j)=>pt(.697+r*cos(j*PI*2/23),.654+r*sin(j*PI*2/23),.103))
    tint(i===1?'fireClay':'ropeIron');W.sweep(circle,circle.map(()=>.00096),4)
 }
 for(let i=0;i<9;i++){
    const u=.689+.042*sin(i*.685)
    line('pipe',pt(u,.623+i*.007,.104),pt(.689+.042*sin((i+1)*.685),.63+i*.007,.104),.00135)
 }
 for(const f of [-1,1])line('oldGold',pt(.803,.681,.107),pt(.757,.665+.024*f,.104),.0033,.00094)
 // An old brass storm lantern and a bottle of ink bracket the open chart.
 const foot=pt(.548,.659,.099)
 tint('patina')
 lathe(foot,[[.025,0],[.026,.006],[.023,.009],[.021,.015],[.012,.019]],16)
 tint('honeyGlass')
 lathe(foot,[[.012,.018],[.018,.025],[.016,.037],[.011,.049],[.012,.059]],16)
 tint('oldGold')
 lathe(foot,[[.017,.056],[.021,.058],[.021,.062],[.011,.069],[.01,.076],[.007,.078]],16)
 for(let j=0;j<4;j++){
    const a=j*PI/2+.354
    const post=(r,h)=>pt(.548+r*sin(a),.659+r*cos(a),.099+h)
    line('patina',post(.022,.008),post(.022,.061),.00162)
 }
 const hoop=Array.from({length:15},(_,j)=>pt(.548+.027*cos(j*PI/14),.659+.01*sin(j*PI/14),.157+.048*sin(j*PI/14)))
 tint('ropeIron');W.sweep(hoop,[.00167,.00112],6)
 tint('indigo')
 lathe(pt(.857,.679,.098),[[.014,0],[.017,.004],[.014,.021],[.008,.023],[.01,.029],[.006,.03],[.005,.021]],12)
 line('teak',pt(.857,.679,.126),pt(.857,.679,.134),.008,.009,10)
 // Open the desk copy over the edge of the case. The same bent paper
 // coordinates locate its two rules, folding marks and line of islands.
 const page=(u,v,d=0)=>{
    const bend=Math.min(PI*.5,Math.max(0,v-.054)*174)
    const fold=Math.max(0,v-.054-PI/348)
    const z=.6545+Math.min(v,.054)+.005747*sin(bend)+.0024*fold/.06+d*sin(bend)
    const h=.1153-.005747*(1-cos(bend))-fold+.00068*sin(u*109+v*56)+d*cos(bend)
    return pt(1.883+u+v*.036,z,h)
 }
 const sheet=Array.from({length:30},(_,j)=>Array.from({length:9},(_,k)=>page(.011*(k-4),j*.004)))
 tint('dial');put(skin(sheet,true,false));put(skin(sheet,false,false))
 for(const u of [-.038,.038,-.035]){
    const rail=sheet.map((_,j)=>page(u,j*.004,.0006))
    tint('fireClay');W.sweep(rail,[.00056,.00039],4)
 }
 for(let j=0;j<13;j++){
    const v=.013+j*.0074,u=.019*sin(j*.8)
    line('harbour',page(u,v,.00062),page(.019*sin((j+1)*.8),v+.0074,.00062),.00068)
    if(j%3===0){
       tint('teak');W.oval(page(u,v,.00063),.0028,.0023,.0026,causeway,0)
    }
    if(j>7)line('sash',page(-.026,v,.00059),page(-.016-.006*cos(j),v,.00059),.00052)
 }
 // Bound notebooks show the page block, rounded spines, raised
 // bands and inset labels. The smaller books are closest to the ink jar.
 for(let i=0;i<8;i++){
    const h=R(.046,.103),x=1.697+i*.017,d=.655+.004*sin(i*2.27)
    const m=['teak','fireClay','aquamarine','harbour','indigo'][i%5]
    brick('dial',x,d-.041,.114+h*.49,.012,h*.965,.068)
    for(const s of [-1,1])brick(m,x+s*.0072,d-.039,.114+h*.5,.002,h,.076)
    line(m,pt(x,d-.006,.114),pt(x,d-.006,.114+h),.0082,.0082,10)
    for(const k of [.086,.17,.85])line('oldGold',pt(x,d-.006,.114+h*k),pt(x,d-.006,.1153+h*k),.0086,.0086,10)
    brick(i%2?'sash':'oldGold',x,d+.0021,.114+h*.641,.009,.017,.002)
    for(let j=0;j<2;j++)brick('teak',x,d+.0032,.114+h*.641+.0045*j,.005,.001,.0004)
 }
 // Brass straightedge holds the near end down. A pair of stacked
 // rolls rest at the opposite corner, tied loosely to a walnut spindle.
 line('oldGold',pt(1.844,.675,.117),pt(1.931,.684,.117),.0022)
 for(const [i,x,r] of [[0,.676,.012],[1,.701,.0124],[2,.688,.0104]]){
    dispatch(1.819-.008*i,i<2?.114+r:.144,x,r,i===2?3:0,-.037,true)
 }
 tint('ceramic')
 lathe(pt(1.919,.602),[[.021,.114],[.036,.127],[.032,.16],[.015,.174],[.021,.182],[.016,.183],[.01,.164]],16)
 for(let j=0;j<12;j++){
    const a=PI*j/6
    const top=pt(1.919+.031*sin(a),.602+.031*cos(a),R(.207,.244)),heel=pt(1.92,.602,.138)
    line(j%3?'oldWood':'oldGold',heel,top,.0019,.00091,5)
    if(j%4===1){
       const rows=Array.from({length:11},(_,i)=>{
          const t=i/10,w=.0078*sin(t*PI)**.67*(i===6?.46:1.)
          const p=heel.clone().lerp(top,.73+.412*t)
          return [-1,0,1].map(s=>p.clone().add(pt(s*w+.006*t*t,s*w*.51,.0013*s)).sub(pt(0,0)))
       })
       tint(j===5?'aquamarine':'dial');put(skin(rows,true,false));put(skin(rows,false,false))
    }
 }
 // Shallow brass traces link sighting marks to the three window axes.
 // The pins and lunette are part of the room, readable from the seat.
 for(let j=0;j<3;j++){
    const from=j/3,to=(j+1)/3
    const dot=(t,f)=>plane(from+t/3,.097+f*.102,.384)
    let a
    for(let i=0;i<=10;i++){
       const b=dot(.09+.082*i,.72+.235*cos(i*.67+j*.92)+.17*sin(i*2.64))
       if(i)line('oldGold',a,b,.0014,.0014)
       tint(i%3?'oldGold':'honeyGlass')
       W.oval(b,.005,.004,.005,0,0)
       a=b
    }
 }
 {
    const centre=.681
    for(let i=0;i<=14;i++){
       const a=(i-7)*.175
       const pin=r=>pt(centre+r*sin(a),.54,.187+r*cos(a))
       line(i%3?'oldGold':'honeyGlass',pin(.132),pin(i%3?.14:.153),.0019)
    }
 }
 for(const t of [.035,.24,.52,.759,.982]){
   const subdiv=12
   for(let j=0;j<subdiv;j++){
      for(const [h,r,m] of [[.396,.027,'facing'],[.37,.003,'patina']])
         line(m,plane(j/subdiv,t,h),plane((j+1)/subdiv,t,h),r,r,6)
   }
 }
 for(let i=0;i<3;i++){
    const z=.743+.46*i,x=.708+.036*i
    line('patina',pt(x,z,.386),pt(x,z,.333),.002)
    for(const [r,h,t,m] of [[.039,.336,.009,'oldGold'],[.016,.315,.034,'honeyGlass'],[.021,.296,.008,'oldGold']]){
       tint(m)
       cyl(pt(x,z,h),r*.88,r,t,8)
    }
 }
 // Ferns emerge where wind-driven rain reaches the sill. Broken
 // tendrils remain attached to mortar and follow the column faces.
 const plant=rushes(W,61977,true)
 for(const [i,r,h] of [[1,2.574,.33],[2,2.662,.37],[3,2.617,.39],[4,2.62,.34],[.8,1.75,.32]]){
    const a=i*step
    for(let j=0;j<5;j++){
       const len=R(.047,.169),k=a+R(-.048,.045)
       const reach=r-R(.022,.046)
       const pt=t=>ray(k+(.002+.001*j)*sin(t*5+j),reach-.012*sin(t*2.11),h+.041-t*len)
       let q=pt(0)
       for(let b=1;b<=6;b++){
          const p=pt(b/6)
          line('twigs',q,p,.00173)
          const width=(.0045+len*.066)*R(.74,1.21)*(1.25-.1*b)
          plant.ivyLeaf(p,causeway+k+PI+R(-.58,.62),width,(b+j)%2?1:-1)
          q=p
       }
       plant.spray(pt(.26),R(.021,.065),false)
    }
    // The gaps between adjacent flights open toward the sill. Root
    // flowers in those gaps instead of under the stone treads.
    for(let j=0;j<8;j++){
       const foot=i<1?r-R(.036,.132):R(2.389,2.532)
       const gap=i<1?.035:.003+(foot-2.389)*.066
       const p=ray(a+R(-gap,gap),foot,-.005)
       const m=R(.018,.076)
       tint('bush');W.oval(p,m,m*.512,m,a,1)
       plant.spray(p,m*R(.69,1.136),j%5===1)
       if(j%3===0)plant.mallow(p,causeway+a,.052,j===3,.71)
    }
 }
 // A worn line in the flags and the paired lamps lead back up.
 for(let s of [-1,1]){
    const x=mid+s*.366
    // Mount the bracket above a traveller's head. Leave the full
    // landing free when sliding out of the corner beside the pilaster.
    const lamp=(u,z,h)=>pt(u,z,h+.074)
    for(const z of [.079,.575]){
       const dir=z<.4?-1:1
       line('patina',lamp(x,z-.074*dir,.137),lamp(x,z,.16),.017,.009)
       line('oldGold',lamp(x,z,.153),lamp(x,z,.18),.009,.025)
       tint('honeyGlass');W.oval(lamp(x,z,.209),.021,.036,.021,0,2)
       tint('patina')
       lathe(lamp(x,z,.236),[[.031,0],[.031,.004],[.017,.009],[.008,.018],[0,.019]],10)
       for(const k of [-1,1]){
          line('oldGold',lamp(x+k*.02,z,.179),lamp(x+k*.024,z,.239),.002)
          line('oldGold',lamp(x+k*.012,z+.014*dir,.18),lamp(x-k*.012,z+.017*dir,.237),.0013)
       }
    }
    for(let i=1;i<5;i++){
       const p=pt(x+R(-.058,.056),R(.53,.681))
       plant.spray(p,R(.039,.074),i===3)
    }
 }
 plant.finish()

 // Brass transit instrument on a stepped plinth. Daylight from the
 // three openings falls over the compass engraved on the flagstones.
 const {u:x,z}=observatory,o=pt(x,z),circle=2*PI
 rose(W,o.x,o.z,[causeway+step,causeway+3*step],Y+.001)
 tint('flint')
 lathe(o,[[.188,.003],[.188,.016],[.167,.021],[.151,.031],[.146,.046],[.122,.047],
    [.082,.067],[.074,.082],[.086,.096],[.081,.112],[.021,.13],[.018,.205]],32)
 for(const [r,h,t] of [[.157,.03,.006],[.077,.076,.014],[.092,.094,.009]]){
    tint('oldGold')
    cyl(pt(x,z,h),r,r,t,32)
 }
 for(let i=0;i<12;i++){
    const a=circle*i/12,at=(r,h)=>pt(x+sin(a)*r,z+cos(a)*r,h)
    line('patina',at(.154,.036),at(.088,.081),.012,.007)
    if(i%3===0){
       line('oldGold',at(.14,.037),at(.17,.105),.011,.006)
       line('oldGold',at(.17,.105),at(.17,.208),.006,.008)
       tint('patina')
       W.oval(at(.17,.21),.016,.016,.016,0,1)
    }
 }
 const point=(r,a,tilt=0,phase=0)=>{
    const h=sin(a)*r,k=cos(a)*r,j=k*cos(tilt)
    return pt(x+h*cos(phase)+j*sin(phase),z+j*cos(phase)-h*sin(phase),.21+k*sin(tilt))
 }
 const orbit=(r,tilt,phase,thick,m)=>{
    const ring=Array.from({length:49},(_,j)=>point(r,j*circle/48,tilt,phase))
    tint(m);W.sweep(ring,ring.map(()=>thick),7)
    for(let j=0;j<48;j+=6)W.oval(ring[j],thick*1.4,thick*1.4,thick*1.4,0,0)
 }
 orbit(.174,0,0,.0061,'oldGold')
 for(let j=0;j<48;j++){
    const a=circle*j/48
    line(j%4?'oldGold':'patina',point(.175,a),point(j%4?.181:.19,a),j%4?.0012:.0028)
 }
 tint('aquamarine')
 W.oval(point(0,0),.049,.048,.049,0,2)
 orbit(.053,.274,.511,.0024,'oldGold')
 orbit(.054,1.81,0,.002,'oldGold')
 // The bright index on the equatorial band can be read against the
 // fixed cardinal marks even when the two oblique orbits are edge on.
 for(let i=0;i<60;i++){
    const a=i*circle/60,n=i%5===0
    line(n?'honeyGlass':'oldGold',point(.169,a),point(n?.151:.161,a),n?.002:.0012)
 }
 // A brass meridian and a small moon turn as one piece, with the
 // spindle, pointer and external scale fixed to the stone.
 group('vaneOrbit','望云室 · 星轨仪','oldGold')
 orbit(.14,1.4,.28,.0038,'oldGold')
 orbit(.126,-.578,.913,.0042,'patina')
 orbit(.099,.162,.479,.0021,'oldGold')
 orbit(.072,.631,-1.714,.0028,'oldGold')
 line('oldGold',point(.151,0,1.4,.28),point(.151,PI,1.4,.28),.003)
 for(const [r,a,k,l,size,m] of [[.126,3.32,-.578,.913,.018,'oldGold'],[.126,.176,-.578,.913,.011,'honeyGlass'],
    [.072,1.45,.631,-1.714,.012,'patina'],[.099,5.61,.162,.479,.008,'honeyGlass']]){
    tint(m)
    W.oval(point(r,a,k,l),size,size,size,0,1)
 }
}
