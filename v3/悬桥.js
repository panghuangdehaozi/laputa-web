import {v,polar,PI,TAU,rng,sin,cos,min,max,lerp,abs,hypot,facade} from '../v2/造型.js'
import {rose} from '../v2/风向盘.js'
import {padU,padV,padY,watchSteps,causeway as az,outpost as C,smooth,crest as top,knoll as slope,stairsCut as scar,springCut as drain,towerAxis,openGrass,missingTile} from './水系.js'
import {lookout,towerWindow} from './望云室.js'
import {ivy,rushes} from './野岸.js'
import {flagstone,splitColumn} from './残石.js'
const sx=sin(az),cz=cos(az)
const point=(r,u,y)=>v(sx*r+cz*u,y,cz*r-sx*u)
const local=(u,z,y)=>point(C+z,u,y)
export const bridgeY=t=>32.057+.459*smooth(t)+.153*sin(t*PI)
const start=33.125,end=C-2.78
const block=(R)=>R()<.67?'walkstone':R()<.48?'paver':'facing'

// The arch springs well below the walking deck. Individual cut stones
// follow the changing slope, so the feet never cross an invisible ramp.
function bridge(W,R){
 const {tint,put,skin}=W
 const at=(t,u,h=0)=>point(lerp(start,end,t),u,bridgeY(t)+h)
 const haunch=t=>.221+1.783*(1-Math.sqrt(max(0,4*t*(1-t))))
 W.group('span','西南 · 绕根长桥','stone')
 const profile=[],sides=[[],[]]
 for(let k=0;k<=68;k++){
    const t=k/68,H=haunch(t),w=.336+.087*Math.pow(2*t-1,6)
    profile.push([[-w,-.011],[w,-.011],[w,-H+.036],[w-.026,-H],[-w+.026,-H],[-w,-H+.036]].map(([u,h])=>at(t,u,h)))
    for(let j=0;j<2;j++){
       const s=j===0?1:-1
       sides[j].push([at(t,s*w,-H+.139),at(t,s*(w+.022),-H+.139),
         at(t,s*(w+.022),-H+.012),at(t,s*(w-.009),-H-.009)])
    }
 }
 put(skin(profile))
 tint('facing')
 sides.forEach(rows=>put(skin(rows)))
 // Wide, worn cap stones belong to the course underneath. Break a
 // few along the grain, keeping the weathering tied to each bevel.
 const chips=rng(211421),base=rng(17235)
 const n=55,span=end-start
 let t=0
 for(let i=0;i<n;i++){
    const b=i===n-1?1:(i+1+base(-.184,.181))/n
    const w=.378+.065*Math.pow(t+b-1,6)
    const l=-w-base(-.011,.036),r=w+base(-.009,.033)
    const slab=(left,right)=>{
       tint(chips()<.36?'honeyStone':'facing')
       const lift=chips(-.0014,.0027),u=(left+right)/2,z=(t+b)/2
       const halfX=(right-left)*.5-.0012,halfZ=(b-t)*.5*span-.0012
       const loops=[[],[],[],[]],verts=[...at(z,u,lift).toArray()],tri=[]
       for(const [x,y] of [[1,1],[1,-1],[-1,-1],[-1,1]]){
          const cut=chips(.005,.039),chip=chips(.005,.034)
          const bevel=chips(.0028,.0096)
          for(let j=0;j<2;j++){
             const short=(x*y===1)===(j===0)
             const a=x*(halfX-(short?cut:0)),d=y*(halfZ-(short?0:chip))
             const point=(e,h)=>at(z+(d-e*y)/span,u+a-e*x,lift+h)
             loops[0].push(point(.003,-.158))
             loops[1].push(point(0,-.022))
             loops[2].push(point(0,-bevel))
             const top=point(bevel,-chips(.0004,.0017))
             const k=loops[3].length
             loops[3].push(top)
             verts.push(...top.toArray())
             tri.push(0,k+1,(k+1)%8+1)
          }
       }
       put(skin(loops))
       put(W.raw(verts,tri))
    }
    const split=base(-.153,.158)
    if(i%6===1||i%8===4)slab(l,r)
    else if(i%5===2||i%9===3){
       const a=base(-.212,-.063),b=base(.054,.194)
       slab(l,a);slab(a,b);slab(b,r)
    }else{slab(l,split);slab(split,r)}
    t=b
 }
 // Tufts catch on the windward lip in small groups, well outside the
 // footprint of a runner. Moss darkens the joints where they take root.
 const growth=rng(3826),plant=rushes(W,21734)
 for(const [s,t,length] of [[-1,.02,.54],[1,.09,.37],[1,.15,.29],[-1,.236,.21],
    [1,.29,.31],[-1,.427,.44],[-1,.468,.29],[1,.577,.772],[-1,.734,.229],
    [1,.835,.54],[-1,.902,.39],[-1,.947,.72],[1,.966,.274]]){
    // The hedge generator would grow full-sized shrubs on these tiny
    // moss pads. Treat them as low green mortar instead.
    tint('grout')
    for(let i=0;i<length*36;i++){
       const u=growth(-1,1),f=t+u*length/span
       const x=s*(.344+.052*Math.pow(2*f-1,6)+growth(-.049,.034))
       const size=growth(.032,.083)*(1.-.531*abs(u))
       const p=at(f,x,-.0063)
       W.oval(p,size*.87,size*.265,size*1.27,az+growth(-.41,.41),1)
       if(growth()<.613){
          p.y+=.128*size
          plant.spray(p,growth(.4,1.1)*size,growth()<.126)
       }
    }
 }
 plant.finish()
 // Old roots pass alternately under the soffit and over the outer
 // stones. Keep the middle of the narrow crossing open.
 tint('bark')
 for(const [s,shift,n,thick] of [[-1,-.029,1.54,.074],[1,.34,1.267,.049],[-1,.423,2.21,.039]]){
    const path=[],radii=[]
    for(let k=0;k<=42;k++){
       const t=k/42,a=TAU*(t*n+shift),q=.5+.5*cos(a)
       const edge=.27+.214*sin(a)**2+.041*cos(a+2*t)
       const y=lerp(-haunch(t)-.056,.021,q)
       path.push(at(t,s*edge,y))
       radii.push(thick*(1-.76*t)*(.89+.18*sin(t*23)))
    }
    W.sweep(path,radii,9,88,.086)
 }
 for(const [t,s] of [[.074,-1],[.143,1],[.298,1],[.579,-1],[.836,1],[.957,-1]]){
    const k=at(t,s*.415,-.04)
    vine(W,k,az+s*PI/2,R(.487,1.421),R)
 }
}

