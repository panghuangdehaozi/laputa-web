import {compass,aircraftScale as k,foot} from './停机坪.js'
import {TAU,v,polar,rng,PI} from './造型.js'
// A flat wind rose let into the stone at a fork. The brass needles point
// north. Lapis markers are set only in the directions of outgoing paths.
export function rose(W,x,z,exits){
 const {tint,put,cyl,beam,raw}=W
 const R=rng((Math.abs(x*8418-z*15471)*113)|0)
 const shade=R()<.429,base=32.061
 const point=(d,a,h=0)=>polar(d,a,base+h,x,z)
 const disk=(r,h,depth,N=72)=>cyl(v(x,base+h-depth*.5,z),r,r,depth,N)
 function band(low,high,a0,a1,y,n){
   const rows=Array.from({length:n+1},(_,k)=>{
      const theta=a0+(a1-a0)*k/n
      return [point(low,theta,y-.001),point(low+.0013,theta,y+.0004),point(high-.0013,theta,y),point(high,theta,y-.0013)]
   })
   put(W.skin(rows,false,false))
 }
 function polygon(points){
    const indices=[]
    for(let j=1;j+1<points.length;j++)indices.push(0,j,j+1)
    put(raw(points.flatMap(p=>p.toArray()),indices))
 }
 tint('ropeIron')
 disk(.292,.0018,.013,80)
 tint('patina')
 disk(.236,.0031,.009)
 tint('oldGold');band(.281,.293,0,TAU,.003,88)
 tint('bronze');band(.223,.238,0,TAU,.005,88)
 tint('inlay');band(.153,.159,0,TAU,.0052,72)
 const count=16
 for(let j=0;j<count;j++){
    const a=j*TAU/count,b=(j+1)*TAU/count
    tint(j%3===1?'harbour':shade?'ceramic':'pipe')
    band(.239,.28,a+.005,b-.005,.0032,6)
    tint(j%2?'oldGold':'inlay')
    for(let k=0;k<5;k++){
       const th=a+(b-a)*(k+.5)/5
       const h=k===2
       if(R()<.11&&!h)continue
       polygon([point(.272,th-.005,.0043),point(.272,th+.005,.0043),point(h?.247:.26,th+.002,.0043),point(h?.247:.26,th-.002,.0043)])
    }
    tint('bronze')
    beam(point(.257,a,.0022),point(.257,a,.0043),.005,.0042,8)
    if(j%2===0)continue
    tint('oldGold')
    for(let d of [-1,1]){
       const L=a+.071*d
       const k=point(.115,a,.0052)
       const center=point(.146,L,.006)
       const end=point(.203,a+.087*d,.0052)
       polygon([k,point(.164,a+.023*d,.005),end,center])
    }
    tint(shade?'inlay':'ceramic')
    band(.167,.21,a-.112,a+.112,.0047,5)
 }
 const seed=R(-.147,.145)
 for(let j=0;j<8;j++){
    const a=j*TAU/8
    const L=j===4?.221:j%2?.128:.202
    const W=j%2?.246:.394
    const end=point(L,a,.008)
    const tail=point(.029,a,.009)
    const mid=point(L*.469,a,.0114)
    for(const d of [-1,1]){
       const p=point(.073,a+d*W,.0069)
       tint(d>0?'inlay':'oldGold')
       polygon([tail,p,mid])
       tint(d>0?'bronze':'patina')
       polygon([end,mid,p])
    }
    if(j%2===0){
       tint(j===4?'valve':'ceramic')
       polygon([point(L-.035,a-.027,.0098),point(L-.012,a,.0093),point(L-.035,a+.027,.0098),point(L-.052,a,.0101)])
    }
 }
 tint('bronze');disk(.043,.0117,.007,24)
 tint('pipe');disk(.034,.0124,.005,24)
 tint('inlay');disk(.02,.0138,.005,12)
 for(let k=0;k<8;k++){
    const a=TAU*k/8+seed
    const d=k%2?.016:.023
    tint('bronze')
    beam(point(.305,a,.0001),point(.305,a,.0027),d*.68,d*.61,10)
 }
 // The aircraft rests on two recessed iron shoes. The small brass
 // shoulders flank the runners, leaving the curved tips unsupported.
 if(Math.hypot(x-compass.x,z-compass.z)<.001){
    const turn=compass.yaw
    const rail=(s,u,t,h)=>point(t*k,turn,h).add(polar(s*(foot.half+u),turn+PI/2,0))
    const block=(s,u,t,y,w,h,d)=>W.box(rail(s,u,t,y),w,h,d*k,turn)
    for(let s of [-1,1]){
       tint('bronze')
       block(s,0,.008,.0046,.0234,.0086,.251)
       tint('ropeIron')
       block(s,0,.008,.00857,.014,.00329,.247)
       for(let t of [-.116,.132]){
          tint('bronze')
          cyl(rail(s,0,t,.0046),.0117,.0117,.0086,16)
          tint('ropeIron')
          cyl(rail(s,0,t,.00858),.0072,.0075,.00313,14)
          for(let edge of [-1,1]){
             tint('oldGold')
             cyl(rail(s,edge*.0088,t,.00932),.00163,.00189,.00134,8)
          }
       }
       for(let edge of [-1,1])for(let t of [-.076,-.018,.04,.098]){
          tint('patina')
          block(s,edge*.0091,t,.00913,.0044,.00118,.033)
          tint('oldGold')
          cyl(rail(s,edge*.0091,t,.00982),.00153,.00176,.00132,6)
       }
    }
 }
 for(const angle of exits){
    const O=point(.328,angle,.001)
    tint('patina')
    cyl(O,.028,.034,.003,16)
    tint('inlay')
    polygon([point(.312,angle-.047,.003),point(.347,angle,.0033),point(.312,angle+.047,.003),point(.321,angle,.003)])
    tint('bronze')
    for(const sign of [-1,1]){
       const p=point(.326,angle+.113*sign,.001)
       cyl(p,.0044,.0049,.0031,9)
    }
 }
}
