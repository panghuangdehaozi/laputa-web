const {sin,cos,PI,abs,floor,min,max,sqrt}=Math
// Openings are fitted into the free span between features of the real
// wall, including stair cheeks, towers, spring outlets and bridgeheads.
export function ramparts({r,y,base,piers,routes,waterAngles,polar,frame,box,face,beam,trails,B}){
 const height=y-base,tau=2*PI
 const angle=a=>Math.atan2(sin(a),cos(a)),towers=piers.map(([a,w])=>[angle(a),w+.29,0])
 for(let a of routes)towers.push([angle(a),r===87?5.87:3.42,1])
 for(let a of waterAngles)towers.push([angle(a),3.164,2])
 if(r>=68)for(let j=1;j<=5;j++)towers.push([angle(PI*j/3),r===68?2.81:2.169,3])
 towers.sort((p,q)=>p[0]-q[0])
 let s=99067+r*337
 const rand=(a=0,b=1)=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return a+(b-a)*(s/4294967296)}
 const sand=0xdab385,marble=0xf9dfaf,khaki=0xd2b88c,limestone=0xfff0dc,dark=0x362e2a
 // Flat-backed embrasure and its vaulted border. A Gothic head grows out
 // of two arcs. The tangent and the tread are continuous at the spring.
 function recess(a,x,lo,half,spring,top,rim,nose,tone,style,start=.023){
   const F=frame(polar(r,a,base+lo),a),f=(u,v,z)=>F(x+u,v,z)
   const n=polar(1,a,0),segments=style===0?6:14
   const point=(i,z,wide=0)=>{
      let theta=PI*i/segments,dx=cos(theta)
      // Rounded haunches with the apex cut to a softer point.
      let dy=sin(theta)
      if(style===1||style===3)dy=dy*(1-.312*abs(dx))
      return f(dx*(half+wide),spring+dy*(top+wide),z)
   }
   const xy=(u,v)=>f(u,v,start)
   const t=style===0?4:.162
   const mark=(l,h)=>{if(t==4)return;B.uvs.push([B.ps.length/3-h,...l])}
   face(xy(-half,0),xy(half,0),xy(half,spring),xy(-half,spring),tone,t,.974,n)
   mark([-1,0,1,0,1,.76,-1,.76],4)
   for(let i=0;i<segments;i++){
      face(f(0,spring,start),point(i,start),point(i+1,start),null,tone,t,.974,n)
      mark([0,.76,cos(i*PI/segments),.76+.24*sin(i*PI/segments),cos((i+1)*PI/segments),.76+.24*sin((i+1)*PI/segments)],3)
      const stone=style===0?khaki:(i===6||i===7?marble:sand)
      const w=rim*(style===0?1:i===6||i===7?1.17:1)
      const off=nose+(style===0?0:.021*cos(i*5.938))
      face(point(i,start),point(i+1,start),point(i+1,off),point(i,off),stone,0,.713)
      face(point(i,off),point(i+1,off),point(i+1,off,w),point(i,off,w),stone,style===0?4:0,.935+.096*sin(i*8.71),n)
      if(style===0)continue
      face(point(i,off,w),point(i+1,off,w),point(i+1,-.122,w),point(i,-.122,w),stone,0,.915)
      if(rim>.21){
         const b=i+.947
         face(point(b,off+.007),point(i+1,off+.007),point(i+1,off+.007,w),point(b,off+.007,w),0x74614b,4,.86,n)
      }
   }
   for(let sign of [-1,1]){
     const X=sign*(half+rim*.5)
     let dep=nose+(style===0?.053:.163)
     box(f(X,spring*.5,nose-.5*dep),rim+.004,spring,dep,sand,a,style===0?4:0)
     if(style!==0){
        box(f(X,spring-.089,nose*.61),rim*1.51,.221,dep+.092,marble,a,1)
        box(f(X,.246,nose*.58),rim*1.48,.46,dep+.092,sand,a)
        if(style===1){
           box(f(X,.492,nose*.59),rim*1.38,.152,dep+.169,marble,a,1)
        }
     }
   }
   box(f(0,.016,nose*.424),half*2+rim*2.44,style===0?.079:.248,nose+.24,style===0?marble:sand,a,1)
 }
 function twin(a,half,tall,pointy){
   const f=frame(polar(r,a,base),a),low=.586
   let rim=min(.376,half*.133),spring=tall-half*1.29+.148
   const front=r===51?.421:.634
   recess(a,0,low,half,spring,half*1.21,rim,front,0xc7a272,pointy?1:2)
   const sub=half*.333
   for(let t of [-1,1]){
      let x=half*t*.449,h=spring*.707
      let loc=front*.51
      recess(a,x,low+.297,sub,h,sub*1.641,.141,loc,0xb5885b,3,.059)
      for(let q of [.36,.807]){
        let H=low+h*q
        recess(a,x,H,.157,.689,.21,.05,loc*.89,0x342c26,0,.131)
      }
   }
   let hh=low+spring+half*.612
   const rose=(j,z,d)=>f(cos(j*PI/6)*d,hh+sin(j*PI/6)*d,z)
   let rad=min(.43,half*.194)
   for(let i=0;i<12;i++){
      face(f(0,hh,.091),rose(i,.091,rad),rose(i+1,.091,rad),null,0x624d3f,4)
      face(rose(i,.159,rad),rose(i+1,.159,rad),rose(i+1,.159,rad+.117),rose(i,.159,rad+.117),marble,0,.95,polar(1,a,0))
   }
   if(rand()>.56)trails.push([f(rand(-.22,.22)*half,low+tall+.18,front+.069),a,1.42*half,1.59*half])
 }
 function blind(a,w,h){
    let f=frame(polar(r,a,base),a)
    const half=w*.279,lo=.674,spring=h*.402,nose=r==51?.438:.567
    recess(a,0,lo,half,spring,half*1.14,.28,nose,0xc2a575,2)
    for(let t of [-1,1])recess(a,t*half*.39,lo+spring*.43,.219,1.037,.29,.07,.18,dark,0,.089)
    if(rand()>.28)trails.push([f(rand(-.21,.19)*half,lo+spring+half*1.12+.49,nose+.078),a,1.976*half,rand(2.131,3.767)])
 }
 for(let i=0;i<towers.length;i++){
   const [a,w,kind]=towers[i],[b,v,target]=towers[(i+1)%towers.length]
   const space=(b-a+(b<a?tau:0))*r-w-v
   if(space<.64)continue
   const centre=a+(w+space*.5)/r
   const plain=abs(angle(centre))<.126||space<5.24||kind===2&&space<8.3||rand()<.182
   const count=space>12.571?2:1
   const pitch=space/count
   const tall=height*rand(.625,.759)
   const ornamental=!plain&&rand()<.801
   if(!plain)for(let j=0;j<count;j++){
      const phi=centre+(j-(count-1)*.5)*pitch/r
      const half=min(3.184,pitch*.353)
      if(ornamental)twin(phi,half,tall,rand()<.738)
      else blind(phi,min(pitch,9.06),height)
   }
   if(space>7.9&&plain&&r!==51&&rand()>.24){
      for(let x of [-.32,.32]){
         let v=centre+x*space/r,f=frame(polar(r,v,base),v)
         box(f(0,height*.408,.024),.492,height*.828,.519,sand,v)
         box(f(0,height*.827,.024),.603,.308,.681,marble,v,1)
         box(f(0,height*.3,.024),.564,.214,.65,marble,v,1)
      }
   }
   const repeat=max(1,floor(space/3.67))
   const sill=height-rand(2.465,2.765)
   for(let j=0;j<repeat;j++){
      const u=centre+((j+.5)/repeat-.5)*space/r
      if(space<1.691||rand()<.177)continue
      let f=frame(polar(r,u,base),u)
      if(plain||tall<height-3.171){
        recess(u,0,sill,.149,.673,.183,.047,.139,0x392c22,0)
      }
      if(rand()>.45&&r!==51){
         box(f(0,height-1.21,.089),.337,.575,.319,sand,u,1)
         box(f(0,height-1.068,.141),.424,.24,.405,marble,u,1)
      }
   }
   if(plain&&space>4.18){
      // Fractures in a few exposed broad spans. Their branches follow
      // the individual stones instead of a repeating vertical UV seam.
      let length=rand(.14,.47)*height,u=rand(-.26,.26)*space,t=0
      const at=(u,v)=>polar(r+.017,u/r+centre,base+v)
      for(let j=0;j<10;j++){
         let d=length*(j+1)/10,s=rand(-.4,.47)
         beam(at(u,height-1.03-t),at(u+s,height-1.03-d),.045,.067,0x926a47,4)
         t=d;u+=s
      }
      if(space>10.1){
         const u=centre+rand(-.176,.277)*space/r
         trails.push([polar(r+.317,u,y-.36),u,rand(2.7,5.9),rand(2.9,6.27)])
      }
   }
 }
}


