import * as T from 'three'
import {flowerFlex,nectar} from './butterflies.js'
import {windGL} from './meadow.js'
const {PI:pi,sqrt,sin,cos,floor,max,min,abs}=Math,TAU=pi*2
const V=(x,y,z)=>new T.Vector3(x,y,z)
function rand(seed){return (a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}}
const rgb=(c,k=1)=>[((c>>16)&255)*k/255,((c>>8)&255)*k/255,(c&255)*k/255]
function frame(a){
 const s=sin(a),c=cos(a)
 return (x,y,z)=>[x*c+z*s,y,z*c-x*s]
}
function combine(p,q){return [p[0]+q[0],p[1]+q[1],p[2]+q[2]]}

class Pattern{
 constructor(){this.position=[];this.form=[];this.uv=[];this.f=[]}
 put(pos,part,t,value,fold=0,x=0,y=0){
  this.uv.push(x*.5+.5,y)
  this.position.push(...pos);this.form.push(part,t,value,fold)
  return this.position.length/3-1
 }
 face(a,b,c,d){this.f.push(a,b,c);if(d!=null)this.f.push(a,c,d)}
 // Parametric stem with a triangular cross-section.
 stem(start,end,lo,hi,steps=4,part=0){
  for(let j=0;j<=steps;j++){
   let t=j/steps
   for(let i=0;i<3;i++){
    let k=this.put(frame(i*TAU/3)(0,0,lo+(hi-lo)*t),part,start+(end-start)*t,.55+.36*t,i*.18)
    if(j){let h=k+(i===2?-2:1);this.face(k-3,k,h,h-3)}
   }
  }
 }
 leaf(a,h,len,width,slope,curve,tone){
   const f=frame(a),pt=(x,y,z)=>this.put(f(x*width,len*(y*slope+4.*curve*y*(1.-y))-.34*width*abs(x),z*len),1,h,tone+.22*y+.064*x,x,x,y)
   let c=pt(0,0,0)
   for(let [w,t] of [[.76,.24],[1,.52],[.676,.78]]){
     let l=pt(-w,t,t),m=pt(0,t,t),r=pt(w,t,t)
     if(t===.24){this.face(c,l,m);this.face(c,m,r)}
     else {this.face(l-3,l,m,m-3);this.face(m-3,m,r,r-3)}
   }
   let tip=pt(0,1,1)
   this.face(tip-3,tip,tip-2);this.face(tip-2,tip,tip-1)
 }
 // Spherical receptacles for pollen and the seed head. Each vertex carries
 // its own watercolour value and percentage of gold, separate from lighting.
 ball(center,width,height,n,part,t,tone){
    const b=this.put(combine(center,[0,-height*.58,0]),part,t,tone*.59)
    for(let j=0;j<2;j++)for(let i=0;i<n;i++){
       let a=i*TAU/n,k=this.put(combine(center,frame(a)(0,height*(j?.65:-.05),width*(j?.73:1))),part,t,tone*(j?1:.82)+.07*cos(a*4),j)
       let h=k+(i===n-1?1-n:1)
       if(j===0)this.face(b,k,h);else this.face(k-n,k,h,h-n)
    }
    const peak=this.put(combine(center,[0,height,0]),part,t,tone*1.09,1)
    for(let i=0;i<n;i++)this.face(peak,peak-n+i,peak-n+(i+1)%n)
 }
 finish(){
    this.pos=new T.Float32BufferAttribute(this.position,3)
    this.attr=new T.Float32BufferAttribute(this.form,4)
    this.texCoords=new T.Float32BufferAttribute(this.uv,2)
    this.index=new T.Uint16BufferAttribute(this.f,1)
    this.lite=this.lite??this.f.length
    this.mid=this.mid??this.f.length
    return this
 }
}
// Scalloped cosmos, narrow daisies, buttercups and five-fold flax.
function inflorescence(kind){
 const g=new Pattern(),u=rand(87431+kind)
 const [petals,width,lift,center]=[[8,.327,.174,.224],[12,.162,.127,.266],[5,.457,.43,.216],[5,.481,.184,.156]][kind]
 g.stem(0.,1.,.0087,.0053,4)
 for(let i=0;i<petals;i++){
   let a=TAU*(i+.12)/petals+u(-.036,.036),w=width*u(.86,1.064),size=u(.927,1.09)
   let rise=lift+u(-.13,.14),h=u(.02,.144),crimp=u(-.087,.081)
   let v=u(.844,1.033)
   let f=frame(a)
   function pt(x,z){
     let y=z*rise+h*z*(z-1)*3.+.096*abs(x)+x*crimp
     let light=v+.096*x+.127*z+.076*sin(2.*a)
     return g.put(f(x*w,y,z*size),2,1,light,z,x,z)
   }
   let root=pt(0,.063)
   let i1=pt(-.729,.389),i2=pt(.012,.413),i3=pt(.863,.39)
   let j1=pt(-1,.734),j2=pt(.013,.717),j3=pt(1,.735)
   let k1=pt(-.931,.897),k2=pt(.027,.886),k3=pt(.944,.896)
   let tip=pt(0,kind===0?.946:1.038)
   let a1=pt(-.488,kind===0?1.032:.988),a2=pt(.485,kind===0?1.022:.991)
   g.face(root,i1,i2);g.face(root,i2,i3)
   g.face(i1,j1,j2,i2);g.face(i2,j2,j3,i3)
   g.face(j1,k1,k2,j2);g.face(j2,k2,k3,j3)
   g.face(k1,a1,tip,k2);g.face(k2,tip,a2,k3)
 }
 g.ball([0,.031,0],center,.156,13,3,1,1)
 for(let i=0;i<4;i++)g.leaf(i*2.4,u(.14,.59),u(.163,.345),u(.033,.078),u(.13,.59),u(.043,.163),u(.46,.816))
 g.lite=g.f.length
 for(let i=0;i<6;i++)g.leaf(i*2.4+.723,.146+i*.106,u(.147,.396)*(1.-.067*i),u(.022,.068)*(1.-.062*i),u(.095,.69),u(.016,.154),u(.41,.752))
 for(let i=0;i<5;i++){
    const f=frame(i*TAU/5)
    const pt=(x,y,z)=>g.put(f(x,y,z),4,1,.54+.26*z)
    g.face(pt(0,-.168,0),pt(-.153,-.09,.186),pt(0,-.063,.329),pt(.153,-.09,.186))
 }
 g.mid=g.f.length
 for(let i=0;i<26;i++){
   let f=frame(i*2.4),q=sqrt(i/26)
   let p=f(0,.163-.114*q*q,center*q*.982)
   let b=g.put(p,3,1,1.2,1)
   let y=u(.038,.065)
   let c=g.put(combine(p,f(-.029,y,.039)),3,1,1.41,.89),d=g.put(combine(p,f(.029,y,.036)),3,1,1.57,1)
   let e=g.put(combine(p,f(0,y,-.012)),3,1,1.43,1)
   g.face(c,d,e);g.face(b,c,d);g.face(b,d,e);g.face(b,e,c)
 }
 return g.finish()
}


