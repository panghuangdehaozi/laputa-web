import {ShapeUtils,Vector2} from 'three'
import {v,polar,TAU,rng,sin,cos,min,max,lerp} from '../v2/造型.js'
import {basins,cloisterBank,level,southStairs} from './水系.js'
import {wildBanks} from './野岸.js'

// Variably worn, low stone coping and sod. Heights are intentionally
// discontinuous at some joins, yet the walking surface stays continuous.
function border(W,p,R){
 const {lines,id}=p
 const {put,tint,skin,raw}=W
 const miter=lines.map((e,i)=>{
    const q=lines[(lines.length+i-1)%lines.length]
    const a=1/(1+e.nx*q.nx+e.nz*q.nz)
    return [(e.nx+q.nx)*a,(e.nz+q.nz)*a]
 })
 const grass=[],seam=[],roots=[],ledge=[]
 const short=id>2,round=id===2
 let seed=id*7.1,clump=R()
 for(const [i,e] of lines.entries()){
    const n=(i+1)%lines.length
    const u0=miter[i],u1=miter[n]
    function pt(t,d,y){
       return v(e.x+t*e.a+d*lerp(u0[0],u1[0],t),y,e.z+t*e.b+d*lerp(u0[1],u1[1],t))
    }
    const lip=[]
    // The first bank of the big opening has a surviving flagstone sill.
    const sill=id===0&&(e.z===28.28&&e.a<0||e.z===23.41&&e.a>0)||id===1&&i===12
    const count=round?1:max(1,Math.round(e.L/(sill?.415:short?.59:.318)))
    for(let j=0;j<count;j++){
       const a=j/count,b=(j+1)/count
       const lean=R(-.005,.004),ht=level+R(.025,.034)
       const stone=sill||round&&(i<11||i>21&&i<36||i>46)||sin(seed*.902)+cos(seed*.37)+R(-.6,.4)>(short?1.27:.84)
       const gap=min(.0019/e.L,.012/count)
       const width=sill?R(.268,.303):round?.181:R(.108,.19)
       const off=R(-.029,.008)
       if(stone){
          function course(t,h){
             return [pt(t,off+.006,level-.1),pt(t,off,h-.01),pt(t,off+.009,h),
                pt(t,width-.009,h+lean),pt(t,width,h-.008),pt(t,width,level-.082)]
          }
          const g=course(a+gap,ht),k=course(b-gap,ht+R(-.004,.004))
          tint(R()<.23?'facing':'paver')
          put(skin([g,k],false,false))
          put(raw([...g,...k].flatMap(q=>q.toArray()),[0,1,5,1,4,5,1,2,3,1,3,4,
               6,11,7,7,11,10,7,9,8,7,10,9]))
       }
       const sub=round?2:short?4:6
       for(let q=0;q<sub;q++){
          const t=lerp(a,b,q/sub)
          const x=e.x+t*e.a,z=e.z+t*e.b
          const sm=sin(5.621*x+2.26*z)+.521*cos(9.2*x-7.6*z)
          const hum=.381*sin(31*x+37*z)+.534*cos(57*x-31*z)
          const wave=sm*.016+hum*.009
          const y=level+.036+max(-.012,wave*.613)
          const reach=max(0,.72*cos(1.613*x+.92*z)+.59*sin(2.98*z-1.28*x)+.26*sm)
          const f=stone?width-.014+wave*1.93:max(-.123,-.033+wave-.015*max(0,sm)-reach*min(.082,e.L*.174))
          lip.push([t,stone?-.027:min(f,0)])
          const cap=stone?min(y,ht-.003+.009*sm):y
          grass.push([pt(t,f+.027,level-.014),pt(t,f-.006,cap-.013),
             pt(t,f,cap),pt(t,f+.041,cap+.004),pt(t,max(.214,f+.07),y),
             pt(t,.342,level+.029+wave*.248),pt(t,.434,level-.006)])
          seam.push([pt(t,0,level-.128),pt(t,-.004+wave*.24,level+.019)])
          if(!stone&&q===0&&R()<.378)roots.push([pt(t,-.008,cap-.002),e])
       }
       if(!stone&&(!short||R()<.58)){
          clump=clump*.56+R()*.44
          if(clump>.412)reedBed(W,pt((a+b)*.5,.073,level+.034),R,short?.082:.134,clump>.59)
       }
       seed+=R(.745,1.254)
    }
    // Grow the submerged ramp with the sod, not just the underlying
    // masonry. A continuous toe under the overhang gives both walking
    // and swimming a gradual change of support, even on a diagonal.
    for(const [q,[t,d]] of lip.entries()){
       const u=sill&&q>1&&q<lip.length-2?.019:min(d,lip[q-1]?.[1]??-.038,lip[q+1]?.[1]??-.038)
       ledge.push([pt(t,-.343,level-.108),pt(t,u-.092,level-.013),
          pt(t,u-.032,level+.008),pt(t,u+.009,level+.022),
          pt(t,.067,level+.026),pt(t,.321,level+.016)])
    }
 }
 // Closed in plan, open across the bank profile. Closing the profile
 // instead would span two treads with an invisible triangle.
 for(const rows of [grass,seam,ledge])rows.push(rows[0])
 tint('lawn');put(skin(grass,true,false))
 put(skin(ledge,true,false))
 tint('facing');put(skin(seam,true,false))
 tint('bush')
 for(const [p,e] of roots){
    const d=R(.031,.075)
    W.oval(v(p.x-e.nx*.032,p.y-.007,p.z-e.nz*.032),d,d*.33,d*.769,0,0)
 }
}

