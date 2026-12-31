import {crystalLight,journal,responses} from './旅人/见闻.js'
import {loadQuality,resolveQuality,saveQuality} from './画质.js'
import {assembleVehicle} from './航行/载具.js'
import {seat} from './航行/乘员.js'
import {winding} from './潮盘.js'
import {atPad,padShadow,aircraftRange} from './停机坪.js'
import {berthShadow} from './机坪日影.js'
import {wingWake} from './航行/翼流.js'
import {firmament,cityLight} from '../v3/天象.js'
import {windows} from '../v3/灯盏.js'
import {towerGuest} from '../v3/塔畔.js'
import {furAlpha} from '../v3/狐松鼠.js'
import {showers,openAir} from '../v3/雨幕.js'
import {clockwork} from './星廊.js'
import {turnWindGauge} from './看云台.js'
import {twilight} from './背光.js'
import {hoistRig} from './云梯.js'
import {keeper} from './凝望.js'
import {partitions,detailRange,waterOverlay} from './分区.js'
import {routesIn} from './旅人/随行.js'
import {waterField} from './水波.js'
import {basins,level as poolLevel,mirrorRadius,steadyMirror} from '../v3/水系.js'
import {chamber} from '../v3/深水.js'
import {interiorLight} from '../v3/内景/天光.js'
import {sheltered} from '../v3/内景/门景.js'
import {setSoles} from '../v3/内景/着地.js'
import {shoreLife} from '../v3/水庭小兽.js'
import {family} from '../v3/池畔.js'
import {valleyMist,vapourGain} from '../v3/桥雾.js'
import {companions,shadowKit} from './旅人/同行者.js'
import {veil} from './近云.js'
import {groveLight,seeds} from './林光.js'
import {nearLeaves,leafPaint} from './梢叶.js'
import {visitors} from './飞羽.js'
import {atmosphere} from './天风.js'
import {sward} from './草叶.js'
import {shoal} from './锦鲤.js'
import {streamPaint} from './瀑布.js'
import {airspace} from './航行/空域.js'
import {framing,reframe,partyLens} from './取景.js'
import {comparison} from './尺度.js'
import {arrival} from './北港.js'
import {boardPassengers} from './预热.js'
import {retirePaint} from './装箱.js'
import {painter} from './绘制.js'
import * as T from 'three'
import {v,polar,D,rng} from './造型.js'

