import * as T from 'three'
import {rng} from '../../v2/造型.js'
import {sanctum,deckWidth,pathX} from '../中轴.js'
import {stoneBeam} from './投光.js'
import {cos,sin,PI,tau,v} from './造型.js'

// Each tuft contains curved, tapering blades. Broad, low blades and
// thin rushes have different bends. The seed heads are small solid husks.
function tuft(kind){
 const R=rng(10931+kind*901),blade=kind===0,flower=kind===3
 const pos=[],col=[],idx=[]
 function pt(x,y,z,t,side,tint){
   pos.push(x,y,z);col.push(t,side,tint)
 }
 const count=[13,19,16,4][kind]
 for(let i=0;i<count;i++){
   const angle=tau*i/count+R(-.42,.42)
   const lean=R(.05,1)**1.34
   const height=R(.76,1.11)*(1-.26*lean)
   const width=flower?.006:blade?R(.052,.091):R(.014,.032)
   const tilt=R(-.63,.63),sweep=(blade?.43:flower?.16:.26)+lean*(blade?.84:flower?.21:.47)
   const bend=R(.03,.3),tint=R(0,1)
   const x=R(-.138,.138),z=R(-.132,.132),twist=R(-1.37,1.37)
   const steps=flower?4:blade?4:5
   let X,Y,Z
   for(let j=0;j<=steps;j++){
     const t=j/steps,u=angle+tilt*t
     const d=sweep*(.24*t+.76*t*t)
     X=x+cos(u)*d;Y=height*(t-bend*t*t*t);Z=z+sin(u)*d
     const w=width*(flower?1-.48*t:(1-t)*(.85+1.54*t))
     const a=angle+twist*t+.74
     const k=pos.length/3
     for(const s of [-1,1])pt(X-sin(a)*w*s,Y+s*w*.22,Z+cos(a)*w*s,t,s,tint)
     if(j){
       idx.push(k-2,k-1,k)
       if(flower||j<steps)idx.push(k-1,k+1,k)
     }
   }
   if(!flower)continue
   const h=R(.098,.179)
   for(let j=0;j<6;j++){
     const a=j*2.4+i,offset=h*j/7
     const r=.026*(1-.089*j),base=pos.length/3
     const x=X+offset*.28*cos(angle),z=Z+offset*.28*sin(angle)
     pt(x,Y+offset,z,.8,0,1.45)
     for(let i=0;i<3;i++){
       pt(x+r*(cos(a)+.46*cos(i*tau/3)),Y+offset+.021,z+r*(sin(a)+.46*sin(i*tau/3)),.93,0,1.45)
     }
     pt(x+r*1.65*cos(a),Y+offset+h*.41,z+r*1.65*sin(a),1,0,1.45)
     for(let i=0;i<3;i++)idx.push(base,base+i+1,base+1+(i+1)%3,base+4,base+1+(i+1)%3,base+i+1)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(idx)
 return g
}

function meadowMaterial({active:powerUp,airTime,foot,companion,stone}){
 return new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:{powerUp,airTime,foot,companion,origin:stone.uniforms.origin},
   vertexShader:`
    ${stoneBeam}
    uniform float powerUp,airTime;
    uniform vec3 foot,companion,origin;
    varying vec3 paint;
    void main(){
      vec3 base=instanceMatrix[3].xyz;
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      // Each husk follows the tip of its own stem even at full bend.
      float t=color.b>1.?1.:color.r;
      float ripple=.21*sin(base.x*1.06+base.z*.83+.53*airTime)+.13*sin(base.z*2.7+base.x*.67-.91*airTime);
      float airy=.51+.43*sin(base.x*.78+base.z*.59+.6*airTime);
      p.x+=ripple*t*t*(.56+.47*airy);
      p.z+=t*t*.089*sin(.73*base.x+.87*base.z+airTime*1.09);
      // Rushes part in the narrow space between the walker and the eye.
      // Keep their roots still and leave tall grass beyond the walker.
      vec2 sight=cameraPosition.xz-origin.xz-foot.xz;
      vec2 stepAway=base.xz-foot.xz;
      float frac=clamp(dot(stepAway,sight)/max(dot(sight,sight),.001),0.,1.);
      vec2 away=stepAway-frac*sight;
      float bend=1.-smoothstep(.76,1.71,length(away));
      bend*=1.-smoothstep(8.,19.,length(sight));
      // The second traveller brushes only the stems within reach.
      vec2 beside=base.xz-companion.xz;
      float part=(1.-smoothstep(.16,.91,length(beside)))*(1.-smoothstep(.53,1.9,abs(base.y-companion.y)));
      if(part>bend){away=beside;bend=part;}
      p.y=mix(p.y,base.y+.12*(p.y-base.y),bend);
      p.xz+=away*inversesqrt(dot(away,away)+.07)*bend*t*t*.78;
      float tint=.5+.5*sin(base.x*39.4+base.z*19.51);
      float light=.473+.811*exp(-.00047*dot(p.xz,p.xz))*(.45+.61*powerUp);
      vec3 root=vec3(.017,.055,.061);
      vec3 peak=mix(vec3(.091,.337,.301),vec3(.476,.567,.277),tint);
      vec3 c=mix(root,peak,pow(t,1.17)*(.72+.3*color.b));
      c*=.81+.174*color.g+.14*ripple+.34*airy;
      c+=vec3(.051,.186,.28)*t*t*light*(.66+.37*color.g);
      if(color.b>1.)c=mix(vec3(.46,.51,.218),vec3(1.,.877,.524),tint)*color.r;
      float bleed=rootGap(p,airTime)*stonePulse(airTime)*t*t*(.44+.56*powerUp);
      float lit=smoothstep(.66,1.,light)*(.21+.79*smoothstep(-.63,.931,color.g));
      c+=vec3(.141,.475,.601)*bleed*lit;
      vec3 world=(modelMatrix*vec4(p,1.)).xyz;
      float d=length(cameraPosition-world);
      float gold=powerUp*exp(-.28*length(base.xz-vec2(${sanctum.console.x.toFixed(2)},${sanctum.console.z.toFixed(2)})));
      paint=mix(c*light+vec3(.23,.112,.019)*t*gold,vec3(.047,.108,.135),min(.78,d*d*.000064));
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
   fragmentShader:`varying vec3 paint;void main(){gl_FragColor=vec4(paint,1.);}`
 })
}


// The same planted positions darken the stone under each tuft, so the
// mineral crust and the mass of grass stay aligned from every viewpoint.
export function overgrowth(group,kit){
 const R=rng(7203),mat=meadowMaterial(kit),plants=[[],[],[],[]]
 const mask=new Uint8Array(144*336)
 const {deck,console:slab}=sanctum
 function ground(x,z,w){
   const a=(x+18)*4,b=(z-16)*4,t=w*4
   for(let j=Math.floor(b-t);j<=b+t;j++)for(let i=Math.floor(a-t);i<=a+t;i++){
     const k=i+j*144,d=((i+.5-a)**2+(j+.5-b)**2)/(t*t)
     if(d<1&&i>=0&&i<144&&j>=0&&j<336)mask[k]=Math.max(mask[k],255*(1-d))
   }
 }
 function plant(x,z,h,kind){
   if(z<18.36||z>93||Math.abs(x)>deckWidth(z)-.63)return
   const dx=x-slab.x,dz=z-slab.z
   const u=dx*cos(slab.angle)-dz*sin(slab.angle),f=dx*sin(slab.angle)+dz*cos(slab.angle)
   if(Math.abs(u)<2.55&&Math.abs(f)<1.94)return
   const trail=Math.abs(x-pathX(z))
   const limit=1.06+.33*cos(z*1.25)+.18*sin(z*3.11)
   if(trail<limit-.48)return
   if(trail<limit)h=Math.min(.22,h)
   else if(trail<limit+.59)h*=.58
   if(f>1.9&&Math.abs(u)<2.97)h=Math.min(h,R(.23,.68))
   if(Math.abs(x-2.5)<1.32&&z>37&&z<43.5)h=Math.min(h,.36)
   if(z>=36&&z<51&&x>0&&x<5.8)h=Math.min(h,.64+.12*Math.abs(z-39))
   if(h<.5)kind=0
   const extent=kind===0?Math.min(.82,h*1.4):kind===3?.85:R(.87,1.21)
   // A worn branch in the paving leads to the inclined black stone.
   // Keep the distant reed beds and their random placement unchanged.
   const side=Math.abs(x-slab.x+dz*(.402+.024*dz))
   const edge=T.MathUtils.smoothstep(side+.09*sin(2.8*z),.9,1.96)
   const fringe=dz>0&&dz<10.6?edge:1
   const w=extent*(.25+.75*fringe)
   const height=h*fringe+Math.min(.097,h)*(1-fringe)
   const m=new T.Matrix4().makeRotationY(R(0,tau)).scale(v(w,height,w))
   m.setPosition(x,deck-.019,z)
   plants[kind].push(m)
   ground(x,z,(.48+w*.62)*(.18+.82*fringe))
 }
 function drift(x,z,w,d,h,count){
   for(let j=0;j<count;j++){
     const a=R(0,tau),r=Math.sqrt(R(0,1)),X=x+cos(a)*w*r,Z=z+sin(a)*d*r
     const family=j%6===1?0:j%2+1
     const height=h*R(.65,1.17)*(1.25-.46*r*r+.17*sin(3*X+Z))
     plant(X,Z,height*(family===0?.4:1),family)
     if(j%8===2)plant(X+.12,Z+.15,height*1.26,3)
     if(j%3===0)plant(X+R(-.32,.32),Z+R(-.32,.32),R(.24,.69),0)
   }
 }
 // Pockets of sedge at the low end, higher rushes in the wet hollows
 // around the tree. Break the margins with a few isolated stands.
 for(const p of [
   [-6.1,22,4.8,4.2,2.33,96],[4.6,21.7,4.8,2.9,2.44,89],
   [-11.1,30.9,4.1,9.4,2.34,91],[11.8,34.7,3.7,10,2.56,117],
   [-5.1,30.7,3.7,7.6,2.41,144],[4.2,28.8,4.94,4.76,2.27,115],
   [-5.5,37.8,3.5,4.7,1.92,69],[7.8,36,2.29,5.2,1.73,57],
   [1.83,34.4,2,3.8,1.49,54],[-3.93,44.3,2.62,3.64,2.07,83],
   [8.75,43.4,5.74,3.6,1.58,77],[4.54,46.7,2.92,3,1.96,54],
   [-7.42,47.3,3.17,4.52,1.69,57],[-4.32,55.6,1.65,7.2,1.44,63],
   [3.62,52.3,2.8,3.6,1.44,44],[4.79,63.2,1.51,5.61,1.39,39],
   [-4.02,71.5,1.81,5.43,1.58,47],[4.01,76.6,1.43,4.3,1.62,36],
   [-4.63,87.7,1.23,4.8,.97,31],[4.67,88.44,1.63,5.22,1.45,38]
 ])drift(...p)
 for(const s of [-1,1]){
    for(let i=0;i<31;i++){
       const z=R(24,45),x=s*(R(4.66,8.47)+cos(.87*z))
       plant(x,z,R(1.59,3.12),3)
    }
 }
 for(let i=0;i<77;i++){
    const a=R(-1.2,1.34)
    plant(slab.x+2.41*sin(a),slab.z+2.18*cos(a),R(.19,.54),0)
 }
 for(let i=0;i<128;i++){
   const z=18.18+3*Math.floor(R(1,24))+R(-.08,.09)
   plant(R(-4.8,4.8),z,R(.14,.46),0)
 }
 drift(-.17,19.3,3.2,.88,2.59,38)
 const carpet=new T.DataTexture(mask,144,336,T.RedFormat)
 carpet.minFilter=carpet.magFilter=T.LinearFilter
 carpet.needsUpdate=true
 kit.stone.uniforms.carpet.value=carpet
 return plants.map((a,i)=>{
   const m=new T.InstancedMesh(tuft(i),mat,a.length)
   m.name=['伏地阔叶','长叶莎草','高芒草','草穗'][i]
   a.forEach((q,j)=>m.setMatrixAt(j,q))
   m.computeBoundingSphere()
   group.add(m)
   return m
 })
}
