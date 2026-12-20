import {v,polar,rng,PI,TAU,D,cos,sin,max,min,lerp} from './造型.js'

import {outerLanding} from './西埠.js'

// An exterior goods hoist beside the west gate. The mechanism is in the
// right reveal. The opening on the axis of the arch is kept for future use.
export const lift={
   angle:-77.956*D,r:50.862,lower:1.266,upper:12.819,
   axle:13.777,sheave:.329,mid:-.142,
   x:.546,z:.498,gate:.258
}
export const liftRise=lift.upper-lift.lower
const a=lift.angle,c=cos(a),s=sin(a)
export const liftPoint=(x,y,z)=>v((lift.r+z)*s+x*c,y,(lift.r+z)*c-x*s)
export const fromLift=(x,z)=>[c*x-s*z,s*x+c*z-lift.r]
const axle=liftPoint(0,lift.axle,lift.mid)
const side=polar(1,a+PI*.5,0)
const owner='westHoist'
export function westHoist(W){
 const {group,tint,box,beam,put,raw,lathe,cyl,oval}=W
 const p=liftPoint
 const {upper:H,lower:L,sheave:wheel,mid,axle:shaft}=lift
 const R=rng(6713459)
 const part=(id,title,mat='harbour')=>group(id,'西门云梯 · '+title,mat)
 const block=(id,u,y,z,w,h,d,t=0)=>{
    tint(id);box(p(u,y,z),w,h,d,a+t)
 }
 const rod=(id,x,h,y,u,H,z,w,d=w,n=9)=>{
    tint(id);beam(p(x,h,y),p(u,H,z),w,d,n)
 }
 const coin=(id,x,h,y,w,d,n=1)=>{
    tint(id);oval(p(x,h,y),w,d,w,a,n)
 }
 const ring=(id,x,h,y,r,b,n=18)=>{
    tint(id);cyl(p(x,h,y),r,r,b,n)
 }
 const post=(x,y,z,r=.026,h=.166,light=false)=>{
    tint('harbour')
    lathe(p(x,y,z),[[r*1.07,-.012],[1.39*r,.012],[r,.019],[.807*r,.023],[.731*r,h-.026],[r,h-.017],[r,h-.011],[.77*r,h],[0,h]],10)
    for(let f of [.128,.819])ring('oldGold',x,y+h*f,z,r*1.121,.007,10)
    if(light){
       ring('oldGold',x,y+h+.01,z,r*1.77,.024,8)
       ring('deckLamp',x,y+h+.052,z,r*1.21,.07,8)
       for(let j=0;j<4;j++){
          let o=j*PI*.5+.34
          block('ropeIron',x+1.21*r*cos(o),y+h+.049,z+1.21*r*sin(o),.003,.082,.003)
       }
       tint('harbour')
       lathe(p(x,y+h+.087,z),[[r,.0],[r*1.837,.006],[r*1.837,.013],[r*.971,.027],[r*.251,.047],[0,.051]],10)
       coin('oldGold',x,y+h+.139,z,.009,.018)
    }else coin('oldGold',x,y+h,z,r*.817,r*.932)
 }
 function railing(x,y,z,X,Z,n,old=false){
    const t=Math.atan2(X-x,Z-z)
    const len=Math.hypot(x-X,z-Z)
    const m=old?'harbour':'ropeIron'
    for(let i=0;i<=n;i++){
       const u=i/n,U=lerp(x,X,u),V=lerp(z,Z,u)
       block(m,U,y+.055,V,.011,.122,.012,t)
       if(i<n){
          const q=lerp(x,X,(i+.5)/n),v=lerp(z,Z,(i+.5)/n),w=len/n*.342
          for(let sign of [-1,1]){
             const u=q+sin(t)*w*sign,z=v+cos(t)*w*sign
             rod(m,q,y+.027,v,u,y+.065,z,.0038)
             rod(m,u,y+.065,z,q,y+.098,v,.0038)
          }
          coin('oldGold',q,y+.066,v,.0087,.01,0)
       }
    }
    for(let h of [.021,.101,.116])rod(h>.106?'oldGold':m,x,y+h,z,X,y+h,Z,h>.106?.009:.006)
 }
 outerLanding(W)
 part(owner,'站台和通往西街的坡道')
 // Sloping stone causeway. The bed projects under every slab and joins
 // the actual centre of the street. Copper inlays point towards the car.
 const floor=z=>lerp(12.731,H,min(1,max(0,(z+2.817)/.689)))
 const rows=(lo,hi,l,h,mat,bottom,extra=0,bevel=.0028)=>{
    const shape=(z,x,d)=>[p(x[0],floor(z)+extra+d,z),p(x[1],floor(z)+extra+d,z)]
    const bag=(b,d)=>[...shape(lo+b,[l+b,h-b],d),...shape(hi-b,[l+b,h-b],d).reverse()]
    const base=[p(l,bottom,lo),p(h,bottom,lo),p(h,bottom,hi),p(l,bottom,hi)]
    const rim=bag(0,-bevel),top=bag(bevel,0),V=[],I=[]
    function face(c){
       const i=V.length/3
       for(let q of c)V.push(...q.toArray())
       I.push(i,i+1,i+3,i+1,i+2,i+3)
    }
    face([...top].reverse());face(base)
    for(let i=0;i<4;i++){
       const j=(i+1)%4
       for(let [row,q] of [[base,rim],[rim,top]])face([row[j],row[i],q[i],q[j]])
    }
    tint(mat);put(raw(V,I))
 }
 // One continuous inclined foundation. A chamfer between two base
 // blocks can otherwise expose the street below through a tile joint.
 // The top courses still carry every visible chamfer and copper trim.
 const bed=[[-2.819,12.728],[-2.128,H-.003],[-.512,H-.003],[-.512,12.471],[-2.819,12.471]]
 const vertices=[],faces=[]
 for(let x of [-.587,.587])for(let [z,y] of bed)vertices.push(...p(x,y,z).toArray())
 for(let i=0;i<5;i++){
    const j=(i+1)%5
    faces.push(i,j,i+5,j,j+5,i+5)
 }
 for(let k=1;k<4;k++)faces.push(0,k+1,k,5,k+5,k+6)
 tint('dockStone');put(raw(vertices,faces))
 for(let j=0;j<16;j++){
    const low=-2.819+2.307*j/16,high=low+2.307/16,up=floor(.5*(low+high))
    const phases=[-.562,-.426,-.29,R(-.199,-.087),R(.02,.152),.291,.426,.562]
    for(let k=0;k<7;k++){
       const key=k===1||k===5?'saltGrey':k===0||k===6?'goldFlag':R()<.471?'silverFlag':'limeFlag'
       rows(low+.0014,high-.0016,phases[k]+.0008,phases[k+1]-.0007,key,up-.067,R(-.0006,.0006))
    }
    for(const s of [-1,1]){
       rod('oldGold',s*.34,floor(low)+.0007,low,s*.34,floor(high)+.0007,high,.0024)
       if(j>3&&j%2===0)ring('oldGold',s*.339,up+.0014,low+.071,.012,.003,8)
       if(j>4)block('harbour',s*.557,up+.036,low+.072,.078,.091,.141)
    }
 }
 for(let y of [L,H]){
    const high=y===H
    const start=high?-2.09:-1.503
    if(!high){
       block('saltGrey',0,L-.083,-1.003,1.149,.149,1.021)
       block('dockStone',0,L-.205,-.834,1.086,.183,.671)
       for(let j=0;j<8;j++){
          const z=-.571-.122*j
          for(let k=0;k<6;k++){
             const x=(k-2.5)*.19
             block((j+k)%3?'brine':'goldFlag',x,L-.013,z,.187,.026,.119)
          }
          for(let d of [-1,1]){
             block('oldGold',d*.341,y+.001,z,.009,.003,.122)
             ring('oldGold',d*.341,y+.002,z,.012,.003,8)
          }
       }
    }
    for(let d of [-1,1]){
       const x=d*.511
       railing(x,y,start,x,-.532,high?9:6,true)
       post(x,y,start,.031,.181,true)
       post(x,y,-.542,.037,.232,true)
       if(high)post(x,y,(start-.54)/2,.026,.142)
       block('harbour',d*.393,y+.053,-.556,.226,.112,.038)
       block('oldGold',d*.393,y+.114,-.556,.237,.014,.053)
       post(d*.276,y,-.556,.015,.118)
       for(let side of [-1,1]){
          const z=-.556-.021*side
          const u=d*.393
          rod('oldGold',u,y+.063,z,u,y+.063,z-.008*side,.044,.044,14)
          rod('patina',u,y+.063,z-.006*side,u,y+.063,z-.01*side,.037,.037,14)
          for(let j of [-1,1]){
             const sign=high?1:-1
             rod('oldGold',u+j*.022,y+.063+sign*.011,z-.012*side,u,y+.063-sign*.011,z-.012*side,.004)
          }
       }
    }
    for(let k of [0,1,2]){
       const z=-.813-.223*k
       for(let d of [-1,1])rod('moorRail',d*.029,y+.002,z-.045,0,y+.002,z,.0036)
    }
    block('patina',0,y-.014,-.523,1.137,.027,.028)
    for(let j=-6;j<=6;j++)block('oldGold',j*.075,y+.0006,-.524,.038,.004,.017,.14)
 }
 // Open steelwork. Paired channel uprights, diagonal braces, bearing
 // flanges and timber fenders leave a view straight out to sea.
 const guide=.693
 for(let side of [-1,1]){
    const x=guide*side
    for(let [j,z] of [-.64,.082,.592].entries()){
       const w=j===1?.052:.072
       block('ropeIron',x,.5*(shaft+L)-.31,z,w,shaft-L+.62,.078)
       for(let d of [-1,1])block('harbour',x+d*w*.48,.5*(shaft+L)-.26,z,.013,shaft-L+.54,.113)
       for(let y of [L-.11,L+.092,H-.217,H+.151,shaft-.29,shaft-.113]){
          block('oldGold',x,y,z,.128,.048,.14)
          block('harbour',x,y+.041,z,.123,.035,.137)
       }
       for(let y of [L-.18,H-.28]){
          block('ropeIron',x,y,z,.19,.133,.188)
          rod('oldGold',x+side*.041,y,z,x+side*.098,y,z,.04,.041)
       }
    }
    // Only the two end stations anchor to the stone. The open arch stays
    // free along its axis, even at the lower landing.
    for(let y of [L,H]){
       block('harbour',x,y-.21,-.571,.163,.135,2.661)
       block('ropeIron',x,y-.329,-.731,.134,.123,2.14)
       block('patina',x,y-.144,-.554,.212,.034,2.447)
       for(let j=0;j<8;j++)rod('oldGold',x+side*.06,y-.21,.55-j*.301,x+side*.094,y-.21,.55-j*.301,.022)
       rod('harbour',x,y-.812,-1.516,x,y-.251,.047,.079)
       rod('harbour',x,y-.823,-1.432,x,y-.241,-.482,.053)
       block('oldGold',x,y-.827,-1.43,.184,.25,.097)
       block('ropeIron',x,y-.829,-1.498,.269,.337,.156)
    }
    for(let k=0;k<=11;k++){
       const y=L+.196+k*(H-L-.601)/11
       block('harbour',x,y,-.036,.135,.082,1.314)
       for(let z of [-.642,.081,.596]){
          block('patina',x+side*.058,y,z,.021,.117,.171)
          rod('oldGold',x+side*.056,y,z,x+side*.094,y,z,.023)
       }
       if(k<11){
          const Y=L+.196+(k+1)*(H-L-.601)/11
          const step=k%2?.591:-.621
          rod(k%3?'harbour':'oldGold',x+.031*side,y,step,x+.031*side,Y,-.03-step,.026)
          rod('ropeIron',x+.049*side,y,-.03-step,x+.049*side,Y,step,.016)
       }
    }
    // Two bearings let the cable and wheel move together.
    block('ropeIron',x,shaft-.137,mid,.164,.276,.981)
    block('patina',x,shaft-.287,mid,.181,.061,1.026)
    block('oldGold',x,shaft-.051,mid,.177,.067,1.091)
    rod('harbour',x-.166,shaft,mid,x+.166,shaft,mid,.088,.081,22)
    coin('oldGold',x+.171*side,shaft,mid,.06,.06)
    // Copper storm cap, inset ribs and end finials.
    for(let j=0;j<13;j++){
       const pt=t=>[shaft+.068+.429*sin(t*PI),mid+.527*cos(t*PI)]
       const [h,z]=pt(j/13),[Y,Z]=pt((j+1)/13)
       for(let k of [-1,1]){
          rod('patina',x+k*.21,h,z,x+k*.21,Y,Z,.024)
          if(j%2===0)rod('oldGold',x-.189,h,z,x+.189,h,z,.015)
       }
       const rows=[[p(x-.21,h,z),p(x+.21,h,z)],[p(x-.21,Y,Z),p(x+.21,Y,Z)]]
       tint(j%3?'harbour':'patina');put(W.skin(rows,false,false))
    }
    coin('oldGold',x,shaft+.488,mid,.051,.094)
 }

 // Counterweights ride outside the diagonals. A second sheave shares the
 // same bearing, on the other side of the upright.
 part('hoistDrums','绞轮与轴套')
 for(let sign of [-1,1]){
   const band=(x,r,t)=>p(x,shaft+r*sin(t),mid+r*cos(t))
   for(let x of [sign*.565,sign*.839]){
      tint('ropeIron')
      rod('ropeIron',x-.072,shaft,mid,x+.072,shaft,mid,.103,.093,21)
      for(let j=0;j<28;j++){
         const t=TAU*j/28,e=TAU*(j+1)/28
         if(j%4===0){
            tint('patina');beam(band(x,.071,t),band(x,wheel*.96,t),.042,.03)
            tint('oldGold');beam(band(x,.071,t+.011),band(x,wheel*.95,t+.084),.018,.014,7)
         }
         tint('harbour');beam(band(x,wheel-.041,t),band(x,wheel-.041,e),.038,.038,9)
         for(let side of [-1,1]){
            tint('oldGold');beam(band(x+side*.034,wheel-.02,t),band(x+side*.034,wheel-.02,e),.014,.014,7)
         }
      }
   }
 }
 part('hoistBalance','生铁配重')
 for(let sign of [-1,1]){
    const x=.839*sign
    for(let k=0;k<6;k++){
       const y=H+.051+(k-2.5)*.081
       block(k%2?'harbour':'ropeIron',x,y,mid-wheel,.109,.078,.212)
       block('oldGold',x+.056*sign,y,mid-wheel,.013,.026,.142)
    }
    block('patina',x,H+.313,mid-wheel,.136,.051,.239)
    for(let f of [-1,1])rod('oldGold',x+.056*sign,H-.198,mid-wheel+.082*f,x+.056*sign,H+.322,mid-wheel+.082*f,.009)
 }
 // At rest the car is down. Scale cables from their upper pulleys rather
 // than dropping a spare rope below the platform.
 for(let [key,x,z,low] of [['hoistLine',.565,mid+wheel,L+.285],['hoistTail',.839,mid-wheel,H+.313]]){
    part(key,'吊缆')
    for(let k of [-1,1]){
       rod('hawser',k*x,low,z,k*x,shaft,z,.0137,.0137,10)
       for(let f of [-1,1])rod('ropeIron',k*x+f*.008,low,z+.008,k*x+f*.008,shaft,z+.008,.0033)
    }
 }
 part('hoistCart','观云台与提梁')
 // A timber deck with no collision seam at the entrance. Directional
 // wood grain and copper tacks go under the boot soles.
 block('harbour',0,L-.054,0,1.146,.085,1.021)
 block('patina',0,L-.093,0,1.157,.031,1.037)
 for(let j=0;j<18;j++){
    const x=(j-8.5)*.0606
    block(j%4?'oldWood':'teak',x,L-.0117,0,.0591,.0234,.974)
    for(let z of [-.454,-.182,.192,.454])ring('oldGold',x,L+.00046,z,.0047,.0021,7)
 }
 block('oldGold',0,L-.013,-.49,1.126,.023,.028)
 block('harbour',0,L+.028,.489,1.106,.069,.038)
 for(let z of [-.386,-.103,.103,.384])block('ropeIron',0,L-.136,z,1.107,.091,.057)
 for(let side of [-1,1]){
    const x=side*.526
    block('ropeIron',x,L+.027,0,.037,.067,1.)
    railing(x,L+.039,-.459,x,.469,7)
    for(let j of [-.471,-.122,.189,.469])post(x,L+.018,j,.019,j>.45?.182:.158,j>.45)
    block('harbour',x,L+.133,.188,.073,.312,.074)
    block('patina',x,L+.296,.188,.123,.041,.104)
    rod('oldGold',x,L+.264,.181,x,L+.061,-.118,.017)
    rod('oldGold',x,L+.264,.197,x,L+.061,.438,.017)
    rod('oldGold',x,L+.299,.179,side*.567,L+.349,.188,.027,.019)
    for(let z of [-.42,.411]){
       block('oldGold',x,L-.101,z,.126,.163,.076)
       rod('ropeIron',x-.064,L-.103,z,x+.064,L-.103,z,.037)
    }
    railing(.246*side,L,-.443,.52*side,-.443,2)
    post(.25*side,L,-.444,.013,.119)
 }
 railing(-.507,L+.009,.482,.507,.482,8)
 post(0,L+.011,.482,.014,.127)
 // Brass sun compass set into the floor.
 for(let [id,h,r] of [['ropeIron',.0002,.173],['oldGold',.00054,.168],['patina',.00095,.144]]){
    ring(id,0,L+h,0,r,.00068,36)
 }
 for(let j=0;j<12;j++){
    const a=TAU*j/12,len=j%3?.087:.143
    rod('oldGold',0,L+.001,0,len*sin(a),L+.001,len*cos(a),.002,.00076)
    ring(j%3?'ropeIron':'oldGold',sin(a)*.156,L+.0012,cos(a)*.156,.005,.0011,7)
 }
 ring('oldGold',0,L+.0017,0,.026,.0014,12)
 // Retractable half gates. Their solid section slides behind each seat.
 for(let side of [-1,1]){
    part(side<0?'hoistPort':'hoistStar','合拢的护栏')
    railing(side*.002,L+.021,-.474,side*.255,-.474,2,true)
    block('oldGold',side*.006,L+.083,-.474,.011,.132,.013)
 }
 // Two station barriers protect the empty landing. The ground-floor
 // gate is modelled open, the upper one closed in the static file.
 for(let stop of [0,1])for(let d of [-1,1]){
    part('hoistDoor'+stop+(d<0?'L':'R'),'站台栅栏')
    const start=stop===0?.26:.002
    const y=stop===0?L:H
    railing(d*start,y+.013,-.616,d*(start+.255),-.616,2,true)
    block('oldGold',d*(start+.006),y+.077,-.616,.012,.124,.017)
 }
}
const moving=new Set(['hoistDrums','hoistBalance','hoistLine','hoistTail','hoistCart','hoistPort','hoistStar'])
export const movingHoist=key=>moving.has(key)||key?.startsWith('hoistDoor')
export function hoistRig(root){
 const parts=root.children.filter(m=>movingHoist(m.userData.source))
 let phase=NaN,closed=NaN
 return rider=>{
    const h=rider?.ferry?.height??lift.lower
    const dz=h-lift.lower,lock=rider?.ferry?.gate??0
    if(phase===dz&&closed===lock)return
    for(const m of parts){
       const key=m.userData.source
       if(key.startsWith('hoistDoor')){
          const right=key.endsWith('R')
          const delta=key[9]==='0'?-(dz>.0001?1:lock):(dz<liftRise-.0001?0:1.-lock)
          m.position.copy(side).multiplyScalar((right?1:-1)*.258*delta)
       }else if(key==='hoistDrums'){
          m.quaternion.setFromAxisAngle(side,-dz/lift.sheave)
          m.position.copy(axle).applyQuaternion(m.quaternion).negate().add(axle)
       }else if(key==='hoistLine'||key==='hoistTail'){
          const line=key==='hoistLine',bottom=line?lift.lower+.285:lift.upper+.313
          const q=(line?dz:-dz)/(lift.axle-bottom)
          m.scale.y=1-q;m.position.y=lift.axle*q
       }else if(key==='hoistPort'||key==='hoistStar'){
          m.position.copy(side).multiplyScalar((key==='hoistPort'?-1:1)*.249*(1.-lock))
          m.position.y=dz
       }else if(key==='hoistBalance')m.position.y=-dz
       else m.position.y=dz
       m.updateMatrix()
       m.updateMatrixWorld(true)
    }
    phase=dz;closed=lock
 }
}
