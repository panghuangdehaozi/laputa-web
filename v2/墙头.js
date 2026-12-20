import * as T from 'three'
import {v,polar,D,rng,PI,TAU,sin,cos,min,max} from './造型.js'
import {waterway} from './水渠.js'
import {laneUnder,behindSteps} from './阶街.js'
import {freeLot} from './地块.js'

// Broad trapezoids follow the curve. Each block has a broken corner, a worn
// arris and a short vertical return instead of a stack of rectangular boxes.
export function coping(W,point,u,middle,pitch,height,thickness,width,rng1){
 const R=rng1,w=width*.5,s=(pitch-.009)/2
 const x=u,z=middle,lo=height-thickness*.5,hi=height+thickness*.5
 const ends=[]
 const c=R()<.141
 for(const [k,[side,edge]] of [[-1,1],[1,1],[1,-1],[-1,-1]].entries()){
    const scar=edge>0&&R()<(c?.83:.143)
    const a=max(.013,min(.49*s,scar?R(.094,.274):R(.017,.069)))
    const b=scar?R(.128,.443):R(.022,.113),dip=scar?R(.016,.056):R(0,.007)
    const tail=z+w*edge
    const A=[x+(s-a)*side,tail,dip]
    const B=[x+s*side,tail-b*edge,dip*.93]
    if(k%2===0)ends.push(B,A);else ends.push(A,B)
 }
 const corners=ends.length,verts=[],tri=[]
 const put=(p,q,t,s)=>{
    const j=verts.length/3
    verts.push(...p.toArray(),...q.toArray(),...t.toArray())
    tri.push(j,j+1,j+2)
    if(s){verts.push(...s.toArray());tri.push(j,j+2,j+3)}
 }
 const rows=ends.map(([a,b,d])=>{
    const bevel=R(.009,.034)+.273*d
    return [point(a,lo,b),point(a,hi-d-bevel,b),point(a-Math.sign(a-x)*bevel,hi-d,b-Math.sign(b-z)*bevel)]
 })
 const centre=point(x,hi+.001,z)
 for(let j=0;j<corners;j++){
    const A=rows[j],B=rows[(j+1)%corners]
    put(A[0],B[0],B[1],A[1]);put(A[1],B[1],B[2],A[2])
    put(A[2],B[2],centre)
    if(j>0&&j<corners-1)put(rows[0][0],B[0],A[0])
 }
 W.put(W.raw(verts,tri))
}

// Dormers on high stone caps follow the shelter of the slope. Recessed
// shadows and the narrow ledge turn with the radial frame of the turret.
export function dormers(W,at,style,R,az,H,n){
 const {put,tint,box,beam}=W
 const random=rng(53474+Math.floor(az*1491))
 const size=R*.83
 const count=n===1?7:n===2?9:8
 for(let i=0;i<count;i++){
    const yaw=TAU*(i+.5)/count
    if(random()<.18||cos(yaw)<-.192)continue
    const A=yaw+az,r=.633
    const scale=size*random(.821,1.12),L=.094*scale
    const y=.454+H*.119
    const p=(x,h,d=0)=>at(yaw,y+h,r).add(polar(x,A+PI/2,0)).add(polar(d,A,0))
    const width=.733*L
    const frame=(x,h,d,w,b,depth)=>box(p(x,h,d),w,b,depth,A)
    tint('stone')
    frame(0,.976*L,-.116,L*1.989,2.18*L,.361)
    tint('gloom')
    frame(0,L,.078,1.417*L,2.022*L,.026)
    tint('slab')
    frame(0,0,.072,L*2.58,.314*L,.206)
    for(let side of [-1,1]){
       frame(side*.829*L,L,.073,.336*L,2.131*L,.094)
       const pt=p(side*width,1.972*L,.146)
       const top=p(0,2.541*L,.146)
       beam(pt,top,.023,.024,6)
       const q=new T.Quaternion().setFromEuler(new T.Euler(0,A,-side*.624,'YXZ'))
       box(p(side*width*.509,2.257*L,-.043),1.36*L,.023,.402,q)
    }
    if(i%3===0){
       tint('patina')
       frame(0,1.013*L,.102,.016,1.976*L,.031)
    }
 }
 W.tint()
}

// Groups of saxifrage and tall grass colonise the outer lip of a few bays.
// A smooth field controls the gaps between groups. Never seed a doorway,
// landing, road, near a flume or in the open space of the two collapses.
export function windflowers(S,doorstep){
 const R=rng(81739547)
 for(const [r,y,n,offset] of [[49.588,12.5,20,0],[41.635,23.5,18,-.032],[34.228,31.5,17,.104]]){
    const count=Math.round(TAU*r/.103)
    for(let i=0;i<count;i++){
       const a=-PI+TAU*(i+R(0,.82))/count,j=(a-offset)*n/TAU
       const rad=r+R(-.137,.042)
       if(r>47&&(a>-54.5*D&&a<-35.5*D||a>62.9*D&&a<72.61*D))continue
       if(Math.abs(j-Math.round(j))*TAU/n*r<1.71)continue
       const patch=.41*sin(j*3.08+.417*r)+.47*sin(j*8.671)+.361*cos(j*19.13+.476)+R(-.286,.21)
       if(patch<.418)continue
       const p=polar(rad,a,y+.118)
       if(waterway(p,.346)||doorstep(p,.43)||laneUnder(rad,a,y,.217)||behindSteps(rad,a,y,.368)||!freeLot(p,.232))continue
       const source=r<37?'citadel':r<45?'middle':a>0?'outerEast':'outerWest'
       const h=R(.067,.164)*(.732+.568*patch)
       // Tips and the seed stalks are all attached below the masonry surface.
       const root=polar(rad,a,y+.083)
       for(let k=0;k<9;k++){
          const q=polar(R(.004,.063),k*2.399,y+.07,root.x,root.z)
          const angle=k*2.478+a+R(-.598,.539)
          const light=sin(a*17.-2.51)+R(-1.,1.)
          S.blade(source,q,angle,R(.006,.013),h*R(.682,1.177),R(.019,h*.92),light>.614?0xacb949:light>-.129?0x889937:0x567439)
       }
       if(R()<.088&&h>.101)S.frond(source,p,polar(.87,a,.49),h*R(.47,1.029),a+.277,1.193,0x8aab45)
       if(h<.096||R()>.208)continue
       const tip=root.clone().add(polar(.076,R(.17,2.29),h*1.276))
       S.tendril(source,[root,tip],.0052)
       S.bloom(tip,a,R(.015,.029),R()>.77?0xffd384:0xfffbea,source)
    }
 }
}
