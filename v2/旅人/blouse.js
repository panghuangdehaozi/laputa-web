import {neckline,cordPath} from './collar.js'
import {both,lerp,bell,smooth,tau,table,spline,offset,mirror,hz,skin,linen,leather,brass,gem} from './pattern.js'
const {sin,cos,PI,abs,hypot,max,min,sqrt}=Math
export function blouse(b){
 b.at('waist')
 const yellow=linen(0xf2c366),edge=0x9c5525
 const yoke=b.loft([
  [333.51,35.3,30,-.7],[338,38.52,31.94,-.61],[342,41.11,33.86,-.49],[346,44.12,35.86,-.23],
  [354,44.49,34.42,-1.65],[363,43.52,33.52,-1.08],[376,45.87,34.77,.74],[391,47.58,36.95,1.84],
  [404,48.91,35.8,1.36],[415,50.43,31,.53],[424,49.29,26.26,-.38],[430,44.28,24.03,-1.63],[435,31.63,21.44,-1.96],[438.5,24.31,19.42,-1.88]
 ],yellow,112,4,.966,([x,y,z],u)=>{
    let v=cos(u),a=abs(x),k=smooth(395,438.5,y)
    let y0=438.5-13.26*smooth(.12,.99,v)-13.44*smooth(.262,0,abs(sin(u)))*smooth(.36,.99,v)
        -9.11*smooth(-.32,-.981,v)
    let q=y-340-.44*(a-10)
    let w=1.25*bell(y-346,11)*sin(7*u+y*.146)+.67*bell(y-350,39)*sin(9*u-y*.04)
         +smooth(-.18,.78,v)*(-1.92*bell(q,2.27)+1.77*bell(q-5,4.2)-1.16*bell(y-368-.117*a,3.6))
         +smooth(-.34,-.93,v)*(-1.54*bell(y-344+.34*x,4.43))
         +1.17*bell(y-395,25)*sin(6*u+.02*y)
    // Round the cloth inwards slightly underneath the pendant.
    let dip=(y0-438.5)*k
    w-=0.958*bell(y+dip-390.26,13.56)*bell(x,10.85)*smooth(.62,.98,v)
    // Pull the blouse under the sash before letting it blouse out.
    // Both circumferences overlap in height, including the back gathering.
    const tucked=1.-smooth(338.86,345.13,y)
    w=w*(1.-.91*tucked)-3.91*tucked
    return [x+w*sin(u)*smooth(437,427,y),y+dip,z+w*v*smooth(436,427,y)+(.418-.81*smooth(-.24,-.782,v))*max(-dip,0)]
 })
 const opening=u=>yoke(u,438.5)
 const surface=neckline(b,false,opening,112)
 b.contour(b.edge(opening,0,tau,112),1.24,0x763e1f)
 b.stroke(b.edge(u=>offset(opening(u),.69*sin(u),-.39,.68*cos(u)),0,tau,112),.98,linen(0xffdf84))
 for(let s of both){
   let f=(a,y,d=.34)=>offset(yoke(s*a,y),s*d*sin(a),0,d*cos(a))
   b.cut([f(.11,340),f(.29,344.7),f(.5,349.8),f(.62,355.2)],.54,edge)
   b.cut([f(.77,342),f(.88,350.1),f(.92,355.4)],.42,0xba7031)
   b.cut([f(2.94,340),f(2.63,345.58),f(2.41,351.92)],.54,edge)
   b.cut([f(1.51,350),f(1.48,367),f(1.56,392)],.49,0x99502a)
   b.cut([f(.49,370.81),f(.58,372.23),f(.627,373.7)],.146,0xe5a454)
 }
 sash(b);pendant(b,surface)
}
function sash(b){
 b.at('hips')
 b.bend('waist',(x,y,z)=>smooth(315,340,y),()=>{
   let wrap=(u,v)=>{
      let y=lerp(317.19,340.23,v)+1.137*cos(2*u-.3)*cos(PI*v)-.963*cos(u)*sin(u+.9)
      let f=cos(u)
      let a=.896*sin(PI*(v*3.17+sin(u-.4)*1.04))+.34*cos(5.37*PI*v+u)
      let width=40.41-.706*v-1.016*sin(PI*v)
      return [(width+a)*sin(u),y,(34.86-1.46*v+a)*f-.37]
   }
   b.patch(35,104,(u,v)=>wrap(u*tau,v),linen(0x774637))
   for(let l of [0,1])b.contour(b.edge(u=>wrap(u,l),0,tau,112),.892,0x4c2d25)
   for(let [i,path] of [[0,[.123,.43,-.107]],[1,[.252,.694,.189]],[2,[.586,.874,-.081]]]){
     let layer=(u,v)=>{
        let t=lerp(path[0],path[1],v)+path[2]*sin(u*2+i*.713-.449)+.03*sin(u*3-.9)
        let [x,y,z]=wrap(u,t),r=.311+.697*sin(PI*v)+.119*i
        return [x+sin(u)*r,y,z+cos(u)*r]
     }
     b.patch(9,114,(u,v)=>layer(u*tau-PI,v),linen([0x7a4c39,0x804b36,0x764531][i]))
     b.contour(b.edge(a=>layer(a,.006),0,tau,118),.463,0x4e2c21,{steps:174,n:9})
     b.contour(b.edge(a=>layer(a,.97),0,tau,118),.323,0x995f44,{steps:174,n:9})
   }
 })
}
function pendant(b,surface){
 b.at('waist')
 let cord=leather(0x593123)
 for(let s of both){
   let p=cordPath(surface,s)
   b.stroke(p,1.218,cord,{steps:145,n:21})
   b.stroke(p.map(([x,y,z])=>[x+.28*s,y+.89,z+.81]),.284,leather(0xb27a47),{steps:106,n:6})
 }
 const [,claspY,claspZ]=cordPath(surface,1)[0]
 b.rod([-2.07,claspY,claspZ],[2.07,claspY,claspZ],1.38,leather(0x734332),1.411,22)
 for(let s of both)b.ring([s*1.81,claspY,claspZ],1.433,1.433,.274,brass(0xbb8a4b),[0,PI*.5,0],20,7)
 const socket=[0,399.86,41.676]
 // The fixed ferrule receives both cords. The smaller bail passes through
 // it at a right angle, and turns with the weight of the stone.
 b.place(socket,null,()=>{
   b.ring([0,-1,0],2.036,2.464,.672,brass(0xd7ad54),null,86,22)
   b.pad(0,.628,-.147,1.932,1.359,1.687,brass(0xb18d59),.642,null,44)
   for(let y of [.102,1.128])b.ring([0,y,-.14],1.853,1.611,.183,brass(0xecbd67),[PI/2,0,0],64,12)
 })
 b.bone('stone','waist',...socket)
 b.place(socket,null,()=>{
   b.ring([0,-3.918,0],2.142,2.443,.613,brass(0xc5a570),[0,PI/2,0],84,21)
   const drop=[[-22.27,.005,.005],[-22.22,.95,.685],[-21.93,2.535,1.676],
     [-21.33,4.146,2.517],[-20.26,5.552,3.284],[-18.63,6.594,3.924],
     [-16.81,7.034,4.397],[-15.64,7.076,4.48],[-14.03,6.924,4.462],
     [-11.9,6.272,4.091],[-10.28,5.55,3.801],[-8.36,4.404,3.33],
     [-6.36,3.04,2.403],[-4.829,1.74,1.41],[-4.32,.719,.71],[-4.19,.002,.002]]
   b.loft(drop,gem(0x138be5),132,6)
   b.ring([0,-4.946,0],1.614,1.407,.291,brass(0xceaa68),[PI/2,0,0],64,15)
   // Recess a tapered thread in the curved face. Evaluate its elevation on
   // the same section spline as the stone. A cap at each end prevents a
   // flat cut when viewed close up or across the jewel.
   const inside=(x,y,d=0)=>{
      const [,a,v]=table(drop,y)
      return [x,y,v*sqrt(max(0,1-(x/a)**2))+d]
   }
   const silver=hz(0x93eafa,6)
   const stroke=[[-.317,-9.12],[-1.753,-10.981],[-2.934,-13.087],[-3.19,-14.565],
     [-2.814,-15.987],[-1.707,-17.096],[-.032,-17.486],[1.723,-17.068],
     [2.775,-16.044],[3.083,-14.571],[2.599,-13.061],[1.424,-11.515],[.91,-10.995]]
   const radius=t=>.193+.232*bell(t-.391,.461)+.116*bell(t-.087,.182)-.071*smooth(.879,1,t)
   const at=t=>inside(...spline(stroke,t),-.042)
   b.stroke(b.edge(at,0,1,94),radius,silver,{n:21,steps:163,depth:.848})
   for(let a of [0,1])b.bead(at(a),radius(a)*.932,silver,20,13)
   b.ball(...inside(.022,-13.926,-.023),1.162,1.369,.27,hz(0xc0fbfc,6),null,45,26)
   b.ball(...inside(-3.338,-10.193,-.029),.529,1.24,.392,hz(0xecffff,6),[.172,-.531,-.542],44,26)
   b.ball(...inside(2.917,-10.363,-.07),.426,.584,.227,silver,[0,.34,-.258],30,22)
 })
}
