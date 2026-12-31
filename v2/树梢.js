import * as T from 'three'
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {v,polar,rng,PI,TAU,D,sin,cos,sqrt,min,max,hypot} from './造型.js'

const {floor,abs}=Math,clamp=t=>max(0,min(1,t))
const X=-2.65,Z=-5.3,mid=51.65
const branches=[]
// On each bough the innermost leaves grow towards the light while the older
// outer fingers turn down. The pads nearest the ground grow at the actual
// tips of the wood. Each younger fork carries three or four broken sprays.
export function cloudGarden(W,forks){
 const n=134,half=32,cell=2*half/n,R=rng(2031821)
 const field=new MarchingCubes(n,new T.MeshBasicMaterial(),false,false,253000)
 const density=field.field
 field.isolation=.15
 function leafPad(x,y,z,w,h,d,a,pitch,roughness=.86){
    const u=cos(a),t=sin(a),xx=n/2+x/cell,yy=n/2+(y-mid)/cell,zz=n/2+z/cell
    const dx=(abs(u*w)+abs(t*d)+.02)/cell,dz=(abs(t*w)+abs(u*d)+.02)/cell
    const dy=(h+abs(pitch)*d)/cell,iw=cell/w,ih=cell/h,id=cell/d
    const k0=max(2,floor(zz-dz)),k1=min(n-3,floor(zz+dz))
    const j0=max(2,floor(yy-dy)),j1=min(n-3,floor(yy+dy))
    const i0=max(2,floor(xx-dx)),i1=min(n-3,floor(xx+dx))
    for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){
       const rx=(i-xx)*u-(k-zz)*t,rz=(i-xx)*t+(k-zz)*u
       const side=rx*iw,length=rz*id
       const rem=1.-side*side-length*length
       if(rem<.012)continue
       const droop=(.276*side*side+.231*length*length)*roughness
       const center=yy+pitch*rz-droop/ih
       const o1=min(j1,floor(center+sqrt(rem)/ih))
       for(let j=max(j0,floor(center-sqrt(rem)/ih));j<=o1;j++){
         const a=(j-center)*ih,g=rem-a*a
         if(g<=.002)continue
         const idx=(k*n+j)*n+i,old=density[idx]
         const overlap=max(0.,1.-5.5*abs(g-old))
         density[idx]=max(old,g)+overlap*overlap*.0336
       }
    }
 }
 // Each crown has a centre of gravity, a few offset shoulders and a lip
 // made of smaller fans. The outlines of neighbouring limbs overlap unevenly.
 function mass(x,y,z,w,h,d,a,pitch,detail=1){
    leafPad(x,y,z,w*.953,h*.834,d*.906,a,pitch)
    const b=2*PI*R(),m=max(5,floor((w+d)*1.42*detail))
    for(let i=0;i<m;i++){
       const t=TAU*(i+R(-.32,.32))/m+b,hi=i%3===2
       const q=hi?R(.183,.746):R(.628,1.016)
       const u=w*cos(t)*q,l=d*sin(t)*q
       const j=y+pitch*l+h*(hi?R(.539,.896):R(-.28,.465))-.259*q*q
       const r=R(.272,.625)
       const r1=w*r,r2=d*R(.221,.502),r3=h*R(.248,.543)
       const px=x+u*cos(a)+l*sin(a),pz=z-u*sin(a)+l*cos(a)
       const angle=a+R(-.83,.65)
       leafPad(px,j,pz,r1,r3,r2,angle,pitch+R(-.237,.18))
       if(r1<.748)continue
       const no=max(3,floor((r1+r2)*1.07))
       for(let k=0;k<no;k++){
          const dir=k*TAU/no+R(-.51,.51),c=R(.48,.911)
          const east=r1*c*cos(dir),north=r2*c*sin(dir)
          const rad=R(.763,1.331)*min(r1,r2)*.527
          leafPad(px+east*cos(angle)+north*sin(angle),j+pitch*north+r3*R(.266,.752),pz+north*cos(angle)-east*sin(angle),
             rad*1.26,rad*R(.313,.615),rad*R(.57,.946),a+.57*dir,R(-.381,.216))
       }
    }
 }
 // Top light catches the old west leader and the two lower, leeward forks.
 // Leave a winding saddle between these three, visible in the plan view.
 leafPad(-1.66,51.2,-1.08,12.79,5.79,9.46,-.317,.037)
 for(const [x,y,z,w,h,d,turn,pitch] of [
    [-5.74,57.5,-4.54,6.924,4.04,5.96,.24,-.267],
    [-10.77,56.08,.19,5.668,2.84,4.86,-.32,-.344],
    [-2.587,56.91,1.994,5.98,3.17,4.67,-.597,-.396],
    [3.865,55.807,-7.632,6.36,2.81,5.256,1.077,-.193],
    [12.92,54.773,-3.55,5.19,2.564,4.86,1.526,-.402],
    [8.42,52.342,3.277,6.5,2.397,5.02,.451,-.317],
    [-14.34,54.136,-6.812,6.02,2.59,5.623,-1.876,-.399],
    [-6.24,52.364,9.73,6.155,2.631,4.63,-.107,-.163],
    [.944,53.264,10.248,4.245,2.282,4.36,.217,-.314],
    [-.755,53.109,-11.641,5.86,3.493,4.23,3.178,-.195],
    [11.89,51.21,-9.822,5.12,2.566,4.292,1.859,-.188]
 ])mass(x,y,z,w,h,d,turn,pitch)
 // Beyond the high west leader, flatten the shelves above the branch tips.
 // Stagger their rise on the leeward face to open wedges of daylight between
 // the banks of leaves. Each new shoulder has wood all the way to its tip.
 const deck=[
    [-172,15.18,50.862,4.270,1.71],[-142,17.737,53.373,5.597,2.162],
    [-126,19.38,50.61,4.827,1.673],[-105,20.719,51.619,5.473,1.913],
    [-84,17.278,51.367,5.262,1.763],[-71,19.713,49.138,4.82,1.768],
    [-52,17.655,53.16,5.837,2.264],[-33,16.597,49.735,5.582,1.83],
    [-14,13.12,48.659,3.461,2.232],[13,14.363,52.11,4.972,2.326],
    [33,15.718,50.329,5.116,1.94],[54,16.641,48.852,4.966,1.578],
    [72,19.388,50.912,4.668,1.965],[94,19.34,53.569,5.49,2.197],
    [117,18.27,50.312,5.867,1.665],[133,15.31,49.032,5.473,2.97],
    [157,14.349,49.426,3.797,2.118]]
 for(let [deg,reach,y,w,h] of deck){
   const a=deg*D
   mass(reach*sin(a),y,reach*cos(a),w,h,w*R(.878,1.245),a+R(-.213,.264),R(-.411,-.124))
 }
 branches.length=0
 for(const [p,s,a,short] of forks){
    branches.push({p:p.clone(),s,a,short})
    if(short||s<1.54)continue
    const lift=p.y<47.6?.181:.303
    const slender=.71+.144*cos(a*7.06+p.y*.576)+.104*cos(5.84*a-p.x*.467)
    mass(p.x-X,p.y+lift*s,p.z-Z,s*R(.762,1.17),s*R(.36,.565)*slender,s*R(.663,.944),a,R(-.406,.172),.796)
 }
 // Above the tips of the long leaders keep only a few heavy shelves.
 // Their height follows the wood. They dip clear of the windows and
 // leave the inner elbows bare when seen from the garden.
 for(const [deg,r,h,width,tall,depth,grade] of [
    [-103,22.33,46.042,3.511,2.261,3.913,-.517],
    [-98,24.631,44.289,2.132,1.717,2.462,-.362],
    [-28,17.164,47.304,3.812,2.025,3.684,-.246],
    [53,20.045,46.825,3.431,2.35,3.241,-.452],
    [137,17.508,45.611,3.782,2.369,3.746,-.558],
    [157,19.254,46.378,4.124,2.681,3.792,-.497],
    [161,21.891,44.022,2.369,1.464,2.274,-.379],
    [-96,26.583,43.312,2.261,1.491,2.35,-.417],
    [-93,28.345,42.718,1.629,.945,1.416,-.237],
    // Lower groups are out of line with the tower axes. A patch of sky
    // above the gate separates the two winding, leeward branches.
    [-42,21.96,42.121,4.27,2.483,4.13,-.531],
    [-36,24.986,40.583,3.889,1.749,3.258,-.387],
    [-24,21.217,42.739,3.617,1.873,3.814,-.33],
    [21.4,20.97,42.91,4.051,2.042,3.875,-.413],
    [32,22.66,40.37,4.187,2.043,3.591,-.496],
    [73,22.181,42.53,3.747,2.38,3.718,-.486],
    [119,22.113,42.116,4.781,2.103,4.23,-.369]
 ]){
    const a=deg*D
    mass(r*sin(a),h,r*cos(a),width,tall,depth,a,grade,.777)
 }
 for(let k=1;k<n-1;k++)for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
    const o=(k*n+j)*n+i,g=density[o]
    if(g<.021||g>.56)continue
    density[o]+=.077*sin(.743*i-.373*j+.261*k)*cos(.581*j+.674*k)+.061*sin(i*1.35-.72*k)*cos(j*.5)+.034*sin(j*1.95+cos(i)*2)
 }
 field.update()
 if(field.count>field.geometry.attributes.position.count)throw Error('Canopy surface overflow')
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(field.geometry.attributes.position.array.slice(0,field.count*3),3))
 const m=mergeVertices(geo,.000025)
 m.scale(half,half,half)
 const pos=m.attributes.position
 for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const d=.163*sin(x*1.354+y*1.616+z*.793)*cos(1.181*z-.699*y)+.133*cos(.796*x-.247*z)*sin(y*1.536+z*1.246)
    pos.setXYZ(i,x+ .149*sin(1.3*y+.76*z)+d*.341,
        y+.664*d+.083*sin(.535*z-.721*x+.346*y),z+.123*cos(.91*x-.37*y)+.317*d)
 }
 m.computeVertexNormals()
 field.geometry.dispose();field.material.dispose()
 W.put(m,v(X,mid,Z))
}

