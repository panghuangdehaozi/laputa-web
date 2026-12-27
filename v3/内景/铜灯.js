import * as T from 'three'
import {strideShade,sillWash} from './着地.js'
import {engine,dock,deck,spiral,descent,nave} from './地脉.js'
import {crystal,groundM} from '../中轴.js'

// Both cameras see the same baked metre space. Stone, gilding and the
// thin pools of lamplight have separate responses to the grazing view.
const vertex=`
 varying vec3 p,n,dye,ray;
 #if MODE == 1
    varying vec3 coin;
 #endif
 uniform float hour,powerUp,awake;
 #if MODE == 5 || MODE == 7
    attribute vec2 fibre;
    varying vec2 letters;
 #endif
 void main(){
    p=position;
    n=normal;
    dye=1.25*color;
    #ifdef USE_INSTANCING
       p=(instanceMatrix*vec4(p,1.)).xyz;
       n=normalize(mat3(instanceMatrix)*n);
       #ifdef USE_INSTANCING_COLOR
          dye*=sqrt(max(instanceColor,vec3(0.)));
       #endif
    #endif
    #if MODE == 1
       coin=vec3(0.);
       #ifdef USE_INSTANCING
          coin=vec3(position.xz,position.y);
       #endif
    #endif
    #if MODE == 1 && defined(USE_INSTANCING)
       // Settle the relief back into the warm underpainting as it recedes.
       p.y-=.107*smoothstep(16.6,22.7,length((modelViewMatrix*vec4(p,1.)).xyz)/length(modelViewMatrix[0].xyz));
    #endif
    #if MODE == 5 || MODE == 7
       letters=fibre/4096.;
    #endif
    #if MODE == 5
       float q=floor(letters.x)*3.32;
       p.y+=.31*sin(hour*.33+q)+(.68+.14*sin(q))*(.36*powerUp+.68*awake);
    #endif
    vec4 view=modelViewMatrix*vec4(p,1.);
    mat3 frame=mat3(modelViewMatrix);
    ray=(-view.xyz*frame)/dot(frame[0],frame[0]);
    gl_Position=projectionMatrix*view;
 }`