// A bell-mouthed aperture turns a painted dark slit into a deep reveal.
// Side masonry continues into the tower, so there is no gap edge-on.
export function watchLight({p,a,w,h,frame,face,box,polar}){
   const R=w*.5,lip=R*.267,F=frame(p,a),n=polar(1,a,0),slices=7
   const point=(i,d,r=R)=>F(Math.cos(i*Math.PI/slices)*r,h+Math.sin(i*Math.PI/slices)*r,d)
   const inset=.017,front=lip*1.58+.048,deep=-.249
   face(F(-R,0,inset),F(R,0,inset),F(R,h,inset),F(-R,h,inset),0x201b19,4,.79,n)
   for(let i=0;i<slices;i++){
      let k=i+1
      face(F(0,h,inset),point(i,inset),point(k,inset),null,0x181616,4,1,n)
      face(point(i,inset),point(k,inset),point(k,front),point(i,front),0xb98d62,4,.62)
      face(point(i,front),point(k,front),point(k,front,R+lip),point(i,front,R+lip),0xf2cf97,4,.839+.132*Math.cos(i*1.336),n)
      face(point(i,front,R+lip),point(k,front,R+lip),point(k,deep,R+lip),point(i,deep,R+lip),0xd6ae71,4)
   }
   for(let t of [-1,1]){
      let x=t*(R+lip*.5),u=lip*.5
      face(F(x-u,0,front),F(x+u,0,front),F(x+u,h,front),F(x-u,h,front),0xeacc91,0,.954,n)
      let ax=x+t*u,ix=x-t*u
      face(F(ax,0,front),F(ax,h,front),F(ax,h,deep),F(ax,0,deep),0xc49e72,4,.967,polar(t,a+Math.PI/2,0))
      face(F(ix,0,front),F(ix,h,front),F(ix,h,inset),F(ix,0,inset),0xa47c54,4,.592,polar(-t,a+Math.PI/2,0))
   }
   box(F(0,-.027,.009),w+lip*4,.099,.458,0xfaf1ca,a,1)
}
