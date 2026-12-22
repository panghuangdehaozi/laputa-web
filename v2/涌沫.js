import * as T from 'three'
import {colored} from './彩绘.js'
import {falls} from './水渠.js'
import {v,polar,rng,PI,TAU,sin,cos} from './造型.js'

// Continuous spill crests at each plunge pool and lower spray beneath
// the individual paddles of the waterwheel.
export function whitewater(root){
 const B=colored('surf','水渠 · 回卷的浪花')
 const R=rng(588149)
 for(const {ci,angle:a,lo,w,level,r,reach,dx} of falls){
    if(level===2)continue
    const right=polar(1,a+PI/2,0),forward=polar(1,a,0)
    const center=polar(r+reach,a,lo).addScaledVector(right,dx)
    function foam(u,z,rad,length,h,phase,side){
       const n=20,num=7
       const pt=center.clone().addScaledVector(right,u).addScaledVector(forward,z)
       const ink=[.683,.874,.945]
       for(let k=0;k<=num;k++)for(let i=0;i<=n;i++){
          const t=PI*.536*(1-k/num),b=TAU*i/n
          const swell=.907+.091*sin(b*5.+phase)+.077*cos(b*3.+phase)
          const x=sin(t)*cos(b),z=sin(t)*sin(b),y=cos(t)
          const p=pt.clone().addScaledVector(right,(x*swell+side*y*.18)*rad).addScaledVector(forward,(z*swell+.37*y)*length)
          p.y+=h*(y*(1+.296*sin(2.11*p.x+phase))+.058*sin(t)*cos(2.*t)*sin(3.*b)-.141)
          const norm=right.clone().multiplyScalar(x).addScaledVector(forward,z).add(v(0,y+.183,0)).normalize()
          const c=ink.map((q,j)=>q*(.722+.223*y)+.071)
          const idx=B.vert('spume',p,norm,c,[y*h,phase])
          if(k&&i){
             B.tri('spume',idx-n-2,idx-n-1,idx)
             B.tri('spume',idx-n-2,idx,idx-1)
          }
       }
    }
    // Five unbroken rollers run down the channel. Keep the highest
    // frequencies in the paint: moving them into a coarse surface made
    // individual triangles flash at the pool's waterline.
    const lather=rng(382415+Math.round(957*w+ci*619+level*341))
    for(let row=0;row<5;row++){
       const start=-.178+.116*row
       const frequency=R(14,21),phase=R(0,TAU)
       const strength=[.063,.077,.065,.043,.031][row]
       const M=Math.ceil(w*134)+3,N=18
       for(let j=0;j<=M;j++){
          const t=j/M,u=(t-.5)*w*1.058
          const wave=sin(frequency*u+phase)+.33*cos(37.47*u-1.831*phase)+.16*sin(56.76*u+phase)
          const fringe=Math.min(1,(1.-Math.abs(2*t-1))*7.71)
          const h=strength*(.88+.226*wave+.048*sin(52*u+phase))*fringe
          const offset=start+.026*sin(12.318*u+phase)+.029*wave
          for(let k=0;k<=N;k++){
             const f=k/N,carve=sin(PI*f)
             const turning=.49+.051*sin(27*u+phase)+.039*cos(16*u-2.671*phase)
             const roll=Math.exp(-((f-turning)**2)/.074)
             const y=h*(.617*roll+.452*carve)+.0037*carve*sin(38*u+7*f+phase)-.012
             const advance=(f-.5)*(.248+.026*wave)+.011*roll
             const q=center.clone().addScaledVector(right,u+.003*sin(3.17*f+wave)).addScaledVector(forward,offset+advance)
             q.y+=y
             const normal=forward.clone().multiplyScalar((f-turning)*2.4).addScaledVector(right,.29*sin(21.31*u-4*f)).add(v(0,1,0)).normalize()
             const tone=.261+.591*roll+.08*wave
             const idx=B.vert('spume',q,normal,[.34+.596*tone,.685+.282*tone,.736+.219*tone],[Math.max(0,y),-1.-phase-.37*wave])
             if(j&&k){
                const prev=idx-N-1
                B.tri('spume',prev-1,prev,idx)
                B.tri('spume',prev-1,idx,idx-1)
             }
          }
       }
    }
    // Isolated lips on the rolls catch the light. Their lower edges
    // start submerged and the outflow carries the highest part forward.
    for(let k=0;k<Math.ceil(w*43);k++){
       const u=lather(-.493,.493)*w,z=lather(-.144,.271)
       const scale=(.68+.32*cos(7.64*z))*(1.-.457*Math.pow(2.*u/w,6))
       const width=lather(.028,.096)*scale
       const h=Math.min(1.042*width,lather(.041,.084)*scale)
       foam(u,z,width,width*lather(.693,1.223),h,1.14+lather(0,5.81),lather(-1.,1.))
    }
    if(ci===0&&level===1){
       // The small wavetrain rides the wood at the downstream waterline.
       // UV.y in 8..14 denotes one of the low crests. 32..33 denotes
       // an ejected bead, positioned at its resting phase for glTF.
       for(let j=0;j<63;j++){
          const u=R(-.337,.333),age=R(0,1)
          const z=43.681+age*age*.327-(r+reach)
          const width=R(.015,.068)*(1-.27*age)
          foam(-.484+u,z,width,R(.027,.073),R(.027,.087)*(1-.55*age),8.+R(0,TAU),R(-1,1))
       }
       const shape=new T.IcosahedronGeometry(1,0).attributes.position
       for(let j=0;j<164;j++){
          const age=(.166+R(-.231,.379)+1)%1
          const arc=R(.019,.084)
          const sz=R(.00164,.00561)
          const flight=age*age
          const center=polar(43.683+.246*age-.044*flight,a,lo+arc*4.*(age-flight))
                         .addScaledVector(right,-.484+R(-.327,.327))
          for(let i=0;i<shape.count;i++){
             const d=v().fromBufferAttribute(shape,i)
             const p=center.clone().addScaledVector(d,sz)
             p.y+=sz*.624*d.y
             const normal=d.clone().add(v(0,.193,0)).normalize()
             const k=B.vert('spume',p,normal,[.726,.942,.997],[arc,32+age])
             if(i%3===2)B.tri('spume',k-2,k-1,k)
          }
       }
    }
 }
 B.commit(root)
}
export function surfPaint(object,env,TEX){
 for(const o of object.children){
    if(o.userData.surface!=='spume')continue
    // Foam sits above the refracted water. Compositing it with the
    // submerged stone bed projects its crests down into the canal.
    o.castShadow=false;o.renderOrder=13
    o.material.dispose()
    o.material=new T.ShaderMaterial({uniforms:{tm:env.uTime,field:{value:TEX.field},hour:env.uHour},
       transparent:true,forceSinglePass:true,side:T.DoubleSide,depthWrite:false,
       vertexShader:`
         uniform float tm;
         varying vec3 pos,n;
         varying float seed,crest;
         void main(){
            vec3 p=position;
            seed=uv.y;
            crest=uv.x;
            float angle=seed+3.541*tm;
            float foam=.282*sin(angle)+.243*cos(2.129*angle+p.x*7.)+.13*sin(tm*9.32+11.23*p.z);
            if(seed<1.){
               float slide=dot(p.xz,normalize(p.xz));
               float crossing=5.978*tm-23.37*slide+seed;
               foam=.46*foam+.22*sin(crossing)+.092*cos(7.85*tm-21.68*p.x+17.21*p.z);
               p.xz+=normalize(p.xz)*uv.x*.21*cos(crossing);
            }else if(seed<7.){
               float rush=4.32*tm+.56*sin(seed*19.28)+seed;
               foam=.231*foam+.22*sin(rush)+.126*cos(rush*1.79-2.32*seed);
               p.xz+=normalize(p.xz)*uv.x*.56*(.583-.91*cos(rush));
            }
            if(seed>31.){
               // Eighteen paddles revolve at .731 rad/s around the axle.
               // The launch times cluster just after each one breaks free.
               float f=seed-32.,a=fract(f+tm*(13.158/6.2831853));
               p.y+=crest*4.*(a-a*a-f+f*f)-.022*(1.-smoothstep(.0,.033,min(a,1.-a)));
               p.xz+=vec2(.171211,.985235)*(.246*(a-f)-.044*(a*a-f*f));
               crest=.043+.03*sin(a*3.14159);
            }else{
               if(seed>7.)foam+=.392*cos(1.1+13.158*tm+.34*sin(seed)+6.*(position.z-41.7));
               p.y+=uv.x*foam;
               p.xz+=uv.x*(seed<1.?.106:.279)*vec2(sin(tm+seed),cos(angle));
            }
            pos=p;n=normal;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
         }`,
       fragmentShader:`
         varying vec3 pos,n;
         varying float seed,crest;
         uniform float tm,hour;
         uniform sampler2D field;
         void main(){
            vec2 p=(pos.xz+.556*pos.y)*.682+seed*.17;
            vec3 coarse=texture2D(field,p+tm*vec2(-.103,.215)).rgb;
            vec3 mid=texture2D(field,2.21*p+tm*vec2(-.171,-.182)+coarse.rb*.12).rgb;
            vec3 fine=texture2D(field,4.61*p+tm*vec2(-.56,.313)+mid.rb*.19).rgb;
            vec3 lace=texture2D(field,9.76*p-tm*vec2(.93,.351)+mid.rb*.21).rgb;
            float d=coarse.g*.4+mid.r*.27+mid.g*.13+fine.b*.2;
            float cover=smoothstep(.301,.618,d+.113*n.y+1.871*crest+.163*(fine.r-.447));
            float sheen=smoothstep(.496,.716,.383*fine.b+.262*lace.r+.219*mid.b+.14*coarse.g);
            float cresting=smoothstep(.016,.122,crest);
            float drop=.084+.31*smoothstep(.39,.617,d)+.354*n.y+.281*sheen+.16*cresting;
            vec3 color=mix(vec3(.116,.449,.612),vec3(.954,.993,.972),clamp(drop,.0,1.));
            color*=.871+.217*fine.b;
            float alpha=cover*(.064+.596*smoothstep(.003,.044,crest)+.277*sheen);
            // Carry a second, finer layer of foam downstream. The
            // holes break the silhouette, not just the surface colour.
            vec2 stream=normalize(pos.xz);
            vec2 slip=pos.xz-stream*tm*.294;
            vec3 film=texture2D(field,slip*6.13+pos.y*vec2(2.141,7.318)+.167*mid.rg).rgb;
            float patchy=.574*film.b+.296*film.g+.13*lace.b;
            if(seed<1.){
               float white=smoothstep(.318,.743,d+.179*n.y+.176*(lace.r-.536));
               float pores=smoothstep(.352,.616,lace.g*.49+.41*fine.r+.18*mid.b);
               color=mix(vec3(.261,.622,.714),vec3(.997,.991,.953),.11+.357*white+.195*pores);
               float fringe=smoothstep(.004,.037,crest+.019*(lace.r-.481));
               float lacework=smoothstep(.357,.673,pores*.44+coarse.b*.35+.22*fine.g);
               float gaps=smoothstep(.332,.586,patchy+.068*white);
               alpha*=fringe*(.061+.246*pores+.481*lacework)*(.41+.64*gaps);
               color=mix(color,vec3(.962,.991,.951),.361*white);
            }
            else if(seed<7.){
               float soft=smoothstep(.002,.037,crest+.02*(mid.g-.5));
               float swirl=.411*lace.g+.278*fine.r+.311*mid.b;
               float fleck=smoothstep(.439,.598,swirl+.071*n.y);
               float edge=pow(1.-clamp(abs(dot(normalize(cameraPosition-pos),normalize(n))),.0,1.),2.);
               float tear=smoothstep(.298,.613,patchy+.074*(1.-edge)+.071*sheen);
               alpha*=soft*tear*(.043+.254*fleck+.217*sheen+.086*edge);
               color=mix(vec3(.34,.656,.735),vec3(.949,.999,.958),.382+.382*fleck+.179*edge);
            }
            if(seed>31.){
               float a=fract(seed+tm*(13.158/6.2831853));
               color=vec3(.744,.946,1.)+.144*pow(max(.0,n.y),4.);
               alpha=(.312+.293*max(0.,n.y)+.176*sheen)*smoothstep(.026,.161,min(a,1.-a));
            }else if(seed>7.){
               color=mix(color,vec3(.917,.999,1.),.41);
               alpha+=.437*smoothstep(.0,.036,crest)*(.677+.323*sheen);
            }
            if(alpha<.012)discard;
            gl_FragColor=vec4(color*mix(vec3(1.),vec3(1.,.919,.927),hour),alpha);
         }`})
 }
}