const fragment=strideShade+sillWash+`
 varying vec3 p,n,dye,ray;
 #if MODE == 1
    varying vec3 coin;
 #endif
 uniform float hour,powerUp,printed,awake;
 #if MODE == 5 || MODE == 7
    varying vec2 letters;
 #endif
 uniform sampler2D tile;
 uniform vec3 walkerA,walkerB;
 float sq(float x){return x*x;}
 float saturate01(float x){return clamp(x,0.,1.);}
 float hash2(vec2 a){
    vec3 v=fract(a.xyx*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
 }
 float weather(vec2 a){
    vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
    return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),
               mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);
 }
 #if MODE == 7 || MODE == 5
 // Engraved face coordinates travel with the stone. The second cut
 // catches reflected light along just one side of the groove.
 float rule(vec2 p,vec2 a,vec2 b){
    return max(abs(p.x-(b.x+a.x)*.5)-.5*abs(b.x-a.x),abs(p.y-(b.y+a.y)*.5)-.5*abs(b.y-a.y));
 }
 float knot(vec2 uv,float code){
    vec2 q=uv;
    if(mod(code,2.)>.5)q=q.yx;
    // The paired wings, sighting eye, octagonal sun and forked
    // channels recur as families. Preserve broad, uncut stone between.
    vec2 f0=q*2.-1.,f1=abs(f0);
    float outer=max(f1.x,f1.y);
    float frame=min(abs(outer-.919),abs(outer-.863));
    float circle=length(f0);
    if(code==2.||code==6.||code==14.){
       float d=min(frame,min(abs(circle-.183),abs(circle-.113)));
       float b=f0.y-.327*f1.x;
       for(int i=0;i<3;i++){
          float h=float(i)*.122;
          d=min(d,max(abs(b-h+.124),max(.229-f1.x,f1.x-.583-h)));
       }
       d=min(d,rule(f1,vec2(.313,0.),vec2(.313,.563)));
       d=min(d,max(abs(f0.y+.198+1.15*f1.x),f1.x-.32));
       d=min(d,abs(length(vec2(f1.x-.314,f0.y+.617))-.052));
       return d;
    }
    if(code==3.||code==9.){
       vec2 a=vec2(max(f1.x,f1.y),min(f1.x,f1.y));
       float chamfer=max(a.x,(a.x+a.y)*.7071);
       float d=min(frame,min(abs(chamfer-.629),abs(chamfer-.538)));
       d=min(d,min(abs(circle-.217),abs(a.x+a.y-.308)));
       d=min(d,rule(a,vec2(.346,0.),vec2(.882,0.)));
       d=min(d,abs(length(a-vec2(.636))-.073));
       return min(d,max(abs(a.x-a.y),max(.217-a.x,a.x-.412)));
    }
    if(code==11.||code==0.){
       float d=min(frame,abs(max(f1.x,f1.y)-.189));
       for(int i=0;i<3;i++){
          float k=float(i)*.17;
          d=min(d,min(rule(f1,vec2(.282+k,.1),vec2(.282+k,.282+k)),
            rule(f1,vec2(.1,.282+k),vec2(.282+k,.282+k))));
       }
       return min(d,abs(f1.x+f1.y-1.442));
    }
    if(code==5.||code==10.){
       float d=min(frame,abs(f1.y+f1.x*.48-.314));
       d=min(d,abs(circle-.134));
       d=min(d,rule(f1,vec2(.658,0.),vec2(.658,.533)));
       d=min(d,rule(f1,vec2(.658,.533),vec2(.117,.533)));
       d=min(d,rule(f1,vec2(.393,.325),vec2(.393,.746)));
       return min(d,abs(length(f1-vec2(.119,.54))-.075));
    }
    if(code==8.||code==13.){
       float d=min(frame,abs(f1.x+f1.y-.277));
       d=min(d,rule(f1,vec2(.13,.272),vec2(.13,.661)));
       d=min(d,rule(f1,vec2(.13,.537),vec2(.517,.537)));
       d=min(d,rule(f1,vec2(.512,.537),vec2(.512,.191)));
       d=min(d,abs(length(f1-vec2(.512,.143))-.071));
       d=min(d,max(abs(f1.x+f1.y-1.172),.403-min(f1.x,f1.y)));
       return min(d,rule(f1,vec2(.305,.302),vec2(.305,.837)));
    }
    if(code==1.||code==4.||code==7.||code==12.){
       vec2 f=abs(q-.5)*2.;
       float d=max(f.x,f.y);
       float cut=min(abs(d-.91),abs(d-.826));
       if(mod(code,3.)<1.5){
          f=abs(f.yx-.37);
          cut=min(cut,abs(f.x+f.y-.258));
          cut=min(cut,abs(max(f.x,f.y)-.367));
          cut=min(cut,max(abs(f.y-.366),f.x-.41));
       }else{
          cut=min(cut,abs(max(abs(f.x-.368),f.y)-.332));
          cut=min(cut,abs(max(abs(f.x-.37),f.y)-.246));
          cut=min(cut,abs(max(abs(f.x-.362),f.y)-.136));
       }
       return cut;
    }
    if(mod(code,4.)>1.5)q.x=1.-q.x;
    vec2 u=q*2.-1.;
    float border=max(abs(u.x),abs(u.y));
    float cut=min(abs(border-.88),abs(border-.96))*1.2;
    vec2 a=fract(q*2.);
    if(q.x>.5)a.x=1.-a.x;
    if(q.y>.5)a.y=1.-a.y;
    cut=min(cut,rule(a,vec2(.22,.2),vec2(.22,.77)));
    cut=min(cut,rule(a,vec2(.22,.2),vec2(.86,.2)));
    cut=min(cut,rule(a,vec2(.4,.77),vec2(.22,.77)));
    cut=min(cut,rule(a,vec2(.4,.77),vec2(.4,.39)));
    cut=min(cut,rule(a,vec2(.4,.39),vec2(.65,.39)));
    cut=min(cut,rule(a,vec2(.65,.39),vec2(.65,.67)));
    cut=min(cut,rule(a,vec2(.84,.391),vec2(.84,.84)));
    cut=min(cut,rule(a,vec2(.84,.84),vec2(.56,.84)));
    if(mod(code,3.)>.5)cut=min(cut,rule(a,vec2(.56,.84),vec2(.56,1.01)));
    if(mod(code,4.)<.5)cut=min(cut,rule(a,vec2(.86,.2),vec2(1.01,.2)));
    cut=min(cut,abs(abs(u.x)+abs(u.y)-.117));
    return cut;
 }
 #endif
 float seam(float u,float width){
    float line=abs(fract(u+.5)-.5);
    float aa=clamp(fwidth(u),.0004,.23);
    return (1.-smoothstep(width,width+aa,line))*min(1.,width*2./aa);
 }
 #if MODE == 0
 // Patinated stone, with three brass roses set in a wheel of coloured
 // marble. Use the real paving as the receiver, including its fractures,
 // lamp reflections and moving footprints. Fade the filigree at distance.
 float edgeInlay(float d,float w){
    return 1.-smoothstep(-w,w,d);
 }
 vec3 lapidary(vec3 c,float grain,float stone,float age,float sheen){
    vec2 st=vec2(abs(p.x),p.z-(${nave.mouth.toFixed(2)}));
    float w=clamp(fwidth(p.x)*.58+fwidth(p.z)*.29,.009,.19);
    float crisp=1.-smoothstep(.047,.21,w);
    float mottled=clamp(.42*stone+.29*age+.32*grain,.0,1.);
    float corrosion=smoothstep(.31,.79,age+.22*(grain-.41));
    float reflectivity=clamp(.38+.61*mottled+.37*sheen,.29,1.37);
    vec3 enamel=mix(vec3(.037,.104,.129),vec3(.079,.323,.301),mottled);
    vec3 brass=mix(vec3(.479,.232,.087),vec3(.941,.668,.281),corrosion);
    vec3 rim=vec3(.991,.793,.426);
    vec3 night=enamel*.58;
    vec3 onyx=mix(night,enamel,.37+.61*grain);
    float metal=.0,pattern=.0,fleck=.0;
    vec3 paint=enamel;
    // Long blocks of teal enamel. A broken gilt border and paired
    // rhombuses step around the raised studs from the portico.
    float rail=abs(st.x-2.646);
    float joint=abs(mod(p.z+1.,2.)-1.);
    float pin=abs(st.x-2.63)+joint*.49;
    float frame=edgeInlay(rail-.149,w);
    pattern=frame;
    metal=max(edgeInlay(abs(rail-.141)-.021,w),edgeInlay(abs(pin-.111)-.025,w)*crisp);
    paint=mix(onyx,enamel,.6+.4*cos(floor((p.z+1.)*.5)*1.913));
    float bay=clamp(floor(st.y/${nave.pitch.toFixed(1)}+.5),1.,3.);
    float station=st.y-bay*${nave.pitch.toFixed(1)};
    if(abs(station)<3.43&&st.x<2.59){
       float r=length(vec2(st.x,station));
       float a=atan(st.x+.0001,station);
       float glint=.5+.5*cos(a*2.48+bay*.897);
       float fillet=abs(r-1.807);
       float petal=r+.281*cos(8.*a)+.18*cos(4.*a)-1.057;
       if(bay==2.)petal=r+.357*cos(4.*a)+.1*sin(12.*a)-1.089;
       if(bay==3.)petal=r+.236*cos(16.*a)+.09*cos(8.*a)-1.113;
       float sector=mod(a+.392699,.785398)-.392699;
       float spoke=abs(sector)*r;
       float panel=step(.0,cos(a*16.));
       float chip=abs(r-1.796)+spoke*.93;
       float rays=max(abs(r-1.897)-.106,abs(mod(a+.049087,.098174)-.049087)*r-.023);
       // Star, outer rim and both inner bands belong to the slab.
       // The signed distance also shades the chamfer under moving feet.
       float circle=edgeInlay(r-2.221,w);
       float band=min(min(abs(r-1.53),abs(r-2.02)),abs(r-2.18));
       float key=edgeInlay(band-.043,w);
       float point=(r*(cos(sector)+6.79*abs(sin(sector)))-1.44)*.146;
       float star=edgeInlay(point,w);
       float facet=smoothstep(-w,w,r*sector)*.57+.33;
       vec3 gilt=mix(vec3(.481,.199,.032),vec3(.884,.512,.137),facet*(.52+.524*glint));
       float bevel=1.-smoothstep(.002,.048,band);
       brass=mix(brass,gilt*(.356+.592*bevel),key);
       float seam=edgeInlay(abs(petal)-.033,w);
       pattern=max(pattern,circle);
       vec3 stoneTint=bay==1.?vec3(.96,1.,.83):bay==2.?vec3(1.136,.784,.574):vec3(.684,.846,1.214);
       vec3 mosaic=mix(night,enamel*stoneTint*(1.12+.26*panel),edgeInlay(petal,w));
       mosaic=mix(mosaic,enamel*stoneTint*(.74+.397*glint),edgeInlay(fillet-.228,w));
       mosaic=mix(mosaic,vec3(.089,.62,.553),edgeInlay(chip-.106,w));
       mosaic+=vec3(.131,.085,.034)*edgeInlay(rays,w)*crisp;
       paint=mix(paint,mix(mosaic,gilt,star),circle);
       metal=max(metal,max(key,max(.76*seam,edgeInlay(abs(chip-.169)-.031,w)))*crisp);
       float cut=edgeInlay(abs(abs(r-2.304)-.041)-.021,w);
       c=mix(c,c*vec3(.51,.493,.45),cut*crisp);
       fleck=.28*edgeInlay(abs(band-.015)-.011,w)*glint+.16*star*facet;
    }
    // The winged keystone over the entrance reappears in the threshold.
    // Its two feather fans point into the nave. The last sill is blue.
    if(st.y<5.42||st.y>61.7){
       bool exitGate=st.y>61.7;
       vec2 q=vec2(st.x,st.y-(exitGate?66.24:3.14));
       float slope=q.y-.43*q.x+.041*q.x*q.x;
       float y=slope+.06;
       float shell=length(q);
       float tips=2.49-.53*max(0.,-slope);
       float cut=max(q.x-tips,max(slope-.226,-slope-.74));
       float feather=abs(mod(y+.144,.288)-.144);
       float fan=edgeInlay(cut,w);
       float seal=edgeInlay(shell-.688,w);
       float erode=edgeInlay(abs(cut-.083)-.04,w);
       float wedge=edgeInlay(feather-.085,w)*fan;
       float lozenge=q.x+.623*abs(q.y);
       float gem=edgeInlay(lozenge-.317,w);
       float surround=max(edgeInlay(abs(lozenge-.364)-.044,w),edgeInlay(abs(shell-.53)-.034,w));
       pattern=max(pattern,max(erode,max(seal,fan)));
       metal=max(metal,max(surround,wedge*(1.-seal)));
       paint=mix(paint,onyx,max(seal,fan));
       paint=mix(paint,exitGate?vec3(.133,.583,.717):vec3(.157,.543,.387),gem);
       fleck=max(fleck,edgeInlay(abs(slope-.111)-.073,w)*gem);
    }
    vec3 inlay=mix(paint,brass,metal)+rim*fleck*crisp*.48;
    float ground=.76+.179*mottled;
    return mix(c,inlay*reflectivity+.19*c,pattern*ground);
 }
 #endif
 void main(){
    vec3 V=normalize(ray),N=normalize(n);
    if(dot(N,V)<0.)N=-N;
    float dist=length(ray);
    float rim=pow(1.-saturate01(dot(N,V)),2.);
    float vault=1.-smoothstep(-208.,-169.,p.z);
    float well=smoothstep(88.,109.,p.z);
    float stair=smoothstep(-207.,-190.,p.z)*(1.-smoothstep(-68.,-47.,p.z));
    float r=length(p.xz);
    #if MODE == 0
       float sillPixel=fwidth(r);
    #endif
    float sun=exp(-.00031*sq(r-293.))*(.57+.29*sin(p.x*.93+.18*p.y)+.14*cos(p.z*.51));
    float amber=exp(-.025*sq(abs(p.x)-8.9)-.047*sq(mod(p.z+5.,18.)-9.)-.027*sq(p.y-115.));
    float hole=exp(-.008*sq(p.x-.24*(p.y-112.)+.082*(p.z+239.))-.0015*sq(p.z+239.));
    float radial=length(p.xz-vec2(0.,151.));
    float engineGlow=1.-smoothstep(15.,63.,r);
    vec3 abyss=vec3(.035,.089,.137);
    vec3 ambient=mix(abyss,vec3(.079,.105,.122),vault);
    float beam=exp(-.0009*sq(p.x)-.00024*sq(p.z+251.));
    float tide=.47+.28*powerUp+.26*awake;
    float hollow=exp(-.0016*sq(radial));
    vec3 haze=ambient+vault*(vec3(.142,.139,.092)*beam+vec3(.14,.199,.189)*sun);
    haze+=vec3(.02,.153,.204)*tide*(engineGlow+.67*hollow);
    #if MODE == 3
       float soft=smoothstep(.65,6.4,dist)*(1.-smoothstep(58.,156.,dist));
       // Opposing shafts cross above the centre of the long climb.
       // Across several bays they otherwise add to a single blue disc.
       float path=1.-smoothstep(.42,4.73,abs(p.x));
       float depth=smoothstep(5.,43.,dist);
       soft*=1.-stair*mix(.34+.296*depth,.629+.287*depth,path);
       gl_FragColor=vec4(dye*soft*(1.-.352*vault),1.);
       return;
    #endif
    #if MODE == 8
       gl_FragColor=vec4(.079,.054,.047,dye.r*.87);
       return;
    #endif
    #if MODE == 2
       float warm=step(dye.b,dye.r);
       float signal=mix(.63+.272*powerUp+.21*awake+.08*sin(p.y*.29+hour*.84),1.03+.047*cos(hour*3.9+p.x),warm);
       gl_FragColor=vec4(mix(dye*signal,haze,.53*smoothstep(18.,110.,dist)),1.);
       return;
    #endif
    vec3 L=normalize(mix(
       mix(vec3(-.49,.66,-.54),vec3(-p.x,16.,151.-p.z),well),
       vec3(-.4,.83,-.27),vault));
    float nd=dot(N,L),side=max(dot(N,vec3(.51,.18,.67)),0.);
    float diffuse=.21+.19*max(0.,nd)+.27*smoothstep(.1,.19,nd)+.16*smoothstep(.51,.72,nd);
    vec2 st=abs(N.y)>.71?p.xz:vec2(p.x*.79+p.z*.7,-p.y);
    float clouds=weather(mat2(.349,.216,-.216,.349)*st);
    vec2 saw=mat2(.972,-.235,.235,.972)*st;
    float grain=weather(saw*vec2(3.4,.76)+clouds*.486);
    float patina=clouds*.41+grain*.37+.22*weather(st*29.);
    float water=.5+.5*sin(p.x*.53+p.z*.26+sin(p.z*.971)*.17+hour*.15);
    float hot=exp(-.057*sq(abs(p.x)-5.7)-.069*sq(mod(p.z+2.,13.8)-6.9));
    vec3 gold=vec3(1.,.68,.29);
    vec3 ice=vec3(.076,.48,.66)*tide;
    vec3 glow=gold*vault*(.49*amber+.405*hole)+ice*((.61+.17*water)*engineGlow+.24*hollow+.49*hot*stair);
    float spot=exp(-.00185*sq(p.z+231.)-.0045*sq(abs(p.x)-17.));
    float tileGold=exp(-.017*sq(abs(p.x)-9.4)-.0026*sq(p.z+235.));
    vec3 c;
    #if MODE == 6
       // Neighbouring coins overlap. Shade the closest embossed face,
       // then merge the fine glints into washes of gold with distance.
       vec2 xz=p.xz+vec2(.026,.065)*p.y;
       float pressed=weather(p.xz*.93+1.417);
       float fleck=weather(p.xz*11.69);
       vec2 uv=mat2(.953,.303,-.303,.953)*(xz*vec2(6.39,6.86));
       uv+=.387*vec2(pressed,weather(xz*1.36))+.093*sin(xz.yx*3.71);
       vec2 cell=floor(uv),q=vec2(0.);
       float d=4.,rnd=0.,j=0.;
       for(int i=0;i<4;i++){
          vec2 ij=cell+vec2(float(i%2),float(i/2));
          vec2 v=vec2(hash2(ij),hash2(ij+19.));
          vec2 k=uv-ij-(v-.5)*.733;
          k.y+=.45*k.x*(v.x-.5);
          k*=vec2(.81+.27*v.x,1.11+.31*v.y);
          float z=dot(k,k);
          if(z<d){q=k;d=z;rnd=v.x;j=v.y;}
       }
       d=sqrt(d);
       float aa=.018+.44*max(fwidth(uv.x),fwidth(uv.y));
       float edge=1.-smoothstep(.42-aa,.51+aa,d);
       float mint=1.-smoothstep(.022,.042+aa,abs(d-.364));
       float stamp=1.-smoothstep(.031,.07+aa,abs(abs(q.x)+abs(q.y)-.163));
       float fine=(1.-smoothstep(.21,.771,aa))*(.82+.18*smoothstep(.31,.86,N.y));
       float lights=.187+.68*diffuse+.073*side+.149*amber+.107*hole;
       float spec=pow(max(0.,dot(normalize(L+V),N)),19.);
       float flake=pow(max(.0,dot(normalize(L+V),normalize(N+vec3(rnd-.51,.07,j-.5)))),31.);
       vec3 flood=vec3(.662,.374,.083)*lights+dye*.081;
       vec3 item=mix(vec3(.403,.206,.075),vec3(.922,.633,.192),rnd);
       if(j<.132)item=vec3(.626,.296,.155);
       if(j>.957)item=vec3(.86,.741,.487);
       // Reading the low layer from a grazing angle still reveals
       // overlapping dark rims, side glints and a punched central boss.
       float border=1.-smoothstep(aa,.072+aa,abs(d-.458));
       item*=lights*(.346+.528*edge)+.287*q.y+.208*mint+.136*stamp;
       item+=vec3(.42,.27,.125)*border*smoothstep(-.232,.187,q.y+q.x*.382);
       item*=1.-.557*smoothstep(.422-aa,.538+aa,d);
       float vein=smoothstep(.61,.793,.434*fleck+.326*pressed+.24*grain);
       item=mix(item,item.bgr*vec3(1.063,1.,.71),.294*vein);
       item+=vec3(1.,.899,.633)*flake*.834;
       c=mix(flood,item,fine*.723);
       c+=vec3(.239,.152,.057)*spec+rim*vec3(.171,.117,.058);
       c*=.31+.48*patina+.61*pressed;
       c*=.167+1.045*dye.r;
       c+=vec3(.092,.056,.009)*smoothstep(.47,.65,grain);
       c*=grounded(p,N)*(.78+.22*smoothstep(112.502,112.664,p.y));
    #elif MODE == 1
       vec3 reflection=reflect(-V,N);
       float k=reflection.y+.091*(patina-.5);
       float glint=pow(saturate01(dot(N,normalize(V+L))),38.);
       float ribbon=smoothstep(.37,.48,k)*(1.-smoothstep(.64,.71,k));
       float band=smoothstep(.73,.77,.94*abs(reflection.x)+.23*reflection.z);
       float tarnish=smoothstep(.62,.87,patina);
       c=dye*(vec3(.34,.24,.21)+vec3(.92,.8,.61)*diffuse+.17*side);
       c*=.5+.383*patina+.117*spot;
       c*=.86+.24*max(.0,k)+.25*smoothstep(.29,.36,k);
       c+=dye*(.24*band+.47*ribbon)*(.69+diffuse*.34);
       c+=vec3(1.,.95,.7)*glint*.67+rim*(vec3(.1,.104,.072)+.19*dye);
       c=mix(c,vec3(.091,.238,.188),tarnish*.69);
       c*=mix(vec3(.49,.74,.83),vec3(1.),vault);
       c+=dye*glow*.47;
       // A struck border and raised four-point seal, cut in the die's own
       // space. Keep the bevel darker than a face facing the lamp.
       if(coin.z>.0001){
          float r=length(coin.xy);
          float aa=clamp(fwidth(r),.022,.32);
          vec2 cut=abs(coin.xy);
          float star=.364-max(cut.x+1.51*cut.y*cut.y,cut.y+1.51*cut.x*cut.x);
          if(dye.g<dye.r*.644)star=.26-max(cut.x,cut.y);
          float relief=min(abs(r-.635)-.026,abs(star)-.041);
          float detail=(1.-smoothstep(-aa,aa,relief))*(.76+.14*patina)*(1.-smoothstep(.07,.27,aa));
          float worn=smoothstep(.121,.206,coin.z);
          float rolled=.638+.096*coin.x+.126*coin.y+.128*smoothstep(.751,.878,r);
          vec3 alloy=mix(vec3(.961,.844,.663),vec3(.92,1.14,1.17),worn);
          c=c*alloy*mix(.327,rolled,worn);
          float silvered=smoothstep(.61,.81,clouds*.73+grain*.27);
          c=mix(c,vec3(.86,.946,.992)*dot(c,vec3(.41,.54,.24)),.71*silvered);
          c=mix(c,c*.26+vec3(.087,.048,.017),detail);
          c+=vec3(.138,.087,.063)*detail*step(0.,coin.x-coin.y);
          c+=vec3(.271,.179,.079)*smoothstep(.79,.908,r)*worn*smoothstep(-.27,.764,coin.y+.38*coin.x);
          c*=.66+.391*smoothstep(.28,.792,patina+.107*coin.x);
          c*=1.-.266*smoothstep(6.,14.,dist);
          // Let contact darken the specular edge as well as its base.
          c*=.488+.512*smoothstep(.182,.465,dye.r);
       }else if(vault>.7){
          float gem=smoothstep(.237,.61,max(dye.b-dye.r,dye.r-dye.g-.21));
          c+=gem*dye*(.136+rim*.481+.189*band);
          c+=gem*glint*vec3(.67,.77,.69);
          c*=.79+.21*smoothstep(112.489,112.681,p.y);
       }
    #else
       float tint=dot(texture2D(tile,st*.071+patina*.008).rgb,vec3(.34,.5,.16));
       float stone=mix(.51,smoothstep(.044,.46,tint),printed);
       float up=smoothstep(.49,.72,N.y);
       float stripe=exp(-.17*sq(mod(p.x+p.z*.21,9.)-4.5));
       float edge=smoothstep(.446,.62,grain-.12*clouds);
       vec3 base=mix(vec3(.234,.417,.53),vec3(.384,.447,.469),vault);
       vec3 source=mix(vec3(.48,.74,.87),vec3(1.,.84,.56),vault);
       float skylight=(.18+.89*sun+.17*spot+.082*stripe)*vault;
       float reflected=.31*side+.127*rim;
       c=dye*(base*(.41+reflected+diffuse*.68)+source*(diffuse*skylight+.17*side)+glow*(.47+diffuse*.83));
       c*=.54+.478*patina+.27*stone+.055*edge;
       #if MODE == 0
          // The long stair and helix have their own masonry courses.
          // A dark joint never continues across several riser fronts.
          bool turn=abs(radial-${spiral.r}.)<${spiral.half-.712}&&p.y<=${engine+.004}&&p.y>=${deck-.002};
          bool flight=p.z<${descent.end}.&&p.z>${descent.z}.&&abs(p.x)<${descent.half}&&p.y<${dock+.02};
          float tread=turn?(${engine.toFixed(3)}-p.y)*${spiral.n/(engine-deck)}:(${dock}-p.y)*${descent.n/(dock-engine)};
          float aa=min(.34,fwidth(tread));
          if(turn||flight){
             float course=floor(tread+.004),f=fract(tread+.004);
             float stoneID=hash2(vec2(course,.742));
             float lane=turn?radial-40.:p.x;
             float corner=abs(lane);
             float distanceFade=smoothstep(7.,43.,dist);
             float softness=(1.-smoothstep(.121,.355,aa))*(1.-.64*distanceFade);
             float nose=(1.-smoothstep(.02,.143+aa*.45,f))*(1.-up)*softness;
             float crease=smoothstep(.714,.991,f)*(1.-up)*softness;
             float crack=seam(lane*.327+stoneID*2.,.0022);
             float shine=clamp(.51+.4*cos(lane*.777+course*.26)+.16*grain,0.,1.);
             c*=1.-.19*crease-.147*crack+.119*(stoneID-.42);
             c=mix(c,vec3(.155,.255,.304)*(.83+.21*patina),distanceFade*.493);
             c+=mix(vec3(.049,.119,.148),vec3(.218,.178,.119),shine)*nose*(.64+.52*patina);
             c+=vec3(.025,.052,.061)*up*(.59+.57*shine)*(1.-.68*distanceFade);
             c+=vec3(.023,.036,.041)*(1.-up)*(.673+.327*shine);
             // The sidelamps change colour down the flight. Their wash
             // crosses the treads in world space, even with the camera still.
             float section=turn?(tread-162.)/90.:(tread-195.)/117.;
             float delta=section-clamp(floor(section+.5),-1.,1.);
             float edgeD=turn?(lane-4.1):(corner-5.4);
             float lightPool=exp(-.161*edgeD*edgeD-33.*delta*delta);
             vec3 marker=mix(vec3(.029,.09,.128),vec3(.076,.129,.111),1.-smoothstep(-.42,.59,section));
             marker=mix(marker,vec3(.163,.101,.041),1.-smoothstep(-.72,-.43,section));
             c+=lightPool*marker*(.229+.948*up+.326*patina);
             // Worn brass paths run from the bearings across the
             // steps. Their symmetry survives the flight's bend and
             // their vertical edges line up with the stone risers.
             float offset=delta*(turn?90.:117.);
             float height=abs(offset);
             float w=max(.063,min(.39,aa*.4+.051*distanceFade+.057));
             float flank=corner-(turn?2.291:2.935);
             float halo=exp(-.0034*offset*offset);
             float signet=.432*height+abs(flank);
             float panel=1.-smoothstep(.73,.82,signet*.369);
             float lining=min(abs(signet-1.7),abs(signet-.62));
             float thread=abs(abs(flank)-.26);
             float leaf=abs(mod(height,5.)-2.);
             float marquetry=mix(thread+.052*leaf,lining,panel);
             float trailing=smoothstep(.11,1.,1.-distanceFade);
             float brass=(1.-smoothstep(.057,.057+w,marquetry))*trailing;
             float edgeBand=1.-smoothstep(.22,.43,abs(height-6.68));
             vec3 glaze=mix(vec3(.581,.351,.103),vec3(.175,.479,.452),smoothstep(-.71,-.29,section));
             glaze=mix(glaze,vec3(.12,.361,.582),smoothstep(.27,.59,section));
             c+=marker*halo*(.47+.47*shine)+vec3(.098,.069,.021)*edgeBand;
             c=mix(c,c*.46+glaze*(.37+.72*patina),(.34*edgeBand+.604*brass+panel*.153)*(.41+.44*up)*(.095+.905*halo));
             c*=1.-.13*panel;
             float haunch=abs(flank-.196);
             float fillet=min(1.,smoothstep(.04,.29,haunch))*(1.-smoothstep(.28,.46,haunch));
             c+=glaze*fillet*(.053+.112*halo)*trailing*(.32+.64*patina+.286*shine);
             c+=marker*(.14+.863*halo)*exp(-.13*sq(corner-2.71))*(.26+.71*up);
             float trim=1.-smoothstep(.041,.073,abs(corner-(turn?3.238:6.311)));
             c=mix(c,c+vec3(.329,.22,.094),trim*(.21+.52*up));
             // Brass feather vanes in the edges of the stairs. Continue
             // the design across each nosing, with the long point always
             // towards the crystal. One, two and three lit studs match
             // the notches on the lamps rather than the camera heading.
             float run=turn?(atan(abs(p.x),151.-p.z)-${spiral.a})*${spiral.n/(Math.PI-2*spiral.a)}
                           :(p.z-(${descent.z}.))*${descent.n/(descent.end-descent.z)};
             // Distance unfolds over both surfaces of a step. One along-axis
             // unit includes the rise AND the run, without resetting at the lip.
             float face=mix(tread,run,up);
             run=mix(run,tread,turn?.36:.333);
             float along=mod(run-(turn?0.:6.)+9.,18.)-9.;
             float width=clamp(fwidth(lane)+.026*fwidth(run),.012,.19);
             float keep=(1.-smoothstep(.08,.18,width))*(1.-smoothstep(20.,44.,dist));
             float rail=corner-(turn?1.97:2.38);
             float brassLine=abs(abs(rail)-.188);
             float tooth=abs(rail)+.077*abs(along+1.21);
             float quill=abs(rail)-.108*max(0.,3.39-along);
             float prong=max(abs(quill),max(along-3.28,-along-1.34)*.13);
             vec3 metal=mix(vec3(.31,.172,.069),vec3(.91,.676,.286),.17+.69*patina+.104*shine);
             float groove=min(brassLine,min(prong,abs(tooth-.356)));
             float skin=1.-smoothstep(.026,.026+width,groove);
             float banding=1.-smoothstep(.044,.115+width,groove);
             float inlay=max(banding,1.-smoothstep(.18,.219+width,abs(rail)));
             vec3 enamel=c*vec3(.248,.368,.363)+vec3(.009,.036,.037);
             float escutcheon=1.-smoothstep(.39,.447+width,tooth);
             c=mix(c,enamel,max(escutcheon,inlay)*keep*.92);
             float oxidized=smoothstep(.52,.74,patina+.154*(grain-.43));
             metal=mix(metal,vec3(.109,.304,.251),oxidized*.836);
             c=mix(c,metal,skin*keep*(.33+.328*up)*(.72+.38*grain));
             float number=floor(clamp(section+1.5,0.,2.));
             // Each setting fits wholly inside a riser, with a smaller
             // inset pin on the tread for a traveller looking down.
             float peg=mod(floor(face)-(turn?0.:6.)+10.,18.)-9.;
             float row=step(-2.*number,peg)*step(peg,.0)*step(mod(peg,2.),.5);
             float stud=abs(fract(face)-.5);
             float cut=abs(rail)+mix(.215,.423,up)*stud;
             float cabochon=1.-smoothstep(.054,.064+min(.026,width),cut);
             vec3 glass=mix(vec3(1.19,.58,.137),vec3(.198,.962,.67),smoothstep(-.82,-.28,section));
             glass=mix(glass,vec3(.119,.772,1.03),smoothstep(.21,.83,section));
             float wave=.83+.13*cos(run*.138-hour*1.43)+.15*powerUp;
             c+=glass*keep*row*wave*mix(1.,.47,up)*(.83*cabochon+.149*exp(-33.*rail*rail-17.*stud*stud));
             // Broad reflected colour separates bays at walking height.
             c+=glass*(.058+.152*halo)*(.12+.88*up)*exp(-.49*rail*rail)*(.56+.39*grain);
          }else{
             float t=st.y*.39,offset=.49*hash2(vec2(floor(t),38.));
             float mortar=max(seam(t,.0029),seam(st.x*.26+offset,.0027));
             c*=1.-.37*mortar-.13*seam(t-.006,.002);
             c+=vec3(.048,.063,.058)*seam(t+.007,.0027);
          }
          float silt=smoothstep(.58,.73,.67*patina+.33*weather(st*.2-3.));
          c=mix(c,vec3(.095,.192,.119)*(.54+diffuse+.22*stone),silt*.52*vault);
          float polish=smoothstep(.15,.64,stone+.25*grain)*up;
          c+=polish*(vec3(.085,.294,.34)*water*(engineGlow*.75+.43*hollow)+
             vec3(.12,.078,.028)*tileGold+.137*glow+.039*rim);
          if(abs(p.y-${dock.toFixed(3)})<.006&&up>.76&&abs(p.x)<2.881&&p.z> -269.3&&p.z< -197.5)
             c=lapidary(c,grain,stone,patina,polish);
          // The lower escapement is cut into the slab itself, so the
          // shoes, contact shadows and sight line agree at glancing angles.
          // Its four moving needles share the phase of the central press.
          if(abs(p.y-${engine.toFixed(2)})<.006&&r<9.09&&up>.6){
             float a=atan(p.x,p.z+.00006)-.21;
             float aa=clamp(fwidth(r),.006,.12);
             float band=abs(r-5.22);
             float tick=max(0.,cos(a*48.));
             float key=cos(8.*a);
             float longKey=pow(max(0.,key),8.);
             float glint=pow(max(0.,cos(a*2.-.83)),3.);
             vec3 bronze=mix(vec3(.169,.069,.023),vec3(.857,.487,.174),
                              clamp(.14+.65*patina+.29*glint,0.,1.));
             vec3 plate=mix(vec3(.012,.035,.051),vec3(.049,.139,.151),.17+.63*grain);
             float enamel=1.-smoothstep(5.74-aa,5.83+aa,r);
             float blurred=1.-smoothstep(.037,.105,aa);
             float flank=abs(mod(a+.392699,.785398)-.392699);
             float taper=clamp((4.67-r)*.22,0.,.66);
             float spine=r*flank;
             float point=max(spine-taper,1.28-r);
             float pin=1.-smoothstep(-aa,aa,point);
             float incise=abs(point+.099);
             float seam=abs(abs(r-2.937)-1.82);
             float ring=min(min(abs(band-.381),abs(r-5.681)),min(seam,abs(r-.769)));
             float rim=1.-smoothstep(.031,.051+aa,ring);
             float teeth=(1.-smoothstep(.126+.213*longKey,.181+.225*longKey,band))*smoothstep(.6,.81,tick);
             vec3 paint=plate*(.53+.401*water+.37*patina);
             paint=mix(paint,bronze*(.321+.55*step(0.,sin(8.*a))),pin);
             paint*=1.-.55*(1.-smoothstep(.023,.046+aa,incise))*pin*blurred;
             paint=mix(paint,bronze,(rim+.78*teeth*blurred)*(1.-.27*grain));
             float time=hour*.276;
             float pointer=cos(4.*a-time);
             float spoke=1.-smoothstep(.066,.087+aa,r*sqrt(max(0.,1.-pointer))*.35);
             float hand=spoke*smoothstep(.841,1.53,r)*(1.-smoothstep(3.63,4.64,r));
             float cut=abs(r-5.22)+.201*(1.-key);
             float socket=1.-smoothstep(.193,.253+aa,cut);
             float gem=max(.62*socket,1.-smoothstep(.52,.609+aa,r));
             float spark=1.-smoothstep(.034,.042+aa,abs(r-.884));
             float light=.72+.22*powerUp+.13*awake+.086*sin(hour*.72);
             paint*=.72+.39*patina+.069*stone;
             paint+=vec3(.113,.623,.736)*(gem*(.77+.21*pointer)+.65*spark+.241*exp(-r*r*.66))*light;
             paint+=vec3(.891,.627,.253)*hand*(.45+.28*light);
             float orbit=abs(r-7.36);
             float arc=(1.-smoothstep(.037,.057+aa,abs(orbit-.201)))*smoothstep(-.86,-.36,key);
             c=mix(c,c*.51+bronze*.63,arc*blurred);
             c=mix(c,paint,enamel);
             c+=vec3(.026,.112,.126)*exp(-.51*sq(r-5.28))*light;
          }
          if(p.z< -200.&&r>275.&&abs(p.y-${dock.toFixed(3)})<.055&&N.y>.88){
             c=returnedLight(c,p.xz,r,sillPixel);
             // Concentric strips in the same stone as the seven entrances.
             // Symmetric about the axis, even at the centre of the main bay.
             float joint=abs(abs(r-280.885)-1.885);
             float span=clamp(sillPixel*.64,.004,.17);
             if(joint<.49){
                float w=abs(fract(atan(p.x,-p.z)*38.197186+.5)-.5)*7.36;
                float diamond=joint+.72*w;
                float line=min(joint,diamond-.115);
                float pat=.69+.49*patina+.18*grain;
                vec3 cut=vec3(.113,.087,.065)*pat;
                vec3 brass=vec3(.793,.495,.149)*pat;
                vec3 band=mix(cut,brass,edgeInlay(abs(line-.056)-.027,span));
                band+=vec3(.29,.22,.11)*edgeInlay(abs(line-.072)-.008,span);
                band=mix(band,vec3(.027,.262,.239)*pat,edgeInlay(line-.027,span));
                band+=vec3(.16,.61,.483)*edgeInlay(diamond-.108,span);
                c=mix(c,band,edgeInlay(line-.097,span)*(1.-smoothstep(.08,.208,span)));
             }
          }
          c*=grounded(p,N);
          c*=1.-.63*spot*smoothstep(6.2,13.,abs(p.x))*up;
          // A broken light edge on the actual rise. The broad pools
          // travel from one landing to the next, not with the camera.
          if(stair>.2||hollow>.19){
             float crossLight=.5+.5*cos(p.z*.724-.354*p.x+grain*.3);
             c+=vec3(.051,.088,.107)*up*(.34+.66*crossLight)*(.42+.58*water);
             c+=vec3(.048,.028,.008)*up*smoothstep(.39,.863,crossLight)*patina;
          }
       #else
          c+=rim*ice*.23+glow*.11;
       #endif
       #if MODE == 4
          // Saw marks in the cross-grain, broad knots along the old
          // cedar planks. Keep the velvet and brass free of timber lines.
          if(vault>.6&&dye.r>1.49*dye.g&&dye.g>1.14*dye.b){
             vec2 plank=vec2(dot(p.xz,vec2(N.z,-N.x)),p.y);
             float warp=.21*weather(plank*vec2(.91,2.9))+.073*clouds;
             float ring=48.*plank.y+warp*7.3;
             float thread=weather(vec2(plank.x*.87,ring));
             float nick=smoothstep(.66,.84,thread+.086*cos(4.*ring));
             float closeGrain=1.-smoothstep(.19,1.1,fwidth(ring));
             c*=.91+(.33*(thread-.39)+.057*cos(3.18*ring)-.24*nick)*closeGrain;
          }
       #endif
       #if MODE == 5 || MODE == 7
          if(letters.y>=12.){
             vec2 uv=fract(letters);
             float sweep=cos(uv.x*37.32+uv.y*.49);
             float ridge=pow(max(0.,dot(N,normalize(L+V))),19.);
             float stamp=smoothstep(.941,1.,sweep)*(1.-smoothstep(.017,.082,fwidth(uv.x)));
             float bronze=smoothstep(.029,.179,dye.r-dye.b);
             vec3 alloy=mix(vec3(.141,.383,.417),vec3(.738,.396,.134),bronze);
             c*=.887+.114*grain+.049*sweep-.21*stamp;
             c+=alloy*(.46*ridge+.218*rim+.048*patina);
          }else if(letters.y>.0){
             vec2 uv=fract(letters);
             float phaseID=floor(letters.x);
             float code=mod(phaseID+7.*floor(letters.y),15.);
             float aa=clamp(length(fwidth(uv)),.003,.052);
             float glyph=knot(uv,code);
             float cut=1.-smoothstep(.013,.013+aa,glyph);
             float edge=1.-smoothstep(.013,.013+aa,knot(uv+vec2(.005,-.012),code));
             vec2 bevel=2.*abs(uv-.5);
             float wear=smoothstep(.7,1.,max(bevel.x,bevel.y));
             float live=.21*powerUp+.73*awake;
             float phase=sin(.117*p.y+phaseID*3.32-hour*.56);
             float warm=smoothstep(.52,.994,cos(.138*p.x-.218*p.z+code*.634));
             float window=smoothstep(.51,.934,cos(.151*p.x+.089*p.y+.213*p.z));
             float energy=smoothstep(-.31,.91,phase)*(.493+.51*window);
             vec3 tint=mix(vec3(.102,.181,.158),vec3(.117,.287,.31),smoothstep(-.04,.87,phase));
             tint=mix(tint,vec3(.51,.298,.084),warm*.827);
             c*=(.59+.218*patina+.23*wear)*(.727+.424*window);
             c+=edge*tint*.645;
             c=mix(c,c*.25+tint*.047,cut);
             c+=cut*tint*(.129+1.79*live*energy);
             c+=tint*.073*(1.-smoothstep(.0,.083,glyph))*energy;
             c+=tint*.093*wear*window;
             c=mix(c,c*vec3(.657,.826,.96),.39+.45*weather(st*.21));
             c+=tint*step(.5,code)*.134+vec3(.037,.056,.051)*(1.-wear);
             #if MODE == 7
                // Fixed housings keep a streak under the lip and a dull
                // copper scale in the recess. A slotted soundboard breaks
                // up the face of the bellows, between two cast frames.
                float film=weather(st*vec2(1.98,.274)+.682*clouds);
                float burn=smoothstep(.532,.861,film+.163*grain)*smoothstep(.2,.7,bevel.y);
                float soot=smoothstep(.381,.8,bevel.x)*smoothstep(.45,.74,film);
                float bloom=smoothstep(.58,.73,.41*film+.59*clouds);
                c*=1.-.33*soot-.18*smoothstep(.713,.968,bevel.y);
                c+=vec3(.029,.098,.068)*bloom*(.41+.67*grain);
                c=mix(c,vec3(.178,.113,.062)*(.61+.69*clouds),.51*burn);
                c*=.71+.33*film+.22*patina;
                if(code==1.||code==7.){
                   vec2 d=abs(uv-.5);
                   float edge=max(max(d.x,d.y),.724*(d.x+d.y)+.007);
                   float panel=1.-smoothstep(.321,.33+aa,edge);
                   float line=1.-smoothstep(.01,.02+aa,abs(edge-.355));
                   float slat=fract(uv.x*9.);
                   float bar=max(abs(slat-.5)-.213,d.y*2.-.54+.32*d.x);
                   float vent=1.-smoothstep(.0,.018+aa*3.,bar);
                   vec3 bronze=mix(vec3(.102,.277,.241),vec3(.547,.289,.096),smoothstep(.345,.791,warm+.25*grain));
                   float bevel=1.-smoothstep(.033,.069+aa,abs(slat-.236));
                   vec3 fins=bronze*(.204+.252*film+.56*bevel);
                   fins=mix(fins,vec3(.016,.043,.058),.88*vent);
                   float spark=smoothstep(.61,.994,sin(floor(uv.x*9.)*13.31+phaseID));
                   fins+=vec3(.14,.436,.499)*spark*vent*energy*(.541+.56*live)*exp(-13.*d.y);
                   c=mix(c,fins,panel)+line*bronze*(.418+.74*patina);
                }
             #endif
             #if MODE == 5
               // The low faces of a few counterweights mate with
                // the old copper sockets in the mosaic below them.
                float sideID=floor(letters.y);
                if(sideID>=6.){
                   vec2 d=abs(uv-.5);
                   float seam=smoothstep(.38,.435,max(d.x,d.y));
                   float stripe=1.-smoothstep(.019,.048+aa,abs(d.x-.31));
                   float warm=step(dye.b,dye.r*.911);
                   vec3 alloy=mix(vec3(.13,.297,.307),vec3(.459,.281,.115),warm);
                   c=alloy*(.33+.62*patina+.36*side+.094*grain)*(1.-.48*seam);
                   c+=stripe*alloy*(.27+.55*energy+.26*live);
                   c+=pow(max(0.,dot(N,normalize(L+V))),22.)*alloy*.79;
                }else if((sideID==2.&&mod(phaseID,3.)==2.)||(sideID==5.&&phaseID==6.&&p.y<62.)){
                   vec2 d=uv-.5;
                   float r=length(d),v=atan(d.y,d.x+.00004);
                   float ring=abs(r-.372);
                   float tooth=step(.114,r)*smoothstep(.68,.89,cos(v*12.))*(1.-smoothstep(.25,.345,r));
                   float groove=min(min(ring,abs(r-.318)),abs(r-.117));
                   if(phaseID==14.){
                      // Four long index lines turn slowly against
                      // the fixed teeth under the central bearing.
                      float spokeAngle=cos(4.*v-hour*.276);
                      float pointer=smoothstep(.931,.984,spokeAngle)*step(.142,r)*(1.-step(.309,r));
                      tooth+=3.2*pointer;
                      groove=min(groove,abs(r-.257));
                   }
                   float washer=1.-smoothstep(.014,.018+aa,groove);
                   float aperture=1.-smoothstep(.092,.11+aa,r);
                   vec3 gilt=vec3(.51,.302,.133)*(.69+.52*patina);
                   vec3 hub=mix(c*.273,vec3(.029,.061,.076),.457);
                   hub+=gilt*(washer*(.596+.379*sin(v+.41))+.22*tooth);
                   hub+=vec3(.087,.391,.46)*(aperture+.15*tooth)*(.49+energy*live);
                   if(phaseID==14.){
                      float beat=.821+.087*sin(hour*.72)+.24*live;
                      float jewel=1.-smoothstep(.068,.085+aa,r);
                      float rim=1.-smoothstep(.008,.014+aa,abs(r-.217));
                      hub+=vec3(.137,.868,1.13)*(jewel+.56*rim+.23*exp(-r*r*41.))*beat;
                      hub+=vec3(.741,.453,.128)*washer*(.46+.38*grain);
                   }
                   c=mix(c,hub,1.-smoothstep(.39,.4+aa,r));
                }
                if(phaseID==14.){
                   float bevel=max(abs(uv.x-.5),abs(uv.y-.5));
                   float seam=1.-smoothstep(.006,.011+aa,abs(bevel-.419));
                   float focus=1.-smoothstep(56.,65.,p.y);
                   c+=vec3(.828,.417,.131)*focus*seam*(.56+.29*energy);
                   c+=vec3(.035,.235,.284)*focus*(.19+.612*wear)*(.53+.43*powerUp);
                }
             #endif
          }
       #endif
       c+=vec3(.01,.026,.039)+rim*vec3(.037,.065,.065);
    #endif
    c+=.066*gold*hole+.068*ice*hollow;
    c=mix(c,haze,smoothstep(4.,131.,dist)*.86);
    gl_FragColor=vec4(c,1.);
 }`
