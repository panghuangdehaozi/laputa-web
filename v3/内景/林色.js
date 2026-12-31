import * as T from 'three'
import {panes,leafGaps,facade,flags} from './投光.js'
import {sight} from './野花.js'
import {gate,shrine,memorial,groundM,corridor} from '../中轴.js'

// The same pool of watercolour textures supplies both the gardens above
// the shell and this sheltered clearing. Everything is anchored in metres.
const details=`
 varying vec3 vSite;
 varying vec3 vPlane;
 uniform sampler2D paint,wash;
 uniform float clock,evening;
 vec3 ink(vec2 p){return texture2D(wash,p).rgb;}
 float grain(vec3 rgb){return dot(rgb,vec3(.23,.65,.12));}
 vec3 dappling(vec3 p){
    vec2 uv=p.xz+p.y*vec2(1.04,-.23);
    vec3 sky=ink(uv*.011+vec2(-.17,.26));
    vec3 fine=ink(uv*.059+sky.rr*.033+vec2(sin(clock*.26),cos(clock*.34))*.0021);
    float h=.76*sky.r+.2*sky.g+.32*fine.g+.31*fine.b;
    float sun=smoothstep(.718,.942,h),gold=smoothstep(.96,1.08,h);
    return mix(vec3(.41,.55,.75),vec3(1.26,1.23,1.02),sun)+gold*vec3(.29,.22,.054);
 }
 ${leafGaps}
 vec3 canopy(vec3 p){return leafGap(p,clock,wash);}
`
const grass=`
 varying float vTrail,vRoot;
 void colour(inout vec3 c,vec3 p){
    vec2 s=p.xz;
    vec3 stain=ink(s*.018),wet=ink(s*.067+stain.rr*.145);
    vec2 uv=s+stain.gb*.76;
    vec3 leaf=texture2D(paint,uv*.205).rgb;
    vec3 sprout=texture2D(paint,mat2(.67,.74,-.74,.67)*uv*.057+vec2(.04,.9)).rgb;
    float blade=.71*grain(leaf)+.29*grain(sprout);
    float tufts=smoothstep(.063,.413,blade+.18*stain.g+.06*wet.r-.115);
    float damp=smoothstep(.16,.65,.62*stain.r+.53*wet.g-.08);
    vec3 blue=vec3(.009,.081,.067),fern=vec3(.04,.223,.106);
    vec3 glade=mix(blue,fern,.18+.51*damp+.31*tufts);
    float ring=length(s);
    float wear=1.-smoothstep(.57,2.53,vTrail+stain.g*1.05-wet.b);
    c=mix(glade,vec3(.158,.294,.106)*(.57+.47*blade),wear*(.33+stain.b*.46));
    float lawn=smoothstep(52.,72.,ring+stain.g*1.7);
    c*=mix(vec3(.18,.4,.59),vec3(1.),lawn);
    c*=mix(vec3(1.),vec3(.32,.61,.84),smoothstep(94.,129.,ring));
    float opening=smoothstep(.31,.73,stain.r*.49+wet.r*.49+wet.b*.17);
    vec3 key=mix(vec3(.67,.93,1.04),vec3(1.56,1.34,.82),opening);
    c*=key*mix(.69,1.24,tufts);
    // Small, broken strokes at ankle height. Fade the extra grain in
    // the distance so the green light under the tree still reads as one.
    float foot=distance(cameraPosition.xz,s);
    float nearGrass=1.-smoothstep(3.,19.,foot);
    vec3 moss=texture2D(paint,mat2(1.17,.47,-.47,1.17)*s+.126*wet.gb).rgb;
    float fleck=smoothstep(.06,.45,grain(moss));
    vec3 tip=ink(mat2(.931,-.316,.128,.494)*s+wet.bg*.32);
    float seed=smoothstep(.36,.573,tip.g*.83+.29*tip.r);
    float scatter=seed*(.31+.69*smoothstep(.037,.31,grain(moss)));
    c+=vec3(.048,.057,.009)*scatter*nearGrass*(.57+.35*opening);
    c*=mix(vec3(1.),mix(vec3(.79,.84,.87),vec3(1.36,1.22,1.07),fleck),nearGrass);
    // Stipple the flattened shoots between clumps. The short strokes
    // stay fixed to the earth and vanish before they become subpixel.
    vec2 plot=mat2(3.267,1.581,-1.733,3.853)*s;
    float aa=length(fwidth(plot));
    float visible=1.-smoothstep(.037,.148,aa);
    if(visible>.001){
       vec3 jitter=fract(floor(plot).xyx*vec3(.1147,.1381,.1197));
       jitter+=dot(jitter,jitter.yzx+17.36);
       vec3 h=fract((jitter.xxy+jitter.yzz)*jitter.zyx);
       vec2 q=fract(plot)-.31-.38*h.xy;
       q.x+=q.y*(.36-.68*h.z);
       float tuft=abs(q.x-.016)+abs(.43*q.y)-.073;
       float nick=abs(q.x+.093+.59*q.y)+abs(.34*q.y)-.052;
       float stroke=1.-smoothstep(-.009,.016+aa*.481,min(tuft,nick));
       float dark=smoothstep(.34,.76,h.z+.27*(tip.g-.54));
       vec3 bud=mix(c*vec3(.56,.63,.53),c*1.38+vec3(.041,.057,.013),dark);
       c=mix(c,bud,.83*visible*stroke*smoothstep(.11,.36,h.y));
    }
    float sun=smoothstep(.58,.78,wet.r*.45+stain.g*.21+stain.r*.52+.071*tufts);
    c+=vec3(.078,.092,.022)*sun*lawn*tufts;
    c*=mix(vec3(.39,.66,.86),vec3(1.),smoothstep(.21,.53,wet.g+.14*blade));
    c*=mix(vec3(.49,.99,1.18),vec3(1.04,.82,.94),evening)*canopy(p);
    c+=vec3(.002,.012,.017)*(1.-smoothstep(74.,96.,ring));
    c*=mix(vec3(1.),vec3(.213,.402,.57),smoothstep(.0,1.,vRoot+.19*(wet.b-.5)));
 }
`
const bark=`
 #define UNDERSTORY
 varying vec2 alongStem;
 void sapling(inout vec3 c,vec3 p){
    // Carry the grain round each elbow instead of superimposing
    // two wall projections on the underside of a horizontal bough.
    vec2 axis=p.xy+p.z*vec2(.77,-.43);
    vec3 stain=ink(axis*vec2(.024,.021));
    vec2 slip=vec2(.037*sin(alongStem.y*.74+stain.r*3.1),.0)+.118*stain.gb;
    vec2 sweep=alongStem*vec2(1.63,.057)+slip;
    vec3 ridge=texture2D(paint,sweep).rgb;
    vec3 fleck=ink(axis*vec2(.194,.156)+stain.rr*.21);
    float lip=smoothstep(.029,.18,min(alongStem.x,1.-alongStem.x));
    vec3 flakes=texture2D(paint,sweep*vec2(1.73,2.38)+fleck.gr*.181).rgb;
    float vein=grain(mix(flakes,ridge,.41+.39*lip))+.088*(fleck.g-.5);
    float crevice=smoothstep(.009,.091,vein);
    vec3 dye=mix(vec3(.058,.068,.072),vec3(.54,.407,.273),smoothstep(.016,.33,vein));
    c=mix(c,dye,.67)*(.4+.6*crevice);
    float h=p.y*.035+.28*stain.r+.17*fleck.g;
    float moss=.45*(1.-smoothstep(.22,.77,h))+.43*stain.r+.34*stain.g+.39*fleck.g+.14*fleck.b;
    moss=smoothstep(.86,1.22,moss-.3*max(0.,-vPlane.y)+.34*max(0.,vPlane.y));
    c=mix(c,mix(vec3(.012,.053,.036),vec3(.19,.35,.071),stain.g*.62+fleck.b*.64),.9*moss);
    c*=mix(vec3(.17,.28,.39),vec3(.89,.95,.95),smoothstep(45.,64.,length(p.xz)+3.*crevice+max(0.,p.y)*.41));
    float flute=.89+.14*sin(sweep.x*18.1+stain.r*2.9)+.09*(fleck.b-.5);
    c*=vec3(.76,.89,.95)*flute;
    c*=mix(.26,1.,smoothstep(.0,3.,p.y+fleck.g*.61));
    c*=dappling(p)*vec3(.91,.95,.95);
 }
`
const oldBark=`
 varying float shade,coat;
 varying vec2 alongRoot;
 void colour(inout vec3 c,vec3 p){
   #ifdef UNDERSTORY
    if(p.y<35.){
      sapling(c,p);
      return;
    }
   #endif
   vec3 N=normalize(vPlane);
   vec2 trunk=vec2(p.x+.12*p.z,p.y);
   vec3 stain=ink(vec2(p.x-.71*p.z,p.y)*vec2(.034,.012));
   vec2 slip=vec2(.31*sin(p.y*.49+.64*p.z)+.4*stain.g,.19*stain.r);
   vec2 scale=vec2(.11,.05);
   vec3 a=texture2D(paint,(trunk+slip)*scale).rgb;
   vec3 b=texture2D(paint,(vec2(p.z+.12*p.x,p.y)-slip)*scale).rgb;
   vec3 patchy=ink((trunk+vec2(-p.z,.31*p.z)+slip)*vec2(.164,.049));
   vec2 along=alongRoot*vec2(.85,.061)+vec2(.036*sin(alongRoot.y*.97)+.079*stain.g,.097*patchy.b);
   vec3 grooves=texture2D(paint,along).rgb;
   // A second, shorter grain crosses the long fibres. Near a curling
   // root the sweep can face the camera end-on: cross-fade at the
   // two folds rather than magnifying the last texel into a stripe.
   float turnFibre=smoothstep(.021,.226,min(alongRoot.x,1.-alongRoot.x));
   vec3 nap=ink(vec2(p.x+.36*p.z,p.y-.73*p.z)*.577+.096*patchy.gr);
   vec3 cap=texture2D(paint,p.xz*vec2(.143,.119)+slip*.174).rgb;
   vec3 undercoat=mix(mix(a,b,smoothstep(.25,.91,abs(N.x))),cap,smoothstep(.54,.92,abs(N.y)));
   // Keep the ribs longitudinal, but cross a knot with a much
   // shorter wash in metres. Blending three projections avoids a smear
   // when a broad foot turns horizontal at the edge of the clearing.
   vec3 weights=pow(abs(N),vec3(3.));
   weights/=max(.01,dot(weights,vec3(1.)));
   vec3 offsets=(patchy.yzx-.5)*.246+(nap-.5)*.093;
   vec3 barkP=p*vec3(.47,.293,.417)+offsets;
   vec3 chips=texture2D(paint,barkP.zy).rgb*weights.x
       +texture2D(paint,barkP.xz).rgb*weights.y
       +texture2D(paint,barkP.xy).rgb*weights.z;
   float printed=step(.001,alongRoot.x);
   float grainMix=.123+.32*turnFibre;
   float bright=grain(mix(mix(undercoat,grooves,grainMix*printed),chips,.177+.093*printed))+.08*(patchy.b-.5)+.061*(nap.g-.5);
   float crease=smoothstep(.205,.617,shade+.16*(.5-bright)-.091*stain.r);
   float grainy=smoothstep(.03,.25,bright);
   float cambium=smoothstep(.18,.37,bright+.09*patchy.g);
   // Old wood in cool hollows, sun-bleached ridges and green upper lips.
   vec3 deep=vec3(.009,.017,.026);
   vec3 wood=mix(vec3(.037,.032,.039),vec3(.214,.153,.099),.25+grainy*.53+cambium*.16);
   float speck=.59*stain.r+.39*stain.g+.37*patchy.g+.22*patchy.b-.15;
   float crest=smoothstep(-.24,.45,N.y);
   float base=1.-smoothstep(.32,3.6,p.y+patchy.g-.4);
   float moss=smoothstep(.794,1.034,speck+.22*crest+.14*(1.-smoothstep(.5,8.,p.y))-.13*crease+.48*coat+.17*base);
   vec3 velvet=mix(vec3(.009,.056,.046),vec3(.105,.236,.058),.03+.62*patchy.g+.28*grainy);
   wood=mix(wood,velvet,moss);
   wood*=1.+printed*(.387*grainy-.191+.056*turnFibre*sin(74.*along.x+2.*stain.r));
   float crust=smoothstep(.56,.677,.32*nap.r+.29*nap.g+.39*patchy.b);
   float flakes=smoothstep(.09,.254,grain(chips)+.129*(nap.g-.54));
   float knots=smoothstep(.473,.649,.37*patchy.r+.29*nap.b+.34*stain.g);
   wood*=.953+.32*(nap.b-.47)+.151*crust+.371*(flakes-.46)*knots;
   wood=mix(wood,vec3(.087,.156,.093),.26*crest*crust*flakes);
   wood*=.94+.56*(stain.b-.51)+.29*(patchy.g-.5);
   float lit=dot(N,vec3(-.825,.482,.296));
   float turn=smoothstep(-.65,.24,lit+bright*.17);
   float ridge=smoothstep(.35,.77,lit+.28*(grainy-.6));
   float dawn=smoothstep(.37,.64,stain.r*.39+patchy.r*.25+ink((p.xz+p.y*vec2(1.05,-.32))*.017).r*.46);
   float bough=smoothstep(.31,.75,.45+.31*sin(.24*p.x+.17*p.z+.31*p.y+.85*stain.r)+.29*(stain.g-.5));
   float key=(.12+.88*dawn)*(.49+.63*smoothstep(-.12,.81,sin(.14*p.x-.07*p.y+.26*p.z+stain.g)));
   vec3 dim=mix(deep,wood*vec3(.324,.46,.621),.18+.86*turn);
   vec3 sun=mix(vec3(1.93,1.91,1.22),vec3(2.41,1.15,.4),evening);
   vec3 hue=dim+wood*sun*(.16*turn+ridge*.97)*key*(.29+.77*bough);
   hue+=vec3(.064,.083,.063)*ridge*cambium*key;
   hue=mix(hue,deep*(.38+.24*patchy.g),.91*crease);
   vec2 throat=vec2(dot(p.xz,vec2(.9703,.242)),dot(p.xz,vec2(-.242,.9703)));
   hue+=mix(vec3(.005,.009,.009),vec3(.047,.078,.019),crust)*(.15+.51*moss)*crest;
   hue*=mix(.52,1.,smoothstep(51.,63.,throat.y+abs(throat.x)*.6)+smoothstep(12.,20.,abs(throat.x))*.29);
   hue*=mix(vec3(.21,.35,.41),vec3(1.),smoothstep(.0,1.6,p.y+.11*patchy.g));
   // On projecting toes the tiny pale islands of lichen are a useful
   // scale cue. Each island has a dark dried rim and a broken centre.
   vec2 face=vec2(p.x-.62*p.z,p.y+.44*p.z);
   vec3 specks=ink(face*1.28+(nap.gr-.5)*.142);
   float dry=dot(specks,vec3(.29,.45,.26))+.109*(nap.g-.5);
   float stone=smoothstep(.4,.68,patchy.g+.195*(crest-.52)+.072*stain.b);
   float splash=stone*smoothstep(.51,.65,nap.r+.16*bright);
   float scars=smoothstep(.6,.7,dry)*splash;
   hue*=1.+.29*(specks.r-.5)*stone-.34*scars;
   hue+=mix(vec3(.071,.098,.037),vec3(.149,.173,.106),specks.b)
       *splash*smoothstep(.659,.713,dry)*(.21+.84*turn);
   hue=mix(hue,velvet*vec3(.13,.26,.39),.76*smoothstep(.31,.87,coat+.36*(patchy.g-.45)+.31*(specks.b-.5)));
   float age=smoothstep(-.29,.21,sin(p.x*.15-.09*p.z+.16*p.y)+stain.r*1.86-1.);
   float shadeLine=smoothstep(.36,.82,stain.g*.32+patchy.r*.57+.19*age+.15*stain.b);
   hue=mix(hue*vec3(.21,.32,.53),hue,shadeLine);
   c=hue*mix(vec3(1.),vec3(1.14,.77,.68),evening);
 }
`
const leaf=`
 void colour(inout vec3 c,vec3 p){
    if(c.r>.75){
       c*=mix(.78,2.8,smoothstep(.71,2.9,p.y));
       return;
    }
    vec2 s=(p.xz+vec2(-.36,.89)*p.y)*.06;
    vec3 t=ink(s);
    c*=mix(vec3(1.),vec3(.56,.98,1.38),smoothstep(76.,123.,length(p.xz)));
    float bud=smoothstep(.36,.72,t.r*.67+t.g*.33);
    c*=mix(vec3(.29,.68,.81),vec3(1.24,1.53,.91),bud);
    c*=mix(vec3(.32,.64,.83),vec3(1.),smoothstep(-.02,.88,vPlane.y));
    c*=.74+.62*t.b;
    // Scattered light from the arch catches the turned leaf faces.
    // Mask to the little plants on the paving, leaving the canopy alone.
    if(p.y>0.&&p.y<1.24){
       float leaf=smoothstep(.011,.24,p.y)*(1.-smoothstep(.71,1.24,p.y));
       float fold=smoothstep(-.43,.66,dot(vPlane,vec3(-.72,.48,.42)));
       float face=smoothstep(-.074,.156,p.y);
       c*=mix(vec3(1.),mix(vec3(.43,.589,.61),vec3(1.43,1.314,.893),fold)*(.67+.33*face),leaf);
       c+=vec3(.046,.052,.011)*leaf*fold*smoothstep(.24,.73,t.g);
    }
    float detail=min(smoothstep(.72,1.24,p.y),smoothstep(8.,21.,distance(p,cameraPosition)));
    if(detail<1.){
       vec2 q=p.xz+p.y*vec2(1.04,-.23);
       vec3 m=ink(q*.47+t.br*.03),dotting=ink(q*2.62+m.gr*.113);
       float d=smoothstep(.51,.83,.47*m.r+.36*t.g+.48*m.b);
       vec3 tone=mix(vec3(.39,.64,.91),vec3(1.18,1.14,.86),d);
       tone*=.83+.29*dotting.g+.29*smoothstep(.39,.7,m.r*.46+dotting.r*.54);
       tone*=mix(.54,1.,smoothstep(.0,.31,p.y));
       c*=mix(tone,vec3(1.),detail);
    }
 }
`
const blade=`
 void colour(inout vec3 c,vec3 p){
    float light=smoothstep(50.,71.,length(p.xz));
    vec3 pattern=dappling(p);
    c*=mix(vec3(.31,.53,.61),vec3(.68,1.17,1.54),light)*mix(vec3(.84),pattern,.61);
    c*=mix(vec3(1.),canopy(p),.76);
    c*=mix(.61,1.,smoothstep(.0,.14,p.y));
    c+=vec3(.039,.063,.008)*light*smoothstep(.016,.127,p.y);
 }
`
const stone=`
 uniform vec3 lintel;
 ${panes}
 void colour(inout vec3 c,vec3 p){
    vec2 along=passageAt(p.xz,lintel.xz);
    float slabTint=c.r;
    vec3 n=abs(normalize(vPlane));
    vec2 wall=vec2(along.x*.72-along.y*.87,-p.y);
    // Keep one projection on each face. Blending two sets of distant
    // coordinates with a rounded normal curls the grain around a bevel.
    vec3 faceNormal=cross(dFdx(p),dFdy(p));
    vec2 uv=faceNormal.y*faceNormal.y>.46*dot(faceNormal,faceNormal)?along:wall;
    float cutStone=0.;
    if(p.y>1.16&&abs(along.x)>2.78&&c.r<=3.){
       // The window light has a lateral slant. Use the actual centre
       // of the physical opening, before the light crosses the room.
       vec3 opening=nearestPane(-4.15,-along.y);
       vec2 frame=vec2(-along.y-opening.x,p.y-opening.z);
       vec2 arc=vec2(frame.x,max(0.,frame.y));
       float radius=length(arc);
       if(abs(radius-opening.y)<.34){
          // Unroll both jambs and the arch on a single continuous strip.
          // Include radial depth so both the return and the front have grain.
          float course=opening.y*atan(arc.x,max(.000001,arc.y))-sign(arc.x)*min(0.,frame.y);
          uv=vec2(.93*along.x+.89*radius,opening.x+course);
          // Bound the capital with a narrow lip and the soft shadow
          // that its lower edge throws onto the shaft.
          float waist=frame.y+.18;
          float reveal=1.-smoothstep(.256,.352,abs(radius-opening.y));
          float under=1.-smoothstep(0.,.089,-waist);
          float lip=1.-smoothstep(.005,.029,abs(waist-.018));
          cutStone=reveal;
          c*=1.+reveal*(.195*lip-.314*(1.-under)*(1.-smoothstep(.012,.239,-waist)));
       }
    }
    vec3 paper=ink(uv*.037),speck=ink(uv*.181+paper.bg*.07);
    vec3 block=texture2D(paint,uv*.091+paper.gg*.018).rgb;
    float d=-along.y,u=abs(along.x);
    float face=smoothstep(.35,.79,n.y);
    float outer=smoothstep(36.,61.,d)+1.-smoothstep(1.,8.,d);
    float nearFloor=1.-smoothstep(-.17,.93,p.y);
    float aged=.48*paper.r+.32*paper.g+.39*speck.g+.21*nearFloor;
    float green=smoothstep(.82,1.018,aged+.13*outer)*smoothstep(1.52,4.09,u);
    bool glass=c.r>3.;
    c=mix(c,vec3(.07,.181,.082),.8*green);
    c*=vec3(.47,.69,.91)+vec3(.69,.59,.29)*paper.g;
    // A thin seam in perspective already defines the edges of a flag.
    // Reserve the larger cracked blocks for the high courses.
    block=mix(block,vec3(.257+.16*speck.g),nearFloor*face*.641);
    c*=pow(max(block,vec3(.01)),vec3(.417))*vec3(1.43,1.54,1.83);
    c*=mix(.74,.95,face);
    if(n.y>.57){
       // The diffuse wash runs through the whole hall. Cut the mica
       // and flint on separate beds. Each slab has one baked pigment
       // value across all its vertices, including the tapered courses.
       vec2 mineral=uv;
       if(abs(p.y+.006)<.002){
          float stock=floor(slabTint*431.+.5);
          vec2 cut=fract(stock*vec2(.31791,.75487));
          mineral=mat2(1.,cut.y-.5,.5-cut.y,1.)*uv+cut*7.13;
       }
       vec3 rake=ink(mat2(.831,-.49,.29,.512)*mineral+speck.gr*.38);
       vec3 chips=texture2D(paint,mat2(.296,.176,-.176,.296)*mineral+.113*rake.gb).rgb;
       float vein=grain(chips)+.091*speck.b;
       float grit=1.-smoothstep(2.1,14.,distance(cameraPosition.xz,p.xz));
       float salt=smoothstep(.57,.682,rake.g+.213*rake.r);
       c*=1.+grit*(.49*(vein-.325)+.188*(salt-.43));
       vec3 flint=texture2D(paint,mineral*vec2(.956,1.361)+rake.gr*.074).rgb;
       float pit=grain(flint);
       c*=1.+grit*(.287*(pit-.29)-.27*(1.-smoothstep(.026,.093,pit)));
       c+=grit*salt*vec3(.046,.038,.027);
       if(abs(p.y+.006)<.002&&d>${flags.start.toFixed(4)}&&d<${facade.toFixed(5)}){
          // The paving flares at the two ends. Match the actual course
          // and its five stones so weathered edges never cross the joints.
          float row=(d-${flags.start.toFixed(4)})/${flags.step.toFixed(6)};
          float farEnd=(1.+floor(row))*${flags.step.toFixed(6)}+${flags.start.toFixed(4)};
          float radius=5.38-1.19*smoothstep(7.,21.,farEnd)+2.63*smoothstep(${(corridor-15).toFixed(6)},${corridor.toFixed(6)},farEnd);
          float width=radius*${(2/flags.n).toFixed(3)};
          vec2 tile=fract(vec2(along.x/width+.5,row));
          vec2 edge=min(tile,1.-tile)*vec2(width,${flags.step.toFixed(6)});
          float dist=min(edge.x,edge.y);
          float rim=1.-smoothstep(.0,.037+salt*.036,dist);
          float bevel=1.-smoothstep(.003,.021,abs(dist-.037-.023*salt));
          // A slow, independent colour wash per flag and broken flecks
          // of lichen by the wall. Tie both to the flaring masonry grid.
          vec2 cell=floor(vec2(along.x/width+.5,row));
          // Vary which seams reach the surface independently of the mica.
          vec3 bed=fract(cell.xyx*vec3(.1773,.2931,.3137)+vec3(.29,.43,.17));
          bed+=dot(bed,bed.yzx+9.71);
          bed=fract((bed.xxy+bed.yzz)*bed.zyx);
          float lot=bed.x;
          // Keep the bedding change across a joint quieter than the
          // grain inside each flag. Soft limestone and dense flint now
          // share a common range of light and dark inclusions.
          float tint=.71*(lot-.5)+.31*(mix(rake.g,rake.r,bed.z)-.5);
          vec3 wash=mix(vec3(.84,.958,1.077),vec3(1.141,1.014,.847),clamp(.5+tint,0.,1.));
          c*=mix(vec3(1.),wash,.84*grit)*(1.+.214*tint);
          // Abrasion follows the grain of each flag, with rubbed warm
          // patches on the high points and cool pits along its edges.
          float track=(1.-smoothstep(.78,2.08,u))*grit*(.73+.46*lot);
          float powder=mix(rake.r,rake.b,smoothstep(.21,.79,bed.y));
          float rub=smoothstep(.352,.68,.87*vein+.274*powder+.083*lot);
          vec2 bedding=mix(tile.xy,tile.yx,step(.51,bed.y))-.5;
          float cut=abs(bedding.y+(.91-1.82*bed.z)*bedding.x+.71*(bed.x-.5)+.18*(powder-.5));
          float veinlet=(1.-smoothstep(.009,.066,cut))*smoothstep(.28,.651,flint.g+.35*rake.b)*grit;
          // The chalk on a weathered face varies from dispersed dust
          // to a narrow broken vein. Exclude the joint and its bevel.
          float chalk=smoothstep(.52,.78,.44*powder+.34*flint.r+.29*rake.g+.17*lot);
          float body=grit*smoothstep(.024,.146,dist);
          c*=1.+.151*track*(rub-.39)+body*((.18+.187*bed.z)*(chalk-.26)-.207*veinlet);
          c+=vec3(.027,.019,.009)*track*rub*(.38+.62*salt);
          // The soft seams at the edge of a flag are unevenly
          // bleached. A broken mineral vein follows one of the beds,
          // ending at the cut face. Use the same settled stone samples.
          float seamWear=smoothstep(.31,.69,.63*rake.r+.37*flint.g+.35*(bed.z-.5));
          float seep=(1.-smoothstep(.014,.213+.154*seamWear,dist))*grit;
          float fissure=cut+.081*(rake.g-.5)+.031*(flint.r-.47);
          float split=smoothstep(.44,.72,bed.y)*body*(1.-smoothstep(.0,.016,abs(fissure-.067)));
          vec3 oxide=mix(vec3(.67,.779,.825),vec3(1.31,1.163,1.019),seamWear);
          c*=mix(vec3(1.),oxide,.46*seep)*(1.-.31*split);
          c+=vec3(.088,.066,.035)*chalk*seep*seamWear;
          float wet=smoothstep(.371,.725,.47*paper.g+.36*speck.r+.28*rake.b);
          float edgeFern=smoothstep(1.62,4.36,u)*grit*wet*(.64*rim+.53*(1.-smoothstep(.03,.24,dist)));
          c=mix(c,vec3(.047,.092,.033)+vec3(.099,.121,.033)*salt,.73*edgeFern);
          c*=1.-rim*(.458-.272*seamWear*grit)-.064*(1.-smoothstep(.025,.157,dist));
          c+=vec3(.129,.121,.071)*bevel*(.28+.6*salt)*(1.-.61*seep*seamWear);
       }
    }
    c*=mix(.36,1.,smoothstep(-.1,1.62,p.y+.22*paper.g)+face*.6);
    c*=mix(vec3(.49,.62,.86),vec3(1.42,1.48,1.07),outer);
    if(d>6.&&d<46.&&u<6.){
       float blend=smoothstep(6.,12.,d)*(1.-smoothstep(39.,46.,d))*(1.-smoothstep(5.54,6.,u));
       vec3 base=c;
       vec3 bay=nearestPane(along.x,d);
       float offset=d-bay.x;
       float wash=1.-smoothstep(.0,3.32,abs(offset-.15*(4.15+along.x))*.76+.24*abs(p.y-3.));
       float light=windowLight(vec2(along.x,d),p.y,bay);
       light*=.34+.66*smoothstep(.32,.73,.63*paper.r+.36*speck.g);
       vec3 sun=mix(vec3(1.,.91,.551),vec3(1.27,.58,.19),evening);
       c*=mix(vec3(.68,.85,1.),vec3(1.51,1.66,1.38),wash);
       // At dusk keep the window spill warm and the stone farther
       // from an opening in the cool fill of the vault.
       c*=mix(vec3(1.),mix(vec3(.88,.941,1.076),vec3(1.19,1.011,.786),wash),evening);
       // The paving picks up low, warm light through the last bay.
       // Leave the joints and the unlit side of each reveal cool.
       float bounce=evening*nearFloor*face*smoothstep(23.,35.,d);
       c*=vec3(1.)+vec3(.49,.097,-.139)*bounce*(.57+.43*paper.g);
       c+=sun*(.066+c)*light*3.92;
       c=mix(base,c,blend);
       if(glass){
          // The warm crown keeps the drifting colour of the glass even
          // above the crossbar. Use the existing washes in pane space.
          float cloud=smoothstep(.32,.69,.49*speck.b+.35*paper.g+.16*block.r);
          // The deeper reveal colours the edges but leaves the clear
          // upper pane warm. Reuse the glass wash in room space so it
          // stays fixed to the arch as the keeper walks in front of it.
          float reveal=smoothstep(.17,.97,abs(offset)/max(.29,bay.y));
          vec3 crown=mix(vec3(.47,.81,.91),sun*1.36,.18+.71*cloud);
          float height=smoothstep(1.21,5.57,p.y+1.67*speck.g-1.12*paper.r);
          c=mix(vec3(.22,.69,.58),crown,height);
          c*=mix(vec3(1.),vec3(.65,.807,.864),reveal*(.51+.44*paper.g));
       }
    }
    if(cutStone>0.){
       // Reuse the paper and pigment taps. Keep the reveal in shade
       // and carry the chalk wash onto the small stone capitals.
       float chalk=smoothstep(.31,.69,.61*speck.r+.39*paper.g);
       float pits=1.-smoothstep(.064,.21,grain(block));
       float rake=dot(normalize(vPlane),vec3(-.463,.706,.535));
       float key=.81+.409*smoothstep(-.72,.869,rake);
       vec3 tint=mix(vec3(.76,.854,.921),vec3(1.25,1.171,1.065),chalk);
       c*=mix(vec3(1.),tint*key*(1.-.226*pits),cutStone);
       c+=vec3(.024,.022,.014)*chalk*(1.-pits)*cutStone;
    }
    // Lichen overhangs the two low string courses. Break the glare
    // on their narrow upper faces without darkening the path or sills.
    if(n.y>.57&&u>3.8&&abs(abs(p.y-.597)-.2)<.024){
       float cover=smoothstep(.31,.73,.58*paper.g+.42*speck.r);
       c*=mix(vec3(.65,.718,.6),vec3(.243,.336,.279),cover);
    }
    // Lime blooms and damp seams on the sheltered courses. Reuse
    // the local tile and paper samples so the stains stay registered
    // in every view. Leave glass and horizontal paving alone.
    if(!glass&&n.y<.48&&p.y<3.9&&u>2.9){
       float damp=1.-smoothstep(.08,1.39,p.y+.58*(speck.r-.47)+.41*(paper.g-.55));
       float lime=smoothstep(.17,.47,block.g+.084*speck.b);
       float joints=1.-smoothstep(.062,.189,grain(block));
       float growth=smoothstep(.466,.698,.48*speck.r+.321*speck.g+.28*paper.b+.24*joints);
       float edge=(1.-smoothstep(1.31,3.9,p.y))*(1.-face);
       vec3 patina=mix(vec3(.031,.073,.044),vec3(.169,.231,.076),speck.g);
       c*=1.+edge*(.226*(lime-.45)-.181*joints-.16*damp);
       c=mix(c,patina,edge*growth*(.72*damp+.22*joints));
       c+=vec3(.065,.059,.033)*edge*lime*smoothstep(.48,.76,speck.g)*(1.-damp);
    }
    if(d>39.&&d<76.){
       vec3 exitTint=mix(vec3(.51,.72,.83),dappling(p),smoothstep(46.,57.,d));
       c*=mix(vec3(1.),exitTint,smoothstep(39.,46.,d)*(1.-smoothstep(68.,76.,d)));
    }
 }`
