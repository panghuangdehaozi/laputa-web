// The cornice sits beyond the parapet. The drop clears the inspection
// gallery below even at the widest point of the splash.
const {sin,cos,PI,abs,min,max,sqrt,hypot}=Math
const lintel=0xf5d9a9,cap=0xfde9c6,body=0xe7c294,clay=0xbd976f,bronze=0xb18846,sea=0x64958a
export function spillway(f,a,end,{face,box,beam,lathe,polar,leaf,trails}){
   const start=-3.093,run=end-start+.045,mid=start+run/2,ledge=10.31
   box(f(0,11.15,mid-.1),3.79,1.68,run+.1,lintel,a,1)
   box(f(0,10.448,mid-.089),4.143,.269,run+.133,body,a)
   box(f(0,10.641,mid-.08),4.274,.162,run+.156,cap,a,1)
   for(let side of [-1,1]){
      let x=side*1.642
      box(f(x,12.209,mid-.063),.426,.634,run+.024,body,a)
      box(f(x,12.533,mid-.052),.506,.132,run+.047,cap,a,1)
      box(f(side*1.929,11.194,mid-.173),.136,.116,run-.119,sea,a,4)
      box(f(side*1.935,11.352,mid-.163),.123,.126,run-.142,bronze,a,4)
      const q=a+side*PI*.5
      // Successive stones of the corbel run back into the last pier.
      let spring=3.138,high=end-.266,r=high-spring,base=ledge-r
      const slope=(d,u,o=0)=>f(x+d,base+(r-o)*sin(u),high-(r-o)*cos(u))
      for(let k=0;k<12;k++){
         let u=PI*k/24,v=PI*(k+1)/24
         for(let b of [-1,1]){
            let s=b*.256,z=s+b*.036
            let A=slope(s,u),B=slope(s,v)
            let C=f(x+s,11.04,high-(r+.789)*cos(v)),D=f(x+s,11.04,high-(r+.789)*cos(u))
            let axis=polar(b, a+PI*.5,0)
            face(A,B,C,D,body,0,.921,axis)
            face(slope(z,u),slope(z,v-.006),slope(z,v-.006,-.321),slope(z,u,-.321),k%4?lintel:cap,1,.976-.061*sin(k*19.),axis)
         }
         face(slope(-.291,u),slope(-.291,v),slope(.291,v),slope(.291,u),clay,1,.921)
      }
      for(let [i,y,L,H] of [[0,base,1.34,.401],[1,base-.329,1.059,.276],[2,base-.584,.873,.235]]){
         box(f(x,y,spring-.44),.811-.11*i,H,L,i?body:cap,a,i?0:1)
      }
      box(f(side*1.714,4.153,2.907),.231,5.328,.407,body,a)
      box(f(x,base-.94,spring-.44),.567,.473,.578,clay,a,1)
      box(f(x,base-1.328,spring-.44),.511,.312,.429,lintel,a,0)
      // Trailing greenery hugs the shaded side of the masonry.
      if(sin(a*3.824)*side>-.168){
         trails.push([f(side*2.087,10.61,3.265),q,1.514,2.836])
      }
   }
   return {mid,run}
}

