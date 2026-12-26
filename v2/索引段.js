import * as T from 'three'

// These indexed batches are already ordered along branches and around
// individual pieces of metalwork. Bound consecutive faces in the worker
// without reordering the survey's indices or copying any vertex buffers.
export function sections(g){
 const idx=g.index.array,p=g.attributes.position.array,step=3*1024
 const cuts=new Float32Array(Math.ceil(idx.length/step)*7)
 for(let i=0,s=0;i<idx.length;s+=7){
    const end=Math.min(i+step,idx.length)
    let x=Infinity,y=x,z=x,X=-x,Y=X,Z=X
    while(i<end){
       const j=3*idx[i++]
       x=Math.min(x,p[j]);X=Math.max(X,p[j])
       y=Math.min(y,p[j+1]);Y=Math.max(Y,p[j+1])
       z=Math.min(z,p[j+2]);Z=Math.max(Z,p[j+2])
    }
    cuts[s]=end
    cuts[s+1]=x;cuts[s+2]=y;cuts[s+3]=z
    cuts[s+4]=X;cuts[s+5]=Y;cuts[s+6]=Z
 }
 return cuts
}

export function boxes(cuts,sway=.04){
 const pieces=[]
 for(let i=0;i<cuts.length;i+=7){
    const b=new T.Box3()
    b.min.fromArray(cuts,i+1);b.max.fromArray(cuts,i+4)
    pieces.push({begin:i?cuts[i-7]:0,end:cuts[i],b:b.expandByScalar(sway)})
 }
 return pieces
}
