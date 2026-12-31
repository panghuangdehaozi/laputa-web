import {Vector3,InstancedBufferGeometry,Float32BufferAttribute,ShaderMaterial,Mesh,DoubleSide} from 'three'
import {outpost,causeway} from './水系.js'
const {sin,cos,hypot}=Math
const top=new Vector3(),eye=new Vector3()
// A fast coarse test is also used by the free camera, which has no
// pedestrian floor survey. A short upward segment catches the arcades.
export function openAir(p,nav){
 if(!p||nav?.room)return false
 const {x,y,z}=p
 if(y<32.46&&hypot(x-sin(causeway)*outpost,z-cos(causeway)*outpost)<2.68)return false
 if((y<-.26&&hypot(x,z)<34)||(y<8&&z< -22&&Math.abs(x)<10&&z> -35.3))return false
 if(!nav?.sight)return true
 eye.copy(p);eye.y+=.173
 top.copy(eye);top.y+=1.22
 return nav.sight(eye,top,.009)>1.217
}
function sprites(scene,uniforms,n,fire,vertexShader,fragmentShader){
 const g=new InstancedBufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
 g.setIndex([0,1,2,2,1,3])
 g.instanceCount=n
 const material=new ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,
    depthWrite:false,side:DoubleSide})
 material.forceSinglePass=true
 const m=new Mesh(g,material)
 m.name=fire?'草间 · 流萤':'云上 · 过雨'
 m.visible=false;m.frustumCulled=false;m.renderOrder=14
 scene.add(m)
 return m
}

const seed=`
 uniform float uSkyTime,uPx,uStill;
 uniform vec4 uSeason;
 varying vec2 loc;
 varying float opacity;
 vec3 hash31(float k){
    vec3 h=fract((k+1.)*vec3(.1031,.11369,.13787));
    h+=dot(h,h.yzx+19.19);
    return fract((h.xxy+h.yzz)*h.zyx);
 }`

// The swarm moves in clumps along the edge of the meadow. It is an
// additive layer with a depth test, so trees and the travellers mask it.
export function glowworms(scene,env,metres=false){
 const glow=sprites(scene,env,metres?390:580,true,seed+`
 uniform float uField;
 void main(){
    float id=float(gl_InstanceID);
    vec3 r=hash31(id),s=hash31(id+3042.);
    float t=uSkyTime*(1.-uStill);
    float a=r.x*6.283;
    float phase=s.y*28.+t*(.68+.52*r.x);
    vec3 p=vec3(cos(a),0.,sin(a));
    if(uField>.5){
       vec2 q=vec2(-17.,64.);
       p.xz=p.xz*vec2(28.,18.)*(.31+.69*s.x)+q;
       p.y=.31+4.86*r.z*r.z;
    }else if(r.y<.26){
       p.xz=p.xz*2.63*sqrt(r.z)+vec2(${sin(causeway)*outpost},${cos(causeway)*outpost});
       p.y=32.63+s.z*s.z*.54;
    }else{
       p.xz=vec2(20.*p.x,13.*p.z)*sqrt(r.z)+vec2(1.,18.3);
       p.y=32.19+s.z*s.z*.75;
    }
    float scale=mix(.1,1.,uField);
    p+=vec3(.54*cos(phase*.83),.32*sin(phase+.8),.71*cos(.594*phase))*scale;
    vec4 v=viewMatrix*vec4(p,1.);
    float distanceM=-v.z/scale;
    float power=.46+.54*pow(.5+.5*sin(t*(1.33+1.74*s.z)+19.*s.x),3.);
    opacity=uSeason.x*power*smoothstep(1.,2.,distanceM)*(1.-smoothstep(17.,42.,distanceM));
    loc=position.xy;
    v.xy+=loc*scale*max(.058+.047*r.x,8.*distanceM/uPx);
    gl_Position=projectionMatrix*v;
 }`,`
 varying vec2 loc;
 varying float opacity;
 void main(){
    float d=dot(loc,loc);
    float hot=1.-smoothstep(.0,.051,d);
    float halo=.491*exp(-5.*d);
    gl_FragColor=vec4(mix(vec3(.71,1.,.139),vec3(.995,1.,.341),hot),opacity*clamp(halo+hot,0.,1.));
 }`)
 glow.material.uniforms={uSkyTime:env.uSkyTime,uPx:env.uPx,uStill:env.uStill,uSeason:env.uSeason,uField:{value:+metres}}
 return glow
}
// Shaken from the wet coat in alternating arcs. The caller leaves the
// launch frame fixed while the animal turns, so airborne drops do not
// follow its head. Units here are metres in the scout's local frame.
export function dew(scene){
 const drops=sprites(scene,{uDry:{value:-1}},28,false,seed+`
    uniform float uDry;
    void main(){
       float id=float(gl_InstanceID);
       vec3 rand=hash31(id+61.);
       float pulse=floor(id*.25);
       float side=mod(pulse,2.)*2.-1.;
       float age=max(0.,uDry-.294-.081*pulse-.047*rand.x);
       vec3 speed=vec3(side*(.41+.81*rand.x),.31+1.24*rand.y,(rand.z-.5)*1.03);
       vec3 p=vec3(.078*side,.24+.116*rand.z,.147-.20*rand.y*rand.y)+speed*age;
       p.y-=4.905*age*age;
       opacity=smoothstep(0.,.029,age)*smoothstep(.012,.119,p.y);
       vec4 v=modelViewMatrix*vec4(p,1.);
       vec2 tangent=(modelViewMatrix*vec4(speed-vec3(0.,9.81*age,0.),0.)).xy;
       vec2 along=tangent/max(.0001,length(tangent));
       float radius=.00024+.00029*rand.z;
       loc=position.xy;
       v.xy+=radius*(vec2(-along.y,along.x)*loc.x+along*loc.y*(1.+3.4*length(tangent)));
       gl_Position=projectionMatrix*v;
    }`,`
    varying vec2 loc;
    varying float opacity;
    void main(){
       float mask=1.-smoothstep(.18,1.,dot(loc,loc));
       gl_FragColor=vec4(.82,.968,1.,.838*opacity*mask);
    }`)
 drops.name='临云塔 · 水珠'
 return drops
}

