import * as T from 'three'
// Distance travelled since passing a lip is the common time coordinate
// of the broken sheet, the slower and faster rivulets and airborne drops.
const vertex=`
attribute vec4 flow;
attribute vec4 jet;
uniform float tm;
varying vec4 data;
varying vec3 pos;
varying vec2 extra;
void main(){
   float u=flow.x,s=flow.y,height=flow.z,seed=flow.w;
   float sub=jet.w;
   vec2 outwards=jet.xy;
   vec2 across=vec2(outwards.y,-outwards.x);
   float elapsed=s*sqrt(height*.204);
   float phase=elapsed-.789*tm;
   float loose=smoothstep(.0,.38,elapsed);
   float width=u-.5;
   float x=width*jet.z;
   float longFall=smoothstep(1.6,4.27,elapsed);
   // Dissolution begins at the edges of the curtain. Ridges pull away
   // from the surface at varying rates, and begin to respond to wind.
   float amp=sin(x*7.8+seed)*.047+.053*cos(x*4.7-.47*seed)+.028*sin(x*16.2);
   float broader=sin(phase*5.7+x*3.46+seed)*.073+.041*sin(x*8.2+phase*13.1);
   float gust=sin(phase*3.41+seed)*.044+sin(phase*8.6+x*2.7)*.059;
   float tide=(amp+broader)*loose*(.662+.372*elapsed);
   float drift=(gust+.065*sin(x*4.6))*loose*(.451+.682*elapsed)+.413*longFall*sin(.49*tm+seed);
   pos=position;
   pos.xz+=outwards*tide+across*(drift-x*.053*min(1.6,elapsed));
   if(sub>.0){
      pos.xz+=loose*(outwards*(.16+.47*elapsed)*cos(seed*4.)+across*(.192+.14*elapsed)*sin(3.4*seed));
   }
   float tw=.006*sin(13.*x+4.*tm+seed);
   pos.y+=tw*(1.-smoothstep(.05,.4,elapsed));
   data=vec4(u,s,height,seed); extra=vec2(elapsed,sub);
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}
`
const mistGL=`
uniform mat4 cameraFrame;
uniform vec2 lens;
// A thin band of colour appears only opposite the actual light, in spray.
// Compute the angle per fragment so it stays continuous across droplets.
vec3 prism(float visibility){
  vec3 look=-normalize(mat3(cameraFrame)*vec3((gl_FragCoord.xy*px*2.-1.)*lens,-1.));
  float c=dot(look,light);
  vec3 u=(vec3(.7418,.7563,.7726)-c)*vec3(57.,69.,63.);
  vec3 diff=exp(-u*u)*vec3(.484,.338,.279);
  return visibility*(diff-.262*vec3(diff.g,diff.b,diff.r));
}
`
const flowing=mistGL+`
varying vec4 data;
varying vec3 pos;
varying vec2 extra;
void main(){
 float u=data.x,t=data.y,height=data.z,seed=data.w;
 float flight=extra.x;
 bool thread=extra.y>.0;
 float splash=height>24.?0.:smoothstep(.897,1.014,t);
 float width=thread?(extra.y-.5)*2.:2.*u-1.;
 float dist=length(eye-pos);
 float detail=1.-smoothstep(32.,101.,dist);
 float curvature=smoothstep(.0,.249,flight);
 float phase=flight-tm*.789;
 float side=noise(vec2(u*8.26+seed,flight*1.438-.39*tm));
 float wave=noise(vec2(u*4.6+seed,phase*1.511));
 float erosion=noise(vec2(u*18.+seed,phase*2.67+1.15*side));
 float mist=noise(vec2(u*42.+.611*side,phase*4.281+seed+wave));
 // Edges curl and stretch downstream. A thread's local coordinate
 // follows its own thin ribbon, so it is also visible from the side.
 float loose=.63*wave+.37*side;
 float breakup=noise(vec2(u*12.68+seed,phase*9.19+mist*.12));
 float tumble=noise(vec2(u*61.5+side*1.424,phase*18.67+erosion*1.097));
 float pores=noise(vec2(u*133.6+seed+side*1.049,phase*35.124+mist*1.693));
 float bend=(side-.5)*(.023+.053*curvature)+.023*(erosion-.5)+.009*(mist-.5)+.029*(breakup-.5)+.008*(tumble-.5);
 float xp=u+bend;
 float front=noise(vec2(10.11*xp+seed,1.78*phase-.126*tm+.49*breakup));
 float folds=noise(vec2(xp*19.3-.481*wave+seed+phase*.031,phase*3.76+.333*side+.167*mist));
 float streaks=noise(vec2(xp*41.41+.523*erosion+seed,phase*6.178));
 float lines=noise(vec2(xp*88.32+mist*.41-.33*wave,phase*9.978));
 float foam=noise(vec2(xp*114.+mist*5.,phase*17.6+3.13*erosion));
 float glint=noise(vec2(xp*213.-wave,phase*14.02+foam*.61));
 float density=(.174*front+.199*folds+.191*streaks+.1*loose+.121*lines+.151*breakup+.064*tumble);
 float v=.54*streaks+.312*lines+.14*glint;
 float chalk=noise(vec2(xp*69.71+1.46*tumble,(flight-.624*tm)*27.404+.98*erosion+.49*mist));
 float nib=noise(vec2(xp*221.63+2.12*chalk,phase*62.137+1.8*breakup));
 float spray=smoothstep(.484,.818,.465*chalk+.274*nib+.296*tumble);
 float inscape=1.-smoothstep(.53,.97,abs(width));
 float mass=smoothstep(.137,.79,density);
 float weak=smoothstep(.87,3.36,flight);
 float trail=smoothstep(.484,.742,v+.123*(erosion-.5));
 float paint=smoothstep(.478,.782,density+.057*trail+.043*wave-.052);
 float veil=mix(.56,.904,mass)*(.806+.194*inscape);
 float source=1.-smoothstep(.05,.21,flight);
 float silver=noise(vec2((xp*8.38+seed)*1.347,phase*11.432+side));
 float sh=castShadow(pos+vec3(.0,.09,.0));
 vec3 cool=mix(vec3(.112,.433,.546),vec3(.458,.803,.868),.83*mass+.17*loose);
 vec3 c=mix(cool,vec3(.754,.931,.96),.35*trail+.367*paint+.107*curvature);
 c=mix(c,vec3(.942,1.,.991),smoothstep(.522,.752,.64*paint+.234*erosion+.246*streaks)*.713);
 c+=vec3(.137,.144,.141)*(smoothstep(.737,.891,lines)+.347*smoothstep(.693,.836,glint))*detail;
 c+=vec3(.061,.071,.086)*(.38*streaks+.62*foam-.5)*detail;
 // At the lip a thin layer catches the colour of the reach above it.
 vec3 over=mix(vec3(.141,.478,.552),vec3(.619,.88,.875),.53*silver+.26*loose+.218*lines);
 over+=.331*smoothstep(.712,.892,.487*silver+.51*mist);
 c=mix(c,over,source*.859);
 float frosty=smoothstep(.483,.839,.414*breakup+.341*pores+.277*tumble);
 c=mix(c,vec3(.916,.968,.986),curvature*.489*frosty*detail);
 c=mix(c,vec3(.812,.953,.975),splash*(.213+.417*foam));
 float eroded=smoothstep(.55,.836, .41*pores+.316*tumble+.289*breakup);
 c*=.967+.088*tumble+.155*(pores-.53)*detail;
 float edge=1.-smoothstep(1.-.168*curvature-.164*weak,1.018,abs(width)+.218*(erosion-.43)*curvature);
 float alpha=mix(veil,.94,source)*mix(.918,1.,edge);
 alpha*=mix(1.,edge,curvature);
 c*=mix(vec3(.647,.787,.897),vec3(1.,1.,.976),.198+.802*sh);
 c+=vec3(.055,.058,.048)*trail*.391;
 alpha*=1.-.374*curvature*detail*eroded;
 float thin=smoothstep(.491,.827, .37*chalk+.42*breakup+.169*nib+.125*tumble);
 alpha*=1.-(.184+.447*splash+.132*weak)*thin*curvature;
 c=mix(c,vec3(.929,.991,.967),.546*spray*detail*curvature);
 c*=.929+.105*chalk;
 float striation=noise(vec2(xp*163.79+side*1.441+phase*.764,phase*13.4+2.619*breakup));
 float silk=smoothstep(.716,.941,.658*striation+.413*glint+.011*chalk);
 float lace=smoothstep(.653,.835,.499*breakup+.32*chalk+.31*streaks);
 float sprayMist=curvature*detail*(.083+.431*splash+.478*weak);
 c+=vec3(.188,.164,.136)*silk*curvature;
 c=mix(c,vec3(.884,.951,.987),.369*lace*curvature);
 alpha*=1.-.21*pow(max(0.,1.-.871*mass),3.)*curvature;
 c+=prism(sprayMist*sh*(.272+.612*foam+.319*silk));

 if(thread){
    c=mix(c,vec3(.944,.999,1.),.39+.16*erosion);
    alpha*=smoothstep(.053,.242,flight)*smoothstep(.267,.716,.268*lines+.311*tumble+.517*breakup+.142*wave-.171)*.804*smoothstep(.18,.566,pores*.339+chalk*.519+wave*.083);
 }
 if(height>24.){
    float gap=clamp((.666-.73*density)*weak*(1.+.67*mist),0.,.916);
    alpha*=(1.-gap)*(1.-smoothstep(.43,.985,t+.15*(.49-front)+.116*(.437-erosion)));
    c=mix(c,vec3(.842,.941,.993),.46*weak);
 }
 if(alpha<.012)discard;
 gl_FragColor=vec4(air(c,pos),clamp(alpha,0.,1.));
}
`


