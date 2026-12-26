import {BufferGeometry,DoubleSide,Float32BufferAttribute,Group,Mesh,Object3D,PlaneGeometry,ShaderMaterial,Quaternion,Vector3,Vector4} from 'three'

const {cos,sin,PI,abs,max,min,exp}=Math
const amber=0xf1a140,honey=0xffc462,clove=0x683526,red=0xd47830
const ink=0x2d1b1b,fur=0xffecbf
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
 let coatPart=0
 function vertex(x,y,z,rgb,j){
    vertices.push(x,y,z)
    color.push((rgb>>16)/255,(rgb>>8&255)/255,(rgb&255)/255,coatPart)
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
 // Loft the neck into the chest. The pale fur turns up either side of
 // the throat so a raised head still rests on the bib.
 function lock(id,c,a,b,w,d,bow=0){
    const [x,y,z]=a,[u,v,t]=b
    loft(id,[[0,0,0,w*.68,d*.6],[.33,0,0,w,d],[.67,0,0,w*.72,d*.69],[1,0,0,.0001,.0001]],c,9,
      (i,h,k)=>[x+(u-x)*k+i,y+(v-y)*k+h+bow*sin(PI*k),z+(t-z)*k])
 }
 const {body,head,muzzle,ears,feet,tail}=bones
 coatPart=2
 loft(body,[
   [-.185,0,.014,.002,.004],[-.17,0,.011,.047,.061],[-.142,0,.009,.079,.087],
   [-.098,0,.008,.088,.097],[-.048,0,.008,.081,.089],[-.003,0,.004,.071,.076],
   [.042,0,.012,.069,.08],[.082,0,.017,.075,.092],[.116,0,.024,.073,.094],
   [.141,0,.035,.066,.09],[.166,0,.046,.049,.071],[.184,0,.053,.008,.009]
 ],(d,v,z)=>v>.61?red:v<-.02?honey:amber,26)
 coatPart=0
 // Horizontal sections through the actual skull. Carry the nose bridge
 // forward only down the centre, keeping a broad round face beside it.
 // Each row gives height, temple, occiput, brow and muzzle projection.
 coatPart=1
 const skull=[
    [-.082,1,-18,4,0],[-.078,32,-52,36,3],[-.066,65,-73,68,11],
    [-.051,89,-88,82,23],[-.04,101,-96,89,30],[-.03,106,-99,93,32],
    [-.019,108,-101,96,25],[-.007,107,-102,98,11],[.007,105,-102,99,4],
    [.023,103,-100,98,1],[.041,99,-96,94,0],[.06,91,-89,85,0],
    [.076,78,-79,72,0],[.09,57,-65,53,0],[.099,33,-43,28,0],[.103,2,-9,-6,0]
 ]
 for(let k=0;k<skull.length;k++){
    const [y,w,back,front,nose]=skull[k],n=56
    const start=joints.length
    for(let j=0;j<n;j++){
       const a=tau*j/n,x=sin(a)*w
       const z=(front+back+(front-back)*cos(a))*.5+nose*max(0,cos(a))**9
       vertex(x*.001,y,.001*z,y>.06?amber:honey,head)
    }
    if(k)bridge(start-n,n)
 }
 coatPart=0
 // A small triangular nose and just one muted highlight on its upper edge.
 loft(muzzle,[[0,0,0,.01,.007],[.006,0,.001,.014,.009],[.012,0,0,.012,.008],[.014,0,0,.006,.004],[.0146,0,0,.0004,.0004]],
    ink,18,(x,y,z)=>[x*(1+y*31),y,z])
 oval(muzzle,0x96665a,-.004,.004,.013,.004,.0016,.0012)
 for(let k=-1;k<=1;k++){
    const offset=k*.019
    lock(head,k===1?0xea973e:0xf2ae52,[offset,.076,.048],
      [offset-.034,.116-.01*abs(k),-.049-.01*k],.019,.012,.013)
 }
 for(const s of [-1,1]){
    const ear=ears[+(s>0)]
    lock(head,0xfac467,[.081*s,-.013,.042],[.13*s,.004,-.052],.023,.018,-.004)
    lock(head,fur,[.071*s,-.035,.048],[.134*s,-.026,-.046],.029,.021,-.003)
    lock(head,fur,[.065*s,-.05,.042],[.11*s,-.061,-.052],.027,.016,-.007)
    // Cup each ear using a single rolled edge. A dark cap wraps right
    // around the tip, with the light of the sky on the inner down.
    const leaf=[
      [-.027,-.003,.041,.02],[.006,.006,.054,.024],[.037,.014,.052,.024],
      [.075,.024,.043,.019],[.09,.028,.038,.017],[.096,.029,.036,.016],
      [.128,.035,.027,.014],[.157,.043,.015,.009],[.182,.057,.0003,.0003]
    ]
    const edge=[-1,-.91,-.76,-.55,0,.55,.76,.91,1,.82,.42,0,-.42,-.82]
    for(let k=0;k<leaf.length;k++){
       const [y,x,w,h]=leaf[k],start=joints.length
       for(let j=0;j<edge.length;j++){
          const u=edge[j],inner=j>1&&j<7
          const z=j>8?-h*(1-u*u)**.56:h*(.41+.64*Math.sin(PI*abs(u)*.75))*(abs(u)===1?.32:1)
          const c=k>4?(k>6?0x3d2828:0x51322b):inner?(k<2?0xfdd294:abs(u)>.67?0xad5632:0xea8f58):j>8?amber:0x8a482c
          vertex((x+u*w)*s,y,z-.015*(y/.18)**2,c,ear)
       }
       if(k)bridge(start-edge.length,edge.length)
    }
    for(let k=-1;k<=1;k++)lock(ear,k===0?fur:0xffdd96,[.011*k*s,-.001,.018],
       [s*(.016+k*.015),.066-.016*abs(k),.016+.006*k],.012,.012,.006)
    // Whiskers fan back, just above the edge of the pale cheek.
    for(let k=0;k<2;k++){
       const y=-.035-.008*k
       loft(head,[[0,0,0,.00091,.00089],[.45,0,0,.00072,.00073],[1,0,0,.0001,.0001]],clove,5,
         (x,h,t)=>[s*(.048+t*(.1-.012*k)),y+.008*t*t-.021*k*t+h,.098-.043*t+x])
    }
    for(const f of feet.filter(f=>f.side===s)){
       const r=f.rear
       oval(f.elbow,r?amber:honey,.001*s,-.029,0,r?.046:.027,r?.066:.058,r?.059:.03,0,14)
       // Warm socks fade into small, rounded paws. Taper towards the
       // wrist to avoid a visible ball joint when the animal washes.
       const scale=r?1.16:1
       loft(f.wrist,[
          [-.018,0,0,.006,.006,honey],[.004,0,0,.023,.022,honey],[.028,0,0,.019,.02,amber],
          [.043,0,0,.015,.017,0xb36432],[.063,0,0,.014,.015,0x783c28],[.074,0,0,.009,.008,clove]
       ],clove,12,(x,h,z)=>[x*scale,-z,h*scale])
       oval(f.pad,clove,0,.014,.013,r?.025:.019,.014,r?.038:.03,0,12)
       for(let k=-1;k<=1;k++)oval(f.pad,0x78402e,.0119*k,.009,(r?.038:.03)-.003*abs(k),.009,.009,.014,0,8)
    }
 }
 // The spine carries a rounded brush and several staggered wisps.
 // Sample colours in strand coordinates so the rings travel with the
 // skin even when the tail is coiled over the hips.
 const sizes=[.028,.042,.057,.073,.086,.095,.1,.11,.115,.11,.093,.06,.001]
 const rings=[],start=joints.length
 const h=(k)=>sizes[min(12,max(0,k))]
 function barb(k,a,r,z,slope,side=0){
    const x=cos(a),y=sin(a)
    coatPart=3+(k-z/.045)*.05
    vertex(x*r,y*r*1.09,z,amber,tail[k])
    rings.push([x+side*y,y-side*x,slope])
 }
 const n=36
 for(let k=0;k<tail.length;k++){
    const base=joints.length
    for(let i=0;i<n;i++){
       const a=-i*tau/n
       const wave=sin(7*a-.23*k)+.43*sin(12*a+.44*k)
       const z=k===0||k===12?0:.0062*wave
       const r=sizes[k]*(1-.019*wave+.016*cos(3*a+.3*k))
       barb(k,a,r,z,(h(k+1)-h(k-1))/.09)
    }
    if(k)bridge(base-n,n)
 }
 // Fold short tufts into the brush instead of fanning the ends into
 // straight spikes. The roots stay beneath the neighbouring skin.
 for(let i=0;i<15;i++){
    const roll=2.4*i,tip=i<7?12:5+i%6
    const width=.308+.04*sin(i*17)
    for(let j=0;j<=4;j++){
       const k=tip-2+Math.floor(j*.5),base=joints.length
       const z=j===4?-.004-.013*sin(i*3.13+.5*i):-.022*(j%2)
       const e=tip===12,rise=.005+.006*(.5+.5*cos(17*i))
       const radius=e?[.065,.08,.066,.049,.019+.01*sin(i*7.1)][j]:
          [h(k)-.024,(h(k)+h(k+1))*.5+.004,h(k)+rise,(h(k)+h(k+1))*.5+rise,h(k)+rise][j]
       for(let m=0;m<10;m++){
          const a=tau*m/10
          const x=cos(a)*width*[.75,1,.89,.65,.015][j]
          const w=sin(a)*[.011,.017,.013,.008,.00014][j]
          barb(k,roll-.085*j+x,radius+w,z,(h(k+1)-h(k-1))/.09-.08,-x*1.98)
       }
       if(j)bridge(base-10,10)
    }
 }
 const g=new BufferGeometry()
 const attr=(key,values,n=3)=>g.setAttribute(key,new Float32BufferAttribute(values,n))
 attr('position',vertices);attr('fur',color,4);attr('joint',joints,1)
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
 const body=bone(null),head=bone(body),muzzle=bone(head,0,-.028,.118),ears=[],feet=[],tail=[]
 for(const s of [-1,1]){
    ears.push(bone(head,.052*s,.052,-.013))
    for(const rear of [false,true]){
       const elbow=bone(body,s*(rear?.061:.051),rear?.003:.007,rear?-.103:.091)
       const wrist=bone(elbow,0,-.069,0),pad=bone(wrist,0,-.074,0)
       feet.push({elbow,wrist,pad,rear,side:s})
    }
 }
 // The little rider has a higher forehead, shorter nose and a
 // shorter brush. Keep the same mesh and contact solver at both ages.
 const young=scale<.9
 if(young)joints[head].scale.set(1.085,1.099,.943)
 for(let i=0;i<13;i++)tail.push(i?bone(tail[i-1],0,0,young?-.039:-.045):bone(body,0,.03,-.148))
 shared??=coat({body,head,muzzle,ears,feet,tail})
 const expression=new Vector4(0,0,0,0)
 const material=new ShaderMaterial({
   uniforms:{bones:{value:joints.map(j=>j.matrixWorld)},inside:{value:+indoor},expression:{value:expression}},
   vertexShader:`
     attribute float joint;
     attribute vec4 fur;
     varying vec4 localCoat;
     uniform mat4 bones[${joints.length}];
     varying vec3 c,n,v;
     void main(){
        mat4 skin=bones[int(joint)];
        vec4 vert=modelViewMatrix*skin*vec4(position,1.);
        v=-vert.xyz;
        mat3 bone=mat3(skin);
        vec3 weight=vec3(dot(bone[0],bone[0]),dot(bone[1],bone[1]),dot(bone[2],bone[2]));
        n=normalize(normalMatrix*bone*(normal/max(weight,.0001)));
        c=fur.xyz;
        localCoat=vec4(position,fur.w);
        gl_Position=projectionMatrix*vert;
     }`,
   fragmentShader:`
     varying vec3 n,c,v;
     varying vec4 localCoat;
     uniform float inside;
     uniform vec4 expression;
     // Keep all of the eye, lid and cheek on the same skin. The pupil can
     // lead a turn without floating away from the face in profile.
     float wash(float d){
        float w=clamp(fwidth(d)*.56,.55,9.);
        return 1.-smoothstep(-w,w,d);
     }
     vec3 portrait(vec3 p,vec3 col){
        float x=abs(p.x),y=p.y,z=p.z;
        vec3 cream=vec3(1.,.929,.756),umber=vec3(.23,.121,.111);
        float cheek=y+28.-12.*smoothstep(55.,102.,x)-11.*smoothstep(62.,114.,z)
            +6.*exp(-.006*x*x);
        col=mix(col,vec3(.91,.524,.168),.49*smoothstep(13.,83.,y));
        if(z<32.){
           float stripe=abs(y-.34*z-20.)+.005*max(z+8.,0.)*max(z+8.,0.);
           col=mix(col,vec3(.614,.285,.151),wash(stripe-10.)*(1.-smoothstep(-9.,30.,z))*smoothstep(-96.,-66.,z));
        }
        // Short strokes on the crown and a warm transition into the
        // whisker pads. A quiet gradient softens the line of the ruff.
        float fore=abs(x-9.)-.45*(y-53.+.19*x);
        col=mix(col,vec3(.998,.765,.357),.47*wash(fore)*smoothstep(-3.,74.,z));
        col=mix(col,cream,wash(cheek));
        float blush=max(0.,1.-length(vec2((x-72.)*.58,y+19.))*.078);
        col=mix(col,vec3(.995,.545,.249),blush*.51*smoothstep(2.,55.,z));
        if(z<37.)return col;
        float dx=x-49.,flank=sign(p.x);
        vec2 q=vec2(dx,y-.082*dx);
        float shut=expression.x;
        float line=q.y+2.1-.006*q.x*q.x;
        float arch=length(vec2(dx*.77,(q.y-35.+.006*dx*dx)*2.9));
        col=mix(col,vec3(1.,.894,.59),wash(arch-9.8));
        col=mix(col,vec3(.937,.526,.161),.34*wash(length(q-vec2(0.,2.))-27.)*(1.-shut));
        // A single dark upper lid tapers just beyond the outside corner.
        float height=mix(23.,1.61,shut);
        float lid=length(vec2(q.x*1.09-.103*line,line*23./height))-23.;
        vec2 g=q+vec2(1.8-flank*expression.y,1.-expression.z);
        float eye=length(g*vec2(1.11,.967));
        float glint=length(g-vec2(-5.7*flank,8.5));
        float tiny=length(g-vec2(7.8*flank,-8.2));
        vec3 iris=mix(vec3(.036,.147,.145),vec3(.29,.816,.522),smoothstep(-3.,17.,-g.y));
        iris=mix(iris,vec3(.075,.087,.106),wash(length(g*vec2(1.14,.91))-12.17));
        iris=mix(iris,vec3(.142,.086,.086),max(1.-wash(eye-20.),smoothstep(12.,20.,q.y)));
        iris=mix(iris,vec3(.98,1.,.928),max(wash(glint-4.5),wash(tiny-1.74)*.78));
        float dark=wash(lid);
        vec3 lash=vec3(.155,.077,.069);
        col=mix(col,mix(lash,iris,1.-smoothstep(.42,.81,shut)),dark);
        col=mix(col,lash,wash(abs(line)-1.34)*wash(abs(dx)-19.)*shut);
        // Smile and three small whisker roots sit in the cream muzzle.
        float smile=abs(y+43.2+3.7*sin(x*.141)-.09*x)-1.14;
        float split=abs(x)-.86;
        float mouth=max(wash(smile)*wash(x-20.),wash(split)*wash(abs(y+40.)-3.7));
        float freckles=min(length(p.xy*vec2(flank,1.)-vec2(36.,-33.)),min(length(vec2(x-43.,y+39.)),length(vec2(x-31.,y+39.))));
        return mix(col,umber,max(mouth,.72*wash(freckles-1.26)));
     }
     void main(){
        vec3 base=c;
        vec3 p=localCoat.xyz*1000.;
        if(localCoat.w>.5&&localCoat.w<1.5)base=portrait(p,c);
        if(localCoat.w>2.5){
           float f=(localCoat.w-3.)*20.;
           float phase=f+.048*sin(.084*p.x+.026*p.y)+.045*sin(p.y*.12+.056*p.x)+.002*p.x;
           float line=min(abs(phase-7.36)-.954,abs(phase-3.38)-.544);
           float band=1.-smoothstep(-.076,.119,line);
           vec3 coffee=mix(vec3(.557,.268,.141),vec3(.26,.152,.142),smoothstep(2.,11.,f));
           vec3 gold=mix(vec3(1.,.65,.211),vec3(1.,.807,.421),smoothstep(1.,9.,f));
           base=mix(mix(c,coffee,smoothstep(.59,1.81,phase)),gold,band);
           base+=vec3(.052,.033,.009)*smoothstep(.32,.96,p.y*.009)*(1.-band);
        }else if(localCoat.w>1.5){
           // Lay a soft edge across the breast and below the jaw.
           float fringe=abs(sin(p.x*.134))*.56+.44*abs(sin(.097*p.z));
           float chest=p.y+24.-126.*smoothstep(83.,165.,p.z)+.34*abs(p.x)+6.5*fringe;
           float line=p.z-.16*p.y+.0044*p.x*p.x;
           float back=min(abs(line+49.)-9.2,abs(line+103.)-11.7);
           base=mix(base,vec3(.562,.279,.143),wash(back+max(0.,64.-p.y)*.31)*smoothstep(17.,52.,p.y));
           vec3 bib=mix(vec3(1.,.898,.662),vec3(1.,.949,.802),smoothstep(55.,164.,p.z));
           float under=1.-smoothstep(-7.,6.,chest);
           base=mix(base,bib,.56*under+.44*wash(chest));
           base*=1.-.104*smoothstep(17.,51.,p.y)*smoothstep(72.,114.,p.z);
        }
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 sun=normalize(mat3(viewMatrix)*vec3(.62,1.,.28));
        float u=dot(N,sun);
        float edge=1.-max(0.,dot(N,normalize(v)));
        float lit=smoothstep(-.28,-.035,u);
        vec3 tint=mix(vec3(.798,.757,.792),vec3(1.036,1.011,.971),lit)+.04*u;
        vec3 col=base*tint;
        col+=vec3(.103,.085,.049)*smoothstep(.45,.94,edge)*lit*max(u,0.);
        col*=1.-.41*smoothstep(.731,1.,edge)*(1.-.65*lit);
        // Amber guard hairs should take moonlight, never the warm
        // highlight the city compositor reserves for lit windows.
        col=mix(col,vec3(col.r*.824,col.g,max(col.g*.68,col.b)),expression.w);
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
 const upper=new Vector3(),inv=new Quaternion(),down=new Vector3(0,-1,0)
 const chin=new Vector3(),pole=new Vector3(),distance=new Vector3(),toward=new Vector3()
 const shoulder=new Quaternion(),forearm=new Quaternion()
 const pads=new Float32Array(12),flick=new Float32Array(13)
 shadow.material.uniforms.pads={value:pads}
 let before=0
 function pose({time,run=0,tread=0,listen=0,sniff=0,look=0,pitch=0,tilt=0,air=0,turn=0,nap=0,grip=0,groom=0,startle=0,night=0}){
    const dt=max(0,min(.127,time-before));before=time
    const t=time+seed,phase=tread*tau
    const tick=sin(t*3.12)+.45*sin(t*7.77)
    const inhale=sin(3.89*t)+.41*sin(8.2*t)
    const wash=groom*(1-run)*(1-nap)
    const sit=max(.932*wash,listen*(1-run)*(1-nap)),curl=sniff*(1-run)*(1-wash)*(1-nap)
    const spine=joints[body],face=joints[head],nose=joints[muzzle]
    const tuck=.5+.5*sin(phase-.19)
    const rise=.146+.0036*inhale+.009*sit-.029*curl-.044*nap+run*(.009-.03*tuck)-.011*startle
    const lean=-.775*sit+.238*curl+run*.138*cos(phase-.55)+tilt+.071*startle
    spine.position.y=rise
    spine.rotation.set(lean,.053*run*sin(phase*.5),-.101*turn)
    const scrub=t*11.32+.52*sin(6.38*t),shake=.65+.35*sin(scrub-.31)
    const settle=wash*shake
    face.position.set(.031*nap,.080+.018*sit-.019*curl-.079*nap-.022*settle,.158+.019*curl-.018*sit+.011*air-.017*nap)
    const pause=1-Math.max(run,wash,nap)
    const dart=.5*Math.tanh(6.1*sin(2.82*t+sin(1.23*t)))+.5*Math.tanh(4.2*cos(5.3*t))
    const glance=look*(1-wash)*(1-nap)+.023*tick+.087*wash+.073*pause*dart+.92*nap
    face.rotation.set(-lean*.815+.49*curl+.037*inhale-.036*sit+pitch*(1-wash)*(1-nap)+.18*nap+.55*settle,
       glance,.042*tick+.061*sit+.147*turn-.137*settle+.16*nap+pause*(young?.157:.081)*sin(1.65*t),'YXZ')
    nose.position.y=-.028+(.0008+.0019*curl+.001*wash)*sin(28.42*t)
    nose.rotation.x=.047*curl*sin(t*21.4)
    const flash=(p,offset)=>sat(1-abs((t+offset)%p-.088)/.088)
    const blink=max(flash(3.71,1.42),flash(6.31,2.25),nap,Math.min(1,.67*wash+.63*settle))
    expression.set(blink*blink*(3-2*blink),2.8*glance+.56*tick+1.53*pause*dart,-pitch*4-.73*curl,night)
    for(let i=0;i<2;i++){
       const ear=joints[ears[i]],side=i?1:-1
       const twitch=flash(3.03+.96*i,.378+i)*(1-.84*nap)+.34*pause*max(0,dart*side)
       ear.rotation.set(-.164-.585*run-.3*nap+.297*twitch+.061*tick+.13*startle-.271*air,
          .26*side+.107*look+.32*side*twitch,side*(-.134-.341*twitch-.65*nap+.047*tick)+.08*turn)
    }
    // The contact part of a stride travels backwards exactly as fast
    // as the ground. The fore pair lands first, the hocks spring last.
    // Solve in the foot plane, then remove the rolled body transform.
    inv.copy(spine.quaternion).invert()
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
       one.position.x=side*(rear?.062:.052+.011*tucked)
       upper.copy(one.position).applyQuaternion(spine.quaternion)
       // The paws arrive one after the other. Brush up each cheek,
       // release to the side, then tuck back under the chin.
       const beat=scrub+side*.82
       const paw=rear?0:wash*(.913+.086*sin(beat))
       if(paw)chin.set(side*(.038+.012*cos(beat)),-.043+.022*sin(beat),.104+.012*sin(beat-.81))
           .multiply(face.scale).applyQuaternion(face.quaternion).add(face.position)
           .applyQuaternion(spine.quaternion).add(spine.position)
       const resting=.002+.047*lift+.019*air+.13*tucked
       const sole=resting+(.033+.004*sin(3.36*t+side))*tucked*(1-paw)+(chin.y-.014-resting)*paw
       const natural=(rear?-.123:.112)+(rear?.068:-.022)*sit+stroke*stride
       const z=natural+.051*tucked*(1-paw)+(chin.z+.005-natural)*paw
       const x=upper.x-(.023+.003*tick)*side*tucked*(1-paw)+(chin.x-upper.x)*paw
       // A raised elbow swings OUT around the chest before the wrist
       // comes up to the muzzle. Project that bend onto the plane normal
       // to the shoulder-to-paw vector so the toe stays on target.
       distance.set(x-upper.x,sole-rise-upper.y,z-upper.z)
       const len=distance.length()
       const segment=max(rear?.087-.01*sit:.082-.006*tucked,len*.506)
       const bend=Math.sqrt(segment*segment-len*len*.25)
       pole.set(side*(rear?.102:.064+.682*tucked),-1.04*tucked,rear?1:1.21*tucked-1)
       pole.addScaledVector(distance,-pole.dot(distance)/max(1e-9,len*len)).setLength(bend)
       shoulder.setFromUnitVectors(down,toward.copy(distance).multiplyScalar(.5).add(pole).normalize())
       forearm.setFromUnitVectors(down,toward.copy(distance).multiplyScalar(.5).sub(pole).normalize())
       one.quaternion.multiplyQuaternions(inv,shoulder)
       two.quaternion.multiplyQuaternions(shoulder.invert(),forearm)
       two.position.y=toe.position.y=-segment
       toe.rotation.set(-.35*lift+.73*tucked-1.24*paw,side*(.128-.41*tucked),0)
       toe.quaternion.premultiply(forearm.invert())
       pads[ix++]=x;pads[ix++]=z+.018;pads[ix++]=max(0,1-sole*22)
    }
    // Carry lateral acceleration down the plume. Each link follows the
    // last so the tip changes direction after the hips.
    let signal=turn
    for(let k=0;k<tail.length;k++){
       const f=k/12,node=joints[tail[k]],last=flick[k]
       flick[k]+=(signal-last)*(1-exp(-dt*39))
       signal=.5*(last+flick[k])
       const sway=(sin(t*2.03-2.59*f)+.29*sin(t*5.31-4*f))*(1-.83*nap)
       const speed=max(run,air)
       const grazing=1-.807*speed-.836*nap
       const bend=k===0?.536-.195*speed-lean*.61+.092*sway-.34*nap+.084*startle:
          (.076+.147*sin(f*PI)+.02*cos(f*tau))*grazing+.024*sway+.023*speed*sin(phase-3*f)
       node.rotation.set(bend,(k===0?.16:.042)*sway+.102*flick[k]+(k<6?.28:.092)*nap+(.29*(1-speed)+.039*wash)*(k===0?1:k<6?.22:-.134),.039*sway)
    }
    rig.updateMatrixWorld(true)
 }
 pose({time:0})
 return {root,pose,mesh,rig,size,shadow}
}
