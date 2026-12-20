import {v,polar,D,PI,TAU,sin,cos,rng} from './造型.js'
// The arcade over the northern berths looks out across the water.
// Only the sheltered bays still have their small ribbed canopies.
export function northWalk(W){
 const {box,lathe,beam,tint,sweep,oval,put}=W
 const H=16.216,r=46.516,step=33*D/9
 const R=rng(325673)
 const bearing=u=>158*D+step*u
 const p=(u,h,z=0)=>polar(r+z,bearing(u),H+h)
 const band=(u,h,z,w,b,l)=>box(p(u,h,z),w,b,l,bearing(u))
 function pied(u,cap){
    const pt=p(u,0)
    tint('oldPaving')
    band(u,.024,0,.286,.091,.306)
    tint('paver')
    lathe(pt,[[.145,.066],[.131,.089],[.118,.103],[.114,.176],[.126,.187],[.126,.207],[.091,.224],[0,.225]],10)
    if(!cap){
       tint('patina')
       lathe(pt,[[.091,.214],[.081,.25],[.053,.261],[.039,.285],[0,.289]],10)
       tint('oldGold')
       oval(p(u,.295),.032,.037,.032,0,1)
       return
    }
    lathe(pt,[[.079,.221],[.079,.244],[.068,.258],[.058,.504],[.078,.543],[.079,.566],[.101,.59],[0,.603]],12)
    for(let k=0;k<8;k++){
       const a=TAU*k/8
       const f=(l,h)=>polar(l,a,H+h,pt.x,pt.z)
       beam(f(.061,.264),f(.054,.502),.012,.011,5)
    }
    tint('patina')
    lathe(pt,[[.074,.245],[.083,.244],[.082,.258],[.068,.271]],12)
    lathe(pt,[[.069,.516],[.077,.528],[.086,.533],[.083,.547]],12)
    band(u,.602,0,.196,.044,.197)
 }
 function lantern(u,extension){
    const t=bearing(u)
    const q=p(u,.57,extension)
    const f=(z,b,h)=>polar(z,b,q.y+h,q.x,q.z)
    tint('patina')
    sweep([p(u,.532),p(u,.666,extension*.277),p(u,.666,extension*.896),p(u,.577,extension)],[.012,.011,.009,.008],8,14)
    lathe(q,[[.001,-.159],[.052,-.135],[.056,-.12],[.041,-.11],[.05,-.059],[.066,-.053],[.068,-.039],[.018,-.009],[.008,.011]],6)
    tint('honeyGlass')
    lathe(q,[[.037,-.124],[.048,-.112],[.057,-.062],[.053,-.052],[0,-.052]],6)
    tint('oldGold')
    for(let k=0;k<6;k++)beam(f(.051,k*PI/3,-.119),f(.058,k*PI/3,-.052),.004,.004,5)
    beam(f(0,t,-.169),f(0,t,-.142),.002,.016,7)
 }
 const cornice=new Set([0,1,3,6,7])
 const broken=new Set([0,3,7])
 for(let j=0;j<9;j++){
    const length=step*r
    const rain=cornice.has(j)
    // Low split stone foundation on the street side. The older rail
    // remains continuous inside the sill where some columns have gone.
    const count=12
    for(let k=0;k<count;k++){
       const u=j+(k+.5)/count
       const age=j!==5&&sin(u*11.76)>.437
       tint(age?'oldPaving':'paver')
       const H=age?R(.029,.047):.048
       band(u,.5*H-.008,.033,length/count-.004,H+.009,.239)
       if(j===5||j===4&&k>5)continue
       tint(k%3?'oldPaving':'lane')
       band(u,.067,.059,length/count-.004,.079,.159)
       tint('bronze')
       band(u,.104,.059,length/count-.006,.013,.168)
       tint('paver')
       band(u,.124,.059,length/count-.006,.028,.176)
       if(age&&R()<.66){
          tint('patina')
          beam(p(u,.074,-.066),p(u,.073,.182),.023,.022,8)
          tint('oldGold');beam(p(u,.073,-.071),p(u,.073,-.065),.017,.018,8)
       }
    }
    if(!rain){
       if(j===8)pied(j+.75,false)
       if(j===2)pied(j+.48,false)
       continue
    }
    for(let k=0;k<=3;k++){
       const u=j+k/3
       if(k===0&&cornice.has(j-1))continue
       if(k===1&&j===3){pied(u,false);continue}
       pied(u,true)
       if(k===2||k===0&&!cornice.has(j-1))lantern(u,-.22)
    }
    for(let k=0;k<3;k++){
       if(j===3&&k<2)continue
       const c=j+(k+.5)/3
       const Q=(a,t,y,z)=>p(c+t*cos(a)/length,.617+y*sin(a),z)
       for(let i=0;i<15;i++){
          const l=i*PI/15,h=(i+1)*PI/15
          tint(i===7?'oldPaving':'paver')
          let a=Q(l,.483,.344,0),b=Q(h,.483,.344,0)
          if(i===7){
             tint('bronze')
             band(c,.96,0,.111,.135,.162)
          }
          beam(a,b,i===7?.063:.043,.047,8)
          tint('patina')
          beam(Q(l,.452,.308,-.022),Q(h,.452,.308,-.022),.011,.012,7)
          beam(Q(l,.453,.314,.028),Q(h,.453,.314,.028),.013,.012,7)
       }
       for(let d of [-1,1]){
          let root=c+d/6
          tint('patina')
          beam(p(root,.604),p(root,.971),.018,.021,6)
          beam(p(root,.821),p(root-d*.071,.964),.014,.016,6)
          tint('bronze')
          oval(p(root,.869,-.015),.024,.041,.018,0,1)
       }
       tint('patina')
       band(c,.981,0,length/3+.006,.031,.176)
       tint('oldGold')
       band(c,.987,0,length/3+.007,.009,.207)
       if(!broken.has(j)||k===2){
          // Narrow, overlapping copper scales. A few overhangs end on
          // the surviving keystone, catching the last light above the quay.
          tint('bronze')
          band(c,1.032,0,length/3,.031,.072)
          for(let i=0;i<17;i++){
             if(i===15&&j===0)continue
             const u=c+(i-8)/51
             for(let side of [-1,1]){
                const d=side*.15
                tint(i%7?'patina':'harbour')
                beam(p(u,1.048),p(u,.971,d),.034,.032,6)
             }
          }
       }else if(k===1){
          tint('patina')
          for(let i=0;i<3;i++)beam(p(c+.124+i*.023,.988),p(c+.124+i*.021,1.052+R(-.016,.031),.047),.015,.009,5)
       }
    }
 }
}

