import {v,polar,PI,TAU,D,sin,cos,rng,max,min,lerp} from './造型.js'
const breaks=[[-2.8,-2.46],[-2.298,-1.9],[-1.3,-.92],[1.54,1.78],[.248,.5]]
export const piers=[]
// The five remnants of the aqueduct's old balustrade rest on the same masonry
// line. Fallen voussoirs, surviving caps and small bronze water gauges alternate.
export function coping(W){
 const {tint,lathe,box,cyl,arc,beam,put}=W
 const R=rng(339547)
 piers.length=0
 for(const [k,[a,b]] of breaks.entries()){
   const middle=(b+a)*.5
   tint('stone')
   arc(31.2,.515,a,b,31.955,32.346)
   for(let band=0;band<2;band++){
     const n=Math.ceil((b-a)*31.2/(band?.628:.964))
     let cursor=a
     for(let i=0;i<n;i++){
       const th=i===n-1?b:a+(i+1+R(-.162,.148))*(b-a)/n
       const high=sin(i+k*2)>-.691
       tint(band&&i%3?'chalk':R()<.38?'paver':'stone')
       const h=band?32.556:32.455
       if(!band||high)arc(31.2,band?.62:.576,cursor+.00018,th-.00017,band?32.443:32.333,h+R(-.026,.01),3)
       cursor=th
     }
   }
   for(let a0=a,ord=0;a0<b;a0+=.16,ord++){
     const pos=polar(31.2,a0,32)
     const q=(r,az,y)=>polar(r,az,y+32,pos.x,pos.z)
     const intact=k===4&&!ord||(k*3+ord)%5===0
     const H=intact?.981:R(.729,.991)
     const fluted=ord===0||k%2===1
     const n=16
     // Rings and a chamfer on the compression foot.
     tint('slab')
     lathe(pos,[[.439,-.092],[.512,.079],[.508,.106],[.482,.118],[.471,.149],[.508,.173],[.517,.225],[.488,.262],[.461,.273],[.458,.286]],n)
     tint('paver')
     lathe(pos,[[.482,.195],[.521,.211],[.504,.243],[.458,.283]],n)
     tint('chalk')
     lathe(pos,[[.485,.247],[.46,.27],[.453,.39],[.433,.669],[.437,.692],[.392,.708],[0,.713]],n)
     if(fluted){
       for(let i=0;i<n;i++){
         const a=(i+.5)*TAU/n
         tint(i%5===2?'slab':'chalk')
         beam(q(.438,a,.259),q(.413,a,.676),.026,.021,6)
       }
     }
     tint('oldPaving');cyl(q(0,0,.467),.451,.453,.028,16)
     tint('stone')
     lathe(pos,[[.433,.62],[.453,.632],[.453,.663],[.431,.671],[.425,.688],[.412,.711],[.323,.716],[0,.718]],n)
     if(intact){
       tint('chalk')
       lathe(pos,[[.411,.69],[.44,.73],[.432,.746],[.474,.796],[.491,.808],[.492,.844],[.453,.851],[.422,.87],[0,.868]],16)
       tint('patina')
       lathe(pos,[[.425,.843],[.459,.858],[.431,.872],[.406,.882],[.27,.884],[.243,.898],[0,.901]],24)
       tint('chalk')
       lathe(pos,[[.412,.874],[.445,.902],[.413,.948],[.382,.969],[.246,H],[0,H]],n)
       tint('oldGold')
       for(let i=0;i<12;i++)beam(q(.398,TAU*i/12,.887),q(.424,TAU*i/12,.923),.018,.009,7)
       // An enamelled sight embedded on the garden side, its pointer bent
       // by a few degrees on two of the surviving dials.
       const al=a0+PI
       const center=q(.469,al,.466)
       const dot=(s,az,off)=>center.clone().add(polar(s*sin(az),al+PI/2,s*cos(az))).add(polar(off,al,0))
       for(const [z,r,mat] of [[0,.168,'patina'],[.015,.151,'bronze'],[.027,.137,'harbour'],[.031,.108,'ceramic']]){
         tint(mat);beam(dot(0,0,z-.046),dot(0,0,z+.009),r,r-.003,24)
       }
       for(let i=0;i<16;i++){
         const t=TAU*i/16
         tint(i%4?'oldGold':'bronze')
         beam(dot(.116,t,.037),dot(.116,t,.047),.009,.007,6)
         if(i%2)continue
         const u=t+sin(k)*.123
         const pts=[dot(.019,u-.58,.0417),dot(i%4?.071:.101,u,.042),dot(.019,u+.58,.0417),dot(.036,u,.06)]
         tint(i%4?'bronze':'inlay')
         put(W.raw(pts.flatMap(p=>p.toArray()),[0,1,3,3,1,2,0,3,2]))
       }
       tint('oldGold');beam(dot(0,0,.031),dot(0,0,.061),.034,.024,10)
     }else{
       // Separate blocks around a low fractured core, no straight open cuts.
       const count=R()<.5?7:10,first=R(.2,1.94)
       const high=(a,r)=>.726+(.5+.413*cos(a-first))*r*2*(H-.658)+.011*sin(9*a+2*r)
       for(let i=0;i<count;i++){
         if(i>1&&i<count-1&&R()<.247)continue
         const a=first+i*TAU/count+.009,b=a+TAU/count-.014
         const thick=R(.399,.441)
         const rows=Array.from({length:5},(_,m)=>{
           const ang=lerp(a,b,m/4)
           const r=thick+R(-.022,.018)
           const h=high(ang,r)+R(-.023,.036)
           return [q(.021,ang,.695),q(r,ang,.689),q(r-.009,ang,h-.023),q(r-.041,ang,h),q(.021,ang,.74)]
         })
         tint(i%5===0?'paver':i%3===0?'slab':'chalk')
         for(let j=1;j<5;j++)put(W.skin(rows.map(o=>[o[j-1],o[j]]),false,false))
         for(let m of [0,4])put(W.raw(rows[m].flatMap(p=>p.toArray()),[0,1,2,0,2,3,0,3,4]))
       }
     }
     piers.push({a0,pos,intact,H,ord,k})
   }
 }
 W.tint()
}

