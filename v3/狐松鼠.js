import {BufferGeometry,DoubleSide,Float32BufferAttribute,Group,Mesh,Object3D,PlaneGeometry,ShaderMaterial,Quaternion,Vector3} from 'three'

const {cos,sin,PI,abs,max,min,exp}=Math
const amber=0xeb8930,honey=0xffba54,clove=0x7c3827,red=0xc46220
const boot=0x54292a,ink=0x211925,fur=0xffecba,white=0xfffbdf
const tau=PI*2
export const stride=.92
export function bound(tread,run){
 const swing=((tread+.375)%1)/.487
 return swing<1?sin(PI*swing)**1.34*run:0
}
const sat=x=>min(1,max(0,x))

// Each ring stores its own bone index. The plume bends continuously through
// twelve rings. No seams between ellipsoids, no geometry upload per frame.
// Coordinates in metres, nose to +Z. Both scales use the same coat.
function coat(bones){
 const vertices=[],color=[],joints=[],indices=[]
 function vertex(x,y,z,rgb,j){
    vertices.push(x,y,z)
    color.push((rgb>>16)/255,(rgb>>8&255)/255,(rgb&255)/255)
    joints.push(j)
 }
 function bridge(start,n){
    for(let i=0;i<n;i++){
       const j=start+i,k=start+(i+1)%n
       indices.push(j,k,j+n,k,k+n,j+n)
    }
 }
 function loft(j,rows,paint,n=16,shape=null){
    let start=-1
    for(const [z,x,y,w,h,rgb] of rows){
       const next=joints.length
       for(let i=0;i<n;i++){
          const a=i*tau/n,d=cos(a),v=sin(a)
          let px=x+d*w,py=y+v*h,pz=z
          if(shape)[px,py,pz]=shape(px,py,pz)
          vertex(px,py,pz,rgb??(typeof paint==='function'?paint(d,v,z):paint),j)
       }
       if(start>=0)bridge(start,n)
       start=next
    }
 }
 function oval(j,c,x,y,z,w,h,l,tilt=0,n=10,yaw=0){
    const rows=[]
    for(let k=0;k<=6;k++){
       const u=k*PI/6,s=Math.max(.002,sin(u))
       rows.push([-l*cos(u),0,0,w*s,h*s])
    }
    const a=cos(tilt),b=sin(tilt),g=cos(yaw),m=sin(yaw)
    loft(j,rows,c,n,(i,v,d)=>[x+(i*a-v*b)*g+d*m,y+i*b+v*a,z+d*g-(i*a-v*b)*m])
 }
 function tuft(j,c,a,b,width,depth){
    const [x,y,z]=a,[u,v,w]=b
    const slant=Math.sign(u-x)
    loft(j,[[0,0,0,width*.74,depth*.71],[.43,0,0,width,depth],[1,0,0,.0001,.0001]],c,8,
      (i,h,t)=>[x+(u-x)*t,y+(v-y)*t+h,z+(w-z)*t-i*slant])
 }
 // A tapered lock with an arched ridge. Only the edge of the coat has
 // individual locks. The broad shapes stay legible from the footpath.
 function lock(id,color,a,b,w,d,sweep=0){
    const [x,y,z]=a,[u,v,t]=b
    loft(id,[[0,0,0,w*.63,d*.78],[.34,0,0,w,d],[.72,0,0,w*.62,d*.54],[1,0,0,.0002,.0002]],color,8,
      (i,h,k)=>[x+(u-x)*k+i,y+(v-y)*k+h+sweep*sin(PI*k),z+(t-z)*k])
 }
 const {body,head,muzzle,ears,eyes,feet,tail}=bones
 loft(body,[
   [-.182,0,.012,.005,.008],[-.164,0,.013,.049,.064],
   [-.124,0,.01,.08,.089],[-.068,0,.011,.081,.088],
   [-.012,0,.006,.069,.067],[.046,0,.012,.066,.077],
   [.103,0,.014,.073,.087],[.143,0,.017,.058,.065],[.174,0,.022,.002,.004]
 ],(d,v,z)=>v<-.38?fur:v>.89?red:v<-.22?0xffc763:z<-.139?0xda7429:amber,22)
 oval(body,fur,0,.021,.116,.059,.077,.052,0,14)
 // A short ruff under the jaw drops in uneven scallops over the bib.
 for(let i=-3;i<=3;i++){
    const t=i/3
    lock(body,i%2?0xffe8ac:fur,[.046*t,.064,.126],[.066*t,-.031+.052*abs(t),.175-.046*t*t],.021,.016,.008)
 }
 for(const s of [-1,1]){
    for(let i=0;i<3;i++){
       const x=s*(.056+.006*i)
       lock(body,i===0?honey:i===1?amber:0xdb7223,[x,.048-.012*i,.095],[x+s*.013,.039-.034*i,.027-i*.021],.011,.018,.009)
    }
 }
 loft(head,[
    [-.101,0,.009,.004,.006],[-.083,0,.006,.065,.069],
    [-.041,0,.008,.098,.091],[.001,0,.004,.101,.089],
    [.039,0,-.001,.091,.078],[.068,0,-.008,.069,.06],
    [.087,0,-.016,.054,.043],[.108,0,-.02,.039,.032],
    [.133,0,-.023,.022,.021],[.141,0,-.024,.004,.008]
 ],(d,v,z)=>v<-.31||z>.084&&v<.39?fur:z<-.025&&v>.29&&v<.86?red:v>.854?amber:honey,28)
 // A dark nose with a tiny reflected sky and a separate lower lip.
 oval(muzzle,ink,0,.005,.024,.017,.011,.011,0,14)
 oval(muzzle,0xffdeb7,-.004,.009,.033,.0045,.002,.0018)
 oval(muzzle,boot,0,-.014,.019,.0014,.009,.0015)
 oval(head,fur,0,-.048,.093,.031,.012,.023)
 for(let k=-1;k<=1;k++){
    lock(head,k===0?0xffb347:amber,[k*.021,.075,-.033],[(k-.45)*.026,.096-.009*abs(k),-.071],.015,.012,.007)
 }
 for(const s of [-1,1]){
    const ear=ears[+(s>0)],eye=eyes[+(s>0)]
    for(let k=0;k<4;k++){
       const y=-.007-.013*k
       lock(head,k===0?honey:k===1?0xffdf94:fur,[.072*s,y,.041-.009*k],
          [s*(.126-k*.009),y-.002-.008*k,-.042-.006*k],.027-k*.002,.016,.006)
    }
    // Large alert ears with a soot-dark tip and a curled outer lip.
    function blade(c,j){
       const w=j?.755:1,n=j?.867:1
       loft(ear,[
          [-.022,0,.002,.047*w,.022*n],[.003,.004,-.004,.058*w,.024*n],
          [.046,.014,-.007,.052*w,.021*n],[.088,.025,-.002,.037*w,.017*n],
          [.108,.033,.002,.029*w,.014*n,j?0xae5641:0x643327],
          [.139,.041,.011,.017*w,.008*n,boot],[.166,.047,.026,.0005,.001,ink]
       ],c,16,(x,y,z)=>[x*s,z*(j?.748:1),-y+(j?.013:0)])
    }
    blade(clove,0);blade(0xf39574,1)
    for(let k=-1;k<=1;k++){
       const x=s*(.005+k*.013)
       lock(ear,k===1?fur:white,[x,.008,.023],[x+s*(.007-.007*k),.053-.012*k,.028],.012,.008,.005)
    }
    // The eye line follows the cheek and hides under the lid on a blink.
    oval(eye,0xdb7625,0,.002,-.01,.029,.033,.016,-.145*s,16)
    oval(eye,boot,0,.001,-.002,.027,.031,.015,-.145*s,16)
    oval(eye,0xffdf9b,0,-.001,.001,.025,.028,.015,-.145*s,16)
    oval(eye,0x12312e,0,0,.004,.023,.026,.016,-.145*s,16)
    oval(eye,0x45aa82,0,-.005,.009,.021,.02,.015,-.144*s,16)
    oval(eye,0x9de4a9,0,-.011,.013,.018,.013,.012,0,14)
    oval(eye,ink,0,.003,.015,.014,.021,.012,.018*s,16)
    oval(eye,white,-.006,.012,.024,.006,.006,.0027)
    oval(eye,white,.009,-.009,.023,.0027,.0024,.002)
    oval(head,fur,.059*s,.042,.057,.014,.005,.005,-.17*s,10,.646*s)
    oval(muzzle,boot,.011*s,-.021,.01,.011,.0015,.0017,.203*s,10,.67*s)
    oval(head,clove,.041*s,-.026,.108,.002,.002,.003)
    for(let k=0;k<3;k++){
       const y=-.024-k*.009
       tuft(head,boot,[.037*s,y,.096],[s*(.132-.007*k),y+.009-k*.008,.079-.014*k],.00135,.00086)
    }
    for(const f of feet.filter(f=>f.side===s)){
       const r=f.rear
       oval(f.elbow,r?amber:honey,0,-.03,0,r?.042:.024,r?.063:.052,r?.055:.026)
       oval(f.wrist,clove,0,-.033,0,r?.022:.016,.049,r?.019:.016)
       oval(f.pad,boot,0,.011,.013,r?.024:.018,.012,r?.037:.028)
       oval(f.pad,0x8e432a,0,.016,.011,r?.019:.015,.011,r?.031:.023)
       for(let k=-1;k<=1;k++)oval(f.pad,boot,.0117*k,.007,(r?.041:.032)-.003*abs(k),.007,.007,.012,0,7)
    }
 }
 // Staggered brush tips keep the silhouette soft as the tail curls.
 const sizes=[.021,.038,.055,.07,.077,.084,.088,.083,.074,.064,.052,.032,.0022]
 const colors=[red,amber,0xffc561,0x8b4023,0x643127,0xffb342,honey,0x803622,0x5a2d23,0xffc764,0xfbd68b,0x9a4c2a,0x48242a]
 const rings=[]
 for(let k=0;k<tail.length;k++){
    const start=joints.length,n=28
    for(let i=0;i<n;i++){
       const a=-i*tau/n,h=sizes[k]*(i%2?1:.936)+.0021*sin(4*a+.765*k)
       const shade=sin(a)<-.78&&k<10?(k===4||k===7||k===8?0x9f552f:0xffd781):colors[k]
       const z=k===0||k===12?0:.009*cos(5*a+k*.73)+.0051*sin(a*9+k)
       vertex(h*cos(a),h*sin(a)*1.11,z,shade,tail[k])
       rings.push([cos(a),sin(a),.175-.057*k])
    }
    if(k)bridge(start-n,n)
 }
 const start=joints.length-rings.length
 const g=new BufferGeometry()
 const attr=(key,values,n=3)=>g.setAttribute(key,new Float32BufferAttribute(values,n))
 attr('position',vertices);attr('fur',color);attr('joint',joints,1)
 g.setIndex(indices)
 // Skin normals are evaluated in the frame of each ring. The tail's
 // bind rings are coplanar so give its hairs their own radial normals.
 g.computeVertexNormals()
 const normals=g.attributes.normal
 for(let k=0;k<rings.length;k++)normals.setXYZ(start+k,...rings[k])
 return g
}

