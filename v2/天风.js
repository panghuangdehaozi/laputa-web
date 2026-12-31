import * as T from 'three'
import {predictVolume,volumes} from './云纹.js'
// A high, broken stratum. The same field is evaluated by looking up
// through the blue sky, and by projecting a point in the city towards
// the sun. Motion is entirely in world space.
export const sail=`
float sailField(vec2 q){
   float phase=tm+16.8;
   q-=vec2(3.56,2.197)*phase;
   vec3 wind=vec3(q.x,0.,q.y);
   float bunch=textureLod(tufts,wind/1251.+vec3(.347,.145+.00162*phase,.724),0.).r;
   float streak=textureLod(tufts,wind.zxy/436.+vec3(.329,.816,.063-.00176*phase),0.).r;
   return smoothstep(.501,.708,.732*bunch+.268*streak);
}
`
export function weatherTexture(name,data){
 const [w,h]=volumes[name]
 if (data.byteLength!==w*h*w*2) throw Error('Bad weather data')
 const t=new T.Data3DTexture(new Uint8Array(data),w,h,w)
 t.format=T.RGFormat;t.type=T.UnsignedByteType
 t.minFilter=t.magFilter=T.LinearFilter
 if(name==='tufts')t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping
 t.needsUpdate=true
 return t
}

