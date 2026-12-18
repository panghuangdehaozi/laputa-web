import * as T from 'three'
const tau=Math.PI*2
export const springGL=`
const float spokes=6.2831853/9.;
float throwRadius(float r){return .35+.423*r+.358*min(1.,r/3.3);}
float current(float a,float r){return 2.963+.688*(r-3.3)+.281*cos(4.*a);}
vec2 outlet(float a){return vec2(sin(a),cos(a));}
vec2 drift(float a,float r,float e){
  float phase=sin(2.741*a+7.16*r+1.94*e);
  vec2 n=outlet(a);
  return n*(.031*phase+.028*cos(a*8.+e*.95))+
    vec2(.018,.006)*sin(.773*e+1.37*r)+.015*vec2(cos(.93*e+4.92*a),sin(1.892*e+7.*a));
}
vec2 impact(float a,float r,float e){return throwRadius(r)*outlet(a)+drift(a,r,e);}
`
const streamVS=springGL+`
uniform float tm;
attribute vec4 home;
varying vec3 p,n;varying vec4 spray;
void main(){
 float r=home.z,a=home.w;
 float t=position.x,phi=position.y,k=position.z;
 vec2 direction=outlet(a),side=vec2(direction.y,-direction.x);
 float b=current(a,r);
 float span=throwRadius(r)-.346,h=b+2.094;
 float speed=1./sqrt(.204*h);
 float tick=t-speed*tm;
 float key=54.*tick+7.118*a;
 float hum=sin(key)*.636+.479*cos(1.52*key+2.6);
 float width=(.033+.005*sin(a*3.))*(1.+hum*(.083+.314*t));
 float dy=b-2.*h*t;
 float stretch=length(vec2(span,dy));
 vec3 tangent=vec3(direction.x*span,dy,direction.y*span)/stretch;
 vec3 X=vec3(side.x,0.,side.y),Y=cross(tangent,X);
 n=X*cos(phi)+Y*sin(phi);
 vec2 track=home.xy+direction*(.346+span*t)+t*drift(a,r,tm+(1.-t)/speed);
 track+=t*t*(.01*hum*side+.008*direction*cos(key*.743));
 p=vec3(track.x,32.586+t*(b-h*t),track.y);
 if(k>0.){
    p+=t*(X*(.061*sin(k*4.+a)+.018*sin(key*.442+4.*k))+
           Y*(.046*cos(k*4.+11.*a)+.021*cos(key*.496+k)));
    width*=.379;
 }else{
    width*=clamp(sqrt(3.52/stretch),.74,1.24);
 }
 p+=width*n;
 spray=vec4(t,phi*.159155,tick*6.51+a*29.+k*4.,k);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
const streamFS=`
 varying vec3 p,n;varying vec4 spray;
 void main(){
    float t=spray.x;
    float dist=distance(p,eye);
    vec3 N=normalize(n);
    vec3 view=normalize(eye-p);
    float sh=castShadow(p);
    float u=noise(vec2(spray.y*3.8,spray.z*1.4));
    float v=noise(vec2(spray.y*13.1+.47*u,spray.z*3.91));
    float frag=noise(vec2(spray.y*2.33+spray.w*.6,spray.z*3.51));
    float surface=abs(dot(N,view));
    float rim=pow(1.-surface,1.73);
    float sky=smoothstep(-.69,.312,reflect(-view,N).y+.736*(u-.5));
    float mist=smoothstep(.443,1.,t)*smoothstep(.21,.746,v);
    float spark=smoothstep(.59,.923,.47*u+.53*v+.324*rim+.221*mist);
    float strength=.49+.393*rim+.167*v+.316*spark;
    strength*=smoothstep((spray.w>.25?.36:-.25)+.37*t,.586+.41*t,frag+.198*rim+.281*(1.-t));
    if(spray.w>.25)strength*=smoothstep(.06,.658,t)*.816;
    vec3 wall=mix(vec3(.268,.623,.691),vec3(.793,.935,.968),.781*sky+.172*rim);
    vec3 col=mix(wall,vec3(1.161,1.143,1.08),clamp(.796*spark+.312*rim+.25*mist,.0,1.));
    col*=mix(vec3(.693,.872,.979),vec3(1.07,1.06,1.03),sh);
    gl_FragColor=vec4(air(col,p),strength*(1.-smoothstep(53.,165.,dist)));
 }`
const dropsVS=springGL+`
attribute vec4 home,pace;
uniform float tm;
varying vec3 pt;
varying vec2 v;
varying float op;
void main(){
 float a=home.w,r=home.z;
 float t;
 float size=pace.z;
 vec2 centre=home.xy;
 vec2 ux=outlet(a);
 vec3 velocity;
 float visible=1.;
 if(pace.w>.5){
    // Flicks that carry along the sides after the crest.
    float b=current(a,r),h=b+2.094;
    float speed=1./sqrt(.204*h);
    t=fract(pace.x+speed*tm);
    float width=throwRadius(r)-.346;
    centre+=ux*(.346+t*width)+t*drift(a,r,tm+(1.-t)/speed);
    float k=.098*sin(7.416*pace.y)*t;
    centre+=t*t*vec2(.26*sin(pace.y+a),.173*cos(2.89*pace.y));
    float dy=t*(b-t*h);
    pt=vec3(centre.x,32.586+dy+k,centre.y);
    velocity=vec3(width*ux.x,b-2.*h*t,width*ux.y)*speed;
    visible=smoothstep(.218,.573,t);
    size*=.812+.73*t;
 }else{
    float h=.049+.227*pace.w;
    float span=.901*sqrt(h);
    t=fract(pace.x+tm/span);
    centre+=impact(a,r,tm-t*span);
    vec2 run=(.232+.37*pace.w)*outlet(pace.y)+ux*.121;
    centre+=t*run;
    pt=vec3(centre.x,30.499+4.*t*(1.-t)*h,centre.y);
    velocity=vec3(run.x,(1.-2.*t)*h*4.,run.y)/span;
    visible=(1.-smoothstep(.74,1.,t));
 }
 vec4 cur=viewMatrix*vec4(pt,1.);
 vec2 tangent=(mat3(viewMatrix)*velocity).xy;
 float speed=length(tangent);
 tangent/=max(.001,speed);
 vec2 normal=vec2(tangent.y,-tangent.x);
 v=position.xy;
 cur.xy+=normal*v.x*size+tangent*v.y*(size+.0039*speed);
 op=visible*(1.-smoothstep(17.,49.,-cur.z));
 gl_Position=projectionMatrix*cur;
}`
const dropsFS=`
 varying vec3 pt;
 varying vec2 v;
 varying float op;
 void main(){
    float m=length(v);
    float shine=1.-smoothstep(.021,.561,distance(v,vec2(-.27,.347)));
    float k=op*(1.-smoothstep(.646,1.,m));
    vec3 col=mix(vec3(.615,.892,.98),vec3(1.221,1.208,1.12),.796*m+.831*shine);
    gl_FragColor=vec4(air(col,pt),k*(.592+.375*m+.23*shine));
 }`
export function fountainWaters({add,geom,basins,shader,paintGL}){
 const tubes=shader(streamVS,paintGL+streamFS,{transparent:true,forceSinglePass:true,side:T.FrontSide,depthWrite:false})
 const drops=shader(dropsVS,paintGL+dropsFS,{transparent:true,forceSinglePass:true,depthWrite:false})
 let seed=8266
 function u(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let {x,z,r} of basins){
    if(r>=6)continue
    const pts=[],home=[],idx=[],ps=[],where=[],pace=[],index=[]
    for(let a=0;a<9;a++){
       let angle=a*tau/9
       for(let k=0;k<3;k++){
          let M=k===0?8:4,S=k===0?48:34
          for(let i=0;i<=S;i++)for(let j=0;j<=M;j++){
             let pos=pts.length/3
             pts.push(i/S,j*tau/M,k);home.push(x,z,r,angle)
             if(i&&j){
                let b=pos-M-1
                idx.push(b-1,b,pos,b-1,pos,pos-1)
             }
          }
       }
       for(let i=0;i<87;i++){
          let offset=ps.length/3,t=u(),phi=u()*tau,d=.0056+.014*u()**1.827,w=i<34?u()*.496:1.
          for(let [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
             ps.push(dx,dy,0);where.push(x,z,r,angle);pace.push(t,phi,d,w)
          }
          index.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
       }
    }
    const make=(attrs,index,mat,order)=>{
       let g=geom(attrs,index)
       g.boundingSphere=new T.Sphere(new T.Vector3(x,31.844,z),4.167)
       const obj=add(g,mat)
       obj.renderOrder=order
    }
    make({position:[pts,3],home:[home,4]},idx,tubes,4)
    make({position:[ps,3],home:[where,4],pace:[pace,4]},index,drops,5)
 }
}
