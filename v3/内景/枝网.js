import {batch,mesh,cos,sin,PI,v,easeRoots} from './造型.js'
import {crystal as gem} from '../中轴.js'
import {rng} from '../../v2/造型.js'

// Link actual knots on the collar. The paths wind over different faces,
// not a single plane through the opening. Coordinates are stone-local.
export function weave(group,kit,heart){
 const b=batch({bark:true}),R=rng(438265),knot=rng(29470)
 const anchor=(i,y)=>{
   const a=heart.lines[i].find(p=>Math.abs(p[1]-gem.y-y)<.001)
   return [a[0]-gem.x,y,a[2]-gem.z]
 }
 const woods=[0x6c663d,0x867c53,0x655339,0x6b6842,0x88805b,0x645c44]
 const wood=()=>woods[Math.floor(R(0,woods.length))]
 const c=cos(heart.crystal.rotation.y),s=sin(heart.crystal.rotation.y)
 // The two front half-planes of the octahedron in horizontal section.
 function clearance([x,y,z],w){
   const h=gem.r*(1-Math.abs(y)*2/gem.h)+w*2.12+.5
   const face=Math.min((h-(c+s)*x)/(c-s),(h+(c-s)*x)/(c+s))
   return [x,y,Math.max(z,face)]
 }
 const start=[
  [.86,[anchor(12,16),[-2.6,13.4,7.1],[-3.5,10.1,6.2],[-7.2,7.1,8.3],[-7.9,2.2,10.4],[-9.1,.1,10.3],[-6.7,-3.3,9.7],[-6.9,-7.3,8.8],[-4.7,-11.3,6.8],[-.7,-14.1,5.6],anchor(0,-22)]],
  [.63,[anchor(2,21),[6.3,15.6,5],[3.2,10.8,4.8],[4.7,8.2,6.8],[3.8,5.8,8.3],[6.6,2.2,9.8],[6.3,-1.7,9.3],[8.2,-5,8.7],anchor(0,-10)]],
  [.57,[anchor(1,16),[2,14.3,6.8],[.8,11.1,6.8],[-1.8,10,8.5],[-5.42,7.13,10.58],[-8.19,5.99,11.9],[-10.34,3.48,10.56],anchor(12,0)]],
  [.56,[anchor(12,9),[-7.1,3.9,6.6],[-8.5,1.6,6.3],[-8.2,-.7,7.3],[-5.7,-4.5,7.7],[-3.9,-9.8,9],[-2.1,-11.2,8.4],[1.2,-12.2,8.6],anchor(1,-16)]],
  [.97,[anchor(0,9),[8.7,6,11],[10.1,2.6,10.7],[9.1,-1.6,11.2],[5.9,-4.7,12.4],[5.7,-6.9,12.6],[2.4,-10.9,10.4],[1.7,-15.7,8.7],anchor(0,-22)]],
  [.45,[anchor(11,-16),[-3.8,-14.2,7.2],[-2.1,-11.218,8.8],[2.2,-9.842,9.7],[3.9,-5,10.3],[7.3,-2.6,10.1],[10.7,-3.2,9.3],anchor(0,0)]],
  [.32,[anchor(0,16),[3.9,11.7,11],[3.3,8.3,10],[1.4,6.6,11.3],[-.7,5.1,11.7],[-3.4,5.5,11],[-5.1,2.4,10.1],[-7.6,1,9.3],[-10,1.5,8.4],anchor(11,0)]],
  [.43,[anchor(12,-10),[-8.1,-10.1,10.2],[-4.4,-11,11.7],[-1,-13.7,10.8],[1.4,-13.3,10.3],[3.1,-11.6,12.7],anchor(0,-10)]],
  [.26,[anchor(1,9),[6.3,10.4,10.5],[1,9.5,10],[-2,6.1,8.3],[-2.8,3.1,9],[-5.7,-.1,10.2],[-7.7,-3.2,10.3],[-13,-5.2,12],anchor(12,-10)]]
 ]
 function limb(pts,w,n,detail,jitter=0){
   const route=[],radii=[]
   const phase=knot(0,PI*2)
   for(let i=0;i<pts.length;i++){
     const t=i/(pts.length-1)
     // A feeding root swells at its parent, then narrows between
     // joints. Adjacent strands should not all have the same waist.
     const taper=Array.isArray(w)?w[i]:w*(1.11-.54*t+.157*sin(i*.91+phase)+R(-.081,.091))
     const p=pts[i]
     if(i&&jitter){
       const q=pts[i-1]
       route.push(clearance(q.map((x,k)=>x*.52+p[k]*.48+R(-jitter,jitter)),taper))
       radii.push((taper+radii.at(-1))*knot(.401,.516))
     }
     route.push(clearance(p,taper))
     radii.push(taper)
   }
   const sweep=n<7?route:easeRoots(route,jitter?.463:.31).map((p,i)=>clearance(p,radii[i]))
   b.tube(sweep,radii,wood(),n>=8?n+2:n,sweep.length*(detail+(jitter?3:0)),R(0,8),.094,true)
   return sweep
 }
 // Leave the upper third partially hidden even from the south. These
 // forks grow along the face and catch light through the gaps below.
 start.push(
   [.48,[anchor(2,16),[5.9,12.4,7.1],[2.5,10.9,8.3],[1.65,7.6,8.9],[2.9,6.2,10],[2.6,3.9,11.2],[5.4,2,11.6],[7.7,-.5,11.6],anchor(0,0)]],
   [.29,[anchor(12,21),[-4.64,14.61,7.33],[-2.71,10.93,8.7],[2.17,8.78,10.43],[4.1,4,10.8],[6,2.3,11.6],[6.8,-3.9,12.1],anchor(0,-10)]],
   [.21,[anchor(12,0),[-9.1,1.791,12],[-4.1,.371,13.5],[-2.25,.082,13.7],[1.7,.8,12.4],[4.2,3,11],[5.1,5,10.7],anchor(0,9)]]
 )
 for(const [i,[w,guide]] of start.entries()){
   const line=limb(guide,w,10,4,.29)
   // Smaller branches share a short stretch of their parent, then part
   // at an elbow. Some rejoin it, others taper to a crooked end.
   for(let j=0;j<3;j++){
     const side=j%2===0?1:-1,phase=R(0,PI*2)
     const r=w*R(.19,.43),pts=[line[0]],ws=[r]
     for(let k=1;k<line.length-1;k++){
       const [x,y,z]=line[k],a=.67*k+phase,d=w*(1.1+.65*sin(a))
       pts.push([x+side*d+.32*sin(2*a),y+.44*sin(a),z+d*.59*cos(a)])
       ws.push(r*R(.65,1.17))
     }
     const a=j?knot(0,.31):0,h=j===1?.94:knot(.56,1)
     const low=Math.floor(a*pts.length),high=Math.min(pts.length,Math.ceil(h*pts.length))
     const section=pts.slice(low,high),sizes=ws.slice(low,high)
     section[0]=line[low]
     for(let k=0;k<sizes.length;k++)sizes[k]*=1.18-.92*k/sizes.length
     limb([...section,line[high]],[...sizes,.032],6,3)
   }
   for(let j=0;j<7;j++){
     const k=Math.floor(R(1,line.length-3)),tip=line[k],sgn=R(0,1)>.5?1:-1
     const angle=R(0,6),reach=R(2,6),dx=R(-2.5,2.5)+(tip[0]<0?-1:1)
     const next=line[k+1][1]*sgn<line[k-1][1]*sgn?line[k+1]:line[k-1]
     const twig=[next,tip],width=[w*.13,w*.332]
     const twist=knot(.62,1.41),drop=knot(.03,.45)
     for(let f=1;f<=6;f++){
       const u=f/6
       twig.push([tip[0]+dx*u+.53*sin(angle+f*twist),tip[1]+sgn*u*reach-drop*u*u,tip[2]+.56*u+.55*sin(f*.79+i)])
       width.push(w*(.302-.29*u)*(1+.146*cos(f*twist+angle)))
     }
     const arm=limb(twig,width,6,3)
     const q=arm[4]
     limb([arm[3],q,[q[0]-.3*dx,q[1]+sgn*.42,q[2]+.25],[q[0]-.51*dx,q[1]+sgn*1.8,q[2]+.45]],[.05,.077,.045,.006],5,3)
   }
 }
 // Loose branches in front of the older uprights break their repeated
 // outline. Keep the centre clear enough for parallax through the gaps.
 for(const sgn of [-1,1])for(let i=0;i<19;i++){
   const t=R(0,1),a=R(0,6),u=sgn<0?12:0
   const p=[anchor(i%3===1?u:u+(sgn<0?-1:1),i%4===1?27:21)]
   for(let k=1;k<=9;k++){
      const h=19-3.85*k
      p.push([sgn*(6+10*t+1.95*sin(.89*k+a)+R(-.9,.9)),h+R(-1.1,1),10+5*t+2*sin(a+k*.53)])
   }
   p.push(anchor(u,-22))
   for(let j=1;j<=5;j++){
      const twist=a+j*.87,fall=(1-j/6)**2
      p[j][0]+=(p[0][0]-p[j][0])*.69*fall+sgn*1.63*sin(twist)
      p[j][2]+=(p[0][2]-p[j][2])*.81*fall+.98*cos(twist)
   }
   limb(p,R(.052,.254),7,3,.299)
 }
 // A crooked fork comes towards the viewer from the right shoulder.
 // Its side branches wind back into the larger knots.
 const fork=limb([anchor(0,9),[7.1,7.2,10],[4,4.1,12.1],[3.55,2.2,12.6],
   [2.15,.45,13.7],[2.78,-1.76,13.4],[1.37,-3.35,12.51],[2.71,-6.2,12.33],
   [5.28,-7.6,12.68],anchor(0,-10)],[.22,.44,.49,.34,.37,.29,.25,.17,.15,.05],8,4,.22)
 for(const [q,x,y,z] of [[5,5.5,2,12],[8,4.37,-2.1,12.55],[12,3.1,-5.2,12.11]]){
   limb([fork[q-1],fork[q],[x-.67,y+.18,z+.23],[x,y,z],[x+.25,y+1.24,z-.2],
     [x+1.88,y+2.94,z-.7]],[.07,.16,.09,.074,.044,.011],6,3,.12)
 }
 // A live bough pulls tight over the lower face. Its fork crosses the
 // light at a second depth, so the shape of the opening changes on approach.
 const clasp=limb([anchor(12,-16),[-8.1,-10.6,9.5],[-6,-7.1,11.2],
   [-5.7,-4.8,12.8],[-3.1,-3.5,13.35],[-2.4,-1.57,13.78],
   [.34,-.96,14.7],[2.07,1.52,13.6],[2.02,3.22,12.1],[5.3,5.1,11.82],
   [6.4,9.5,9.6],anchor(0,16)],[.89,.68,.75,.68,.55,.61,.46,.38,.32,.33,.18,.12],10,5,.26)
 limb([clasp[7],clasp[8],[-3,-2.5,14.13],[-4.3,-.56,13.45],[-3.4,2.35,13.8],
   [-3.7,3.63,12.2],[-2.12,4.79,10.86],[-1.7,8.55,9],anchor(12,16)],
   [.14,.39,.37,.25,.22,.18,.16,.11,.05],7,4,.29)
 limb([clasp[4],clasp[5],[-3.68,-6.4,11.7],[-1.2,-7.3,11.83],[.51,-6.5,12.2],
   [2.12,-6.26,11.9],[4.7,-3.61,11.8],[7,-3.7,10.3],anchor(0,0)],
   [.18,.38,.35,.34,.26,.19,.16,.09,.04],8,4,.26)
 for(const [index,sign] of [[4,1],[7,-1],[10,1],[13,-1]]){
   const [x,y,z]=clasp[index]
   limb([clasp[index-1],clasp[index],[x+.8*sign,y-1.2,z+.4],[x+2*sign,y-1.9,z],
     [x+1.8*sign,y-3.5,z-.14],[x+3.4*sign,y-5.1,z-.75]],[.08,.19,.115,.085,.06,.008],6,4,.2)
 }
 const o=mesh(group,b.geometry(),kit.wood,false)
 o.name='晶体周围的交错枝杈'
 return o
}
