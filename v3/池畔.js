import {level,sill,smooth} from './水系.js'

const {sin,cos,exp,atan2,max,min,hypot,abs,PI}=Math
const mix=(a,b,u)=>a+(b-a)*u
const rise=(t,a,b)=>smooth((t-a)/(b-a))
const bump=(t,c,w)=>exp(-(((t-c)/w)**2))
const wrap=(t,n)=>t-n*Math.floor(t/n)

// X along the lip, Z back into the flowers. A little one at each end
// trails its tail over the side. Size is one nose-to-rump length.
export const family=[
 //   x     z     size   bearing    phase   temperament
 [-.153,.016,.058, 2.77,  3.17,.62],
 [-.093,.035,.073,  .25,  6.37,.26],
 [-.036,.047,.053,-2.68,  1.89,.83],
 [ .017,.084,.061, -.19,  4.25,.48],
 [ .073,.025,.079, -.07,  0.37,.08],
 [ .143,.042,.043,-3.57,  8.31,.93]
].map(([u,d,size,yaw,phase,shy],i)=>({
 x:sill.x+u,z:sill.z+d,size,yaw,phase,shy,i,
 // Share the fitted coat width with the skin, shoulder contacts and tails.
 breadth:.993+.119*(1-rise(size,.045,.076))-.116*sin(i*2.416+.531),
 nestX:sill.x+u*1.278+.004*sin(phase),nestZ:sill.z+.332+.018*cos(4*phase)
}))

// Two quick hovers, the first above the left forepaws and the second
// further along the bank. Both the insects and the animals sample this
// flight, so a change in the frame rate cannot separate hunter and quarry.
const laps=15.73
const flight=[
 [0,-.331,-.226,.101],[1.15,-.158,-.082,.041],[1.78,-.126,-.054,.066],
 [2.26,-.082,-.038,.049],[2.62,-.064,-.026,.052],[2.91,.036,-.163,.119],
 [4.47,.407,-.271,.081],[6.31,.307,-.196,.056],[7.27,.161,-.092,.047],
 [8.04,.056,-.071,.075],[8.8,.089,-.043,.045],[9.21,.059,-.025,.052],
 [9.69,-.061,-.19,.117],[11.89,-.378,-.377,.066],[13.81,-.566,-.289,.143],
 [laps,-.331,-.226,.101]
]
export function skim(t,j=0){
 const u=wrap(j?t*.776+5.451:t,laps)
 let k=0
 while(flight[k+1][0]<u)k++
 const a=flight[k],b=flight[k+1],prev=flight[k-1]||flight.at(-2),next=flight[k+2]||flight[1]
 const h=b[0]-a[0],f=(u-a[0])/h
 function at(i){
    const m=(b[i]-prev[i])/wrap(b[0]-prev[0],laps)
    const n=(next[i]-a[i])/wrap(next[0]-a[0],laps)
    return mix(a[i],b[i],smooth(f))+h*f*(1-f)*((1-f)*m-f*n)
 }
 const beat=u*2*PI/laps
 return {x:sill.x+(j?-.076-.85*at(1):at(1))+.006*sin(15*beat),
    y:level+at(3)+.0041*sin(28*beat),z:sill.z+at(2)-.102*j+.005*cos(17*beat)}
}

