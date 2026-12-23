import {Sphere,Vector3,MathUtils} from 'three'
import {causeway} from './水系.js'

// Wind crosses the hollow where the spur of the upper garden meets the
// detached tower. Keep coverage local, below the footway and out of port.
const zone=new Sphere(new Vector3(47*Math.sin(causeway),21.7,47*Math.cos(causeway)),21)
export function vapourGain(cam,frustum,state){
 if(cam.isOrthographicCamera||state.isolate||state.plain||state.clay||!frustum.intersectsSphere(zone))return 0
 return (1-MathUtils.smoothstep(cam.position.distanceTo(zone.center),55,96))*
    MathUtils.smoothstep(cam.position.y,5,16)*Math.min(1,state.weather??1)
}

// Integrate soft volumes only along the part of the eye ray in front of
// the opaque surface. The same depth sample keeps the moving mist behind
// the deck, towers and flight controls. No extra colour or depth target.
export const valleyMist=`
 uniform vec3 groveEye;
 uniform vec2 groveCone;
 uniform mat4 groveWorld;
 uniform float mistGain;
 vec3 bridgeSpace(vec3 p){
    return vec3(${Math.cos(causeway)}*p.x+${-Math.sin(causeway)}*p.z,p.y,${Math.sin(causeway)}*p.x+${Math.cos(causeway)}*p.z);
 }
 vec2 cloudKnot(vec3 eye,vec3 ray,float reach,vec3 centre,vec3 radii,float strength){
    vec3 v=ray/radii,q=(eye-centre)/radii;
    float inv=1./max(.000001,dot(v,v));
    float t=-dot(q,v)*inv;
    float range=sqrt(inv);
    if(t+range<.1||t-range>reach)return vec2(0.);
    vec3 offset=q+v*t;
    float d=dot(offset,offset);
    if(d>1.049)return vec2(0.);
    // Bound the density integral by the wall, but sample on the cloud
    // itself. Sampling on stone stretches a whole band along a grazing ray.
    vec3 point=eye+max(t,.43*range)*ray;
    vec3 moving=point-vec3(.271,.028,.071)*uFlightTime;
    vec2 p=moving.xz+.33*moving.y*vec2(.543,-.862);
    vec2 side=moving.xy+moving.z*vec2(.532,.302);
    float overhead=smoothstep(.12,.71,abs(ray.y));
    vec3 a=texture2D(field,p*.119).rgb;
    vec3 b=texture2D(field,.129*side).rgb;
    float detail=texture2D(field,.283*(side-.67*p)+.141*a.rb).b;
    float fuzz=(.75*mix(.7*b.g+.3*b.r,.7*a.g+.3*a.r,.21+.58*overhead)+.25*detail-.5);
    float body=1.-smoothstep(.04,1.04,d-1.14*fuzz);
    float width=range*sqrt(max(.06,1.-d));
    float span=min(reach,t+width)-max(.04,t-width);
    float mask=smoothstep(.031,1.53,span/range)*smoothstep(.8,5.1,reach);
    float lift=(point.y-centre.y)/radii.y;
    float light=clamp(.48+.44*lift+.85*fuzz+.18*offset.x,.0,1.);
    float density=body*mask*strength*(.731+.30*detail);
    return vec2(density,density*light);
 }
 vec3 driftAtBridge(vec3 colour){
    vec3 eye=bridgeSpace(groveEye);
    vec3 dir=bridgeSpace(mat3(groveWorld)*vec3((uv0*2.-1.)*groveCone,-1.));
    vec3 ray=normalize(dir);
    vec3 delta=eye-vec3(0.,21.7,47.);
    float travel=-dot(delta,ray);
    if(travel< -21.||dot(delta,delta)-travel*travel>441.)return colour;
    float hit=length(dir)*depth(uv0);
    if(hit<travel-21.)return colour;
    float t=uFlightTime*.073;
    float shift=3.14*sin(t)+1.31*sin(t*.577-.677);
    vec2 mass=cloudKnot(eye,ray,hit,vec3(-5.7+shift,19.5,53.6),vec3(9.4,5.4,6.47),.73);
    mass+=cloudKnot(eye,ray,hit,vec3(-1.6+shift,22.8+.54*cos(t),48.2),vec3(7.7,3.9,5.8),.62);
    mass+=cloudKnot(eye,ray,hit,vec3(4.35+shift,24.7,47.3),vec3(5.64,3.62,4.09),.56);
    mass+=cloudKnot(eye,ray,hit,vec3(-3.8+shift,26.7+.63*sin(1.4*t),42.6),vec3(6.13,2.03,3.8),.38);
    mass+=cloudKnot(eye,ray,hit,vec3(-5.71+shift,27.89,41.6),vec3(3.5,1.76,2.4),.29);
    float top=mass.y/max(.001,mass.x);
    vec3 tint=mix(vec3(.378,.599,.748),vec3(.964,.983,.911),smoothstep(.021,.94,top));
    tint=mix(tint,vec3(.26,.241,.419)+vec3(.461,.332,.143)*top,current.x);
    return mix(colour,tint,mistGain*(1.-exp(-1.47*mass.x)));
 }
`
