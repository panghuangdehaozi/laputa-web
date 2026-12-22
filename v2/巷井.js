import * as T from 'three'
import {v,polar,rng,PI,TAU,D,sin,cos} from './造型.js'

// Details on the inside of the eastern street. One scene unit is ten
// metres. All points below are relative to the edge of the road.
const well=[117.93,43.856,.093],wagon=[113.43,45.46,-.927]
function local([a,r,tilt]){
 const base=polar(r,a*D,12.48),turn=a*D+tilt
 const point=(x,y,z)=>v(base.x+cos(turn)*x+sin(turn)*z,base.y+y,base.z+cos(turn)*z-sin(turn)*x)
 return {point,turn}
}
export function waysideWell(W){
 W.group('drawWell','长街 · 古井','dockSlate')
 const {beam,tint,lathe,oval}=W
 const {point:p,turn:a}=local(well)
 const R=rng(1926195)
 const block=(x,y,z,w,h,d,angle=0)=>W.box(p(x,y,z),w,h,d,a+angle)
 const rod=(x,y,r,r2=r,n=12)=>beam(p(...x),p(...y),r,r2,n)
 // Each granite course has a different bond. Leave the inside open
 // and carry the battered coping down past the surface of the water.
 function course(rad,depth,y,h,N,spin,lip=false){
    for(let i=0;i<N;i++){
       const theta=TAU*i/N+spin,r=rad+R(-.0015,.001)
       const z=h+R(-.0013,.0013),roll=lip?.0041:.0017
       const profile=[[r-.002,0],[r,z*.27],[r,z-roll],[r-roll,z],
          [r-depth+roll,z],[r-depth,z-roll],[r-depth,0],[r-.002,0]]
       const rows=[]
       for(let k=0;k<5;k++){
          const u=theta+(.25*k-.5)*(TAU/N-.0076)
          rows.push(profile.map(([radius,t])=>p(radius*sin(u),y+t,radius*cos(u))))
       }
       const geo=W.skin(rows,true,false)
       tint(lip?(i%5?'chalk':'slab'):(i%4===2?'verdigris':'pier'))
       W.put(geo)
       for(const j of [0,4]){
          const q=rows[j]
          const cap=[0,1,5,1,2,5,2,3,4,2,4,5,0,5,6]
          W.put(W.raw(q.slice(0,7).flatMap(p=>p.toArray()),j?cap.reverse():cap))
       }
    }
 }
 tint('dockSlate')
 lathe(p(0,0,0),[[0,-.011],[.199,-.011],[.207,.008],[.2,.015],[.168,.019],[.16,.012],[0,.012]],32)
 course(.175,.063,.014,.048,16,.13)
 course(.172,.061,.061,.043,15,.271)
 course(.187,.081,.102,.026,16,.114,true)
 tint('gloom')
 lathe(p(0,0,0),[[.118,.041],[0,.041]],48)
 tint('ceramic')
 lathe(p(0,0,0),[[.114,.045],[.107,.048],[.04,.046],[0,.046]],44)
 for(const s of [-1,1]){
    tint('slab')
    block(0,.149,.144*s,.072,.046,.063)
    tint('chalk')
    lathe(p(0,.166,.144*s),[[.041,0],[.043,.009],[.036,.014],[.034,.024],[.024,.033],
       [.023,.185],[.026,.196],[.036,.201],[.035,.215],[.047,.223],[.047,.232],[0,.232]],16)
    tint('patina')
    for(let y of [.201,.311,.358])rod([0,y-.003,.144*s],[0,y+.003,.144*s],.026,.026,20)
    tint('oldWood')
    for(const q of [-1,1])rod([0,.32,.144*s],[q*.094,.414,.144*s],.0095,.0071,8)
    block(0,.405,.144*s,.316,.024,.035)
 }
 // A wooden windlass with an iron handle and a length of old rope.
 tint('teak')
 rod([0,.302,-.181],[0,.302,.201],.0124,.0124,24)
 tint('moor')
 for(const z of [-.171,-.1,.109,.173])rod([0,.302,z-.004],[0,.302,z+.004],.018,.018,20)
 rod([0,.302,.197],[-.032,.258,.197],.0059,.005)
 tint('oldWood')
 rod([-.032,.258,.193],[-.032,.258,.236],.006,.005)
 tint('hawser')
 for(let i=0;i<14;i++){
    const t=i*.0049-.042
    rod([0,.302,t],[0,.302,t+.0045],.0149,.0143,24)
 }
 rod([-.014,.301,.018],[-.014,.222,.018],.0025)
 tint('oldWood')
 lathe(p(-.014,.136,.018),[[0,0],[.024,0],[.03,.052],[.027,.055],[.025,.052],[.02,.006],[0,.006]],16)
 tint('ropeIron')
 for(const y of [.145,.181]){
    const d=.025+.105*(y-.136)
    rod([-.014,y,.018],[-.014,y+.004,.018],d+.0006,d+.001,20)
 }
 const loop=[]
 for(let j=0;j<=12;j++)loop.push(p(-.014,.181+.042*sin(PI*j/12),.018+.031*cos(PI*j/12)))
 W.sweep(loop,loop.map(()=>.0016),7,24)
 // The eaves lift a little at each seam of the copper skirt.
 const profile=[[.149,.409],[.231,.403],[.237,.413],[.226,.424],[.184,.433],
   [.14,.452],[.095,.479],[.061,.507],[.04,.539],[.028,.563],[.02,.565]]
 const point=(r,y,f,t)=>p(r*sin(f),y+t*(r/.235)**2,r*cos(f))
 const spans=12
 for(let i=0;i<spans;i++){
    const seam=TAU*i/spans
    const rows=Array.from({length:7},(_,j)=>profile.map(([r,y])=>
       point(r,y,seam+TAU*j/(6*spans),.0042*cos(TAU*j/6))))
    tint(i%5===1?'ceramic':'patina')
    W.put(W.skin(rows,true,false))
    const rib=rows[0].slice(2)
    tint('moorRail')
    W.sweep(rib,rib.map(()=>.0026),7)
    const edge=rows.map(row=>row[2])
    W.sweep(edge,edge.map(()=>.0043),7)
 }
 tint('teak')
 lathe(p(0,0,0),[[0,.404],[.145,.404],[.156,.409],[.153,.418],[0,.427]],32)
 tint('oldGold')
 lathe(p(0,0,0),[[.034,.555],[.035,.562],[.019,.569],[.009,.587],[.011,.599],[.004,.624],[0,.626]],20)
 oval(p(0,.596,0),.015,.018,.015,0,2)
 gardenCart(W)
}

