import {facade,streetside} from './檐下.js'
import {partyWall} from './青巷.js'
import {steeples,profile,shutters} from './屋脊.js'
import {sideWalls} from './蔷薇.js'
// The first edition's construction helpers, pantiles, shutters, porch roofs,
// brackets and balconies are rebuilt in local house coordinates. A single
// placement transform puts each complete house on the new annular street.
import * as T from 'three'
import {v as P,polar,PI,sin,cos,min,max,rng} from './造型.js'
import {colored} from './彩绘.js'
const {atan2,abs,floor,hypot}=Math,pi=PI
function family(p){
 let k=(p.x*73561+p.z*589241+p.y*341173)>>>0
 return (a=0,b=1)=>{k=(Math.imul(1664525,k)+1013904223)>>>0;return a+(b-a)*k/4294967296}
}
function cottage({beam,box,frame,face,cyl,fieldBeds,trails,leafCards},f,a,w,d,h,peak,shutter,first,firstLeaf,seed,doorX,doorY,id){
 const u=seed||family(f(0,0,0))
 const timber=u()<.39,colour=u()<.44?0x805237:u()<.42?0x645844:0x573d2e
 const sorrel=0xaa7549,ivory=0xe4caa7
 // Anchor the top of each creeper on its actual ledge and trim the width
 // to the length of its support. The eaves stay clear above the door.
 for(let j=first;j<trails.length;j++){
    const [p,angle,breadth,length]=trails[j],q=p.clone().sub(f(0,0,0))
    let x=q.x*cos(a)-q.z*sin(a),s=q.x*sin(a)+q.z*cos(a)>0?1:-1
    if(facade(id,s))continue
    x=Math.sign(x||1)*min(abs(x),.354*w)
    const width=min(breadth,.81*(w-2*abs(x)+.286))
    const k=trails[j]
    k[0].copy(f(x,h+.082,s*(d*.5+.139)))
    k[2]=width;k[3]=min(h-.39,length)
 }
 for(let j=firstLeaf;j<leafCards.length;j++){
    const clump=leafCards[j],q=clump.p.clone().sub(f(0,0,0))
    const x=q.x*cos(a)-q.z*sin(a)
    clump.p.copy(f(max(-w*.433,min(w*.433,x)),h+.053,d*.5+.057))
    clump.w*=.867
 }
 // The small posts at the corners let a little of the plaster show between
 // the stones. In one quarter only the upper floor is timbered.
 for(let side of [-1,1]){
   if(facade(id,side))continue
   const angle=a+(side===-1?PI:0),depth=d/2
   const p=(x,y,z)=>f(side*x,y,side*(depth+z))
   const plank=(x,y,z,w,h,d,c,m=5.6)=>box(p(x,y,z),w,h,d,c,angle,m)
   const stick=(l,r,w,c,m=5.6)=>beam(p(...l),p(...r),w,w,c,m)
   if(timber){
      for(let s of [-1,1]){
        plank(s*(w*.5-.041),h*.524,.014,.163,h*.908,.136,colour)
        if(w>3.48){
          plank(s*w*.156,(h+2.293)*.5,.041,.091,h-2.293,.091,colour)
          stick([s*(w*.5-.129),h-.053,.054],[s*w*.212,h-.771,.054],.122,colour)
        }
      }
      plank(0,2.218,.058,w+.138,.121,.117,colour)
      plank(0,h-.146,.066,w+.25,.156,.134,colour)
      if(h>5.731)plank(0,4.101,.064,w+.17,.11,.118,colour)
   }else{
      for(let s of [-1,1]){
         const piece=floor(h/.42)
         for(let j=0;j<piece;j++)if(j%2===0&&u()>.116){
            const sz=u(.183,.317)
            const tone=u()<.67?ivory:0xc8a778
            plank(s*(w*.5-.427*sz),.537+.42*j,.018,sz,.341,.12,tone,1)
         }
      }
      if(h>4.124&&u()<.539)plank(0,2.184,.063,w+.047,.097,.11,0xc69160,1)
   }
   // Double blades on the gable, or a small open truss with a kingpost.
   let slope=(peak-h)/(w*.5+.25)
   if(u()<.686&&peak>h)for(let sign of [-1,1]){
      let x=sign*(w*.5+.23)
      stick([x,h-.091,.267],[0,peak-.079,.267],.064,sorrel)
      let length=w*u(.137,.213)
      plank(sign*length,h+(peak-h-length*slope)*.48,.057,.083,(peak-h-length*slope)*.942,.085,colour)
   }
   if(u()<.661&&h>4.451){
      let shield=u(.898,1.37),sill=2.433
      // The balcony rails sit above head height and cast a barred shadow.
      plank(0,sill-.028,.314,shield+.192,.093,.813,colour)
      for(let i=0;i<=6;i++){
         let x=shield*(i/6-.5)
         plank(x,sill+.255,.667,i%3?.036:.072,.565,.064,shutter)
      }
      plank(0,sill+.528,.667,shield+.104,.07,.089,colour)
      for(let side of [-1,1]){
         plank(side*shield*.5,sill+.528,.339,.049,.067,.681,colour)
         plank(side*shield*.5,sill+.262,.384,.046,.536,.056,shutter)
         stick([side*.394,sill-.268,.165],[side*.394,sill-.061,.636],.057,sorrel)
      }
      if(u()<.413){
         plank(0,sill+.127,.576,.857,.206,.267,0xa16747,1)
         fieldBeds.push([p(0,sill+.213,.576),.21,angle])
      }
   }
   // Iron hinges and a curved brick hood over the oak door.
   if(u()<.68){
      for(let j=0;j<11;j++){
         const q=j*PI/11+.011,r=(j+1)*PI/11-.011
         const pt=(b,w)=>p(doorX*w*cos(b),doorY*(1.632+w*sin(b)),.121)
         face(pt(q,.469),pt(q,.604),pt(r,.604),pt(r,.469),j===5?0xe3c79b:u()<.38?0xb66e4a:0xc99563,1,.912+.074*sin(j),p(0,0,1).sub(p(0,0,0)))
      }
   }
   if(side>0&&u()<.687||u()<.296){
      let x=(u()<.5?-1:1)*(w*.5-.096)
      const c=0x56736b
      plank(x,h*.5,.146,.105,h-.344,.113,c,4)
      for(let y=.72;y<h-.14;y+=1.687)plank(x,y,.145,.161,.061,.186,0x976545,4)
      stick([x,h-.26,.146],[x,h-.06,.339],.113,c,4)
      stick([x,.298,.146],[x,.142,.256],.107,c,4)
   }
   for(let t of [-1,1]){
      let x=t*w*.31
      for(let y of [.67,2.5,4.33]){
         if(y+1.55>h)continue
         if((y<2&&w>3.24)||y>2&&y<4&&h>=4.9||y>4&&w>4.31){
           for(let j of [-1,1]){
              const side=x+.385*j
              for(let i=0;i<4;i++)plank(side,y+.224+.133*i,.144,.171,.022,.039,shutter)
           }
         }
      }
   }
 }
}
function rowHouse({f,p,w,h,a,beam,box,face,fieldBeds,vertex,P,rgb,B,pitched,cottageLight,trails,id}){
 const u=family(p)
 const c=u()<.47?0xa7533a:0xa57955
 const q=u()
 if(q<.472){
    let top=h+u(.883,1.849),level=h+.219
    for(let t of [-1,1]){
       const s=t===1?a:a+PI
       face(f(-w/2,level,t*1.65),f(w/2,level,t*1.65),f(0,top,t*1.65),null,0xe1c193,1.21,1,P(sin(s),0,cos(s)))
       if(top-level>1.021)cottageLight(f(0,level+.018,t*1.658),s,.366,.336,0xb78c5d,2)
       for(let j of [-1,1])beam(f(0,top-.071,t*1.85),f(j*(w*.5+.175),level-.093,t*1.85),.073,.08,0x624437,5.6)
    }
    pitched({f,a,w,d:3.31,h:level,peak:top,roof:u()<.78?0xcc7656:0x6f9890,P,vertex,B,face,box,rgb})
 }else{
    for(let sign of [-1,1]){
       box(f(0,h+.346,sign*1.703),w+.053,.307,.194,0xd4b289,a,1)
       box(f(sign*(w*.5-.075),h+.35,0),.187,.325,3.292,0xd4b289,a,1)
    }
    if(q>.716){
       const y=h+u(.41,.81)
       box(f(.84,y,-.774),.461,1.451,.406,0xecdbbc,a)
       box(f(.84,y+.726,-.774),.56,.151,.541,c,a,1)
    }
 }
 if(facade(id,1))return
 for(let s of [-1,1]){
    box(f(s*(w*.5-.037),1.127,1.639),.193,2.16,.191,0xc9a071,a,1)
    let z=1.817
    if(u()<.64){
       box(f(s*.98,h-1.798,z),.873,.167,.309,c,a,1)
       fieldBeds.push([f(s*.98,h-1.735,z),.21,a])
    }
 }
 if(u()<.518)trails.push([f((u()-.5)*1.8,h+.223,1.921),a,u(1.105,2.213),u(1.69,3.592)])
}

