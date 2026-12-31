import {polar,TAU,PI,rng,D,cos,sin,v} from './造型.js'
import {courts} from './廊院.js'
import {colored} from './彩绘.js'
const {min,max,floor}=Math
const V=v,radial=(a,d=1,y=0)=>polar(d,a,y),up=v(0,1,0)

// The old garden's flowering racemes follow real bent axes on each of
// the surviving colonnades. The widths here are for the terrace scale.
export function garlands(root,S){
 const B=colored('racemes','古廊 · 盘藤与初夏的紫藤花')
 const R=rng(916334)
 let fine=true
 const bloomRand=rng(3826733)
 const scale=(c,k)=>c.map(x=>x*k)
 const shoots={
    blade(p,axis,width,dye,bias,code,k){
       const n=axis.clone().cross(width).normalize()
       if(n.y<0)n.negate()
       n.lerp(up,.287).normalize()
       const q=p.clone().add(axis)
       if(code===3){
          const ink=[.101,.069,.031]
          B.face('twigs',[p.clone().sub(width),p.clone().add(width),q.clone().add(width),q.clone().sub(width)],ink,null,n)
          return
       }
       const h=R(.74,1.28),x=max(.14,dye)
       const tone=[.172*x,.084+.423*x,.031+.067*x]
       const dark=scale(tone,h*.642),lit=scale(tone,h*1.173)
       const mid=p.clone().lerp(q,.446)
       q.addScaledVector(up,-.12*axis.length())
       const lip=width.clone().multiplyScalar(.816)
       const right=mid.clone().add(lip),left=mid.clone().sub(lip)
       if(fine){
          const ridge=width.length()*.227
          const across=width.clone().normalize()
          const spine=mid.clone().addScaledVector(n,ridge)
          const j=B.vert('frond',spine,n,lit)
          for(let [dx,t,k] of [[0,0,.49],[.731,.176,.744],[.878,.498,.962],[.55,.798,1.073],[0,1.014,1.32],[-.473,.698,.967],[-.818,.357,.979],[-.54,.114,.618]]){
             const os=p.clone().lerp(q,t).addScaledVector(width,dx)
             os.addScaledVector(n,ridge*(.88*sin(t*PI)-Math.abs(dx)-t*t*.41))
             B.vert('frond',os,n.clone().addScaledVector(across,dx*.61),scale(tone,k*h))
          }
          for(let k=0;k<8;k++)B.tri('frond',j,j+k+1,j+1+(k+1)%8)
       }else{
          mid.addScaledVector(n,.29*width.length())
          const apex=q.clone().lerp(mid,.14)
          const j=B.vert('frond',p,n,dark)
          B.vert('frond',right,n.clone().addScaledVector(lip,.97),tone)
          B.vert('frond',apex,n,lit)
          B.vert('frond',left,n.clone().addScaledVector(lip,-.72),tone)
          B.vert('frond',mid,n,lit)
          B.tri('frond',j,j+1,j+4);B.tri('frond',j+1,j+2,j+4)
          B.tri('frond',j+2,j+3,j+4);B.tri('frond',j+3,j,j+4)
       }
    },
    sprout(p,n,h,dye){
       S.frond('racemes',p,n,h,Math.atan2(n.x,n.z)+R(-.67,.67),.822+dye,0x87b341)
    }
 }
 const grove={
   layer(p,a,b,w,h,k,id,light){
      const X=polar(w,a+PI/2,.016)
      const Y=polar(-sin(b)*h,a,cos(b)*h)
      const N=polar(cos(b),a,sin(b))
      S.patch('racemes','sprigs',k,p,X,Y,N,w*.283,0xb0da76,1.071+light,2,1,R()<.5)
   }
 }
 let seed=1349633
 const u=(a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
 function cord(p,q,r){
   let dir=q.clone().sub(p),w=dir.clone().cross(up)
   if(w.lengthSq()<1e-6)w.set(1,0,0)
   w.normalize().multiplyScalar(r)
   shoots.blade(p,dir,w,.21,.51,3,.13)
   shoots.blade(p,dir,dir.clone().cross(w).normalize().multiplyScalar(r),.284,.62,3,.13)
 }
 // A raceme is a drooping axis covered with florets which open in order,
 // from wide and pale at the top to closed, darker buds at the tip.
 // A curved banner, two darker folded wings and a small light keel.
 // All florets open away from the stem, even when viewed from the ground.
 function floret(p,yaw,s,open,lum,hue){
    const down=v(0,-1,0),out=radial(yaw),x=radial(yaw+PI/2)
    const dd=bloomRand(.372,.526)+.191*(1.-open)
    const tilt=bloomRand(-.383,.383)
    const pt=(u,h,w)=>p.clone().addScaledVector(x,u*s).addScaledVector(out,w*s).addScaledVector(down,s*(h+tilt*u+dd*w))
    const half=.31+open*.37,crown=bloomRand(.62,1.026)
    const c=[.491+.129*hue,.246+.13*hue,.827+.115*hue]
    const violet=scale(c,lum*.657),lilac=scale(c,lum*1.001)
    const rim=scale([.896,.71+.139*hue,.993],lum*(.706+.237*open))
    const n=out.clone().lerp(down,.21).normalize()
    const j=B.vert('pollen',pt(0,.09,.816),n,[.917*lum,.759*lum,.722*lum])
    for(let [u,h,w,col] of [[0,0,0,violet],[1.037,-.23,.72,lilac],[.839,-.598,1.02,rim],[.29,-.693,1.073,rim],[0,-.54,1.027,lilac],[-.369,-.663,1.043,rim],[-.899,-.533,.983,rim],[-.97,-.113,.719,lilac]]){
       B.vert('pollen',pt(u*half,h*crown*open,w),out.clone().addScaledVector(x,u*.416).addScaledVector(up,h*.81),col)
    }
    for(let k=0;k<8;k++)B.tri('pollen',j,j+1+(k+1)%8,j+k+1)
    const low=pt(0,.663,1.009),apex=pt(0,.249,1.192),shade=pt(0,.424,.803)
    for(let dir of [-1,1]){
       const o=dir*half,mid=pt(.859*o,.347,.948)
       const b=B.vert('pollen',mid,n.clone().addScaledVector(x,dir*.36),lilac)
       for(let [q,rgb] of [[p,violet],[pt(.763*o,.013,.783),lilac],[pt(.711*o,.082,1.04),rim],[apex,rim],[pt(.417*o,.528,1.201),lilac],[pt(.349*o,.662,1.071),lilac],[low,violet],[shade,violet]]){
          B.vert('pollen',q,n.clone().addScaledVector(x,.31*dir),rgb)
       }
       for(let k=0;k<8;k++)B.tri('pollen',b,b+k+1,b+1+(k+1)%8)
    }
    if(open>.65){
       B.face('pollen',[pt(-.196,-.059,.941),pt(.003,-.297,1.094),pt(.213,-.064,.949),apex],
          [[.984,.871,.922],[.983,.934,.844],[.948,.907,.821],[.875,.651,.336]],null,n)
    }
 }
 function flower(p,size,a){
    let prev=p,turn=u(-2,2)
    let hue=bloomRand(-.422,1.203),gain=bloomRand(.859,1.111),phase=bloomRand(0,TAU)
    const arc=bloomRand(-.114,.129)
    for(let i=1;i<=15;i++){
       const t=i/15,pt=p.clone().add(radial(a,.079*size*t,-t*size))
       pt.addScaledVector(radial(a+PI/2),size*(sin(phase+t*4.1)*.031*t+t*arc))
       cord(prev,pt,.0046)
       for(let j=0;j<(t>.86?2:4);j++){
          const b=turn+i*2.399+j*PI*.5+bloomRand(-.271,.235)
          const s=(.18-.113*t)*size*u(.677,1.097)
          const droop=u(.794,1.139),fan=u(-.172,.215)
          const lum=(1.05-t*.46+u(-.079,.066))*gain*R(.926,1.073)
          const openness=j===1?R(.87,1.):.967
          floret(pt,b+fan,s*droop,(1.-.86*t*t)*openness,lum,hue)
       }
       prev=pt
    }
    B.finishPiece()
 }
 function fork(p,a,r,dye){
   const b=a+u(-.47,.47),tip=p.clone().add(radial(b,r*u(.455,.839),r*u(-.67,.384)))
   let prev=p
   for(let i=1;i<=4;i++){
     const t=i/4
     let point=p.clone().lerp(tip,t);point.y+=sin(PI*t)*r*.116
     cord(prev,point,r*.021)
     for(let sign of [-1,1]){
       let k=b+sign*u(.47,1.45),w=r*u(.34,.73)*(1.24-t*.41)
       let axis=radial(k,w,w*u(-1.21,.459))
       let width=radial(k+PI*.5,w*u(.321,.482),w*u(-.22,.29))
       shoots.blade(point,axis,width,dye+.119*t+u(-.201,.086),.49,10,.273)
     }
     prev=point
   }
   B.finishPiece()
 }
 function drape(f,a,x,y,z,length,width,flowering,s=1){
    const base=f(x,y,z)
    for(let k=0;k<floor(width*5.49);k++){
       const h=u(-.52,.52),pos=f(x+h*width,y+u(-.01,.14),z+u(-.28,.023))
       const r=u(.356,.741)*s*(1.09-.69*Math.abs(h))
       grove.layer(pos,a+u(-1.09,1.),u(.113,1.15),r*1.598,r,u(0,1)>.5?1:2,1,u(-.126,.051),7,.113,u(-.23,.2),2)
       shoots.sprout(pos,up,r*.529,u(.26,.57))
       fork(pos,a,r*.615,u(.27,.609))
    }
    const N=floor(4+width*3.241)
    let longest=floor(u(1,N-1))
    for(let j=0;j<N;j++){
       let dx=(j/(N-1)-.5)*width
       let curl=u(-.189,.176),bow=u(.033,.139),phase=u(0,6.28)
       let low=length*(j===longest?1:u(.293,.917))*(1.-.331*Math.abs(dx/width))
       let count=max(6,floor(low*s*6.395))
       let pt=f(x+dx,y-.02,z-.27),tone=u(.193,.491)
       const full=flowering&&u()<.634
       let prev=pt
       for(let k=0;k<=count;k++){
          const t=k/count,sag=.071*sin(phase+6.091*t)+curl*t
          let q=f(x+dx+sag,y-t*low,z+bow*sin(PI*t)+.119)
          cord(prev,q,(.017-.009*t)*s)
          const branch=a+(k%2===0?1:-1)*u(.671,1.294)
          if(k<3||k%2===0||u()<.468)fork(q,branch,s*u(.159,.413)*(1.-.467*t),tone+.183*t)
          if(full&&k===floor(count*.6))flower(q.clone().add(radial(a,.023)),s*u(.333,.74),branch)
          prev=q
       }
       if(full&&u()<.638)flower(prev,s*u(.213,.656),a)
    }
 }
 function twist(f,x,z,y,turn,axis,rise,radius,s=1){
    let q=f(x,y,z)
    let init=u(.417,2.481)
    for(let i=0;i<=54;i++){
       let t=i/54,h=t*rise,a=init+t*turn+.247*sin(9.*t+seed*.000000001)
       let r=radius(t)+.037
       const p=f(x+sin(a)*r,y+h,z+cos(a)*r)
       cord(q,p,(.052-.033*t)*s)
       if(i>0&&u()<.884)fork(p,a+axis+u(-.612,1.076),u(.148,.346)*s,.336+.211*t)
       if(i%6===0)shoots.sprout(p,radial(axis+a),s*u(.156,.341),u(.24,.649))
       q=p
    }
 }

 for(const [id,[r,az,y,H,arc,posts]] of courts.entries()){
   for(const [i,f] of posts.entries()){
      if(id===1&&i===3||f<.14)continue
      const theta=D*az+arc*i,base=polar(r,theta,y)
      const frame=(x,h,z)=>base.clone().add(polar(x,theta+PI/2,h)).add(polar(z,theta,0))
      if((i+id)%2===0||f<.9){
         const level=H*f
         twist(frame,0,0,.387,(i%2?1:-1)*R(4.04,8.81),theta,level-.422,t=>.343-.042*t,.54)
      }
      if(f===1&&posts[i+1]===1){
         const f1=(x,h,z)=>polar(r+z,theta+x/r,y+h)
         const w=arc*r
         const mid=R(.298,.714)*w
         drape(f1,theta+arc*.5,mid,H+.726,.501,R(.424,1.867),w*R(.464,.916),i!==2,.593)
      }
      B.finishPiece()
   }
 }
 fine=false
 return {fork,flower,finish(){B.commit(root)}}
}
