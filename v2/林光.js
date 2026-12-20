import * as T from 'three'
import {polar,TAU,rng} from './造型.js'

// Depth-bounded integration in world space. The column coordinates match
// the projected sun flecks on the masonry in 绘制.js. A beam can only add
// light in front of the actual visible surface at the current pixel.
export const groveLight=`
uniform vec3 groveEye,groveSun;
uniform vec2 groveCone;
uniform mat4 groveWorld,groveShadow;
uniform sampler2D groveDepth;
uniform float groveTime,groveGain;
vec3 throughLeaves(vec3 col,vec2 ndc,float z,float jitter){
  if(groveGain<.001)return col;
  vec3 ray=mat3(groveWorld)*vec3(ndc*groveCone,-1.);
  float distanceToView=length(ray);
  float t=min(z*distanceToView,31.);
  if(t<.18)return col;
  vec3 dir=ray/distanceToView;
  vec2 slope=groveSun.xz/max(.35,groveSun.y);
  vec2 origin=groveEye.xz-(groveEye.y-48.2)*slope;
  vec2 advance=dir.xz-dir.y*slope;
  vec3 uv0=(groveShadow*vec4(groveEye,1.)).xyz;
  vec3 delta=mat3(groveShadow)*dir;
  float rays=0.,cool=0.;
  float facing=pow(.5+.5*clamp(dot(dir,groveSun),-1.,1.),3.3);
  float samples=quick>.5?10.:DEPTH_STEPS.;
  float ds=t/samples;
  float first=.53+.81*jitter;
  for(int j=0;j<DEPTH_STEPS;j++){
     if(float(j)>=samples)break;
     float along=(float(j)+first)*ds;
     vec3 q=groveEye+dir*along;
     float mask=smoothstep(31.42,33.089,q.y)*(1.-smoothstep(45.17,53.,q.y));
     mask*=1.-smoothstep(23.84,35.,length(q.xz));
     mask*=1.-smoothstep(21.,31.,along);
     vec2 leaf=origin+advance*along;
     vec2 test=(leaf+vec2(2.65,5.3))/vec2(26.1,19.8);
     leaf+=vec2(.062,.028)*sin(groveTime*1.549-.42*q.x)+vec2(.022,.014)*sin(1.32*q.z+groveTime*2.36);
     vec3 pattern=texture2DLodEXT(field,leaf*vec2(.0693,.0715),1.56).rgb;
     vec3 shapes=texture2DLodEXT(field,leaf*vec2(.226,.26),2.17).rgb;
     float spread=length(test)+.62*(pattern.r-.50)+.10*(shapes.r-.50);
     float rim=smoothstep(.30,.98,spread);
     float weight=1.-smoothstep(1.09,1.59,spread);
     float film=.26*pattern.r+.19*pattern.g+.20*shapes.r+.13*shapes.g+.11;
     float gap=smoothstep(.499,.613,film+.027*rim);
     float clear=smoothstep(.514,.712,.57*pattern.r+.31*pattern.g+.12*shapes.r);
     vec3 sh=uv0+delta*along;
     float datum=dot(texture2D(groveDepth,sh.xy),vec4(.99609375,.00389099,.000015198,.0000000596));
     float direct=smoothstep(-.0035,.0022,datum-sh.z);
     float volume=mask*weight;
     float core=mix(gap*gap*.231,.031+1.718*gap,direct)*(.162+1.238*clear);
     rays+=volume*core;
     cool+=mask*(.19+.794*weight)*(.851-.54*gap);
  }
  float strength=1.-exp(-ds*rays*groveGain*(.037+.109*facing));
  float mist=1.-exp(-ds*cool*.0041*groveGain);
  vec3 bounce=mix(vec3(.304,.65,.758),vec3(.658,.794,.689),facing);
  col=mix(col,bounce,mist);
  vec3 gold=mix(vec3(1.127,1.035,.761),vec3(1.143,.717,.359),current.x);
  return col+(gold-col*.79)*min(.313,strength)*(1.-smoothstep(.63,.973,col.g)*.814);
}
`.replaceAll('texture2DLodEXT','textureLod')

// The drifting husks are part of the local sky pass only. Their positions
// and phases are fixed, so a still can be taken at any chosen time.
export function seeds(scene,env){
 const u=rng(423),pos=[],kind=[]
 for(let j=0;j<4793;j++){
    const a=TAU*u(),r=11+23*u(),h=32.16+Math.pow(u(),1.93)*12
    pos.push(...polar(r,a,h).toArray());kind.push(u()*TAU,u(),u())
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('grain',new T.Float32BufferAttribute(kind,3))
 const m=new T.ShaderMaterial({uniforms:{tm:env.uTime,uPx:env.uPx},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`
 uniform float tm,uPx;
 attribute vec3 grain;
 varying float fade,tone;
 void main(){
   float a=grain.x,duration=tm*(.271+grain.y*.354);
   float gust=sin(position.x*.783+.73*tm)*.56+.26*cos(position.z*.47-.82*tm);
   vec3 p=position+vec3(sin(duration+a),.133*sin(.86*duration+a*3.),.741*cos(.56*duration+a*2.));
   p+=vec3(.697,.146,.504)*gust;
   float d=length(cameraPosition-p);
   float size=projectionMatrix[1][1]*(3.81+grain.y*10.)/max(.36,d);
   float life=.52+.472*sin(a*2.+duration*2.47);
   fade=smoothstep(.24,1.33,d)*(1.-smoothstep(7.,24.,d))*smoothstep(.514,1.42,size)*life;
   gl_PointSize=clamp(size,.87,7.11)*uPx/1080.;
   tone=grain.z;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying float fade,tone;
 void main(){
   if(fade<.05)discard;
   vec2 v=gl_PointCoord*2.-1.;
   float field=dot(v,v);
   float alpha=exp(-3.9*field)*.71+.332*(1.-smoothstep(.068,.261,field));
   gl_FragColor=vec4(mix(vec3(.884,1.,.84),vec3(1.,.87,.356),tone),alpha*fade*.487);
 }`})
 const points=new T.Points(g,m)
 points.name='树隙浮尘';points.renderOrder=8;scene.add(points)
 return points
}
