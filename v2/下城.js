import {lowDeck,highDeck} from './台地.js'
import {winch,quayApron} from './泊岸.js'
import {sill} from './预留.js'
import * as T from 'three'
import {v,polar,D,TAU,PI,lerp,sin,rng} from './造型.js'

// The docking box is free of permanent structure from below. A 10 m design
// unit is used for clearance studies, not an assertion of canonical scale.
export const berth={length:34.5,width:10.5,cz:-38.4,floor:1.25,zInner:-33.15,zOuter:-43.65,gangwayWidth:1.196}
export function boardingLane(x,z){
 const lane=6.53*Math.round(x/6.53)
 return Math.abs(x-lane)<.75&&Math.abs(x)<7.3&&z<berth.zInner-.004&&z> -35.37?lane:null
}
export const bollards=[-15.91,-13,-10.64,-8.29,-5.47,-2.23,2.23,5.47,8.29,10.64,13,15.91]
export function port(W){
 const {group,put,box,beam,lathe,arc}=W
 const at=(r,a,y,w,h,d)=>box(polar(r,a,y),w,h,d,a)
 const {floor,zInner,zOuter,cz}=berth
 group('quay','下城 · 靠泊开口与门前平台')
 const deck=new T.Shape()
 // The lost west span reaches the rim. Follow the fracture as part
 // of the outside contour, so no second strip of deck seals the breach.
 deck.absarc(0,0,47.68,-130.43*D,220.43*D,false)
 const torn=[[-49.21,47.08],[-49.486,46.51],[-49.205,45.94],[-49.41,45.162],
   [-49.28,44.92],[-49.12,43.78],[-49.49,43.45],[-49.184,42.51],
   [-48.967,41.813],[-48.01,41.78],[-47.25,41.44],[-46.13,41.27],
   [-45.16,41.631],[-43.88,41.233],[-43.231,41.394],[-41.71,41.42],
   [-40.56,41.747],[-39.991,42.151],[-39.227,42.251],[-38.749,42.89],
   [-38.532,43.61],[-38.649,44.26],[-38.25,44.938],[-38.48,45.737],
   [-39.217,46.261],[-39.761,46.221],[-40.343,46.389],[-40.104,46.851],
   [-40.667,47.25]]
 for(const [theta,r] of torn){
    const p=polar(r,theta*D,0)
    deck.lineTo(p.x,-p.z)
 }
 deck.closePath()
 const hole=new T.Path()
 hole.moveTo(-17.25,-zInner-.118);hole.lineTo(17.25,-zInner-.118);hole.lineTo(17.25,-zOuter+.118);hole.lineTo(-17.25,-zOuter+.118);hole.closePath()
 deck.holes.push(hole)
 // The long radial bridge and its shorter neighbour once crossed
 // the same well. A strip between the two losses still carries the
 // surviving rib. The inside walk remains open all the way round.
 function gap(path){
    const breach=new T.Path()
    for(const [i,[theta,r]] of path.entries()){
       const p=polar(r,theta*D,0)
       breach[i?'lineTo':'moveTo'](p.x,-p.z)
    }
    breach.closePath()
    deck.holes.push(breach)
 }
 gap([[-36.88,43.391],[-37.093,44.37],[-36.971,44.91],[-37.242,45.91],
   [-35.763,46.203],[-34.793,46.182],[-33.301,46.183],[-33.066,45.868],[-32.481,45.647],
   [-31.883,45.703],[-31.353,45.449],[-31.622,45.34],[-31.311,43.791],
   [-32.663,42.637],[-34.532,42.477],[-35.736,42.668]])
 const well=new T.Path()
 well.absarc(0,0,28.86,0,TAU,true);deck.holes.push(well)
 const plate=new T.ExtrudeGeometry(deck,{depth:1.17,bevelEnabled:false,curveSegments:142})
 plate.rotateX(-PI/2);put(plate,v(0,floor-1.17,0))
 // Retaining lip and a pair of continuous routes to the entry portals.
 for(const [z,dir] of [[zOuter,-1],[zInner,1]]){
    for(let i=-23;i<23;i++){
      box(v((i+.5)*.75,floor-.469,z+dir*.356),.742,.958,.472)
      if(i%2===0)box(v((i+.5)*.75,.278,z+dir*.381),.222,1.02,.53)
    }
    box(v(0,.004,z+dir*.336),34.53,.39,.52)
    box(v(0,.972,z+dir*.194),34.508,.293,.319)
    box(v(0,1.18,z+dir*.154),34.506,.143,.281)
    for(const X of bollards){
      const p=v(X,floor,z+dir*.312)
      winch(W,p,.076*sin(X*4.31),Math.cos(X*1.46)>.019)
    }
    // Railings interrupted at the three gangways.
    const intervals=dir===1?[[-17.25,-7.41],[-5.67,-.802],[.802,5.67],[7.41,17.25]]:[[-17.25,17.25]]
    for(const [a,b] of intervals){
      const count=Math.ceil((b-a)/.5)
      for(let i=0;i<=count;i++)box(v(lerp(a,b,i/count),floor+.071,z+dir*.086),.018,.149,.022)
      for(let H of [.068,.145])box(v((a+b)/2,floor+H,z+dir*.086),b-a,.017,.019)
    }
 }
 for(let s of [-1,1]){
   box(v(s*17.56,.477,cz),.61,1.51,10.51)
   for(let j=0;j<6;j++)box(v(s*17.578,.16,cz-4.5+1.8*j),.62,1.02,.19)
   box(v(s*17.55,.04,cz),.6,.38,10.55)
   const xs=s*17.39
   for(let j=0;j<23;j++)box(v(xs,1.327,cz-5.17+j*.47),.027,.155,.026)
   box(v(xs,1.404,cz),.031,.028,10.34)
 }
 quayApron(W,berth)
 // The markers in the GLB are on the finished sill, including masonry
 // that crosses a change of floor finish. Keep the three approach lanes clear.
 // Cut the last flags on a shallow grade. At grazing angles the old
 // vertical lip cut off the heel and the front half of its contact shadow.
 const crest=sill.dock-floor
 const sillStone=W.raw([-1.26,0,-.148, -1.26,crest,.148, 1.26,crest,.148, 1.26,0,-.148],
    [0,1,2,0,2,3])
 for(const i of [14,15,16]){
    const a=TAU*i/30
    at(30.868,a,sill.dock-.059,2.52,.118,1.416)
    put(sillStone,polar(30.012,a,floor),a)
 }
 for(const k of [-81,45])at(48.3,k*D,sill.outer-.103,5.76,.206,2.641)
 for(const j of [-3,5])at(33.05,(j+.5)*TAU/17+.104,sill.upper-.114,2.69,.228,2.33)
 // Recessed annular ceiling ribs stop short of the vertical ship box.
 for(const r of [32,35.4,42.12,46.63]){
    const trim=r===32?0:r===46.63?.392:r<36?.59:.452
    if(r===42.12){
      arc(r,.31,-PI+trim,-49.16*D,-.324,.116,72)
      arc(r,.31,-39.69*D,PI-trim,-.324,.116,124)
    }else if(r===46.63){
      arc(r,.31,-PI+trim,-49.43*D,-.324,.116,99)
      arc(r,.31,-40.22*D,PI-trim,-.324,.116,139)
    }else arc(r,.31,-PI+trim,PI-trim,-.324,.116,196)
 }
 for(let i=-15;i<=15;i++){
   const a=i*10*D
   if(i===-4){
      // The missing strut ends in two split shoes, each tied into
      // one side of the opening. No hardware spans the daylight gap.
      at(36.043,a,-.076,.587,.6,11.693)
      at(35.771,a,-.41,.347,.16,10.921)
      at(46.835,a,-.133,.743,.848,1.046)
      continue
   }
   at(38.83,a,-.076,.58,.6,17.2)
   at(38.31,a,-.41,.34,.16,14.61)
   at(45.96,a,-.36,.94,.87,2.17)
 }
 group('ties','可见承重券、横梁与外廊')
 function support(a,r,span,size=1){
    const p=polar(r,a,floor)
    lathe(p,[[0,0],[1.16,0],[1.16,.31],[.93,.51],[.9,.78],[.78,1.08],[.68,6.68],[.76,6.92],
      [.96,7.05],[.96,7.36],[1.48,8.4],[1.5,8.97],[0,8.97]].map(([w,y])=>[size*w,y]),24)
    for(let d of [-1,1]){
      const p0=polar(r,a,7.87),p1=polar(r,a+d*span,10.41)
      beam(p0,p1,.38*size,.63*size,10)
    }
 }
 // A 360° load path above the port bay. No columns run through the apron.
 arc(40.28,2.08,-PI,PI,9.93,10.94,192)
 arc(40.28,2.89,-PI,PI,10.36,10.66,192)
 for(let i=-7;i<=7;i++)support(i*20*D-.032,38.83,.123,i%3===0?1.28:.92)
 // The dock roof uses cross beams between the hall and the outer wall.
 for(let x of [-16.28,-12.54,-7.05,-2.891,2.891,7.05,12.54,16.28]){
   const zi=-Math.sqrt(31.18**2-x**2)+.22,zo=-Math.sqrt(47.12**2-x**2)
   box(v(x,10.34,(zi+zo)/2),.58,.79,zi-zo)
   box(v(x,9.864,(zi+zo)/2),.78,.22,zi-zo)
   if(Math.abs(x)>4){
      beam(v(x,7.89,zi),v(x,10.04,zi-3.6),.22,.355)
      beam(v(x,8.16,zo),v(x,10.04,zo+2.66),.21,.32)
   }
 }
 // Sections of open sky alternate with planted walks above the lower hall.
 W.tint('walkstone')
 for(let [lo,hi] of lowDeck){
   arc(44.23,7.36,lo,hi,11.92,12.48,45)
   arc(44.2,7.75,lo,hi,11.72,12.02,45)
 }
 for(let i=-9;i<9;i++){
   const a=i*18*D
   if(i===-2||i===3)continue
   at(44.37,a,11.69,1.53,1.19,8.22)
   at(44.37,a,12.375,1.61,.206,8.22)
   for(const s of [-1,1])at(44.35,a+s*.0175,12.574,.146,.207,8.04)
 }
 // Leave landing edges behind the outer doors. No internal stair or floor plan.
 for(let k of [-6,3]){
    const a=(k+.5)*20*D-.032
    arc(39.46,6.38,a-.093,a+.093,11.938,12.49,19)
    for(let j of [-1,1])at(38.55,a+j*.087,11.787,.434,.38,4.44)
 }
 // Connecting walks sit against the second ring, outside the reserved rooms.
 for(let [a,b] of highDeck){
    arc(36.8,5.17,a,b,23.06,23.49,48)
    arc(38.61,.59,a,b,22.88,23.16,48)
    for(let u=a+.055;u<b;u+=.151)at(37.49,u,22.86,.613,.636,4.78)
 }
 deckEnds(W)
}

