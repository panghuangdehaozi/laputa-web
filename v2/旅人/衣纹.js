import {skylights} from '../叶隙.js'
import {panes,leafGaps,stoneBeam,lectern} from '../../v3/内景/投光.js'
import {gate,unitM,groundM,sanctum} from '../../v3/中轴.js'
import {billows} from './drape.js'
const flexible=`
attribute vec2 links;
attribute vec4 jointMix;
#ifdef PATTERN
attribute vec2 selvage;
varying float pressure;
#endif
uniform highp sampler2D paletteTex;
uniform float inside;
uniform vec4 rising;
mat4 pose(int n){
  return mat4(texelFetch(paletteTex,ivec2(0,n),0),texelFetch(paletteTex,ivec2(1,n),0),
              texelFetch(paletteTex,ivec2(2,n),0),texelFetch(paletteTex,ivec2(3,n),0));
}
mat4 bone(){
  #ifdef PATTERN
  pressure=0.;
  #endif
  mat4 first=pose(int(links.x));
  if(jointMix.w<.5)return first;
  float a=clamp(fract(jointMix.w)/.99,0.,1.);
  mat4 second=pose(int(jointMix.w));
  // Interpolate orientation around the common joint, rather than
  // shrinking the inside of a sharply bent knee to a flat ribbon.
  mat3 frame=mat3(first)*(1.-a)+mat3(second)*a;
  vec3 along=normalize(frame[1]);
  vec3 back=normalize(cross(frame[0],along));
  vec3 right=cross(along,back);
  mat3 basis=mat3(right,along,back);
  #ifdef PATTERN
  // Ease the excess fabric into the knee hollow on a deep squat.
  // Both panels share a cut edge at 160 mm above the joint. Apply the
  // correction on both sides, in the thigh's unposed coordinates.
  bool lower=abs(jointMix.y+.2625)<.0001||abs(jointMix.y+.285)<.0001;
  bool upper=abs(jointMix.x)>.054&&abs(jointMix.y)<.00001;
  vec3 ease=vec3(0.);
  if(lower||upper){
     bool boy=lower?jointMix.y<-.27:abs(jointMix.x)>.07;
     mat3 thigh=mat3(lower?first:second);
     vec3 shank=lower?second[1].xyz:pose(int(jointMix.w)+1)[1].xyz;
     float amount=smoothstep(boy?.285:.07,boy?.754:.65,-dot(thigh[1],shank));
     vec3 point=position-jointMix.xyz;
     // The volume below the knee is released in a standing pose. As the
     // leg folds, gather the loose panel against the shin and thigh.
     if(lower){
        // Radiating darts gather from the inside of the bent knee.
        // Distances here and in folds() use the flat pattern, 400 units/m.
        float load=smoothstep(-.78,.58,-dot(thigh[1],shank));
        float z=400.*point.z*(boy?1.56:1.);
        float y=400.*point.y;
        float side=sign(selvage.x);
        float arc=(.427+.064*side)*(z+42.)-.0023*z*z;
        float spread=(.268-.054*side)*(z+49.)+.0013*z*z;
        float a=1.-smoothstep(0.,8.92,abs(y-6.7-arc));
        float b=1.-smoothstep(0.,7.76,abs(y+4.8+spread));
        float c=1.-smoothstep(0.,6.84,abs(y+24.3+.334*z+.0069*z*z));
        float edge=1.-smoothstep(26.,55.,abs(z+4.));
        float pad=1.-smoothstep(32.,55.,abs(y));
        pressure=load;
        ease.x=-point.x*(.169*a+.138*b+.104*c)*edge*load*pad;
        point.x+=ease.x;
        float draw=smoothstep(-.45,.39,-dot(thigh[1],shank))*(1.-smoothstep(.062,.149,abs(point.y)));
        ease.z=-draw*(boy?0.254*max(0.,point.z):point.z*(point.z<0.?0.166:0.121));
        point.z+=ease.z;
     }
     if(amount>0.){
        vec2 axis=-vec2(dot(thigh[0],shank),dot(thigh[2],shank));
        float rear=dot(axis,point.xz)/max(.17,length(axis));
        float y=point.y+(upper?(boy?.285:.2625):0.);
        float weight=smoothstep(boy?-.196:-.144,boy?-.145:-.106,y)*
                     (1.-smoothstep(boy?.191:.158,boy?.245:.231,y));
        ease.z+=max(0.,rear)*weight*amount*(boy?.565:.545);
     }
  }
  vec3 pivot=mix((first*vec4(jointMix.xyz,1.)).xyz,second[3].xyz,a);
  return mat4(vec4(right,0.),vec4(along,0.),vec4(back,0.),vec4(pivot+basis*(ease-jointMix.xyz),1.));
  #else
  vec3 elbow=second[3].xyz;
  return mat4(vec4(right,0.),vec4(along,0.),vec4(back,0.),vec4(elbow+along*jointMix.y,1.));
  #endif
}`
// Negative classes are the left and right hands. Forearm vertices are
// outside the reach of the grip and stay on the sleeve side of the seam.
export const fitClass=j=>/^(hand|palm|thumbTip|thumb|finger)-?1(_|$)/.test(j.name)?(j.name.includes('-')?-1:-2):/^(hips|leg|knee)/.test(j.name)?1:/^braid.+_6$/.test(j.name)?6:/^braid/.test(j.name)?2:j.name==='pouch'?3:j.name==='waist'?4:/^arm/.test(j.name)?5:0

