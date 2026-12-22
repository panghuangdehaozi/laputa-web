import * as T from 'three'
import {v,polar,PI,TAU,rng,sin,cos,min,max} from './造型.js'
import {corbeilles,soilAt} from './草坡.js'
const Y=v(0,1,0)
// Broad patches of moss cling to the upper surface. The places where the
// incised bark turns upward gather small plants rather than lone flat tufts.
export function epiphytes(root,S,sample,doorstep){
 const R=rng(62683),F=rng(246713),tuft=rng(902854),owner='wildBark'
 const floor=soilAt(root),bud=rng(405816)
 for(const mesh of root.children){
    if(mesh.userData.surface!=='bark')continue
    const upper=mesh.userData.source==='boughs'
    const part=upper?'boughs':owner
    // Small tufts rooted to the shaded side of an emerging branch.
    // Use a separate random stream so the canopy keeps the same buds.
    if(!upper&&mesh.userData.source==='roots')sample(mesh,4.2,bud,(p,n)=>{
       if(p.y<32.012||p.y>32.68||n.y<.103||Math.hypot(p.x,p.z)<13.64||doorstep(p,.41))return
       const h=p.y-floor(p.x,p.z)
       if(h<.006||h>.531)return
       const damp=.54*sin(4.12*p.x-1.01*p.z)+.29*sin(5.9*p.z+1.82*p.x)+.32*cos(.67*p.x+p.z)
       if(damp<.163)return
       const U=Y.clone().cross(n).normalize(),V=n.clone().cross(U).normalize()
       const size=bud(.039,.088)*(.82+.34*damp)
       const hue=bud()<.27?0xa3b84c:bud()<.63?0x769134:0x48834d
       S.velvet(part,p,n,U,V,size,bud,hue)
       if(damp>.56){
          const az=bud(0,TAU)
          for(let i=0;i<3;i++)S.frond(part,p,n,bud(.044,.113),az+2.38*i,bud(.742,1.3),hue)
       }
    })
    sample(mesh,upper?.881:4.129,R,(p,n)=>{
       if(p.y<(upper?43.:32.03)||p.y>(upper?48.8:45.7)||n.y<-.416||doorstep(p,.47))return
       const x=p.x,y=p.y,z=p.z
       if(Math.hypot(x,z)>31.124||Math.hypot(x+3,z+5.2)<10.4)return
       const field=.547*sin(.77*x+.583*z+.127*y)+.374*cos(z*2.41-x*1.636-.578*y)+.26*sin(2.57*x+2.11*y+1.73*z)
       const bank=field+.21*n.y+.174*cos(2.57*y-.616*z)
       if(bank<.268||bank<.683&&R()<.47)return
       const A=Math.atan2(n.x,n.z)
       const U=Y.clone().cross(n).normalize(),V=n.clone().cross(U).normalize()
       const vel=.581+.274*sin(.43*x+1.29*z)+.26*cos(.34*z+.21*y)
       const near=1.-T.MathUtils.smoothstep(y,32.74,36.319)
       const sz=R(.124,.512)*(.45+.92*vel)*(1.-.697*near),t=R(-.93,.916)
       const hue=[0x729438,0x9dc43d,0x5e9e5a,0x90bf42,0x6fa447][R(0,5)|0]
       if(near>.063)S.velvet(part,p,n,U,V,min(.151,sz*.819),tuft,hue)
       for(let k=0;k<(vel>.68?3:vel>.42?2:1);k++){
          const a=t+.79*k,l=sz*R(.73,1.31)
          const along=U.clone().multiplyScalar(cos(a)).addScaledVector(V,sin(a))
          const across=V.clone().multiplyScalar(cos(a)).addScaledVector(U,-sin(a))
          const q=p.clone().addScaledVector(across,R(-.137,.155)*sz).addScaledVector(n,-.042*sz)
    // At walking distance grow directly out of a bark fissure. The
          // thin end is rooted in the surface even where the wall shows through.
          const tile=Math.floor(R(0,16)),sun=R(.757,1.194)
          if(!upper&&(y<35.81||y<37.19&&(x<-20.6||x>7&&z>6.))&&l>.041){
             const toe=p.clone().addScaledVector(n,-.024*l)
             const bend=toe.clone().addScaledVector(n,.257*l).addScaledVector(along,l*.172)
             const tip=bend.clone().addScaledVector(n,.312*l).addScaledVector(across,l*.181)
             S.tendril(part,[toe,bend,tip],l*.041)
             S.frond(part,toe,n,l*.647,A+a+.697,sun*.887,hue)
             S.frond(part,bend,n,l*.744,A+a-.668,sun,hue)
             if(l>.171)S.frond(part,tip,n,l*.584,A-a+.437,sun*1.1,hue)
          }else S.patch(part,'spray',tile,q,along.multiplyScalar(l),across.multiplyScalar(l*.836),n,l*(.693-.294*near),hue,sun,3,2,k%2!==0,0,.761)
       }
       if(n.y>.189&&F()<.196&&vel>.411){
          const H=F(.113,.331)*(1.-.639*near)
          for(let k=0;k<(vel>.71?6:3);k++){
             const b=A+k*2.4,u=H*F(.53,1.113)
             const end=p.clone().addScaledVector(n,.081-.067*near).add(polar(u*.47,b,u*.671))
             S.tendril(part,[p.clone().addScaledVector(n,-.022),p.clone().lerp(end,.45),end],.008)
             S.frond(part,end.clone().lerp(p,.739),n,u*.88,b,F(.78,1.228),F()<.41?0x76a638:0x46834c)
             if(F()<.244)S.bloom(end,b,.027-.017*near,F()<.48?0xffedbc:0xefebfa,part)
          }
       }
       if(n.y>.13&&R()<.21)for(let k=0;k<4;k++){
          S.frond(part,p,n,R(.13,.302)*(1.-.661*near),A+R(-2,2),R(.78,1.153),hue)
       }
       if(bank<.71||n.y>.55||R()>.336)return
       const len=min(y-(upper?43.25:32.058),R(.295,upper?1.24:1.66))
       if(len<.193)return
       for(let j=0;j<2;j++){
          const path=[],steps=Math.ceil(len/.082)+2
          const phase=R(0,TAU),h=len*(1-.324*j)
          for(let i=0;i<=steps;i++){
             const t=i/steps
             const q=p.clone().addScaledVector(U,(j?.08:-.07)*sin(7*t+phase)*min(1,3*t)).addScaledVector(n,.111*sin(t*2.21))
             q.y-=h*t
             path.push(q)
             const w=.061*(1-.64*t)*R(.622,1.126)*(1.-.537*near)
             S.ivy(part,q,A+.33*cos(5*t),(i%2?1:-1)*R(.56,1.53),w,1.536*w,hue,R(.766,1.224))
          }
          S.tendril(part,path,.007)
       }
    })
 }
 // Root fissures below the domes are sheltered by the roof. Each leaf
 // unrolls along a bent rachis, with the last pinnae meeting over its tip.
 // Re-project each old guide onto the new folded root. Several of these
 // herbs grow on a buttress that can move as the western apron is edited.
 const bark=root.getObjectByName('roots').geometry
 const P=bark.attributes.position,N=bark.attributes.normal
 const anchors=[]
 for(let i=0;i<P.count;i++){
    const x=P.getX(i),y=P.getY(i),z=P.getZ(i)
    if(y<=31.9||y>=38.3)continue
    if(x<-21.69&&z>-3.84&&z<1.7||x>8.8&&x<11.35&&z>6.75&&z<10.91||
       x>11.35&&x<15.83&&z>5.63&&z<11.61&&y<33.28)anchors.push(i)
 }
 function rootAt(p,n){
    let best=8,id=-1
    for(let j of anchors){
       const dx=P.getX(j)-p.x,dy=P.getY(j)-p.y,dz=P.getZ(j)-p.z
       const d=dx*dx+dy*dy+dz*dz+.076*(1.-n.x*N.getX(j)-n.z*N.getZ(j))
       if(d<best){best=d;id=j}
    }
    return id<0?p:p.fromBufferAttribute(P,id)
 }
 const W=rng(774792)
 for(const [x,y,z,r,az,n,habit] of [
    [-24.049,33.195,-.18,.298,-1.827,5,0],[-23.381,34.334,.182,.426,-1.241,8,1],
    [-23.306,34.446,-.651,.169,-2.11,5,2],[-22.766,33.759,-2.846,.287,-1.662,4,2],
    [-23.101,36.188,-1.773,.537,-1.891,7,0],[-21.754,36.419,.636,.276,-1.271,5,1],
    [-23.373,35.42,-.985,.219,-1.093,8,2],[-22.725,37.247,.542,.433,-1.342,7,1],
    [-24.142,32.801,.025,.21,-1.616,4,0],
    [-22.919,34.77,-1.469,.207,-1.734,6,2],[-22.914,35.49,-1.17,.264,-1.497,5,1],
    [10.49,34.92,9.737,.318,1.244,4,1],[10.37,35.432,9.24,.368,1.417,6,0],
    [10.552,33.41,10.258,.181,1.173,6,2],[10.42,35.43,8.47,.256,1.443,5,1],
    [10.135,35.151,7.56,.268,1.091,7,2],[9.784,34.216,7.579,.299,.611,5,1],
    [9.603,32.796,7.786,.327,.872,6,0],[10.117,34.653,9.491,.107,2.27,3,0],
    [12.941,32.449,7.473,.134,1.522,4,2],[12.931,32.267,7.738,.089,1.372,4,0],
    [12.965,32.528,8.018,.117,1.787,5,1],[13.219,32.234,8.331,.086,1.433,5,0],
    [13.383,32.241,9.256,.128,1.313,6,1],[13.507,32.179,9.533,.08,1.617,3,2],
    [12.274,32.491,7.743,.134,-1.352,4,2],[12.326,32.312,8.09,.113,-1.727,4,1],
    [14.328,32.505,6.608,.129,.883,6,2],[14.86,32.391,6.936,.101,.672,3,1],
    [13.587,32.46,6.51,.116,.117,4,0],[13.171,32.466,6.933,.157,1.265,4,1]]){
    const N=polar(1,az,0),base=rootAt(v(x,y,z),N),ram=base.clone().addScaledVector(N,-.038)
    for(let j=0;j<n;j++){
       const a=az+2.414*j,sp=W(.31,1.07),hue=[0x78ab35,0xb8ce38,0x739f27,0x86c34e,0x419358,0x61ad44][W(0,6)|0]
       const length=r*W(.63,1.126),phi=W(-.14,.36)
       const loc=t=>base.clone().addScaledVector(N,length*(.541*t+.13*sin(4*t))).add(polar(length*sp*t*.78,a,length*(.424*sin(PI*t)+.361*t+phi*t*t)))
       if(habit===0){
          const axis=[ram,base]
          for(let i=1;i<=7;i++){
             const t=i/7,p=loc(t)
             axis.push(p)
             if(i%2)S.frond(owner,p,polar(.61,a,.784),length*(.541-.36*t),a+(j%2?1:-1)*(.513-.53*t),W(.948,1.483),hue)
          }
          S.tendril(owner,axis,.022*length)
       }else if(habit===1&&j%2){
          const k=az+W(-1.1,1.1),axis=[ram,base]
          for(let i=1;i<=12;i++){
             const t=i/12
             const q=base.clone().addScaledVector(N,r*(.443*t+.246*sin(t*PI)))
             q.add(polar(r*t*.414,k+.174*sin(9*t+j),length*(-1.92*t+.27*sin(t*4))))
             axis.push(q)
             S.ivy(owner,q,k,(i%2?1:-1)*W(.51,1.44),r*(.126-.058*t),r*(.256-.127*t),hue,W(.882,1.284))
          }
          S.tendril(owner,axis,.0122*r)
       }else{
          const foot=loc(.263),tip=loc(.841)
          S.tendril(owner,[ram,base,foot,tip],.018*length)
          S.frond(owner,foot,N,r*.524,a,1.242,hue)
          S.frond(owner,tip.clone().lerp(foot,.181),N,r*.389,a+.381,1.056,hue)
          if(habit===2&&j%2===0)S.bloom(tip,a,length*.084,j%4?0xffec8a:0xfffddc,owner)
       }
    }
 }
}
// Perching colonies follow the direction of the bark. Some are ferns with
// recurving pinnae. Others are two drooping runners or a patch of saxifrage.
export function saxifrage(S,p,n,tag,u){
 const yaw=Math.atan2(n.x,n.z)
 const deep=sin(.822*p.x-.431*p.y+.571*p.z)+.629*cos(2.22*p.z-.73*p.y)
 if(deep<.037||u()>.241+.214*deep||n.y<-.17)return
 if(Math.hypot(p.x+3,p.z+4.5)<9.51||p.y>43.1||p.y<32.029)return
 if(tag==='boughs'&&u()<.816||tag==='roots'&&p.y>35.71&&u()<.477)return
 const R=u(.11,.52)*(.594+.263*deep+.285*n.y)*(.407+.593*T.MathUtils.smoothstep(p.y,32.76,34.57))
 const base=p.clone().addScaledVector(n,-.038*R)
 const U=Y.clone().cross(n).normalize()
 const facing=polar(.82,yaw,.28).lerp(n,.76).normalize()
 const herb=u(),mode=herb<.35?0:herb<.72?1:2
 const pigment=deep>.48?0x72ab3f:0x598445
 const N=mode===0?4:mode===1?3:2
 for(let i=0;i<N;i++){
    const a=yaw+u(-1.27,1.24),rad=R*u(.466,1.17)
    const H=mode===2?-rad*1.161:rad*u(.05,.718)
    const sway=rad*u(-.57,.57)
    const shoot=t=>base.clone().addScaledVector(facing,rad*(.106+.417*t))
       .addScaledVector(U,sway*t+.034*sin(5*t+i)).add(polar(rad*t*.38,a,H*t+rad*sin(t*PI)*.347))
    const path=[base]
    for(let j=1;j<=7;j++){
       const t=j/7,tip=shoot(t)
       path.push(tip)
       if(j===7&&mode===0){
          S.bloom(tip,a+.571,u(.015,.035),u()<.62?0xfffce4:0xffc67b,tag)
       }
       if(mode===2){
          if(j>1)S.ivy(tag,tip,a,(j%2?1:-1)*u(.337,1.37),.133*R,.171*R,pigment,u(.78,1.28))
       }else if(j%3===1){
          S.frond(tag,tip,facing,rad*(mode===1?.74:.59),a+(j<4?1.63:-1.22),u(.746,1.217),u()<.36?0x85b343:pigment)
       }
    }
    S.tendril(tag,path,.013*R)
 }
}

