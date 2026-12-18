// Clay pantiles. The upper ridge hides the seam between the two pitches.
// The depth of the lower edges reads against light walls even at a grazing angle.
const {sin,cos,PI,hypot}=Math
export function pitched({f,a,w,d,h,peak,roof,P,vertex,B,face,box,rgb}){
 const L=w*.5+.296,R=d*.5+.295,rise=peak-h,len=hypot(L,rise)
 const N=Math.min(20,Math.max(14,Math.round(2*R/.29)))
 const M=4*N
 const base=rgb(roof)
 const row=(f(0,0,0).x*.465+f(0,0,0).z*.897)
 const colour=(k)=>base.map(c=>c*k)
 for(let sign of [-1,1]){
   const id=B.ps.length/3
   for(let i=0;i<=M;i++){
     const s=i/M,z=R*(1-2*s),u=(N>=19?0:Math.floor((20-N)/2))*.1+N*.1*s
     const curve=sin(Math.PI*(i%4)/4),sway=.004*sin(z*6+row)*curve
     // Paired, extruded eave vertices, then the course leading to the crest.
     const n=cos(Math.PI*(i%4)/4)*(i%4?.27:0)
     const below=P(sign*cos(a),0,-sign*sin(a))
     const normal=P(sign*cos(a)*rise/len+sin(a)*n,L/len,-sign*sin(a)*rise/len+cos(a)*n).normalize()
     const edge=f(sign*(L+.014*curve),h+.039*curve+sway,z)
     const under=f(sign*(L+.014*curve),h-.058+.027*curve+sway,z)
     const top=f(0,peak+.033*curve,z)
     vertex(under,below,colour(.495),4)
     vertex(edge,below,colour(.874),4)
     const k=B.ps.length/3
     vertex(edge,normal,colour(.983),5)
     vertex(top,normal,colour(.948),5)
     B.uvs.push([k,u,.065,u,.983])
     if(i){
       let j=id+i*4
       B.idx.push(j-4,j,j+1,j-4,j+1,j-3, j-2,j+2,j+3,j-2,j+3,j-1)
     }
   }
   const q=(r,z)=>f(sign*r,h+rise*(1-r/L)-.066,z)
   face(q(L,-R),q(0,-R),q(0,R),q(L,R),0x614330,4,.91,P(-sign*cos(a)*rise/len,-L/len,sign*sin(a)*rise/len))
 }
 // The roll of the cap is slightly broader at its overlapping end.
 const K=Math.round(2*R/.45)
 for(let j=0;j<K;j++){
   let u=R-(j+.5)*2*R/K,b=R/K+.002,tint=colour(.831+.129*sin(j*38+row))
   const id=B.ps.length/3
   for(let i=0;i<7;i++){
     let theta=PI*i/6,x=cos(theta),y=sin(theta),n=P(cos(a)*x,y,-sin(a)*x)
     vertex(f(x*.128,peak-.006+y*.139,u-b),n,tint,4)
     vertex(f(x*.147,peak-.006+y*.157,u+b),n,tint,4)
     if(i){
       const m=id+i*2
       B.idx.push(m-2,m-1,m+1,m-2,m+1,m)
     }
   }
   for(let side of [-1,1]){
     const centre=B.ps.length/3
     vertex(f(0,peak-.018,u+side*b),P(side*sin(a),0,side*cos(a)),colour(.656),4)
     for(let t=0;t<6;t++){let m=id+2*t+(side>0?1:0);B.idx.push(centre,m,m+2)}
   }
 }
}
