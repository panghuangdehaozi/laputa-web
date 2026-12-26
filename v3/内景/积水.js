import * as T from 'three'
import {nearLimit} from './造型.js'
import {shrine,memorial,unitM,groundM} from '../中轴.js'
const {sin,cos,atan2,hypot,PI,min,abs}=Math
const ca=cos(memorial.angle),sa=sin(memorial.angle)
export const waterY=-.011
const center=new T.Vector3(...shrine(-.78,waterY,62.04))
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
 const p=[0,0,0],levels=[0],index=[],count=112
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
 uniform vec4 wakes[4];
 uniform float clock,amount,evening;
 void main(){
   vec2 v=p.xz*vec2(.18,.29);
   vec2 breeze=texture2D(field,v+vec2(clock*.019,.0)).gb-.5;
   float tick=clock*1.23;
   vec2 slope=breeze*.006+vec2(.0006,.0009)*sin(v.y*34.+tick+v.x*4.);
   float rim=.0;
   for(int i=0;i<4;i++){
     vec4 wave=wakes[i];
     float t=clock-wave.z;
     vec2 offset=p.xz-wave.xy;
     float d=length(offset),h=d-t*1.21;
     float fade=wave.w*(1.-smoothstep(.0,1.53,t))*step(.0,t);
     float crest=exp(-26.*h*h)*fade;
     slope+=offset/max(.15,d)*.009*crest*sin(h*39.);
     rim+=crest*max(.0,cos(h*39.));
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
   c+=vec3(.1,.137,.146)*rim;
   float shore=smoothstep(.77,1.,edge);
   c*=1.-.63*shore;
   c+=smoothstep(.91,.977,edge)*vec3(.07,.091,.032)*max(0.,breeze.y+.21);
   c+=smoothstep(.6,.94,edge)*vec3(.089,.149,.16)*smoothstep(.17,.4,breeze.x+breeze.y);
   gl_FragColor=vec4(c,(1.-smoothstep(.957,1.,edge))*(1.-smoothstep(48.,67.,distance(p,cameraPosition))));
 }`

export function rain(gl,room,cast,tex,env){
 const map=new T.WebGLRenderTarget(1,1),cam=new T.PerspectiveCamera(),actors=new T.PerspectiveCamera()
 const frustum=new T.Frustum(),vp=new T.Matrix4(),mvp=new T.Matrix4()
 const wakes=Array.from({length:4},()=>new T.Vector4(0,0,0,0))
 const uniforms={clock:env.uTime,field:{value:tex.field},grain:{value:tex.bark},evening:env.uHour,amount:{value:0},
    mirrorVP:{value:mvp},reflected:{value:map.texture},wakes:{value:wakes}}
 const mesh=new T.Mesh(surface(),new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }))
 mesh.position.copy(center)
 mesh.updateMatrixWorld()
 const sheet=new T.Scene()
 sheet.add(mesh)
 gl.compile(sheet,cam)
 const soles=[env.uLSole,env.uRSole].map(a=>({point:a.value,last:new T.Vector3(Infinity,Infinity,-1)}))
 const origin=new T.Vector3(0,0,0),dir=new T.Vector3(),aim=new T.Vector3()
 const skip=[room.grass,room.tufts,room.ferns,...room.leaves.spray]
 const masks=new Array(skip.length)
 let time=-9,idx=0
 return (eye,player,q)=>{
    const now=env.uTime.value,dist=eye.position.distanceTo(center)
    if(dist>68||eye.position.y<waterY+.018||!frustum.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)).intersectsObject(mesh))return
    for(const {point:p,last} of soles){
       const x=p.x*unitM,z=p.z*unitM
       if(p.y*unitM-groundM>.047||bank(x,z)>.985||now-last.z<.23||hypot(last.x-x,last.y-z)<.31)continue
       last.set(x,z,now)
       if(now>0)wakes[idx++%4].set(x,z,now,1)
    }
    const amount=uniforms.amount
    amount.value=q.mirrorScale&&q.mirrorHz?(1-T.MathUtils.smoothstep(dist,21,36)):0
    if(amount.value){
       eye.getWorldDirection(aim)
       const h=Math.round(664*q.mirrorScale),w=Math.round(h*min(eye.aspect,2.3))
       if(abs(now-time)>=1/q.mirrorHz||dir.dot(aim)<.998||eye.position.distanceTo(origin)>.35||map.width!==w||map.height!==h){
          if(!mirror(eye,cam,waterY,.82)||!mirror(player,actors,(waterY+groundM)/unitM,.82))return
          time=now;dir.copy(aim);origin.copy(eye.position)
          mvp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
          const output=gl.getRenderTarget()
          map.setSize(w,h)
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