// Persist the intention to hide for a while. The threshold for coming
// back is wider than the threshold for bolting. No tremor at the boundary.
function distance(p,x,z){
 return p?hypot(p.x-x,p.z-z,max(0,abs(p.y-sill.y)-.087)):Infinity
}
function alarm(m,a,w,t,dt){
 const one=distance(w?.at,a.x,a.z),two=distance(w?.companion,a.x,a.z)
 const p=two<one?w.companion:w?.at,dx=p?p.x-a.x:5,dz=p?p.z-a.z:5
 const d=min(one,two)
 const haste=rise((two<one?w.companionSpeed:w?.speed)||0,.51,5.61)
 const radius=.154+.071*a.shy+.147*haste
 const near=1-rise(d,radius+.039,radius+.198)
 const step=(goal,current,rate)=>mix(goal,current,exp(-dt*rate))
 // A visitor approaching from the flower bed may stand on the usual
 // refuge. Stop in the first row of leaves, in front of those feet.
 // Ease back into the deeper shelter as the visitor passes.
 let cover=0
 for(const foot of [w?.at,w?.companion]){
    if(!foot||abs(foot.y-sill.y)>.147)continue
    const lateral=1-rise(abs(foot.x-a.nestX),.044,.135)
    const rear=rise(foot.z-sill.z,.198,.274)
    cover=max(cover,lateral*rear*min(.153,max(0,a.nestZ+.115-foot.z)))
 }
 m.shelter=step(cover,m.shelter,cover>m.shelter?14:5.8)
 m.attention=step(near,m.attention,near>m.attention?10:2.51)
 const side=dx*cos(a.yaw)+dz*sin(a.yaw)
 m.turn=step(near*Math.tanh(8*side),m.turn,5.83)
 // A trailing tail still occupies the path after the body turns.
 // Give an approaching foot a head start, without enlarging the
 // disturbance radius for someone who stands still or walks away.
 const closing=dt>0&&dt<.4&&Number.isFinite(m.distance)?max(0,(m.distance-d)/dt):0
 m.distance=d
 if(d<radius+min(.19,closing*(.523-.271*haste))){
    if(!m.start){
       m.start={time:t,delay:(.133-.085*a.shy)*(1-.61*haste)}
       if(m.cover===0&&abs(a.yaw)>2)m.home=0
    }
    m.wait=t+1.47+2.63*a.shy
 }else if(m.start&&p){
    // A walker can step past the ledge and stand in the flowers. Keep
    // the escape route quiet until both ends are clear of their feet.
    const shelter=min(distance(w.at,a.nestX,a.nestZ),distance(w.companion,a.nestX,a.nestZ))
    if(d<radius+.097||shelter<.155)m.wait=max(m.wait,t+1.41)
 }
 if(m.start&&t>m.wait)m.start=null
 const age=m.start?t-m.start.time:-1
 const old=m.cover
 if(m.start){
    const moving=min(dt,max(0,age-m.start.delay))
    m.cover=min(1,old+moving/(.676-.189*a.shy-.118*haste))
 }else{
    // Turn around under cover, peer out, then cross the exposed stone.
    const pause=1-.786*bump(old,.683,.058)
    m.cover=max(0,old-dt*pause/(1.235+.62*a.shy))
 }
 m.surprise=bump(age,.116,.071)
 m.run=smooth(m.cover)
 m.recoil=step(m.start?1:0,m.recoil,m.start?14.61:6.76)
 m.home=m.start?max(0,m.home-dt/(.299-.056*haste)):min(1,m.home+dt/.517)
 m.follow=step(m.run,m.follow,12.71)
}

// In profile the belly is a tilted ellipse. While the animal nods it
// bears on the lowest point. After the shoulders pass the edge, the
// contact moves along the belly and the chin can reach the water.
function support(size,pitch,stretch,inhale,sip){
 const c=cos(pitch),s=sin(pitch)
 const a=.527*stretch,b=.301*inhale,d=.039*inhale
 const low=atan2(b*c,d*c-a*s)
 const depth=hypot(b*c,d*c-a*s)
 const reach=.471-(sill.y-level)/size
 // A kit tucked down behind the group can be shorter than the lip.
 // Only a drink needs the reach angle. A dry crouch rests on its belly.
 const roll=sip>.18?Math.acos(max(-1,min(1,reach/depth)))*rise(sip,.18,1):0
 const t=low+roll
 return {height:depth*cos(roll)-.013,
    contact:-(a*c+d*s)*cos(t)-b*s*sin(t)}
}

