import * as T from 'three'
import {crystal,sanctum} from '../中轴.js'
import {v} from './造型.js'

// A single, crystal-relative lighting field for the roots and the masonry.
// Work in display values for the painted ramps. No environment map or
// postprocessing. These materials only render straight to the sRGB canvas.
const vertex=`
 #ifdef WOOD
 attribute float shelter;
 #endif
 uniform vec3 origin;
 varying vec3 p,n,dye;
 #ifdef WOOD
 varying float deep;
 #endif
 void main(){
   vec4 point=modelMatrix*vec4(position,1.);
   p=point.xyz-origin;
   #ifdef WOOD
   deep=shelter;
   #endif
   n=normalize(mat3(modelMatrix)*normal);
   dye=sqrt(max(color,vec3(0.)));
   gl_Position=projectionMatrix*viewMatrix*point;
 }`
const field=`
 uniform float powerUp,deck,airTime;
 uniform vec3 origin,slab;
 varying vec3 p,n,dye;
 #ifdef WOOD
 varying float deep;
 #endif
 float hash(vec3 v){
   v=fract(v*.1031);v+=dot(v,v.zyx+31.32);
   return fract((v.x+v.y)*v.z);
 }
 float noise3(vec3 t){
   vec3 f=fract(t),i=floor(t);f=f*f*(3.-2.*f);
   vec2 a=vec2(0.,1.);
   return mix(mix(mix(hash(i),hash(i+a.yxx),f.x),mix(hash(i+a.xyx),hash(i+a.yyx),f.x),f.y),
              mix(mix(hash(i+a.xxy),hash(i+a.yxy),f.x),mix(hash(i+a.xyy),hash(i+a.yyy),f.x),f.y),f.z);
 }
 float grain(){
   return .55*noise3(p*.55)+.29*noise3(p*2.15)+.16*noise3(p*7.9)-.5;
 }
 float sq(float v){return v*v;}
 float mist(float d){return 1.-exp(-sq(d*.0088));}
 vec3 veil(vec3 c,float d){
   vec3 air=mix(vec3(.032,.065,.095),vec3(.075,.164,.19),smoothstep(-30.,38.,p.y));
   vec3 start=cameraPosition-origin;
   vec3 dir=(p-start)/max(d,.001);
   float f=clamp(-dot(start,dir),0.,d);
   vec3 foot=start+f*dir;
   float haze=exp(-.0037*dot(foot,foot))*smoothstep(1.,27.,min(f,d-f+13.));
   return mix(c,air,mist(d)*.87)+vec3(.015,.098,.167)*haze+.009*(hash(floor(gl_FragCoord.xyy))-.5);
 }`
