import * as T from 'three'
import {spread,boughs} from './lift.js'
import {climbers} from './climbers.js'
import {plantDetails} from './botany.js'
import {breezeGL} from './meadow.js'
import {Shoots,epiphytes,leafFall} from './shoots.js'
const {PI:pi,sqrt,sin,cos,min,max,abs,atan2,pow,floor,hypot}=Math,tau=pi*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0)
const radial=a=>V(sin(a),0,cos(a)),side=a=>V(cos(a),0,-sin(a))
function random(seed){return function(a=0,b=1){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return a+(b-a)*seed/4294967296}}
const clamp=(v,a=0,b=1)=>Math.min(Math.max(v,a),b)

export function oldTree(buffer,rootGrid,rootKey,blocks,geom){
 const [n,len]=new Uint32Array(buffer,0,2)
 const p=new Int16Array(buffer,8,n*3),uv=new Int16Array(buffer,8+6*n,n*2)
 const ns=new Int8Array(buffer,8+10*n,n*3),ao=new Uint8Array(buffer,8+13*n,n)
 const data=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8+n*14,len)))
 const {strips,buds,mask,moss}=data
 boughs(buds,moss)
 const pts=[],tex=[],norm=[],color=[],idx=[]
 let offset=0
 for(let [start,count,rows,reps] of strips){
  let w=count+1
  for(let row=0;row<rows;row++)for(let j=0;j<w;j++){
   let i=start+row*count+j%count, k=i*3, shade=ao[i]/212
   const [x,y,z,nx,ny,nz]=spread(p[k]/384,p[k+1]/384,p[k+2]/384,ns[k]/126,ns[k+1]/126,ns[k+2]/126)
   pts.push(x,30+y,z)
   tex.push(uv[i*2]/1024+(j===count?reps:0),uv[i*2+1]/1024)
   norm.push(nx,ny,nz)
   color.push(shade,shade*.955,shade*.888,2.18)
   if(row&&j<count){
    let a=offset+(row-1)*w+j
    idx.push(a,a+1,a+1+w,a,a+w+1,a+w)
   }
  }
  offset+=w*rows
 }
 blocks.push(geom({position:[pts,3],normal:[norm,3],ink:[color,4],uv:[tex,2]},idx))
 for(let [x,z] of mask){
   for(let [u,v] of [[0,0],[-1,0],[1,0],[0,-1],[0,1]])rootGrid.add(rootKey((x+u)/2,(z+v)/2))
 }
 // Footprint for contact shadows and for the short plants along the roots.
 const texels=new Uint8Array(256*256)
 for(const [x,z] of mask){
   for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
     const xx=x*2+i+128,yy=z*2+j+128
     if(xx<0||xx>255||yy<0||yy>255)continue
     const v=255*clamp((6.5-hypot(i,j))/5.6)
     texels[yy*256+xx]=max(texels[yy*256+xx],v)
   }
 }
 const cover=new T.DataTexture(texels,256,256,T.RedFormat,T.UnsignedByteType)
 cover.minFilter=cover.magFilter=T.LinearFilter;cover.needsUpdate=true
 return {buds,moss,cover,wood:blocks.at(-1)}
}

