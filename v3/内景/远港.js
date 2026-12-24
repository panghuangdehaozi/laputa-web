import * as T from 'three'
import {groundM,unitM} from '../中轴.js'

// The longest sight line in the treasure nave is back through the
// seven openings. In this direction the visitor still sees the real
// port long after the camera has stopped rendering the rest of the city.
export function quayView(room,city,harbour,hour){
 const court=new T.Group()
 court.name='透过回廊的北港'
 court.scale.setScalar(unitM)
 court.position.y=-groundM
 room.scene.add(court)
 let ship
 const moving=[],forward=new T.Vector3()
 const paint=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{hour},
    vertexShader:`
       varying vec3 q,rgb;
       uniform float hour;
       void main(){
          vec4 m=modelMatrix*vec4(position,1.);
          q=m.xyz*.1;
          float k=dot(normal,vec3(.34,.81,.45));
          float light=.69+.21*k+.14*smoothstep(.02,.17,k);
          vec3 c=mix(color,sqrt(max(vec3(0.),color)),.41);
          rgb=mix(c*light,vec3(.348,.469,.517),.24);
          rgb*=mix(vec3(.93,1.,1.),vec3(1.13,.82,.68),hour);
          gl_Position=projectionMatrix*viewMatrix*m;
       }`,
    fragmentShader:`
       varying vec3 q,rgb;
       uniform float hour;
       void main(){
          // Only the upper edge of the old masonry may be seen here.
          // Clip the hidden roof under the staircase itself.
          if(q.z> -24.||q.y< -30.93)discard;
          vec3 c=rgb;
          if(q.z< -50.){
             float sky=smoothstep(-30.,-19.,q.y);
             float fringe=q.y+28.2-.66*sin(q.x*.48)-.49*cos(q.x*.94);
             vec3 blue=mix(vec3(.524,.737,.788),vec3(.106,.465,.702),sky);
             c=mix(vec3(.86,.882,.76),blue,smoothstep(-1.2,2.1,fringe));
             c=mix(c,c*vec3(1.08,.78,.684),hour);
          }
          gl_FragColor=vec4(c,1.);
       }`
 })
 const sky=new T.Mesh(new T.PlaneGeometry(91,28),paint)
 sky.position.set(0,6,-51)
 court.add(sky)
 for(const o of city.children){
    if(o.name==='heart'||o.name==='quay'){
       const copy=new T.Mesh(o.geometry,paint)
       copy.position.copy(o.position)
       court.add(copy)
    }
 }
 return function draw(eye){
    const p=eye.position
    eye.getWorldDirection(forward)
    court.visible=p.z< -15.2&&p.y> -1.18&&forward.z<.28
    if(!court.visible)return court
    if(!ship&&(ship=harbour())){
       for(const o of ship.children){
          if(!['ship_hull','ship_band','ship_cargoGlass','ship_harbour','ship_oldGold','ship_ropeIron','ship_deckLamp'].includes(o.name))continue
          const copy=new T.Mesh(o.geometry,paint)
          moving.push([o,copy])
          court.add(copy)
       }
    }
    for(const [o,m] of moving)m.position.copy(o.position)
    return court
 }
}
