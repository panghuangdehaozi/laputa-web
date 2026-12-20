import {D,rng,polar,PI,sin,cos,min,max,lerp,v} from './造型.js'
// A weathered stone footbridge between the high street and the surviving
// radial crossing. Two elliptical springings meet at the stump of the
// previous walkway. The outside parapet opens at its broken landing.
export function overlook(W){
 W.group('outerWest','西南断桥、石阶与城墙','wall')
 const R=rng(6855071),{tint,arc,box,beam,lathe,put,sweep}=W
 const r=43.404,b=-54.146*D,e=-39.233*D,L=(e-b)*r
 const q=(u,y,d=0)=>polar(r+d,b+u/r,y)
 const lay=(u,y,d,w,H,z)=>box(q(u,y,d),w,H,z,b+u/r)
 const S=rng(2326718)
 const h=12.48,H=14.484,landing=1.722,run=(L-landing)*.5
 const grade=u=>lerp(h,H,min(1.,max(0.,min(u,L-u)/run)))
 // Treads change width with the curve, and the last one is a full landing.
 for(const side of [-1,1]){
    const pitch=run/92
    const s=side===1?L:0
    for(let i=0;i<92;i++){
       const u=s-side*(i+.5)*pitch,v=h+(i+1)/92*(H-h)
       tint('flint')
       lay(u,v-.078,.003,pitch*1.104,.146,1.24+R(-.006,.011))
       let d=-.549
       const count=6+(i%3)
       for(let k=0;k<count;k++){
          const x=k===count-1?.552:-.549+1.101*(k+1)/count+S(-.036,.036)
          const hue=S()
          tint(hue<.32?'limeFlag':hue<.74?'silverFlag':'goldFlag')
          lay(u,v-.011+S(-.00038,.00045),(d+x)*.5,pitch-.00057,.022,x-d-.0015)
          d=x
       }
       if(i%13===1){
          tint('moor')
          lay(u+.316*side*pitch,v+.0007,0,pitch*.175,.005,1.058)
       }
    }
    for(let i=0;i<11;i++){
       const t=s-side*(i+.491)*run/11
       for(let edge of [-1,1]){
          if(edge>0&&i===7&&side===-1)continue
          const cap=grade(t),d=.611*edge,dr=R(-.024,.036)
          const width=run/11*.499
          tint(i%3===2?'brine':'saltGrey')
          const row=(k,a,c,z)=>[-1,1].map(sign=>{
             let u=t+width*sign
             return [q(u,grade(u)+a,d-z),q(u,grade(u)+a,d+z),q(u,grade(u)+c,d+z),q(u,grade(u)+c,d-z)]
          })
          put(W.skin(row(0,-.227,.174+dr,.113),true))
          tint('goldFlag')
          put(W.skin(row(0,.171+dr,.241+dr,.129),true))
          if(i===0||i===10){
             tint('kelpStone')
             lay(t,cap+.051,d,.292,.51,.286)
             tint('harbour')
             lay(t,cap+.249,d,.301,.021,.293)
             tint('silverFlag')
             lay(t,cap+.302,d,.339,.077,.334)
             tint('limeFlag')
             lay(t,cap+.351,d,.314,.037,.313)
             tint('oldGold')
             const plaque=q(t,cap+.161,d-.15*edge)
             beam(q(t,cap+.161,d-.141*edge),plaque,.079,.061,10)
             tint('patina')
             beam(plaque,q(t,cap+.161,d-.154*edge),.047,.043,10)
             tint('oldGold')
             lay(t,cap+.161,d-.156*edge,.016,.083,.008)
             for(let sign of [-1,1]){
                lay(t+.025*sign,cap+.161,d-.156*edge,.019,.017,.008)
             }
          }
       }
    }
 }
 tint('stone')
 arc(r,1.587,b+run/r,b+(run+landing)/r,H-.201,H-.039,7)
 for(let i=0;i<3;i++)for(let j=0;j<8;j++){
    tint(i===1?'silverFlag':'limeFlag')
    lay(run+(j+.5)*landing/8,H-.036+R(-.005,.003),(i-1)*.515,landing/8-.003,.073,.512)
 }
 // Stone courses return into the soffit; light can pass between piers.
 for(let s of [-1,1]){
    const left=s===-1,a=left?.045:L*.5,c=left?L*.5:L-.072,d=left?.91:.761
    const underside=f=>{
       const w=2*f-1
       return lerp(10.972,11.711,s<0?f:1-f)+d*Math.sqrt(max(0,1-w*w))
    }
    const spans=23
    for(let i=0;i<spans;i++){
       const hinge=(i===11),u0=i/spans,u1=(i+1)/spans
       const u=lerp(a,c,u0),z=lerp(a,c,u1)
       const top0=grade(u)-.074,top1=grade(z)-.074
       const y=underside(u0),Y=underside(u1)
       const row=(t,h,k,w)=>[q(t,h,-w),q(t,h,w),q(t,k,w),q(t,k,-w)]
       tint('wall')
       put(W.skin([row(u,y,top0,.631),row(z,Y,top1,.631)],true))
       const band=(t,H,d,r)=>[q(t,H-.12,d-r),q(t,H-.12,d+r),q(t,H+(hinge?.319:.22),d+r),q(t,H+(hinge?.319:.22),d-r)]
       for(let edge of [-1,1]){
          const width=hinge?.113:.083
          tint(hinge?'pier':'stone')
          put(W.skin([band(u+.006,y,.643*edge,width),band(z-.007,Y,.643*edge,width)],true))
          if(hinge){
             tint('slab');lay((u+z)*.5,(y+Y)*.5+.131,.679*edge,.313,.619,.211)
          }
       }
    }
 }
 for(let [x,y,foot,a] of [[0,12.39,10.631,.83],[L,12.427,11.597,.796],[L*.5,14.352,11.387,1.176]]){
    tint('slab')
    lay(x,lerp(y,foot,.5),0,a,y-foot,1.52)
    tint('stone')
    lay(x,y-.171,0,a+.343,.321,1.627)
    lay(x,foot+.196,0,a+.169,.373,1.641)
    if(x<L*.25){
       lay(x,11.604,-.772,1.367,1.179,2.126)
    }else if(x>L*.75){
       lay(x+.172,12.327,0,.47,.286,1.519)
    }else{
       lay(x,H-.172,-.554,1.885,.201,1.647)
       lay(x,H-.553,-.605,1.607,.662,1.409)
       lay(x,H-.971,-.627,1.429,.411,1.149)
       lay(x,H-.047,-.827,1.721,.139,1.05)
       const base=q(x,H-.012,-.91)
       tint('oldPaving')
       lathe(base,[[0,0],[.537,0],[.588,.123],[.537,.153],[.541,.242],[.565,.261],[.552,.305],[.47,.305],[.469,.217],[0,.225]],17)
       tint('lawn')
       W.oval(q(x,H+.225,-.91),.491,.122,.455,0,1)
    }
 }
 // The surviving limestone parapet is irregular on the broken side.
 for(let i=0;i<6;i++){
    const z=run+landing*(i+.5)/6
    if(i===2||i===3)continue
    const hi=i===1?.159:i===4?.204:.322
    tint('slab');lay(z,H+.5*hi-.036,.703,.267,hi+.061,.147)
    tint('paver');lay(z,H+hi,.696,.271,.059,.17)
 }
 // A tree in the landing's cracked bowl has sent one root into the
 // parapet, another around its far side and a thinner one through the joint.
 const x=L*.5
 const strand=path=>{
   const widths=path.map(p=>p[3])
   tint('bark')
   sweep(path.map(([u,y,z])=>q(x+u,y,z)),widths,max(...widths)>.067?11:7,path.length*5,.17)
 }
 strand([[0,14.811,-.952,.119],[.256,14.806,-1.218,.146],[.443,14.637,-1.409,.148],
    [.811,14.443,-1.517,.108],[1.183,14.268,-1.493,.099],[1.369,13.992,-1.266,.084],
    [1.404,13.514,-1.19,.08],[1.274,13.102,-1.14,.073],[1.391,12.746,-.992,.054],
    [1.662,12.399,-.908,.046],[1.718,12.221,-.954,.035],[1.821,11.654,-1.115,.026],
    [1.93,11.438,-1.053,.018],[1.951,11.156,-1.039,.009],[1.896,10.933,-1.137,.003]])
 strand([[.306,14.667,-1.25,.067],[.048,14.52,-1.506,.103],[-.379,14.491,-1.444,.102],
    [-.677,14.256,-1.393,.083],[-.546,14.012,-1.373,.069],[-.661,13.617,-1.392,.065],
    [-1.209,13.379,-1.079,.058],[-1.429,13.181,-.961,.049],[-1.646,12.724,-.933,.033],
    [-1.654,12.115,-.772,.028],[-1.827,11.556,-.823,.021],[-1.817,11.047,-.702,.006]])
 strand([[-.661,13.617,-1.392,.045],[-.759,13.301,-1.378,.049],[-.587,13.057,-1.124,.034],
    [-.652,12.584,-.979,.021],[-.527,12.493,-.832,.019],[-.569,12.266,-.799,.004]])
 // On the lower arch the roots brace against the voussoirs before
 // breaking into finer lateral shoots. Each fork shares a knot with its parent.
 strand([[0,13.942,.591,.094],[-.276,13.836,.928,.152],[-.531,13.375,.911,.161],
    [-.464,13.066,1.052,.147],[-.151,12.709,1.041,.162],[.35,12.489,.94,.146],[.799,12.516,.932,.128],
    [1.197,12.398,1.014,.134],[1.242,12.182,1.181,.123],[1.053,11.861,1.09,.11],
    [1.009,11.488,1.034,.077],[1.095,11.286,1.152,.081],[1.346,10.993,1.261,.059],
    [1.438,10.692,1.442,.055],[1.347,10.321,1.534,.044],[1.346,10.107,1.553,.037],
    [1.47,9.739,1.627,.032],[1.443,9.292,1.542,.024],[1.601,8.824,1.464,.016],[1.572,8.443,1.414,.004]])
 strand([[.35,12.489,.94,.053],[.551,12.374,1.031,.081],[.877,12.262,1.139,.072],
    [1.267,12.187,1.219,.069],[1.451,11.908,1.23,.059],[1.684,11.591,1.127,.063],
    [2.097,11.413,.987,.048],[2.418,11.196,.894,.052],[2.592,10.917,1.003,.032],
    [2.631,10.391,1.123,.021],[2.812,9.984,1.141,.009],[2.797,9.728,1.064,.003]])
 strand([[1.346,10.993,1.261,.019],[1.247,10.879,1.354,.043],[1.035,10.727,1.373,.034],
    [.949,10.41,1.28,.026],[.735,10.167,1.289,.021],[.634,9.842,1.33,.012],[.669,9.378,1.281,.003]])
 strand([[-.531,13.375,.911,.067],[-.211,13.124,.946,.097],[.089,12.617,.893,.061],
    [.178,12.212,.964,.054],[.163,11.844,1.061,.044],[.391,11.593,1.024,.027],[.429,11.179,.984,.013],[.348,11.05,.939,.003]])
 tint()
}
