// Glazed cottage lights are separate from the upper cloister's leaded glass.
// Local, unit-radius coordinates are attached to the wall that holds a window.
export function opening({frame,face,box,B},p,a,w,h,paint=0x663b23,type=0){
 const F=frame(p,a),r=w/2,R=r*(type==1?1.23:1.374)
 const s=type==1?3.55:type==2?1.86:3.31,H=h*(s+1.36)/s
 const z=type==1?.068:.029
 const k=B.ps.length/3
 face(F(-R,0,z),F(R,0,z),F(R,H,z),F(-R,H,z),paint,type==1?6.463:type==2?6.403:6.425)
 B.uvs.push([k,-R/r,0,R/r,0,R/r,s+1.36,-R/r,s+1.36])
 if(type==1){
    for(let t of [-1,1]){
      box(F(t*(r+.039),h*.48,.061),.074,h*.965,.135,0x765039,a,5.6)
      box(F(t*(r+.037),h-.086,.071),.123,.137,.15,0xbb936a,a,5.6)
      for(let u of [.275,1.525]){
        box(F(t*.367,u,.088),.154,.059,.047,0x543d29,a,4)
      }
    }
    box(F(.296,.866,.105),.089,.16,.045,0xb88748,a,4)
    box(F(.296,.887,.144),.138,.059,.069,0xe3bb66,a,4)
    box(F(0,.049,.171),1.14,.102,.41,0xe6d09f,a,1)
 }else if(type==0){
    box(F(0,-.023,.053),w+.196,.092,.227,0xffe3b5,a,1)
 }
}
export const cottageGL=`
vec3 lightInWindow(vec3 pos,vec3 n,vec2 q,vec3 frame,float m,out bool clipped){
 bool door=m>6.451;
 bool attic=m<6.41;
 float k=door?3.55:attic?1.86:3.31;
 float sun=hardShadow(pos+n*.036)*max(0.,dot(n,light));
 float occ=shelterAt(pos+n*.633);
 vec2 qp=vec2(q.x,max(q.y-k,0.));
 float r=length(qp);
 float outer=door?1.21:1.34;
 vec2 fw=fwidth(q);
 float w=clamp(.064+max(fw.x,fw.y)*.7,.02,.31);
 clipped=r>outer;
 float dir=dot(n,vec3(.34,.71,.59));
 vec2 g=q*vec2(.56,.219)+pos.z*.011+pos.y*.008;
 vec3 wood=pigmentAt(g,vec2(.5));
 float grain=dot(wood,vec3(.32,.5,.18));
 float high=smoothstep(.29,.82,grain);
 float edge=clamp(.764+.227*(q.x*dir+qp.y),.34,1.);
 vec3 border=(.59+.65*grain)*edge*mix(vec3(.565,.416,.25),vec3(.94,.806,.582),.5+.5*dir);
 if(r<1.129)border*=vec3(.607,.55,.48);
 if(r>outer-.086)border*=vec3(1.18,1.18,1.146);
 vec3 body=vec3(.03);
 if(door){
    vec2 p=q;
    float x=p.x*3.0+.02+noise(q*.79)*.023;
    float bevel=1.-smoothstep(.011,.029+fw.x*1.8,.5-abs(fract(x)-.5));
    float plank=(.791+.264*hash(vec2(floor(x),24.)))*(.528+.84*grain);
    body=frame*plank*(1.-.536*bevel);
    float cover=1.-smoothstep(2.48,4.19,q.y);
    body=mix(body*(.75+.16*sun),body*1.17,cover);
    float rim=smoothstep(.88-w,.917+w,r);
    body*=1.-.42*rim;
    float lat=abs(q.y-1.925);
    float strap=abs(lat-1.336);
    float metal=1.-smoothstep(.043,.072+fw.y*.46,strap);
    if(q.y<3.5){
       float stud=1.-smoothstep(.019,.027+w*.41,length(vec2(abs(q.x)-.51,strap)));
       float rim=smoothstep(.027,.052,strap);
       body=mix(body,vec3(.202,.162,.12)*(.869+grain*.416+rim*.472)+vec3(.478,.374,.167)*stud,.764*metal);
    }
    body+=.033*high;
    body*=.88+.12*smoothstep(.012,.518,q.y);
 }else{
    vec3 view=normalize(eye-pos);
    vec3 ray=reflect(-view,n);
    float sky=smoothstep(-.236,.613,ray.y+.058*noise(q*1.1));
    float horiz=noise(ray.xz*6.+pos.xz*.21);
    float bottom=1.-smoothstep(.76,2.45,q.y);
    float cloud=smoothstep(.54,.841,noise(ray.xz*2.+q*.017)*.727+horiz*.273);
    float pane=noise(q*vec2(2.,2.6))*.14;
    vec3 forest=mix(vec3(.066,.081,.101),vec3(.148,.225,.201),horiz);
    vec3 tint=mix(vec3(.127,.223,.28),vec3(.461,.647,.749),cloud*.77+pane);
    body=mix(forest,tint,sky*.901)+vec3(.014,.032,.053)*horiz;
    vec3 skyBlue=vec3(.287,.504,.652);
    float ripple=sin(q.y*4.8+q.x*.893+pos.x)+.18*noise(q*18.);
    float line=smoothstep(.17,.32,sin(.4*pos.x+ray.y*9.11+q.x*.508+.147*ripple));
    float reflectivity=clamp(.136+.717*sky,.0,1.);
    body=mix(body,skyBlue,(.107+.263*line)*reflectivity);
    float cloth=smoothstep(.681,.974,abs(q.x)+.106*sin(q.y*1.4)+.052*cos(q.x*19.));
    body=mix(body,vec3(.916,.787,.591),.213*cloth*bottom);
    body+=vec3(.058,.051,.023)*pow(max(0.,ripple),2.)*sky;
    body+=.057*bottom*vec3(1.,.705,.43);
    body*=.716+.284*smoothstep(.13,.662,1.-r);
    float cross=min(abs(q.x),abs(q.y-(attic?1.42:2.11)));
    vec3 sash=mix(frame*1.09,vec3(.793,.685,.511),.36)*(.84+.4*grain);
    float bar=1.-smoothstep(.043,.068+w*.67,cross);
    float narrow=1.-smoothstep(.015,.35,fw.x);
    float glint=smoothstep(.041,.074,cross)*(1.-smoothstep(.067,.103,cross));
    if(attic)bar*=.61;
    body=mix(body,(sash+.127*glint)*edge,.97*bar*narrow);
 }
 vec3 surface=mix(body,border,smoothstep(.895-w*.26,.917+w*.26,r));
 vec3 skylight=mix(vec3(.729,.794,.886),vec3(1.134,1.074,.971),sun);
 float occluded=1.-smoothstep(.05,.291,1.-r);
 surface*=skylight*(1.-.398*occ)*(1.-.192*occluded);
 return surface+vec3(.029,.044,.057);
}
`
