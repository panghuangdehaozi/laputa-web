import * as T from 'three'
const V=(...v)=>new T.Vector3(...v)
const {sin,cos,floor,ceil,PI,min}=Math

// A folded leaf has a raised midrib, a rolled lower edge and a tapered
// tip. The same small sprays are instanced only within the upper boughs.
function sprig(){
   const p=[],ink=[],ids=[]
   const put=(v,a,b,k)=>{
      p.push(v.x,v.y,v.z);ink.push(a,b,k)
      return p.length/3-1
   }
   const stick=(a,b,r)=>{
      const base=p.length/3
      const axis=b.clone().sub(a).normalize()
      const u=V(0,1,0).cross(axis).normalize(),v=axis.clone().cross(u)
      for(let i=0;i<3;i++){
         const q=u.clone().multiplyScalar(r*cos(i*2*PI/3)).addScaledVector(v,r*sin(i*2*PI/3))
         put(a.clone().add(q),0,-1,.42+.12*i)
         put(b.clone().addScaledVector(q,.72),0,-1,.46+.12*i)
         const j=base+2*i,k=base+2*((i+1)%3)
         ids.push(j,k,j+1,k,k+1,j+1)
      }
   }
   const leaf=(a,dir,length,turn,k)=>{
      dir.normalize()
      const across=V(0,1,0).cross(dir).normalize().applyAxisAngle(dir,turn)
      const N=dir.clone().cross(across).normalize()
      const pt=(t,u)=>a.clone().addScaledVector(dir,length*t)
         .addScaledVector(across,length*(u*.278+t*t*.104*cos(3*turn)))
         .addScaledVector(N,length*(.206*sin(3.42*t)-.117*t*t-.085*Math.abs(u)))
      let last=put(a,0,0,k)
      for(let i=0;i<2;i++){
         const t=i?.713:.329,w=i?.716:1
         const l=put(pt(t,-w),-w,t,k*.854)
         put(pt(t+.041,0),0,t,k*1.08)
         put(pt(t,w),w,t,k)
         if(!i)ids.push(last,l,l+1,last,l+1,l+2)
         else for(let j=0;j<2;j++)ids.push(last+j,l+j,l+j+1,last+j,l+j+1,last+j+1)
         last=l
      }
      const tip=put(pt(1,0),0,1,k*1.112)
      ids.push(last,tip,last+1,last+1,tip,last+2)
   }
   const root=V(0,-.018,-.071),hinge=V(.004,.014,.003)
   stick(root,hinge,.0031)
   for(const side of [-1,1]){
      const stem=t=>V(side*(.098*t+.011*sin(3.2*t)),.011+.061*t-.057*t*t,
         t*(side>0?.158:.106)+.008*sin(t*4.4))
      const base=stem(.481),end=stem(1)
      stick(hinge,base,.0021);stick(base,end,.00147)
      for(let j=0;j<8;j++){
         const sign=j%2?1:-1,t=.052+.116*j
         const dir=V(side*.52+sign*.916,.079+.481*sin(2.82*j+side),.76-sign*side*.571)
         leaf(stem(t),dir,.049+.018*cos(.84*j+side)+.009*sin(t*PI),
            .762*sin(j*2.111+side),.748+.223*t+.079*sin(j*2.59))
      }
      leaf(end,V(side,.364,1),.048,.587*side,1.111)
   }
   const g=new T.InstancedBufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('brush',new T.Float32BufferAttribute(ink,3))
   g.setIndex(ids)
   g.translate(-root.x,-root.y,-root.z)
   return g
}

// A handful of true leaf blades on the outside of each painted mass.
// This smaller fork can be carried much farther from the lens than the
// close mesh. Its two ranks start on the same stem as their own midribs.
function switchLeaf(){
   const p=[],ink=[],ids=[]
   function add(x,y,z,a,b,light){
      p.push(x,y,z);ink.push(a,b,light)
      return p.length/3-1
   }
   const stem=t=>[.014*t,.073*t,.226*t]
   for(const t of [0,1]){
      for(const s of [-1,1])add(.014*t+s*.0024,.073*t,.226*t,0,-1,.753)
   }
   ids.push(0,2,1,1,2,3)
   for(let i=0;i<8;i++){
      const sign=i%2?-1:1
      const [x,y,z]=stem(.093+.128*i)
      const yaw=sign*(i===7?.174:1.545-.081*i)
      const length=.073+.021*sin(i*1.565)-.012*i/7
      const a=sin(yaw)*length,b=cos(yaw)*length
      const lift=length*cos(i*2.71)*.383
      const value=.819+.159*i/7
      let start=add(x,y,z,0,0,value*.786)
      for(let j=-1;j<=1;j++){
         const across=.313*j,along=.453+.071*sign*j
         add(x+along*a+across*b,y+along*lift+(.281-.106*j*j)*length,
             z+along*b-across*a,j,along,value*(1.137-.083*j-.123*j*j))
      }
      add(x+a,y+lift-length*.123,z+b,0,1,value*1.123)
      ids.push(start,start+1,start+2,start,start+2,start+3,
               start+1,start+4,start+2,start+2,start+4,start+3)
   }
   const g=new T.InstancedBufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('brush',new T.Float32BufferAttribute(ink,3))
   g.setIndex(ids)
   return g
}

