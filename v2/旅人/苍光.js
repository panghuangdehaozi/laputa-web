import {waterLevelAt} from './掠水.js'
import * as T from 'three'
import {stoneProfile} from './石型.js'
import {unit} from './pattern.js'
const {sin,cos,PI,min,max,hypot}=Math
const {smoothstep,lerp}=T.MathUtils
const point=()=>new T.Vector3()

// One wearer has a pendant sewn into the model. With the other, the
// stone floats free in front of the waistcoat. Reuse the exact cut, so
// the small object holding the light has a silhouette in profile too.
function freeStone(scene){
   const profile=stoneProfile.map(([rY,r])=>new T.Vector2(r,rY+13.92))
   const cut=new T.LatheGeometry(profile,24)
   const P=cut.attributes.position
   for(let i=0;i<P.count;i++){
      const [,rx,rz]=stoneProfile[i%stoneProfile.length]
      P.setZ(i,P.getZ(i)*rz/rx)
   }
   cut.computeVertexNormals()
   // The first and last longitudes of the closed lathe share the seam.
   const N=cut.attributes.normal,n=new T.Vector3(),q=n.clone()
   for(let a=0,b=P.count-stoneProfile.length;b<P.count;a++,b++){
      n.fromBufferAttribute(N,a).add(q.fromBufferAttribute(N,b)).normalize()
      N.setXYZ(a,n.x,n.y,n.z)
      N.setXYZ(b,n.x,n.y,n.z)
   }
   const mat=new T.ShaderMaterial({
      vertexShader:`
        varying vec3 facet,eye;
        void main(){
           vec4 mv=modelViewMatrix*vec4(position,1.);
           facet=normalMatrix*normal;
           eye=-mv.xyz;
           gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec3 facet,eye;
        void main(){
           vec3 n=normalize(facet);
           float k=abs(dot(n,normalize(eye)));
           float glint=pow(max(0.,dot(n,vec3(-.506,.581,.637))),47.);
           vec3 blue=mix(vec3(.006,.119,.478),vec3(.038,.798,1.19),smoothstep(.2,.933,k));
           float flare=exp(-9.2*(1.-k));
           vec3 pool=vec3(.027,.18,.184)*exp(-19.*abs(k-.636));
           gl_FragColor=vec4(blue+pool+vec3(.862,.802,.67)*(.891*flare+.76*glint),1.);
        }`
   })
   const stone=new T.Mesh(cut,mat)
   stone.name='浮空飞行石'
   stone.visible=false
   scene.add(stone)
   return stone
}
function landingRing(scene){
   const uniforms={pulse:{value:0},gain:{value:0}}
   const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
      vertexShader:`
        varying vec2 q;
        void main(){
           q=uv*2.-1.;
           gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float pulse,gain;
        varying vec2 q;
        void main(){
           float r=length(q);
           float reflection=(exp(-5.1*r*r)-.0061)*(.71+.044*pulse);
           float light=max(0.,reflection+.29*exp(-15.4*r*r));
           gl_FragColor=vec4(.061,.576,.984,light*gain);
        }`
   })
   const ring=new T.Mesh(new T.PlaneGeometry(2,2),mat)
   ring.name='滑翔落点'
   ring.rotation.x=-PI/2
   ring.visible=false;ring.renderOrder=10
   scene.add(ring)
   return (w,jewel,power)=>{
      ring.visible=false
      // Use the same envelope as the raised stone, including its last
      // fraction of a second as the knees take the weight on landing.
      if(!w||power<=.006)return
      const {y}=w.at,x=lerp(w.at.x,jewel.x,.46),z=lerp(w.at.z,jewel.z,.46)
      const h=w.nav.probe(x,z,y,.02,4)
      if(!Number.isFinite(h)||y-h>=4)return
      const far=smoothstep(y-h,0,2.4),pulse=sin(3.2*w.clock)
      ring.position.set(x,max(h,waterLevelAt(x,h,z))+.004,z)
      ring.scale.setScalar((.153+.071*far)*(1+.019*pulse))
      uniforms.pulse.value=pulse
      uniforms.gain.value=(.163-.129*far)*(.92+.08*pulse)*power*(1-smoothstep(y-h,1.8,4))
      ring.visible=true
   }
}