// The two elevated streets expose several metres of masonry at each open
// end. Bond it into the slab, leaving the lip at the true walkable height.
// Each profile has one damaged corner, an inset bed and a rubbed bevel.
function deckEnds(W){
 const {raw,put,tint}=W
 const rand=rng(879446)
 const panels=[{p:[],i:[]},{p:[],i:[]}]
 function end(a,side,rows){
   const u=sin(a),b=Math.cos(a)
   const point=(x,y,d)=>[u*x+side*d*b,y,b*x-side*d*u]
   for(const [H,L,lo,hi]of rows){
      let x=lo
      const w=H-L
      while(x<hi-.001){
         const t=Math.min(hi,x+rand(1.09,2.57)*w)
         const y=hi-t<=.071?hi:t
         const gap=rand(.0013,.0028),reach=rand(.0057,.0111)
         const A=x+gap,B=y-gap,h=H-gap,l=L+gap
         const m=rand(.002,.007),bevel=rand(.0025,.0052)
         const chips=[rand(.006,.014),rand(.005,.013),rand(.007,.019),rand(.004,.016)]
         const worn=Math.floor(rand()*4)
         chips[worn]=Math.min(.32*Math.min(B-A,h-l),chips[worn]*rand(1.2,2.61))
         const profile=(c,d)=>{
            const X=A+c,Y=B-c,v=l+c,z=h-c,[a,b,r,s]=chips
            return [[X+a,v],[Y-b,v],[Y,v+b],[Y,z-r],[Y-r,z],[X+s,z],[X,z-s],[X,v+a]]
              .map(([r,y])=>point(r,y,d+.00085*Math.sin(r*16.21+y*8.8)))
         }
         const main=panels[rand()<.217?1:0]
         function polygon(p){
            if(side>0)p.reverse()
            const k=main.p.length/3
            for(let q of p)main.p.push(...q)
            for(let i=2;i<p.length;i++)main.i.push(k,k+i-1,k+i)
         }
         const base=profile(0,-.0016),lip=profile(m*.23,reach-bevel)
         const cap=profile(m,reach)
         for(const [back,face] of [[base,lip],[lip,cap]]){
            for(let i=0;i<8;i++){
               const j=(i+1)%8
               polygon([back[i],back[j],face[j],face[i]])
            }
         }
         polygon(cap)
         x=y
      }
   }
 }
 for(const [lo,hi]of lowDeck)for(const [a,s]of [[lo,-1],[hi,1]]){
    if(Math.abs(a)>=PI-.001)continue
    end(a,s,[[12.48,12.39,40.582,47.868],[12.39,12.256,40.582,47.868],
       [12.256,12.129,40.582,47.868],[12.129,12.022,40.582,47.868],
       [12.022,11.871,40.362,48.04],[11.871,11.721,40.362,48.04]])
 }
 for(const [lo,hi]of highDeck)for(const [a,s]of [[lo,-1],[hi,1]]){
    end(a,s,[[23.49,23.401,34.22,39.373],[23.401,23.267,34.22,39.373],
       [23.267,23.169,34.22,39.373],[23.169,23.063,34.22,39.373]])
 }
 for(let [i,{p,i:index}]of panels.entries()){
    tint(i===0?'facing':'honeyStone');put(raw(p,index))
 }
}
