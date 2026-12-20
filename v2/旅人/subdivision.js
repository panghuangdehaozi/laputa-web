// Closed quad control hull. Coordinates on the nail bed and thumb root
// use the same Catmull–Clark stencils as the shape.
function weighted(items){
 const result=new Array(items[0][0].length).fill(0)
 let w=0
 for(const [p,k] of items){
   for(let i=0;i<p.length;i++)result[i]+=p[i]*k
   w+=k
 }
 for(let i=0;i<result.length;i++)result[i]/=w
 return result
}
const centre=items=>weighted(items.map(p=>[p,1]))
export function refine(mesh,rounds=2){
 const {points:P,faces:F}=mesh
 if(!rounds)return mesh
 const adj=P.map(()=>[]),edges=new Map(),Q=P.slice(),R=[],middle=[]
 const key=(i,j)=>Math.min(i,j)*P.length+Math.max(i,j)
 for(let f of F){
   const m=Q.length;middle.push(m);Q.push(centre(f.map(i=>P[i])))
   for(let i=0;i<f.length;i++){
      const a=f[i],b=f[(i+1)%f.length]
      if(a===b)throw Error('Zero subdivision edge')
      const code=key(a,b)
      let e=edges.get(code)
      if(!e){e={a,b,id:Q.length,faces:[]};edges.set(code,e);Q.push(null)}
      else if(a!==e.b)throw Error('Inconsistent surface orientation')
      e.faces.push(m);adj[a].push([b,m])
   }
 }
 for(const e of edges.values()){
    if(e.faces.length!==2)throw Error('Open subdivision edge')
    Q[e.id]=centre([P[e.a],P[e.b],...e.faces.map(i=>Q[i])])
 }
 for(let i=0;i<P.length;i++){
   const n=adj[i].length
   if(!n)continue
   Q[i]=weighted([[P[i],n-2],[centre(adj[i].map(([j])=>P[j])),1],[centre(adj[i].map(([,m])=>Q[m])),1]])
 }
 for(let j=0;j<F.length;j++){
   const f=F[j],n=f.length
   for(let i=0;i<n;i++)R.push([f[i],edges.get(key(f[i],f[(i+1)%n])).id,middle[j],edges.get(key(f[i],f[(i+n-1)%n])).id])
 }
 return refine({points:Q,faces:R},rounds-1)
}
