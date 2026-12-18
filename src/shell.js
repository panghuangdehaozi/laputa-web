// Cloud bounce and abrasions on the curved plates. The actual cuts,
// rivet sockets and returns are geometry in plating.js.
export const platingGL=`
vec3 hammered(vec3 p,vec3 w){
  vec3 a=patinaAt(p.zy+vec2(.745,.064));
  vec3 b=patinaAt(p.xz+vec2(.229,.671));
  vec3 c=patinaAt(p.xy+vec2(.817,.441));
  return w.x*a+w.y*b+w.z*c;
}
vec3 collar(vec3 iron,vec3 base,vec3 p,vec3 n,vec3 V,float m,float wash,vec3 pigment){
  vec3 ray=reflect(-V,n);
  vec3 silver=normalize(vec3(.641,-.687,.317));
  float facing=clamp(abs(dot(V,n)),0.,1.);
  float graz=pow(1.-facing,2.83);
  float sea=smoothstep(-.327,.637,-ray.y+.35*ray.x+.14*ray.z);
  float flake=clamp(pigment.g-.621*pigment.r+.36*wash,.0,1.);
  float pearl=smoothstep(.13,.81,dot(n,silver));
  vec2 q=vec2(.491*p.x-.284*p.z,.284*p.x+.491*p.z);
  float hammer=noise(q*16.482+.19*p.y);
  float oxide=smoothstep(.426,.748,flake+.193*(1.-hammer));
  float scar=clamp(1.34*wash+.71*hammer-.57,.0,1.);
  if(m>4.445){
     // Abraded, softly bevelled glass. Keep the reflected patch fixed in
     // sky coordinates as the viewer changes direction.
     float veil=noise(q*1.52+.71*n.xz);
     float core=dot(p.xz,p.xz);
     float lit=clamp(.194+.508*sea+.213*veil+.161*hammer,.0,1.);
     float reflected=pow(max(0.,dot(ray,silver)),16.);
     float stripe=1.-smoothstep(.08,.197,abs(ray.z+.361*ray.x-.37));
     vec3 glass=mix(vec3(.044,.163,.176),vec3(.231,.561,.62),lit);
     glass*=.63+.411*(1.-smoothstep(.92,1.73,core));
     glass+=vec3(.114,.159,.153)*(1.-smoothstep(.025,.66,core));
     glass+=vec3(.051,.263,.271)*graz;
     glass+=vec3(.465,.447,.389)*reflected*(.62+.38*stripe)+vec3(.136,.148,.126)*stripe*sea;
     float curl=sin(3.*atan(p.x,p.z)+core*4.7+1.6*veil);
     glass+=vec3(.066,.037,.014)*smoothstep(.803,.974,curl)*smoothstep(.066,.75,core);
     float top=1.-smoothstep(.0,.242,length(p.xz-vec2(-.378,.43)));
     glass+=vec3(.079,.123,.117)*top*(.36+.64*sea);
     iron=glass*(.926+.145*wash);
  }else{
    float bright=pow(max(.0,dot(ray,silver)),14.)*(.461+.539*hammer);
    float accent=step(.556,pigment.r+.064*hammer)*.234;
    float gilding=.43+.269*sea+.266*pearl+.057*dot(n,silver);
    vec3 brass=base*vec3(1.06,1.014,.977)*gilding*(.61+.72*wash);
    brass*=.66+.347*scar+.092*(pigment.r-.67);
    brass=mix(brass,.46*pigment*vec3(.856,1.,1.14),oxide*.642);
    brass+=vec3(.144,.14,.128)*sea*scar*(.423+accent);
    brass+=vec3(.37,.308,.204)*bright*(1.-.52*oxide);
    brass+=vec3(.073,.063,.046)*graz;
    if(m>4.401&&p.y> -25.&&length(p.xz)>63.){
      // A lee rail only sees the bright underside of the cloud bank. The
      // alloy is cool there, with narrow rubbed streaks around the straps.
      vec3 w=n*n;
      w*=w;w/=max(.01,dot(w,vec3(1.)));
      vec3 wash2=hammered(p*.229,w);
      float tarnish=smoothstep(.086,.319,wash2.g-.731*wash2.r+.093*(.5-hammer));
      float shade=smoothstep(66.,87.,length(p.xz));
      float grit=noise(5.38*q+.117*p.y+.49*wash2.xy);
      vec3 grain=mix(.441*wash2*vec3(.86,.97,1.07),vec3(.093,.232,.202),tarnish);
      vec3 strap=mix(brass,grain,(.167+.38*tarnish)*(.619+.381*grit));
      float fleck=clamp(.726*wash2.r+.139*grit+.35*hammer,0.,1.);
      float tooth=cos(37.32*atan(p.z,p.x))*.106+.86;
      strap*=vec3(.816,.875,.986)*(.725+.315*shade)*(.71+.679*fleck)*tooth;
      iron=mix(iron,mix(strap,brass,.26),.776)+vec3(.011,.023,.032);
    }else iron=mix(iron,brass,m>4.403?.847:.596);
  }
  return iron;
}
vec3 deckIron(vec3 iron,vec3 p,vec3 view,vec3 n,vec3 w,float m,vec2 uv,float wash,float shade){
  float distanceEye=distance(eye,p);
  float approach=1.-smoothstep(66.,132.,distanceEye);
  vec3 metal=hammered(p*vec3(.107,.084,.107),w);
  float brown=dot(metal,vec3(.375,.52,.105));
  float oxide=smoothstep(.139,.362,metal.g-.764*metal.r+.146*(1.-wash));
  if(m>4.383){
    iron=collar(iron,tint.rgb,p,n,view,m,wash,metal);
  }else{
    float shadow=1.-smoothstep(-64.,-17.,p.y);
    float dry=smoothstep(.216,.718,brown+.281*wash);
    vec3 glint=vec3(.157,.147,.121)*max(.0,shade)*(.301+.699*shadow);
    iron*=.669+.183*dry+.436*brown;
    iron+=glint*(.18+.291*wash);
    iron=mix(iron,(vec3(.046,.127,.124)+vec3(.148,.244,.218)*metal)*(.42+.58*shadow),oxide*.504);
    iron+=vec3(.022,.033,.041)*smoothstep(-78.,-38.,p.y);
    if(m>4.205&&m<4.218&&approach>.001){
       // Damp edges and rolled bevel around a heavy cast panel. The same
       // fractional coordinates meet the joint on both sides of a seam.
       vec2 q=min(uv,1.-uv);
       float len=min(q.x,q.y);
       float edge=max(.00087,fwidth(len)*.68);
       float grime=noise(uv*31.41+metal.gb*.92);
       float erosion=.008*(grime-.5)+.017*(brown-.51);
       float low=1.-smoothstep(.003,.092,len+erosion);
       float crease=1.-smoothstep(.001,.004+edge,abs(len-.036+.18*erosion));
       float bevel=1.-smoothstep(.001,.0061+edge,abs(len-.018-.37*erosion));
       float shadowLine=1.-smoothstep(.004,.019+edge,len);
       float salt=clamp(.64+.41*grime+.312*oxide,.0,1.);
       vec3 plate=iron*(1.-.29*low-.51*crease-.241*shadowLine);
       plate+=vec3(.131,.131,.111)*bevel*salt;
       vec2 centre=q-.066;
       float r=length(centre);
       float rim=1.-smoothstep(.021-edge,.027+edge,r);
       float inset=1.-smoothstep(.013-edge,.016+edge,r);
       float fastener=1.-smoothstep(.009-edge,.011+edge,r);
       float glow=smoothstep(-.012,.024,(uv.y>.5?centre.y:-centre.y)+(uv.x>.5?centre.x:-centre.x));
       vec3 seat=mix(iron,vec3(.057,.049,.037),.324+.39*inset);
       seat+=vec3(.08,.064,.033)*glow*(1.-inset);
       seat=mix(seat,vec3(.086,.106,.124)+vec3(.277,.223,.13)*glow,fastener);
       plate=mix(plate,seat,rim*salt);
       iron=mix(iron,plate,approach);
    }
  }
  return iron;
}
`
