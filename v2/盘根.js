import * as T from 'three'
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {v,sin,cos,min,max,lerp} from './造型.js'

// At the foot of the south-east tower the roots are taller than a person.
// Blend several splines as one volume before applying bark, so the furrows
// divide around a fork and rejoin continuously at ground level.
export function buttress(W){
 const N=108,c=v(13.199,32.24,9.618),ext=v(2.916,1.064,3.063)
 const grid=new MarchingCubes(N,new T.MeshBasicMaterial(),false,false,127000)
 const data=grid.field,stride=N*N
 grid.isolation=0
 data.fill(-3)
 const step=ext.clone().multiplyScalar(2/N),left=c.clone().sub(ext)
 const q=(n)=>max(2,min(N-3,Math.floor(n)))
 const union=(a,b,k)=>max(a,b)+.25*k*max(0,1.-Math.abs(a-b)/k)**2
 function channel(P){
    const line=new T.CatmullRomCurve3(P.map(a=>v(a[0],a[1],a[2])))
    const qty=4*(P.length-1),layers=new Float32Array(N*N*N).fill(-5)
    let a=line.getPoint(0),r0=P[0][3]
    let jMin=N,iMin=N,kMin=N,jMax=0,iMax=0,kMax=0
    for(let m=1;m<=qty;m++){
       const t=m/qty,s=t*(P.length-1),it=min(P.length-2,Math.floor(s))
       const b=line.getPoint(t),r=lerp(P[it][3],P[it+1][3],s-it)
       const u=b.clone().sub(a),v1=1./max(1e-9,u.lengthSq()),margin=max(r,r0)+.279
       const i0=q((min(a.x,b.x)-margin-left.x)/step.x),i1=q((max(a.x,b.x)+margin-left.x)/step.x)
       const j0=q((min(a.y,b.y)-margin-left.y)/step.y),j1=q((max(a.y,b.y)+margin-left.y)/step.y)
       const k0=q((min(a.z,b.z)-margin-left.z)/step.z),k1=q((max(a.z,b.z)+margin-left.z)/step.z)
       iMin=min(iMin,i0);iMax=max(iMax,i1)
       jMin=min(jMin,j0);jMax=max(jMax,j1)
       kMin=min(kMin,k0);kMax=max(kMax,k1)
       for(let k=k0;k<=k1;k++){
         const z=k*step.z+left.z-a.z
         for(let j=j0;j<=j1;j++){
            const y=j*step.y+left.y-a.y
            for(let i=i0;i<=i1;i++){
               const x=i*step.x+left.x-a.x
               const s=min(1,max(0,(x*u.x+y*u.y+z*u.z)*v1))
               const dx=x-s*u.x,dy=(y-s*u.y)*1.16,dz=z-s*u.z
               const offset=k*stride+j*N+i
               layers[offset]=max(layers[offset],lerp(r0,r,s)-Math.sqrt(dx*dx+dy*dy+dz*dz))
            }
         }
       }
       a=b;r0=r
    }
    for(let k=kMin;k<=kMax;k++)for(let j=jMin;j<=jMax;j++)for(let i=iMin;i<=iMax;i++){
       const l=k*stride+j*N+i
       data[l]=union(data[l],layers[l],.158)
    }
 }
 const roots=[
   [[12.764,32.418,6.997,.148],[12.604,32.393,7.224,.291],[12.585,32.356,7.585,.334],[12.613,32.298,7.866,.306],[12.86,32.28,8.256,.328],[12.969,32.187,8.81,.31],[13.119,32.177,9.294,.249],[13.527,32.059,9.823,.171],[14.267,32.075,10.153,.149],[14.837,31.967,10.715,.088],[15.317,31.859,10.813,.01]],
   [[12.788,32.288,7.893,.159],[12.841,32.342,8.338,.181],[12.681,32.299,9.083,.137],[12.726,32.152,9.464,.212],[12.451,32.111,10.22,.18],[12.212,32.029,10.806,.167],[12.347,32.035,11.431,.087],[12.061,31.935,12.23,.036],[12.098,31.881,12.405,.009]],
   [[12.868,32.324,8.421,.135],[13.066,32.367,8.94,.168],[13.143,32.283,9.325,.109],[13.541,32.17,9.758,.09],[13.732,32.127,10.257,.106],[14.131,31.982,11.109,.047],[14.048,31.941,11.779,.01]],
   [[13.181,32.22,9.371,.153],[12.996,32.185,9.859,.152],[13.163,32.111,10.464,.119],[13.127,32.062,10.949,.105],[13.537,31.93,11.454,.025]],
   [[12.711,32.208,9.529,.14],[12.184,32.118,9.962,.131],[11.732,32.051,9.979,.101],[11.258,31.912,10.418,.031]],
   [[13.502,32.091,9.721,.134],[13.802,32.138,9.782,.107],[14.441,32.038,9.884,.106],[14.675,31.949,9.635,.038],[14.997,31.851,9.001,.013]],
   [[12.674,32.376,7.459,.213],[12.254,32.191,8.021,.175],[11.916,32.121,8.267,.158],[11.706,32.069,8.825,.112],[11.241,31.918,9.066,.029]],
   [[12.648,32.337,7.311,.157],[12.808,32.146,7.699,.123],[12.949,32.158,8.022,.129],[13.199,32.114,8.479,.091],[13.491,31.96,8.832,.034]],
   [[13.093,32.233,8.878,.124],[13.281,32.146,9.048,.137],[13.367,32.061,9.312,.091],[13.701,31.943,9.505,.023]],
   [[12.824,32.421,8.458,.066],[13.089,32.38,8.616,.125],[13.131,32.404,8.943,.074],[13.139,32.236,9.454,.078]]
 ]
 for(const points of roots)channel(points)
 for(let k=2;k<N-2;k++)for(let i=2;i<N-2;i++){
   const z=left.z+k*step.z,x=left.x+i*step.x
   const ripple=.013*sin(12*x-3.52*z+.78*sin(z*7))+.009*sin(16*x+z*5.3)+.017*sin(z*6.81-9.23*x)
   for(let j=2;j<N-2;j++){
      const l=k*stride+j*N+i
      if(data[l]<-.05)continue
      data[l]+=ripple+.009*sin(3*x+.53*j)*cos(8*z)
   }
 }
 grid.update()
 if(grid.count>=grid.geometry.attributes.position.count)throw Error('Root volume overflow')
 const raw=new T.BufferGeometry()
 raw.setAttribute('position',new T.BufferAttribute(grid.geometry.attributes.position.array.slice(0,3*grid.count),3))
 const mesh=mergeVertices(raw,.00005)
 mesh.scale(ext.x,ext.y,ext.z)
 mesh.computeVertexNormals()
 const P=mesh.attributes.position,grain=[]
 for(let i=0;i<P.count;i++){
    const x=P.getX(i),y=P.getY(i),z=P.getZ(i)
    // The main fibres fan out from the fork above the tree's heel.
    // Use the distance along that fan for the length of the strokes.
    // Negative tile numbers select the side projections on vertical faces.
    const dx=x+c.x-12.539,dz=z+c.z-6.049,r=Math.hypot(dx,dz)
    const u=.548*dx-.054*dz+.046*sin(2.054*dx-2.297*dz)+.019*sin(3.2*dz+dx)
    const t=.428*r+.027*sin(3.783*dx+dz)+.061*y
    grain.push(-24+u,t)
 }
 mesh.setAttribute('grainMap',new T.Float32BufferAttribute(grain,2))
 W.put(mesh,c)
 grid.geometry.dispose();grid.material.dispose()
}
