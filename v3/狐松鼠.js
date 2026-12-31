import {BufferGeometry,DoubleSide,Euler,Float32BufferAttribute,Group,Mesh,Object3D,PlaneGeometry,ShaderMaterial,Quaternion,Vector3,Vector4} from 'three'

const {cos,sin,PI,abs,max,min,exp}=Math
const amber=0xefa13b,honey=0xffc45a,clove=0x673422,red=0xcb6627
const ink=0x2d1b1b,fur=0xffecbf
const tau=PI*2
// Unused surface code below the travellers' 251–254 range. The tower
// pass only reads it inside the scout's own bounds, at night.
export const furAlpha=249
export const stride=.92
export function bound(tread,run){
 const swing=((tread+.375)%1)/.487
 return swing<1?sin(PI*swing)**1.34*run:0
}
const sat=x=>min(1,max(0,x))
const smooth=x=>x*x*(3-2*x)
// Resting tangents in the animal's frame. Wrap the plume around the
// left flank. Let its broadest part touch the ground and turn the tip
// up beside the chin. Store each tangent relative to the last one.
const curled=[]
{
 const headings=[.94,1.39,1.91,2.31,2.57,2.85,3.09,3.29,3.48,3.63,3.89,4.12,4.27]
 const slopes=[-.28,-.24,-.12,.122,.17,.19,.12,-.034,-.188,-.26,-.348,-.427,-.092]
 const last=new Quaternion()
 headings.forEach((angle,i)=>{
    const direction=new Quaternion().setFromEuler(new Euler(slopes[i],angle,0,'YXZ'))
    curled.push(last.clone().invert().multiply(direction))
    last.copy(direction)
 })
}

