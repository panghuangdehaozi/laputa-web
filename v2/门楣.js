import * as T from 'three'
import {v,polar,rng,TAU,D,sin,cos,PI,min,max} from './造型.js'
// A bracket springing from the curved wall, cut back underneath the lip.
function corbel(){
 const shape=new T.Shape()
 shape.moveTo(-.061,-.157)
 for(const [u,h] of [[.037,-.147],[.042,-.131],[.031,-.11],[.041,-.072],[.077,-.027],[.109,-.018],[.105,.004],[.143,.011],[.142,.061],[.086,.091],[-.061,.087]])
    shape.lineTo(u,h)
 shape.closePath()
 const g=new T.ExtrudeGeometry(shape,{depth:.124,bevelEnabled:false})
 return g.translate(0,0,-.062).rotateY(-PI*.5)
}
// Locate each upper landing on a real floor. The door replaces one
// upper bay; the diagonal braces belong to the solid piers below it.
const galleries={
   0:[-1.73,1.238],5:[1.472,.842],9:[-2.29,.921],12:[.28,1.624],19:[2.618,1.929]
}
export function galleryAt(slot,axis,N,band){
   const spec=galleries[slot]
   if(!spec)return null
   const [middle,span]=spec
   const shift=slot===9||slot===12?0:.477
   const nearest=Math.round((middle-axis)*N/TAU-shift)
   const gate=(nearest%N+N)%N
   return {start:middle-span*.5,span,level:32+band+(slot===19?.12:.137),gate}
}
let bracket
export function towerTrim(W,x,z,r,top,style,n,axis,entry,visible,slot,balcony){
 const {box,put,cyl,lathe,beam,tint}=W
 const R=rng(Math.floor(x*1061+z*716))
 const near=(d,a,y)=>polar(r+d,a,y,x,z)
 // Separate cornices, roof gutters, corbels and an occasional eroded crest.
 W.tint('chalk')
 lathe(v(x,top,z),[[r-.1,-.59],[r+.061,-.517],[r+.047,-.44],[r+.153,-.292],[r+.115,-.213],[r-.14,-.196]],48)
 if(style!==3)for(let k=0;k<2*n;k++){
    const a=axis+k*PI/n
    if(!visible(a)||R()<.073)continue
    // The two western buttress roots have carried away the stretch
    // above the blocked window. The first intact bracket sits outside each fork.
    if(slot===18&&k>=14&&k<=18)continue
    put(bracket??=corbel(),near(0,a,top-.504),a)
 }
 W.tint('bronze')
 lathe(v(x,top,z),[[r*.943,-.24],[r*1.047,-.213],[r*1.052,-.146],[r*1.029,-.114]],42)
 W.tint('inlay')
 if(entry&&entry[0]!=='South'){
    const a=axis,dt=.52/r,span=min((top-32)/(r>3?3:2)*.89,1.21)
    const peak=32+span
    for(let side of [-1,1]){
       box(near(.031,a+side*dt,32.18),.17,.322,.24,a+side*dt)
       box(near(.027,a+side*dt,32.371),.183,.061,.234,a+side*dt)
    }
    box(near(.043,a,peak-.004),.15,.194,.138,a)
    W.tint('chalk')
    box(near(.023,a,peak+.195),1.176,.074,.201,a)
    for(let j of [-1,1])box(near(.054,a+j*.449/r,peak+.125),.094,.091,.127,a)
 }
 // Shallow galleries only on the exposed sides of some towers.
 const profile=(start,length,profile,p=30)=>{
    const g=new T.LatheGeometry(profile.map(([u,y])=>new T.Vector2(r+u,y)),p,start,length)
    put(g,v(x,0,z))
 }
 if(balcony){
    const {start,span,level}=balcony,end=start+span
    tint('ivory')
    profile(start,span,[[-.122,level-.407],[.082,level-.338],[.304,level-.155],[.477,level-.106],[.466,level+.023],[-.011,level+.019]])
    tint('chalk')
    const posts=Math.ceil(span*r/.637)
    for(let i=0;i<=posts;i++){
      const a=start+span*i/posts
      if(!visible(a))continue
      const p=near(.404,a,level)
      lathe(p,[[.101,0],[.109,.09],[.066,.114],[.049,.32],[.096,.333],[.095,.384],[0,.385]],9)
      if(i===0||i===posts)for(const y of [level,level+.369])box(near(.212,a,y),.152,.117,.452,a)
    }
    // The rhythm of the rails is independent of the supporting
    // corbels. Paired brackets meet the ring beam, never the glazing.
    const step=TAU/n
    for(let k=0;k<n;k++){
       const mid=axis+step*(k+.5)
       const centre=mid+TAU*Math.round(((start+end)*.5-mid)/TAU)
       const pair=step*r>1.52&&slot!==12
       for(const spread of pair?[-.135,.135]:[0]){
          const a=centre+spread*step
          if(a<start+.06/r||a>end-.06/r||!visible(a))continue
          tint('ivory')
          box(near(.282,a,level-.19),.174,.162,.258,a)
          const lower=level-(slot===12?.485:.628)
          const p=near(.026,a,lower),q=near(.349,a,level-.181)
          tint('chalk')
          box(near(.018,a,lower+.029),.148,.159,.185,a)
          beam(p,q,.068,.094,8)
          tint('inlay')
          box(near(.069,a,lower-.033),.157,.032,.127,a)
          tint('chalk')
          box(near(.344,a,level-.133),.178,.074,.193,a)
       }
    }
    tint('chalk')
    profile(start,span,[[.318,level+.451],[.457,level+.451],[.48,level+.406],[.458,level+.344],[.309,level+.344],[.318,level+.451]])
    tint('inlay')
    profile(start,span,[[.471,level-.074],[.48,level-.071],[.48,level-.021],[.391,level-.008]])
 }
 if([0,3,10,13,14,20].includes(slot)){
    // Abutments at the seams between pairs of window openings.
    const yaw=axis+PI/n,step=TAU/n
    for(let j=0;j<n;j+=2){
       const a=yaw+j*step
       if(!visible(a)||entry&&(j===0||j===n-1))continue
       const H=(top-32)*(slot===20?.87:.692)
       tint('ivory')
       const offset=slot===20?.066:.093
       box(near(offset,a,32+H*.5),.147,H,.238,a)
       box(near(offset,a,32.234),.232,.404,.359,a)
       box(near(offset,a,32.456),.248,.059,.381,a)
       box(near(offset,a,32+H),.219,.124,.294,a)
    }
 }
 if(entry&&entry[0]!=='South'){
    const a=axis,wide=('NorthEast East'.split(' ').includes(entry[0]))
    const span=min((top-32)/(r>3?3:2)*.89,1.21)
    const at=(u,q,d)=>near(d,a+u/r,32+q)
    if(wide){
       const height=span+.088
       tint('chalk')
       for(let side of [-1,1]){
          const p=at(.531*side,0,.421)
          lathe(p,[[.128,0],[.138,.09],[.091,.123],[.081,.18],[.058,height-.227],[.093,height-.157],[.128,height-.14],[.116,height-.04],[0,height-.037]],14)
          box(at(.53*side,.035,.228),.294,.066,.649,a)
          box(at(.532*side,height-.046,.342),.249,.097,.575,a)
       }
       box(at(0,height+.052,.274),1.46,.153,.714,a)
       tint('bronze')
       box(at(0,height+.145,.274),1.482,.074,.738,a)
       tint('inlay')
       for(let j=-1;j<=1;j++){
          const radius=j===0?.081:.052
          beam(at(.256*j,height+.079,.603),at(.256*j,height+.079,.681),radius,radius*.82,8)
       }
       tint('ivory')
       for(let j=-4;j<=4;j++)box(at(j*.142,height-.023,.518),.076,.103,.106,a)
    }else{
       tint('chalk')
       const y=span-.399
       for(let j=0;j<15;j++){
         const phi=(j+.5)*PI/15
         const center=at(.435*cos(phi),y+.449*sin(phi),.069)
         const rot=new T.Quaternion().setFromEuler(new T.Euler(0,a,phi-PI*.5,'YXZ'))
         box(center,.083,j===7?.196:.136,.169,rot)
       }
       if([14,20].includes(slot)){
         const post=at(-.489,span+.26,.196)
         beam(at(-.489,span+.26,.042),post,.024,.018,10)
         tint('bronze')
         lathe(post,[[.05,-.217],[.076,-.194],[.061,-.092],[.104,-.083],[.044,-.036],[.012,.024]],8)
       }
    }
 }
 W.tint()
}
