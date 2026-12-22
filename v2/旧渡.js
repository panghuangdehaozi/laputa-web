import {v,D,TAU,PI,polar,rng,lerp,sin,cos,min,max} from './造型.js'

// A low bridge crosses from the foot of the western stair to the broken
// crown. Its paving is set out on the actual, slightly oblique spring line,
// in two short flights separated by a rain-worn landing.
const angle=-54*D
export const riverAngle=(r,u=0)=>angle+(13.609+u-.231*(47.861-r))/48.3
export const ford=(r,h,u=0)=>polar(r,riverAngle(r,u),h)
// The clapper and the listener share the same pendulum. The tail catches
// a different part of each gust, the bronze only sounds near the lip.
const windAz=riverAngle(47.107,-.799)+PI*.5
export const swayAxis=polar(1,windAz,0)
export const chime=ford(47.107,12.544+1.214,-.799).addScaledVector(swayAxis,.57)
export function pendulum(t){
 const gust=.5+.5*cos(.803*t-1.23)
 return .446*sin(1.822*t+.198*sin(.641*t))*(.269+.731*gust*gust)
}
const sets=[[44.235,44.638,12.482,12.362,7],[46.223,46.715,12.362,12.544,9]]
export const fordFlights=sets.map(([l,h,y,H,N])=>{
   const r=(l+h)*.5,a=riverAngle(r)
   return {r,a,l:y<H?l:h,h:y<H?h:l,y:min(y,H),H:max(y,H),width:1.32,L:h-l,N,radial:true,broad:true}
})
const broken=(r,u)=>r>44.177&&r<44.673&&u<-.443||r>44.67&&r<45.11&&u<-.704
export function causeway(W){
 const R=rng(191567),{group,put,raw,lathe,box,beam,sweep,oval,tint}=W
 group('ford','断桥旧渡 · 退台与风铃','lane')
 const id=()=>R()<.472?'limeFlag':R()<.537?'silverFlag':'goldFlag'
 const tri=(name,rows)=>{
    tint(name)
    const pos=[],idx=[]
    for(const f of rows){
       f.reverse()
       const n=pos.length/3
       for(const p of f)pos.push(p.x,p.y,p.z)
       for(let j=1;j<f.length-1;j++)idx.push(n,n+j,n+j+1)
    }
    put(raw(pos,idx))
 }
 // A separate worn arris on each tread. The flat bedding underneath
 // carries the whole foot across the small gap between adjacent blocks.
 const paver=(mat,l,h,u,z,floor,Y,wear=.004,bevel=.003)=>{
    const X=R(-wear,wear),Z=R(-wear,wear)
    const a=R(-wear,wear),c=R(-wear,wear)
    const loop=(y,b)=>[ford(l+b,y,u+b+X),ford(l+b,y,z-b+Z),ford(h-b,y,z-b+c),ford(h-b,y,u+b+a)]
    const base=loop(floor,0),edge=loop(Y-bevel,0),top=loop(Y,bevel)
    const faces=[top,[...base].reverse()]
    for(let k=0;k<4;k++){
       const j=(k+1)%4
       for(let [from,to] of [[base,edge],[edge,top]])faces.push([from[k],from[j],to[j],to[k]])
    }
    tri(mat,faces)
 }
 function slab(l,h,y,u=-.791,z=.791){
    paver('flint',l-.001,h+.001,u,z,12.185,y-.0047,0,.0003)
 }
 function paving(l,h,b,y,n,edge=false){
    let breaks=Array.from({length:n+1},(_,i)=>lerp(b,.794,i/n)+(i===0||i===n?0:R(-.053,.054)))
    for(let i=0;i<n;i++){
       const lo=breaks[i],hi=breaks[i+1]
       if(broken(.5*(l+h),.5*(lo+hi)))continue
       const gap=.00079
       paver(edge&&i%2===1?'goldFlag':id(),l+gap,h-gap,lo+gap,hi-gap,y-.039,y+R(-.00064,.00068),.00083,.00183)
    }
 }
 for(let [l,h,y,n] of [[41.186,44.235,12.482,22],[44.638,46.223,12.362,12],[46.715,47.604,12.544,7]]){
    for(let j=0;j<n;j++){
       const r=lerp(l,h,j/n),s=lerp(l,h,(j+1)/n)
       const outer=s>=44.18&&r<44.666?-.444:r>44.568&&r<45.112?-.682:-.791
       slab(r,s,y,outer)
       paving(r,s,outer,y,6+(j%3)+(j%2),j===n-1||!j)
    }
 }
 for(const [l,h,y,H,n] of sets){
    const lower=y>H
    for(let j=0;j<n;j++){
       const a=lerp(l,h,j/n),b=lerp(l,h,(j+1)/n)
       const Y=lerp(y,H,(j+(lower?0:1))/n)
       const side=lower?-.452:-.791
       slab(a,b,Y,side)
       paving(a,b,side,Y,lower?4+(j%2):5+(j%2),true)
       const k=lower?b-.006:a+.006
       for(let edge of [-1,1]){
          const u=edge<0?side+.067:.728
          paver('harbour',k-.0038,k+.0038,u-.024,u+.024,Y-.006,Y+.0018,0,.001)
       }
    }
 }
 // Bases of the missing rail remain embedded in the fallen side. A low
 // curb and fragments flank the approach. Keep the turning court open.
 const level=r=>r<44.235?12.482:r<44.638?lerp(12.482,12.362,(r-44.235)/.403):r<46.223?12.362:r<46.715?lerp(12.362,12.544,(r-46.223)/.492):12.544
 for(let side of [-1,1]){
    for(let j=0;j<29;j++){
       const l=41.232+.219*j,h=l+.215,u=.826*side
       if(side<0&&h>42.41&&l<45.221||side>0&&l>45.61&&h<46.32)continue
       const y=max(level(l),level(h))
       let size=R(.159,.22)
       if(j%4===2)size+=.063
       if(side>0&&j>12&&j<18)size*=.52
       paver('saltGrey',l,h,u-.093,u+.093,12.114,y+size,.007,.009)
       paver(j%3?'silverFlag':'limeFlag',l-.003,h+.003,u-.107,u+.107,y+size-.012,y+size+.036,.006,.008)
    }
 }
 // Wind bell on a survivor of the parapet, with an old green copper hood,
 // iron hanging loop, brass clapper, thin chains and a stone socket.
 const r=47.107,u=-.799,y=12.544
 const origin=ford(r,y,u),az=riverAngle(r,u)
 const lift=(x,h,z)=>origin.clone().add(polar(x,az+PI*.5,h)).add(polar(z,az,0))
 const band=(key,h,r,H,top,n=16)=>{tint(key);W.cyl(lift(0,h,0),top,r,H,n)}
 band('dockStone',.309,.161,.374,.138,8)
 band('oldPaving',.494,.174,.062,.174,8)
 band('harbour',.581,.094,.153,.067)
 band('oldGold',.656,.091,.028,.091)
 band('ropeIron',1.061,.057,.894,.041)
 for(const h of [.859,1.365,1.509])band('oldGold',h,.061,.027,.063)
 band('patina',1.561,.079,.084,.009)
 const arm=(x,h,z,X,H,Z,w,r=w,key='harbour')=>{
    tint(key);beam(lift(x,h,z),lift(X,H,Z),w,r,9)
 }
 arm(-.062,1.412,0,.681,1.412,0,.039,.023)
 arm(0,1.13,0,.328,1.401,0,.037,.026)
 arm(.519,1.413,0,.519,1.489,0,.021,.007,'oldGold')
 arm(.57,1.398,0,.57,1.251,0,.007,.006,'ropeIron')
 tint('patina')
 lathe(lift(.57,.951,0),[[.168,0],[.169,.019],[.141,.034],[.105,.138],[.086,.231],[.064,.258],[.037,.274],[.029,.304],[0,.306]],23)
 tint('oldGold')
 lathe(lift(.57,.961,0),[[.116,0],[.173,.002],[.17,.024],[.136,.021]],24)
 lathe(lift(.57,1.12,0),[[.082,0],[.104,0],[.107,.016],[.081,.017]],24)
 // The inside shadow and brass striker can be seen from underneath.
 tint('ropeIron')
 lathe(lift(.57,.974,0),[[.132,.008],[.101,.114],[.077,.19],[.055,.225],[0,.239]],24)
 arm(.57,1.216,0,.57,.891,0,.0069,.0062,'sounding')
 tint('sounding')
 oval(lift(.57,.977,0),.034,.039,.034)
 oval(lift(.57,.9,0),.013,.024,.013)
 // Split silk at the eye with a narrow gold stitch. Sections follow a
 // fold on each side of the centreline. The back is also visible.
 tint('signalRed')
 oval(lift(.57,.882,0),.022,.018,.019)
 for(let tail of [-1,1]){
    const sail=(f,t)=>{
       const alpha=-.51+1.94*f-.54*tail+.285*sin(7*f)
       const width=tail<0?.0172:.0234
       const q=t*width*(.61+.49*sin(1.85*f))
       const u=.57+(.153+.048*tail)*f*f+.081*f+.017*f*sin(5.531*f)
       const h=.884-f*(tail<0?.229:.274)+.081*f*f*f+.011*f**8*Math.abs(t)
       const z=tail*(.004+.047*f)+.049*f*cos(f*4.59)
       return lift(u+sin(alpha)*q,h+.56*q+.006*t*t,z+cos(alpha)*q)
    }
    for(let i=0;i<6;i++){
       const edges=[-1,-.869,-.771,0,.771,.869,1]
       const a=edges[i],b=edges[i+1]
       tint(i===1||i===4?'signalTrim':'signalRed')
       put(W.skin(Array.from({length:25},(_,k)=>[sail(k/24,a),sail(k/24,b)]),false,false))
    }
 }
 for(let k=0;k<7;k++){
    const a=TAU*k/7
    tint('moorRail')
    oval(lift(.57+.118*cos(a),1.048,.118*sin(a)),.013,.019,.013,0,0)
 }
 // Traces of collapse and a root bend along the inner edge.
 for(let j=0;j<53;j++){
    const r=R(44.737,46.221),s=R(.011,.095),u=(R()<.76?-1:1)*R(.578,.736)
    if(broken(r,u))continue
    tint(R()<.437?'flint':'saltGrey')
    oval(ford(r,level(r)+.13*s,u),s,s*R(.24,.58),s*R(.43,.83),R(-PI,PI),0)
 }
 for(let [r,L,side] of [[44.421,1.72,-1],[45.036,.81,1],[46.107,1.989,1]]){
    const x=r,y=level(x)
    const lead=side<0?-.408:.869
    const rows=[[.33,-.047,lead*.6],[.185,.021,lead*.84],[0,.041,lead],[-.058,.019,lead+.125*side],[-.117,-.114,lead+.184*side],[-.04,-.46*L,lead+.204*side],[.373,-.787*L,lead+.253*side],[.318,-L,lead+.143*side]]
    tint('bark')
    sweep(rows.map(([d,h,q])=>ford(x+d,y+h,q)),[.027,.034,.049,.039,.032,.021,.015,.003],7,24,.143)
 }
}

