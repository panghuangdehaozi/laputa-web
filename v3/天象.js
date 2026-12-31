import {watchSteps,crest,outpost} from './水系.js'
// These directions are fixed in city space. The moon, its reflection
// and the belt of stars keep their bearings while the viewer turns.
export const moon='normalize(vec3(-.096,.493,-1.))'
export const firmament=`
 uniform vec4 uSeason;
 uniform float uBow,uSkyTime;
 vec3 skyHash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.xxy+q.yzz)*q.zyx);
 }
 // Project each light as an angular spot. Conserve the light from a
 // subpixel point on a phone rather than letting it wink in and out.
 vec3 starlight(vec2 sky,float spacing,float pixelAngle,float haze){
    vec2 p=sky*spacing;
    vec3 seed=skyHash(floor(p));
    vec2 d=fract(p)-(.19+.62*seed.xy);
    float r2=dot(d,d);
    float r=.013+.026*seed.y*seed.y;
    float w=min(.169,max(r,spacing*pixelAngle*.654));
    float fire=(exp(-r2/(w*w))*r*r/(w*w)+.134*exp(-68.*r2));
    float gate=smoothstep(.846-.31*haze,1.,seed.z);
    vec3 tint=mix(vec3(.56,.822,1.),vec3(1.,.902,.677),smoothstep(.45,.91,seed.x));
    return tint*gate*fire*(1.09+.237*sin(34.*seed.z+uSkyTime*(.67+seed.y)));
 }
 vec3 eveningSky(vec3 c,vec3 ray,float px,vec3 forward){
    float night=uSeason.x;
    float cloud=smoothstep(.317,.845,c.r-.23*(c.b-c.r));
    float h=smoothstep(-.181,.71,ray.y);
    if(uSeason.y>.001){
       vec2 whorl=ray.xz/(.41+abs(ray.y))+.0021*uSkyTime*vec2(1.,.2);
       vec3 banks=texture2D(field,.326*whorl).rgb;
       float belt=.67*banks.r+.33*texture2D(field,.809*whorl-.18*banks.rg).b;
       float grey=.35*c.r+.52*c.g+.13*c.b;
       vec3 low=mix(vec3(.119,.224,.34),vec3(.756,.833,.856),.64*grey+.33*belt);
       low+=.186*(belt-.54)+vec3(.055,.098,.083)*(1.-h);
       c=mix(c,low,uSeason.y);
    }
    if(night>.001){
       // Fold the polar cap onto a second chart to avoid pinched stars
       // at the zenith. A mottled gap divides the pale galactic arms.
       vec2 map=vec2(atan(ray.x,ray.z+.00001),asin(clamp(ray.y,-1.,1.)));
       vec2 dust=ray.xy+.29*ray.zx;
       vec3 soot=texture2D(field,dust*.481).rgb;
       vec3 mote=texture2D(field,dust*1.61+.14*soot.rg).rgb;
       float ridge=dot(ray,vec3(.511,-.718,-.471))+.24*(soot.r-.56)+.068*(mote.b-.51);
       float billow=exp(-8.5*abs(ridge))*(.59+.8*soot.g+.49*mote.b);
       float ink=billow*(1.-.8*exp(-63.*abs(ridge+.017)))*smoothstep(.16,.949,mote.r);
       vec3 deep=mix(vec3(.122,.328,.491),vec3(.018,.055,.19),h);
       deep+=vec3(.078,.142,.173)*ink+vec3(.039,.023,.094)*billow;
       deep+=vec3(.035,.032,.074)*(soot.g-.51);
       float polar=smoothstep(.76,.93,abs(ray.y));
       vec2 uv=vec2(map.x,ray.y*1.31);
       vec3 points=starlight(uv,58.569,px,billow*.42)+starlight(uv.yx,21.645,px,billow*.21);
       if(polar>.0)points=mix(points,starlight(ray.xz,43.,px,billow),polar);
       float altitude=smoothstep(-.065,.28,ray.y);
       deep+=points*altitude;
       vec3 toMoon=ray-${moon};
       // The painted disc is round on the image plane even at the edge
       // of a wide lens. Keep its centre, halo and clouds on the sky dome.
       vec3 offset=ray/max(.04,dot(ray,forward))-${moon}/max(.04,dot(${moon},forward));
       float angle=length(toMoon);
       float d=mix(length(offset),angle,smoothstep(.07,.31,angle));
       float ring=.35*exp(-10.*d)+.38*exp(-36.*d);
       deep+=vec3(.779,.872,1.)*ring;
       float disc=1.-smoothstep(.040-px,.040+px,d);
       float pores=smoothstep(.318,.663,texture2D(field,toMoon.xy*7.).g);
       deep=mix(deep,vec3(1.,.982,.859)-vec3(.04,.046,.055)*pores,disc);
       float cover=cloud*(1.-.77*altitude);
       vec3 bank=vec3(.058,.117,.233)+c*vec3(.242,.319,.366);
       bank+=vec3(.208,.253,.302)*exp(-4.2*d)*smoothstep(.43,.9,cloud);
       vec3 trim=vec3(.067,.156,.189)*smoothstep(.48,.91,cloud)*exp(-1.3*d);
       c=mix(c,mix(deep,bank+trim,min(.994,cover)),night);
    }
    if(uBow>.001){
       // Mist on the side opposite the light carries a broad, translucent
       // arc. The secondary bow is softer and reverses its colour order.
       float theta=acos(clamp(dot(ray,normalize(vec3(.814,-.536,-.582))),-1.,1.));
       float p=theta-.753;
       vec3 mainArc=exp(-pow(abs((p-vec3(.029,.002,-.028))*35.),vec3(2.)));
       vec3 echo=exp(-pow(abs((p-vec3(.108,.147,.183))*29.),vec3(2.)));
       float power=uBow*smoothstep(-.044,.116,ray.y)*(1.-.63*cloud);
       c+=((mainArc+.241*echo)*vec3(.365,.271,.329)+.042*(1.-smoothstep(-.12,.032,p)))*power;
    }
    return c;
 }
`
// Only the exterior compositor has the depth buffer and bridge frame.
// The transparent garden dome shares the sky above, without this pass.
export const cityLight=`
 // From the quay the seven arched bays and the treasury share the
 // outdoor pass. Let the cool skylight fall away beneath their roof.
 // Test the surface so the ship stays in the weather through a doorway.
 float gallerySky(vec3 p){
    float r=length(p.xz);
    float nave=1.-smoothstep(4.06,4.46,abs(p.x));
    float aisle=smoothstep(26.23,26.85,r)*(1.-smoothstep(-.51,.0,abs(p.x)+.9*p.z));
    float roof=smoothstep(.78,1.21,p.y)*(1.-smoothstep(6.12,7.31,p.y));
    roof*=1.-smoothstep(-19.56,-18.38,p.z);
    return 1.-roof*max(nave,aisle)*(1.-smoothstep(24.72,29.68,r));
 }
 // The two armillary lamps cast small, overlapping pools of light
 // down the broken steps. Reconstruct the receiving surface from
 // depth so the grass, moving visitors and the copper skids all agree.
 float lampWash(vec3 v){
    float d2=dot(v,v);
    return (1.-smoothstep(.071,.568,d2))/(1.+11.4*d2);
 }
 vec3 starLamps(vec3 albedo,float z){
    if(persp<.5||z>10.3||groveEye.y<25.||groveEye.z<28.)return vec3(0.);
    vec3 pos=groveEye+z*(mat3(groveWorld)*vec3((2.*uv0-1.)*groveCone,-1.));
    vec3 p=bridgeSpace(pos)-vec3(${watchSteps.u},${crest+.268},${watchSteps.z+.045+outpost});
    float spread=lampWash(p-vec3(-.489,.069,0.))+lampWash(p-vec3(.489,.028,0.));
    return spread*vec3(.711,.363,.128)*(.17+albedo)*(.994+.016*sin(uSkyTime*2.53));
 }
 // Preserve the warm panes, navigation beacons and reflections. A cold
 // skylight reaches the dark side of the masonry even after sundown.
 vec3 airLight(vec3 c,float z,float scale){
    float remote=persp>.5?smoothstep(2.,69.,z):.49;
    float y=dot(c,vec3(.27,.57,.16));
    float cloud=scale*uSeason.y,night=scale*uSeason.x;
    if(cloud>.001){
       vec3 overcast=mix(c,vec3(y),.24)*vec3(.699,.79,.884)+vec3(.004,.024,.061);
       overcast=mix(overcast,vec3(.53,.683,.748),(.084+.362*remote)*uSeason.z);
       c=mix(c,overcast,cloud);
    }
    if(night>.001){
       vec3 dark=c*vec3(.217,.423,.601)+vec3(.006,.022,.071)+vec3(.026,.046,.086)*remote;
       dark+=vec3(.061,.124,.176)*smoothstep(.561,.93,y);
       float lamp=smoothstep(.616,.765,c.r-c.b)*smoothstep(.931,.998,c.r)*smoothstep(.41,.613,c.g);
       float fire=smoothstep(.409,.58,c.g-c.b)*smoothstep(.82,.997,c.g);
       float lapis=smoothstep(.214,.487,c.b-c.r)*smoothstep(.733,.992,c.b);
       dark=mix(dark,c,clamp(lamp+fire+.791*lapis,0.,1.));
       // Keep the reflected amber around a bright lens, too. A red roof
       // stays on the blue side of the grade unless it catches a lamp.
       float spill=smoothstep(.134,.459,c.r-c.g)*smoothstep(.216,.641,c.r-c.b)*smoothstep(.34,.893,c.r);
       dark+=vec3(.36,.131,.018)*spill*(1.-lamp);
       c=mix(c,dark,night)+starLamps(c,z)*night*night;
    }
    return c;
 }
`

