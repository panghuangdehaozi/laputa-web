import {whitewater,surfPaint} from './涌沫.js'
import * as T from 'three'
import {D,rng,polar,PI,TAU,sin,cos,max,min,lerp,v} from './造型.js'
import {falls} from './水渠.js'
import {colored} from './彩绘.js'

// Tear the main sheet into ribbons. The vertical fall is quadratic in time
// water follows the head of the sheet until spray separates.
export function waterMeshes(root){
 const B=colored('rivers','悬泉 · 跌水和分流')
 const R=rng(1084421)
 for(let [i,{ci,angle:a,y,lo,w,level,r,reach,dx}] of falls.entries()){
    const height=y-lo,base=polar(r,a,y),side=polar(1,a+PI/2,0),out=polar(1,a,0)
    const stream=level===2
    for(let k=-1;k<(stream?24:19);k++){
       const core=k<0,thin=k>0,id=thin?'filaments':'cascade'
       const mid=thin?R(-.507,.507):0,rad=thin?R(.013,.063):core?.863:1
       const phase=R(0,TAU),speed=core?.834:k===0?1:R(.793,1.169)
       const wheel=ci===0&&level===1
       const m=thin?3:58,count=wheel?57:stream?53:38
       const tip=thin?(stream?R(.682,1):1):1
       for(let j=0;j<=count;j++){
          const t=(wheel&&j>=35?(35+(j-35)*3/22)/38:j/count)*tip
          // Draw in towards the spine as the sheet leaves the stone spout.
          // The exposed threads carry on outwards past the torn edges.
          const taper=thin?1+.086*t*t:
             1.-(stream?.198:.151)*(1.-Math.exp(-t*5.4))+.086*t*t+.016*t*sin(phase+t*8.4)
          for(let s=0;s<=m;s++){
             const q=s/m,u=(q-.5)*rad
             const stripe=(mid+u)*w
             const d=t**.87*(core?.052:.079)*(1+.613*t)
             // Keep each layer ordered across the span of the lip. The old lateral
             // oscillation folded adjacent columns back over each other. Close
             // oblique views then exposed triangles in the alpha blend.
             const p=base.clone().addScaledVector(out,t*reach*speed-.005-(core?.047:0)+.056*t*t*sin(9.*stripe+1.824*t))
             const wave=sin(3.88*stripe+phase+t*3.6)+.167*sin(stripe*8.3+.17+phase+t*9.21)
             p.addScaledVector(side,dx+stripe*taper+d*(.29*wave+.51*sin(3.16*stripe+phase)))
             p.addScaledVector(out,d*wave*.754+(thin?.46*u+.116*t*sin(13*mid+phase):0))
             // The sheets separate as they accelerate. A crosswind moves
             // the spray further than the dense trunk of the fall.
             if(stream){
                const loose=t*t*(thin?1.277:1)
                const shift=(ci===1?-1:1)*loose*(.279+.68*t)
                p.addScaledVector(side,shift+loose*(speed-1.)*(.48+1.33*t))
                p.addScaledVector(out,.07*loose*wave)
             }
             p.y+=-.004-height*t*t-(core?.036*(1-t):0)
             if(wheel){
                // Guide the overshot flow over the backs of the paddles.
                // Water on the open side of the sluice plunges straight.
                const radius=p.dot(out),across=p.dot(side)+.484
                const dy=p.y-13.524
                const lane=1-T.MathUtils.smoothstep(Math.abs(across),.357,.576)
                const wheelEdge=43.387-Math.sqrt(max(0,.671**2-dy*dy))
                const depth=max(0,radius-wheelEdge+.006+.023*wave)
                p.addScaledVector(out,-depth*lane)
             }
             const norm=out.clone().multiplyScalar(t*height*2.71).add(v(0,reach,0)).normalize()
             const g=.19*(.5+.5*sin(stripe*41+phase+t*11))+.23*(.5+.5*cos(17*stripe+t*4.87))+.381*t
             const color=thin?[.631,.902,.914]:[.068+.62*g,.425+.48*g,.542+.427*g]
             // UV islands are indexed by the fall. A repeating wash is also
             // embedded for standard viewers that don't run the flow shader.
             const z=B.vert(id,p,norm,color,[q,i*2+t])
             if(s&&j){
                B.tri(id,z-m-2,z,z-m-1);B.tri(id,z-m-2,z-1,z)
             }
          }
       }
    }
 }
 B.commit(root)
 for(const o of root.children)if(o.userData.source==='rivers')o.geometry.computeVertexNormals()
 whitewater(root)
}
// The first edition's layered waterfall paint is parameterised in local
// flow coordinates so the same brushwork fits different heights and widths.
const flowing=`
 varying vec3 pos,waterNormal;
 varying vec2 uv0;
 uniform sampler2D uField;
 uniform vec3 uSun;
 uniform float uHour,tm,threads,uNoPaint;
 float mistNoise(vec2 st){return clamp(.498+(texture2D(uField,st*.0531).g-.496)*1.48,.0,1.);}
 void main(){
 float index=floor(uv0.y*.5),t=uv0.y-2.*index;
 float u=uv0.x,seed=31.86*sin(74.11*index+1.38);
 float abyss=1.-step(.38,abs(index-2.)*abs(index-6.)*abs(index-7.)*abs(index-9.));
 bool thread=threads>.5;
 float flight=t*mix(2.113,5.36,abyss);
 float splash=abyss>.5?0.:smoothstep(.897,1.014,t);
 float width=2.*u-1.;
 float dist=length(cameraPosition-pos);
 float detail=1.-smoothstep(32.,101.,dist);
 float curvature=smoothstep(.0,.249,flight);
 float phase=flight-tm*.789;
 float side=mistNoise(vec2(u*8.26+seed,flight*1.438-.39*tm));
 float wave=mistNoise(vec2(u*4.6+seed,phase*1.511));
 float erosion=mistNoise(vec2(u*18.+seed,phase*2.67+1.15*side));
 float mist=mistNoise(vec2(u*42.+.611*side,phase*4.281+seed+wave));
 // Edges curl and stretch downstream. A thread's local coordinate
 // follows its own thin ribbon, so it is also visible from the side.
 float loose=.63*wave+.37*side;
 float breakup=mistNoise(vec2(u*12.68+seed,phase*9.19+mist*.12));
 float tumble=mistNoise(vec2(u*61.5+side*1.424,phase*18.67+erosion*1.097));
 float pores=mistNoise(vec2(u*133.6+seed+side*1.049,phase*35.124+mist*1.693));
 float bend=(side-.5)*(.023+.053*curvature)+.023*(erosion-.5)+.009*(mist-.5)+.029*(breakup-.5)+.008*(tumble-.5);
 float drift=sin(1.44*phase+seed)*.019+sin(4.13*phase+3.57*loose)*.0066;
 float xp=u+bend+curvature*drift;
 float curl=mistNoise(vec2(xp*5.061-.484*erosion+seed,phase*8.03));
 xp+=(curl-.416)*.041*curvature;
 float front=mistNoise(vec2(10.11*xp+seed,1.78*phase-.126*tm+.49*breakup));
 float folds=mistNoise(vec2(xp*19.3-.481*wave+seed+phase*.031,phase*3.76+.333*side+.167*mist));
 float streaks=mistNoise(vec2(xp*41.41+.523*erosion+seed,phase*6.178));
 float lines=mistNoise(vec2(xp*88.32+mist*.41-.33*wave,phase*9.978));
 float foam=mistNoise(vec2(xp*114.+mist*5.,phase*17.6+3.13*erosion));
 float glint=mistNoise(vec2(xp*213.-wave,phase*14.02+foam*.61));
 float density=(.174*front+.199*folds+.191*streaks+.1*loose+.121*lines+.151*breakup+.064*tumble);
 float v=.54*streaks+.312*lines+.14*glint;
 float chalk=mistNoise(vec2(xp*69.71+1.46*tumble,(flight-.624*tm)*27.404+.98*erosion+.49*mist));
 float nib=mistNoise(vec2(xp*221.63+2.12*chalk,phase*62.137+1.8*breakup));
 float spray=smoothstep(.484,.818,.465*chalk+.274*nib+.296*tumble);
 float inscape=1.-smoothstep(.53,.97,abs(width));
 float mass=smoothstep(.137,.79,density);
 float weak=smoothstep(1.1,4.93,flight);
 float trail=smoothstep(.484,.742,v+.123*(erosion-.5));
 float paint=smoothstep(.478,.782,density+.057*trail+.043*wave-.052);
 float veil=mix(.56,.904,mass)*(.806+.194*inscape);
 float source=1.-smoothstep(.05,.21,flight);
 float silver=mistNoise(vec2((xp*8.38+seed)*1.347,phase*11.432+side));
 float sh=.23+.77*smoothstep(-.69,.478,dot(normalize(pos.xz),uSun.xz));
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
 float striation=mistNoise(vec2(xp*163.79+side*1.441+phase*.764,phase*13.4+2.619*breakup));
 float silk=smoothstep(.716,.941,.658*striation+.413*glint+.011*chalk);
 float lace=smoothstep(.653,.835,.499*breakup+.32*chalk+.31*streaks);
 float sprayMist=curvature*detail*(.083+.431*splash+.478*weak);
 c+=vec3(.188,.164,.136)*silk*curvature;
 c=mix(c,vec3(.884,.951,.987),.369*lace*curvature);
 alpha*=1.-.21*pow(max(0.,1.-.871*mass),3.)*curvature;
 c+=sprayMist*sh*vec3(.026,.038,.051);

 if(thread){
    c=mix(c,vec3(.944,.999,1.),.39+.16*erosion);
    alpha*=smoothstep(.053,.242,flight)*smoothstep(.267,.716,.268*lines+.311*tumble+.517*breakup+.142*wave-.171)*.804*smoothstep(.18,.566,pores*.339+chalk*.519+wave*.083);
 }
 if(abyss>.5){
    float gap=clamp((.666-.73*density)*weak*(1.+.67*mist),0.,.916);
    alpha*=(1.-gap)*(1.-smoothstep(.571,.993,t+.18*(.49-front)+.094*(.458-erosion)));
    c=mix(c,vec3(.842,.941,.993),.46*weak);
 }
 if(!thread){
    // A darker trough is broken up by aerated white ribs on the near
    // surface. The backing sheet stays visible between the ribs.
    float hollow=smoothstep(.436,.659,density+.051*(curl-.43));
    float ridge=smoothstep(.529,.712,.17*erosion+.18*side+.217*curl+.24*streaks+.193*breakup);
    float splinter=smoothstep(.586,.692,.352*lines+.364*glint+.284*tumble);
    float lip=1.-smoothstep(.033,.893,flight);
    vec3 jade=mix(vec3(.086,.364,.457),vec3(.163,.511,.625),sh);
    vec3 sunlight=mix(vec3(.633,.864,.91),vec3(.961,.994,.956),sh);
    vec3 veilTint=mix(jade,sunlight,.192+.48*hollow+.261*ridge+.058*lip);
    float tall=curvature*(1.-.667*weak);
    c=mix(c,veilTint,.681*tall);
    c=mix(c,sunlight,(.44*ridge+.317*silk+.233*lace+.193*splinter)*tall);
    c+=vec3(.086,.065,.028)*splinter*tall;
    c=mix(c,sunlight,splash*(.354+.35*spray));
    float roil=mistNoise(vec2(xp*26.38+3.47*side,phase*45.4+wave*2.319));
    float plume=mistNoise(vec2(xp*9.14+1.112*tumble+seed,phase*22.4+loose*3.16));
    float spread=smoothstep(.426,.691,.15*lines+.32*chalk+.25*plume+.28*roil);
    float stem=mistNoise(vec2(xp*8.82+1.05*loose+seed,phase*3.74+1.77*curl));
    float streak=smoothstep(.393,.621,.573*stem+.247*plume+.18*folds);
    float bottom=(1.-abyss)*smoothstep(.814,1.,t);
    float lock=(1.-abyss)*tall*inscape;
    c*=vec3(.721,.881,.883)+vec3(.252,.095,.102)*pow(streak,1.4);
    c=mix(c,vec3(.934,.992,.977),tall*spread*(.386+.365*streak)+.391*bottom);
    c+=vec3(.125,.081,.066)*smoothstep(.611,.77,roil*.393+chalk*.32+plume*.287)*curvature;
    c=mix(c,sunlight,.112*streak*curvature);
    alpha=alpha*mix(1.073,.952,abyss)+(.134*ridge+.088*spread)*edge*tall;
    alpha=mix(alpha,.966,lock*.68+.167*bottom);
    float boil=smoothstep(.966,.999,t+.019*(roil-.51)+.017*(streak-.5));
    alpha*=1.-(1.-abyss)*boil*.641;
 }
 c=mix(c,vec3(.846,.974,.943),.252*paint+.046*curvature);
 if(abyss>.5)alpha*=1.-smoothstep(.937,.999,t);
 if(uNoPaint>.5){c=vec3(.77,.819,.84);alpha*=.79;}
 c=mix(c,c*vec3(1.105,.976,1.)+vec3(.097,.014,.03),.67*uHour);
 float lightAngle=abs(dot(normalize(cameraPosition-pos),normalize(waterNormal)));
 if(!thread){
    float grazing=smoothstep(.003,.38,lightAngle);
    alpha*=mix(.113,.996,grazing);
    alpha*=1.-smoothstep(.936,1.,abs(width));
    float spun=smoothstep(.441,.686,.41*streaks+.314*front+.276*curl);
    c*=vec3(.897,.936,.96)+.123*spun+.051*spray;
 }
 if(!thread&&uNoPaint<.5){
    // A few dark, slow lanes of water remain visible under the aerated
    // striae. The clear streaks open up near the inside of the fall.
    float roll=mistNoise(vec2(5.83*xp+seed+.288*folds,phase*2.79));
    float seams=mistNoise(vec2(31.24*xp+seed+.872*side,phase*5.93+.162*roll));
    float inner=smoothstep(.186,.683,.528*roll+.264*seams+.209*lines);
    float lap=smoothstep(.39,.71,.454*front+.269*pores+.277*seams);
    float spindrift=smoothstep(.488,.765,.36*chalk+.365*breakup+.275*foam);
    vec3 clear=mix(vec3(.049,.342,.432),vec3(.297,.744,.811),.81*inner+.173*sh);
    vec3 white=mix(vec3(.763,.929,.962),vec3(.969,.989,.957),sh);
    float through=.767-.661*inner+.143*seams;
    c=mix(c,clear,through*curvature*(.86-.313*abyss));
    c=mix(c,white,clamp(.431*spindrift+.263*lap*spray+.265*trail*inner,.0,.96));
    float impact=(1.-abyss)*smoothstep(.847,1.024,t+.058*(chalk-.48)+.11*(wave-.5));
    c=mix(c,mix(vec3(.197,.531,.642),vec3(.842,.949,.927),.481+.438*lap),impact*.693);
    c*=mix(vec3(1.),vec3(.871,.921,.948)+.143*seams,curvature*detail);
    alpha=mix(alpha,1.,.879*(1.-abyss)*inscape*(1.-impact*.93)*smoothstep(.042,.35,lightAngle));
    alpha*=1.-smoothstep(.887,1.024,abs(width)+.11*(pores-.47))*curvature;
 }
 if(alpha<(thread?.014:.052))discard;
 gl_FragColor=vec4(c,clamp(alpha,0.,1.));
 }`
