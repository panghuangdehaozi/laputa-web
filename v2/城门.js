import {northWalk,seaWinch} from './港廊.js'
import * as T from 'three'
import {v,polar,D,PI,cos,sin} from './造型.js'

// Shallow reliefs follow the curvature of the wall. The port uses a bronze
// disk. Small arcades on the sunrise side retain limestone tracery. Broad
// rain ledges and load-bearing spurs on the west are heavier and plainer.
export function emblems(W){
 const {box,put,arc,lathe,beam,tint,oval,group}=W
 
 function course(r,a,y=0){
    const point=(u,h,z=.01)=>polar(r+z,a+u/r,h+y)
    const slab=(u,h,z,width,height,depth)=>box(point(u,h,z),width,height,depth,a+u/r)
    const row=(u,U,h,d,w,H)=>arc(r+d,w,a+u/r,a+U/r,y+h,y+h+H,Math.max(4,Math.ceil((U-u)*2.91)))
    function roundel(u,h,R,z,fancy){
       const az=a+u/r
       tint('patina')
       beam(point(u,h,z-.25),point(u,h,z),R,R*.94,24)
       tint('bronze')
       put(new T.TorusGeometry(.84*R,.075*R,6,28),point(u,h,z+.015),az)
       const mid=point(u,h,z+.031)
       if(fancy){
          for(let i=0;i<8;i++){
            let t=i*PI/4
            const pt=(d,add)=>point(u+R*d*sin(t+add),h+R*d*cos(t+add),z+.032)
            for(let s of [-1,1])beam(pt(.57,s*.072),pt(.66,s*.025),.039*R,.025*R,5)
            beam(pt(.27,0),pt(.573,0),.139*R,.058*R,5)
          }
       }
       oval(mid,R*.291,R*.291,R*.114,az,2)
       tint()
    }
    // Stepped through-stones keyed together across short spans.
    function brackets(centres,h,d,depth,thick){
       for(let u of centres){
          for(let j=0;j<4;j++){
             const l=depth*(1.-.2*j)
             slab(u,h-.087-j*.183,d+l*.4-(depth-l)*.15,thick*(.97-.04*j),.191,l+.083)
          }
       }
    }
    return {point,slab,row,roundel,brackets}
 }
 group('harbourGate','北港 · 双翼门楣与泊船塔','stone')
 {
    const {point,slab,row,roundel,brackets}=course(49.54,PI)
    // A pair of original wing-shaped brackets. The key hangs above the
    // springing line, clear of the horizon and the three quay entrances.
    for(let s of [-1,1]){
       const edge=(u,y,z=.166)=>point(s*u,y,z)
       for(let i=0;i<4;i++){
          const a=9.141+i*.317
          const u=10.1+(i-.58)*.143
          const b=i*.391
          tint(i===1?'pier':'stone')
          for(let k=0;k<6;k++){
             const q=k/6,t=(k+1)/6
             const p=v=>edge(7.92+v*(3+b),a+.184+v*(.69-.056*i),.112+.048*i)
             beam(p(q),p(t-.012),.176-.034*q,.174-.042*t,7)
          }
       }
       slab(7.11*s,7.715,.293,1.68,.417,1.08)
       slab(7.11*s,8.114,.28,1.784,.17,1.091)
       for(let h of [1.442,4.14,6.932]){
          tint('pier')
          const p=polar(49.01,PI+s*7.04/48.3,h)
          lathe(p,[[1.016,-.089],[1.193,-.042],[1.207,.106],[1.09,.17]],22)
       }
       tint('patina')
       slab(s*13.704,6.392,.13,.74,4.374,.312)
       tint('bronze')
       for(let k=-1;k<=1;k++){
          slab(s*13.704+k*.183,6.392-k*.066,.293,.069,3.992-.387*Math.abs(k),.111)
       }
       roundel(13.697*s,8.68,.418,.369,false)
       // High-level scuppers and projecting cornice over the two smaller bays.
       tint('pier')
       let A=s>0?7.893:-13.893,B=A+6
       row(A,B,11.26,.143,.437,.268)
       row(A+.08,B-.08,11.56,.043,.241,.094)
       brackets(Array.from({length:7},(_,k)=>A+.32+k*.886),11.259,-.065,.35,.247)
    }
    tint('pier')
    slab(0,11.889,.071,1.508,1.17,.583)
    for(let s of [-1,1]){
       for(let i=0;i<3;i++){
          const len=5.575-1.138*i
          tint(i===1?'stone':'pier')
          const p=t=>point(s*(.59+t*len),12.28-.317*i-.194*t-.455*t*t,.172)
          for(let j=0;j<8;j++)beam(p(j/8),p((j+1)/8),.162-.009*j,.154-.009*j,6)
          tint('bronze')
          for(let j=0;j<5-i;j++){
             const x=.91+j*.591
             const pt=(u,h)=>point(s*u,h-.28*i-.076*x,.284)
             beam(pt(x,12.34),pt(x+.45,12.27),.064,.044,6)
          }
       }
    }
    roundel(0,11.998,.716,.433,true)
    // The quay gallery is open under the ridge. Its weathered lip and
    // twin joints break the continuous horizontal line at the top.
    const inc=33*D/9
    for(let j=0;j<9;j++){
       let A=158*D+(j+.5)*inc
       const ctrl=course(46.776,A,12.48)
       tint('pier')
       for(const side of [-1,1]){
          const p=ctrl.point(side*1.056,.047,.044)
          lathe(p,[[.223,0],[.225,.131],[.184,.163],[.142,.306],[.119,1.812],[.189,1.96],[.206,2.028],[.091,2.112]],10)
       }
       tint('stone')
       ctrl.slab(0,3.268,.056,.34,.444,.29)
    }
    northWalk(W)
    tint('patina')
    for(let [i,a] of [161,168,182,189].entries())seaWinch(W,a*D,i)
 }
 group('southCourt','南庭 · 石栏与层廊','stone')
 {
    const {point,slab,row,brackets}=course(49.54,-9*D)
    // A low parapet stands out from the sea of arches. Each gap is open
    // from both sides. Cantilever beams stop at the outer face.
    const half=6.015
    row(-half,half,1.325,.276,1.531,.224)
    row(-half+.098,half-.098,1.179,.192,1.472,.197)
    brackets([-5.41,-4.99,-3.29,-1.682,0,1.682,3.29,5.39],1.191,-.09,1.177,.471)
    row(-half,half,1.542,.883,.304,.132)
    for(let j=-8;j<=8;j++){
       let x=j*.721
       let plinth=j%4===0
       if(!plinth&&(j===-7||j===-6||j===6))continue
       if(plinth)slab(x,2.071,.881,.31,.899,.362)
       else lathe(point(x,2.047,.879),[[.16,-.425],[.172,-.356],[.081,-.194],[.074,.196],[.139,.246],[.147,.29]],9)
    }
    for(let [A,B] of [[-6.006,-5.471],[-3.921,3.857],[5.458,6.005]])row(A,B,2.283,.886,.369,.179)
    // Shallow drums under the spandrels, with narrow, inset stone courses.
    for(let j=-1;j<=1;j++){
       const x=j*4.347
       const p=t=>point(x+1.817*cos(PI*t),7.88+2.37*sin(PI*t),.066)
       for(let k=0;k<14;k++)beam(p((k+.01)/14),p((k+.982)/14),.136,.138,7)
       for(const sign of [-1,1]){
          const xx=x+sign*1.793
          if(Math.abs(xx)>5.997)continue
          lathe(point(xx,2.283,.137),[[.23,0],[.231,.27],[.155,.38],[.143,5.11],[.237,5.266],[.304,5.391],[.304,5.532]],14)
       }
    }
    for(let j of [-2,0,2]){
       const x=j*2.174
       slab(x,10.804,.024,1.247,.923,.216)
       for(let k=-1;k<=1;k++){
          let t=point(x+.321*k,10.844,.185)
          tint('pier')
          beam(t.clone().add(v(0,-.338,0)),t.clone().add(v(0,.309,0)),k?.078:.119,.067,7)
       }
    }
    const end=course(41.585,8.166*D,10.81)
    tint('slab')
    end.row(-5.91,5.91,.93,.217,1.549,.429)
    end.row(-5.609,5.609,.711,.096,1.078,.232)
    end.brackets([-4.626,-2.78,-1.502,0,1.502,2.78,4.626],.803,-.093,.548,.56)
    for(let j=-5;j<=5;j++){
       const u=j*1.121
       if(j===4||j===-5)continue
       end.slab(u,1.652,.808,1.097,.592,.356)
       end.slab(u,1.973,.808,1.116,.084,.421)
    }
    end.roundel(0,10.846,.439,.171,false)
 }
 group('outworks','西道承台与东庭透花石窗','stone')
 // Broad planted shoulders frame the large western portal.
 {
    const q=course(49.54,-81*D)
    for(let side of [-1,1]){
       const u=side*5.422
       for(let k=0;k<7;k++){
          const d=.91-.082*k
          q.slab(u,.562+k*.955,d*.434,1.144-.041*k,.94,d+.08)
       }
       for(let b of [.54,.681,4.012,6.983]){
          q.slab(u,b,.226,1.224,.176,.805)
       }
       const T=(u,h)=>q.point(side*u,h,.194)
       for(let i=0;i<5;i++){
          const o=i*.178
          const s=t=>T(5.698-5.62*t*t,6.94+(4.34-o)*(1.45*t-.45*t*t))
          if(i===1||i===2||i===3)continue
          for(let k=0;k<13;k++){
             if(side===1&&k===9&&i===0)continue
             tint(i?'pier':'slab')
             beam(s((k+.01)/13),s((k+.985)/13),i?.139:.187,i?.145:.194,7)
          }
       }
    }
    q.slab(0,11.31,.146,1.243,.939,.653)
    q.slab(0,11.924,.173,1.588,.313,.826)
    q.roundel(0,11.392,.416,.504,true)
 }
 for(let [r,a,Y,H,width,qty] of [[49.54,99,0,12.5,12.81,4],[41.585,108.166,10.81,12.69,11.63,4],[34.175,37.764,22.33,9.17,9.87,4]]){
    const q=course(r,a*D,Y),step=width/qty
    tint('pier')
    for(let j=0;j<qty;j++){
       const x=step*(j-1.5),p=H*.53+2.1
       const h=(H-p)*.429
       const A=v=>q.point(x+step*.414*cos(PI*v),p-.097+h*sin(PI*v),.157)
       for(let k=0;k<11;k++)beam(A((k+.019)/11),A((k+.995)/11),.127,.13,7)
       if(j===3&&r>41.5)continue
       for(let k=0;k<3;k++){
          const point=q.point(x+.321*(k-1),p-.07+.36*(k===1),.069)
          const yaw=a*D+x/r
          put(new T.TorusGeometry(.248,.064,5,14),point,yaw)
          tint('patina')
          beam(point.clone().addScaledVector(polar(1,yaw,0),-.09),point,.196,.212,11)
          tint('pier')
       }
    }
    q.row(-width*.5,width*.5,1.812,.093,.55,.264)
    q.brackets(Array.from({length:5},(_,i)=>(i-2)*step),1.82,-.044,.536,.339)
 }
}