const planters=[
   [-.038,.091,.014,.048,'ceramic'],[.034,.091,-.013,.062,'fireClay'],
   [.056,.091,.027,.041,'chalk'],[-.071,.091,-.029,.039,'oldPaving'],
   [.014,.091,.036,.034,'inlay'],[-.151,.001,.036,.058,'fireClay'],
]
function gardenCart(W){
 W.group('cart','长街 · 园丁手车','teak')
 const {point:p,turn:a}=local(wagon)
 const {beam,tint,lathe}=W
 const block=(x,y,z,w,h,d)=>W.box(p(x,y,z),w,h,d,a)
 const rod=(x,y,r,r2=r,n=10)=>beam(p(...x),p(...y),r,r2,n)
 const y=.056
 // An iron-shod wheel on either side of a through axle.
 const rim=(z,r,t)=>W.put(new T.TorusGeometry(r,t,8,32),p(0,y,z),a)
 tint('ropeIron')
 rod([0,y,-.084],[0,y,.084],.005)
 for(const s of [-1,1]){
    const z=.071*s
    tint('teak')
    rod([0,y,z-.009],[0,y,z+.009],.011,.011,14)
    rim(z,.048,.0063)
    tint('oldWood')
    for(let i=0;i<10;i++){
       const u=i*TAU/10+s*.11
       rod([0,y,z],[.048*cos(u),y+.048*sin(u),z],.0034,.0021,6)
    }
    tint('ropeIron')
    rim(z,.054,.0022)
    for(const q of [-1,1])rim(z+q*.0047,.05,.0014)
    tint('moorRail')
    rod([0,y,z+s*.009],[0,y,z+s*.014],.0074,.0057)
    tint('teak')
    block(0,.069,.034*s,.173,.018,.014)
    rod([.031,.069,.034*s],[.257,.109,.055*s],.008,.0045,8)
    rod([.072,.083,.035*s],[.09,.004,.041*s],.0066,.005,7)
    tint('ropeIron')
    rod([.088,.013,.041*s],[.091,0,.041*s],.0056,.0053)
    tint('oldWood')
    rod([.24,.106,.053*s],[.274,.112,.057*s],.0062)
 }
 tint('teak')
 for(let i=-2;i<=2;i++)block(0,.084,i*.022,.191,.014,.021)
 for(const s of [-1,1]){
    for(let i=0;i<2;i++){
       tint(i?'oldWood':'teak')
       block(0,.102+i*.02,.057*s,.188,.018,.008)
       block(.094*s,.102+i*.02,0,.008,.018,.11)
    }
    tint('oldWood')
    block(0,.133,.057*s,.198,.005,.01)
    block(.094*s,.133,0,.01,.005,.112)
    for(const q of [-1,1]){
       tint('moor')
       block(.082*q,.107,.061*s,.009,.057,.002)
       tint('oldGold')
       for(const h of [.096,.124])rod([.082*q,h,.06*s],[.082*q,h,.064*s],.0019,.0017,7)
    }
 }
 // Terracotta pots are open at the rim, with a bed of dark soil.
 for(const [x,b,z,h,col] of planters){
    tint(col)
    lathe(p(x,b,z),[[0,0],[.342,0],[.46,.623],[.517,.784],[.516,.819],
        [.573,.826],[.579,.981],[.493,1],[.451,.891],[.429,.73],[0,.73]].map(([r,y])=>[r*h,y*h]),20)
    tint('moor')
    rod([x,b+h*.772,z],[x,b+h*.893,z],h*.446,h*.458,20)
 }
}