const flowingVertex=`
 varying vec2 uv0;
 varying vec3 pos,waterNormal;
 uniform float tm;
 void main(){
    uv0=uv;
    float t=mod(uv.y,2.);
    pos=position;
    waterNormal=normal;
    vec2 outwards=normalize(pos.xz);
    float k=sin(4.73*t+8.6*uv.x-2.137*tm)+.38*cos(24.*uv.x-4.65*tm+11.7*t);
    k+=.417*sin(17.19*t+11.126*uv.x-4.12*tm);
    float swell=.56*sin(4.73*t+3.44*uv.x-2.137*tm)+.35*cos(6.94*uv.x-2.25*tm+4.37*t);
    pos.xz+=outwards*(.037*swell+.021*k)*t+(.011*k+.016*sin(tm+uv.x*5.17))*t*vec2(outwards.y,-outwards.x);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
 }`
export function streamPaint(scene,object,TEX,env){
 surfPaint(object,env,TEX)
 for(const o of object.children){
    if(o.userData.source!=='rivers')continue
    const thread=o.userData.surface==='filaments'
    const newMat=new T.ShaderMaterial({
       vertexShader:flowingVertex,fragmentShader:flowing,uniforms:{tm:env.uTime,uField:{value:TEX.field},
       uSun:env.uSun,uHour:env.uHour,uNoPaint:env.uNoPaint,threads:{value:thread?1:0}},
       // The continuous sheet owns its depth. Otherwise the outline of a
       // stone behind it darkens the spray during the occlusion pass.
       transparent:true,forceSinglePass:true,side:T.DoubleSide,depthWrite:!thread})
    o.material.dispose();o.material=newMat;o.renderOrder=thread?6:4;o.castShadow=false
 }
 const pos=[],data=[],vel=[]
 const R=rng(913881)
 for(const {ci,angle:a,y,lo,w,level,r,reach,dx} of falls){
    const dist=y-lo
    const at=(u,h,z)=>polar(z,a,h).add(polar(u+dx,a+PI/2,0))
    // Mist veils, pearls along the drop and a crown of spray at the foot.
    for(let i=0;i<684;i++){
       let x=R(-.494,.494)*w,foot=level!==2&&i<541
       let t=R(.021,1),h=foot?lo+.061:y-t*t*dist
       let z=foot?r+reach+R(-.137,.197):r+(reach+R(-.32,.32))*t
       let p=at(x,h,z)
       let radius=i%5===0?R(.129,.491):R(.0021,.0134)
       let type=foot?1:0
       if(level===2){
          const wind=ci===1?-1:1
          p=at(x+wind*t*t*(.27+.665*t),h,z)
          if(i<176){
             const u=R(.514,1),b=.23+1.52*u*u
             p=at(x*(.331+1.36*u)+wind*b*R(.33,1.012),y-dist*u*u,r+reach*u+R(-.741,.94))
             radius=R(.348,1.93)*b;type=2
          }else if(t>.8&&i%7===1){
             p.y+=.23
             radius=R(.38,.757)
          }
       }
       pos.push(...p.toArray())
       const velocity=polar(R(.073,.611),a,R(.09,1.178)).add(polar(R(-.192,.187),a+PI/2,0))
       vel.push(...velocity.toArray())
       data.push(radius,R(),type,R(.369,1.09))
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('spray',new T.Float32BufferAttribute(data,4))
 g.setAttribute('velocity',new T.Float32BufferAttribute(vel,3))
 const mat=new T.ShaderMaterial({uniforms:{tm:env.uTime,pixels:env.uPx,tex:{value:TEX.field},hour:env.uHour},
 vertexShader:`
    attribute vec4 spray;
    attribute vec3 velocity;
    uniform float tm,pixels;
    varying vec4 puff;
    void main(){
       float t=fract(spray.y+tm*spray.w);
       float mist=step(.119,spray.x),cloud=step(1.5,spray.z);
       vec3 p=position+velocity*t;
       if(spray.z<.5)p.y-=t*(1.8+spray.w);
       else if(spray.z<1.5)p.y-=1.214*t*t;
       else p+=vec3(.42*t,.3*t,.18*t);
       vec4 h=projectionMatrix*modelViewMatrix*vec4(p,1.);
       float size=pixels*spray.x*projectionMatrix[1][1]/h.w;
       gl_PointSize=clamp(size,.67,321.);
       gl_Position=h;
       puff=vec4(spray.y,mist,cloud,sin(3.14159*t)*smoothstep(.0,1.12,size));
    }`,
 fragmentShader:`
    varying vec4 puff;
    uniform sampler2D tex;
    uniform float hour;
    void main(){
       vec2 p=gl_PointCoord-.5;
       float r=length(p);
       vec3 paint=texture2D(tex,p*.169+puff.x).rgb;
       float cover=1.-smoothstep(.019,.49,r+.226*(paint.g-.5)+.051*(paint.r-.5));
       float alpha=puff.w*mix(.813,.055,puff.y)*mix(1.,.714,puff.z)*cover;
       if(alpha<.001)discard;
       vec3 cool=mix(vec3(.773,.932,.989),vec3(.973,.991,.934),paint.g);
       gl_FragColor=vec4(mix(cool,vec3(.939,.807,.792),hour),alpha);
    }`,depthWrite:false,transparent:true})
 const mist=new T.Points(g,mat);mist.renderOrder=8;scene.add(mist)
 return mist
}
