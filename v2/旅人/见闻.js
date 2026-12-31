import * as T from 'three'
import {waterDepthAt} from './掠水.js'
import {site} from '../园丁.js'
import {chime} from '../旧渡.js'
import {compass,apronRadius,atPad} from '../停机坪.js'

const key='laputa_v2_journal_v1'
// Heights are surveyed foot positions. The last column is the arrival
// bearing in degrees. Only entries with a bearing support fast travel.
export const landmarks=[
 ['meadow','树下草甸','风穿过树冠，草叶一齐转向了天空。',8.949,32.043,19.62,1.08,184.64],
 ['keeper','园丁的庭院','钢铁的手心里，藏着今天第一朵花。',8.89,32.03875,18.2,.96,-109],
 ['star','照星池','白昼的星星，沉在一池清水里。',20.2,32.042,-13.22,2.48,180],
 ['observatory','观星台','铜环转过一格，银河便近了一点。',-30.95,32.057,2,3.5,180],
 ['ford','断桥旧渡','桥在这里断了，钟声却走得很远。',-29.2,12.543,37,1.76,153],
 ['wind','看云台','云在脚下，海在云的另一面。',42.6,12.674,-23.6,1.22,119],
 ['lift','西门云梯','一条细细的缆绳，牵着两座城。',-48.96,12.816,10.446,1.52,-78],
 ['dock','北港泊岸','去码头等一艘从云海里升起的战舰。',0,1.262,-32.6,1.65,180],
 ['lotus','莲池','蜻蜓掠过，绿伞下的倒影轻轻摇晃。',17.3,32.035,19.65,4.58],
 ['koi','游鱼池','一尾红鱼，把塔影分成了两半。',24.35,32.035,-5.24,4.11],
 ['hangar','鼓翼机坪','草尖记得上一次起飞的风。',compass.x,compass.y-.083,compass.z,apronRadius],
 ['towers','东北双塔','两座塔之间，刚好容得下一片晚霞。',14.976,32.04,-21.385,2.65],
 ['roots','西庭垂根','老树的根须，也想够到云海。',-24.9,32.079,2.6,2.76],
 ['bough','云上树梢','这一枝离鸟儿的歌声最近。',2.90617,50.36857,-20.23832,1.35],
 ['garden','林下花园','树影深处，花开得很慢。',-4.34,32.138,-28.33,2.42],
 ['stairs','通天石阶','拾级而上，风也跟着轻了起来。',-8.87436,27.87538,34.71236,2.78],
 ['bridge','南水桥','水从桥下走，带去了春天的消息。',6.66,24.375,38.35,1.8],
 ['falls','跨瀑长阶','水声在左，彩虹有时在右。',-41.77109,17.25833,13.87399,1.98],
 ['lamps','引灯道','每一盏灯，都认得回家的路。',-33.95,1.259,-13.03,2.08],
 ['arches','三联港门','从第三道拱门看出去，天又宽了一些。',-3.15,1.258,-44.624,2.81]
].map(([id,name,subtitle,x,y,z,radius,az])=>({id,name,subtitle,x,y,z,radius,
   // Start below the gate crest. Keep the original radius and bearing
   // so the queue and the first step onto the bridge stay together.
   layer:y<10?'dock':'upper',fastTravel:az!=null,spawn:id==='dock'?[x,z,az,y,5,.62]:[x,z,az??0,y]}))

export const crystals=[
 ['star',20.2,32.042,-14],['keeper',8.89,32.03875,18.2],
 ['observatory',-30.95,32.057,2],['roots',-24.9,32.079,2.6],
 ['bough',2.90617,50.36857,-20.23832],['bridge',6.66,24.375,38.35],
 ['ford',-29.41239,12.54385,37.1982],['wind',43.02,12.689,-23.6],
 ['falls',-41.77109,17.25833,13.87399],['lamps',-33.95,1.259,-13.03]
].map(([id,x,y,z])=>({id,x,y,z,layer:y<10?'dock':'upper'}))

