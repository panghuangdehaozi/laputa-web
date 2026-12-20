import * as T from 'three'
import {v,polar,cos,sin,D,TAU,max,min,rng} from './造型.js'
import {lowerWay} from './过街.js'
import {benches} from './木椅.js'
import {colored} from './彩绘.js'
import {florets} from './花境.js'

// The two strips beside the curved descent are in the lee of the wall.
// Leave the shortcut to the bench bare. The tallest stems stand against
// the limestone, with shorter margins near the edges of the flags.
export function wayside(root,S){
 const R=rng(318941),pick=q=>q[Math.floor(R(0,q.length))]
 const key='alleyLeaves'
 const B=colored('flowerbedsWest','西阶 · 墙下蜀葵与雏菊')
 const flower=florets(B,R)
 const walk=new T.CatmullRomCurve3(lowerWay.slice(3,13)).getSpacedPoints(59)
 const {p:bench,a:heading}=benches[0]
 const across=polar(1,heading+Math.PI/2,0),front=polar(1,heading,0)
 const y=12.477
 function distance(p,r,a){
    const q=p.clone().sub(bench),u=q.dot(across),z=q.dot(front)
    const seat=Math.hypot(max(0,Math.abs(u)-.145),max(0,Math.abs(z-.083)-.128))
    if(seat<.023||r<45.194&&a<-87.729||r>46.286&&a>-87.405&&a<-86.72||r>46.51&&a<-87.564)return 0
    let near=1
    for(const m of walk)near=min(near,(p.x-m.x)**2+(p.z-m.z)**2)
    return min(seat,Math.sqrt(near)-.205)
 }
 const greens=[0x6a982e,0x82a83a,0x6d8d2e,0x9db64b,0x5c842e,0x518247,0x8d9c31]
 for(let i=0;i<2928;i++){
    const r=R(44.53,46.723),a=R(-88.362,-86.378)
    const p=polar(r,a*D,y),d=distance(p,r,a)
    if(d<.009)continue
    const t=(a+88.38)*.804,side=t<.64
    const bank=Math.exp(-4.63*(side?t:1.65-t))
    const hummock=sin(10*r+5*a+.81*sin(19*a))+.67*sin(10*a-5*r)+.3*cos(26*r-22*a)
    if(R()>.475+bank*.467+.348*hummock)continue
    const h=min(.723*d,.016+.061*bank)*R(.624,1.224)*(1+hummock*.214)
    const color=pick(greens)
    for(let k=0;k<6;k++){
       const az=R(0,TAU),l=R(.51,1.32)*h
       S.blade(key,p.clone().add(polar(R(.002,.012),az,0)),az-1.4,min(.0034,h*.109)*R(.56,1.2),l,l*R(.26,.73),color)
    }
    if(h>.025&&R()<.12){
       const a=R(0,TAU),l=min(d,R(.039,.093)),face=polar(.51,a,.52)
       for(let j=-1;j<=1;j++)S.frond(key,p,face,l*R(.63,1.26),a+j*1.526,R(.774,1.149),pick([0x578135,0x668d32,0x4a854e,0x85a937]))
    }
 }
 // The drifts have different scales, heights and colours. Each seedling
 // has an arched stem, leaves that follow the stem, petals and stamens.
 for(const [r0,a0,w,b,n,mode,H] of [
 [45.07,-86.64,.36,.151,28,1,.065],[45.429,-86.475,.226,.101,13,2,.098],
 [45.77,-86.738,.297,.186,28,3,.073],[46.213,-86.561,.344,.153,23,0,.105],
 [46.57,-86.49,.18,.142,17,3,.046],[44.928,-87.052,.22,.142,15,2,.046],
 [45.388,-88.077,.141,.182,11,1,.079],[45.641,-87.921,.185,.126,21,0,.052],
 [45.848,-88.251,.191,.102,14,3,.061],[46.23,-88.219,.238,.094,28,0,.092],
 [46.339,-87.855,.16,.145,9,3,.083],[46.253,-87.54,.126,.084,17,2,.054],
 [45.926,-87.589,.133,.099,9,1,.03]]){
    const kinds=[[0,0,0,1,3],[1,1,1,2],[1,2,2,2],[3,3,3,2]][mode]
    for(let i=0;i<n;i++){
       const rr=Math.sqrt((i+.62)/n),az=2.399963*i+R(-.42,.42)
       const r=r0+w*rr*sin(az),a=a0+b*rr*cos(az)
       const p=polar(r,a*D,y),d=distance(p,r,a)
       if(d<.036||a>-86.364||a< -88.37)continue
       const kind=pick(kinds)
       const h=min(H*R(.68,1.355),1.27*d)*(1-.24*rr*rr)
       const size=[.0117,.0081,.0071,.0092][kind]*R(.821,1.259)*min(1,h/.053)
       flower(p.x,y,p.z,h,kind,size,az+R(-.842,.67),R(.27,1.13),R(.11,.432),i%5===0?2:1)
    }
 }
 for(const [r,a,k,angle] of [[45.366,-86.413,0,3.16],[45.435,-86.464,0,2.46],[45.461,-86.419,1,3.37],
          [46.022,-88.32,0,.489],[46.106,-88.314,1,-.236],[46.137,-88.326,0,-.746],[46.283,-88.259,0,-.1]]){
    const stem=polar(r,a*D,y),h=R(.153,.249),s=R(.07,.22)
    const point=t=>stem.clone().add(polar(h*s*t*t,angle,h*t))
    const segments=Array.from({length:10},(_,i)=>point(i/9))
    S.tendril(key,segments,.0029)
    for(let j=0;j<13;j++){
       const t=(j+1)/14,az=angle+1.75*sin(j*2.399)
       const p=point(t),L=h*(1-t*.81)*.137
       const end=p.clone().add(polar(L*(1-t*.32),az,L*R(.26,.75)))
       S.tendril(key,[p,end],.0013)
       S.ivy(key,end,az,R(-.69,.76),L*.622,L*.851,0x639030,R(.84,1.39))
       if(j>=5){
          const opening=1-(j-5)*.094
          S.bloom(end,az,.0178*opening,k===1?0xffd9ce:pick([0xff948d,0xf14b6a,0xfa8297,0xf55b72]),key)
       }
    }
 }
 B.commit(root)
}
