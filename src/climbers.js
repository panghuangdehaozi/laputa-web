import * as T from 'three'
const {PI,cos,sin,min,max,floor}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const radial=(a,d=1,y=0)=>V(d*sin(a),y,d*cos(a))
const up=V(0,1,0)
export const arcades=[[-13.981,21.196,-.8917,4],[31.235,12.875,-.904,4],[-26.518,-4.913,.7867,4],[4.665,-29.73,.198,5]]
export function climbers({frame,shrines},grove,shoots){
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
 function flower(p,size,a){
    let prev=p,turn=u(-2,2)
    for(let i=1;i<=15;i++){
       const t=i/15,pt=p.clone().add(radial(a,.079*size*t,-t*size))
       cord(prev,pt,.0064)
       for(let j=0;j<(t>.86?2:4);j++){
          const b=turn+i*2.4+j*1.57
          const s=(.187-.105*t)*size*u(.677,1.097)
          let axis=radial(b,s,-s*u(.63,1.69))
          let span=radial(b+PI/2,s*.713,u(-.41,.33)*s)
          shoots.blade(pt,axis,span,1.013-t*.71+u(-.13,.083),.41,8,.33*t)
          if(j===1)shoots.blade(pt,axis.clone().multiplyScalar(.583),span.clone().negate(),.705,.46,9,.26*t)
       }
       prev=pt
    }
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
 for(let [i,[x,z,a,n]] of arcades.entries()){
    const f=frame(V(x,30.12,z),a)
    const sign=i===3?1:-1
    for(let j=0;j<n+1;j++){
       let dx=(j-n*.5)*4.18
       if((j+i)%3===0||j===n){
         const b=j===0?.159:j===n?-.159:0
         twist(f,dx+b,0,.01,sign*u(5.77,8.88),a,u(1.65,3.74),t=>.493+.061*cos(t*6.1))
       }
       if(j>0&&(j+i)%2!==0)drape(f,a,dx-u(.167,1.09),6.436,.817,u(1.28,2.811),u(1.36,3.38),i%2===0)
    }
    drape((x,y,z)=>f(-x,y,-z),a+PI,u(-3.1,2.956),6.421,.831,u(1.4,3.12),u(2.3,3.6),i===0)
 }
 for(let [i,[x,z,a,s]] of shrines.entries()){
    let local=frame(V(x,30.08,z),a)
    const f=(x,y,z)=>local(x*s,y*s,z*s)
    let side=i===0?-1:1
    drape(f,a,side*5.56,7.359,9.157,i===1?1.759:2.843,2.19,i===0,s)
    drape(f,a,-side*6.047,7.319,9.118,1.243,1.316,false,s)
    const root=(t)=>.478+.136*Math.max(0,1-4*t)-.118*t+.188*Math.max(0,t*8-7)
    twist(f,side*5.63,8,1.12,side*9.33,a,5.576,root,s)
    for(let b of [1,-1])drape((x,y,z)=>f(b*z,y,-b*x),a+b*PI/2,u(-3.36,3.29),8.809,6.979,u(2.63,4.319),u(2.138,4.19),i===1&&b===1,s)
 }
}
