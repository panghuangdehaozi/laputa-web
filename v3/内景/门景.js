import * as T from 'three'
import {nearLimit} from './造型.js'
import {portal,world,unitM,groundM,inPortal,gate,southMouth} from '../中轴.js'
import {spoke} from './地脉.js'

// The seven openings share one throat where the quay meets the nave.
// Enclose the full cross section, including both returns and the roof.
// Only a camera fully inside the nave can use the test.
const throat=new T.Box3(new T.Vector3(-4.46,1,-26.53),new T.Vector3(4.46,6.57,-26.12))
// Between that throat and the port the roof curves over all seven door
// reveals. Include both jambs and the full depth of each reveal. A side
// glance through even one opening must restore the whole exterior.
const mouths=Array.from({length:7},(_,i)=>{
 const a=(i-3)*spoke,s=Math.sin(a),c=Math.cos(a)
 const box=new T.Box3()
 for(const d of [29.61,31.71])for(const u of [-2.16,2.16]){
    box.expandByPoint(new T.Vector3(d*s+u*c,d<30?.7:8.91,-d*c+u*s))
 }
 return box
})
export function sheltered({x,y,z},bounds,arcade=false){
 if(y<=1.27||y>=5.83)return false
 if(Math.abs(x)<3.98&&z> -26.05&&z< -20.52&&!bounds.intersectsBox(throat))return true
 if(!arcade||z>=-19.9)return false
 const r=Math.hypot(x,z)
 const hall=Math.abs(x)<3.77&&z> -27.26&&z< -20.67
 const aisle=r>26.82&&r<29.23&&Math.abs(Math.atan2(x,-z))<.678
 if(!hall&&!aisle)return false
 for(const m of mouths)if(bounds.intersectsBox(m))return false
 return true
}

// The walker's shoulders take a few steps to pass the deep stone reveal.
// Keep the same lens and blend by position, including on a backward step.
// Stay inside the two recessed screens so neither clips the lead actor.
export function passage(w){
 if(!w)return 0
 const {x,y,z}=w.at,id=w.nav.room
 // Keep the actual ship and quay behind the visitors through the
 // seven arches. The change of light takes place inside the deep lintel.
 if(id==='heart'&&y>.18&&z< -17.5)return T.MathUtils.smoothstep(z,-21.68,-20.16)
 if(id==='heart'||!southMouth(x,y,z))return id?1:0
 const [u,d]=inPortal(x*unitM,z*unitM)
 if(Math.abs(u)>gate.width/2+.14)return id?1:0
 return T.MathUtils.smoothstep(d,-1.32,1.55)
}

