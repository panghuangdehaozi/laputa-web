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
       const mid=thin?R(-.507,.507):0,rad=thin?R(.011,.036):core?.863:1
       const phase=R(0,TAU),speed=core?.799:k===0?1:R(.731,1.293)
       const wheel=ci===0&&level===1
       const m=thin?3:76,count=wheel?57:stream?58:48
       const tip=thin?(stream?R(.682,1):1):1
       for(let j=0;j<=count;j++){
          const t=(wheel&&j>=35?(35+(j-35)*3/22)/38:j/count)*tip
          // Draw in towards the spine as the sheet leaves the stone spout.
          // The exposed threads carry on outwards past the torn edges.
          const taper=thin?1+.176*t*t:
             1.-(stream?.227:.209)*(1.-Math.exp(-t*5.4))+.142*t*t+.024*t*sin(phase+t*8.4)
          for(let s=0;s<=m;s++){
             const q=s/m,u=(q-.5)*rad
             const stripe=(mid+u)*w
             const d=t**.87*(core?.052:.079)*(1+.613*t)
             // Keep each layer ordered across the span of the lip. The old lateral
             // oscillation folded adjacent columns back over each other. Close
             // oblique views then exposed triangles in the alpha blend.
             const p=base.clone().addScaledVector(out,t*reach*speed-.005-(core?.047:0)+.074*t*t*sin(9.*stripe+1.824*t)+.068*t*sin(8.51*stripe+phase+.721*t))
             const wave=sin(3.88*stripe+phase+t*3.6)+.167*sin(stripe*8.3+.17+phase+t*9.21)
             p.addScaledVector(side,dx+stripe*taper+d*(.29*wave+.51*sin(3.16*stripe+phase)))
             p.addScaledVector(out,d*wave*.754+(thin?.23*u+.176*t*sin(13*mid+phase+5.24*t)+.062*t*t*sin(23.*t+phase):0))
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
             const z=B.vert(id,p,norm,color,[q+(core?2:0),i*2+t])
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
// Across the lip the glassy back layer, aerated ribbons and fine loose
// threads move independently. Along the drop v is flight time, not height.
// This keeps the paint moving with the acceleration of the stream.
const flowing=`
 varying vec3 pos,waterNormal;
 varying vec2 uv0,course;
 uniform sampler2D uField;
 uniform vec3 uSun;
 uniform float uHour,tm,threads,uNoPaint;
 vec3 wash(float x,float t){
    return clamp(.5+(texture2D(uField,vec2(x,t)*.0531).rgb-.496)*1.43,.0,1.);
 }
 void main(){
    float index=floor(.5*uv0.y),t=uv0.y-2.*index;
    float abyss=course.y;
    float seed=12.711*sin(1.231*index+.817);
    float back=step(1.5,uv0.x);
    float u=uv0.x-2.*back;
    float flight=t*course.x;
    float lip=1.-smoothstep(.018,.432,flight);
    float detail=1.-smoothstep(25.,96.,distance(cameraPosition,pos));
    float foam=(1.-abyss)*smoothstep(.857,1.011,t);
    float sh=smoothstep(-.77,.53,dot(normalize(pos.xz),uSun.xz));
    float incidence=abs(dot(normalize(cameraPosition-pos),normalize(waterNormal)));
    vec3 white=mix(vec3(.739,.914,.987),vec3(.974,.998,.942),sh);
    vec3 cyan=mix(vec3(.236,.517,.664),vec3(.433,.796,.853),sh);
    vec3 glass=mix(vec3(.074,.251,.367),vec3(.129,.414,.493),sh);
    float alpha=.0;
    vec3 c;
    if(threads>.5){
       float lane=dot(pos.xz,vec2(1.774,.796));
       float f=flight-tm*1.033;
       vec3 trace=wash(7.93*lane+seed+u*2.1,3.533*f);
       vec3 torn=wash(15.8*lane+1.68*trace.g+u*2.36,18.7*f+.69*trace.b);
       float axial=abs(u*2.-1.+.783*(trace.g-.5)+.325*(torn.g-.48));
       float pressure=.43*trace.g+.23*trace.r+.28*torn.g+.14*torn.b;
       float tube=1.-smoothstep(.012,.376+.324*trace.g,axial);
       alpha=tube*(1.-lip)*smoothstep(.312,.651,pressure)*.853;
       alpha*=(.442+.57*smoothstep(.406,.711,trace.b+.134*torn.r))*smoothstep(.156,.546,.53*torn.b+.47*trace.g);
       // The wind peels drops from the threads. Break their highlights
       // along the fall rather than outlining an unbroken wire.
       float beads=sin(14.4*f+lane*6.62+3.82*trace.r)+.54*cos(23.*f+lane*15.);
       alpha*=.174+.77*smoothstep(-.97,.54,beads+.54*(pressure-.5));
       c=mix(cyan,white,.44+.448*torn.r+.136*foam);
    }else{
       float f=flight-tm*(1.+.048*back);
       // Low-frequency lanes live at the spillway. The high frequency
       // paint, on the other hand, travels from crest to plunge pool.
       vec3 stream=wash(u*6.34+seed,1.317*f+1.18*back);
       float centre=u+.029*sin(3.86*u+seed+2.35*f)+.036*(stream.r-.497);
       vec3 bend=wash(centre*13.091+seed+2.36*back,f*1.532+.67*stream.b);
       float drift=(.046+.031*t)*(bend.r-.43)+.024*(bend.g-.523);
       vec3 curl=wash(centre*8.53+seed+drift,3.71*f+stream.r*.79);
       float x=mix(u,centre+drift+.013*(curl.g-.46),1.-lip);
       vec3 folds=wash(x*17.13+seed+.683*bend.r,1.473*f+back*3.86);
       vec3 rib=wash(x*37.87+seed+.649*curl.g,2.079*f+.811*folds.g);
       vec3 fine=wash(x*71.23+seed-.451*folds.g,4.749*f+.692*rib.g);
       vec3 drops=wash(x*142.73+.582*fine.g,9.671*f+.67*folds.b);
       vec3 pores=wash(x*106.61+.677*fine.g,45.31*f+1.72*drops.r);
       float ridge=.565+.19*cos(18.12*x+seed)+.165*sin(43.61*x+10.7*seed-.302*flight)+.097*cos(117.42*x+seed+2.519*t);
       float water=.378*ridge+.239*folds.r+.193*rib.g+.117*stream.b+.073*curl.r;
       float dense=smoothstep(.389,.713,water+.044*(fine.r-.497));
       float crest=smoothstep(.44,.72,.428*folds.b+.431*rib.g+.141*stream.g);
       float grain=.501*fine.r+.265*fine.b+.234*drops.r;
       float silk=smoothstep(.477,.771,grain+.059*crest);
       float air=.45*pores.g+.286*pores.b+.264*drops.b;
       float edge=1.-smoothstep(.711,1.039,abs(2.*x-1.)+.279*(folds.r-.517)+.122*(pores.r-.527));
       float froth=smoothstep(.553,.796,air+.094*crest+.132*foam);
       float breakage=smoothstep(.342,.619,water+.131*(grain-.423));
       float gap=smoothstep(.24,.419,water-.184*(.608-rib.b));
       vec3 colour=mix(glass,cyan,.176+.597*dense+.16*folds.g);
       float scatter=.226*silk+.297*dense+.193*crest+.197*froth;
       c=mix(colour,white,scatter);
       c=mix(c,white,.541*smoothstep(.648,.899,.558*grain+.258*ridge+.244*rib.r)*detail);
       c+=vec3(.126,.084,.041)*smoothstep(.717,.906,.541*drops.g+.48*fine.b)*detail;
       c=mix(c,mix(cyan,white,.253+.54*pores.b),foam*.751);
       c=mix(c,mix(glass,cyan,.382+.538*stream.b),lip*.836);
       c*=1.-.237*back*(1.-lip)+.059*(rib.g-.46);
       // The slower undercurrent remains translucent between the white
       // ropes. At grazing angles even the core breaks into visible folds.
       float film=mix(.153,.638,breakage)+.237*dense+.183*silk+.123*froth;
       film*=mix(.234,1.,gap)*mix(1.,.546,back);
       // Leave openings between the faster ropes of water. A band of
       // air caught at the lip lengthens in world space during the drop.
       float current=flight-1.013*tm;
       float bendLane=x+.041*t*sin(2.38*current+seed+5.11*x);
       float finger=.356*cos(18.16*bendLane+seed)+.204*sin(37.1*bendLane-seed*.65)
          +.178*cos(67.1*bendLane+.873*current)+.267*(stream.g-.5);
       float bulge=.479*curl.g+.282*rib.r+.239*grain-.465;
       float spray=smoothstep(.316,.87,t);
       float ragged=abs(2.*bendLane-1.);
       float breakup=smoothstep(.196,.725,.42*ragged+.346*spray-.623*finger-.87*bulge);
       float flutter=mix(1.,.139+.36*back,breakup*smoothstep(.057,.68,t));
       float frosty=smoothstep(.067,.541,finger+1.19*bulge+.19*silk);
       float spindrift=smoothstep(.56,.763,air+.156*crest)*(.41+.52*bulge)*spray;
       c=mix(c,white,min(.889,(.26+.315*spray)*frosty+.43*spindrift)*(1.-.46*back));
       c*=1.-.117*breakup*(1.-.81*spray);
       float eddy=sin(current*6.33+seed+4.31*x+1.582*bend.b)
          +.76*cos(9.14*current-12.7*x+.62*seed+1.28*folds.g);
       float pocket=smoothstep(.016,1.36,eddy+1.381*bulge);
       float ventilated=smoothstep(.086,.687,t);
       float aerated=smoothstep(.442,1.392,-eddy+.39*silk);
       c=mix(c,white,ventilated*aerated*.312);
       film=film*flutter+.141*frosty+.367*spindrift;
       film*=1.+ventilated*(.138*aerated-.62*pocket);
       alpha=mix(film,.87,lip)*mix(1.,edge,1.-lip);
       alpha*=1.-smoothstep(.942,1.027,abs(2.*u-1.))*(1.-lip);
       alpha*=mix(.146,.992,smoothstep(.036,.466,incidence));
       alpha*=1.-.48*foam*smoothstep(.904,1.002,t+.091*(pores.g-.48));
    }
    float join=1.-smoothstep(.976,1.,t+.007*sin(u*37.+seed+3.*flight));
    alpha*=mix(join,1.,abyss);
    if(abyss>.5){
       vec3 mist=wash(21.5*u+seed,3.3*(flight-tm));
       float thin=smoothstep(.387,.992,t+.144*(mist.r-.461));
       alpha*=(1.-thin)*(1.-smoothstep(.884,1.,t));
       c=mix(c,white,.472*thin);
    }
    if(uNoPaint>.5){c=vec3(.77,.819,.84);alpha*=.79;}
    c=mix(c,c*vec3(1.105,.976,1.)+vec3(.097,.014,.03),.67*uHour);
    if(alpha<(threads>.5?.012:.032))discard;
    gl_FragColor=vec4(c,clamp(alpha,0.,1.));
 }`
const flowingVertex=`
 varying vec2 uv0,course;
 varying vec3 pos,waterNormal;
 uniform float tm,threads;
 uniform vec2 flightData[FALL_COUNT];
 void main(){
    uv0=uv;
    course=flightData[int(.5*uv.y+.05)];
    float t=mod(uv.y,2.);
    vec2 localUV=vec2(uv0.x-2.*step(1.5,uv0.x),uv0.y);
    pos=position;
    waterNormal=normal;
    vec2 outwards=normalize(pos.xz);
    float x=mix(localUV.x,dot(position.xz,vec2(.411,.318)),threads);
    float k=sin(5.442*t+6.721*x-2.137*tm)+.38*cos(21.*x-3.65*tm+11.7*t);
    k+=.376*sin(15.19*t+11.126*x-3.41*tm);
    float swell=.56*sin(6.73*t+4.44*x-2.137*tm)+.35*cos(6.94*x-2.25*tm+4.37*t);
    // A gust that reaches the crest travels down the sheet. The light
    // threads fan out beyond the main fall then gather back at the pool.
    vec2 crosswind=vec2(outwards.y,-outwards.x);
    float gust=t*course.x-tm+1.73*floor(uv.y*.5);
    float drift=sin(2.08*gust)+.49*sin(3.57*gust-.87)+.23*cos(6.42*gust);
    float widen=.117*sin(1.81*gust+.376)+.048*cos(3.02*gust);
    float split=t*(1.-.65*smoothstep(.837,1.,t));
    float free=threads*split;
    pos.xz+=crosswind*(split*(.089*drift+widen*(x-.5)*(1.-threads))+.131*free*k);
    pos.xz+=outwards*(.038*swell+.021*k)*t+(.007*k+.019*sin(tm+x*4.87))*t*crosswind;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
 }`
export function streamPaint(scene,TEX,env){
 // The map uses 10 m per scene unit. Transport the ripples, lobes and
 // foam down each fall with the travel time for its own head of water.
 const flightData=falls.map(({level,y,lo})=>new T.Vector2(Math.sqrt(2*(y-lo)/.981),level===2?1:0))
 const falling=thread=>new T.ShaderMaterial({
       defines:{FALL_COUNT:falls.length},
       vertexShader:flowingVertex,fragmentShader:flowing,uniforms:{tm:env.uTime,uField:{value:TEX.field},
       flightData:{value:flightData},
       uSun:env.uSun,uHour:env.uHour,uNoPaint:env.uNoPaint,threads:{value:thread?1:0}},
       // Spray and the second stream must stay visible through the clearer lanes.
       transparent:true,forceSinglePass:true,side:T.DoubleSide,depthWrite:false})
 const flow=falling(false),threads=falling(true),foam=surfPaint(env,TEX)
 function apply(object){
    for(const o of object.children){
       const {source,surface}=o.userData
       const bubbles=surface==='spume',thread=surface==='filaments'
       if(!bubbles&&source!=='rivers')continue
       // Foam belongs above the refracted water. Compositing with the
       // submerged bed would project its crests down into the canal.
       o.material.dispose()
       o.material=bubbles?foam:thread?threads:flow
       o.renderOrder=bubbles?13:thread?12:11
       o.castShadow=false
    }
 }
 const pos=[],data=[],vel=[],perFall=684
 const R=rng(913881)
 for(const {ci,angle:a,y,lo,w,level,r,reach,dx} of falls){
    const dist=y-lo
    const at=(u,h,z)=>polar(z,a,h).add(polar(u+dx,a+PI/2,0))
    // Mist veils, pearls along the drop and a crown of spray at the foot.
    for(let i=0;i<perFall;i++){
       let x=R(-.494,.494)*w,foot=level!==2&&i<541
       let t=R(.021,1),h=foot?lo+.061:y-t*t*dist
       let z=foot?r+reach+R(-.262,.168):r+(reach+R(-.32,.32))*t
       let p=at(x,h,z)
       let radius=i%5===0?R(.182,.559):R(.0021,.0134)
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
       const velocity=polar(R(.073,.611),a,R(.097,1.306)).add(polar(R(-.192,.187),a+PI/2,0))
       vel.push(...velocity.toArray())
       data.push(radius,R(),type,R(.369,1.09))
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('spray',new T.Float32BufferAttribute(data,4))
 g.setAttribute('velocity',new T.Float32BufferAttribute(vel,3))
 // Interleave the falls so a reduced draw range retains spray at every level.
 const indices=[]
 for(let i=0;i<perFall;i++)for(let j=0;j<falls.length;j++)indices.push(j*perFall+i)
 g.setIndex(indices)
 const mat=new T.ShaderMaterial({uniforms:{tm:env.uTime,pixels:env.uPx,tex:{value:TEX.field},hour:env.uHour},
 vertexShader:`
    attribute vec4 spray;
    attribute vec3 velocity;
    uniform float tm,pixels;
    varying vec4 puff;
    varying vec2 splash;
    void main(){
       float t=fract(spray.y+tm*spray.w);
       float mist=step(.119,spray.x),cloud=step(1.5,spray.z);
       vec3 p=position+velocity*t;
       if(spray.z<.5)p.y-=t*(1.8+spray.w);
       else if(spray.z<1.5){
          // A bead inherits the outward current, rises and falls back
          // onto the surface. Slow mist keeps drifting above that arc.
          float peak=.055+.206*velocity.y*velocity.y;
          float time=sqrt(8.*peak/.981);
          float drop=fract(spray.y+tm/time);
          float age=mix(drop,t,mist);
          p=position+velocity*(.691*age);
          float rise=4.*peak*drop*(1.-drop)-.094+.041*drop;
          p.y=position.y+mix(rise,velocity.y*t-1.214*t*t,mist);
          t=age;
       }
       else p+=vec3(.42*t,.3*t,.18*t);
       vec4 h=projectionMatrix*modelViewMatrix*vec4(p,1.);
       float size=pixels*spray.x*projectionMatrix[1][1]/h.w;
       float bead=(1.-mist)*step(.5,spray.z);
       float speed=abs(1.-2.*t);
       splash=vec2(bead,speed);
       float scale=mix(1.,.783+.427*speed,bead);
       gl_PointSize=clamp(size*scale,.67,321.);
       gl_Position=h;
       puff=vec4(spray.y,mist,cloud,sin(3.14159*t)*smoothstep(.0,1.12,size));
    }`,
 fragmentShader:`
    varying vec4 puff;
    varying vec2 splash;
    uniform sampler2D tex;
    uniform float hour;
    void main(){
       vec2 p=gl_PointCoord-.5;
       float r=length(p);
       vec3 paint=texture2D(tex,p*.169+puff.x).rgb;
       float cover=1.-smoothstep(.019,.49,r+.226*(paint.g-.5)+.051*(paint.r-.5));
       if(splash.x>.5){
          // Blue glass and a short sky glint. Only the small droplets
          // stretch with vertical speed, never the background vapour.
          vec2 q=p*vec2(1.+.73*splash.y,1.);
          float glint=1.-smoothstep(.03,.241,length(q+vec2(.079,.087)));
          float pearl=1.-smoothstep(.144,.384,length(q));
          cover=.183*cover+.509*pearl+.398*glint;
       }
       float alpha=puff.w*mix(.997,.092,puff.y)*mix(1.,.714,puff.z)*cover;
       if(alpha<.001)discard;
       vec3 cool=mix(vec3(.773,.932,.989),vec3(.973,.991,.934),paint.g);
       gl_FragColor=vec4(mix(cool,vec3(.939,.807,.792),hour),alpha);
    }`,depthWrite:false,transparent:true})
 const mist=new T.Points(g,mat);mist.renderOrder=14;scene.add(mist)
 return {mist,apply,materials:[flow,threads,foam]}
}
