import {corridor,sanctum} from '../中轴.js'

const slab=sanctum.console
export const lectern=[slab.x,sanctum.deck+slab.height*.54,slab.z]

// One set of bays for the masonry, its projected panes and a passing coat.
// All inputs below are in metres measured from the south sill.
export const facade=corridor+4.65
export const bayStep=(facade-2.1)/64
export const flags={start:3.126,rows:42,n:5,get step(){return (facade-this.start)/this.rows}}
export const wells=[15,25,35].map((i,k)=>({
   d:2.1+i*bayStep,r:bayStep*(k===1?2:1),h:k===1?3.59:4.13
}))

export const panes=`
 vec2 passageAt(vec2 p,vec2 lintel){
    return mat2(.9992,.039989,-.039989,.9992)*(p-lintel);
 }
 vec3 nearestPane(float x,float d){
    float station=d-${wells[0].d.toFixed(4)};
    const float spacing=${(wells[1].d-wells[0].d).toFixed(4)};
    float t=clamp(floor((station-.15*(4.15+x))/spacing+.5),0.,2.);
    vec3 bay=vec3(d-station+t*spacing,${wells[0].r.toFixed(3)},${wells[0].h.toFixed(2)});
    if(t==1.)bay.yz=vec2(${wells[1].r.toFixed(3)},${wells[1].h.toFixed(2)});
    return bay;
 }
 float windowLight(vec2 floorPlan,float y,vec3 bay){
    float span=4.15+floorPlan.x;
    float u=floorPlan.y-bay.x-.308*span;
    float b=y+.572*span;
    float upper=bay.z+sqrt(max(.0,bay.y*bay.y-u*u));
    float softness=.064+.058*abs(span);
    float frame=1.-smoothstep(bay.y-softness,bay.y+softness,abs(u));
    frame*=smoothstep(1.22-softness,1.22+softness,b)*(1.-smoothstep(upper-softness,upper+softness,b));
    return frame*(1.-.61*step(1.,bay.y)*(1.-smoothstep(.0,.27+.037*span,abs(u))));
 }`

export const leafGaps=`
 vec3 leafGap(vec3 p,float t,sampler2D field){
    vec2 s=p.xz+p.y*vec2(1.04,-.23);
    vec3 a=texture2D(field,s*.026+vec2(-.31,.4)).rgb;
    vec3 b=texture2D(field,s*.134+a.br*.117+.002*vec2(sin(.39*t),cos(.43*t))).rgb;
    float sweep=.5+.5*sin(.42*s.y+.13*s.x+.72*cos(.37*s.x)+.45*a.g);
    float breakUp=a.r*.32+a.g*.19+b.g*.31+.36*sweep;
    float shaft=smoothstep(.56,.77,breakUp);
    vec3 c=mix(vec3(.21,.38,.63),vec3(1.12,1.04,.94),shaft);
    return c+vec3(.58,.31,.016)*smoothstep(.64,.85,breakUp+.18*(b.b-.53));
 }`

// The stone, the enclosing roots and the open water in the seams have
// the same slow pulse. A broad gap in the root cage lets light through.
export const stoneBeam=`
 float stonePulse(float t){return .84+.14*sin(t*.87);}
 float rootGap(vec3 m,float t){
    float x=m.x*1.13+m.y*.416+.184*m.z;
    float u=x+.51*sin(m.y*.72+m.z*.22)+.14*sin(t*.36+x);
    return .26+.74*smoothstep(-.39,.84,sin(u)+.53*sin(u*2.918+.73*m.y+.37));
 }`
