import * as T from 'three'
import {panels} from './蒙皮.js'
import {painter} from '../绘制.js'
import {pigment} from '../材质.js'
import {aircraftScale as K,wingPose,suspension} from './flapter.js'
import {boardingRail,clutchLink,quadrant,stick} from './handles.js'
import {drawStep} from './coaming.js'

const V=(...args)=>new T.Vector3(...args)
const up=V(0,1,0)
let pending
export function prefabricate(){
 if(pending)return pending
 if(typeof Worker==='undefined'||typeof AIRFRAME==='undefined')return pending=Promise.resolve().then(panels)
 return pending=new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(new Blob([AIRFRAME],{type:'text/javascript'}))
    let worker,done=false
    const finish=()=>{done=true;worker?.terminate();URL.revokeObjectURL(url)}
    const fallback=()=>{if(!done){finish();Promise.resolve().then(panels).then(resolve,reject)}}
    try{
       worker=new Worker(url,{name:'Flapter'})
       worker.onmessage=e=>{finish();resolve(e.data)}
       worker.onerror=e=>{e.preventDefault();fallback()}
       worker.onmessageerror=fallback
       worker.postMessage(1)
    }catch(e){fallback()}
 })
}
function secure(n){
 n.root.scale.setScalar(K)
 suspension(n)
 for(let side of ['F','R']){
    const boy=side==='F',rail=n['stepGrip'+side]
    const {center,travel}=boardingRail(boy),axis=travel.normalize()
    const pivot=center.divideScalar(K).add(V((boy?.107:.098)+.015,0,0))
    const anchor=pivot.clone().addScaledVector(axis,-.024)
    rail.rotation.z=1.497
    rail.position.copy(pivot).applyQuaternion(rail.quaternion).negate().add(pivot)
    drawStep(n,side,0)
    for(let i=0;i<4;i++){
       const rod=n['railTube'+side+i],stop=n['railStop'+side+i]
       rod.position.copy(anchor).addScaledVector(axis,i*.006)
       rod.scale.y=.0084;rod.quaternion.setFromUnitVectors(up,axis)
       stop.position.copy(anchor).addScaledVector(axis,(i+1)*.006)
       stop.quaternion.copy(rod.quaternion)
    }
 }
 for(let s of [-1,1]){
    const {pin,guide,hinge}=clutchLink(s,0)
    const cable=n['cable'+s],line=pin.clone().sub(guide)
    cable.position.copy(guide).sub(hinge)
    cable.scale.y=line.length()
    cable.quaternion.setFromUnitVectors(up,line.normalize())
    n['bolt'+s].position.y=.015
 }
}

// The tiny geometry used while compiling and the finished craft must
// request the same program before the first frame.
export function linkRig(o,matrices=null){
    const mat=o.material,base=mat.onBeforeCompile
    mat.customProgramCacheKey=()=> 'laputa-vehicle'
    mat.onBeforeCompile=shader=>{
       base(shader)
       shader.uniforms.uRig={value:matrices}
       shader.vertexShader=`attribute float joint;uniform highp sampler2D uRig;varying vec3 vSkin;\n`+shader.vertexShader
          .replace('#include <beginnormal_vertex>',`
            int iJoint=int(joint);
            mat4 node=mat4(texelFetch(uRig,ivec2(0,iJoint),0),
              texelFetch(uRig,ivec2(1,iJoint),0),texelFetch(uRig,ivec2(2,iJoint),0),
              texelFetch(uRig,ivec2(3,iJoint),0));
            #include <beginnormal_vertex>
            mat3 basis=mat3(node);
            objectNormal=normalize(basis*(objectNormal/max(vec3(.00000001),vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])))));
            vSkin=position;
          `)
          .replace('#include <begin_vertex>',`
            #include <begin_vertex>
            transformed=(node*vec4(position,1.)).xyz;
          `)
       // Patina lives in the stamping, so flying through the city doesn't
       // drag the copper paint through a stationary noise volume.
       shader.fragmentShader='varying vec3 vSkin;\n'+shader.fragmentShader
         .replace('washes((p.xy+.56*p.z)*21.24)','washes((vSkin.xy+.56*vSkin.z)*2.124)')
         .replace('washes(p.xz*vec2(8.116,8.372)+vec2(.682,-.58)*p.y*5.46)','washes(vSkin.xz*vec2(.8116,.8372)+vec2(.682,-.58)*vSkin.y*.546)')
         .replace('washes((p.xy+vec2(.435,-.814)*p.z)*54.381)','washes((vSkin.xy+vec2(.435,-.814)*vSkin.z)*5.4381)')
    }
}

export function assembleVehicle(packet,TEX,env){
 const {parts,joints}=packet
 const n={},nodes=[],root=new T.Group()
 root.name='双人鼓翼机'
 root.scale.setScalar(.1)
 const raw=new Float32Array(joints.length*16)
 const matrices=new T.DataTexture(raw,4,joints.length,T.RGBAFormat,T.FloatType)
 for(let j of joints){
    const o=new T.Object3D()
    n[j.name]=o;o.position.set(...j.pt);nodes.push(o)
    if(j.parent!==-1)n[j.parent].add(o)
 }
 secure(n)
 for(let {surface,a,b,color,joint,uv,index,limit} of parts){
    const g=new T.BufferGeometry()
    for(let [name,x,size] of [['position',a,3],['normal',b,3],['color',color,3],['uv',uv,2],['joint',joint,1]])
       g.setAttribute(name,new T.BufferAttribute(x,size,name==='color'))
    g.setIndex(new T.BufferAttribute(index,1))
    const o=new T.Mesh(g)
    o.name='cruise_'+surface;o.userData={surface,source:'airframe',painted:true,limit}
    o.frustumCulled=false;o.receiveShadow=true
    root.add(o)
 }
 pigment(root,true);painter(root,TEX,env)
 for(let o of root.children)linkRig(o,matrices)
 function pose(state,distance){
    const {phase,power,steer,control,fold}=state
    root.position.copy(state.at)
    root.quaternion.copy(state.rotation)
    wingPose(n,phase,power,fold)
    n.yoke.rotation.set(...stick(control,steer,'cruise'),'YXZ')
    n.guide.quaternion.copy(n.yoke.quaternion)
    n.guide.rotateX(-Math.atan(.046/.448))
    const lever=quadrant(power,0)
    n.rack.position.z=n.throttle.position.z=lever.z
    n.throttle.rotation.x=lever.turn
    n.root.updateMatrixWorld(true)
    for(let i=0;i<nodes.length;i++)raw.set(nodes[i].matrixWorld.elements,16*i)
    matrices.needsUpdate=true
    for(let o of root.children)o.geometry.setDrawRange(0,distance<3?Infinity:o.userData.limit)
 }
 root.visible=false
 return {root,pose}
}
