import * as T from 'three'
import {batch,mesh,v,PI,sin,cos,tau} from './造型.js'
import {rootExposure} from './遮光.js'
import {motes} from './浮尘.js'
import {weave} from './枝网.js'
import {overgrowth} from './荒草.js'
import {runners,attach} from './悬须.js'
import {revive} from './转运.js'
import {lightingKit} from './洞光.js'
import {rng} from '../../v2/造型.js'
import {crystal as gem,coreLevel as room,machinery,sanctum,visitor,chamberPose,rootWalk,toChamber,deckWidth} from '../中轴.js'

const {deck,console:slab}=sanctum
const high=room.ceiling-gem.y,low=room.floor-gem.y
const radius=room.r
const at=(a,x,y,z)=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)]
const box=(b,a,x,y,z,w,h,d,c)=>b.box(at(a,x,y,z),[w,h,d],c,a)
const add=(g,b,material,name)=>{
 const o=mesh(g,b.geometry(),material,false)
 o.name=name
 return o
}
export const roomEye=deck+visitor.eye
export const roomViews=[
 ['根厅入口','门后的蓝光','顺着桥面向前，穿过两道石门。',...chamberPose(0)],
 ['控制黑石','黑石的刻痕','轻触黑石或按 E，切换铭文和桥面的光。',toChamber([2.45,roomEye,39.7]),toChamber([4.4,deck+2.65,34]),56],
 ['中枢全景','中枢室全景','从侧面看石桥、主根和半球内壁之间的落差。',toChamber([-34,-5,70]),toChamber([0,-4,7]),59],
 ['回望石门','来时的石桥','从根下回望，石门沿着弧形内壁向两侧延伸。',toChamber([-2.5,roomEye,23]),toChamber([10,-5,83]),61]
]
export const heroView=['飞行石','飞行石中枢','沿桥靠近，拖动环视。轻触右侧黑石或按 E 切换铭文亮度。',toChamber([-2.1,roomEye,50]),toChamber([0,-4,0]),50]
export function narrowFrame(i){
 if(i===7)return [toChamber([1.42,roomEye,55]),toChamber([1,-4,0]),78]
 if(i===11)return [toChamber([2.85,roomEye,42.15]),toChamber([5.25,deck+2.05,34]),79]
 if(i===13)return [toChamber([-1,roomEye,21.5]),toChamber([20,-1,84]),83]
}
export const coreView=i=>i===7||i>=10
export const coreStops={7:sanctum.entrance-50,10:0,11:sanctum.entrance-39.7,12:30,13:rootWalk-2}

