import {polar,PI,D,v,rng,TAU,sin,cos} from './造型.js'
import {channels} from './水渠.js'

// The retaining walls are cooler at the waterline. Ferns grow from the
// chinks underneath their copings, with only the tips reaching the water.
// Runoff carries seeds to cracks on the lower side of a joint. The
// bellflowers and sword ferns lean out of the masonry, leaving the
// walkway free. A few stems keep their amber pods from the last crop.
function wetBank(S,at,w,sign,start,end,seed,hero){
 const U=sign*(w*.5+.104),R=rng(seed)
 const local=at(U,0,0),vAlong=at(U,0,1).sub(local),a=Math.atan2(vAlong.x,vAlong.z)-sign*PI/2
 const owner='mossBanks',near=hero&&sign>0
 const detail=hero?'windowBox':owner
 const pick=arr=>arr[Math.floor(R(0,arr.length))]
 const bright=[0x58833e,0x758e38,0x92a848,0x78a541,0x5b9236]
 const cool=[0x3b7352,0x5c9445,0x467540,0x376451]
 const blooms=[0xefd5fb,0xffc748,0xfaeeab,0xfff3d2,0xeea676]
 function tuft(z,depth,scale,flower){
    const hue=pick(bright)
    const root=at(U-sign*depth,.225+R(-.011,.018),z)
    const n=R(7,15)|0
    for(let i=0;i<n;i++){
       const theta=i*2.399+A
       const size=scale*R(.056,.119)
       const direction=a+theta
       const mid=root.clone().add(polar(.19*size,direction,.127*size))
       if(i%4===1)S.frond(detail,mid,polar(.329,direction,.851),size*1.346,direction,R(.97,1.23),pick(bright))
       else S.geranium(owner,mid,direction,size,R(.076,.3),R(.122,1.271),i%3?hue:pick(cool),R(.692,1.214),hero)
    }
    const seeds=R(.15,.827),k=R(2,7)|0
    for(let i=0;i<k;i++){
       const theta=a+R(-1.413,1.411),size=scale*R(.071,.132)
       const top=root.clone().add(polar(.489*size,theta,1.251*size))
       const p=root.clone().lerp(top,.423).add(polar(.084*size,theta+1.22,.086*size))
       S.tendril(owner,[root,p,top],.014*size)
       for(let j of [-1,1])S.geranium(owner,p,theta+1.447*j,size*.451,.147,R(.196,.837),pick(bright),1.12,hero)
       if(flower&&i<k-1)S.bloom(top,theta,Math.min(.032,size*R(.093,.171)),seeds>.413?flower:0xffeaa4,detail)
       else S.blade(owner,top,theta,.027*size,.44*size,.143*size,0xb4bc56)
    }
 }
 function run(z,size){
    const sign=R()<.5?1:-1
    const length=R(.079,.183)*Math.min(1.27,size)
    const n=Math.ceil(length/.019),ps=[]
    for(let i=0;i<=n;i++){
       const t=i/n,u=Math.min(1,5.371*t)
       const dz=sign*(.047*t+.016*sin(4.51*t+z))
       const q=local.clone().addScaledVector(vAlong,z+dz).add(polar(.081+.076*u+.019*sin(5*t),a,.219+.047*sin(PI*u)-t*length))
       ps.push(q)
       const k=R(.021,.041)*(1-.47*t)*size
       S.ivy(owner,q,a+R(-.461,.673),(i%2?1:-1)*R(.746,1.467),k*.61,k*1.231,pick(cool),R(.788,1.247),hero)
       if(i%2===0)S.geranium(owner,q,a+i*2.399,k*1.411,.159,-.151,pick(bright),1.16,hero)
    }
    S.tendril(owner,ps,.0032)
 }
 const A=R(0,TAU)
 for(let z=start+.57;z<end-.21;z+=R(.873,1.756)){
    if(hero&&Math.abs(z-36.75)<1.53)continue
    if(Math.abs(z-(end>45?47.327:38.93))<.67)continue
    const colour=R()<.54?0:pick(blooms)
    for(let i=0;i<(hero?3:2);i++)tuft(z+R(-.139,.148),R(.105,.151),R(.534,1.193),colour)
    run(z,R(.76,1.215))
 }
 if(!hero)return
 const groups=near?[[35.796,.66],[36.366,.821],[36.679,1.46],[37.253,.73],[37.731,1.54]]:
      [[34.868,.76],[35.511,1.64],[35.991,.913],[36.269,1.41],[36.504,1.16],[37.112,.861],[37.363,1.734],[38.064,.686],[38.351,.879]]
 for(let [z,rise] of groups){
    const flower=pick(blooms)
    for(let i=0;i<7;i++)tuft(z+R(-.146,.151),R(.08,.146),rise*R(.735,1.13),i%3===0?flower:0)
    for(let i=0;i<3;i++)run(z+R(-.14,.127),R(.83,1.171)*rise)
 }
}
export function riparian(S){
 const owner='mossBanks',R=rng(388574)
 for(const [ci,c] of channels.entries()){
  const a=c.angle*D
  for(let j=c.top;j<3;j++){
    const w=c.b*(.827+j*.076)
    const [r,y]=[[34.774,32.403],[42.166,23.879],[50.109,12.923]][j]
    const start=c.top===j?(j?39.67:31.477):(j===2?41.624:34.232)
    const at=(x,h,z)=>polar(z,a,y+h).add(polar(x,a+PI*.5,0))
    for(let sign of [-1,1]){
       const X=sign*(w*.5+.104)
       const face=a-sign*PI/2
       wetBank(S,at,w,sign,start,r,16723+ci*83+j*223+sign*1249,ci===0&&j===1)
       const fringe=ci===0&&j===1
       const leaf=(p,yaw,sz,light=1)=>{
          const green=[0xafcd54,0x72a85b,0x708f37,0x96d870,0xc8e476][Math.floor(5*R())]
          const angle=(R()-.5)*.986
          const exposure=light*R(.814,1.286)
          const pitch=R()<.5?.486:.118
          S.geranium(owner,p,yaw+angle,sz*.543,.166,pitch,green,exposure*.876,fringe)
          S.geranium(owner,p,yaw-1.47*angle,sz*.659,.271,pitch+.534,green,exposure,fringe)
       }
       const L=r-start,n=Math.ceil(L/.383)
       for(let i=0;i<n;i++){
          const q=start+(i+.465)*L/n
          const bridge=j===2?47.327:38.93
          if(j!==c.top&&Math.abs(q-bridge)<.63)continue
          if(i%4===2||i===n-1||q<start+.671&&j===c.top)continue
          if(R()<(j===2?.131:.263))continue
          for(let k=0;k<10;k++){
             const u=q+R(-.196,.213)
             const size=R(.066,.247)
             leaf(at(X+sign*R(.099,.145),.24+R(-.042,.038),u),face+PI,size)
             if(k===3||k===8){
                const pt=at(X+sign*.125,.224,u)
                S.frond(owner,pt,polar(.573,face+PI,.82),size*1.13,face+PI+sin(u*36),1.1,0x94b448)
             }
             if(k%3===0){
                const p=at(X-sign*.136,.199,u)
                leaf(p,face,size*.746)
                S.ivy(owner,p,face,R(-1.3,1.4),.024,.056,0x79a143,R(.978,1.38),fringe)
             }
          }
          if(R()<.472)continue
          for(let k=0;k<11;k++){
             const u=q+R(-.12,.12)
             const b=at(X+R(-.14,.135),.25,u)
             const h=R(.037,.172),angle=R(0,TAU)
             S.blade(owner,b,angle,R(.001,.007),h,h*.43,0x9bbc45)
             if(k===4||k===7){
               const top=b.clone().add(polar(.018,angle,h))
               S.tendril(owner,[b,top],.0017)
               S.bloom(top,angle,.013,R()<.43?0xffffcf:0xffc559,owner)
             }
          }
          if(R()<.514)continue
          const len=R(.137,.637),path=[]
          for(let l=0;l<12;l++){
             const t=l/11
             const p=at(X+sign*(.051+.113*Math.min(1,6*t)+.019*cos(6*t)),.221-len*t,q+.047*sin(7*t+j))
             path.push(p)
             S.ivy(owner,p,face+PI,(l%2?1:-1)*R(.51,1.38),.025*(1-.38*t),.049,0x97b644,R(.81,1.27),fringe)
             if(l%2===1)leaf(p,face+PI,.166-.118*t)
          }
          S.tendril(owner,path,.009)
       }
       // A long strand over one copper cheek and a few tufts in its lee.
       for(let l=0;l<9;l++)leaf(at(X+sign*R(.153,.329),R(-.17,.128),r-R(.01,.37)),a+sign*.832,R(.083,.217))
       if((ci+j)%2!==(sign<0?0:1))continue
       const n2=ci===1?29:19
       for(let k=0;k<3;k++){
           const L=R(.461,1.86),path=[]
           for(let i=0;i<n2;i++){
              const t=i/(n2-1),h=.025-L*t
              const p=at(X+sign*(.21+k*.06+.096*sin(t*5+.51*k)+R(-.014,.014)),h,r+.02+.103*sin(t*PI))
              path.push(p)
              if(i%2===0)leaf(p,a,.246*(1-.78*t))
              S.ivy(owner,p,a,R(-1,1),.045-.021*t,.064-.011*t,0x7ab144,R(.87,1.51))
           }
           S.tendril(owner,path,.011)
       }
    }
  }
 }
}