// At the bough scale gusts travel in broad, slow bands. The small
// oscillation belongs to the outer sprays. This exact field is sampled
// by both the primary crown and the leaf blades attached to it.
export const crownBreeze=`
float boughWind(float phase,float crown,float time){
   // Blend amplitudes. Varying the time rate with height would shear
   // neighbouring vertices more and more during a long visit.
   float leaves=.63*sin(phase-1.49*time)+.32*sin(1.617*phase-2.9*time)+.12*sin(7.23*phase+3.03*time);
   float gust=.72*sin(.349*phase-.716*time)+.29*sin(.712*phase-1.497*time);
   return mix(leaves,gust+.14*leaves,crown);
}
float leafBend(float wind,float crown,float sprig){
   return wind*(.007+.112*crown+sprig*(.013+.049*crown));
}`

export function leafPaint(env){
   return new T.ShaderMaterial({
      uniforms:{uTime:env.uTime,uWalker:env.uWalker,uSun:env.uSun,uHour:env.uHour},
      side:T.DoubleSide,
      vertexShader:`
         ${crownBreeze}
         attribute vec4 anchor;
         attribute vec3 brush;
         uniform float uTime;
         uniform vec4 uWalker;
         varying vec3 local;
         varying vec3 world;
         varying float hue;
         void main(){
            vec3 p=anchor.xyz;
            float seed=fract(anchor.w);
            float wave=dot(p.xz,vec2(.71,-.43))+.17*p.y;
            // Stem and leaf must sample the same wind as their own host.
            float crown=smoothstep(42.,56.,p.y);
            float wind=boughWind(wave,crown,uTime);
            float sway=leafBend(wind,crown,mod(anchor.w,2.)>1.?0.:1.);
            float reach=distance(p,cameraPosition);
            float visible=smoothstep(.195,.456,reach)*(1.-smoothstep(1.62,2.52,reach));
            // Lower boughs have shorter stems and lose detail sooner.
            if(p.y<39.)visible*=.72*(1.-smoothstep(.98,1.91,reach));
            if(anchor.w>=2.)visible=.839*smoothstep(.73,1.86,reach)*(1.-smoothstep(4.52,7.97,reach));
            if(uWalker.w>.5){
               vec3 ray=cameraPosition-uWalker.xyz-vec3(0.,.093,0.);
               float d=clamp(dot(cameraPosition-p,ray)/max(.0001,dot(ray,ray)),0.,1.);
               visible*=smoothstep(.197,.383,length(cameraPosition-p-d*ray));
            }
            float turn=6.283185*seed+.117*wind;
            float bend=.742*sin(8.36*seed)+.121*sin(2.16*uTime+turn);
            vec3 q=position;
            q.y+=.0063*(q.z+.07)*sin(wave*1.7+q.x*14.-uTime*3.21);
            q.yz=mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*q.yz;
            q.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*q.xz;
            p+=vec3(1.,-.041*wind,.323)*sway;
            if(anchor.w>=2.)q.z*=.752+.334*fract(13.73*seed);
            p+=q*visible*(.726+.442*fract(24.316*seed));
            local=brush;world=p;
            hue=fract(14.713*seed);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
         }`,
      fragmentShader:`
         varying vec3 local,world;
         varying float hue;
         uniform vec3 uSun;
         uniform float uHour;
         void main(){
            vec3 n=normalize(cross(dFdx(world),dFdy(world)));
            float key=abs(dot(n,uSun));
            float dappling=.5+.5*sin(dot(world,vec3(2.76,-3.35,1.17))+sin(world.z*5.8+world.y*1.79));
            float sun=smoothstep(.38,.924,.39*key+.32*hue+.42*dappling);
            float tip=.33+.67*local.y;
            float v=abs(local.x);
            float stroke=abs(fract(local.y*5.7-v*.725)-.5);
            float edge=1.-smoothstep(.013,.057+min(.38,fwidth(v)),v);
            float vein=(1.-smoothstep(.017,.094+fwidth(stroke),stroke))*(1.-smoothstep(.017,.23,fwidth(v)));
            vec3 c=mix(vec3(.036,.168,.162),vec3(.201,.417,.18),.62*hue+.38*key);
            c=mix(c,vec3(.62,.728,.214),.85*sun*tip);
            c+=vec3(.293,.267,.098)*(.38*edge+.23*vein)*tip;
            if(local.y<0.)c=vec3(.207,.205,.115)+.13*sun;
            c*=local.z*(.816+.193*dappling);
            c=mix(c,c*vec3(1.03,.774,.624),uHour);
            gl_FragColor=vec4(c,1.);
         }`
   })
}