// Thin sheets gather in the low stone joints. Raindrop rings are born in
// world space on a particular pool or slab, independent of the camera.
export const wetStone=`
 uniform vec4 uSeason;
 uniform float uSkyTime,uExposure;
 float showers(vec2 p){
    vec2 cell=floor(p);
    vec3 q=fract(cell.xyx*vec3(.137,.248,.224));
    q+=dot(q,q.yzx+33.33);
    vec3 d=fract((q.xxy+q.yzz)*q.zyx);
    float t=fract(uSkyTime*(.873+.891*d.x)+d.z*13.);
    float r=length(fract(p)-(.28+.44*d.xy));
    float width=max(.014,fwidth(r)*.69);
    float ring=1.-smoothstep(.0,width,abs(r-.351*t));
    return ring*(1.-t)*(1.-t)*smoothstep(.0,.08,t)*smoothstep(.21,.78,d.z);
 }
 void weatherStone(inout vec3 c,vec3 p,vec3 N,float farEye,float kind,vec3 grain){
    float night=uSeason.x;
    if(night>.0){
       if(abs(kind-7.)<.5||abs(kind-20.)<.5||abs(kind-45.)<.5){
          vec3 ray=reflect(normalize(p-cameraPosition),N);
          float spread=smoothstep(.972,.999,dot(ray,${moon}));
          c+=vec3(.63,.721,.81)*spread*(.263+grain.r)*night;
       }
    }
    float wet=uExposure*uSeason.w;
    if(wet>.001&&farEye<22.&&N.y>.45){
       bool pond=abs(kind-7.)<.5||abs(kind-20.)<.5||abs(kind-45.)<.5||abs(kind-49.)<.5;
       if(!pond&&!(kind<3.5||abs(kind-16.)<.5||abs(kind-13.)<.5))return;
       float weight=(1.-smoothstep(6.,22.,farEye))*wet;
       vec3 fleck=texture2D(uWashes,p.xz*.649).rgb;
       if(!pond){
          float spot=.55*fleck.r+.26*texture2D(uWashes,p.xz*.237).g+.19*fleck.b;
          float basin=smoothstep(.526,.614,spot)*smoothstep(.912,.994,N.y);
          float edge=1.-abs(dot(N,normalize(cameraPosition-p)));
          float glaze=.029+.62*edge*edge;
          vec3 sky=mix(vec3(.34,.573,.718),vec3(.891,.962,.99),smoothstep(.33,.77,fleck.g));
          c=mix(c*.789,sky,weight*basin*glaze)+c*.211*(1.-weight);
          weight*=basin;
       }
       if(uSeason.z>.001&&farEye<5.61){
          float drop=showers(p.xz*7.1);
          c+=vec3(.689,.783,.814)*drop*weight*uSeason.z*(1.-smoothstep(2.,5.61,farEye));
       }
    }
 }
`
