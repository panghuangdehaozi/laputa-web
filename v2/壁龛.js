import * as T from 'three'
import {dressedReveals} from './深廊.js'
import {polar,PI,TAU,D,rng,max,min,lerp,cos,sin,v} from './造型.js'

// Bay numbers are indexed from the southern meridian. The old pointed
// double lancet remains the principal motif. Changes mark the old sluices,
// eastern garden, bridgehead, harbour galleries and defensive screens.
const schedule={
 20:{'-8':'springs','-6':'record','-2':'southWindow',4:'loft',7:'lantern'},
 18:{'-8':'cloisterEnd','-7':'highPair','-4':'springs','-1':'eye',2:'record',4:'daylight',7:'springs'},
 17:{'-7':'bellCourt','-6':'eye','-4':'doves','-2':'highPair',0:'daylight',3:'eye',4:'bellCourt',7:'record',8:'north'}
}
export function bayDesign(n,j,defaultStyle){
 return schedule[n][j]||defaultStyle
}
export function stonePlan(kind,L,H){
 // The north gallery was walled up in two campaigns. Keep the load-
 // bearing infill on the outside of the port apron, clear of the ship lift.
 if(kind==='bellCourt')return {panels:[[-2.873,.967,3.257,H-3.118,1,1,2],[1.635,.936,5.092,H-1.869,0,1,1]]}
 // The north stair had a high double lookout. The low, broken half
 // still carries the bronze rosette above its lintel.
 if(kind==='north')return {panels:[[-2.865,1.217,3.372,H-4.158,1,1,1],[1.743,1.564,5.102,H-2.476,0,2,2]]}
 if(kind==='cloisterEnd')return {panels:[[.11,.863,L*.75,H-1.991,1,3,2]]}
 if(kind==='infill'){
    return {panels:[[-3.118,1.058,5.841,H-1.832,0,2,2],[2.97,.91,5.679,H-2.618,0,2,1]]}
 }
 if(kind==='drains'){
    return {panels:[[-4.48,2.896,2.61,6.583,1,1,2],[-.67,1.301,4.398,9.793,0,1,3],[3.89,.876,4.19,9.386,0,1,2]]}
 }
 if(kind==='store'){
    return {panels:[[.324,1.51,L*.712,H-2.527,0,2,2]]}
 }
 if(kind==='lantern'){
    return [[-4.68,4.01,1.19,3.848,1,.111],[-.694,2.279,3.62,7.72,0,.201],[3.901,3.44,1.717,5.326,1,.162]]
 }
 if(kind==='sockets'){
    return [[-4.622,2.416,1.808,4.496,1,.122],[-1.663,2.413,1.702,5.412,1,.137],[1.378,2.54,1.671,4.879,1,.122],[4.47,3.414,1.438,4.018,1,.15]]
 }
 if(kind==='southWindow')return [[-3.593,1.026,5.421,8.474,0,.166],[1.328,1.032,3.091,9.942,1,.188],[4.532,2.193,2.058,6.873,1,.141]]
 if(kind==='daylight')return [[0,.974,L*.339,H*.817,0,.173],
    ...[-1,1].map(s=>[s*L*.312,1.982,L*.139,H*.537,1,.122])]
 const p=L*.41
 if(kind==='loft'){
    return {panels:[[0,5.963,10.875,5.499,0,3,1],
       [-3.44,1.197,2.495,4.048,1,1,1],[0,.826,2.888,4.619,0,1,2],
       [3.316,1.377,2.529,3.774,1,1,1]]}
 }
 if(kind==='record'){
    // Each row specifies an arch, its spring line, the number of subsidiary
    // recessed lights and the number of horizontal louvres in each of them.
    return {panels:[[0,.811,p*1.828,H-1.797,1,3,3]]}
 }
 if(kind==='highPair'){
    return {panels:[[-.482*p,1.239,.84*p,H-2.232,1,2,1],[.444*p,.701,.852*p,H-1.831,0,1,2]]}
 }
 if(kind==='springs'){
    return {panels:[[-.661*p,1.267,.437*p,H*.654,1,1,2],[0,.824,p*.774,H-1.757,0,1,3],[.661*p,1.267,.437*p,H*.654,1,1,2]]}
 }
 if(kind==='doves'){
    return {panels:[[-.499*p,1.237,.897*p,H-2.437,1,1,2],[.482*p,1.237,.861*p,H-2.437,1,1,2]]}
 }
 if(kind==='eye'){
    return {panels:[[0,.857,1.763*p,H-1.733,0,2,1]]}
 }
 return kind
}

