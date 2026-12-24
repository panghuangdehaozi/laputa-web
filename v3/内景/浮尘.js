import * as T from 'three'
import {rng} from '../../v2/造型.js'
import {sanctum} from '../中轴.js'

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
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('mote',new T.Float32BufferAttribute(color,4))
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{powerUp:kit.active,airTime:kit.airTime},
   vertexShader:`attribute vec4 mote;varying vec4 tint; uniform float powerUp,airTime;
   void main(){
     float phase=airTime*(.24+.3*mote.w)+position.x*5.43+position.z*.81;
     vec3 drift=vec3(sin(phase),.82*sin(.71*phase),.44*cos(1.17*phase));
     vec4 here=modelViewMatrix*vec4(position+drift*(mote.r>.8?.21:.63),1.);
     float d=-here.z;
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
 dust.name='微光中的浮尘'
 group.add(dust)
}