// Open, voussoired arch. Both faces are closed so it holds up on a
// reverse view back along the bridge.
function arch(b,a,r,floor,y,inner,wall,depth,shade,n=17,shift=0){
 const outer=inner+wall
 for(const sign of [-1,1]){
    const h=y-floor,x=shift+sign*(inner+wall/2)
    box(b,a,x,floor+h/2,r,wall,h,depth,shade)
    for(const [k,w,t] of [[.02,1.14,.56],[.06,1.07,.31],[.87,1.01,.19],[.98,1.16,.43]]){
      box(b,a,x,floor+k*h,r,w*wall,t,depth+.33,0x506062)
    }
 }
 const P=(ang,d,s)=>at(a,shift+d*cos(ang),y+d*sin(ang),r+s*depth/2)
 for(let j=0;j<n;j++){
    const u=PI*(j+.006)/n,v=PI*(j+.994)/n
    const rim=j===(n-1)/2?outer+.19*wall:outer
    for(const s of [-1,1]){
      b.point(P(u,inner,s),shade);b.point(P(u,rim,s),shade)
      b.point(P(v,rim,s),shade);b.point(P(v,inner,s),shade)
      if(s===1)b.strip(4)
      // Four independent vertices for the exposed end cap.
      const k=b.point(P(u,inner,s),shade,.86+((j+1)%3)*.108)
      b.point(P(u,rim,s),shade);b.point(P(v,rim,s),shade);b.point(P(v,inner,s),shade)
      b.faces.push(k,k+1,k+2,k+2,k+3,k)
    }
 }
}
// Look through the cleft in the roots into the underside of the actual
// machine drum. The outer ring drops to the spring line of the lower room.
function soffit(b){
 const y=machinery.floor-gem.y,r=machinery.r
 const slate=0x31454b,trim=0x657775,dark=0x16262e
 const profile=[[.001,y-.19],[8,y-.19],[8,y-2.17],[11,y-2.17],
    [11,y-.82],[r-5,y-.82],[r-5,y-2.3],[r-1,y-2.3],[r-1,y],
    [r,y],[r,high+.74],[65.6,high+.74],[65.6,high-.87]]
 for(let j=0;j<96;j++){
   const a=tau*j/96,c=a+tau/96
   for(let i=1;i<profile.length;i++){
      const color=i===4||i===7?trim:i===11?dark:slate
      for(const phi of [a,c]){
         for(const [rad,h] of [profile[i-1],profile[i]])b.point(at(phi,0,h,rad),color,.84+(j%4)*.056)
      }
      b.strip(2,false)
   }
   if(j%4===0){
      const reach=(r-16)*.5
      box(b,a,0,y-1.29,11+reach,1.35,.92,reach*2,trim)
      // The two axial ribs pass UNDER the working floor of the machine room.
      box(b,a,0,y-(j%48?1.1:5.52),r+8.2,3.54,9.62,16.7,slate)
      box(b,a,0,y-2.55,r-3,.91,.68,3.26,0x738782)
   }
 }
 b.beam([0,y-1.6,0],[0,y,0],6.32,dark,6.32,16)
 for(const [R,H,W] of [[9,y-2.32,.34],[13,y-1.71,.36],[26,y-1.11,.74],[41.7,y-1.52,.42],[49,high-.3,.79]]){
   b.tube(Array.from({length:49},(_,j)=>at(j*tau/48,0,H,R)),[W,W],trim,6,96,1,0)
 }
}
// The outer shell is deep enough to see the reverses of old door leaves.
// Some are barred over. Others carry surviving parts of the bronze wheel.
function iris(b,a,y,z,r,gap=0){
 const atFace=(i,radius,d=0)=>at(a,radius*cos(i),y+radius*sin(i),z+d)
 const ring=(radius,w,color,f,c,d)=>{
    const n=1+Math.ceil((c-f)*6)
    b.tube(Array.from({length:n},(_,i)=>atFace(f+i*(c-f)/(n-1),radius,d)),[w,w],color,6,n+1,3,.023)
 }
 const brass=0x968259
 ring(r,.192,0x53635f,0,tau,0)
 ring(r*.88,.109,brass,gap,tau-.37*gap,-.082)
 ring(r*.296,.162,0x8f805e,0,tau,-.28)
 for(let i=0;i<12;i++){
    const f=i*tau/12
    if(f!==0&&f<gap)continue
    const q=i%3===0
    const p=atFace(f,r*(q?.55:.76),-.19)
    const w=q?.18:.109
    b.emit(new T.BoxGeometry(r*(q?.417:.138),w,w).rotateZ(f).rotateY(a).translate(...p),q?brass:0x697365)
 }
 b.beam(at(a,0,y,z),at(a,0,y,z-.517),r*.251,0x435453,r*.184,8)
 b.beam(at(a,0,y,z-.49),at(a,0,y,z-.59),r*.143,0x759896,r*.093,4)
}

function jamb(b,r,base,h,wide,depth){
 for(const s of [-1,1])for(const face of [-1,1]){
    const x=s*wide,z=r+face*(depth/2+.02)
    for(const dx of [-.49,.49]){
       const a=[x+dx,base+.68,z],u=[x+dx,base+h-.61,z]
       b.beam(a,u,.164,0x767969,.143,8)
    }
    for(const [v,span,d] of [[.37,1.56,.087],[.524,1.44,.176],[.762,1.29,.159],
       [h-.87,1.42,.113],[h-.59,1.44,.26],[h-.395,1.54,.099]]){
       b.box([x,base+v,z],[span,d,.49],0x63685d)
    }
    b.box([x,base+h*.48,z],[.72,h*.67,.123],0x222f30)
    b.box([x,base+h*.48,z+face*.075],[.138,h*.57,.11],0x917953)
    for(const c of [.27,.48,.69]){
       const size=c===.48?.465:.28
       b.emit(new T.BoxGeometry(size,size,.096).rotateZ(PI/4).translate(x,base+h*c,z+face*.173),0x808476)
    }
 }
}

