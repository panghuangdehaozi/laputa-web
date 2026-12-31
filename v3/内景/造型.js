import * as T from 'three'
export const v=(...p)=>new T.Vector3(...p)
export const {sin,cos,PI,abs,atan2,sqrt,min,max,hypot}=Math
export const tau=PI*2

// Oblique near clipping for the south doorway and the forest pool.
// The visible side of the plane is positive. Keep X and Y unchanged
// to register the second pass with the player's lens.
const clip=new T.Plane(),projected=new T.Vector4()
export function nearLimit(cam,x,y,z,c){
 clip.setComponents(x,y,z,c).applyMatrix4(cam.matrixWorldInverse)
 const n=clip.normal,P=cam.projectionMatrix.elements
 projected.set((Math.sign(n.x)+P[8])/P[0],(Math.sign(n.y)+P[9])/P[5],-1,(1+P[10])/P[14])
 const d=n.dot(projected)+clip.constant*projected.w
 if(d<1e-4)return false
 P[2]=2*n.x/d;P[6]=2*n.y/d;P[10]=2*n.z/d+1;P[14]=2*clip.constant/d
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 return true
}

export function mesh(group,g,m,shadow=true){
 const item=new T.Mesh(g,m)
 item.castShadow=shadow;item.receiveShadow=true
 group.add(item)
 return item
}
// Ease a tight bend before sweeping a tube around it. Keep the end
// knots exact. A short segment next to a long one should not inherit
// the long segment's momentum and turn back through its neighbour.
export function easeRoots(points,amount){
 return points.map((p,i)=>{
   if(!i||i===points.length-1)return p
   const a=points[i-1],b=points[i+1]
   const distance=q=>Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
   const u=distance(a),v=distance(b)
   const t=(u+.08)/(u+v+.16)
   return p.map((x,k)=>x+amount*((1-t)*a[k]+t*b[k]-x))
 })
}

