import {pipework} from './管阀.js'
import {v,rng,polar,PI,TAU,D,sin,cos,lerp} from './造型.js'
import {berth} from './下城.js'

// Exterior only. All four ledges remain outside the docking envelope.
// The long gauges, copper stops and bosses are recessed into the outer edges.
export function dockLine(W){
 const {box,beam,oval,cyl,lathe,tint,group,arc}=W
 const R=rng(234396),at=(r,a,h,w,t,d)=>box(polar(r,a,h),w,t,d,a)
 group('dockTrim','升入口 · 线脚、止挡和铜尺')
 for(const dir of [-1,1]){
    const z=dir<0?berth.zOuter:berth.zInner
    tint('patina')
    for(const h of [-.29,-.046])box(v(0,h,z+dir*.138),34.5,.075,.176)
    for(const a of [-13.2,-8.55,-3.45,3.45,8.55,13.2]){
       box(v(a,-.322,z+dir*.334),.8,.277,.617)
       box(v(a,-.264,z+dir*.91),.573,.241,1.166)
       const bottom=v(a,-.491,z+dir*.344)
       cyl(bottom,.217,.163,.098,12)
       tint('bronze')
       cyl(bottom.clone().add(v(0,-.054,0)),.101,.113,.039,12)
       tint('patina')
    }
    tint('bronze')
    for(let i=-62;i<=62;i++){
       const size=i%16===0?.51:i%4===0?.342:.181
       box(v(i*.273,-.221,z+dir*(.035+.5*size)),.042,.059,size)
    }
    for(let end of [-1,1]){
       const x=end*17.257
       box(v(x+end*.294,-.279,z+dir*.312),.568,.336,.56)
       const foot=v(x+end*.392,-.35,z+dir*1.54)
       const stay=v(x-end*1.57,-.28,z+dir*.258)
       beam(foot,stay,.063,.12,6)
       tint('harbour')
       for(const u of [foot,stay])cyl(v(u.x,-.233,u.z),.231,.146,.457,12)
       tint('oldGold')
       for(const u of [foot,stay])cyl(v(u.x,-.448,u.z),.089,.076,.103,8)
       tint('bronze')
    }

 }
 for(const end of [-1,1]){
    const x=end*17.25
    for(const z of [-43.17,-40.28,-36.9,-33.73]){
       tint('patina')
       box(v(x+end*.47,-.20,z),.91,.51,.551)
       box(v(x+end*1.27,-.144,z),1.434,.347,.334)
       tint('bronze')
       for(let s of [-1,1])cyl(v(x+end*(.47+.231*s),-.479,z),.085,.081,.117,9)
    }
    box(v(x+end*.142,-.276,berth.cz),.154,.16,10.53)
 }
 // A continuous bronze frieze wraps the drum. Most of the band has oxidised.
 for(let j=0;j<30;j++){
    const a=TAU*j/30
    tint('patina')
    arc(29.11,.451,a-.103,a+.103,-.984,-.513,7)
    arc(29.428,.197,a-.103,a+.103,-1.062,-.794,7)
    tint('bronze')
    const loc=(u,y,r=29.345)=>polar(r,a+u/29.11,y)
    for(const s of [-1,1]){
       for(let k=0;k<5;k++){
          const d=.57+.53*k
          const h=R(.263,.462)
          at(29.36,a+s*d/29.11,-.782,.294,h,.082)
       }
    }
    at(29.352,a,-.761,.69,.426,.116)
    beam(loc(0,-.784,29.346),loc(0,-.784,29.561),.182,.124,8)
 }
 // The three access arches have embossed stones and a pendant centre key.
 for(let j=12;j<=18;j++){
    const a=j*TAU/30
    for(let i=0;i<17;i++){
       const t=(i+.5)*PI/17
       const point=(s,r)=>polar(31.454,a+r*cos(s)/30.72,5.94+r*1.201*sin(s))
       const key=i===8
       tint(key?'bronze':'stone')
       const width=key?.344:.19
       beam(point(t-.084,2.129),point(t+.084,2.129),width,width*.974,8)
    }
    for(let sign of [-1,1]){
       const ang=a+sign*.065
       tint('bronze')
       // The tie at hand height belongs to the turned jamb itself.
       for(let y of [2.19,5.62]){
          tint('harbour')
          cyl(polar(31.35,ang,y),.272,.278,.089,28)
          tint('oldGold')
          for(let s of [-1,1])cyl(polar(31.35,ang,y+s*.039),.281,.282,.014,28)
       }

    }
    if(j<14||j>16)continue
    tint('bronze')
    for(let k=-1;k<=1;k++)at(31.514,a+.0123*k,8.91,.173,.456-.192*Math.abs(k),.316)
 }
 pipework(W)
 // Stone coffers and water run-off marks on the annular soffit.
 for(let j=-15;j<15;j++){
   const a=j*10*D+D*5
   tint('stone')
   for(let r of [33.53,38.89,44.52]){
      if(j===-5&&r>42)continue
      const l=r>42?3.71:r>36?5.42:2.01
      for(let side of [-1,1]){
        at(r,a+side*.05,-.033,.139,.237,l)
        at(r+side*.48*l,a,-.03,r*.099,.212,.146)
      }
      tint('patina')
      const key=(j+15)*3+(r>42?2:r>36?1:0)
      if([0,1,2,7,10,13,14,20,21,26,28,29,33,39,41,46,47,49,55,56,60,61,64,68,70,74,79,80,87,88].includes(key)){
         const u=key%4===1?.29:key%4===2?.47:.368
         cyl(polar(r,a,-.089),u,u*.819,.318,8)
         tint('bronze')
         cyl(polar(r,a,-.25),.49*u,.51*u,.122,8)
         if(key%3===1)for(let sign of [-1,1]){
            at(r+sign*.104*l,a,-.139,.29,.288,.124*l)
            at(r+sign*.215*l,a,-.064,.66,.212,.102*l)
         }
      }else if([5,9,23,25,36,37,40,52,53,57,67,69,82,86].includes(key)){
         for(let sign of [-1,1]){
            at(r,a+.023*sign,-.086,.124,.236,.7*l)
            at(r+sign*.271*l,a,-.109,r*.063,.239,.119)
         }
      }
      tint('stone')
   }
 }
}
