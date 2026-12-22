import {copperHood} from './盔亭.js'
import {dormers} from './墙头.js'
import * as T from 'three'
import {v,polar,rng,PI,TAU,sin,cos,lerp,facade} from './造型.js'

const record={
  20:['slope','torn','beacon','plain','band','slope','bald','plain','watch','chain','chain','slope','torn','beacon','slope','band','bald','plain','slope','watch'],
  18:['chain','slope','plain','watch','bald','slope','band','beacon','torn','plain','slope','bald','watch','plain','slope','chain','torn','band'],
  17:['slope','chain','torn','slope','beacon','band','slope','bald','plain','slope','band','torn','chain','watch','plain','torn','band']
}
export function capStyle(n,j){return record[n][(j+n)%n]}

// Two early turrets keep their open-sided lookouts. The copper roof on
// the east is intact. One of the smaller upper windows has lost its vault.
function lookout(W,base,R,az,tall){
 const {tint,box,lathe,beam,arc,put}=W
 const n=tall?7:9,step=TAU/n,H=tall?1.671:1.196,rad=tall?.668:.764
 const r=rad*R
 const at=(a,y,x=r)=>polar(x,a,y+base.y,base.x,base.z)
 const rows=(color,points,b=28)=>{
    tint(color)
    lathe(base,points.map(([x,y])=>[x*R,y]),b)
 }
 rows('stone',[[.7,-.113],[1.01,.079],[.948,.253],[.864,.284],[.798,.447],[0,.449]])
 rows('slab',[[.731,.279],[.884,.351],[.879,.427],[.718,.482]])
 const window=facade(W,r,step,0,H,.259,[[0,.096,r*step*.673,H-.261,1,.04]])
 const lit=base.clone()
 lit.y+=.418
 for(let j=0;j<n;j++){
    const a=az+(j+.14)*step,k=a-step*.5
    if(!tall&&(j===1||j===2)){
       tint('brine')
       arc(r,.296,k+.011,k+step*.91,base.y+.376,base.y+(j===1?.691:.554),6,base)
       for(let q=0;q<(j===1?3:1);q++){
          tint(q===1?'slab':'stone')
          box(at(a-.242,.713+q*.141),.227,.151,.253,a-.21)
       }
       continue
    }
    tint(j%4===3?'slab':'wall')
    put(window,lit,a)
    tint('pier')
    lathe(at(k,.423,r+.103),[[.13,0],[.136,.173],[.088,.237],[.082,H-.251],
       [.111,H-.196],[.14,H-.16],[.113,H-.066],[.11,H+.022]],10)
    tint('stone')
    arc(r,.462,k+.004,k+step-.004,base.y+H+.379,base.y+H+.547,6,base)
    arc(r,.514,k+.008,k+step-.012,base.y+H+.544,base.y+H+.632,6,base)
    if(j%3){
       tint('patina')
       beam(at(k,H+.334,r+.179),at(k,H+.521,r+.311),.041,.052,7)
    }
 }
 if(tall){
    const low=H+.611
    const roof=u=>[.894*(1-u)*(1-.158*sin(PI*u)),low+.081+.983*u+.286*u*u]
    rows('sash',[[.61,low-.066],[.884,low-.037],[.908,low+.064],[.856,low+.106]],14)
    const hood=Array.from({length:10},(_,i)=>roof(i/9))
    rows('patina',hood,14)
    for(let k=0;k<14;k++){
       const a=TAU*k/14
       tint(k%2?'ropeIron':'bronze')
       for(let j=0;j<9;j++){
          const p=u=>at(a,hood[u][1]+.013,hood[u][0]*R)
          beam(p(j),p(j+1),.023,.019,7)
       }
    }
    rows('oldPaving',[[.123,low+1.223],[.149,low+1.292],[.136,low+1.353],[.046,low+1.417],[0,low+1.528]])
 }else{
    for(let i=0;i<9;i++){
       const a=az+.81+i*.184
       tint(i%4?'bush':'brine')
       W.oval(at(a,.556,.61+.176*sin(i)),.24,.084,.179,a,1)
    }
 }
 tint()
}

