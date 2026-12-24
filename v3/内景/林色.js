import * as T from 'three'
import {sight} from './野花.js'
import {gate,shrine,memorial,groundM} from '../中轴.js'

// The same pool of watercolour textures supplies both the gardens above
// the shell and this sheltered clearing. Everything is anchored in metres.
const details=`
 varying vec3 vSite;
 varying vec3 vPlane;
 uniform sampler2D paint,wash;
 uniform float clock;
 vec3 ink(vec2 p){return texture2D(wash,p).rgb;}
 float grain(vec3 rgb){return dot(rgb,vec3(.23,.65,.12));}
 vec3 dappling(vec3 p){
    vec2 uv=p.xz+p.y*vec2(.654,-.56);
    vec3 sky=ink(uv*.011+vec2(-.17,.26));
    vec3 fine=ink(uv*.059+sky.rr*.033+vec2(sin(clock*.26),cos(clock*.34))*.0021);
    float h=.76*sky.r+.2*sky.g+.32*fine.g+.31*fine.b;
    float sun=smoothstep(.718,.942,h),gold=smoothstep(.96,1.08,h);
    return mix(vec3(.41,.55,.75),vec3(1.26,1.23,1.02),sun)+gold*vec3(.29,.22,.054);
 }
`
const grass=`
 varying float vTrail;
 void colour(inout vec3 c,vec3 p){
    vec2 s=p.xz;
    vec3 stain=ink(s*.018);
    vec3 tint=texture2D(paint,s*.24+stain.rr*.047).rgb;
    vec3 sprout=texture2D(paint,s.yx*.068+vec2(.04,.9)).rgb;
    float tufts=.56*grain(tint)+.44*grain(sprout);
    c=mix(vec3(.015,.104,.092),vec3(.22,.49,.119),smoothstep(.04,.51,tufts+.27*(stain.r-.48)));
    float ring=length(s);
    float wear=1.-smoothstep(.6,2.7,vTrail+stain.g*1.41-stain.b);
    c=mix(c,vec3(.41,.492,.177)*(.62+tufts),wear*.46);
    c=mix(c,c*vec3(.25,.62,.83),smoothstep(88.,121.,ring));
    c*=mix(vec3(.088,.228,.36),vec3(1.),smoothstep(51.,69.,ring+stain.g*3.));
    c*=mix(.79,1.,smoothstep(-.18,.09,stain.b-.5));
    c*=dappling(p)*vec3(1.27,1.15,1.26);
 }
`
const bark=`
 void colour(inout vec3 c,vec3 p){
    vec3 blend=pow(abs(normalize(vPlane)),vec3(4.));
    vec2 a=vec2(p.x+p.z*.071,p.y),b=vec2(p.z+p.x*.065,p.y);
    vec3 stain=ink((a+b*.71)*vec2(.022,.013));
    vec2 d=vec2(.23*sin(p.y*.31+p.z*.19+p.x*.15)+stain.g*.11,0.);
    a+=d;b-=d;
    vec2 unit=vec2(.14,.084);
    vec3 l=texture2D(paint,a*unit).rgb,r=texture2D(paint,b*unit+vec2(.3,.55)).rgb;
    vec3 ridge=mix(l,r,(blend.x+blend.y*.5)/(blend.x+blend.y+blend.z+.0001));
    vec3 fleck=ink(vec2(a.x+b.x*.6,p.y)*vec2(.35,.09)+stain.rr*.21);
    float vein=grain(ridge)+.088*(fleck.g-.5);
    float crevice=smoothstep(.009,.091,vein);
    vec3 dye=mix(vec3(.058,.068,.072),vec3(.54,.407,.273),smoothstep(.016,.33,vein));
    c=mix(c,dye,.67)*(.4+.6*crevice);
    float h=p.y*.035+.28*stain.r+.17*fleck.g;
    float moss=.45*(1.-smoothstep(.22,.77,h))+.43*stain.r+.34*stain.g+.39*fleck.g+.14*fleck.b;
    moss=smoothstep(.86,1.22,moss-.3*max(0.,-vPlane.y)+.34*max(0.,vPlane.y));
    c=mix(c,mix(vec3(.012,.053,.036),vec3(.19,.35,.071),stain.g*.62+fleck.b*.64),.9*moss);
    c*=mix(vec3(.17,.28,.39),vec3(.89,.95,.95),smoothstep(45.,64.,length(p.xz)+3.*crevice+max(0.,p.y)*.41));
    float flute=.89+.14*sin((p.x+p.z)*3.25+p.y*.16+stain.r*3.3)+.04*cos(p.z*5.1+p.x*2.5+fleck.g);
    c*=vec3(.76,.92,.96)*flute;
    c*=mix(.26,1.,smoothstep(.0,3.,p.y+fleck.g*.61));
    c*=dappling(p)*vec3(.91,.95,.95);
 }
`
const leaf=`
 void colour(inout vec3 c,vec3 p){
    vec2 s=(p.xz+vec2(-.36,.89)*p.y)*.06;
    vec3 t=ink(s);
    float bud=smoothstep(.36,.72,t.r*.67+t.g*.33);
    c*=mix(vec3(.29,.68,.81),vec3(1.1,1.18,.86),bud);
    c*=mix(vec3(.32,.64,.83),vec3(1.),smoothstep(-.02,.88,vPlane.y));
    c*=.74+.62*t.b;
 }
`
const blade=`
 void colour(inout vec3 c,vec3 p){
    float light=smoothstep(50.,71.,length(p.xz));
    vec3 pattern=dappling(p);
    c*=mix(vec3(.39,.61,.64),vec3(1.06,1.31,1.28),light)*mix(vec3(.84),pattern,.7);
    c*=mix(.68,1.,smoothstep(.0,.11,p.y));
 }
`
const stone=`
 uniform vec3 lintel;
 void colour(inout vec3 c,vec3 p){
    vec2 along=mat2(.9992,-.039989,.039989,.9992)*(p.xz-lintel.xz);
    vec3 n=abs(normalize(vPlane));
    vec2 uv=mix(vec2(along.x*.72-along.y*.87,-p.y),along,smoothstep(.35,.78,n.y));
    vec3 paper=ink(uv*.021);
    vec3 block=texture2D(paint,uv*.091+paper.gg*.008).rgb;
    float face=smoothstep(.23,.54,n.y);
    float outer=smoothstep(6.,22.,-along.y)+smoothstep(1.,4.,along.y);
    float nearFloor=1.-smoothstep(-.17,.87,p.y);
    float aged=paper.r*.47+paper.g*.26+paper.b*.23+.13*nearFloor;
    float green=smoothstep(.62,.75,aged+.31*outer)*smoothstep(1.15,4.2,abs(along.x));
    c=mix(c,vec3(.16,.279,.14),.78*green);
    c*=vec3(.39,.64,.91)+vec3(.87,.57,.31)*paper.g;
    c*=pow(max(block,vec3(.01)),vec3(.48))*vec3(1.19,1.36,1.81);
    c*=mix(.66,1.12,face);
    c*=mix(.46,1.,smoothstep(-.1,1.28,p.y+.18*paper.g)+face);
    c*=.86+.36*cos(along.y*.727+.73);
    float sky=smoothstep(39.,57.,-along.y)+1.-smoothstep(2.,13.,-along.y);
    c*=mix(vec3(.6,.76,.94),vec3(1.42,1.39,1.17),sky);
 }
`
const metal=`
 uniform vec3 rim;
 void colour(inout vec3 c,vec3 p){
    vec2 uv=vec2(dot(p.xz-rim.xz,vec2(.9703,.242)),p.y);
    vec3 a=ink(uv*vec2(.117,.035)),b=ink(uv*.41);
    float erosion=.68+.31*a.g+.35*b.b;
    c*=erosion;
    float oxide=smoothstep(.38,.84,.39*a.r+.28*a.g+.35*b.g);
    float raised=smoothstep(.023,.138,dot(p.xz-rim.xz,vec2(-.242,.9703)));
    c=mix(c,vec3(.033,.113,.106),(.41+.37*raised)*oxide);
    c*=.69+.88*max(0.,vPlane.y)+.42*max(0.,vPlane.x);
    c*=mix(vec3(.73,.93,1.),vec3(.67,.78,.66),raised);
    c+=vec3(.087,.098,.068)*raised*smoothstep(.63,.96,vPlane.y);
    c*=mix(.24,1.,smoothstep(-.5,1.6,p.y));
    c*=mix(vec3(.76,.9,.95),vec3(1.17),smoothstep(.36,.82,a.r+.05*b.g));
 }
`