const fabric=`
attribute float fitPart;
uniform vec4 clothFlow;
${billows}
vec3 flex(vec3 p){
 if(fitPart>.5&&fitPart<1.5){
    vec3 cut=vec3(p.xy+selvage,p.z)*400.;
    p+=biasFold(cut).xyz*.0025;
 }
 if(fitPart<3.5)return p;
 float wind=clothFlow.x,walk=clothFlow.y,t=clothFlow.z;
 float v=.87*wind+.29*walk;
 if(v<=.001)return p;
 float a=19.71*t+25.9*p.x-17.33*p.z+12.161*p.y;
 float q=sin(a)+.54*sin(a*.69-5.6*p.z)+.14*cos(2.39*a);
 if(fitPart<4.5){
   float edge=(1.-smoothstep(-.046,.063,p.y))*clothFlow.w;
   float k=v*edge*edge;
   p.x+=sign(p.x)*k*(.0026+.00184*q);
   p.z-=k*(.0055+.0026*q)*(1.-smoothstep(-.06,.081,p.z));
   p.y+=k*(.0042+.0045*q+.0029*sin(p.x*38.+9.61*t));
   float silk=(1.-clothFlow.w)*v*smoothstep(.009,.059,p.y)*(1.-smoothstep(.119,.168,p.y));
   p.z+=silk*(.0063*q-.0047);
   p.x*=1.+silk*(.024+.034*cos(a*.741));
   p.y+=silk*.0037*sin(a*.832+11.*p.x);
 }else if(fitPart<5.5){
   float cuff=mix(-.325,-.239,clothFlow.w);
   float k=smoothstep(cuff,cuff+.045,p.y)*(1.-smoothstep(-.135,-.052,p.y))*v;
   // A gust propagates from the supported shoulder towards the hem.
   // The lower half of the full sleeve catches more air than a tight roll.
   float gust=mix(1.,.51,clothFlow.w)*smoothstep(.349,.916,wind);
   float grain=12.473*t+55.016*p.y-7.316*p.z;
   float swell=sin(grain)+.536*sin(1.413*grain-23.43*p.x+.55);
   float lift=k*gust;
   p.xz*=1.+k*(.053*q+.034*sin(a-5.))+lift*(.064+.114*swell);
   p.z-=k*(.0051+.0039*cos(a*.531))+lift*(.0074+.0051*swell);
   p.y+=k*.0035*sin(a*.844)+lift*.0081*cos(.841*grain+.312);
 }else{
   float wing=smoothstep(.012,.033,abs(p.x))*(1.-smoothstep(.026,.046,abs(p.y)));
   float end=smoothstep(.012,.086,-p.y);
   float note=13.527*t+38.43*p.y+29.22*p.x;
   float k=wing*(.132+.904*v);
   p.y+=k*(.0049*q+.0026*cos(.643*note+.781));
   p.z-=k*(.0054+.00245*q-.0019*cos(.938*note+16.66*p.z));
   p.x+=end*end*v*(.0035*q+.0047*cos(note));
   p.z+=end*v*(.00672*sin(note+.314)-.0038);
 }
 return p;
}
`
const sleeves=flexible+fabric+`
#include <clipping_planes_pars_vertex>
uniform float tm;
attribute vec4 glaze;
attribute float cavity;
varying float patina;
varying vec3 localPt,rawN;
varying vec4 shadeInk;varying vec3 place,rest,N;
varying vec3 portraitAxis;

varying float padForce;
varying vec3 eye;
uniform mat4 toLocal;
// Both riders share local coordinates with the hinged pan. Stationary
// benches still use their separate flat support surface below.
vec3 seatContact(vec3 p){
 if(fitPart<.5||(fitPart>3.5&&fitPart<5.5)||padSeat.w<=0.)return p;
 vec3 q=p;
 float y=q.y-padSeat.x;
 float z=q.z-padSeat.y;
 float x=abs(q.x);
 if(fitPart<1.5){
    // A padded seat is a unilateral contact constraint. The cloth can
    // squash against it or roll over the edge but the cushion cannot pull.
    // Superelliptic top sewn to the actual rounded edge of the upholstery.
    vec2 r=abs(vec2(x,z+.03024))/vec2(.21336,.15036);
    vec2 profile=pow(min(r,vec2(2.)),vec2(3.89105));
    float level=profile.x+profile.y;
    float lip=.06384*padSeat.z*(1.-pow(max(.173,1.-.969*level),.257))-.00024;
    lip-=.00345*(1.-smoothstep(.081,.402,abs(level-.751)));
    float contact=(1.-smoothstep(1.042,1.768,level))*smoothstep(-.182,-.097,y);
    float d=y+lip;
    q.y+=contact*.5*(sqrt(d*d+.000006)-d)*(1.-smoothstep(.012,.08,y));
 }else if(fitPart<2.5||fitPart>5.5){
    // The plaits slide up the rounded rear cushion at low air speeds.
    vec2 centre=vec2(.235,.392);
    vec2 r=vec2(-z,y)-centre;
    vec2 expand=vec2(.099,.047);
    float v=length(r/expand);
    vec2 push=r/(.0001+v);
    float weight=(1.-smoothstep(.141,.212,x))*.5*(1.-v+sqrt((v-1.)*(v-1.)+.00013));
    q.yz+=vec2(push.y,-push.x)*weight;
 }else if(fitPart<3.5){
    // The canvas compresses against the seat, leaving the two rigid
    // rings and their stitched returns above it on the bag frame.
    if(y>=.117)return p;
    float hem=1.-smoothstep(.072,.117,y);
    float edge=padSeat.y-.109;
    float h=edge-q.z;
    q.z+=hem*.46*(h+sqrt(h*h+.00012))*(1.-smoothstep(.16,.235,x));
    // The gusset unfolds under its own weight, then flattens against the
    // cushion. The lower piping and thread follow the same pressure field.
    vec2 r=pow(min(vec2(2.),abs(vec2(x,q.z-padSeat.y+.03024))/vec2(.21336,.15036)),vec2(3.89105));
    float load=1.-smoothstep(.014,.087,y);
    float level=r.x+r.y;
    float lip=.06384*padSeat.z*(1.-pow(max(.231,1.-.965*level),.257))-.00104;
    lip-=.00331*(1.-smoothstep(.114,.412,abs(level-.75)));
    float d=y+lip-.0181*load;
    q.y+=hem*smoothstep(.118,.153,x)*(1.-smoothstep(.92,1.5,level))*(.5*(sqrt(d*d+.000024)-d)-.0181*load);
 }
 return mix(p,q,padSeat.w);
}
void main(){
 mat4 m=bone();
 place=(m*vec4(flex(position),1.)).xyz;
 rest=400.*vec3(position.xy+selvage,position.z);
 // The drop pivots on a live joint. Let the two strands and their
 // ferrule follow that socket, keeping the ends at the collar fixed.
 if(rising.w>.001 && abs(links.x-rising.z)<.1 && clothFlow.w<.5 &&
    (glaze.w==3.||glaze.w==7.5) && rest.z>18. && abs(rest.x)<19.){
    float carry=1.-smoothstep(402.,427.,rest.y);
    place+=mat3(m)*vec3(0.,rising.xy)*carry;
 }
 portraitAxis=m[0].xyz;
 padForce=0.;
 if(padSeat.x>.05&&padSeat.w>.001){
    place=seatContact(place);
    padForce=padSeat.w*(1.-smoothstep(.001,.028,abs(place.y-padSeat.x)));
 }else if(padSeat.w>.001&&(abs(fitPart-1.)<.1||abs(fitPart-3.)<.1)){
    float contact=1.-smoothstep(padSeat.z-.025,padSeat.z+.012,place.z);
    float floorY=padSeat.y;
    float cushion=contact*padSeat.w*smoothstep(.296,.364,place.y);
    float under=place.y-floorY;
    float lift=max(.0,max(-under,.011-abs(under)*.672));
    place.y+=cushion*lift;
    place.x+=sign(place.x)*cushion*.433*lift;
    padForce=cushion*(1.-smoothstep(-.019,.046,under));
 }
 eye=(toLocal*vec4(cameraPosition,1.)).xyz;
 N=mat3(m)*(glaze.w>13.18&&glaze.w<13.39?normalize(.21*normal+.79*normalize((position-vec3(0.,.146,.006))*vec3(1.07,.88,1.))):normal);
 shadeInk=glaze;
 patina=cavity;localPt=position;rawN=normal;
 #if NUM_CLIPPING_PLANES > 0
    vClipPosition=-(modelViewMatrix*vec4(place,1.)).xyz;
 #endif

 #ifdef LINES
   vec4 e=modelViewMatrix*vec4(place,1.);
   float r=min(.000248, .00131*abs(e.z)/max(1.,projectionMatrix[1].y));
   e.xyz+=mat3(modelViewMatrix)*N*r*10.;e.z-=r*.66;
   gl_Position=projectionMatrix*e;
   if((glaze.w>5.14&&glaze.w<6.46)||abs(glaze.w-.375)<.0001)gl_Position=vec4(2.,2.,2.,1.);
 #else
   gl_Position=projectionMatrix*modelViewMatrix*vec4(place,1.);
 #endif
}
`
// The film patterns are in metres. Keep the rig in a stable local frame,
// so its creases and the painted face do not change across city tiles.
// Reserve a small alpha step on the opaque, submerged costume and line
// work. This marks the covered pixels for the depth copy without a new
// texture or a second draw of either character.
const wetMask=`
uniform vec3 wetness;
float coverage(vec3 q){
   return wetness.z>0.&&q.y<wetness.z+.052?251./255.:1.;
}
`
const paints=wetMask+`
varying vec3 eye;
uniform vec3 light;
uniform mat4 cityShade,ownShade;
uniform sampler2D district,castInk;
uniform float shadowTile;
uniform float dayEnd,sunTime,upperLeaves,roomLight;
uniform vec4 writing;
uniform vec3 sunDirection;
uniform mat4 gardenPose;
uniform sampler2D leafField;
uniform float stillAir;
${skylights}
${panes}
${leafGaps}
${stoneBeam}
float hash21(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.11369,.13787,.09987));
  p3+=dot(p3,p3.zyx+19.19);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
   vec2 q=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash21(q),hash21(q+vec2(1,0)),f.x),mix(hash21(q+vec2(0,1)),hash21(q+vec2(1,1)),f.x),f.y);
}
float townLight(vec3 p){
   vec3 sh=(cityShade*vec4(p,1.)).xyz;
   if(any(lessThan(sh,vec3(.002)))||any(greaterThan(sh,vec3(.998))))return 1.;
   vec2 dim=vec2(textureSize(district,0)),t=sh.xy*dim-.5,b=floor(t),f=fract(t);
   vec4 ok=vec4(1.);
   for(int j=0;j<4;j++){
      vec2 uv=(b+vec2(mod(float(j),2.),float(j/2))+.5)/dim;
      float datum=dot(textureLod(district,uv,0.),vec4(.99609375,.00389099,.000015198,.0000000596));
      ok[j]=step(sh.z-.000006,datum);
   }
   return mix(mix(ok.x,ok.y,f.x),mix(ok.z,ok.w,f.x),f.y);
}
// Both actors share a depth atlas. Clamp the footprint to the active
// tile before fetching, including the off-screen and seated cases.
float softCast(vec3 p){
   vec3 uv=(ownShade*vec4(p,1.)).xyz;
   vec2 tile=vec2(textureSize(castInk,0))*vec2(.5,1.);
   vec2 xy=clamp(uv.xy*tile-.5,vec2(0.),tile-1.);
   vec2 f=fract(xy);
   ivec2 a=ivec2(floor(xy)),b=min(a+1,ivec2(tile)-1);
   int origin=int(tile.x*shadowTile);
   a.x+=origin;
   b.x+=origin;
   vec4 z=vec4(texelFetch(castInk,a,0).r,texelFetch(castInk,ivec2(b.x,a.y),0).r,
               texelFetch(castInk,ivec2(a.x,b.y),0).r,texelFetch(castInk,b,0).r);
   vec4 occ=smoothstep(vec4(0.),vec4(.00189),uv.z-z);
   return 1.-.86*mix(mix(occ.x,occ.y,f.x),mix(occ.z,occ.w,f.x),f.y);
}
float castShadow(vec3 p){
   vec3 uv=(ownShade*vec4(p,1.)).xyz;
   uv.x=.5*(clamp(uv.x,.002,.998)+shadowTile);
   float v=textureLod(castInk,uv.xy,0.).r;
   float occ=smoothstep(.0,.00189,uv.z-v);
   return (.32+.68*townLight(p))*(1.-.86*occ);
}
float shelterAt(vec3 p){return .709*(1.-townLight(p));}
vec3 air(vec3 c,vec3 p,vec3 faceNormal){
   if(wetness.x>.001&&p.y<wetness.y+.098){
      float hem=p.y+.047*(noise(p.xz*18.+p.y*4.)-.5);
      float wet=wetness.x*(1.-smoothstep(wetness.y-.046,wetness.y+.069,hem));
      c=mix(c,c*vec3(.61,.67,.73)+vec3(.005,.013,.021),wet);
   }
   vec3 world=(gardenPose*vec4(p,1.)).xyz;
   vec3 paper=c;
   float airClock=sunTime*(1.-stillAir);
   if(roomLight>1.5){
      float glow=.36+.64*exp(-.043*dot(world.xz,world.xz));
      float edge=pow(max(0.,1.-abs(dot(normalize(faceNormal),normalize(eye-p)))),2.);
      vec3 L=writing.xyz-world;
      vec3 N=normalize(mat3(gardenPose)*faceNormal);
      float ochre=writing.w*exp(-3.69*length(L))*(.21+.8*max(.0,dot(normalize(L),N))+.57*edge);
      float blue=.43+.57*writing.w;
      vec3 shade=c*vec3(.49,.678,.797)+vec3(.008,.024,.038);
      vec3 night=shade*(.73+.27*blue)+vec3(.079,.37,.51)*edge*glow*blue+vec3(.66,.337,.072)*ochre;
      // The lamps of the treasury are still burning at the stairhead.
      // Keep the copper bounce on the sleeves until the sky disappears.
      float gold=smoothstep(-.27,1.16,world.y)*(1.-smoothstep(-19.2,-16.6,world.z));
      float pool=.43+.57*pow(.5+.5*cos(world.z*3.49+.7),3.);
      float lit=pool*(.47+.28*max(.0,N.y)+.25*max(.0,-sign(world.x)*N.x));
      vec3 day=c*vec3(.86,.743,.631)+vec3(.21,.151,.079)*(edge+.65*lit);
      // The upper landing and the lamps on the spiral pick out a
      // narrow break of light along the back and the leading shoe.
      float stairs=max(smoothstep(10.4,11.8,world.z),
         smoothstep(-20.1,-18.3,world.z)*(1.-smoothstep(-6.1,-4.3,world.z)));
      float copper=.5+.5*sin(world.y*2.3+.41*world.z);
      float line=smoothstep(.17,.82,edge);
      vec3 trim=mix(vec3(.16,.42,.51),vec3(.52,.369,.182),copper*.61);
      // The two colours of the stair lamps separate the back and the
      // shaded boots. Keep the pools fixed to the pillars through an orbit.
      float helix=step(10.,world.z);
      vec2 radial=normalize(world.xz-vec2(0.,15.1)+.00001);
      vec2 axis=mix(vec2(.85,.525),radial,helix);
      vec3 lamp=normalize(vec3(axis.x,.79,axis.y));
      float goldSide=smoothstep(-.135,.742,dot(N,lamp));
      float key=.73+.27*smoothstep(-.37,.87,cos(world.z*3.35+2.19*world.y));
      vec3 cool=mix(trim,vec3(.82,.587,.244),goldSide*.827);
      float grey=dot(c,vec3(.272,.621,.107));
      vec3 ink=c+min(c-vec3(grey),vec3(.188))*.345;
      night+=stairs*(cool*(.39*line+.195*edge+.114*max(.0,N.y))+
         ink*vec3(.249,.181,.119)+key*goldSide*(.307*ink+.245*edge*cool));
      // Anchor to the same local origin as the deck. Light from the
      // open root cage grazes the hat, shoulders and folds of the skirt.
      vec3 local=-L*${unitM.toFixed(1)}+vec3(${lectern.map(n=>n.toFixed(4))});
      float chamber=smoothstep(-3.,6.,local.z)*(1.-smoothstep(93.,135.,local.z))
         *(1.-smoothstep(-9.,3.,local.y));
      if(chamber>.001){
         vec3 source=-local+vec3(0.,-5.1,0.);
         float facing=dot(N,normalize(source));
         float gap=rootGap(local,airClock);
         float luminous=stonePulse(airClock)*(.51+.59*writing.w)*(.485+.74*gap);
         float shine=luminous*(.74+.34*smoothstep(-.07,.654,facing))*smoothstep(-.73,.03,facing);
         float seam=smoothstep(.043,.513,edge);
         // In the long entrance the wall lamps pick out the backs
         // of the travellers. Let the colder key take over at the roots.
         float aisle=smoothstep(21.,69.,local.z);
         float amberSide=smoothstep(-.32,.81,N.x*(2.*smoothstep(-.232,.232,world.x)-1.)+.6*N.y);
         vec3 reflected=mix(c,ink,.72)*vec3(.733,.741,.793)+vec3(.006,.022,.041);
         reflected+=vec3(.294,.148,.048)*(.38+.62*aisle)*amberSide*(.67*c+.36*seam);
         vec3 blueRim=vec3(.123,.562,.749)*(.607+c*.327);
         float border=seam*(1.-smoothstep(-.31,.59,facing));
         vec3 star=blueRim*(shine*(1.04*seam+.47*max(0.,facing)+.21*max(0.,N.y))+.44*border);
         float ankle=1.-smoothstep(.03,.63,local.y-(${sanctum.deck.toFixed(3)}));
         reflected+=vec3(.051,.208,.271)*(.23+.64*edge)*ankle;
         reflected+=vec3(.83,.361,.084)*ochre+vec3(.041,.171,.237)*edge;
         vec3 rgb=reflected+star;
         vec3 hot=max(rgb-.61,vec3(0.));
         night=mix(night,rgb-hot*hot/(.395+hot),chamber);
      }
      paper=mix(night,day,gold);
   }else if(roomLight>.5){
      vec3 m=world*${unitM.toFixed(1)}-vec3(0.,${groundM.toFixed(3)},0.);
      vec2 along=passageAt(m.xz,vec2(${gate.x.toFixed(4)},${gate.z.toFixed(4)}));
      float d=-along.y;
      float inside=smoothstep(.41,10.,d)*(1.-smoothstep(37.,53.,d))*(1.-smoothstep(5.,7.,abs(along.x)));
      vec3 N=normalize(mat3(gardenPose)*faceNormal);
      float edge=1.-abs(dot(normalize(faceNormal),normalize(eye-p)));
      float key=max(0.,dot(N,normalize(vec3(-1.04,1.,.23))));
      vec3 leaves=leafGap(m,airClock,leafField);
      vec3 pigment=c*mix(vec3(.541,.567,.648),vec3(1.12,1.07,.932),.36+.64*leaves);
      float sun=windowLight(vec2(along.x,d),m.y,nearestPane(along.x,d));
      pigment=mix(pigment,c*(vec3(.647,.68,.72)+sun*vec3(.51,.435,.242)),inside);
      float pool=mix(smoothstep(.4,.95,leaves.g),sun,inside);
      pigment+=vec3(.296,.241,.124)*(.46+pool)*(.38*key+.88*key*edge+.132*edge*edge);
      pigment+=vec3(.024,.057,.038)*(.27+max(0.,-N.y));
      // Warm grazing light through the gallery windows falls off on
      // the sheltered side of a face. Keep the blue sky in the fill.
      float amberLight=dayEnd*inside;
      vec3 bounce=mix(vec3(.917,.963,1.047),vec3(1.124,1.018,.864),pool);
      pigment+=amberLight*(pigment*(bounce-1.)+vec3(.126,.056,.012)*pool*key*(.32+edge));
      // The last clear sky grazes hats and hair above the shoulder
      // line. Fade out on front-facing skin and on the warm lit side.
      float twilight=smoothstep(.49,.94,dayEnd)*inside;
      float crown=smoothstep(.79,1.25,m.y)*smoothstep(-.34,.71,N.y);
      float softEdge=smoothstep(.14,.82,edge)*(.43+.57*crown);
      float dark=1.-smoothstep(.26,.74,dot(pigment,vec3(.23,.66,.11)));
      pigment+=vec3(.258,.149,.071)*twilight*dark*(.24*crown+softEdge)*(.82+.18*pool);
      // Retain the modelling in cheeks and fingers in a shaft of
      // daylight. Attenuate the bright fill before channel roll-off.
      float sunlit=inside*smoothstep(.42,.91,pool)*smoothstep(.53,.96,dot(pigment,vec3(.25,.63,.12)));
      pigment*=1.-vec3(.085,.116,.103)*sunlit;
      vec3 hot=max(pigment-.741,vec3(0.));
      pigment-=hot*hot/(.286+hot);
      paper=pow(max(pigment,vec3(0.)),vec3(2.22));
   }else{
      if(upperLeaves>.5&&world.y>31.75&&world.y<41.8){
         float shaft=bowerLight(world,sunDirection,sunTime,leafField);
         float lift=shaft*(1.-.674*dayEnd)*(1.-.765*townLight(p));
         c+=lift*(c*vec3(.342,.233,.103)+vec3(.061,.037,.013));
      }
      vec3 morning=c*vec3(1.032,1.002,.959)+vec3(.013,.021,.034);
      vec3 amber=c*vec3(1.094,.881,.841)+vec3(.055,.038,.079);
      paper=mix(morning,amber,dayEnd);
   }
   return paper;
}
`
export const shaders={sleeves,paints,
 edges:wetMask+`
 #include <clipping_planes_pars_fragment>
 uniform float roomLight;
 varying vec3 place;
 varying vec4 shadeInk;void main(){
     #include <clipping_planes_fragment>
     vec3 c=shadeInk.rgb;
     gl_FragColor=vec4(vec3(.079,.041,.046)+c*vec3(.17,.157,.173),coverage(place));
     if(roomLight>.5&&roomLight<1.5)gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(2.22));
 }`}
