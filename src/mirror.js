import * as T from 'three'
import {springGL} from './jets.js'

// Each pool keeps a view of its own surroundings, including the nearest
// portico, the willow, the crown overhead and the real volume of clouds.
// The probes are captured only on load. Ripples and parallax stay dynamic.
export async function mirrors({stage,mobile,renderer,U,basins,weather,cam,scene,fountains,showDetail}){
 const n=mobile?128:192
 const restore=[U.eye.value,U.cameraFrame.value,U.inspection.value]
 U.px.value.set(1/n,1/n);U.lens.value.set(-1,-1)
 weather.resize(n,n);U.inspection.value=0
 const sparse=new T.PerspectiveCamera(100,1,.1,200)
 sparse.position.set(0,410,0);showDetail(sparse)
 for(let mesh of fountains)mesh.visible=false
 for(let j=0;j<basins.length;j++){
    const water=basins[j]
    const target=new T.WebGLCubeRenderTarget(n,{generateMipmaps:false,minFilter:T.LinearMipmapLinearFilter})
    const probe=new T.CubeCamera(.135,2199,target)
    probe.coordinateSystem=renderer.coordinateSystem
    probe.updateCoordinateSystem()
    probe.position.set(water.x,30.832,water.z)
    probe.updateMatrixWorld(true)
    U.eye.value=probe.position
    for(let side=0;side<6;side++){
       if(side===3)continue // the underside is never sampled by a water surface
       const view=probe.children[side]
       U.cameraFrame.value=view.matrixWorld
       weather.draw()
       target.texture.generateMipmaps=side===5
       renderer.setRenderTarget(target,side)
       renderer.render(scene,view)
    }
    U['pool'+j]={value:target.texture}
    await stage(86+5*(j+1)/basins.length,'映出池边的天空')
 }
 renderer.setRenderTarget(null)
 for(let mesh of fountains)mesh.visible=true
 ;[U.eye.value,U.cameraFrame.value,U.inspection.value]=restore
}

