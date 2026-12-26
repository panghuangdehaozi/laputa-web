import * as T from 'three'
import {reaches} from './水渠.js'
import {pools,rippleSlots} from './旅人/掠水.js'
import {cistern} from './汲水庭.js'
import {basins,level} from '../v3/水系.js'

const span=4.2
export const poolEdgeGLSL=`
float poolEdge(vec2 p){
   vec2 d=vec2(1.441,2.878)-abs(p-vec2(20.2,-14.));
   return max(min(d.x,d.y),max(4.21-length(p-vec2(17.3,19.65)),
                               3.75-length(p-vec2(24.35,-5.24))));
}`

// A reach is selected in 3D before solving in its horizontal plane. At a
// waterfall two reaches can overlap in XZ without sharing the same water.
const sites=[...pools.map(p=>({...p,y:cistern.level})),{...cistern,y:cistern.level,r:3.5},
 ...reaches.map(q=>{
    const mid=(q.start+q.end)*.5
    return {...q,x:q.s*mid,z:q.c*mid,y:q.H,r:Math.hypot((q.end-q.start)/2,q.w/2)}
 }),...basins.map(p=>({...p,y:level}))]
// Include the submerged tread and the complete painted water mesh in
// visibility tests. The solver itself stops at the inner bank.
const zones=sites.map(p=>{
 if(p.path)return new T.Box3(new T.Vector3(p.x0,p.y-.12,p.z0),new T.Vector3(p.x1,p.y+.01,p.z1))
 const r=p.r+(p.H ? .02 : .4)
 return new T.Box3(new T.Vector3(p.x-r,p.y-.12,p.z-r),new T.Vector3(p.x+r,p.y+.01,p.z+r))
})
const vertexShader=`
 varying vec2 uv0;
 void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
const fragmentShader=`
 varying vec2 uv0;
 uniform sampler2D history;
 uniform vec2 shift,centre;
 uniform vec4 lane,feet[2],fish[4],jets[2],hits[${rippleSlots}];
 uniform float pixel,clock,encoded,widthHalf;
 uniform int count;
 uniform bool reset;
 ${poolEdgeGLSL}
 bool wet(vec2 p){
    if(lane.w<0.)return true;
    if(lane.w==0.)return poolEdge(p)>=0.;
    vec2 d=vec2(dot(p,lane.xy),dot(p,vec2(lane.y,-lane.x)));
    return abs(d.x-lane.z)<=lane.w&&abs(d.y)<=widthHalf;
 }
 vec4 old(vec2 q){
    if(reset||max(abs(q.x-.5),abs(q.y-.5))>=.5)return vec4(0.);
    vec4 b=texture2D(history,q);
    if(encoded>.5)b.rg=(b.rg-128./255.)*2.;
    return b;
 }
 float neighbor(vec2 uv,vec2 world,vec2 delta,float h){
    // Mirror at solid banks (zero normal derivative).
    return wet(world+delta*4.2)?old(uv+delta).x:h;
 }
 void push(vec2 d,float r,float power,inout float h,inout float foam){
    float q=dot(d,d)/(r*r);
    if(q>9.)return;
    float bell=exp(-q);
    h+=power*(q-1.)*bell;
    foam+=abs(power)*bell*1.82;
 }
 void main(){
    vec2 p=centre+(uv0-.5)*4.2,uv=uv0+shift;
    vec2 heights=vec2(0.);
    float foam=0.,trail=0.;
    if(wet(p)){
       vec2 dx=vec2(pixel,0.),dz=dx.yx;
       vec4 h=old(uv);
       float l=neighbor(uv,p,-dx,h.x),r=neighbor(uv,p,dx,h.x);
       float b=neighbor(uv,p,-dz,h.x),f=neighbor(uv,p,dz,h.x);
       float lap=l+r+b+f-4.*h.x;
       float next=.986*(2.*h.x-h.y+.21*lap);
       float added=0.;
       for(int i=0;i<count;i++)push(p-hits[i].xy,hits[i].z,hits[i].w,next,added);
       for(int i=0;i<2;i++){
          vec4 jet=jets[i];
          if(jet.w>.0001){
             vec2 at=p-jet.xy;
             push(at,jet.z,jet.w,next,added);
             float q=dot(at,at)/(jet.z*jet.z);
             trail=max(trail,min(1.,jet.w*57.)*(1.-smoothstep(.48,8.37,q)));
          }
          vec4 foot=feet[i];
          vec2 d=p-foot.xy;
          float speed=length(foot.zw);
          if(speed>.0001&&dot(d,d)<.014){
             push(d,.038,speed*.046,next,added);
             push(d-.024*foot.zw,.029,-speed*.034,next,added);
          }
       }
       if(lane.w==0.){
          for(int i=0;i<4;i++){
             vec2 d=p-fish[i].xy;
             if(dot(d,d)<.019)push(d-.021*fish[i].zw,.032,.008,next,added);
          }
          push(p-vec2(20.2,-16.669),.051,.056*sin(clock*12.)+.024*cos(clock*21.),next,added);
       }
       float border=max(abs(uv0.x-.5),abs(uv0.y-.5));
       float fade=1.-smoothstep(.44,.5,border);
       vec2 drift=.29*vec2(l-r,b-f)+(lane.w>0.?.18*lane.xy:vec2(0.));
       // Carry the two crests away from the keel. Express the lateral
       // drift in world distance so a phone leaves the same width wake.
       vec2 follow=uv-drift*pixel;
       float force=jets[0].w+jets[1].w;
       if(force>.0001){
          vec2 right=jets[0].xy-jets[1].xy;
          right/=max(.12,length(right));
          float side=dot(p-.5*(jets[0].xy+jets[1].xy),right);
          follow-=right*clamp(side*8.,-1.,1.)*min(.00143,force*.042);
       }
       vec4 advected=old(follow);
       trail=max(trail,advected.a*.948-.005)*fade;
       foam=min(1.,max(advected.b*.945,smoothstep(.035,.22,abs(next-h.x))*.85+added))*fade;
       heights=vec2(clamp(next,-1.,1.),h.x)*fade;
    }
    if(encoded>.5)heights=clamp(vec2(128./255.)+.5*heights,0.,1.);
    gl_FragColor=vec4(heights,foam,trail);
 }`
export function waterField(gl,env,resize){
 const ctx=gl.getContext()
 const half=!!(ctx.getExtension('EXT_color_buffer_float')||ctx.getExtension('EXT_color_buffer_half_float'))
 const type=half?T.HalfFloatType:T.UnsignedByteType
 const make=()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 let read=make(),write=make(),n=0,active=-1,elapsed=0,previous=-Infinity,owner
 const vectors=size=>Array.from({length:size},()=>new T.Vector4(0,0,0,0))
 const uniforms={history:{value:null},centre:{value:new T.Vector2()},shift:{value:new T.Vector2()},
    pixel:{value:0},clock:{value:0},reset:{value:true},encoded:{value:+!half},
    lane:{value:new T.Vector4(0,0,0,0)},widthHalf:{value:0},hits:{value:vectors(rippleSlots)},count:{value:0},
    feet:{value:vectors(2)},fish:env.uSkim,jets:{value:vectors(2)}}
 const scene=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
 quad.frustumCulled=false;scene.add(quad)
 const window=new T.Vector4(0,0,0,0)
 Object.assign(env,{uFluidTex:{value:null},uFluidWindow:{value:window},uEncoded:uniforms.encoded,
    uUnderwaterTex:{value:null},uUnderwaterOn:{value:0},uScreenPixel:{value:new T.Vector2()}})
 function quality(q){
    const size=q.preset==='low'?128:q.preset==='medium'?192:256
    if(n===size)return
    n=size;active=-1;uniforms.pixel.value=1/n
    env.uFluidTex.value=null;window.w=0
    resize(read,n,n);resize(write,n,n)
 }
 function hit(e){
    const i=Math.min(uniforms.count.value,rippleSlots-1)
    uniforms.hits.value[i].set(e.x,e.z,.031+.024*e.strength+.04*e.landing,.29*e.strength)
    uniforms.count.value=i+1
 }
 const soles=[env.uLSole.value,env.uRSole.value]
 const oldFeet=[new T.Vector3(),new T.Vector3()]
 function update(cam,state,frustum,wake){
    let nearest=-1,best=Infinity,visible=false
    const w=state.traveller,wind=wake?.centre,at=w?.at||wind||cam.position
    for(let i=0;i<zones.length;i++){
       if(!frustum.intersectsBox(zones[i]))continue
       visible=true
       const d=zones[i].distanceToPoint(at)
       if(d<best){best=d;nearest=i}
    }
    const now=state.time??0
    if(state.clay||(w&&best>2.7)||nearest<0||zones[nearest].distanceToPoint(cam.position)>12){
       window.w=0;active=-1;uniforms.count.value=0
       return visible
    }
    const site=sites[nearest],axis=uniforms.lane.value
    if(site.H){
       axis.set(site.s,site.c,(site.start+site.end)/2,(site.end-site.start)/2+.0065)
       uniforms.widthHalf.value=site.w/2+.0145
    }else axis.w=site.path?-1:0
    if(wind)wake.overWater(uniforms.jets.value,site.y)
    else for(const jet of uniforms.jets.value)jet.w=0
    const target=w||wind&&best<2.6?at:site
    const x=Math.round(target.x*n/span)*span/n,z=Math.round(target.z*n/span)*span/n
    const reset=active!==nearest||owner!==w||now<previous||Math.max(Math.abs(x-window.x),Math.abs(z-window.y))>=span
    if(reset){
       elapsed=1/60;uniforms.clock.value=now-1/60
    }else elapsed=Math.min(2/60,elapsed+now-previous)
    previous=now;active=nearest;owner=w
    const steps=Math.min(2,Math.floor(elapsed*60+1e-7))
    if(!steps)return visible
    elapsed-=steps/60
    uniforms.centre.value.set(x,z)
    uniforms.shift.value.set((x-window.x)/span,(z-window.y)/span)
    uniforms.reset.value=reset
    for(let j=0;j<2;j++){
       const a=soles[j],last=oldFeet[j],foot=uniforms.feet.value[j]
       const wet=w&&!reset&&a.y<=site.y+.005&&a.y>=site.y-(site.path?.126:.058)
       const gain=wet?1/Math.max(.009*steps,Math.hypot(a.x-last.x,a.z-last.z)):0
       foot.set(a.x,a.z,(a.x-last.x)*gain,(a.z-last.z)*gain)
       last.copy(a)
    }
    for(let j=0;j<steps;j++){
       uniforms.clock.value+=1/60
       uniforms.history.value=read.texture
       gl.setRenderTarget(write);gl.render(scene,lens)
       const temp=read;read=write;write=temp
       uniforms.shift.value.set(0,0);uniforms.reset.value=false;uniforms.count.value=0
    }
    window.set(x,z,site.y,1/n)
    env.uFluidTex.value=read.texture
    return visible
 }
 return {type,quality,update,hit,compile:()=>gl.compile(scene,lens),get target(){return read}}
}
