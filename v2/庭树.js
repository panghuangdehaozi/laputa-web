import * as T from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {v,polar,rng,TAU,PI,sin,cos} from './造型.js'
import {relief} from './草坡.js'
import {kerb} from './庭院.js'

// A crown consists of overlapping scalloped sprays. Each tier grows upwards
// from the stem, with leeward tips drawn farther out than the sheltered side.
export function cypress(W,x,z,h){
 const R=rng(((x+40)*159607+(z+41)*4981)|0)
 const phase=R(0,TAU),lean=R(-.12,.12),twist=R(.018,.049)
 // The crown grows above the local turf. The former profile started
 // at the shell of the whole garden and buried the lowest boughs in
 // the rising lawn. Map the branches and the lobes together.
 const soil=Math.max(.04,relief(x,z))
 const skirt=Math.min(.336*h,.237+soil+.031*cos(phase))
 const green=h-skirt
 function at(t){
   return v(x+h*(lean*t*t+.023*sin(5.3*t+phase)),31.97+skirt+t*green,z+h*(twist*t+.025*sin(4.9*t+phase)))
 }
 W.tint('stem')
 const root=at(0);root.y=31.947
 const ground=(x,z)=>32+Math.min(.032+Math.max(.0,kerb(x,z)-.102)*.469,Math.max(.025,relief(x,z)))
 const heel=at(-.027);heel.y=ground(heel.x,heel.z)
 const elbow=heel.clone().lerp(at(.049),.57)
 elbow.x+=.011*h*sin(phase);elbow.z+=.008*h*cos(phase)
 W.sweep([root,heel,elbow,...[.049,.24,.57,.83,.982].map(at)],[.058,.047,.036,.031,.024,.02,.011,.003].map(r=>r*h),10,22,.126)
 // Low flutes give way to a few buttresses following the actual terrace.
 // Keep them embedded even where the ground descends toward a path.
 const low=rng(((4138.53+x)*8531+(35+z)*123153)|0)
 for(let j=0;j<7;j++){
   const a=phase+2.39996*j+low(-.17,.17),span=low(.081,.132)*h
   const r=low(.012,.019)*h
   const p=heel.clone().lerp(elbow,low(.46,.916))
   const q=polar(.034*h,a,heel.y+r,heel.x,heel.z)
   const m=polar(span*.674,a+low(-.19,.212),0,heel.x,heel.z)
   const end=polar(span,a+low(-.29,.34),0,heel.x,heel.z)
   m.y=ground(m.x,m.z)-.004
   end.y=ground(end.x,end.z)-.016
   W.sweep([p,q,m,end],[r*1.32,r,r*.628,.002],7,7,.113,(p,r,t)=>{
      if(t>.33)p.y=Math.min(p.y,ground(p.x,p.z)+r*.782)
   })
 }
 // Short forks are visible on the shadowed underside of the lowest
 // whorls. Their tips disappear inside the crown, above walking height.
 for(let j=0;j<7;j++){
   const a=phase+2.39996*j,reach=low(.048,.131)*h
   const p=at(.054+.014*j),bend=polar(reach*.59,a+.19,p.y+low(.017,.053)*green,p.x,p.z)
   const tip=polar(reach,a,bend.y+low(.071,.134)*green,p.x,p.z)
   W.sweep([p,bend,tip],[.014*h,.007*h,.0023],6,5,.08)
   if(j%2)W.beam(bend,polar(reach*.433,a+.853,tip.y-.019,bend.x,bend.z),.009,.002,5)
 }
 // Separate low branches and shifted, smaller successive clumps break the outline.
 const breadth=R(.136,.196)*Math.min(1,Math.max(.65,(kerb(x,z)+.14)/(h*.212)))
 const n=R(17,23)|0
 const N=26,F=new MarchingCubes(N,new T.MeshBasicMaterial(),false,false,8000)
 const center=at(.56),span=v(.832*h,1.23*green,.832*h)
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
   dab(at(f),w,green*.128,w)
 }
 for(let j=0;j<n;j++){
    const t=j/n,l=R(.91,1.07),ang=phase+j*2.39996+.23*sin(4.1*j)
    const y=.181+.778*t
    const length=h*breadth*l*(.25+.76*Math.pow(sin(PI*(.11+.89*t)),.48))*(1.09-.464*t)
    const p=at(y)
    const b=polar(length*.635,ang,p.y+.037*green,p.x,p.z)
    const end=polar(length*.829,ang,b.y+R(.021,.056)*green,p.x,p.z)
    W.tint('stem')
    W.beam(p,b,h*.013,h*.006,5)
    W.beam(b,end,h*.006,h*.001,5)
    const w=length*R(.66,.93)
    const H=green*R(.135,.186)*(1-.41*t)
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
