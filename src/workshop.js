import * as T from 'three'
import {breezeGL} from './meadow.js'
const {sin,cos,abs,max,min,floor,sqrt,hypot,PI}=Math
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),tau=PI*2
const Y=V(0,1,0),zero=[0,0,0]
const vec=a=>Array.isArray(a)?V(...a):a
const pow=(x,y)=>Math.sign(x)*Math.pow(abs(x),y)
export const iron=c=>[c,1],copper=c=>[c,2],lacquer=c=>[c,3],glow=c=>[c,4],cloth=c=>[c,5],moss=c=>[c,6],glass=c=>[c,7],wing=c=>[c,8],skin=c=>[c,9],hide=c=>[c,10]
export function seeded(seed=271827){
 return function(a=0,b=1){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
}
function matrix(p,rotation=null,scale=null){
 const q=rotation?.isQuaternion?rotation:new T.Quaternion().setFromEuler(new T.Euler(...(rotation||zero)))
 return new T.Matrix4().compose(vec(p),q,scale?vec(scale):V(1,1,1))
}
// Sculpt the rigid pieces in joint space. Bake rivets, edge piping, panels,
// folds and organic details into the same draw as their parent. The skeleton
// remains independent per actor, and instances share the triangle buffers.
export class Workshop{
 constructor(){
   this.frame=new T.Matrix4()
   this.parts=[];this.joints=[];this.detail=0;this.hide=0
   this.node('root',-1)
 }
 node(name,parent='root',x=0,y=0,z=0){
    this.joints.push({name,parent,pt:[x,y,z]})
    this.current=this.joints.length-1
    return name
 }
 at(name){this.current=this.joints.findIndex(v=>v.name===name);if(this.current<0)throw Error('joint '+name);return this}
 place(pt,rot,build,scale){
    let keep=this.frame;this.frame=keep.clone().multiply(matrix(pt,rot,scale));build();this.frame=keep
 }
 fine(build){let save=this.detail;this.detail=1;build();this.detail=save}
 masked(build){let save=this.hide;this.hide=1;build();this.hide=save}
 piece(g,ink,local){
   let mat=this.frame.clone()
   if(local)mat.multiply(local)
   g.applyMatrix4(mat)
   this.parts.push({g,ink,id:this.current,detail:this.detail,hide:this.hide})
   return g
 }
 patch(rows,n,point,ink,wrap=true){
   const w=wrap?n:n+1
   const ps=[],idx=[]
   for(let j=0;j<=rows;j++)for(let i=0;i<w;i++){
     let p=point(i/n,j/rows,j,i)
     if(p.isVector3)ps.push(p.x,p.y,p.z)
     else ps.push(...p)
     if(j<rows&&i<n){let a=j*w+i,b=j*w+(i+1)%w;idx.push(a,b,b+w,a,b+w,a+w)}
   }
   let g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(idx)
   g.computeVertexNormals();return this.piece(g,ink)
 }
 // Row order is [height, half width, half depth, fore / aft, left / right].
 shell(profile,ink,n=22,power=1,warp=null){
   return this.patch(profile.length-1,n,(s,t,j)=>{
      let [y,a,b=a,z=0,x=0]=profile[j],u=s*tau
      let p=[x+a*pow(sin(u),power),y,z+b*pow(cos(u),power)]
      return warp?warp(p,u,j):p
   },ink)
 }
 ball(x,y,z,a,b,c,ink,rot=null,n=14,k=9){
   return this.piece(new T.SphereGeometry(1,n,k),ink,matrix([x,y,z],rot,[a,b,c]))
 }
 bead(pt,r,col,n=10,k=7){this.ball(...pt,r,r,r,col,null,n,k)}
 pad(x,y,z,rx,ry,rz,ink,power=.49,rot=null,n=20){
   this.place([x,y,z],rot,()=>{
      const pr=[]
      for(let i=0;i<=10;i++){
        let a=(i/10-.5)*PI
        pr.push([ry*pow(sin(a),power),rx*pow(cos(a),power),rz*pow(cos(a),power)])
      }
      this.shell(pr,ink,n,power)
   })
 }
 box(x,y,z,w,h,d,ink,rot){this.piece(new T.BoxGeometry(w,h,d),ink,matrix([x,y,z],rot))}
 rod(a,b,r,ink,s=r,n=10){
   a=vec(a);b=vec(b);let v=b.clone().sub(a),length=v.length()
   if(length<1e-6)return
   let Q=new T.Quaternion().setFromUnitVectors(Y,v.normalize())
   this.piece(new T.CylinderGeometry(s,r,length,n),ink,matrix(a.clone().lerp(b,.5),Q))
 }
 tube(path,r,ink,segments=0,n=7,closed=false){
   const curve=new T.CatmullRomCurve3(path.map(vec),closed)
   this.piece(new T.TubeGeometry(curve,segments||max(7,path.length*3),r,n,closed),ink)
 }
 ring(center,rx,ry,r,ink,rot=null,n=24,k=7){
   this.place(center,rot,()=>{
     let path=Array.from({length:16},(_,i)=>[rx*cos(tau*i/16),ry*sin(tau*i/16),0])
     this.tube(path,r,ink,n,k,true)
   })
 }
 plaque(outline,z,depth,bevel,ink,segments=3){
   const shape=new T.Shape(outline.map(a=>new T.Vector2(...a)))
   const g=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:segments})
   this.piece(g,ink,matrix([0,0,z]))
 }
 finish(){
   const build=clear=>{
     const parts=this.parts.filter(p=>clear===(p.ink[1]===7||p.ink[1]===8)).sort((a,b)=>a.detail-b.detail)
     const count=parts.reduce((n,v)=>n+v.g.attributes.position.count,0)
     if(!count)return null
     let ps=new Float32Array(count*3),ns=new Float32Array(count*3),color=new Float32Array(count*4),links=new Float32Array(count*2)
     let off=0,indices=[],limit=null
     for(let {g,ink,id,detail,hide} of parts){
       if(detail&&limit===null)limit=indices.length
       let {position,normal}=g.attributes,n=position.count
       ps.set(position.array,off*3);ns.set(normal.array,off*3)
       let [c,k]=typeof ink==='number'?[ink,0]:ink
       const r=(c>>16&255)/255,b=(c>>8&255)/255,a=(c&255)/255
       for(let i=off;i<off+n;i++){
         color[i*4]=r;color[i*4+1]=b;color[i*4+2]=a;color[i*4+3]=k
         if(k===6&&n===12)color[i*4+3]+=.319*(Math.floor((i-off)/3)/3)**2
         links[i*2]=id;links[i*2+1]=hide
       }
       if(g.index){for(let i of g.index.array)indices.push(i+off)}
       else for(let i=0;i<n;i++)indices.push(i+off)
       off+=n
     }
     let geometry=new T.BufferGeometry()
     for(let [name,a,n] of [['position',ps,3],['normal',ns,3],['glaze',color,4],['links',links,2]])geometry.setAttribute(name,new T.BufferAttribute(a,n))
     geometry.setIndex(indices)
     const simple=new T.BufferGeometry()
     for(let [n,attr] of Object.entries(geometry.attributes))simple.setAttribute(n,attr)
     simple.setIndex(geometry.index);simple.setDrawRange(0,limit??indices.length)
     return {geometry,simple}
   }
   return {body:build(false),translucent:build(true),joints:this.joints}
 }
}