// Each pad is attached to a fork in Blender space. The bent leaves retain the
// same world-space planes and light directions when circling or flying inside.
class Grove{
 constructor(geom,rnd){
   this.geom=geom;this.rnd=rnd
   this.ps=[];this.ns=[];this.uv=[];this.info=[];this.idx=[];this.ripple=[]
 }
 layer(p,a,tilt,w,h,tile,sheet,exposure,dye=0,droop=.16,roll=0,detail=2,stiff=1){
   let {rnd:u,ps,ns,uv,info,ripple,idx}=this
   let X=side(a),Z=radial(a),Y1=Y.clone().multiplyScalar(cos(tilt)).addScaledVector(Z,-sin(tilt))
   let N=Y.clone().multiplyScalar(sin(tilt)).addScaledVector(Z,cos(tilt))
   let mirror=u()<.5,phase=u(0,tau),flex=clamp(w*.089,.075,.81)*stiff
   // Wider pads carry the rounded masses, with a fringe of separate
   // leaves on the small twigs and an open sky between the tips.
   if(dye===0&&w>1.8&&phase<6.28*(w>7.?.89:w>3.86?.76:.48)){
     sheet=3
     const k=Math.abs(sin(p.x*.77+p.z*.161+p.y*1.32+phase*4.28))
     tile=tilt<.29&&k<.78?2:k<.38?0:k<.56?1:k<.75?2:3
     h*=1.26
     w*=1.055
     droop*=.824
   }
   let xoffset=tile%2*.5,yoffset=tile<2?.5:0
   let i0=ps.length/3,L=detail+1
   for(let k=0;k<=detail;k++){
    let t=k/detail,v=t-.5
    for(let j=0;j<=detail;j++){
     let f=j/detail,l=f-.5
     let lift=1.-.82*l*l-.81*v*v
     let q=p.clone().addScaledVector(X,w*l).addScaledVector(Y1,h*v).addScaledVector(N,w*.41*(lift-.88))
     q.y+=roll*w*l-droop*w*(l*l*2.1+v*v*.56)
     let n=N.clone().addScaledVector(X,l*1.2).addScaledVector(Y1,v*.99).addScaledVector(Y,.48).normalize()
     let mark=(.5+v*.46+abs(l)*.53)
     ps.push(q.x,q.y,q.z);ns.push(n.x,n.y,n.z)
     uv.push(xoffset+.005+(mirror?1-f:f)*.49,yoffset+.006+t*.488)
     info.push(sheet,exposure+v*.083,dye,phase)
     ripple.push(flex*mark,w)
     if(k<detail&&j<detail){let i=i0+k*L+j;idx.push(i,i+1,i+1+L,i,i+1+L,i+L)}
    }
   }
 }
 geometry(){
   return this.geom({position:[this.ps,3],normal:[this.ns,3],uv:[this.uv,2],foliage:[this.info,4],flex:[this.ripple,2]},this.idx)
 }
}
function placeCanopy(g,buds){
 const {rnd:u}=g
 for(let [x,y,z,a,r,rank,tip] of buds){
   y+=30
   const center=V(x,y,z),X=side(a),F=radial(a)
   const bias=u(-.075,.085)+.024*rank
   if(tip===0){
     // Shingled boughs with distinct pitches, a dark underskirt and broad top.
     let n=u(.7,1.17),l=r*u(1.64,2.34)
     g.layer(center,a+.15,n,l,l*u(.48,.71),2,0,bias-.05,0,.147,u(-.16,.16),4)
     g.layer(center.clone().addScaledVector(Y,r*.13),a+1.48,u(1.02,1.42),l*1.12,r*u(1.22,1.66),rank<1?1:3,0,bias+.034,0,.165,u(-.102,.102),4)
     let count=6
     for(let j=0;j<count;j++){
       let b=a+tau*(j+u(-.39,.39))/count
       let p=center.clone().addScaledVector(X,r*.65*sin(b-a)).addScaledVector(F,r*.54*cos(b-a))
       p.y+=u(-.14,.27)*r
       let w=u(1.03,1.61)*r
       let variant=j%3===1?0:p.y<center.y?2:1
       g.layer(p,b,u(.17,1.08),w,w*u(.434,.66),variant,j%4===0?1:0,bias+u(-.083,.058),0,u(.11,.27),u(-.25,.25),3)
     }
   }else if(tip!==3){
     let w=u(1.74,2.56)*r
     g.layer(center,a+u(-.7,.7),u(.44,1.17),w,w*u(.38,.62),u()<.35?2:0,0,bias-.035,0,.24,u(-.17,.17),3)
     let count=u()<.32?4:3
     for(let i=0;i<count;i++){
       let b=a+u(-.42,.42)+i*2.39996
       let p=center.clone().addScaledVector(radial(b),u(.26,.72)*r)
       p.y+=u(-.29,.41)*r
       let w=r*u(1.3,1.91)
       g.layer(p,b,u(.12,1.44),w,w*u(.42,.71),floor(u(0,4)),i===1&&rank>=0?0:1,bias+u(-.065,.071),0,.16,u(-.27,.27),2)
     }
   }else{
     for(let k=0;k<3;k++){
       let b=a+k*1.85+u(-.25,.25)
       let w=u(1.18,2.51)*r
       let p=center.clone().addScaledVector(side(b),u(-.38,.38)*r)
       p.y+=u(-.28,.19)*r
       g.layer(p,b,u(.22,1.27),w,w*u(.423,.7),floor(u(0,4)),1,bias+u(-.087,.063),0,.17,u(-.203,.203),2)
     }
   }
 }
}
// Fan out ragged sprays at the outer twigs. The last few leaves are small
// enough to stand clear of the big, painted masses when viewed against the sky.
function fringes(tree,buds,shoots){
 const u=random(245903)
 for(let [x,y,z,a,r,rank,tip] of buds){
   if(y<15.||rank<0||tip!==0&&tip!==3&&u()>.51)continue
   const p=V(x,30+y,z)
   if(Math.hypot(x,z)<22&&y<42.3&&y>24.3)continue
   let m=tip===0?11:tip===3?2:4
   for(let j=0;j<m;j++){
     let b=a+j*2.399+u(-.38,.38)
     let dir=radial(b),X=side(b)
     let length=r*u(.692,.913)
     let q=p.clone().addScaledVector(dir,length).addScaledVector(Y,r*u(-.316,.353))
     let size=u(.431,1.583)*Math.min(1.59,r*.53)
     let base=q.clone().addScaledVector(dir,-.25*size)
     let lilt=u(-.25,.43)
     // Each little spray opens into two narrower plumes.
     let value=u(-.055,.036)
     for(let k of [-1,0,1]){
       const c=q.clone().addScaledVector(X,size*.324*k).addScaledVector(Y,size*(lilt-.121*abs(k)))
       let w=(k?u(.5,.863):u(.895,1.25))*size
       tree.layer(c,b+k*1.064+u(-.36,.29),u(.291,1.27),w,w*u(.531,.768),floor(u(0,4)),k?1:0,value,-1,.138,u(-.41,.426),1,.68)
     }
     const offset=p.clone().lerp(base,.64).addScaledVector(X,.141*size)
     const stalk=Math.min(.047,.016+.022*size)
     const end=q.clone().addScaledVector(Y,size*lilt)
     shoots.blade(p,offset.clone().sub(p),X.clone().multiplyScalar(stalk),.166,.63,3,.046)
     shoots.blade(offset,end.clone().sub(offset),X.clone().multiplyScalar(stalk*.65),.206,.611,3,.15)
     if(j%2===0&&size>.511)shoots.sprig(end,b,size*.555,u())
   }
 }
}
const vs=breezeGL+`attribute vec4 foliage;attribute vec2 flex;
 varying vec3 pos,n;varying vec2 v;varying vec4 info;varying float span;
 uniform float tm;
 void main(){
   v=uv;pos=position;n=normal;info=foliage;span=flex.y;
   float wind=dot(position.xz,vec2(.151,.093));
   float curl=sin(dot(position.xy,vec2(.58,.24))-tm*1.74+foliage.w*.23);
   float wave=.56*sin(wind-tm*1.23)+.31*sin(wind*.631-tm*.834)+.18*curl;
   float flutter=sin(dot(position.xz,vec2(2.14,1.67))-tm*4.3+foliage.w);
   float crest=breath(position.xz,tm+.041*(position.y-30.));
   float yieldToWind=flex.x*(.42+crest);
   float crown=smoothstep(41.,69.,position.y);
   pos.x+=yieldToWind*(.66*wave+.151*flutter)+flex.x*.743*crest;
   pos.y+=yieldToWind*(.21*curl+.22*wave+.138*flutter);
   pos.z+=yieldToWind*(.33*wave+.133*curl)+flex.x*.61*crest;
   pos.xz+=vec2(.86,.69)*crown*crest;
   if(foliage.z>4.5&&foliage.z<5.5&&foliage.x>1.5){
     float tip=1.-(uv.y-.5)*2.;
     pos+=willowWind(position,tip,tm);
     pos.z+=.068*tip*flutter*crest;
   }
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`
const sampleGL=`
 uniform sampler2D camphor,sprigs,varieties,canopy;
 varying vec3 pos,n; varying vec2 v; varying vec4 info;varying float span;
 vec4 foliageColor(){
  vec4 leaf=info.x<.5?texture2D(camphor,v):info.x<1.5?texture2D(sprigs,v):info.x<2.5?texture2D(varieties,v):texture2D(canopy,v);
  vec2 pad=abs(fract(v*2.)-.5);
  leaf.a*=1.-smoothstep(info.x>2.5?.39:.439,.491,max(pad.x,pad.y));
  return leaf;
 }
`
const fs=sampleGL+`
 vec3 leaves(float g){
   vec3 c=mix(vec3(.027,.101,.116),vec3(.064,.224,.201),smoothstep(.0,.32,g));
   c=mix(c,vec3(.162,.37,.225),smoothstep(.2,.515,g));
   c=mix(c,vec3(.339,.551,.217),smoothstep(.415,.69,g));
   c=mix(c,vec3(.61,.759,.274),smoothstep(.61,.87,g));
   c=mix(c,vec3(.888,.904,.415),smoothstep(.84,1.13,g));
   return c;
 }
 void main(){
   vec3 plane=normalize(cross(dFdx(pos),dFdy(pos)));
   vec4 texel=foliageColor();if(texel.a<.347)discard;
   float rangeToEye=distance(pos,eye);
   if(rangeToEye<21.&&pilotSight.w>.5){
      float room=sprayRoom(pos,eye);
      if(room<.999 && texel.a-.34<(1.-room)*(.689+.494*noise(pos.xz*5.19+pos.y*.48)))discard;
   }
   if(rangeToEye<max(span*2.,3.) && span>.55){
      float stipple=noise(pos.xz*4.87+pos.y*.57);
      float dissolve=smoothstep(span*.415,span*1.26,rangeToEye);
      float incidence=abs(dot(plane,normalize(eye-pos)));
      dissolve*=mix(smoothstep(.014,.25,incidence),1.,smoothstep(span,span*2.,rangeToEye));
      if(texel.a-.35<(1.-dissolve)*(.695+.59*stipple))discard;
   }
   vec3 N=normalize(n);
   float luma=dot(texel.rgb,vec3(.28,.615,.105));
   float brush=smoothstep(.113,.83,luma);
   float depth=leafCover(pos+.38*light);
   float sun=exp(-.18*depth);
   float sky=.47+.53*dot(N,light);
   if(info.z>.5){
      float k=info.z;
      if(rangeToEye<47.){
        float incidence=abs(dot(plane,normalize(eye-pos)));
        if(incidence<.232){
          float lace=noise(pos.xz*8.58+pos.y*2.07);
          float thicken=1.-smoothstep(23.,47.,rangeToEye);
          if(texel.a<.347+thicken*(1.-smoothstep(.024,.232,incidence))*(.711+.63*lace))discard;
        }
      }
      // Resolve the edges of elm and silver birch sprays into smaller flecks of light.
      if(k<2.5&&rangeToEye<27.&&span>.42){
        vec2 uv=fract((v*2.+info.w)*2.33);
        vec2 sub=(floor(v*2.)+.028+uv*.944)*.5;
        vec4 filigree=textureLod(sprigs,sub,clamp(log2(rangeToEye*.31),.0,4.));
        float local=1.-smoothstep(10.,27.,rangeToEye);
        float age=.58*filigree.g+.33*filigree.r+.09*filigree.b;
        float pore=noise(uv*11.19+info.w*.69);
        float lacy=(1.-filigree.a)*.531+pore*.469;
        if(lacy*local>texel.a*.55+(k>1.5?.237:.247))discard;
        brush+=local*(.32*(age-.473)*filigree.a+.119*(pore-.5)+.065*(filigree.a-.49));
      }
      float glint=hardShadow(pos+.17*light)*mix(.32,1.,exp(-.41*depth));
      float diffuse=.13+.5*sky+.37*glint;
      float key=brush*.466+info.y+.35*diffuse+.09*glint;
      vec3 leafTone=leaves(key);
      leafTone=mix(leafTone,texel.rgb*(.57+.53*diffuse),.28);
      if(k<1.5)leafTone*=vec3(1.11,1.,.89);
      else if(k<2.5)leafTone=leafTone*vec3(.85,1.02,1.18)+vec3(.048,.046,.059);
      else if(k<3.5)leafTone=mix(leafTone,texel.rgb,.359)*vec3(.76,.948,1.14);
      else if(k<4.5)leafTone=leaves(key-.105)*vec3(.746,.923,1.13);
      else if(k<5.5){
        float sideLight=pow(max(0.,dot(normalize(pos-eye),light)),3.);
        float dry=info.x>1.5?1.-(v.y-.5)*2.:.14;
        float wash=noise(vec2(.006*pos.y+pos.x*.59+pos.z*.28,pos.y*.337-pos.z*.46));
        float gradient=.127*(wash-.593)+.084*(dry-.54);
        leafTone=mix(leaves(key+gradient-.034),texel.rgb,.32)*vec3(.89,.96,1.047);
        leafTone+=vec3(.044,.059,.082)*(1.-glint*.66);
        leafTone+=vec3(.136,.117,.036)*glint*sideLight;
      }
      else if(k<6.5&&info.x>1.5){
        vec3 petals=texel.rgb*vec3(1.057,.975,1.02);
        petals=mix(petals,vec3(1.,.799,.786),.37*smoothstep(.64,.759,luma));
        leafTone=petals*(.68+.347*diffuse)+vec3(.11,.054,.044)*smoothstep(.54,.79,luma);
      }else if(k>7.5)leafTone*=vec3(.97,.961,.868);
      leafTone=leafTone*mix(vec3(.81,.89,.97),vec3(1.08,1.04,.968),glint)+vec3(.027,.041,.061)*(1.-glint);
      gl_FragColor=vec4(air(leafTone,pos),.38);return;
   }
   float cut=abs(dot(plane,normalize(eye-pos)));
   if(cut<.13&&rangeToEye<74.&&texel.a<.39+(.13-cut)*6.)discard;
   float young=0.;
   if(rangeToEye<46.&&span>1.13){
      float blend=1.-smoothstep(13.,46.,rangeToEye);
      vec2 leafUV=v*min(13.5,2.734+span*1.73)+info.w*.772;
      vec2 pn=floor(leafUV);
      vec2 q=fract(leafUV);
      vec4 detail=textureGrad(sprigs,.017+.467*q+vec2(.5*mod(pn,2.)),dFdx(leafUV)*.467,dFdy(leafUV)*.467);
      float partial=detail.a*(1.-smoothstep(.32,.5,max(abs(q.x-.5),abs(q.y-.5))));
      if(texel.a<.358+blend*(.54-.41*partial)*smoothstep(2.,5.2,span))discard;
      float fine=mix(.31,detail.g,partial);
      young=blend*smoothstep(.495,.807,fine);
      brush+=blend*(.33*(fine-.431)+.126*(partial-.33));
   }
   vec3 sphere=(pos-vec3(1.,67.,-3.))/vec3(51.,26.,46.);
   float exposed=clamp(.26+.69*dot(sphere,light)+.17*sphere.y,0.,1.);
   float val=.265*exposed+.206*sun+.137*sky+.401*brush+info.y-.104;
   vec2 pigment=vec2(pos.x-.61*pos.z,pos.y+.42*pos.z);
   float wash=.54*noise(pigment*.079)+.27*noise(pigment*.21)+.19*noise(pigment*.64);
   val+=(.051+.17*sun)*(wash-.465)+.076*smoothstep(.53,.73,wash)*smoothstep(.41,.8,exposed);
   val+=.046*sun*brush-.056*(1.-smoothstep(.079,.251,sun));
   val+=.042*noise(pos.xz*.21+pos.y*.24);
   // Separate the folds under each bough from the broad value pattern
   // of the crown. A thin aureole catches light at the sunward rim.
   float gap=smoothstep(.227,.925,sun);
   float silver=max(0.,dot(normalize(pos-eye),light));
   float loose=smoothstep(.225,.842,texel.g);
   val+=.047*(loose-.61)+.036*(gap-.6);
   val+=.062*(smoothstep(52.,89.,pos.y)-.56)-.043;
   vec3 col=leaves(val);
   if(info.x>2.5){
      float shadow=clamp(depth/13.,0.,1.);
      vec3 dye=mix(vec3(.543,.624,.76),vec3(1.135,1.079,.832),.56*sun+.44*exposed);
      col=mix(col,dye*texel.rgb,.43);
      col*=1.-.121*shadow;
      col+=vec3(.113,.081,.032)*loose*sun*silver;
   }
   col=mix(col,texel.rgb*(.52+.47*exposed),.126);
   col+=vec3(.024,.034,.057)*smoothstep(.17,.62,wash)*(1.-exposed);
   col*=mix(vec3(.865,1.,1.121),vec3(1.062,.986,.87),smoothstep(.19,.8,wash));
   col+=vec3(.011,.025,.036)*(1.-sun);
   vec3 fresh=mix(vec3(.206,.379,.139),vec3(.856,.883,.397),sun);
   float sparkle=smoothstep(.26,.89,sky)*exposed;
   col+=young*vec3(.102,.091,.021)*(.31+.69*sparkle);
   if(info.z<-.5){
      col=mix(col,fresh,.198*brush);
      col+=vec3(.088,.061,.014)*sun*smoothstep(.326,.788,brush);
   }
   float height=smoothstep(47.,89.,pos.y);
   col=mix(col,vec3(.203,.357,.272)*(1.-.22*sun),.146*(1.-height));
   col*=vec3(.934,.966,.949);
   col=mix(col,col.g*vec3(.991,.983,.645),.144+.039*height);
   gl_FragColor=vec4(air(col,pos),.279);
 }`

