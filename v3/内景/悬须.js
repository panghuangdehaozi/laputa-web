import * as T from 'three'
import {v,batch,mesh,PI,cos,sin,tau,easeRoots} from './造型.js'
import {sanctum,coreLevel,crystal} from '../中轴.js'
import {rng} from '../../v2/造型.js'

// Secondary growth follows the primary collar into the chamber. All
// offsets are local to the stone. Smaller forks take their start from
// a sampled parent, including those that creep across the stone deck.
export function runners(group,kit,primary){
 const R=rng(61213),b=batch({bark:true}),moss=batch(),shadow=batch()
 const {deck}=sanctum,side=coreLevel.r
 const cap=coreLevel.ceiling-crystal.y,base=coreLevel.floor-crystal.y
 const pick=a=>a[Math.floor(R(0,a.length))]
 const tie=(p,h)=>{
   let best,dist=Infinity
   for(const line of primary){
      const knot=line.reduce((a,b)=>Math.abs(a[1]-crystal.y-h)<Math.abs(b[1]-crystal.y-h)?a:b)
      const [x,y,z]=knot,d=(x-p[0])**2+(z-p[2])**2
      if(d<dist){best=[x,y-crystal.y,z];dist=d}
   }
   return best
 }
 const colors=[0x544938,0x433f31,0x534c32,0x6c6344,0x84744a,0x59523c,0x514c3e]
 function shade(x,z,d){
   const n=12
   for(let j=0;j<=n;j++){
     for(const k of [.13,1]){
       const a=j*tau/n
       shadow.point([x+d*k*cos(a),deck+.032,z+d*k*sin(a)],0xffffff,1-k)
     }
     if(j)shadow.strip(2,false)
   }
 }
 function trail(path,widths,n,seed,atFloor=false,curtain=false){
   const hue=pick(colors),phase=R(0,tau)
   const N=path.length
   b.tube(path,widths,hue,n,(curtain?8:n<8?3:5)*N,seed,.105,curtain)
   const companions=n<8?0:Math.max(...widths)>1?3:1
   for(let i=0;i<companions;i++){
     const width=R(.095,.34)
     const branches=path.map(([x,y,z],k)=>{
       const a=phase+i*2+k*.62+1.21*sin(.92*k+seed)
       const r=widths[k]*(.86+R(-.11,.41))
       return [x+cos(a)*r,y+(atFloor?.38:.91)*r*sin(a+.74),z+sin(a)*r]
     })
     b.tube(curtain?easeRoots(branches,.24):branches,widths.map(t=>t*width),pick(colors),
       curtain?6:5,(curtain?6:3)*N,seed+i,.092,curtain)
   }
   if(!atFloor)return
   for(let i=1;i<N;i++){
     const a=v(...path[i-1]),c=v(...path[i])
     const count=1+Math.floor(a.distanceTo(c)/.48)
     for(let f=0;f<count;f++){
       const t=f/count,p=a.clone().lerp(c,t),w=T.MathUtils.lerp(widths[i-1],widths[i],t)
       if(p.y-deck>w+.4||p.z<20||p.z>45||Math.abs(p.x)>13)continue
       if(w>.09&&f%3===0)shade(p.x,p.z,Math.max(.58,w*2.6))
       if(R(0,1)<.44||p.y+w*.45<deck)continue
       const X=p.x+w*R(-1.3,1.3),Z=p.z+w*R(-1.4,1.4)
       for(let j=0;j<R(4,14);j++){
         const len=R(.04,.23),a=R(0,tau)
         const x=X+R(-.29,.29),z=Z+R(-.23,.23)
         moss.point([x,deck+.021,z],0x183233)
         moss.point([x+len*.36*cos(a),deck+.052,z+len*.36*sin(a)],0x3f5846)
         moss.point([x+len*.74*sin(a),deck+.043+len,z+len*.74*cos(a)],pick([0x9ba15a,0x80985a,0x65733b]))
         const k=moss.faces.length
         moss.faces.push(k,k+1,k+2)
       }
     }
   }
 }
 function hang([x,y,z],h,w,i){
   const p=[],weights=[],phase=R(0,tau)
   for(let j=0;j<=10;j++){
     const k=j/10,m=w*R(.86,1.34)*(1-k*.83)
     p.push([x+m*sin(j*.91+phase)+k*sin(i)*.6,y-h*k,z+m*.72*cos(j+phase)])
     weights.push(j===10?.009:m)
   }
   trail(p,weights,5,i)
 }
 // The two largest curtains are uneven. Only the inner strands come
 // near the mouth of the fissure.
 for(const s of [-1,1]){
   const curtain=[]
   for(let j=0;j<13;j++){
     const t=(j+R(0,.8))/13
     const bias=R(-1.62,1.62),width=R(.46,1.48)+.67*t
     const pts=[
       [s*(5+12*t),28,10+t*13],[s*(6+23*t),21,11+t*9],
       [s*(6.9+24*t+bias),16,9+t*14],[s*(11+18*t),8,11+15*t],
       [s*(13.8+16*t),1,6+13*t],[s*(11+18*t),-8,10+9*t],
       [s*(7+17*t),-14,8+13*t],[s*(8+15*t),deck-2,10+12*t],
       [s*(13+17*t),-29,6+18*t],[s*(21+11*t),base,14*t-9]
     ]
     for(const q of pts){
       q[0]+=R(-1.39,1.39)
       q[1]+=R(-.9,.9)
       q[2]+=R(-2.1,2.1)
     }
     pts.unshift(tie(pts[0],33))
     pts.push(tie(pts.at(-1),-43))
     // Lateral roots and aerial fibres must start inside the smoothed
     // parent, not where an old, sharp control point used to be.
     const spine=easeRoots(easeRoots(pts,.51),.39)
     curtain.push(spine)
     trail(spine,spine.map((_,k)=>width*R(.61,1.16)*(k===0||k===spine.length-1?.25:1)),11,j+9*s,false,true)
     for(let k=0;k<3;k++)hang(spine[Math.floor(R(1,6))],R(2.4,16),R(.07,.35),k+j)
   }
   // Lateral roots from the shoulders find the paved platform.
   for(let j=0;j<8;j++){
     const t=j/8,w=R(.59,1.86),X=s*(7+5*t)
     const pts=[
       [s*(14+6*t),-6,10+t*6],[s*(13+4*t),-11,17+t*3],
       [X*1.27,-16,17+t*5],[X,deck+.02,22+t*4],[X*.81,deck+.19,26+t*3],
       [X*.94,deck-.01,32+t*6],[X*1.13,deck+.02,38+t*4],[X*.7,deck+.01,45+t*1.6]
     ]
     for(const q of pts){
       q[0]+=R(-1.51,1.51);q[2]+=R(-1.11,1.11)
       if(s===1&&q[2]>27)q[0]=Math.max(q[0],8.78)
     }
     const parent=curtain[j+2]
     pts[0]=parent[5]
     pts[1]=parent[6]
     pts.unshift(parent[4])
     trail(pts,[.1,.43,.83,.91,.68,.49,.38,.18,.015].map(k=>k*w),10,j,true)
     pts.shift()
     for(let f=0;f<4;f++){
       const k=3+Math.floor(R(0,4)),[x,y,z]=pts[k]
       const dx=R(1.1,3.9),dz=R(2,6)
       const arm=[[x,y,z]],ws=[w*.18]
       for(let u=1;u<=7;u++){
          const a=u/7,min=s===1&&z>26?7.52:3.26
          arm.push([s*Math.max(min,Math.abs(x)-dx*a+R(-.5,.5)),deck+R(.04,.14),z+a*dz])
          ws.push(.014+w*(1-a)*.184)
       }
       trail(arm,ws,6,f,true)
     }
   }
 }
 // Feeder roots step over the console's foot and reach just past the
 // right corner. They use the same rotated local frame as the engraving.
 const {x:bx,z:bz,angle:turn}=sanctum.console
 const edge=(u,h,d)=>[bx+u*cos(turn)+d*sin(turn),deck+h,bz+d*cos(turn)-u*sin(turn)]
 for(let j=0;j<6;j++){
   const k=j*.064,s=R(.67,1.18)
   const foot=[edge(7.1+k,.32,-2.95),edge(4.9,.27,-1+j*.27),
     edge(3.02,.14,.42+k),edge(2.52,.18,1.23+k),edge(2.22,.37,1.55+k*.34),
     edge(2.04,.56,1.37+k),edge(1.78,.81,1.15+k),edge(1.63,1.07+k,1.12+k*.48),
     edge(1.72,1.65+2*k,.54+k),edge(1.72,2.24+.49*j,.21-k)]
   trail(foot,[.21,.19,.12,.105,.08,.073,.06,.05,.041,.005].map(r=>r*s),7,31+j,true)
   const creep=[foot[4],edge(1.93,.45,1.59+k),edge(1.46,.30,1.71+k),
      edge(.91,.21,1.79+k),edge(.34,.081,1.88+1.9*k),edge(-.68+7*k,.04,2.42+k)]
   trail(creep,[.078,.062,.043,.038,.025,.003],6,90-j,true)
 }
 // One family follows a crack up the exposed corner and forks at the cap.
 // The middle stays free for the raised writing and the player's hand.
 const twig=rng(7613)
 for(const s of [1,-1]){
    const x=s*1.69
    const trace=(u,y,d)=>edge(x+s*u,y,d)
    for(let i=0;i<(s===1?6:3);i++){
       const d=twig(-.13,.112),h=twig(.72,1.14)
       const line=[
          trace(1.67,.028,1.86+i*.19),trace(.98,.115,1.33),trace(.68,.35,1.5),
          trace(.12,.71,1.21),trace(-.16,h,1.18),trace(d-.22,1.38,1.16),
          trace(d,2.08,.97),trace(.037,2.98,1.04),trace(.063,3.55,.77+d),
          trace(.01,4.49,1.05+d),trace(-.21,4.73,1.07),trace(-.64,4.71,.75),
          trace(-1.43,4.702,-.38)]
       for(const [j,p] of line.entries()){
          p[0]+=twig(-.06,.068);p[2]+=twig(-.07,.076)
          if(j%3===1&&j<10)p[1]+=twig(-.12,.23)
       }
       const n=i===0?line.length:twig(0,1)<.45?11:7
       const q=twig(.053,.109)
       b.tube(line.slice(0,n),line.slice(0,n).map((_,j)=>q*(1-j/(n-.84))),i%2?0x80744a:0x526334,6,5*n,i,.119)
       const w=line[5]
       b.tube([w,trace(-.31,1.25,1.17),trace(-.36,.99,1.2),trace(-.77,.86,1.13)],
          [.027,.018,.013,.004],0x776d3e,5,14,i)
    }
 }
 // Main tributaries run over some of the piers, others have bare stone.
 for(const j of [1,3,4,7,10,11,16,18,21,23]){
   const a=j*tau/24+.02
   const pos=(d,h,u)=>[d*sin(a)+u*cos(a),h,d*cos(a)-u*sin(a)]
   for(let q=0;q<(j%2===1?6:2);q++){
     const k=R(-4.5,4.5),t=R(.42,1.68),r=side-8
     const run=[pos(39,cap-6,k),pos(65,cap-1,k+R(-6,6)),pos(81,cap-2,k-2),
        pos(r,26,k+R(-6,6)),pos(r,15,k+3),pos(r-2,2,k),pos(r,-12,k+3),
        pos(r-3,-24,k-3),pos(78,base+3,k+6),pos(61,base,k)]
     run[0]=tie(run[0],33)
     trail(run,run.map((_,i)=>t*(1.26-i*.114)),9,q)
     for(let n=0;n<4;n++)hang(run[Math.floor(R(1,7))],R(3,14),R(.08,.32),j+n)
   }
 }
 // Vines cross one spandrel, leaving the opposite side in silhouette.
 for(const s of [-1,1]){
   for(let i=0;i<(s<0?9:3);i++){
     const y=deck+R(13.74,15.6),z=R(72.1,75.5)
     const p=[[s*(38+i),cap-1,z-9],[s*(7+i),14,z-2],[s*(1.5+.22*i),y+1,z],[s*4.7,y-2,z],
        [s*6.18,deck+8,z],[s*5.85,deck+3,z+.85],[s*5.46,deck+.04,z+2],[s*3.42,deck+.06,z+5]]
     for(const q of p)q[0]+=R(-.49,.49)
     trail(p,[.63,.51,.45,.43,.35,.29,.21,.015].map(k=>k*R(.38,1.09)),8,i)
     hang(p[2],R(1,3),R(.04,.15),i)
     hang(p[3],R(1,5),R(.05,.26),i+4)
   }
 }
 return attach(group,kit,{roots:b.geometry(),leaves:moss.geometry(),contact:shadow.geometry()})
}
export function attach(group,kit,g){
 const roots=mesh(group,g.roots,kit.wood,false)
 roots.name='附生根 · 壁龛、桥面与根帘'
 const leaves=mesh(group,g.leaves,kit.wood,false)
 leaves.name='石缝苔芽'
 const mat=new T.ShaderMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying float k;void main(){k=color.r;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying float k;void main(){gl_FragColor=vec4(.015,.028,.031,k*.57);}`})
 const contact=mesh(group,g.contact,mat,false)
 contact.name='贴地暗部'
 return {roots,leaves,contact}
}