const transform=`
attribute vec2 links;
uniform highp sampler2D paletteTex;
uniform float inside;
mat4 bone(){
  int n=int(links.x);
  return mat4(texelFetch(paletteTex,ivec2(0,n),0),texelFetch(paletteTex,ivec2(1,n),0),
              texelFetch(paletteTex,ivec2(2,n),0),texelFetch(paletteTex,ivec2(3,n),0));
}`
const flexible=`
attribute vec2 links;
attribute vec4 jointMix;
uniform highp sampler2D paletteTex;
uniform float inside;
mat4 pose(int n){
  return mat4(texelFetch(paletteTex,ivec2(0,n),0),texelFetch(paletteTex,ivec2(1,n),0),
              texelFetch(paletteTex,ivec2(2,n),0),texelFetch(paletteTex,ivec2(3,n),0));
}
mat4 bone(){
  mat4 first=pose(int(links.x));
  if(jointMix.w<.5)return first;
  float a=clamp(fract(jointMix.w)/.99,0.,1.);
  mat4 second=pose(int(jointMix.w));
  // Interpolate orientation around the common joint, rather than
  // shrinking the inside of a sharply bent knee to a flat ribbon.
  mat3 frame=mat3(first)*(1.-a)+mat3(second)*a;
  vec3 along=normalize(frame[1]);
  vec3 back=normalize(cross(frame[0],along));
  vec3 right=cross(along,back);
  vec3 elbow=second[3].xyz;
  return mat4(vec4(right,0.),vec4(along,0.),vec4(back,0.),vec4(elbow+along*jointMix.y,1.));
}`
const vertex=transform+breezeGL+`
uniform float tm;
attribute vec4 glaze;
attribute float cavity;
varying float patina;
varying vec3 localPt,rawN;
varying vec4 shadeInk;varying vec3 place,rest,N;
void main(){
 mat4 m=bone();
 place=(m*vec4(position,1.)).xyz;
 rest=position+links.x*vec3(.49,.135,.319);
 N=mat3(m)*(glaze.w>13.18&&glaze.w<13.39?normalize(.21*normal+.79*normalize((position-vec3(0.,.146,.006))*vec3(1.07,.88,1.))):normal);
 shadeInk=glaze;
 patina=cavity;localPt=position;rawN=normal;
 if(glaze.w>6.001&&glaze.w<6.4){
    float w=breath(place.xz,tm);
    float phase=tm*4.+13.*position.x+3.*position.y;
    place.xz+=vec2(.037,.031)*(glaze.w-6.)*(w+.279*sin(phase));
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(place,1.);
 if(inside*links.y>.5)gl_Position=vec4(2.,2.,2.,1.);
}`
const surface=`
varying float patina;
varying vec3 localPt,rawN;
varying vec4 shadeInk;
varying vec3 place,rest,N;
uniform highp sampler3D tufts;
uniform sampler2D craft;
uniform float age;
vec3 eyeReflection(vec3 q){
  float horizon=smoothstep(-.14,.18,q.y);
  vec3 c=mix(vec3(.387,.472,.299),vec3(.862,.948,.981),horizon);
  c=mix(c,vec3(.237,.658,.823),smoothstep(.087,.927,q.y));
  float streak=smoothstep(.008,.061,q.y)*(1.-smoothstep(.112,.266,q.y));
  return c+vec3(.327,.29,.212)*streak;
}
void main(){
 vec3 p=place;
 vec3 n=normalize(N),v=normalize(eye-p);
 if(dot(n,v)<0.)n=-n;
 float front=max(dot(n,v),0.);
 float rim=1.-front;
 float k=shadeInk.a;
 vec3 pigment=shadeInk.rgb;
 bool weathered=k>.5&&k<1.5;
 bool enamel=k>1.5&&k<2.5;
 bool polished=k>2.5&&k<3.5;
 bool lighted=k>3.5&&k<4.5;
 bool felt=k>4.5&&k<5.5;
 bool green=k>5.5&&k<6.5;
 bool hide=k>9.5;
 bool windowpane=k>6.5&&k<7.5;
 bool lace=k>7.5&&k<8.5;
 float key=dot(n,light);
 float sh=castShadow(p+light*.097);
 if(sh<.96)sh*=.79+.21*shafts(p);
 float ao=shelterAt(p);
 vec3 reflected=reflect(-v,n);
 float spec=max(0.,dot(n,normalize(v+light)));
 float bandL=smoothstep(-.36,.31,key);
 float knee=.36*bandL+.45*smoothstep(-.033,.104,key)+.19*max(key,0.);
 float bounce=clamp(.46+.54*n.y,0.,1.);
 float alpha=1.;
 vec2 grain=textureLod(tufts,rest*vec3(.177,.169,.213),0.).rg-.5;
 float tooth=textureLod(tufts,rest*1.68,0.).r-.49;
 float pitting=0.;
 float distanceView=length(eye-p);
 float detail=1.-smoothstep(8.,24.,distanceView);
 float scratch=.0;
 float rough=.0;
 float patinaEdge=smoothstep(.053,.586,patina);
 if(weathered||enamel||green||hide){
   vec3 w=abs(rawN);
   w*=w;w*=w;
   w/=max(.001,w.x+w.y+w.z);
   vec2 q=rest.xy+vec2(.612,.152)*rest.z;
   vec3 base=rest*vec3(1.195,1.057,1.292)+.14*age;
   vec3 sheet=patinaAt(base.xy+.24)*w.z+patinaAt(base.yz+.65)*w.x+patinaAt(base.xz+.412)*w.y;
   float value=dot(sheet,vec3(.278,.59,.132));
   float tide=.619*grain.r+.563*tooth;
   float tooth2=noise(q*225.67);
   float stain=noise(q*8.796+age*13.141);
   float scar=noise(q*vec2(103.13,9.214)+.041*grain.yx);
   float pits=noise(q*83.516+sheet.g);
   float lime=noise(q*31.92);
   float scuff=noise(q*vec2(17.291,362.218)+q.yx*vec2(8.32,-62.799));
   float scratchLine=smoothstep(.852,.987,scuff+.178*(lime-.5))*(.5+.5*scar);
   float patinaMask=smoothstep(.059,.259,sheet.g-.763*sheet.r+.075*(pits-.37));
   pitting=smoothstep(.682,.851,.447*stain+.288*lime+.282*pits+.273*tide+.173*patinaEdge);
   rough=(value-.408)*.871+.126*tide+.087*(scar-.477)+.087*(lime-.492)+.071*(tooth2-.541)*detail;
   float chipped=smoothstep(.51,.736,.631*patinaMask+.375*pits+.169*tide);
   scratch=(scratchLine+.719*smoothstep(.869,.994,scar+.23*(pits-.562)))*detail;
   if(weathered){
     vec3 peat=vec3(.298,.36,.181)+(sheet-.39)*.413;
     vec3 olive=vec3(.518,.566,.221)+vec3(.241,.227,.228)*grain.y;
     pigment=pigment*vec3(.786,.842,.887)+vec3(.054,.071,.057)*.803;
     pigment=pigment*(.98+.197*tide+.174*(stain-.491)+.627*rough);
     pigment+=.241*(sheet-value)*vec3(.632,.832,.401);
     float lichen=clamp(pitting*(.57+.29*age)+chipped*.843,0.,.96)*(k>1.22?.219:1.);
     pigment=mix(pigment,mix(peat,olive,lime),lichen);
     pigment-=vec3(.126,.096,.086)*smoothstep(.68,.859,.63*patinaEdge+.39*stain+.189*pits);
     pigment+=vec3(.134,.129,.112)*scratch;
     if(k>1.28)pigment=mix(pigment,vec3(.846,.717,.51)+.28*rough,.627);
     if(k>1.22)pigment=mix(pigment,shadeInk.rgb*vec3(.912,.943,.955),.22);
     pigment*=vec3(1.032-.149*age,1.005-.064*age,.982+.041*age);
     pigment-=vec3(.118,.101,.083)*smoothstep(.802,.992,.57*(1.-pits)+.50*lime+.158*tide);
     pitting=max(lichen,pitting);
   }else if(enamel){
     pigment*=.992+.151*tide+.078*(stain-.433)+.397*rough;
     pigment+=vec3(.053,.054,.043)*(scar-.5);
     pigment+=vec3(.231,.167,.102)*scratch;
     float ox=chipped*(.178+.622*patinaEdge)+pitting*.376;
     pigment=mix(pigment,vec3(.226,.45,.38)+.17*(sheet-.432),min(.861,ox));
   }else if(green){
     vec3 moss=pillow(q*3.76+vec2(.103,.297)*age);
     float fleck=smoothstep(.66,.793,.673*lime+.44*tooth2);
     vec3 olive=vec3(.111,.062,.028)*smoothstep(.682,.905,age);
     pigment=mix(pigment*vec3(.714,.741,.862),moss*vec3(.978,1.152,.886),.507);
     pigment+=olive+.31*rough+.227*(pits-.43)+vec3(.113,.112,.057)*fleck;
     pigment*=1.-.309*patinaEdge;
   }else{
     float crease=smoothstep(.487,.75,.683*value+.731*lime+.116*tide);
     vec3 dye=pigment*vec3(.936,.836,.817);
     dye*=1.+.128*(stain-.464)+.203*(pits-.496)+.126*rough;
     dye+=vec3(.069,.045,.033)*crease;
     pigment=dye+.119*scratch+.038*(tooth2-.5)*detail;
   }
 }else if(felt){
    pigment*=.953+.223*grain.x+.159*tooth+.074*detail*(noise(rest.xy*111.8)-.5);
    if(k>5.2){
       vec2 strand=vec2(rest.y-.251*rest.z+.267*rest.x,rest.x+rest.z);
       float down=noise(strand*vec2(631.,117.));
       float tip=noise(strand*vec2(97.,31.)+vec2(down*.42,0.));
       float fuzz=dot(rawN,vec3(.56,.781,-.212));
       vec3 pale=pigment*vec3(.941,.924,1.039)+vec3(.101,.092,.097);
       pigment=mix(pigment,pale,.42+.31*fuzz);
       pigment*=.879+.144*tip+.136*down;
    }
 }
 float weight=sh*(.237+.763*knee);
 vec3 fill=pigment*vec3(.552,.643,.735)*(.79+.407*bounce)+vec3(.024,.049,.061);
 vec3 c=mix(fill,pigment*vec3(1.111,1.051,.939),weight);
 c*=bounceTint(ao,sh);
 if(green){
   c+=vec3(.143,.144,.03)*max(0.,key)*sh*(.63+grain.x);
   c*=.728+.319*bounce;
 }else if(!felt&&k<4.5){
   float amount=polished?.411:enamel?.19:weathered?.136:.057;
   float bright=pow(spec,polished?94.:enamel?76.:50.);
   vec3 sky=eyeReflection(reflected);
   float wax=.124+.808*sh;
   float brush=clamp(bright+.263*grain.x+.079*tooth+.82*rough+.148*scratch,0.,1.);
   if(enamel){
     vec3 p=reflected;
     float band=1.-smoothstep(.126,.329,abs(p.y-.263+grain.x*.062));
     c+=band*vec3(.11,.09,.079)*(.37+.61*sh);
     c*=.927+.062*grain.y;
   }
   float glint=smoothstep(.312,.553,brush)+.61*smoothstep(.724,.836,brush);
   if(weathered||enamel){
      float weight=weathered?.756:1.;
      float b=reflected.y+.17*rough+.063*grain.r;
      float floorBand=(1.-smoothstep(-.056,.237,b))*(.684+.316*bounce);
      float silk=(1.-smoothstep(.086,.261,abs(b-.345)))*(.763+.237*rim);
      float cloud=smoothstep(.35,.44,b)*(1.-smoothstep(.508,.756,b));
      float fleck=smoothstep(.674,.708,b+.063*tooth);
      c*=1.-.143*floorBand*weight;
      c+=vec3(.113,.128,.131)*weight*(.461+.539*sh)*(silk+.579*cloud+.328*fleck)*(1.-.67*pitting);
      c+=vec3(.092,.078,.051)*scratch*sh;
      c-=.032*patinaEdge;
      if(weathered)c=mix(c,vec3(dot(c,vec3(.258,.648,.094))),.168);
   }
   c+=wax*vec3(1.,.921,.778)*(amount*glint+.091*bright)*(1.-.68*pitting);
   c+=amount*sky*(.073+.341*smoothstep(.024,.124,reflected.y)*(1.-smoothstep(.132,.287,reflected.y))+.337*rim*rim);
   c+=vec3(.087,.068,.038)*pow(max(0.,key),4.)*sh;
   if(polished)c+=vec3(.156,.174,.178)*smoothstep(.56,.575,reflected.y)*(.408+.592*rim);
 }
 if(hide){
    c+=vec3(.138,.119,.083)*pow(spec,12.)*(.333+.667*sh);
    c+=vec3(.143,.096,.071)*smoothstep(.41,.92,rim+rough*.46);
    c*=1.-.37*patinaEdge;
 }
 if(windowpane||lace){
   float sheen=pow(rim,2.2);
   float shine=pow(spec,42.);
   vec3 sky=eyeReflection(reflected);
   if(lace){
     float phase=27.323*rim+3.93*abs(localPt.x)+sin(6.371*localPt.z)+.977*grain.x;
     vec3 interference=.5+.5*cos(vec3(.0,2.638,4.377)+phase);
     float w=noise(localPt.xz*vec2(3.,21.)+grain*.32);
     float thin=abs(sin(9.967*localPt.z-1.71*localPt.x+2.43*sheen+grain.x));
     float fibre=pow(max(0.,cos(154.22*localPt.z-13.61*localPt.x+1.37*grain.r)),4.);
     float scattered=pow(max(0.,dot(normalize(v+light),n)),14.);
     float glimmer=smoothstep(.85,.984,thin+.032*tooth);
     alpha=clamp(.406+.196*sheen+.187*shine+.145*glimmer+.116*fibre+.048*w,.174,.798);
     c=mix(pigment,sky,.183)+.128*scattered+.086*grain.x;
     c*=vec3(.953,.966,.964)+.204*(interference-.44)+.098*glimmer+.096*fibre;
     c=mix(c,c*vec3(.796,.879,.925),.4*(1.-sh));
   }else{
     float glint=smoothstep(.796,.883,cos(10.976*localPt.x+2.951*localPt.y+1.7*reflected.x));
     float streak=smoothstep(.878,.987,cos(19.72*localPt.x+5.2*localPt.y-.931+2.97*reflected.x));
     float sunrise=smoothstep(.02,.182,reflected.y)*(1.-smoothstep(.252,.342,reflected.y));
     float line=glint*.286+streak*.262+.21*sunrise;
     float outside=1.-smoothstep(.34,.972,abs(front));
     alpha=clamp(.117+.433*sheen+.168*shine+line*(.36+.64*outside),.07,.807);
     c=.218*pigment+.746*sky+.212*shine+line*vec3(.447,.478,.399);
   }
   gl_FragColor=vec4(air(c,p),alpha);return;
 }
 if(lighted){
    if(k>4.2){
       float core=smoothstep(.296,.942,front);
       float lens=.5+.5*cos(localPt.y*573.+.78*sin(localPt.x*156.));
       vec3 glass=mix(vec3(.612,.369,.175),pigment*1.084,.148+.851*core);
       c=glass+vec3(.057,.061,.046)*lens+.093*pow(spec,23.);
    }else c=mix(pigment*1.11,c,.17)+vec3(.039,.019,.008)*sin(tm*1.91);
 }
 else if(!green){
   float edge=1.-smoothstep(.041,.276,front);
   c=mix(c,c*vec3(.467,.501,.513),edge*.681);
   c+=vec3(.12,.091,.042)*pow(rim,2.81)*sh*max(0.,.43+key);
 }
 float pocket=smoothstep(.029,.827,patina);
 if(!lighted)c*=mix(vec3(1.),vec3(.473,.489,.521),pocket*(enamel?.751:1.)*(1.-.386*sh*knee));
 gl_FragColor=vec4(air(c,p),green?.19:.99);
}`