export function scatterWayside(S){
 const {point:p}=local(wagon),{point:q}=local(well)
 const R=rng(58418),owner='wayside'
 function plants(at,lift,hue,spread,n=10){
    for(let i=0;i<n;i++){
       const b=i*2.399+R(-.214,.204)
       const origin=at.clone().add(polar(R(.04,.243)*spread,b,-.001))
       const y=lift*R(.661,1.179),r=spread*R(.338,1.059)
       const foot=origin.clone().add(polar(r*.349,b,.43*y))
       const head=origin.clone().add(polar(r,b,y*(1.1-.294*r/spread)))
       const color=[0x79a341,0x4a8955,0x709535,0x58a977,0x96ae39][i%5]
       S.tendril(owner,[origin,foot,head],.00123)
       S.geranium(owner,foot,b+.311,y*.628,.17,.542,color,R(.88,1.17))
       S.geranium(owner,origin,b-.449,y*.733,.13,1.139,color,R(.797,1.026))
       if(i%3===1)S.frond(owner,head,polar(.84,b,.416),lift*.616,b,.974,color)
       else S.bloom(head,b,R(.134,.234)*lift,hue,owner)
    }
 }
 for(const [i,[x,y,z,h]] of planters.entries()){
    const hue=[0xffce59,0xfd89ac,0xfff1e4,0xe7c8ff,0xfff8c1,0xff8559][i]
    plants(p(x,y+h*.869,z),h*(i===1?1.507:1.191),hue,h*.897)
 }
 for(const [x,z,h] of [[-.137,.151,.059],[.059,-.198,.083],[.12,-.192,.068],[.168,-.14,.095],[.21,-.092,.046],[-.191,-.125,.053]]){
    plants(q(x,.004,z),h,0xffefa6,h*1.278,6)
 }
}