export function batch({bark=false}={}){
 // The two galleries emit over a million vertices. Keep the working
 // coordinates in doubles for onSlope, and round colours only once.
 // Start small for doorknobs and grow in bounded pages for whole rooms.
 const pages=[],faces=[],c=new T.Color()
 let page,count=0
 function grow(){
   const capacity=count?4096:256
   page={start:count,position:new Float64Array(capacity*3),
     color:new Float32Array(capacity*3),fibre:bark?new Uint16Array(capacity*2):null}
   pages.push(page)
 }
 // A single material often covers a whole strip. Reuse only numeric
 // dyes. A caller may mutate a Color between two adjacent vertices.
 let lastDye
 const shells=new Map()
 function vertex(x,y,z,color,f,u,t){
   if(!page||count-page.start>=page.position.length/3)grow()
   const j=count-page.start,k=j*3,{position, color:dye, fibre}=page
   position[k]=x;position[k+1]=y;position[k+2]=z
   if(fibre){fibre[2*j]=u;fibre[2*j+1]=t}
   if(typeof color!=='number'||color!==lastDye){
      c.set(color)
      lastDye=color
   }
   dye[k]=c.r*f;dye[k+1]=c.g*f;dye[k+2]=c.b*f
   return count++
 }
 function point(p,color,f=1,u=0,t=0){
   if(p.isVector3)return vertex(p.x,p.y,p.z,color,f,u,t)
   if(Array.isArray(p)||ArrayBuffer.isView(p))return vertex(p[0],p[1],p[2],color,f,u,t)
   const [x,y,z]=p
   return vertex(x,y,z,color,f,u,t)
 }
 function strip(n,closed=true,flip=false){
   const last=count-n
   for(let i=0;i<n-(closed?0:1);i++){
     const a=last+i,b=last+(i+1)%n
     if(!flip)faces.push(a-n,b-n,b,b,a,a-n)
     else faces.push(a-n,b,b-n,b,a-n,a)
   }
 }
 function emit(g,col,scale=1){
   const pos=g.attributes.position,o=count
   for(let i=0;i<pos.count;i++){
     vertex(pos.getX(i),pos.getY(i),pos.getZ(i),col,scale,0,0)
   }
   if(g.index)for(const k of g.index.array)faces.push(k+o)
   else for(let k=0;k<pos.count;k++)faces.push(k+o)
   g.dispose()
 }
 function egg(pos,radii,col,seed=0,detail=1){
   // Only positions enter the batch. Keep one unit shell per detail
   // and deform a private copy in the same Float32 transform order.
   if(!shells.has(detail))shells.set(detail,new T.IcosahedronGeometry(1,detail).attributes.position)
   const a=shells.get(detail).clone()
   const g=new T.BufferGeometry().setAttribute('position',a)
   for(let j=0;j<a.count;j++){
      const x=a.getX(j),y=a.getY(j),z=a.getZ(j)
      const k=1+.081*sin(6*x+8*y+seed)*cos(7*z+seed)
      a.setXYZ(j,x*k,y*k,z*k)
   }
   emit(g.scale(...radii).rotateY(seed).translate(...pos),col)
 }
 function beam(a,b,r,col,top=r,n=10){
   const A=v(...a),B=v(...b),d=B.clone().sub(A)
   const g=new T.CylinderGeometry(top,r,d.length(),n)
   const q=new T.Quaternion().setFromUnitVectors(v(0,1,0),d.normalize())
   emit(g.applyQuaternion(q).translate(...A.lerp(B,.5).toArray()),col)
 }
 function tube(pts,radii,col,n=10,steps=pts.length*5,seed=1,ruffle=.075,round=false){
   // Monotone Hermite slopes ease the flare at a buttress. Stop at a
   // change of slope so a thin end cannot curl through its own axis.
   const slope=round&&radii.map((r,i,a)=>{
      const x=r-a[i-1],y=a[i+1]-r
      return !i?y:i===a.length-1?x:x*y>0?2*x*y/(x+y):0
   })
   const curve=new T.CatmullRomCurve3(pts.map(p=>v(...p)))
   let prev=v(0,0,1),distance=0,anchor=null
   for(let j=0;j<=steps;j++){
     const sample=j/steps
     const t=round&&pts.length>7?sample*(1.37-.37*sample):sample
     const p=curve.getPoint(t),axis=curve.getTangent(t)
     if(bark){
        if(anchor)distance+=p.distanceTo(anchor)
        anchor=p
     }
     if(abs(prev.dot(axis))>.997)prev.set(1,0,0)
     const b=v().crossVectors(axis,prev).normalize()
     prev.crossVectors(b,axis).normalize()
     const u=t*(radii.length-1),h=min(radii.length-2,Math.floor(u))
     const f=u-h,d=radii[h+1]-radii[h]
     const r=radii[h]+d*f+(slope?f*(1-f)*((slope[h]-d)*(1-f)+(d-slope[h+1])*f):0)
     for(let i=0;i<n;i++){
       const a=tau*i/n
       const k=sin(5*a+seed+2.6*t)+.56*cos(a*3-3*t+seed)+.32*sin(9*a+3.7*t)
       const rad=r*(1+ruffle*k)
       // Fold the width coordinate at the back of the branch. No UV
       // discontinuity or duplicate seam vertices at a grazing angle.
       point(p.clone().addScaledVector(prev,rad*cos(a)).addScaledVector(b,rad*sin(a)).toArray(),
         col,1+ruffle*k*2,bark?Math.round(32768+31100*sin(a+seed)):0,Math.round(distance*32))
     }
     if(j)strip(n)
   }
 }
 function box(p,size,col,angle=0){
   emit(new T.BoxGeometry(...size).rotateY(angle).translate(...p),col)
 }
 // Rotate only the new part of a batch about its local foot while
 // both the mesh and its contact colour are still in working units.
 function onSlope(origin,dx,dz){
   const start=count,first=Math.max(0,pages.length-1),o=v(...origin),p=v()
   const q=new T.Quaternion().setFromUnitVectors(v(0,1,0),v(-dx,1,-dz).normalize())
   return ()=>{
      for(let j=first;j<pages.length;j++){
         const {position:a,start:base}=pages[j],end=Math.min(a.length,3*(count-base))
         for(let i=Math.max(0,start-base)*3;i<end;i+=3)
            p.fromArray(a,i).sub(o).applyQuaternion(q).add(o).toArray(a,i)
      }
   }
 }
 function geometry(){
   const g=new T.BufferGeometry()
   const positions=new T.Float32BufferAttribute(count*3,3)
   const colors=new T.Float32BufferAttribute(count*3,3)
   const fibre=bark?new T.Uint16BufferAttribute(count*2,2):null
   for(const p of pages){
      const n=count-p.start
      positions.array.set(p.position.subarray(0,n*3),p.start*3)
      colors.array.set(p.color.subarray(0,n*3),p.start*3)
      if(fibre)fibre.array.set(p.fibre.subarray(0,n*2),p.start*2)
   }
   g.setAttribute('position',positions)
   g.setAttribute('color',colors)
   if(fibre)g.setAttribute('fibre',fibre)
   g.setIndex(faces);g.computeVertexNormals()
   return g
 }
 function put(group,props={},shadow=true){
   return mesh(group,geometry(),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96,...props}),shadow)
 }
 return {point,strip,egg,box,tube,beam,emit,put,geometry,faces,onSlope}
}
export function shaderDetail(material,mode){
 const bark=mode==='bark'
 material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 vSite;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSite=position;')
   shader.fragmentShader='varying vec3 vSite;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 q=vSite;
     ${bark?`
       float u=dot(q.xz,vec2(.87,.47))+.65*sin(.22*q.y+.08*q.z)+.06*q.y;
       u+=.12*sin(q.y*.55+u*.89)+.2*sin(q.z+(q.x*.38+q.y*.097));
       float k=sin(5.*u+.82*sin(1.8*u))*.09+cos(14.*u+sin(2.*u))*.055;
       float age=sin(1.12*u+sin(q.y*.24))+.42*sin(2.32*u-q.z*.43)+.17*sin(11.*u+q.y*.6);
       diffuseColor.rgb*=.86+k+.19*age;
       float moss=1.-smoothstep(.0,7.,q.y+age*2.7+sin(q.z*.35)*2.8);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.083,.162,.051),.79*moss);
       float s=sin(q.x*.24+q.y*.08)+cos(q.z*.52-q.y*.11)+.23*sin(3.1*u);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.04,.114,.056),smoothstep(1.45,2.13,s)*.69);
       diffuseColor.rgb*=mix(vec3(.22,.38,.4),vec3(.92,1.,.87),smoothstep(48.,66.,length(q.xz)+q.y*.55));
       diffuseColor.rgb*=.4+.6*smoothstep(-1.,5.,q.y);
     `:`
       float u=sin(q.x*.34+.15*q.z)+sin(q.z*.47-.08*q.x)+.51*sin(q.x*2.+q.z*.96);
       float shade=sin(q.z*.33+q.x*.25)+.7*sin(q.x*.62+q.z*.24)+.21*u;
       diffuseColor.rgb*=.84+.09*u+.045*sin(dot(q.xz,vec2(11.,-6.)));
       diffuseColor.rgb*=mix(vec3(.28,.46,.6),vec3(.91,.99,.94),smoothstep(-1.22,.05,shade));
     `}
   `)
 }
 material.customProgramCacheKey=()=>mode
}
export async function unpack(data){
 const raw=Uint8Array.from(atob(data),s=>s.charCodeAt(0))
 const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))
 const buffer=await new Response(stream).arrayBuffer()
 const [scale,n,m]=new Uint32Array(buffer,0,3)
 const a=new Int16Array(buffer,12,6*n),b=new Int8Array(buffer,12,12*n),c=new Uint8Array(buffer,12,12*n)
 const positions=new Float32Array(n*3),normals=new Int8Array(n*3),colors=new Uint8Array(n*3)
 for(let i=0;i<n;i++)for(let k=0;k<3;k++){
   positions[3*i+k]=a[6*i+k]/scale
   normals[3*i+k]=b[12*i+6+k]
   colors[3*i+k]=c[12*i+9+k]
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(positions,3))
 g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
 g.setAttribute('color',new T.BufferAttribute(colors,3,true))
 g.setIndex(new T.BufferAttribute(new Uint32Array(buffer,12+12*n,m),1))
 g.computeBoundingBox()
 return g
}