function shell(group,kit){
 const b=batch(),R=rng(1534)
 const spans=24
 // Tall piers, recessed dark cells and interlocking courses.
 for(let j=0;j<spans;j++){
   const a=j*tau/spans,r=radius-1
   const passage=j===0
   const width=2*r*Math.tan(PI/spans)
   const wall=R(0,1)>.5?0x374349:0x354549
   const cut=passage?deck+13:low
   box(b,a,0,(high+cut)/2,r+1,width+.63,high-cut,2,wall)
   if(passage){
     for(const side of [-1,1])box(b,0,side*(width+13)/4,(cut+deck)/2,r+1,(width-13)/2,cut-deck,2,wall)
     box(b,0,0,(low+deck)/2,r+1,width,deck-low,2,wall)
   }
   const base=passage?deck:low
   if(!passage){
     box(b,a,0,-10,r-.4,13.8,54,1,0x0f1920)
     for(let i=0;i<3;i++){
       const y=low+15.7*i
       for(const side of [-1,1]){
         box(b,a,side*3.75,y+7.76,r-1.1,7.26,15.27,.59,0x223138)
         const l=side*3.75
         for(let q=0;q<6;q++){
           const z=r-1.43
           box(b,a,l,y+1.5+q*2.37,z,5.67,.158,.13,0x445353)
           box(b,a,l+R(-1.7,1.7),y+2.5+q*2.37,z,.18,1.9,.14,0x485753)
         }
       }
     }
     box(b,a,0,11.7,r-1.89,7.4,7.4,1.3,0x17242a)
     const key=(j*17+Math.floor(j*.57))%7
     if(key<3){
        const y=key===0?1.1:-5.7
        iris(b,a,y,r-2.67,5.49,key*.61)
        for(const s of [-1,1])for(let i=0;i<3;i++){
           box(b,a,s*(2.1+i*1.46),y-14-i,r-2,.57,15-i*2,.52,0x526866)
        }
     }else if(key>3){
        for(let i=-2;i<=2;i++){
           const tall=31.33+5.4*cos(i*.81+j)+3.8*sin(1.32*j+i*.31)
           box(b,a,i*2.34,12.-tall/2,r-2.63,1.49,tall,1.11,0x475557)
           box(b,a,i*2.34,12.-tall/2,r-3.19,.36,tall-1.65,.19,0x84704f)
        }
     }
     if(j%4!==1){
        for(const s of [-1,1]){
           const x=s*5.98
           b.beam(at(a,x,low,90.54),at(a,x,10,90.54),.86,0x374849,.643,8)
           for(const h of [low+6,-14,9.51])box(b,a,x,h,90.21,1.68,.68,1.14,0x736b58)
        }
     }
   }
   arch(b,a,r-2,base,passage?deck+6.3:10.9,passage?6.4:7.3,2.17,4.66,0x48545b)
   const angle=a+PI/spans
   box(b,angle,0,0,r-1.37,3.84,high-low,5.48,0x334048)
   box(b,angle,0,1,r-4.26,1.88,high-low-4,.4,0x526365)
   for(const h of [-33,-31,-20,21,23,34,36]){
     box(b,a,0,h,r-1.68,width,.38+(h===21?1:.0),1.76,h===21?0x71706a:0x424f56)
     box(b,angle,0,h,r-1.41,4.41,.62,6.6,0x475657)
   }
 }
 // Recessed radial ceiling and a much lower floor. Leave the centre
 // open for the main roots below the crystal.
 for(const s of [-1,1]){
   const y=s===1?high:low
   const inside=s===1?65:44
   for(let j=0;j<72;j++){
     const a=tau*j/72
     const c=[0x35454a,0x26343a,0x2b3941][j%3]
     for(const f of [0,1]){
       for(const r of [inside,98])b.point(at(a+f*tau/72,0,y,r),c)
     }
     b.strip(2,false)
     if(j%3===0)b.beam(at(a,0,y,inside),at(a,0,y,95),1.09,0x555b59,1.56,6)
   }
   for(const r of [inside,inside+2,83,90]){
     const pts=Array.from({length:81},(_,i)=>at(tau*i/80,0,y,r))
     b.tube(pts,[.63,.63],0x536364,7,94,1,0)
   }
 }
 soffit(b)
 // The tunnel continues beyond the southern opening.
 for(const side of [-1,1])b.box([side*6.96,deck+6,102],[1.02,13.3,14],0x213038)
 b.box([0,deck+13.7,102],[14,1.45,14],0x3f4d4a)
 jamb(b,93,deck,6.3,7.485,4.66)
 for(const z of [102,107])arch(b,0,z,deck,deck+6.2,5.8,1.04,1.24,0x556061,11)
 return add(group,b,kit.stone,'半球内壁 · 门洞与沉降石室')
}
function partition(group,kit){
 const b=batch()
 b.box([0,deck+6.65,109],[14,13.3,1.4],0x172932)
 // At the head of the bridge the old seal faces visitors on their way
 // back. Restrict the relief to the last metre, behind the arrival pad.
 for(const s of [-1,1]){
    b.box([s*3.21,deck+6.49,108.19],[6.34,13,.41],0x34474a)
    for(const x of [.21,4.87,5.37,5.99]){
       b.box([s*x,deck+5.89,107.96],[.16,11.84,.17],0x827455)
    }
    for(const y of [.37,.86,4.25,7.8,8.34]){
       b.box([s*3.08,deck+y,107.905],[6.1,.23,.214],0x5f6c69)
       for(const x of [3.92,5.11])b.beam([s*x,deck+y,107.88],[s*x,deck+y,107.64],.137,0xb0935c,.074,6)
    }
 }
 iris(b,0,deck+4.28,107.49,3.13)
 // The descending party approaches from the reverse of the old wheel.
 // Skin both faces of the same moving slab, including the brass locks.
 const rim=batch()
 for(const s of [-1,1]){
    b.box([s*3.24,deck+6.51,109.81],[6.39,12.91,.32],0x335455)
    for(const x of [.242,4.6,5.11,6.1]){
       b.box([s*x,deck+6.56,110.02],[.15,12.34,.27],0x8d7e59)
    }
    for(const y of [.61,1.25,9.36,10.21,12.41]){
       b.box([s*3.22,deck+y,110.08],[6.33,.265,.204],0x7f825d)
       for(const k of [1.31,4.16,5.56])b.beam([s*k,deck+y,110.15],[s*k,deck+y,110.41],.153,0xb0935c,.119,8)
    }
    rim.box([s*4.857,deck+5.327,110.066],[.06,7.52,.058],0x73d2d5)
 }
 const cy=deck+5.3
 iris(b,PI,cy,-110.28,3.64)
 for(let i=0;i<16;i++){
    const t=i*PI/8
    const p=[cos(t)*2.76,cy+sin(t)*2.76,110.49]
    rim.emit(new T.BoxGeometry(.32,.113,.056).rotateZ(t).translate(...p),i%2?0x6aaeb6:0x95ffff)
 }
 rim.beam([0,cy,110.838],[0,cy,111.032],.368,0x71e6fa,.186,6)
 const door=add(group,b,kit.gear,'飞行石前的轮门')
 return [door,add(door,rim,kit.lit,'轮门 · 蓝色嵌线')]
}