// Positions and widths are in world units. Only the final width expansion
// is view-facing so the light keeps its footprint at grazing angles.
export function skyStone(scene){
   const steps=27,dust=36,halos=4
   const count=4*(steps+1)+4*(dust+halos)
   const g=new T.BufferGeometry()
   const attr=(name,n,live=true)=>{
      const a=new T.BufferAttribute(new Float32Array(count*n),n)
      if(live)a.setUsage(T.DynamicDrawUsage)
      g.setAttribute(name,a)
      return a
   }
   const pos=attr('position',3),ray=attr('ray',3),offset=attr('edge',2,false),style=attr('style',3)
   const ids=[]
   for(let side=0;side<2;side++)for(let i=0;i<=steps;i++){
      const j=2*(side*(steps+1)+i)
      offset.setXY(j,-1,i/steps);offset.setXY(j+1,1,i/steps)
      if(i<steps)ids.push(j,j+1,j+3,j,j+3,j+2)
   }
   for(let j=4*(steps+1);j<count;j+=4){
      for(let i=0;i<4;i++)offset.setXY(j+i,i&1?1:-1,i&2?1:-1)
      ids.push(j,j+1,j+3,j,j+3,j+2)
   }
   g.setIndex(ids)
   const mat=new T.ShaderMaterial({
      depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.CustomBlending,
      blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
      // The painted sky is composited *after* the city. Accumulate coverage
      // on clear pixels too, or the pendant cuts out over clouds and gaps.
      blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
      uniforms:{power:{value:0},flow:{value:0},rush:{value:0},pulse:{value:1}},
      vertexShader:`
       attribute vec2 edge;
       attribute vec3 ray,style;
       varying vec2 edgeUV;
       varying float alpha,group,obscured;
       void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          float k=length(modelViewMatrix[0].xyz)*style.x;
          float nearFade=smoothstep(.063,.235,-mv.z);
          if(style.z==3.)k*=nearFade;
          obscured=0.;
          if(style.z==4.){
             vec3 forward=normalize((modelViewMatrix*vec4(ray,0.)).xyz);
             float front=smoothstep(-.57,.79,dot(forward,normalize(-mv.xyz)));
             // The backlight can read past the shoulders. When the
             // stone is in front, preserve the face and local cloth colour.
             obscured=1.-front;
             k*=1.-.472*front;
          }
          vec2 dir=(modelViewMatrix*vec4(ray,0.)).xy;
          vec2 normal2=vec2(dir.y,-dir.x)*inversesqrt(max(1.e-10,dot(dir,dir)));
          mv.xy+=k*(style.z<.5?normal2*edge.x:edge);
          // Tuck the glow into the crystal, behind its face. Keep depth
          // testing so neither a wall nor the body can show its core.
          if(style.z==2.)mv.z+=.00063;
          if(style.z==5.)mv.z+=.00027;
          edgeUV=edge;group=style.z;
          alpha=style.y*((style.z<.5||style.z==3.)?nearFade:1.);
          gl_Position=projectionMatrix*mv;
       }`,
      fragmentShader:`
       uniform float power,flow,rush,pulse;
       varying vec2 edgeUV;
       varying float alpha,group,obscured;
       void main(){
          // Perspective interpolation can move 2.0 or 4.0 by one ulp
          // between views. A glint must never shade as a large soft glow.
          float kind=floor(group+.5);
          vec2 v=edgeUV;
          float d=dot(v,v);
          vec3 blue=vec3(.046,.534,1.);
          vec3 cyan=vec3(.159,.838,1.);
          vec3 white=vec3(.835,.997,1.);
          vec3 c;
          if(kind<.5){
             float u=v.y;
             float line=v.x+.22*sin(12.*u-flow);
             float a=line*line;
             float silk=.73+.27*cos(16.*u-2.*flow+v.x*4.);
             float ends=smoothstep(0.,.14,u)*(1.-smoothstep(.19,.67,u));
             c=mix(cyan,white,.46)*(.32*exp(-3.6*a)+.68*exp(-16.*a))*silk*ends;
          }else if(kind==4.){
             // Broad blue scattering in the air. The two densities
             // breathe together instead of forming a hard expanding ring.
             float bloom=sin(3.14159*pulse);
             // Viewed over the shoulder, the figure eclipses the core.
             // Short broken rays feather out from that same point.
             vec2 u=v*inversesqrt(max(1.e-6,d));
             float fan=2.*u.x*u.y,lean=u.x*u.x-u.y*u.y;
             float blade=fan*fan*(.61+.39*lean)+.11*sin(flow*.66)*lean;
             float spoke=pow(max(0.,1.-abs(blade-.32)),7.);
             float shafts=obscured*(.458+.182*bloom+.058*rush)*spoke*max(0.,exp(-4.75*d)-.009);
             c=blue*max(0.,exp(-4.74*d)-.009)*(.603+.264*bloom+.292*obscured)
                +cyan*exp(-11.6*d)*(.38+.17*bloom+.932*obscured)
                +mix(cyan,white,.47)*shafts;
          }else if(kind==2.){
             vec2 q=abs(mat2(.98877,.14944,-.14944,.98877)*v);
             float len=max(q.x,q.y),width=min(q.x,q.y);
             float glint=exp(-(28.+39.*len)*width-3.44*len);
             c=mix(cyan,white,exp(-15.*d))*(glint+.36*exp(-47.*d));
          }else if(kind==3.){
             c=.66*cyan*exp(-4.5*d)+white*exp(-27.*d);
          }else if(kind==5.){
             c=mix(cyan,white,exp(-5.*d))*max(0.,exp(-6.8*d)-.0012);
          }else{
             c=cyan*max(0.,exp(-6.2*d)-.0021)+.41*white*exp(-26.*d);
          }
          float source=clamp(alpha*power,0.,1.);
          vec3 radiance=c*source;
          float opacity=kind==4.?.83+.29*obscured:kind==1.?.69:.26;
          gl_FragColor=vec4(radiance,min(1.,opacity*radiance.b));
       }`
   })
   mat.forceSinglePass=true
   const o=new T.Mesh(g,mat)
   o.name='飞行石流光'
   o.visible=false;o.frustumCulled=false;o.renderOrder=4
   scene.add(o)
   const ring=landingRing(scene),loose=freeStone(scene)
   const N=steps+1,last=point(),reverse=point(),right=point()
   const ribbons=Array.from({length:2},()=>Array.from({length:N},()=>({
      pos:point(),right:point(),wind:point(),age:0,bank:0,hover:0,dive:0
   })))
   const sparks=Array.from({length:dust},(_,i)=>({
      pos:point(),vel:point(),life:0,maxLife:.47+.13*cos(i*1.71),
      size:.0017+.00069*sin(i*4.88),seed:i*2.39996
   }))
   let sailing=null,activated=-1
   let particles=dust,head=0,length=0,owner=null,clock=0,dive=0,cursor=0
   function glow(x,y,z,r,opacity,kind=1){
      for(let k=0;k<4;k++){
         pos.setXYZ(cursor,x,y,z)
         style.setXYZ(cursor++,r,opacity,kind)
      }
   }
   function clear(){
      length=head=dive=0;owner=sailing=null
      for(const spark of sparks)spark.life=0
   }
   function update(w,jewel,dt,vx=0,vy=0,vz=0,twist=0,hurry=false){
      const strength=w?.actor.uniforms.rising.value.w||0
      ring(w,jewel,strength)
      o.visible=strength>.006
      loose.visible=o.visible&&!!w.boy
      if(loose.visible){
         loose.position.copy(jewel)
         loose.scale.setScalar(.1*unit*smoothstep(strength,.012,.31))
         loose.rotation.set(-.37+.16*sin(3.19*w.clock),w.heading+.34*sin(2.08*w.clock),.097*cos(w.clock*2.57),'YXZ')
      }
      if(!o.visible){if(owner)clear();return}
      mat.uniforms.power.value=strength
      const t=w.clock
      if(owner!==w.actor||last.distanceToSquared(jewel)>1||t<clock)clear()
      const leap=w.leap?.sailing?w.leap:null
      const grounded=!leap&&(w.stone||0)<.01
      if(leap&&leap!==sailing)activated=t
      sailing=leap
      mat.uniforms.pulse.value=leap?min(1,(t-activated)/.45):1
      dt=length?min(.135,max(0,t-clock)):0
      const speed=hypot(vx,vz)
      const hover=1-smoothstep(speed,.4,2.2)
      const boost=hurry?1-hover:0
      dive=length?lerp(dive,boost,1-Math.exp(-9*dt)):boost
      mat.uniforms.flow.value+=dt*(3.4+4.3*dive)
      mat.uniforms.rush.value=dive
      if(speed>.4)right.set(vz/speed,0,-vx/speed)
      else right.set(cos(w.heading),0,-sin(w.heading))
      reverse.set(right.z,0,-right.x)
      const inject=!length||dt>0
      if(inject){head=(head+N-1)%N;length=min(N,length+1)}
      owner=w.actor;clock=t;last.copy(jewel)
      cursor=0
      for(let lane=0;lane<2;lane++){
         const s=lane?1:-1,trail=ribbons[lane],start=cursor
         // Keep the direction and banking of each sample at emission. A
         // turn bends the leading end without rotating the older wake.
         const fresh=trail[head]
         fresh.pos.copy(jewel).addScaledVector(right,s*.028).addScaledVector(reverse,.015)
         fresh.pos.y-=.032
         fresh.right.copy(right)
         fresh.wind.copy(reverse).multiplyScalar(.065*(1-hover)+.24*dive)
         fresh.wind.y=.006*sin(t*4+s)
         fresh.bank=twist;fresh.hover=hover;fresh.dive=dive;fresh.age=0
         for(let i=0;i<N;i++){
            const node=trail[(head+min(i,length-1))%N]
            if(i>0&&i<length){
               node.pos.addScaledVector(node.wind,dt)
               node.age+=dt
            }
            const u=min(1,max(i/steps,node.age/.55)),f=sin(PI*u)
            const outer=max(-s*node.bank,0),bias=1+.32*outer-.18*max(s*node.bank,0)
            const phase=5.8*u-t*1.94
            const spread=s*bias*(.091*sin(u*2.38)+.013*f*sin(phase+s))*(1-.42*node.dive)
            const radius=s*(.063+.049*f),orbit=node.hover*smoothstep(u,0,.26)
            const x=lerp(node.pos.x+node.right.x*spread,jewel.x+radius*cos(phase),orbit)
            const z=lerp(node.pos.z+node.right.z*spread,jewel.z+radius*sin(phase),orbit)
            // Preserve turns in world XZ, but follow the falling waist in Y.
            // Saturate the vertical lag even in a steep accelerated dive.
            const lag=.006*Math.tanh((node.pos.y-jewel.y+.032)*25)
            const bank=.012*s*node.bank*f
            const drift=lag-.014*u+bank+.005*f*sin(phase+s)
            const y=jewel.y-.032+lerp(max(-.028,drift),-.043*f-.011*u+.007*f*cos(phase),node.hover)
            // A slow frame should not extend the visible tail through the camera.
            const life=i<length?1-smoothstep(node.age,.21,.51):0
            const fade=grounded?0:life*(.115+.013*cos(14.4*u-t*5.8+.19*s))*(1+.35*outer+.32*node.dive)*(1-.89*node.hover)
            for(let k=0;k<2;k++){
               pos.setXYZ(cursor,x,y,z)
               style.setXYZ(cursor++,(.0025+.0048*f)*bias*(1-.17*node.dive),fade,0)
            }
         }
         for(let n=start;n<cursor;n+=2){
            const a=max(start,n-2),b=min(cursor-2,n+2)
            const dx=pos.getX(b)-pos.getX(a),dy=pos.getY(b)-pos.getY(a),dz=pos.getZ(b)-pos.getZ(a)
            ray.setXYZ(n,dx,dy,dz);ray.setXYZ(n+1,dx,dy,dz)
         }
      }
      const {x,y,z}=jewel,wave=.5+.5*sin(4.13*t)
      for(let i=0;i<4;i++)ray.setXYZ(cursor+i,sin(w.heading),0,cos(w.heading))
      glow(x,y,z,.094+.004*wave,.431+.039*wave,4)
      glow(x,y,z,.032+.002*wave,.287)
      glow(x,y,z,.022+.005*wave,.69+.09*dive,2)
      glow(x,y,z,.0051+.0003*wave,.65,5)
      for(let i=0;i<particles;i++){
         const spark=sparks[i],{seed,pos:p,vel}=spark
         spark.life-=dt
         if(spark.life<=0){
            // Tiny embers leave the same source. Give them the motion
            // of the wearer first, then let the passing air draw them off.
            spark.life=spark.maxLife*(length===1?.1+.9*((i*.61803)%1):1)
            const a=seed+2.07*t
            const radius=.002+.004*(i%3)
            p.copy(jewel)
            p.x+=radius*sin(a);p.z+=radius*cos(a)
            p.y+=.003*cos(seed)
            vel.set(vx*.081+.069*sin(a),.037+.094*vy+.057*cos(seed),vz*.081+.069*cos(a))
         }
         const age=1-spark.life/spark.maxLife,phase=seed+3.9*t
         p.addScaledVector(vel,dt)
         p.x+=dt*.043*cos(phase);p.z+=dt*.043*sin(phase)
         p.y+=dt*age*.022
         const fade=sin(PI*age)
         glow(p.x,p.y,p.z,spark.size*fade,fade*(.54+.17*dive)*(i%3?.44:1),3)
      }
      pos.needsUpdate=ray.needsUpdate=style.needsUpdate=true
   }
   update.setQuality=scale=>{
      const next=Math.round(dust*scale)
      for(let i=particles;i<next;i++)sparks[i].life=0
      particles=next
      g.setDrawRange(0,6*(2*steps+halos+particles))
   }
   return update
}
