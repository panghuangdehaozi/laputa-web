import {colored} from './彩绘.js'
import {D} from './造型.js'
import * as T from 'three'
const {cos,sin,PI:pi,hypot,abs,max,min,pow,floor}=Math
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const round=(radius,a,y)=>v(radius*sin(a),y,radius*cos(a))
const clamp=(a,x=0,y=1)=>max(x,min(y,a))
// Sweep grooved, tapered cross sections along a curve. Each smaller root
// starts inside its parent, whose centreline is sampled in arc length.
export function pendent(root){
 let seed=1329437
 const r=(a=0,b=1)=>{seed=(seed*1664525+1013904223)>>>0;return a+(b-a)*seed/4294967296}
 let mothers=[],positions=[],normals=[],ink=[],uv=[],indices=[]
 let dome=false
 function commit(){
    const B=colored(dome?'meridianRoots':'corniceRoots',dome?'穹壳 · 留在甲缝里的根':'城基 · 垂落的老根')
    const Y=dome?.4128:.42,X=dome?.4128:.541
    const color=new T.Color(dome?0xa6816c:0xb8865c)
    const p=v(),N=v()
    for(let k=0;k<positions.length/3;k++){
       p.fromArray(positions,k*3)
       const x=p.x*X,z=p.z*X
       let y=(p.y+(dome?10.84:9.43))*Y-(dome?.0:.114)
       if(dome&&y< -26.981)y=-26.981-1.579*Math.tanh((-26.981-y)/1.579)
       p.set(x,y,z)
       N.fromArray(normals,k*3)
       N.y*=X/Y
       const c=ink[k*4]*(dome?1.387:1.12)
       B.vert('bark',p,N,[color.r*c,color.g*c,color.b*c],[uv[k*2],uv[k*2+1]])
    }
    for(let i=0;i<indices.length;i+=3)B.tri('bark',indices[i],indices[i+1],indices[i+2])
    B.commit(root);positions=[];normals=[];ink=[];uv=[];indices=[]
 }
 function thread(pts,w,taper=1.05,aged=1){
   if(w>.17&&pts.length>3){
     const amount=clamp(.24*w,.098,.33)
     pts=pts.map((p,i)=>i===0||i===pts.length-1?p:p.clone().lerp(pts[i-1].clone().lerp(pts[i+1],.5),amount))
   }
   const curve=new T.CatmullRomCurve3(pts)
   curve.arcLengthDivisions=max(24,pts.length*6)
   let len=curve.getLength(),n=clamp(Math.round(len/(w>.37?.535:.622)),7,139)
   let divisions=w>.91?18:w>.49?13:w>.24?9:w>.13?6:5
   const {normals:normal,binormals:B}=curve.computeFrenetFrames(n,false)
   let base=positions.length/3,dye=r(.86,1.12)*aged,ph=r(0,2*pi),yaw=r(-2.3,2.3),rep=w>1.13?2:1
   let U=r(),V=r(),k=2*pi*rep
   for(let i=0;i<=n;i++){
      let t=i/n,p=curve.getPointAt(t)
      let twist=ph+t*yaw+.38*sin(t*6+ph)
      let h=(1+.058*sin(t*34+ph)+.1*sin(t*19+ph*.79)+.054*cos(t*57))*(.018+.982*pow(1-t,taper))
      let sh=(.696+.304*clamp(t*8))*(.88+.12*min(1,w*2))*.95
      for(let j=0;j<=divisions;j++){
        let a=2*pi*j/divisions,grat=sin(3*a+.93*twist)+cos(5*a+1.71*t+ph)
        const groove=Math.pow(.5+.5*cos(6*a+twist+t*1.256),5)
        let d=w*h*(1+.092*grat-.124*groove)
        let N=v().addScaledVector(normal[i],cos(a+twist)).addScaledVector(B[i],sin(a+twist))
        let q=p.clone().addScaledVector(N,d)
        const slope=.119*(sin(5*a+1.71*t+ph)-cos(3*a+.93*twist))-.106*sin(6*a+twist+t*1.256)
        N.addScaledVector(normal[i],-slope*sin(a+twist)).addScaledVector(B[i],slope*cos(a+twist)).normalize()
        positions.push(q.x,q.y,q.z)
        normals.push(N.x,N.y,N.z)
        ink.push(dye*sh*(1+.091*grat-.236*groove),clamp(w),0,2.052)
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
    if(level===0&&w>.25&&l>6&&!dome)mothers.push([child,a,w,l])
    if(level>0){
       let t=r(.268,.584),side=run>0?1:-1
       offshoot(child,t,a,-side*r(.14,.34)*l,r(.41,.686)*l,r(-2.,2.)*l/14,w*.437,0)
       if(level>1||r()<.343)offshoot(child,t*.76,a,side*r(.39,.72)*l,r(.32,.58)*l,r(-2.8,3.21)*l/15,w*.31,0)
    }
 }
 // Roots exposed where the garden's masonry ends. Wall-side ridges flatten
 // against the tower, then split, reaching sideways through the open air.
 let sites=[
   [.386,1.34,18,1],[-.184,1.176,21,-1],[-.65,1.37,28,1],[.669,.97,18,1],
   [1.154,1.73,31,-1],[1.698,.87,21,1],[1.924,1.19,21,1],[2.386,1.41,23,-1],
   [-2.396,.798,14,1],[-2.22,1.64,22,1],[-1.44,1.41,24,-1],[-1.21,.84,15,1]
 ]
 for(let [a,w,h,s] of sites){
    let top=r(86.24,87.56),dx=r(3.5,8.4)*s,bend=r(-.24,.41)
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
 // Two families of roots travel laterally beneath the soffits. They leave
 // the annular stone on one side of a beam and dive back into it on the other.
 for(let [deg,span,length,drop,wt] of [[-68,-.18,31,2.12,1.31],[-24,.29,24,3.73,1.13],[28,.11,22,1.37,.93],[81,-.18,26,2.14,.921],[-119,.21,27,1.97,1.27],[128,.018,27,.94,.88],[99,-.169,30,4.41,.831]]){
   const a=deg*D,st=56.8,ps=[]
   for(let j=0;j<=18;j++){
      const t=j/18
      const q=a+span*t+(.013+.012*r())*sin(11.17*t+a)+.018*sin(18.61*t)
      const y=-8.99-sin(pi*t)*(drop+1.379+.74*cos(t*13.+a))+.32*cos(7.83*t)
      ps.push(round(st+t*length,q,y))
   }
   ps[0].y=-8.63;ps.at(-1).y=-8.42
   const core=thread(ps,wt,.731,.946)
   offshoot(core,r(.309,.487),a,r(-4.81,5.17),r(4.6,10.1),r(-1.71,4.11),wt*.46,1)
   if(drop>1.7)offshoot(core,r(.601,.833),a,r(1.781,5.98),r(2.,6.),r(-1.238,2.234),wt*.33,1)
 }
 // Short filaments follow the irregular hairs of the much heavier roots.
 // They only branch where the parent has enough remaining section.
 let archive=seed
 for(const [root,a,w,l] of mothers.splice(0)){
    const t=r(.31,.705),L=l*r(.17,.46)
    if(r()<.35)continue
    offshoot(root,t,a,L*r(-.73,.81),L,L*r(-.63,.47),w*r(.218,.427),0)
 }
 seed=archive
 commit()
 dome=true
 // Long roots actually follow the surface of the sphere. Some return
 // under a band, reappear, or separate from the shell towards the pole.
 let points=(a,t,d)=>round((69+d)*sin(t),a,-10.84-(69+d)*cos(t))
 let arcs=[[-.18,.27,.78],[-.23,.84,.47],[-.56,.338,1.06],[-.653,.624,.55],[-.793,.38,.66],[-1.139,.786,.54],
 [-1.65,.25,.96],[-1.93,.11,.81],[-2.036,.52,.46],[-2.26,.842,.67],[-2.83,.53,1.17],[3.03,.12,.83],[2.883,.28,.73],[2.477,.763,.47],[1.963,.44,.65],[1.66,.28,.99],[1.552,.45,.66],[1.123,.34,.74],[.622,.441,.83],[.452,.9,.621],[.352,.076,.768],[.316,.78,.42]]
 let skins=[]
 for(let [a,end,w] of arcs){
    let phase=r(0,6.28),drift=r(-.18,.16),pts=[]
    let n=floor((1.54-end)*19)
    for(let j=0;j<=n;j++){
       let t=j/n,q=1.582-(1.582-end)*t
       let b=a+drift*t+.025*sin(t*18+phase)+.034*sin(t*7+phase)+r(-.015,.015)
       let d=.31+.148*sin(t*13+phase)+.313*sin(t*5+phase)+r(-.164,.181)+.67*(1-t)**3
       pts.push(points(b,q,j===0?-.38:j===n?-.244:d))
    }
    const width=w*(w>.9?1.357:w>.72?1.181:1)
    let stem=thread(pts,width,r(.59,1.113),.84)
    if(width>.642)skins.push([stem,a,end,width])
    if(w>.69){
       let start=r(.16,.467),push=r()<.51?1:-1
       offshoot(stem,start,a,push*r(6.,11.),r(13.,19.),-2.,w*.46,1)
       if(end<.45)offshoot(stem,.737,a,-push*r(1.,4.),r(3.,7.),-2,w*.294)
    }
 }
 // A root on the convex metal turns along the surface as it descends.
 // At the collar its knuckled shoulder is buried in the joint. Lower down
 // the forks flatten, split, and re-enter neighbouring seams.
 for(const [stem,a,end,w] of skins){
    const theta=r(0,6.29),b=stem.getPointAt(.053)
    const yaw=Math.atan2(b.x,b.z)
    for(let j=0;j<(w>1.077?4:2);j++){
       const dir=j%2?1:-1
       if(j<2){
          const k=w*r(.462,.764)
          const p=[round(68.21,yaw+.029*dir,-10.41),round(69.37,yaw+.021*dir,-13.97),
             b.clone().add(round(.527,yaw+pi/2*dir,-.581)),stem.getPointAt(.13),stem.getPointAt(.217)]
          thread(p,k,.914,.862)
       }
       const f=r(.127,.567),pt=stem.getPointAt(f),angle=Math.atan2(pt.x,pt.z)
       const phi=Math.atan2(hypot(pt.x,pt.z),-pt.y-10.84)
       const length=min(phi-.113,r(.145,.47))
       const spin=r(.036,.173)*dir
       const pts=[pt]
       for(let k=1;k<=12;k++){
          const t=k/12
          let u=angle+spin*(.16*t+.84*sin(t*1.319))+.0125*sin(t*8+theta)*t+r(-.0067,.0067)
          let depth=.263+.149*sin(13*t+a)+.286*(1-t)**2+r(-.08,.057)
          pts.push(points(u,phi-length*t,k===12?-.074:depth))
       }
       const size=w*(1-f)*r(.261,.594)
       const sub=thread(pts,size,r(.74,1.22),.87)
       if(size>.247&&r()<.68){
          offshoot(sub,.392,angle,-dir*r(1.6,3.7),r(2.,4.67),-.62,size*.329)
       }
    }
 }
 commit()
}
