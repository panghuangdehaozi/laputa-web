import * as T from 'three'
import {v,polar,PI,TAU,sin,cos,rng,hypot} from './造型.js'
import {nectar,corbeilles} from './花境.js'
import {ponds} from './庭院.js'
import {skim} from '../v3/池畔.js'
const tau=TAU,pi=PI
const rgb=(k,m)=>[((k>>16)&255)*m/255,((k>>8)&255)*m/255,(k&255)*m/255]

// Original V1 gull and dragonfly outlines and their separate flight feathers.
class Sketch{
 constructor(){this.ps=[];this.ink=[];this.flap=[];this.idx=[];this.kind=0}
 point(p,col,v=1,wing=0){
    let i=this.ps.length/3
    this.ps.push(...p);this.ink.push(...rgb(col,v));this.flap.push(this.kind,wing)
    return i
 }
 tri(p,q,r,c,k=1,w=0){
   this.idx.push(this.point(p,c,k,w),this.point(q,c,k,w),this.point(r,c,k,w))
 }
 body(o,r,col,l=9,k=6){
   let b=this.ps.length/3
   for(let j=0;j<=k;j++){
     let t=pi*j/k
     for(let i=0;i<l;i++){
       let a=tau*i/l,v=cos(a)*sin(t)
       let m=this.point([o[0]+r[0]*sin(a)*sin(t),o[1]+r[1]*v,o[2]+r[2]*cos(t)],col,.898+.133*v-.023*cos(t))
       if(j){
          let n=m+(i===l-1?1-l:1)
          this.idx.push(m-l,m,n,n,m-l,n-l)
       }
     }
   }
 }
 gull(){
    // A pale, unbroken breast from bill to rump. The gulls mostly read
    // as small silhouettes against a tower, so save detail for the tips.
    const sections=[
       [-.376,.075,.009,.011],[-.346,.082,.066,.066],[-.297,.085,.091,.088],
       [-.242,.081,.098,.098],[-.175,.044,.095,.098],[-.106,.024,.112,.113],
       [-.012,.012,.119,.12],[.147,.008,.105,.102],[.279,.019,.068,.067],[.418,.03,.018,.022]
    ]
    for(let j=0;j<sections.length;j++){
       const [z,y,w,h]=sections[j]
       for(let i=0;i<8;i++){
          const a=tau*i/8,l=sin(a)
          const m=this.point([w*cos(a),y+h*l,z],l<-.15?0xeef5fa:0xfffdf4,.946+.089*l)
          if(j){
             const v=i===7?m-7:m+1
             this.idx.push(m-8,v-8,m,m,v-8,v)
          }
       }
    }
    const points=[
       // station, leading edge height, front, rear, camber
       [.043,.059,-.168,.234,.046],[.192,.102,-.158,.262,.043],
       [.354,.17,-.145,.246,.042],[.544,.24,-.112,.218,.036],
       [.679,.27,-.067,.219,.033],
       [.871,.242,.068,.302,.024],[.973,.21,.176,.371,.02],
       [1.052,.168,.241,.401,.013],[1.151,.128,.314,.427,.009],
       [1.273,.067,.452,.469,.002]
    ]
    const ring=[[0,0],[.264,.61],[.69,.03],[1,-.62],[.57,-.77],[.128,-.578]]
    const shades=[0xfffefa,0xfffefa,0xe4eef6,0xfffefa,0xebf1f5,0xebf1f5]
    for(const s of [-1,1]){
       this.body([s*.073,.093,-.322],[.012,.013,.014],0x26303b,4,3)
       const tip=[0,.052,-.484]
       this.tri([0,.095,-.341],[s*.032,.052,-.332],tip,0xf6b343)
       this.tri([0,.026,-.345],[s*.032,.052,-.332],tip,0xd4923e)
       // Close both skins around the curved leading edge. The trailing
       // margin and primaries share the same bend as the wing.
       for(let j=0;j<points.length;j++){
          const [x,y,z,b,h]=points[j]
          for(let k=0;k<ring.length;k++){
             const [d,w]=ring[k]
             const c=x>1.14?0x899fb1:x>1?0xc3d2dc:shades[k]
             const m=this.point([x*s,y+w*h,z+(b-z)*d],c,k<4?1:.955,1)
             if(j){
                const n=ring.length,v=k===n-1?m+1-n:m+1
                this.idx.push(m-n,v-n,m,m,v-n,v)
             }
          }
       }
       // Sweep the overlapping flight feathers back from the wrist.
       for(let i=0;i<5;i++){
          const f=i/4,x=.828-.023*f,y=.262-.01*f,z=.168+.011*f
          const tip=1.291-.368*f**1.37,back=.476-.112*f+.027*sin(PI*f)
          for(let j=0;j<=4;j++){
             const t=j/4,w=(.044-.017*t)*(.024+Math.max(0,sin(PI*(.133+.867*t)))**.58)
             const u=x+(tip-x)*t,v=y-(.197-.147*f)*t+.012*sin(PI*t)-.014*f
             const b=z+(back-z)*t-.008*sin(t*PI)
             const tone=t<.33?0xe4eef4:t>.96?0xfffef4:i>2?0xc8d7e2:0x899fb1
             for(let k=-1;k<=1;k++){
                const m=this.point([s*(u-k*w*.064),v+(1-k*k)*w*.13-k*w*.19,b+k*w],tone,k===0?1.061:.984,1)
                if(j&&k>-1)this.idx.push(m-4,m-3,m,m,m-1,m-4)
             }
          }
       }
    }
    // A single shallow fan closes the old gaps along the tail.
    for(let i=-4;i<=4;i++){
       const f=i/4,a=Math.abs(f)
       for(let j=0;j<=3;j++){
          const t=j/3
          const m=this.point([f*(.052+.145*t),.019+.028*t*t-.029*f*f*t,.22+t*(.366+.036*a*a)],i%2?0xfffcf1:0xe9f2f8)
          if(i>-4&&j)this.idx.push(m-5,m-4,m,m,m-1,m-5)
       }
    }
 }
 dragonfly(){
   const shell=this.kind%3===0?0xbc5429:0x268392
   this.body([0,0,-.06],[.078,.073,.186],shell,8,6)
   this.body([0,-.024,.378],[.029,.034,.47],shell,6,7)
   this.body([0,.01,-.229],[.108,.078,.092],0x2b5557,7,5)
   for(let s of [-1,1]){
     this.body([s*.071,.029,-.255],[.049,.054,.058],0x3f6a73,7,4)
     this.body([s*.093,.053,-.28],[.015,.014,.015],0xffe9ae,5,4)
     this.tri([.015*s,.009,-.08],[.147*s,-.119,-.071],[0,-.031,.013],0x283e49)
     for(let n=0;n<2;n++){
        let d=n?.337:-.253,b=n?.057:-.11
        let p=[0,.015,b],q=[.54*s,.036,b+.37*d-.061],r=[.998*s,.014,d],m=[.967*s,.017,d+.076],w=[.54*s,.022,b+.48*d+.111]
        let tone=n?0xffcb71:0xffe8ac
        this.tri(p,q,w,tone,1.,2+n);this.tri(q,r,w,n?0xffe9b3:0xfff9d8,1.,2+n);this.tri(w,r,m,0xa97b41,1.,2+n)
        this.tri(q,[.552*s,.024,b+.37*d-.085],r,0x96663d,1.,2+n)
     }
   }
 }
}

