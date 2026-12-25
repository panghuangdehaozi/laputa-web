import * as T from 'three'
import {Nursery} from './苗圃.js'
import {D,rng,polar,PI,TAU,sin,cos,max,min,lerp,v} from './造型.js'
import {relief} from './草坡.js'
import {kerb,ponds,towers,pillars,inGarden} from './庭院.js'
import {freeLot,lots,lanes} from './地块.js'
import {streets,laneUnder,behindSteps} from './阶街.js'
import {waterway} from './水渠.js'
import {colored} from './彩绘.js'

export const groves=[
 ['willow',12.054,15.928,1.687,.824],['willow',18.888,-7.203,1.554,1.217],
 ['willow',23.058,17.24,1.093,-1.237],['birch',29.931,-3.13,1.615,-.823],
 ['birch',29.233,-2.041,1.204,-.746],['birch',5.84,16.316,1.663,2.818],
 ['birch',4.6,16.314,1.142,2.93],['apple',2.46,18.26,1.132,.93],
 ['pine',-9.44,25.163,1.417,1.22],['pine',-10.236,26.08,.982,.736],
 ['elm',-20.41,13.94,1.882,-1.12],['elm',-17.064,-19.469,2.174,-.441],
 ['elm',-.782,-23.706,1.054,.119],['birch',-23.42,-6.684,1.613,-2.27],
 ['birch',-22.932,-7.571,.954,1.731],['apple',-4.912,17.995,.923,.481],
 ['elm',9.102,26.377,1.926,.287],['apple',12.93,6.86,1.29,.825],
 ['pine',23.318,-18.482,1.236,.318],['pine',22.484,-19.614,1.04,.686],
 ['birch',27.677,9.64,1.239,.213],['elm',-13.901,11.378,1.238,.873],
 ['willow',16.918,-12.156,1.131,1.609],['elm',12.37,-25.377,1.533,-.967],
 ['apple',-27.9,8.914,1.158,-.727],['pine',-15.97,22.411,1.13,-.683]
]
const palettes=[0xe6ffda,0xddffc2,0xfffee1,0xbceabb,0x96baa3,0xd9ff9d,0xffebd7,0xbfe994,0x95d99a]
const safe=(x,z,r)=>!pillars.some(([a,b])=>Math.hypot(x-a,z-b)<r+.85)&&!towers.some(([a,b,w])=>Math.hypot(x-a,z-b)<r+w+.04)&&
 !ponds.some(([a,b,w])=>Math.hypot(x-a,z-b)<r+w+.558)&&Math.max(Math.abs(x-20.2)-2.051,Math.abs(z+14)-3.618)>r
export const stands=[]
 for(let [name,x,z,r,a] of groves){
    let q=v(x,32,z)
    if(kerb(x,z)<.19||!safe(x,z,r*.16)){
       let chosen=false
       for(let j=0;j<170;j++){
          const c=polar(.117+j*.0081,a+2.399*j,32,x,z)
          if(kerb(c.x,c.z)<.27||!safe(c.x,c.z,r*.191)||Math.hypot(c.x,c.z)>30.862)continue
          q=c;chosen=true;break
       }
       if(!chosen)continue
    }
    q.y+=relief(q.x,q.z)-.041
    if(waterway(q,r*.4))continue
    stands.push([name,q.x,q.z,r,a,q.y])
 }