// Long arching sedge blades. Fold the centre toward the light and use
// little sprays of star-shaped flowers at just a few bends of the water.
function reedBed(W,p,R,span,bloom){
 const xyz=[],faces=[]
 for(let j=0;j<19;j++){
    const a=R(0,TAU),u=R(0,span),x=p.x+u*sin(a),z=p.z+u*cos(a)
    const h=span*R(.418,1.166),bend=h*R(.163,.93),sw=R(.0021,.0081)
    let k=xyz.length/3
    for(let i=0;i<4;i++){
       const t=i/3,r=bend*t*t,w=sw*(1-t*t)
       const y=p.y-.028+h*(t-.302*t*t*t)
       for(const side of [-1,1])xyz.push(x+r*sin(a)+side*w*cos(a),y,z+r*cos(a)-side*w*sin(a))
       if(i>0){faces.push(k,k+2,k+1,k+1,k+2,k+3);k+=2}
    }
 }
 W.tint('bush')
 W.put(W.raw(xyz,faces))
 if(!bloom)return
 const sepals=[],ids=[]
 for(let j=0;j<5;j++){
    const tip=polar(R(.013,span),R(0,TAU),p.y+R(.041,.084),p.x,p.z)
    W.beam(p,tip,.0016,.0011,4)
    W.tint('petal')
    W.oval(tip,.0041,.0034,.0042,0,0)
    W.tint('bush')
    const dir=R(0,TAU)
    for(let m=0;m<5;m++){
       const k=sepals.length/3,az=dir+TAU*m/5
       sepals.push(...tip.toArray())
       for(const side of [-1,0,1]){
          const t=polar(side?.009:.014,az+side*.389,tip.y+R(.002,.005),tip.x,tip.z)
          sepals.push(...t.toArray())
       }
       ids.push(k,k+1,k+2,k,k+2,k+3)
    }
 }
 W.tint('petal');W.put(W.raw(sepals,ids))
}

function threshold(W){
 // The small crossing sits on the same axis as the existing tower door.
 // Stone treads at either end bring the old path gently up over the water.
 const R=rng(30313)
 W.tint('stone')
 W.box(v(-7.02,32.014,16.994),1.184,.204,1.404)
 // Overlap the interior sill, including the trailing foot as both
 // travellers round the jamb on the way out.
 W.box(v(-6.984,32.006,15.601),1.10,.104,.576)
 for(const [i,{x,y,z,w,d}] of southStairs.entries()){
    const seam=R(-.186,.186)
    // Carry the soles over the open joints. The older, lower flags in
    // the tower otherwise catch the heel when climbing back out.
    W.tint('stone')
    W.box(v(x,y-.031,z),w-.011,.055,d+.0004)
    W.tint(i%5===1?'facing':'paver')
    for(const side of [-1,1]){
       const l=w*.5-seam*side
       W.box(v(x+seam+side*l*.5,y-.058,z),l-.003,.116,d-.002)
    }
 }
}

export function waterGarden(W){
 W.group('tide','庭院 · 沉城水口与旧渠','tarn')
 for(const p of basins){
    const path=p.path.map(([x,z])=>new Vector2(x,z))
    const cells=ShapeUtils.triangulateShape(path,[])
    W.tint('tarn')
    W.put(W.raw(p.path.flatMap(([x,z])=>[x,level,z]),cells.flatMap(([a,b,c])=>[a,c,b])))
    border(W,p.id===cloisterBank.id?cloisterBank:p,rng(90351+437*p.id))
 }
 threshold(W)
 wildBanks(W)
}
