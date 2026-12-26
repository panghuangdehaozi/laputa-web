import {unitM,groundM,crystal} from '../中轴.js'

// The palette shared by the palace stair and the stone chamber uses
// metres relative to the crystal. The actor renderer supplies world units.
export function setSoles(soles,env,paired){
 const feet=soles.value
 function place(i,shoe){
    const p=feet[i].copy(shoe.value).multiplyScalar(unitM)
    p.y-=groundM+crystal.y
 }
 if(env){
    place(0,env.uLSole);place(1,env.uRSole)
    if(paired){
       place(2,env.uCompanionL);place(3,env.uCompanionR)
       return
    }
 }
 for(let j=env?2:0;j<4;j++)feet[j].set(0,1000,0)
}

// Shade only actual stone fragments. A transparent sheet at the
// leading foot's height would cut straight through the trailing ankle.
export const strideShade=`
 uniform vec3 soles[4];
 float soleMark(vec3 d){
    float h=max(0.,-d.y);
    float r=dot(d.xz,d.xz);
    return (1.-smoothstep(.032,.109,d.y))*(
      .49*exp(-r/(.012+.075*h)-10.*h)+.14*exp(-8.*r-3.*h));
 }
 float castByPair(vec3 p,vec3 a,vec3 b){
    vec3 d=p-(a+b)*.5;
    if(dot(d,d)>6.)return 0.;
    // The sole marks lift cleanly. A wider pool of shade from the
    // torso remains visible under a jumper in the scattered light.
    float h=max(0.,-d.y);
    vec2 q=d.xz-vec2(.147,.213)-vec2(.129,.067)*h;
    float shade=.288*exp(-(3.91*q.x*q.x+2.17*q.y*q.y)/(1.+.62*h)-.47*h);
    shade*=(1.-smoothstep(1.37,2.03,h))*(1.-smoothstep(.07,.42,d.y));
    return shade+soleMark(p-a)+soleMark(p-b);
 }
 float grounded(vec3 p,vec3 n){
    if(n.y<.18)return 1.;
    float k=castByPair(p,soles[0],soles[1])+castByPair(p,soles[2],soles[3]);
    return 1.-smoothstep(.18,.74,n.y)*min(.81,k);
 }`