// A pose is in body lengths until the final translation. Pitch raises
// the nose. When drinking the belly rolls over the lip, the tail still
// on dry stone. The same contact point also feeds the water animation.
function gesture(a,m,t,quiet,fly){
 const {x,z,size,yaw,phase:p,shy,i}=a
 const back=abs(yaw)>2
 const active=quiet?.17:1
 const u=t*(.941+.053*i)+p
 const breath=sin(3.67*u+.24*sin(1.45*u))+.24*sin(7.34*u-.64)
 const fidget=wrap(u+1.2*sin(.171*u),5.19+.49*shy)
 const check=rise(fidget,.27,.57)*(1-rise(fidget,1.06,1.71))*(.74+.26*sin(.753*u+p))
 const whisk=bump(fidget,.507,.162)+bump(fidget,.979,.097)
 const idle=sin(.97*u)+.37*cos(2.419*u)
 const thrum=sin(17.41*u)*whisk
 const free=(1-m.recoil)*(1-m.run)
 const curious=free*(1-rise(m.attention,.578,.94))
 // A kit curls up on the warm stone. The other one wakes before
 // its neighbour settles. Footsteps interrupt the doze before flight.
 const nap=wrap(t*(1+.021*i)+p*.51,12.53)
 const sleep=quiet?(i===2?1:0):rise(nap,.36,1.42)*(1-rise(nap,4.89,5.93))
 const rest=back&&i!==0?sleep*(1-rise(m.attention,.013,.91))*free:0
 const guard=i===0?rise(sin(.713*t-.53),.27,.97)*active*curious:0
 const lap=wrap(t,laps)
 const chase=quiet?0:i===1?2.617:i===4?9.208:0
 const track=back?0:(1-rise(hypot(fly.x-x,fly.z-z),.064,.189))*curious*active
 const launch=chase?(bump(lap,chase+.094,.187)-.26*bump(lap,chase-.215,.156))*curious:0
 const following=atan2(fly.x-x,z-fly.z)
 // Leave room after a skimming insect to settle before leaning out.
 // A quiet interval on some passes prevents a repeated group response.
 const local=t-(i===1?4.613:i===3?10.272:0)+.297*sin(.577*t+p)
 const cycle=wrap(local+1,laps)-1
 const thirsty=!back&&!quiet&&cos(.087*(local-cycle)+p)>-.673
 // Shuffle to the lip in two little pushes, then settle before the nod.
 // The animal tucked behind the others starts a full body length away.
 const near=thirsty?rise(cycle,i===3?-.49:-.13,.31)*(1-rise(cycle,3.61,i===3?4.47:4.093))*curious:0
 const press=sin(4*PI*near)
 const reach=near-.052*press
 const shuffle=sin(PI*near)**2*(i===3?1:.41)
 const lean=thirsty?rise(cycle,.38,1.249)*(1-rise(cycle,2.726,3.64))*curious:0
 const sip=lean*(1-.176*bump(cycle,1.813,.202)-.053*bump(cycle,2.153,.091))
 const look=(.134*idle+.184*check*(i%2?-1:1))*active
 let heading=mix(yaw+look*(1-.84*rest)+.22*rest-.318*guard,max(-.734,min(.734,following)),track*.77)
 heading=mix(heading+.37*m.turn,.019*cos(u),rise(lean,0,.532))
 const into=yaw>0?PI:-PI
 const turn=rise(m.cover,.012,.557)
 const running=sin(PI*m.run)
 const steps=(9.46+2.33*shy)*m.run+p
 const stride=sin(steps)**2*running
 heading=mix(heading,into*(1-smooth(m.home))-.13*sin(p),turn)+running*.126*sin(steps)
 const up=active*(.037+.289*check+.054*idle)+.324*m.attention
 const followUp=chase?.322*bump(lap,chase+.248,.195)*curious:0
 const pitch=mix(mix(up*free,-.156,rest)+.393*guard+.352*m.surprise+.097*running-.095*stride,-.924,sip)+followUp-.126*launch
 const crouch=rise(m.run,.67,.978)
 const inhale=1+.037*breath*active-.064*stride+.038*thrum*active+.049*press*shuffle-.218*crouch-.16*rest+.045*guard
 const stretch=1-.013*breath*active+.107*launch+.089*stride-.08*press*shuffle-.132*rest
 const bank=.066*idle*active+.107*running*sin(steps)+.024*thrum+.077*shuffle*sin(2*PI*near)-.203*rest
 const bearing=support(size,pitch,stretch,inhale,sip)
 const h=bearing.height+.036*stride+.032*m.surprise+.062*max(0,launch)
 const move=active*(.031*idle-.074*check)-.319*launch
 const front=sill.z+.0017-size*bearing.contact
 const px=x+size*(.049*sin(u)*active+.168*launch*sin(heading)+running*.104*sin(steps))
 const pz=mix(z+size*move,front,reach)
 const tail=sin(2.66*u)+.48*cos(4.87*u)
 return {x:mix(px,a.nestX,m.run),z:mix(pz,a.nestZ-m.shelter,m.run),
    y:sill.y+size*h,size,heading,pitch,bank,inhale,stretch,breadth:a.breadth,
    neck:(.133*idle+.197*whisk+.12*m.turn)*active*(1-lean)*(1-.86*rest)+.177*running*sin(steps+.65)+.314*rest-.19*guard,
    ripple:(.041*running*sin(steps*2-.7)+.024*breath*active)*(1-lean),
    sway:(.132*tail+.162*whisk*sin(9.23*u))*active*(1-.914*rest)-.28*launch+.68*(m.run-m.follow)+.17*running*sin(steps-.78),
    flick:active*(.046+.036*tail+.168*whisk)*(1-rest)+.071*stride+.105*max(launch,0)+.16*guard,
    twitch:active*(.16*sin(7*u)+.235*thrum),dive:sip,run:m.run,
    rustle:.33*m.run+.72*running+1.734*abs(m.run-m.follow),
    eyes:(1-.94*bump(fidget,3.141,.075)*active)*(1-.95*rise(rest,.16,.78)),
    lift:free*launch,shade:1-.418*rise(m.run,.53,.96)}
}

