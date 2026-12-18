// Aligned with the six incoming streets and the five raised channels.
// The footpath follows the curve below the head-gates. Round watch platforms
// are open at the mouths of the lower streets and the two ring branches.
const {sin,cos,PI:pi,abs,max,min,hypot}=Math
export const circuit=137
export const lipRadius=circuit+5.37
export function outpost(i,env){
 const {box,beam,frame,face,polar,lathe,ring,disk,solid,watchLight,vines,trails,leaf}=env
 let seed=(913*381+i*51924)>>>0
 const u=(a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
 const a=i*pi/6,p=polar(circuit,a,4)
 const sink=i===1?34.6:i===11?27.3:u(26.7,33.1)
 const R=i%2===1?5.524:5.044
 const base=0xe6c79b,cap=0xf7deb6,grey=0xb6a37e
 const at=(r,b,y)=>polar(r,b,y).add(p)
 const f=frame(p,a)
 lathe(p,[[0,-sink-1.06,.53],[R*.717,-sink-.921,.528],[R*.838,-sink-.383,.668],[R*.946,-sink,.783],[R*.978,-sink+1.08,.817],[R*.976,-4.82,.97],[R,-.545],[R-.138,-.23]],base,0,30)
 lathe(p,[[R*.917,-sink-.044,.74],[R*.983,-sink+.006,.839],[R*1.032,-sink+.77,.857],[R*1.036,-sink+1.03],[R*.941,-sink+1.13]],grey,1,30)
 lathe(p,[[R*.936,-1.659,.573],[R*1.01,-1.513,.78],[R*1.039,-.97,.878],[R*1.061,-.917,.917],[R*1.061,-.39],[R*1.089,-.33],[R*1.089,-.032],[R*1.044,.039]],cap,1,30)
 disk(at(0,0,.036),R*1.07,0xeed5af,1,30)
 for(let k of [.59,.751,.953])ring(at(0,0,.034),k*R,k<.9?.077:.27,.019,k<.9?0xaa8e63:0xd1bd92,1,36)
 for(let j=0;j<15;j++){
    const b=a+2*pi*(j+.5)/15
    // Reliefs below the ring, where they will not be buried in a bridge.
    const clear=cos(b-a)>.52||abs(sin(b-a))>.382&&abs(cos(b-a))>.637
    if(clear){
       const foot=u(-3.967,-3.107),offset=.973*R+.082
       watchLight({p:at(offset,b,foot),a:b,w:u(.429,.637),h:u(.94,1.423),frame,face,box,polar})
       if(j%2===1)watchLight({p:at(.973*R,b,-sink*.716),a:b,w:.358,h:1.04,frame,face,box,polar})
    }
    if(u()<.522){
       const end=u(2.11,6.33)
       box(at(R*.99,b,-sink+end/2),.746,end,.43,base,b,0)
       box(at(R*.99,b,-sink+end-.19),.81,.55,.566,cap,b,1)
    }
    const reach=at(R*1.018,b,-1.442)
    box(reach,.403,.827,.451,0xb39878,b)
    box(at(R*1.031,b,-1.171),.562,.412,.493,cap,b,1)
 }
 const openings=[{b:a+pi/2+pi/24,w:2.18},{b:a-pi/2-pi/24,w:2.18}]
 if(i%2===1)openings.push({b:a+pi,w:i===11?2.27:2.896})
 if(i===3||i===8||i===10)openings.push({b:a,w:2.11})
 if(i===11)openings.push({b:a+pi/2,w:2.42})
 for(let j=0;j<28;j++){
    const b=a+j*pi/14
    if(openings.some(t=>cos(t.b-b)>0&&abs(sin(t.b-b))*R<t.w+.351))continue
    let h=u()<.106?.221:u(.665,.856),r=R*.991
    box(at(r,b,.034+h*.5),R*.232,h,.643,base,b)
    box(at(r,b,.048+h),R*.226,.121,.742,cap,b,1)
    solid(at(r,b,0),R*.22,.619,h+.106,b)
    if(h>.416&&(j+i)%3){
       let t=(j+i)%2?.17:.099
       box(at(r,b,h+.066+t),.682,t*2,.571,cap,b,1)
    }
 }
 for(let j=0;j<8;j++){
    const b=a+u(-1.241,1.242)
    let breadth=u(1.55,4.21),h=u(2.786,8.61)
    if(i===3||i===8||i===10)if(abs(sin(b-a))<.491)continue
    trails.push([at(R*1.087+.056,b,.235),b,breadth,h,R*1.071])
    leaf(at(R*1.071,b,.094),breadth*.65,.725,u(.448,.896),b)
 }
 // Bronze stays and the broken, root-bound stone hanging below them.
 for(let j=0;j<8;j++){
    let b=a+j*pi/4+.05
    const root=at(R*u(.217,.63),b,-sink-.81)
    let h=u(1.68,4.54)
    if(i===1||i===11)h*=1.34
    let upper=root.clone(),tip=at(R*u(.187,.7),b+.257,-sink-h)
    beam(upper,tip,.374,.313,0x8e7455,4)
    if(j%3===0)box(at(.519*R,b,-sink-.928),.817,u(.835,2.53),1.573,base,b)
    const path=[]
    for(let l=0;l<=12;l++){
       let t=l/12
       let q=upper.clone().lerp(tip,t)
       q.x+=.316*sin(4.741*t+b);q.z+=.412*cos(5.11*t+b)
       q.y-=t*t*h*.799
       path.push(q)
    }
    vines.push({pts:path,r:u(.108,.244)})
 }
}
export function conduit(env,f,a,len,N,w,h,wet){
 const {box,beam,lathe,trails,leaf,vines}=env
 const span=len/N,base=0xe1bd89
 // The pillars grow wider downwards, with a stirrup where the two stages meet.
 for(let i=1;i<N;i++){
   const along=span*i
   const R=min(1.523,.095*span)
   const x=f(0,-h-.972,along)
   if(R>.784)lathe(x,[[.13,-1.386,.571],[R*.634,-.581,.686],[R*1.38,-.222,.847],[R*1.476,.281,.911],[R,1.119],[R,.051*h+1.463]],base,0,14)
   box(f(0,-h+1.49,along),w*.827,3.83,1.872*R,base,a)
   box(f(0,-h+3.411,along),w*.893,.34,2.12*R,0xeed3ac,a,1)
   for(let sign of [-1,1]){
     const side=a+sign*pi*.5
     const b=w*.391*sign
     let height=h*.473
     box(f(b,-.167-height*.5,along),.318,height,1.04*R,base,a)
     box(f(b,-.556,along),.497,.379,1.253*R,0xfbe6bb,a,1)
     if(i%2===1||wet){
        box(f(b,-height,along),.521,.297,1.272*R,0xe6c78e,a,1)
        box(f(b,-height+.7,along),.388,.635,.331,0x947847,a,4)
     }
     if((i+(sign>0?1:0))%2===0){
       trails.push([f(b+sign*.277,-.471,along),side,1.16+R*1.21,3.94+.313*height])
       leaf(f(b+sign*.254,-.477,along),1.045*R,.741,.717,side)
     }
   }
 }
 // Lead crowns over the joins in the balustrade and stone spouts.
 for(let j=1;j<N;j++)for(let sign of [-1,1]){
   let z=j*span,x=sign*(w/2-.222)
   box(f(x,.426,z),.679,.838,.787,base,a,1)
   box(f(x,.854,z),.714,.147,.873,0xf7dfb6,a,1)
 }
}

// Where the ring has parted the top courses overhang the fallen arch.
// Each string has its own fracture. Pins and surviving roots cross the gaps.
export function fracture(env,id,a,sign,reach,n){
 const {polar,bridge,frame,box,beam,lathe,path,solid,trails,vines,leaf}=env
 let seed=id*85963
 const u=(a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
 const b=a+sign*pi*13/24
 const p=polar(circuit,a,4),o=frame(p,b),q=o(0,0,reach),f=frame(q,b)
 const H=id===11?22.62:26.33
 bridge(p,q,n,H,4.67)
 const c=0xe8c899,trim=0xf4dbb4,old=0xb99669,lead=0x6f5031
 // Buttress, cutwater and two fractured corbels
 lathe(f(0,-H+.16,-.164),[[0,-3.861,.51],[.574,-3.136,.687],[1.89,-1.47,.675],[2.226,-1.19,.857],[2.236,-.657,.944],[1.921,.233],[1.832,3.111]],old,0,13)
 box(f(0,-H*.5,-.143),3.63,H-.355,1.707,c,b)
 box(f(0,-H+3.5,-.15),3.896,.411,2.069,trim,b,1)
 box(f(0,-H+1.821,-.078),3.67,2.69,1.978,c,b)
 box(f(0,-5.776,-.073),3.988,.511,2.181,trim,b,1)
 for(let s of [-1,1]){
    box(f(s*1.779,-3.128,-.172),.431,5.197,1.178,c,b)
    box(f(s*1.773,-.993,-.238),.532,.546,1.35,trim,b,1)
    box(f(s*2.041,.476,-.241),.681,.909,.816,c,b,1)
    box(f(s*2.041,.924,-.241),.737,.147,.827,trim,b,1)
 }
 const l=id===1?5.23:6.9
 let reveal=1
 for(let j=0;j<9;j++){
    let v=(j+1)/9
    reveal=.627+(l-.82)*(1-Math.sqrt(1-v*v))
    const y=-5.724+(j+.5)*.576
    const count=j%2===0?3:4
    let span=3.6/count
    for(let i=0;i<count;i++){
       let x=(i+.5)*span-1.8,z=max(.8,reveal*u(.823,1.169))
       box(f(x,y,z*.5-.167),span+.013,.594,z+.066,j===8?trim:c,b+u(-.027,.027),j===8?1:0,u(.777,1.043))
       if((i+j)%3===1&&j>1){
          beam(f(x,y-.135,z-.47),f(x+u(-.375,.37),y+u(-.625,.21),z+u(.41,1.499)),.139,.164,lead,4)
       }
    }
 }
 const split=id===1?[.142,.92,.741,-.241,-.74]:[-.842,-.321,.714,.142,1.03]
 for(let j=0;j<split.length;j++){
    let x=(j-2)*.926,z=l+split[j]
    box(f(x,-.352,z*.5),.932,.697,z,trim,b,1)
    if(j===0||j===4){
      let x0=x*1.137
      let r=z-u(.4,3.4)
      box(f(x0,.22,r*.5),.485,.517,r,c,b)
      box(f(x0,.506,r*.41),.573,.142,r*.838,trim,b,1)
      solid(f(x0,-.01,r/2),.49,r,.691,b)
      for(let k=0;k<7;k++){
        const off=u(r-.3,z-.21)
        box(f(x+u(-.216,.163),.089,off),u(.132,.477),u(.238,.467),u(.237,.622),u()>.52?old:c,b+u(-.82,.831))
      }
    }
    const w=l+split[j]
    path(f(x,-.004,(w-.286)*.5),1.249,w-.283,b)
    if(j===2||j===3)beam(f(x,-.371,w-.76),f(x+u(-.317,.617),u(-1.171,-.73),w+u(1.31,2.53)),.157,.179,lead,4)
 }
 // A few lively strands of Virginia creeper grow over the last firm stones.
 for(let s of [-1,1]){
    const side=b+s*pi/2
    for(let j=0;j<4;j++){
       let z=u(-reach+5.25,-1.02)
       trails.push([f(2.373*s,.573,z),side,u(1.243,3.53),u(3.3,8.7)])
       leaf(f(2.366*s,.583,z),u(.82,2.231),.877,.847,side)
    }
    trails.push([f(s*2.093,-.19,.463),side,2.712,u(6.313,11.38)])
    for(let i=0;i<3;i++){
      const start=i===0?0:u(-reach*.65,-4),end=i===0?l*.38:u(-2,0)
      const sag=u(3.46,10.2),pts=[]
      for(let k=0;k<=17;k++){
        const v=k/17
        pts.push(f(s*(1.781+.56*sin(v*pi)+.181*sin(v*6.42)), -1.312-(1.-4*(v-.5)**2)*sag, start+v*(end-start)+.3*sin(3*v)))
      }
      vines.push({pts,r:u(.071,.141)})
    }
 }
 for(let i=0;i<6;i++){
    let x=u(-1.65,1.65),h=u(1.25,6.11),pts=[]
    for(let j=0;j<=9;j++){
       const t=j/9
       pts.push(f(x+.38*sin(t*4+x),-H-1.-h*t,.287+.63*cos(t*5)+t*.21))
    }
    vines.push({pts,r:u(.111,.171)})
 }
}
