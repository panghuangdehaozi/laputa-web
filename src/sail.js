// A high, broken stratum. The same field is evaluated by looking up
// through the blue sky, and by projecting a point in the city towards
// the sun. Motion is entirely in world space.
export const sail=`
float sailField(vec2 q){
   float phase=tm+16.8;
   q-=vec2(3.56,2.197)*phase;
   vec3 wind=vec3(q.x,0.,q.y);
   float bunch=textureLod(tufts,wind/1251.+vec3(.347,.145+.00162*phase,.724),0.).r;
   float streak=textureLod(tufts,wind.zxy/436.+vec3(.329,.816,.063-.00176*phase),0.).r;
   return smoothstep(.501,.708,.732*bunch+.268*streak);
}
`
export const sunbreak=`
 uniform highp sampler3D tufts;
 `+sail+`
 vec3 leafShade(vec3 color,vec3 p,float inside,float depth){
    if(depth>1124.||p.y<-114.||p.y>143.||inside<.01)return color;
    vec2 toward=p.xz+(30.-p.y)*light.xz/light.y;
    float shadow=sailField(toward);
    float exterior=smoothstep(-64.,-8.,p.y)*inside;
    float lightness=dot(color,vec3(.24,.663,.097));
    float cover=shadow*exterior*(.26+.74*smoothstep(.186,.686,lightness));
    vec3 pool=color*vec3(.685,.771,.91)+vec3(.014,.025,.028);
    return mix(color,pool,.854*cover);
 }
`
