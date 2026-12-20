import {galleries} from './高廊.js'
import {laneUnder,aboveLanding} from './阶街.js'
import {waterway} from './水渠.js'
import {fragments} from './廊院.js'
import {v,polar,rng,PI,TAU,D,lerp,sin,cos,facade} from './造型.js'

// Group by use and exposure, rather than mirroring one bay around the island.
// On a 1 km city the vegetation here reads as stands of trees, not single leaves.
export function districts(W){
 const {cyl,put,group,box,lathe,beam,arc,oval,sweep}=W
 group('terraces','观景台、廊院与垂枝')
 const at=(r,a,y,w,h,d)=>box(polar(r,a,y),w,h,d,a)
 const rand=rng(72537),runners=[]
 runners.scrub=[]
 function growth(r,a,y,extent,density,height,tails=0){
   W.tint("bush")
   const where=(dx,dy,dz)=>polar(r+dz,a+dx/r,y+dy)
   for(let j=0;j<density;j++){
     let x=rand(-extent,extent),z=rand(-.64,.39)
     // Keep an opening on the brow of the eastern parapet for the
     // balanced arrow and for a clear view from below the handrail.
     if(y<14&&Math.abs(a/D-124)<.01){
        const s=(a-118.94*D)*r+x
        if(s> -1.15&&s<.02)x-=.56
        if(s>.02&&s<1.28)x+=.237
     }
     const w=rand(.31,.92)*height*(1.05-.46*Math.abs(x)/extent)
     const h=w*rand(.65,1.09)
     if(waterway(where(x,0,z),w*1.16)||laneUnder(r+z,a+x/r,y,w*1.211)||aboveLanding(r+z,a+x/r,y,w*1.744))continue
     // The mass sits well beneath the spray tips. Taller trees emerge on
     // exposed quoins. Clumps merge at the foot but break towards the sky.
     const p=where(x,.132,z),b=a+x/r
     const tall=j%5===1&&w>.52
     runners.scrub.push({p,w,h,a:b,tall})
     const rest=where(x-.11*w,.107+.194*h,z-.023)
     oval(rest,w*.79,.401*h,.704*w,a+.17,1)
     if(j%3===2)oval(where(x+.686*w,.114+.224*h,z-.146),w*.558,.341*h,.448*w,a-.331,0)
   }
   for(let j=0;j<tails;j++){
     let x=rand(-extent*.9,extent*.86),l=rand(1.3,5.63)*height
      if(y<14&&Math.abs(a/D-124)<.01){
         const s=(a-118.937*D)*r+x-.27
         if(Math.abs(s)<.762)x+=(s<0?-1:1)*(.88-Math.abs(s))
      }
     const width=rand(.1,.25)*height,shift=rand(-.84,.84)
     const line=[where(x,.12,-.55),where(x-.27,.04,.22),where(x-.19,-l*.28,.46),
       where(x+shift,-l*.72,.37),where(x+.3*shift,-l,.29)]
     if(waterway(line[0],.511)||aboveLanding(r,a+x/r,y,.849))continue
     runners.push({line,a,width})
     for(let j=1;j<=2;j++){
        const q=line[j]
        const u=rand(.081,.4)
        if(j===1)oval(q,.81*u,.739*u,.8*u,a,0)
     }
   }
   W.tint()
 }
 // Hedges along intact runs. Leave open stone between patches.
 for(let [deg,span,n,h,t] of [[-153,5,10,1.2,2],[-117,4.46,11,.88,5],[-85.6,3.84,12,.73,1],
   [-61,4,8,.96,6],[-23,3,13,1.2,4],[4.3,5,14,.94,2],[32,5,11,1.1,6],[79,4.61,10,1.13,4],
   [89,3,6,.76,2],[124,6.6,15,1.21,6],[155,3.92,11,.95,2],[173.2,3.9,6,.8,2]]){
   growth(49.18,deg*D,12.48,span,n,h,t)
 }
 for(let [deg,span,n,h,t] of [[-153,4.8,14,1.1,4],[-124,3,7,.9,3],[-82,4,10,1.21,5],
    [-60,4.5,10,.91,3],[-34,5,11,1.28,6],[0,4.3,9,.91,4],[13,4.8,8,1.17,4],
    [53,5,11,1.24,6],[96,5,12,1.18,5],[144,3.5,6,1.1,2],[166,4.9,11,.98,6]]){
    growth(41.41,deg*D,23.5,span,n,h,t)
 }
 for(let [deg,s] of [[-179,5],[-112,3],[-82,2.2],[-44,5],[-22,3.7],[10,4.3],[60,4],[77,3.9],[129,4.46],[154,3.9]]){
    growth(33.94,deg*D,31.55,s,12,1.27,5)
 }
 // A sheltered double arcade over the docks, a ruined western court and
 // two low garden pergolas. All have different bay intervals and rooflines.
 function arcade(r,a,b,y,h,n,depth){
   const inc=(b-a)*D/n,step=r*inc,bw=step*.714
   const form=facade(W,r,inc,0,h,.66,[[0,.018,bw,h-.31,1,.085]])
   for(let j=0;j<n;j++){
     const angle=a*D+(j+.5)*inc
     put(form,v(0,y,0),angle)
     at(r-1.22,angle-inc*.5,y+.51*h,.32,h,1.98)
     if(j%2===0)at(r-.36,angle,y+h-.14,.68,.54,.53)
   }
   arc(r-depth*.43,depth,a*D,b*D,y+h,y+h+.216,n*5)
   arc(r+.048,.96,a*D,b*D,y+h-.112,y+h+.121,n*5)
 }
 arcade(46.44,158,191,12.48,3.52,9,3.64)
 arcade(38.47,-57,-31,23.49,2.99,6,3.51)
 arcade(45.32,-114,-96,12.48,2.7,6,2.59)
 galleries(W,runners)
 fragments(W)
 function pavilion(r,deg,y,w,H,mode){
    const a=deg*D,p=polar(r,a,y)
    const northern=deg===155.2||deg===-166
    const high=deg===155.2||deg===-118||deg===-131.25
    const top=H*(high?.55:.377),n=high?9:7
    const inc=TAU/n
    W.tint('pier')
    lathe(p,[[0,-.076],[w+.17,-.076],[w+.17,.296],[w,.416],[w,top-.29],[w+.081,top-.225],[w+.096,top-.074],[w+.04,top+.029],[0,top+.029]],28)
    const radius=w-.123
    const bay=facade(W,radius,inc,top,H,.323,[[0,.211,inc*radius*(mode?.54:.34),H-top-.506,mode?1:0,.063]])
    W.tint(northern?'slab':'stone')
    for(let j=0;j<n;j++){
       const b=j*inc+a
       put(bay,p,b)
       const q=polar(w+.036,b+.5*inc,y+top-.023,p.x,p.z)
       const h=H-top
       if(!mode&&j%2)continue
       lathe(q,[[.145,0],[.149,.13],[.12,.219],[.082,h-.536],[.162,h-.344],[.17,h-.229],[.14,h-.092]],10)
    }
    lathe(p,[[0,H-.25],[w,H-.25],[w+.092,H-.202],[w+.128,H-.099],[w+.16,H+.045],[w+.128,H+.158],[0,H+.158]],30)
    if(mode){
       W.tint(deg===-118?'verdigris':northern?'umber':'roof')
       const rise=deg===-118?w*.477:w*.867
       const ring=[[w+.159,H+.105],[w+.154,H+.231],[w+.04,H+.25]]
       for(let k=1;k<=8;k++){
          const l=k*PI/16
          ring.push([w*cos(l),H+.25+rise*sin(l)*(1-.31*cos(l))])
       }
       lathe(p,ring,26)
       W.tint('bronze')
       lathe(p,[[.201,H+rise+.18],[.184,H+rise+.296],[.082,H+rise+.382],[.061,H+rise+.451],[0,H+rise+.454]],13)
       for(let i=0;i<10;i++){
          const A=a+i*TAU/10,pt=t=>polar(w*cos(t),A,y+H+.25+rise*sin(t)*(1-.31*cos(t)),p.x,p.z)
          for(let j=0;j<6;j++)beam(pt(j*PI/14),pt((j+1)*PI/14),.041,.029,6)
       }
    }else{
       W.tint('pier')
       for(let j=0;j<9;j++){
          if((deg===84.1&&[5,6,7].includes(j))||deg===-131.25&&j<3)continue
          const A=j*TAU/9
          box(polar(w-.104,A,y+H+.327,p.x,p.z),.582,.391,.322,A)
       }
       W.tint('bush')
       if(!northern)for(let j=0;j<8;j++){
          const A=j*.32+2.92
          oval(polar(w*.8,A,y+H+.19,p.x,p.z),.278,.212+.136*sin(17*A),.233,A,1)
       }
    }
    W.tint()
 }
 pavilion(44.52,155.2,12.48,1.87,5.34,true)
 pavilion(44.41,-166,12.48,1.56,4.41,false)
 pavilion(43.96,-118,12.48,1.87,4.46,true)
 pavilion(44.61,84.1,12.48,1.46,3.98,false)
 pavilion(37.14,27,23.49,1.63,3.26,true)
 pavilion(37,-131.25,23.49,1.28,4.17,false)
 // Corbelled ledges and two open lookouts, clear of the entry slot.
 for(let [ang,R,y,t] of [[-1.49,40.26,23.48,3.65],[.431,48.1,12.47,2.66],[2.241,40.36,23.49,2.46]]){
   const p=polar(R,ang,y)
   lathe(p,[[0,-2.48],[.66,-2.48],[t*.86,-.61],[t,-.24],[t,.049],[0,.049]],32)
   for(let j=-6;j<=6;j++){
      let A=ang+j*.213
      box(polar(t-.16,A,y+.24,p.x,p.z),t*.17,.41,.29,A)
   }
 }
 return runners
}