// Birth positions and velocities change only on foot contact. The GPU
// integrates each short ballistic arc in city units (10 m per unit).
function waterSplash(scene,env,field){
 const count=96,rand=rng(68112)
 const geometry=new T.BufferGeometry()
 const position=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
 const launch=new T.BufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',position)
 geometry.setAttribute('launch',launch)
 const material=new T.ShaderMaterial({
    uniforms:{uTime:env.uTime,uPx:env.uPx},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float uTime,uPx;
      attribute vec4 launch;
      varying float fade;
      void main(){
         float t=uTime-launch.w;
         float life=2.04*launch.y;
         if(t<0.||t>=life){
            fade=0.;gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
         }
         vec3 p=position+t*launch.xyz;
         p.y-=.49*t*t;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
         fade=(1.-smoothstep(.48,1.,t/life))*smoothstep(.055,.16,gl_Position.w);
         float size=.00162+.00086*smoothstep(.07,.26,launch.y);
         gl_PointSize=clamp(size*uPx*projectionMatrix[1][1]/max(.01,gl_Position.w),1.,10.);
      }`,
    fragmentShader:`
      varying float fade;
      void main(){
         vec2 p=gl_PointCoord-.5;
         float r=dot(p,p);
         float glint=exp(-39.*dot(p+.137,p+.137));
         float edge=smoothstep(.048,.176,r);
         vec3 ice=mix(vec3(.33,.74,.95),vec3(.92,.99,1.),edge);
         gl_FragColor=vec4(ice+.69*glint,fade*(1.-smoothstep(.15,.25,r))*(.43+.51*glint+.31*edge));
      }`
 })
 const points=new T.Points(geometry,material)
 points.name='涉水飞沫'
 points.frustumCulled=false;points.visible=false;points.renderOrder=11
 scene.add(points)
 let cursor=0,until=-Infinity,owner=null,last=-Infinity
 function update(w,time,scale,friend){
    // Switching the lead preserves droplets that are still in flight.
    if((owner!==w&&owner!==friend)||time<last){
       launch.array.fill(0)
       launch.needsUpdate=true
       cursor=0;until=-Infinity
    }
    owner=w;last=time
    let dirty=false
    const a=w?.waterEvents,b=friend?.waterEvents
    while(a?.length||b?.length){
       // Drain each step at its original location, even as the pair
       // alternate along the bank or one of them lands in the water.
       const e=(a?.length?a:b).shift()
       field.hit(e)
       if(e.strength<.25)continue
       const n=Math.round((e.landing?30+9*e.landing:6+10*e.strength)*scale)
       for(let i=0;i<n;i++){
          const a=rand(0,Math.PI*2),speed=rand(.036,.152)*(.76+e.strength*.48)
          const dx=Math.sin(a),dz=Math.cos(a),up=rand(.061,.149)*(1+.36*e.strength+.44*e.landing)
          position.setXYZ(cursor,e.x+.009*dx,e.y+.001,e.z+.009*dz)
          launch.setXYZW(cursor,speed*dx,up,speed*dz,time)
          cursor=(cursor+1)%count
          until=Math.max(until,time+2.04*up)
          dirty=true
       }
    }
    if(dirty)position.needsUpdate=launch.needsUpdate=true
    points.visible=time<until
 }
 return {points,update}
}

// Offscreen colour pass, contact shading and a separate sky layer.
export function renderer(c,capture=false){
 return new T.WebGLRenderer({canvas:c,antialias:false,alpha:true,preserveDrawingBuffer:capture,powerPreference:'high-performance'})
}
// Fit the actors and start compiling their shaders while the city is
// still in the workers. These are the final scene lights and uniforms.
export function lighting(gl,TEX,hi){
 const scene=new T.Scene()
 const env={...shadowKit(),uShelter:{value:0},uSkids:{value:new T.Vector4(0,0,0,1)},uStudyOn:{value:0},uStudyFeet:{value:null},uPx:{value:960},uTime:{value:0},uTree:{value:1},uSun:{value:v(1,.89,.6).normalize()},uHour:{value:0},uMist:{value:1},uFine:{value:1},uNoPaint:{value:0}}
 env.uScurry={value:family.map(()=>new T.Vector3())}
 Object.assign(env,{uSeason:{value:new T.Vector4(0,0,0,0)},uSkyTime:{value:0},uStill:{value:0},uExposure:{value:1}})
 env.uKeel={value:new T.Vector4(0,0,0,9)}
 const wake=wingWake()
 env.uWingJets={value:wake.jets}
 const key=new T.DirectionalLight(0xfff7ed,1.72)
 const fill=new T.HemisphereLight(0xf5f8ff,0xebf2ff,1.16)
 const rim=new T.DirectionalLight(0xe1f1ff,1.17)
 key.castShadow=rim.castShadow=true
 scene.add(key,key.target,rim,rim.target,fill)
 // Both scene passes need the same lighting and shadow shader variants.
 for(const light of [key,rim,fill])light.layers.enable(1)
 env.leafField={value:TEX.field}
 const cast=new T.Group()
 scene.add(cast)
 env.uRoom={value:0}
 env.uWriting={value:new T.Vector4()}
 const wardrobe=companions(cast,env,gl,rim,hi)
 return {key,rim,scene,cast,env,wardrobe,wake}
}
function resizeTarget(rt,w,h,samples=rt.samples){
 const resized=w!==rt.width||h!==rt.height
 if(samples!==rt.samples){
    // setSize disposes the old attachments only for an actual size change.
    if(!resized)rt.dispose()
    rt.samples=samples
 }
 if(resized)rt.setSize(w,h)
}
// Compile the actual sky, water and compositing passes while the model
// is being built. Keep their original textures and uniforms for first use.
// An offscreen target and the final canvas have different colour spaces.
export function screens(gl,TEX,stage,hi,warm=false,water){
 const {env,key}=stage
 const empty=new T.Texture()
 env.uDrowned={value:empty};env.uChannel={value:0}
 env.uBell={value:-100}
 Object.assign(env,{uSkim:{value:Array.from({length:4},()=>new T.Vector4(100,100,0,1))},uMirror:{value:empty},uMirrorView:{value:new T.Matrix4()},uReflect:{value:0}})
 const field=waterField(gl,env,resizeTarget)
 const target=new T.WebGLRenderTarget(4,4,{depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 target.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType)
 const quad=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const skyVolume=atmosphere(gl,TEX,env)
 const updraft=veil(gl,env,TEX,hi)
 const u={front:{value:updraft?.texture??TEX.aerial},cloudFront:{value:0},horizon:{value:skyVolume?.texture??TEX.aerial},cloudiness:{value:0},skytex:{value:TEX.aerial},field:{value:TEX.field},info:{value:new T.Vector4()},current:{value:new T.Vector4()},src:{value:target.texture},depthBuf:{value:target.depthTexture},pixel:{value:new T.Vector2()},persp:{value:0},unit:{value:1},style:{value:0}}
 Object.assign(u,{groveEye:{value:v()},groveTime:env.uTime,groveSun:env.uSun,groveCone:{value:new T.Vector2()},
   groveWorld:{value:new T.Matrix4()},groveDepth:{value:empty},groveGain:{value:0},groveShadow:{value:key.shadow.matrix}})
 Object.assign(u,{uSeason:env.uSeason,uBow:{value:0},uSkyTime:env.uSkyTime,scoutAt:{value:v()}})
 const halfTarget=new T.WebGLRenderTarget(2,2,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 Object.assign(u,{uRush:{value:0},uFlightTime:env.uTime,uAoTaps:{value:0},uGroveSteps:{value:0},uCloudMode:{value:0},
    meniscus:{value:0},belowLens:{value:empty},mistGain:{value:0},
    doorMix:{value:0},doorImage:{value:empty},
   halfTex:{value:empty},halfPixel:{value:new T.Vector2()},useHalf:{value:false},uEdgeResolve:{value:false},uInbound:{value:false}})
 const vertexShader=`varying vec2 uv0;
 void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
 const shared=`varying vec2 uv0;
 uniform sampler2D depthBuf,field;
 uniform vec4 info,current;
 uniform vec2 pixel;
 uniform float unit,style,persp;
 // A half-resolution fragment can straddle two nearest depth texels.
 vec2 depthCenter(vec2 p){return (floor(p/pixel)+.5)*pixel;}
 float depth(vec2 p){float d=texture2D(depthBuf,p).x;
   if(persp<.5||d>=1.)return d*380.;
   return .028*210./(210.-d*(210.-.028));}
 `
 const underwater=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:field.type,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const copyScene=new T.Scene()
 const copy=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{...u,uEncoded:env.uEncoded,uChannel:env.uChannel},vertexShader,depthTest:false,depthWrite:false,
    fragmentShader:`${shared}
    uniform sampler2D src;
    uniform float uEncoded,uChannel;
    void main(){
       // The depth test and RGB must refer to the same texel, even at 75%.
       vec2 q=depthCenter(uv0);
       float z=depth(q);
       // Orthographic views focus at 190 (near 5). Store linear depth
       // relative to that plane so half floats still resolve the shallow bed.
       float packedZ=uEncoded>.5?log2(1.+z)/9.:z-(persp<.5?185.:0.);
       vec4 sampleAt=texture2D(src,q);
       if(uChannel>0.){
          // The nearest blue byte carries one coverage bit. Keep the
          // depth precision unchanged on both RGBA8 and half-float GPUs.
          float body=step(250.5,sampleAt.a*255.)-step(254.5,sampleAt.a*255.);
          sampleAt.b=(2.*floor(sampleAt.b*127.+.5)+body)/255.;
       }
       gl_FragColor=vec4(sampleAt.rgb,packedZ);
    }`
 }))
 copy.frustumCulled=false;copyScene.add(copy)
 const halfMaterial=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader,
 fragmentShader:`${shared}
 uniform int uAoTaps;
 ${groveLight}
 float pickDz(float plus,float minus){return abs(plus)<abs(minus)?plus:-minus;}
 float aoAt(vec2 base,float z){
   vec2 ax=vec2(pixel.x,0.),ay=vec2(0.,pixel.y);
   float dx=pickDz(depth(base+ax)-z,depth(base-ax)-z);
   float dy=pickDz(depth(base+ay)-z,depth(base-ay)-z);
   float px=unit*(persp>.5?max(z,.028):1.);
   float reach=persp>.5?clamp(z*.26,.18,3.8):7.8;
   vec3 n=normalize(vec3(dx,dy,px));
   float ao=0.,count=0.;
   float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28;
   vec2 d=vec2(cos(phase),sin(phase));
   for(int i=0;i<uAoTaps;i++){
     float fi=(float(i)+.6)/float(uAoTaps);
     float radius=(1.25+reach*fi*fi/px);
     vec2 a=floor(d*radius+.5);
     float z2=depth(base+pixel*a);
     vec3 r=vec3(a*px,z-z2);
     float dist=length(r);
     float slope=dot(n,r)/max(.0001,dist);
     ao+=max(0.,slope-.074)*exp(-2.1/ reach *dist);
     count+=1.;
     d=mat2(-.73737,.67549,-.67549,-.73737)*d;
   }
   return clamp(exp(-5.38*ao/count),.21,1.);
 }
 void main(){
   vec2 base=depthCenter(uv0);
   float z=depth(base);
   float ao=(uAoTaps>0&&z<379.9)?aoAt(base,z):1.;
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
   gl_FragColor=vec4(throughLeaves(2.*base-1.,z,jitter),ao);
 }`})
 const halfScene=new T.Scene(),planeGeometry=new T.PlaneGeometry(2,2)
 const halfMesh=new T.Mesh(planeGeometry,halfMaterial)
 halfMesh.frustumCulled=false;halfScene.add(halfMesh)
 const sh=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader,
 fragmentShader:`${shared}
 uniform sampler2D src,skytex,horizon,front,halfTex;
 uniform float cloudiness,cloudFront,arcade;
 uniform vec3 scoutAt;
 uniform int uCloudMode;
 uniform float uRush,uFlightTime;
 uniform float meniscus;
 uniform sampler2D belowLens;
 uniform float doorMix;
 uniform sampler2D doorImage;
 uniform bool useHalf,uEdgeResolve,uInbound;
 uniform vec2 halfPixel;
 ${valleyMist}
 ${firmament}
 ${cityLight}
 void tap(vec2 p,float z,float spatial,inout vec4 sum,inout float weights){
   float dz=abs(depth(depthCenter(p))-z)/max(.015,unit*(persp>.5?z:1.)*3.);
   float w=spatial/(1.+dz*dz);
   sum+=w*texture2D(halfTex,p);
   weights+=w;
 }
 vec4 bilateral(float z){
   vec2 center=(floor(uv0/halfPixel)+.5)*halfPixel;
   vec2 dx=vec2(halfPixel.x,0.),dy=vec2(0.,halfPixel.y);
   vec2 offset=(uv0-center)/halfPixel;
   vec4 sum=vec4(0.);
   float weights=0.;
   tap(center,z,1.,sum,weights);
   tap(center+dx,z,.4+.7*offset.x,sum,weights);
   tap(center-dx,z,.4-.7*offset.x,sum,weights);
   tap(center+dy,z,.4+.7*offset.y,sum,weights);
   tap(center-dy,z,.4-.7*offset.y,sum,weights);
   if(weights<.01)return vec4(0.,0.,0.,1.);
   return sum/weights;
 }
 vec3 hazeTone(vec3 c,float diurnal){
    float y=dot(c,vec3(.26,.60,.14));
    vec3 purple=mix(vec3(.15,.153,.332),vec3(.646,.507,.693),smoothstep(.3,.75,y));
    vec3 rose=mix(purple,vec3(1.,.714,.514),smoothstep(.59,.94,y));
    rose=mix(rose,vec3(1.,.901,.679),smoothstep(.887,.999,y));
    return mix(c,rose,diurnal);
 }
 vec3 sky(vec2 uv){
   float a=info.y,b=info.z,aspect=info.x,hour=current.x;
   float lift=smoothstep(.03,.89,sin(b));
   vec2 ndc=uv-.5;
   vec2 tex=ndc*vec2(min(1.04,aspect*.5625),min(1.04,1.77778/aspect));
   tex=tex*(.806+.163*lift)+.5+vec2(.069*sin(a),.045*sin(b+.2));
   // Keep the far cloud wash inside its painted edges even at steep pitch.
   if(uCloudMode==0)tex.x=.5+(tex.x-.5)*(.986-.133*lift);
   vec3 c=texture2D(skytex,tex).rgb;
   vec3 variable=texture2D(field,uv*vec2(.373,.314)+.051*vec2(sin(a),cos(a))).rgb;
   float y=clamp(uv.y-.41*lift+.046*(variable.r-.5),0.,1.);
   vec3 ultramarine=mix(vec3(.024,.426,.671),vec3(.026,.31,.531),smoothstep(.731,1.12,y));
   vec3 dawn=mix(vec3(.73,.922,.977),ultramarine,smoothstep(.17,1.04,y));
   vec3 afternoon=mix(vec3(1.,.829,.657),vec3(.324,.331,.583),smoothstep(.33,1.065,y));
   float horizon=1.-smoothstep(.21,.97,y-.09*abs(uv.x-.5));
   float brightness=smoothstep(.57,.887,c.r);
   vec3 cloud=mix(c,c*vec3(1.02,1.018,1.)+.021,brightness);
   vec3 pale=hazeTone(cloud,hour);
   float ceiling=clamp(.74*horizon+.093+.265*lift,0.,1.);
   ceiling*=.93-.24*smoothstep(.49,.85,y)*(1.-brightness);
   vec3 d=mix(dawn,afternoon,hour);
   c=mix(d,pale,ceiling);
   c=mix(c,mix(vec3(.738,.898,1.),vec3(.941,.623,.617),hour),.081+.092*smoothstep(.32,.7,variable.r));
   c=mix(c,d,.128*(1.-lift));
   float lum=dot(c,vec3(.22,.66,.12));
   c=mix(c,c*vec3(.71,.874,.946),smoothstep(.0,.8,1.-y)*(1.-lift)*.49*(1.-hour));
   // High cirrus wash and a patch of luminous sky to the sunward side.
   vec2 cloudPos=vec2(uv.x*aspect*.169,uv.y*1.35-.14*uv.x)+.12*vec2(sin(a),cos(b));
   float wisp=texture2D(field,cloudPos).r;
   vec3 beam=mix(vec3(.109,.101,.073),vec3(.29,.128,.044),hour);
   float side=sin(current.w-a);
   vec2 delta=(uv-vec2(.5+.495*side,.69-.1*hour))*vec2(max(aspect,.91),1.);
   c+=beam*exp(-3.52*dot(delta,delta))*(1.-.78*lift);
   c+=vec3(.082,.087,.079)*smoothstep(.49,.73,wisp)*smoothstep(.51,.99,y);
   float high=smoothstep(.48,.982,y);
   vec2 highAir=tex*vec2(.83,.55)+vec2(.019+.062*sin(a),.4);
   vec3 plumes=texture2D(skytex,highAir).rgb;
   float haze=smoothstep(.51,.827,plumes.r-.15*(plumes.b-plumes.r));
   c=mix(c,hazeTone(plumes,hour),high*haze*.19);
   c*=mix(vec3(1.),mix(vec3(.753,.918,.969),vec3(.894,.84,.987),hour),high);
   return c;
 }
 vec3 banks(vec2 uv,vec3 base){
   float aspect=info.x;
   float cover=(1.-smoothstep(.1,.51,sin(info.z)))*smoothstep(63.,110.,info.w);
   if(cover<.001||uv.y>.56)return base;
   vec2 q=(uv-.5)*vec2(max(1.,aspect),1.)+.5;
   float x=q.x-.5,side=sign(x);
   float along=abs(x),hour=current.x;

   vec3 noise=texture2D(field,vec2(x,uv.y)*.341+vec2(.09*sin(info.y),.31)).rgb;
   float travel=.066*sin(info.y*2.+side*1.41);
   float height=uv.y+(noise.g-.5)*.033+.042*travel;
   float edge=sin(info.y+.7)*.06;
   float rel=along+.1*(noise.b-.5)-edge*side;
   float hero=current.y;
   float x1=max(.61,aspect*.4)+travel;
   vec2 tex=vec2(.142+(x1-along)*.547,height*.924+.142);
   if(side<.0)tex=vec2(.727+(along-x1)*.453,height*.78+.298);
   vec3 c=texture2D(skytex,tex).rgb;
   float edgeFade=smoothstep(.102,.65,rel)*smoothstep(.74,1.28,aspect);
   float near=(.51+.49*hero)*edgeFade;
   float mask=smoothstep(.336,.62,c.r-.137*(c.b-c.r));

   float veil=1.-smoothstep(.18,.427,height+.065*side-.122*noise.r);
   float shape=mix(.58,1.,step(0.,side));
   mask*=near*shape*(1.-smoothstep(.205,.455,height-.032*side));
   vec3 tinted=hazeTone(c,hour);
   float soft=smoothstep(.003,.31,uv.y+.127*(noise.r-.5));
   vec3 cool=mix(vec3(.456,.683,.874),vec3(.683,.521,.685),hour);
   vec3 cloud=mix(tinted*cool,tinted,.115+.861*soft);
   float vapour=(.14+.27*noise.b)*veil*mix(.38,.71,hero)*edgeFade;
   vec3 first=mix(base,cloud,max(mask,vapour)*cover);
   // Two closer banks cut across the foreground with different angular speeds.
   // Use separate areas of the painted sky for the lit edge and the underside.
   float swing=sin(info.y*2.0+.3+side*.86);
   float travelX=along+.044*swing-.137*max(0.,sin(info.z));
   float pull=travelX/(1.+max(0.,travelX-.61)*.707);
   float axis=smoothstep(.131,.448,pull+.013*(noise.g-.5));
   float pos=height+.006*noise.b+.056*sin(info.y*1.0+side)+.064*(1.-hero);
   vec2 strip=vec2(.526-pull*.562,1.015*pos+.021);
   if(side>.0)strip=vec2(.519+pull*.502,.943*pos+.084);
   strip.x=clamp(strip.x,.007,.991);
   vec3 tuft=texture2D(skytex,strip).rgb;
   float edgeLight=tuft.r+.26*(tuft.r-tuft.b);
   float density=smoothstep(.256,.726,edgeLight+.038*(noise.g-.5));
   density*=axis*cover*(1.-smoothstep(.309,.476,pos));
   density*=smoothstep(.71,1.18,aspect)*mix(.42,.986,hero);
   float sun=sin(current.w-info.y);
   float rim=smoothstep(.448,.872,tuft.r)*(.78+.22*sun*side);
   float altitude=smoothstep(-.033,.414,height+.058*(noise.r-.5));
   vec3 tone=hazeTone(tuft,hour);
   vec3 blue=mix(vec3(.425,.668,.907),vec3(.49,.341,.577),hour);
   vec3 fringe=mix(vec3(1.,.979,.879),vec3(1.,.824,.535),hour);
   vec3 billow=mix(tone*blue,tone,.33+.583*altitude);
   billow+=fringe*rim*.13*sqrt(max(.0,altitude));
   billow=mix(billow,fringe,.097*rim);
   float trail=axis*smoothstep(.01,.403,1.-pos*2.87)*cover*.11*hero;
   return mix(first,billow,min(.986,density+trail));
 }
 // On a single-sample, pixel-aligned view use exact neighbour texels.
 // Avoid a second linear filter on the one-pixel rigging and leaves.
 float edgeValue(vec4 d,vec4 ink){return dot(d,ink);}
 vec4 softenCorner(vec4 p,vec3 skyColor){
    ivec2 extent=textureSize(src,0);
    ivec2 pos=clamp(ivec2(uv0*vec2(extent)),ivec2(0),extent-1);
    ivec2 lo=max(pos-1,ivec2(0)),hi=min(pos+1,extent-1);
    vec4 l=texelFetch(src,ivec2(lo.x,pos.y),0)-p,r=texelFetch(src,ivec2(hi.x,pos.y),0)-p;
    vec4 b=texelFetch(src,ivec2(pos.x,lo.y),0)-p,t=texelFetch(src,ivec2(pos.x,hi.y),0)-p;
    // Exact for flat colour. Even with maximum corner weights the
    // omitted contribution here is below a quarter of one 8-bit step.
    vec4 span=max(max(abs(l),abs(r)),max(abs(t),abs(b)));
    if(max(max(span.x,span.y),max(span.z,span.w))<.0016)return p;
    vec3 weights=vec3(.25,.625,.125);
    vec4 ink=vec4(weights,-dot(weights,skyColor));
    // Each 2x2 corner has a common weight at both ends of a stroke.
    vec4 bend=vec4(edgeValue(texelFetch(src,lo,0)-p-l-b,ink),
                   edgeValue(texelFetch(src,ivec2(hi.x,lo.y),0)-p-r-b,ink),
                   edgeValue(texelFetch(src,ivec2(lo.x,hi.y),0)-p-l-t,ink),
                   edgeValue(texelFetch(src,hi,0)-p-r-t,ink));
    // Fine railings on the distant gates have less contrast as
    // they cross the atmospheric wash. Start resolving their edges
    // earlier without widening the filter on stronger silhouettes.
    vec4 strength=abs(bend);
    // Where two strokes cross within a texel, the difference across
    // the edge reverses on the adjacent row. Spread the isolated end
    // of a thin rail, but keep more of a continuous diagonal intact.
    // Both pixels see the same two corners and the same edge contrast.
    vec4 across=abs(vec4(edgeValue(l,ink),edgeValue(r,ink),edgeValue(b,ink),edgeValue(t,ink)));
    vec4 first=strength.xyxz,last=strength.zwyw;
    vec4 flip=clamp(7.*(max(first,last)-1.48*across)-.13,0.,1.);
    vec4 other=clamp(8.*min(first,last),0.,1.);
    vec4 amount=.102+flip*(.031-.039*other);
    if(uInbound)strength+=clamp(.231-strength,0.,.088);
    // On a staircase the edge can end at just one of the two corners.
    // Use the larger response there instead of halving it. A true
    // diagonal retains both the same footprint and the same weight.
    // Each pair of adjacent pixels transfers the same amount either way.
    vec4 w=max(strength.xyxz,strength.zwyw);
    // Low-contrast leaves and dark hair lose their subpixel corners
    // before bright stonework. Keep the peak and the exact response on
    // straight strokes; resolve the smaller bends with the same samples.
    w=amount*smoothstep(uInbound?.102:.039,uInbound?.308:.173,w);
    return p+l*w.x+r*w.y+b*w.z+t*w.w;
 }
 void main(){
   vec2 r=(uv0-.5)*vec2(1.18,1.);
   vec3 bg=sky(uv0);
   if(uCloudMode!=0&&cloudiness>.0){
      // Masked texels have zero alpha. Renormalise interpolated edges so
      // a skipped cloud pixel cannot cast a black fringe around a leaf.
      vec4 sampleSky=texture2D(horizon,uv0);
      vec3 vapor=sampleSky.rgb/max(.001,sampleSky.a);
      vapor=mix(vapor,hazeTone(vapor,1.),current.x*.89);
      bg=mix(bg,vapor,cloudiness*smoothstep(.0,.1,sampleSky.a));
   }
   if(current.y>.5&&style<.5){
      // Clear cobalt air above the warm clouds. In the first view the
      // city stays cooler than the sunlit stone at the lip of the wall.
      float noon=1.-current.x;
      float alt=smoothstep(.223,.974,uv0.y);
      float openSky=smoothstep(.042,.496,bg.b-bg.r);
      bg*=1.-noon*openSky*alt*vec3(.347,.174,.127);
      bg+=vec3(-.019,.006,.01)*noon*openSky*alt;
      vec3 strat=mix(bg*vec3(.86,.951,.977),bg,smoothstep(.483,.951,bg.r));
      bg=mix(bg,strat,noon*.853);
   }
   if(style>.5)bg=mix(vec3(.954,.939,.881),vec3(.722,.773,.757),dot(r,r)*.87);
   if(uSeason.x+uSeason.y+uBow>.001){
      vec2 cone=persp>.5?groveCone:vec2(info.x*.551,.551);
      vec3 ray=normalize(mat3(groveWorld)*vec3((2.*uv0-1.)*cone,-1.));
      bg=eveningSky(bg,ray,2.*pixel.y*cone.y,-groveWorld[2].xyz);
   }
   vec4 c=texture2D(src,uv0);
   float tag=c.a;
   if(uEdgeResolve&&style<.5&&meniscus==0.)c=softenCorner(c,bg);
   vec4 indirect=useHalf?bilateral(depth(uv0)):vec4(0.,0.,0.,1.);
   vec3 outColor=bg;
   if(c.a>.0){
     float occ=indirect.a;
     vec3 lit=c.rgb/max(.001,c.a);
     // The depth buffer contains the distant wall behind semi-transparent
     // water. Don't project those masonry creases onto the white spray.
     float cool=smoothstep(.487,.712,lit.g)*smoothstep(.71,.823,lit.b);
     float froth=cool*(1.-smoothstep(.062,.207,lit.r-lit.g));
     occ=mix(occ,1.,froth*.984);
     lit=mix(lit*vec3(.40,.48,.567),lit,clamp(occ*1.18-.175,0.,1.));
     if(current.y>.5&&style<.5){
       float fade=(1.-current.x)*smoothstep(52.,102.,info.w);
       float shadow=1.-smoothstep(.096,.631,.41*lit.r+.41*lit.g+.18*lit.b);
       vec3 cold=lit*vec3(.612,.842,.977)+vec3(.003,.024,.036);
       lit=mix(lit,cold,shadow*fade*.721);
       float rim=smoothstep(.311,.746,lit.r-.084*lit.b)*smoothstep(.473,.853,uv0.y);
       lit+=vec3(.1,.077,.032)*rim*fade;
     }
     if(uSeason.x+uSeason.y>.001){
        float z=depth(uv0);
        // Amber fur has its own moonlight. A depth check prevents
        // partially covered leaves or spray from sharing the same tag.
        bool coat=uSeason.x>.001&&abs(255.*tag-${furAlpha}.)<.48&&z<3.62&&scoutAt.y>0.;
        float skyShare=1.;
        if(coat||(arcade>.5&&persp>.5)){
           vec3 point=groveEye+z*(mat3(groveWorld)*vec3((2.*uv0-1.)*groveCone,-1.));
           if(coat&&distance(point,scoutAt)<.115){c.a=1.;skyShare=0.;}
           else if(arcade>.5)skyShare=gallerySky(point);
        }
        if(skyShare>.001)lit=airLight(lit,z,skyShare);
     }
     outColor=mix(bg,lit,c.a);
   }
   if(mistGain>0.)outColor=driftAtBridge(outColor);
   if(style<.5)outColor=mix(outColor,banks(uv0,outColor),1.-.982*uSeason.x-.36*uSeason.y);
   if(cloudFront>.001){
      vec4 mist=texture2D(front,uv0)*cloudFront;
      if(uSeason.x+uSeason.y>.001)mist.rgb=airLight(mist.rgb/max(mist.a,.001),80.,1.)*mist.a;
      outColor=outColor*(1.-mist.a)+mist.rgb;
   }
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
   // Apply scattering to the resolved colour, including sky in canopy gaps.
   float strength=indirect.r,mist=indirect.g,facing=indirect.b;
   if(strength>0.||mist>0.){
      vec3 bounce=mix(vec3(.304,.65,.758),vec3(.658,.794,.689),facing);
      outColor=mix(outColor,bounce,mist);
      vec3 gold=mix(vec3(1.127,1.035,.761),vec3(1.143,.717,.359),current.x);
      outColor+=(gold-outColor*.79)*min(.313,strength)*(1.-smoothstep(.63,.973,outColor.g)*.814);
   }
   outColor=outColor*(1.0-.074*dot(r,r))+.014*grain;
   if(uRush>.01&&dot(uv0-.5,uv0-.5)>.1936){
      vec2 pos=uv0-.5;
      float radius=length(pos);
      float angle=atan(pos.y,pos.x)*22.9183;
      float seed=fract(sin(floor(angle)*17.77)*1271.43);
      float strand=abs(fract(angle)-.5);
      float travel=fract(radius*3.4-uFlightTime*(1.1+seed)+seed*13.);
      float silk=(1.-smoothstep(.0,.055,strand))*smoothstep(.44,.58,radius);
      silk*=smoothstep(.18,.47,travel)*(1.-smoothstep(.47,.81,travel));
      outColor+=vec3(.099,.122,.128)*uRush*silk*(.4+.6*seed);
   }
   if(meniscus>0.){
      vec2 q=uv0;
      float band=.024*sin(q.x*19.2+uFlightTime*3.26)+.011*sin(q.x*49.7-uFlightTime*1.3);
      float at=meniscus*1.62-.31-q.y-band;
      float film=1.-smoothstep(.0,.079,abs(at));
      vec3 wet=texture2D(belowLens,q+vec2(.11*band,.005)*film).rgb;
      outColor=mix(outColor,wet,smoothstep(-.19,.19,at));
      outColor+=vec3(.068,.153,.138)*film*film;
   }
   if(doorMix>0.)outColor=mix(outColor,texture2D(doorImage,uv0).rgb,doorMix);
   gl_FragColor=vec4(outColor,1.);
 }`})
 const mesh=new T.Mesh(planeGeometry,sh)
 mesh.frustumCulled=false;quad.add(mesh)
 // These effects only need the shared uniforms and the water field.
 // Link their real materials while the city workers are still busy.
 // Keep them out of the city mesh, walk survey and culling index.
 const effects=new T.Group()
 const weather=showers(effects,env),foxDen=new T.Group(),fox=towerGuest(foxDen)
 effects.add(foxDen)
 const depthHaze=twilight(effects,env,TEX.field)
 u.arcade=env.uArcade
 const creatures=visitors(effects,env),littleOnes=shoreLife(effects,env,field)
 const motes=seeds(effects,env),streams=streamPaint(effects,TEX,env)
 const leafInk=leafPaint(env)
 const book=journal(),lights=crystalLight(effects,book,env.uPendant),echo=responses(effects)
 const splash=waterSplash(effects,env,field)
 const openings=basins.map(b=>new T.Box3(v(b.x0,poolLevel-.004,b.z0),v(b.x1,poolLevel+.004,b.z1)))
 const street=chamber(gl,TEX,env,empty,resizeTarget,openings,water)
 if(warm){
    const previous=gl.getRenderTarget()
    try{
       gl.setRenderTarget(target)
       gl.compile(effects,lens,stage.scene)
       // A dismount can light the stone and its ground reflection on
       // consecutive frames. Link those hidden materials with the cast.
       gl.compile(stage.cast,lens,stage.scene)
       gl.compile(new T.Mesh(planeGeometry,[...streams.materials,leafInk]),lens,stage.scene)
       // Side channels first come into view at full speed over the
       // causeway. Warm them with the submerged street, in both the
       // offscreen water pass and the full-size diving view.
       street.compile()
       field.compile()
       updraft?.compile()
       skyVolume?.compile()
       gl.compile(copyScene,lens)
       gl.compile(halfScene,lens)
       gl.setRenderTarget(null)
       street.compile()
       gl.compile(quad,lens)
    }finally{gl.setRenderTarget(previous)}
 }
 return {empty,field,target,quad,lens,skyVolume,updraft,u,halfTarget,underwater,copyScene,halfScene,
    effects,depthHaze,creatures,littleOnes,motes,streams,book,lights,echo,splash,openings,street,leafInk,weather,fox,foxDen}
}
export function studio(c,object,hi,TEX,gl=renderer(c,hi),stage=lighting(gl,TEX,hi),capture=hi){
 let quality
 const {scene,env,key,rim,wardrobe,wake}=stage
 const reflected=new T.WebGLRenderTarget(8,8,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 const {empty,field,target,quad,lens,skyVolume,updraft,u,halfTarget,underwater,copyScene,halfScene,
    effects,depthHaze,creatures,littleOnes,motes,streams,book,lights,echo,splash,openings,street,leafInk,weather,fox,foxDen}=stage.screens??screens(gl,TEX,stage,hi)
 const gust=turnWindGauge(object),dial=clockwork(object),hands=winding(object)
 const nod=keeper(object)
 const lift=hoistRig(object)
 const mill=object.children.filter(o=>o.userData.source==='millWheel')
 const axle=polar(1,9.858*D+Math.PI/2,0)
 const hub=polar(43.387,9.858*D,13.524).addScaledVector(axle,-.484)
 const turnMill=(t)=>{
    // Rotate in world coordinates so the baked geometry can stay at t=0.
    for(const o of mill){
       o.quaternion.setFromAxisAngle(axle,-.731*t)
       o.position.copy(hub).applyQuaternion(o.quaternion).negate().add(hub)
    }
 }
 const omit=object.children.filter(o=>o.userData.surface==='corolla')
 // Draw suspended water on top of the pool, never in the refraction
 // buffer with the paving. A view can include just a jet or an airborne
 // cascade: the translucent layer then joins the ordinary colour pass.
 const sprayLayer=2
 for(const o of object.children){
    const {source,surface}=o.userData
    if(surface==='pool'||surface==='canal'||surface==='tarn')o.layers.set(1)
    if(surface==='springVein'||surface==='spume'||source==='rivers')o.layers.set(sprayLayer)
 }
 // Keep the same shader for the reflection and the main pass. A plane
 // below the city never clips an exterior surface.
 const plane=new T.Plane(v(0,1,0),512)
 gl.clippingPlanes=[plane]
 const bounds=new T.Frustum(),eye=new T.Vector3(),up=new T.Vector3(),look=new T.Vector3()
 const pools=[new T.Sphere(v(17.3,32.075,19.65),4.58),new T.Sphere(v(24.35,32.075,-5.24),4.15),new T.Sphere(v(20.2,32.08,-14),3.58)]
 const surfaceBoxes=pools.map(({center,radius:r})=>new T.Box3(v(center.x-r,32.071,center.z-r),v(center.x+r,32.088,center.z+r)))
 const roundCount=pools.length
 for(const b of basins)pools.push(new T.Sphere(v(b.x,poolLevel,b.z),b.r))
 surfaceBoxes.push(...openings)
 const walk=new T.PerspectiveCamera(65,1,.028,210)
 const ortho=new T.OrthographicCamera(-60,60,60,-60,5,385)
 painter(object,TEX,env)
 const windowsAtDusk=windows(object,quad,u,env)
 const orthoRef=ortho.clone(),walkRef=walk.clone(),vp=new T.Matrix4()
 // Throttle only animation in a stationary view. The image and its projection
 // must always describe the same camera, light and visible layers.
 const mirrorWorld=new T.Matrix4(),mirrorProjection=new T.Matrix4()
 let mirrorTime=-Infinity,mirrorLive=false,mirrorW,mirrorH,mirrorFlags,mirrorSun,mirrorMask
 // Render only the portion that refracted pool samples can reach. Keep
 // the full texture, its pixel grid and the original UV transform. An
 // off-axis projection draws the same rays into a smaller viewport.
 const crop=new T.Matrix4(),extent=new T.Box3()
 function mirrorWindow(cam,mask,live){
    const W=reflected.width,H=reflected.height
    const full=env.uMirrorView.value
    full.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    reflected.scissorTest=false
    reflected.viewport.set(0,0,W,H)
    if(!live||cam!==walkRef)return
    let x=1,y=1,X=-1,Y=-1
    const m=full.elements
    for(let i=0;i<surfaceBoxes.length;i++){
       if(!(mask&(1<<i)))continue
       const b=surfaceBoxes[i],l=b.min,h=b.max
       // If a pond crosses the eye plane its finite screen bounds are
       // no longer given by just its corners. Fall back to the full pass.
       const near=Math.min(m[3]*l.x,m[3]*h.x)+Math.min(m[7]*l.y,m[7]*h.y)+
          Math.min(m[11]*l.z,m[11]*h.z)+m[15]
       if(near<=cam.near)return
       extent.copy(b).applyMatrix4(full)
       x=Math.min(x,extent.min.x);y=Math.min(y,extent.min.y)
       X=Math.max(X,extent.max.x);Y=Math.max(Y,extent.max.y)
    }
    // Largest possible displacement is (.111 + .23 + .026) * .175.
    // Include two texels for filtering, subpixel rounding and refraction.
    const margin=.067
    const a=Math.max(0,Math.floor((.5*x+.5-margin)*W)-2)
    const b=Math.max(0,Math.floor((.5*y+.5-margin)*H)-2)
    const w=Math.min(W,Math.ceil((.5*X+.5+margin)*W)+2)-a
    const h=Math.min(H,Math.ceil((.5*Y+.5+margin)*H)+2)-b
    if(w<4||h<4||w*h>.87*W*H)return
    reflected.viewport.set(a,b,w,h)
    reflected.scissor.copy(reflected.viewport)
    reflected.scissorTest=true
    crop.set(W/w,0,0,(W-2*a-w)/w, 0,H/h,0,(H-2*b-h)/h,
             0,0,1,0, 0,0,0,1)
    cam.projectionMatrix.premultiply(crop)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 }
 function poolMirror(cam,state,w,h,quick){
    env.uReflect.value=0
    env.uMirror.value=empty
    if(!quality.mirrorScale||!quality.mirrorHz||quick||state.span>79||cam.position.y<=32.078||state.clay)return
    cam.updateMatrixWorld()
    bounds.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    // A distant pool seen edge-on may project to less than one pixel,
    // even though its bounding sphere overlaps the camera. Fade its
    // reflection at that limit. Close-up and still renders stay complete.
    let visibility=0,mask=0
    for(let i=0;i<pools.length;i++){
       const pool=pools[i]
       if(!bounds.intersectsSphere(pool)||!bounds.intersectsBox(surfaceBoxes[i]))continue
       mask|=1<<i
       if(!state.live||cam.isOrthographicCamera){visibility=1;break}
       const d2=cam.position.distanceToSquared(pool.center)
       const elevation=Math.abs(cam.position.y-pool.center.y)
       const radius=i<roundCount?pool.radius:mirrorRadius(basins[i-roundCount],cam.position)
       const pixels=h*cam.projectionMatrix.elements[5]*radius*elevation/Math.max(1,d2-pool.radius*pool.radius)
       visibility=Math.max(visibility,T.MathUtils.smoothstep(pixels,4.5,15.3))
    }
    if(!visibility)return
    const ref=cam.isPerspectiveCamera?walkRef:orthoRef
    const seconds=state.time||0
    const flags=(state.hideCrown<<0)|(state.hideWall<<1)|(state.dusk<<2)|(state.plain<<3)|(state.isolate<<4)
    if(state.live&&mirrorLive&&seconds>=mirrorTime&&seconds-mirrorTime<1/quality.mirrorHz&&
       w===mirrorW&&h===mirrorH&&flags===mirrorFlags&&state.sun===mirrorSun&&
       mask===mirrorMask&&mirrorProjection.equals(cam.projectionMatrix)&&steadyMirror(cam,mirrorWorld,reflected.height)){
       env.uMirror.value=reflected.texture;env.uReflect.value=visibility
       return
    }
    mirrorLive=false
    ref.layers.enable(sprayLayer)
    ref.projectionMatrix.copy(cam.projectionMatrix)
    ref.projectionMatrixInverse.copy(cam.projectionMatrixInverse)
    eye.copy(cam.position)
    up.set(0,1,0).applyQuaternion(cam.quaternion)
    look.set(0,0,-1).applyQuaternion(cam.quaternion)
    eye.y=64.15-eye.y;look.y*=-1;up.y*=-1
    ref.position.copy(eye)
    ref.up.copy(up);ref.lookAt(look.add(eye))
    ref.updateMatrixWorld()
    const ratio=quality.mirrorScale
    resizeTarget(reflected,Math.max(4,Math.round(w*ratio)),Math.max(4,Math.round(h*ratio)))
    mirrorWindow(ref,mask,state.live)
    for(let i=0;i<omit.length;i++){
       visibilityBefore[i]=omit[i].visible
       omit[i].visible=false
    }
    try{
       gl.setRenderTarget(reflected)
       plane.constant=-32.0755
       pick(ref===walkRef?ref:null,state.live,false,ratio)
       gl.render(scene,ref)
    }finally{
       plane.constant=512
       for(let i=0;i<omit.length;i++)omit[i].visible=visibilityBefore[i]
    }
    mirrorW=w;mirrorH=h;mirrorFlags=flags;mirrorSun=state.sun;mirrorMask=mask
    mirrorWorld.copy(cam.matrixWorld);mirrorProjection.copy(cam.projectionMatrix)
    mirrorTime=seconds;mirrorLive=!!state.live
    env.uMirror.value=reflected.texture
    env.uReflect.value=visibility
 }
 scene.add(object,...effects.children)
 // Kerb and soil lookup tables store offsets into the triangle index.
 // Finish its in-place sorting before creating either lookup.
 const pick=partitions(gl,object,walk,walkRef)
 const blades=sward(scene,object,TEX,env)
 const canopyDetail=nearLeaves(scene,object,leafInk,typeof PAGES!=='undefined'&&!!PAGES)
 const moveFish=shoal(object)
 streams.apply(object)
 const {mist}=streams
 mist.layers.set(sprayLayer)
 omit.push(blades.group,motes,mist,creatures.group,splash.points,lights.mesh,echo.bell,echo.flower,weather.shower,foxDen)
 const visibilityBefore=new Array(omit.length)
 gl.shadowMap.enabled=true
 gl.shadowMap.type=T.PCFSoftShadowMap
 gl.shadowMap.autoUpdate=false
 gl.setClearColor(0,0)
 key.target.position.set(0,12,0)
 Object.assign(key.shadow.camera,{left:-64,right:64,top:64,bottom:-64,near:45,far:328})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=.031
 key.shadow.bias=-.000083
 // The city's single texel covers a whole paving slab at ground level.
 // A second camera follows close views. Quantised centres keep the local
 // shadow stable through a slow drag, and the large map stays cached.
 pick.shadow(rim.shadow.camera,key.shadow.camera)
 const berth=berthShadow(object,key.shadow)
 for(const light of [key,rim])light.shadow.autoUpdate=false
 const detailTarget=v()
 let detailSide=-1
 let vehicle=null,travellers=null,hangar
 function outfit(){
    return hangar??=Promise.all([wardrobe.load(true),wardrobe.load(false)]).then(([pilot,guest])=>{
       vehicle=assembleVehicle(object,TEX,env)
       scene.add(vehicle.root)
       travellers=[pilot,guest]
       return travellers
    })
 }
 function showPlane(state,cam,craft){
    if(!vehicle)return false
    const flying=!!craft
    // The indoor pass draws only the city-scale cast over the metre
    // model. Outside, restore the same airframe to the normal city pass.
    const layer=env.uRoom.value?stage.cast:scene
    if(vehicle.root.parent!==layer)layer.add(vehicle.root)
    vehicle.root.visible=flying
    if(flying)vehicle.pose(craft,cam.position.distanceTo(craft.at))
    // A walker and a passenger share the same two rigs. Returning skids
    // and a parked aircraft are always empty while the party is on foot.
    if(!state.traveller&&craft&&cam.isPerspectiveCamera){
       const dist=cam.position.distanceTo(craft.at)
       if(dist<16&&dist>.216){
          wardrobe.accompany(null)
          for(const p of travellers)seat(p,craft,state.time||0,null,state.dt)
          wardrobe.aboard(travellers,craft)
          return true
       }
    }
    wardrobe.aboard(null)
    return false
 }
 function highShadow(state,cam,changed,nave){
    const size=state.span,range=state.distance?Math.max(size*.66,state.distance*.354):size*.618
    const side=!quality.rimShadow?0:range<1.26?1.39:range<2.827?3.421:range<6.91?6.988:range<16?15.714:0
    if(side){
       cam.getWorldDirection(detailTarget)
       detailTarget.multiplyScalar(state.distance||190).add(cam.position)
       // The hall has its own baked lighting. Keep the local sun for
       // the actors, with enough margin for both walkers before moving
       // the stamp. Re-aim immediately at an open door or a sun change.
       if(nave&&!changed&&side===detailSide&&
          detailTarget.distanceToSquared(rim.target.position)<.39*side*side)return
       const step=side*.239
       detailTarget.multiplyScalar(1/step).round().multiplyScalar(step)
    }else detailTarget.set(178,151,0)
    if(changed||side!==detailSide||!detailTarget.equals(rim.target.position)){
       detailSide=side
       const r=side||1.5
       rim.target.position.copy(detailTarget)
       rim.position.copy(detailTarget).addScaledVector(env.uSun.value,141.37)
       const camera=rim.shadow.camera
       camera.left=camera.bottom=-r;camera.right=camera.top=r
       camera.near=51;camera.far=217
       rim.shadow.camera.updateProjectionMatrix()
       rim.shadow.normalBias=.00112*r
       rim.shadow.bias=-.0000057*r
       rim.shadow.needsUpdate=true
       gl.shadowMap.needsUpdate=true
    }
 }
 function surfacePass(cam,w,h,clay,hero){
    env.uScreenPixel.value.set(1/w,1/h)
    // An opaque deep pool replaces its colour with the submerged street.
    // Even low quality needs a small silhouette pass while a traveller is
    // swimming. Leave it off for the other water types and on the bank.
    const low=quality.preset==='low'
    const swimming=hero&&env.uChannel.value>0&&
       (hero.actor.uniforms.wetness.value.z>0||travel.friend?.actor.uniforms.wetness.value.z>0)
    if(!clay&&(!low||swimming)){
       const scale=low?.4375:quality.preset==='medium'?.75:1
       resizeTarget(underwater,Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)))
       gl.setRenderTarget(underwater);gl.render(copyScene,lens)
       env.uUnderwaterOn.value=1
       env.uUnderwaterTex.value=underwater.texture
    }
    gl.setRenderTarget(target)
    waterOverlay(gl,scene,cam,sprayLayer)
 }
 const center=v(0,17,0)
 const playable=typeof PAGES!=='undefined'&&!!PAGES
 let anchorStudy,skyway,passengers
 function mooredShip(create=true){
    if(!anchorStudy&&create){
       anchorStudy=object.harbour||comparison(playable)
       delete object.harbour
       passengers=anchorStudy.children.find(m=>m.userData.source==='figures')
       env.uStudyFeet.value=anchorStudy.footholds
       painter(anchorStudy,TEX,env)
       anchorStudy.visible=false
       scene.add(anchorStudy)
    }
    return anchorStudy
 }
 const service=playable?arrival(mooredShip(),matchMedia('(prefers-reduced-motion: reduce)').matches):null
 const board=service&&!capture?boardPassengers(gl,passengers.geometry):null
 function air(){
    if(!skyway){
       skyway=airspace(object,pick.parcels)
       skyway.lens=street.lens
       if(service)skyway.layers(anchorStudy)
    }
    return skyway
 }
 const travel=routesIn(object,wardrobe,mooredShip)
 const roomPass=interiorLight(gl,stage,travel,target,lens,TEX,u,pick,street,object,()=>anchorStudy,showPlane,()=>quality)
 let currentCamera=ortho
 let oldX=-1,oldY=-1,lastFlags=-1,lastSun,lastShip
 const crown=new Set(['crown','boughs','canopy']),wall=new Set(['outerEast','outerWest','middle','ties','terraces','waylights'])
 let composed=false
 function replay(){
   if(!composed||gl.getRenderTarget()||gl.shadowMap.needsUpdate)return false
   gl.render(quad,lens)
   return true
 }
 function draw(state,w,h,quick=false){
   composed=false
   if(!state.optics)state=reframe(state,w,h)
   const shipPose=service?.present(state.berthTime)
   if(board&&shipPose===service&&!state.rehearsal)board(service)
   u.uInbound.value=!!shipPose?.watching
   const {az,el,span,focus,moveX,moveY,hideCrown,hideWall}=state
   if(oldX!==w||oldY!==h){
      oldX=w;oldY=h
      if(state.rehearsal||c.width===w&&c.height===h)gl.setViewport(0,0,w,h)
      else gl.setSize(w,h,false)
      resizeTarget(target,w,h);u.pixel.value.set(1/w,1/h)
   }
   const extent=state.optics?span:span*framing(state,w,h)
   const width=extent*Math.max(1,w/h),height=extent*Math.max(1,h/w)
   const cam=currentCamera=state.distance?walk:ortho
   u.persp.value=state.distance?1:0
   if(state.distance){
      walk.fov=2*Math.atan(height/(2*state.distance))/D
      walk.aspect=w/h
      if(state.optics){
         // Already framed on the sender's camera. A second application of
         // the portrait chase bias would move both people in the print.
         const [x,y]=state.optics
         walk.filmOffset=0
         if(x||y)walk.setViewOffset(w/h,1,x*w/(2*h),-y/2,w/h,1)
         else if(walk.view)walk.view.enabled=false
      }else partyLens(walk,state,width,travel.friend)
   }
   cam.left=-width*.5+moveX;cam.right=width*.5+moveX;cam.top=height*.5+moveY;cam.bottom=-height*.5+moveY
   u.unit.value=width/w/(state.distance||1);u.style.value=state.isolate?2:+state.plain
   center.fromArray(focus)
   const distance=state.distance||190,radial=distance*Math.cos(el*D)
   cam.position.set(radial*Math.sin(az*D),distance*Math.sin(el*D),radial*Math.cos(az*D)).add(center)
   if(Math.abs(el)>=89.999)cam.up.set(-Math.sign(el)*Math.sin(az*D),0,-Math.sign(el)*Math.cos(az*D))
   else cam.up.set(0,1,0)
   cam.lookAt(center)
   if(state.distance){cam.translateX(moveX);cam.translateY(moveY)}
   cam.updateProjectionMatrix()
   const sky=state.climate
   const hour=sky?.hour??(state.dusk?1:0),sun=state.sun??48
   env.uSeason.value.set(sky?.night??0,sky?.cloud??0,sky?.rain??0,sky?.wet??0)
   env.uSkyTime.value=state.reduceMotion?0:(state.skyTime??state.time??0)
   env.uStill.value=+!!state.reduceMotion
   u.uBow.value=sky?.arc??0
   const wader=state.traveller
   env.uExposure.value=sky?.wet||sky?.rain?+openAir(wader?.at||cam.position,wader?.nav):1
   // The water can be the first frame of an export, and the visitor can
   // change the hour below the surface. Aim its light before the dry
   // pass is skipped. lastSun still refers to the baked shadow map.
   // Atmospheric colour is continuous. Swap the long-shadow atlas only
   // at dusk, never once per frame while the sky is turning.
   const lowSun=hour>.67
   const lightChanged=lowSun!==(env.uHour.value>.67)||sun*D!==u.current.value.w
   if(lightChanged||lastSun===undefined){
      const radius=lowSun?182:124
      key.position.set(radius*Math.sin(sun*D),lowSun?62:146,radius*Math.cos(sun*D)).add(key.target.position)
      env.uSun.value.copy(key.position).sub(key.target.position).normalize()
   }
   u.info.value.set(w/h,az*D,el*D,span)
   u.current.value.set(hour,state.hero?1:0,moveY,sun*D)
   env.uHour.value=hour
   env.uTime.value=state.time??0
   env.uPx.value=h
   wardrobe.lens(cam,h)
   env.uShelter.value=0
   if(travel.rooms.ready('grove')){
      const duty=travel.rooms.get('grove').guide.duty
      duty.night=sky?.night||0
      duty.showers=sky?.rain||0
   }
   if(wader){
      for(const person of [wader,travel.friend]){
         if(!person)continue
         person.squirrel=null
         person.patter=null
         person.rain=sky?.rain&&(person===wader?env.uExposure.value:openAir(person.at,person.nav))?sky.rain:0
         person.stars=person.nav.room?0:sky?.night||0
      }
   }
   if(roomPass(state,cam,quality))return
   const realY=cam.position.y
   const immersion=state.diving&&cam===walk?T.MathUtils.smoothstep(poolLevel-realY,-.101,.106):0
   u.meniscus.value=immersion
   u.belowLens.value=empty
   street.watch(state.traveller)
   if(immersion===1){
      cam.updateMatrixWorld()
      street.under(cam,h)
      return
   }
   // Both near planes must remain on their own side of the water.
   // Otherwise an oblique lens cuts through the pool to the collision bed.
   if(immersion>0)cam.position.y=Math.max(realY,poolLevel+.071)
   const hero=state.traveller
   if(state.reduceMotion)u.uRush.value=0
   else if(hero?.leap?.sailing){
      const aim=hero.hurry?hero.leap.glide:0
      u.uRush.value+=(aim-u.uRush.value)*(1-Math.exp(-7*(state.dt||0)))
   }else u.uRush.value=state.rush||0
   turnMill(env.uTime.value);gust(env.uTime.value);dial(env.uTime.value);hands(env.uTime.value)
   lift(state.traveller)
   const palm=nod(state)
   env.uBell.value=state.traveller?.bellTime??-100
   lights.update(state,quality.particleScale)
   echo.update(state.traveller,palm)
   splash.update(hero,env.uTime.value,quality.particleScale,hero&&travel.friend)
   moveFish(env.uTime.value,env.uSkim.value,hero?.at,hero?.companion)
   creatures(env.uTime.value,cam,state)
   littleOnes(env.uTime.value,cam,state)
   mist.visible=!state.clay
   depthHaze.visible=!state.clay&&!state.isolate&&!hideWall
   env.uTree.value=hideCrown?0:1
   env.uMist.value=state.plain?.25:1
   env.uNoPaint.value=state.clay?1:0
   env.uFine.value=quick?0:1
   // Background cruise must never remove the solid craft from the pad
   // under a walker's feet. Swap it for the loaded rig only during flight.
   const craft=state.plane
   object.padFlight=craft
   const piloting=state.airborne&&!state.freeFlight&&!hero
   const parked=!vehicle||!craft||craft.parked||(!piloting&&!craft.homebound)
   padShadow(env.uSkids.value,parked,craft)
   const flying=parked&&craft&&(craft.parked||atPad(craft.at,.58))?null:craft
   const keel=env.uKeel.value
   if(flying&&(piloting||craft.homebound)){
      const {x,y,z,w}=craft.rotation
      keel.set(craft.at.x,craft.at.y,craft.at.z,Math.atan2(2*(x*z+w*y),1-2*(x*x+y*y)))
   }else keel.w=9
   const live=!!state.live||quick
   const close=cam===walk
   const away=close?0:height
   const underside=live&&!close&&state.span>45&&state.el<-18
   for(const o of object.children){
      const {source,surface}=o.userData
      let distance=away
      if(source==='flapter'&&parked){
         distance=live?(away||o.geometry.boundingBox.distanceToPoint(cam.position)):0
         aircraftRange(o,distance)
      }
      o.visible=!(source==='flapter'&&!parked)&&!(hideCrown&&crown.has(source))&&!(hideWall&&wall.has(source))
      if(!live||!o.visible)continue
      if(underside&&(source==='garden'||source==='arboretum'||source==='gardenWork')){
         o.visible=false
         continue
      }
      // Only a handful of surfaces have a distance limit. The rest of
      // the city does not need a point-to-box lookup on every step.
      const limit=detailRange(source,surface,quick)
      if(limit!==Infinity&&(distance||(o.geometry.boundingBox?.distanceToPoint(cam.position)??0))>limit)o.visible=false
   }
   const withScale=!!service||!!state.scaleStudy
   if(withScale)mooredShip()
   env.uStudyOn.value=withScale&&(service||!state.shipY)?1:0
   if(anchorStudy){
     anchorStudy.visible=withScale
     if(!service){
        const dy=state.shipY||0
        for(const m of anchorStudy.children){
           const ship=m.userData.source==='ship'
           m.visible=ship||Math.abs(dy)<.0001
           m.position.y=ship?dy:0
        }
     }
   }
   skyway?.layers(withScale?anchorStudy:null,withScale?(state.shipY||0):0,!!hideCrown)
   // A 24-million triangle sunlight pass cannot be redrawn on each inch
   // of ascent. Track motion in the local map and rebake once on docking.
   const ferry=state.traveller?.ferry,ship=service?(shipPose.dz===0?0:-1):state.shipY||0
   const flags=live|(quick<<1)|(hideCrown<<2)|(hideWall<<3)|(lowSun<<4)|(withScale<<5)|(ferry?.ride?64:ferry?.height>10?128:0)|(parked?256:0)
   const stableSun=!lightChanged&&sun===lastSun&&ship===lastShip
   const changed=flags!==lastFlags||!stableSun
   const onlyPad=live&&stableSun&&(flags^lastFlags)===256&&!key.shadow.needsUpdate
   if(changed){
      lastFlags=flags;lastSun=sun;lastShip=ship
      key.shadow.needsUpdate=true;gl.shadowMap.needsUpdate=true
   }
   cam.updateMatrixWorld()
   bounds.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   weather.draw(cam,state,quality)
   const visitor=fox.draw(cam,state,hero,hero&&travel.friend,travel.ground)
   if(visitor)u.scoutAt.value.copy(visitor)
   else u.scoutAt.value.y=-1
   if(hero){
      hero.squirrel=visitor
      if(travel.friend)travel.friend.squirrel=visitor
   }
   const nave=(hero||state.pilot||state.observer)?.nav?.room==='heart'&&sheltered(cam.position,bounds,env.uArcade.value>0)
   if(quality.rimShadow||detailSide!==0||lightChanged)highShadow(state,cam,changed||!!ferry?.ride,nave)
   if(!showPlane(state,cam,flying)&&!u.doorMix.value){
      wardrobe.display(state.traveller,state.dt)
      wardrobe.accompany(state.traveller&&travel.friend)
   }
   // On the quay side the facade shares its floor with the palace,
   // even when the interior pass hasn't drawn the cast this frame.
   if(env.uArcade.value&&!u.doorMix.value){
      const floor=travel.rooms.get('heart').kit.stone.uniforms
      setSoles(floor.soles,hero?env:null,!!travel.friend)
   }
   u.cloudiness.value=quality.cloudMode&&skyVolume&&!state.plain&&!state.isolate?(state.weather??.941):0
   u.cloudFront.value=quality.cloudMode?(updraft?.draw(cam,state,w,h,quick)??0):0
   wake.update(piloting||craft?.homebound?flying:null,env.uTime.value,state.reduceMotion||state.clay)
   blades(cam,state,quick)
   if(capture&&state.albumStill)blades.finishStill()
   const bosque=cam===walk&&!state.clay&&!hideCrown&&cam.position.y>29.5&&cam.position.y<50&&Math.hypot(cam.position.x,cam.position.z)<37
   motes.visible=bosque&&!state.plain&&!state.isolate
   env.uUnderwaterOn.value=0;env.uUnderwaterTex.value=null
   if(env.uStudyOn.value){
      // The whole port is hidden below the gardens. The distant ship
      // remains in view from underneath, independently of its crew.
      const box=passengers.geometry.boundingBox
      passengers.visible=!service||!shipPose.watching&&bounds.intersectsBox(box)&&
         (close?cam.position.y<13&&box.distanceToPoint(cam.position)<49&&
            !service.conceals(cam.position,box,shipPose.dy):height<65)
      if(passengers.visible){
         anchorStudy.tide(env.uTime.value,state.traveller?.at,cam.position,bounds,shipPose?.traffic,state.traveller?.companion)
         passengers.visible=passengers.geometry.drawRange.count>0
      }
      if(!passengers.visible)env.uStudyOn.value=0
   }
   canopyDetail(cam,quality.particleScale,hideCrown||state.clay||state.isolate,bounds)
   const visibleWater=field.update(cam,state,bounds,wake)
   street.through(cam,bounds,w,h,quality,state)
   if(onlyPad)berth.begin()
   try{
      poolMirror(cam,state,w,h,quick)
      env.uShelter.value=state.shelter||0
      pick(cam===walk?cam:null,live,live&&depthHaze.visible,1,nave,state.rehearsal)
      gl.setRenderTarget(target)
      if(!visibleWater)cam.layers.enable(sprayLayer)
      gl.render(scene,cam)
      if(visibleWater)surfacePass(cam,w,h,state.clay,hero)
   }finally{
      if(onlyPad)berth.end()
      cam.layers.disable(sprayLayer)
      pick(null)
      // The covered views bind the sun map but don't fill every texel.
      // Force the next full bake even if its camera and sun coincide or
      // a rehearsal was interrupted. Never reuse its pool reflection.
      if(state.rehearsal){
         lastFlags=-1;mirrorLive=false
         key.shadow.needsUpdate=gl.shadowMap.needsUpdate=true
      }
   }
   // Resolve the multisample colour before testing coverage. The wing film,
   // thin vegetation and every partially covered edge still need the sky.
   if(u.cloudiness.value>0)skyVolume.render(cam,state,w,h,quick,target.texture)
   u.groveDepth.value=key.shadow.map?.texture??empty
   const clear=1.-Math.max(env.uSeason.value.x,env.uSeason.value.y)
   u.groveGain.value=bosque?(state.shafts??1)*clear:0
   u.mistGain.value=quality.cloudMode?vapourGain(cam,bounds,state)*(1.-.93*env.uSeason.value.x):0
   if(bosque||u.mistGain.value>0||sky){
      u.groveEye.value.copy(cam.position);u.groveWorld.value.copy(cam.matrixWorld)
      u.groveCone.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
   }
   u.uAoTaps.value=quick?0:quality.ssaoTaps
   u.uGroveSteps.value=u.groveGain.value>0&&!state.plain&&!state.isolate?quality.groveSteps:0
   u.useHalf.value=!!(u.uAoTaps.value||u.uGroveSteps.value)
   if(u.useHalf.value){
      const hw=Math.ceil(w/2),hh=Math.ceil(h/2)
      resizeTarget(halfTarget,hw,hh)
      u.halfPixel.value.set(1/hw,1/hh)
      gl.setRenderTarget(halfTarget);gl.render(halfScene,lens)
   }
   u.halfTex.value=u.useHalf.value?halfTarget.texture:empty
   if(immersion>0){
      cam.position.y=realY
      cam.updateMatrixWorld()
      u.belowLens.value=street.crossing(cam,w,h,quality)
   }
   windowsAtDusk(cam,!hideWall&&!state.isolate&&!state.clay&&!state.plain&&!u.doorMix.value&&!immersion)
   gl.setRenderTarget(null);gl.render(quad,lens)
   composed=state.live&&!state.rehearsal
 }
 function resizeShadow(light,size){
    const shadow=light.shadow
    if(light.castShadow&&shadow.mapSize.x===size)return
    light.castShadow=true
    shadow.map?.dispose()
    shadow.map=null
    shadow.mapSize.set(size,size)
    shadow.needsUpdate=true
    gl.shadowMap.needsUpdate=true
 }
 function applyQuality(q){
    composed=false
    if(quality?.rimShadow!==q.rimShadow)detailSide=-1
    quality=q
    field.quality(q)
    u.uEdgeResolve.value=q.msaa===0
    if(q.preset==='low'){env.uUnderwaterTex.value=null;underwater.dispose()}
    resizeTarget(target,target.width,target.height,Math.min(q.msaa,gl.capabilities.maxSamples))
    resizeShadow(key,q.keyShadow)
    // Keep NUM_DIR_LIGHT_SHADOWS constant. Low parks the second frustum
    // outside the city so its tiny map stays clear across camera moves.
    resizeShadow(rim,q.rimShadow||4)
    wardrobe.setQuality(q.actorShadow,q.particleScale)
    motes.setQuality(q.particleScale)
    mist.geometry.setDrawRange(0,Math.round(mist.geometry.attributes.position.count*q.particleScale))
    blades.setQuality(q.grass)
    skyVolume?.setQuality(q)
    u.uCloudMode.value=q.cloudMode
    u.horizon.value=q.cloudMode&&skyVolume?skyVolume.texture:TEX.aerial
    u.front.value=q.cloudMode&&updraft?updraft.texture:TEX.aerial
    if(!q.ssaoTaps&&!q.groveSteps)halfTarget.dispose()
    if(!q.mirrorScale)reflected.dispose()
    street.release()
    mirrorLive=false
 }
 function setQuality(value){
    if(!capture){
       applyQuality(resolveQuality(value,quality))
       saveQuality(quality)
    }
    return quality
 }
 applyQuality(capture?resolveQuality('ultra'):loadQuality(gl.getContext()))
 if(playable)retirePaint(object)
 const primeLamps=()=>windowsAtDusk(currentCamera,false,points=>gl.compile(points,lens,quad))
 return {draw,replay,primeLamps,gl,field,wardrobe,book,object,outfit,air,arrival:service,setQuality,getQuality:()=>quality,get camera(){return currentCamera},get exposure(){return env.uExposure.value},travel}
}