// Each moving actor writes a small crop of the sunlight projection. Project
// it back through the real depth of the ground, stairs, walls and the actors
// themselves. Keep contact with the feet even when the robot is in shade.
const sunlight=`
uniform vec3 light;
vec3 toLight(vec3 p){
  vec3 u=normalize(vec3(light.z,0.,-light.x));
  return vec3(dot(u,p),dot(cross(light,u),p),dot(light,p));
}`
const sunVertex=transform+sunlight+`
uniform vec4 origin;uniform vec2 tile;
void main(){
  vec3 q=toLight((bone()*vec4(position,1.)).xyz-origin.xyz);
  vec2 uv=q.xy*origin.w+.5;
  gl_Position=vec4(uv+tile-1.,(7.-q.z)/48.-1.,1.);
  if(inside>1.5&&links.y>.1)gl_Position=vec4(2.,2.,2.,1.);
}`
export const movingShadowsGL=sunlight.replace('uniform vec3 light;','')+`
uniform highp sampler2DShadow dynDepth;
uniform int shadowCount;
uniform vec4 dynPoint[4];
uniform vec4 feet[8],skid;
uniform float shoeY;
uniform sampler2D shade,leafDepth;
uniform mat4 sunMatrix;
vec3 footfall(vec3 c,vec3 p,float here,float depth){
  if(shadowCount==0||depth>178.)return c;
  float dark=0.,contact=0.;
  vec3 dx=dFdx(p),dy=dFdy(p);
  for(int i=0;i<4;i++){
    if(i>=shadowCount)break;
    vec4 center=dynPoint[i];
    vec3 d=p-center.xyz;
    if(dot(d,d)>8100.)continue;
    vec3 q=toLight(d);
    vec2 clip=q.xy*center.w;
    if(max(abs(clip.x),abs(clip.y))>.488||q.z>4.||q.z< -87.)continue;
    float fade=(1.-smoothstep(58.,89.,length(center.xyz-eye)));
    vec2 uv=.5*(clip+.5+vec2(float(i&1),float(i>>1)));
    float cosine=abs(dot(normalize(cross(dx,dy)),light));
    float bias=.012+.016*(1.-cosine)+.00016*depth+.029*(1.-cosine)*(1.-cosine);
    float z=(7.-q.z-bias)/96.;
    float r=.00068+.00051*smoothstep(1.,14.,-q.z);
    vec2 a=r*vec2(.43,.89),b=r*vec2(.89,-.43);
    float vis=texture(dynDepth,vec3(uv+a,z))+texture(dynDepth,vec3(uv-a,z));
    vis+=texture(dynDepth,vec3(uv+b,z))+texture(dynDepth,vec3(uv-b,z));
    float nearby=smoothstep(.016,.223,cosine)*.59+.41;
    dark=max(dark,fade*nearby*(1.-.25*vis)*(1.-smoothstep(41.,79.,-q.z)));
    for(int j=0;j<2;j++){
      vec4 f=feet[i*2+j];
      vec3 delta=(p-f.xyz)*vec3(1.,1.57,1.);
      contact+=f.w*exp(-12.43*dot(delta,delta))*fade;
    }
  }
  if(abs(p.y-shoeY)<.7&&depth<46.){
    vec2 delta=p.xz-skid.xy;
    float across=abs(dot(delta,vec2(skid.z,-skid.w)));
    float fore=dot(delta,skid.wz);
    vec3 r=vec3(across-.788,fore-clamp(fore,-1.161,1.338),p.y-shoeY);
    float shoe=1.-smoothstep(.025,.212,length(r*vec3(1.,1.,1.433)));
    float belly=length(vec3(across*.929,fore*.484,(p.y-shoeY)*1.694));
    contact+=.57*(1.-smoothstep(.129,1.118,belly))+.784*shoe;
  }
  if(dark>.015){
    vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
    float shadow=step(q.z-.00038,texture2D(shade,q.xy).x);
    float canopy=texture2D(leafDepth,q.xy).x;
    float leaf=1.-smoothstep(.001,.014,q.z-canopy);
    dark*=mix(.336,1.,shadow*leaf);
  }
  return c*(1.-here*(vec3(.38,.295,.207)*dark+vec3(.204,.192,.166)*min(contact,1.)));
}`
export function workshop({renderer,cam,add,U,shader,paintGL,glaze}){
 const cast=new T.Scene(),sunCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const tex=new T.DepthTexture(1024,1024,T.UnsignedIntType)
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.compareFunction=T.LessEqualCompare
 const atlas=new T.WebGLRenderTarget(1024,1024,{depthTexture:tex})
 renderer.setRenderTarget(atlas);renderer.clear();renderer.setRenderTarget(null)
 const actors=[]
 U.dynDepth={value:tex};U.shadowCount={value:0}
 U.dynPoint={value:Array.from({length:4},()=>new T.Vector4())}
 U.feet={value:Array.from({length:8},()=>new T.Vector4())}
 function make(model,{width=5.6,height=1.72,age=0,outfit=null}={}){
   const {body,translucent,joints}=model,data=new Float32Array(joints.length*16)
   const t=new T.DataTexture(data,4,joints.length,T.RGBAFormat,T.FloatType)
   const link={},nodes=[]
   if(!body.geometry.hasAttribute('cavity')){
      const [a,b]=new Uint32Array(glaze,0,2)
      const count=body.geometry.attributes.position.count
      let value=count===a?new Uint8Array(glaze,8,a):count===b?new Uint8Array(glaze,8+a,b):outfit&&glaze.byteLength===8+a+b+count?new Uint8Array(glaze,8+a+b,count):new Uint8Array(count)
      const attribute=new T.BufferAttribute(value,1,true)
      for(let g of [body.geometry,body.simple])g.setAttribute('cavity',attribute)
      if(translucent){
         let flat=new T.BufferAttribute(new Float32Array(translucent.geometry.attributes.position.count),1)
         for(let g of [translucent.geometry,translucent.simple])g.setAttribute('cavity',flat)
      }
   }
   for(let {name,parent,pt} of joints){
     let n=new T.Object3D();nodes.push(n);link[name]=n;n.position.set(...pt)
     if(parent!==-1)link[parent].add(n)
   }
   const uniforms={...U,paletteTex:{value:t},inside:{value:0},age:{value:age}}
   const mat=shader(outfit?vertex.replace(transform,flexible):vertex,paintGL+(outfit||surface),{uniforms})
   const opaque=add(body.geometry,mat);opaque.frustumCulled=false
   let glass
   if(translucent){
      let m=shader(vertex,paintGL+surface,{uniforms,transparent:true,depthWrite:false,forceSinglePass:true})
      glass=add(translucent.geometry,m);glass.frustumCulled=false;glass.renderOrder=4
   }
   const origin=new T.Vector4(0,0,0,1/width),tile=new T.Vector2()
   const shadow=new T.Mesh(body.simple,new T.ShaderMaterial({
      vertexShader:outfit?sunVertex.replace(transform,flexible):sunVertex,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',uniforms:{...uniforms,origin:{value:origin},tile:{value:tile}},
      colorWrite:false,side:T.DoubleSide
   }))
   shadow.frustumCulled=false;shadow.visible=false;cast.add(shadow)
   const actor={
     link,nodes,opaque,glass,shadow,origin,tile,distance:Infinity,active:false,
     footprints:[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)],
     hide(){
       this.active=false;opaque.visible=false;if(glass)glass.visible=false;shadow.visible=false
     },
     refresh(inside=false){
       this.active=true
       const q=link.root.position
       origin.set(q.x,q.y+height,q.z,1/width)
       const d=this.distance=q.distanceTo(cam.position)
       opaque.visible=d<990
       if(glass)glass.visible=opaque.visible
       if(!opaque.visible)return
       opaque.geometry=d<21?body.geometry:body.simple
       if(glass)glass.geometry=d<21?translucent.geometry:translucent.simple
       uniforms.inside.value=Number(inside)
       link.root.updateMatrixWorld(true)
       for(let i=0;i<nodes.length;i++)data.set(nodes[i].matrixWorld.elements,i*16)
       t.needsUpdate=true
     }
   }
   actors.push(actor);actor.hide();return actor
 }
 function shadows(){
    let visible=[]
    for(let a of actors){
       a.shadow.visible=false
       if(a.active&&a.distance<89)visible.push(a)
    }
    visible.sort((a,b)=>a.distance-b.distance)
    let n=U.shadowCount.value=min(4,visible.length)
    if(!n)return
    for(let i=0;i<n;i++){
      let a=visible[i];a.shadow.visible=true
      a.tile.set(i&1,i>>1);U.dynPoint.value[i].copy(a.origin)
      for(let j=0;j<2;j++)U.feet.value[i*2+j].copy(a.footprints[j])
    }
    renderer.setRenderTarget(atlas);renderer.render(cast,sunCam)
 }
 return {make,shadows}
}
