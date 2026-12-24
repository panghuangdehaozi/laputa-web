import * as T from 'three'

// Approximate diffuse visibility from a small, chamber-local depth atlas.
// Process just the exposed stretch of the tree and smooth across adjacent
// faces. This is built once; no shadow pass on pan, zoom or movement.
export function rootExposure(objects,bole=false){
 const fields=[]
 for(const item of objects){
   const g=item.geometry,a=g.attributes.position
   const weight=new Float32Array(a.count)
   const coords=new Float32Array(a.count*3)
   const indices=[]
   for(let i=0;i<a.count;i++){
     const x=a.getX(i)+item.position.x,y=a.getY(i)+item.position.y,z=a.getZ(i)+item.position.z
     if(bole?x*x+y*y+z*z>154**2:Math.abs(x)>102||Math.abs(y)>41||Math.abs(z)>102)continue
     const k=i*3
     coords[k]=x;coords[k+1]=y;coords[k+2]=z
     indices.push(i)
   }
   fields.push({g,weight,coords,indices,newDepth:new Float32Array(a.count),pixel:new Uint32Array(a.count)})
 }
 const size=320,center=(size+1)*(size>>1),atlas=new Float32Array(size*size)
 const count=16
 for(let t=0;t<count;t++){
   const y=(t+.5)*2/count-1,r=Math.sqrt(1-y*y),a=t*2.39996
   const s=Math.sin(a),c=Math.cos(a)
   atlas.fill(-200)
   for(const f of fields){
     const {coords:q,indices:idx,newDepth:h,pixel:px}=f
     for(let j=0;j<idx.length;j++){
        const i=idx[j],k=i*3,u=q[k]*c+q[k+2]*s
        const d=px[i]=center+Math.floor(q[k+2]*c-q[k]*s)+size*Math.floor(q[k+1]*r-y*u)
        const v=h[i]=u*r+q[k+1]*y
        if(v>atlas[d])atlas[d]=v
     }
   }
   for(const {g,indices:idx,weight:w,newDepth:h,pixel:px} of fields){
     const n=g.attributes.normal
     for(let j=0;j<idx.length;j++){
        const i=idx[j],gap=atlas[px[i]]-h[i]
        if(bole){
           // The massive trunk fills the back hemisphere. A crease is
           // dark only if its *outward* hemisphere is blocked as well.
           if(gap<.69)continue
           const nl=(n.getX(i)*c+n.getZ(i)*s)*r+n.getY(i)*y
           w[i]+=Math.max(0,nl)*(gap>13?.17:1)*4/count
        }else if(gap>1.32)w[i]+=(gap>15?.29:1)/count
     }
   }
 }
 for(const {g,weight:w} of fields){
   const faces=g.index.array,work=new Float32Array(w.length),n=new Uint16Array(w.length)
   for(let j=0;j<faces.length;j++)n[faces[j]]++
   for(let pass=0;pass<2;pass++){
     work.fill(0)
     for(let j=0;j<faces.length;j+=3){
       const a=faces[j],b=faces[j+1],c=faces[j+2],sum=(w[a]+w[b]+w[c])/3
       work[a]+=sum;work[b]+=sum;work[c]+=sum
     }
     for(let i=0;i<w.length;i++)w[i]=n[i]?work[i]/n[i]:0
   }
   g.setAttribute('shelter',bole?
     new T.Uint8BufferAttribute(Uint8Array.from(w,a=>Math.min(255,Math.round(255*a))),1,true):
     new T.BufferAttribute(w,1))
 }
}
