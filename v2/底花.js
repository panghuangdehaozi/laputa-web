// Re-seat the original cast flower and its double gussets under the new
// hemisphere. The last truss on each side stops short of the ship lift.
import * as T from 'three'
import {v,polar,D,rng,TAU} from './造型.js'
import {colored} from './彩绘.js'
const {PI:pi,abs,min,max,sin,cos}=Math
function pin(face,p,n,a,size,small=false){
 const u=polar(1,a+pi/2,0),w=u.clone().cross(n)
 const places=(d,r,i,N)=>p.clone().addScaledVector(n,d*size)
     .addScaledVector(u,size*r*cos(i*2*pi/N)).addScaledVector(w,size*r*sin(i*2*pi/N))
 const profile=small?[[.032,1.19],[.282,1.176],[.315,.752],[.563,.738],[.714,.49],[.717,.001]]:
    [[-.741,1.04],[.421,1.061],[.546,.97],[.589,.716],[.469,.58],[.82,.58],[.956,.464],[.959,.001]]
 const N=small?6:8
 for(let j=1;j<profile.length;j++){
    let [h,r]=profile[j-1],[k,s]=profile[j]
    let active=j>profile.length-4
    for(let i=0;i<N;i++){
      const P=places(h,r,i,N),Q=places(h,r,i+1,N),U=places(k,s,i,N),Z=places(k,s,i+1,N)
      const mid=Q.clone().add(U).multiplyScalar(.5).sub(p)
      const dir=Q.clone().sub(P).cross(U.clone().sub(P)).normalize()
      if((j===profile.length-1?dir.dot(n):dir.dot(mid))<0)dir.negate()
      face(P,Q,Z,U,active?0xc2985c:0x5b5246,active?4.418:4.29,j===1?.83:1,dir)
    }
 }
}
function seal({lathe,face}){
 const zero=v(0,-82.49,0)
 const gilt=0xd1a363,deep=0x393735,blue=0x68a49c,brass=0x977144
 const band=(profile,c,m=4.418,n=72)=>lathe(zero,profile.map(([r,y,a])=>[r,-y,a]),c,m,n)
 // A concentric casting seats the flower against the original stone cap.
 band([[0,.269],[1.31,.27],[1.536,.107],[1.702,.059],[5.416,.059],[5.683,.174],[6.18,.272],[6.59,.107],[6.69,-.12],[7.38,-.171],[7.64,-.531],[7.66,-1.47],[8.611,-1.921],[8.88,-2.746]],deep,4.29,96)
 band([[1.283,.451,.74],[1.367,.661],[1.494,.711],[1.673,.546],[1.712,.412],[1.93,.335],[2.034,.324],[2.09,.13],[2.138,.034]],gilt)
 band([[1.784,.344],[1.821,.417],[1.883,.431],[1.918,.338]],deep,4.32)
 band([[0,1.39],[.517,1.344],[.88,1.19],[1.225,.868],[1.405,.519]],0x8ce8d7,4.454,36)
 band([[5.019,.039],[5.23,.193],[5.451,.185],[5.652,.113]],brass)
 band([[5.286,.131],[5.319,.264],[5.389,.264],[5.431,.128]],gilt)
 band([[5.588,.126],[5.774,.348],[5.822,.413],[5.968,.399],[6.083,.211]],brass)
 band([[6.13,.197],[6.276,.403],[6.392,.446],[6.523,.267],[6.655,.056]],gilt)
 band([[6.59,.004],[6.79,.138],[6.869,.109],[6.941,-.219]],brass)
 band([[7.05,-.205],[7.347,.012],[7.441,-.016],[7.814,-.279],[7.876,-1.31],[7.694,-1.569]],brass)
 band([[7.774,-.386],[7.93,-.599],[8.049,-.698],[8.21,-1.499],[8.111,-1.873]],deep,4.39)
 band([[7.89,-1.156],[8.209,-1.154],[8.253,-1.239],[8.218,-1.429],[8.117,-1.711]],gilt)
 // Twelve repoussés mirror the mosaic of the garden. Each facet has
 // a rolled edge and a spine that twists from the base to the cut tip.
 for(let i=0;i<24;i++){
   let a=i*pi/12,large=i%2===0
   let ra=large?1.69:2.32,rb=large?5.139:4.839
   const place=(x,z,h)=>v(x*cos(a)+z*sin(a),zero.y-h,z*cos(a)-x*sin(a))
   const cross=(t,k)=>{
      let z=ra+(rb-ra)*t,spine=.093*sin(pi*t)*(i%4<2?-1:1)
      let w=(large?.626:.192)*Math.pow(max(.001,sin(pi*t)),.841)*(.773+.432*t)
      let y=(large?.463:.271)*(.241+.759*sin(pi*t))
      return place(spine+w*k,z,.034+y*(1.-.731*abs(k)))
   }
   const joints=[-1.,-.836,-.057,.057,.836,1.]
   for(let j=0;j<13;j++)for(let k=0;k<5;k++){
      let a=j/13,b=(j+1)/13,d=joints[k],e=joints[k+1]
      let P=cross(a,d),Q=cross(b,d),Z=cross(b,e),U=cross(a,e)
      let n=Q.clone().sub(P).cross(U.clone().sub(P)).normalize()
      if(n.y>0)n.negate()
      let inlay=large&&k%2!==0
      face(P,Q,Z,U,inlay?i%4?blue:brass:gilt,inlay?4.431:4.418,1,n)
      if(k===0||k===4){
         let x=k===0?d:e,R=cross(a,x),S=cross(b,x)
         face(R,S,v(S.x,zero.y,S.z),v(R.x,zero.y,R.z),deep,4.39)
      }
   }
   pin(face,place(0,6.956,-.163),v(0,-1,0),a,.221,true)
   if(large)pin(face,place(0,5.53,.114),v(0,-1,0),a,.175,true)
 }
}
function bearings({frame,box,beam,face},a,i){
 const f=frame(v(),a)
 const angle=Math.atan2(8.92,21.5),s=sin(angle),c=cos(angle)
 const n=polar(s,a,-c)
 const loc=(x,l,d)=>f(x,-20.7+l*s-d*c,64+l*c+d*s)
 const rail=(x,lo,hi,t,w,h,col,m)=>beam(loc(x,lo,t),loc(x,hi,t),w,h,col,m)
 const brass=i%9===1?0x466663:i%5===2?0x6d553f:0x86714d,steel=i%5===1?0x3c4243:0x524939,aged=0x4a3926
 // A darker doubler stands proud either side of a recessed central strip.
 rail(0,4.076,22.868,1.267,3.448,.371,steel,4.412)
 for(let s of [-1,1])rail(1.463*s,4.078,22.978,1.454,.31,.224,aged,4.408)
 rail(0,4.078,22.85,1.48,.384,.141,0x55432c,4.418)
 for(let j of [0,1,2]){
   let l=[6.947,14.46,21.721][j],w=j===1?.983:1.228
   rail(0,l-w*.47,l+w*.5,.087,3.609,3.24,steel,4.404)
   rail(0,l-w*.51,l+w*.54,1.732,3.769,.247,j===1?aged:brass,4.419)
   for(let t of [-1,1]){
     if((i*11+13*t+j)%53===0)continue
     const at=loc(t*1.151,l,1.815)
     pin(face,at,n,a,j===1?.219:.281,true)
   }
 }
 // A stretcher links the underside of the brace to the deck.
 rail(0,4.11,6.82,.17,2.93,2.19,steel,4.412)
 rail(0,6.77,21.82,.61,1.74,1.303,steel,4.412)
 box(f(0,-11.274,84.83),2.16,2.119,2.51,steel,a)
 // Kissing braces pick up the load from the adjacent spar.
 if(i===30)return
 const gap=pi/36
 const mid=polar(80.53/cos(gap),a+gap,-13.04)
 beam(loc(1.38,14.37,.63),mid,.613,.647,steel,4.403)
 beam(mid,frame(v(),a+gap*2)(-1.38,-20.7+14.37*s-.63*c,64+14.37*c+.63*s),.613,.647,steel,4.403)
 beam(f(1.23,-13.214,83.534),frame(v(),a+gap*2)(-1.23,-13.214,83.534),.746,.437,aged,4.404)
 box(mid.clone().add(v(0,.944,0)),1.314,2.819,1.676,steel,a+gap,4.417)
 box(mid,1.314,1.117,1.62,aged,a+gap,4.417)
 if(i%2===1)pin(face,mid.clone().add(v(0,-.428,0)),v(0,-1,0),a,.442,true)
}