const vertex=`
 uniform float tm,walking;
 #ifdef STREET
 uniform sampler2D shade,leafDepth;
 uniform mat4 sunMatrix;
 float cornerSun(vec3 p){
   vec3 st=(sunMatrix*vec4(p+vec3(0.,.173,0.),1.)).xyz*.5+.5;
   float shadeY=texture2D(shade,st.xy).x;
   float leaves=texture2D(leafDepth,st.xy).x;
   float c=smoothstep(-.00037,.00042,shadeY-st.z);
   return c*mix(.338,1.,smoothstep(-.00036,.0008,leaves-st.z));
 }
 #endif
 uniform vec3 eye;
 attribute vec4 anchor,curve,pigment,form;
 varying vec3 col,point;
 varying vec3 detail;
 varying vec3 petal;
`+windGL+flowerFlex+`
 void main(){
   float h=anchor.w,t=form.y,kind=form.x,seed=curve.z;
   vec2 foot=anchor.xz;
   vec3 p=anchor.xyz;
   float a=curve.x,s=sin(a),c=cos(a);
   float size=curve.w;
   vec2 zAxis=vec2(s,c);
   vec2 xAxis=vec2(c,-s);
   vec2 breeze;float knot,drift,wind;
   p=flowerStem(anchor,curve,t,zAxis,xAxis,breeze,drift,knot,wind);
   vec3 q=position;
   float ink=form.z;
   if(kind<1.5||kind>5.5){
      q*=h;
      p.y+=q.y;
      p.xz+=q.x*xAxis+q.z*zAxis;
   }else{
      float tilt=pigment.a+drift*.068+.095*sin(knot)+dot(breeze,zAxis)*.51;
      float co=cos(tilt),si=sin(tilt);
      float bud=smoothstep(.917,.98,seed)*(1.-step(4.5,kind));
      q.y+=.85*bud*form.w*step(1.9,kind)*(1.-step(2.5,kind));
      q.xz*=1.-.57*bud;
      q*=size;
      p.y+=q.y*co-si*q.z;
      p.xz+=q.x*xAxis+zAxis*(q.z*co+si*q.y);
   }
   #ifdef STREET
   float sun=cornerSun(anchor.xyz);
   #else
   float sun=gardenSun(anchor.xyz);
   #endif
   float key=.5+.5*cos(a-.7);
   vec3 color;
   petal=vec3(uv,seed);
   if(kind>5.5){
     color=mix(pigment.rgb*vec3(.341,.496,.587),pigment.rgb,ink);
     color+=vec3(.125,.091,.034)*t*t*wind;
   }else if(kind>4.5){
     color=pigment.rgb*ink+vec3(.089,.086,.068)*wind*wind;
   }else if(kind<1.5||kind>3.5){
     color=mix(vec3(.053,.214,.119),vec3(.67,.817,.244),clamp(.31*t+.579*ink-.032+.148*seed,0.,1.));
     color*=.595+.336*smoothstep(.14,.629,t)+.162*key+.133*cos(31.*seed+t*20.);
     if(kind<.5)color*=.86+form.w*.43;
     if(pigment.a<0.){
       color*=pigment.rgb;
       if(kind>.5&&pigment.a<-1.)petal.z=-1.;
     }
   }else if(kind<2.5){
     float pink=smoothstep(.08,.255,pigment.b)*smoothstep(.14,.386,pigment.r-pigment.g);
     petal.z=pink;
     vec3 inner=mix(vec3(.887,.742,.417),vec3(.791,.51,.546),pink);
     if(kind>2.13)inner=vec3(.788,.868,.721);
     vec3 pigmentBase=mix(pigment.rgb*inner,pigment.rgb,smoothstep(.165,.68,form.w));
     color=pigmentBase*ink*(.808+.195*key);
     color+=vec3(.024,.035,.019)*key;
     color+=vec3(.085,.124,.068)*smoothstep(.78,1.,form.w);
     color=mix(color,vec3(.978,.628,.498),.147*pink);
   }else{
     color=mix(vec3(.514,.199,.021),vec3(1.,.811,.236),clamp(ink*1.863-1.013,0.,1.));
     color*=.79+.267*form.w;
   }
   if(pigment.a<0.){
     float d=length(anchor.xyz-eye)*max(.27,1./projectionMatrix[1][1]);
     p=mix(p,anchor.xyz,smoothstep(8.3,12.56,d));
   }
   vec3 shade=color*vec3(.558,.703,.85)+vec3(.022,.055,.082);
   vec3 light=color*vec3(1.077,1.031,.986)+vec3(.012,.01,.007);
   col=mix(shade,light,sun);
   #ifndef STREET
   if(pigment.a>=0.){
     float df=length(anchor.xyz-eye)*max(.27,1./projectionMatrix[1][1]);
     float fold=kind>4.5?smoothstep(14.1,17.53,df):smoothstep(29.,38.,df);
     p=mix(p,anchor.xyz,fold);
   }
   col+=riverLight(p)*(.39+.67*t)*(1.-.67*sun);
   #endif
   point=p;
   detail=vec3(kind,form.w,sun);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`
