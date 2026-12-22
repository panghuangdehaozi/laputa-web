import {v,polar,PI,TAU,min,cos,sin,rng,facade} from './造型.js'

// A few piers predate the round towers. The east stair ended at an
// octagonal lookout. Only the landward bays survive on its north face.
export function laterWorks(W,p,R,H,n,j){
 const east=n===18&&j===4,north=n===17&&j===-7
 const buttress=n===18&&j===-8,outfall=n===20&&j===5
 if(!east&&!north&&!buttress&&!outfall)return false
 const {tint,lathe,box,put,arc,beam,oval,skin}=W
 const az=Math.atan2(p.x,p.z),dice=rng(759514+173*n-j)
 const base=p.clone().add(v(0,H,0))
 const at=(a,y,k=1)=>polar(R*k,az+a,base.y+y,p.x,p.z)
 const pt=(x,y,d)=>at(0,y,d).add(polar(x*R,az+PI*.5,0))
 const block=(x,y,d,w,h,b)=>box(pt(x,y,d),w*R,h,b*R,az)
 const course=(r,a,b,s,y,h,steps=8)=>arc(R*r,R*s,az+a,az+b,base.y+y,base.y+y+h,steps,base)
 const profile=(rows,n=24)=>lathe(base,rows.map(([k,y])=>[k*R,y]),n)
 if(east||north){
    // An open drum, each window cut right through the curved wall.
    const N=east?8:7,step=TAU/N,h=east?2.31:1.98
    tint('stone')
    profile([[.924,-.097],[1.087,.097],[1.097,.241],[1.026,.284],[.971,.406],[.794,.43],[.791,.352],[0,.352]])
    const bay=facade(W,R*.789,step,0,h,.302,[[0,.157,.499*R,h-.439,1,.039]])
    for(let k=0;k<N;k++){
       const a=k*step
       const gone=north&&(k===0||k===1||k===6)
       const q=a-step*.5
       if(!gone){
          tint(k%3?'stone':'slab')
          put(bay,at(0,.351,0),az+a)
          tint('pier')
          course(.78,q+.005,q+step-.005,.439,h+.349,.138)
          course(.827,q+.006,q+step-.006,.427,h+.479,.081)
          const rise=h-.439,arch=min(.31936*R,rise*.36)
          const curve=u=>at(a+.314*cos(u),.513+rise-arch+arch*sin(u),.903)
          for(let m=0;m<11;m++){
             const w=m===5?.094:.065
             beam(curve(PI*(m+.015)/11),curve(PI*(m+.982)/11),w,w,6)
          }
       }else{
          // Return the broken half arch into a stepped stack of voussoirs.
          const cells=6
          for(let cell=0;cell<cells;cell++){
             const u=q+step*cell/cells
             const q1=cell/cells
             const rows=1+Math.floor((k===1?q1:k===6?1-q1:.101)*6+dice(0,.839))
             for(let b=0;b<rows;b++){
                tint(b%2?'slab':'stone')
                course(.786,u+.006,u+step/cells-.006,.224+dice(-.014,.067),.368+.244*b,.237,2)
             }
          }
       }
       if(east||k>=2&&k<=6){
          tint('pier')
          const y=h+.101
          lathe(at(q,.381,.868),[[.16,0],[.161,.18],[.131,.254],[.093,.277],[.096,y-.392],[.137,y-.367],[.152,y-.239],[.142,y-.131]],11)
          if(east&&k%2===0){
             tint('patina')
             box(at(q,.764,.89),.231,.148,.243,q+az)
          }
       }
    }
    if(east){
       // Raised ribs on a shell of old copper. The eave is open below.
       const h0=h+.572
       tint('sash')
       profile([[.01,h0-.072],[.956,h0-.085],[1.174,h0-.062],[1.196,h0+.067],[.852,h0+.161]],16)
       const cap=t=>[1.186*(1-t)*(.993-.197*sin(t*PI)),h0+.047+t*(.678+.597*t)]
       tint('patina')
       profile(Array.from({length:12},(_,i)=>cap(i/11)),16)
       for(let k=0;k<16;k++){
          const a=k*TAU/16-az
          const tip=t=>{const [d,y]=cap(t);return at(a,y+.014,d)}
          tint(k%4?'ropeIron':'bronze')
          for(let b=0;b<8;b++)beam(tip(b/8),tip((b+1)/8),.023,.018,6)
          if(k%2)continue
          tint('sash')
          beam(at(a,h0-.388,.791),at(a,h0-.071,1.134),.054,.068,6)
       }
       tint('bronze')
       profile([[.152,h0+1.147],[.136,h0+1.282],[.087,h0+1.306],[.062,h0+1.429],[0,h0+1.617]],12)
       tint('slab')
       profile([[.921,-3.11],[1.041,-3.029],[1.033,-2.778],[.924,-2.605]])
       for(let i=-3;i<=3;i++){
          const q=i*.301
          tint('slab')
          box(at(q,-1.462,.946),.257,2.381,.183,q+az)
          tint('recess')
          box(at(q,-1.48,1.011),.083,1.914,.051,q+az)
          tint('stone')
          box(at(q,-2.531,1.036),.31,.173,.184,q+az)
       }
    }else{
       for(let i=0;i<15;i++){
          const a=dice(-1.156,1.134),r=dice(.071,.269)
          tint(i%3?'bush':'slab')
          oval(at(a,.476,dice(.053,.667)),1.17*r,r,1.31*r,az+a,1)
       }
    }
 }else{
    // Successive jackets of cut ashlar support the outer slope. The
    // kerbs turn back into the round courses on either side.
    const high=buttress?.21:-1.146,low=-H+.347
    const shelf=(z,w,d,b=.112)=>[
       pt(-w,z,.365),pt(-w,z,d-.311),pt(-w+b,z,d-.104),pt(-w+.305,z,d),
       pt(w-.305,z,d),pt(w-b,z,d-.104),pt(w,z,d-.311),pt(w,z,.365)]
    const bands=buttress?[
       [low,1.02,1.612],[low+.469,1.02,1.612],[low+.774,.948,1.541],
       [-7.438,.902,1.389],[-7.13,.811,1.226],[-3.373,.757,1.205],
       [-3.181,.796,1.26],[-.364,.817,1.286],[high-.119,.882,1.421],[high,.889,1.423]
    ]:[
       // The east outlets sit against the cylinder. Keep the toe and
       // the brackets within the swept envelope of the outer cornice.
       [low,.934,1.123],[low+.543,.934,1.123],[low+.774,.896,1.078],
       [-8.438,.771,1.05],[-8.19,.703,.974],[-7.782,.702,.974],
       [-7.526,.896,1.026],[-4.094,.882,1.009],[-3.963,.774,.928],
       [high,.64,.893]]
    tint('slab')
    put(skin(bands.map(row=>shelf(...row)),true))
    const cap=(z,w,d)=>{
       tint('pier')
       block(0,z+.022,.934,w*2.04,.178,2*(d-.91))
       tint('stone')
       block(0,z+.144,.941,w*1.983,.084,2*(d-.947))
    }
    cap(...bands[1])
    cap(...bands[3])
    cap(...bands[6])
    for(let hand of [-1,1]){
       let path=bands.map(([y,w,d])=>pt(hand*(w-.3),y,d-.011))
       tint('stone')
       for(let k=1;k<path.length;k++)beam(path[k-1],path[k],.092,.091,7)
    }
    if(buttress){
       cap(...bands.at(-1))
       for(let i=-2;i<=2;i++){
          const u=i*.236
          tint('dockStone')
          block(u,-1.748,1.301,.158,1.986,.092)
          tint('recess')
          block(u,-1.697,1.356,.084,1.56,.022)
          tint('stone')
          block(u,-2.681,1.335,.19,.198,.136)
       }
       tint('pier')
       profile([[.961,-.113],[1.048,.216],[.944,.327],[0,.327]])
       for(let k=0;k<4;k++){
          tint(k===1?'patina':'stone')
          block(-.12,.526+.192*k,.391,1.481-.301*k,.196,1.344-.226*k)
       }
       tint('oldGold')
       oval(pt(-.137,1.348,.534),.263,.248,.274,az,2)
    }else{
       tint('stone')
       profile([[.946,-.089],[1.131,.045],[1.117,.258],[.913,.307],[.864,.481],[0,.481]])
       const jaw=(x,k)=>{
          const d=1.052
          tint('pier')
          block(x,-5.458,.965,.513,1.984,.169)
          tint('dockSlate')
          block(x,-5.54,1.035,.414,1.411,.086)
          tint('ropeIron')
          block(x,-5.54,1.081,.29,1.261,.019)
          tint('bronze')
          const n=k?5:3
          for(let i=0;i<n;i++)block(x,-5.949+i*.205,1.097,.285,.051,.047)
          tint('slab')
          block(x,-6.512,d,.554,.207,.236)
          for(let s of [-1,1])block(x+.204*s,-6.323,d+.003,.112,.211,.223)
          tint('pier')
          beam(pt(x,-6.593,d+.008),pt(x,-7.054,d-.149),.108,.092,8)
       }
       jaw(-.342,true);jaw(.342,false)
       for(let k=0;k<11;k++){
          const angle=.44*k
          tint('stone')
          box(at(angle,.62,.691),.473,k%4?.407:.198,.42,az+angle)
          const size=dice(.097,.301)
          tint('bush')
          oval(at(angle,.518,.393),1.52*size,size,1.416*size,az+angle,1)
       }
    }
 }
 tint()
 return true
}
