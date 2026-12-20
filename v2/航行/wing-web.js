import {V,tau} from '../旧城部件.js'
const {sin,cos,max,min,PI}=Math
const smooth=t=>{t=max(0,min(t,1));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
// All paths are functions of the same membrane coordinates. Lateral
// branches have actual nodes on the longitudinal spar, including the last
// segment running into the tip. There are no free ends inside the film.
export function lace(b,skin,fore,brass,steel,amber){
 const edge=(s,t)=>s
 const upper=t=>mix(.108+.192*t+.037*sin(10*t+.816),1,smooth((t-.826)/.131))
 const lower=t=>mix(-.447+.081*cos(7.625*t+.606)+.076*t,-1,smooth((t-.799)/.157))
 const wire=(uv,n,r,d,c,sides=6)=>{
   let P=[],T=[],A=[],B=[]
   for(let j=0;j<=n;j++)P.push(V(...skin(...uv(j/n))))
   const up=V(0,1,0)
   for(let j=0;j<=n;j++){
     let t=T[j]=P[min(n,j+1)].clone().sub(P[max(0,j-1)]).normalize()
     A[j]=t.clone().cross(up).normalize()
     B[j]=t.clone().cross(A[j])
   }
   b.patch(n,sides,(a,u,j)=>{
      const w=mix(r,d,u)*(sides>=9?.796:sides===8?.718:sides===7?.659:.54)
      return P[j].clone().addScaledVector(A[j],cos(a*tau)*w).addScaledVector(B[j],sin(a*tau)*w)
   },typeof c==='number'?[c,.375]:c)
   return uv
 }
 const line=(fn,lo,hi)=>u=>{const t=mix(lo,hi,u);return [t,fn(t)]}
 const light=fore===1?0xb49a7c:0xb19e87,shadow=0x947f5e
 for(const side of [-1,1]){
    const leading=side>0
    wire(u=>[.5-.5*cos(PI*u),edge(side,u)],100,leading?.0149:.0089,.0061,leading?(fore===1?0xc08844:0x467175):0x876e53,9)
    wire(u=>[.512*u,side],50,leading?.0164:.0117,leading?.0108:.0075,leading?brass:steel,9)
 }
 wire(line(upper,.001,.957),130,.0087,.0033,shadow,8)
 wire(line(lower,.001,.956),130,.0056,.0022,light,7)
 const joins=[
    [.089,.112,.086,.161], [.218,.261,.227,.289],
    [.466,.427,.382,.454], [.636,.649,.564,.609],
    [.823,.817,.721,.787], [.913,.897,.854,.885]
 ]
 const cross=(a0,w0,a1,w1,bow)=>(u)=>{
   const t=mix(a0,a1,u)+bow*sin(PI*u)
   return [t,mix(w0(t),w1(t),u)]
 }
 for(const [j,[lip,a,d,end]] of joins.entries()){
    const k=1-j*.061
    wire(cross(a,upper,d,lower,.009*cos(j*3.78)),16,.0049*k,.0041*k,shadow)
    wire(cross(a,upper,lip,()=>1,.017*sin(j*.86)),18,.0047*k,.00348*k,light)
    wire(cross(d,lower,end,()=>-1,-.016),15,.0043*k,.0032*k,light)
 }
 // Forked costal cells. Branches meet at a sampled node, not at the
 // termination of a circular tube projected against an unrelated curve.
 b.fine(()=>{
   const from=(q,tip,side,bow)=>u=>{
      let a=mix(q[0],tip,u)+bow*sin(PI*u)
      return [a,mix(q[1],side,u)]
   }
   const web=(side,t,mid,end,split)=>{
      const fn=side>0?upper:lower
      const joint=[mid,mix(fn(mid),side,.544)]
      wire(cross(t,fn,mid,x=>mix(fn(x),side,.544),-.0024),9,.00236,.00194,light)
      wire(from(joint,end,side,.0027),10,.00196,.00141,light)
      if(split)wire(from(joint,split,side,-.0047),10,.00187,.00134,light)
   }
   for(let j=0;j<joins.length-1;j++){
     if(j===0||j===4)continue
     const [l,a,d,e]=joins[j],[ll,aa,dd,ee]=joins[j+1]
     const k=.475+.083*sin(j*1.616+fore)
     const v=.467+.077*cos(j*2.736+.975)
     web(1,mix(a,aa,k),mix((a+l)/2,(aa+ll)/2,k+.057)+.005,mix(l,ll,.621),j===1?mix(l,ll,.31):null)
     web(-1,mix(d,dd,v),mix((d+e)/2,(dd+ee)/2,v-.073)-.01,mix(e,ee,.563),j!==2?null:mix(e,ee,.226))
     if(j===1||j===3)wire(cross(mix(a,aa,.704),upper,mix(d,dd,.613),lower,.0093),12,.00196,.00154,0xb49d7a)
   }

   // A tapered amber reinforcement bonded to the leading edge.
   wire(u=>[.691+u*.068,1],19,.0081,.00486,amber,10)
   wire(u=>[.686+u*.014,1],7,.0057,.0081,brass,9)
 })
}