// The gallery above the eastern storehouse survives on its corbels.
// Seat each bracket in a web of solid masonry between the lower arches.
function eastGallery(W,r,a,Y,wall){
 const {tint,box,lathe,arc,put,skin}=W
 const pt=(x,y,d=0)=>polar(wall+d,a+x/r,Y+y)
 const block=(x,y,d,w,h,t)=>box(pt(x,y,d),w,h,t,a+x/r)
 const ledge=(x1,x2,y,d,w,h)=>arc(wall+d,w,a+x1/r,a+x2/r,Y+y,Y+y+h,Math.ceil((x2-x1)*2.2))
 const xs=[-4.91,-1.696,1.661,4.784],floor=6.104
 for(let [i,x] of xs.entries()){
    tint('pier')
    block(x,4.806,.046,.413,.656,.401)
    block(x,5.274,.125,.617,.324,.645)
    block(x,5.511,.264,.679,.229,.896)
    tint('stone')
    block(x,5.73,.393,.814,.269,1.228)
    tint('pier')
    tint('dockStone')
    lathe(pt(x,floor,.731),[[.281,0],[.285,.135],[.199,.218],[.148,.295],
       [.128,1.663],[.161,1.778],[.23,1.831],[.242,1.953]],12)
    block(x,floor+1.949,.424,.605,.176,1.211)
    // Where the parapet has fallen, the stub and last cap still touch.
    if(i<3){
       const u=xs[i+1]
       const end=i===2?x+(u-x)*.459:u
       tint('slab')
       ledge(x,end,floor,.741,.153,.236)
       for(let j=0;j<(i===2?4:9);j++){
          let t=x+(u-x)*((j+.5)/9)
          block(t,floor+.326,.741,.117,j===3&&i===2?.246:.337,.144)
       }
       ledge(x,end-(i===2?.17:0),floor+.461,.738,.201,.085)
    }
 }
 tint('slab')
 ledge(-5.347,5.27,5.843,.116,1.821,.188)
 tint('stone')
 ledge(-5.412,5.355,6.024,.112,1.949,.0787)
 // A continuous bed carries feet between the chamfers. Keep the upper
 // faces level. The only change of height is at each worn perimeter.
 const rnd=rng(42357),lanes=[-.791,-.576,-.384,-.193,.022,.228,.419,.518,.664,.895,1.067]
 const flag=(u,w,x,c)=>{
    const b=rnd(.0014,.0021),d=b+rnd(.00047,.00092)
    const corner=(a,z)=>[pt(x+z,a,u+z),pt(x+z,a,w-z),pt(c-z,a,w-z),pt(c-z,a,u+z)]
    const top=corner(floor,d),rim=corner(floor-b*.601,d-b),base=corner(floor-.003,d-b)
    const coords=[],ids=[]
    function quad(a,b,c,d){
        const j=coords.length/3
        for(let p of [a,b,c,d])coords.push(p.x,p.y,p.z)
        ids.push(j,j+1,j+2,j+2,j+3,j)
    }
    quad(...top)
    for(let i=0;i<4;i++){
       const k=(i+1)%4
       quad(top[k],top[i],rim[i],rim[k])
       quad(rim[k],rim[i],base[i],base[k])
    }
    put(W.raw(coords,ids))
 }
 for(let i=1;i<lanes.length;i++){
    const border=i===7||i===2
    const n=border?58:i===10?41:35+i%4
    let x=-5.382
    for(let k=1;k<=n;k++){
       const h=lerp(-5.382,5.319,k/n)+(k===n?0:rnd(-.074,.074))
       tint(border?(k%4?'silverFlag':'goldFlag'):rnd()<.213?'silverFlag':rnd()<.624?'goldFlag':'limeFlag')
       flag(lanes[i-1],lanes[i],x,h)
       x=h
    }
 }
 // Build the curved voussoirs as individual wedges, with a deep return
 // into the wall behind the front lip of the arcade.
 for(let i=0;i<3;i++){
    const x=(xs[i]+xs[i+1])*.5,R=x-xs[i]
    const point=(s,d,k)=>pt(x+(R+k)*cos(s),floor+2.019+(1.065+k)*sin(s),d)
    for(let j=0;j<17;j++){
       const A=(j+.009)*PI/17,B=(j+.991)*PI/17
       const z=j===8?.968:.928-.018*(j%2),top=j===8?.196:.149
       const loop=s=>[point(s,-.503,-.14),point(s,z,-.14),point(s,z,top),point(s,-.503,top)]
       const left=loop(A),right=loop(B)
       tint(j===8?'stone':'pier')
       const faces=skin([left,right]).toNonIndexed()
       faces.computeVertexNormals()
       put(faces)
       put(skin([[left[0],left[1]],[left[3],left[2]]],true,false))
       put(skin([[right[0],right[1]],[right[3],right[2]]],false,false))
    }
 }
 tint()
}

