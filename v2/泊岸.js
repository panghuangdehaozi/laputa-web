import * as T from 'three'
import {v,polar,D,PI,TAU,rng,sin,cos,lerp} from './造型.js'
// Capstans have flanges, a steel barrel, a recessed ratchet and coiled hawsers.
// They sit outside the three gangways on fixed ledges.
export function winch(W,p,turn,coils){
 const {tint,cyl,beam,box,lathe,put,sweep}=W
 const is=(w,y,z)=>v(p.x+w,p.y+y,p.z+z)
 const at=(r,a,y)=>polar(r,a,y+p.y,p.x,p.z)
 tint('harbour')
 box(is(0,.014,0),.291,.044,.284,turn)
 tint('ropeIron')
 for(let a=0;a<4;a++){
    const q=at(.153,turn+PI*.25+a*PI*.5,.044)
    cyl(q,.015,.019,.022,6)
 }
 lathe(p,[[.117,.028],[.13,.038],[.123,.049],[.079,.06],[.075,.144],[.083,.164],[.117,.183],[.115,.202],[.106,.206]],24)
 tint('oldGold')
 cyl(is(0,.206,0),.097,.106,.019,24)
 tint('harbour')
 cyl(is(0,.218,0),.077,.081,.011,16)
 tint('ropeIron')
 cyl(is(0,.238,0),.031,.039,.038,8)
 for(let i=0;i<8;i++){
    const a=turn+i*PI/4
    box(at(.061,a,.226),.012,.013,.022,a)
 }
 if(coils){
    tint('hawser')
    let helix=[]
    for(let j=0;j<=52;j++){
       const t=j/52,a=turn+TAU*3.23*t
       helix.push(at(.084+.003*sin(6*a),a,.068+t*.069))
    }
    helix.push(at(.079,turn+1.756,.158),at(.071,turn+2.05,.155))
    sweep(helix,helix.map(()=>.0112),6,79,.153)
 }
 tint()
}

