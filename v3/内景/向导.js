import * as T from 'three'
import {gardenerSculpt,anchorLeg} from '../../v2/园丁.js'
import {route,lengths,stations,stepAt,shrine,memorial,unitM,groundM} from '../中轴.js'
const {cos,sin,abs,min,max,PI,hypot,atan2,sqrt,exp}=Math
const tau=PI*2
import {revive} from './转运.js'
const {clamp,smoothstep,lerp}=T.MathUtils
const wrap=x=>atan2(sin(x),cos(x))
const chase=(x,y,rate,dt)=>lerp(x,y,1-exp(-dt*rate))
const toward=(x,y,d)=>x+clamp(y-x,-d,d)
const v=(...p)=>new T.Vector3(...p)
const vertical=v(0,1,0)

// Use the same measured segments to turn at the forest opening and to
// work out how long to wait for someone who stops or leaves the path.
export function station(at){
 const x=at.x*unitM,z=at.z*unitM
 let s=0,d=Infinity
 for(let i=1;i<route.length;i++){
   const [u,,w]=route[i-1],dx=route[i][0]-u,dz=route[i][2]-w
   const l=lengths[i]-lengths[i-1]
   const t=clamp(((x-u)*dx+(z-w)*dz)/(l*l),0,1)
   const a=x-u-t*dx,b=z-w-t*dz,k=a*a+b*b
   if(k<d){d=k;s=lengths[i-1]+l*t}
 }
 return {s,d:sqrt(d)}
}
const start=stations.door+10.3,finish=stations.end+7.28
const partAt=stations.end-22
const resting=shrine(4.79,0,memorial.face+10.16)
const facing=memorial.angle-.687
function path(s){
 const p=v(...stepAt(s))
 p.lerp(v(...stepAt(s-3.4)).lerp(v(...stepAt(s+3.4)),.5),.52)
 if(s>partAt){
   // Peel off on the right so both visitors can see the inscription.
   const t=clamp((s-partAt)/(finish-partAt),0,1)
   const end=v(...resting)
   const turn=v(...shrine(-2.4,0,71.94))
   const first=stepAt(partAt)
   p.set(...first).lerp(turn,t).lerp(turn.lerp(end,t),t)
 }
 return p
}
function track(s){
 const p=path(s),d=path(min(finish,s+1.21)).sub(path(s-1.21))
 const axis=atan2(d.x,d.z)
 const offset=-1.21*(1.-smoothstep(s,stations.end-14,finish))
 p.x+=offset*cos(axis);p.z-=offset*sin(axis)
 return {p,axis}
}

function assemble(group,packet){
 // Workshop positions are already expressed in the local frame of each
 // joint. Identity inverse binds preserve the sculpt's metal panel seams.
 const {body,joints}=packet?{joints:packet.joints,body:{geometry:revive(packet.body)}}:gardenerSculpt()
 const g=body.geometry,{links,glaze}=g.attributes
 const bones={},bind=[],list=[]
 for(const {name,parent,pt} of joints){
   const joint=bones[name]=new T.Bone()
   joint.name=name
   joint.position.set(...pt)
   if(parent!==-1)bones[parent].add(joint)
   list.push(joint)
   bind.push(new T.Matrix4())
 }
 if(!packet){
    const n=links.count,index=new Uint16Array(n*4),weights=new Float32Array(n*4)
    const tint=new Float32Array(n*3),c=new T.Color()
    for(let i=0;i<n;i++){
      index[i*4]=links.getX(i);weights[i*4]=1
      c.setRGB(glaze.getX(i),glaze.getY(i),glaze.getZ(i),T.SRGBColorSpace)
      const type=glaze.getW(i)
      if(type<1.1){c.r*=.356;c.g*=.59;c.b*=.85}
      else if(type<3){c.r*=.79;c.g*=.97;c.b*=1.12}
      c.toArray(tint,i*3)
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    g.deleteAttribute('links')
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.09,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
    s.vertexShader='attribute vec4 glaze; varying vec4 ox;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ox=vec4(position,glaze.w);
      if(glaze.w>5.9){
         transformed.xz+=position.xz*.033;
         transformed.y+=.013*sin(position.x*14.+position.z*9.)+.01;
      }`)
    s.fragmentShader='varying vec4 ox;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 q=ox.xyz;
      if(ox.w<1.1){
         float streak=.5+.5*cos(q.x*37.+sin(7.*q.y)+q.z*27.);
         float scar=.47*sin(q.x*109.+q.z*73.)+.29*cos(q.y*41.+q.x*25.);
         diffuseColor.rgb*=.58+.19*streak+.19*scar;
         diffuseColor.rgb+=vec3(.003,.016,.019)*smoothstep(.52,.83,streak+scar);
      }
      if(ox.w>5.9){
         float tip=smoothstep(.53,.96,q.y+.07*sin(18.*q.x+q.z*27.));
         diffuseColor.rgb*=mix(vec3(.16,.71,.891),vec3(.79,1.74,1.24),tip);
      }
    `).replace('#include <opaque_fragment>',`
      if(abs(ox.w-4.)<.1)outgoingLight+=diffuseColor.rgb*1.74;
      else {
         outgoingLight+=diffuseColor.rgb*(ox.w>5.9?.39:.124);
         if(ox.w<1.1)outgoingLight+=vec3(.014,.027,.032)*pow(1.-max(.0,normal.z),3.);
      }
      #include <opaque_fragment>`)
 }
 const rig=new T.SkinnedMesh(g,mat)
 rig.add(bones.root)
 rig.bind(new T.Skeleton(list,bind),new T.Matrix4())
 rig.frustumCulled=false
 rig.receiveShadow=true
 rig.name='园丁'
 group.add(rig)
 return {rig,bones,joints}
}

