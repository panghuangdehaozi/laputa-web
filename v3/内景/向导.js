import * as T from 'three'
import {gardenerSculpt,anchorLeg} from '../../v2/园丁.js'
import {route,lengths,stations,stepAt,shrine,portal,memorial,unitM,groundM} from '../中轴.js'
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
// A measured out-and-back route. Its clock belongs to the keeper, never
// to an arrival point, a selected player, or the opening of a door.
const patrol=new T.CatmullRomCurve3([
  portal(2.32,0,21.6),portal(2.48,0,36),portal(2,0,52),portal(2.58,0,60.8),
  shrine(-38.2,0,108.8),shrine(-28,0,94.3),shrine(-15,0,84.6),
  shrine(-5,0,77.8),shrine(2.08,0,73.36),shrine(4.34,0,66.58)
].map(p=>v(...p)))
patrol.arcLengthDivisions=2048
const finish=patrol.getLength()
function track(s){
 const p=patrol.getPointAt(clamp(s/finish,0,1))
 const d=patrol.getPointAt(min(1,(s+.65)/finish)).sub(patrol.getPointAt(max(0,(s-.65)/finish)))
 return {p,axis:atan2(d.x,d.z)}
}

function assemble(group,packet,asleep=false){
 // Workshop positions are already expressed in the local frame of each
 // joint. Identity inverse binds preserve the sculpt's metal panel seams.
 const {body,joints}=packet?{joints:packet.joints,body:{geometry:packet.rig?.geometry||revive(packet.body)}}:gardenerSculpt()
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
      if(type<1.1){c.r*=.51;c.g*=.72;c.b*=.9}
      else if(type<3){c.r*=.79;c.g*=.97;c.b*=1.12}
      c.toArray(tint,i*3)
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    g.deleteAttribute('links')
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:.14,side:T.DoubleSide})
 // All oxidation is sampled in each machined part's resting coordinates.
 // A spot of verdigris moves with its plate, even when the arm curls.
 mat.defines={HUSK:+asleep}
 mat.onBeforeCompile=s=>{
    s.vertexShader='attribute vec4 glaze; varying vec4 ox;varying float plateSeed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ox=vec4(position,glaze.w);
      plateSeed=skinIndex.x*2.734;
      if(glaze.w>5.9){
        transformed.xz+=position.xz*.017;
        transformed.y+=.009*sin(position.x*14.+position.z*9.)+.009;
      }`)
    s.fragmentShader=`
      varying vec4 ox;varying float plateSeed;
      float crust(vec2 p){
        vec2 f=fract(p),i=floor(p); f=f*f*(3.-2.*f);
        vec4 k=dot(i,vec2(1.,113.))+vec4(0.,1.,113.,114.);
        vec4 n=fract(sin(k)*43758.535);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 q=ox.xyz;
      vec2 uvStone=vec2(q.x+.74*q.z,q.y-.43*q.z)*12.+vec2(plateSeed,-plateSeed*.49);
      float chips=crust(uvStone*11.);
      float wear=.50*crust(uvStone*.53)+.29*crust(uvStone*1.93)+.13*crust(uvStone*5.)+.08*chips;
      if(ox.w>5.9){
         float tip=smoothstep(.51,.99,q.y+.061*sin(18.*q.x+q.z*27.));
         diffuseColor.rgb*=mix(vec3(.32,.44,.41),vec3(.77,1.05,.93),tip)*(.387+1.12*wear);
         diffuseColor.rgb+=vec3(.133,.157,.028)*smoothstep(.04,.296,ox.w-6.)*tip;
      }else if(ox.w<2.9){
         float metal=step(.019,diffuseColor.g);
         float foundry=.5+.5*sin(plateSeed*2.491+.27);
         float rust=smoothstep(.559,.705,wear+.09*(foundry-.52))*metal;
         float fleck=smoothstep(.76,.93,chips)*smoothstep(.56,.68,wear);
         float lip=pow(1.-min(1.,abs(vNormal.z)),3.);
         vec3 patina=vec3(.04,.115,.078);
         // Wind-polished edges, rubbed horizontal marks and dark rain
         // streaks use individual plate coordinates, even on repeated cuffs.
         float brushing=crust(vec2(uvStone.x*.66,q.y*185.+plateSeed));
         float trails=crust(vec2(uvStone.x*3.6+.06*chips,uvStone.y*.41));
         float cut=crust(vec2(4.91*uvStone.x+uvStone.y,1.69*uvStone.y));
         float scratch=smoothstep(.75,.875,cut)*smoothstep(.31,.73,trails);
         diffuseColor.rgb*=.78+brushing*.16+trails*.17+.129*foundry;
         #if HUSK == 1
            float scale=smoothstep(.395,.603,.82*wear+.18*trails);
            vec3 violet=mix(vec3(.031,.027,.044),vec3(.096,.087,.125),.56*wear+.28*trails+.16*brushing);
            diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.403,.47,.703),violet,.71*metal);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.114,.044,.021),scale*.49*metal);
            patina=mix(vec3(.028,.061,.032),vec3(.055,.116,.066),chips);
            rust=smoothstep(.492,.641,wear+.066*(trails-.5))*metal;
            fleck*=.42;
         #else
            if(ox.w<1.13)diffuseColor.rgb*=mix(vec3(.918,.719,.678),vec3(1.19,.929,.893),foundry);
            diffuseColor.rgb+=metal*scratch*vec3(.138,.098,.066);
         #endif
         diffuseColor.rgb*=.69+.55*wear+.12*chips;
         diffuseColor.rgb=mix(diffuseColor.rgb,patina,rust*.74);
         diffuseColor.rgb*=1.-.271*metal*smoothstep(.566,.769,trails)*smoothstep(.451,.739,wear);
         diffuseColor.rgb+=metal*(vec3(.028,.032,.022)*lip+vec3(.12,.084,.044)*fleck);
      }
      #if HUSK == 1
         if(abs(ox.w-4.)<.11)diffuseColor.rgb=vec3(.012,.006,.006);
      #endif
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=ox.w>5.9?.94:ox.w>2.91&&ox.w<3.1?.31:.358+.414*wear;
    `).replace('#include <opaque_fragment>',`
      #if HUSK == 0
         if(abs(ox.w-4.)<.11)outgoingLight+=diffuseColor.rgb*1.27;
      #endif
      outgoingLight+=diffuseColor.rgb*(ox.w>5.9?.27:.20);
      // Broad strokes of the skylight bend around the cuffs. Use a
      // world-space reflection so the sweep remains fixed to the room.
      vec3 keeperView=normalize(vViewPosition);
      vec3 polished=inverseTransformDirection(reflect(-keeperView,normal),viewMatrix);
      float rim=pow(1.-clamp(dot(keeperView,normal),0.,1.),2.68);
      float key=dot(polished,normalize(vec3(-.519,.733,.41)));
      float flash=smoothstep(.59,.97,key+.11*(chips-.5));
      float vault=smoothstep(.03,.55,polished.y+.072*wear);
      if(ox.w<2.95){
         float bronze=smoothstep(.011,.05,diffuseColor.g);
         float sheen=(1.-.74*smoothstep(.482,.751,wear))*(.72+.24*chips);
         #if HUSK == 1
            // Dead sockets stay dark. A cool rim separates limbs from
            // the root, and broken patches of warmer light find the face.
            vec3 dapple=mix(vec3(.033,.043,.061),vec3(.168,.153,.091),flash);
            outgoingLight+=bronze*sheen*dapple*(.139+.675*vault);
            outgoingLight+=vec3(.036,.083,.093)*rim*(.61+.39*wear);
         #else
            outgoingLight+=bronze*sheen*(vec3(.051,.057,.069)*vault
              +vec3(.213,.172,.087)*flash+vec3(.295,.234,.151)*smoothstep(.91,1.,key));
            outgoingLight+=vec3(.069,.105,.122)*rim*(.54+.46*vault);
            outgoingLight*=.875+.194*max(vault,rim);
         #endif
      }else if(ox.w>5.9){
         outgoingLight*=.79+.343*smoothstep(.23,.765,wear);
         outgoingLight+=vec3(.073,.108,.024)*rim*(.22+wear);
      }else if(ox.w>5.18&&ox.w<5.4){
         float vane=crust(vec2(q.x+q.z*.33,q.y-.327*q.z)*vec2(262.,106.));
         outgoingLight*=vec3(1.,.924,.771)*(.64+.36*vane+.19*vault);
         outgoingLight+=vec3(.15,.097,.032)*rim;
      }
      #include <opaque_fragment>`)
 }
 const rig=new T.SkinnedMesh(g,mat)
 rig.add(bones.root)
 rig.bind(new T.Skeleton(list,bind),new T.Matrix4())
 rig.frustumCulled=asleep
 rig.castShadow=asleep
 rig.receiveShadow=true
 rig.name=asleep?'树下 · 留守者':'园丁'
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
 const api={bones,rig,joints,update,sleep:()=>assemble(group,{rig,joints},true),get speed(){return speed},get station(){return s}}
 let s=4.8,goal=finish,speed=0,yaw=track(s).axis,turn=0,t=0,look=0,tilt=0,idle=0
 let greet=false,waiting=0,shoulder=1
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
 function update(w,dt,other){
   t+=dt
   const dx=p=>p.at.x*unitM-root.position.x,dz=p=>p.at.z*unitM-root.position.z
   const range=p=>!p||p.nav&&p.nav.room!=='grove'||abs(p.at.y*unitM-groundM)>4?Infinity:hypot(dx(p),dz(p))
   const visitor=range(other)<range(w)?other:w
   const distance=range(visitor)
   if(distance<4.86)greet=true
   if(distance>7.25)greet=false
   const gap=abs(goal-s)
   if(gap<.016&&!greet){
      waiting+=dt
      if(waiting>(goal?7.8:3.6)){goal=goal?0:finish;waiting=0}
   }
   const direction=goal?1:-1
   const axis0=track(s).axis+(goal?0:PI)
   const forward=1-smoothstep(abs(wrap(axis0-yaw)),.3,1.04)
   const pace=(1.46+.133*sin(s*.29)+.074*sin(s*.91))*forward
   const desired=greet?0:min(pace,gap*2.45)
   speed=toward(speed,desired,dt*(desired>speed?1.94:3.34))
   s=toward(s,goal,speed*dt)
   const {p,axis}=track(s)
   const straight=axis+(goal?0:PI)
   const a=visitor?atan2(dx(visitor),dz(visitor)):straight
   const end=smoothstep(waiting,.56,2.32)
   const target0=straight+end*wrap((goal?memorial.angle-2.6:PI*.48)-straight)
   // A planted foot anchors a turn. Keep the same shoulder leading if
   // a visitor circles behind the keeper during the turn.
   const delta=wrap(a-yaw)
   if(!greet||abs(delta)<2.45)shoulder=delta>0?1:-1
   const gaze=abs(delta)>2.79?shoulder*abs(delta):delta
   const attend=greet?smoothstep(idle,.08,.87):0
   const angle=wrap(target0-yaw)
   const target=lerp(abs(angle)>2.94?direction*abs(angle):angle,gaze*.78,attend)
   turn=chase(turn,clamp(target*2.94,-1.44,1.44),7.41,dt)
   yaw+=turn*dt
   // A pause at the far end of the route does not consume a greeting.
   // Only time spent at rest with a visitor counts towards this beat.
   idle=greet&&speed<.11?idle+dt:0
   look=chase(look,greet?clamp(gaze,-1.16,1.16):.28*sin(.49*t)+turn*.24,3.61,dt)
   tilt=chase(tilt,greet?atan2(1.7,max(1.2,distance)):end*.27,2.7,dt)
   const greeting=attend*smoothstep(idle,.65,1.8)*(1-smoothstep(idle,3.4,6.4))
   signal=chase(signal,.71*greeting+.28*end,2.55,dt)
   // Reserve the wave once the keeper opens its hand. Don't swap
   // speakers halfway through a gesture if the two children trade places.
   if(!greet||idle>5.39)nav.keeperOffer=null
   else if(greeting>.102&&nav.keeperOffer==null){
      // Beside a fallen sentinel the nearer child may have no elbow
      // room. Let the other answer before committing either gesture.
      const second=visitor===w?other:w
      const clear=p=>!nav.contact?.(p.at.x,p.at.y,p.at.z,.061)
      const reply=range(second)<6.2&&!clear(visitor)&&clear(second)?second:visitor
      nav.keeperOffer=!!reply.boy
   }
   strength=chase(strength,clamp(speed*.64,0,1),5.43,dt)
   if(!swing){
      // The landing point is fixed at lift-off. A change of mind can
      // shorten the following stride, never slide the planted sole.
      const f=feet[next]
      const duration=lerp(.412,.354,smoothstep(speed,.35,2.1))
      const expected=speed+.64*min(max(0,desired-speed),2.13*duration)
      const advance=toward(s,goal,expected*duration*1.42)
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
 root.position.copy(track(s).p)
 nav.keeper=root.position
 for(let i=0;i<2;i++)plant(feet[i],stepTo(i,s,yaw),yaw)
 update(null,0)
 return api
}
