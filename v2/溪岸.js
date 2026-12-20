import {polar,PI,D,v,rng,TAU,sin,cos} from './造型.js'
import {channels} from './水渠.js'

// The retaining walls are cooler at the waterline. Ferns grow from the
// chinks underneath their copings, with only the tips reaching the water.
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
       const leaf=(p,yaw,sz,light=1)=>{
          const green=[0xafcd54,0x72a85b,0x708f37,0x96d870,0xc8e476][Math.floor(5*R())]
          S.patch(owner,'spray',R(0,16)|0,p,polar(sz*1.32,yaw+PI/2,.14*sz),polar(sz*.45,yaw,sz*1.076),polar(.964,yaw,.336),sz*.277,green,light*R(.814,1.286),2,1,R()<.5)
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
                S.ivy(owner,p,face,R(-1.3,1.4),.024,.056,0x79a143,R(.978,1.38))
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
             S.ivy(owner,p,face+PI,(l%2?1:-1)*R(.51,1.38),.025*(1-.38*t),.049,0x97b644,R(.81,1.27))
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