// Clip each corner independently. A bed immediately below the worn
// rim also carries a foot placed exactly on a seam between two stones.
function flagstone(b,left,right,front,back,R){
 const u=R(.027,.156),v=R(.023,.225),w=R(.031,.116),e=R(.033,.24)
 const a=left+.006,c=right-.006,d=front+.006,f=back-.006
 const outline=[[a,d+u],[a,f-e],[a+e,f],[c-w,f],[c,f-w],[c,d+v],[c-v,d],[a+u,d]]
 const x=(a+c)*.5,z=(d+f)*.5
 const color=[0x596967,0x74807b,0x888c7f,0x697672,0x6c787a][Math.floor(R(0,5))]
 const y=deck+R(-.003,.003)
 for(const [rise,inset,light] of [[-.19,0,.43],[-.052,0,.42],[-.01,.009,.69],[0,.019,1.45],[0,.045,1.01]]){
    for(const [i,j] of outline)b.point([i+Math.sign(x-i)*inset,y+rise,j+Math.sign(z-j)*inset],color,light*R(.79,1.16))
    if(rise>-.19)b.strip(8)
 }
 const q=b.point([x,y,z],color)
 for(let i=0;i<8;i++)b.faces.push(q,q-8+i,q-8+(i+1)%8)
}

function waymark(stone,glow,x,z,R){
 // A few sections of lost brass work remain in the mortar.
 const tint=R(0,1)<.56?0x847856:0x586b59
 const disk=(w,y,c,b=stone)=>b.beam([x,deck-.017,z],[x,deck+y,z],w,c,w,8)
 disk(.33,.008,0x1f3034)
 disk(.28,.012,tint)
 disk(.246,.014,0x34403d)
 glow.box([x,deck+.017,z],[.14,.006,.14],0x91aea1,.785)
 for(const s of [-1,1])for(let j=0;j<3;j++){
    if(j>0&&R(0,1)<.25)continue
    stone.box([x,deck+.005,z+s*(.36+.107*j)],[.417-.113*j,.012,.046],tint)
 }
}

