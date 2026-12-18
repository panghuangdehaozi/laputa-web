import * as T from 'three'
const {PI:pi,min,max,abs,sin,cos,sqrt,hypot}=Math,tau=2*pi
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const clamp=v=>max(0,min(1,v))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
function rng(seed){return (a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}}
const rgb=(k,m)=>[((k>>16)&255)*m/255,((k>>8)&255)*m/255,(k&255)*m/255]

// Cross the old ducts either below their soffits or above the rail.
// Two low flights pass over the masonry ties at the centres of the spans.
export function birdRoute(f,t,point){
  const drift=f.angle+f.speed*t,phase=f.phase
  const a=drift+.0084*sin(.317*t+phase)
  const crossing=1.-smooth((abs(sin(3.*a))-0.111)/.356)
  const beating=sin(a*6.19+phase+t*.328)
  let r=f.r+beating*2.7,h=f.altitude+2.39*sin(a*3.+phase+t*.27)
  if(f.arc){
    const pier=abs(sin(a*6.))
    let lift=1.-smooth((pier-.267)/.581)
    let route=f.arc===1?96.394:120.731
    r=route+.398*beating+(f.arc===1?1.:-1.)*(1.-lift)*(2.79+2.41*beating)
    h=-1.195+.485*cos(phase+.39*t)+f.gap*.78+(1.-lift)*2.8*sin(3.91*a+.254*t)
  }else if(f.r<135){
    h=max(h,10.24)+crossing*max(0,21.54-h)
  }
  point.set(r*sin(a),h,r*cos(a))
  return point
}
export function routesForFlight(basins){
 const u=rng(300176)
 const flights=[]
 for(let [count,angle,r,y,arc,speed] of [
    [12,-1.083,111,14.,0,.0462],[13,.834,151,4.2,0,.0351],
    [10,1.98,112,26.,0,.0462],[12,3.997,151,26.,0,.0351],
    [10,-.831,94,0.,1,.0447],[9,.857,116,0.,2,.0406],
    [7,-1.961,159,6.,0,.0314],[8,-.232,159,36.,0,.0417],
    [10,1.196,111,15.,0,.0462],[8,.59,181,33.,0,.0365]
 ]){

   for(let i=0;i<count;i++){
     let side=i%2?-1:1,individual=(i===0?0:(i+1)/count)*side
     let rad=r+u(-3.8,3.9)+individual*(r>126?5.1:9.5)
     let alt=y+u(-3.4,3.5)+1.7*individual
     if(r>=126&&r<156)alt=max(10.37,alt)
     if(!arc)rad=r<126?min(119.,rad):r<156?max(148.,min(156.6,rad)):max(157.,rad)
     const spread=r===181?.372:r===159&&y>18?.381:(r===111&&angle>0?.58:.676)
     flights.push({angle:angle-spread*i/count+u(-.007,.007),speed,r:rad,altitude:alt,arc,
       gap:u(-.304,.21),phase:u(-pi,pi),size:min(arc?.851:1.14,u(.68,1.14)*(arc?.863:r===181?.918:1))})
   }
 }
 return flights
}

