import * as T from 'three'
import {breezeGL} from './meadow.js'
const {sin,cos,max,min,floor,PI:pi,sqrt}=Math,up=new T.Vector3(0,1,0)
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const radial=a=>V(sin(a),0,cos(a)),side=a=>V(cos(a),0,-sin(a))

// Individual double-folded leaf blades, curved stems and filigree ferns.
// A single seven-vertex template is reused. Tiles are culled beyond leaf scale.
const vertex=breezeGL+`
 attribute vec3 basePoint,along,across;
 attribute vec4 leafInfo;
 uniform vec3 eye;
 uniform float tm;
 varying vec3 color,p,n;
 varying vec2 detail;
 void main(){
   float x=position.x,t=position.y,phase=leafInfo.w;
   float kind=mod(floor(leafInfo.z),4.);
   bool willow=leafInfo.z>=4.&&leafInfo.z<8.;
   float joint=fract(leafInfo.z);
   float len=length(along);
   float bend=t*(1.-t)*4.;
   vec3 normalAxis=normalize(cross(across,along));
   vec3 arc=vec3(0.,len*(kind>2.5?.026:.134),0.);
   vec3 mid=normalAxis*length(across)*.32;
   p=basePoint+along*t+arc*bend;
   p+=across*x-mid*abs(x);
   vec3 rest=basePoint+along*t;
   float wind=sin(dot(rest.xz,vec2(.152,.093))-tm*1.23);
   float shake=sin(dot(rest.xz,vec2(.83,1.1))-tm*3.14+phase);
   float gust=breath(rest.xz,tm+.041*(rest.y-30.));
   // Matching end positions keep successive stem segments and leaf axils
   // joined. The tip of the blade is free to curl independently.
   p.xz+=vec2(.025,.019)*gust*wind;
   if(willow)p+=willowWind(rest,joint+t/13.,tm);
   if(kind<2.5){
     float flex=t*len*(.64+joint)*(.34+gust);
     p.xz+=(vec2(.214,.166)*gust+vec2(.107,-.073)*shake)*flex;
     p.y+=flex*.131*sin(tm*4.7-phase+p.x);
   }
   p.xz+=vec2(.86,.69)*smoothstep(41.,69.,rest.y)*gust;
   float end=(basePoint.y>48.?41.:25.)*projectionMatrix[1][1];
   float visible=1.-smoothstep(.72*end,end,distance(eye,basePoint));
   if(pilotSight.w>.5){
     visible*=sprayRoom(basePoint+along*.5,eye);
     vec3 air=wingAir(rest);
     p.xz+=.471*air.xy*joint;
     p.y-=.21*air.z*joint;
   }
   p=mix(basePoint,p,visible);
   n=normalize(normalAxis+(across*x*.52-along*(.5-t)*.23)/max(.024,len));
   float value=leafInfo.x;
   float age=leafInfo.y;
   vec3 c=mix(vec3(.062,.217,.121),vec3(.336,.656,.174),smoothstep(.025,.69,value));
   c=mix(c,vec3(.864,.937,.328),smoothstep(.55,1.07,value));
   if(kind>2.5)c=mix(vec3(.22,.18,.102),vec3(.519,.597,.188),value);
   else if(kind>1.5)c=mix(c,vec3(.79,.55,.144),age*.66);
   else if(kind>.5)c=mix(c,c*vec3(.58,.96,1.44)+vec3(.024,.052,.106),age*.65);
   if(leafInfo.z>7.999){
       if(kind<.5)c=mix(vec3(.362,.252,.577),vec3(.957,.861,1.14),.774*value+.267*t);
       else if(kind<1.5)c=vec3(.951,.797,.728);
       else c=mix(vec3(.041,.213,.146),vec3(.653,.816,.323),smoothstep(.141,.984,value));
     }
     color=c*(.77+.27*t+.045*x);
   detail=vec2(x,t);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }
`
const fragment=`
 varying vec3 color,p,n;
 varying vec2 detail;
 void main(){
   if(pilotSight.w>.5&&distance(p,eye)<21.&&sprayRoom(p,eye)<.051)discard;
   float sh=hardShadow(p+light*.173);
   float sun=sh*mix(.16,1.,leafRay(p,leafCover(p+light*.25)));
   float leafLight=.64+.36*abs(dot(normalize(n),light));
   vec3 c=mix(color*vec3(.475,.68,.715)+vec3(.012,.055,.064),color*vec3(1.05,1.01,.881),sun*leafLight);
   c+=vec3(.096,.103,.041)*(1.-smoothstep(.021,.068+fwidth(detail.x),abs(detail.x)))*(.24+.7*sun);
   if(p.y<51.&&distance(p,eye)<35.){
     float g=detail.y;
     vec2 uv=vec2(detail.x*.21+.19,detail.y*.678);
     vec3 ink=pillow(uv);
     float temper=sin(49.*g-9.91*abs(detail.x));
     c*=.863+.285*ink.g+.073*temper;
     c+=vec3(.073,.064,.021)*smoothstep(.482,.981,g);
     c+=vec3(.022,.017,.014)*(1.-sun)*ink.r;
   }
   gl_FragColor=vec4(air(c,p),.25);
 }`
