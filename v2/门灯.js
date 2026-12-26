import {polar,v,cos,sin,TAU} from './造型.js'

// The outward normal is local +z. Register the brackets with the actual
// jamb stones. The two blue lenses belong to the machine stair. Ruined
// and bricked-up arches have no signals.
export const signals=[]
function pair(r,count,bay,offset,wall,half,level,reach,blue=false){
 const axis=(bay+.5)*TAU/count+offset
 for(const side of [-1,1]){
    const a=axis+side*half/r
    const foot=polar(r+wall,a,level)
    const at=(x,y,z)=>v(foot.x+cos(a)*x+sin(a)*z,foot.y+y,foot.z-sin(a)*x+cos(a)*z)
    signals.push({a,at,reach,blue,light:at(0,0,reach)})
 }
}
pair(48.3,20,2,0,1.24,48.3*TAU/20*.285+.181,3.284,.508,true)
pair(48.3,20,-5,0,1.24,48.3*TAU/20*.285+.181,4.018,.51)
pair(48.3,20,9.5,0,1.24,12.776,4.947,.584)
for(const bay of [-3,5])pair(33.05,17,bay,.104,1.36,2.162,25.614,.481)

export function beacons(W){
 const {group,box,lathe,beam,tint}=W
 group('waylights','航门引灯','patina')
 for(const {a,at,reach:z,blue,light} of signals){
    // A buried heel, two rivets and a forked cantilever leave the
    // light far enough off the wall to illuminate its own support.
    tint('patina')
    box(at(0,-.152,.043),.196,.679,.298,a)
    box(at(0,-.131,.189),.147,.516,.031,a)
    for(const sign of [-1,1]){
       const u=sign*.084
       beam(at(u,-.396,.196),at(u,.116,.196),.012,.008,6)
       beam(at(u,-.246,.164),at(u,-.27,z-.13),.031,.015,7)
       beam(at(u,-.27,z-.13),at(0,-.213,z),.015,.023,7)
    }
    tint('bronze')
    for(const y of [-.427,.127])beam(at(0,y,.178),at(0,y,.214),.031,.022,8)
    tint('patina')
    beam(at(0,-.384,.161),at(0,-.217,z),.061,.029,7)
    beam(at(0,.057,.144),at(0,-.186,z),.032,.041,7)
    lathe(light,[[0,-.337],[.049,-.318],[.035,-.258],[.109,-.214],[.151,-.187],[.124,-.158],[0,-.158]],10)
    tint('bronze')
    lathe(light,[[0,.162],[.166,.149],[.165,.173],[.14,.189],[.07,.289],[.037,.286],[.018,.367],[0,.39]],10)
    lathe(light,[[.098,-.178],[.133,-.163],[.14,-.139],[.096,-.137]],12)
    lathe(light,[[.131,.097],[.159,.121],[.146,.142]],12)
    lathe(light,[[0,-.361],[.024,-.34],[.041,-.289],[.017,-.262]],9)
    for(let j=0;j<6;j++){
       const b=j*TAU/6
       const rib=(angle,r,y)=>at(r*sin(angle),y,z+r*cos(angle))
       const top=rib(b,.14,.129)
       beam(rib(b,.116,-.164),top,.008,.013,5)
       for(const sign of [-1,1])beam(rib(b,.127,.045),rib(b+sign*.453,.13,.126),.008,.006,5)
       if(blue){
          const flare=rib(b,.207,.239)
          beam(top,flare,.021,.011,6)
          beam(flare,rib(b,.066,.256),.01,.021,6)
       }
    }
    tint(blue?'iceGlass':'honeyGlass')
    lathe(light,[[.081,-.182],[.112,-.094],[.133,.113],[.117,.179]],12)
 }
}

// Evaluate in world space on the receiving masonry, independent of the
// bloom pass. A bollard or a strut passing in front never inherits a
// painted halo. Only the gate near the fragment evaluates the falloff.
const point=p=>'vec3('+p.toArray().map(x=>x.toFixed(4)).join(',')+')'
export const signalWash=`
void guide(inout vec3 c,vec3 p,vec3 n,vec3 at,float power,vec3 tint){
   vec3 delta=at-p;
   float d=dot(delta,delta);
   float pool=max(0.,1.-d*.114);
   if(pool<=0.)return;
   float aim=max(0.,dot(delta,n))*inversesqrt(d+.052);
   float down=smoothstep(-.716,.361,delta.y);
   float lit=(.141+aim)*(.43+.61*down)*pool*pool/(.43+d);
   c+=power*tint*(1.-exp(-lit))*(.687+.552*c);
}
void gateLight(inout vec3 c,vec3 p,vec3 n,float power){
   ${signals.map(({light:q,blue})=>'if(abs(p.x-('+q.x.toFixed(4)+'))<3.)guide(c,p,n,'+point(q)+',power,'+(blue?'vec3(.049,.285,.446)':'vec3(.83,.271,.032)')+');').join('\n   ')}
}`