// Wind on the sill. Use the surviving upper faces of the cut stones as
// planting sites; loose bits of the broken vault have no ideal flat plane.
export function bellGrass(root,S){
 const R=rng(2793455),owner='ford'
 const colors=[0x9ebc44,0x90a638,0xb0c850,0x649754,0x6e993f,0x81a945]
 const green=()=>colors[R(0,colors.length)|0]
 const bank=(p,h,u,dense)=>{
    const y=R(.71,1.4),t=R(-PI,PI),w=y*h,tone=green()
    const amount=dense?9:5
    for(let j=0;j<amount;j++){
       const a=t+j*2.39,l=R(.49,1.097)*w
       const base=p.clone().add(polar(j/amount*h*.249,a,-.047*l))
       S.blade(owner,base,a,min(.012,R(.027,.064)*l),l,R(.23,.717)*l,j%4?tone:green())
    }
    if(R()<(dense?.434:.19)){
       const az=t+PI*.46
       S.frond(owner,p,polar(.47,t,.852),w*R(.916,1.842),az,R(.846,1.228),green())
    }
    if(R()<(dense?.12:.072)){
       const size=R(.717,1.63)*w
       const stem=p.clone().add(polar(.436*size,t,size))
       S.tendril(owner,[p,stem],size*.014)
       S.bloom(stem,t,min(.0142,size*.118),R()<.39?0xffe67c:0xfffbcb,owner)
    }
 }
 function trail(p,L,az,size){
    const root=p.clone(),tw=R(-.213,.27),yaw=az+R(-.317,.34),links=[root]
    for(let k=1;k<=13;k++){
       const f=k/13
       const curve=size*(.76+sin(f*3.21)*.44)
       const t=yaw+tw*f+.226*sin(f*5.461)
       const q=p.clone().add(polar(curve*(1-(1-f)**5),t,size*sin(PI*f)-L*f*f))
       links.push(q)
       for(let j of [-1,1]){
          const w=R(.311,.824)*size*(1.-.814*f)
          const pt=q.clone().lerp(links[k-1],R(0,.81))
          S.ivy(owner,pt,t+R(-.3,.3),j*R(.572,1.481),w,w*1.411,green(),R(.695,1.192))
       }
    }
    S.tendril(owner,links,.0397*size)
 }
 // Filter before sampling, so the long ring wall outside the view never
 // receives a carpet of unseen triangles. Fertility follows cracks.
 for(let o of root.children){
    const {source:key,surface}=o.userData
    if(!['outerWest','ford'].includes(key)||!['wall','pier','stone','walkstone','slab','flint','silverFlag','limeFlag','goldFlag','oldPaving','kelpStone','bush'].includes(surface))continue
    const G=o.geometry,P=G.attributes.position,ind=G.index.array
    const a=v(),b=v(),c=v(),u=v(),w=v(),normal=v()
    for(let j=0;j<ind.length;j+=3){
       a.fromBufferAttribute(P,ind[j])
       if(a.y<11.214||a.y>15.31||a.x> -16.||a.z<23.42)continue
       b.fromBufferAttribute(P,ind[j+1]);c.fromBufferAttribute(P,ind[j+2])
       normal.crossVectors(u.subVectors(b,a),w.subVectors(c,a))
       const size=normal.length()
       if(size<.000027||Math.abs(normal.y)<.513*size)continue
       const ford=key==='ford',bush=surface==='bush'
       const N=Math.floor(R()+.5*size*(ford?21:bush?32:20))
       for(let k=0;k<N;k++){
          const f=Math.sqrt(R()),g=R()*f
          const p=a.clone().multiplyScalar(1-f).addScaledVector(b,f-g).addScaledVector(c,g)
          const r=Math.hypot(p.x,p.z),az=Math.atan2(p.x,p.z)
          if(az< -54.1*D||az> -29*D||r<41.08||p.y<11.833)continue
          const q=(az-riverAngle(r))*48.3
          const stairs=(r>42.815&&r<44.052&&az<=-39.204*D&&Math.abs(r-43.404)<.534)
          const deck=r>=42.43&&r<47.49&&Math.abs(q)<.593
          const edge=r>46.887&&p.y>12.235&&p.y<12.83&&!deck
          if(stairs||deck&&!bush||ford&&p.y>12.945)continue
          const pocket=.37+.243*sin(2.451*p.x+.681*p.z)+.207*cos(p.z*3.82-.847*p.x)+.187*sin(7.93*p.z+4.53*p.x)
          const clear=bush?.911:edge?.36+.68*pocket:ford?.547+.16*pocket:pocket*.65
          if(R()>clear)continue
          const width=(edge?R(.078,.244):bush?R(.058,.133):R(.027,.112))*(.85+.454*pocket)
          bank(p,width,az,edge||bush)
          if((edge||bush||ford&&p.y>12.551)&&R()<.087){
             const heading=ford?az+(q>0?1:-1)*PI*.5:az+(r<48?PI:0)
             trail(p,R(.233,.989),heading,min(.172,width*1.316))
          }
       }
    }
 }
}
