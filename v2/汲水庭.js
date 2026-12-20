import * as T from 'three'
import {v,PI,TAU,polar,sin,cos,rng,lerp} from './造型.js'
// The western instrument and the spring on the opposite side share
// the same eight pointed star. No collision volume spans the water.
export const cistern={x:20.2,z:-14,a:1.641,b:3.078,level:32.075}
export function rectangle(W,flag){
 const {x,z,a,b,level}=cistern
 const {put,tint,box,beam,sweep,cyl,oval,lathe}=W
 const R=rng(6189428)
 const at=(u,vv,h)=>v(x+u,32+h,z+vv)
 tint('pool')
 const water=new T.PlaneGeometry(2*a+.002,2*b+.002)
 water.rotateX(-PI*.5)
 put(water,v(x,level,z))
 tint('riverbed')
 box(at(0,0,-.188),2*a+.093,.047,2*b+.11)
 // Alternate cream and blue-green tesserae lie under the water, with
 // breaks where a tiny scatter of stones has come to rest on the floor.
 const tess=(A,B,C,D,y)=>{
    const ps=[A,B,C,D].map(([u,t])=>at(u,t,y).toArray()).flat()
    put(W.raw(ps,[0,1,2,0,2,3]))
 }
 for(let [r,d,k,h] of [[.501,.074,48,.154],[.609,.049,53,.154],[1.147,.063,72,.154],[1.294,.039,81,.154]]){
    for(let j=0;j<k;j++){
       if(R()<.118)continue
       const lo=TAU*(j+.037)/k,hi=TAU*(j+.96)/k
       const point=(f,t)=>[f*sin(t),f*cos(t)]
       tint(j%4===0?'ceramic':j%3===0?'patina':'paver')
       tess(point(r,lo),point(r+d,lo),point(r+d,hi),point(r,hi),-h+R(0,.002))
    }
 }
 for(let j=0;j<16;j++){
    const ang=j*PI/8,rad=j%2?.477:1.08
    const star=(r,t)=>[r*sin(ang+t),r*cos(ang+t)]
    for(let s of [-1,1]){
       tint(s<0?(j%2?'chalk':'bronze'):'patina')
       const tile=[star(.119,.03*s),star(.267,.148*s),star(rad,.003*s),star(.275,.012*s)]
       if(s>0)tile.reverse()
       tess(...tile,-.138)
    }
 }
 // Inlaid bands also turn at the corners rather than stopping mid-edge.
 for(let s of [-1,1]){
   for(let line of [-1,1]){
     const dz=line>0?.096:.219,k=line>0?43:39
     for(let i=0;i<k;i++){
        if(R()<.112)continue
        const h=(b-dz)/k,c=(2*i+1-k)*h
        tint(i%4===1?'paver':line===1?'patina':'ceramic')
        box(at((a-dz)*s,c,-.159),.082,.012,h*1.86)
     }
     const count=line===1?21:19
     for(let i=0;i<count;i++){
        if(R()<.078)continue
        const h=(a-dz-.063)/count,c=(2*i+1-count)*h
        tint(i%4===1?'paver':line===1?'patina':'ceramic')
        box(at(c,(b-dz)*s,-.159),h*1.86,.012,.082)
     }
   }
   for(let j=0;j<5;j++){
     const h=.37+.594*j
     for(let d of [-1,1]){
        const p=at(d*(a-R(.121,.558)),s*h,-.162)
        for(let i=0;i<14;i++){
           tint(i%4===0?'dockSlate':i%3!==0?'riverbed':'paver')
           const w=R(.009,.038)
           oval(p.clone().add(polar(R(.02,.241),R(0,TAU),R(0,.007))),w,.531*w,w*R(.666,1.53),R(0,PI),0)
        }
     }
   }
 }
 // Continuous undercourses support a run of shallow weathered steps.
 // Each course shares the mitre. All four approaches can be climbed.
 const rows=[[0,.139,.124],[.139,.241,.106],[.241,.356,.087],[.356,.451,.067],[.451,.535,.048]]
 for(let [index,[lo,hi,y]] of rows.entries()){
   const H=32+y
   for(let s of [-1,1]){
      tint(index===0?'patina':'grout')
      const height=y+.252
      box(at(s*(a+(lo+hi)/2),0,y-.014-height*.5),hi-lo,height,2*(b+hi))
      box(at(0,s*(b+(lo+hi)/2),y-.014-height*.5),2*(a+lo),height,hi-lo)
      for(let long of [false,true]){
         const approx=index===0?.372:index===1?.297:.328
         const count=Math.round(((long?b:a)+hi)*2/approx)
         let u=-1
         for(let j=0;j<count;j++){
            const n=j===count-1?1:2*(j+1+R(-.131,.171))/count-1
            const point=(t,k)=>long?at((a+k)*s,(b+k)*t,.01):at((a+k)*t,(b+k)*s,.01)
            const d=R(.00089,.0021)/(long?b:a)
            const corners=[point(u+d,lo+.0011),point(n-d,lo+.0011),point(n-d,hi-.0011),point(u+d,hi-.0011)]
            if(long?s<0:s>0)corners.reverse()
            tint(index===0?'chalk':index>2?'path':index===1&&j%6===1?'paver':'chalk')
            flag(corners,H+R(-.0016,.0015),index===4?.313:.128,H-.035,1)
            u=n
         }
      }
   }
 }
 // A spring in the shade. Terraced stone hood, ribbed copper finial,
 // water spills from a drilled lip. Two pairs of rope eyes remain.
 const p=(u,y,t=0)=>at(u,-b+t,y)
 tint('chalk')
 for(let [w,d,h,l] of [[.767,.392,.088,.151],[.677,.329,.051,.215],[.574,.302,.267,.364],[.633,.356,.031,.499],[.648,.362,.022,.519],[.579,.338,.053,.551]]){
     box(p(0,l,-.17),w,h,d)
 }
 for(let side of [-1,1]){
   tint('paver')
   lathe(p(.232*side,.23,-.014),[[.057,-.007],[.054,.028],[.037,.036],[.03,.223],[.053,.236],[.061,.249],[.061,.261]],14)
   box(p(.381*side,.236,-.155),.096,.176,.231)
   tint('patina')
   cyl(p(.381*side,.332,-.155),.05,.064,.026,8)
   tint('bronze')
   oval(p(.381*side,.354,-.155),.041,.031,.041,0,1)
 }
 tint('patina')
 box(p(0,.371,-.012),.361,.231,.042)
 const disk=(y,l,h,r,mat,n)=>{tint(mat);beam(p(0,y,l),p(0,y,h),r,r,n)}
 disk(.37,.007,.024,.128,'bronze',36)
 disk(.37,.023,.034,.109,'harbour',32)
 disk(.37,.033,.044,.061,'bronze',24)
 for(let j=0;j<14;j++){
    const rho=j*TAU/14
    tint('bronze')
    beam(p(.077*sin(rho),.37+.077*cos(rho),.034),p(.098*sin(rho),.37+.098*cos(rho),.037),.011,.0032,6)
 }
 disk(.37,.043,.118,.041,'patina',16)
 disk(.37,.086,.11,.047,'oldGold',18)
 disk(.37,.118,.12,.031,'gloom',18)
 tint('chalk')
 lathe(p(0,.577,-.17),[[.153,0],[.148,.031],[.134,.042],[.109,.063],[.116,.079],[.12,.093],[.091,.097],[.078,.119],[0,.128]],24)
 tint('patina')
 oval(p(0,.751,-.17),.069,.094,.069,0,2)
 for(let i=0;i<8;i++){
    const a=i*TAU/8
    tint('bronze')
    const petal=[[.041,.668],[.076,.708],[.073,.744],[.066,.776]].map(([r,y])=>p(r*sin(a),y,-.17+r*cos(a)))
    sweep(petal,[.01,.018,.01,.0009],6,6)
 }
 const stream=(u,d=.0)=>[p(u,.367,.119),p(1.1*u,.358,.184+d),p(u*1.12,.309,.275+d),p(u*1.28,.218,.34+d),p(u,.062,.409+d)]
 tint('springVein')
 sweep(stream(0),[.019,.021,.017,.013,.014],12,19,.049)
 for(let s of [-1,1])sweep(stream(s*.013,.004*s),[.007,.006,.004,.002,.003],6,13,.081)
 for(let i=0;i<26;i++){
    const w=R(.0031,.012),a=R(0,TAU)
    oval(polar(R(.006,.072),a,R(.001,.017),x,z-b+.409).add(v(0,level,0)),w,w*R(.63,1.271),w*.82,a,0)
 }
 for(let s of [-1,1]){
   for(let side of [-1,1]){
      const base=at((a+.067)*s,.813*side,.124)
      tint('patina')
      cyl(base,.035,.049,.02,10)
      const ring=new T.TorusGeometry(.024,.0062,7,20)
      ring.rotateY(s*.267)
      tint('bronze')
      put(ring,base.clone().add(v(0,.03,0)))
   }
 }
 tint()
}
