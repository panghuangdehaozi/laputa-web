import * as T from 'three'
import {butterfly} from '../../v2/飞羽.js'
import {shrine,stepAt,stations} from '../中轴.js'

const {sin,cos,atan2,PI}=Math
const flutter=`
 attribute vec2 wing;
 attribute vec3 pulse;
 varying vec3 dye;
 void main(){
   vec3 p=position;
   float tail=step(1.,wing.y);
   float a=pulse.x-.27*pulse.z*tail;
   float w=abs(p.x);
   if(wing.x>-.5){
      p.y+=w*sin(a);
      p.x*=cos(a);
      p.z+=.066*w*cos(a);
      float edge=smoothstep(.77,.99,w+.047*cos(wing.y*44.));
      dye=mix(instanceColor*vec3(1.14,.94,.72),vec3(.143,.043,.076),edge);
      dye+=.25*smoothstep(.83,.94,w)*step(.63,sin(wing.y*48.));
   }else dye=vec3(.047,.016,.035);
   dye*=.8+.27*pulse.y;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
 }`

export function butterflies(flowers,roost=null){
 const m=new T.Matrix4(),a=new T.Vector3()
 // Store flower heads before the moving foliage window packs its first
 // cell. Each insect keeps its own two perches as the player roams.
 function flower(site){
    const target=new T.Vector3(...site),best=new T.Vector3()
    let dist=Infinity
    for(let i=0;i<flowers.count;i++){
       flowers.getMatrixAt(i,m)
       a.set(.127,.995,0).applyMatrix4(m)
       const d=a.distanceToSquared(target)
       if(d<dist){dist=d;best.copy(a)}
    }
    best.y+=.017
    return best
 }
 const patch=(t,x)=>{
    const p=stepAt(stations.end-t)
    p[0]+=x;return flower(p)
 }
 const waypoints=[
    [flower(shrine(-4,.32,61)),flower(shrine(-2.69,.26,66)),.635,.14,0xff7392],
    [patch(2,2.89),patch(8,2.52),.71,.72,0xffde7a],
    [patch(15,-1.83),patch(12,-5.09),.573,1.26,0xffb9b4],
    [patch(36,3.61),patch(40,2.08),.562,3.57,0xff9367],
    [patch(48,-3.3),patch(54,-1.93),.648,5.39,0xffdf8f]
 ]
 if(roost)waypoints[0]=[flower(shrine(-4,.32,65.9)),new T.Vector3(...roost),.512,.016,0xff6293]
 const spec=butterfly()
 const geo=new T.BufferGeometry(),count=waypoints.length
 geo.setAttribute('position',new T.Float32BufferAttribute(spec.ps,3))
 geo.setAttribute('wing',new T.Float32BufferAttribute(spec.flap,2))
 const pulse=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
 geo.setAttribute('pulse',pulse);geo.setIndex(spec.idx)
 const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:flutter,
   fragmentShader:`varying vec3 dye;void main(){gl_FragColor=vec4(dye,1.);}`})
 const flock=new T.InstancedMesh(geo,mat,count)
 flock.name='林下的粉蝶'
 const e=new T.Euler(0,0,0,'YXZ'),size=new T.Vector3()
 for(let i=0;i<count;i++)flock.setColorAt(i,new T.Color(waypoints[i][4]))
 function update(t,visitor){
    for(let i=0;i<count;i++){
       const [p,q,f,phase]=waypoints[i],u=t*f+phase
       let r=T.MathUtils.smoothstep(cos(u)*.5+.5,.063,.926)
       if(i===0&&roost&&visitor){
          const gap=w=>w?Math.hypot(q.x-w.x*10,q.z-w.z*10):100
          const clear=Math.min(gap(visitor.at),gap(visitor.companion))
          r*=.54+.46*T.MathUtils.smoothstep(clear,1.05,3.37)
       }
       const h=sin(PI*r),k=t*2.16+phase
       a.lerpVectors(p,q,r)
       a.x+=h*(.57*sin(k)+.87*sin(u))
       a.z+=h*.48*cos(k*1.45)
       a.y+=h*(1.14+.41*sin(k*1.45)+.053*cos(8.8*k))
       const s=.082+.009*sin(phase)
       const turn=atan2(q.x-p.x,q.z-p.z)+PI*T.MathUtils.smoothstep(sin(u),-.39,.39)
       m.makeRotationFromEuler(e.set(-.23+.16*h*sin(k),turn+h*.43*cos(k),h*.34*sin(k*1.64)))
       flock.setMatrixAt(i,m.scale(size.setScalar(s)).setPosition(a))
       const flap=T.MathUtils.smoothstep(h,0,.13)
       const beat=sin(t*(29.7+i*1.41)+phase+.71*sin(k))
       const angle=T.MathUtils.lerp(.97+.19*sin(k),.32+.94*beat,flap)
       pulse.setXYZ(i,angle,cos(angle),flap)
    }
    flock.instanceMatrix.needsUpdate=pulse.needsUpdate=true
 }
 update(0)
 flock.computeBoundingSphere()
 flock.boundingSphere.radius+=11
 return {flock,update}
}
