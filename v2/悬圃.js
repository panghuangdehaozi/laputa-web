import * as T from 'three'
import {D,PI,TAU,polar,sin,cos,rng,min,max,lerp} from './造型.js'
import {capStyle} from './望楼.js'
import {waterway} from './水渠.js'

// Soil caught between the drum and the lip. A few of the older trees have
// split the coping and sent roots down either side of the dressed stone.
// Keyed by actual pier number. Leave the water bridges and quay clear.
const sites=[
 // pier, starting angle around its drum, length, strength, wind, habit
 [20,-8,-.618,6.81,1.17,1,2],
 [20,-6,.733,3.416,.648,-1,0],
 [20,-5,-.568,7.612,1.05,1,0],
 [20,-3,.46,5.13,.817,-1,1],
 [20,-2,-.384,7.317,1.09,-1,0],
 [20,0,.715,3.712,.685,1,0],
 [20,1,-.31,6.524,.882,-1,1],
 [20,3,.891,7.406,1.116,-1,2],
 [20,4,-.712,4.171,.746,1,0],
 [20,5,.839,9.864,1.32,-1,3],
 [20,7,-.148,5.171,.945,1,1],
 [20,9,-.831,5.428,.838,1,0],
 [18,-8,-.134,5.159,1.04,-1,0],
 [18,-6,-.745,7.21,.921,1,0],
 [18,-3,.327,6.367,.896,-1,1],
 [18,-1,.569,5.453,.787,-1,0],
 [18,1,-.237,9.163,1.238,1,3],
 [18,4,.317,4.513,.768,1,0],
 [18,6,-.841,7.84,1.112,1,0],
 [18,8,.449,6.967,1.07,-1,2],
 [17,-7,-.542,4.108,.711,1,0],
 [17,-4,.683,5.419,.844,-1,1],
 [17,-3,-.747,3.472,.636,-1,0],
 [17,1,-.343,4.357,.687,1,0],
 [17,3,.506,5.326,.984,-1,0],
 [17,7,.233,4.688,.805,1,1]
]
const levels={
 20:[48.797,0,12.5,1.57,0],18:[40.817,10.81,12.69,1.54,-.032],17:[33.547,22.33,9.17,1.31,.104]
}
const owner='hangingGarden'
const arc=(p,q,h,k=0)=>p.clone().add(polar(q,h,k))
const choose=(R,row)=>row[Math.floor(R()*row.length)]
const rootHues=[0x709134,0x53923c,0x7b9537,0x9cab36,0x7baf4b]
export function cliffWoods(W){
 const {tint,sweep,put,raw}=W
 W.group(owner,'空中庭园 · 垣上老树与悬根','bark')
 const beds=[],twigs=[],fronds=[]
 // Give each tuft a solid irregular core, with an undulating edge and
 // darker pockets between the little clouds of gently sunlit foliage.
 function fan(R,p,a,w,h,d,cool){
    const verts=[p.x,p.y-h*.916,p.z],faces=[],m=9,n=5,s=R(0,6.283),phase=R(0,TAU),bias=R(-.24,.29)*h
    const vertex=(j,i)=>1+(j-1)*m+(i+m)%m
    for(let j=1;j<=n;j++){
       const ang=(j/(n+1)-.5)*PI
       for(let i=0;i<m;i++){
          const b=i*TAU/m+.088*cos(j*3.1+phase)
          const u=cos(ang)*(1.+.099*cos(s+4*b-.442*j)+.137*sin(3*b+phase)+R(-.08,.08))
          const q=arc(p,w*u*sin(b),a+PI*.5,h*sin(ang)+bias*sin(b)*u+R(-.116,.136)*h)
          q.add(polar(d*u*cos(b),a,0))
          verts.push(q.x,q.y,q.z)
          const v=vertex(j,i),z=vertex(j,i+1)
          if(j===1)faces.push(0,z,v)
          else faces.push(v-m,z-m,v,z-m,z,v)
          if(j===n)faces.push(v,z,n*m+1)
       }
    }
    verts.push(p.x,p.y+1.063*h,p.z)
    tint(cool?'fir':'bush')
    put(raw(verts,faces))
    beds.push({p,a,w,h,d,cool})
 }
 const vine=(path,radii,steps=23,cross=7)=>{
    tint('bark')
    sweep(path,radii,cross,steps,.182)
    return new T.CatmullRomCurve3(path)
 }
 for(const [n,j,b,L,size,sign,habit] of sites){
    const R=rng((j+26)*752341+n*7973),[r,y,h,w,ofs]=levels[n],yaw=j*TAU/n+ofs
    const style=capStyle(n,j),wide=style==='beacon'||style==='watch'
    const width=w*(wide?1.105:1),base=polar(r,yaw,y)
    const dh=wide?(style==='watch'?1.013:.11):style==='torn'?-.268:.041
    const lip=y+h+dh-.061
    const at=(a,drop,x=0)=>{
       const t=drop<.462?1.046:drop>.81?.951:lerp(1.046,.951,(drop-.462)/.348)
       return polar(width*t+x,yaw+a,lip-drop,base.x,base.z)
    }
    // The main fork follows one of the vertical seams, and snakes around
    // a course before dividing. Rootlets taper as they find the mortar.
    const twist=R(.37,1.24)*sign,phi=R(0,TAU),strong=.178*size
    const shape=t=>b+twist*(.543*sin(PI*t*1.46)+.34*t)+.074*sin(t*13.73+phi)
    const spine=(t,k=0,lead=0)=>at(shape(t)+k,L*t,.091*size+.041*cos(11.2*t+phi)+lead)
    const cradles=[at(b-.16*sign,-.253,-.493),at(b,-.143,-.073)]
    const gz=[strong*.851,strong*1.243]
    for(let i=0;i<=13;i++){
       const t=i/13
       cradles.push(spine(t,0,i===13?-.175:0))
       gz.push(strong*Math.pow(1.045-t,.91)*R(.783,1.17))
    }
    vine(cradles,gz,37,10)
    for(let i=0;i<5;i++){
       const from=i*.117+R(.069,.17),to=min(1.138,from+R(.19,.556)),curl=sign*(i%2?-1:1)*R(.24,.817)
       const pts=[],radius=[]
       const t0=R(.12,.764),scale=R(.337,.682)
       for(let j=0;j<=7;j++){
          const k=j/7,t=lerp(from,to,k)
          const p=spine(t,curl*(k+.226*sin(6.283*k)),.044*size*sin((4.7+k)*k+t0)-(j===7?.173:0))
          pts.push(p)
          radius.push(strong*(1.136-from)*scale*(1.017-k)**.854)
          if(j===3||j===5)fronds.push([p,yaw+shape(t)+curl*k,scale*size])
       }
       vine(pts,radius,18,6)
       for(let j=0;j<3;j++){
          const k=1+j*2,q=pts[k],a=yaw+shape(lerp(from,to,k/7))+curl*(k/7)
          const l=R(.163,.791)*size,d=R(-.36,.27)
          twigs.push([[q,arc(q,d*.41,a+PI/2,-l*.247),arc(q,d,a+PI/2,-.52*l),arc(q,.82*d,a+PI/2,-l)],R(.009,.02),a])
       }
    }
    // Ferns and fleshy hanging plants exploit the pockets at the capital.
    const density=habit?6:4
    for(let j=0;j<density+4;j++){
       const t=(j/(density+4))**1.53
       const a=shape(t*.414)+R(-.241,.267)
       const p=at(a,t*.57*L-.09,R(.003,.073)),s=size*R(.276,.696)*(1-.76*t)
       fan(R,p,yaw+a,s*R(1.16,1.93),s*R(.693,1.169),s*.846,t>.381||R()<.268)
       if(j%2===0)fronds.push([p,yaw+a,s])
    }
    if(habit===0)continue
    // The oldest ones turn outward for the light before forming distinct
    // bent branches. Each branch has an actual junction with the trunk.
    const phi0=yaw+b,place=at(b,.242,.01)
    const facing=phi0+sign*R(.123,.736)
    const height=(habit===3?2.344:habit===2?1.731:.962)*size
    const reach=R(.729,.927)*height
    const centre=(u,v,w)=>arc(arc(place,u*sign*height,facing+PI/2,v*height),w*reach,facing)
    const knots=[place,centre(-.067,.051,.311),centre(.054,.268,.621),centre(.251,.37,.824),centre(.318,.54,.83),centre(.29,.792,.693),centre(.53,.911,.94)]
    const tree=vine(knots,[.136,.144,.101,.081,.064,.033,.014].map(q=>q*height),32,11)
    const lace=rng(8701*n+j*3115)
    const nlimbs=habit===1?4:7
    for(let k=0;k<nlimbs;k++){
       const u=R(.182,.467)+.084*k,angle=facing+.761+2.401*k
       const p=tree.getPoint(min(.942,u)),len=R(.467,.866)*height
       const side=arc(p,len*.33,angle,len*.264)
       const end=arc(p,len,angle+.276,len*R(.321,.773))
       const fork=side.clone().lerp(end,.627).add(polar(len*.163,angle+.611,len*.031))
       vine([p,side,fork,end],[.071,.044,.026,.009].map(q=>q*len),13,7)
       const crown=R(.184,.306)*height
       fan(R,end,angle+.67,crown*1.63,crown*.619,crown*.947,k===0)
       for(let j=0;j<4;j++){
          const a=angle+2.391*j,tip=arc(end,crown*R(.56,1.49),a,crown*R(-.364,.44)),s=R(.34,.689)*crown
          fan(R,tip,a,s*1.37,s*.72,s,j===2)
          const joint=end.clone().lerp(tip,.537).add(polar(.11*crown,a+.82,-crown*.091))
          if(j%2===0)vine([end,joint,tip],[.039,.028,.009].map(q=>q*height*.67),7,5)
          if(s>.123&&lace()<.696){
             const bud=arc(tip,s*lace(.741,1.631),a+lace(-1.137,1.342),s*lace(-.863,.872))
             const p=tip.clone().lerp(bud,.634).add(polar(.266*s,a,.164*s))
             vine([tip,p,bud],[.061,.034,.013].map(x=>x*s),7,5)
             fan(lace,bud,a,s*.712,s*.369,s*.626,lace()<.237)
             fronds.push([bud,a,s*.716])
          }
          if(j===1&&habit===3)fronds.push([tip,a,s*1.133])
       }
    }
 }
 return {beds,twigs,fronds}
}

