import * as T from 'three'
import {airspace} from './airspace.js'
import {workshop,movingShadowsGL} from './workshop.js'
import {gardeners} from './keeper.js'
import {ornithopter} from './flapter.js'
import {traveler} from './traveler.js'
import {orchestra,soundtrack} from './soundscape.js'
let sound
let air,craft,keepers,shop,hero
import {penumbra,leafFilmGL} from './sunbreak.js'
let lightThrough,showEdges
import {pollen,groveLightGL} from './shafts.js'
import {outpost,conduit,circuit,fracture,lipRadius} from './loggia.js'
import {spillway,approach,galleryFoot,undercroft} from './viaduct.js'
import {ramparts,watchLight} from './ramparts.js'
import {cascades} from './cascades.js'
import {fountainWaters} from './jets.js'
import {springCourt,fountainFinish} from './basin.js'
import {canalGL} from './rivers.js'
import {springHeads} from './springs.js'
import {opening,cottageGL} from './cottage.js'
import {pitched} from './roofs.js'
import {entry} from './carpentry.js'
import {plating,bearings} from './plating.js'
import {platingGL} from './shell.js'
import {hanging} from './hanging.js'
import {sunbreak} from './sail.js'
import {atmosphere,weatherTexture,airGL} from './atmosphere.js'
import {vellumGL,verdure} from './ledges.js'
import {arcades} from './climbers.js'
import {workStreet,espalier,streetGardens} from './lanes.js'
import {cottage,rowHouse} from './quarters.js'
import {ashlar,cupola,gatehouse} from './ashlar.js'
import {pavement,pathEdges,limestone} from './promenade.js'
import {oldTree,grow,barkGL,sunPoolsGL} from './arbor.js'
import {landscape} from './botany.js'
import {lilyPads} from './lilies.js'
import {wingbeats,birdRoute,routesForFlight} from './flight.js'
import {fishpond} from './koi.js'
import {districtVisibility} from './screening.js'
let swim,reveal
import {mirrors,pondGL} from './mirror.js'
import {seedMap,meadowGL,growGrass,windGL,breezeGL} from './meadow.js'
import {wildflowers,verges} from './wildflowers.js'
let motion,weather,oldGrowth,showDetail,stock,meadowMap,showGrass,showFlowers,showBorders
const plants=[]
const {PI:pi,cos,sin,abs,sqrt,hypot,atan2,floor,min,max}=Math,TAU=2*pi,deg=pi/180,V=T.Vector3
const wetLots=[-.37,-.74,1.39,2.41,3.56,4.46]
const waterAngles=wetLots.map((a,i)=>i===4?a-pi/72:a)
let seed=32425
function rnd(a=0,b=1){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
const pick=arr=>arr[floor(rnd(0,arr.length))],clamp=(v,a,b)=>max(a,min(b,v)),P=(x,y,z)=>new V(x,y,z),polar=(r,a,y)=>P(r*sin(a),y,r*cos(a)),up=P(0,1,0),D=pi/6
const routes=[D,-D,3*D,-3*D,5*D,-5*D]
let renderer
try{
 renderer=new T.WebGLRenderer({alpha:false,antialias:false,powerPreference:'high-performance'})
}catch(error){
 window.voyage.fail('无法启动 WebGL 2，请检查浏览器的硬件加速设置。')
 throw error
}
document.body.prepend(renderer.domElement)
const canvas=renderer.domElement,scene=new T.Scene(),cam=new T.PerspectiveCamera(17,1,.17,2200)
renderer.debug.onShaderError=()=>showRenderFailure('着色器编译失败，请更新浏览器或显卡驱动。')
let renderFailed=false
function showRenderFailure(message){
 if(renderFailed)return
 renderFailed=true
 window.voyage.fail(message)
}
// The shadow maps and reflection probes are baked once at startup. A lost
// context invalidates those too, so don't fade to an empty canvas.
const lostContext=()=>showRenderFailure('3D 画面已中断，请刷新页面重新加载。')
canvas.addEventListener('webglcontextlost',lostContext)
const textures={},U={tm:{value:0},light:{value:P(.932,1.39,.526).normalize()},sunMatrix:{value:new T.Matrix4()},shade:{value:null},eye:{value:cam.position},haze:{value:0}}
U.downwash={value:new T.Vector4(0,-250,0,0)}
U.stroke={value:0}
U.skid={value:new T.Vector4()}
U.shoeY={value:-270}
U.pilotSight={value:new T.Vector4(0,0,0,0)}
const rootGrid=new Set(),rootKey=(x,z)=>Math.round(x*2)*512+Math.round(z*2),basins=[],porticos=[]
const fountainShapes=new Set(),fountains=[],lilies=[]
const blocks=[],models={},leafCards=[],spray=[],fallStreams=[],vines=[],walls=[],obstacles=[],stairs=[],floors=[],liquid=[],falls=[]
const {stage,mobile,lowMotion}=window.voyage
const shadowSize=mobile?2048:4096
let track
const load=async()=>{
 const loader=new T.TextureLoader()
 if(!window.DecompressionStream){
   showRenderFailure('请使用支持 WebGL 2 和资源解压的新版浏览器。')
   return
 }
 await window.voyage.load(async(key,val)=>{
   if(key==='theme'){track=await soundtrack(val);return}
   if(['oak','temple','towers','tufts','banks','light','clearance','ledges','glaze'].includes(key)){
     const stream=new Blob([val]).stream().pipeThrough(new DecompressionStream('gzip'))
     const b=await new Response(stream).arrayBuffer()
     if(key==='glaze'||key==='oak'||key==='ledges'){models[key]=b;return}
     if(key==='clearance'){air=airspace(new Uint8Array(b));return}
     if(key==='light'){
        const t=new T.Data3DTexture(new Uint8Array(b),384,128,384)
        t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
        U.shelter={value:t}
        return
     }
     if(['towers','tufts','banks'].includes(key)){
        // On disk the two 6-bit channels are planar so gzip can reuse more runs.
        const source=new Uint8Array(b),field=new Uint8Array(b.byteLength),count=b.byteLength/2
        for(let i=0;i<count;i++){
           field[2*i]=Math.round(source[i]*255/63)
           field[2*i+1]=Math.round(source[i+count]*255/63)
        }
        U[key]={value:weatherTexture(key,field.buffer)}
        return
     }
     const n=new Uint32Array(b,0,1)[0]
     models[key]={n,pts:new Int16Array(b,4,n*3),norm:new Int8Array(b,4+6*n,n*3),tags:new Uint8Array(b,4+9*n,n),idx:new Uint32Array(b,4+n*10+2*(n%2))}
   }else{
     const url=URL.createObjectURL(new Blob([val],{type:'image/webp'}))
     try{
       const t=await loader.loadAsync(url)
       if(['stone','bark','tile','meadow','cambium','aerial','craft'].includes(key)){
         t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=mobile?2:4
       }
       textures[key]=t
       U[key]={value:t}
     }finally{URL.revokeObjectURL(url)}
   }
 })
}
const geom=(attrs,index)=>{
 let g=new T.BufferGeometry()
 for(let [k,[data,size]] of Object.entries(attrs))g.setAttribute(k,new T.Float32BufferAttribute(data,size))
 if(index)g.setIndex(index);return g
}
const rgb=(c,v=1)=>[((c>>16)&255)*v/255,((c>>8)&255)*v/255,(c&255)*v/255]
const shader=(vs,fs,extra={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:U,side:T.DoubleSide,...extra})
function add(g,m,parent=scene){let o=new T.Mesh(g,m);parent.add(o);return o}
const paintGL=`
uniform sampler2D shade;
uniform vec3 light,eye;
uniform float haze,tm;
uniform mat4 sunMatrix;
uniform highp sampler3D shelter;
// The static upper hemisphere was integrated at points around the real
// surfaces. Soft light spills from an open square into the arch next to it.
float shelterAt(vec3 p){
 vec3 q=(p+vec3(144.,27.,144.))/vec3(288.,96.,288.);
 float mask=smoothstep(-27.,-25.,p.y)*(1.-smoothstep(66.,69.,p.y));
 return mask*smoothstep(.029,.858,textureLod(shelter,q,0.).r);
}
vec3 bounceTint(float shade,float sun){
 float amount=shade*(1.-.612*sun);
 return vec3(1.)-amount*vec3(.447,.396,.331);
}
${airGL}
float hardShadow(vec3 p){
 vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(q-.5),vec3(.5))))return 1.;
 float z=q.z-.00023;
 vec2 w=fract(q.xy*${shadowSize}.-.5);
 vec2 o=(floor(q.xy*${shadowSize}.-.5)+.5)/${shadowSize}.;
 float a=step(z,texture2D(shade,o).x),b=step(z,texture2D(shade,o+vec2(1.,0.)/${shadowSize}.).x);
 float c=step(z,texture2D(shade,o+vec2(0.,1.)/${shadowSize}.).x),d=step(z,texture2D(shade,o+vec2(1.)/${shadowSize}.).x);
 return mix(mix(a,b,w.x),mix(c,d,w.x),w.y);
}
${leafFilmGL}
uniform sampler2D leafDepth;
float leafCover(vec3 p){
 vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(q-.5),vec3(.5))))return 0.;
 return max(0.,(q.z-texture2D(leafDepth,q.xy).x)*389.-.28);
}
float castShadow(vec3 p){
 float h=leafCover(p);
 return hardShadow(p)*leafRay(p,h);
}
vec3 air(vec3 col,vec3 p){
 float d=max(0.,length(eye-p)-haze);
 float h=.246*(1.-exp(-.0027*d))+.169*smoothstep(82.,320.,d)+.295*smoothstep(265.,716.,d);
 float mist=(1.-smoothstep(-54.,10.,p.y))*.112*smoothstep(46.,218.,d);
 vec3 aerosol=mix(vec3(.517,.729,.867),vec3(.98,.947,.809),.472*smoothstep(-80.,130.,p.x));
 return cloudVeil(mix(col,aerosol,min(.86,h+mist)),p);
}
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),w=fract(p);w=w*w*(3.-2.*w);return mix(mix(hash(i),hash(i+vec2(1,0)),w.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),w.x),w.y);}
${sunPoolsGL}
${vellumGL}
`
function stoneShader(){
return shader(`attribute vec4 ink;varying vec2 grainUV;varying vec4 tint;varying vec3 pos,n;
void main(){pos=position;grainUV=uv;tint=ink;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
`varying vec2 grainUV;varying vec4 tint;varying vec3 pos,n;
uniform sampler2D stone,tile,bark,meadow,craft,borders,cambium;
`+paintGL+meadowGL+pavement+limestone+ashlar+platingGL+`
// A slightly wider reconstruction filter near sunlit masonry avoids
// stair steps in the small shadows of lintels, shutters and eaves.
// Keep leaves from aliasing on the warm vertical plaster. Each depth
// sample occludes only receivers behind its leaf. A cubic bell varies
// continuously as the wind shifts the shadow on the neighbouring wall.
float orchardSun(vec3 p,vec3 q){
   vec2 u=q.xy*2304.;
   float wind=breath(p.xz,tm+.067*p.y);
   vec2 flutter=vec2(.216,.14)*sin(dot(p.xz,vec2(.169,.137))-tm*1.24)
                +vec2(.792,.434)*(wind-.168)+.096*sin(p.xy*1.169+tm*1.39);
   u+=flutter;
   vec2 delta=fract(u)-.5;
   ivec2 pixel=ivec2(floor(u));
   vec2 a=.5*(.5-delta)*(.5-delta),b=.75-delta*delta,c=.5*(.5+delta)*(.5+delta);
   vec3 x=vec3(a.x,b.x,c.x),y=vec3(a.y,b.y,c.y);
   float dim=0.;
   for(int j=0;j<3;j++)for(int i=0;i<3;i++){
      ivec2 k=ivec2(i,j)-1;
      float t=texelFetch(leafDepth,pixel+k,0).r;
      float height=389.*(q.z-t);
      dim+=smoothstep(.267,2.262,height)*x[i]*y[j];
   }
   float sunspots=noise(u*.237+flutter);
   return 1.-dim*(.658+.183*sunspots);
}
float filteredMasonry(vec3 p,vec3 n,vec3 q,float direct){
  vec2 tex=q.xy*${shadowSize}.-.5;
  vec2 w=fract(tex);
  ivec2 base=ivec2(floor(tex));
  vec4 x=vec4(1.-w.x,2.-w.x,1.+w.x,w.x);
  vec4 y=vec4(1.-w.y,2.-w.y,1.+w.y,w.y);
  vec3 sunN=mat3(sunMatrix)*n;
  vec2 slant=sunN.xy*.745/max(.14,direct);
  float shadeSum=0.;
  for(int j=0;j<4;j++){
   for(int i=0;i<4;i++){
      ivec2 off=ivec2(i,j)-ivec2(1);
      float dz=dot(vec2(off)-w,slant)*.0358;
      float tex=texelFetch(shade,base+off,0).r;
      shadeSum+=step(q.z-.000238+dz,tex)*x[i]*y[j];
   }
  }
  float occlusion=leafRay(p,leafCover(p));
  if(length(p.xz)>48.&&p.y>.197&&p.y<35.&&shadeSum>.009){
     float orchard=smoothstep(48.,57.,length(p.xz))*smoothstep(.197,2.,p.y)*(1.-smoothstep(30.45,35.,p.y));
     occlusion=mix(occlusion,orchardSun(p,q),orchard*(1.-smoothstep(31.,41.,distance(eye,p))));
  }
  return shadeSum*(1./16.)*occlusion;
}
float masonryShadow(vec3 p,vec3 n){
  vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
  float direct=dot(n,light);
  float sun=1.;
  if(direct<.19||length(eye-p)>41.)sun=castShadow(p);
  else if(all(lessThanEqual(abs(q-.5),vec3(.497))))sun=filteredMasonry(p,n,q,direct);
  return sun;
}
vec3 pigmentAt(vec2 p,vec2 cell){
  vec2 m=abs(fract(p*.5)*2.-1.);
  return textureGrad(craft,cell+.007+m*.486,.486*dFdx(p),.486*dFdy(p)).rgb;
}
`+cottageGL+`
void main(){
 vec3 nn=normalize(n);float m=tint.a;vec3 c=tint.rgb;
 if(m>6.39&&m<6.49){
    // ANGLE's D3D11 compiler can lose the haze distance when a nested
    // window shader discards fragments. Keep the cutout in main.
    bool clipped;
    vec3 surface=lightInWindow(pos,nn,grainUV,c,m,clipped);
    if(clipped)discard;
    gl_FragColor=vec4(air(surface,pos),.94);return;
 }

 if(m>5.724&&m<6.39){
    // Timber, beaten sheet bronze and vitreous inlay in the porticoes.
    float a=pos.z>0.?.312:pos.x>0.?2.14:-1.2;
    vec2 q=vec2(dot(pos.xz,vec2(cos(a),-sin(a))),pos.y);
    vec3 view=normalize(eye-pos);
    vec3 arm=vec3(sin(a),0.,cos(a));
    float facing=clamp(dot(nn,arm),0.,1.);
    float sun=max(0.,dot(nn,light))*hardShadow(pos+nn*.027);
    float lightness=.783+.189*facing+.089*nn.y;
    float falloff=smoothstep(31.,34.,pos.y);
    vec3 art;
    if(m<5.831){
       vec2 g=q*vec2(.714,.388)+vec2(.08,.92);
       vec3 grain=pigmentAt(g,vec2(.5));
       float strand=pigmentAt(g*vec2(2.78,1.911)+.11,vec2(.5)).g;
       float age=noise(q*.95)+.19*noise(q*4.45);
       vec3 warm=vec3(.407,.173,.076)+grain*vec3(.169,.247,.277);
       warm=mix(vec3(.156,.088,.062),warm,smoothstep(.093,.718,grain.g*.78+.22*strand));
       art=warm*vec3(1.41,1.48,1.76)*c*lightness;
       art*=.796+.32*age+.27*strand;
       art+=vec3(.078,.089,.105);
       art*=mix(vec3(.91,1.043,1.127),vec3(.816,.915,.937),falloff);
       // The ring's shadow falls below and to the left of its pin. It
       // stays on the timber when the viewer walks past either jamb.
       vec2 centre=pos.z>0.?vec2(15.14,22.86):pos.x>0.?vec2(30.,-20.):vec2(-21.,-23.);
       float size=pos.z>0.?1.:pos.x>0.?.76:.69;
       vec2 panel=vec2(dot(pos.xz-centre,vec2(cos(a),-sin(a))),pos.y-30.08)/size;
       vec2 ring=vec2(abs(panel.x+.052)-.411,panel.y-2.469);
       float handle=(1.-smoothstep(.008,.095,abs(length(ring)-.16)))*.391;
       float stud=(1.-smoothstep(.092,.254,length(ring-vec2(0.,.237))))*.443;
       float strap=min(abs(panel.y-1.484),abs(panel.y-2.373));
       strap=min(strap,min(abs(panel.y-5.165),abs(panel.y-5.871)));
       float wrist=(1.-smoothstep(.057,.165,strap))*smoothstep(.661,.864,abs(panel.x));
       float corner=min(abs(abs(panel.x)-.146),abs(abs(panel.x)-1.612));
       float flank=1.-smoothstep(.031,.164,corner);
       float occlude=clamp(handle+stud+.47*wrist+.252*flank,0.,.72);
       art=art*mix(vec3(1.),vec3(.166,.292,.477),occlude);
       art=mix(art,art*vec3(.734,.834,.982)+vec3(.011,.021,.032),.574);
    }else{
       vec3 mark=pigmentAt(q*.85+pos.z*.22,vec2(0.));
       float patina=smoothstep(.102,.326,mark.g-.394*mark.r);
       vec3 refl=reflect(-view,nn);
       float lift=smoothstep(-.58,.729,refl.y);
       float flash=pow(max(dot(refl,normalize(arm+.61*vec3(.53,1.,0.))),0.),22.);
       float edge=pow(1.-clamp(abs(dot(view,nn)),0.,1.),2.);
       vec3 metal=mix(vec3(.548,.554,.603),vec3(1.115,1.152,1.173),lift);
       art=c*metal*(.867+.39*mark.r);
       art=mix(art,mark*.79,(m>6.19?.24:m>6.03?.62:.21)*patina);
       art+=vec3(.087,.109,.114)*(1.-lift)+vec3(.39,.287,.13)*flash+.169*edge;
       art*=m>6.18?1.02:.952;
    }
    art=art*(.972+sun*.317)*(1.-.13*shelterAt(pos+.43*arm));
    gl_FragColor=vec4(air(art,pos),m>5.8?.589:.812);return;
 }
 if(m>4.1&&m<4.47){
    // Daylight from the cloud deck below. A deep undercut blocks the sky
    // at the equator, with burnished edges reflecting the cloud's warm side.
    vec3 radial=normalize(pos-vec3(0.,-10.84,0.));
    vec3 view=normalize(eye-pos);
    float lightSide=dot(radial,vec3(.675,-.677,.294));
    float below=smoothstep(-.09,1.026,-radial.y);
    float gold=smoothstep(.14,.95,radial.x+.33*radial.z-.061*radial.y);
    // Triplanar pigment keeps a constant grain size at either pole.
    vec3 weights=radial*radial;
    weights*=weights;
    weights/=dot(weights,vec3(1.));
    vec3 q=pos*.61;
    float a=dot(weights,vec3(noise(q.yz*.122),noise(q.xz*.122),noise(q.xy*.122)));
    float b=dot(weights,vec3(noise(q.yz*.342),noise(q.xz*.342),noise(q.xy*.342)));
    float mottle=dot(weights,vec3(noise(q.yz*2.792),noise(q.xz*2.792),noise(q.xy*2.792)));
    vec3 pigments=weights.x*texture2D(tile,q.yz*.178).rgb+weights.y*texture2D(tile,q.xz*.178).rgb+weights.z*texture2D(tile,q.xy*.178).rgb;
    float crack=smoothstep(.24,.68,pigments.g);
    float wash=.266*a+.272*b+.301*mottle+.16*crack+.085*(pigments.g-.5);
    float rust=smoothstep(.619,.784,.26*mottle+.42*b+.274*a+.076*crack);
    float oxidation=smoothstep(.298,.614,.52*mottle+.47*(1.-b)-.39*a);
    float edge=clamp(1.-abs(dot(view,nn)),0.,1.);
    float cap=clamp(.66+.44*lightSide+.47*(nn.y-radial.y),.45,1.11);
    vec3 glow=mix(vec3(.217,.242,.274),vec3(.278,.248,.174),gold*.764);
    glow=mix(glow,vec3(.417,.499,.606),.994*below*below);
    float scatter=.5+.38*below+.18*smoothstep(.21,.98,lightSide);
    vec3 iron=c*glow*cap*(.584+.944*wash)*(1.-.26*rust)*scatter;
    iron+=vec3(.057,.027,.009)*rust;
    iron+=vec3(.018,.036,.047)*oxidation*crack;
    iron+=vec3(.02,.032,.043)*below+.013;
    vec3 blue=vec3(.065,.124,.168)*smoothstep(.68,.922,wash)*below;
    iron+=blue;
    iron+=vec3(.067,.094,.129)*below*below*max(0.,lightSide)*max(0.,nn.z+.35);
    if(m>4.31){
       iron*=m>4.36?vec3(1.32,1.26,1.14):vec3(.571,.51,.39);
       iron+=vec3(.054,.037,.018)*max(dot(nn,vec3(.8,-.32,.33)),0.)*(.53+.47*gold);
       iron=mix(iron,iron.g*vec3(.709,.964,.782),.618*rust);
       iron+=vec3(.031,.053,.028)*oxidation;
    }
    iron+=vec3(.124,.131,.163)*edge*edge*(.37+.41*gold)*(.52+.48*below);
    iron=deckIron(iron,pos,view,nn,weights,m,grainUV,wash,lightSide);
    gl_FragColor=vec4(air(iron,pos),1.);return;
 }
 if(m>2.04&&m<2.07){
    // The exposed tips catch skylight from the cloud field below.
    vec3 wood=texture2D(cambium,grainUV).rgb;
    float grain=texture2D(bark,grainUV*1.51).r;
    float v=wood.r*.67+wood.g*.14+grain*.19;
    float shade=clamp(dot(nn,vec3(.817,-.24,.517))*.5+.5,0.,1.);
    float edge=1.-min(1.,abs(dot(nn,normalize(eye-pos))));
    float moss=noise(pos.xz*.323+pos.y*.16)+.23*grain+.07*nn.y;
    float glint=smoothstep(.44,.968,shade);
    float sea=(1.-smoothstep(-81.,-43.,pos.y));
    vec3 hue=mix(vec3(.169,.126,.085),vec3(.497,.37,.222),smoothstep(.124,.81,v));
    hue=mix(hue,hue.g*vec3(.764,1.018,.462),smoothstep(.757,1.126,moss)*.89);
    hue*=mix(vec3(.362,.393,.433),vec3(.94,1.037,1.126),glint)*c.r;
    hue+=vec3(.025,.034,.049)+vec3(.051,.067,.084)*sea;
    hue+=vec3(.128,.143,.166)*(edge*edge)*(.27+.73*glint);
    gl_FragColor=vec4(air(hue,pos),1.);return;
 }
 vec2 wall=vec2(dot(pos.xz,vec2(.85,.73)),pos.y);
 if(abs(nn.x)>abs(nn.z))wall.x=pos.z;else wall.x=pos.x;
 vec2 uv=abs(nn.y)>.62?pos.xz:wall;
 bool cylindrical=(m>.063&&m<.079)||(m>1.063&&m<1.079);
 if(cylindrical)uv=grainUV;
 float rad=length(pos.xz);
 vec3 dust=texture2D(tile,uv*.15).rgb;
 float baseY=pos.y<3.9?-11.:pos.y<16.9?4.:pos.y<29.87?17.:30.;
 float foot=1.-smoothstep(-.1,2.6,pos.y-baseY);
 float brushA=noise(uv*.32);
 float brushB=noise(uv*1.6);
 float wash=brushA*.63+brushB*.37;
 float variation=noise(pos.xz*.054+pos.y*.009);
 float lawn=0.;
 if(m<.5){
   vec2 coord=uv*.136;
   vec3 block=texture2D(stone,coord).rgb;
   float val=dot(block,vec3(.4,.45,.15));
   float high=texture2D(stone,coord+vec2(.0025,.004)).g;
   if(cylindrical){
      float seam=abs(fract(coord.x+.5)-.5);
      float feather=(1.-smoothstep(.003,.087,seam))*.948;
      vec2 offset=coord+vec2(.362,0.);
      vec3 rescue=texture2D(stone,offset).rgb;
      high=mix(high,texture2D(stone,offset+vec2(.0025,.004)).g,feather);
      block=mix(block,rescue,feather);
      val=dot(block,vec3(.4,.45,.15));
   }
   float micro=(block.g-high)*.36;
   vec3 chalk=mix(vec3(.552,.455,.388),vec3(1.045,.966,.824),smoothstep(.17,.94,val));
   vec3 aged=mix(vec3(.81,.799,.715),vec3(1.,.97,.929),brushA);
   c=mix(c,c.rrr,.54)*chalk*aged*1.11+micro;
   if(nn.y<.712){
      c=limestoneWall(c,pos,uv,nn,block,foot,variation);
   }else c*=.894+.152*brushB;
   if(m>.152&&m<.171){
      float arch=max(abs(grainUV.x),length(vec2(grainUV.x,max(grainUV.y-.76,0.)/.24)));
      float shade=smoothstep(.51,.979,arch);
      float high=smoothstep(.48,.989,grainUV.y);
      c*=vec3(1.,.973,.912)*(1.-.418*shade-.16*high);
      c*=.839+.239*smoothstep(.02,.35,grainUV.y);
   }
 }else if(m<1.5){
   c=mix(c,c.rrr,.46)*(.311+dust*.753);
   if(nn.y>.97&&pos.y>30.078&&pos.y<30.127&&rad<51.2&&rad>19.81){
      c=oldPaving(c,pos.xz,dust,wash,texture2D(sward,pos.xz/104.+.5).a);
   }
   if(nn.y<.46)c=mix(c,c*vec3(.89,.95,1.),.43);
   if(m>1.154&&m<1.39&&nn.y<.42){
     vec3 grit=texture2D(stone,uv*.297).rgb;
     float wash=texture2D(tile,uv*.486).g;
     float lime=smoothstep(.235,.568,.642*brushB+.317*brushA+.186*wash-.359*foot+.086*grit.g);
     vec3 cobble=mix(vec3(.32,.29,.249),vec3(.732,.603,.481),grit.g*1.19);
     vec3 plaster=tint.rgb*mix(vec3(.935,.927,.909),vec3(1.05,1.006,.919),variation)*(.85+.185*wash+.051*noise(uv*12.3));
     c=mix(cobble,plaster,.24+.688*lime);
     c*=mix(vec3(.784,.851,.929),vec3(1.),smoothstep(.24,1.323,pos.y-baseY));
     c=plasterWash(c,pos,uv,nn,foot,variation);
   }
   if(nn.y>.98&&rad>51.&&rad<87.&&abs(pos.y-baseY)<.16){
    float edge=min(abs(rad-51.5),min(abs(rad-68.),abs(rad-86.)));
    lawn=smoothstep(.593,.896,wash*.762+variation*.39+.273*(1.-smoothstep(.22,3.1,edge))+.126*(.5-dust.r));
    c=mix(c,texture2D(meadow,pos.xz*.112).rgb*vec3(.94,1.,.89),lawn*.67);
   }
   if(nn.y>.78&&rad>50.76&&pos.y>3.91&&pos.y<30.09&&(rad<86.74||pos.y<4.36)){
     float worn=texture2D(borders,pos.xz/286.+.5).x;
     float leak=mix(.941,.46,smoothstep(.061,.4,pos.y-baseY));
     float dye=smoothstep(.062,.805,worn*(.226+.518*brushB+.404*noise(uv*6.33)));
     vec3 turf=texture2D(meadow,pos.xz*.317).rgb;
     vec3 dark=mix(c*vec3(.69,.601,.519),turf*vec3(.811,.91,.693),.774);
     c=mix(c,dark,leak*dye);
   }
 }else if(m>2.4 && m<2.5){
   vec3 surface=texture2D(cambium,grainUV).rgb;
   vec3 line=texture2D(bark,grainUV*1.38).rgb;
   float v=.58*surface.r+.27*line.r+.15*surface.g;
   c*=mix(vec3(.187,.126,.073),vec3(.692,.478,.253),smoothstep(.146,.86,v));
   if(m>2.447&&m<2.456){
      vec2 uv=grainUV*vec2(1.85,1.6);
      vec3 marks=texture2D(cambium,uv+.034*line.xy).rgb;
      float strip=clamp(.4*v+.41*marks.r+.22*line.g,0.,1.);
      float vein=noise(grainUV*vec2(15.,5.1)+.47*line.rg);
      vec3 value=mix(vec3(.248,.159,.103),vec3(.869,.594,.384),smoothstep(.16,.781,strip+.096*(vein-.46)));
      c=mix(c,value,.758);
      float age=noise(pos.xz*2.2+pos.y*1.25)+.23*vein+.22*nn.y;
      c=mix(c,vec3(.339,.493,.218),.373*smoothstep(.75,.993,age));
   }
   if(tint.g<1.&&distance(eye,pos)<43.){
     vec2 q=grainUV*vec2(2.,.92)+.061*line.rg;
     vec3 pith=burr(q);
     float meander=noise(pos.xz*1.84+pos.y*.71);
     float rough=noise(q*vec2(15.,3.91)+pith.r*.61);
     float ray=.69*pith.r+.194*rough+.116*surface.g;
     vec3 grain=mix(vec3(.198,.14,.123),vec3(.751,.581,.338),smoothstep(.138,.819,ray));
     float hill=mix(.606,.249,smoothstep(21.,43.,distance(eye,pos)));
     c=mix(c,grain,hill);
     float drip=smoothstep(.641,.908,.65*meander+.264*ray+.226*nn.y+.108*rough);
     c=mix(c,pillow(q*.69+line.rg*.28)*vec3(.831,.874,.797),.79*drip);
   }
   if(tint.g>1.){
     // A continuous wrap of ivory, papery bark with dark horizontal lenticels.
     vec2 w=vec2(grainUV.x*2.,grainUV.y*.91);
     vec3 skin=pigmentAt(w,vec2(0.,.5));
     float lenticel=noise(vec2(w.x*4.09,w.y*93.64+noise(w*3.1)*1.96));
     float scar=smoothstep(.718,.882,lenticel+.192*(.51-skin.r));
     float fissure=noise(w*vec2(3.4,14.))+noise(vec2(w.x,grainUV.y*3.85))*.576;
     float growth=1.-smoothstep(.019,1.219,grainUV.y+.47*fissure);
     vec3 pearly=skin*vec3(1.048,1.066,1.112)*(.828+.22*min(.98,tint.g*.668));
     pearly*=.973+.091*(v-.4);
     pearly=mix(pearly,vec3(.289,.203,.159),.237*scar+.26*growth);
     pearly=mix(pearly,vec3(.148,.131,.123),smoothstep(.45,.92,1.-skin.g)*.722);
     float base=m>2.47?1.:m>2.46?.12:1.-smoothstep(.049,.49,grainUV.y);
     vec3 weathered=mix(vec3(.132,.113,.081),vec3(.523,.541,.298),fissure*.721);
     pearly*=vec3(1.071,.989,.879);
     c=mix(pearly,weathered,.646*smoothstep(.29,.939,base+.41*(fissure-.813)));
   }
 }else if(m<2.5){
   vec2 b=grainUV;
   if(b.y<.0001)b=vec2(pos.x*.105+pos.z*.07,pos.y*.088);
   vec3 wood=texture2D(bark,b).rgb;
   vec3 grain=texture2D(bark,b*vec2(3.,2.)+.31).rgb;
   float val=dot(wood*.76+grain*.24,vec3(.46,.42,.12));
   float facet=.66+.34*noise(pos.xz*.19+pos.y*.042);
   c*=mix(vec3(.253,.217,.182),vec3(.967,.832,.643),smoothstep(.08,.87,val))*facet;
   float moss=smoothstep(.51,.85,noise(pos.xz*.55+pos.y*.12)*.54+grain.g*.36+nn.y*.247+foot*.141);
   c=mix(c,(.47+.85*val)*vec3(.382,.652,.245),moss*.93);
   c+=vec3(.024,.035,.021)*smoothstep(31.,44.,pos.y);
 }else if(m<3.5){
   vec3 g=texture2D(meadow,pos.xz*.106).rgb;
   c=mix(vec3(.133,.447,.248),vec3(.782,.879,.32),smoothstep(.24,.98,g.g*.8+.2*wash));
   c*=.83+.24*variation;
  }else if(m>3.575&&m<3.938){
   c=sacredStone(c,m,pos,nn,grainUV,dust,uv);
 }else if(m<4.5)c*=.855+.192*dust;
 else if(m<5.5){
   vec2 q=vec2(1.-abs(fract(grainUV.x*.5)*2.-1.),grainUV.y);
   vec3 clay=textureGrad(craft,vec2(.503,.001)+q*vec2(.494,.498),.493*dFdx(grainUV),.493*dFdy(grainUV)).rgb;
   float tone=.352*clay.r+.57*clay.g+.078*clay.b;
   float weather=.402*brushB+.33*brushA+.188*dust.r+.115*noise(pos.xz*5.);
   float fleck=noise(pos.xz*vec2(19.,27.));
   vec3 fired=c*vec3(.898,.953,1.021)*(.153+1.488*tone)+.09*(clay-vec3(tone));
   float moss=smoothstep(.584,.771,weather+.121*(.53-tone)+.103*(fleck-.5));
   vec3 sage=vec3(.474,.526,.261)*(.27+1.161*tone);
   c=mix(fired,sage,.87*moss)*(.812+.221*weather+.081*dust.r+.073*fleck);
   c*=mix(.742,1.,smoothstep(.016,.081,min(grainUV.y,1.-grainUV.y)));
 }else if(m<5.72){
    vec2 q=uv*vec2(1.47,.67)+.02;
    vec3 stain=pigmentAt(q,vec2(.5));
    float a=.345*stain.r+.655*stain.g;
    c*=vec3(.54,.613,.624)+a*vec3(.93,.881,.783);
    c*=.84+.24*brushB+.084*dust.r;
 }else if(m<6.5)c*=.82+dust.r*.23;
 float sh=masonryShadow(pos+nn*.037,nn);
 float l=dot(nn,light);
 float ao=(.935+.079*wash);
 if(nn.y<.4 && m<.5)ao*=1.-.137*foot;
 // The path and the lawn share the same light. The ground pass also
 // filters the shadow cast by the stonework and the opaque boughs.
 if(pos.y>30. && pos.y<30.15 && nn.y>.9 && rad<50.)sh=gardenSun(pos);
 if(pos.y>29.9 && pos.y<60. && rad<41.)ao*=.916+.084*smoothstep(8.,26.,rad);
 float lightRamp=.33*smoothstep(-.13,.17,l)+.44*max(l,0.)+.23*smoothstep(.24,.79,l);
 float lit=lightRamp*sh;
 vec3 bounce=mix(vec3(.337,.431,.528),vec3(.467,.648,.804),nn.y*.5+.5);
 vec3 indirect=c*bounce+vec3(.056,.093,.136);
 vec3 direct=c*vec3(1.154,1.058,.929)+vec3(.027,.018,.012);
 if(m>2.5&&m<3.5){direct*=vec3(.977,1.,1.04);indirect*=vec3(.93,1.,.87);}
 vec3 col=mix(indirect,direct,lit)*ao;
 // Warm top light, cool skylight, reflected amber on the old round walls.
 if(rad>46.&&pos.y<39.&&m<6.5){
    float low=1.-smoothstep(-9.,32.,pos.y);
    float soft=1.-smoothstep(.018,.619,lit);
    float west=1.-smoothstep(-66.,33.,pos.x);
    float overhang=1.-smoothstep(-4.,4.,pos.y);
    float high=(1.-smoothstep(23.,38.,pos.y))*smoothstep(46.,51.,rad);
    float top=smoothstep(.42,.82,nn.y);
    vec3 glaze=mix(vec3(1.033,1.008,.989),vec3(.958,.963,.989),top);
    vec3 hue=mix(glaze,vec3(.842,.884,.936),soft);
    hue*=1.-.193*west*(.43+.57*soft)*low;
    hue*=1.-.152*overhang*soft;
    col=mix(col,col*hue+mix(vec3(.043,.024,.015),vec3(.006,.009,.014),top)*lit,high);
 }
 if(m>.5&&m<1.5 && nn.y>.69){
    // Sun on pale paving. Let the distant terraces keep their warm half-tones.
    float sun=lit*smoothstep(.69,.92,nn.y);
    float lightness=dot(col,vec3(.25,.64,.11));
    col=mix(col,vec3(lightness)*vec3(.99,1.,1.028),.288*sun);
    col*=mix(vec3(1.),vec3(.956,.976,.996),sun);
 }
 if(m>4.5&&m<5.5){
    vec3 muted=mix(vec3(.427,.39,.331),vec3(.762,.674,.526),lit);
    col=mix(col,muted*mix(.858,1.042,variation),.157+.158*smoothstep(10.,117.,length(eye-pos)));
 }
 if(pos.y<-6.&&rad<86.){
    float timeworn=.727+.207*wash+.174*variation;
    float hot=smoothstep(-29.,51.,pos.x);
    float weight=(1.-smoothstep(-13.,-6.,pos.y))*(1.-smoothstep(78.,86.,rad));
    vec3 stone=mix(col*.749,vec3(.041,.026,.017)+col*vec3(.854,.839,.777),.448+.552*hot)*timeworn;
    stone+=vec3(.024,.047,.083)*(1.-smoothstep(-82.,-38.,pos.y));
    col=mix(col,stone,weight);
 }
 if(pos.y>30. && pos.y<30.329 && rad<50.2 && nn.y>.82){
    vec4 bed=texture2D(sward,pos.xz/104.+.5);
    if(m>2.5&&m<3.5){
      col=lawnWash(pos,bed,wash);
      if(pos.y>30.15)col*=.913;
    }else if(m>.5&&m<1.5&&pos.y<30.126&&pos.y>30.044){
      vec2 q=pos.xz;
      float rim=bed.a+.176*noise(q*2.15)+.158*noise(q*11.47)-.053+.47*(.63-dust.r);
      float creep=smoothstep(.471,.605,rim);
      float soil=smoothstep(.334,.596,rim);
      col*=mix(vec3(1.01,.991,.969),vec3(.727,.697,.587),soil*.893);
      col=mix(col,lawnWash(pos,bed,wash),creep*.96);
    }
 }
 // Darkened joints and a cool bouncing reflection where spray strikes
 // masonry. Project only onto the two tall retaining walls and their feet.
 if(rad>50.52&&rad<71.86&&pos.y>3.97&&pos.y<30.33&&m<1.5){
    vec2 d=pos.xz/max(rad,.001);
    float e=.6;
    ${waterAngles.map(a=>'e=min(e,distance(d,vec2('+sin(a).toFixed(6)+','+cos(a).toFixed(6)+')));').join('\n')}
    float x=e*rad;
    float b=rad<62.?17.45:4.45;
    float below=pos.y-b;
    float r=abs(rad-(rad<62.?51.:68.));
    if(x<4.333&&r<4.&&below>-.28&&below<12.98){
       float fan=1.-smoothstep(1.894,3.976,x+.527*variation-.319*wash);
       float channel=(1.-smoothstep(.01,1.83,r))*(.626+.359*(1.-smoothstep(2.,11.,below)));
       float leak=(1.-smoothstep(1.,3.969,r))*(1.-smoothstep(.01,1.31,below));
       float w=clamp(fan*max(channel,leak),0.,1.);
       float lichens=smoothstep(.714,.921,.621*wash+.363*variation+.192*leak);
       vec3 stain=col*vec3(.507,.593,.698)+vec3(.018,.026,.051);
       stain=mix(stain,stain*vec3(.82,1.019,.671),lichens);
       float throwLight=.5+.5*cos(4.722*x+2.73*tm+.916*below+3.73*wash);
       stain+=vec3(.009,.048,.072)*throwLight*(1.-smoothstep(.423,4.117,below));
       col=mix(col,stain,w);
    }
 }
 if(pos.y>30.15&&pos.y<33.87&&m<2.4&&rad<49.)col+=riverLight(pos)*(1.-smoothstep(30.639,33.87,pos.y))*(1.-.75*sh);
 if(pos.y>30. && pos.y<30.19 && rad<32.)col*=mix(vec3(1.),vec3(.466,.59,.597),textureLod(borders,(pos.xz+32.125)/64.*(256./1232.),0.).g);
 float rim=pow(1.-min(1.,abs(dot(normalize(eye-pos),nn))),3.);
 col+=vec3(1.,.862,.584)*rim*sh*max(l,0.)*.145;
 // A small normal bias avoids self-shadow from the stone itself.
 if(m<6.5&&pos.y> -26.&&pos.y<66.){
    float tint=shelterAt(pos+nn*.696+vec3(0.,.173,0.));
    col*=bounceTint(tint,lit);
    if(m<2.4&&nn.y<.669&&rad>48.){
       float wall=smoothstep(-.62,-.13,nn.y)*(1.-smoothstep(.578,.669,nn.y));
       float amber=.286+.714*smoothstep(-6.,12.,pos.y);
       col+=vec3(.081,.052,.023)*wall*amber*(1.-lit)*(.628+.372*wash);
    }
 }
 if(m>2.4&&m<2.5){
    if(tint.g<1.)col+=vec3(.061,.049,.031)*(.44+.56*(1.-lit));
    else col+=vec3(.027,.023,.016)*(1.-lit);
 }
 if(pos.y<-9.&&rad<89.&&rad>59.){
    float under=(1.-smoothstep(-13.,-9.,pos.y))*smoothstep(59.,69.,rad);
    float level=.5-.5*nn.y;
    float clear=smoothstep(64.,86.,rad);
    vec3 ambient=vec3(.031,.048,.061)+vec3(.084,.107,.146)*(.416+.584*level)*(.423+.577*clear);
    col+=under*(ambient*(.741+.521*wash)+vec3(.071,.041,.011)*clear*level*variation);
 }
 if(m>6.5)col=c;
 if(m>7.11&&m<7.5)col=c*mix(vec3(.731,.77,.857),vec3(1.021,1.,.934),.38+.62*sh);
 if(m>7.5){float sparkling=noise(pos.xz*6.+pos.y*12.+tm*9.);col=mix(vec3(.307,.687,.799),vec3(.99,1.,1.),smoothstep(.21,.95,sparkling)*.59+.32*pow(1.-abs(dot(normalize(eye-pos),nn)),1.5)+.11*sh);}
  gl_FragColor=vec4(air(col,pos),1.);
}`)}
// Shared vertex batches. Local frames use +z for the exterior side.
let B
function start(){B={ps:[],ns:[],ink:[],idx:[],uvs:[]}}
function end(){
 if(!B.ps.length)return
 let g=geom({position:[B.ps,3],normal:[B.ns,3],ink:[B.ink,4]},B.idx)
 if(B.uvs.length){
    const uv=new Float32Array(B.ps.length*2/3)
    for(let [i,...coord] of B.uvs)uv.set(coord,2*i)
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
 }
 blocks.push(g);start()
}
function vertex(p,n,c,m){
 B.ps.push(p.x,p.y,p.z); B.ns.push(n.x,n.y,n.z);B.ink.push(...c,m)
}
function face(a,b,c,d,col,m=0,k=1,normal){
 const n=normal||b.clone().sub(a).cross(c.clone().sub(a)).normalize(),i=B.ps.length/3,v=rgb(col,k)
 vertex(a,n,v,m);vertex(b,n,v,m);vertex(c,n,v,m);B.idx.push(i,i+1,i+2)
 if(d){vertex(d,n,v,m);B.idx.push(i,i+2,i+3)}
}
const frame=(p,a=0)=>(x,y,z)=>P(p.x+x*cos(a)+z*sin(a),p.y+y,p.z+z*cos(a)-x*sin(a))
function box(p,w,h,d,c,a=0,m=0,k=1){
 let f=frame(p,a),x=w/2,y=h/2,z=d/2
 let A=f(-x,-y,z),C=f(x,y,z),b=f(x,-y,z),e=f(-x,y,z),i=f(-x,-y,-z),j=f(x,-y,-z),l=f(x,y,-z),t=f(-x,y,-z)
 face(A,b,C,e,c,m,k);face(j,i,t,l,c,m,k);face(e,C,l,t,c,m,k);face(i,j,b,A,c,m,k);face(b,j,l,C,c,m,k);face(i,A,e,t,c,m,k)
}
function beam(p,q,w,h,c,m=0){
 let dif=q.clone().sub(p),d=dif.length(),a=atan2(dif.x,dif.z)
 if(abs(dif.y)<.01){box(p.clone().lerp(q,.5),w,h,d,c,a,m);return}
 let x=P(cos(a),0,-sin(a)).multiplyScalar(w/2),y=dif.clone().cross(x).normalize().multiplyScalar(h/2)
 let pts=[]
 for(let s of [p,q])for(let [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])pts.push(s.clone().addScaledVector(x,i).addScaledVector(y,j))
 for(let i=0;i<4;i++){let j=(i+1)%4;face(pts[i],pts[j],pts[j+4],pts[i+4],c,m)}
 face(...pts.slice(4),c,m);face(...pts.slice(0,4).reverse(),c,m)
}
function lathe(p,profile,c,m=0,n=18,scale=1){
 const b=B.ps.length/3
 const big=profile.reduce((v,row)=>max(v,row[0]),0)
 const wrap=(m===0||m===1)&&big>.928&&p.y<32.61
 const stride=wrap?n+1:n,period=m===1?.15:.136
 const cycles=max(1,Math.round(big*TAU*period))
 const offset=p.x*.56+.159*p.z+3.117
 for(let i=0;i<profile.length;i++){
   let [r,y,k=1]=profile[i],prev=profile[max(0,i-1)],next=profile[min(profile.length-1,i+1)]
   let dy=next[1]-prev[1],dr=next[0]-prev[0]
   for(let j=0;j<stride;j++){
      let a=j*TAU/n,t=polar(r,a,y);t.y*=scale
      if(wrap)B.uvs.push([B.ps.length/3,offset+(j/n-.5)*cycles/period,p.y+t.y])
      vertex(t.add(p),polar(dy*scale,a,-dr).normalize(),rgb(c,k),wrap?m+.073:m)
      if(i&&j<n){
         let l=b+(i-1)*stride+j,h=b+(i-1)*stride+(j+1)%stride
         B.idx.push(l,h,h+stride,l,h+stride,l+stride)
      }
   }
 }
}
function cyl(p,r,h,c,m=0,n=18,top=r){
 lathe(p,[[r,0,.83],[top,h]],c,m,n)
 let o=p.clone().add(P(0,h,0))
 for(let i=0;i<n;i++)face(o,polar(top,i*TAU/n,0).add(o),polar(top,(i+1)*TAU/n,0).add(o),null,c,m)
}
function disk(p,r,c,m=1,n=48){
 for(let i=0;i<n;i++)face(p,polar(r,i*TAU/n,0).add(p),polar(r,(i+1)*TAU/n,0).add(p),null,c,m)
}
function ring(p,r,w,h,c,m=1,n=64,a=0,b=TAU){
 for(let j=0;j<n;j++){
 let t=a+(b-a)*j/n,s=a+(b-a)*(j+1)/n
 const pp=(d,t,y)=>polar(r+d,t,y).add(p)
 let A=pp(w/2,t,h),C=pp(w/2,s,h),E=pp(-w/2,s,h),G=pp(-w/2,t,h)
 face(A,C,E,G,c,m)
 if(h>0){face(pp(w/2,t,0),pp(w/2,s,0),C,A,c,m);face(pp(-w/2,s,0),pp(-w/2,t,0),G,E,c,m)}
 }
}
function sculpt(key,p,a=0,s=1){
 let {n,pts,norm,tags,idx}=models[key],i0=B.ps.length/3,place=frame(p,a),dir=frame(P(),a)
 let colors=[0xffefd9,0xdec6a7,0xfff2ca,0xfff6df,0xf1e8d0,0xd2ad6d,0x342d2b,0xfff3dc,0xf7e6ca,0xfce9c6]
 const surface=[2,2,2,3.61,3.73,3.89,4,3.66,3.81,3.84]
 for(let i=0;i<n;i++){
 let l=i*3,t=tags[i],v=s/300
 if(t===4||t===8||t===9)B.uvs.push([B.ps.length/3,pts[l]/300,pts[l+1]/300])
 vertex(place(pts[l]*v,pts[l+1]*v,pts[l+2]*v),dir(norm[l]/120,norm[l+1]/120,norm[l+2]/120),rgb(colors[t]),surface[t])
 }
 for(let i of idx)B.idx.push(i+i0)
}
function solid(p,w,d,h,a=0){obstacles.push({p,w:w/2,d:d/2,h,c:cos(a),s:sin(a)})}
function path(p,w,d,a=0){floors.push({p,w:w/2,d:d/2,c:cos(a),s:sin(a)})}
function windowAt(p,a,w,h,c=0x302724){
 let f=frame(p,a)
 face(f(-w/2,0,0),f(w/2,0,0),f(w/2,h,0),f(-w/2,h,0),c,4)
 for(let i=0;i<6;i++){let t=i*pi/6;face(f(0,h,0),f(w*.5*cos(t),h+w*.5*sin(t),0),f(w*.5*cos(t+pi/6),h+w*.5*sin(t+pi/6),0),null,c,4)}
}
const ochre=0xffe1a9,cream=0xfcede1,stoneC=0xf9dfb9,lightStone=0xfff2d0,ivory=0xfff7e9,brown=0x74533d


// Arcade defined by the underside of the deck, with separate voussoirs.
function arch(p,a,w,h,d,c=stoneC,m=0,sill=0){
 let f=frame(p,a),r=w*.416,b=w-2*r,th=min(.62,b*.53),spring=h-r-1.25*th
 for(let side of [-1,1]){
 let x=side*(w/2-b/4)
 if(m===4){
    box(f(x,.034,0),b*.647,.27,d+.411,0xccb897,a,3.61)
    box(f(x,.119,0),b*.61,.139,d+.39,0xf2e9cc,a,3.66)
    box(f(x,.891,0),b*.638,.16,d+.352,0xe2d6be,a,3.66)
    box(f(x,.98,0),b*.59,.065,d+.211,0xc5a67e,a,3.89)
    box(f(x,spring-.412,0),b*.624,.111,d+.248,0xebe1cc,a,3.66)
    box(f(x,spring-.482,0),b*.574,.069,d+.146,0xcaad7d,a,3.89)
 }
 box(f(x,spring/2,0),b/2+.012,spring,d,c,a,m===4?3.61:m)
 for(let [y,z] of [[spring-.19,.32],[.5,.81]])box(f(x,y,0),b*.59,z,d+.32,cream,a,1)
 box(f(x,(spring+h)/2,0),b/2+.01,h-spring,d,c,a,m)
 if(sill){
    solid(f(x,0,0),b*.5,d,h,a)
    if(m===4)obstacles.at(-1).plinth=true
 }
 }
 let n=w>9?14:10
 for(let i=0;i<n;i++){
 const at=(j,z,o=0)=>f((r+o)*cos(j*pi/n),spring+(r+o)*sin(j*pi/n),z)
 let z=d/2
 face(at(i+1,-z),at(i,-z),at(i,z),at(i+1,z),c,m,.72)
 for(let sign of [-1,1]){
 let z0=z*sign,lo=at(i,z0),hi=at(i+1,z0)
 let t=at(i,z0);t.y=p.y+h;let u=at(i+1,z0);u.y=p.y+h
 face(hi,lo,t,u,c,m,1,polar(1,a,0).multiplyScalar(sign))
 let e=z0+sign*.036
 face(at(i+.03,e),at(i+.97,e),at(i+.97,e,th),at(i+.03,e,th),m==4?ivory:ochre,1,rnd(.78,1.08),polar(1,a,0).multiplyScalar(sign))
 }
 }
 box(f(0,h-.13,0),w+.03,.29,d+.23,m==4?ivory:cream,a,1)
}
function ivy(p,a,s=1){
 let f=frame(p,a),l=rnd(1,6)*s
 const held=seed,ww=rnd(3.1,6.7)*s,hh=clamp(l*1.46,2.12*s,6.9*s)
 trails.push([f(0,hh*.14,.18),a,ww,hh])
 if(ww>4.3)trails.push([f(ww*.41,.26,.19),a,ww*.75,hh*.56])
 seed=held
 for(let j=0;j<3;j++){
 let x=rnd(-1.5,1.5)*s, len=l*rnd(.4,1),k=ceil(len*2)
 for(let i=0;i<=k;i++){
 let w=(1-i/k*.88)*s*rnd(1,2)
 let tone=rnd(.65,.95)
 if(i===0)leaf(f(x*.84,.085,.085),w*1.18,w*.52,tone,a)
 else seed=(Math.imul(1664525,seed)+1013904223)>>>0
 if(i>0)rnd()
 }
 }
}
const ceil=Math.ceil
function leaf(p,w,h,k,ang){leafCards.push({p,w,h,k,ang,t:rnd(-.32,.32),sign:rnd()<.5?-1:1})}
function shrub(p,r,tree=false){
 plants.push([p,r,tree])
 // Preserve the building stream while species use an independent seed.
 for(let j=0;j<(tree?56:28);j++)rnd()
}
function tower(p,r,h,cap=1,c=ochre){
 const f=frame(p),n=r>3?28:18,cy=(y,rr,dy,col=cream,m=1)=>cyl(f(0,y,0),rr,dy,col,m,n)
 lathe(p,[[0,-r*.68,.36],[.18*r,-r*.68,.42],[.7*r,-r*.45,.59],[r,0,.8],[r*.99,h*.24,.82],[r*.94,h,.98]],c,0,n)
 for(let j of [0,.56,.91])cy(h*j,r*(j==0?1.056:1.005),j==0?.45:.22,j>.8?cream:stoneC)
 for(let j=0;j<10;j++){
 let a=j*TAU/10
 for(let k of (h>12?[.36,.76]:[.68])){
 let pt=polar(r*(k>.5?.958:.99)+.07,a,h*k).add(p)
 watchLight({p:pt,a,w:r*.154,h:min(r*.424,1.329),frame,face,box,polar})
 }
 }
 cy(h-.28,r*1.07,.44)
 if(cap==1){
 cupola({frame,beam,lathe,ring,face,box},p,r,h)
 }else{
 ring(f(0,h+.13,0),r*.94,.49,.37,cream,1,n)
 for(let j=0;j<10;j++){
 let a=j*TAU/10
 box(polar(r*.94,a,h+.66).add(p),r*.33,.46,.51,cream,a,1)
 }
 }
 if(rnd()>.38){
   let from=trails.length,first=leafCards.length
   const start=atan2(p.x,p.z)+.964*sin(.43*p.z-.29*p.x)
   ivy(polar(r,start,h).add(p),start)
   // Every hanging curtain wraps the same cylinder as the turret.
   // Reusing a flat wall tangent here could project the short, second
   // curtain a whole metre away from the stone.
   for(let i=from;i<trails.length;i++){
      let span=trails[i],angle=start+(i-from)*.686
      span[0].copy(polar(r*1.05+.067,angle,h+.146).add(p))
      span[1]=angle;span[2]=min(span[2],r*1.397)
      span[3]=min(span[3],h*.811,r*1.89);span[4]=r*1.069
   }
   for(let i=first;i<leafCards.length;i++){
      const clump=leafCards[i],angle=start+(i-first-1)*.397
      clump.p.copy(polar(r*1.019,angle,h+.075).add(p));clump.ang=angle
   }
 }
}
// Keep the garden's lot seeds stable. The north-west channel was offset
// by one bay to leave both landings on the dry side of the stair cheeks.

const diff=(x,y)=>abs(atan2(sin(x-y),cos(x-y)))
const away=(a,arr,r,w)=>arr.every(q=>diff(a,q)*r>w)
function ballast(f,a,len,h,w,n){
 const save=seed
 let ground=-h-.78
 box(f(0,ground,len/2),w*.82,.95,len+.27,0xba9468,a)
 for(let j=0;j<n;j++){
 let t=len*j/n,l=len/n
 if(j%2==0){
 let p=f(0,ground-2,t)
 lathe(p,[[.13,-3,.46],[w*.41,-.33,.69],[w*.57,0],[w*.57,.34],[w*.48,.44],[w*.48,2.11]],0xae9369,0,9)
 }
 if(rnd()<.65){
 let side=pick([-1,1]),pts=[]
 for(let k=0;k<10;k++){
 let b=k/9
 pts.push(f(side*w*.45+sin(k*.53)*.53,ground-sin(pi*b)*(1.6+sin(j)*1.3),t+b*l))
 }
 vines.push({pts,r:.14})
 let x=f(side*w*.42,ground+1.3,t+l*.65)
 ivy(x,a+side*pi/2,.8)
 }
 }
 seed=save
}
function bridge(p,q,n,hh,w,wet=false,rail=true){
 let v=q.clone().sub(p),len=v.length(),a=atan2(v.x,v.z),f=frame(p,a),d=len/n
 for(let i=0;i<n;i++){
 let l=(i+.5)*d
 arch(f(0,-hh-.46,l),a+pi/2,d+.018,hh,w*.76)
 if(rnd()>.57)ivy(f(w*.4,-.57,l+d*.4),a+pi/2)
 if(rnd()>.67)ivy(f(-w*.4,-.57,l-d*.3),a-pi/2)
 }
 if(n>1){
   if(!wet&&n<4){
      const trim=n===2?approach:galleryFoot
      trim({box,beam,lathe,frame,face,polar,trails,vines,watchLight},f,a,len,hh,w)
      if(n===3)undercroft({face,box,beam,frame,polar,trails,vines},f,a,len,hh,w)
   }else{
      ballast(f,a,len,hh,w,n)
      conduit({box,beam,lathe,trails,leaf,vines},f,a,len,n,w,hh,wet)
   }
 }
 box(f(0,-.31,len*.5),w,.62,len+.06,cream,a,1)
 if(!wet)path(f(0,0,len*.5),w-.48,len+.6,a)
 const tuck=P=>{
   if(wet||abs(hypot(P.x,P.z)-circuit)>.2)return 0
   let a=atan2(P.x,P.z)
   return diff(a,Math.round(a/D)*D)<.031?4.734:0
 }
 const start=tuck(p),finish=len-tuck(q),run=finish-start,middle=(start+finish)*.5
 if(rail&&run>.36)for(let t of [-1,1]){
 let o=f(t*(w*.5-.22),.27,middle)
 box(o,.46,.6,run+.18,stoneC,a)
 box(f(t*(w*.5-.22),.61,middle),.57,.15,run+.16,cream,a,1)
 solid(f(t*(w*.5-.22),0,middle),.44,run,.7,a)
 }
 if(wet)channel(f(0,.09,len*.5),w-.9,len+.05,a)
}
function outer(){
 for(let i=1;i<=11;i++){
 let a=D*i,p=polar(circuit,a,4),q=polar(circuit,a+D,4)
 if(i!=11){
 // curve in two sections
 let mid=polar(circuit,a+D*.5,4)
 bridge(p,mid,3,25.8,4.67);bridge(mid,q,3,25.8,4.67)
 }
 let wet=i%2==0,y=wet?16:4
 outpost(i,{box,beam,frame,face,polar,lathe,ring,disk,solid,watchLight,vines,trails,leaf})
 if(i===11||i===1){
    const resume=seed
    fracture({polar,bridge,frame,box,beam,lathe,path,solid,trails,vines,leaf},i,a,i===11?1:-1,i===11?15.33:34.76,i===11?1:3)
    seed=resume
 }
 if(wet){
 let gate=frame(polar(circuit-1,a,4),a)
 arch(gate(0,0,0),a+pi*.5,6.34,10.8,3.38,ochre,0,1)
 const throat=spillway(gate,a,lipRadius-circuit+1,{face,box,beam,lathe,polar,leaf,trails})
 bridge(polar(68,a,16),polar(circuit-4.1,a,16),8,24.991,3.78,true)
 channel(gate(0,12.09,throat.mid),2.88,throat.run,a)
 waterfall(lipRadius,a,16.09,-60,2.88)
 }else{
 bridge(polar(86,a,y),p,2,21.6,5.36)
 }
 if(i==3||i==8||i==10){bridge(p,polar(i===3?147.73:151.3,a,4),1,15,3.8)}
 end()
 }
}
const homes=[],streets=[]
const cottageLight=(...args)=>opening({frame,face,box,B},...args)
function finials(f,a,w,d,h,peak){
 const held=seed
 let shutter=pick([0x6ba08a,0x54828f,0xb7674f,0x9b8254,0x5c8773])
 for(let t of [-1,1]){
   let z=t*(d*.5+.097)
   for(let q of [-1,1]){
     beam(f(0,peak-.057,z+t*.16),f(q*(w*.5+.27),h-.074,z+t*.16),.105,.14,0x81513d,4)
     let x=q*w*.31
     for(let k of [.67,2.5,4.33]){
       if(k+1.55>h)continue
       if((k<2&&w>3.24)||k>2&&k<4&&h>=4.9||k>4&&w>4.31){
          for(let j of [-1,1]){
            const side=x+.385*j,sy=k+.421
            box(f(side,sy,z),.187,.907,.085,shutter,a,5.6)
            for(let t2 of [-1,1])box(f(side,sy+.318*t2,z+t*.052),.201,.037,.029,0x855e44,a,5.6)
          }
       }
       if(rnd()>.54){
         box(f(x,k-.04,z+t*.115),.82,.187,.3,0x9d5c42,a,4)
         fieldBeds.push([f(x,k+.04,z+t*.22),.21,a+(t<0?pi:0)])
       }
     }
   }
   box(f(0,2.223,z+t*.141),1.413,.096,.603,0xab6545,a,5.6)
   box(f(0,2.249,z+t*.413),1.48,.107,.083,0xd98d57,a,5.6)
   for(let j of [-1,1])beam(f(j*.491,1.788,z),f(j*.491,2.202,z+t*.371),.061,.062,0xa66d42,5.6)
   let side=t>0?a:a+pi
   if(rnd()>.32)trails.push([f(w*.5*rnd(-.87,.87),h+.1,z+t*.31),side,rnd(1.7,2.7),rnd(1.4,2.71)])
 }
 seed=held
 return shutter
}
function house(a,r,y,R,piers){
 let p=polar(r,a,y),w=rnd(3.1,5.37),d=rnd(3.6,5.2),h=rnd(3.36,7.23),f=frame(p,a),c=pick([0xf6e6c5,0xeacda1,0xebd8ad,0xfff3d2,0xe5d4b8]),roof=pick([0xdc6246,0xe76e49,0xec8860,0xbf5841,0xd99b62,0x5a9390,0xd97552])
 // Pull the façade clear of the round tower behind it and preserve a
 // walking lane along its street side, including after the eaves are fitted.
 w=min(4.795,w)
 let inner=R-8.71,outer=R-1.735
 for(let [u,rad] of piers){
    const x=max(0,abs(R*sin(u-a))-.5*w),z=R*cos(u-a),need=1.07*rad+1.229
    if(z>inner&&x<need)outer=min(outer,z-sqrt(need*need-x*x))
 }
 d=min(d,outer-inner);r=clamp(r,inner+d*.5,outer-d*.5)
 p=polar(r,a,y);f=frame(p,a)
 box(f(0,h*.5,0),w,h,d,c,a,1.21)
 solid(p,w,d,h,a)
 box(f(0,.19,0),w+.12,.38,d+.12,0x92806a,a)
 box(f(0,h-.083,0),w+.29,.205,d+.29,brown,a,5.6)
 let x=w*.5+.29,z=d*.5+.29,peak=h+rnd(1.1,2.26)
 const first=trails.length,firstLeaf=leafCards.length
 const shutter=finials(f,a,w,d,h,peak)
 homes.push({p,a,w,d,h,inner:false,shutter,slot:obstacles.at(-1)})
 pitched({f,a,w,d,h,peak,roof,P,vertex,B,face,box,rgb})
 for(let t of [-1,1]){
 face(f(-w/2,h,t*d/2),f(w/2,h,t*d/2),f(0,peak,t*d/2),null,c,1.21,1,polar(t,a,0))
 for(let j=-1;j<=1;j++){
 let b=j*w*.31
 for(let k=1;k<h-1.24;k+=1.83){
 let door=k==1&&j==0,off=door?0:k-.33,hh=door?1.66:.76,s=door?.91:.46
 cottageLight(f(b,off,t*d/2),a+(t<0?pi:0),s,hh,door?(w>3.867?0x985936:0x48857c):0xc99f6b,door?1:0)
 }
 }
 cottageLight(f(0,h+.112,t*d/2),a+(t<0?pi:0),.343,.316,0xc2955f,2)
 for(let j of [-1,1]){
   cottageLight(f(t*w*.5,h-1.512,j*d*.26),a+t*pi/2,.467,.701,0xbf9a6b)
   if(h>5)cottageLight(f(t*w*.5,.86,j*d*.26),a+t*pi/2,.426,.732,0xba9964)
 }
 }
 if(rnd()>.41){
   box(f(.92,peak-.18,-.74),.54,1.97,.52,cream,a)
   box(f(.92,peak+.714,-.74),.624,.134,.6,0xd39966,a,1)
   box(f(.92,peak+.836,-.74),.67,.109,.647,0xd9bc8b,a,1)
   box(f(.92,peak+.892,-.74),.43,.022,.397,0x302523,a,4)
 }
 if(rnd()>.54)ivy(f(-w*.45,h,d*.51),a,.47)
 cottage({beam,box,frame,face,cyl,fieldBeds,trails,leafCards},f,a,w,d,h,peak,shutter,first,firstLeaf)
}
function stairway(a,r,y,y2,l){
 let rise=y2-y,N=ceil(rise/.26),f=frame(polar(r,a,y),a),W=4.7
 stairs.push({a,r,y,l,rise,W,N})
 for(let j=0;j<N;j++){
 let h=(j+1)*rise/N
 box(f(0,h/2,(N-j-.5)*l/N),W,h,l/N+.014,cream,a,1)
 }
 for(let s of [-1,1]){
 beam(f(s*W/2,rise+.32,0),f(s*W/2,.32,l),.38,.6,ochre)
 beam(f(s*W/2,rise+.64,0),f(s*W/2,.64,l),.44,.14,ivory,1)
 }
}
const turretBases=[]
function city(){
 const innerRow=[]
 for(let [r,y,bot] of [[87,4,-11],[68,17,4],[51,30,17]]){
 let p=P(0,y,0),n=144,h=y-bot
 lathe(p,[[r-.3,-h,.65],[r,-h+.64,.7],[r,-.53,1],[r-.25,0,.98]],stoneC,0,n)
 disk(p,r,0xf4dfb7,1,n)
 ring(P(0,bot,0),r,.84,.62,ochre,1,n)
 ring(P(0,y-1,0),r,.61,.67,cream,1,n)
 ring(P(0,y-.41,0),r-.2,1.5,.42,lightStone,1,n)
 let count=r==87?24:r==68?20:16,piers=[]
 for(let i=0;i<count;i++){
 let a=TAU*(i+.45)/count
 if(!away(a,routes,r,4.2)||!away(a,wetLots,r,4.5))continue
 let rad=rnd(2.12,3.4),th=h+rnd(1.5,4.22)
 if(r==68)for(let i=1;i<=5;i++){
    const angle=i*pi/3
    if(diff(a,angle)*r<rad+2.92)a=angle+(a>angle?1:-1)*(rad+2.92)/r
 }
 piers.push([a,rad]);turretBases.push([polar(r,a,bot),rad]);tower(polar(r,a,bot),rad,th,rnd()>.22?1:0)
 solid(polar(r,a,y-.5),rad*1.72,rad*1.72,6,a)
 }
 for(let j=0;j<n;j++){
 let a=TAU*(j+.5)/n,w=TAU*r/n
 if(!away(a,wetLots,r,3.17)||!away(a,routes,r,3.5))continue
 if(!away(a,waterAngles,r,3.17))a+=TAU/n*(r===87?1:r===68?2:2.821)
 if(rnd()<.92)box(polar(r-.47,a,y+.28),w+.05,.73,.65,cream,a,1)
 if(rnd()<.29)ivy(polar(r+.17,a,y-.08),a,rnd(.56,1.47))
 rnd();rnd()
 }
 ramparts({r,y,base:bot,piers,routes,waterAngles,polar,frame,box,face,beam,trails,B})
 if(r>51){
 for(let i=0;i<floor(TAU*(r-6)/5.78);i++){
 let a=i*5.78/(r-6)
 if(!away(a,routes,r-8,5)||!away(a,wetLots,r-8,5.6)||!away(a,[2*D,4*D,6*D,8*D,10*D],r-8,4.86))continue
 if(!away(a,waterAngles,r-8,5.38))a=waterAngles[4]-5.38/(r-8)
 if(rnd()<.85)house(a,r-rnd(4.43,6.34),y,r,piers)
 else shrub(polar(r-5,a,y),rnd(1.65,3.14),true)
 }
 const detailSeed=seed
 for(let i=0;i<ceil((r-14)*.67);i++){
 let a=i*TAU/ceil((r-14)*.67)+.047
 if(!away(a,routes,r-14,5.3)||!away(a,wetLots,r-14,5.91)||!away(a,[2*D,4*D,6*D,8*D,10*D],r-14,5.6))continue
 let p=polar(r-13.34,a,y)
 if(rnd()>.27){
 let h=rnd(3.61,6.71),w=rnd(3.2,4.4)
 let c=pick([0xd1ad7c,0xe1cead,0xcebd9c])
 solid(p,w,3.31,h,a)
 innerRow.push({p,w,h,a,r:r-13.34,c,slot:obstacles.at(-1)})
 }else shrub(p,rnd(2.5,3.4),true)
 }
 seed=detailSeed
 for(let i=0;i<105;i++){
 let a=rnd(0,TAU),rr=r-(rnd()<.47?2:14)
 if(away(a,routes,rr,4.32)&&away(a,wetLots,rr,3.42)){
   if(!away(a,waterAngles,rr,3.56))a=waterAngles[4]-3.65/rr
   shrub(polar(rr,a,y),rnd(.79,2.37),rnd()<.27)
 }
 }
 }
 end()
 }
 // Once the next wall is laid out, tuck the short row of stone houses
 // into its available bays. Never set a window inside a buttress.
 for(let lot of innerRow){
    const {w,h,r,c,slot}=lot
    const y=lot.p.y
    let rank=-1e4,a=lot.a,p=lot.p
    for(let j=0;j<53;j++)for(let v of [0,.362,.723,.94]){
       const shift=ceil(j/2)*.192*(j%2?1:-1)
       const b=lot.a+shift/r,L=r+v
       let gap=min(1.01,...turretBases.filter(([t])=>t.y===y).map(([t,rad])=>{
          let z=t.z*cos(b)+t.x*sin(b),x=t.x*cos(b)-t.z*sin(b)
          return hypot(max(0,abs(x)-w/2),max(0,abs(z-L)-1.655))-rad*1.07
       }))
       for(let q of innerRow)if(q!==lot&&q.p.y===y)gap=min(gap,diff(q.a,b)*r-(q.w+w)*.5-.49)
       for(let u of routes)gap=min(gap,diff(b,u)*(r-1.71)-w*.5-3.07)
       for(let u of waterAngles)gap=min(gap,diff(b,u)*(r-1.71)-w*.5-3.23)
       for(let i=1;i<=5;i++)gap=min(gap,diff(b,i*pi/3)*(r-1.71)-w*.5-2.2)
       const score=gap*9.-.641*abs(shift)-.912*v
       if(score>rank){rank=score;a=b;p=polar(L,b,y)}
    }
    lot.a=a;lot.p=slot.p=p;slot.c=cos(a);slot.s=sin(a)
    const f=frame(p,a)
    box(f(0,h/2,0),w,h,3.31,c,a,0)
    box(f(0,h,0),w+.38,.42,3.77,cream,a,1)
    rowHouse({f,p,w,h,a,beam,box,face,fieldBeds,vertex,P,rgb,B,pitched,cottageLight,trails})
    homes.push({p,a,w,d:3.31,h,inner:true,slot})
    for(let j of [-1,0,1]){
       cottageLight(f(j*.98,h-1.73,1.657),a,.38,.76,0x91724e)
       cottageLight(f(j*.98,.53,1.657),a,.46,.899,0x86664d)
    }
 }
 end()
 for(let a of routes){
 stairway(a,68,4,17,14.8);stairway(a,51,17,30,14.9)
 let f=frame(polar(85.7,a,4),a)
 arch(f(0,0,0),a,8.09,7.92,2.2,ochre,0,true)
 const agedSeed=seed
 gatehouse({frame,face,beam,box,leaf,trails,polar},f,a)
 seed=agedSeed
 for(let t of [-1,1]){
   let p=f(4.21*t,-.42,0)
   turretBases.push([p,1.19]);tower(p,1.19,8.87)
 }
 }
 springHeads({polar,frame,face,box,beam,channel,solid,windowAt,cyl,waterAngles})
 for(let a of waterAngles){
 for(let [r,y,low,l] of [[51,30,17,17],[68,17,4,19],[87,4,-86,0]]){
 waterfall(r+.135,a,y+.45,low+.21,4.49)
 if(l){
 let f=frame(polar(r+l*.5,a,low+.32),a)
 box(f(0,-.12,0),5.32,.27,l,0x34676c,a,4)
 channel(f(0,.13,-.018),4.52,l+.383,a)
 let fb=frame(polar(r==51?57.54:76.8,a,low),a)
 box(fb(0,.67,0),5.11,.23,2.69,cream,a,1)
 for(let t of [-1,1]){
 for(let j=0;j<4;j++)box(fb(t*(2.71+j*.53),.098*(4-j),0),.55,.196*(4-j),2.68,cream,a,1)
 box(fb(0,.91,t*1.31),5.25,.39,.18,cream,a,1)
 }
 for(let s of [-1,1])box(f(2.44*s,.06,0),.42,.36,l,cream,a,1)
 }
 }
 }
 end()
}


// One placement shared by the Blender meshes, stair landings, planted
// approaches, lanterns and the collision volumes below the colonnade.
const shrines=[[15.14,22.86,.312,1],[30,-20,2.14,.76],[-21,-23,-1.2,.69]]
function detailGarden(){
 const keep=seed
 for(let [r,a,sz] of [[41,.32,1.31],[40,.79,1.54],[41,-.25,1.16],[34,-.3,1.74],[35,.21,1.19],[43,1.81,2.31],[40,-1.21,2.2],[33,2.4,2.61]]){
 let p=polar(r,a,30.12)
 fieldBeds.push([p.clone().add(P(0,.12,0)),sz]);cornices.push({p,r:sz+.082})
 ring(p,sz,.16,.22,ivory,1,18)
 disk(p.clone().add(P(0,.16,0)),sz,0x7f9b3a,3,18)
 // Preserve the original architectural placement stream.
 for(let j=0;j<84*5;j++)rnd()
 }
 for(let [x,z,a,s] of shrines){
 let f=frame(P(x,30.08,z),a)
 for(let side of [-1,1]){
 for(let j=0;j<3;j++){
 let d=f(side*5.6*s,0,(8+j*1.3)*s)
 shrub(d,s*rnd(.63,1.04))
 }
 ivy(f(side*6*s,8.6*s,5.8*s),a,.62*s)
 }
 for(let j=0;j<5;j++)shrub(f(rnd(-5,5)*s,8.78*s,4.5*s),.68*s)
 }
 for(let j=0;j<60;j++){
 let a=rnd(0,TAU),r=rnd(14,23)
 shrub(polar(r,a,30.15),rnd(.6,1.56))
 }
 seed=keep
}
function garden(){
 // Keep the orchard and temple approaches independent of alterations to the ring.
 seed=1381461465
 detailGarden()
 let center=P(0,30,0)
 disk(P(0,30.034,0),50.061,0xe9e8be,3,144)
 for(let r of [21,38.9,47])ring(P(0,30.009,0),r,r==38.9?3.83:2.15,.084,cream,1,100)
 for(let i=0;i<12;i++){
 let a=i*D
 box(polar(35,a,30.06),i%2?3.18:2.3,.107,29.22,cream,a,1)
 }
 // Splay each stone path to meet the wider stairs. The bottom of the
 // threshold is mortised into the retaining wall so no turf shows through.
 for(let a of routes){
    const f=frame(P(0,30,0),a)
    const profile=[[49.562,1.59],[49.706,1.624],[50.186,2.066],[50.298,2.117],[50.923,2.117]]
    for(let i=1;i<profile.length;i++){
       let [u,x]=profile[i-1],[v,b]=profile[i],h=.106
       face(f(-b,h,v),f(b,h,v),f(x,h,u),f(-x,h,u),cream,1)
       face(f(x,h,u),f(b,h,v),f(b,0,v),f(x,0,u),cream,1,.874)
       face(f(-x,h,u),f(-x,0,u),f(-b,0,v),f(-b,h,v),cream,1,.874)
       if(i===profile.length-1)face(f(-b,h,v),f(-b,0,v),f(b,0,v),f(b,h,v),cream,1,.879)
    }
 }
 for(let i=0;i<170;i++){
 let a=rnd(0,TAU),r=pick([36,42,45.19,48.89])
 if(!away(a,routes,r,3)||!away(a,wetLots,r,2.5))continue
 if(rnd()>.69)shrub(polar(r,a,30.12),rnd(.6,2.22),r>44&&rnd()<.65)
 else{
 fieldBeds.push([polar(r,a,30.05),.92])
 for(let j=0;j<93;j++)rnd()
 }
 }
 for(let [x,z,r] of [[-24,24,7.33],[34,-6,5.5],[1,41,3.3],[-32,-13,4.8]]){
 basins.push({x,z,r})
 let p=P(x,30.04,z)
 end();springCourt({x,z,r,blocks,fountainShapes,geom})
 disk(p.clone().add(P(0,.33,0)),r,0x3c7e8b,4)
 pool(x,z,r,30.49)
 for(let j=0;j<19;j++){
 let pp=polar(rnd(r*.53,r*.94),rnd(0,TAU),30.56).add(P(x,0,z))
 lilies.push({p:pp,size:rnd(.16,.39),flower:j%4===0})
 rnd()
 }
 }
 for(let [x,z,a,s] of shrines){
 let p=P(x,30.08,z)
 sculpt('temple',p,a,s);sanctuary(p,a,s)
 solid(frame(p,a)(0,0,-.6*s),13.38*s,11.7*s,17*s,a)
 solid(frame(p,a)(0,0,5.49*s),4.25*s,.54*s,6.66*s,a)
 for(let t of [-1,1])for(let j=0;j<3;j++)solid(frame(p,a)(t*(1.15+j*2.24)*s,0,8*s),1.02*s,1.03*s,6*s,a)
 porticos.push({p,c:cos(a),s:sin(a),scale:s})
 }
 for(let [x,z,a,n] of arcades){
 let f=frame(P(x,30.12,z),a)
 for(let j=0;j<n;j++){
 let t=(j-(n-1)/2)*4.18
 arch(f(t,0,0),a,4.18,6.07,1.06,ivory,4,1)
 if(rnd()>.3)ivy(f(t,6,.69),a,.7)
 }
 box(f(0,6.24,0),n*4.18+.55,.38,1.68,ivory,a,1)
 }
 end()
 oldGrowth=oldTree(models.oak,rootGrid,rootKey,blocks,geom)
 U.rootCover={value:oldGrowth.cover}
 seed=3946531503
}
function underside(){
 plating({lathe,face,beam,box,plateFace:(a,b,c,d,pigment,n,x,y,s,t)=>{
    const k=B.ps.length/3
    B.uvs.push([k,x,y],[k+1,s,y],[k+2,s,t],[k+3,x,t])
    face(a,b,c,d,pigment,4.21,1,n)
 }})
 for(let i=0;i<64;i++){
 let a=i*TAU/64
 let c=pick([0x55493c,0x413f38,0x504b42,0x665c48])
 beam(polar(64,a,-20.7),polar(85.5,a,-11.78),3.15,2.78,c)
 beam(polar(64,a,-11.94),polar(86.88,a,-11.65),4.5,2.52,c)
 box(polar(73,a,-12.4),4.67,rnd(3.39,10.6),6.8,c,a)
 bearings({frame,box,beam,face},a,i)

 }
 // Masonry closes the floor between the diagonal supports.
 lathe(P(0,-10,0),[[63,-4.67],[73,-3.47],[82,-2.24],[86.66,-1.75],[87.26,-1.11],[87.37,-.61],[86.55,-.39]],0x594e43,4,144)
 for(let r0 of [71,76,81,85])ring(P(0,-13,0),r0,1.5,2.1,0x5b584c,0,96)
 end()
}
function addTubes(streams,isWater=false){
 for(let {pts,r} of streams){
 let path=new T.CatmullRomCurve3(pts),n=isWater?27:18,g=new T.TubeGeometry(path,n,r,6,false),p=g.attributes.position,nm=g.attributes.normal,base=B.ps.length/3
 for(let i=0;i<p.count;i++){
 let v=P().fromBufferAttribute(p,i),d=P().fromBufferAttribute(nm,i)
 if(!isWater)v.addScaledVector(d,-r*floor(i/7)/n*.96)
 vertex(v,d,rgb(isWater?0xbbf1f6:0xa7886e),isWater?8:2)
 }
 for(let i of g.index.array)B.idx.push(base+i)
 }
 end()
}
function shadowBake(){
 const sun=new T.OrthographicCamera(-144,144,144,-144,1,390)
 sun.position.copy(U.light.value).multiplyScalar(201);sun.lookAt(0,0,0);sun.updateMatrixWorld()
 U.sunMatrix.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
 let rt=new T.WebGLRenderTarget(shadowSize,shadowSize,{depthTexture:new T.DepthTexture(shadowSize,shadowSize,T.UnsignedIntType)})
 scene.overrideMaterial=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 renderer.setRenderTarget(rt);renderer.render(scene,sun);renderer.setRenderTarget(null)
 scene.overrideMaterial=null;U.shade.value=rt.depthTexture
 showDetail=grow({add,geom,shader,paintGL,oldGrowth,sun,renderer,U,stock,models,verdure,frame,shrines})
}
function channel(p,w,d,a){
 let f=frame(p,a)
 liquid.push([[f(-w/2,0,-d/2),f(w/2,0,-d/2),f(w/2,0,d/2),f(-w/2,0,d/2)],[0,0,w,0,w,d,0,d],0,[w,d,0]])
}
function pool(x,z,r,y){
 const p=P(x,y,z)
 for(let j=0;j<80;j++){
 let a=TAU*j/80,b=TAU*(j+1)/80
 liquid.push([[p,polar(r,a,0).add(p),polar(r,b,0).add(p),p],[0,0,r*sin(a),r*cos(a),r*sin(b),r*cos(b),0,0],-r])
 }
}
function waterfall(r,a,y,end,w){
 falls.push([r,a,y,end,w])
 // Keep the sequence for trees and habitats independent of stream detail.
 for(let j=0,n=(y-end>43?70:40)*3;j<n;j++)rnd()
}
function fluid(){
 fountainWaters({add,geom,basins,shader,paintGL})
 cascades({add,scene,geom,shader,paintGL,falls,polar,frame})
 let ps=[],uv=[],reach=[],idx=[]
 for(let [poly,coords,k,scale=[0,0,0]] of liquid){
 let o=ps.length/3
 for(let j=0;j<4;j++){ps.push(...poly[j].toArray());uv.push(coords[j*2],coords[j*2+1],k);reach.push(...scale)}
 idx.push(o,o+1,o+2,o,o+2,o+3)
 }
 add(geom({position:[ps,3],stream:[uv,3],tide:[reach,3]},idx),shader(`attribute vec3 stream,tide;varying vec3 v,pos,reach;uniform float tm;void main(){v=stream;pos=position;reach=tide;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
 paintGL+windGL+pondGL+canalGL+`varying vec3 v,pos,reach;
 void main(){
 if(v.z<-.5){gl_FragColor=vec4(air(poolColor(pos,v.xy,-v.z),pos),1.);return;}
 gl_FragColor=vec4(air(canal(pos,v.xy,reach),pos),1.);
 }`,{transparent:true,depthWrite:true,forceSinglePass:true,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.ZeroFactor})).renderOrder=1
 const pos=[],params=[]
 for(let [p,t,k] of spray){pos.push(...p.toArray());params.push(t,k)}
 for(let i=0;i<282;i++){let p=polar(rnd(8,46),rnd(0,TAU),62);let phase=rnd();if(i<61){pos.push(...p.toArray());params.push(phase,-1)}}
 scene.add(new T.Points(geom({position:[pos,3],params:[params,2]}),shader(`
 attribute vec2 params;varying float t,k;varying vec3 soot;uniform float tm;
 void main(){k=params.y;vec3 p=position;
 t=fract(params.x+tm*(k>0.?.68:.027));
 if(k>0.){p.y+=k*(4.*t*(1.-t));p.x+=k*t*sin(params.x*237.);p.z+=k*t*cos(params.x*93.);}
 else{p.y-=t*32.;p.x+=sin(tm*1.2+t*18.)*.6+t*7.;p.z+=sin(tm+t*3.);}
 soot=p;vec4 eyeP=viewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eyeP;
 gl_PointSize=clamp((k>0.?k: .087)*720.*projectionMatrix[1][1]/max(-eyeP.z,1.),1.,170.);
 }`,`uniform vec3 eye;`+airGL+`varying vec3 soot; varying float t,k;void main(){float d=length(gl_PointCoord-.5);
 if(k>0.)gl_FragColor=vec4(cloudVeil(vec3(.94,1.,1.),soot),(1.-smoothstep(0.,.5,d))*(k>4.?.008:.34)*sin(t*3.14));
 else{if(d>.46)discard;gl_FragColor=vec4(cloudVeil(vec3(1.,.955,.583),soot),sin(t*3.14)*(.87-.74*smoothstep(.22,.48,d)));}
 }`,{transparent:true,depthWrite:false})))
}
let screenScene,screenCam,target
function post(){
 target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 screenScene=new T.Scene();screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 U.img={value:target.texture};U.dep={value:target.depthTexture};U.px={value:new T.Vector2()};U.range={value:new T.Vector2()};U.cameraFrame={value:cam.matrixWorld};U.lens={value:new T.Vector2()}
 add(new T.PlaneGeometry(2,2),shader(`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,`
 uniform sampler2D img,dep;uniform vec2 range,lens;varying vec2 v;
 uniform mat4 cameraFrame;
 uniform vec3 eye,light;
 ${airGL}
 uniform float tm;
 ${sunbreak}
 ${groveLightGL}
 ${movingShadowsGL}
 float depth(vec2 uv){return range.x/(1.-texture2D(dep,uv).x*range.y);}
 float grain(vec2 p){vec3 k=fract(vec3(p.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
 void main(){
 vec4 texel=texture2D(img,v);vec3 c=texel.rgb;
 float z=depth(v);
 vec3 rd=mat3(cameraFrame)*vec3((v*2.-1.)*lens,-1.);
 float opacity=texture2D(airShaft,v).a;
 float veil=opacity<.008?0.:coverage(v,dot(eye+rd*z,normalize(rd)));
 float here=1.-veil;
 vec2 a=vec2(px.x,0.),b=vec2(0.,px.y);
 float l=depth(v-a),r=depth(v+a),u=depth(v+b),d=depth(v-b);
 float delta=max(abs(l+r-2.*z),abs(u+d-2.*z));
 float edge=smoothstep(.003,.024,delta/(z+.35));
 float inner=step(z,min(min(l,r),min(u,d))+.016*z);
 float line=here*mix(.05,1.,texel.a)*edge*mix(.22,1.,inner)*(.417-.205*smoothstep(630.,1120.,z));
 float occlusion=0.;
 float rad=clamp(410./z,1.8,6.);
 for(int i=0;i<6;i++){
   float t=float(i)*2.39996;vec2 off=vec2(cos(t),sin(t))*px*rad*(1.+float(i)*.63);
   float dz=z-depth(v+off);
   occlusion+=smoothstep(.01,.06+z*.001,dz)*(1.-smoothstep(.4,2.8+z*.006,dz));
 }
 c*=1.-.059*occlusion*here;
 // Two material IDs carry the amount of self-shadow over the painted figure.
 float fabric=smoothstep(.002,.007,abs(texel.a-.929));
 float skin=smoothstep(.002,.007,abs(texel.a-.876));
 c=footfall(c,eye+rd*z,here*(.085+.915*skin)*(.52+.48*fabric),z);
 vec3 blur=(texture2D(img,v-a).rgb+texture2D(img,v+a).rgb+texture2D(img,v+b).rgb+texture2D(img,v-b).rgb)*.25;
 c=mix(c,blur,.12*edge);
 c*=1.-line*vec3(.59,.65,.65);
 c+=line*vec3(.054,.041,.031);
 c=groveLight(c,rd,z,grain(gl_FragCoord.xy+13.56));
 c=leafShade(c,eye+rd*z,here,z);
 vec3 mid=textureLod(img,v,3.).rgb;
 vec3 farTint=textureLod(img,v,5.).rgb;
 vec3 glow=max(vec3(0.),mid-.67)*.234+max(vec3(0.),farTint-.66)*.18;
 c+=glow*vec3(.87,.85,.76)*(.12+.88*here*(1.-smoothstep(2020.,2200.,z)));
 // Thin colour in the shade, concentrated ochres at a patch of sun.
 float cold=(1.-smoothstep(.215,.637,c.g))*here;
 float rich=dot(c,vec3(.24,.664,.096));
 c+=here*.041*(c-farTint);
 c=mix(c,c*vec3(.836,.969,1.025)+vec3(.014,.024,.038),cold*.77);
 c+=vec3(.009,.004,-.012)*here*smoothstep(.62,.81,c.r);
 c=mix(c,vec3(rich),-.052*here);
 c=mix(c,mid,.023);
 c=(c-.5)*(1.05+.075*here)+.5;
 c+=vec3(.012,.011,.009);
 vec3 extra=max(c-.865,0.);c=min(c,vec3(.865))+.146*(1.-exp(-extra*7.1));
 c+=(grain(gl_FragCoord.xy)-.5)*.021;
 c*=1.-.044*dot(v-.5,v-.5);
 gl_FragColor=vec4(c,1.);
 }`),screenScene)
 resize()
}
let baseFov=56,frameAspect=1.73,flyGlass=null
// Retina only. Leave HD and smaller viewports at their normal resolution.
// Allow a transient dip (shaders, window focus) without reallocating buffers.
// A slower sustained cadence spends fewer pixels on the high-DPI oversample.
const fullPixels=mobile?921600:2900000,balancedPixels=mobile?540000:2359296
let balanced=false,elapsed=0,measurements=0,late=0,reserve=0,settle=.36
const dense=()=>innerWidth*innerHeight*min(devicePixelRatio,1.65)**2>balancedPixels
function tune(seconds){
 if(!dense()||document.hidden||seconds>.216||seconds<=0){
    elapsed=measurements=late=reserve=0
    return
 }
 if(settle>0){settle-=seconds;return}
 elapsed+=seconds;measurements++;if(seconds>.038)late++
 if(elapsed<1.22)return
 const fps=measurements/elapsed
 const slow=fps<34.5||(fps<39&&late>.142*measurements)
 reserve=fps>54.6&&late<=1?reserve+elapsed:0
 const change=balanced?reserve>22:slow
 elapsed=measurements=late=0
 if(change){
    balanced=!balanced;settle=.92;reserve=0
    resize()
 }
}
function resize(){
 if(!dense())balanced=false
 let w=innerWidth,h=innerHeight,ratio=min(devicePixelRatio,1.65,sqrt((balanced?balancedPixels:fullPixels)/(w*h)))
 renderer.setPixelRatio(ratio);renderer.setSize(w,h)
 cam.aspect=w/h;if(mode=='orbit'){fitAngle();rotate()}cam.updateProjectionMatrix()
 weather.resize(canvas.width,canvas.height,balanced);target.setSize(canvas.width,canvas.height);U.px.value.set(1/canvas.width,1/canvas.height)
}
function render(){
 lightThrough()
 cam.updateMatrixWorld();reveal(cam);swim()
 U.range.value.set(cam.near,1-cam.near/cam.far);U.lens.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
 showDetail(cam);showEdges?.(cam);showGrass(cam,mode);showFlowers(cam);showBorders(cam);motion(U.tm.value,cam);shop?.shadows();weather.draw();renderer.setRenderTarget(target);renderer.render(scene,cam)
 renderer.setRenderTarget(null);renderer.render(screenScene,screenCam)
}
const help=document.querySelector('#help'),tip=document.querySelector('#notice')
const guide=document.querySelector('#guide'),keys=new Set(),pointers=new Map()
const vfly=P(),movementCodes=['KeyA','KeyD','KeyW','KeyS','KeyE','KeyQ']
let timer,mode='orbit',yaw=0,pitch=0,dist=377,focus=P(),levelBank=0
let approachShot=null,lastGesture=-4
function toast(msg,ms=2200){
 if(!help.hidden)return
 tip.textContent=msg
 tip.style.opacity=1
 clearTimeout(timer)
 timer=setTimeout(()=>tip.style.opacity=0,ms)
}
function guideOpen(show){
 help.hidden=!show
 guide.setAttribute('aria-expanded',String(show))
 if(show){keys.clear();tip.style.opacity=0}
}
function orbitClearance(){
 const radius=156.3/max(.01,cos(pitch))
 const height=pitch<0?(101.-focus.y):(88.+focus.y)
 return min(radius,height/max(.01,abs(sin(pitch))))
}
function rotate(){
 if(mode==='flapter')return
 cam.rotation.set(pitch,yaw,levelBank,'YXZ')
 if(mode==='orbit'){
   const r=max(dist,orbitClearance())
   cam.position.copy(focus).add(polar(r*cos(pitch),yaw,-r*sin(pitch)))
 }
 cam.near=mode==='orbit'?max(.12,dist-255):clamp((cam.position.length()-158)*.009,.063,1.75)
 U.haze.value=max(0,(mode==='orbit'?dist:cam.position.length())-146)
 cam.updateProjectionMatrix()
}
function fitAngle(){
 cam.fov=min(105,2*Math.atan(Math.tan(baseFov*deg/2)*max(1,frameAspect/cam.aspect))/deg)
}
function panorama(){
 if(mode==='flapter')craft.handBack()
 tip.style.opacity=0
 approachShot=flyGlass=null
 levelBank=0
 keys.clear()
 vfly.setScalar(0)
 mode='orbit'
 U.inspection.value=1
 focus.set(0,10.759,0)
 pitch=-31.43*deg
 yaw=-12.274*deg
 dist=377
 baseFov=26.974
 frameAspect=1.73
 fitAngle()
 rotate()
}
function freeView(){
 if(mode==='flight')return
 if(mode==='flapter'){
   craft.handBack()
   yaw=cam.rotation.y
   pitch=cam.rotation.x
   levelBank=cam.rotation.z
   air.fit(cam.position,.335)
   toast('已交回巡航，当前为自由视角')
 }else{
   const start=cam.position.length()
   if(cam.fov<63&&start>102){
      const from=cam.fov,half=Math.tan(.5*from*deg),delta=Math.log(Math.tan(32*deg)/half)
      const outer=min(357,start*.788)
      flyGlass={outer,from,half,delta,span:max(1.94*delta,Math.log(outer/49))}
   }
 }
 mode='flight'
 approachShot=null
 vfly.setScalar(0)
 rotate()
}
function takeControl(){
 if(mode==='flapter'){freeView();return}
 const range=cam.position.distanceTo(craft.root.position)
 approachShot={
   position:cam.position.clone(),rotation:cam.quaternion.clone(),fov:cam.fov,
   time:0,duration:lowMotion?0:clamp(.46+range*.004,.55,2.25)
 }
 flyGlass=null
 mode='flapter'
 levelBank=0
 keys.clear()
 vfly.setScalar(0)
 craft.frameCrew()
 yaw=craft.status().bearing
 pitch=0
}
function chase(dt){
 const shot=approachShot
 shot.time+=dt
 const t=shot.duration?min(1,shot.time/shot.duration):1
 const u=T.MathUtils.smootherstep(t,0,1)
 craft.cruise(dt)
 const state=craft.status()
 yaw=state.bearing
 pitch=state.climb
 craft.camera(dt,yaw,pitch)
 const target=cam.position.clone(),rot=cam.quaternion.clone()
 const far=target.distanceTo(shot.position)
 // Approach above the skyline when crossing the tree. For a view inside
 // masonry, blend behind a veil of cloud instead of flying through stone.
 if(shot.mask===undefined){
   const ray=target.clone().sub(shot.position).normalize()
   shot.mask=far>5 && air.beam(shot.position,ray,far,.23)<far-.2
 }
 const screen=document.getElementById('mist')
 if(shot.mask && !lowMotion){
   screen.hidden=false
   screen.style.visibility='visible'
   screen.style.opacity=String(T.MathUtils.smoothstep(1-abs(t*2-1),.05,.87))
 }
 const k=shot.mask?(t<.5?0:1):u
 cam.position.copy(shot.position).lerp(target,k)
 cam.quaternion.copy(shot.rotation).slerp(rot,k)
 cam.fov=T.MathUtils.lerp(shot.fov,cam.fov,k)
 cam.updateProjectionMatrix()
 if(t>=1){
   approachShot=null
   screen.hidden=true
   screen.removeAttribute('style')
   toast('已接管鼓翼机　·　按 G 交回巡航')
 }
}
function travelLens(){
 if(!flyGlass)return
 const {outer,from,half,delta,span}=flyGlass
 const k=T.MathUtils.smoothstep(Math.log(outer/max(1.,cam.position.length())),0,span)
 cam.fov=k<=0?from:2*Math.atan(half*Math.exp(k*delta))/deg
 if(k>=1){cam.fov=64;flyGlass=null}
}
function wake(dt){
 const field=U.downwash.value,p=craft.root.position
 U.pilotSight.value.set(p.x,p.y+.452,p.z,1)
 if(field.w<.004)field.set(p.x,p.y,p.z,0)
 const mix=1-Math.exp(-dt*11.67)
 field.x+=(p.x-field.x)*mix
 field.z+=(p.z-field.z)*mix
 field.y+=(p.y-field.y)*mix
 field.w+=(1-field.w)*(1-Math.exp(-dt*5.17))
 U.stroke.value=craft.phase
}
function turn(dx,dy,side=false){
 const scale=mode==='orbit'?(mobile?.0051:.00371):.00452*clamp(Math.tan(cam.fov*.5*deg),.217,.819)
 if(mode==='flapter'&&side){craft.look(dx*scale,dy*scale);return}
 yaw-=dx*scale
 const edge=mode==='flapter'?1.482:pi*.5-.0001
 pitch=clamp(pitch-dy*scale,-edge,edge)
 rotate()
}
function movement(dt){
 const down=k=>Number(keys.has(k))
 const sx=down('KeyD')-down('KeyA'),sz=down('KeyW')-down('KeyS'),sy=down('KeyE')-down('KeyQ')
 const boost=down('ShiftLeft')||down('ShiftRight')
 if(approachShot)chase(dt)
 else if(mode==='flapter')craft.move(dt,{yaw,pitch,sx,sz,sy,boost})
 else {
   craft.cruise(dt)
   if(mode==='flight'){
     const d=cam.position.length()
     const speed=clamp(10.4+(d-83)*.218,10.4,82)*(boost?2.59:1)*clamp(.36+.43*air.dist(cam.position),.47,1)
     const delta=P(cos(yaw),0,-sin(yaw)).multiplyScalar(sx)
     delta.addScaledVector(cam.getWorldDirection(P()),sz)
     delta.y+=sy
     delta.normalize().multiplyScalar(speed)
     vfly.lerp(delta,1-Math.exp(-(sx||sz||sy?19:27)*dt))
     if(vfly.lengthSq()<.0004)vfly.set(0,0,0)
     levelBank*=Math.exp(-10.26*dt)
     air.move(cam.position,delta.copy(vfly).multiplyScalar(dt))
     travelLens()
     rotate()
   }else if(mobile&&!lowMotion&&!pointers.size&&help.hidden){
     yaw+=dt*.047*T.MathUtils.smoothstep(U.tm.value-lastGesture,3,5)
     rotate()
   }
 }
 if(mode==='flapter')U.haze.value=max(cam.position.length()-146,0)
 hero.ride(dt,U.tm.value,craft)
}
function zoom(delta){
 if(mode==='orbit'){
    const limit=orbitClearance()
    dist=clamp(max(dist,limit)*Math.exp(clamp(delta*.0014,-.34,.34)),limit,740)
    rotate()
 }else if(mode==='flight'){
    air.move(cam.position,cam.getWorldDirection(P()).multiplyScalar(-clamp(delta,-160,160)*clamp(cam.position.length()*.00057,.015,.21)))
    travelLens()
    rotate()
 }else craft.zoom(delta)
}
function controls(){
 guide.onclick=()=>guideOpen(help.hidden)
 document.getElementById('close').onclick=()=>guideOpen(false)
 addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
   if(e.code==='KeyH')return guideOpen(help.hidden)
   if(e.code==='Escape')return guideOpen(false)
   if(e.code==='KeyM')return sound.toggle()
   if(mobile||!help.hidden||approachShot)return
   if(e.code==='KeyR')return panorama()
   if(e.code==='KeyG')return takeControl()
   if(movementCodes.includes(e.code)){
     if(mode==='orbit')freeView()
     if(mode==='flapter')craft.release()
   }
   if(movementCodes.includes(e.code)||e.code==='ShiftLeft'||e.code==='ShiftRight')keys.add(e.code)
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',()=>{keys.clear();pointers.clear();craft.release();vfly.setScalar(0)})
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
   guideOpen(false)
   if(approachShot)return
   if(mode==='flapter'&&e.button!==2)craft.release()
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,side:e.button===2})
   canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   pointers.delete(e.pointerId)
   lastGesture=U.tm.value
   craft.release()
 }
 function span(){
    const [a,b]=pointers.values()
    return max(8,hypot(a.x-b.x,a.y-b.y))
 }
 canvas.onpointermove=e=>{
   const drag=pointers.get(e.pointerId)
   if(!drag||approachShot)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   const before=pointers.size===2?span():0
   drag.x=e.clientX;drag.y=e.clientY
   if(before)zoom(Math.log(before/span())/.0014)
   else if(pointers.size===1)turn(dx,dy,drag.side)
 }
 canvas.onwheel=e=>{
    e.preventDefault()
    if(!approachShot)zoom(e.deltaY*(e.deltaMode===1?16:1))
 }
 if(!mobile)toast('拖动环顾　·　按 G 接管鼓翼机',4200)
}
function local(p,item){
 let x=p.x-item.p.x,z=p.z-item.p.z
 return [x*item.c-z*item.s,x*item.s+z*item.c]
}
// Submit independent shaders together. Track actual link completions on
// drivers with KHR_parallel_shader_compile, yielding to the cover in between.
async function preparePrograms(from,to,caption){
 renderer.setRenderTarget(target)
 const batch=[renderer.compileAsync(scene,cam),weather.compile()]
 renderer.setRenderTarget(null)
 batch.push(renderer.compileAsync(screenScene,screenCam))
 const programs=renderer.info.programs.slice()
 const progress=setInterval(()=>{
   const count=programs.filter(p=>p.isReady()).length
   window.voyage.progress(from+(to-from)*count/programs.length,caption)
 },95)
 try{await Promise.all(batch)}finally{clearInterval(progress)}
}
async function run(){
 // Masonry is the longest shader to link. Queue it on an offscreen
 // target while the network and scene assembly work independently.
 const mat=stoneShader()
 if(renderer.extensions.has('KHR_parallel_shader_compile')){
    const probe=new T.WebGLRenderTarget(1,1)
    const preview=new T.Scene()
    preview.add(new T.Mesh(new T.BufferGeometry(),mat))
    renderer.setRenderTarget(probe)
    renderer.compile(preview,cam)
    renderer.getContext().flush()
    renderer.setRenderTarget(null)
    probe.dispose()
 }
 await load()
 if(renderFailed)return
 await stage(56,'铺开拉普达的街巷')
 start();city();outer()
 await stage(59,'种下云端的大树')
 garden();underside();hanging({blocks,geom,obstacles});addTubes(vines)
 workStreet({homes,streets,obstacles,local,fieldBeds,box,beam,frame,face,cottageLight,end})
 await stage(63,'沿着城墙种下花草')
 stock=landscape({plants,leafCards,obstacles,basins,solid,leafShadows,local,rootGrid,rootKey,blocks,geom})
 stock.espalier=(...args)=>espalier(streets,...args)
 meadowMap=seedMap({U,basins,porticos,fieldBeds,rootGrid,rootKey,stock,obstacles})
 const porcelain=fountainFinish(shader,paintGL)
 const trunk=shader(`attribute vec4 ink;varying vec2 barkUV;varying float contact;varying vec3 p,n;
 void main(){barkUV=uv;contact=ink.x;p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 paintGL+barkGL+`varying vec2 barkUV;varying float contact;varying vec3 p,n;
 void main(){gl_FragColor=vec4(air(heartwood(barkUV,p,normalize(n),contact),p),.716);}`)
 for(let g of blocks){let mesh=add(g,g===oldGrowth.wood?trunk:fountainShapes.has(g)?porcelain:mat);if(fountainShapes.has(g))fountains.push(mesh)}
 await stage(67,'让阳光穿过树梢')
 shadowBake()
 await stage(72,'汇聚云海')
 lightThrough=penumbra({renderer,U,shader,add,paintGL,basins});weather=atmosphere(renderer,scene,cam,U)
 shop=workshop({renderer,cam,add,U,shader,paintGL,glaze:models.glaze})
 post()
 const edges=verges({stairs,obstacles,stock,floors,waterAngles,U,shader,add,paintGL,fieldBeds})
 const espalierFruits=streetGardens({streets,shader,paintGL,add})
 showBorders=c=>{edges(c);espalierFruits(c)}
 panorama();showBorders(cam)
 await stage(73,'铺开花园的色彩')
 const reflected=scene.children.length
 seed=3506442501;tendGarden();showGrass=growGrass({meadowMap,U,shader,add,paintGL})
 showEdges=pathEdges({add,geom,shader,paintGL,stock,fieldBeds,basins,U,air})
 showFlowers=wildflowers({meadowMap,patches,fieldBeds,basins,shader,add,paintGL})
 await stage(74,'唤醒锦鲤和飞鸟')
 pollen({scene,U,geom,shader,paintGL});swim=fishpond({renderer,cam,U,geom,shader,paintGL});fluid();lilyPads({lilies,basins,add,geom,shader,paintGL});motion=wingbeats({basins,add,geom,shader,paintGL});
 await stage(75,'巴鲁和希达准备登机')
 keepers=gardeners({shop,cam,air})
 craft=ornithopter({shop,cam,air})
 hero=traveler({shop,cam})
 sound=orchestra(track)
 await stage(76,'让阳光落在城市里')
 await preparePrograms(76,86,'让阳光落在城市里')
 await stage(86,'映出池边的天空')
 // Exclude the pond itself, wind-blown details and the flying crew from
 // static reflections. Restore their individual visibility before rendering.
 const excluded=scene.children.slice(reflected).filter(o=>o.visible)
 for(const o of excluded)o.visible=false
 await mirrors({stage,mobile,renderer,U,basins,cam,scene,weather,fountains,showDetail})
 for(const o of excluded)o.visible=true
 resize()
 reveal=districtVisibility(scene,blocks)
 await stage(92,'点亮花园里的光影')
 // Warm up the near garden, both passengers and the wide city before entry.
 mode='flight'
 cam.position.set(-9,31.63,44)
 cam.fov=66
 yaw=-Math.atan2(11,36)
 pitch=.084
 U.inspection.value=0
 rotate()
 keepers.tick(0,0,cam)
 movement(0);wake(0)
 render()
 await stage(95,'展开鼓翼机的翅膀')
 const pose=craft.status()
 craft.camera(0,pose.bearing,pose.climb)
 hero.ride(0,0,craft)
 render()
 await stage(98,'拨开最后一层云')
 panorama()
 resize()
 movement(0)
 keepers.tick(0,0,cam)
 render()
 if(renderer.getContext().isContextLost())lostContext()
 if(renderFailed)return
 let now=0,time=0
 function loop(t){
    if(renderFailed)return
    const step=now?(t-now)*.001:0
    const dt=clamp(step,0,.068)
    now=t
    time+=dt
    U.tm.value=time
    tune(step)
    movement(dt)
    wake(dt)
    keepers.tick(dt,time,mode==='flapter'?craft.root:cam)
    sound.tick({dt,t:time,mode,cam,craft,keepers,basins,falls})
    U.inspection.value=T.MathUtils.lerp(U.inspection.value,mode==='orbit'?1:0,1-Math.exp(-dt*5.2))
    render()
    requestAnimationFrame(loop)
 }
 addEventListener('resize',resize)
 document.addEventListener('visibilitychange',()=>{now=0})
 await window.voyage.ready(()=>{
    sound.start()
    requestAnimationFrame(loop)
 },controls)
}
run().catch(e=>{
 console.error(e)
 showRenderFailure('场景载入未完成，请检查网络或换用支持 WebGL 2 的新版浏览器。')
})

// Botanical layers are laid out in world space and carry their own wind phases.
const trails=[],fieldBeds=[],leafShadows=[],patches=[],cornices=[]
function tendGarden(){
 const keep=seed,ps=[],params=[],uv=[],ink=[],indices=[]
 function stem(base,ang,w,h,id,drape=false,tilt=0,arc=0){
  const f=frame(base,ang),k=rnd(.87,1.12),rev=rnd()>.5,phase=rnd(0,6.28)
  if(drape&&base.y>4.&&base.y<31.46){
    let r=hypot(base.x,base.z)
    if(r>49.3&&r<89.6){
      for(let route of routes){
        let forward=base.x*sin(route)+base.z*cos(route)
        if(forward<49||forward>89)continue
        let roadY=forward>68?4+13*clamp((82.8-forward)/14.8,0,1):17+13*clamp((65.9-forward)/14.9,0,1)
        let gap=abs(base.x*cos(route)-base.z*sin(route))-1.69
        if(base.y-h<roadY+2.82&&base.y>roadY+.17&&gap<.65*w){
          if(gap<.38)return
          w=min(w,gap*1.59)
        }
      }
    }
  }
  if(id>=0&&(abs(base.y-4)<.108||abs(base.y-17)<.108))return
  if(id>=0&&base.y>29.83&&base.y<31.26&&hypot(base.x,base.z)<51.6)return
  let i=ps.length/3
  const divisions=drape?(arc?8:5):2,vertical=drape?5:2
  for(let j=0;j<=vertical;j++){
   let t=j/vertical
   for(let l=0;l<=divisions;l++){
    let u=l/divisions
    const s=(u-.5)*w
    let inset=drape?h*.021*sin(t*pi)+.04*sin(phase+t*1.38+u*8.71)*sin(t*pi):tilt*t
    if(drape&&arc)inset-=(1.-cos(s/arc))*arc+.079*arc*t
    let b=f(arc?sin(s/arc)*arc:s,(drape?-1:1)*h*t,inset)
    ps.push(b.x,b.y,b.z)
    let tx=rev?1.-u:u
    if(drape)uv.push(.012+.975*tx,.996-.99*t)
    else uv.push((id%2)*.5+.01+.48*tx,(id>1?.085:.55)+.417*t)
    params.push(t,h,phase,drape?1.:0.)
    ink.push(k,1.-abs(u-.5)*.056)
    if(j<vertical&&l<divisions){let n=i+j*(divisions+1)+l,m=n+divisions+1;indices.push(n,n+1,m,m,n+1,m+1)}
   }
  }
 }
 function sprayAt(p,r,id,num){
  if(p.y>29.83&&p.y<31.26&&hypot(p.x,p.z)<51.6)patches.push([p,r,id,num])
  for(let j=0;j<num;j++){
   let ang=j*2.39,w=rnd(.54,1.07)*min(1.23,r+.4),q=polar(r*.84*sqrt(rnd()),ang,-.02).add(p)
   let k=rnd()<.75?id:pick([0,1,2,3])
   if(q.y>30&&q.y<30.23&&abs(hypot(q.x,q.z)-38.9)<2.12)continue
   let b=rnd(-.98,.98)
   stem(q,b,w,w*rnd(.56,.94),k,false,rnd(-.23,.22))
   stem(q,b+1.58,w*.78,w*.523,k,false,rnd(-.2,.2))
  }
 }
 for(let [p,a,w,h,r] of trails)stem(p,a,w,h,-1,true,0,r)
 for(let [p,r] of fieldBeds){
  if(r<.3)continue
  if(hypot(p.x,p.z)>39 && abs(p.x)<4.3)continue
  sprayAt(p,r,pick([0,0,1,2,3]),floor(6+r*r*4))
 }
 for(let j=0;j<86;j++){
   let a=j*2.398,r=pick([23.6,27.5,34.3,35.4,43,44.9])
   if(diff(a,Math.round(a/D)*D)*r<2.56)continue
   let p=polar(r,a,30.04)
   if(basins.some(b=>hypot(b.x-p.x,b.z-p.z)<b.r+1.12))continue
   sprayAt(p,rnd(.46,1.27),pick([0,0,1,2,3]),rnd(3,10))
 }
 for(let [p,r,tree] of leafShadows){
  if(rnd()<.47)continue
  let a=atan2(p.x,p.z),q=polar(r*(tree?.59:.93),a,.006).add(p)
  sprayAt(q,rnd(.3,.66),pick([0,0,1,2,3]),4)
 }
 for(let stair of stairs){
   let {a,r,l,y,rise,W}=stair
   let f=frame(polar(r,a,y),a)
   for(let side of [-1,1]){
     for(let t of [.18,.67,.76])if(rnd()>.27){
       let pt=f(side*(W*.5+.19),.69+(1.-t)*rise,t*l)
       stem(pt,a+side*pi*.5,2.28,2.59,-1,true)
     }
   }
 }
 for(let i=0;i<9;i++){
  let r=89+i*3.43
  let f=frame(polar(r,D,4),D)
  let s=i%3==0?1:-1
  if(i!=3)sprayAt(f(s*1.993,0,0),.24, i%4,3)
  if(i%2==1)stem(f(s*2.27,.78,.45),D-s*pi/2,3.62,1.64,-1,true)
 }
 for(let [x,z,a,s] of shrines){
  let f=frame(P(x,30.11,z),a)
  for(let side of [-1,1]){
   for(let j=0;j<5;j++){
    let p=f(5.48*side*s,0,(10.6+j*.85)*s)
    sprayAt(p,.86*s,j%2?1:0,6)
   }
   stem(f(side*5.4*s,8.94*s,5.98*s),a,3.9*s,3.3*s,-1,true)
   stem(f(7.08*s*side,8.95*s,1*s),a+side*pi*.5,4.8*s,4.1*s,-1,true)
  }
 }
 const mesh=geom({position:[ps,3],uv:[uv,2],plant:[params,4],tone:[ink,2]},indices)
 let vs=breezeGL+`attribute vec4 plant;attribute vec2 tone;uniform float tm;
 varying vec3 vPos; varying vec2 v;varying vec4 info;
 void main(){
 vec3 p=position;
 float t=plant.x,phase=plant.z;
 float gust=sin(1.81*tm+p.x*.48+p.z*.42+.22*phase)+sin(.72*tm+p.x*.3);
 float sway=mix(.064,.011,plant.w)*t*t*plant.y;
 float impulse=breath(position.xz,tm-.271*t);
 p.x+=sway*((.427+impulse)*gust+2.65*impulse);
 p.z+=sway*((.58+impulse)*cos(tm+phase)+2.48*impulse);
 vec3 wash=wingAir(position-vec3(0.,plant.y*t,0.));
 p.xz+=wash.xy*t*t*plant.y*mix(.531,.116,plant.w);
 p.y-=wash.z*t*t*plant.y*.212*(1.-plant.w);
 vPos=p;v=uv;info=vec4(plant.w,tone,plant.x);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`
 let fs=paintGL+`
 uniform sampler2D flowers,trails;
 varying vec3 vPos; varying vec2 v;varying vec4 info;
 void main(){
 vec4 t=info.x>.5?texture2D(trails,v):texture2D(flowers,v);
 if(t.a<.28)discard;
 float sun=castShadow(vPos+light*.135);
 float side=info.x>.5?1.-info.w:info.w;
 vec3 c=t.rgb*info.y*info.z;
 if(info.x<.5 && info.w<.12 && t.a<.64)discard;
 c*=mix(vec3(.57,.767,.845),vec3(1.03,1.02,.937),sun);
 c*=.74+.34*smoothstep(0.,.63,side);
 c+=vec3(.018,.043,.069)*(1.-sun);
 gl_FragColor=vec4(air(c,vPos),1.);
 }`
 const mat=shader(vs,fs)
 add(mesh,mat)
 // Soft contact shading, especially below shrubs whose outer leaves move.
 let pts=[],coord=[],idx=[]
 function spot(p,w,h,opacity){
   let i=pts.length/3
   for(let [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    pts.push(p.x+x*w,p.y+.018,p.z+y*h);coord.push(x,y,opacity)
   }
   idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 for(let [p,r,tree] of leafShadows){
   let y=p.y>30?30.055:p.y
   let d=tree?r*.67:r*.14
   spot(P(p.x-d,y,p.z-d*.64),r*1.7,r*1.48,tree?.41:.42)
 }
 for(let [p,r] of fieldBeds)if(r>.35)spot(p,r*1.4,r*1.29,.27)
 let shadow=add(geom({position:[pts,3],coord:[coord,3]},idx),shader(`attribute vec3 coord;varying vec3 v;void main(){v=coord;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 `varying vec3 v;void main(){gl_FragColor=vec4(.075,.234,.239,(1.-smoothstep(.13,1.,length(v.xy)))*v.z);}`,
 {transparent:true,depthWrite:false,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-.52,polygonOffsetUnits:-.61}))
 shadow.renderOrder=2
 seed=keep
}




function sanctuary(p,a,s){
 const f=(x,y,z)=>frame(p,a)(x*s,y*s,z*s)
 const plaster=0xfff4dc,metal=0xc79d56
 entry({f,a,s,box,face,beam})
 function lancet(p,a,w,h,small){
  const f=frame(p,a)
  windowAt(p,a,w,h,small?0x365563:0x38566a)
  let rr=w*.5
  let archPt=(j,r,z)=>f(cos(j*pi/12)*r,h+r*sin(j*pi/12),z)
  for(let i=0;i<12;i++){
   face(archPt(i,rr,.02),archPt(i,rr*1.24,.02),archPt(i+1,rr*1.24,.02),archPt(i+1,rr,.02),plaster,1,i%2==0?.93:1)
  }
  for(let i of [-1,1]){
   box(f(i*w*.55,h*.5,.037),w*.13,h,.13*s,plaster,a,1)
   let tint=i>0?0x588694:0x719eaa
   for(let j=0;j<3;j++)box(f(i*w*.232,h*(j+.5)/3,.024),w*.40,.301*h,.026,(i+j)%2?tint:0x496f7b,a,4)
  }
  box(f(0,h*.5,.047),w*.051,h,.044,metal,a,4)
  for(let j of [0,1/3,2/3,1])box(f(0,j*h,.048),w,h*.015,.04,metal,a,4)
  for(let i=1;i<6;i++)beam(f(0,h,.039),archPt(i*2,rr,.039),w*.028,w*.032,metal,4)
  box(f(0,-.045,.05),w*1.6,.135*s,.27*s,plaster,a,1)
 }
 for(let sign of [-1,1]){
  for(let i=0;i<5;i++)lancet(f(sign*6.667,3.02,-4.8+i*2.1),a+sign*pi*.5,.87*s,3.6*s,false)
  for(let j=0;j<3;j++){
   let xx=sign*(1.15+j*2.24)
   for(let h of [1.44,6.21,6.39])cyl(f(xx,h,8),s*(h<2?.538:h>6.3?.569:.452),s*.057,metal,4,18)
  }
  box(f(sign*1.966,3.72,5.54),.27*s,5.49*s,.47*s,plaster,a,1)
  const lantern=f(sign*2.64,4.01,5.86)
  lathe(lantern,[[.04,-.54],[.29,-.28],[.29,.43],[.11,.58]],0xffdc7a,7,8,s)
  for(let t of [-.29,.4])cyl(f(sign*2.64,4.01+t,5.86),.33*s,.072*s,0x775331,4,8)
  box(f(sign*2.64,4.82,5.77),.052*s,.78*s,.06*s,brown,a,4)
  box(f(sign*2.64,5.19,5.52),.07*s,.07*s,.76*s,brown,a,4)
 }
 for(let j=0;j<24;j++){
   const t=j*pi/12
   lancet(f(5.085*sin(t),9.76,5.085*cos(t)-.5),t+a,.68*s,1.53*s,true)
 }
 for(let j=0;j<12;j++){
   let t=j*pi/6
   const ornament=(r,t,z)=>f(r*sin(t),8.39+r*cos(t),z)
   face(ornament(.24,t,9.2),ornament(.43,t-.21,9.2),ornament(.78,t,9.2),ornament(.43,t+.21,9.2),metal,4)
   face(ornament(0,t,9.21),ornament(.222,t,9.21),ornament(.222,t+pi/6,9.21),null,0x72bcc0,4)
 }
 for(let j=0;j<19;j++)box(f((j-9)*.67,7.15,9.034),.34*s,.21*s,.17*s,plaster,a,1)
}