export class Shoots{
 constructor(random){
   this.random=random;this.tiles=new Map()
 }
 blade(p,along,width,tone,age=0,kind=0,joint=0){
   if(along.lengthSq()<.000012||width.lengthSq()<.000002)return
   const high=p.y>48,size=high?14.5:9.516
   // Keep the streets, garden and crown in separate height bands. The
   // sprawling lower boughs overlap them on a map, never in the camera.
   let key=floor(p.x/size+.5)+64*floor(p.z/size+.5)+4096*floor((p.y-1.52)/size)+(high?131072:0)
   if(!this.tiles.has(key))this.tiles.set(key,{data:[],bounds:new T.Box3(),reach:.17,high})
   const tile=this.tiles.get(key)
   tile.bounds.expandByPoint(p)
   let drift=(p.y>39?1.81:0)+(kind>=4&&kind<8?1.44:0)+.24
   tile.reach=max(tile.reach,1.92*along.length()+1.41*width.length()+drift)
   tile.data.push(p.x,p.y,p.z,along.x,along.y,along.z,width.x,width.y,width.z,tone,age,kind+min(.95,joint),this.random(0,pi*2))
 }
 sprout(p,n,s,green=.5){
   const rand=this.random,a=rand(-pi,pi)
   let count=floor(rand(5,11)),b=p.clone().addScaledVector(n,-.034)
   for(let k=0;k<count;k++){
    const f=a+k*2.399966+rand(-.39,.39)
    const length=s*rand(.43,1.24)
    const tip=radial(f).multiplyScalar(.63).addScaledVector(n,rand(.2,1.)).addScaledVector(up,rand(-.11,.42)).normalize().multiplyScalar(length)
    const x=side(f).addScaledVector(up,rand(-.21,.21)).multiplyScalar(length*rand(.102,.229))
    this.blade(b,tip,x,green+rand(-.18,.32),rand(),1,.2)
   }
 }
 fern(p,out,s){
   const u=this.random
   const a=u(0,2*pi)
   for(let k=0;k<6;k++){
    const f=a+2.4*k
    const z=radial(f),x=side(f),h=s*u(.64,1.35)
    let b=p.clone().addScaledVector(out,-.05)
    let arch=u(.33,.67),r=u(.38,.83)
    const grow=t=>b.clone().addScaledVector(z,t*r*h)
        .addScaledVector(up,h*(t*1.57-t*t*1.52)*arch*2.)
        .addScaledVector(out,h*t*.41)
    let prev=b,val=u(.45,.85)
    for(let j=1;j<11;j++){
       const t=j*.1,q=grow(t)
       const w=sin(pi*(t*.81+.18))**.72
       this.blade(prev,q.clone().sub(prev),x.clone().multiplyScalar(h*.013),val,.6,3,.18)
       if(j>=2)for(let l of [-1,1]){
         const axis=z.clone().multiplyScalar(h*.115).addScaledVector(x,h*.17*l*w).addScaledVector(up,h*.037)
         const cross=z.clone().multiplyScalar(h*.027*w).addScaledVector(x,-.022*h*l)
         this.blade(q,axis,cross,val+u(-.21,.12)+.195*t,.5,0,.14)
       }
       prev=q
    }
   }
 }
 sprig(p,a,w,age){
   const u=this.random,x=side(a),z=radial(a),out=z.clone().multiplyScalar(.75*w).addScaledVector(up,u(-.41,.49)*w)
   const value=u(.39,.77)
   this.blade(p,out,x.clone().multiplyScalar(.025*w),.36,.48,3,.17)
   for(let i=0;i<6;i++){
     const t=(i+1)/6
     const q=p.clone().addScaledVector(out,t)
     const sign=i%2===1?-1:1
     const len=w*u(.24,.68)
     const axis=radial(a+sign*u(.48,1.49)).addScaledVector(up,u(-.62,.33)).multiplyScalar(len)
     const width=side(a+sign).addScaledVector(up,u(-.58,.58)).normalize().multiplyScalar(len*.239)
     this.blade(q,axis,width,value+.21*t+u(-.2,.16),age,i===5&&u()>.84?2:0,.54)
   }
 }
 mesh({add,shader,paintGL}){
   const L=[],mat=shader(vertex,paintGL+fragment)
   for(const group of this.tiles.values()){
     const geometry=new T.InstancedBufferGeometry()
     const points=[0,0,0,-.92,.32,0,0,.32,0,.92,.32,0,-.81,.67,0,0,.67,0,.81,.67,0,0,1,0]
     geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
     geometry.setIndex([0,2,1,0,3,2,1,2,4,4,2,5,2,3,5,5,3,6,4,5,7,5,6,7])
     const data=new T.InstancedInterleavedBuffer(new Float32Array(group.data),13)
     for(const [key,offset,length] of [['basePoint',0,3],['along',3,3],['across',6,3],['leafInfo',9,4]]){
       geometry.setAttribute(key,new T.InterleavedBufferAttribute(data,length,offset))
     }
     geometry.instanceCount=group.data.length/13
     let outer=group.bounds.clone().expandByScalar(group.reach)
     let sphere=outer.getBoundingSphere(new T.Sphere())
     geometry.boundingSphere=sphere
     const o=add(geometry,mat)
     o.frustumCulled=false
     L.push({o,outer,bases:group.bounds,d:group.high?41.06:25.06,high:group.high})
   }
   const planes=new T.Frustum(),m=new T.Matrix4()
   return cam=>{
     const scale=cam.projectionMatrix.elements[5]
     m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
     planes.setFromProjectionMatrix(m)
     for(const {o,outer,bases,d} of L){
        o.visible=bases.distanceToPoint(cam.position)<d*scale&&planes.intersectsBox(outer)
     }
   }
 }
}
export function epiphytes(group,wood,shoots){
 const u=group.rnd
 let occupied=new Set(),ferns=0
 for(let [x,y,z,i,j,k,s] of wood.moss){
    const a=Math.atan2(i,k),p=V(x,30+y,z),n=V(i,j,k)
    if(y<13&&u()>.75)continue
    const key=Math.round(x)+Math.round(z)*256+Math.round(y)*65536
    if(occupied.has(key))continue
    occupied.add(key)
    if(y<9.7 && s>.205 && n.y>.36 && u()<.32&&ferns<60){
      shoots.fern(p,n,u(.43,1.03));ferns++
    }else shoots.sprout(p,n,s*u(.82,1.54),u(.28,.63))
    if(y>8.6&&u()<.49){
      const size=u(.69,1.73)*s
      const q=p.clone().addScaledVector(n,.11)
      for(let l=-1;l<=1;l++)
        group.layer(q,a+l*.91,u(.35,1.17),size*1.67,size*u(.72,1.01),l===0?2:1,1,.053,0,.19,u(-.43,.43),2,.44)
    }
 }
 const rnd=shoots.random
 for(let [x,y,z,a,r,rank,tip] of wood.buds){
   if(r<.6||rank<0)continue
   const p=V(x,y+30,z)
   for(let j=0;j<(tip===3?5:tip===0?10:6);j++){
     let b=a+(j-1.5)*1.556+rnd(-.4,.4)
     const offset=radial(b).multiplyScalar(r*rnd(.18,.73))
     offset.y+=r*rnd(-.27,.25)
     const base=p.clone().add(offset)
     shoots.blade(p,offset,side(b).multiplyScalar( .019),.18,.35,3,.14)
     shoots.sprig(base,b,rnd(.4,.97),rnd())
     if(j%2===1)shoots.sprout(base,up,rnd(.28,.61),rnd(.19,.57))
   }
 }
}