function pose(bones,t,yaw,look,tilt,pace,shift,step,hold){
 const {trunk,hip,head}=bones
 const breath=sin(.76*t)+.24*cos(1.82*t)
 const lean=.035*pace
 hip.rotation.set(.014,.041*shift,-step*.026,'YXZ')
 trunk.rotation.set(.065+breath*.012+tilt*.17+lean,.287*look-shift*.117,-step*.023+.028*sin(t*.81),'YXZ')
 head.rotation.set(.084+tilt*.52+.039*sin(.64*t),.77*look+.044*sin(.49*t),.036*look+.034*cos(t*1.11),'YXZ')
 for(const s of [-1,1]){
    let a=0,b=0
    for(let j=0;j<7;j++){
       const balance=sin(.8*t+.4*s-.38*j)
       const swing=pace*.19*s*shift*(1.-j*.057)+.024*balance
       const invite=s===1?hold:0
       const aim=-.081-.011*j+(.18-.91*j/6)*.26+swing-.8*invite*(.43+.57*j/6)
       const lift=.28-.058*j+.049*balance+invite*.19
       bones['sleeve'+s+'_'+j].rotation.set(aim-a,s*.009,(lift-b)*s,'ZXY')
       a=aim;b=lift
    }
    bones['hand'+s].rotation.set(-.14+.09*s*shift,.22*s,-.1*s,'ZXY')
    bones['winglet'+s].rotation.z=.041*s*sin(t*2.11)
 }
 bones.perch.rotation.set(-.032*pace,.374,0)
 bones.finch.rotation.set(-.09+.034*sin(4.37*t),.11,.052*step)
 bones.birdhead.rotation.set(.19*sin(2.24*t),.46*Math.tanh(sin(1.42*t)*6.1),.063*cos(3.11*t))
 bones.warble.rotation.x=.08*(1.-cos(35*t))*exp(-(((t%8)-4)**2))
 bones.root.rotation.y=yaw
}

