import {facade} from './檐下.js'
import {sin,cos,PI,TAU} from './造型.js'
// Different roof plans mark different addresses. Keep the long pitches
// across a block so that windows above a shop face the street.
const hips=new Set([1,7,12,16,17,21,23,28,34,38,46,50,55,59,64,68,71,73,78,80,82,86,90,95])
const ridges=new Set([3,9,14,20,27,39,42,67,76,31,44,48,52,57,61,74,85,92,97])
const bells=new Set([8,36,51,66,69,83,88])
export function profile(id){
  return hips.has(id)?1:ridges.has(id)?2:bells.has(id)?3:0
}
const metals=[0x4b7c7c,0x5f9087,0x548389,0x6a9282]
const timber=0x774830,gold=0xe9b561,copper=0x688e80
export function steeples({f,a,w,h,beam,box,face,vertex,B,cottageLight,pitched,rgb,P},{id,d},type,H,tile,lime){
 const X=w*.5+.306,Z=d*.5+.287,roof=(type===3||id===7||id===34)?metals[id%4]:tile
 const rise=type===3?1.11:type===2?Math.max(1.391,(H-h)*.962):(1.512+.368*sin(id*4.11))
 const peak=h+rise
 const brace=(p,q,b,c=timber,sz=b)=>beam(f(...p),f(...q),b,sz,c,5.6)
 const slab=(x,y,z,w,h,l,c,m=1)=>box(f(x,y,z),w,h,l,c,a,m)
 const cap=(x,y,z,w,c)=>slab(x,y,z,w,.094,w,c,4)

 const ridge=(p,q,b,c=roof)=>{
    const length=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
    const N=Math.ceil(length/.549)
    const at=u=>p.map((v,i)=>v+(q[i]-v)*u)
    brace(p,q,b*.94,timber,b*.76)
    for(let j=0;j<N;j++){
      const v=at(j/N),u=at((j+.992)/N)
      v[1]+=.026;u[1]+=.041
      brace(v,u,b,c,b*.83)
    }
 }
 if(type===2){
    // Long ridge turned through ninety degrees. The dormer is built
    // straight into the front slope. Its cheeks stop inside the pitch.
    const R=(x,y,z)=>f(z,y,-x)
    pitched({f:R,a:a+PI/2,w:d,d:w,h,peak,roof,P,vertex,B,face,box,rgb})
    for(let sign of [-1,1]){
       const g=(u,y,z)=>f(sign*(.5*w+z),y,-sign*u)
       face(g(-.5*d,h,0),g(.5*d,h,0),g(0,peak,0),null,lime,1.21)
       if(rise>1.24)cottageLight(g(0,h+.142,.004),a+sign*PI/2,.397,.421,timber,0)
       for(let s of [-1,1])beam(g(0,peak,.274),g(s*Z,h-.025,.274),.121,.121,timber,4)
       if(rise<1.205||id%3!==0&&sign<0)continue
       const az=a+(sign<0?PI:0),outside=Z*.847,off=id===9?-.394:0
       const F=(x,u,z)=>f(sign*(x+off),h+u,sign*(outside+z))
       const at=rise*(1-outside/Z),e=at+.611,roofTop=e+.367,wd=.445
       const back=-Math.min(outside,1.07*Z*(roofTop-at)/rise)
       face(F(-wd,at-.08,0),F(wd,at-.08,0),F(wd,e,0),F(-wd,e,0),0xecdbba,1)
       face(F(-wd,e,0),F(wd,e,0),F(0,roofTop,0),null,0xbd8b61,1)
       cottageLight(F(0,at+.048,.015),az,.387,.396,timber,0)
       for(let b of [-1,1]){
          const x=b*wd,A=b*(wd+.104)
          const U=(dy,z)=>F(x,dy,z)
          face(U(at-.071,0),U(at-.071,back),U(e,back),U(e,0),0xe0be8b,1,.98,F(b,0,0).sub(F(0,0,0)))
          beam(F(x,at,0),F(x,e,.012),.081,.082,timber,4)
          beam(F(A,e,.125),F(0,roofTop,.125),.083,.107,timber,4)
          face(F(A,e,back),F(A,e,.146),F(0,roofTop,.146),F(0,roofTop,back),metals[id%4],4,1,F(b*.367,.54,0).sub(F(0,0,0)).normalize())
          beam(F(A,e,back),F(A,e,.156),.063,.072,0x957049,4)
       }
       beam(F(0,roofTop,back),F(0,roofTop,.17),.072,.091,copper,4)
    }
    if(id%2===0){
      const x=-.61*X,z=-.507*Z
      slab(x,peak-.451,z,.502,1.86,.512,0xcf966b)
      slab(x,peak+.43,z,.571,.128,.567,0xecce9d)
      cap(x,peak+.543,z,.396,0x553928)
    }
    return
 }
 // A four-sided roof with a shallow hollow between the hip rolls. Each
 // pantile course has a separate rolled lip along the eaves.
 const flat=type===3?.552:0,r=type===3?flat:Math.min(X,Z)*.38
 const Z1=type===3?flat:id%2===1?r:0,X1=type===3?flat:id%2===1?0:r
 for(let j=0;j<4;j++){
    const q=PI*.5*j,b=j%2?Z:X,z=j%2?X:Z,t=j%2?Z1:X1,l=j%2?X1:Z1
    const A=(x,y,v)=>f(cos(q)*x+sin(q)*v,y,cos(q)*v-sin(q)*x)

    const N=4*Math.ceil(2*b/.299),M=Math.ceil(Math.hypot(z-l,rise)/.368)
    for(let m=0;m<=M;m++){
       const u=m/M,y=h+u*rise-.11*sin(PI*u),rr=z-(z-l)*u
       for(let i=0;i<=N;i++){
          const pitch=i/N,x=(pitch*2-1)*(b+(t-b)*u)
          const roll=Math.sin(i%4*PI*.25)
          const curl=.045*roll*(1-u),dy=rise-.11*PI*cos(PI*u)
          const p=A(x,y+curl,rr)
          const n=A(.185*Math.cos(i%4*PI*.25)*(1-u),z-l,dy).sub(A(0,0,0)).normalize()
          const c=rgb(roof,.872+.09*roll+.056*sin(87*m+id+Math.floor(i/4)))
          const idx=B.ps.length/3
          vertex(p,n,c,5)
          B.uvs.push([idx,1+(x*.345),.02+.966*u])
          if(m&&i){
             const z=idx-1-N
             B.idx.push(z-1,z,idx,idx,idx-1,z-1)
          }
       }
    }
    beam(A(-b,h-.04,z),A(b,h-.04,z),.14,.118,0x98633f,4)
    const under=(m,side)=>{
       const u=m/M
       return A(side*(b+(t-b)*u),h+rise*u-.11*sin(PI*u)-.073,z-(z-l)*u)
    }
    for(let m=0;m<M;m++)face(under(m,1),under(m,-1),under(m+1,-1),under(m+1,1),timber,4,.77)
 }
 for(let i of [-1,1])for(let j of [-1,1]){
     let p=[X*i,h+.023,Z*j],q=[X1*i,peak+.023,Z1*j]
     const mid=p.map((v,k)=>(v+q[k])*.5)
     mid[1]-=.094
     ridge(p,mid,.148);ridge(mid,q,.148)
 }
 if(type===1){
    ridge([-X1,peak+.014,-Z1],[X1,peak+.014,Z1],.242)
    // Paired pots, iron bands and a projecting clay cap.
    if(id%4!==0){
       const x=id%2?-.931:.827,z=Z*.331
       slab(x,peak-.392,z,.488,1.977,.568,0xe1bb86)
       slab(x,peak+.548,z,.63,.13,.692,0xbc8054)
       for(let b of [-1,1]){
          slab(x,peak+.729,z+b*.137,.195,.299,.195,0xb76138)
          slab(x,peak+.855,z+b*.137,.229,.068,.229,0xd48859)
          slab(x,peak+.891,z+b*.137,.117,.014,.117,0x382f2d,4)
       }
    }
    return
 }
 // The watch houses carry a little open bell loft. Its stone seat,
 // metal spinning and finial follow the same octagonal footprint.
 const ring=(profile,n=12)=>{
    for(let i=0;i<n;i++){
       const p=(k,j)=>{const [r,y]=profile[j],q=TAU*k/n+PI/n;return f(r*sin(q),peak+y,r*cos(q))}
       for(let j=1;j<profile.length;j++)face(p(i,j-1),p(i+1,j-1),p(i+1,j),profile[j][0]?p(i,j):null,profile[j][2],4,.923+.093*cos(1.83*i))
    }
 }
 slab(0,peak+.072,0,1.24,.193,1.24,0xe7cea2)
 ring([[.597,.164],[.563,.231,timber],[.409,.231,0x956747],[.427,.35,0x926646],[0,.35,0x663e23]],8)
 for(let i=0;i<8;i++){
   const q=TAU*i/8+PI/8,x=.498*sin(q),z=.498*cos(q)
   slab(x,peak+.726,z,.094,1.109,.104,0x794327,4)
   slab(x,peak+1.204,z,.167,.166,.167,0xb28150)
   slab(x,peak+.334,z,.138,.173,.138,0xcf9352)
 }
 ring([[0,.531],[.321,.531,0x42331f],[.324,.589,0xad6c2c],[.236,.667,0xca934e],[.196,.941,0xb48243],[.028,1.027,gold],[.028,1.307,gold]])
 ring([[0,1.246],[.758,1.246,0x66442e],[.79,1.326,0xb08040],[.747,1.379,roof],[.519,1.507,roof],[.336,1.738,roof],[.143,2.044,roof],[.066,2.317,roof],[.102,2.367,gold],[.099,2.456,gold],[.049,2.481,gold],[0,2.788,gold]],8)
}