export function grow({add,geom,shader,paintGL,oldGrowth,sun,renderer,U,stock,models,verdure,frame,shrines}){
 const tree=new Grove(geom,random(132694))
 placeCanopy(tree,oldGrowth.buds)
 const shoots=new Shoots(random(72545))
 epiphytes(tree,oldGrowth,shoots)
 fringes(tree,oldGrowth.buds,shoots)
 const other=new Grove(geom,random(48178))
 plantDetails(stock,other,shoots)
 climbers({frame,shrines},other,shoots)
 stock.espalier(other,shoots)
 const shapes=[tree.geometry(),other.geometry()]
 // A separate sun depth map admits blue skylight under foliage and
 // preserves the opaque shadow of stone and wood.
 const pass=new T.Scene()
 const zmat=shader(vs,sampleGL+`
  void main(){if(foliageColor().a<.48)discard;gl_FragColor=vec4(1.);}
 `,{colorWrite:false})
 const mat=shader(vs,paintGL+fs,{})
 for(const g of shapes){
   add(g,mat)
   add(g,zmat,pass)
 }
 const size=2304
 let map=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType)})
 renderer.setRenderTarget(map);renderer.render(pass,sun);renderer.setRenderTarget(null)
 U.leafDepth={value:map.depthTexture}
 zmat.dispose()
 leafFall({stock,oldGrowth,add,geom,shader,paintGL,random:random(633981)})
 const showMoss=verdure({buffer:models.ledges,shoots,add,geom,shader,paintGL})
 const showShoots=shoots.mesh({add,shader,paintGL})
 return cam=>{showShoots(cam);showMoss(cam)}
}


