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
       void main(){
          vec3 dir=normalize(world-cameraPosition);
          float nearEye=1.-smoothstep(6.,16.,distance(cameraPosition,world));
          vec3 p=world+dir*nearEye*1.31;
          float az=atan(p.x,p.z);
          float h=world.y<11.?p.y-.96:p.y-23.46;
          float x=az*29.589;
          vec2 q=vec2(x,h);
          vec2 cloud=texture2D(dust,q*.061+vec2(-.003,.0013)*uTime).gb;
          float veil=texture2D(dust,q*.19+vec2(.0017,.0013)*uTime).r;
          float dirLight=sin(az-.923);
          float sweep=x+.447*h+.12*cloud.x;
          float rays=texture2D(dust,vec2(.141*sweep,.035*h+.117)).r;
          float haze=mix(.47,1.,.55*cloud.y+.45*veil);
          float crossBeam=sin(sweep*3.711)*.13+sin(9.43*sweep)*.061+sin(1.73*sweep)*.12;
          float slant=smoothstep(.34,.816,rays+crossBeam);
          float shaft=slant*(.394+.606*smoothstep(.349,5.31,h));
          float low=1.-smoothstep(-1.,3.9,h);
          float layer=.5+.5*sin(x*.848-1.197*h+.822*cloud.x);
          float glow=low*(.206+.822*layer);
          vec3 sky=vec3(.031,.064,.112)+haze*(.19+.71*low)*vec3(.065,.116,.126);
          sky+=vec3(.076,.116,.157)*shaft*(.689+.31*dirLight);
          sky+=vec3(.044,.091,.089)*glow;
          sky+=vec3(.026,.037,.046)*smoothstep(.13,.84,low*veil);
          // A few points of light catching on the far side of the mist.
          vec2 motes=q*vec2(2.8,3.6)+vec2(.082,-.144)*uTime;
          vec2 band=floor(motes);
          float seed=fract(sin(dot(band,vec2(75.113,174.21)))*1328.281);
          vec2 offset=vec2(.304*sin(seed*65.7+uTime*.469),.357*cos(seed*18.383));
          float grain=length(fract(motes)-.5+offset);
          float sharpness=max(.001,length(fwidth(motes)));
          float glint=1.-smoothstep(.0,.031+.51*sharpness,grain);
          glint*=min(1.,.024/sharpness)*smoothstep(.316,.946,seed)*(.363+.637*slant);
          sky+=vec3(.97,.77,.447)*glint;
          gl_FragColor=vec4(sky*mix(vec3(1.),vec3(.747,.628,.689),uHour),1.);
       }
    `
 }))
 veil.position.y=27.267
 veil.renderOrder=3
 const fog=veil.clone()
 fog.scale.set(28.598/29.589,9.463/8.421,28.598/29.589)
 fog.position.y=5.661
 scene.add(veil,fog)
 return veil
}
