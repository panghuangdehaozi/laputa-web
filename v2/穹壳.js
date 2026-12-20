import {polar,lerp,rng,sin,cos,PI,TAU,max,min} from './造型.js'

// Interlocking meridian plates. Each boundary is generated just once.
// Adjacent plates therefore share the same crooked edge and can be viewed
// from below without seeing the sky through the seams.
export function armature(W,R){
 const {put,tint,skin,beam,oval,sweep}=W
 const rnd=rng(779508)
 // The pole is rebated to seat the embossed flower without the bright
 // metal rim alternating in and out of the meridian plates.
 const globe=(t,a,u)=>{
    let step=max(0,min(1,(t-1.429)/.021))
    return polar((R+u)*cos(t),a,-(R+u)*sin(t)+.285*step*step*(3-2*step))
 }
 const div=TAU/28
 const seams=[]
 for(let k=0;k<28;k++){
    const a=k*div+rnd(-.012,.012)+.0115*sin(k*1.122)
    const gap=rnd(.00157,.00286)
    const changes=[[0,.003]]
    let old=.003
    for(const [mid,d] of [[.178,.042],[.36,.072],[.632,.108],[.85,.083],[1.017,.061],[1.197,.068],[1.371,.071]]){
       const y=mid+rnd(-d,d),step=rnd(.008,.039)
       if(rnd()<.259)continue
       let x=old+(rnd()<.49?1:-1)*rnd(.016,.054)
       if(Math.abs(x)>.064)x=-.47*old
       changes.push([y,old],[y+step,x])
       old=x
    }
    changes.push([1.482,.006])
    const angle=t=>{
       const i=Math.max(1,changes.findIndex(([u])=>t<=u))
       const [y0,x]=changes[i-1],[y1,u]=changes[i]
       return a+lerp(x,u,(t-y0)/(y1-y0))
    }
    seams.push({changes,angle,gap})
 }
 for(let k=0;k<28;k++){
    const left=seams[k],right=seams[(k+1)%28],rows=[],rim=[]
    const dev=rnd(-.026,.036),dome=rnd(.022,.046)
    const knots=[...new Set([...left.changes,...right.changes].map(pair=>pair[0]))].sort((a,b)=>a-b)
    for(let t=0;t<knots.length-1;t++){
       const n=Math.ceil((knots[t+1]-knots[t])/.044)
       for(let i=0;i<=n;i++){
          if(i===0&&t)continue
          const a=i===n?knots[t+1]:lerp(knots[t],knots[t+1],i/n)
          const L=min(.018,left.gap/cos(a)),B=min(.019,right.gap/cos(a))
          const start=left.angle(a)+L
          const end=right.angle(a)+(k===27?TAU:0)-B
          const row=[globe(a,start,-.311),globe(a,start,dev-.057),globe(a,start+.861*L,dev)]
          for(let j=1;j<7;j++)row.push(globe(a,lerp(start,end,j/7),dev+dome*sin(j*PI/7)))
          row.push(globe(a,end-.937*B,dev),globe(a,end,dev-.057),globe(a,end,-.311))
          rows.push(row)
          rim.push([globe(a,end-B*2.56,dev-.014),globe(a,end-B*1.59,dev+.019),globe(a,end-B*.773,dev+.007),globe(a,end,dev-.062)])
       }
    }
    tint('shell');put(skin(rows,true,false))
    tint('lip');put(skin(rim,true,false))
    // Offset transverse joints, with a few oxidised reinforcing keys close
    // to the nadir. Never complete an imaginary latitude around the ball.
    const links=k%4===1?[1.287,.621]:k%4===0?[1.378]:k%4===2?[.976]:[]
    for(let t of links){
       t+=rnd(-.048,.049)
       const A=left.angle(t),B=right.angle(t)+(k===27?TAU:0)
       const f=q=>globe(t,lerp(A,B,q),dev+dome*sin(PI*q))
       tint('edge')
       for(let j=0;j<8;j++)beam(f((j+.034)/8),f((j+.991)/8),.023,.025,6)
       if(t>1.1){
          const end=rnd(.18,.79)
          tint('lip')
          beam(f(end-.056),f(end+.056),.086,.088,6)
          const p=f(end)
          tint('patina')
          beam(p,p.clone().multiplyScalar(1.005),.065,.047,7)
       }
    }
    // Isolated locking plates span the shallow ribs. The fasteners
    // follow the contour instead of a texture grid on the sphere.
    const make=rng(3711+71*k)
    const attach=(t,g)=>{
       const A=left.angle(t),B=right.angle(t)+(k===27?TAU:0)
       const span=B-A
       if(span<.092||cos(t)<.28)return
       const len=make(.216,.536),w=make(.058,.091)
       const point=(x,y,d)=>globe(t+y/R,lerp(A,B,g)+x/(R*cos(t)),dev+dome*sin(g*PI)+d)
       tint('edge')
       const form=[-1,-.76,.76,1].map((u,i)=>{
          const h=(i===0||i===3)?w*.52:w
          return [point(len*u,-h,-.065),point(len*u,-h,.037),point(len*u,h,.037),point(len*u,h,-.065)]
       })
       put(skin(form))
       for(let s of [-1,1]){
          tint('lip')
          beam(point(s*len*.677,0,.027),point(s*len*.677,0,.086),w*.728,w*.553,8)
          if(k%4===2){
             tint('patina')
             beam(point(s*len*.601,-.011,.071),point(s*len*.741,.011,.071),.017,.013,5)
          }
       }
    }
    if(k%4!==1)attach(make(.163,.42),make(.19,.792))
    if(k%5===0||k%5===1)attach(make(.773,1.099),make(.32,.67))
    // Strands are caught in a handful of the low seams. They stay small
    // against the uninterrupted silhouette of the hemisphere.
    if([1,6,12,17,23,25].includes(k)){
       const t0=rnd(.98,1.24),n=k===6?6:3
       tint('edge')
       for(let j=0;j<n;j++){
          const t=t0+j*.016,a=left.angle(t)
          const p=globe(t,a,-.073)
          const arm=[p,globe(t+.021,a+.006,.09),globe(t+.049,a+.017,.13)]
          const L=rnd(.477,1.28)
          const q=arm[2]
          arm.push(polar(.096,a,-.38*L).add(q),polar(.03,a+.15,-.667*L).add(q),polar(.171,a-.41,-L).add(q))
          sweep(arm,[.066,.072,.058,.039,.021,.002],5,12,.09)
       }
    }
 }
 tint()
}
