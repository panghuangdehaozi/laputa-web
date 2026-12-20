import * as T from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {v,polar,rng,TAU,PI,sin,cos} from './造型.js'
import {kerb} from './庭院.js'

// A crown consists of overlapping scalloped sprays. Each tier grows upwards
// from the stem, with leeward tips drawn farther out than the sheltered side.
export function cypress(W,x,z,h){
 const R=rng(((x+40)*159607+(z+41)*4981)|0)
 const phase=R(0,TAU),lean=R(-.12,.12),twist=R(.018,.049)
 function at(t){
   return v(x+h*(lean*t*t+.023*sin(5.3*t+phase)),31.97+t*h,z+h*(twist*t+.025*sin(4.9*t+phase)))
 }
 W.tint('stem')
 W.sweep([0,.24,.57,.83,.982].map(at),[.042,.03,.022,.013,.004].map(r=>r*h),7,11,.084)
 // Separate low branches and shifted, smaller successive clumps break the outline.
 const breadth=R(.136,.196)*Math.min(1,Math.max(.65,(kerb(x,z)+.14)/(h*.212)))
 const n=R(17,23)|0
 const N=26,F=new MarchingCubes(N,new T.MeshBasicMaterial(),false,false,8000)
 const center=at(.56),span=v(.832*h,1.23*h,.832*h)
 const P=p=>p.clone().sub(center).divide(span).addScalar(.5).multiplyScalar(N)
 const dab=(p,w,height,depth)=>{
    const u=P(p),sx=w*N/span.x,sy=height*N/span.y,sz=depth*N/span.z
    const low=(x,w)=>Math.max(2,Math.floor(x-w)),high=(x,w)=>Math.min(N-3,Math.ceil(x+w))
    for(let k=low(u.z,sz);k<=high(u.z,sz);k++)for(let j=low(u.y,sy);j<=high(u.y,sy);j++){
       const rim=1-((j-u.y)/sy)**2-((k-u.z)/sz)**2
       if(rim<0)continue
       for(let i=low(u.x,sx);i<=high(u.x,sx);i++){
          const off=k*N*N+j*N+i,old=F.field[off],g=rim-((i-u.x)/sx)**2
          if(g<=0)continue
          F.field[off]=Math.max(old,g)+.082*Math.max(0,1-Math.abs(old-g)*3)**2
       }
    }
 }
 for(let i=0;i<8;i++){
   const f=.185+.114*i,w=h*breadth*(.727-.279*f)
   dab(at(f),w,h*.128,w)
 }
 for(let j=0;j<n;j++){
    const t=j/n,l=R(.91,1.07),ang=phase+j*2.39996+.23*sin(4.1*j)
    const y=.181+.778*t
    const length=h*breadth*l*(.25+.76*Math.pow(sin(PI*(.11+.89*t)),.48))*(1.09-.464*t)
    const p=at(y)
    const b=polar(length*.635,ang,p.y+.037*h,p.x,p.z)
    const end=polar(length*.829,ang,b.y+R(.021,.056)*h,p.x,p.z)
    W.tint('stem')
    W.beam(p,b,h*.013,h*.006,5)
    W.beam(b,end,h*.006,h*.001,5)
    const w=length*R(.66,.93)
    const H=h*R(.135,.186)*(1-.41*t)
    dab(b,w,H,w*1.07)
    dab(end,w*.699,H*.581,w*.676)
    for(let i=0;i<4;i++){
       const a=ang+2.4*i,d=polar(.77*w,a,b.y+sin(a*1.47)*.67*H,b.x,b.z)
       dab(d,w*.599,H*.54,w*.579)
    }
 }
 F.isolation=.19
 for(let i=0;i<F.field.length;i++)if(F.field[i]>.045)F.field[i]+=R(-.086,.074)
 F.update()
 const body=new T.BufferGeometry()
 if(!F.count||F.count>F.geometry.attributes.position.count)throw Error('Tree resolution')
 body.setAttribute('position',new T.BufferAttribute(F.geometry.attributes.position.array.slice(0,F.count*3),3))
 const G=mergeVertices(body,.0001)
 const verts=G.attributes.position
 for(let i=0;i<verts.count;i++){
   const p=v().fromBufferAttribute(verts,i)
   const eps=.022*sin(18*p.x+11*p.y)*cos(16*p.z-12*p.x)+.019*cos(27*p.y+p.z*7.)
   p.x*=1+eps;p.z*=1+eps;p.y+=.011*sin(25*p.x+15*p.z+23*p.y)
   p.multiply(span).multiplyScalar(.5).add(center)
   verts.setXYZ(i,p.x,p.y,p.z)
 }
 // Relax the isosurface before laying down foliage. Preserve the overall
 // profile but suppress the narrow cusps that face the sky in low views.
 const index=G.index.array,pts=verts.array,tot=new Float32Array(pts.length),weights=new Uint16Array(verts.count)
 for(let m=0;m<3;m++){
   tot.fill(0);weights.fill(0)
   for(let k=0;k<index.length;k+=3)for(let j=0;j<3;j++){
      const a=index[k+j],b=index[k+(j+1)%3],c=index[k+(j+2)%3]
      weights[a]+=2
      for(let u=0;u<3;u++)tot[a*3+u]+=pts[3*b+u]+pts[3*c+u]
   }
   for(let i=0;i<pts.length;i++)if(weights[(i/3)|0])pts[i]+=(tot[i]/weights[(i/3)|0]-pts[i])*(m===0?.54:.371)
 }
 G.computeVertexNormals()
 W.tint('fir');W.put(G)
 F.geometry.dispose();F.material.dispose()
 W.tint('bush')
}
