import * as T from 'three'
import {sill,level} from './水系.js'
import {colony,family} from './池畔.js'
import {littleOne} from './软毛.js'
import {tails,joints} from './尾随.js'

const vertexShader=`
 #include <clipping_planes_pars_vertex>
 attribute vec4 rest,turn,tail,mood;
 attribute vec3 brush;
 varying vec3 pelt,axis,paint;
 varying float age,tone,dye;
 mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 uniform vec3 sill,joints[${(joints+1)*family.length}];
 void bend(float t,out vec3 p,out vec3 tangent){
    float f=t*${joints}.;
    int j=min(int(f),${joints-1});
    float u=f-float(j);
    int h=int(mood.w)*${joints+1}+j;
    vec3 a=joints[h],b=joints[h+1],d=b-a;
    vec3 s=j==0?d:.5*(b-joints[h-1]);
    vec3 e=j==${joints-1}?d:.5*(joints[h+2]-a);
    vec3 v=s-d,w=e-d;
    p=a+u*d+u*(1.-u)*mix(v,-w,u);
    tangent=normalize(d+(1.-2.*u)*mix(v,-w,u)-u*(1.-u)*(v+w));
 }
 void main(){
    mat2 yaw=spin(turn.x),pitch=spin(turn.y),lean=spin(turn.z);
    vec3 n=normal,q=position;
    paint=brush;
    dye=sin(mood.w*2.416+.531);
    age=1.-smoothstep(.045,.076,rest.w);
    if(brush.x==1.){
       // Stretch the spaces between rings along the same centreline that
       // carries the painted grooves. Neither end of the tail moves.
       float t=q.z+.228*dye*q.z*(1.-q.z);
       q.xy*=.976+.112*dye*q.z+.081*age-.039*q.z*q.z;
       vec3 centre,tangent;
       bend(t,centre,tangent);
       vec3 right=normalize(cross(vec3(-.064,1.,.041),tangent));
       mat3 frame=mat3(right,cross(tangent,right),tangent);
       pelt=centre+frame*vec3(q.xy*rest.w,0.);
       n=frame*n;
       age=q.z;
    }else{
       if(brush.x==0.){
          float fleck=smoothstep(-.27,.29,q.z+.231*dye-.112*sin(12.*q.x+3.*mood.w));
          // Softer cheek fur on the young, longer guard hairs in a
          // broken stripe down the older animals' backs.
          float chin=1.-smoothstep(-.313,.019,q.z);
          float bib=chin*(1.-smoothstep(-.077,.164,q.y))*smoothstep(-.477,-.302,q.z);
          float hood=smoothstep(.057,.373,q.y+.046*sin(27.*q.x+11.*q.z));
          float tuft=sin(36.*q.x+17.*q.z+3.17*mood.w);
          q+=n*brush.z*(.007+.01*tuft+.007*age);
          float saddle=smoothstep(.348,.666,tuft*.15+sin(q.z*9.324+.413)*.24+hood*.618-abs(q.x));
          paint.y*=1.+.203*dye*fleck+.433*bib+.087*age-.236*saddle*(.5-.5*dye);
          paint.z=sin(8.*q.z+7.*q.x+2.31*dye)*.5+.5;
       }
       if(brush.x==2.)q.y+=n.y*brush.y*(mood.x-1.);
       if(brush.x==3.){
          float whisk=max(brush.z,0.);
          q.y+=whisk*whisk*tail.w*.103;
          if(brush.z<0.)paint.y=.51+.46*sin(21.*brush.z+4.72*mood.w);
          else paint.y=0.;
       }
       float neck=1.-smoothstep(-.442,.216,q.z);
       mat2 peek=spin(tail.x*neck);
       q.xz=peek*q.xz;
       n.xz=peek*n.xz;
       q.xy*=1.+tail.y*smoothstep(-.31,.158,q.z);
       q.z*=tail.z;
       q.y*=turn.w;
       float crest=smoothstep(.032,.333,q.y)*smoothstep(-.34,.031,q.z);
       q.y+=crest*(.08*dye-.035*age);
       q.x*=(1.-.242*(tail.z-1.))*mood.z;
       q.xy=lean*q.xy;
       q.yz=pitch*q.yz;
       n.xy=lean*n.xy;
       n.yz=pitch*n.yz;
       n.xz=yaw*n.xz;
       q.xz=yaw*q.xz;
       // Spread the lower pelt only above the dry lip. When a nose or
       // chin passes the edge it can descend through the water normally.
       float low=(rest.y-sill.y)/rest.w+q.y;
       float shore=smoothstep(-.079,.097,q.z+(rest.z-sill.z)/rest.w);
       float load=shore*(1.-smoothstep(.018,.239,low));
       q.y+=load*(.008-low)*.921;
       q.xz+=load*.087*vec2(n.x,n.z*.475);
       n=normalize(n+vec3(0.,-.42*load,0.));
       if(brush.x==0.)paint.y*=1.-.592*load;
       pelt=rest.xyz+rest.w*q;
    }
    axis=n;
    tone=mood.y;
    vec4 mvPosition=viewMatrix*vec4(pelt,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <clipping_planes_vertex>
 }`

