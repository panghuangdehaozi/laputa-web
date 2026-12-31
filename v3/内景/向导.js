import * as T from 'three'
import {gardenerSculpt,anchorLeg} from '../../v2/园丁.js'
import {companionBird} from './黄鸟.js'
import {route,lengths,stations,stepAt,shrine,portal,memorial,unitM,groundM} from '../中轴.js'
const {cos,sin,abs,min,max,PI,hypot,atan2,sqrt,exp}=Math
const tau=PI*2
import {revive} from './转运.js'
const {clamp,smoothstep,lerp}=T.MathUtils
const wrap=x=>atan2(sin(x),cos(x))
const chase=(x,y,rate,dt)=>lerp(x,y,1-exp(-dt*rate))
const toward=(x,y,d)=>x+clamp(y-x,-d,d)
const v=(...p)=>new T.Vector3(...p)
const vertical=v(0,1,0)

// Use the same measured segments to turn at the forest opening and to
// work out how long to wait for someone who stops or leaves the path.
export function station(at){
 const x=at.x*unitM,z=at.z*unitM
 let s=0,d=Infinity
 for(let i=1;i<route.length;i++){
   const [u,,w]=route[i-1],dx=route[i][0]-u,dz=route[i][2]-w
   const l=lengths[i]-lengths[i-1]
   const t=clamp(((x-u)*dx+(z-w)*dz)/(l*l),0,1)
   const a=x-u-t*dx,b=z-w-t*dz,k=a*a+b*b
   if(k<d){d=k;s=lengths[i-1]+l*t}
 }
 return {s,d:sqrt(d)}
}
// A measured out-and-back route. Its clock belongs to the keeper, never
// to an arrival point, a selected player, or the opening of a door.
// Follow the outer arc of the path before the grove. Turning later
// crosses the runners' line; turning wider catches the raised paver.
const patrol=new T.CatmullRomCurve3([
  portal(2.32,0,21.6),portal(2.48,0,36),portal(2.47,0,50),portal(3.72,0,57.06),
  shrine(-38.2,0,108.8),shrine(-28,0,94.3),shrine(-15,0,84.6),
  shrine(-5,0,77.8),shrine(2.08,0,73.36),shrine(4.34,0,66.58)
].map(p=>v(...p)))
patrol.arcLengthDivisions=2048
const finish=patrol.getLength()
const bank=finish-9.51
function track(s){
 const p=patrol.getPointAt(clamp(s/finish,0,1))
 const d=patrol.getPointAt(min(1,(s+.65)/finish)).sub(patrol.getPointAt(max(0,(s-.65)/finish)))
 return {p,axis:atan2(d.x,d.z)}
}

