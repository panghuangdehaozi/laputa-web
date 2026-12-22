import {windRose} from './潮盘.js'
import {D,PI,TAU,sin,cos,polar,rng,v} from './造型.js'

// The ferry walk follows the original landing, including its two breaks.
// Bands of tide-worn stone meet the radial routes at a set of wind roses.
// All of the inlaid work stays below the height of the adjacent kerb.
export const tideRoutes=[-133,-94,-72,-9,13,44,74,114,132]
export const quayWalk=45.57
export function tideRoad(W){
 const {tint,put,raw,arc,box,beam,cyl,lathe,oval}=W
 W.group('quay','下城 · 靠泊开口与门前平台','slab')
 const dice=rng(185241)
 const batches=new Map()
 function sheet(id,points){
    let b=batches.get(id)
    if(!b)batches.set(id,b={xyz:[],ix:[]})
    const i=b.xyz.length/3
    for(const p of points)b.xyz.push(p.x,p.y,p.z)
    for(let j=2;j<points.length;j++)b.ix.push(i,i+j-1,i+j)
 }
 // At the broken western arcade the old steps remain in place.
 // Follow the sound paving between the old bronze kerb and the inner wall.
 const deviation=a=>{
    const t=Math.max(0,Math.min(1,(23.3-Math.abs(a/D+40.67))/10.53))
    return 1.916*t*t*(3-2*t)
 }
 const ring=(r,a,y)=>polar(r<36?r-deviation(a):r,a,y)
 const h=1.257
 const trim=(r0,r1,a,b,y,ink)=>sheet(ink,[
    ring(r0,a,y),ring(r1,a,y),ring(r1,b,y),ring(r0,b,y)])
 function stone(points,H,tone){
    const centre=points.reduce((s,p)=>s.add(p),v()).multiplyScalar(.25)
    const plate=points.map(p=>p.clone().lerp(centre,dice(.019,.043)).setY(H))
    sheet(tone,plate)
    for(let j=0;j<4;j++){
       const k=(j+1)%4
       sheet(j===3?'saltGrey':'brine',[points[j],points[k],plate[k],plate[j]])
    }
 }
 const set=()=>dice()<.186?'dockSlate':dice()<.133?'saltGrey':'dockStone'
 // Cut the stone to the sweep of the road. Long blocks are staggered
 // across the span. A few of the smaller repairs are in a cooler slate.
 function band(c,lo,hi,broad){
    const w=broad?.809:.446
    const f=broad?[-w,-.56,-.176,.219,.561,w]:[-w,-.281,.28,w]
    for(let j=1;j<f.length;j++){
       const L=c+f[j-1]+.0016,H=c+f[j]-.0011
       let a=lo
       while(a<hi-1e-8){
          const b=Math.min(hi,a+dice(.278,.651)*(j%2?.954:1.173)/L)
          const end=hi-b<.143/L?hi:b
          if(Math.abs(end-a)>.008/L){
             const l=a+.0011/L,u=end-.0008/L
             const k=dice(-.018,.022)/L
             stone([ring(L,l,1.248),ring(H,l+k,1.248),ring(H,u+k,1.248),ring(L,u,1.248)],h+dice(-.00048,.00057),set())
          }
          a=end
       }
    }
    for(let s of [1,-1]){
       const r=c+s*(w-.038)
       for(let a=lo;a<hi-.0001;a+=.887/c){
          const b=Math.min(a+.8853/c,hi)
          trim(r-.032,r+.032,a,b,h+.002,'harbour')
          trim(r-.014,r+.014,a,b,h+.003,'moorRail')
          trim(r-.026,r-.023,a,b,h+.003,'oldGold')
          if(b-a>.552/c){
             const mid=a+.29/c
             trim(r-.044,r+.044,mid-.019/r,mid+.019/r,h+.0039,'sash')
             if(broad&&dice()<.273){
                const p=r-s*.129
                trim(p-.061,p+.061,a+.346/r,a+.584/r,h+.0018,'ropeIron')
                for(let j=0;j<=8;j++){
                   const f=a+(.35+j*.028)/r
                   trim(p-.058,p+.058,f,f+.013/r,h+.0043,'moorRail')
                }
             }
          }
       }
    }
 }
 for(const [a,b] of [[-155.46,-78.485],[-77.427,-50.716],[-29.79,155.46]])band(quayWalk,a*D,b*D,true)
 band(34.67,-155*D,155*D,false)
 // The radial joints are not simply another set of rings. Wear is
 // strongest down the middle, and only the approaches carry brass.
 for(const theta of tideRoutes){
    const a=theta*D,wide=theta===44||theta===-9
    const w=wide?.68:.47
    const at=(x,r,y)=>polar(r,a,y,x*cos(a),-x*sin(a))
    for(const [start,end] of (theta < -80?[[35.12,35.95],[36.79,44.756]]:[[35.12,44.756]])){
      let t=start
      for(let j=0;t<end;j++){
       const hi=Math.min(end,t+dice(.217,.371)),L=hi-t
       if(L<.04)break
       let x=-w
       const n=j%3===2?4:3
       for(let i=1;i<=n;i++){
          const r=i===n?w:(2*i/n-1)*w+dice(-.076,.057)
          stone([at(x,t,1.249),at(x,hi-.0019,1.249),at(r-.002,hi-.0019,1.249),at(r-.002,t,1.249)],
             h+dice(-.00063,.00068),set())
          x=r
       }
       for(const k of [-1,1]){
          const m=(w-.042)*k
          for(let [s,y,tone] of [[.031,.002,'harbour'],[.012,.0028,'moorRail']]){
             sheet(tone,[at(m-s,t,h+y),at(m-s,hi-.001,h+y),at(m+s,hi-.001,h+y),at(m+s,t,h+y)])
          }
       }
       t=hi
      }
    }
    rose(quayWalk,a,wide?.683:.526,theta===44)
    rose(34.663,a,.313,false)
 }
 function rose(r,a,w,east){
    const p=polar(r,a,h)
    const W=(d,t,y)=>polar(w*d,t+a,h+y,p.x,p.z)
    const n=east?48:32
    for(let j=0;j<n;j++){
       const q=j*TAU/n,u=(j+1)*TAU/n
       for(const [inset,out,y,tone] of [[.789,1,.005,j%5===1?'slab':'dockSlate'],
          [.96,.991,.006,'moorRail'],[.792,.838,.006,'oldGold'],[.156,.793,.0051,'ropeIron'],
          [.108,.194,.007,'moorRail']]){
          sheet(tone,[W(inset,q,y),W(out,q,y),W(out,u,y),W(inset,u,y)])
       }
       // Tiny fired inserts sit over a bed of lead. Vary the tint by
       // course and stagger the cuts to preserve the rhythm at foot level.
       const layers=east?[.191,.251,.314,.402,.49,.566,.642,.702,.749,.795]:[.191,.394,.631,.795]
       for(let k=1;k<layers.length;k++){
          const low=layers[k-1]+.003,high=layers[k]-.0013
          const blocks=east&&k>=6?2:1
          const y=.00547+.000097*((j*7+3*k)%6)
          const shift=k%2===0?.307:0
          for(let m=0;m<blocks;m++){
             const a=q+(m+shift)*(u-q)/blocks+.0021/low
             const b=q+(m+shift+1)*(u-q)/blocks-.00173/low
             const choice=Math.abs(Math.sin(51.33*(j+.59*k+m*.51)))*.5+.5*Math.sin(.413*j-.344*k)
             const mat=choice>.911?'moorRail':choice>.664?'seaFoam':choice<-.278?'harbour':k===6?'pipe':'aquamarine'
             sheet(mat,[W(low,a,y),W(high,a,y),W(high,b,y),W(low,b,y)])
          }
       }
       if(j%2===0){
          const a=q+(u-q)*.518
          sheet('oldGold',[W(.912,a-.019,.0069),W(.951,a,.007),W(.912,a+.018,.0069),W(.875,a,.007)])
       }
       const wide=j%(n/8)===0
       const s=wide?.027:.009
       sheet(wide?'oldGold':'ropeIron',[W(.862,q-s,.006),W(wide?.956:.919,q-s,.006),
          W(wide?.956:.919,q+s,.006),W(.862,q+s,.006)])
    }
    for(let j=0;j<16;j++){
       const a=j*PI/8
       const m=(j%4===0?.743:j%2===0?.594:.391)
       const d=j%2===0?.18:.131
       const north=W(m,a,.0075),centre=W(.111,a,.0086)
       sheet(j%2?'brine':'moorRail',[W(.238,a-d,.0076),north,centre])
       sheet(j%2?'oldGold':'sash',[W(.238,a+d,.0076),centre,north])
    }
    tint('oldGold')
    cyl(p.clone().setY(h+.005),w*.107,w*.112,.009,n/2)
    tint('celeste')
    // A very shallow glass boss catches the sky at grazing angles.
    lathe(p,[[w*.072,.008],[w*.069,.0096],[w*.058,.0106],
       [w*.039,.0114],[w*.017,.01183],[0,.01193]],n/2)
 }
 for(const [id,b] of batches){
    tint(id)
    put(raw(b.xyz,b.ix))
 }
 // Pier lamps follow the original load-bearing drum spacing. Their
 // bases are fixed high on the column, clear of running and gliding.
 const lamp=(r,a,y,s,shape)=>{
    const X=polar(r,a,y),b=a+.241*s
    const point=(x,t,z)=>polar(z,b,t+y,X.x+x*cos(b),X.z-x*sin(b))
    const rod=(color,p,q,h,k=h)=>{tint(color);beam(point(...p),point(...q),h,k,7)}
    const B=(color,x,t,z,w,h,d)=>{tint(color);box(point(x,t,z),w,h,d,b)}
    const base=.68*s
    B('harbour',0,.108,base,.253,.799,.136)
    B('patina',0,.111,base+.08,.198,.731,.043)
    for(const t of [-.227,.416])for(const k of [-1,1]){
       rod('oldGold',[k*.071,t,base+.085],[k*.071,t,base+.123],.021,.014)
    }
    rod('harbour',[0,-.105,base],[0,.395,base+.586],.043,.026)
    rod('moorRail',[0,.413,base],[0,.413,base+.735],.046,.038)
    rod('harbour',[0,.561,base+.693],[0,.298,base+.693],.024)
    const ln=point(0,0,base+.693)
    tint('deckLamp')
    lathe(ln,[[.076,-.189],[.181,.081],[.187,.147],[.148,.218],[0,.267]],shape)
    tint('harbour')
    lathe(ln,[[0,-.287],[.038,-.233],[.121,-.178],[.116,-.136],[.078,-.093]],shape)
    lathe(ln,[[.123,.161],[.239,.176],[.236,.207],[.082,.302],[.071,.337],[0,.342]],shape)
    tint('oldGold')
    lathe(ln,[[.194,.138],[.21,.166],[.217,.196],[.192,.208]],shape)
    for(let j=0;j<shape;j++){
       const a=j*TAU/shape
       beam(polar(.108,a,ln.y-.16,ln.x,ln.z),polar(.207,a,ln.y+.158,ln.x,ln.z),.012,.009,6)
    }
    oval(ln.clone().setY(ln.y-.261),.033,.054,.033,a,1)
 }
 for(let j=-7;j<=7;j++){
    const a=j*20*D-.032,s=j%3===0?1.28:.92
    lamp(38.83,a,2.434+(j%3)*.058,s,j%2===0?8:6)
 }
 windRose(W)
 tint()
}
