import {roots} from './根系.js'
import {axis,groundM,unitM,bole,tree} from '../v3/中轴.js'
import {cloudGarden} from './树梢.js'
import {v,polar,rng,sin,cos,PI,TAU,D,lerp,hypot,min,max,sqrt} from './造型.js'

// The crown can be lifted for a plan view. The fluted root collar stays with
// the palace. Its growth rings are visible only when the higher limbs are off.
function rootCrown(W){
 const R=rng(35073),N=104
 const center=v(-3.6,0,-5.2)
 const profile=[[31.72,5.84],...bole.map(([h,r])=>[(groundM+h)/unitM,r/unitM]),
    [42.86,5.7],[44.51,6.09],[45.77,5.71],[46.67,5.19],
    [47.82,4.78],[48.33,4.627],[48.5,4.45],[48.59,4.17]]
 const exterior=[],inside=[],height=48.57
 function bend(a,h){
   const u=a+.046*(h-39)
   return .078*sin(4*u+.4)+.036*cos(7*a-h*.21)+.042*sin(9*a+.51*sin(h*.34))+.018*cos(17*u-h*.42)
 }
 function pt(a,h,r,scale=1){
   const q=h-42
   const b=r*(1+scale*bend(a,h))
   const k=.112*sin(5*a+h*.221)+.052*cos(7*a+1)
   // Lean towards the old, windward canopy only above the first fork.
   const t=min(1,max(0,(h-(groundM+tree.firstFork)/unitM)/5.68)),u=t*t*(3-2*t)
   return polar(b,a,h+k,lerp(axis[0]/unitM,center.x+.61*sin(.36*q)-.008*q,u),
     lerp(axis[1]/unitM,center.z+.36*cos(q*.27),u))
 }
 for(const [h,r] of profile)exterior.push(Array.from({length:N},(_,i)=>pt(TAU*i/N,h,r)))
 W.put(W.skin(exterior))
 // Fine, irregular cambium and a deeply folded lip around the section.
 for(let j=0;j<16;j++){
    const a=TAU*j/16+R(-.051,.051)
    const line=[],width=[]
    for(let k=0;k<10;k++){
       const [h,r]=profile[profile.length-12+k],theta=a+.17*sin(.35*h+j*.061)+.052*cos(.64*h)
       line.push(pt(theta,h,r-.05))
       width.push(.067+Math.pow(sin(PI*k/10),2)*R(.185,.438))
    }
    W.sweep(line,width,9,40,.128)
 }
 const ring=(r,j)=>Array.from({length:N},(_,i)=>{
    const a=TAU*i/N
    const p=pt(a,48.59,4.17)
    const c=pt(a,48.59,0)
    c.x+=1.13;c.z-=.415;c.y=48.24
    const t=r*(1+.023*sin(a*5+j*.541)+.024*cos(a*3+j*.837)*(1.-r))
    p.lerp(c,1.-t);p.y+=.043*sin(r*TAU*9)+.03*sin(4*a+j*.3)
    return p
 })
 W.tint('heartwood')
 const rings=[exterior.at(-1)]
 for(let j=1;j<=24;j++){
    const r=Math.max(0,1-j/24)
    const row=ring(r,j)
    if(j===24)for(let i=1;i<N;i++)row[i].copy(row[0])
    rings.push(row)
 }
 W.put(W.skin(rings))
 W.tint()
 for(let i=0;i<8;i++){
    const a=R(0,TAU)
    const line=[.987,.917,.841,.791,.684].map((r,j)=>{
      const p=ring(r,Math.round((1-r)*23))[Math.round(N*a/TAU+j*.44)%N]
      p.y+=.054;return p
    })
    W.sweep(line,[.053,.041,.03,.014,.001],6,12)
 }
 // Nested folds grow over the three long root attachments and taper into
 // directional veins. None of the branch ends is visible in plan.
 for(let [dir,size,reach,start] of [[-1.44,1.29,10.87,44.07],[2.84,1.22,10.43,45.23],[.69,1.41,11.36,45.95]]){
    for(let s of [-1,0,1]){
       const rad=dir+.13*s
       const p0=pt(rad+.23,47.92,3.89)
       const p1=pt(rad+.16,46.73,4.81)
       const p2=pt(rad+.095,start+.33,6.21)
       const p3=polar(reach*.751,rad-.07,start+.12,center.x,center.z)
       const p4=polar(reach,dir-.033,start,center.x,center.z)
       W.sweep([p0,p1,p2,p3,p4],[.058,.86,.972,.58,.025].map(k=>k*size*(s===0?1:.63)),12,24,.158)
    }
 }
}
export function oldTree(W){
 const {group,sweep,oval,lathe}=W,r=rng(2009)
 group('roots','主干与垂根')
 const neck=v(axis[0]/unitM,38.01,axis[1]/unitM)
 rootCrown(W)
 roots(W)
 group('boughs','树枝')
 sweep([neck,v(.06,40.58,.1),v(-1.7,44,-2.93),v(-3.36,50,-5.76)],[4.37,4.66,5.22,7.12],36,21,.135)
 for(let j=0;j<14;j++){
   const a=j/14*TAU+.091*sin(3.71*j)+.08*cos(5.39*j),dist=14.3+4*absSin(a)+1.086*sin(j*2.43)
   const p=polar(4.09,a-.42+.31*cos(j*4),41.+.56*sin(2.1*j),-.14,-.21)
   const q=polar(9.41+.91*cos(j),a-.21+.14*sin(j*3.76),r(43.51,45.68),-2.8,-4.9)
   const c=polar(dist*.88,a,r(45.41,48.17),-2.35,-5)
   const f=polar(dist*.973,a+.132,50.45,-2.32,-5.01)
   const span=dist*(.895+.067*sin(j*.73))
   const kink=q.clone().lerp(c,.53).add(polar(.29,a-1.54,-.18))
   sweep([neck,p,q,kink,c,f],[2.96,2.16,1.226,.91,.52,.068],17,32,.127)
   // A raised collar, then a fork. Each side of a fork leaves the mother
   // bough at a different height, radius and azimuth.
   const elbow=p.clone().lerp(q,.752).add(v(0,.37,0))
   const outside=polar(.652,a+1.33,-.3)
   sweep([p,elbow.clone().add(outside),q.clone().add(outside),kink.clone().addScaledVector(outside,.592),c],[.083,.71,.618,.412,.026],9,22,.133)
   for(let m of [-1,1]){
      const s=sin(j*2.36+m),y0=46.83+.86*s
      const k=polar(span-.823,a+m*.197,y0,-2.6,-4.9)
      const end=polar(dist*.955,a+.413*m,50.36+.39*s,-2.91,-5)
      const u=polar(dist*.881,a+.322*m,y0+1.13,-2.5,-5.047)
      const join=m===1?q:kink
      const bud=join.clone().lerp(k,.46).add(v(.16*s,-.096+.31*s,-.245))
      sweep([join,bud,k,u,end],[m===1?.781:.587,.488,.317,.161,.033],10,22,.124)
      const over=polar(span*.914,a+.107*m,51.933+.491*s,-2.61,-5.079)
      const a1=bud.clone().lerp(over,.343).addScaledVector(outside,.417*m)
      const xa=bud.clone().lerp(over,.684).addScaledVector(outside,-.101*m)
      sweep([bud,a1,xa,over],[.271,.173,.089,.018],8,17,.121)
   }
 }
 // Trace a handful of limbs all the way out under their sunward sprays.
 const fans=[],outrunners=[]
 // Older limbs split into uneven blankets of foliage. A south-eastern
 // limb rises toward the light. The western limb dips and then branches
 // back toward the trunk. No two opposing sides share a straight edge.
 for(let [angle,R,H,spread] of [
   [-132,21.26,50.51,3.31],[-118,24.31,48.25,3.33],[-99,25.64,49.39,3.904],
   [-83,26.49,47.74,2.31],[-68,24.48,49.57,4.84],[-54,22.33,48.41,3.11],
   [-39,19.12,48.53,2.49],[-31,18.26,48.44,2.33],[-16,19.67,48.88,3.97],
   [14,18.93,51.21,3.06],[32,21.27,51.27,3.02],[54,23.61,49.32,3.11],
   [68,24.81,48.59,2.39],[82,26.42,49.95,3.26],[97,25.16,51.66,3.36],
   [111,24.93,51.93,3.65],[137,22.23,48.73,2.77],[160,19.85,51.07,3.26],
   [181,19.98,50.11,3.46],[204,20.19,46.41,3.18],[222,22.31,47.83,4.68]]){
    const a=angle*D
    const pt=(rad,u,y)=>polar(rad,a+u,y,-2.65,-5.3)
    const low=pt(R*.647,.014,H-2.18)
    const joint=pt(R*.83,.044,H-1.36)
    const grip=pt(6,.264,45.9),seat=pt(R*.5,.111,H-2.42)
    const knee=pt(R*.766,-.011,H-1.43+.348*sin(angle))
    sweep([grip,seat,low,knee,joint,pt(R,-.028,H)],[1.24,.888,.571,.418,.305,.069],13,30,.139)
    // An exposed elbow can grow out below the main bank of leaves,
    // leaving a strip of sky before its finer, upturned tips.
    if(angle===111||angle===54||angle===-68||angle===-118){
       const side=angle>0?1:-1,to=angle===111?27.34:angle===54?26.96:26.71
       const dip=angle===111?5.39:angle===-118?2.5:3.76
       const neck=pt(.931*R,side*.038,H-dip*.87)
       const arch=pt(to*.945,side*.077,H-dip-.31)
       const tip=pt(to,side*.135,H-dip+.26)
       sweep([knee,joint,neck,arch,tip],[.318,.287,.225,.143,.034],9,21,.12)
       outrunners.push([tip,2.46,a+side*.135],[arch,1.59,a+side*.077])
       for(const j of [-1,1]){
          const bud=pt(to-.59,side*.135+j*.121,tip.y+.36*j-.65)
          const branch=neck.clone().lerp(bud,.59).add(v(.21,-.487,.06))
          sweep([neck,branch,bud],[.117,.063,.013],6,12,.128)
          outrunners.push([bud,j<0?1.8:1.63,a+side*.135+j*.121])
       }
    }
    const cuff=low.clone().add(polar(.292,a-1.42,-.309))
    sweep([seat,cuff,knee.clone().add(polar(.237,a-1.64,-.109)),joint],[.031,.269,.167,.026],8,14,.132)
    for(let i=-2;i<=(angle%3===0?2:1);i++){
       const turn=i*.067+.031*sin(i+angle),rad=R+r(-2.6,.61)-Math.abs(i)*.48
       const dest=pt(rad,turn,H+r(-.87,.62)+.688*cos(i)+.84*i*sin(angle*.072))
       fans.push([dest,spread*r(.493,.963),a+turn])
       const fork=i===-1?cuff:i<1?low:knee
       const e=fork.clone().lerp(dest,.416).add(polar(.28,a-1.58,.29*sin(i+a)))
       const b=fork.clone().lerp(dest,.783).add(polar(.216,a+1.36,-.306))
       sweep([fork,e,b,dest],[.279,.187,.103,.019],8,14,.14)
       for(const j of [-1,1]){
          const tip=pt(rad-spread*(.46+.41*sin(i*2.13+j*7.62)),turn+j*(.082+.024*cos(angle+i)),dest.y-.411+.725*sin(2.38*i+.711*angle+j*.414))
          const base=i%2===0?e:b
          const l=Math.min(1.,base.distanceTo(tip)*.42)
          const bud=base.clone().lerp(tip,.414).add(polar(.216*l,a+1.57*j,-.161*l))
          sweep([base,bud,bud.clone().lerp(tip,.676).add(polar(.168*l,a+.4,.138*l)),tip],[.136,.102,.049,.012],7,11,.152)
          fans.push([tip,spread*(.28+.13*sin(j*.963+angle+i*1.752)),a+turn+.21*j,true])
       }
    }
 }
 // Crooks visible against the sky beneath the older branches. Keep space
 // between a pair of forks, then let the new growth curl down over the tip.
 const small=rng(924107)
 for(const [deg,d,h,w] of [
   [-172,19.9,47.9,1.41],[-147,19.78,46.25,1.09],[-116,25.04,46.57,1.46],
   [-101,26.19,47.31,.97],[-85,26.24,45.54,1.38],[-67,25.53,46.8,1.23],
   [-38,20.3,46.63,.771],[-24,20.35,45.23,1.51],[-17,18.81,46.34,1.09],
   [4,18.73,46.94,.938],[30,21.83,46.27,.81],[48,22.141,46.51,.997],
   [73,25.65,45.87,1.08],[81,26.95,47.96,1.29],[94,27.41,48.98,1.23],
   [104,26.11,47.61,1.66],[129,22.08,46.21,1.112],[163,19.154,47.9,.741]]){
    const a=deg*D,phase=small(-1,1)
    const at=(f,z,y)=>polar(f*d,a+z,y,-2.65,-5.3)
    const base=at(.25,.092,45.75)
    const c=at(.529,.09*phase,44.76+.38*phase)
    const m=at(.676,-.059,h-1.133),k=at(.798,.033,h-.673),end=at(.934,.018,h)
    const mid=c.clone().lerp(m,.728).add(polar(.44*phase,a+PI/2,-.159))
    sweep([base,c,mid,m,k,end],[.87,.523,.33,.297,.145,.043],8,19,.128)
    const u=at(.704,.12*phase,h-.831)
    sweep([c,u,at(.816,-.007,h-1.537),end],[.241,.162,.086,.022],7,15,.152)
    for(const hand of [-1,1]){
       const s=small(.026,.12)*hand
       const b=at(.855,s,h+small(-.821,.183))
       const p=at(.994,s+small(-.036,.053),h+small(-.677,.681))
       const before=p.clone().lerp(b,.467).add(polar(.183*hand,a+PI/2,.201*hand))
       sweep([hand<0?m:k,b,before,p],[.147,.113,.068,.021],6,11,.147)
       fans.push([p,w*small(.687,1.21),a+s,true])
       for(let i=-1;i<=1;i++){
          const z0=p.clone().add(polar(w*small(.53,.997),a+1.21*i,w*small(-.563,.573)))
          const fork=before.clone().lerp(z0,.582).add(v(.095,.107,-.043))
          sweep([before,fork,z0],[.064,.042,.011],5,7,.117)
          fans.push([z0,w*small(.29,.661),a+i*.409,true])
       }
    }
 }
 // Some of the older outside forks have put out a lower tier of shorter
 // growth. Let the ribs turn out of the canopy at different points, arch
 // over the roofs, and end below the skirt with a few bare tips.
 const outer=rng(99482)
 for(const [yaw,d,height,drift,span,droop] of [
    [-107,23.75,43.94,.193,2.526,1.823],
    [-74,23.434,45.61,-.193,3.28,1.163],
    [-51,19.77,47.053,.203,2.248,1.449],
    [-5,17.369,45.329,-.329,2.25,1.946],
    [24,18.334,49.434,.26,1.927,1.102],
    [64,22.544,45.913,.149,1.863,.818],
    [91,23.308,47.452,-.147,2.43,1.023],
    [136,17.719,43.293,.153,3.14,1.482],
    [171,16.418,44.797,-.17,2.61,1.238],
    // The fore and aft leaders reach past the lower roofline. A shorter
    // branch steps into the light just below the main bank.
    [16,21.192,48.039,.105,3.587,1.14],
    [-26,20.684,50.649,-.331,2.496,.921],
    [-176,21.644,49.632,.316,3.458,1.561],
    [154,21.63,45.217,-.09,2.904,1.716],
    [-152,21.874,48.621,.177,2.013,1.19]]){
    const angle=yaw*D
    const at=(u,turn,h)=>polar(d*u,angle+turn,h,-2.65,-5.3)
    const stem=at(.267,drift*.7,45.),knuckle=at(.543,-drift*.68,44.296)
    const high=at(.668,-drift,46.67),elbow=at(.824,-drift*.16,height+.41)
    sweep([stem,knuckle,high,elbow,at(.928,drift*.08,height)],[.847,.475,.342,.227,.051],10,24,.153)
    for(const hand of [-1,0,1]){
       const turn=hand*.116+drift*.26
       const tip=at(outer(.924,1.026),turn,height+outer(-.64,.84))
       const joint=at(.826,.73*turn,height-.473+outer(-.39,.309))
       sweep([hand===1?elbow:high,joint,tip],[.216,.141,.062],7,13,.114)
       const u=span*outer(.71,1.19)
       fans.push([tip,u,angle+turn,false])
       for(let j=0;j<5;j++){
          const yaw=angle+outer(-1.721,1.893)
          const drop=outer(.47,1.263)*droop
          const end=tip.clone().add(polar(u*outer(.531,1.147),yaw,-drop))
          const mid=tip.clone().lerp(end,.604).add(polar(.267,yaw+1.57,.29))
          sweep([tip,mid,end],[.092,.067,.019],6,9,.081)
          const size=u*outer(.189,.421)
          fans.push([end,size,yaw,true])
          if(j%2===0){
             const k=end.clone().add(polar(size*.763,yaw,-size*.718))
             sweep([mid,end,k],[.039,.028,.007],5,8,.222)
             fans.push([k,size*.6,yaw,true])
          }
       }
    }
 }
 // Shallow forks extend into daylight below the dense banks. A few carry
 // mostly bare wood up to the last bend. Each tip supports its own sprays,
 // leaving a slit of sky between the low shelf and the taller mass.
 const crooks=new Map()
 for(const [bearing,radius,height,amount,lean] of [
   [-122,24.09,45.92,1.57,.122],[-95,28.5,42.16,2.354,-.11],
   [-63,25.27,46.856,1.493,.16],[-35,22.84,44.412,1.31,-.182],
   [3,21.33,46.861,1.392,-.227],[37,23.354,45.711,1.751,.179],
   [72,27.65,44.481,1.433,-.238],[100,27.01,47.781,1.29,.173],
   [127,23.58,44.695,1.442,-.112],[158,22.728,42.185,2.42,.107],
   [192,22.724,46.684,1.45,.162]]){
    const a=bearing*D
    const at=(t,y,q)=>polar(t*radius,a+q,y,-2.65,-5.3)
    const c=at(.26,44.21,lean*1.5),h=at(.531,43.916,lean)
    const j=at(.698,height+.713,-.031),m=at(.816,height+.104,-lean*.38)
    const v0=at(.911,height-.139,-.031),end=at(1,height+.37,.026)
    crooks.set(bearing,[j,m,v0])
    sweep([c,h,j,m,v0,end],[.739,.464,.256,.17,.108,.032],10,24,.147)
    for(const f of [-1,0,1]){
       const size=amount*(f?outer(.561,.873):1)
       const tip=f?at(outer(.881,.992),height+outer(-.66,.458),f*outer(.052,.116)):end
       const hinge=f?m:v0
       if(f)sweep([j,m,at(.846,tip.y-.266,.076*f),tip],[.117,.098,.087,.034],8,14,.178)
       fans.push([tip,size,a,true])
       for(let i=0;i<4;i++){
          const start=tip.clone().lerp(hinge,outer(.13,.369))
          const turn=a+.33*f+outer(-1.53,1.636)
          const w=size*outer(.413,.83)
          const out=tip.clone().add(polar(w,turn,size*outer(-.561,.326)))
          const joint=start.clone().lerp(out,.641).add(polar(.11,turn+1.51,.19))
          sweep([start,joint,out],[.063,.041,.011],6,9,.118)
          fans.push([out,w*.71,turn,true])
       }
    }
 }
 // Split under the oldest shoulders. A limb starts on the exposed
 // elbow before reaching around the white domes. The ends over the
 // garden turn down more deeply than those facing the wind.
 const hanging=rng(74821)
 for(const [bearing,reach,arc,level,width] of [
    [-35,24.379,-6.7,40.694,3.343],
    [-35,21.428,12.39,42.613,3.122],
    [3,21.756,-8.33,42.387,3.362],
    [37,23.687,-9.14,41.164,3.629],
    [72,24.875,-2.67,43.352,3.149],
    [127,23.32,9.893,42.579,2.63],
    [192,20.144,-6.52,43.068,2.791],
    [-122,22.359,-11.35,42.49,2.506],
    [-35,25.036,3.314,39.173,2.278],
    [37,24.368,-3.446,39.663,2.987],
    [72,22.831,4.376,41.983,3.569],
    [127,24.116,-5.74,40.481,2.77]
 ]){
    const [split,elbow,spur]=crooks.get(bearing)
    const a=D*(bearing+arc)
    const tip=polar(reach,a,level,-2.65,-5.3)
    const offset=Math.sign(arc)
    const shoulder=elbow.clone().lerp(spur,.62).add(polar(.736*offset,a+1.54,-.442))
    const curve=shoulder.clone().lerp(tip,.59).add(polar(.529*offset,a+1.845,.291))
    sweep([split,elbow,shoulder,curve,tip],[.184,.165,.143,.106,.052],8,18,.139)
    fans.push([curve,width*.91,a,false],[tip,width,a,false])
    for(let j=0;j<5;j++){
       const start=j<2?curve:tip,turn=a+offset*(j*1.916-.576)
       const L=hanging(.541,1.026)*width
       const bud=start.clone().add(polar(L,turn,hanging(-.546,.292)*width))
       const bend=start.clone().lerp(bud,.561).add(polar(.189*L,turn+1.63,.186*L))
       const stem=j<2?shoulder:curve
       sweep([stem,start,bend,bud],[.067,.056,.033,.011],6,11,.119)
       fans.push([bud,hanging(.369,.746)*width,turn,true])
    }
 }
 group('crown','树冠')
 cloudGarden(W,fans.concat(outrunners))
}
const absSin=a=>Math.abs(sin(a))