function assemble(group,packet,asleep=false,weather=null){
 // Workshop positions are already expressed in the local frame of each
 // joint. Identity inverse binds preserve the sculpt's metal panel seams.
 const {body,joints}=packet?{joints:packet.joints,body:{geometry:packet.rig?.geometry||revive(packet.body)}}:gardenerSculpt()
 const g=body.geometry,{links,glaze}=g.attributes
 const bones={},bind=[],list=[]
 for(const {name,parent,pt} of joints){
   const joint=bones[name]=new T.Bone()
   joint.name=name
   joint.position.set(...pt)
   if(parent!==-1)bones[parent].add(joint)
   list.push(joint)
   bind.push(new T.Matrix4())
 }
 if(!packet){
    // Each plate belongs entirely to one of the keeper's rigid bones.
    const BoneIndex=joints.length>256?Uint16Array:Uint8Array
    const n=links.count,index=new BoneIndex(n*4),weights=new Uint8Array(n*4)
    const tint=new Float32Array(n*3),c=new T.Color()
    for(let i=0;i<n;i++){
      index[i*4]=links.getX(i);weights[i*4]=255
      c.setRGB(glaze.getX(i),glaze.getY(i),glaze.getZ(i),T.SRGBColorSpace)
      const type=glaze.getW(i)
      if(type<1.1){c.r*=.51;c.g*=.72;c.b*=.9}
      else if(type<3){c.r*=.79;c.g*=.97;c.b*=1.12}
      c.toArray(tint,i*3)
    }
    g.setAttribute('skinIndex',new T.BufferAttribute(index,4))
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true))
    g.setAttribute('color',new T.BufferAttribute(tint,3))
    g.deleteAttribute('links')
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:.14,side:T.DoubleSide})
 // All oxidation is sampled in each machined part's resting coordinates.
 // A spot of verdigris moves with its plate, even when the arm curls.
 mat.defines={HUSK:+asleep}
 mat.onBeforeCompile=s=>{
    s.uniforms.plumeNight={get value(){return weather?.night||0}}
    if(!asleep){
       s.uniforms.opticFocus={get value(){return weather.focus}}
       s.uniforms.claws={value:weather.claws}
       s.uniforms.paws={value:weather.paws}
       s.uniforms.toes={value:weather.toes}
    }
    s.vertexShader=`attribute vec4 glaze; varying vec4 ox;varying float plateSeed;varying vec3 keeperPoint;\n#if HUSK == 0\nuniform vec3 claws;\n#endif\n`+s.vertexShader.replace('#include <project_vertex>',`
      keeperPoint=(modelMatrix*vec4(transformed,1.)).xyz;
      #if HUSK == 0
        if(glaze.w>5.9){
           vec3 press=(keeperPoint-claws)*vec3(6.3,11.,6.3);
           transformed.y-=.019*(1.-smoothstep(.02,1.,dot(press,press)));
        }
      #endif
      #include <project_vertex>
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ox=vec4(position,glaze.w);
      plateSeed=skinIndex.x*2.734;
      if(glaze.w>5.9){
        transformed.xz+=position.xz*.008;
        transformed.y+=.005*sin(position.x*14.+position.z*9.)+.004;
      }`)
    s.fragmentShader=`
      uniform float plumeNight;
      #if HUSK == 0
         uniform vec3 claws,paws,toes[2];
         uniform float opticFocus;
      #endif
      varying vec4 ox;varying float plateSeed;varying vec3 keeperPoint;
      float crust(vec2 p){
        vec2 f=fract(p),i=floor(p); f=f*f*(3.-2.*f);
        vec4 k=dot(i,vec2(1.,113.))+vec4(0.,1.,113.,114.);
        vec4 n=fract(sin(k)*43758.535);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
      // Slice continuous part-local noise through the actual casting.
      // A single projection would stretch into ribbons on a round breastplate.
      float scaleOx(vec3 p){
        float s=floor(p.z);
        vec2 uv=p.xy+s*vec2(13.,47.);
        float t=fract(p.z);
        return mix(crust(uv),crust(uv+vec2(13.,47.)),t*t*(3.-2.*t));
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 q=ox.xyz;
      // Break up the axes of the casting before sampling. In bulbous
      // cuffs a common vertical grain looks like repeated streaks.
      vec3 plate=q*12.;
      float course=plateSeed*.764;
      vec2 cs=vec2(cos(course),sin(course));
      plate.xy=mat2(cs,vec2(-cs.y,cs.x))*plate.xy;
      plate.yz=mat2(.8,.6,-.6,.8)*plate.yz;
      vec3 block=plate+mod(vec3(plateSeed,-plateSeed*.49,.731*plateSeed),19.);
      vec2 uvStone=block.xy+.41*block.z;
      // Match the patina to the projected casting, including the
      // reflected view. Fine pits fade before the broad oxidation does.
      float footprint=length(fwidth(plate));
      float finePaint=1.-smoothstep(.054,.217,footprint);
      float chips=mix(.5,scaleOx(block*10.),.18+.82*finePaint);
      float grain=mix(.5,scaleOx(block*2.22),1.-.57*smoothstep(.29,.94,footprint));
      float wear=.49*scaleOx(block*.663)+.279*grain+.135*scaleOx(block*4.86)+.096*chips;
      if(ox.w>5.9){
         float tip=smoothstep(.51,.99,q.y+.061*sin(18.*q.x+q.z*27.));
         diffuseColor.rgb*=mix(vec3(.32,.44,.41),vec3(.77,1.05,.93),tip)*(.387+1.12*wear);
         float tuft=smoothstep(.04,.296,ox.w-6.)*(1.-step(6.4,ox.w));
         float damp=smoothstep(.28,.761,.67*chips+.33*crust(uvStone*4.4));
         diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.56,.73,.732),diffuseColor.rgb*1.23,damp);
         diffuseColor.rgb+=vec3(.105,.141,.045)*tuft*tip;
         // Small fronds share the shadow of the cushion they grow out of.
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.071,.112,.039)*(.66+.803*grain),.293);
      }else if(ox.w<2.9){
         float metal=step(.019,diffuseColor.g);
         vec3 stock=diffuseColor.rgb;
         float foundry=.5+.5*sin(plateSeed*2.491+.27);
         // The edge of a spot breaks first. Follow the curved casting
         // in part space, with less high frequency contrast at distance.
         float nearMetal=1.-smoothstep(.45,1.86,length(vViewPosition));
         float pits=mix(.5,scaleOx(block*22.3+grain*.47),.12+.88*finePaint);
         float scuff=scaleOx((block+vec3(0.,block.x*.14,0.))*vec3(2.74,21.,3.1));
         float bite=wear+.137*(foundry-.52)+(.095+.121*nearMetal)*(pits-.5)+.103*(chips-.5);
         float rust=smoothstep(.55,.628,bite)*metal;
         float edgeOx=smoothstep(.534,.587,bite)*(1.-smoothstep(.577,.631,bite))*metal;
         float fleck=smoothstep(.76,.93,chips)*smoothstep(.56,.68,wear);
         float lip=pow(1.-min(1.,abs(vNormal.z)),3.);
         vec3 patina=vec3(.04,.115,.078);
         // Wind-polished edges, rubbed horizontal marks and dark rain
         // streaks use individual plate coordinates, even on repeated cuffs.
         float brushing=scaleOx(vec3(block.x*.82,q.y*169.+plateSeed,block.z*.82));
         float trails=scaleOx(block*vec3(2.49,1.84,2.86)+.267*grain);
         float cut=scaleOx(block*vec3(2.23,3.31,4.12)+q.y*3.);
         float scratch=smoothstep(.75,.875,cut)*smoothstep(.31,.73,trails);
         diffuseColor.rgb*=.78+brushing*.16+trails*.17+.129*foundry;
         #if HUSK == 1
            float scale=smoothstep(.395,.603,.82*wear+.18*trails);
            vec3 violet=mix(vec3(.031,.027,.044),vec3(.096,.087,.125),.56*wear+.28*trails+.16*brushing);
            diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.403,.47,.703),violet,.71*metal);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.114,.044,.021),scale*.49*metal);
            patina=mix(vec3(.028,.061,.032),vec3(.055,.116,.066),chips);
            rust=smoothstep(.492,.641,wear+.066*(trails-.5))*metal;
            fleck*=.42;
         #else
            if(ox.w<1.13)diffuseColor.rgb*=mix(vec3(.864,.699,.644),vec3(1.238,1.02,.866),foundry);
            diffuseColor.rgb+=metal*scratch*vec3(.112,.076,.048);
            float cuff=abs(q.y+.111);
            float edge=1.-smoothstep(.079,.108,cuff);
            float recess=smoothstep(.536,.776,q.y+.311*abs(q.x));
            diffuseColor.rgb*=1.-metal*(.21*recess+.178*(1.-edge)*(1.-step(.001,q.y))*step(-.219,q.y));
            // Dark copper bleeding into a rain streak under each lip.
            diffuseColor.rgb*=1.-metal*vec3(.245,.177,.089)*smoothstep(.577,.805,trails+.153*rust);
            patina=mix(vec3(.021,.063,.056),vec3(.091,.203,.111),chips*trails);
         #endif
         diffuseColor.rgb*=.69+.55*wear+.12*chips;
         diffuseColor.rgb=mix(diffuseColor.rgb,patina,rust*.74);
         diffuseColor.rgb*=1.+metal*(.2+.19*nearMetal)*(pits-.5);
         diffuseColor.rgb*=1.-edgeOx*.34;
         float trace=smoothstep(.727,.869,scuff)*smoothstep(.258,.634,grain)*metal;
         diffuseColor.rgb+=vec3(.095,.061,.029)*trace*(.25+.75*nearMetal);
         diffuseColor.rgb+=vec3(.077,.107,.056)*rust*smoothstep(.641,.819,pits);
         diffuseColor.rgb+=vec3(.099,.071,.038)*edgeOx*smoothstep(.52,.72,chips);
         diffuseColor.rgb*=1.-.211*metal*smoothstep(.566,.769,trails)*smoothstep(.451,.739,wear);
         // Flecks held by the same damp patches and chips in the metal.
         float lichen=smoothstep(.544,.622,.4*wear+.246*grain+.354*trails+.123*(pits-.5));
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.109,.158,.044)*(.36+.91*chips),metal*lichen*rust*.394);
         // On the ridges the damp stain follows the edge of the cushion
         // down onto the brass. The last tiny islands break off alone.
         float seam=q.y+.251*abs(q.x)+.101*wear+.143*grain+.065*chips+.032*trails;
         float spring=metal*smoothstep(.063,.329,abs(q.x))*smoothstep(.937,1.063,seam);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.092,.025)*(.437+.931*wear+.466*chips),spring*.776);
         diffuseColor.rgb+=metal*(vec3(.028,.032,.022)*lip+vec3(.12,.084,.044)*fleck);
         // Burnished copper still catches the window as the arm rolls.
         // Dampen isolated pinpricks at the ordinary walking distance.
         float spun=1.-step(.061,abs(ox.w-2.23));
         vec3 brassTone=stock*(.75+.14*wear+.17*grain);
         diffuseColor.rgb=mix(diffuseColor.rgb,brassTone,max(.84*spun,.31*smoothstep(.34,.85,footprint)));
      }
      #if HUSK == 1
         if(abs(ox.w-4.)<.11)diffuseColor.rgb=vec3(.012,.006,.006);
      #endif
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=ox.w>5.9?.94:ox.w>2.91&&ox.w<3.1?.31:.358+.414*wear;
    `).replace('#include <opaque_fragment>',`
      #if HUSK == 0
         if(abs(ox.w-4.)<.11){
            outgoingLight*=.55;
            outgoingLight+=diffuseColor.rgb*vec3(.539,.627,.411);
         }
      #endif
      outgoingLight+=diffuseColor.rgb*(ox.w>5.9?.27:.20);
      // Broad strokes of the skylight bend around the cuffs. Use a
      // world-space reflection so the sweep remains fixed to the room.
      vec3 keeperView=normalize(vViewPosition);
      vec3 polished=inverseTransformDirection(reflect(-keeperView,normal),viewMatrix);
      float rim=pow(1.-clamp(dot(keeperView,normal),0.,1.),2.68);
      float key=dot(polished,normalize(vec3(-.519,.733,.41)));
      float flash=smoothstep(.59,.97,key+.11*(chips-.5));
      float vault=smoothstep(.03,.55,polished.y+.072*wear);
      if(ox.w<2.95){
         float bronze=smoothstep(.011,.05,diffuseColor.g);
         float sheen=(1.-.74*smoothstep(.482,.751,wear))*(.72+.24*chips);
         #if HUSK == 1
            // Dead sockets stay dark. A cool rim separates limbs from
            // the root, and broken patches of warmer light find the face.
            vec3 dapple=mix(vec3(.033,.043,.061),vec3(.168,.153,.091),flash);
            outgoingLight+=bronze*sheen*dapple*(.139+.675*vault);
            outgoingLight+=vec3(.049,.098,.126)*rim*(.61+.39*wear);
            // The crown has small gaps above the memorial. Sample in
            // the garden frame, after skinning, so a sun patch continues
            // over a joint line without sliding as the viewer moves.
            vec3 ray=normalize(vec3(-.41,.761,.486));
            vec2 up=keeperPoint.xz-keeperPoint.y*ray.xz/ray.y;
            float canopy=.54*crust(up*1.7)+.335*crust(up*5.2)+.125*crust(up*14.);
            float sunspot=smoothstep(.391,.626,canopy);
            float facing=dot(inverseTransformDirection(normal,viewMatrix),ray);
            float crown=smoothstep(1.,3.,keeperPoint.y);
            float exposed=step(1.1,ox.w)+.36*(1.-step(1.1,ox.w));
            float light=bronze*exposed*smoothstep(-.36,.62,facing)*(.17+.64*sunspot+.24*crown);
            outgoingLight+=vec3(.239,.178,.099)*light*(.46+wear);
            outgoingLight+=vec3(.055,.072,.06)*crown*rim;
         #else
            outgoingLight+=bronze*sheen*(vec3(.051,.057,.069)*vault
              +vec3(.213,.172,.087)*flash+vec3(.295,.234,.151)*smoothstep(.91,1.,key));
            outgoingLight+=vec3(.069,.105,.122)*rim*(.54+.46*vault);
            // Old armour reflects a broad gold sky on its shoulders
            // and the green floor under the raised rings of each cuff.
            vec3 upward=inverseTransformDirection(normal,viewMatrix);
            float direct=dot(upward,normalize(vec3(-1.04,1.,.23)));
            float sky=smoothstep(-.56,.67,direct+.08*grain);
            float ridge=smoothstep(.48,.73,direct+.18*(wear-.54))*smoothstep(.09,.48,upward.y);
            float reflected=polished.y+.372*polished.x+.276*(wear-.52);
            float band=smoothstep(-.18,.34,reflected)*(1.-smoothstep(.36,.77,reflected));
            vec3 bank=mix(vec3(.556,.665,.791),vec3(1.17,1.03,.884),sky);
            outgoingLight*=bank*(.832+.218*max(vault,rim));
            outgoingLight+=bronze*sheen*(vec3(.186,.106,.04)*ridge+vec3(.052,.082,.102)*band);
            outgoingLight+=bronze*vec3(.023,.041,.017)*max(0.,-upward.y);
            // Cool light from the arcade outlines the dark flanks and
            // reads across the shell as the shoulder swings past a pier.
            outgoingLight+=bronze*vec3(.088,.117,.102)*rim*(.34+.66*sky);
            float flank=abs(upward.x)*(.58+.42*wear);
            outgoingLight+=vec3(.059,.088,.103)*flank*rim*(.57+.43*sheen);
            outgoingLight+=diffuseColor.rgb*(.085+.17*rim)*(1.-bronze)*(.46+.54*vault);
            // Catch the rolled edges of the segmented sleeves without
            // painting over the verdigris between ribs.
            float glint=smoothstep(.82,.996,key+.039*(chips-.5));
            float brass=step(1.14,ox.w)*(1.-smoothstep(.39,.68,wear));
            outgoingLight+=bronze*(vec3(.17,.133,.071)*glint+
               brass*vec3(.158,.112,.056)*(.25+.75*sky)*(.61+.39*grain));
            outgoingLight+=vec3(.028,.039,.049)*rim*bronze*(1.-sky);
            // Give the two bearings a broken, satin arc. Their edges
            // should roll with the sleeve, below the clear eye glass.
            if(ox.w>2.16&&ox.w<2.43){
               float polish=smoothstep(.27,.79,.63*wear+.37*grain);
               float shade=step(2.31,ox.w);
               float openFace=.41+.12*polish+.14*sky;
               // The bore collects oil and shows just a worn inner lip.
               vec3 stain=vec3(.049,.033,.019)*(.48+.65*polish);
               float lip=smoothstep(.031,.036,length(q.xy));
               outgoingLight=mix(outgoingLight*openFace,stain+
                  outgoingLight*(.063+.049*polish+.071*lip),shade);
               // The pin turns inside a brushed washer. Pick out the
               // upper quadrant facing the window, not the oiled bore.
               vec2 radial=q.xy/max(length(q.xy),.021);
               float crescent=smoothstep(.22,.94,dot(radial,vec2(-.6,.8))+.23*reflected);
               outgoingLight+=vec3(.19,.149,.091)*crescent*(.49+.38*polish+.43*sky)*(1.-shade);
            }
         #endif
      }else if(abs(ox.w-3.)<.09){
         #if HUSK == 0
            // A reflected arch and its mullion travel over the convex
            // glass with the eye. Leave the centre of the lens dark.
            vec2 uv=polished.xy-vec2(-.241,.54);
            float pane=max(abs(uv.x)-.346,length(vec2(uv.x,max(0.,uv.y)))-.36);
            float opening=(1.-smoothstep(-.038,.064,pane))*smoothstep(-.33,-.1,uv.y);
            opening*=.31+.69*smoothstep(.021,.086,abs(uv.x));
            // The sill bows across the lower hemisphere instead of
            // cutting straight through both pupils at the same height.
            float bow=polished.x*(.24*polished.x+.108);
            float low=1.-smoothstep(.018,.332,abs(polished.y+.448-bow));
            float clear=1.-smoothstep(.014,.063,diffuseColor.r);
            outgoingLight+=clear*(vec3(.011,.061,.064)*vault+vec3(.19,.449,.52)*opening);
            outgoingLight+=vec3(.108,.059,.03)*low*(.29+.63*clear);
            // Both objectives are machined in head space. A narrow
            // amber diaphragm contracts when the visitor holds still.
            // Keep the central pupil, the enamel and dead lenses dark.
            vec3 socket=q.x<0.?vec3(-.097,.146,.045):vec3(.083,.187,.069);
            vec2 lens=(q.xy-socket.xy)/socket.z;
            // When the fine rings share a pixel, keep a single warm
            // iris and the cool window reflection clear of one another.
            float r=length(lens),pixel=fwidth(r);
            float width=clamp(pixel*.57,.032,.119);
            float distant=smoothstep(.104,.302,pixel);
            float glass=clear*step(.236,q.z)*(1.-smoothstep(.53,.65,r));
            float arc=smoothstep(.037,.14,r)*(1.-smoothstep(width,2.2*width,abs(r-(.321-.081*opticFocus))));
            float pool=smoothstep(.036,.426,-lens.y+.61*lens.x*lens.x-.16*lens.x);
            float gleam=1.-smoothstep(.016,.123+width,length(lens-vec2(-.19,.236)));
            float iris=smoothstep(.06,.21,r)*(1.-smoothstep(.34,.53,r));
            arc=mix(arc,iris,distant);
            outgoingLight*=1.-.36*glass*distant;
            outgoingLight+=glass*(vec3(.063,.211,.205)*pool*(1.-.61*distant)+
               vec3(.461,.222,.063)*arc*(.29+.71*opticFocus)+vec3(.64,.8,.81)*gleam*(1.-.48*distant));
         #endif
      }else if(abs(ox.w-4.)<.09){
         #if HUSK == 0
            // Coordinates on the inset chest plaque and the two small
            // pips above the speaker. Preserve the clear lens catches.
            bool chest=q.y>.6;
            float signalY=q.y<.1465?.119:.174;
            vec2 lens=chest?vec2(q.x,dot(q.yz-vec2(.702,.403),vec2(.97633,-.21628)))/.032
                            :vec2(q.x+.021,q.y-signalY)/.01;
            float lip=chest?min(.89-lens.y,.57+.59*lens.y-.81*abs(lens.x)):1.-length(lens);
            float red=smoothstep(.118,.29,diffuseColor.r-diffuseColor.g);
            float shade=(1.-smoothstep(-.057,.281,lip))*red;
            float roll=1.-smoothstep(.039,.161,abs(lip-.158));
            float pane=1.-smoothstep(.02,.179,abs(lens.y-.403+.29*lens.x+.19*lens.x*lens.x));
            outgoingLight*=1.-.51*shade;
            outgoingLight+=red*(vec3(.267,.08,.021)*roll*(.44+.56*max(0.,-lens.y))+
               vec3(.201,.13,.093)*pane*smoothstep(.126,.34,lip)*(.49+.51*vault));
         #endif
      }else if(ox.w>5.9){
         float furrow=smoothstep(.292,.756,.63*wear+.37*grain);
         outgoingLight=mix(outgoingLight,diffuseColor.rgb*.724,.413)*(.763+.424*furrow);
         outgoingLight+=vec3(.054,.071,.024)*rim*(.192+wear);
         // Folded sorrel leaves have a cool underside. Keep the roots
         // in the shade of the cushion, with warmer ochre at the tips.
         float leaf=smoothstep(6.07,6.14,ox.w)*(1.-step(6.4,ox.w));
         float tone=smoothstep(6.14,6.39,ox.w);
         outgoingLight=mix(outgoingLight,outgoingLight*mix(vec3(.59,.86,.93),
            vec3(1.39,1.16,.78),tone),leaf);
         outgoingLight*=1.-.213*step(6.4,ox.w);
         #if HUSK == 0
            // Sky rim on upward leaf tips separates the cushion from
            // the shaded masonry without lifting its dark underside.
            float tips=smoothstep(-.09,.71,inverseTransformDirection(normal,viewMatrix).y);
            outgoingLight+=vec3(.103,.137,.051)*tips*(.36+.64*grain)*(.37+.63*rim);
         #endif
      }else if(ox.w>5.18&&ox.w<5.4){
         float vane=crust(vec2(q.x+q.z*.33,q.y-.327*q.z)*vec2(262.,106.));
         float down=scaleOx(q*vec3(268.,231.,245.));
         float sky=smoothstep(-.55,.27,dot(inverseTransformDirection(normal,viewMatrix),vec3(-.54,.81,.23)));
         vec3 warm=diffuseColor.rgb*mix(vec3(.354,.413,.512),vec3(.916,.907,.88),sky);
         outgoingLight=mix(outgoingLight,warm,.51)*(.823+.108*vane+.12*(down-.5)+.047*vault);
         outgoingLight=outgoingLight*vec3(.799,.872,.881)+vec3(.0,.028,.023)*(1.-sky)*diffuseColor.g;
         // Keep the sunlit cap out of the gold lamp range in moonlight.
         outgoingLight.b=mix(outgoingLight.b,max(outgoingLight.g*.466,outgoingLight.b),plumeNight);
         outgoingLight+=vec3(.062,.048,.019)*rim*sky;
         outgoingLight*=1.-.61*smoothstep(.28,.93,rim);
      }
      #if HUSK == 0
         // Follow both passengers on the deformed surface. The same
         // little occlusion follows the bird to the outstretched hand.
         // Shade the upper cap just underneath the mat of moss.
         // Both caps are authored in the local frame of the trunk.
         if(ox.w<2.9&&q.y>.742){
            vec3 socket=vec3(abs(q.x)-.586,q.y-.747,q.z);
            float crown=1.-smoothstep(.023,.038,dot(socket,socket));
            outgoingLight*=1.-.48*crown*smoothstep(.002,.093,socket.y);
         }
         if(ox.w<5.18||ox.w>5.4){
            vec3 d=(keeperPoint-claws)*vec3(7.7,11.,7.7);
            vec3 e=(keeperPoint-paws)*vec3(5.3,7.8,5.3);
            float contact=max(.57*(1.-smoothstep(.01,1.,dot(d,d))),
                              .6*(1.-smoothstep(.04,1.,dot(e,e))));
            // A tight penumbra under either foot, independent of the soft
            // shadow of the entire bird. It lifts with each turning step.
            if(dot(d,d)<1.){
               vec3 a=(keeperPoint-toes[0])*vec3(26.,43.,26.);
               vec3 b=(keeperPoint-toes[1])*vec3(26.,43.,26.);
               float reach=min(dot(a,a),dot(b,b));
               // Separate the narrow imprint of each foot from the
               // larger body shadow. Let the tufts between them catch
               // diffuse light, including when one foot lifts in a turn.
               float leaf=step(5.9,ox.w);
               float heel=1.-smoothstep(.016,mix(1.,.58,leaf),reach);
               contact+=.331*heel;
               contact*=1.-leaf*.32*(1.-heel)*(1.-smoothstep(.12,.55,dot(d,d)));
            }
            outgoingLight*=1.-vec3(.98,1.,.84)*contact;
         }
      #endif
      #include <opaque_fragment>`)
 }
 const rig=new T.SkinnedMesh(g,mat)
 rig.add(bones.root)
 rig.bind(new T.Skeleton(list,bind),new T.Matrix4())
 rig.frustumCulled=asleep
 rig.castShadow=asleep
 rig.receiveShadow=true
 rig.name=asleep?'树下 · 留守者':'园丁'
 group.add(rig)
 return {rig,bones,joints}
}