// Water leaving an edge at a nearly horizontal velocity follows a
// parabola. Adjacent ribbons have different initial speeds.
export function cascades({add,scene,geom,shader,paintGL,falls,polar,frame}){
 let val=3141593
 const rand=(lo=0,hi=1)=>{val=(Math.imul(val,1664525)+1013904223)>>>0;return lo+(hi-lo)*(val/4294967296)}
 let sprays=[]
 let speed=1.395
 for(let thin of [false,true]){
    const ps=[],flow=[],jet=[],idx=[]
    for(let [r,a,y,base,w] of falls){
      const high=y-base,h=high>20,sec=Math.sqrt(high*.204)
      const f=frame(polar(r,a,y),a),segments=h?56:41
      let num=thin?(h?18:12):1
      for(let branch=0;branch<num;branch++){
         let o=ps.length/3,n=thin?2:38
         let seed=rand(-39,101)
         let mid=thin?(branch+.59+rand(-.375,.31))/num:.5
         let breadth=thin?rand(.009,.051)*(h?.881:1):1
         let x=thin?rand(.1,3.08):0
         for(let j=0;j<=segments;j++){
            let t=j/segments,e=sec*t
            for(let i=0;i<=n;i++){
               let q=i/n,u=mid+breadth*(q-.5)
               let angle=thin?x+q*.214:0
               let lateral=(mid-.5)*w+breadth*w*(q-.5)*Math.cos(angle)
               let outward=speed*e+breadth*w*(q-.5)*Math.sin(angle)
               let p=f(lateral,-high*t*t,outward)
               ps.push(p.x,p.y,p.z);flow.push(u,t,high,seed)
               jet.push(Math.sin(a),Math.cos(a),w,thin?.002+.996*q:-1)
               let l=o+j*(n+1)+i
               if(i&&j)idx.push(l-n-2,l-n-1,l,l-n-2,l,l-1)
            }
         }
      }
      if(thin)sprays.push({a,f,h,w,sec,high})
    }
    const shape=geom({position:[ps,3],flow:[flow,4],jet:[jet,4]},idx)
    const mat=shader(vertex,paintGL+flowing,{transparent:true,depthWrite:!thin,forceSinglePass:true,
       blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.ZeroFactor})
    add(shape,mat).renderOrder=thin?4:3
 }
 // The smaller grains spray out of the pool along a ballistic arc before
 // settling. Larger ones are slow turbulent puffs of mist, at low opacity.
 const coords=[],kind=[],speeds=[]
 const particle=(p,v,t,size,duration,style)=>{
    coords.push(p.x,p.y,p.z)
    kind.push(t,size,duration,style)
    speeds.push(v.x,v.y,v.z)
 }
 for(let {a,f,h,w,sec,high} of sprays){
    const vec=(x,y,z)=>({x:Math.cos(a)*x+Math.sin(a)*z,y:y,z:Math.cos(a)*z-Math.sin(a)*x})
    const at=speed*sec
    if(!h){
       for(let j=0;j<428;j++){
         const x=rand(-.482,.482)*w
         const d=rand(.137,.936),vy=d*4.9
         const p=f(x,-high+.215,at+rand(-.305,.312))
         const v=vec(rand(-.795,.795)-x*.196,vy,rand(-.973,1.981))
         particle(p,v,rand(),.009+.052*Math.pow(rand(),2.8),d,0)
       }
       for(let j=0;j<172;j++){
          const x=rand(-.45,.45)*w
          const p=f(x,-high+.242,at+rand(-.26,.731))
          const s=rand()
          const v=vec(rand(-.521,.461),.031+.371*s,rand(.116,.822))
          particle(p,v,rand(),rand(.191,.665),rand(.331,1.315),4)
       }
       for(let i=0;i<117;i++){
          const s=rand()
          let p=f(rand(-.456,.456)*w,-high+.179+rand(-.25,.19),at+rand(-.05,.744))
          let v=vec(rand(-1.18,.95),.22+1.65*s,rand(.118,1.393))
          particle(p,v,rand(),rand(.631,1.511),rand(1.15,2.134),1)
       }
    }
    for(let j=0;j<(h?432:260);j++){
       const side=rand()>.406?(rand()>.5?1:-1)*rand(.414,.497):rand(-.4,.4)
       const p=f(w*side,.001,0)
       const v=vec(rand(-.316,.327),0.,speed+rand(-.22,.694))
       const s=rand()
       particle(p,v,rand(),.012+.046*s*s,sec,2)
    }
    if(h){
       for(let j=0;j<74;j++){
          const p=f(w*rand(-.38,.38),0,0)
          particle(p,vec(rand(-.77,.663),0.,speed+rand(-.33,.683)),rand(),rand(1.633,4.737),sec,3)
       }
    }
 }
 const dust=geom({position:[coords,3],style:[kind,4],velocity:[speeds,3]})
 const mist=new T.Points(dust,shader(`
 attribute vec4 style;
 attribute vec3 velocity;
 varying vec4 opacity;
 varying vec3 p;
 uniform float tm;
 uniform vec2 px;
 void main(){
   float life=style.z;
   float kind=style.w;
   float t=fract(style.x+tm*(kind>1.5?.789:.876)/life);
   float h=t*life;
   float size=style.y;
   bool mist=kind==1.||kind>=3.;
   bool drop=kind>1.5;
   p=position;
   float k;
   if(kind==4.){
      p+=velocity*vec3(t,4.*t*(1.-t),t);
      k=sin(t*3.1416)*.75;
      size*=.717+.665*t;
   }else if(kind==1.){
      p+=velocity*t;
      k=sin(3.1416*t)*.196;
      size*=.432+1.087*t;
   }else{
      p+=velocity*h;
      p.y-=4.902*h*h;
      float twirl=sin(h*7.76+style.x*121.)+.76*sin(13.45*h+38.19*style.x);
      p.x+=twirl*(drop?.088:.037)*t;
      k=smoothstep(.0,.18,t)*(1.-smoothstep(drop?.528:.79,1.,t))*.853;
      if(drop){
         k*=smoothstep(.22,.88,h);
         if(kind==3.)k*=.154*smoothstep(1.173,2.87,h);
      }
   }
   vec4 v=viewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;
   float d=-v.z;
   float span=.5*projectionMatrix[1][1]*size/max(.00041,px.y*d);
   float fade=mix(1.,.271,smoothstep(49.,175.,d));
   if(!mist)k*=smoothstep(.23,1.18,span)*fade;
   gl_PointSize=clamp(span,1.,mist?231.:25.);
   if(k<.00051||d<.18)gl_Position.w=-1.;
   opacity=vec4(k,style.x,kind==4.?2.:mist?1.:0.,t);
 }`,paintGL+mistGL+`
 varying vec4 opacity;
 varying vec3 p;
 void main(){
   vec2 g=gl_PointCoord-.5;
   float amp=opacity.x;
   bool mist=opacity.z>.5;
   if(opacity.z>1.5){
      g.y*=1.37;
      float q=noise(g*5.739+opacity.y*184.+opacity.w*2.11);
      float l=noise(g*16.19+opacity.y*443.+q*1.17);
      float r=length(g)+.21*(q-.41)+.142*(l-.398);
      float high=smoothstep(.016,.617,.341-g.y+.297*(q-.5)+.128*(l-.5));
      float roll=(1.-smoothstep(.16,.509,r))*amp;
      if(roll<.026)discard;
      vec3 foam=mix(vec3(.519,.826,.856),vec3(1.,1.,.979),high)*(.887+.163*l);
      gl_FragColor=vec4(air(foam,p),roll);return;
   }
   if(mist){
      g.y*=1.096;
      float n=noise(g*4.+opacity.y*59.+opacity.w);
      float f=noise(g*11.18+n*1.64+opacity.w);
      amp*=pow(1.-smoothstep(.015,.523,length(g)),1.56)*(.18+.71*n+.193*f);
   }else{
      g*=vec2(1.26,.988);
      amp*=1.-smoothstep(.156,.45,length(g));
   }
   if(amp<.002)discard;
   vec3 hue=mist?vec3(.765,.893,.928):vec3(.922,.994,1.);
   float sh=hardShadow(p);
   hue+=prism(mist?sh*1.73:sh);
   gl_FragColor=vec4(air(hue,p),amp);
 }`,{transparent:true,depthWrite:false}))
 mist.renderOrder=5;mist.frustumCulled=false;scene.add(mist)
}
