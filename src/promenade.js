import {windfalls} from './fallen.js'
// The path markers and the bas-relief of a rosette are laid out in
// metres in the local frame of each radial path. Small gaps, mineral
// inclusions and the original cracks in the slabs cut across the inlay.
export const pavement=`
float penLine(float d,float weight,float edge){
   return 1.-smoothstep(max(.0,weight-edge),weight+edge,abs(d));
}
vec3 oldPaving(vec3 c,vec2 p,vec3 slab,float wear,float mask){
   float r=length(p),a=atan(p.x,p.y);
   float sector=floor(a*1.90985932+.5);
   float angle=a-.5235987756*sector;
   vec2 axis=r*vec2(sin(angle),cos(angle));
   float mainPath=mod(sector,2.);
   float span=mix(1.15,1.59,mainPath);
   float dist=distance(eye,vec3(p.x,30.1,p.y));
   float arc38=abs(r-38.9);
   float arc21=abs(r-21.);
   float arc47=abs(r-47.);
   vec2 grid=mat2(.714,-.698,.698,.714)*p;
   vec3 limestone=nacre(grid*.218+.023*slab.rg);
   float mineral=.61*limestone.g+.39*slab.g;
   float stain=.23*noise(grid*.284+.017*limestone.rg)+.26*mineral+.51*wear;
   float joint=1.-smoothstep(.337,.776,slab.g);
   float irregular=noise(grid*8.12-.516*slab.rg);
   float edge=clamp(max(length(dFdx(p)),length(dFdy(p)))*.41,.0015,.071);
   float salt=noise(grid*22.718+limestone.rg);
   float aegean=.016*(irregular-.5)+.009*(salt-.5)+.023*(mineral-.67);
   vec3 honey=c*mix(vec3(.753,.771,.72),vec3(1.067,1.023,.996),smoothstep(.25,.846,stain));
   honey*=.847+.234*limestone.g+.096*(salt-.471);
   float splay=mainPath*clamp((axis.y-49.652)*.864,0.,.527);
   float bar=abs(axis.x)-span-splay+.245;
   float curb=min(min(arc38-1.915,arc21-1.075),arc47-1.075)+.287;
   float route=step(20.5,axis.y)*step(axis.y,49.55+mainPath*1.421);
   if(axis.y>49.57&&mainPath>.5)bar=max(bar,axis.y-50.752);
   // Follow the edge of the union of both paths. Smooth out only the small
   // outer corner. The paving courses themselves continue to the next ray.
   float band=route<.5?curb:min(bar,curb);
   float corner=abs(bar-curb);
   band-=.029*(1.-smoothstep(.0,.116,corner));
   float z=bar<curb?axis.y:(a*40.107);
   float t=abs(fract(z*4.31+salt*.039)-.5);
   float mortar=smoothstep(.367,.476,t);
   float patina=clamp(.531*stain+.352*irregular+.439*(1.-slab.g),.0,1.);
   vec3 mosaic=mix(vec3(.336,.463,.389),vec3(.256,.391,.342),patina)*(.682+.733*mineral);
   vec3 brass=mix(vec3(.567,.381,.194),vec3(.961,.743,.382),.476*wear+.55*limestone.r);
   float d=band+aegean;
   float broken=smoothstep(.218,.554,.3*mineral+.421*wear+.263*salt-.328*joint+.027*irregular);
   float seam=penLine(d,.069,edge)*(.83-.276*mortar);
   float braid=penLine(abs(d)-.102,.012,edge);
   float seamHi=penLine(d-.121,.009,edge);
   float opal=penLine(abs(d)+.276*t,.038,edge);
   vec3 ledge=mix(mosaic,brass,opal*.72);
   vec3 mixIn=mix(honey,ledge,broken*seam*.895);
   mixIn=mix(mixIn,honey*vec3(.668,.647,.604),braid*(.3+.61*broken));
   mixIn+=vec3(.152,.087,.06)*broken*seamHi;
   // Petals of a smaller rosette are cut into the stair landing.
   if(mainPath>.5&&abs(axis.x)<1.37&&abs(axis.y-50.291)<.513){
      vec2 pos=axis-vec2(0.,50.236);
      float theta=atan(pos.y,pos.x),radius=length(pos);
      float row=abs(pos.y)+abs(fract(pos.x*3.63+.5)-.5)*.349;
      float bead=penLine(row-.063+aegean,.024,edge)*smoothstep(.331,.46,abs(pos.x))*(1.-smoothstep(1.18,1.33,abs(pos.x)));
      float arc=abs(cos(4.*theta));
      float d=radius-.121-.187*pow(arc,1.78)+aegean;
      float paint=(1.-smoothstep(-edge,edge,d))*(.67+.26*arc);
      float channel=penLine(radius-.371+aegean,.022,edge);
      float rim=penLine(d,.016,edge)+penLine(radius-.317+aegean,.009,edge);
      float core=1.-smoothstep(.058,.107,radius);
      float relief=.38+.458*broken+.075*salt;
      mixIn=mix(mixIn,mosaic,.916*relief*max(max(bead,channel),paint));
      mixIn=mix(mixIn,brass*1.097,max(max(rim,core),.823*bead)*relief);
   }
   // Sunflower-shaped wind roses inlaid in the broad processional walk.
   float center=abs(sector-1.)<.3?39.78:38.9;
   if(mainPath>.5&&abs(axis.x)<1.42&&abs(axis.y-center)<1.42){
     vec2 rose=axis-vec2(0.,center);
     float h=atan(rose.x,rose.y),l=length(rose);
     vec2 petal=l*vec2(sin(h-round(h*1.9098593)*.5235987756),cos(h-round(h*1.9098593)*.5235987756));
     float len=smoothstep(.04,.13,l)*(1.-smoothstep(.684,.765,l));
     float wide=.117*max(0.,1.-pow(abs((l-.468)*2.827),1.57));
     float dc=abs(petal.x)-wide+aegean;
     float flute=len*penLine(dc,.016,edge);
     float fin=len*(1.-smoothstep(-edge,edge,dc))*smoothstep(.025,.106,l);
     float nerve=len*penLine(petal.x,.013,edge)*(1.-smoothstep(.33,.74,l));
     vec3 pointed=mix(brass,mosaic,.851-.446*sin(6.*h+1.57));
     float fillet=penLine(l-.854+aegean,.019,edge)+penLine(l-.927-aegean,.024,edge);
     float disk=1.-smoothstep(.115,.145,l);
     float f=.258+.588*broken;
     mixIn=mix(mixIn,pointed,f*.796*fin);
     mixIn=mix(mixIn,brass,(disk+nerve)*f*.92);
     mixIn=mix(mixIn,brass*.637,(fillet+flute)*f);
     mixIn+=vec3(.053,.041,.014)*penLine(l-.89,.015,edge);
   }
   // Fine weeds settle into cracks and the shadow of the grass.
   float dry=smoothstep(.368,.701,mask+.139*(wear-.41));
   vec3 green=pillow(p*.684+limestone.gb*.116);
   float creep=smoothstep(.545,.878,.432*dry+.456*joint+.256*irregular+.177*salt+.14*wear);
   mixIn=mix(mixIn,green*vec3(.729,.706,.546),.626*creep);
   return mix(honey,mixIn,1.-smoothstep(24.,62.,dist));
}
`

