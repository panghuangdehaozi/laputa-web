import {Vector3 as V} from 'three'
// Each bit represents 31.25 cm of actual wall, roof, arch, wood or stone.
// Only evaluate distances along the current route, to keep the offline page small.
export function airspace(bytes){
 const nx=120, ny=80, stride=nx*ny, size=stride*nx, nb=new Int32Array(size)
 for(let i=0,o=size;i<size;i++){
   if(bytes[i]===1){nb[i]=o;o+=64}
   if(bytes[i]===2)nb[i]=-1
 }
 const lut=new Uint8Array(256*3*8),sqrt=new Uint8Array(37)
 for(let i=0;i<37;i++)sqrt[i]=Math.round(Math.sqrt(i)*8)
 for(let off=-1;off<=1;off++)for(let b=0;b<256;b++)for(let i=0;i<8;i++){
    let d=36
    for(let j=0;j<8;j++)if(b>>j&1)d=Math.min(d,(8*off+j-i)**2)
    lut[(off+1)*2048+b*8+i]=d
 }
 const row=new Uint8Array(144),plane=new Uint8Array(1152),pool=new Map()
 let additional=null
 // Three separable distance transforms on a tile and its halo.
 function expand(id){
   let tile=new Uint8Array(512)
   if(pool.size>4096)pool.clear()
   pool.set(id,tile)
   for(let z=-5;z<13;z++){
     let base=id+(z>>3)*stride
     for(let y=-5;y<13;y++){
       let h=base+(y>>3)*nx, f=(z&7)*8+(y&7)
       let l=nb[h-1],m=nb[h],r=nb[h+1]
       let u=l>0?8*bytes[l+f]:0,v=m>0?8*bytes[m+f]+2048:2048,w=r>0?8*bytes[r+f]+4096:4096
       for(let i=0;i<8;i++)row[(y+5)*8+i]=Math.min(lut[u+i],lut[v+i],lut[w+i])
     }
     for(let y=0;y<8;y++)for(let x=0;x<8;x++){
       let s=(y+5)*8+x,d=row[s]
       for(let h=1;h*h<d;h++)d=Math.min(d,h*h+Math.min(row[s-h*8],row[s+h*8]))
       plane[(z+5)*64+y*8+x]=d
     }
   }
   for(let z=0;z<8;z++)for(let i=0;i<64;i++){
     let s=(z+5)*64+i,d=plane[s]
     for(let h=1;h*h<d;h++)d=Math.min(d,h*h+Math.min(plane[s-h*64],plane[s+h*64]))
     tile[z*64+i]=sqrt[d]
   }
   return tile
 }
 function sample(x,y,z){
   let id=(x>>3)+(y>>3)*nx+(z>>3)*stride
   if(!nb[id])return 48
   return (pool.get(id)||expand(id))[(x&7)+(y&7)*8+(z&7)*64]
 }
 function at(X,Y,Z){
   if(Math.abs(X)>149.65||Math.abs(Z)>149.65||Math.abs(Y)>99.65)return 1.875
   const x=X*3.2+479.5,y=Y*3.2+319.5,z=Z*3.2+479.5
   const i=x|0,j=y|0,k=z|0,u=x-i,v=y-j,w=z-k
   return .0390625*(
     (1-w)*((1-v)*((1-u)*sample(i,j,k)+u*sample(i+1,j,k))+v*((1-u)*sample(i,j+1,k)+u*sample(i+1,j+1,k)))+
     w*((1-v)*((1-u)*sample(i,j,k+1)+u*sample(i+1,j,k+1))+v*((1-u)*sample(i,j+1,k+1)+u*sample(i+1,j+1,k+1))))
 }
 function range(x,y,z){
   const b=at(x,y,z)
   return additional?Math.min(b,additional(x,y,z)):b
 }
 const a=new V(),n=new V(),step=new V()
 function normal(p){
   let {x,y,z}=p,h=.13
   return n.set(range(x+h,y,z)-range(x-h,y,z),range(x,y+h,z)-range(x,y-h,z),range(x,y,z+h)-range(x,y,z-h)).normalize()
 }
 function dist(p){return range(p.x,p.y,p.z)}
 function fit(p,r=.32){
   for(let k=0;k<10;k++){
     let depth=r-dist(p)
     if(depth<.002)return true
     p.addScaledVector(normal(p),depth+.006)
   }
   return dist(p)>r-.02
 }
 // Project into the tangent plane so an oblique approach glides along
 // the wall. Sweeping in sub-cell intervals also works at boosted speed.
 function move(p,v,r=.335){
   if(v.lengthSq()<1e-10)return false
   let count=Math.ceil(v.length()/.195),hit=false
   step.copy(v).divideScalar(count)
   for(let i=0;i<count;i++){
     a.copy(p).add(step)
     let d=dist(a)
     if(d>=r){p.copy(a);continue}
     hit=true
     let current=dist(p)
     if(d>current){p.copy(a);continue}
     let grad=normal(p),toward=grad.dot(step)
     if(toward<0)a.addScaledVector(grad,-toward)
     let next=dist(a)
     if(next<r)a.addScaledVector(normal(a),r-next+.002)
     if(dist(a)>=Math.min(r-.008,current-.00001))p.copy(a)
   }
   p.clampLength(0,920)
   return hit
 }
 function beam(p,axis,limit,r=.29){
   let d=0
   while(d<limit){
     let gap=range(p.x+axis.x*d,p.y+axis.y*d,p.z+axis.z*d)-r
     if(gap<.015)break
     d+=Math.max(.056,gap*.79)
   }
   return Math.min(limit,d)
 }
 return {at,dist,fit,move,normal,beam,setDynamic:fn=>additional=fn}
}
