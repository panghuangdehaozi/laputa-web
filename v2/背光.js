import * as T from 'three'
// Only the light scattered just past the open stone lip. The interior
// remains empty both in navigation and in the exported scene.
export function twilight(scene,env,cloud){
 const veil=new T.Mesh(new T.CylinderGeometry(29.589,29.589,8.421,160,1,true),
    new T.ShaderMaterial({
    side:T.FrontSide,depthWrite:true,
    uniforms:{dust:{value:cloud},uTime:env.uTime,uHour:env.uHour},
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
       uniform float uTime,uHour;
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
          float angle=sector*stepA;
          vec2 t=vec2(-cos(angle),sin(angle));
          float side=abs(dot(world.xz,t));
          vec2 tNext=vec2(-cos(angle+stepA*sign(dot(world.xz,t))),sin(angle+stepA*sign(dot(world.xz,t))));
          vec3 sky=vec3(0.);
          float here=0.;
          for(int k=0;k<6;k++){
             float d=.38+float(k)*.781;
             vec3 pos=world+dir*d;
             float weight=exp(-.276*d);
             vec3 haze=air(pos,floorY,t,sector);
             if(side>2.41){
                float mixK=.5*smoothstep(2.41,dock?2.97:3.07,side);
                haze=mix(haze,air(pos,floorY,tNext,sector+sign(dot(world.xz,t))),mixK);
             }
             sky+=haze*weight;
             here+=weight;
          }
          sky/=here;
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