const {cos,sin,floor,min,max,abs,atan2,hypot,PI}=Math
// Several irregular pockets of spent petals, green leaves just torn loose by
// the wind, and older copper-coloured ones that have gathered at the verge.
export function pathEdges({add,geom,shader,paintGL,stock,fieldBeds,basins,U,air}){
 let seed=485197
 const u=(a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
 const paving=(x,z)=>{
    const r=hypot(x,z),a=atan2(x,z),s=Math.round(a*6/PI),t=a-s*PI/6
    const spoke=max(abs(r*sin(t))-(abs(s%2)?1.59:1.15),abs(r*cos(t)-35)-14.61)
    const d=(a*50/PI-floor(a*50/PI)-.5)*PI/50
    const R=r*cos(d)/cos(PI/100)
    const arc=min(abs(R-38.9)-1.915,abs(R-21)-1.075,abs(R-47)-1.075)
    if(spoke<0)return [30.1135,min(spoke,arc)]
    if(arc<0)return [30.093,arc]
    return [30.034,min(spoke,arc)]
 }
 const buds=[],shadow=[],idx=[],points=[],shade=[],items=[]
 const push=(x,y,z,k,l,w,paint)=>{
   const v=points.length/3
   points.push(x,y,z);shade.push(k,l,w);buds.push(...paint)
   return v
 }
 const palettes=[[0xeeca54,0xd08a33,0xb88640,0xfde398,0xe4bc71,0xc27832,0xbdb853,0x998242],[0x95ba35,0x5c8b32,0xc5c85b,0x74893d,0xb1be58,0x4e8126],[0xffb4a8,0xffd8b5,0xf4a58c,0xffefd8,0xeb9b96,0xfbe9cc]]
 function leaf(x,z,petal,age,direction,press=1){
    let [bed,e]=paving(x,z)
    if(bed<30.05||e<-1.39||e>-.035)return
    if(u()>.095+.88*Math.exp(1.46*e))return
    let len=(petal?u(.026,.068):u(.058,.201))*press,w=len*(petal?u(.33,.561):u(.169,.359))
    if(basins.some(b=>hypot(x-b.x,z-b.z)<b.r+.28))return
    items.push({ox:x,oy:bed,oz:z,petal})
    let a=direction+u(-1.181,1.182),c=cos(a),s=sin(a)
    let palette=palettes[petal?2:age]
    let base=palette[floor(u(0,palette.length))],lum=u(.829,1.014)
    let dye=[(base>>16)/255*lum,(base>>8&255)/255*lum,(base&255)/255*lum]
    const curl=len*u(.024,.168),rise=len*u(.016,.114),turn=u(-.126,.125)
    let last
    for(let j=0;j<=4;j++){
      let k=j/4
      let width=w*(petal?[.067,.581,.91,1,.37]:[.05,.769,1,.71,.012])[j]
      const forward=(k-.5)*len,skew=turn*len*sin(k*PI)
      const l=[]
      for(let sign of [-1,0,1]){
        let off=width*sign+skew
        let X=x+forward*s+off*c,Z=z+forward*c-off*s
        let y=bed+.0032+rise*(1-k)*(1-k)+curl*k*k+width*(sign>0?.19:sign<0?.04:.31)
        l.push(push(X,y,Z,sign,k,petal?1:0,dye))
      }
      if(j)for(let i=0;i<2;i++)idx.push(last[i],last[i+1],l[i],last[i+1],l[i+1],l[i])
      last=l
    }
    // A very short, tapered shadow lies directly on the same stone.
    for(let j of [-1,1])for(let k of [-1,1]){
       let X=x-.006+.649*len*k*s+j*w*c*1.22,Z=z-.004+.649*len*k*c-j*w*s*1.22
       const h=max(bed,paving(X,Z)[0])
       shadow.push(X,h+.00143,Z,j,k,.23+.316*len)
    }
 }
 const scatter=(x,z,range,count,blush=0)=>{
   let angle=u(.075,1.42)
   const age=u()<.36?1:0
   for(let j=0;j<count;j++){
      let a=u(0,PI*2),r=range*u()**.714
      let X=x+r*sin(a)*1.36,Z=z+.193*r*sin(a)+r*cos(a)
      leaf(X,Z,u()<blush,u()<.78?age:1-age,angle)
   }
 }
 for(let [p,r,a,s] of stock.trees){
   if(p.y<29||s==='cypress')continue
   scatter(p.x+1.94,p.z+1.28,r*1.39,150,s==='apple'?.766:0)
 }
 for(let [p,r] of fieldBeds)if(r>1)scatter(p.x+1.32,p.z+1.05,r*1.784,95,.86)
 for(let i=0;i<128;i++){
    let a=u(-PI,PI),r=i%3?21+(u()<.5?-1:1)*.942:i%2?40.531:37.292
    scatter(r*sin(a),r*cos(a),u(.424,1.22),u(13,42))
 }
 for(let [x,z,size,count] of [[-7.79,40.39,.628,79],[-9.08,37.354,1.642,56],[-11.07,37.87,1.37,73],[-9.53,40.331,.37,45],[-5.19,38.94,1.54,47],[-16.6,29.4,1.013,51],[-17.3,23.,1.1,86],[17.12,39,.92,44],[-25.5,14.4,2,46]])scatter(x,z,size,count)
 for(let [x,z] of [[-6.469,39.929],[-8.628,39.41],[-10.226,37.3],[-11.49,36.334],[5.44,40.063],[7.721,36.391]])
   scatter(x,z,.71,31,.821)
 const litter=geom({position:[points,3],coord:[shade,3],pigment:[buds,3]},idx)
 const vs=`
   attribute vec3 pigment,coord;
   varying vec3 p,ink,q;
   void main(){
     ink=pigment;p=position;q=coord;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`
 const piece=add(litter,shader(vs,paintGL+`
    varying vec3 p,ink,q;
    void main(){
      float sun=castShadow(p+.079*light);
      float mid=1.-smoothstep(.01,.074+fwidth(q.x),abs(q.x));
      float cut=abs(fract(5.68*q.y-.58*abs(q.x))-.5);
      float vein=1.-smoothstep(.007,.124+fwidth(cut),cut);
      vec3 c=ink*(.887+.116*q.y+.069*q.x);
      c+=vec3(.151,.106,.078)*(mid+.397*vein)*(1.-q.z*.58);
      c*=mix(vec3(.582,.719,.87),vec3(1.051,1.02,.939),sun);
      gl_FragColor=vec4(c,.216);
    }`,{polygonOffset:true,polygonOffsetFactor:-.17,polygonOffsetUnits:-1}))
 const xy=[],shadows=[],ix=[]
 for(let i=0;i<shadow.length;i+=6){
   let j=xy.length/3
   xy.push(...shadow.slice(i,i+3));shadows.push(...shadow.slice(i+3,i+6))
   if(j%4===3)ix.push(j-3,j-2,j,j-3,j,j-1)
 }
 const penumbra=add(geom({position:[xy,3],stain:[shadows,3]},ix),shader(`
   attribute vec3 stain;
   varying vec3 q;
   void main(){q=stain;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   `varying vec3 q;
   void main(){float ao=1.-smoothstep(.21,1.,dot(q.xy,q.xy));gl_FragColor=vec4(.111,.079,.087,q.z*ao);}`,
  {depthWrite:false,forceSinglePass:true,transparent:true,polygonOffset:true,polygonOffsetFactor:-.113,polygonOffsetUnits:-.41}))
 return windfalls({U,items,piece,penumbra,paving,basins,air})
}

export const limestone=`
// Weather follows the compass, the rain and the height above the ground.
// Vertical washes are independent of stone courses. Creamy limestone holds
// a warm edge, with cool mineral deposits around the wet mortar.
vec3 sacredStone(vec3 c,float m,vec3 p,vec3 n,vec2 local,vec3 fine,vec2 uv){
    vec2 ws=p.xz+.021*p.y;
    vec2 vertical=vec2(p.x*.773-p.z*.642,p.y);
    float high=noise(ws*.912+.15*p.y);
    float grain=noise(uv*vec2(4.7,2.8)+.36*fine.gb);
    float stain=noise(vertical*vec2(1.714,.368)+.27*high);
    float runoff=noise(vertical*vec2(8.092,.597)+.13*grain);
    float grime=.332*runoff+.368*stain+.3*high;
    vec3 glaze=nacre(uv*.382+.037*fine.rg);
    vec3 smoothStone=nacre((uv.yx*vec2(.91,-.861)+vertical*.371)*.528+.047*glaze.rg);
    float milk=.46*glaze.g+.36*smoothStone.g+.18*fine.g;
    float age=smoothstep(.41,.757,grime+.562*(.71-milk));
    float base=(1.-smoothstep(30.18,31.689,p.y))*(.763+.27*(1.-max(0.,n.y)));
    vec3 cut=c*(.664+.233*glaze+.193*smoothStone);
    cut*=.923+.083*grain+.073*high+.092*(fine*.49-.337);
    cut*=mix(vec3(.987,1.012,1.021),vec3(1.,.947,.837),age);
    float shade=(1.-smoothstep(.145,.829,n.y));
    float wash=smoothstep(.291,.823,grime+.677*(.576-milk));
    float scab=smoothstep(.661,.92,.478*grime+.234*high+.196*grain+.27*age);
    cut*=1.-.146*age*shade-.163*base*(.33+.71*wash);
    vec3 bryophyte=pillow(uv*.49+.066*glaze.rg);
    float moss=smoothstep(.32,.871,.337*base+.51*scab+.3*age+.153*grain+.246*(1.-fine.g)-.273);
    cut=mix(cut,bryophyte*vec3(.869,.906,.631),moss*.897);
    if(m>3.695&&m<3.761){
       // A subtle joint and a pale sunward rim where lead sheets meet.
       float t=local.y*.817;
       float fineGrout=abs(fract(t+.02*grain)-.5);
       float slant=clamp(fwidth(t),.002,.289);
       float soft=penLine(fineGrout,.012,slant*.51)*(1.-smoothstep(.083,.24,slant));
       cut*=1.-.23*soft;
       cut=mix(cut,cut*vec3(.652,.792,.785),.713*smoothstep(.43,.801,.596*wash+.413*stain-.12*n.y));
       cut+=vec3(.075,.07,.063)*(1.-soft)*max(.0,n.y);
    }
    if(m>3.779&&m<3.858){
       float strip=floor((local.y+.039)*5.);
       float eyelet=abs(fract((local.x+.019*(grain-.46))*1.11111+.5*mod(strip,2.))-.5);
       float joint=penLine(eyelet,.008,.009+.28*min(fwidth(eyelet),.051));
       float accent=noise(local*.577+.517*glaze.rg);
       cut*=.884+.153*accent-.313*joint;
       if(m>3.824)cut*=vec3(.969,.924,.831);
       cut*=mix(vec3(.61,.687,.647),vec3(1.),smoothstep(.34,.96,n.y)*.72+.24);
    }
    if(m>3.863){
       vec3 patina=patinaAt(uv*vec2(.317,.564)+.133*glaze.rg);
       float malachite=smoothstep(-.018,.157,patina.g-patina.r+.222*(grime-.39));
       cut=mix(vec3(.563,.369,.223),vec3(1.051,.847,.481),.221+.58*patina.r+.14*grain);
       cut=mix(cut,vec3(.237,.452,.419)*(.667+.56*milk),malachite);
       cut*=.786+.318*glaze.g;
       float gold=pow(max(.0,dot(reflect(-light,n),normalize(eye-p))),13.);
       cut+=vec3(.417,.31,.152)*gold;
    }
    return cut;
}`
