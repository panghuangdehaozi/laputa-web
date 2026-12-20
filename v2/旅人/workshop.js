import * as T from 'three'
const {sin,cos,abs,max,min,floor,sqrt,hypot,PI}=Math
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),tau=PI*2
const Y=V(0,1,0),zero=[0,0,0]
const vec=a=>Array.isArray(a)?V(...a):a
const pow=(x,y)=>Math.sign(x)*Math.pow(abs(x),y)
export const iron=c=>[c,1],copper=c=>[c,2],lacquer=c=>[c,3],glow=c=>[c,4],cloth=c=>[c,5],moss=c=>[c,6],glass=c=>[c,7],wing=c=>[c,8],skin=c=>[c,9],hide=c=>[c,10]
export function seeded(seed=271827){
 return function(a=0,b=1){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
}
function matrix(p,rotation=null,scale=null){
 const q=rotation?.isQuaternion?rotation:new T.Quaternion().setFromEuler(new T.Euler(...(rotation||zero)))
 return new T.Matrix4().compose(vec(p),q,scale?vec(scale):V(1,1,1))
}
// Sculpt the rigid pieces in joint space. Bake rivets, edge piping, panels,
// folds and organic details into the same draw as their parent. The skeleton
// remains independent per actor, and instances share the triangle buffers.
export class Workshop{
 constructor(){
   this.frame=new T.Matrix4()
   this.parts=[];this.joints=[];this.detail=0;this.hide=0
   this.node('root',-1)
 }
 node(name,parent='root',x=0,y=0,z=0){
    this.joints.push({name,parent,pt:[x,y,z]})
    this.current=this.joints.length-1
    return name
 }
 at(name){this.current=this.joints.findIndex(v=>v.name===name);if(this.current<0)throw Error('joint '+name);return this}
 place(pt,rot,build,scale){
    let keep=this.frame;this.frame=keep.clone().multiply(matrix(pt,rot,scale));build();this.frame=keep
 }
 fine(build){let save=this.detail;this.detail=1;build();this.detail=save}
 masked(build){let save=this.hide;this.hide=1;build();this.hide=save}
 piece(g,ink,local){
   let mat=this.frame.clone()
   if(local)mat.multiply(local)
   g.applyMatrix4(mat)
   this.parts.push({g,ink,id:this.current,detail:this.detail,hide:this.hide})
   return g
 }
 patch(rows,n,point,ink,wrap=true){
   const w=wrap?n:n+1
   const ps=[],idx=[]
   for(let j=0;j<=rows;j++)for(let i=0;i<w;i++){
     let p=point(i/n,j/rows,j,i)
     if(p.isVector3)ps.push(p.x,p.y,p.z)
     else ps.push(...p)
     if(j<rows&&i<n){let a=j*w+i,b=j*w+(i+1)%w;idx.push(a,b,b+w,a,b+w,a+w)}
   }
   let g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(idx)
   g.computeVertexNormals();g.userData.rings={rows,n,wrap};return this.piece(g,ink)
 }
 // Row order is [height, half width, half depth, fore / aft, left / right].
 shell(profile,ink,n=22,power=1,warp=null){
   return this.patch(profile.length-1,n,(s,t,j)=>{
      let [y,a,b=a,z=0,x=0]=profile[j],u=s*tau
      let p=[x+a*pow(sin(u),power),y,z+b*pow(cos(u),power)]
      return warp?warp(p,u,j):p
   },ink)
 }
 ball(x,y,z,a,b,c,ink,rot=null,n=14,k=9){
   return this.piece(new T.SphereGeometry(1,n,k),ink,matrix([x,y,z],rot,[a,b,c]))
 }
 bead(pt,r,col,n=10,k=7){this.ball(...pt,r,r,r,col,null,n,k)}
 pad(x,y,z,rx,ry,rz,ink,power=.49,rot=null,n=20){
   this.place([x,y,z],rot,()=>{
      const pr=[]
      for(let i=0;i<=10;i++){
        let a=(i/10-.5)*PI
        pr.push([ry*pow(sin(a),power),rx*pow(cos(a),power),rz*pow(cos(a),power)])
      }
      this.shell(pr,ink,n,power)
   })
 }
 box(x,y,z,w,h,d,ink,rot){this.piece(new T.BoxGeometry(w,h,d),ink,matrix([x,y,z],rot))}
 rod(a,b,r,ink,s=r,n=10){
   a=vec(a);b=vec(b);let v=b.clone().sub(a),length=v.length()
   if(length<1e-6)return
   let Q=new T.Quaternion().setFromUnitVectors(Y,v.normalize())
   this.piece(new T.CylinderGeometry(s,r,length,n),ink,matrix(a.clone().lerp(b,.5),Q))
 }
 tube(path,r,ink,segments=0,n=7,closed=false){
   const curve=new T.CatmullRomCurve3(path.map(vec),closed)
   this.piece(new T.TubeGeometry(curve,segments||max(7,path.length*3),r,n,closed),ink)
 }
 ring(center,rx,ry,r,ink,rot=null,n=24,k=7){
   this.place(center,rot,()=>{
     let path=Array.from({length:16},(_,i)=>[rx*cos(tau*i/16),ry*sin(tau*i/16),0])
     this.tube(path,r,ink,n,k,true)
   })
 }
 plaque(outline,z,depth,bevel,ink,segments=3){
   const shape=new T.Shape(outline.map(a=>new T.Vector2(...a)))
   const g=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:segments})
   this.piece(g,ink,matrix([0,0,z]))
 }
 finish(){
   const build=clear=>{
     const parts=this.parts.filter(p=>clear===(p.ink[1]===7||p.ink[1]===8)).sort((a,b)=>a.detail-b.detail)
     const count=parts.reduce((n,v)=>n+v.g.attributes.position.count,0)
     if(!count)return null
     let ps=new Float32Array(count*3),ns=new Float32Array(count*3),color=new Float32Array(count*4),links=new Float32Array(count*2)
     let off=0,indices=[],limit=null
     for(let {g,ink,id,detail,hide} of parts){
       if(detail&&limit===null)limit=indices.length
       let {position,normal}=g.attributes,n=position.count
       ps.set(position.array,off*3);ns.set(normal.array,off*3)
       let [c,k]=typeof ink==='number'?[ink,0]:ink
       const r=(c>>16&255)/255,b=(c>>8&255)/255,a=(c&255)/255
       for(let i=off;i<off+n;i++){
         color[i*4]=r;color[i*4+1]=b;color[i*4+2]=a;color[i*4+3]=k
         if(g.attributes.wash){
           const v=g.attributes.wash,j=i-off
           color[i*4]=v.getX(j);color[i*4+1]=v.getY(j);color[i*4+2]=v.getZ(j)
         }
         if(k===6&&n===12)color[i*4+3]+=.319*(Math.floor((i-off)/3)/3)**2
         links[i*2]=id;links[i*2+1]=hide
       }
       if(g.index){for(let i of g.index.array)indices.push(i+off)}
       else for(let i=0;i<n;i++)indices.push(i+off)
       off+=n
     }
     let geometry=new T.BufferGeometry()
     for(let [name,a,n] of [['position',ps,3],['normal',ns,3],['glaze',color,4],['links',links,2]])geometry.setAttribute(name,new T.BufferAttribute(a,n))
     geometry.setIndex(indices)
     const simple=new T.BufferGeometry()
     for(let [n,attr] of Object.entries(geometry.attributes))simple.setAttribute(n,attr)
     simple.setIndex(geometry.index);simple.setDrawRange(0,limit??indices.length)
     return {geometry,simple,cloth:parts.map(({g,id})=>[g.attributes.position.count,g.index?.count??g.attributes.position.count,id,g.userData.rings??null,g.type])}
   }
   return {body:build(false),translucent:build(true),joints:this.joints}
 }
}
