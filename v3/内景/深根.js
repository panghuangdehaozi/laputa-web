import * as T from 'three'
import {axis,crystal as gem,keel,rings,tree,hall,groundM,unitM,machinery} from '../中轴.js'
import {batch,mesh,v,PI,cos,sin,tau,abs,max,easeRoots} from './造型.js'
import {towers} from '../../v2/庭院.js'
import {rng} from '../../v2/造型.js'

// The bark continues from the same collar as the upper hall. The primary
// roots part around the machine room, enclose the crystal on the level
// below it, then fan out again in the bottom of the shell.
const wrap=a=>Math.atan2(sin(a),cos(a))
// Upper knots sit outside the machine drum until below its floor.
const exitH=machinery.floor-gem.y
export const knotH=[-43,-31,-22,-16,-10,0,9,16,21,27,exitH-11,exitH-3,exitH+10]
const skirt=machinery.r+22
function part(a,opening,i){
 const angle=wrap(a)
 if(!opening||abs(angle)>1.5)return angle
 const side=i<7?1:-1
 return side*max(opening,angle*side)
}
export function aroundStone(i,t){
 const a=i*tau/13,j=i*17.14,w=sin(j)
 const h=knotH[t]
 let ang=wrap(a)+(.095+.021*w)*sin(h*.17+j)+h*.0085+.22*w
 const aperture=(1-T.MathUtils.smoothstep(abs(h),4,28))
 // Splay the two bundles to either side. Avoid tying roots across the
 // centre of the visible stone when the viewer is in the southern cleft.
 const side=i<7?1:-1
 const parting=i===0?.82:i===12?.96:i===1?1.14:1.08
 ang+=side*aperture*max(0,parting-side*ang)+.105*sin(h*.18+i)*aperture
 if(t>=10)ang=part(ang,t===10?.73:.96,i)
 const span=[36,26,11,7.7,10.9,16.7,11.7,8.1,8.9,13,33,skirt-5,skirt][t]
 // A broader gap in front reveals the two tips of the crystal.
 const gap=(i===0||i===12)&&abs(h)<24?1.16:1
 const d=(span+.71*w)*gap
 return [gem.x+sin(ang)*d,gem.y+h,gem.z+cos(ang)*d]
}
export function heart(group){
 const bark=batch({bark:true}),R=rng(37216)
 const at=(a,y,r)=>[axis[0]+sin(a)*r,y,axis[1]+cos(a)*r]
 const lines=[]
 const neck=[
   [39,2,15.5],[44,-32,14],[39,-74,12],[49,-127,12],[41,-190,10],
   [50,keel.y+79,9.8],[54,keel.y+43,9.5],[62,keel.y+18,9],
   [skirt-3,keel.y-3,8],[skirt,machinery.ceiling-14,7.5]
 ]
 const start=neck.length,end=start+knotH.length-1
 const rootRng=rng(60142)
 for(let i=0;i<13;i++){
   const a=i*tau/13
   const pts=[],w=[],col=[0x81735a,0x64593e,0x78724c,0x847151][i%4]
   const thick=R(.85,1.17)
   for(const [d,y,t] of neck){
     const open=T.MathUtils.smoothstep(keel.y-y,-90,-4)
     const angle=a+.27*sin(i*14.1+y*.021)
     pts.push(at(part(angle,open*(.92+.11*sin(i*12.34)),i),y,d+R(-3,3)))
     w.push(t*thick)
   }
   for(let j=knotH.length-1;j>=0;j--){
     pts.push(aroundStone(i,j));w.push([3.5,4.1,2.6,2.2,1.9,2.2,2.1,2.4,3.1,4.4,4.5,4.8,5.1][j]*thick)
   }
   // Some strands plunge almost vertically, others spread into the lower
   // vault. Each tip has its own termination a little above the shell.
   const spread=rootRng(6,72)
   const twist=rootRng(-.49,.51)
   const stop=keel.y-keel.r+(i%4===0?10:rootRng(16,58))
   const top=pts.at(-1)[1]
   for(let j=1;j<=8;j++){
     const u=j/8,s=Math.sin(PI*u)
     const d=36*(1-u)+spread*u+s*(rootRng(-5,6)+19*cos(i*3.76))+.8
     const y=top+u*(stop-top)
     const ang=a-.33+twist*u+.19*sin(i*1.91+.91*j)
     pts.push(at(ang,y,max(4,Math.min(d,Math.sqrt((keel.r-9)**2-(keel.y-y)**2)))))
     w.push(thick*(.055+4.3*(1-u)**.64))
   }
   lines.push(pts)
   bark.tube(pts,w,col,17,pts.length*6,i,.087)
   for(let k=0;k<5;k++){
     const smaller=pts.map(([x,y,z],j)=>{
       const angle=a+1.256*k+.34*j+.72*sin(j*2.2+k)
       const d=w[j]*(1+.14*cos(j+k))
       return [x+d*sin(angle),y+1.5*cos(j+2*k),z+d*cos(angle)]
     })
     bark.tube(smaller,w.map(t=>t*R(.13,.36)),k%3?0x71664e:0x8e8b64,8,pts.length*5,k)
   }
 }
 // Smaller forks split at different depths, keeping the more open gaps
 // between the large curtains of roots instead of a second bundle knot.
 for(const [i,path] of lines.entries()){
   for(let t=0;t<6;t++){
     const k=end+Math.floor(rootRng(0,5)),fork=[path[k]],width=[rootRng(.68,2.6)]
     const direction=t*tau/6+i,reach=rootRng(7,38)
     const last=path.at(-1)[1]+rootRng(1,20)
     for(let j=1;j<=8;j++){
       const u=j/8
       const [x,,z]=path[k+Math.round(u*(path.length-1-k))]
       const h=path[k][1]+u*(last-path[k][1])
       const a=direction+.21*sin(u*9+i)
       const X=x+sin(a)*reach*u,Z=z+cos(a)*reach*u
       const factor=Math.min(1,Math.sqrt((keel.r-9)**2-(h-keel.y)**2)/Math.hypot(X,Z))
       fork.push([X*factor,h,Z*factor])
       width.push(.05+width[0]*(1-u)**.84)
     }
     bark.tube(fork,width,t%2?0x8e815d:0x675a40,7,36,i+t)
   }
 }
 // Secondary roots disappear behind the core. Each junction attaches to
 // a neighbouring larger root, and is deliberately free of the central gap.
 for(let j=0;j<91;j++){
   const i=j%13,k=start+2+Math.floor(R(0,knotH.length-4))
   if(i===12)continue
   const a=lines[i][k],b=lines[(i+1)%13][k+2]
   const mid=v(...a).lerp(v(...b),.56)
   mid.x*=1.3;mid.z*=1.3
   bark.tube([a,mid.toArray(),b],[.12,R(.24,1.1),.09],0x6e6b41,7,14,j)
 }
 // Thread smaller roots between different knots, behind the heavy
 // shoulders. Each follows its own loose helix, with short side forks
 // returning to the same stem. Leave the lit cleft open from both aisles.
 for(let i=0;i<23;i++){
    const side=i%2?1:-1,out=R(0,1),phase=R(0,tau)
    const pts=[],radii=[]
    const tip=lines[i%2?1:11][start+3]
    const foot=lines[i%2?0:12][end-1]
    for(let j=0;j<=16;j++){
       const t=j/16,u=sin(PI*t),h=27-58*t
       const twist=phase+t*(8.8+8.9*out)
       const rise=1-T.MathUtils.smoothstep(abs(h),1,21)
       const a=R(-.381,.381),turn=1.91*sin(twist)+.92*cos(twist*1.68)
       const X=side*(8.2+8.84*out+6.26*rise+turn+a)
       const Z=7.8+2.4*out+2.46*cos(twist)+1.68*sin(i+4*t)+a
       const k=T.MathUtils.smoothstep(u,0,.81)
       const x=tip[0]*(1-t)+foot[0]*t,z=tip[2]*(1-t)+foot[2]*t
       pts.push([x+(X-x)*k,gem.y+h,z+(Z-z)*k])
       radii.push((.099+.339*out)*(.84+.29*sin(twist)+.18*cos(1.36*twist))*(.26+.74*u))
    }
    const path=easeRoots(pts,.361)
    bark.tube(path,radii,i%4?0x77714a:0x546e44,9,97,i,.11,true)
    if(i%2){
       const fork=path.slice(4,12).map(([x,y,z],j)=>{
          const bend=sin(PI*j/7),angle=phase+.76*j
          return [x+side*bend*(.91+1.51*sin(angle)),y-bend*.62,z+bend*(1.32+1.67*cos(angle))]
       })
       bark.tube(fork,[.04,.174,.149,.097,.15,.124,.074,.015],0x58563f,7,41,phase,.114,true)
    }
 }
 const obj=bark.put(group)
 obj.name='主根 · 绕过机房与中枢相接，垂入半球底部'
 obj.material.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 rootP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrootP=position;')
   s.fragmentShader='varying vec3 rootP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 a=vec3(rootP.x,rootP.y+${(-gem.y).toFixed(2)},rootP.z);
    float k=1.-smoothstep(10.,35.,length(a*vec3(1.,.74,1.)));
    float ridge=.81+.13*sin(a.x*5.24+a.z*3.1+sin(a.y*.34))+.15*sin(a.x*.86+a.z*.7+a.y*.25);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.056,.19,.276),k*.49)*ridge;
   `)
 }
 return gemstone(group,obj,lines)
}
export function gemstone(group,obj,lines){
 const crystal=new T.Group()
 crystal.name='第二层 · 巨型飞行石'
 group.add(crystal);crystal.position.set(gem.x,gem.y,gem.z)
 const facet=new T.OctahedronGeometry(1).scale(gem.r,gem.h/2,gem.r)
 const color=new T.Color(),colors=[]
 for(let j=0;j<facet.attributes.position.count;j++){
   color.set([0x0850a7,0x1489d0,0x1abaca,0x0971b4,0x1b71b3,0x1066bd,0x22a8cd,0x224989][Math.floor(j/3)])
   if(abs(facet.attributes.position.getY(j))>0)color.lerp(new T.Color(0x9ffff4),.25)
   colors.push(...color.toArray())
 }
 facet.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const material=new T.MeshBasicMaterial({vertexColors:true})
 material.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 point;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npoint=position;')
   s.fragmentShader='varying vec3 point;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float y=point.y;
      float x=dot(point.xz,vec2(.961,.277));
      float cut=abs(y)/${(gem.h/2).toFixed(2)};
      float veins=.47*sin(5.1*x+sin(y*.65))+.28*cos(11.3*x+.17*y);
      float pulse=pow(max(0.,cos(2.67*y+.64*sin(y*1.33)+.17*veins)),7.);
      float width=1.25+2.28*pulse+1.1*sin(y*1.9);
      float ray=.64*exp(-x*x*2.5)+.67*pulse*exp(-pow(abs(x/max(.45,width)),4.));
      float core=exp(-abs(x)*.23)*(.26+.36*(1.-cut)+.17*veins);
      vec3 hue=diffuseColor.rgb*vec3(.19,.39,.91)*(.87+.12*veins);
      diffuseColor.rgb=hue+vec3(.011,.28,.46)*core+vec3(.13,.75,.88)*ray*(1.-cut*.85);
      diffuseColor.rgb+=vec3(.12,.37,.43)*(pow(cut,6.)+.29*exp(-abs(y)*6.2));
   `)
 }
 mesh(crystal,facet,material,false)
 const outline=new T.LineSegments(new T.EdgesGeometry(facet),new T.LineBasicMaterial({color:0x9ef5ff}))
 crystal.add(outline)
 crystal.rotation.y=gem.angle
 const light=Array.from({length:96*96},(_,k)=>{
   const r=Math.hypot(k%96-47.5,Math.floor(k/96)-47.5)/48
   return Math.round(255*max(0,1-r)**2.53)
 })
 const tex=new T.DataTexture(new Uint8Array(light.flatMap(a=>[130,240,255,a])),96,96)
 tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const star=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.20}))
 star.position.set(gem.x,gem.y,gem.z+gem.r+1);star.scale.set(36,43,1);group.add(star)
 const lamp=new T.PointLight(0x56c8ff,1070,91,2)
 lamp.position.set(gem.x,gem.y+5,gem.z+1)
 group.add(lamp)
 return {roots:obj,crystal,lines,lamp,outline,star}
}
export function cutaway(group){
 const material=new T.MeshBasicMaterial({wireframe:true,color:0x9ba892,transparent:true,opacity:.11,depthWrite:false})
 mesh(group,new T.SphereGeometry(keel.r,36,16,PI,PI,PI*.5,PI*.5).translate(0,keel.y,0),material,false)
 const lines=batch()
 const rim=(radius,y,r,color)=>{
   const pts=Array.from({length:65},(_,i)=>[radius*cos(i*PI/64),y,-radius*sin(i*PI/64)])
   lines.tube(pts,pts.map(()=>r),color,6,68,0,0)
 }
 for(const side of [-1,1]){
   const pts=Array.from({length:37},(_,i)=>[side*keel.r*cos(i*PI/72),keel.y-keel.r*sin(i*PI/72),0])
   lines.tube(pts,pts.map(()=>2.6),0xe4cfa9,8,40,0,0)
 }
 const deck=batch(),leaves=batch(),rnd=rng(455)
 for(const {r,floor:y,ceiling:w} of rings){
   rim(r,y,1.5,0xaaa78c)
   rim(r,w,1.5,0xaaa78c)
   for(let j=0;j<=104;j++){
     const a=PI*j/104
     deck.point([r*cos(a),y,-r*sin(a)],0x70877b)
     deck.point([r*cos(a),w,-r*sin(a)],0xc1c6a1)
     if(j)deck.strip(2,false)
   }
   for(let j=0;j<=32;j++){
     const a=PI*j/32
     lines.beam([r*cos(a),y,-r*sin(a)],[r*cos(a),w,-r*sin(a)],2,0x9b9e81,1.6)
   }
 }
 for(const [x,z,r,t] of towers){
   if(z>0)continue
   const y=t*unitM-groundM
   leaves.beam([x*unitM,0,z*unitM],[x*unitM,y,z*unitM],r*unitM,0xecdcb9,r*unitM,24)
   leaves.egg([x*unitM,y,z*unitM],[r*unitM,r*unitM*.8,r*unitM],0xb9754a,0,2)
 }
 const vault=[]
 for(let j=0;j<=56;j++){
   const a=j*PI/56
   vault.push([hall.rx*cos(a),hall.wall+(hall.apex-hall.wall)*sin(a),0])
 }
 lines.tube(vault,[2.4,2.4],0x96d6c0,10,60,0,0)
 // Elliptical masses are only a silhouette for the registration view.
 for(let i=0;i<125;i++){
   const a=2.4*i,k=Math.sqrt(i/125),r=rnd(31,67)
   const y=tree.top-r*.68-85*k*k-rnd(2,42)
   leaves.egg([218*k*cos(a)-14,y,172*k*sin(a)-29],[r*1.34,r*.68,r*1.1],
     [0x447449,0x71914e,0x315845,0x618b57][i%4],a,2)
 }
 leaves.egg([0,tree.top-56,0],[117,56,82],0x71914e,0,3)
 lines.put(group,{},false);leaves.put(group,{},false)
 deck.put(group,{transparent:true,opacity:.31,depthWrite:false},false)
}
