import {hilltop,causeway,crest} from '../v3/水系.js'
import {v,D,PI,TAU,sin,cos,polar} from './造型.js'

// Coordinates of the front face, the approach and the two sitting bays
// use the same frame as the oak boards. The anchor is the finished ground.
function place(p,a,title){
   const x=polar(1,a+PI/2,0),z=polar(1,a,0)
   return {p,a,title,
      sample:(u=0,b=0,h=0)=>p.clone().addScaledVector(x,u).addScaledVector(z,b).add(v(0,h,0)),
      local:(q)=>[(q.x-p.x)*x.x+(q.z-p.z)*x.z,(q.x-p.x)*z.x+(q.z-p.z)*z.z]}
}
const [x,z]=hilltop(1.701,1.277)
const towerSeat=place(v(x,crest-.454,z),causeway-.211,'望云室')
export const benches=[
   place(polar(46.229,-87.865*D,12.48),-87.066*D-2.776,'西阶花径'),
   place(v(13.151,32.056,15.781),47*D,'柳下长椅'),
   place(polar(1.773,91.64*D,32.061,-30.95,1.5),271.64*D,'望星石座'),towerSeat
]
// The tower uses its own construction pass, including in the upper
// garden worker and in the lightweight route preview.
export function lookoutBench(W){pier(W,towerSeat,true)}
export function benchWood(W){
 const {tint,box,cyl,beam}=W
 for(const [i,seat] of benches.entries()){
   if(seat===towerSeat)continue
   if(i>0){pier(W,seat,i===2);continue}
   const angle=seat.a
   const offset=(x,z,h)=>seat.sample(x,z,h<=.014?h-.004:h>=.041?h-.014:h-.004-(h-.014)*.37)
    const screw=(x,z,h,k)=>{
       tint('bronze')
       W.oval(offset(x,z,h),.00214,k?.00214:.0011,k?.0011:.00214,angle,1)
    }
    for(let side of [-1,1]){
       const p=side*.109
       tint('oldPaving')
       box(offset(p,0,.007),.047,.011,.084,angle)
       box(offset(p,-.004,.012),.039,.008,.066,angle)
       tint('patina')
       for(let leg of [-1,1]){
          beam(offset(p,leg*.026,.014),offset(p,leg*.013,.045),.0061,.0047,8)
          tint('oldGold')
          cyl(offset(p,leg*.026,.017),.0069,.0071,.004,9)
          tint('patina')
       }
       beam(offset(p,-.032,.041),offset(p,.034,.041),.0052,.0056,8)
       beam(offset(p,-.031,.037),offset(p,-.048,.117),.0052,.0041,8)
       // A continuous cast curl braces the arm rest and returns into the frame.
       for(let j=-1;j<=1;j+=2){
          const arc=t=>offset(p+.019*side,-.004+j*(.024+.009*sin(t*PI)),.052+.031*t)
          let q=arc(0)
          for(let i=1;i<=8;i++){
             const u=arc(i/8)
             beam(q,u,.00294,.00284,8)
             q=u
          }
          tint('oldGold');cyl(q,.0049,.0036,.004,9);tint('patina')
       }
       tint('teak');box(offset(p+.019*side,0,.086),.014,.007,.069,angle)
       for(const z of [-.028,.028])screw(p+.019*side,z,.0894,false)
       tint('oldGold')
       W.oval(offset(p,-.048,.117),.0057,.0068,.0057,angle,1)
    }
    tint('patina');beam(offset(-.11,-.004,.03),offset(.11,-.004,.03),.0034,.0034,8)
    for(let j=0;j<6;j++){
       const back=j>=3,z=back?-.033-.0034*(j-3):.0251*j-.025
       const height=back?.074+.016*(j-3):.050-.002*(j%2)
       tint(j%3===1?'teak':'oldWood')
       const th=back?.014:.008,depth=back?.008:.023
       box(offset(0,z,height),.298,th,depth,angle)
       tint('teak')
       beam(offset(-.149,z+depth*.43,height+th*.38),offset(.149,z+depth*.43,height+th*.38),.00147,.00147,6)
       for(let side of [-1,1])screw(side*.109,z+(back?.004:0),height+(back?0:.004),back)
    }
    tint('patina')
    beam(offset(0,-.044,.09),offset(0,-.03,.09),.0198,.0198,24)
    tint('oldGold')
    beam(offset(0,-.03,.09),offset(0,-.0287,.09),.0164,.0164,24)
    tint('patina')
    beam(offset(0,-.0287,.09),offset(0,-.028,.09),.0146,.0146,24)
    tint('oldGold')
    for(let i=0;i<8;i++){
       const t=i*TAU/8
       beam(offset(.0041*sin(t),-.0277,.09+.0041*cos(t)),offset(.0126*sin(t),-.0277,.09+.0126*cos(t)),.0023,.00061,6)
    }
    W.oval(offset(0,-.027,.09),.0034,.0034,.0019,angle,1)
 }
}
function pier(W,b,stars){
 const {sample:p,a}=b
 const {box,beam,tint,lathe,oval}=W
 // A shallow level foundation over the worn, uneven flags. Widen the
 // landing to keep the two shuffling steps on the same stone.
 tint(stars?'oldPaving':'paver')
 box(p(0,.052,-.0131),.441,.024,.262,a)
 tint(stars?'dockSlate':'oldPaving')
 for(let i=-1;i<=1;i++)box(p(.143*i,.052,-.0031),.14242,.0062,.251,a)
 for(const s of [-1,1]){
    tint(stars?'oldGold':'patina')
    box(p(.194*s,.053,.00024),.0037,.00077,.249,a)
    for(let k=0;k<3;k++){
       const at=p(.194*s,-.05+.1*k,.0009)
       lathe(at,[[.008,-.001],[.007,.00084],[0,.00099]],12)
    }
    tint('ivory')
    const x=.131*s
    // Cloud-shaped carved headrests on the observatory's stone seat.
    box(p(x,-.004,.009),.058,.016,.097,a)
    box(p(x,-.004,.015),.051,.008,.087,a)
    box(p(x,-.004,.023),.037,.011,.064,a)
    box(p(x,-.004,.028),.051,.005,.087,a)
    if(stars){
       const g=u=>p(x,u,.061+.012*cos((u+.028)*28))
       for(let j=-4;j<=4;j++){
          const f=j*.0094
          tint('chalk')
          box(p(x,f,.047),.03,.035,.0099,a)
          beam(g(f),g(f+.0094),.017,.017,9)
       }
       tint('oldGold')
       beam(p(x+s*.017,0,.051),p(x+s*.0188,0,.051),.012,.012,16)
       tint('orrery')
       oval(p(x+s*.018,0,.051),.0077,.008,.008,a,1)
    }else{
       tint('patina')
       beam(p(x,-.039,.023),p(x,-.059,.119),.0054,.0039,8)
       beam(p(x,.028,.031),p(x,.025,.071),.0043,.0027,7)
       beam(p(x,-.047,.071),p(x,.025,.071),.0052,.0046,7)
       for(let k of [-1,1]){
          tint('oldGold')
          const end=p(x,k<0?-.059:.025,k<0?.12:.071)
          oval(end,.007,.008,.007,a)
          lathe(end,[[.004,.0006],[.0038,.009],[0,.016]],7)
       }
    }
 }
 if(stars){
    tint('paver')
    box(p(0,-.006,.0321),.303,.0064,.079,a)
    tint('ivory')
    box(p(0,-.007,.037),.295,.006,.087,a)
    tint('oldGold')
    box(p(0,.03656,.036),.287,.0017,.00066,a)
    // A perforated back with an independent brass key in each opening.
    const row=(x,h)=>p(x,-.041-.127*(h-.039),h)
    for(let i=-7;i<=7;i++){
       const x=i*.0179,h=.096-.019*(i/7)**2
       tint('chalk');beam(row(x,.035),row(x,h),.0054,.0041,8)
       tint('oldGold');beam(row(x,.044),row(x,.049),.006,.005,8)
       if(i===7)break
       const m=x+.00895,l=.096-.019*((i+1)/7)**2
       tint('ivory')
       beam(row(x,h-.023),row(m,.5*(h+l)-.012),.005,.003,8)
       beam(row(x+.0179,l-.023),row(m,.5*(h+l)-.012),.005,.003,8)
       beam(row(x,h-.008),row(x+.0179,l-.008),.008,.008,9)
       tint('oldGold')
       beam(row(x,h),row(x+.0179,l),.0036,.0036,8)
       tint('patina')
       oval(row(m,(h+l)*.5-.008),.004,.009,.009,a)
    }
    for(let s of [-1,1]){
       const x=.151*s
       tint('paver');lathe(p(x,-.051),[[.026,0],[.026,.009],[.019,.017],[.014,.057],[.02,.075],[.021,.089],[.017,.093],[0,.094]],12)
       tint('bronze')
       lathe(p(x,-.051,.087),[[.022,.0],[.022,.007],[.017,.011],[.01,.017],[.009,.021],[0,.023]],16)
       tint('celeste');oval(p(x,-.051,.114),.012,.012,.012,a,2)
       tint('oldGold');lathe(p(x,-.051,.121),[[.009,0],[.005,.006],[0,.017]],8)
    }
 }else{
    // Willow walk. A lower fan of boards, a bent ash rail and a bud of
    // green copper on each stave. The gaps retain the willow's dapple.
    const row=(x,h)=>p(x,-.034-.233*(h-.038),h)
    for(let j=-2;j<=2;j++){
       tint(j===0?'oldWood':'teak')
       box(p(0,.01445*j,.035),.286,.01,.0133,a)
       for(let s of [-1,1]){
          tint('bronze')
          oval(p(s*.13,.01445*j,.0398),.002,.0013,.002,a,1)
       }
    }
    for(let i=-8;i<=8;i++){
       const x=.0148*i,H=.092+.023*(1-(i/8)**2)
       tint('teak')
       beam(row(x*.821,.03),row(x,H),.0062,.0058,7)
       tint('patina');oval(row(x,H-.021),.0036,.007,.0067,a)
       tint('oldGold');oval(row(x,H-.022),.0027,.0024,.0074,a,1)
       if(i===8)break
       const l=row(x,H),r=row(x+.0148,.092+.023*(1-((i+1)/8)**2))
       tint('oldWood');beam(l,r,.0077,.0077,8)
       tint('oldGold');beam(l.add(v(0,.0052,0)),r.add(v(0,.0052,0)),.0033,.0033,8)
    }
    for(let s of [-1,1]){
       tint('patina');beam(row(.106*s,.047),row(.133*s,.079),.0033,.0029,7)
       tint('oldGold');beam(row(.117*s,.097),p(.131*s,-.052,.098),.006,.006,7)
    }
 }
}
