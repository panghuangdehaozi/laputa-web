import * as T from 'three'
import {breezeGL} from './meadow.js'
// Integrate against real scene depth, with light and occlusion in the same
// column as the dapple seen on the ground. Haze is thinner over open lawn.
export const groveLightGL=`
uniform sampler2D filteredSun;
vec3 groveLight(vec3 col,vec3 ray,float z,float jitter){
  float island=1.-smoothstep(51.,78.,length(eye.xz));
  island*=smoothstep(20.,29.4,eye.y)*(1.-smoothstep(53.,65.,eye.y));
  if(island<.004)return col;
  float d=length(ray),t=min(z*d,54.);
  vec3 dir=ray/d;
  if(t<.28||max(eye.y,eye.y+dir.y*t)<30.18)return col;
  vec2 slope=light.xz/light.y;
  vec2 orig=eye.xz-(eye.y-30.15)*slope;
  vec2 advance=dir.xz-dir.y*slope;
  float rays=0.,cool=0.;
  float first=.31+.38*jitter;
  float ds=t/27.;
  float facing=pow(.5+.5*clamp(dot(dir,light),-1.,1.),4.);
  float mip=clamp(1.95+.83*log2(.19+.829*ds*length(advance)),1.52,2.64);
  for(int i=0;i<27;i++){
    float u=(first+float(i))*ds;
    vec3 q=eye+dir*u;
    float mask=smoothstep(30.145,32.33,q.y)*(1.-smoothstep(49.,58.,q.y));
    mask*=1.-smoothstep(29.,48.,length(q.xz));
    vec2 uv=(orig+advance*u)/104.+.5;
    mask*=1.-smoothstep(.433,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
    vec4 sun=textureLod(filteredSun,uv,mip);
    float leaf=smoothstep(.072,.812,sun.g);
    float gap=smoothstep(.158,.923,sun.r);
    float plume=mask*(1.-smoothstep(39.,54.,u));
    float core=gap*(.22+.78*gap);
    rays+=plume*core*(.039+1.408*leaf);
    cool+=plume*(.37+.79*leaf)*(1.-.51*gap);
  }
  float intensity=1.-exp(-ds*rays*island*(.0196+.062*facing));
  float mist=1.-exp(-ds*cool*.00445*island);
  // Blue light from the sky at the underside of the crown.
  vec3 sky=mix(vec3(.304,.64,.752),vec3(.597,.811,.781),facing);
  col=mix(col,sky,mist);
  vec3 gold=mix(vec3(1.14,.961,.557),vec3(1.124,1.066,.792),facing);
  return col+(gold-col*.797)*min(.334,intensity)*(1.-smoothstep(.53,.94,col.g)*.814);
}
`

// Seed husks and tree pollen are small in real units. They appear as points
// only where they cross a beam. The same wind field drives the leaf sprays.
export function pollen({scene,U,geom,shader,paintGL}){
  let seed=423
  const u=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  let pos=[],kind=[]
  for(let j=0;j<5132;j++){
    const a=Math.PI*2*u(),r=9+36*u(),h=30.37+Math.pow(u(),1.81)*14
    pos.push(Math.cos(a)*r,h,Math.sin(a)*r)
    kind.push(u()*6.283,u(),u())
  }
  const mesh=geom({position:[pos,3],grain:[kind,3]})
  const vs=breezeGL+`
  uniform float tm;
  uniform vec3 eye;
  attribute vec3 grain;
  varying float fade,tone;
  varying vec3 p;
  void main(){
     float a=grain.x;
     float t=tm*(.271+grain.y*.354);
     float gust=breath(position.xz,tm);
     p=position+vec3(sin(t+a),.345*sin(.86*t+a*3.),.741*cos(.56*t+a*2.));
     p+=vec3(.697,.146,.504)*gust;
     float d=distance(eye,p);
     float aSize=projectionMatrix[1][1]*(6.14+grain.y*19.)/max(.44,d);
     float life=.528+.469*sin(a*2.+t*2.47);
     fade=smoothstep(.39,1.41,d)*(1.-smoothstep(12.,34.,d))*smoothstep(.511,1.42,aSize)*life;
     gl_PointSize=clamp(aSize*1.32,1.,11.);
     tone=grain.z;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`
  const fs=paintGL+`
   varying float fade,tone;
   varying vec3 p;
   void main(){
      if(fade<.05)discard;
      float sun=castShadow(p);
      float visible=.083+sun*.714;
      vec2 v=gl_PointCoord*2.-1.;
      float field=dot(v,v);
      float opac=exp(-3.4*field)*.68+.38*(1.-smoothstep(.038,.236,field));
      gl_FragColor=vec4(mix(vec3(.884,1.,.84),vec3(1.,.87,.356),tone),opac*fade*visible);
   }`
  const m=shader(vs,fs,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const motes=new T.Points(mesh,m)
  motes.renderOrder=3
  scene.add(motes)
}