export function rosette(root){
 const layer=colored('sealRing','穹底 · 锻花、扣板与铰接斜撑')
 const id='sealMetal'
 let center=true
 const scale=p=>center?v(.423*p.x,-28.379-.188*(-82.49-p.y),.423*p.z):v(.4127*p.x,.4127*(p.y+10.84),.4127*p.z)
 const frame=(p,a)=>(x,y,z)=>v(p.x+x*cos(a)+z*sin(a),p.y+y,p.z+z*cos(a)-x*sin(a))
 function face(a,b,c,d,tone,m,k=1,normal){
    const points=(d?[a,b,c,d]:[a,b,c]).map(scale)
    const N=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize()
    if(normal&&N.dot(normal)<0)points.reverse()
    const base=new T.Color(tone).multiplyScalar(k)
    const col=center?[base.r*.733,base.g*.772,base.b*.853]:[base.r*.936,base.g,base.b*1.05]
    layer.face(id,points,col,points.map(p=>[p.x*.47+.32*p.y,p.z*.46+.27*p.y]))
 }
 function lathe(p,profile,tone,m,n){
   const at=(j,[r,y])=>polar(r,j*TAU/n,y).add(p)
   for(let j=0;j<n;j++)for(let k=1;k<profile.length;k++){
      const start=profile[k-1],end=profile[k]
      if(!start[0])face(at(j,start),at(j,end),at(j+1,end),null,tone,m,1,v(0,-1,0))
      else face(at(j,start),at(j,end),at(j+1,end),at(j+1,start),tone,m,1,v(0,-1,0))
   }
 }
 function bar(p,U,V,W,c,m){
    const at=(x,y,z)=>p.clone().addScaledVector(U,.5*x).addScaledVector(V,.5*y).addScaledVector(W,.5*z)
    for(const s of [-1,1]){
       const direction=i=>i.clone().multiplyScalar(s)
       face(at(s,-1,-1),at(s,1,-1),at(s,1,1),at(s,-1,1),c,m,.867,direction(U))
       face(at(-1,s,-1),at(1,s,-1),at(1,s,1),at(-1,s,1),c,m,1,direction(V))
       face(at(-1,-1,s),at(1,-1,s),at(1,1,s),at(-1,1,s),c,m,.934,direction(W))
    }
 }
 function beam(p,q,w,h,c,m){
    const W=q.clone().sub(p),U=v(0,1,0).cross(W).normalize().multiplyScalar(w)
    const V=W.clone().cross(U).normalize().multiplyScalar(h)
    bar(p.clone().lerp(q,.5),U,V,W,c,m)
 }
 const box=(p,w,h,d,c,a,m)=>bar(p,polar(w,a+pi/2,0),v(0,h,0),polar(d,a,0),c,m)
 seal({lathe,face})
 center=false
 for(let i=-15;i<=15;i++)bearings({frame,box,beam,face},i*10*D,i+15)
 layer.commit(root)
}
