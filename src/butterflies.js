import * as T from 'three'
import {windGL} from './meadow.js'
// Shared with every flower, including the extra sway under a passing wing.
// This gives the feet a point of contact that follows a real moving blossom.
export const flowerFlex=`
 vec3 flowerStem(vec4 anchor,vec4 curve,float t,vec2 zAxis,vec2 xAxis,
                 out vec2 breeze,out float drift,out float knot,out float wind){
   vec3 p=anchor.xyz;
   float h=anchor.w,seed=curve.z;
   vec2 foot=p.xz;
   vec2 offset=foot-eye.xz;
   float push=walking*(1.-smoothstep(.1,.406,length(offset)));
   wind=breath(foot,tm-h*.216);
   knot=tm*(2.7+.64*seed)+foot.x*.53+seed*5.44;
   drift=sin(1.7*tm-dot(foot,vec2(.63,.24))+.979*seed);
   float high=.079+.374*wind+.041*drift;
   breeze=vec2(high,high*.79+.027*cos(knot)+.027*drift);
   breeze+=vec2(.089,-.081)*sin(knot)*wind;
   breeze+=push*.75*offset/(length(offset)+.017);
   vec3 wash=wingAir(p),stepPush=footAir(p);
   breeze+=.548*wash.xy+.712*stepPush.xy;
   push=min(push+.39*wash.z+stepPush.z,1.);
   // Only stems in the narrow ray to the face yield to a low camera.
   // Estimate the final blossom once for the whole plant, so stem,
   // calyx, petals and any resting butterfly move as one.
   float leanAside=0.;
   if(pilotSight.w>1.5&&distance(eye,anchor.xyz)<2.72&&eye.y<anchor.y+h+.42){
      vec3 axis=pilotSight.xyz+vec3(0.,.296,0.)-eye;
      vec2 tip=foot+h*(breeze+zAxis*curve.y);
      vec3 bud=vec3(tip.x,anchor.y+h*.985,tip.y);
      float u=clamp(dot(bud-eye,axis)/max(.001,dot(axis,axis)),0.,1.);
      vec3 delta=bud-(eye+u*axis);
      float radius=length(delta);
      float above=1.-smoothstep(.14,.46,max(0.,eye.y-bud.y));
      float clearing=(1.-smoothstep(.093,.394,radius))*above;
      clearing*=1.-smoothstep(1.734,2.719,distance(eye,anchor.xyz));
      vec2 right=vec2(-axis.z,axis.x)/max(.001,length(axis.xz));
      float side=dot(delta.xz,right);
      breeze+=right*clamp(side*28.+.16*sin(seed*31.),-1.,1.)*.416*clearing;
      leanAside=clearing;
   }
   vec2 bend=breeze*t*t+zAxis*curve.y*(1.31*t-.31*t*t)+xAxis*.073*t*(1.-t);
   p.xz+=h*bend;
   p.y+=h*(t-.172*t*min(1.99,dot(bend,bend))-push*.49*t*t)*(1.-.647*leanAside*t);

   return p;
 }
`
const vertex=`
uniform float tm,walking;
uniform vec3 eye;
attribute vec4 fromStem,fromHabit,toStem,toHabit,migrant;
attribute vec2 paint;
varying vec3 pt,wing;
varying vec2 pigment;
`+windGL+flowerFlex+`
vec3 summit(vec4 stem,vec4 habit){
  vec2 z=vec2(sin(habit.x),cos(habit.x));
  float a,b,c;vec2 v;
  return flowerStem(stem,habit,1.,z,vec2(z.y,-z.x),v,a,b,c)+vec3(0.,.008+habit.w*.196,0.);
}
void main(){
  float phase=migrant.z;
  float t=tm/migrant.y+phase;
  float u=fract(t);
  float outwards=1.-step(.5,u);
  float call=fract(u*2.);
  float travel=smoothstep(.057,.814,call);
  float slide=mix(1.-travel,travel,outwards);
  float lift=sin(3.14159265*travel);
  float busy=smoothstep(.006,.418,lift);
  vec3 A=summit(fromStem,fromHabit),B=summit(toStem,toHabit);
  vec3 pos=mix(A,B,slide);
  vec2 direction=normalize(B.xz-A.xz+.0001);
  float curl=tm*(1.83+phase*.4)+phase*18.;
  float s=sin(curl);
  float across=sin(t*6.283185+.1);
  vec2 tangent=vec2(direction.y,-direction.x);
  pos.xz+=tangent*lift*(.628*across+.161*s)+direction*.149*lift*cos(curl*.73);
  pos.y+=lift*(.837+.257*sin(phase*79.)+.19*s+.097*sin(2.36*curl));
  pos.y+=busy*.046*sin(6.23*tm+phase*131.);
  // If the explorer leans close, the butterfly leaves the flower briefly.
  vec3 guest=pilotSight.w>1.5?pilotSight.xyz+vec3(0.,.457,0.):eye;
  vec2 away=pos.xz-guest.xz;
  float startle=(1.-smoothstep(.172,1.018,length(away)))*(1.-smoothstep(1.04,2.81,guest.y-30.));
  vec3 wash=wingAir(pos);
  pos+=vec3(wash.x,wash.z*.78,wash.y)*.79;
  pos.xz+=startle*away/(.04+length(away))*.294;
  pos.y+=startle*(.324+.088*s);
  busy=max(busy,max(startle,wash.z));
  float angle=atan(direction.x,direction.y)+3.14159265*(smoothstep(.407,.509,u)+smoothstep(.907,1.009,u));
  angle+=.551*busy*cos(curl)+.318*sin(t*16.36);
  float bank=busy*(.33*s-.36*across);
  float sweep=busy*(.128+.796*sin((23.17+phase*8.34)*tm+phase*373.+1.53*s-.462*abs(position.x)));
  sweep+=(1.-busy)*(.873+.374*cos(tm*4.16+61.*phase));
  vec3 q=position;
  if(paint.x>=0.){
    q.y+=abs(q.x)*sin(sweep);
    q.x*=cos(sweep);
  }
  q.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*q.xy;
  q.xz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*q.xz;
  pt=pos+migrant.x*q;
  gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
  wing=vec3(paint,abs(position.x));
  pigment=vec2(migrant.w,.5+.5*cos(sweep+bank*sign(position.x)));
}`
const fragment=`
 varying vec3 pt,wing;
 varying vec2 pigment;
 void main(){
    float sun=castShadow(pt+.077*light);
    vec3 ink=vec3(.091,.075,.104);
    vec3 c=ink;
    if(wing.x>=0.){
       float edge=clamp(wing.x,0.,1.);
       float zone=fract(wing.y);
       float d=wing.z;
       float fold=abs(fract(zone*9.73)-.5);
       float vein=1.-smoothstep(.012,.067+fwidth(fold),fold);
       float pearl=1.-smoothstep(.076,.223,length(vec2(fold,6.9*(edge-.878))));
       float rim=smoothstep(.759,.961,edge+.047*sin(zone*26.87));
       if(pigment.x<.5)c=mix(vec3(.254,.367,.576),vec3(.428,.906,1.018),pigment.y*1.146);
       else if(pigment.x<1.5)c=mix(vec3(1.,.469,.114),vec3(1.06,.869,.284),pigment.y);
       else {c=vec3(1.034,1.,.849);rim*=.241+.644*smoothstep(.54,1.,d);}
       c=mix(c,ink,.241*vein+.19*(1.-pigment.y));
       c=mix(c,ink,rim);
       c=mix(c,vec3(1.,.959,.81),pearl);
       c=mix(ink,c,smoothstep(.0,.231,d));
    }
    c*=mix(vec3(.741,.819,.97),vec3(1.086,1.045,.977),sun);
    gl_FragColor=vec4(air(c,pt),.21);
 }`
