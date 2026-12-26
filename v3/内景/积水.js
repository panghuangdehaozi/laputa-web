import * as T from 'three'
import {nearLimit} from './造型.js'
import {shrine,memorial,unitM,groundM} from '../中轴.js'
const {sin,cos,atan2,hypot,PI,min,abs}=Math
const ca=cos(memorial.angle),sa=sin(memorial.angle)
export const waterY=-.011
const center=new T.Vector3(...shrine(-.78,waterY,62.04))
const perimeter=112
const ripple=a=>.929+.109*cos(3*a-.7)+.053*sin(5*a+1.7)+.057*cos(9*a-.3)+.026*sin(19*a)+.012*cos(33*a)
export function bank(x,z){
 const u=x-center.x,v=z-center.z
 if(abs(u)>5.1||abs(v)>4.1)return 4
 const a=(u*ca-v*sa)/4.12,b=(u*sa+v*ca)/1.94
 return hypot(a,b)/ripple(atan2(b,a))
}

// Reflect the eye across a horizontal sheet and replace the near plane
// by its upper surface. Reflection and main pass agree exactly at a foot.
export function mirror(eye,cam,h,scale=1){
 if(eye.position.y<=h)return false
 cam.copy(eye,false)
 cam.position.y=2*h-eye.position.y
 cam.quaternion.x*=-1;cam.quaternion.z*=-1
 cam.updateMatrixWorld()
 // Allow for waves and the time between updates of the cached reflection.
 // Scale the lens shift too, keeping the two reflected feet registered.
 const p=cam.projectionMatrix.elements
 p[0]*=scale;p[5]*=scale;p[8]*=scale;p[9]*=scale
 return nearLimit(cam,0,1,0,-h)
}

