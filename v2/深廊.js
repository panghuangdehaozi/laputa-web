import {lightBay,polar,rng,PI,min,max,sin,cos} from './造型.js'

// Only the named apertures were ever open galleries. Others retain
// a blind stone tympanum. Depth is measured inwards from the exterior.
const loggias={
 20:{
   '-9':[[0,0,1.963,'shutter'],[1,0,1.864,'fallen']],
   '-8':[[1,0,2.156,'gate']],
   '-6':[[0,2,1.94,'fallen']],
   6:[[2,0,1.869,'shutter']],8:[[0,1,1.671,'balance']]
 },
 18:{
   '-9':[[0,1,2.122,'fallen']],
   '-8':[[0,0,2.11,'balance'],[0,1,2.17,'fallen'],[0,2,1.917,'shutter']],
   '-4':[[1,0,1.858,'gate']],
   2:[[0,1,1.975,'shutter']],7:[[0,0,1.752,'balance']],
   8:[[0,0,1.882,'fallen']]
 },
 17:{
   '-7':[[0,0,1.635,'shutter'],[1,0,1.918,'fallen']],
   '-4':[[1,0,1.914,'balance']],
   3:[[0,0,1.911,'gate'],[0,1,1.844,'balance']],
   4:[[0,0,1.741,'fallen'],[1,0,1.837,'shutter']],
   7:[[0,2,1.783,'balance']],
   8:[[0,0,1.759,'fallen'],[1,1,1.864,'shutter']]
 }
}
export function wallRooms(panels,n,j){
 for(const [k,slot,depth,type] of loggias[n][j]||[]){
    if(!panels[k]||slot>=panels[k][5])throw Error('壁龛分格与拱门不符 '+[n,j,k,slot])
    const openings=panels[k][7]??=[]
    openings[slot]={type,depth}
 }
}

