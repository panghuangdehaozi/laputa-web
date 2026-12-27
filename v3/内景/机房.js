import {rng} from '../../v2/造型.js'
import {PI,sin,cos,abs,tau,min,max} from './造型.js'
import {stone,lathe,arch,hoop,shaft} from './铸件.js'
import {dock,engine,deck,spiral,descent} from './地脉.js'

const steps=[-1,1],azur=0x53dde4,jade=0x4faaaa,amber=0xf1ad61
const dark=0x25343a,ash=0x5f7576,gray=0x819192,band=0x698179,gilt=0xc49b5e,verdigris=0x497875
const rim=(a,r,y,z=0)=>[sin(a)*r,y,z+cos(a)*r]
const disk=(b,x,y,z,r,h,c,n=24)=>b.beam([x,y,z],[x,y+h,z],r,c,r,n)
const block=(b,a,r,y,w,h,d,c,z=0)=>b.box(rim(a,r,y,z),[w,h,d],c,a)

// The square-cut script is built out of interlocking rails. Each relief
// has a dark recessed outline and a much narrower coloured inlay.
function seal({aged:b,lamp:l},[x,y,z],width,sign=1,a=0,seed=0,bright=true){
 const C=cos(a),S=sin(a)
 const point=(u,v,d)=>[x+width*(u*C+d*S),y+width*v,z+width*(-u*S+d*C)]
 const stroke=(u,v,p,q,t=.046,inlay=bright)=>{
    const w=abs(p-u)+t,h=abs(q-v)+t
    const box=(b,c,i,d)=>b.box(point((u+p)/2,(v+q)/2,d*sign),[(w-i)*width,(h-i)*width,.018*width],c,a)
    box(b,dark,0,0)
    box(inlay?l:b,inlay?azur:verdigris,t*.49,.011)
 }
 stroke(-.31,-.4,-.31,.32)
 stroke(-.31,.32,.31,.32)
 stroke(.31,.32,.31,-.23)
 stroke(-.15,-.22,.31,-.22)
 stroke(-.15,-.22,-.15,.11)
 if(seed%2===0){
    stroke(-.15,.11,.12,.11)
    stroke(.12,.11,.12,-.059)
    stroke(.12,-.059,.041,-.059)
 }else{
    stroke(-.15,.11,-.04,.11)
    stroke(.11,.065,.11,-.31)
 }
 if(seed%3!==1)stroke(-.31,-.39,.156,-.39)
 stroke(.18,.412,.32,.412,.037,false)
}
// Neither an arch nor the conduits seated above it can mask the next
// landing. Attach a sconce only every other bay to leave pools of shade.
function sconce(parts,x,h,z,a,warm=false){
 const {aged:b,lamp:l,mist:m}=parts
 const C=cos(a),S=sin(a)
 const pt=(u,v,d)=>[x+C*u+S*d,h+v,z-S*u+C*d]
 b.box(pt(0,0,-.06),[.73,2.47,.46],dark,a)
 for(const k of steps){
    b.box(pt(k*.293,0,.256),[.093,1.96,.18],gilt,a)
    b.box(pt(0,k*.91,.163),[.76,.212,.57],band,a)
 }
 const c=warm?amber:azur
 l.box(pt(0,0,.224),[.42,1.78,.118],c,a)
 for(let i=-1;i<=1;i++)b.box(pt(0,i*.39,.34),[.591,.062,.073],dark,a)
 shaft(m,pt(0,2.1,.32),pt(0,-1.8,.55),.81,1.29,warm?0x130901:0x041218)
}
// The three pairs mark a change of depth. A notched upright counts
// the stages even in shade. Amber faces the quay, green the root shaft.
// Local +Z points into the flight, X along the cap of the balustrade.
export function signal({aged:b,gold:g,lamp:l},[x,y,z],a,k){
 const at=(u,v,d=0)=>[x+u*cos(a)+d*sin(a),y+v,z-u*sin(a)+d*cos(a)]
 const hue=[0,amber,0x94d9c4,azur][k]
 const bar=(q,v,w,h,d,c)=>q.box(at(0,v),[w,h,d],c,a)
 bar(b,.294,.817,.736,.651,band)
 bar(b,1.46,.587,1.916,.495,dark)
 bar(b,2.486,.84,.376,.689,verdigris)
 for(const v of [.576,.717,2.322,2.692])bar(g,v,.923,.092,.734,gilt)
 for(const s of steps){
    b.beam(at(.298*s,.589),at(.298*s,2.673),.117,ash,.086,7)
    for(let j=0;j<k;j++){
       const h=1.973-j*.389
       l.box(at(.311*s,h),[.315,.118,.532],hue,a)
       l.box(at(0,h,.257*s),[.514,.12,.033],hue,a)
    }
    // Two leaves shelter the sight glass. Shorter as the stair descends.
    const r=.921-.138*k
    const path=[at(0,2.61),at(s*.39,2.82),at(s*r,3.45),at(.88*s*r,3.84),at(s*.232,4.07)]
    b.tube(path,[.145,.121,.104,.068,.015],gilt,6,15,0,0)
    for(let j=0;j<k;j++){
       const q=.275+j*.224
       g.beam(at(s*(r-.167),3.071+q),at(s*(r+.128),3.27+q),.068,gilt,.016,5)
    }
 }
 const h=3.81+.152*k
 b.beam(at(0,2.61),at(0,h),.122,verdigris,.077,9)
 for(let j=0;j<=k;j++){
    const low=2.736+(h-2.736)*j/(k+1)
    const top=low+(h-2.736)/(k+1)
    l.beam(at(0,low),at(0,top),.223,hue,.196,9)
    g.beam(at(0,top-.053),at(0,top+.04),.264,gilt,.227,9)
 }
 b.beam(at(0,h),at(0,h+.467),.323,ash,.013,6)
}