function vine(W,p,theta,H,R){
 const shoots=H>2?5:3
 for(let j=0;j<shoots;j++){
    const h=H*(j===0?1:R(.241,.956)),side=R(-.106,.106)
    const spot=t=>{
       const a=side+.039*sin(t*5+j)+.069*t*cos(7*t+theta)
       const b=.031+.064*t+.036*sin(t*7)
       return v(p.x+cos(theta)*a+sin(theta)*b,p.y-t*h,p.z-sin(theta)*a+cos(theta)*b)
    }
    W.tint('twigs')
    W.sweep([0,.3,.67,1].map(spot),[.013,.011,.007,.003],4,9)
    W.tint('bush')
    const m=Math.ceil(h*13)
    for(let i=0;i<m;i++){
       const t=i/m,size=R(.037,.118)*(1.-.69*t)
       const a=spot(t)
       a.x+=R(-.04,.038);a.z+=R(-.03,.031)
       W.oval(a,size,size*1.06,size*.78,R(0,TAU),0)
    }
 }
}

function foundations(W,R){
 const {cyl,beam,tint,put,skin}=W
 // Set the feet on the outer ring. The principal pedestrian route and
 // the old bell are on the inland side, below the sprung stone vault.
 W.group('watch','临云塔 · 外侧墙墩','stone')
 const axis=point(48.116,-1.198,0)
 const p=(a,y,r)=>polar(r,a,y,axis.x,axis.z)
 const centre=local(0,0,0)
 const corbel=(r,y,f,delta=0)=>Array.from({length:70},(_,i)=>{
    const a=i*TAU/70
    return polar(r+delta*(.58*cos(a*9)+.35*cos(a*14)),a,y,
        lerp(axis.x,centre.x,f),lerp(axis.z,centre.z,f))
 })
 put(skin([corbel(.884,11.96,0),corbel(.97,12.1,0),corbel(.979,13.96,0),
    corbel(1.13,14.69,.12),corbel(1.23,14.871,.16),corbel(1.611,15.32,.344),
    corbel(2.398,15.863,.631,.12),corbel(2.864,16.11,.992,.173),
    corbel(2.966,16.681,1,.169),corbel(3.02,17.024,1)]))
 for(const s of [-1,1]){
    const a=az+s*PI*.48
    beam(p(a,12.27,.717),p(a,15.66,1.144),.356,.495,9)
 }
 for(let i=0;i<17;i++){
    const a=az+TAU*i/17,point=(r,y)=>polar(r,a,y,centre.x,centre.z)
    if(i>4&&i<15)continue
    tint(i%3?'flint':'facing')
    const w=R(.249,.517),height=R(11.778,15.914)
    const a0=point(2.411,height),b=point(2.783,17.316)
    beam(a0,b,w*.46,w,7)
    beam(a0,point(1.57,16.507),w*.46,w*1.152,7)
    if(i%2===0)vine(W,point(2.752,15.193),a,R(2.184,4.588),R)
 }
 // A dark secondary skin behind the tall hewn blocks and deep slits.
 tint('recess')
 cyl(local(0,0,24.045),2.901,2.829,15.924,72)
 // A storm broke away the projecting sill of the old watch galleries.
 // The surviving voussoirs and the weeds in the drains follow joints in
 // the great blocks. Keep the three true lookout openings clear above.
 const scars=rng(23817),stone=(r,a,y)=>polar(r,a,y,centre.x,centre.z)
 const exposed=(i,j,a,s,base,slot)=>{
    if(j===4&&i>=1&&i<=3)return
    if(slot){
       const [,,wide,tall]=slot
       for(const side of [-1,1]){
          tint('facing')
          const u=a+side*(wide*.5+.023)/s
          W.box(stone(s,u,base+tall*.47),.051,tall*.964,.082,u)
       }
       for(let m=0;m<7;m++){
          const b=(m+.5)*PI/7
          const u=a+(wide*.5+.021)*cos(b)/s
          const q=stone(s+.014,u,base+tall-.094+.117*sin(b))
          tint(m===3?'walkstone':'facing')
          W.box(q,.057,.066,.072,u)
       }
    }
    if(j<1||!(sin(i*.796+j*.723)>.59||j===3&&slot))return
    const b=a+scars(-.064,.014),r=s+scars(.027,.058),length=scars(.047,.126)
    tint(scars()<.5?'flint':'stone')
    W.arc(r-.081,.213,b-length,b+length,base-.177,base-.07,5,centre)
    tint('facing')
    W.arc(r-.031,.17,b-length-.006,b+length+.004,base-.083,base-.043,5,centre)
    const t=b+length*.683
    tint('bush')
    for(let k=0;k<7;k++){
       const u=b+length*scars(-.91,.74)
       W.oval(stone(r,u,base-.026),scars(.052,.163),scars(.027,.082),.072,u,0)
    }
    vine(W,stone(r-.029,t,base-.049),t,scars(.389,1.839),scars)
 }
 const base=[16.008,19.377,22.963,26.157,29.847,32.406]
 const radius=y=>2.977+.137*smooth((y-15.99)*.071)
 const layers=base.map((y,l)=>Array.from({length:32},(_,i)=>
    y+(l===0?R(-.39,.21):l===5?R(-.04,.021):R(-.694,.696))))
 for(let i=0;i<32;i++){
    const a=az+(i+.5)*TAU/32,step=TAU/32
    for(let j=0;j<5;j++){
       const window=j===4&&i>=1&&i<=3
       const low=layers[j][i],H=(window?top-.026:layers[j+1][i])-low
       const s=radius(low)+R(-.049,.041)
       const opening=(j===2&&i%4===1)||(j===4&&(i+8)%7===3)||(j===1&&(i+4)%6===3)
       const h=Math.min(H*.43,R(.268,.539))
       const slots=window?[towerWindow(i,low)]:opening?[[0,H*.409,.148,h,1,.021]]:[]
       tint((i+3*j)%7<4?'facing':R()<.637?'flint':'stone')
       put(facade(W,s-.1,step-.00144,.006,H-.007,.2,slots),local(0,0,low),a)
       exposed(i,j,a,s,low+(opening?H*.409:.019),opening?slots[0]:null)
       if(opening){
          tint('facing')
          const q=polar(s,a,low+H*.409-.031,centre.x,centre.z)
          W.box(q,.253,.063,.167,a)
       }
    }
 }
 // Long runnels of worn stone and occasional sites of vegetation.
 for(const [i,theta] of [1.87,-.97,.118,-2.154,3.236,.941,2.621,-.412].entries()){
    const a=theta+az
    const at=(r,y)=>polar(r,a,y,centre.x,centre.z)
    tint(i%3===0?'flint':'facing')
    const h=R(17.561,22.24)
    W.box(at(3.039,(h+31.34)*.5),R(.154,.334),31.34-h,.227,a)
    const x=at(3.142,32.46)
    vine(W,x,a,R(2.6,6.73),R)
    if(i%2){
       tint('bark')
       const root=[at(3.089,32.46),at(3.236,31.036),at(3.197,29.557),at(3.24,26.184),at(3.279,22.63),at(3.251,18.864)]
       for(const [k,q] of root.entries())q.addScaledVector(v(cos(a),0,-sin(a)),.31*sin(k*1.812))
       W.sweep(root,[.142,.137,.091,.081,.042,.011],10,42,.18)
       vine(W,at(3.218,25.174),a,R(1.74,5.31),R)
    }
 }
}

