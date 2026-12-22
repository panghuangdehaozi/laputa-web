import {v,polar,PI,D,TAU,cos,sin,min,max,rng} from './造型.js'
import {waysideWell,scatterWayside} from './巷井.js'
import {porch} from './檐下.js'
import {lots} from './地块.js'
import {streets} from './阶街.js'

// All dimensions here are fixed by the human scale. The pots, lamp heads
// and seats stay the same size even when the facade is unusually wide.
function front(lot){
 const {id,x,z,y,a,w,h,s,d,street}=lot
 const W=w*s,H=h*s,L=d*s*.5
 const p=(dx,dy,dz)=>v(x+cos(a)*dx+sin(a)*(L+dz),y+dy,z+cos(a)*(L+dz)-sin(a)*dx)
 const [r,,,,width]=streets.find(q=>q[5].includes(lot))
 const gap=Math.abs(r-lot.rad)-L-width*.5
 const margin=x=>{const q=p(x,0,0);return Math.abs(r-Math.hypot(q.x,q.z))-width*.5}
 return {p,W,H,gap,id,a,margin}
}
const blue=[0xc2e093,0xa1ce64,0xbded7c,0x87c36f]
export function relics(W){
 const {group,box,tint,beam,lathe}=W
 const seeds=[]
 group('relics','旧城 · 陶器、路灯、石凳和窗下花圃','moor')
 for(const lot of lots){
    if(lot.style!=='gable'&&lot.style!=='terrace')continue
    const {p,W:w,H:h,gap,id,a,margin}=front(lot),R=rng(733181+id*1347)
    const entry=porch(lot),dx=entry.x*lot.s,radius=entry.width*lot.s*.5+.036
    const sign=(R()<.5?-1:1),x=sign*(w*.434-.012)
    const shutter=entry.style==='oriel'||entry.style==='loggia'
    const clear=(u,half)=>Math.abs(u-dx)>radius+half
    const bar=(l,r,t,n=6)=>beam(p(...l),p(...r),t,t*.97,n)
    const board=(x,y,z,l,d,t)=>box(p(x,y,z),l,d,t,a)
    // Worn sill with drip lip and a pair of foundation stones.
    const foot=Math.min(.086,margin(0)*.783)
    if(!entry.style&&foot>.036){
       tint(id%5?'oldPaving':'dockSlate')
       board(0,.014,foot*.517,.242,.044,foot)
       tint('paver')
       board(0,.034,foot*.503,.225,.011,foot+.004)
       for(let sign of [-1,1]){
          board(sign*.106,.033,.019,.037,.072,.048)
          board(sign*.106,.073,.02,.042,.011,.051)
       }
    }
    // Brass sundial, blue ceramic lozenge or old weather-bell,
    // hung edge-on from an iron bracket. No printed shop names.
    if(margin(-x)>.336&&id%5<2&&w>.834){
       const X=-x+sign*.013,y0=.483+.037*sin(id),z0=.202
       tint('moor')
       board(X,y0-.034,.026,.028,.136,.044)
       bar([X,y0,.027],[X,y0+.014,.304],.006)
       bar([X,y0-.084,.037],[X,y0+.008,.18],.005)
       tint('bronze')
       W.oval(p(X,y0+.014,.304),.013,.016,.014,a,0)
       const y=y0-.132
       if(id%3===1&&id!==10){
          tint('harbour')
          bar([X,y0+.011,z0],[X,y+.064,z0],.004)
          lathe(p(X,y-.041,z0),[[.054,0],[.061,.009],[.048,.021],[.034,.042],[.029,.084],[.013,.104],[0,.115]],10)
          tint('bronze')
          bar([X,y,z0],[X,y-.061,z0],.004)
          W.oval(p(X,y-.055,z0),.012,.015,.013,a,1)
          lathe(p(X,y-.034,z0),[[.062,0],[.062,.006]],10)
       }else{
          const radius=id%2?.074:.082,bend=id%2?14:6
          tint('moor')
          for(let side of [-1,1])bar([X,y0+.01,z0+side*.052],[X,y+.039,z0+side*.052],.0031,5)
          tint('bronze')
          bar([X-.012,y,z0],[X+.012,y,z0],radius,bend)
          tint(id%2?'ceramic':'oldWood')
          bar([X-.0131,y,z0],[X+.0131,y,z0],radius*.903,bend)
          tint('bronze')
          for(let side of [-1,1]){
             const xm=X+.0147*side
             bar([xm,y,z0],[xm+.002*side,y,z0],.016,9)
             for(let j=0;j<(id%2?7:4);j++){
                const a=TAU*j/(id%2?7:4)
                bar([xm,y+.024*cos(a),z0+.024*sin(a)],[xm,y+.051*cos(a+.094),z0+.051*sin(a+.094)],id%2?.0028:.0038,4)
             }
          }
       }
    }
    // The lanterns hang off masonry pins, with a curved wrought-iron stay.
    if(!shutter&&(R()<.49||[1,3,29,30,32,26,67].includes(id))&&margin(x)>.237){
       const y=R(.397,.458)
       tint('moor')
       board(x,y-.008,.017,.029,.113,.042)
       bar([x,y+.011,.025],[x,y+.026,.208],.006)
       let q=[x,y-.063,.024]
       for(let i=1;i<=8;i++){
          const theta=i*PI/16
          const s=[x,y-.064+.084*sin(theta),.024+.121*(1-cos(theta))]
          bar(q,s,.004);q=s
       }
       bar([x,y+.025,.17],[x,y-.027,.17],.003)
       const bottom=p(x,y-.156,.17)
       tint(id%3===0?'patina':'harbour')
       lathe(bottom,[[0,-.011],[.013,-.003],[.038,.015],[.037,.019],[.025,.026],[.025,.097],[.048,.101],[.05,.106],[.033,.113],[.012,.126],[0,.137]],6)
       tint('ocherPane')
       lathe(bottom,[[.026,.017],[.033,.024],[.041,.096],[.025,.098]],6)
       tint('moor')
       for(let j=0;j<6;j++){
          const a=j*PI/3
          const u=(r,h)=>polar(r,a,h).add(bottom)
          beam(u(.033,.017),u(.042,.1),.0028,.0026,5)
       }
    }
    if(!entry.style&&R()<.314&&margin(-sign*w*.308)>.162){
       // An old rain hood over a narrow side window.
       const x=-sign*w*.308,y=lot.style==='terrace'?.375:1.827*lot.s
       tint('oldWood')
       for(let q of [-1,1])bar([x+q*.084,y-.09,.018],[x+q*.084,y-.044,.155],.007)
       tint(id%4?'patina':'umber')
       for(let k=0;k<4;k++)board(x,y-.01*k,.024+.043*k,.227-.004*k,.013,.055)
       tint('oldWood');board(x,y-.045,.161,.222,.02,.014)
    }
    for(let s of [1,-1]){
       const U=w*.326*s,sz=R(.035,.062),z=R(.079,.114),r=R()
       if(!clear(U,r<.399?sz:.113)||margin(U)<.178)continue
       // Pots have a foot, shoulder, rolled rim, inner wall and visible soil.
       if(r<.399){
          const h=sz*R(1.11,1.987),q=p(U,-.004,z)
          tint(id%4===0?'patina':id%4===1?'ceramic':'fireClay')
          lathe(q,[[.56,0],[.62,.084],[.56,.16],[.846,.39],[.938,.666],[.857,.811],[.851,.896],[1,.913],[1,.963],[.875,1],[.777,.975],[.748,.866]].map(([x,y])=>[x*sz,h*y]),12)
          tint('oldWood')
          lathe(q,[[.761*sz,h*.906],[0,h*.917]],10)
          seeds.push([p(U,h*.912-.01,z),sz,a,R()<.8])
       }else if(r<.649&&margin(U)>.197&&w>.926){
          // Slatted seat spanning two feet on the sidewalk.
          tint('paver')
          for(let t of [-1,1])board(U+t*.074,.013,.117,.031,.065,.074)
          tint('oldWood')
          for(let j=0;j<4;j++)board(U,.052,.079+j*.024,.212,.015,.021)
          if(id%3){
             tint('moor')
             for(let q of [-1,1])bar([U+q*.077,.041,.076],[U+q*.077,.132,.056],.004)
             tint('oldWood')
             for(let q=0;q<2;q++)board(U,.104+q*.021,.073-q*.005,.218,.018,.009)
          }
       }else if(r<.92&&margin(U)>.194){
          tint(id%4===1?'paver':'oldWood')
          board(U,.023,.103,.194,.059,.119)
          board(U,.056,.103,.205,.017,.128)
          tint('moor');board(U,.063,.103,.184,.009,.103)
          for(let t of [-1,1])seeds.push([p(U+t*.046,.068,.103),.052,a,true])
       }
    }
 }
 waysideWell(W)
 return seeds
}

