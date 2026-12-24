import * as T from 'three'
import {unitM,groundM,shrine} from '../中轴.js'
import {pigments} from './林色.js'
import {meadowWindow} from './野花.js'
import {gateways,portalView,passage} from './门景.js'

const sunVector=new T.Vector3(-104,159,89).normalize()
const darkVector=new T.Vector3(-.23,.61,-.77).normalize()
function daylight(room,q,tex,env){
 const {scene}=room
 pigments(room,tex,env)
 room.heaven.material.uniforms.clock=env.uTime
 room.heaven.material.uniforms.hour=room.glass.material.uniforms.hour=env.uHour
 const sun=new T.DirectionalLight(0xfff3cf,2.63)
 const fill=new T.HemisphereLight(0xe5f7ff,0x9ab483,1.32)
 sun.target.position.set(...shrine(-18,3,76))
 sun.position.copy(sun.target.position).addScaledVector(sunVector,205)
 sun.castShadow=true
 sun.shadow.autoUpdate=false
 sun.shadow.mapSize.setScalar(Math.min(2048,q.keyShadow||1024))
 sun.shadow.normalBias=.051
 sun.shadow.bias=-.00023
 Object.assign(sun.shadow.camera,{left:-109,right:109,top:109,bottom:-109,near:7,far:445})
 sun.shadow.camera.updateProjectionMatrix()
 scene.fog=new T.FogExp2(0x76babc,.0043)
 scene.background=new T.Color(0x92cbe2)
 scene.add(sun,sun.target,fill)
 return {sun,fill,dusk:null,meadow:meadowWindow(room)}
}