// Castings on the two ends of the drive. Their maximum projection
// is a fifth of the radius, inside the existing stone shoes.
function governor({aged:b,gold:g,lamp:l},[x,y,z],a,r,kind){
 const C=cos(a),S=sin(a),hue=kind===1?amber:kind===2?0x9adfc0:azur
 const at=(u,v,d=0)=>[x+r*(u*C+d*S),y+r*v,z+r*(d*C-u*S)]
 const disc=(q,d,u,w,c,n=28)=>q.beam(at(0,0,d),at(0,0,d+.029),u*r,c,w*r,n)
 const band=(q,t,d,w,c,n=32)=>hoop(q,at(0,0,d),r*t,r*w,c,n,false,a)
 disc(b,-.026,1.025,.971,dark)
 disc(b,.002,.94,.94,0x43615b)
 disc(b,.027,.711,.666,0x233337)
 band(g,.94,.026,.047,gilt)
 band(b,.739,.064,.054,verdigris)
 band(l,.677,.048,.016,hue)
 const teeth=[0,18,12,21][kind]
 for(let j=0;j<teeth;j++){
    const t=tau*j/teeth,u=sin(t),v=cos(t)
    const heavy=j%3===0
    if((j+kind)%7===6)continue
    b.beam(at(u*.758,v*.758,.059),at(u*.913,v*.913,.059),r*(heavy?.064:.031),heavy?gilt:ash,r*.021,6)
    if(heavy)l.egg(at(u*.829,v*.829,.105),[.024*r,.024*r,.024*r],hue,j,0)
 }
 // Worn spokes on one wheel, paired balance arms on another.
 const count=[0,6,3,4][kind]
 for(let j=0;j<count;j++){
    const t=tau*j/count+.42*kind
    const point=(k,bias=0)=>at(k*sin(t+bias),k*cos(t+bias),.092)
    g.beam(point(.186),point(.648),.042*r,gilt,.017*r,6)
    if(kind!==1)b.beam(point(.247),point(.632,.34),.031*r,ash,.016*r,5)
    if(j%2===0)b.egg(point(.579),[r*.075,r*.075,r*.075],verdigris,t,0)
 }
 band(g,.273,.112,.037,gilt)
 disc(b,.078,.271,.228,ash,12)
 disc(g,.114,.2,.16,gilt,12)
 disc(l,.142,.138,.084,hue,8)
 disc(b,.165,.082,.059,verdigris,6)
}

function register(p,[x,y,z],a,kind=0){
 const {aged:b,gold:g,lamp:l}=p
 const at=(u,v,d)=>[x+u*cos(a)+d*sin(a),y+v,z+d*cos(a)-u*sin(a)]
 b.box(at(0,0,.039),[3.98,4.47,.16],dark,a)
 for(let i=-2;i<=2;i++){
    const d=(kind?[.92,-.44,1.91,.73,-.12]:[-.39,1.12,.32,1.77,.78])[i+2],x=i*.667
    b.beam(at(x,-2.21,.256),at(x,-1.63,.256),.19,verdigris,.21,9)
    b.beam(at(x,d-.12,.256),at(x,2.12,.256),.19,verdigris,.21,9)
    for(const [u,v,c] of [[-1.73,-1.58,gilt],[d-.22,d+.18,gilt],[d+.29,d+.35,ash]])
       g.beam(at(x,u,.256),at(x,v,.256),.25,c,.227,10)
    l.beam(at(x,-1.57,.28),at(x,d-.22,.28),.201,i===kind-1?amber:i%2?jade:0x609898,.164,9)
    for(let k=-1;k<=2;k++){
       const tick=-1.16+.69*k
       b.beam(at(x,tick,.263),at(x,tick+.045,.263),.216,band,.216,8)
    }
 }
 for(const s of steps){
   b.box(at(0,s*2.14,.212),[4.38,.26,.39],ash,a)
   b.box(at(s*2.016,0,.14),[.18,4.41,.24],gilt,a)
 }
}

// Exposed mechanisms sit in the deep upper bays, clear of the walking
// aisles. Each has its own cast backing and pipes that turn into the wall.
function drive(p,a,r,h,kind){
 const {gold:g,aged:b,lamp:l}=p
 const at=(u,v,d)=>[(r-d)*sin(a)+u*cos(a),h+v,(r-d)*cos(a)-u*sin(a)]
 const patina=kind?verdigris:0x906443
 b.box(at(0,0,.121),[5.98,7.63,.424],dark,a)
 for(const sign of steps){
    const x=2.61*sign
    const low=at(x,-3.44,.589),high=at(x,3.44,.589)
    b.beam(low,high,.221,patina,.194,10)
    for(const v of [-3.46,-2.63,1.98,3.31]){
       g.beam(at(x,v-.115,.589),at(x,v+.115,.589),.314,gilt,.314,9)
       b.box(at(x,v,.192),[.41,.214,.567],band,a)
    }
    for(let k=0;k<3;k++){
       const u=(.44+k*.68)*sign
       const v=sign*(2.56+.144*k)
       b.tube([at(u,1.6*sign,.268),at(u,v,.44),at(u-.146,v+.33*sign,.73),
          at(u-.27,v+.62*sign,.39),at(u-.192,3.59*sign,-.37)],
          [.132,.154,.132,.111],k===1?patina:band,8,12,k,.019,true)
    }
    l.box(at(0,sign*3.56,.351),[4.37,.064,.082],kind===1?amber:jade,a)
 }
 if(kind)governor(p,at(0,0,.371),a+PI,2.274,kind)
 else register(p,at(0,0,.336),a+PI,1)
}

// Three different structural spans mark the descent. Their ribs sit
// outside the rails, leaving the centre open in either direction.
function yoke(p,at,a,k){
 const {aged:b,lamp:l,gold:g,contact:f}=p
 const hue=[0,amber,0x89d8bc,azur][k],h=[0,8.93,10.19,8.57][k]
 const bar=(q,x,y,z,w,d,t,c)=>q.box(at(x,y,z),[w,d,t],c,a)
 const w=4.76
 for(const q of [b,f])bar(q,0,h,0,10.68,1.37,1.19,ash)
 for(const s of steps){
    bar(b,w*s,h-1.3,0,1.21,3.45,1.63,band)
    bar(f,w*s,h-1.3,0,1.18,3.45,1.6,band)
    for(const v of [-.31,.31])bar(g,0,h+v,s*.61,9.41,.086,.104,gilt)
    bar(l,0,h,s*.63,9.44,.088,.061,hue)
    if(k!==3){
       bar(b,0,h,s*.618,2.52,2.42,.156,dark)
       governor(p,at(0,h,s*.71),s<0?a+PI:a,1.11,k)
    }
    for(const d of steps){
       const pt=(u,v)=>at(s*u,h+v,d*.648)
       b.beam(pt(4.74,-2.37),pt(2.14,.37),.33,k===1?gilt:verdigris,.214,8)
       l.beam(pt(4.48,-2.21),pt(1.84,.42),.067,hue,.031,6)
       if(k===2)for(let i=0;i<4;i++){
          const v=-.86-1.38*sin(i*1.14),x=1.44+i*.606
          b.beam(pt(x,.43),pt(x,v),.138,verdigris,.093,7)
          g.beam(pt(x,v+.12),pt(x,v-.077),.19,gilt,.164,7)
          l.beam(pt(x,v-.07),pt(x,v-.41),.146,hue,.089,8)
       }
    }
 }
 if(k===3){
    // These roots have reached the lower lock through the crown.
    for(let i=0;i<8;i++){
       const side=i%2?1:-1,point=(x,y,d)=>at(side*x,h+y,d)
       const v=sin(i*1.55),s=cos(3.1*i),x=1.51+.38*i
       b.tube([point(5.14,1.43,v),point(3.42,1.04,s),point(x,.11,.78*v),
          point(x-.27,-.88,v),point(x+.16,-2.17+.61*v,.93*s),
          point(x-.32,-2.71+.44*s,.57*v)],[.29,.357,.263,.193,.077,.009],0x635443,8,29,i,.16)
    }
    for(const s of steps)seal(p,at(0,h,.626*s),1.81,s,a,7)
 }
}

