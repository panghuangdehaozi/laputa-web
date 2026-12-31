import * as T from 'three'
import {firmament} from '../天象.js'
import {hall,gate,portal,corridor,inPortal,innerEdge} from '../中轴.js'
import {mesh,batch,v,PI,tau,cos,sin,max,abs} from './造型.js'
import {rng} from '../../v2/造型.js'
import {facade,bayStep,wells,flags} from './投光.js'
export {facade,wells}

export function width(d){
 return 5.34-1.19*T.MathUtils.smoothstep(d,7,21)+2.63*T.MathUtils.smoothstep(d,corridor-15,corridor)
}
const radius=width(facade)
export const spring=5.42+(facade-8)*.063
function entry(arch){
 const W=radius,F=facade
 const flag=(x,y,d,b,h,a,c=0xa6a987)=>arch.box(portal(x,y,d),[b,h,a],c,gate.angle)
 // The floor and the elliptical lawn meet at an angle. Run the last
 // courses past the lip under the left jamb, down to the actual turf.
 for(let i=0;i<5;i++){
   const u=-8.91+i*1.09,depth=innerEdge(u)-F+.46
   if(depth<=0)break
   const count=Math.ceil(depth/1.37),step=depth/count
   flag(u+.545,-.32,F+.5*depth,1.11,.52,depth+.12,0x625f4b)
   for(let j=0;j<count;j++){
     flag(u+.545,-.116,F+step*(j+.5),1.084,.21,step-.006,
       j===count-1?0x83845e:(j+i)%2?0xa79d78:0x959274)
   }
 }
 const rim=(a,r,d)=>portal(r*cos(a),spring+r*sin(a),d)
 const N=39
 // Each arch block has a true soffit, a worn outer face and a narrow
 // return. The central keystone rises above the otherwise soft silhouette.
 for(let i=0;i<N;i++){
   const a=PI*i/N,b=PI*(i+.996)/N,k=i===19
   for(const [r,l,d,t,color] of [
     [W-.23,W+.13,F+.37,.78,0xc8bd91],[W+.11,W+1.24,F+.08,1.81,i%5?0xb6b99e:0x959882],
     [W+1.24,W+1.41,F+.34,.48,0x75866d],[W+1.42,W+(k?2.53:2.03),F+.16,.73,k?0x89997a:0xcac8a7]
   ]){
      for(const u of [a,b]){
        for(const [s,j] of [[r,d-t],[r,d],[l,d],[l,d-t]])arch.point(rim(u,s,j),color)
        if(u===b)arch.strip(4)
      }
   }
 }
 for(const s of [-1,1]){
   for(let j=0;j<8;j++){
      const h=spring/8
      flag(s*(W+.719),h*(j+.5),F-2.138,1.5,h-.018,4.184,j%3?0xa1a485:0xbdb893)
   }
   const x=s*(W+1.75)
   for(const [y,high,w,depth,c] of [[.48,.96,2.3,1.32,0x787b61],[1.07,.25,2.16,1.44,0xb8b08d],
     [4.54,6.79,1.87,1.09,0xb1b197],[7.91,.29,2.27,1.31,0x8d937b],[8.39,.75,2.51,1.44,0xc4bd92],
     [9.17,.82,2.38,1.25,0x9d9e7a],[9.64,.18,2.82,1.57,0xcfc396]]){
     flag(x,y,F-.224,w,high,depth,c)
   }
   for(const j of [-1,1]){
     const u=x+j*.719
     arch.beam(portal(u,.87,F+.33),portal(u,8.03,F+.33),.15,0xe4d5af,.127,11)
   }
   // Stagger the abutment to meet the oblique ellipse, with a broken
   // ledge and an irregular, mossy return rather than a row of cubes.
   for(let j=0;j<13;j++){
      const x=9.61+j*1.57
      const d0=innerEdge(s*x-.81)
      const d1=F-1.8+.49*s-.43*j-.062*j*j
      const h=7.46+1.9*max(0,1-j*.16)+.12*cos(j*.91)
      flag(s*x,h/2-.1,(d0+d1)*.5,1.582,h+.1,abs(d0-d1)+2.47,j%4?0x8f9476:0xada98c)
      flag(s*x,h+.16,(d0+d1)*.5,1.61,.379,abs(d0-d1)+2.9,0xb4b498)
   }
   // Terminate each course inside a pier. Use longer stones where the
   // wall is straight and shorter ones along the two curved returns.
   const cuts=[11.4,15,18,20,22,29,38,40.5,42.4,44.1,46]
   for(const y of [.32,.72,6.31]){
     for(let j=1;j<cuts.length;j++){
       const z=cuts[j-1],d=cuts[j],span=d-z
       const a=width(z),b=width(d),delta=s*(b-a)
       const centre=portal(s*((a+b)*.5-.022),y,(z+d)*.5)
       // Lichen mutes the low courses. Break up the bright line at
       // each pier without opening a seam through the wall.
       const limestone=j%3===0?0x999774:j%3===1?0xa8a17d:0xa29c7a
       arch.box(centre,[.121,y<1?.154:.067,Math.hypot(span,delta)+.014],
          y<1?limestone:0x989c82,gate.angle-Math.atan(delta/span))
     }
   }
 }
}
// The light wells go all the way through the lining. Build the spandrels
// against the same stations as the vault so there are no paper-thin gaps.
function lightWells(arch,curve){
 for(const s of [-1,1])for(const {d,r,h} of wells){
   // The first bay tapers by more than the depth of a reveal. Match
   // the chords of the neighbouring vault, even above the arch head.
   const frame=z=>{
      const a=d+Math.floor(z/bayStep)*bayStep
      const t=(d+z-a)/bayStep
      return [T.MathUtils.lerp(width(a),width(a+bayStep),t),
         T.MathUtils.lerp(curve(a,0)[1],curve(a+bayStep,0)[1],t)]
   }
   const loc=(x,y,z)=>portal(s*(frame(z)[0]+x),y,d+z)
   const slope=(width(d+r)-width(d-r))/(2*r)
   const stone=(x,y,z,a,b,l,col)=>arch.box(loc(x,y,z),[a,b,l],col,gate.angle-(a<l?Math.atan(s*slope):0))
   // The cool panes sit a metre back. Moss, the central shaft and
   // the stone returns travel across them with the player's eye.
   const glass=new T.Color().setRGB(3.8,4.7,4.4)
   stone(1.36,3,0,.24,5.8,2*r+.11,glass)
   stone(.63,.24,0,1.39,1.68,2*r+.19,0x9f9e85)
   stone(.42,1.17,0,1.72,.22,2*r+.43,0xd9c7a4)
   stone(-.1,1.01,0,.39,.12,2*r+.23,0x7c7e64)
   for(const edge of [-1,1]){
      stone(.671,2.29,edge*(r+.131),1.406,4.68,.286,0x8f9778)
      const y=h-1.27,u=edge*(r+.056)
      for(const [b,t,j,col] of [[1.22,.12,.24,0x927c59],[1.28,y,.147,0xc3bd94],[h-.18,.19,.21,0xded8b5]]){
         arch.beam(loc(-.02,b,u),loc(-.02,b+t,u),j,col,j*.96,9)
      }
   }
   if(r>1.4){
      // Each inner arch lands on an engaged shaft at its jamb. Carry
      // the shafts into the sill and overlap the soffit with the abacus.
      // Keep the whole order inside the existing deep window recess.
      for(const k of [-1,0,1]){
         const z=k*(r-.032),stem=(a,b,foot,neck,c)=>
            arch.beam(loc(.39,a,z),loc(.39,b,z),foot,c,neck,10)
         stem(1.232,1.396,.204,.161,0x888d6d)
         stem(1.389,h-.184,.151,.124,0x9ca088)
         stem(h-.193,h-.126,.139,.146,0x777e69)
         stem(h-.129,h-.039,.143,.192,0xc3b998)
         stem(h-.047,h+.014,.197,.191,0xd9cca9)
      }
      for(const j of [-1,1]){
         const pts=Array.from({length:13},(_,i)=>loc(.39,h+r*.5*sin(i*PI/12),r*(j+cos(i*PI/12))*.5))
         arch.tube(pts,pts.map(()=>.101),0xbfb699,8,16,1,0)
      }
   }
   const arc=(a,dr=0)=>loc(-.02,h+(r+dr)*sin(a),(r+dr)*cos(a))
   // Do not share normals between the return and the face. Match
   // the colour interpolation on the full stones beside the window.
   const foot=new T.Color(0x817f66).multiplyScalar(.72)
   for(const reveal of [false,true])for(let i=0;i<=18;i++){
      const a=PI*i/18,z=r*cos(a),b=h+r*sin(a)
      if(reveal){
         arch.point(loc(0,b,z),0xa29a7b)
         arch.point(loc(1.36,b,z),0x938d74)
      }else{
         const y=frame(z)[1]+.008
         const crown=new T.Color(0x8c8b76).multiplyScalar(.71+.094*cos(d+z))
         arch.point(loc(0,y,z),crown)
         arch.point(loc(0,b,z),foot.clone().lerp(crown,(b+.6)/(y+.6)))
      }
      if(i)arch.strip(2,false,s<0)
   }
   for(let i=0;i<15;i++){
      arch.beam(arc(PI*i/15,.082),arc(PI*(i+.986)/15,.082),i===7?.237:.183,
         i===7?0xb19a60:i%3?0xc4bba3:0xabb198,.182,7)
   }
   for(const y of [2.38,3.64,4.39])stone(1.22,y,0,.065,.052,r*2+.04,0x98ac91)
   for(let z=0;z<r-.25;z+=.52)for(const j of z?[-1,1]:[1])stone(1.2,3.1,j*z,.082,4.26,.048,0xa6bca8)
 }
}
function vault(group){
 const arch=batch(),R=rng(216), end=facade
 const curve=(d,a,extra=0)=>{
   const w=width(d)-extra,y=5.42+max(0,d-8)*.063+5.16*(1-T.MathUtils.smoothstep(d,7,26))
   return portal(w*cos(a),y+w*sin(a),d)
 }
 for(let i=0;i<=64;i++){
   const d=2.1+bayStep*i
   for(let j=0;j<=24;j++){
     arch.point(curve(d,PI*j/24),0x8c8b76,.55+.095*cos(.79*j)+.127*cos(d))
   }
   if(i)arch.strip(25,false,true)
 }
 for(let i=0;i<64;i++){
   const d=2.1+bayStep*i
   if(wells.some(b=>abs(d+bayStep*.5-b.d)<b.r))continue
   for(const s of [-1,1]){
      for(const t of [d,d+bayStep]){
         arch.point(portal(s*width(t),-.6,t),0x817f66,.72)
         arch.point(curve(t,s<0?PI:0),0x8c8b76,.71+.094*cos(t))
      }
      arch.strip(2,false,s<0)
   }
 }
 lightWells(arch,curve)
 // Return the portal lining up to the original high outer arch.
 for(let i=0;i<=34;i++){
   const a=i*PI/34
   arch.point(curve(3.75,a),0x857657)
   arch.point(portal(7.1*cos(a),10.58+8.4*sin(a),3.75),0x72664f)
   if(i)arch.strip(2,false)
 }
 for(const s of [-1,1])arch.box(portal(6.04*s,5.18,3.78),[1.96,10.95,.35],0x746e58,gate.angle)
 for(const d of [3.9,11.4,20,29,38,46,end-.33]){
   const piers=width(d),base=curve(d,0)[1]
   for(const s of [-1,1]){
     for(const [y,h,r] of [[.2,.42,.44],[.48,.16,.39],[.63,.14,.335],[base/2,base,.28],
       [base-.53,.08,.326],[base-.31,.34,.36],[base-.1,.17,.46],[base+.035,.09,.41]]){
       arch.beam(portal(s*piers,y-h/2,d),portal(s*piers,y+h/2,d),r,0xb49f7d,r,14)
     }
   }
   for(let i=0;i<19;i++){
     const start=PI*i/19,finish=PI*(i+.993)/19
     arch.beam(curve(d,start),curve(d,finish),.34,i%4?0xb8a889:0xcfc0a2,.34,8)
   }
 }
 // Floor begins on the last existing flag in the dry stone threshold.
 for(let k=0;k<flags.rows;k++){
   const a=flags.start+flags.step*k,d=flags.start+flags.step*(k+1)
   const w=width(d)+.04,n=flags.n
   for(let j=0;j<n;j++){
     const c=R(.67,.98)
     arch.box(portal(((j+.5)/n*2-1)*w,-.146,(a+d)/2),[w*2/n-.005,.28,d-a-.006],new T.Color(0xb5ac8d).multiplyScalar(c),gate.angle)
   }
 }
 arch.box(portal(0,-.55,(end+1.56)/2),[13.6,1.03,end-1.56],0x474433,gate.angle)
 entry(arch)
 return arch.put(group)
}
export function hallDoor(group,cached){
 const part=cached||vault(group)
 const l=new T.PointLight(0xffda9e,49,24)
 l.position.set(...portal(0,5.7,17))
 group.add(l)
 const far=new T.PointLight(0xffecc2,112,26)
 far.position.set(...portal(-2.3,5.91,51.41))
 group.add(far)
 return part
}
function envelope(){
 const rings=batch(),base=batch()
 const pt=(a,y,r=1)=>[hall.rx*r*sin(a),y,hall.rz*r*cos(a)]
 for(let k=0;k<180;k++){
   const a=k*tau/180,b=(k+1)*tau/180
   const [x,,z]=pt((a+b)*.5,0),[u,d]=inPortal(x,z)
   if(d>105||abs(u)>8.1){
     const chord=v(...pt(b,0)).sub(v(...pt(a,0)))
     const bearing=-Math.atan2(chord.z,chord.x)
     base.box(pt((a+b)*.5,3.7),[chord.length()+.05,7.6,1.4],0xa8a680,bearing)
     base.box(pt((a+b)*.5,7.6),[chord.length()+.05,.52,2],0xd6cca6,bearing)
   }
 }
 for(let i=0;i<24;i++){
   const a=i*tau/24
   const line=[pt(a,7),pt(a,32),pt(a,hall.wall)]
   for(let j=1;j<=19;j++)line.push(pt(a,hall.wall+(hall.apex-hall.wall)*sin(j*.065),cos(j*.065)))
   rings.tube(line,line.map(()=>.116),0xabccbc,6,49,i,0)
   for(const e of [0,.39,.77]){
      const p=pt(a,hall.wall+(hall.apex-hall.wall)*sin(e),cos(e))
      rings.egg(p,[.462,.387,.41],i%2?0xb6a369:0x829885,a,0)
   }
 }
 for(let a of [0,.39,.77]){
   const line=Array.from({length:97},(_,j)=>pt(tau*j/96,hall.wall+(hall.apex-hall.wall)*sin(a),cos(a)))
   rings.tube(line,line.map(()=>.091),0xc2dcd5,6,96,2,0)
 }
 const pane=batch()
 for(let k=0;k<=20;k++){
   for(let j=0;j<128;j++){
     const a=(k-1)*.071,phi=tau*j/128
     const [x,,z]=pt(phi,7),[u,d]=inPortal(x,z)
     const rim=d<98?7+14*(1-T.MathUtils.smoothstep(abs(u),8,16)):7
     pane.point(pt(phi,k?hall.wall+(hall.apex-hall.wall)*sin(a):rim,k?cos(a):1),0xb1efff)
   }
   if(k)pane.strip(128)
 }
 return [base.geometry(),rings.geometry(),pane.geometry()]
}
export function shell(group,[base,rings,pane]=envelope()){
 const paint={vertexColors:true,side:T.DoubleSide,roughness:.96}
 const wall=mesh(group,base,new T.MeshStandardMaterial(paint))
 // The edge is visible only near the curved return, where the
 // sky catches it. Keep the clear span above the forest luminous.
 const ribs=mesh(group,rings,new T.MeshStandardMaterial({...paint,transparent:true,opacity:.085,depthWrite:false,emissive:0x667c86}),false)
 ribs.material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
       diffuseColor.a*=mix(.249,1.,1.-smoothstep(34.,94.,length(vViewPosition)));
       #include <opaque_fragment>`)
 }
 const glass=mesh(group,pane,new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{hour:{value:0}},
   vertexShader:`varying vec3 point,vn;
     void main(){
       point=position;vn=normal;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`varying vec3 point,vn;uniform float hour,uSkyTime;uniform vec4 uSeason;
     void main(){
       vec3 view=normalize(point-cameraPosition),N=normalize(vn);
       float grazing=1.-abs(dot(view,N));
       vec3 r=reflect(view,N);
       float angle=atan(point.x,point.z);
       float band=.5+.5*sin(27.*angle+point.y*.1);
       float gleam=pow(max(0.,dot(r,normalize(vec3(.54,-.74,-.31)))),24.);
       float strip=smoothstep(.4,.45,band)*(1.-smoothstep(.5,.61,band));
       vec3 tone=mix(vec3(.39,.78,.99),vec3(.94,.59,.36),hour);
       // Rain runs along the outside of the glazing. The garden below
       // stays dry and receives the shifting light of the cloud layer.
       float water=0.;
       if(uSeason.z>.001){
          vec2 q=vec2(angle*49.,point.y*.41);
          float seed=fract(sin(floor(q.x)*11.27)*1417.);
          float bead=fract(q.y+seed*5.+uSkyTime*(.31+.32*seed));
          float trail=abs(fract(q.x)-.531-.07*sin(q.y*2.31));
          water=uSeason.z*smoothstep(.35,.93,seed)*exp(-13.*trail)*pow(1.-bead,2.);
       }
       gl_FragColor=vec4(mix(tone,vec3(1.,.971,.85),gleam),.032+.086*grazing*grazing+gleam*(.15+.163*strip)+.496*water);
       #include <colorspace_fragment>
     }`
 }),false)
 glass.name='skylight'
 glass.renderOrder=-1
 return {wall,glass,ribs}
}
export function sky(scene){
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{hour:{value:0},clock:{value:0}},vertexShader:`
   varying vec3 ray;
   void main(){ray=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
   uniform float hour,clock;
   varying vec3 ray;
   uniform sampler2D field;
   const float persp=1.;
   ${firmament}
   float r(vec2 p){return fract(sin(dot(mod(p,173.),vec2(137.1,67.3)))*17852.7);}
   float vapour(vec2 p){
     vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
     return mix(mix(r(a),r(a+vec2(1,0)),b.x),mix(r(a+vec2(0,1)),r(a+1.),b.x),b.y);
   }
   void main(){
     vec3 d=normalize(ray);
     vec3 day=mix(vec3(.41,.735,.72),vec3(.045,.382,.914),smoothstep(-.14,.68,d.y));
     vec3 dusk=mix(vec3(1.,.52,.182),vec3(.134,.225,.482),smoothstep(.03,.93,d.y));
     float sunset=max(0.,dot(d,normalize(vec3(-.78,.29,.45))));
     dusk+=vec3(.47,.24,.075)*pow(sunset,9.);
     vec3 color=mix(day,dusk,hour);
     vec2 q=d.xz*3.86/max(.145,d.y+.24)+vec2(.0029,-.0011)*clock;
     float f=.65*vapour(q)+.19*vapour(q*2.7)+.11*vapour(q*5.)+.05*vapour(q*13.);
     vec3 cloud=mix(vec3(1.,.992,.887),vec3(1.,.674,.47),hour);
     color=mix(color,cloud,.93*smoothstep(.528,.7,f)*smoothstep(.0,.3,d.y));
     if(uSeason.x+uSeason.y+uBow>.001)color=eveningSky(color,d,max(.0004,length(dFdy(d))),-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z));
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
   }`})
 const sky=mesh(scene,new T.SphereGeometry(1650,36,22),mat,false)
 sky.renderOrder=-2
 return sky
}