export function showers(scene,env){
 const lights=glowworms(scene,env)
 const shower=sprites(scene,env,5400,false,seed+`
 uniform float uExposure;
 void main(){
    // Three repeating world cells move with the wind. Drop endpoints
    // project separately so banking and turning change their inclination.
    float id=float(gl_InstanceID);
    vec3 r=hash31(id),s=hash31(id+1111.);
    float t=uSkyTime;
    float box=r.x<.27?1.82:r.x<.76?4.7:11.;
    vec3 wind=vec3(.37+.11*sin(.73*t),-1.29-.63*s.z,.121);
    vec3 d=(fract(s+(wind*t-cameraPosition)/box+.5)-.5)*box;
    float edge=max(max(abs(d.x),abs(d.z)),abs(d.y))/box;
    vec4 mid=viewMatrix*vec4(cameraPosition+d,1.);
    float depth=-mid.z;
    vec3 velocity=mat3(viewMatrix)*wind;
    vec2 normal=normalize(vec2(-velocity.y,velocity.x)+.0001);
    vec2 uv=position.xy;
    mid.xyz+=velocity*uv.y*mix(.010,.027,r.y);
    float w=max(.00031,1.6*abs(depth)/(projectionMatrix[1][1]*uPx));
    mid.xy+=normal*uv.x*w;
    loc=uv;
    opacity=(.28+.31*r.z)*uSeason.z*uExposure*(1.-smoothstep(.41,.5,edge));
    opacity*=smoothstep(.105,.273,depth)/(1.+depth*.39);
    gl_Position=projectionMatrix*mid;
 }`,`
 varying vec2 loc;
 varying float opacity;
 void main(){
    gl_FragColor=vec4(.812,.927,1.,opacity*(1.-loc.x*loc.x)*(1.-abs(loc.y)));
 }`)
 return {lights,shower,draw(cam,state,quality){
    const scale=quality.particleScale
    shower.visible=cam.isPerspectiveCamera&&env.uSeason.value.z>.005&&!state.reduceMotion&&env.uExposure.value>.005
    lights.visible=cam.isPerspectiveCamera&&env.uSeason.value.x>.02&&cam.position.y>28&&cam.position.y<40
    if(shower.visible)shower.geometry.instanceCount=Math.ceil(5400*scale)
    if(lights.visible)lights.geometry.instanceCount=Math.ceil(580*scale)
 }}
}