const fragment=`
 varying vec3 col,point;
 varying vec3 detail;
 varying vec3 petal;
 uniform sampler2D floss;
 void main(){
   vec3 c=col;
   float d=distance(eye,point);
   if(d<14.){
      float w=1.-smoothstep(5.,14.,d);
      float kind=detail.x;
      vec2 tile=petal.xy*.438+.031;
      vec3 n=cross(dFdx(point),dFdy(point));
      float front=abs(dot(n/max(length(n),1.e-13),light));
      if(kind>.5&&kind<1.5){
         vec3 leaf=texture2D(floss,tile).rgb;
         float dark=.62+.537*front;
         vec3 wipe=c*(.66+.79*leaf.g)+.186*(leaf-.44);
         c=mix(c,wipe*dark,w*.878);
         if(petal.z<0.){
            float mark=abs(.63-petal.y-abs(petal.x-.5)*.44);
            c+=vec3(.113,.122,.07)*(1.-smoothstep(.021,.116,mark))*w;
         }
      }
      if(kind>1.5&&kind<2.5){
         vec3 white=texture2D(floss,tile+vec2(.5,.5)).rgb;
         vec3 pink=texture2D(floss,tile+vec2(0.,.5)).rgb;
         vec3 streaks=mix((white-.872)*.88,(pink-vec3(.931,.475,.511))*.726,petal.z);
         c+=(streaks+.022)*w*(kind>2.13?.621:1.);
         c*=1.+(.032+.223*(front-.704))*w;
         c=mix(c,vec3(1.,.885,.641),.147*w*smoothstep(.887,1.,petal.y));
      }
      if(kind>2.5&&kind<3.5)c*=1.+w*(.277*front-.139+.129*(noise(point.xz*353.+point.y*101.)-.5));
   }
   float low=shelterAt(point+vec3(0.,.681,0.));
   c*=bounceTint(low*.819,detail.z);
   gl_FragColor=vec4(air(c,point),.212);
 }`

class Field{
 constructor(models,width){this.width=width;this.models=models;this.tiles=new Map()}
 put(kind,x,y,z,h,a,bend,seed,radius,col,tilt){
    const w=this.width,i=floor(x/w+.5),j=floor(z/w+.5)
    let id=i+100*j+kind*10000
    if(!this.tiles.has(id))this.tiles.set(id,{kind,data:[],center:V(w*i,y+.5,w*j)})
    this.tiles.get(id).data.push(x,y,z,h,a,bend,seed,radius,...col,tilt)
 }
 build({shader,add,paintGL},vs=vertex,fs=fragment,range=[7,14,39]){
   const mat=shader(vs,paintGL+fs)
   for(let tile of this.tiles.values()){
      const model=this.models[tile.kind],g=new T.InstancedBufferGeometry()
      g.setIndex(model.index)
      g.setAttribute('position',model.pos)
      g.setAttribute('form',model.attr)
      g.setAttribute('uv',model.texCoords)
      const inter=new T.InstancedInterleavedBuffer(new Float32Array(tile.data),12)
      g.setAttribute('anchor',new T.InterleavedBufferAttribute(inter,4,0))
      g.setAttribute('curve',new T.InterleavedBufferAttribute(inter,4,4))
      g.setAttribute('pigment',new T.InterleavedBufferAttribute(inter,4,8))
      g.instanceCount=tile.data.length/12
      let y0=tile.center.y,y1=y0
      for(let n=1;n<tile.data.length;n+=12){y0=min(y0,tile.data[n]);y1=max(y1,tile.data[n])}
      tile.center.y=.5*(y0+y1)+.33
      g.boundingSphere=new T.Sphere(tile.center,Math.hypot(this.width*.70711,(y1-y0)*.5)+1.12)
      tile.g=g;tile.obj=add(g,mat);tile.template=model;tile.data=null
   }
   return (cam)=>{
     const zoom=max(.27,1/cam.projectionMatrix.elements[5])
     for(let {obj,g,template} of this.tiles.values()){
        let d=g.boundingSphere.distanceToPoint(cam.position)*zoom
        obj.visible=d<range[2]
        if(obj.visible)g.setDrawRange(0,d>range[1]?template.lite:d>range[0]?template.mid:Infinity)
     }
   }
 }
}


// The little racemes in the damp shade of the old roots. Each drooping
// bell and its own short stalk share rotation; the rim curls into six lobes.
function bells(){
 const g=new Pattern()
 g.stem(0.,1.,.0067,.0031,7)
 for(let i=0;i<5;i++){
   g.leaf(i*2.399,.04+i*.043,.211+.067*cos(i*1.076),.049+.025*sin(i*3.27),
     1.036+.374*cos(i*3.7),.291+sin(i*2.38)*.119,.491+.071*cos(i*1.864))
 }
 let flowers=[]
 for(let k=0;k<6;k++){
    const t=.568+k*.0864
    const L=.836-.076*k,rad=.686-.052*k
    const f=frame((k%2===0?-.62:.54)+sin(k*2.53)*.356)
    const Z=1.967-.159*k
    const local=(x,y,z)=>g.put(f(x,y,z),4,t,.717+.166*z)
    let prev=null
    for(let j=0;j<=4;j++){
       let b=j/4,y=.58*sin(b*pi*.882),z=Z*(1.-(1.-b)**1.39)
       let cur=[local(-.044,y,z),local(.044,y,z),local(0,y-.064,z)]
       if(prev)for(let j=0;j<3;j++)g.face(prev[j],cur[j],cur[(j+1)%3],prev[(j+1)%3])
       prev=cur
    }
    const crown=f(0,.174,Z)
    const note=(radius,h,val,v,lobe=0)=>{
       let base=g.position.length/3
       for(let i=0;i<12;i++){
          const a=TAU*i/12,edge=lobe*(i%2)
          const u=cos(a)*radius,s=sin(a)*radius
          const point=f(u*(1.+.416*edge),h-edge,Z+s*(1.+.416*edge)-.174*h)
          g.put(point,2.26,t,val+.134*sin(a+.74)+.054*edge,v,.803*u/rad,.168+.736*v)
          if(v>.03){let id=base+i,next=base+(i+1)%12;g.face(id-12,id,next,next-12)}
       }
       return base
    }
    const top=note(.126,.179,.632,.02)
    const bud=g.put(crown,4,t,.634)
    for(let j=0;j<12;j++)g.face(bud,top+j,top+(j+1)%12)
    note(rad*.827,.044,.894,.234)
    note(rad*1.046,-.42*L,1.024,.493)
    note(rad*.799,-.948*L,1.157,.763)
    note(rad*.893,-1.087*L,1.228,.993,.236)
    flowers.push([f,t,L,Z])
 }
 g.lite=g.f.length
 for(let [f,t,L,Z] of flowers){
   g.ball(f(0,-.818*L,Z+.148),.164,.162,6,3,t,1.013)
   g.ball(f(0,.178,Z),.152,.128,5,4,t,.749)
 }
 g.mid=g.f.length
 for(let i=0;i<3;i++)g.leaf(i*2.399+.713,.066,.319,.069,.577+.24*cos(i*3),.224,.42+.086*i)
 return g.finish()
}


