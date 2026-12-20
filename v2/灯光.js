import {prefabricate,assembleVehicle} from './航行/载具.js'
import {seat} from './航行/乘员.js'
import {clockwork} from './星廊.js'
import {turnWindGauge} from './看云台.js'
import {twilight} from './背光.js'
import {hoistRig} from './云梯.js'
import {keeper} from './凝望.js'
import {partitions} from './分区.js'
import {routesIn} from './旅人/随行.js'
import {companions,shadowKit} from './旅人/同行者.js'
import {veil} from './近云.js'
import {groveLight,seeds} from './林光.js'
import {visitors} from './飞羽.js'
import {atmosphere} from './天风.js'
import {sward} from './草叶.js'
import {shoal} from './锦鲤.js'
import {streamPaint} from './瀑布.js'
import {airspace} from './航行/空域.js'
import {framing,reframe} from './取景.js'
import {comparison} from './尺度.js'
import {painter} from './绘制.js'
import * as T from 'three'
import {v,polar,D} from './造型.js'

// Offscreen colour pass, contact shading and a separate sky layer.
export function renderer(c){
 return new T.WebGLRenderer({canvas:c,antialias:false,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
}
// Fit the actors and start compiling their shaders while the city is
// still in the workers. These are the final scene lights and uniforms.
export function lighting(gl,TEX,hi){
 const scene=new T.Scene()
 const env={...shadowKit(),uStudyOn:{value:0},uStudyFeet:{value:null},uPx:{value:960},uTime:{value:0},uTree:{value:1},uSun:{value:v(1,.89,.6).normalize()},uHour:{value:0},uMist:{value:1},uFine:{value:1},uNoPaint:{value:0}}
 const key=new T.DirectionalLight(0xfff7ed,1.72)
 const fill=new T.HemisphereLight(0xf5f8ff,0xebf2ff,1.16)
 const rim=new T.DirectionalLight(0xe1f1ff,1.17)
 key.castShadow=rim.castShadow=true
 scene.add(key,key.target,rim,rim.target,fill)
 env.leafField={value:TEX.field}
 const wardrobe=companions(scene,env,gl,rim,hi)
 return {key,rim,scene,env,wardrobe}
}
export function studio(c,object,hi,TEX,gl=renderer(c),stage=lighting(gl,TEX,hi)){
 const {scene,env,key,rim,wardrobe}=stage
 const reflected=new T.WebGLRenderTarget(8,8,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 const empty=new T.Texture()
 Object.assign(env,{uSkim:{value:Array.from({length:4},()=>new T.Vector4(100,100,0,1))},uMirror:{value:empty},uMirrorView:{value:new T.Matrix4()},uReflect:{value:0}})
 const gust=turnWindGauge(object),dial=clockwork(object)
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
 const water=object.children.filter(o=>o.userData.surface==='pool')
 // Keep the same shader for the reflection and the main pass. A plane
 // below the city never clips an exterior surface.
 const plane=new T.Plane(v(0,1,0),512)
 gl.clippingPlanes=[plane]
 const bounds=new T.Frustum(),eye=new T.Vector3(),up=new T.Vector3(),look=new T.Vector3()
 const pools=[new T.Sphere(v(17.3,32.075,19.65),4.58),new T.Sphere(v(24.35,32.075,-5.24),4.15),new T.Sphere(v(20.2,32.08,-14),3.58)]
 const surfaceBoxes=pools.map(({center,radius:r})=>new T.Box3(v(center.x-r,32.071,center.z-r),v(center.x+r,32.088,center.z+r)))
 const walk=new T.PerspectiveCamera(65,1,.028,210)
 const ortho=new T.OrthographicCamera(-60,60,60,-60,5,385)
 painter(object,TEX,env)
 const orthoRef=ortho.clone(),walkRef=walk.clone(),vp=new T.Matrix4()
 // A reflected camera renders only the part above the waterline. Reflection
 // is evaluated at the selected vantage point, and skipped while dragging.
 let echo=''
 function poolMirror(cam,state,w,h,quick){
    env.uReflect.value=0
    env.uMirror.value=empty
    if(quick||state.span>79||cam.position.y<=32.096||state.clay)return
    cam.updateMatrixWorld()
    bounds.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    // A distant pool seen edge-on may project to less than one pixel,
    // even though its bounding sphere overlaps the camera. Fade its
    // reflection at that limit. Close-up and still renders stay complete.
    let visibility=0
    for(let i=0;i<pools.length;i++){
       const pool=pools[i]
       if(!bounds.intersectsSphere(pool)||!bounds.intersectsBox(surfaceBoxes[i]))continue
       if(!state.live||cam.isOrthographicCamera){visibility=1;break}
       const d2=cam.position.distanceToSquared(pool.center)
       const elevation=Math.abs(cam.position.y-pool.center.y)
       const pixels=h*cam.projectionMatrix.elements[5]*pool.radius*elevation/Math.max(1,d2-pool.radius*pool.radius)
       visibility=Math.max(visibility,T.MathUtils.smoothstep(pixels,4.5,15.3))
    }
    if(!visibility)return
    const ref=cam.isPerspectiveCamera?walkRef:orthoRef
    // Reflected willows and near birds should move with the main scene.
    // Reuse only between updates, never reuse across high quality captures.
    const seconds=state.time||0
    const phase=state.live?Math.floor(seconds*5):seconds
    const pose=[w,h,phase,+!!state.live,...cam.position.toArray(),...cam.quaternion.toArray(),...cam.projectionMatrix.elements.slice(0,14),+state.hideCrown,state.sun,+state.dusk,+state.hideWall].join()
    if(pose===echo){
       env.uMirror.value=reflected.texture;env.uReflect.value=visibility
       return
    }
    echo=pose
    ref.copy(cam,false)
    eye.copy(cam.position)
    up.set(0,1,0).applyQuaternion(cam.quaternion)
    look.set(0,0,-1).applyQuaternion(cam.quaternion)
    eye.y=64.15-eye.y;look.y*=-1;up.y*=-1
    ref.position.copy(eye)
    ref.up.copy(up);ref.lookAt(look.add(eye))
    ref.updateMatrixWorld()
    const ratio=Math.min(.68,(state.traveller&&state.live?648:hi?1580:900)/Math.max(w,h))
    reflected.setSize(Math.max(4,Math.round(w*ratio)),Math.max(4,Math.round(h*ratio)))
    for(const mesh of water)mesh.visible=false
    gl.setRenderTarget(reflected)
    plane.constant=-32.092
    pick(ref===walkRef?ref:null)
    gl.render(scene,ref)
    plane.constant=512
    for(const mesh of water)mesh.visible=true
    env.uMirrorView.value.multiplyMatrices(ref.projectionMatrix,ref.matrixWorldInverse)
    env.uMirror.value=reflected.texture
    env.uReflect.value=visibility
 }
 scene.add(object)
 const depthHaze=twilight(scene,env,TEX.field)
 // Kerb and soil lookup tables store offsets into the triangle index.
 // Finish its in-place sorting before creating either lookup.
 const pick=partitions(gl,object,walk,walkRef)
 const blades=sward(scene,object,TEX,env)
 const moveFish=shoal(object)
 const creatures=visitors(scene,env)
 const motes=seeds(scene,env)
 const mist=streamPaint(scene,object,TEX,env)
 gl.shadowMap.enabled=true
 gl.shadowMap.type=T.PCFSoftShadowMap
 gl.shadowMap.autoUpdate=false
 gl.setClearColor(0,0)
 key.target.position.set(0,12,0)
 key.shadow.mapSize.set(hi?4096:2048,hi?4096:2048)
 Object.assign(key.shadow.camera,{left:-64,right:64,top:64,bottom:-64,near:45,far:328})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=.031
 key.shadow.bias=-.000083
 // The city's single texel covers a whole paving slab at ground level.
 // A second camera follows close views. Quantised centres keep the local
 // shadow stable through a slow drag, and the large map stays cached.
 pick.shadow(rim.shadow.camera)
 rim.shadow.mapSize.set(hi?2048:1536,hi?2048:1536)
 for(const light of [key,rim])light.shadow.autoUpdate=false
 const detailTarget=v()
 let detailKey=''
 let vehicle=null,travellers=null,hangar
 function outfit(){
    return hangar??=Promise.all([prefabricate(),wardrobe.load(true),wardrobe.load(false)]).then(([body,pilot,guest])=>{
       vehicle=assembleVehicle(body,TEX,env)
       scene.add(vehicle.root)
       travellers=[pilot,guest]
       return travellers
    })
 }
 function showPlane(state,cam){
    const craft=state.plane
    if(!vehicle)return false
    const flying=!!craft&&!state.traveller
    vehicle.root.visible=flying
    if(flying){
       const dist=cam.position.distanceTo(craft.at)
       vehicle.pose(craft,dist)
       if(cam.isPerspectiveCamera&&dist<16&&dist>.216){
          for(const p of travellers)seat(p,craft,state.time||0)
          wardrobe.aboard(travellers,craft)
          return true
       }
    }
    wardrobe.aboard(null)
    return false
 }
 function highShadow(state,cam,changed){
    const size=state.span,range=state.distance?Math.max(size*.66,state.distance*.354):size*.618
    const side=range<1.26?1.39:range<2.827?3.421:range<6.91?6.988:range<16?15.714:0
    if(side){
       cam.getWorldDirection(detailTarget)
       detailTarget.multiplyScalar(state.distance||190).add(cam.position)
       const step=side*.239
       detailTarget.multiplyScalar(1/step).round().multiplyScalar(step)
    }else detailTarget.set(178,151,0)
    const hash=detailTarget.toArray().concat(side).join()
    if(changed||hash!==detailKey){
       detailKey=hash
       const r=side||1.5
       rim.target.position.copy(detailTarget)
       rim.position.copy(detailTarget).addScaledVector(env.uSun.value,141.37)
       Object.assign(rim.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:51,far:217})
       rim.shadow.camera.updateProjectionMatrix()
       rim.shadow.normalBias=.00112*r
       rim.shadow.bias=-.0000057*r
       rim.shadow.needsUpdate=true
       gl.shadowMap.needsUpdate=true
    }
 }
 const target=new T.WebGLRenderTarget(4,4,{samples:Math.min(4,gl.capabilities.maxSamples),depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 target.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType)
 const quad=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const skyVolume=atmosphere(gl,TEX,env,hi)
 const updraft=veil(gl,env,TEX,hi)
 const u={front:{value:updraft?.texture??TEX.aerial},cloudFront:{value:0},horizon:{value:skyVolume?.texture??TEX.aerial},cloudiness:{value:0},skytex:{value:TEX.aerial},field:{value:TEX.field},info:{value:new T.Vector4()},current:{value:new T.Vector4()},src:{value:target.texture},depthBuf:{value:target.depthTexture},pixel:{value:new T.Vector2()},persp:{value:0},unit:{value:1},style:{value:0},quick:{value:0}}
 Object.assign(u,{groveEye:{value:v()},groveTime:env.uTime,groveSun:env.uSun,groveCone:{value:new T.Vector2()},
   groveWorld:{value:new T.Matrix4()},groveDepth:{value:empty},groveGain:{value:0},groveShadow:{value:key.shadow.matrix}})
 const sh=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,
 vertexShader:`varying vec2 uv0;
 void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 uv0;
 uniform sampler2D src,depthBuf,skytex,field,horizon;
 uniform sampler2D front;
 uniform float cloudiness,cloudFront;
 uniform vec4 info,current;
 uniform vec2 pixel;
 uniform float unit,style,quick,persp;
 ${groveLight.replaceAll("DEPTH_STEPS",hi?"35":"21")}
 float depth(vec2 p){float d=texture2D(depthBuf,p).x;
   if(persp<.5||d>=1.)return d*380.;
   return .028*210./(210.-d*(210.-.028));}
 float pickDz(float plus,float minus){return abs(plus)<abs(minus)?plus:-minus;}
 float aoAt(float z){
   vec2 ax=vec2(pixel.x,0.),ay=vec2(0.,pixel.y);
   float dx=pickDz(depth(uv0+ax)-z,depth(uv0-ax)-z);
   float dy=pickDz(depth(uv0+ay)-z,depth(uv0-ay)-z);
   float px=unit*(persp>.5?max(z,.028):1.);
   float reach=persp>.5?clamp(z*.26,.18,3.8):7.8;
   vec3 n=normalize(vec3(dx,dy,px));
   float ao=0.,count=0.;
   float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28;
   vec2 d=vec2(cos(phase),sin(phase));
   for(int i=0;i<${hi?64:32};i++){
     float fi=(float(i)+.6)/${hi?'64.':'32.'};
     float radius=(1.25+reach*fi*fi/px);
     vec2 a=floor(d*radius+.5);
     float z2=depth(uv0+pixel*a);
     vec3 r=vec3(a*px,z-z2);
     float dist=length(r);
     float slope=dot(n,r)/max(.0001,dist);
     ao+=max(0.,slope-.074)*exp(-2.1/ reach *dist);
     count+=1.;
     d=mat2(-.73737,.67549,-.67549,-.73737)*d;
   }
   return clamp(exp(-5.38*ao/count),.21,1.);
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
 void main(){
   vec2 r=(uv0-.5)*vec2(1.18,1.);
   vec3 bg=sky(uv0);
   if(cloudiness>.0){
      vec3 vapor=texture2D(horizon,uv0).rgb;
      vapor=mix(vapor,hazeTone(vapor,1.),current.x*.89);
      bg=mix(bg,vapor,cloudiness);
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
   vec4 c=texture2D(src,uv0);
   float z=depth(uv0);
   vec3 outColor=bg;
   if(c.a>.0){
     float occ=(z>379.9||quick>.1)?1.:aoAt(z);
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
     outColor=mix(bg,lit,c.a);
   }
   if(style<.5)outColor=banks(uv0,outColor);
   if(cloudFront>.001){
      vec4 mist=texture2D(front,uv0)*cloudFront;
      outColor=outColor*(1.-mist.a)+mist.rgb;
   }
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
   if(persp>.5&&style<.5)outColor=throughLeaves(outColor,2.*uv0-1.,z,grain);
   outColor=outColor*(1.0-.074*dot(r,r))+.014*grain;
   gl_FragColor=vec4(outColor,1.);
 }`})
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),sh)
 mesh.frustumCulled=false;quad.add(mesh)
 const center=v(0,17,0)
 let anchorStudy,skyway
 function air(){return skyway??=airspace(object,pick.parcels)}
 let currentCamera=ortho
 let oldX=-1,oldY=-1,last='-'
 function draw(state,w,h,quick=false){
   state=reframe(state,w,h)
   const {az,el,span,focus,moveX,moveY,hideCrown,hideWall}=state
   if(oldX!==w||oldY!==h){
      oldX=w;oldY=h;gl.setSize(w,h,false);target.setSize(w,h);u.pixel.value.set(1/w,1/h)
   }
   const extent=span*framing(state,w,h)
   const width=extent*Math.max(1,w/h),height=extent*Math.max(1,h/w)
   const cam=currentCamera=state.distance?walk:ortho
   u.persp.value=state.distance?1:0
   if(state.distance){
      walk.fov=2*Math.atan(height/(2*state.distance))/D
      walk.aspect=w/h
   }
   cam.left=-width*.5+moveX;cam.right=width*.5+moveX;cam.top=height*.5+moveY;cam.bottom=-height*.5+moveY
   u.unit.value=width/w/(state.distance||1);u.style.value=state.isolate?2:+state.plain;u.quick.value=+quick
   center.set(...focus);cam.position.copy(polar((state.distance||190)*Math.cos(el*D),az*D,(state.distance||190)*Math.sin(el*D))).add(center)
   if(Math.abs(el)>=89.999)cam.up.copy(polar(-Math.sign(el),az*D,0))
   else cam.up.set(0,1,0)
   cam.lookAt(center)
   if(state.distance){cam.translateX(moveX);cam.translateY(moveY)}
   cam.updateProjectionMatrix()
   const hour=state.dusk?1:0
   u.info.value.set(w/h,az*D,el*D,span)
   u.current.value.set(hour,state.hero?1:0,moveY,(state.sun??48)*D)
   env.uHour.value=hour
   env.uTime.value=state.time??0
   turnMill(env.uTime.value);gust(env.uTime.value);dial(env.uTime.value)
   lift(state.traveller)
   nod(state)
   moveFish(env.uTime.value,env.uSkim.value,state.traveller?.at)
   creatures(env.uTime.value,cam,state)
   env.uPx.value=h
   mist.visible=!state.clay
   depthHaze.visible=!state.clay&&!state.isolate&&!hideWall
   env.uTree.value=hideCrown?0:1
   env.uMist.value=state.plain?.25:1
   env.uNoPaint.value=state.clay?1:0
   env.uFine.value=quick?0:1
   const live=!!state.live||quick
   const close=cam===walk
   const away=close?0:height
   for(let o of object.children){
     let block=o.userData.source
     o.visible=!(block==='flapter'&&state.plane)&&!(hideCrown&&['crown','boughs','canopy'].includes(block))&&!(hideWall&&['outerEast','outerWest','middle','ties','terraces'].includes(block))
   }
   if(live){
     for(const o of object.children){
        if(!o.visible)continue
        const key=o.userData.surface,owner=o.userData.source
        const d=away||(o.geometry.boundingBox?.distanceToPoint(cam.position)??0)
        if((d>19&&key==='fallen')||(d>33&&key==='carp'))o.visible=false
        if((d>82&&(owner==='sentinel'||owner==='flapter'))||(d>32&&key==='corolla'))o.visible=false
        if(d>33&&(key==='tuft'||key==='pollen'||key==='twigs'))o.visible=false
        if(d>73&&(key==='frond'||key==='moor'||key==='sash')&&owner!=='terraces')o.visible=false
        if(quick&&d>115&&key==='frond')o.visible=false
        if(!close&&state.span>45&&state.el<-18&&(owner==='garden'||owner==='arboretum'||owner==='gardenWork'))o.visible=false
     }
   }
   const withScale=!!state.scaleStudy
   if(withScale&&!anchorStudy){
     anchorStudy=comparison()
     env.uStudyFeet.value=anchorStudy.footholds
     painter(anchorStudy,TEX,env)
     scene.add(anchorStudy)
   }
   env.uStudyOn.value=withScale&&!state.traveller&&!state.shipY?1:0
   if(anchorStudy){
     anchorStudy.visible=withScale
     const dy=state.shipY||0
     if(env.uStudyOn.value)anchorStudy.tide(env.uTime.value)
     for(const m of anchorStudy.children){
        const ship=m.userData.source==='ship'
        m.visible=ship||(!state.traveller&&Math.abs(dy)<.0001)
        m.position.y=ship?dy:0
     }
   }
   skyway?.layers(withScale?anchorStudy:null,withScale?(state.shipY||0):0,!!hideCrown)
   const signature=[+live,+quick,+hideCrown,+hideWall,hour,state.sun??0,+withScale,state.shipY||0,state.traveller?.ferry?.ride?'rise':state.traveller?.ferry?.height>10?'landing':'lower'].join()
   const changed=signature!==last
   if(changed){
      key.position.copy(polar(hour?182:124,(state.sun??48)*D,hour?62:146)).add(key.target.position)
      env.uSun.value.copy(key.position).sub(key.target.position).normalize()
      last=signature;key.shadow.needsUpdate=true;gl.shadowMap.needsUpdate=true
   }
   highShadow(state,cam,changed||!!state.traveller?.ferry?.ride)
   if(!showPlane(state,cam))wardrobe.display(state.traveller)
   u.cloudiness.value=skyVolume&&!state.plain&&!state.isolate?(state.weather??.941):0
   u.cloudFront.value=updraft?.draw(cam,state,w,h,quick)??0
   blades(cam,state,quick)
   const bosque=cam===walk&&!state.clay&&!hideCrown&&cam.position.y>29.5&&cam.position.y<50&&Math.hypot(cam.position.x,cam.position.z)<37
   motes.visible=bosque&&!state.plain&&!state.isolate
   poolMirror(cam,state,w,h,quick)
   pick(cam===walk?cam:null,live,live&&depthHaze.visible)
   gl.setRenderTarget(target);gl.render(scene,cam)
   pick(null)
   // Resolve the multisample colour before testing coverage. The wing film,
   // thin vegetation and every partially covered edge still need the sky.
   if(u.cloudiness.value>0)skyVolume.render(cam,state,w,h,quick,target.texture)
   u.groveDepth.value=key.shadow.map?.texture??empty
   u.groveGain.value=bosque?(state.shafts??1):0
   if(bosque){
      u.groveEye.value.copy(cam.position);u.groveWorld.value.copy(cam.matrixWorld)
      u.groveCone.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
   }
   gl.setRenderTarget(null);gl.render(quad,lens)
 }
 return {draw,gl,wardrobe,object,outfit,air,get camera(){return currentCamera},travel:routesIn(object,wardrobe)}
}