function gallery(group,kit){
 const floor=batch(),trim=batch(),gold=batch(),R=rng(649)
 const wear=rng(821)
 const rim=0x626764
 // Slim bridge, ending in a broad, broken octagonal landing.
 for(let i=0;i<30;i++){
   const z=19.5+3*i,w=deckWidth(z)
   const n=Math.max(5,Math.round(w*.79))+(i%3===1?1:0)
   let left=-w
   floor.box([0,deck-1.275,z],[w*2,2.53,3],0x304345)
   for(let k=0;k<n;k++){
     const right=k===n-1?w:((k+1)/n*2-1)*w+R(-.46,.46)
     const split=wear(0,1)<.48
     const cut=split?z+wear(-.51,.54):z+1.5
     flagstone(floor,left,right,z-1.5,cut,wear)
     if(split)flagstone(floor,left,right,cut,z+1.5,wear)
     left=right
   }
   for(const s of [-1,1]){
     trim.box([s*(w-.26),deck+.067,z],[.53,.21,2.969],rim)
     if(i%2===0)trim.box([s*(w-.41),deck-1.67,z],[1.14,4.33,.92],0x414d52)
     if([4,9,15,17,21,26].includes(i))waymark(trim,gold,s*2.8,z,wear)
     if(i>1&&i<10){
       const x=s*R(9,w-1)
       for(let j=0;j<5;j++)trim.box([x+R(-1,1),deck+.018,z+R(-1.3,1.28)],[R(.04,.38),R(.05,.22),R(.1,.39)],0x514e46,R(0,3))
     }
   }
 }
 arch(trim,0,73,deck,deck+8.6,5.17,1.7,3.1,0x657173,13)
 jamb(trim,73,deck,8.6,6.02,3.1)
 for(const s of [-1,1]){
   for(const z of [57,71,75,88]){
     const x=s*(z===88?6.3:5.47)
     trim.box([x,deck+1,z],[1.28,2.24,1.46],0x273339)
     trim.box([x,deck+2.18,z],[1.42,.28,1.58],0x627174)
     trim.box([x,deck+.27,z],[1.46,.37,1.64],0x455551)
     trim.box([x,deck+2.39,z],[1.24,.17,1.33],0x344345)
     for(const d of [-1,1]){
        const p=[x,deck+1.49,z+d*.735]
        for(const [b,r,c,t] of [[trim,.314,0x886f48,.03],[trim,.263,0x132121,.055],[gold,.097,0x72a8ab,.067]]){
           b.emit(new T.BoxGeometry(r,r,t).rotateZ(PI*.25).translate(...p),c)
        }
     }
   }
 }
 // Shadowed supports under the bridge, drawn from their own spring line.
 for(let i=0;i<4;i++)for(const side of [-1,1]){
   const r=4.5*side
   arch(trim,-PI/2,r,low,deck-10.04,7.33,1.02,1.7,0x3b4a4e,11,41+i*18)
   // Subsequent piers also pick up the projecting nose of the terrace.
   trim.box([r,(deck+low)*.5-1.38,32+i*18],[3.15,deck-low-2.67,4.2],0x32424a)
 }
 const path=add(group,floor,kit.stone,'门至树心 · 连续桥面')
 const edges=add(group,trim,kit.stone,'石桥 · 护缘与拱门')
 return [path,edges,add(group,gold,kit.lit,'引路刻线')]
}

