import {both,lerp,bell,spow,smooth,tau,offset,skin,linen,leather,brass} from './pattern.js'
const {cos,sin,abs,PI}=Math
// Shared last measurement. The skin and the lining meet on this ellipse.
// The whole opening belongs to the foot even during a raised-heel pose.
export const topline=[20.723,10.92,21.28,6.94]
// Both sides of the opening share the dip in front and the raised heel cup.
export function instep(a){
   let f=cos(a)
   return 1.762*smooth(-.071,-.983,f)-3.85*smooth(-.68,.91,f)-.727*sin(a)*sin(a)
}
export const shaft=[58.48,12.536,14.37]
export function footwear(b,m){
 for(let s of both){
   if(!m.boy)makeShoe(b,m,s)
   else{
      // The boot quarter turns with the shin while the outsole rolls with
      // the foot. The two rotations share the ankle, not the knee pivot.
      b.bone('stock'+s,'knee'+s,s*m.hip,m.ankle,0)
      b.bend('stock'+s,(x,y,z)=>{
         let t=Math.min(1,Math.max(0,(y-20.65)/36.18))
         return t*(1-.36*(1-t)*(1-2*t))*(1-smooth(25,39,z))
      },()=>makeShoe(b,m,s))
   }
 }
}
function makeShoe(b,m,s){
   const {boy,hip}=m,x=s*hip
   b.at('shoe'+s)
   const upper=leather(boy?0x7e5841:0x85563c),sole=leather(boy?0x583224:0x693d27),rim=leather(boy?0x704027:0x905d42),thread=0x3d201c
   const outsole=boy?[[ .25,20.14,42.6,20],[1.41,22.27,44.36,20],[4.63,22.42,44.75,20],[5.957,21.97,44.26,20]]:[[.2,13.69,32.06,15],[.79,15.34,33.87,15],[2.76,16.79,34.16,15],[4.27,16.88,33.56,15]]
   const shape=([px,y,z],a)=>{
     let fore=smooth(7,41,z),heel=1-smooth(-20,12,z)
     let arch=bell(z-10,12)
     // The heel breast meets the recessed waist of the sole with a short bevel.
     const notch=boy?smooth(.33,5.46,z)*smooth(31.4,4.3,z):smooth(-.88,3.79,z)*smooth(24.2,2.47,z)
     let throat=boy?0:smooth(12.6,20.5,y)
     let rise=(boy?2.1: .81)*arch*(1-smooth(2,14,y))
       +(boy?3.962:1.593)*notch*(1-smooth(1.42,boy?20:13,y))
       +(boy?2.86:2.26)*smooth(boy?47:39,boy?65:49,z)*(1-smooth(6,22,y))
     if(!boy)rise+=instep(a)*smooth(3.9,21,y)+1.39*sin(a)**4*(1.-smooth(3.,14.1,y))
     else rise+=smooth(47.,63.,y)*(-6.645*smooth(.782,.941,cos(a))+.612*cos(4*a+.2*s))
     const trim=boy?1:1.-(.188-.116*throat)*heel-.177*fore-.066*arch
     return [x+(px-x)*(1-(.14-.094*throat)*heel-(.136-.088*throat)*arch+.023*fore)*trim-s*(boy?1.66:1.2)*fore*(1-.921*throat),
       // The supple flat turns up at the toe. Keep the heel bed firm
       // while paring down the lip and extending the rounded vamp.
       y+rise-(boy?0:(1.43+.576*fore)*smooth(.34,4.58,y)*(1-smooth(6.7,17.81,y))),
       z+(boy?0:2.342*smooth(21,48,z)*(1-smooth(11.6,20.41,y)))]
   }
   const last=(rows,col,n=96)=>b.loft(rows.map(([y,r,d,z])=>[y,r,d,z,x]),col,n,4,boy?.923:1.053,shape)
   const welt=last(outsole,sole,144)
   // Sweep a strip from heel to toe instead of closing the footprint
   // with a fan. The underside now follows the heel break all the way across.
   b.patch(72,7,(u,v)=>{
     const a=PI*(1-v)
     const [L,y,z]=welt(-a,outsole[0][0]),[R]=welt(a,outsole[0][0])
     return [lerp(L,R,u),y+.06*sin(u*PI)*sin(v*PI),z]
   },sole,false)
   for(let level of (boy?[1.513,3.32]:[1.42])){
     for(let sign of both){
       b.cut(b.edge(t=>welt(sign*t,level+.241*cos(3.83*t)),1.911,PI,33),boy?.282:.12,0x3f241b)
     }
   }
   b.contour(b.edge(a=>welt(a,boy?5.24:3.16),0,tau,60),boy?.61:.37,boy?thread:0x592f23)
   const shoe=last(boy?
      [[5.73,22.16,44.48,20],[9.1,22.39,44.46,20],[13.4,21.79,43.75,19.49],[19,20.36,40.6,17.3],[22.47,19.95,37.7,14.71],[25.52,19.43,32.5,10.6],[29.3,18.72,28.12,6.23],[36.44,18.18,23.45,2.33],[41.45,17.24,21.13,1.15],[47.5,18.96,21.46,.67],[52,17.81,20.17,.29],[56.3,18.25,20.5,.45],[60,19.29,22.1,.52],[63.1,18.81,21.46,.57]]:
      [[3.47,16.51,33.11,14.9],[7.81,17.94,34.16,14.8],[11.39,17.38,33.54,14.04],
       [14.56,15.92,31.26,12.82],[17.12,15.08,28.38,10.46],
       [19.8,14.49,24.45,7.79],[21,14.086,23.838,6.661]],upper,84)
   b.stroke(b.edge(a=>shoe(a,boy?8.1:5.85),0,tau,68),boy?.78:.426,rim)
   // Tiny offset stitches sit in the welt and follow the arched instep.
   const count=boy?53:41
   for(let j=0;j<count;j++){
      let u=(j+.031*s)/count
      const path=b.edge(f=>{
        const a=tau*(u+f/count)
        return offset(shoe(a,boy?7.68:5.67),.618*sin(a),.393,.622*cos(a))
      },.091,.61,5)
      b.stroke(path,boy?.188:.159,linen(boy?0xc38e56:0xbc8050),{steps:7,n:5})
   }
   if(!boy){
     b.patch(6,52,(u,t)=>{
       const [y,sw,sd,cz]=topline
       const [px,py,pz]=shoe(tau*u,21)
       return [lerp(px,x+sw*sin(tau*u),t),lerp(py,y+instep(tau*u),t)+.416*sin(PI*t),lerp(pz,cz+sd*cos(tau*u),t)]
     },[0x723725,3.19])
     b.contour(b.edge(a=>shoe(a,20.94),0,tau,96),.524,0x6a3727)
     b.stroke(b.edge(a=>shoe(a,19.41),0,tau,96),.25,leather(0xc38756))
     for(let i of both)b.cut([shoe(i*1.46,4.63),shoe(i*1.48,9.5),shoe(i*1.61,16.2),shoe(i*1.67,20)],.31,0x713e2e)
     return
   }
   b.patch(7,64,(u,t)=>{
      const [px,y,z]=shoe(tau*u,63.1)
      const [level,w,d]=shaft
      return [lerp(px,x+w*sin(u*tau),t),lerp(y,level,t)+.746*sin(t*PI),lerp(z,d*cos(u*tau),t)]
   },[0x503229,3.19])
   b.contour(b.edge(a=>shoe(a,62.56),0,tau,72),1.03,thread)
   b.stroke(b.edge(a=>shoe(a,60.3),0,tau,72),.43,leather(0xc88e5c))
   for(let side of both){
     b.cut([shoe(side*1.18,6.89),shoe(side*1.09,13.9),shoe(side*.97,19.4),shoe(side*.66,22.93),shoe(side*.28,24.64),shoe(.0,24.89)],.71,thread)
     b.cut([shoe(side*2.27,6.8),shoe(side*2.21,17.24),shoe(side*2.11,25.36),shoe(side*1.73,30.11),shoe(side*1.22,31.61),shoe(side*.81,31.7)],.62,thread)
     b.cut(b.edge(y=>shoe(side*2.92,y),5.91,62,22),.76,thread)
     b.cut(b.edge(y=>shoe(side*.68,y),26.26,62,24),.74,thread)
     // Each ankle breaks the leather on the inside first. A shorter
     // reflected stroke follows the two turns of the long crease.
     for(let k of [41.96,49.15]){
       const h=k+side*s*(k>46?-.83:1.13)
       const crease=(u,dy)=>{
          const a=.758+(k>46?1.49:1.86)*u
          return offset(shoe(side*a,h-1.18*sin(4.7*a+.46*s)+.712*cos(6.242*a+.313*side*s)+dy),side*.193*sin(a),.03,.193*cos(a))
       }
       b.stroke(b.edge(u=>crease(u,0),0,1,33),u=>.591*sin(PI*u)**.614,leather(0x513327),{steps:34,n:7})
       b.stroke(b.edge(u=>crease(u,1.157),.03,.76,25),u=>.403*sin(PI*u)**.794,leather(0xac7351),{steps:26,n:7})
     }
     // Two shallow wrinkles just across the flex line, above the toe seam.
     for(let k=0;k<2;k++){
       const fold=u=>offset(shoe(side*(.316+.937*u),25.14-9.36*u+2.64*k+1.86*sin(PI*u)-.46*side*s),side*.14,.156,.12)
       b.stroke(b.edge(fold,0,1,26),u=>(k?.319:.471)*sin(PI*u)**.577,leather(0x533424),{steps:29,n:7})
     }
     // The heel counter is caught in the quarter with waxed thread.
     for(let j=0;j<13;j++){
       const a=side*(2.993+.006*sin(s+j*.737))
       const stitch=b.edge(t=>offset(shoe(a,9.81+j*3.713+t),side*.117,0,-.173),0,2.075,5)
       b.stroke(stitch,.241,linen(0xbc8757),{steps:6,n:6})
     }
   }
   // Turn a softly rounded tongue out between the two quarters. Keep the
   // binding behind the upper cross-lace and break the straight top line.
   b.loft([[46.67,.68,.2,21.33,x],[49.43,8.46,1.82,21.93,x],
      [55.17,11.527,2.56,22.67,x],[60.21,11.437,2.74,22.28,x],
      [62.5,9.24,2.43,21.68,x],[63.31,5.672,1.73,21.54,x],[63.57,.015,.013,21.53,x]],
      leather(0x976443),48,4,.85,([px,y,z])=>[px,y-.11*s*(px-x),z-.0278*(px-x)**2])
   b.cut(b.edge(t=>[x+10*t,61.12-1.13*t*t-s*1.1*t,24.61-3.47*t*t],-1,1,36),.373,0x693d29)
   const hook=(q,j,boost=0)=>{
     let y=[26.41,30.12,36.39,45.76,55.11][j],a=[.52,.53,.53,.57,.59][j]*q
     return offset(shoe(a,y),q*.24,.96+boost*.74,(j===4?2.3:1.63)+boost)
   }
   for(let q of both){
     b.stroke([0,1,2,3,4].map(j=>hook(q,j,-1.27)),4.07,leather(0x74402a),{depth:.46,n:10})
     for(let j=0;j<5;j++){
        const p=hook(q,j)
        const angle=-1.012+.187*j
        b.ball(...p,1.877,1.902,.447,leather(0x3c241d),[angle,.31*q,0],16,8)
        b.ring(p,2.05,2.04,.584,brass(0xc59d67),[angle,.31*q,0],24,8)
        if(j===4)continue
        const t=hook(-q,j+1)
        let mid=[x,smoothMean(p[1],t[1])+2.37+.74*q,smoothMean(p[2],t[2])+5.12+.76*q]
        const under=(pt,i)=>offset(pt,-q*.35,-1.242+.184*i,-1.41-.17*i)
        const arc=(pt,k,i,d)=>offset(pt,k*d,1.64-.19*i,1.433+.15*i)
        const line=[under(p,j),p,arc(p,-q,j,1.67),mid,arc(t,q,j+1,2.13),t,under(t,j+1)]
        b.stroke(line,.893,leather(q<0?0x663926:0x71452e),{steps:32,n:13,depth:.854})
        b.cut(line.slice(2,5).map(([x,y,z])=>[x,y+.47,z+.56]),.175,0x995f40)
     }
     const mid=[x+.527*s,54.91,28.45]
     b.stroke([hook(q,4,-2.24),hook(q,4),offset(hook(q,4),-2.1*q,1.73,2.29),mid],.894,leather(0x69402c),{n:10,steps:21})
     const r=13.437+.472*s-1.284*q*s
     b.stroke([mid,[x+q*5.37,57.67,28.96],[x+q*10.73,58.86+q*s,27.51],
       [x+q*r,57.86+q*s,25.731],[x+q*(r+.27),55.44+q*s,24.67],
       [x+q*(r-1.88),52.92+q*.751,25.71],[x+q*6.369,52.62,27.63],mid],
       .946,leather(0x60351f),{steps:54,n:12,depth:.87})
     const tail=[mid,[x+q*5,50,28],[x+q*13,40,22.83],[x+q*15,32.6+q*s*2.4,23]]
     b.stroke(tail,.833,leather(0x69432b))
     b.rod(tail[3],offset(tail[3],q*.364,-2.53,.01),.844,brass(0x987355),.73,11)
     b.bead(offset(tail[3],q*.364,-2.53,.01),.694,leather(0x4c281d))
   }
   b.ball(x,54.57,28.3,3.34,2.1,2.38,leather(0x5a3020))
}
const smoothMean=(a,b)=>(a+b)*.5
