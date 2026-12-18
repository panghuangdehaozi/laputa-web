import * as T from 'three'
const {sin,cos,PI,hypot,round}=Math, tau=PI*2
// Nine cast outlets tip outwards on the rim of a small lotus. Each shell
// consists of a turned profile and a fluted part, including its relief normals.
export function springCourt({x,z,r,blocks,fountainShapes,geom}){
 const ps=[],ns=[],uv=[],ink=[],idx=[]
 const H=30.04
 const seats=round(r*tau/1.194)
 function wheel(profile,metal=0,N=63,flutes=0,axis=0,offset=0,y0=0,tip=0,repeat=0){
    const start=ps.length/3
    const si=sin(axis),co=cos(axis),c=cos(tip),s=sin(tip)
    const lift=(a,b,d)=>[co*a+si*(d*c+b*s),b*c-d*s,-si*a+co*(d*c+b*s)]
    function point(i,t){
       const [radius,h,k=1,dr=0,dy=0]=profile[i]
       const f=flutes>0?Math.pow(.5+.5*cos(t*flutes),.641):0
       let d=radius+dr*f
       return lift(d*sin(t),h+dy*f,d*cos(t))
    }
    for(let i=0;i<profile.length;i++)for(let j=0;j<=N;j++){
       let a=j/N*tau,q=point(i,a),v=point(i,a+.001),p=point(i,a-.001)
       const u=point(Math.max(i-1,0),a),w=point(Math.min(i+1,profile.length-1),a)
       const A=new T.Vector3(v[0]-p[0],v[1]-p[1],v[2]-p[2])
       const B=new T.Vector3(w[0]-u[0],w[1]-u[1],w[2]-u[2])
       const norm=A.cross(B).normalize()
       ps.push(x+si*offset+q[0],H+y0+q[1],z+co*offset+q[2])
       ns.push(norm.x,norm.y,norm.z)
       const value=profile[i][2]??1
       uv.push(j/N*(repeat||Math.max(1,round(tau*profile[0][0]))),a)
       ink.push(value,r,hypot(si*offset+q[0],co*offset+q[2]),metal)
       if(i&&j){
          const h=start+i*(N+1)+j,b=h-N-1
          idx.push(b-1,b,h,b-1,h,h-1)
       }
    }
 }
 let N=seats*3
 // A narrow lip of green porcelain remains just above the waterline.
 const curb=(shape,k)=>wheel(shape.map(([d,...attrs])=>[r+d,...attrs]),k,N,0,0,0,0,0,seats)
 curb([[.299,-.054,.55],[.314,.105,.69],[.312,.126,.89],[.244,.191,1.03],[.242,.212,.865],
 [.235,.437,.928],[.247,.479,.823],[.265,.491,.746],[.267,.511,.883],[.216,.546,.677],[-.238,.534,.794],[-.24,-.023,.51]],1)
 curb([[.255,.497,.594],[.316,.526,.785],[.322,.548,1.043],[.319,.577,.822],[.347,.589,.746],[.351,.635,.967],[.335,.655,1.097],[.29,.667,1.02],[-.252,.665,1.],[-.312,.658,1.08],[-.332,.628,1.034],[-.326,.547,.83],[-.303,.518,.86],[-.237,.508,.632]],2)
 curb([[-.239,.533,.832],[-.279,.517,.882],[-.281,.481,1.],[-.267,.436,.965],[-.269,.405,.634]],3)
 if(r<6){
    wheel([[1.089,.03,.49],[1.088,.443,.779],[1.125,.478,.708],[1.134,.54,1.022],[1.121,.586,1.],[1.062,.616,1.047],[.994,.629,.81],[.99,.682,.984],[.968,.846,.91],[.959,.876,.794],[.993,.889,.73],[.992,.927,1.073],[.972,.952,1.081],[.938,.961,1.],[.65,.965,.842]],0)
    wheel([[.984,.689,.82],[.998,.714,1.095],[.995,.795,.95],[.982,.829,.79]],4,72,0,0,0,0,0,27)
    wheel([[.846,.931,.86],[.846,.97,1.03,.031],[.775,1.042,1.13,.054,.043],[.577,1.11,.945,.061,.061],[.49,1.18,.82,.028],[.461,1.22,.731]],0,108,18)
    wheel([[.482,1.16,.634],[.489,1.209,.966],[.484,1.24,1.126],[.348,1.26,.946],[.331,1.287,.842]],5)
    wheel([[.365,1.209,.789],[.365,1.26,.841,.017],[.316,1.294,1.,.038],[.284,1.591,1.051,.047],[.332,1.721,.89,.037],[.412,1.789,.834]],0,108,18)
    wheel([[.376,1.686,.849],[.421,1.711,1.124],[.424,1.755,.837],[.396,1.79,.702]],5)
    wheel([[.33,1.72,.63],[.423,1.786,.74,.033],[.665,1.842,.817,.074,-.062],[.892,1.937,.932,.083,-.06],[.991,2.052,1.019,.044,-.014],[1.018,2.117,1.064,.022],[1.018,2.14,.82]],0,126,18)
    wheel([[1.,2.079,.726],[1.058,2.122,.968],[1.069,2.143,1.061],[1.073,2.203,.987],[1.057,2.228,.945],[1.056,2.246,.903],[1.029,2.274,1.063],[.966,2.29,1.026],[.944,2.274,.781],[.912,2.231,.867],[.83,2.132,.765]],0,81)
    wheel([[1.064,2.146,.738],[1.079,2.161,1.081],[1.083,2.189,1.],[1.071,2.206,.826]],4,72,0,0,0,0,0,36)
    wheel([[.937,2.253,.671],[.893,2.253,.986],[.022,2.253,.756]],6)
    wheel([[.414,2.213,.69],[.427,2.279,.829,.045],[.349,2.381,1.019,.052,.065],[.259,2.442,1.09,.043,.105],[.207,2.514,1.12,.017,.079],[.138,2.479,.73]],3,81,9)
    wheel([[.239,2.29,.849],[.241,2.445,.87],[.211,2.546,1.05],[.112,2.625,.84],[.118,2.678,1.32],[.08,2.715,1.14],[.002,2.879,1.15]],5,54,9)
    for(let j=0;j<9;j++){
       wheel([[.063,-.112,.611],[.064,.024,.921],[.074,.049,1.164],[.076,.078,1.],[.071,.092,1.241],[.039,.092,.686],[.029,.068,.328]],5,12,0,j*tau/9,.304,2.47,.547)
    }
 }
 const g=geom({position:[ps,3],normal:[ns,3],ink:[ink,4],uv:[uv,2]},idx)
 blocks.push(g);fountainShapes.add(g)
}
export function fountainFinish(shader,paintGL){
 return shader(`attribute vec4 ink;
 varying vec4 v;varying vec3 p,n;varying vec2 a;
 void main(){p=position;n=normal;v=ink;a=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,paintGL+`
 varying vec4 v;varying vec3 p,n;varying vec2 a;
 void main(){
    vec3 N=normalize(n);
    vec3 viewer=normalize(eye-p);
    float kind=v.w,y=p.y-30.04;
    float r=v.y,m=v.z;
    float s=smoothstep(.29,.814,abs(N.y));
    vec2 q=vec2(a.x,y*1.39);
    vec2 st=mix(vec2(a.x*1.129,y*1.624),p.xz,s);
    vec3 rock=nacre(.485*st+.864);
    vec3 leaf=pillow(.931*st);
    vec3 copper=patinaAt(st*.336+.136);
    float wash=noise(st*2.087+.168*rock.r);
    float vein=noise(st*18.16);
    float shadow=castShadow(p+.033*N);
    float direct=dot(light,N);
    float sun=smoothstep(-.129,.458,direct)*shadow*(.592+.408*max(0.,direct));
    vec3 reflected=reflect(-viewer,N);
    float rim=1.-clamp(dot(viewer,N),0.,1.);
    float glint=pow(max(0.,dot(reflected,light)),30.)*shadow;
    float wet=1.-smoothstep(.435,.563,y+.056*wash+.024*vein);
    vec3 col=vec3(.891,.815,.692)+(rock-vec3(.824,.779,.65))*.828+.12*(vein-.5);
    col*=.92+.117*wash;
    float spec=.054;
    if(kind<2.5){
       if(kind>.5){
          float h=kind<1.5?.461:0.;
          float g=a.x+h+rock.g*.014+.0015*vein;
          float w=min(.25,fwidth(a.x));
          float seam=abs(fract(g+.5)-.5);
          float shell=1.-smoothstep(.001,.012+.52*w,seam);
          col*=.934+.079*hash(vec2(floor(g),kind));
          col-=vec3(.456,.371,.286)*shell*(1.-smoothstep(.047,.282,w));
          col+=.121*(1.-smoothstep(.008,.021+w,abs(seam-.013)))*(1.-shell);
          float stains=noise(vec2(a.x*3.401,y*.999))*.77+.26*noise(st*9.1);
          float dark=1.-smoothstep(.145,.585,y+.081*rock.r);
          col-=vec3(.188,.13,.087)*dark;
          float niches=.19*(1.-smoothstep(.018,.135,seam))+.12*dark+.07*(1.-smoothstep(.026,.112,abs(y-.504)));
          float moss=smoothstep(.699,.861,stains+.198*(vein-.46)+niches-.118*s);
          col=mix(col,leaf*vec3(1.06,.984,.889),.94*moss);
       }else{
          float lichen=smoothstep(.773,.918,wash*.639+.52*vein+.132*wet);
          col=mix(col,leaf,lichen*.677);
          col*=1.-.157*(1.-smoothstep(.214,.441,abs(y-1.74)))*(1.-smoothstep(.21,.401,direct));
       }
    }else if(kind<5.5){
       vec3 bronze=vec3(.733,.477,.213)+(copper-vec3(.578,.419,.253))*.707;
       vec3 cyan=vec3(.14,.522,.475)+.389*(copper-vec3(.51,.384,.287))+.19*(wash-.512);
       float oxidised=smoothstep(.139,.474,copper.b-copper.r+.13*vein+.069*wash);
       col=mix(bronze,cyan,oxidised);
       spec=.329;
       if(kind<4.5){
          float g=abs(fract(a.x)-.5);
          float b=abs(y-(y>1.?2.18:.762));
          float z=abs((y>1.?39.:18.)*b-.66+1.27*g);
          float spangle=1.-smoothstep(.013,.119+fwidth(a.x),z);
          float line=smoothstep(.5,.76,(y>1.?36.:23.)*b);
          col=mix(cyan*vec3(.76,.866,.885),bronze,kind<3.5?.046:max(line,spangle));
          spec=.219;
       }
       col+=vec3(.112,.184,.181)*pow(rim,3.)+.13*smoothstep(.37,.496,reflected.y);
    }else{
       float w=noise(p.xz*4.+.78*tm);
       float ripple=abs(sin(m*29.-5.31*tm+w*5.761));
       col=mix(vec3(.11,.478,.499),vec3(.579,.887,.907),.73*rim+.29*w+.143*pow(ripple,10.));
    }
    col*=v.x*mix(vec3(1.),vec3(.46,.697,.733),wet);
    float occ=1.-.252*shelterAt(p+N*.219);
    col=col*mix(vec3(.544,.66,.84)+vec3(.126,.126,.112)*N.y,vec3(1.122,1.083,.984),sun)*occ;
    col+=vec3(.023,.054,.102)*(1.-sun)+glint*spec;
    if(y<1.88)col+=vec3(.016,.064,.078)*(.5+.5*sin(21.*m-tm*3.204+13.*a.y+4.53*wash))*(.4+.6*shadow);
    gl_FragColor=vec4(air(col,p),1.);
 }`)
}
