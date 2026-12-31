import * as T from 'three'
import {setSoles} from './着地.js'
import {quayView} from './远港.js'
import {palaceView} from './深宫.js'
import {unitM,groundM,shrine} from '../中轴.js'
import {pigments} from './林色.js'
import {meadowWindow} from './野花.js'
import {gateways,portalView,passage,hallLight} from './门景.js'
import {rain} from './积水.js'
import {butterflies} from './花间.js'
import {pollen} from './浮尘.js'
import {wildflowers} from './花事.js'
import {treetop} from './树梢.js'
import {glowworms} from '../雨幕.js'
import {programs,settle} from '../../v2/预热.js'

const sunVector=new T.Vector3(-104,100,23).normalize()
const darkVector=new T.Vector3(-.23,.61,-.77).normalize()
const gold=new T.Color(0xffbf76),silver=new T.Color(0xbad5ff)
const reflected=new T.Color(0xffbd83)
const warmFill=new T.Color(0xffdfcd),haze=new T.Color(0xd7a18e)
function daylight(room,q,tex,env){
 const {scene}=room
 pigments(room,tex,env)
 room.heaven.material.uniforms.clock=env.uTime
 Object.assign(room.heaven.material.uniforms,{field:{value:tex.field},uSeason:env.uSeason,uSkyTime:env.uSkyTime,uBow:{value:0}})
 Object.assign(room.glass.material.uniforms,{uSeason:env.uSeason,uSkyTime:env.uSkyTime})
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
 scene.fog=new T.FogExp2(0x68b8b3,.00339)
 scene.background=new T.Color(0x92cbe2)
 const life=butterflies(room.flowers,room.roost)
 scene.add(sun,sun.target,fill,life.flock)
 pollen(scene,env.uTime)
 return {sun,fill,dusk:null,life,meadow:meadowWindow(room),swarm:glowworms(scene,env,true),visitors:treetop(room),garden:wildflowers(room)}
}

// Both render passes use one set of silhouettes on the shared threshold.
// Interpolate the projected tip on the floor, not an on/off change of sun.
export function doorwayLight(ray,dark,fraction){
 const end=dark?darkVector:sunVector
 if(fraction>=1)return ray.copy(end)
 if(fraction<=0)return ray
 const k=fraction*Math.max(.08,ray.y)
 return ray.lerp(end,k/(k+(1-fraction)*end.y)).normalize()
}