export function crenel(W,p,R,h,style,n,j){
 const {lathe,beam,box,tint,oval,put}=W
 const rnd=rng(Math.floor(281*p.x-133*p.z))
 const base=p.clone();base.y+=h
 const az=Math.atan2(p.x,p.z)
 const at=(t,y,r=1)=>polar(R*r,t+az,base.y+y,base.x,base.z)
 const decorate=rows=>copperHood(W,base,R,az,style,rows,n,j)
 const profile=points=>lathe(base,points.map(([r,y])=>[r*R,y]),26)
 tint('pier')
 if(n===20&&j===4||n===18&&j===2)return lookout(W,base,R,az,n===20)
 if(style==='bald'||style==='torn'){
    profile([[.96,-.134],[.999,-.042],[.942,.037],[.93,.239],[.83,.313],[0,.304]])
    if(style==='torn'){
       for(let i=0;i<7;i++){
         const a=i*.539+1.19
         let H=rnd(.157,.627)
         const Q=new T.Quaternion().setFromEuler(new T.Euler(rnd(-.117,.124),az+a,rnd(-.114,.124),'YXZ'))
         box(at(a,.273+H*.45,.678),.42*R,H,.36*R,Q)
       }
       for(let i=0;i<10;i++){
         const w=R*rnd(.113,.309)
         oval(at(rnd(0,TAU),.334,rnd(.056,.71)),w,.52*w,w*.944,rnd(0,PI),0)
       }
       tint('bush')
       for(let i=0;i<14;i++){
          const a=rnd(-2.1,.714),size=rnd(.11,.439)
          oval(at(a,.344,rnd(.38,.848)),size*1.26,size,size*1.31,az+a,1)
       }
    }else{
       profile([[.617,.265],[.645,.356],[.534,.445],[0,.445]])
       if(p.x<0){
          tint('bush')
          for(let j=0;j<4;j++)oval(at(j*.439,.327,.562),.43,.159,.287,az,1)
       }
    }
 }else if(style==='beacon'){
    profile([[.96,-.11],[1.077,.023],[1.09,.15],[.927,.286],[.86,.412],[0,.407]])
    const top=base.clone();top.y+=.37
    const N=9,step=TAU/N
    const bay=facade(W,.713*R,step,0,1.48,.251,[[0,.102,.329*R,1.132,1,.039]])
    tint('stone')
    for(let i=0;i<N;i++)put(bay,top,i*step+az)
    tint('pier')
    profile([[.787,1.776],[.919,1.836],[.87,2.003],[.708,2.053],[.658,2.266],[.315,2.519],[.093,2.614],[0,2.718]])
    tint('bronze')
    profile([[.84,1.788],[.846,1.844],[.749,1.88]])
    profile([[.154,2.584],[.103,2.702],[.063,2.729],[0,2.859]])
 }else{
    let tall=style==='slope'||style==='watch'
    if(style==='watch'){
      profile([[.86,.049],[1.018,.172],[1.099,.36],[1.099,.579],[.834,.768],[.706,.938],[0,.943]])
      tint('stone')
      for(let i=0;i<13;i++){
         if(rnd()<.134)continue
         const a=i*TAU/13
         box(at(a,.279,.995),.169,.321,.163,a+az)
      }
      tint('pier')
      profile([[.641,.914],[.572,1.155],[.349,1.392],[0,1.523]])
       decorate([[.641,.914],[.572,1.155],[.349,1.392],[.114,1.488],[0,1.523]])
    }else if(style==='band'){
      profile([[.89,.016],[.847,.218],[.883,.275],[.883,.456],[.791,.566],[.673,.578],[.611,.751],[.37,.973],[0,1.069]])
      tint('bronze')
      profile([[.878,.302],[.901,.353],[.876,.411]])
       decorate([[.673,.578],[.611,.751],[.493,.859],[.37,.973],[.156,1.035],[0,1.069]])
    }else if(style==='chain'){
      profile([[.89,-.041],[.905,.242],[.92,.266],[.769,.394],[.716,.415],[.684,.703],[.462,1.039],[.181,1.228],[0,1.23]])
      tint('stone')
      decorate([[.716,.415],[.706,.555],[.684,.703],[.571,.877],[.462,1.039],[.181,1.228],[0,1.23]])
       tint('stone')
       for(let j=0;j<7;j++){
         const a=TAU*j/7
         beam(at(a,.366,.761),at(a,.724,.683),.042,.043,6)
         beam(at(a,.724,.683),at(a,1.071,.422),.048,.031,6)
      }
    }else{
       const q=rnd(.866,1.096)
       const pts=[[.853,.09],[.844,.329],[.764,.406],[.721,.416]]
       for(let j=0;j<=7;j++){
          const u=PI*.5*j/7
          const f=sin(u)
          pts.push([.726*cos(u)*(tall?1-.454*f:1.),.418+f*R*q*(tall?.768:.391)])
       }
       profile(pts)
       decorate(pts.slice(4))
       if(tall){
         tint('stone')
         const H=R*q*.768
         for(let i=0;i<8;i++){
           const a=TAU*i/8
           let last=at(a,.421,.736)
           for(let n=1;n<=4;n++){
             const b=n*PI/8,f=sin(b)
             const p=at(a,.423+H*f,.736*cos(b)*(1-.438*f))
             beam(last,p,.047-n*.006,.043-n*.006,6)
             last=p
           }
         }
         dormers(W,at,style,R,az,H,0)
         tint('bronze')
         profile([[.151,H+.373],[.121,H+.458],[.042,H+.548],[0,H+.592]])
       }
    }
 }
 tint()
}

