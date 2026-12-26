import * as T from 'three'
import {soilAt} from './草坡.js'
import {towers,ponds,pillars,roads} from './庭院.js'
import {woodField} from './根影.js'
import {canopyMap} from './日冠.js'
import {fanBrush} from './叶笔.js'

// The garden receives a soft footprint from each tower, path and pool.
export function contactField(obj){
 const N=768,texels=new Uint8Array(N*N*4)
 function plot(x,z,extra,channel,shape){
   let left=Math.max(0,Math.floor(N/2+(x-extra)*N/72)),right=Math.min(N,Math.ceil(N/2+(x+extra)*N/72))
   let bottom=Math.max(0,Math.floor(N/2+(z-extra)*N/72)),top=Math.min(N,Math.ceil(N/2+(z+extra)*N/72))
   for(let i=left;i<right;i++)for(let j=bottom;j<top;j++){
      const u=(i+.5-N/2)*72/N-x,v=(j+.5-N/2)*72/N-z,k=(j*N+i)*4+channel
      texels[k]=Math.max(texels[k],Math.min(255,Math.max(0,Math.round(shape(u,v)*255))))
   }
 }
 for(const [x,z,r,H] of towers){
   plot(x,z,r+6,0,(u,v)=>Math.exp(-Math.max(0,Math.hypot(u,v)-r)*1.36))
   plot(x,z,r+1,1,(u,v)=>.45+1.84*(r-Math.hypot(u,v)))
 }
 for(const [x,z,r] of ponds){
   plot(x,z,r+3,0,(u,v)=>.79*Math.exp(-Math.abs(Math.hypot(u,v)-r-.95)*2.4))
 }
 for(const [x,z] of pillars){
   plot(x,z,3.2,0,(u,v)=>.72*Math.exp(-Math.max(0,Math.max(Math.abs(u),Math.abs(v))-1.1)*1.81))
 }
 for(const [j,route] of roads.entries())for(let i=1;i<route.length;i++){
   const centre=[0,1,5].includes(j)?.361:.257
   const [x,z]=route[i-1],[X,Z]=route[i],dx=X-x,dz=Z-z,q=dx*dx+dz*dz
   plot(x,z,Math.max(Math.abs(dx),Math.abs(dz))+1.8,2,(u,v)=>{
      const t=Math.max(0,Math.min(1,(u*dx+v*dz)/q))
      return Math.exp(-Math.max(0,Math.hypot(u-t*dx,v-t*dz)-centre)*3.41)
   })
 }
 for(const mesh of obj.children.filter(o=>o.userData.surface==='pad')){
    const pos=mesh.geometry.attributes.position
    for(let k=0;k<pos.count;k+=2){
      const x=pos.getX(k),z=pos.getZ(k)
      plot(x,z,.168,3,(u,v)=>.679*Math.exp(-151.*(u*u+v*v)))
    }
 }
 // The grass rolls over the roots. Buried forks must stop casting a
 // contact shadow as they sink, even on the higher parts of the meadow.
 const soil=soilAt(obj)
 for(const part of obj.children){
   if(!['bark','stem','fir','bush'].includes(part.userData.surface))continue
   const P=part.geometry.attributes.position
   const wood=part.userData.surface==='bark'
   for(let k=1;k<P.count;k+=3){
     const height=P.getY(k)
     if(height<31.77||height>33.68)continue
     const x=P.getX(k),z=P.getZ(k),y=height-soil(x,z)
     if(y<-.012||y>.864)continue
     const light=T.MathUtils.smoothstep(y,-.012,.053)
     const w=light*(wood?.78:.91)*(1.-.92*y)
     const size=(wood?.167:.248)+y*.502
     plot(x,z,size,3,(u,v)=>w*Math.exp(-3.45*(u*u+v*v)/(size*size)))
   }
 }
 return texels
}
export function planTexture(obj,data=contactField(obj)){
 const tex=new T.DataTexture(data,768,768)
 tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.magFilter=T.LinearFilter
 tex.needsUpdate=true;return tex
}

// These washes depend only on positions after projection. Send no
// collision data, triangles, normals or material payloads to the baker.
export function samples(root){
 const rows=[]
 for(const mesh of root.children){
    const {surface,source}=mesh.userData,g=mesh.geometry
    const wood=['bark','stem','fir','bush'].includes(surface)
    if(surface==='pad'||source==='garden'&&surface==='lawn'||mesh.name==='crown'||
       surface==='bark'&&source==='roots'||wood&&g.boundingBox.max.y>=31.77&&g.boundingBox.min.y<=33.68){
       rows.push([mesh.name,surface,source,g.attributes.position.array])
    }
 }
 return rows
}
export function bake(rows){
 const root=new T.Group()
 for(const [name,surface,source,array] of rows){
    const o=new T.Object3D()
    o.name=name;o.userData={source,surface}
    o.geometry={attributes:{position:new T.BufferAttribute(array,3)}}
    root.add(o)
 }
 return {plan:contactField(root),wood:woodField(root),canopy:canopyMap(root),fans:fanBrush()}
}