// Reproject the existing per-character depth stamp onto the flagstones.
// This keeps a very short contact shadow even under the translucent roof.
function shade(env,mate=false){
 const floor=new T.Mesh(new T.PlaneGeometry(.46,.46).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{leftAxis:{value:new T.Vector4()},rightAxis:{value:new T.Vector4()},
        depthMap:env.uStrideInk,transform:mate?env.uMateMatrix:env.uStepMatrix,tile:{value:+mate},
        hero:mate?env.uCompanion:env.uWalker,left:mate?env.uCompanionL:env.uLSole,right:mate?env.uCompanionR:env.uRSole},
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:`varying vec3 ground;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        ground=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`varying vec3 ground;
      uniform sampler2D depthMap;
      uniform float tile;
      uniform mat4 transform;
      uniform vec3 left,right;
      uniform vec4 hero,leftAxis,rightAxis;
      // A soft penumbra follows the ankle, while the contact core
      // rolls from heel to toe. Both leave the floor with the shoe.
      float boot(vec3 q,vec4 axis){
         // The heel breast and the ball of the foot are the two
         // low points of the outsole. Follow their heights on the
         // actual shoe axis, leaving the raised arch a little light.
         float along=dot(q,axis.xyz),span=axis.w;
         vec3 heel=q+axis.xyz*span*1.19;
         vec3 ball=q-axis.xyz*clamp(along,.72*span,1.29*span);
         // Widen the contact over the flagstone, while keeping the
         // falloff steeper in height. A lifting heel loses its shadow
         // independently of the planted ball on the same shoe.
         float support=min(1.17*dot(heel,heel)+1.72*heel.y*heel.y,
                           dot(ball,ball)+1.72*ball.y*ball.y);
         float pad=exp(-.78*support/(span*span));
         vec3 soft=q-axis.xyz*clamp(along,-span,span);
         return .236*exp(-dot(soft,soft)*9100.)+.755*pad;
      }
      void main(){
        vec3 s=(transform*vec4(ground,1.)).xyz;
        float shadow=0.;
        if(all(greaterThan(s,vec3(.0)))&&all(lessThan(s,vec3(1.)))){
           vec2 offset=vec2(.004,.0);
           for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
              vec2 tap=s.xy+float(i)*offset+float(j)*offset.yx;
              float z=texture2D(depthMap,vec2(.5*(tile+clamp(tap.x,.002,.998)),tap.y)).r;
              shadow+=smoothstep(.001,.013,s.z-z);
           }
        }
        float feet=max(boot(ground-left,leftAxis),boot(ground-right,rightAxis));
        float d=length(ground.xz-hero.xz);
        // Composite over the cast shadow instead of saturating it.
        // Preserve the two separate contact lobes even inside its umbra.
        // Let the cast silhouette bridge the feet without laying
        // a second dark oval between a planted sole and a lifted toe.
        float shade=shadow*.038+.049*exp(-d*d*356.);
        float opacity=(shade+(1.-shade)*feet)*(1.-smoothstep(.168,.227,d));
        gl_FragColor=vec4(.006,.017,.023,opacity);
      }`
 }))
 floor.renderOrder=3
 return floor
}

export function interiorLight(gl,stage,travel,target,lens,tex,outer,pick,street,city,harbour,showPlane,quality){
 const {wardrobe,cast,env}=stage
 const cam=new T.PerspectiveCamera()
 const air={value:0}
 const door=gateways(gl,stage,target,pick,{aerial:{value:tex.aerial},hour:env.uHour,clock:air})
 const crossing=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const sole=shade(env),mate=shade(env,true)
 const shadows=footing(cast)
 cast.add(sole,mate)
 sole.visible=mate.visible=false
 const axis=new T.Vector3()
 function shoeAxis(walker,side,out){
    const {link,root}=walker.actor
    axis.setFromMatrixColumn(link['shoe'+side].matrixWorld,2).transformDirection(root.matrixWorld)
    out.set(axis.x,axis.y,axis.z,walker.boy?.0062:.0046)
 }
 function stepShadow(screen,walker,nav){
    if(!walker)return
    const at=walker.poseAt||walker.at
    const floor=nav.probe(at.x,at.z,at.y,.019,.083)
    screen.visible=Number.isFinite(floor)
    if(screen.visible){
       screen.position.set(at.x,floor+.0008,at.z)
       shoeAxis(walker,-1,screen.material.uniforms.leftAxis.value)
       shoeAxis(walker,1,screen.material.uniforms.rightAxis.value)
    }
 }
 const post=new T.Scene()
 const sun=new T.Vector3()
 const world=new T.Matrix4(),eyeM=new T.Vector3()
 const uniforms={sceneColor:{value:target.texture},level:{value:0},hour:env.uHour,uSeason:env.uSeason,
    transform:{value:world},viewer:{value:eyeM},depthMap:{value:target.depthTexture},density:{value:1},clock:air}
 const pane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 tex;
      uniform sampler2D sceneColor,depthMap;
      uniform float level,hour,clock,density;
      uniform vec4 uSeason;
      uniform mat4 transform;
      uniform vec3 viewer;
      // Project both ends of a view ray onto the earth along the sun.
      // Integrate a tapered cylinder only up to the nearest solid surface.
      // The bands are tied to the glass dome, so a turning head doesn't drag them.
      float tipHeight;
      const vec2 sun=vec2(1.04,-.23);
      // All rays are fixed to small gaps in the canopy. Intersect each
      // shaft with the finite visible ray. An oblique view shortens the
      // illuminated length and the light ends cleanly on the first surface.
      float shaft(vec2 a,vec2 v,float v2,float reach,vec2 center,float r){
         vec2 off=center-a;
         float u=dot(off,v)/v2;
         vec2 d=off-v*u;
         float h=dot(d,d)/(r*r);
         float span=sqrt(v2)/r;
         float along=smoothstep(-.65,.83,u*span)*smoothstep(-.67,.89,(1.-u)*span);
         float rise=clamp(u,0.,1.)*reach;
         float height=mix(viewer.y,tipHeight,clamp(u,0.,1.));
         float filament=1.-smoothstep(.0,.038,h);
         float solid=.86*(1.-smoothstep(.0,1.,h))+.61*filament;
         float haze=.154*(1.-smoothstep(.0,6.7,h));
         float falloff=smoothstep(-.68,r+.6,height)*(1.-smoothstep(38.,75.,height));
         return (solid+haze)*along*falloff*smoothstep(1.3,8.1,rise)*smoothstep(.24,.81,sqrt(v2)/reach);
      }
      vec3 shafts(vec3 c){
         float depth=texture2D(depthMap,tex).r;
         vec4 m=transform*vec4(vec3(tex,depth)*2.-1.,1.);
         vec3 delta=m.xyz/m.w-viewer;
         float reach=clamp(length(delta),.01,117.);
         vec3 b=viewer+normalize(delta)*reach;
         tipHeight=b.y;
         vec2 a=viewer.xz+viewer.y*sun;
         vec2 v=b.xz+b.y*sun-a;
         float v2=dot(v,v)+.0001,t=clock*.37;
         float k=shaft(a,v,v2,reach,vec2(-7.1,53.9),3.82)*.36
            +shaft(a,v,v2,reach,vec2(-9.15,55.05),.39)*.31
            +shaft(a,v,v2,reach,vec2(-9.4,55.87),.22)*.27
            +shaft(a,v,v2,reach,vec2(-20.8,65.1),2.73)*.47
            +shaft(a,v,v2,reach,vec2(-22.6,66.47),.76)*.42
            +shaft(a,v,v2,reach,vec2(-28.8,70.1),.29)*.32
            +shaft(a,v,v2,reach,vec2(-31.9,63.7),1.26)*.6
            +shaft(a,v,v2,reach,vec2(-32.4,64.35),.26)*.39
            +shaft(a,v,v2,reach,vec2(-40.8,76.3),6.36)*.44
            +shaft(a,v,v2,reach,vec2(-36.7,75.1),1.13)*.43
            +shaft(a,v,v2,reach,vec2(-41.3,77.),.49)*.32
            +shaft(a,v,v2,reach,vec2(-51.,89.2),2.3)*.32
            +shaft(a,v,v2,reach,vec2(-60.,99.),4.7)*.45;
         k*=(.94+.06*sin(t))*(1.-smoothstep(17.,44.,viewer.y));
         vec3 swatch=mix(vec3(.227,.29,.191),vec3(.371,.23,.091),hour);
         return c+swatch*(1.-exp(-k))*(1.-min(c,vec3(1.)));
      }
      // Limit the final ink filter to high-contrast steps in the grove.
      // Average along the edge, preserving thin strokes across it. No
      // extra framebuffer, history or resampling on the quiet stone.
      vec3 softenInk(vec3 c){
         const vec3 luma=vec3(.246,.65,.104);
         float value=dot(c,luma);
         vec2 slope=vec2(dFdx(value),dFdy(value));
         float contrast=dot(slope,slope);
         if(contrast<.0025)return c;
         vec2 pixel=1./vec2(textureSize(sceneColor,0));
         vec2 tangent=vec2(-slope.y,slope.x)*inversesqrt(contrast);
         vec2 delta=pixel*tangent*.77;
         vec3 a=textureLod(sceneColor,tex+delta,0.).rgb;
         vec3 b=textureLod(sceneColor,tex-delta,0.).rgb;
         // A one-pixel catchlight is an extremum, not a stair.
         float da=dot(a,luma)-value,db=dot(b,luma)-value;
         float preserve=1.-smoothstep(.001,.019,da*db);
         float weight=.73*smoothstep(.0025,.037,contrast)*preserve;
         return mix(c,.5*(a+b),weight);
      }
      void main(){
        vec3 c=texture2D(sceneColor,tex).rgb;
        if(level<1.5){
           c=sRGBTransferOETF(vec4(softenInk(c),1.)).rgb;
           if(density>.0&&uSeason.x<.99)c=mix(c,shafts(c),1.-max(uSeason.x,uSeason.y));
           c=mix(c,c*vec3(1.021,.912,.82),hour*.61);
           c=mix(c,c*vec3(.782,.856,.915)+vec3(.016,.036,.064),uSeason.y);
           float lamp=smoothstep(.66,.93,c.g)*smoothstep(.38,.57,c.g-c.b);
           float dew=smoothstep(.73,.971,c.b)*smoothstep(.67,.94,c.g);
           c=mix(c,c*vec3(.303,.476,.713)+vec3(.011,.032,.086)+dew*vec3(.19,.193,.17),uSeason.x*(1.-lamp));
        }
        vec2 q=tex-.5;
        float vignette=1.-dot(q,q)*.204;
        gl_FragColor=vec4(c*vignette,1.);
      }`
 }))
 pane.frustumCulled=false
 post.add(pane)
 // The door blends through an offscreen texture and then presents to
 // the canvas. Start both programs before the visitor reaches the sill.
 // The air view of the water court may be needed on the first step out.
 let warm=false,heart=false,veil=0,arcade,quay,facade
 const pending=[]
 function facadeOf(room){
    // The interior is in metres. Keep one transform for the exterior
    // view, sharing all the gallery buffers and programs with the room.
    arcade=new T.Group()
    arcade.scale.setScalar(1/unitM);arcade.position.y=groundM/unitM
    facade=room.palace.clone(false)
    for(const {item,name,wall} of room.courses){
       if(wall!==2&&(name.startsWith('港内回廊')||name.startsWith('沉降长阶')))facade.add(item.clone())
    }
    facade.add(room.sunDust.clone())
    arcade.add(facade)
    arcade.visible=false
 }
 function northernGallery(state,eye,fraction){
    const p=eye.position
    const north=fraction<1&&p.y>-.65&&p.z< -16.6
    const close=north&&p.y<12.5&&Math.abs(p.x)<29
    if(!heart){
       const inbound=state.pilot&&north&&p.y<19&&p.z> -76&&Math.abs(p.x)<36
       if(close||inbound)travel.rooms.approach('heart')
       return
    }
    const w=state.traveller||state.pilot||state.observer
    // The intact exterior masks the entrance until its replacement can
    // draw without a synchronous shader link. Once installed, later
    // compilation for the grove must never close an open passage.
    const near=close&&(!pending.length||!!arcade.parent||w?.nav.room==='heart')
    const room=travel.rooms.get('heart')
    if(near&&!arcade.parent)stage.scene.add(arcade)
    arcade.visible=near
    env.uArcade.value=+near
    if(w?.nav.room==='heart'){
       if(fraction>0){
          quay??=quayView(room,city,harbour,env.uHour)
          quay(eye)
       }
       // The wheel opens on approach from either side of the old seal.
       const distance=p=>Math.hypot(p.at.x,p.at.y+11.92,p.at.z-10.79)
       const r=Math.min(distance(w),!state.observer&&travel.friend?distance(travel.friend):Infinity)
       room.seal.position.y=13.76*(1-T.MathUtils.smoothstep(r,.53,2.35))
    }
    if(near||fraction>0&&w?.nav.room==='heart')room.updatePalace(state,state.traveller&&travel.friend,tex.tile,room.kit.active.value,eye.position,facade)
 }
 // The room workers finish well before most travellers reach a doorway.
 // Link against the actual lights as soon as they arrive, independently
 // of which door is visible. Never build either room on a distant orbit.
 function prepare(eye,q){
   const previous=gl.getRenderTarget(),start=gl.info.programs.length
   try{
      gl.setRenderTarget(target)
      if(!warm&&travel.rooms.ready('grove')){
         warm=true
         const room=travel.rooms.get('grove')
         const light=room.light??=daylight(room,q,tex,{...env,uTime:air})
         door.frame(room)
         light.rain??=rain(gl,room,cast,tex,{...env,uTime:air})
         if(!stage.screens)street.compile()
         // Only the two indoor contact stamps need a new program. The
         // travellers are still outside, using the city's lighting.
         gl.compile(sole,eye,cast)
         gl.compile(shadows.spots,eye,cast)
         gl.compile(room.scene,eye)
         // All three resting guards share one skinned depth program.
         // The shadow camera sees neither fog nor the water clip plane.
         const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
         for(const {rig} of room.sleepers)rig.customDepthMaterial=depth
         const {scene}=room,fog=scene.fog,planes=gl.clippingPlanes,blank=new T.Scene()
         try{
            scene.fog=null
            gl.setRenderTarget(crossing)
            gl.clippingPlanes=[]
            gl.render(blank,eye)
            gl.compile(new T.SkinnedMesh(room.guide.rig.geometry,depth),eye,scene)
         }finally{
            scene.fog=fog
            gl.clippingPlanes=planes
            gl.render(blank,eye)
            gl.setRenderTarget(target)
         }
      }
      if(!heart&&travel.rooms.ready('heart')){
         heart=true
         const room=travel.rooms.get('heart')
         // The outer arcade and the inner hall share materials but use
         // different shadow defines. Start both variants on the worker's
         // return. No hidden triangle is drawn on the approach to port.
         facadeOf(room)
         gl.compile(arcade,eye,stage.scene)
         gl.compile(room.coinPass,eye,stage.scene)
         gl.compile(room.scene,eye)
         gl.compile(room.coinPass,eye,room.scene)
      }
      gl.compile(post,lens)
      gl.setRenderTarget(null)
      gl.compile(post,lens)
      pending.push(...programs(gl,start))
   }finally{gl.setRenderTarget(previous)}
 }
 // Map travel can arrive beside this opening with its geometry available
 // but materials still compiling. The driver can link behind the current
 // view. Ordinary walks continue using the existing non-blocking preview.
 travel.rooms.primed=id=>(id==='grove'?warm:heart)&&!pending.length
 // The grove sun never moves and only the static trees and resting
 // guards cast into this map. Let their first depth pass run between
 // underwater views, without replacing the active colour target.
 travel.rooms.primeShade=()=>{
   if(!warm||!gl.shadowMap.enabled||gl.getContext().isContextLost())return
   const room=travel.rooms.get('grove'),lamp=room.light.sun
   if(lamp.shadow.map)return
   const prior=gl.shadowMap.needsUpdate,previous=gl.getRenderTarget()
   const far=new T.PerspectiveCamera(8,1,.1,.2)
   far.position.y=4000
   try{
     gl.setRenderTarget(crossing)
     gl.shadowMap.needsUpdate=lamp.shadow.needsUpdate=true
     gl.render(room.scene,far)
   }finally{
     gl.shadowMap.needsUpdate=prior
     gl.setRenderTarget(previous)
   }
 }
 travel.rooms.primeGrove=active=>travel.rooms.primeView('grove',active)
 travel.rooms.primeView=async (id,active)=>{
   if(!active())return
   if(id==='grove'?!warm:!heart)prepare(cam,quality()||{})
   const end=performance.now()+1800
   while(active()&&pending.length&&performance.now()<end&&!gl.getContext().isContextLost()){
      settle(pending)
      if(pending.length)await new Promise(done=>setTimeout(done,8))
   }
   if(active()&&!pending.length)veil=0
 }
 return function inside(state,eye,q){
   const w=state.traveller||state.pilot||state.observer,id=w?.nav?.room
   if(state.observer)w.at.copy(eye.position)
   const fraction=passage(w)
   if(!warm&&travel.rooms.ready('grove')||!heart&&travel.rooms.ready('heart'))prepare(eye,q)
   if(pending.length)settle(pending)
   northernGallery(state,eye,fraction)
   const overlap=fraction>0&&fraction<1
   outer.doorMix.value=0
   door.reset()
   const other=overlap?(portalView(eye,'grove')||portalView(eye)):portalView(eye,id)
   if(!fraction&&!other){if(!id)door.preview(eye);return false}
   if(!id&&(!warm||pending.length&&!fraction)){
      door.preview(eye)
      if(!warm)travel.rooms.approach('grove')
      veil=1
      return false
   }
   const room=travel.rooms.get(id||'grove')
   const dark=id==='heart'
   veil=id||fraction||state.reduceMotion?0:Math.max(0,veil-(state.dt||0)*3.2)

   travel.rooms.advance(state.dt||0)
   air.value=state.reduceMotion?0:env.uTime.value
   if(dark){
      room.kit.airTime.value=air.value
      const paper=room.kit.stone.uniforms
      paper.barkAtlas.value=tex.bark
      paper.stoneAtlas.value=tex.tile
      paper.printed.value=1
      const relief=paper.slab.value
      env.uWriting.value.set(relief.x/unitM,(relief.y+groundM+paper.origin.value.y)/unitM,relief.z/unitM,room.kit.active.value)
      room.source.star.material.opacity=.056+.13*room.kit.active.value
      const {foot,companion}=room.kit
      if(state.observer)foot.value.set(0,0,200)
      else{
         foot.value.copy(w.at).multiplyScalar(unitM).sub(paper.origin.value)
         foot.value.y-=groundM
      }
      if(w.companion){
         companion.value.copy(w.companion).multiplyScalar(unitM).sub(paper.origin.value)
         companion.value.y-=groundM
      }else companion.value.set(0,0,200)
   }
   if(dark)room.scene.background??=new T.Color(0x06191e)
   const prior=gl.shadowMap.needsUpdate
   if(!dark){
     const light=room.light
     const {x:night,y:cloud}=env.uSeason.value,hour=env.uHour.value
     light.swarm.visible=night>.01
     room.heaven.material.uniforms.uBow.value=state.climate?.arc??0
     if(light.dusk!==hour||light.cloud!==cloud||light.night!==night){
        if(light.dusk===null&&!light.sun.shadow.map)gl.shadowMap.needsUpdate=light.sun.shadow.needsUpdate=true
        light.dusk=hour;light.cloud=cloud;light.night=night
        light.sun.color.setHex(0xfff3cf).lerp(gold,hour).lerp(silver,night)
        // Let ochre reflected from the gallery floor lift the shaded
        // side of the travellers. The last bounce fades under cloud.
        const sunset=hour*(1.-night)*(1.-.74*cloud)
        light.fill.color.setHex(0xe5f7ff).lerp(warmFill,sunset)
        light.fill.groundColor.setHex(0x9ab483).lerp(reflected,.79*sunset)
        light.sun.intensity=2.63-.34*hour-1.48*cloud-.763*night
        light.fill.intensity=1.32-.23*hour+.19*cloud
        room.scene.fog.color.setHex(0x68b8b3).lerp(haze,hour)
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
      room.light.garden(cam.position)
      const visitor=room.light.visitors.draw(cam.position,state,w)
      if(w)w.squirrel=visitor
      if(state.traveller&&travel.friend)travel.friend.squirrel=visitor
      room.light.meadow(cam.position)
      room.light.life.update(air.value,state.traveller)
      world.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
      eyeM.copy(cam.position)
      uniforms.density.value=target.depthTexture?1:0
   }
   if(other){
     door.look(room,other>0?cam:eye,other,veil)
     gl.shadowMap.needsUpdate=prior
     if(!fraction)return false
   }
   const prev=gl.autoClear
   sun.copy(env.uSun.value)
   doorwayLight(env.uSun.value,dark,dark?fraction:hallLight(w.at))
   uniforms.level.value=env.uRoom.value=dark?2:1
   try{
      const flying=!!state.pilot
      if(!showPlane(state,eye,flying?state.plane:null)){
         wardrobe.display(state.traveller,state.dt)
         wardrobe.accompany(state.traveller&&travel.friend)
      }
      if(!dark&&!flying&&!state.observer){
         shadows.place(w,room.guide.bones)
         stepShadow(sole,w,w.nav)
         if(env.uCompanion.value.w>.5)stepShadow(mate,travel.friend,w.nav)
      }else if(!dark)shadows.place({nav:room.nav},room.guide.bones)
      else setSoles(room.kit.stone.uniforms.soles,state.traveller?env:null,!!travel.friend)
      gl.setRenderTarget(target)
      if(dark)palaceView(room,cam)
      gl.render(room.scene,cam)
      gl.autoClear=false
      gl.render(cast,eye)
      if(!dark)room.light.rain(cam,eye,q,state.traveller?.boy)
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
      // The harbour can clone the gallery later, even if the first
      // visit came through the crystal room. Never clone a hidden wall.
      if(dark)palaceView(room,null)
      sole.visible=mate.visible=false
      shadows.hide()
      gl.autoClear=prev
      env.uSun.value.copy(sun)
      gl.shadowMap.needsUpdate=prior
      env.uRoom.value=0
   }
   return !overlap
 }
}

