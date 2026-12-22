import {crossing} from './泉桥.js'
import {fountain,plantings as wellBeds} from './泉亭.js'
import * as T from 'three'
import {D,rng,polar,PI,TAU,sin,cos,max,min,lerp,v,facade} from './造型.js'
import {colored} from './彩绘.js'

// The channels follow the grade between the walls. Two are fed by the
// springs high in the garden. A smaller tributary starts at the western walk.
export const channels=[
  {angle:9.858,b:1.848,top:0,end:-25.16,split:false},
  {angle:-136.26,b:1.539,top:0,end:-22.19,split:true},
  {angle:-66.845,b:1.128,top:1,end:-17.82,split:false}
]
const heads=[[34.774,32.403],[42.166,23.879],[50.109,12.923]]
// Shared by the stonework and the foot-level water test. The reaches
// overlap in plan at a waterfall but never in height.
export const laneDepth=.034
function reach(b,top,j){
   const [end,H]=heads[j],w=b*(.827+j*.076)
   const start=j===top?(j?39.67:31.477):heads[j-1][0]-.542
   return {start,end,H,w}
}
export const reaches=channels.flatMap(({angle,b,top})=>{
   const list=[]
   for(let j=top;j<3;j++)list.push({...reach(b,top,j),s:sin(angle*D),c:cos(angle*D)})
   return list
})
// Local X across the water, Z points out over the lip of the city.
// A given bridge has identical dimensions for the masonry, the stair
// solver, the pedestrian map and the transition into the adjoining lane.
export const spans=channels.flatMap(({angle,b,top},ci)=>{
   const list=[]
   for(let j=top+1;j<3;j++){
      const az=angle*D,d=j===1?38.93:47.327,H=heads[j][1]
      const w=b*(.827+j*.076)
      const width=w+2.088,half=width*.5
      const floor=j===1?23.678:ci===1?12.678:12.697
      const crest=H+.304,bulge=ci===0?.191:ci===1?.168:.223
      const N=Math.ceil((crest-floor)/.01992),going=j===1?.0362:.0356
      const L=N*going
      const across=(x,z=d,h=floor)=>polar(z,az,h).add(polar(x,az+PI/2,0))
      const landings=[]
      for(let side of [-1,1]){
         const nose=half+L
         const link=ci===0&&j===1&&side<0
         const arc=13.786*D
         const reach=link?39.117*sin(arc):j===1?ci===0?5.034:4.172:ci===0?side===1?3.81:3.937:ci===1?4.332:side===1?3.828:3.062
         const offset=link?39.117*cos(arc)-d:j===1?(ci===0&&side>0?-.539:.049):ci===0?.286:ci===1?.093:side===1?-.098:-.044
         const threshold=j===1?ci===0?23.718:23.676:ci===1?12.673:ci===2&&side>0?12.667:12.694
         const inside=ci===0&&j===1&&side===1
         const slope=ci===0&&j===1?(side>0?-.131:-.245):0
         const centre=t=>offset*t*t*(3-2*t)-(link?1.033*sin(PI*t)**2:0)
            +slope*(reach-nose)*t*t*t*(t-1)
         const point=(t,q=0,k=0)=>{
            const f=t*t*(3-2*t)
            const edge=inside?.133:link?.24:0
            const x=lerp(nose,reach,t)+q*f*edge
            return across(side*x,d+centre(t)+q,lerp(floor,threshold,t)+k)
         }
         landings.push({nose,reach,side,point,inside,offset,centre,slope})
      }
      list.push({ci,j,w,d,az,H,width,half,floor,crest,bulge,N,L,going,across,landings})
   }
   return list
})
export function overSpan(p,m=.02){
 for(const {az,d,landings,floor} of spans){
    if(Math.abs(p.y-floor)>1.36)continue
    const x=p.x*cos(az)-p.z*sin(az)
    const {nose,centre,reach}=landings[x<0?0:1]
    const dx=Math.abs(x)
    if(dx>reach+.179+m)continue
    const t=max(0,min(1,(dx-nose)/(reach-nose)))
    if(Math.abs(p.x*sin(az)+p.z*cos(az)-d-centre(t))<.489+m)return true
 }
 return false
}
export const falls=[]
for(const [ci,c] of channels.entries()){
  for(let j=c.top;j<3;j++){
    const [r,y]=heads[j],lo=j===2?c.end:heads[j+1][1]
    const w=c.b*(.827+j*.076),distance=(j===2?1.761:ci===0&&j===1?.716:ci===2?.659:1.127)*Math.sqrt((y-lo)/11)
    if(c.split&&j!==1){
       for(let sign of [-1,1])falls.push({ci,level:j,r,y,lo,w:w*.414,angle:c.angle*D,dx:sign*w*.291,reach:distance*(sign===1?.894:1.19)})
    }else falls.push({ci,level:j,r,y,lo,w,angle:c.angle*D,dx:0,reach:distance})
  }
}
export function waterway(p,margin=0){
 const r=Math.hypot(p.x,p.z)
 if(r<29||p.y<0||p.y>36.5)return false
 return channels.some(({angle,b,top})=>{
   let a=angle*D,d=p.x*sin(a)+p.z*cos(a),x=p.x*cos(a)-p.z*sin(a)
   if(d<(top?38.78:29.931)-margin||d>51.96+margin||Math.abs(x)>b*.521+.421+margin)return false
   const H=d<35?32.58:d<42.4?24.05:13.13
   return p.y<=H+2.81+margin&&p.y>=H-13.1-margin
 })
}
export function waterways(W){
 wellBeds.length=0
 const {box,put,lathe,tint,group,beam,oval}=W
 group('cataracts','引水廊、双泉与城外泄水口','stone')
 const rand=rng(157314)
 for(let [ci,{angle,b,top,split}] of channels.entries()){
    const A=angle*D
    const loc=(x,y,r)=>polar(r,A,y).add(polar(x,A+PI/2,0))
    const block=(x,y,r,w,h,d)=>box(loc(x,y,r),w,h,d,A)
    for(let j=top;j<3;j++){
       const {start,end,H,w}=reach(b,top,j)
       const spring=j===top,L=end-start
       const centre=(start+end)/2
       const apron=ci===2?.249:.62,width=w+apron
       let deck=j===0?32:j===1?23.49:12.48
       // A pair of through-arches carry the aqueduct over the missing walks.
       if((ci===0&&j===1)||(ci===1&&j===2)){
          const r=j===1?36.787:44.25
          const y0=j===1?20.766:9.561
          const X=j===1?5.6:6.28
          const gap=.219
          const holes=[-1,1].map(s=>[s*X*.239,.029,X*.422,deck-y0-.29,1,.088])
          // Very large bending radius approximates a straight, two-bay frame.
          const span=X/160
          const arch=facade(W,160,span,0,deck-y0,width+.29,holes)
          const O=loc(-160,y0,r)
          put(arch,O,A+PI/2)
          block(0,deck-.146,r,width+.655,.322,X+.497)
          for(let x of [-1,1]){
             block(x*(width*.5+.137),deck-.254,r,.19,.174,X+.416)
             for(let k of [-1,0,1]){
                let P=loc(x*(width*.5+.086),y0,r+k*X*.468)
                lathe(P,[[.191,0],[.219,.197],[.137,.26],[.14,1.964],[.211,2.061],[.232,2.178]],12)
             }
          }
          // Main struts are embedded in the lower walls on either side.
          for(let x of [-1,1])for(let s of [-1,1]){
             beam(loc(x*width*.371,deck-3.791,r+s*(X*.5+.298)),loc(x*width*.371,y0+.132,r),.238,.191,9)
          }
       }
       // Choose bays over solid paving, clear of the bridge and the weirs.
       const N=Math.ceil(L/.47),bay=L/N
       const gate=j===0?(ci?3:2):j===1?(ci===2?4:12):16
       const lo=start+gate*bay,hi=lo+bay,mid=(lo+hi)/2
       // Narrow the supporting slabs under this opening so they do not
       // protrude through the outside stairs.
       const course=(y,width,height,pad)=>{
          block(0,y,(start+lo-pad)/2,width,height,lo-start+pad)
          block(0,y,(end+hi+pad)/2,width,height,end-hi+pad)
          block(0,y,mid,w+.427,height,bay)
       }
       tint('pier')
       course(H-.306,width+.42,.429,.021)
       tint('lane')
       course(H-laneDepth-.0575,width+.372,.115,.0075)
       tint('canal')
       // Top plane and two halves of exposed, translucent-looking water.
       block(0,H-.051,centre,w+.029,.102,L+.013)
       for(let sign of [-1,1]){
          const x=sign*(w*.5+.104)
          tint('slab')
          // Open one bay between piers. Continue the stairs down both
          // sides of the sill so the sunken channel is also escapable.
          block(x,H-.022,(start+lo-.026)/2,.219,.392,lo-start+.026)
          block(x,H-.022,(end+hi+.026)/2,.219,.392,end-hi+.026)
          block(x,H-.102,mid,.219,.232,bay)
          block(sign*(w*.5-.047),H-.045,mid,.083,.07,bay)
          const pavement=[32.03,23.62,12.635][j]
          const steps=Math.ceil((H+.014-pavement)/.022)
          const tread=([1.13,.85,1.34][j]-.2135)/steps
          for(let m=1;m<=steps;m++){
             const top=lerp(H+.014,pavement,m/steps)
             block(sign*(w*.5+.2135+(m-.5)*tread),top-.18,mid,tread,.36,bay)
          }
          for(let k=0;k<N;k++){
             const r=lerp(start,end,(k+.5)/N)
             tint('paver')
             const cap=H+.215+rand(-.004,.004)
             if(k!==gate)block(x,cap,r,.291,.091,bay-.007)
             if(k!==gate&&(k%4===2||k===N-1)){
                const X=x+sign*.115
                tint('pier')
                block(X,H-.093,r,.296,.693,.288)
                block(X,H+.247,r,.361,.116,.348)
                tint('patina')
                block(X,H+.335,r,.225,.046,.207)
             }
          }
          tint('stone')
          for(let k=0;k<3;k++){
             const side=sign*(.5*w+.222)
             block(side,H-.464-.179*k,end-.643-.112*k,.381-.051*k,.198,1.343-.21*k)
          }
          // Bronze cheeks of the spout and the small eye under the lip.
          tint('patina')
          block(x,H-.087,end+.007,.229,.591,.111)
          tint('bronze')
          put(new T.TorusGeometry(.091,.026,6,15),loc(x,H-.137,end+.091),A)
       }
       if(split&&j!==1){
          tint('stone')
          block(0,H+.06,end-.364,w*.158,.226,.748)
          block(0,H+.204,end-.217,w*.175,.063,.457)
          tint('bronze');block(0,H+.028,end+.007,w*.183,.154,.062)
       }
       if(spring){
          tint('slab')
          const h=ci===2?1.37:1.893
          const r=start+.258
          block(0,H-.289,r,w+1.579,.366,1.406)
          // The spring opening is open to an inset wall with a carved lintel.
          const F=facade(W,r,(w+1.014)/r,0,h,.57,[[0,.019,w+.038,h-.337,1,.064]])
          put(F,v(0,H-.052,0),A)
          fountain(W,A,H,w,h,r,ci)
          for(const sign of [-1,1]){
             tint('chalk')
             const p=loc(sign*(w*.51+.14),H,r+.311)
             lathe(p,[[.22,-.122],[.246,.089],[.241,.211],[.173,.264],[.133,h-.426],[.204,h-.292],[.238,h-.174],[.244,h+.014]],14)
             tint('patina')
             for(let q of [.28,h-.394])W.cyl(p.clone().add(v(0,q,0)),.183,.182,.044,12)
             tint('paver')
             block(sign*(w*.5+.369),H+.162,r-.384,.176,.89,1.459)
          }
          tint('chalk')
          block(0,H+h-.023,r,w+1.441,.162,1.228)
          tint(ci?'verdigris':'roof')
          block(0,H+h+.121,r,w+1.494,.134,1.354)
          for(let sign of [-1,1]){
             const q=loc(sign*(w*.5+.473),H+h+.194,r)
             lathe(q,[[.161,0],[.143,.147],[.085,.183],[0,.346]],16)
          }
          tint('bronze')
          put(new T.TorusGeometry(.189,.045,6,24),loc(0,H+h-.224,r+.351),A)
          oval(loc(0,H+h-.229,r+.353),.122,.12,.072,A,1)
       }
       if(!spring)crossing(W,spans.find(a=>a.ci===ci&&a.j===j))
    }
 }
}