export function quayLights(W){
 const {tint,group,cyl,beam,box,oval,arc,sweep,lathe,put}=W
 const R=rng(9034187)
 group('portico','北港 · 石缘、导向灯和锈铜拱肩','harbour')
 const post=(s,y,z)=>v(s,y,z)
 for(let dir of [-1,1]){
    let z=dir===1?-33.15:-43.65
    // Edge cladding outside the vertical envelope. A broken sequence
    // of sunwheels marks the positions directly under the docking gates.
    for(let j=-15;j<=15;j++){
       const x=j*1.096
       tint('harbour')
       box(v(x,.547,z+dir*.096),1.078,.583,.156)
       tint('ropeIron')
       box(v(x,.389,z+dir*.052),.973,.037,.075)
       box(v(x,.776,z+dir*.053),.973,.039,.074)
       tint('oldGold')
       for(let k of [-1,1])beam(v(x+.419*k,.592,z+dir*.064),v(x+.419*k,.592,z+dir*.009),.049,.027,8)
       if(dir===1&&[0,6,12].includes(Math.abs(j))){
          tint('oldGold')
          for(let q=0;q<8;q++){
             const a=(q+.5)*PI/4
             const t=new T.Quaternion().setFromEuler(new T.Euler(0,0,a))
             box(v(x+.112*cos(a),.592+.112*sin(a),z+dir*.031),.092,.058,.035,t)
          }
          tint('honeyGlass')
          beam(v(x,.592,z+dir*.03),v(x,.592,z+dir*.008),.064,.048,10)
       }
    }
    // A soft arch of wire beneath the fixed handrail between openings.
    for(const [a,b] of (dir<0?[[-17.25,17.25]]:[[-17.25,-7.41],[-5.67,-.802],[.802,5.67],[7.41,17.25]])){
       const n=Math.ceil((b-a)/.5)
       tint('oldGold')
       for(let i=0;i<=n;i++){
          const x=lerp(a,b,i/n)
          cyl(v(x,1.401,z+.086*dir),.017,.024,.019,8)
          if(i===0||i===n){
             tint('ropeIron')
             cyl(v(x,1.449,z+.086*dir),.026,.023,.085,8)
             tint('honeyGlass')
             cyl(v(x,1.463,z+.086*dir),.028,.028,.034,10)
             tint('oldGold')
             cyl(v(x,1.489,z+.086*dir),.019,.033,.018,9)
          }
          if(i>=n)continue
          const A=v(x,1.354,z+.073*dir),C=v(lerp(a,b,(i+1)/n),1.354,z+.073*dir)
          const B=A.clone().lerp(C,.5);B.y-=R(.035,.062)
          tint('ropeIron');sweep([A,B,C],[.005,.005,.005],5,5)
          tint('oldGold')
       }
    }

 }

 for(let k of [-2,-1,0,1,2]){
    const ang=PI+k*TAU/30
    const q=(a,y,r=31.38)=>polar(r,ang+a/30.72,y)
    // Moulding on each spandrel follows the reveal of the actual arch.
    for(let j=0;j<21;j++){
       const t=PI*(j+.5)/21
       const a=2.293*cos(t)
       const ctr=q(a,5.892+2.761*sin(t),31.393)
       const rot=new T.Quaternion().setFromEuler(new T.Euler(0,ang+a/30.72,t-PI/2,'YXZ'))
       tint('slab')
       box(ctr,.303,j===10?.381:.237,.266,rot)
    }
    for(let side of [-1,1]){
       const at=(r,y)=>q(side*2.513,y,r)
       tint('harbour')
       const place=2*(k+2)+(side>0?1:0)
       const set=[[2.652,5.417],[2.463],[2.463,4.862],[2.804,5.638],[2.284,4.282,6.011],[2.284,4.282,6.011],[2.575],[2.575,4.863],[2.701,5.417],[2.701]][place]
       for(let h of set){
           const pole=at(31.929,h-.296)
           const aim=ang+side*2.513/30.72
           const point=(x,y,rho)=>pole.clone().add(polar(x,aim+PI*.5,y)).add(polar(rho,aim,0))
           // The ward glass sits inside a little cast cage. Three different
           // socket castings mark the foot, middle and crown of each arch.
           const lobes=h>5?8:h>3?5:6
           tint('harbour')
           beam(at(31.154,h+.191),at(31.914,h),.074,.048,10)
           beam(at(31.92,h+.017),at(31.931,h-.247),.038,.04)
           const hook=at(31.926,h-.002)
           beam(at(31.368,h+.14),at(31.517,h+.106),.119,.104,10)
           tint('oldGold')
           beam(at(31.462,h+.115),at(31.509,h+.104),.134,.108,12)
           beam(at(31.72,h+.046),at(31.749,h+.039),.075,.075,12)
           oval(hook,.068,.071,.068,0,1)
           lathe(pole,[[0,.199],[.053,.191],[.04,.156],[.049,.129],[.076,.096],[.119,.081],[.141,.061],[.124,.047],[0,.047]],16)
           tint('harbour')
           cyl(point(0,.067,0),.138,.134,.014,18)
           cyl(point(0,-.061,0),.099,.092,.015,18)
           for(let m=0;m<6;m++){
              const a=TAU*m/6
              tint('oldGold')
              oval(point(.135*cos(a),.069,.135*sin(a)),.011,.011,.011,0,0)
           }
           tint('patina')
           lathe(pole,[[.051,.134],[.081,.105],[.124,.083],[.12,.071],[.082,.085],[.051,.134]],16)
           tint('honeyGlass')
           lathe(pole,[[0,-.121],[.059,-.094],[.083,-.062],[.094,.003],[.087,.048],[.064,.073],[0,.073]],16)
           tint('harbour')
           lathe(pole,[[0,-.166],[.032,-.136],[.042,-.098],[.079,-.09],[.094,-.068],[.079,-.051],[0,-.051]],16)
           tint('oldGold')
           cyl(point(0,-.079,0),.092,.085,.019,16)
           oval(point(0,-.159,0),.022,.033,.022,0,1)
           tint('ropeIron')
           for(let j=0;j<lobes;j++){
               const a=(j+.5)*TAU/lobes
               const P=(w,t)=>point(w*sin(a),t,w*cos(a))
               beam(P(.079,-.076),P(.11,.012),.0072,.0087,5)
               beam(P(.11,.012),P(.106,.061),.0087,.0061,5)
               beam(P(.121,.057),P(.052,.149),.0093,.0061,5)
           }
           tint('harbour')
           if(h>2.53||place%2===1){
              // Wrought volute returning the weight of the bracket to its socket.
              const pt=(z,y)=>at(z,h+y)
              const vol=[pt(31.366,-.247),pt(31.543,-.182),pt(31.682,-.019),pt(31.784,.014)]
              tint('ropeIron');sweep(vol,[.036,.032,.023,.021],8,10)
              tint('oldGold');sweep([pt(31.54,-.183),pt(31.632,-.208),pt(31.711,-.177),pt(31.685,-.111),pt(31.654,-.162)],[.022,.019,.017,.013,.022],6,10)
              tint('harbour');beam(pt(31.253,-.255),pt(31.387,-.243),.073,.064,10)
           }else{
              // Svelte scroll under the projecting corbel.
              const f=(r,d)=>at(r,h+d)
              sweep([f(31.283,-.162),f(31.433,-.089),f(31.531,-.036),f(31.636,-.013),f(31.683,.036)],[.044,.039,.032,.026,.033],6,8,.023)
           }
       }
    }
 }
 // No cross beam at the lip. The old gantry and catwalks are high in
 // the roof of the open bay, behind the frame of the lift aperture.
 for(let x of [-16.28,-12.54,-7.05,-2.891,2.891,7.05,12.54,16.28]){
    const zi=-Math.sqrt(31.18**2-x**2)+.196,zo=-Math.sqrt(47.12**2-x**2)
    const n=Math.floor((zi-zo)/2.341)
    for(let side of [-1,1]){
       const edge=x+.294*side
       tint('ropeIron')
       box(v(edge,9.843,(zo+zi)*.5),.093,.125,zi-zo)
       const P=i=>v(edge,9.916+.637*(i%2),lerp(zo,zi,i/n))
       for(let j=0;j<n;j++){
          beam(P(j),P(j+1),.056,.058,6)
          tint('oldGold')
          const p=P(j);beam(p,p.clone().add(v(.111*side,0,0)),.118,.073,8)
          tint('ropeIron')
       }
    }
 }
}

