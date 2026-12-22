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
// Self-clinging ivy emerging through the open joints on the west
// crossing. In the light against the sky, every leaf has its own
// petiole, lobes, folded midrib and a short taper into the growing tip.
function bridgeIvy(S){
 const random=rng(531029),bearing=-54*D
 const point=([u,y,d])=>polar(48.3+d,bearing+u/48.3,y)
 const leaves=[0x507936,0x507c43,0x46723e,0x6d9143,0x74943e,0x91aa49]
 function stem(path,yaw,width,order=0){
    const curve=new T.CatmullRomCurve3(path,false,'centripetal')
    const L=curve.getLength()
    const n=Math.ceil(12*L)+4,ph=random(0,TAU)
    const nodes=Array.from({length:n+1},(_,i)=>curve.getPointAt(i/n))
    S.tendril(owner,nodes,Math.min(.024,width*.131))
    const count=Math.min(37,Math.ceil(L/(width*.586)))
    for(let j=1;j<=count;j++){
       const t=Math.min(.999,(j+random(-.44,.132))/count)
       if(t<.086||j%5===2&&random()<.35)continue
       const p=curve.getPointAt(t)
       const turn=yaw+.5*sin(t*7.+ph)+.143*cos(j*7.91)
       const side=j%2?1:-1
       const angle=turn+side*random(.52,1.63)
       const len=width*(1.-.549*t)*random(.721,1.329)
       const q=p.clone().add(polar(len*.481,angle,random(-.142,.362)*len))
       const elbow=p.clone().lerp(q,.47)
       elbow.y+=len*.142
       S.tendril(owner,[p,elbow,q],len*.041)
       const hue=leaves[Math.min(5,Math.floor(random(0,3.42)+2.66*t))]
       S.ivy(owner,q,turn+side*.408,side*random(.12,1.23),len*.565,len,hue,random(.816,1.33),true)
       if(j%3===0)S.ivy(owner,p,angle+1.876,-side*.893,len*.449,len*.861,leaves[j%5],.911,true)
       if(!order&&j%6===2&&t<.74){
          const h=len*random(2.15,5.24)
          const z=angle+random(-.49,.36)
          const tip=p.clone().add(polar(h*.57,z,-.652*h))
          stem([p,p.clone().add(polar(h*.282,z,.033*h)),
             tip.clone().add(polar(.13*h,z-.52,.317*h)),tip],angle,width*.678,1)
       }
    }
 }
 // Leave an open patch of sky through the missing centre of the vault.
 for(const [nodes,yaw,gauge] of [
    [[[8.114,10.664,-.81],[8.299,10.337,-.904],[8.295,10.013,-.794],[8.435,9.753,-.588],
      [8.409,9.367,-.53],[8.307,9.21,-.551]],91,.148],
    [[[8.227,10.416,-.52],[8.127,10.169,-.376],[7.934,9.979,-.461],
      [7.874,9.824,-.268],[7.816,9.546,-.245]],140,.061],
    [[[10.452,10.266,-.28],[10.083,10.197,-.47],[9.973,10.016,-.532],
      [10.003,9.696,-.547],[9.892,9.527,-.448],[9.934,9.137,-.451],[9.828,8.873,-.493]],-72,.137],
    [[[10.748,10.168,.046],[10.511,9.866,.083],[10.563,9.776,.147],
      [10.649,9.466,.161],[10.661,9.218,.064]],135,.08],
    [[[7.322,11.783,-1.18],[7.551,11.473,-1.382],[7.637,10.821,-1.443],[7.526,10.16,-1.363],[7.632,9.727,-1.192],[7.53,9.26,-1.286],[7.561,9.022,-1.197]],121,.167],
    [[[7.271,10.622,-.972],[7.252,10.074,-1.177],[7.543,9.926,-1.36],[7.329,9.583,-1.498],[7.253,9.281,-1.453]],101,.096],
    [[[4.783,9.234,.791],[4.818,8.746,.835],[4.757,8.373,.764],[4.928,7.954,.879],[4.966,7.446,.824]],-112,.093],
    [[[11.746,11.433,.514],[11.533,10.976,.381],[11.261,10.751,.342],[11.343,10.272,.304],[11.238,9.893,.337],[11.277,9.666,.256]],157,.127],
    [[[10.559,11.76,-.37],[10.307,11.447,-.574],[10.137,10.945,-.42],[10.279,10.683,-.566]],98,.072]
 ])stem(nodes.map(point),yaw*D,gauge)
 // The shaded springers of the eastern gallery keep their moisture.
 // A single broken rail lets the ivy hang down over the lower archivolt.
 const east=([x,y,d])=>polar(49.54+d,81*D+x/48.3,y)
 for(const [nodes,yaw,gauge] of [
    [[[-1.682,8.295,.78],[-1.686,8.197,.989],[-1.579,8.127,1.094],
       [-1.272,8.057,1.132],[-.967,7.742,1.056],[-1.021,7.284,1.082],[-.812,7.039,1.131]],66,.163],
    [[[-1.519,8.06,.88],[-1.722,8.129,1.2],[-1.935,7.962,1.219],
       [-2.136,7.143,1.154],[-2.014,6.855,1.191]],127,.091],
    [[[-2.981,9.253,.627],[-2.861,9.258,.764],[-2.576,9.098,.977],
       [-2.546,8.899,1.021],[-2.319,8.641,1.077],[-2.249,8.262,1.064]],77,.133],
    [[[2.866,6.606,.758],[3.174,6.679,.872],[3.354,6.483,.949],
       [3.282,6.194,1.133],[3.337,6.028,1.169],[3.571,5.681,1.169],[3.577,5.171,1.111],
       [3.679,4.922,1.108],[3.944,4.562,1.062],[3.851,3.91,1.161]],101,.174],
    [[[4.765,6.151,.819],[4.611,6.13,1.047],[4.32,6.139,1.162],
       [4.163,5.951,1.203],[4.361,5.476,1.251],[4.312,5.101,1.289]],66,.125],
    [[[-4.656,6.062,.882],[-4.533,6.159,1.091],[-4.417,6.023,1.161],
       [-4.141,5.911,1.141],[-4.105,5.539,1.115]],128,.084]
 ])stem(nodes.map(east),yaw*D,gauge)
}

export function curtains(S,runners,doorstep,springs){
 bridgeIvy(S)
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
