import {windowLight} from '../v3/窗光.js'
import {wetStone,moon} from '../v3/天象.js'
import {signalWash} from './门灯.js'
import {sillWash} from '../v3/内景/着地.js'
import {skylights} from './叶隙.js'
import {site} from './园丁.js'
import {compass,foot} from './停机坪.js'
import {woodTexture} from './根影.js'
import {planTexture} from './静光.js'
import {fansTexture} from './叶笔.js'
import {crownBreeze} from './梢叶.js'
import {skyField} from './日冠.js'
import * as T from 'three'
import {chime,swayAxis} from './旧渡.js'
import {rng} from './造型.js'
import {poolEdgeGLSL} from './水波.js'

// A seam-free stack of painted washes. Generated in the browser, never fetched.
export function fieldTexture(){
 const R=rng(21702),n=256,bytes=new Uint8Array(n*n*4)
 const fields=[]
 for(let m of [4,8,16,32,64,128,256]){
   const a=new Float32Array(m*m)
   for(let k=0;k<a.length;k++)a[k]=R()
   function noise(i,j){
     const x=i*m/n,y=j*m/n,p=Math.floor(x),q=Math.floor(y),X=(p+1)%m,Y=(q+1)%m
     let t=x-p,u=y-q
     t=t*t*(3-2*t);u=u*u*(3-2*u)
     return (1-u)*((1-t)*a[q*m+p]+t*a[q*m+X])+u*((1-t)*a[Y*m+p]+t*a[Y*m+X])
   }
   fields.push(noise)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=(y*n+x)*4
   const a=fields.map(f=>f(x,y))
   bytes[i]=(a[0]*.54+a[1]*.255+a[2]*.11+a[3]*.06+a[4]*.035)*255
   bytes[i+1]=(.46*a[2]+.22*a[3]+.16*a[4]+.10*a[5]+.06*a[6])*255
   bytes[i+2]=(.42*a[4]+.24*a[5]+.34*a[6])*255
   bytes[i+3]=255
 }
 const tex=new T.DataTexture(bytes,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

export async function paintTexture(id,url){
 const t=await new T.TextureLoader().loadAsync(url)
 t.name=id
 t.wrapS=t.wrapT=['bark','tile','stone','meadow','scumble'].includes(id)?T.RepeatWrapping:T.MirroredRepeatWrapping
 t.anisotropy=4
 if(id!=='aerial')t.colorSpace=T.SRGBColorSpace
 return t
}
export async function palettes(pack,onLoad,textures={field:fieldTexture()}){
 const keys=Object.keys(pack)
 let num=0
 await Promise.all(keys.map(async id=>{
    textures[id]=pack[id].isTexture?pack[id]:await paintTexture(id,pack[id])
    onLoad?.(++num/keys.length)
 }))
 return textures
}
const fragment=`
uniform sampler2D uWashes;
${wetStone}
#if defined(PAINT_FIXED)
${sillWash}
#endif
#if defined(PAINT_FIXED) || defined(PAINT_STONE)
${signalWash}
#endif
uniform sampler2D uSward;
uniform sampler2D uPlan;
uniform sampler2D uMirror;
uniform sampler2D uDrowned;
uniform float uTarn, uChannel;
uniform sampler2D uBower;
uniform sampler2D uFan;
uniform highp sampler3D uWood;
uniform mat4 uMirrorView;
uniform float uReflect;
uniform float uKind;
uniform float uTime;
uniform float uHour;
uniform float uShelter;
uniform vec4 uWalker,uGlide,uPendant,uCompanion,uCompanionGlide,uScull,uMateScull;
uniform float uScreen,uLeafVein,uCluster,uWalkstone;
uniform sampler2D uFluidTex,uUnderwaterTex;
uniform vec4 uFluidWindow;
uniform vec2 uScreenPixel;
uniform float uEncoded,uUnderwaterOn;
uniform vec3 uLSole,uRSole,uCompanionL,uCompanionR;
uniform sampler2D uStrideInk;
uniform sampler2D uStudyFeet;
uniform float uStudyOn;
uniform vec4 uSkids,uKeel;
uniform mat4 uStepMatrix,uMateMatrix;
${skylights}
float heelShade(vec3 p,vec3 sole){
  vec3 q=(p-sole)*vec3(1.,.95,1.);
  return exp(-dot(q,q)*6271.)*.32+exp(-dot(q,q)*1762.)*.213;
}
float bootShade(vec3 p,vec3 N,vec4 bodyAt,vec3 bootA,vec3 bootB,float shade,float ink){
   float touch=heelShade(p,bootA)+heelShade(p,bootB);
   vec3 body=bodyAt.xyz-p;
   float height=clamp(body.y,0.,.14);
   vec2 ground=body.xz*.94+(.5*(bootA.xz+bootB.xz)-p.xz)*.06;
   float sky=exp(-dot(ground,ground)/(.00114+.0176*height));
   float rise=(1.-smoothstep(.103,.187,height))*(1.-smoothstep(.009,.056,-body.y));
   touch+=rise*smoothstep(.27,.88,N.y)*((.222+.08*shade)*sky/(1.+8.6*height)+.086*ink*shade);
   if(bodyAt.w>1.){
     float seat=exp(-dot(p.xz-bodyAt.xz,p.xz-bodyAt.xz)*1626.-132.*abs(p.y-bodyAt.y-.039));
     touch=mix(touch,.218*touch+.448*seat,bodyAt.w-1.);
   }
   return touch;
}
float footfall(vec3 p,mat4 grid,float tile){
   vec3 uv=(grid*vec4(p,1.)).xyz;
   if(any(lessThan(uv,vec3(.002)))||any(greaterThan(uv,vec3(.998))))return 0.;
   float s=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 tap=uv.xy+vec2(i,j)*.00236;
      float h=textureLod(uStrideInk,vec2(.5*(tap.x+tile),tap.y),0.).r;
      s+=smoothstep(.0001,.0033,uv.z-h);
   }
   return .111111*s;
}
uniform float uMist;
uniform float uFine;
uniform float uNoPaint;
uniform vec3 uSun;
uniform float uTree;
varying vec3 vWorld;
varying vec2 vInk;
float sat01(float f){return clamp(f,0.,1.);}
vec3 tintAir(vec3 col,float fog){
   return mix(col,mix(vec3(.43,.686,.85),vec3(.73,.54,.699),uHour),min(.76,fog));
}
vec3 washes(vec2 st){return texture2D(uWashes,st).rgb;}
#if defined(PAINT_WATER)
// Sparse strokes of sky between ripples. Each little family stays at a
// world position, turns across the view and blinks at a different rate.
float glint(vec2 p,float a,float len,float beam,float pixel){
   // A broken brushstroke narrows into the highlights at either end.
   // Give distant marks a pixel of coverage without thickening near ones.
   float x=abs(p.x)/(len*(.523+.533*a));
   float width=beam*(1.-.873*smoothstep(.176,1.07,x));
   float d=length(vec2(max(0.,x-1.)*len,p.y));
   float aa=max(.00043,pixel);
   return a*(1.-smoothstep(max(0.,width-aa),width+aa,d))*(1.-.75*smoothstep(.76,1.25,x));
}
float skyMarks(vec2 xz,vec2 right,float chop){
   vec2 s=xz*1.31;
   vec2 tile=floor(s);
   float pixel=length(fwidth(s))*.404;
   vec3 k=fract(vec3(tile.xyx)*vec3(.11369,.13787,.10937));
   k+=dot(k,k.yzx+19.19);k=fract((k.xxy+k.yzz)*k.zyx);
   float strength=smoothstep(.557,.802,k.x)*(1.-smoothstep(.046,.163,pixel));
   if(strength<=0.)return 0.;
   vec2 q=fract(s)-.5-.293*(k.yz-.5);
   float t=uTime*(1.166+.93*k.y)+26.1*k.z;
   float drift=sin(t*.86)*.024;
   vec2 p=vec2(dot(q,right),dot(q,vec2(-right.y,right.x)));
   p+=vec2(drift,.4*drift+.013*(chop-.5));
   float b=.0044+.0048*k.y+min(.016,.62*pixel);
   p.x+=.0055*sin(p.y*86.+t)*cos(p.x*27.+t*.5);
   p.y+=.0023*cos(p.x*29.+t*.7)+p.x*(.082*k.z-.041);
   // A quiet eddy can carry one stroke. A sharper crest breaks into
   // uneven flecks on either side, each with its own length and rhythm.
   vec3 glints=fract(k.yzx*vec3(31.83,23.48,41.57));
   float m=glint(p,.667+.319*sin(t),.033+.062*k.y,b,pixel);
   p.y*=glints.z<.45?-1.:1.;
   float near=glints.x*.114+.041;
   m+=glint(p+vec2(.046+.13*glints.z,near+drift),.52+.424*cos(t+1.),.019+.043*k.z,b*.87,pixel)
          *smoothstep(.14,.43,glints.y);
   m+=glint(p-vec2(.093+.08*k.z,.129-.192*glints.y-drift),.48+.41*cos(t+6.*k.y),.022+.039*glints.x,b*.8,pixel)
          *smoothstep(.28,.67,glints.x);
   m+=glint(p+vec2(.138*k.y,-.152+glints.z*.095),.39+.366*sin(t+1.2),.026,b*.7,pixel)
          *smoothstep(.51,.92,glints.z);
   return strength*min(1.,m);
}
#endif
vec3 surfaceWash(vec3 p,vec3 normal){
   vec3 w=normal*normal;
   return washes(p.xy)*w.z+washes(p.yz+vec2(.117,.694))*w.x+washes(p.xz+vec2(.47,.831))*w.y;
}
${poolEdgeGLSL}
// Normal slope, foam density and signed curvature at the water surface.
vec4 waterMotion(vec3 p,out float trail){
   trail=0.;
   vec2 uv=(p.xz-uFluidWindow.xy)/4.2+.5;
   float d=uFluidWindow.w;
   if(d<=0.||abs(p.y-uFluidWindow.z)>.058||max(abs(uv.x-.5),abs(uv.y-.5))>=.5)return vec4(0.);
   vec2 x=vec2(d,0.),z=x.yx;
   vec4 c=texture2D(uFluidTex,uv);
   trail=c.a;
   float l=texture2D(uFluidTex,uv-x).r,r=texture2D(uFluidTex,uv+x).r;
   float b=texture2D(uFluidTex,uv-z).r,f=texture2D(uFluidTex,uv+z).r;
   float gain=1.+uEncoded;
   return vec4(clamp(vec2(l-r,b-f)*gain*.53,vec2(-.23),vec2(.23)),c.b,(4.*c.r-l-r-b-f)*gain);
}
vec4 waterMotion(vec3 p){
   float unused;
   return waterMotion(p,unused);
}
// F2 - F1 is small where adjacent bubbles share a thin film. Warp the
// two lattices in opposite currents so the cells breathe and break apart.
float filmEdge(vec2 p){
   vec2 cell=floor(p),local=fract(p);
   float first=5.,second=5.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 offset=vec2(float(i),float(j));
      vec3 seed=fract((cell+offset).xyx*vec3(.1031,.103,.0973));
      seed+=dot(seed,seed.yzx+33.33);
      vec2 site=.17+.66*fract((seed.xx+seed.yz)*seed.zy);
      vec2 d=offset+site-local;
      float d2=dot(d,d);
      second=min(second,max(first,d2));
      first=min(first,d2);
   }
   return 1.-smoothstep(.006,.101,second-first);
}
float laceFoam(vec2 p,vec2 slope){
   vec2 st=p*2.61+slope*.12;
   vec3 a=washes(st+uTime*vec2(.049,-.073));
   vec3 b=washes(mat2(.8,.6,-.6,.8)*st*1.79+.19*a.gb+uTime*vec2(-.12,.054));
   float wide=filmEdge(5.6*st+.68*b.gr+uTime*vec2(.24,-.52));
   float fine=filmEdge(11.7*st+.74*a.bg+uTime*vec2(-.42,.58));
   return (.24+.76*max(wide,.72*fine))*smoothstep(.16,.58,.51*a.b+.49*b.r);
}
float readDepth(float a){return uEncoded>.5?exp2(a*9.)-1.:a+(isOrthographic?185.:0.);}
vec3 waterColor(vec3 p,vec2 slope,vec4 flow,vec3 water,float fresnel,float shore,float sunlight,inout float alpha){
   float z=isOrthographic?380.*gl_FragCoord.z:1./gl_FragCoord.w;
   float thickness=mix(.042,.012,shore);
   vec3 color=water;
   if(uUnderwaterOn>.5){
      vec2 uv=gl_FragCoord.xy*uScreenPixel;
      vec4 base=texture2D(uUnderwaterTex,uv);
      float baseZ=readDepth(base.a);
      float strength=smoothstep(.0,.033,baseZ-z)*.087/(1.+.77*z);
      vec2 shift=vec2(viewMatrix[0].x*slope.x+viewMatrix[2].x*slope.y,
                      viewMatrix[0].y*slope.x+viewMatrix[2].y*slope.y);
      vec2 q=uv+strength*shift;
      vec4 refr=texture2D(uUnderwaterTex,q);
      float depth=readDepth(refr.a);
      // At grazing angles the displaced ray can meet the water farther
      // away. Test against both depths, including the texel centre at 75%.
      vec2 dim=vec2(textureSize(uUnderwaterTex,0));
      vec2 delta=((floor(q*dim)+.5)/dim-uv)/uScreenPixel;
      float planeZ=isOrthographic?z:gl_FragCoord.w;
      float other=planeZ+dot(delta,vec2(dFdx(planeZ),dFdy(planeZ)));
      float limitZ=isOrthographic?other:1./max(.0001,other);
      if(depth<=max(z,limitZ)||depth>379.||max(abs(q.x-.5),abs(q.y-.5))>=.5){
         refr=base;depth=baseZ;
      }
      thickness=max(0.,depth-z);
      if(depth>379.||depth<=z){
         thickness=depth>379.?.12:0.;
         if(depth<=z)alpha=0.;
      }else{
         vec3 extinction=mix(vec3(6.42,2.2,1.88),vec3(4.98,3.62,2.41),uHour);
         vec3 transmit=exp(-extinction*min(thickness,.32));
         vec3 jade=mix(vec3(.042,.491,.477),vec3(.23,.325,.43),uHour);
         vec3 bed=mix(jade,refr.rgb,transmit);
         bed+=vec3(.54,.72,.51)*max(0.,flow.w)*sunlight;
         color=mix(bed,water,.097+.86*fresnel);
         alpha=smoothstep(.0,.015,thickness);
      }
   }else{
      alpha*=mix(.78,1.,smoothstep(.0,.035,thickness));
   }
   float margin=1.-smoothstep(.004,.027,thickness);
   float spring=1.-smoothstep(.026,.158,length(p.xz-vec2(20.2,-16.669)));
   float supply=.47*margin+.16*shore+.93*flow.z+.92*spring;
   float foam=supply>.001?min(.94,supply*laceFoam(p.xz,slope)):0.;
   color+=mix(vec3(.89,.985,1.),vec3(1.,.68,.32),uHour)*sunlight*max(0.,flow.w)*.52;
   alpha=max(alpha,foam*.84);
   return mix(color,mix(vec3(.86,.99,1.),vec3(1.,.846,.667),uHour),foam);
}
#ifdef USE_MAP
// A fused root has no single cylindrical unwrap. Use its swept grain on
// top and intersecting strokes on the two flanks. The same projections
// at both painting scales keep the short bark fissures on the surface.
vec4 barkPaint(vec2 tile, vec2 warp, vec3 n){
   vec2 uv=vec2(vInk.x+24.,vInk.y);
   float edge=(vWorld.y-32.)*.566+.036*sin(4.12*uv.y-.71*uv.x)+.087*uv.y;
   vec2 side=vec2(edge+.02*sin(5.26*vWorld.z),.69*uv.y+.134*(vWorld.z-7.)-.058*uv.x);
   vec2 end=vec2(edge+.028*sin(4.11*vWorld.x-1.73*vWorld.z),.822*uv.x+.152*uv.y);
   vec3 weight=n*n;
   weight=weight*weight+.015*weight;
   weight/=max(.0001,dot(weight,vec3(1.)));
   return weight.x*texture2D(map,tile*side+warp)+weight.y*texture2D(map,tile*uv+warp)+weight.z*texture2D(map,tile*end+warp);
}
#endif
vec3 toPaint(vec3 vertexColor,vec3 faceNormal,vec3 lightDir,float shadow,inout float opacityOut){
   if(uKind<34.5||uKind>36.5)opacityOut=1.;
   vec3 p=vWorld;
   // Screen the near side of an obstruction without cutting the ground
   // beneath the feet, the mirror image or the shadow pass.
   if(uShelter>0.&&uWalker.w>.5&&dot(cameraPosition-p,cameraPosition-p)<.52){
      vec3 ray=cameraPosition-uWalker.xyz;
      vec2 axis=ray.xz/max(length(ray.xz),.001);
      vec3 rel=p-uWalker.xyz;
      float front=dot(axis,rel.xz);
      if(front>mix(.293,-.103,uShelter)&&(rel.y>.008||uGlide.w>.03))discard;
   }
   if(uWalker.w>.5&&abs(uKind-14.)<.5&&vInk.x>=1.){
      float ink=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(floor(vInk.x)>ink*512.)discard;
   }
   // A moving object that passes between the eye and the traveller is
   // screened as one silhouette. Its shadow and the sun are unchanged.
   // Never cut a screen-space hole through paving or the crown of a lawn.
   if(uScreen>4.1&&uScreen<4.5){
      // Approach a garden tree through its actual shoots. Only recede
      // the large painted leaves behind them, leaving every limb intact.
      float range=distance(p,cameraPosition);
      float hull=uLeafVein>.5?.113:.347;
      float rim=uLeafVein>.5?.532:1.243;
      if(range<hull)discard;
      if(range<rim){
         vec3 gap=texture2D(uFan,p.xy*1.713+p.z*vec2(1.919,-2.277)).rgb;
         if(smoothstep(hull,rim,range)<.067+.85*gap.g)discard;
      }
   }else if(uScreen>4.5&&cameraPosition.y>38.){
      // The distant crown supplies the silhouette. Close to a branch
      // allow the live shoots and bark to show through its painted edges.
      float range=distance(p,cameraPosition);
      float nearHull=uScreen>6.5?.264:uScreen>5.5?1.04:1.53;
      if(range<nearHull)discard;
      if(range<4.23){
         vec3 gap=texture2D(uFan,p.xy*.687+p.z*vec2(.611,-.702)).rgb;
         float soft=uScreen>6.5?.823:uScreen>5.5?2.87:4.23;
         if(smoothstep(nearHull,soft,range)<.05+.89*gap.g)discard;
      }
   }
   if(uWalker.w>.5 && uScreen>.5){
      vec2 arm=cameraPosition.xz-uWalker.xz;
      float reach=max(.0001,length(arm));
      vec2 back=arm/reach;
      vec2 rel=(uScreen<1.5?vec2(${site.x},${site.z}):vec2(${compass.x},${compass.z}))-uWalker.xz;
      if(uScreen>2.5)rel=p.xz-uWalker.xz;
      float along=dot(rel,back);
      float side=abs(dot(rel,vec2(-back.y,back.x)));
      float radius=uScreen<1.5?.061:uScreen<2.5?.19:.059;
      float closeup=(1.-smoothstep(reach,reach+radius,along))*smoothstep(.044,.111,along);
      float fade=(1.-smoothstep(radius,radius+.061,side))*closeup;
      if(uScreen>2.5){
         // A layer of foreground foliage parts along the view. Use leaf
         // shapes anchored in the garden for its edge, never a mesh of
         // isolated screen pixels that twinkles in front of the player.
         vec3 eyeLine=cameraPosition-uWalker.xyz-vec3(0.,.087,0.);
         float depth=clamp(dot(cameraPosition-p,eyeLine)/max(.00001,dot(eyeLine,eyeLine)),0.,1.);
         vec3 veil=cameraPosition-eyeLine*depth;
         float lightwell=length((veil-p)*vec3(1.,.804,1.));
         float radius=uScreen<3.5?mix(.072,.036,depth):mix(.242,.065,depth);
         float mask=1.-smoothstep(radius,radius+.084,lightwell);
         // A stalk pushed up against either shoulder is already in front
         // of the body long before it clears the character's origin.
         float shoulder=1.-smoothstep(.053,.111,length(rel));
         float limb=max(smoothstep(.004,.04,along),shoulder*smoothstep(-.058,-.009,along));
         limb*=smoothstep(-.024,.037,p.y-uWalker.y);
         float local=1.-smoothstep(.091,.207,distance(cameraPosition,p));
         float open=max(local,max(mask,fade)*limb);
         if(uScreen<3.5)open=max(1.-smoothstep(.055,.089,distance(cameraPosition,p)),mask*limb);
         if(uCompanion.w>.5&&uScreen>3.5&&dot(rel,rel)<2.25){
            // A smaller corridor for the trailing traveller. Keep the
            // screen tight at their shoulders and release it behind them.
            vec3 mateRay=cameraPosition-uCompanion.xyz-vec3(0.,.093,0.);
            float k=dot(cameraPosition-p,mateRay)/max(.0001,dot(mateRay,mateRay));
            vec3 miss=cameraPosition-p-mateRay*k;
            float radiusMate=mix(.135,.046,clamp(k,0.,1.));
            float coat=1.-smoothstep(radiusMate,radiusMate+.058,length(miss*vec3(1.,.684,1.)));
            open=max(open,coat*(1.-smoothstep(.946,1.043,k))*smoothstep(.0,.017,k));
         }
         if(p.y>40.){
            // Leave space around the shoulders and trailing hair.
            float pocket=length((p-uWalker.xyz-vec3(0.,.088,0.))*vec3(1.,.73,1.));
            open=max(open,1.-smoothstep(.117,.267,pocket));
            open=max(open,1.-smoothstep(.137,.291,distance(cameraPosition,p)));
         }
         if(open>.999)discard;
         if(open>.001){
            vec2 uvLeaf=p.xz*2.62+vec2(.823,-1.712)*p.y;
            vec3 mark=texture2D(uFan,uvLeaf).rgb;
            if(open>.074+.852*mark.g)discard;
         }
      }else{
         float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
         if(grain<fade)discard;
      }
   }
   // A petal closer than the lens hood should not flash across the frame.
   if((abs(uKind-10.)<.5||abs(uKind-28.)<.5||abs(uKind-47.)<.5||abs(uKind-38.)<.5)&&distance(p,cameraPosition)<.084) discard;
   vec3 N=inverseTransformDirection(faceNormal,viewMatrix);
   float s=dot(uSun,N);
   float up=N.y*.5+.5;
   float r=length(p.xz);
#if defined(PAINT_FIXED)
   float sillPixel=fwidth(r)*10.;
#endif
   float a=atan(p.x,p.z);
   float sky=clamp((p.y+30.)*.011,0.,1.);
   vec3 c=pow(max(vertexColor,vec3(.0001)),vec3(.4545));
   // World-space strata break up repeated courses without swimming during orbit.
   vec2 planar=p.xz+vec2(.427,-.83)*p.y;
   vec2 vertical=vec2(p.x*.86+p.z*.73,p.y+p.x*.022);
   vec3 big=washes(planar*.0113);
   vec3 detail=washes((planar*vec2(2.1,.97)+.24*vertical)*.0501);
   vec3 cloud=washes(p.xz*.005+vec2(.516,.31)-vec2(.006,.0023)*uTime);
   float m=big.y*.46+detail.r*.19+detail.b*.35;
   float dither=(detail.g-.5)*.15+(big.b-.5)*.146;
   float grit=(detail.b-.5)*.34+(big.g-.5)*.16;
   float ambient=1.;
   vec4 contact=texture2D(uPlan,p.xz/72.+.5);
   vec3 plan=contact.rgb;
   float translucency=0.;
   bool foliage=(uKind>10.5&&uKind<12.5)||abs(uKind-5.)<.5;
   if(false){}
#if defined(PAINT_FIXED) || defined(PAINT_STONE)
   else if(uKind<3.5){
      float yC=r>45.?12.5:r>37.?23.5:31.5;
      float course=r>45.?p.y:(r>37.?p.y-10.81:p.y-22.33);
      // The north and south walls share one continuous weather field.
      vec2 survey=p.xz*vec2(.103,.094)+p.y*vec2(.013,.0164);
      vec3 water=washes(survey);
      float spill=water.g*.48+water.r*.34+detail.g*.18;
      float ash=big.r*.32+.43*water.r+.25*detail.g;
      if(uKind<1.5){
         c=mix(c,vec3(.66,.536,.388),.194);
         c*=vec3(.985,.975,.952)*(1.+grit*.65);
         c=mix(c,c.bgr*vec3(.78,.954,1.05),.22*smoothstep(.4,.7,ash));
         c+=vec3(.067,.067,.037)*smoothstep(.54,.72,water.g);
         float damp=1.-smoothstep(.08,.21,abs(fract((course+.283)*.093)-.08));
         c*=1.-.34*smoothstep(.54,.85,spill)-.073*damp;
         float ht=abs(yC-p.y);
         float area=spill*.46+big.r*.27+detail.b*.15+water.b*.12;
         float moss=smoothstep(.53,.66,area+.095*exp(-ht*1.42)+.039*max(N.y,0.)-.016*min(6.,ht));
         moss*=smoothstep(-.66,.08,p.y)*smoothstep(29.,34.,r);
         c=mix(c,mix(vec3(.16,.26,.09),vec3(.62,.665,.26),m),moss*.78);
         // Iron-red stone on the sunward terraces, weathered lime and slate
         // towards the sheltered quay. Leaching follows the courses of stone.
         vec2 aspect=p.xz/max(1.,r);
         float iron=smoothstep(-.31,.891,dot(aspect,vec2(.697,.717))+.82*(big.r-.49));
         float mineral=smoothstep(.091,.796,dot(aspect,vec2(-.435,-.902))+1.3*(big.g-.51));
         vec3 streak=washes(vec2(p.x*.165-p.z*.108+.012*sin(p.y),p.y*.022+cos(.098*p.z)));
         float wash=smoothstep(.421,.687,.43*streak.r+.22*water.b+.35*detail.g);
         float oxide=smoothstep(.429,.676,.44*big.b+.24*streak.g+.32*detail.b);
         c*=mix(vec3(.979,.972,.976),vec3(.829,.796,.779),wash*smoothstep(.214,3.76,ht));
         c+=iron*vec3(.049,-.016,-.052)*(.39+.74*oxide);
         c+=mineral*vec3(-.054,.009,.057)*(.47+.61*wash);
         c=mix(c,vec3(.321,.448,.189),moss*wash*.54);
          // Lime runs in threads below the coping. The lowest beds stay
          // green where the cascades throw spray back onto the stone.
          // Both coordinates follow the wall across the north meridian.
          float edgeR=r>45.?49.54:r>37.?41.585:34.175;
          float outside=smoothstep(-.681,.014,r-edgeR)*(1.-smoothstep(1.17,1.5,r-edgeR));
          float skirt=smoothstep(.263,1.08,course)*(1.-smoothstep(.34,1.37,p.y-yC));
          float exposed=skirt*outside*(1.-smoothstep(.519,.943,abs(N.y)));
          if(exposed>.001){
             float ds=length(aspect-vec2(.17121,.98523))*edgeR;
             float dw=length(aspect-vec2(-.91945,.39321))*edgeR;
             float dn=length(aspect-vec2(-.69139,-.72249))*edgeR;
             float rain=min(ds,min(dw,dn));
             vec2 wetBase=p.xz*vec2(.053,.071);
             vec3 soak=washes(wetBase+vec2(.0037,-.0059)*p.y+.018*(detail.b-.5));
             float pocket=soak.r*.714+.286*big.g;
             vec2 track=vec2((p.x*.73-.58*p.z)*.183+.023*sin(.873*p.y),p.z*.139+p.x*.141+.013*p.y);
             vec3 drip=washes(track+.0071*water.gb);
             float chain=drip.g*.372+drip.r*.341+soak.g*.287;
             vec2 wallUV=vec2(p.x-.618*p.z,p.y+.386*p.z);
             vec3 dust=washes(wallUV*vec2(.346,.59)+drip.gb*.046);
             float rings=1.-smoothstep(.026,.118,abs(fract(.812*course+.017*(dust.r-.5))-.344));
             float pool=smoothstep(.513,.648,.468*pocket+.313*chain+.219*dust.g);
             float crest=.236*exp(-.754*ht)+.037*rings;
             float wet=.238*(1.-smoothstep(.683,4.052,rain))+.123*(pocket-.47);
             float age=.46*pocket+.297*chain+.14*detail.g+.103*dust.r;
             float run=age+.72*wet+.57*crest+.063*(drip.b-.511)+.027*rings;
             float floorMoist=.064*(1.-smoothstep(.713,1.963,course));
             float lichen=smoothstep(.604,.702,run+floorMoist-.061*smoothstep(2.,6.71,ht));
             float earth=smoothstep(.482,.711,run+.158*(dust.b-.52));
             float fine=smoothstep(.625,.784,.51*dust.g+.281*drip.b+.209*detail.r);
             float blush=smoothstep(.479,.649,.485*dust.r+.255*chain+.26*detail.r);
             vec3 growth=mix(vec3(.132,.243,.105),vec3(.42,.557,.193),blush);
             growth+=fine*vec3(.165,.137,.058);
             vec3 wall=c*mix(vec3(1.021,.982,.97),vec3(.649,.772,.863),earth);
             wall=mix(wall,mix(vec3(.272,.397,.231),vec3(.562,.686,.291),pool),lichen*.535);
             wall=mix(wall,growth,lichen*(.668+.197*pool));
             wall+=vec3(.051,.04,.013)*fine*earth;
             wall*=1.+(dust.g-.48)*(.188+.214*earth)-.176*pool*(1.-lichen);
             c=mix(c,wall,exposed);
          }
         float landing=smoothstep(.49,.92,N.y)*smoothstep(33.47,35.09,r)*(1.-smoothstep(.13,.342,min(abs(p.y-12.48),abs(p.y-23.49))));
         if(landing>.015){
           vec3 worn=washes(p.xz*.47);
           vec3 sand=washes(p.xz*2.36+vec2(.278,.531));
           float turf=smoothstep(.47,.648,worn.g*.36+detail.r*.29+sand.x*.19+water.b*.16);
           vec3 weeds=mix(vec3(.222,.348,.181),vec3(.549,.625,.273),smoothstep(.31,.653,worn.b*.73+sand.b*.27));
           c=mix(c,c*vec3(.869,.91,.923)+.083*(sand.z-.47),landing);
           c=mix(c,weeds,landing*turf*(.524+.36*sand.g));
         }
          // A second, finer wash gathers only where water reaches a joint.
          // It also gives the edge of the moss a dry-brush silhouette up close.
          if(ht<5.7||r>46.){
             vec3 flakes=surfaceWash(p*.599+vec3(.28,.272,.463),N);
             vec3 veins=surfaceWash(p*vec3(.413,.257,.413),N);
             float runoff=.436*spill+.341*veins.r+.223*flakes.g;
             float crust=smoothstep(.501,.696,runoff+.207*(flakes.b-.447)+.126*moss);
             float fleck=smoothstep(.513,.677,flakes.g+.27*(veins.b-.5));
             float ridge=.407*flakes.r+.261*veins.r+.332*flakes.b;
             float sunward=smoothstep(.421,.687,ridge+.098*max(s,0.));
             vec3 leaf=mix(vec3(.165,.274,.121),vec3(.577,.659,.278),sunward);
             float cover=smoothstep(.29,.757,.433*moss+.621*runoff+.285*crust+.107*fleck-.281);
             c=mix(c,leaf,cover*(.137+.566*crust)*(.557+.487*fleck));
             c*=.987+.067*(flakes.g-.321)+.088*(veins.b-.473);
             c+=vec3(.051,.054,.024)*crust*fleck*sunward;
          }
         // Broad cool-blue planes between the warm coping and the next
         // arcade. The vertical streaks continue from one block to the next.
         if(r>29.){
           float wallFace=(1.-smoothstep(.16,.68,abs(N.y)))*smoothstep(29.,34.,r);
           float recess=1.-smoothstep(.026,.74,s);
           float veils=.45*streak.b+.29*streak.g+.26*big.g;
           float shade=.43+.34*recess+.34*smoothstep(.37,.686,veils);
           float mask=wallFace*shade*(1.-.51*uHour);
           float tone=dot(c,vec3(.278,.619,.103));
           vec3 cold=mix(c*vec3(.819,.919,.983),tone*vec3(.72,.886,1.052),.257+.421*recess);
           c=mix(c,cold,mask*(1.-.53*moss));
           float stain=smoothstep(.547,.731,veils+.11*(water.g-.53)+.093*exp(-.48*ht));
           c=mix(c,c*vec3(.573,.852,.785)+vec3(.021,.055,.018),wallFace*stain*.751);
         }
         if(uWalkstone>.5||distance(p,cameraPosition)<1.876){
           // Underfoot the mortar and seams of the exposed abutment stay
           // visible through the vegetation. Confine most of the green to
           // damp joints. At distance the original washes take over again.
           float local=uWalkstone>.5?1.-smoothstep(1.14,7.07,distance(p,cameraPosition)):
                    .517*(1.-smoothstep(.174,1.876,distance(p,cameraPosition)));
           if(local>.001){
              vec2 seamUV=uWalkstone>.5?vInk:vInk*5.06;
              vec3 film=washes(3.42*seamUV+vec2(.461,.287));
              vec3 spillway=washes(seamUV*vec2(8.33,2.19)+.087*film.rg);
              vec3 grit0=washes(seamUV*vec2(18.7,21.1)-.035*film.rb);
              vec3 bare=pow(max(vec3(.0001),vertexColor),vec3(.4545));
              float bed=1.-smoothstep(.25,.537,bare.g);
              float damp0=.32*spillway.r+.27*film.b+.18*grit0.g+.23*detail.r;
              float verdure=smoothstep(.6,.731,damp0+.179*bed+.054*moss);
              vec3 etch=mix(vec3(.193,.294,.122),vec3(.568,.681,.279),
                             smoothstep(.362,.719,.527*grit0.g+.473*film.b));
              bare=bare*vec3(1.037,1.018,.981)*(.964+.168*(grit0.g-.5)+.213*(film.r-.47));
              bare=mix(bare,etch,verdure*.65);
              c=mix(c,bare,local*(.746+.112*bed));
           }
         }
         ambient=mix(.84,1.,smoothstep(.0,2.7,course));
         if(p.y<1.1)ambient*=.86;
      }else if(uKind<2.5){
         c=mix(c,vec3(.58,.392,.184),.34);
         c*=.953+grit*.74;
         c=mix(c,vec3(.37,.47,.168),.72*smoothstep(.57,.775,.58*water.r+detail.g*.22+.2*big.b));
         if(p.y>34.5&&r<26.){
            vec3 wash=washes(.076*p.xz);
            float tone=.46*wash.b+.29*big.b+.25*water.r;
            vec3 pigment=mix(vec3(.412,.188,.153),vec3(.839,.507,.258),smoothstep(.349,.68,tone));
            c=mix(c*vec3(.974,.857,.976),pigment,.341);
            float patina=smoothstep(.551,.722,.55*wash.g+.32*detail.b+.13*detail.g);
            c=mix(c,vec3(.229,.418,.273),patina*.582);
         }
      }else{
         vec3 slip=washes(vec2(p.x*.843+p.z*.411,p.y*.219)*.64);
         vec3 glaze=mix(vec3(.766,.849,.88),vec3(.962,.891,.772),smoothstep(.353,.634,spill));
         c=mix(c,glaze,.332);
         c*=.991+grit*.46-.125*smoothstep(.56,.8,ash)-.07*smoothstep(.604,.819,slip.g);
         c-=vec3(.079,.074,.06)*smoothstep(.55,.729,slip.r*.46+slip.b*.23+detail.g*.31);
         float dirt=smoothstep(.0,1.,1.-max(p.y-31.98,0.)*.69);
         c=mix(c,vec3(.484,.512,.254),smoothstep(.47,.74,spill)*dirt*.6);
         float patina=smoothstep(.41,.67,spill*.51+detail.r*.17+big.r*.32);
         c*=1.-.266*dirt*(.42+.59*patina)-.11*patina;
         c=mix(c,vec3(.31,.445,.139),patina*dirt*.373);
         if(p.y<32.142 && N.y>.78){
            vec3 mineral=washes(p.xz*vec2(.518,.768));
            float lichen=smoothstep(.49,.669,.245*mineral.b+.177*slip.g+.26*detail.r+.318*(1.-plan.b));
            c=mix(c,vec3(.813,.758,.639),.32);
            c=mix(c,vec3(.478,.553,.243),lichen*.422);
            c*=.92+grit*.53+.133*(mineral.g-.5);
            vec2 grainPt=p.xz*vec2(5.734,7.378)+p.zx*vec2(1.61,-2.95);
            vec3 matte=washes(grainPt);
            vec3 pool=washes(grainPt*.32+matte.rg*.127);
            float freckle=smoothstep(.573,.827,.56*matte.b+.27*pool.r+.17*mineral.b);
            float gouge=1.-smoothstep(.008,.072,abs(matte.r*.83+.17*pool.b-.38));
            float glaze=.59*pool.r+.27*washes(p.xz*1.37).r+.14*matte.g;
            c*=.883+.194*matte.g+.113*(pool.r-.5)-.044*gouge;
            c+=vec3(.114,.108,.059)*smoothstep(.549,.736,glaze);
            c=mix(c,vec3(.38,.444,.247),min(.52,.577*freckle+.16*smoothstep(.61,.69,pool.g)));
            if(p.y>31.97&&r<33.81){
               // A close wash of powdered limestone and moss over each
               // block. Keep it on the top face and on the same grain as
               // that block, so the wear ends where the bevel turns down.
               vec2 g=vInk+vec2(.58,.24)*p.zx;
               vec3 pores=washes(g*18.53+vec2(.012,.021)*matte.rg);
               vec3 over=washes(g*3.63+.044*pores.gb);
               float flakes=smoothstep(.556,.697,.612*pores.g+.276*over.r+.112*glaze);
               float worn=smoothstep(.469,.66,.387*over.r+.216*matte.b+.29*mineral.g+.107*pores.r);
               float seams=smoothstep(.0006,.005,fwidth(p.x)+fwidth(p.z));
               float pock=smoothstep(.59,.788,.48*over.g+.41*pores.b+.11*matte.g);
               float near=(1.-smoothstep(.52,3.924,distance(p,cameraPosition)))*(1.-.76*seams);
               vec3 patina=mix(vec3(.33,.428,.146),vec3(.761,.758,.452),worn);
               c*=1.+near*(.161*(pores.r-.5)+.119*(over.g-.5)-.133*pock);
               c=mix(c,patina,near*.54*flakes);
               c+=vec3(.133,.111,.068)*near*worn*smoothstep(.577,.782,over.b);
               // A dry line through the centre with damp, broken
               // scallops where the grass has reclaimed the paving.
               float damp=(1.-plan.b)*smoothstep(.057,.218,plan.b);
               float rim=smoothstep(.39,.61,.41*over.g+.29*pool.b+.19*mineral.r+.11*matte.g+
                   .61*damp-.23);
               vec3 sod=mix(vec3(.15,.358,.143),vec3(.466,.629,.213),.41*glaze+.59*mineral.g);
               c=mix(c,sod,.93*rim*smoothstep(.14,.57,damp));
            }
            ambient=1.-.189*plan.r-.12*contact.a;
         }else if(p.y>32.)ambient=1.-.703*smoothstep(.63,.986,plan.g);
      }
   }
#endif
#if defined(PAINT_FIXED)
   else if(uKind<4.5){
     c*=vec3(.896,.983,1.03)*(.934+grit*.33);
     c=mix(c,vec3(.281,.232,.17),.137);
     c=mix(c,vec3(.225,.372,.118),smoothstep(.41,.64,m)*(max(0.,N.y)*.48+.19));
     if(p.y>31.79&&p.y<50.5){
       float field=.547*sin(.77*p.x+.583*p.z+.127*p.y)+.374*cos(p.z*2.41-p.x*1.636-.578*p.y)+.26*sin(2.57*p.x+2.11*p.y+1.73*p.z);
       vec3 stain=washes(planar*vec2(.462,.514));
       float patch0=field+.21*N.y+.174*cos(2.57*p.y-.616*p.z);
       vec3 lichen=washes((p.xz+p.y*vec2(.497,.341))*1.467);
       vec3 speck=washes((p.zy+p.x*vec2(.338,.753))*6.8);
       vec3 soilFlecks=washes(p.xy*vec2(3.387,5.821)+p.z*vec2(.8653,-.731)+.06*lichen.bg);
       speck=.61*speck+.39*soilFlecks;
       stain=mix(stain,soilFlecks,.231);
       float delta=.43*(lichen.b-.5)+.38*(speck.r-.5);
       float moss=smoothstep(.38,.881,patch0+1.35*(stain.r-.48)+.621*(detail.g-.5)+delta);
       float soil=(1.-smoothstep(32.,33.01,p.y))*(.13+.27*up);
       float cut=smoothstep(.226,.586,.561*stain.r+.441*stain.b);
       c=mix(c,mix(vec3(.173,.246,.073),vec3(.441,.571,.119),cut),.393*moss*(1.-smoothstep(45.75,50.5,p.y))+.19*soil);
       c*=.94+.17*lichen.g+.16*delta;
       c+=vec3(.075,.107,.002)*moss*smoothstep(.532,.641,.56*speck.r+.44*lichen.b);
       c*=.944+.137*stain.b;
       // The broad paint runs along the entire root. At walking height a
       // second, much shorter pass reveals chips of bark and damp fissures.
       // Integer turns around a sweep keep the grain closed at the UV cut.
       #ifdef USE_MAP
       float nearness=1.-smoothstep(2.57,13.,distance(p,cameraPosition));
       if(nearness>.001){
          vec2 warp=.092*(lichen.rg-.52)+.046*(speck.rb-.5);
          vec2 tile=vec2(7.,5.);
          vec3 pigment=vInk.x<-20.?barkPaint(tile,warp,N).rgb:texture2D(map,vInk*tile+warp).rgb;
          float grain=dot(sqrt(max(vec3(.0),pigment)),vec3(.525,.416,.059));
          vec2 skin=vInk*vec2(23.,13.)+.166*(speck.gr-.5);
          if(vInk.x<-20.)skin+=vec2(10.91,-3.678)*(p.y-32.15);
          vec3 pore=washes(skin+vec2(.26,-.17)*stain.r);
          float chip=smoothstep(.42,.767,.635*grain+.365*pore.r);
          float hair=1.-smoothstep(.235,.452,.697*grain+.303*pore.g);
          float tuft=clamp(moss+.511*soil,0.,1.);
          float dry=(.96-.733*tuft);
          c*=1.+nearness*(dry*(.207*chip-.267*hair+.276*(grain-.468))+.143*(pore.b-.5));
          vec3 mineral=washes(p.xy*vec2(7.23,10.56)+p.z*vec2(-3.671,6.822)+.081*speck.rg);
          float fleck=smoothstep(.437,.631,.251*pore.g+.27*speck.b+.267*mineral.g+.212*mineral.r);
          float crown=smoothstep(.538,.727,.47*mineral.b+.21*speck.g+.32*pore.r);
          vec3 mat0=mix(vec3(.153,.237,.117),vec3(.529,.668,.183),fleck);
          c=mix(c,mat0,nearness*tuft*(.293+.137*chip));
          c+=vec3(.159,.131,.058)*nearness*(.238*chip+.891*crown*tuft*fleck);
          c*=1.+nearness*(.211*tuft*(pore.r+speck.g-1.)+.089*(stain.b-.483));
       }
       #endif
     }
   }
#endif
#if defined(PAINT_FIXED)
   else if(uKind<5.5){
     float h=smoothstep(43.,62.8,p.y);
     c*=.91+grit*.61;
     c=mix(c,vec3(.018,.263,.219),.30*(1.-h));
     c=mix(c,vec3(.592,.692,.209),.36*smoothstep(.48,.674,big.r)*h);
     if(uCluster>.5&&p.y<39.&&uNoPaint<.5){
        vec3 b=p*vec3(.536,.68,.536)+.034*(detail-.488);
        vec3 w=N*N;
        vec3 bloom=texture2D(uFan,b.xy).rgb*w.z+texture2D(uFan,b.zy+.657).rgb*w.x
                  +texture2D(uFan,b.xz+.196).rgb*w.y;
        vec3 joint=surfaceWash(p*1.031,N);
        float leaf=smoothstep(.319,.731,bloom.r*.837+.163*joint.b);
        float shade=smoothstep(.371,.624,.51*joint.r+.31*bloom.g+.18*joint.b);
        float tips=smoothstep(.457,.738,.769*bloom.b+.231*joint.g);
        float group=smoothstep(.309,.681,tips*.219+leaf*.416+shade*.365);
        vec3 green=mix(vec3(.029,.169,.147),vec3(.381,.539,.141),group);
        green=mix(green,vec3(.589,.783,.22),tips*leaf*.713);
        c=mix(c,green,.597);
        c*=.762+.291*shade+.147*leaf;
        c+=vec3(.145,.182,.039)*tips*shade*(.513+max(0.,s));
     }
     if(p.y>39.)c*=vec3(.85,.98,1.06)*mix(.73,1.04,h);
     translucency=.13;
   }
#endif
#if defined(PAINT_STONE)
   else if(uKind<6.5){
     float seam=smoothstep(28.31,28.44,length(p));
     vec3 patina=washes(planar*.146);
     float spread=smoothstep(.51,.69,.38*detail.r+.28*big.g+.10*m+.24*patina.g);
     c*=vec3(1.02,1.06,1.16)*(1.12+grit*.84+.82*(big.r-.5)+.61*(patina.g-.5));
     c+=vec3(.149,.071,.012)*spread;
     ambient*=mix(.34,.90,seam);
   }
#endif
#if defined(PAINT_WATER)
   else if(uKind<7.5){
     c=vec3(.042,.431,.47);
     shadow=.4+shadow*.6;
   }
#endif
#if defined(PAINT_FIXED)
   else if(uKind<8.5){
     float brink=smoothstep(32.47,33.83,r)*smoothstep(30.,31.42,p.y);
     vec2 blade=p.xz+sin(p.zx*3.3)*.033+brink*max(0.,32.02-p.y)*normalize(p.xz+vec2(.00001));
     vec3 nectar=washes(vec2(dot(blade,vec2(.543,.582)),dot(blade,vec2(-.24,.131))));
     vec3 frost=washes(blade*.273);
     c*=vec3(.93,.981,1.063)*(.91+grit*.56);
     c=mix(c,vec3(.187,.419,.182),.236);
     float sward=smoothstep(.38,.63,.31*detail.r+.28*big.b+.41*big.r);
     c=mix(c,mix(vec3(.061,.238,.119),vec3(.195,.398,.123),sward),plan.r*.657);
     c=mix(c,vec3(.58,.47,.243),smoothstep(.49,.88,plan.b*.48+.26*m+.26*big.b)*.73);
     c=mix(c,vec3(.644,.721,.273),.271*sward*(1.-plan.r));
     c=mix(c,vec3(.187,.307,.13),.39*smoothstep(.482,.71,nectar.r*.33+frost.r*.43+nectar.b*.24));
     float brush=nectar.g*.50+.133*frost.g+.367*frost.r;
     c*=.90+.126*smoothstep(.29,.54,brush)+.171*(nectar.b-.5);
     c+=vec3(.126,.125,.069)*smoothstep(.54,.681,brush);
     c+=vec3(.217,.238,.091)*smoothstep(.62,.75,.64*nectar.b+.36*frost.g);
     // Short ochre strokes align with the wind over two separate scales.
     vec2 tuft=mat2(.89,-.413,.413,.89)*blade;
     vec3 bladeU=pow(max(vec3(.0001),texture2D(uSward,tuft*.77+.127*frost.rg).rgb),vec3(.46));
     vec3 bladeV=pow(max(vec3(.0001),texture2D(uSward,blade*vec2(.364,.722)-.063*detail.rb).rgb),vec3(.46));
     float drifts=smoothstep(.32,.64,.66*detail.r+.34*big.r);
     vec3 sprout=mix(bladeU,bladeV,drifts);
     c=c*vec3(.768,.888,.992)+vec3(.051,.085,.043);
     float brightGrass=smoothstep(.71,.87,sprout.r*.63+.37*sprout.g);
     vec3 stalk=sprout*vec3(.74,.891,.96)-vec3(.029,.034,.043);
     c=mix(c,stalk,.57);
     c*=vec3(.913,.941,1.177);
     c+=vec3(.173,.149,.084)*brightGrass;
     c=mix(c,vec3(.133,.347,.138),.231*plan.b*(1.-brightGrass));
     vec3 dew=washes(blade*vec2(1.27,2.09));
     float tips=smoothstep(.54,.81,.56*dew.r+.44*dew.g);
     vec3 bank=c*vec3(.647,1.04,1.215)+vec3(.005,.011,.06)+vec3(.125,.118,.129)*tips;
     bank*=.694+.32*smoothstep(31.41,31.977,p.y+.29*(dew.b-.5));
     c=mix(c,bank,brink*(.51+.47*frost.r));
     if(p.y>31.5){
        // On the upper meadow a cooler veil joins neighbouring greens
        // in one mass. The ridge tops keep a few sunlit yellow streaks.
        vec3 pasture=mix(vec3(.024,.237,.171),vec3(.275,.569,.272),
                         smoothstep(.16,.57,c.g*.72+frost.b*.228));
        c=mix(c*vec3(.719,.948,1.182),pasture,.256+.178*nectar.r);
        c+=vec3(.064,.048,.012)*smoothstep(.57,.66,brush)*brightGrass;
     }
     c=mix(c,vec3(.258,.256,.134),.67*contact.a);
     ambient*=.998-.219*plan.r-.121*plan.b-.356*contact.a;
     if(plan.g>.42)ambient*=.17;
     if(p.y<26.){
        float grade=p.y<18.?(r>46.855?12.649:12.48):(r>38.84?23.641:23.49);
        vec3 stipple=washes(p.xz*vec2(3.78,2.34));
        float spread=smoothstep(.009,.077,p.y-grade+.087*(stipple.r-.582)+.016*grit);
        vec3 under=mix(vec3(.294,.351,.126),vec3(.682,.574,.345),.44*stipple.r+.56*frost.g);
        c=mix(under,c*vec3(1.023,.924,.871),spread*.83);
        c+=vec3(.14,.098,.042)*smoothstep(.539,.78,.54*stipple.r+.46*stipple.b);
     }
     if(N.y<.34){
        vec3 edge0=mix(vec3(.284,.25,.156),vec3(.524,.549,.265),detail.b);
        float soil=smoothstep(.021,.338,32.027-p.y+.116*(frost.b-.5));
        c=mix(c,edge0,soil*.944);
        ambient*=.896+.235*nectar.b;
     }
   }
#endif
#if defined(PAINT_FIXED) || defined(PAINT_STONE)
   else if(uKind>15.5&&uKind<19.5){
      float timber=smoothstep(16.4,16.6,uKind)*(1.-smoothstep(17.4,17.6,uKind));
      vec3 stucco=washes(p.xz*1.216+vec2(.19,.654)*p.y);
      float scuff=smoothstep(.518,.743,.31*detail.r+.46*stucco.b+.23*big.r);
      c*=1.017+grit*.35-.297*scuff;
      if(uKind>18.5)c=mix(c,vec3(.243,.381,.403),.147+.113*detail.g);
      else if(uKind>17.5)c=mix(c,vec3(.62,.423,.216),.166);
      else if(uKind>16.5)c*=.92+.23*stucco.g;
      else {
         vec3 sediment=washes(.357*p.xz+.109*vec2(.231,.439)*p.y);
         float dampStone=.54*sediment.g+.31*stucco.r+.15*detail.g;
         float moss=smoothstep(.581,.705,dampStone+grit*.218);
         float onCourse=smoothstep(.53,.91,N.y);
         float rust=smoothstep(.579,.733,stucco.r*.47+sediment.b*.53);
         c=mix(c,vec3(.922,.844,.736),.126);
         c=mix(c,c*vec3(.734,.864,.433),moss*(.88*onCourse+.14));
         c*=1.-rust*vec3(.028,.085,.125);
         vec3 grit2=washes(7.148*p.xz+.41*stucco.rg);
         float lichen=smoothstep(.515,.711,.34*grit2.r+.32*stucco.g+.34*sediment.b+.06*moss);
         vec3 mossTone=mix(vec3(.332,.43,.176),vec3(.578,.644,.362),smoothstep(.32,.661,grit2.g));
         c=mix(c,mossTone,.525*onCourse*lichen);
         c*=1.-.103*onCourse+.159*(sediment.x-.43)+.098*(grit2.b-.458);
         c+=onCourse*vec3(-.038,-.019,.014);
      }
   }
#endif
   else if(uKind>10.5){
     translucency=.24;
     c*=1.+grit*.34;
   }
   if(uNoPaint>.5){c=vec3(.903,.88,.814);}
   float touch=0.;
   float d2=dot(p-uWalker.xyz,p-uWalker.xyz);
   vec3 stoneLight=vec3(0.);
   if(uWalker.w>.5&&d2<.476){
      if(uPendant.w>.001){
         // The light follows the raised pendant in a bank. Only nearby
         // surfaces facing the stone catch the blue cast.
         vec3 src=uPendant.xyz-p;
         float r2=dot(src,src),falloff=1./(1.+92.*r2);
         float lit=max(0.,dot(N,src)*inversesqrt(max(1.e-7,r2)));
         float beam=falloff*(1.-smoothstep(.026,.206,r2))*(.12+.88*lit);
         stoneLight=vec3(.066,.49,.81)*uPendant.w*beam*(.41+.49*uHour);
      }
      // A broad sky occlusion is still visible in the tree's shade.
      // Separate it from the small contact patch and the sunlit silhouette.
      float ink=footfall(p,uStepMatrix,0.);
      float shade=1.-shadow;
      shadow*=1.-.835*ink;
      touch=bootShade(p,N,uWalker,uLSole,uRSole,shade,ink);
   }
   vec3 mate=uCompanion.xyz-p;
   if(uWalker.w>.5&&uCompanion.w>.5&&dot(mate,mate)<.476){
      float ink=footfall(p,uMateMatrix,1.);
      touch=max(touch,bootShade(p,N,uCompanion,uCompanionL,uCompanionR,1.-shadow,ink));
      shadow*=1.-.835*ink;
   }
   float day=smoothstep(-.16,.78,s+.4*dither);
   float fill=smoothstep(-.7,.58,s);
   float glow=max(.0,dot(uSun,-N));
   float edge=1.-sat01(dot(normalize(vViewPosition),faceNormal));
   float sun=(.52*day+.34*smoothstep(-.04,.23,s+dither)+.14*fill)*shadow;
   if(foliage){
      sun=mix(sun,shadow*(.52+.49*max(.0,s)),translucency+.11);
      sun+=translucency*glow*.38;
   }
   sun*=.861+.177*smoothstep(.32,.57,cloud.r);
   // Project the gaps onto the city along the light. A coherent pattern of
   // large penumbras and smaller flecks can cross a facade, roof and root.
   if(p.y>31.31&&p.y<50.5&&uTree>.5&&uNoPaint<.5){
      vec2 leaf=p.xz+uSun.xz/max(.35,uSun.y)*(48.2-p.y);
      vec2 crown=(leaf+vec2(2.65,5.3))/vec2(26.1,19.8);
      leaf+=vec2(.062,.028)*sin(uTime*1.549-.42*p.x)+vec2(.022,.014)*sin(1.32*p.z+uTime*2.36);
      vec3 cluster=washes(leaf*vec2(.0693,.0715));
      vec3 groups=washes(leaf*vec2(.226,.26));
      vec3 flecks=washes(leaf*vec2(.73,1.19));
      float lobe=length(crown)+.62*(cluster.r-.50)+.10*(groups.r-.50);
      float envelope=(1.-smoothstep(1.09,1.56,lobe))*smoothstep(31.3,32.14,p.y)*(1.-smoothstep(46.3,50.5,p.y));
      float outside=smoothstep(.82,1.33,lobe);
      float rim=smoothstep(.30,.98,lobe);
      float film=.26*cluster.r+.19*cluster.g+.20*groups.r+.13*groups.g+.14*flecks.r+.08*flecks.g;
      float fractal=film+.033*(flecks.b-.5)+.091*outside-.043*(1.-rim);
      float sparkle=smoothstep(.558,.608,fractal);
      float fleck=smoothstep(.504,.563,fractal);
      float canopy=smoothstep(.375,.515,fractal);
      float visibility=.064+.21*rim+.354*canopy+.226*fleck+.23*sparkle;
      float hit=smoothstep(-.05,.366,s);
      float gap=(sparkle*.49+.32*fleck+.107*canopy)*hit;
      float density=1.-smoothstep(1.18,1.54,lobe);
      float fall=smoothstep(31.74,33.22,p.y);
      float transmission=(.56+.36*rim)*(.44+.56*fall);
      sun=mix(sun,sun*mix(visibility,1.,.21*outside)+gap*transmission*(1.-shadow),envelope);
      float lamina=smoothstep(40.3,45.4,p.y)*(1.-smoothstep(47.68,50.49,p.y));
      vec3 reflex=washes(leaf*vec2(.324,.446)+p.y*.011);
      float tip=.32*groups.g+.32*reflex.g+.15*flecks.g+.21*reflex.b;
      float bounce=smoothstep(.466,.701,tip+.066*rim);
      float gilt=lamina*(.105+.468*bounce)*(.377+.623*smoothstep(-.65,.44,s));
      if(abs(uKind-4.)<.5)sun+=(1.-sun)*gilt;
      if(foliage)sun+=lamina*.321*bounce*(1.-sun);
      float distToEye=distance(p,cameraPosition);
      // Light escaping the main crown also passes between the smaller
      // trees. Keep mortar, contact shadows and the dark base of the roots.
      if(p.y<41.8&&distToEye<27.){
         float beam=bowerLight(p,uSun,uTime,uWashes)*(1.-smoothstep(12.,27.,distToEye));
         float groundLight=beam*(1.-.621*contact.a)*(1.-.366*uHour);
         float faceSun=smoothstep(-.316,.635,s);
         float opening=mix(.086,.968,faceSun)*groundLight;
         if(foliage)opening=max(opening,groundLight*(.293+.456*up));
         sun+=opening*(1.-sat01(sun))*(1.-.775*shadow);
         ambient*=1.+.114*beam;
      }
      // Skylight reflected back into scalloped shade.
      ambient*=1.+envelope*(.076*canopy-.057+.037*flecks.g);
   }
   vec3 warmSun=mix(vec3(1.23,1.18,1.037),vec3(1.32,.93,.63),uHour);
   vec3 coldSky=mix(vec3(.464,.569,.695),vec3(.383,.337,.518),uHour);
   vec3 tint=mix(coldSky*.878,coldSky*1.16,up);
   vec3 dark=c*tint+mix(vec3(.039,.082,.151),vec3(.106,.084,.172),uHour)*(.72+.46*up);
   vec3 bright=c*warmSun+vec3(.037,.025,.018);
   vec3 final=mix(dark,bright,sat01(sun))*ambient;
#if defined(PAINT_STONE)
   if(abs(uKind-19.)<.5&&uNoPaint<.5){
      // The panes share the horizon. Their sky changes with the viewer,
      // but tiny bubbles and the ripples of the old glass stay on the wall.
      vec3 V=normalize(cameraPosition-p);
      vec2 face=vec2(dot(vec2(N.z,-N.x),p.xz),p.y);
      vec3 seed=washes(face*vec2(6.44,2.671)+detail.xy*.082);
      vec3 reflected=reflect(-V,N);
      vec2 mapUV=vec2(dot(vec2(N.z,-N.x),reflected.xz),reflected.y);
      float angle=mapUV.y+(seed.r-.489)*.061;
      vec3 strands=washes(vec2(.51,.919)*mapUV+N.xz*.249);
      float high=smoothstep(-.191,.247,angle+.149*(strands.r-.55));
      float glint=smoothstep(.413,.668,.931*strands.b+.069*seed.g);
      float edge=1.-abs(dot(N,V));
      vec3 air=mix(vec3(.297,.463,.531),vec3(.669,.796,.882),high);
      vec3 pane=mix(air,vec3(1.,.97,.799),glint*(.33+.339*high));
      pane*=mix(vec3(.985),vec3(.624,.472,.791),uHour);
      float raw=.074+.173*high+.046*glint+.318*edge*edge;
      float sunbeam=smoothstep(.989,.999,dot(reflected,uSun));
      final=mix(final,pane,raw)+vec3(.282,.171,.082)*sunbeam*sun;
      float lantern=smoothstep(.015,.174,c.r-c.b);
      final=mix(final,vec3(1.,.747,.352),uHour*lantern*.788);
   }
#endif
#if defined(PAINT_FIXED) || defined(PAINT_STONE)
   if(uKind>1.5&&uKind<3.5&&p.y>31.52&&p.y<45.81&&uNoPaint<.5){
      vec3 rootUV=(5.*p+vec3(143.5,-151.5,145.5))/vec3(256.,80.,256.);
      if(all(lessThan(abs(rootUV-.5),vec3(.497)))){
        float collar=texture(uWood,rootUV).r;
        float black=smoothstep(.294,.894,collar);
        vec3 stain=washes((p.xy*vec2(.824,1.239)+p.z*vec2(-.468,.746))*2.41);
        float mineral=smoothstep(.459,.628,stain.r*.493+stain.g*.308+stain.b*.199+.176*(collar-.59));
        float spread=smoothstep(.087,.469,collar);
        float green=spread*min(.664, (.31+.449*black)*mineral);
        final=mix(final,final*vec3(.566,.713,.339)+vec3(.021,.035,.014),green);
        final*=vec3(1.)-vec3(.477,.454,.378)*black;
        final*=1.-.127*spread+.051*stain.g*spread;
      }
   }
#endif
   final+=vec3(.064,.057,.042)*pow(edge,3.)*sun;
#if defined(PAINT_FIXED)
   if(abs(uKind-4.)<.5&&p.y<.53&&uNoPaint<.5){
      vec3 key=normalize(vec3(.43,-.838,.212));
      float skyLight=dot(key,N)*.34+.61;
      float splinter=smoothstep(.36,.69,.43*detail.g+.571*big.r);
      float exposed=smoothstep(.0,8.,-p.y);
      vec3 wood=c*vec3(.966,.837,.771)*(.628+.458*splinter)*skyLight;
      wood+=vec3(.061,.068,.044)*smoothstep(.614,.777,washes(p.xz*.25+p.y*.061).b);
      vec3 blue=vec3(.057,.11,.149)*(.59+.29*skyLight)+vec3(.049,.046,.031)*edge;
      final=mix(final,wood+blue+vec3(.103,.069,.036)*s*exposed,.751+.196*exposed);
   }
#endif
#if defined(PAINT_STONE)
   if(abs(uKind-6.)<.5&&uNoPaint<.5){
     vec3 skyKey=normalize(vec3(uSun.x,-.46,uSun.z));
     float reflected=pow(sat01(dot(N,skyKey)),1.6);
     float exposed=smoothstep(.6,15.,-p.y);
     float shine=pow(sat01(dot(N,normalize(skyKey+normalize(cameraPosition-p)))),22.);
     float seam=smoothstep(28.3,28.41,length(p));
     vec3 metal=c*(.239+.291*exposed+.398*reflected);
     vec3 cool=metal*vec3(.74,.898,1.14)+vec3(.027,.038,.068)+vec3(.139,.124,.093)*shine;
     cool=mix(cool,cool*vec3(1.22,.873,.91)+vec3(.053,.016,.029),uHour);
     float lap=smoothstep(.18,1.63,-p.y);
     float overlay=smoothstep(.452,.73,m*.54+big.g*.46);
     cool*=mix(vec3(1.),vec3(.742,.847,.921),lap*(.85-.46*overlay));
     // The meridian plates reflect the bright cloud deck in a broken
     // band. Patina gathers along the actual curved lips and riveted keys.
     vec3 eye=normalize(cameraPosition-p);
     float edgeView=1.-abs(dot(eye,N));
     vec3 viewRay=reflect(-eye,N);
     vec3 bank=washes(viewRay.xz*.598+viewRay.y*vec2(-.139,.652)+.039*big.bg);
     float gleam=smoothstep(.423,.697,bank.g+.19*(bank.b-.5));
     float horizon=1.-smoothstep(.054,.493,abs(viewRay.y+.156+.24*(bank.r-.5)));
     float plate=smoothstep(.936,.999,abs(dot(normalize(p),N)));
     float rainline=smoothstep(.57,.768,.56*detail.g+.44*big.r);
     float lightDeck=(.25+.75*gleam)*(.361+.59*horizon)*(.298+edgeView);
     cool+=mix(vec3(.054,.183,.224),vec3(.409,.211,.084),uHour)*lightDeck*exposed;
     cool=mix(cool,cool*vec3(.428,.724,.97),plate*rainline*.69);
     cool+=vec3(.284,.167,.073)*(1.-plate)*(.309+.811*overlay)*exposed*seam;
     final=mix(final,cool,.886)*mix(.574,.566+.434*exposed,seam);
   }
   // Light from the cloud deck enters the berth from below. The opening
   // is the source of the fill, so the vaulted arch returns stay darker.
#endif
   if(p.y<11.6&&r>28.53&&!(uKind>5.5&&uKind<6.5)&&uNoPaint<.5){
      vec2 delta=max(vec2(0.),abs(p.xz-vec2(.0,-38.4))-vec2(17.25,5.25));
      float under=1.-smoothstep(-.52,.721,p.y);
      float inward=smoothstep(28.56,31.77,r)*(1.-smoothstep(46.,49.08,r));
      float dock=exp(-length(delta)*.23)*(.676+.324*inward);
      float roof=1.-smoothstep(8.8,11.38,p.y);
      vec3 direction=vec3(clamp(-p.x,-2.,2.),-4.48-max(0.,p.y),clamp(-38.4-p.z,-4.2,4.2));
      float skyWindow=dot(N,normalize(direction))*.59+.41;
      float look=smoothstep(-.12,.8,skyWindow);
      float bounce=roof*(under*(.496+.34*look)+(.68+.63*look)*dock*(1.-under*.76));
      float light=mix(1.,.743,uHour)*max(.0,1.-sun)*bounce;
      float doorway=1.-smoothstep(29.95,31.25,r);
      float room=doorway*smoothstep(.18,1.02,p.y);
      float angle=atan(p.x,-p.z);
      float quay=(1.-smoothstep(.43,.75,abs(angle)))*smoothstep(28.88,30.2,r)*(1.-smoothstep(46.,48.9,r));
      float gap=length(delta);
      float edgeRise=1.-smoothstep(.187,1.57,gap);
      float nearLip=(1.-smoothstep(-.09,1.2,p.y))*edgeRise*quay;
      float shade=1.-smoothstep(5.03,10.11,p.y);
      float headroom=(1.-shade)*quay;
      float floorPlane=1.-smoothstep(.0,.39,abs(p.y-1.25));
      float apron=quay*floorPlane*max(0.,N.y);
      vec3 reflectance=mix(vec3(.61,.84,1.),vec3(1.,.66,.422),uHour);
      vec3 rimColor=reflectance*vec3(.18,.207,.216)+vec3(.113,.075,.014)*smoothstep(.3,.99,look);
      if(abs(uKind-9.)<.5)rimColor+=vec3(.361,.283,.173);
      final=final*(1.-.17*inward*roof)+light*(c*rimColor+.041);
      final+=under*vec3(.064,.093,.142)*(.55+.45*look)*smoothstep(39.,51.,r);
      // The broad skirt masks the scattered bounce except at the lip
      // of the well. Farther from it, read the braces as a single weight.
      float eaves=under*(1.-.841*quay)*smoothstep(29.97,34.73,r);
      float shadowBay=smoothstep(37.,46.,r)*(1.-smoothstep(48.7,50.53,r));
      final*=1.-eaves*(.248+.199*shadowBay-.089*detail.r);
      final+=vec3(.013,.022,.039)*eaves;
      // Warmer reflected light strikes the lip; cooler values recede to the
      // ceiling. Angle and parallax keep the top beam separate from the sill.
      vec3 gold=mix(vec3(1.,.881,.616),vec3(1.,.552,.273),uHour);
      final*=1.-.348*headroom;
      final+=quay*shade*look*(1.-.88*room)*vec3(.036,.063,.073);
      final+=nearLip*(gold*c*.353+vec3(.047,.043,.039))*(.68+.32*look);
      final*=1.-.712*room;
      // Light returned by the north arch, broken up by the crowns of the
      // piers. The three bands appear across the quay and on the reveals.
      vec2 beam=vec2(p.x-.214*(p.z+42.2)-.19*p.y,p.y+.468*(p.z+38.4));
      float quoin=min(abs(beam.x),min(abs(beam.x-9.4),abs(beam.x+9.4)));
      float line=quoin+max(0.,beam.y-5.72)*.71+.406*grit;
      float key=1.-smoothstep(1.24,2.54,line);
      float innerLight=quay*key*smoothstep(-.78,1.27,p.y)*(1.-room);
      float aperture=dot(N,normalize(vec3(.032,.282,-1.)))*.49+.51;
      final+=innerLight*gold*(.079+.224*c)*max(.06,aperture)*(1.-sun*.82)*(.41+.59*shade);
      final+=apron*gold*(.075+.174*key)*(.69+.36*grit);
      if(abs(uKind-9.)<.5){
         float patina=clamp((c.g-c.r)*6.8+.61,0.,1.);
         vec3 metal=mix(vec3(.928,.577,.264),vec3(.182,.476,.418),patina);
         float gleam=(.425+.38*key+.467*edge+.31*look);
         final=mix(final,metal*gleam+vec3(.055,.119,.131),.625*(.57+.43*shade));
      }
      // Indirect light from the two large gate openings and a broken
      // rhythm of smaller windows. Their reflected colour glances off the
      // column bases and the wet joints between paving courses.
      if(p.y>.76&&r>30.34){
         float phi=degrees(atan(p.x,p.z));
         float incidence=smoothstep(30.43,45.7,r)*(1.-smoothstep(46.94,49.27,r));
         float spill=mix(.445,1.25,incidence);
         float ob=abs(p.x)*.0361+.19*p.y;
         float shift=phi+ob*.8-.72;
         float arch=min(abs(shift+81.),abs(shift-45.));
         float narrow=min(min(abs(shift+117.),abs(shift-117.)),min(abs(shift+27.),abs(shift+63.)));
         float beams=max(1.-smoothstep(3.18,6.48,arch),.773*(1.-smoothstep(1.013,5.196,narrow)));
         float facing=.49+.51*dot(N,normalize(vec3(p.x,29.,p.z)));
         float lit=beams*spill*(1.-sun*.87)*(1.-quay)*(.373+.64*facing);
         vec3 skyBounce=mix(vec3(.462,.817,1.),vec3(1.,.683,.354),uHour);
         final+=skyBounce*(.074+c*.36)*lit*shade;
         final+=skyBounce*vec3(.024,.029,.032)*spill*(1.-quay)*shade;
         float routeWet=smoothstep(.47,.632,big.r*.45+.293*big.b+.257*detail.g);
         float graze=pow(1.-clamp(dot(normalize(cameraPosition-p),N),0.,1.),4.);
         vec3 wet=skyBounce*(.03+lit*.31)*graze*(.371+.753*routeWet);
         final+=wet*floorPlane*max(.0,N.y);
          if(abs(phi)<151.&&r>35.5&&r<44.2&&p.y<5.63){
            float n=floor((radians(phi)+.032)/radians(20.)+.5);
            float a=radians(n*20.)-.032;
            float mod3=sign(n)*mod(abs(n),3.);
            float scale=abs(mod3)<.4?1.28:.92;
            float b=a+.241*scale;
            vec2 foot=38.83*vec2(sin(a),cos(a));
            vec2 point=foot+(.68*scale+.693)*vec2(sin(b),cos(b));
            vec3 ray=vec3(point.x,2.434+.058*mod3,point.y)-p;
            float d=dot(ray,ray);
            float reach=.785/(.501+d)*(1.-smoothstep(2.74,8.67,d));
            float direction=max(0.,dot(normalize(ray),N));
            float facing=smoothstep(-.49,.33,dot(normalize(p.xz-foot),vec2(sin(b),cos(b))));
            vec3 beam=vec3(.916,.467,.168)*(.73+.284*uHour);
            vec3 mirror=reflect(-normalize(cameraPosition-p),N);
            float shine=pow(max(.0,dot(mirror,normalize(ray))),17.);
            final+=beam*reach*facing*((.054+direction*.281)*(.74+.531*c)+shine*.297);
          }
         if(phi< -69.&&phi> -149.&&p.y<3.08){
            float k=floor(clamp((phi+145.)/5.8+.5,0.,11.));
            float side=(k==1.||k==2.||k==4.||k==7.||k==8.||k==10.)?1.:-1.;
            float H=(k==2.||k==7.)?.374:mod(k,3.)>.1?.242:.164;
            float angle=radians(5.8*k-145.);
            vec2 pos=(36.37+.502*side)*vec2(sin(angle),cos(angle));
            vec3 lamp=vec3(pos.x,1.25+H,pos.y);
            float az=radians(-77.956);
            vec2 radial=vec2(sin(az),cos(az)),along=vec2(radial.y,-radial.x);
            float station=clamp(floor((dot(p.xz,radial)-38.99)/3.25+.5),0.,2.);
            float flank=station==1.?-1.:sign(dot(along,p.xz));
            pos=radial*(38.99+3.25*station)+along*.552*flank;
            vec3 signal=vec3(pos.x,station==1.?1.639:1.483,pos.y);
            if(distance(signal,p)<distance(lamp,p))lamp=signal;
            vec3 ray=lamp-p;
            float d2=dot(ray,ray);
            float reach=.103/(.101+d2)*(1.-smoothstep(.723,1.514,d2));
            float crown=.75+.25*max(0.,dot(N,normalize(ray)));
            final+=vec3(.723,.38,.087)*reach*crown*(1.+.391*uHour);
            vec3 glint=normalize(reflect(-normalize(cameraPosition-p),N));
            final+=vec3(.421,.189,.054)*pow(max(0.,dot(glint,normalize(ray))),12.)*reach;
         }
      }
      final+=vec3(-.009,.011,.053)*headroom;
      final+=vec3(.083,.124,.171)*under*smoothstep(30.,42.,r)*(.43+.42*look);
   }
#if defined(PAINT_WATER)
   if(uKind>48.5&&uKind<50.5&&uNoPaint<.5){
      float north=step(p.z,0.);
      float west=step(p.x,0.)*(1.-north);
      float theta=radians(9.858-146.118*north-76.703*west);
      vec2 radial=vec2(sin(theta),cos(theta));
      float side=abs(dot(p.xz,vec2(radial.y,-radial.x)));
      vec2 local=vec2(side-.223*north,dot(p.xz,radial)-mix(31.735,39.928,west)+mix(1.085,1.02,west));
      float rill=length(local);
      float seconds=uTime;
      vec3 core=washes(p.xz*6.43+vec2(.19,.071)*seconds);
      vec3 rock=washes(p.zx*18.761+vec2(-.181,.09)*seconds);
      if(uKind<49.5){
         float wave=sin(rill*134.-8.338*seconds+1.837*core.r+.33*rock.g);
         float foam=1.-smoothstep(.032,.106,rill-.028*core.g+.028*rock.r);
         vec3 V=normalize(cameraPosition-p);
         float edge=pow(clamp(1.-V.y,0.,1.),2.);
         vec3 deep=mix(vec3(.027,.183,.228),vec3(.113,.452,.429),.36*core.g+.55*rock.g+.09*wave);
         final=mix(deep,vec3(.365,.671,.689),.58*edge+.14*core.b+.267*foam);
         final+=vec3(.271,.342,.317)*smoothstep(.729,.971,wave)*(1.-smoothstep(.05,.264,rill));
         final+=foam*(.336+.31*rock.b)+.19*smoothstep(.72,.791,core.g);
      }else{
         float angle=abs(dot(normalize(cameraPosition-p),N));
         float fresnel=pow(1.-clamp(angle,0.,1.),2.);
         float t=vInk.y;
         if(t>5.5){
            float v=t-6.,lane=floor(vInk.x+.5);
            vec3 drop=washes(vec2(.451*lane+.166*vInk.x,1.066*(v-1.317*seconds)));
            float wave=.7*drop.b+.3*drop.g;
            float body=smoothstep(.307,.565,wave)*smoothstep(.109,.493,v);
            opacityOut=body*(.557+.365*fresnel);
            final=mix(vec3(.394,.792,.865),vec3(.973,.989,.978),.387+.392*up+.217*fresnel);
         }else if(t>3.5){
            final=mix(vec3(.53,.812,.869),vec3(1.,1.,.991),.13+.72*up+.148*fresnel);
         }else if(t>1.5){
            float roil=clamp(.178+.34*rock.b+.35*core.r+.21*fresnel+.19*sin(t*12.),.0,1.);
            float seam=smoothstep(.716,.965,t-2.);
            final=mix(vec3(.117,.57,.63),vec3(.973,.996,.943),min(.99,roil+.193*seam));
         }else{
            // The body of the jet transmits the masonry behind it. White
            // accents ride the flow, separated by slower, thicker lenses.
            if(!gl_FrontFacing)discard;
            float flow=t-1.368*seconds;
            vec3 moving=washes(vec2(vInk.x*.184+.411,flow*.47+vInk.x*.053));
            vec3 cut=washes(vec2(vInk.x*.614+.127*moving.b,flow*.836+t*.085));
            float sheen=.25*moving.r+.347*moving.b+.213*cut.b+.19*cut.g;
            float seam=vInk.x-.422+.83*(cut.g-.55)+.37*(moving.b-.5);
            float line=1.-smoothstep(.061,.189,abs(seam));
            float flick=smoothstep(.326,.597,.64*moving.g+.36*cut.b);
            float fluted=abs(vInk.x+.514-.489*(moving.r-.45)+.027*sin(14.*flow));
            float shard=1.-smoothstep(.031,.117,fluted);
            float ribbon=smoothstep(.273,.684,.53*cut.g+.47*moving.r)*shard;
            float bubble=smoothstep(.338,.649,.614*cut.g+.386*moving.b)*smoothstep(.19,.97,t);
            float edge=fresnel*(.524+.476*flick);
            float shine=clamp(.068+.59*smoothstep(.34,.687,sheen)+.71*edge+.34*line,.0,1.);
            vec3 tint=mix(vec3(.033,.299,.347),vec3(.578,.912,.871),shine);
            vec3 reflected=mix(vec3(.192,.561,.721),vec3(.868,.994,1.),.17+.75*up);
            final=mix(tint,reflected,.164+.492*edge);
            float flash=clamp(.78*line*flick+.73*smoothstep(.456,.695,sheen)+.517*bubble+1.12*ribbon,.0,1.);
            final=mix(final,vec3(.927,.999,.952),flash);
            opacityOut=min(.971,.364+.493*edge+.612*flash+.108*line+.178*bubble+.132*shard);
            if(uUnderwaterOn>.5){
               vec2 uv=gl_FragCoord.xy*uScreenPixel;
               vec3 normalV=mat3(viewMatrix)*N;
               float z=isOrthographic?380.*gl_FragCoord.z:1./gl_FragCoord.w;
               vec2 offset=normalV.xy*(.0134+.007*cut.r)/max(1.,z*1.42);
               vec4 ground=texture2D(uUnderwaterTex,clamp(uv-offset,.001,.999));
               float behind=readDepth(ground.a)-z;
               float bend=.273*(1.-flash)*smoothstep(.0,.045,behind)*(1.-smoothstep(.89,2.06,behind));
               final=mix(final,ground.rgb,bend);
               opacityOut+=bend*(1.-opacityOut);
            }
            final=mix(final,vec3(.962,.997,.979),smoothstep(.702,1.097,t)*(.441+.429*rock.r));
            opacityOut*=1.-smoothstep(.99,1.032,t);
         }
      }
      final*=.894+.124*sun;
   }
#endif
#if defined(PAINT_STONE)
   if(uKind>47.5&&uKind<48.5&&uNoPaint<.5){
      vec2 cell=p.xz*3.76;
      cell.x+=.5*mod(floor(cell.y),2.);
      vec2 seam=abs(fract(cell)-.5);
      float lo=1.-smoothstep(.456,.497,max(seam.x,seam.y));
      float sand=.49*big.g+.37*detail.g+.14*grit;
      final=(vec3(.013,.024,.039)+c*vec3(.217,.271,.344)*(.76+.48*sand))*(.716+.28*lo);
      final+=vec3(.237,.186,.117)*sun;
   }
#endif
#if defined(PAINT_FIXED)
   if(r<30.11&&p.y>.74&&p.y<31.93&&uKind<1.5&&uNoPaint<.5){
      float d=1.-smoothstep(27.8,30.11,r);
      final=mix(final,vec3(.023,.049,.092)+c*vec3(.064,.114,.175),d*.896);
   }
#endif
#if defined(PAINT_FIXED) || defined(PAINT_GARDEN)
   if(uScreen>6.5&&uNoPaint<.5){
      // A tapered branch is wood, even in the mass of the distant
      // crown. Let light turn across its curve, not across a leaf atlas.
      vec3 pores=surfaceWash(p*1.817,N);
      vec3 stain=surfaceWash(p*6.91,N);
      float moss=smoothstep(.334,.744,.487*pores.g+.257*stain.g+.256*N.y);
      float ridges=smoothstep(.253,.716,.514*pores.b+.486*stain.r);
      float line=smoothstep(.318,.694,.438*pores.r+.562*stain.g);
      float sky=.3+.348*N.y+.31*max(0.,dot(N,uSun))+.126*ridges;
      vec3 wood=mix(vec3(.049,.054,.068),vec3(.272,.169,.095),.18+.643*line);
      wood=mix(wood,mix(vec3(.071,.147,.131),vec3(.247,.293,.119),ridges),moss*.869);
      wood*=.732+.429*clamp(sky,0.,1.)+.176*sun;
      wood+=vec3(.168,.11,.064)*smoothstep(.61,.812,sky)*ridges;
      float far=smoothstep(3.6,14.2,distance(cameraPosition,p));
      final=mix(wood+vec3(.011,.018,.032),vec3(.059,.209,.169)*(.71+.29*sun),far);
   }else if(foliage){
      final.g+=.032*sun;
      if(uScreen>4.1&&uScreen<4.5&&uNoPaint<.5&&uLeafVein<.5){
         // Brush several sprays with the same moving pool of sunlight.
         // Leaf-scale paint stays attached to the fork, including the
         // undersides which are often seen almost straight overhead.
         vec2 space=p.xz+p.y*vec2(.521,-.695);
         vec3 stroke=texture2D(uFan,space*.827).rgb;
         vec3 tuft=texture2D(uFan,(p.xy-.397*p.z)*.293).rgb;
         float brush=smoothstep(.25,.721,.453*stroke.g+.261*tuft.r+.286*stroke.r);
         float fade=smoothstep(.23,.834,sun*.413+max(0.,up)*.201+.246*tuft.g+.141*stroke.r);
         vec3 soft=mix(vec3(.009,.063,.058),vec3(.068,.243,.127),.29+.41*brush+.26*tuft.b);
         vec3 sparkle=mix(vec3(.117,.282,.087),vec3(.494,.694,.111),.54*brush+.46*tuft.g);
         float light=smoothstep(.143,.774,final.g)*.564+.436*fade;
         final=mix(final,mix(soft,sparkle,light),.299);
         final*=.891+.22*brush+.096*tuft.b;
      }
      if(p.y>40.91&&uNoPaint<.5){
          // A soft sky dome smooths over the hard normals of neighbouring
          // shoots. Three projections keep the paint legible all the way
          // from a vertical hanging twig to the horizontal top of the crown.
          float high=smoothstep(44.42,61.,p.y);
          vec3 f=abs(N);
          vec3 weights=f*f;
          weights/=dot(weights,vec3(1.));
          vec3 drift=washes((p.xz+vec2(.17,-.315)*p.y)*.0481);
          vec3 bark=washes((p.xy+vec2(.732,-.19)*p.z)*.0556);
          vec3 stem=.518*drift+.482*bark;
          vec3 j=p*.107+.043*(stem-.5);
          vec3 strokes=texture2D(uFan,vec2(j.z,j.y)+vec2(.326,.113)).rgb*weights.x
             +texture2D(uFan,vec2(.897*j.x+.408*j.z,.897*j.z-.408*j.x)).rgb*weights.y
             +texture2D(uFan,vec2(.962*j.x-.291*j.y,.962*j.y+.291*j.x)+.61).rgb*weights.z;
          vec3 tips=texture2D(uFan,j.xy*2.391+j.z*vec2(.513,-.827)+.11*stem.rg).rgb;
          float stroke=smoothstep(.21,.743,.915*strokes.r+.085*tips.r);
          float tip=smoothstep(.362,.684,.719*strokes.b+.281*tips.b);
          float brush=smoothstep(.296,.73,.636*strokes.g+.216*stem.g+.148*drift.r);
          float fold=smoothstep(.359,.674,stem.r*.694+.306*stem.g+.129*(brush-.5)
             +.097*cos(.61*p.x+.26*p.z-.419*p.y)+.061*sin(.73*p.z-.498*p.x+.483*p.y));
          vec2 crownUV=(p.xz+vec2(2.65,5.3)+.183*(stem.gb-.5))*(1./64.)+.5;
          vec4 shape=texture2D(uBower,crownUV);
          vec2 incl=(shape.rg-.5)*1.87;
          float nearTop=1.-smoothstep(.183,3.19,41.+22.*shape.b-p.y);
          vec3 hill=normalize(vec3(incl.x,sqrt(max(.078,1.-dot(incl,incl))),incl.y));
          float lamp=.163+.808*max(0.,dot(hill,uSun));
          vec3 outward=normalize(vec3((p.x+3.77)*.044,.221+.82*high,(p.z+4.641)*.063));
          float quadrant=smoothstep(-.113,.817,dot(uSun,outward));
          vec2 lee=normalize(uSun.xz+.0003);
          float arcHeight=texture2D(uBower,crownUV+lee*(2.6/64.)).b*22.+41.;
          float overhang=smoothstep(.234,3.484,arcHeight-p.y+.421*stem.g);
          float fade=clamp(.131+.723*quadrant+.241*fold-.379*overhang,.067,1.);
          float platform=nearTop*(.614*lamp+.386*shape.a)*(.486+.741*fade);
          // Keep one readable band of light per branch. Reserve amber
          // accents for the leaves which break that band's outline.
          float shelf=smoothstep(.302,.76,.403*fold+.41*shape.a+.31*sun-.196*overhang);
          float ridgeLight=clamp(.129*high+.319*platform+.139*sun+.088*fold+.239*fade+.182*shelf
             + .093*(brush-.5)+.096*(stroke-.422)-.12,.0,1.);
          vec3 leaf=mix(vec3(.025,.109,.18),vec3(.046,.332,.313),smoothstep(.015,.37,ridgeLight));
          leaf=mix(leaf,vec3(.131,.501,.318),smoothstep(.255,.532,ridgeLight));
          leaf=mix(leaf,vec3(.432,.664,.283),smoothstep(.464,.79,ridgeLight));
          leaf=mix(leaf,vec3(.817,.848,.397),smoothstep(.716,.992,ridgeLight));
          leaf+=vec3(.059,.056,.031)*(brush-.426);
          leaf+=vec3(.126,.131,.084)*(stroke-.43)*(.663+.429*sun);
          leaf+=vec3(.152,.139,.096)*tip*(.364+.579*sun+.284*ridgeLight);
          leaf+=vec3(-.047,-.017,.062)*(1.-fold)*(.391+.609*high);
          leaf+=vec3(.061,.034,-.052)*fold*ridgeLight;
          float natural=abs(uKind-5.)<.5?1.:0.;
          float veil=(.49+.164*nearTop+.087*high)+.109*natural;
          final=mix(final*vec3(.853,.961,.972),leaf,veil)*(1.-.196*natural);
          final+=vec3(.027,.039,.059)*(1.-fade)*(.347+.762*high);
          float gold=smoothstep(.612,.897,ridgeLight)*smoothstep(.45,.927,tip);
          final+=vec3(.253,.161,.061)*gold;
          final*=.937+.093*shelf;
          // Smaller leaf groups catch skylight under the dense crown.
          float inside=smoothstep(38.,45.,cameraPosition.y)*(1.-smoothstep(1.5,13.6,distance(cameraPosition,p)));
          if(inside>.001){
             vec3 paint=texture2D(uFan,(p.xy+vec2(.72,-.54)*p.z)*.941).rgb;
             vec3 fleck=texture2D(uFan,(p.xz+vec2(.411,-.397)*p.y)*3.281).rgb;
             float hole=smoothstep(.342,.74,.362*stem.r+.346*paint.g+.292*strokes.g);
             float plume=smoothstep(.217,.717,.58*paint.r+.42*fleck.r);
             float sky=clamp(.29*up+.283*hole+.154*plume+.143*stroke+.32*sun+.126*fleck.b,0.,1.);
             vec3 spray=mix(vec3(.019,.113,.161),vec3(.079,.312,.258),smoothstep(.13,.54,sky));
             spray=mix(spray,vec3(.441,.637,.282),smoothstep(.414,.921,sky));
             spray+=vec3(.239,.204,.076)*smoothstep(.579,.874,fleck.b)*plume;
             final=mix(final,spray,inside*(.59+.169*hole));
          }
      }
   }
   if(uLeafVein>.5&&vInk.y>1.47&&vInk.y<1.67&&uNoPaint<.5){
      vec3 vein=texture2D(uFan,p.xz*.846+p.y*vec2(-.666,.711)).rgb;
      vec3 accent=mix(vec3(.062,.239,.133),vec3(.286,.516,.153),vein.b);
      final=mix(final,accent,.391*smoothstep(.162,.832,vein.g));
      final*=.804+.613*vein.r;
   }
   if(uLeafVein>.5&&vInk.y>2.91&&uNoPaint<.5){
      float u=abs(vInk.x),t=vInk.y-3.;
      float edgeFade=1.-smoothstep(.058,.076+fwidth(u)*.43,u);
      float rib=abs(fract(t*6.2-.71*u+.041*cos(10.5*t))-.5);
      float vein=(1.-smoothstep(.017,.071+fwidth(rib)*.38,rib))*(1.-smoothstep(.144,.641,fwidth(rib)));
      vec3 brush=washes(p.xz*44.+p.y*vec2(19.,7.6));
      final=mix(final,c*vec3(.78,1.14,.748),.17*sun+.083);
      final+=vec3(.223,.187,.053)*(edgeFade*.612+vein*.368)*(.381+.617*sun)*smoothstep(.0,.37,t);
      final*=.856+.198*brush.r+.112*t;
   }
   if(uLeafVein>.5&&vInk.y< -3.75&&uNoPaint<.5){
      // Small folded rosettes along the old reservoir. Both faces pick
      // up skylight. Backlit edges stay thin even at walking distance.
      float t=clamp(vInk.y+5.,0.,1.),x=abs(vInk.x);
      vec3 paint=washes(p.xz*8.31+p.y*vec2(2.36,3.9));
      float light=clamp(.45*sun+.22*abs(N.y)+.18*abs(s)+.26*t+.15*(paint.r-.5),0.,1.);
      vec3 blade=mix(vec3(.009,.093,.067),vec3(.112,.35,.123),smoothstep(.15,.76,light));
      blade=mix(blade,vec3(.396,.571,.112),smoothstep(.59,1.,light)*(.34+.5*t));
      float rib=1.-smoothstep(.006,.049+min(.18,.56*fwidth(x)),x);
      float stripe=abs(fract(5.31*t-.899*x)-.5);
      float vein=(1.-smoothstep(.024,.108,stripe))*(1.-smoothstep(.07,.321,fwidth(stripe)));
      blade+=vec3(.118,.138,.047)*(.63*rib+.207*vein)*smoothstep(.08,.441,t);
      final=blade*(.648+.348*t+.193*paint.b)+vec3(.004,.009,.012);
   }else if(uLeafVein>.5&&vInk.y< -1.51&&uNoPaint<.5){
      // The secondary veins fan gently from the petiole into five lobes.
      vec2 uv=vec2(abs(vInk.x),vInk.y+3.);
      float dx=uv.x,t=uv.y;
      float fall=.78+.21*cos(4.33*t);
      float ridge=min(abs(dx-.012*sin(t*6.39)),min(abs(t-.067-.397*dx),abs(t-.071+.187*dx)));
      float start=.019*fall+.012;
      float weight=1.-smoothstep(.002,start+min(.04,fwidth(ridge)),ridge);
      float reach=abs(t-.184-.295*dx);
      weight+=.39*(1.-smoothstep(.006,.021,reach))*smoothstep(.019,.253,dx);
      float hole=smoothstep(-.025,.116,t);
      float bough=abs(fract(5.23*t-1.781*dx+.119*sin(8.14*t))-.5);
      float reflectance=1.-smoothstep(.022,.141,bough);
      float side=reflectance*hole*exp(-5.7*dx);
      vec3 stroke=washes(uv*.71+p.xz*13.9);
      float glaze=smoothstep(.387,.713,.653*stroke.r+.347*stroke.g);
      final=final*vec3(.896,.947,.967)*(.863+.193*glaze)+vec3(.003,.017,.032)*(.75+.25*glaze);
      final+=vec3(.226,.127,.046)*(.566+.291*sun)*(.656*weight+.34*side);
      final+=vec3(.032,.034,.007)*smoothstep(.56,1.,dx+.226*glaze);
   }
   if(abs(uKind-12.)<.5&&uNoPaint<.5)final=mix(final,c*vec3(.96,1.07,.77),.58);
#endif
#if defined(PAINT_GARDEN) || defined(PAINT_STONE)
   if(uKind>12.5&&uKind<14.5){
      float key=.58+.47*sat01(dot(N,normalize(vec3(.5,.15,-.67))))+.15*up;
      vec3 stock=mix(c,vec3(.328,.556,.641),.14);
      final=stock*key+vec3(.023,.057,.098)*(.8+.2*up)+vec3(.081,.092,.062)*edge;
      if(uKind>13.5){
         // Two value groups like the travellers' coats. A warm reflected
         // plane sits beside the cooler fold instead of a plastic rim.
         float hall=smoothstep(-34.4,-31.37,p.z);
         float turn=max(.0,N.z);
         vec3 lightDir=normalize(vec3(-.57,.77,.17+.44*hall));
         float key=dot(N,lightDir);
         float high=smoothstep(-.085,.062,key);
         float sheen=smoothstep(.44,.67,dot(N,normalize(vec3(.49,.69,-.73))));
         float face=step(1.,vInk.y);
         float feet=1.-smoothstep(1.274,1.367,p.y);
         float sight=1.-smoothstep(.48,1.73,distance(cameraPosition,p));
         vec2 cloth=vec2(fract(vInk.x),fract(vInk.y));
         vec3 grain=washes(cloth*1.86+.014);
         vec3 weave=washes(cloth*vec2(6.2,3.8)+.066*grain.gr);
         float fiber=dot(grain-.5,vec3(.44,.38,.18))+.58*(weave.r-.5);
         vec3 shade=mix(vec3(.421,.486,.614),vec3(.942,.901,.848),high);
         shade+=vec3(.161,.156,.133)*max(key,0.)+vec3(.176,.091,.052)*turn*hall;
         shade+=vec3(.136,.097,.087)*(1.-up);
         vec3 reflection=mix(vec3(.426,.617,.805),vec3(.982,.689,.416),hall*turn);
         final=c*shade+vec3(.014,.017,.029)+.077*reflection*sheen;
         final+=c*face*vec3(.039,.063,.074);
         final*=1.+fiber*sight*(.486-.271*face);
         final*=1.-.22*feet;
         float edgePaint=smoothstep(.493,.86,edge);
         final=mix(final,vec3(.027,.019,.031)+.175*c,edgePaint*sight*.566);
         final+=.063*mix(vec3(.347,.514,.748),vec3(.841,.605,.324),hall)*up*(1.-sight);
      }
   }
#endif
#if defined(PAINT_WATER)
   if(uKind>6.5&&uKind<7.5&&uNoPaint<.5){
      vec3 V=normalize(cameraPosition-p);
      vec3 swell=washes(.267*p.xz+uTime*vec2(.021,-.034));
      vec3 jitter=washes(mat2(.8,.6,-.6,.8)*p.xz*1.237+uTime*vec2(-.067,.038)+.091*swell.rg);
      float wingTrail;
      vec4 impact=waterMotion(p,wingTrail);
      vec2 gust=mat2(.93,-.37,.37,.93)*p.xz;
      vec3 lace=washes(gust*3.63+.128*jitter.br+uTime*vec2(.107,-.075));
      float detailFade=1.-smoothstep(.007,.037,length(fwidth(gust)));
      vec2 displacement=.142*(swell.rg-.5)+.079*(jitter.br-.5)+impact.xy;
      if(uTarn>.5){
         displacement*=.654;
         displacement+=.018*(washes(vec2(p.x*1.37,p.z*5.39)+.161*jitter.rg+
           vec2(.023,-.122)*uTime).gb-.5);
      }
      float wake=0.;
      float swimmer=0.;
      vec2 shoreAt=uWalker.xz;
      if(uWalker.w>.5)for(int j=0;j<2;j++){
        vec4 actorAt=j==0?uWalker:uCompanion;
        if(actorAt.w<.5||dot(p.xz-actorAt.xz,p.xz-actorAt.xz)>.48)continue;
        vec4 motion=j==0?uGlide:uCompanionGlide;
        // Air from the pendant parts the reflection into two broken,
        // trailing arcs. The centre stays clear enough to see the carp.
        float breeze=motion.w*(1.-smoothstep(.129,.531,abs(p.y-actorAt.y)));
        if(breeze>.001){
           vec2 offset=p.xz-actorAt.xz;
           float lane=dot(offset,motion.xy);
           float crosswind=dot(offset,vec2(-motion.y,motion.x));
           float pace=smoothstep(.21,6.73,motion.z);
           float radius=length(vec2(lane+.044*pace,crosswind*(1.+.432*pace)))+.533*pace*lane;
           float load=breeze*(1.-smoothstep(.097,.439,radius))*(1.-smoothstep(.3,.648,length(offset)));
           float arc=radius*10.9-1.195*uTime+.162*(jitter.g-.49)+.068*sin(34.*crosswind+.93*uTime);
           float crest=1.-smoothstep(.017,.131,abs(fract(arc)-.5));
           float foam=smoothstep(.039,.129,radius)*(.43+.57*jitter.b);
           wake+=load*(.239+.966*foam*crest);
           displacement+=offset*vec2(.026,.039)*sin(arc*6.283)*load;
        }
        if(uTarn>.5){
           vec2 d=p.xz-actorAt.xz;
           float depth=p.y-actorAt.y;
           float contact=smoothstep(.001,.026,depth)*(1.-smoothstep(.111,.15,depth));
           if(contact>0.&&dot(d,d)<.216){
              float immersion=contact*smoothstep(.032,.085,depth);
              // While fording, each ankle pushes a separate crescent.
              // Shift towards the knee as the water rises, then hand
              // the displaced surface to the single swimming wake.
              if(depth<.09&&dot(d,d)<.029){
                 vec3 footA=j==0?uLSole:uCompanionL;
                 vec3 footB=j==0?uRSole:uCompanionR;
                 float damp=contact*(1.-smoothstep(.049,.09,depth));
                 for(int foot=0;foot<2;foot++){
                    vec3 sole=foot==0?footA:footB;
                    float press=smoothstep(-.002,.014,p.y-sole.y);
                    vec2 leg=p.xz-mix(sole.xz,actorAt.xz,.62*smoothstep(.003,.077,depth));
                    float radius=length(leg);
                    float arc=radius+.0037*(lace.r-.47)+.0017*sin(uTime*5.3+float(foot)*2.);
                    float ring=sin(274.*arc-uTime*7.43);
                    float lip=1.-smoothstep(.0012,.0061,abs(arc-.014));
                    float rip=smoothstep(.69,.97,ring)*smoothstep(.017,.029,radius);
                    float fade=damp*press*(1.-smoothstep(.017,.071,radius));
                    wake+=fade*(.608*lip+.296*rip)*(.392+.676*lace.g);
                    displacement+=leg*fade*(.892*ring+.36*lip);
                 }
              }
              if(swimmer<=0.||length(d)<distance(p.xz,shoreAt)){
                 swimmer=contact;shoreAt=actorAt.xz;
              }
              // Two tapering chevrons follow the shoulders. Leave the
              // quiet centre transparent so the street stays readable.
              float speed=smoothstep(.096,2.18,motion.z);
              vec2 tangent=vec2(-motion.y,motion.x);
              float along=dot(d,motion.xy);
              float across=dot(d,tangent);
              float aft=-along;
              float tail=smoothstep(-.026,.061,aft)*(1.-smoothstep(.057,.164+.151*speed,aft));
              float train=47.*aft-uTime*5.25+1.36*sign(across)+2.11*lace.r;
              float wobble=.012*(lace.b-.5)+.003*sin(68.*across+37.*aft-uTime*4.6);
              float line=abs(across)-.014-.273*max(0.,aft)-wobble*1.7-
                 (.004+.022*max(0.,aft))*sin(train+.86*sin(24.*aft+5.71*uTime));
              float ripple=sin(237.*line+35.*aft+4.88*uTime);
              float broken=smoothstep(.314,.67,.71*lace.g+.29*jitter.r);
              float spray=1.-smoothstep(.001,.017+.039*max(0.,aft),abs(line));
              float flecks=smoothstep(.05,.9,.5+.5*sin(train+.42*sin(uTime*4.15)));
              float flare=tail*spray*speed*(.13+.89*broken)*(.46+.47*ripple)*(.27+.82*flecks);
              float roll=length(vec2(along-.013,across*1.37))+.53*wobble;
              float bow=(1.-smoothstep(.001,.012,abs(roll-.026)))*smoothstep(-.033,.026,along);
              wake+=immersion*(flare+(.082+.36*speed)*bow*(.35+.65*broken));
              displacement+=immersion*tangent*sign(across)*(.087*flare*ripple+.019*bow);
              vec4 stroke=j==0?uScull:uMateScull;
              for(int hand=0;hand<2;hand++){
                 vec2 q=p.xz-(hand==0?stroke.xy:stroke.zw);
                 float radius=length(q)+.31*wobble;
                 float fleck=1.-smoothstep(.006,.022,radius);
                 float edge=1.-smoothstep(.002,.008,abs(radius-.019));
                 float lip=immersion*(.21+.47*speed)*(.24+.76*broken);
                 wake+=lip*(.58*fleck+.67*edge);
                 displacement+=q*(4.1*lip*(edge-fleck));
                 // A softer, wider pair of eddies trails the soles. They
                 // come up as the heels open, then merge in the glide.
                 vec3 heel=j==0?(hand==0?uLSole:uRSole):(hand==0?uCompanionL:uCompanionR);
                 vec2 trail=p.xz-heel.xz+motion.xy*(.009+.006*lace.r);
                 float fan=abs(dot(trail,tangent))+.36*abs(dot(trail,motion.xy));
                 float fold=1.-smoothstep(.002,.012,abs(fan-.014+.36*wobble));
                 float skim=1.-smoothstep(.011,.044,p.y-heel.y);
                 float drift=immersion*speed*skim*(1.-smoothstep(.014,.048,length(trail)));
                 wake+=drift*(.084+.347*fold)*(.38+.73*broken);
                 displacement+=trail*(1.92*drift*fold);
              }
           }
        }
      }
      vec3 N_w=normalize(vec3(displacement.x,1.,displacement.y));
      float F=.03+.97*pow(clamp(1.-dot(N_w,V),0.,1.),4.2);
      vec3 ray=reflect(-V,N_w);
      float skyHeight=smoothstep(-.07,.89,ray.y);
      vec3 horizon=mix(vec3(.887,.965,.982),vec3(1.,.671,.378),uHour);
      vec3 zenith=mix(vec3(.198,.574,.826),vec3(.352,.319,.594),uHour);
      vec3 echo=mix(horizon,zenith,skyHeight);
      vec2 wind=ray.xz/(.29+max(.0,ray.y))+.004*uTime;
      float clouds=smoothstep(.49,.685,.71*washes(wind*.16).r+.29*washes(wind*.51).g);
      echo=mix(echo,horizon,clouds*.79);
      if(uReflect>0.&&N.y>.67){
         vec4 uv=uMirrorView*vec4(p,1.);
         vec2 q=uv.xy/max(.0001,uv.w)*.5+.5+displacement*(.089+.086*F);
         vec4 reflection=texture2D(uMirror,clamp(q,0.,1.));
         echo=mix(echo,reflection.rgb,reflection.a*uReflect);
      }
      float edgeDist=poolEdge(p.xz);
      float shoal=1.-smoothstep(.035,.62,edgeDist+.105*(swell.r-.5));
      vec3 jade=mix(vec3(.031,.409,.467),vec3(.459,.81,.667),shoal)*(.73+.27*sun);
      jade+=.044*(swell.g+jitter.b-1.);
      final=mix(jade,echo,.139+.85*sqrt(F));
      float spec=pow(max(0.,dot(ray,uSun)),96.)*sun;
      float sparkle=smoothstep(.668,.813,.43*jitter.r+.36*lace.b+.21*swell.g)*detailFade;
      vec3 gold=mix(vec3(1.,.981,.819),vec3(1.,.538,.147),uHour);
      float path=pow(max(0.,dot(ray,uSun)),13.)*uHour;
      final+=gold*(spec*(1.42+2.1*lace.b)+sun*(.28*path+(.38+1.62*path)*sparkle));
      final+=.39*wake*vec3(.48,.72,.764);
      final*=1.-.23*contact.a;
      opacityOut=min(.88,mix(.302,.88,F)-.07*shoal+.061*wake);
      if(uTarn>.5){
         // In the buried street the copper-green veil is much thinner
         // straight down. A grazing ray picks up the actual white towers.
         vec3 basin=washes(.081*p.xz+.023*swell.br);
         vec3 deep=mix(vec3(.018,.113,.203),vec3(.031,.365,.447),
           clamp(.71*basin.g+.45*swell.r+.28*jitter.b+.213*sun-.431,0.,1.));
         deep*=mix(vec3(1.),vec3(.58,.57,.74),uHour);
         if(uChannel>0.){
            bool primary=p.z>20.&&p.z<28.4&&abs(p.x)<4.5;
            float through=primary?uChannel:min(uChannel,1.-smoothstep(3.7,10.46,distance(cameraPosition,p)));
            vec2 uv=gl_FragCoord.xy*uScreenPixel;
            vec2 offset=vec2(dot(vec2(viewMatrix[0].x,viewMatrix[2].x),displacement),
                             dot(vec2(viewMatrix[0].y,viewMatrix[2].y),displacement));
            vec3 chamber=texture2D(uDrowned,clamp(uv+offset*.084,.001,.999)).rgb;
            deep=mix(deep,chamber,primary?through:through*(.589+.372*smoothstep(.12,.813,V.y)));
         }
         // Only lift the actual reflection at eye level. Looking down
         // keeps the sunken arch and silver shoals legible even at noon.
         float skim=uReflect*(1.-smoothstep(.012,.382,V.y));
         vec3 glass=echo*mix(vec3(.37,.674,.759),vec3(.519,.744,.786),skim);
         // The parting line between sky and stone rolls with the actual
         // wave normal. Keep mirror and transmitted detail in balance.
         float driftLine=clamp(V.y-.77*dot(displacement,V.xz),0.,1.);
         float mirror=.042+.572*pow(1.-driftLine,1.82)+.179*skim;
         if(swimmer>.001&&uUnderwaterOn>.5&&uChannel>0.&&!isOrthographic&&distance(p.xz,shoreAt)<.32){
            // Refract only the near swimmer's silhouette, never the
            // hidden walking mesh behind this opening into the city.
            vec2 uv=gl_FragCoord.xy*uScreenPixel;
            vec4 wet=texture2D(uUnderwaterTex,uv+.021*displacement);
            float z=readDepth(wet.a)*gl_FragCoord.w;
            vec3 pos=mix(cameraPosition,p,z);
            float layer=p.y-pos.y;
            float body=(1.-smoothstep(.061,.092,layer))*(1.-smoothstep(.087,.124,length(pos.xz-shoreAt)));
            if(z>=1.&&mod(floor(wet.b*255.+.5),2.)>.5){
               float near=body*swimmer*.964*exp(-7.38*max(0.,layer));
               vec3 cloth=wet.rgb*vec3(.953,1.071,1.079)+vec3(.004,.019,.025);
               deep=mix(deep,cloth*(.969+.104*lace.g),near);
               mirror*=1.-.42*near;
            }
         }
         final=mix(deep,glass,mirror);
         float silver=smoothstep(.614,.759,.46*lace.g+.29*jitter.g+.25*swell.r);
         float stroke=smoothstep(.391,.448,lace.r)*(1.-smoothstep(.467,.563,lace.r));
         final+=gold*sun*(.37*spec+.63*silver*stroke*detailFade)+
              vec3(.356,.537,.586)*(.87*wake+impact.w*(.66-.272*swimmer));
         opacityOut=1.;
      }else{
         final=waterColor(p,displacement,impact,final,F,shoal,sun,opacityOut);
         // The springs are shallow and green, but share the blue shade
         // of the adjacent street. Preserve the fish and the lilies.
         float depth=(1.-.32*shoal)*(.63+.37*smoothstep(.92,8.3,distance(p,cameraPosition)));
         float vermilion=smoothstep(.047,.229,final.r-final.g);
         vec3 tint=mix(vec3(.436,.608,.719),vec3(.97,.79,.793),vermilion);
         final=mix(final,final*tint+vec3(.003,.027,.058),depth);
         // Even at the bank, a shallow look should catch some of the
         // actual crown and colonnade. Looking down reveals the floor.
         float skim=pow(1.-clamp(V.y,0.,1.),1.52);
         final=mix(final,echo,(.026+.337*skim)*(1.-.772*vermilion)*(.69+.31*sun));
      }
      // Only the moving crests catch the sky. Use the simulated slope,
      // so a passing wake can split and keep travelling after a turn.
      if(wingTrail>.003){
         vec3 gusts=washes(9.1*p.xz+.191*lace.gr+uTime*vec2(-.39,.16));
         float slope=length(impact.xy);
         float crest=smoothstep(.006,.048,abs(dot(impact.xy,vec2(.62,-.78)))+.24*slope);
         float broken=smoothstep(.384,.627, .72*gusts.g+.39*lace.r+.19*(jitter.b-.49));
         float crestlet=abs(wingTrail+.37*(gusts.b-.5)+.21*(lace.b-.4)-.36);
         float edge=1.-smoothstep(.013,.086,crestlet);
         float ridge=(.254*crest+.157*edge)*(.18+.82*broken)*smoothstep(.036,.43,wingTrail);
         vec3 reflected=mix(vec3(.721,.924,.958),gold,uHour);
         final=mix(final,reflected,ridge*(.62+.38*sun)*detailFade);
      }
      float flashes=skyMarks(p.xz,vec2(viewMatrix[0].x,viewMatrix[2].x),lace.g);
      float skyLight=(.78+.22*sun)*(1.-.45*uSeason.y);
      final=mix(final,mix(vec3(.914,.987,1.),gold,uHour),flashes*skyLight);
      opacityOut=max(opacityOut,flashes);
   }
   if(uKind>19.5&&uKind<20.5&&uNoPaint<.5){
      // A thin reflected sky sits between the weirs. The knotted wake
      // travels down the channel, while a standing swell stays at the foot.
      float bearing=a*57.29578;
      float west=step(bearing,-35.)*step(-92.,bearing);
      float split=step(bearing,-101.);
      float centre=radians(mix(mix(9.858,-66.845,west),-136.26,split));
      vec2 flow=vec2(sin(centre),cos(centre));
      vec2 right=vec2(flow.y,-flow.x);
      vec2 at=vec2(dot(p.xz,right),dot(p.xz,flow));
      float head=step(31.,p.y),level=step(20.,p.y);
      float reach=mix(42.881-.057*west+.409*split,35.767,level);
      float lip=mix(mix(50.109,42.166,level),34.774,head);
      float bank=mix(mix(1.848,1.128,west),1.539,split)*(.979-.076*level-.076*head)*.5;
      float dist=at.y-reach;
      float dx=abs(at.x);
      if(split*level>.5){
         dist-=mix(-.077,.193,step(.0,-at.x));
         dx=abs(dx-.37);
      }
      float inWater=(1.-head)*(1.-smoothstep(.08,.23,abs(p.y-mix(12.923,23.879,level))));
      vec2 path=vec2(at.x,at.y-.651*uTime);
      vec3 curl=washes(path*vec2(1.812,.482)+.07*detail.gr);
      vec3 swash=washes(path*vec2(4.13,1.276)+.16*curl.gr-vec2(.051,-.041)*uTime);
      vec3 ripple=washes(at*vec2(2.426,6.361)+.39*swash.gr-vec2(.0,2.441)*uTime);
      vec3 fine=washes(6.79*path+.174*curl.br+.128*ripple.bg);
      float hit=abs(dist+.249*(curl.g-.41)+.228*(swash.b-.5)+.113*sin(9.13*at.x+3.71*ripple.g));
      float radius=length(vec2(dx*(split*level>.5?.911:.44),hit));
      float roll=sin(23.4*radius-11.87*uTime+1.243*ripple.r+.757*swash.g);
      float disturbed=(1.-smoothstep(.044,1.33,hit+.087*roll))*inWater;
      float boil=(1.-smoothstep(.056,.332,hit+.196*ripple.g-.079))*inWater;
      float bankSide=bank-abs(at.x)+.041*(swash.g-.514);
      float canalEdge=1.-smoothstep(.027,.163,bankSide);
      float shade=(1.-smoothstep(.0,.386,bankSide))*.37+.24*(1.-shadow);
      vec3 V=normalize(cameraPosition-p);
      float grazing=pow(clamp(1.-V.y,0.,1.),1.81);
      opacityOut=mix(.62,.92,grazing);
      vec4 impact=waterMotion(p);
      float chops=.147+.14*swash.g+.31*disturbed;
      vec2 tangentUV=(flow*(ripple.r-.493)+right*(swash.b-.489))*chops+impact.xy;
      vec3 reflected=reflect(-V,normalize(vec3(tangentUV.x,1.,tangentUV.y)));
      float skyline=smoothstep(.139,.653,reflected.y+.396*(curl.r-.412));
      float deep=.411*curl.b+.276*swash.r+.313*ripple.g;
      vec3 bed=mix(vec3(.035,.212,.241),vec3(.207,.582,.543),smoothstep(.131,.797,deep));
      vec3 high=mix(vec3(.153,.373,.412),vec3(.638,.854,.923),skyline+.167*curl.g);
      high=mix(high,vec3(.607,.573,.627),.43*uHour);
      final=mix(bed,high,.21+.544*grazing);
      final*=1.-shade*(.53+.11*deep);
      float glass=.434*swash.b+.286*ripple.b+.28*fine.g;
      float glint=pow(max(.0,dot(reflected,uSun)),51.);
      vec3 light=mix(vec3(.716,.938,.953),vec3(1.,.981,.849),sun);
      float rim=smoothstep(.626,.764,glass+.093*skyline);
      final+=light*(.306*glint+.152*rim+.053*smoothstep(.68,.831,fine.r));
      float bubbles=.326*swash.g+.346*ripple.b+.328*fine.r;
      float crest=smoothstep(.378,.742,bubbles+.141*disturbed+.183*boil+.073*roll);
      float froth=disturbed*(.086+.367*crest)+boil*.21;
      float wavetrain=smoothstep(.629,.779,glass+.105*canalEdge+.12*disturbed);
      float draw=1.-smoothstep(.019,.781,abs(lip-at.y));
      float silk=wavetrain*.329+.24*canalEdge*(.42+.62*swash.b)+draw*(.127+.229*curl.b);
      if(p.y<13.1&&centre>0.){
         vec2 wake=vec2(at.x+.484,at.y-43.455);
         float channel=(1.-smoothstep(.237,.471,abs(wake.x)))*(1.-smoothstep(.039,.814,abs(wake.y-.225)));
         float slip=sin(31.4*wake.y-13.158*uTime+2.77*swash.r);
         froth+=.869*channel*smoothstep(.29,.741,.41*curl.g+.49*fine.r+.261*ripple.b+.213*slip);
      }
      vec3 spume=mix(vec3(.448,.763,.754),vec3(.924,.991,.954),.231+.477*crest+.291*boil);
      final=mix(final,spume,min(.966,froth+.43*silk));
      final+=vec3(.099,.081,.054)*(.309+disturbed)*wavetrain;
      // Intermittent glints mark small reflected sky patches along a wave.
      float fromWall=length(at-vec2(.0,reach))+.194*(ripple.g-.5);
      float fronts=14.76*fromWall-4.243*uTime+1.83*swash.g+.318*fine.r;
      float width=abs(fract(fronts)-.5);
      float breakLine=smoothstep(.467,.703,.41*curl.g+.313*ripple.r+.278*swash.b);
      float crestLine=(1.-smoothstep(.008,.116+.51*fwidth(fronts),width))*(1.-smoothstep(.09,.69,fwidth(fronts)));
      final+=vec3(.268,.306,.276)*crestLine*breakLine*(.43+.69*disturbed);
      float glints=smoothstep(.627,.796,.497*swash.r+.365*ripple.g+.25*fine.b);
      final=mix(final,light,.427*glints*(.47+.518*grazing));
      final=waterColor(p,tangentUV,impact,final,grazing,canalEdge,sun,opacityOut);
   }
   if(uKind>22.5&&uKind<23.5&&uNoPaint<.5){
      vec3 silt=washes(.291*p.xz);
      vec3 ooze=washes(p.xz*2.17+silt.gr*.409);
      float bank=1.-smoothstep(.084,1.07,poolEdge(p.xz)+.17*silt.r);
      float jade=smoothstep(.27,.736,.51*silt.b+.28*ooze.g+.24*detail.r);
      vec2 stone=p.xz*vec2(3.81,5.81)+ooze.rb*.027;
      stone.x+=.5*mod(floor(stone.y),2.);
      vec2 lip=abs(fract(stone)-.5);
      float seam=smoothstep(.441,.502,max(lip.x,lip.y));
      float age=smoothstep(.31,.631,ooze.r*.31+.69*silt.g);
      float rocks=dot(washes(p.xz*16.52+.216*detail.gr),vec3(.487,.354,.159));
      vec3 sand=mix(vec3(.063,.246,.217),vec3(.425,.512,.281),jade);
      sand*=.596+.763*rocks;
      vec3 paving=mix(vec3(.166,.402,.356),vec3(.422,.589,.489),.743*ooze.b+.257*silt.r);
      final=mix(paving*(1.-.471*seam),sand,age)*(.56+.39*sun+.08*up);
      final=mix(final,vec3(.027,.207,.127),bank*(.241+.497*jade));
      vec2 st=p.xz*3.6+.376*ooze.rg;
      vec2 caustic=washes(st+vec2(.113,-.109)*uTime).rg+washes(st*1.471-uTime*.067).gb;
      float ray=1.-smoothstep(.008,.068,abs(caustic.r+.322*caustic.y-1.302));
      final+=vec3(.112,.162,.084)*sun*ray*jade;
      final*=mix(vec3(1.),vec3(.92,.74,.817),uHour);
   }
   if(uKind>45.5&&uKind<46.5&&uNoPaint<.5){
      // Radial primary veins and angular side branches. Fade details
      // before they fall below one pixel, especially at grazing angles.
      float R=max(.042,vInk.y);
      float vein=vInk.x/R-.2756*R;
      float t=abs(fract(vein+.5)-.5);
      float aa=fwidth(vein);
      float av=1.-smoothstep(.04,.27,aa);
      float v=av*(1.-smoothstep(.009,.05+aa,t))*smoothstep(.019,.183,R);
      float fork=abs(fract(11.*R-2.39*t-.28*sin(3.4*vein))-.5);
      float fibre=av*(1.-smoothstep(.018,.089,fork))*(1.-smoothstep(.29,.48,t));
      vec3 paint=washes(p.xz*vec2(2.3,4.7));
      float freckle=smoothstep(.662,.805,paint.b*.48+.52*washes(27.*p.xz).b);
      float edgeBand=smoothstep(.914,1.002,R);
      vec3 pigment=c*(.759+.263*up+.187*sun+.146*paint.b)*vec3(.842,1.,.94);
      pigment=mix(pigment,vec3(.142,.239,.106),.227*freckle);
      pigment+=vec3(.093,.074,.013)*v+vec3(.047,.045,.013)*fibre;
      pigment+=edgeBand*vec3(.147,.115,.012);
      pigment=mix(pigment,vec3(.047,.254,.203),.293*(1.-sun));
      final=mix(final,pigment,smoothstep(.0,.013,vInk.y)*.899);
      if(vInk.x< -350.){
         float stem=vInk.y;
         float seam=1.-smoothstep(.026,.17,abs(vInk.x+400.));
         vec3 ink=c*(.86+.231*sun+.134*paint.b);
         if(vInk.x> -500.)ink+=vec3(.122,.108,.014)*stem*seam;
         else ink*=.763+.354*washes(p.xz*32.).b;
         if(vInk.x< -670.)ink*=.76+.401*sun+.228*paint.g;
         final=ink*(.87+.17*up);
      }
   }
   if(uKind>46.5&&uKind<47.5&&uNoPaint<.5){
      float brush=sin(27.*vInk.x+.84*sin(8.*vInk.y));
      vec3 tint=c*vec3(1.138,.899,.989)*(.802+.126*up+.149*sun+.043*brush);
      tint+=vec3(.097,.053,.112)*(1.-sun)+vec3(.064,.013,.017)*edge;
      if(vInk.y<-.5)tint=c*vec3(1.44,1.281,.663)+vec3(.118,.093,.0);
      final=mix(final,tint,.782);
      if(vInk.x< -80.){
         if(vInk.y< -5.5)final=mix(vec3(.031,.111,.042),vec3(.288,.439,.087),.33*abs(s)+.46*sun);
         else if(vInk.y<-.5)final=vec3(.961,.476,.044)*(.74+.28*sun);
         else if(vInk.x< -180.){
            float t=vInk.y,x=vInk.x+200.;
            float edgeLight=smoothstep(.728,.974,t+.37*x*x);
            float veins=.5+.5*cos(27.*x+1.77*t+1.33*sin(8.*x));
            vec3 coral=mix(vec3(.547,.086,.11),vec3(.991,.302,.211),smoothstep(.13,.79,t));
            coral+=vec3(.093,.073,.038)*veins*t;
            final=mix(coral,vec3(1.,.855,.71),.93*edgeLight)*(.698+.227*sun+.151*t+.131*up);
         }else{
            float t=vInk.y,x=abs(vInk.x+100.);
            float filaments=.5+.5*cos(x*23.+t*2.3);
            float fleck=washes(p.xz*4.7).b;
            vec3 petal=mix(vec3(1.,.671,.379),vec3(1.,.721,.791),smoothstep(.29,.735,fleck));
            float cream=.184+.745*smoothstep(.134,.953,t);
            final=mix(petal,vec3(1.,.974,.892),cream)*(.633+.114*t+.186*up+.149*sun+.072*filaments);
            final+=vec3(.071,.028,.005)*edge;
         }
      }
   }
   if(uKind>23.5&&uKind<24.5&&uNoPaint<.5){
      float orange=smoothstep(.12,.612,c.r-c.g);
      vec3 pigment=mix(c,c*vec3(1.31,.691,.55),orange);
      vec3 scales=washes(p.xz*vec2(42.,28.));
      float glisten=pow(max(.0,dot(N,normalize(uSun+normalize(cameraPosition-p)))),27.);
      final=pigment*vec3(1.31,1.121,1.08)*(.611+.468*up)+vec3(.012,.036,.043);
      final+=scales.r*(.123*glisten+.029*edge);
   }
#endif
#if defined(PAINT_METAL)
   if(uKind>41.5&&uKind<42.5&&uNoPaint<.5){
      vec3 metal=normalize(vec3(.442,-.652,.427));
      float bounce=.431+.404*(.5+.5*dot(metal,N));
      float trim=smoothstep(.0,.47,c.g-c.b);
      vec3 cool=mix(vec3(.063,.117,.173),vec3(.129,.143,.179),uHour);
      float gloss=pow(sat01(dot(normalize(metal+normalize(cameraPosition-p)),N)),22.);
      float blue=smoothstep(.611,.899,washes(p.xz*.219+p.y*.044).r);
      final=c*bounce*vec3(.865,.997,1.09)+cool*(.78+.232*edge)+(.032+.161*trim)*gloss;
      final=mix(final,vec3(.184,.379,.359),blue*.329);
      if(p.y< -27.7&&r<3.7)final=final*vec3(1.274,1.091,1.043)+.142*vec3(.29,.527,.53)*(1.-smoothstep(.0,.538,r));
   }
   if(uKind>52.5&&uKind<53.5&&uNoPaint<.5){
      // Salt and rain pool on the lower courses. Mix two orthogonal
      // washes in the vertical plane so that thin seams keep their grain.
      vec2 front=p.xy*vec2(1.826,2.271);
      vec2 side=p.zy*vec2(1.633,2.052);
      float w=smoothstep(.17,.893,abs(N.x));
      vec3 water=mix(washes(front),washes(side),w);
      vec2 grain=vec2(p.x-.637*p.z,p.y+.054*p.z);
      vec3 fleck=washes(grain*vec2(4.47,7.929)+.317*water.gr);
      vec3 chip=washes(vec2(p.x+p.z,p.y-.042*p.x)*30.21+.633*fleck.gb);
      float sheen=.412*water.r+.472*fleck.g+.116*chip.r;
      float scab=smoothstep(.529,.66,.313*fleck.r+.36*water.g+.327*chip.g);
      float pit=smoothstep(.533,.673,.461*chip.b+.263*water.g+.276*fleck.b);
      float lip=smoothstep(.02,.762,N.y);
      float cold=1.-smoothstep(1.16,1.512,p.y+.229*(sheen-.49));
      float dark=smoothstep(.421,.69,water.b*.49+.34*fleck.b+.17*chip.b)*.794;
      vec3 old=c*vec3(.69,.768,.838)+vec3(.016,.027,.071);
      old=mix(old,vec3(.286,.36,.296),dark*cold);
      old=mix(old,vec3(.69,.666,.554),scab*.437);
      old=old*(.757+.52*sheen-.206*pit+.14*lip);
      vec3 sky=vec3(.057,.116,.201)*(.44+.38*max(0.,-N.z)+.162*lip);
      final=mix(final,old+sky,.73)*(.957+.176*sun-.079*cold);
      final*=mix(vec3(1.),vec3(1.078,.931,.842),uHour);
   }
   if(uKind>42.5&&uKind<44.5&&uNoPaint<.5){
      vec3 fleck=washes(vec2(.736,1.537)*p.xz);
      vec3 fleck2=washes(p.xz*vec2(5.32,1.332)+.05*fleck.rb);
      float oxide=smoothstep(.461,.707,.371*fleck.g+.376*fleck2.r+.253*big.g);
      float patina=smoothstep(.431,.661,.53*fleck.b+.47*fleck2.g);
      float shade=.67+.23*smoothstep(.279,.768,big.g);
      float reflected=.18+.46*smoothstep(.388,.671,detail.r);
      float traffic=.0;
      vec3 chip=washes(vec2(14.714,12.222)*p.xz+p.y*.23);
      vec3 dust=washes(37.86*p.xz+1.488*fleck2.rg);
      if(uKind<43.5){
         vec3 stone=mix(c,vec3(.251,.313,.32),.32);
         stone=mix(stone,vec3(.213,.246,.218),oxide*.63);
         float warm=smoothstep(.3,.65,abs(sin(.364*p.x-.16*p.z+.19)));
         final=mix(final,stone*vec3(.719,.829,1.05)*shade+.081+.126*vec3(.96,.673,.4)*warm,.72)*(.87+.29*fleck2.g);
         if(abs(p.y-1.262)<.0017&&N.y>.73&&p.z> -33.11&&p.z< -30.481){
            // These traces follow the three splayed approaches. The
            // hammer marks match the one, two or three punches in each
            // brass mooring plate. Old wheel ruts interrupt the colour.
            float lane=clamp(floor(p.x/6.53+.5),-1.,1.);
            float u=abs(p.x-lane*6.53*min(1.,-p.z/32.));
            float z=p.z+32.254;
            float aa=max(.0011,.53*fwidth(u)+.23*fwidth(z));
            float bound=(1.-smoothstep(.719,.811,u))*smoothstep(-.851,-.746,z)
               *(1.-smoothstep(1.04+.61*abs(lane),1.13+.61*abs(lane),z));
            // Cart wheels polish the centre of each fan. Keep the joints,
            // brass and green border crisp against the quieter walking stone.
            traffic=bound*(1.-smoothstep(.468,.596,u));
            float wear=smoothstep(.27,.687,.41*fleck.g+.28*fleck2.g+.31*detail.b);
            float stria=washes(vec2(14.2*u,.317*p.z)+.054*fleck2.rg).g;
            float rut=exp(-287.*pow(abs(u-.326),2.))*(.27+.68*stria);
            vec3 faded=mix(vec3(.061,.183,.209),vec3(.166,.341,.35),wear);
            vec3 gilt=mix(vec3(.386,.267,.172),vec3(.879,.614,.311),.31+.69*wear);
            float rail=abs(u-.603);
            float depth=1.-smoothstep(.047-aa,.051+aa,rail);
            float line=1.-smoothstep(.003,.008+aa,abs(rail-.043));
            float tooth=abs(mod(z+.1645,.329)-.1645);
            float key=1.-smoothstep(.011,.019+aa,abs(rail+.392*tooth-.046));
            float punch=1.-smoothstep(.0,.013+aa,abs(u-.613)+.682*abs(mod(z+.021,.042)-.021));
            punch*=1.-smoothstep(.029+.021*lane,.047+.021*lane,abs(z));
            float clean=1.-smoothstep(.01,.051,aa);
            vec3 worn=mix(final,c*vec3(.687,.718,.731)*shade+vec3(.086,.078,.065),.32*traffic);
            final=mix(final,worn*(1.-.17*rut)+vec3(.048,.043,.036)*wear,bound);
            // Match the three- and four-stone courses in quayApron.
            // Track the splay on the outer walks. Shade only the flag
            // tops, before the brass trim and the reflected sky.
            float rawRow=(p.z+33.105)/.329;
            float course=floor(rawRow+.00003);
            float halfSpan=.864+.241*(p.z+33.15)/3.34;
            // A slab crossing the bend at z = -32 still has two
            // straight sides. Interpolate its end centres exactly.
            float row=max(0.,rawRow-course)*.329;
            float run=clamp(row/.322,0.,1.);
            float nearEnd=min(1.,-(p.z-row)/32.);
            float farEnd=min(1.,-(p.z-row+.322)/32.);
            float across=p.x-lane*6.53*mix(nearEnd,farEnd,run);
            vec3 cuts=mod(course,2.)<.5 ? vec3(-.57,.046,.545):vec3(-.33,.351,1.);
            vec3 gap=abs(vec3(across)-halfSpan*cuts);
            float joint=min(min(gap.x,gap.y),min(gap.z,halfSpan-abs(across)))-.004;
            float reach=min(joint,min(row,.322-row));
            float closeUp=(1.-smoothstep(.0021,.012,aa))*step(0.,course)
               *(1.-step(6.+2.*abs(lane),course))*step(0.,reach);
            // The cut is dark only at the actual stone edge. Keep the
            // soft stain outside it, with a single flecked plane towards
            // the light. Broaden the cut by the same footprint as the rail.
            float lip=.0049+.0057*chip.g+.0021*(dust.r-.5);
            float recess=1.-smoothstep(.0,.026+.011*dust.g,reach);
            float incision=1.-smoothstep(.0006,.0037+.93*aa,reach);
            float plane=abs(reach-lip);
            float bevel=1.-smoothstep(.0003,.0029+.87*aa,plane);
            float grain=clamp(.51+1.62*(chip.g-.51)+1.38*(dust.r-.5),.0,1.);
            float pits=1.-smoothstep(.248,.434,.51*dust.g+.49*chip.r);
            float grit=.23*(chip.g-.46)+.27*(dust.b-.49)-.163*pits;
            final*=1.+closeUp*((1.-.32*traffic)*grit-.167*recess-incision*(.351+.134*grain));
            final+=closeUp*bevel*vec3(.127,.107,.074)*(.28+.61*wear+.55*grain);
            // Tie the dark core to the existing animated soles. Let
            // the light fall back in as either boot leaves the ground.
            final*=1.-vec3(.318,.288,.215)*smoothstep(.041,.593,touch);
            vec3 trim=mix(faded,gilt,clamp((line+.52*key+punch)*clean,0.,1.));
            final=mix(final,trim*(.819+.333*stria),bound*depth*(.53+.404*wear));
            // Reflected sky breaks up on the damp stones between rails.
            float flash=pow(clamp(dot(reflect(normalize(p-cameraPosition),N),normalize(vec3(-.17,.337,-.91))),.0,1.),11.);
            float pool=smoothstep(.379,.644,patina+.11*stria);
            final+=bound*vec3(.079,.137,.181)*(.17+.83*flash)*mix(pool,.31+.36*pool,traffic);
         }
      }else{
         vec3 bronze=mix(c*.788+vec3(.132,.094,.097),vec3(.161,.371,.33),.88*patina);
         final=bronze*(.86+.46*reflected)+vec3(.082,.074,.095)*edge;
      }
      float dry=smoothstep(.561,.698,.51*chip.g+.273*fleck.g+.217*dust.b);
      final*=.982+(1.-.41*traffic)*(.13*(dust.r-.481)+.171*(chip.b-.462));
      final+=vec3(.099,.084,.043)*dry*(1.-.54*traffic);
      float damp=smoothstep(.574,.721,.354*chip.b+.294*fleck2.g+.352*dust.r);
      final=mix(final,vec3(.18,.266,.211),.387*damp*patina);
      final*=vec3(1.,1.-.18*uHour,1.-.26*uHour);
   }
   if(uKind>38.5&&uKind<39.5&&uNoPaint<.5){
      float lit=max(.0,dot(N,normalize(vec3(.483,.862,-.216))));
      vec3 glint=mix(vec3(.765,.921,1.),vec3(1.,.729,.396),uHour);
      vec3 air=vec3(.032,.069,.141)+vec3(.073,.083,.094)*edge;
      final=c*(.528+.462*lit+.159*up)+air;
      final+=glint*(.099*pow(edge,2.)+.063*smoothstep(.51,.716,big.g*.47+detail.r*.53));
      vec2 sheet=p.xz+p.y*vec2(.582,-1.483);
      vec3 scale=washes(sheet*vec2(6.756,3.875));
      vec3 rust=washes(sheet*vec2(35.65,18.212)+scale.rg*.541);
      vec3 tarnish=washes(sheet*vec2(1.653,2.773));
      float crust=.36*scale.g+.38*rust.r+.26*tarnish.r;
      float broad=smoothstep(.436,.732,.51*scale.b+.49*tarnish.b);
      float freckles=smoothstep(.627,.73,crust);
      vec3 oxide=mix(vec3(.414,.191,.089),vec3(.123,.317,.327),broad);
      final=mix(final,oxide,freckles*.72);
      vec3 lights=reflect(normalize(p-cameraPosition),N);
      float scoured=1.-smoothstep(.043,.171,abs(lights.y+.133));
      final*=.982+.20*(scale.r-.496)+.211*(rust.g-.461);
      final+=glint*(.19*scoured+.089*pow(edge,3.))*(1.-.74*freckles)*(.471+.529*tarnish.g);
   }
   if(uKind>50.5&&uKind<52.5&&uNoPaint<.5){
      vec3 ray=normalize(p-cameraPosition);
      vec3 ref=reflect(ray,N);
      float spark=pow(max(.0,dot(ref,uSun)),71.);
      float horizon=smoothstep(-.385,.219,ref.y);
      float wet=1.-smoothstep(.013,.169,abs(ref.y-.169));
      float halo=pow(max(0.,dot(ref,normalize(vec3(-.582,.612,.386)))),16.);
      if(uKind<51.5){
         vec3 brass=mix(vec3(.247,.103,.047),vec3(.987,.678,.275),.263*up+.535*horizon+.199*day);
         float pits=smoothstep(.603,.713,washes(vec2(p.x+p.y*.73,p.z-p.y*.619)*9.12).b);
         final=brass*(.614+.386*sun)+vec3(.18,.146,.071)*edge;
         final=mix(final,vec3(.163,.344,.251),.783*pits);
         final+=vec3(.91,.759,.471)*(wet*.367+.58*halo+.659*spark);
      }else{
         final=mix(vec3(.013,.049,.144),vec3(.013,.444,.552),1.-up);
         final+=vec3(.058,.233,.344)*horizon+vec3(.119,.344,.346)*edge;
         final+=vec3(.291,.582,.648)*pow(max(.0,dot(ref,-uSun)),5.);
         final+=vec3(.84,1.13,1.22)*(wet*.171+.313*halo+1.48*spark);
      }
   }
   if(uKind>39.5&&uKind<40.5&&uNoPaint<.5){
      float amber=smoothstep(.128,.95,1.-edge);
      final=mix(vec3(1.03,.579,.171),vec3(1.38,1.132,.637),amber);
      final+=vec3(.242,.148,.213)*pow(max(0.,dot(reflect(-uSun,N),normalize(cameraPosition-p))),23.);
   }
   if(uKind>40.5&&uKind<41.5&&uNoPaint<.5){
     final=c*vec3(.698,.768,.881)*(.677+.492*up)+vec3(.104,.178,.249)*edge;
   }
#endif
#if defined(PAINT_AIRFRAME)
   if(uKind>31.5&&uKind<37.5&&uNoPaint<.5){
      vec3 view=normalize(cameraPosition-p);
      vec3 bounce=reflect(-view,N);
      vec3 gloss=normalize(view+uSun);
      float blue=smoothstep(-.21,.16,bounce.y);
      vec3 nick=washes((p.xy+.56*p.z)*21.24);
      vec3 rolling=washes(p.xz*vec2(8.116,8.372)+vec2(.682,-.58)*p.y*5.46);
      vec3 pocks=washes((p.xy+vec2(.435,-.814)*p.z)*54.381);
      float worn=smoothstep(.581,.741,.23*nick.b+.31*nick.r+.24*rolling.g+.22*pocks.b);
      float rim=pow(edge,2.);
      // The sun spot is narrower than a pixel on the brass rails and
      // rivets. In the half-vector's tangent plane the original lobe
      // is (1 + radius²)^-28. Integrate four Gauss nodes without
      // taking additional samples of the surface textures.
      float facing=dot(gloss,N);
      vec3 slope=N/max(facing,.25)-gloss;
      vec3 dx=dFdx(slope),dy=dFdy(slope);
      float highlight=0.;
      if(uKind<33.5&&facing>.25&&dot(dx,dx)+dot(dy,dy)>.000001){
         vec3 a=.2886751*(dx+dy),b=.2886751*(dx-dy);
         vec4 r2=vec4(dot(slope+a,slope+a),dot(slope-a,slope-a),
                      dot(slope+b,slope+b),dot(slope-b,slope-b));
         vec4 l=1./(1.+r2);
         l*=l;
         l*=l;
         vec4 m=l*l,flash=l*m*m*m;
         highlight=dot(vec4(.25),.46*smoothstep(.075,.224,flash)+flash*.57);
      }else{
         float sparkle=pow(max(.0,facing),56.);
         highlight=.46*smoothstep(.075,.224,sparkle)+sparkle*.57;
      }
      vec3 light=vec3(.047,.097,.159)*blue+vec3(.183,.091,.037)*(1.-blue);
      vec3 trim=vec3(.07,.069,.073)*(1.-sun);
      final=(.413+.683*sun+.326*up)*c+trim;
      if(uKind<33.5){
         if(uKind<32.5){
            vec3 metal=mix(c*vec3(.732,.674,.698),c*vec3(1.173,1.020,.916),sun);
            metal*=.647+.383*up+.196*(nick.g-.5)+.183*(rolling.r-.5);
            float litBand=smoothstep(-.491,.09,bounce.y)-smoothstep(.086,.491,bounce.y);
            vec3 russet=mix(vec3(.39,.139,.041),vec3(.137,.347,.302),smoothstep(.462,.727,pocks.g*.488+rolling.b*.512));
            final=mix(metal,russet,worn*.601);
            // Rivets and scratches break the broad reflection on the cowl.
            // Preserve the copper at the centre of the sunward panel.
            float gleam=highlight*(.386+.253*nick.r+.132*rolling.b)*(1.-.38*worn);
            final+=light*.337+gleam*vec3(1.,.797,.549);
            final+=litBand*mix(vec3(.043,.025,.017),vec3(.219,.142,.086),rim+.361*sun);
            final+=vec3(.061,.039,.021)*(pocks.r-.43);
         }else final+=light*.291+.46*highlight;
         final+=vec3(.122,.167,.212)*rim;
      }else if(uKind<34.5){
         // On the apron these are glass lenses over an unlit reflector.
         // The warm bulb comes in as the gear leaves the landing bed.
         float away=smoothstep(.193,.317,length(p.xz-vec2(${compass.x},${compass.z})));
         float current=max(away,smoothstep(.0009,.015,uSkids.w));
         float glint=pow(max(0.,dot(N,normalize(view+vec3(-.368,.794,.277)))),41.);
         vec3 lens=.69*c*(.462+.717*sun)+.57*light+vec3(.103,.164,.183)*rim;
         lens+=vec3(.059,.025,.006)*(1.-rim);
         lens+=.431*highlight+.52*glint;
         vec3 bulb=mix(vec3(.942,.527,.188),vec3(1.3,1.052,.713),max(0.,1.-rim));
         final=mix(lens,bulb*mix(.844,1.,c.r)+.268*glint,current);
      }
      else if(uKind<36.5){
         float cloudBand=smoothstep(-.161,.21,bounce.y)-smoothstep(.132,.471,bounce.y);
         float narrow=pow(max(0.,dot(N,normalize(view+vec3(-.311,.812,.33)))),27.);
         final=c*.589+.401*light+rim*.262+vec3(.031,.161,.209)+highlight;
         final+=vec3(.367,.279,.197)*cloudBand+vec3(.329,.34,.346)*narrow;
         if(uKind>35.5){
            // Tinted silk between the two spars, with a warmer binding
            // on the front edge. Widen coverage at subpixel incidence.
            float t=vInk.x,v=vInk.y;
            float pix=clamp(fwidth(v),.007,.32);
            float bound=1.-smoothstep(.031,.074+pix,min(v,1.-v));
            float glint=smoothstep(.771,.981,v)*sin(3.14159*t);
            float band=pow(max(0.,sin(5.06*t+1.35*v+2.68*bounce.y)),4.);
            vec3 silk=mix(vec3(.118,.388,.531),vec3(.332,.68,.626),band);
            vec3 edgePaint=mix(vec3(.032,.129,.152),vec3(.498,.246,.069),v);
            final=mix(.264*final+.741*silk+.107*c+.184*highlight,
                      edgePaint+(.244+.476*narrow)*glint*vec3(1.,.776,.327),.81*bound);
            opacityOut=.507+.137*rim+.176*bound+.047*band;
         }
      }
      else final*=.791+.293*nick.g;
   }
#endif
#if defined(PAINT_STONE)
   if(uKind>30.5&&uKind<31.5&&uNoPaint<.5){
      vec3 eye=normalize(cameraPosition-p);
      vec3 ray=reflect(-eye,N);
      float view=smoothstep(-.281,.21,ray.y);
      vec3 clouds=washes(p.xz*.79+vec2(.14,.264)*p.y+.36*ray.xy);
      float sky=smoothstep(.49,.68,clouds.r)*view;
      final=c*vec3(.651,.641,.629)*(.772+.281*shadow+.216*view);
      final+=vec3(.071,.093,.126)*(.423+.62*view+.705*sky)*(.231+shadow);
      // The leaded lights sit inside a deep reveal. Reflect an opening in
      // the canopy on their outer face, darken the putty lines and let a few
      // fine amber ripples break the skyline near the edges of older panes.
      vec2 uv=vInk;
      float glazed=step(0.,uv.x)*step(0.,uv.y)*step(uv.x,1.)*step(uv.y,1.);
      vec2 border=min(uv,1.-uv);
      float edge=min(border.x,border.y);
      float farLight=1.-smoothstep(.089,.488,max(fwidth(uv.x),fwidth(uv.y)));
      float visible=glazed*farLight;
      vec2 side=vec2(N.z,-N.x);
      vec2 face=vec2(dot(p.xz,side),p.y);
      vec3 bead=washes(face*vec2(12.751,6.48));
      vec2 dir=vec2(dot(ray.xz,side),ray.y);
      vec2 film=dir+vec2(.012,.019)*(bead.rb-.54)+.032*(detail.gr-.5);
      vec3 bow=washes(vec2(.63,.88)*film+vec2(.042,.107)*face);
      float roofLine=smoothstep(.386,.688,bow.r+.231*dir.y+.113*dir.x-.121*bow.g);
      vec3 leaf=washes(face*.91+film*.547);
      float opening=smoothstep(.468,.573,leaf.r*.526+.474*bow.b+.112*ray.y);
      vec3 canopy=mix(vec3(.083,.136,.161),vec3(.261,.373,.243),leaf.g*.74);
      vec3 cloudSky=mix(vec3(.283,.521,.617),vec3(.877,.857,.712),opening*.784);
      vec3 wash=mix(canopy,cloudSky,roofLine);
      float slant=.096+pow(max(0.,1.-abs(dot(N,eye))),1.8)*.263;
      float highlight=fract(face.x*.687+face.y*1.142+.459*film.y+.169*bow.g+.026*bead.g);
      float edgeLight=smoothstep(.008,.052,edge)*(1.-smoothstep(.052,.127,edge));
      float sunline=(1.-smoothstep(.015,.058,abs(highlight-.372)))*.064*view*(.38+.742*opening);
      final=mix(final,wash,(.186+.123*view+.12*shadow+slant)*visible);
      final*=1.-visible*(.273*(1.-smoothstep(0.,.173,edge))+.139*(1.-uv.y));
      final+=vec3(.894,.981,1.)*visible*(.096*edgeLight*(bead.g*.7+.53*view)+sunline)*(.36+.731*shadow);
      final+=.378*pow(max(0.,dot(ray,uSun)),38.)*shadow;
      final=mix(final,final*vec3(1.31,.91,.819)+vec3(.161,.073,.017)*sky,uHour);
   }
#endif
#if defined(PAINT_GARDEN)
   if(uKind>29.5&&uKind<30.5){
     final=c*(.601+.48*sun+.212*shadow)*vec3(.819,.946,1.037)+vec3(.012,.041,.017);
     final+=vec3(.013,.046,.069)*(1.-sun);
   }
   if(uKind>28.5&&uKind<29.5&&uNoPaint<.5){
     vec2 stone=p.xz*vec2(3.137,2.258)+p.y*vec2(1.772,-3.871);
     float chalk=washes(stone*7.416).b;
     float spots=washes(stone*2.18).b;
     float streak=washes(vec2(p.x+1.6*p.z,p.y*.24)*7.19).r;
     float attrition=.38*washes(stone).b+.24*streak+.17*chalk+.21*spots;
     float scab=smoothstep(.527,.602,attrition);
     float moss=smoothstep(.539,.62,.74*attrition+.26*spots);
     final*=.811+.147*(chalk-.38)+.086*streak;
     final=mix(final,vec3(.462,.389,.203),scab*.261);
     final=mix(final,vec3(.232,.289,.086),moss*.391);
     final+=vec3(.096,.088,.057)*smoothstep(.626,.764,.75*chalk+.25*spots);
   }
   if(uKind>27.5&&uKind<28.5&&uNoPaint<.5){
     float stripe=sin(vInk.y*34.381);
     float leaf=smoothstep(.36,.5,abs(vInk.y+1.5));
     final=c*(.868+.404*sun+.129*up)+vec3(.024,.048,.057)*(1.-sun);
     if(vInk.y>1.93){
        final=final*vec3(1.021,.918,.936)*(.962+.024*stripe)+vec3(.047,.019,.021)*edge;
        float white=smoothstep(.631,.931,min(c.r,min(c.g,c.b)));
        final=mix(final,vec3(.643,.615,.711)+.248*vec3(1.,.984,.824)*sun+.078*up,.696*white);
     }
     if(vInk.y<-.91){
        float along=vInk.x;
        float across=abs(vInk.y+1.5)*2.;
        float midrib=1.-smoothstep(.018,.076+fwidth(across)*.83,across);
        float veins=abs(fract(6.46*along-.74*across+.143*sin(7.41*along))-.5);
        float side=(1.-smoothstep(.008,.056+fwidth(veins)*.38,veins))*(1.-smoothstep(.16,.69,fwidth(across)));
        float stemShadow=1.-smoothstep(.0,.34,along);
        vec3 vineWash=washes(p.xz*62.14+vec2(.48,1.)*p.y*59.);
        float value=.741+.16*sun+.056*up+.087*along+.119*(vineWash.r-.46);
        final=mix(final,final*vec3(1.05,1.16,.816),leaf*.66)*value;
        final+=vec3(.034,.011,.025)*(vineWash.g-.5);
        final-=vec3(.074,.052,-.056)*stemShadow;
        final+=vec3(.198,.131,.039)*(.577*midrib+.217*side+.221*leaf)*(.43+.57*sun);
     }else if(vInk.y>1.93){
        float ray=abs(vInk.y-2.5)*2.;
        float t=clamp(vInk.x,0.,1.);
        float marks=.5+.5*sin(31.8*ray*(.843+.166*t)+2.25*t+1.47*sin(ray*5.3));
        vec3 petals=washes(vec2(p.x-p.y*.42,p.z+p.y*.338)*211.42);
        float dry=(.55*petals.g+.45*petals.r-.47);
        final+=dry*vec3(.051,.086,.075);
        final+=vec3(.043,.094,.068)*(marks-.421)*smoothstep(.073,.71,t)*(1.-smoothstep(.027,.42,fwidth(ray)));
        float ring=abs(fract(6.29*ray+.183*sin(3.73*t)+.051*sin(2.09*ray))-.5);
        float groove=(1.-smoothstep(.012,.108,ring))*(1.-smoothstep(.027,.27,fwidth(ray)));
        final+=vec3(.062,.065,.035)*smoothstep(.941,1.,t);
        final+=vec3(.023,.056,.091)*smoothstep(.691,.994,ray)*t;
        final-=vec3(.036,.067,.061)*groove*smoothstep(.113,.679,t);
        final*=.956+.053*t+.047*(petals.b-.5);
        final-=vec3(.064,.053,.021)*(1.-smoothstep(.142,.431,t));
     }
     final+=vec3(.121,.087,.042)*edge*smoothstep(.37,.8,c.r);
   }
   if(uKind>24.5&&uKind<25.5&&uNoPaint<.5){
      // The shoulder reflects the cool sky above the darker tree line.
      // Small surface marks use the bind pose. No sliding in a moving joint.
      vec3 eye=normalize(cameraPosition-p),ray=reflect(-eye,N);
      vec2 plate=vInk;
      vec3 stain=washes(plate*1.32);
      vec3 leaf=washes(plate*3.751+stain.gr*.161);
      vec3 ash=washes(plate*14.56+stain.rg*.027);
      float fleck=.49*stain.g+.318*leaf.r+.192*ash.b;
      float iron=1.-step(2.,abs(plate.x));
      float vitreous=step(2.,plate.x);
      float copper=iron*smoothstep(.497,.767,c.r);
      float scale=smoothstep(.568,.655,fleck)*iron;
      float crust=smoothstep(.58,.629,fleck)*(1.-smoothstep(.641,.681,fleck));
      float nick=smoothstep(.616,.786,ash.g);
      vec3 ink=c*vec3(.991,.953,.928);
      vec3 rust=mix(vec3(.238,.245,.134),vec3(.293,.412,.266),.67*stain.r+.33*leaf.b);
      ink=mix(ink,rust,.89*scale);
      ink=mix(ink,vec3(.384,.232,.127),.416*iron*crust);
      float lit=.39*sun+.61*smoothstep(.252,.563,sun+.164*(stain.r-.531));
      float clear=(1.-.883*scale)*(.51+.49*iron);
      float scuff=.38*stain.b+.42*leaf.g+.20*ash.r;
      float sky=smoothstep(.071,.39,ray.y+.237*(scuff-.5));
      float bank=smoothstep(-.211,-.063,ray.y)*(1.-smoothstep(-.011,.113,ray.y));
      float blue=smoothstep(.358,.857,ray.y);
      float gloss=clamp(dot(normalize(eye+uSun),N),0.,1.);
      float sheen=pow(gloss,11.);
      float glint=smoothstep(.921,.974,gloss+.044*(scuff-.521));
      float facet=smoothstep(.333,.744,edge);
      float wear=clamp(.68+.59*(scuff-.5)+.27*nick,0.,1.);
      final=ink*(.42+.237*up+.616*lit)*(.884+.23*scuff+.041*(ash.g-.56));
      final+=vec3(.046,.068,.091)*(.46+.562*up)*(1.-lit);
      final*=1.-.121*bank*clear;
      vec3 horizon=mix(vec3(.146,.153,.131),vec3(.129,.177,.231),blue);
      final+=horizon*sky*clear*(.67+.32*lit+.18*facet);
      final+=vec3(1.,.819,.591)*clear*wear*(.139*sheen+.297*glint)*(.524+.721*sun);
      final+=vec3(.796,.616,.367)*copper*nick*(.092+.259*edge);
      final+=vec3(.142,.183,.19)*facet*clear*(.42+.643*blue);
      final+=vec3(.039,.111,.139)*sky*vitreous;
      final*=1.-.269*smoothstep(.62,.971,edge);
   }
   if(uKind>25.5&&uKind<26.5&&uNoPaint<.5)final=1.33*c+vec3(.196,.081,.042);
   if(uKind>26.5&&uKind<27.5&&uNoPaint<.5){
      final=c*(.819+.581*sun)+vec3(.046,.054,.028);
      if(vInk.x>5.5){
         vec3 fuzz=washes(vInk*10.782);
         float growth=.83*smoothstep(.313,.775,fuzz.r)+.17*N.y;
         float bloom=smoothstep(.584,.769,.51*fuzz.g+.28*fuzz.r+.21*fuzz.b);
         final*=.669+.418*growth;
         final+=vec3(.13,.18,.051)*bloom*(.754+.41*sun);
         final+=vec3(.191,.163,.053)*edge*growth*sun;
      }
   }
#endif
#if defined(PAINT_STONE)
   if(uKind>14.5&&uKind<15.5&&uNoPaint<.5){
     vec2 ring=(p.xz-vec2(-2.582,-5.25))*vec2(.972,1.12);
     float r0=length(ring);
     float w=atan(ring.x,ring.y);
     float radius=r0*(1.-.082*sin(3.*w)-.047*cos(5.*w+.8))+.20*detail.r+.034*detail.b;
     float phase=radius*3.17+.033*detail.y;
     float band=abs(fract(phase)-.5);
     float pixel=min(.491,fwidth(phase));
     float seam=(1.-smoothstep(.011,.113+pixel*.53,band))*(1.-smoothstep(.16,.51,pixel));
     float growth=sin(37.*radius)*.5+.5;
     final=mix(vec3(.42,.231,.137),vec3(.763,.523,.274),.42+.195*m+.208*growth);
     final*=1.-.22*seam-.213*smoothstep(3.,4.38,radius)-.21*(1.-smoothstep(.0,.62,radius));
     final*=mix(vec3(.933,.917,.932),vec3(1.25,1.12,.959),sun);
   }
   // Reflection is limited to intact glass. The streets are deserted. Only
   // the waylights in the harbour and the old amber lanterns retain a glow.
   if(uNoPaint<.5&&(abs(uKind-19.)<.5||abs(uKind-31.)<.5)){
      vec3 sight=normalize(cameraPosition-p);
      vec3 reflected=reflect(-sight,N);
      float lastLight=smoothstep(.105,.956,dot(normalize(vec3(uSun.x,.169,uSun.z)),reflected));
      float pane=abs(uKind-19.)<.5?smoothstep(.054,.135,vertexColor.r):smoothstep(.015,.047,vertexColor.r);
      float age=smoothstep(.403,.636,big.r*.449+washes(p.xz*.139+p.y*.046).b*.551);
      float glint=pane*(.214+.786*age)*(.216+.784*lastLight);
      final+=mix(vec3(.24,.341,.394),vec3(.87,.421,.103),uHour)*glint*(.371+uHour*.676);
      if(p.y<29.87&&abs(uKind-31.)<.5&&vertexColor.r>.51){
         final=mix(final,vec3(1.04,.792,.482),.12+uHour*.849);
      }
   }
#endif
   if(uNoPaint<.5&&p.z< -25.&&abs(p.x)<18.81&&p.y>1.08&&p.y<7.04&&r>30.63&&r<33.293){
      float theta=atan(p.x,-p.z);
      const float tw=6.2831853/30.;
      float reach=abs(mod(theta+.5*tw,tw)-.5*tw)-.081803;
      vec2 k=vec2(reach*31.929,r-31.929);
      float place=2.*(2.+floor(.5-theta/tw))+step(.0,mod(.5-theta/tw,1.)-.5);
      vec2 pair=place<.5?vec2(2.652,5.417):place<1.5?vec2(2.463,16.):place<2.5?vec2(2.463,4.862):
         place<3.5?vec2(2.804,5.638):place<5.5?vec2(2.284,4.282):place<6.5?vec2(2.575,16.):
         place<7.5?vec2(2.575,4.863):place<8.5?vec2(2.701,5.417):vec2(2.701,16.);
      vec2 heights=abs(p.y+.296-pair);
      float dy=min(heights.x,heights.y);
      if(abs(place-4.5)<1.)dy=min(dy,abs(p.y-5.715));
      float halo=exp(-2.787*(dot(k,k)+dy*dy));
      float pool=exp(-2.73*dot(k,k)-3.644*abs(p.y-1.272));
      float fade=1.-smoothstep(.493,.557,abs(theta));
      final+=vec3(.576,.29,.096)*(.807+.632*uHour)*fade*(halo+.392*pool);
      if(uKind>38.5&&uKind<39.5){
         vec3 eye=normalize(cameraPosition-p);
         vec3 gloss=reflect(-eye,N);
         float sharp=pow(max(0.,dot(gloss,normalize(vec3(.029,-.847,-.511)))),9.);
         float glossBand=1.-smoothstep(.06,.571,abs(gloss.y+.372));
         float brightness=.862+.367*max(.0,-N.z)*(.4+.59*halo);
         final=final*brightness+vec3(.825,.749,.476)*(.329*sharp+.145*glossBand)*(.67+.66*big.g);
      }
   }
   float fog=smoothstep(145.,252.,vViewPosition.z)*.141+.023*(1.-sky);
#if defined(PAINT_FIXED)
   if(uNoPaint<.5&&uKind<1.5&&p.y<25.){
     float baseShadow=1.-smoothstep(1.,18.,p.y);
     final*=1.-baseShadow*(.091+.119*(1.-day));
     final+=vec3(-.026,.0,.029)*baseShadow;
   }
#endif
   fog=mix(fog,.194*smoothstep(4.,58.,vViewPosition.z),1.-smoothstep(79.,135.,vViewPosition.z));
   // Only the outer shell is modelled. Light on its inner face falls off
   // with the distance from the open threshold. Keep exterior aerial
   // perspective out of the unlit central cavity.
   if(r<31.12&&p.y>.741&&p.y<31.38&&uNoPaint<.5){
      float room=(1.-smoothstep(28.11,31.12,r))*smoothstep(.741,1.16,p.y);
      float ceiling=(1.-smoothstep(27.28,31.12,r))*smoothstep(27.,31.,p.y)*(1.-smoothstep(-.97,-.01,N.y));
      float d=length(p-cameraPosition);
      float reach=smoothstep(3.,41.,d);
      float sky=smoothstep(6.,25.,r)*(.156+.129*detail.g+.24*big.g);
      float falloff=1.-smoothstep(5.3,23.6,p.y);
      vec3 cave=mix(vec3(.021,.036,.066),vec3(.061,.113,.156),sky);
      cave+=c*vec3(.05,.081,.109)*(.15+.88*sky)*falloff;
      cave*=.83+.041*grit+.21*detail.g+.19*big.g;
      float shade=max(ceiling,room*max(reach,.613));
      final=mix(final,cave,shade);
      fog*=1.-.959*max(ceiling,room);
   }
   if(r<32.34&&p.z< -18.&&p.y>1.04&&p.y<8.68&&uNoPaint<.5){
      const float pitch=6.28318530718/30.;
      float a=atan(-p.x,-p.z),gate=floor(.5+a/pitch);
      float u=(a-pitch*gate)*30.72;
      float side=abs(gate);
      float radial=r-29.688;
      float w=side<.5?1.424:side<1.5?1.286:1.17;
      float dx=abs(u)-(w-.162);
      float dy=abs(p.y-1.633);
      if(side<1.5)dy=min(dy,abs(p.y-(gate<-.5?4.944:gate>.5?4.143:5.13)));
      float source=exp(-3.03*(dx*dx+radial*radial+dy*dy));
      float crest=side<.5?exp(-2.32*(u*u+pow(abs(p.y-7.112),2.)+.74*pow(abs(radial-.676),2.))):0.;
      float apron=exp(-10.17*abs(p.y-1.254))*max(0.,N.y);
      float reflection=exp(-4.7*dx*dx-.76*radial*radial)*apron*(.13+detail.g+grit*.41);
      float band=(1.-smoothstep(1.48,2.36,abs(u)))*smoothstep(28.712,29.391,r)*(1.-smoothstep(30.8,32.34,r));
      float weight=band*(1.-smoothstep(.713,.812,abs(a)))*(1.-smoothstep(7.86,8.68,p.y));
      float outward=smoothstep(-.38,.71,-N.z);
      vec3 stone=vec3(.167,.201,.272)*(.51+.442*outward+.49*edge)*(.48+.44*big.g);
      vec3 amber=vec3(.94,.569,.24)*(.83+.47*uHour);
      vec3 wash=stone*(.24+.25*max(.0,detail.g))+amber*(.407*source+.212*crest+.226*reflection);
      if(uKind>39.5&&uKind<40.5)final=mix(final,vec3(1.23,1.024,.589),weight*.91);
      else if(abs(uKind-39.)<.5||abs(uKind-44.)<.5){
         float lightness=.271+.54*max(.0,dot(N,normalize(vec3(.497,.768,-.372))));
         wash=c*(lightness+.041)*(.629+.53*detail.r)+
            vec3(.864,.756,.612)*(.063+.129*max(.0,edge))*(.31+.69*outward)
            +amber*(.174*source+.151*crest+.091*reflection);
      }
      final+=weight*wash;
      if(side<1.5&&r<29.72){
         // Light behind the inner frame. A warm pool follows each
         // side light over the iron and the bevel of the wet sill.
         float lampY=side<.5?1.945:gate<0.?2.777:2.442;
         float sx=abs(u)-(side<.5?1.211:gate<0.?1.126:1.058);
         vec3 ray=vec3(sx,p.y-lampY,r-29.071);
         float pool=exp(-3.106*dot(ray,ray));
         float trim=(1.-smoothstep(29.062,29.604,r))*(1.-smoothstep(1.68,2.11,abs(u)));
         vec3 patina=mix(wash,vec3(.129,.178,.234)*(.56+.727*outward+.54*edge),.41);
         vec3 fill=patina*(.608+.147*detail.g)+amber*pool*.527;
         if(uKind>39.5&&uKind<40.5)final=mix(final,vec3(1.23,1.034,.722),trim*.958);
         else final+=trim*fill;
      }
   }
   if(p.x< -43.2&&abs(p.z-7.69)<5.43&&p.y>1.14&&p.y<5.87&&uNoPaint<.5){
      // The west platform is rectangular in its own frame. Light from the
      // brass stops glances over the jambs and breaks up in the wet joints.
      vec2 along=vec2(.156434465,.987688341);
      float u=dot(p.xz,along);
      float v=dot(p.xz,vec2(-along.y,along.x))-48.3;
      float h=p.y-1.262;
      float dy=h-.932;
      dy-=clamp(floor(dy/1.41+.5),0.,2.)*1.41;
      vec2 reach=vec2(abs(u)-3.729,v-.432);
      float lamp=exp(-3.78*(dot(reach,reach)+dy*dy));
      float wet=exp(-14.31*abs(h))*max(.0,N.y);
      float edge=exp(-7.49*abs(abs(u)-3.55)-1.79*abs(v+.521));
      float apron=exp(-3.91*dot(reach,reach))*(.47+.38*grit+.32*detail.r);
      vec2 car=vec2(dot(p.xz,vec2(.208662793,.977987648)),dot(p.xz,vec2(-.977987648,.208662793))-50.862);
      float b=abs(car.x)-.511;
      float az=min(abs(car.y+1.503),abs(car.y+.542));
      float glass=exp(-21.*(b*b+az*az+pow(abs(h-.243),2.)));
      float splash=exp(-15.*(b*b+az*az))*(.38+.69*detail.g);
      vec3 amber=mix(vec3(.827,.525,.182),vec3(1.,.489,.161),uHour);
      final*=1.-wet*.3*edge;
      float spread=.321*lamp+.284*glass+.209*wet*(apron+splash);
      final+=amber*spread*(.71+.921*uHour)*(.78+.22*detail.r);
   }
   ${windowLight}
   // A soft sun projection gives the pilot a height cue between the
   // parked skid contacts and free flight, including the water surface.
   if(uKeel.w<4.&&uNoPaint<.5&&(uKind<31.5||uKind>37.5)){
      float lift=uKeel.y-p.y;
      if(lift>.0&&lift<1.07&&N.y>.12){
         vec2 d=p.xz-uKeel.xz+uSun.xz*(lift/max(.23,uSun.y));
         if(dot(d,d)<.32){
            vec2 fore=vec2(sin(uKeel.w),cos(uKeel.w));
            vec2 q=vec2(dot(d,vec2(fore.y,-fore.x)),dot(d,fore));
            float blur=.127*lift;
            vec2 belly=(q-vec2(.0,.013))/(vec2(.091,.151)+blur);
            vec2 wing=(q+vec2(.0,.016-.18*abs(q.x)))/(vec2(.223,.069)+blur);
            float shade=.392*exp(-1.46*dot(belly,belly))+.163*exp(-1.32*dot(wing,wing));
            float fade=smoothstep(.012,.084,lift)*(1.-smoothstep(.136,1.07,lift));
            touch=max(touch,shade*fade*smoothstep(.12,.73,N.y)*(.61+.39*sun));
         }
      }
   }
   if(uSkids.w<.179&&abs(p.y-${compass.y-foot.drop})<.012&&uNoPaint<.5&&(uKind<31.5||uKind>37.5)){
      vec2 loc=p.xz-uSkids.xy;
      if(dot(loc,loc)<.104){
         vec2 forward=vec2(sin(uSkids.z),cos(uSkids.z));
         vec2 q=vec2(dot(loc,vec2(forward.y,-forward.x)),dot(loc,forward));
         float h=uSkids.w;
         vec2 runner=vec2(abs(q.x)-${foot.half},max(0.,abs(q.y-.0067)-${foot.reach}));
         float spread=.0061+.52*h;
         float skid=exp(-dot(runner,runner)/(spread*spread))/(1.+94.*h);
         vec2 base=(q-vec2(0.,.013))/vec2(.066+.41*h,.126+.38*h);
         float belly=exp(-1.41*dot(base,base))/(1.+18.*h);
         float fade=(1.-smoothstep(.047,.179,h))*smoothstep(.13,.79,N.y);
         touch=max(touch,fade*(.523*skid+.347*belly));
      }
   }
   if(uStudyOn>.5&&abs(p.y-1.256)<.045&&abs(p.z+33.17)<2.25&&abs(p.x)<8.&&abs(uKind-14.)>.5){
      vec2 chart=(p.xz+vec2(8.,35.42))/vec2(16.,4.5);
      float under=texture2D(uStudyFeet,chart).r;
      touch=max(touch,under*(.55+.45*max(.0,N.y)));
   }
#if defined(PAINT_GARDEN)
   if(uKind>13.5&&uKind<14.5){
      float daylight=smoothstep(-35.186,-34.976,p.z);
      // Paint the hatch light on upward-facing folds. Leave the shoes
      // in contact shade and keep the doorway cooler than the apron.
      float shoulder=smoothstep(1.304,1.394,p.y);
      float bounce=shoulder*(.36+.64*up);
      // The cabin ceiling is low. Let its warm strip graze hat brims
      // and shoulders, and let the blue hatch reflect off fabric below.
      // Leave the floor and shoes in the shadow of the doorway.
      float coat=smoothstep(1.265,1.317,p.y);
      vec3 cabin=final*(vec3(.372,.433,.513)+coat*vec3(.182,.158,.127));
      cabin+=vec3(.041,.067,.087)*bounce+vec3(.029,.041,.058)*coat;
      cabin+=vec3(.118,.093,.061)*bounce*(.29+.71*edge);
      final=mix(cabin,final,daylight);
   }
#endif
   if(p.y>=32.034&&p.y<=32.108&&uNoPaint<.5&&abs(uKind-7.)>.5&&(uKind<23.5||abs(uKind-43.)<.5)&&abs(uKind-20.)>.5){
      float edgeDist=poolEdge(p.xz);
      if(edgeDist>0.&&p.y<32.075){
         // Refracted sun on the bed, submerged stones and star inlays.
         vec4 wave=waterMotion(p);
         vec2 q=p.xz*1.28+.173*wave.xy;
         vec3 slow=washes(q*.28+uTime*vec2(.023,-.036));
         vec3 fast=washes(mat2(.6,-.8,.8,.6)*q*.52+.104*slow.gr+uTime*vec2(-.057,.017));
         vec2 ridges=abs(vec2(slow.g+.24*fast.b,fast.r+.21*slow.b)-vec2(.62,.605));
         vec2 net=1.-smoothstep(vec2(.002),vec2(.043),ridges);
         final+=vec3(.28,.39,.257)*(.53*net.x+.47*net.y+net.x*net.y)*(1.+2.1*max(0.,wave.w))*sun*shadow;
      }else if(p.y>=32.075&&abs(edgeDist)<.142){
         float wet=(1.-smoothstep(.02,.142,abs(edgeDist)))*(1.-smoothstep(32.083,32.108,p.y));
         float polish=pow(max(.0,dot(reflect(normalize(p-cameraPosition),N),uSun)),36.);
         final=final*(1.-.24*wet)+vec3(.31,.37,.41)*wet*polish*sun;
      }
   }
#if defined(PAINT_FIXED) || defined(PAINT_WATER) || defined(PAINT_STONE)
   if(uSeason.x+uSeason.w>.001&&uNoPaint<.5)weatherStone(final,p,N,distance(p,cameraPosition),uKind,detail);
#endif
#if defined(PAINT_FIXED) || defined(PAINT_STONE)
   if(uNoPaint<.5){
      float watch=clamp(uSeason.x+.49*uHour,0.,1.);
      if(watch>.002&&((p.y>.31&&p.y<7.96&&r>46.)||(p.y>22.62&&p.y<28.61&&r>31.2&&r<37.8))){
         gateLight(final,p,N,watch);
      }
      if(uSeason.x>.002){
         vec3 L=${moon};
         vec3 radial=normalize(vec3(p.x,.1,p.z));
         float higher=smoothstep(26.,49.,p.y);
         float outward=smoothstep(-.39,.681,dot(radial,L));
         float openSky=max(outward,smoothstep(30.,49.,r)*.53);
         float rim=1.-abs(dot(normalize(cameraPosition-p),N));
         float silver=max(0.,dot(N,L));
         float light=silver*(.2+.8*openSky)+.37*rim*rim*(.471+.52*openSky);
         float bright=smoothstep(.067,.471,final.g);
         vec3 cool=vec3(.179,.296,.372)*light*(.376+.594*bright);
         if(p.y>41.&&uKind>4.5&&uKind<5.5){
            // A cooler band of skylight along the raised clusters. Keep
            // the shaded leaves behind the towers dark enough to frame them.
            cool+=vec3(.093,.182,.217)*higher*(.21+bright)*(.39+.67*rim);
         }else if(abs(uKind-6.)<.5){
            float arc=smoothstep(.058,.837,rim)*(.33+.71*outward);
            cool+=vec3(.166,.294,.374)*arc*smoothstep(1.,11.,-p.y);
         }
         // Skylight grazes the upper arch stones. Cloudlight reaches
         // the underside, but leaves the seam below the wall in shadow.
         float reach=smoothstep(17.,39.,r);
         float sideLight=outward*reach*smoothstep(.07,.64,silver)*(.36+.64*rim);
         float bounce=(.49+.51*bright)*smoothstep(.094,.721,-N.y+.22*rim);
         cool+=vec3(.217,.27,.235)*sideLight*smoothstep(-2.,13.,p.y);
         cool+=vec3(.108,.139,.122)*bounce*(1.-smoothstep(-3.,4.,p.y));
         final+=cool*uSeason.x;
      }
   }
#endif
#if defined(PAINT_FIXED)
   if(p.z< -20.&&r>28.62&&r<30.22&&abs(p.y-1.25)<.015&&N.y>.88&&uNoPaint<.5)
      final=returnedLight(final,p.xz*10.,r*10.,sillPixel);
#endif
   vec3 painted=tintAir(final*max(.517,1.-touch)+stoneLight,fog*uMist);
#if defined(PAINT_GARDEN) || defined(PAINT_METAL)
   if(abs(uKind-56.)<.5&&uNoPaint<.5){
      painted=mix(painted,vec3(.179,.839,1.),.196+.183*uSeason.x);
      painted+=vec3(.147,.256,.319)*(.37+.719*uSeason.x+.17*uHour);
   }
   if((abs(uKind-40.)<.5||abs(uKind-26.)<.5)&&uNoPaint<.5){
      float wick=clamp(uSeason.x+.51*uHour,0.,1.);
      painted=mix(painted,vec3(1.18,.729,.106),wick);
   }
#endif
#if defined(PAINT_STONE)
   if((abs(uKind-19.)<.5||abs(uKind-31.)<.5&&vertexColor.r>.014)&&uNoPaint<.5&&uSeason.x>.001){
       float lamp=.5+.5*sin(2.362*p.x+1.213*p.y+.983*p.z+6.21*sin(p.y*.471));
       float warmth=.598+.13*detail.b+.023*sin(lamp*29.+uSkyTime*1.23);
       painted=mix(painted,vec3(1.18,warmth,.128),uSeason.x*smoothstep(.651,.819,lamp));
   }
#endif
   return painted;
}
`
// Each surface uses the same shadow, airborne mist and character
// response. Keep mutually exclusive effects out of the same GPU
// program. In particular, a wing never needs to trace a water channel.
// Constant families retain the original specialised branches.
function paintPass(kind,constant){
 if(constant)return 'FIXED'
 if([2,6,9,13,15,18,19,31,48].includes(kind))return 'STONE'
 if([7,20,21,22,23,24,45,46,47,49,50].includes(kind))return 'WATER'
 if(kind>=32&&kind<=37)return 'AIRFRAME'
 if(kind>=39)return 'METAL'
 return 'GARDEN'
}
export function painter(root,TEX,env){
 const wash=root.wash
 TEX.wood??=woodTexture(root,wash?.wood)
 TEX.fans??=fansTexture(wash?.fans)
 TEX.plan??=planTexture(root,wash?.plan)
 TEX.canopy??=skyField(root,wash?.canopy)
 if(wash)delete root.wash
 // Specialize the most frequent stone, leaf and timber surfaces. Other
 // details share the general shader. Both use the same pigment formulas.
 if(!TEX.white){
   const fill=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
   fill.needsUpdate=true;TEX.white=fill
 }
 // Stamp the limestone in world space. A slow bend follows the strata,
 // while the short wash softens repeated chips without blurring mortar.
 const limestone=`
 #ifdef USE_MAP
   vec4 paint;
   if(abs(uKind-1.)<.5&&uNoPaint<.5){
      vec3 stone=vWorld;
      vec2 q=vec2(stone.x-.61*stone.z+.236*stone.y,stone.y+.473*stone.z+.233*stone.x);
      vec2 walk=stone.zx*.106+stone.yy*vec2(.017,-.043);
      vec3 beds=washes(walk);
      vec3 pigment=washes(q*.158+vec2(.28,.581));
      vec2 shift=vec2(.043,.017)*(beds.rg-.5)+vec2(.007,.005)*(pigment.rr-.5);
      vec3 axis=inverseTransformDirection(vNormal,viewMatrix);
      bool tide=abs(stone.y-1.25)<.008&&abs(axis.y)>.954;
      vec2 stamp=tide?stone.xz*.651:vMapUv;
      vec2 uv=stamp+shift;
      vec4 color=texture2D(map,uv);
      float patching=smoothstep(.408,.704,.54*beds.g+.316*pigment.r+.144*pigment.b);
      // One mortar course. Mineral stains can cross a joint, a second
      // mirrored set of joints cannot.
      vec3 fill=color.rgb;
      float frost=smoothstep(.53,.71,.433*pigment.g+.39*beds.r+.177*pigment.b);
      vec3 ground=mix(vec3(1.064,.994,.955),vec3(.794,.869,.901),patching);
      float edge=1.-smoothstep(.154,.313,color.g);
      float flake=smoothstep(.591,.698,.619*pigment.b+.381*beds.b);
      ground=mix(ground,vec3(.644,.871,.517),frost*edge*.742);
      fill=fill*ground*(.945+.133*patching+.146*(pigment.b-.533));
      paint=vec4(fill+vec3(.067,.073,.044)*flake*frost,color.a);
      // A single texel on the quay can cover a whole hand. Break up
      // the lip of the existing joint, using its own height difference
      // for the dark underside and the sky-facing rim. Keep the washes
      // in object space to prevent sparkle along a moving camera path.
      float close=(1.-smoothstep(1.152,4.02,distance(stone,cameraPosition)))*
                  (tide||uWalkstone>.5?1.:1.-smoothstep(.39,.823,abs(axis.y)));
      if(close>.001){
         vec2 foot=stamp*5.84;
         vec3 crust=washes(foot*1.37+walk*.38);
         vec3 powder=washes(foot*4.793+pigment.bg*.116);
         vec3 flow=washes(foot*vec2(2.887,.419)+.036*crust.rg);
         vec2 chisel=vec2(.00106,.00183)*(.69+.65*powder.r);
         float upper=texture2D(map,uv+chisel).g;
         float lower=texture2D(map,uv-chisel).g;
         float lip=clamp((lower-upper)*2.63,-.753,.946);
         float cut=smoothstep(.312,.682,.49*powder.g+.329*powder.r+.181*flow.g);
         float sink=1.-smoothstep(.115,.454,color.g+.067*(cut-.5));
         float seam=smoothstep(.119,.261,color.g)*(1.-smoothstep(.31,.517,color.g));
         float speck=smoothstep(.498,.691,.517*crust.g+.279*powder.g+.204*powder.b);
         float sand=smoothstep(.427,.646,.46*powder.r+.36*flow.r+.18*crust.b);
         float chip=smoothstep(.572,.688,.381*crust.g+.383*powder.b+.236*flow.g+.119*seam);
         float stain=.311*crust.r+.266*flow.g+.272*flow.r+.151*powder.g;
         vec3 lime=mix(vec3(.396,.543,.696),vec3(1.12,.97,.603),sand);
         vec3 fresh=paint.rgb*(1.+.179*(cut-.5)+.131*(powder.g-.52)+.163*(flow.g-.497));
         fresh*=1.+lip*(.597+.423*cut)-.47*chip*sink-.214*seam;
         fresh+=lime*(.212*speck+.143*seam*sand+.145*chip)*(.34+.43*cut);
         float salt=smoothstep(.584,.725,stain+.139*seam+.061*edge);
         float dry=smoothstep(.46,.628,sand*.45+flow.g*.209+.341*powder.b);
         vec3 ochre=mix(vec3(.115,.195,.064),vec3(.559,.659,.144),dry);
         fresh=mix(fresh,ochre*(.661+.477*cut),salt*(.37+.26*dry));
         paint.rgb=mix(paint.rgb,fresh,close);
      }
   }else if(abs(uKind-4.)<.5&&vInk.x<-20.){
      paint=barkPaint(vec2(1.),vec2(0.),inverseTransformDirection(vNormal,viewMatrix));
   }else paint=texture2D(map,vMapUv);
   diffuseColor*=paint;
 #endif
 `
 const mats=new Set(),foreground=new Map()
 const block={sentinel:1,flapter:2,crown:5}
 for(const mesh of root.children){
   if(!mesh.isMesh)continue
   let mat=mesh.material
   const {surface,foliage}=mesh.userData||{}
    // Shore plants are sculpted directly into solid batches, so they
    // have no cutout flag. They can still come between the eye and a swimmer.
    const plant=surface==='fir'||surface==='bush'||surface==='frond'||
       foliage&&['spray','trails','sprigs','twigs','pollen','camphor','varieties'].includes(surface)
   const petals=surface==='corolla'&&/^flowerbeds/.test(mesh.userData?.source)
   const crownSpray=surface==='spray'&&mesh.userData?.source==='canopy'
   const stem=surface==='twigs'&&mesh.userData?.source==='canopy'
   const orchard=['arboretum','evergreen'].includes(mesh.userData?.source)&&
       ['spray','sprigs','camphor','frond'].includes(surface)
   const kind=block[mesh.userData?.source]||(stem?7:crownSpray?6:orchard?4.25:petals?3:plant?4:0)
   if(kind){
     const key=kind+'-'+mat.id
     if(!foreground.has(key))foreground.set(key,mat.clone())
     mat=mesh.material=foreground.get(key)
   }
   if(mats.has(mat))continue
   mats.add(mat)
   const id=mat.userData.mapId
   if(!id)mat.alphaTest=0
   mat.map=TEX[id]??TEX.white
   if(!mat.transparent)mat.blending=T.NoBlending
   const fixed=mat.alphaTest>0?11:[1,3,4,5,8,16,17].includes(mat.userData.kind)?mat.userData.kind:0
   const pass=paintPass(mat.userData.kind,fixed)
   // Petals already have their own program (shore responses). Leave
   // them in the water family but prune the entire refraction path.
   const specialized=mat.userData.kind===47?47:fixed
   const bank=(mat.name==='frond'||mat.name==='petal')&&env.uScurry?.value.length||0
   mat.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,env,{uScreen:{value:kind},uWalkstone:{value:['walkstone','facing','honeyStone'].includes(mat.name)?1:0},uLeafVein:{value:mat.name==='frond'?1:0},uCluster:{value:mat.name==='bush'||mat.name==='fir'?1:0},uWashes:{value:TEX.field},uSward:{value:TEX.meadow},uPlan:{value:TEX.plan},uBower:{value:TEX.canopy},uFan:{value:TEX.fans},uWood:{value:TEX.wood},uKind:{value:mat.userData.kind}})
     shader.uniforms.uTarn={value:mat.name==='tarn'?1:0}
     shader.vertexShader=crownBreeze+'attribute vec2 school;uniform float uBell;\n'+'varying vec2 vInk;varying vec3 vWorld;uniform vec4 uWalker,uCompanion;uniform float uTime,uKind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       bool wildflower=abs(uKind-47.)<.5&&uv.x< -80.;
       if(uKind>9.5&&uKind<12.5||abs(uKind-5.)<.5||abs(uKind-28.)<.5||wildflower){
           float blade=step(11.5,uKind)*(1.-step(12.5,uKind));
           float twig=step(10.5,uKind)*(1.-step(11.5,uKind));
           float canopy=smoothstep(42.,56.,position.y);
           float petals=abs(uKind-28.)<.5?1.:0.;
           float phase=dot(position.xz,vec2(.71,-.43))+.17*position.y;
           float wind=boughWind(phase,canopy,uTime);
           float bend=leafBend(wind,canopy,twig);
           float w=sin(position.x*4.3+position.z*2.117-2.033*uTime);
           float pin=petals>.5&&uv.x<=-2.?(floor(-uv.x*.5)-1.)/512.:uv.x;
           bend=mix(bend,.012*pin*pin*(.59*w+wind),petals+blade);
           transformed+=vec3(1.,-.041*wind,.323)*bend;
           #ifdef ANIMALS
           if((wildflower||uv.y< -3.75)&&uWingJets[0].w+uWingJets[1].w>.001){
              float leaf=clamp(uv.y+5.,.0,1.);
              float sway=wildflower?clamp(uv.y+7.,.0,1.):uv.x>6.?.5+.29*leaf:leaf;
              for(int i=0;i<2;i++){
                 vec4 jet=uWingJets[i];
                 vec2 away=position.xz-jet.xz;
                 float h=jet.y-position.y,r2=dot(away,away);
                 if(h<.0||h>.69||r2>.26)continue;
                 float gust=jet.w*sway*sway*(1.-smoothstep(.011,.157,r2))*(1.-smoothstep(.12,.69,h));
                 transformed.xz+=.028*gust*away*inversesqrt(.004+r2);
                 transformed.y-=.008*gust;
              }
           }
           // Lift the nearest leaves over a passing back. The stem base
           // stays planted and the whole flower moves with its stem.
           if((wildflower||uv.y< -3.75)&&abs(position.x-uScurry[0].x)<.59&&abs(position.z-uScurry[0].y)<.5){
              float pinning=smoothstep(32.094,32.149,position.y);
              vec3 push=vec3(0.);
              for(int i=0;i<ANIMALS;i++){
                 vec2 delta=(position.xz-uScurry[i].xy)*11.8;
                 float strength=(1.-smoothstep(.0,1.,dot(delta,delta)))*uScurry[i].z;
                 push+=vec3(.011*delta.x,.010,.009*delta.y)*strength;
              }
              transformed+=pinning*push;
           }
           #endif
           if(blade>.5&&uWalker.w>.5){
              float h=min(.526,max(.0,uv.y));
              float fall=h*pin;
              vec3 bed=position-vec3(0.,fall,0.);
              vec3 nearBoot=uCompanion.w>.5&&distance(bed,uCompanion.xyz)<distance(bed,uWalker.xyz)?uCompanion.xyz:uWalker.xyz;
              vec2 away=position.xz-nearBoot.xz;
              float push=(1.-smoothstep(.034,.134,length(away)))*(1.-smoothstep(.063,.209,abs(bed.y-nearBoot.y)));
              vec2 sight=position.xz-cameraPosition.xz;
              float clear=1.-smoothstep(.049,.287,length(sight));
              float low=1.-smoothstep(.112,.317,abs(cameraPosition.y-position.y+fall));
              vec2 axis=uWalker.xz-cameraPosition.xz;
              float angle=dot(axis,sight)/max(.004,dot(axis,axis));
              float crossWalk=1.-smoothstep(.042,.16,length(sight-axis*clamp(angle,0.,1.)));
              float trough=low*max(clear,.665*crossWalk);
              float dip=max(push,trough);
              transformed.y-=fall*dip*(.501+.321*pin);
              transformed.xz+=fall*pin*(vec2(.316,.11)*trough+.465*away*push/max(length(away),.031));
           }
       }
       if(uKind>45.5&&uKind<47.5&&!wildflower){
           float hush=sin(1.73*uTime-position.z*1.526-.49*position.x)+.44*cos(2.96*uTime+3.191*position.x-3.97*position.z);
           float next=smoothstep(32.106,32.347,position.y);
           if(uv.x< -350.){
              if(uv.x> -500.){
                 vec2 pull=vec2(.0121*hush,.0053*sin(1.222*uTime-position.x*2.17));
                 for(int i=0;i<2;i++){
                    vec4 who=i==0?uWalker:uCompanion;
                    vec2 d=position.xz-who.xz;
                    float n=length(d);
                    float touch=(1.-smoothstep(.066,.236,n))*(1.-smoothstep(.052,.184,abs(position.y-who.y)));
                    pull+=.043*who.w*touch*d/max(.03,n);
                 }
                 transformed.xz+=pull*uv.y*uv.y;
                 transformed.y-=.134*length(pull)*uv.y;
              }
           }else transformed.y+=.00076*hush*smoothstep(31.982,32.072,position.y);
           transformed.xz+=next*.0112*vec2(hush,.29*sin(3.51*uTime-3.3*position.z)+.218*hush);
       }
       if(uKind>49.5&&uKind<50.5){
          if(uv.y>5.5){
             float t=uv.y-6.,lane=floor(uv.x+.5);
             float phase=13.46*(t-uTime*1.36)+lane*9.218;
             float sway=.0029*sin(phase)+.00186*cos(phase*1.67+lane);
             transformed+=vec3(sin(lane),.457,cos(lane))*t*sway;
          }else if(uv.y>3.5){
             float a=uv.x,start=uv.y-4.;
             float duration=.434+.176*sin(4.*a)+.026*cos(7.*a);
             float reach=.042+.031*sin(5.*a)+.046*cos(a)*cos(a);
             float t=fract(start+uTime/duration);
             transformed.xz+=vec2(sin(a),cos(a))*(t-start)*reach;
             transformed.y+=.4905*duration*duration*(t*(1.-t)-start*(1.-start));
          }else if(uv.y>1.5){
             float t=uv.y-2.;
             float boil=sin(16.39*uTime+9.41*uv.x)+.42*cos(23.76*uTime+.831*t-11.*uv.x);
             float roll=exp(-29.6*(t-.379)*(t-.379));
             transformed.y+=.0082*boil*(.121+.792*roll);
             transformed.xz+=.002*roll*vec2(boil,cos(11.79*uTime-2.*uv.x));
          }else{
             float t=uv.y,wave=t*5.54-uTime*8.19;
             float tremor=.00111*sin(5.41*wave+3.*uv.x)+.00213*sin(1.36*wave-1.261*uv.x)+.00087*sin(2.41*wave+4.32*uv.x);
             transformed+=normal*(.23+t)*tremor;
          }
       }
       if(uKind>53.5&&uKind<55.5){
           vec2 axis=vec2(${swayAxis.x.toFixed(7)},${swayAxis.z.toFixed(7)});
           vec3 pin=vec3(${chime.x.toFixed(7)},${chime.y.toFixed(7)},${chime.z.toFixed(7)});
           float gustHalf=.5+.5*cos(.803*uTime-1.23);
           float turn=.446*sin(1.822*uTime+.198*sin(.641*uTime))*(.269+.731*gustHalf*gustHalf);
           float strike=max(.0,uTime-uBell);
           turn+=.47*sin(7.4*strike)*exp(-1.3*strike);
           vec3 d=transformed-pin;
           float distUp=d.y;
           float dx=dot(d.xz,axis);
           float tail=smoothstep(.333,.549,-distUp)*step(54.5,uKind);
           float wave=sin(6.381*uTime+16.2*distUp+.3*d.x)+.35*cos(11.65*uTime+33.*distUp);
           d.xz+=axis*(dx*(cos(turn)-1.)-distUp*sin(turn)+tail*(.032*wave+.056*gustHalf));
           d.xz+=vec2(-axis.y,axis.x)*tail*(.037*wave+.039*sin(4.7*uTime+18.77*distUp));
           d.y=distUp*cos(turn)+dx*sin(turn)+tail*(.045*gustHalf+.029*wave);
           transformed=pin+d;
       }
       if(uKind>37.5&&uKind<38.5){
           float flicker=sin(uTime*1.7+uv.y*113.218)+.276*cos(uTime*3.22+uv.y*61.214);
           float strength=smoothstep(.976,1.273,flicker)*step(.729,uv.y);
           transformed+=vec3(.031,.016+.011*uv.x,.013)*strength;
       }
       if(uKind>23.5&&uKind<24.5){
           float phase=uv.x*6.12-3.452*uv.y;
           float beat=4.22+.811*cos(uv.y*2.88);
           float gait=beat*uTime+.395*(sin(2.32*uTime+uv.y)-sin(uv.y));
           float stroke=sin(phase-gait)-sin(phase);
           float lane=uv.x*uv.x;
           transformed+=vec3(cos(school.x),0.,-sin(school.x))*(school.y*lane*stroke);
           transformed.y+=.0013*sin(phase+uTime*2.254)*lane;
       }
       vInk=uv;
       if(abs(uKind-5.)<.5&&uv.y< -3.75&&uv.x>6.)vInk.x-=8.;
       if(abs(uKind-28.)<.5&&uv.x<=-2.)vInk.x=fract(-uv.x*.5)*2.;
       vec3 anchor=(uKind>9.5&&uKind<12.5||abs(uKind-5.)<.5)?position:transformed;
       vWorld=(modelMatrix*vec4(anchor,1.)).xyz;`)
     const surfaceShader='#define PAINT_'+pass+' 1\n'+fragment
     if(bank)shader.vertexShader='#define ANIMALS '+bank+'\nuniform vec3 uScurry[ANIMALS];uniform vec4 uWingJets[2];\n'+shader.vertexShader
     const pigment=specialized?surfaceShader.replace('uniform float uKind;',`const float uKind=${specialized}.;`):surfaceShader
     if(specialized)shader.vertexShader=shader.vertexShader.replace('uniform float uTime,uKind;',`uniform float uTime;const float uKind=${specialized}.;`)
     shader.fragmentShader=shader.fragmentShader
       .replace('#include <map_fragment>',specialized===1||specialized===4?limestone:'#include <map_fragment>')
       .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
       .replace(/void main\s*\(\s*\)\s*\{/,pigment+'\nvoid main() {')
       .replace(/#include <lights_lambert_fragment>[\s\S]*?#include <opaque_fragment>/,'vec3 outgoingLight=toPaint(diffuseColor.rgb,normal,uSun,getShadowMask(),diffuseColor.a);\n#include <opaque_fragment>')
   }
   mat.customProgramCacheKey=()=> 'paint-laputa-v2:'+pass+':'+specialized+':'+bank
   mat.needsUpdate=true
 }
}
