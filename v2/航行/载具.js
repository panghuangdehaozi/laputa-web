import * as T from 'three'
import {painter} from '../绘制.js'
import {pigment} from '../材质.js'
import {aircraftRange} from '../停机坪.js'
import {rigging} from './机架.js'

// The tiny geometry used while compiling and the finished craft must
// request the same program before the first frame.
export function linkRig(o,matrices=null,room={value:0}){
    const mat=o.material,base=mat.onBeforeCompile
    mat.customProgramCacheKey=()=> 'laputa-vehicle'
    mat.onBeforeCompile=shader=>{
       base(shader)
       shader.uniforms.uRig={value:matrices}
       shader.uniforms.cabinLight=room
       shader.vertexShader=`attribute float joint;uniform highp sampler2D uRig;varying vec3 vSkin;\n`+shader.vertexShader
          .replace('#include <beginnormal_vertex>',`
            int iJoint=int(joint);
            mat4 node=mat4(texelFetch(uRig,ivec2(0,iJoint),0),
              texelFetch(uRig,ivec2(1,iJoint),0),texelFetch(uRig,ivec2(2,iJoint),0),
              texelFetch(uRig,ivec2(3,iJoint),0));
            #include <beginnormal_vertex>
            mat3 basis=mat3(node);
            mat3 cofactors=mat3(cross(basis[1],basis[2]),cross(basis[2],basis[0]),cross(basis[0],basis[1]));
            objectNormal=normalize(cofactors*objectNormal);
            vSkin=position;
          `)
          .replace('#include <begin_vertex>',`
            #include <begin_vertex>
            transformed=(node*vec4(position,1.)).xyz;
          `)
       // Patina lives in the stamping, so flying through the city doesn't
       // drag the copper paint through a stationary noise volume.
       // The grove composite expects linear pigment. Match the crew before
       // the shared colour transform, including the shade inside the gate.
       shader.fragmentShader='varying vec3 vSkin;uniform float cabinLight;\n'+shader.fragmentShader
         .replace('#include <opaque_fragment>',`
            if(cabinLight>1.5){
               float port=smoothstep(-.27,1.16,vWorld.y)*(1.-smoothstep(-19.2,-16.6,vWorld.z));
               outgoingLight=outgoingLight*mix(vec3(.54,.713,.82),vec3(.946,.82,.681),port)+vec3(.008,.028,.041);
            }else if(cabinLight>.5){
               float sun=smoothstep(15.1,16.76,vWorld.z)+1.-smoothstep(9.7,11.82,vWorld.z);
               outgoingLight=pow(max(outgoingLight*mix(.64,1.,sun),vec3(0.)),vec3(2.22));
            }
            #include <opaque_fragment>`)
         .replace('washes((p.xy+.56*p.z)*21.24)','washes((vSkin.xy+.56*vSkin.z)*21.24)')
         .replace('washes(p.xz*vec2(8.116,8.372)+vec2(.682,-.58)*p.y*5.46)','washes(vSkin.xz*vec2(8.116,8.372)+vec2(.682,-.58)*vSkin.y*5.46)')
         .replace('washes((p.xy+vec2(.435,-.814)*p.z)*54.381)','washes((vSkin.xy+vec2(.435,-.814)*vSkin.z)*54.381)')
    }
}

export function assembleVehicle(city,TEX,env){
 const hull=city.children.filter(m=>m.userData.source==='flapter')
 const joints=hull.find(o=>o.userData.joints).userData.joints
 const {nodes,bind,apply}=rigging(joints)
 const inverse=bind.map(m=>m.invert()),local=new T.Matrix4()
 const root=new T.Group()
 root.name='双人鼓翼机'
 root.scale.setScalar(.1)
 const raw=new Float32Array(16*joints.length)
 const matrices=new T.DataTexture(raw,4,joints.length,T.RGBAFormat,T.FloatType)
 for(const mesh of hull){
    // Separate draw calls but exactly one set of GPU buffers. A distant
    // flight must not change which rivets are visible on the parked mesh.
    const {surface,levels}=mesh.userData
    const g=new T.BufferGeometry()
    for(const [name,attribute] of Object.entries(mesh.geometry.attributes))g.setAttribute(name,attribute)
    g.setIndex(mesh.geometry.index)
    const o=new T.Mesh(g)
    o.name='cruise_'+surface;o.userData={surface,source:'airframe',painted:true,levels}
    // The shared vertices are parked on the tower. Their bind transform
    // only runs in the vertex shader. Use the moving rig's local envelope
    // (both wing tips and folded position) for main and reflected frusta.
    o.boundingSphere=new T.Sphere(new T.Vector3(),3.55)
    o.receiveShadow=true
    root.add(o)
 }
 pigment(root,true);painter(root,TEX,env)
 for(let o of root.children)linkRig(o,matrices,env.uRoom)
 function pose(state,distance){
    root.position.copy(state.at)
    root.quaternion.copy(state.rotation)
    apply(state)
    for(let i=0;i<nodes.length;i++){
       local.multiplyMatrices(nodes[i].matrixWorld,inverse[i]).toArray(raw,16*i)
    }
    matrices.needsUpdate=true
    for(const o of root.children)aircraftRange(o,distance)
 }
 root.visible=false
 return {root,pose}
}
