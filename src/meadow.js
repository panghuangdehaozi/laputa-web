import * as T from 'three'
const {abs,PI:pi,cos,sin,atan2,max,min,sqrt,floor,ceil,round}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const dist=(x,z)=>sqrt(x*x+z*z)
const sat=t=>max(0,min(1,t))
const mix=(a,b,t)=>a+(b-a)*t
function S(a,b,t){t=sat((t-a)/(b-a));return t*t*(3-2*t)}
function rand(seed){return (a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}}
const table=new Float32Array(65536),noiseSeed=rand(16225)
for(let i=0;i<table.length;i++)table[i]=noiseSeed()
const hash=(x,y)=>table[(x&255)+((y&255)<<8)]
function noise(x,y){
 let i=floor(x),j=floor(y),u=S(0,1,x-i),v=S(0,1,y-j)
 return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
}
function rect(x,z,w,h){
 let a=abs(x)-w,b=abs(z)-h
 return a<0||b<0?max(a,b):sqrt(a*a+b*b)
}
const extent=52,size=624,step=104/size
const fieldUV=(x,z)=>(floor((x+extent)/step)+size*floor((z+extent)/step))*4

// Shared root, growth and path data. Positive distances are plantable. Paths
// follow the actual slabs, including the two widths of stair approaches.
export function seedMap({U,basins,porticos,fieldBeds,rootGrid,rootKey,stock,obstacles}){
 const data=new Uint8Array(size*size*4),fringe=new Uint8Array(size*size)
 const pots=fieldBeds.filter(([p,r])=>r>1&&p.y>30)
 const pillars=obstacles.filter(o=>o.p.y>30&&o.p.y<30.5&&o.w<.3&&o.d>.35)
 const saplings=stock.trees.filter(([p])=>p.y>29)
 let c0=0
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=-extent+step*(i+.5),z=-extent+step*(j+.5),r=dist(x,z)
   if(r>51.2||r<8)continue
   const a=atan2(x,z),k=round(a*6/pi),u=a-k*pi/6
   const arc=min(abs(r-38.9)-1.915,abs(r-21)-1.075,abs(r-47)-1.075)
   const along=r*cos(u),across=r*sin(u)
   const main=k%2!==0
   const spread=main?min(.527,max(0,.864*(along-49.652))):0
   const spoke=main?rect(across,along-35.657,1.59+spread,15.267):rect(across,along-35,1.15,14.61)
   const road=min(arc,spoke)
   // Keep margins around steps, the arcades and masonry.
   let shore=20,gap=min(49.76-r,road)
   for(let b of basins)shore=min(shore,dist(x-b.x,z-b.z)-b.r-.304)
   gap=min(gap,shore)
   for(let b of porticos){
     let dx=x-b.p.x,dz=z-b.p.z,q=dx*b.c-dz*b.s,s=dx*b.s+dz*b.c,t=b.scale
     gap=min(gap,rect(q,s-.1*t,7.28*t,7.79*t),rect(q,s-9.31*t,4.59*t,2.11*t))
   }
   for(let o of pillars){
    if(abs(x-o.p.x)>2.4||abs(z-o.p.z)>2.4)continue
    gap=min(gap,rect((x-o.p.x)*o.c-(z-o.p.z)*o.s,(x-o.p.x)*o.s+(z-o.p.z)*o.c,o.w,o.d))
   }
   for(let n=0;n<pots.length;n++){
     let p=pots[n][0]
     gap=min(gap,dist(x-p.x,z-p.z)-pots[n][1]-.076)
   }
   for(let n=0;n<saplings.length;n++){
     let p=saplings[n][0]
     gap=min(gap,dist(x-p.x,z-p.z)-saplings[n][1]*.315)
   }
   if(r<28&&rootGrid.has(rootKey(x,z))){
      // A walker needs clearance. Seedlings may grow right under a root.
      if(r>9.42&&gap>-.034){
         let spaces=0
         for(let [i,k] of [[0,1],[0,-1],[1,0],[-1,0],[.68,.68],[.68,-.68],[-.68,.68],[-.68,-.68]]){
            if(!rootGrid.has(rootKey(x+i*1.565,z+k*1.565)))spaces++
         }
         if(spaces>0||r>13.9)fringe[j*size+i]=Math.round(192+63*S(.09,.83,gap))
      }
      gap=-.17
   }
   // Slow variations in moisture, tufts and sun-scorched patches. The
   // smaller scales use an oblique grain to suggest the prevailing wind.
   let a0=noise(x*.091+7.66,z*.086+32.7)
   let a1=noise(x*.28-z*.126,z*.317+.517)
   let a2=noise(x*.767+z*.33,z*1.42-x*.282)
   let a3=noise(x*2.54,z*2.44)
   let water=1-S(.16,3.6,shore),old=1-S(12,27,r)
   let variety=.56*a0+.21*a1+.14*a2+.09*a3
   let windrow=.53*a1+.27*a2+.20*a3
   let green=sat(1.48*variety-.239+water*.095+.14*old)
   let growth=.28+.539*S(.22,.76,windrow)+.18*green+.16*water-.136*water*S(.394,.636,a1)
   let stress=S(-.24,.94,gap+.778*(a2-.41)+.275*(a3-.51))
   growth=sat(growth*(.31+.69*stress))
   let id=(j*size+i)*4
   data[id]=round(growth*255);data[id+1]=round(green*255)
   data[id+2]=round(sat(.5+gap*.384)*255);data[id+3]=round(sat(.5+road*.476)*255)
   if(gap>0)c0++
 }
 const map=new T.DataTexture(data,size,size,T.RGBAFormat,T.UnsignedByteType)
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true
 map.needsUpdate=true;U.sward={value:map}
 return {data,c0,fringe,at(x,z){
   if(abs(x)>=52||abs(z)>=52)return [0,0,-2,-2]
   const i=fieldUV(x,z)
   return [data[i]/255,data[i+1]/255,(data[i+2]/255-.5)/.384,(data[i+3]/255-.5)/.476]
 }}
}