// Contacts and oblique, soft-edged silhouettes share one draw. Project
// each link after posing, so a raised foot and a waving arm move the shade
// independently. No second skinning or shadow atlas is needed.
function footing(cast){
 const paper=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const ink=new T.InstancedBufferAttribute(new Float32Array(48),1)
 paper.setAttribute('ink',ink)
 const spots=new T.InstancedMesh(paper,new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
   vertexShader:`attribute float ink;
     varying float alpha;
     varying vec2 st;
     void main(){
       alpha=ink;st=uv-.5;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
     }`,
   fragmentShader:`varying vec2 st;
     varying float alpha;
     void main(){
       float r=dot(st,st);
       float a=alpha>0.?alpha*exp(-18.*r):-alpha*(1.-smoothstep(.067,.182,r));
       gl_FragColor=vec4(.004,.012,.024,a);
     }`
 }),48)
 spots.instanceMatrix.setUsage(T.DynamicDrawUsage)
 spots.renderOrder=3;spots.frustumCulled=false;spots.visible=false
 cast.add(spots)
 const world=new T.Vector3(),a=world.clone(),b=a.clone(),m=new T.Matrix4()
 function dab(x,y,z,r,w,angle,strength){
    const s=Math.sin(angle),c=Math.cos(angle),i=spots.count++
    spots.setMatrixAt(i,m.set(c*r,0,s*w,x, 0,1,0,y+.00114, -s*r,0,c*w,z, 0,0,0,1))
    ink.setX(i,strength)
 }
 function place(hero,robot){
   spots.count=0
   const height=p=>hero.nav.probe(p.x,p.z,p.y,.016,.097)
   function stamp(p,r,w,angle=.38,density=.736){
      const y=height(p)
      if(Number.isFinite(y)&&p.y-y<.039){
         const lift=T.MathUtils.smoothstep(p.y-y,.008,.039)
         dab(p.x,y,p.z,r,w,angle,density*(1-lift))
      }
   }
   function local(p,joint){
      p.setFromMatrixPosition(joint.matrixWorld)
      p.y+=groundM;p.divideScalar(unitM)
      return p
   }
   // Track the heel, instep and toe independently.
   // These use the foot's own orientation, including toe-out during
   // pivots. Lift either dab independently as its sole leaves the flags.
   function boot(joint,offset){
      world.set(0,.004,offset).applyMatrix4(joint.matrixWorld)
      world.y+=groundM;world.divideScalar(unitM)
      const y=height(world)
      if(!Number.isFinite(y))return
      // An airborne toe still casts a soft shadow. The sharp edge of
      // contact disappears much earlier, within 45 mm of the stone.
      const gap=world.y-y
      const pressure=1.-T.MathUtils.smoothstep(gap,.0006,.0045)
      const soft=1.-T.MathUtils.smoothstep(gap,.001,.013)
      if(soft<=0)return
      const e=joint.matrixWorld.elements
      const yaw=Math.atan2(e[8],e[10])
      // Three short overlapping pads follow the 270 mm cast sole.
      // End the contact core at the heel breast and the two toe caps.
      // Leave a soft, lower-density penumbra as pressure is released.
      if(pressure>0)dab(world.x,y,world.z,.043,.038,yaw,-.916*pressure)
      dab(world.x,y,world.z,.068-.006*pressure,.084-.008*pressure,yaw,.41*soft)
   }
   function shadow(p,n){
      const y=height(p)
      if(!Number.isFinite(y)||Math.abs(y-p.y)>.09)return
      const shade=.467
      function project(out,bone){
         local(out,n[bone])
         const h=Math.max(0,out.y-y)
         out.x+=h*1.04;out.z-=h*.23
      }
      function bone(from,to,width,opacity=1){
         project(a,from);project(b,to)
         const x=b.x-a.x,z=b.z-a.z
         dab((a.x+b.x)*.5,y,(a.z+b.z)*.5,width,width*.71+Math.hypot(x,z)*1.34,
            Math.atan2(x,z),-shade*opacity)
      }
      bone('hip','trunk',.096)
      bone('trunk','head',.149)
      bone('head','head',.086)
      for(const i of ['-1','1']){
         bone('thigh'+i,'shin'+i,.049)
         bone('shin'+i,'foot'+i,.047)
         bone('sleeve'+i+'_0','sleeve'+i+'_4',.049)
         bone('sleeve'+i+'_4','hand'+i,.043)
      }
   }
   if(hero.at)stamp(hero.at,.138,.143)
   robot.root.updateMatrixWorld(true)
   for(const o of [robot.root,robot['foot-1'],robot.foot1]){
      local(world,o)
      const body=o===robot.root
      const e=o.matrixWorld.elements
      // The broad ankle occlusion should never swamp the narrower
      // sole or leave a dark disc underneath a raised heel.
      stamp(world,body?.34:.081,body?.32:.145,Math.atan2(e[8],e[10]),body?.736:.177)
      if(body)shadow(world,robot)
      else{
         // Trace the flat part of the sole between the two pads. As
         // the boot rolls up its weight moves out to the actual pivot.
         const pitch=o.rotation.x
         // The cast toe pads are centred at .302, ahead of the instep.
         // At full roll the pivots are .347 and -.136 in the foot frame.
         boot(o,-.064-.072*T.MathUtils.smoothstep(-pitch,0,.2))
         boot(o,.115)
         boot(o,.302+.045*T.MathUtils.smoothstep(pitch,0,.28))
      }
   }
   spots.visible=true
   spots.instanceMatrix.needsUpdate=ink.needsUpdate=true
 }
 return {spots,place,hide(){spots.visible=false}}
}