// Open the shade behind a weathered wall. The back stops inside the
// masonry, leaving the harbour route and all future interiors clear.
export function dressedReveals(W,r,a,Y,wall,panel,n,j,frame){
 const {put,skin,arc,lathe,box,tint,beam,oval}=W
 const rnd=rng(4519*n+670*j+Math.floor(panel[0]*107))
 for(const [slot,room] of panel[7].entries()){
    if(!room)continue
    const {type,depth}=room
    const [cx,base,w,h,mode]=lightBay(panel,slot)
    const az=a+cx/r,side=w/2-.069
    const at=(x,y,d)=>polar(wall+d,az+x/r,Y+base+y)
    const slab=(x,y,z,wx,b,d,angle=0)=>box(at(x,y,z),wx,b,d,az+x/r+angle)
    const band=(u,v,y,th,lo,hi)=>arc(wall+.5*(lo+hi),hi-lo,
       az+u/r,az+v/r,Y+base+y,Y+base+y+th,max(3,Math.ceil((v-u)*2.1)))
    const lift=min(side*1.28,h*.36),spring=h-.069-lift
    const height=u=>{
       const t=Math.sqrt(max(.001,1.-Math.abs(u)))
       return spring+lift*(mode?Math.sqrt(1.-u*u):t*(1.45-.45*t))
    }
    // The radial back follows the cylinder so a grazing view cannot
    // expose light between individual boards.
    const back=[]
    const count=2*Math.ceil(w*3.12)
    for(let i=0;i<=count;i++){
       const u=2*i/count-1,x=side*u
       back.push([at(x,.058,-depth+.047),at(x,height(u),-depth+.047)])
    }
    // Reflected skylight catches the jambs of a narrower, offset arch.
    // The heavy rear lining is visible at an angle past the timberwork.
    tint(type==='shutter'?'gloom':'recess')
    put(skin(back,false,false))
    if(type!=='shutter'){
       const offset=side*rnd(-.198,.18),span=side*rnd(.38,.607)
       const line=spring*rnd(.627,.84),lift=min(span,h*.177)
       const beamAt=(t,rise,d)=>at(offset+(span+rise)*cos(t),line+(lift+rise)*sin(t),d)
       const inner=[]
       const z=-depth+.108
       for(let j=0;j<=16;j++){
          const p=PI*j/16
          inner.push([at(offset+span*cos(p),.141,z),beamAt(p,0,z)])
       }
       tint('gloom')
       put(skin(inner,true,false))
       tint('recess')
       for(let k=0;k<13;k++){
          const edge=k===6?.091:.069
          beam(beamAt(PI*(k+.009)/13,.031,z),beamAt(PI*(k+.978)/13,.03,z),edge,edge,6)
       }
       for(let hand of [-1,1]){
          const x=offset+hand*(span+.037)
          tint('dockSlate')
          slab(x,.076+.5*line,z,.167,line-.138,.216)
          slab(x,line-.073,z+.025,.252,.172,.198)
          tint('recess')
          slab(x,line-.178,z+.034,.237,.085,.247)
          for(let k=0;k<4;k++)slab(x,.19+(line-.28)*k*.25,z+.092,.181,.026,.107)
       }
       const mid=type==='gate'?.617:type==='balance'?.811:.417
       tint('sash')
       for(const hand of [-1,1]){
          slab(offset+hand*.507*span,mid*line,z+.059,.96*span,.047,.082)
       }
       tint('bronze')
       slab(offset,mid*line,z+.079,.084,.11,.084)
    }
    frame(cx,base,w,h,mode,-.401,.074,17,type==='fallen')
    tint('slab')
    band(-side-.078,side+.078,.037,.151,-depth,-.239)
    tint('pier')
    band(-side-.123,side+.123,-.056,.102,-.667,-.185)
    for(let hand of [-1,1]){
       const x=hand*(side-.086)
       lathe(at(x,.174,-.739),[[.173,0],[.161,.153],[.097,.239],
         [.068,spring-.482],[.106,spring-.317],[.161,spring-.29],[.16,spring-.201]],10)
       band(x-.174,x+.174,spring-.05,.125,-1.067,-.396)
    }
    if(type==='fallen'){
       // The missing boards leave open air between the torn rails.
       const s=Math.sign(sin(az*11.1))||1,B=side*rnd(.59,.893)
       const reach=j===-9&&n===20?.787:j===-8?.64:j===-9?.459:rnd(.47,.815)
       tint('oldWood')
       for(const hand of [-1,1]){
          const x=(side-.264)*hand,H=s===hand?(reach+.067)*spring:1.181
          slab(x,.161+.5*H,-1.04,.176,H,.188)
          if(hand!==s)slab(x,H+.175,-1.04,.234,.103,.248)
       }
       const first=at(s*(side-.249),reach*spring,-1.04)
       const end=at(-s*B,.207,-1.133)
       slab(s*(side-.264),reach*spring,-1.04,.249,.247,.273)
       if(n===18){
          const x0=-s*(side-.24)
          beam(at(x0,1.31,-1.03),at(x0+1.47*s*B,1.18,-1.01),.083,.056,5)
          if(j===-9){
             tint('patina')
             slab(.04,spring-.218,-1.11,2*side+.14,.161,.294)
             for(let k=-3;k<=3;k++){
                const x=.271*side*k
                const y=height(.271*k)
                slab(x,.5*(y+spring)-.079,-1.122,.049,y-spring+.24,.07)
             }
          }
       }
       beam(first,end,.13,.076,6)
       tint('patina')
       for(let t of [.132,.236,.82]){
          const l=first.clone().lerp(end,t)
          beam(l,first.clone().lerp(end,t+.045),.143-.044*t,.144-.044*t,8)
       }
       for(let k=0;k<4;k++){
          tint(k%3?'stone':'pier')
          const limit=side*(1.-k*.376),pitch=.42
          for(let u=-side+(k%2?.217:.02);u<limit-.109;u+=pitch){
             const width=min(pitch,limit-u)
             slab((u+width*.5)*s,.268+k*.198,-.513,width-.018,rnd(.176,.219),rnd(.347,.51),rnd(-.13,.115))
          }
       }
       for(let i=0;i<14;i++){
          const d=rnd(.082,.212)
          tint(i%3?'bush':'stone')
          const u=rnd(.325,.95)
          oval(at(-s*side*u,.93,-.437),d*1.3,d,d*1.66,az+i,1)
       }
    }else if(type==='shutter'){
       // Each blade turns on two stiles. Those at the foot have parted
       // farther and the broken pair no longer spans the whole light.
       const s=rnd()<.5?1:-1
       for(const k of [-1,1]){
          tint('oldWood')
          slab((side-.16)*k,.48*spring+.139,-1.162,.114,.961*spring,.189)
       }
       const count=Math.ceil((spring-.204)/.266),pitch=(spring-.204)/count
       for(let i=0;i<count;i++){
          const u=i/count,fracture=i===3||i===4
          if(i===2)continue
          tint(i%5?'sash':'patina')
          const l=side-.164,y=.211+pitch*(i+.5),z=-1.156
          const tilt=.342+.378*(1-u)+rnd(-.06,.111)
          const blade=(x,k)=>at(x,y+pitch*k*.51*cos(tilt),z-pitch*k*.51*sin(tilt))
          const left=fracture?s*(i===3?.62:-.12)*l:-s*l
          put(skin([[blade(left,-1),blade(left,1)],[blade(s*l,-1),blade(s*l,1)]],s>0,false))
          beam(blade(left,-1),blade(s*l,-1),.023,.029,5)
       }
       tint('bronze')
       band(-side,side,spring-.183,.117,-1.297,-.934)
       beam(at(0,spring-.116,-1.07),at(0,h-.136,-1.07),.044,.063,8)
    }else{
       tint(type==='gate'?'patina':'oldWood')
       const deck=type==='gate'?spring*.55:.941
       band(-side,side,deck,.132,-depth,-.643)
       const count=Math.ceil(2*side/.394)
       for(let i=0;i<=count;i++){
          const x=(2*i/count-1)*(side-.061)
          const end=type==='gate'?height(x/side)-.071:deck+.819
          const bottom=type==='gate'?.186:deck+.122
          slab(x,.5*(bottom+end),-.762,.057,end-bottom,.082)
          if(i%2===0){
             tint('bronze')
             slab(x,deck+.193,-.747,.097,.101,.117)
             tint(type==='gate'?'patina':'oldWood')
          }
       }
       if(type==='balance'){
          band(-side,side,deck+.81,.084,-.847,-.652)
          for(const k of [-1,1]){
             beam(at(k*side,.192,-.77),at(k*.46*side,deck,-.77),.093,.074,5)
             beam(at(k*side,spring-.144,-.694),at(k*side,deck+.833,-.694),.061,.072,8)
          }
       }else{
          band(-side,side,.476,.081,-.883,-.716)
          band(-side,side,spring-.052,.107,-.88,-.694)
       }
    }
 }
 tint()
}
