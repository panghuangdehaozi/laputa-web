import {neckline} from './collar.js'
import {bagPos,bagAngles,sling} from './sling.js'
import {V,both,lerp,clamp,bell,spow,smooth,tau,table,spline,offset,mirror,hz,ink,skin,linen,leather,brass} from './pattern.js'
const {sin,cos,PI,abs,hypot,max,min,sqrt,asin}=Math
const ivory=linen(0xf5edcf),buck=leather(0x77402b),brindle=linen(0x896046),seam=0x47241d,metal=brass(0xc69c63)
export function vest(b){
 // The satchel strap takes up slack across the left hip. Across the
 // opposite side the vent travels with the belt rather than the shoulder.
 const lower=(x,y)=>(.91-.81*smooth(3,49,x))*smooth(344,315,y)
 b.bend('hips',lower,()=>shirtPattern(b))
 b.bend('waist',x=>.17+.69*smooth(-7,46,x),()=>belt(b))
 b.bend('hips',lower,()=>waistcoat(b))
 satchel(b)
}
function shirtPattern(b){
 b.at('waist')
 const shirt=b.loft([[308,41,26],[315,47,31],[322,49.62,32.7],[332,50.4,32.84],[343,48.12,31.51],[360,48.42,32.22],
 [380,51.44,33.36],[402,54,33.29],[415,56.04,33],[430,53.67,28.34],[439,47.34,24.89],[446,31.81,21.78],[451,22.79,19.1]],ivory,84,4,.966,([x,y,z],a)=>{
   let l=bell(y-328,19)*(1.58*cos(a*11-.115*y)+1.15*cos(5*a+.13*y))
   let diag=y-331-.51*abs(x)
   l+=(-2.57*bell(diag,3.1)+2.11*bell(diag-6.22,4.77)-1.26*bell(y-329+.446*x,3.2))*smooth(.24,.91,cos(a))
   const slit=21.47*smooth(.262,.014,abs(sin(a)))*smooth(.68,.96,cos(a))*smooth(404,451,y)
   // Ease the seam allowance under the shoulder facing. The cloth on
   // the torso and the binding share this joint even with a raised elbow.
   const gather=2.17*bell(y-440.377,6.48)*smooth(28.91,40.27,abs(x))*(1-smooth(6.371,18.32,abs(z)))
   return [x+sin(a)*l-Math.sign(x)*gather,y-slit,z+cos(a)*l+.391*slit]
 })
 const opening=u=>shirt(u,451)
 neckline(b,true,opening,84)
 b.cut(b.edge(u=>offset(opening(u),0,.12,.063),-.361,.361,48),.38,0xad7551)
 const placket=y=>offset(shirt(.011*sin(y*.16),y),0,0,.48)
 b.cut(b.edge(placket,316,451,75),.67,0x8b623b)
 b.stroke(b.edge(y=>offset(placket(y),1.81,0,.21),316,450.85,74),.29,linen(0xe3c097))
 // The shirt forms two diagonal folds above the belt and another
 // below the open collar. Cover each crest with a narrow wash.
 for(let s of both)for(const [top,length,fall,dark] of [[422,.309,5.88,.291],[350,.36,6.1,.237],[332,.476,7.1,.365],[318,.311,3.47,.239]]){
   const crease=(t,dz)=>offset(shirt(s*(.045+t*length),top+t*fall+1.21*sin(t*PI)+s*1.66),0,0,dz)
   b.cut(b.edge(t=>crease(t,.21),0,1,18),dark,0x9f8062)
   b.stroke(b.edge(t=>offset(crease(t,.224),0,.79,0),0,1,23),t=>.753*sin(PI*t)**.762,hz(0xdbcdb2,5.18),{depth:.213})
 }
 for(let s of both){
   let lapel=(u,v)=>{
      let a=s*lerp(.038+.236*smooth(-.132,.962,v),PI,u)
      let t=23.89+1.64*sin(PI*v)-1.47*v
      return [(t+.87*cos(3*a))*sin(a),lerp(429+14*smooth(0,.34,u),454.4+6.78*u,v)-2.27*cos(a),(23.47+3.16*(1-v)-1.8*v)*cos(a)+.95]
   }
   b.patch(18,48,(u,v)=>lapel(s>0?u:1-u,v),ivory,false)
   b.patch(4,48,(u,v)=>{const [x,y,z]=lapel(s>0?u:1-u,1);return [x*(1.-.073*v),y-1.18*v,z*(1.-.077*v)]},linen(0xd7c4a9),false)
   b.contour(b.edge(u=>lapel(u,1),0,1,44),.73,0x805737)
   b.contour(b.edge(v=>lapel(0,v),0,1,17),.81,0x805737)
   if(s>0){
     b.cut(b.edge(u=>offset(lapel(u,.64),.118,.176,.68),.015,.102,18),.398,0x714639)
     for(let f of [-1,1])b.cut(b.edge(u=>offset(lapel(u,.639),.12,.171+f*.652,.63),.014,.103,18),.236,0xc39c71)
   }
   b.stroke(b.edge(v=>lapel(.02,v),.26,1,16),.36,linen(0xfffbdd))
   b.cut(b.edge(u=>offset(lapel(u,.386+.133*u),s*.47,.204,.38),.016,.395,25),.474,0xb68759)
   b.cut([shirt(.061*s,332),shirt(.16*s,336),shirt(.31*s,341),shirt(.53*s,346)],.53,0x96704a)
 }
 b.ball(-10.41,446.32,22.18,1.85,2.54,.95,metal,[.04,-.45,.23])
 b.ball(-10.41,446.32,22.95,1.054,1.403,.6,leather(0x805635))
}
function waistcoat(b){
 b.at('waist')
 const shape=[
   [298,63.69,37.57,33.89],[309,63.24,38.77,30.31],[328,59.79,37.43,26.5],[343,55.96,36.67,21.86],[357,54.81,35.8,19.58],[378,55.9,36.61,19.38],[395,56.98,37.83,17.37],
   [418,57.71,37.01,19.72],[431,57.37,33.51,22.63],[442,53.37,29.16,25.51],[447,45.43,26.33,24.03],[451,27.21,24.78,22.98]
 ]
 for(let s of both){
    // An open sleeveless vest. The front panel and back panel wrap onto
    // the shoulders, leaving the armscye completely free of torso geometry.
    const surface=(a,y,out=0)=>{
      let [,w,d]=table(shape,y)
      let force=2.28*bell(y-329,19)*cos(6*a-s*y*.106)+1.07*bell(y-353,56)*sin(8*a+.014*y)-.91*bell(y-384,24)*sin(6*a)
      // Creases fan up from the adjustment tab and sideways from the
      // pockets. Fade the relief at the edge of the open front panels.
      const rear=smooth(-.08,-.838,cos(a)),u=abs(sin(a))
      const waist=y-339.23-27.16*u-5.73*s*u*u
      const pocket=y-332.31+11.91*u+.97*s
      force+=rear*smooth(.141,.714,u)*(-2.01*bell(waist,3.72)+1.48*bell(waist-6.412,4.96)
          -1.28*bell(waist+10,3.78)+1.08*bell(waist-15.17,7.19))
      force+=(1-rear)*smooth(.533,.879,u)*(.911*bell(pocket-15,6.68)-1.111*bell(pocket-21,4.11))
      let x=(w+force+out)*sin(a),z=(d+force+out)*cos(a)
      let tip=smooth(430,451,y)*smooth(23,53,abs(x))
      // Flare the back hem over the belt. Keep the two front
      // panels gathered under the diagonal load of the leather strap.
      const tail=smooth(352,299,y)
      x+=1.82*rear*tail*sin(a)
      const flare=-1.532*tail*rear*(.22+.78*u)
         +3.131*tail*smooth(.46,.962,cos(a))*(s>0?.062:1.)
      return [s*(x-5.54*tip),y+smooth(320,297,y)*(-3.84+10.83*sin(a)**2-1.04*cos(a)+1.22*sin(3.85*a+s*.563)-.776)-6.88*tip,z+flare]
    }
    const start=y=>asin(clamp(table(shape,y)[3]/table(shape,y)[1]))
    const end=y=>PI-.142*smooth(321,299,y)
    // Cut the two panels on one closed curve. At both the armpit and
    // shoulder the arc crosses the side seam tangentially, with a single
    // continuous welt. Sample densely where the bias turns through the top.
    const pit=372,peak=447.61,high=418
    const hole=y=>{
       let v=clamp(y>high?(y-high)/(peak-high):(high-y)/(high-pit))
       return .661*sqrt(max(0,1-v*v))
    }
    const front=(u,y,d=0)=>surface(lerp(start(y),PI/2-hole(y),u),y,d)
    const back=(u,y,d=0)=>surface(lerp(PI/2+hole(y),end(y),u),y,d)
    const circle=t=>lerp(pit,peak,.5-.5*cos(PI*t))
    const level=t=>t<42?lerp(298,pit,t/42):t<=118?circle((t-42)/76):lerp(peak,451,(t-118)/10)
    for(let side of [front,back]){
       b.patch(128,44,(u,v,j)=>side(s>0?u:1-u,level(j)),brindle,false)
       for(let k of [298,451]){
          b.contour(b.edge(u=>side(u,k),0,1,48),.891,seam)
          b.stroke(b.edge(u=>side(u,k+(k===298?1.96:-1.96),.21),0,1,52),.297,linen(0xb77c54))
       }
    }
    const face=(t,d=0)=>{
       const v=t<=.5?t*2:2-t*2,y=circle(v)
       return (t<=.5?front:back)(t<=.5?1:0,y,d)
    }
    // Turn the lining back into the armhole. Its inner edge is set
    // below the shoulder seam, keeping the section dark under the lip.
    b.patch(5,152,(u,v)=>{
       const [x,y,z]=face(s>0?u:1-u,.13-v*2.17)
       return [x,y+v*(416-y)*.058,z*(1-v*.057)]
    },linen(0x6c402e))
    const welt=Array.from({length:152},(_,j)=>face(j/152,.521))
    b.stroke(welt,t=>1.089-.364*bell(t-.5,.119),ink(0x542b1d),{loop:true,steps:206,n:14})
    for(let side of [front,back])b.cut(b.edge(t=>{
       const y=circle(t),q=side===front?.97:.031
       return side(q,y,.463)
    },.092,.872,71),.296,0xb9855a)
    b.cut(b.edge(y=>front(1,y,.23),peak,451,13),.369,0x623827)
    b.contour(b.edge(y=>front(0,y),298,451,74),1.35,seam)
    b.stroke(b.edge(y=>front(.046,y,.21),302,448,60),.393,linen(0xc2835d))
    b.cut(b.edge(y=>back(1,y,.06),298,449,65),.71,0x6b3b25)
    b.cut(b.edge(y=>front(1,y,.02),307,371,30),.64,seam)
    b.cut(b.edge(t=>back(.124+t*.59,368.58-26.54*t+.81*s,.27),0,1,18),.51,0x592f22)
    b.cut(b.edge(t=>back(.181+t*.458,373-25.18*t,.21),0,1,14),.4,0x6e3925)
    for(const [start,span,h,dy] of [[.21,.43,320,7.71],[.33,.286,385,12.41]]){
       const at=t=>back(start+span*t,h+dy*t+.611*s+1.48*sin(3.61*t),.073)
       b.cut(b.edge(at,0,1,21),h===320?.365:.271,0x69412f)
    }
    for(let y of [334,363,390]){
       const p=front(.142,y,1.06)
       if(s===-1){
          b.place(p,[-.09,s*.57,.08],()=>{
            b.ball(0,0,0,3.36,4.31,1.67,buck)
            b.trim([0,0,1.03],2.64,3.56,.57,metal,.92)
            b.ball(0,0,1.68,1.96,2.69,.63,leather(0x9b6947))
            for(let k of [-1,1])b.bead([0,k,2.26],.52,ink(seam))
          })
       }else{
          b.contour([front(.056,y,1.06),front(.19,y,1.16)],.72,seam)
       }
    }
    for(let y of s===1?[332,391]:[332]){
       const rim=(u,v)=>front(y>370?lerp(.42,.976,u):lerp(.49,.92,u),y+(y>370?4.7:-6.18)*u+v*6.24,1.15+1.14*sin(PI*v))
       b.patch(5,24,(u,v)=>rim(s>0?u:1-u,v),linen(0x8f6247),false)
       for(let j of [0,1]){
          b.contour(b.edge(u=>rim(u,j),0,1,15),.62,seam)
          b.contour([rim(j,0),rim(j,.5),rim(j,1)],.61,seam)
       }
    }
    // Back adjustment tab.
    const tab=(u,v)=>surface(lerp(PI-.47,PI,u),338+v*9.1-1.65*u,1.74)
    b.patch(7,19,(u,v)=>tab(s>0?u:1-u,v),buck,false)
    for(let j of [0,1])b.contour(b.edge(u=>tab(u,j),0,1,19),.58,seam)
    b.ball(...tab(.064,.5),2.52,2.58,1.32,metal)
 }
 b.trim([0,340.52,-39.4],5.87,4.92,1.02,brass(0x87613b),.43)
}
function belt(b){
 b.at('hips')
 const strip=b.loft([[302,48,31.48],[303.13,51.88,34.41],[314,51.17,34],[317,48.36,32.1]],buck,76,3,.924)
 for(let j of [303.16,314]){
    b.contour(b.edge(a=>strip(a,j),0,tau,64),.8,seam)
 }
 for(let s of both){
   b.pad(21.4*s,309,32.51,2.84,8.29,2.54,leather(0x533526),.39,[0,s*.31,0])
   b.bead([15.17*s,309,34.37],1.03,ink(seam))
 }
 b.pad(0,309.1,35.26,10.41,7.84,1.38,buck,.4)
 b.trim([0,309.1,36.7],10.26,7.38,1.66,brass(0xd5b891),.42)
 for(let i of [-1,0,1]){
   const p=[i*6.91,308.94,36.743-.081*abs(i)]
   b.ball(...p,1.34,1.789,.263,ink(0x311d18))
   b.ring(p,1.328,1.73,.286,leather(0xb07950),null,19,6)
 }
 b.rod([-10.5,309.3,37],[-.983,309.1,38.72],.914,metal)
 b.stroke([[-1.367,309.1,38.72],[-.71,309.03,38.69],[.08,308.919,38.174],[.341,308.921,36.282]],.876,brass(0xb88e58),{steps:16,n:10})
 b.ring([-9.94,309.22,36.96],2.067,1.76,.723,brass(0xcaab78),[0,PI*.5,0],24,7)
}
function satchel(b){
 b.bone('pouch','hips',62,300,-9)
 sling(b)
 b.at('pouch')
 const canvas=linen(0xb5a17a),accent=linen(0xb29c73),trim=0x5a4129
 b.place(bagPos,bagAngles,()=>{
    // Accordion gussets and a rolled flap with bound edges, a strap and press stud.
    const bag=b.loft([[-31.95,.12,.07],[-31.4,14.7,5.11],[-29.41,20.11,9.51],[-25.16,23.13,12.06],[-18,24.37,12.42],[2,23.89,11.24],[19,22.41,9.63],[26,21.1,7.28],[28.3,18,4.54],[29.72,.1,.1]],canvas,96,8,.516,([x,y,z],a)=>{
       const load=bell(y+13,11.74),fold=bell(y+10+.469*x,3.31)-.736*bell(y+16+.462*x,4.59)
       const wear=.519*sin(6*a+y*.121)+.29*sin(5*a+.194*y+.351)
       return [x+.63*sin(a*4+y*.18)+.689*load*sin(a*3+.71),y+.86*cos(a*3+.614)-1.232*load,z+wear-.834*fold*cos(a)]
    })
    for(let s of both){
       // Trace the piping on the very same surface as the gusset. Pair
       // both seams all the way around the heel and fold the edges in.
       const upper=1.09
       const seamline=(u,side)=>{
         const a=side*(upper+.039*cos(u*6)-.18*smooth(.69,1,u))
         const y=24.3-52.91*u
         return offset(bag(s>0?a:Math.PI-a,y),side*.353,0,s*.318)
       }
       const piping=u=>{
          if(u<.386)return seamline(u/.386,-1)
          if(u>.614)return seamline((1-u)/.386,1)
          const t=(u-.386)/.228,arc=smooth(0,1,t)
          const A=(upper+.039*cos(6)-.18)*(arc*2-1)
          return offset(bag(s>0?A:Math.PI-A,-28.61-2.46*sin(PI*t)),(arc*2-1)*.353,-.261*sin(PI*t),s*.318)
       }
       const line=b.edge(piping,0,1,110)
       b.stroke(line,.804,leather(s<0?0x734729:0x845533),{steps:152,n:10})
       for(let j=0;j<28;j++){
          const h=j/28
          b.stroke([h,h+.018].map(t=>offset(piping(t),0,0,s*.734)),.197,linen(0xd3ac74),{steps:3,n:6})
       }
       b.cut(mirror(s,[[22.61,18,0],[23.96,2,-.66],[24.17,-17,-2.86],[21.47,-26,1.17]]),.52,trim)
       b.pad(s*21,22,0,3.1,8.41,6.16,buck,.48)
       b.trim([s*22.2,28,0],5.83,6.44,1.31,metal,.56,[0,PI*.5,0])
       // Return the leather underneath the bar. The two moving sling
       // ends use this same width, thickness and suspension point.
       const cuff=(a,t)=>{
          let theta=PI*smooth(0,.611,t),d=(2.986+1.384*spow(cos(a),.492))
          const fast=smooth(.611,1,t)
          return [s*(22.2+d*cos(theta)+2.76*fast),34.4+.104*(1.-smooth(0,.089,t))-d*sin(theta)+5.71*fast,
             -3.174*spow(sin(a),.48)]
       }
       b.patch(44,24,(u,v)=>cuff(tau*u,v),leather(0x564534))
       for(let k of both)b.cut(b.edge(t=>cuff(k*PI*.5,t),.022,.974,45),.338,0x38251f)
       b.ball(s*22.41,38.34,0,1.22,1.1,1.22,metal,null,16,11)
    }
    let flap=(u,v)=>{
       let x=(u-.5)*2
       let [y,z]=spline([[23,-8],[28.73,-6],[30.84,3.9],[26.1,10.67],[15,13.63],[5.11,14.21],[-4,14.34]],v)
       const fold=v-.745+.29*x,lip=bell(fold,.027)-.56*bell(fold-.047,.052)
       const crease=.73*lip*smooth(.11,.77,-x)+.58*bell(v-.98+.31*x,.042)*smooth(.24,.82,x)
       return [23.29*x,y+7.26*abs(x)**3*v**3+.52*sin(6.71*x+v*2.3)*v*v,z-1.63*x*x-.63*crease+.18*sin(7*x-v*3)]
    }
    b.patch(32,48,(u,v)=>flap(1-u,v),accent,false)
    // Sew the rolled flap just inside its raised leather binding.
    for(let j=0;j<16;j++){
       const base=.034+j*.0589
       b.stroke([0,.009,.023,.038].map(u=>offset(flap(u+base,.952),0,0,.361)),.172,linen(0xd9b57e),{n:5,steps:6})
    }
    for(let s of [.042,.958])for(let j=0;j<10;j++){
       const v=.39+j*.054
       b.stroke([0,.017,.033].map(t=>offset(flap(s,v+t),0,.116,.34)),.18,linen(0xd7aa6e),{n:5,steps:5})
    }
    b.contour(b.edge(u=>flap(u,1),0,1,38),1.13,trim)
    for(let s of [0,1])b.contour(b.edge(v=>flap(s,v),0,1,36),.98,trim)
    // One softly rolled tongue in front of the piping, with a
    // darker turned edge, pale saddle stitches and a two-part snap.
    const tongue=b.loft([[-13.17,.32,.24,12.03],[-12.84,2.52,.97,12.73],[-11.47,3.51,1.26,13.12],
      [-9.14,3.63,1.27,13.81],[-6.42,3.68,1.32,15.34],[-3.72,3.64,1.31,16.33],
      [.56,3.57,1.25,15.49],[3.81,3.341,1.44,15.268],[5.57,2.59,1.11,15.243],[6.47,.211,.26,14.59]],leather(0xaa9162),36,6,.69)
    for(let i of both){
       b.cut(b.edge(y=>tongue(i*1.361,y),-12.62,5.68,24),.328,0x584028)
       for(let j=0;j<6;j++)b.stroke([0,1.362].map(t=>offset(tongue(i*.686,-10.869+2.32*j+t),0,0,.23)),.193,linen(0xdbc79c),{n:6,steps:5})
    }
    b.ball(0,3.79,16.49,3.197,3.217,.951,brass(0x926b3c))
    b.ball(0,3.79,17.24,2.332,2.346,.64,brass(0x654031))
    // Stitch compression below the fold. Use the actual surface so
    // the sketch lines turn away with the gusset and never float.
    for(const [a,h,da,dy] of [[-.751,-27.65,.391,14.27],[-.588,-28.44,.366,9.7],[-.317,-26.4,.234,6.75],[.81,-24.17,-.27,7.31],[.627,-26.56,-.225,4.76]]){
       const dart=(t,u)=>offset(bag(a+da*(t+.124*sin(PI*t))+u,h+t*dy),0,.04,.108)
       b.stroke(b.edge(t=>dart(t,0),0,1,24),t=>.382*sin(PI*t)**.566,linen(0x765835),{n:6,steps:24})
       b.stroke(b.edge(t=>dart(t,-.033),0,.941,21),t=>.287*sin(PI*t)**.46,linen(0xd6bd8e),{n:6,steps:21})
    }
    for(const side of both){
       const pinch=t=>offset(flap(.5+side*(.464-.274*t),.637+.207*t+.036*sin(t*PI)),0,.13,.12)
       b.stroke(b.edge(pinch,0,1,26),t=>.243*sin(PI*t)**.455,linen(0x866640),{n:6,steps:27})
    }
 })
}