// The observatory's orrery is repeated in miniature above the two
// newel stones. Both lamps sit on the cheeks, outside the walk strip.
function starLamps(W,plant){
 const {tint,lathe,cyl,beam,oval}=W
 const {u,z}=watchSteps
 const R=rng(49102)
 for(const side of [-1,1]){
    const x=u+.489*side,t=z+.045
    // The left lamp must clear the folded wing from the arrival path.
    const lift=side<0?.069:.028
    const foot=(h,dx=0,dz=0)=>local(x+dx,t+dz,top+h)
    const p=(h,dx=0,dz=0)=>foot(h+lift,dx,dz)
    tint('facing')
    lathe(foot(0),[[.098,.016],[.096,.052],[.075,.063],[.073,.086+lift],[.057,.102+lift],[0,.102+lift]],12)
    tint('patina')
    lathe(p(0),[[.065,.087],[.065,.111],[.036,.128],[.023,.157],[.028,.179],[.05,.186],[.05,.195],[0,.195]],12)
    tint('oldGold')
    cyl(foot(.055),.092,.093,.006,16)
    for(const [h,r] of [[.108,.068],[.176,.031],[.19,.054]])cyl(p(h),r,r+.001,.006,16)
    for(let i=0;i<8;i++){
       const a=i*PI/4
       beam(p(.11,.052*sin(a),.052*cos(a)),p(.157,.024*sin(a),.024*cos(a)),.004,.0017,5)
    }
    const ring=(a,r,q=0)=>p(.268+r*cos(a),r*sin(a)*cos(q),r*sin(a)*sin(q))
    for(const q of [.21*side,1.38*side]){
       tint(abs(q)<1?'oldGold':'patina')
       const r=abs(q)<1?.081:.069
       for(let j=0;j<32;j++)beam(ring(j*PI/16,r,q),ring((j+1)*PI/16,r,q),.0048,.0048,6)
    }
    tint('oldGold')
    for(let j=0;j<8;j++){
       const a=j*PI/4
       beam(ring(a,.08,side*.21),ring(a,j%2?.091:.106,side*.21),j%2?.006:.011,.0009,6)
    }
    for(const k of [-1,1]){
       beam(p(.268+k*.067),p(.268+k*.031),.004,.014,8)
       cyl(p(.268+k*.03),.019,.019,.007,12)
    }
    tint('honeyGlass')
    oval(p(.268),.028,.037,.028,0,2)
    tint('celeste')
    oval(p(.15,0,.028),.009,.013,.007,0,1)
    for(let j=0;j<(side<0?4:9);j++){
       const a=R(0,TAU)
       plant.spray(foot(.028,.098*sin(a),.098*cos(a)),R(.015,.049),false)
    }
 }
 // A shallow brass star sunk into the flag at the head of the stair.
 for(let j=0;j<8;j++){
    const a=j*PI/4,r=j%2?.036:.061
    const pin=k=>local(u+k*sin(a),-2.107+k*cos(a),top+.0096)
    tint('oldGold')
    beam(pin(.004),pin(r),.005,.0006,5)
 }
}