export function longStair(p){
 const {stone:q,aged:b,lamp:l,mist:m,contact:f}=p
 const {z,end,n,half:w}=descent
 const span=end-z,H=dock-engine,dy=H/n,dp=span/n
 const point=(i,x,d=0)=>[x,dock-i*dy+d,z+i*dp]
 const R=rng(209)
 // Warm keys at the top, then inlaid blue studs, in pairs on opposing
 // treads. Narrow side ledges follow the slope of the real staircase.
 for(const s of steps){
    for(const off of [0,.76]){
       const x=s*(w-.73+off)
       b.beam(point(0,x,.54),point(n,x,.54),.43,ash,.43,6)
       f.beam(point(0,x,.36),point(n,x,.36),.54,dark,.54,5)
    }
    const x=s*(w-.73)
    b.beam(point(0,x,.943),point(n,x,.943),.089,gilt,.089,6)
    for(let i=0;i<n;i+=3){
       l.beam(point(i+.5,x,1.02),point(i+2.85,x,1.02),.039,i<n*.143?amber:jade,.039,5)
       const k=point(i+1,x*.57,.011)
       k[2]-=dp*.5
       b.box(k,[.61,.028,.32],i%12?band:gilt)
       k[1]+=.018
       if(i%12===0)l.box(k,[.19,.013,.164],i<n*.143?amber:azur)
    }
    for(let j=0;j<10;j++){
       const k=n*j/10
       const [x,H,z]=point(k+n/20,s*6.92)
       const hanging=([1,4,6,8].includes(j)&&s===1)||([0,3,5,8].includes(j)&&s===-1)
       if(hanging){
          // Deeply recessed windows. The mill-race is visible beyond
          // the bars while the wall behind it stays perfectly dark.
          for(let t=-2;t<=2;t++){
             const line=z+t*1.87
             const y=H+3-t*.86
             const c=j<2?0xbe925c:t%2?0x267580:0x5597a0
             b.box([s*6.98,y+4.2,line],[.226,13.4,1.861],0x152229)
             b.box([s*6.69,y+4.9,line-.876],[.69,13.88,.39],ash)
             b.box([s*6.68,y+10.273,line],[.73,1.78,1.879],band)
             l.box([s*6.84,y+3.63,line],[.063,9.5,.22+t*.05],c)
             if((t+j)%2===0)shaft(m,[s*6.47,y+7.17,line],[-s*R(.32,2.42),y-5.6,line+R(1.3,4.7)],.68,3.68,j<2?0x130e04:0x020914)
          }
       }else{
          const knot=R(.69,1.03)
          b.box([x,H+8.67,z],[.77,16.1,6.93],dark)
          for(const t of steps){
             b.box([x-.41*s,H+8.66,z+t*3.97],[.28,16.4,.18],band)
             b.box([x-.37*s,H+8.66,z+t*2.83],[.13,16.4,.24],verdigris)
          }
          seal(p,[x-.407*s,H+7.61,z],5.73*knot,1,-s*PI/2,j,j===5||j===9)
       }
       if((j+s)%3===0){
          const pts=[point(k+6,s*.12,18.91),point(k+6.12,s*3.16,16.7),point(k+8,s*4.47,13.3),point(k+12,s*5.42,10.08),point(k+21,s*6.58,7.22),point(k+27,s*7.28,4.4)]
          b.tube(pts,[.78,.54,.62,.37,.33,.12],0x50483b,9,24,j,.098)
          for(let i=0;i<5;i++){
             const v=pts[1+i%3]
             b.tube([v,[v[0]+R(-.71,.48),v[1]-2.7,v[2]+.54],[v[0]+R(-1,1.1),v[1]-5.27,v[2]+1.46]], [.107,.054,.006],0x547264,5,9)
          }
       }
    }
 }
 for(let j=0;j<=10;j++){
    const i=n*j/10,[,Y,Z]=point(i,0)
    const tall=j===10?5.34:8.31
    const hue=j%2?gray:band
    arch(q,0,Y-1.11,Z,5.61,1.26,tall+1.11,1.84,hue,0,17)
    if(j===2||j===5||j===8){
       const k=(j+1)/3
       // Anchor the new lintel to the old ribs on both sides.
       yoke(p,(x,h,d)=>[x,Y+h,Z+d],0,k)
       for(const s of steps){
          b.box([s*5.47,Y+8.36,Z],[1.46,3.63,1.29],band)
          f.box([s*5.47,Y+8.36,Z],[1.44,3.61,1.27],0)
       }
    }
    b.box([0,Y+tall+6.26,Z],[3.48,2.44,2.44],dark)
    seal(p,[0,Y+tall+6.29,Z-1.234],2.42,-1,0,j,j%3===0)
    for(const s of steps){
       f.box([s*6.292,Y+4,Z],[1.33,10,1.85],0)
       stone(q,[s*6.19,Y-1.066,Z],1.59,3.35,2.14,ash,0,.13)
       for(const v of [2.15,tall-.27,tall+.477])b.box([s*6.237,Y+v,Z],[1.64,.23,2.22],v>2.2?dark:gilt)
       if(j===2||j===5||j===8){
          // Cast foot entering the pier below the first cornice.
          b.beam([s*5.615,Y+1.547,Z],[s*5.442,Y+2.239,Z],.138,band,.461,6)
          signal(p,[s*5.432,Y+2.17,Z],-s*PI/2,(j+1)/3)
       }
       else sconce(p,s*5.629,Y+4.33,Z-.2,-s*PI/2,j<2)
    }
 }
}