export function butterfly(){
 const pts=[],paints=[],index=[]
 const push=(x,y,z,a=-1,b=0)=>{pts.push(x,y,z);paints.push(a,b);return pts.length/3-1}
 const tau=Math.PI*2
 for(let sign of [-1,1]){
   for(let rear of [0,1]){
     const pivot=push(.009*sign,0.,rear?-.07:.04,0,rear)
     let last
     for(let j=0;j<=24;j++){
       const t=j/24,a=1.49*tau/2+t*tau
       const u=Math.cos(a),v=Math.sin(a)
       const edge=rear?.967+.042*Math.sin(8*a):1.
       const x=rear?.365+.361*u:.516+.503*u*(1+.029*v)
       const z=rear?-.293+.38*v-.09*x:.057+.373*v+.487*x*x
       const here=push(sign*x*edge,.139*x*x+.087*x*(1.-v)+rear*.037,z,1,rear+t*.999)
       if(j>0)index.push(pivot,last,here)
       last=here
     }
   }
   let head=push(sign*.023,.004,.118),l=push(sign*.071,.089,.309),r=push(sign*.084,.091,.306)
   index.push(head,l,r)
 }
 for(let j=0;j<=6;j++){
   let s=[0,.032,.048,.056,.083,.06,0][j]
   let z=[-.388,-.296,-.083,.037,.1,.19,.243][j]
   for(let i=0;i<6;i++){
     let a=i*tau/6
     let n=push(s*Math.cos(a),s*Math.sin(a),z)
     let m=i===5?n-5:n+1
     if(j>0)index.push(n,n-6,m-6,m,m-6,n)
   }
 }

 const A=new Sketch()
 A.ps=pts;A.idx=index;A.flap=paints
 for(let i=0;i<pts.length;i+=3){
   const a=Math.abs(pts[i])
   if(paints[i/3*2]<0)A.ink.push(.15,.082,.063)
   else if(a>.79)A.ink.push(.083,.191,.26)
   else A.ink.push(.897,.988,1)
 }
 return A
}

