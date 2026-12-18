import * as T from 'three'
import {breezeGL} from './meadow.js'

// Project through the foliage onto a receiver at paving height. R contains
// sunlight reaching the paving, G the fraction of sky with foliage in front,
// B a spill mask for the fountains. A is direct transmission before meeting
// opaque wood/stone, so the shafts can meet both high and low receivers.
export const leafFilmGL=`
#ifndef TALL_LEAVES
#define TALL_LEAVES
uniform sampler2D filteredSun;
vec2 projectToLawn(vec3 p){return p.xz-(p.y-30.15)*light.xz/light.y;}
float shafts(vec3 p){
 vec2 uv=projectToLawn(p)/104.+.5;
 if(any(greaterThan(abs(uv-.5),vec2(.5))))return .35;
 return textureLod(filteredSun,uv,.16).a;
}
float leafRay(vec3 p,float height){
 float covered=smoothstep(.16,2.41,height);
 if(p.y<23.||p.y>58.)return mix(1.,.249,covered);
 vec2 uv=projectToLawn(p)/104.+.5;
 float fine=1.-smoothstep(.443,.499,max(abs(uv.x-.5),abs(uv.y-.5)));
 fine*=smoothstep(23.,29.8,p.y)*(1.-smoothstep(47.,58.,p.y));
 if(fine<.005)return mix(1.,.249,covered);
 vec4 film=textureLod(filteredSun,uv,.44);
 // The raster depth of a distant branch can be several centimetres per
 // sample. Use filtered solid angle on paths, façades and low trunks.
 float penumbra=1.-smoothstep(33.15,39.317,p.y);
 covered=mix(covered,film.g,penumbra*fine);
 return mix(1.,mix(.249,film.a,fine),covered);
}
#endif
`
const vertex=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const openings=`
// The image of the sun through a pinhole in the crown approaches a
// small ellipse. Loose groups of gaps merge into larger pools of light.
float pinholes(vec2 x,float rate){
 vec2 f=fract(x),cell=floor(x);
 float sum=0.;
 for(int j=-1;j<=1;++j)for(int i=-1;i<=1;++i){
   vec2 k=vec2(i,j);
   vec2 n=cell+k;
   float h=hash(n+vec2(33.54,7.71));
   if(h>rate)continue;
   vec2 o=vec2(hash(n+4.132),hash(n-15.783))*.976+.012;
   vec2 r=f-k-o;
   float a=hash(n+vec2(.931,5.48));
   float sz=.101+.208*a;
   sum=max(sum,(1.-smoothstep(sz*.5,sz+.096,length(r)))*(.48+.49*h/rate));
 }
 return sum;
}
float flecks(vec2 pt){
 vec2 q=pt*mat2(.757,-.202,.124,.985);
 q+=.166*vec2(noise(q*1.32),noise(q*1.53+7.9));
 float glade=noise(q*.182+vec2(1.55,-1.9));
 float branch=noise(q*.426*.9-2.);
 float cluster=noise(q*.916+3.17);
 float lace=noise(q*2.87+.314);
 float edge=noise(q*6.14);
 float a=.344*glade+.298*branch+.18*cluster+.122*lace+.056*edge;
 float open=pinholes(q*1.371,.824);
 float dust=pinholes(q*2.63,.569);
 return clamp(a*.913+.17*max(open,dust*.96)+.053*(edge-.42),0.,1.);
}
`
export function penumbra({renderer,shader,add,U,paintGL,basins}){
 const pass=new T.Scene()
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const quad=new T.PlaneGeometry(2,2)
 const gather=shader(vertex,paintGL+openings+`
 varying vec2 v;
 void main(){
    vec2 pt=(v-.5)*104.;
    vec3 p=vec3(pt.x,30.214,pt.y);
    vec3 q=(sunMatrix*vec4(p,1.)).xyz*.5+.5;
    float f=0.,g=0.;
    for(int k=0;k<32;k++){
      float j=float(k)+.5;
      vec2 o=vec2(cos(2.39996*j),sin(2.39996*j))*sqrt(j/32.)/288.;
      float d=(q.z-texture2D(shade,q.xy+.159*o).x)*389.;
      float l=(q.z-texture2D(leafDepth,q.xy+.512*o).x)*389.;
      f+=smoothstep(.072,.25,d);
      g+=smoothstep(.025,.73,l);
    }
    float n=flecks(pt);
    float depth=100.;
    ${basins.map(b=>"depth=min(depth,length(pt-vec2("+b.x.toFixed(3)+","+b.z.toFixed(3)+"))-"+b.r.toFixed(3)+");").join('\n')}
    float wet=1.-smoothstep(.2,5.24,depth+.864*(n-.51));
    gl_FragColor=vec4(1.-f/32.,g/32.,wet,n);
 }`)
 const screen=add(quad,gather,pass)
 const paper=new T.WebGLRenderTarget(1600,1600,{depthBuffer:false})
 renderer.setRenderTarget(paper);renderer.render(pass,camera);renderer.setRenderTarget(null)
 gather.dispose()
 U.stencilSun={value:paper.texture}
 const draw=shader(vertex,breezeGL+`
 varying vec2 v;
 uniform float tm;
 uniform sampler2D stencilSun;
 void main(){
    vec4 cover=texture2D(stencilSun,v);
    vec2 x=(v-.5)*104.;
    float wave=breath(x,tm+.65);
    float phase=tm*1.117-dot(x,vec2(.349,.476));
    vec2 billow=vec2(sin(phase-.516*x.x),cos(.489*x.y-.736*tm));
    vec2 drift=vec2(.465,.367)*wave+billow*(.067+.072*wave);
    float a=texture2D(stencilSun,v-drift/104.).a;
    float b=texture2D(stencilSun,v+(.411*drift+vec2(.263,-.311))/104.).a;
    float lace=.79*a+.21*b+.021*sin(phase*1.76+.494*x.x)+.014*billow.y;
    float hole=.76*smoothstep(.498,.595,lace)+.24*smoothstep(.534,.611,a);
    float dapple=.038+.073*lace+.897*hole;
    float f=texture2D(stencilSun,v-drift*.00232).g;
    float leaf=mix(cover.g,f,.632);
    float incident=cover.r*mix(1.,dapple,leaf);
    gl_FragColor=vec4(incident,leaf,cover.b,dapple);
 }`)
 screen.material=draw
 const film=new T.WebGLRenderTarget(1024,1024,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 U.filteredSun={value:film.texture}
 let previous=-20
 function update(){
   let now=U.tm.value,d=U.eye.value.length()
   // Inter-frame motion below a tenth pixel at the city overview.
   if(now-previous<(d>96?.081:d>72?.031:.0001))return
   previous=now
   renderer.setRenderTarget(film)
   renderer.render(pass,camera)
   renderer.setRenderTarget(null)
 }
 update()
 return update
}