// Reproject the existing per-character depth stamp onto the flagstones.
// This keeps a very short contact shadow even under the translucent roof.
function shade(env){
 const floor=new T.Mesh(new T.PlaneGeometry(.46,.46).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{depthMap:env.uStrideInk,transform:env.uStepMatrix,hero:env.uWalker,left:env.uLSole,right:env.uRSole},
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:`varying vec3 ground;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        ground=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`varying vec3 ground;
      uniform sampler2D depthMap;
      uniform mat4 transform;
      uniform vec3 left,right;
      uniform vec4 hero;
      void main(){
        vec3 s=(transform*vec4(ground,1.)).xyz;
        float shadow=0.;
        if(all(greaterThan(s,vec3(.0)))&&all(lessThan(s,vec3(1.)))){
           vec2 offset=vec2(.004,.0);
           for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
              float z=texture2D(depthMap,s.xy+float(i)*offset+float(j)*offset.yx).r;
              shadow+=smoothstep(.001,.013,s.z-z);
           }
        }
        float feet=min(length(ground-left),length(ground-right));
        float d=length(ground.xz-hero.xz);
        float opacity=(shadow*.034+.44*exp(-feet*feet*2120.)+.17*exp(-d*d*212.))*(1.-smoothstep(.143,.217,d));
        gl_FragColor=vec4(.006,.017,.023,opacity);
      }`
 }))
 floor.renderOrder=3
 return floor
}

export function interiorLight(gl,stage,travel,target,lens,tex,outer){
 const {wardrobe,cast,env}=stage
 const cam=new T.PerspectiveCamera()
 const door=gateways(gl,stage,target)
 const crossing=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const sole=shade(env)
 const shadows=footing(cast)
 cast.add(sole)
 sole.visible=false
 const post=new T.Scene()
 const sun=new T.Vector3()
 const world=new T.Matrix4(),eyeM=new T.Vector3()
 const air={value:0}
 const uniforms={sceneColor:{value:target.texture},level:{value:0},hour:env.uHour,
    transform:{value:world},viewer:{value:eyeM},depthMap:{value:target.depthTexture},density:{value:1},clock:air}
 const pane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 tex;
      uniform sampler2D sceneColor,depthMap;
      uniform float level,hour,clock,density;
      uniform mat4 transform;
      uniform vec3 viewer;
      // Project both ends of a view ray onto the earth along the sun.
      // Integrate a tapered cylinder only up to the nearest solid surface.
      // The bands are tied to the glass dome, so a turning head doesn't drag them.
      const vec2 sun=vec2(.654,-.56);
      float shaft(vec2 a,vec2 v,float v2,float reach,vec2 center,float radius){
         vec2 off=center-a;
         float u=clamp(dot(off,v)/v2,0.,1.);
         vec2 d=off-v*u;
         float h=dot(d,d)/(radius*radius);
         float body=max(.0,1.-h);
         return (body*body+.1*max(0.,1.-.14*h))*min(1.,reach/radius*.35)*smoothstep(.0,.13,u);
      }
      vec3 shafts(vec3 c){
         float depth=texture2D(depthMap,tex).r;
         vec4 m=transform*vec4(vec3(tex,depth)*2.-1.,1.);
         vec3 delta=m.xyz/m.w-viewer;
         float reach=min(length(delta),99.);
         vec3 b=viewer+normalize(delta)*reach;
         vec2 a=viewer.xz+viewer.y*sun;
         vec2 v=b.xz+b.y*sun-a;
         float v2=dot(v,v)+.0001;
         float t=clock*.37;
         float k=shaft(a,v,v2,reach,vec2(-17.,57.),4.8)*.57
            +shaft(a,v,v2,reach,vec2(-15.1,56.8),1.14)*.53
            +shaft(a,v,v2,reach,vec2(-13.3,56.6),.49)*.29
            +shaft(a,v,v2,reach,vec2(-26.8,64.1),1.5)*.4
            +shaft(a,v,v2,reach,vec2(-32.2,71.3),3.7)*.84
            +shaft(a,v,v2,reach,vec2(-35.,73.8),.84)*.49
            +shaft(a,v,v2,reach,vec2(-38.,76.8),1.47)*.41
            +shaft(a,v,v2,reach,vec2(-45.,86.6),6.4)*.61
            +shaft(a,v,v2,reach,vec2(-48.,89.2),1.14)*.48
            +shaft(a,v,v2,reach,vec2(-68.,98.),3.1)*.61;
         k*=smoothstep(2.,17.,reach)*(.91+.09*sin(t))*(1.-smoothstep(17.,44.,viewer.y));
         return c+mix(vec3(.168,.204,.15),vec3(.374,.213,.077),hour)*k*(1.-min(c,vec3(1.)));
      }
      void main(){
        vec3 c=texture2D(sceneColor,tex).rgb;
        if(level<1.5){
           c=sRGBTransferOETF(vec4(c,1.)).rgb;
           if(density>.0)c=shafts(c);
           c=mix(c,c*vec3(1.021,.912,.82),hour*.61);
        }
        vec2 q=tex-.5;
        float vignette=1.-dot(q,q)*.204;
        gl_FragColor=vec4(c*vignette,1.);
      }`
 }))
 pane.frustumCulled=false
 post.add(pane)
 return function inside(state,eye,q){
   const w=state.traveller,id=w?.nav?.room
   const fraction=passage(w)
   const overlap=fraction>0&&fraction<1
   outer.doorMix.value=0
   if(id!=='grove')wardrobe.accompany(null)
   door.reset()
   const other=overlap?(portalView(eye,'grove')||portalView(eye)):portalView(eye,id)
   if(!fraction&&!other)return false
   if(!id&&!travel.rooms.ready('grove')){
      travel.rooms.approach('grove')
      return false
   }
   const room=travel.rooms.get(id||'grove')
   const dark=id==='heart'
   travel.rooms.advance(state.dt||0)
   air.value=state.reduceMotion?0:env.uTime.value
   if(dark){
      room.kit.airTime.value=air.value
      room.kit.foot.value.copy(w.at).multiplyScalar(unitM)
      room.kit.foot.value.y-=groundM
      room.kit.foot.value.sub(room.kit.stone.uniforms.origin.value)
   }
   if(dark)room.scene.background??=new T.Color(0x06191e)
   const prior=gl.shadowMap.needsUpdate
   if(!dark){
     const light=room.light??=daylight(room,q,tex,{...env,uTime:air})
     if(light.dusk!==!!state.dusk){
        light.dusk=!!state.dusk
        light.sun.color.setHex(state.dusk?0xffbf76:0xfff3cf)
        light.fill.color.setHex(state.dusk?0xded8fa:0xe5f7ff)
        light.sun.intensity=state.dusk?2.29:2.63
        light.fill.intensity=state.dusk?1.09:1.32
        room.scene.fog.color.setHex(state.dusk?0xd7a18e:0x76babc)
        gl.shadowMap.needsUpdate=light.sun.shadow.needsUpdate=true
     }
   }
   // The two passes share a depth buffer. Scale both clipping planes and
   // the eye by exactly the same factor as the model, never the actor rig.
   eye.updateMatrixWorld()
   cam.copy(eye,false)
   cam.position.multiplyScalar(unitM);cam.position.y-=groundM
   cam.near*=unitM;cam.far*=unitM
   cam.updateProjectionMatrix()
   cam.updateMatrixWorld()
   if(!dark){
      room.light.meadow(cam.position)
      world.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
      eyeM.copy(cam.position)
      uniforms.density.value=target.depthTexture?1:0
   }
   if(other){
     door.look(room,other>0?cam:eye,other)
     gl.shadowMap.needsUpdate=prior
     if(!fraction)return false
   }
   const prev=gl.autoClear
   sun.copy(env.uSun.value)
   env.uSun.value.copy(dark?darkVector:sunVector)
   uniforms.level.value=env.uRoom.value=dark?2:1
   try{
      wardrobe.aboard(null)
      wardrobe.display(w,state.dt)
      if(!dark){
         wardrobe.accompany(travel.friend)
         shadows.place(w,travel.friend,room.guide.bones)
      }
      const at=w.poseAt||w.at
      const floor=w.nav.probe(at.x,at.z,at.y,.019,.083)
      sole.visible=Number.isFinite(floor)
      if(sole.visible)sole.position.set(at.x,floor+.0008,at.z)
      gl.setRenderTarget(target)
      gl.render(room.scene,cam)
      gl.autoClear=false
      gl.render(cast,eye)
      gl.autoClear=prev
      if(overlap){
         // The only extra colour buffer is needed during the shared
         // threshold. The main pass reuses the posed cast and its atlas.
         crossing.setSize(target.width,target.height)
         outer.doorMix.value=fraction
         outer.doorImage.value=crossing.texture
      }
      gl.setRenderTarget(overlap?crossing:null)
      gl.render(post,lens)
      if(overlap)gl.setRenderTarget(null)
   }finally{
      sole.visible=false
      shadows.hide()
      gl.autoClear=prev
      env.uSun.value.copy(sun)
      gl.shadowMap.needsUpdate=prior
      env.uRoom.value=0
   }
   return !overlap
 }
}