const sx=Math.sin(gate.angle),sz=Math.cos(gate.angle)
const wall=new T.Frustum(),project=new T.Matrix4()
const opening=new T.Sphere(new T.Vector3(...world(portal(0,7.63,0))),.961)
// Keep sunlight from the bridge until the lintel passes overhead. Its
// footprint turns toward the high windows throughout the first arch bay.
export function hallLight(at){
 return T.MathUtils.smoothstep(inPortal(at.x*unitM,at.z*unitM)[1],-1.32,7.47)
}
export function portalView(cam,room){
 if(!cam.isPerspectiveCamera||room==='heart')return 0
 const p=cam.position
 if(Math.abs(p.x*unitM-gate.x)>37||Math.abs(p.y*unitM-groundM-6.7)>22)return 0
 const [u,d]=inPortal(p.x*unitM,p.z*unitM)
 if(room?(d>86||d< -1.38):(d< -103||d>1.64))return 0
 if(Math.abs(u)>6.1+Math.abs(d)*.75)return 0
 cam.updateMatrixWorld()
 const m=cam.matrixWorld.elements
 const facing=m[8]*sx+m[10]*sz
 if((room?-facing:facing)<-.12)return 0
 wall.setFromProjectionMatrix(project.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 if(!wall.intersectsSphere(opening))return 0
 return room?-1:1
}

// A projected opening sits behind each rebated jamb. The projection is
// the live eye, never the UV of a painting. Each destination contains
// only the other (hidden) opening, so the views cannot recurse.
// A view-dependent far LOD of the vault. Intersect the sight line
// with successive arches, not with the neighbouring tower. A cold
// worker and a far camera both use the same inexpensive fallback.
const vault=`
 uniform float distant;
 varying vec3 stone;
 vec3 vault(){
    vec2 along=vec2(${sx},${sz});
    vec2 across=vec2(along.y,-along.x);
    vec3 local=stone*${unitM}.0-vec3(${gate.x},${groundM},${gate.z});
    vec3 ray=stone-cameraPosition;
    vec2 start=vec2(dot(local.xz,across),local.y);
    vec2 stepRay=vec2(dot(ray.xz,across),ray.y)/max(.01,-dot(ray.xz,along));
    for(int i=0;i<10;i++){
       float d=float(i),fade=d*.111;
       vec2 q=start+(1.+6.2*d)*stepRay;
       float r=5.17-smoothstep(0.,3.,d);
       float shoulder=10.19-4.13*smoothstep(0.,2.,d)+.37*d;
       float edge=length(vec2(q.x,max(0.,q.y-shoulder)))-r;
       if(q.y<0.)return mix(vec3(.31,.30,.24),vec3(.56,.66,.45),fade);
       if(edge>0.){
          float arch=.101*(1.-smoothstep(0.,.49,edge));
          float lamp=smoothstep(1.12,1.31,q.y)*(1.-smoothstep(4.,5.9,q.y));
          float slot=1.-smoothstep(.29,.41,abs(edge-.77));
          return mix(vec3(.126,.177,.153),vec3(.24,.396,.33),fade)
             +arch+.042*lamp+.31*lamp*slot*step(2.,d);
       }
    }
    vec2 q=start+stepRay*63.;
    float crown=6.37+.78*sin(q.x*.98)-.35*cos(q.x*3.26)-.39*abs(q.x);
    float shade=smoothstep(crown-.37,crown+.16,q.y)+1.-smoothstep(.5,1.67,q.y);
    return mix(vec3(.399,.681,.64),vec3(.193,.376,.321),shade);
 }`
// The cut-down city pass omits the exterior sky compositor. Read its
// cloud paint only through the arch, in a fixed direction from the eye.
const clouds=`varying vec3 stone;
 uniform sampler2D aerial;
 uniform float hour,clock;
 vec3 horizon(){
   vec3 ray=normalize(stone-cameraPosition);
   vec2 sky=vec2(.244-.43*ray.x-.026*sin(.088*clock),.385+.79*ray.y);
   vec3 wash=texture2D(aerial,sky).rgb;
   float y=smoothstep(.04,.7,ray.y);
   vec3 blue=mix(vec3(.71,.904,.979),vec3(.055,.426,.691),y);
   vec3 dawn=mix(vec3(.376,.32,.581),vec3(1.,.745,.548),smoothstep(.35,.89,wash.r));
   dawn=mix(dawn,vec3(1.,.911,.719),smoothstep(.846,.986,wash.r));
   // Far inside the arcade keep detail in the pale cloud bank. The
   // foreground leaves, the city and the actual crossing stay untouched.
   vec3 skyLight=mix(mix(blue,wash,.76-.33*y),dawn,hour);
   float deep=smoothstep(8.,26.,distance(stone,cameraPosition));
   float pearl=smoothstep(.571,.917,min(skyLight.r,min(skyLight.g,skyLight.b)));
   return skyLight*(1.-vec3(.143,.105,.071)*deep*pearl);
 }`
function screen(parent,inner,texture,vistaBox,sky){
 const point=(x,y)=>{
   const p=portal(x,y,inner?-1.41:1.68)
   return inner?p:world(p)
 }
 const path=[point(-5.17,-.03),point(5.17,-.03)]
 for(let i=0;i<=32;i++){
   const a=i*Math.PI/32
   path.push(point(5.17*Math.cos(a),10.19+5.68*Math.sin(a)))
 }
 const g=new T.BufferGeometry().setFromPoints(path.map(p=>new T.Vector3(...p)))
 const index=[]
 for(let i=1;i<path.length-1;i++)index.push(0,i,i+1)
 g.setIndex(index)
 const mat=new T.ShaderMaterial({
   uniforms:{...sky,vista:{value:texture},vistaBox:{value:vistaBox},distant:{value:0}},side:T.DoubleSide,
   vertexShader:`varying vec4 clip;
     varying vec3 stone;
     void main(){stone=position;clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;}`,
   fragmentShader:`varying vec4 clip;
     ${inner?clouds:vault}
     uniform sampler2D vista;
     uniform vec4 vistaBox;
     void main(){
       ${inner?'':'if(distant>=1.){gl_FragColor=vec4(vault(),1.);return;}'}
       vec4 c=texture2D(vista,(clip.xy/clip.w*.5+.5-vistaBox.xy)/vistaBox.zw);
       // The city stores display colours, the woodland uses linear RGB.
       // Convert once as light crosses the door, in either direction.
       ${inner?'c=sRGBTransferEOTF(vec4(mix(horizon(),c.rgb,c.a),1.));':'c=sRGBTransferOETF(c);'}
       ${inner?'':'if(distant>0.)c.rgb=mix(c.rgb,vault(),distant);'}
       gl_FragColor=vec4(c.rgb,1.);
     }`
 })
 const mask=new T.Mesh(g,mat)
 mask.visible=false
 parent.add(mask)
 return mask
}
export function gateways(gl,stage,target,pick,sky){
 let outer,inner
 const map=new T.WebGLRenderTarget(4,4,{depthBuffer:true})
 const windowCamera=new T.PerspectiveCamera()
 const rect=new T.Vector4(),corner=new T.Vector3(),crop=new T.Matrix4()
 // Spend the same render target on the opening, not the whole screen.
 // Measure its actual rim in the destination's units, before oblique
 // clipping. Reproject through the identical sub-frustum at the jamb.
 function frameArch(mesh,outside){
    rect.set(0,0,1,1)
    let l=1,r=0,b=1,t=0
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++){
       corner.fromBufferAttribute(p,i)
       if(outside){corner.y+=groundM;corner.divideScalar(unitM)}
       else{corner.multiplyScalar(unitM);corner.y-=groundM}
       corner.applyMatrix4(windowCamera.matrixWorldInverse)
       if(corner.z>=-windowCamera.near)return
       corner.applyMatrix4(windowCamera.projectionMatrix)
       const x=corner.x*.5+.5,y=corner.y*.5+.5
       l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y)
    }
    if(l>=1||r<=0||b>=1||t<=0)return
    const clamp=T.MathUtils.clamp
    const w=clamp(Math.min(r,1)-Math.max(l,0)+.036,.19,1)
    const h=clamp(Math.min(t,1)-Math.max(b,0)+.036,.22,1)
    const x=clamp((Math.min(r,1)+Math.max(l,0)-w)*.5,0,1-w)
    const y=clamp((Math.min(t,1)+Math.max(b,0)-h)*.5,0,1-h)
    rect.set(x,y,w,h)
    crop.makeScale(1/w,1/h,1).setPosition((1-2*x-w)/w,(1-2*y-h)/h,0)
    windowCamera.projectionMatrix.premultiply(crop)
    windowCamera.projectionMatrixInverse.copy(windowCamera.projectionMatrix).invert()
 }
 const {scene,cast}=stage
 // The distant hall is already visible from the water garden. Link
 // its outer screen with the city's light count and offscreen colour
 // space before the first approach. The inner view still loads on demand.
 if(stage.screens){
    outer=screen(scene,false,map.texture,rect)
    const previous=gl.getRenderTarget()
    try{
       gl.setRenderTarget(target)
       gl.compile(outer,windowCamera,scene)
    }finally{gl.setRenderTarget(previous)}
 }
 function reset(){
   if(outer)outer.visible=false
   if(inner)inner.visible=false
 }
 function preview(cam){
   const p=cam.position
   if(!cam.isPerspectiveCamera||p.z*unitM<gate.z||Math.abs(p.x*unitM-gate.x)>92||
      p.z*unitM>gate.z+260||Math.abs(p.y*unitM-groundM)>73)return
   outer??=screen(scene,false,map.texture,rect)
   outer.visible=true
   outer.material.uniforms.distant.value=1
 }
 function frame(room){
   inner??=screen(room.scene,true,map.texture,rect,sky)
 }
 function look(room,from,dir,fade=0){
   const outside=dir<0
   outer??=screen(scene,false,map.texture,rect)
   frame(room)
   outer.material.uniforms.distant.value=outside?0:
      Math.max(fade,T.MathUtils.smoothstep(-inPortal(from.position.x,from.position.z)[1],83,103))
   const scale=Math.min(.68,896/Math.max(target.width,target.height))
   map.setSize(Math.max(16,Math.ceil(target.width*scale)),Math.max(16,Math.ceil(target.height*scale)))
   const active=gl.getRenderTarget(),shadow=gl.shadowMap.needsUpdate,visible=cast.visible
   try{
      cast.visible=false
      windowCamera.copy(from,false)
      // The only scenery through the exit is the south garden. Don't
      // pull the entire far side of the city into a second pass.
      if(outside){
         gl.shadowMap.needsUpdate=false
         windowCamera.far=45
         windowCamera.updateProjectionMatrix()
      }
      windowCamera.updateMatrixWorld()
      frameArch(outside?inner:outer,outside)
      if(outside){
         // A quick turn can put the eastern crossroads in the camera cone
         // but behind the threshold. Cull it before a material is compiled.
         nearLimit(windowCamera,sx,0,sz,-(sx*gate.x+sz*gate.z+1.41)/unitM)
         pick(windowCamera,true)
      }
      gl.setRenderTarget(map)
      gl.render(outside?scene:room.scene,windowCamera)
      const visibleDoor=outside?inner:outer
      visibleDoor.visible=true
   }finally{
      if(outside)pick(null)
      gl.setRenderTarget(active)
      cast.visible=visible
      gl.shadowMap.needsUpdate=shadow
   }
 }
 return {reset,look,preview,frame}
}