const colors=[
 [0xf99085,0xec5f6a,0xfaa2a1,0xf35c7e,0xf39783,0xef737b,0xffb196,0xffd0bd,0xf77060],
 [0xfff6da,0xfffde3,0xfffefa,0xfffcf9,0xfff3d7,0xfefde7],
 [0xffd63c,0xffcd26,0xffaf36,0xffe857,0xfcb33d],
 [0xa1b9fd,0xa89bee,0x9a93ef,0x9384df,0x71abfe,0xa7c5f4,0xbfb7ff]
]
export function wildflowers(env){
 const {meadowMap,patches,fieldBeds}=env
 const u=rand(441572),pick=choices=>choices[floor(u(0,choices.length))]
 const field=new Field([...([0,1,2,3].map(inflorescence)),bells()],17)
 const blossoms=[]
 function plant(x,y,z,kind,h,scale,heading=u(0,TAU),bend=u(.043,.376)){
    let r=[.098,.071,.052,.059][kind]*scale*u(.723,1.19)
    let tint=rgb(pick(colors[kind]),u(.938,1.023))
    let seed=u()
    blossoms.push([x,y,z,h,heading,bend,seed,r])
    field.put(kind,x,y,z,h,heading,bend,seed,r,tint,u(.138,1.032))
 }
 // Each stone corbeille is planted from an individual colour scheme.
 const colorWays=[
   [1,1,1,0,2,2],[2,1,1,3,3],[3,3,1,0,0,0,0],[0,0,0,0,0,1,1,2],
   [2,2,1,1,0],[3,3,0,1,1],[1,1,1,2,3],[0,0,0,1,3,3]
 ]
 let pot=0
 for(let [p,r] of fieldBeds){
    if(r<1.||p.y<29)continue
    let scheme=colorWays[pot++],radius=r-.116,quantity=Math.round(pi*radius*radius*23.5)
    let angle=u(-pi,pi)
    for(let i=0;i<quantity;i++){
       let d=sqrt((i+.4)/quantity),a=i*2.399963+angle+u(-.034,.034)
       let t=radius*d,kind=pick(scheme)
       let x=p.x+t*sin(a),z=p.z+t*cos(a)
       let scale=(.97+.16*sin(a*3))*u(.86,1.084)
       let h=(.703-.352*d*d)*scale*u(.655,1.266)*[1.11,1.04,.821,.897][kind]
       plant(x,p.y+.032,z,kind,h,scale,a+u(-1.68,1.68),u(.083,.54)*(.67+.37*d))
    }
 }
 const idMap=[1,0,3,2]
 for(let [p,r,id,n] of patches){
    if(r>1&&abs(p.y-30.24)<.01)continue
    let dominant=idMap[id]
    let count=min(68,floor(4.+r*r*16.))
    for(let i=0;i<count;i++){
        let a=u(0,TAU),d=sqrt(u())
        let x=p.x+sin(a)*r*d,z=p.z+cos(a)*r*d
        let [growth,tone,gap]=meadowMap.at(x,z)
        if(gap<.063)continue
        let kind=u()<.853?dominant:pick([1,1,2,3])
        let h=(.389+growth*.29)*(1.-d*.247)*u(.74,1.37)*[1.249,1.12,.921,1.027][kind]
        plant(x,30.02,z,kind,h,u(.75,1.05),a+u(-1.7,1.7))
    }
 }
  // Colonies of small flowers sprawl beyond the planted beds.
 function patch(x,z,kind,count,length){
    let bias=u(.71,1.103)
    for(let i=0;i<count;i++){
       let a=u(0,TAU),r=length*u()**.614
       let xx=x+r*sin(a),zz=z+.477*r*cos(a)+.125*r*sin(a)
       let [h,t,g]=meadowMap.at(xx,zz)
       if(g<.14)continue
       let type=u()<.88?kind:pick([1,1,2,3])
       let H=(.191+.314*h*h+.214*h)*(1.-.044*r)*u(.813,1.286)+(xx<-26&&zz<0?.091:.0)
       plant(xx,30.028,zz,type,H,u(.536,.849)*bias)
    }
 }
 for(let k=0;k<390;k++){
    let a=u(-pi,pi),r=sqrt(u(14*14,48.7**2))
    let x=r*sin(a),z=r*cos(a)
    let [h,t,g]=meadowMap.at(x,z)
    if(g<.247)continue
    let style=t>.664?pick([1,1,3,3]):pick([1,1,1,2,2,3])
    let len=u(.467,2.43)
    patch(x,z,style,u(3.7,14.)*len,len)
 }
 for(let row of [[-8.3,41.91,1,18,1.021],[-6.34,41.87,2,10,.871],[-30.7,-5.8,3,29,1.56],[-27.,-7.45,1,23,1.37],[-6.736,31.72,1,17,1.18],[-10.62,34.79,3,17,1.11]])patch(...row)
 for(const pool of env.basins){
   const {x,z,r}=pool
   for(let i=0;i<r*1.73;i++){
     let a=u(0,TAU),d=r+u(.672,1.79)
     patch(x+d*sin(a),z+d*cos(a),pick([3,3,3,1,1]),u(16,39),u(.64,1.952))
   }
 }
 // Low blue flax in the lee of the willow, daisies in a streak of light.
 for(let group of [[-8.44,29.36,1,21,1.12],[-9.41,28.1,3,17,.922],[-10.8,28.3,1,19,.932],[-11.549,30.9,2,12,.621],[-7.36,30.65,1,10,.827],[-7.9,33.4,3,12,.97],[-30.76,-5.02,3,39,1.342],[-31.81,-6.9,1,28,1.26],[-32.5,-4.267,3,14,.736]])patch(...group)
 // Loose colonies separated by quiet grass, rather than a carpet.
 for(let p of [[-28.22,9.58,3,19,1.24],[-26.62,10.69,1,9,.876],[-30.097,14.43,3,10,.77],[-25.062,11.58,1,13,1.28]])patch(...p)
 for(let [x,z,n,spread,orientation] of [
   [-29.79,10.14,11,1.115,-1.05],[-29.566,12.63,5,.56,-.96],[-26.7,8.74,13,1.23,-1.54],
   [-22.8,15.227,16,.89,.42],[-15.38,-19.72,16,.91,3.47],[8.12,-25.46,12,1.07,3.78],
   [-15.22,27.78,9,.81,1.13],[-23.39,-14.784,15,.995,-2.31],[19.032,8.77,14,.97,1.037]
 ]){
   for(let j=0;j<n;j++){
      let a=2.399963*j+u(-.41,.41),rad=spread*sqrt((j+.27)/n)
      let px=x+rad*cos(a),pz=z+rad*sin(a)*.655+.187*rad*cos(a)
      let [growth,,gap]=meadowMap.at(px,pz)
      if(gap<.151)continue
      let size=u(.732,1.066)
      let h=(.461+.184*growth+.162*(1.-rad/spread))*size
      let ivory=rgb(pick([0xfff9ce,0xfffff9,0xf6feec,0xf4fbff]),u(.969,1.117))
      field.put(4,px,30.027,pz,h,orientation+u(-1.369,1.017),u(.039,.392),u(.0,.84),size*.0443,ivory,u(-.175,.158))
   }
 }
 const butterflies=nectar(env,blossoms)
 const washes=flowerWash(field,env)
 const show=field.build(env),leaves=groundCover(env),grain=lateSummer(env)
 return cam=>{butterflies.visible=abs(cam.position.y-31)<32&&Math.hypot(cam.position.x,cam.position.z)<82;washes.visible=(cam.position.distanceTo(V(0,30,0))+52)*max(.27,1/cam.projectionMatrix.elements[5])>22;show(cam);leaves(cam);grain(cam)}
}