// The drums were reinforced at different times. The heavy harbour pier has
// stone strakes that return to the springing of the vault. The oldest
// round cap rests on small corbels. Only the seaward face is exposed.
export function reinforce(W,p,R,h,style,n,j){
 if(!n)return
 const scheme={
   20:{'-9':1,'-8':2,'-6':4,'-5':3,'-4':3,'-2':2,1:2,2:1,3:4,6:3,8:4,9:1},
   18:{'-8':1,'-6':2,'-4':3,'-1':2,1:4,3:3,5:2,6:4,7:3,8:1},
   17:{'-7':2,'-4':3,'-2':2,1:2,3:4,6:3,8:4}
 }[n][j]
 if(!scheme)return
 const {tint,box,beam,lathe,put,skin}=W
 const yaw=Math.atan2(p.x,p.z)
 const rnd=rng(n*9329+137*j)
 const at=(a,u,d)=>polar(R*d,yaw+a,p.y+u,p.x,p.z)
 const set=(a,h,d,w,b,l)=>box(at(a,h,d),R*w,b,R*l,a+yaw)
 const lip=(id,u,points)=>{
    tint(id)
    lathe(p.clone().add(v(0,u,0)),points.map(([d,z])=>[R*d,z]),28)
 }
 function spur(a,low,high,d,w,sign){
    const rows=[[.837,low],[d+.106,low],[d+.107,low+.272],[d,low+.517],[d-.082,lerp(low,high,.693)],[d-.166,high-.311],[1.002,high]].map(([r,h],i)=>{
       const width=w*(i<3?1.234:i===3?.991:.781)
       const u=.163*width,cut=.021*R
       return [[-w,.851],[w,.851],[width,r-u],[width-u,r],[-width+u,r],[-width,r-u]].map(([q,x])=>at(a,h,x).add(polar(R*q,a+yaw+PI/2,0)))
    })
    tint(sign?'slab':'stone')
    put(skin(rows,true))
    for(const [D,y,f] of [[d+.028,low+.33,1.318],[d-.089,low+(high-low)*.669,.853]]){
       tint('pier')
       set(a,y,D-.055,w*2.184*f,.147,.183)
       set(a,y+.094,D-.046,w*2.011*f,.05,.177)
    }
 }
 if(scheme===1){
    for(let s of [-1,1])spur(.648*s,.431,h-.71,1.327,.173,n===18)
    lip('pier',h-2.511,[[.869,-.21],[1.019,-.061],[1.047,.082],[1.006,.114],[.881,.116]])
    lip('stone',h-2.092,[[.908,-.087],[.998,-.042],[1.,.027],[.917,.066]])
    for(let k=-2;k<=2;k++){
       const a=k*.198
       tint('slab');set(a,h-1.087,.939,.127,.925,.073)
       tint('pier');set(a,h-1.467,.978,.119,.114,.111)
       tint('patina');set(a,h-1.045,.981,.036,.679,.012)
    }
    const H=h*.573
    for(let s of [-1,1]){
       for(let k=0;k<4;k++)set(s*.201,H+(k-1.5)*.211,1.,.044,.177,.029)
    }
    tint('stone')
    set(0,H,.978,.291,.516,.131)
    tint('patina')
    beam(at(0,H,1.017),at(0,H,1.064),.229,.216,18)
    tint('bronze')
    put(new T.TorusGeometry(.177,.026,6,19),at(0,H,1.078),yaw)
    set(.001,H,1.082,.113,.161,.054)
 }else if(scheme===2){
    const high=h-.291
    for(let j=-5;j<=5;j++){
       if(rnd()<.197)continue
       const a=j*.241,l=rnd(.665,1.138)
       tint('stone')
       set(a,high-.136,1.029,.193,.33,.312)
       set(a,high-.338,1.011,.166,.173,.228)
       if(rnd()<.33)continue
       set(a,high-.367-l*.163,.977,.118,l*.404,.171)
       tint('slab')
       beam(at(a,high-l,.898),at(a,high-.378,1.041),.078,.122,7)
    }
    if(n!==17){
       lip('pier',h-.056,[[.973,-.113],[1.091,-.016],[1.117,.145],[1.082,.186],[.923,.211]])
       lip('slab',h+.152,[[1.038,0],[1.099,.021],[1.106,.108],[.94,.141]])
    }
 }else if(scheme===3){
    const u=rnd(.192,.316)*h
    lip('stone',u,[[.927,-.24],[.991,-.139],[1.012,.009],[1.003,.205],[.92,.31]])
    lip('patina',u,[[1.,-.102],[1.036,-.073],[1.034,.113],[1.,.139]])
    for(let j=-5;j<=5;j++){
       const a=j*.215
       tint('bronze')
       beam(at(a,u+.03,1.017),at(a,u+.03,1.062),.051,.041,8)
    }
    // Return the western foot towards its adjoining arch, inside the rim.
    const west=n===20&&j===-5
    const k=n===17?0:n===18?-.346:west?.923:.41
    spur(k,.117,u-.067,west?1.217:1.274,west?.264:.318,1)
    for(let s of [-1,1]){
       tint('pier')
       const q=k+s*.104
       set(q,u+.981,.94,.054,1.36,.093)
       set(q,u+1.806,.949,.086,.244,.127)
    }
 }else{
    // A few folded copper rain leaders survive beside the joint; no
    // repeated blind window on these much narrower pilasters.
    const a=n===20?(j>0?.86:-.87):-.51
    const y=h*.236
    tint('slab')
    set(a,h-.925,.968,.411,.71,.271)
    set(a,h-.597,1.049,.562,.153,.34)
    const q=(u,d)=>at(a,u,d)
    tint('patina')
    beam(q(h-.882,1.166),q(h-1.627,1.073),.213,.108,14)
    beam(q(h-1.542,1.079),q(y+.383,1.079),.083,.093,12)
    beam(q(y+.384,1.083),q(y+.172,1.186),.092,.109,12)
    beam(q(y+.175,1.186),q(y+.059,1.37),.109,.147,12)
    tint('bronze')
    for(let k=0;k<5;k++){
       const u=lerp(y+.384,h-1.56,k/4)
       set(a,u,1.001,.174,.091,.194)
       beam(q(u-.067,1.079),q(u+.066,1.079),.122,.124,11)
    }
    beam(q(y+.084,1.309),q(y+.058,1.376),.177,.163,12)
    tint('moor')
    beam(q(y+.036,1.34),q(y+.045,1.382),.121,.119,12)
 }
 tint()
}