function pitched({f,a,w,d,h,peak,roof,P,vertex,B,face,box,rgb}){
 const L=w*.5+.296,R=d*.5+.295,rise=peak-h,len=hypot(L,rise)
 const N=Math.min(20,Math.max(14,Math.round(2*R/.29)))
 const M=4*N
 const base=rgb(roof)
 const row=(f(0,0,0).x*.465+f(0,0,0).z*.897)
 const colour=(k)=>base.map(c=>c*k)
 for(let sign of [-1,1]){
   const id=B.ps.length/3
   for(let i=0;i<=M;i++){
     const s=i/M,z=R*(1-2*s),u=(N>=19?0:Math.floor((20-N)/2))*.1+N*.1*s
     const curve=sin(Math.PI*(i%4)/4),sway=.004*sin(z*6+row)*curve
     // Paired, extruded eave vertices, then the course leading to the crest.
     const n=cos(Math.PI*(i%4)/4)*(i%4?.27:0)
     const below=P(sign*cos(a),0,-sign*sin(a))
     const normal=P(sign*cos(a)*rise/len+sin(a)*n,L/len,-sign*sin(a)*rise/len+cos(a)*n).normalize()
     const edge=f(sign*(L+.014*curve),h+.039*curve+sway,z)
     const under=f(sign*(L+.014*curve),h-.058+.027*curve+sway,z)
     const top=f(0,peak+.033*curve,z)
     vertex(under,below,colour(.495),4)
     vertex(edge,below,colour(.874),4)
     const k=B.ps.length/3
     vertex(edge,normal,colour(.983),5)
     vertex(top,normal,colour(.948),5)
     B.uvs.push([k,u,.065,u,.983])
     if(i){
       let j=id+i*4
       B.idx.push(j-4,j,j+1,j-4,j+1,j-3, j-2,j+2,j+3,j-2,j+3,j-1)
     }
   }
   const q=(r,z)=>f(sign*r,h+rise*(1-r/L)-.066,z)
   face(q(L,-R),q(0,-R),q(0,R),q(L,R),0x614330,4,.91,P(-sign*cos(a)*rise/len,-L/len,sign*sin(a)*rise/len))
 }
 // The roll of the cap is slightly broader at its overlapping end.
 const K=Math.round(2*R/.45)
 for(let j=0;j<K;j++){
   let u=R-(j+.5)*2*R/K,b=R/K+.002,tint=colour(.831+.129*sin(j*38+row))
   const id=B.ps.length/3
   for(let i=0;i<7;i++){
     let theta=PI*i/6,x=cos(theta),y=sin(theta),n=P(cos(a)*x,y,-sin(a)*x)
     vertex(f(x*.128,peak-.006+y*.139,u-b),n,tint,4)
     vertex(f(x*.147,peak-.006+y*.157,u+b),n,tint,4)
     if(i){
       const m=id+i*2
       B.idx.push(m-2,m-1,m+1,m-2,m+1,m)
     }
   }
   for(let side of [-1,1]){
     const centre=B.ps.length/3
     vertex(f(0,peak-.018,u+side*b),P(side*sin(a),0,side*cos(a)),colour(.656),4)
     for(let t=0;t<6;t++){let m=id+2*t+(side>0?1:0);B.idx.push(centre,m,m+2)}
   }
 }
}

