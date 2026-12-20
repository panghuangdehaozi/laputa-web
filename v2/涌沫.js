import * as T from 'three'
import {colored} from './彩绘.js'
import {falls} from './水渠.js'
import {v,polar,rng,PI,TAU,sin,cos} from './造型.js'

// Low rolling pillows of foam at each plunge pool. A second rank breaks
// downstream, with smaller tufts crossing the transition to the flat reach.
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
    for(let row=0;row<3;row++){
       const num=Math.ceil(w*8.8)+row*8
       const depth=row===0?.041:row===1?.232:.463
       for(let j=0;j<num;j++){
          const u=((j+R(.14,.91))/num-.5)*w*.941
          const z=depth+.082*sin(19.82*u)+R(-.105,.109)
          const taper=1-.273*row
          const span=R(.081,.173)*taper
          foam(u,z,Math.min(w*.49-Math.abs(u),span),span*R(.897,1.57),span*R(.316,.837),R(0,TAU),R(-1,1))
       }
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
    o.castShadow=false;o.renderOrder=7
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
               p.xz+=uv.x*.376*vec2(sin(tm+seed),cos(angle));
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
            float cover=smoothstep(.417,.69,d+.068*n.y+.696*crest+.099*(fine.r-.447));
            float sheen=smoothstep(.496,.716,.383*fine.b+.262*lace.r+.219*mid.b+.14*coarse.g);
            float cresting=smoothstep(.016,.122,crest);
            float drop=.084+.31*smoothstep(.39,.617,d)+.354*n.y+.281*sheen+.16*cresting;
            vec3 color=mix(vec3(.116,.449,.612),vec3(.954,.993,.972),clamp(drop,.0,1.));
            color*=.871+.217*fine.b;
            float alpha=cover*(.171+.457*smoothstep(.004,.063,crest)+.317*sheen);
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
