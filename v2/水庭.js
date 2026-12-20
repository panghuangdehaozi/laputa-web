import {haunch} from './廊饰.js'
import * as T from 'three'
import {v,polar,TAU,D,sin,cos,PI,rng,min,max} from './造型.js'
import {pillars,ponds} from './庭院.js'

export function capitals(W){
 const {cyl,box,lathe,put,beam,tint}=W
 const R=rng(722007)
 // A few fluted column remnants frame the long view from the pond.
 for(const [i,[x,z,h]] of pillars.entries()){
   box(v(x,32.13,z),2.1,.4,2.1)
   const cap=h>4,short=h<.82
   const profile=[[.87,0],[.876,.417],[.883,.448],[.864,.531],[.734,.598],[.671,.641],[.661,.765],[.523,.844],[.498,Math.max(.886,h-.068)]]
   if(cap)profile.push([.497,h],[.547,h+.031],[.553,h+.091],[.617,h+.108],[.74,h+.418],[.748,h+.507],[.731,h+.574],[.854,h+.624],[.919,h+.691],[.918,h+.817],[.862,h+.889],[0,h+.889])
   lathe(v(x,32,z),profile,34)
   if(cap){
      const capLevel=32+h
      const n=i===0?18:15
      for(let k=0;k<n;k++){
        const a=k*TAU/n+.047*i
        const rim=(r,q)=>polar(r,a,capLevel+q,x,z)
        if(R()<.104)continue
        beam(rim(.566,.107),rim(.738,.471),.048,.069,8)
        box(rim(.861,.614),.097,.116,.12,a)
        if(k%3===0){
           tint('inlay')
           beam(rim(.736,.452),rim(.801,.452),.067,.05,8)
           tint('chalk')
        }
      }
      if(i===3){
        for(let j=0;j<21;j++){
           const a=TAU*j/21
           const u=polar(.511,a,32.963,x,z),q=polar(.49,a,capLevel-.153,x,z)
           beam(u,q,.032,.029,6)
        }
      }
      for(const q of [1.24,h*.51,h-.426])lathe(v(x,32+q,z),[[.498,0],[.528,.019],[.528,.058],[.488,.065]],24)
      tint('bronze')
      lathe(v(x,capLevel,z),[[.742,.485],[.763,.523],[.762,.549],[.725,.563]],36)
      tint('chalk')
   }else{
      // The chipped break slants through different courses on each remnant.
      const az=R(0,TAU),rows=[[],[],[],[],[]]
      const top=32+Math.max(.893,h),N=24
      for(let j=0;j<N;j++){
         const a=j*TAU/N,q=top+.145+R(-.055,.117)+(.401-.26*short)*sin(a+az)*.51
         const r=R(.419,.516)
         rows[0].push(polar(.504,a,top-.304,x,z))
         rows[1].push(polar(.493,a,q-.14,x,z))
         rows[2].push(polar(r,a,q,x,z))
         rows[3].push(polar(r*.566,a,q+.018+R(-.094,.015),x,z))
         rows[4].push(v(x,top+.092,z))
      }
      put(W.skin(rows))
      if(!short){
         for(let j=0;j<13;j++){
            let a=az+j*.136,w=R(.068,.24)
            tint('bush')
            W.oval(polar(.316,a,top+.12+.207*sin(a+az),x,z),w,w*.69,w*.82,a,1)
         }
         tint('chalk')
      }
   }
 }
 const [x,z]=ponds[0]
 for(let j=0;j<10;j++){
   const a=(2+13*j)*D,p=polar(4.82,a,32.26,x,z)
   const f=(r,b,h)=>polar(r,b,h,p.x,p.z)
   tint('chalk')
   lathe(p,[[.157,.16],[.164,.331],[.165,.418],[.151,.669],[.148,1.377],[.132,2.62],[.147,2.78],[.182,2.846],[.222,2.892],[.224,2.967]],18)
   for(let k=0;k<2;k++){
      const y=32.98+k*1.941
      const w=k===0?.149:.135
      lathe(v(p.x,y,p.z),[[w,-.027],[w+.017,-.018],[w+.021,.006],[w+.016,.036],[w,.044]],18)
   }
   if(j===1||j===8||j===9)for(let k=0;k<12;k++){
     const phi=k*TAU/12
     beam(f(.156,phi,32.968),f(.134,phi,34.914),.009,.011,5)
   }
   if(j===9)continue
   const b=a+6.5*D
   haunch(W,j,b)
   const u=(rad,h)=>polar(rad,b,h,x,z)
   if(![2,4,5].includes(j)){
      tint('patina')
      box(u(4.819,35.438),1.09,.034,.563,b)
   }
   tint('chalk')
   for(let k=-2;k<=2;k++)if(R()>.196){
      const phi=b+k*2.36*D
      box(polar(4.548,phi,35.238,x,z),.063,.087,.092,phi)
   }
   if(j%3===1){
      tint('inlay')
      beam(u(4.579,35.339),u(4.518,35.339),.098,.087,8)
      tint('chalk')
      beam(u(4.51,35.339),u(4.49,35.339),.047,.06,6)
   }
   tint('chalk')
 }
}