export function gardener(group,nav,packet){
 const {bones,rig,joints}=assemble(group,packet)
 const {root,hip}=bones
 const feet=[-1,1].map(side=>({side,p:v(),yaw:0,angle:0}))
 const api={bones,rig,joints,update,get speed(){return speed},get station(){return s}}
 let visitor=null,s=0,goal=0,speed=0,yaw=0,turn=0,t=0,look=0,tilt=0,idle=0
 let next=0,swing=null,strength=0,shift=0,lean=0,signal=0
 const atHeight=(x,z)=>{
   const h=nav.probe(x/unitM,z/unitM,groundM/unitM,.046,.1)
   return Number.isFinite(h)?h*unitM-groundM:-.026
 }
 function stepTo(index,s,heading){
   const foot=feet[index],{p}=track(s)
   const point=v(foot.side*.246,0,-foot.side*.038)
   point.applyAxisAngle(vertical,heading).add(p)
   point.y=atHeight(point.x,point.z)
   return point
 }
 function plant(f,at,heading){
   f.p.copy(at)
   f.yaw=heading
   f.angle=0
 }
 function reset(w){
   const {s:visitorAt}=station(w.at)
   s=goal=clamp(visitorAt+7.42,start,finish)
   t=w.clock||0;turn=look=tilt=speed=strength=shift=lean=signal=idle=next=0
   yaw=track(s).axis-(s===start?1.55:0)
   if(s===finish)yaw=facing
   for(let i=0;i<2;i++)plant(feet[i],stepTo(i,s,yaw),yaw)
   swing=null;visitor=w
 }
 function update(w,dt){
   if(visitor!==w)reset(w)
   t+=dt
   const {s:along,d:away}=station(w.at)
   if(away<10.3)goal=max(goal,along>stations.end-8.3?finish:min(finish,along+7.46))
   const gap=max(0,goal-s)
   const swingIn=1-smoothstep(abs(wrap(track(s).axis-yaw)),.33,1.23)
   const desired=min(2.12,gap*1.26)*(s>finish-3?1:swingIn)
   speed=toward(speed,desired,dt*(desired>speed?2.13:3.38))
   s=min(finish,s+speed*dt)
   const {p,axis}=track(s)
   const x=w.at.x*unitM-p.x,z=w.at.z*unitM-p.z
   const a=atan2(x,z),distance=hypot(x,z)
   const atEnd=smoothstep(s,finish-2.8,finish)
   const wait=smoothstep(idle,.38,1.89)*(1-smoothstep(distance,9.,17.))
   const glance=wrap(a-axis)
   const stop=s<start+.15&&gap<.14
   const glanceSide=s<start+4?-1:1
   // Keep one winding direction while turning to look over a shoulder.
   const target=axis+(stop?glanceSide*min(1.78,abs(glance)):atEnd*wrap(facing-axis))
   turn=chase(turn,clamp(wrap(target-yaw)*3.41,-1.63,1.63),7.41,dt)
   yaw+=turn*dt
   idle=speed<.11?idle+dt:0
   const attend=max(wait,.54*atEnd,.77*(1-smoothstep(s,start,start+4)))
   const difference=wrap(a-yaw)
   const aim=abs(difference)>2.57?1.11*glanceSide:clamp(difference,-1.22,1.22)
   look=chase(look,aim*attend,3.61,dt)
   tilt=chase(tilt,atan2(1.7,max(1.2,distance))*attend,2.7,dt)
   signal=chase(signal,(1.-atEnd)*wait*.73*(.71+.23*sin(idle*1.68)),2.55,dt)
   strength=chase(strength,clamp(speed*.51,0,1),5.43,dt)
   if(!swing){
      // The landing point is fixed at lift-off. A change of mind can
      // shorten the following stride, never slide the planted sole.
      const f=feet[next]
      const duration=lerp(.412,.354,smoothstep(speed,.35,2.1))
      const expected=speed+.64*min(max(0,desired-speed),2.13*duration)
      const advance=min(goal,s+expected*duration*1.42)
      const direction=yaw+turn*duration*.73+wrap(track(advance).axis-axis)*.51
      const dst=stepTo(next,advance,direction)
      if(dst.distanceTo(f.p)>.084||abs(wrap(direction-f.yaw))>.24){
         swing={f,from:f.p.clone(),source:f.yaw,dst,direction,duration,age:0}
         next=1-next
      }else if(feet[1-next].p.distanceTo(stepTo(1-next,s,yaw))>.134)next=1-next
   }
   let transfer=0,balance=0
   if(swing){
      const {f,from,source,dst,direction,duration}=swing
      swing.age+=dt
      const u=min(swing.age/duration,1),k=smoothstep(u,.015,.976)
      const lift=sin(PI*u)**1.4
      f.p.copy(from).lerp(dst,k)
      f.p.y+=lift*(.095+.101*strength)
      f.angle=.15*sin(tau*u)*lift
      f.yaw=source+wrap(direction-source)*k
      transfer=f.side*(k*2-1)
      balance=-f.side*lift
      if(u>=1){plant(f,dst,direction);swing=null}
   }
   shift=chase(shift,transfer,21.,dt)
   lean=chase(lean,balance,16.2,dt)
   root.position.copy(p)
   hip.position.set(.056*lean,1.482-.074*strength+.045*abs(lean)+.008*sin(t),.016)
   pose(bones,t,yaw,look,tilt,strength,shift,lean,signal)
   for(const f of feet){
      const foot=f.local??=v()
      foot.copy(f.p).sub(p).applyAxisAngle(vertical,-yaw)
      const l=(foot.x-.24*f.side-hip.position.x)**2+(foot.z-.016)**2
      hip.position.y=min(hip.position.y,foot.y+.207+sqrt(max(0,1.313**2-l)))
   }
   for(const f of feet)anchorLeg(bones,f.side,f.local,wrap(f.yaw-yaw),f.angle)
   return api
 }
 update({at:v(route[4][0]/unitM,groundM/unitM,route[4][2]/unitM)},0)
 return api
}