export const breezeGL=`
#ifndef GARDEN_BREEZE
#define GARDEN_BREEZE
// A soft wake lags the moving skids. The same radial pressure drives
// the grass, flower stems, loose leaves and wavelets on the water.
uniform vec4 downwash;
uniform float stroke;
uniform vec4 pilotSight;
// Clear a tapered line of sight through the small flexible sprays. Never
// cut holes in architecture or tree-trunks that shorten the camera boom.
float sprayRoom(vec3 p,vec3 origin){
   if(pilotSight.w<.5)return smoothstep(.12,.43,distance(p,origin));
   vec3 beam=pilotSight.xyz-origin;
   float l2=max(.001,dot(beam,beam));
   vec3 v=p-origin;
   float t=clamp(dot(beam,v)/l2,0.,1.);
   float r=length(v-beam*t);
   float width=mix(.688,1.21,t)+.286*(1.-smoothstep(3.,12.,l2));
   if(pilotSight.w>1.5){
      // The body and the head need separate lines of sight. Let the
      // leaves close up below the elbows while keeping the face clear.
      vec3 span=v-beam*t;
      span.y=max(0.,abs(span.y-.236*t)-.373*t);
      return smoothstep(.255,.498,length(span));
   }
   return smoothstep(.9*width,width+.58,r);
}
vec3 wingAir(vec3 p){
  float h=downwash.y-p.y;
  if(downwash.w<.003||h>6.3||h<-.45)return vec3(0.);
  vec2 away=p.xz-downwash.xz;
  float d2=dot(away,away);
  if(d2>25.)return vec3(0.);
  float d=sqrt(d2);
  float r=3.43+.21*h;
  float k=downwash.w*smoothstep(-.45,.65,h)*(1.-smoothstep(1.65,6.3,h));
  k*=1.-smoothstep(r*.357,r,d);
  float pulse=.878+.113*sin(stroke-3.72*d-.28*h)+.063*cos(.42*stroke-2.34*d+.95*away.y);
  vec2 dir=away/(d+.043);
  dir+=vec2(dir.y,-dir.x)*.195*sin(.572*stroke-1.731*d);
  return k*pulse*vec3(dir,.59+.41*max(0.,1.-d/3.91));
}
uniform int shadowCount;
uniform vec4 feet[8];
uniform vec4 skid;
uniform float shoeY;
uniform vec4 treads[6];
uniform int treadCount;
vec3 footAir(vec3 p){
  vec3 force=vec3(0.);
  for(int i=0;i<4;i++){
     if(i>=shadowCount*2)break;
     vec4 f=feet[i];
     vec3 gap=p-f.xyz;
     float d2=dot(gap.xz,gap.xz);
     if(d2>.26||abs(gap.y)>.49||f.w<.03)continue;
     float d=sqrt(d2);
     float k=f.w*(1.-smoothstep(.121,.506,d))*(1.-smoothstep(.15,.49,abs(gap.y)));
     force+=k*vec3(gap.xz/(.03+d),1.);
  }
  // A stem is still bent a moment after the sole has left it. Match
  // the strongest impulse at this stem so overlapping steps do not add.
  if(treadCount>0&&abs(p.y-30.08)<.36&&distance(p.xz,pilotSight.xz)<9.){
    for(int j=0;j<6;j++){
       if(j>=treadCount)break;
       vec4 mark=treads[j];
       vec2 delta=p.xz-mark.xy;
       float d2=dot(delta,delta);
       if(d2<mark.z*mark.z){
          float d=sqrt(d2);
          float pressure=mark.w*(1.-smoothstep(.109,mark.z,d));
          if(pressure>force.z)force=vec3(pressure*delta/(.039+d),pressure);
       }
    }
  }
  if(abs(p.y-shoeY)<.43){
    vec2 r=p.xz-skid.xy;
    vec2 across=vec2(skid.z,-skid.w),forward=skid.wz;
    vec2 uv=vec2(dot(r,across),dot(r,forward));
    vec2 delta=uv-vec2(sign(uv.x)*.788,clamp(uv.y,-1.18,1.414));
    float d=length(delta);
    float k=1.-smoothstep(.059,.242,d);
    force+=k*vec3((across*delta.x+forward*delta.y)/(.02+d),1.);
  }
  return vec3(force.xy,min(1.,force.z));
}
// A crest travels across the island at about 6 m/s. Between two
// gusts there is a perceptible lull. Trunks, petals and grass share
// the same travelling phase but have different flex and recovery.
float breath(vec2 p,float seconds){
 vec2 local=p-vec2(-7.,30.);
 float crosswind=dot(local,vec2(-.622,.783));
 float t=seconds-.169*dot(local,vec2(.783,.622))+.183*sin(.437*crosswind+.63*seconds);
 float phase=.763*t-.36+.416*sin(.341*t)-.25*sin(.19*t);
 float crest=smoothstep(-.183,.974,sin(phase));
 float tail=.386*smoothstep(.47,.988,sin(phase-1.19));
 float e=max(crest,tail)*(.878+.142*cos(.39*t-.17));
 float ripples=.754+.18*sin(3.12*t+.27*crosswind)+.106*sin(5.37*t-.47*crosswind);
 return .048+.027*sin(t*2.67)+e*ripples;
}
vec3 willowWind(vec3 p,float tip,float seconds){
 float t=seconds+.046*(p.y-30.)-.398*tip;
 float surge=breath(p.xz,t);
 float phase=dot(p.xz,vec2(.151,.093));
 float arc=sin(.54*p.x+.242*p.z-1.666*t);
 float wave=.56*sin(phase-t*1.23)+.31*sin(phase*.631-t*.834);
 vec3 d=vec3(tip*(.161*wave+.681*(surge-.16)+.087*arc),
             tip*(.032+.156*surge)*surge,
             .091*cos(phase-.77*t)+.649*surge-.108*arc);
 return tip*d;
}
#endif
`
export const windGL=breezeGL+`
uniform sampler2D sward;
#ifndef TALL_LEAVES
uniform sampler2D filteredSun;
uniform vec3 light;
#endif
vec3 palette(float cold,float hue){
  vec3 hay=mix(vec3(.665,.66,.302),vec3(.449,.629,.225),smoothstep(.02,.36,cold));
  hay=mix(hay,vec3(.168,.483,.263),smoothstep(.26,.946,cold));
  return hay*vec3(.966+.193*hue,.95+.122*hue,.85+.254*hue);
}
float gardenSun(vec3 p){
 vec2 uv=(p.xz-(light.xz/light.y)*(p.y-30.065))/104.+.5;
 return textureLod(filteredSun,uv,.075).r;
}
vec3 riverLight(vec3 p){
 vec2 uv=p.xz/104.+.5;
 float wet=textureLod(filteredSun,uv,.42).b;
 float ripple=.304*sin(6.03*p.z+.786*tm+2.81*p.x)+.288*sin(4.87*p.x-1.03*tm-3.14*p.z)+.41*sin(2.51*p.z+1.519*tm+.29*p.x);
 ripple+=.4*cos(13.91*p.y-1.847*tm+3.21*p.z);
 return vec3(.096,.135,.123)*wet*(.56+.587*smoothstep(.06,.73,ripple));
}
`
export const meadowGL=windGL+`
vec3 lawnWash(vec3 p,vec4 bed,float mottling){
 vec2 u=p.xz;
 float w=breath(u,tm);
 vec3 first=texture2D(meadow,u*.1644).rgb;
 vec3 second=texture2D(meadow,mat2(.88,-.44,.44,.88)*u*.454).rgb;
 float water=.564*first.g+.436*second.g;
 float patchiness=.69*water+.31*mottling;
 float edge=1.-smoothstep(.455,.636,bed.b+.074*(second.g-.58));
 float sky=gardenSun(p);
 vec3 turf=palette(bed.g,second.g);
 float grain=.726+.496*patchiness+.167*(second.r-.55);
 vec3 groundColor=grain*vec3(.768,.855,.726)+first*.196;
 turf*=groundColor*(.837+.107*bed.r+.054*w);
 // Watercolour, leaf litter and the shadow under a dense thatch.
 float proximity=1.-smoothstep(3.,17.,distance(eye,p));
 vec3 strokes=texture2D(meadow,mat2(.91,.3,-.3,.91)*u*.765-.328).rgb;
 float clump=smoothstep(.23,.79,bed.r);
 float root=proximity*(.714+.286*clump);
 vec3 crumbs=mix(strokes,second,.4);
 vec3 wash=vec3(.281,.411,.223)*.71+.51*crumbs;
 turf*=mix(vec3(1.),vec3(.714,.801,.836)+.193*(wash-.52),root);
 turf+=vec3(.143,.126,.064)*smoothstep(.66,.913,crumbs.g)*proximity;
 turf=mix(turf,vec3(.531,.468,.262)*grain,.49*edge);
 float distancePaint=smoothstep(11.,66.,distance(eye,p));
 vec3 velvet=mix(turf,turf*(.863+.465*first.g),.713);
 float stain=.59*first.r+.175*second.r+.235*mottling;
 velvet=mix(velvet,first*vec3(.944,.97,.863),.354);
 velvet+=vec3(.128,.147,.063)*smoothstep(.431,.817,stain);
 velvet*=.785+.426*smoothstep(.194,.734,stain);
 turf=mix(turf,velvet,distancePaint);
 vec3 pool=turf*vec3(.514,.711,.864)+vec3(.013,.061,.087);
 vec3 gold=turf*vec3(1.093,1.054,.964)+vec3(.061,.048,.017)*w;
 return mix(pool,gold,sky)+riverLight(p)*(1.-.67*sky);
}
`


