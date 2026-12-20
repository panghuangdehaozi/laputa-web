// Portable ambient occlusion for viewers that don't implement the project's
// custom shaders. Rasterise a sequence of orthographic depth maps in the
// design coordinate system. The exported object keeps the same geometry.
import {v,polar,TAU} from './造型.js'
const N=944,scale=N/130
function raster(points,indices,depth){
 for(let t=0;t<indices.length;t+=3){
   const a=3*indices[t],b=3*indices[t+1],c=3*indices[t+2]
   const ax=points[a],ay=points[a+1],az=points[a+2]
   const bx=points[b],by=points[b+1],bz=points[b+2]
   const cx=points[c],cy=points[c+1],cz=points[c+2]
   const dx=bx-ax,dy=by-ay,rx=cx-ax,ry=cy-ay
   const denom=dx*ry-dy*rx
   if(Math.abs(denom)<.052)continue
   const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx)))
   const right=Math.min(N-1,Math.floor(Math.max(ax,bx,cx)))
   if(left>right)continue
   const bottom=Math.max(0,Math.ceil(Math.min(ay,by,cy)))
   const top=Math.min(N-1,Math.floor(Math.max(ay,by,cy)))
   const su=ry/denom,sv=-dy/denom
   for(let y=bottom;y<=top;y++){
      let u=((left-ax)*ry-(y-ay)*rx)/denom
      let w=((y-ay)*dx-(left-ax)*dy)/denom
      for(let x=left,i=y*N+x;x<=right;x++,i++,u+=su,w+=sv){
         if(u<0||w<0||u+w>1)continue
         const z=az+u*(bz-az)+w*(cz-az)
         if(z>depth[i])depth[i]=z
      }
   }
 }
}
export function ambient(root){
 const maps=root.children.filter(m=>m.isMesh).map(m=>{
   const g=m.geometry,P=g.attributes.position.array,n=P.length/3
   return {P,J:g.index.array,M:g.attributes.normal.array,C:g.attributes.color.array,
    pos:new Float32Array(n*3),vis:new Float32Array(n),all:new Float32Array(n),
    paint:m.userData.surface,leaf:m.userData.foliage}
 })
 const depth=new Float32Array(N*N)
 const layout=[[-.67,4,.624],[-.184,6,.74],[.24,8,1],[.61,7,1],[.899,4,1.12]]
 let phase=0
 for(const [elev,rays,strength] of layout){
   for(let j=0;j<rays;j++){
     const sun=polar(Math.sqrt(1-elev*elev),phase+j*TAU/rays,elev)
     const right=v(0,1,0).cross(sun).normalize()
     const up=sun.clone().cross(right)
     depth.fill(-199)
     for(const b of maps){
       const {P,pos}=b
       for(let i=0;i<P.length;i+=3){
          const x=P[i],y=P[i+1]-17,z=P[i+2]
          pos[i]=(x*right.x+y*right.y+z*right.z)*scale+N*.5
          pos[i+1]=(x*up.x+y*up.y+z*up.z)*scale+N*.5
          pos[i+2]=x*sun.x+y*sun.y+z*sun.z
       }
       // The solid crowns and shrubs cast the leaf shadows. Ignore the
       // transparent cut-outs on the sprites when accumulating opacity.
       if(!b.leaf&&!['cascade','filaments','spume','pool','windscreen'].includes(b.paint))raster(pos,b.J,depth)
     }
     for(const {pos,M,all,vis} of maps){
       for(let i=0,k=0;i<M.length;i+=3,k++){
          const d=M[i]*sun.x+M[i+1]*sun.y+M[i+2]*sun.z
          const weight=strength*(.091+.91*Math.max(d,0))
          all[k]+=weight
          const idx=Math.round(pos[i])+N*Math.round(pos[i+1])
          const delta=depth[idx]-pos[i+2]
          const bias=.073+.178*(1.-Math.min(1,Math.abs(d)))
          if(delta<bias)vis[k]+=weight
          else if(delta>8.)vis[k]+=.29*weight*Math.min(1,(delta-8)*.061)
       }
     }
   }
   phase+=1.291
 }
 for(const {C,vis,all,paint,leaf} of maps){
    const limit=paint==='sealMetal'?.451:['cascade','filaments','canal','spume'].includes(paint)?.074:
      ['vault','harbour','oldGold','moorRail','ropeIron','dial','pipe','valve','slab'].includes(paint)?.496:
      leaf?.33:['shell','lip','edge','pool'].includes(paint)?.36:paint==='leaves'?.424:paint==='ivory'?.531:paint==='chalk'?.595:.777
    for(let k=0;k<vis.length;k++){
       const amount=limit*Math.min(1,Math.max(0,(.81-vis[k]/all[k])*1.28))
       C[3*k]=Math.round(C[3*k]*(1.-amount))
       C[3*k+1]=Math.round(C[3*k+1]*(1.-amount*.918))
       C[3*k+2]=Math.round(C[3*k+2]*(1.-amount*.829))
    }
 }
}
