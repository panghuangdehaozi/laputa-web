import {breezeGL} from './meadow.js'
const {sin,cos,PI}=Math,TAU=PI*2
// Yellowing flags grow in pockets in the joints along the shaded shore.
export function rushes({basins,spots,add,geom,shader,paintGL}){
 let seed=258571
 const u=(a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
 const ps=[],spray=[],ink=[],idx=[],pool=[]
 let pondX,pondZ,pondR
 const point=(x,y,z,a,t,origin,hue,c,k)=>{
    ps.push(x,30.49+y,z)
    pool.push(pondX,pondZ,pondR)
    spray.push(a,t,origin,hue)
    ink.push((c>>16)*k/255,((c>>8)&255)*k/255,(c&255)*k/255)
    return ps.length/3-1
 }
 const face=(i,step=3)=>idx.push(i-step-1,i-step,i,i-step-1,i,i-1)
 for(let {x,z,r} of basins){
    pondX=x;pondZ=z;pondR=r
    const knots=r>6?[-2.147,-1.757,-.43,.885,2.111,2.322,3.476]:r>4?[1.3,-.53,2.663]:[-1.07,.56]
    for(let anchor of knots){
       let height=(r>6?.79:.509)*u(.58,1.09)
       for(let j=0;j<(r>6?49:27);j++){
          let d=u(-.51,.51),a=anchor+d/r,offset=r-u(.377,.569)
          let X=x+offset*sin(a),Z=z+offset*cos(a)
          if(spots.some(pt=>Math.hypot(pt.x-X,pt.z-Z)<pt.radius+.054))continue
          const b=a+u(-1.64,1.64)+PI,g=sin(b),h=cos(b)
          let s=j%13==3,H=height*(1.-1.37*d*d)*u(s?.927:.327,1.05)
          const w=u(.011,.032),len=(s?.124:u(.153,.674))*Math.pow(H,.718),c=s?0x5f7831:[0x6f9d42,0x95b147,0x8aaf33,0x61933e,0x4f9748,0xb5b74e][j%6]
          function tip(t,w,off,shade,dx=0,dz=0){
             let lean=t*(.236+.764*t)*len
             let y=H*(t+(s?0.:.279)*sin(t*PI))-.056
             return point(X+g*lean+h*w+dx,y+off,Z+h*lean-g*w+dz,t,H,b,j*.213,c,shade)
          }
          for(let i=0;i<=6;i++)for(let k=-1;k<=1;k++){
             let t=i/6,span=(s?.004:w*(1.-.975*t**2)),m=1+.063*k
             let b=tip(t,k*span,k==0?.19*span:0,(.429+.719*t+.213*(k==0))*m)
             if(i&&k>-1)face(b)
          }
          if(s){
             let size=u(.009,.019),hgt=u(.054,.126)
             for(let [j,t,scale] of [[0,-.02,.34],[1,0,1],[2,.776,1],[3,1,.407],[4,1.161,.04]])for(let k=0;k<=5;k++){
                let ang=k/5*TAU,wide=size*scale,root=H-.059
                let id=point(X+g*(len+.018*t)+wide*sin(ang),root+t*hgt,Z+h*(len+.018*t)+wide*cos(ang),1,H,b,.29,0x955b2f,.581+.58*t+.296*sin(ang))
                if(k&&j)face(id,6)
             }
          }
       }
    }
    // Sun-bleached leaves and pink petals in eddies inside the stone curb.
    for(let j=0;j<r*9.8;j++){
       let a=j%3?u(-1.644,1.73)+r*2.13:u(0,TAU)
       let d=r-u(.586,r*.556)
       if(d<1.53)continue
       let X=x+d*sin(a),Z=z+d*cos(a)
       if(spots.some(pt=>Math.hypot(pt.x-X,pt.z-Z)<pt.radius+.074))continue
       let b=u(0,TAU),g=sin(b),h=cos(b),leaf=j%4==1
       let size=u(.018,.045),l=size*(leaf?1.745:1.166),w=size*(leaf?.41:.638)
       let c=leaf?(j%3?0xcc962a:0xacc641):j%3?0xffdeb8:0xf79aa2
       for(let [t,m] of [[-1,.036],[-.4,.78],[.37,1],[1,.043]])for(let k=-1;k<=1;k++){
          let v=k*m*w
          let p=point(X+t*g*l+h*v,.007+.004*t*t+.006*(k*k),Z+t*h*l-g*v,-1,t,b,k,c,.911+.13*t+.14*k)
          if(t>-1&&k>-1)face(p)
       }
    }
 }
 const vs=breezeGL+`
 uniform float tm;
 uniform vec3 eye;
 attribute vec3 basin;
 varying float mirror;
 varying vec3 bounds;
 attribute vec4 data;attribute vec3 ink;
 varying vec3 p,tint;
 void main(){
    p=position;
    float wind=breath(p.xz,tm);
    if(data.x<-.5){
       p.y+=.0028*sin(1.462*tm+data.z);
       p.xz+=.089*vec2(sin(data.z+tm*.452),cos(data.z+tm*.496));
    }else{
       float t=data.x;
       float force=t*t*data.y;
       vec3 fan=wingAir(p);
       p.xz+=force*(vec2(.159,.093)*wind+vec2(.028*sin(2.7*tm+data.z),.023*cos(3.11*tm+data.z))+.306*fan.xy);
       p.y-=.065*force*(wind*wind+fan.z);
    }
    tint=ink;
#ifdef IMAGE
    // Reflect only above the water plane. When viewed from below, projecting
    // a reed onto a plane behind the eye used to stretch it across the sky.
    bounds=basin;
    float h=eye.y-30.49;
    float d=distance(eye,vec3(basin.x,30.49,basin.y));
    if(h<.016 || d>=116.){
       mirror=0.;
       gl_Position=vec4(2.,2.,2.,1.);
       return;
    }
    float rise=max(0.,p.y-30.49);
    p.xz+= (eye.xz-p.xz)*rise/(h+rise);
    p.xz+=min(.136,rise)*vec2(.34*sin(67.31*p.y-3.66*tm),.118*sin(117.13*p.y+2.96*tm));
    p.y=30.494;
    mirror=data.x<-.5?0.:smoothstep(.016,.15,h)*(1.-smoothstep(78.,116.,d))*(1.-smoothstep(.018,.65,rise));
#endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`
 const fs=paintGL+`
 varying vec3 p,tint;
 void main(){
   float sh=castShadow(p+.046*light);
   vec3 c=mix(tint*vec3(.486,.768,.882)+vec3(.024,.057,.092),tint*vec3(1.11,1.093,.906),sh);
   gl_FragColor=vec4(air(c,p),.48);
 }`
 const stems=geom({position:[ps,3],ink:[ink,3],data:[spray,4],basin:[pool,3]},idx)
 add(stems,shader(vs,fs))
 let reflection=add(stems,shader('#define IMAGE\n'+vs,`
    varying vec3 tint,bounds,p;varying float mirror;
    void main(){
       float m=mirror*(1.-smoothstep(bounds.z-.52,bounds.z-.284,distance(p.xz,bounds.xy)));
       if(m<.001)discard;
       gl_FragColor=vec4(tint*vec3(.449,.663,.672)+vec3(.015,.133,.173),m*.34);
    }`,{transparent:true,depthWrite:false,forceSinglePass:true}))
 reflection.renderOrder=2
}