// A carved face with original, individually cut marks. Three depths
// on the same face give a physical recess when the script is dimmed.
function tablet(group,kit){
 const block=batch(),ink=batch(),light=batch(),R=rng(34)
 const {x,z,angle:a,width:w,height:h}=slab
 const place=(b,u,y,d,width,height,thick,col,tilt=0)=>{
   const p=at(a,u,y,d)
   b.emit(new T.BoxGeometry(width,height,thick).rotateZ(tilt).rotateY(a).translate(x+p[0],deck+p[1],z+p[2]),col)
 }
 const dark=0x1d2523,bronze=0x907453
 for(const [y,dx,dy,d,c] of [[.09,1.42,.18,3.55,0x303c40],[.24,1.26,.13,3.08,0x48483c],
   [.37,1.24,.22,3.05,0x35444a],[.55,1.15,.21,2.72,0x19282a],
   [.69,1.12,.07,2.65,0x685740],[(h+.72)/2,1,h-.72,2.2,dark],[h,.98,.035,2.14,0x647477]]){
   place(block,0,y,0,w*dx,dy,d,c)
 }
 for(const s of [-1,1]){
   for(const [u,v] of [[1.33,.52],[1.68,.35]]){
     place(block,s*u,.423,0,.205,.46,2.76,0x4b524b)
     place(ink,s*u,v,1.398,.119,.122,.049,bronze,PI/4)
   }
   place(ink,s*1.569,4.016,1.144,.081,.71,.06,bronze)
   place(block,s*(w/2-.143),(h+.74)*.5,1.112,.126,h-.86,.056,0x475050)
   place(ink,s*(w/2-.23),(h+.74)*.5,1.13,.022,h-1.06,.023,bronze)
   place(ink,s*(w/2+.006),2.71,0,.026,3.64,1.83,0x293238)
   for(let j=0;j<7;j++){
      place(ink,s*(w/2+.025),1.07+j*.51,0,.025,.047,1.53,0x0b1318)
      place(ink,s*(w/2+.031),1.26+j*.51,.4*sin(j),.027,.34,.054,0x121e21)
   }
 }
 for(const y of [.92,3.32,h-.18])place(ink,0,y,1.118,w-.48,.025,.02,bronze)
 const hue=[0xd9b276,0xbc8e57,0xf0cb8d,0xdda660]
 const M=rng(7132)
 function mark(x,y,len,tilt,thickness=.019,gold=0xedb576){
   place(ink,x,y,1.111,len+.026,thickness+.031,.02,0x03090e,tilt)
   place(light,x,y,1.126,len,thickness,.015,gold,tilt)
 }
 const cuts=[
    '0c 02 68 9e','06 24 6a8 7d','148 179 79','0a2 1d bd','147c 67 2b',
    '279 761 8b','208 c6 8e ba','3a5 4d 02','1364 7ec','1d 35 c8 9b',
    '3c 172 8d 67','215 5b9 03','06d2 45','02 1d 65 7b','086 5d 6c',
    '1b 739 8e','0d 14 74 5e','23d 425 ab','21a 30 5c','1358a6 4d'
 ]
 function rune(x,y,s,k,hand){
    const key=cuts[Math.floor(M(0,cuts.length))]
    const v=M(.75,1.23),d=M(.72,1.24),t=hue[Math.floor(M(0,hue.length))]
    const pair=i=>{
       const code=parseInt(i,16)
       const h=(2-Math.floor(code/3))*.045*d
       return [(code%3-1)*s*.061*v+h*hand,h*k]
    }
    for(const line of key.split(' ')){
       let [a,b]=pair(line[0])
       for(let j=1;j<line.length;j++){
          const [c,d]=pair(line[j])
          mark(x+(a+c)/2,y+(b+d)/2,Math.hypot(c-a,d-b)+.01,Math.atan2(d-b,c-a),M(.014,.023),t)
          a=c;b=d
       }
    }
 }
 // The rows are cut as short groups with lost strokes and changes of hand.
 const rows=[[3,4,3],[4,5],[2,3,4],[3,4,3],[5,3],[4,2,3],[2,3]]
 for(let i=0;i<rows.length;i++){
   const line=rows[i],advance=i===6?.193:.239
   const y=3.048-i*.313
   let left=-.5*((line.reduce((a,n)=>a+n,0)-1)*advance+(line.length-1)*.128)
   for(const run of line){
      for(let j=0;j<run;j++){
         const x=left+R(-.017,.017),v=y+R(-.013,.014)
         const s=R(0,1)<.5?1:-1,k=R(.8,1.16)
         const hand=M(-.12,.12)
         rune(x,v,s,k,hand)
         left+=advance
      }
      left+=.128
   }
 }
 // Joined copper wings and a small raised gem, echoed on the reverse.
 for(let i=0;i<24;i++){
   const a=i*PI/12
   place(ink,.438*cos(a),3.89+.438*sin(a),1.142,.136,.049,.084,bronze,a+PI/2)
   if(i%3===0)mark(.274*cos(a),3.89+.274*sin(a),.137,a,.021)
 }
 for(const s of [-1,1]){
    for(let i=0;i<5;i++){
       const a=.122*i+.077,w=.602-i*.081
       place(ink,s*(.908+.061*i),3.825+.094*i,1.15,w,.057,.073,bronze,s*a)
       mark(s*(.686+.114*i),3.812+.08*i,.086,s*a,.017)
    }
    for(const y of [2.531,1.61])place(ink,s*1.37,y,1.12,.079,.081,.031,bronze,PI*.25)
 }
 place(ink,0,3.89,1.128,.243,.243,.048,bronze,PI*.25)
 place(light,0,3.89,1.153,.173,.173,.09,0x69e9fe,PI/4)
 // A relief on the back is visible when looking towards the entrance.
 for(const s of [-1,1]){
   place(ink,s*1.39,2.69,-1.133,.043,3.26,.07,bronze)
   place(ink,0,2.69+1.615*s,-1.133,2.78,.041,.07,bronze)
   for(let j=0;j<5;j++){
     place(ink,s*(.31+j*.173),2.42,-1.147,.071,1.14+j*.32,.087,0x525649)
     place(ink,s*(.31+j*.173),3.18+j*.16,-1.148,.097,.08,.087,bronze)
   }
 }
 place(ink,0,3.35,-1.151,.48,.48,.073,bronze,PI/4)
 place(light,0,3.35,-1.197,.27,.27,.053,0x63d8ec,PI/4)
 for(const side of [-1,1]){
   for(let i=0;i<5;i++){
     const y=.99+i*.79
     place(ink,side*(w*.5-.139),y,1.15,.058,.058,.035,0xb6966a,PI/4)
     place(ink,side*(w*.5-.139),y,1.17,.024,.024,.015,0x443c36,PI/4)
   }
   for(const t of [.038,.154]){
     place(ink,0,h+.023,side*(1-t),w-2*t,.023,.028,bronze)
     place(ink,side*(w*.5-t-.11),h+.023,0,.027,.025,2-2*t,bronze)
   }
 }
 const obj=add(group,block,kit.stone,'控制黑石 · 玄武岩与旧铜')
 const bevel=add(group,ink,kit.stone,'凹刻字槽')
 const marks=add(group,light,kit.lit,'亮起的铭文')
 return [obj,bevel,marks]
}

