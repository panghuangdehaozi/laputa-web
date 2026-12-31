import {unitM,groundM,crystal,sanctum} from '../中轴.js'

// Two render passes share the threshold. Use metres and the same
// mineral wash on either side of the round opening in the quay.
export const sillWash=`
 vec3 returnedLight(vec3 c,vec2 point,float radius,float grainWidth){
    float run=radius-288.6;
    float angle=atan(point.x,-point.y);
    float lamp=abs(fract(angle*4.7746483+.5)-.5);
    float slit=1.-smoothstep(.023,.216,abs(lamp-.154));
    float dip=sin(point.x*.87+.32*run)+.44*sin(point.y*3.65+point.x*.56);
    float edge=1.-smoothstep(.687,.724,abs(angle));
    float blend=1.-smoothstep(.33,9.8+1.39*dip,abs(run));
    vec3 slate=vec3(.113,.128,.156)+vec3(.043,.022,.009)*slit+.009*dip;
    vec3 warm=vec3(.489,.402,.196)+vec3(.096,.061,.031)*slit;
    vec3 ink=mix(warm,slate,smoothstep(-7.57,4.14,run+.91*dip));
    // Continue the coursing around the curve without a texture seam or
    // an abrupt change in the apparent scale of the paving.
    float row=floor(run*.769+.5);
    vec2 cell=vec2(angle*141.+.5*row,run*.769);
    vec2 line=.5-abs(fract(cell+.5)-.5);
    float gap=min(line.x*1.86,line.y*1.3);
    vec2 grid=floor(cell+.5);
    float tone=sin(dot(grid,vec2(3.81,2.33)));
    float grit=sin(point.x*22.1+dip)*cos(point.y*10.43-dip);
    float keep=1.-smoothstep(.28,.654,grainWidth);
    ink*=1.+keep*(.037*grit+.036*tone-.237*(1.-smoothstep(.004,.022,gap)));
    // Paired narrow brass bands pass continuously under all seven bays.
    float rim=abs(abs(run)-.237);
    ink*=1.-.29*keep*(1.-smoothstep(.049,.11,rim));
    ink+=vec3(.271,.157,.049)*keep*(1.-smoothstep(.016,.037,rim));
    return mix(c,ink,edge*blend*.932);
 }
`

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
    // The inspection deck sees the source behind the walkers. Project
    // each shin from its own planted foot towards the entrance.
    if(abs(p.y-(${sanctum.deck.toFixed(2)}))<.33&&p.z>18.&&p.z<100.){
       vec2 axis=normalize(a.xz+b.xz);
       vec2 side=vec2(-axis.y,axis.x);
       vec2 local=vec2(dot(d.xz,side),dot(d.xz,axis));
       float spread=.097+.051*max(0.,local.y)+.19*h;
       float halfGap=.5*dot(a.xz-b.xz,side)*(1.-smoothstep(.32,1.56,local.y));
       float shins=exp(-pow(abs(abs(local.x)-abs(halfGap))/spread,2.));
       float trail=exp(-1.59*pow(abs(local.y-.617),2.));
       float soft=exp(-9.*local.x*local.x)*smoothstep(.18,.854,local.y);
       shade=.192*exp(-4.9*dot(d.xz,d.xz))+.32*trail*mix(shins,soft,smoothstep(.41,1.12,local.y));
       shade*=smoothstep(-.34,.21,local.y)+.207;
    }
    shade*=(1.-smoothstep(1.37,2.03,h))*(1.-smoothstep(.07,.42,d.y));
    return shade+soleMark(p-a)+soleMark(p-b);
 }
 float grounded(vec3 p,vec3 n){
    if(n.y<.18)return 1.;
    float k=castByPair(p,soles[0],soles[1])+castByPair(p,soles[2],soles[3]);
    return 1.-smoothstep(.18,.74,n.y)*min(.81,k);
 }`