// All instances consist of seven bent, tapering ribbons. The seed and the
// local soil control their habit. Attribute order is also a continuous LOD.
const grassVS=`
attribute vec4 germ,habit,fan;
varying vec3 color,point;
varying vec3 leafT;
uniform float tm;
uniform vec3 eye;
uniform float walking;
`+windGL+`
void main(){
   float t=position.y,t2=t*t;
   #ifdef DEW
    t=.741;t2=t*t;
   #endif
   vec2 foot=germ.xy;
   vec3 center=vec3(foot.x,30.031,foot.y);
   float freq=max(.577,1./projectionMatrix[1][1]);
   float distanceToEye=distance(center,eye)*freq;
   float cut=1./(1.+pow(max(.0,distanceToEye-1.)/7.6,2.));
   cut*=1.-smoothstep(31.,53.,distanceToEye);
   float view=1.-smoothstep(.71,1.,germ.w/(cut+.0001));
   if(pilotSight.w>1.5&&eye.y<30.677){
      float height=eye.y-30.03;
      view*=mix(.363,1.,smoothstep(.062,.459,length(foot-eye.xz)+max(0.,height-.343)));
   }
   float id=fan.x,seed=germ.z;
   float a=seed+id*2.4+.31*sin(id*seed);
   float u=fract(habit.z*15.728+id*.368);
   float v=fract(habit.z*71.82+id*.811);
   vec2 radial=vec2(cos(a),sin(a));
   float turn=a+v*2.31+t*(u-.29)*.851;
   vec2 tangent=vec2(-sin(turn),cos(turn));
   vec2 offset=radial*fan.y*(.54+.98*u);
   vec2 xz=foot+offset;
   float field=breath(xz,tm);
   float wave=sin(1.7*tm-dot(xz,vec2(.63,.24))+.15*seed);
   float rush=sin(tm*3.94-xz.y*3.21+xz.x*1.8+id*2.+seed);
   // A fan of broad swords in a hollow, finer and more curled on a dry bank.
   float variety=smoothstep(.16,.873,habit.z+.37*(habit.w-.5));
   float height=habit.x*fan.z*(.72+v*.504)*view;
   float width=habit.y*fan.w*(.74+.46*u)*mix(1.62,1.,cut);
   float widthAt=width*position.z*(.764+.434*variety);
   vec2 air=vec2(.057,.032)+vec2(.742,.653)*field;
   air+=vec2(.071,-.102)*wave*(.493+field);
   air+=vec2(.121,-.093)*rush*field*(.24+.62*t);
   tangent+=vec2(-.17,.22)*t2*field*(wave+.33*rush);
   // Tips yield around the walker and spring back as distance increases.
   vec2 stepFrom=xz-eye.xz;
   float push=walking*(1.-smoothstep(.083,.477,length(stepFrom)));
   vec2 lean=radial*(.097+u*.358+.284*variety)+air*(1.13-.263*variety);
   lean+=vec2(-.136,.164)*wave*t2*(1.-variety)*(.5+.42*field);
   lean+=.82*stepFrom/(.019+length(stepFrom))*push;
   vec3 base=vec3(xz.x,30.062,xz.y);
   vec3 wash=wingAir(base),footfall=footAir(base);
   lean+=1.17*wash.xy+.85*footfall.xy;
   push=min(1.,push+.53*wash.z+footfall.z);
   vec3 p=vec3(xz.x,30.014,xz.y);
   #ifndef DEW
   p.xz+=tangent*position.x*widthAt*view;
   #endif
   p.xz+=height*(t*.105+t2*.894)*lean;
   p.y+=height*t*(1.-.053*t-.167*t*min(dot(lean,lean),1.76)-.086*t2*variety*variety-push*.57*t2);
   point=p;
   float sun=gardenSun(center+vec3(offset.x,0.,offset.y));
   float hue=habit.w;
   vec3 turf=palette(hue,u);
   float side=.694+.307*v+.061*position.x;
   vec3 spring=mix(vec3(.727,.766,.39),vec3(.34,.704,.307),hue);
   spring+=vec3(.07,.073,.035)*(u-.5);
   vec3 tip=mix(spring,vec3(.948,.888,.534),.595*smoothstep(.58,.94,u));
   vec3 blade=mix(turf*vec3(.695,.769,.741),spring,smoothstep(.04,.79,t));
   blade=mix(blade,tip,smoothstep(.52,1.,t));
   float hay=smoothstep(.893,.993,fract(id*.681+habit.z*2.88))*smoothstep(.05,.83,t);
   blade=mix(blade,vec3(.854,.709,.345),hay*(.753-.514*hue));
   float flicker=.103*wash.z*t+.135*field*t+.107*field*t2*max(0.,wave);
   vec3 shine=blade*(side+flicker)*vec3(1.068,1.016,.962);
   vec3 shade=blade*vec3(.502,.698,.887)*(side+.063*field)+vec3(.013,.052,.087);
   color=mix(shade,shine,sun)+riverLight(p)*(.483+.59*t)*(1.-.67*sun);
   color+=vec3(.126,.096,.067)*t2*field*(sun+.28);
   float ribbon=smoothstep(.317,.868,field)*smoothstep(.323,1.,t);
   float lightBand=smoothstep(.371,.986,.5+.5*dot(tangent,vec2(-.598,.802)));
   color+=vec3(.147,.138,.078)*lightBand*sun*(.29+.78*ribbon)*t;
   color-=vec3(.023,.028,.009)*(1.-lightBand)*t2;
   // Translucent tips glow on the side that faces away from the sun.
   vec3 incident=normalize(center-eye);
   float halo=smoothstep(.38,.94,dot(incident,vec3(.622,.63,.465)));
   color+=vec3(.117,.066,.029)*sun*(.16+halo)*smoothstep(.51,1.,t);
   #ifdef DEW
    vec2 corners=position.xy;
    vec4 projected=viewMatrix*vec4(p,1.);
    float d=distance(eye,p);
    float radius=(.0037+.0057*variety)*smoothstep(.083,.194,height)*(1.-smoothstep(2.32,6.2,d));
    // In the light, a drop forms a little lens on the tapered edge.
    projected.xy+=radius*vec2(.911,1.094)*corners;
    projected.z+=radius*.61;
    gl_Position=projectionMatrix*projected;
    leafT=vec3(corners,sun);
    point=(viewMatrix*vec4(.48*light-.18*normalize(p-eye),0.)).xyz;
   #else
    leafT=vec3(position.x,t,v);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   #endif
}`
const grassFS=`varying vec3 point,color;varying vec3 leafT;
uniform sampler2D floss;
void main(){
 vec3 c=color;
 float d=distance(eye,point),x=leafT.x,t=leafT.y;
 if(d<6.7){
    float a=fwidth(x);
    float nerve=(1.-smoothstep(.034,.11+a,abs(x+.075)))*(1.-smoothstep(.071,.395,a));
    float flute=smoothstep(.077,.22,t)*(1.-smoothstep(.76,.986,t));
    float glint=nerve*flute*(1.-smoothstep(.9,6.7,d));
    c+=vec3(.081,.074,.043)*glint;
    vec2 q=vec2(.686+.163*leafT.z+.029*x+.093*t,.031+.433*t);
    vec3 brush=texture2D(floss,q).rgb;
    float stroke=(dot(brush,vec3(.48,.45,.07))-.462)-.106*t;
    float ridge=smoothstep(-.04,.098,x)*.071-.041;
    float curl=.033*sin(19.1*x+2.719*t+leafT.z*11.);
    float edge=smoothstep(.761,.985,abs(x))*smoothstep(.141,.661,t);
    float close=1.-smoothstep(1.,6.7,d);
    c*=1.+(.376*stroke+ridge+curl*(1.-smoothstep(.041,.159,a)))*close;
    c+=vec3(.111,.089,.044)*close*(edge+.581*glint);
 }
 float low=shelterAt(point+vec3(0.,.716,0.));
 c*=bounceTint(low*(.792-.174*t),.42);
 if(d>46.)c=air(c,point);
 gl_FragColor=vec4(c,.11);
}`

