import * as T from 'three'
// Keep the distant blue well in the unoccupied bays. At walking range
// the furnished arcade shares this opening with the airship quay.
export function twilight(scene,env,cloud){
 const arcade=env.uArcade={value:0}
 const veil=new T.Mesh(new T.CylinderGeometry(29.589,29.589,8.421,160,1,true),
    new T.ShaderMaterial({
    side:T.FrontSide,depthWrite:true,
    uniforms:{arcade,dust:{value:cloud},uTime:env.uTime,uHour:env.uHour},
    vertexShader:`
       varying vec3 world;
       void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          world=p.xyz;
          gl_Position=projectionMatrix*viewMatrix*p;
       }
    `,
    fragmentShader:`
       varying vec3 world;
       uniform sampler2D dust;
       uniform float uTime,uHour,arcade;
       // Resolve suspended dust in world space at different depths. The
       // floor and upper jambs occlude the first layer with real geometry.
       vec3 air(vec3 p,float floorY,vec2 tangent,float gate){
          float h=p.y-floorY;
          float w=dot(tangent,p.xz);
          vec2 q=vec2(w,h);
          float z=dot(p.xz,vec2(-tangent.y,tangent.x));
          vec3 n=texture2D(dust,q*.084+vec2(.028*z+.171*gate,-.053*z)+vec2(-.0014,.00089)*uTime).rgb;
          vec2 m=texture2D(dust,vec2(p.x*.19+p.z*.111,p.y*.263+.22*p.z)+vec2(.0016,-.00177)*uTime).rb;
          float low=1.-smoothstep(-.62,3.63,h+.61*(n.b-.5));
          float pool=exp(-1.58*abs(h-.513+.277*(m.r-.5)));
          float cut=sin(2.177*gate+.58);
          float pitch=.265+.193*sin(7.93*gate);
          float lateral=w-(h-2.)*pitch+.47*cut+.092*(z-29.)+.18*(m.y-.5);
          float width=.982+.57*cut;
          float aperture=1.-smoothstep(.066,width+.1,abs(lateral-.162*n.b));
          float fringe=exp(-14.*abs(lateral+width+.131*n.r));
          float beam=(aperture+.57*fringe)*smoothstep(.1,4.41,h)*(.36+.44*n.b+.31*m.x);
          float weather=.36+.53*n.g+.39*m.r;
          float gold=.5+.5*sin(gate*2.373+1.37);
          float b=.5+.5*cos(gate*3.127-.75);
          vec3 blue=mix(vec3(.05,.086,.151),vec3(.08,.169,.218),b);
          vec3 scatter=mix(vec3(.124,.27,.349),vec3(.272,.263,.218),gold);
          vec3 farLight=mix(vec3(.061,.164,.194),vec3(.159,.205,.254),b);
          float dark=1.-.74*smoothstep(3.,8.,h);
          return blue*dark*(.295+.684*weather)+farLight*(low*.461+pool*.361)*weather+
             scatter*beam*(.42+.26*cut);
       }
       // Follow a ray through the open well to the *opposite* inner
       // face of the thirty-bay ring. Resolve the borrowed light there
       // through the haze. No flat image or room occupies the reserve.
       vec3 reflected(vec3 start,vec3 ray){
          float a=max(.001,dot(ray.xz,ray.xz)),b=dot(start.xz,ray.xz);
          float deep=(sqrt(b*b+max(0.,a*(29.99*29.99-dot(start.xz,start.xz))))-b)/a;
          vec3 q=start+deep*ray;
          float unit=6.28318530718/30.;
          float az=atan(q.x,q.z)/unit;
          float part=floor(az+.5),x=abs(az-part)*6.45;
          float H=q.y-1.25;
          float arch=pow(x/1.635,2.)+pow(max(.0,H-4.6)/1.973,2.);
          float window=(1.-smoothstep(.763,1.247,arch))*smoothstep(-.19,.48,H);
          // The through arches in the masonry are brighter than the
          // blind bays. Align this rhythm with the exterior shell.
          float bay=mod(part,30.);
          bool opening=bay<=1.||bay==7.||bay==9.||bay==22.||bay==24.||bay==25.||bay==29.||(bay>=12.&&bay<=18.);
          float visible=1.-smoothstep(6.2,11.,abs(H-1.));
          vec3 accent=mix(vec3(.132,.261,.321),vec3(.376,.283,.194),.447+.431*cos(1.787*part));
          float bank=.674+.272*sin(5.441*part);
          float torch=exp(-4.68*abs(x-2.306));
          vec3 lamp=vec3(.774,.491,.226)*torch;
          float rib=(1.-smoothstep(2.53,2.999,x))*(1.-smoothstep(8.288,9.197,H));
          float rim=exp(-4.107*abs(arch-1.14))+.23*exp(-8.327*abs(H-8.72));
          vec3 wall=accent*bank*(.094+.163*rib+.119*rim+(opening?.422:.024)*window);
          wall+=lamp*exp(-2.931*abs(H-.841));
          // Soft broken reflection at the far lip, fading over the
          // existing well. Keep the base of the arcade grounded.
          vec3 sheen=accent*bank*(.213+(.166+.274*bank)*(1.-smoothstep(.911,1.618,arch)));
          sheen+=lamp*exp(-.626*abs(H+.841));
          float angleLight=.38+.34*cos(q.y*20.)+.183*sin(q.y*39.+q.x);
          sheen*=angleLight*exp(.822*min(0.,H));
          vec3 fringe=vec3(.034,.041,.055);
          return visible*mix(.513*sheen+fringe,wall,smoothstep(-.109,.192,H));
       }
       vec3 slanted(vec3 p,vec2 tangent,float sector){
          vec2 normal=vec2(-tangent.y,tangent.x);
          float depth=28.68-dot(p.xz,normal);
          float height=p.y-1.251;
          float u=dot(p.xz,tangent);
          float phase=.74*sin(sector*2.173+.461);
          float slat=u+depth*(.237+.189*phase)-.022*height;
          float split=height+.723*depth;
          float through=1.-smoothstep(.42,1.23,abs(slat-.465*phase));
          float slit=exp(-5.71*abs(slat+.874+.54*phase));
          float shafts=(through+.813*slit)*smoothstep(2.46,3.574,split)*(1.-smoothstep(5.021,6.41,split));
          float breaks=.442+.558*smoothstep(.017,.523,abs(sin(5.216*slat-.164)));
          float band=smoothstep(-.03,.626,height)*(1.-smoothstep(2.971,5.424,height));
          float noise=texture2D(dust,.164*p.xy+.057*p.z+vec2(.192,uTime*.00124)).g;
          vec3 tint=mix(vec3(.178,.212,.223),vec3(.234,.162,.071),.51+.417*sin(2.571*sector+.44));
          return tint*(shafts*breaks*(.263+1.432*noise)*band);
       }
       float dustMote(vec2 q,float seed){
          vec2 grain=q*vec2(2.18,2.81)+vec2(.072,-.114)*uTime+seed;
          vec2 band=floor(grain);
          float pick=fract(sin(dot(band,vec2(75.113,174.21)))*1328.281);
          vec2 offset=vec2(.304*sin(pick*65.7+uTime*.469),.357*cos(pick*18.383));
          float d=length(fract(grain)-.5+offset);
          float sharp=max(.001,length(fwidth(grain)));
          float glint=1.-smoothstep(.0,.029+.53*sharp,d);
          return glint*min(1.,.027/sharp)*smoothstep(.316,.946,pick);
       }
       void main(){
          vec3 dir=normalize(world-cameraPosition);
          bool dock=world.y<11.;
          float floorY=dock?1.257:23.51;
          // Face the centre of each portal. This puts the azimuth
          // discontinuity behind solid masonry, away from the dock axis.
          const float stepA=6.28318530718/30.;
          float sector=floor(atan(-world.x,-world.z)/stepA+.5);
          if(arcade>.5&&dock&&abs(sector)<3.5)discard;
          float angle=sector*stepA;
          vec2 t=vec2(-cos(angle),sin(angle));
          float side=abs(dot(world.xz,t));
          vec2 tNext=vec2(-cos(angle+stepA*sign(dot(world.xz,t))),sin(angle+stepA*sign(dot(world.xz,t))));
          vec3 sky=vec3(0.);
          float here=0.;
          vec3 beam=vec3(0.);
          for(int k=0;k<6;k++){
             float d=.38+float(k)*.781;
             vec3 pos=world+dir*d;
             float weight=exp(-.276*d);
             vec3 haze=air(pos,floorY,t,sector);
             if(side>2.41){
                float mixK=.5*smoothstep(2.41,dock?2.97:3.07,side);
                haze=mix(haze,air(pos,floorY,tNext,sector+sign(dot(world.xz,t))),mixK);
             }
             if(dock&&abs(sector)<3.5)beam+=slanted(pos,t,sector)*weight;
             sky+=haze*weight;
             here+=weight;
          }
          sky/=here;
          if(dock&&abs(sector)<3.5){
             // Cool light enters the open well from its far lip. Keep
             // the near ironwork dark against the middle of the shaft.
             float gate=1.-smoothstep(2.39,2.98,side);
             float dawn=1.-.31*uHour;
             float l=world.y-floorY;
             float low=exp(-.79*abs(l-.943));
             vec3 hue=mix(vec3(.063,.091,.142),vec3(.117,.184,.208),.5+.5*sin(1.861*sector));
             vec3 glow=hue*(.21+.473*low);
             vec3 behind=reflected(world,dir);
             sky+=gate*dawn*(.178*sky+glow+.921*beam/here+.723*behind);
          }
          float high=world.y-floorY;
          vec3 posA=world+dir*.44;
          vec3 posB=world+dir*1.83;
          float speck=dustMote(vec2(dot(t,posA.xz),posA.y),13.2)+.581*dustMote(vec2(dot(t,posB.xz),posB.y),34.65);
          sky+=vec3(.982,.781,.52)*speck*(.22+.65*smoothstep(.089,.33,sky.g));
          sky*=.61+.39*smoothstep(-.24,.74,high);
          gl_FragColor=vec4(sky*mix(vec3(1.),vec3(.752,.721,.856),uHour),1.);
       }
    `
 }))
 veil.position.y=27.267
 veil.renderOrder=3
 const fog=veil.clone()
 fog.scale.set(28.598/29.589,9.463/8.421,28.598/29.589)
 fog.position.y=5.661
 const haze=new T.Group()
 haze.add(veil,fog)
 scene.add(haze)
 return haze
}