// The unused high bits carry a stone's index. All six faces rise as a
// single body, and the double-cut lines remain sharp at a child's height.
function tablet(b,[x,y,z],w,h,d,c,a,code,collar=false){
 const C=cos(a),S=sin(a),size=[w/2,h/2,d/2]
 const trim=Math.min(.22,w*.054,h*.054,d*.12)
 for(let j=0;j<3;j++)for(const sign of steps){
    const corners=[[1,1],[-1,1],[-1,-1],[1,-1]]
    for(let k=0;k<2;k++){
       for(const [u,v] of corners){
          const pt=[0,0,0],i=(j+1)%3,m=(j+2)%3
          pt[j]=sign*(size[j]-trim*(1-k))
          pt[i]=u*(size[i]-k*trim)
          pt[m]=v*(size[m]-k*trim)
          const [X,Y,Z]=pt
          const U=2048+(k?1990:2039)*u,V=2048+(k?1990:2039)*v
          // X carries the common piston phase. Y carries only the
          // engraving, so changing faces cannot split a moving block.
          const side=j*2+(sign===1?1:0)+(collar?6:0)
          const t=b.point([x+X*C+Z*S,y+Y,z-X*S+Z*C],c,k?.94:.48,code*4096+U,V+side*4096)
          if(k===1&&u===1&&v===-1){
             b.strip(4)
             b.faces.push(t-3,t-2,t-1,t-1,t,t-3)
          }
       }
    }
 }
}
// The centre is flush with the floor. Inlay and escapement are shaded
// on the slab, with the same axis and phase as the moving bearing.
function annulus(q,x,y,z,r,w,c,n=64){
 for(const d of [r,r+w])for(let j=0;j<n;j++){
    const t=tau*j/n
    q.point([x+d*sin(t),y,z+d*cos(t)],c,.89+.093*cos(t*7.1))
 }
 q.strip(n)
}
function mosaic(p){
 const {aged:b,lamp:l}=p,y=engine
 for(const r of [5.79,9.11,12.76,25.8,28.4,36.7,40.71]){
    annulus(b,0,y+.018,0,r,.64,dark,96)
    for(const off of [.07,.42])annulus(b,0,y+.026,0,r+off,.091,gilt,96)
    annulus(l,0,y+.031,0,r+.21,.053,r<6?azur:jade,96)
 }
 for(let i=0;i<24;i++){
    const a=i*PI/12,t=(i+.5)*PI/12
    for(const k of [6.18,13.08,28.67,37.01]){
       const s=k<14?.78:1.53
       block(b,t,k,y+.044,s,.023,s,dark)
       block(b,t,k,y+.061,s*.69,.018,s*.69,verdigris)
       if(k>14&&i%3)continue
       block(l,t,k,y+.08,s*.172,.021,s*.174,k<14?azur:jade)
    }
    if(i%3===0){
       block(b,a,19.57,y+.015,.275,.034,12.27,gilt)
       block(b,a,33.12,y+.018,.33,.036,7.83,band)
    }
 }
 for(const s of steps){
    for(const [z,d] of [[-46.3,17.98],[75.38,74.22]]){
       b.box([s*3.1,y+.015,z],[.34,.036,d],band)
       for(let j=0;j<d/2-1;j++)l.box([s*3.1,y+.037,z-d*.5+1.54+j*2],[.095,.018,1.19],jade)
    }
 }
}
// Three open rams break the ring of carved weights. A stationary
// spindle would slide out of its shoe as the room wakes, so the
// turning and the rails share the very same piston id as the tablet.
function ram(m,a,r,foot,H,W,D,code){
 const [x,,z]=rim(a,r,foot),R=min(W,D)*.436
 const cold=code===9,brass=cold?verdigris:gilt
 // Face ids 0..5 are carved flats and 6..11 are collars. On a turned
 // surface use a folded azimuth instead of a seam across the last tooth.
 function sleeve(rows,c,n=18){
    let i=0
    const point=(p,color,k)=>{
       const u=Math.abs(2*(i%n)/n-1),v=Math.floor(i/n)/(rows.length-1)
       m.point(p,color,k,code*4096+32+Math.round(4032*u),12*4096+32+Math.round(4032*v))
       i++
    }
    lathe({point,strip:m.strip},[x,foot,z],rows,c,n,1,a)
 }
 const end=H*.61
 sleeve([[.068,.001],[.068,.46],[.243,.577],[.416,.653],[.419,R*.448],
    [.024,R*.494,brass],[.013,R*.61,brass],[.123,R*.64],[.123,R*.84],
    [.009,R*.867,brass],[.003,R*.966,brass],[.143,R],[.419,R],[.504,R*.827],
    [.686,R*.82],[.726,R*.55],[end-.216,R*.55],[end,R*.732],[end+.202,R*.74]],dark)
 // The tenons seat above the travelling shoe. Leave a shadow
 // between them rather than painting a bevel across each gap.
 const count=code===5?16:12
 for(let i=0;i<count;i++){
    const q=a+i*tau/count,d=R*.746
    tablet(m,[x+d*sin(q),foot+.059,z+d*cos(q)],R*(i%4?.083:.154),.245,R*.219,
       i%4?brass:ash,q,code,true)
 }
 sleeve([[-.041,R*.536],[-.056,R*.582],[.017,R*.606],[.079,R*.61]],brass,24)
 sleeve([[-.065,R*.911],[-.061,R*.928],[.041,R*.939]],ash,24)
 sleeve([[.079,.438],[.096,.528],[.2,.626],[.28,.578]],azur,18)
 for(const h of [.19,.561,1.067,end-.708,end-.343]){
    const s=h<.26?R:h<.59?R*.818:R*.543
    sleeve([[h-.041,s-.013],[h,s+.057],[h+.098,s+.047],[h+.132,s-.031]],brass)
 }
 for(let k=0;k<6;k++){
    const q=a+k*PI/3,t=R*.783
    const place=[x+sin(q)*t,foot+end*.5+.206,z+cos(q)*t]
    tablet(m,place,k%3?.271:.497,end-.34,.329,k%3?band:brass,q,code,true)
 }
 tablet(m,rim(a,r,foot+(H+end)/2),W,H-end+.027,D,cold?band:ash,a,code)
 tablet(m,rim(a,r,foot+end+.028),W+.17,.381,D+.167,brass,a,code,true)
}

// Three copper risers emerge from each working bank and feed the
// upper wall. At the closed banks the casting ends in cooling fins.
// Both start above the existing casings, outside the walkable ring.
function risers({aged:b,gold:g,lamp:l},a,r,h,bank){
 const at=(x,y,z=0)=>[(r+z)*sin(a)+x*cos(a),h+y,(r+z)*cos(a)-x*sin(a)]
 const metal=bank===1?0x976348:verdigris
 if(bank===0){
    block(b,a,r,h+.43,5.24,.519,4.97,dark)
    lathe(b,at(0,.47),[[0,2.33],[.326,2.15],[1.93,1.46],[2.35,1.11],[2.38,0]],band,12)
    for(let j=0;j<5;j++){
       const w=2.596-.214*j
       disk(b,...at(0,.94+.392*j),w,.14,j===4?gilt:verdigris,12)
    }
    disk(g,...at(0,2.7),.937,.237,gilt,12)
    disk(l,...at(0,2.926),.667,.041,amber,12)
    return
 }
 const lift=bank===1?4.87:7.39
 for(let k=-1;k<=1;k++){
    const x=k*1.59,t=lift-.749*k*bank,z=.372*k,y=t-1.986
    const path=[at(x,.24,z),at(x,1.2,z),at(x,y,z),at(x,t-.519,z+.57),
       at(x,t,z+1.83),at(x,t,4.77),at(x,t,10.71)]
    b.tube(path,[.492,.548,.476,.522],k?metal:ash,10,16,0,0,true)
    lathe(b,at(x,.199,z),[[0,.762],[.432,.72],[.493,.79,gilt],[.681,.79],
       [.761,.636],[.937,.586,gilt],[.951,.421]],dark,12)
    for(const u of [1.259,y])disk(g,...at(x,u,z),.62,.262,gilt,12)
    b.beam(at(x,t,4.273),at(x,t,4.951),.676,dark,.666,10)
    g.beam(at(x,t,4.482),at(x,t,4.648),.705,gilt,.705,10)
    disk(l,...at(x,1.136,z),.596,.129,bank===2?jade:amber,10)
 }
}