function pose(bones,t,yaw,look,tilt,pace,shift,step,hold,drive,load,turn,dt,idle){
 const {trunk,hip,head}=bones
 // The hip carries the planted foot. The chest turns against it, with
 // the head stabilised above the two bearings, even across a heel strike.
 const lift=sin(.742*t)+.24*cos(1.79*t)
 // The ball joint above the waist compresses on impact. Offset some
 // of the pitch at the neck so the lens stays on its target.
 // Yield once the other person answers. Retain the spring state on
 // departure, including an interruption in the middle of the bow.
 const assent=smoothstep(idle,1.68,2.295)*(1.-smoothstep(idle,2.38,3.239))
 const nod=drive[12]=chase(drive[12],assent,8.3,dt)
 const grip=drive[11]=chase(drive[11],hold,5.72,dt)
 // Two independent dampers. The optical head holds the visitor in
 // sight through heel contact. Finger weight settles after the palm.
 const finger=drive[15]=chase(drive[15],grip,5.28,dt)
 const focus=drive[16]=chase(drive[16],look,8.6,dt)
 // The long shell rides the waist bearing. Its weight follows the heel,
 // then rolls over the planted leg while the optical housing stays level.
 const press=drive[13]=chase(drive[13],load,17.85,dt)
 const heave=drive[14]=chase(drive[14],press,12.24,dt)
 const compress=.014*load+.036*press+.213*heave+.05*pace*(1.-2*step*step)+.052*nod
 hip.rotation.set(.008+.024*pace,-.084*shift,-step*.039,'YXZ')
 trunk.rotation.set(.057+lift*.007+tilt*.216+.042*pace+compress,
    .263*look+.224*shift+.081*turn,-step*.054+.012*sin(t*.81)-.031*turn,'YXZ')
 head.rotation.set(.066+tilt*.612+.012*sin(.64*t)-.627*compress+.174*nod,
    .81*look+.24*(look-focus)-.076*shift+.078*turn+.017*sin(.396*t),
    .044*look+.041*step+.019*cos(t*.84)+.037*nod+.046*grip,'YXZ')
 // Damped motion propagates down the seven linked cuffs. Integrating
 // the absolute angles avoids amplifying a small twitch at the shoulder.
 // Integrate the midpoint of the upstream cuff over a frame. This
 // preserves the delay even when rendering at only 30 frames/sec.
 const follow=1-exp(-dt*43)
 let target=shift
 for(let j=0;j<=10;j++){
    const before=drive[j]
    drive[j]+=(j<7?follow:1-exp(-dt*24))*(target-before)
    target=.5*(before+drive[j])
 }
 for(const s of [-1,1]){
    const invite=s===1?hold:0
    let a=0,b=0
    for(let j=0;j<7;j++){
       const balance=sin(.8*t+.4*s-.38*j)
       const k=j/6
       const swing=(.227-.009*s)*s*drive[j]*(1.-.179*k)+.014*balance+.106*(press-heave)*k+.083*load*(k-.57)
       // The shoulder extends first, then the elbow unwinds. Keep
       // the wrist on the guest side of the chest even as it nods.
       const reach=s===1?lerp(invite,grip,k)+.043*nod*sin(PI*k):0
       // The short inner links point down until the three heavier
       // distal plates sweep up under the palm.
       const aim=-.036-.304*k+swing-reach*(.691+1.009*smoothstep(k,.134,.877))
       // Give the fingertips clearance from the advancing boot.
       const away=(.059*pace+.021*Math.abs(drive[4]-drive[10])+.042*hold*(s<0?1:0))*(1.-reach)*(.36+.64*k)
       const lift=.292-.362*k+.039*balance+reach*(.272-.226*k)-.031*step*s+away
       bones['sleeve'+s+'_'+j].rotation.set(aim-a,s*.009,(lift-b)*s,'ZXY')
       // Aim a little farther across the body before the palm opens.
       // The landing point follows the wrist in the bird's local frame.
       if(invite&&j===0)bones.sleeve1_0.rotateOnWorldAxis(vertical,.144*reach)
       a=aim;b=lift
    }
    const drag=drive[8]-drive[4],rest=1.-invite
    const offer=s===1?grip:0,recoil=s===1?nod:0
    // Separate the rotation of the palm from the settling of the
    // fingertips. Grip lags the shoulder, finger lags grip.
    const roll=s===1?.47*(grip-finger):0
    bones['hand'+s].rotation.set(-.141+roll+(s*(.139*drive[8]+.084*drag)+.18*(press-heave))*rest-.346*offer+.141*recoil,
       .22*s-.654*s*offer+.082*drive[7]*rest+.11*recoil+(s===1?.43*(grip-finger):0),
       -.1*s-.135*s*offer+.086*drag*rest+.107*recoil,'ZXY')
    for(let j=0;j<4;j++){
       const flex=.051*drive[7+j]+(.124+.018*j)*(drive[4]-drive[10])
       const curl=-.129-.044*j+rest*(flex*s-.033*load)
       const extension=s===1?lerp(offer,finger,.46+.18*j):0
       const extend=smoothstep(extension,.112+.076*j,.843+.046*j)
       const settle=(.124+.058*j)*recoil
       bones['digit'+s+'_'+j].rotation.set(curl+.49*extend-settle-.68*roll,-.018*s,extend*(j-1.5)*(.115-.052*recoil)*s)
    }
    bones['thumb'+s].rotation.set(-.163-.17*offer+rest*s*.088*drive[10],-s*.29*offer,s*(.024-.246*offer+.075*recoil))
 }
 bones.root.rotation.y=yaw
}

