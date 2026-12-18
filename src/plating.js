import * as T from 'three'
const {PI:pi,sin,cos,ceil,max,min,abs}=Math
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const polar=(d,a,h)=>v(sin(a)*d,h,cos(a)*d)
const centre=v(0,-10.84,0)
const point=(t,a,d=69.21)=>polar(d*sin(t),a,centre.y-d*cos(t))
const normal=(t,a)=>polar(sin(t),a,-cos(t))

// Relief on the dark underside. Segments of each line follow a meridian
// or a parallel, with returns at the expansion joints in the curved plates.
export function plating({lathe,face,plateFace,beam,box}){
 let seed=38617
 const r=(a=0,b=1)=>{seed=(seed*1664525+1013904223)>>>0;return a+(b-a)*seed/4294967296}
 const pick=choices=>choices[Math.floor(r(0,choices.length))]
 const lower=v(0,-81.16,0)
 lathe(lower,[[0,-.77],[2.59,-.49],[4.36,.17],[6.9,.17],[7.13,.76],[8.75,.76],[9.01,1.3],[11.26,2.16]],0x525858,4.18,54)
 let profile=[]
 for(let i=0;i<=27;i++){
   const t=i*pi/54
   profile.push([68.51*sin(t),-68.51*cos(t)])
 }
 lathe(centre,profile,0x282e31,4.14,96)
 const panel=(a,b,s,t,rad,tint)=>{
    let na=ceil((b-a)*sin(t)/.094),nt=ceil((t-s)/.101)
    const pa=(x,y,d)=>point(s+(t-s)*y/nt,a+(b-a)*x/na,d)
    for(let i=0;i<na;i++)for(let j=0;j<nt;j++){
       let p=pa(i,j,rad),q=pa(i+1,j,rad),z=pa(i+1,j+1,rad),u=pa(i,j+1,rad)
       const n=normal(s+(t-s)*(j+.5)/nt,a+(b-a)*(i+.5)/na)
       plateFace(p,q,z,u,tint,n,i/na,j/nt,(i+1)/na,(j+1)/nt)
       if(!i)face(p,u,pa(i,j+1,68.23),pa(i,j,68.23),0x343331,4.23)
       if(i===na-1)face(z,q,pa(i+1,j,68.23),pa(i+1,j+1,68.23),0x77706a,4.25)
       if(!j)face(q,p,pa(i,j,68.23),pa(i+1,j,68.23),0x766c5c,4.22)
       if(j===nt-1)face(u,z,pa(i+1,j+1,68.23),pa(i,j+1,68.23),0x2c2829,4.22)
    }
 }
 const horizon=[.123,.312,.493,.741,.926,1.104,1.271,1.439,1.584]
 for(let i=1;i<horizon.length;i++){
   let s=horizon[i-1]+.0019,t=horizon[i]-.0019
   let n=[0,18,24,30,36,42,48,48,48][i],step=2*pi/n,start=i%2?.39*step:0
   for(let j=0;j<n;j++){
     let a=start+j*step,b=a+step,d=r(68.928,69.27)
     let gap=r(.0014,.00231)/sin((s+t)*.5)
     let tint=pick([0x74726c,0x797774,0x868889,0x686970,0x76797f,0x6e7179,0x92949c,0x60666e,0x727577,0x727577])
     panel(a+gap,b-gap,s,t,d,tint)
   }
 }
 const relief=(path,radius,width,height,tint,m)=>{
   for(let i=1;i<path.length;i++){
      let [t,a]=path[i-1],[s,b]=path[i]
      const n=ceil(max(abs(t-s),abs(a-b)*sin(t))/.096)
      let p=point(t,a,radius)
      for(let j=1;j<=n;j++){
         let q=point(t+(s-t)*j/n,a+(b-a)*j/n,radius)
         let axis=q.clone().sub(p).normalize()
         let n0=normal((t+s)*.5,(a+b)*.5)
         let u=axis.clone().cross(n0).normalize()
         let d=u.clone().cross(axis).normalize()
         let corner=(p,x,y)=>p.clone().addScaledVector(u,width*x).addScaledVector(d,height*y)
         let P=p.clone().addScaledVector(axis,-.5*width),Q=q.clone().addScaledVector(axis,.487*width)
         let A=corner(P,-.5,.5),B=corner(P,.5,.5),C=corner(Q,.5,.5),D=corner(Q,-.5,.5)
         let E=corner(P,-.5,-.51),F=corner(P,.5,-.51),G=corner(Q,.5,-.51),H=corner(Q,-.5,-.51)
         face(A,B,C,D,tint,m,1,d)
         face(B,F,G,C,tint,m,1.19,u)
         face(E,A,D,H,tint,m,.54,u.clone().negate())
         if(i===1&&j===1)face(A,E,F,B,tint,m,.79,axis.clone().negate())
         if(i===path.length-1&&j===n)face(D,C,G,H,tint,m,.72,axis)
         p=q
      }
   }
 }
 // Interrupted ferrules and hairline cuts in the flanks.
 for(let [i,n] of [[1,9],[3,12],[5,12],[7,18]]){
   const s=2*pi/n,t=horizon[i]
   for(let j=0;j<n;j++){
      if(r()<.31)continue
      let yaw=j*s
      relief([[t,yaw+.012],[t,yaw+s-.014]],69.04,.67,1.294,0x37363a,4.29)
   }
 }
 // Distinct silhouettes of the inset and raised paths keep the running
 // key legible when the sphere occupies only a hundred pixels on screen.
 for(let i=0;i<32;i++){
    let a=i*pi/16
    let w=i%4===0?1.335:i%2?.572:.842
    let s=pick([.134,.187,.137,.168])
    let t=a,glyph=[[s,a]],side=r()<.5?-1:1
    for(let j=0;j<4;j++){
       let z=.27+j*.301+r(-.033,.037)
       let k=t+side*r(.032,.061)
       let h=r(.071,.152)
       glyph.push([z,t],[z,k],[z+h,k])
       t=a+side*r(-.042,.018)
       glyph.push([z+h,t])
       if(r()<.633)side=-side
    }
    let end=r(1.37,1.55)
    glyph.push([end,t])
    let col=pick([0x353638,0x232627,0x333133,0x303033,0x222221])
    relief(glyph,69.419,w+.24,1.38,col,4.34)
    if(i%4===0||r()<.492){
       let edge=pick([0x797464,0x918369,0x675c4c,0x535049,0x9f9272])
       relief(glyph.slice(r()<.43?1:0,r()<.63?-2:glyph.length),70.025,w*.68,.522,edge,4.39)
    }
    for(let j=1;j<glyph.length-1;j+=4){
       if(r()<.4)continue
       let [t,a]=glyph[j]
       let p=point(t,a,69.63)
       let s=r(.79,1.81)
       if(j===1||s<.96)box(p,s,1.19,s,0x4f4b40,a,4.39)
       else pin(face,p,normal(t,a),a,s*.493)
    }
 }
 seal({lathe,face})
}