// Low ledges on the older sections, buttresses on the exposed side and a few
// stepped stone borders around arch windows. The bays between stay unadorned.
export function patchBay(W,r,a,span,y,h,t,style,j,n){
 const {box,arc,tint,beam}=W
 const R=rng((j+88)*163+n*512),wall=r+t*.5
 const place=(u,q,d=.12)=>polar(wall+d,a+u/r,y+q)
 const tile=(u,q,d,w,H,D)=>box(place(u,q,d),w,H,D,a+u/r)
 const L=r*span
 tint('pier')
 const marks=n===20?[-8,-5,-2,0,5,7]:n===18?[-8,-4,1,3,6]:[-7,-2,4,7]
 if(marks.includes(j)){
    if(['double','single'].includes(style)){
       const count=style==='double'?2:1
       const half=L*.41
       for(let i=0;i<count;i++){
          const x=count===2?(i-.5)*half:0,w=half*(count===2?.945:1.82)
          const H=h-1.64,Y=.67+H*.64
          const line=(q,f)=>{
             const b=(q<=.5?q:1-q)*2
             return place(x+(q<=.5?1:-1)*(w*.5+f)*(1-b*b),Y+(.36*H+f)*(1.45*b-.45*b*b),.113)
          }
          for(let k=0;k<22;k++){
             if(R()<.071)continue
             beam(line((k+.012)/22,.019),line((k+.99)/22,.019),.081,.093,7)
          }
          tile(x,h-.82,.142,.308,.376,.19)
          for(let side of [-1,1]){
             let u=x+side*w*.49
             tile(u,Y-.15,.038,.367,.279,.24)
             tile(u,Y+.017,.014,.419,.092,.312)
          }
       }
    }
    if(n===20&&style!=='gate'||n===18&&j===1){
       arc(wall-.025,.686,a-span*.366,a+span*.366,y+.613,y+.832,16)
       for(let j=-4;j<5;j++){
         const u=j*(L-.476)*.079
         if(R()<.173)continue
         tile(u,.391,.129,.267,.553,.376)
       }
    }
 }
 tint()
}
