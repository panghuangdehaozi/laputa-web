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
    put(facade(W,2.845,step+.001,-.016,.41,.296,[towerWindow(i,Y)]),pt(0,0),a+causeway)
    tint('walkstone')
    box(ray(a,2.663,k-.022),.491,.042,.198,a+causeway)
    tint('patina')
    box(ray(a,2.558,k-.016),.493,.009,.017,a+causeway)
    for(const j of [-1,1]){
       const b=a+j*step*.5
       if(i===1||j===1)shaft(2.65*sin(b),2.65*cos(b),.051,.39,true)
    }
 }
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
 stars(1.875,.541,0,.083,6)
 stars(.479,1.218,1.498,.122,8)
 stars(2.009,.973,-1.43,.091,10)
 // The western window, first sight on the chart. The heavy pier
 // and the chart chest are part of the same survey as the floor.
 const scope=(t,h=0,u=0)=>pt(.684+.29*t+.957*u,2.258+.957*t-.29*u,.179+.227*t+h)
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
 function cabinet(x,w,h){
    brick('teak',x,.634,h*.5,w,h,.147)
    for(const y of [.013,h])brick('oldWood',x,.634,y,w+.022,.013,.159)
    for(const u of [-1,0,1])brick('patina',x+u*w*.471,.709,h*.5,.011,h,.013)
    for(const s of [-1,1])for(const j of [0,1]){
       const u=x+s*w*.232,y=h*(.368+j*.37)
       brick('oldWood',u,.712,y,w*.397,h*.298,.012)
       brick('oldGold',u,.721,y,.051,.014,.004)
       line('patina',pt(u,.721,y),pt(u,.73,y),.005,.007)
    }
 }
 cabinet(.704,.397,.092)
 cabinet(1.828,.341,.107)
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
 // Kept chart tubes, bound notebooks and a blue glazed jar.
 for(let i=0;i<9;i++){
    const h=R(.046,.103),x=1.704+i*.017
    brick(['teak','fireClay','aquamarine','harbour'][i%4],x,.614,.114+h/2,.016,h,.075)
    for(const k of [.18,.78])brick('oldGold',x,.653,.114+h*k,.016,.002,.003)
 }
 for(let j=0;j<3;j++){
    const depth=.668+(j===2?.011:.025*j),y=j===2?.147:.126
    line('dial',pt(1.766,depth,y),pt(1.944,depth,y),.012,.012)
    line('patina',pt(1.834,depth,y),pt(1.849,depth,y),.013,.013)
 }
 tint('ceramic')
 lathe(pt(1.919,.602),[[.021,.114],[.036,.127],[.032,.16],[.015,.174],[.021,.182],[.016,.183],[.01,.164]],16)
 for(let j=0;j<12;j++){
    const a=PI*j/6
    line('oldGold',pt(1.92,.602,.138),pt(1.919+.031*sin(a),.602+.031*cos(a),R(.207,.244)),.002,.001,5)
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
 for(const k of [-1,1]){
    const centre=k<0?.681:1.875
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
    for(let j=0;j<8;j++){
       const p=ray(a+R(-.041,.033),r-R(.036,.132),-.009)
       const m=R(.018,.076)
       tint('bush');W.oval(p,m,m*.512,m,a,1)
       plant.spray(p,m*R(.83,1.59),j%5===1)
    }
 }
 // A worn line in the flags and the paired lamps lead back up.
 for(let s of [-1,1]){
    const x=mid+s*.327
    for(const z of [.096,.563]){
       line('oldGold',pt(x,z,.158),pt(x,z,.237),.018,.008)
       tint('honeyGlass');W.oval(pt(x,z,.209),.021,.03,.021,0,1)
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
