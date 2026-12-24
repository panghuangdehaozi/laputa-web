import {PI,sin,cos,tau} from './造型.js'

// Profiles in the plane of a doorway or in the lathe's frame. The
// last column controls the lip colour on worn and inlaid metal.
export function lathe(q,[x,y,z],rows,color,n=16,scaleZ=1,angle=0){
 for(let k=0;k<rows.length;k++){
    const [h,r,c=color]=rows[k]
    for(let j=0;j<n;j++){
       const a=tau*j/n+angle
       q.point([x+r*sin(a),y+h,z+r*scaleZ*cos(a)],c,.92+.072*cos(2*a+.26)+.063*sin(5*a))
    }
    if(k)q.strip(n)
 }
}
export function hoop(q,[x,y,z],r,w,c,n=40,flat=false,a=0){
 const p=[]
 for(let i=0;i<=n;i++){
    const f=tau*i/n,u=r*cos(f),v=r*sin(f)
    p.push(flat?[x+u,y,z+v]:[x+u*cos(a),y+v,z-u*sin(a)])
 }
 q.tube(p,[w,w],c,6,n,0,0)
}
// Flat tops, chamfered verticals and a bevel catching light along the
// shoulders. No radial clone of a block can change the gateway bearing.
export function stone(q,[x,y,z],w,h,d,col,a=0,worn=.052){
 const X=w*.5,Z=d*.5,B=Math.min(worn,w*.18,h*.21,d*.18),C=cos(a),S=sin(a)
 const points=(u,v,j)=>[x+u*C+v*S,y+j,z-u*S+v*C]
 const profile=[[B,0,.55],[0,B,.91],[0,h-B,1],[B,h,1.13]]
 for(const [cut,H,f] of profile){
    const u=X-cut,v=Z-cut,m=B*.72
    for(const [a,b] of [[-u,v-m],[-u+m,v],[u-m,v],[u,v-m],[u,-v+m],[u-m,-v],[-u+m,-v],[-u,-v+m]]){
       q.point(points(a,b,H),col,f*(1+.037*b/Z))
    }
    if(H)q.strip(8)
 }
 const end=q.point([x,y+h,z],col,1.14)
 for(let i=0;i<8;i++){
    const k=end-8+i,l=end-8+(i+1)%8
    q.faces.push(end,k,l,end-32,l-24,k-24)
 }
}
export function arch(q,x,y,z,r,width,height,depth,c,a=0,segs=21){
 const C=cos(a),S=sin(a)
 const point=(u,h,t)=>[x+u*C+t*S,y+h,z-u*S+t*C]
 for(let i=0;i<segs;i++){
    const s=PI*i/segs+.001,t=PI*(i+1)/segs-.001
    const key=i===Math.floor(segs/2),m=key?1.26:1
    const c0=.8+.15*cos(i*71.38)
    let k
    for(const j of [s,t]){
       for(const [d,b,f] of [[-depth/2,r,1],[depth/2,r,.61],[depth/2,r+width*m,1.23],[-depth/2,r+width*m,.89]]){
         k=q.point(point(cos(j)*b,height+sin(j)*b,d*m),c,c0*f)
       }
    }
    q.strip(4)
    for(const h of [k-7,k-3])q.faces.push(h,h+1,h+2,h,h+2,h+3)
 }
 for(const sign of [-1,1])stone(q,point(sign*(r+width*.5),0,0),width,height,depth,c,a,.134)
}
// Volumetric-looking painted shafts. An irregular band of nested,
// feathered ribbons reads as suspended dust under the arch.
export function shaft(q,a,b,top,base,color){
 for(const angle of [0,1.047,2.094]){
    const dx=cos(angle),dz=sin(angle)
    for(const t of [0,.16,.53,.87,1]){
       const r=top+(base-top)*t,k=t===1?0:t===0?.21:t===.16?1.21:.47
       for(const u of [-1,-.56,0,.56,1]){
          const s=r*u
          q.point([a[0]+(b[0]-a[0])*t+s*dx,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+s*dz],
             color,k*(1-u*u)**3)
       }
       if(t)q.strip(5,false)
    }
 }
}