function stonework(group,kit,parts){
 if(!parts)return [shell(group,kit),...partition(group,kit),...gallery(group,kit),...tablet(group,kit)]
 // The blue inlay travels with the wheel. All other fragments are
 // fixed to the hall and share this room's live lighting uniforms.
 const items=[]
 for(const [i,key] of ['stone','gear','lit','stone','stone','lit','stone','stone','lit'].entries()){
    const [name,g]=parts[i]
    const o=mesh(i===2?items[1]:group,revive(g),kit[key],false)
    o.name=name
    items.push(o)
 }
 return items
}
export function rootHall(group,heart,packet){
 group.position.set(gem.x,gem.y,gem.z)
 const kit=lightingKit(),stones=stonework(group,kit,packet?.stones)
 const [wall,seal,,path,edges,,...buttons]=stones
 const tangle=packet?attach(group,kit,Object.fromEntries(Object.entries(packet.tangle).map(([k,g])=>[k,revive(g)]))):runners(group,kit,heart.lines)
 const secondary=tangle.roots
 const branches=packet?add(group,{geometry:()=>revive(packet.boughs)},kit.wood,'晶体周围的交错枝杈'):weave(group,kit,heart)
 const roots=heart.roots,facet=heart.crystal.children[0]
 if(!packet)rootExposure([{geometry:roots.geometry,position:v(-gem.x,-gem.y,-gem.z)},...group.children.filter(o=>o.material===kit.wood)])
 const plants=overgrowth(group,kit)
 motes(group,kit)
 // Full-city and shell sections keep the same woven mantle. The section
 // plane omits the bridge and the grass in front of the trunk.
 roots.parent.add(branches)
 branches.position.copy(heart.crystal.position)
 const ordinary=[roots.material,facet.material]
 function show(inside){
   group.visible=inside
   // The refractive pass draws its own softened edges.
   heart.outline.visible=!inside
   roots.material=inside?kit.wood:ordinary[0]
   facet.material=inside?kit.gem:ordinary[1]
 }
 return {show,kit,path,edges,buttons,wall,seal,tangle,secondary,branches,plants,stones}
}