// Small stonework matches the measured arches; all sills follow the circular
// wall. The triple lights are blind and leave the future inner volume empty.
export function carving(W,r,a,span,Y,H,t,kind,j,n,plan){
 const {tint,beam,box,lathe,put,oval,arc}=W
 const R=rng(566829+177*n+691*j),wall=r+t*.5
 const pt=(x,y,d=0)=>polar(wall+d,a+x/r,Y+y)
 const set=(x,h,d,w,b,l)=>box(pt(x,h,d),w,b,l,a+x/r)
 const course=(u,v,y,d,l,h)=>arc(wall+d,l,a+u/r,a+v/r,Y+y,Y+y+h,max(3,Math.ceil((v-u)*1.971)))
 function carvingEye(x,y,depth,w,petals=8){
    const angle=a+x/r
    tint('slab')
    beam(pt(x,y,depth-.282),pt(x,y,depth),w*1.069,w,26)
    tint('patina')
    beam(pt(x,y,depth),pt(x,y,depth+.07),w*.876,w*.929,26)
    tint('bronze')
    put(new T.TorusGeometry(w*.924,.062*w,7,28),pt(x,y,depth+.072),angle)
    for(let k=0;k<petals;k++){
       let A=k*TAU/petals
       const c=(d,l,z)=>pt(x+w*d*sin(A+l),y+w*d*cos(A+l),depth+z)
       for(let dir of [-1,1])beam(c(.279,dir*.042,.079),c(.682,dir*.13,.087),w*.119,w*.061,6)
       beam(c(.692,0,.089),c(.847,0,.07),w*.123,w*.017,6)
    }
    oval(pt(x,y,depth+.092),w*.306,w*.306,w*.141,angle,2)
    tint('pier')
 }
 function frame(x,y,w,h,f,z,thick,rows,damaged=false){
    const half=.5*w,b=min(h*.36,half*1.28),top=y+h-b,L=top-y
    const spring=(u,extra)=>{
       if(f)return pt(x+(half+extra)*cos(PI*u),top+(b+extra)*sin(PI*u),z)
       const d=2*min(u,1-u)
       return pt(x+(u<.5?1:-1)*(1.-d*d)*(half+extra),top+d*(1.45-.45*d)*(b+extra),z)
    }
    tint('pier')
    for(let i=0;i<rows;i++){
       if(damaged&&R()<.127)continue
       const key=i+.5===rows*.5
       if(key)tint('stone')
       beam(spring((i+.016)/rows,.012),spring((i+.979)/rows,.012),thick*(key?1.397:1.02),thick*(key?1.346:.997),8)
       if(key)tint('pier')
    }
    for(const sign of [-1,1]){
       const dx=x+sign*(half+.024)
       if(w>2.701){
          set(dx,top-.034,z,.108+3*thick,.157,.129+2.98*thick)
          set(dx,top+.082,z,3*thick,.073,.136+2.106*thick)
       }
       if(w>4.19){
          lathe(pt(dx,y,z),[[thick*1.42,-.032],[thick*1.714,.24],[thick*1.6,.371],[thick,.431],[.831*thick,L-.634],[thick,L-.219],[thick*1.431,L-.097]],14)
       }
    }
 }
 if(kind==='loft')eastGallery(W,r,a,Y,wall)
 if(plan.panels){
   for(let [i,[x,f,w,h,mode,rows,layers,room]] of plan.panels.entries()){
      if(room)dressedReveals(W,r,a,Y,wall,plan.panels[i],n,j,frame)
      tint('pier')
      const small=w<4
      const d=w>7?.142:small?.081:.099
      frame(x,f,w,h,mode,.011,d,w>8?25:small?15:19,kind==='highPair'||kind==='doves')
      if(kind==='loft'&&i===0)continue // the gallery floor doubles as its sill
      const ledge=small?w*.518:w*.5
      tint('slab')
      course(x-ledge,x+ledge,f-.078,-.118,.669,.174)
      tint('stone')
      course(x-ledge+.098,x+ledge-.098,f+.092,-.246,.394,.052)
      if(kind==='eye'||kind==='record'){
         if(kind==='eye'){
            carvingEye(x,f+.809*h,-.329,.101*h,7)
         }else{
            for(let s of [-1,1]){
               let xa=x+w*s*.161
               set(xa,f+h*.259,-.307,.186,h*.512,.268)
               set(xa,f+h*.528,-.271,.321,.122,.353)
            }
            const count=Math.ceil(w*.91)
            for(let k=0;k<count;k++){
               let u=x+w*((k+.5)/count-.5)
               tint('slab')
               set(u,f+.372,-.28,w/count-.122,.547,.511)
               tint('pier');set(u,f+.673,-.253,w/count-.089,.124,.574)
            }
            for(let k=0;k<3;k++){
               let dx=(k-1)*w*.282
               frame(x+dx,f+.12*h,w*.249,h*.606,1,-.383,.066,15)
            }
            carvingEye(x,f+.824*h,-.312,.073*h,n===17?5:9)
         }
      }else{
         if(kind==='loft'&&i!==0){
          const iy=f+.068*h,ih=h*.733,iw=w*.712
          frame(x,iy,iw,ih,mode===1?0:1,-.391,.071,13,i===3)
          tint('slab')
          course(x-.372*w,x+.372*w,iy-.078,-.418,.522,.14)
          // Bronze shutters are deep inside the openings, behind the lip.
          const slit=Math.min(.413,iw*.173)
          for(let k=0;k<layers;k++){
             const sill=iy+ih*(layers>1?.145+.531*k:.336)
             const length=ih*(layers===1?.277:.156)
             tint('patina')
             for(let h=0;h<6;h++){
                const rise=h*length*.13
                set(x,sill+rise+.036,-.864,slit*.977,length*.124,.09)
             }
             tint('bronze')
             set(x,sill+.39*length,-.814,.023,length*.78,.027)
          }
       }
       if(kind==='infill'){
            // Older springers and a small lancet below each pointed arch.
            for(const hand of [-1,1]){
               const u=x+w*.197*hand
               frame(u,f+.068*h,w*.366,h*.647,1,-.392,.088,14,i===0&&hand===1)
               set(u,f+.095*h,-.523,w*.37,.156,.486)
            }
            carvingEye(x,f+.827*h,-.342,i===0?.353:.289,6)
         }
         if(kind==='drains'){
            const lights=(i===2?2:3)
            for(let k=0;k<lights;k++){
               const u=x+(k-.5*(lights-1))*w/(lights+1)
               tint('slab')
               set(u,f+.05,-.207,.269,.231,.88)
               tint('patina')
               set(u,f+.069,.169,.147,.139,.147)
            }
         }
         if(kind==='store'){
            for(let side of [-1,1]){
               const u=x+side*w*.197
               frame(u,f+.068*h,w*.366,h*.647,1,-.392,.071,17,side===1)
               set(u,f+.161,-.53,w*.374,.193,.517)
            }
         }
         if(kind==='springs'){
             if(i===1){
                set(x,f+h+.041,.084,.617,.494,.388)
                carvingEye(x,f+h+.041,.297,.269,5)
             }else{
                for(let k of [-1,0,1]){
                   let xx=x+k*.47
                   set(xx,f+h+.932,.021,.257,.94,.259)
                   tint('patina')
                   set(xx,f+h+.954,.176,.063,.742,.121)
                   tint('stone')
                }
             }
         }
         if(kind==='north'){
            if(!i)carvingEye(x,f+h+1.174,.101,.807,6)
            else{
               const rise=.193*h
               for(const s of [-1,1]){
                  const cx=x+s*.197*w
                  frame(cx,f+.068*h,w*.366,h*.647,1,-.391,.073,15,s<0)
                  tint('slab')
                  set(cx,f+.062*h,-.145,w*.374,.174,.741)
                  for(const q of [-1,1])set(cx+.61*q,f+.062*h-.227,-.018,.277,.362,.438)
                  if(s>0){
                     tint('patina')
                     for(let k=-3;k<=3;k++)set(cx+k*.254,f+.063*h+.5*rise,.122,.036,rise,.054)
                     set(cx,f+.063*h+rise,.122,1.789,.092,.11)
                  }
               }
            }
         }
         if(kind==='highPair'&&i===0){
            tint('bronze')
            for(let k=-2;k<=2;k++)set(x+k*w*.11,f+w*.1,-.112,.069,w*.209,.071)
            course(x-.482*w,x+.482*w,f+w*.194,-.111,.103,.115)
         }
         if(kind==='doves'){
            for(let s of [-1,1]){
               let xx=x+s*.18*w
               tint('slab')
               set(xx,f+h+.327,.031,.277,.477,.244)
               tint('pier')
               set(xx,f+h+.624,.081,.457,.173,.384)
            }
         }
      }
   }
 }else if(kind==='terraceDoor'){
    // A high cornice, splayed side lights and a carved solar lintel
    // distinguish the two garden thresholds from the fortified gates.
    const dawn=j===5
    for(let s of [-1,1]){
       const u=s*2.41
       tint('slab')
       set(u,3.487,.121,.581,4.843,.419)
       set(u,1.356,.212,.682,.653,.631)
       tint('pier')
       set(u,1.704,.278,.709,.192,.754)
       set(u,5.626,.242,.773,.137,.591)
       set(u,5.781,.237,.834,.164,.731)
       for(let k=0;k<4;k++){
          const x=s*(2.838+.349*k)
          set(x,2.405,-.017,.231,.347,.42)
       }
       course(s<0?-4.721:2.971,s<0?-2.971:4.721,2.559,.091,.568,.197)
       for(let A of [0,1,2,3]){
          let p=t=>pt(s*(2.436-1.89*t),5.913+(1.052-A*.164)*t,.193)
          beam(p(0),p(.972),.111-A*.014,.114-A*.012,9)
       }
       if(!dawn)continue
       tint('patina')
       for(let k of [-1,1])set(u+k*.166,3.69,.361,.053,3.19,.052)
       tint('bronze')
       for(let y of [2.021,3.679,5.226])set(u,y,.388,.407,.157,.131)
    }
    carvingEye(0,6.831,.189,dawn?.647:.499,dawn?8:6)
    if(dawn){
       tint('pier')
       for(let i=0;i<5;i++)set((i-2)*.236,7.601+.017*(2-Math.abs(i-2)),.119,.152,.377-.07*Math.abs(i-2),.239)
    }
    for(const x of [-3.76,3.76]){
       tint('patina')
       for(let k=0;k<5;k++)set(x+.198*(k-2),3.237,-.148,.033,.869,.029)
       set(x,3.66,-.141,1.192,.061,.087)
       set(x,2.832,-.151,1.17,.123,.18)
    }
 }else if(kind==='southWindow'||kind==='daylight'){
    tint('pier')
    for(let [X,h,norm,H,mode] of plan){
       let s=norm*.43
       if(norm<3)continue
       for(let k of [-1,1]){
          set(X+k*s,h+.611,-1.141,.226,1.212,1.216)
          set(X+k*s,h+1.167,-1.129,.393,.121,1.24)
       }
       if(kind==='southWindow'){
          course(X-s-.39,X+s+.31,h-.191,-.098,.671,.211)
          for(let k=-1;k<=1;k++)set(X+k*1.23,h-.273,.144,.251,.236,.386)
          if(X>0)carvingEye(X,h+H+.156,.137,.367,4)
       }else if(n===18)carvingEye(X,h+H+.162,.146,.51,7)
       else frame(X,h,norm,H,mode,.025,.141,17)
    }
 }
 tint()
}