let shared
export function squirrel(parent,indoor=false,scale=1,seed=0){
 const root=new Group(),joints=[]
 root.name='狐松鼠'
 const size=scale*(indoor?1:.1)
 root.scale.setScalar(size)
 parent.add(root)
 // Bone transforms remain relative to the animal. Moving through
 // the world never requires a per-vertex CPU update.
 const rig=new Object3D()
 function bone(parent,x=0,y=0,z=0){
    const node=new Object3D()
    node.position.set(x,y,z)
    if(parent===null)rig.add(node)
    else joints[parent].add(node)
    return joints.push(node)-1
 }
 const body=bone(null),head=bone(body),muzzle=bone(head,0,-.022,.114),ears=[],eyes=[],feet=[],tail=[]
 for(const s of [-1,1]){
    ears.push(bone(head,.05*s,.048,-.022))
    eyes.push(bone(head,.062*s,.008,.057))
    for(const rear of [false,true]){
       const elbow=bone(body,s*(rear?.061:.051),rear?.003:.007,rear?-.103:.091)
       const wrist=bone(elbow,0,-.069,0),pad=bone(wrist,0,-.074,0)
       feet.push({elbow,wrist,pad,rear,side:s})
    }
 }
 for(let i=0;i<13;i++)tail.push(i?bone(tail[i-1],0,0,-.045):bone(body,0,.03,-.148))
 shared??=coat({body,head,muzzle,ears,eyes,feet,tail})
 const material=new ShaderMaterial({
   uniforms:{bones:{value:joints.map(j=>j.matrixWorld)},inside:{value:+indoor}},
   vertexShader:`
     attribute float joint;
     attribute vec3 fur;
     uniform mat4 bones[${joints.length}];
     varying vec3 c,n,v;
     void main(){
        mat4 skin=bones[int(joint)];
        vec4 vert=modelViewMatrix*skin*vec4(position,1.);
        v=-vert.xyz;
        mat3 bone=mat3(skin);
        vec3 weight=vec3(dot(bone[0],bone[0]),dot(bone[1],bone[1]),dot(bone[2],bone[2]));
        n=normalize(normalMatrix*bone*(normal/max(weight,.0001)));
        c=fur;
        gl_Position=projectionMatrix*vert;
     }`,
   fragmentShader:`
     varying vec3 n,c,v;
     uniform float inside;
     void main(){
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 sun=normalize(mat3(viewMatrix)*vec3(.62,1.,.28));
        float u=dot(N,sun);
        float edge=1.-max(0.,dot(N,normalize(v)));
        float sunlit=smoothstep(-.31,.03,u);
        vec3 tint=mix(vec3(.78,.735,.784),vec3(1.039,1.018,.979),sunlit)+.041*u;
        vec3 col=c*tint+vec3(.126,.094,.052)*smoothstep(.61,1.,edge)*sunlit;
        col*=1.-.23*smoothstep(.773,1.,edge)*(1.-.88*sunlit);
        col+=vec3(.041,.032,.008)*smoothstep(.473,.99,edge)*max(.0,u);
        if(inside>.5)col=sRGBTransferEOTF(vec4(col*vec3(.823,.851,.881),1.)+vec4(.0,.017,.023,.0)).rgb;
        gl_FragColor=vec4(col,1.);
     }`,side:DoubleSide
 })
 const mesh=new Mesh(shared,material)
 mesh.frustumCulled=false
 root.add(mesh)
 const shadow=new Mesh(new PlaneGeometry(.48,.70),new ShaderMaterial({
    uniforms:{weight:{value:1}},
    vertexShader:`varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float weight, pads[12];
      void main(){
        vec2 at=p*vec2(.24,-.35)-vec2(0.,.022);
        float shade=.48*(1.-smoothstep(0.,.87,dot(p,p)));
        for(int k=0;k<12;k+=3){
           vec2 d=(at-vec2(pads[k],pads[k+1]))*vec2(19.8,16.1);
           shade+=.44*(1.-smoothstep(0.,1.,dot(d,d)))*pads[k+2];
        }
        gl_FragColor=vec4(.048,.023,.031,min(shade,.85)*weight);
      }`,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }))
 shadow.rotation.x=-PI/2
 shadow.position.set(0,.009,-.022)
 root.add(shadow)
 root.visible=false
 const upper=new Vector3(),inv=new Quaternion(),axis=new Vector3(1,0,0)
 const chin=new Vector3(),roll=new Quaternion(),across=new Vector3(0,0,1)
 const pads=new Float32Array(12),flick=new Float32Array(13)
 shadow.material.uniforms.pads={value:pads}
 let before=0
 function pose({time,run=0,tread=0,listen=0,sniff=0,look=0,pitch=0,tilt=0,air=0,turn=0,nap=0,grip=0,groom=0,startle=0}){
    const dt=max(0,min(.127,time-before));before=time
    const t=time+seed,phase=tread*tau
    const tick=sin(t*3.12)+.45*sin(t*7.77)
    const inhale=sin(3.89*t)+.41*sin(8.2*t)
    const wash=groom*(1-run)*(1-nap)
    const sit=max(.932*wash,listen*(1-run)*(1-nap)),curl=sniff*(1-run)*(1-wash)
    const spine=joints[body],face=joints[head],nose=joints[muzzle]
    const tuck=.5+.5*sin(phase-.19)
    const rise=.146+.0036*inhale+.009*sit-.029*curl-.044*nap+run*(.009-.03*tuck)-.011*startle
    const lean=-.775*sit+.238*curl+run*.138*cos(phase-.55)+tilt+.071*startle
    spine.position.y=rise
    spine.rotation.set(lean,.053*run*sin(phase*.5),-.101*turn)
    const shake=.69+.31*sin(12.41*t)
    const settle=wash*shake
    face.position.set(0,.080+.018*sit-.019*curl-.048*nap-.022*settle,.158+.019*curl-.018*sit+.011*air)
    const glance=look*(1-wash)+.028*tick+.19*wash
    face.rotation.set(-lean*.815+.49*curl+.037*inhale-.036*sit+pitch*(1-wash)+.31*nap+.56*settle,
       glance,.055*tick+.071*sit+.147*turn-.146*settle,'YXZ')
    nose.position.y=-.022+(.0008+.0019*curl+.001*wash)*sin(28.42*t)
    nose.rotation.x=.047*curl*sin(t*21.4)
    const flash=(p,offset)=>sat(1-abs((t+offset)%p-.088)/.088)
    const blink=max(flash(3.71,1.42),flash(6.31,2.25),nap,.83*settle)
    for(let i=0;i<2;i++){
       const ear=joints[ears[i]],eye=joints[eyes[i]],side=i?1:-1
       const twitch=flash(3.03+.96*i,.378+i)
       ear.rotation.set(-.164-.585*run-.3*nap+.297*twitch+.061*tick+.13*startle-.271*air,
          .26*side+.107*look+.32*side*twitch,side*(-.134-.341*twitch-.43*nap+.047*tick)+.08*turn)
       eye.rotation.y=side*.698+.052*look
       eye.scale.y=1-.957*blink
    }
    // The contact part of a stride travels backwards exactly as fast
    // as the ground. The fore pair lands first, the hocks spring last.
    // Solve in the foot plane, then remove the rolled body transform.
    inv.copy(spine.quaternion).invert()
    if(wash)chin.set(0,-.052,.115).applyQuaternion(face.quaternion)
       .add(face.position).applyQuaternion(spine.quaternion).add(spine.position)
    let ix=0
    for(const {elbow,wrist,pad,rear,side} of feet){
       const f=tread-(rear?.388:.132)-side*.019
       const part=f-Math.floor(f)
       const swing=sat((part-.204)/.796)
       const lift=sin(swing*PI)**2*run
       // Carry the contact velocity through lift-off and touchdown.
       // Ease the reach through the middle of the unloaded stride.
       const reach=swing**3*(10+swing*(-15+6*swing))
       const sweep=.796/tau*sin(tau*swing)/(1+34*(1-cos(tau*swing))**2)
       const stroke=(part<.204?.102-part:-.102+.204*reach-sweep)*run
       const tucked=rear?0:max(grip,sit)
       const one=joints[elbow],two=joints[wrist],toe=joints[pad]
       upper.copy(one.position).applyQuaternion(spine.quaternion)
       const paw=rear?0:wash*(.892+.106*sin(12.41*t-.64*side))
       const resting=.002+.047*lift+.019*air+.13*tucked
       const sole=resting+(chin.y-.014-resting)*paw
       const natural=(rear?-.123:.112)+(rear?.047:-.022)*sit+stroke*stride
       const z=natural+(chin.z-.023-natural)*paw
       const x=upper.x+(chin.x+.023*side-upper.x)*paw
       const dx=x-upper.x,dz=z-upper.z,dy=rise+upper.y-sole
       const down=Math.hypot(dy,dx)
       const len=Math.hypot(down,dz),segment=max(rear?.087:.082,len*.506)
       const knee=Math.acos(len/(2*segment))*(rear?-1:1)
       const aim=-Math.atan2(dz,down)
       roll.setFromAxisAngle(across,Math.atan2(dx,dy))
       one.quaternion.setFromAxisAngle(axis,aim+knee).premultiply(roll).premultiply(inv)
       two.rotation.x=-2*knee
       two.position.y=toe.position.y=-segment
       toe.rotation.set(knee-aim-.35*lift+.46*tucked-.75*paw,side*(.108-.46*tucked),0)
       pads[ix++]=x;pads[ix++]=z+.018;pads[ix++]=max(0,1-sole*22)
    }
    // Carry lateral acceleration down the plume. Each link follows the
    // last so the tip changes direction after the hips.
    let signal=turn
    for(let k=0;k<tail.length;k++){
       const f=k/12,node=joints[tail[k]],last=flick[k]
       flick[k]+=(signal-last)*(1-exp(-dt*39))
       signal=.5*(last+flick[k])
       const sway=sin(t*2.13-2.59*f)+.32*sin(t*5.31-4*f)
       const speed=max(run,air)
       const grazing=1-.807*speed-.836*nap
       const bend=k===0?.536-.195*speed-lean*.61+.092*sway-.34*nap+.084*startle:
          (.068+.193*sin(f*PI)+.031*cos(f*tau))*grazing+.024*sway+.023*speed*sin(phase-3*f)
       node.rotation.set(bend,(k===0?.207:.053)*sway+.102*flick[k]+(k<6?.277:.096)*nap+.019*wash,.039*sway)
    }
    rig.updateMatrixWorld(true)
 }
 pose({time:0})
 return {root,pose,mesh,rig,size,shadow}
}