// Both hands keep their seven hinges. The left wrist carries the
// flowers so the right one can still greet an approaching visitor.
function tend(b,task,t){
   const {reach,carry,watch,palm}=task
   if(reach+carry+watch<=0)return
   const {hip,trunk,head}=b
   hip.position.y-=.169*reach
   trunk.rotation.x=lerp(trunk.rotation.x,1.068,reach)+.105*watch
   trunk.rotation.y=lerp(trunk.rotation.y,-.065,reach)
   head.rotation.x=lerp(head.rotation.x,-.114+.047*sin(t*2.08),reach)+.148*watch
   head.rotation.y=lerp(head.rotation.y,-.239,reach)
   const grip=clamp(carry*(1-reach)+palm,0,1)
   for(let j=0;j<7;j++){
      const k=j/6
      const link=b['sleeve-1_'+j].rotation
      const lift=j===0?-.23:-.086*smoothstep(k,.18,.82)
      link.x=lerp(link.x,lift,carry*.881)
      link.x=lerp(link.x,j===0?-1.327:-.018+.026*k,reach)
      link.z=lerp(link.z,j===0?-.092:.004,reach)
      const free=b['sleeve1_'+j].rotation
      free.x=lerp(free.x,j===0?-1.39:-.029,reach)
      free.z+=j===0?.159*reach:0
   }
   b['hand-1'].rotation.x=lerp(b['hand-1'].rotation.x,-.192,reach+carry*.64*(1-reach))
   b['hand-1'].rotation.y+=.384*grip
   b['thumb-1'].rotation.y+=.48*grip
   for(let j=0;j<4;j++)b['digit-1_'+j].rotation.x-=(.213+.072*j)*grip
}

