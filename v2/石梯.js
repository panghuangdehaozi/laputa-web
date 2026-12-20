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
 const x=L*.5
 for(let [k,f] of [1.,-.476,.381].entries()){
    const rem=[[0,.397,-.888],[.396,.304,-1.262],[1.061,.142,-1.314],[1.343,-.287,-1.157],[1.336,-.794,-1.213],[1.261,-1.841,-1.204],[1.272,-2.831,-1.132],[1.391,-3.472,-1.269]]
    const nodes=rem.map(([u,y,t],i)=>q(x+u*f+.104*sin(i*1.268+k),H+y,t+.117*k))
    tint('bark')
    sweep(nodes,[.127,.166,.081,.059,.043,.039,.024,.004].map(z=>z*(k===0?1:.631)),8,29,.151)
 }
 tint('bark')
 for(let k=0;k<3;k++){
    const points=[[0,13.97],[-.43,13.704],[-.349,12.916],[-.115,12.447],[.793,12.44],[1.294,12.271],[1.419,11.431],[1.714,10.729],[1.683,9.578]]
    sweep(points.map(([u,y],j)=>q(x+u+.119*k*cos(j*1.349),y-k*j*.028,j<4?.788+k*.163:.827+(j-3)*.185)),[.133,.169,.144,.104,.149,.071,.054,.031,.007].map(a=>a*(1-k*.18)),8,24,.113)
 }
}