// Teasels and briars in the open drains, low enough to keep doorways clear.
function border(S,p,az,q,blossom,Q){
 const own='evergreen'
 const h=q*Q(.371,.839),sign=Q()<.5?1:-1
 const blue=Q()<.336,dark=blue?0x2a7761:0x467640
 const young=blue?0x7dbb78:Q()<.471?0xb8cc5a:0x82b750
 const hue=blue?0xffebea:Q()<.42?0xffd645:0xfffbea
 for(let j=0;j<8;j++){
    const a=az+j*2.39997
    const u=q*Q(.18,.967),l=h*(1.182-.617*u/q)*Q(.624,1.176)
    const base=polar(.261*u,a,-.037).add(p)
    const knee=polar(.53*u,a,.627*l).add(p)
    const tip=polar(u,a+Q(-.134,.161),l).add(p)
    tip.x+=sign*.043*q
    S.tendril(own,[base,knee,tip],.019*q)
    if(j%2===1)S.frond(own,base,polar(.682,a,.657),q*.704,a-.269,.871,dark)
    const n=polar(.87,a,.65).normalize()
    if(j%2===0||Q()<.33)S.frond(own,knee,n,q*Q(.397,.679),a+.133,Q(.811,1.184),j%3?dark:young)
    const tangent=polar(1,a+PI/2,Q(-.141,.133))
    const cross=n.clone().cross(tangent).normalize()
    const w=Q(.516,.877)*q
    const angle=Q(-.671,.487)
    const r=tangent.clone().multiplyScalar(cos(angle)).addScaledVector(cross,sin(angle))
    const t=cross.clone().multiplyScalar(cos(angle)).addScaledVector(tangent,-sin(angle))
    S.patch(own,'spray',Q(0,16)|0,knee,r.multiplyScalar(w),t.multiplyScalar(w*.791),n,w*.537,blue?0xc2ecf2:0xffefa8,Q(.918,1.293),2,2,j%2===0)
    if(j%2===0||q>.189)S.frond(own,tip.clone().lerp(knee,.126),n,q*Q(.137,.426),a+.287,Q(.873,1.313),j%3?young:dark)
    if(blossom&&Q()<.62){
       const bud=tip.clone().add(polar(.039*q,a,.121*q))
       S.tendril(own,[tip,bud],.0049*q)
       S.bloom(bud,a,min(.023,.117*q)*Q(.659,1.17),hue,own)
    }
 }
}

