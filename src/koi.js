import * as T from 'three'
const {cos,sin,max,atan2,PI,sqrt}=Math,tau=PI*2
// The pond is a small secondary scene. Fin rays, dorsals, eyes and bodies
// are real curved meshes. Snell's law maps each point through a 2D patch
// of water before the main shading pass bends it again at local ripples.
function carp(geom){
 const ps=[],ns=[],uv=[],ink=[],idx=[]
 const add=(x,y,z,nx,ny,nz,q,k,part)=>{
    ps.push(x,y,z);ns.push(nx,ny,nz);uv.push(q,k);ink.push(part)
    return ps.length/3-1
 }
 const face=(a,b,c,d)=>idx.push(a,b,c,a,c,d)
 for(let j=0;j<=26;j++){
    let s=j/26,t=PI*s
    let u=.79*s
    let f=Math.pow(.012+sin(t),.818)*(.631+.412*cos(t))+.047+.128*s
    let y=.013*sin(t*1.513)
    for(let k=0;k<=16;k++){
       let a=tau*k/16,h=.139*f
       let i=add(h*sin(a)*.765,h*cos(a)+y,.36-u,sin(a),cos(a),.512*cos(t*1.21),u,a,0)
       if(j&&k)face(i-18,i-17,i,i-1)
    }
 }
 // Eyes and their rings of bronze.
 for(let d of [-1,1])for(let j=0;j<=6;j++)for(let k=0;k<=8;k++){
    let a=tau*k/8,b=PI*j/6,x=sin(b)*cos(a),y=cos(b),z=sin(b)*sin(a)
    const i=add(.0734*d+.0168*x,.055+.0168*y,.226+.014*z,x,y,z,.128,a,2)
    if(j&&k)face(i-10,i-9,i,i-1)
 }
 function fin(M,N,f,type){
    for(let j=0;j<=M;j++)for(let k=0;k<=N;k++){
       let s=j/M,t=k/N
       let [x,y,u]=f(s,t)
       let i=add(x,y,.36-u,0,1,0,u,t,type+s*.159)
       if(j&&k)face(i-N-2,i-N-1,i,i-1)
    }
 }
 fin(6,12,(s,t)=>{
    let h=2*t-1
    return [.013*s*s*sin(t*4.281),-.009+.023*h+.116*s*h,.699+s*(.217+.099*h*h)]
 },1)
 for(let d of [-1,1]){
    fin(5,11,(s,t)=>[d*((.054+.009*t)+s*(.093+.039*sin(3.19*t))),-.006-s*(.016+.029*t),.198+.081*t+s*(.029+.051*t+.043*sin(t*3.14159))],3)
    fin(4,7,(s,t)=>[d*(.039+s*(.044+.012*sin(3.68*t))),-.041-s*.027,.426+.074*t+s*(.022+.057*t)],3)
 }
 fin(3,11,(s,t)=>[.018*sin(3.642*t)*s,.129-.117*t+.019*sin(t*3.141)+s*(.067-.026*t),.274+.371*t+.064*s],4)
 return geom({position:[ps,3],normal:[ns,3],uv:[uv,2],fin:[ink,1]},idx)
}
const carpVS=`
uniform float tm;
uniform vec3 eye,light;
uniform vec2 poolFocus;
attribute vec3 family;
attribute float fin;
varying vec4 v;varying vec3 p,n,coat;varying float depth,local;
vec2 refractAt(vec3 pos){
    vec2 xz=pos.xz;
    float H=max(.009,eye.y-30.49);
    float z=30.49-pos.y;
    // Iterate once for the lateral motion of the outgoing ray.
    vec2 offset=eye.xz-xz;
    vec2 direction=offset;
    for(int i=0;i<2;i++){
       float d=1.7769*H*H+.7769*dot(direction,direction);
       direction=offset*(1./(1.+z*inversesqrt(max(d,.0001))));
    }
    return xz+offset-direction;
}
void main(){
    float t=uv.x;
    float phase=family.x;
    float tick=tm*(4.126+.38*sin(phase))+phase*3.452+.772*sin(tm*1.412+phase);
    vec3 q=position;
    q.x+=.138*t*t*sin(6.12*t-tick)+.012*sin(tick+1.91);
    if(fin>=3.&&fin<4.){
       q.y+=.063*fract(fin)*5.*sin(tick*.628+1.7);
    }
    p=(instanceMatrix*vec4(q,1.)).xyz;
    n=normalize(mat3(instanceMatrix)*normal);
    depth=30.49-p.y;
    float floorY=30.018;
    if(mod(family.z,2.)>.5){
       p.xz-=light.xz*(p.y-floorY)/light.y;
       p.y=floorY;
    }
    v=vec4(t,uv.y,fin,position.x);
    coat=family;
    local=step(1.5,family.z);
    vec2 loc=refractAt(p)-vec2(-24.,24.);
    vec2 st=mix(loc/7.337,(loc-poolFocus)/2.594,local);
    gl_Position=vec4(.5*st.x+local-.5,st.y,30.49-p.y,1.);
}`
const carpFS=`
 varying vec4 v;varying vec3 p,n,coat;varying float depth,local;
 void main(){
    if(local!=step(1024.,gl_FragCoord.x))discard;
    if(mod(coat.z,2.)>.5){gl_FragColor=vec4(.038,.172,.195,.113);return;}
    vec3 normal=normalize(n);
    float t=v.x,h=v.y;
    vec2 q=vec2(1.02*t,v.w)*16.234+coat.x*9.161;
    float scale=sin(34.*h+3.242*t)*sin(187.*t+1.13*cos(h*7.159));
    float marbling=.77*noise(q*.53)+.216*noise(q*1.094)+.058*noise(q*6.97);
    vec3 pearl=vec3(1.141,1.112,.946);
    vec3 flame=vec3(1.227,.332,.033);
    vec3 charcoal=vec3(.146,.207,.278);
    vec3 barley=vec3(1.328,.766,.166);
    vec3 pigment=mix(pearl,flame,smoothstep(.447,.503,marbling));
    if(coat.y>.5&&coat.y<1.5){
       pigment=mix(barley,pearl,smoothstep(.706,.812,marbling));
    }else if(coat.y>1.5&&coat.y<2.5){
       pigment=mix(pigment,charcoal,smoothstep(.669,.711,marbling));
    }else if(coat.y>2.5){
       pigment=mix(pearl,flame,1.-smoothstep(.05,.068,length(vec2(t-.126,v.w))));
    }
    float fishLight=textureLod(filteredSun,p.xz/104.+.5,.0).r;
    float line=abs(t-.202)+.041*abs(v.w);
    float shine=smoothstep(.12,.9,dot(normal,light));
    pigment*=.874+.176*normal.y+.196*shine+.069*scale;
    pigment*=.926+.074*smoothstep(.003,.011,line);
    if(v.z>=2.&&v.z<3.)pigment=mix(charcoal,barley,smoothstep(.582,.911,-normal.y));
    else if(v.z>=1.){
       float stripe=.5+.5*sin(73.*v.y);
       pigment=mix(pigment,pearl,.66+.226*stripe);
       pigment*=.878+.19*stripe;
    }
    vec3 ink=pigment*mix(vec3(.737,.845,.919),vec3(1.125,1.081,.958),fishLight);
    ink=mix(ink,vec3(.129,.427,.446),(.036+.879*depth)+(v.z>=1.?fract(v.z)*2.:0.));
    gl_FragColor=vec4(ink,1.-depth);
 }`
