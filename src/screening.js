import * as T from 'three'
// Reorder only the index buffer, never the vertex streams shared by the
// shadow map and the reflection probes. Contiguous visible slices of a city
// block cost one draw, including the whole block seen in an aerial view.
const {min,max,floor}=Math
function groups(g){
  const p=g.attributes.position.array,idx=g.index.array
  let n=idx.length,s=n>210000?21:32
  let bin=new Uint16Array(n/3),counts=new Uint32Array(8192)
  const tiles=[]
  for(let i=0;i<n;i+=3){
    let a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2]
    let j=floor((p[a]+p[b]+p[c])/(3*s))+10
    let k=floor((p[a+2]+p[b+2]+p[c+2])/(3*s))+10
    let l=floor((p[a+1]+p[b+1]+p[c+1])/54)+5
    const slot=k+24*((l&1?21-j:j)+24*l)
    counts[slot]+=3;bin[i/3]=slot
  }
  for(let i=0,start=0;i<counts.length;i++)if(counts[i]){
     let length=counts[i],end=start+length
     tiles.push({start,end,box:new T.Box3()})
     counts[i]=start;start=end
  }
  const sorted=new idx.constructor(n)
  for(let i=0;i<n;i+=3){
    const slot=bin[i/3],at=counts[slot]
    sorted[at]=idx[i];sorted[at+1]=idx[i+1];sorted[at+2]=idx[i+2]
    counts[slot]+=3
  }
  idx.set(sorted)
  g.index.needsUpdate=true
  for(let tile of tiles){
    const {min:lo,max:hi}=tile.box
    for(let i=tile.start;i<tile.end;i++){
       let a=idx[i]*3,x=p[a],y=p[a+1],z=p[a+2]
       lo.x=min(lo.x,x);lo.y=min(lo.y,y);lo.z=min(lo.z,z)
       hi.x=max(hi.x,x);hi.y=max(hi.y,y);hi.z=max(hi.z,z)
    }
    tile.box.expandByScalar(.117)
  }
  return tiles
}
// The shadow cast by a convex solid, viewed from a point, is convex.
// Test all eight corners against the very same stone cylinder. If even
// one can peek over its edge, retain the whole slice. No depth readback.
function screened(p,b,rt,y){
   if(p.y<y&&p.y>-9.6&&p.x*p.x+p.z*p.z<rt*rt)return false
   if(p.y>=y&&b.min.y>=y||p.y<=-9.6&&b.max.y<=-9.6)return false
   for(let i=0;i<8;i++){
      let dx=(i&1?b.max.x:b.min.x)-p.x,dy=(i&2?b.max.y:b.min.y)-p.y,dz=(i&4?b.max.z:b.min.z)-p.z
      let k=1/(dy||1e-12),a=(-9.6-p.y)*k,c=(y-p.y)*k
      let left=max(.00001,min(a,c)),right=min(.99999,max(a,c))
      if(right<=left)return false
      let f=min(right,max(left,-(p.x*dx+p.z*dz)/(dx*dx+dz*dz+1e-11)))
      let x=p.x+f*dx,z=p.z+f*dz
      if(x*x+z*z>=rt*rt)return false
   }
   return true
}
export function districtVisibility(scene,blocks){
  const selected=[]
  const pieces=new Set(blocks)
  for(let obj of scene.children){
     let g=obj.geometry
     if(!pieces.has(g)||!g.index||g.index.count<63172||Array.isArray(obj.material))continue
     let tiles=groups(g)
     selected.push([obj,tiles])
     obj.material=[obj.material]
     obj.frustumCulled=false
  }
  let lens=new T.Matrix4(),frustum=new T.Frustum(),old=new T.Matrix4()
  return cam=>{
     lens.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
     if(lens.equals(old))return
     old.copy(lens)
     const p=cam.position
     frustum.setFromProjectionMatrix(lens)
     for(let [obj,tiles] of selected){
        let g=obj.geometry,last=null
        g.clearGroups()
        for(let {box,start,end} of tiles){
          if(!frustum.intersectsBox(box))continue
          if(screened(p,box,49.79,29.61)||screened(p,box,66.72,16.63)||screened(p,box,85.23,3.61))continue
          if(last&&start===last.start+last.count)last.count=end-last.start
          else{
             g.addGroup(start,end-start,0)
             last=g.groups.at(-1)
          }
        }
        if(last&&g.groups.length>1){
           // A distant, nearly complete façade is cheaper to issue in
           // one call than in many slivers separated by hidden windows.
           let sum=0
           for(let part of g.groups)sum+=part.count
           if(g.index.count-sum<g.groups.length*10813){
             g.clearGroups();g.addGroup(0,g.index.count,0)
           }
        }
        obj.visible=last!==null
     }
  }
}
