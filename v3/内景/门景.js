import * as T from 'three'
import {nearLimit} from './造型.js'
import {portal,world,unitM,groundM,inPortal,gate,southMouth} from '../中轴.js'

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
 if(Math.abs(u)>2.48)return id?1:0
 return T.MathUtils.smoothstep(d,-1.32,1.55)
}

const sx=Math.sin(gate.angle),sz=Math.cos(gate.angle)
const wall=new T.Frustum(),project=new T.Matrix4()
const opening=new T.Sphere(new T.Vector3(...world(portal(0,4.8,0))),.586)
export function portalView(cam,room){
 if(!cam.isPerspectiveCamera||room==='heart')return 0
 const p=cam.position
 if(Math.abs(p.x*unitM-gate.x)>37||Math.abs(p.y*unitM-groundM-3.7)>17)return 0
 const [u,d]=inPortal(p.x*unitM,p.z*unitM)
 if(room?(d>61||d< -1.38):(d< -51||d>1.64))return 0
 if(Math.abs(u)>4+Math.abs(d)*.75)return 0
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
function screen(parent,inner,texture){
 const point=(x,y)=>{
   const p=portal(x,y,inner?-1.41:1.68)
   return inner?p:world(p)
 }
 const path=[point(-2.51,-.03),point(2.51,-.03)]
 for(let i=0;i<=32;i++){
   const a=i*Math.PI/32
   path.push(point(2.51*Math.cos(a),7.45+2.66*Math.sin(a)))
 }
 const g=new T.BufferGeometry().setFromPoints(path.map(p=>new T.Vector3(...p)))
 const index=[]
 for(let i=1;i<path.length-1;i++)index.push(0,i,i+1)
 g.setIndex(index)
 const mat=new T.ShaderMaterial({
   uniforms:{vista:{value:texture}},side:T.DoubleSide,
   vertexShader:`varying vec4 clip;
     void main(){clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;}`,
   fragmentShader:`varying vec4 clip;
     uniform sampler2D vista;
     void main(){
       vec4 c=texture2D(vista,clip.xy/clip.w*.5+.5);
       // The city stores display colours, the woodland uses linear RGB.
       // Convert once as light crosses the door, in either direction.
       ${inner?'c=sRGBTransferEOTF(vec4(mix(vec3(.43,.714,.866),c.rgb,c.a),1.));':'c=sRGBTransferOETF(c);'}
       gl_FragColor=vec4(c.rgb,1.);
     }`
 })
 const mask=new T.Mesh(g,mat)
 mask.visible=false
 parent.add(mask)
 return mask
}
export function gateways(gl,stage,target,pick){
 let outer,inner
 const map=new T.WebGLRenderTarget(4,4,{depthBuffer:true})
 const windowCamera=new T.PerspectiveCamera()
 const {scene,cast}=stage
 function reset(){
   if(outer)outer.visible=false
   if(inner)inner.visible=false
 }
 function look(room,from,dir){
   const outside=dir<0
   if(!outer){
     outer=screen(scene,false,map.texture)
     inner=screen(room.scene,true,map.texture)
   }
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
 return {reset,look}
}
