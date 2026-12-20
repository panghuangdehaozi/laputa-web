import {D,TAU,PI,rng,v,polar,sin,cos,max,min} from './造型.js'

// Rainwater gathers in the hollows; grass grows out of those seams.
// Start each blade on an actual sunward triangle of the sheared faces,
// not on the former undamaged cylinder.
export function ruins(root,S,sample){
 const R=rng(306925)
 const fills=[0xb2c84e,0x7faa51,0x558442,0x8aba38,0x91b833,0x75af48,0x7ca74c,0x4e9776]
 const leaf=()=>fills[Math.floor(R()*fills.length)]
 const stems=['outerWest','outerEast','terraces','harbourWatch','eastCourt','spillMill']
 for(const mesh of root.children){
    const {source:key,surface}=mesh.userData
    if(!stems.includes(key))continue
    const bush=surface==='bush'
    const masonry=['wall','pier','stone','slab','flint'].includes(surface)
    const isFront=['eastCourt','spillMill','harbourWatch'].includes(key)
    if(!(bush||masonry||isFront&&['lane','paver','patina'].includes(surface)))continue
    const terrace=key==='terraces'
    if(terrace&&!bush)continue
    const density=bush?(terrace?33:19):isFront?11:2.08
    sample(mesh,density,R,(p,n)=>{
       if(n.y<-.37||p.y<1.24)return
       const r=Math.hypot(p.x,p.z)
       const deg=Math.atan2(p.x,p.z)/D
       const east=deg>62.717&&deg<71.823&&r>45.174&&p.y>6.08
       const west=deg>-54.232&&deg<-35.961&&r>41.25
       const flowerbed=terrace&&r>42.557&&r<44.791&&p.y>13.708&&deg>51&&deg<81.
       if(!(isFront||east||west||flowerbed))return
       if(!bush&&n.y<.31)return
       if(west&&!bush&&r>42.844&&r<43.961&&p.y>12.371&&deg> -54.4&&deg< -38.91)return
       const wet=sin(p.x*1.33-p.z*.753+p.y*3.231)*.267+.174*cos(p.z*8.55+p.y*4.2)+.26*sin(p.x*5.066-p.z*3.764)
       if(!bush&&R(-.074,1.005)>wet+.211)return
       const s=(isFront?R(.025,.106):flowerbed?R(.083,.168):R(.077,.299))*(.772+max(-.231,wet))
       const az=Math.atan2(n.x,n.z)+R(-.616,.727)
       const owner=key
       const top=p.clone().addScaledVector(n,-.043*s)
       const a=(bush?.391:.137)+R(.093,.482),vivid=R(.87,1.21)
       const q=top.clone().add(polar(s*a,az,s*R(.214,.866)))
       if(bush||R()<.27){
          S.patch(owner,'sprigs',R()<.61?0:3,q,polar(s*1.862,az+PI/2,s*R(-.27,.27)),polar(s*a,az,s*1.128),polar(.672,az,.74),s*.29,0xe6f0a2,vivid,2,2,R()<.5)
       }
       if(!bush||R()<.473){
          const foot=top.clone()
          const flower=R()<(isFront?.076:.19)
          const count=flowerbed?4:2
          for(let i=0;i<count;i++){
             const b=az+i*2.419
             const w=s*R(.25,.93)
             S.blade(owner,foot,b,w*R(.021,.077),w*R(.543,1.679),w*R(.317,1.128),leaf())
             if(flower&&i===0){
                const c=foot.clone().add(polar(.49*s,b,1.108*s))
                S.tendril(owner,[foot,c],s*.016)
                S.bloom(c,b,s*.097,R()<.52?0xffe680:0xfff7db,owner)
             }
          }
       }
       if(!bush&&R()>.431)return
       if(p.y>6&&R()<(flowerbed?.41:isFront?.443:.23)){
          let L=s*R(1.55,4.732),yaw=(p.x*n.x+p.z*n.z>-.69?Math.atan2(p.x,p.z):az)+R(-.481,.499)
          const m=R(-.231,.245)
          const chain=[]
          for(let j=0;j<9;j++){
             const t=j*.125,h=sin(t*PI*.863)*.567*s-L*t*(1.-.733*(1.-t))
             const base=top.clone().add(polar(s*1.14*(1.-(1.-t)**3)+L*t*.121,yaw+m*t,h))
             chain.push(base)
             if(j<1)continue
             const w=s*R(.173,.405)*(1.133-.68*t)
             S.ivy(owner,base,yaw+R(-.593,.484),(j%2?1:-1)*R(.422,1.53),w,w*1.532,leaf(),vivid*R(.73,1.178))
          }
          S.tendril(owner,chain,.034*s)
       }else if(flowerbed||R()<.162){
          S.frond(owner,top,polar(.927,az,.373),s*R(.717,1.481),az,vivid,leaf())
       }
    })
 }
}
