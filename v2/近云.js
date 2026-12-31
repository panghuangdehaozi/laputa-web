import * as T from 'three'
import {D,v} from './造型.js'

// A bank of cumulus in front of the lower rim. Its lobes live outside a
// 540 m cylinder, so their colour can be composited in front of the city.
// The plate is reusable for a few frames when only the wind is moving.
const bank=`
 varying vec2 uv0;
 uniform mat4 viewToBank;
 uniform vec3 line,light;
 uniform float time,level,night;
 uniform vec2 extent;
 uniform highp sampler3D curl;

 float puff(vec3 p,vec3 center,vec3 r){
    return (length((p-center)/r)-1.)*min(r.x,min(r.y,r.z));
 }
 float volume(vec3 p){
    float d=puff(p,vec3(86.,-56.1,75.),vec3(45.,15.3,21.));
    d=min(d,puff(p,vec3(66.,-39.86,65.),vec3(15.4,8.7,13.)));
    d=min(d,puff(p,vec3(58.,-41.,75.),vec3(14.,12.3,12.8)));
    d=min(d,puff(p,vec3(48.,-31.76,79.),vec3(15.,8.37,14.4)));
    d=min(d,puff(p,vec3(33.,-28.92,72.),vec3(14.6,9.1,11.)));
    d=min(d,puff(p,vec3(26.1,-26.,70.),vec3(13.9,7.47,9.)));
    d=min(d,puff(p,vec3(18.3,-28.,69.),vec3(10.2,5.9,9.)));
    d=min(d,puff(p,vec3(12.7,-30.,69.),vec3(12.6,3.45,7.)));
    d=min(d,puff(p,vec3(-86.,-46.,61.),vec3(39.,17.2,26.)));
    d=min(d,puff(p,vec3(-79.,-40.,69.),vec3(12.,9.,17.)));
    d=min(d,puff(p,vec3(-63.,-39.7,71.),vec3(18.,9.8,10.)));
    // From below, the far bank crosses high in front of the eastern
    // wall. Step its tops down into the valley under the battlements.
    // Keep the lobes opaque so the lights and cloud share a silhouette.
    d=min(d,puff(p,vec3(116.,-48.1,67.),vec3(25.,15.8,19.)));
    d=min(d,puff(p,vec3(114.,-41.3,69.),vec3(13.31,10.75,13.2)));
    d=min(d,puff(p,vec3(98.,-46.81,63.),vec3(12.77,7.97,9.4)));
    d=min(d,puff(p,vec3(75.,-48.74,72.),vec3(11.75,4.39,8.25)));
    d=min(d,puff(p,vec3(127.,-52.273,79.),vec3(21.74,12.19,13.25)));
    return d;
 }
 vec3 textureAt(vec3 p){
    vec3 xy=p*vec3(.00651,.00821,.00563)+vec3(.792,.46,.12);
    vec2 a=textureLod(curl,xy,0.).rg-.5;
    vec2 b=textureLod(curl,xy.zxy*2.766+.122*a.x,0.).rg-.5;
    vec2 c=textureLod(curl,xy.yzx*8.611+.047*b.x,0.).rg-.5;
    return vec3(11.216*a.x+4.113*b.x+1.731*c.x,.69*a.y+.32*b.y+.217*c.y,c.x);
 }
 void main(){
    vec3 P=(viewToBank*vec4((uv0-.5)*extent,0.,1.)).xyz;
    vec3 ray=line;
    vec3 a=(vec3(-171.,-91.,28.)-P)/(ray+vec3(.00001));
    vec3 b=(vec3(182.,38.,121.)-P)/(ray+vec3(.00001));
    vec3 n=min(a,b),f=max(a,b);
    float t=max(max(n.x,n.y),max(.0,n.z));
    float end=min(min(min(f.x,f.y),f.z),-dot(P,ray));
    vec4 sum=vec4(0.);
    vec3 wind=vec3(4.14*sin(.042*time),.973*cos(.137*time),1.633*sin(.071*time));
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 flow=vec3(.221,-.113,-.162)*time;
    for(int i=0;i<57;i++){
      if(t>end||sum.a>.993)break;
      vec3 world=P+t*ray;
      vec3 q=world-wind;

      q.y-=level;
      q.y+=.43*cos(.212*q.x+.142*q.z)+.74*sin(.472*q.x);
      float base=volume(q);
      float ds=max(.73,base-4.27);
      if(base<5.5){
         vec3 detail=textureAt(q-flow);
         float down=1.-smoothstep(8.,31.,abs(world.x));
         float sdf=base-detail.x*(1.-.367*down);

         ds=clamp(.413+.337*abs(sdf),.422,3.78);
         float rho=1.-smoothstep(-.84,1.78,sdf);
         rho*=smoothstep(.5,25.,abs(world.x)+1.33*detail.x);
            rho*=smoothstep(54.2,59.,length(world.xz))*(1.-smoothstep(-18.,2.,dot(world.xz,ray.xz)));
         if(rho>.012){
            rho*=1.-.746*down;
            vec3 towards=q+3.86*light;
            float shade=volume(towards)-textureAt(towards-flow).x;
            float slope=.53*(shade-sdf)/4.+.47*(volume(q+10.3*light)-base)/10.3;
            float day=smoothstep(-.377,.713,slope+.89*detail.y);
            float silk=smoothstep(-.261,.261,detail.y+.12*slope);
            float crest=smoothstep(-26.,2.,q.y+.62*detail.x);
            float silver=smoothstep(.4,1.6,sdf)*smoothstep(-.41,.83,slope);
            vec3 blue=mix(vec3(.286,.482,.634),vec3(.461,.369,.614),night);
            vec3 ivory=mix(vec3(1.,.976,.895),vec3(1.,.758,.572),night);
            vec3 mid=mix(vec3(.643,.798,.877),vec3(.782,.593,.732),night);
            vec3 c=mix(blue,mid,.112+.409*crest+.434*day+.254*silk);
            c=mix(c,ivory,smoothstep(.32,.975,crest*.33+day*.56+.179*silk+.096*detail.x*.169));
            c+=vec3(.072,.068,.037)*silver+vec3(.043,.051,.065)*detail.z;
            float grain=textureLod(curl,q*vec3(.193,.361,.235)+.112*detail.g,0.).b-.5;
            c+=vec3(.039,.049,.068)*grain;
            float w=(1.-exp(-.457*rho*ds))*(1.-sum.a);
            sum+=vec4(c,1.)*w;
         }
      }
      t+=ds*(.915+.17*jitter);
    }
    float edge=smoothstep(.068,.276,uv0.y);
    gl_FragColor=sum*(.206+.759*edge);
 }
`
export function veil(gl,env,TEX,hi){
 if(!TEX.weather)return null
 const texture=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
 const mat=new T.Matrix4(),rotation=new T.Matrix4()
 const U={viewToBank:{value:mat},line:{value:v()},time:{value:0},level:{value:0},
   night:env.uHour,extent:{value:new T.Vector2()},light:{value:v()},curl:{value:TEX.weather.tufts}}
 const material=new T.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:bank,depthWrite:false,depthTest:false})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),material)
 plane.frustumCulled=false;scene.add(plane)
 const translation=new T.Matrix4()
 const view=new T.Matrix4(),lastSun=v()
 let stamp=-10,lastW,lastH,lastAz,lastY,lastQuick,lastHour,lastSpan,lastX,lastMoveY
 return {
   texture:texture.texture,compile:()=>gl.compile(scene,cam),
   draw(eye,state,w,h,quick){
     if(!eye.isOrthographicCamera||state.mistAz==null||state.plain||state.isolate)return 0
     const span=eye.top-eye.bottom
     const opacity=T.MathUtils.smoothstep(state.span,64,95)*(1-T.MathUtils.smoothstep(Math.abs(state.el+13),7,24))
     if(opacity<.001)return 0
     const time=state.time??0
     eye.updateMatrixWorld()
     // Weather presets can replace the actual key light and dusk mix
     // without changing any camera fields, including the frozen time.
     if(w===lastW&&h===lastH&&lastAz===state.mistAz&&lastY===state.mistHeight&&lastQuick===quick&&
        lastSun.equals(env.uSun.value)&&Math.abs(lastHour-env.uHour.value)<.004&&lastSpan===span&&lastX===state.moveX&&lastMoveY===state.moveY&&
        view.equals(eye.matrixWorld)&&Math.abs(time-stamp)<.066)return opacity
     view.copy(eye.matrixWorld)
     lastW=w;lastH=h;lastAz=state.mistAz;lastY=state.mistHeight;lastQuick=quick;lastSpan=span
     lastSun.copy(env.uSun.value);lastHour=env.uHour.value;lastX=state.moveX;lastMoveY=state.moveY;stamp=time
     rotation.makeRotationY(-state.mistAz*D)
     mat.multiplyMatrices(rotation,eye.matrixWorld)
     mat.multiply(translation.makeTranslation(state.moveX,state.moveY,0))
     U.light.value.copy(env.uSun.value).transformDirection(rotation)
     U.line.value.set(0,0,-1).transformDirection(mat)
     U.extent.value.set(eye.right-eye.left,span)
     U.time.value=time;U.level.value=state.mistHeight??0
     const q=Math.min(1,Math.sqrt((quick?225600:hi?2454000:560000)/(w*h)))
     const tw=Math.max(2,Math.round(w*q)),th=Math.max(2,Math.round(h*q))
     if(texture.width!==tw||texture.height!==th)texture.setSize(tw,th)
     gl.setRenderTarget(texture);gl.render(scene,cam)
     return opacity
   }
 }
}