// A shared displacement for the branches, their attached twigs, and their
// leaves. Lock the base so the growth never pulls away from the old collar.
export function windward(x,y,z,out){
 const t=clamp((y-40.635)/6.628),amt=t*t*(3.-2.*t)
 const u=x-X,w=z-Z
 const e=clamp((y-48.35)/10.691),r=hypot(u/27,w/20.14)
 const wind=.85*sin(.151*u+.239*w-.033*y)+.724*cos(.331*w-.142*u+.158*y)
 const up=.436*sin(.371*u+.146*y-.491*w)+.251*cos(.572*w+.243*u)+.193*sin(1.211*w-.329*u-.19*y)
 const yaw=.675*sin(.211*w-.16*y)+.428*cos(.376*w+.174*u+.074*y)
 const old=clamp((51.85-y)/7.626)
 const lower=.628*old*(1.03+.24*sin(.577*w-.451*u))
 const light=.581*e-.162
 const curl=clamp((r-.477)*3.)
 const q=.023*wind+.013*sin(.19*w+.22*y-.331*u)+.017*cos(.55*w+.122*y)
 // The oldest leader leans west. Cut two saddles above the timber,
 // without moving the low branches used by the walking survey.
 const across=.819*u-.574*w
 const gap=clamp(1.-abs(across-6.7)*.195),cleft=clamp(1.-abs(across+13.7)*.226)
 const upper=clamp((y-51.2)*.144)
 const shoulder=clamp((r-.32)*1.82)*upper
 const pocket=gap*gap*(3.-2.*gap)+.71*cleft*cleft*(3.-2.*cleft)
 const X1=u*(.983+q+.061*shoulder)+X+yaw-2.89*e+.63*old
 const Y1=y+.63*wind+.91*up+lower+light-.439*curl*old+.369*curl*cos(w*.51+.89*y)-upper*(3.023*pocket+.61*curl)
 const Z1=w*(.981+q*.871)+Z+.658*sin(.372*u+.179*y)+.267*wind+.19*old+1.24*e
 return out.set(x+(X1-x)*amt,y+(Y1-y)*amt,z+(Z1-z)*amt)
}
// Suckers grow from the wood, first out towards the light, then down
// where clusters of older leaves have weighed the shoot away from the sky.
// Vary the span by exposure, keeping the inside of the crown open.
function mantle(p,s){
 const x=p.x-X,z=p.z-Z,r=hypot(x/27,z/21.25),a=Math.atan2(x,z)
 if(r<.552||p.y>50.3)return 0
 const light=clamp((r-.552)*3.4)*clamp((50.3-p.y)/4.36)
 const lobes=.47+.32*cos(5.*a-.29)+.29*sin(3.*a-1.53)+.219*cos(8.*a+.63)+.14*sin(.79*x-.22*z)
 const curtain=.342+.682*clamp(1.66*cos(4.*a+1.451))+.369*clamp(sin(7.*a-.82)+.146)
 const west=clamp((-x-17.)*.143)*clamp(1.-abs(z)/11.)
 return min(4.98,1.58+1.531*s)*light*clamp(curtain*lobes+.561*west)*clamp(s*1.178)
}
// A suspended clump ends in several forked twigs bearing sprays and
// folded leaves. The direction of the pendant tip changes as it forks.
export function skirts(S){
 const R=rng(206823),Q=rng(46318),name='canopy',UP=v(0,1,0)
 for(const {p,a,s,short} of branches){
    const o=windward(p.x,p.y,p.z,v())
    const base=a+R(-.82,.618)
    const dye=R(-.09,.13),height=clamp((o.y-44.)/9.)
    const tuft=clamp((X-o.x-24.21)*.312)*clamp((46.719-o.y)*.49)
    const fall=s*R(.064,.518),N=short?5:11,load=mantle(o,s)*(1.-.461*tuft)
    for(let i=0;i<N;i++){
       const turn=base+(i-(N-1)*.5)/N*R(3.742,5.713)
       const l=s*(short?R(.257,.847):R(.426,1.16))
       const ahead=polar(1.,turn,0.),left=polar(1.,turn-PI*.5,0.)
       const tip=o.clone().addScaledVector(ahead,l)
       const lift=R(-.317,.334)
       const droop=load*(.721+.252*cos(turn-base)+.191*sin(i*3.774+o.y))*
          clamp(.481+.7*l/max(.17,s))
       tip.y+=lift*s-fall*(.532+.35*cos(turn-base))-droop
       const curve=R(-.24,.221)
       const branch=o.clone().lerp(tip,.578).addScaledVector(left,l*curve)
          .addScaledVector(UP,s*R(.083,.284)+droop*.198)
       branch.addScaledVector(ahead,min(.29*l,.16*droop))
       // A spray sits on a light side shoot. Forking all the tips at
       // full limb thickness made a pair of poles when seen from below.
       const reach=o.distanceTo(branch)+branch.distanceTo(tip)
       const radius=min(.045,reach*(.016+.0031*sin(6.24*turn)),s*(short?.031:.02))
       if(radius>.019){
          const elbow=branch.clone().lerp(o,.593).addScaledVector(left,l*.046*sin(7*turn))
          elbow.y+=.053*l
          const hook=branch.clone().lerp(tip,.41).addScaledVector(left,-l*.053*cos(3.8*turn))
          hook.y+=.048*l+.04*droop
          S.tendril(name,[o,elbow,branch,hook,tip],radius)
       }else S.tendril(name,[o,branch,tip],radius)
       const pale=height*.321+dye+R(.14,.44)
       const hue=pale>.622?0xdeec98:pale>.496?0xbed689:pale>.33?0x9fc796:0x97c8bc
       // Smaller leaves along the inside of hanging shoots keep the
       // terminal leaf fans connected at distance and from below.
       if((droop>.55||o.x<X-19.)&&o.y<48.1&&s>.62){
          const face=polar(1.,turn+Q(-.73,.54),Q(-.47,.564)).normalize()
          const side=face.clone().cross(UP).normalize(),tall=side.clone().cross(face)
          const W=min(.94,s*Q(.412,.728))
          const H=min(.98,W*.704+droop*.132)
          const seat=o.clone().lerp(branch,Q(.47,.961))
          seat.y+=.094*l
          S.patch(name,'spray',Q(0,16)|0,seat,side.multiplyScalar(W),tall.multiplyScalar(H),
             face,W*Q(.26,.52),hue,.731+.319*pale+Q(-.103,.103),2,2,Q()>.5,0,.75)
          if(droop>1.05){
             const d=branch.clone().lerp(tip,.491)
             const yaw=turn+(i%2?-.87:1.33)
             S.frond(name,d,face,W*Q(.64,.973),yaw,.87+.168*pale,0x78a254)
          }
       }
       for(let k=-1;k<=1;k++){
          const head=k===0?tip:branch.clone().lerp(tip,R(.03,.756)).addScaledVector(left,k*s*R(.14,.303))
          if(k)head.y+=R(-.134,.264)*s
          const W=R(.573,.89)*min(1.13,s*(short?.938:.786))*(1.+.38*tuft)
          if(k&&radius>.018&&head.distanceTo(branch)>.43*W){
             const fork=branch
             const elbow=fork.clone().lerp(head,.53).addScaledVector(UP,.085*W)
             S.tendril(name,[fork,elbow,head],radius*.343)
          }
          const q=turn+.496*k
          const F=polar(1,q,R(.176,1.276)+.41*lift).normalize()
          const side=polar(1,q+PI*.5,R(-.61,.579)).normalize()
          const out=F.clone().addScaledVector(side,-F.dot(side)).normalize()
          const rise=out.clone().cross(side).normalize()
          const high=R(.711,.956)
          S.patch(name,'spray',R(0,16)|0,head,side.multiplyScalar(W),rise.multiplyScalar(W*high),
             out,W*R(.35,.59),hue,.79+.27*pale+R(-.107,.196),2,2,R()>.5,0,.812)
          if(R()<.47)S.frond(name,head,out,W*R(.341,.727),q,.856+.223*pale,pale>.47?0x79a854:0x519673)
       }
    }
 }
 branches.length=0
}