// Soft contact under the second actor and the much heavier guide. These
// three shadows move independently of the static canopy's depth map.
function footing(cast){
 const spots=new T.Group(),world=new T.Vector3()
 const paper=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const stain=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
   vertexShader:`varying vec2 st;
     void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;
     void main(){float r=dot(st,st);
       gl_FragColor=vec4(.003,.009,.021,.49*exp(-17.*r)+.13*exp(-37.*r));}`
 })
 const marks=Array.from({length:7},()=>{
   const o=new T.Mesh(paper,stain)
   o.renderOrder=3;spots.add(o);return o
 })
 cast.add(spots)
 spots.visible=false
 function place(hero,other,robot){
   for(const m of marks)m.visible=false
   let n=0
   function stamp(p,r,w,a=.38){
      const m=marks[n++]
      const y=hero.nav.probe(p.x,p.z,p.y,.016,.097)
      if(!Number.isFinite(y)||p.y-y>.039)return
      m.visible=true
      m.position.set(p.x,y+.0006,p.z);m.scale.set(r,1,w);m.rotation.y=a
   }
   if(other){
      for(const foot of other.feet)stamp(foot.mark,.042,.067,other.heading)
      stamp(other.at,.156,.136)
   }
   stamp(hero.at,.138,.143)
   robot.root.updateMatrixWorld(true)
   for(const o of [robot.root,robot['foot-1'],robot.foot1]){
      world.setFromMatrixPosition(o.matrixWorld);world.y+=groundM;world.divideScalar(unitM)
      const body=o===robot.root
      stamp(world,body?.34:.081,body?.32:.145,robot.root.rotation.y)
   }
   spots.visible=true
 }
 return {place,hide(){spots.visible=false}}
}