// Little weathered sun blinds. Keep them above the shutter boxes, the
// street lamps and the door, with sag between the two iron stay bars.
const cloth=new Map([
 [1,1],[4,2],[7,0],[10,1],[13,0],[14,2],[23,0],[28,2],[30,0],[31,3],
 [34,1],[38,0],[42,1],[44,3],[48,2],[51,0],[56,2],[59,0],[61,1],[64,2],
 [69,1],[71,0],[74,3],[80,2],[86,0],[89,1],[91,0],[94,2],[97,2]
])
export function shutters({f,w,h,a,beam,face,box},{id,d}){
 if(!cloth.has(id))return
 const ink=cloth.get(id),shade=[0x699894,0xb4664b,0xc08d4a,0x567994][ink]
 const pale=[0xd3dfc0,0xf1d299,0xe1c999,0xb8cfbb][ink]
 const oak=0x7c4a32,dark=0x44433d
 const k=h>5.93&&id%2===0?4.33:2.5
 for(const sign of [-1,1])for(const t of [-1,1]){
   if(facade(id,sign)||sign<0&&id%3===0||t>0&&id%4===0)continue
   const width=Math.min(w*.264,1.14)
   const y=Math.min(h-.157,k+1.293)
   const depth=.561+.051*sin(id+t)
   const F=(x,Y,z)=>f(t*w*.31+sign*x,y+Y,sign*(d*.5+z))
   const edge=(u,v,h=0)=>F((u-.5)*width,-.233*v-.073*sin(.5*PI*v)-.064*sin(u*PI)*v-.07*v*(1-v)-h,.074+(depth-.074)*v)
   for(let i=0;i<7;i++){
      const c=i%2===0?shade:pale,u=i/7,v=(i+1)/7
      for(let j=0;j<5;j++){
         const q=j/5,z=(j+1)/5
         face(edge(u,q),edge(u,z),edge(v,z),edge(v,q),c,4,.977-.057*sin(t*3.16+i))
      }
      for(let j=0;j<4;j++){
         const x=u+j/28,z=x+1/28
         face(edge(x,1,.084+.034*sin(j*PI/4)),edge(z,1,.084+.034*sin((j+1)*PI/4)),edge(z,1),edge(x,1),c,4,.841)
      }
   }
   for(let j of [0,1]){
      const x=(j-.5)*width
      box(F(x,-.294,.035),.062,.667,.084,oak,a,4)
      beam(F(x,-.557,.08),F(x,-.34,depth-.053),.036,.032,dark,4)
      beam(F(x,-.026,.042),F(x,-.34,depth),.038,.043,oak,4)
   }
 }
}