// One light-space pattern for bark, undergrowth and paving. A moving canopy
// modulates the soft openings, not the grain of the trunk or the ground.
export const sunPoolsGL=breezeGL
export const barkGL=`
uniform sampler2D cambium,bark;
uniform highp sampler3D tufts;
vec3 heartwood(vec2 raw,vec3 p,vec3 n,float occ){
 vec2 uv=raw*vec2(1.,.86);
 uv+=.057*vec2(noise(uv*1.66),noise(uv*2.34));
 vec3 bole=texture2D(cambium,uv).rgb;
 vec3 vein=texture2D(bark,raw*vec2(1.81,1.51)+.14).rgb;
 vec3 filaments=texture2D(cambium,uv*vec2(4.,3.)+.26).rgb;
 float ca=dot(bole,vec3(.45,.43,.12));
 float cb=dot(vein,vec3(.53,.32,.15));
 float reach=length(p-eye);
 vec2 q=raw*vec2(1.93,1.48)+.11*bole.rg;
 vec3 knotted=burr(q);
 float knots=dot(knotted,vec3(.573,.367,.06));
 float val=.437*ca+.148*cb+.093*dot(filaments,vec3(.29,.57,.14))+.322*knots;
 val+=.068*(knots-.425)*(1.-smoothstep(7.,32.,reach));
 float age=noise(vec2(p.z+p.x,p.y*.73)*.416)*.56+noise(uv*3.51)*.44;
 float deep=1.-smoothstep(.19,.39,val);
 vec2 resid=vec2(texture2D(cambium,uv+vec2(.0025,0.)).r,texture2D(cambium,uv+vec2(0.,.0038)).r)-bole.r;
 // A little relief, measured along the texture rather than world Y.
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec2 du=dFdx(raw),dv=dFdy(raw);
 vec3 a=cross(dy,n),b=cross(n,dx);
 float det=dot(dx,a);
 vec3 bump=(a*dot(resid,du)+b*dot(resid,dv))*sign(det);
 vec3 m=normalize(n-6.9*bump/max(abs(det),.000001));
 float old=smoothstep(.5,.9,age+.23*deep);
 float root=(1.-smoothstep(32.,40.,p.y));
 float film=.25*age+.166*cb+.25*noise(p.xz*.56+p.y*.44)+.188*root+.141*m.y+.11*deep;
 float freckle=textureLod(tufts,p*.163,0.).x-.5;
 float wool=textureLod(tufts,p*.717,0.).x-.5;
 vec2 pad=vec2(p.x+.334*p.y,p.z-p.y*.538)*.35;
 vec3 cushion=pillow(pad+.085*vein.rg);
 float green=dot(cushion,vec3(.47,.429,.101));
 float chance=.373+.267*n.y+.119*cos(p.x+p.z*.719)+.135*sin(p.x*1.549-p.z*1.361+(p.y-30.)*.529)+.178*cos(p.x*.564-p.z*.344+.889*(p.y-30.))+.144*sin(.608*p.x+.51*(p.y-30.)+.54*p.z);
 float bank=smoothstep(.583,.71,.412*chance+.594*film+.132*freckle+.147*wool+.376*(green-.31));
 float moss=max(bank,smoothstep(.579,.742,film+.21*freckle+.186*wool+.17*(green-.471)));
 moss*=mix(.66,1.,root);
 float h=leafCover(p);
 float dapple=shafts(p);
 float shadow=hardShadow(p+n*.108);
 float ambient=clamp(occ*.88+.076,0.,1.);
 float leaf=exp(-h*.078);
 float sun=shadow*mix(leafRay(p,h),1.,.252*leaf);
 float nl=dot(light,m);
 float warm=(.83*smoothstep(-.22,.84,nl)+.17*max(0.,nl));
 float rim=pow(1.-abs(dot(normalize(p-eye),n)),2.8);
 float sunlit=clamp(sun*warm+.125*dapple+.057*rim,0.,1.);
 float grain=smoothstep(.181,.726,val);
 vec3 pool=mix(vec3(.041,.072,.119),vec3(.326,.278,.21),grain);
 pool+=vec3(.087,.091,.068)*smoothstep(.48,.78,ca)*(.51+.49*age);
 pool=mix(pool,vec3(.18,.254,.247)*(.81+grain*.61),old*.41);
 pool*=.84+.19*smoothstep(-.57,.65,n.y);
 vec3 copper=mix(vec3(.224,.14,.083),vec3(.907,.681,.399),grain);
 copper+=vec3(.111,.157,.148)*smoothstep(.54,.8,ca);
 vec3 wood=mix(pool,copper,sunlit);
 float blade=.49*age+.21*ca+.23*cb+.23*freckle+.22*wool;
 vec3 lichen=mix(vec3(.068,.204,.138),vec3(.339,.477,.18),smoothstep(.19,.77,blade));
 lichen*=mix(vec3(.77,.81,.97),vec3(1.29,1.33,1.13),sunlit);
 lichen+=vec3(.23,.154,.02)*smoothstep(.5,.71,blade)*sunlit;
 vec3 tuftsColor=cushion*mix(vec3(.621,.742,.792),vec3(1.18,1.26,.972),sunlit);
 tuftsColor+=.073*(1.-sunlit)*vec3(.49,.953,1.168);
 wood*=.93+.179*knots;
 wood+=vec3(.052,.017,-.016)*grain;
 vec3 carpet=mix(lichen,tuftsColor,.572);
 carpet=mix(carpet,carpet.g*vec3(.835,.884,.546),.21);
 wood=mix(wood,carpet,moss*.895);
 wood=mix(wood,vec3(.716,.772,.521)*(.51+.46*sunlit),smoothstep(.71,.93,film+freckle*.46)*smoothstep(.13,.29,wool));
 wood*=.837+.163*smoothstep(30.,30.46,p.y);
 // The occluded faces receive a thin, cool reflection from the ponds
 // and a green bounce from the lawn. Broken, warm patches are strongest
 // on upward-facing plates of bark and around the inner branch crotches.
 float high=smoothstep(32.,49.,p.y);
 float lift=smoothstep(-.384,.884,m.y);
 float leaflight=smoothstep(.16,.94,dapple);
 float open=smoothstep(.17,.94,ambient);
 float coldrim=pow(1.-clamp(abs(dot(normalize(p-eye),m)),0.,1.),1.76);
 float mosslight=moss*(1.-sunlit)*open;
 vec3 cool=vec3(.007,.042,.063)*(.29+.63*lift)*(.741+.42*high);
 vec3 poolWarm=vec3(.174,.107,.018)*(.68+.34*grain)*(1.-.54*sunlit);
 vec3 wetSky=vec3(.073,.095,.09)*coldrim*high*(.45+.55*lift);
 wood+=open*(cool*(1.-sunlit)+wetSky+poolWarm*leaflight*lift*.874);
 wood+=mosslight*vec3(.079,.104,.054)*(.308+.692*dapple);
 wood+=vec3(.037,.039,.048)*rim;
 wood*=.896+.16*noise(p.xz*1.1+p.y*.36)+.067*dapple;
 return wood*(.32+.68*ambient);
}
`
