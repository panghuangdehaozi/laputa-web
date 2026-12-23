import {TorusGeometry} from 'three'
import {v,polar,TAU,rng,sin,cos} from '../v2/造型.js'

// A surviving bronze weather vane where the garden paths divide.
// Seen from the water the arm and sighting ring stand clear of the robe.
// Keep the old square foundation and the walking clearance around it.
export function sunPointer(W,x,z){
 const {oval,lathe,tint,beam,put,box,skin,sweep}=W
 const R=rng(11993),a=-.79,c=cos(a),s=sin(a)
 const point=(u,y,t=0)=>v(x+c*u+s*t,33.458+y,z+c*t-s*u)
 const plinth=(u,y,t=0)=>v(x+u,32+y,z+t)
 const centre=plinth(0,0)
 tint('facing')
 box(plinth(0,.433),1.466,.243,1.467)
 box(plinth(0,.57),1.377,.065,1.369)
 tint('alabaster')
 for(let j=0;j<3;j++){
    for(let i=0;i<4;i++){
       const b=TAU*i/4,back=j===1?.548:.536
       const p=polar(back,b,32.707+.225*j,x,z)
       const die=R()>.74
       p.x+=.112*cos(b);p.z-=.112*sin(b)
       box(p,1.072+(die?-.026:.005),.223,.221,b+R(-.005,.005))
    }
 }
 tint('facing')
 box(plinth(0,1.294),1.38,.063,1.376)
 box(plinth(0,1.344),1.436,.055,1.444)
 tint('seaBronze')
 lathe(centre,[[0,1.364],[.431,1.364],[.438,1.396],[.407,1.417],[.402,1.46],[0,1.46]],36)
 // A wave in the hem twists into finer channels up the casting.
 const cloth=[
    [.035,-.061,-.044,.303,.196,.278], [.102,-.072,-.06,.346,.214,.231],
    [.223,-.092,-.069,.318,.206,.169],[.389,-.061,-.018,.236,.184,.126],
    [.571,-.034,.006,.18,.136,.125],[.705,-.02,.008,.184,.117,.091],
    [.833,.006,.004,.133,.101,.067],[.946,-.003,.021,.154,.117,.073],
    [1.034,.008,.036,.168,.116,.064],[1.106,.003,.012,.19,.094,.053],
    [1.167,.016,.007,.112,.065,.051],[1.18,.027,.014,.054,.047,.042]]
 function fold(profile,b,offset=0){
    const [y,u,t,X,Z,amp]=profile
    const phi=b+y*.315+.196*cos(y*4.517+b)
    const crease=1.+amp*(.812*cos(10*b)+.187*sin(7*b+6*y))
    const lift=Math.max(0,.436-y)*(.136+.135*cos(b-1.043))
    return point(u+sin(phi)*(X*crease+offset),y+lift,t+cos(phi)*(Z*crease+offset))
 }
 put(skin(cloth.map(q=>Array.from({length:80},(_,j)=>fold(q,j*TAU/80)))))
 for(let j=0;j<7;j++){
    const b=TAU*(j-3)/10,detail=cloth.slice(1,7)
    sweep(detail.map(k=>fold(k,b,.003)),[.007,.018,.016,.012,.009,.004],6,18)
 }
 for(const u of [-.134,.143]){
    oval(point(u,.033,.074),.076,.036,.118,a,1)
    beam(point(u,.028,.036),point(u*.71,.238),.057,.064,12)
 }
 // The cloak is blown out across the asymmetric, lowered sleeve.
 const hem=[]
 for(let i=0;i<=17;i++){
    const t=i/17,row=[]
    for(let j=0;j<=19;j++){
       const f=j/19,wrinkle=.034*sin(18*f+4.16*t)+.023*cos(21*f-1.15*t)
       row.push(point(-.072-.116*t-(.139+.268*t)*f,
          1.119-.814*t+f*(-.14+.247*t)+wrinkle*t,-.036-.243*t*f+.13*sin(f*3.08)+wrinkle))
    }
    hem.push(row)
 }
 put(skin(hem,false,false))
 const curve=(list,n=12)=>sweep(list.map(([x,y,z])=>point(x,y,z)),list.map(q=>q[3]),n,16,.056)
 curve([[-.117,1.101,.013,.114],[-.223,1.032,.014,.087],[-.277,.867,.039,.068],[-.317,.764,.107,.055]])
 curve([[-.305,.792,.091,.057],[-.323,.734,.129,.032],[-.33,.696,.14,.039],[-.355,.636,.157,.013]],8)
 curve([[.117,1.087,.026,.112],[.231,1.129,.071,.08],[.307,1.231,.128,.054],[.366,1.293,.156,.056],
    [.459,1.384,.177,.043],[.512,1.451,.187,.03]])
 oval(point(.524,1.465,.186),.042,.061,.032,a,2)
 curve([[.023,1.12,.008,.078],[.039,1.202,.021,.063],[.061,1.236,.028,.057]])
 // A worn hood with a narrow brow, face partly lost to the weather.
 oval(point(.046,1.291,.009),.117,.141,.121,a,3)
 oval(point(.088,1.282,.069),.081,.103,.07,a,2)
 curve([[.102,1.313,.126,.016],[.132,1.272,.143,.014],[.116,1.257,.13,.009]],6)
 for(let i=-3;i<=3;i++){
    const u=i*.026,t=.113-.391*Math.abs(u)
    curve([[u+.044,1.389,.034,.031],[u+.073,1.359,t,.028],[u+.084,1.318,t+.012,.017]],7)
 }
 curve([[-.006,1.376,-.007,.061],[-.074,1.318,-.053,.086],[-.093,1.171,-.078,.07],
    [-.198,1.061,-.1,.052],[-.269,1.002,-.083,.013]],8)
 tint('bronze')
 beam(point(.306,1.136,.174),point(.807,1.872,.21),.014,.009,9)
 const ring=point(.819,1.879,.209)
 put(new TorusGeometry(.109,.011,6,30),ring,a)
 beam(point(.719,1.87,.21),point(.922,1.878,.21),.006,.006,6)
 oval(ring,.027,.028,.018,a,2)
 tint('seaBronze')
 for(let j=0;j<5;j++){
    const h=j/5
    const b=.134+.577*h
    curve([[-.103,1.128-.195*h,.092,.007],[.027,1.059-.2*h,.14,.013],[.129,.98-.158*h,.075,.007]],6)
    const start=point(-.111-.216*b,.693-.082*h,.064-.094*h)
    oval(start,.017,.026,.018,b,1)
 }
 // Ivy hangs off the light-facing corners and settles into the joints.
 for(const side of [-1,1]){
    for(let j=0;j<6;j++){
       const n=R(7,27)|0,u=side*R(.396,.595)
       const path=[]
       for(let i=0;i<n;i++){
          const t=i/n,l=R(.042,.122)*(1.-t*.67)
          const p=plinth(u+.048*sin(7*t+j),1.407-.043*i,(i<3?.706:i>n-3?.687:.655)+.021*cos(i))
          path.push(p)
          tint('bush');oval(p,l,l*1.06,l*.732,j,1)
       }
       tint('twigs');sweep(path,path.map((_,i)=>.014-.011*i/n),5,n,.013)
    }
 }
 tint('chalk')
}
