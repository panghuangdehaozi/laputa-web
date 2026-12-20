import {both,clamp,lerp,bell,spow,smooth,tau,table,spline,offset,mirror,hz,ink,skin,hair,linen,leather,brass,lens} from './pattern.js'
const {sin,cos,PI,abs,hypot,max,min,sqrt,pow}=Math
export function pilotCap(b){
 b.at('head')
 const first=b.parts.length
 const canvas=linen(0xab8d5f),edge=leather(0x967454),piping=0x533328,strap=leather(0x795542),faded=leather(0x976047)
 const gold=brass(0xd2af79),steel=brass(0xc3b19b),bronze=brass(0x886b54),dark=leather(0x4e2f27)
 const ribs=8
 // The crown is seamed in eight bias-cut gores. Fabric is gathered just above the band.
 let rise=(a,y)=>16.5*cos(a)*(1.-smooth(525,581,y))+5.62*bell(y-515,13)-1.21*sin(a)*cos(2*a)
 const cap=b.loft([
   [514,48.7,55.2,-4],[517,51.7,59.2,-3],[522,53.14,58.7,-3],[529,55.02,60.93,-2.8],[538,57.63,65.61,-2.47],
   [547,53.2,60,-1.9],[556,49.28,56.66,-3.01],[568,38.71,46.77,-4.31],[575,26.64,36.25,-5.41],[580.45,10.11,14.19,-5.29],[581,.04,.04,-5.29]
 ],canvas,176,8,1,([x,y,z],a)=>{
    const turn=a+.026*sin(7*a)*sin(y*.15),row=smooth(514,536,y)*(1.-smooth(562,582,y))
    const ease=smooth(539.7,545.21,y)*(1-smooth(563,581,y))
    const panel=sin(4*a+.054*sin(y*.23))
    const easeBack=smooth(.823,-.575,cos(a))
    const skew=y-549.41+2.61*cos(5*a-.98)+2.274*sin(3*a)
    const gather=(.52+easeBack*.48)*(-2.69*bell(skew-3.71,3.02)+2.44*bell(skew+1.21,3.92))
    const fold=row*(1.16*cos(ribs*turn+PI)+.354*sin(15*a+y*.12))+.69*bell(y-522,11)*sin(23*a+y*.25)
        +ease*(.83+2.48*easeBack+gather+panel*panel*1.32+1.48*cos(a*3+.93)+.67*sin(a*6-.151*y))
    const crown=bell(y-564.3,10)
    const pitch=.52*sin(8*a)*row+ease*(.93*cos(4*a-.55)+1.47*panel)-crown*(1.72+2.18*sin(a))
    let X=x+fold*sin(a)-.83*ease,Y=y+rise(a,y)+pitch,Z=z+fold*cos(a)-ease*1.34
    // The rectangular leather strap compresses the crown in a narrow
    // strip. Compute the height in the strap's frame, including its tilt.
    Z-=1.72*bell(y-529.62,7.11)*smooth(-.125,-.84,cos(a))
    const hem=1.-smooth(520.35,526.41,y)
    const brink=1.-hem*.052
    X*=brink
    Z=(Z+3.45)*brink-3.45
    const d=Z+2.73,A=Math.atan2(X/58.34,d/65.35)
    const u=Y-534.45-17.73*cos(A),s=1.77*smooth(.48,-.84,cos(A))+1.48*smooth(-.17,-.94,cos(A))
    if(abs(u)<12 && abs(A)>.32){
       const rr=hypot(X/(57.2-s-.079*u),d/(64.2-s-.069*u))
       const weight=smooth(11.47,5.83,abs(u))*smooth(.32,.49,abs(A))
       const ratio=lerp(1,1/max(1,rr),weight)
       X*=ratio;Z=d*ratio-2.73
    }
    return [X,Y,Z]
 })
 for(let i=0;i<ribs;i++){
    const a=i*tau/ribs
    let seam=dt=>Array.from({length:46},(_,j)=>{
       const y=519+j/45*61.3
       return offset(cap(a+dt,y),.16*sin(a),.18,.16*cos(a))
    })
    b.cut(seam(0),.32,0x795338)
    b.stroke(seam(.014),.235,linen(0xd6b27d),{n:4,steps:64})
    for(let j=543;j<574;j+=3.14){
      const pt=y=>offset(cap(a-.035,y),.19*sin(a),.22,.19*cos(a))
      b.stroke([pt(j),pt(j+1.53)],.202,linen(0x815b3d),{n:4,steps:3})
    }
 }
 b.ball(0,581.1,-5.29,5.87,2.138,6.47,edge,null,28,10)
 b.ball(0,582.28,-5.29,4.51,1.36,4.72,canvas,null,24,10)
 const rim=b.parts.length
 const band=b.loft([[509.52,50.2,60,-3.4],[510,52.1,61.3,-3.2],[517,52.9,62.2,-3.1],[520,53.1,62.6,-3.1],[521.4,51.64,60.36,-3.86]],linen(0xc19863),88,3,1,([x,y,z],a)=>[x,y+rise(a,y),z])
 b.contour(b.edge(a=>band(a,510),0,tau,90),.69,piping)
 b.stroke(b.edge(a=>band(a,512),0,tau,90),.38,linen(0xe2bf89))
 const belt=(a,h,extra=0)=>{
   const seat=extra-1.77*smooth(.48,-.84,cos(a))-1.48*smooth(-.17,-.94,cos(a))
   return [(58.34+seat-.079*h)*sin(a),534.45+17.73*cos(a)+h,(65.35+seat-.069*h)*cos(a)-2.73]
 }
 // Turn the strap back against the canvas all the way around the
 // crown. Its upper and lower leather edges have a finite thickness.
 for(let s of both)b.patch(4,108,(u,v)=>belt(lerp(.45,tau-.45,u),s*5.65,-6.5*(s>0?v:1-v)),dark,false)
 b.patch(6,108,(u,v)=>belt(lerp(.45,tau-.45,u),v*11.3-5.65,.67*sin(v*PI)),strap,false)
 for(let h of [-5.23,5.23]){
    b.stroke(b.edge(a=>belt(a,h,.37),.43,tau-.43,128),.89,dark)
    for(let i=0;i<96;i++)b.stroke([belt(.56+i*.053,h*.66,.85),belt(.588+i*.053,h*.66,.85)],.217,faded,{n:4,steps:2})
 }
 for(let s of both){
   b.place(belt(s*1.21,0,1.24),[-.06,1.19*s,.31*s,'YXZ'],()=>{
     b.trim([0,0,0],5.6,6.77,1.25,steel,.293)
     b.pad(s*2,0,1.36,5,4.63,.98,faded,.46)
     b.bead([s*5.7,0,2.4],1.28,gold)
   })
   b.place(band(s*1.04,515.6),[0,s*.93,0],()=>{b.ball(0,0,.3,2.71,2.71,1.06,bronze);b.ball(0,0,1.31,1.91,1.91,.67,gold)})
 }
 // Bridge, canted metal rims, separate domed lenses, hinges and keeper loops.
 b.stroke([[-10,553,56],[-4,555,62],[4,555,62],[10,553,56]],3.87,strap)
 b.stroke([[-8,551,59],[0,552,65],[8,551,59]],1.55,bronze)
 for(let s of both){
   b.place([s*22.47,552.62,54.94],[-.416,s*.421,-s*.303,'YXZ'],()=>{
     b.pad(0,-1.72,-2.16,21.2,15.72,5.52,dark,.61,null,52)
     b.trim([0,-.71,.14],19.92,14.61,1.7,faded,.68)
     b.pad(0,0,1.98,18.15,13.55,4.1,bronze,.65,null,56)
     b.trim([0,0,4.13],17.74,12.92,1.59,steel,.793)
     b.trim([0,0,5.15],16.,11.42,.78,steel,.782)
     b.trim([0,0,5.37],15.21,10.68,.72,dark,.745)
     b.patch(15,64,(u,v)=>{
        let a=u*tau,r=1-v
        return [spow(cos(a),.745)*15.43*r,spow(sin(a),.745)*10.81*r,5.57+3.64*(1-r*r)]
     },lens(0xa58658))
     b.pad(s*20,-2,-.33,3.29,7.9,2.2,strap,.33)
     b.trim([s*21,-1.76,1.68],3.,6.57,.85,steel,.35)
     for(let j of [-1,1])b.ball(s*18.43,5.54*j,2.8,1.24,1.21,.81,gold)
   })
 }
 // Lift the back of the cap above the nape. The crown sags between
 // the gores, with a soft return over the compressed leather band.
 for(const {g} of b.parts.slice(first)){
   const a=g.attributes.position
   for(let i=0;i<a.count;i++){
       const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
       const rear=smooth(8,-31,z),top=smooth(548,580,y)
       const br=bell(y-534,7.84)*smooth(45,75,z)
       const wd=.914+.091*top+.032*br+.029*bell(y-541,11.4)-.005*smooth(535,508,y)
       const up=(.118*z-2.315)*(.79+.21*rear)*(1-top)+.069*z*top
       const f=.916+.081*br-.072*rear+.017*rear*bell(y-542.1,15.67)
       const overhang=smooth(56,83,z)*(1.-smooth(542,551,y))
       const ease=1.55*bell(y-567.8,9.763)*smooth(25,-34,z)
       const pull=smooth(7,-46,z)*smooth(503,491,y)
       const crown=top*smooth(536,572,y)*rear
       const fold=.968*bell(y-535-.12*x+.082*z,8.94)*rear
       const rearLift=6.2*smooth(-6,-56,z)*bell(y-503.89,25.211)+5.18*bell(z+6.76,25.8)*bell(y-511.33,12.17)
       const sag=1.343*rear*bell(y-518.76,7.77)
       // Pivot the visor down toward the temples. The lenses stay slightly
        // tilted with the front panel and compress the panel above the brim.
        const front=smooth(17,53,z)
        const lensDrop=4.032*front*smooth(529,569,y)
        const bulge=.411*rear*bell(y-532.4,12.1)
        const fall=1.54*br+1.73*overhang+1.19*front*bell(y-547,27.)
        const tuck=smooth(540,508,y)*(1.-top)
        a.setXYZ(i,x*wd*(1.-.023*tuck)-.818*crown,
          y+up-1.416*top-2.28*overhang+.295*ease-.82*smooth(581,584,y)+rearLift+1.13*pull-sag+fold-lensDrop-fall,
          z*f+2.14+5.47*top-ease-.432*overhang-1.618*crown-1.74*fold-(2.46+2.26*top)*front-6.624*overhang+4.977*rear*top-bulge)
   }
   g.computeVertexNormals()
 }
 // Provide a dark felt return at the back of the head between the band
 // and the canvas even in profile.
 const edgeBand=b.parts[rim].g.attributes.position
 b.patch(8,88,(u,v)=>{
    const i=Math.round(u*88)%88+9*88,x=edgeBand.getX(i),z=edgeBand.getZ(i)
    return [x*(1.-.043*v),edgeBand.getY(i)+v*7.47,z*(1.-.043*v)]
 },edge)
 // Sample the shaped lower edge, not the unpressed pattern. Keep the
 // moving fringe tucked under the canvas until it clears both hems.
 const hem=edgeBand
 // A thin return below the band joins it to the darker lining. 
 b.patch(6,88,(u,v)=>{
    const i=Math.round(u*88)%88,frac=1-v
    return [hem.getX(i)*(1.-.13*frac),hem.getY(i)+.16+.76*frac,hem.getZ(i)*(1.-.13*frac)]
 },edge)
 const edgeRows=Array.from({length:88},(_,i)=>{
    const x=hem.getX(i),z=hem.getZ(i)+2.44
    return [(Math.atan2(x,z)+tau)%tau,hypot(x,z),hem.getY(i)]
 }).sort((a,b)=>a[0]-b[0])
 edgeRows.push([edgeRows[0][0]+tau,...edgeRows[0].slice(1)])
 for(const {g,ink} of b.parts.slice(0,first)){
    if(ink[1]!==4&&ink[1]!==4.019&&ink[1]!==5.19)continue
    const a=g.attributes.position
    for(let i=0;i<a.count;i++){
       const x=a.getX(i),y=a.getY(i),z=a.getZ(i)+2.44
       if(y<488)continue
       const front=smooth(-5,37,z)
       const u=(Math.atan2(x,z)+tau)%tau
       const [,r,e]=table(edgeRows,u)
       if(ink[1]===4.019){
          // Flow below the seam as the short locks flare behind the ear.
          const dr=hypot(x,z)-r,d=y-e+2.374+.084*max(0,dr)
          const below=smooth(-4.77,-1.12,dr)
          a.setY(i,y-.458*(d+sqrt(d*d+.941))*below)
          continue
       }
       const w=smooth(e-5.21-1.831*front,e-.722-.68*front,y)
       const t=lerp(1.,min(1.,(r-1.824+.741*front)/max(.01,hypot(x,z))),w)
       a.setXYZ(i,x*t,y,z*t-2.44)
    }
    g.computeVertexNormals()
 }
 // Sew the bill directly to the pressed ellipse. The old flat pattern
 // continued into the forehead at the corners. Round the lip and taper
 // both sides to the binding instead of ending them in a square edge.
 const bill=(u,v,across=0)=>{
    const f=2*u-1,angle=1.052*f,t=(angle+tau)%tau
    const [,r,y]=table(edgeRows,t)
    const base=r+.51
    const wing=pow(max(0,1-f*f),.589)
    const roll=sin(across*PI),rise=cos(across*PI)
    const s=sin(angle),c=cos(angle)
    const run=v*(13.241*wing+1.16)+2.624*roll*wing
    // The brim rests on the temples. A concave centre and a
    // raised leading edge make its separate lower plane visible.
    const h=y+.423-.432*v*wing-1.27*f*f*v-7.551*v*(1-v)*wing+.701*f*v-4.933*bell(abs(f)-.572,.293)*v
    const thick=(2.07+.49*v)*(.41+.59*wing)
    return [s*base+run*f*.458,h+thick*(1.-rise),c*base-2.44+run]
 }
 for(const f of [0,1])b.patch(21,96,(u,v)=>bill(u,f===0?v:1-v,f),f===1?hz(0xab8d5f,2.013):hz(0x967454,3.013),false)
 b.patch(15,96,(u,v)=>bill(u,1,v),hz(0xab8d5f,2.013),false)
 for(let u of [0,1])b.patch(15,21,(v,k)=>{
    const pt=bill(u,v,k)
    pt[0]+=(u*2-1)*.668*sin(k*PI)*sin(v*PI)
    return pt
 },hz(0x967454,3.013),false)
 b.contour(b.edge(u=>bill(u,1,.199),0,1,72),.522,piping)
 b.stroke(b.edge(u=>bill(u,1,.736),0,1,72),.491,linen(0xe3bd81))
 for(let i=0;i<46;i++)b.stroke([bill(i/46,.902,1),bill((i+.53)/46,.902,1)],.215,linen(0x966139),{n:4,steps:2})
}
