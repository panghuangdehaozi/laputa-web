import {AdditiveBlending,BufferGeometry,Float32BufferAttribute,Matrix4,Points,ShaderMaterial} from 'three'
import {signals} from '../v2/门灯.js'

// Centroids of small, intact panes and lamp lenses in the authored city.
// A whole bay is a single distant light. Never seed points in open sky,
// darkened doorways, the moving hoist or the glass of a departing craft.
export function wickSites(object){
 const positions=[],wax=[],bins=new Set()
 for(const mesh of object.children){
    const {surface,source}=mesh.userData
    if(source==='waylights'){
       if((surface==='iceGlass'||surface==='honeyGlass')&&!bins.has(surface)){
          bins.add(surface)
          for(const {light,blue} of signals)if(blue===(surface==='iceGlass')){
             positions.push(light.x,light.y,light.z);wax.push(blue?3:2)
          }
       }
       continue
    }
    const wick=surface==='honeyGlass'||surface==='deckLamp'||surface==='lamp'
    if(!wick&&!['windowPane','oldpane','skypane','ocherPane'].includes(surface))continue
    if(/hoist|cart|balance|platform|vessel|sentinel/i.test(source))continue
    const p=mesh.geometry.attributes.position
    const cell=wick?.29:.664
    for(let i=0;i<p.count-3;i+=wick?12:4){
       const x=(p.getX(i)+p.getX(i+2))*.5
       const y=(p.getY(i)+p.getY(i+2))*.5
       const z=(p.getZ(i)+p.getZ(i+2))*.5
       if(!wick&&Math.abs(y-p.getY(i))>.34||y<.5)continue
       const k=Math.round(x/cell)+521*(Math.round(z/cell)+521*Math.round(y/cell))
       if(bins.has(k))continue
       const f=Math.sin(2.362*x+1.213*y+.983*z+6.21*Math.sin(y*.471))
       if(!wick&&f<.432)continue
       bins.add(k)
       positions.push(x,y,z)
       wax.push(wick?1:0)
    }
 }
 return {positions,wax}
}

// The glow spans several pixels even where a pane projects to a fraction
// of one. Test the emitting centre against the resolved city depth before
// drawing it, including at orthographic map scale and around cutaways.
export function windows(object,quad,u,env){
 let bloom
 const vp=new Matrix4()
 return function apply(cam,allow,prime){
    const present=allow&&(env.uSeason.value.x+.52*env.uHour.value)>.004
    if((present||prime)&&!bloom){
       const {positions,wax}=wickSites(object)
       const g=new BufferGeometry()
       g.setAttribute('position',new Float32BufferAttribute(positions,3))
       g.setAttribute('wick',new Float32BufferAttribute(wax,1))
       const mat=new ShaderMaterial({
          transparent:true,depthTest:false,depthWrite:false,blending:AdditiveBlending,
          uniforms:{depthBuf:u.depthBuf,front:u.front,cloudFront:u.cloudFront,pixel:u.pixel,persp:u.persp,uSeason:env.uSeason,uHour:env.uHour,
                    uSkyTime:env.uSkyTime,screen:{value:vp}},
          vertexShader:`
             attribute float wick;
             uniform mat4 screen;
             uniform sampler2D depthBuf,front;
             uniform float cloudFront;
             uniform vec2 pixel;
             uniform vec4 uSeason;
             uniform float uHour,persp,uSkyTime;
             varying float power,core,beacon;
             float eyeDepth(float d){
                if(persp<.5)return d*380.;
                return .028*210./(210.-d*(210.-.028));
             }
             void main(){
                vec4 p=screen*vec4(position,1.);
                gl_Position=vec4(2.,2.,2.,1.);
                gl_PointSize=1.;
                power=0.;core=0.;beacon=wick;
                if(p.w<=.01||any(greaterThan(abs(p.xyz),vec3(p.w))))return;
                vec3 uv=p.xyz/p.w*.5+.5;
                float z=eyeDepth(uv.z);
                float cover=z-eyeDepth(texture2D(depthBuf,uv.xy).r);
                float bias=mix(.043,.085,min(1.,wick))+.0047*z;
                if(wick>1.5)bias=.157+.0021*z;
                float shine=1.-smoothstep(bias,bias*2.37,cover);
                // This pass sits on top of the composite. The city depth
                // alone cannot occlude a light behind a drifting cloud.
                if(cloudFront>.001&&shine>.001){
                   float clear=1.-texture2D(front,uv.xy).a*cloudFront;
                   shine*=clear*clear;
                }
                float away=persp>.5?smoothstep(2.1,27.,z):.94;
                float warm=smoothstep(.02,.94,uSeason.x+.73*uHour);
                float gain=(.52+.48*away)*(.837+.163*wick);
                float phase=dot(position,vec3(3.12,1.19,.78));
                gain*=mix(.835,1.21,.5+.5*cos(phase*2.1));
                power=gain*warm*shine*(.923+.047*cos(phase+.87*uSkyTime));
                if(power<.005)return;
                float footprint=mix(11.7+3.61*wick,31.+28.*wick,1.-away);
                if(wick>1.5)footprint=mix(26.,73.,1.-away);
                gl_PointSize=clamp(footprint/(pixel.y*800.),5.,64.);
                gl_Position=p;
                core=away;
             }`,
          fragmentShader:`
             varying float power,core,beacon;
             void main(){
                vec2 q=gl_PointCoord*2.-1.;
                float r=dot(q,q);
                float glow=.388*exp(-5.83*r)+(.219+.781*core)*exp(-27.*r);
                vec3 wickTint=beacon>2.5?vec3(.226,.827,1.):vec3(1.,.541,.154);
                if(beacon>1.5)glow=(.068+.126*core)*exp(-5.8*r)+(.048+.784*core)*exp(-63.*r);
                gl_FragColor=vec4(wickTint,glow*power);
             }`
       })
       bloom=new Points(g,mat)
       bloom.frustumCulled=false
       bloom.renderOrder=2
       quad.add(bloom)
       prime?.(bloom)
    }
    if(!bloom)return
    bloom.visible=present
    if(present)vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 }
}
