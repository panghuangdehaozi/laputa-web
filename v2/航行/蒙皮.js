import {aircraftModel,spanSteps,chordSteps} from './flapter.js'

// One matrix palette for the four oscillating wrists, working cylinders,
// individual instrument needles and the fixed frame. Keep all vertex data
// in the original bind space. The frame itself is baked only for the GLB.
const surfaces=['vessel','enamel','flapLight','windscreen','membrane','hide']
const kind=k=>k===7?3:k===8?4:k===10?5:k>=4&&k<5?2:k>=1&&k<3?0:1
// Workshop stores the original sRGB swatches. The renderer and the GLB
// both read linear vertex colours, including the dark copper seams.
const linear=Uint8Array.from({length:256},(_,i)=>{
  const v=i/255
  return Math.round(255*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4))
})
export function panels(){
 const {body,translucent,joints}=aircraftModel()
 const parts=[]
 for(const {geometry:g,simple,medium} of [body,translucent]){
   const {position:P,normal:N,glaze:C,links:L}=g.attributes,I=g.index.array
   const lookup=new Uint32Array(P.count)
   for(let m=0;m<surfaces.length;m++){
     const surface=surfaces[m]
     if((surface==='membrane'||surface==='windscreen')!==(g===translucent.geometry))continue
     let n=0,t=0
     for(let k=0;k<P.count;k++)if(kind(C.getW(k))===m)lookup[k]=n++
     if(!n)continue
     for(let k=0;k<I.length;k+=3)if(kind(C.getW(I[k]))===m)t+=3
     const a=new Float32Array(3*n),b=new Float32Array(3*n),color=new Uint8Array(n*3)
     const joint=new Uint8Array(n),uv=new Float32Array(n*2)
     const index=n>65535?new Uint32Array(t):new Uint16Array(t)
     for(let k=0;k<P.count;k++){
        if(kind(C.getW(k))!==m)continue
        const dest=lookup[k]
        joint[dest]=L.getX(k)
        if(surface==='membrane'){
           // A patch has one seam column and a centre row. Use the same
           // nonuniform spacing as the spars, in hinge-local coordinates.
           const col=dest%(spanSteps+1),row=Math.floor(dest/(spanSteps+1))%(chordSteps+1)
           uv[2*dest]=.5-.5*Math.cos(Math.PI*col/spanSteps)
           uv[2*dest+1]=row/chordSteps
        }else{
           uv[2*dest]=C.getW(k)
           uv[2*dest+1]=P.getY(k)
        }
        for(let j=0;j<3;j++){
          a[3*dest+j]=P.array[k*3+j]
          b[3*dest+j]=N.array[k*3+j]
          color[3*dest+j]=linear[Math.round(255*C.array[k*4+j])]
        }
     }
     let limit=0,far=0
     t=0
     for(let k=0;k<I.length;k+=3)if(kind(C.getW(I[k]))===m){
        index[t++]=lookup[I[k]]
        index[t++]=lookup[I[k+1]]
        index[t++]=lookup[I[k+2]]
        if(k<simple.drawRange.count)far=t
         if(k<medium)limit=t
     }
     parts.push({surface,a,b,color,joint,uv,index,limit,far})
   }
 }
 return {parts,joints}
}