export function nectar({shader,add,paintGL,fieldBeds},flowers){
 const pts=[],paints=[],index=[]
 const push=(x,y,z,a=-1,b=0)=>{pts.push(x,y,z);paints.push(a,b);return pts.length/3-1}
 const tau=Math.PI*2
 for(let sign of [-1,1]){
   for(let rear of [0,1]){
     const pivot=push(.009*sign,0.,rear?-.07:.04,0,rear)
     let last
     for(let j=0;j<=24;j++){
       const t=j/24,a=1.49*tau/2+t*tau
       const u=Math.cos(a),v=Math.sin(a)
       const edge=rear?.967+.042*Math.sin(8*a):1.
       const x=rear?.365+.361*u:.516+.503*u*(1+.029*v)
       const z=rear?-.293+.38*v-.09*x:.057+.373*v+.487*x*x
       const here=push(sign*x*edge,.139*x*x+.087*x*(1.-v)+rear*.037,z,1,rear+t*.999)
       if(j>0)index.push(pivot,last,here)
       last=here
     }
   }
   let head=push(sign*.023,.004,.118),l=push(sign*.071,.089,.309),r=push(sign*.084,.091,.306)
   index.push(head,l,r)
 }
 for(let j=0;j<=6;j++){
   let s=[0,.032,.048,.056,.083,.06,0][j]
   let z=[-.388,-.296,-.083,.037,.1,.19,.243][j]
   for(let i=0;i<6;i++){
     let a=i*tau/6
     let n=push(s*Math.cos(a),s*Math.sin(a),z)
     let m=i===5?n-5:n+1
     if(j>0)index.push(n,n-6,m-6,m,m-6,n)
   }
 }
 const bushes=fieldBeds.filter(([p,r])=>r>1&&p.y>29).map(([p,r],j)=>[p.x,p.z,r,j%3])
 bushes.push([-7.31,30.39,1.32,0],[-8.45,41.68,1.64,1],[-27.16,9.81,1.686,2],[-31.,-6.22,1.82,0],[-10.25,28.81,1.56,2],[-10.74,35.,1.748,1],[-30.69,14.63,1.3,0],[-7.54,33.84,1.173,2])
 const data=[]
 let id=0
 for(const [x,z,r,dye] of bushes){
   const get=()=>flowers.filter(e=>e[6]<.91&&e[3]>.176&&Math.hypot(x-e[0],z-e[2])<r*1.167)
    .sort((a,b)=>cost(b)-cost(a))[0]
   const cost=f=>f[3]+f[7]-.486*Math.hypot(f[0]-px,f[2]-pz)
   let px=x+r*.673,pz=z+.15*r
   const p=get();px=x-.717*r;pz=z-.35*r
   const q=get()
   if(!p||!q||Math.hypot(p[0]-q[0],p[2]-q[2])<.337)continue
   const phase=((id*119+61)%331)/331
   data.push(...p,...q,.065+.028*((id*381)%837)/837,10.82+phase*5.19,phase,dye)
   id++
 }
 let g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('paint',new T.Float32BufferAttribute(paints,2));g.setIndex(index)
 const buf=new T.InstancedInterleavedBuffer(new Float32Array(data),20)
 for(const [i,name] of ['fromStem','fromHabit','toStem','toHabit','migrant'].entries())g.setAttribute(name,new T.InterleavedBufferAttribute(buf,4,i*4))
 g.instanceCount=data.length/20
 const obj=add(g,shader(vertex,paintGL+fragment))
 obj.frustumCulled=false
 return obj
}
