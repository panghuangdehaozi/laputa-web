import * as T from 'three'
import {subchannels} from './支渠.js'
import {drownedStreet} from './沉城.js'
import {objectFragment,objectVertex,ceilingVertex,ceilingFragment} from './水下光.js'
import {level,mouth} from './水系.js'
import {silver,plankton} from './银鱼.js'
import {freeLens} from './潜望.js'
import {recover} from '../v2/装箱.js'

const palette={soffit:-1,recess:0,coping:1,limestone:2,root:3,silt:4,fronds:5}
export function chamber(gl,TEX,env,empty,resize,openings,water){
 const scene=new T.Scene()
 const shared={sunkenTime:env.uTime,sundown:env.uHour,uSeason:env.uSeason,lantern:env.uSun,
    swimmer:{value:new T.Vector3()},waterFriend:env.uCompanion,
    pigment:{value:TEX.field},limestone:{value:TEX.wash},
    flatWater:{value:0},density:{value:720}}
 const target=new T.WebGLRenderTarget(2,2,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 const wetEye=new T.PerspectiveCamera()
 const [masonry,...halls]=water?water.map(part=>Object.assign(recover(part),{routes:part.routes})):
    [drownedStreet(),...subchannels().halls]
 const streetFish=silver(shared),dust=plankton(shared)
 const materials=new Map()
 for(const group of halls){
    for(const m of group.children){
       const key=m.userData.surface
       if(!materials.has(key))materials.set(key,new T.ShaderMaterial({
          vertexShader:objectVertex,fragmentShader:objectFragment,side:T.DoubleSide,defines:{CISTERN:1},
          uniforms:{...shared,matter:{value:palette[key]}}
       }))
       m.material=materials.get(key)
    }
    group.add(silver(shared,group.routes))
 }
 for(const m of masonry.children){
    m.material=new T.ShaderMaterial({
       vertexShader:objectVertex,fragmentShader:objectFragment,side:T.DoubleSide,
       uniforms:{...shared,matter:{value:palette[m.userData.surface]}}
    })
 }
 const roof=new T.ShapeGeometry(new T.Shape(mouth.map(([x,z])=>new T.Vector2(x,-z))))
 roof.rotateX(-Math.PI*.5);roof.translate(0,level,0)
 const light=new T.Mesh(roof,new T.ShaderMaterial({uniforms:shared,side:T.DoubleSide,
    vertexShader:ceilingVertex,fragmentShader:ceilingFragment}))
 const far=new T.Mesh(new T.SphereGeometry(55,16,8),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:shared,
    vertexShader:`varying float up;
    void main(){
       up=normalize(position-cameraPosition).y;
       gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying float up;uniform float sundown;uniform vec4 uSeason;
    void main(){gl_FragColor=vec4(mix(vec3(.012,.092,.166),vec3(.08,.384,.402),
       smoothstep(-.928,.788,up))*(1.-.381*sundown)
       *mix(vec3(1.),vec3(.34,.49,.79),uSeason.x)*(1.-.24*uSeason.y),1.);}`
 }))
 far.geometry.translate(0,21,24)
 far.renderOrder=-100
 scene.add(masonry,light,streetFish,dust,far,...halls)
 function render(cam,height,inAir){
    shared.density.value=height
    light.visible=!inAir
    if(!inAir){
       masonry.visible=streetFish.visible=dust.visible=true
       for(const h of halls)h.visible=false
    }
    shared.flatWater.value=inAir?.327*T.MathUtils.smoothstep(cam.position.y,level,level+.72):0
    gl.render(scene,cam)
 }
 function prepare(w,h,quality){
    const ratio=({low:.375,medium:.5,high:.6875,ultra:1})[quality.preset]??.625
    resize(target,Math.max(2,Math.round(w*ratio)),Math.max(2,Math.round(h*ratio)))
    gl.setRenderTarget(target)
 }
 return {
    lens:freeLens(masonry),
    compile:()=>gl.compile(scene,wetEye),
    watch(w){
       if(w?.swim)shared.swimmer.value.set(w.at.x,w.at.z,w.swim)
       else shared.swimmer.value.z=0
    },
    through(cam,frustum,w,h,quality,state){
       env.uChannel.value=0;env.uDrowned.value=empty
       if(state.clay||cam.position.y<level||cam.isOrthographicCamera)return
       let strength=0
       // One shared depth and colour pass for every visible opening.
       // Aerial panoramas and views away from the shore bypass it.
       for(let i=0;i<openings.length;i++){
          const b=openings[i],d=b.distanceToPoint(cam.position)
          const near=1-T.MathUtils.smoothstep(d,i?4.58:9.5,i?10.48:19.5)
          const active=near>0&&frustum.intersectsBox(b)
          if(!i)masonry.visible=streetFish.visible=dust.visible=active
          else halls[i-1].visible=active
          if(active)strength=Math.max(strength,near)
       }
       if(!strength)return
       prepare(w,h,quality)
       render(cam,target.height,true)
       env.uChannel.value=strength;env.uDrowned.value=target.texture
    },
    // The dry pass has already sampled this target. Reuse it for the
    // other side of the meniscus, without an extra full-size framebuffer.
    crossing(cam,w,h,quality){
       wetEye.copy(cam,false)
       wetEye.position.y=Math.min(level-.071,cam.position.y)
       wetEye.updateMatrixWorld()
       prepare(w,h,quality)
       render(wetEye,target.height,false)
       return target.texture
    },
    under(cam,h){
       gl.setRenderTarget(null)
       render(cam,h,false)
    },
    release(){
       target.dispose()
       env.uDrowned.value=empty;env.uChannel.value=0
    }
 }
}