function crown(W,R){
 const {put,tint,skin,box}=W,center=local(0,0,top)
 const plant=rushes(W,40827,true),sprig=rng(61509)
 // A small landing with a cut stair, a partly exposed grating and a
 // solitary broken pier. Keep the view out over the clouds unobstructed.
 const angular=196
 const rim=a=>3.123+.033*sin(a*3)+.023*cos(a*16)+.019*sin(a*33)+.031*sin(4.07*a)
 const ring=(r,drop=0,wear=0)=>Array.from({length:angular},(_,i)=>{
    const a=i*TAU/angular,u=sin(a)*rim(a)*r,z=cos(a)*rim(a)*r
    let y=slope(u,z)+drop-wear*(.5+.261*sin(17*a)+.161*cos(41*a)-.078*cos(8*a))
    if(scar(u,z)<.039)y=31.898
    if(a>=.16&&a<=.82&&r>.952)y=max(top-.059,y)
    if(drain(u,z)<.132)y=32.261
    return local(u,z,y)
 })
 W.group('grassTower','临云塔 · 花草与残碑','lawn')
 const rows=Array.from({length:43},(_,i)=>ring(i/42))
 // The turf wears away down to the coping, with the longer tongues
 // hanging below shaded pockets. The stone underneath remains solid.
 const lip=ring(.997,-.028,.096)
 rows.push(ring(1.003,-.011,.023),lip)
 // Cut away the stair opening. Pulling the lawn down under the treads
 // would drop a nearly vertical sheet of grass across the lower door.
 const sod=skin(rows,true),face=sod.index.array,keep=[]
 const lawn=sod.attributes.position
 for(let j=0;j<face.length;j+=3){
    const a=face[j],b=face[j+1],c=face[j+2]
    if(min(lawn.getY(a),lawn.getY(b),lawn.getY(c))>31.91)keep.push(a,b,c)
 }
 sod.setIndex(keep)
 sod.computeVertexNormals()
 put(sod)
 tint('facing')
 put(skin([lip,ring(.989,-.139,.058),ring(.966,-.266)],true))
 const rimCourse=(radius,h)=>Array.from({length:128},(_,j)=>{
    const a=j*TAU/128
    return local(radius*sin(a),radius*cos(a),top+(a>.15&&a<.85?max(h,-.078):h))
 })
 put(skin([rimCourse(2.836,-.393),rimCourse(3.076,-.249),rimCourse(3.089,-.176),rimCourse(3.028,-.119)]))
 const fringe=rng(39234)
 for(let i=0;i<67;i++){
    const a=i*TAU/67
    if(abs(a-PI)<.179||sin(a*9+.54)+cos(a*5)+.641*sin(a*21)<.19)continue
    for(let j=0;j<5;j++){
       const b=a+fringe(-.064,.069),r=rim(b)+fringe(-.051,.003)
       const u=r*sin(b),z=r*cos(b)
       plant.spray(local(u,z,slope(u,z)-.016),fringe(.031,.117),fringe()<.079)
    }
 }
 const stone=(x,z,y,w,h,d,angle=0)=>box(local(x,z,y),w,h,d,az+angle)
 // Seat the wind rose on a shallow stone drum alongside the path.
 const pad=local(padU,padV,padY)
 tint('walkstone')
 W.lathe(pad,[[.427,-.124],[.413,-.056],[.389,-.034],[.386,-.009],[.365,0],[0,0]],52)
 rose(W,pad.x,pad.z,[az+PI,az-.62],padY)
 const weather=rng(65172)
 const overhang=rushes(W,345716)
 // Carry the last tread under the doorway into the watch room.
 for(let j=0;j<watchSteps.n;j++){
    const y=top-j*watchSteps.rise,z=watchSteps.z+watchSteps.pitch*j
    tint(block(R))
    stone(watchSteps.u,z,y-.109,.747,.211,watchSteps.pitch+.002)
    // A narrow rolled nose catches sunlight. Keep the inner walking
    // surface level even where a corner of the nosing has broken away.
    const u=watchSteps.u,t=watchSteps.pitch*.5
    const run=[-.368,-.316,weather(-.289,-.094),weather(.09,.261),.303,.366]
    const profile=[[-t-.001,0],[t-.006,0],[t+.0017,-.0027],[t+.002,-.0053],[t,-.0075]]
    put(skin(profile.map(([d,h],i)=>run.map(x=>local(u+x,z+d+(i?weather(-.003,.0006):0),y+h))),true,false))
    if(j%3===1){
       const k=j%2?1:-1
       overhang.spray(local(u+.345*k,z+.016,y-.003),weather(.009,.031),false)
    }
 }
 tint('facing')
 stone(1.286,.166,top-.559,.76,.206,.687)
 for(const s of [-1,1]){
    const x=watchSteps.u+s*.47
    tint('facing')
    stone(x,-.898,top-.279,.226,.602,2.412)
    for(let i=0;i<8;i++){
       const z=-1.95+.30*i
       tint(i%3?'oldPaving':'facing')
       flagstone(W,local(x,z,top+weather(.027,.037)),.243,.298,az,weather)
       if(i===0||i===7||weather()<.27)continue
       const side=watchSteps.u+s*.35
       const tip=z+weather(-.082,.081)
       overhang.mallow(local(x-.075*s,tip,top+.027),weather(-1,1),.053,false,.61)
       // Only thin trailers droop over the ledge, rooted in its joint.
       for(let k=0;k<4;k++){
          const len=weather(.039,.126),q=tip+weather(-.052,.035)
          let a=local(side+.049*s,q,top+.035)
          for(let j=0;j<=6;j++){
             const t=j/6
             const b=local(side-s*.004*sin(t*2.61),q+.011*sin(k+t*4),top+.034-len*t)
             tint('twigs')
             W.beam(a,b,.00135,.00119,5)
             overhang.ivyLeaf(b,az-PI*.5*s+weather(-.36,.36),(.005+len*.061)*(1.2-.5*t),(j+k)%2?1:-1)
             a=b
          }
       }
    }
 }
 tint('facing')
 stone(1.286,-2.106,top-.11,1.101,.239,.16)
 stone(1.286,.315,top-.043,1.164,.146,.267)
 const edging=rushes(W,943808,true)
 starLamps(W,edging)
 edging.finish()
 tint('recess')
 stone(-1.399,-.731,top-.223,.84,.078,1.508)
 tint('oldPaving')
 for(const s of [-1,1]){
    stone(-1.399+s*.409,-.731,top-.111,.201,.252,1.391)
    stone(-1.399,-.731+s*.687,top-.111,.987,.252,.136)
 }
 tint('patina')
 for(let k=0;k<11;k++)stone(-1.399,-1.28+.111*k,top-.031,.623,.041,.032)
 for(const s of [-1,1])stone(-1.399+s*.196,-.731,top-.054,.026,.044,1.229)
 for(let j=0;j<16;j++){
    const z=-2.868+j*.282
    const axis=towerAxis(z),joint=R(-.109,.105)
    for(const s of [-1,1]){
       const missing=missingTile(j,s)
       const w=.312-s*joint+R(-.014,.012)
       const x=axis+joint+w*s*.5,h=slope(x,z)
       if(!missing){
          tint(R()<.141?'walkstone':'paver')
          flagstone(W,local(x,z,h+R(.008,.018)),w,R(.249,.276),az+R(-.027,.036),R)
          for(let i=0;i<8;i++){
             const a=i<5?x+w*weather(-.49,.49):axis+joint+weather(-.006,.006)
             const b=z+(i<5?weather(.131,.144):weather(-.139,.139))
             const size=weather(.008,.021)
             overhang.spray(local(a,b,slope(a,b)-.002),size,false)
          }
       }
       if(missing){
          for(let k=0;k<42;k++){
             const a=x+weather(-.48,.48)*w,b=z+weather(-.15,.15)
             overhang.spray(local(a,b,slope(a,b)-.004),weather(.009,.03),false)
          }
       }
       if(missing||R()<.25){
          const l=missing?x:axis+s*R(.345,.403)
          plant.spray(local(l,z,slope(l,z)-.004),sprig(.031,.062),R()<.19)
       }
    }
 }
 // The exposed corners of the column plinth are at eye height from
 // the flower path. Break the ledges into staggered, chipped dressings
 // on a continuous stone core so the two old levels remain walkable.
 const plinth=rng(14745)
 for(const [x,z,lo,hi,division] of [[.538,.55,-.019,.153,-.13],[.418,.44,.127,.279,.083]]){
    tint('facing')
    stone(-.686,1.66,top+(lo+hi)/2,2*x-.071,hi-lo-.017,2*z-.069)
    for(const [left,right] of [[-x,division],[division,x]])for(const [near,far] of [[-z,-division],[-division,z]]){
       const outline=[]
       for(const [u,d] of [[right,far],[right,near],[left,near],[left,far]]){
          const a=right===u?1:-1,b=far===d?1:-1
          const chip=plinth(.013,.05)
          for(const j of [a===b,a!==b]){
             const U=u-a*(j?chip:.0007),D=d-b*(j?.0007:chip)
             outline.push([U,D,a,b,plinth(.006,.024),plinth(.005,.026)])
          }
       }
       const rows=[[lo,.014],[lo+.018,0],[hi-.022,.002],[hi,.017]].map(([h,r],i)=>
          outline.map(([u,d,a,b,c,t])=>local(u-.686-a*(i===3?c:r),d+1.66-b*(i===3?c:r),top+h+(i===2?.012-t:0))))
       tint(plinth()>.26?'walkstone':'facing')
       put(skin(rows))
       const cap=[...local((left+right)/2-.686,(near+far)/2+1.66,top+hi).toArray()],ids=[]
       for(const [i,p] of rows[3].entries()){
          cap.push(...p.toArray())
          ids.push(0,i+1,(i+1)%8+1)
       }
       put(W.raw(cap,ids))
    }
    for(let i=0;i<12;i++){
       const u=plinth(-x+.068,x-.02),sprout=local(-.686+u,1.66-z+.013,top+hi-.009)
       if(abs(u-division)>.165&&i%3!==1)continue
       const angle=az+PI,trail=[sprout],length=plinth(.08,.242)
       overhang.spray(sprout,plinth(.037,.105),i===1)
       for(let j=1;j<=7;j++){
          const t=j/7
          const leaf=local(-.686+u+.036*sin(i+6*t),1.66-z-.006-.011*cos(2*t),top+hi+.009-length*t)
          if(leaf.y<top+.014||hi>.2&&leaf.y<top+.163)break
          trail.push(leaf)
          overhang.ivyLeaf(leaf,angle+plinth(-.37,.37),plinth(.014,.033)*(1.1-.59*t),j%2?1:-1)
       }
       tint('twigs')
       if(trail.length>1)W.sweep(trail,[.0034,.002,.0006],4,trail.length*2)
    }
 }
 tint('facing')
 const stump=local(-.686,1.66,top+.265)
 W.lathe(stump,[[.346,0],[.339,.132],[.276,.177],[.262,.283],[.289,.309],[.271,.346],[.237,.39],[.224,1.081]],16)
 splitColumn(W,stump,.225,1.06,1.393,.64,R)
 W.lathe(stump,[[.222,.757],[.24,.771],[.243,.789],[.242,.814],[.221,.826]],20)
 ivy(W,stump,az+1.64,1.266,.238,plant,sprig)
 for(let j=0;j<11;j++){
    const a=j*2.411,r=R(.019,.149)
    const p=polar(r,a,stump.y+1.382+.439*r*sin(a+.64),stump.x,stump.z)
    tint('bush');W.oval(p,.096,.054,.085,a,1)
    if(j%2)plant.spray(p,sprig(.075,.132),j===5)
 }
 // Behind the broken top stones a darker, continuous bond course
 // masks the daylight that used to escape between rectangular blocks.
 const worn=rng(80528),foot=(r,a,y)=>polar(r,a,top+y,center.x,center.z)
 const ridges=Array.from({length:10},(_,k)=>max(.118,R(.093,.286)+.116*sin(k*.44)))
 for(let k=0;k<10;k++){
    const a=az+.231+.175*k,h=ridges[k]
    tint(k%3?'flint':'facing')
    W.arc(2.813,.207,a-.0874,a+.0874,top-.085,top+h-.029,6,center)
    if(k){
       tint('stone')
       W.arc(2.814,.173,a-.129,a-.032,top-.056,top+min(ridges[k-1],h)-.022,5,center)
    }
    tint(k%4?'facing':'walkstone')
    flagstone(W,foot(2.816,a,h+.017),.479,.252,a,worn)
    if(k%3!==0){
       // These rosettes grow from the soil at the foot of the wall.
       // A separate small trail roots on the chipped top edge.
       const b=a-.061,x=2.687*sin(b-az),z=2.687*cos(b-az)
       plant.spray(local(x,z,slope(x,z)-.01),sprig(.079,.176))
       tint('bush')
       W.oval(foot(2.723,b,h+.002),.086,.038,.068,a,1)
       for(let i=0;i<5;i++)overhang.spray(foot(worn(2.695,2.736),b+worn(-.017,.024),h+.017),worn(.016,.051),false)
       tint('twigs')
       const trail=[0,1,2,3,4].map(j=>foot(j?2.681:2.718,b+.007*j,h+.021-.033*j))
       W.sweep(trail,[.006,.005,.004,.003,.002],4,8)
       for(let j=1;j<5;j++)overhang.ivyLeaf(trail[j],a+PI,worn(.024,.044),j%2?1:-1)
    }
 }
 // Water follows the runnel into the stair corner. Only the dampest
 // joints carry a broad leaf; open grass remains in front of the view.
 for(const [x,z,spread,h] of [[-1.78,-1.46,.21,.13],[-1.79,-1.14,.221,.124],
    [-1.041,-.268,.196,.161],[-1.34,-.108,.245,.098],[.869,.324,.26,.184],
    [1.889,-1.872,.271,.115],[1.661,-1.426,.201,.103],[1.799,.18,.331,.167],
    [-.99,1.151,.452,.19],[-.173,1.677,.294,.165],[1.623,2.041,.542,.171],
    [-2.638,.619,.439,.144],[-2.417,-1.74,.313,.164]]){
    for(let k=0;k<9;k++){
       const d=sprig(.13,1)*spread,a=k*2.416,t=z+d*sin(a)
       const l=sprig(.49,1.16)*h
       let u=x+d*cos(a)
       const ledge=scar(u,t)<.256
       if(ledge){
          const s=Math.sign(x-watchSteps.u)
          u=watchSteps.u+s*max(abs(u-watchSteps.u),.377+1.16*l)
       }
       const p=local(u,t,slope(u,t)-.017)
       if(ledge&&scar(u,t)<.221)p.y=top+.023
       else if(drain(u,t)<.129)p.y=top+.01
       tint('bush')
       // The turf above the vault is thin. Flatten the underside rather
       // than allowing a mound through the ceiling of the room below.
       const height=ledge?l*.223:t>.22&&u>.27?max(.006,min(l*.561,p.y-(top-.062))):l*.561
       W.oval(p,l,height,l*.86,az+a,1)
       p.y+=height*.56
       plant.spray(p,l,k%3===0)
    }
 }
 // A fallen fragment of the upper ring catches the late light.
 const rubble=[[-.94,.825,.29,.443,.253],[-1.359,1.113,-.617,.382,.338],
    [-1.677,1.47,.544,.221,.263],[1.841,.613,-.971,.521,.274],[2.044,1.017,.239,.398,.33]]
 for(const [x,z,a,w,d] of rubble){
    tint(block(R))
    flagstone(W,local(x,z,slope(x,z)+R(.051,.087)),w,d,az+a,R)
 }
 for(let j=0;j<7;j++){
    const a=R(0,TAU),p=polar(.297,a,stump.y+R(.064,.343),stump.x,stump.z)
    tint('bush');W.oval(p,R(.086,.238),R(.117,.286),.12,a,1)
 }
 // Prostrate flowers occur in windblown patches, with smaller single
 // heads in the short grass. Build them as a single mesh per pigment.
 for(let i=0;i<2606;i++){
    const a=R(0,TAU),r=3.043*Math.sqrt(R()),x=r*sin(a),z=r*cos(a)
    if(!openGrass(x,z,.044))continue
    if(rubble.some(([u,t,,w,d])=>hypot(x-u,z-t)<.54*hypot(w,d)))continue
    const density=sin(x*4.52+z*2.13)+cos(z*5.09-x*2.548)+R(-1,1)
    if(density<.184)continue
    const p=local(x,z,slope(x,z)-.006)
    const length=R(.036,.081),drift=R(.004,.026),w=R(.006,.016)
    const tip=polar(drift,a+.576,p.y+length,p.x,p.z)
    plant.windflower(p,tip,a,w)
 }
 overhang.finish()
 plant.finish()
}

export function cloudTower(W){
 bridge(W,rng(59945))
 foundations(W,rng(915731))
 crown(W,rng(123713))
 lookout(W,local)
}