export function stoneEngine(p){
 const {stone:q,aged:b,gold:g,lamp:l,moving:m,script:v,mist:air,contact:f}=p
 const R=rng(1277),y=engine
 mosaic(p)
 const tones=[0x536660,0x435d60,0x6f8178,0x556f74]
 // Heavy staggered registers hug the inside of the dome. Leave through
 // openings at the two meridians of the north-south approach.
 for(let row=0;row<5;row++){
    const r=43.21-row**2*.59,n=[32,32,32,28,24][row]
    for(let i=0;i<n;i++){
       const a=(i+.5*(row%2))*tau/n,d=R(3,5.5)
       if(row<2&&abs(sin(a))*r<10.79)continue
       const h=7.98,R0=r+(row===0?0:R(-1.39,.98)),w=2*(r-3.42)*Math.tan(PI/n)-.231
       const X=rim(a,R0,y+row*8.84+4.16)
       const exposed=row>0&&row<4&&(i+3*row)%5===0
       tablet(v,X,w,h,d,tones[(i+row*5)%4],a,(i+7*row+3*((i+row)%3))%14+1)
       if(exposed)drive(p,a,R0-d/2,X[1],(i*3+row)%4)
       if(!row)f.box(X,[w,8.32,d],0,a)
       if(row<4){
          block(b,a,r-.12,y+row*8.84+8.61,w+.83,.49,7.42,band)
          if(i%3===1)block(l,a,r-3.9,y+row*8.84+8.59,w*.59,.088,.135,jade)
       }
    }
 }
 // Smaller registers standing around a clear processional way. The
 // broken keys lie furthest from the load-bearing reliefs.
 for(const s of steps){
    for(let i=0;i<7;i++){
       const a=s*(.51+i*(PI-1.02)/6),r=i%3?32.1:31.913
       const H=(i%3===1?11.6:i%3===2?6.33:17.11)+1.44*sin(3.042*i+1.36*s)
       const base=rim(a,r,y)
       stone(q,base,6.13,1.18,6.47,ash,a,.14)
       f.box(rim(a,r,y+H*.5),[6.03,H,6.31],0,a)
       tablet(v,rim(a,r,y+H*.5+.57),5.47,H-1.18,5.97,tones[(i+1)%4],a,12-i)
       block(b,a,r,y+H,5.98,.39,6.22,gilt)
       block(l,a,r,y+H+.22,4.289,.047,4.38,0x317675)
       const bank=s<0?[0,-1,2,1,-1,0,2][i]:[1,2,0,-1,2,1,-1][i]
       if(bank>=0)risers(p,a,r,y+H,bank)
    }
    for(let i=0;i<5;i++){
       const a=s*(.71+.428*i),r=18.8+R(-1.52,1.34),count=i%2?2:1
       stone(q,rim(a,r,y),6.85,.77,6.98,band,a,.18)
       f.box(rim(a,r,y+3*count),[6.84,6*count,6.98],0,a)
       for(let k=0;k<count;k++)tablet(v,rim(a,r,y+3.5+k*5.56),5.79,5.42,5.79,tones[2-(i%3)],a,3*i+k+(s<0?1:2))
       // An iron shoe grips the four corners. Gold and verdigris in
       // the recesses mark different banks of the great mechanism.
       for(const j of steps)for(const t of steps){
          const at=(u,z,h)=>[r*sin(a)+cos(a)*u+sin(a)*z,y+h,r*cos(a)+cos(a)*z-sin(a)*u]
          for(const h of [1.017,5.56*count+.372]){
             b.box(at(j*2.712,t*2.718,h),[.751,.72,.766],dark,a)
             b.box(at(j*2.742,t*2.742,h),[.808,.245,.81],i%2?verdigris:gilt,a)
             l.egg(at(j*2.902,t*3.135,h),[.091,.09,.074],i%2?jade:amber,h,0)
          }
       }
       // Deep copper ties hold the double stack together. Bolt heads,
       // shoes and indicator lights fit inside the surveyed stone plinth.
       if(count===2){
          const at=(x,h,d=3.003)=>[r*sin(a)+x*cos(a)-d*sin(a),y+h,r*cos(a)-x*sin(a)-d*cos(a)]
          for(const t of steps){
             const x=t*(i===3?1.93:1.38)
             b.box(at(x,6.141),[.436,9.626,.27],dark,a)
             g.box(at(x,6.135,3.146),[.143,9.123,.116],i===3?gilt:verdigris,a)
             for(let h of [1.846,6.246,10.523]){
                b.box(at(x,h,3.049),[.773,.724,.369],t===s?band:ash,a)
                g.beam(at(x,h,3.202),at(x,h,3.355),.213,gilt,.141,6)
             }
          }
          b.box(at(0,6.247,2.999),[5.639,.407,.21],dark,a)
          for(const t of steps)g.box(at(0,6.247+.179*t,3.131),[5.78,.069,.105],gilt,a)
          for(let k=-1;k<2;k++)l.box(at(.297*k,6.246,3.102),[.173,.149,.062],s*k>0?amber:jade,a)
       }
       // The north and south ends expose opposite sides of the drive.
       // Their caps remain inside the four iron feet used by the survey.
       if(i!==2){
          const yaw=a+(i<2?-1:1)*s*PI/2
          const at=[r*sin(a)+2.89*sin(yaw),y+3.5,r*cos(a)+2.89*cos(yaw)]
          if((s===1)===(i%2===0))governor(p,at,yaw,2.115,i<2?1:3)
          else register(p,at,yaw)
       }
       const top=y+5.56*count+.7
       block(b,a,r,top,5.92,.39,5.35,ash)
       for(let k=-1;k<=1;k++)block(l,a+k*.026,r,top+.213,.166,.076,3.96,jade)
    }
 }
 // Counterweights suspended in an uneven double ring. The oldest bank
 // is off-centre. Light catches its underside before its lettering.
 for(let i=0;i<10;i++){
    const a=i*tau/10+.24,r=11.6+R(-.49,.69)
    // The third guide passes over the tall register on the east side.
    // At the bottom of its stroke the entire shoe must clear that cap.
    const low=max(i===2?13.364:0,R(9.14,14.35))
    // A shoulder, narrow slide and iron shoe distinguish banks even
    // in silhouette. The throat travels with the stone on either side.
    const [width,H,D,neck]=[[4.14,5.76,4.74,2.64],[5.71,7.49,5.53,3.41],
       [5.39,4.24,5.23,1.99],[3.81,8.23,4.61,2.41],[5.57,6.43,5.56,3.78]][i%5]
    // Inside corners travel on the smallest radius. Size the casting
    // there, allowing for both projecting lips on the same sector.
    const W=min(width,2*(r-D*.5-.1)*Math.tan(PI/10)-.482)
    const foot=y+low-.225,lip=foot+H,shoulder=y+low+(i%5===3?9.12:8.31)
    const top=y+low+11.64
    const cast=(x,base,h,w,d,c,cap=false)=>tablet(m,rim(a,x,base+h/2),w,h,d,c,a,i+1,cap)
    if(i===1||i===4||i===8)ram(m,a,r,foot,H,W,D,i+1)
    else cast(r,foot,H,W,D,tones[(2*i+1)%4])
    cast(r+.14,lip-.12,shoulder-lip+.31,neck,neck+.17,band,true)
    cast(r,lip-.27,.48,W+.206,D+.18,i%2?gilt:verdigris,true)
    cast(r+.43,shoulder,top-shoulder,i%3?5.02:5.57,i%3?5.33:4.38,tones[i%4])
    if(i%5===2||i%5===0)cast(r+.12,lip+(shoulder-lip)*.58,.402,neck+1.01,neck+.98,gilt,true)
    const tip=rim(a,r+.25,y+low+10.34)
    const cap=rim(a,r*1.5,y+38.61)
    b.beam(tip,cap,.427,verdigris,.692,9)
    const joint=t=>tip.map((u,k)=>u+(cap[k]-u)*t)
    for(const f of [.169,.211,.697,.821]){
       b.beam(joint(f-.021),joint(f+.021),.906,f<.19?gilt:band,.864,12)
       l.beam(joint(f),joint(f+.012),.911,i%4===1?amber:jade,.911,12)
    }
    // Low sockets are flush with the mosaic, away from the through
    // path. They share the bearing of the stone hanging above them.
    const [x,,z]=rim(a,r,y)
    for(const h of [1.74,2.04]){
       annulus(b,x,y+.039,z,h,.211,dark,32)
       annulus(l,x,y+.044,z,h+.071,.026,i%4===1?amber:jade,32)
    }
    for(let k=0;k<6;k++){
       const t=k*PI/3
       b.box([x+1.793*sin(t),y+.061,z+1.793*cos(t)],[.194,.053,.562],gilt,t)
    }
    if(i%2===0)shaft(air,rim(a,r*.72,y+39.83),rim(a,r*.74,y-.1),1.811,6.7,0x02111a)
 }
 tablet(m,[0,y+18.24,0],10.1,10.28,10.1,tones[2],.21,14)
 tablet(m,[0,y+13.24,0],10.28,.69,10.28,gilt,.21,14,true)
 tablet(m,[0,y+12.49,0],7.04,1.22,7.04,verdigris,.21,14,true)
 tablet(m,[0,y+11.84,0],6.11,.48,6.11,gilt,.21,14)
 // Four bronze claws hold the suspended lens. Run their vertical ears
 // up over the square shoulder so the facing and rim move as one piece.
 const press=(x,z,h,w,d,v,c,lip=true)=>tablet(m,
    [x*cos(.21)+z*sin(.21),y+h,z*cos(.21)-x*sin(.21)],w,v,d,c,.21,14,lip)
 for(const s of steps)for(const t of steps){
    press(4.693*s,4.693*t,16.05,1.05,1.05,6.32,band)
    for(const h of [13.54,18.94])press(4.693*s,4.693*t,h,1.259,1.259,.353,gilt)
    press(3.69*s,3.69*t,12.958,1.219,1.219,.66,gilt)
    press(3.162*s,3.162*t,12.18,1.066,1.066,1.121,dark)
    press(2.77*s,2.77*t,11.698,.772,.772,.368,gilt)
 }
 for(const s of steps){
    press(0,4.24*s,12.944,5.62,.584,.757,verdigris)
    press(4.24*s,0,12.944,.584,5.62,.757,verdigris)
 }
 shaft(air,[0,y+11.98,0],[0,y-.6,0],.64,4.08,0x04141a)
 shaft(air,[0,y+11.97,0],[0,y-.41,0],.18,1.26,0x031116)
 // The main piston slides inside a broad upper bearing. The secondary
 // guides terminate at the ceiling instead of disappearing into air.
 disk(b,0,y+21.87,0,2.88,22.61,dark,32)
 for(let j=0;j<5;j++){
    const h=y+25.07+j*3.81,r=3.14+.29*j
    disk(b,0,h,0,r,.72,j%2?gilt:ash,32)
    hoop(l,[0,h+.26,0],r+.017,.079,j===1?amber:jade,32,true)
    for(let k=0;k<8;k++)block(b,k*PI/4,r+.027,h+.381,.712,.94,.383,verdigris)
 }
 for(const s of steps)for(const t of steps){
    const a=.21+(s<0?PI:0)+.717*t
    block(b,a,5.64,y+33.91,.393,23.1,.394,gilt)
 }
 for(let j=0;j<4;j++){
    const H=y+28.67+j*4.08,r=9.43+j*5.31
    lathe(b,[0,H,0],[[0,r-.5],[.39,r],[1.21,r],[1.5,r+.81],[3.99,r+.81]],ash,32)
    hoop(l,[0,H+.71,0],r+.023,.083,j%2?jade:azur,48,true)
    for(let i=0;i<24;i++)block(q,i*tau/24,r+1.21,H+2.62,r*.191,2.29,2.9,tones[i%4])
 }
 // A matching door lets the second room read as a destination instead
 // of a black rectangle at the end of a dark hall.
 for(const s of steps){
    const z=40.28*s
    arch(q,0,y,z,6.012,2.12,9.01,3.66,gray,0,23)
    for(const t of steps){
       const x=7.234*t
       stone(b,[x,y,z],2.62,3.12,4.31,band)
       f.box([x,y+6,z],[2.58,12,4.17],0)
       sconce(p,x,y+4.9,z-s*1.88,s===1?PI:0,true)
       tablet(v,[x*1.76,y+8,z],6.32,16.06,4.64,ash,0,t===s?8:11)
       f.box([x*1.76,y+8,z],[6.32,16.06,4.64],0)
    }
    seal(p,[0,y+15.43,z-s*1.94],2.21,-s,0,4)
 }
 for(let j=0;j<5;j++){
    const z=52.11+j*12.263
    arch(q,0,y,z,4.83,1.18,7.21,1.822,band)
    for(const s of steps){
       f.box([s*5.4,y+4,z],[1.23,8,1.82],0)
       sconce(p,s*5.34,y+4,z-1.01,PI,j===0)
       tablet(v,[5.89*s,y+6.05,z-5.16],7.12,11.38,.52,ash,PI/2,j+s+3)
       b.box([s*5.69,y+.29,z-5.16],[.71,.58,10.38],band)
    }
 }
 for(const k of [-1,1]){
    b.tube([[k*22,y+46,-18],[k*28,y+37,-9],[k*32,y+23,9],[k*39,y+12,8],[k*44,y+1.12,4]],
       [3.1,2.41,1.89,1.3,.27],0x453d2b,11,34,k,.128)
 }
}