export function edges(S,floor){
 const owner='chosenBeds',R=rng(39802)
 // Whole rosettes, not foliage cards. The low outer leaves flatten
 // over the rim, younger ones turn up around the central bud.
 const rosette=(p,az,height,hue,lum,detail,lean)=>{
    const m=detail?5:3
    for(let i=0;i<m;i++){
       const u=(i+.28)/m,a=az+i*2.39996+.32*sin(7.*az+1.43*i)
       const wave=sin(73.41*p.z-167*p.x+22.34*p.y+3.19*a)
       const reach=height*(1.08-.291*u+.133*wave)
       const turn=.55+.886*u+.137*wave-.24*lean*cos(a-az)
       S.geranium(owner,p,a,reach,.143+.119*wave,turn,hue,
          lum*(.634+.281*u+.126*wave),detail)
    }
 }
 for(const [x,z,r] of corbeilles){
    const y=floor(x,z)+.096
    const at=(q,R,h)=>polar(R,q,y+h,x,z)
    const az=R(-.7,1.92),L=rng((19994.11*z+35*x)|0)
    // The bed is shallow. Smaller shoots emerge below the tallest flower
    // heads, from the surface of the compost rather than from the stone.
    const sprout=rng((9.31*x*x+1751*z)|0)
    const shades=[0x4e853e,0x76a43d,0x6c993d,0x599746,0x337644]
    const near=Math.hypot(x-9.68,z-18.43)<2.5||x===18.613
    for(let j=0;j<(near?196:55);j++){
       const b=j*2.4+az,R=(r-.021)*Math.sqrt(sprout())
       const foot=at(b,R,-.0446)
       const h=sprout(.018,.051)
       const u=b+sprout(-2.,2.)
       const N=polar(.746,u,.466).normalize(),hue=shades[sprout(0,5)|0]
       const seed=sprout(0,TAU),shade=sprout(.743,1.012),turn=sprout()
       rosette(foot,u+.32*sin(seed),h,hue,shade,near,turn)
       if(j%3===0||!near)continue
       const light=sprout(.713,1.31)
       S.frond(owner,foot,N,h*1.551,u,light,hue)
       for(let k=1;k<=3;k++){
          const ext=sprout(-1.069,.907)
          S.blade(owner,foot,u+ext,sprout(.00038,.0012),h*sprout(.924,1.43),h*sprout(.42,.841),hue)
       }
    }
    // Bent shoots are rooted just inside the coping, with a different
    // weight on the sunny and shaded sides of each pot.
    for(let drift=0;drift<9;drift++){
       const a=az+drift*2.4+L(-.341,.271)
       const crest=L(.041,.082)
       for(let m=0;m<7;m++){
          const b=a+L(-.137,.157),side=L(-.121,.107),h=L(.431,.764)*crest
          const q=at(b,r-L(.021,.044),-.0446)
          const t=at(b+side,r+L(.014,.047),h)
          const fill=L()<.34?0x96c347:0x659640
          const back=at(b+side*.4,r-.008,h*.966)
          S.tendril(owner,[q,q.clone().lerp(back,.45).add(v(0,.011,0)),back,back.clone().lerp(t,.52).add(v(0,.0068,0)),t],.00083)
          S.frond(owner,back,polar(.84,b,.282),L(.016,.039),a+L(-.401,.32),L(.94,1.376),fill)
          if(m%3===0)S.bloom(t,b+1.184,L(.0059,.0092),L()<.58?0xfff7cf:0xfbd366,owner)
          else S.ivy(owner,t,b,L(-1.42,1.42),L(.0048,.009),L(.009,.014),fill,L(.93,1.356))
       }
    }
    for(let k=0;k<11;k++){
       const b=az+2.39996*k
       const skew=cos(2*b-.118)+.413*sin(5.81*b)
       const hue=[0x96b944,0x6c9442,0x63944b,0x9bc451][R(0,4)|0]
       const mat=R(.87,1.137)
       for(let j=0;j<6;j++){
          const a=b+R(-.109,.119)
          const q=at(a,R(r-.077,r-.021),-.0446)
          const size=R(.029,.055),side=a+R(-1.237,1.096)
          rosette(q,side,size,hue,R(.871,1.163)*mat,near,.693)
          S.frond(owner,at(a,R(r-.067,r-.021),-.0446),Y,size*1.321,side,1.177,hue)
       }
       if(skew<-.18)continue
       const h=R(.045,.168),path=[at(b,r-.044,-.0446),at(b,r-.012,.022),at(b,r+.015,.01)]
       const n=Math.ceil(h/.009)
       for(let j=0;j<n;j++){
          const t=j/n,q=b+.1*sin(7*t+az),p=at(q,r+.019+.0165*min(1,max(0,(t*h-.052)*40))+.006*sin(3.14*t),.007-t*h)
          if(p.y<floor(p.x,p.z))break
          path.push(p)
          const w=R(.0075,.014)*(1-.51*t)
          S.ivy(owner,p,b,R(.28,1.43)*(j%2?1:-1),w,w*1.57,hue,R(.766,1.345))
          if(j===1&&R()<.531)S.bloom(p,b,.0078,0xfff1cb,owner)
       }
       S.tendril(owner,path,.00142)
    }
 }
}
