// Sun patches on the steps and on a traveller share one light-space field.
// Project the same gaps along the sun vector. A gust moves the silhouette,
// leaving the large clearings still. Distances here are scene units.
export const skylights=`
float bowerLight(vec3 p,vec3 sun,float time,sampler2D wash){
   vec2 q=p.xz+sun.xz*((45.7-p.y)/max(.471,sun.y));
   float radius=length(q*vec2(.031,.034)+vec2(.021,.072));
   float belt=(1.-smoothstep(.724,1.093,radius))*smoothstep(31.752,32.008,p.y)
          *(1.-smoothstep(36.44,41.79,p.y));
   if(belt<.001)return 0.;
   vec2 tilt=vec2(.842,.539);
   q=mat2(tilt,vec2(-tilt.y,tilt.x))*q;
   vec3 gap=texture2D(wash,q*vec2(.113,.193)+vec2(.27,.18)).rgb;
   vec2 wave=.032*vec2(sin(time*1.86+q.y*.49),cos(time*1.21+q.x*.94))+
       .011*vec2(sin(time*3.21+q.x*4.25),sin(time*2.618-q.y*3.325));
   q+=wave+.141*(gap.rg-.5);
   vec3 stem=texture2D(wash,q*vec2(.52,.358)).rgb;
   vec3 tips=texture2D(wash,q*vec2(.833,1.374)).rgb;
   float windowLight=.323*gap.r+.151*gap.g+.244*stem.r+.079*stem.g+.107*tips.r+.096*tips.g;
   float beam=smoothstep(.478,.577,windowLight);
   float leaf=smoothstep(.532,.567,windowLight+.084*(tips.b-.5));
   float warm=smoothstep(.347,.608,gap.r*.664+.336*stem.g);
   return belt*(.069+.206*warm+.402*beam+.323*leaf);
}
`