// Horizontal sections through the actual skull. Carry the nose bridge
// forward only down the centre, keeping a broad round face beside it.
// Each row gives height, temple, occiput, brow and muzzle projection.
const skull=[
   [-.081,1,-9,11,0],[-.077,28,-51,58,6],[-.069,52,-70,74,17],
   [-.061,69,-81,84,31],[-.052,83,-90,90,43],[-.044,93,-94,93,50],
   [-.036,99,-97,95,54],[-.028,103,-99,96,52],[-.02,105,-101,98,41],
   [-.012,104,-102,99,30],[-.004,102,-102,99,21],[.007,100,-102,99,12],
   [.023,97,-100,98,6],[.041,93,-96,93,2],[.057,85,-89,85,0],
   [.073,73,-79,72,0],[.086,54,-65,53,0],[.095,33,-43,28,0],[.099,1,-9,-6,0]
]
// Sample the same two rings as the visible muzzle for the grooming
// contact. x and y are positive-side head coordinates in metres.
function cheekDepth(x,y){
 let j=1
 while(j<skull.length-1&&skull[j][0]<y)j++
 const a=skull[j-1],b=skull[j],u=sat((y-a[0])/(b[0]-a[0]))
 const at=i=>a[i]+u*(b[i]-a[i])
 const d=Math.sqrt(max(0,1-(x*1000/at(1))**2))
 return .001*((at(3)+at(2)+(at(3)-at(2))*d)*.5+at(4)*d**12)
}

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
 // Fine locks on the crown and inside the ear.
 function lock(id,c,a,b,w,d,bow=0){
    const [x,y,z]=a,[u,v,t]=b
    loft(id,[[0,0,0,w*.68,d*.6],[.33,0,0,w,d],[.67,0,0,w*.72,d*.69],[1,0,0,.0001,.0001]],c,9,
      (i,h,k)=>[x+(u-x)*k+i,y+(v-y)*k+h+bow*sin(PI*k),z+(t-z)*k])
 }
 const {body,head,muzzle,ears,feet,tail}=bones
 coatPart=2
 loft(body,[
   [-.185,0,.014,.002,.004],[-.17,0,.011,.047,.061],[-.142,0,.009,.079,.087],
   [-.098,0,.008,.082,.094],[-.048,0,.008,.074,.081],[-.003,0,.007,.062,.067],
   [.042,0,.012,.064,.074],[.082,0,.017,.071,.089],[.116,0,.024,.07,.091],
   [.141,0,.035,.066,.09],[.166,0,.046,.049,.071],[.184,0,.053,.008,.009]
 ],(d,v,z)=>v>.61?red:v<-.02?honey:amber,26)
 coatPart=1
 // Grow each cheek out of the same surface as the jaw. The longest
 // strands sweep back underneath the ear and the lower ones turn down.
 // Keep the muzzle and both eyes clear of the ruff.
 const ruff=[0,0,0,4,10,6,8,14,7,4,7,2]
 for(let k=0;k<skull.length;k++){
    const [y,w,back,front,nose]=skull[k],n=72
    const start=joints.length
    for(let j=0;j<n;j++){
       const a=tau*j/n,d=cos(a),s=sin(a)
       const tuft=(ruff[k]||0)*exp(-((d+.134)**2)*9)
       const x=s*(w+tuft)
       const z=(front+back+(front-back)*d)*.5+nose*max(0,d)**12-tuft*1.44
       vertex(x*.001,y+tuft*(y+.015)*.008,.001*z,y>.06?amber:honey,head)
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
    // Cup each ear using a single rolled edge. A dark cap wraps right
    // around the tip, with the light of the sky on the inner down.
    const leaf=[
      [-.027,-.003,.04,.02],[.006,.006,.048,.025],[.037,.016,.049,.025],
      [.082,.029,.044,.022],[.104,.037,.04,.02],[.11,.039,.039,.019],
      [.143,.05,.032,.016],[.175,.064,.019,.012],[.204,.084,.0003,.0003]
    ]
    const edge=[-1,-.91,-.76,-.55,0,.55,.76,.91,1,.82,.42,0,-.42,-.82]
    for(let k=0;k<leaf.length;k++){
       const [y,x,w,h]=leaf[k],start=joints.length
       for(let j=0;j<edge.length;j++){
          const u=edge[j],inner=j>1&&j<7
          const z=j>8?-h*(1-u*u)**.56:h*(.41+.64*Math.sin(PI*abs(u)*.75))*(abs(u)===1?.32:1)
          const cap=k>4||k===4&&u<-.52
          const c=cap?(k>6?0x362329:0x49312b):inner?(k<2?0xffce76:abs(u)>.67?0x97472b:0xe6844e):j>8?amber:0x784828
          vertex((x+u*w)*s,y*(1+.018*u),z-.019*(y/.18)**2+.009*u*u,c,ear)
       }
       if(k)bridge(start-edge.length,edge.length)
    }
    for(let k=-1;k<=1;k++)lock(ear,k===0?fur:0xffdd96,[.011*k*s,-.001,.018],
       [s*(.016+k*.015),.066-.016*abs(k),.016+.006*k],.012,.012,.006)
    // Whiskers fan back, just above the edge of the pale cheek.
    for(let k=0;k<2;k++){
       const y=-.036-.008*k
       loft(head,[[0,0,0,.00073,.00072],[.45,0,0,.00064,.0006],[1,0,0,.00008,.00008]],0x865137,5,
         (x,h,t)=>[s*(.042+t*(.102-.013*k)),y+.024*t-.011*t*t-.027*k*t+h,.116-.073*t+x])
    }
    for(const f of feet.filter(f=>f.side===s)){
       const r=f.rear
       // A single sleeve of fur follows the upper and lower bones.
       // Negative tags encode the distance along this two-link limb.
       const profile=[
          [-.53,1,1],[-.34,14,21],[-.12,24,36],[.17,29,42],[.42,30,45],
          [.65,28,42],[.83,26,36],[1,24,32],[1.21,21,25],[1.42,18,21],
          [1.55,17,20],[1.68,16,18],[1.82,15,17],[1.94,15,16],[2,14,15],[2.09,10,12],[2.14,1,1]
       ]
       for(const [t,front,hind] of profile){
          const j=joints.length,w=r?hind:front
          coatPart=-1-t
          for(let i=0;i<16;i++){
             const u=tau*i/16,v=sin(u),a=cos(u)
             const shade=t+.084*v+.038*cos(4*u)
             const c=shade>1.8?clove:shade>1.56?0x975027:shade>1.41?0xd0742d:a*s<-.36?honey:amber
             vertex(.001*(w*a+2*s*sin(t*PI)),t*-.082,.001*(w*v*(r?1.21:1.06)-3*cos(t*PI)),c,t<1?f.elbow:f.wrist)
          }
          if(t>-.53)bridge(j-16,16)
       }
       coatPart=0
       // Stay wide around the carpus when the pad folds against a cheek.
       // The heel sits over the end of the sleeve, even at full flexion.
       const h=r?.023:.019,l=r?.039:.031
       loft(f.pad,[[-.017,0,.011,.002,.002],[-.011,0,.012,h*.79,.012],
          [0,0,.013,h,.014],[l*.52,0,.013,h,.013],[l,0,.012,h*.73,.01],
          [l+.008,0,.009,.001,.001]],clove,14)
       for(let k=-1;k<=1;k++)oval(f.pad,0x713923,.011*k,.0085,l-.006*abs(k),.0082,.0079,.0125,0,10,.157*k)
    }
 }
 // Each ring belongs to one bone. The last rings share the last
 // transform, closing into a few uneven locks instead of a flat cap.
 const sizes=[24,34,44,53,65,78,89,95,97,92,81,66,53,42,32,22,12,0]
 const start=joints.length,rings=[],n=54
 for(let j=0;j<sizes.length;j++){
    const k=min(j,12),base=joints.length
    const end=j>=12,peak=sat((j-7)/5)
    const slope=end?[-.57,-.64,-.72,-.78,-1.16,-3][j-12]:(sizes[min(j+1,12)]-sizes[max(0,j-1)])/90
    for(let i=0;i<n;i++){
       const a=-i*tau/n,x=cos(a),y=sin(a)
       const flow=a-.084*j
       const strand=sin(8*flow+.82*sin(a*3)+.4)+.47*cos(flow*15-.21*j)
       const w=(.48+.52*cos(.76*j-3*a))*strand
       const tuft=cos(6*a+.61*sin(3*a)-.34*j)
       const z=end?.005-.019*(j-12)-(j===17?0:.006*tuft+.004*w+.003*y):
          (j>0?-6*w-peak*(8*y+4*x):0)*.001
       const r=sizes[j]*(1-.026*cos(3*flow)+.038*w+.04*strand*peak+.083*tuft*peak**2)
       coatPart=3+(k-z/.045)*.05
       vertex(.001*(x*r+9*peak**2),.001*(y*r*1.019-14*peak**2),z,amber,tail[k])
       const side=.077*cos(8*flow)*(.68+peak)
       rings.push([x+side*y,y-side*x,slope+.17*peak*(y-x)])
    }
    if(j)bridge(base-n,n)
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
 const body=bone(null),head=bone(body),muzzle=bone(head,0,-.031,.143),ears=[],feet=[],tail=[]
 for(const s of [-1,1]){
    ears.push(bone(head,.052*s,.052,-.013))
    for(const rear of [false,true]){
       const elbow=bone(body,s*(rear?.061:.051),rear?.003:.007,rear?-.103:.091)
       const wrist=bone(elbow,0,-.069,0),pad=bone(wrist,0,-.074,0)
       feet.push({elbow,wrist,pad,rear,side:s,anchor:new Vector3(),fixed:false,dx:0,dy:0,dz:0,step:0,age:0})
    }
 }
 // The little rider has a higher forehead, shorter nose and a
 // shorter brush. Keep the same mesh and contact solver at both ages.
 const young=scale<.9
 if(young){
    joints[head].scale.set(1.214,1.245,.798)
    for(const id of ears)joints[id].scale.set(1.105,.776,1)
 }
 for(let i=0;i<13;i++)tail.push(i?bone(tail[i-1],0,0,young?-.035:-.045):bone(body,0,.03,-.148))
 shared??=coat({body,head,muzzle,ears,feet,tail})
 const expression=new Vector4(0,0,0,0),curve={value:new Vector3()},alertness={value:0}
 const material=new ShaderMaterial({
   uniforms:{bones:{value:joints.map(j=>j.matrixWorld)},inside:{value:+indoor},expression:{value:expression},curve,alertness,pup:{value:+young}},
   vertexShader:`
     attribute float joint;
     attribute vec4 fur;
     varying vec4 localCoat;
     uniform mat4 bones[${joints.length}];
     uniform vec3 curve;
     uniform float inside;
     varying float sunfleck,coatY;
     varying vec3 c,n,v;
     void main(){
        mat4 skin=bones[int(joint)];
        vec3 p=position;
        if(fur.w==2.){
           // Lower the nape with the head, keeping the back below the
           // ears when the muzzle tucks between the front paws.
           float h=smoothstep(-.041,.127,p.z)*curve.x;
           float mid=1.-smoothstep(.014,.143,abs(p.z+.024));
           p.y+=mid*curve.y*(.86+1.82*p.y);
           p.x+=mid*curve.z;
           p.y-=h*(.022+.47*max(p.y,0.));
           p.z-=.026*h;
        }else if(fur.w<0.){
           // Locate the centre of each ring on the solved bones. Rotate
           // the cross sections through the elbow without opening a seam.
           float t=-1.-fur.w;
           int j=int(joint)-int(step(1.,t));
           mat4 a=bones[j],b=bones[j+1];
           skin=a+(b-a)*smoothstep(.54,1.44,t);
           skin[3]=a[3]+(b[3]-a[3])*min(1.,t)+(bones[j+2][3]-b[3])*max(0.,t-1.);
           // Ease the sleeve across the elbow without shortening either
           // segment at the paw. Both sides meet on a shared tangent.
           float fold=max(0.,.38-abs(t-1.));
           skin[3]+=(a[3]+bones[j+2][3]-2.*b[3])*(fold*fold/1.52);
           // Taper inside the heel in the pad's own frame. Extending
           // the forearm all the way along its axis pierced the sole.
           mat4 heel=bones[j+2];
           heel[3]+=.014*heel[1]+.007*heel[2];
           skin+=(heel-skin)*smoothstep(1.69,2.01,t);
           p.y=0.;
        }
        vec4 point=skin*vec4(p,1.);
        coatY=point.y;
        vec4 vert=modelViewMatrix*point;
        if(inside>.5){
           vec3 site=(modelMatrix*point).xyz;
           vec2 d=site.xz+site.y*vec2(1.04,-.23);
           sunfleck=smoothstep(.52,1.83,sin(.87*d.x-.21*d.y)+.68*sin(3.1*d.y+.43*d.x)+.62*cos(3.81*d.x+.14*d.y));
        }
        v=-vert.xyz;
        mat3 bone=mat3(skin);
        vec3 weight=vec3(dot(bone[0],bone[0]),dot(bone[1],bone[1]),dot(bone[2],bone[2]));
        n=normalize(normalMatrix*bone*(normal/max(weight,.0001)));
        if(fur.w<0.){
           // The shoulder follows the limb but shares the coat's
           // lighting where the two surfaces join.
           vec3 shoulder=(point-bones[0][3]).xyz;
           n=normalize(mix(n,normalize(normalMatrix*(shoulder*vec3(1.,.71,.193))),
               .88*smoothstep(-1.89,-.962,fur.w)));
        }
        c=fur.xyz;
        // Project sleeves into the trunk's frame for a continuous coat.
        localCoat=vec4(fur.w<0.?(point-bones[0][3]).xyz*mat3(bones[0]):position,fur.w);
        gl_Position=projectionMatrix*vert;
     }`,
   fragmentShader:`
     varying vec3 n,c,v;
     varying vec4 localCoat;
     varying float sunfleck,coatY;
     uniform float inside,pup,alertness;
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
        float cheek=y+28.-13.*smoothstep(54.,123.,x)-11.*smoothstep(62.,114.,z)
            +6.*exp(-.006*x*x)+smoothstep(72.,108.,x)*(1.9*sin(.147*z)+7.*smoothstep(23.,81.,-z));
        col=mix(col,vec3(.91,.524,.168),.49*smoothstep(13.,83.,y));
        if(z<69.){
           float stripe=abs(y-.175*z-10.+.001*z*z);
           float end=1.-smoothstep(-4.,68.,z);
           col=mix(col,vec3(.449,.231,.139),.94*wash(stripe-11.*end)*smoothstep(-92.,-55.,z)*end);
        }
        // Short strokes on the crown and a warm transition into the
        // whisker pads. A quiet gradient softens the line of the ruff.
        float fore=abs(x-9.)-.45*(y-53.+.19*x);
        col=mix(col,vec3(.998,.765,.357),.47*wash(fore)*smoothstep(-3.,74.,z));
        col=mix(col,cream,.75*wash(cheek)+.25*(1.-smoothstep(-6.,6.,cheek)));
        float blush=max(0.,1.-length(vec2((x-72.)*.58,y+19.))*.078);
        col=mix(col,vec3(.995,.545,.249),blush*.51*smoothstep(2.,55.,z));
        if(z<37.)return col;
        float dx=x-53.+pup*4.,flank=sign(p.x);
        vec2 q=vec2(dx,y-.113*dx+3.*pup)*(1.-pup*.12);
        float shut=expression.x;
        float line=q.y+1.36-.0049*q.x*q.x;
        float arch=length(vec2(dx*.77,(y-33.+.006*dx*dx+alertness*(.145*dx-1.7))*2.9));
        col=mix(col,vec3(1.,.894,.59),wash(arch-9.8));
        col=mix(col,vec3(.937,.526,.161),.34*wash(length(q-vec2(0.,2.))-27.)*(1.-shut));
        // A single dark upper lid tapers just beyond the outside corner.
        float height=mix(20.6-1.84*alertness,1.76,shut);
        float lid=length(vec2(q.x*1.03-.05*line,line*22./height))-22.+.0046*dx*dx;
        vec2 g=q+vec2(1.6-flank*expression.y,.77-expression.z);
        float eye=length(g*vec2(1.006,.952));
        float glint=length(g-vec2(-5.7*flank,8.5));
        float tiny=length(g-vec2(7.8*flank,-8.2));
        vec3 iris=mix(vec3(.043,.254,.161),vec3(.44,.862,.403),smoothstep(-7.,15.,-g.y));
        iris=mix(iris,vec3(.067,.093,.089),wash(length(g*vec2(1.18,.899))-11.74));
        iris=mix(iris,vec3(.142,.086,.086),max(1.-wash(eye-17.66),smoothstep(10.,18.,q.y)));
        iris=mix(iris,vec3(.98,1.,.928),max(wash(glint-3.45),wash(tiny-1.24)*.74));
        float dark=wash(lid);
        vec3 lash=vec3(.155,.077,.069);
        col=mix(col,mix(lash,iris,1.-smoothstep(.42,.81,shut)),dark);
        float flick=wash(abs(line-1.9-.187*dx)-1.56)*wash(abs(dx-20.)-5.);
        col=mix(col,lash,max(flick*(1.-shut),wash(abs(line)-1.34)*wash(abs(dx)-19.)*shut));
        // Smile and three small whisker roots sit in the cream muzzle.
        float smile=abs(y+46.1+mix(2.9*sin(x*.112)-.093*x,.068*x,alertness))-1.02;
        float split=abs(x)-.86;
        float mouth=max(wash(smile)*wash(x-26.),wash(split)*wash(abs(y+42.9)-4.1));
        float freckles=min(length(p.xy*vec2(flank,1.)-vec2(36.,-33.)),min(length(vec2(x-43.,y+39.)),length(vec2(x-31.,y+39.))));
        return mix(col,umber,max(mouth,.72*wash(freckles-1.26)));
     }
     void main(){
        vec3 base=c;
        vec3 p=localCoat.xyz*1000.;
        if(localCoat.w>.5&&localCoat.w<1.5)base=portrait(p,c);
        if(localCoat.w>2.5){
           float f=(localCoat.w-3.)*20.;
           float strand=sin(.071*p.x+.04*p.y-.63*f)+.54*sin(p.y*.129+.038*p.x-.49*f);
           float grain=sin(p.x*.137+p.y*.181+strand)-.42*cos(.25*p.x-.148*p.y);
           float phase=f+.104*strand+.057*grain+.002*p.x-.0021*p.y+.14*sin(.027*p.x-.013*p.y+.28*f);
           float line=min(abs(phase-7.69)-.889,abs(phase-3.54)-.754);
           float band=.77*wash(line*19.)+.23*(1.-smoothstep(-.27,.23,line));
           vec3 coffee=mix(vec3(.582,.295,.173),vec3(.3,.162,.138),smoothstep(2.,11.,f));
           vec3 gold=mix(vec3(1.,.65,.211),vec3(1.,.807,.421),smoothstep(1.,9.,f));
           base=mix(mix(c,coffee,smoothstep(.59,1.81,phase)),gold,band);
           base+=vec3(.084,.053,.025)*(.28*strand+.101*grain+smoothstep(.21,.96,p.y*.012)*(1.-band));
        }else if(localCoat.w>1.5||localCoat.w<0.){
           // Lay a soft edge across the breast and below the jaw.
           float join=smoothstep(-2.05,-1.077,localCoat.w);
           base=mix(vec3(1.,.776,.361),vec3(.853,.413,.136),smoothstep(-48.,93.,p.y));
           float fringe=abs(sin(p.x*.134))*.56+.44*abs(sin(.097*p.z));
           float chest=p.y+24.-126.*smoothstep(83.,165.,p.z)+.34*abs(p.x)+6.5*fringe;
           float line=p.z-.16*p.y+.0044*p.x*p.x+2.5*fringe;
           float back=min(abs(line+49.)-10.1,abs(line+103.)-13.3);
           base=mix(base,vec3(.479,.238,.136),wash(back+max(0.,64.-p.y)*.22)*smoothstep(10.,49.,p.y));
           vec3 bib=mix(vec3(1.,.898,.662),vec3(1.,.949,.802),smoothstep(55.,164.,p.z));
           float under=1.-smoothstep(-7.,6.,chest);
           base=mix(base,bib,(.56*under+.44*wash(chest))*(localCoat.w<0.?.22:1.));
           base=mix(c,base,join);
           base*=1.-.226*smoothstep(8.,52.,p.y)*smoothstep(64.,109.,p.z);
        }
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 sun=normalize(mat3(viewMatrix)*mix(vec3(.62,1.,.28),vec3(-1.04,1.,.23),inside));
        float u=dot(N,sun);
        float edge=1.-max(0.,dot(N,normalize(v)));
        float lit=smoothstep(-.28,-.035,u);
        vec3 tint=mix(vec3(.784,.711,.738),vec3(1.015,.982,.944),lit)+.062*u;
        vec3 col=base*tint;
        col+=pup*base*vec3(.045,.09,.086);
        col+=vec3(.103,.085,.049)*smoothstep(.45,.94,edge)*lit*max(u,0.);
        col*=1.-.41*smoothstep(.731,1.,edge)*(1.-.65*lit);
        float alpha=1.;
        if(inside>.5){
           col=mix(col,vec3(col.r*.824,col.g,max(col.g*.68,col.b)),expression.w);
           float shade=1.-smoothstep(-.076,.162,coatY);
           vec3 canopy=mix(vec3(.579,.687,.779),vec3(.903,.916,.88),sunfleck);
           canopy*=1.-.148*shade;
           vec3 green=vec3(.009,.058,.049)*(1.-smoothstep(-.65,.35,u));
           vec3 rim=pup*vec3(.021,.108,.149)*smoothstep(.55,.95,edge);
           col=sRGBTransferEOTF(vec4(col*canopy+green+vec3(.0,.017,.023)+rim,1.)).rgb;
        }else if(expression.w>.001){
           float ray=dot(N,normalize(mat3(viewMatrix)*vec3(-.096,.493,-1.)));
           vec3 moon=col*vec3(.455,.468,.604)+vec3(.006,.021,.064);
           moon+=vec3(.061,.118,.181)*smoothstep(.26,.87,ray);
           moon+=vec3(.15,.226,.29)*smoothstep(.43,.94,edge)*smoothstep(.02,.68,ray);
           col=mix(col,moon,expression.w);
           alpha=${furAlpha}./255.;
        }
        gl_FragColor=vec4(col*alpha,alpha);
     }`,side:DoubleSide
 })
 const mesh=new Mesh(shared,material)
 mesh.frustumCulled=false
 root.add(mesh)
 const shadeTail=new Vector3()
 const shadow=new Mesh(new PlaneGeometry(1.52,1.49),new ShaderMaterial({
    uniforms:{weight:{value:1},curl:{value:0},shadeTail:{value:shadeTail}},
    vertexShader:`varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float weight, pads[12],curl;uniform vec3 shadeTail;
      void main(){
        vec2 at=p*vec2(.76,-.745)-vec2(0.,.022);
        vec2 sun=at*vec2(4.55,3.12);
        vec2 tuft=at-vec2(0.,-.128),axis=shadeTail.xz-vec2(0.,-.128);
        tuft=(tuft-axis*clamp(dot(tuft,axis)/max(.001,dot(axis,axis)),0.,1.))*5.68;
        float shade=${indoor?'.461':'.314'}*(1.-smoothstep(0.,.96,dot(sun,sun)))+(.187+.205*curl)*(1.-smoothstep(.05,1.,dot(tuft,tuft)));
        for(int k=0;k<12;k+=3){
           vec2 d=(at-vec2(pads[k],pads[k+1]))*vec2(27.,20.);
           shade+=${indoor?'.67':'.479'}*(1.-smoothstep(0.,1.,dot(d,d)))*pads[k+2];
        }
        gl_FragColor=vec4(.049,.032,.03,shade/(1.+.345*shade)*weight);
      }`,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }))
 shadow.rotation.x=-PI/2
 shadow.position.set(0,.009,-.022)
 root.add(shadow)
 root.visible=false
 const upper=new Vector3(),inv=new Quaternion(),down=new Vector3(0,-1,0)
 const chin=new Vector3(),pole=new Vector3(),distance=new Vector3(),toward=new Vector3()
 const shoulder=new Quaternion(),forearm=new Quaternion(),rub=new Quaternion(),unturn=new Quaternion()
 const pads=new Float32Array(12),flick=new Float32Array(13)
 shadow.material.uniforms.pads={value:pads}
 let before=0,rest=0,nest=0,carry=0,haunch=0
 function pose({time,run=0,tread=0,listen=0,sniff=0,look=0,pitch=0,tilt=0,air=0,turn=0,nap=0,grip=0,groom=0,startle=0,night=0,dry=-1,listenEar=0,cant=0,curious=0,trail=false,span=1,brace=0,trot=0}){
    const jump=time<before||time-before>.24
    const dt=max(0,min(.127,time-before));before=time
    const t=time+seed,phase=tread*tau
    const tick=sin(t*3.12)+.45*sin(t*7.77)
    const inhale=sin(3.89*t)+.41*sin(8.2*t)
    // Eyes and ears react first. Give the body and the heavier plume
    // separate settling times so the brush never snaps out of a coil.
    const downbeat=smooth(sat(nap*1.32))*(1-run)
    rest+=(downbeat-rest)*(jump?1:1-exp(-dt*(downbeat>rest?10:5.9+run*15)))
    // Arch as the hocks tuck. Stretch the waist on the next reach.
    curve.value.set(rest,run*(.005+.024*cos(phase-2.06))*(1-.6*trot),.033*turn*run)
    const wrap=smooth(sat(nap*1.62-.62))*(1-run)
    nest+=(wrap-nest)*(jump?1:1-exp(-dt*((wrap>nest?5.1:2.56)+run*13)))
    shadow.material.uniforms.curl.value=nest**3
    const wash=groom*(1-run)*(1-nap)
    // A damp animal braces its feet and rolls the head first. The
    // shoulders, ears and tail follow the same diminishing wave.
    const toss=dry-.218
    const shakeOff=toss>0?smooth(sat(toss/.143))*smooth(sat((.723-toss)/.238)):0
    const wave=shakeOff?toss*(39.8-6.4*toss):0
    const shakeHead=shakeOff*sin(wave),shakeBody=shakeOff*sin(wave-1.24)
    const pausePaw=curious*(1-run)*(1-rest)*(1-wash)*(1-shakeOff)
    // At the tower, settle back onto all fours instead of holding both
    // paws just above the slab during a long, half-seated look around.
    const perch=indoor?listen:smooth(sat((listen-.295)/.345))
    // Ease out of an upright pose before the first shake passes the ears.
    haunch=dry<0||jump?perch:max(perch,haunch-4.31*dt)
    const sitting=haunch*(1-run)*(1-rest)*(1-smooth(sat(1.18*abs(pausePaw))))
    alertness.value=sat(run+.72*abs(pausePaw)+.66*startle+.34*sitting+.47*sniff)
    // When the chest takes the last step the tail is still streaming
    // out behind it. Carry that momentum through the pause.
    carry+=(run-carry)*(jump?1:1-exp(-dt*(run>carry?27:6.48)))
    const sit=max(.932*wash,sitting),curl=sniff*(1-run)*(1-wash)*(1-rest)
    const spine=joints[body],face=joints[head],nose=joints[muzzle]
    const tuck=.5+.5*(sin(phase-.19)*(1-trot)+.53*sin(2*phase)*trot)
    const rise=.146+.0036*inhale+.009*sit-.029*curl-.044*rest+run*(.013-.037*tuck)-.011*startle-.018*shakeOff-.02*brace-.013*max(0,1-abs(toss+.005)*22)
    const lean=-.775*sit+.238*curl+run*(.176-.127*trot)*cos(phase-.55)+tilt+.071*startle+.109*brace
    spine.position.set(-.019*pausePaw,rise,0)
    spine.rotation.set(lean,.053*run*sin(phase*.5),-(.101+.113*run)*turn+.158*shakeBody)
    const scrub=t*11.32+.52*sin(6.38*t),shake=.65+.35*sin(scrub-.31)
    const settle=wash*shake
    face.position.set(.026*rest,.08+(young?.012:0)+.018*sit-.019*curl-.073*rest-.022*settle,.158+.019*curl-.018*sit+.011*air-.012*rest)
    const pause=1-Math.max(run,wash,nap)
    const dart=.5*Math.tanh(6.1*sin(2.82*t+sin(1.23*t)))+.5*Math.tanh(4.2*cos(5.3*t))
    const glance=look*(1-wash)*(1-rest)+.023*tick+.087*wash+.073*pause*dart-.46*rest
    face.rotation.set(-lean*.815+.49*curl+.037*inhale-.036*sit+pitch*(1-wash)*(1-rest)+.159*rest+.55*settle+.18*shakeOff,
       glance+.185*shakeHead+.1*wash*cos(scrub-.62),cant-.105*wash*sin(scrub)-.32*pausePaw+.042*tick+.061*sit+.147*turn-.137*settle-.171*rest+.414*shakeHead+pause*(young?.157:.081)*sin(1.65*t),'YXZ')
    nose.position.y=-.031+(.0008+.0019*curl+.001*wash)*sin(28.42*t)
    nose.rotation.x=.047*curl*sin(t*21.4)
    const flash=(p,offset)=>sat(1-abs((t+offset)%p-.088)/.088)
    const blink=max(flash(3.71,1.42),flash(6.31,2.25),shakeOff,sat(1.81*nap-.81),Math.min(1,.67*wash+.63*settle))
    expression.set(blink*blink*(3-2*blink),2.8*glance+.56*tick+1.53*pause*dart,-pitch*4-.73*curl,night)
    for(let i=0;i<2;i++){
       const ear=joints[ears[i]],side=i?1:-1
       const twitch=flash(3.03+.96*i,.378+i)*(1-.84*nap)+.34*pause*max(0,dart*side)+i*listenEar
       ear.rotation.set(-.164-(.514+side*.113)*run-.3*nap+.297*twitch+.061*tick+.13*startle-.254*air,
          .26*side+.107*look+.32*side*twitch,side*(-.134-.341*twitch-.65*nap+.047*tick-.32*shakeOff)+.08*turn-.213*shakeOff*cos(wave-.23*side))
    }
    // The contact part of a stride travels backwards exactly as fast
    // as the ground. The fore pair lands first, the hocks spring last.
    // Solve in the foot plane, then remove the rolled body transform.
    inv.copy(spine.quaternion).invert()
    if(trail)unturn.copy(root.quaternion).invert()
    let ix=0
    for(const leg of feet){
       const {elbow,wrist,pad,rear,side}=leg
       // The outer leg leads through a bend. Blend from a gallop into
       // alternating diagonal pairs, with a longer ground phase.
       const land=(rear?.388:.132)+side*(rear?.057:.069)
       const diagonal=(rear?.552:.052)+side*.25
       const f=tread-land-(diagonal-land)*trot
       const part=f-Math.floor(f)
       const stance=.204+.209*trot
       const swing=sat((part-stance)/(1-stance))
       const lift=sin(swing*PI)**1.49*run*(1-.27*trot)
       // Carry the contact velocity through lift-off and touchdown.
       // Ease the reach through the middle of the unloaded stride.
       const reach=swing**3*(10+swing*(-15+6*swing))
       const sweep=(1-stance)/tau*sin(tau*swing)/(1+34*(1-cos(tau*swing))**2)
       const stroke=(part<stance?.5*stance-part:stance*(reach-.5)-sweep)*run
       const raised=rear?0:max(0,pausePaw*side)
       const tucked=rear?0:max(grip,indoor||dry>=0?sit:smooth(sat((sit-.307)/.697)),.39*raised)
       const one=joints[elbow],two=joints[wrist],toe=joints[pad]
       one.position.x=side*(rear?.052:.048+.015*tucked)
       upper.copy(one.position).applyQuaternion(spine.quaternion)
       // The paws arrive one after the other. Brush up each cheek,
       // release to the side, then tuck back under the chin.
       const beat=scrub+side*1.31
       const paw=rear?0:wash
       if(paw){
          const a=.044-.018*cos(beat),h=-.024+.022*sin(beat),depth=cheekDepth(a,h)
          const dx=cheekDepth(a-.004,h)-cheekDepth(a+.004,h)
          const dy=cheekDepth(a,h-.004)-cheekDepth(a,h+.004)
          // Orient the pad tangent to the cheek. Solve for the wrist,
          // after accounting for the length and angle of the toes.
          toe.rotation.set(-PI/2-Math.atan2(dy,Math.hypot(dx,.008)),side*Math.atan2(dx,.008),0,'YXZ')
          rub.multiplyQuaternions(face.quaternion,toe.quaternion).premultiply(spine.quaternion)
          chin.set(a*side,h,depth).multiply(face.scale).applyQuaternion(face.quaternion).add(face.position)
              .applyQuaternion(spine.quaternion).add(spine.position)
              .sub(toward.set(0,.023,.022).applyQuaternion(rub))
       }
       const peep=tucked*(1-wash)*(.011*sin(4.68*t+side)+.006*side*dart)
       const resting=.002+.047*lift+.019*air+.13*tucked+peep
       let sole=resting+(.033+.004*sin(3.36*t+side))*tucked*(1-paw)+(chin.y-resting)*paw
       const natural=(rear?-.123:.112)+(rear?.068:-.022)*sit+stroke*stride*span+(rear?.026:.038)*rest
       let z=natural+(.051*tucked+.41*peep)*(1-paw)+(chin.z-natural)*paw+.029*raised
       let x=upper.x+spine.position.x*raised-(.023+.003*tick)*side*tucked*(1-paw)+(chin.x-upper.x)*paw
       // Keep a loaded paw in place through a bend. Release the small
       // lateral correction over the next lift, before the toes extend.
       if(trail){
          const planted=run>.295&&air<.038&&part<stance+.019&&tucked<.09
          if(planted){
             leg.step=0
             if(!leg.fixed||jump){
                leg.anchor.set(x,sole,z).applyQuaternion(root.quaternion).multiplyScalar(size).add(root.position)
             }
             toward.subVectors(leg.anchor,root.position).applyQuaternion(unturn).multiplyScalar(1/size)
             toward.set(toward.x-x,toward.y-sole,toward.z-z).clampLength(0,.069)
             leg.dx=toward.x;leg.dy=max(-.027,min(.048,toward.y));leg.dz=toward.z
          }else{
             const fade=jump?0:exp(-dt*(18+40*lift))
             // If the last stance finished behind the hips, lift
             // that paw back under the body instead of skating it.
             if(jump)leg.step=0
             else if(leg.fixed&&run<=.295){
                leg.step=min(.043,.66*Math.hypot(leg.dx,leg.dz))
                leg.age=0
             }
             if(leg.step){
                leg.age+=dt
                if(leg.age<.14)sole+=leg.step*sin(PI*leg.age/.14)
                else leg.step=0
             }
             leg.dx*=fade;leg.dy*=fade*fade;leg.dz*=fade
          }
          leg.fixed=planted
          x+=leg.dx;sole+=leg.dy;z+=leg.dz
       }
       // A raised elbow swings OUT around the chest before the wrist
       // comes up to the muzzle. Project that bend onto the plane normal
       // to the shoulder-to-paw vector so the toe stays on target.
       distance.set(x-upper.x-spine.position.x,sole-rise-upper.y,z-upper.z)
       const len=distance.length()
       const segment=max(rear?.087-.01*sit:.082-.006*tucked-.01*rest,len*.506)
       const bend=Math.sqrt(segment*segment-len*len*.25)
       pole.set(side*(rear?.102:.064+.682*tucked),-1.04*tucked,rear?1:1.21*tucked-1)
       pole.addScaledVector(distance,-pole.dot(distance)/max(1e-9,len*len)).setLength(bend)
       shoulder.setFromUnitVectors(down,toward.copy(distance).multiplyScalar(.5).add(pole).normalize())
       forearm.setFromUnitVectors(down,toward.copy(distance).multiplyScalar(.5).sub(pole).normalize())
       one.quaternion.multiplyQuaternions(inv,shoulder)
       two.quaternion.multiplyQuaternions(shoulder.invert(),forearm)
       two.position.y=toe.position.y=-segment
       toe.rotation.set(-.35*lift+.73*tucked,side*(.128-.41*tucked),0,'XYZ')
       if(paw)toe.quaternion.slerp(rub,paw)
       toe.quaternion.premultiply(forearm.invert())
       pads[ix++]=x;pads[ix++]=z+.018;pads[ix++]=sat(1-sole*22)
    }
    // Carry lateral acceleration down the plume. Each link follows the
    // last so the tip changes direction after the hips.
    let signal=turn+.47*shakeBody
    for(let k=0;k<tail.length;k++){
       const f=k/12,node=joints[tail[k]],last=flick[k]
       flick[k]+=(signal-last)*(1-exp(-dt*39))
       signal=.5*(last+flick[k])
       const sway=(sin(t*2.03-2.59*f)+.29*sin(t*5.31-4*f))*(1-.83*nap)
       const speed=max(run,air,carry)
       const grazing=1-.807*speed-.836*nap
       const bend=k===0?.474-.139*speed-lean*.61+.086*sway-.34*nap+.084*startle:
          (.071+.11*sin(f*PI)+.03*cos(f*tau)+.057*f**4)*grazing+.021*sway+(.023+.039*f)*speed*sin(phase-4.3*f)
       node.rotation.set(bend,(k===0?.18:.042)*sway+.102*flick[k]+(k<6?.28:.092)*nap+(.454*(1-speed)+.019*wash)*(k===0?1:k<6?.178:-.089),.039*sway)
       if(nest)node.quaternion.slerp(curled[k],nest)
    }
    rig.updateMatrixWorld(true)
    shadeTail.setFromMatrixPosition(joints[tail[8]].matrixWorld)
 }
 pose({time:0})
 return {root,pose,mesh,rig,size,shadow}
}
