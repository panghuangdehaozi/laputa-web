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
      box(b,a,0,y-1.1,r+8.2,3.54,9.62,16.7,slate)
      box(b,a,0,y-2.55,r-3,.91,.68,3.26,0x738782)
   }
 }
 b.beam([0,y-1.6,0],[0,y,0],6.32,dark,6.32,16)
 for(const [R,H,W] of [[9,y-2.32,.34],[13,y-1.71,.36],[26,y-1.11,.74],[41.7,y-1.52,.42],[49,high-.3,.79]]){
   b.tube(Array.from({length:49},(_,j)=>at(j*tau/48,0,H,R)),[W,W],trim,6,96,1,0)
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
 b.box([0,deck+6.65,109],[14,13.3,1.4],0x172932)
 for(const z of [102,107])arch(b,0,z,deck,deck+6.2,5.8,1.04,1.24,0x556061,11)
 return add(group,b,kit.stone,'半球内壁 · 门洞与沉降石室')
}

function gallery(group,kit){
 const floor=batch(),trim=batch(),gold=batch(),R=rng(649)
 const rim=0x626764
 // Slim bridge, ending in a broad, broken octagonal landing.
 for(let i=0;i<30;i++){
   const z=19.5+3*i,w=deckWidth(z)
   const n=Math.max(3,Math.round(w*.49))
   let left=-w
   floor.box([0,deck-1.275,z],[w*2,2.53,3],0x27323a)
   for(let k=0;k<n;k++){
     const right=k===n-1?w:((k+1)/n*2-1)*w+R(-.69,.69)
     floor.box([(left+right)*.5,deck-.16,z],[right-left-.028,.32,2.966],
       [0x657578,0x6c7a7c,0x77827e,0x647175][Math.floor(R(0,4))])
     left=right
   }
   for(const s of [-1,1]){
     trim.box([s*(w-.26),deck+.067,z],[.53,.21,2.969],rim)
     if(i%2===0)trim.box([s*(w-.41),deck-1.67,z],[1.14,4.33,.92],0x414d52)
     trim.box([s*2.35,deck+.006,z],[.19,.014,2.965],0x434e52)
     trim.box([s*2.17,deck+.009,z],[.048,.019,2.966],0xcaa372)
     gold.box([s*2.35,deck+.017,z],[.026,.016,2.95],0x37777a)
     if(i%3===1){
       for(let u=0;u<3;u++)trim.box([s*(2.57+.19*u),deck+.008,z],[.086,.018,.93-u*.22],0xd6ac72)
       gold.box([s*2.35,deck+.037,z],[.14,.025,.14],0xb9bd93,PI/4)
     }
     if(i>1&&i<10){
       const x=s*R(9,w-1)
       for(let j=0;j<5;j++)trim.box([x+R(-1,1),deck+.018,z+R(-1.3,1.28)],[R(.04,.38),R(.05,.22),R(.1,.39)],0x514e46,R(0,3))
     }
   }
 }
 arch(trim,0,73,deck,deck+8.6,5.17,1.7,3.1,0x657173,13)
 for(const s of [-1,1]){
   for(const z of [57,71,75,88]){
     const x=s*(z===88?6.3:5.47)
     trim.box([x,deck+1,z],[1.28,2.24,1.46],0x273339)
     trim.box([x,deck+2.18,z],[1.42,.28,1.58],0x627174)
     for(let i=0;i<3;i++)gold.box([x,deck+1.68-i*.2,z+.74],[.48,.067,.024],0x658782)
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
 add(group,gold,kit.lit,'引路刻线')
 return {path,edges}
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
 const dark=0x141f21,bronze=0x9b8359
 for(const [y,dx,dy,d,c] of [[.09,1.42,.18,3.55,0x303c40],[.24,1.26,.13,3.08,bronze],
   [.37,1.24,.22,3.05,0x35444a],[.55,1.15,.21,2.72,0x19282a],
   [.69,1.12,.07,2.65,bronze],[(h+.72)/2,1,h-.72,2.2,dark],[h,.98,.035,2.14,0x647477]]){
   place(block,0,y,0,w*dx,dy,d,c)
 }
 for(const s of [-1,1]){
   place(block,s*(w/2-.143),(h+.74)*.5,1.112,.126,h-.86,.056,0x475050)
   place(ink,s*(w/2-.23),(h+.74)*.5,1.13,.022,h-1.06,.023,bronze)
   place(ink,s*(w/2+.006),2.71,0,.026,3.64,1.83,0x293238)
   for(let j=0;j<7;j++){
      place(ink,s*(w/2+.025),1.07+j*.51,0,.025,.047,1.53,0x0b1318)
      place(ink,s*(w/2+.031),1.26+j*.51,.4*sin(j),.027,.34,.054,0x121e21)
   }
 }
 for(const y of [.92,3.32,h-.18])place(ink,0,y,1.118,w-.48,.025,.02,bronze)
 function mark(x,y,len,tilt,thickness=.022){
   place(ink,x,y,1.111,len+.024,thickness+.044,.02,0x03090e,tilt)
   place(light,x,y,1.127,len,thickness,.016,0xffcb72,tilt)
 }
 for(let row=0;row<7;row++)for(let col=0;col<10;col++){
   const x=-1.205+col*.268+R(-.013,.013),y=3.1-row*.327+R(-.01,.01)
   const u=R(0,1)<.5?1:-1
   mark(x-.048*u,y,.197,PI/2)
   mark(x,y+.078*u,.127,0)
   if(R(0,1)<.7)mark(x+.044*u,y-.038,.10,PI/2)
   if(R(0,1)<.47)mark(x,y-.084,.115,0)
   if(R(0,1)<.54)mark(x+.005,y+.009,.122,PI/4*u)
   if(R(0,1)<.44)mark(x-.082*u,y-.019,.046,PI/2,.016)
 }
 for(let i=0;i<8;i++){
   const a=i*PI/4
   mark(.404*cos(a),3.905+.404*sin(a),.317,a+PI/2,.029)
   mark(.244*cos(a),3.905+.244*sin(a),.148,a,.023)
 }
 for(const s of [-1,1]){
   for(let i=0;i<4;i++)mark(s*(.97+.074*i),3.76+i*.1,.605-.114*i,0,.026)
 }
 place(light,0,3.905,1.147,.148,.148,.072,0x85faff,PI/4)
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

export function rootHall(group,heart,packet){
 group.position.set(gem.x,gem.y,gem.z)
 const kit=lightingKit(),wall=shell(group,kit)
 const {path,edges}=gallery(group,kit),buttons=tablet(group,kit)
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
   roots.material=inside?kit.wood:ordinary[0]
   facet.material=inside?kit.gem:ordinary[1]
 }
 return {show,kit,path,edges,buttons,wall,tangle,secondary,branches,plants}
}
