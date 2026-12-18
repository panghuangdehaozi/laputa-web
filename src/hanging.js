import * as T from 'three'
const {cos,sin,PI:pi,hypot,abs,max,min,pow,floor}=Math
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const round=(radius,a,y)=>v(radius*sin(a),y,radius*cos(a))
const clamp=(a,x=0,y=1)=>max(x,min(y,a))
// Sweep grooved, tapered cross sections along a curve. Each smaller root
// starts inside its parent, whose centreline is sampled in arc length.
export function hanging({blocks,geom,obstacles}){
 let seed=1329437
 const r=(a=0,b=1)=>{seed=(seed*1664525+1013904223)>>>0;return a+(b-a)*seed/4294967296}
 let positions=[],normals=[],ink=[],uv=[],indices=[]
 const commit=()=>{
   if(!indices.length)return
   blocks.push(geom({position:[positions,3],normal:[normals,3],ink:[ink,4],uv:[uv,2]},indices))
   positions=[];normals=[];ink=[];uv=[];indices=[]
 }
 function thread(pts,w,taper=1.05,aged=1){
   if(w>.17&&pts.length>3){
     const amount=clamp(.17*w,.067,.219)
     pts=pts.map((p,i)=>i===0||i===pts.length-1?p:p.clone().lerp(pts[i-1].clone().lerp(pts[i+1],.5),amount))
   }
   const curve=new T.CatmullRomCurve3(pts)
   curve.arcLengthDivisions=max(24,pts.length*6)
   let len=curve.getLength(),n=clamp(Math.round(len/(w>.44?.89:.69)),6,112)
   let divisions=w>.82?10:w>.39?8:w>.15?6:4
   const {normals:normal,binormals:B}=curve.computeFrenetFrames(n,false)
   let base=positions.length/3,dye=r(.86,1.12)*aged,ph=r(0,2*pi),yaw=r(-2.3,2.3),rep=w>1.13?2:1
   let U=r(),V=r(),k=2*pi*rep
   for(let i=0;i<=n;i++){
      let t=i/n,p=curve.getPointAt(t)
      let twist=ph+t*yaw+.35*sin(t*6+ph)
      let h=(1+.058*sin(t*34+ph)+.1*sin(t*19+ph*.79)+.054*cos(t*57))*(.018+.982*pow(1-t,taper))
      let sh=(.696+.304*clamp(t*8))*(.88+.12*min(1,w*2))*.95
      for(let j=0;j<=divisions;j++){
        let a=2*pi*j/divisions,grat=sin(3*a+.93*twist)+cos(5*a+1.71*t+ph)
        let d=w*h*(1+.091*grat)
        let N=v().addScaledVector(normal[i],cos(a+twist)).addScaledVector(B[i],sin(a+twist))
        let q=p.clone().addScaledVector(N,d)
        positions.push(q.x,q.y,q.z)
        normals.push(N.x,N.y,N.z)
        ink.push(dye*sh*(1+.074*grat),clamp(w),0,2.052)
        uv.push(U+rep*j/divisions,V+len*t/(4.85+2*w))
        if(i&&j){
          let p=base+(divisions+1)*i+j
          indices.push(p-divisions-2,p-divisions-1,p,p-divisions-2,p,p-1)
        }
      }
   }
   return curve
 }
 // A side fork initially follows its parent, bows outward and then turns
 // to the vertical. A few root tips part into two smaller, uneven strands.
 function offshoot(c,f,a,run,depth,out,w,level=0){
    let p=c.getPointAt(f),x=round(1,a+pi*.5,0),z=round(1,a,0),p0=p.clone()
    let swing=r(-.13,.16),theta=r(0,6.28)
    let l=hypot(run,depth,out),n=max(5,Math.ceil(l/2.23))
    let pts=[p0]
    for(let i=1;i<=n;i++){
       let t=i/n,b=.12*t+.88*sin(t*pi*.49),pull=depth*(t*.55+.45*t*t)
       let jitter=min(t*4,1)*min(l*.146,1)
       let offset=run*b+jitter*(r(-.531,.531)+.73*sin(t*6.78+theta))
       let cross=out*b+jitter*(r(-.418,.418)+.51*cos(t*8.68+theta))
       let q=p.clone().addScaledVector(x,offset).addScaledVector(z,cross)
       q.y-=pull+swing*depth*sin(pi*t)+r(-.44,.44)*jitter
       pts.push(q)
    }
    let child=thread(pts,w,r(.83,1.39))
    if(level>0){
       let t=r(.268,.584),side=run>0?1:-1
       offshoot(child,t,a,-side*r(.14,.34)*l,r(.41,.686)*l,r(-2.,2.)*l/14,w*.437,0)
       if(level>1||r()<.343)offshoot(child,t*.76,a,side*r(.39,.72)*l,r(.32,.58)*l,r(-2.8,3.21)*l/15,w*.31,0)
    }
 }
 // Roots exposed where the garden's masonry ends. Wall-side ridges flatten
 // against the tower, then split, reaching sideways through the open air.
 let sites=[
   [.119,1.56,27,1],[-.147,1.25,23,-1],[-.65,1.37,28,1],[.669,.97,18,1],
   [1.154,1.73,31,-1],[1.698,.87,21,1],[1.924,1.19,21,1],[2.754,1.67,26,-1],
   [-3.028,1.21,27,-1],[-2.52,.89,16,1],[-2.22,1.64,22,1],[-1.44,1.41,24,-1],[-1.21,.84,15,1]
 ]
 for(let [a,w,h,s] of sites){
    let top=r(85.74,87.73),dx=r(3.5,8.4)*s,bend=r(-.24,.41)
    let line=[]
    for(let i=0;i<=13;i++){
        let t=i/13,u=(1-cos(t*pi))*.5
        let spread=(.87*cos(t*pi*.79-.4)+.24)*sin(t*9.2)
        let yaw=a+(dx*u+spread*1.82+sin(t*15.4)*.65+r(-.37,.37))/85.
        let radial=top+t*bend*9-4.83*t*t+.977*sin(t*12.3)+r(-.69,.69)
        line.push(round(radial,yaw,-9.43-t*h+r(-.56,.56)))
    }
    // Seal the start inside real masonry. This also covers a beam's lower lip.
    line[0]=round(85.78,a,-8.77)
    line[1]=round(86.15+w*.58,a,-11.98)
    line[2].lerp(line[1].clone().lerp(line[3],.5),.667)
    let core=thread(line,w,r(1.02,1.32))
    let style=0
    for(let f of [r(.154,.245),r(.34,.43),r(.49,.642)]){
       let e=style++%2?-s:s
       if(style===1)e=-s
       if(style===2)e=s
       let size=h*(1.014-f)
       offshoot(core,f,a,e*size*r(.418,.78),size*r(.574,.943),size*r(-.28,.313),w*(1-f)*r(.554,.761),style===1?2:1)
    }
    if(w>1.24)offshoot(core,.12,a,-s*r(8.,13.),h*.48,-r(3.,6.),w*.49,1)
 }
 commit()
 // Thinner rootlets follow the cracks across the outer stonework. Use
 // the cylinders already used for collision to find the nearest turret.
 let saved=seed
 const turrets=obstacles.filter(o=>Math.abs(o.p.y-3.5)<.002).map(o=>[Math.atan2(o.p.x,o.p.z),o.w/.86])
 function wall(a,y,d=.074){
    let radius=87
    for(let [az,R] of turrets){
       let diff=(a-az)*87
       if(abs(diff)>R+.32)continue
       let f=clamp((y+11)/16)
       let radius0=R*(1-.057*f)
       if(y< -11)radius0=R*clamp(1+.65*(y+11)/R)
       let u=Math.sqrt(max(0,radius0**2-diff*diff))
       let t=clamp(1-(abs(diff)-radius0+.32)/.65)
       radius+=u+.41*t*(1.-t)+.073
    }
    return round(radius+d,a,y)
 }
 for(let [a,w,h,s] of sites){
    if(w<1.038||a===-.147||a===1.154||a===-2.22)continue
    let direction=a===.119?-1:a===-.147?1:s
    let span=direction*r(8.4,14.)
    if(abs(a)<.22)span=direction*(a>0?11.5:6.7)
    let h0=.37+10.63*r(.64,1.16),h1=h0+1.8
    let points=[round(86.23,a,-13.69),wall(a,-12.61,.04),wall(a,-12.174,.184),wall(a,-11.54,.133),wall(a,-11.18,.219)]
    for(let k=0;k<=19;k++){
       let t=k/19
       let angle=a+(t*span+clamp(3*t)*(.613*sin(t*11)+.41*sin(t*17.1))+r(-.26,.31))/87
       let y=-10.92+h1*t+.465*sin(t*14.)+r(-.29,.29)
       points.push(wall(angle,y,r(.122,.213)))
    }
    let root=thread(points,r(.226,.398),.945,1.15)
    for(let start of [.38,.594,.747]){
       let p=root.getPointAt(start),s=start>.5?-direction:direction
       let side=[],run=r(3.6,6.61)*s,ay=Math.atan2(p.x,p.z),height=r(3.5,6.51)
       for(let i=0;i<8;i++){
          let f=i/7,t=ay+(run*f+.44*sin(f*11.)+r(-.32,.32))/87
          let y=min(3.66,p.y+height*f+.339*sin(f*8)+r(-.27,.29))
          side.push(i?wall(t,y,r(.033,.128)):p)
       }
       thread(side,.122*(1.4-start),1.05,.931)
    }
 }
 seed=saved;commit()
 // Long roots actually follow the surface of the sphere. Some return
 // under a band, reappear, or separate from the shell towards the pole.
 let points=(a,t,d)=>round((69+d)*sin(t),a,-10.84-(69+d)*cos(t))
 let arcs=[[-.18,.27,.78],[-.23,.84,.47],[-.56,.338,1.06],[-.653,.624,.55],[-.793,.38,.66],[-1.139,.786,.54],
 [-1.65,.25,.96],[-1.93,.11,.81],[-2.036,.52,.46],[-2.26,.842,.67],[-2.83,.53,1.17],[3.03,.12,.83],[2.883,.28,.73],[2.477,.763,.47],[1.963,.44,.65],[1.66,.28,.99],[1.552,.45,.66],[1.123,.34,.74],[.622,.441,.83],[.452,.9,.621],[.352,.076,.768],[.316,.78,.42]]
 for(let [a,end,w] of arcs){
    let phase=r(0,6.28),drift=r(-.18,.16),pts=[]
    let n=floor((1.54-end)*19)
    for(let j=0;j<=n;j++){
       let t=j/n,q=1.582-(1.582-end)*t
       let b=a+drift*t+.025*sin(t*18+phase)+.034*sin(t*7+phase)+r(-.015,.015)
       let d=1.27+1.54*(1-t)**3+.361*cos(t*13+phase)+.58*sin(t*5+phase)+r(-.318,.39)
       pts.push(points(b,q,d))
    }
    let stem=thread(pts,w,r(.59,1.113),.78)
    if(w>.69){
       let start=r(.16,.467),push=r()<.51?1:-1
       offshoot(stem,start,a,push*r(6.,11.),r(13.,19.),-2.,w*.46,1)
       if(end<.45)offshoot(stem,.737,a,-push*r(1.,4.),r(3.,7.),-2,w*.294)
    }
 }
 // At the nadir wind strips the old ends into a few short ragged tufts.
 for(let [a,t,h] of [[.71,.162,5.59],[-.17,.179,2.54],[-1.367,.346,4.66],[1.72,.45,2.94],[2.07,.83,3.7],[-2.72,.61,5.05],[2.89,.174,4.55]]){
    let p=points(a,t,-.19),n=floor(r(4,8))
    for(let i=0;i<n;i++){
       let q=p.clone().add(v(r(-1.35,1.35),.61,r(-1.01,1.01))),d=h*r(.53,1.34)
       let end=q.clone().add(v(r(-1.,.82),-d,r(-1.21,1.11)))
       thread([q,q.clone().lerp(end,.47).add(v(r(-.57,.58),0,r(-.47,.47))),end],r(.178,.643),.903)
    }
 }
 commit()
}
