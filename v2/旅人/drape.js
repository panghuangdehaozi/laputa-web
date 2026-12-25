// A fan of folds between the gathered cuff and the upper thigh.
// Evaluate the same stroke in the flat cutting pattern in the colour,
// geometry and shadow passes. The seam, button and hem stay pinned.
export const billows=`
uniform vec4 padSeat;
uniform vec2 kneeLoad;
vec4 biasFold(vec3 cut){
   float x=abs(cut.x),y=cut.y,z=cut.z;
   float side=sign(cut.x),heavy=clothFlow.w;
   float u=clamp((y-92.+6.*heavy)/(141.-11.*heavy),0.,1.);
   float mask=4.*u*(1.-u);
   float outseam=smoothstep(27.+4.*heavy,55.-4.*heavy,x);
   float across=smoothstep(7.,34.,-z);
   float scale=1.-.52*heavy;
   float wind=scale*(.061+.918*clothFlow.x+.258*clothFlow.y);
   float travel=clothFlow.z-.16*(1.-u)+side*.146;
   float weight=clothFlow.y*(.784+side*.157+.142*sin(travel*9.67-1.13));
   float burst=(.67*sin(7.738*travel+1.37*side)+.29*sin(11.2*travel-.52*side));
   float phase=12.877*travel-.041*z+.027*y+.583*side;
   float flip=.635*sin(phase)+.365*cos(.783*phase+side*2.14);
   float bank=wind*(.816*burst+.419*flip);
   float fall=y-117.-side*4.313-(.193+.18*side)*z-.0061*z*z+8.53*heavy;
   float knee=y-177.+side*7.394+.412*z+.0038*z*z-.13*(x-39.);
   knee+=weight*(10.93-.114*z);
   fall-=weight*(4.64+.067*z);
   float hip=x-37.6-side*4.32-.21*(y-182.)+.0026*(y-196.)*(y-196.);
   vec3 delta=vec3(fall,knee,hip)+vec3(4.263*bank,-6.51*bank,5.74*bank);
   float intensity=(.697+.28*wind+.238*bank)*scale+.314*weight;
   vec3 brush=vec3(outseam,outseam*(.64+.36*smoothstep(-47.,12.,z)),across*smoothstep(156.,194.,y));
   vec3 width=vec3(4.2,5.11,3.84);
   vec3 d=delta/width;
   vec3 values=exp(-d*d);
   vec3 ink=exp(-d*d*6.34);
   vec3 rim=exp(-(d-1.46)*(d-1.46));
   float relief=dot(brush,1.59*rim-2.193*values)*intensity;
   float colour=dot(brush,.147*values+.131*ink-.093*rim)*intensity;
   // A shorter diagonal crease opens behind the loaded knee.
   float bend=(y-(139.+6.4*side)-.346*x-.116*z+10.1*weight)*.195;
   float pinch=weight*across*smoothstep(14.,33.,x);
   float seam=exp(-bend*bend),edge=exp(-(bend-.93)*(bend-.93));
   colour+=pinch*(.219*seam-.136*edge+.11*seam*seam*seam);
   relief+=pinch*(2.91*edge-3.47*seam);
   // The loaded side fills out before air escapes along the back seam.
   float lift=scale*wind*(1.328+1.53*burst+1.176*flip);
   float move=(relief+lift)*outseam;
   float slack=wind*mask*(.863+.71*flip+.834*burst);
   vec4 response=vec4(side*move,slack*(.828*across-.3*outseam),-.628*relief*across-slack,colour)*mask;
   // One side can be bent almost double while the other knee holds
   // her weight. Pull each panel from its own hinge, keeping the
   // waistband, both seams and the rolled hems still.
   float flex=mix(kneeLoad.x,kneeLoad.y,step(0.,cut.x));
   if(flex>.001){
      float flank=smoothstep(19.,48.,x);
      float reverse=smoothstep(1.,24.,-z);
      float join=smoothstep(7.,27.,x)*(1.-smoothstep(54.,77.,x));
      float kneeBand=smoothstep(96.,129.,y)*(1.-smoothstep(173.,218.,y));
      float pleat=flex*kneeBand*join*(1.-.312*heavy);
      float along=x-32.-side*2.3;
      float peak=145.+4.21*side+.221*along+.012*along*along+9.76*flex;
      float line=y-peak-.16*(z+40.)-.019*(z+28.)*(z+28.);
      float turn=y-121.-.22*along+.011*along*along+.333*z+14.43*flex;
      vec2 dist=vec2(line*.248,turn*.257);
      vec2 paint=exp(-dist*dist);
      vec2 edge=exp(-(dist-1.228)*(dist-1.228));
      vec2 ink=exp(-dist*dist*6.67);
      vec2 fill=vec2(max(reverse,flank*.73),flank);
      float fold=dot(fill,2.479*edge-3.733*paint);
      response.z+=(-fold*reverse+2.88*smoothstep(5.,33.,z))*pleat;
      response.x+=side*(.917*fold+3.76*flank)*pleat;
      response.y+=(1.73+.79*fold)*pleat;
      response.w=(1.-.199*flex)*response.w+pleat*dot(fill,.173*paint+.123*ink-.151*edge);
      // On the light bloomers the taut panel follows the kneecap. Carry
      // the loose cloth towards the cuff, with one diagonal pinch and a
      // shorter echo running into the shadow behind each bent leg.
      if(heavy<.5 && kneeBand>0. && flex>.084){
         float tuck=flex*flex*kneeBand;
         float crease=y-149.-.317*z+.049*along+.005*along*along-4.76*side;
         vec2 r=vec2(.191*crease,.223*(crease-18.+.218*z+.18*along));
         vec2 ridge=exp(-(r+1.19)*(r+1.19));
         vec2 deep=exp(-r*r);
         vec2 weights=vec2(flank*(1.-.29*reverse),flank*reverse)*tuck;
         float folds=dot(weights,2.26*ridge-4.76*deep);
         response.x+=side*(folds-5.47*tuck*flank);
         response.z-=tuck*(.178*z*smoothstep(3.,36.,z)+.67*folds*reverse);
         response.y-=tuck*(4.07*flank-1.34*reverse);
         response.w+=dot(weights,.251*deep-.13*ridge);
      }
   }
   if(padSeat.w>.01){
      // Seated pattern. The material is taut over the patella. The
      // loose upper cloth folds into a fan below the waistband, with
      // the tip of each fold moving as the body rocks in the seat.
      float stress=(.833+.238*weight+.116*bank)*padSeat.w*(1.-.32*heavy);
      float hinge=smoothstep(133.,163.,y)*(1.-smoothstep(223.,257.,y));
      float front=smoothstep(1.,23.,z);
      float sideLight=smoothstep(26.,49.,x)*(1.-smoothstep(12.,41.,-z));
      float pull=side*2.611+1.84*sin(2.66*travel+.842*side)+5.717*weight;
      float lay=x-31.-7.21*heavy;
      float grain=lay+.277*z;
      float low=y-168.-.489*lay-.0111*lay*lay+.34*z-.716*pull;
      float mid=y-195.-.416*grain-.0067*grain*grain+.161*z+.792*pull;
      float longFold=x-28.21-.412*(y-188.)-.0039*(y-196.)*(y-196.)-3.7*side-1.32*pull;
      vec3 d=vec3(low*.286,mid*.241,longFold*.239);
      vec3 pen=exp(-d*d);
      vec3 thin=exp(-d*d*8.737);
      vec3 light=exp(-(d+1.334)*(d+1.334));
      vec3 base=vec3(sideLight*.93,max(front,sideLight)*smoothstep(-24.,2.,lay),
          front*(1.-smoothstep(182.,229.,y)));
      base*=stress*hinge;
      float pinch=dot(base,1.791*light-3.301*pen);
      vec2 along=normalize(vec2(max(.07,lay),max(.7,z)));
      response.x+=side*pinch*along.x*sideLight;
      response.z+=pinch*along.y;
      response.w+=dot(base,.159*pen+.095*thin-.084*light);
   }
   return response;
}
`