// Loose leaves rock first, pick up the wind, then spiral down. The stem is
// the rotation pivot. A few petals rest on the path before shrinking away.
export function leafFall({stock,oldGrowth,add,geom,shader,paintGL,random}){
 const ps=[],off=[],motion=[],color=[],idx=[]
 function drifting(p,ground,scale,rgb,age,period,isFlower){
  const i=ps.length/3
  let v=0
  for(const [x,z] of [[0,0],[.59,.33],[.52,1.13],[0,1.65],[-.52,1.13],[-.59,.33],[0,.73]]){
    ps.push(p.x,p.y,p.z)
    off.push(x*scale,z*scale,(v===6?.156:-.01)*scale)
    color.push(...rgb)
    motion.push(ground,period,age,isFlower?1:0)
    if(v<6)idx.push(i+6,i+v,i+(v+1)%6)
    v++
  }
 }
 let src=oldGrowth.buds.filter(b=>b[1]<41&&b[5]>=0)
 for(let j=0;j<174;j++){
   let [x,y,z]=src[floor(random(0,src.length))]
   let p=V(x,y+29,z),height=p.y-30,age=random()
   const copper=random()<.16
   const col=copper?[.942,.701,.257]:[random(.52,.91),random(.709,.91),random(.13,.368)]
   drifting(p,30.19,random(.061,.132),col,age,height*random(.66,1.24),false)
 }
 for(let [p,r,a,type] of stock.trees){
   if(type!=='apple'&&type!=='willow'&&type!=='birch')continue
   const bloom=type==='apple'
   for(let j=0;j<(bloom?19:7);j++){
     let f=random(0,pi*2)
     let q=p.clone().addScaledVector(radial(f),r*random(.23,1.04))
     q.y+=r*random(1.35,1.99)
     drifting(q,p.y+.122,random(.028,.073),bloom?[1.,random(.65,.91),.816]:[.645,.808,.225],random(),random(4.71,8.37),bloom)
   }
 }
 const vertex=breezeGL+`attribute vec3 ear,tint;attribute vec4 fall;
 varying vec3 v,p;
 uniform float tm;
 void main(){
   float t=fract(tm/fall.y+fall.z);
   float h=position.y-fall.x,u=min(1.,t*1.154),a=fall.z*219.;
   float duration=u*fall.y;
   float ground=smoothstep(.91,.997,u);
   float tilt=mix(1.44,1.97,fall.w)*cos(duration*3.8+a)+.54*duration;
   float turn=a+duration*(1.81+sin(a));
   float wiggle=sin(duration*2.31+a);
   float still=1.-ground;
   float scale=smoothstep(0.,.045,t)*(1.-smoothstep(.9,1.,t));
   vec3 axis=vec3(cos(turn),0.,sin(turn));
   vec3 crossAxis=vec3(-axis.z,0.,axis.x);
   vec3 tangent=vec3(0.,1.,0.);
   float roll=tilt*still,spinner=wiggle*still;
   vec3 l=axis*ear.x*cos(roll)+crossAxis*ear.y*cos(spinner)+tangent*(ear.x*sin(roll)+ear.y*sin(spinner)+ear.z);
   vec3 q=position;
   q.y-=h*u*(.967+.033*u);
   q.xz+=vec2(.83,.64)*min(8.,fall.y*.462)*u;
   q.xz+=vec2(sin(1.11*duration+a)+.32*wiggle,cos(1.32*duration+a))*(.29+.007*h);
   float lift=breath(q.xz,tm);
   float floatTime=u*still*(1.-u)*4.;
   q.y+=still*.102*wiggle+lift*.412*floatTime;
   // Land on the tops of the slabs. The radial courses sit 20 mm
   // above the circular ones, which in turn stand 59 mm above the turf.
   if(fall.x>29.8){
     float rad=length(q.xz),a=atan(q.x,q.z),sector=round(a*1.90985932);
     float turn=a-sector*.5235987756;
     float groundLevel=min(abs(rad-38.9)-1.915,min(abs(rad-47.),abs(rad-21.))-1.075)<.0?30.093:30.034;
     if(abs(rad*sin(turn))<1.15+.44*mod(sector,2.)&&abs(rad*cos(turn)-35.)<14.61)groundLevel=30.1135;
     if(distance(q.xz,vec2(-24.,24.))<7.33||distance(q.xz,vec2(34.,-6.))<5.5||
        distance(q.xz,vec2(1.,41.))<3.3||distance(q.xz,vec2(-32.,-13.))<4.8)groundLevel=30.49;
     q.y+=(groundLevel+.003-fall.x)*u*u;
     if(rad>50.)scale*=1.-smoothstep(.81,.99,u);
   }
   q.xz+=vec2(.428,.371)*lift*floatTime;
   vec3 wash=wingAir(q);
   q.xz+=wash.xy*(.81+.33*still);
   q.y+=wash.z*(.341+.102*wiggle);
   p=q+scale*l;
   float modulate=abs(cos(tilt));
   v=tint*(1.01-.16*modulate*still);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`
 const frag=paintGL+`
 varying vec3 p,v;
 void main(){
   float sun=castShadow(p+light*.21);
   vec3 c=v*mix(vec3(.79,.826,.84),vec3(1.141,1.076,1.03),sun);
   gl_FragColor=vec4(air(c,p),.198);
 }`
 let leaves=add(geom({position:[ps,3],ear:[off,3],tint:[color,3],fall:[motion,4]},idx),shader(vertex,frag))
 leaves.frustumCulled=false
}