const base=`
 uniform sampler2D carpet;
 void main(){
   vec3 view=cameraPosition-origin-p;
   vec3 V=normalize(view),N=normalize(n);
   if(dot(N,V)<0.)N=-N;
   float dist=length(view),r=length(p.xz),height=p.y-deck;
   float weather=grain();
   vec3 fromStone=vec3(0.,clamp(p.y*.35,-6.,6.),0.)-p;
   vec3 L=normalize(fromStone);
   float nl=dot(N,L);
   float bounce=exp(-.00066*dot(fromStone,fromStone))*(.46+.70*powerUp);
   float side=dot(N,normalize(vec3(-.68,.58,.47)));
   float edge=pow(1.-clamp(dot(N,V),0.,1.),2.);
   float lambert=.09+.31*max(.0,nl)+.26*smoothstep(.12,.33,nl+weather*.46)
      +.20*smoothstep(.62,.78,nl+weather*.65);
   float contact=smoothstep(.0,.98,abs(height)+.04);
   vec3 c;
 #ifdef WOOD
   float flow=.43*p.y+1.3*sin(.24*p.y+.19*p.z);
   float lines=1.05*p.x+.78*p.z+.52*sin(flow)+.28*weather;
   float stripe=sin(lines*8.8+2.2*sin(2.13*lines)+flow);
   float split=smoothstep(.71,.91,stripe+weather*.67);
   float fleck=smoothstep(.22,.29,weather+.092*sin(p.y*3.));
   float uplight=max(0.,.4+side*.65);
   vec3 heart=dye*vec3(1.02,1.06,.78)*(.37+.68*uplight+.45*weather);
   heart=mix(heart,vec3(.32,.455,.23),.56*fleck);
   c=heart*(.18+.44*bounce+.16*uplight)+vec3(.018,.038,.036);
   c+=bounce*lambert*vec3(.19,.47,.58);
   c+=vec3(.35,.44,.38)*bounce*edge*(.42+.49*uplight);
   c+=vec3(.12,.118,.065)*smoothstep(.33,.7,side+weather)*(.34+bounce);
   c*=.91+.074*stripe-.13*split+.23*weather;
   c*=.48+.52*contact;
   float cavity=smoothstep(.14,.78,deep+.08*weather);
   c*=mix(vec3(1.14,1.14,1.08),vec3(.21,.29,.35),cavity);
   c+=vec3(.021,.132,.206)*bounce*smoothstep(.34,.67,nl)*(1.-cavity);
   c*=.53+.47*smoothstep(-10.,16.,p.z+16.*bounce);
   c+=vec3(.032,.045,.047)*smoothstep(56.,82.,r);
   c+=vec3(.075,.22,.23)*bounce*(1.-cavity)*smoothstep(.13,.45,edge);
   c*=.82+.15*smoothstep(.45,.6,side+weather);
 #else
   float lightwell=.41+.67*smoothstep(-27.,18.,p.y);
   float facing=max(0.,dot(N,normalize(vec3(-.41,.69,.58))));
   float wallGlow=(.62+.38*cos(atan(p.x,p.z)*11.))*lightwell;
   c=dye*(vec3(.275,.34,.47)+vec3(.16,.29,.29)*wallGlow+.18*facing);
   c+=dye*vec3(.27,.74,.97)*bounce*(.45+lambert);
   c+=vec3(.075,.15,.21)*edge*(.36+.75*bounce);
   c+=vec3(.16,.36,.4)*wallGlow*max(0.,nl)*max(0.,dye.g-.14);
   c+=vec3(.18,.25,.26)*pow(max(dot(N,normalize(L+V)),0.),16.)*bounce;
   c*=.97+.39*weather+.067*(noise3(vec3(p.x*2.,p.y*.13,p.z*2.))-.5);
   vec3 B=slab-p;
   c+=vec3(1.,.59,.22)*exp(-length(B)*.46)*powerUp*(.24+.32*max(0.,dot(normalize(B),N)));
   c+=vec3(.06,.069,.051)*pow(max(0.,nl),1.5)*smoothstep(.21,.31,weather);
   float sx=abs(p.x);
   if(r>50.){
     float backlight=pow(.5+.5*cos(atan(p.x,p.z)*9.+p.y*.016),4.);
     c+=vec3(.045,.161,.18)*backlight*smoothstep(-23.,35.,p.y);
     c*=.92+.13*noise3(vec3(p.xz*1.22,.081*p.y));
   }
   if(abs(height)<.6&&N.y>.7){
     // Broken streaks on the dark polished parts of the bridge.
     vec3 ray=reflect(-V,N);
     float t=-dot(p.xz,ray.xz)/max(.04,dot(ray.xz,ray.xz));
     vec3 hit=p+ray*max(t,0.);
     float streak=exp(-.031*dot(hit.xz,hit.xz)-.003*sq(hit.y));
     float rough=noise3(vec3(p.x*.39,5.,p.z*7.2));
     c+=vec3(.082,.39,.65)*streak*(.24+.69*rough)*(.78+.3*powerUp);
     c*=.37+.63*smoothstep(1.94,3.4,length(B.xz));
     float occl=abs(abs(p.x)-11.)+.74*max(0.,abs(p.z-29.)-7.);
     c*=.48+.52*smoothstep(2.,8.,occl);
     c*=.73+weather*.74+.15*rough;
     c*=.5+.5*smoothstep(.14,2.,abs(sx-5.34)+.4*abs(p.z-73.));
     float flick=exp(-.31*sq(B.x+sin(p.z*11.)*.19)-.072*sq(B.z));
     c+=vec3(.39,.18,.039)*powerUp*flick*rough;
     // Thin deposits in the stone follow the edges of the carved slabs.
     c*=.77+.23*smoothstep(.0,.12,fract(p.z/3.));
     float tuft=texture2D(carpet,(p.xz+vec2(18.,-16.))/vec2(36.,84.)).r;
     float wet=smoothstep(.0,.86,tuft+.48*weather+.17*(rough-.5));
     c=mix(c,vec3(.026,.084,.076)*(.9+.68*weather),wet*.96);
     c*=.64+.36*smoothstep(.0,2.9,min(abs(5.5-abs(p.x))+.23*max(0.,54.-p.z),5.));
   }
 #endif
   gl_FragColor=vec4(veil(c,dist),1.);
 }`