export function lampKit(soles){
 const uniforms={soles,
    hour:{value:0},awake:{value:0},powerUp:{value:1},printed:{value:0},tile:{value:null},
    walkerA:{value:new T.Vector3()},walkerB:{value:new T.Vector3()}
 }
 const store=new Map()
 function material(mode){
    if(!store.has(mode)){
       const smoke=mode===3,shade=mode===8
       const m=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,
          vertexColors:true,defines:{MODE:mode},side:T.DoubleSide,
          // The outdoor pass stores sky coverage in alpha. Shafts add light
          // to masonry, but must never turn an open patch of sky opaque.
          transparent:smoke||shade,depthWrite:!(smoke||shade),forceSinglePass:true,
          blending:smoke?T.CustomBlending:T.NormalBlending,
          blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
       m.name='内城 · '+['石','金','灯','尘','铜','悬石','金砂','铭板','地影'][mode]
       store.set(mode,m)
    }
    return store.get(mode)
 }
 function update(state,friend,atlas,light){
    uniforms.hour.value=state.reduceMotion?0:state.time||0
    uniforms.powerUp.value=light
    uniforms.tile.value=atlas
    uniforms.printed.value=+!!atlas
    const contact=(q,w)=>{
       if(!w){q.set(0,1e3,0);return}
       q.copy(w.poseAt||w.at).multiplyScalar(10);q.y-=groundM+crystal.y
    }
    contact(uniforms.walkerA.value,state.traveller)
    contact(uniforms.walkerB.value,state.traveller&&friend)
    const a=uniforms.walkerA.value,b=uniforms.walkerB.value
    const proximity=q=>Math.hypot(q.x,q.y-engine,q.z)
    // Light runs ahead as either traveller crosses the central inlay.
    uniforms.awake.value=1-T.MathUtils.smoothstep(Math.min(proximity(a),proximity(b)),5,25)
 }
 return {material,update,uniforms}
}
