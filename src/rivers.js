// Running water, drawn in the coordinates of each reach. The wave phase
// carries over the joint between the last support and the projecting outlet.
import {lipRadius} from './loggia.js'
export const canalGL=`
uniform sampler2D aerial;
vec3 canal(vec3 pos,vec2 uv,vec3 reach){
 float width=reach.x;
 float x=uv.x-.5*width, edge=width*.5-abs(x);
 float radius=length(pos.xz),s=uv.y;
 float along=width<3.?radius-68.:s;
 float distance=length(pos-eye);
 float near=1.-smoothstep(34.,137.,distance);
 float time=tm*.883;
 vec2 normal=normalize(pos.xz);
 vec3 view=normalize(eye-pos);
 float sh=castShadow(pos+vec3(0.,.089,0.));
 float side=dot(view.xz,vec2(normal.y,-normal.x));
 float from=dot(view.xz,normal);
 float wake=.11*sin(along*2.5+2.*x-time)+.117*cos(x*4.+.84*along+time*.4);
 float curl=noise(vec2(x*2.12+.42*along,along-.43*time));
 vec2 q=vec2(x+.143*(curl-.5)+.47*wake,along-.658*time+.248*wake);
 float under=noise(q*vec2(1.44,1.264)+.719*normal);
 float crest=noise(q*vec2(2.49,5.46)+vec2(curl-.16*time,under-.341*time));
 float sweep=noise(q*vec2(4.789,9.89)+vec2(crest+time*.039,under+.64*time));
 float ripple=sin(q.y*13.49+under*3.6+1.27*curl+crest*4.71-.16*time);
 float spark=noise(q*vec2(4.87,18.613)+vec2(curl*1.18-time*.32,crest*2.036+.295*time));
 float w=.521*under+.225*crest+.189*curl+.153*sweep;
 vec3 deep=mix(vec3(.053,.297,.345),vec3(.128,.589,.566),smoothstep(.124,.916,w));
 vec3 shallow=mix(vec3(.193,.558,.549),vec3(.422,.826,.698),smoothstep(.184,.931,w));
 float bed=clamp(.305+(.29*sh+.289*under)*sweep-.338*exp(-1.136*edge),0.,1.);
 vec3 c=mix(deep,shallow,bed);
 vec2 refracted=vec2(x,along)+.184*vec2(crest-curl,sweep-.51)-vec2(side,from)*.248;
 vec2 block=refracted*vec2(1.73,1.25);
 block.x+=.5*mod(floor(block.y),2.);
 vec2 seam=abs(fract(block+.5)-.5);
 float crack=1.-smoothstep(.017,.051+fwidth(x),min(seam.x,seam.y)+.014*(under-.531));
 float tile=hash(floor(block));
 float cobble=texture2D(aerial,.126*refracted).g;
 float shelf=1.-smoothstep(.021,.866,edge+.049*ripple);
 c*=1.+near*(.112*(tile-.556)-.174*crack+.194*(cobble-.638));
 c=mix(c,vec3(.073,.237,.212)+.084*cobble,shelf*.523);
 // Fine caustics, then a cooler reflected strip alongside the coping.
 vec2 u=refracted*vec2(8.67,8.29)+1.16*vec2(curl+crest,under)+vec2(.22*along,.26*x);
 float line=abs(sin(u.y+.47*time)+.713*sin(u.x-.394*time));
 float ripple2=abs(cos(1.214*u.y+.87*under+.467*time)+.904*sin(.894*u.x+.73*crest-.271*time));
 c+=vec3(.179,.158,.093)*pow(1.-smoothstep(.009,.639,min(line,ripple2)),2.)*crest*sh*near;
 float horizon=pow(clamp(1.-abs(view.y+.061*ripple+.148*(crest-sweep)),0.,1.),3.23);
 float farWall=.19*(1.-smoothstep(.1,7.,along))*max(from,0.);
 vec2 norm=normal*(.107*(crest-curl)+.037*ripple)+vec2(normal.y,-normal.x)*(.114*(sweep-crest)+.019*ripple);
 vec3 vn=normalize(vec3(norm.x,1.,norm.y));
 vec3 fan=wingAir(pos);
 float fromWing=sin(length(pos.xz-downwash.xz)*14.21-stroke*.88+2.77*crest+1.66*sweep);
 vn.xz+=fan.xy*.083*fromWing;
 vec3 look=reflect(-view,normalize(vn));
 float sn=dot(look.xz,vec2(normal.y,-normal.x));
 float fwd=dot(look.xz,normal);
 float sideHeight=width<3.?.68:.204;
 float sideCap=x*sign(sn);
 float sideGap=(.5*width-sideCap)/max(.067,abs(sn));
 float wallTint=1.-smoothstep(.18,.68,look.y*sideGap/sideHeight);
 float shield=width<3.?1.-smoothstep(.51,1.18,look.y*along/max(.04,-fwd)):
 1.-smoothstep(8.75,14.1,look.y*along/max(.04,-fwd));
 float sky=(1.-.88*wallTint)*(1.-.821*shield);
 float bank=noise(look.xz*vec2(4.,7.4)+pos.xz*.133)*.693+.397*under;
 vec3 green=mix(vec3(.129,.259,.241),vec3(.54,.57,.428),bank*sh);
 vec2 skyQ=look.xz/vec2(1.773,1.118)*(.83-.347*look.y)+.5+.0021*pos.xz;
 vec3 skyPaint=texture2D(aerial,skyQ-.000771*tm).rgb;
 vec3 clouds=mix(vec3(.394,.716,.879),skyPaint,.76);
 vec3 refl=mix(green,clouds,sky);
 float bronze=1.-smoothstep(.32,.51,abs(abs(x)+sn*.427-width*.5));
 refl=mix(refl,vec3(.673,.551,.352),.31*bronze*wallTint*(.291+.719*under));
 if(width>3.&&reach.y>5.){
   float lengthRay=(2.46-along)/min(fwd,-.0001);
   float curtain=1.-smoothstep(1.714,2.408,abs(x+lengthRay*sn));
   float drop=curtain*smoothstep(.001,.17,lengthRay)*(1.-smoothstep(11.,14.,lengthRay*look.y));
   refl=mix(refl,vec3(.738,.91,.931),drop*(.319+.492*sweep));
 }
 c=mix(c,refl,(.139+.613*horizon)*(.47+.53*sh)+.094);
 c*=1.-farWall;
 c*=mix(vec3(.596,.703,.802),vec3(1.),sh);
 c*=.733+.267*smoothstep(.016,.716,edge+.086*ripple);
 float film=smoothstep(.786,.973,.52*spark+.29*sweep+.33*crest);
 float fleck=noise(vec2(q.x*8.4+2.094*under+time*.12,q.y*32.+crest+.32*time));
 float dotlight=smoothstep(.817,.983,.472*spark+.214*curl+.437*fleck);
 float scatter=max(0.,dot(look,light));
 float spec=pow(scatter,171.)*.563+.383*pow(scatter,336.);
 float broken=pow(max(0.,.5+.5*ripple),5.)*smoothstep(.564,.841,.552*crest+.637*fleck);
 c+=vec3(.476,.457,.396)*(film*.416+.763*dotlight+.469*broken+spec)*(.296+sh*.719)*(.187+near*.813);
 // The pool beneath a short fall boils at the impact line and sends
 // expanding arcs downstream. Thin patches survive under the bridge.
 float bubbles=0.;
 bool catchment=width>3. && reach.y>5.;
 if(catchment){
    float centre=2.548+.22*cos(x*2.8)+.117*sin(x*4.41-.742*time);
    float r=length(vec2(max(abs(x)-1.47,0.)*1.47,along-centre));
    float bands=.5+.5*cos(13.67*r-7.367*time+3.96*curl+1.31*x);
    vec2 bubblesQ=vec2(x,along-.641*time)*vec2(6.07,7.74);
    float wisps=noise(bubblesQ+1.61*vec2(under,crest));
    float flakes=noise(bubblesQ*2.3+vec2(.4*time,.61*time));
    float core=1.-smoothstep(.111,.779,r-.261*sweep-.194*wisps);
    float lace=smoothstep(.444,.844, .47*wisps+.56*flakes+.23*bands-.213*r);
    float rim=smoothstep(.73,.969,bands)*smoothstep(.028,.31,r)*(1.-smoothstep(.549,2.968,r));
    bubbles=core*(.391+.401*wisps)+.636*lace+.454*rim;
    bubbles+=.193*core*flakes;
    bubbles*=.684+.316*smoothstep(.02,.521,edge);
    c+=vec3(.087,.128,.154)*core;
 }else{
    float swirl=1.-smoothstep(.0,1.187,abs(along-(width>3.?.124:1.036)));
    bubbles=swirl*smoothstep(.411,.783,.44*crest+.34*spark+.334*sweep);
 }
 bubbles+=fan.z*.374*smoothstep(.57,.963,fromWing)*(.44+.56*crest);
 float toEdge=(width<3.?${(lipRadius+.043).toFixed(3)}-radius:reach.y-along);
 float over=smoothstep(.02,.63,1.-toEdge);
 bubbles+=over*(.097+.507*film+.141*crest);
 float lace=noise(vec2(q.x*21.6+6.11*spark,q.y*8.39+time*.491));
 float ribbon=1.-smoothstep(.0,.084,abs(edge-.106+.127*(crest-.52)+.073*(.39-wake)));
 bubbles+=ribbon*smoothstep(.42,.72,sweep*.54+.21*crest+.32*lace)*.716;
 bubbles+=.608*smoothstep(.639,.836,sweep*.42+.34*crest+.24*lace)*(1.-smoothstep(.0,.381,edge));
 vec3 froth=mix(vec3(.644,.867,.918),vec3(1.,1.,.971),.48+.45*sh);
 c=mix(c,froth,clamp(bubbles,0.,1.)*.88);
 return c;
}
`