export function seaWinch(W,a,i){
 const {tint,box,beam,oval,sweep,lathe}=W
 const p=(x,h,d=0)=>polar(46.814+d,a+x/46.814,16.216+h)
 const shelf=(x,y,z,w,h,d,mat)=>{tint(mat);box(p(x,y,z),w,h,d,a)}
 // Stone counterweights and a chain fairlead on an iron face plate.
 shelf(0,-.219,.003,.737,.311,.916,'pier')
 for(let s of [-1,1]){
   const toe=p(.242*s,-.879,-.144),knuckle=p(.233*s,-.298,.372)
   tint('paver')
   beam(toe,knuckle,.104,.121,7)
   beam(knuckle,p(.235*s,-.149,.38),.122,.126,7)
   shelf(.197*s,-.033,.116,.258,.108,.734,'oldPaving')
   tint('patina')
   beam(p(.233*s,-.067,-.137),p(.184*s,.265,.107),.083,.063,7)
   beam(p(.183*s,.233,.081),p(.253*s,-.034,.382),.057,.088,7)
   shelf(.203*s,.029,.089,.118,.049,.689,'harbour')
   for(let u of [-.163,.339]){
      tint('oldGold')
      oval(p(.211*s,.054,u),.022,.023,.022,a,0)
   }
 }
 const shaft=(x,t,r,mat)=>{
    tint(mat);beam(p(x,.213,.094),p(t,.213,.094),r,r,24)
 }
 shaft(-.244,.244,.061,'patina')
 for(let s of [-1,1]){
    shaft(s*.134,s*.164,.173,'harbour')
    shaft(s*.164,s*.174,.166,'oldGold')
    shaft(s*.172,s*.239,.047,'bronze')
    for(let k=0;k<9;k++){
       const phi=k*TAU/9
       const ext=(x,r)=>p(x,.213+r*sin(phi),.094+r*cos(phi))
       tint('patina')
       beam(ext(s*.172,.049),ext(s*.176,.135),.0125,.016,6)
       tint('bronze')
       beam(ext(s*.175,.143),ext(s*.183,.143),.008,.009,7)
    }
 }
 for(let k=-5;k<=5;k++){
    const x=.024*k,y=.213,z=.094,d=.092+.014*cos(4*k)
    const path=Array.from({length:16},(_,j)=>p(x+.024*j/15,y+d*sin(j*TAU/15),z+d*cos(j*TAU/15)))
    tint('hawser')
    sweep(path,[.012,.0132],6,17,.035)
 }
 // Curved rope through a low guide, turned around an iron bollard.
 const anchor=p(.017,.003,.396)
 tint('patina');lathe(anchor,[[.09,0],[.076,.042],[.047,.057],[.047,.139],[.065,.149],[.069,.177],[0,.179]],16)
 tint('hawser')
 sweep([p(.106,.278,.145),p(.081,.231,.311),p(.072,.114,.409),p(-.003,.095,.45),p(-.044,.089,.393),p(-.006,.081,.338),p(.076,.073,.372),p(.056,.069,.45),p(-.25,.049,.413)],[.011,.012,.012],7,27,.056)
 if(i%2===0){
    // Spoked handwheel. Its lower end sits clear of the plinth.
    const pt=(angle,r,x=.249)=>p(x,.213+r*sin(angle),.094+r*cos(angle))
    for(let j=0;j<24;j++){
       const theta=j*PI/12
       tint('bronze')
       beam(pt(theta,.18),pt(theta+PI/12,.18),.011,.011,6)
       if(!(j%4))beam(pt(theta,.0),pt(theta,.188),.012,.006,6)
    }
    tint('oldWood')
    beam(pt(PI*.25,.18),pt(PI*.25,.18,.34),.014,.018,10)
 }
}