const fragmentShader=`
 #include <clipping_planes_pars_fragment>
 uniform float hour;
 uniform vec3 sun;
 varying vec3 pelt,axis,paint;
 varying float age,tone,dye;
 void main(){
    #include <clipping_planes_fragment>
    vec3 N=normalize(axis),V=normalize(cameraPosition-pelt);
    float face=abs(dot(N,V));
    vec3 pen=vec3(.078,.071,.106);
    float w=.593*N.y+.369*dot(N,sun);
    float fill=smoothstep(-.282,-.151,w);
    float rim=smoothstep(.673,.979,w);
    float edge=1.-smoothstep(.103,.184,face);
    vec3 c;
    if(paint.x<.5){
       c=mix(vec3(.182,.181,.226),vec3(.399,.388,.381),fill);
       c+=.069*rim+.037*w+vec3(.061,.022,-.017)*dye;
       c+=vec3(.056,.044,.026)*age+.048*(paint.z-.5);
       c*=tone*mix(1.,paint.y,.746);
       c=mix(c,pen,.831*edge);
    }else if(paint.x<1.5){
       float phase=(4.48+.64*age+.433*dye)*age-.233+.067*N.x+.071*dye;
       float bend=smoothstep(.12,.88,age)*(.71+.29*N.y);
       float d=abs(fract(phase+.5)-.5),a=.65*fwidth(phase);
       float groove=1.-smoothstep(.007,.026+a,d);
       c=mix(vec3(.091,.222,.294),vec3(.218,.473,.543),fill);
       c+=vec3(.092,.147,.13)*rim;
       c*=tone*mix(vec3(.752,.839,1.065),vec3(1.045,1.161,.91),.5+.5*dye);
       c+=vec3(.042,.064,.079)*bend;
       c+=vec3(.091,.127,.119)*smoothstep(.019,.094,d)*(1.-smoothstep(.094,.256,d))*max(0.,N.y);
       c=mix(c,vec3(.03,.081,.123),.92*max(edge,groove*(.616-.228*max(0.,N.y))));
    }else if(paint.x<2.5){
       float glint=dot(N,normalize(V+vec3(-.487,.762,-.363)));
       float shine=smoothstep(.956,.992,glint);
       float reflection=smoothstep(.936,.995,dot(N,normalize(V+vec3(.462,.589,.618))));
       c=mix(vec3(.521,.078,.038),vec3(.916,.211,.143),smoothstep(-.37,.418,N.y));
       c=mix(c,vec3(1.,.862,.664),shine+.39*reflection);
       c=mix(pen,c,smoothstep(.38,.63,face));
    }else c=mix(pen*1.147,vec3(.324,.282,.265),paint.y*.74*fill);
    c*=mix(vec3(1.),vec3(.966,.761,.73),hour);
    gl_FragColor=vec4(c,1.);
 }`

