import {hatch,keelDetail} from './舷窗.js'
import {harbourCrew,greet} from './港客.js'
import {workshop} from './造型.js'
import {pigment} from './材质.js'
import {v,PI,TAU,lerp,sin,cos,rng} from './造型.js'
import {berth} from './下城.js'

// An unarmed volume study in decametres. The bounding box includes fins,
// keel and propellers. X runs from bow to stern, +Z is the disembarkation side.
export const shipSize=[31.2,8.2,8.4],peopleCount=216
export function scaleStudy(W,rotors=null){
 const {group,put,box,skin,cyl,lathe,oval,beam}=W
 const {floor,cz,zInner}=berth
 const p=(x,y,z)=>v(x,y,cz+z)
 const hull=()=>group('ship','北港飞行战舰 · 312 × 84 × 82 m')
 function blades(axis,centre,turns){
    const id='propeller'+rotors.size
    rotors.set(id,{axis,centre:centre.toArray(),turns})
    group(id,'战舰 · 螺旋桨')
 }
 hull()
 W.tint('hull')
 const annulus=(rows,n=48)=>put(skin(rows.map(([x,y,h,w,z=0])=>
    Array.from({length:n},(_,i)=>p(x,y+h*cos(TAU*i/n),z+w*sin(TAU*i/n))))))
 const sections=[[-15.6,-.18,0,0],[-15.48,-.18,.17,.19],[-13.2,-.15,1.71,1.75],
    [-12.32,-.11,2.15,2.23],[-10.9,-.08,2.49,2.73],[-8.7,-.04,2.73,3.04],
    [-6.7,0,2.91,3.24],[-3,.015,3,3.33],[1,.04,3.02,3.37],[5.7,.1,2.92,3.25],
    [8,.15,2.78,3.07],[10.8,.17,2.33,2.69],[12.6,.21,1.77,2.06],
    [14.27,.23,.84,.96],[14.8,.23,.55,.62],[14.94,.23,0,0]]
 annulus(sections,64)
 W.tint('band')
 for(let [x,y,h,w] of sections.slice(2,-2)){
    const t=x===-3||x===5.7?.18:.09
    annulus([[-t,-.09],[-t*.81,.075],[t*.84,.081],[t,-.09]].map(([u,s])=>[x+u,y,h+s,w+s]))
 }
 W.tint("hull")
 // Distinct keel, observation blister, aftercastle and horizontal tail planes.
 annulus([[-12.3,-1.43,0,0],[-11,-1.75,.89,1.37],[-8,-2.04,1.26,1.75],
    [-4,-2.24,1.21,1.82],[4,-2.16,1.21,1.73],[9,-1.88,1,1.3],[12,-1.31,0,0]],32)
 box(p(-1,-3.31,0),11.6,.41,1.74)
 for(const x of [-6.3,-4.5,-1,2,4.5]){
   lathe(p(x,-3.839,0),[[0,0],[.43,0],[.43,.14],[.27,.18],[.27,.42],[.53,.45],[.56,.68],[0,.68]],16)
 }
 W.tint("band")
 oval(p(-9.22,-2.43,0),1.61,.83,1.47,0,3)
 for(let s of [-1,1]){
   W.tint('hull')
   for(const x of [-7.98,8.58]){
     W.tint("hull")
     const Z=s*3.05
     annulus([[-1.88,0],[-1.62,.57],[-.8,.78],[1.12,.7],[1.45,.53],[1.74,.32],[1.78,0]].map(([u,h])=>[x+u,-.32,h,h,Z]),20)
     for(let r of [-1.24,.76])beam(p(x+r,-.34,Z),p(x+r+.16,-.34,Z),.819,.819,20)
     W.tint("band")
     beam(p(x+1.48,-.32,Z),p(x+2.06,-.32,Z),.17,.12,10)

   }
   W.tint("band")
   for(let i=0;i<3;i++)box(p(12.02+i*1.11,.48,s*(1.91+i*.32)),2.12,.23,2.85-i*.33,-s*.22)
   box(p(14.79,.16,s*3.41),1.62,2.86,.196)
   box(p(14.51,.08,s*3.41),1.21,3.44,.23)
   for(let i=0;i<4;i++) box(p(14.59,-1.56+i*.27,s*3.43),1.85,.113,.327)
   box(p(-.4,1.02,s*2.96),17.2,.39,.8)
   for(const x of [-6.53,0,6.53]){
     hatch(W,p,x,s)
   }
 }
 // Longitudinal lines across each segment have the same rails as the
 // transverse frames. All passenger hatches stay between the propulsion pods.
 for(let a of [-2.423,-1.629,-1.492,-.912,.912,1.492,1.629,2.423]){
    W.tint(Math.abs(a)>1.6?'harbour':'band')
    const segments=sections.slice(2,-2).map(([x,y,h,w])=>p(x,y+h*sin(a),w*cos(a)))
    for(let i=1;i<segments.length;i++)beam(segments[i-1],segments[i],.037,.037,7)
 }
 for(let [x,y,h,w] of sections.slice(2,-2)){
    W.tint('oldGold')
    for(let j=0;j<32;j++){
       const a=TAU*j/32
       const at=d=>p(x,y+(h+d)*cos(a),(w+d)*sin(a))
       beam(at(.048),at(.114),.042,.031,6)
    }
 }
 for(let s of [-1,1]){
    W.tint('ropeIron')
    for(let x of [-7.98,8.58]){
       for(let j=0;j<14;j++){
          const a=j*TAU/14
          const at=(t,k)=>p(x+t,-.32+k*cos(a),s*3.05+k*sin(a))
          beam(at(-1.16,.752),at(.803,.727),.048,.049,6)
          W.tint('oldGold')
          beam(at(-1.07,.789),at(-1.021,.797),.036,.028,6)
          W.tint('ropeIron')
       }
       // Two opposed pairs of twisted blades, with a round bearing cap.
       const hub=x+1.934
       if(rotors)blades('x',p(hub,-.32,s*3.05),s*(x<0?9:10))
       for(let j=0;j<4;j++){
          const a=TAU*j/4,ca=cos(a),sa=sin(a)
          const ring=[[.139,.038,-.036,.26],[.364,.103,-.072,.21],[.786,.138,-.082,-.053],[1.024,.106,.008,-.293],[1.122,.059,.049,-.37],[1.15,.002,.061,-.39]]
          const ps=ring.map(([rad,w,lean,pitch])=>Array.from({length:6},(_,i)=>{
             const q=TAU*i/6,dx=w*cos(q)*pitch+.164*w*sin(q),dw=lean+w*cos(q)
             return p(hub+dx,-.32+sa*rad+ca*dw,s*3.05+ca*rad-sa*dw)
          }))
          W.tint('oldGold')
          put(skin(ps))
       }
       if(rotors)hull()
       W.tint('oldGold')
       beam(p(hub-.108,-.32,s*3.05),p(hub+.121,-.32,s*3.05),.173,.136,14)
       W.tint('ropeIron')
       beam(p(hub+.121,-.32,s*3.05),p(hub+.159,-.32,s*3.05),.089,.077,12)
    }
    for(let x of [-6.53,0,6.53]){
       const near=(a,y,z)=>p(x+a,y,s*z)
       W.tint('cargoGlass')
       for(let j of [-1,1]){
          box(near(j*.891,1.489,3.398),.296,.147,.032)
          W.tint('ropeIron')
          for(let i of [-1,0,1])box(near(j*.891+i*.109,1.481,3.432),.019,.193,.02)
          box(near(j*.489,1.477,3.449),.033,.437,.032)
          W.tint('oldGold')
          box(near(j*.892,1.393,3.422),.399,.023,.074)
          box(near(j*.591,1.477,3.499),.051,.446,.027)
          for(let h of [1.303,1.498,1.666]){
             beam(near(j*.596,h,3.462),near(j*.596,h,3.532),.022,.015,7)
          }
          W.tint('cargoGlass')
       }
       W.tint('harbour')
       box(near(0,1.827,3.424),2.476,.083,.138)
       W.tint('oldGold')
       box(near(0,1.774,3.487),2.458,.041,.081)
       W.tint('honeyGlass')
       for(let k=-1;k<=1;k++)box(near(.178*k,1.718,3.486),.116,.041,.058)
    }
    // The broad stern rudders have thin horizontal control horns.
    for(let j=-3;j<=3;j++){
       const y=j*.341
       W.tint('ropeIron')
       box(p(14.783,y,s*3.54),1.396,.023,.052)
       W.tint('oldGold')
       for(let a of [-1,1])beam(p(14.78+a*.63,y,s*3.527),p(14.78+a*.63,y,s*3.589),.036,.027,7)
    }
 }
 // An observation blister, with narrow shaded windows and a centred keel.
 W.tint('harbour')
 box(p(-1.,-3.519,0),11.29,.098,1.136)
 for(let j=-4;j<=4;j++){
    const x=-1+.827*j
    W.tint('ropeIron')
    box(p(x,-3.544,0),.093,.144,1.553)
    W.tint('oldGold')
    for(let a of [-1,1])cyl(p(x,-3.616,a*.63),.044,.067,.101,6)
 }
 for(let x of [-11.38,-9.216,-7.373]){
    W.tint('harbour')
    const rad=x===-9.216?1.45:.58
    const z=x===-9.216?-2.43:-2.096
    const arch=t=>p(x,z-.827*sin(t),rad*cos(t))
    for(let k=0;k<14;k++)beam(arch(k*PI/14),arch((k+1)*PI/14),.042,.041,8)
 }
 W.tint('band')
 // Elevated propulsion sets kept within the flight envelope.
 for(let x of [-8.14,6.92]){
   lathe(p(x,2.34,0),[[0,0],[1.12,0],[1.06,.35],[.76,.5],[.67,.62],[.48,.74],[.36,1.15],[.25,1.23],[.19,1.7],[.12,1.96],[0,1.96]],24)
   if(rotors)blades('y',p(x,4.013,0),x<0?7:-7)
   for(let j=0;j<8;j++){
       const angle=j*TAU/8+.24,ca=cos(angle),sa=sin(angle)
       const rib=(u,q,h,offset)=>p(x+ca*u+sa*q,h+4.013,-sa*u+ca*q+offset)
       const sections=[[.121,.035,0,.45],[.265,.067,0,.426],[.641,.139,.016,.316],[1.276,.156,.063,.113],[1.83,.132,.091,-.064],[2.296,.063,.117,-.144],[2.344,.01,.114,-.144]]
       const blades=sections.map(([r,w,o,b])=>Array.from({length:8},(_,k)=>{
          const t=k*TAU/8
          return rib(r,o+w*cos(t),w*(b*cos(t)+.21*sin(t)),0)
       }))
       W.tint('band');put(skin(blades))
       W.tint('moorRail');beam(rib(.069,0,0,0),rib(.327,0,0,0),.047,.069,11)
    }
    if(rotors)hull()
    W.tint('harbour')
    cyl(p(x,3.926,0),.26,.29,.066,25)
    W.tint('oldGold')
    cyl(p(x,4.099,0),.23,.273,.039,24)
    for(let j=0;j<12;j++)cyl(p(x+.201*cos(TAU*j/12),4.136,.201*sin(TAU*j/12)),.019,.022,.043,6)
    W.tint('band')
   for(let s of [-1,1])beam(p(x,3.72,0),p(x,.95,s*2.18),.072,.21,8)
 }
 box(p(-.19,2.834,0),8.62,.75,1.35)
 box(p(-3.44,3.173,0),2.73,.64,1.61)
 box(p(-3.44,3.574,0),2.87,.18,1.82)
 for(let t of [-1,1])for(let x=0;x<7;x++)box(p(-4.47+x*.347,3.36,.823*t),.218,.19,.092)
 for(let x=11;x<15;x++)box(p(x,1.65,.02),1.18,1.61+(x-11)*.53,.27)
 keelDetail(W,p,sections)
 group('quayPath','北港 · 岸上石道')
 // Paving between the flagstone approaches, level with the three
 // walks. Keep the windlasses, lanterns and rail feet unobstructed.
 for(let side of [-1,1]){
    const lo=.985,hi=5.529,n=14,step=(hi-lo)/n
    for(let j=0;j<n;j++){
       const mid=side*(lo+step*(j+.5))
       W.tint(j%5===2?'dockSlate':'dockStone')
       box(v(mid,1.2515,-31.923),step-.006,.021,.577)
       for(let k of [-1,1]){
          W.tint('moorRail')
          box(v(mid,1.255,-31.923+k*.296),step-.004,.016,.016)
          W.tint('oldGold')
          cyl(v(mid-.118,1.264,-31.923+k*.296),.009,.008,.003,7)
       }
    }
 }
 group('gangways','三座登船桥')
 W.tint('bridge')
 for(let x of [-6.53,0,6.53]){
    const end=zInner+.035,start=cz+3.29,mid=(end+start)/2
    W.tint('ropeIron')
    box(v(x,floor-.073,mid),1.24,.119,end-start)
    for(let k=0;k<21;k++){
       const z=lerp(start,end,(k+.5)/21)
       W.tint(k===20||k===0?'harbour':'bridge')
       box(v(x,floor-.006,z),berth.gangwayWidth,.016,(end-start)/21-.0026)
       W.tint('ropeIron')
       for(let side of [-1,1])cyl(v(x+.562*side,floor+.002,z),.0064,.0079,.0048,6)
    }
    for(let s of [-1,1]){
       W.tint('harbour')
       for(let i=0;i<=8;i++){
           const z=lerp(start,end,i/8)
           cyl(v(x+.596*s,floor+.018,z),.019,.026,.034,8)
           cyl(v(x+.596*s,floor+.111,z),.018,.018,.024,8)
       }
    }
    W.tint('oldGold')
    for(let s of [-1,1]){
       W.tint('harbour')
       for(let i=0;i<=8;i++)box(v(x+.596*s,floor+.051,lerp(start,end,i/8)),.022,.11,.021)
       W.tint("ropeIron")
       for(let y of [.042,.111])box(v(x+.596*s,floor+y,mid),.016,.012,end-start)
       W.tint("harbour")
       box(v(x+.5*s,floor-.14,mid),.124,.079,end-start)
       box(v(x+.585*s,floor-.194,mid),.053,.03,end-start)
       for(let i=0;i<8;i++){
          const z=lerp(start,end,i/8)
          const y=k=>floor-(k%2?.193:.079)
          W.tint('oldGold')
          beam(v(x+.594*s,y(i),z),v(x+.594*s,y(i+1),lerp(start,end,(i+1)/8)),.011)
          W.tint('harbour')
          beam(v(x+.582*s,y(i),z),v(x+.611*s,y(i),z),.018,.019,6)
       }
    }
 }
}

export function buildPort(arrivals=false){
 const w=workshop(),rotors=arrivals?new Map():null
 scaleStudy(w,rotors)
 const body=w.finish()
 if(rotors)for(const {userData:data} of body.children){
    const rotor=rotors.get(data.source)
    if(rotor){data.rotor=rotor;data.source='ship'}
 }
 const rows=harbourCrew(body,arrivals)
 if(rows.length!==peopleCount)throw Error('Missing port passengers')
 pigment(body)
 for(const m of body.children)m.userData.scaleStudy=true
 return {body,rows}
}
export function comparison(arrivals=false){
 const {body,rows}=buildPort(arrivals)
 return greet(body,rows)
}
