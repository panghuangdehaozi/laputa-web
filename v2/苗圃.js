// The first edition's nursery. Local units are rescaled only after a whole tree has grown.
import * as T from 'three'
const {sin,cos,atan2,PI:pi,floor,max,min,sqrt,abs,hypot}=Math, Y=new T.Vector3(0,1,0)
const species={elm:1,birch:2,pine:3,cypress:4,willow:5,apple:6,laurel:7,ivy:8}
function rng(seed){return (a=0,b=1)=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return a+(b-a)*seed/4294967296}}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const polar=(a,d=1,h=0)=>V(d*sin(a),h,d*cos(a))
const offset=(p,a,d,h=0)=>p.clone().add(polar(a,d,h))
const between=(a,b,t)=>a.clone().lerp(b,t)
export class Nursery {
 constructor(geom){
   this.geom=geom;this.p=[];this.normal=[];this.uv=[];this.c=[];this.i=[]
   this.stems=[];this.pads=[];this.flowers=[];this.tendrils=[]
   this.trees=[];this.trim=[];this.r=rng(782569);this.bloom=[];this.beds=[];this.pineTips=[];this.bunches=[];this.festoons=[];this.elmEnds=[]
 }
 wood(sequence,type,around=6){
   let base=this.p.length/3,pts=sequence.map(a=>a[0]),r=sequence.map(a=>a[1])
   let u=this.r
   let color=type==='birch'?[1.36,1.37,1.28]:type==='pine'?[1.03,.85,.78]:type==='apple'?[.88,.735,.69]:[.87,.87,.78]
   let side=polar(u(0,pi*2)),phase=u(),y=0
   const broad=type==='willow'||type==='elm'||type==='apple'||type==='birch'
   const spline=new T.CatmullRomCurve3(pts,false,broad?'centripetal':'catmullrom',.44)
   const count=(pts.length-1)*(broad?(around>=8?4:around>=6?3:2):around>=8?3:around>=6?2:1)
   let prev
   for(let i=0;i<=count;i++){
     let t=i/count,idx=t*(pts.length-1),j=min(pts.length-2,floor(idx))
     let center=spline.getPoint(t),dir=spline.getTangent(t)
     let axis=side.clone().cross(dir).normalize()
     side=dir.clone().cross(axis).normalize()
     let width=T.MathUtils.lerp(r[j],r[j+1],idx-j)
     if(prev)y+=center.distanceTo(prev);prev=center
     for(let l=0;l<=around;l++){
       let a=pi*2*l/around,n=axis.clone().multiplyScalar(cos(a)).addScaledVector(side,sin(a))
       let v=center.clone().addScaledVector(n,width*(1.+.083*sin(a*3+phase*7+t*2.4)))
       this.p.push(v.x,v.y,v.z);this.normal.push(n.x,n.y,n.z)
       this.uv.push(phase+l/around+.048*sin(y),y*.449)
       let fade=.75+.21*min(1,y*2)
       this.c.push(color[0]*fade,color[1]*fade,color[2]*fade,type==='birch'&&sequence.length===4&&around===8?2.475:type==='birch'&&around<8?2.461:type==='elm'?2.451:2.44)
       if(i>0&&l<around){
         let b=base+(i-1)*(around+1)+l
         this.i.push(b,b+1,b+around+2,b,b+around+2,b+around+1)
       }
     }
   }
   if(broad){
      const e=base+count*(around+1)
      for(let j=1;j<around-1;j++)this.i.push(e,e+j,e+j+1)
   }
   return spline
 }
 pad(p,a,tilt,w,h,tile,sheet,lum,dye,sag=.12,roll=0,detail=2){
   this.pads.push([p,a,tilt,w,h,tile,sheet,lum,dye,sag,roll,detail,1])
 }
 // A tapering, irregular vertical habit. Tips coil toward the wind.
 spire(p,r,a){
   const u=this.r,h=u(3.35,4.58)*r,lean=u(.16,.46)*r
   const at=t=>offset(p,a,lean*t*t+.055*r*sin(7.*t),h*t)
   this.wood([[at(0),r*.152],[at(.17),r*.102],[at(.57),r*.064],[at(.95),.009]],'cypress',7)
   for(let j=0;j<51;j++){
     const t=(j+1)/53,angle=j*2.399963+u(-.23,.23)
     const f=t*.87+.077
     const width=r*(.115+.486*sin((1.-t)*pi*.727)**.86)
     let b=offset(at(f),angle,u(.15,.53)*width)
     this.pad(b,angle,u(-.41,.24),width*u(1.11,1.7),width*u(1.9,2.69),1,2,t*.23-.058,4,.016,u(-.13,.13),1)
   }
 }
 // Staggered lateral arms with broad plates of needles.
 pine(p,r,a){
   let u=this.r,h=u(1.56,2.64)*r,bend=u(.15,.53)*r
   let path=[p,offset(p,a,-bend*.35,h*.24),offset(p,a-.41,bend,h*.5),offset(p,a+.49,bend*.86,h*.72),offset(p,a,bend*1.58,h*.91),offset(p,a+.19,bend*2.12,h)]
   this.wood(path.map((q,j)=>[q,r*[.168,.108,.092,.061,.048,.012][j]]),'pine',9)
   for(let j=0;j<8;j++){
     const f=j/8,ang=a+j*2.399+u(-.37,.37),base=path[min(4,1+floor(j*.53))]
     const arm=r*u(.71,1.24)*(1.-.32*f)
     let end=offset(base,ang,arm,h*u(.13,.24)),k=offset(base,ang+.26,arm*.57,(end.y-base.y)*.42)
     // Keep the light side of the street clear below the lowest bough.
     if(p.y<29&&r>1.4&&end.y-p.y<1.936){
       end.y=p.y+1.934;k.y+=.164
     }
     const stop=this.edge(p,end,r*.28)
     if(stop<1){
       const old=end.y;end.lerp(base,1-stop);end.y=old+.153*r
       k.lerp(base,1-stop)
     }
     this.pineTips.push({p,r,a:ang,stem:k,tip:end,f})
     this.wood([[base,r*.052],[k,r*.038],[offset(end,ang+pi,.22*arm,.036),r*.016],[end,.012]],'pine')
     for(let l=0;l<6;l++){
       let b=ang+l*2.451
       const q=offset(end,b,r*u(.01,.312),r*u(-.079,.19))
       this.pad(q,b,u(.22,1.184),u(.665,1.13)*r,u(.62,.926)*r,2,2,u(-.131,.068),3,.109,u(-.143,.143))
     }
   }
 }
 // From the elbow of a pine branch, one or two leaders grow up and the
 // others out. Dark old needles sit under a lighter flush of growth.
 secondary(){
    const all=this.pineTips
    for(let {p,r,a,stem,tip,f} of all){
       let seed=(p.x*81781+p.z*5372+f*1910)|0
       const u=rng(seed)
       const size=r*u(.611,.946)*(.815+f*.21)
       const m=floor(u(4.63,6.76))
       for(let j=0;j<m;j++){
         let dir=a+(j%2===1?-1:1)*(u(.43,.711)+j*.476)
         let side=j%2===0?1:-1
         let origin=j<2?between(stem,tip,j?.18:.52):tip
         let length=size*u(.298,.593)*(j===m-1?.38:1)
         let end=offset(origin,dir,length,size*u(.069,.324)+(j===m-1?.196*size:0))
         end.lerp(origin,1.-this.edge(p,end,size*.235))
         let elbow=offset(between(origin,end,.57),dir-.96*side,size*.068,-size*.043)
         this.wood([[origin,size*.024],[elbow,size*.014],[end,.006]],'pine',5)
         let glow=.067*f+u(-.074,.09)
         let spread=u(.484,.849)*size
         // One skirt, two smaller uneven pads, all centred on the real twig.
         this.pad(end,dir+1.48*side,u(.306,.88),spread*1.77,spread*1.09,2,2,glow-.062,3,.051,u(-.196,.138))
         let needle=u(0,pi*2)
         for(let h=0;h<3;h++){
           let b=needle+h*2.4
           let scale=u(.618,.917)
           let flare=spread*scale
           let point=offset(end,b,spread*u(.065,.251),spread*(.092+.068*h))
           let slope=u(.044,.759)
           this.pad(point,b,slope,flare,flare*u(.875,1.239),2,2,glow+.084*h-.036,3,.063,u(-.091,.112),1)
           if(j%2||h!==1){
             let q=offset(point,b,flare*.174,flare*.084)
             this.bunches.push([end,q,b,flare,glow])
           }
         }
       }
    }
 }
 // Sinuous willow limbs lean out over water. Drooping tips are attached at
 // their upper edge, so wind can travel down the hanging stems.
 willow(p,r,a){
   let u=this.r,h=u(2.24,2.75)*r
   const root=offset(p,a+1.52,r*.096,.091*h),foot=offset(p,a+.47,r*.331,.24*h),twist=offset(p,a-.27,r*.49,h*.386),neck=offset(p,a-.32,r*.745,.53*h)
   this.wood([[p,r*.182],[root,r*.139],[foot,r*.121],[twist,r*.101],[neck,r*.082],[offset(neck,a,r*.39,.22*h),r*.026]],'willow',10)
   for(let j=0;j<11;j++){
     let angle=a+j*2.399963+u(-.41,.41)
     let start=j%4===0?foot:j%3===0?neck:twist
     const end=offset(neck,angle,u(.56,1.46)*r,h*u(.09,.51))
     const elbow=offset(between(start,end,.52),angle+1.57,u(-.27,.36)*r,u(.06,.19)*h)
     const mid=offset(between(elbow,end,.67),angle-.53,.13*r,.28*r)
     this.wood([[start,r*u(.041,.069)],[offset(between(start,elbow,.48),angle-.68,r*.135,r*.089),r*.046],[elbow,r*.034],[mid,r*.019],[end,.013]],'willow',8)
     for(let k=0;k<4;k++){
       let b=angle+k*2.399
       let q=offset(end,b,u(.021,.36)*r,u(-.03,.24)*r)
       this.pad(q,b,u(.35,1.25),r*u(.76,1.28),r*u(.56,.75),k%4,1,u(-.048,.046),5,.086,u(-.21,.16))
     }
     for(let k=0;k<8;k++){
       let b=angle+u(-1.71,1.71)
       let q=offset(end,b,r*u(.137,.6),u(-.06,.08)*r)
       const len=min(q.y-p.y-.23,r*u(.61,1.46)),w=r*u(.327,.821)
       const c=offset(q,b,.06*r,-.426*len)
       this.pad(c,b,u(.032,.314),w*.876,len*(k%3===1?.817:.943),0,2,u(-.137,.043),5,.129,u(-.152,.18),4)
       this.tendrils.push([end,q,b,len,p.y,k])
     }
   }
 }
 // Angled leaders, visible forks and discontinuities around each crown.
 deciduous(p,r,a,type){
   const u=this.r,apple=type==='apple',light=type==='birch'
   let h=r*(apple?u(1.59,2.02):light?u(2.26,2.82):u(1.71,2.39))
   let b=r*(apple?u(.273,.516):light?u(.098,.203):u(.19,.48))
   const knee=offset(p,a-.47,b*.79,h*.286),hinge=offset(p,a+.68,b*.71,h*.515)
   const top=offset(p,a-.27,b*1.66,h)
   let width=r*(light?.067:apple?.116:.104)
   const leader=this.wood([[p,width*(light?1.466:1.21)],[offset(p,a-.72,.109*r,.232*r),width*.945],[knee,width*.84],[hinge,width*.681],[offset(between(hinge,top,.55),a-.2,r*.19,.07),width*.39],[top,.022]],type,9)
   let number=apple?11:8
   const dye=species[type]
   for(let j=0;j<number;j++){
     const t=j/(number-1),angle=a+j*2.39996+u(-.25,.25)
     const index=t<.1?2:t<.43?2+t*2.12:3+t*1.1
     const start=leader.getPoint(index/5)
     const rad=(1.-pow2(t)*.68)*r*u(.67,1.18)*(light?.82:1.)
     const end=offset(hinge,angle,rad,max(.12*h,h*(.26+t*.29+u(-.11,.084))))
     const elbow=offset(between(start,end,.51),angle-1.5,u(-.349,.321)*r*(light?.628:.872),u(-.17,.04)*h)
     elbow.y=max(elbow.y,start.y+(end.y-start.y)*(light?.381:.252))
     const bend=offset(between(elbow,end,.664),angle,u(.04,.16)*r,light?.004*h:.013*h)
     const hinge2=offset(between(start,elbow,.46),angle+.52,r*.051,r*(light?.003:.043))
     this.wood([[start,width*.544],[hinge2,width*.414],[elbow,width*.32],[bend,width*.17],[end,.014]],type,7)
     let sign=j%2?1:-1
     let side=offset(end,angle+sign*1.64,u(.24,.55)*r,-r*u(.091,.36))
     this.wood([[elbow,width*.26],[offset(between(bend,side,.543),angle,-.126*r,0),width*.133],[side,.01]],type,5)
     if(light){
       this.festoons.push([end,angle,r],[side,angle+sign*.94,r*.921])
     }
     if(type==='elm'){
       this.elmEnds.push([end,angle,r,t,p.y],[side,angle+sign*1.22,r*.88,t-.16,p.y])
     }
     const size=r*(light?.64:type==='elm'?.659:.92)
     for(let k=0;k<7;k++){
       let v=angle+2.4*k
       let q=k<2?side:offset(end,v,u(.09,.52)*size,u(-.31,.24)*size)
       const w=u(.8,1.64)*size
       let flower=apple&&(k===6)
       let tile=flower?3:floor(u(0,4))
       if(!flower)this.pad(q,v,u(.05,1.38),w,w*u(.44,.92),tile,k<4?1:0,t*.099+u(-.115,.044),dye,.17,u(-.28,.26))
       if(apple&&k>1){
          const tip=offset(q,v,size*u(.18,.38),u(-.173,.124)*size)
          const sprig=u(.17,.39)*r
          this.pad(tip,v,u(.07,1.56),sprig,sprig*u(.66,1.06),3,2,.12,dye,.14,u(-.28,.26))
          if(k%2===0)this.pad(offset(tip,v+.3,.082*r,.117*r),v+1.68,u(.01,1.25),sprig*.91,sprig*.73,3,2,.093,dye,.13,u(-.22,.22))
          this.bloom.push([k<2?side:end,tip,v,r])
       }
       if(flower)this.flowers.push([q,v,w])
       if(k===0||k===3)this.stems.push([q,v,r*u(.094,.22),type])
     }
   }
 }
 plant(p,r,a,type){
   this.trees.push([p,r,a,type])
   this.r=rng((p.x*38492+p.z*53958)|0)
   this.beds.push([p,r,type])
   if(type==='cypress')this.spire(p,r,a)
   else if(type==='pine')this.pine(p,r,a)
   else if(type==='willow')this.willow(p,r,a)
   else this.deciduous(p,r,a,type)
   // Short buttresses between trunk and flower bed.
   for(let k=0;k<5;k++){
     const b=a+2.39996*k
     if(type==='birch'){
        this.wood([[offset(p,a,.042*r,.123*r),r*.044],[offset(p,b,.083*r,.081*r),r*.041],[offset(p,b+.158,.185*r,.041*r),r*.034],[offset(p,b+.209,.329*r,-.053),.015]],type,8)
     }else this.wood([[offset(p,a,.08*r,.303*r),r*.061],[offset(p,b,.16*r,.084*r),r*.063],[offset(p,b+.22,.361*r,-.051),.02]],type,5)
   }
 }
 shrub(p,r,kind){
   const u=this.r,a=u(0,6.28)
   let w=r*u(.83,1.24),h=r*u(.43,1.02)
   for(let k=0;k<11;k++){
     const b=a+2.39996*k
     let d=k===0?0:u(.16,.82)
     let q=offset(p,b,w*d,h*(1.-d*.69)*u(.39,.94)-.061)
     q.z+=(q.z-p.z)*sin(a)*.35
     let size=w*u(.72,1.48)
     let bloom=kind===6&&k>7
     this.pad(q,b,u(.06,1.377),size,size*u(.53,.98),bloom?3:floor(u(0,4)),bloom?2:k%3?1:0,u(-.093,.086)-.031*d,kind,.13,u(-.24,.24),1)
     if(k==4)this.stems.push([q,b,.18*r,'low'])
   }
 }
 geometry(){
   return this.geom({position:[this.p,3],normal:[this.normal,3],uv:[this.uv,2],ink:[this.c,4]},this.i)
 }
}
function pow2(t){return t*t}