function surface(){
 const p=[0,0,0],levels=[0],index=[],count=perimeter
 for(let j=0;j<3;j++){
    const stretch=[.79,.96,1][j]
    for(let k=0;k<count;k++){
       const a=2*PI*k/count,r=ripple(a)*stretch
       const u=4.12*r*cos(a),v=1.94*r*sin(a)
       p.push(u*ca+v*sa,0,v*ca-u*sa);levels.push(stretch)
       const i=j*count+k+1,b=j*count+(k+1)%count+1
       if(j)index.push(i-count,b,i,i-count,b-count,b)
       else index.push(0,b,i)
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('rad',new T.Float32BufferAttribute(levels,1))
 g.setIndex(index);g.computeBoundingSphere()
 return g
}

const vertexShader=`
 uniform mat4 mirrorVP;
 attribute float rad;
 varying float edge;
 varying vec4 clip;
 varying vec3 p;
 void main(){
   vec4 world=modelMatrix*vec4(position,1.);
   p=world.xyz;edge=rad;
   clip=mirrorVP*world;
   gl_Position=projectionMatrix*viewMatrix*world;
 }`
const fragmentShader=`
 varying vec3 p;
 varying float edge;
 varying vec4 clip;
 uniform sampler2D reflected,field,grain;
 uniform vec4 wakes[8];
 uniform float clock,amount,evening;
 void main(){
   vec2 v=p.xz*vec2(.18,.29);
   // Bend the front with the broad current. Short glints follow the
   // smaller ripples in the same sample, leaving a softer trailing arc.
   vec3 swell=texture2D(field,v+vec2(clock*.019,.0)).rgb-.5;
   vec2 breeze=swell.gb;
   float fleck=1.46*swell.g+.83*swell.b+.41*swell.r;
   float tick=clock*1.23;
   vec2 slope=breeze*.006+vec2(.0006,.0009)*sin(v.y*34.+tick+v.x*4.);
   float rim=.0,dip=.0;
   for(int i=0;i<8;i++){
     vec4 wave=wakes[i];
     float t=clock-wave.z;
     if(wave.w<=0.||t<0.||t>1.43)continue;
     vec2 offset=p.xz-wave.xy;
     float d=length(offset),h=d-.061-t*(1.37-.24*t);
     if(abs(h)>.52)continue;
     vec2 outward=offset/max(.043,d);
     h+=dot(outward,swell.rg)*(.038+.084*d)+.008*swell.b;
     float fade=wave.w*(1.-smoothstep(.0,1.43,t))*(1.-smoothstep(.75,.994,edge));
     float crest=exp(-39.*h*h)*fade*(1.-smoothstep(.038,.155,h));
     float phase=h*(43.-8.*t);
     slope+=outward*.0093*crest*sin(phase);
     float lit=dot(outward,vec2(-.88,.47))*.26+fleck;
     float peak=cos(phase);
     float tip=smoothstep(.34,.96,peak);
     rim+=crest*tip*(.186+1.09*smoothstep(-.15,.395,lit));
     dip+=crest*max(.0,-peak);
   }
   vec2 uv=clip.xy/max(.001,clip.w)*.5+.5+slope;
   float reflection=amount*smoothstep(.0,.055,min(min(uv.x,uv.y),1.-max(uv.x,uv.y)));
   vec3 scene=texture2D(reflected,clamp(uv,.001,.999)).rgb;
   vec3 eye=normalize(cameraPosition-p);
   float tilt=abs(eye.y);
   vec3 water=mix(vec3(.008,.091,.094),vec3(.064,.086,.076),evening);
   if(reflection<1.){
      // The light preset samples the existing bark and canopy pigments
      // in the reflected direction instead of projecting a second scene.
      vec3 ray=reflect(-eye,vec3(0.,1.,0.));
      vec3 site=p+ray*(6.2+1.8*ray.y);
      vec2 light=texture2D(field,site.xz*.073+slope*2.).gb;
      vec2 leaf=site.xz+vec2(.42,-.17)*site.y+1.73*light;
      float tree=texture2D(grain,leaf*vec2(.128,.098)+slope*3.).g;
      float streak=smoothstep(.061,.274,tree+.091*light.x)*(.36+.7*light.y);
      float high=smoothstep(.29,.84,ray.y+(light.x-.68)*.42);
      vec3 bark=mix(vec3(.016,.038,.043),vec3(.092,.166,.155),streak);
      vec3 upper=mix(vec3(.172,.392,.528),vec3(.39,.231,.079),evening);
      water=mix(water,mix(bark,upper,high),.64*(1.-reflection));
   }
   vec3 c=mix(water,scene*vec3(.61,1.14,1.32),reflection*(.923-.56*tilt));
   c+=vec3(.027,.047,.054)*(1.-tilt)+vec3(.011,.019,.012)*breeze.x;
   c*=1.-min(.32,dip*.24);
   c+=vec3(.139,.198,.184)*rim;
   float shore=smoothstep(.77,1.,edge);
   c*=1.-.63*shore;
   c+=smoothstep(.91,.977,edge)*vec3(.07,.091,.032)*max(0.,breeze.y+.21);
   c+=smoothstep(.6,.94,edge)*vec3(.089,.149,.16)*smoothstep(.17,.4,breeze.x+breeze.y);
   gl_FragColor=vec4(c,(1.-smoothstep(.957,1.,edge))*(1.-smoothstep(48.,67.,distance(p,cameraPosition))));
 }`

// Retain the contact history of each physical shoe when the leader
// changes. A foot must move or lift clear before it can strike again.
function footsteps(env,wakes){
 const shoes=[env.uLSole,env.uRSole,env.uCompanionL,env.uCompanionR]
 const last=shoes.map(()=>({time:-1,x:0,z:0,raised:true,high:0}))
 let start=0,previous=-1
 return (now,boy)=>{
    const rewind=now<previous
    previous=now
    if(rewind){
       for(const mark of wakes)mark.set(0,0,0,0)
       for(const q of last){q.raised=true;q.high=0;q.time=-1}
       start=0
    }
    if(now<=0)return
    for(let i=0;i<4;i++){
       const p=shoes[i]?.value,actor=i<2?env.uWalker:env.uCompanion
       if(!p||actor&&actor.value.w<.5)continue
       const q=last[boy?(i^2):i],x=p.x*unitM,z=p.z*unitM,y=p.y*unitM-groundM
       if(y>.047){
          if(y>.093)q.raised=true
          q.high=Math.max(q.high,y)
          continue
       }
       if(y<-.15||bank(x,z)>.985){q.high=0;continue}
       if(now-q.time<.157||!q.raised&&hypot(q.x-x,q.z-z)<.31)continue
       const strength=.78+.61*T.MathUtils.smoothstep(q.high,.083,.49)
       wakes[start++%wakes.length].set(x,z,now,strength)
       q.x=x;q.z=z;q.time=now;q.high=0;q.raised=false
    }
 }
}

// Cull against the projected shore, keeping the actual lens untouched.
// A different projection would make specular leaf edges and grazing
// reflections snap between neighbouring texels as the bounds changed.
function bankWindow(mesh,map){
 const edge=mesh.geometry.attributes.position,point=new T.Vector4()
 const vp=new T.Matrix4(),crop=new T.Matrix4()
 const views=[0,1].map(()=>({clip:new T.Matrix4(),bounds:new T.Frustum()}))
 const first=edge.count-perimeter
 return (mvp,cam,actors)=>{
    const w=map.width,h=map.height
    vp.multiplyMatrices(mvp,mesh.matrixWorld)
    let l=1,r=0,b=1,t=0
    cam.userData.windowClip=actors.userData.windowClip=null
    map.scissorTest=false
    for(let j=first;j<edge.count;j++){
       point.set(edge.getX(j),0,edge.getZ(j),1).applyMatrix4(vp)
       if(point.w<.001)return
       const x=.5+.5*point.x/point.w,y=.5+.5*point.y/point.w
       l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y)
    }
    // Eight wave slopes plus wind and bilinear filtering, including
    // waves that can begin before the cached map is refreshed.
    l=Math.max(0,Math.floor((l-.111)*w)-2);r=Math.min(w,Math.ceil((r+.111)*w)+2)
    b=Math.max(0,Math.floor((b-.111)*h)-2);t=Math.min(h,Math.ceil((t+.111)*h)+2)
    const dx=r-l,dy=t-b
    if(dx<2||dy<2||dx*dy>.94*w*h)return
    map.scissor.set(l,b,dx,dy)
    map.scissorTest=true
    crop.set(w/dx,0,0,(w-r-l)/dx,0,h/dy,0,(h-t-b)/dy,0,0,1,0,0,0,0,1)
    for(let i=0;i<2;i++){
       const c=i?actors:cam
       const {clip,bounds}=c.userData.windowClip=views[i]
       clip.multiplyMatrices(crop,c.projectionMatrix).multiply(c.matrixWorldInverse)
       bounds.setFromProjectionMatrix(clip)
    }
 }
}

export function rain(gl,room,cast,tex,env){
 const map=new T.WebGLRenderTarget(1,1),cam=new T.PerspectiveCamera(),actors=new T.PerspectiveCamera()
 const frustum=new T.Frustum(),vp=new T.Matrix4(),mvp=new T.Matrix4()
 const wakes=Array.from({length:8},()=>new T.Vector4(0,0,0,0))
 const step=footsteps(env,wakes)
 const uniforms={clock:env.uTime,field:{value:tex.field},grain:{value:tex.bark},evening:env.uHour,amount:{value:0},
    mirrorVP:{value:mvp},reflected:{value:map.texture},wakes:{value:wakes}}
 const mesh=new T.Mesh(surface(),new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }))
 mesh.position.copy(center)
 mesh.updateMatrixWorld()
 const restrict=bankWindow(mesh,map)
 const sheet=new T.Scene()
 sheet.add(mesh)
 gl.compile(sheet,cam)
 const origin=new T.Vector3(0,0,0),dir=new T.Vector3(),aim=new T.Vector3()
 const skip=[room.grass,room.tufts,room.ferns,...room.leaves.spray]
 const masks=new Array(skip.length)
 let time=-9,hour
 return (eye,player,q,boy)=>{
    const now=env.uTime.value,dist=eye.position.distanceTo(center)
    step(now,boy)
    if(dist>68||eye.position.y<waterY+.018||!frustum.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)).intersectsObject(mesh))return
    const amount=uniforms.amount
    amount.value=q.mirrorScale&&q.mirrorHz?(1-T.MathUtils.smoothstep(dist,21,36)):0
    if(amount.value){
       eye.getWorldDirection(aim)
       const h=Math.round(664*q.mirrorScale),w=Math.round(h*min(eye.aspect,2.3))
       if(now<time||now-time>=1/q.mirrorHz||hour!==env.uHour.value||dir.dot(aim)<.998||eye.position.distanceTo(origin)>.35||map.width!==w||map.height!==h){
          if(!mirror(eye,cam,waterY,.82)||!mirror(player,actors,(waterY+groundM)/unitM,.82))return
          time=now;hour=env.uHour.value;dir.copy(aim);origin.copy(eye.position)
          mvp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
          const output=gl.getRenderTarget()
          map.setSize(w,h)
          restrict(mvp,cam,actors)
          for(let i=0;i<skip.length;i++)masks[i]=skip[i].visible
          try{
             for(const o of skip)o.visible=false
             gl.setRenderTarget(map);gl.clear()
             gl.render(room.scene,cam)
             gl.render(cast,actors)
          }finally{
             for(let i=0;i<skip.length;i++)skip[i].visible=masks[i]
             gl.setRenderTarget(output)
          }
       }
    }
    gl.render(sheet,eye)
 }
}
