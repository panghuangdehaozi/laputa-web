import {V,T,hz,clamp,smooth,bell,spow,lerp,tau} from './pattern.js'
import {refine} from './subdivision.js'
const {min,max,abs,cos,sin,sqrt,PI}=Math
const fingerLength=[22.94,26.58,24.36,20.01],width=[3.12,3.12,2.865,2.698]
const base=[20.54,21.01,20.78,20.06],mid=f=>8.54-5.66*f
// A single two-manifold from forearm to the five distal pads. The first
// and last points of adjacent finger sockets share a short interdigital web.
// Positive local X is the back of either hand, positive Z the thumb side.
export function hand(b,{boy,armX,wrist:w},s){
 const k=boy?1.065:.967,a=s*armX,at=(x,d,z)=>[a+s*x*k,w-d*k,z*k]
 const origin='hand'+s,palm='palm'+s,thumb='thumb'+s,thumbTip='thumbTip'+s
 b.bone(palm,origin,a,w,0)
 for(let i=0;i<4;i++){
    const j='finger'+s+'_'+i,anchor=d=>at(.32/k,d,mid(i))
    b.bone(j,origin,...anchor(base[i]))
    b.bone(j+'b',j,...anchor(base[i]+fingerLength[i]*.437))
    b.bone(j+'c',j+'b',...anchor(base[i]+fingerLength[i]*.763))
 }
 b.bone(thumb,origin,...at(-3.95,10,6.28))
 b.bone(thumbTip,thumb,...at(-8.93,18.81,12.36))
 let points=[],faces=[]
 const push=(x,d,z,th=0)=>points.push([x,d,z,th])-1
 const loop=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
 function join(top,bot,hole=false){
    const n=top.length
    for(let i=0;i<n;i++){
      if(hole&&i>=18)continue
      const j=(i+1)%n
      faces.push([top[i],bot[i],bot[j],top[j]])
    }
 }
 const tubes=boy?[
  [-46.3,9.23,9.82],[-41.72,13.77,14.93],[-37,13.34,14.31],[-19,10.9,11.96],[-7,8.91,9.84],[-1,7.92,9.12]
 ]:[[-22,9.73,10.4],[-12,8.76,9.86],[-7,8.48,9.35],[-1,7.78,8.62]]
 const rows=[...tubes.map(t=>t.map(v=>v/k)),[3.3,7.68,9.15],[6.53,7.78,10.42],[11.17,7.67,12.18],[15.51,6.41,12.59],[18.24,5.51,12.17]]
 const rings=[]
 for(let [row,[d,x,z]] of rows.entries()){
    const tilt=smooth(0,18.1,d)
    const ring=loop(20,i=>{
       const u=tau*i/20,side=sin(u),f=i>10?20-i:i
       const near=.25*max(-4,min(4,5-f))
       const flat=lerp(cos(u),f===0?1:f===10?-1:near*.951,tilt*.87)
       let xx=(1.013*x)*spow(side,1.-.35*tilt)
       xx+=.56*tilt+.27*tilt*cos((5-f)*PI)
       xx+=(boy?.56:.21)*side*bell(d-8.61,8.71)
       if(i>=15&&i<=19)xx-=1.69*bell(d-12.87,5.33)*bell(i-18,1.73)
       const zz=z*(boy?1.066:.996)*flat+.34*tilt
       const r=d+tilt*(.44*tilt-.83*abs(near))+.22*tilt*cos((i-1)*PI)
       return push(xx,r,zz)
    })
    if(row)join(rings.at(-1),ring,row===rows.length-3||row===rows.length-2)
    else faces.push(ring.slice())
    rings.push(ring)
 }
 // The palm terminates in a ring of four octagons. Neighbouring
 // octagons have a common edge that stays welded even under a fist.
 const knuckle=[...loop(9,i=>push(3.99+.63*(i%2)+.11*cos(i),19.56+1.055*(i%2)-.22*abs(i-3)*.53,11.37-i*2.83)),
    ...loop(9,i=>push(-3.66-.41*(i%2),19.81+.76*(i%2)-.15*abs(i-4),-11.27+i*2.83))]
 const axis=loop(5,i=>push(.281,20.53+(i===0||i===4?-1.36:.39),11.37-5.66*i))
 const front=knuckle.slice(0,9),back=knuckle.slice(9).reverse()
 const edge=[axis[0],...front,axis[4],...back.slice().reverse()]
 join(rings.at(-1),edge)
 for(let f=0;f<4;f++){
   const h=f*2,l=fingerLength[f],rad=width[f]
   let prev=[axis[f],front[h],front[h+1],front[h+2],axis[f+1],back[h+2],back[h+1],back[h]]
   for(const [v,t,flat] of [[.108,1.063,.981],[.198,1.015,1],[.338,.914,1],[.43,.981,1],[.482,.924,1],[.615,.851,1],[.723,.811,1],[.775,.868,1],[.835,.761,1],[.933,.761,.971],[1.,.714,.937],[1.061,.51,.915],[1.098,.256,.91]]){
      const ring=loop(8,i=>{
         const u=tau*i/8,w0=rad*t*1.111
         // The sockets are 5.66 apart. Leave a little clearance on
         // both sides of each finger before the hand curls.
         const dz=min(2.54,rad*1.014*t)*flat
         return push(.32/k+w0*spow(sin(u),.956),base[f]+v*l,mid(f)+dz*cos(u))
      })
      join(prev,ring);prev=ring
   }
   faces.push(prev.reverse())
 }
 const [p,q,r]=rings.slice(-4,-1)
 let prev=[p[19],p[0],q[0],r[0],r[19],r[18],q[18],p[18]]
 // Ease the mound of the thumb into the web, narrow at the crease,
 // then round out the pad beneath the nail. Keep both bone centres
 // and every subdivision ring in the original order.
 for(const [j,[x,d,z,rad]] of [
   [-7.62,12.56,11.27,3.937],[-8.54,15.63,11.58,4.184],[-9.03,18.06,12.04,3.62],
   [-9.36,19.52,12.68,3.044],[-9.68,21.61,13.19,3.097],[-9.64,24.8,13.37,3.529],
   [-9.29,27.46,13.59,3.184],[-8.94,29.18,13.67,2.192],[-8.69,30.07,13.69,1.026]
 ].entries()){
   let ang=.749-.482*smooth(0,5,j)
   const along=V(-.472+.472*smooth(0,5,j),-1,.62-.62*smooth(0,5,j)).normalize()
   const v=V(cos(ang),0,sin(ang)),up=V().crossVectors(along,v).normalize()
   v.crossVectors(up,along).normalize()
   const ring=loop(8,i=>{
      const l=tau*i/8,u=sin(l)*rad*1.112,h=cos(l)*rad*1.097
      let web=smooth(.11,-1.,cos(l))*(1.-smooth(.0,3.,j))
      // Let the web project beyond the hole in the palm. Otherwise
      // the first ring folds back on itself next to the index finger.
      const reach=boy?3.16:2.7
      return push(x+v.x*u+up.x*h-.51*web,d-v.y*u-up.y*h+.867*web,z+v.z*u+up.z*h+reach*web,1)
   })
   join(prev,ring);prev=ring
 }
 faces.push(prev.reverse())
 // Compact the removed thumb-root patch before evaluating the limit surface.
 const used=new Set(faces.flat()),remap=new Map()
 points=points.filter((_,i)=>{if(!used.has(i))return false;remap.set(i,remap.size);return true})
 faces=faces.map(f=>f.map(i=>remap.get(i)))
 const mesh=refine({points,faces},2),pos=[],tri=[],rig=[],wash=[]
 // Ease the arc of the thenar pad on the *subdivided* surface. The
 // short struts either side of the web must share the same gradient,
 // even though they run in opposite directions in the cut pattern.
 const fan=mesh.points.map(()=>new Set())
 for(let ring of mesh.faces)for(let j=0;j<4;j++){
   const a=ring[j],b=ring[(j+1)%4]
   fan[a].add(b);fan[b].add(a)
 }
 let blend=mesh.points.map(([x,d,z,th])=>smooth(.0,.91,th)*smooth(1.81,18.21,d))
 for(let i=0;i<12;i++){
   let dst=blend.slice()
   for(let j=0;j<blend.length;j++){
      const [x,d,z,th]=mesh.points[j]
      if(d>18.2||th<.00001||th>=.998)continue
      let total=0
      for(const neighbor of fan[j])total+=blend[neighbor]
      dst[j]=lerp(blend[j],total/fan[j].size,.721)
   }
   blend=dst
 }
 for(const face of mesh.faces){
    let [a,b,c,d]=face
    if(s>0)tri.push(a,b,c,a,c,d)
    else tri.push(a,c,b,a,d,c)
 }
 // Joint weights are computed after subdivision, in the straight hand.
 // A short padded transition between phalanges preserves knuckle volume.
 for(let [x,d,z,th] of mesh.points){
   const f=clamp(Math.round((8.54-z)/5.66),0,3),finger='finger'+s+'_'+f
   const l=fingerLength[f],r=width[f],y=d-base[f],u=z-mid(f),side=x-.32/k
   let links,nail=0,crease=0,spot=0,tendon=0,nailRim=0
   if(th>.00001){
     const t=blend[rig.length]
     if(d<17.4||th<.99)links=[origin,thumb,t]
     else if(d<21.58)links=[thumb,thumbTip,smooth(17.4,21.58,d)]
     else links=[thumbTip]
     const dx=(x+9.82-.13*(d-24.86))*.996+(z-13.33)*.284
     const a=dx/1.91, b=(d-26.4)/2.4
     nail=smooth(1.121,.816,a*a+b*b)*smooth(13.48,15.33,z)
     nailRim=bell(a*a+b*b-1.13,.19)*smooth(13.48,15.33,z)
     spot=bell(a-.21,.171)*bell(b-.07,.611)
     if(nail>0)z+=.181*nail
   }else if(d<7.22){
      links=[d<-8./k?'elbow'+s:origin]
      if(d<7.2&&d>-13.1/k)links=['elbow'+s,origin,smooth(-13.1/k,7.2,d)]
   }else if(d<18.18){
      links=[origin,palm,smooth(7.22,18.18,d)]
   }else if(d<base[f]+4.93){
      links=[palm,finger,smooth(18.18,base[f]+4.93,d)]
   }else if(y<l*.437+.31){
      links=[finger,finger+'b',smooth(l*.437-4.03,l*.437+.31,y)]
   }else if(y<l*.763+.19){
      links=[finger+'b',finger+'c',smooth(l*.763-3.71,l*.763+.19,y)]
   }else{
      links=[finger+'c']
      const a=(u-.106*(f-2))/(.553*r),b=(y-l+1.45)/(f===3?2.14:2.42)
      const q=(a*a)**1.23+(b*b)**1.45
      nail=smooth(1.17,.746,q)*smooth(.31,.53,side/r)
      nailRim=bell(q-1.125,.212)*smooth(.43,.69,side/r)
      spot=bell(a-.276,.213)*bell(b-.107,.542)
      if(nail>.0)x+=.151*nail
   }
   // Four metacarpal heads under the back of the hand, the soft
   // heel of the palm and the weight-bearing pad of each fingertip.
   let pad=0
   if(th<.01&&d>2.031){
      let across=bell(u,1.784)
      // The middle knuckle carries the highest ridge. Taper the back
      // of the hand toward the index and little finger sockets.
      const head=bell(y+1.93,2.907)*across*[.94,1.12,1.03,.82][f]
      x+=head*(boy?1.386:1.196)*smooth(1.609,3.964,x)
      const ray=u+(f-1.5)*.097*(d-21.)
      const shell=smooth(3.56,6.25,x)*bell(d-11.14,6.23)
      x+=(boy?.681:.488)*shell*bell(ray,1.621)
      tendon=shell*((boy?.053:.042)*bell(ray,1.301)-.046*bell(ray+1.228,.918))
      const hollow=bell(y+1.375,1.68)*bell(abs(u)-2.63,1.116)
      crease+=.154*shell*hollow+.074*hollow*smooth(1.31,3.01,x)
      const jointCap=bell(y+1.92,2.648)*bell(u,1.513)*smooth(2.191,3.96,x)
      tendon+=.049*jointCap
      crease+=.054*hollow*smooth(.47,2.53,x)
      x-=(boy?.385:.337)*bell(d-8.538,4.129)*bell(z+6.678,3.671)*smooth(-3.47,-5.72,x)
      x+=smooth(1.2,2.717,x)*(boy?.447:.335)*(bell(y-l*.423,2.361)+.624*bell(y-l*.739,1.973))
      pad=smooth(-.411,-1.913,x)*bell(y-l*.89,2.47)
      x-=pad*(boy?.423:.377)
   }
   if(y>2.6&&th<.01){
      const arc=.116*u+.089*u*u+.136*cos(f*1.93)
      const rear=smooth(-1.33,1.733,side)
      const joint=bell(y-l*.431+arc,.448)+.832*bell(y-l*.753+arc*.757,.381)
      const etch=bell(y-l*.431-.894+arc,.378)*bell(u-.724,1.84)+.718*bell(y-l*.753+.618+arc,.417)*bell(u+.266,1.622)
      crease+=(boy?.103:.081)*(joint+.61*etch)*smooth(-.62,.467,abs(side)/r)*(.93-.37*rear)
      tendon+=.019*rear*bell(u+.43,1.89)*(bell(y-l*.472,.547)+.86*bell(y-l*.792,.581))
      x-=.079*joint*Math.sign(x)*smooth(.2,.89,abs(side)/r)
   }
   pos.push(...at(x,d,z));rig.push(links)
   const heat=.023*bell(y-2.,5.)+.017*smooth(12.,23.,y)+pad*.051
   // At the base of the thumb a curved crease fades as the palm opens.
   // Keep the colour in the same skin mesh so the fingers cannot leave
   // a detached contour behind at the controls.
   const inner=smooth(-.736,-3.42,x)*smooth(5.42,8.32,d)*smooth(24.81,21.78,d)
   const arc=18.29+.154*z-.022*z*z
   crease+=inner*(.056*bell(d-arc,.582)*bell(z+2.64,9.1)
           +.046*bell(d-14.46+.313*z,.71)*bell(z-2.46,5.19))
   const rootHeat=(boy?.041:.032)*bell(d-18.3,2.687)*bell(u,2.141)+.031*bell(d-29.,2.81)*bell(th-1.,.22)
   crease+=.117*nailRim+.067*bell(d-19.38+.19*(x+9.),.527)*smooth(.883,.982,th)
   const soft=spot*nail*.118+tendon
   wash.push(1.-.34*crease+.53*tendon,lerp((boy?.789:.804)-heat-rootHeat,.881,nail)+soft-crease,lerp((boy?.605:.647)-heat-rootHeat,.783,nail)+soft-crease)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(tri);g.computeVertexNormals()
 g.setAttribute('wash',new T.Float32BufferAttribute(wash,3))
 b.at(origin).piece(g,hz(0xffcda5,1.5));b.parts.at(-1).rig=rig
}