// Bucket samples of existing leaf clusters. The index is lazy, fixed in
// world space and independent of the camera path and frame rate.
const pitch=1.086
const key=(x,y,z)=>(x*128+y)*128+z
function clusters(mesh,stems,cells=new Map(),stride=36){
   if(!mesh)return cells
   const g=mesh.geometry,P=g.attributes.position.array,I=g.index.array
   let seed=4731
   const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   const attach=(x,y,z,sample)=>{
      const k=key(floor(x/pitch),floor(y/pitch),floor(z/pitch))
      let rows=cells.get(k)
      if(!rows){rows=[];cells.set(k,rows)}
      rows.push(x,y,z,sample)
   }
   // Pin the first petioles to vertices on live forks. These stay
   // connected as the outline of each distant painted tuft falls away.
   const stem=stems?.geometry.attributes.position
   if(stem)for(let j=0;j<stem.count;j+=4+floor(3*next())){
      attach(stem.getX(j),stem.getY(j),stem.getZ(j),1+next())
   }
   for(let i=0;i<I.length-2;i+=stride){
      const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3
      const u=next(),v=next()*(1-u),w=1-u-v
      const x=P[a]*u+P[b]*v+P[c]*w,y=P[a+1]*u+P[b+1]*v+P[c+1]*w,z=P[a+2]*u+P[b+2]*v+P[c+2]*w
      attach(x,y,z,next())
   }
   return cells
}
export function nearLeaves(scene,root,material,precompute=false){
   const mesh=root.getObjectByName('canopy_spray')
   if(!mesh)return ()=>{}
   const g=sprig(),capacity=4096
   const marks=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
   g.setAttribute('anchor',marks.setUsage(T.DynamicDrawUsage))
   const tips=new T.Mesh(g,material)
   tips.name='树梢 · 近叶';tips.visible=false;tips.frustumCulled=false
   const mid=switchLeaf(),budget=7372
   const rim=new T.InstancedBufferAttribute(new Float32Array(budget*4),4)
   mid.setAttribute('anchor',rim.setUsage(T.DynamicDrawUsage))
   const edges=new T.Mesh(mid,tips.material)
   edges.name='庭树 · 轮廓叶';edges.visible=false;edges.frustumCulled=false
   scene.add(tips,edges)
   let island,garden,amount=-1
   function orchard(){
      const cells=new Map()
      for(const name of ['arboretum','evergreen']){
         const find=id=>root.getObjectByName(name+'_'+id)
         clusters(find('spray'),find('twigs'),cells,36)
         clusters(find('camphor'),null,cells,21)
         clusters(find('sprigs'),null,cells,27)
      }
      return cells
   }
   // The player can discard immutable foliage buffers after GPU upload.
   // Extract both sets of attachment points before the first shadow pass.
   if(precompute){island=clusters(mesh,root.getObjectByName('canopy_twigs'));garden=orchard()}
   const last=V(0,-100,0),rotation=new T.Quaternion()
   // Include the complete sprig, its wind travel and the camera movement
   // allowed before the next rebuild. Never clip an individual leaflet.
   const crown=new T.Sphere(V(),.792)
   let fov=-1,aspect=-1
   return (camera,scale=1,hidden=false,bounds)=>{
      const p=camera.position
      tips.visible=edges.visible=false
      const high=p.y>=40
      if(hidden||!camera.isPerspectiveCamera||p.y<9||p.y>67)return
      if(high?Math.hypot(p.x+3,p.z+5)>38:Math.hypot(p.x,p.z)>54)return
      const index=high?(island??=clusters(mesh,root.getObjectByName('canopy_twigs'))):(garden??=orchard())
      if(amount!==scale||Math.abs(fov-camera.fov)>1.4||aspect!==camera.aspect||
         last.distanceToSquared(p)>.112**2||Math.abs(rotation.dot(camera.quaternion))<.99971){
         rotation.copy(camera.quaternion)
         fov=camera.fov;aspect=camera.aspect
         const reach=high?2.8:8.16
         const density=min(.931,scale*.874+.052)
         let r=0
         const lower=q=>floor((q-reach)/pitch),upper=q=>ceil((q+reach)/pitch)
         last.copy(p);amount=scale
         let count=0
         for(let i=lower(p.x);i<=upper(p.x);i++)
         for(let j=lower(p.y);j<=upper(p.y);j++)
         for(let k=lower(p.z);k<=upper(p.z);k++){
            const rows=index.get(key(i,j,k))
            if(!rows)continue
            for(let a=0;a<rows.length;a+=4){
               const x=rows[a],y=rows[a+1],z=rows[a+2],u=rows[a+3]
               const d=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2
               if(d>reach**2)continue
               const inner=count<capacity&&d<(high?7.84:4.41)&&u%1<min(.99,.131+scale*.947)
               const outer=!high&&r<budget&&d>.332&&u%1<density
               if(!inner&&!outer)continue
               crown.center.set(x,y,z)
               if(bounds&&!bounds.intersectsSphere(crown))continue
               if(inner)marks.setXYZW(count++,x,y,z,u)
               if(outer)rim.setXYZW(r++,x,y,z,u+2)
            }
         }
         g.instanceCount=count
         marks.needsUpdate=true
         mid.instanceCount=r
         if(r)rim.needsUpdate=true
      }
      tips.visible=g.instanceCount>0
      edges.visible=!high&&mid.instanceCount>0
   }
}