export function orchard(root,S,doorstep,scrub=[]){
 const R=rng(4494382)
 const scale=.235
 const stock=new Nursery(),trees=[]
 const local=p=>p.clone().multiplyScalar(1/scale)
 const city=p=>p.clone().multiplyScalar(scale)
 stock.edge=(p,q,margin)=>{
    for(let j=1;j<=8;j++){
       const pt=city(p.clone().lerp(q,j/8))
       if(doorstep(pt,margin*scale)||!safe(pt.x,pt.z,margin*scale*.62))return max(.293,(j-1)/8)
    }
    return 1
 }
 const owner='arboretum'
 const B=colored(owner,'庭院与街畔 · 柳、榆、桦、松、果树')
 const P=(p,r,a,type)=>{stock.plant(local(p),r/scale,a,type);trees.push([p,r])}
 for(let [name,x,z,r,a,y] of stands){
    let q=v(x,y,z)
    if(!doorstep(q,.421))P(q,r,a,name)
 }
 // Stone courts retain trees at the ends of rows, not through their roofs.
 const streetTrees=[[45.467,-82.027,.82],[46.49,-87.402,.68],[45.071,-8.41,.721],
    [47.226,3.601,.618],[44.812,5.741,.77],[45.208,15.291,.749],
    [44.14,78.31,.943],[44.293,89.337,1.063],[44.906,115.882,.561],
    [45.478,121.96,.851],[44.215,127.19,.867],[43.847,130.152,1.141],
    [45.14,-152.111,.716],[44.983,-160.142,.782],[46.714,-103.21,.909],
    [45.55,-94.815,.91],[45.297,-69.403,.79],[46.14,-56.76,.583],
    [36.887,-20.064,.688],[37.318,-2.116,.927],[36.371,35.213,.709],
    [36.376,45.26,.777],[36.137,69.411,.866],[36.521,116.56,.841],
    [36.478,173.913,.986],[36.003,191.22,.749],[36.13,-121.143,1.01]]
 for(let [r,A,R0] of streetTrees){
    let h=r>40?12.48:23.49
    for(let j=0;j<30;j++){
       const q=r+(j?R(-.38,.38):0),a=A*D+(j?R(-.026,.026):0)
       const p=polar(q,a,h-.029)
       if(!freeLot(p,.394)||waterway(p,.58)||behindSteps(q,a,h,R0*.34)||laneUnder(q,a,h,.17)||doorstep(p,.69))continue
       if(trees.some(([t,r])=>t.distanceTo(p)<r*.713))continue
       const type=R()<.36?'birch':R()<.48?'elm':'apple'
       P(p,R0,a+R(-1.11,1.11),type)
       break
    }
 }
 // A single wind-bent elm grows from the earthen socket of the high stair.
 P(polar(42.494,-46.6895*D,14.701),1.373,-.25,'elm')
 // A planted seam where the raised street meets an older slab.
 const hedgeRand=rng(270317),hedges=new Nursery()
 for(let [n,[r,y,A,E,w,section]] of streets.entries()){
    let H=section[0]?.y??y
    const L=(E-A)*r*D
    for(let j=0;j<L*1.9;j++){
       const t=R(.05,.95),a=lerp(A,E,t)*D
       const side=R()<.47?-1:1,size=R(.064,.312)
       const z=r+side*(.5*w+R(.132,.271))
       const p=polar(z,a,H+.021)
       const band=sin(3.673*L*t)+.717*sin(1.877*t*L+1.39*n)
       if(band<-.11||!freeLot(p,size*.64)||doorstep(p,.3)||waterway(p,size))continue
       if(H===16.216&&z>46.63||H===15.393&&z>45.48)continue
       border(S,p,a,min(size,.251),R()<.47,hedgeRand)
       for(let k=0;k<13;k++){
          let P=polar(z+R(-.128,.129),a+R(-.207,.206)/r,H+.013)
          S.blade('gardens',P,R(0,TAU),R(.0018,.0052),R(.018,.072),R(.016,.045),R()<.41?0xacc148:0x73872b)
       }
    }
 }
 for(let [p,r] of trees){
    for(let j=0;j<12;j++){
       const q=polar(R(.091,.287)*r,2.399*j,p.y+.042,p.x,p.z)
       const k=R(.071,.241)
       S.frond(owner,q,polar(.817,2.399*j,.576),k,2.39*j,1.21,j%2?0xacc245:0x628939)
    }
 }
 // Shrubs on the exposed parapet share the orchard's broad-leaved
 // sprigs. Let first a low laurel and then a swaying crown break the
 // silhouette. All tips grow from a bent twig fixed into the masonry.
 const breeze=rng(69747),R2=breeze
 for(let {p,w,h,a,tall} of scrub){
    if(doorstep(p,.93*w)||waterway(p,.681*w))continue
    const t=polar(1,a+PI/2,0)
    const face=polar(1,a,0)
    const seed=p.clone().addScaledVector(face,-.146*w)
    const branch=(x,y,z)=>seed.clone().addScaledVector(t,x*w).addScaledVector(face,z*w).add(v(0,y*h,0))
    const big=tall&&p.y<31.93&&R2()<.76
    if(big&&freeLot(p,w*.62)&&Math.abs(cos(a*10))<.886){
       const species=R2()<.27?'birch':R2()<.61?'elm':'apple'
       P(seed.clone().add(v(0,-.123,0)),w*R2(.619,1.086),a+R2(-1.31,.634),species)
    }
    const drift=R2(-.614,.772),bias=R2(-.331,.451)
    const count=3+Math.floor(w*3.1)
    for(let j=0;j<count;j++){
       const z=R2(-.714,.391),dx=(j+.16)/count*2.-.956
       const u=branch(dx*.39,-.16,z*.21)
       const b=branch(dx*.643+.161*drift,.262,z*.372)
       const height=(.832+R2(-.158,.316))*(1-.512*Math.abs(dx))*(big?.71:1.)
       const d=branch(dx+.393*drift,height,z+.11*bias)
       const az=a+2.399*j+drift
       const hue=R2()<.55?7:R2()<.56?8:3
       const size=w*R2(.426,.789)*(.711+.45*height)
       S.tendril('terraces',[u,b,d],w*.039)
       hedges.shrub(local(d),size/scale,hue)
       const young=d.clone().add(polar(size*.68,az,R2(-.21,.114)*size))
       hedges.shrub(local(young),size*R2(.393,.711)/scale,hue)
       if(j%2===0)hedges.shrub(local(b),size*1.197/scale,7)
       for(let k=0;k<3;k++){
          const theta=az+2.4*k+R2(-.21,.17)
          const end=d.clone().add(polar(size*R2(.343,.917),theta,size*R2(.202,.657)))
          const N=polar(.671,theta,.771).normalize(),W=R2(.29,.66)*size
          S.patch('terraces','spray',R2(0,16)|0,end,polar(W,theta+PI*.5,R2(-.18,.2)*W),polar(.58*W,theta,.655*W),N,W*.32,k===1?0xfcff96:0xb1edc5,R2(.933,1.389),2,1,k%2===1,0,.65)
          if(R2()<.46)S.frond('terraces',end,N,R2(.1,.203),theta,R2(.867,1.26),R2()<.44?0xa5c347:0x779a58)
       }
    }
    if(R2()<.65){
       const origin=branch(.32,.089,.42)
       for(let j=0;j<6;j++){
          const k=a+R2(-.96,.972)
          S.frond('terraces',origin,polar(.673,k,.739),w*R2(.211,.529),k,R2(.839,1.131),R2()<.39?0xb8c437:0x739c42)
       }
    }
 }
 // Apply the scale after growing the first edition's bent wood splines.
 for(let j=0;j<stock.p.length/3;j++){
    const ink=stock.c[j*4+3],birch=ink>2.46
    const p=v().fromArray(stock.p,3*j).multiplyScalar(scale)
    const n=v().fromArray(stock.normal,3*j)
    const dye=stock.c.slice(j*4,j*4+3)
    const col=dye.map((c,k)=>c*c*(birch?[.571,.619,.632]:[.51,.408,.289])[k])
    B.vert('orchard',p,n,col,[stock.uv[j*2],stock.uv[j*2+1]])
 }
 for(let i=0;i<stock.i.length;i+=3)B.tri('orchard',stock.i[i],stock.i[i+1],stock.i[i+2])
 B.commit(root)
 // Broadleaf crowns are made of nested sprays on the same terminal
 // forks as the wood. Shade is a closed, irregular volume. The individual
 // tips project from it in several directions, with light on the upper side.
 // Map the terminal forks before adding foliage. Fronds in deep shade
 // would be fully covered by several neighbouring masses of leaves.
 const cells=new Map(),key=(x,z)=>x*251+z
 for(const [p,,,r,,,sheet,,,droop] of stock.pads){
    if(sheet>1||r*scale<=.207)continue
    const q=city(p),w=r*scale
    q.y-=droop*w*.17
    const id=key(Math.floor(q.x*.667),Math.floor(q.z*.667))
    if(!cells.has(id))cells.set(id,[])
    cells.get(id).push({q,w})
 }
 function layers(pt){
    const X=Math.floor(pt.x*.667),Z=Math.floor(pt.z*.667)
    let shade=0
    for(let i=X-1;i<=X+1;i++)for(let j=Z-1;j<=Z+1;j++){
       const around=cells.get(key(i,j))
       if(!around)continue
       for(const {q,w} of around){
          const d=(pt.x-q.x)**2+(pt.z-q.z)**2+(1.68*(pt.y-q.y))**2
          if(d<w*w*.317&&d>.000001&&++shade>=3)return shade
       }
    }
    return shade
 }
 const flutter=rng(8411571)
 function cluster(pt,az,w,h,tilt,cell,tone,bias,dye){
    const shade=layers(pt)
    const d=min(w*.84,h+.126*w)
    const side=polar(w,az+PI*.5,0),front=polar(d,az,0)
    const base=pt.clone().addScaledVector(front,.034)
    const light=1.041+bias
    const tip=base.clone()
    const ra=flutter(.053,.106),spin=flutter(-.968,.982)
    const peak=base.y+h*(.073+.023*sin(tilt))
    if(w>.315){
       const ink=dye===5?0x77a334:dye===2?0x729846:dye===6?0x608e42:0x588346
       // A tucked inner whorl anchors both the back and the lit rim.
       S.knot(owner,base,side,front,ink,.89+bias,spin)
    }
    const count=w>.645?5:3
    for(let i=0;i<=count;i++){
       const crown=i===count,angle=spin+TAU*(i+flutter(-.201,.201))/count
       const x=cos(angle),y=sin(angle)
       const A=az+PI*.5-angle
       const r=crown?0:flutter(.166,.315)
       tip.copy(base).addScaledVector(side,r*x).addScaledVector(front,r*y)
       tip.y=crown?peak:base.y+w*(ra*sin(3.1*angle)+.024*cos(az)+flutter(-.058,.048))
       const width=w*(crown?.622:flutter(.37,.542))
       const lean=crown?flutter(.983,1.37):flutter(.297,.93)
       const U=polar(width,A+PI/2,width*flutter(-.147,.147))
       const V=polar(-sin(lean),A,cos(lean)).multiplyScalar(width*flutter(.69,1.01))
       const out=polar(cos(lean),A,sin(lean))
       const map=crown||i%3===0?'sprigs':'camphor'
       const lum=light*(crown?1.168:flutter(.877,1.064))
       const sunny=dye===5?0xaccf48:dye===2?0xb7d968:0x91bf5b
       if(crown||i%2===1){
          S.tuft(owner,(cell*3+i)%16,tip,U,V,out,width*(crown?.482:.376),tone,lum,flutter()>.5)
          if(w>.414&&crown&&shade<3){
             const reach=polar(width*.338,A,width*.024)
             const low=tip.clone().addScaledVector(out,.031*w).addScaledVector(U,-.216)
             const high=tip.clone().addScaledVector(out,.059*w).addScaledVector(U,.229)
             S.frond(owner,low,reach.clone().normalize(),.286*w,A-1.616,.839+lum*.433,sunny)
             if(shade<2)S.frond(owner,high,polar(.774,A+1.77,.541),.207*w,A+.496,.945+lum*.214,sunny)
          }
       }else S.patch(owner,map,(cell+i)%4,tip,U,V,out,width*.168,tone,lum,2,2,flutter()>.5,0,.812)
       if(!crown&&(i%2===0||r>.278)){
          // Short sprays curl down from the fork as well as up from it.
          // Vary the direction of the lower leaves and overlap the stem.
          const a=A+flutter(-.544,.733)
          const bottom=tip.clone().addScaledVector(out,-.045*width)
          bottom.y-=w*flutter(.036,.092)
          const fall=width*flutter(.531,.802)
          const rim=polar(fall,a+PI*.5,fall*flutter(-.368,.34))
          S.patch(owner,'sprigs',(cell+3*i+1)%4,bottom,rim,polar(-.191*fall,a,.719*fall),
             polar(.973,a,.319),fall*.266,dye===5?0xabdc68:0xcdffaf,.93*lum,2,2,flutter()>.5,0,.639)
       }
    }
 }
 for(const pads of [stock.pads,hedges.pads])for(const [p,a,tilt,w,h,cell,sheet,bias,dye,droop,roll,detail] of pads){
    const N=polar(cos(tilt),a,sin(tilt)),u=polar(w*scale,a+PI/2,roll*w*scale)
    const up=polar(-h*scale*sin(tilt),a,h*scale*cos(tilt))
    const pt=city(p);pt.y-=droop*w*scale*.17
    const map=['camphor','sprigs','varieties','canopy'][sheet]
    const hue=sheet===2&&cell===3?0xffefea:palettes[dye]
    const t=N.clone().lerp(v(0,1,0),.286).normalize()
    const handed=R()<.5
    if(pads===stock.pads&&sheet<2&&w*scale>.207){
       cluster(pt,a,w*scale,h*scale,tilt,cell,hue,bias,dye)
       continue
    }
    const broad=sheet<2&&w*scale>.372
    S.patch(owner,map,cell,pt,u,up,t,w*scale*(broad?.638:.439),hue,1.061+bias,broad?4:min(3,detail),broad?3:detail,handed,0,.621)
    // Buds at the edge grow back into the crown, so a broad laurel viewed
    // edge on still has an irregular outline.
    if(broad){
       const dir=handed?-1:1
       const branch=pt.clone().addScaledVector(u,.157*dir).addScaledVector(up,.079)
       const tw=polar(.556*w*scale,a+dir*.641,.13*scale*h)
       const t2=polar(.83,a-dir*.915,.622).normalize()
       const high=up.clone().multiplyScalar(.839).addScaledVector(u,dir*-.169)
       S.patch(owner,'sprigs',(cell+2)%4,branch,tw,high,t2,w*scale*.214,hue,.934+bias,2,2,!handed,0,.546)
    }
 }
 // Grow a fan of hanging switches from each willow spur. The leaves
 // and filaments share their attachment points and the same wind field.
 const willow=rng(220934)
 for(const [P0,Q,b,len,ground,k,breadth,tilt,shade,roll] of stock.tendrils){
    const p=city(P0),q=city(Q),L=len*scale,spread=breadth*scale
    const width=spread*willow(.29,.479),height=q.y-ground*scale
    const peak=p.clone().lerp(q,.604).add(polar(.079,b+.5*PI,willow(.043,.191)))
    S.tendril(owner,[p,peak,q],.0096)
    const tone=willow(0,1)+.126*sin(b*4.74)+shade
    const pale=tone>.721,deep=tone<.319
    const shadeA=deep?0x58913f:pale?0xb1cf47:0x7eaf3c
    const shadeB=deep?0x4b884f:pale?0xc5dc55:0x9bc74b
    const count=k%4===0?3:4
    const brush=willow(.71,1.26),length=min(L*brush,height-.164)
    for(let h=0;h<count;h++){
       const lane=h===0?0:(h%2?1:-1)*willow(.5,1.)
       const angle=b+lane*willow(.39,.946)+willow(-.272,.272)
       const skew=willow(-.057,.096)+roll*.23
       const fall=length*(h===0?1:h===3?willow(.277,.571):willow(.48,.926))
       const sway=willow(.057,.164),bend=willow(-.136,.092)
       const twist=willow(0,TAU),light=willow(.763,1.224)+.068*lane+.168*shade
       const stalk=[q],steps=Math.max(8,Math.ceil(fall*10.34))
       const leafScale=willow(.072,.134)+.028*width
       const side=b+PI*.5
       const reach=(.121+tilt+willow(-.041,.14))*spread
       for(let i=1;i<=steps;i++){
          const t=i/steps,s=1.-(1.-t)**4
          const u=sway*fall*sin(2.37*t)+reach*s+skew*t
          const cross=(lane*width+fall*bend*sin(3.36*t+twist))*s
          const y=q.y-fall*(.589*t+.411*t*t)+.079*sin(t*3.66)*width
          const pt=polar(u,angle,y,q.x,q.z).add(polar(cross,side,0))
          const prev=stalk.at(-1)
          stalk.push(pt)
          for(let j=0;j<2;j++){
             const a=angle+(j?1:-1)*willow(.612,1.627)+.471*sin(5*t+twist)
             const bud=prev.clone().lerp(pt,willow(.06,.393)+.52*j)
             const size=leafScale*(1.1-.216*t)*willow(.751,1.297)
             const w=size*willow(.087,.177)
             const lean=willow(.329,.849)+.272*(1.-t)
             S.lance(owner,bud,a,size,w,lean,willow(-.783,.839),willow()<.49?shadeA:shadeB,light*(.796+.356*t))
          }
       }
       S.lance(owner,stalk.at(-1),angle,.106,.012,.261,.614,shadeB,light)
       S.tendril(owner,stalk,h?.0046:.0073)
    }
 }
 for(let [p,a,l] of stock.festoons){
    const root=city(p),L=l*scale*R(.133,.412),az=a+R(-1.16,1.167)
    const line=[root]
    for(let i=1;i<8;i++){
       const t=i/7,q=root.clone().add(polar(.373*L*t,az,L*(-.9*t+.127*sin(t*3.1))))
       line.push(q)
       const w=l*scale*.074
       S.ivy(owner,q,az,i%2?.763:-.721,.329*w,w,i%2?0xa9bd38:0x89a332,1.224)
    }
    S.tendril(owner,line,.0051)
 }
}
