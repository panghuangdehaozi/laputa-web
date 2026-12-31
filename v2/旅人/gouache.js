import {billows} from './drape.js'
// Palette is display-referred, matching the existing hand-painted city.
export const portrait=`
varying float patina,pressure,padForce;
varying vec3 localPt,rawN,place,rest,N,portraitAxis;
varying vec4 shadeInk;
uniform vec4 jewel,rising;
uniform vec4 clothFlow;
${billows}
uniform vec4 look; // horizontal gaze, vertical gaze, eyelid closure, smile
uniform vec4 breathLife; // mouth opening, brow lift, colour in cheeks, jewel light
uniform vec3 wash;
float cover(float d,float w){return 1.-smoothstep(-w,w,d);}
float dash(vec2 p,vec2 a,vec2 b){
 vec2 e=b-a;
 return length(p-a-e*clamp(dot(p-a,e)/dot(e,e),0.,1.));
}
float ovalAt(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
vec3 features(vec3 c, vec3 f, float boy, float sh){
 vec2 p=f.xy;
 float sg=sign(p.x);
 float a=abs(p.x);
 float aa=clamp(.58*length(fwidth(p)),.23,4.8);
 vec2 cheek=(vec2(a,p.y)-vec2(24.,32.))/vec2(10.,7.);
 c=mix(c,vec3(1.,.487,.382),(.194+breathLife.z)*exp(-dot(cheek,cheek)));
 vec3 pen=vec3(.166,.096,.091),lip=vec3(.33,.147,.121);
 // Painted lids on the actual facial surface. The outer corner ends in a brush point.
 vec2 e=vec2(a-mix(18.9,18.78,boy),p.y-mix(43.36,45.87,boy));
 float t=e.x/(7.97-.481*boy);
 float opened=(1.-look.z)*(1.-.218*smoothstep(.51,2.419,-look.y));
 float arch=1.-clamp(t*t,0.,1.);
 // The lower lid rises with the smile. The catchlight stays inside
 // the opening as the upper lid descends.
 float joy=smoothstep(.63,1.24,look.w);
 float lo=(-4.46+.79*joy)*sqrt(arch)-.364*t-1.237,hi=(7.14-.38*boy)*pow(arch,.558)+.41*t-.29;
 // When the lids meet, their two ink strokes become a single line.
 // A softened edge alone still coats half a pixel in iris colour
 // even when the geometric aperture has collapsed to zero.
 float aperture=smoothstep(.03,.221,opened);
 lo+=.919*arch*(1.-smoothstep(.0,.426,opened));
 hi=mix(lo,hi,opened);
 vec2 g=e-vec2(sg*look.x-.42,look.y+.462);
 float scl=max(max(lo-e.y,e.y-hi),(abs(t)-1.)*9.);
 vec3 eyeCol=mix(vec3(.844,.793,.743),vec3(1.,.976,.914),smoothstep(.1,4.32,hi-e.y));
 float iris=ovalAt(g,vec2(4.222-.346*boy,6.02-.744*boy));
 vec3 chestnut=mix(vec3(.155,.098,.081),vec3(.651,.428,.238),smoothstep(-1.36,5.117,-g.y));
 chestnut=mix(chestnut,vec3(.101,.069,.059),cover(ovalAt(g-vec2(0.,.78),vec2(2.48,3.949)),aa));
 chestnut=mix(chestnut,vec3(.129,.084,.073),smoothstep(-1.127,-.473,iris));
 float crescent=cover(abs(iris+1.22)-.48,aa)*smoothstep(1.,4.,-g.y);
 chestnut+=vec3(.16,.105,.043)*crescent;
 chestnut+=vec3(.29,.204,.147)*cover(ovalAt(g-vec2(sg*1.88,-4.17),vec2(.86,.43)),aa);
 chestnut=mix(chestnut,vec3(1.,.996,.962),cover(ovalAt(g-vec2(-sg*1.55,2.12),vec2(1.035,1.223)),aa));
 chestnut=mix(chestnut,vec3(.99,.862,.723),cover(length(g-vec2(2.25*sg,-1.14))-.462,aa)*.596);
 eyeCol=mix(eyeCol,c,.532*(1.-smoothstep(.15,3.96,e.y-lo)));
 float reflection=smoothstep(.295,1.267,breathLife.w);
 chestnut+=reflection*vec3(.133,.41,.496)*cover(ovalAt(g-vec2(-.694,-2.402),vec2(1.49,.783)),aa);
 c+=reflection*vec3(.002,.019,.037)*exp(-.0021*(p.y-23.)*(p.y-23.));
 eyeCol=mix(eyeCol,chestnut,cover(iris,aa));
 c=mix(c,eyeCol*mix(.92,1.,sh),cover(scl,aa)*aperture);
 float eyelid=abs(e.y-hi)-(.214+(.856+.158*aperture)*sqrt(arch)+t*.14+.29*smoothstep(.5,.924,t));
 c=mix(c,pen,cover(max(eyelid,(abs(t)-1.)*9.),aa));
 float flick=dash(e,vec2(6.22,mix(-5.,4.82,opened)),vec2(9.62,mix(-2.1,3.44,opened)))-.617+.393*smoothstep(6.11,9.62,e.x);
 c=mix(c,pen,cover(flick,aa)*(1.-.79*boy));
 float under=max((abs(t)-.54)*7.,abs(e.y-lo)-.226);
 c=mix(c,lip,cover(under,aa)*.245*aperture);
 float lowerLight=cover(abs(e.y-lo+.68)-.21,aa)*cover(abs(t+.06)*7.-2.7,aa);
 c+=vec3(.062,.048,.036)*lowerLight*opened;
 float fold=max((abs(t+.03)-.69)*8.,abs(e.y-hi-2.15)-.32);
 c=mix(c,lip,cover(fold,aa)*.24*opened);
 // Tapering eyebrows: heavier, straighter at the bridge for the pilot.
 float b=(e.x-.36)/10.;
 float by=mix(13.02,10.91,boy)+breathLife.y-mix(2.87,2.03,boy)*b*b+b*mix(-.76,1.22,boy);
 float w=(.819+boy*.673)*sqrt(max(0.,1.-b*b))*(1.-b*.36);
 c=mix(c,pen,cover(max(abs(e.y-by)-w,(abs(b)-1.)*9.),aa));
 if(boy>.5){
   float sc=dash(p,vec2(23.14,34.35),vec2(30.28,35.68));
   sc=min(sc,dash(p,vec2(26.271,33.1),vec2(30.,33.9)));
   c=mix(c,lip,cover(sc-.25,aa)*.62);
   // Cloth plaster following the curvature of his right cheek.
   vec2 q=p-vec2(-28.47,31.35);
   // Project into the tangent plane of the cheek so the ends keep
   // their widths where the face turns away from the camera.
   q.x=.757*q.x+.665*(f.z-32.8)-.111*q.y;
   q=mat2(.888,-.46,.46,.888)*q;
   float band=length(max(abs(q)-vec2(7.527,3.12),vec2(0.)))-1.04;
   vec3 tape=mix(vec3(.849,.614,.392),vec3(1.,.887,.697),.68*(1.-smoothstep(3.11,3.64,abs(q.x))));
   vec2 perforation=fract((q+vec2(.08,.48))*.842)-.5;
   tape*=1.-.23*(1.-smoothstep(.049,.132,length(perforation)))*smoothstep(3.64,4.1,abs(q.x))*(1.-smoothstep(.247,.49,aa));
   c=mix(c,mix(tape,vec3(.34,.201,.12),smoothstep(-1.08,-.147,band)),cover(band,aa));
 }
 // The nose has a sculpted bridge. Two short marks stay attached on a profile turn.
 vec2 bridgePt=p-vec2(0.,1.64*boy);
 float nostril=dash(bridgePt,vec2(-1.93,27.69),vec2(-3.05,29.17));
 nostril=min(nostril,dash(bridgePt,vec2(1.45,27.8),vec2(2.48,27.62)));
 c=mix(c,lip,cover(nostril-.46,aa)*.93);
 float bridge=abs(p.x+3.39-.92*sin((p.y-32.)*.336));
 c=mix(c,lip,cover(bridge-.29,aa)*.42*smoothstep(31.,33.,p.y)*(1.-smoothstep(40.,44.,p.y)));
 // On a profile the visible line otherwise foreshortens down to a
 // single dot. Keep the outer brush tip on the curved surface.
 float sideOn=abs(dot(normalize(eye-place),normalize(portraitAxis)));
 float tip=smoothstep(.844,1.,sideOn);
 float u=a/(9.49+boy*3.53+tip*5.17);
 // A quiet curved smile, and the pilot's slightly one-sided grin.
 float arc=17.34+boy*1.164+(.046+(1.53+1.17*boy)*look.w)*u*u;
 arc+=boy*sg*u*(.40+.72*look.w*u);
 float open=breathLife.x*max(0.,1.-u*u);
 float stroke=.49+.094*(1.-u*u)+.047*tip;
 stroke*=mix(.691,1.,smoothstep(.013,.442,u)+boy*(1.-smoothstep(.013,.442,u)));
 stroke*=1.-.31*smoothstep(.846,1.,u);
 float mouth=max(abs(p.y-arc+.37*open)-open-stroke,(u-1.)*10.);
 float catchLight=(1.-boy)*.373*(1.-smoothstep(.019,.142,u))*(1.-smoothstep(.045,.427,open));
 c=mix(c,mix(vec3(.67,.279,.24),lip,smoothstep(-2.8,-.57,mouth)),cover(mouth,aa)*(1.-catchLight));
 c=mix(c,lip,cover(ovalAt(vec2(a,p.y-arc+4.96),vec2(2.24,.517)),aa)*.54);
 return c;
}
// A wash and a narrow brush stroke from the same arched fold. The two
// widths taper independently. Coordinates are on the cloth before skinning.
float tuck(float x,float t,float width,float aa){
  float k=clamp(t,0.,1.);
  float w=(4.*k*(1.-k));
  float edge=width*w*(.54+.86*k);
  return smoothstep(0.,.093,w)*cover(abs(x)-edge,aa+1.04);
}
float folds(vec3 p,float khaki,float aa){
  float x=abs(p.x), y=p.y, s=sign(p.x);
  float front=smoothstep(1.,25.,p.z);
  float back=smoothstep(3.,29.,-p.z);
  float tone=0.;
  if(khaki<.5){
    float t=(y-231.)/30.;
    float line=x-(2.18+15.55*t+1.71*t*t);
    float pleat=.078*tuck(line+1.33,t,3.17,aa)+.117*tuck(line,t,.371,aa*.31);
    t=(y-138.)/(68.+9.*s);
    float flank=x-(54.+19.6*t-13.7*t*t);
    pleat+=.116*(1.-pressure*.93)*tuck(flank,t,3.32,aa);
    t=(y-121.)/96.;
    float bias=x-(2.11+22.*(t-.532)*(t-.532)+4.92*t);
    pleat+=mix(.213,.148,step(.0,s))*tuck(bias,t,3.317,aa);
    // Pinch running up between the two legs. Keep the colour in the
    // cloth over a bent knee or either half of the seated gusset.
    float inner=(1.-smoothstep(2.27,13.15,x))*smoothstep(106.,147.,y)*(1.-smoothstep(209.,232.,y));
    pleat+=.237*inner*(1.-smoothstep(.045,.31,pressure));
    t=(y-88.)/48.;
    pleat+=.066*tuck(x-(24.+24.*t+19.*t*t),t,5.65,aa);
    t=(y-251.)/69.;
    float gh=x-(22.-12.5*t+2.*t*t);
    pleat+=.084*tuck(gh-10.45,t,2.73,aa)+.096*tuck(gh-23.4,t,4.36,aa);
    tone+=front*pleat;
    float qx=x-31.98-3.57*s;
    float arch=145.874+3.179*s+(.0534-.0081*s)*qx*qx+(.217*s-.102)*qx+2.073*sin(qx*.173+.62*s);
    float u=(x-6.72-1.77*s)/(53.26+2.67*s);
    float flounce=(.132+.019*s)*tuck(y-arch-3.68,u,5.451,aa)+.061*tuck(y-arch,u,.46,.45*aa);
    flounce+=.092*tuck(y-102.39-(.0156+.0047*s)*qx*qx-.16*qx*s-1.853*sin(.129*qx-s),(x-5.83)/53.2,4.87,aa);
    flounce+=.088*tuck(y-225.4-x*(.436+.106*s-.011*x),x/(33.+3.42*s),4.32,aa);
    flounce+=.114*tuck(y-226.8+x*(.759-.144*s),x/(23.7-2.6*s),3.51,aa);
    tone+=back*flounce*(1.-pressure*.81);
  }else{
    float t=(y-104.)/109.;
    float stripe=x-(52.33+6.31*t+2.34*sin(6.*t+s));
    tone+=front*(.109*tuck(stripe,t,2.84,aa)+.072*tuck(x-13.-13.*t*t,t,3.11,aa));
    t=(y-249.)/59.;
    tone+=front*(.135*tuck(x-34.+8.3*t,t,1.97,aa)+.112*tuck(x-52.+16.*t,t,2.73,aa));
    tone+=back*.126*tuck(y-145.+(x-26.)*.25*s,(x-17.)/46.,4.62,aa);
    float r=(x-17.2)/33.1;
    tone+=front*.116*tuck(y-90.36-(x-34.)*(.66-.124*s),r,3.316,aa);
    float lee=y-106.14+(s<0.?-.438:.637)*(x-39.)+.012*(x-39.)*(x-39.)+s*2.21;
    float welt=y-95.06+(s<0.?-.276:.263)*(x-28.)+.0112*(x-28.)*(x-28.);
    float kick=y-123.81+(s<0.?.492:-.223)*(x-37.);
    float t1=(x-21.863)/34.32;
    tone+=front*(.107*tuck(lee,t1,2.83,aa)+.143*tuck(lee-.1,t1+.031,.37,aa*.18));
    tone-=front*.049*tuck(lee-4.12,t1*1.062,3.471,aa);
    tone+=front*.121*tuck(welt,(x-11.64)/25.52,1.63,aa);
    tone+=front*.127*tuck(kick,(x-23.13)/36.24,2.411,aa);
    tone+=front*.078*tuck(y-88.77-(x-35.)*(.67-.153*s),r,.679,.41*aa);
  }
  // Lay the dark edge and half-tone on the actual fabric. These are
  // evaluated per fragment so the far knee cannot lose a stroke on flexion.
  if(back>0.){
    float fine=clamp(aa,.107,6.);
    float hip=mix(23.,32.,khaki),knee=mix(151.,153.,khaki);
    float fold=y-knee+9.+mix(.39,-.35,step(.0,s))*(x-hip);
    float span=mix(51.,34.,khaki);
    float f=(x-hip+.28*span)/span;
    float seam=fold-1.41*sin(f*4.08+.62*s)+1.07;
    float detail=.334*tuck(seam,f,.76,fine*.2)+.126*tuck(seam-.6,f,2.32,fine);
    float low=fold+11.59+.73*cos(5.34*f)+1.83*s;
    detail+=.258*tuck(low,f*1.27-.216,.646,fine*.15);
    detail*=khaki;
    float fall=y-mix(99.1,81.1,khaki);
    float tension=fall-(x-hip)*(.62+.122*s)-13.63;
    detail+=khaki*.19*tuck(tension,(x-hip+1.8)/mix(32.,21.,khaki),.679,fine*.134);
    detail+=mix(.092,.194,khaki)*tuck(x-hip+12.54-.213*fall,fall/27.2,.719,fine*.16);
    float fan=y-231.3+x*mix(.52,.49,khaki)+1.46*sin(x*.147+s*.342);
    detail+=.237*tuck(fan,x/36.,.68,fine*.17)+.152*tuck(fan-1.26,x/38.,3.27,fine);
    detail+=.196*tuck(y-237.-x*.149+.0053*x*x,x/35.,.467,fine*.18);
    tone+=back*detail;
  }
  if(pressure>.0001){
    // Folds vary continuously from zero tension to a deep squat.
    float z=p.z*mix(1.,1.56,khaki);
    float height=y-mix(151.,153.,khaki);
    float arc=(.427+.064*s)*(z+42.)-.0023*z*z;
    float spread=(.268-.054*s)*(z+49.)+.0013*z*z;
    float rise=height-6.7-arc;
    float hem=height+4.8+spread;
    float fan=height+24.3+.334*z+.0069*z*z;
    float t=(32.-z)*.01237;
    float shade=.143*tuck(rise,t,3.19,aa)+.218*tuck(rise+.46,t,.638,aa*.31);
    shade+=.163*tuck(hem,t*.927+.074,3.72,aa)+.174*tuck(hem-1.16,t+.034,.57,aa*.28);
    shade+=.166*tuck(fan,t*1.272-.211,2.96,aa)+.086*tuck(fan+.91,t*1.421-.413,.495,aa*.24);
    shade-=.074*tuck(rise-4.18,t*1.271-.173,2.53,aa);
    shade-=.071*tuck(hem+5.32,t*1.152+.061,2.64,aa);
    tone+=pressure*shade*(1.-smoothstep(30.,55.,abs(height)));
  }
  return min(.553,tone+biasFold(p).w*(1.-.41*pressure));
}
 #include <clipping_planes_pars_fragment>
void main(){
 #include <clipping_planes_fragment>
 vec3 p=place,viewDir=normalize(eye-p);
 vec3 n=normalize(N);
 // Thin ink strokes have two sides. Cloth is a continuous, closed
 // surface. Its interpolated normal stays on the outside of the elbow
 // even where a heavy fold turns tangent to the lens.
 float fabric=1.-smoothstep(.2,.25,abs(shadeInk.a-2.));
 if(dot(n,viewDir)<0.&&fabric<.001)n=-n;
 if(fabric>.001&&dot(n,viewDir)<.11){
    float graze=.113*log(1.+exp(-dot(n,viewDir)*8.8496));
    n=normalize(n+viewDir*graze);
 }
 vec3 face=cross(dFdx(p),dFdy(p));
 if(max(pressure,padForce)>.0001&&dot(face,face)>1e-18){
    face=normalize(face);
    n=normalize(mix(n,face,(.326*pressure+.217*padForce)*smoothstep(.25,.62,dot(face,n))));
 }
 vec3 a=shadeInk.rgb;
 float m=floor(shadeInk.a*2.+.5)*.5;
 // Hands and neck share the fine skin wash. Identify the hands in
 // the bind pose, even when a cuff reaches the neckline in flight.
 bool palmInk=m==1.5&&rest.y<337.;
 float key=dot(n,light);
 vec3 receiver=p+light*.055;
 // A local depth texel can span several pixels in a close view. Filter
 // the four depth tests at each tap, never the depths of unrelated parts.
 float range=distance(p,eye);
 float portrait=1.-smoothstep(2.56,6.2,range);
 float closeSkin=(m>10.5||(m==1.5&&!palmInk))?portrait:0.;
 float closeFabric=fabric*(1.-smoothstep(2.77,8.83,range));
 float closeHand=(palmInk||m==1.)?portrait:0.;
 float softness=max(closeFabric,max(closeSkin,closeHand));
 float k=castShadow(receiver);
 if(softness>.002){
    // Orthonormal sun plane. Slightly rotate the footprint to break
    // up the straight bands cast by a sleeve onto the lower garment.
    vec3 a=normalize(cross(light,abs(light.y)<.99?vec3(0.,1.,0.):vec3(0.,0.,1.)));
    vec3 b=cross(light,a);
    float radius=mix(.0138,.0089,max(closeSkin,closeHand));
    vec3 u=(a+.43*b)*radius, v=(b-.43*a)*radius;
    float penumbra=.25*(softCast(receiver+u)+softCast(receiver-u)+
                    softCast(receiver+v)+softCast(receiver-v));
    k=mix(k,(.32+.68*townLight(receiver))*penumbra,softness);
 }
 float sky=1.-clamp(shelterAt(p),0.,1.);
 float shade=.49*smoothstep(-.23,.36,key)+.31*smoothstep(.013,.133,key)+.2*max(0.,key);
 float edge=1.-max(0.,dot(n,viewDir));
 float warpInk=noise(vec2(rest.y*.117+rest.x*.172,rest.z*.23)+.314*rest.x);
 float brushKey=key+.08*(warpInk-.5);
 float warmShadow=.391*smoothstep(-.248,.357,brushKey)+.337*smoothstep(-.062,.204,brushKey)+.272*max(0.,key);
 shade=mix(shade,warmShadow,closeFabric*.918);
 float crest=pow(edge,3.)*max(0.,.24+key);
 float gleam=max(0.,dot(n,normalize(viewDir+light)));
 vec3 reflected=reflect(-viewDir,n);
 vec2 st=(localPt.xy+localPt.z*vec2(.75,-.47))*400.;
 float aaFold=clamp(.46*length(fwidth(rest.xy)),.08,14.);
 float paper=.61*noise(st*.418)+.29*noise(st*.129)+.10*noise(st*1.71);
 float pore=noise(st*1.37)-.5;
 float cool=1.-(.49+.51*n.y);
 float lit=shade*k;
 float occ=smoothstep(.026,.865,patina);
 vec3 c=a*mix(vec3(.784,.74,.776)+.092*n.y,vec3(1.057,1.032,.986),lit);
 if(m==1.||m==1.5||m>10.5){
   // Keep a broad cheek plane in shadow. Let the value turn round
   // the nose before the ink edge, even under the brim of the cap.
   float wrap=smoothstep(-.64,.72,key);
   lit=mix(lit,wrap*(.56+.44*k),.83*closeSkin+.67*closeHand);
   c=mix(a*vec3(.935,.777,.73),a*vec3(1.04,1.039,1.018),.65*lit+.35*smoothstep(-.96,.56,key));
   c+=vec3(.054,.031,.019)*max(0.,n.y)+.015*(paper-.5);
   c+=closeSkin*(vec3(.048,.056,.062)*(1.-wrap)+vec3(.066,.043,.023)*edge*edge);
   c*=mix(vec3(1.),vec3(.75,.542,.496),occ*(m==1.5?.429:.83));
   if((m==1.||palmInk)&&jewel.w>.54){
     // Blue light reaches the edges of the hand as it wraps around
     // the pendant. The brightest edge follows the moving stone.
     vec3 dir=jewel.xyz-p;
     float d2=dot(dir,dir);
     float lift=smoothstep(.591,1.788,jewel.w);
     float facing=smoothstep(-.45,.713,dot(n,dir/max(.001,length(dir))));
     float slope=mix(362.,103.,smoothstep(.56,.97,rising.w));
     float radiance=exp(-d2*slope)*lift*(.42+.58*facing);
     c=mix(c,vec3(.341,.846,1.),.91*radiance);
     c+=vec3(.065,.142,.32)*radiance+vec3(.007,.031,.11)*lift*exp(-d2*94.);
   }
   if(m==1.5){
     float soft=.52*smoothstep(-.81,.57,key)+.48*max(0.,key);
     c=mix(c,a*mix(vec3(.934,.798,.747),vec3(1.074,1.047,.994),soft)*(.922+.078*k),.36);
     c+=.012*(paper-.46);
     // The mandible shelters the front of the throat and the hair shades
     // the nape. Keep these washes attached to the surface when turning.
     float d=rest.y-mix(451.,459.,clothFlow.w);
     float front=smoothstep(-4.5,13.,rest.z);
     float turned=-abs(rest.x)*.274+.52*clamp(rest.z*.051,-1.,1.);
     float occluded=mix(.451,.907,front)*smoothstep(-9.65,-6.5,d+turned);
     occluded+=.124*exp(-pow(abs(abs(rest.x)-12.37+.174*d)/3.51,2.))*front;
     c*=mix(vec3(1.),vec3(.913,.763,.684),occluded*(1.-.25*lit));
     // A contact shadow follows the leather. The strongest pressure
     // leaves a paler pad surrounded by a warmer crescent of skin.
     float warm=4.*padForce*(1.-padForce);
     c*=mix(vec3(1.),vec3(.815,.719,.654),padForce);
     c*=vec3(1.,1.-.089*warm,1.-.081*warm);
     c+=vec3(.041,.036,.023)*smoothstep(.523,1.,padForce);
   }
   if(m>10.5){
      vec3 head=localPt*400.+vec3(0.,26.,0.);
      if(roomLight>.5&&roomLight<1.5){
         // A wash under the cheek and brow survives the warm roll-off
         // of the gallery windows. Apply before the eye and lip ink.
         float nose=exp(-abs(head.x)*.16)*smoothstep(19.,30.,head.y)*(1.-smoothstep(34.,41.,head.y));
         vec2 orbit=(vec2(abs(head.x),head.y)-vec2(18.7,45.+2.*step(11.5,m)))/vec2(12.,9.);
         float hollow=exp(-dot(orbit,orbit));
         float fall=1.-smoothstep(-.51,.78,key+.38*n.y);
         float wash=.064+.127*fall+.121*hollow+.135*nose*(1.-smoothstep(-.34,.24,n.y));
         // Carry the pigment around the jaw into the earlobe. The
         // frontal cut for the eye and lip decals left a light wedge
         // on the side of the head when the window was behind it.
         float temple=smoothstep(-.054,.046,localPt.z);
         c*=1.-vec3(.62,1.,.925)*wash*temple*smoothstep(.32,.73,c.r);
      }
      if(localPt.z>.018)c=mix(c,features(c,head,step(11.5,m),k),smoothstep(.018,.037,localPt.z));
   }
 }else if(m==2.){
   c=a*mix(vec3(.833,.743,.785)+vec3(.081,.074,.061)*n.y,vec3(1.092,1.059,1.015),lit);
   c+=vec3(.035,.023,.014)*pow(gleam,7.)*k;
   c+=.048*(paper-.5)+.018*pore;
   // The shadow of the two inside faces of the gusset is already
   // present in the sewn panels. Attenuate the static component at
   // that overlap while keeping the shadow down the natural valley.
   float overlap=0.;
   if(shadeInk.a>2.05&&shadeInk.a<2.19){
      vec2 along=rest.xy*vec2(.063,.046)-vec2(0.,11.618);
      overlap=1.-smoothstep(.21,1.184,dot(along,along));
      // Diffuse bounce on the inner fold. Give the pleats their own
      // line weight without doubling the dark seam under the join.
      vec2 gusset=vec2(rest.x*.066,(rest.y-225.)*.031);
      float halfTone=(1.-smoothstep(.098,1.22,dot(gusset,gusset)))*(1.-pressure);
      overlap=max(overlap,halfTone);
      c=mix(c,a*(.919+.105*k)+.04*(paper-.5),.491*halfTone*(1.-lit));
   }
   c*=mix(vec3(1.),vec3(.602,.556,.568),occ*(.85-.613*overlap));
   if(shadeInk.a>2.05&&shadeInk.a<2.19){
      float crease=folds(rest,step(2.12,shadeInk.a),aaFold);
      if(shadeInk.a<2.12&&max(kneeLoad.x,kneeLoad.y)>.001){
         // Keep reflected sunlight on the lower red cloth even under
         // the crown. Stronger grazing colour at the rolled seams.
         float redLight=(1.-.53*lit)*smoothstep(0.,.07,max(kneeLoad.x,kneeLoad.y));
         c*=vec3(1.)+redLight*vec3(.152,.091,-.106);
         c+=vec3(.067,.031,.009)*redLight;
         crease=mix(crease,clamp(.861*crease,-.236,.426),redLight);
      }
      c*=1.-vec3(.833,1.093,1.129)*crease;
      if(shadeInk.a>2.12){
         // Dust collects in the foot of each crease. Fine broken streaks
         // of the original dye survive on the outward-facing ridges.
         vec2 q=vec2(abs(rest.x)+.29*rest.z,rest.y);
         float stain=noise(q*.125+3.81*sign(rest.x));
         float coarse=noise(q*.093+rest.z*.028+2.514*stain);
         float scratch=noise(vec2(dot(q,vec2(.332,-.283)),dot(q,vec2(.158,.086))));
         float fold=1.-smoothstep(92.,143.,rest.y+8.37*(stain-.5));
         float soil=fold*smoothstep(.179,.787,coarse+.252*(stain-.5)+.143*(scratch-.5));
         c*=1.-vec3(.054,.093,.139)*soil;
         float scuff=.064*smoothstep(.684,.896,scratch)*smoothstep(.35,.711,stain)*fold;
         c+=vec3(1.,.884,.672)*(scuff+.053*fold*(stain-.5));
      }
   }
   // Diffuse blue spill on the actual moving cloth, including at a bank.
   vec3 d=jewel.xyz-p;
   float halo=jewel.w*exp(-dot(d,d)*762.)*(.48+.52*max(0.,dot(n,d/max(.001,length(d)))));
   float washBlue=jewel.w*exp(-dot(d,d)*263.);
   c=mix(c,vec3(.56,.863,.99),.52*washBlue);
   c+=vec3(.011,.249,.588)*halo;
 }else if(m==3.){
   c+=vec3(.154,.129,.094)*smoothstep(.874,.986,gleam)*k+(.083*(paper-.5)+.028*pore);
   c*=1.-.398*occ;
   // The flats have a narrow rolled top and a waxed sole. The
   // lighter catch on the turned lip stays attached as the shoe rolls.
   if(clothFlow.w<.5 && rest.y<24.){
      float lip=smoothstep(12.,19.,rest.y)*smoothstep(.21,.83,n.y+.27);
      c+=vec3(.122,.083,.049)*lip*(.52+.48*k);
      c*=.77+.23*smoothstep(2.,5.,rest.y);
      c+=vec3(.065,.044,.026)*(1.-smoothstep(.41,1.37,abs(rest.y-5.31)));
   }
   if(rest.y<68. && rest.z>21.){
     // A worn polish on the rounded vamp, registered to the last. The
     // broad rubbed patch stays put as the smaller reflection travels.
     float tall=step(.5,clothFlow.w);
     float side=sign(rest.x);
     float tz=mix(41.6,53.2,tall);
     vec2 toe=vec2(abs(rest.x)-mix(22.,30.4,tall),rest.z-tz);
     vec2 q=toe/vec2(mix(9.,12.8,tall),mix(6.7,10.7,tall));
     float worn=smoothstep(3.5,10.,rest.y)*(1.-smoothstep(1.14,1.76,length(q)))*smoothstep(.06,.52,n.y+.13*lit);
     float v=noise(toe*vec2(.34,.66)+side*.862);
     float dab=length((q-vec2(.23*side,.31))*vec2(1.39,3.93))+.437*(v-.5)+.112*(paper-.5);
     float split=length((q+vec2(.494*side,-.431))*vec2(3.95,5.13))+.372*(v-.5);
     float rubbed=.77*(1.-smoothstep(.61,1.13,dab))+.68*(1.-smoothstep(.51,1.,split));
     c+=vec3(.117,.093,.068)*worn*(.28+.14*v+rubbed*(1.+.517*k)+.491*gleam);
     c=mix(c,c*vec3(1.02,1.039,1.048),worn);
   }
 }else if(m==4.){
   float accent=smoothstep(.53,.979,gleam)*(.69+.31*k);
   float glint=smoothstep(.874,.992,gleam);
   float strands=noise(vec2(rest.x*.67+rest.z*.32,rest.y*.091));
   // Taper the sheen into broken strands, with the broad reflection
   // doing most of the work once strands are smaller than a pixel.
   float lock=1.-smoothstep(.28,1.64,aaFold);
   float fibre=mix(.48,strands,lock);
   glint*=.25+.55*fibre;
   // Broken ribbons of reflected sky run across the locks. Suppress
   // the fine strokes as the camera recedes.
   float silk=1.-smoothstep(.15,.44,abs(reflected.y-.414+.15*reflected.x));
   c+=vec3(.064,.044,.026)*silk*(.62+.67*fibre)*(.26+.74*k)*(1.-.65*occ)*(.68+.32*paper);
   c+=vec3(.065,.051,.046)*accent+vec3(.061,.043,.038)*glint*(.68+.71*(paper-.5))+.035*(paper-.5);
   c*=1.-.293*occ;
 }else if(m==5.){
   c=a*(.923+.093*shade);
   // Soften only the brown seam ink along the rolled linen, keeping
   // the face lines, leather edges and collar buttons distinct.
   float sleeve=smoothstep(39.,56.,abs(rest.x))*(1.-smoothstep(376.,417.,rest.y))
                 *smoothstep(271.,306.,rest.y)*clothFlow.w;
   c=mix(c,vec3(.821,.701,.553),.28*sleeve*(1.-smoothstep(.71,.891,c.r)));
 }else if(m==6.){
   c=a*(.967+.058*shade);
 }else if(m==7.5||m==9.){
   vec3 tint=mix(vec3(.335,.257,.163),vec3(.678,.823,.903),smoothstep(-.09,.049,reflected.y));
   tint=mix(tint,vec3(.298,.459,.685),smoothstep(.12,.98,reflected.y));
   float streak=smoothstep(.15,.23,abs(reflected.x))*(1.-smoothstep(.33,.38,abs(reflected.x)));
   float metalAA=smoothstep(.093,1.47,aaFold);
   float sheen=mix(.33,.251,metalAA)*streak+.14*smoothstep(.917,.985,gleam)+.31*pow(gleam,59.);
   if(m==9.){
      // A long pale reflection over smoke glass. The underside of the
      // rim shades the lens while a second, narrow reflection catches it.
      float horizon=smoothstep(-.47,.23,reflected.y+.065*reflected.x);
      vec3 glass=mix(vec3(.738,.649,.513),vec3(.441,.421,.368),horizon);
      glass=mix(glass,vec3(.552,.591,.593),smoothstep(.36,.939,reflected.y));
      float stripe=abs(abs(reflected.x+reflected.y*.072)-.333);
      float reflectionBand=1.-smoothstep(.091,.142,stripe);
      vec3 softLight=vec3(.987,.951,.863);
      c=mix(c,glass,.869)*(.749+.214*k);
      c=mix(c,softLight,(.534+.132*horizon)*reflectionBand);
      c+=vec3(.159,.141,.121)*(smoothstep(.953,.98,gleam)+.163*pow(gleam,32.));
      c+=vec3(.073,.097,.111)*pow(edge,2.);
      c*=1.-.194*occ;
   }else{
      c=c*(.454+tint*.88)+sheen*.65;
      c+=pow(edge,2.)*vec3(.273,.241,.206);c*=1.-.34*occ;
   }
 }else if(m==10.){
   vec3 r=refract(-viewDir,n,.649);
   vec2 xy=localPt.xy*400.+vec2(0.,14.);
   float path=1.-edge;
   vec2 lensPt=xy+vec2(dot(r,light),r.y)*2.73*path;
   float bloom=exp(-dot(lensPt*vec2(.207,.144),lensPt*vec2(.207,.144)));
   float pool=length((lensPt+vec2(-.61,1.23))*vec2(.16,.131));
   float lobe=sin(3.4*rawN.x+4.2*rawN.y+r.y)+.64*cos(7.9*rawN.x-4.7*rawN.y);
   float inclusion=.36*noise(st*1.41)+.18*noise(st*.31);
   float shard=abs(dot(rawN,normalize(vec3(.236,.916,.922))));
   float glint=smoothstep(.968,.993,gleam);
   float rim=smoothstep(.33,.84,edge)*(1.-smoothstep(.838,.988,edge));
   c=mix(vec3(.025,.084,.284),vec3(.023,.582,.89),clamp(.721*bloom+.079*lobe+.071+inclusion*.292,0.,1.));
   c+=vec3(.083,.412,.439)*exp(-abs(pool-.903)*14.)*(.31+.69*smoothstep(-1.,.46,-rawN.y));
   c+=vec3(.11,.27,.33)*smoothstep(.974,.993,shard)*(.37+.63*path);
   c+=vec3(.107,.493,.62)*rim;
   c+=vec3(.71,.946,1.)*(.857*glint+.162*pow(gleam,12.));
   // A slender reflection moves across the translucent face with
   // the stone. The crest of the blue reflection catches the rim.
   vec2 slash=vec2(lensPt.x+.216*lensPt.y+2.677-.271*r.x,lensPt.y-3.621);
   float sheen=exp(-dot(slash*vec2(1.744,.375),slash*vec2(1.744,.375)));
   float gleamAt=smoothstep(.481,1.471,breathLife.w);
   c+=gleamAt*vec3(.462,.739,.835)*sheen*(.61+.39*max(0.,rawN.y));
   c+=breathLife.w*(vec3(.056,.137,.204)+vec3(.272,.381,.379)*exp(-5.9*abs(pool-.911)));
 }else c*=1.-.41*occ;
 if(m<5.||m>6.)c+=vec3(.147,.12,.077)*crest*k;
 c*=mix(vec3(.747,.804,.895),vec3(1.),.47*k+.53*sky);
 c*=wash;
 // Retain the warm halftone below the nose and the raised stitching
 // in direct sun. Roll the whole colour off together before adding
 // the pendant light, leaving shadow tones and eye glints untouched.
 if(m==1.5||m>10.5||m==2.){
    float lightness=dot(c,vec3(.299,.587,.114));
    float peak=max(0.,lightness-.679);
    c*=1.-.388*peak*peak/(peak+.139);
    if(palmInk){
       // A softer turning edge on each digit. The printed outline
       // is too thin to survive the long shot on its own.
       float curve=smoothstep(.36,.968,edge);
       c*=1.-vec3(.154,.207,.238)*curve;
    }
 }
 if(rising.w>.001){
   vec3 delta=p-jewel.xyz;
   float d2=dot(delta,delta);
   // The pendant is in actor space, in metres. Light the front of the
   // jacket, underside of the jaw and the edges of the moving sleeves.
   float towards=dot(n,-delta)*inversesqrt(max(.00001,d2));
   float facing=smoothstep(-.27,.88,towards);
   float grazing=1.-clamp(dot(viewDir,n),0.,1.);
   float wrap=smoothstep(-.82,.32,towards);
   float soft=exp(-4.85*d2);
   float lit=exp(-15.*d2)*(.057+.943*facing)+.24*wrap*soft;
   float rim=soft*grazing*grazing*(.64+.57*wrap);
   // A shallow band of transmitted light catches the inner sleeve,
   // braids and collar. Keep the back panel in the shadow of the torso.
   float through=smoothstep(-.35,.88,dot(viewDir,delta)*inversesqrt(max(.00001,d2)));
   float fold=smoothstep(.009,.27,abs(delta.x)+.36*max(0.,delta.y));
   float sideLit=smoothstep(-.62,.39,towards);
   float bounce=through*fold*exp(-6.2*d2-6.*delta.y*delta.y);
   float fringe=bounce*(.243+.67*sideLit+.88*smoothstep(.29,.78,grazing));
   float whiteCloth=fabric*smoothstep(.44,.86,c.b);
   bool faceInk=(m==1.5&&!palmInk)||m>10.5;
   fringe*=((m<2.||faceInk)?.31:.92)*(1.-.32*whiteCloth);
   // The gem is just ahead of the collar. Only a narrow strip of hair or
   // cloth can transmit its light. Use the distance to the sight line to
   // retain the blue on the visible edge as the player banks or looks up.
   float depth=max(0.,dot(viewDir,delta));
   float rayD2=max(0.,d2-depth*depth);
   float backLit=through*exp(-18.*rayD2-2.81*depth*depth);
   float collar=smoothstep(-.164,.162,delta.y);
   float trim=smoothstep(.032,.227,abs(delta.x)+max(0.,delta.y)*.29);
   float seam=smoothstep(.024,.59,grazing+.29*sideLit);
   float shoulder=mix(.15,.89,collar)+.56*seam;
   float edgeLight=.24*sideLit+.51*smoothstep(.119,.723,grazing);
   float scatter=backLit*trim*(.24+edgeLight)*((m<2.||faceInk)?.19:mix(1.,shoulder,fabric));
   fringe+=scatter*.935;
   rim+=fringe+.445*scatter;
   // Wrap light under the chin. Smooth it over the modelling rings
   // around the mouth so their changing normals don't paint a stripe.
   float lower=1.;
   if(faceInk){
      float jaw=m>10.5?1.-smoothstep(-.064,.046,localPt.y):.23;
      lower=.132+.439*jaw+.118*smoothstep(-.4,.78,-n.y);
      lit=mix(lit,soft*(.336+.543*jaw),.78);
      rim*=.34+.51*lower;
   }
   if(palmInk){
      // Light passes through the tips when the hand opens below the
      // stone. Preserve the warm creases and the back of the wrist.
      float palm=exp(-81.*d2)*smoothstep(.006,.054,-delta.y);
      float clear=.357+.454*wrap+.243*smoothstep(.47,.881,grazing);
      lit+=palm*clear;
      c=mix(c,vec3(.245,.826,1.16),.564*clear*palm*rising.w);
   }
   float shine=rising.w*(.47*lit*lower+1.1*rim);
   // On the sun-facing shirt, reserve the brightest value for the gem.
   float spill=(.7*lit*lower+.65*rim)*rising.w;
   float tone=smoothstep(.34,.81,dot(c,vec3(.29,.57,.14)));
   c*=1.-min(.34,spill*.47)*tone;
   // Cool the sunlit collar and cuffs where the pendant shines through.
   // Keep a coloured edge even when both sleeve and cloud are near white.
   c-=vec3(.226,.081,.006)*whiteCloth*min(1.,1.73*fringe*rising.w);
   c=mix(c,vec3(.107,.722,1.),min(.82,.634*shine));
   c+=vec3(.038,.25,.482)*shine+vec3(.136,.237,.253)*rim*rising.w;
   c+=vec3(.132,.201,.183)*fringe*rising.w;
   c=mix(c,vec3(.115,.88,1.21),min(.53,1.371*scatter*rising.w));
   // Roll the cloth highlights off into blue, preserving weave and
   // the edge of the clasp under both high sun and shaded descent.
   if(m==10.){
      // Let a small white heart travel with the actual drop. The facets
      // above it and the thin cobalt contour keep the silhouette readable.
      float face=clamp(abs(dot(viewDir,n)),0.,1.);
      vec2 local=localPt.xy*400.+vec2(.32,15.1);
      vec2 cut=local*vec2(.283,.242);
      float knot=exp(-dot(cut,cut));
      vec3 core=mix(vec3(.006,.137,.52),vec3(.014,.846,1.22),smoothstep(.22,.961,face));
      core+=vec3(.772,.73,.53)*knot+vec3(.69,.736,.588)*pow(gleam,18.);
      c=mix(c,core+.14*c,smoothstep(.06,.79,rising.w));
   }
   else{
      float relief=fabric*smoothstep(.04,.61,spill);
      vec3 hi=max(vec3(0.),c-vec3(.39,.49,.71));
      c-=relief*hi*hi/(hi+vec3(.28,.32,.44));
   }
 }
 gl_FragColor=vec4(air(c,p,N),coverage(p));
}`