// A three-leaf runner. Each heart folds around a pale midvein. The
// translucent arc on a clover blade is evaluated in local leaf coordinates.
function trefoil(){
 const g=new Pattern()
 g.stem(0,1,.015,.009,2)
 for(let j=0;j<3;j++){
  const f=frame(j*TAU/3+.103)
  const pt=(x,y)=>g.put(f(.236*x,y*(.044+j*.103)+.053*abs(x)-.053*y*y,.446*y),1,1,.42+y*.293+.091*j+.137*x,x,x,y)
  const s=pt(0,0)
  const l=pt(-.804,.42),m=pt(0,.419),r=pt(.847,.49)
  const a=pt(-.967,.84),b=pt(-.517,1.),c=pt(.017,.876),d=pt(.55,1.),e=pt(.94,.835)
  g.face(s,l,m);g.face(m,r,s);g.face(l,a,b,m);g.face(m,b,c);g.face(m,c,d);g.face(d,e,r,m)
 }
 return g.finish()
}
function rosette(){
 const g=new Pattern(),u=rand(46865)
 g.stem(0.,.62,.018,.011,2)
 for(let j=0;j<9;j++){
   const t=j/9
   g.leaf(2.39996*j,.113+.409*t,u(.525,.961)-.21*t,u(.137,.229),u(.09,.49)+t*.73,u(.073,.221),u(.32,.68)+.24*t)
 }
 return g.finish()
}
function groundCover(env){
 const {meadowMap,fieldBeds}=env
 const field=new Field([trefoil(),rosette()],14),u=rand(237812)
 function plant(x,z,y,h,kind=0){
   const tone=u(.648,1.219)
   field.put(kind,x,y,z,h,u(-pi,pi),u(.21,.77),u(),.03,[.91*tone,.993*tone,1.069*tone],kind?-.54:-1.75)
 }
 for(const [p,r] of fieldBeds)if(p.y>30&&r>1.){
   const q=r-.083
   for(let i=0;i<q*q*pi*23;i++){
      let t=q*sqrt(u()),a=u(-pi,pi)
      plant(p.x+t*sin(a),p.z+t*cos(a),p.y+.029,u(.105,.275),u()<.42?0:1)
   }
 }
 // Loose colonies on damp stone margins and in the shorter grass. Leave
 // silent, less busy patches in between so the lawn reads at eye level.
 for(let j=0;j<2270;j++){
   let a=u(0,TAU),r=sqrt(u(13*13,49.7**2))
   let x=r*sin(a),z=r*cos(a)
   let [growth,hue,gap]=meadowMap.at(x,z)
   if(gap<.01||gap>.68&&u()<.737)continue
   let total=u(5,27)
   let bias=u(.81,1.42)
   for(let i=0;i<total;i++){
      let b=u(0,TAU),len=u(.01,1.)**1.64*u(.232,1.149)
      let xx=x+len*sin(b),zz=z+len*cos(b)
      const [h,w,d]=meadowMap.at(xx,zz)
      if(d<.036)continue
      let type=u()<.1?1:0
      plant(xx,zz,30.024,(.076+.261*h*h+.044*h)*u(.76,1.137)*bias,type)
   }
 }
 return field.build(env,vertex,fragment,[1.6,4,12.56])
}



