import {v,workshop,rng,TAU,PI,cos,sin} from '../v2/造型.js'
import {basins,level,edge} from './水系.js'
import {fronds} from './沉城.js'

// Thin, tapering blades spring from the silt. The current bends the
// free ends in the water shader. Keep the highest tips below the fish.
function rushes(W,p,R,L){
 W.tint('fronds')
 const drift=R(-.2,.14)
 for(let i=0;i<11;i++){
   const a=R(0,TAU),u=sin(a),w=cos(a),h=L*R(.39,1),b=R(.23,.73),d=R(.008,.029)
   const rows=[]
   for(let j=0;j<=6;j++){
     const t=j/6,r=.028+h*b*t*t*(1.-.452*t)
     const x=p.x+u*r+drift*t*t+h*.08*sin(5.*t+a)
     const z=p.z+w*r-.057*t*t
     const y=p.y+h*t*(1.-b*t*.38),s=d*(1.01-t*t)
     rows.push([v(x-s*w,y,z+s*u),v(x+s*w,y,z-s*u)])
   }
   W.put(W.skin(rows,false,false))
 }
}

// An old watercourse has the outline of its real mouth all the way
// down. No floor in the player's collision mesh, no second water plane.
// The dry camera sees these walls through the existing refraction pass.
export function subchannels(){
 const halls=[],routes=[]
 for(const b of basins.slice(1)){
    const W=workshop(),R=rng(18721+b.id*137)
    const {box,tint,beam,lathe,oval}=W
    const well=b.id===2,main=b.id===1||b.id===8,depth=well?11:main?8:R(4.3,7.91)
    const wild=[4,6,7,11,13,16].includes(b.id),pier=[3,9,12,15].includes(b.id)
    W.group('channel'+b.id,'旧水渠 · 没入水中的回廊','limestone')
    // Narrow arched openings, inset voussoirs and broken ledges. The
    // different levels continue around corners instead of resetting.
    const fall=well?.61:R(.36,.83)
    for(const [i,e] of b.lines.entries()){
       const {L,nx,nz}=e,az=Math.atan2(-nx,-nz)
       const at=(t,h,j=0)=>v(e.x+t*e.a-j*nx,level-h,e.z+t*e.b-j*nz)
       const wall=(t,d,o,w,h,l)=>box(at(t,d,o),w,h,l,az)
       tint('limestone')
       // Continue the masonry down into the same cold water as
       // the horizon. Shallow gravel runs keep their physical bed.
       const drop=wild||pier?depth:Math.max(10.16,depth)
       wall(.5,drop*.5,-.067,L+.088,drop-.014,.138)
       tint('coping')
       for(const h of wild?[.776]:pier?[1.874,2.37]:[fall,fall+1.316,fall+3.41]){
          if(well&&(i+Math.floor(h)*3)%23<4)continue
          wall(.5,h,.031,L+.011,.063,.133)
          wall(.5,h+.052,.023,L+.009,.035,.083)
       }
       // Some wells have filled with scree, others retain only the
       // buttresses. Keep the high arcade for the old residential side.
       if(wild||pier){
          const n=Math.max(1,Math.round(L/(wild?.41:.739)))
          for(let j=0;j<n;j++){
             const t=(j+.5)/n
             if(wild){
                tint('silt')
                for(let l=0;l<4;l++){
                   const d=R(.046,.179)
                   oval(at(t+R(-.3,.3)/n,R(.74,.846),R(.029,.23)),d,d*.53,d*1.23,R(0,TAU),1)
                }
                if(R()<.61)rushes(W,at(t,.816,R(.064,.232)),R,R(.28,.54))
             }else{
                const d=R(.29,1.21)
                tint('limestone')
                lathe(at(t,depth,.059),[[.112,0],[.129,depth-2.22],[.115,depth-2.19],[.083,depth-2.14],
                   [.068,depth-d-.148],[.101,depth-d-.122],[.089,depth-d-.09],[.135,depth-d-.03],[0,depth-d-.03]],11)
                tint('coping')
                wall(t,d+.018,.074,.322,.052,.291)
                wall(t,d+.171,.081,.262,.023,.224)
                if(d>.42&&R()<.58)rushes(W,at(t,d,.074),R,.266)
                if(j%3===1&&n>3&&j!==(n>>1)){
                   tint('recess')
                   wall(j/n,1.652,.011,.228,1.47,.023)
                }
             }
          }
          // Sluices sit BETWEEN the piers. Their feet vanish into
          // gravel in the outer channels, rather than floating free.
          if(n>1&&(i%2===0||n>3)){
             const t=(n>>1)/n,d=wild?.613:1.221,low=wild?.886:1.608,h=low-d
             tint('recess');wall(t,(low+d)*.5,.007,.364,h,.021)
             tint('limestone')
             for(const s of [-1,1])wall(t+s*.202/L,(d+low)*.5,.041,.049,h+.063,.12)
             wall(t,d,.063,.511,.064,.17)
             wall(t,low,.042,.47,.073,.186)
             tint('root')
             for(let j=-2;j<=2;j++)wall(t+.064*j/L,(low+d)*.5,.052,.014,h,.017)
             if(R()>.41)fronds(W,at(t-.132/L,d,.079),R,.259)
          }
          continue
       }
       const n=well?1:Math.ceil(L/R(.77,1.23))
       for(let k=0;k<n;k++){
          const t=(k+.5)/n,r=well?.131:Math.min(L/n*.237,.214)
          if(well&&i%4!==1||r<.079)continue
          for(let j=0;j<(main||well?3:2);j++){
             const d=fall+[.379,1.98,4.06][j]+.07*sin(i)+.022*k
             if(R()<.157)continue
             tint('recess')
             wall(t,d+.289,.012,r*2,.582,.021)
             const mark=at(t,d,.019)
             for(let a=0;a<PI-.01;a+=PI/8){
                const rim=u=>at(t+cos(u)*r/L,d-sin(u)*r*1.29,.039)
                const l=rim(a),p=rim(a+PI/8)
                tint('recess');W.put(W.raw([mark,l,p].flatMap(q=>q.toArray()),[0,1,2]))
                tint('coping');beam(l,p,.02,.018,5)
             }
             // A few surviving gallery rails and projecting consoles,
             // staggered across the return wall below the fast shoals.
             const id=i+3*k+7*j+b.id
             if(!well&&j>0&&r>.121&&id%4===1){
                const y=d+.548
                tint('coping')
                wall(t,y+.074,.109,2*r+.157,.078,.249)
                wall(t,y+.024,.126,2*r+.093,.032,.236)
                for(const s of [-1,1]){
                   const u=t+s*.842*r/L
                   beam(at(u,y+.26,.061),at(u,y+.104,.191),.043,.03,5)
                   wall(u,y-.078,.207,.039,.199,.037)
                }
                for(let l=-2;l<=2;l++){
                   if(id%5===1&&l>0)continue
                   wall(t+l*r*.29/L,y-.068,.214,.013,.15,.016)
                }
                tint('limestone')
                wall(t-(id%5===1?.293*r/L:0),y-.152,.212,id%5===1?1.17*r:1.91*r,.028,.042)
                if(id%3)fronds(W,at(t+.051/L,y,.144),rng(1738+id),.178)
             }
             if(j===0&&R()<.638){
                const l=at(t,d+.592,.064)
                box(l,r*2+.092,.068,.19,az)
                if(R()<.47)fronds(W,l,R,R(.12,.36))
             }
          }
          if(k%3===0&&R()<.65){
             tint('limestone')
             const f=at(k/n,3.56,.016)
             lathe(f,[[.07,0],[.096,1.39],[.128,1.44],[.088,1.516],[.074,3.17],[.116,3.237],[.113,3.31],[0,3.316]],9)
          }
       }
       if((!well&&L>.51||i%5===0)&&R()<.74){
          const t=R(.14,.85)
          tint('root')
          const run=[at(t,.04,.044),at(t+.029,.21,.104),at(t-.047,.582,.171),at(t,.95,.15),at(t+.11,1.52,.041)]
          W.sweep(run,[.043,.038,.029,.018,.002],6,11,.148)
          fronds(W,run[2],R,.29)
       }
       if(!well&&L>1.72&&(i+b.id)%2){
          const t=.32+.197*sin(17*i)
          const path=[at(t,.052,.109),at(t+.026,.518,.074),at(t-.047,1.19,.137),at(t,2.186,.117),at(t+.039,3.115,.149),at(t+.027,4.17,.051)]
          tint('root')
          W.sweep(path,[.045,.047,.036,.029,.014,.002],7,14,.166)
          for(const s of [-1,1])W.sweep([path[2],at(t+.06*s,1.44,.181),at(t+.1*s,1.96,.096),at(t+.147*s,2.69,.014)],
             [.022,.014,.009,.001],5,8,.2)
       }
       if(!well&&L>1.74&&R()<.338){
          const t=R(.18,.82)
          tint('limestone')
          for(let j=0;j<7;j++){
             const d=fall+.141+j*.064
             wall(t+.131*j/L,d,.154,.134,.067,.334)
             if(j===6)fronds(W,at(t+.131*j/L,d,.307),R,.24)
          }
       }
    }
    if(wild||pier){
       const below=wild?.846:2.49
       tint(wild?'silt':'recess')
       box(v(b.x,level-below,b.z),b.x1-b.x0+.02,.061,b.z1-b.z0+.02)
       for(let i=0;i<(wild?87:22);i++){
          const x=R(b.x0,b.x1),z=R(b.z0,b.z1)
          if(edge(b,x,z)>-.069)continue
          const h=R(.014,.087),foot=v(x,level-below+.028,z)
          tint(i%4?'limestone':'silt')
          oval(foot,h*1.52,h*.615,h,R(0,TAU),1)
          if(i%13===0)rushes(W,foot,R,R(.22,.393))
       }
    }
    if(well){
       for(let j=0;j<43;j++){
          const a=.147*j,d=level-1.187-.051*j
          const p=q=>v(b.x+q*sin(a),d,b.z+q*cos(a))
          tint('coping')
          box(p(1.191),.203,.071,.435,a)
          if(j%4===0)lathe(p(.996),[[.052,.016],[.031,.37],[.051,.43],[0,.46]],7)
       }
    }
    const hall=W.finish()
    hall.routes=[];halls.push(hall)
    // Find wide pockets in each irregular footprint. The small fish turn
    // inside the coping even at the outermost point of a run.
    const spots=[]
    for(let y=b.z0+.238;y<b.z1;y+=.193)for(let x=b.x0+.233;x<b.x1;x+=.19){
       const r=-edge(b,x,y)
       if(r>.368)spots.push({x,y,r})
    }
    const used=[]
    for(const {x,y,r} of spots.sort((a,b)=>b.r-a.r)){
       if(used.some(p=>Math.hypot(x-p.x,y-p.y)<p.r+r+.296))continue
       used.push({x,y,r})
       const a=R(-PI,PI)
       for(let j=0;j<(wild?1:r>.654&&!pier?3:2);j++){
          const width=Math.min(r-.165,j?.69:.964)
          const school=[j?6:7,x,y,j===0?.27:j===1?.781:2.06,width,width*R(.33,.79),
             (j===1?-1:1)*R(.22,.453)/Math.sqrt(width),j?.106:.073,1.8,a+j*1.162]
          routes.push(school);hall.routes.push(school)
       }
    }
 }
 return {halls,routes}
}
