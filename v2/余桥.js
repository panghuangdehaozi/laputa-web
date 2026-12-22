import {copperHood} from './盔亭.js'
import {D,PI,TAU,polar,rng,max,min,sin,cos,lerp} from './造型.js'

// A short remnant of the outwork. The two ends land at different heights
// on the old city wall. The outer side is open to the air on three levels.
export const outwork={a:-62.69*D,r:54.11,L:12.897,walk:12.673}
export function skyway(W){
 const {tint,box,lathe,arc,beam,sweep,oval,put,raw}=W,seed=rng(128269)
 W.group('outerWest','西南断桥、石阶与城墙','wall')
 const {a,r,L,walk}=outwork
 const edge=(u,y,z=0)=>polar(r+z,a+u/r,y)
 // Local X is distance along the arc or outward along a crossbeam.
 const across=(u,bend=0)=>(x,y,z=0)=>polar(x,a+(u-bend*(r-x)-z)/r,y)
 function solid(point,ink,outline,d0,d1,bevel=.018,wear=0){
    const xyz=[],idx=[]
    let X=0,Y=0
    for(const [x,y] of outline){X+=x;Y+=y}
    const count=outline.length;X/=count;Y/=count
    const face=row=>{
       const i=xyz.length/3
       for(let k=2;k<row.length;k++)idx.push(i,i+k-1,i+k)
       for(const p of row)xyz.push(p.x,p.y,p.z)
    }
    function layer(d,b,w){
       return outline.map(([x,y])=>{
          const k=min(.21,b/max(.061,Math.hypot(x-X,y-Y)))
          return point(x+(X-x)*k+seed(-w,w),y+(Y-y)*k+seed(-w,w)*.676,d+seed(-w,w)*.46)
       })
    }
    const n=bevel>0?4:2
    let old=layer(d0,bevel,wear)
    face(old.slice().reverse())
    for(let k=1;k<n;k++){
       const next=k===n-1?layer(d1,bevel,wear):layer(k===1?d0+bevel:d1-bevel,0,.51*wear)
       for(let j=0;j<count;j++){
          const z=(j+1)%count
          face([old[j],old[z],next[z],next[j]])
       }
       old=next
    }
    face(old)
    tint(ink)
    put(raw(xyz,idx))
 }
 const bar=(P,c,x0,x1,b,t,z,w,e=.014)=>solid(P,c,[[x0,b],[x1,b],[x1,t],[x0,t]],z-w,z+w,e)
 const arch=(P,x,X,landing,reach,rise,H,half,thick,N,cut=N)=>{
    const f=t=>[lerp(x,X,.5-.5*cos(t)),landing+rise*sin(t)]
    const vous=(t,h)=>{const [u,y]=f(t);return [u-h*cos(t),y+h*sin(t)]}
    for(let j=0;j<cut;j++){
       const u=PI*j/N,v=PI*(j+1)/N
       const p=f(u),q=f(v),s=j===cut-1&&cut<N
       const t=reach+H
       const row=[p,q,[q[0],t],[p[0],t]]
       if(s){
          row[2]=[q[0]+.213,t-.062]
          row.splice(2,0,[q[0]+.278,q[1]+.147])
       }
       solid(P,j===1?'pier':'wall',row,-half,half,.009,s?.053:.003)
       for(const k of [-1,1]){
          const lip=half+seed(.047,.092),e=j===Math.floor(N*.5)
          const w=thick*(e?1.18:1)
          const skin=[vous(u+.002,w),vous(u+.002,-.068),vous(v-.002,-.069),vous(v-.002,w)]
          solid(P,e?'pier':j%5===1?'brine':'stone',skin,min(k*(half-.231),k*lip),
             max(k*(half-.231),k*lip),.019,s?.068:.011)
          if(!s&&j!==3&&j!==N-2){
             const line=[vous(u+.002,w+.065),vous(u,w-.043),vous(v,w-.039),vous(v-.002,w+.062)]
             solid(P,'slab',line,min(k*(lip-.198),k*(lip+.041)),max(k*(lip-.198),k*(lip+.041)),.011)
          }
       }
       // Weathered transverse beds remain visible from underneath.
       if(j%4!==2){
          const roof=[vous(u+.005,.023),vous(u+.002,-.071),vous(v-.002,-.071),vous(v-.004,.023)]
          solid(P,j%3?'slab':'brine',roof,-half+.193,half-.193,.013,.01)
       }
    }
 }
 // The crown is paved with hand-set blocks. Only the edge flagstones
 // roll off. The centre strip stays walkable between the two landings.
 const deck=(P,x,X,N,w,top,rawEdge=false)=>{
    for(let j=0;j<N;j++){
       const s=lerp(x,X,j/N),t=lerp(x,X,(j+1)/N),a=top(s),b=top(t)
       const shift=seed(-.042,.042)
       // A continuous mortar bed carries the shoe where two arrises meet.
       solid(P,'brine',[[s-.002,a-.14],[t+.002,b-.14],[t+.002,b-.004],[s-.002,a-.004]],-w+.106,w-.106,0)
       solid(P,j%4===1?'slab':'wall',[[s,a-.469],[t,b-.469],[t,b-.067],[s,a-.067]],-w,w,.016,.006)
       const split=rawEdge&&j%6!==3||j%5===0||j===N-1?[-w+.113,w-.113]:[-w+.113,seed(-.284,.33),w-.113]
       for(let i=1;i<split.length;i++){
          const h=seed(-.001,.001)
          solid(P,seed()<.29?'silverFlag':j%3===1?'goldFlag':'limeFlag',
             [[s,a-.138],[t,b-.138],[t-.003,b+h],[s+.003,a+h]],split[i-1]-.004,split[i]-.008,rawEdge?.014:.008)
       }
       for(const z of [-1,1]){
          if(rawEdge&&z<0&&j<5||!rawEdge&&j>=13)continue
          const chipped=rawEdge&&((j>7&&j<12&&z>0)||(j>21&&j<26&&z<0)||j===30)
          const left=chipped?-.036:seed(.056,.138),right=chipped?-.054:left+shift*.5
          const f=(w-.155)*z,g=(w+(chipped?.019:.089)+shift*.431)*z
          solid(P,j%3===0?'brine':'slab',[[s,a-.181],[t-.004,b-.193],[t-.004,b+left],[s,a+right]],
             min(f,g),max(f,g),.013,.009)
          if(j%9!==4){
             const lo=chipped?-.543:-.411,lip=(w+.052)*z
             solid(P,'stone',[[s,a+lo-.064],[t,b+lo-.066],[t-.006,b+lo+.092],[s+.005,a+lo+.087]],
                min(f,lip),max(f,lip),.013,.012)
          }
       }
    }
 }
 // The inboard abutment starts beyond the stream so the falling water
 // still passes in front of its original open arch.
 const join=across(0)
 for(const [z,t,b] of [[47.963,50.1,1.531],[53.147,54.81,2.373]]){
    bar(join,'wall',z,t,b,walk-.237,0,.759,.028)
    bar(join,'pier',z-.061,t+.119,b-.096,b+.358,0,.88)
    bar(join,'slab',z+.104,t-.081,b-.519,b-.088,0,.687)
 }
 arch(join,49.623,53.618,8.463,walk,2.777,-.283,.711,.31,14)
 arch(join,49.738,53.66,1.819,4.862,2.094,0,.384,.193,11)
 bar(join,'stone',49.24,53.73,4.791,5.051,0,.447)
 deck(join,48.538,53.729,15,.88,x=>12.653+.02*(x-48.538)/5.191)
 const slope=x=>walk+.141*sin(PI*min(1,max(0,x/L)))**2
 arch(edge,.021,6.739,8.278,walk,2.698,-.252,.741,.359,17)
 arch(edge,6.739,L,8.278,walk,2.394,-.253,.742,.344,15)
 deck(edge,-.836,L-.753,36,.846,slope,true)
 // An older, narrow row of arches runs separately from the top bridge.
 // One bay has failed and a corner of the arcade hangs from its neighbour.
 let offset=.263
 for(const [i,w] of [3.159,3.317,3.167,2.887].entries()){
    const q=offset+w
    if(i===2){
       arch(edge,offset,q,1.687,4.831,2.037,-.017,.386,.277,13,6)
       solid(edge,'brine',[[offset+1.148,4.407],[offset+1.361,4.081],
          [offset+1.716,4.245],[offset+1.814,4.741],[offset+1.383,4.872]],-.472,.496,.029,.064)
       solid(edge,'wall',[[q-.34,2.145],[q+.116,1.733],[q+.236,4.872],[q-.56,4.711],
          [q-.814,4.298],[q-.771,3.384]],-.409,.413,.042,.068)
    }else arch(edge,offset,q,1.687,4.824,2.022,-.011,.391,.24,13)
    if(i!==2)bar(edge,'slab',offset-.071,q+.12,4.707,5.014,0,.47)
    for(let j=0;j<9;j++){
       if(i===2&&j>=4&&j<7)continue
       const u=lerp(offset,q,j/9),v=lerp(offset,q,(j+1)/9)
       const h=i===2?(j>=7?4.878:4.997):5.107
       bar(edge,j%4?'stone':'flint',u+.004,v-.002,h-.245,h,0,.522)
       if(i!==2&&j>0&&j<8&&seed()<.74)
          bar(edge,'slab',u,v,h-.071,h+seed(.046,.127),.371,.103)
    }
    if(i===0||i===2){
       solid(edge,'pier',[[q-.279,.71],[q+.244,.648],[q+.357,2.357],[q-.36,2.128]],-.461,.461,.037,.027)
       bar(edge,'stone',q-.396,q+.39,1.273,1.558,0,.517)
       bar(edge,'slab',q-.358,q+.332,.565,.914,0,.41)
       solid(edge,'flint',[[q-.246,.281],[q+.108,.137],[q+.291,.514],[q-.239,.737]],-.339,.362,.026,.057)
    }
    offset=q
 }
 const shaft=(u,q,F,profile,s=24)=>{
    tint(F)
    lathe(edge(u,q),profile,s)
 }
 const upright=(u,base,R,top)=>{
    const stages=[[0,-.311],[.41,-.272],[.706,-.111],[.756,.041],[.918,.142],
       [.937,.312],[1.053,.383],[1.081,.516],[.954,.64],[.899,.951]]
    for(let j=1;j<=11;j++){
       const t=.951+(top-base-1.472)*j/11
       const w=.899-.122*j/11+seed(-.007,.007)
       stages.push([w,t-.028],[w-.017,t],[w,t+.043])
    }
    stages.push([.88,top-base-.346],[1.027,top-base-.24],[1.045,top-base+.012],[.98,top-base+.061],[0,top-base+.061])
    shaft(u,base,'pier',stages.map(([w,h])=>[w*R,h]))
    for(const [y,w,s] of [[base+.482,1.102,.124],[4.904,.947,.136],[8.186,.921,.248],[top-.167,1.069,.176]]){
       if(y<base)continue
       shaft(u,y,'stone',[[.749,-s],[w-.114,-s],[w,.004],[w,s*.71],[w-.064,s],[.754,s]].map(([w,h])=>[w*R,h]))
    }
 }
 upright(.064,1.81,1.014,walk-.133)
 upright(6.739,.517,.687,11.944)
 upright(L,.23,1.229,walk+.493)
 // A corbel over the old passage carries the centre of the bridge.
 // Only a narrow spur meets the newer sweep of the curtain wall.
 for(const [u,h,z,b] of [[6.739,5.089,49.1,-.288],[L,4.962,48.644,.158],[L,11.495,48.115,.218]]){
    const P=across(u,b)
    const w=h>6?.549:.327
    const n=h>6?13:11
    arch(P,z,r+.163,h-2.249,h,1.674,0,w,.156,n)
    for(let j=0;j<n;j++){
       const x=lerp(z,r,j/n),X=lerp(z,r,(j+1)/n)
       bar(P,j%3===0?'stone':'slab',x+.004,X-.003,h-.078,h+.228,0,w+.105)
       if(j===2||j===3||j===8)bar(P,'brine',x,X,h+.167,h+.302,w-.033,.106)
    }
 }
 // A tapered, worn cap on the seaward end and a cracked strip of wall
 // behind it. The shell has a real lower return rather than a flat plate.
 const tip=walk+.522
 shaft(L,tip,'stone',[[.96,0],[1.217,.084],[1.128,.314],[1.114,.452],[.917,.617],[.874,.732],[0,.742]])
 const o=edge(L,tip),theta=a+L/r
 for(let j=0;j<13;j++){
    const f=j*TAU/13+theta
    tint(j%4?'wall':'brine')
    arc(.951,.198,f+.049,f+TAU/13-.017,tip+.431,tip+.739,4,o)
    if(j!==2&&j!==9){
       tint('gloom')
       box(polar(.912,f,.615+tip,o.x,o.z),.096,.258,.064,f)
    }
 }
 shaft(L,tip,'slab',[[.806,.701],[1.031,.746],[1.017,.893],[.929,.967],[.211,.949]])
 const hood=t=>[.996*(1-t**1.415),.91+1.107*(1.338*t-.338*t*t)]
 const profile=Array.from({length:9},(_,i)=>hood(i/8))
 shaft(L,tip,'pier',profile)
 copperHood(W,o,1.227,theta,'watch',profile.map(([w,h])=>[w/1.227,h]),20,-23)
 for(let j=0;j<8;j++){
    const f=theta+j*PI/4
    let p=polar(1.04,f,tip+.938,o.x,o.z)
    for(let k=1;k<=7;k++){
       const [w,h]=hood(k/7)
       const q=polar(w+.021,f,tip+h,o.x,o.z)
       tint(j%3===1?'brine':'stone')
       beam(p,q,.043-.003*k,.037-.003*k,7)
       p=q
    }
    tint('bronze')
    if(j!==4)arc(.986,.078,f+.007,f+PI/4-.003,tip+.853,tip+.931,6,o)
 }
 // One surviving half-vault cantilevers over clear sky. The lower tie is
 // shorter than the upper one and turned slightly inward at the break.
 arch(edge,L+.218,L+6.376,8.779,12.437,2.528,-.067,.503,.294,16,9)
 for(let j=0;j<7;j++){
    const u=L+.758+j*.438
    bar(edge,j===3?'pier':'slab',u,u+.447,12.291,12.588-.012*j,0,.567)
    bar(edge,'brine',u+.014,u+.442,12.487-.016*j,12.634-.014*j,0,.601)
    if(j<3)bar(edge,'stone',u,u+.428,12.521,12.876-.036*j,.442,.121)
 }
 solid(edge,'wall',[[L+3.424,11.714],[L+3.824,11.362],[L+4.07,11.693],[L+4.136,12.196],
    [L+3.749,12.366],[L+3.472,12.155]],-.446,.507,.027,.062)
 solid(edge,'slab',[[L+.123,1.29],[L+1.91,2.924],[L+1.662,3.592],[L+2.178,4.142],
    [L+2.251,4.636],[L+1.997,4.952],[L+.501,4.988]],-.377,.419,.036,.087)
 for(let k=0;k<4;k++){
    const u=L+.803+.312*k
    bar(edge,'stone',u,u+.304,4.827,5.068-.026*k,0,.488)
 }
 // The last stretcher has a long sheared underside. The low key
 // points towards the surviving pier, not straight down to the clouds.
 solid(edge,'flint',[[L+3.727,11.603],[L+4.022,11.317],[L+4.211,11.647],
    [L+4.182,11.987],[L+4.456,12.062],[L+4.187,12.282],[L+3.892,12.244]],-.377,.399,.039,.067)
 for(let k=0;k<4;k++){
    const x=L+3.432+.138*k,h=12.288-.039*k,w=.481-k*.081
    solid(edge,k%2?'pier':'slab',[[x,h-.126],[x+.216,h-.208],[x+.329,h+.133],[x,h+.232]],
       -w-.156,w-.173,.029,.071)
 }
 // The centre support ends in an angular pendant. The other two
 // piers have a different heel and a longer scar on their sea face.
 for(const [u,b,width,depth] of [[6.739,.5,.613,.917],[.088,1.65,.981,.71],[L,.112,1.064,1.328]]){
    for(let side of [1,-1]){
       const c=side*width*.4
       const y=b-(side<0?depth*.682:depth)
       solid(edge,side<0?'slab':'pier',[[u+c-.213,y+.233],[u+c+.048,y],[u+c+.266,y+.07],
          [u+c+.378,b+.433],[u+c-.328,b+.349]],-.368,.438,.037,.061)
    }
 }
 tint('bark')
 for(const [x,y,w,H,d] of [[L-.492,5.179,.104,5.06,.68],[L+1.136,4.986,.069,3.996,.385],
      [3.3,5.092,.063,4.262,.419],[L+3.121,12.463,.055,1.741,-.639]]){
    const path=[]
    for(let i=0;i<15;i++){
       const t=i/14
       path.push(edge(x+.129*sin(12.1*t+2.79*x)*t+.226*t*t,y-t*H,
         d+Math.sign(d)*(.134*sin(t*10.1)+.329*sin(.56+t*3.209)*t)))
    }
    sweep(path,path.map((_,i)=>w*(1-i/14.32)),7,34,.14)
    for(let j of [2,7]){
       const P=path[j]
       const Q=[P,...Array.from({length:6},(_,i)=>path[j+1+i].clone().add(
          polar(.041*(1+i),theta+(j>4?1.94:-1.34),H*.019*(1+i))))]
       sweep(Q,Q.map((_,i)=>w*.38*(1-i/6.49)),6,16,.081)
    }
 }
 // The ends catch grass and the tendrils that followed the old seams.
 for(const [x,y,d,s] of [[L+2.432,12.551,.329,.546],[L+1.136,5.012,.263,.51],
      [L-.482,12.84,.997,.661],[1.098,12.737,-.829,.394],[7.391,5.087,.268,.317]]){
    tint('bush')
    for(let j=0;j<18;j++){
       const w=seed(.047,.353)*s
       oval(edge(x+seed(-1,1)*s,y+.109*w,d+seed(-.44,.458)*s),w*1.44,w*.659,w*1.154,seed(0,5),1)
    }
    tint('bark')
    const k=d<0?-1:1
    for(let j=0;j<3;j++){
       const p=[],H=s*seed(2.29,5.611)
       for(let b=0;b<9;b++){
          const t=b/8
          p.push(edge(x+.14*j+.18*sin(4.32*t+.57*j)*t,y+.049-t*t*H,
             d+k*(.399*min(1,6*t)+.106*sin(t*8.65+j)*t)))
       }
       sweep(p,[.041,.053,.046,.036,.027,.026,.018,.014,.004],7,18,.096)
    }
 }
 // Beyond the missing keystone a fragment returns to the next drum.
 // It is pitched a storey lower. Only the broken ends project into the
 // gap, with enough daylight between them to see out from the stairs.
 const corner=25.346,R=52.161
 const remnant=(x,y,z=0)=>edge(corner-x,y,R-r-z)
 const bearing=across(corner,.062)
 arch(bearing,48.881,R,6.241,9.77,2.499,-.116,.415,.291,11)
 bar(bearing,'pier',48.867,R+.261,9.628,9.894,0,.449)
 arch(remnant,0,2.51,6.49,9.72,2.247,-.081,.396,.238,11)
 arch(remnant,2.51,5.483,6.49,9.72,2.353,-.081,.383,.222,13)
 arch(remnant,5.483,8.52,6.54,9.72,2.179,-.072,.387,.271,13,5)
 for(const [x,h,w] of [[0,3.13,.546],[2.51,5.383,.281],[5.483,4.806,.367]]){
    const p=remnant(x,h)
    tint('pier')
    lathe(p,[[.001,-.143],[.73,-.063],[.946,.103],[1.02,.422],[.874,.478],
       [.742,6.441-h],[.917,6.516-h],[1.091,6.776-h],[1.012,6.83-h],
       [.97,7.861-h],[0,7.891-h]].map(([m,y])=>[m*w,y]),15)
    tint('slab')
    lathe(p,[[.74,.429],[1.031,.469],[1.031,.647],[.747,.71]].map(([m,y])=>[w*m,y]),16)
 }
 // An open socket remains where a roofed lookout once sat on the bend.
 for(let j=0;j<18;j++){
    const x=.361*j
    bar(remnant,j%4?'pier':'slab',x,x+.356,9.487,9.839,0,.469)
    if(j===6||j===8||j===14||j>15)continue
    bar(remnant,'stone',x+.003,x+.356,9.743,9.947+(j===2?.138:0),0,.514)
 }
 const at=remnant(0,9.736)
 tint('pier')
 lathe(at,[[.367,-.461],[.562,-.43],[.613,-.169],[.649,.481],[.683,.528],
    [.683,.638],[.579,.69],[.436,.661],[.387,.442],[.368,-.461]],17)
 for(let j=0;j<7;j++){
    const u=j*.541+.091
    tint(j===4?'brine':'slab')
    arc(.533,.207,u+.006,u+.523,at.y+.528,at.y+.66+seed(.059,.269),4,at)
 }
 solid(remnant,'stone',[[6.209,8.896],[6.525,8.528],[6.767,8.874],[6.674,9.167],
    [6.843,9.491],[6.442,9.71],[6.184,9.523]],-.37,.433,.022,.048)
 bar(bearing,'brine',48.852,R+.182,4.411,4.854,0,.313)
 bar(bearing,'slab',49.211,R+.21,4.827,4.983,0,.367)
 solid(bearing,'wall',[[49.161,3.131],[49.827,3.473],[50.438,4.131],[51.1,4.479],[49.266,4.481]],-.264,.261)
 for(const [x,d] of [[.438,-.24],[1.258,.181],[5.522,-.108],[6.129,.069]]){
    tint('bush')
    for(let i=0;i<9;i++){
       const w=seed(.063,.219)
       oval(remnant(x+seed(-.34,.381),9.914+seed(-.059,.036),d+seed(-.253,.238)),1.262*w,.71*w,w,seed(-2,3),1)
    }
 }
 tint()
}
