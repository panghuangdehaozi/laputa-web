import * as T from 'three'
import {hall,gate,portal,corridor,inPortal} from '../中轴.js'
import {mesh,batch,v,PI,tau,cos,sin,max,abs} from './造型.js'
import {rng} from '../../v2/造型.js'

export function width(d){
 return 2.27+1.88*T.MathUtils.smoothstep(d,3,12)+2.63*T.MathUtils.smoothstep(d,corridor-15,corridor)
}
export const facade=corridor+4.65
const radius=width(facade)
export const spring=5.42+(facade-8)*.063
function entry(arch){
 const W=radius,F=facade
 const flag=(x,y,d,b,h,a,c=0xa6a987)=>arch.box(portal(x,y,d),[b,h,a],c,gate.angle)
 const rim=(a,r,d)=>portal(r*cos(a),spring+r*sin(a),d)
 const N=39
 // Each arch block has a true soffit, a worn outer face and a narrow
 // return. The central keystone rises above the otherwise soft silhouette.
 for(let i=0;i<N;i++){
   const a=PI*i/N,b=PI*(i+.996)/N,k=i===19
   for(const [r,l,d,t,color] of [
     [W-.23,W+.13,F+.37,.78,0xc8bd91],[W+.11,W+1.24,F+.08,1.81,i%5?0xb6b99e:0x959882],
     [W+1.24,W+1.41,F+.34,.48,0x75866d],[W+1.42,W+(k?2.53:2.03),F+.16,.73,k?0x89997a:0xcac8a7]
   ]){
      for(const u of [a,b]){
        for(const [s,j] of [[r,d-t],[r,d],[l,d],[l,d-t]])arch.point(rim(u,s,j),color)
        if(u===b)arch.strip(4)
      }
   }
 }
 for(const s of [-1,1]){
   for(let j=0;j<8;j++){
      const h=spring/8
      flag(s*(W+.719),h*(j+.5),F-2.138,1.5,h-.018,4.184,j%3?0xa1a485:0xbdb893)
   }
   const x=s*(W+1.75)
   for(const [y,high,w,depth,c] of [[.48,.96,2.3,1.32,0x787b61],[1.07,.25,2.16,1.44,0xb8b08d],
     [4.54,6.79,1.87,1.09,0xb1b197],[7.91,.29,2.27,1.31,0x8d937b],[8.39,.75,2.51,1.44,0xc4bd92],
     [9.17,.82,2.38,1.25,0x9d9e7a],[9.64,.18,2.82,1.57,0xcfc396]]){
     flag(x,y,F-.224,w,high,depth,c)
   }
   for(const j of [-1,1]){
     const u=x+j*.719
     arch.beam(portal(u,.87,F+.33),portal(u,8.03,F+.33),.15,0xe4d5af,.127,11)
   }
   // Stagger the abutment to meet the oblique ellipse, with a broken
   // ledge and an irregular, mossy return rather than a row of cubes.
   for(let j=0;j<13;j++){
      const x=9.61+j*1.57
      const d0=corridor+(s<0?.61:-.76)*x
      const d1=F-1.8+.49*s-.43*j-.062*j*j
      const h=7.46+1.9*max(0,1-j*.16)+.12*cos(j*.91)
      flag(s*x,h/2-.1,(d0+d1)*.5,1.582,h+.1,abs(d0-d1)+2.47,j%4?0x8f9476:0xada98c)
      flag(s*x,h+.16,(d0+d1)*.5,1.61,.379,abs(d0-d1)+2.9,0xb4b498)
   }
   for(const y of [.32,.72,3.65,6.31]){
     for(let d=15;d<45;d+=3){
       flag((width(d)-.022)*s,y,d-1.5,.121,y<1?.154:.067,3.01,y<1?0xbaae84:0x989c82)
     }
   }
 }
}
export function hallDoor(group){
 const arch=batch(),R=rng(216), end=facade
 const curve=(d,a,extra=0)=>{
   const w=width(d)-extra,y=5.42+max(0,d-8)*.063
   return portal(w*cos(a),y+w*sin(a),d)
 }
 for(let i=0;i<=64;i++){
   const d=2.1+(end-2.1)*i/64
   for(let j=-1;j<=25;j++){
     const pt=j===-1||j===25?portal((j<0?1:-1)*width(d),-.6,d):curve(d,PI*j/24)
     arch.point(pt,0x8c8b76,.55+.095*cos(.79*j)+.127*cos(d))
   }
   if(i)arch.strip(27,false,true)
 }
 // Return the portal lining up to the original high outer arch.
 for(let i=0;i<=34;i++){
   const a=i*PI/34
   arch.point(curve(3.75,a),0x857657)
   arch.point(portal(5.8*cos(a),5.5+11*sin(a),3.75),0x72664f)
   if(i)arch.strip(2,false)
 }
 for(const s of [-1,1])arch.box(portal(4*s,2.68,3.78),[3.1,5.55,.35],0x746e58,gate.angle)
 for(const d of [3.9,11.4,20,29,38,46,end-.33]){
   const piers=width(d),base=curve(d,0)[1]
   for(const s of [-1,1]){
     for(const [y,h,r] of [[.2,.42,.44],[.52,.22,.39],[base/2,base,.28],[base-.1,.26,.43]]){
       arch.beam(portal(s*piers,y-h/2,d),portal(s*piers,y+h/2,d),r,0xb49f7d,r,14)
     }
   }
   for(let i=0;i<19;i++){
     const start=PI*i/19,finish=PI*(i+.993)/19
     arch.beam(curve(d,start),curve(d,finish),.34,i%4?0xb8a889:0xcfc0a2,.34,8)
   }
 }
 // Floor begins on the last existing flag in the dry stone threshold.
 for(let k=0;k<42;k++){
   const a=3.126+(end-3.126)*k/42,d=3.126+(end-3.126)*(k+1)/42
   const w=width(d)+.04,n=5
   for(let j=0;j<n;j++){
     const c=R(.67,.98)
     arch.box(portal(((j+.5)/n*2-1)*w,-.146,(a+d)/2),[w*2/n-.005,.28,d-a-.006],new T.Color(0xb5ac8d).multiplyScalar(c),gate.angle)
   }
 }
 arch.box(portal(0,-.55,(end+1.56)/2),[13.6,1.03,end-1.56],0x474433,gate.angle)
 entry(arch)
 const part=arch.put(group)
 const l=new T.PointLight(0xffc583,77,25)
 l.position.set(...portal(0,5.7,17))
 group.add(l)
 const far=new T.PointLight(0xafeacb,194,28)
 far.position.set(...portal(.3,6.44,46.11))
 group.add(far)
 return part
}
export function shell(group){
 const rings=batch(),base=batch()
 const pt=(a,y,r=1)=>[hall.rx*r*sin(a),y,hall.rz*r*cos(a)]
 for(let k=0;k<180;k++){
   const a=k*tau/180,b=(k+1)*tau/180
   const [x,,z]=pt((a+b)*.5,0),[u,d]=inPortal(x,z)
   if(d>105||abs(u)>8.1){
     const chord=v(...pt(b,0)).sub(v(...pt(a,0)))
     const bearing=-Math.atan2(chord.z,chord.x)
     base.box(pt((a+b)*.5,3.7),[chord.length()+.05,7.6,1.4],0xa8a680,bearing)
     base.box(pt((a+b)*.5,7.6),[chord.length()+.05,.52,2],0xd6cca6,bearing)
   }
 }
 for(let i=0;i<24;i++){
   const a=i*tau/24
   const line=[pt(a,7),pt(a,32),pt(a,hall.wall)]
   for(let j=1;j<=19;j++)line.push(pt(a,hall.wall+(hall.apex-hall.wall)*sin(j*.065),cos(j*.065)))
   rings.tube(line,line.map(()=>.142),0xfdfce7,6,48,i,0)
 }
 for(let a of [0,.39,.77]){
   const line=Array.from({length:97},(_,j)=>pt(tau*j/96,hall.wall+(hall.apex-hall.wall)*sin(a),cos(a)))
   rings.tube(line,line.map(()=>.155),0xf1faff,6,96,2,0)
 }
 const wall=base.put(group)
 rings.put(group,{transparent:true,opacity:.66,depthWrite:false,emissive:0x445869},false)
 const pane=batch()
 for(let k=0;k<=20;k++){
   for(let j=0;j<128;j++){
     const a=(k-1)*.071
     pane.point(pt(tau*j/128,k?hall.wall+(hall.apex-hall.wall)*sin(a):7,k?cos(a):1),0xb1efff)
   }
   if(k)pane.strip(128)
 }
 const glass=mesh(group,pane.geometry(),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{hour:{value:0}},
   vertexShader:`varying vec3 point,vn;
     void main(){
       point=position;vn=normal;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`varying vec3 point,vn;uniform float hour;
     void main(){
       vec3 view=normalize(point-cameraPosition),N=normalize(vn);
       float grazing=1.-abs(dot(view,N));
       vec3 r=reflect(view,N);
       float angle=atan(point.x,point.z);
       float band=.5+.5*sin(27.*angle+point.y*.1);
       float gleam=pow(max(0.,dot(r,normalize(vec3(.54,-.74,-.31)))),24.);
       float strip=smoothstep(.4,.45,band)*(1.-smoothstep(.5,.61,band));
       vec3 tone=mix(vec3(.39,.78,.99),vec3(.94,.59,.36),hour);
       gl_FragColor=vec4(mix(tone,vec3(1.,.971,.85),gleam),.041+.117*grazing*grazing+gleam*(.18+.12*strip));
       #include <colorspace_fragment>
     }`
 }),false)
 glass.renderOrder=-1
 return {wall,glass}
}
export function sky(scene){
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{hour:{value:0},clock:{value:0}},vertexShader:`
   varying vec3 ray;
   void main(){ray=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
   uniform float hour,clock;
   varying vec3 ray;
   float r(vec2 p){return fract(sin(dot(mod(p,173.),vec2(137.1,67.3)))*17852.7);}
   float field(vec2 p){
     vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
     return mix(mix(r(a),r(a+vec2(1,0)),b.x),mix(r(a+vec2(0,1)),r(a+1.),b.x),b.y);
   }
   void main(){
     vec3 d=normalize(ray);
     vec3 day=mix(vec3(.89,.945,.815),vec3(.041,.383,.836),smoothstep(-.07,.8,d.y));
     vec3 dusk=mix(vec3(1.,.52,.182),vec3(.134,.225,.482),smoothstep(.03,.93,d.y));
     float sunset=max(0.,dot(d,normalize(vec3(-.78,.29,.45))));
     dusk+=vec3(.47,.24,.075)*pow(sunset,9.);
     vec3 color=mix(day,dusk,hour);
     vec2 q=d.xz*3.86/max(.145,d.y+.24)+vec2(.0029,-.0011)*clock;
     float f=.65*field(q)+.19*field(q*2.7)+.11*field(q*5.)+.05*field(q*13.);
     vec3 cloud=mix(vec3(1.,.992,.887),vec3(1.,.674,.47),hour);
     color=mix(color,cloud,.93*smoothstep(.528,.7,f)*smoothstep(.0,.3,d.y));
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
   }`})
 const sky=mesh(scene,new T.SphereGeometry(1650,36,22),mat,false)
 sky.renderOrder=-2
 return sky
}