// The approach bridges are two wide vaults. Each of the three feet has
// its own stonework, with exposed roots crossing the air between them.
export function approach({box,beam,lathe,frame,face,polar,trails,vines,watchLight},f,a,len,h,w){
   const bottom=-h-.46,span=len*.5,depth=.38*w,r=(span+.018)*.416,spring=-r-1.235
   let seed=541+Math.round((a+6.281)*45730)
   const u=(lo=0,hi=1)=>lo+(hi-lo)*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   const sandstone=0xe2bd8e
   for(let side of [-1,1]){
      const x=side*depth,turn=a+side*PI/2,axis=polar(side,a+PI/2,0)
      // A sloping dripstone runs just below the deck.
      box(f(x,-.764,len*.5),.582,.447,len+.083,body,a,0)
      box(f(x,-.615,len*.5),.749,.154,len+.079,cap,a,1)
      for(let i=0;i<2;i++){
         let middle=(i+.5)*span
         const arch=(theta,offset,d)=>f(x+d*side,spring+(r+offset)*sin(theta),middle+(r+offset)*cos(theta))
         const N=26
         for(let j=0;j<N;j++){
            let u0=PI*(j+.005)/N,u1=PI*(j+.985)/N
            const key=abs((j+.5)/N-.5)<.062
            let inner=key?.113:.216,outer=key?.769:.682,project=key?.288:.16
            let low=arch(u0,inner,project),near=arch(u1,inner,project),high=arch(u1,outer,project),far=arch(u0,outer,project)
            face(low,near,high,far,key?cap:lintel,1,u(.872,1.027),axis)
            face(low,arch(u0,inner,-.04),arch(u1,inner,-.04),near,clay,1,.866)
            face(far,high,arch(u1,outer,-.04),arch(u0,outer,-.04),cap,1)
            if(j%2===0||key){
               face(high,near,arch(u1,inner,-.037),arch(u1,outer,-.037),sandstone,0)
               face(low,far,arch(u0,outer,-.042),arch(u0,inner,-.042),sandstone,0)
            }
         }
      }
      for(let z of [span-1.551,span+1.551]){
         box(f(x+side*.069,bottom*.5-.638,z),.468,h-.385,.415,body,a)
         for(let y of [spring+.331,-2.17]){
            box(f(x+side*.119,y,z),.667,.356,.594,cap,a,1)
            box(f(x+side*.085,y-.348,z),.514,.359,.47,clay,a)
         }
      }
      box(f(x+side*.134,spring-.027,span),.598,.482,4.617,lintel,a,1)
      box(f(x+side*.076,spring-.417,span),.494,.323,4.312,clay,a)
      box(f(x+side*.141,spring-.589,span),.564,.107,4.513,cap,a,1)
      for(let z of [span-.553,span+.553]){
         watchLight({p:f(x,-7.247,z),a:turn,h:u(1.184,1.881),w:.591,frame,face,box,polar})
      }
      // Live roots behind the outer keystones.
      for(let [z,y] of [[2.7,-.62],[span+u(-.6,1.8),-.74],[len-5.34,-.73],[span-.467,spring-.297]]){
        if(u()<.32)continue
        let width=u(2.21,5.2),height=u(3.09,6.16)
        trails.push([f(side*(depth+.404),y,z),turn,width,height])
        trails.push([f(side*(depth+.391),y-.106,z+width*.366),turn,width*.654,height*.463])
      }
   }
   const band=0xc6a06e
   for(let j=0;j<2;j++){
      let z=j===0?1.047:span
      let p=f(0,bottom,z),radius=j===0?2.43:2.897
      lathe(p,[[.036,-2.567,.496],[radius*.42,-2.33,.566],[radius*.73,-1.537,.69],
          [radius*.98,-1.114,.744],[radius*1.056,-.815,.81],[radius*1.073,-.349,.961],
          [radius*1.033,-.266,.967],[radius*1.009,.296,.939],[radius*.847,.643,.954]],body,0,14)
      box(f(0,bottom+.497,z),4.683,.534,j===0?3.142:5.06,band,a)
      box(f(0,bottom+.813,z),4.767,.217,j===0?3.244:5.126,cap,a,1)
      for(let i=0;i<7;i++){
         let b=i*2.39996+u(-.06,.06),x=sin(b),d=cos(b)
         let extent=u(.853,1.898)
         let origin=f(x*extent,bottom-.85,z+d*extent)
         let length=u(1.32,5.76)
         let p1=origin.clone(),p2=f(x*(.485+extent),bottom-length-.49,z+d*extent*.833)
         let pts=[]
         for(let k=0;k<=9;k++){
            let t=k/9
            let q=p1.clone().lerp(p2,t)
            q.x+=.31*sin(t*5.+b);q.z+=.364*sin(t*7.84-b)
            pts.push(q)
         }
         vines.push({pts,r:u(.065,.269)})
         if(i%2===1)box(f(x*extent,bottom-1.725,z+d*extent),.469,u(1.34,3.26),.652,clay,a+.06*i)
      }
   }
   // Thin roots carry a little gathered earth on the windward side.
   // Leave the opposite arch completely open to the flight path.
   for(let j=0;j<2;j++){
      let side=u()<.5?-1:1
      let sag=u(1.6,5.2)
      for(let branch=0;branch<(j===0?3:1);branch++){
         if(j===1&&u()<.316)continue
         let pts=[]
         let s=side*u(1.12,1.997),drop=sag+branch*1.251
         for(let k=0;k<=15;k++){
            let t=k/15,ring=sin(PI*t),z=span*j+1.13+(span-2.41)*t
            let y=bottom+(.916+1.43*(1.-t))-drop*ring+.247*sin(13*t)
            pts.push(f(s+ring*(.6*sin(t*7+branch)+.1*cos(34*t)),y,z))
         }
         vines.push({pts,r:u(.083,.193)})
      }
   }
}

