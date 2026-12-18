export const ashlar=`
vec3 limestoneWall(vec3 c,vec3 p,vec2 uv,vec3 n,vec3 brick,float foot,float variation){
 float height=clamp((p.y+21.)*.021,.05,1.);
 // The washes run down the wall, independently of the bond in the ashlar.
 // World-space terms take over at the UV seam of each round drum.
 vec2 plane=vec2(p.x*.756-p.z*.657,p.y);
 vec2 cloud=vec2(.79*p.x-.648*p.z,p.y+.241*p.z);
 float d=distance(eye,p);
 float band=noise(plane*vec2(.661,.171)+p.z*.293);
 float warm=noise(cloud*.123);
 vec3 lime=nacre(uv*.276+brick.rb*.055);
 float blot=noise(uv*vec2(.73,1.18)+.28*lime.gb);
 float join=smoothstep(.201,.683,brick.g);
 float tint=.47*blot+.203*warm+.33*lime.g;
 vec3 fur=mix(vec3(.735,.781,.756),vec3(1.,.977,.877),tint);
 vec3 baked=mix(vec3(.784,.661,.542),vec3(1.044,1.012,.984),.632*join+.348*brick.r);
 vec3 wall=c*fur*baked*(.918+.297*lime.g);
 wall*=.89+.192*noise(uv*.31)+.083*band;
 float scour=.137*foot+.15*(1.-join)+.537*band+.267*(1.-warm)+.12*(1.-lime.r);
 float wet=smoothstep(.587,.86,scour);
 if(d<97.){
    float brush=noise(uv*vec2(9.6,5.1)+.39*brick.rg);
    vec3 sketch=nacre(uv.yx*vec2(.716,.895)+.127*lime.rg+.38);
    float crumble=clamp(.47*sketch.g+.331*brush+.196*lime.r,0.,1.);
    float powder=noise(uv*vec2(5.696,1.236)+.47*brick.gr);
    float dust=smoothstep(.621,.959,.443*lime.g+.347*crumble+.153*powder+.09*blot);
    float close=1.-smoothstep(36.,97.,d);
    wall*=1.+close*(.253*(crumble-.642)+.103*(powder-.49)+.039*(brush-.62));
    wall+=close*vec3(.104,.092,.064)*dust;
    wet=mix(wet,smoothstep(.601,.866,scour+.218*(powder-.443)+.26*(brush-.464)),close);
 }
 vec3 lichen=pillow(uv*.37+.096*lime.gb);
 vec3 green=lichen*mix(vec3(.673,.692,.711),vec3(.998,.91,.576),warm);
 wall=mix(wall,green,.693*wet);
 wall*=mix(vec3(.84,.847,.834),vec3(1.043,1.031,1.024),smoothstep(.08,.43,height));
 return wall;
}
vec3 plasterWash(vec3 c,vec3 p,vec2 uv,vec3 n,float foot,float land){
  vec3 chip=nacre(uv*.438+vec2(.16,.23));
  float brook=noise(vec2(.613*p.x-.721*p.z,p.y*.16)*1.37);
  float fibre=noise(uv*vec2(4.39,.923)+.33*chip.gr);
  float stain=.281*chip.r+.318*fibre+.421*brook;
  float salt=smoothstep(.617,.902,.156*land+.39*brook+.356*fibre+.117*(1.-chip.r)+.213*foot);
  vec3 plaster=c*(.782+.271*chip+.107*(fibre-.441));
  plaster*=mix(vec3(.91,.853,.784),vec3(1.041,1.,.946),stain);
  vec3 green=pillow(uv*.637+.037*chip.rg);
  return mix(plaster,green*vec3(.738,.698,.639),salt*.622);
}`
const {sin,cos,PI:pi,abs,sqrt,floor}=Math
// Rings of raised joints divide the cupola into separate hammered sheets.
export function cupola({frame,beam,lathe,ring,face,box},p,r,h){
 const f=frame(p)
 let tone=sin(p.x*.52+p.z*.18+p.y)
 let c=tone<-.642?0x668277:tone>.247?0xc3a865:0xd3b584
 let brassy=tone<-.642?0x729684:0xe7c58a
 let n=r<1.53?8:r>2.72?14:12
 let high=.773+.079*tone,shape=[]
 for(let i=0;i<=10;i++){
   let t=i*pi*.05
   shape.push([r*cos(t),.123+sin(t)*r*high,i<2?.804:1])
 }
 lathe(f(0,h,0),shape,tone<-.642?0x96bcac:tone>.43?0xf5cd96:0xe8d7ab,1,n*2)
 for(let i=0;i<n;i++){
    let a=i*pi*2/n
    const line=(t,delta)=>f(sin(a)*(r+delta)*cos(t),h+.123+sin(t)*(r*high+delta),cos(a)*(r+delta)*cos(t))
    let q=line(.083,.003)
    for(let j=1;j<=9;j++){
       let v=line(pi*.05*j,.006)
       beam(q,v,.027+.017*r,.037+.017*r,i%3===1?brassy:c,4)
       q=v
    }
 }
 const top=h+.122+r*high
 lathe(f(0,top,0),[[r*.171,-.033,.66],[r*.161,.052],[r*.116,.073],[r*.067,.186],[.042,.289],[0,.317]],brassy,3.89,n)
 ring(f(0,h+.089,0),r*.993,.128,.154,c,4,n*2)
 ring(f(0,h+.058,0),r*1.017,.091,.056,0xcda46d,3.89,n*2)
 for(let i=0;i<n;i++){
    let a=i*pi*2/n
    let q=f(sin(a)*r*1.031,h-.309,cos(a)*r*1.031)
    box(q,.172,.321,.216,0xe3c191,a,1)
 }
}
// Archivolt and central stone of a processional gate. Each stone has its
// own lip, return and depth. The paving motif recurs in blue ceramic.
export function gatehouse({frame,face,beam,box,leaf,trails,polar},f,a){
 const base=0xeed09d,sand=0xba8e54,ivory=0xffedc1,slate=0x437177
 const r=8.09*.416,b=8.09-2*r,th=.62
 const spring=7.92-r-1.25*th
 const n=18
 for(let sign of [1,-1]){
   function at(t,radius,z){return f(cos(t)*radius,spring+sin(t)*radius,z*sign)}
   for(let i=0;i<n;i++){
      const l=(i+.019)*pi/n,u=(i+.979)*pi/n
      let z=1.227+.063*cos(i*38.21+a),m=i%3===0?3.66:1
      for(let [lo,hi,d,c] of [[r-.087,r+.056,z+.084,ivory],[r+.055,r+.566,z,base],[r+.565,r+.692,z+.037,0xeac99b]]){
        const pt=(t,v,d)=>at(t,v,d)
        face(pt(l,lo,d),pt(l,hi,d),pt(u,hi,d),pt(u,lo,d),c,m,.922+.059*sin(i*174.2),polar(sign,a,0))
        face(pt(l,lo,1.081),pt(l,lo,d),pt(u,lo,d),pt(u,lo,1.081),c,m,.727)
        face(pt(l,hi,d),pt(l,hi,1.081),pt(u,hi,1.081),pt(u,hi,d),c,m,.842)
        for(let t of [l,u])face(pt(t,lo,d),pt(t,lo,1.081),pt(t,hi,1.081),pt(t,hi,d),c,m,.768)
      }
   }
   for(let i=0;i<n;i++){
      let t=pi*(i+.5)/n
      const v=at(t,r+.364,1.339)
      const plate=(dt,dr,z)=>at(t+dt,r+.364+dr,z)
      face(plate(0,-.082,1.31),plate(.028,0,1.31),plate(0,.112,1.31),plate(-.028,0,1.31),i%2?slate:sand,4,1,polar(sign,a,0))
   }
   const y=spring+r+.074
   const dx=(x,u,z)=>f(x,y+u,(z+.112)*sign)
   box(dx(0,.264,1.13),1.024,1.136,.413,ivory,a,3.61)
   box(dx(0,.822,1.16),1.173,.178,.491,base,a,1)
   const med=(t,r,z)=>dx(cos(t)*r,sin(t)*r+.226,z)
   for(let i=0;i<24;i++){
      let t=pi*i/12,u=t+pi/12
      for(let [inner,outer,d0,d1,c,m] of [[.367,.442,1.376,1.342,base,3.66],[.311,.367,1.411,1.376,sand,3.89],[0,.311,1.416,1.41,slate,4]]){
        face(med(t,inner,d0),med(t,outer,d1),med(u,outer,d1),med(u,inner,d0),c,m,1,polar(sign,a,0))
      }
      if(i%2===0)face(med(t,.062,1.454),med(t-.227,.146,1.427),med(t,.296,1.421),med(t+.227,.146,1.427),0xffcd68,3.89,1,polar(sign,a,0))
   }
   for(let side of [-1,1]){
      const x=side*3.702
      for(let [y,w,h,d,c] of [[.204,1.148,.377,1.457,sand],[.984,.952,.136,1.39,ivory],[spring-.318,1.006,.122,1.428,sand],[spring+.029,1.207,.261,1.56,ivory]]){
        box(f(x,y,sign*1.148),w,h,2*(d-1.148),c,a,3.61)
      }
      const steps=11
      for(let i=0;i<steps;i++){
         let x=side*(.562+.281*i)
         box(f(x,7.759,1.308*sign),.173,.224,.249,ivory,a,1)
      }
      if(sign>0){
        const foliage=f(2.974*side,8.171,1.413)
        leaf(foliage,1.759,.679,.68,a)
        trails.push([foliage,a,2.133,2.34+side*.813])
      }
   }
 }
 box(f(0,7.992,0),8.288,.223,2.794,base,a,1)
 box(f(0,8.161,0),8.341,.139,2.902,ivory,a,1)
}
