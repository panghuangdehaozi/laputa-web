import {rng} from '../../v2/造型.js'
import {spoke} from './地脉.js'
import {hoop,lathe,stone} from './铸件.js'
const {sin,cos,PI}=Math,tau=PI*2
const gold=0xd89c46,brass=0x97713a,leaf=0xe6cb83,stoneBlue=0x405c61
const aged=0x466f6b,bronze=0x5c573c,jade=0x43b5a6,white=0xf9dfaa

// A small sequence of reliefs cut into the lateral bays. Turn towards
// the open nave to follow the gold chevrons on the original paving.
export function alcove(parts,j,at){
 const {aged:q,gold:g,lamp:l,stone:b}=parts
 const R=rng(7821+97*j),theta=j*spoke
 const p=(x,h,d=0)=>at(x,h+10.81,267.56+d)
 const dial=(a,r,t)=>p(sin(a)*r,cos(a)*r,t)
 const stroke=(m,pts,c,w=.18,d=0)=>{
    const nodes=pts.map(([x,h])=>p(x,h,d))
    m.tube(nodes,[w,w],c,5,Math.max(pts.length*2,8),0,0)
 }
 const line=(a,b,c=gold,w=.11)=>g.beam(p(...a),p(...b),w,c,w,5)
 const form=(pts,c,o=0,m=g)=>{
    const k=m.point(p(...pts[0],o),c)
    for(let i=1;i<pts.length;i++){
       m.point(p(...pts[i],o+.019*sin(i)),c,.74+.32*sin(i*4)**2)
       if(i>1)m.faces.push(k,k+i,k+i-1)
    }
 }
 for(const [z,r,c] of [[-.39,7.97,stoneBlue],[-.19,7.18,brass],[-.06,6.89,0x264949]]){
    q.beam(p(0,0,z-.17),p(0,0,z),r,c,r-.12,40)
 }
 for(const [r,w,c] of [[7.79,.13,aged],[7.05,.1,gold],[6.41,.055,leaf]]){
    hoop(g,p(0,0,0),r,w,c,48,false,-theta)
 }
 for(let k=0;k<36;k++){
    const a=k*PI/18
    q.beam(dial(a,7.24,-.15),dial(a,7.64,-.15),k%3?.063:.131,k%3?bronze:leaf,.052,4)
    if(k%6===0)l.egg(dial(a,7.35,-.08),[.17,.17,.17],j<0?white:jade,k,0)
 }
 // Each image is legible from across the quay. Relief, suspended rings
 // and gem settings have independent depth at walking distance.
 if(j===-1){
    // Hull of the old city, before the terraces broke apart.
    const shell=[[0,-.96]]
    for(let i=0;i<=18;i++)shell.push([3.69*cos(i*PI/18),-1.01-2.77*sin(i*PI/18)])
    form(shell,brass)
    for(const r of [1.17,2.48,3.43]){
       const line=Array.from({length:9},(_,k)=>[r*cos(k*PI/8),-1.03-2.67*sin(k*PI/8)])
       stroke(g,line,leaf,.05,.11)
    }
    for(const [i,h] of [-.91,-.13,.65].entries()){
       const w=5.61-i*1.19
       form([[-w,h],[-w+.25,h+.61],[w-.25,h+.61],[w,h]],i===1?aged:gold)
       for(let n=0;n<=5;n++){
          const x=-w+.51+(w-.51)*.4*n
          line([x,h-.07,.1],[x,h+1.05,.1],leaf,.121)
       }
    }
    stroke(g,[[0,1.11],[-.39,2.6],[.19,3.72]],brass,.46)
    for(let i=-4;i<=4;i++){
       const t=1-Math.abs(i*.23)
       q.egg(p(.79*i,3.41+t*.91,.14),[1.2,.38+t*.56,.29],i%2?0x4d8464:0x6ca478,i,0)
    }
    for(const s of [-1,1]){
       stroke(l,[[s*4.23,-.64],[s*4.44,-1.79],[s*4.31,-3.22]],jade,.079,.17)
    }
 }else if(j===1){
    // A crystal in a cage of roots.
    const sides=[[0,4.33],[-2,.67],[-.01,-4.86],[2,.67]]
    for(let k=0;k<4;k++){
       form([[0,.15],sides[k],sides[(k+1)%4]],[0x54a69a,0x267580,0x338c9a,0x8dc6b7][k],.062,q)
       line([...sides[k],.17],[...sides[(k+1)%4],.17],leaf,.083)
    }
    for(const s of [-1,1])for(let i=0;i<3;i++){
       const u=1.52+.45*i
       stroke(g,[[.86*s,5.16],[3.96*s,4.01],[u*s,2.15],[5.05*s,-.11],
          [u*s,-.56],[3.47*s,-3.56],[.58*s,-4.98]],i===1?gold:brass,i===1?.154:.111,i*.083)
    }
    l.egg(p(0,.27,.26),[.46,.75,.43],0x73dfed,2,0)
 }else if(j===-2){
    for(let k=0;k<12;k++){
       const a=k*PI/6
       form([[-1.4,-.93],[sin(a-.15)*2.43-1.4,cos(a-.15)*2.43-.93],[sin(a)*3.91-1.4,cos(a)*3.91-.93],[sin(a+.15)*2.43-1.4,cos(a+.15)*2.43-.93]],k%2?brass:leaf)
    }
    g.beam(p(-1.4,-.93,-.05),p(-1.4,-.93,.11),2.16,gold,1.99,24)
    hoop(l,p(-1.4,-.93,.13),1.51,.071,white,25,false,-theta)
    const moon=Array.from({length:16},(_,i)=>[2.14+1.86*sin(1.27+i*.247),2.54+1.86*cos(1.27+i*.247)])
    stroke(g,moon,leaf,.39,.02)
 }else if(j===2){
    // Terraced aqueduct. One pier has fallen into the reeds below.
    for(let i=-1;i<=1;i++){
       stroke(g,Array.from({length:12},(_,k)=>[i*3.41+1.67*cos(PI*k/11),1.63*sin(PI*k/11)]),leaf,.194,.051)
    }
    for(const v of [-3,-1,1,3])line([1.7*v,.09],[1.7*v+(v===1?.79:0),-2.37],brass,.29)
    line([-5,2.17],[5,2.17],gold,.32)
    for(let i=0;i<3;i++){
       const w=4.6-i*.86
       stroke(i===1?l:q,Array.from({length:22},(_,j)=>[w*(j/10.5-1),-2.81-.72*i+.283*sin(j*1.19+i)]),jade,.118)
    }
    line([0,2.58],[0,4.76],gold,.21)
    form([[0,4.86],[2.43,4.03],[0,3.62]],0xab5442)
 }else if(j===-3){
    const cluster=[[-4,1.18],[-2.84,3.74],[-1.08,2.67],[1.68,4.14],[3.06,.69],[1.52,-.18],
       [4,-3.32],[.76,-2.88],[-1.67,-4.39],[-1.13,-1.43],[-4.34,-1.64],[-4,1.18]]
    for(let k=0;k<cluster.length-1;k++){
       const [x,h]=cluster[k],s=k%2?.177:.257
       line([x,h],cluster[k+1],brass,.057)
       l.egg(p(x,h,.13),[s,s,s],white,k,0)
       line([x-.49,h,.11],[x+.49,h,.11],leaf,.043)
       line([x,h-.65,.11],[x,h+.65,.11],leaf,.043)
    }
    for(let i=0;i<26;i++){
       const a=R(0,tau),r=R(1.8,6.19)
       q.egg(dial(a,r,.034),[.11,.11,.117],gold,i,0)
    }
 }else{
    // The last seed. One side open to the wind, bearing five leaves.
    stroke(g,[[0,-5.37],[-1.17,-1.23],[.42,2.28],[3.43,4.1]],gold,.26,.07)
    for(let i=0;i<5;i++){
       const s=i%2?1:-1,x=i*.28-.9,Y=-2.87+i*1.11
       const tip=[x+s*(3.81-.16*i),Y+2.81]
       form([[x,Y],[x+s*2.62,Y+.26],tip,[x+s*1.48,Y+1.96]],i%2?aged:0x69955a,.12,q)
       line([x,Y,.2],[...tip,.2],leaf,.075)
    }
 }
 // The shelves to either side hold armillary spheres and carved basins.
 for(const s of [-1,1]){
    const loc=(u,h,d=0)=>at(15*s+u,3+h,271+d)
    const k=(j*2+s+8)%4
    const base=loc(0,0)
    stone(q,base,5.47,.4,4.01,stoneBlue,-theta)
    if(k===1){
       lathe(q,base,[[.37,1.67],[.72,1.48],[.86,.96],[1.69,.42],[2.15,.82]],bronze,12)
       const centre=loc(0,4.48)
       for(let n=0;n<4;n++){
          const A=theta+.88*n,R=2.73-n*.27
          hoop(g,centre,R,.093,n===1?leaf:brass,27,n===3,-A)
       }
       g.egg(centre,[.93,.93,.93],gold,s,1)
       l.egg(loc(-1.65,5.91),[.31,.31,.31],j<0?white:jade,2,0)
    }else{
       lathe(q,base,[[.35,1.52],[.87,1.23],[1.37,.86],[1.42,1.12],[2.1,1.99],[2.43,2.08],[2.51,1.83],[1.76,.34],[1.65,0]],bronze,15)
       lathe(g,base,[[2.26,2.04],[2.31,2.139],[2.46,2.13],[2.48,2.04]],gold,15)
       for(let i=0;i<12;i++){
          const a=R(0,tau),r=R(.17,1.32)
          b.egg(loc(r*cos(a),2.13+R(.14,.57),r*sin(a)),[.55,R(.46,1.23),.39],i%4?0x749068:0xe1bf7b,i,0)
       }
    }
 }
 // The point of each kite faces the treasury. These are part of the
 // pavement and need no extra interface or interaction.
 const s=Math.sign(j)
 for(const u of [-7.46,.21,7.82]){
    const a=at(u,.047,280.8),B=at(u+s*1.43,.047,281.74),C=at(u+s*.92,.047,280.8),D=at(u+s*1.43,.047,279.86)
    const i=g.point(a,gold)
    g.point(B,brass);g.point(C,leaf);g.point(D,gold)
    g.faces.push(i,i+1,i+2,i,i+2,i+3)
    l.beam(at(u-.46*s,.037,280.8),a,.073,jade,.073,6)
 }
}