// The castings follow the curvature of the shell, even where a bracket
// leaves its meridian. A dark socket holds a smaller octagonal head.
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

// Fishplates grip the diagonal beams that stitch the sphere and the
// upper terrace together. Keep their faces parallel to the old bearing.
export function bearings({frame,box,beam,face},a,i){
 const f=frame(v(),a)
 const angle=Math.atan2(8.92,21.5),s=sin(angle),c=cos(angle)
 const n=polar(s,a,-c)
 const loc=(x,l,d)=>f(x,-20.7+l*s-d*c,64+l*c+d*s)
 const rail=(x,lo,hi,t,w,h,col,m)=>beam(loc(x,lo,t),loc(x,hi,t),w,h,col,m)
 const brass=i%9===1?0x466663:i%5===2?0x6d553f:0x86714d,steel=i%5===1?0x3c4243:0x524939,aged=0x4a3926
 // A darker doubler stands proud either side of a recessed central strip.
 rail(0,5.09,22.868,1.267,3.448,.371,steel,4.412)
 for(let s of [-1,1])rail(1.463*s,5.03,22.978,1.454,.31,.224,aged,4.408)
 rail(0,6.1,22.85,1.48,.384,.141,0x55432c,4.418)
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
 // Kissing braces pick up the load from the adjacent spar.
 const gap=pi/64
 const mid=polar(80.53/cos(gap),a+gap,-13.04)
 beam(loc(1.38,14.37,.63),mid,.613,.647,steel,4.403)
 beam(mid,frame(v(),a+gap*2)(-1.38,-20.7+14.37*s-.63*c,64+14.37*c+.63*s),.613,.647,steel,4.403)
 beam(f(1.23,-13.214,83.534),frame(v(),a+gap*2)(-1.23,-13.214,83.534),.746,.437,aged,4.404)
 box(mid,1.314,1.117,1.62,aged,a+gap,4.417)
 if(i%2===1)pin(face,mid.clone().add(v(0,-.428,0)),v(0,-1,0),a,.442,true)
}
