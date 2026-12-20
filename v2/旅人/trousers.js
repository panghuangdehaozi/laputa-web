import {both,clamp,lerp,bell,spow,smooth,tau,table,spline,offset,mirror,hz,ink,skin,hair,linen,leather,brass} from './pattern.js'
const {sin,cos,abs,max,min,PI,sqrt}=Math
const red=hz(0xc94d4b,2.07),redSeam=0x903032,khaki=hz(0x88795d,2.16),darn=0x624530
import {topline,instep,shaft} from './footwear.js'
export function breeches(b,m){
 const {boy,hip,knee,seat,waist,ankle}=m,col=boy?khaki:red,thread=boy?darn:redSeam
 // Rows are height, outer outline, inner outline, depth, and centre depth.
 // Separate the legs at the gusset and interpolate the upper edges to a common waist.
 const data=boy?[
   [74,54,11,22,1],[76,56,10,24.5,1],[81,59,7,27,0],[91,64,5,30.6,0],
   [103,64.37,6,30.81,-1],[124,61.96,6.26,28.66,-2.18],[138,62.66,7.1,29.81,-.7],
   [154,62.11,6.11,29.76,.3],[175,61.9,5.81,30.74,0],[199,61.79,3.39,30.87,0],[221,60.9,1.42,30.21,-1],
   [235,60.36,-.37,30.5,-1],[258,58.36,-.54,32.3,-1.5],[282,55.5,-.6,32,-1],[300,51,-.9,31.25,0],[313,48,-.6,30.5,0],[319,41.5,-.7,26.3,0]]:
  [[91,37.2,8,14.9,.24],[94,40.5,6,19.3,.42],[99,51,3.35,29.4,.74],[110,62.01,1.17,40.41,-1.2],
   [123,72.65,-.18,41.2,-1.02],[137,76.31,-.61,46.7,-1.54],[149,77.47,-.98,49.27,-1.83],
   [166,76.96,-1.02,51.07,-1.61],[186,73.67,-.62,48.91,-1.48],[203,69.3,-.28,48.3,-1.13],
   [227,66,-.54,47.8,-.69],[244,64,-1.14,46.98,-1.36],[269,60.18,-1.17,45.91,-2],
   [296,52.96,-1.24,40.81,-1.17],[314,40.29,-1.26,31.17,.14],[319,36.21,-.88,26.65,.2],[325,32,-.88,24,0]]
 const rise=boy?234:235
 b.at('hips')
 // Interior gusset and undersides are closed, including when the legs are raised.
 // The leather belt and trouser waistband share the same rotation.
 // Switch influences in a band that has no contribution from either thigh.
 const waistTurn=(x,y)=>(.17+.73*smooth(-7,46,x))*smooth(275,298,y)
 const centre=()=>b.loft((boy?[[249,9,9],[255,33,15],[263,51,23],[293,46,27],[315,42,27],[319,.12,.21]]:
  [[244,9,9],[251,28,13],[260,43,23],[275,48,33],[303,42,32],[318,35,26],[324,.2,.2]]),col,56,4,.91)
 if(boy)b.bend('waist',waistTurn,centre)
 else centre()
 for(let s of both){
   let lo=data[0][0],hi=data.at(-1)[0]
   function surface(u,y,out=0,edge=0){
      // Seam curves may arrive a complete turn away from the patch.
      // Use exactly the same winding when evaluating the folds.
      const start=-s*PI/2
      if(u<start-1e-7)u+=tau
      if(u>start+tau+1e-7)u-=tau
      let [,outer,inner,d,z]=table(data,y)
      // Round the legs in depth, retaining the narrower mouth of the cuff.
      if(!boy){
         d+=(6.72*bell(y-154,38.15)+2.82*bell(y-205,35.54))*smooth(99,128,y)
         z-=1.36*bell(y-125,20.49)+1.39*bell(y-151,24)
         outer-=2.03*bell(y-131.8-4.73*s,5.67)-1.731*bell(y-140.6-4.73*s,6.73)
      }else{
         d+=1.56*bell(y-107,39.1)+1.15*bell(y-170,28.7)
         outer-=(3.12+.372*s)*bell(y-85,28.61)+1.04*bell(y-159,44.31)
         // Fullness above the boot is eased into the back seam. The two
         // hems sit at different heights and pull across the shins.
         outer+=1.08*bell(y-98.67-s*3.82,7.94)+1.279*bell(y-122.19+2.517*s,6.53)
         outer-=1.892*bell(y-108.13-s*3.617,6.733)
         inner-=1.123*bell(y-91.42+3.16*s,7.38)
         d+=2.167*bell(y-110.11+3.84*s,12.78)
         z-=.943*bell(y-109,29)
      }
      let c=cos(u),a=sin(u)*s
      let blend=smooth(rise-18,rise+24,y)
      let x=(outer+inner)*.5+(outer-inner)*.5*spow(a,.95)
      let top=outer*sqrt(max(0,.5+.5*a)),back=edge?edge<0:c<0
      x=lerp(x,top,blend)
      // Restore the depth lost between the two circular sections and
      // the continuous waist. The bias panel bridges the outer thigh.
      let section=lerp(spow(c,.92),(back?-1:1)*sqrt(max(0,.5-.5*a)),blend)
      let arch=.2929+blend*(.231+blend*(.398+.154*blend))
      let center=smooth(.81,.121,a)
      // Interpolate depth on the final ellipse. Adding depth at the
      // end of the join used to put a projecting lip over the seam.
      const dome=sqrt(max(0,1-(x/outer)**2))
      const cross=spow(c,.92)
      const joint=lerp(cross,(back?-dome:dome),1-(1-blend)**(boy?3.193:4.769))
      z+=d*lerp(section*(1+arch*center*blend*(1.-blend)),joint,smooth(-.17,-.956,a))
      let turn=(.43+.32*back)*sin(y*.058+u)
      let fold=bell(y-lo-13,boy?15:18)*(boy?.79:.64)
      let pin=bell(y-hi+12,24)
      let fly=bell(y-rise,24)*smooth(.06,-.41,a)
      let k=fold*(1.81*sin(6*u+.056*y+s*turn)+.94*sin(9*u+.083*y-s*.5))
        +pin*(1.94*cos(8*u+.044*y+s*.62)+1.46*sin(11*u-.018*y+s))
        +.74*cos(4*u+.033*y+s*1.57)*bell(y-knee,70)
        +.49*cos(3*u+s*.17*y)*bell(y-knee,30)
      let line=boy?y-lo-16-.69*(x-hip):y-lo-10-.74*(x-hip)+.011*((x-hip)**2)
      if(boy)k+=(1.62*bell(line+6,5.54)-2.973*bell(line,3.48))*smooth(.15,.84,c)
      if(boy){
         const pinch=y-lo-25+(.52+.167*s)*(x-hip)*s+.185*(x-hip)-.0067*(x-hip)**2
         k+=(-3.2*bell(pinch,3.48)+2.13*bell(pinch+5.46,4.81))*smooth(.09,.83,c)
         k+=(1.21*bell(y-134+.53*s*(x-hip),5.54)-1.731*bell(y-130+.55*s*(x-hip),4.58))*smooth(.54,.903,c)
         k+=bell(y-lo-26,20)*sin(4*u-y*.029*s)*1.11
         const lee=y-106.14+(s<0?-.438:.637)*(x-39)+.012*(x-39)**2+s*2.21
         const welt=y-95.06+(s<0?-.276:.263)*(x-28)+.0112*(x-28)**2
         const kick=y-123.81+(s<0?.492:-.223)*(x-37)
         k+=smooth(.012,.67,c)*bell(x-41.38,21.32)*(-3.11*bell(lee,3.711)+2.37*bell(lee-6.14,5.49))
         k+=smooth(.271,.93,c)*bell(x-23.62,14.18)*(-1.61*bell(welt,2.964)+.987*bell(welt+3.21,3.771))
         const selvedge=y-92.-.53*s*(x-38.47)+.011*(x-38.47)**2
         k+=smooth(.106,.76,c)*bell(x-41.47,23.13)*(1.697*bell(selvedge,5.037)-1.714*bell(selvedge+4.93,3.237))
         k-=smooth(.126,.72,c)*bell(x-38.26,18.82)*bell(kick,3.59)*1.43
         const brake=y-104.26-.288*z*s+s*3.62
         k+=smooth(.33,.87,a)*(-2.03*bell(brake,4.82)+1.15*bell(brake+8.63,6.957))
      }
      let sag=y-knee+9+(s<0?.39:-.35)*(x-hip)
      if(boy)k+=(-2.87*bell(sag,3.84)+1.83*bell(sag+6.8,5.06)-1.41*bell(sag+11.67,2.86))*smooth(-.22,-.81,c)
      let cr=y-rise-abs(x)*.72
      k-=(back&&!boy?.41:2.3)*bell(cr,4.26)*fly
      // Tension gathers below the two waistband seams, relaxes over the
      // thigh and stacks at the back of the knee and the bound cuff.
      if(back){
        let pull=y-rise-(boy?-.16:.146+.041*s)*x+.0048*x*x
        let cowl=bell(x-21,boy?28:29)*smooth(-.03,-.81,c)
        let groin=bell(pull,4.38)*(-2.73)+bell(pull-6.12,6.39)*2.31
        let fan=y-rise+3.6+x*(boy?.493:.521)
        k+=cowl*(groin-2.81*bell(fan,3.62)+1.79*bell(fan+6.18,4.7))*(boy?1:.445-.066*s)
        if(boy){
        let diagonal=y-lo-(boy?19:23)-(x-hip)*(.62+.122*s)
        k+=(-2.17*bell(diagonal,3.18)+1.24*bell(diagonal-5.3,3.37))*smooth(-.072,-.69,c)
        k+=1.71*bell(x-32,26)*cos(u*5.4+.032*y+s*.51)*bell(y-knee-18,42)*smooth(-.06,-.39,c)
        k+=1.113*bell(y-129,41)*cos(u*9.6+.061*y)*smooth(-.11,-.79,c)
        let span=24,fp=(x-34)/span
        let drape=y-131.32-(.458*s*fp+.79*fp*fp)*span*.621
        let ridge=bell(drape,5.14)
        k+=smooth(.18,-.71,c)*bell(fp,1.13)*(-2.02*ridge+1.84*bell(drape-9.45,8.08))
        }else{
           // One broad horseshoe under the knee with the cloth suspended
           // on either side. Let the fold die away at both seam lines.
           const dx=x-31.98-3.57*s
           const arch=145.874+3.179*s+(.0534-.0081*s)*dx*dx+(.217*s-.102)*dx+2.073*sin(dx*.173+.62*s)
           const crease=y-arch
           const rounding=smooth(-.091,-.848,c)*bell(dx,30.16-3.41*s)
           k+=rounding*(-1.827*bell(crease,6.423)+1.412*bell(crease-8.7,7.72))
           const hem=y-101.47-(.0156+.0047*s)*dx*dx-.16*dx*s-1.853*sin(.129*dx-s)
           k+=smooth(.018,-.741,c)*(-2.13*bell(hem,4.37)+1.93*bell(hem-6.41,6.36))
        }
      }else if(!boy){
        let dx=x-34.37-1.731*s
        let arch=y-104.2-(.025+.0067*s)*dx*dx-.174*s*(x-37)-1.7*sin(dx*.172+s)
        let pull=y-113.27+.425*s*dx+.0093*dx*dx
        k+=smooth(.12,.764,c)*bell(dx+11*s,17.1)*(-1.23*bell(pull,4.28)+.54*bell(pull-6.72,3.97))
        k+=(-2.39*bell(arch,3.8)+2.17*bell(arch-7,5.21))*bell(x-36,26)*smooth(.0,.69,c)
      }
      if(!boy){
         // The cuff folds back on itself, the forward edge gathers
         // higher than the trailing side when the leg moves.
         const vent=y-(115.69+3.83*s+.573*s*z+.0163*z*z)
         const turn=y-126.16+.51*z-.0044*z*z+4.871*s
         const pinch=smooth(.35,.87,a)*bell(z-6.2*s,37)
         k+=pinch*(-3.641*bell(vent,4.57)+2.174*bell(vent-6.4,4.74)
            -2.18*bell(turn,4.117)+1.778*bell(turn-6.53,5.12))
      }
      let lock=smooth(.6,10.1,x)
      if(!boy){k+=(-2.41*bell(y-237-x*.98,3.9)+.87*bell(y-241-x*.98,5.7))*bell(x-9,11);k-=1.18*bell(y-115+(x-29)*.98,5.32)*bell(x-21,17)*smooth(-.04,.672,c)}
      z+=(out+k*lock)*c
      x+=(out+k)*a*lock
      if(blend>.01&&a<0)x-=.047*blend*smooth(0,-.2,a)
      // Soft pressed seam in the feet-together stance. The inner walls
      // touch along the fold rather than occupying one another's volume.
      if(!boy&&y<rise+5){
         const allow=(seat-y)*.014001+.038,slack=allow-x
         x+=.5*(slack+sqrt(slack*slack+.083))*(1-smooth(218,rise+5,y))
      }
      return [s*x,y,z]
   }
   function draw(y0,y1,n,steps,top){
      b.patch(steps,n,(u,v)=>surface(u*tau-s*PI/2,lerp(y0,y1,v),0,u===0?s:u===1?-s:0),col,!top)
      if(top){
        b.patch(steps,6,(u,v)=>{
          let y=lerp(y0,min(y1,rise+33),v)
          let a=surface(-s*PI/2,y,0,-1),d=surface(-s*PI/2,y,0,1)
          return [a[0],y,lerp(a[2],d[2],s>0?1-u:u)]
        },col,false)
      }
      for(let r of top?[PI*.5]:[PI*.5,-PI*.5]){
       b.cut(b.edge(y=>surface(s*(r+.06*sin(y*.032)),y,.16),y0,y1,30),.47,thread)
       if(boy&&r>0)b.cut(b.edge(y=>surface(s*(r+.06*sin(y*.032)+.054),y,.16),y0,y1,25),.29,0xc4ae86)
      }
      if(top){
        for(let r of boy?[-1.08,-.38,.131,.88,2.21,3.17,3.87]:[-.64,.08,.87,2.31,2.98,3.93]){
           let p=hi-(boy?17:11)
           b.cut(b.edge(t=>surface((r-.079*t+.028*sin(t*3))*s,p-(14.9+16*abs(cos(5*r+1.6)))*t,.124),0,1,15),boy?.4:.564,thread)
        }
        // The soft gusset and knee accents use the cloth's own undeformed
        // coordinates. They bend with the weave instead of hovering over it.
        if(boy){
          for(let j of [-1,1]){
            b.cut(b.edge(t=>surface(s*lerp(-1.01,-.18,t),rise+3+t*(18+4*j),.31),0,1,12),.419,thread)
          }
          b.cut(b.edge(t=>surface(s*lerp(.82,1.37,t),302-34*t,.43),0,1,14),1.04,thread)
          for(let k of [0,4]){
           b.cut(b.edge(t=>surface(s*lerp(2.99,3.98,t),275+k+1.42*sin(t*3.14),.52),0,1,12),.57,thread)
          }
        }
      }else{
        for(let j of [-1,0,1]){
          const extent=(boy?12.34:11.5)+4.08*cos(j*4.18+s*1.17)+1.615*(j-1)
          const bias=boy?.114*cos(s+j*3.88):.081*s
          const f=t=>j*.679+bias+(j*.187-.111*s)*t+.025*sin(5.11*t)
          b.cut(b.edge(t=>surface(s*f(t),lo+4.224+extent*t,.194),0,1,15),boy?.347:.44,thread)
        }
        if(boy)patchKnee(b,s,knee,surface)
      }
   }
   let divide=knee+64
   b.at('hips')
   b.bend((x,y)=>boy&&y>275?'waist':'leg'+s,(x,y,z)=>{
      if(boy&&y>275)return waistTurn(x,y)
      const w=smooth(boy?275:seat+46,divide,y)
      const mix=lerp(1.,lerp(.046,1,smooth(1,17,abs(x))),smooth(divide,rise+12,y))
      if(boy)return w*mix
      // On raising the knees, let the underside turn with
      // the leg. Anchor the front seam higher against the waist before the knee closes so the panels fold outside their lining.
      const front=smooth(4,32,z)*(1.-smooth(9,25,abs(x)))
      return w*lerp(mix,lerp(1.,lerp(.023,1,smooth(.79,17,abs(x))),1-(1.-smooth(divide,rise+9,y))**2.32),front)
   },()=>draw(divide,hi,88,52,true))
   b.at('leg'+s)
   b.bend('knee'+s,(x,y,z)=>{
     const reach=boy?51:57.5,t=clamp(.5+(knee-y)/(2*reach))
     // Keep the common edge attached at zero bend so both panels receive
     // the same pressure correction at the thigh / calf split.
     const gathered=t+(boy?.006:.034)*sin(t*tau)
     return max(.000002,gathered)
   },()=>draw(lo,divide,88,86,false))
   b.at('knee'+s)
   let trim=boy?[[70.27,19.3,20.62],[71.12,21.13,22.93],[76.4,22.27,23.18],[82,21.04,22.04]]:
                        [[82.66,13.7,16.3],[84.1,16.43,18],[92,17.55,19.83],[95,16.42,18.94]]
   let f=b.loft(trim.map(([y,x,z])=>[y,x,z,0,s*hip]),boy?linen(0x877654):linen(0xb73335),38,3,1,([x,y,z],u)=>[x,y+(boy?1.344:1.081)*sin(3*u+s*.32)+.056*(x-s*hip)+.491*cos(u*2+s*2.09)+.626*sin(5*u+1.73*s)*smooth(trim[0][0],trim[3][0],y),z])
   for(let h of [trim[1][0],trim[2][0]])b.contour(b.edge(u=>f(u,h)),.53,thread)
   const calf=boy?[shaft,[64,12.59,14.42],[71,12.81,14.72],[83,13.43,16.4]]:
    [topline,[22.01,10.758,19.858,6.24],[23.89,10.524,17.18,5.01],[28,9.674,13.31,2.09],[34.7,9.4,11.24,.48],[39.16,9.28,11.03,.06],[60,11.14,13.11],[83,12.41,14.37],[88.62,12.64,14.55]]
   // End the exposed shin inside the binding. At a deep bend a rigid
   // extension above it could emerge through the gathered outer cloth.
   let shin
   b.bend('shoe'+s,(x,y)=>smooth(ankle+14,ankle-(boy?11:8.1),y),()=>{
     shin=b.loft(calf.map(([y,x,z,d=0])=>[y,x,z,d,s*hip]),skin(boy?0xf4c090:0xf6d7b9),boy?64:52,5,1,([x,y,z],a)=>[x,y+(boy?0:instep(a)*smooth(34.27,topline[0],y)),z])
     })
   // The turned-under fabric meets the calf on the same joint. Follow
   // the actual asymmetric lower edge and roll back inside the binding.
   b.patch(8,38,(u,v)=>{
      const a=u*tau,foot=f(a,trim[0][0])
      const y=foot[1]+(boy?2.07:2.216)*((1-v)**2)-.295*sin(PI*v)
      const [x,,z]=shin(a,y),k=.132+.126*sin(PI*v)
      const t=v*v*(1.92-.92*v)
      return [lerp(x+k*sin(a),foot[0],t),y,lerp(z+k*cos(a),foot[2],t)]
   },hz(boy?0x73624f:0x932b32,2.092))
 }
 b.at('hips')
 if(boy){
   b.bend('waist',waistTurn,()=>{
     b.cut([[0,316,31.1],[0,297,31.1],[0,277,31.47],[0,259,31.6],[0,245,26.3]],.82,darn)
     b.cut([[9.17,316,31.42],[9.67,294,31.79],[9.46,272,31.81],[5.82,269,32],[0,267,31.98]],.45,darn)
   })
 }
}
function patchKnee(b,s,k,surf){
 const left=s<0
 // Different scraps of canvas: one has a slanting running repair, the
 // opposite is pulled towards its outside corner and darned near the top.
 function sample(u,v,e=0){
    const x=left?lerp(-.691,.56,u):lerp(-.458,.676,u)
    const a=x+(left?-.188:.226)*(v-.5)+.023*cos((left?8.1:11.62)*v+.78*s)+.012*sin(13.6*v+u*2+s)
    const torn=left?-.964*bell(u-.21,.127)*(1-v):1.04*bell(u-.77,.09)*v
    const y=k-(left?20.79:17.12)+v*(left?49.87:41.73)+1.42*sin(4.53*u+2.6*v+s)
      +.64*sin((left?10.84:13.31)*u-1.17*s)+.43*cos(23*u+2.38*v+s)+s*4.617*(u-.5)+torn
    return surf(a,y,1.04+.28*sin(5*v+s)*sin(u*2.71)+.137*cos(u*8.7+v*12.41)+e)
 }
 b.patch(36,39,(u,v)=>sample(u,v),linen(left?0xa3997d:0x998661),false)
 for(let j=0;j<4;j++){
   const p=(u,w=0,e=0)=>j===0?sample(u,w,e):j===1?sample(1-w,u,e):j===2?sample(1-u,1-w,e):sample(w,1-u,e)
   b.patch(4,39,(u,v)=>p(u,.009*v,-.951*v),linen(0x816a4b),false)
   b.contour(b.edge(u=>p(u),0,1,37),.381,darn)
   let count=(left?[6,4,5,3]:[4,6,3,5])[j]
   for(let q=0;q<count;q++){
     const t=(q+.495)/count+.029*cos(j*23.7+q*5.43+s*8.34)
     const dx=.033*sin(4.112*q+1.38*j+4.1*s),len=.055+.015*cos(q*17.13)
     const thread=[p(t-dx,-.043,-1.421),p(t-dx*.6,-.025,-.28),p(t,.004,.481),p(t+dx,len,.22),p(t+dx,len+.008,-.52)]
     b.stroke(thread,.327,linen((q+j)%4===0?0x93775a:0x70533a),{n:7,steps:12})
   }
 }
 const patches=left?[[.14,.055,.047,.143,4],[.799,.874,.145,.047,2]]:[[.767,.157,.144,-.086,5],[.068,.651,.196,.119,3]]
 for(let [x,y,dx,dy,r] of patches){
    for(let i=0;i<r;i++){
       let p=x+(i/r)*dy,q=y-(i/r)*dx
       b.cut([sample(p,q,.164),sample(p+.474*dx,q+.511*dy,.253),sample(p+dx,q+dy,.18)],.294,0x806446)
    }
 }
}