// A flush limestone apron. Three fans of approach flags turn into their
// respective radial gates. Broad stones advance first, then narrow bands
// of cast bronze, all on the safe side of the lift well.
export function quayApron(W,berth){
 const {zOuter,zInner,floor}=berth
 const {tint,box,cyl,beam,put}=W
 const R=rng(613357)
 const skirt=(a,b,z,dir)=>{
    const count=Math.ceil((b-a)/.706),step=(b-a)/count
    for(let i=0;i<count;i++){
       const x=a+step*(i+.5)
       tint(i%7===2?'dockSlate':'dockStone')
       box(v(x,1.246,z+dir*.395),step-.011,.039,.751)
       const edge=z+dir*.733
       tint('moorRail')
       box(v(x,1.264,edge),step-.009,.009,.045)
       for(let side of [-1,1])cyl(v(x+step*.376*side,1.269,edge),.013,.013,.004,8)
       if(i%4===1){
          tint('harbour')
          box(v(x,1.264,z+dir*.551),.297,.009,.132)
          tint('moorRail')
          for(let j=-5;j<=5;j++)box(v(x+j*.024,1.268,z+dir*.551),.012,.008,.123)
       }
    }
    for(let [x,k] of [[a,1],[b,-1]]){
       tint('moorRail')
       box(v(x+.031*k,1.264,z+dir*.416),.037,.009,.64)
    }
 }
 for(let [a,b] of [[-17.17,-7.414],[-5.648,-.876],[.876,5.648],[7.414,17.17]])skirt(a,b,zInner,1)
 // The back edge of the quay is curved. Shorten its two ends before the
 // masonry disappears under the piers.
 skirt(-16.93,16.93,zOuter,-1)
 const endY=1.262
 const flag=(a,b,A,B,lo,hi,base,material)=>{
    const A0=v(a,base,lo),B0=v(b,base,lo),A1=v(A,base,hi),B1=v(B,base,hi)
    const bottom=[A0,B0,B1,A1],top=bottom.map(q=>q.clone().setY(endY))
    const verts=[]
    for(const list of [top.slice().reverse(),bottom,...bottom.map((_,i)=>[bottom[i],top[i],top[(i+1)%4],bottom[(i+1)%4]])])for(const p of list)verts.push(p.x,p.y,p.z)
    tint(material)
    put(W.raw(verts,Array.from({length:6},(_,i)=>[0,1,3,1,2,3].map(j=>4*i+j)).flat()))
 }
 for(const lane of [-1,0,1]){
    const at=(z,d)=>lane*6.53*Math.min(1,-z/32)+d
    for(let i=0;i<(lane===0?6:8);i++){
       const lo=zInner+.045+i*.329,hi=lo+.322
       const w0=.864+.241*(lo-zInner)/3.34,w1=.864+.241*(hi-zInner)/3.34
       const cuts=(i%2===0?[-1,-.57,.046,.545,1]:[-1,-.33,.351,1])
       for(let k=1;k<cuts.length;k++){
          const a=cuts[k-1],b=cuts[k]
          flag(at(lo,w0*a+.004),at(lo,w0*b-.004),at(hi,w1*a+.004),at(hi,w1*b-.004),lo,hi,1.231,
              R()<.147?'dockSlate':'dockStone')
       }
       for(const side of [-1,1]){
          const A=v(at(lo,side*(w0-.041)),1.262,lo),B=v(at(hi,side*(w1-.041)),1.262,hi)
          tint('moorRail')
          beam(A,B,.0048,.0048,6)
          if(i%2===0)cyl(A,.026,.024,.009,8)
       }
    }
    // Different punches distinguish the three approaches. A fine green
    // patina is carried along their borders.
    for(const side of [-1,1]){
       const center=v(at(-32.254,side*.763),1.262,-32.254)
       tint('moorRail')
       cyl(center,.118,.119,.009,20)
       tint('ropeIron')
       cyl(center.clone().add(v(0,.006,0)),.089,.089,.007,20)
       tint('oldGold')
       for(let k=0;k<lane+2;k++){
          const x=center.x+(k-(lane+1)*.5)*.042
          box(v(x,1.273,center.z),.019,.01,.105)
       }
    }
 }
 tint()
}
