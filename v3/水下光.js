// Values below are the same painted, display-referred colours used in the
// city's colour buffer. All rays terminate on actual submerged geometry.
// One refracted sun direction for stonework, suspended life and fish.
// Widths are in city space. The slit function integrates the very same
// quadratic profile along the view ray, including at near-parallel angles.
export const wellLight=`
vec2 refracted(){return vec2(.054,.196)+lantern.xz*.248;}
float across(vec2 point,float time){
   return dot(vec2(.981,.194),point-vec2(.19,25.61))+.076*sin(time*.527)+.029*sin(time*.74);
}
float sunBand(float u){
   vec3 s=(u-vec3(-1.04,.922,1.578))/vec3(.745,.53,.163);
   return dot(max(vec3(0.),1.-s*s),vec3(.72,1.,.84));
}`

export const objectVertex=`
uniform float flatWater,matter,sunkenTime;
varying vec3 wallPoint,face;
void main(){
   wallPoint=position;
   face=normal;
   vec3 p=position;
   if(matter>4.5){
      // A gentle shearing current across the fronds, not the masonry.
      vec2 phase=vec2(p.y*5.87-p.x,p.z+p.y*4.31)+sunkenTime*vec2(1.28,-.86);
      p.xz+=.013*sin(phase)+.008*sin(phase*1.57);
   }
   // Apparent depth decreases when looking through the surface from air.
   p.y=mix(p.y,32.075,flatWater);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

export const objectFragment=`
uniform sampler2D pigment,limestone;
uniform vec4 uSeason;
uniform float sunkenTime,sundown,matter,flatWater;
uniform vec3 lantern;
varying vec3 wallPoint,face;
${wellLight}
float ease(float a,float b,float x){return smoothstep(a,b,x);}
float sq(float x){return x*x;}
// Average the parabolic light slit over the whole eye ray. Thin rays
// then survive between volume samples without attaching to the lens.
float slit(float x,float span,float width){
   vec2 q=clamp((x+vec2(0.,span))/width,-1.,1.);
   q*=1.-q*q/3.;
   return (q.y-q.x)*width/span;
}
float seed(vec2 p){return fract(52.9821*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 wash(vec2 q){return texture2D(pigment,q).rgb;}
float opening(vec2 xz){
   #ifdef CISTERN
      return .381+.381*smoothstep(.33,.681,wash(xz*.274).g);
   #else
   vec2 k=abs(xz-vec2(-.14,25.79));
   float clear=(1.-ease(1.07,3.12,k.y))*(1.-ease(2.43,4.32,k.x));
   return max(clear,.69*(1.-ease(.54,1.44,abs(xz.x+3.48)))*(1.-ease(1.9,3.49,abs(xz.y-22.1))));
   #endif
}
float ribbon(vec2 q,float s){
   vec3 a=wash(q*vec2(.158,.273)+vec2(.0161*s,.007*s));
   vec3 b=wash(q*vec2(.681,.537)+a.rg*.041+vec2(-.014*s,.022*s));
   vec2 net=abs((a.rg-.538)+.426*(b.gb-.45));
   // A broad warped wave meets a finer cross-current. Resolve its bright
   // edge only on nearby faces, averaging away the finest folds offshore.
   vec2 curl=q*vec2(4.3,5.63)+2.13*a.gb+1.17*b.rg;
   vec2 phase=curl+1.05*sin(curl.yx*.84+s*vec2(.31,-.47))+s*vec2(-.51,.38);
   float crest=abs(sin(phase.x)+.73*cos(phase.y)-.38);
   float w=min(1.,.061+.54*fwidth(crest));
   float ridge=(1.-ease(.0,w,crest))*.061/w;
   return (.346+max(0.,b.b-.37))*(1.-ease(.001,.033,min(net.x,net.y)))+
      (.27+.87*b.b)*(ridge+.18*(1.-ease(.047,.314,crest)));
}
void main(){
   vec3 p=wallPoint;
   vec3 n=normalize(face)*(gl_FrontFacing?1.:-1.);
   vec3 eye=cameraPosition;
   float S=sunkenTime,D=32.075-p.y;
   // Otherwise the first course behind the viewer cuts horizontally
   // across the reflection when looking down from the low shore.
   if(D<0.)discard;
   vec3 v=p-eye;
   float distanceWater=length(v)*min(1.,max(D,0.)/max(.001,-v.y));
   if(eye.y<32.075)distanceWater=length(v);
   vec2 skyDir=refracted();
   vec2 skyAt=p.xz+D*skyDir;
   float stripeAt=across(skyAt,S);
   float pour=opening(skyAt);
   float along=clamp(.5+.5*dot(n,normalize(vec3(skyDir.x,.767,skyDir.y))),0.,1.);
   float pool=opening(p.xz);
   float day=exp(-.122*max(0.,D));
   float ray=day*(.227+pour*.79+pool*.251);
   float lightWell=exp(-.259*sq(p.z-17.69)-.236*sq(p.x+.34));
   // A distant, secondary well lights the last drum through the arch.
   ray+=day*(.086+.81*lightWell);
   vec2 coord=vec2(p.x+p.z*.27,p.y+.1*p.x);
   if(abs(n.x)>.648)coord=vec2(p.z-.22*p.x,p.y+.052*p.z);
   if(abs(n.y)>.718)coord=p.xz;
   vec3 shade=wash(coord*.144);
   vec3 grains=wash(coord*vec2(2.219,.282)+shade.rr*.0322);
   vec2 stoneUV=coord*.302+shade.gr*.029;
   vec3 stain=texture2D(limestone,stoneUV).rgb;
   float mark=dot(stain,vec3(.16,.716,.124));
   float iron=ease(.474,.748,.573*shade.r+.427*grains.b);
   float flake=ease(.31,.673,grains.r+.23*(grains.b-.47));
   float paint=.701+.327*mark+.097*flake+.108*grains.g-.217*iron;
   // Broken joints stagger from one course to the next. Keep projected
   // scratches much finer than the ink around deep openings.
   vec2 tile=vec2(coord.x*1.39,coord.y*.934)+.031*grains.rb+.082*shade.rg;
   tile.x+=floor(tile.y)*.438;
   vec2 ink=abs(fract(tile)-.5);
   float seam=ease(.483,.494,max(ink.x,ink.y))*(1.-ease(.032,.093,length(fwidth(tile))));
   paint*=1.-.31*seam*(.53+grains.r);
   float sculpt=clamp(.229+.873*along+max(0.,n.y)*.323,0.,1.337);
   vec3 blue=mix(vec3(.038,.181,.257),vec3(.43,.727,.616),.147+.691*ray);
   blue*=paint*sculpt;
   blue=mix(blue,blue*vec3(.779,.916,.867),iron);
   float reflected=ribbon(skyAt,S);
   if(matter<-.5){
      float under=.41+.37*opening(p.xz+vec2(.46,1.59))+.18*along;
      blue=vec3(.119,.287,.271)*paint*under*(.767+.398*flake);
   }else if(matter<.5){
      // Deep cut, wet lintel.
      blue=vec3(.013,.064,.106)*(.47+.78*day);
   }else if(matter<1.5){
      blue*=vec3(1.113,1.117,1.075);
   }else if(matter>2.5){
      vec3 amber=vec3(.179,.293,.244)*(.382+.79*day);
      amber*=.721+.417*ease(.223,.66,grains.g);
      if(matter>3.5)amber=vec3(.165,.367,.251)*(.532+day);
      if(matter>4.5)amber=vec3(.244,.449,.302)*(.457+day);
      blue=amber*sculpt*(.397+.641*grains.b+.402*shade.g);
   }
   float clearDay=(1.-.85*uSeason.y)*(1.-.81*uSeason.x);
   float streak=sunBand(stripeAt)*pour;
   blue+=vec3(.36,.494,.316)*reflected*ray*sculpt*(.37+.86*clearDay);
   #ifndef CISTERN
   // Keep the arcades in cold shadow on either side of the light. Raised
   // edges and the upper leaves receive the warm return from the surface.
   float recess=ease(.08,.79,along+.23*n.y);
   blue*=mix(vec3(.69,.81,.868),vec3(1.155,1.067,1.),recess);
   blue*=vec3(.817,.878,.94)+streak*vec3(.39,.29,.21)*clearDay;
   if(matter>.5)blue+=vec3(.26,.337,.194)*day*streak*sculpt*(.36+reflected)*clearDay;
   #endif
   if(matter<.5)blue*=.737;
   if(matter>4.5)blue=blue*vec3(.971,1.183,1.114)+vec3(.016,.041,.009)*sculpt;
   // Keep the shallow drum at the side channel in the shade of its
   // stone rim. The centre of the pool still catches direct sunlight.
   float bank=1.-ease(-3.61,-2.42,p.x);
   float lee=bank*(1.-ease(23.,25.,p.z))*(1.-ease(.34,2.76,D));
   #ifndef CISTERN
   blue=mix(blue,blue*vec3(.411,.596,.739)+vec3(.006,.019,.024),lee);
   #endif
   vec3 haze=mix(vec3(.018,.143,.226),vec3(.097,.413,.447),day*(.484+.52*pool));
   float falloff=exp(-.096*distanceWater-.075*max(0.,D-6.));
   vec3 rgb=mix(haze,blue,falloff);
   // Accumulate shafts in the water column, with a moving caustic mask
   // evaluated in light space so the rays stay put as the eye moves.
   vec3 dir=normalize(eye-p);
   float shaft=0.,scatter=0.,openLight=0.;
   float phase=.118+.764*seed(gl_FragCoord.xy);
   // Face the grain of the refracted light across the street. Filter
   // narrow streaks by the footprint of a step along the eye ray.
   vec2 stripe=vec2(.981,.194);
   float travel=dot(dir.xz-dir.y*skyDir,stripe)*distanceWater;
   float span=max(.002,abs(travel));
   float u=stripeAt+min(0.,travel);
   float fanLight=.72*slit(u+1.04,span,.745)+slit(u-.922,span,.53)+.84*slit(u-1.578,span,.163);
   float threads=slit(u+.752,span,.122)+.68*slit(u+1.323,span,.056)
      +.74*slit(u-.653,span,.104)+.83*slit(u-.977,span,.061);
   const int steps=4;
   for(int k=0;k<steps;k++){
      vec3 at=p+dir*distanceWater*((float(k)+phase)/float(steps));
      float h=max(0.,32.075-at.y);
      vec2 q=at.xz+h*skyDir;
      vec3 f=wash(q*.192+vec2(.011,-.007)*S);
      float bars=.044+.956*ease(.478,.643,.752*f.g+.248*wash(q*.553-f.rg*.067+S*.008).b);
      float gather=exp(-.147*h)*opening(q);
      shaft+=gather*bars;
      openLight+=gather;
      scatter+=exp(-.104*sq(at.x+.27)-.096*sq(at.z-18.9)-.114*h)*(.296+.653*f.b);
   }
   float light=(fanLight+.56*threads)*(openLight+.57*shaft)/float(steps);
   rgb*=mix(vec3(1.),vec3(.67,.84,.941),ease(1.,10.,D));
   rgb+=(vec3(.194,.517,.396)*shaft+vec3(.121,.348,.413)*scatter)/float(steps)*(1.-exp(-distanceWater*.292));
   rgb+=vec3(.329,.567,.399)*light*(1.-exp(-.41*distanceWater))*(.23+.84*clearDay);
   rgb*=1.-.092*ease(1.76,7.3,D)*(1.-pour);
   float fan=opening(skyAt)*day*ease(.407,.667,wash(skyAt*.269+S*.004).r);
   rgb+=vec3(.173,.282,.169)*fan*(.43+.57*along);
   #ifndef CISTERN
   // At depth, look back into the refracted cone. Integrate soft spill
   // over the actual space before the first silhouette. The far side of
   // each bridge disappears into blue, while its underside stays dark.
   float lookUp=ease(-.12,.74,-dir.y)*ease(2.1,8.9,32.075-eye.y);
   float inner=ease(.9,6.1,distanceWater);
   vec3 mid=mix(p,eye,.373);
   vec2 gap=mid.xz-vec2(-.28,25.394)+skyDir*(32.075-mid.y)*.497;
   float spill=exp(-.092*sq(gap.x)-.089*sq(gap.y)-.061*D);
   float ribbons=.43*slit(u+.08,span,2.73)+slit(u-.14,span,.582)+.66*slit(u+1.914,span,.287);
   rgb+=vec3(.061,.237,.188)*spill*(.3+.53*ribbons+.45*light)*inner*lookUp*(.28+.72*clearDay);
   // A distant opening is paler than its own arch shadow. Let the wall
   // silhouettes fade in stages instead of collapsing to one dark plane.
   float well=ease(2.7,9.8,D)*(1.-ease(11.4,18.4,D));
   float distant=exp(-.072*sq(p.x+.29)-.049*sq(p.z-18.78));
   rgb+=vec3(.017,.132,.126)*distant*well*(.51+.49*clearDay);
   rgb*=vec3(.897,.931,.984)+vec3(.098,.076,.03)*ease(.11,.58,light);
   #endif
   #ifdef CISTERN
   vec3 sea=vec3(.011,.091,.171)+vec3(.023,.163,.143)*day;
   vec3 current=wash(p.xz*3.19+grains.bg*.034);
   if(matter>3.5&&matter<4.5){
      float bed=ease(.314,.693,dot(current,vec3(.423,.398,.179)));
      float pebble=ease(.42,.71,wash(p.xz*12.31+current.gr*.263).b);
      rgb=mix(rgb*.71,mix(vec3(.17,.31,.239),vec3(.446,.57,.426),bed)*(.77+.32*pebble),.66);
      rgb+=vec3(.187,.312,.249)*reflected;
   }
   float shaftLight=ease(.32,.756,shade.r+.17*grains.b);
   rgb=mix(sea,rgb*vec3(.69,.851,.903),(.512+.437*shaftLight)*exp(-.164*distanceWater-.081*D));
   if(matter>4.5){
      float weed=clamp(.19+.47*along+.292*grains.g+.31*current.g-.182*D,0.,1.);
      rgb=mix(rgb,mix(vec3(.011,.109,.134),vec3(.254,.574,.281),weed),.827);
   }
   #endif
   // Low bounced light catches the raised coping one tier after another.
   // Lose contrast with the distance through water, not all at one height.
   #ifndef CISTERN
   float deep=ease(8.65,17.4,D);
   float rim=matter>.5?(.15+.56*along+.29*max(0.,n.y))*paint:0.;
   if(matter>.5&&matter<1.5)rim*=1.32;
   float pathLight=exp(-.074*distanceWater);
   float wellSun=exp(-.048*sq(p.z-23.96)-.083*sq(p.x+.31));
   vec3 lower=mix(vec3(.017,.113,.191),vec3(.024,.184,.238),pathLight);
   lower+=vec3(.012,.142,.126)*wellSun*(.439+.56*clearDay)*(.59+.41*streak);
   lower+=vec3(.051,.283,.217)*(rim-.49)*pathLight;
   // Refracted light reaches the upper faces of the lowest causeway.
   // The cone narrows and dies out into blue at the next level. Leave
   // the apertures completely dark so they still read through the water.
   float late=ease(11.,21.,D)*(1.-ease(22.,34.,D));
   float off=length((p.xz-vec2(.37,23.2))*vec2(.73,1.11));
   float glade=exp(-.113*off*off)*(.34+.66*ease(.33,.711,shade.g+.46*grains.r));
   float gleam=(.14+.62*max(0.,n.y)+.16*along)*(.57+.49*reflected);
   if(matter>.5){
      vec3 cold=mix(vec3(.127,.296,.268),vec3(.106,.354,.202),step(4.5,matter));
      float stream=.53+.47*ease(.31,.59,grains.r*.48+shade.g*.52);
      lower+=cold*late*(.32+glade)*gleam*paint*(.37+.63*clearDay)*stream*pathLight;
      lower+=vec3(.077,.19,.112)*wellSun*pathLight*late*max(0.,n.y)*
          (.51+.57*stream)*(.48+.52*clearDay);
   }
   if(matter>4.5){
      float leaf=ease(.23,.731,.32*grains.g+.23*shade.r+.45*along);
      lower+=mix(vec3(-.012,-.052,-.04),vec3(.117,.236,.096),leaf)
             *pathLight*(.58+.42*clearDay);
   }
   rgb=mix(rgb,lower,deep*.829);
   rgb=mix(rgb,vec3(.012,.092,.166),ease(17.1,32.7,D));
   #endif
   rgb*=mix(vec3(1.),vec3(.613,.587,.754),sundown);
   #ifdef CISTERN
   // Fade into the same view-dependent colour as the deep water
   // dome, after apparent-depth correction, including at dusk.
   float up=normalize(vec3(v.x,v.y+D*flatWater,v.z)).y;
   vec3 voidColor=mix(vec3(.012,.092,.166),vec3(.08,.384,.402),smoothstep(-.928,.788,up));
   rgb=mix(rgb,voidColor*(1.-.381*sundown),ease(3.49,9.75,D+.18*(grains.g-.5)));
   #endif
   rgb*=mix(vec3(1.),vec3(.34,.49,.79),uSeason.x)*(1.-.24*uSeason.y);
   gl_FragColor=vec4(rgb+.009*(phase-.5),1.);
}`

export const ceilingVertex=`
varying vec3 world;
void main(){
   world=position;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
export const ceilingFragment=`
varying vec3 world;
uniform vec4 uSeason;
uniform float sunkenTime,sundown;
uniform sampler2D pigment;
vec3 noiseAt(vec2 p){return texture2D(pigment,p).rgb;}
// The underside has broad, drifting pieces of blue sky. Use the distance
// between two wave crests so that refraction closes in little cells rather
// than tracing long diagonal bands from a tiled noise texture.
vec2 waterWindows(vec2 p,float t){
   vec2 cell=floor(p),here=fract(p);
   vec2 nearPair=vec2(9.);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec2 k=vec2(float(x),float(y));
      vec3 seed=fract((cell+k).xyx*vec3(.1191,.1837,.2469));
      seed+=dot(seed,seed.yzx+19.19);
      vec2 h=fract((seed.xx+seed.yz)*seed.zy);
      vec2 delta=k+.121+.758*h+.104*sin(h.yx*6.28+t*vec2(.417,-.381))-here;
      float d=dot(delta,delta);
      nearPair=vec2(min(d,nearPair.x),min(nearPair.y,max(nearPair.x,d)));
   }
   return sqrt(nearPair);
}
void main(){
   vec2 p=world.xz;
   float t=sunkenTime;
   vec3 wave=noiseAt(p*.246+t*vec2(.018,-.012));
   vec3 ripple=noiseAt(p*.514+.12*wave.bg-t*vec2(.012,.028));
   vec2 d=.491*(wave.rg-.5)+.219*(ripple.rg-.5);
   vec3 look=normalize(world-cameraPosition);
   vec3 ray=normalize(look+vec3(d.x,0.,d.y)*.174);
   vec2 spread=p+ray.xz*1.85;
   // Large pools of light drift with the wind. A second, crossing wave
   // catches the sun at their edges and breaks up the last long streaks.
   vec2 swell=vec2(.14*wave.g-.029*t,.13*ripple.r+.037*t);
   vec2 chop=vec2(.137*p.x+.074*p.y,.366*p.y-.068*p.x);
   vec3 curl=noiseAt(chop+swell+.11*wave.rb);
   vec3 rill=noiseAt(vec2(-.419*p.x+.357*p.y,.285*p.y+.109*p.x)-.156*curl.gr-.029*t);
   vec2 field=mat2(.501,-.216,.177,.57)*(p-vec2(0.,23.9));
   field+=swell*.561+.218*curl.br+.032*rill.gr+.143*wave.gr;
   field+=.169*sin(field.yx*1.87+curl.rb*.316+t*vec2(.071,-.097));
   vec2 facets=waterWindows(field,t);
   float border=facets.y-facets.x;
   float groove=1.-smoothstep(.009,.068+fwidth(border),border);
   float surge=.327*curl.g+.24*rill.r+.222*wave.b+.211*(1.-facets.x);
   float net=smoothstep(.334,.721,surge);
   float silk=1.-smoothstep(.007,.05,abs(surge-.516));
   float pulse=smoothstep(.349,.741,.55*ripple.b+.45*curl.g);
   float dapple=.31+smoothstep(.272,.726,noiseAt(spread*.061+d*.043).g)*.59;
   vec3 hue=mix(vec3(.173,.557,.571),vec3(.687,.875,.683),dapple);
   vec2 r=p-vec2(-.1,25.8)+d*.286;
   float tree=smoothstep(.541,.626,.679*noiseAt(r*.138).r+.321*ripple.g);
   hue=mix(hue,vec3(.164,.441,.379),tree*smoothstep(1.44,2.98,length(r))*.692);
   float depth=smoothstep(1.3,10.91,32.075-cameraPosition.y);
   hue=mix(hue,vec3(.618,.864,.722)+vec3(.023,.054,.073)*dapple,depth*.58);
   hue+=vec3(.176,.182,.154)*(net-.43)*(.66+.27*depth);
   hue+=vec3(.168,.146,.102)*silk*pulse;
   float crack=groove*(.089+.562*net+.126*curl.r);
   hue=mix(hue,hue*vec3(.419,.684,.831),crack);
   hue+=vec3(.157,.143,.119)*exp(-14.*abs(border-.106))*(.39+.64*pulse);
   hue=mix(hue,vec3(.237,.648,.795),depth*(.57-.41*dapple)*(1.-net));
   hue+=vec3(.118,.087,.041)*depth*smoothstep(.224,.838,ripple.g);
   vec3 tide=noiseAt(p*vec2(.968,1.491)-wave.rb*.19+ripple.gb*.055);
   float glint=1.-smoothstep(.009,.108,abs(tide.r-.35*ripple.g-.293));
   float fresnel=clamp(1.-ray.y,0.,1.);
   vec3 mirror=vec3(.016,.151,.23)+vec3(.067,.245,.231)*(.61*tide.b+.63*ripple.g);
   mirror+=vec3(.132,.263,.197)*glint*wave.b;
   hue=mix(mirror,hue,smoothstep(.066,.831,ray.y));
   hue+=vec3(.074,.133,.095)*glint*fresnel;
   hue*=mix(vec3(1.),vec3(1.,.674,.548),sundown);
   hue=mix(hue,vec3(.065,.158,.332)+hue*vec3(.18,.29,.47),uSeason.x);
   gl_FragColor=vec4(hue*(1.-.30*uSeason.y),1.);
}`
