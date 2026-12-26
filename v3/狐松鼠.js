import {BufferGeometry,DoubleSide,Float32BufferAttribute,Group,Mesh,Object3D,PlaneGeometry,ShaderMaterial} from 'three'

const {cos,sin,PI,abs,max,min}=Math
const amber=0xe78532,honey=0xffad4a,clove=0x8c4027,red=0xb75620
const boot=0x572f2a,ink=0x271c22,fur=0xffedba,white=0xfffadc
const tau=PI*2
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
 const {body,head,ears,eyes,feet,tail}=bones
 loft(body,[
   [-.184,0,.016,.003,.009],[-.163,0,.015,.052,.07],
   [-.116,0,.012,.087,.096],[-.056,0,.003,.084,.087],
   [.012,0,0,.078,.076],[.096,0,.009,.081,.081],
   [.145,0,.02,.065,.071],[.177,0,.026,.002,.01]
 ],(d,v)=>v<-.46?fur:v>.92?red:amber,18)
 oval(body,fur,0,.026,.121,.061,.076,.059)
 // The cheeks are widest below the eyes. A small bridge tapers
 // into a dark nose instead of two large spherical muzzle pads.
 loft(head,[
    [-.102,0,.008,.004,.006],[-.089,0,.006,.062,.067],
    [-.045,0,.007,.096,.091],[.004,0,.003,.105,.096],
    [.048,0,-.002,.096,.082],[.078,0,-.011,.075,.059],
    [.093,0,-.018,.05,.043],[.121,0,-.024,.024,.024],
    [.132,0,-.026,.004,.007]
 ],(d,v,z)=>v<-.34||z>.081&&v<.31?fur:z<-.03&&v>.26&&v<.84?red:v>.89?amber:honey,24)
 oval(head,ink,0,-.019,.127,.018,.0125,.012,0,12)
 oval(head,white,-.004,-.014,.136,.005,.0025,.002)
 for(const s of [-1,1]){
    const ear=ears[+ (s>0)],eye=eyes[+(s>0)]
    for(let k=0;k<3;k++){
       const y=-.016-k*.014
       tuft(head,k===0?honey:fur,[s*.065,y,.042],[s*(.123-k*.009),y-.009-k*.006,-.022-k*.014],.026,.011)
    }
    // Folded ears with a dark rim, apricot inner skin and cream tufts.
    const earShape=(x,y,z)=>[x*s,y,z]
    const blade=(c,d,w,h,e)=>loft(ear,[
       [-.017,0,d,.056*w,.02*h],[-.006,.005,d-.006,.063*w,.023*h],
       [.041,.019,d-.004,.054*w,.021*h],[.089,.035,d,.034*w,.014*h],
       [.122,.045,d+.005,.016*w,.008*h,e],[.139,.05,d+.011,.001,.001,e]
    ],c,14,(x,y,z)=>earShape(x*w*.86,z*h,-y))
    blade(clove,0,1,1,boot)
    blade(0xef9877,-.014,.878,.887,0xbc5a46)
    oval(ear,fur,.003*s,.022,.028,.022,.024,.01,-s*.36)
    for(let k=-1;k<=1;k++)oval(ear,white,s*(.003+k*.013),.037,.027,.005,.021-k*.004,.006,-s*(.44+k*.24),6)
    // One joint closes the iris, outline and both highlights together.
    oval(eye,boot,0,.002,-.003,.023,.029,.013,-s*.135,14)
    oval(eye,ink,0,0,0,.021,.025,.014,-s*.135,14)
    oval(eye,0x89411d,0,-.011,.008,.015,.012,.007,0,10)
    oval(eye,ink,0,.002,.009,.014,.02,.008)
    oval(eye,white,-.005,.009,.016,.006,.007,.0026)
    oval(eye,white,.008,-.009,.015,.0027,.0025,.002)
    oval(head,fur,.061*s,.046,.062,.015,.006,.006,-.26*s,10,.63*s)
    oval(head,ink,.014*s,-.043,.112,.014,.0018,.0026,.199*s,9,.38*s)
    oval(head,clove,.043*s,-.026,.099,.002,.002,.003)
    for(let k=0;k<2;k++){
       const y=-.032-k*.009
       tuft(head,boot,[.037*s,y+.011,.091],[s*(.137-.012*k),y+.009-k*.012,.087],.0021,.0013)
    }
    for(const f of feet.filter(f=>f.side===s)){
       const r=f.rear
       oval(f.elbow,r?amber:honey,0,-.034,0,r?.048:.027,r?.071:.058,r?.066:.027)
       oval(f.wrist,clove,0,-.031,0,r?.024:.018,.048,r?.022:.019)
       oval(f.pad,boot,0,.012,.016,r?.024:.018,.014,r?.042:.031)
       for(let k=-1;k<=1;k++)oval(f.pad,boot,.012*k,.009,r?.046:.038,.007,.008,.013,0,6)
    }
 }
 // Narrow bands follow the flow of the coat. The underside and the
 // tail tip are buff. Adjacent loops always share the same triangles.
 const sizes=[.024,.043,.059,.067,.074,.077,.08,.075,.069,.058,.038,.014,.0003]
 const colors=[red,amber,honey,clove,clove,amber,honey,clove,clove,amber,fur,white,white]
 for(let k=0;k<tail.length;k++){
    const start=joints.length,n=20
    for(let i=0;i<n;i++){
       const a=-i*tau/n,h=sizes[k]*(i%2?1:.938)
       vertex(h*cos(a),h*sin(a)*1.12,0,k<9&&sin(a)<-.74?0xf5b960:colors[k],tail[k])
    }
    if(k)bridge(start-n,n)
 }
 const g=new BufferGeometry()
 const attr=(key,values,n=3)=>g.setAttribute(key,new Float32BufferAttribute(values,n))
 attr('position',vertices);attr('fur',color);attr('joint',joints,1)
 g.setIndex(indices)
 // Skin normals are evaluated in the frame of each ring. The tail's
 // bind rings are coplanar so give its hairs their own radial normals.
 g.computeVertexNormals()
 const normals=g.attributes.normal
 for(let k=joints.length-tail.length*20;k<joints.length;k++){
    const a=-(k-joints.length)*tau/20
    normals.setXYZ(k,cos(a),sin(a),-.23)
 }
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
 const body=bone(null),head=bone(body),ears=[],eyes=[],feet=[],tail=[]
 for(const s of [-1,1]){
    ears.push(bone(head,.052*s,.05,-.012))
    eyes.push(bone(head,.058*s,.01,.075))
    for(const rear of [false,true]){
       const elbow=bone(body,s*(rear?.061:.051),rear?.003:.007,rear?-.103:.091)
       const wrist=bone(elbow,0,-.069,0),pad=bone(wrist,0,-.074,0)
       feet.push({elbow,wrist,pad,rear,side:s})
    }
 }
 for(let i=0;i<13;i++)tail.push(i?bone(tail[i-1],0,0,-.045):bone(body,0,.03,-.148))
 shared??=coat({body,head,ears,eyes,feet,tail})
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
        n=normalize(normalMatrix*mat3(skin)*normal);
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
        vec3 tint=mix(vec3(.749,.699,.73),vec3(1.035,1.,.986),sunlit)+.041*u;
        vec3 col=c*tint+vec3(.126,.094,.052)*smoothstep(.61,1.,edge)*sunlit;
        col*=1.-.17*smoothstep(.81,1.,edge)*(1.-sunlit);
        if(inside>.5)col=sRGBTransferEOTF(vec4(col*vec3(.823,.851,.881),1.)+vec4(.0,.017,.023,.0)).rgb;
        gl_FragColor=vec4(col,1.);
     }`,side:DoubleSide
 })
 const mesh=new Mesh(shared,material)
 mesh.frustumCulled=false
 root.add(mesh)
 const shadow=new Mesh(new PlaneGeometry(.48,.68),new ShaderMaterial({
    uniforms:{weight:{value:1}},
    vertexShader:`varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float weight;
      void main(){float r=dot(p,p);gl_FragColor=vec4(.021,.017,.024,.62*weight*(1.-smoothstep(.0,.96,r)));}`,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }))
 shadow.rotation.x=-PI/2
 shadow.position.set(0,.009,-.022)
 root.add(shadow)
 root.visible=false
 function pose({time,run=0,tread=0,listen=0,sniff=0,look=0,pitch=0,tilt=0,air=0,turn=0,nap=0,grip=0}){
    const t=time+seed,phase=tread*tau
    const tick=sin(t*3.12)+.45*sin(t*7.77)
    const inhale=sin(3.89*t)+.41*sin(8.2*t)
    const sit=listen*(1-run)*(1-nap),curl=sniff*(1-run)
    const beat=sin(phase)
    const spine=joints[body],face=joints[head]
    const rise=.146+.004*inhale+.023*sit-.026*curl-.058*nap+.018*beat*run+.034*air
    const lean=-.66*sit+.19*curl+run*.163*cos(phase)+tilt
    spine.position.y=rise
    spine.scale.z=1+run*.11*beat+.15*air-.088*nap
    spine.rotation.set(lean,.079*run*sin(phase*.5),-.133*turn)
    face.position.set(0,.082+.034*sit-.013*curl-.052*nap,.158+.019*curl-.026*sit)
    face.rotation.set(-lean*.78+.443*curl+.044*inhale-.037*sit+pitch+.24*nap,look+.037*tick,.066*tick+.117*sit+.147*turn,'YXZ')
    const flash=(p,offset)=>sat(1-abs((t+offset)%p-.088)/.088)
    const blink=max(flash(3.71,1.42),flash(6.31,2.25),nap)
    for(let i=0;i<2;i++){
       const ear=joints[ears[i]],eye=joints[eyes[i]],side=i?1:-1
       const twitch=flash(3.03+.96*i,.378+i)
       ear.rotation.set(-.17-.69*run-.26*nap+.29*twitch+.074*tick,.29*side+.084*look,side*(-.133-.355*twitch-.445*nap+.049*tick))
       eye.rotation.y=side*.627
       eye.scale.y=1-.947*blink
    }
    for(const {elbow,wrist,pad,rear,side} of feet){
       const phaseAt=phase+(rear?PI:0)+side*.389
       const lift=max(0,cos(phaseAt))*run,stroke=sin(phaseAt)*run
       const tucked=rear?0:max(grip,sit)
       const one=joints[elbow],two=joints[wrist],toe=joints[pad]
       // Solve two equal limb segments against the ground. In the
       // backward half of a stride the toes stay on the contact plane.
       const base=rise+one.position.y*cos(lean)-one.position.z*spine.scale.z*sin(lean)
       const sole=.002+.044*lift+.052*air+.102*tucked
       const dz=.078*stroke+.047*tucked+(rear?.014:-.012)+(rear?-.045:.041)*air
       const dy=max(.009,base-sole),len=Math.hypot(dy,dz)
       const segment=max(.083,len*.503)
       const knee=Math.acos(len/(2*segment))*(rear?-1:1)
       const aim=-Math.atan2(dz,dy)
       one.rotation.x=aim+knee-lean
       two.rotation.x=-2*knee
       two.position.y=toe.position.y=-segment
       toe.rotation.x=knee-aim+.385*lift+.61*air+.51*tucked
    }
    for(let k=0;k<tail.length;k++){
       const f=k/12,node=joints[tail[k]]
       const sway=sin(t*2.61-2.45*f)+.36*sin(t*6.7-4*f)
       const speed=max(run,air)
       const grazing=1-.824*speed-.72*nap
       const bend=k===0?.51-.18*speed-lean*.49+.12*sway-.32*nap:
          (.061+.215*sin(f*PI)+.032*cos(f*tau))*grazing+.032*sway+.024*speed*sin(phase-4*f)
       node.rotation.set(bend,(k===0?.271:.06)*sway+.096*turn+(k<6?.282:.084)*nap,.05*sway)
    }
    rig.updateMatrixWorld(true)
 }
 pose({time:0})
 return {root,pose,mesh,rig,size,shadow}
}
