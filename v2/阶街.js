import {porch} from './檐下.js'
import {causeways} from './街雨.js'
import {flights} from './长阶.js'
import {routes} from './高廊.js'
import * as T from 'three'
import {D,rng,polar,PI,TAU,sin,cos,max,min,lerp,facade,v} from './造型.js'
import {freeLot,lots,lanes} from './地块.js'
// Arc length is the running distance, including the intermediate landings.
// The two stairways follow two different circles and reach the stone walks.
export const ascents=[
 [43.748,-87.66,-56.08,12.48,23.71,.922,22,26,39.73],
 [35.902,-31.6,-3.36,23.49,32.071,.858,18,25,30.95]
]
export const streets=[
 [44.86,12.48,-19.914,-6.06,.812],[44.909,12.48,-5.95,6.88,1.136],
 [44.68,12.48,13.118,18.68,.834],
 [44.868,12.48,49.82,59.561,.93],[47.667,12.48,76.87,81.36,.93],[44.672,12.48,87.42,91.6,.91],
 [44.64,12.48,110.34,121.65,.939],[44.39,12.48,125.91,132.35,.96],
 [45.761,16.216,158.74,171.733,.554],[45.872,16.216,180.62,190.48,.559],
 [46.93,12.48,-162.61,-151.19,1.104],[45.332,15.393,-113.58,-103.88,.46],
 [44.816,12.48,-95.83,-88.422,.733],[47.625,12.48,-86.28,-77.12,1.096],
 [44.962,12.48,-76.52,-69.671,.649],[47.392,12.48,-61.598,-56.496,.868],
 [39.068,23.49,-30.516,-22.377,.819],[39.117,23.49,-16.531,-3.91,1.003],
 [38.714,23.49,17.25,23.17,.921],[38.622,23.49,31.427,43.19,.921],
 [38.69,23.49,63.51,74.411,.889],[38.451,23.49,110.537,118.12,.669],
 [38.767,23.49,171.493,182.266,1.163],[38.71,23.49,184.19,202.81,1.13],
 [38.56,23.49,-128.157,-116.489,1.061],[38.96,23.49,-113.26,-107.133,.935]
].map((row,index)=>{
 const parcels=index===1?[1,2]:index===6?[7,8]:[index+(index>1?1:0)+(index>6?1:0)]
 return [...row,lots.filter(l=>parcels.includes(l.street))]
})
export function aboveLanding(r,a,y,margin=0){
 for(const [rr,low,high,base,H,width,n,risers,rEnd] of ascents){
    if(y<H-.51-margin||y>H+.59+margin||r<rEnd-.621-margin||r>rr+.636+margin)continue
    const turn=high*D+.476/rr
    const delta=Math.abs(Math.atan2(Math.sin(a-turn),Math.cos(a-turn)))
    if(r*delta<.552+margin)return true
 }
 return false
}
export function behindSteps(r,a,y,margin=0){
 if(aboveLanding(r,a,y,margin))return true
 for(let [rr,lo,hi,floor,top,width] of routes){
    if(y<floor-.47||y>top+.187||Math.abs(rr-r)>width*.56+margin*1.39)continue
    const local=a+Math.round(((lo+hi)*.5*D-a)/TAU)*TAU
    if(local>=min(lo,hi)*D-(.617+margin)/rr&&local<=max(lo,hi)*D+(.633+margin)/rr)return true
 }
 for(const [radius,start,end,y0,y1,width] of ascents)if(y>=y0-.43&&y<y1+.169&&Math.abs(radius-r)<.63*width+margin&&a>start*D-margin/r&&a<end*D+margin/r)return true
 return false
}
export function laneUnder(r,a,y,margin=0){
 for(let [radius,height,start,end,w] of streets){
    if(Math.abs(y-height)>.3||Math.abs(r-radius)>margin+w*.5)continue
    const b=a+Math.round(((start+end)*.5*D-a)/TAU)*TAU
    if(b>start*D-margin/r&&b<end*D+margin/r)return true
 }
 return false
}
export function stoneRoads(W){
 const {box,lathe,put,tint,beam,arc,group}=W
 const R=rng(9876973)
 group('stairs','拱券下的山道 · 西道和上城台阶','stone')
 const laid=(a,y,r,w,H,z)=>box(polar(r,a,y),w,H,z,a)
 for(const [r,lo,hi,y,top,w,count,risers,rEnd] of ascents){
    const da=(hi-lo)*D/count,L=da*r,Rise=(top-y)/count
    const landing=L*.158,run=L-landing
    const pos=(j,u,h,t)=>polar(r+t,(lo*D+j*da)+u/r,y+Rise*j+h)

    // The load-carrying viaduct is set out independently of step flights.
    // The broadest west arch straddles the spillway at -66.845 degrees.
    const bays=y<17?[0,3,5,7,10,13,16,19,22]:[0,3,6,8,10,13,15,18]
    for(let n=1;n<bays.length;n++){
       const j=bays[n-1],len=bays[n]-j
       const span=L*len,a0=lo*D+j*da
       const pt=(x,h,z=0)=>polar(r+z,a0+x/r,y+h)
       const grade=x=>{
          const t=x/L
          return Rise*(j+Math.floor(t)+Math.min(1,(t%1)*L/run))
       }
       const depth=w*.887
       const H=Rise*j-.104
       if(!j){
          for(let z=0;z<3;z++){
             const h=Rise*z,mid=(z+.5)*L
             laid(a0+mid/r,y+.5*h-.038,r,L+.021,h+.074,w-.113)
          }
          continue
       }
       const d=Math.min(.26,.087*span+.033)
       const Height=H-.171,rx=span/2-d,ry=Math.min(Height*.783,rx*.983+.06)
       const base=Height-ry
       const blocks=19,shaft=x=>{
          let s=x/(.5*span-d)
          return base+ry*Math.sqrt(Math.max(0,1.-s*s))
       }
       // A sloped backing under the stone treads and a curved intrados.
       const rim=[],bounds=[]
       for(let k=0;k<=blocks;k++)bounds.push(span*.5-rx*cos(PI*k/blocks))
       for(let k=0;k<=len;k++)for(const q of [0,run]){
          const p=k*L+q
          if(p>d+.001&&p<span-d-.001)bounds.push(p)
       }
       bounds.sort((a,b)=>a-b)
       for(let x of bounds){
          const top=grade(x)-.048,h=shaft(x-.5*span)
          rim.push([pt(x,h,-depth*.5),pt(x,h,depth*.5),pt(x,top,depth*.5),pt(x,top,-depth*.5)])
       }
       tint(n%4===3?'slab':'stone')
       put(W.skin(rim))
       for(let s of [0,1]){
          // The pier follows the soffit. A flat cap at the centre height
          // broke through the first tread after every third landing.
          const x=s?span-.5*d:.5*d
          const a=a0+x/r
          const edges=[x-.5*d-.004,x,x+.5*d+.004].map(u=>{
             const h=grade(Math.max(0,Math.min(span,u)))-.031
             return [pt(u,0,-depth*.5),pt(u,0,depth*.5),pt(u,h,depth*.5),pt(u,h,-depth*.5)]
          })
          put(W.skin(edges))
          if(s===0||n===bays.length-1){
             const b=s?span-.087:0
             tint('pier')
             const r0=(n%3===0?.248:.206)
             for(let side of [-1,1]){
                const z=depth*.458*side
                lathe(pt(b,-.027,z),[[r0+.047,0],[r0+.047,.146],[r0,.207],[r0,.296],[r0-.064,.37],[r0-.076,Math.max(.377,base-.044)],[r0+.018,base+.052],[r0+.014,base+.115],[0,base+.121]],12)
                box(pt(b,base+.142,z),.56,.071,.481,a)
                if(base>3.61)for(let fraction of [.258,.626]){
                   const at=base*fraction
                   lathe(pt(b,at,z),[[.162,-.047],[.214,-.032],[.222,.033],[.164,.051]],12)
                }
                if(base>4.611&&n%2===1){
                   tint('patina')
                   box(pt(b,base+.002,z+side*.233),.219,.112,.066,a)
                   tint('pier')
                }
             }
          }
       }
       for(let k=0;k<blocks;k++){
          const spanA=PI/blocks,left=k*spanA+.0031,right=(k+1)*spanA-.0031
          const key=k===9
          for(let side of [-1,1]){
             const size=key?.172:.121
             const point=(q,bend,z)=>pt(span/2-(rx+bend)*cos(q),base+(ry+bend)*sin(q),side*(depth*.5+z))
             const row=phi=>[point(phi,-.032,-.032),point(phi,-.032,.063),point(phi,size,.063),point(phi,size,-.032)]
             tint(key&&n%3===0?'inlay':k%4===1?'pier':'chalk')
             const A=row(left),C=row(right),pts=A.concat(C).flatMap(p=>p.toArray())
             put(W.raw(pts,[0,1,2,2,3,0,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3]))
          }
       }
    }

    flights(W,r,lo*D,da,y,Rise,w,count,risers,run,L,pos)
    const roof=hi*D,old=y<17,end=rEnd
    const bearing=roof+.48/r
    const center=(r+end)*.5,span=r-end
    tint('stone')
    // Both landings are real curved approaches. An L-return at the top
    // closes the exposed parapet without barring the next flight.
    // A shallow nosing closes the seam between the final curved tread and
    // the square top landing. Leave a slight lip, just like the other risers.
    tint('paver')
    laid(roof+.014/r,top-.036,r,.061,.078,w+.045)
    tint('stone')
    laid(roof+.51/r,top-.147,r,.982,.276,w+.171)
    laid(bearing,top-.158,center,.921,.299,span)
    const rows=Math.ceil((span+.5*w)/.236)
    for(let j=0;j<rows;j++){
       const depth=(span+.5*w)/rows
       const rad=end+(j+.5)*depth
       const n=j%3===0?2:3
       for(let q=0;q<n;q++){
          tint((j+q)%4===0?'lane':'paver')
          const A=bearing+((q+.5)/n-.5)*.921/rad
          laid(A,top-.022+R(-.0025,.0024),rad,.921/n-.0036,.041,depth-.005)
       }
    }
    const post=(rad,A,outer)=>{
       tint('stone')
       if(outer)laid(A,top+.023,rad,.138,.056,.122)
       const root=polar(rad,A,top)
       lathe(root,[[.074,-.026],[.074,.029],[.061,.056],[.049,.071],[.043,.164],[.061,.174],[.06,.194],[.068,.215],[0,.216]],10)
       tint('patina')
       lathe(root,[[0,.214],[.043,.214],[.034,.236],[.012,.247],[.011,.251],[0,.251]],10)
    }
    function rail(lo,hi,A){
       const N=Math.ceil((hi-lo)/.528)
       for(let j=0;j<=N;j++){
          const a=lerp(lo,hi,j/N)
          const outer=j===0||j===N
          if(j%2===0||outer)post(a,A,outer)
          else{
             tint('stone')
             laid(A,top+.088,a,.062,.189,.059)
          }
          if(j===N)break
          const b=lerp(lo,hi,(j+1)/N),mid=.5*(a+b)
          tint('pier')
          laid(A,top+.009,mid,.103,.058,b-a-.007)
          tint('oldPaving')
          laid(A,top+.035,mid,.111,.023,b-a-.004)
          tint('bronze')
          beam(polar(a,A,top+.177),polar(b,A,top+.177),.016,.016,8)
          tint('patina')
          for(let k=1;k<4;k++){
             const x=lerp(a,b,k*.25)
             beam(polar(x,A,top+.037),polar(x,A,top+.178),.006,.0067,6)
             if(k===2)beam(polar(x,A,top+.074),polar(x,A,top+.112),.012,.012,6)
          }
       }
    }
    for(let side of [-1,1]){
       const u=roof+(.476+side*.422)/r
       const foot=end+(old&&side===1?.369:.051)
       // The south end of the old rail is open to both flights.
       rail(foot,r+(side>0?.407:-.518),u)
       if(old){
          tint('stone')
          beam(polar(r-.11,u,top-1.34),polar(41.42,u,top-.278),.146,.174,9)
       }
    }
    const rad=r+.414
    for(let k=0;k<=8;k++){
       const u=roof+(.029+.11*k)/r
       if(k===0||k===4)post(rad,u,true)
       if(k===8)break
       tint('pier')
       laid(u+.055/r,top+.009,rad,.108,.047,.092)
       tint('bronze')
       beam(polar(rad,u,top+.177),polar(rad,u+.11/r,top+.177),.017,.017,7)
       if(k%4!==0)beam(polar(rad,u,top),polar(rad,u,top+.177),.007,.007,6)
    }
    tint('paver')
    for(let j=0;j<6;j++){
       const x=rEnd-(j+.5)*.068
       const drop=old?.0111*j:.006*j
       laid(roof+.49/r,top-drop-.119,x,.937,.238,.07)
    }
 }
 const layStreet=causeways(W),disturb=rng(153242)
 group('stonePaths','石板街 · 边沟和门阶','lane')
 for(const [street,[r,Y,start,end,w,section]] of streets.entries()){
    const y=section[0]?.y??Y
    const L=r*(end-start)*D
    const rows=Math.ceil(w/(street%3===1?.117:.146))
    const curb=(dx,z,width,H,dp,Y)=>{
       const a=start*D+dx/r
       box(polar(r+z,a,y+Y),width,H,dp,a)
    }
    if(y>Y+.08){
       const left=min(r-.5*w-.033,...section.map(q=>q.rad-.5*q.d*q.s-.068))-.161
       const right=max(r+.5*w+.195,...section.map(q=>q.rad+.5*q.d*q.s+.173))
       tint('oldPaving')
       arc((left+right)*.5,right-left,start*D,end*D,Y-.061,y,Math.ceil(L*3.93))
       tint('oldPaving')
       arc(right-.015,.063,start*D,end*D,y-.136,y+.015,Math.ceil(L*2.49))
       // Two courses and weathered steps along the back of the raised terrace.
       tint('paver')
       arc(left-.028,.096,start*D,end*D,y-.086,y+.01,Math.ceil(L*2.127))
       for(let [d,f] of [[.134,.71],[.312,.47],[.484,.245]]){
          arc(left-d,.178,start*D,end*D,Y-.03,Y+(y-Y)*f,Math.ceil(L*2.127))
       }
    }
    // A continuous bed of mortar just below the crowns of the pavers.
    // The centre line of an even-width street otherwise fell in a deep
    // joint for its full length, between two rows of raised flags.
    tint('oldPaving')
    arc(r,w-.007,start*D,end*D,y-.014,y+.0169,Math.ceil(L*3.78))
    const band=[-.5*w]
    for(let j=1;j<rows;j++){
       const trim=(street%5===0||street%5===4)?.186:.118
       const k=disturb(-trim,trim)
       band.push(w*((j+k)/rows-.5))
    }
    band.push(.5*w)
    for(let j=0;j<rows;j++){
       let x=0,l=R(.102,.243)
       while(x<L-.01){
          let u=min(l,L-x)
          if(L-x-u<.075)u=L-x
          const z=w*((j+.5)/rows-.5)
          tint(R()<.206?'paver':'lane')
          const lip=disturb(.0006,.00143)
          const edge=(j===0||j===rows-1)
          const top=y+.0215+R(-.001,.0017)
          layStreet(street,r,band[j],band[j+1],start*D+(x+lip)/r,start*D+(x+u-lip)/r,top,edge?1.51:1.02)
          x+=u;l=R(.13,.242)
       }
    }
    for(let side of [-1,1]){
       const z=side*(w*.5+.066)
       const N=Math.ceil(L/.427)
       for(let k=0;k<N;k++){
          const s=L*(k+.5)/N
          const edge=L/N
          const broken=((k*31+street*13+side*169)%47)===9
          tint('oldPaving')
          curb(s,z,edge-.006,.035,.124,-.006)
          tint('paver')
          curb(s,z+side*.044,edge-.007,broken?.029:.042,.038,-.001)
          if(!broken)curb(s,z-side*.046,edge-.005,.04,.034,.004)
          tint('dockSlate')
          curb(s,z,edge-.004,.013,.057,.008)
          if(side<0||street===8||street===9||R()>.114)continue
          tint('moor')
          curb(s,z,.218,.003,.056,.015)
          tint('patina')
          for(let j=0;j<8;j++)curb(s+(j-3.5)*.026,z,.013,.012,.079,.023)
       }
    }
    // The edge of the high viaduct has a broken parapet and a bronze rail.
    if(Y===15.393||Y===16.216){
       const br=Y===15.393?45.642:46.334
       const n=Math.ceil(L/.643)
       const at=(i,h)=>polar(br,start*D+i*L/(n*r),y+h)
       for(let k=0;k<=n;k++){
          const a=start*D+k*L/(n*r)
          tint('paver')
          box(at(k,.067),.098,.174,.104,a)
          box(at(k,.159),.124,.026,.123,a)
          if(k===n)break
          if(k%6===4||Y===16.216&&k%5){
             tint('oldPaving')
             box(at(k+.5,.046),L/n-.065,.113,.076,a+.5*L/(n*r))
             tint('paver')
             box(at(k+.5,.119),L/n-.071,.039,.089,a+.5*L/(n*r))
          }else{
             tint('patina')
             for(const v of [.074,.132])beam(at(k,v),at(k+1,v),.007,.007,6)
             for(let j=1;j<7;j++)beam(at(k+j/7,.014),at(k+j/7,.136),.004,.004,5)
             tint('paver')
             box(at(k+.5,.013),L/n,.052,.074,a+.5*L/(n*r))
          }
       }
    }
    // Door-to-street aprons are individual treads, meeting the street at
    // different distances so the row reads as a collection of dwellings.
    for(let lot of section){
       const {x:offset,width,style}=porch(lot)
       const sign=r>lot.rad?1:-1,stop=r-sign*.5*w
       // Resolve the centre of the actual threshold in world space. Several
       // lots are turned a little away from the tangent to the street.
       const u=offset*lot.s,d=lot.d*lot.s*.5
       const sx=lot.x+sin(lot.a)*d+cos(lot.a)*u
       const sz=lot.z+cos(lot.a)*d-sin(lot.a)*u
       const angle=Math.atan2(sx,sz)-lot.az
       const x=(lot.az+Math.atan2(sin(angle),cos(angle))-start*D)*r
       const door=Math.hypot(sx,sz),len=sign*(stop-door)
       const steps=Math.ceil(len/.174)
       const span=style?min(.489,width*lot.s+.134):.451
       for(let j=0;j<steps;j++){
          const t=(j+.5)/steps,z=door-r+sign*len*t
          tint(j===0?'paver':'lane')
          const height=style?.022+.0017*sin(lot.id+2.51*j):.029+.005*(j%3)
          curb(x,z,span*(1-.105*t),.051,len/steps-.0022,height-.0255)
       }
    }
 }
 // Landings on the broad terraces. Drums, seats and coping blocks are
 // arranged along actual access routes, clear of the future interior.
 group('outdoor','石井、饮水槽与临街小憩台','paver')
 for(let [r,a,H,b] of [[45.268,123.31,12.48,.55],[46.363,-76.83,12.48,.46],[43.771,-10.13,12.48,.319],[36.723,77.4,23.49,.567],[37.67,119.78,23.49,.33],[37.65,183.191,23.49,.48]]){
    const p=polar(r,a*D,H)
    tint('paver')
    lathe(p,[[0,0],[b+.13,0],[b+.13,.034],[b+.046,.061],[b,.079],[b*.956,.169],[b,.194],[b,.242],[b*.766,.249],[b*.764,.126],[0,.104]],26)
    tint('canal')
    const q=p.clone();q.y+=.193
    W.cyl(q,b*.817,b*.817,.019,24)
    tint('chalk')
    const h=R(.479,.89)
    lathe(p,[[.121,.065],[.106,.295],[.087,.326],[.063,h-.085],[.12,h-.044],[.112,h],[0,h]],14)
    tint('bronze')
    W.oval(p.clone().add(v(0,h+.031,0)),.073,.089,.073,a*D,1)
    for(let k=0;k<3;k++){
       const alpha=TAU*k/3+.36
       const loc=(d,Y)=>polar(d,alpha,H+Y,p.x,p.z)
       beam(loc(.071,.433),loc(.143,.393),.024,.03,9)
       tint('canal')
       W.sweep([loc(.144,.399),loc(.177,.359),loc(.207,.306),loc(.23,.184)],[.014,.013,.011,.01],6,8)
       tint('bronze')
    }
 }
}
