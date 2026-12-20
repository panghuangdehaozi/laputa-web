import * as T from 'three'
import {colored} from './彩绘.js'
import {v,polar,rng,PI,sin,cos,TAU} from './造型.js'

// A leaf is attached to its own paving triangle. Sampling by area gives an
// even chance on narrow kerbs and broad flags, without leaves over the joints.
export function windfalls(root){
 const R=rng(319055),batches={}
 for(let o of root.children.slice()){
    const {surface:id,source}=o.userData
    if(!(id==='path'&&source==='garden'||source==='stonePaths'&&(id==='lane'||id==='paver')))continue
    const B=batches[source]??=colored(source==='garden'?'gardenAutumn':'alleyLeaves',source==='garden'?'小径 · 落叶与花瓣':'石街 · 墙边落叶')
    const N=new T.Vector3(),F=new T.Triangle(),G=o.geometry
    const P=G.attributes.position,idx=G.index.array
    const tol=source==='garden'?.0031:.0026
    for(let i=0;i<idx.length;i+=3){
       F.setFromAttributeAndIndices(P,idx[i],idx[i+1],idx[i+2])
       F.getNormal(N)
       if(N.y<.987)continue
       const center=F.getMidpoint(v())
       if(source==='garden'&&center.y<32.022||Math.hypot(center.x-17.96,center.z-10.93)<.372)continue
       const shade=sin(.82*center.x+1.713*center.z)*.58+cos(2.11*center.x-1.513*center.z)*.42
       const intensity=Math.max(0,.236+.84*shade)
       const count=Math.floor(R()+F.getArea()*(source==='garden'?11.87:46.82)*intensity)
       for(let j=0;j<count;j++){
          let alpha=R(.08,.79),beta=R(.052,.918-alpha)
          const p=F.a.clone().multiplyScalar(alpha).addScaledVector(F.b,beta).addScaledVector(F.c,1.-alpha-beta)
          p.y+=tol
          const a=R(0,TAU),r=source==='garden'?R(.0038,.0149):R(.0063,.0178),width=R(.258,.59)
          const tint=[0xb69a3e,0x8f9333,0x628846,0xb96734,0x566826,0xe8ae47,0xe7c570,0x727f30,0x889544,0xf5c492]
          const c=new T.Color(tint[Math.floor(R(0,tint.length))])
          const at=(x,z,f)=>{
             const q=polar(z*r,a,.0).add(polar(x*r*width,a+PI/2,0))
             q.y=-(q.x*N.x+q.z*N.z)/N.y+r*f
             return q.add(p)
          }
          const phase=R(.01,1.0),roll=R(.03,.162)
          const shape=[[-.017,-1,.025],[-.95,-.27,.11],[.03,-.18,.0],[.94,-.25,roll],[-.629,.526,.18],[0,.467,.039],[.564,.514,roll+.091],[-.212,1,.34]]
          const base=B.get('fallen').ps.length/3
          for(let [x,z,f] of shape)B.vert('fallen',at(x,z,f),v(x*.167,.95,-z*.074).normalize(),c.clone().multiplyScalar(.824+.132*z+.158*x).toArray(),[f,phase])
          for(let [a,b,c] of [[0,1,2],[0,2,3],[1,4,2],[4,5,2],[2,5,6],[2,6,3],[4,7,5],[5,7,6]])B.tri('fallen',base+a,base+b,base+c)
       }
    }
 }
 for(let B of Object.values(batches))B.commit(root)
}
