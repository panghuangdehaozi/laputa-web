import * as T from 'three'
const Vec=(x,y,z)=>new T.Vector3(x,y,z),Y=Vec(0,1,0)
const {cos,sin,max,min,abs,floor,sqrt}=Math
export const vellumGL=`
uniform sampler2D vellum;
// Mirrored wrap inside a portion of the original hand-painted sheet.
// Local derivatives survive the reflection, including at shallow angles.
vec3 page(vec2 q,vec2 origin){
 vec2 b=abs(fract(.5*q)*2.-1.);
 return textureGrad(vellum,origin+.0065+.487*b,.487*dFdx(q),.487*dFdy(q)).rgb;
}
vec3 pillow(vec2 q){return page(q,vec2(0.,.5));}
vec3 nacre(vec2 q){return page(q,vec2(0.));}
vec3 patinaAt(vec2 q){return page(q,vec2(.5,0.));}
vec3 burr(vec2 q){return page(q,vec2(.5));}
`
const mossVS=`
attribute vec4 seat;
attribute vec4 slope;
uniform vec3 eye;
varying vec3 pt,n;
varying vec4 ink;
void main(){
   float seed=slope.w;
   vec3 normalAxis=normalize(slope.xyz);
   vec3 Y=vec3(0.,1.,0.);
   vec3 x=normalize(cross(normalAxis,vec3(sin(seed),.23,cos(seed))));
   vec3 y=cross(normalAxis,x);
   float s=seat.w;
   vec2 q=position.xy;
   float wiggle=1.+.118*sin(seed+q.x*6.74)*sin(seed*1.452+q.y*4.38);
   float d=distance(seat.xyz,eye)/projectionMatrix[1][1];
   float show=1.-smoothstep(26.,45.,d);
   vec3 surf=x*q.x+y*q.y*(.712+.161*cos(seed));
   pt=seat.xyz+s*show*(surf*wiggle+normalAxis*(position.z*(.733+.33*fract(seed))-.071));
   n=normalize(normalAxis+surf*(.897-position.z));
   ink=vec4(q,position.z,fract(seed*.67));
   gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
}`
const mossFS=`
varying vec3 pt,n;
varying vec4 ink;
void main(){
 vec2 u=pt.xz*.407+pt.y*vec2(.394,.197);
 vec3 m=pillow(u+.04*ink.xy);
 vec3 dots=pillow(u*4.61);
 float fleck=m.g*.68+.32*dots.g;
 float hole=dot(ink.xy,ink.xy);
 if(hole>.68+.535*fleck)discard;
 float lip=smoothstep(.044,.297,ink.z);
 float lightness=clamp(dot(light,n)*.5+.5,0.,1.);
 float sun=castShadow(pt+.095*n)*lightness;
 float base=.739+.39*lip;
 float saffron=smoothstep(.48,.73,fleck)*(1.24+sun)*.44;
 vec3 velvet=mix(m,dots,.26)*mix(vec3(.826,.924,.678),vec3(1.274,1.08,.91),sun);
 velvet+=vec3(.044,.093,.117)*(1.-sun)+vec3(.23,.153,.032)*saffron;
 velvet*=vec3(.82+.28*ink.w,.885+.189*ink.w,.85+.41*(1.-ink.w));
 vec3 c=velvet*(.813+.379*lightness)*base;
 gl_FragColor=vec4(air(c,pt),.23);
}`
function cushions(list,add,shader,paintGL){
 let pos=[],idx=[],rows=[[.985,-.115],[1.,.029],[.71,.141],[.376,.229],[0.,.269]],side=7
 for(let i=0;i<rows.length;i++)for(let j=0;j<side;j++){
   let u=j*6.283185/side
   pos.push(rows[i][0]*cos(u),rows[i][0]*sin(u),rows[i][1])
   let a=i*side+j,b=i*side+(j+1)%side
   if(i>0)idx.push(a-side,b-side,b,b,a,a-side)
 }
 let g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
 const data=new T.InstancedInterleavedBuffer(new Float32Array(list),8)
 g.setAttribute('seat',new T.InterleavedBufferAttribute(data,4,0))
 g.setAttribute('slope',new T.InterleavedBufferAttribute(data,4,4))
 g.boundingSphere=new T.Sphere(Vec(0,39,0),31)
 g.instanceCount=list.length/8
 return add(g,shader(mossVS,paintGL+mossFS))
}
function shelves(list,geom,add,shader,paintGL,u){
 // Thin, fan-shaped bracket fungi in little tiers on shaded cambium.
 const ps=[],ink=[],ids=[]
 for(let [p,n,s] of list){
    const t=Y.clone().cross(n).normalize(),f=t.clone().cross(Y).normalize()
    let count=floor(u(2,5)),gold=u()
    for(let j=0;j<count;j++){
       let r=s*(j===1?1.:u(.42,.981)),side=(j%2?1:-1)*s*u(.05,.91)
       const center=p.clone().addScaledVector(t,side).addScaledVector(Y,(j-1)*.61*s)
       center.addScaledVector(f,-.21*s-(j-1)*.62*s*n.y)
       const bend=u(-.24,.192)
       const rows=[[.091,-.19],[.574,-.071],[.997,.023],[1.015,.12],[.879,.166],[.641,.208],[.02,.266]]
       let N=10
       for(let i=0;i<rows.length;i++)for(let k=0;k<=N;k++){
          const a=(k/N-.5)*3.22
          const l=rows[i][0],v=l*(1+.091*cos(a*5.6+.33*j))
          let tip=center.clone().addScaledVector(t,sin(a)*v*r).addScaledVector(f,cos(a)*v*r)
          tip.y+=r*(rows[i][1]+bend*sin(a)+.05*cos(7*a)*l)
          let base=ps.length/3
          ps.push(tip.x,tip.y,tip.z);ink.push(l,min(1,i*.329),gold,a)
          if(i>0&&k>0)ids.push(base-1,base,base-2-N,base,base-1-N,base-2-N)
       }
    }
 }
 const g=geom({position:[ps,3],tint:[ink,4]},ids)
 return add(g,shader(`attribute vec4 tint;varying vec4 grain;varying vec3 pt;
 void main(){grain=tint;pt=position;gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}`,paintGL+`varying vec4 grain;varying vec3 pt;
 void main(){
    float s=grain.x+.022*sin(7.34*grain.w+grain.x);
    float stripes=.53+.22*sin(34.*s)+.17*sin(s*11.);
    vec3 cap=mix(vec3(.426,.245,.112),vec3(.942,.707,.462),stripes);
    cap=mix(cap,vec3(.74,.354,.118),grain.z*.58);
    vec3 lip=mix(vec3(.529,.273,.185),vec3(1.,.916,.706),smoothstep(.31,.926,grain.x));
    vec3 art=mix(lip,cap,smoothstep(.53,1.,grain.y)*(1.-smoothstep(.81,1.01,s)));
    float sun=castShadow(pt+light*.148);
    art*=mix(vec3(.61,.659,.769),vec3(1.16,1.,.904),sun)*(.68+.33*grain.y);
    gl_FragColor=vec4(air(art,pt),.426);
 }`))
}
import {spread} from './lift.js'
export function verdure({buffer,shoots,add,geom,shader,paintGL}){
 let seed=3524384
 function u(x=0,y=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return x+(y-x)*seed/4294967296}
 const counts=new Uint32Array(buffer,0,4),data=new Int16Array(buffer,16)
 const mats=[],caps=[]
 let prev=null,r=0
 for(let type=0;type<4;type++)for(let j=0;j<counts[type];j++,r+=8){
   const [x,y,z,i,j,k,s]=spread(data[r]/512,data[r+1]/512,data[r+2]/512,data[r+3]/2048,data[r+4]/2048,data[r+5]/2048)
   const p=Vec(x,30+y,z),n=Vec(i,j,k).normalize()
   const w=data[r+6]/4096*(type===3?1:s),g=data[r+7]/512
   if(type===0){
      mats.push(p.x,p.y,p.z,w*1.06,n.x,n.y,n.z,g*12.473)
      if(w>.214&&u()<.31){
        let q=p.clone().addScaledVector(n,w*.109)
        shoots.sprout(q,n,u(.089,.255),g+.024)
      }
   }else if(type===1){
      caps.push([p,n,w])
   }else if(type===2){
      if(w>.264&&u()<(p.y<37.?.182:.049)){
         shoots.fern(p,n,w*u(1.06,2.15))
      }else if(u()<.461){
         shoots.sprout(p,n,w*u(.839,1.633),u(.218,.742))
      }
   }else{
      let tangent=Y.clone().cross(n).normalize()
      p.addScaledVector(n,.056)
      if(w>.5){prev=p;continue}
      shoots.blade(prev,p.clone().sub(prev),tangent.clone().multiplyScalar(.018),.25,.336,3,.166)
      for(let side of [-1,1]){
        let span=u(.15,.349)*(side===1?.832:1.)
        let axis=tangent.clone().multiplyScalar(side*span).addScaledVector(n,span*.38).addScaledVector(Y,-span*u(.41,1.31))
        let cross=tangent.clone().multiplyScalar(.36*span).addScaledVector(n,.034).addScaledVector(Y,.47*side*span)
        shoots.blade(prev,axis,cross,u(.332,.81),u(0,.71),1,.16)
      }
      prev=p
   }
 }
 let a=cushions(mats,add,shader,paintGL),b=shelves(caps,geom,add,shader,paintGL,u)
 return cam=>{
    let d=a.geometry.boundingSphere.distanceToPoint(cam.position)/cam.projectionMatrix.elements[5]
    a.visible=d<46.;b.visible=d<24.
 }
}
