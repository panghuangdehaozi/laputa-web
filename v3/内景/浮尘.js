import * as T from 'three'
import {rng} from '../../v2/造型.js'
import {sanctum,shrine,portal,stepAt,stations} from '../中轴.js'

// The blue hollow catches suspended dust. Positions and intensity stay
// fixed in world space as the camera moves.
export function motes(group,kit){
 const R=rng(873),points=[],color=[],{console:stone,deck}=sanctum
 for(let i=0;i<1640;i++){
   const x=R(-42,42),y=R(deck+.1,27),z=R(-10,86)
   const brightness=R(.14,.71)*Math.exp(-Math.hypot(x,y,z*.68)*.026)
   points.push(x,y,z)
   color.push(.59,.96,1,brightness)
 }
 for(let i=0;i<80;i++){
   points.push(stone.x+R(-3.3,2.8),deck+R(.28,5.71),stone.z+R(-1.6,3.3))
   color.push(1,.79,.42,R(.11,.29))
 }
 drift(group,kit.active,kit.airTime,points,color,'微光中的浮尘')
}

// A single cloud, shared by the exterior doorway and interior cameras.
// The motes inherit the same clock on both sides of the threshold.
export function glints(group,time,floor){
 const R=rng(20834),points=[],color=[]
 for(let i=0;i<1040;i++){
   const h=R(.19,21),x=R(-9,12)-h*.285,z=R(-284,-197)
   const light=Math.exp(-.022*(x+h*.285)**2-.014*((z+5)%18+9)**2)
   points.push(x,floor+h,z)
   color.push(1,.831,.458,R(.117,.515)*(.37+.81*light))
 }
 return drift(group,{value:1},time,points,color,'拱顶下的金尘')
}
// Fine dust in the shaft between the drum and its inlaid dial.
export function sparks(group,time,y){
 const R=rng(2327),points=[],color=[]
 for(let i=0;i<226;i++){
   const a=R(0,Math.PI*2),h=R(.63,11.51)
   const r=R(.12,1.16)*(3.1-.177*h)
   points.push(r*Math.sin(a),y+h,r*Math.cos(a))
   color.push(...(i%5?[.44,.91,1]:[1,.74,.39]),R(.09,.384))
 }
 return drift(group,{value:1},time,points,color,'机轴上的蓝尘')
}

export function pollen(group,time){
 const R=rng(8303),points=[],color=[]
 function dust([x,y,z],amount,spread,h){
    for(let j=0;j<amount;j++){
       const f=R(.07,.36)
       points.push(x+R(-spread,spread),y+R(.5,h),z+R(-spread,spread))
       color.push(1,.92,.61,f)
    }
 }
 for(let i=0;i<3;i++)dust(portal(0,0,16.4+8.91*i),43,3.72,6.32)
 for(let i=4;i<66;i+=8)dust(stepAt(stations.forest+i),52,6.21,9)
 dust(shrine(-1,0,66),211,10.6,14)
 drift(group,{value:1},time,points,color,'窗下的花粉')
}

function drift(group,powerUp,airTime,points,color,name){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('mote',new T.Float32BufferAttribute(color,4))
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{powerUp,airTime},
   vertexShader:`attribute vec4 mote;varying vec4 tint; uniform float powerUp,airTime;
   void main(){
     float phase=airTime*(.24+.3*mote.w)+position.x*5.43+position.z*.81;
     vec3 drift=vec3(sin(phase),.82*sin(.71*phase),.44*cos(1.17*phase));
     vec4 here=modelViewMatrix*vec4(position+drift*(mote.r>.8?.21:.63),1.);
     float d=-here.z/length(modelMatrix[0].xyz);
     tint=vec4(mote.rgb,mote.w*smoothstep(1.7,4.,d)*(1.-smoothstep(36.,91.,d)));
     tint.w*=.88+.32*sin(phase*2.);
     if(mote.r>.8)tint.w*=powerUp;
     gl_PointSize=clamp(2.+68.*mote.w/max(d,1.),1.4,5.);
     gl_Position=projectionMatrix*here;
   }`,
   fragmentShader:`varying vec4 tint;void main(){
     float f=length(gl_PointCoord-.5);
     gl_FragColor=vec4(tint.rgb,tint.w*(1.-smoothstep(.12,.5,f)));
   }`
 })
 const dust=new T.Points(g,material)
 dust.name=name
 group.add(dust)
 return dust
}
