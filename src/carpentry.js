import * as T from 'three'
const {PI:pi,cos,sin,sqrt,max,min,atan2}=Math
// Reliefs are part of the door leaves. Their shadows, projection and parallax
// come from the same lens and light as the stonework.
export function entry({f,a,s,box,face,beam}){
 const oak=5.77,latten=5.92,bronze=6.1,inlay=6.28
 const gold=0xdcb670,patina=0x699181
 const plank=(x,y,z,w,h,d,c,m)=>box(f(x,y,z),s*w,s*h,s*d,c,a,m)
 const dir=(x,y,z)=>new T.Vector3(x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)).normalize()
 const line=(u,v,w,c=gold,m=latten)=>beam(f(...u),f(...v),w*s,w*s,c,m)
 const metal=(x,y,z,r,d,col,m=latten,count=10)=>{
   for(let i=0;i<count;i++){
     let u=i*2*pi/count,v=(i+1)*2*pi/count
     let p=(t,r,h)=>f(x+r*cos(t),y+r*sin(t),z+h)
     face(p(u,r,0),p(v,r,0),p(v,r*.63,d*.87),p(u,r*.63,d*.87),col,m)
     face(p(u,.63*r,d*.87),p(v,.63*r,d*.87),f(x,y,z+d),null,col,m)
   }
 }
 const loop=(x,y,z,R,w,c,m,tilt=.14,n=30)=>{
    const point=(t,b)=>{
       let radius=R+w*cos(b)
       return f(x+radius*cos(t),y+radius*sin(t),z+w*sin(b)+radius*sin(t)*tilt)
    }
    for(let i=0;i<n;i++)for(let j=0;j<14;j++){
       let t=i*2*pi/n,u=(i+1)*2*pi/n,b=j*pi/7,e=(j+1)*pi/7
       face(point(t,b),point(u,b),point(u,e),point(t,e),c,m,1,dir(cos(.5*(b+e))*cos(.5*(t+u)),cos(.5*(b+e))*sin(.5*(t+u)),sin(.5*(b+e))))
    }
 }
 // Each leaf has a raised midrib, shaded enamel and a gilt bevel.
 const leaf=(x,y,X,Y,z,r,change=0)=>{
    const dx=X-x,dy=Y-y,t=r/Math.hypot(dx,dy)
    const pt=(a,b,h)=>f(x+a*dx-b*dy*t,y+a*dy+b*dx*t,z+h)
    const shape=[[0,0],[.32,-.86],[.62,-1],[1,0],[.62,1],[.32,.86]]
    for(let i=0;i<shape.length;i++){
       let a=shape[i],b=shape[(i+1)%shape.length]
       let p=([t,v],k,h)=>pt(.5+(t-.5)*k,v*k,h)
       face(p(a,1.,-.014),p(b,1.,-.014),p(b,.878,.008),p(a,.878,.008),gold,latten)
       face(p(a,.878,.008),p(b,.878,.008),p(b,.818,.011),p(a,.818,.011),gold,latten)
       face(p(a,.818,.011),p(b,.818,.011),pt(.527,0,.021),null,change?0x81c8a5:0x4eaa94,inlay)
    }
 }
 plank(0,3.761,5.367,3.42,5.281,.085,0x3e2722,oak)
 for(let side of [-1,1]){
   let x=side*.871
   for(let j=0;j<6;j++){
      let hue=[0xd7ae81,0xefba88,0xe3b686,0xf6bc8c,0xd8b081,0xeebb89][j]
      plank(side*(.158+j*.274),3.765,5.419,.266,5.279,.083,hue,oak)
   }
   for(let u of [.094,1.642]){
      plank(side*u,3.75,5.501,.132,5.244,.116,0xad7759,oak)
      plank(side*(u===.094?.14:1.598),3.75,5.561,.026,5.24,.034,patina,bronze)
      for(let j=0;j<13;j++)metal(u*side,1.284+j*.412,5.539,.034,.045,gold,latten,8)
   }
   for(let y of [1.235,1.936,4.873,6.216]){
      plank(x,y,5.477,1.446,.12,.105,0x956143,oak)
      plank(x,y-.048,5.528,1.446,.026,.021,0xc79651,latten)
   }
   for(let u of [.239,1.492]){
      plank(side*u,3.41,5.477,.037,2.803,.052,0xc89d65,latten)
      plank(side*u,5.547,5.477,.037,1.071,.052,patina,bronze)
   }
   for(let y of [1.512,2.429,5.213,5.916]){
      // Tapered straps and individual hammered pins.
      const x=side*1.302
      plank(x,y,5.551,.878,.104,.173,0x538979,bronze)
      for(let w of [-.039,.039])plank(x,y+w,5.64,.84,.009,.01,0xeece8a,latten)
      for(let u of [.921,1.094,1.467,1.633])metal(side*u,y,5.631,.026,.023,gold)
      metal(side*.849,y,5.457,.11,.18,patina,bronze)
      metal(side*.849,y,5.638,.057,.034,0xe2bc78)
   }
   let ox=side*.411,y=2.689
   // A pin through a ring, below the small turquoise clasp.
   metal(ox,y+.063,5.455,.213,.102,0x476557,bronze,12)
   loop(ox,y+.063,5.565,.159,.016,gold,latten,.006,24)
   metal(ox,y+.079,5.556,.094,.057,0x59b4ba,inlay,12)
   for(let j of [-1,1]){
      metal(ox+j*.143,y+.063,5.558,.03,.032,gold)
      plank(ox+j*.035,y-.017,5.601,.027,.091,.194,0xb9894f,latten)
   }
   metal(ox,y-.013,5.661,.068,.059,0xf3c47c)
   loop(ox,y-.174,5.66,.16,.03,0xffce83,latten,-.178,42)
   // A small botanical marquetry panel on each side, opening towards
   // the blue centre. The two boughs echo the branching of the garden oak.
   const knots=[[.28,3.089],[.606,3.27],[.89,3.58],[.98,3.99],[.864,4.388]]
   for(let j=1;j<knots.length;j++){
      let [x0,y0]=knots[j-1],[x1,y1]=knots[j]
      line([side*x0,y0,5.468],[side*x1,y1,5.468],.021,gold)
   }
   for(let [x,y,X,Y,R] of [[.43,3.17,.361,3.619,.071],[.594,3.271,1.104,3.229,.077],[.735,3.418,1.314,3.543,.112],[.854,3.54,.573,3.993,.093],[.941,3.814,1.372,4.083,.084],[.959,4.031,.532,4.266,.084],[.934,4.155,1.19,4.544,.078],[.897,4.32,.716,4.689,.073]]){
      leaf(side*x,y,side*X,Y,5.465,R,Y>4.?1:0)
   }
   for(let [x,y] of [[.46,3.935],[1.281,4.314],[.557,4.516],[1.217,3.172]])metal(side*x,y,5.46,.042,.034,0xe6be78)
   for(let x of [.382,.682,.982,1.282]){
      leaf(side*x,1.315,side*x,1.836,5.465,.083)
   }
 }
}