// Wind and roots have carried away the lower courses of the peripheral
// arcade. Each bay keys into the next at the head, above the void.
export function galleryFoot({box,beam,lathe,frame,face,polar,trails,vines,watchLight},f,a,len,h,w){
   let seed=(209+Math.round((a+10)*56723))>>>0
   const u=(lo=0,hi=1)=>lo+(hi-lo)*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   let span=len/3,base=-h-.46,edge=w*.38
   const pier=(z,offset)=>f(0,base+offset,z)
   let nodes=[span,2*span]
   // The intermediate knuckle belongs to just one of the two half-bays.
   let edgePoint=f(0,0,0)
   let bearing=Math.atan2(edgePoint.x,edgePoint.z)
   if(abs(sin(6*bearing))>.88)nodes.unshift(0)
   for(let side of [-1,1]){
      const outward=a+side*PI/2,x=side*edge
      const normal=polar(side,a+PI*.5,0)
      box(f(x,-1.04,len*.5),.59,.823,len+.107,body,a)
      box(f(x,-.629,len*.5),.877,.192,len+.116,cap,a,1)
      box(f(x,-1.428,len*.5),.731,.162,len+.076,lintel,a,1)
      for(let j=0;j<3;j++){
         // Keystones and an interrupted string course.
         const z=span*(j+.5),point=(dx,dy,off=0)=>f(side*(edge+off),dy,z+dx)
         const plate=(b,t,k)=>face(point(-b,-.595,k),point(b,-.595,k),point(t,-1.836,k),point(-t,-1.836,k),lintel,1,.935,normal)
         plate(.549,.329,.388)
         for(let s of [-1,1])face(point(.549*s,-.595,.388),point(.549*s,-.595,-.023),point(.329*s,-1.836,-.023),point(.329*s,-1.836,.388),clay,1)
         face(point(-.329,-1.836,.388),point(.329,-1.836,.388),point(.329,-1.836,-.023),point(-.329,-1.836,-.023),clay)
         box(point(0,-.943,.381),.11,.408,.179,bronze,a,4)
         if(u()>.66){
            let at=z+span*(u()>.5?.378:-.367)
            trails.push([f(side*(edge+.456),-.82,at),outward,u(2.25,4.38),u(2.65,6.34)])
         }
      }
   }
   for(let z of nodes){
      const thick=u(2.57,2.764),heel=u(2.51,5.367)
      const step=base+3.346
      for(let side of [-1,1]){
         const m=side*(edge-.005),q=a+side*PI*.5
         const front=(off,y,l=0)=>f(m+off*side,y,z+l)
         // Sloping shoulders and a creased corner on each shaft.
         let rows=[[base-.317,1.48,.45],[step,1.38,.45],[step+3.03,1.16,.284],[-6.914,1.084,.143],[-6.229,1.137,.228],[-5.467,.774,.207],[-3.31,.56,.169],[-1.48,.514,.156]]
         for(let k=1;k<rows.length;k++){
            let [y,b,e]=rows[k-1],[Y,B,E]=rows[k]
            face(front(e,y,-b),front(e,y,b),front(E,Y,B),front(E,Y,-B),body,0,u(.932,1.02),polar(1,q,0))
            for(let s of [-1,1]){
              face(front(e,y,b*s),front(E,Y,B*s),front(-.29,Y,B*s),front(-.29,y,b*s),body,0,.928,polar(s,a,0))
            }
         }
         if(u()<.504)watchLight({p:front(.245,-5.912),a:q,w:.418,h:1.146,frame,face,box,polar})
      }
      box(pier(z,1.268),w*.882,3.671,thick,body,a)
      box(pier(z,1.405),w*.99,.476,thick+.649,clay,a)
      box(pier(z,1.687),w*1.018,.163,thick+.723,cap,a,1)
      box(f(0,-6.355,z),w*.903,.331,2.896,lintel,a,1)
      box(f(0,-6.581,z),w*.861,.136,2.72,clay,a)
      let pt=pier(z,0)
      lathe(pt,[[.054,-heel,.47],[.737,-heel*.819,.53],[1.437,-heel*.711,.658],[2.021,-heel*.53,.634],
          [2.43,-1.188,.842],[2.587,-.715,.754],[2.673,-.524,.812],[2.681,-.174,.87],[2.41,.284,.91]],body,0,12)
      for(let j=0;j<6;j++){
         let b=j*2.411,z0=z+cos(b)*1.079,x=1.466*sin(b),down=u(2.17,heel+2.016)
         box(f(x,base-.266-.5*down,z0),.658,down,.702,clay,a+.213*j)
         if(j===1||u()<.43){
             const pts=[]
             const drop=u(1.24,7.18),twist=u(.447,1.191)
             for(let k=0;k<=9;k++){
                const t=k/9
                pts.push(f(x+.319*sin(6.08*t+b),base-down-.228-t*drop,z0+twist*(sin(t*3.181+b)-sin(b))))
             }
             vines.push({pts,r:u(.136,.279)})
         }
      }
      if(u()>.421&&z<span*1.16){
         let sag=u(2.484,6.42),side=u(-1.37,1.24)
         for(let trail=0;trail<2;trail++){
            const pts=[]
            for(let k=0;k<=12;k++){
               let t=k/12
               pts.push(f(side+.439*sin(5.33*t+trail),base+u(.866,1.002)-sin(PI*t)*(sag+trail*.835),z+span*t))
            }
            vines.push({pts,r:u(.1,.223)})
         }
      }
   }
}

