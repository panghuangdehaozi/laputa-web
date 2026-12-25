import {causeway,outpost,observatory,watchSteps,crest} from './水系.js'

// The three high lights are in the double thickness of the tower wall.
// Project each arched opening onto the slates along the same ray. Use
// the view-ray distance to each shaft for a soft airborne scattering.
export const windowLight=`
   if (p.x< -28. && p.x> -35. && p.y>32.019 && p.y<32.645 && p.z>34. && p.z<41. && uNoPaint<.5) {
      const float cs=${Math.cos(causeway)},sn=${Math.sin(causeway)};
      mat2 basis=mat2(cs,sn,-sn,cs);
      vec3 localP=vec3(basis*p.xz-vec2(0.,${outpost}),p.y-${observatory.base});
      vec2 t=localP.xy;
      // The horizontal chart of the flagstones would stretch vertically
      // on the risers. Use the actual face axes at walking distance.
      if(t.y<1.57 && t.y> -3.12 && t.x>-.77 && t.x<1.996 && (p.y>32.467||t.y<.32)){
         float lane=abs(t.x+.155*smoothstep(-2.868,.234,t.y));
         if(abs(uKind-8.)<.5&&lane<.44){
            vec3 peat=washes(t*vec2(18.3,16.7));
            float earth=1.-smoothstep(.264,.391,lane+.074*(peat.x-.5));
            float mottling=smoothstep(.267,.719,peat.y*.76+.24*washes(t*3.46).x);
            final=mix(final,final.ggr*vec3(.32,.38,.353)+vec3(.021,.014,.019),earth*(1.-.62*mottling));
         }else if(uKind<1.5||abs(uKind-16.)<.5){
            vec2 axis=abs(basis*N.xz);
            vec2 face=N.y>.61?t:vec2(axis.x>axis.y?t.y:t.x,localP.z);
            vec3 stain=washes(face*vec2(2.713,3.62));
            vec3 gritStone=washes(17.67*face+.032*stain.rb);
            float pit=smoothstep(.576,.751,.52*gritStone.g+.48*stain.r);
            float mica=smoothstep(.53,.778,.7*gritStone.b+.3*stain.b);
            final*=1.+.24*mica-.27*pit+.246*(gritStone.r-.48);
            if(t.x>.704&&t.y<.26){
               float dx=abs(t.x-${watchSteps.u});
               float damp=1.-smoothstep(.0,.083,abs(dx-.357));
               float h=${crest}-p.y;
               float ground=h-(t.y+${-watchSteps.z})*${watchSteps.rise/watchSteps.pitch};
               float creep=damp*smoothstep(.43,.582,.32*gritStone.b+.51*stain.b+.17*stain.r);
               creep*=1.-smoothstep(.006,.099,-ground);
               final=mix(final,final*vec3(.217,.483,.187),creep*.84);
               if(dx>.344&&h>-.021&&axis.x>.8){
                  vec2 blocks=vec2(t.y*2.65,(h+.021)*7.8);
                  blocks.x+=.342*floor(blocks.y);
                  vec2 joint=abs(fract(blocks+.009*(gritStone.bg-.5))-.5);
                  float seam=max(joint.x,joint.y);
                  final*=1.-.31*smoothstep(.481,.5,seam);
                  final*=1.-.36*smoothstep(.027,.096,-ground)*exp(-19.*max(0.,h));
               }
               if(dx<.36&&N.y<.65)final*=.772+.216*stain.r;
            }else if(lane<.361){
               float vein=1.-smoothstep(.0,.04,abs(stain.r+.08*gritStone.b-.617));
               final*=.984-.129*vein-.237*(1.-max(N.y,.0));
            }
         }
      }
      if(p.y<32.471&&t.x>.25&&t.x<2.24&&t.y>.38&&dot(t,t)<8.12){
         vec3 dir=normalize(vec3(.471+.09*uHour,.882,.247-.111*uHour));
         vec3 normalL=vec3(basis*N.xz,N.y);
         vec3 v=vec3(basis*(cameraPosition.xz-p.xz),cameraPosition.y-p.y);
         vec3 eye=v/max(length(v),.0001);
         vec3 crossRay=eye-dir*dot(eye,dir);
         float aperture=0.,shaft=0.,rimLight=0.;
         for(int i=0;i<3;i++){
            float a=.19634954*(float(i)+1.5);
            vec2 axis=vec2(sin(a),cos(a)),across=vec2(axis.y,-axis.x);
            float d=(2.719-dot(t,axis))/dot(dir.xy,axis);
            float h=localP.z+d*dir.z;
            float halfWidth=i==1?.184:.154;
            float side=abs(dot(t+dir.xy*d,across))/halfWidth;
            float cut=max(side,length(vec2(side,max(0.,h-.225)*8.48)));
            cut=max(cut,(.173-h)*9.73);
            float softness=.037+.226*clamp(d,0.,1.7);
            aperture+=1.-smoothstep(.97-softness,.97+softness,cut);
            rimLight+=exp(-max(0.,d)*1.939-1.27*side*side);
            vec3 ray=vec3(axis*2.72,.201)-localP;
            float along=clamp(dot(ray,crossRay)/max(.001,dot(crossRay,crossRay)),0.,length(v));
            vec3 off=ray-eye*along;
            float before=dot(off,dir);
            off-=before*dir;
            float w=dot(off,off)+.53*off.z*off.z;
            float fade=smoothstep(.03,.47,before)*(1.-smoothstep(.87,1.51,before));
            shaft+=fade*exp(-w*60.)*min(1.,length(v)*1.31);
         }
         float facing=dot(normalL,dir);
         float floorShadow=1.-smoothstep(.131,.248,distance(t,vec2(.857,1.523)));
         float sky=smoothstep(.57,2.76,length(t));
         vec3 amber=mix(vec3(1.,.876,.587),vec3(1.,.502,.204),uHour);
         final*=mix(vec3(.562,.65,.732),vec3(.955,.975,.984),sky);
         final*=1.-.49*floorShadow*(1.-smoothstep(.002,.04,localP.z));
         final+=aperture*(.4+.69*max(0.,facing))*amber*(.135+.767*final)*(.987-.314*uHour);
         final+=rimLight*(.057+.16*final)*mix(vec3(.649,.855,1.),amber,uHour);
         final+=amber*.087*shaft;
         vec2 star=t-vec2(.857,1.523);
         float spill=exp(-6.*length(star)-.98*abs(localP.z-.21));
         float brass=step(38.5,uKind)*(1.-step(40.5,uKind));
         final+=.081*spill*amber+brass*vec3(.187,.091,.014)*(.36+spill+.5*abs(N.y));
         // Light cast onto the door reveal, cabinets and adjacent wall.
         vec3 lamp=localP-vec3(t.x<1.286?.959:1.613,.568,.209);
         float occlusion=dot(lamp*vec3(.73,1.,.91),lamp);
         vec3 pendant=localP-vec3(.708,.743,.315);
         float rung=clamp(floor(.5+pendant.y/.46),0.,2.);
         pendant.xy-=rung*vec2(.036,.46);
         vec2 footPrint=abs(t-vec2(1.266,.631))-vec2(.0,.071);
         float seatShadow=1.-smoothstep(.0,.107,max(abs(footPrint.x-.566)-.19,footPrint.y));
         float footScope=1.-smoothstep(.039,.153,length(t-vec2(.684,2.258)));
         float source=1./(1.+424.*occlusion)+.242*exp(-33.*occlusion);
         source+=.54/(1.+296.*dot(pendant,pendant));
         source+=.32*exp(-136.*dot(localP-vec3(.682,.54,.183),localP-vec3(.682,.54,.183)));
         final*=1.-.53*max(seatShadow,footScope)*(1.-smoothstep(.0,.046,localP.z));
         final+=source*vec3(.911,.44,.092)*(.534+.481*uHour)*(.77+1.17*final);
         final+=amber*.054*exp(-6.6*abs(t.x-1.286)-3.17*abs(t.y-.49));
         final+=vec3(.144,.102,.05)*exp(-3.4*length(t-vec2(1.716,1.28)))*smoothstep(.09,.34,localP.z);
      }
   }`