const metal=`
 uniform vec3 rim;
 void colour(inout vec3 c,vec3 p){
    vec3 N=normalize(vPlane);
    vec2 diff=p.xz-rim.xz;
    vec2 uv=vec2(dot(diff,vec2(.9703,.242)),p.y);
    float z=dot(diff,vec2(-.242,.9703));
    vec3 a=ink(uv*vec2(.119,.033)),b=ink(uv*vec2(.29,.103)+a.bg*.023);
    float stain=.39*a.r+.28*a.g+.34*b.g;
    float raised=smoothstep(.035,.114,z);
    float lip=smoothstep(-.08,.8,dot(N,vec3(-.69,.702,.15)));
    float cut=smoothstep(.012,.146,grain(c));
    float edge=1.-smoothstep(1.34,2.46,abs(uv.x)+.44*a.g);
    float sun=smoothstep(.11,.89,.45+.54*cos(uv.x*1.68+p.y*.81+.73*b.g)+.54*(a.g-.5));
    float worn=smoothstep(.45,.76,stain+.16*(1.-edge)+.31*(1.-smoothstep(.2,3.6,p.y)));
    float relief=mix(.29,1.,lip)*raised;
    vec3 block=c*vec3(.53,.83,.91)*(.47+.43*cut);
    vec3 patina=mix(vec3(.018,.064,.067),vec3(.17,.28,.125),smoothstep(.63,.91,stain+.27*b.b));
    block=mix(block,patina*cut,.66*worn);
    block*=.62+.31*a.g+.39*b.b+.16*sin(.3*b.r+p.y*.29);
    block*=.43+.71*edge;
    // A notch between the two roots directs one pool of warm light
    // across the crest. Preserve the darkness of the carved lettering.
    float ray=(1.-smoothstep(.24,2.84,abs(uv.x+.459*(p.y-7.1)-.96*a.r)))*edge;
    ray*=smoothstep(2.,7.3,p.y)*(.45+.55*smoothstep(.19,.736,b.g));
    block+=vec3(.236,.269,.173)*ray*(.338+.672*cut);
    block+=vec3(.069,.11,.098)*edge*cut;
    block*=.67+.47*sun+sun*smoothstep(5.35,11.,p.y)*.33;
    block*=1.-.72*raised;
    block+=vec3(.016,.051,.076)*relief;
    block+=vec3(.151,.218,.207)*smoothstep(.54,.93,lip)*raised*(.31+.53*sun);
    block*=mix(.39,1.,smoothstep(.0,1.98,p.y));
    block*=mix(.39,1.,smoothstep(.0,1.15,11.61-p.y-a.g*.21));
    if(p.y<1.39){
       // The ledge is damp beneath the flowers. Its three receding
       // stone courses catch the light differently from the inscription.
       vec2 q=uv+vec2(.21,1.)*z;
       vec3 pit=ink(q*1.72+.089*b.bg),fleck=ink(q*5.01+pit.gb*.21);
       float ledge=1.-smoothstep(.548,.56,p.y);
       float gleam=1.-smoothstep(.0,.017+.6*fwidth(p.y),abs(p.y-.54-.005*fleck.r));
       float seam=min(abs(p.y-.319),abs(p.y-.426));
       float split=1.-smoothstep(.002,.007+fwidth(p.y),seam);
       float wear=.3*pit.g+.51*b.g+.26*fleck.b;
       float scum=smoothstep(.49,.68,wear+.14*abs(uv.x)-.59*p.y);
       float shadow=exp(-6.7*(uv.x-.283)*(uv.x-.283)-33.*(z-.12)*(z-.12));
       vec3 blue=mix(vec3(.046,.081,.077),vec3(.17,.217,.168),wear);
       vec3 rock=blue*(.35+.57*pit.r+.2*fleck.r+.66*lip);
       rock*=.76+.17*sun-.53*split;
       rock+=vec3(.103,.107,.072)*gleam*(.21+.62*fleck.g);
       rock*=1.-.83*shadow*smoothstep(.429,.554,p.y);
       vec3 peat=mix(vec3(.021,.047,.028),vec3(.153,.26,.084),smoothstep(.28,.82,wear*fleck.g+.27*pit.r));
       block=mix(mix(block,rock,ledge),peat,scum);
       block*=.49+.51*smoothstep(.023,.317,p.y);
    }
    c=block;
 }
`
// The glade is walkable through soft brush. Thin only the foliage which
// sits along the short segment from the eye to the traveller. The stable
// screen-door test keeps depth writes and the shared canopy shadow intact.
function clearSight(s){
 s.fragmentShader='uniform vec4 walker;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(walker.w>.5&&vViewPosition.z<9.){
       vec3 target=walker.xyz*10.+vec3(0.,${(1-groundM).toFixed(3)},0.);
       vec3 focus=-(viewMatrix*vec4(target,1.)).xyz;
       float z=vViewPosition.z;
       float r=length(vViewPosition.xy-focus.xy*(z/max(.1,focus.z)));
       float block=(1.-smoothstep(1.51,2.88,r))*smoothstep(-.65,.23,focus.z-z);
       // Looking into the crown places the walker below the image.
       // Cut a little deeper into the brush next to the camera in that case.
       float up=smoothstep(.4,.87,-viewMatrix[1][2]);
       float fade=max(block,1.-smoothstep(1.56+4.65*up,2.97+5.8*up,z));
       if(fade>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
    }
 `)
}
export function pigments(room,tex,env){
 const runner=room.runner=new T.Vector4(0,-100,0,0)
 const uniforms={clock:env.uTime,evening:env.uHour,wash:{value:tex.field},runner:{value:runner},
   lintel:{value:new T.Vector3(gate.x,0,gate.z)},rim:{value:new T.Vector3(...shrine(0,0,memorial.face))}}
 function layer(mesh,key,slab,detail,flex=''){
    const mat=mesh.material
    const plant=mesh.isInstancedMesh
    const luminous=key==='foliage'?`outgoingLight+=diffuseColor.rgb*(.18+.61*smoothstep(54.,174.,vSite.y));`:key==='bole'?
      'outgoingLight=diffuseColor.rgb*.868+outgoingLight*.116;':key==='wood'?
      'if(vSite.y>35.)outgoingLight=diffuseColor.rgb*.868+outgoingLight*.116;':key==='grass'?'outgoingLight=outgoingLight*.68+diffuseColor.rgb*.18;':plant?'outgoingLight+=diffuseColor.rgb*.41;':key==='memorial'?
      'outgoingLight=outgoingLight*.427+diffuseColor.rgb*(.311+.222*smoothstep(4.3,9.,vSite.y));':
      key==='arch'?'if(vColor.r>3.)outgoingLight=diffuseColor.rgb;':key==='ivy'?'outgoingLight=diffuseColor.rgb*.44+outgoingLight*.79;':''
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,uniforms,{paint:{value:tex[slab]},walker:env.uWalker,walkingWith:env.uCompanion})
      const trail=key==='grass'
      s.vertexShader=`
        uniform float clock;
        ${key==='bole'?'attribute float shelter,lichen;attribute vec2 fibre;varying float shade,coat;varying vec2 alongRoot;':''}
        ${key==='wood'?'attribute vec2 fibre;varying vec2 alongStem,alongRoot;varying float shade,coat;':''}
        uniform vec4 walker,walkingWith,runner;
        ${key==='ivy'?'uniform vec3 rim;':''}
        varying vec3 vSite,vPlane;
        ${trail?'attribute float trail,cover;varying float vTrail,vRoot;':''}
      `+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vPlane=normal;
        ${key==='bole'?'shade=shelter;coat=lichen;alongRoot=fibre/vec2(65535.,32.);':''}
        ${key==='wood'?'alongStem=fibre/vec2(65535.,32.);alongRoot=alongStem;shade=.18;coat=.09;':''}
        vSite=position;
        ${trail?'vTrail=trail;vRoot=cover;':''}
        #ifdef USE_INSTANCING
          vSite=(instanceMatrix*vec4(position,1.)).xyz;
          vPlane=normalize(mat3(instanceMatrix)*normal);
        #endif
        ${flex}
      `)
    s.fragmentShader=details+detail+'\n'+s.fragmentShader.replace('#include <color_fragment>',`
         #include <color_fragment>
         colour(diffuseColor.rgb,vSite);
      `).replace('#include <opaque_fragment>',luminous+'\n#include <opaque_fragment>')
    if(key==='foliage')clearSight(s)
    }
    mat.customProgramCacheKey=()=>'grove-'+key
    mat.needsUpdate=true
 }
 layer(room.grass,'grass','meadow',grass)
 layer(room.stems,'wood','bark',bark+oldBark)
 layer(room.trunk,'bole','bark',oldBark)
 for(const mesh of [room.aperture,room.arch,room.wall])layer(mesh,'arch','tile',stone)
 layer(room.tablet,'memorial','tile',metal)
 layer(room.ivy,'ivy','field',leaf,`
    // Keep the cut flowers still. Only the living stems on either
    // side of the sill follow the draft and the nearest passing boot.
    if(position.y<1.24&&position.y>0.){
       vec2 rel=position.xz-rim.xz;
       float soft=smoothstep(.034,.53,position.y)*(1.-smoothstep(.69,1.24,position.y))
           *smoothstep(.98,1.51,length(rel))*(1.-smoothstep(9.,14.,length(rel)));
       vec3 at=position+vec3(0.,${groundM.toFixed(3)},0.);
       vec3 d=at-walker.xyz*10.;
       if(walker.w<.5)d.y=100.;
       vec3 nearB=at-walkingWith.xyz*10.;
       if(walkingWith.w>.5&&dot(nearB,nearB)<dot(d,d))d=nearB;
       float brush=soft*(1.-smoothstep(.12,.87,length(d)));
       float draft=sin(1.48*clock+dot(rel,vec2(.58,-.47)))+.33*sin(2.73*clock+rel.x*1.25);
       transformed.xz+=soft*vec2(.011,.003)*draft+.024*brush*d.xz/max(.1,length(d.xz));
       transformed.y-=.035*brush;
    }
 `)
 layer(room.leaves.shade,'foliage','field',leaf)
 for(const mesh of [room.flowers,room.tufts,room.ferns]){
   const flowers=mesh===room.flowers
   const end=sight[mesh.name]
   layer(mesh,mesh.name,'field',flowers?blade.replace('float light=', 'if(c.r>.58){c*=.67+.49*canopy(p);return;} float light='):blade,`
      ${flowers?`
        if(position.y>.75){
           float bud=1.-smoothstep(.46,1.07,length(instanceMatrix[0].xyz)/max(.01,length(instanceMatrix[1].xyz)));
           vec2 rim=position.xz-vec2(.127,0.);
           transformed.xz-=rim*bud*.52;
           transformed.y+=bud*(.69*length(rim)-.51*rim.x);
        }
      `:''}
      vec2 u=vSite.xz;
      vec3 at=vSite+vec3(0.,${groundM.toFixed(3)},0.);
      vec3 nearest=walker.xyz*10.;
      if(walkingWith.w>.5&&distance(at,walkingWith.xyz*10.)<distance(at,nearest))nearest=walkingWith.xyz*10.;
      vec2 sep=u-nearest.xz;
      float sweep=sin(dot(u,vec2(.37,-.51))+clock*1.53)+.58*sin(clock*2.7+u.x*1.36);
      float away=(1.-smoothstep(.09,.76,length(sep)))*(1.-smoothstep(.17,.68,abs(at.y-nearest.y)));
      float lift=position.y*position.y;
      vec2 drift=(vec2(1.,.41)*.086*sweep+sep/max(.1,length(sep))*.61*away)*lift;
      vec2 gap=u-runner.xz;
      float brushed=(1.-smoothstep(.037,.342,length(gap)))*(1.-smoothstep(.06,.28,abs(vSite.y-runner.y)))*runner.w;
      drift+=gap/max(.071,length(gap))*.38*brushed*lift;
      transformed.y-=.21*brushed*lift;
      transformed.xz+=transpose(mat2(instanceMatrix[0].xz,instanceMatrix[2].xz))*drift/max(length(instanceMatrix[0].xyz),.01);
      transformed.y-=.44*away*lift;
      transformed*=1.-smoothstep(${end*.7},${end.toFixed(1)},distance(cameraPosition.xz,instanceMatrix[3].xz));
   `)
 }
 for(const m of room.leaves.spray)sprays(m,tex,env)
}
function sprays(m,tex,env){
 const mat=m.material
 m.visible=true
 mat.map=m.name==='groveTips'?tex.sprigs:tex.camphor
 mat.alphaTest=.58
 mat.alphaToCoverage=false
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{clock:env.uTime,walker:env.uWalker})
   clearSight(s)
   s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec2 id=instanceMatrix[3].xz;
      vec2 cell=step(vec2(.5),fract(id*.317));
      vMapUv=(cell+.003+vMapUv*.994)*.5;
   `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float flutter=sin(clock*1.08+id.x*.46+id.y*.21+position.x*3.);
      transformed.x+=flutter*.022*uv.y;
      transformed.y+=.013*flutter*position.x;
   `)
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 falloff=abs(fract(vMapUv*2.)-.5);
      // The texture is an atlas. Keep a ragged edge, never its square.
      // Preserve the fine silhouette after mip filtering above the roof.
      diffuseColor.a=min(1.,diffuseColor.a*(1.+.67*smoothstep(99.,169.,vViewPosition.z)));
      // Thin a fan only when it is seen along its crease. Use the face
      // plane; interpolated vertex normals point across the centre fold.
      vec3 blade=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      float facing=abs(dot(blade,normalize(vViewPosition)));
      float border=max(length(falloff)*.923,max(falloff.x,falloff.y))+.041*sin(dot(vMapUv,vec2(117.,85.)))+.021*sin(dot(vMapUv,vec2(-93.,157.)));
      diffuseColor.a*=(1.-smoothstep(.372,.469,border))*smoothstep(.036,.301,facing);
      diffuseColor.rgb*=vec3(.72,1.31,1.63);
   `).replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*(.184+.442*smoothstep(48.,174.,vViewPosition.z));
      #include <opaque_fragment>`)
 }
 mat.customProgramCacheKey=()=>'groveSprays'
 mat.needsUpdate=true
}
