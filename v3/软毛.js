import * as T from 'three'
import {v,rng,TAU,sin,cos} from '../v2/造型.js'

// The nose points down -Z. Draw on the curved pelt in latitude and
// longitude, so the eye sockets, cheek strokes and tufts share a skin.
function coat(t,a,off=0){
 const h=cos(t),s=sin(t),x=sin(a)*s,y=cos(a)*s
 const p=v(.353*x*(1-.119*h),.321*y*(1+.062*y-.075*h)-.062*h,-.527*h)
 const n=v(x*(1.09+.118*h),y,-.624*h-.145*y).normalize()
 return [p.addScaledVector(n,off),n]
}

export function littleOne(){
 const R=rng(23611),pos=[],normals=[],ink=[],indices=[]
 const g=new T.InstancedBufferGeometry()
 function point(p,n,kind=0,m=1,u=0){
    pos.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);ink.push(kind,m,u)
    return pos.length/3-1
 }
 function lathe(steps,n,row){
    const first=pos.length/3
    for(let j=0;j<=steps;j++)for(let i=0;i<n;i++){
       const k=row(j/steps,TAU*i/n)
       const next=k+1-(i===n-1?n:0)
       if(k>=first+n)indices.push(k-n,next-n,k,k,next-n,next)
    }
 }
 lathe(25,40,(u,a)=>point(...coat(Math.PI*u,a)))
 // Short, swept points break up the outline. Keep a quiet patch around
 // the eyes, and lengthen the fibres toward the back and the hips.
 for(let k=0;k<670;k++){
    const a=2.399963*k+R(-.064,.064),t=R(.525,2.902)
    if(cos(a)<-.62||t<.813&&cos(a)<.313)continue
    const w=R(.032,.101),d=R(.122,.282)
    const j=point(...coat(t,a-w,-.006),0,.97)
    point(...coat(t,a+w,-.006),0,1)
    const [tip,n]=coat(t+d,a+R(-.076,.076),R(.013,.043))
    point(tip,n,0,R(.966,1.112),1)
    point(...coat(t+d*.55,a,.024),0,R(.962,1.041))
    indices.push(j,j+1,j+3,j,j+3,j+2,j+3,j+1,j+2)
 }
 // Pairs of curved, tapered ink marks on the cheek and over the brow.
 function brush(t,a,d,b,weight){
    let last
    for(let i=0;i<=7;i++){
       const u=i/7,s=sin(Math.PI*u),m=t+d*u,c=a+b*u+.033*s
       const k=point(...coat(m,c-weight*s,.022),3,.711,-t)
       point(...coat(m,c+weight*s,.022),3,.711,-t)
       if(i)indices.push(last,last+1,k,k,last+1,k+1)
       last=k
    }
 }
 for(const sign of [-1,1]){
    for(const [t,a,d,b] of [[.74,1.21,.381,-.253],[.863,1.273,.321,-.187],[.99,1.35,.245,-.125],
       [1.911,.43,.331,.058],[2.085,.516,.26,.134],[1.837,1.76,.211,.141],[1.926,1.823,.286,.061]]){
       brush(t+R(-.083,.099),a*sign,d,b*sign,.0152)
    }
    // Two sizes of garnet eyes on each side. Each has its own rounded
    // surface so the highlight moves as the player turns around it.
    for(const [t,a,r] of [[.592,1.289,.0349],[.194,1.723,.0182]]){
       const [base]=coat(t,sign*a,.006)
       lathe(10,16,(u,b)=>{
          const n=v(sin(b)*sin(u*Math.PI),cos(u*Math.PI),cos(b)*sin(u*Math.PI))
          return point(base.clone().addScaledVector(n,r),n,2,r)
       })
    }
    // Four true space curves per cheek, fine enough to disappear from
    // the distant image. The root is still when the tips quiver.
    for(let j=0;j<4;j++){
       const [p]=coat(.486+j*.081,sign*(1.88+.083*j),-.013)
       lathe(7,5,(u,a)=>{
          const r=(1-u*.953)*.0046,b=v(0,r*cos(a),r*sin(a))
          b.x=p.x+sign*u*(.276-.021*j)
          b.y+=p.y+u*(.085-.033*j)-u*u*.067
          b.z+=p.z-u*(.132-.019*j)+.076*u*u
          return point(b,v(0,1,0),3,1,u)
       })
    }
 }
 // The blue appendage is continuous under the folds. A round cap closes
 // its last joint. The vertex shader transports these rings along a bend.
 lathe(55,24,(u,a)=>{
    const tip=Math.max(0,1-(1-u)/.151),scale=Math.sqrt(1-tip*tip)
    const seam=Math.pow(.5+.5*cos(2*Math.PI*((4.48+.64*u)*u-.233)),8)
    const radius=(.197-.023*u-.059*u*u-.009*seam)*scale
    return point(v(radius*sin(a),.926*radius*cos(a),u),v(scale*sin(a),scale*cos(a),tip+scale*(.026+.133*u)),1)
 })
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('brush',new T.Float32BufferAttribute(ink,3))
 g.setIndex(indices)
 return g
}
