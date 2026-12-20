import {waterway} from './水渠.js'
import * as T from 'three'
import {v,polar,rng,sin,cos,D,TAU,PI,max,min} from './造型.js'
import {capStyle} from './望楼.js'

// A few large colonies on intact stone, with bare stretches on the windward
// side. Each cascade has an anchored stem and its own side shoots.
const belts=[
 [49.54,20,12.5,0,[[-161,1.6,3.2],[-131,6.3,1.56],[-125,1,1.2],[-106,3.8,3.58],[-82,2.1,1.87],[-31,5.9,3.8],[-24,1.6,.83],[-11,2.2,1.95],[13,3.7,1.39],[39.3,2.3,3.91],[53.6,5.4,2.49],[60,1.1,1.16],[93,3,1.08],[104,5.3,2.73],[126.8,6.3,3.91],[136,2.8,1.87],[167.5,4.11,3.77]]],
 [41.585,18,23.5,-.032,[[-171,4.17,2.44],[-148,3.47,2.1],[-128,6.44,3.2],[-110,2.81,1.11],[-85,3.1,2.5],[-69,4.37,2.21],[-59,1.66,.94],[-30,2.46,1.8],[-8,6.43,2.2],[31.9,6.71,1.74],[40,2.7,3.88],[60,2.43,1.9],[87,5.87,1.67],[100,3.06,3.03],[118,1.86,3.76],[142,5.4,2.17],[150,1.5,.97]]],
 [34.175,17,31.5,.104,[[-171,6,2.68],[-152,2.25,1.8],[-115,3.94,1.91],[-88,5.37,2.94],[-71,3.07,1.33],[-41.6,3.17,2.7],[-35,1.93,1.24],[-11,4.64,2.51],[15.5,3.04,1.74],[38,5.7,3.56],[47,1.67,1.5],[68.4,3.46,1.91],[103,6.29,3.46],[129,2.85,1.4],[162,3.52,2.54]]]
]
const sun=[0x87bd45,0x9bbf3a,0xcdd959,0x71a140,0x95b847]
const cool=[0x459047,0x6ca447,0x518547,0x638f30,0x578f55]
const flower=[0xf4e4ae,0xe5c6eb,0xffeb7e]
const lateral=(a,w,y=0)=>polar(w,a+PI/2,y)
const owner='terraces'
export function curtains(S,runners,doorstep,springs){
 const V=rng(369363)
 const R=rng(992651),choose=ar=>ar[Math.floor(R()*ar.length)]
 const push=(p,a,d)=>p.addScaledVector(polar(1,a,0),d)
 function spray(p,a,w,H,fresh,tilt=0){
    const right=lateral(a,w,w*tilt),up=polar(R(-.22,.13)*H,a,H).add(lateral(a,-tilt*H))
    const N=polar(1,a,R(.12,.61)).normalize()
    S.patch(owner,'spray',Math.floor(16*R()),p,right,up,N,w*R(.14,.49),fresh?0xe3fa90:0xafd278,R(.79,1.27),2,2,R()<.5)
 }
 function shoot(nodes,a,gauge,flourish,flowers=0,child=false){
    const path=new T.CatmullRomCurve3(nodes,false,'centripetal')
    const len=path.getLength(),count=min(39,max(6,Math.ceil(len/R(.16,.225)))),stem=[]
    if(doorstep(nodes[nodes.length-1],.34))return
    const phase=R(0,TAU),olivine=R(),start=R(.05,.22)
    for(let i=0;i<=count;i++){
       const t=i/count,p=path.getPointAt(t),A=a+.3*sin(t*6+phase)
       stem.push(p)
       if(doorstep(p,.31)||waterway(p,.19)||t<start)continue
       const size=gauge*(1-.58*t)*R(.714,1.314)
       const fresh=R()<olivine*.733+.268*t
       if(flourish&&R()<.62-.24*t){
          const q=push(p.clone(),A,.033)
          spray(q,A,size*3.187,size*2.653,fresh,R(-.66,.63))
          const dir=A+V(-1.11,.946)
          S.patch(owner,'sprigs',V(0,4)|0,q,lateral(dir,size*3.132,size*.638),polar(.211*size,dir,size*2.37),polar(.928,dir,.372),size*.71,fresh?0xcdea93:0x9fddb3,V(.837,1.116),2,1,V()<.5)
          if(V()<.638)springs.fork(q,dir,size*V(.411,1.251),fresh?.61:.31)
       }
       const sides=R()<.52?[1,-1]:[i%2?1:-1]
       for(let s of sides){
          const az=A+R(-.32,.33),shade=choose(fresh?sun:cool)
          S.ivy(owner,p,az,s*R(.265,1.269),size*R(.147,.273),size*R(.41,.793),shade,R(.79,1.39))
          if(V()<.693)springs.fork(p,A+s*V(.72,1.31),size*V(.298,.837),V(.219,.617))
          if(flowers&&R()<.121){
             for(let j=0;j<4;j++){
                const q=push(p.clone().add(lateral(A,s*size*R(.05,.43),R(-.025,.067))),A,size*R(.22,.48))
                S.bloom(q,A+R(-.81,.87),R(.017,.038),flowers,owner)
             }
          }
       }
    }
    S.tendril(owner,stem,min(.061,gauge*R(.054,.118)))
    if(!child&&len>1.87){
       const sign=R()<.5?-1:1,t0=R(.16,.47)
       const subset=[]
       for(let j=0;j<=6;j++){
          let t=j/6
          const p=path.getPointAt(t0+.426*t)
          push(p,a,.062*t);p.add(lateral(a,sign*sin(t*1.722)*min(len*.229,.793),t*.2))
          subset.push(p)
       }
       shoot(subset,a,gauge*.76,false,flowers,true)
    }
 }
 for(const {line,a,width} of runners){
    line.forEach((p,i)=>{if(i>0)push(p,a,i===1?.48:.157)})
    shoot(line,a,min(.337,.129+.81*width),true,R()<.18?choose(flower):0)
 }
 for(let [radius,n,h,offset,sites] of belts){
    for(const [deg,width,height] of sites){
       const a=deg*D,aim=R(-.52,.52),flowering=R()<.37?choose(flower):0
       const count=Math.floor(width*R(1.03,2.06))+1
       for(let j=0;j<count;j++){
          const dx=j/count-.5+R(-.08,.08)
          const A=a+dx*width/radius
          const len=height*(1-.79*Math.abs(dx))*R(.436,1.34),b=R(-.37,.37)
          const place=(x,d,y)=>polar(radius+d,A+x/radius,h+y)
          const pts=[place(.17,-.58,.019),place(0,.122,.114),place(b*.29,.246,-.14),
             place(b,.178,-len*.46),place(.51*b+.69*aim,.092,-len*.73),place(aim+.23*b,.132,-len)]
          const gauge=R(.146,.312)
          if(waterway(pts[1],.34))continue
          shoot(pts,A,gauge,R()>.27,flowering,true)
          for(let m=0;m<4;m++){
             const q=place(R(-.55,.56),R(-.26,.149),R(.027,.21)),L=R(.38,1.13)
             spray(q,A,L,L*.59,R()<.66,R(-.35,.38))
          }
       }
    }
    const base=n===20?48.797:n===18?40.817:33.547
    for(let j=0;j<n;j++){
       if(R()>.39||n===20&&j===10)continue
       const A=offset+j*TAU/n,style=capStyle(n,j)
       const p=polar(base,A,h)
       if(style==='watch')continue
       const w=(n===20?1.57:n===18?1.54:1.31)*(style==='beacon'?1.105:1)
       const bias=R(-1.12,1.12),sweep=R(-.59,.62)
       for(let i=0;i<(j%3)+1;i++){
          const line=[],angle=A+bias+i*.248
          const length=R(1.6,5.83)
          line.push(polar(w*.71,angle,h+.22,p.x,p.z))
          for(let q=0;q<=14;q++){
             const t=q/14,B=angle+sweep*t+.19*sin(9*t+i*.52)
             const rad=w*(.966+.117*Math.exp(-t*7))+.077
             line.push(polar(rad,B,h+.246-t*length,p.x,p.z))
          }
          shoot(line,angle,R(.16,.291),true)
       }
    }
 }
}
