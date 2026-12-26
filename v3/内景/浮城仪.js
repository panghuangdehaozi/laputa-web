import {sin,cos,tau,PI} from './造型.js'
import {lathe,hoop} from './铸件.js'
import {dock} from './地脉.js'

// A small model turns between two bearings. The meridian, vernier and
// base stay still. Their contact hull follows the real stepped pedestal.
export const globe={x:-5.884,z:-209.92,height:2.986}
const {x,z,height:h}=globe
const gold=0xe5ab48,light=0xffdc83,brass=0xa86123,green=0x175b59,blue=0x34bfcc,dark=0x362825
const base=[x,dock,z],pivot=[x,dock+h,z]
const polar=(angle,r,y)=>[x+r*sin(angle),dock+h+y,z+r*cos(angle)]

export function meridian({gold:g,aged:a,lamp,contact}){
   const profiles=[[0,1.416],[.116,1.416],[.167,1.298],[.279,1.24],[.346,1.08],
      [.43,1.08],[.511,.948],[.931,.674],[1.046,.706],[1.114,.82],[1.182,.82],[1.245,.674],[1.245,0]]
   lathe(a,base,profiles,green,12,1,PI/12)
   lathe(contact,base,profiles,0,12,1,PI/12)
   for(const [u,r,w] of [[.143,1.34,.054],[.411,1.06,.062],[1.115,.807,.038],[1.235,.689,.03]])
      hoop(g,[x,dock+u,z],r,w,gold,24,true)
   for(let i=0;i<12;i++){
      const t=i*tau/12
      g.beam(polar(t,.901,.526-h),polar(t,.655,.97-h),.045,brass,.027,6)
      g.egg(polar(t,.872,.61-h),[.076,.076,.076],light,t,0)
   }
   // Local +u lies across the aisle. The two cheeks have fluted braces.
   const at=(u,v,w=0)=>[x+.8*u-.6*w,dock+h+v,z+.6*u+.8*w]
   const dial=(t,r=1.731,depth=0)=>at(r*cos(t),r*sin(t),depth)
   for(const s of [-1,1]){
      const line=(r,col,f)=>{
         const points=Array.from({length:57},(_,i)=>dial(i*tau/56,r,s*f))
         g.tube(points,[.032,.032],col,7,56,0,0)
      }
      line(1.728,gold,.097)
      line(1.635,light,.093)
      g.beam(at(s*1.675,0,-.184),at(s*1.675,0,.184),.149,brass,.149,10)
      for(const k of [-1,1]){
         const q=(u,y,w)=>at(s*u,y-h,k*w)
         a.tube([q(.612,.931,.375),q(1.032,1.24,.278),q(1.572,1.857,.201),q(1.721,2.191,.141),q(1.72,h,.075)],
            [.161,.127,.046,.084,.063],green,8,15,0,0)
         g.tube([q(.61,1.154,.364),q(1.316,1.641,.27),q(1.688,2.47,.193),q(1.72,h,.108)],[.038,.023],light,6,15,1,0)
         g.egg(at(s*1.675,0,k*.182),[.087,.087,.087],blue,0,1)
      }
   }
   const rim=Array.from({length:65},(_,i)=>dial(i*tau/64,1.68))
   a.tube(rim,[.102,.102],green,9,64,0,0)
   for(let k=0;k<48;k++){
      const t=k*tau/48
      const major=k%6===0
      const r=major?.034:.016
      for(const s of [-1,1])g.beam(dial(t,major?1.532:1.588,.093*s),dial(t,1.713,.093*s),r,major?light:gold,r,5)
      if(major)g.egg(dial(t,1.76),[.092,.086,.092],gold,t,1)
   }
   g.beam(at(0,-1.692),at(0,-.934),.07,brass,.041,10)
   lathe(g,pivot,[[-1.65,.238],[-1.57,.213],[-1.382,.126],[-1.314,.219],[-1.257,.189],[-1.222,.128]],gold)
   lamp.egg(at(0,-1.234),[.141,.145,.141],blue,0,1)
   g.beam(at(0,1.067),at(0,1.717),.023,light,.042,8)
   g.egg(at(0,1.443),[.091,.158,.091],light,0,1)
}

export function miniature(g){
   // Turned dark bronze keel and a meridian in relief.
   lathe(g,pivot,[[-1.037,.044],[-.897,.37],[-.798,.508],[-.599,.681],[-.411,.764],[-.216,.781]],0x246469,32)
   for(let i=0;i<12;i++){
      const a=tau*i/12
      g.tube([polar(a,.042,-1.041),polar(a,.376,-.894),polar(a,.683,-.603),polar(a,.794,-.228)],
         [.012,.023],gold,4,8,0,0)
   }
   for(const [u,r,hue] of [[-.798,.518,brass],[-.61,.687,gold],[-.363,.79,light],[-.253,1.172,gold]])
      hoop(g,polar(0,0,u),r,.021,hue,28,true)
   for(const [level,r,n,b] of [[-.211,1.163,18,.017],[-.013,.841,13,.342],[.16,.544,8,-.118]]){
      lathe(g,pivot,[[level-.061,r-.021],[level,r,light],[level+.077,r,brass],[level+.124,r,light],
         [level+.16,r-.017,green],[level+.16,0,green]],gold,36)
      for(let i=0;i<n;i++){
         const t=b+tau*i/n,crest=.15+.086*(.5+.5*sin(4*t+.71*n))
         lathe(g,polar(t,r,level),[[-.129,.038],[-.091,.059],[crest-.061,.057],[crest-.014,.04,light],[crest,.013]],gold,7)
         g.beam(polar(t+PI/n,r-.027,level+.03),polar(t+PI/n,r+.007,level+.03),.041,dark,.041,7)
      }
   }
   lathe(g,pivot,[[.287,.412],[.429,.283],[.513,.216],[.626,.133],[.819,.076],[.949,.196]],brass,16)
   for(let i=0;i<9;i++){
      const t=2.4*i,r=.293+.162*sin(.62+t*3.)
      g.tube([polar(t,.442,.344),polar(t,.137,.606),polar(t,.122,.736),polar(t,r,.913)],
         [.026,.06,.021],light,5,7,0,0)
      g.egg(polar(t,r,.924+.082*cos(t)),[.24,.142,.24],i%2?0x288881:0x257365,t,1)
   }
   g.egg(polar(0,.053,1.029),[.473,.219,.448],0x38a995,.84,2)
}

// Keep the original coordinates for the amber light and gilt patina.
// The root rotates in place. No geometry or matrices are allocated per tick.
export function windGlobe(sphere,seconds){
   const t=seconds*.145
   sphere.rotation.y=t
   sphere.position.set(x-x*cos(t)-z*sin(t),0,z+x*sin(t)-z*cos(t))
}
