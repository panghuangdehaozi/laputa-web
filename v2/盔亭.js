import * as T from 'three'
import {v,polar,lerp,rng,TAU,PI,min,max,cos,sin,hypot} from './造型.js'
// The masons laid each row on a different bed. At the mouth of a dome
// the joints are upright. At the crown the plates flatten towards the plug.
// A separate sandstone core below keeps gaps dark and closes lost tiles.
export const finialBeds=[]
export function copperHood(W,base,R,az,style,rows,n,j){
 const {box,beam,tint,lathe,put,raw,oval}=W
 const Q=rng(23374+n*7381+j*1363)
 const cool=sin(az*5+n)>.327
 const patinated=style==='band'||style==='chain'
 const lean=style==='slope'
 const L=(r,a,y)=>polar(r,a+az,y+base.y,base.x,base.z)
 const O=(p,x,y,d,a)=>p.clone().add(polar(x,a+PI/2,y)).add(polar(d,a,0))
 const basal=rows[0][1],end=rows.at(-1)[1]
 const phase=Q(-.7,.7)
 for(let k=1;k<rows.length;k++){
    const [d0,y0]=rows[k-1],[d1,y1]=rows[k],x=d0*R,X=d1*R
    if(y1<basal||x<.069)continue
    const dr=X-x,dy=y1-y0,len=hypot(dr,dy)
    if(len<.044)continue
    const rise=dy/len,lift=-dr/len
    const rad=(x+X)*.5
    const N=max(8,Math.round(TAU*rad/(lean?.274:.239)))
    let a=phase+(.51*k)*TAU/N
    for(let i=0;i<N;i++){
       const hi=phase+(.51*k+(i+1)+(i===N-1?0:Q(-.106,.113)))*TAU/N
       const depth=Q(.024,.041)
       // In the steep eaves the centre of each chord must lie above the drum.
       const p=(t,h,d)=>L(x+h*dr+d*rise,lerp(a,hi,t),y0+h*dy+d*lift)
       const patchy=.48*sin(a*5-az+1.6*k)+.217*cos(7*a-.45*k+az)+.308*sin(12*a+.84*k)
       const mat=patinated&&patchy>.509?'verdigris':patchy>.76?'oldPaving':patchy<-.74?'paver':lean?'slab':cool?'pier':'stone'
       const bad=patchy>.24&&Q()<.141
       const hole=bad&&Q()<.236
       const joint=min(.079,.0041/len)
       if(!hole){
          const low=joint+(bad?Q(.071,.149):0)
          const verts=[],ii=[]
          const u=Q(.008,.018),l=Q(.066,.094)
          const inside=Q(.067,.105),vtop=1-joint
          // A shallow top, bevel and broken arris into the core.
          const ring=[[u,low],[1-u,low],[1-u,vtop],[u,vtop]]
          for(let [t,h] of ring){
             const side=t>.5?-1:1,b=h>.5?-1:1
             const q=p(t+side*l,h+b*inside,depth)
             verts.push(...q.toArray())
          }
          const bevel=depth-.006
          for(let [t,h] of ring)verts.push(...p(t,h,bevel+Q(-.004,.002)).toArray())
          for(let [t,h] of ring)verts.push(...p(t,h,-.019).toArray())
          ii.push(0,1,2,0,2,3)
          for(let m of [0,4])for(let s=0;s<4;s++){
             const b=m+s,c=m+(s+1)%4
             ii.push(b,b+4,c,c,b+4,c+4)
          }
          const cap=raw(verts,ii)
          const G=[],u0=Q(.017,.71),v0=Q(.071,.61)
          for(let t=0;t<3;t++){
             const s=(hi-a)*rad/1.443,h=len/1.443
             for(let j=0;j<4;j++){
                const m=j%4===1||j%4===2?.13:0
                G.push(u0+([0,1,1,0][j]-(j===0||j===3?-1:1)*(t===0?l:.0))*s+(.022*m),v0+(j>1?1:0)*h-(t===0?inside*(j>1?1:-1)*h:t*.007))
             }
          }
          cap.setAttribute('grainMap',new T.Float32BufferAttribute(G,2))
          tint(mat);put(cap)
       }
       if((hole||bad||patchy>.681&&Q()<.24)&&i>0){
          const loc=p(.52,lowPoint(bad),hole?.001:depth-.002)
          finialBeds.push([loc,az+.5*(a+hi),Q(.061,.156),hole?1:0])
       }
       a=hi
    }
 }
 function lowPoint(bad){return bad?.118:.081}
 tint(patinated?'harbour':'oldPaving')
 const lip=style==='band'?.564:style==='chain'?.41:style==='watch'?.888:.404
 const r0=style==='band'?.803*R:style==='chain'?.791*R:style==='watch'?.724*R:.806*R
 lathe(base,[[r0*.937,lip-.058],[r0+.036,lip-.049],[r0+.046,lip-.024],[r0+.024,lip-.021],[r0+.024,lip],[r0*.936,lip+.024]],46)
 tint(patinated?'bronze':'patina')
 lathe(base,[[r0+.046,lip-.051],[r0+.05,lip-.042],[r0+.029,lip-.034]],46)
 if(style!=='watch'){
    const count=style==='chain'?14:lean?16:12
    for(let i=0;i<count;i++){
       const a=TAU*i/count
       tint('stone')
       const h=lip-.056
       const r=style==='band'?.883*R:style==='chain'?.888*R:.849*R
       const P=L(r,a,h)
       const A=a+az
       const width=Q(.051,.083)
       box(P,width,.113,.082,A)
       tint('oldPaving')
       box(L(r,a,h+.04),width*1.39,.044,.113,A)
       // Recessed scuppers and brass mouths on the street face.
       if(cos(a)>.71||i%3===0)continue
       tint('patina')
       const q=angle=>L(r+.048,a+angle,h-.021)
       beam(P,q(0),.026,.031,8)
       const L0=L(r+.071,a,h-.029)
       tint('bronze');beam(q(0),L0,.034,.028,8)
       tint('gloom');beam(L0,L(r+.075,a,h-.029),.019,.019,8)
    }
 }
 if(style!=='slope'){
    tint('oldPaving')
    const r=style==='watch'?.211:.126
    const p0=base.clone().add(v(0,end,0))
    lathe(p0,[[0,-.116],[r,-.081],[r,-.004],[r*1.041,.014],[r,.034],[r*.813,.053],[0,.061]],22)
    tint(patinated?'harbour':'bronze')
    lathe(p0,[[r*.86,.039],[r*.84,.056],[r*.63,.069],[r*.5,.091],[r*.13,.101],[0,.101]],22)
    if(style==='chain'||style==='watch'){
       const m=L(0,0,end+.068),w=style==='chain'?.062:.093
       tint('patina');lathe(m,[[w,.01],[.761*w,.058],[.61*w,.119],[.46*w,.192],[.175*w,.251],[0,.284]],14)
       tint('bronze');oval(m.clone().add(v(0,.176,0)),w,w*1.414,w,0,1)
    }
 }
 if(style==='plain'||style==='chain'){
    const pitch=style==='plain'?8:7
    const dx=Math.PI/pitch
    const radius=(style==='chain'?.709:.724)*R
    const shape=(end-.427)*.17
    for(let i=0;i<pitch;i++){
       const ag=dx+i*TAU/pitch
       if(i%3===0&&cos(ag)>.071)continue
       const centre=L(radius,ag,.412+shape*.884)
       const yaw=ag+az
       const p=(a,h,z)=>O(centre,a,h,z,yaw)
       const w=.067*Q(.883,1.163)
       const putBox=(x,y,z,L,H,D,material)=>{
          tint(material);box(p(x,y,z),L,H,D,yaw)
       }
       putBox(0,.028,-.046,2.66*w,.221,.26,'oldPaving')
       putBox(0,-.098,-.002,3.59*w,.053,.319,'stone')
       putBox(0,.026,.103,1.911*w,.188,.039,'gloom')
       for(let s of [-1,1])putBox(s*1.089*w,.022,.096,.023,.213,.123,'paver')
       for(let k=0;k<5;k++)putBox(0,-.042+.034*k,.123,1.958*w,.011,.019,'patina')
       for(let s of [-1,1]){
          const side=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,-s*.588,'YXZ'))
          tint('patina')
          box(p(s*.785*w,.167,-.049),2.17*w,.026,.457,side)
          tint('bronze')
          beam(p(s*1.693*w,.127,.187),p(0,.205,.187),.014,.017,5)
       }
    }
 }
}
export function finialMoss(S){
 const R=rng(25854)
 for(let [p,a,w,wet] of finialBeds){
    const end=polar(.383*w,a,.11*w).add(p)
    const up=polar(.781,a,.672)
    S.frond('overhead',p,up,w,a,R(.83,1.27),wet?0x799043:0x558048)
    if(R()<.28)S.frond('overhead',end,up,w*.715,a-.616,1.269,0x92b244)
    if(R()<.114)S.bloom(end,a,.116*w,0xfffbea,'overhead')
 }
 finialBeds.length=0
}