// Two kinds of grasses gone to seed. A foxtail has a fuzzy spindle of
// spikelets. Wild oats hang in little pairs from a loose branching panicle.
function inflorescentGrass(oats){
 const u=rand(oats?73321:81838),g=new Pattern()
 g.stem(0,1,.00597,.00292,5)
 for(let j=0;j<4;j++){
   let y=.163+.166*j
   g.leaf(j*2.634,y,u(.211,.471),u(.014,.025),u(-.17,.693),u(.107,.237),u(.384,.842))
 }
 function filament(p,q,w,a,tone){
   for(let i=0;i<2;i++){
     let f=frame(a+i*pi*.5)
     let b=g.put(combine(p,f(-w,0,0)),5,1,tone)
     let c=g.put(combine(p,f(w,0,0)),5,1,tone)
     let d=g.put(combine(q,f(.65*w,0,0)),5,1,tone+.16)
     let e=g.put(combine(q,f(-.65*w,0,0)),5,1,tone+.16)
     g.face(b,c,d,e)
   }
 }
 function grain(p,a,h,w,tilt,tone){
   let f=frame(a)
   const point=(x,y,v)=>g.put(combine(p,f(x*w,h*y,y*tilt)),5,1,v,y)
   const b=point(0,0,tone*.687),l=point(-1,.51,tone),r=point(1,.44,tone*1.197),t=point(.17,1.16,tone*1.21)
   g.face(b,l,t,r)
   let mid=g.put(combine(p,f(0,.5*h,tilt*.51+w)),5,1,tone+.11)
   g.face(b,l,mid);g.face(l,t,mid);g.face(mid,t,r)
 }
 const hairs=[]
 if(!oats){
    const at=t=>[.024*t,1.187*t,.217*t*t]
    for(let i=0;i<9;i++){
      const t=i/9,n=(i+1)/9
      filament(at(t),at(n),.053*(.39+sin(pi*t)*.817),.63,.658+.27*t)
    }
    for(let i=0;i<36;i++){
      const a=2.399963*i,t=i/36,f=frame(a),w=.15+.85*sin(pi*t)**.476
      const p=combine(at(t),f(0,0,.036*w))
      grain(p,a,.145,w*.068,w*.075,u(.601,1.09))
      hairs.push([p,f,w])
    }
    g.lite=g.f.length
    for(let [p,f,w] of hairs){
      for(let i=0;i<2;i++){
       let rootX=u(-.037,.037)
       let b=g.put(combine(p,f(rootX-.013,0,.047*w)),5,1,.73)
       let c=g.put(combine(p,f(rootX+.016,.043,.061*w)),5,1,.87)
       let tip=g.put(combine(p,f(rootX+u(-.047,.047),u(.183,.309),u(.13,.182)*w)),5,1,1.34)
       g.face(b,c,tip)
      }
    }
 }else{
    filament([0,0,0],[0,1.081,.11],.013,0,.696)
    for(let j=0;j<9;j++){
       const a=2.39996*j,t=j/9,q=.96-.53*t
       const l=u(.271,.549)*q,f=frame(a)
       const root=[0,t,.11*t]
       const p=combine(root,f(0,q*.33,l*.54)),c=combine(root,f(0,q*.41,l))
       filament(root,p,.012,a,.52);filament(p,c,.009,a,.691)
       grain(c,a,u(.047,.091),.053,.17,u(.71,.91))
       grain(c,a+.54,u(-.17,-.045),.038,.212,u(.932,1.071))
    }
 }
 return g.finish()
}
function lateSummer(env){
 const {meadowMap}=env
 const field=new Field([inflorescentGrass(false),inflorescentGrass(true)],13)
 const u=rand(48889)
 const sweep=(x,z,extent,count,kind,axis)=>{
    const salt=u(),wind=axis||u(-2,2)
    for(let j=0;j<count;j++){
       let d=extent*u()**.67,a=u(0,TAU)
       let xx=x+d*sin(a),zz=z+.05*d*sin(a)+.55*d*cos(a)
       let [h,t,g]=meadowMap.at(xx,zz)
       if(g<.102)continue
       let oat=u()<.872?kind:1-kind
       let h0=(.246+.147*h+.299*h*h)*u(.73,1.13)*(oat?1.169:1.)
       let tone=.33*salt+.427*t+.244*u()
       let color=[.939-.263*tone,.815-.069*tone,.511-.209*tone]
       field.put(oat,xx,30.026,zz,h0,wind+u(-1.82,1.82),u(.06,.483),u(),u(.097,.187)*(oat?1.15:1),color,u(.18,.732))
    }
 }
 for(let j=0;j<775;j++){
    const a=u(-pi,pi),r=sqrt(u(14*14,49*49)),x=r*sin(a),z=r*cos(a)
    let [h,t,g]=meadowMap.at(x,z)
    if(g<.3||h<.17)continue
    let len=u(.36,2.16)
    sweep(x,z,len,len*u(2.7,14.2),u()<.53?0:1)
 }
 sweep(-8.86,41.63,1.272,19,0,.714)
 sweep(-5.4,41.47,.891,9,1,1.8)
 sweep(-6.63,33.46,1.673,23,0,1.07)
 sweep(-31.17,-5.9,1.34,18,1,.26)
 return field.build(env,vertex,fragment,[5.4,11.,17.6])
}