// Both half-turns end on the same bridge. The brass cap threads around
// the outside, and the inspection lights alternate inside the turn.
function rails(p){
 const {r,a,z,n,half}=spiral
 const {aged:b,lamp:l,contact:f}=p
 const pos=(s,t,d,h)=>[s*d*sin(t),h,z-d*cos(t)]
 for(const s of steps)for(const [j,i] of [72,162,252].entries()){
    const t=a+(PI-2*a)*i/n,yaw=s*(PI/2-t),y=engine-(engine-deck)*i/n
    const [x,,z]=pos(s,t,r,y)
    const at=(u,h,d)=>[x+u*cos(yaw)+d*sin(yaw),y+h,z-u*sin(yaw)+d*cos(yaw)]
    yoke(p,at,yaw,j+1)
    for(const side of steps){
       const u=side*4.78
       for(const q of [b,f]){
          q.box(at(u,4.29,0),[.662,8.62,1.06],ash,yaw)
          q.box(at(u*.95,1.16,0),[1.17,.741,1.31],band,yaw)
       }
       for(const h of [1.58,5.61,6.18])b.box(at(u,h,0),[.818,.216,1.227],gilt,yaw)
    }
 }
 for(const s of steps)for(const side of steps){
    const d=r+side*(half-.36)
    const path=(u,h)=>pos(s,a+(PI-2*a)*u,d,engine-(engine-deck)*u+h)
    // A dressed stone parapet blankets the sawteeth of the structural
    // blocks. Stay inside the lamp base and leave the step survey alone.
    const profile=[[-.415,-.214,dark],[-.415,.103,band],[-.41,.148,gilt],
       [-.407,.213,verdigris],[-.405,1.067,ash],[-.422,1.126,band],
       [-.415,1.192,gilt],[-.411,1.284,verdigris],[-.338,1.318,ash],
       [.336,1.318,band],[.41,1.278,dark]]
    for(let j=0;j<=108;j++){
       const t=j/108,theta=a+(PI-2*a)*t,h=engine-(engine-deck)*t
       for(const [offset,v,c] of profile)b.point(pos(s,theta,d+side*offset,h+v),c,.786+.176*cos(.8*j)+.237*sin(2.3*j))
       if(j)b.strip(profile.length,false)
    }
    // The cap is not used to resolve steps, so a continuous rake can
    // rest on the risers without vibrating the running camera.
    const curve=Array.from({length:43},(_,i)=>path(i/42,1.309))
    b.tube(curve,[.147,.147],side<0?gilt:gray,6,78,0,0)
    for(let i=0;i<n;i+=9){
       const q=path(i/n,1.362)
       const u=-s*(a+(PI-2*a)*i/n)
       b.box(q,[.29,.235,.73],band,u)
       if(i%18===0||side<0)l.box([q[0],q[1]+.123,q[2]],[.143,.034,.42],side<0?azur:amber,u)
       const marker=side===1?[0,72,162,252].indexOf(i):0
       if(i%18===0){
          // A cast strap turns over the stone coping. Its face carries
          // a small eye in the light of the next beacon.
          const eye=(v,h)=>pos(s,-u*s,d-side*v,engine-(engine-deck)*i/n+h)
          b.box(eye(.41,.653),[.343,1.25,.078],band,u)
          b.box(eye(.44,.962),[.251,.433,.062],gilt,u)
          l.box(eye(.477,.964),[.086,.19,.021],side<0?jade:amber,u)
       }
       if(marker>0)signal(p,q,u,marker)
       else if(i%36===0&&i){
          const H=1.17+(side<0?.0:.68)
          const top=path(i/n,H+1.27)
          b.beam(q,top,.334,ash,.216,7)
          const from=path(i/n,H+1.261)
          l.beam(from,path(i/n,H+1.83),.181,side<0?azur:amber,.151,8)
          b.beam(path(i/n,H+1.83),path(i/n,H+2.06),.27,gilt,.03,8)
       }
    }
 }
 for(const s of steps){
    for(let i=0;i<=12;i++){
       const v=112+i*5.76
       const x=s*5.54
       b.box([x,deck+1.259,v],[.96,.187,4.61],band)
       l.box([x,deck+1.365,v],[.093,.066,3.97],jade)
       if(i%3===1){
          stone(b,[x,deck+1.24,v],.69,1.05,.7,gilt)
          l.box([x,deck+2.518,v],[.39,.61,.39],amber)
          b.box([x,deck+2.862,v],[.614,.16,.613],verdigris)
       }
    }
 }
}
function axle(p,z){
 const {aged:b,stone:q,gold:g,lamp:l,mist:m}=p
 // The bearings are supported from the ceiling. There is no second
 // crystal in the shaft, only a worn bronze counterweight and its drum.
 lathe(b,[0,0,z],[[8,.03],[10,2.19],[11.87,3.8],[12,5.17],[14.75,5.11],[16.45,4.45],[21,4.51],
    [22.3,7.77],[24,8.2],[28,8.2],[32.67,5.12],[34,4.82],[35.83,10.87],[37,12.32],[44.83,12.27],
    [46.7,10.88],[48.13,9.1],[49.4,9.36],[50.11,12],[52,13.2],[54.5,13.2],[60,16.81],[62,24.17],[66.5,25.08]],0x6e725b,40)
 for(const [y,r] of [[13.8,5.13],[21.7,6.65],[26.22,8.32],[34.47,6.28],[36.77,12.3],[43.72,12.31],[46.52,11.03],[51.1,12.63],[60.39,18.1]]){
    for(const h of [-.42,.46])hoop(b,[0,y+h,z],r,.176,band,48,true)
    hoop(l,[0,y,z],r+.085,.111,y===43.72?amber:jade,54,true)
 }
 for(let i=0;i<32;i++){
    const a=i*PI/16
    const s=i%2
    block(q,a,12.64,40.3,1.96,5.84,1.43,s?ash:band,z)
    block(b,a,13.45,40.72,.969,4.84,.28,dark,z)
    block(l,a,13.61,s?41.91:39.5,.286,s?1.36:1.63,.095,s?jade:amber,z)
    block(b,a,8.66,24.82,1.276,3.79,1.27,s?band:gilt,z)
    block(g,a,9.21,24.82,1.16,.52,.32,gilt,z)
    if(s){
       block(q,a,14.13,53.1,2.41,4.44,4.87,band,z)
       b.beam(rim(a,11.49,34.17,z),rim(a,5.06,15.06,z),.64,gray,.217,6)
       b.beam(rim(a,9.78,31.38,z),rim(a,6.89,33.61,z),.278,gilt,.71,7)
       b.beam(rim(a,15.141,54.02,z),rim(a,32.24,65.74,z),.53,verdigris,1.32,6)
    }
 }
 // A few vanes of the oldest gear have slipped from the circle.
 for(let i=0;i<20;i++){
    if(i===3||i===13||i===14)continue
    const a=i*tau/20
    block(b,a,13.67,35.48,2.1,2.67,4.17,gilt,z)
    block(q,a,15.68,35.11,2.43,3.52,1.53,ash,z)
    block(l,a,16.479,35.21,.844,.212,.127,jade,z)
 }
 for(const r of [16.53,17.31,17.98])hoop(b,[0,35.77,z],r,.24,verdigris,60,true)
 for(let i=0;i<5;i++){
    const a=tau*i/5
    shaft(m,rim(a,3.1,14.26,z),rim(a,5.2,deck-10,z),1.4,7.34,0x010e14)
 }
}
export function wheelRoom(p){
 const {stone:q,aged:b,mist:m,lamp:l,script:v}=p
 const {z}=spiral,R=rng(1621)
 axle(p,z)
 rails(p)
 // The wall between the upper door and the lower wheel hides the gap
 // between the two levels when looking across the turn.
 b.box([0,18.27,104.1],[15.19,49.86,1.24],dark)
 b.box([0,60.97,104.1],[15.4,9.86,1.24],dark)
 b.box([0,-31.12,104.1],[15.4,23.63,1.24],dark)
 for(const s of steps){
    b.box([s*7.46,7.63,103.716],[1.65,114.51,3.61],band)
    for(let j=0;j<4;j++)tablet(v,[s*3.422,2.09+j*10.88,104.93],6.339,10.42,.573,0x496169,0,4+j)
 }
 for(let i=1;i<28;i++){
    const a=PI+tau*i/28
    const tall=R(.7,1.6)
    for(let j=0;j<5;j++){
       const h=deck-11.28+j*19.93
       tablet(v,rim(a,47.39,h,z),8.076,18.34,1.89,0x43595d,a,(i+3*j)%15)
       block(b,a,46.65,h+9.512,10.623,1.26,2.97,band,z)
    }
    const t=a+PI/28
    block(q,t,46.473,11.09,1.863,108.2,3.53,ash,z)
    block(b,t,44.614,11.39,.921,106.83,.53,dark,z)
    if(i%4!==0){
       const y=R(11,41)
       block(l,t,44.29,y,.233,24*tall,.147,i%5===0?amber:jade,z)
    }
    if(i%3===0){
       const d=rim(a,39.87,62.75,z)
       shaft(m,d,rim(a+.17,31.4,-20,z),1.32,7.32,i===18?0x130a02:0x02121e)
    }
    if(i%4===1){
       b.beam(rim(a,46.1,64.34,z),rim(a,20.32,62.26,z),1.74,band,1.2,7)
       b.beam(rim(a,43.8,58.58,z),rim(a,26.41,62.44,z),.81,ash,.68,6)
    }
 }
 for(const s of steps){
    for(let j=0;j<5;j++){
       const a=s*(PI*.29+j*.334),r=23.86+R(-1.78,1.17)
       const x=r*sin(a),Z=z+r*cos(a)
       const d=R(.59,1.42)
       b.beam([x,deck-22,Z],[x,65.79,Z],d,0x5c5949,d*.823,9)
       for(const h of [-25,-9,3,31,54.52]){
          disk(b,x,h,Z,d*1.42,1.84,band,12)
          disk(l,x,h+1,Z,d*1.464,.141,j%2?azur:jade,12)
       }
       if(j%2){
          const path=[[x,67,Z],[x+s*2.5,54.54,Z-3],[x-s*2.49,41.9,Z+3],[x+s*1.2,32,Z+1.3],
             [x-s*3.34,17,Z-1.26],[x-s*1.6,5,Z+6],[x+s*2.12,-12,Z+4.7],[x+s*8,-26,Z+5.73]]
          b.tube(path,[1.781,1.219,1.856,1.327,.91,.847,.98,.417],0x605437,11,64,j,.14)
          for(let k=0;k<3;k++){
             const t=path[k+2]
             b.tube([t,[t[0]+R(1,3)*s,t[1]-4.17,t[2]-.82],[t[0]+R(4,7)*s,t[1]-11.66,t[2]+2.61],[t[0]+s*5.8,t[1]-19.22,t[2]+3.46]],
                [.36,.29,.17,.025],0x514928,7,23,k,.12)
          }
       }
    }
    // Long, swept portal locks and a quiet blue crown on the lower side.
    stone(q,[6.202*s,deck,111.88],1.98,14.82,3.34,ash)
    sconce(p,s*5.811,deck+4.651,113.669,0)
    b.beam([5.42*s,deck+14.61,111.88],[5.42*s,deck+23.53,111.88],.52,band,.163,6)
 }
 arch(b,0,deck,112.821,5.48,1.97,7.48,2.49,ash)
 for(let i=0;i<3;i++){
    const y=deck+15.62+i*.48
    b.box([0,y,112.17],[9.71-i*.48,.46,4.16],i===2?gilt:band)
 }
 l.tube(Array.from({length:27},(_,j)=>[5.82*cos(j*PI/26),deck+7.472+5.82*sin(j*PI/26),114.093]),[.083,.083],0x5ec3c7,6,36,0,0)
 // A root has split the left keystone, reached the bridge and
 // worked around the fixed lamp. The wheel still lifts behind it.
 const stem=[[3.2,26,105],[-1.4,20,109],[-2.7,16.3,113.9],[-4.38,14.05,114.25],
    [-5.94,11.72,114.04],[-5.96,9.28,114.47],[-6.61,6.53,114.02],[-6.17,3.58,114.24],[-5.71,1.71,114.27],[-5.81,.065,117.7]]
 const root=(f,k=0)=>{
    const i=Math.min(8,Math.floor(f)),s=f-i
    const [x,h,d]=stem[i].map((v,j)=>v+(stem[i+1][j]-v)*s)
    const w=.719-.058*f
    return [x+w*Math.sin(f*2.86+k),deck+h,d+w*Math.cos(f*2.86+k)]
 }
 b.tube(stem.map(([x,h,d])=>[x,deck+h,d]),[1.16,1.08,.69,.66,.558,.482,.424,.334,.203,.011],0x534832,12,63,31,.119)
 for(let k=0;k<6;k++){
    const start=.37+.577*k
    const twig=Array.from({length:36},(_,i)=>root(start+i/35*(8.97-start),k*2.043))
    b.tube(twig,[.177,.216,.149,.13,.077,.021],k%3?0x655932:0x434332,6,59,k,.076)
 }
 // Lamp glass and brass dogs sit clear of the walkway and door track.
 for(let j=0;j<17;j++){
    const t=(j+.5)*PI/17
    const key=r=>[r*cos(t),deck+7.48+r*sin(t),114.15]
    b.beam(key(5.68),key(6.29+(j%4===0?.4:0)),.154,gilt,.239,6)
    if(j%4===0)l.beam(key(5.81),key(6.54),.161,j===8?amber:jade,.193,6)
 }
 for(const s of steps){
    b.box([s*4.69,deck+.006,146.28],[.32,.013,68.26],gilt)
    for(let i=0;i<17;i++){
       const d=114.56+4*i
       b.box([s*4.49,deck+.017,d],[.64,.018,.64],band,PI*.25)
       l.box([s*4.49,deck+.03,d],[.21,.013,.21],i%4?0x386b70:azur,PI*.25)
    }
 }
 for(let j=0;j<7;j++)annulus(b,0,deck-21.736,z,2.42+4.778*j,2.16,band)
}