class Sketch{
 constructor(){this.ps=[];this.ink=[];this.flap=[];this.idx=[];this.kind=0}
 point(p,col,v=1,wing=0){
    let i=this.ps.length/3
    this.ps.push(...p);this.ink.push(...rgb(col,v));this.flap.push(this.kind,wing)
    return i
 }
 tri(p,q,r,c,k=1,w=0){
   this.idx.push(this.point(p,c,k,w),this.point(q,c,k,w),this.point(r,c,k,w))
 }
 body(o,r,col,l=9,k=6){
   let b=this.ps.length/3
   for(let j=0;j<=k;j++){
     let t=pi*j/k
     for(let i=0;i<l;i++){
       let a=tau*i/l,v=cos(a)*sin(t)
       let m=this.point([o[0]+r[0]*sin(a)*sin(t),o[1]+r[1]*v,o[2]+r[2]*cos(t)],col,.898+.133*v-.023*cos(t))
       if(j){
          let n=m+(i===l-1?1-l:1)
          this.idx.push(m-l,m,n,n,m-l,n-l)
       }
     }
   }
 }
 gull(){
    this.body([0,.009,.069],[.123,.117,.381],0xfffdf5)
    this.body([0,.076,-.246],[.094,.102,.114],0xfffbf1,8,5)
    const points=[[.044,.061,-.176,.246],[.196,.119,-.153,.274],[.398,.211,-.121,.237],[.635,.277,-.059,.207],[.852,.276,.046,.296],[1.057,.215,.195,.39],[1.241,.12,.421,.471]]
    for(let s of [-1,1]){
       this.body([s*.079,.091,-.302],[.021,.021,.018],0x2c353a,5,4)
       this.tri([0,.098,-.321],[s*.044,.046,-.315],[0,.033,-.489],0xf5ab48)
       this.tri([0,.013,-.328],[s*.045,.046,-.316],[0,.033,-.49],0xd29644)
       // Slight twist and camber from the mantle to the long primary feathers.
       for(let i=1;i<points.length;i++){
          const [x,y,z,b]=points[i-1],[X,Y,Z,B]=points[i]
          let u=[s*x,y,z],v=[s*X,Y,Z],m=[s*x,y+.022,(z+b)*.5],M=[s*X,Y+.022,(Z+B)*.5]
          let t=[s*x,y-.06,b],T=[s*X,Y-.06,B]
          this.tri(u,v,m,0xfffdf9,1.048,1);this.tri(m,v,M,0xfffdf6,1.018,1)
          this.tri(m,M,t,i<5?0xf9f6eb:0xd7e1e7,.99,1)
          this.tri(t,M,T,i<5?0xfffcf1:0xd0dde5,.981,1)
          for(let n=0;n<3;n++){
            let a=n/3,W=x+(X-x)*a,H=y+(Y-y)*a,D=b+(B-b)*a
            this.tri([s*W,H-.042,D-.056],[s*(W+.107),H-.07,D-.006],[s*(W+.089),H-.092,D+.068],i<6?0xfff9e8:0xd6e2e5,1.,1)
          }
       }
       this.tri([.04*s,.017,.262],[.193*s,.047,.618],[0,.042,.568],0xe7eef1)
       this.tri([.11*s,.018,.243],[.19*s,.043,.559],[.192*s,.058,.637],0xfffdf4)
       this.tri([.04*s,.012,.261],[0,.044,.599],[0,.012,.257],0xf1f5fb)
    }
 }
 dragonfly(){
   const shell=this.kind%3===0?0xbc5429:0x268392
   this.body([0,0,-.06],[.078,.073,.186],shell,8,6)
   this.body([0,-.024,.378],[.029,.034,.47],shell,6,7)
   this.body([0,.01,-.229],[.108,.078,.092],0x2b5557,7,5)
   for(let s of [-1,1]){
     this.body([s*.071,.029,-.255],[.049,.054,.058],0x3f6a73,7,4)
     this.body([s*.093,.053,-.28],[.015,.014,.015],0xffe9ae,5,4)
     this.tri([.015*s,.009,-.08],[.147*s,-.119,-.071],[0,-.031,.013],0x283e49)
     for(let n=0;n<2;n++){
        let d=n?.337:-.253,b=n?.057:-.11
        let p=[0,.015,b],q=[.54*s,.036,b+.37*d-.061],r=[.998*s,.014,d],m=[.967*s,.017,d+.076],w=[.54*s,.022,b+.48*d+.111]
        let tone=n?0xffcb71:0xffe8ac
        this.tri(p,q,w,tone,1.,2+n);this.tri(q,r,w,n?0xffe9b3:0xfff9d8,1.,2+n);this.tri(w,r,m,0xa97b41,1.,2+n)
        this.tri(q,[.552*s,.024,b+.37*d-.085],r,0x96663d,1.,2+n)
     }
   }
 }
 mesh({add,geom,shader,paintGL},locations,frames,bug=false){
   const count=locations.length
   let vs=`
    uniform float tm;
    uniform vec4 perch[${count}],facing[${count}];
    attribute vec2 flap;attribute vec3 tint;
    varying vec3 tone,p;
    varying float alpha;
    void main(){
       int id=int(flap.x);
       vec4 anchor=perch[id],f=facing[id];
       vec3 local=position;
       float side=sign(position.x);
       float t=abs(position.x);
       float salt=flap.x*2.873;
       alpha=1.;
       #ifdef DAMSEL
         if(flap.y>1.5){
           float phase=tm*44.+salt+flap.y*2.1;
           float angle=.22+.689*sin(phase);
           local.x*=cos(angle);local.y+=sin(angle)*t;
           alpha=.699;
         }
       #else
         if(flap.y>.5){
           float wave=tm*(6.57+.53*cos(salt))+salt;
           float intensity=smoothstep(-.31,.665,sin(tm*.836+salt*.636));
           float angle=.079+.536*intensity*sin(wave-.42*t);
           angle+=.059*sin(tm*1.4+salt)-.083*t;
           local.x*=cos(angle);
           local.y+=t*sin(angle)-.117*t*intensity;
           local.z+=.086*t*intensity*cos(wave);
         }
       #endif
       #ifndef DAMSEL
         // At distance give the feather's edge some of the weight of a
         // white brush stroke so a folded wing needn't flicker to a dot.
         float range=length(anchor.xyz-cameraPosition);
         float far=smoothstep(94.,290.,range);
         local.x*=1.+far*.414;
         local.y*=1.+far*.856;
         local.z*=1.+far*1.05;
         alpha=mix(1.,.025,smoothstep(49.,171.,range));
       #endif
       float bank=f.z;
       local*=anchor.w;
       local.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*local.xy;
       local.yz=mat2(cos(f.w),sin(f.w),-sin(f.w),cos(f.w))*local.yz;
       p=anchor.xyz+vec3(local.x*f.y-local.z*f.x,local.y,-local.x*f.x-local.z*f.y);
       tone=tint;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`
   let fs=paintGL+`
     varying vec3 p,tone;varying float alpha;
     void main(){
       float sun=castShadow(p+light*.116);
       vec3 color=tone*mix(vec3(.777,.847,.956),vec3(1.106,1.093,1.025),sun);
       if(alpha<.69)color=mix(color,vec3(1.095,1.077,1.032),.854*(1.-smoothstep(.06,.69,alpha)));
       gl_FragColor=vec4(air(color,p),alpha);
     }`
   const inst=shader(bug?'#define DAMSEL\n'+vs:vs,fs,bug?{transparent:true,depthWrite:false,forceSinglePass:true}:{})
   inst.uniforms={...inst.uniforms,perch:{value:locations},facing:{value:frames}}
   let mesh=add(geom({position:[this.ps,3],tint:[this.ink,3],flap:[this.flap,2]},this.idx),inst)
   mesh.frustumCulled=false
   mesh.renderOrder=bug?4:1
 }
}