// Low grasses and little plants around the exterior stonework. There is a
// narrower perennial turf in the joints than in the soil of the main garden.
function couchGrass(){
  const g=new Pattern(),u=rand(172261)
  for(let j=0;j<10;j++){
     const a=j*2.39996,f=frame(a),w=u(.021,.075),h=u(.57,1.124)
     const d=u(.0,.226),l=u(.09,.71),tint=u(.74,1.02)
     function pt(x,t,s){
        let q=f(x*w*s,(h-1.)*t-.21*t*t*l,d+l*t*t)
        return g.put(q,6,t,(.064+t*t*1.11)*tint+x*.074)
     }
     let l0=pt(-1,0,.759),r0=pt(1,0,.759),l1=pt(-1,.39,1),r1=pt(1,.39,1),l2=pt(-1,.753,.649),r2=pt(1,.753,.649),h0=pt(0,1,0)
     g.face(l0,l1,r1,r0);g.face(l1,l2,r2,r1);g.face(l2,r2,h0)
  }
  return g.finish()
}
export function verges(env){
  const {stairs,obstacles,stock,floors,waterAngles,U}=env
  const u=rand(6149947)
  const field=new Field([couchGrass(),trefoil(),inflorescence(1),inflorescence(2)],16)
  const resolution=1232,span=286,px=resolution/span
  const map=new Uint8Array(resolution*resolution)
  function stain(x,z,r){
     x=(x+.5*span)*px;z=(z+.5*span)*px
     r=r*px+.514
     for(let j=max(0,floor(z-r));j<=min(resolution-1,z+r);j++)
       for(let i=max(0,floor(x-r));i<=min(resolution-1,x+r);i++){
         const vx=(i+.5-x)/r,vz=(j+.5-z)/r
         let t=max(0,1.-vx*vx-vz*vz)
         const k=j*resolution+i
         map[k]=min(255,map[k]+t*t*193)
       }
  }
  function grow(x,y,z,h,t,petals=false){
    let angle=u(0,TAU)
    let kind=petals?(u()<.455?2:3):u()<.207?1:0
    let c=petals?rgb(kind===2?0xfff5d8:0xffcc45):kind===1?
     [u(.767,1.143),u(.814,1.1),u(.798,1.43)]:
     [.713-.364*t,.763-.137*t,.234+.026*t]
    let height=h*u(.73,1.16)*(kind>1?1.817:1.)
    field.put(kind,x,y-.013,z,height,angle,u(.052,.36),u(),u(.033,.054),c,kind===1?-1.821:u(.32,1.17))
  }
  function at(p,a,x,y,z){
    return V(p.x+x*cos(a)+z*sin(a),p.y+y,p.z+z*cos(a)-x*sin(a))
  }
  function clump(p,a,rx,rz,h,bloom=0){
    let t=u(.08,.96)
    let count=floor(rx*rz*117+2.97)
    for(let i=0;i<count;i++){
       let b=u(0,pi*2),d=sqrt(u()),v=at(p,a,d*rx*sin(b),0,d*rz*cos(b))
       if(v.y<4.02&&Math.hypot(v.x,v.z)<68.21)continue
       let k=h*(1.056-.46*d*d)
       grow(v.x,v.y,v.z,k,t,u()<bloom)
       if(i%2===0)stain(v.x,v.z,.26+1.35*k)
    }
  }
  // Narrow runs alongside the two lines of stone banisters. Root points are
  // entirely on the tread, not on a smooth ramp under the stair.
  for(const {a,r,y,l,rise,W,N} of stairs){
    let origin=V(r*sin(a),y,r*cos(a))
    for(let s of [-1,1]){
      let phase=u(0,6.28)
      for(let j=0;j<N;j++){
        let t=(j+.5)/N
        let h=rise*(j+1)/N
        let k=.483+.279*cos(phase+24.17*t)+.147*sin(phase*.7+45.91*t)
        if(u()>k||u()<.166)continue
        let w=u(.113,.313),x=s*(W*.5-.206-w*.887)
        clump(at(origin,a,x,h,l*(1-t)),a,w,.126,u(.126,.323),k>.65?.082:.012)
      }
    }
  }
  // Branch joints and the edges of the old aqueduct stay wind-scoured.
  for(let {p,c,s,w,d} of floors){
     if(p.y>4.4||d<5)continue
     let a=Math.atan2(s,c)
     for(let sign of [-1,1])for(let j=0;j<d*.47;j++){
        let t=u(-d+2.7,d-2.7),h=u(.095,.293),width=u(.105,.316)
        const q=at(p,a,(w-.224-width*.914)*sign,0,t)
        if(p.y>4.14)q.y=4.27
        clump(q,a,width,u(.306,1.14),h,u()<.361?.119:.017)
     }
  }
  function planted(q){
    let r=Math.hypot(q.x,q.z)
    if(q.y<6?(r<68.63||r>85.8):(r<51.86||r>66.98))return false
    for(const a of waterAngles)if(Math.abs(q.x*cos(a)-q.z*sin(a))<3.04&&q.x*sin(a)+q.z*cos(a)>0)return false
    return true
  }
  // Cushions at the sides of doors and retaining walls. Leave the centres
  // of the old street and the approaches to entrances bare.
  for(let item of obstacles){
    let {p,w,d,c,s,h}=item
    if((p.y!==4&&p.y!==17)||w<1.47||d<1.34||h<2.78)continue
    const a=Math.atan2(s,c)
    for(let side of [-1,1])for(let face of [-1,1]){
        if(u()<.44)continue
        let q=at(p,a,side*u(.716,.984)*w,0,face*(d+.17))
        if(planted(q))clump(q,a,u(.327,.892),u(.178,.432),u(.118,.379),u(.021,.081))
        if(u()<.526)continue
        q=at(p,a,side*(w+.23),0,face*d*u(.132,.843))
        if(planted(q))clump(q,a,u(.19,.386),u(.373,1.238),u(.135,.343),u(.0,.092))
    }
  }
  for(let [p,r] of stock.trees){
    if(p.y>21.)continue
    let ring=max(.49,min(1.35,.431*r))
    for(let j=0;j<9;j++){
       let a=j*2.39996+u(-.322,.322)
       let q=at(p,a,0,0,ring+u(.113,.529))
       if(planted(q))clump(q,a,u(.34,.71),u(.163,.548),u(.147,.383),j%3===2?.143:.028)
    }
  }
  for(const [radius,level,side] of [[51.879,17,1],[66.58,17,-1],[68.92,4,1],[85.45,4,-1]]){
    const phase=u(0,6.28)
    const step=1.07/radius
    for(let theta=0;theta<TAU;theta+=step){
       let a=theta+step*u(-.36,.42),r=radius+side*u(-.069,.684)
       let k=.573+.231*sin(a*25.+phase)+.177*sin(39.*a)
       if(u()>k||stairs.some(s=>Math.abs(sin(s.a-a))*r<3.54))continue
       let p=V(r*sin(a),level,r*cos(a))
       if(!planted(p))continue
       clump(p,a,u(.474,1.19),u(.23,.54),u(.177,.465),u()<.284?.117:.012)
    }
  }
  // True stems and small lobed petals in the window boxes, loaded only
  // for a nearby lane. They share the walls' shadows and the garden wind.
  const pot=rand(719013)
  for(let [p,r,a] of env.fieldBeds){
     if(r>.28||!Number.isFinite(a))continue
     const tone=floor(pot(0,5))
     const petal=[0xffeed3,0xf7836d,0xfcbe47,0xf5f6ff,0xffbbca][tone]
     for(let j=0;j<16;j++){
        let x=pot(-.348,.348),z=pot(-.011,.086),pt=at(p,a,x,-.014,z)
        let ang=a+pot(-1.5,1.5)
        if(j<7){
           field.put(1,pt.x,pt.y,pt.z,pot(.106,.187),ang,pot(.087,.56),pot(),.084,[.914,.903,.657],-1.534)
        }else{
           let ink=pot()<.837?petal:0xfff3ce
           field.put(tone===2?3:2,pt.x,pt.y,pt.z,pot(.151,.344)*(1.-.86*x*x),ang,pot(.043,.576),pot(.01,.936),pot(.036,.074),rgb(ink),pot(.297,1.341))
        }
     }
  }
  // Pack the trunk footprint beside the street-moss mask. One sampler
  // remains free for the wood and enamel without reducing WebGL 2 coverage.
  const packed=new Uint8Array(resolution*resolution*2)
  for(let k=0;k<map.length;k++)packed[k*2]=map[k]
  const roots=U.rootCover.value.image.data
  for(let j=0;j<256;j++)for(let i=0;i<256;i++)packed[(j*resolution+i)*2+1]=roots[j*256+i]
  const mapTex=new T.DataTexture(packed,resolution,resolution,T.RGFormat,T.UnsignedByteType)
  mapTex.generateMipmaps=true;mapTex.minFilter=T.LinearMipmapLinearFilter;mapTex.magFilter=T.LinearFilter
  mapTex.needsUpdate=true
  U.borders={value:mapTex}
  return field.build(env,'#define STREET\n'+vertex,fragment,[3,7.5,12.5])
}



