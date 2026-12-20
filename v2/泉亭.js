import * as T from 'three'
import {v,PI,TAU,rng,polar,sin,cos,max,min} from './造型.js'

// The intake and the drinking side of a spring meet at the same sill.
// Use the local frame of the original aqueduct. +z points downstream.
export const plantings=[]
export function fountain(W,A,H,w,h,r,id){
  const {put,tint,cyl,beam,lathe,box,sweep,oval}=W
  const seed=rng(41633+id*2713)
  const C=polar(r,A,H),U=polar(1,A+PI/2,0),N=polar(1,A,0),Y=v(0,1,0)
  const pt=(x,y,z)=>C.clone().addScaledVector(U,x).addScaledVector(N,z).addScaledVector(Y,y)
  const block=(x,y,z,l,t,d)=>box(pt(x,y,z),l,t,d,A)
  const strip=(rows)=>{
     const q=rows[0].length
     for(let k=0;k<q;k++)put(W.skin(rows.map(row=>[row[k],row[(k+1)%q]]),false,false))
     for(const side of [0,rows.length-1]){
        const pts=rows[side],indices=[]
        for(let j=1;j<q-1;j++)indices.push(0,j,j+1)
        put(W.raw(pts.flatMap(p=>p.toArray()),indices))
     }
  }
  const ring=(x,y,z,R,thick,n=40)=>put(new T.TorusGeometry(R,thick,7,n),pt(x,y,z),A)
  const disc=(x,y,z,radius,d,seg=32)=>beam(pt(x,y,z),pt(x,y,z-d),radius,radius,seg)
  const small=id===2,g=small?.715:id===1?.919:1
  const back=-.535
  const hx=w*.5,low=small?-.423:-.456
  const stone=id===1?'chalk':small?'paver':'slab'
  const accent=id===0?'patina':id===1?'oldGold':'pipe'
  const colour=id===0?'oldGold':id===1?'pipe':'bronze'
  // Water side. Deep ribbed shutters pick up a reflection just above
  // the water. They are not a doorway into the building.
  tint('recess')
  block(0,h/2-.09,-.419,w+.617,h+.066,.252)
  tint('harbour')
  block(0,.49*h-.049,-.268,w+.014,h-.173,.035)
  for(let k=-7;k<=7;k++){
     const x=k*hx/7.236,edge=Math.sqrt(1-(x/hx)**2)
     const top=h-.289-.46*hx*(1-edge)
     tint(k%3===0?'bronze':'pipe')
     block(x,top*.49,-.211,k%3===0?.039:.022,top+.049,.071)
     tint('oldGold')
     block(x,.115,-.175,.044,.115,.054)
  }
  tint('patina')
  for(let y of [.214,.442*h,.69*h]){
     block(0,y,-.18,w+.052,.054,.055)
     for(let k=-6;k<=6;k+=3){
        tint('bronze')
        oval(pt(k*hx/7.236,y,-.145),.019,.018,.009,A,0)
     }
     tint('patina')
  }
  // An outer face of individual pressure stones and stepped reveals.
  const m=small?5:7
  const nh=(h-.051)/m
  for(let j=0;j<m;j++){
     const span=w+.674
     const parts=j%2?5:4
     for(let k=0;k<parts;k++){
        const L=span/parts
        tint(seed()<.19?'stone':stone)
        block(-span/2+L*(k+.5),.5*nh+nh*j-.043,back+.026+seed(-.009,.007),L-.005,nh-.005,.122)
     }
  }
  tint('slab')
  block(0,-.169,-.315,w+1.112,.402,.862)
  tint('paver')
  block(0,-.039,-.621,w+.913,.088,.389)
  tint(accent)
  block(0,.012,-.641,w+.576,.038,.252)
  const cornice=h-.097
  tint('stone');block(0,cornice-.159,-.521,w+.972,.139,.269)
  tint('chalk');block(0,cornice-.069,-.501,w+1.127,.062,.393)
  tint(accent);block(0,cornice-.042,-.673,w+1.124,.038,.082)
  // Square bed, fluted shafts and separate abaci.
  for(let sign of [-1,1]){
     const x=sign*(hx+.219)
     const p=pt(x,0,-.661)
     tint(stone)
     block(x,.083,-.736,.347,.828,.618)
     block(x,h-.382,-.531,.342,.498,.317)
     tint('chalk')
     const base=.179,top=h-.421
     lathe(p,[[.212,-.044],[.241,.022],[.208,.088],[.174,.111],[.171,base],[.138,base+.036],[.117,top],[.172,top+.064],[.182,top+.101],[.235,top+.163],[.224,top+.217]],14)
     for(let i=-3;i<=3;i++){
        const dir=polar(1,A+PI+i*TAU/14,0)
        beam(p.clone().addScaledVector(Y,base+.053).addScaledVector(dir,.131),
             p.clone().addScaledVector(Y,top).addScaledVector(dir,.111),.017,.012,6)
     }
     tint(accent)
     for(let y of [base+.039,top,top+.107])cyl(p.clone().addScaledVector(Y,y),y>top?.195:.148,y>top?.187:.154,.029,14)
     tint('oldGold')
     block(x,top+.168,-.668,.451,.061,.441)
     // A moulded seat projects from each cheek.
     const out=sign*(hx+.377)
     tint('paver');block(out,.566,-.724,.23,.099,.862)
     tint(accent);block(out,.646,-1.038,.137,.066,.169)
     tint('bronze');oval(pt(out,.696,-1.038),.057,.068,.057,A,1)
     tint('patina');block(out,.131,-1.102,.179,.497,.069)
     for(let k=0;k<2;k++){
        tint('bronze');ring(out,.038+k*.229,-1.142,.045,.012,14)
        tint('ceramic');disc(out,.038+k*.229,-1.11,.033,.041,14)
     }
     tint('paver');block(out,-.21,-.812,.267,.119,.716)
     tint('bronze');block(out,.512,-.766,.211,.046,.781)
     if(!small)plantings.push({a:A+PI,x:out,W:pt,b:.617,z:-1.079,sign,spread:.756})
  }
  // Alternating arch stones above a recessed circular clock of the winds.
  const R=min((w+.023)*.454,h*.356),cy=small?.515:.718
  const centre=cy+.054*g
  const arc=(r,a,z)=>pt(r*sin(a),centre+r*cos(a),z)
  const n=id===0?19:15
  const K=R+.074*g
  for(let k=0;k<n;k++){
    const a=(k+.5-n*.5)*PI/n
    const keystone=k===(n-1)/2
    tint(keystone?'chalk':k%5===3?'paver':stone)
    const broad=keystone?.119*g:.087*g
    const lip=keystone?-.732:-.701+.003*sin(487*a)
    strip(Array.from({length:5},(_,j)=>{
       const th=a+(j-2)*.25*(PI/n-.007)
       return [arc(K-broad,th,-.567),arc(K+broad,th,-.567),arc(K+broad,th,lip+.012),
            arc(K+broad-.011,th,lip),arc(K-broad+.011,th,lip),arc(K-broad,th,lip+.012)]
    }))
    if(k%2||keystone){
       tint(accent)
       disc(K*sin(a),centre+K*cos(a),keystone?-.733:-.697,keystone?.048*g:.021*g,.021,10)
    }
  }
  tint('recess');disc(0,centre,-.551,R*1.028,.071,60)
  tint('harbour');disc(0,centre,-.61,.869*R,.052,54)
  tint(accent);ring(0,centre,-.639,.909*R,.038*g,60)
  tint(colour);ring(0,centre,-.666,.686*R,.015*g,60)
  const arms=id===0?8:id===1?7:4
  for(let k=0;k<arms*6;k++){
     const a=TAU*k/(arms*6)
     const long=k%3===0
     tint(long?'inlay':'bronze')
     beam(arc(R*(long?.738:.766),a,-.65),arc(R*.856,a,-.651),long?.015:.007,long?.01:.006,5)
  }
  for(let i=0;i<arms;i++){
     const a=i/arms*TAU+(id===1?PI/6:0)
     const tip=arc(R*(i%2?.529:.667),a,-.679)
     const ridge=arc(R*.341,a,-.731)
     const left=arc(.186*R,a-1.174/arms*2.6,-.672),right=arc(.186*R,a+1.174/arms*2.6,-.672)
     const foot=arc(.046*R,a,-.676)
     tint(colour);put(W.raw([...tip.toArray(),...left.toArray(),...ridge.toArray(),...foot.toArray(),...right.toArray()],[0,2,1,1,2,3,3,2,4,4,2,0]))
     tint(accent)
     if(id===1){
        tint('bronze')
        const path=Array.from({length:15},(_,j)=>{
           const t=j/14
           return arc(R*(.116+.531*sin(PI*t)),a+.291*cos(PI*t),-.706)
        })
        sweep(path,[.011,.019,.013,.011],7,15)
     }
     const q=a+PI/arms,stem=arc(.549*R,q,-.672)
     beam(arc(R*.135,q,-.673),stem,.017,.009,6)
     oval(stem,.021*g,.022*g,.017*g,A,1)
  }
  tint('bronze');ring(0,centre,-.721,R*.176,.032*g,32)
  tint(id===0?'ceramic':'inlay');oval(pt(0,centre,-.733),.171*R,.171*R,.095*g,A,2)
  if(id===0){
     tint('inlay')
     const corners=[[0,.092],[.066,0],[0,-.092],[-.066,0]]
     for(let j=0;j<4;j++){
        const [x,y]=corners[j],[u,v]=corners[(j+1)%4]
        const path=Array.from({length:8},(_,k)=>{
           const X=x+(u-x)*k/7,Y=y+(v-y)*k/7
           const Z=.095*Math.sqrt(max(.001,1.-(X*X+Y*Y)/(.171*R)**2))
           return pt(X,centre+Y,-.734-Z)
        })
        sweep(path,[.006,.0049,.006],6,8)
     }
     oval(pt(0,centre,-.831),.015,.021,.013,A,1)
  }
  for(let s of [-1,1]){
     if(!small){
       tint('chalk')
       // Split a shell into three curved vanes with bronze inlays.
       for(let k=0;k<3;k++){
          const point=(t,offset,z)=>{
             const u=.314+t*(.648-.142*k),v=.067+.297*t*t+.167*k*(.213+.566*t)
             const f=.066*(.17+.83*sin(PI*t)**.58)*offset
             return pt(s*(u+.075*cos(t*1.875)-f*t)*g,(v+f)*g,z)
          }
          tint(k===1?'paver':'chalk')
          strip(Array.from({length:14},(_,j)=>{
             const t=j/13
             return [point(t,-1,-.594),point(t,1,-.594),point(t,1,-.667),point(t,.07,-.709),point(t,-1,-.667)]
          }))
          tint(colour)
          sweep(Array.from({length:8},(_,j)=>point(j/7,0,-.709)),[.009,.012,.01,.003],6,12)
       }
       tint('oldGold');ring(s*.703,.131,-.711,.051,.013,16)
       tint('ceramic');disc(s*.703,.131,-.584,.046,.138,14)
     }
     // Bronze weather vanes stand on either side of the dome.
     const x=s*(hx+.478)
     tint('bronze');block(x,h+.199,-.311,.184,.066,.146)
     tint('oldGold');lathe(pt(x,h+.212,-.311),[[.072,0],[.064,.032],[.023,.097],[.019,.187],[0,.266]],10)
  }
  // Three different skylines. The southern spring carries a shallow
  // copper cupola. A ribbed barrel roof protects the outlets on the west.
  const tb=h+.174
  if(id===0){
     tint('slab');block(0,tb+.077,-.041,1.861,.193,1.034)
     tint('chalk');cyl(pt(0,tb+.146,-.035),.655,.68,.137,16)
     tint('patina')
     const profile=[[.678,.214],[.681,.277],[.63,.318],[.618,.401],[.501,.536],[.327,.633],[.125,.697],[0,.706]]
     lathe(pt(0,tb,-.035),profile,30)
     tint('oldGold')
     for(let k=0;k<15;k++){
       const radial=polar(1,k*TAU/15,0)
       const start=pt(0,tb,-.035)
       const path=profile.slice(2,-1).map(([r,h])=>start.clone().addScaledVector(Y,h+.005).addScaledVector(radial,r+.011))
       sweep(path,[.019,.019,.017,.017,.013],6,10)
     }
     lathe(pt(0,tb,-.035),[[.137,.667],[.126,.734],[.051,.788],[.049,.843],[0,.976]],16)
     tint('chalk')
     for(let s of [-1,1]){
       block(.912*s,tb+.112,-.041,.239,.246,.955)
       tint('bronze');block(.911*s,tb+.222,-.04,.261,.036,1.03);tint('chalk')
     }
  }else if(id===2){
     const row=(a,u)=>pt(u,tb+.381*sin(a),.51*cos(a))
     tint('verdigris')
     const points=Array.from({length:18},(_,i)=>[row(PI*i/17,-.846),row(PI*i/17,.846)])
     put(W.skin(points,false,false))
     for(let i=-2;i<=2;i++){
        const x=i*.417
        tint(i%2?'pipe':'oldGold')
        sweep(Array.from({length:15},(_,j)=>row(PI*j/14,x)),Array(15).fill(.021),6,20)
        if(Math.abs(i)===2){
           const face=[pt(x,tb-.009,0),...Array.from({length:18},(_,j)=>row(PI*j/17,x))]
           tint('slab')
           put(W.raw(face.flatMap(q=>q.toArray()),Array.from({length:17},(_,i)=>[0,i+1,i+2]).flat()))
        }
     }
     tint('bronze')
     block(0,tb+.381,0,1.771,.05,.048)
  }else{
     tint('paver')
     for(let k=0;k<9;k++){
        const p=seed(-.037,.027)
        block((k-4)*.212,tb+.049+p,.034,.197,.157+p,.631+seed(.04,.28))
     }
     for(let s of [-1,1]){
        tint('slab');block(s*.906,tb+.129,.02,.331,.29,.503)
        tint('verdigris');block(s*.906,tb+.27,.02,.36,.084,.566)
     }
  }
  // A foreshortened stone cistern. Its outer lip, copper binding and
  // separate stones follow the same ellipse. The middle spill sits at a
  // different height on each fountain.
  const L=small?.583:id===0?.897:.764
  const depth=small?.475:.74,cz=-.598
  const fill=small?-.134:-.239
  const B=fill-.116
  const profile=(s,d,z=0)=>pt(sin(s)*(L+d),z,cz-cos(s)*(depth+d))
  const foot=(-.5*PI),blocks=small?11:17
  for(let k=0;k<blocks;k++){
     const start=foot+PI*k/blocks+.0027,end=foot+PI*(k+1)/blocks-.0027
     const edge=seed(-.002,.006)
     const wrap=(lo,hi,dx,dz)=>{
        const rows=Array.from({length:5},(_,j)=>{
           const a=start+(end-start)*j/4
           return [profile(a,dx,lo),profile(a,dz,lo),profile(a,dz,hi),profile(a,dx,hi)]
        })
        put(W.skin(rows))
        for(let i of [0,4])put(W.raw(rows[i].flatMap(p=>p.toArray()),[0,1,2,2,3,0]))
     }
     tint(k%5===3?'stone':'slab')
     wrap(low,fill+.027,-.014,.081)
     tint(k%3?'chalk':'paver')
     wrap(fill+.017,fill+.059+edge,-.036,.104)
     tint(accent);wrap(fill-.036,fill-.017,.067,.09)
     if(k%3===1){
        const a=(end+start)/2
        tint('bronze');oval(profile(a,.078,fill-.068),.033,.033,.028,A,1)
     }
  }
  // An opaque bed under the water closes the basin in the portable copy.
  const disk=(y,dz)=>{
     const points=[pt(0,y,cz),...Array.from({length:51},(_,j)=>profile(foot+PI*j/50,dz,y))]
     put(W.raw(points.flatMap(q=>q.toArray()),Array.from({length:50},(_,i)=>[0,i+2,i+1]).flat()))
  }
  tint('slab');disk(B,.018)
  tint('springPool');disk(fill,.013)
  const jets=id===1?[-.223,.223]:[0]
  for(const x of jets){
     const jH=small?.132:.199
     tint('patina');disc(x,jH,-.617,.11,.175,12)
     tint('oldGold');ring(x,jH,-.773,.093,.021,16)
     tint('pipe')
     beam(pt(x,jH,-.731),pt(x,jH-.01,-.875),.056,.039,14)
     tint('bronze');ring(x,jH-.009,-.874,.033,.012,17)
     const fall=small?.152:.217
     const water=(t,side)=>pt(x+side,jH-.012-.029*t-(jH-.04-fill)*t*t,-.868-fall*t)
     tint('springVein')
     sweep(Array.from({length:13},(_,j)=>water(j/12,0)),Array.from({length:13},(_,j)=>.025-.011*j/12),10,19)
     for(let s of [-1,1]){
        const side=Array.from({length:8},(_,j)=>water(.21+.804*j/7,s*(.004+.0021*j)))
        sweep(side,[.008,.008,.004],5,10)
     }
     oval(water(.998,0),.045,.017,.055,A,1)
     for(let i=0;i<41;i++){
        const u=seed(0,TAU),d=seed(.019,.087)
        const p=water(1,0).add(polar(d,u,seed(-.011,.049)))
        const rad=seed(.002,.011)
        oval(p,rad,rad*seed(.628,1.68),rad,A,0)
     }
  }
  const a=A+PI
  if(!small)plantings.push({W:pt,a,b:tb+.04,z:-.522,sign:1,x:id===0?-.981:.744,spread:1.64})
  plantings.push({W:pt,a,b:tb+.05,z:-.617,sign:-1,x:id===0?.917:-.685,spread:id===1?1.49:.926})
  for(let s of [-1,1])plantings.push({W:pt,a,b:fill+.048,z:-.719,sign:s,x:s*L,spread:.341})
  tint('stone')
}