function kit(item,batch,plan,block){
 const {x,y,z,a,w,h,d,s,style,palette,id}=item
 const doorY=Math.min(1,(.301+.014*sin(5.71*id))/(s*2.08)),doorX=Math.min(1,(.158+.015*sin(3.45*id))/(s*.91))
 const rnd=rng(id*1517+311786),pick=arr=>arr[Math.floor(rnd()*arr.length)]
 const B={ps:[],ns:[],ink:[],idx:[],uvs:[]},fieldBeds=[],trails=[],leafCards=[]
 const toWorld=p=>P(x+s*p.x,y+s*p.y,z+s*p.z)
 const rgb=(c,v=1)=>[((c>>16)&255)*v/255,((c>>8)&255)*v/255,(c&255)*v/255]
function vertex(p,n,c,m){
 B.ps.push(p.x,p.y,p.z); B.ns.push(n.x,n.y,n.z);B.ink.push(...c,m)
}
function face(a,b,c,d,col,m=0,k=1,normal){
 const n=normal||b.clone().sub(a).cross(c.clone().sub(a)).normalize(),i=B.ps.length/3,v=rgb(col,k)
 vertex(a,n,v,m);vertex(b,n,v,m);vertex(c,n,v,m);B.idx.push(i,i+1,i+2)
 if(d){vertex(d,n,v,m);B.idx.push(i,i+2,i+3)}
}
const frame=(p,a=0)=>(x,y,z)=>P(p.x+x*cos(a)+z*sin(a),p.y+y,p.z+z*cos(a)-x*sin(a))
function box(p,w,h,d,c,a=0,m=0,k=1){
 let f=frame(p,a),x=w/2,y=h/2,z=d/2
 let A=f(-x,-y,z),C=f(x,y,z),b=f(x,-y,z),e=f(-x,y,z),i=f(-x,-y,-z),j=f(x,-y,-z),l=f(x,y,-z),t=f(-x,y,-z)
 face(A,b,C,e,c,m,k);face(j,i,t,l,c,m,k);face(e,C,l,t,c,m,k);face(i,j,b,A,c,m,k);face(b,j,l,C,c,m,k);face(i,A,e,t,c,m,k)
}
function beam(p,q,w,h,c,m=0){
 let dif=q.clone().sub(p),d=dif.length(),a=atan2(dif.x,dif.z)
 if(abs(dif.y)<.01){box(p.clone().lerp(q,.5),w,h,d,c,a,m);return}
 let x=P(cos(a),0,-sin(a)).multiplyScalar(w/2),y=dif.clone().cross(x).normalize().multiplyScalar(h/2)
 let pts=[]
 for(let s of [p,q])for(let [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])pts.push(s.clone().addScaledVector(x,i).addScaledVector(y,j))
 for(let i=0;i<4;i++){let j=(i+1)%4;face(pts[i],pts[j],pts[j+4],pts[i+4],c,m)}
 face(...pts.slice(4),c,m);face(...pts.slice(0,4).reverse(),c,m)
}
function finials(f,a,w,d,h,peak){
 let shutter=pick([0x6ba08a,0x54828f,0xb7674f,0x9b8254,0x5c8773])
 for(let t of [-1,1]){
   if(facade(id,t))continue
   let z=t*(d*.5+.097)
   for(let q of [-1,1]){
     beam(f(0,peak-.057,z+t*.16),f(q*(w*.5+.27),h-.074,z+t*.16),.105,.14,0x81513d,4)
     let x=q*w*.31
     for(let k of [.67,2.5,4.33]){
       if(k+1.55>h)continue
       if((k<2&&w>3.24)||k>2&&k<4&&h>=4.9||k>4&&w>4.31){
          for(let j of [-1,1]){
            const side=x+.385*j,sy=k+.421
            box(f(side,sy,z),.187,.907,.085,shutter,a,5.6)
            for(let t2 of [-1,1])box(f(side,sy+.318*t2,z+t*.052),.201,.037,.029,0x855e44,a,5.6)
          }
       }
       if(rnd()>.54){
         box(f(x,k-.04,z+t*.115),.82,.187,.3,0x9d5c42,a,4)
         fieldBeds.push([f(x,k+.04,z+t*.22),.21,a+(t<0?pi:0)])
       }
     }
   }
   box(f(0,2.223,z+t*.141),1.413,.096,.603,0xab6545,a,5.6)
   box(f(0,2.249,z+t*.413),1.48,.107,.083,0xd98d57,a,5.6)
   for(let j of [-1,1])beam(f(j*.491,1.788,z),f(j*.491,2.202,z+t*.371),.061,.062,0xa66d42,5.6)
   let side=t>0?a:a+pi
   if(rnd()>.32)trails.push([f(w*.5*rnd(-.87,.87),h+.1,z+t*.31),side,rnd(1.7,2.7),rnd(1.4,2.71)])
 }
 return shutter
}
 // The window pane, frame, mullions, fanlight and plank door are modelled
 // instead of being painted onto an opaque sheet. A lantern on a few entries.
 function cottageLight(p,a,w,h,paint=0x714825,type=0){
    const local=frame(p,a),dx=type===1?doorX:1,dy=type===1?doorY:1
    const F=(x,b,z)=>local(dx*x,dy*b,z)
    const slat=(pt,w,h,d,...rest)=>box(pt,w*dx,h*dy,d,...rest)
    const r=w*.5,cap=type===2?.014:w*.397
    const glass=type===1?paint:rnd()<.16?0x6b8278:0x2d4549
    const wall=type===1?0x71482f:0x997445
    const inset=type===1?.042:.029
    slat(F(0,h*.5,inset),w,h,.022,glass,a,type===1?5.6:7)
    for(let side of [-1,1])slat(F(side*(r+.017),h*.483,.057),.068,h*.997,.093,wall,a,5.6)
    if(type!==2){
       const n=type===1?12:7
       const pt=(q,v,u)=>F((r+v)*cos(q),h+(cap+v)*sin(q),u)
       for(let k=0;k<n;k++){
          let q=PI*k/n,t=PI*(k+1)/n
          face(F(0,h-.021,inset+.01),pt(q,.003,inset+.01),pt(t,.003,inset+.01),null,glass,7)
          const depth=type===1?.105:.068
          face(pt(q,0,depth),pt(q,.057,depth),pt(t,.057,depth),pt(t,0,depth),wall,5.6)
          face(pt(q,.057,depth),pt(q,.057,0),pt(t,.057,0),pt(t,.057,depth),0xae8554,1)
       }
    }else slat(F(0,h+.018,.061),w+.128,.063,.074,0x95704e,a,5.6)
    slat(F(0,h-.027,.062),w,.049,.072,wall,a,5.6)
    if(type===1){
       for(let j=-2;j<=2;j++){
          let x=j*w/5
          slat(F(x,h*.472,.066),w*.191,h*.922,.046,paint,a,5.6,rnd(.88,1.04))
       }
       for(let j of [-1,1]){
          for(let q of [.28,h-.248])slat(F(j*r*.75,q,.099),r*.56,.053,.03,0x493c32,a,4)
          slat(F(j*r*.84,h-.08,.09),.114,.114,.097,0xaa8759,a,5.6)
       }
       slat(F(.268,.784,.108),.085,.17,.048,0x5c4230,a,4)
       slat(F(.257,.808,.144),.155,.059,.067,0xf8c877,a,4)
       slat(F(0,.049,.171),w+.289,.102,.41,0xe6d09f,a,1)
       if(dy<.806){
          slat(F(0,2.34,.045),.636,.086,.113,0xdab681,a,1)
          for(let sign of [-1,1])slat(F(.247*sign,2.256,.048),.083,.183,.101,0xad804d,a,1)
       }
    }else{
       if(type===0){
          slat(F(0,h*.513,.055),.028,h*.921,.046,0xffe1ae,a,5.6)
          slat(F(0,h*.521,.055),w,.036,.044,0xe0b481,a,5.6)
       }
       slat(F(0,.009,.053),w+.196,.071,.227,0xffe3b5,a,1)
    }
 }
 const f=frame(P(0,0,0),a)
 const limeBase=pick([0xf1ddb6,0xd8b284,0xeadab2,0xe3d7bb,0xf5e6c2,0xd4b383,0xffebbf])
 const lime=({7:0xdfab80,8:0xf0e4bc,10:0xd3a477,12:0xdfb484,29:0xf5e7cf,30:0xffdead,48:0xd0bf98,86:0xf6e6c3})[id]||limeBase
 const roof=pick(palette===1?[0x4e776e,0x548588,0xb87853,0x7d9076,0x8c5741]:palette===2?[0x9c6549,0xbd7855,0xe39e61,0xc78755]:[0xb8543d,0xda6949,0xd1875e,0xb35239,0xe39d67,0x68908d])
 const kit={f,id,p:f(0,0,0).add(P(x,0,z)),w,h,a,beam,box,face,fieldBeds,vertex,P,rgb,B,pitched,cottageLight,trails}
 box(f(0,h*.5,0),w,h,d,lime,a,1.21)
 box(f(0,.163,0),w+.112,.354,d+.112,0x8c7561,a)
 if(style==='terrace'){
    box(f(0,h,0),w+.384,.417,3.77,0xe8cfac,a,1)
    rowHouse(kit)
    if(facade(id,1)){
       for(let t of [-1,1])streetside(kit,item,t,h)
    }else{
    for(let j of [-1,0,1]){
       cottageLight(f(j*.98,h-1.697,1.657),a,.369,.728,0x91724e)
       if(!j)cottageLight(f(0,0,1.657),a,.91,1.674,id%2?0x437368:0x846049,1)
       else cottageLight(f(j*.98,.539,1.657),a,.434,.793,0x86664d)
       cottageLight(f(j*.98,h-1.697,-1.657),a+PI,.369,.728,0x91724e)
    }
    cottageLight(f(0,0,-1.657),a+PI,.91,1.674,0x6c533a,1)
    // The terrace houses have an unusually broad return wall. Vary the
    // rear loggia according to its aspect. Use a deeper cornice where the
    // roof drains into a cistern, shuttered rooms over the garden gate.
    const back=(u,y,d)=>f(u,y,-1.659-d)
    const plank=(x,y,z,W,H,L,col,m=5.6)=>box(back(x,y,z),W,H,L,col,a,m)
    const clr=pick([0xab5841,0x4a776b,0xb97737,0x578286,0xa76441])
    const pine=pick([0x704337,0x966947,0x673d2c,0x895240])
    const base=h-1.697
    for(let t of [-1,1]){
       const x=t*.978
       cottageLight(back(x,.558,.001),a+PI,.439,.815,clr)
       if(id%5!==2){
          for(let k of [-1,1]){
             for(let [Y,H] of [[.546,.819],[base,.731]]){
                if(Y===base&&id%4===2)continue
                plank(x+k*.36,Y+H*.48,.084,.188,H+.024,.047,clr)
                for(let y of [.19,.748])plank(x+k*.36,Y+H*y,.118,.205,.039,.026,pine)
             }
          }
       }
       if((id+t)%3!==0){
          plank(x,.424,.176,.749,.233,.323,id%2?0xb26744:0x7c8b75,1)
          plank(x,.551,.181,.802,.062,.336,0xdeb282,1)
          fieldBeds.push([back(x,.587,.211),.18,a+PI])
       }
       const half=.5*w-.084
       if(id%3!==1){
          plank(t*half,h*.5,.05,.104,h-.03,.093,pine)
          beam(back(t*half,h-.877,.059),back(t*(half-.692),h-.235,.059),.098,.101,pine,5.6)
       }else for(let k=0;k*1.14<h-.559;k++)plank(t*half,k*1.14+.411,.031,.31,.436,.129,0xd6ba98,1)
    }
    if(id%3===1||id%5===2){
       const y0=base-.119
       plank(0,y0,.216,3.351,.092,.652,pine)
       for(let i=-7;i<=7;i++){
          plank(i*.222,y0+.33,.506,.067,.596,.063,i%3?clr:pine)
          if(i%3===1||i%3===-1)beam(back(i*.222,y0-.51,.02),back(i*.222,y0-.024,.447),.073,.091,pine,5.6)
       }
       plank(0,y0+.637,.503,3.284,.083,.097,pine)
       if(id%5>1)trails.push([back(rnd(-1.,1.),y0,.566),a+PI,.816,1.653])
    }else{
       plank(0,base-.221,.04,w+.156,.084,.12,pine)
       plank(0,1.814,.193,1.242,.117,.669,clr)
       for(let t of [-1,1])beam(back(t*.481,1.422,.04),back(t*.481,1.822,.409),.073,.108,pine,5.6)
    }
    if(id%2===1)trails.push([back(.327*w,h+.138,.33),a+PI,1.032,h*.846])

    }
 }else{
    box(f(0,h-.081,0),w+.285,.217,d+.294,0x714328,a,5.6)
    const type=profile(id),height=h+rnd(1.29,2.32)
    const peak=type?h:height,shutter=finials(f,a,w,d,h,peak)
    if(type)steeples(kit,item,type,height,roof,lime)
    else pitched({f,a,w,d,h,peak,roof,P,vertex,B,face,box,rgb})
    for(let t of [-1,1]){
       if(!type)face(f(-w/2,h,t*d/2),f(w/2,h,t*d/2),f(0,peak,t*d/2),null,lime,1.21,1,polar(t,a,0))
       if(facade(id,t))streetside(kit,item,t,peak)
       else{
       for(let j=-1;j<=1;j++)for(let k=1;k<h-1.24;k+=1.83){
          const door=k===1&&j===0
          cottageLight(f(j*w*.31,door?0:k-.33,t*d*.5),a+(t<0?PI:0),door?.91:.46,door?1.66:.76,door?([0x974f38,0x417878,0xa5693a,0x657e65,0x824533,0x517384][(id+3+t)%6]):0xc99f6b,door?1:0)
       }
       if(!type)cottageLight(f(0,h+.15,t*d*.5),a+(t<0?PI:0),.343,.316,0xc2955f,2)
       }
       for(let j of [-1,1]){
          if(partyWall(id,t))continue
          cottageLight(f(t*w*.5,h-1.512,j*d*.26),a+t*PI/2,.467,.701,0xbf9a6b)
          if(h>5)cottageLight(f(t*w*.5,.86,j*d*.26),a+t*PI/2,.426,.732,0xba9964)
       }
    }
    shutters(kit,item)
    if(rnd()>.363&&!type){
       box(f(.92,peak-.18,-.74),.54,1.97,.52,0xf7e2ca,a)
       box(f(.92,peak+.714,-.74),.624,.134,.6,0xd39966,a,1)
       box(f(.92,peak+.836,-.74),.67,.109,.647,0xd9bc8b,a,1)
       box(f(.92,peak+.892,-.74),.43,.022,.397,0x302523,a,4)
    }
    // Window-box planting and original half-timbered facades.
    cottage({beam,box,frame,face,cyl:null,fieldBeds,trails,leafCards},f,a,w,d,h,peak,shutter,0,0,rng(6546+id*149),doorX,doorY,id)
 }
 sideWalls({item,block,frame,box,beam,face,cottageLight,fieldBeds,toWorld,plan})
 for(let [p,r,a] of fieldBeds)plan.beds.push([toWorld(p),s*r,a])
 for(let [p,a,b,l] of trails)plan.trails.push([toWorld(p),a,b*s,l*s])
 const {ps,ns,idx,ink}=B,uu=new Map()
 for(const [base,...arr] of B.uvs)for(let k=0;k<arr.length;k+=2)uu.set(base+(k>>1),[arr[k],arr[k+1]])
 let indices=new Uint32Array(ps.length/3)
 for(let i=0;i<ps.length/3;i++){
    const p=P().fromArray(ps,3*i),n=P().fromArray(ns,3*i).normalize()
    const m=ink[4*i+3]
    const surface=m===7?'windowPane':m===5?'pantile':m===1||m===1.21||m===0?'limewash':'beamOil'
    const c=ink.slice(4*i,4*i+3).map(x=>x<.04045?x/12.92:Math.pow((x+.055)/1.055,2.4))
    let uv=uu.get(i)
    if(!uv){
       let freq=m===1.21?.192:m===1?.282:.462
       uv=[(Math.abs(n.x)>Math.abs(n.z)?p.z:p.x)*freq+x*.93, (Math.abs(n.y)>.736?p.z:p.y)*freq+z*.316]
    }
    indices[i]=batch.vert(surface,toWorld(p),n,c,uv)
 }
 const kinds=m=>m===7?'windowPane':m===5?'pantile':m===1||m===1.21||m===0?'limewash':'beamOil'
 for(let j=0;j<idx.length;j+=3){
    const a=idx[j],b=idx[j+1],c=idx[j+2]
    batch.tri(kinds(ink[4*a+3]),indices[a],indices[b],indices[c])
 }
}
export function dwellings(root,lots){
 const plan={beds:[],trails:[],sides:[]}
 const batch=colored('quarters','城中街巷 · 石屋、木作、陶瓦和窗台')
 for(let lot of lots)if(lot.style==='gable'||lot.style==='terrace'){
    kit(lot,batch,plan,lots)
    batch.finishPiece()
 }
 batch.commit(root)
 return plan
}