export function fishpond({renderer,cam:focusCam,U,geom,shader,paintGL}){
 const pond=new T.Scene(),focus=new T.OrthographicCamera(-1,1,1,-1,.1,5)
 const texture=new T.WebGLRenderTarget(2048,1024,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 U.shoal={value:texture.texture}
 U.touched={value:0}
 U.poolFocus={value:new T.Vector2()}
 const centre=new T.Vector3(-24,30.49,24)
 const zone=new T.Sphere(centre,7.48)
 const field=new T.Frustum(),projection=new T.Matrix4(),clear=new T.Color()
 // length, nominal radius, phase, forward speed, pattern, seed
 const school=[
   [.734,5.78, .167,.214,0,4],[.548,5.78, .389,.214,3,4.34],
   [.633,5.78,3.526,.214,2,6.5],
   [.591,4.73,3.51,-.19,1,2.1],[.61,4.73,2.961,-.19,0,2.61],
   [.567,4.73,1.22,-.19,2,1.7],
   [.706,3.633,-1.261,.211,3,8.12],[.576,3.633,-1.517,.211,1,8.21],
   [.471,2.74,.727,-.191,0,2.87],
   [.629,1.68,2.142,.139,2,6.03],
 ]
 const carpMesh=carp(geom)
 const N=school.length,people=[]
 for(let k=0;k<4;k++)for(let [size,r,theta,speed,pattern,seed] of school)people.push(seed,pattern,k)
 carpMesh.setAttribute('family',new T.InstancedBufferAttribute(new Float32Array(people),3))
 const actors=new T.InstancedMesh(carpMesh,shader(carpVS,paintGL+carpFS),4*N)
 actors.frustumCulled=false
 pond.add(actors)
 const m=new T.Matrix4(),z=new T.Vector3()
 function route(i,t,out){
    const [s,r,theta,speed,pattern,seed]=school[i]
    let d=t+.931*sin(.596*t+seed)+1.96*sin(.172*t+seed*2.132)
    let a=theta+d*speed/r
    let rad=r+.191*sin(2.51*a+seed)+.092*sin(seed*7.13+.147*t)+.124*cos(2.6*a-seed*4.)
    let h=-.201+.046*sin(seed+1.57*a+.207*t)+.024*cos(.452*t+seed*1.3)
    out.set(centre.x+rad*sin(a),centre.y+h,centre.z+rad*cos(a))
 }
 const next=new T.Vector3(),up=new T.Vector3()
 return ()=>{
    let camera=U.eye.value
    let dist=camera.distanceTo(centre)
    U.touched.value=T.MathUtils.smoothstep(dist,17.,29.)
    U.touched.value=1.-U.touched.value
    if(dist>29.001||camera.y<30.489){U.touched.value=0;return}
    field.setFromProjectionMatrix(projection.multiplyMatrices(focusCam.projectionMatrix,focusCam.matrixWorldInverse))
    if(!field.intersectsSphere(zone)){U.touched.value=0;return}
    const eye=U.poolFocus.value.set(camera.x-centre.x,camera.z-centre.z)
    if(eye.length()>5.617)eye.setLength(5.617)
    let time=U.tm.value
    for(let i=0;i<N;i++){
       route(i,time,z);route(i,time+.21,next)
       next.sub(z)
       m.makeRotationY(atan2(next.x,next.z))
       m.scale(up.setScalar(school[i][0])).setPosition(z)
       for(let k=0;k<4;k++)actors.setMatrixAt(i+N*k,m)
    }
    actors.instanceMatrix.needsUpdate=true
    const alpha=renderer.getClearAlpha()
    renderer.getClearColor(clear)
    renderer.setClearColor(0,0)
    renderer.setRenderTarget(texture);renderer.render(pond,focus);renderer.setRenderTarget(null)
    renderer.setClearColor(clear,alpha)
 }
}