// A feathered contact patch follows the body and tail on the dry
// surface. It is clipped at the lip, never painted on the water.
function contact(params,lights){
 const g=new T.InstancedBufferGeometry()
 g.copy(new T.PlaneGeometry(2,2))
 g.setAttribute('rest',params.rest);g.setAttribute('turn',params.turn)
 g.setAttribute('mood',params.mood)
 g.instanceCount=family.length
 const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{sill:lights.sill,joints:lights.joints},
    vertexShader:`
       attribute vec4 rest,turn,mood;
       uniform vec3 sill,joints[${(joints+1)*family.length}];
       varying vec2 local,bank;
       varying vec3 rump,bend,end;
       varying vec2 seat;
       void main(){
          float a=turn.x;
          seat=vec2(clamp(.552*sin(turn.y)-.058,-.26,.229),1.-smoothstep(.384,.569,(rest.y-sill.y)/rest.w));
          local=position.xy*vec2(.863,1.079)+vec2(0.,.284);
          mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
          vec2 mark=rest.xz+R*local*rest.w;
          int i=int(mood.w)*${joints+1};
          vec3 origin=vec3(rest.xz,sill.y);
          rump=(joints[i].xzy-origin)/rest.w;
          bend=(joints[i+${joints/2}].xzy-origin)/rest.w;
          end=(joints[i+${joints}].xzy-origin)/rest.w;
          rump.xy=rump.xy*R;
          bend.xy=bend.xy*R;
          end.xy=end.xy*R;
          bank=mark-sill.xz;
          gl_Position=projectionMatrix*viewMatrix*vec4(mark.x,sill.y+.00031,mark.y,1.);
       }`,
    fragmentShader:`
       varying vec2 local,bank;
       varying vec3 rump,bend,end;
       varying vec2 seat;
       float segment(vec3 a,vec3 b){
          vec2 step=b.xy-a.xy;
          float t=clamp(dot(local-a.xy,step)/max(dot(step,step),.0001),0.,1.);
          vec3 p=mix(a,b,t);
          return 4.62*length(local-p.xy)+max(0.,p.z-.167)*2.53;
       }
       void main(){
          float ground=smoothstep(.002,.009,bank.y)*(1.-smoothstep(.217,.261,abs(bank.x)));
          ground*=1.-smoothstep(.28,.321,bank.y);
          float h=length((local-vec2(0.,seat.x))*vec2(2.361,1.654));
          float tip=min(segment(rump,bend),segment(bend,end));
          float a=.654*(1.-smoothstep(.209,1.268,min(h,tip)));
          float dark=1.-smoothstep(.27,1.094,h);
          gl_FragColor=vec4(.059,.078,.132,(a+.241*dark*seat.y)*ground);
       }`
 })
 mat.forceSinglePass=true
 return new T.Mesh(g,mat)
}

