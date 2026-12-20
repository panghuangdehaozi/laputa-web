import {capStyle} from './望楼.js'
import {v,polar,PI,TAU,D,sin,cos,lerp,rng} from './造型.js'

// Quayside equipment lives below the stone piers and on the existing cross
// beams. The hoists are shown stowed high above the clear approach prism.
export function dockBells(W){
 const {group,tint,box,lathe,cyl,beam,oval,sweep}=W
 const R=rng(64827591)
 group('windlass','北港 · 引航灯与起重横车','harbour')
 function lantern(p,k=1){
    const q=(a,r,h)=>polar(r*k,a,h*k).add(p)
    const profile=(m,rows)=>{
       tint(m)
       lathe(p,rows.map(([w,h])=>[w*k,h*k]),12)
    }
    profile('oldGold',[[0,-.473],[.024,-.476],[.031,-.428],[.128,-.362],[.127,-.343],[.1,-.314],[.107,-.289]])
    profile('honeyGlass',[[.097,-.317],[.118,-.267],[.176,-.161],[.179,-.123],[.15,-.099]])
    profile('harbour',[[.131,-.133],[.203,-.131],[.207,-.111],[.143,-.082],[.11,-.014],[.132,.008],[0,.012]])
    profile('oldGold',[[.169,-.153],[.184,-.15],[.184,-.14],[.174,-.127]])
    for(let j=0;j<6;j++){
       const a=PI*j/3
       beam(q(a,.097,-.329),q(a,.181,-.14),.012*k,.009*k,5)
    }
 }
 // Bevel the lower ends of the pilasters. The broad, worn porcelain
 // reflectors on the outer pair are visible only from the approach side.
 function reflector(a,r,s,lit,aged){
    const center=polar(r,a,-.35)
    const loc=(b,d,h)=>polar(s*d,b+a,s*h).add(center)
    const rim=(mat,path,n=32)=>{
       tint(mat)
       lathe(center,path.map(([r,y])=>[r*s,y*s]),n)
    }
    rim('pier',[[.06,-.087],[.819,-.09],[.956,-.042],[.963,.009],[.708,.037]],26)
    rim('ropeIron',[[0,-.119],[.646,-.119],[.766,-.091],[.773,-.079]],24)
    rim(lit?'oldGold':'stone',[[.621,-.106],[.652,-.133],[.706,-.13],[.713,-.102],[.749,-.084]],32)
    if(lit){
       rim('pipe',[[.312,-.154],[.42,-.177],[.512,-.161],[.588,-.117]],24)
       rim('oldGold',[[.199,-.219],[.279,-.21],[.347,-.151],[.352,-.123]],24)
       rim('harbour',[[.082,-.224],[.176,-.256],[.206,-.238],[.204,-.177]],24)
       for(let j=0;j<12;j++){
          const t=TAU*j/12
          tint(j%4===0?'oldGold':'harbour')
          const d=R(.021,.028)
          beam(loc(t,.299,-.167),loc(t+.074,.576,-.136),.04,j%4?d:.042,5)
          tint(aged&&j%4===1?'harbour':'oldGold')
          cyl(loc(t,.804,-.089),.058,.043,.058*s,6)
       }
       lantern(loc(0,0,-.202),s*.947)
    }else{
       rim('harbour',[[.226,-.156],[.397,-.166],[.482,-.139],[.493,-.111]],16)
       rim('pipe',[[0,-.189],[.139,-.193],[.275,-.137],[.318,-.128]],10)
       tint('oldGold')
       for(let i=0;i<6;i++){
          const b=i*PI/3+a
          beam(loc(b,.164,-.196),loc(b,.491,-.145),.053*s,.029*s,6)
       }
       oval(loc(0,0,-.176),s*.116,s*.101,s*.116,a,1)
    }
 }
 for(let side of [-1,1]){
    reflector(side*162*D,48.797,1.57,true,side===1)
    reflector(PI+side*7.04/48.3,49.01,1.075,false,false)
 }
 // Quieter stone steps and plugs, with a broken collar here and
 // there along the rest of the circuit. Leave room for exposed roots.
 for(let j=-8;j<9;j++){
    const top=capStyle(20,j)
    const r=1.57*(top==='watch'||top==='beacon'?1.105:1)
    const p=polar(48.797,j*PI/10,-.35)
    const ring=(m,path)=>{
       tint(m)
       lathe(p,path.map(([x,y])=>[x*r,y]),26)
    }
    ring('stone',[[.17,-.113],[.661,-.121],[.783,-.08],[.869,-.034],[.886,.023]])
    if(![-3,4,6,-2].includes(j)){
       const width=top==='beacon'?.64:top==='plain'?.48:.369
       ring('ropeIron',[[0,-.198],[width*.761,-.182],[width,-.134],[width,-.079]])
       ring(j%4===0?'patina':'harbour',[[0,-.258],[.5*width,-.247],[.682*width,-.187],[.806*width,-.124]])
       if(top==='beacon'||j===-6||j===8||j===1){
          tint('oldGold')
          cyl(p.clone().add(v(0,-.255,0)),.137,.098,.086,9)
       }
    }else{
       tint('pier');cyl(p.clone().add(v(0,-.129,0)),r*.317,r*.283,.167,12)
    }
 }
 // Folded tie plates receive the load directly at each beam rather
 // than on the thinner deck between the ribs.
 const hangs=[-16.28,-12.54,-7.05,-2.891,2.891,7.05,12.54,16.28]
 const rail=(x,y,z,w,h,d,mat)=>{
    tint(mat);box(v(x,y,z),w,h,d)
 }
 const cross=(x,y,z,start,end,r,mat,n=16)=>{
    tint(mat)
    beam(v(x,y,z+start),v(x,y,z+end),r,r,n)
 }
 const tracks=[-34.322,-41.718]
 for(const z of tracks){
    for(const x of hangs){
       rail(x,9.768,z,.766,.088,.872,'harbour')
       rail(x,9.645,z,.41,.204,.557,'ropeIron')
       rail(x,9.563,z,.681,.089,.568,'harbour')
       for(const s of [-1,1]){
          tint('oldGold')
          for(const t of [-1,1])cyl(v(x+s*.282,9.706,z+t*.338),.041,.039,.092,6)
       }
    }
    rail(0,9.459,z,33.215,.137,.399,'harbour')
    rail(0,9.284,z,33.079,.302,.143,'ropeIron')
    rail(0,9.101,z,33.194,.082,.353,'harbour')
    rail(0,9.059,z,33.121,.038,.244,'oldGold')
    for(const s of [-1,1]){
       rail(s*16.472,9.285,z,.219,.583,.576,'ropeIron')
       cross(s*16.472,9.291,z,-.341,.341,.115,'oldGold',8)
    }
    for(let i=0;i<hangs.length-1;i++){
       const a=hangs[i]+.104,b=hangs[i+1]-.104
       const rope=[],line=[]
       for(let j=0;j<=10;j++){
          const t=j/10,vx=lerp(a,b,t)
          const u=4*t*(1-t),side=z<-40?-1:1
          rope.push(v(vx,9.738-.083*u*(b-a),z+side*.369))
          line.push(v(vx,9.731-.126*u*(b-a),z+side*.386))
       }
       tint('pipe');sweep(rope,Array(rope.length).fill(.034),6)
       tint('ropeIron');sweep(line,Array(line.length).fill(.026),6)
    }
 }
 // Flanged wheels, a cable drum with spooled wire, two descending cables
 // reeved over a lower pulley, hook swivel and a small service lamp.
 function trolley(x,z,h,side){
    for(const s of [-1,1]){
       const Z=z+s*.25
       rail(x,9.048,Z,1.216,.317,.107,'harbour')
       rail(x,8.783,z+s*.342,.919,.068,.188,'oldGold')
       for(const q of [-1,1]){
          const X=x+.391*q
          cross(X,9.264,z,s*.081,s*.211,.119,'ropeIron')
          cross(X,9.264,z,s*.311,s*.338,.092,'oldGold',12)
          cross(X,9.264,z,s*.332,s*.379,.053,'harbour',6)
          tint('harbour')
          beam(v(X,9.239,Z),v(x+q*.181,8.58,z+s*.369),.109,.064,6)
       }
       tint('ropeIron')
       beam(v(x,8.887,Z),v(x,8.527,z+s*.327),.204,.159,10)
    }
    cross(x,8.591,z,-.478,.478,.108,'harbour',16)
    cross(x,8.591,z,-.269,.269,.282,'oldGold',20)
    for(let i=-4;i<=4;i++){
       const d=i*.048
       cross(x,8.591,z,d-.017,d+.021,.308,'ropeIron',20)
    }
    for(const s of [-1,1]){
       cross(x,8.591,z,s*.226,s*.253,.356,'harbour',20)
       cross(x,8.591,z,s*.254,s*.276,.344,'oldGold',20)
       cross(x,8.591,z,s*.439,s*.481,.142,'pipe',12)
       cross(x,8.591,z,s*.478,s*.512,.083,'oldGold',8)
       tint('ropeIron')
       beam(v(x+s*.283,8.521,z+s*.042),v(x+s*.185,h,z),.027,.027,8)
    }
    cross(x,h,z,-.071,.071,.186,'ropeIron')
    for(const s of [-1,1]){
       cross(x,h,z,s*.071,s*.109,.214,'oldGold')
       cross(x,h,z,s*.109,s*.151,.078,'harbour',8)
       tint('harbour')
       beam(v(x,h,z+s*.13),v(x,h-.279,z+s*.037),.056,.046,8)
    }
    tint('oldGold')
    cyl(v(x,h-.282,z),.092,.087,.096,12)
    tint('ropeIron')
    const hook=[[0,-.229],[0,-.359],[-.101,-.463],[-.117,-.551],[-.054,-.639],[.048,-.641],[.139,-.571],[.154,-.47]]
    sweep(hook.map(([u,w])=>v(x+side*u,h+w,z-.242*u)),[.057,.059,.064,.061,.056,.044,.028,.007],9,26)
    lantern(v(x+side*.542,8.924,z-.239),.717)
 }
 trolley(-13.381,tracks[0],6.867,-1)
 trolley(9.842,tracks[0],7.662,1)
 trolley(-2.537,tracks[1],7.079,-1)
}