export function cliffBlooms(S,life){
 const R=rng(3771887)
 for(const [path,w,a] of life.twigs){
    S.tendril(owner,path,w)
    if(R()<.781)continue
    for(let j=0;j<6;j++){
       const e=j/2,i=Math.floor(e)
       const p=path[i].clone().lerp(path[i+1],e-i)
       const size=w*R(2.3,5.86)
       S.ivy(owner,p,a,R(.631,1.526)*(j%2?-1:1),size,size*1.812,choose(R,rootHues),R(.814,1.161))
    }
 }
 // Hide leaves that another crown totally encloses. Both sides of the
 // leaning trees are exposed, including the undersides seen from a ship.
 const world=life.beds
 for(const b of world){b.u=polar(1,b.a+PI/2,0);b.v=polar(1,b.a,0)}
 const visible=(q,neighbors)=>{
    for(const b of neighbors){
       const y=(q.y-b.p.y)/b.h
       if(y*y>.914)continue
       const x=q.x-b.p.x,z=q.z-b.p.z
       if(y*y+((x*b.u.x+z*b.u.z)/b.w)**2+((x*b.v.x+z*b.v.z)/b.d)**2<.845)return false
    }
    return true
 }
 for(const node of world){
    const {p,a,w,h,d,cool}=node
    const r=max(w,d,h)
    const neighbors=world.filter(b=>b!==node&&p.distanceToSquared(b.p)<(r+max(b.w,b.h,b.d)+.125)**2)
    const num=5+Math.floor((w*h+h*d+w*d)*49.8)
    const angle=R(-1.23,1.19)
    for(let i=0;i<num;i++){
       const b=i*2.3999632+angle,t=(i+.479)/num*2-1,out=Math.sqrt(1.-t*t)
       const u=out*sin(b),f=out*cos(b)
       const n=polar(u/w,a+PI/2,t/h).add(polar(f/d,a,0)).normalize()
       const grow=R(.914,1.064)+.064*cos(3.318*b)
       const q=arc(arc(p,w*u*grow,a+PI/2,h*t*grow),d*f*grow,a)
       if(!visible(q,neighbors)||waterway(q,.127))continue
       const right=polar(1,a+b+PI/2,.037).cross(n).normalize()
       right.applyAxisAngle(n,R(-1.39,1.389))
       const rise=n.clone().cross(right).applyAxisAngle(right,R(-.414,.464))
       const size=min(.413,R(.756,1.377)*(.137+.147*r)),s=size*R(.876,1.271)
       const glow=(cool?.869:1.056)+.169*t
       const color=cool?0xb3d897:R()<.374?0xebfb91:0xcaeb93
       const leaf=R()<.587
       S.patch(owner,leaf?'spray':'sprigs',leaf?R(0,16)|0:R(0,4)|0,q,
          right.clone().multiplyScalar(s),rise.clone().multiplyScalar(size),n,s*R(.257,.546),
          color,glow+R(-.149,.245),2,2,R()<.5)
       if(i%3===1){
          const scale=.536*size
          const where=q.clone().addScaledVector(n,s*.212)
          const U=rise.clone().multiplyScalar(scale*.927)
          const V=right.clone().multiplyScalar(scale*.751).addScaledVector(n,scale*.523)
          S.patch(owner,'camphor',R(0,4)|0,where,U,V,n,.216*scale,0xeafe99,glow*1.137,2,2,R()<.5)
       }
       if(i%13===3){
          const l=min(.053,.147*size)
          for(let k=0;k<3;k++){
             const az=a+b+k*2.434
             S.ivy(owner,q,az,R(.574,2.391),l*R(.541,.957),l*R(.821,1.613),choose(R,rootHues),R(.89,1.324))
          }
       }
    }
 }
 for(let [p,a,w] of life.fronds){
    const N=polar(.894,a,.43)
    for(let j=0;j<4;j++){
       S.frond(owner,p,N,w*R(.317,1.152),a+R(-1.6,1.723),R(.784,1.176),choose(R,rootHues))
    }
    if(R()<.446)continue
    const l=w*R(.756,3.641),u=R(-.834,.832),line=[]
    for(let j=0;j<=12;j++){
       const t=j/12
       const q=arc(arc(p,w*(.08+.16*sin(5.8*t))*t+w*u*t,a+PI/2,-l*t*t),w*min(1.,3*t)*(.581+.246*sin(5*t)),a)
       line.push(q)
       for(let k of [-1,1]){
          const W=w*R(.084,.226)*(1.041-.648*t)
          S.ivy(owner,q,a+R(-.471,.478),k*R(.731,1.69),W,W*1.314,choose(R,rootHues),R(.739,1.217))
       }
    }
    S.tendril(owner,line,.011)
 }
}