// The lower string of the aqueduct survives in short vaulted sections.
// Soil and moss have gathered along the broad course on top.
export function undercroft({face,box,beam,frame,polar,trails,vines},f,a,len,h,w){
   let seed=(8331+Math.round((a+11)*63920))>>>0
   const u=(lo=0,hi=1)=>lo+(hi-lo)*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   const span=len/3,base=-h-.46,top=base+3.216
   let pt=f(0,0,len*.5),b=Math.atan2(pt.x,pt.z)
   const partial=len<35.15||sin(b*5.41+1.3)>.953
   const opening=u()>.34?1:2
   for(let j=0;j<3;j++){
      const z0=j*span,L=span,depth=1.677
      if(partial&&(len<35.15?j===2:j===opening))continue
      // The broken rhythm of the small arches sits below the tall arcade.
      const rad=L*.497,mid=(j+.5)*L
      const P=(t,offset,x)=>f(x,base-.486+sin(t)*(2.645+offset),mid-(rad+.447*offset)*cos(t))
      const n=12
      for(let k=0;k<n;k++){
         let t=k*PI/n,v=(k+1)*PI/n
         face(P(t,0,-depth),P(v,0,-depth),P(v,0,depth),P(t,0,depth),clay,0,.867)
         for(let sign of [-1,1]){
            let x=depth*sign,lip=(depth+.089)*sign,normal=polar(1,a+sign*PI*.5,0)
            let low=P(t,0,x),high=P(v,0,x),r=low.clone(),s=high.clone()
            r.y=s.y=top
            face(low,high,s,r,body,0,.951,normal)
            let p=P(t,.043,lip),q=P(v-.004,.043,lip)
            face(p,q,P(v-.004,.546,lip),P(t,.546,lip),lintel,1,u(.832,.994),normal)
            face(p,P(t,.043,x),P(v,.043,x),q,clay,1,.952)
         }
      }
      box(f(0,top+.045,mid),3.894,.464,L+.084,lintel,a,1)
      box(f(0,top+.317,mid),3.954,.138,L+.067,cap,a,1)
      box(f(0,top+.432,mid),3.42,.147,L+.07,0x93ac56,a,3)
      for(let sign of [-1,1]){
         const turn=a+sign*PI*.5
         box(f(1.77*sign,top+.517,mid),.36,.342,L+.059,0xecc898,a)
         if(u()>.333){
            let m=mid+u(-2.317,2.76),width=u(2.317,4.118),length=u(2.048,5.493)
            trails.push([f(1.987*sign,top+.629,m),turn,width,length])
         }
      }
   }
}