export function wingbeats(env){
 const {basins}=env,flock=routesForFlight(basins)
 const u=rng(28641)
 const insects=[]
 for(const basin of basins){
    for(let i=0;i<(basin.r>6.?4:3);i++){
       insects.push({...basin,rate:u(.273,.566),phase:tau*i/3+u(0,.66),h:u(.427,1.311),size:u(.083,.133)})
    }
 }
 for(const [x,z,r] of [[-8.8,30.427,2.72],[-8.2,39.45,2.266],[9.13,39.48,2.18],[26.153,29.61,4.13],[-17.66,-36.72,3.68]]){
    insects.push({x,z,r,rate:u(.539,.709),phase:u(0,tau),h:u(.842,1.318),size:u(.085,.116)})
 }
 const damsel=(f,t,v)=>{
    let a=f.phase+t*f.rate+.155*sin(f.phase+t*2.112)
    let r=f.r*(.677+.117*sin(f.phase+t*.779))
      if(f.r<6&&f.x===1&&f.z===41)r=2.693+.146*sin(f.phase+.734*t)
      else if(f.r<6&&f.h)r=Math.max(r,2.386)
    return v.set(f.x+r*sin(a),30.521+f.h+.187*cos(a*2.31)+.127*sin(t*2.133+f.phase),f.z+r*cos(a))
 }
 function build(group,fn,bug){
   const bird=new Sketch()
   const loc=[],frames=[]
   for(let i=0;i<group.length;i++){
      bird.kind=i
      if(bug)bird.dragonfly()
      else bird.gull()
      loc.push(new T.Vector4());frames.push(new T.Vector4())
   }
   bird.mesh(env,loc,frames,bug)
   let p=V(),q=V()
   return (time,cam)=>{
      for(let i=0;i<group.length;i++){
         let v=group[i]
         fn(v,time,p);fn(v,time+.072,q)
         q.sub(p).normalize()
         let k=1./max(.0001,hypot(q.x,q.z))
         let roll=(bug?.132:.148)+.223*sin(v.phase+time*.526)
         let angle=Math.asin(q.y)*(bug?.284:.661)
         let d=p.distanceTo(cam.position)
         let avoid=1.-smooth((d-.63)/(bug?.916:6.142))
         if(!v.arc)p.y+=avoid*(bug?.479:3.39)
         let size=v.size*smooth((d-.209)/(bug?.164:1.886))
         loc[i].set(p.x,p.y,p.z,size)
         frames[i].set(q.x*k,q.z*k,roll,angle)
      }
   }
 }
 let moveBirds=build(flock,birdRoute,false),moveDamsels=build(insects,damsel,true)
 return (time,cam)=>{moveBirds(time,cam);moveDamsels(time,cam)}
}