function seedBlade(){
 let pts=[],angles=[],indices=[]
 const u=rand(8172)
 for(let j=0;j<7;j++){
    let i=pts.length/3,d=j<1?.006:u(.027,.096),h=j<1?1.19:u(.69,1.14),w=u(.76,1.13)
    for(let [t,s] of [[0,.66],[.389,1.],[.741,.546]]){
       for(let x of [-1,1]){pts.push(x,t,s);angles.push(j,d,h,w)}
    }
    pts.push(0,1,0);angles.push(j,d,h,w)
    indices.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4,i+4,i+3,i+5,i+4,i+5,i+6)
 }
 return {position:new T.Float32BufferAttribute(pts,3),fan:new T.Float32BufferAttribute(angles,4),index:new T.Uint16BufferAttribute(indices,1)}
}

const dewFS=`
 varying vec3 point,color;varying vec3 leafT;
 void main(){
   vec2 q=leafT.xy;
   float a=dot(q,q);
   if(a>1.)discard;
   float sun=leafT.z;
   float rim=1.-sqrt(max(.0,1.-a));
   vec3 drop=mix(color*vec3(.596,.719,.925),vec3(.796,.959,1.),rim*.692);
   drop=mix(drop,vec3(.476,.847,.878),.27+.22*q.y);
   float glint=1.-smoothstep(.004,.138,dot(q-point.xy,q-point.xy));
   float glow=1.-smoothstep(.01,.241,dot(q+point.xy*1.279,q+point.xy*1.279));
   drop+=vec3(1.,.96,.859)*(glint+.419*glow)*(.49+.51*sun);
   drop+=vec3(.241,.253,.193)*smoothstep(.478,.88,sun);
   gl_FragColor=vec4(drop,.097);
 }`