export function rewild(S,seeds){
 const owner='wayside',R=rng(838211)
 const leaves=(p,a,w,h,g=.99)=>{
    S.patch(owner,'spray',Math.floor(R(0,16)),p,polar(w,a+PI/2,R(-.11,.14)*h),polar(.25*h,a,h),polar(.876,a,.48),w*.46,blue[Math.floor(R(0,4))],g,2,1,R()<.5)
 }
 const bush=(p,sz,a,f)=>{
    const col=[0xfbd661,0xfffbea,0xff9b92,0xfff0af,0xf6bdd4,0xd4b4fc][Math.floor(R(0,6))]
    for(let j=0;j<9;j++){
        const b=a+TAU*j/9.1,r=R(.04,.88)*sz
        const q=p.clone().add(polar(r,b,R(.19,.74)*sz))
        // Grow out of the crown. Large alpha patches at knee height used
        // to betray their flat edges when walking past a planter.
        const scale=sz*R(.547,1.073),color=[0x7b9f37,0x5f9334,0x6a9835,0x57905d,0x759948][j%5]
        const pale=R(.813,1.128)
        S.geranium(owner,p,b,scale*1.319,.173,R(.459,1.233),color,pale)
        S.geranium(owner,q,b-.13,scale,.094,R(.021,.52),color,1.21*pale)
        if(j%2)S.geranium(owner,q,b+1.414,scale*.693,.231,R(.416,.988),0x99b451,1.16)
        if(!f||j%2!==0){ // bloom stems are added separately
           const low=p.clone().lerp(q,.54)
           low.y+=.123*sz
           S.tendril(owner,[p,low,q],max(.0018,sz*.028))
           if(j%3===0)S.frond(owner,low,polar(.596,b,.796),.86*sz,b+.371,.927,j%2?0x88ac48:0x5a994d)
        }
        if(f&&j%2===0){
           const top=q.clone().add(polar(sz*R(.17,.63),b,sz*R(.432,1.138)))
           S.tendril(owner,[p,q,top],.0018)
           S.bloom(top,b,sz*R(.182,.327),col,owner)
        }
    }
 }
 for(let seed of seeds)bush(...seed)
 const places=lots.filter(q=>q.style==='gable'||q.style==='terrace').map(front)
 for(const [F,W,H,id] of seeds.fronts||[])places.push({...F,W,H,id,gap:.168})
 for(const {p,W:w,H:h,gap,id,a} of places){
    const color=[0x769a3f,0x548950,0x7da333,0x93b745][id%4]
    // Shoots follow the corner stones. They spread just below the gutter
    // then turn downward, with individual lobed leaves on their lit side.
    if(R()>.29){
       const sign=R()<.5?-1:1,sw=R(.063,.171)
       for(let j=0;j<(id%3?2:3);j++){
          const line=[],tall=h*R(.542,1.028)
          const n=Math.ceil(tall/.043)
          for(let k=0;k<=n;k++){
             const t=k/n
             const u=w*.467+R(-.011,.011)-j*.024+.031*sin(10*t+j*.653+id)-sw*Math.pow(t,4)
             const x=sign*u,y=-.017+t*tall,z=.038+.017*cos(t*13+id)
             const q=p(x,y,z)
             line.push(q)
             if(k%2===0){
                const s=R(.059,.128)*(1.167-.52*t)
                leaves(q,a+R(-.556,.517),s,s*R(.932,1.383),R(.973,1.226))
             }
             const sc=R(.011,.032)
             S.ivy(owner,q,a+R(-.71,.71),R(.51,1.75)*(k%2?1:-1),sc,sc*R(1.51,1.94),color,R(.7,1.363))
          }
          S.tendril(owner,line,.0059)
       }
    }
    for(const sign of [-1,1]){
       const u=w*.492*sign,sz=R(.067,.16)
       for(let k=0;k<9;k++){
          const q=p(u+sign*R(-.05,.134),R(.009,.055),R(-.298,.051))
          const az=a+R(-1.63,1.238),span=sz*R(.98,1.903),lift=sz*R(.813,1.428)
          const seed=p(u+sign*.015,-.024,-.063).lerp(q,.611)
          seed.y=p(0,-.022,0).y
          const apex=q.clone().add(polar(.138*span,az,.078*lift))
          const halfway=seed.clone().lerp(apex,.534)
          halfway.y+=lift*.063
          leaves(q,az,span,lift)
          S.tendril(owner,[seed,halfway,apex],.0032)
          if(k%2===0)S.frond(owner,halfway,polar(.884,az,.33),lift*.802,az+.419,.962,k%4?0x67a34c:0x89b448)
       }
       if(id%3&&gap>.26)bush(p(u,.004,.075),min(.078,sz*.781),a,id%5!==0)
    }
 }
 for(const [i,[r,Y,lo,hi,w,section]] of streets.entries()){
    const y=section[0]?.y??Y
    const L=(hi-lo)*D*r,planted=rng(3505+137*i)
    for(const side of [-1,1]){
       const az=side<0?0:PI
       const tones=[0x83a638,0xa0b837,0x739033,0x6c9e41,0x4c8953,0x719b34]
       const V=planted
       for(let x=V(.057,.141);x<L-.039;x+=V(.084,.324)){
          const a=lo*D+x/r
          const env=.48+.29*sin(x*4.668+i*.83+side)+.16*sin(x*2.13-side)+.148*cos(11.71*x+side)+V(-.13,.21)
          if(env<.168)continue
          const span=V(.031,.173)*(.611+env),height=V(.021,.065)*(.53+.527*env)
          const hue=tones[Math.floor(V()*tones.length)]
          const petals=[0xfff4d2,0xfffdd9,0xffca75,0xe69ee6,0xfd9184][Math.floor(V()*5)]
          const inBloom=env>.603&&V()<.34
          for(let j=0;j<2+7*env;j++){
             const t=V(-.91,.937),u=x+t*span
             if(u<.021||u>L-.021)continue
             const b=lo*D+u/r,facing=b+az+V(-1,1)
             const s=height*(1.24-.61*t*t)*V(.75,1.23)
             const z=V(.083,.143)
             const q=polar(r+side*(.5*w+z),b,y-.007)
             const q1=q.clone().add(polar(.23*s,facing,.384*s))
             if(j%3===0)S.frond(owner,q,polar(.72,facing,.642),s*1.106,facing,.93,hue)
             leaves(q1,facing,s*V(1.371,2.811),s*V(.764,1.428),V(.765,1.156))
             for(let k=0;k<(env>.561?4:2);k++){
                 const leafH=s*V(.332,1.451)
                 const u=V(0,TAU),foot=q.clone().add(polar(V(.001,.014),u,-.004))
                 S.blade(owner,foot,u,V(.00083,.0031),leafH,V(.076,.537)*s,hue)
             }
             if(inBloom&&j%3===0){
                const bud=q.clone().add(polar(.138*s,facing,s*V(.921,1.69)))
                S.tendril(owner,[q,bud],.0011)
                S.bloom(bud,facing,V(.0043,.01),petals,owner)
             }else if(j===0&&env>.69&&V()<.45){
                S.frond(owner,q,polar(.721,facing,.693),s*V(1.002,1.417),facing,V(1.09,1.31),hue)
             }
          }
       }
    }
 }
 scatterWayside(S)
}
