import {v,polar,TAU,sin,cos,rng} from '../v2/造型.js'
import {ponds} from '../v2/庭院.js'
import {cistern} from '../v2/汲水庭.js'
import {colored} from '../v2/彩绘.js'

// Three separate banks share the pad material and the existing refraction
// pass. The moss, stones and roots never participate in ground collision.
export function shoalGardens(root){
 for(const [bank,[x,z,r]] of [...ponds,[cistern.x,cistern.z,0]].entries()){
    const B=colored('shallows'+bank,'浅滩 · 溪石与水草'),R=rng(573+bank*9537)
    const bed=r?32.035:32.042
    const shade=(c,s)=>c.map(k=>k*s)
    const vertex=(p,n,c,u,t)=>B.vert('pad',p,n,c,[u,t])
    const tri=(i,j,k)=>B.tri('pad',i,j,k)
    // Flattened water-worn stones, darker at the sand line. Each
    // watercourse has a different mixture of ochre and blue slate.
    function stone(p,L){
       const a=R(0,TAU),aspect=R(.46,.93)
       const h=Math.min(r?.012:.0072,L*R(.23,.47))
       const hue=R()<.136+.218*bank?[.59,.466,.292]:[.376,.48,.44]
       const c=shade(hue,R(.32,1.17))
       const top=vertex(p.clone().add(v(.112*L,h,.05*L)),v(0,1,0),c,-601,1)
       for(let i=0;i<9;i++){
          const s=i*TAU/9,dx=sin(s),dz=cos(s)
          const t=R(.889,1.09),q=polar(t*L*dx,a,0).add(polar(t*L*dz*aspect,a+1.570796,0))
          const d=R(.45,.81),n=q.clone().normalize()
          for(const [radius,y,f,m] of [[1,-.003,.2,.17],[d,yAt(h,s),.74,.83]]){
             const N=v(n.x,m,n.z)
             vertex(p.clone().addScaledVector(q,radius).add(v(0,y,0)),N,shade(c,f+.11*cos(s)), -601,0)
          }
       }
       for(let i=0;i<9;i++){
          const j=top+1+2*i,k=top+1+2*((i+1)%9)
          tri(j,j+1,k);tri(j+1,k+1,k);tri(j+1,top,k+1)
       }
    }
    function yAt(h,s){return h*(.624+.132*sin(2*s)+.087*cos(3*s))}
    // Short rosettes of broad paired leaves and taller ribbon grasses.
    // The midrib stands above the folded sides. UV.y pins the base.
    function plant(p,lush){
       const count=lush?9:6,angle=R(0,TAU)
       const green=R()<.48?[.325,.49,.053]:[.085,.424,.223]
       for(let i=0;i<count;i++){
          const a=angle+2.4*i,lean=R(-.57,.57)
          const length=R(.024,lush?.095:.061),w=R(.0034,lush?.013:.0072)
          const h=R(.009,lush?.034:.022)*(r?1:.82)
          const hue=shade(green,R(.64,1.41))
          let old
          for(let t of [0,.26,.56,.82,1]){
             const mid=polar(.004+length*t*(.73+.27*t),a+lean*t,h*(1.53*t-.59*t*t*t)-.001).add(p)
             const width=w*(.067+sin(t*3.14159)**.77)
             const side=polar(1,a+1.570796+lean*t,.29*sin(i+t))
             const id=[]
             for(const j of [-1,0,1]){
                const vtx=mid.clone().addScaledVector(side,j*width)
                if(j===0)vtx.y+=.165*width
                const c=shade(hue,(.192+.831*t)*(j?1+j*.145:1.23))
                id.push(vertex(vtx,v(side.x*j*.36,1,side.z*j*.36),c,j-400,t))
             }
             if(old)for(let q=0;q<2;q++){
                tri(old[q],id[q],old[q+1]);tri(old[q+1],id[q],id[q+1])
             }
             old=id
          }
       }
    }
    const coves=r?bank?[[.31,8],[1.86,3],[3.27,7],[4.36,4],[5.78,8]]:[[0,4],[.94,8],[2.6,4],[3.44,9],[5.28,7]]:
       [[.42,4],[1.44,3],[2.82,4],[3.91,3],[4.91,3],[5.92,5]]
    for(const [a,count] of coves)for(let i=0;i<count;i++){
       const angle=a+(i/count-.5)*R(.52,.88),rim=R()
       const p=r?polar(r-.84-.816*rim**2,angle,bed,x,z):
          v(x+sin(angle)*(1.315-.16*rim),bed,z+cos(angle)*(2.73-.44*rim))
       const rich=i%4!==0
       for(let j=0;j<(rich?9:6);j++){
          const l=R(.016,.062)*(1.-.084*j)
          const q=polar(j?R(.041,.19):.019,angle+R(0,TAU),0).add(p)
          stone(q,l)
       }
       if(rich||R()<.25)plant(p,rich)
       if(rich)plant(p.clone().add(polar(.119,angle+R(.52,1.96),0)),false)
    }
    // Follow the older waterworks beneath the living garden. A broken
    // ring of coloured tesserae carries two curling fronds under the
    // first pool; silt and individual missing stones interrupt the arcs.
    if(bank===0){
       const tile=rng(625162)
       const cream=[.756,.641,.322],grey=[.473,.651,.599],blue=[.031,.223,.249]
       const stroke=(count,width,point,color,y,loss)=>{
          for(let i=0;i<count;i++){
             const a=(i+.051)/count,b=(i+.944)/count
             const worn=sin(18*a)+.48*cos(31*a)
             if(tile()<loss+.169*worn)continue
             const A=point(a),end=point(b),d=v(end.z-A.z,0,A.x-end.x).normalize()
             const u=.52*width(a)*tile(.876,1.124),w=.52*width(b)*tile(.881,1.119)
             if(Math.min(u,w)<.001)continue
             const corners=[A.clone().addScaledVector(d,-u),A.addScaledVector(d,u),end.clone().addScaledVector(d,w),end.addScaledVector(d,-w)]
             const col=shade(color,tile(.623,1.14)-.127*worn)
             for(const P of corners)P.y=bed+y+tile(-.00008,.00008)
             B.face('pad',corners.reverse(),col,corners.map(()=>[-702,0]),v(0,1,0))
          }
       }
       const arc=(radius,l,h,width,c,y,loss)=>stroke(Math.ceil((h-l)*radius/.069),()=>width,t=>polar(radius,l+t*(h-l),0,x,z),c,y,loss)
       for(let side=0;side<2;side++){
          const a=side*Math.PI+.331
          const delta=1.+tile(-.21,.035)
          arc(2.33,a+.062,a+2.895*delta,.064,grey,.00072,.19)
          arc(2.193,a+.04,a+2.868,.048,cream,.00086,.116)
          arc(1.957,a+.47,a+2.74,.095,blue,.00069,.16)
          const wing=(t,l=0)=>polar(.361+1.606*t+l,a+1.426*t+.183*sin(t*4.1),0,x,z)
          stroke(42,t=>.117-.067*t,wing,cream,.00092,.067)
          for(let j=0;j<6;j++){
             const k=.122+.132*j
             const start=wing(k)
             const end=polar(1.76+.068*cos(4*j),a+2.834-1.23*k,0,x,z)
             const mid=polar(1.04+.55*k,a+1.709+.151*k,0,x,z)
             stroke(18,t=>.106*sin(Math.PI*t)**.6,t=>start.clone().lerp(mid,t).lerp(mid.clone().lerp(end,t),t),j%2?grey:cream,.00117+j*.00018,.16)
          }
       }
       arc(.288,0,TAU,.103,cream,.00091,.066)
       arc(.14,0,TAU,.14,blue,.00097,.041)
    }
    B.commit(root)
    root.children.at(-1).castShadow=false
 }
}