export function aqueductFern(S,heightAt){
 const owner='chosenBeds',R=rng(7100114)
 for(let {a0,pos,intact,H,ord,k} of piers){
   const q=(r,az,y)=>polar(r,az,y+32,pos.x,pos.z)
   const bias=a0+PI+(ord%2?1:-1)*(intact?.739:.332)
   for(let m=0;m<(intact?9:6);m++){
     const angle=bias+R(-.52,.44)
     const len=R(.182,.784),start=intact?.958:.761
     const top=intact?.822:.711
     const out=intact?.504:.454
     const path=[q(.251,angle,start-.056),q(.381,angle,start+.011),q(out,angle,start-.03),q(out+.019,angle,top+.021)]
     for(let j=0;j<=12;j++){
       const t=j/12
       const a=angle+t*(.22*sin(4.291*t+m)+.066*sin(6*t))
       const y=top-len*t
       if(y<.058)break
       const r=(intact&&y>.766?.516:y<.26?.527:y<.45?.472:.461)+.024*cos(.73+t*6.23)
       const p=q(r+.017,a,y)
       path.push(p)
       const w=R(.017,.048)*(1-.47*t)
       S.ivy(owner,p,a,R(.426,1.267)*(j%2?-1:1),w,w*1.6,j%3===0?0x739e33:0x488339,R(.784,1.32))
       if(!j||j%7===1)S.frond(owner,p,polar(.62,a,.48),R(.074,.162),a+R(-1.557,1.548),R(.862,1.26),0x7ca836)
     }
     S.tendril(owner,path,R(.0034,.007))
   }
 }
 // A few drifts of small white saxifrage around the upper spill. The apron
 // beneath the spout is clear and each cluster starts on the actual turf.
 const a=9.858*D
 const up=v(0,1,0)
 for(let [offset,d,z,n] of [[2.304,30.469,.45,46],[-1.73,30.368,.387,25],[1.316,29.843,.226,21],[-2.12,29.193,.419,25],[-1.431,29.68,.169,10],[1.718,30.74,.235,36]]){
   for(let i=0;i<n;i++){
     const th=i*2.399963,w=Math.sqrt(i/n)*R(.767,1.16)
     const p=polar(d+z*sin(th)*w*.59,a,0).add(polar(offset+z*cos(th)*w,a+.5*PI,0))
     if(Math.hypot(p.x,p.z)>30.872)continue
     p.y=heightAt(p.x,p.z)-.007
     const s=R(.044,.14)*(1.-.36*w)
     for(let k=0;k<6;k++){
        const b=2.39996*k+th
        const hue=k%3===0?0xb6c655:k%2?0x699c37:0x498444
        if(!k)S.frond(owner,p,up,s*1.46,b,1.27,hue)
        S.blade(owner,p,b,s*R(.037,.149),s*R(.47,.878),s*R(.186,.74),hue)
     }
     if(R()<.493){
        const end=p.clone().add(polar(.314*s,th,1.15*s)),mid=p.clone().lerp(end,.55).add(polar(.125*s,th+2,0))
        S.tendril(owner,[p,mid,end],.0012)
        S.bloom(end,th,R(.009,.027),i%7===0?0xffdd5e:i%3===1?0xc4baff:0xfff7e8,owner)
     }
   }
 }
}