const dist2=(p,q)=>(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2
export function journal(storage){
 let saved
 try{
    if(storage===undefined)storage=globalThis.localStorage
    saved=JSON.parse(storage?.getItem(key))
 }catch{}
 const restore=(list,ids)=>new Set(list.filter(p=>Array.isArray(ids)&&ids.includes(p.id)).map(p=>p.id))
 const awards=[
    {id:'views',name:'拉普达旅记 · 圆满',subtitle:'二十处云间风景，都已留在风里。'},
    {id:'stones',name:'飞行石共鸣 · 圆满',subtitle:'整座天空之城，正轻轻回应你的光。'}
 ]
 const milestones=restore(awards,saved?.milestones)
 const seen=restore(landmarks,saved?.seen),lit=restore(crystals,saved?.lit)
 function save(){
    try{storage?.setItem(key,JSON.stringify({seen:[...seen],lit:[...lit],milestones:[...milestones]}))}catch{}
 }
 function discover(at){
    for(const p of landmarks)if(!seen.has(p.id)&&(p.id==='hangar'?atPad(at):dist2(at,p)<=p.radius*p.radius)){
       seen.add(p.id);save();return p
    }
 }
 function nearby(at,r=.22){
    for(const p of crystals)if(!lit.has(p.id)&&dist2(at,p)<=r*r)return p
 }
 function resonate(at,r=.22,quiet=false){
    const p=nearby(at,r)
    if(!p)return
    lit.add(p.id)
    // A manual resonance ends with the chime, even on the last stone.
    // Save the collection without queuing text for this press or next visit.
    if(quiet&&lit.size===crystals.length)milestones.add('stones')
    save()
    return p
 }
 function touch(w,r,quiet=false){
    const hit=resonate(w.at,r,quiet)
    if(hit){
       w.chordTime=w.clock
       const depth=waterDepthAt(hit.x,hit.y,hit.z)
       if(depth>.001)w.waterEvents?.push(hit,hit.y+depth,.236,0)
    }
    return hit
 }
 // Claim only when a banner can actually be shown. A refresh while the
 // last discovery scroll is open must not silently consume the keepsake.
 function claimMilestone(){
    if(milestones.size===2)return
    const award=seen.size===landmarks.length&&!milestones.has('views')?awards[0]:
       lit.size===crystals.length&&!milestones.has('stones')?awards[1]:null
    if(!award)return
    milestones.add(award.id);save()
    return {...award,milestone:award.id}
 }
 return {seen,lit,discover,nearby,resonate,touch,milestones,claimMilestone}
}

// A camera-facing wavefront keeps the high bell's descending arcs visible
// from the bridge. Both gestures share one shader and the traveller clock.
export function responses(scene){
 const quad=new T.PlaneGeometry(2,2)
 function pulse(name,centre,radius,gold){
    const mat=new T.ShaderMaterial({
       transparent:true,depthWrite:false,blending:T.AdditiveBlending,
       uniforms:{phase:{value:0},bell:{value:gold}},
       vertexShader:`
         varying vec2 q;
         void main(){
            q=position.xy;
            vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
            eye.xy+=q*length(modelViewMatrix[0].xyz);
            gl_Position=projectionMatrix*eye;
         }`,
       fragmentShader:`
         uniform float phase;
         uniform bool bell;
         varying vec2 q;
         float ring(float d,float age){
            float t=clamp(age,0.,1.);
            float gap=abs(d-mix(.099,.94,t*(1.38-.38*t)));
            float film=.36*exp(-58.*gap)+.64*exp(-8800.*gap*gap);
            return film*smoothstep(0.,.08,t)*(1.-smoothstep(.43,1.,t));
         }
         void main(){
            float d=length(q);
            float light;
            vec3 gold=vec3(1.,.78,.39);
            if(bell){
               light=(.321*ring(d,phase/.84)+.198*ring(d,(phase-.16)/.84))*(1.-smoothstep(.13,.66,q.y));
               gold=mix(gold,vec3(1.,.95,.78),.48);
            }else{
               float pulse=sin(3.14159*phase);
               float star=exp(-22.*min(abs(q.x),abs(q.y))-5.*d);
               light=pulse*(.28*exp(-14.*d*d)+.69*star+.28*exp(-112.*d*d));
               gold=mix(gold,vec3(.46,1.,.72),smoothstep(.16,.84,d));
            }
            gl_FragColor=vec4(gold,light);
         }`
    })
    const o=new T.Mesh(quad,mat)
    o.name=name;o.visible=false;o.renderOrder=5
    o.position.copy(centre);o.scale.setScalar(radius)
    scene.add(o)
    return o
 }
 const bell=pulse('旧渡钟声',chime.clone().add(new T.Vector3(0,-.231,0)),.886,true)
 const hand=new T.Vector3(site.x+.074*Math.sin(site.yaw),32.16,site.z+.074*Math.cos(site.yaw))
 const flower=pulse('园丁回应',hand,.104,false)
 function show(o,w,start,duration){
    const age=w&&start!=null?w.clock-start:-1
    o.visible=age>=0&&age<duration
    if(o.visible)o.material.uniforms.phase.value=age/duration
 }
 return {bell,flower,update(w,palm){
    if(palm&&w?.waveTime!=null)flower.position.set(0,-.169,.094).applyMatrix4(palm)
    show(bell,w,w?.bellTime,2.4)
    show(flower,w,w?.waveTime,1.8)
 }}
}

// A single instanced draw combines a faceted spindle, billboard and
// horizontal pulse. Only the collection timestamps change on contact.
export function crystalLight(scene,book,pendant){
 const geo=new T.InstancedBufferGeometry()
 const verts=[],index=[]
 // The camera can pass between a collectible and the traveller. Fade
 // the whole cut together before the foreground shard fills the lens.
 const rings=[[.01,-1.72],[.93,-.38],[1,.49],[.59,1.06],[.07,1.31]]
 for(const [j,[r,y]] of rings.entries())for(let i=0;i<6;i++){
    const a=i*Math.PI/3,k=j*6+i,n=j*6+(i+1)%6
    verts.push(Math.sin(a)*r,y,Math.cos(a)*r,0)
    if(j)index.push(k-6,n-6,k,n-6,n,k)
 }
 index.push(0,2,1,0,3,2,0,4,3,0,5,4,24,25,26,24,26,27,24,27,28,24,28,29)
 for(let kind=1;kind<=16;kind++){
    const k=verts.length/4
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])verts.push(x,y,0,kind)
    index.push(k,k+1,k+2,k,k+2,k+3)
 }
 geo.setAttribute('shape',new T.Float32BufferAttribute(verts,4))
 geo.setIndex(index)
 const centres=new T.InstancedBufferAttribute(new Float32Array(crystals.length*4),4)
 geo.setAttribute('origin',centres);geo.instanceCount=crystals.length
 crystals.forEach((p,i)=>centres.setXYZW(i,p.x,p.y,p.z,book.lit.has(p.id)?-100:1e8))
 const depths=new T.InstancedBufferAttribute(new Float32Array(crystals.length),1)
 crystals.forEach((p,i)=>depths.setX(i,waterDepthAt(p.x,p.y,p.z)))
 geo.setAttribute('bed',depths)
 const uniforms={pendant,clock:{value:0},phase:{value:0},density:{value:1},walker:{value:new T.Vector3()}}
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
    vertexShader:`
    attribute vec4 shape,origin;
    attribute float bed;
    uniform vec4 pendant;
    uniform float clock,phase,density;
    uniform vec3 walker;
    varying vec3 q,cut;
    varying float glow;
    void main(){
       float age=clock-origin.w;
       float a=phase*1.47+origin.x;
       q=vec3(shape.xy,shape.w);
       cut=vec3(0.);
       vec3 p=origin.xyz+vec3(0.,.113+.006*sin(a),0.);
       vec3 lens=(viewMatrix*vec4(p,1.)).xyz;
       vec3 hero=(viewMatrix*vec4(walker+vec3(0.,.093,0.),1.)).xyz;
       float u=clamp(lens.z/min(hero.z,-.001),0.,1.);
       vec2 gap=max(abs(lens.xy-u*hero.xy)-u*vec2(.039,.073),vec2(0.));
       float crosses=smoothstep(.0,.049,lens.z-hero.z)*(1.-smoothstep(.012,.054,length(gap)));
       glow=(1.-crosses)*smoothstep(.075,.206,-lens.z)*(1.-smoothstep(4.,9.,-lens.z));
       if(shape.w>=2.){
          // The collectible itself may be obscured by the wearer. Its
          // reflection lives on the water/ground, independent of this cut.
          glow=0.;
          if(age>=0. && age<1.48){
             float falloff=1.-smoothstep(3.6,7.,-lens.z);
             if(shape.w<=3.){
                float second=shape.w-2.;
                float t=clamp((age-.23*second)/1.25,0.,1.);
                float r=.014+(.363-.074*second)*t*(1.5-.5*t);
                p=origin.xyz+vec3(shape.x*r,bed+.003,shape.y*r);
                glow=falloff*smoothstep(0.,.083,t)*(1.-smoothstep(.32,.989,t))*(1.-.354*second);
                cut=vec3(t,second,r);
             }else if(abs(pendant.y-p.y)<1.2&&distance(p,pendant.xyz)<1.63){
                // A leading mote and two fans of glass flecks curl from
                // the old setting to the actual moving pendant socket.
                float j=shape.w-4.,head=1.-step(.5,j);
                float salt=fract(j*.618034);
                float t=clamp((age-.262*salt)/(.531+.19*fract(j*.382)),0.,1.);
                float u=t*t*(3.-2.*t),wing=sin(3.141593*t);
                float spin=2.39996*j+t*(3.45+.46*salt);
                float radius=mix(.064+.092*salt,.028,head)*wing;
                p=mix(p,pendant.xyz,u);
                p+=vec3(radius*cos(spin),wing*(.009+(.037*salt-.024)*sin(spin*1.16)),radius*sin(spin));
                float s=mix((.004+.004*salt)*(.78+.22*sin(6.*t+spin)),.036,head);
                p+=vec3(shape.xy,0.)*mat3(viewMatrix)*s;
                glow=falloff*(.53+.47*density)*smoothstep(0.,.11,t)
                     *(1.-smoothstep(.72,1.,t))*smoothstep(.084,.225,-lens.z);
                cut=vec3(head,salt,t);
             }
          }
       }else if(age>=0.)glow=0.;
       else if(shape.w==0.){
          vec2 side=mat2(cos(a),sin(a),-sin(a),cos(a))*shape.xz;
          cut=mat3(viewMatrix)*vec3(side.x,shape.y,side.y);
          p+=.0108*vec3(side.x,shape.y,side.y);
       }else{
          p+=vec3(shape.xy,0.)*mat3(viewMatrix)*.064;
          glow*=density*(.78+.11*sin(a*2.));
       }
       gl_Position=glow>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);
    }`,fragmentShader:`
    varying vec3 q,cut;
    varying float glow;
    void main(){
       if(q.z<.5){
          if(!gl_FrontFacing)discard;
          vec3 N=normalize(cross(dFdx(cut),dFdy(cut)));
          float key=clamp(dot(N,vec3(-.63,.69,.34))*.5+.5,0.,1.);
          float stripe=1.-smoothstep(.029,.071,abs(q.y-.49));
          vec3 ink=mix(vec3(.03,.18,.41),vec3(.26,.89,.96),key);
          ink+=vec3(.56,.7,.5)*smoothstep(.80,.94,key);
          ink+=vec3(.21,.47,.41)*exp(-2.4*dot(q.xy,q.xy))+.28*stripe;
          gl_FragColor=vec4(ink,.94)*glow;
       }else{
          float d=length(q.xy);
          vec3 cyan=vec3(.109,.788,1.),ice=vec3(.829,1.,1.);
          vec3 c;
          if(q.z<1.5){
             c=cyan*.38*exp(-5.3*d);
          }else if(q.z<3.5){
             float w=clamp(.0022/cut.z,.006,.047)+min(.041,.5*fwidth(d));
             float gap=abs(d-.86-.011*sin(7.*q.x+3.*q.y));
             float crest=1.-smoothstep(w*.31,w*1.77,gap);
             float m=sin(7.67*q.y+cut.y*2.7-3.14*cut.x)*cos(5.67*q.x+1.6*cut.y+cut.x);
             float split=smoothstep(-.46,.35,m+.11);
             c=cyan*(.167*exp(-18.*gap)+.108*exp(-3.5*d*d))+
                mix(cyan,ice,split*.67)*(.124+.512*split)*crest;
          }else{
             vec2 e=abs(q.xy);
             float star=exp(-31.*min(e.x,e.y)-3.75*d);
             c=mix(cyan,ice,exp(-12.*d*d))*(.67*exp(-6.6*d*d)+
                   mix(.51*star+.6*exp(-27.*d*d),.94*star+.8*exp(-183.*d*d),cut.x));
          }
          gl_FragColor=vec4(c*glow,0.);
       }
    }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.name='飞行石共鸣';mesh.frustumCulled=false;mesh.renderOrder=5
 scene.add(mesh)
 let count=book.lit.size
 return {mesh,update(state,scale){
    mesh.visible=!!state.traveller||!!state.plane&&state.live
    // Use drawable time. A slow frame or resuming a hidden tab should
    // not skip the entire answer before it is drawn.
    const time=uniforms.clock.value+=Math.max(0,Math.min(state.dt??1/60,.135))
    uniforms.density.value=scale
    uniforms.phase.value=state.time??time
    if(state.traveller)uniforms.walker.value.copy(state.traveller.at)
    else uniforms.walker.value.set(0,-1000,0)
    if(count!==book.lit.size){
       const w=state.traveller,lag=w?.chordTime==null?0:Math.max(0,w.clock-w.chordTime)
       crystals.forEach((p,i)=>{
          if(book.lit.has(p.id)&&centres.getW(i)>1e7)centres.setW(i,time-lag)
       })
       centres.needsUpdate=true;count=book.lit.size
    }
 }}
}
