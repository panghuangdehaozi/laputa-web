import * as T from 'three'
// Sample the sculpted grid along the curve of the garment. Keep the authored
// vertices (including occlusion, normals, all weights and secondary pivots).
// No merging across two pieces, even where a button touches a shirt.
function knots(x,start,across,along,n,m,tolerance,wrap){
  const keep=[0],eps=tolerance*tolerance
  const split=(i,j)=>{
     let at=0,worst=eps
     if(j-i>1){
        for(let k=i+1;k<j;k++){
           const t=(k-i)/(j-i),s=1-t
           let a=start+across*i,b=start+across*(wrap?j%n:j),p=start+across*k
           for(let l=0;l<m;l++){
              const dx=x[p]-s*x[a]-t*x[b],dy=x[p+1]-s*x[a+1]-t*x[b+1],dz=x[p+2]-s*x[a+2]-t*x[b+2]
              const error=dx*dx+dy*dy+dz*dz
              if(error>worst){at=k;worst=error}
              a+=along;b+=along;p+=along
           }
        }
        // Long flat bands still need intermediate points for the moving
        // bend of a sleeve, a belt or a segment of the bag's suspension.
        if(!at&&j-i>10)at=(i+j)>>1
     }
     if(at){split(i,at);split(at,j)}
     else keep.push(j)
  }
  const parts=wrap?Math.min(n,4):1
  for(let i=0;i<parts;i++)split(Math.round(n*i/parts),Math.round(n*(i+1)/parts))
  if(wrap)keep[keep.length-1]=0
  return keep
}
export function lighter(model,ao,tolerance=.00072){
 const {body:{geometry:g,cloth},joints}=model
 const x=g.attributes.position.array,count=g.attributes.position.count
 if(ao.length!==count)throw Error('衣料与光照版本不符')
 const index=g.index.array,seen=new Uint32Array(count),order=new Uint32Array(count),tri=new Uint32Array(index.length)
 let source=0,corner=0,written=0,cursor=0
 const map=k=>{
    if(seen[k])return seen[k]-1
    order[cursor]=k;seen[k]=++cursor
    return cursor-1
 }
 for(const [number,length,id,grid] of cloth){
    if(grid&&grid.rows>=2){
       const {n,rows,wrap}=grid,w=wrap?n:n+1
       const focus=/^(head|stone)$/.test(joints[id].name)
       const eps=tolerance*(focus?.73:1)
       const U=knots(x,source*3,3,w*3,n,rows+1,eps,wrap)
       // The bag strap is cut flat. Each row is driven by a different joint
       // after dressing, so a chord across a few flat rows would run through
       // the curved shoulder. Retain the seams and simplify across them.
       const V=joints[id].name==='tape'?Array.from({length:rows+1},(_,i)=>i):
          knots(x,source*3,w*3,3,rows,w,eps,false)
       for(let r=1;r<V.length;r++){
          let a=source+V[r-1]*w,c=source+V[r]*w
          let A=map(a),C=map(c)
          for(let i=1;i<U.length;i++){
             const B=map(a+U[i]),D=map(c+U[i])
             tri[written++]=A;tri[written++]=B;tri[written++]=D
             tri[written++]=A;tri[written++]=D;tri[written++]=C
             A=B;C=D
          }
       }
    }else for(let i=0;i<length;i++)tri[written++]=map(index[corner+i])
    source+=number;corner+=length
 }
 if(corner!==index.length||source!==x.length/3)throw Error('衣片索引不完整')
 g.setAttribute('cavity',new T.BufferAttribute(ao,1,true))
 const attributes={}
 for(const [name,buffer] of Object.entries(g.attributes)){
    const {array,itemSize:s,normalized}=buffer
    const result=new array.constructor(cursor*s)
    for(let j=0;j<cursor;j++){
       const k=order[j]
       for(let h=0;h<s;h++)result[j*s+h]=array[k*s+h]
    }
    attributes[name]=[result,s,normalized]
 }
 return {joints,attributes,index:tri.slice(0,written)}
}
export function seam({joints,attributes,index}){
 const geometry=new T.BufferGeometry()
 for(const [name,args] of Object.entries(attributes))geometry.setAttribute(name,new T.BufferAttribute(...args))
 geometry.setIndex(new T.BufferAttribute(index,1))
 return {joints,body:{geometry}}
}
