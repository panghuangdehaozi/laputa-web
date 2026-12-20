import {berth} from '../下城.js'

// A ray down the middle of a pier hits the floor mesh underneath it.
// A capsule centred there misses every wall. Slice the actual masonry
// at chest height and label the open side, starting on the quay.
// This bitset is for selecting a spawn only. Ordinary movement still
// tests the 3D meshes, including doors, stairs and open deck edges.
const side=1024,scale=9.5,N=side*side
const cell=x=>Math.floor(x*scale+side/2)
export const sectionY=berth.floor+.113
export function quaySection(){
   const plan=new Uint8Array(N)
   // Close the perimeter so each flood step can use four plain offsets.
   plan.fill(1,0,side);plan.fill(1,N-side)
   for(let i=side;i<N;i+=side)plan[i]=plan[i-1]=1
   function edge(p,a,b,c){
      const y=p[a+1],ab=(sectionY-y)/(p[b+1]-y),ac=(sectionY-y)/(p[c+1]-y)
      const x=p[a],z=p[a+2]
      const u=x+ab*(p[b]-x),v=z+ab*(p[b+2]-z)
      const dx=x+ac*(p[c]-x)-u,dz=z+ac*(p[c+2]-z)-v
      const n=Math.max(1,Math.ceil(scale*1.5*Math.max(Math.abs(dx),Math.abs(dz))))
      for(let i=0;i<=n;i++){
         const X=cell(u+dx*(i/n)),Z=cell(v+dz*(i/n))
         if(X>0&&X<side&&Z>0&&Z<side)plan[X+Z*side]=1
      }
   }
   function cut(p,a,b,c){
      const u=p[a+1]>sectionY,v=p[b+1]>sectionY,w=p[c+1]>sectionY
      if(u===v&&v===w)return
      if(v===w)edge(p,a,b,c)
      else if(u===w)edge(p,b,c,a)
      else edge(p,c,a,b)
   }
   function finish(){
      const queue=new Uint32Array(N)
      let count=0
      function visit(i){
         if(plan[i]===0){
            plan[i]=2
            queue[count++]=i
         }
      }
      visit(cell(0)+side*cell(berth.zInner+.69))
      for(let i=0;i<count;i++){
         const k=queue[i]
         visit(k-1);visit(k+1);visit(k-side);visit(k+side)
      }
      const bits=new Uint8Array(N/8)
      for(let i=0;i<count;i++){
         const k=queue[i]
         bits[k>>3]|=1<<(k&7)
      }
      return bits
   }
   return {cut,finish}
}
export function accessible(bits,x,z){
   if(!bits)return true
   const X=cell(x),Z=cell(z),k=X+Z*side
   return X>0&&X<side&&Z>0&&Z<side&&(bits[k>>3]&(1<<(k&7)))!==0
}