const vert=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const sky=`
varying vec2 v;
uniform mat4 cameraFrame;
uniform vec2 lens;
uniform vec3 eye,light;
uniform float tm,inspection;
uniform sampler2D aerial,coverage;
uniform vec2 skyStep;
uniform int uCloudSteps,uFarSteps;
uniform highp sampler3D banks,towers,tufts;
${sail}
float randomize(vec2 p){
  vec3 k=fract(p.xyx*.1031);
  k+=dot(k,k.yzx+33.33);
  return fract((k.x+k.y)*k.z);
}
float noise(vec2 p){
 vec2 i=floor(p),w=fract(p);
 w=w*w*(3.-2.*w);
 return mix(mix(randomize(i),randomize(i+vec2(1,0)),w.x),mix(randomize(i+vec2(0,1)),randomize(i+vec2(1)),w.x),w.y);
}
float fbm(vec2 p){
 mat2 r=mat2(1.7,1.3,-1.3,1.7);
 return .5*noise(p)+.26*noise(r*p)+.13*noise(r*r*p)+.07*noise(r*r*r*p)+.04*noise(r*r*r*r*p);
}

vec3 beyond(vec3 d,float sun){
 float alt=d.y;
 vec3 azure=mix(vec3(.514,.806,.867),vec3(.196,.603,.724),smoothstep(-.075,.21,alt));
 azure=mix(azure,vec3(.126,.452,.694),smoothstep(.16,.90,alt));
 azure+=vec3(.207,.137,.074)*pow(sun,4.);
 azure+=vec3(.49,.352,.2)*pow(sun,17.);
 azure+=vec3(.83,.77,.57)*pow(sun,170.);
 azure+=vec3(.91,.79,.64)*smoothstep(.99968,.99982,sun);
 // Wind-combed ribbons high over the sun. Perspective is tied to altitude.
 if(alt>.012){
  float t=(2600.-eye.y)/max(.035,alt);
  vec2 p=(eye.xz+d.xz*t-vec2(13.6,4.57)*tm)/3400.;
  p=mat2(.97,.25,-.25,.97)*p;
  float u=fbm(p*vec2(1.3,3.5));
  float z=fbm(p*vec2(3.6,15.)+vec2(u,.52*fbm(p*4.)+u*3.));
  float crest=smoothstep(.57,.79,z*.54+.46*u);
  azure=mix(azure,vec3(1.,.988,.897),(.156*crest+.024*u+.039*smoothstep(.34,.59,z)*smoothstep(.39,.72,u))*smoothstep(.01,.19,alt));
 }
 if(alt>.301){
   float t=(1234.-eye.y)/alt;
   vec2 steppe=eye.xz+t*d.xz-light.xz*(1204./light.y);
   float w=sailField(steppe);
   float mist=fbm((steppe-vec2(3.56,2.197)*(tm+16.8))*vec2(.00471,.0117));
   float haze=smoothstep(.3,.78,alt)*(.26+.74*smoothstep(.29,.74,mist));
   float cut=smoothstep(.27,.76,w+.21*(mist-.55));
   float gleam=smoothstep(.035,.74,w);
   azure=mix(azure,mix(vec3(.982,.97,.888),vec3(.821,.907,.919),cut),haze*(.413*gleam+.091*w));
  }
 vec3 base=mix(azure,vec3(.927,.936,.879),.574*exp(-alt*alt*92.));
 if(alt<.048){
   // A low, aerially veiled, painted stratum set far below the free-flight range.
   vec2 foot=(eye.xz+d.xz*((1830.+eye.y)/max(.018,-d.y))-vec2(10.72,4.11)*tm);
   vec2 tile=foot/vec2(5450.,3340.)+vec2(.328,.249);
   float cloudiness=fbm(tile*6.);
   vec2 t1=.025+.95*abs(fract(tile*.5)*2.-1.);
   vec2 t2=.025+.95*abs(fract((mat2(1.08,.71,-.71,1.08)*tile+.47)*.5)*2.-1.);
   vec3 a=textureLod(aerial,t1,0.).rgb,b=textureLod(aerial,t2,0.).rgb;
   float f=dot(mix(a,b,smoothstep(.31,.69,cloudiness)),vec3(.44,.36,.2));
   vec3 deep=mix(vec3(.243,.448,.579),vec3(.397,.636,.733),cloudiness);
   vec3 paint=mix(a,b,smoothstep(.31,.69,cloudiness));
   deep=mix(deep,vec3(.762,.843,.899),.518*smoothstep(.459,.9,f-.16*cloudiness));
   deep=mix(deep,paint*vec3(.893,.914,.95)+vec3(.114,.105,.088),.367);
   base=mix(base,deep,smoothstep(.02,.46,-alt));
 }
 return base;
}
vec2 segment(vec3 ro,vec3 rd,vec3 lower,vec3 upper){
 vec3 a=(lower-ro)/rd,b=(upper-ro)/rd;
 vec3 c=min(a,b),e=max(a,b);
 return vec2(max(max(c.x,c.y),max(0.,c.z)),min(min(e.x,e.y),e.z));
}
float expand(float r){return r<.4?(r-.4)*48.-2.:(r-.56)*12.5;}
// The distant line of small cauliflower clouds is a vertically compressed
// stratum. Its position tracks the eye even in free flight below the city.
vec3 distant(vec3 d,float sun,float t0,float jitter){
 vec2 band=segment(eye,d+vec3(1e-7),vec3(-5830.,-1210.,-5830.),vec3(5830.,220.,5830.));
 // A ray that misses the band exits the loop with zero opacity. Use the
 // same background path below to avoid a D3D11 early-return warning.
 vec4 sum=vec4(0.);
 // Inside this box the extinction term below is exactly zero. Starting
 // at its exit frees samples for thin distant banks. Limit each stride
 // in voxel units so a ray cannot leap over a whole bank at a tile seam.
 vec2 clearAir=segment(eye,d+vec3(1e-7),vec3(-1080.,-596.68,-1080.),vec3(1080.,220.,1080.));
 float t=max(t0,band.x);
 if(clearAir.y>clearAir.x)t=max(t,clearAir.y);
 vec3 scale=vec3(.534,.776,.534);
 float unit=10./length(d*scale);
 for(int j=0;j<uFarSteps;j++){
  if(sum.a>.985||t>=band.y)break;
  vec3 p=eye+t*d;
  vec3 q=(p+vec3(0.,449.,0.))*scale;
  q.xz=mat2(.829,.559,-.559,.829)*q.xz+vec2(457.,117.)-vec2(1.47,1.06)*tm;
  q.y+=20.*sin(q.x*.0063+q.z*.0023)+.037*length(q.xz-vec2(457.,117.));
  vec3 uv=(q+vec3(1120.,490.,1120.))/vec3(2240.,960.,2240.);
  uv.xz=fract(uv.xz);
  vec2 raw=textureLod(towers,uv,0.).rg;
  float field=expand(raw.r);
  float ds=clamp(-field*.81-.45,.67,3.315);
  if(field>-1.26){
   vec2 fleck=textureLod(tufts,q*.006,0.).rg-.5;
   float rho=smoothstep(-.59,.93,field+fleck.x*1.38-.07);
   float h=smoothstep(1080.,1410.,max(max(abs(p.x),abs(p.z)),max(-p.y*1.81,0.)));
   float l=clamp(raw.g+.61*fleck.y-.043,0.,1.);
   vec3 c=mix(vec3(.458,.657,.773),vec3(.973,.943,.844),smoothstep(.08,.83,l));
   vec3 air=mix(vec3(.48,.721,.845),vec3(.83,.89,.911),smoothstep(-.39,.01,d.y));
   c=mix(c,air,.32+.42*smoothstep(1390.,4520.,t));
   h*=smoothstep(0.,119.,band.y-t);
   float a=(1.-sum.a)*(1.-exp(-1.324*rho*h));
   sum+=a*vec4(c,1.);
   ds=.594;
  }
  t+=ds*unit*(.984+.032*jitter);
 }
 // Behind an opaque bank the upper-deck fbm is imperceptible.
 if(sum.a>.985)return sum.rgb/sum.a;
 return sum.rgb+(1.-sum.a)*beyond(d,sun);
}
void main(){
 // Sample all four corners and the centre in resolved scene pixels.
 if(skyStep.x>0.){
   vec2 size=vec2(textureSize(coverage,0));
   vec2 p=gl_FragCoord.xy*skyStep;
   vec2 a=(p-.5*skyStep)/size,b=(p+.5*skyStep)/size;
   float corners=min(min(textureLod(coverage,a,0.).a,textureLod(coverage,b,0.).a),
                     min(textureLod(coverage,vec2(a.x,b.y),0.).a,textureLod(coverage,vec2(b.x,a.y),0.).a));
   if(min(corners,textureLod(coverage,p/size,0.).a)>=.999){
     gl_FragColor=vec4(0.);return;
   }
 }
 vec3 d=normalize(mat3(cameraFrame)*vec3((v*2.-1.)*lens,-1.));
 float sun=max(dot(light,d),0.);
 float centre=-dot(eye,d);
 // The updraft bends the wind around the city. Advect both origins and
 // rays in their own frames so volume boundaries stay well outside the cloud.
 // The mist around a buttress travels across the line of sight sooner than
 // the cumulus towers. There is no scrolling plane or periodic camera reset.
 float nearAngle=tm*.0144+.052*sin(tm*.074),farAngle=-tm*.0097-.036*sin(tm*.052);
 mat2 eddy=mat2(cos(nearAngle),sin(nearAngle),-sin(nearAngle),cos(nearAngle));
 mat2 current=mat2(cos(farAngle),sin(farAngle),-sin(farAngle),cos(farAngle));
 vec3 wind=vec3(-sin(tm*.073)*7.1,sin(tm*.119)*1.97,sin(tm*.083)*5.6);
 vec3 drift=vec3(-sin(tm*.041)*32.,sin(tm*.038)*12.,sin(tm*.024)*26.);
 vec3 rd=d+vec3(1e-7);
 vec3 sideSun=light,farSun=light;
 sideSun.xz=eddy*light.xz;farSun.xz=current*light.xz;
 vec3 inner=eye,outer=eye,inDir=rd,outDir=rd;
 inner.xz=eddy*eye.xz;outer.xz=current*eye.xz;
 inDir.xz=eddy*rd.xz;outDir.xz=current*rd.xz;
 inner+=wind;outer+=drift;
 const vec3 lo=vec3(-228.,-132.,-228.),hi=vec3(228.,84.,228.);
 const vec3 low=vec3(-1120.,-490.,-1120.),high=vec3(1120.,470.,1120.);
 vec2 nb=segment(inner,inDir,lo,hi);
 vec2 mb=segment(outer,outDir,low,high);
 bool hidden=false;
 if(nb.y<nb.x)nb=vec2(-1.);
 // The central 97 m of the nearest volume is clear by construction.
 // If the opaque mass of the city is reached inside the cylinder the
 // march ends immediately on entering it, including when still on deck.
 float xx=max(1e-8,dot(d.xz,d.xz));
 float yy=dot(eye.xz,d.xz);
 float disc=yy*yy+xx*(96.64*96.64-dot(eye.xz,eye.xz));
 float radius=sqrt(max(0.,disc));
 vec2 voidZone=vec2(-yy-radius,-yy+radius)/xx;
 voidZone=vec2(max(nb.x,voidZone.x),min(nb.y,voidZone.y));
 if(hidden && mb.y<=voidZone.y && mb.y>voidZone.x)mb.y=voidZone.x;
 float t=mb.x;
 vec4 accum=vec4(0.);vec3 pigment=vec3(0.);
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 billow=vec3(-.086,-.146,.067)*tm;
 vec3 sunward=vec3(.947,.904,.818);
 vec3 silver=vec3(.351,.444,.602);
 vec3 vapor=vec3(.645,.794,.867);
 float forwardGlow=pow(sun,7.);
 vec3 tint=mix(vec3(.411,.702,.785),vec3(.914,.892,.809),forwardGlow);
 for(int i=0;i<uCloudSteps;i++){
   if(t>=mb.y||accum.a>.987)break;
   if(t>=voidZone.x&&t<voidZone.y-.001)t=voidZone.y;
   if(t>=mb.y)break;
   bool nearField=t>=nb.x && t<nb.y;
   float unit=nearField?3.:10.;
   vec3 pos=eye+d*t;
   vec3 q=nearField?inner+t*inDir:outer+t*outDir;
   vec2 raw=nearField?textureLod(banks,(q-lo)/(hi-lo),0.).rg:textureLod(towers,(q-low)/(high-low),0.).rg;
   float field=expand(raw.x);
   if(nearField)field=min(field,(length(pos.xz)-99.)*.302);
   float stop=nearField?nb.y:(t<nb.x?nb.x:mb.y);
   float stepSize=max(.69,(-field-.79)*.927);
   if(field> -1.26){
     // Successive lobes of the cloud and the texture of its rim advect together.
     vec3 coord=q/unit;
     coord.xz+=vec2(.66,-.513)*sin(coord.y*.173+tm*.106);
     coord.x+=.37*sin(coord.z*.317+coord.y*.19+tm*.046);
     vec2 detail=textureLod(tufts,(coord+billow)*.048,0.).rg-.5;
     vec2 fleck=textureLod(tufts,(coord.yzx-billow.zxy*.43)*.195,0.).rg-.5;
     vec2 stroke=textureLod(tufts,(coord.zxy+billow.yzx*.1)*vec3(.756,.48,1.48),0.).rg-.5;
     float dist=field-.172+detail.x*2.233+fleck.x*.931+stroke.x*.174;
     stepSize=.307+.28*smoothstep(.12,1.55,dist)+.36*smoothstep(.34,1.36,-dist);
     float rho=smoothstep(-.258,.647,dist);
     float lint=smoothstep(-.872,-.22,dist)*smoothstep(.0,.64,fleck.x*.77+.476*stroke.x);
     rho+=.184*lint*(1.-rho);
     if(nearField){
        float bank=smoothstep(12.,94.,pos.x)*smoothstep(27.,98.,pos.z);
        float west=(1.-smoothstep(-96.,-29.,pos.x))*smoothstep(69.,112.,pos.z);
        float thickness=.101+.225*bank+.135*west+.086*smoothstep(146.,197.,length(pos.xz));
        rho*=thickness*smoothstep(97.,123.,length(pos.xz));
        rho*=mix(.83+.65*detail.x,1.,bank);
     }
     // Leave the sightline back to the island clear in the four orbit
     // views. During free flight, passing vapour can envelop the viewer.
     if(inspection>.0005){
       float gap;
       if(nearField){
         float side=smoothstep(28.,111.,length(pos.xz-eye.xz*max(0.,dot(pos.xz,eye.xz)/max(1.,dot(eye.xz,eye.xz)))));
         float clearCore=mix(.033,1.,side)*smoothstep(4.,72.,t);
         gap=mix(clearCore,1.,smoothstep(-62.,59.,t-centre));
       }else gap=.004+.996*smoothstep(-221.,-96.,t-centre);
       rho*=mix(1.,gap,inspection);
     }
     if(rho>.002){
       float path=min(stepSize,(stop-t)/unit);
       float a=1.-exp(-rho*path*(nearField?1.38:2.36));
       float l=raw.y+(detail.y*.577+fleck.y*.327+stroke.y*.091)*(.557+.443*raw.y);
       // Retain the same sun-facing edges as the volume circulates.
       float mismatch=nearField?1.-cos(nearAngle):1.-cos(farAngle);
       if(mismatch>.04){
          vec3 offset=nearField?sideSun:farSun;
          float ahead=nearField?textureLod(banks,(q-lo+offset*13.)/(hi-lo),0.).r:textureLod(towers,(q-low+offset*43.)/(high-low),0.).r;
          float sunglint=smoothstep(-2.15,2.,field-expand(ahead));
          l+=.203*mismatch*(sunglint-l);
       }
       l=clamp(l+.074*max(0.,.43-dist),0.,1.);
       // Shape the cloud as three broad washes. The cooler bounce lights
       // the lower fold. Only the exposed silvery edge reaches paper white.
       float sh=.517*smoothstep(.118,.638,l)+.483*smoothstep(.25,.408,l);
       float stratus=clamp(.421+.029*q.y/unit+.369*detail.x,0.,1.);
       vec3 lower=silver+vec3(.032,.061,.082)+vec3(.039,.048,.031)*stratus;
       lower+=vec3(.035,.052,.041)*smoothstep(.52,.98,-d.y);
       vec3 color=mix(lower,vec3(.681,.761,.817),sh);
       float key=.471*smoothstep(.363,.94,l)+.529*smoothstep(.531,.689,l);
       color=mix(color,sunward,key);
       float fringe=1.-smoothstep(-.17,.72,dist);
       color+=vec3(.097,.079,.053)*fringe*smoothstep(.25,.835,l);
       color+=vec3(.051,.062,.079)*smoothstep(.778,1.,l);
       color+=vec3(.297,.173,.072)*forwardGlow*(.28+.72*sh);
       color+=vec3(.053,.045,.036)*(.923*fleck.x+.671*stroke.x);
       float fog=1.-exp(-t*.000696);
       color=mix(color,tint,fog*(.857-.432*key));
       color+=vec3(.017,.014,.009)*(.26+.74*key);
       if(nearField)color=mix(color+vec3(.026,.014,.016),vapor,.037);
       float w=(1.-accum.a)*a;
       vec4 part=vec4(color*w,w);
       accum+=part; pigment+=coord*w;
     }
   }
   t=min(stop+.02,t+unit*stepSize*(.948+.104*jitter));
 }
 vec3 c=accum.rgb;
 if(!hidden){
    if(accum.a>.986)c/=accum.a;
    else c+=(1.-accum.a)*distant(d,sun,max(mb.y,0.),jitter);
 }
 // Break up smooth washes, using the centroid of the scattering samples
 // so that brush markings travel with the bank, not across the windshield.
 if(accum.a>.016){
    vec3 p=pigment/accum.a;
    vec3 cloth=vec3(p.x-p.z*.4,p.y*1.18,p.z+p.x*.3);
    float pencil=textureLod(tufts,cloth*vec3(.58,1.49,1.11),0.).x-.5;
    vec2 uv=(cloth.xy+cloth.zy*vec2(.51,.08))*vec2(.019,.048);
    float bristle=textureLod(aerial,uv,1.1).g-textureLod(aerial,uv,3.2).g;
    float f=smoothstep(.029,.93,accum.a);
    c+=f*(.028*pencil+.197*bristle);
 }
 gl_FragColor=vec4(c,1.);

}
`