// Roots start behind the coping and wrap over the projecting nose of it.
// Keep the runoff channel in front of the ironwork clear.
export function wellIvy(S){
 const rand=rng(785115),owner='wellGarden'
 const shades=[0x618231,0x769c36,0x47672d,0x8bb538,0x517832]
 const settle=()=>shades[Math.floor(rand()*shades.length)]
 for(const {W,x,a,b,z,spread,sign} of plantings){
    const num=Math.floor(spread*7.21)+3
    const coping=b>1?-.742:b>.42?-1.183:-.792
    const deep=b>1
    for(let i=0;i<num;i++){
       const dx=x+rand(-.21,.24)*spread
       const length=rand(.217,.914)*spread
       const turns=rand(4.,7.13),blur=rand(-.132,.119)
       const nodes=[W(dx,b-.091,z+.202),W(dx,b+.024,z+.097),W(dx,b+.025,coping+.058)]
       const N=Math.ceil(9+length*9.41)
       for(let j=0;j<N;j++){
          const u=j/(N-1),drift=(.084*sin(u*turns)+blur)*sign*u
          const bump=rand(.036,.078)*Math.sqrt(u)
          nodes.push(W(dx+drift,b+.016-length*u,coping-bump+min(u,.32)*.084))
       }
       S.tendril(owner,nodes,.006+.0063*spread)
       for(let k=2;k<nodes.length;k++){
          const u=k/nodes.length
          if(rand()<.129)continue
          const p=nodes[k],dir=a+rand(-.18,.19),size=rand(.022,.065)*(1.-.47*u)
          S.ivy(owner,p,dir,(k%2?1:-1)*rand(.38,1.16),size*1.05,1.57*size,settle(),rand(.668,1.23))
          if(k<4||k%7===0)S.frond(owner,p,polar(.795,a,.183),size*3.631,a+rand(-1.2,1.18),rand(.71,1.27),settle())
          if(rand()<.112)S.bloom(p,dir,rand(.009,.023),deep?0xc4c6ff:0xfffbea,owner)
       }
    }
 }
}