// The texture for the water undulates in world space. Reflections are
// intersected with a local sphere before lookup to avoid a painted-on feel.
export const pondGL=springGL+`
uniform sampler2D shoal;
uniform float touched;
uniform vec2 poolFocus;
uniform samplerCube pool0,pool1,pool2,pool3;
vec3 poolReflection(vec3 ray,vec2 uv,float r){
 vec3 p=vec3(uv.x,-.34,uv.y);
 float b=dot(p,ray),dist=r*1.93+1.2;
 float l=sqrt(max(0.,b*b+dist*dist-dot(p,p)))-b;
 vec3 v=normalize(p+ray*l);
 float lod=.5+1.31*smoothstep(.084,.88,ray.y);
 vec3 reflection;
 if(r>6.)reflection=textureLod(pool0,v,lod).rgb;
 else if(r>5.)reflection=textureLod(pool1,v,lod).rgb;
 else if(r>4.)reflection=textureLod(pool3,v,lod).rgb;
 else reflection=textureLod(pool2,v,lod).rgb;
 return reflection;
}
vec3 poolColor(vec3 p,vec2 uv,float r){
 vec2 q=p.xz;
 vec3 view=normalize(eye-p);
 float d=length(eye-p),edge=r-length(uv);
 float sun=gardenSun(p);
 float high=1.-smoothstep(42.,91.,d);
 float t=tm*.483;
 vec2 shift=vec2(.692*t,.313*t);
 float a=noise(q*vec2(1.214,2.687)-shift);
 float b=noise(q*vec2(2.949,4.333)-vec2(a,.337-t));
 float c=noise(q*vec2(1.793,1.091)+vec2(.43*t+.82*a,.3));
 float flash=noise(q*vec2(4.277,13.51)+vec2(a*2.27-t,b*2.3+t*.73));
 float m=length(uv);
 vec2 outward=uv/max(m,.005);
 vec2 N=vec2(.057*(b-a),.052*(c-a)+.015*(flash-.5));
 float rings=.0,foam=.0,boil=.0;
 if(r<6.){
    float theta=atan(uv.x,uv.y);
    float side=floor(theta/spokes+.5);
    float key=mod(side,9.)*spokes;
    vec2 off=uv-impact(key,r,tm);
    float h=length(off);
    vec2 axis=off/max(.001,h);
    float ray=1.-smoothstep(.286,.947,h/throwRadius(r)*2.141);
    float bump=noise(off*14.-axis*tm*1.992);
    float phase=23.741*h-10.16*tm+.89*a+.61*b+.5*key+1.09*bump;
    float pattern=sin(phase);
    float cut=smoothstep(.004,.164,h);
    N+=axis*(ray*pattern*.076*cut+.114*(bump-.5)*(1.-cut));
    rings=ray*smoothstep(.818,.986,pattern)*cut*(.291+.731*bump);
    float peak=abs(m-throwRadius(r));
    float spread=1.-smoothstep(.107,1.41,peak);
    float wake=sin(peak*16.126-7.53*tm+2.65*a+2.51*flash);
    N+=.01*spread*wake*outward;
    rings+=.23*spread*smoothstep(.799,.936,wake)*flash;
    float froth=noise(off*vec2(38.,31.)+2.83*bump+tm*.67);
    boil=1.-smoothstep(.042,.236,h+.117*(.5-bump)+.069*(.454-froth));
    foam=boil*(.388+.77*froth);
    foam+=.453*(1.-smoothstep(.15,.406,h))*smoothstep(.558,.77,.63*bump+.48*froth);
 }else{
    rings=.041*smoothstep(.688,.982,sin(m*10.03-3.68*tm-a*4.9));
 }
 vec3 wake=wingAir(p);
 float bow=sin(length(p.xz-downwash.xz)*14.26-stroke*.88+1.4*b+2.1*flash);
 N+=wake.xy*.087*bow;
 rings+=wake.z*.927*smoothstep(.507,.976,bow);
 vec3 norm=normalize(vec3(N.x,1.,N.y));
 float rim=1.-clamp(dot(view,norm),0.,1.);
 vec3 refl=reflect(-view,norm);
 refl.y=max(.002,refl.y);
 vec3 reflected=poolReflection(refl,uv,r);
 // Refraction displaces the view of the tiles, independently from the
 // glints. A gentle warp across the stones travels at the pace of the waves.
 float shallows=1.-smoothstep(.192,2.285,edge+.32*a);
 vec3 bent=refract(-view,norm,.752);
 vec2 deepUV=uv+.462*bent.xz/max(.493,-bent.y)-.654*N;
 float mm=length(deepUV);
 vec2 bottom=deepUV*1.72+vec2(sin(1.32*deepUV.y-.451*tm),sin(1.77*deepUV.x+.319*tm))*.056;
 vec2 stone=bottom+vec2(.49*mod(floor(bottom.y),2.),0.);
 vec2 line=abs(fract(stone+.5)-.5);
 float grain=noise(deepUV*14.33);
 float chip=hash(floor(stone));
 float joint=1.-smoothstep(.008,.048+.29*fwidth(mm),min(line.x,line.y)+.017*(grain-.482));
 float field=noise(deepUV*1.131);
 vec3 deep=mix(vec3(.054,.291,.349),vec3(.173,.643,.605),.16+.57*field+.193*c+.105*b);
 deep=mix(deep,vec3(.455,.779,.627),.038+.649*shallows);
 deep*=.896+.17*chip+.061*grain;
 deep*=1.-.107*joint*high;
 vec2 uvC=deepUV*vec2(6.976,7.266)+vec2(a+.86*flash,1.466*b+.378*c);
 float s1=abs(sin(uvC.x+1.91*c+.271*t)+.887*cos(uvC.y+1.27*a-.22*t));
 float s2=abs(sin(uvC.y*1.138+1.426*a-t*.34)+.911*cos(uvC.x*.861-1.056*b+.281*t));
 float caustic=1.-smoothstep(.014,.396,min(s1,s2));
 deep+=vec3(.186,.162,.097)*(.51+.56*flash)*sun*caustic*caustic*high;
 deep*=vec3(.689,.852,.944)+vec3(.447,.27,.105)*sun;
 if(r>6.&&touched>.001){
    vec2 qFish=uv-.229*N;
    vec2 detail=qFish-poolFocus;
    vec4 base=texture2D(shoal,(qFish/14.674+.5)*vec2(.5,1.));
    vec4 closeView=texture2D(shoal,vec2(.5,0.)+(detail/5.188+.5)*vec2(.5,1.));
    float dist=max(abs(detail.x),abs(detail.y));
    vec4 carp=mix(base,closeView,1.-smoothstep(2.,2.548,dist));
    float occlusion=1.-.209*smoothstep(.012,.098,carp.a);
    float body=smoothstep(.249,.64,carp.a);
    vec3 pure=carp.rgb*min(1.442,max(1.,.736/max(.12,carp.a)))+vec3(.104,.094,.083)*caustic*sun;
    deep=mix(deep,mix(deep*occlusion,pure,body),touched);
 }
 float poolRim=.183+.671*pow(rim,3.483);
 if(r<6.){
    float occlusion=1.-smoothstep(1.058,1.647,m);
    deep*=1.-.494*occlusion;
    vec2 u=uv+refl.xz*max(.001,(m-1.014))/max(.021,length(refl.xz));
    float above=refl.y*length(uv-u);
    float extent=1.-.724*smoothstep(.45,.791,above)+.692*smoothstep(1.226,1.716,above);
    float shape=(1.-smoothstep(extent-.09,extent+.211,length(u)))*(1.-smoothstep(1.8,1.98,above));
    reflected=mix(reflected,vec3(.548,.534,.484)*(.77+.51*b),shape);
 }
 vec3 wave=mix(deep,reflected*vec3(.883,.987,1.)+vec3(.046,.087,.164),poolRim);
 float fine=noise(q*vec2(11.,36.91)+vec2(.93*a-1.1*t,2.673*b+.61*t));
 float lightArc=smoothstep(.719,.914,.766*flash+.269*fine)*smoothstep(.589,.892,b+.122*(fine-.5));
 float streak=max(lightArc*1.09,rings*flash*.766);
 float glitter=smoothstep(.527,.956,streak);
 vec3 cream=mix(vec3(.677,.861,.921),vec3(.963,1.037,.982),.37+.63*sun);
 wave=mix(wave,cream,high*(.367*streak+.418*glitter));
 wave+=vec3(.168,.199,.166)*rings+vec3(.179,.207,.154)*boil;
 wave=mix(wave,cream,clamp(foam,0.,1.));
 wave*=.687+.313*smoothstep(.259,.726,edge);
 return wave;
}
`