// Each small plant also has a distant painted shape at its true location.
// Thin stalks and petals no longer have to survive undersampling on the way
// up to the panoramic view. The canopy can still eclipse them normally.
function flowerWash(field,env){
 const {shader,add,paintGL}=env
 const root=[],shade=[],offset=[],idx=[]
 const u=rand(66671)
 function cloth(p,color,delta,level,kind){
    const i=root.length/3
    root.push(...p)
    shade.push(...color,kind)
    offset.push(delta[0],delta[1],delta[2],level)
    return i
 }
 for(let {kind,data} of field.tiles.values()){
   for(let k=0;k<data.length;k+=12){
     let [x,y,z,h,a,b,seed,r,red,green,blue]=data.slice(k,k+11)
     const pot=y>30.21
     let length=(pot?.189:.113)+h*.083
     const p=[x,y,z],val=u(.67,1.055)
     let q=(t,s,d=0)=>[(t*b*sin(a)+.154*t)*h+d,h*s,t*b*h*cos(a)+.048*t]
     let bar=(a,w,t)=>([sin(a)*w+t*.105*h,h*t,cos(a)*w])
     let m=cloth(p,[.436*val,.697*val,.189],q(.51,.671),.63,0)
     for(let j=0;j<5;j++){
        let dx=a+j*TAU/5
        let v=val*u(.873,1.15)
        let t=pot?u(.19,.47):u(.153,.437)
        let o=cloth(p,[.239*v,.439*v,.131],bar(dx,length*u(.812,1.22),t),t,0)
        idx.push(m,o,j===4?m+1:o+1)
     }
     const tint=[red,green,blue]
     let apex=q(1,1.)
     let width=r*(pot?1.51:1.209)
     let f=cloth(p,[1.03,.714,.157],apex,.97,1)
     for(let j=0;j<5;j++){
        let a0=a+j*1.256637
        let v=u(.911,1.31),w=width*u(.936,1.176)
        let o=cloth(p,tint.map(x=>x*v),[apex[0]+sin(a0)*w,apex[1]+w*.72*sin(a0*.84),apex[2]+cos(a0)*w],1.,1)
        idx.push(f,o,j===4?f+1:o+1)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(root,3))
 g.setAttribute('wash',new T.Float32BufferAttribute(shade,4))
 g.setAttribute('offset',new T.Float32BufferAttribute(offset,4));g.setIndex(idx)
 const vs=`
 uniform vec3 eye;uniform float tm;
 varying vec3 col,point;
 attribute vec4 wash,offset;
 `+windGL+`
 void main(){
   float d=length(position-eye)*max(.27,1./projectionMatrix[1][1]);
   float blend=smoothstep(22.,36.,d);
   vec3 delta=offset.xyz;
   float scale=1.+smoothstep(53.,113.,d)*.341;
   delta.xz*=scale;
   delta.xz+=vec2(.19,.164)*breath(position.xz,tm)*offset.w;
   vec3 p=position+delta*blend;
   float sh=gardenSun(position);
   point=p;
   col=wash.rgb*mix(vec3(.584,.73,.887),vec3(1.105,1.077,.959),sh)+.037;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`
 return add(g,shader(vs,paintGL+`varying vec3 col,point; void main(){gl_FragColor=vec4(air(col,point),.111);}`))
}