// The three species move in their own scales. Use no screen-space sprites.
// Gulls circle beyond the towers, crossing the silhouette only at a distance.
export function visitors(scene,env){
 const u=rng(3778442),moves=[],root=new T.Group()
 root.name='过客 · 远鸟、蜻蜓与蝶'
 scene.add(root)
 function sketch(kind,A,list,position){
   if(!list.length)return
   const g=new T.InstancedBufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(A.ps,3))
   g.setAttribute('plume',new T.Float32BufferAttribute(A.ink,3))
   g.setAttribute('wing',new T.Float32BufferAttribute(A.flap,2))
   g.setIndex(A.idx)
   const anchor=new T.InstancedBufferAttribute(new Float32Array(list.length*4),4)
   const phase=new T.InstancedBufferAttribute(new Float32Array(list.length*4),4)
   g.setAttribute('anchor',anchor);g.setAttribute('flight',phase)
   g.instanceCount=list.length
   const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{hour:env.uHour},
     vertexShader:`
       uniform float hour;
       attribute vec4 anchor,flight;
       attribute vec2 wing;
       attribute vec3 plume;
       varying vec3 dye;
       void main(){
         vec3 q=position;
         float flutter=flight.z;
         float roll=flight.y;
         float yaw=flight.x;
         dye=plume;
         ${kind===0?`
           float hinge=abs(q.x);
           if(wing.y>.5){
             // Inner wing extends from the shoulder to the wrist.
             // Outer primaries bend back and close on the recovery.
             float arm=clamp(hinge-.068,0.,.558);
             float tip=max(0.,hinge-.626);
             float rise=flutter-.077*sign(q.x)*roll;
             float lift=rise-.485*flight.w-.126*max(0.,-flutter);
             float fold=max(0.,flight.w);
             q.x=sign(q.x)*(min(.068,hinge)+arm*cos(rise)+tip*cos(lift)*(1.-.16*fold));
             q.y+=sin(rise)*arm+sin(lift)*tip-.079*flight.w*(q.z+.16)*hinge;
             q.z+=.059*flutter*hinge+.23*tip*fold;
           }else{
             float fan=smoothstep(.32,.62,q.z);
             q.y-=fan*(.051*flutter+.061*roll*sign(q.x));
             q.x*=1.+fan*(.32*abs(roll)-.11*flight.w);
           }
           q.y-=.062*flight.w;
           float grey=smoothstep(.226,1.069,hinge);
           dye*=mix(vec3(.864,.919,1.),vec3(1.,.981,.91),clamp(.54+.328*flutter+.367*grey,0.,1.));
         `:kind===1?`
            if(flight.w>.5){
              // The pair over the flagstone are blue-green, with a
              // needle-like abdomen and silver on the leading veins.
              if(wing.y>1.5){
                 dye=plume.b<.46?vec3(.431,.697,.756):vec3(.832,.984,.976);
                 q.z*=.76;
                 q.y+=.054*abs(q.x);
              }else{
                 if(plume.r>.78&&q.y>.038)dye=vec3(.954,1.,.846);
                 else dye=q.y<-.024?vec3(.03,.168,.216):
                   (q.z<-.16?vec3(.085,.319,.492):vec3(.057,.628,.612));
                 q.z*=q.z>0.?1.379:1.;
              }
            }
            if(wing.y>1.5){
              float q1=flutter*(wing.y>2.5?1.:-1.);
              q.x*=cos(q1);q.y+=abs(position.x)*sin(q1);
            }
         `:`
            float amount=flutter*(1.-.096*step(1.,wing.y));
            q.x*=cos(amount);q.y+=abs(position.x)*sin(amount);
            if(wing.x>=0.){
              vec3 ink=flight.w<.5?vec3(.392,.823,1.):flight.w<1.5?vec3(1.,.784,.357):vec3(1.,.994,.853);
              float spot=abs(fract(6.8*wing.y+.2)-.5);
              dye*=mix(ink,vec3(1.,.969,.856),smoothstep(.36,.45,spot)*.641);
              if(spot>.341&&abs(position.x)>.733)dye=mix(dye,vec3(1.,.973,.866),.632);
            }
         `}
         q.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q.xy;
         q.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*q.xz;
         vec3 p=anchor.xyz+q*anchor.w;
         dye*=mix(vec3(1.),vec3(1.,.809,.612),hour);
         gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       }
     `,
     fragmentShader:`varying vec3 dye;void main(){gl_FragColor=vec4(dye,1.);}`
   })
   const mesh=new T.Mesh(g,mat)
   mesh.frustumCulled=false;root.add(mesh)
   moves.push((time,cam,state)=>{
      if(kind!==0&&state.span>23){mesh.visible=false;return}
      mesh.visible=true
      for(let [i,f] of list.entries()){
         const p=position(f,time,state),q=position(f,time+.032,state)
         const d=cam.isPerspectiveCamera?cam.position.distanceTo(p):state.span
         // Keep the small silhouettes away from a lens placed along the route.
         const dist=kind===0?5:.081
         const fade=T.MathUtils.smoothstep(d,dist,dist*1.824)
         const size=f.s*fade*(f.opacity??1)
         let roll=.131*sin(time*1.536+f.seed)+.134*cos(time*.661+.232*f.seed)
         const heading=kind===2?f.seed+time*.961+.446*sin(time*1.614+f.seed):Math.atan2(p.x-q.x,p.z-q.z)
         const flight=time*f.speed+f.seed
         let flap,aux=f.tone??0
         if(kind===0){
            // Short bouts of powered flight interrupt a quiet glide.
            // Use the fourth channel for the stroke velocity, without
            // adding a per-bird mesh, extra buffer or simulation step.
            const wind=sin(time*(.963+.16*cos(f.seed))+f.seed+.371*sin(time*.597+f.a))
            const power=T.MathUtils.smoothstep(wind,-.31,.568)
            const beat=flight+.19*sin(flight)+.51*sin(time*1.54+f.seed)
            const cruise=.041*sin(time*2.77+f.seed)-.026
            flap=cruise+power*(.774*sin(beat)-.055)
            aux=power*cos(beat)
            roll=roll*(.81-.456*power)-f.rate*3.21+.086*sin(time*.67+f.a)
         }else flap=kind===1?.334*sin(flight):.682+.58*sin(flight)
         if(f.quiet)flap=.919+(flap-.919)*(1-f.quiet)
         anchor.setXYZW(i,p.x,p.y,p.z,size)
         phase.setXYZW(i,heading,roll,flap,aux)
      }
      anchor.needsUpdate=true;phase.needsUpdate=true
   })
 }
 const flock=[]
 for(const [count,a,r,h,rate] of [[9,-1.178,66.1,24.16,.029],[7,.221,59.36,12.9,.0241],[7,1.294,62.185,3.8,-.027],[8,2.107,59.81,32.63,.032],[9,-2.636,57.52,21.4,-.027],[7,-.482,48.643,40.143,.031]]){
    const angle=u(.114,.251)
    for(let j=0;j<count;j++){
       const row=j%2?-(j+1)*.5:j*.5
       flock.push({r:r+row*1.254+u(-.48,.41),a:a-angle*Math.abs(row)/count+u(-.005,.005),h:h+.5*row+u(-.56,.468),rate,s:u(.086,.157),speed:u(11.64,16.56),seed:u(0,TAU)})
    }
 }
 const gull=new Sketch();gull.gull()
 sketch(0,gull,flock,(f,t)=>{
    const yaw=f.a+f.rate*t+.0037*sin(.357*t+f.seed)
    return polar(f.r+.422*sin(t*.213+f.seed),yaw,f.h+.641*cos(.338*t+f.seed))
 })
 const dragon=new Sketch();dragon.dragonfly()
 let bugs=[]
 for(let [x,z,r,n=6] of [...ponds,[-1.43,25.659,2.12,3],[2.16,26.085,1.23,2],[-21.37,16.84,1.32,2]]){
    for(let i=0;i<n;i++){
      bugs.push({x,z,r:r*(.396+.087*i),seed:i*1.31,t:u(.167,.287),y:u(32.114,32.295),s:u(.0073,.013),speed:u(43.5,77.8)})
    }
 }
 bugs.push({near:0,s:.0191,seed:2.32,speed:67.31,tone:1},{near:1,s:.0162,seed:1.84,speed:56.32,tone:1})
 sketch(1,dragon,bugs,(f,t)=>{
    if(f.near!==undefined){
       const {x,y,z}=skim(t,f.near)
       return v(x,y,z)
    }
    return polar(f.r+.23*sin(t*1.117+f.seed),f.seed+t*f.t+.14*sin(1.86*t),f.y+.023*cos(t*6.12+.831*f.seed),f.x,f.z)
 })
 const moths=[]
 for(let [x,z,r] of corbeilles){
    let candidates=nectar.filter(([a,b,c])=>hypot(x-a,z-c)<r)
    if(candidates.length<3)continue
    let ends=[candidates[0],candidates.at(-2),candidates[Math.floor(.527*candidates.length)]]
    for(let k=0;k<2;k++)moths.push({a:v(...ends[k]),b:v(...ends[k+1]),speed:u(24.7,40.1),seed:u(0,TAU),s:u(.0043,.0072),tone:moths.length%3})
 }
 sketch(2,butterfly(),moths,(f,t)=>{
    let a=f.seed+t*.742
    const u=.5+.5*cos(a),blend=T.MathUtils.smoothstep(u,.086,.917)
    const p=f.a.clone().lerp(f.b,blend),soar=sin(PI*blend)
    p.x+=.093*soar*sin(a*4.1)
    p.z+=.089*soar*cos(a*5.41)
    p.y+=.011+.007*sin(3*t+f.seed)+(.113+.068*sin(a*4.65))*soar
    return p
 })
 // An idle hand near the flowers gives a passing butterfly a perch.
 // The return to running is never gated by this gesture.
 sketch(2,butterfly(),[{s:.00653,seed:1.026,speed:32.72,tone:1}],(f,t,state)=>{
    const w=state.traveller
    f.opacity=0
    if(!w||w.boy||w.wave||w.horizon||w.keepsake||w.settle<.002||w.at.y<31.96)return v()
    const u=w.hat,soft=T.MathUtils.smoothstep
    const come=1.-soft(u,.019,1.84),go=soft(u,2.172,3.96)
    const arc=come+go
    const pivot=v(0,-.094,.007)
    w.actor.link['hand-1'].localToWorld(pivot)
    pivot.multiplyScalar(.1)
    pivot.x-=.239*come-.139*go+.063*arc*sin(5.347*u)
    pivot.y+=.011+.173*arc+.008*sin(9.39*u)*(.124+.93*arc)+.023*arc*sin(4.11*u)
    pivot.z+=.078*arc*cos(6.26*u)+.226*go+.123*come
    f.opacity=soft(w.settle,.051,.481)*soft(u,0,.556)*(1.-soft(u,3.196,3.919))
    f.quiet=(1.-soft(arc,.013,.109))*.76
    return pivot.applyAxisAngle(v(0,1,0),w.heading).add(w.at)
 })
 const update=(t,cam,state)=>{
    root.visible=!state.clay&&!state.plain&&!state.isolate
    if(root.visible)for(let fn of moves)fn(t,cam,state)
 }
 update.group=root
 return update
}
