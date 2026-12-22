import {D,PI,TAU,sin,cos,polar,v,rng} from './造型.js'

// The east bay is a blind reveal between the two pedestrian portals.
// All the stonework stays inside the original recess of the arcade.
export const windBay=48
// The escapement and the rear gears turn about absolute axes, just as
// the western calendar does. Each pair shares a pitch and tooth velocity.
const rate=TAU/60
const centre=polar(30.439,windBay*D,3.223),normal=polar(1,windBay*D,0)
const bearings=[
   [-1.261,-1.021,21,.181],[1.358,-1.004,24,.171],[.641,-1.312,12,.171],
   [-1.214,1.082,21,.179],[.912,1.424,24,.181],[1.69,1.37,12,.181]
]
const pairAngle=j=>{
   const [X,Y]=bearings[j-1],[x,y]=bearings[j]
   return Math.atan2(x-X,y-Y)
}
function home(j){
   if(j%3===2)return pairAngle(j)+PI+PI/bearings[j][2]
   if(j%3===1)return pairAngle(j+1)
   return Math.atan2(bearings[j][0],bearings[j][1])
}
export function winding(root){
   const components=[]
   function add(name,pivot,speed,fall=0){
      const parts=root.children.filter(o=>o.userData.source===name)
      if(parts.length)components.push({parts,pivot,speed,fall})
   }
   for(const [j,[x,y,n]] of bearings.entries()){
      const hub=centre.clone().add(polar(x,windBay*D+PI/2,y))
      add('windRoseWheel'+j,hub,(j%3===2?-54:54)/n)
   }
   add('windRoseHand',centre,-1)
   for(const s of [-1,1])add('windBalance'+s,null,0,s)
   return t=>{
      const angle=rate*t+.00193*sin(TAU*t*2)
      for(const {parts,pivot,speed,fall} of components){
         for(const o of parts){
            if(fall)o.position.y=fall*.166*sin(t*.431)
            else{
               o.quaternion.setFromAxisAngle(normal,speed*angle)
               o.position.copy(pivot).applyQuaternion(o.quaternion).negate().add(pivot)
            }
         }
      }
   }
}
export function windRose(W){
 const fixed=()=>W.group('quay','下城 · 靠泊开口与门前平台','slab')
 const {beam,box,cyl,tint,oval,lathe,put,raw}=W
 const R=rng(46117),a=windBay*D,C=centre
 const P=(x,y,d)=>v(C.x+x*cos(a)+d*sin(a),C.y+y,C.z-x*sin(a)+d*cos(a))
 const br=(ink,p,q,r,u=r,n=7)=>{tint(ink);beam(p,q,r,u,n)}
 const rail=(ink,p,q,r,u=r,n=7)=>br(ink,P(...p),P(...q),r,u,n)
 const stone=(ink,x,y,d,w,h,b)=>{tint(ink);box(P(x,y,d),w,h,b,a)}
 const dot=(ink,x,y,d,r,h=r,b=r,n=1)=>{tint(ink);oval(P(x,y,d),r,h,b,a,n)}
 const radius=(t,r,z,x=0,y=0)=>P(x+sin(t)*r,y+cos(t)*r,z)
 function face(ink,points,inds){
    tint(ink)
    put(raw(points.flatMap(p=>p.toArray()),inds))
 }
 // A turned fillet with one bevel to catch the light and one in shadow.
 function mount(ink,x,y,r,d,w,b,N=48){
    const verts=[],ix=[]
    for(let j=0;j<N;j++){
       for(const [h,z] of [[r-w*.51,d-b*.25],[r-w*.39,d+b*.44],[r+w*.21,d+b*.5],[r+w*.521,d+b*.13],[r+w*.518,d-b*.75]])
          verts.push(radius(TAU*j/N,h,z,x,y))
       const k=j*5,t=((j+1)%N)*5
       for(let i=0;i<4;i++)ix.push(k+i,t+i,k+i+1,k+i+1,t+i,t+i+1)
    }
    face(ink,verts,ix)
 }
 const gear=(x,y,r,d,n,phase=0)=>{
    br('ropeIron',P(x,y,d-.13),P(x,y,d),r*.31,r*.27,16)
    mount('oldGold',x,y,r*.784,d,.16*r,.146*r,n*2)
    mount('patina',x,y,r*.622,d-.017,.14*r,.146*r,n*2)
    for(let j=0;j<n;j++){
       const t=phase+j*TAU/n,J=(w,l,z)=>radius(t+w,l*r,d+z,x,y)
       const w=1.357/n
       const ps=[]
       for(let z of [-r*.096,r*.052])ps.push(J(-w*1.231,.809,z),J(-w,1.,z),J(w,1.,z),J(w*1.231,.809,z))
       face(j%4?'oldGold':'moorRail',ps,[4,7,6,6,5,4,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3])
       if(j%3===0)br('moorRail',P(x,y,d),J(.243,.749,0),.055*r,.104*r,5)
    }
    br('orrery',P(x,y,d),P(x,y,d+.073),r*.245,r*.171,9)
 }
 // An uneven series of stone brackets carries the clock and its canopy.
 for(const s of [-1,1]){
    const x=s*2.069
    stone('dockSlate',x,.924,.04,.421,5.76,.416)
    stone('dockStone',x,-1.751,.143,.638,.457,.55)
    for(let j=0;j<11;j++){
       const t=j*.447-1.306
       stone(j===6||j===9?'saltGrey':'vault',x,t,.166,.434,.438,.274+R(-.024,.017))
    }
    for(const y of [-1.445,.893,2.875]){
       stone('harbour',x,y,.222,.608,.123,.443)
       stone('oldGold',x,y+.021,.446,.524,.046,.03)
       for(const u of [-1,1])dot('bronze',x+u*.183,y,.456,.027)
    }
    const pipes=[[.304,.037],[.217,.023],[.129,.019]]
    for(const [dx,r] of pipes){
       rail(dx===.217?'patina':'oldGold',[x-dx*s,-1.492,.373],[x-dx*s,3.557,.373],r)
    }
    // Down chains disappear into a pair of sliding pendants.
    W.group('windBalance'+s,'东廊 · 星盘秤锤','oldGold')
    for(let j=0;j<3;j++){
       const t=1.212+.135*j,h=(j*.226+1.94)+(s<0?.266:.067)
       const x=s*t,p=P(x,h,.281)
       rail('ropeIron',[x,h+.103,.28],[x,3.851,.28],.012)
       tint('oldGold');lathe(p,[[0,.139],[.052,.076],[.071,.031],[.067,-.116],[.029,-.192],[0,-.253]],9)
       tint('deckLamp');cyl(p.clone().add(v(0,-.03,0)),.072,.072,.054,9)
    }
    fixed()
 }
 for(const [r,y,H,h,d] of [[4.015,-1.895,.186,.369,.527],[3.993,-1.717,.177,.306,.509],[3.794,-1.592,.086,.347,.493]]){
    stone('dockSlate',0,y,h-.21,r,H,d)
 }
 for(let k=0;k<8;k++){
    const r=k*.187+.793
    for(const s of [-1,1])stone('ropeIron',r*s,2.17,.028,.061,2.909,.118)
 }
 // Sunburst ribs fan out from a separate, smaller oculus, high above
 // the brasswork. A dark slot is left between every pair of tiles.
 for(const [r,y,z,ink,w] of [[2.26,3.33,.081,'vault',.218],[2.03,3.33,.079,'patina',.078],[1.963,3.33,.1,'moorRail',.043]]){
    for(let j=0;j<24;j++){
       const pt=t=>P(r*cos(t),y+1.259*r*sin(t),z)
       br(ink,pt(j*PI/24),pt((j+1)*PI/24),w,w,6)
    }
 }
 for(let j=0;j<17;j++){
    const t=(j+1)*PI/18
    br(j%3===0?'bronze':'harbour',P(.482*cos(t),3.33+.503*sin(t),.12),P(1.977*cos(t),3.33+2.45*sin(t),.119),.019,.041)
 }
 mount('harbour',0,3.417,.541,.18,.13,.173)
 mount('orrery',0,3.417,.427,.199,.043,.076)
 dot('celeste',0,3.417,.15,.422,.446,.136,2)
 for(const [j,[x,y,n,d]] of bearings.entries()){
    W.group('windRoseWheel'+j,'东廊 · 星盘齿轮','oldGold')
    gear(x,y,.02386*n,d,n,home(j))
 }
 fixed()
 rail('harbour',[0,0,-.121],[0,0,.306],1.219,1.342,72)
 rail('gloom',[0,0,.306],[0,0,.362],1.29,1.193,72)
 for(const [r,d,w,b,ink] of [[1.326,.31,.124,.225,'oldGold'],[1.397,.304,.037,.231,'patina'],
     [1.222,.387,.047,.131,'orrery'],[1.195,.36,.025,.152,'honeyGlass'],[.953,.368,.042,.08,'moorRail'],
     [.693,.378,.019,.044,'patina'],[.472,.374,.011,.044,'orrery']])mount(ink,0,0,r,d,w,b,84)
 for(let k=0;k<72;k++){
    const t=k*TAU/72,large=k%6===0,mid=k%3===0
    br(large?'orrery':'patina',radius(t,large?.972:mid?1.042:1.113,.392),radius(t,1.167,.392),
       large?.037:mid?.013:.006,large?.024:.011,5)
    if(large){
       dot(k%18?'moorRail':'honeyGlass',1.344*sin(t),1.344*cos(t),.419,.047,.047,.054)
       const b=t+.207
       br('moorRail',radius(b,.273,.403),radius(b-.318,.947,.398),.008,.011)
    }
 }
 // Tiny constellations are picked out in worn enamel.
 for(let k=0;k<129;k++){
    const t=R(0,TAU),z=R(.246,.903),r=R(.004,.016)
    dot(k%9?'oldGold':'honeyGlass',z*sin(t),z*cos(t),.384,r,r,.013,0)
 }
 // Embossed feathers. The surface folds back into the dark at each tip.
 for(let s of [-1,1])for(let i=0;i<5;i++){
    const x=.203+i*.054,y=.093-i*.082
    const X=.91-i*.137,Y=.482-i*.221
    const f=(x,y,h)=>P(s*x,y,h)
    const A=f(x,y,.501),B=f(x+.226,y+.147,.518),C=f(X,Y,.493),
       E=f(x+.124,y-.067,.497),F=f(.38*x+.62*X,.376*y+.624*Y+.018,.587)
    face('patina',[A,B,C,E,F],[0,4,1,1,4,2,2,4,3,3,4,0])
    br('orrery',A,F,.039,.026,6)
    br('orrery',F,C,.026,.006,6)
 }
 W.group('windRoseHand','东廊 · 指针','orrery')
 for(const [t,r,w] of [[-.367,.899,.117],[PI-.367,.621,.087]]){
    const p=radius(t,r,.661),q=radius(t+.41,.302,.622),s=radius(t-.41,.302,.622)
    face('orrery',[P(0,0,.717),q,p,s],[0,1,2,0,2,3])
    br('moorRail',P(0,0,.598),p,w*.711,.005,7)
 }
 fixed()
 mount('oldGold',0,0,.248,.637,.128,.086)
 mount('deckLamp',0,0,.216,.686,.023,.058)
 dot('celeste',0,0,.639,.221,.268,.238,3)
 // Stepped cast iron porch and a row of recessed signal glasses.
 for(const [y,d,t,h,z] of [[2.75,.229,4.81,.171,.532],[2.867,.249,4.637,.134,.556],[2.996,.212,4.431,.14,.436]]){
    stone(y===2.867?'harbour':'pipe',0,y,d,t,h,z)
    stone('oldGold',0,y,d+z*.5,t-.069,.036,.031)
 }
 for(const s of [-1,1]){
    for(const y of [2.577,2.704]){
       rail('harbour',[s*2.23,y,.386],[s*2.23,y,.749],.059)
    }
    rail('bronze',[s*2.23,2.72,.737],[s*2.23,1.949,.737],.017)
    const p=P(s*2.23,1.839,.737)
    tint('honeyGlass');lathe(p,[[.037,.163],[.132,.074],[.128,-.057],[.063,-.118],[.036,-.252],[0,-.267]],9)
    tint('harbour');lathe(p,[[0,.255],[.086,.169],[.159,.104],[.19,.066],[.19,.038],[.117,.061]],9)
 }
}
