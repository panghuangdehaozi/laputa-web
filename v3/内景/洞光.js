import * as T from 'three'
import {strideShade} from './着地.js'
import {crystal,sanctum} from '../中轴.js'
import {stoneBeam,lectern} from './投光.js'
import {v} from './造型.js'

// A single, crystal-relative lighting field for the roots and the masonry.
// Work in display values for the painted ramps. No environment map or
// postprocessing. These materials only render straight to the sRGB canvas.
const vertex=`
 #ifdef IRIS
 varying vec3 casting;
 #endif
 #ifdef WOOD
 attribute float shelter;
 attribute vec2 fibre;
 varying vec2 strand;
 #endif
 uniform vec3 origin;
 varying vec3 p,n,dye;
 #ifdef WOOD
 varying float deep;
 #endif
 void main(){
   vec4 point=modelMatrix*vec4(position,1.);
   p=point.xyz-origin;
   #ifdef IRIS
   casting=position;
   #endif
   #ifdef WOOD
   deep=shelter;
   strand=vec2(fibre.x/65535.,fibre.y/32.);
   #endif
   n=normalize(mat3(modelMatrix)*normal);
   dye=sqrt(max(color,vec3(0.)));
   gl_Position=projectionMatrix*viewMatrix*point;
 }`
const field=`
 ${stoneBeam}
 uniform float powerUp,deck,airTime;
 uniform vec3 origin,slab;
 varying vec3 p,n,dye;
 #ifdef WOOD
 varying float deep;
 varying vec2 strand;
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
const base=strideShade+`
 #ifdef IRIS
 varying vec3 casting;
 #endif
 uniform sampler2D carpet,barkAtlas,stoneAtlas;
 uniform float printed;
 void main(){
   vec3 view=cameraPosition-origin-p;
   vec3 V=normalize(view),N=normalize(n);
   if(dot(N,V)<0.)N=-N;
   float dist=length(view),r=length(p.xz),height=p.y-deck;
   float weather=grain();
   vec3 fromStone=vec3(0.,clamp(p.y*.35,-6.,6.),0.)-p;
   vec3 L=normalize(fromStone);
   float nl=dot(N,L);
   float pulse=stonePulse(airTime);
   float bounce=exp(-.00066*dot(fromStone,fromStone))*(.46+.70*powerUp)*(.673+.392*pulse);
   float side=dot(N,normalize(vec3(-.68,.58,.47)));
   float edge=pow(1.-clamp(dot(N,V),0.,1.),2.);
   float lambert=.09+.31*max(.0,nl)+.26*smoothstep(.12,.33,nl+weather*.46)
      +.20*smoothstep(.62,.78,nl+weather*.65);
   float contact=smoothstep(.0,.98,abs(height)+.04);
   vec3 c;
 #ifdef WOOD
   float flow=.43*p.y+1.3*sin(.24*p.y+.19*p.z);
   float lines=1.05*p.x+.78*p.z+.52*sin(flow)+.28*weather;
   vec2 uv=vec2(strand.x+.032*sin(strand.y*.83)+.103*weather,strand.y*.091);
   float fibreInk=texture2D(barkAtlas,uv).g;
   float flake=texture2D(barkAtlas,uv*2.61+vec2(.43,.1)).g;
   float stripe=mix(sin(lines*8.8+flow),.4*sin(uv.x*77.+2.*weather)+.73*smoothstep(.017,.23,fibreInk),printed);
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
   float shaft=rootGap(p,airTime)*pulse;
   c+=vec3(.084,.386,.467)*bounce*shaft*(.35*lambert+.71*edge)*(1.-cavity);
   c*=.82+.15*smoothstep(.45,.6,side+weather);
   float peel=smoothstep(.026,.214,fibreInk*.72+flake*.46);
   float lichen=smoothstep(.22,.42,weather+.17*max(.0,N.y)+.09*peel);
   vec3 green=vec3(.19,.39,.21)*(.64+.34*peel)*(.42+.72*bounce)*(1.-.71*cavity);
   vec3 patina=c*vec3(.99,1.07,1.1)*(.65+.46*peel+.088*stripe);
   patina=mix(patina,green,lichen*.61);
   patina+=vec3(.024,.067,.074)*smoothstep(.24,.39,flake)*edge*bounce;
   // The crystal catches a raised lip, not a continuous bright rail.
   // The shadow in a groove carries over into the tips of smaller roots.
   float sap=smoothstep(.28,.69,peel*.46+.21*stripe+.49*weather+.19);
   float exposed=smoothstep(7.,14.,abs(p.x))*smoothstep(5.,14.,p.z);
   float glint=smoothstep(.14,.81,edge)*(.3+.7*bounce);
   patina*=1.-(.053+.174*exposed)*(1.-sap)-.13*glint;
   patina+=vec3(.011,.014,.018)*exposed;
   patina+=vec3(.042,.028,.015)*(.38+.72*uplight)*sap*peel*(1.-cavity);
   c=mix(c,patina,printed);
 #elif defined(IRIS)
   // Rolled bronze and a hammered steel centre. Bind the oxidation to
   // the moving casting and the light to the chamber, on both faces.
   vec3 q=casting;
   float brass=smoothstep(.014,.135,dye.r-dye.b);
   vec3 atlas=q*vec3(.76,1.3,.83)+dye*5.;
   float scale=.58*noise3(atlas)+.286*noise3(atlas*4.16)+.134*noise3(atlas*17.4);
   float brush=noise3(atlas*vec3(12.,.55,9.));
   float patina=smoothstep(.52,.793,scale+.126*(brush-.48));
   vec3 metal=mix(vec3(.58,.753,.801),vec3(1.29,1.003,.68),brass)*dye;
   vec3 R=reflect(-V,N);
   float key=smoothstep(-.42,.81,dot(N,normalize(vec3(-.46,.94,.53))));
   float sheen=exp(-sq((R.y+.19*R.x+.257)*5.6));
   float gleam=exp(-sq((R.y+.19*R.x+.131)*17.));
   float front=step(109.,q.z);
   float radius=length(vec2(q.x,q.y-deck-mix(4.28,5.3,front)));
   float ring=mix(3.13,3.64,front);
   float seam=exp(-sq((radius-ring)*2.84))*(1.-smoothstep(.08,.34,abs(q.z-mix(108.,109.97,front))));
   c=metal*(.366+.29*key+.104*brush+.183*scale);
   c+=mix(vec3(.079,.166,.194),vec3(.292,.244,.139),brass)*(.48*sheen+.236*gleam+.694*edge);
   c=mix(c,vec3(.068,.18,.167)*(.69+.377*brush+.368*key),patina*.643);
   c*=1.-.51*seam;
   c+=vec3(.023,.115,.161)*(exp(-sq(radius*.783))+.37*exp(-sq((radius-.76*ring)*3.6)))*(.6+.7*powerUp);
   c*=.59+.41*smoothstep(-.16,1.21,height);
 #else
   float lightwell=.41+.67*smoothstep(-27.,18.,p.y);
   float facing=max(0.,dot(N,normalize(vec3(-.41,.69,.58))));
   float wallGlow=(.62+.38*cos(atan(p.x,p.z)*11.))*lightwell;
   vec2 paving=mix(vec2(.43*p.x+.87*p.z,-p.y),p.xz,smoothstep(.41,.8,N.y));
   vec3 chips=texture2D(stoneAtlas,paving*.082+.012*weather).rgb;
   float wash=smoothstep(.051,.53,dot(chips,vec3(.37,.48,.15)));
   c=dye*(vec3(.275,.34,.47)+vec3(.16,.29,.29)*wallGlow+.18*facing);
   c+=dye*vec3(.27,.74,.97)*bounce*(.45+lambert);
   c+=vec3(.059,.14,.18)*edge*(.34+.69*bounce)*smoothstep(.064,.33,dye.y);
   c+=vec3(.16,.36,.4)*wallGlow*max(0.,nl)*max(0.,dye.g-.14);
   c+=vec3(.107,.159,.19)*pow(max(dot(N,normalize(L+V)),0.),21.)*bounce;
   vec3 B=slab-p;
   float dB=length(B);
   float block=smoothstep(2.55,3.61,dB)+1.-smoothstep(.07,.32,height);
   c*=mix(.97,.66+.54*wash,printed*min(1.,block))+.39*weather+.067*(noise3(vec3(p.x*2.,p.y*.13,p.z*2.))-.5);
   vec3 script=vec3(.9,.52,.17);
   c+=script*exp(-dB*.46)*powerUp*(.16+.27*max(0.,dot(normalize(B),N)));
   if(dB<3.6&&height>.15){
     float vein=smoothstep(.42,.76,noise3(vec3(p.xz*3.,p.y*.52))+.61*weather);
     vec3 mould=vec3(.052,.178,.148)*(.76+.49*weather);
     float verdigris=vein*smoothstep(.14,.64,abs(B.y)*.37+.12*B.x);
     c=mix(c,mould,verdigris*.7);
     c*=.88+.35*weather+.07*noise3(p*17.);
     c+=vec3(.024,.139,.177)*powerUp*exp(-1.51*length(B+vec3(-.37,1.34,1.09)));
   }
   c+=vec3(.06,.069,.051)*pow(max(0.,nl),1.5)*smoothstep(.21,.31,weather);
   float sx=abs(p.x);
   if(r>50.){
     float backlight=pow(.5+.5*cos(atan(p.x,p.z)*9.+p.y*.016),4.);
     c+=vec3(.045,.161,.18)*backlight*smoothstep(-23.,35.,p.y);
     c*=.92+.13*noise3(vec3(p.xz*1.22,.081*p.y));
   }
   if(abs(height)<.6&&N.y>.7){
     // Thin capillary stains, fissures and blue reflections only where
     // the stones are wet. The same joints survive a view at ankle height.
     vec2 uv=p.xz;
     float patchy=noise3(vec3(uv*.37,51.18))+.44*weather;
     float fleck=noise3(vec3(uv*10.4,13.11));
     float cut=noise3(vec3(uv*1.27,7.43)+weather*.57)+.04*fleck;
     float notch=(1.-smoothstep(.0,.027+fwidth(cut),abs(cut-.529)))*smoothstep(.61,.93,patchy);
     float lichen=smoothstep(.57,.86,patchy+.33*(fleck-.5)-.11*notch);
     float dust=texture2D(carpet,(p.xz+vec2(18.,-16.))/vec2(36.,84.)).r;
     float tuft=smoothstep(.0,.94,dust+.076*weather);
     float moss=clamp(.63*lichen+.72*tuft+.13*dust+.17*printed*(1.-wash),0.,1.);
     c*=vec3(.79,.92,.911)*(.83+.44*weather+.23*(fleck-.5));
     c=mix(c,vec3(.094,.215,.154)*(.57+.86*fleck+.54*weather),moss);
     c*=1.01-.56*notch+.118*smoothstep(.61,.75,cut);
     vec3 ray=reflect(-V,N);
     float t=-dot(p.xz,ray.xz)/max(.04,dot(ray.xz,ray.xz));
     vec3 hit=p+ray*max(t,0.);
     float streak=exp(-.062*dot(hit.xz,hit.xz)-.0029*sq(hit.y));
     float rough=noise3(vec3(p.x*.76,5.,p.z*8.2));
     float ice=smoothstep(.36,.61,rough*.37+.68*(1.-patchy)+weather*.07);
     float depth=smoothstep(.014,.08,dye.r*dye.g);
     c+=vec3(.12,.43,.51)*streak*depth*(.11+.76*ice)*(.17+.88*powerUp)*(1.-moss);
     c*=.39+.61*smoothstep(1.72,3.42,length(B.xz));
     float occl=abs(abs(p.x)-11.)+.74*max(0.,abs(p.z-29.)-7.);
     c*=.49+.51*smoothstep(2.,8.,occl);
     c*=.5+.5*smoothstep(.14,2.,abs(sx-5.34)+.4*abs(p.z-73.));
     float flick=exp(-.31*sq(B.x+sin(p.z*11.)*.19)-.072*sq(B.z));
     c+=vec3(.47,.18,.039)*powerUp*flick*rough*(.26+.74*ice);
     float gap=rootGap(p,airTime);
     float lacuna=smoothstep(.53,.84,gap+.47*weather);
     float lamp=exp(-sq(.024*(p.z-26.))-.057*p.x*p.x);
     c+=vec3(.044,.197,.264)*pulse*lamp*(.12+.86*powerUp)*(.36*gap+.74*lacuna*ice);
     c*=grounded(p,N)*(.95-.51*tuft);
     c*=.64+.36*smoothstep(.0,2.9,min(abs(5.5-abs(p.x))+.23*max(0.,54.-p.z),5.));
   }
 #endif
   gl_FragColor=vec4(veil(c,dist),1.);
 }`

const jewel=`
 // The far facets of the same octahedron are visible through the near
 // ones. Work in the turned crystal's own axes, including its taller poles.
 float exitPlane(vec3 q,vec3 ray,vec3 plane){
   float r=dot(plane,ray);
   return r>.00001?max(.0,1.-dot(q,plane))/r:44.;
 }
 vec3 localAxes(vec3 p){
    const float c=${Math.cos(crystal.angle).toFixed(8)},s=${Math.sin(crystal.angle).toFixed(8)};
    return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);
 }
 void main(){
   vec3 eye=cameraPosition-origin-p;
   vec3 V=normalize(eye),N=normalize(n);
   float y=p.y;
   vec3 inv=vec3(1./${crystal.r.toFixed(2)},1./${(crystal.h/2).toFixed(2)},1./${crystal.r.toFixed(2)});
   vec3 q=localAxes(p)*inv;
   vec3 ray=localAxes(refract(-V,N,.701))*inv;
   float farSide=44.;
   for(int j=0;j<8;j++){
      vec3 face=vec3(j%2,(j/2)%2,j/4)*2.-1.;
      farSide=min(farSide,exitPlane(q,ray,face));
   }
   vec3 farPoint=q+farSide*ray;
   float t=clamp(-dot(q*vec3(1.,.42,1.),ray)/max(.00001,dot(ray*vec3(1.,.42,1.),ray)),0.,farSide);
   vec3 glow=q+t*ray;
   float r=dot(glow.xz,glow.xz)*1.51+.46*glow.y*glow.y;
   float vein=noise3((q+farPoint)*vec3(8.,4.,8.)+airTime*.016);
   float f=.68*noise3(q*vec3(28.,13.,28.))+.32*noise3(p*8.);
   float seam=min(abs(q.y),min(abs(q.x),abs(q.z)));
   float glint=1.-smoothstep(.0,.029,abs(farPoint.z));
   float shaft=exp(-7.63*r);
   float core=exp(-34.*r)*stonePulse(airTime);
   float facing=smoothstep(-.46,.86,dot(N,vec3(-.59,.39,.676)));
   float fresnel=1.-abs(dot(N,V));
   float side=smoothstep(-.38,.67,farPoint.x-farPoint.z+.6*farPoint.y);
   float wing=abs(glow.x*.73-glow.y*.65+glow.z*.81+.19*vein);
   float slant=exp(-wing*15.)*(.21+vein*.68);
   vec3 deep=vec3(.021,.088,.277)+dye*vec3(.044,.22,.561);
   vec3 tint=mix(vec3(.0,.14,.341),vec3(.0,.47,.523),side);
   vec3 rgb=deep*(.56+.41*facing+.29*f)+tint*(.21+.42*vein+.18*glint);
   rgb+=vec3(.012,.30,.321)*shaft+vec3(.27,.46,.38)*core;
   rgb+=vec3(.013,.118,.211)*slant+vec3(.11,.49,.63)*fresnel*fresnel;
   rgb+=vec3(.21,.28,.32)*(1.-smoothstep(.0,.012+fwidth(seam),seam))*(.38+.61*facing);
   rgb+=vec3(.18,.34,.26)*smoothstep(.67,.88,f)*(.28+.52*shaft);
   // Light follows the roots upward from the black stone's level.
   float wave=powerUp*2.1-.55-.038*y;
   rgb*=mix(vec3(.47,.55,.67),vec3(1.),smoothstep(-.15,.94,wave));
   rgb+=vec3(.18,.48,.52)*exp(-sq((wave-.41)*4.3))*(.34+.66*shaft);
   gl_FragColor=vec4(mix(rgb,vec3(.11,.46,.63),.38*mist(length(eye))),1.);
 }`
const lamps=`
 void main(){
   float d=distance(cameraPosition-origin,p);
   vec3 offset=p-slab;
   float a=.924+.09*sin(dot(p,vec3(6.,4.,2.)))+.085*sin(1.4*airTime-3.*offset.y+.87*offset.x);
   float q=distance(offset,vec3(-.37,1.34,1.09));
   float threshold=.71*clamp(.19*q+.034*abs(offset.x),0.,1.);
   float ramp=smoothstep(threshold,threshold+.271,powerUp);
   float front=exp(-sq((powerUp-threshold-.125)*16.));
   vec3 day=dye*(.091+.909*ramp)*(a+.17*exp(-q*2.));
   day+=vec3(.17,.46,.55)*front;
   gl_FragColor=vec4(veil(day,d),1.);
 }`

export function lightingKit(){
 const {deck}=sanctum
 const uniforms={
   barkAtlas:{value:null},stoneAtlas:{value:null},printed:{value:0},
   soles:{value:Array.from({length:4},()=>v(0,1000,0))},
   carpet:{value:null},origin:{value:v(crystal.x,crystal.y,crystal.z)},powerUp:{value:1},
   slab:{value:v(...lectern)},deck:{value:deck},airTime:{value:0}
 }
 function material(fragment,defines={}){
   const mat=new T.ShaderMaterial({uniforms,defines,vertexShader:vertex,
     fragmentShader:field+fragment,vertexColors:true,side:T.DoubleSide})
   if(defines.WOOD)mat.defaultAttributeValues.fibre=[0,0]
   return mat
 }
 return {stone:material(base),gear:material(base,{IRIS:1}),wood:material(base,{WOOD:1}),gem:material(jewel),
   lit:material(lamps),active:uniforms.powerUp,airTime:uniforms.airTime,foot:{value:v(0,0,200)},companion:{value:v(0,0,200)}}
}