// Delicate broken rings are finer than one cell in the low-resolution
// fluid grid. The broad wake still propagates in the ordinary water pass.
function drops(field,hour){
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const marks=family.map(()=>({wet:false,at:-Infinity}))
 const origin=new T.InstancedBufferAttribute(new Float32Array(3*marks.length),3)
 g.setAttribute('origin',origin)
 const mat=new T.ShaderMaterial({
    uniforms:{water:{value:level},hour},transparent:true,depthWrite:false,
    vertexShader:`
       uniform float water;
       attribute vec3 origin;
       varying vec2 point;
       varying float age;
       void main(){
          point=vec2(position.x,-position.y);
          age=origin.z;
          vec2 p=origin.xy+.127*point;
          gl_Position=projectionMatrix*viewMatrix*vec4(p.x,water+.00024,p.y,1.);
       }`,
    fragmentShader:`
       uniform float hour;
       varying vec2 point;
       varying float age;
       void main(){
          float d=length(point),a=atan(point.y,point.x);
          float turn=3.*a-age;
          float w=d+.008*sin(5.*a+age*4.)+.004*sin(13.*a);
          float radius=.068+age*(1.078-.454*age);
          float ring=abs(w-radius);
          float width=max(.005,.77*fwidth(w));
          float first=1.-smoothstep(.002,.009+width,ring);
          float echo=1.-smoothstep(.001,.005+width,abs(w-radius+.133));
          float light=smoothstep(-.841,.829,sin(turn)+.456*sin(7.*a+age));
          float k=(first+.48*echo)*light*smoothstep(.007,.068,d);
          float fade=1.-smoothstep(.027,1.,age);
          gl_FragColor=vec4(mix(vec3(.764,.965,.96),vec3(.966,.701,.443),hour),k*fade*.651);
       }`
 })
 const mesh=new T.Mesh(g,mat)
 mesh.renderOrder=11
 mesh.layers.set(1)
 mesh.frustumCulled=false
 let last
 function update(t,list){
    let count=0
    const reset=last===undefined||t<last||t-last>.75
    for(let i=0;i<marks.length;i++){
       const b=list[i],m=marks[i]
       if(reset||b.dive<.899)m.wet=false
       if(reset)m.at=-Infinity
       if(!m.wet&&b.dive>.94){
          m.wet=true
          m.at=t-(reset?.263:0)
          m.x=b.x;m.z=b.z-.18*b.size
          field.hit({x:m.x,z:m.z,landing:0,strength:.116})
       }
       const age=(t-m.at)/1.073
       if(age<1)origin.setXYZ(count++,m.x,m.z,age)
    }
    origin.needsUpdate=!!count
    g.instanceCount=count
    mesh.visible=!!count
    last=t
 }
 return {mesh,update}
}

// One mesh for the entire litter. The rig is evaluated once before the
// mirror pass. Looking into a reflection must not advance it a second time.
export function shoreLife(scene,env,field){
 const poses=colony(),tips=tails(),group=new T.Group()
 const wake=env.uScurry.value
 const p=new T.Vector3(sill.x,sill.y,sill.z)
 const uniforms={sun:env.uSun,hour:env.uHour,sill:{value:p},joints:{value:tips.bones}}
 const body=littleOne(),count=family.length
 body.instanceCount=count
 const attr={}
 for(const id of ['rest','turn','tail','mood']){
    const a=new T.InstancedBufferAttribute(new Float32Array(4*count),4)
    attr[id]=a.setUsage(T.DynamicDrawUsage)
    body.setAttribute(id,a)
 }
 const fur=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide,clipping:true})
 group.name='水庭 · 石沿上的小兽'
 const animals=new T.Mesh(body,fur)
 const shadows=contact(attr,uniforms)
 for(const m of [animals,shadows]){
    m.geometry.boundingSphere=new T.Sphere(p.clone().add(new T.Vector3(0,0,.123)),.434)
    group.add(m)
 }
 scene.add(group)
 const ripples=drops(field,env.uHour)
 group.add(ripples.mesh)
 return (t,cam,state)=>{
    const visible=cam.isPerspectiveCamera&&!state.clay&&!state.isolate&&!state.plain&&cam.position.distanceToSquared(p)<12*12
    if(!visible&&group.visible)for(const mark of wake)mark.set(0,0,0)
    group.visible=visible
    if(!visible)return
    const list=poses(t,state.traveller,state.reduceMotion)
    tips.update(t,list)
    ripples.update(t,list)
    for(const [i,b] of list.entries()){
       wake[i].set(b.x,b.z,state.reduceMotion?0:b.rustle)
       attr.rest.setXYZW(i,b.x,b.y,b.z,b.size)
       attr.turn.setXYZW(i,b.heading,b.pitch,b.bank,b.inhale)
       attr.tail.setXYZW(i,b.neck,b.ripple,b.stretch,b.twitch)
       attr.mood.setXYZW(i,b.eyes,b.shade*(.93+.143*family[i].shy),b.breadth,i)
    }
    for(const a of Object.values(attr))a.needsUpdate=true
 }
}