// Leave shoulder room for the animals turning across the narrow ledge.
// Three soft cross-sections per body let neighbours brush past each other
// without pushing the drinking animal away from the waterline.
function makeRoom(a,b){
 if(abs(b.z-a.z)>.11)return
 let shift=0
 const ha=a.size*.239*cos(a.pitch)*a.stretch,hb=b.size*.239*cos(b.pitch)*b.stretch
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const dz=b.z-a.z+j*hb*cos(b.heading)-i*ha*cos(a.heading)
    const r=a.size*(.368-.05*abs(i))*max(a.breadth,.979)+b.size*(.368-.05*abs(j))*max(b.breadth,.979)
    if(abs(dz)>=r)continue
    const dx=b.x-a.x-j*hb*sin(b.heading)+i*ha*sin(a.heading)
    shift=max(shift,Math.sqrt(r*r-dz*dz)-dx)
 }
 if(!shift)return
 const share=(a.run+.02)/(a.run+b.run+.04)
 a.x-=shift*share
 b.x+=shift*(1-share)
}

export function colony(){
 let previous,mem
 return function sample(t,w,quiet=false){
    const dt=t-previous
    if(previous===undefined||dt<0||dt>.75){
       mem=family.map(()=>({cover:0,shelter:0,attention:0,turn:0,follow:0,recoil:0,home:1}))
    }
    previous=t
    const fly=skim(t-.119)
    const list=family.map((a,i)=>{
       const m=mem[i]
       alarm(m,a,w,t,dt>0&&dt<=.75?dt:0)
       return gesture(a,m,t,quiet,fly)
    })
    for(let j=1;j<list.length;j++)makeRoom(list[j-1],list[j])
    // When two kits pass a sleeping adult together, allow both sides
    // of the group to yield before the tail simulation starts.
    for(let j=list.length-2;j>0;j--)makeRoom(list[j-1],list[j])
    return list
 }
}