// Decode the two independent six-bit channels (distance and illumination).
// Embed the compressed fields in the offline HTML with no file:// fetches.
export async function weather(data){
 const unpack=globalThis.voyage?.unpack
 if(!unpack&&!globalThis.DecompressionStream)return null
 const set={}
 await Promise.all(Object.entries(data).map(async([id,code])=>{
    const packed=typeof code==='string'?Uint8Array.from(atob(code),v=>v.charCodeAt(0)):code.predicted||code
    const src=unpack?await unpack(packed):new Uint8Array(await new Response(
       new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    if(code.predicted)predictVolume(id,src)
    const n=src.length/2,raw=new Uint8Array(src.length)
    for(let i=0;i<n;i++){
       raw[2*i]=Math.round(255*src[i]/63)
       raw[2*i+1]=Math.round(255*src[n+i]/63)
    }
    set[id]=weatherTexture(id,raw.buffer)
 }))
 return set
}

// A finite-focus lens for the distant sky surrounds the orthographic study.
// Close perspectives use the very same sight lines as the garden camera.
export function atmosphere(gl,TEX,env){
 if(!TEX.weather)return null
 const target=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
 const U={uCloudSteps:{value:0},uFarSteps:{value:0},skyStep:{value:new T.Vector2()},coverage:{value:null},aerial:{value:TEX.aerial},cameraFrame:{value:new T.Matrix4()},lens:{value:new T.Vector2()},
    eye:{value:new T.Vector3()},light:env.uSun,tm:{value:0},inspection:{value:1}}
 for(const [id,map] of Object.entries(TEX.weather))U[id]={value:map}
 const s=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const material=new T.ShaderMaterial({uniforms:U,vertexShader:vert,fragmentShader:sky,depthWrite:false,depthTest:false})
 const rect=new T.Mesh(new T.PlaneGeometry(2,2),material)
 rect.frustumCulled=false;s.add(rect)
 let windTime=-Infinity,lastW,lastH,lastRotation,lastQuick,lastSun,lastDusk,limit
 const d=new T.Vector3(),twist=new T.Matrix4(),view=new T.Matrix4(),projection=new T.Matrix4()
 return {texture:target.texture,compile:()=>gl.compile(s,eye),
   setQuality(q){
     limit=q.cloudPixels
     U.uCloudSteps.value=q.cloudSteps
     U.uFarSteps.value=q.farSteps
     windTime=-Infinity
     if(!q.cloudMode)target.dispose()
   },
   render(cam,state,w,h,quick,coverage){
     const now=state.time??0,rotation=state.bearing??0
     cam.updateMatrixWorld()
     const same=w===lastW&&h===lastH&&rotation===lastRotation&&quick===lastQuick&&
       lastSun===state.sun&&lastDusk===state.dusk&&view.equals(cam.matrixWorld)&&projection.equals(cam.projectionMatrix)
     // Moving geometry invalidates masked texels. Cache only complete skies.
     if(same&&!U.skyStep.value.x&&Math.abs(now-windTime)<.074)return
     const k=Math.min(1,Math.sqrt((quick?Math.min(278000,limit):limit)/(w*h)))
     const tw=Math.max(1,Math.round(w*k)),th=Math.max(1,Math.round(h*k))
     if(coverage&&state.live&&!same)U.skyStep.value.set(w/tw,h/th)
     else U.skyStep.value.set(0,0)
     U.coverage.value=coverage
     lastW=w;lastH=h;lastRotation=rotation;lastQuick=quick;lastSun=state.sun;lastDusk=state.dusk
     view.copy(cam.matrixWorld);projection.copy(cam.projectionMatrix)
     windTime=now
     const m=U.cameraFrame.value
     m.copy(cam.matrixWorld)
     const p=U.eye.value
     if(cam.isPerspectiveCamera){
        p.copy(cam.position)
        U.lens.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
     }else{
        const H=cam.top-cam.bottom,W=cam.right-cam.left
        const distance=Math.max(88.,1.44*H)
        cam.getWorldDirection(d)
        p.copy(cam.position).addScaledVector(d,190-distance)
        U.lens.value.set(W/(2*distance),H/(2*distance))
     }
     p.y-=17.66
     p.multiplyScalar(1.832)
     if(rotation){
       twist.makeRotationY(rotation)
       m.premultiply(twist);p.applyMatrix4(twist)
     }
     U.tm.value=now*.51+3.148
     if(target.width!==tw||target.height!==th)target.setSize(tw,th)
     gl.setRenderTarget(target);gl.render(s,eye)
   }
 }
}