const jewel=`
 void main(){
   vec3 eye=cameraPosition-origin-p;
   vec3 V=normalize(eye),N=normalize(n);
   float y=p.y,cut=abs(y)/${(crystal.h/2).toFixed(2)};
   float strength=.46+(.54+.034*sin(airTime*.93))*powerUp;
   // Internal bands bend behind the visible facet as the eye moves.
   vec3 ray=refract(-V,N,.65);
   float t=clamp(-dot(p.xz,ray.xz)/max(.03,dot(ray.xz,ray.xz)),0.,24.);
   vec3 body=p+t*ray;
   float x=length(body.xz),k=body.y;
   float field=.6*noise3(vec3(p.x*1.6,.16*p.y,2.*p.z))+.4*noise3(p*1.7);
   float steps=pow(max(0.,cos(2.57*k+.57*sin(k*1.2)+.6*field-.24*sin(airTime*.73))),10.);
   float width=1.26+2.91*steps+1.1*sin(k*.87);
   float spine=.85*exp(-x*x*.98)+.93*steps*exp(-pow(x/max(.3,width),4.));
   float edge=1.-abs(dot(N,V));
   float shaft=exp(-x*.28);
   vec3 rgb=dye*vec3(.072,.36,.73)*(.57+.53*field);
   rgb+=vec3(.002,.078,.22)+vec3(.0,.31,.33)*shaft;
   rgb*=.78+.23*smoothstep(-15.,10.,p.y)+.14*noise3(p*.37);
   rgb+=strength*vec3(.13,.63,.99)*spine*(1.-cut*.89);
   rgb+=vec3(.27,.47,.46)*pow(cut,5.)+vec3(.11,.4,.57)*edge*edge;
   rgb+=vec3(.09,.22,.24)*smoothstep(.62,.66,field)*(.2+.8*shaft);
   rgb+=vec3(.09,.24,.27)*exp(-abs(y)*8.);
   // The engraved panel sends the light upwards through the stone.
   float wave=powerUp*2.1-.55-.038*y;
   rgb*=mix(vec3(.44,.5,.62),vec3(1.),smoothstep(-.15,.94,wave));
   rgb+=vec3(.14,.38,.48)*exp(-sq((wave-.41)*5.))*(.34+.66*shaft);
   gl_FragColor=vec4(mix(rgb,vec3(.11,.46,.63),.4*mist(length(eye))),1.);
 }`
const lamps=`
 void main(){
   float d=distance(cameraPosition-origin,p);
   float a=.95+.05*sin(dot(p,vec3(13.,7.,18.)));
   float threshold=.67*clamp(length(p-slab)/25.,0.,1.);
   float ramp=smoothstep(threshold,threshold+.31,powerUp);
   vec3 day=dye*(.082+.918*ramp)*a;
   gl_FragColor=vec4(veil(day,d),1.);
 }`

export function lightingKit(){
 const {deck,console:face}=sanctum
 const uniforms={
   carpet:{value:null},origin:{value:v(crystal.x,crystal.y,crystal.z)},powerUp:{value:1},
   slab:{value:v(face.x,deck+face.height*.54,face.z)},deck:{value:deck},airTime:{value:0}
 }
 function material(fragment,defines={}){
   return new T.ShaderMaterial({uniforms,defines,vertexShader:vertex,
     fragmentShader:field+fragment,vertexColors:true,side:T.DoubleSide})
 }
 return {stone:material(base),wood:material(base,{WOOD:1}),gem:material(jewel),
   lit:material(lamps),active:uniforms.powerUp,airTime:uniforms.airTime,foot:{value:v(0,0,200)}}
}