function dewOnGrass(chosen,template,add,shader){
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,-1,1,0,1,1,0,1,-1,0],3))
 const fan=Array.from(template.fan.array.slice(0,4))
 geo.setAttribute('fan',new T.Float32BufferAttribute([...fan,...fan,...fan,...fan],4))
 geo.setIndex([0,2,1,0,3,2])
 const instances=new T.InstancedInterleavedBuffer(new Float32Array(chosen),8)
 geo.setAttribute('germ',new T.InterleavedBufferAttribute(instances,4,0))
 geo.setAttribute('habit',new T.InterleavedBufferAttribute(instances,4,4))
 geo.instanceCount=chosen.length/8
 const dew=add(geo,shader('#define DEW\n'+grassVS,dewFS))
 dew.frustumCulled=false
 return dew
}
export function growGrass({meadowMap,U,shader,add,paintGL}){
 const u=rand(121294),reed=rand(4914089)
 const template=seedBlade(),tiles=[],chosen=[]
 const mat=shader(grassVS,paintGL+grassFS)
 U.walking={value:0}
 const w=8,M=6.5,per=49,attempts=w*w*per
 const data=meadowMap.data
 // Within each tile insertion order is independent of spatial position. Every
 // shorter prefix is a uniform sample, so distance thinning does not make rows.
 for(let iz=-M;iz<M;iz++)for(let ix=-M;ix<M;ix++){
    const px=ix*w,pz=iz*w,r=dist(px+4,pz+4)
    if(r>55.77)continue
    const records=[]
    for(let j=0;j<attempts;j++){
       const x=px+u()*w,z=pz+u()*w,i=fieldUV(x,z)
       const gap=(data[i+2]/255-.5)/.384
       if(data[i]===0)continue
       const road=(data[i+3]/255-.5)/.476
       // Occasional tufts creep over the joints, leaving the footway free.
       let fringe=gap<.04
       if(fringe&&(road<-.092 || road>.17 || gap<-.131 || noise(x*2.18,z*2.27)+.71*gap<.44))continue
       let height=data[i]/255,hue=data[i+1]/255
       if(u()>.821+.195*height)continue
       let h=(.105+.102*height+.27*height*height)*u(.63,1.29)
       let width=u(.0064,.0152)*(.74+.45*height)
       if(fringe)h+=u(.016,.083)
       records.push(x,z,u(0,pi*2),0,h,width,u(),sat(hue+.26*(noise(x*1.46+5,z*1.92)-.5)))
    }
    if(r<35.6){
       for(let j=0;j<attempts;j++){
         const x=px+reed()*w,z=pz+reed()*w,i=fieldUV(x,z)
         const growth=meadowMap.fringe[i>>2]
         if(!growth)continue
         const verdure=noise(x*.683,z*.793)
         let h=reed(.094,.354)*(.493+.82*verdure)*growth/255
         let width=reed(.005,.012)
         records.push(x,z,reed(0,pi*2),0,h,width,reed(),.491+.462*verdure)
       }
    }
    if(!records.length)continue
    const count=records.length/8
    for(let j=0;j<count;j++){
      records[8*j+3]=(j+.05)/count
      if(j<count*.068&&records[8*j+4]>.146&&records[8*j+5]>.0088)
        chosen.push(...records.slice(j*8,j*8+8))
    }
    const g=new T.InstancedBufferGeometry()
    g.setAttribute('position',template.position)
    g.setAttribute('fan',template.fan);g.setIndex(template.index)
    let buf=new T.InstancedInterleavedBuffer(new Float32Array(records),8)
    g.setAttribute('germ',new T.InterleavedBufferAttribute(buf,4,0))
    g.setAttribute('habit',new T.InterleavedBufferAttribute(buf,4,4))
    g.instanceCount=count
    g.boundingSphere=new T.Sphere(V(px+4,30.32,pz+4),6.07)
    const o=add(g,mat)
    tiles.push({o,g,count})
 }
 const dew=dewOnGrass(chosen,template,add,shader)
 return (cam,mode)=>{
    dew.visible=abs(cam.position.y-30)<6.7&&dist(cam.position.x,cam.position.z)<56.31
    U.walking.value=mode==='walk'?1:0
    const freq=max(.577,1/cam.projectionMatrix.elements[5])
    for(const {o,g,count} of tiles){
       let d=max(0,g.boundingSphere.distanceToPoint(cam.position))*freq
       let factor=(1-S(31,53,d))/(1+(max(0,d-1)/7.6)**2)
       g.instanceCount=ceil(count*factor)
       o.visible=g.instanceCount>0
    }
 }
}