export function pigments(room,tex,env){
 const uniforms={clock:env.uTime,wash:{value:tex.field},
   lintel:{value:new T.Vector3(gate.x,0,gate.z)},rim:{value:new T.Vector3(...shrine(0,0,memorial.face))}}
 function layer(mesh,key,slab,detail,flex=''){
    const mat=mesh.material
    const plant=mesh.isInstancedMesh
    const luminous=plant?'outgoingLight+=diffuseColor.rgb*.41;':key==='memorial'?
      'outgoingLight+=diffuseColor.rgb*(.27+.17*smoothstep(4.3,9.,vSite.y));':
      key==='ivy'?'outgoingLight+=diffuseColor.rgb*.47;':''
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,uniforms,{paint:{value:tex[slab]},walker:env.uWalker})
      const trail=key==='grass'
      s.vertexShader=`
        uniform float clock;
        uniform vec4 walker;
        varying vec3 vSite,vPlane;
        ${trail?'attribute float trail;varying float vTrail;':''}
      `+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vPlane=normal;
        vSite=position;
        ${trail?'vTrail=trail;':''}
        #ifdef USE_INSTANCING
          vSite=(instanceMatrix*vec4(position,1.)).xyz;
          vPlane=normalize(mat3(instanceMatrix)*normal);
        #endif
        ${flex}
      `)
      s.fragmentShader=details+detail+s.fragmentShader.replace('#include <color_fragment>',`
         #include <color_fragment>
         colour(diffuseColor.rgb,vSite);
      `).replace('#include <opaque_fragment>',luminous+'\n#include <opaque_fragment>')
    }
    mat.customProgramCacheKey=()=>'grove-'+key
    mat.needsUpdate=true
 }
 layer(room.grass,'grass','meadow',grass)
 for(const mesh of [room.stems,room.trunk])layer(mesh,'wood','bark',bark)
 for(const mesh of [room.aperture,room.arch,room.wall])layer(mesh,'arch','tile',stone)
 layer(room.tablet,'memorial','tile',metal)
 layer(room.ivy,'ivy','field',leaf)
 layer(room.leaves.shade,'foliage','field',leaf)
 for(const mesh of [room.flowers,room.tufts,room.ferns]){
   const flowers=mesh===room.flowers
   const end=sight[mesh.name]
   layer(mesh,mesh.name,'field',flowers?blade.replace('float light=', 'if(c.r>.58){c*=1.94;return;} float light='):blade,`
      vec2 u=vSite.xz;
      vec2 sep=u-walker.xz*10.;
      float sweep=sin(dot(u,vec2(.37,-.51))+clock*1.53)+.58*sin(clock*2.7+u.x*1.36);
      float away=(1.-smoothstep(.09,.76,length(sep)))*(1.-smoothstep(.17,.68,abs(vSite.y-walker.y*10.+${groundM.toFixed(3)})));
      float lift=position.y*position.y;
      vec2 drift=(vec2(1.,.41)*.086*sweep+sep/max(.1,length(sep))*.61*away)*lift;
      transformed.xz+=transpose(mat2(instanceMatrix[0].xz,instanceMatrix[2].xz))*drift/max(length(instanceMatrix[0].xyz),.01);
      transformed.y-=.44*away*lift;
      transformed*=1.-smoothstep(${end*.7},${end.toFixed(1)},distance(cameraPosition.xz,instanceMatrix[3].xz));
   `)
 }
 for(const m of room.leaves.spray)sprays(m,tex,env)
}
function sprays(m,tex,env){
 const mat=m.material
 m.visible=true
 mat.map=m.name==='groveTips'?tex.sprigs:tex.camphor
 mat.alphaTest=.58
 mat.alphaToCoverage=false
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{clock:env.uTime})
   s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec2 id=instanceMatrix[3].xz;
      vec2 cell=step(vec2(.5),fract(id*.317));
      vMapUv=(cell+.012+vMapUv*.976)*.5;
   `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float flutter=sin(clock*1.08+id.x*.46+id.y*.21+position.x*3.);
      transformed.x+=flutter*.022*uv.y;
      transformed.y+=.013*flutter*position.x;
   `)
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb*=vec3(.74,1.42,1.64);
   `)
 }
 mat.customProgramCacheKey=()=>'groveSprays'
 mat.needsUpdate=true
}