export function gardener(group,nav,packet){
 const duty={focus:0,reach:0,carry:0,watch:0,palm:0,held:false,laid:false,pickedAt:-100,laidAt:-100,night:0,showers:0,age:0,
   claws:v(),paws:v(0,-100,0),toes:[v(),v()]}
 const {bones,rig,joints}=assemble(group,packet,false,duty)
 const {root,hip}=bones
 const ankle=v(),horizontal=v(1,0,0),socket=v(),drive=new Float32Array(17)
 let pause=0,impact=0,settle=1
 const feet=[-1,1].map(side=>({side,p:v(),yaw:0,angle:0}))
 // The active keeper walks in hall metres. Do not reuse the bind-pose
 // sphere of a sleeping copy. Allow the outstretched palm, flying bird
 // and the full bow to move inside the same conservative envelope.
 rig.boundingSphere=new T.Sphere(v(),4.9)
 rig.frustumCulled=true
 const bird=companionBird(bones)
 const api={bones,rig,joints,duty,update,bird,sleep:()=>assemble(group,{rig,joints},true),get speed(){return speed},get station(){return s}}
 let s=4.8,goal=bank,speed=0,yaw=track(s).axis,turn=0,t=0,look=0,tilt=0,idle=0
 let greet=false,waiting=0,shoulder=1,showing=0
 let tending=false,collect=false
 let next=0,swing=null,strength=0,shift=0,lean=0,signal=0
 const atHeight=(x,z)=>{
   const h=nav.probe(x/unitM,z/unitM,groundM/unitM,.046,.1)
   return Number.isFinite(h)?h*unitM-groundM:-.026
 }
 function stepTo(index,s,heading){
   const foot=feet[index],{p}=track(s)
   const point=v(foot.side*.246,0,-foot.side*.019)
   point.applyAxisAngle(vertical,heading).add(p)
   point.y=atHeight(point.x,point.z)
   return point
 }
 function plant(f,at,heading){
   f.p.copy(at)
   f.yaw=heading
   f.angle=0
 }
 function update(w,dt,other,aloft=false){
   t+=dt
   const dx=p=>p.at.x*unitM-root.position.x,dz=p=>p.at.z*unitM-root.position.z
   const range=p=>!p||p.nav&&p.nav.room!=='grove'||abs(p.at.y*unitM-groundM)>4?Infinity:hypot(dx(p),dz(p))
   const visitor=range(other)<range(w)?other:w
   const distance=range(visitor)
   // Finish the current bend over the flower patch before turning.
   // Starting a conversation mid-bend would swing the hand through
   // the children and dislodge the little animal on its shoulder.
   if(distance<4.86&&!tending)greet=true
   if(distance>7.25||tending)greet=false
   const gap=abs(goal-s)
   if(gap<.016&&!greet){
      if(waiting===0&&goal){
         tending=true
         if(goal===bank)collect=duty.night<.52&&duty.showers<.56
      }
      waiting+=dt
      if(waiting>(goal===bank?4.96:goal?8.81:3.6)){
         goal=goal===bank?finish:goal?0:bank
         waiting=0;tending=false
      }
   }
   const picking=goal===bank,laying=goal===finish&&collect
   const beat=waiting-(picking?0:2.367)
   const bow=tending?smoothstep(beat,.631,2.059)*(1-smoothstep(beat,2.711,4.375)):0
   const contact=smoothstep(beat,2.119,2.621)
   if(bow>.01&&beat>=2.392){
      if(picking&&collect&&!duty.held){duty.held=true;duty.pickedAt=t}
      else if(laying&&duty.held){duty.held=false;duty.laid=true;duty.laidAt=t}
   }
   duty.age=t
   duty.reach=bow*(picking||laying?1:.23)
   duty.palm=(picking&&collect?contact:laying?1-contact:0)*duty.reach
   duty.carry=chase(duty.carry,+duty.held,5.69,dt)
   duty.watch=tending&&!picking?smoothstep(waiting,2.2,3.97)*(1-smoothstep(waiting,6.08,8.17))*(1-bow*(laying?1:.3)):0
   const direction=goal?1:-1
   const axis0=track(s).axis+(goal?0:PI)
   const forward=1-smoothstep(abs(wrap(axis0-yaw)),.3,1.04)
   const pace=(1.405+.124*sin(s*.29)+.071*sin(s*.91))*forward*(1-.136*duty.night)
   const desired=greet?0:min(pace,gap*2.45)
   speed=toward(speed,desired,dt*(desired>speed?1.94:3.34))
   // Never pull the stance leg behind a departing body when the last
   // placement came from a pivot, or from standing with a visitor.
   const drag=swing?-(feet[next].local?.z||0):max(0,-(feet[0].local?.z||0),-(feet[1].local?.z||0))
   const stepRate=1.-smoothstep(drag,.533,.628)
   s=toward(s,goal,speed*dt*stepRate)
   const {p,axis}=track(s)
   const straight=axis+(goal?0:PI)
   const a=visitor?atan2(dx(visitor),dz(visitor)):straight
   const end=picking?0:smoothstep(waiting,.56,2.32)
   const target0=straight+end*wrap((goal?memorial.angle-2.6:PI*.48)-straight)
   // A planted foot anchors a turn. Keep the same shoulder leading if
   // a visitor circles behind the keeper during the turn.
   const delta=wrap(a-yaw)
   if(!greet||abs(delta)<2.45)shoulder=delta>0?1:-1
   const gaze=abs(delta)>2.79?shoulder*abs(delta):delta
   const attend=greet?smoothstep(idle,.08,.87):0
   const angle=wrap(target0-yaw)
   const target=lerp(abs(angle)>2.94?direction*abs(angle):angle,gaze*.78,attend)
   turn=chase(turn,clamp(target*2.94,-1.44,1.44),7.41,dt)
   yaw+=turn*dt
   // A pause at the far end of the route does not consume a greeting.
   // Only time spent at rest with a visitor counts towards this beat.
   idle=greet&&speed<.11?idle+dt:0
   look=chase(look,greet?clamp(gaze,-1.16,1.16):.28*sin(.49*t)+turn*.24,3.61,dt)
   duty.focus=chase(duty.focus,greet?.48+.52*attend:0,greet?6.2:3.7,dt)
   const sight=aloft&&visitor?3.09-(visitor.at.y*unitM-groundM)-.94:1.7
   tilt=chase(tilt,greet?clamp(atan2(sight,max(1.2,distance)),-.671,.923):end*.27,2.7,dt)
   // Eye contact starts at once. Wait for enough clearance before
   // offering the perch, even if the visitor first came too close.
   if(!greet||showing<1.56&&(aloft||distance<=2.96||distance>5.2))showing=0
   else if(speed<.11)showing+=dt
   const greeting=attend*smoothstep(showing,.579,1.67)*(1-smoothstep(showing,3.668,5.21))
   // A low pilot should get a dip of the lens without a palm
   // extending into a passing wing.
   // Fold the hand back before a visitor steps underneath it.
   const room=smoothstep(distance,1.72,3.28)
   signal=chase(signal,aloft&&greet?0:room*(.973*greeting+.28*end),room<.63?4.5:3.037,dt)
   // Reserve the wave once the keeper opens its hand. Don't swap
   // speakers halfway through a gesture if the two children trade places.
   if(!greet||aloft||showing===0||showing>5.39)nav.keeperOffer=null
   else if(greeting>.102&&nav.keeperOffer==null){
      // Beside a fallen sentinel the nearer child may have no elbow
      // room. Let the other answer before committing either gesture.
      const second=visitor===w?other:w
      const clear=p=>!nav.contact?.(p.at.x,p.at.y,p.at.z,.061)
      const reply=range(second)<6.2&&!clear(visitor)&&clear(second)?second:visitor
      nav.keeperOffer=!!reply.boy
   }
   strength=chase(strength,clamp(speed*.653,0,1),5.43,dt)
   settle+=dt
   if(!swing&&settle>=pause){
      // Aim for mid-stance, not the current root. The time on both
      // feet and the first half of the next stride consume this lead.
      const f=feet[next]
      const duration=.451+.116*strength-.081*smoothstep(speed,1.08,1.84)
      const expected=speed+.554*min(max(0,desired-speed),1.84*duration)
      const room=max(.19,.983+(feet[1-next].local?.z||0))
      const advance=toward(s,goal,min(room,expected*(duration*1.491+.072)))
      const bearing=yaw+turn*duration*.891+wrap(track(advance).axis-axis)*.59
      const dst=stepTo(next,advance,bearing)
      const reach=dst.distanceTo(f.p)
      if(reach>.084||abs(wrap(bearing-f.yaw))>.24){
         swing={f,from:f.p.clone(),source:f.yaw,dst,direction:bearing,duration,age:0,
            gain:smoothstep(reach,.081,1.173),index:next,advance}
         next=1-next
      }else if(feet[1-next].p.distanceTo(stepTo(1-next,s,yaw))>.134)next=1-next
   }
   let balance=0
   if(swing){
      const {f,from,source,dst,direction,duration,gain}=swing
      if(greet&&!swing.brake&&swing.age<duration*.569){
         // A visitor can interrupt a long stride. Shorten only the
         // airborne landing, with a continuous finish onto the heel.
         const stop=toward(s,swing.advance,.344+speed*speed/6.68)
         swing.brake=stepTo(swing.index,stop,direction)
      }
      if(swing.brake&&swing.age<duration*.802)dst.lerp(swing.brake,1-exp(-dt*21))
      swing.age+=dt
      const u=min(swing.age/duration,1),contact=.846
      const k=smoothstep(u,.116,contact)
      const lift=sin(PI*smoothstep(u,.093,contact))**1.04
      // The toe is the pivot on departure and the heel on arrival.
      // The spring compresses only when the load reaches this foot.
      // The arc and all horizontal travel end at heel contact. Pin
      // that point while the front of the boot rotates to the floor.
      const roll=.324*smoothstep(u,0,.217)*(1.-smoothstep(u,.25,.554))
         -.237*smoothstep(u,.483,.751)*(1.-smoothstep(u,contact,1.))
      f.angle=roll*(.44+.56*gain)
      f.yaw=source+wrap(direction-source)*k
      const pivot=f.angle>0?.347:-.136
      const dz=pivot*(1.-cos(f.angle)),heading=f.yaw+.118*f.side
      f.p.copy(from).lerp(dst,k)
      f.p.y+=lift*(.063+.102*gain)+pivot*sin(f.angle)
      f.p.x+=dz*sin(heading);f.p.z+=dz*cos(heading)
      // Transfer the pelvis before maximum extension, not after
      // the other leg has already reached its mechanical stop.
      balance=-f.side*(.173+.827*sin(PI*min(1,u*1.142))**.74)
      if(u>=1){
         plant(f,dst,direction)
         pause=.078+.031*(1.-gain)
         settle=0;impact=.247+.753*gain
         swing=null
      }
   }
   root.position.copy(p)
   rig.boundingSphere.center.copy(p).y+=1.65
   root.rotation.y=yaw
   for(const f of feet){
      f.local??=v()
      f.local.copy(f.p).sub(p).applyAxisAngle(vertical,-yaw)
   }
   const transfer=(feet[1].local.z-feet[0].local.z+.038)*1.31
   shift=chase(shift,clamp(transfer,-1,1),13.8,dt)
   lean=chase(lean,balance,16.,dt)
   const load=impact*exp(-settle*10.3)*sin(settle*17.43)
   hip.position.set(.122*lean,1.481-.102*strength+.094*min(1,.31+.79*strength)*lean*lean-.089*load+.003*sin(t),.016)
   pose(bones,t,yaw,look,tilt,strength,shift,lean,signal,drive,load,turn,dt,idle)
   tend(bones,duty,t)
   // Limit the pelvis against the *rolled* ankle line before solving IK.
   for(const f of feet){
      const ball=ankle.set(0,.212,0).applyAxisAngle(horizontal,f.angle)
         .applyAxisAngle(vertical,wrap(f.yaw-yaw)+.118*f.side).add(f.local)
      const h=socket.set(.24*f.side,0,0).applyQuaternion(hip.quaternion)
      const l=(ball.x-h.x-hip.position.x)**2+(ball.z-h.z-.016)**2
      hip.position.y=min(hip.position.y,ball.y-h.y+sqrt(max(0,1.319**2-l)))
   }
   for(const f of feet)anchorLeg(bones,f.side,f.local,wrap(f.yaw-yaw),f.angle)
   bird.draw(t,dt,strength,shift,load,look,greet&&!aloft,showing,signal,distance,duty)
   bones.perch.getWorldPosition(duty.claws)
   bones['toes-1'].localToWorld(duty.toes[0].set(0,0,.008))
   bones.toes1.localToWorld(duty.toes[1].set(0,0,.008))
   return api
 }
 root.position.copy(track(s).p)
 nav.keeper=root.position
 for(let i=0;i<2;i++)plant(feet[i],stepTo(i,s,yaw),yaw)
 update(null,0)
 return api
}
