import * as T from 'three'
import {v,polar,rng,PI,D,sin,cos,max,min,facade,lerp} from './造型.js'

// Distances u along the curved wall, q in height, d outwards from the centre
// of a course. Blocks have separate faces and bevels, including their backs.
export function fracture(W,r,a,b,y,h,t,which){
 const west=which===1,A=west?a:(a+b)*.5,B=b,L=(B-A)*r,depth=t*.5
 const R=rng(west?230981:17658),{put,lathe,arc,beam,sweep,oval,tint}=W
 const face=(u,q,d=0)=>polar(r+d,A+u/r,y+q)
 function rock(rings){
   const xyz=[],ii=[]
   function tri(p,q,s){
      const n=xyz.length/3
      xyz.push(...p.toArray(),...q.toArray(),...s.toArray());ii.push(n,n+1,n+2)
   }
   const last=rings.at(-1),N=last.length
   for(let k=0;k<rings.length-1;k++)for(let j=0;j<N;j++){
     const m=(j+1)%N,X=rings[k],Y=rings[k+1]
     tri(X[j],Y[j],X[m]);tri(Y[j],Y[m],X[m])
   }
   for(let k=1;k<N-1;k++){
      tri(rings[0][0],rings[0][k],rings[0][k+1])
      tri(last[0],last[k+1],last[k])
   }
   put(W.raw(xyz,ii))
 }
 function ashlar(corners,front,back,bevel=.032,j=0,noise=R){
   const n=corners.length
   const x=corners.reduce((s,pt)=>s+pt[0],0)/n,z=corners.reduce((s,pt)=>s+pt[1],0)/n
   const slim=Math.min(...corners.map(([u,q])=>Math.hypot(u-x,q-z)))
   const ring=(d,offset,disp)=>corners.map(([u,q])=>face(u+(x-u)*offset/slim+noise(-j,j)*disp,q+(z-q)*offset/slim+noise(-j,j)*.68*disp,d+noise(-j,j)*.36))
   rock([ring(front,bevel,.35),ring(front-bevel*1.123,0,.16),ring(back+bevel,0,1.),ring(back,bevel*.7,1.)])
 }
 function run(u,U,q,Q,half,slump=0){
    let k=u
    const n=max(1,Math.round((U-u)/R(1.04,1.49)))
    for(let j=1;j<=n;j++){
      const next=j===n?U:lerp(u,U,(j+R(-.173,.144))/n)
      const left=slump*(k-u)/(U-u),right=slump*(next-u)/(U-u)
      ashlar([[k,q+left],[next-.018,q+right],[next-.018,Q+right],[k,Q+left]],half+R(.006,.047),-half,.033,.019)
      k=next
    }
 }
 // The east bay keeps its ring. At the western bridge the foundation
 // has fallen through in the same place as the terrace and the arch.
 const footing=west?0:6.24
 if(!west){
   put(facade(W,r,A-a,0,h,t,'single'),v(0,y,0),(A+a)*.5)
   arc(r,t+.22,a,A,y+h-.36,y+h+.052,10)
 }
 if(!west)arc(r,t,A,b,y,y+footing,Math.ceil(L*2))
 // Each triplet is height, left fracture boundary, right boundary. The west
 // end is the spring of a broken vaulted gateway, the east a sheared corner.
 const strata=[
    [0,3.582,11.921],[.541,3.977,11.644],[.83,4.003,11.571],[1.419,4.487,11.004],
    [1.735,4.289,11.212],[2.38,4.826,11.118],[2.89,4.713,10.811],[3.24,5.43,10.521],
    [3.89,4.27,10.17],[4.71,4.01,11.58],[5.16,3.98,11.53],
    [5.84,3.89,12.73],[6.51,3.94,13.86],[7.18,3.95,13.354],
    [7.91,4.17,13.78],[8.54,4.57,14.11],[9.17,5.13,14.38],
    [9.77,5.94,14.47],[10.18,6.67,14.34],[10.79,7.94,14.52],
    [11.37,7.71,14.644],[11.99,6.88,14.341],[12.5,6.31,14.491]
 ]
 // The fissure cuts obliquely through several courses. The outer
 // limestone, dark packed core and rear skin broke along different lines.
 // Each row shares its edge with the next. The opposite side of the bay
 // retains the original cylindrical face and an unbroken bed.
 function shear(points,right,westward){
    const rim=right?L:0,side=right?-1:1,m=points.length
    const grain=rng((right?226:267)+(westward?10:0))
    const normal=(xyz,flip=false)=>{
       let j=0
       const ii=[]
       for(;j<xyz.length/3-3;j+=2)
         ii.push(j,j+1,j+2,j+1,j+3,j+2)
       if(flip)ii.reverse()
       put(W.raw(xyz,ii))
    }
    const cuts=points.map(([u,Y],j)=>{
       const bend=grain(-.22,.19)
       const scale=Math.min(1.,(Y-footing)*1.5,(h-Y+.16)*2)
       return [-depth,-.834,-.676,-.147,.391,.793,.977,depth].map((d,k)=>{
           const a=(k===7||k===0?0:grain(-.115,.132))*scale
           const b=([-.279,-.041,-.391,-.464,-.224,-.253,-.024,.061][k]+grain(-.156,.147))*scale
           const f=([.151,.226,.161,.314,.196,.271,.117,.001][k]+grain(-.114,.122))*scale
           const dv=(k===0||k===7?0:bend*.457)+d
           const x=u+side*(b-.037*sin(j*1.13))
           return [x,Y+a,dv,face(x,Y+a,dv),f]
       })
    })
    const flat=(arr)=>arr.flatMap(pt=>pt.toArray())
    for(let k=0;k<7;k++){
       tint(k>1&&k<5?'flint':k===6?'stone':'slab')
       normal(flat(cuts.flatMap(layer=>[layer[k][3],layer[k+1][3]])),!right)
    }
    for(let k of [0,7]){
       tint('wall')
       const n=westward?21:12
       for(let i=0;i<n;i++){
          normal(flat(cuts.flatMap(([...layer])=>{
            const [u,Y,d,pt]=layer[k]
            return [i/n,(i+1)/n].map(s=>face(lerp(rim,u,s),Y,d))
          })),right===(k===7))
       }
       for(let j=1;j<m;j++){
          const v=cuts[j-1][k],q=cuts[j][k]
          if(q[1]-v[1]<.142||grain()<.21)continue
          const b=grain(.116,.387)*Math.sign(k-4),s0=Math.min(grain(.181,.847),.47*Math.abs(v[0]-rim))
          const s1=Math.min(grain(.112,.969),.47*Math.abs(q[0]-rim))
          const p=[[v[0]-side*s0,v[1]],[v[0]+side*grain(-.062,.19),v[1]+grain(0,.077)],
            [q[0]+side*grain(-.143,.064),q[1]-.044],[q[0]-side*s1,q[1]+grain(-.056,.061)]]
          if(right)p.reverse()
          tint(grain()<.23?'slab':k===7?'wall':'stone')
          let f=grain(.047,.181)
          ashlar(p,k===7?depth+f:-depth-b*.8,k===7?depth-b:-depth-f,.032,.091)
       }
    }
    tint('wall')
    for(let i of [0,m-1])normal(flat(cuts[i].flatMap(([u,Y,d,pt])=>[face(rim,Y,d),pt])),right===(i===0))
    tint()
 }
 const NEfracture=[
   [4.672,6.239],[4.336,6.404],[4.02,6.479],[4.12,6.678],[3.633,6.956],[3.611,7.37],
   [3.107,7.561],[2.33,7.902],[2.461,8.219],[2.028,8.427],[2.204,8.814],
   [.982,9.481],[.617,9.654],[.863,9.764],[.693,10.47],[1.116,10.721],[1.007,10.987],
   [1.771,11.428],[1.232,11.684],[1.599,12.124],[1.121,12.481]]
 const NWfracture=[
   [4.689,6.24],[5.036,6.384],[5.036,6.82],[5.927,7.142],[6.206,7.179],
   [6.089,7.566],[6.344,8.344],[6.983,8.511],[6.765,9.062],[6.067,9.136],
   [6.309,9.507],[5.338,9.694],[4.707,10.41],[5.038,10.606],[4.293,11.141],
   [4.623,11.327],[3.731,11.91],[3.481,12.012],[3.642,12.5]]
 if(!west){
    shear(NEfracture,false,false)
    shear(NWfracture,true,false)
 }else{
    shear([[11.923,0],[11.617,.289],[11.729,.587],[11.136,.749],[11.309,1.174],[11.039,1.74],
       [11.196,2.177],[10.817,2.516],[10.703,2.847],[10.19,2.988],[9.916,3.412],[10.983,3.516],[11.386,3.824],
       [11.533,4.365],[12.406,4.819],[12.821,4.824],[12.718,5.514],[13.368,5.751],
       [13.045,5.936],[13.47,6.737],[13.449,7.625],[14.161,8.036],[14.191,8.546],
       [14.677,8.884],[14.457,9.496],[14.907,9.694],[14.667,10.669],[14.314,10.821],
       [13.891,11.576],[13.319,11.866],[12.898,12.038],[13.089,12.487]],true,true)
 }
 if(west)for(let j=1;j<strata.length;j++){
    const [lo,x,X]=strata[j-1],[hi,q,Q]=strata[j]
    const H=hi-lo
    for(const sign of [1]){
       const left=sign===1,edge=left?x:X,next=left?q:Q,limit=left?0:L
       const gap=left?edge:L-edge
       let d=R(.704,1.414),start=edge-sign*min(d,gap*.83)
       if(Math.abs(limit-start)<.32)start=limit
       const slope=(next-edge)*R(.59,.96)
       const jitter=west&&left&&lo>=3.89&&lo<10.86?.062:west?.283:.168
       if(start!==limit)arc(r,t+R(-.063,.01),A+min(start,limit)/r,A+max(start,limit)/r,y+lo-.023,y+hi+.013,max(2,Math.ceil(Math.abs(start-limit))))
       // The different stone cores and the diagonal fracture run through
       // the depth of the wall. No square pile of bricks along the silhouette.
       const cut=R(.126,.449)
       let back=-depth
       for(let m=0;m<3;m++){
          const front=m===2?depth+R(-.071,.049):back+t*R(.214,.38)
          let e=edge+R(-jitter,jitter)
          if(sign*(e-start)<.28)e=start+sign*.277
          const f=hi-R(.15,.6)*H
          const s=e+sign*R(-.32,jitter*1.13)+slope*.51
          const end=e+slope+R(-jitter*.62,jitter*.31)
          const points=[[start-sign*.045,lo-.016],[e,lo+R(.011,.097)],[s,f],[end-sign*cut*.61,hi-R(.018,.094)],[start-sign*.035,hi+.009]]
          if(!left)points.reverse()
          tint(m===2?'wall':'stone')
          ashlar(points,front,back,R(.036,.073),R(.061,.135))
          back=front-.028
       }
       tint()
    }
 }
 // Loose pieces have broad contact with an existing exposed shelf.
 function debris(u,q,d,w,H,l,a=0){
    const quat=new T.Quaternion().setFromEuler(new T.Euler(R(-.41,.4),A+u/r+a,R(-.19,.27),'YXZ'))
    const center=face(u,q,d)
    const pts=[]
    for(let i=0;i<3;i++){
       const g=i===1?1:i===0?.68:.82
       const row=[]
       for(let j=0;j<7;j++){
          const y=j*2*PI/7
          row.push(v(w*R(.72,1.18)*sin(y)*g,H*((i-1)*.86+R(-.14,.15)),l*cos(y)*g).applyQuaternion(quat).add(center))
       }
       pts.push(row.reverse())
    }
    rock(pts)
 }
 function colony(u,q,d,m,n){
    tint('bush')
    for(let i=0;i<n;i++){
       const w=R(.061,.407)*m
       oval(face(u+R(-.574,.574)*m,q+.131*w,d+R(-.29,.29)*m),w*1.381,w*.637,w*1.01,A+.25*u/r,1)
    }
    tint()
 }
 // Traverse by distance along the face rather than by world axes. Roots
 // follow cornices, dark recesses and cracks before separating into tendrils.
 const grow=path=>{
    tint('bark')
    const stem=path.map(([x,y,d])=>face(x,y,d))
    sweep(stem,path.map(p=>p[3]),12,path.length*5,.164)
    tint()
 }
 function rope(coords,width,n=2){
   tint('bark')
   sweep(coords.map(([u,q,d])=>face(u,q,d)),width,10,coords.length*5,.173)
   for(let i=0;i<n;i++){
      const offset=1+Math.floor(R(0,coords.length*.5))
      const [x,z,d]=coords[offset],len=R(.62,2.33),w=width[offset]
      const side=i%2?1:-1,p=.883*x-.723*z+i*2.37
      const fork=[[x,z,d]]
      for(let j=1;j<=6;j++){
         const t=j/6
         const bend=.105*(sin(t*9.86+p)-sin(p))+.15*sin(t*4.7)*(1-t)
         fork.push([x+side*(.39*t+bend),z-len*t,d+R(-.062,.107)+.067*sin(t*5.3+p)])
      }
      sweep(fork.map(p=>face(...p)),[.861,1,.69,.61,.362,.219,.045].map(f=>w*.429*f),7,22,.126)
      if(w>.102&&i%2===0){
         const [a,b,c]=fork[3]
         const e=side*len
         const twig=[[a,b,c],[a-.088*e,b-.137*len,c+.021],[a-.191*e,b-.239*len,c-.037],
             [a-.183*e,b-.356*len,c-.054],[a-.229*e,b-.459*len,c-.046]]
         sweep(twig.map(p=>face(...p)),[.161,.204,.144,.093,.019].map(f=>w*f),6,14,.167)
      }
   }
   tint()
 }
 if(west){
    // The outer edges of the last voussoir have split around its core.
    tint('stone')
    for(let j=0;j<7;j++){
       const lo=3.177+.496*j,hi=lo+.493
       ashlar([[3.266,lo],[4.079,lo],[4.078,hi],[3.266,hi]],depth+R(.108,.274),-depth-.048,.046,.053)
    }
    run(3.02,4.394,2.99,3.25,depth+.221)
    run(3.037,4.234,3.28,3.56,depth+.317)
    run(3.114,4.227,6.29,6.53,depth+.372)
    run(3.063,4.35,6.57,6.77,depth+.401)
    const arcPoint=(a,e)=>[8.014-(4.022+e)*cos(a),6.773+(3.783+e)*sin(a)]
    for(let j=0;j<9;j++){
       const a=j*.181+.002,b=(j+1)*.181-.004
       const q=j===8
       const w=q?.544:.733
       if(q){
          const edge=arcPoint(b-.022,w-.27)
          const top=arcPoint(b-.038,w)
          const low=arcPoint(a+.041,-.084)
          ashlar([arcPoint(a,w),arcPoint(a,-.085),low,arcPoint(b-.071,.02),edge,top],depth+.196,.164,.044,.095)
          tint('slab')
          ashlar([arcPoint(a,w),arcPoint(a-.021,-.085),arcPoint(b-.04,-.153),arcPoint(b+.056,.202),arcPoint(b-.009,w)],.221,-.584,.043,.129)
          tint('stone')
          ashlar([arcPoint(a,w),arcPoint(a-.007,-.085),arcPoint(b-.09,-.084),arcPoint(b-.042,.226),arcPoint(b-.104,w)],-.509,-depth-.065,.039,.127)
       }else{
          ashlar([arcPoint(a,w),arcPoint(a,-.085),arcPoint(b,-.084),arcPoint(b,w)],depth+R(.179,.249),.476,.036,.03)
          ashlar([arcPoint(a,w+.183),arcPoint(a,w-.009),arcPoint(b,w-.009),arcPoint(b,w+.183)],depth+.26,depth-.19,.018,.044)
       }
    }
    // Split the spring along the direction of the vault. The exposed
    // bedding, inner archivolt and outer ring break at different angles.
    // Firmer blocks near the pier hold the load. The last two have sunk.
    const splitStone=rng(2953)
    const inner=(angle,e,slip=0)=>{
       const [x,z]=arcPoint(angle,e)
       return [x+.037+.054*slip,z-.019-.108*slip]
    }
    const M=[0,.174,.388,.559,.73,.856,1.061,1.207,1.417,1.536]
    for(let j=0;j<9;j++){
       const a=M[j]+.003,b=M[j+1]-.004
       const fall=[0,.11,.08,.14,.197,.28,.92,.667,1.714][j]
       const rim=j===8?-.297:j===7?-.398:-.281+splitStone(-.04,.072)
       const point=(u,d)=>inner(u,d,fall)
       const end=j===8?b-.082:b-.017
       const out=depth+splitStone(.128,.266)+(j===6?.241:j===3?.094:0)
       tint(j===2||j===7?'pier':j===1?'flint':'slab')
       ashlar([point(a,.668),point(a,rim),point(end,rim-.022),
          point(b,.214),point(b-.021,.693)],-.486,-out,.039,j===8?.071:.029,splitStone)
       // The string course is missing at the fallen haunch.
       if(j!==5&&j!==7){
          tint(j===8?'slab':'stone')
          ashlar([point(a,.749),point(a,.568),point(b-.024,.54),point(b-.017,.741)],
             -depth+.086,-out-.071,.019,.027,splitStone)
       }
       const slate=j===7?-.21:j===6?-.298:-.173
       tint(j%3?'flint':'kelpStone')
       ashlar([point(a,.051),point(a-.004,slate),point(b-.012,slate),point(b,.074)],
          .637,-.531,.031,.036,splitStone)
    }
    // Small fired wedges line the soffit, interrupted by exposed ties
    // and a short crumbling joint. Stretcher courses meet the pier below.
    for(let j=0;j<22;j++){
       if([9,15,16,20].includes(j))continue
       const a=.069*j+.003,b=a+.064
       const dip=splitStone(.206,.301)+(j>13?.084:0)+(j===18?.148:0)
       const w=j<4?-.718:splitStone(-.849,-.681)
       tint(j%6===1?'slab':j%4===1?'flint':'umber')
       ashlar([arcPoint(a,-.019),arcPoint(a,-dip),arcPoint(b-.007,-dip-.014),
          arcPoint(b,.052)],w+.692,w,.018,.031,splitStone)
    }
    for(let i=0;i<6;i++){
       const lo=3.334+i*.496,hi=lo+.483
       const x=splitStone(4.235,4.302)
       tint(i===0?'pier':i===2?'flint':'slab')
       ashlar([[3.344,lo],[x,lo],[x-.011,hi],[3.353,hi]],-.511,-1.529,.044,.034,splitStone)
    }
    // Flat iron dogs follow the vault. Broad, peened ends pin adjacent
    // stones. One shoe has been pulled clear and hangs from its other end.
    function cramp(center,d,span,rise,twist){
       const pt=(u,dr,l)=>face(...arcPoint(center+span*u,-dr),d+l)
       const band=(stations,w,h)=>{
          const ring=([u,dr,l,scale=1,roll=0])=>{
             const s=sin(roll),c=cos(roll)
             return [[-.79,-1],[.79,-1],[1,-.53],[1,.53],[.79,1],[-.79,1],[-1,.53],[-1,-.53]]
                .map(([x,z])=>pt(u,dr+z*h*c+x*w*scale*s,l+x*w*scale*c-z*h*s))
          }
          rock(stations.map(ring))
       }
       const shoe=(end,height,l)=>{
          tint('ropeIron')
          band([[end-.342,height-.046,l,.71],[end-.237,height-.044,l],
             [end+.236,height-.044,l],[end+.341,height-.06,l,.768]],.148,.072)
          const pin=(dr,h,r,top,n=10)=>beam(pt(end,dr,l),pt(end,dr+h,l),r,top,n)
          tint('patina');pin(.028,height+.057-.028,.069,.081)
          tint('ropeIron');pin(height+.049,.024,.068,.084,12)
          tint('bronze');pin(height+.071,.027,.071,.06,8)
          tint('patina');pin(height+.096,.012,.039,.024,8)
       }
       shoe(-.76,rise,0)
       if(twist<.2)shoe(.815,rise+twist,.052)
       const path=[[-1.028,rise-.076,-.011,.71],[-.938,rise+.018,0,1.29],
          [-.701,rise+.032,.002,1.303],[-.431,rise+.039,.012,.886],
          [-.203,rise+.043,.014,.887],[.172,rise+.047,.022,.934]]
       if(twist<.2)path.push([.527,rise+.032+.61*twist,.038,.924],
          [.786,rise+.03+twist,.052,1.293],[.987,rise+.019+twist,.064,1.213],
          [1.111,rise-.061+twist,.074,.78])
       else path.push([.529,rise+.086,.049,.931,.16],[.792,rise+.147,.106,.851,.286],
          [1.013,rise+.244,.208,1.08,.388],[1.237,rise+.261,.267,1.18,.678],
          [1.328,rise+.247,.298,.851,.731])
       tint('patina');band(path,.083,.031)
       tint('ropeIron')
       band(path.slice(1,-1).map(([u,r,l,,turn])=>[u,r+.03,l,.97,turn]),.018,.009)
       if(twist>=.2){
          const tail=pt(1.157,rise+.26,.245)
          tint('bronze')
          beam(tail,pt(1.157,rise+.324,.246),.068,.047,9)
          tint('ropeIron')
          beam(tail,pt(1.221,rise+.079,.227),.038,.033,8)
       }
    }
    cramp(.614,-.938,.098,.323,.027)
    cramp(1.144,-.156,.116,.391,.054)
    cramp(1.418,.722,.106,.299,.386)
    tint('stone')
    run(.055,7.39,11.963,12.18,depth+.103,-.339)
    run(.09,6.561,12.192,12.569,depth+.241,-.181)
    run(L-.73,L,12.09,12.518,depth+.236,.083)
    // Spring of the other vault. Three short arcs have slipped against the
    // turret. The broken tip of the outer ashlar still carries a bent tie.
    const vm=(a,r)=>[8.767+r*cos(a),6.133+(r+.057)*sin(a)]
    for(let i=0;i<3;i++){
       const p= .957+i*.117,e=p+.113
       const dp=[-.355,-.045,.226,.409,.483][i]
       const rad=i===2?4.216:4.09
       const left=[vm(p,rad),vm(p,5.134),vm(e,5.143),vm(e,rad+.019)].map(([u,h],k)=>[u+(k>1?.034:-.018),h+dp])
       tint(i===2?'slab':'pier')
       if(i===0)ashlar(left,.633,-1.214,.056,.048)
       else{
          const [a,b,c,e]=left,shift=i===2?.37:.17
          const joint=m=>[
             [lerp(a[0],e[0],.689)-m,lerp(a[1],e[1],.789)+m*.13],
             [lerp(b[0],c[0],.644)+m,lerp(b[1],c[1],.42)-m*.13]]
          const [j,k]=joint(-shift*.337)
          const [l,n]=joint(shift*.253)
          ashlar([a,b,k,j],.647,.021-shift,.054,.064)
          ashlar([j,k,[c[0]+.026,c[1]-.195],[e[0]+.167,e[1]+.112]],.589,-.166-shift,.047,.11)
          tint('stone')
          ashlar([a,b,c,[e[0]-.094,e[1]+.138],[l[0]-.283,l[1]-.018]],.124-shift,-.524-shift,.064,.085)
          tint('flint')
          ashlar([l,n,[c[0]+.074,c[1]-.038],[e[0]-.123,e[1]+.149],[e[0]-.271,e[1]+.136]],-.382-shift,-1.222,.028,.127)
          ashlar([a,b,n,l],-.437-shift,-1.142,.036,.133)
       }
    }
    // The fill broke along an old line of weakness. Stagger its inner
    // and outer edges in both directions. Only the rear, sheltered stones
    // carry the flagging. Bedding is visible between the displaced fragments.
    tint('wall')
    ashlar([[9.864,11.382],[10.327,10.937],[10.563,11.011],[11.474,10.423],[13.197,9.638],[14.81,9.267],[14.51,10.584],[13.641,11.651],[11.668,11.908],[10.967,11.796],[10.086,11.611]],.024,-1.152,.051,.127)
    tint('slab')
    ashlar([[10.179,11.593],[10.503,10.966],[11.357,10.759],[12.501,10.106],[13.9,9.663],[14.027,10.578],[13.321,11.248],[11.63,11.647],[10.837,11.861]],.849,-.144,.061,.149)
    tint('stone')
    ashlar([[11.544,11.109],[11.941,10.482],[12.519,10.33],[13.661,9.387],[14.079,9.62],[13.534,10.912],[12.397,11.841],[11.738,11.562]],1.322,.638,.066,.157)
    ashlar([[11.99,11.361],[12.772,11.042],[14.817,10.726],[14.907,12.338],[12.366,12.33]],depth+.041,-depth+.146,.061,.087)
    ashlar([[13.131,11.922],[14.44,11.823],[14.746,12.556],[12.144,12.48],[11.984,12.288]],depth+.257,-depth-.095,.038,.091)
    const splinter=(material,verts,h,du=0,dz=0)=>{
       tint(material)
       const x=verts.reduce((s,p)=>s+p[0],0)/verts.length
       const z=verts.reduce((s,p)=>s+p[2],0)/verts.length
       const loop=(drop,scale,u,d)=>verts.map(([a,b,c],j)=>{
          const k=.014*sin(j*7.07+x+drop)
          return face(x+(a-x)*scale+u+k,b-drop+k*.66,z+(c-z)*scale+d+k*.43)
       })
       rock([loop(0,.926,0,0),loop(.045,1.,0,0),loop(h*.72,1.,du*.59,dz*.56),loop(h,.913,du,dz)])
    }
    splinter('pier',[[9.814,11.574,.047],[10.227,11.748,.212],[10.953,11.982,.081],[11.307,11.979,-.284],[10.596,11.729,-1.149],[9.992,11.537,-.835],[9.753,11.486,-.431]],.387,.187,.069)
    splinter('stone',[[10.707,11.816,.846],[10.941,11.932,1.069],[11.454,11.982,.931],[12.315,12.091,-.106],[11.485,12.09,-.489],[10.658,11.899,.114]],.489,.05,-.122)
    splinter('slab',[[10.779,11.944,-.671],[11.264,12.141,-.213],[12.457,12.321,.043],[12.777,12.41,-.454],[12.106,12.296,-1.314],[11.51,12.244,-1.391],[10.666,11.889,-1.143]],.513,.057,.127)
    splinter('pier',[[10.551,11.932,-.497],[10.613,12.096,-.283],[10.991,12.201,.027],[11.489,12.288,-.271],[11.011,12.117,-.577],[10.62,11.983,-.677]],.256,.117,-.117)
    splinter('slab',[[11.425,12.244,.839],[12.067,12.403,1.193],[12.407,12.444,.927],[12.629,12.451,.42],[11.976,12.268,.16],[11.152,12.024,.399]],.654,.143,-.165)
    splinter('stone',[[11.739,12.371,.031],[12.517,12.49,.415],[13.167,12.522,.091],[13.162,12.498,-.387],[12.478,12.504,-.762],[11.683,12.353,-.377]],.429,.089,.041)
    splinter('stone',[[10.969,12.23,-.597],[11.341,12.398,-.292],[12.16,12.49,-.697],[11.932,12.448,-1.204],[11.673,12.42,-1.367],[11.23,12.308,-1.127]],.334,.171,.118)
    splinter('flint',[[10.301,11.702,.763],[10.493,11.83,.904],[10.791,11.942,.887],[10.643,11.814,.417],[10.416,11.707,.326]],.291,.208,-.162)
    splinter('flint',[[9.863,11.629,-.397],[10.261,11.79,-.013],[10.556,11.896,-.217],[10.402,11.919,-.516],[10.106,11.752,-.722]],.193,.102,.037)
    // The exposed core is laid across the dressed stone. Fragments of
    // bedding, broad courses and thin shale break on different planes.
    // Each shoulder remains embedded in the masonry above.
    splinter('slab',[[7.622,10.426,-.982],[8.128,10.644,-1.11],[8.277,10.659,-.981],
       [8.38,10.732,-.636],[8.253,10.646,-.502],[7.911,10.468,-.568],[7.62,10.38,-.683]],.371,.092,.026)
    splinter('flint',[[7.896,10.38,-.781],[8.214,10.556,-.876],[8.381,10.536,-.753],
       [8.279,10.538,-.477],[8.107,10.401,-.287],[7.912,10.317,-.39]],.31,.021,-.057)
    splinter('pier',[[7.875,10.493,-.416],[8.376,10.642,-.528],[8.473,10.674,-.411],
       [8.339,10.622,-.246],[8.117,10.486,.083],[7.937,10.461,.037]],.319,.087,.049)
    splinter('umber',[[7.941,10.266,-.306],[8.106,10.331,-.42],[8.266,10.457,-.33],
       [8.197,10.268,-.107],[7.907,10.273,-.117]],.204,-.027,.026)
    splinter('kelpStone',[[7.791,10.38,.108],[8.15,10.624,-.143],[8.343,10.681,-.011],
       [8.304,10.563,.106],[8.063,10.446,.33],[7.899,10.344,.281]],.293,-.059,.012)
    splinter('flint',[[7.969,10.537,.244],[8.257,10.676,.142],[8.458,10.772,.497],
       [8.32,10.756,.724],[7.973,10.619,.702]],.453,.018,-.051)
    splinter('stone',[[8.067,10.504,.413],[8.279,10.46,.384],[8.387,10.493,.509],
       [8.258,10.456,.681],[8.174,10.461,.657]],.289,.048,-.092)
    // Half of the old bearing is still visible on the opposite face.
    splinter('flint',[[10.006,10.23,-.707],[10.053,10.36,-.897],[10.35,10.428,-.829],
       [10.396,10.292,-.541],[10.206,10.142,-.529]],.231,-.045,-.019)
    splinter('umber',[[9.979,10.245,-.572],[10.18,10.256,-.59],[10.353,10.242,-.333],
       [10.326,10.197,-.224],[10.056,10.208,-.326]],.233,.035,-.052)
    splinter('slab',[[10.106,10.116,-.405],[10.269,10.057,-.507],[10.588,10.078,-.424],
       [10.432,9.994,-.112],[10.279,10.033,-.076],[10.094,10.206,-.161]],.293,.094,-.044)
    splinter('flint',[[10.366,9.863,-.486],[10.634,9.861,-.618],[10.925,9.794,-.305],
       [10.786,9.839,-.223],[10.515,9.921,-.126]],.171,.029,.061)
    splinter('stone',[[10.356,10.146,.532],[10.55,10.467,.252],[10.762,10.341,.531],
       [10.751,10.282,.644],[10.565,10.253,.721]],.293,-.041,.035)
    // A fallen keystone is caught in the shear plane. Its dovetail is
    // still driven into the lintel. Taper the return along the lower joint.
    for(let [p,q,w] of [
        [[11.769,11.983,1.087],[11.969,11.951,1.394],.054],
        [[11.969,11.951,1.394],[12.437,12.106,1.394],.045],
        [[12.437,12.106,1.394],[12.507,12.089,1.214],.046]]){
        tint('patina');beam(face(...p),face(...q),w,w*.99,6)
    }
    tint('flint')
    ashlar([[11.111,3.343],[12.151,3.684],[13.007,4.443],[13.767,6.042],[13.128,5.823],[12.273,5.151],[11.339,4.782]],1.198,-1.203,.107,.147)
    tint('stone')
    ashlar([[11.264,3.905],[12.448,4.934],[12.774,5.825],[12.096,5.473],[11.82,5.712],[11.044,5.177],[10.827,4.148]],1.075,-.231,.071,.103)
    ashlar([[10.621,3.451],[11.434,3.831],[11.946,4.44],[11.363,4.258],[11.191,4.419],[10.357,3.72]],1.632,.779,.051,.126)
    tint('wall')
    ashlar([[11.603,4.156],[12.817,4.642],[13.293,5.564],[12.928,6.417],[12.368,6.537]],-.414,-1.241,.079,.144)
    ashlar([[12.835,6.259],[13.208,5.8],[14.222,6.006],[13.607,7.812],[13.25,7.687],[12.861,7.031]],1.306,-.863,.059,.083)
    for(let [u,Y,d,s] of [[11.217,4.457,1.017,.738],[12.237,11.835,.089,.719],[10.771,11.846,-.661,.326],[13.497,7.227,.379,.516],[12.615,6.094,-.367,.438]]){
       for(let i=0;i<23;i++){
          const w=R(.152,.534)*s
          tint(i%7?'slab':'flint')
          debris(u+R(-.301,.277)*s,Y+R(-.479,.342)*s,d+R(-.713,.596)*s,w,R(.298,.721)*w,w*R(.42,1.379),R(-2.891,2.81))
       }
    }
    colony(12.709,12.306,.084,1.271,15)
    colony(11.701,12.182,.221,.526,7)
    colony(12.403,6.038,-.324,.477,7)
    rope([[14.081,12.483,-.637],[13.11,12.633,-.538],[12.101,12.357,.126],[11.827,12.344,.935],[11.427,11.776,1.141],[11.203,10.81,1.238],[11.114,9.988,1.122],[11.109,9.011,1.079],[10.973,8.504,1.047]], [.197,.209,.189,.173,.151,.135,.084,.057,.012],3)
    rope([[13.381,12.449,.774],[12.685,12.256,1.491],[12.711,11.638,1.438],[13.211,10.972,1.356],[13.639,10.71,1.341],[13.763,9.184,1.218],[13.628,7.942,1.236],[13.772,7.136,1.181]], [.171,.147,.139,.136,.095,.077,.046,.017],2)

    // The remaining rail steps down across the torn arch. Its long broken
    // end is exposed in plan as well as from beneath.
    for(let j=0;j<6;j++){
       let u=.43+j*.849
       const drop=.129-.017*j*j
       const patina=j>=4?.123:.043
       ashlar([[u,12.15+drop],[u+.85,12.17+drop],[u+.737,12.903+drop-(j===5?.34:.041)],[u+.031,12.933+drop]],1.008,.483,.047,patina)
       if(j<4)ashlar([[u,12.765+drop],[u+.878,12.764+drop],[u+.85,13.026+drop],[u,13.066+drop]],1.103,.39,.033,.044)
    }
    const lip1=[[6.097,11.303],[7.416,10.899],[8.124,10.549],[8.474,10.72],[7.988,11.361],[7.81,11.651],[7.07,11.733]]
    ashlar(lip1,depth+.151,-.128,.07,.114)
    ashlar([[7.166,10.985],[7.769,10.48],[8.263,10.288],[8.002,10.84],[7.648,11.171]],.38,-depth-.028,.034,.241)
    ashlar([[5.757,11.458],[7.516,11.19],[7.061,11.729],[6.868,12.346],[5.661,12.376]],.144,-depth-.077,.067,.125)
    // The walkway at the spring has a split apron and the remains of one rail.
    // The exposed haunch is laid in courses which taper as the vault opens.
    const offset=6.118
    const bridge=(u,y,d)=>face(offset+d,y,u-r)
    const slices=[[40.91,8.87],[41.89,8.94],[42.28,9.601],[42.95,10.226],[43.42,10.742],[43.63,11.147],[44.04,11.389],[44.32,11.533]]
    for(let i=1;i<slices.length;i++){
       const [u,q]=slices[i-1],[z,p]=slices[i],right=i===slices.length-1?1.031:1.321
       const layer=(d,f)=>[bridge(u,q,d),bridge(z+f,p,d),bridge(z+f*.7,12.07,d),bridge(u,12.07,d)]
       rock([layer(-1.24,.069),layer(.04,.134),layer(right,-.182)])
       for(let s of [-1,1]){
          const outer=s*(s<0?1.339:right+.12)
          rock([outer,s*1.13].map(d=>[bridge(u+.008,q-.117,d),bridge(z-.014,p-.114,d),bridge(z-.014,p+.257,d),bridge(u+.008,q+.266,d)]))
       }
    }
    // On the break's outward edge the stones are missing triangular
    // corners and the last surviving tread pitches down into the breach.
    for(let k=0;k<4;k++){
       const x=offset-1.386+k*.718,close=[45.124,44.762,44.248,43.802][k]
       const edge=[.199,.273,.148,.058][k]
       for(let i=0;i<5;i++){
          const start=lerp(41.15,close,i/5),end=lerp(41.15,close,(i+1)/5)
          if(i===4){
             const a=start-r,b=end-r,Y=12.433-edge
             splinter(k%2?'slab':'stone',[[x,12.449,a-.046],[x-.026,Y+.057,b-.087],[x+.308,Y-.046,b+.167],[x+.537,Y-.011,b-.039],[x+.618,Y+.021,b-.227],[x+.681,12.453,a+.021]],.514,.071,-.139)
          }else{
             tint('stone')
             ashlar([[x,11.971],[x+.698,11.971],[x+.679,12.48],[x+.017,12.47]],end-r-.008,start-r,.052,.032)
          }
       }
    }
    tint('stone')
    for(let s of [-1,1])for(let j=0;j<(s===1?1:3);j++){
       const u=offset+s*1.326
       ashlar([[u-.11,12.421],[u+.11,12.421],[u+.151,12.819],[u-.113,12.819]],42.48+j*.955-r,41.55+j*.955-r,.041,j===3?.117:.025)
    }
    tint()
    // An intact narrow crossing survives against the right pier. Its
    // radial vault shares the upper bearing with the arch, then widens at
    // the curved inner wall. A lifted tread opens onto a missing rail.
    {
       const u0=13.609
       const deck=(r,h,z)=>face(u0+z-(47.861-r)*.231,h,r-48.3)
       function piece(corners,a,b,slack=0){
          const row=d=>corners.map(([u,Y])=>deck(u+R(-slack,slack),Y+R(-slack,slack)*.344,d))
          rock([row(min(a,b)),row(max(a,b))])
       }
       const floor=[[41.04,8.644],[41.75,8.923],[42.113,10.018],[42.547,10.732],
          [43.078,11.113],[43.733,11.336],[44.646,11.391],[45.481,11.239],[46.14,10.936],
          [46.731,10.513],[47.059,10.044],[47.847,9.914]]
       for(let k=1;k<floor.length;k++){
          const [x,y]=floor[k-1],[X,H]=floor[k]
          tint('wall')
          piece([[x,y],[X,H],[X,12.146],[x,12.146]],-.77,.77)
          for(const sign of [-1,1]){
             tint(k%3?'pier':'stone')
             piece([[x,y-.164],[X-.021,H-.157],[X-.024,H+.203],[x+.012,y+.176]],sign*.706,sign*.904,.016)
          }
       }
       for(let i=0;i<13;i++){
          const x=41.21+.489*i,h=12.494-.114*sin(i*.267)+R(-.023,.022)
          const w=i===6?.481:i===7?.755:.871
          tint(i===1||i===11?'pier':'stone')
          piece([[x,12.046],[x+.485,12.046],[x+.49,h-.201],[x,h-.184]],-w,.896,.027)
          if(i===6){
             tint('slab')
             piece([[x,12.224],[x+.356,12.079],[x+.487,12.196],[x+.127,12.427]],-.835,-.428,.049)
          }
          for(let q of [-1,1]){
             if(q<0&&i>2&&i<9||q>0&&i===10)continue
             // Keep the fracture's random sequence independent of the
             // replacement rail, which is set out with the paving.
             for(let k=0;k<16;k++)R()
          }
       }
       // Worn collar at the middle of the vault. A tongue of cracked
       // stone hangs beneath the weakened outer spring.
       for(let [x,y,depth] of [[43.746,11.24,.462],[41.031,9.261,2.321],[46.926,10.226,1.22]]){
          tint('stone')
          piece([[x-.17,y-.138],[x+.881,y-.079],[x+.921,y+.291],[x-.221,y+.316]],-1.01,1.01,.031)
          tint('slab')
          piece([[x+.041,y-.638*depth],[x+.489,y-.644*depth],[x+.735,y-.098],[x-.132,y+.036]],-.88,.88,.064)
          tint('pier')
          piece([[x+.121,y-.811*depth],[x+.371,y-.834*depth],[x+.596,y-.539*depth],[x+.014,y-.531*depth]],-.739,.729,.096)
       }
       tint('bark')
       for(let i=0;i<3;i++){
          const x=42.092+i*.206
          const strand=[[0,12.215,.387],[.137,12.528,-.18],[.301,12.447,-.891],[.175,11.738,-.908],[.041,10.441,-.739],[.278,9.731,-.653],[.563,8.527,-.701]]
          sweep(strand.map(([d,y,l],j)=>deck(x+d*.89,y-(j>3?i*.311:0),l-.079*cos(i*2.34+j*.84))),[.084,.119,.113,.086,.061,.041,.007].map(d=>d*(1-i*.241)),8,24,.14)
       }
       colony(12.721,12.487,-6.182,.582,9)
       colony(14.023,12.584,-1.728,.396,6)
       tint()
    }
    // Three displaced layers of roadbed have different fracture planes.
    // One heel of the vault survives across the rent, its lower stones
    // extending beyond the surviving paving.
    const nose=[
       [[7.88,11.503],[8.266,11.303],[8.09,10.71],[8.514,10.608],[7.792,10.289],[7.169,10.814]],
       [[7.786,11.595],[8.662,11.257],[8.393,10.843],[8.102,10.637],[7.59,10.479],[7.058,10.812]],
       [[7.208,11.329],[7.997,11.069],[8.117,10.878],[8.014,10.669],[7.718,10.442],[7.194,10.638]]
    ]
    rock(nose.map((points,i)=>points.map(([x,y],j)=>face(x-(i===0&&j<3?.119:0),y,[[-1.274,-1.131,-.791,-.632,-1.054,-1.39],[.164,.178,.49,.46,.667,.703],[1.333,1.272,1.216,1.178,1.323,1.42]][i][j]))))
    splinter('flint',[[7.537,11.271,-1.052],[7.672,11.418,-.792],[8.183,11.378,-.864],[8.107,11.306,-1.26],[7.846,11.201,-1.436]],.418,-.131,.071)
    splinter('slab',[[7.034,11.458,-.138],[7.524,11.469,.277],[7.927,11.378,.571],[8.15,11.461,.324],[8.029,11.608,-.131],[7.741,11.569,-.405]],.418,-.119,-.027)
    splinter('stone',[[7.066,11.826,.283],[7.559,11.697,.646],[7.769,11.68,.567],[7.871,11.573,.199],[7.547,11.726,-.131],[7.198,11.881,-.211]],.378,-.141,-.09)
    splinter('pier',[[6.237,12.426,1.061],[6.977,12.183,1.142],[7.104,12.154,.841],[6.823,12.291,.534],[6.116,12.48,.201],[5.997,12.411,.876]],.478,-.018,.028)
    splinter('stone',[[6.101,12.398,.884],[6.576,12.448,.668],[6.713,12.39,.163],[6.482,12.417,-.113],[6.146,12.488,-.231],[5.713,12.516,.071]],.231,-.078,-.088)
    splinter('flint',[[6.957,11.82,-.616],[7.394,11.809,-.566],[7.806,11.434,-1.21],[7.372,11.532,-1.382],[6.932,11.858,-1.149]],.362,-.107,.079)
    tint('stone')
    for(let i=0;i<22;i++){
       const w=R(.061,.327),d=R(-.06,.193)
       debris(R(5.94,7.268),11.684+R(-.165,.15),1.09+d,w,.82*w,1.28*w)
    }
    // Across the collapsed span the old seam emerges on the
    // exposed underside. The thickest root still hugs a joint.
    grow([[5.218,12.151,-4.717,.183],[5.386,12.432,-4.319,.186],[5.692,12.51,-4.115,.174],
       [5.837,12.391,-3.824,.147],[5.766,12.146,-3.691,.119],[5.172,11.811,-3.497,.115],
       [5.022,11.614,-3.524,.101],[5.113,11.196,-3.611,.092],[5.366,10.867,-3.757,.079],
       [5.383,10.541,-3.618,.065],[5.258,10.041,-3.561,.056],[5.039,9.65,-3.752,.042],
       [4.994,9.381,-3.744,.034],[5.036,8.791,-3.877,.014],[5.009,8.539,-3.934,.005]])
    grow([[5.692,12.51,-4.115,.086],[6.208,12.491,-3.964,.118],[6.466,12.239,-3.657,.117],
       [6.607,11.961,-3.574,.124],[6.981,11.778,-3.66,.091],[7.224,11.418,-3.723,.083],
       [7.06,11.043,-3.777,.085],[6.771,10.917,-3.916,.06],[6.446,10.59,-3.827,.05],
       [6.392,10.139,-3.984,.028],[6.461,9.503,-3.896,.022],[6.382,9.119,-3.853,.007]])
    grow([[5.766,12.146,-3.691,.057],[5.986,11.948,-3.603,.069],[6.133,11.562,-3.756,.073],
       [6.117,11.299,-3.793,.047],[5.911,10.973,-3.801,.036],[6.051,10.484,-3.841,.018],[5.974,10.123,-3.82,.005]])
    grow([[5.366,10.867,-3.757,.032],[5.591,10.621,-3.617,.031],[5.629,10.264,-3.47,.031],
       [5.512,9.917,-3.49,.022],[5.459,9.742,-3.464,.016],[5.477,9.361,-3.59,.004]])
    grow([[7.224,11.418,-3.723,.021],[7.386,11.162,-3.789,.044],[7.186,10.714,-3.915,.042],
       [7.265,10.393,-4.064,.029],[7.369,10.063,-3.984,.026],[7.332,9.829,-3.946,.004]])
    colony(5.661,12.421,-3.995,.552,8)
    colony(6.734,11.876,-3.701,.394,5)
    for(let i=0;i<39;i++){
       const w=R(.079,.437)
       debris(R(3.831,4.221),2.385+w*.318,R(-.61,.985),w,.58*w,w*1.29)
    }
    for(const [x,q,d,s] of [[4.154,3.277,.26,.44],[4.821,3.266,.19,.512],[10.18,3.99,.572,.367],[5.196,12.32,.29,.529],[11.78,5.157,.877,.467]]){
       for(let k=0;k<7;k++)debris(x+R(-s*.69,s*.69),q,d+R(-.39,.281),s*R(.35,1.045),s*R(.22,.65),s*.81)
       colony(x,q,d,.434,7)
    }
    // A cloud-lit rent in the lower apron exposes the depth of the bridge.
    for(let i=0;i<134;i++){
       const u=R(3.111,13.27),d=R(-8.916,-.89)
       if(u>3.842&&u<11.216&&d> -6.977&&d< -1.751)continue
       const w=R(.048,.582)**1.46*(i<15?1.43:1.)
       const k=R(.39,.73)
       // The loose stones follow the remaining edge of the floor.
       let z=d
       if(u>3.22&&u<13.57&&z> -7.681&&z< -1.526)z=z< -4.21?min(-7.608,-7.59-.74*w):-1.539+.327*w
       if(u>12.919)z=min(z,-7.76-.705*w)
       if(u>3.432&&u<11.817&&z>-7.681)z=-7.863-.77*w
       debris(u,1.264+k*w*.42,z,w,k*w,w*R(.77,1.68),R(0,PI))
    }
    for(let [u,q,d,h,w] of [[7.75,1.29,-7.879,.43,.926],[2.491,1.27,-3.29,.439,.704],[15.537,1.277,-7.046,.493,.645],[17.346,1.25,-7.18,.53,.478]]){
       for(let i=0;i<11;i++)debris(u+R(-w,w),q+R(0,h*.407),d+R(-.67,.67),w*R(.22,.66),h*R(.38,.89),w*R(.19,.73),R(0,PI))
       colony(u,q,d,.658,7)
    }
    for(let i=0;i<22;i++){
       const u=R(4.096,6.842),w=R(.081,.361)
       debris(u,12.309,R(-.61,.123),w,w*.44,w*1.2)
    }
    colony(6.527,12.193,-.248,.776,12)
    colony(1.54,12.394,.53,1.49,15)
    colony(5.61,12.446,-4.938,.767,12)
    colony(3.942,2.397,.583,.57,6)
    rope([[1.21,12.38,-1.03],[1.66,12.62,.15],[2.39,12.56,1.16],[2.47,12.194,1.63],[2.23,11.46,1.466],[2.84,10.58,1.412],[3.61,10.21,1.389],[3.91,9.18,1.44],[3.46,8.41,1.596],[3.67,7.14,1.69],[4.41,6.29,1.688],[4.25,4.77,1.343],[4.76,3.505,1.16]], [.31,.317,.304,.287,.268,.234,.211,.168,.151,.127,.111,.06,.008],5)
    colony(2.78,11.734,1.18,.815,9)
    colony(3.65,10.46,1.21,.612,7)
    colony(3.835,6.59,1.531,.408,6)
    colony(14.366,8.61,1.06,.571,8)
    colony(11.884,5.338,.821,.405,4)
    rope([[2.54,12.29,1.51],[3.619,11.71,1.061],[3.901,10.661,.61],[4.28,10.344,1.305],[4.888,10.16,1.481],[5.18,9.39,1.532],[4.901,8.722,1.424],[5.331,7.106,1.293]], [.21,.177,.16,.12,.091,.07,.041,.003])
    // At the lower end of the broken viaduct only the exposed pavement
    // survives. A curve of paving continues past two fallen column drums.
    // Keep the daylight gap clear: all heavy pieces are inside R = 41.4.
    const severed=(radius,theta,h=0)=>polar(radius,theta*D,1.25+h)
    function drum(p,angle,len,w,base){
       const unit=polar(1,angle*D,0),right=polar(1,angle*D+PI/2,0)
       const levels=base?[[0,1.34],[.125,1.34],[.17,1.12],[.23,1.08],[.249,1.25],[.36,1.27],[.458,1.056],[.517,1.01],[len,.965]]:
           [[0,1],[.089,1.036],[.122,1.029],[.17,.99],[len,.951]]
       const rise=base?.926:.891
       const point=(d,r,a)=>p.clone().addScaledVector(unit,d)
            .addScaledVector(right,w*r*sin(a)).add(v(0,w*(rise+cos(a)*r)-d*(base?.064:.012),0))
       const profiles=levels.map(([d,scale],i)=>Array.from({length:24},(_,j)=>{
          const phi=j*PI/12,cut=i===levels.length-1
          const l=cut?d+w*(.19*sin(phi*3.5)+.147*cos(phi*2.3)+R(-.135,.121)):d
          const rib=j%3===0?.934:1.
          return point(l,scale*(i>0&&i<levels.length-1?rib:1.),phi)
       }))
       tint(base?'stone':'slab');rock(profiles)
       if(base){
          tint('bronze')
          beam(point(.237,0,0),point(.321,0,0),w*1.278,w*1.329,24)
          tint('patina')
          beam(point(.07,0,0),point(.124,0,0),w*1.367,w*1.372,24)
       }
    }
    // Narrow flagstones, ovolo drains and exposed bronze ties mark the
    // old outer walk. Missing courses are staggered at each broken end.
    for(const side of [-1,1]){
       const rail=34.877+side*1.41
       for(let i=0;i<19;i++){
          const a=-54.17+1.413*i+R(-.102,.087),b=a+R(1.277,1.413)
          if(i===5&&side===1||i===11||i===14&&side===-1)continue
          tint('dockStone')
          arc(rail,.267,a*D,b*D,1.197,1.298+R(-.02,.014),3)
          tint(i%5?'moorRail':'patina')
          arc(rail-side*.187,.059,a*D,b*D,1.232,1.291,3)
       }
    }
    for(let j=0;j<3;j++){
       for(let i=0;i<22;i++){
          const a=-53.13+i*1.189+j*.336
          if(a<-48&&R()<.59||R()<.138)continue
          tint(R()>.23?'dockSlate':'dockStone')
          arc(34.877+(j-1)*.749,.733,a*D,(a+1.16)*D,1.197,R(1.264,1.273),2)
       }
    }
    drum(severed(37.56,-37.09),29.771,2.879,.53,true)
    drum(severed(37.164,-31.82),68.27,1.419,.491,false)
    drum(severed(39.736,-46.669),25.167,1.234,.386,false)
    drum(severed(39.428,-44.162),-9.644,.967,.357,false)
    // Detached wedges have broad bearing faces, with mineral seams and
    // intermittent cushions of wild growth catching the skylight.
    const debrisLine=[[37.638,-39.49,.866],[40.27,-43.74,1.439],[37.98,-33.203,.903],[38.147,-45.27,.649],
       [37.28,-47.46,1.12],[39.68,-36.136,1.208],[35.78,-41.61,.477],[36.43,-32.54,.797],
       [40.792,-39.552,.708],[42.871,-50.969,.821],[37.446,-42.43,.736],[36.557,-38.262,.68]]
    for(let [rad,a,s] of debrisLine){
       const u=(a*D-A)*r,d=rad-r
       tint('lawn')
       oval(face(u,1.231,d),1.07*s,.191*s,.759*s,a*D,1)
       for(let k=0;k<32;k++){
          const az=R(-PI,PI),reach=Math.sqrt(R())*s*1.472
          const w=s*(k<3?R(.327,.718):R(.053,.341)**1.181)
          const h=w*R(.341,.731),t=u+sin(az)*reach,z=d+cos(az)*reach*.543
          tint(k%7===2?'dockStone':k%9<3?'pier':'stone')
          debris(t,1.256+h*.396,z,w,h,w*R(.659,1.47),R(-PI,PI))
       }
       colony(u,1.317,d,.751*s,6)
       colony(u+s*.61,1.258,d-.033,s*.491,5)
    }
    // Dark mineral pockets, loose small pieces and new growth collect
    // in the crevices. Leave the tilted planes exposed between colonies.
    const shelves=[
       [10.266,11.722,-.36,.258,.37],[10.823,12.067,-.163,.171,.295],
       [11.362,12.271,-.827,.268,.358],[11.927,12.227,.367,.291,.579],
       [10.781,11.879,.834,.149,.197],[5.679,12.312,-3.749,.17,.309],
       [4.992,12.289,-3.327,.293,.318],[7.321,11.522,1.092,.178,.259],
       [6.677,12.122,.371,.19,.355],[7.374,11.489,-.239,.13,.277],
       [13.061,10.594,1.186,.176,.211],[11.979,11.247,1.169,.228,.257]]
    for(let [x,H,z,k,w] of shelves){
       for(let i=0;i<16;i++){
          const j=R(.056,.473)**1.381*w
          const dx=R(-.81,.877)*w
          tint(i%4===2?'flint':i%4===0?'slab':'pier')
          debris(x+dx,H+k*dx+j*R(-.144,.312)-w*.133,z+R(-.464,.351)*w,j,j*R(.42,.737),j*R(.687,1.224),R(0,PI))
       }
    }
    colony(10.796,11.814,-1.117,.467,8)
    colony(10.674,11.894,.377,.332,6)
    colony(11.551,12.296,-.651,.392,6)
    colony(11.768,11.885,.897,.451,5)
    colony(4.957,12.226,-3.38,.453,11)
    colony(7.65,11.266,1.023,.321,6)
    colony(5.321,12.594,.572,.441,7)
    colony(4.043,12.643,.197,.51,6)
    colony(13.799,10.263,1.263,.579,8)
    tint()
    // The descending root fans out where its last support has given way.
    tint('bark')
    for(let j of [0,1,2]){
       const points=[[39.103,-40.91,9.11],[39.22,-40.97,7.54],[39.35,-41.328,6.211],[39.528,-41.8,4.3],
          [39.431,-42.63,2.133],[39.318,-43.821,.561],[38.543,-43.87,.383],[37.686,-42.261,.177],[36.87,-41.91,.054]]
       sweep(points.map(([radius,az,q],i)=>severed(radius+.201*j*cos(i),az+sin(i*1.18)*.418*j,q)),
          [.203,.187,.157,.148,.115,.113,.094,.056,.011].map(w=>w*(1.-j*.27)),9,30,.115)
    }
    // A narrow winding watercourse hangs one storey below the stair.
    // Its blind end returns into the wall. The last coping and the belly
    // of the channel broke in different places, exposing both soffits.
    const grain=rng(139189)
    for(const [foot,s,d,top] of [[2.117,1,-2.775,7.091],[13.356,-1,-2.311,6.938]]){
       const east=s<0,skew=east?-.031:-.046
       const stone=(color,pts,w,bevel=.019,j=.016,h=0)=>{
          const row=pts.map(([u,q])=>[foot+s*u,top+q+skew*u])
          if(east)row.reverse()
          tint(color)
          ashlar(row,d+w+h,d-w+h,bevel,j,grain)
       }
       const course=(c,x,b,y,t,w,bevel=.019,h=0)=>stone(c,[[x,y],[b,y],[b,t],[x,t]],w,bevel,.014,h)
       // Keep a throughway behind the landing. The corbels widen into
       // the remaining wall and converge under the base of the conduit.
       const base=face(foot,0,d)
       tint('pier')
       const heel=east?[[0,2.85],[.18,2.92],[.254,3.092],[.464,3.287],[.5,3.54]]:
          [[0,1.193],[.773,1.193],[.719,1.467],[.553,1.62],[.52,2.09]]
       lathe(base,[...heel,
         [.497,top-3.156],[.625,top-3.079],[.63,top-2.817],[.741,top-2.746],
         [.745,top-2.507],[.689,top-2.409],[.648,top-.521],[0,top-.43]],19)
       tint('stone')
       if(!east)lathe(base,[[.649,1.527],[.639,1.584],[.562,1.637],[.543,1.737],[.471,1.769]],19)
       for(let j=0;j<5;j++){
          const y=-3.519+.474*j
          course(j%3?'wall':'slab',-.383-j*.091,.393+j*.083,y,y+.488,.381+j*.169,.026,.191+j*.088)
       }
       course('wall',-.806,.725,-1.404,-.091,1.091,.031,.786)
       course('stone',-.987,.928,-.241,-.006,1.164,.022,.746)
       const H=east?2.061:2.551,reach=east?2.622:4.874
       const point=(a,m)=>[H+.547-(H+m)*cos(a),-2.691+(1.949+m)*sin(a)]
       const t=east?.974:1.981,N=east?6:12
       for(let j=0;j<N;j++){
          const a=t*j/N,b=t*(j+1)/N-.006
          const e=point(a,.012),f=point(b,.018)
          stone('wall',[e,f,[f[0],-.234],[e[0]-.036,-.218]],.334,.014)
          for(const k of [-1,1]){
            stone(j%4===1?'slab':'stone',[point(a,.259),point(a,-.062),point(b,-.06),point(b,.243)],
               .156,.012,.021,k*.287)
          }
       }
       const tip=point(t,0)[0]
       stone('pier',[[tip-.224,-.628],[tip+.119,-.826],[tip+.627,-.627],
          [tip+.421,-.512],[reach+.053,-.334],[reach-.229,-.198],[tip-.286,-.237]],.349,.037,.079)
       const M=east?7:11
       for(let j=0;j<M;j++){
          const x=lerp(-.968,reach,j/M),y=lerp(-.968,reach,(j+1)/M)
          const sun=grain()
          if(j<M-1){
             course(sun<.315?'slab':'pier',x,y,-.36,-.023,.466)
             course(sun>.618?'limeFlag':'silverFlag',x+.002,y,-.082,.017,.499,.012)
          }else{
             stone('brine',[[x,-.342],[y-.091,-.326],[y+.042,-.129],[y-.101,.011],[x,.014]],.487,.024,.084)
          }
          for(const k of [-1,1]){
             if(j>=M-(k===1?3:2)||k<0&&j===3)continue
             const u=grain(.115,.198)
             course(j===1?'wall':'slab',x+.004,y-.003,-.071,u,.089,.014,k*.417)
             if(j<M-4)course('stone',x+.006,y-.003,u-.021,u+.058,.099,.008,k*.417)
          }
       }
       const edge=foot+s*(reach-.84),q=top+(reach-.84)*skew
       colony(foot+.31,top+.037,d+.24,.672,11)
       if(!east){
          colony(edge,q+.047,d-.313,.489,9)
          grow([[edge-.862,q-.018,d+.133,.047],[edge-.388,q+.056,d+.316,.094],
             [edge-.076,q+.105,d+.592,.082],[edge+.092,q-.373,d+.525,.075],
             [edge+.272,q-.869,d+.457,.069],[edge+.064,q-1.506,d+.541,.041],
             [edge-.043,q-1.959,d+.61,.03],[edge-.141,q-2.629,d+.491,.006]])
       }
    }
    // Offset scars below the two broken foundations expose the wedge
    // blocks of the corner. Keep the centre completely open to the sky.
    for(const [u,s,Y] of [[3.148,1,0],[12.427,-1,.096]]){
       for(let k=0;k<5;k++){
          const a=grain(-.104,.141),y=Y+k*.327
          const x=u+(a+.337*k)*s
          const row=[[x-1.223*s,y],[x+grain(.21,.647)*s,y+.039],
             [x+.741*s,y+.208],[x+.592*s,y+.317],[x-.846*s,y+.39]]
          if(s<0)row.reverse()
          tint(k===3?'flint':k%2?'wall':'slab')
          ashlar(row,1.429,-1.469,.047,.079,grain)
       }
    }
    tint()
 }else{
    // A split travels through the projecting edge, with the backing
    // stones still spanning the opening on the courtyard side.
    tint('stone')
    run(-.561,.814,12.097,12.474,depth+.127,-.073)
    run(.58,1.331,11.076,11.381,depth+.096,-.147)
    run(5.041,L,11.853,12.168,depth+.143,.119)
    run(5.332,L,12.186,12.565,depth+.214,.064)
    ashlar([[.271,12.034],[1.516,11.688],[1.724,11.837],[1.466,12.316],[.611,12.53],[.182,12.417]],1.417,.03,.062,.072)
    ashlar([[1.269,12.109],[1.948,11.583],[2.34,11.444],[2.16,11.878],[1.841,12.287],[1.683,12.302]],1.323,.348,.046,.084)
    tint('slab')
    ashlar([[1.213,12.197],[2.053,11.557],[2.866,11.893],[3.57,12.477],[2.533,12.521],[1.477,12.416]],.339,-1.219,.044,.117)
    ashlar([[3.166,11.949],[4.077,11.767],[4.289,12.369],[3.29,12.434]],.932,-1.36,.058,.048)
    tint('stone')
    ashlar([[3.111,11.686],[3.941,11.411],[4.247,11.552],[4.146,12.103],[3.579,12.032]],1.261,.277,.049,.071)
    ashlar([[4.008,11.906],[5.283,12.14],[5.419,12.552],[4.244,12.418],[3.966,12.239]],1.413,.669,.058,.038)
    ashlar([[3.474,12.116],[4.337,12.33],[4.192,12.621],[3.628,12.492]],1.254,-.197,.041,.047)
    tint('flint')
    ashlar([[2.522,11.623],[2.929,11.446],[3.218,11.672],[3.641,12.144],[3.538,12.458],[2.81,12.228]],.696,-.277,.053,.043)
    // The collar stone leans into the breach. Its front corners and
    // bedding have separated, leaving the dark core in view.
    const collar=[
      [[3.121,11.214],[3.427,11.287],[3.897,11.764],[3.876,11.987],[3.338,11.601]],
      [[1.564,11.336],[1.884,10.929],[2.17,11.103],[2.391,11.446],[1.995,11.801]],
      [[.423,10.339],[.617,10.311],[1.103,10.778],[1.491,11.664],[.748,11.311]]]
    for(const [i,outline] of collar.entries()){
       tint(i===1?'pier':'stone')
       ashlar(outline,[.483,.787,1.352][i],[-.696,-.51,.914][i],.062,.112)
    }
    for(let [i,u] of [4.22,5.197,6.334].entries()){
       const q=[11.414,11.095,11.511][i]
       ashlar([[u-.182,q+.227],[u+.036,q],[u+.284,q+.176],[u+.333,12.056],[u-.168,12.018]],1.402,.882,.036,.045)
    }
    // Small angular chips sit in strata, chiefly below the two overhangs.
    for(const [x,q,z,size] of [[.78,12.502,1.04,.329],[1.38,12.437,.634,.197],[1.966,11.934,1.032,.219],[2.736,12.392,.391,.373],[3.123,12.294,.654,.214],[3.761,12.496,1.011,.382],[4.294,12.429,1.348,.186],[3.873,11.522,1.123,.177]]){
       for(let i=0;i<11;i++){
          const w=R(.078,.412)*size
          const d=R(-1.,1.)
          tint(i%4===0?'slab':i%2?'stone':'flint')
          debris(x+d*size*.742,q+w*R(.029,.345)-size*.124,z+R(-.693,.636)*size,w,w*R(.44,.784),w*R(.57,1.169),R(0,PI))
       }
    }
    tint()
    // Facing stones have spalled off the core, leaving one large torn
    // diagonal instead of a staircase of courses and a ring of loose rocks.
    tint('stone')
    ashlar([[.566,8.867],[1.989,8.266],[2.297,8.756],[1.969,9.106],[1.114,9.628],[.847,9.382]],depth+.166,depth-.64,.039,.074)
    ashlar([[1.78,7.461],[2.466,7.281],[3.161,7.642],[2.296,8.228],[1.421,8.649]],depth+.096,depth-.529,.045,.089)
    tint('slab')
    ashlar([[1.021,9.672],[1.881,10.233],[2.031,10.904],[2.436,11.254],[1.537,11.85],[1.136,10.761],[.561,10.222]],.496,-.692,.067,.117)
    tint('wall')
    ashlar([[.769,9.749],[1.293,10.107],[1.944,11.261],[1.543,11.764],[.847,11.376],[.435,10.103]],1.236,.469,.031,.062)
    tint('stone')
    ashlar([[5.108,6.336],[6.108,6.223],[5.971,6.928],[5.563,7.038],[5.161,6.87]],depth+.138,.603,.022,.027)
    ashlar([[5.581,9.463],[6.817,9.074],[6.944,9.938],[6.221,10.114],[5.779,10.228],[5.389,10.107]],depth+.239,.711,.089,.106)
    tint('slab')
    ashlar([[3.459,11.463],[4.687,10.451],[5.494,10.351],[5.674,10.969],[4.319,11.307]],.397,-1.281,.042,.087)
    // Dropped corner, three smaller fracture fans and an exposed plug.
    tint('stone')
    ashlar([[4.477,10.906],[4.121,10.569],[4.44,10.18],[5.148,9.757],[5.713,10.382],[5.082,10.737],[5.119,11.077],[4.678,11.137]],depth+.097,.217,.048,.079)
    tint('flint')
    for(let [u,q,d,diam] of [[2.682,7.822,.96,.492],[3.759,6.768,1.141,.377],[5.585,9.68,1.176,.482],[6.334,8.41,-.359,.347],[1.609,10.623,.116,.406],[4.649,6.284,-.617,.667],[5.741,7.077,.924,.256],[4.26,11.12,1.163,.524]]){
       for(let j=0;j<24;j++){
          const az=R(0,PI*2),l=R(.019,1.19)*diam,w=diam*R(.19,.593)*(1-l*.71)
          tint(j%8===3?'flint':j%3?'slab':'pier')
          debris(u+sin(az)*l,q+l*cos(az)*.491,d+R(-.89,.229)*diam,w*1.252,w*R(.38,.96),w*R(.89,1.493),az)
       }
    }
    // Bent copper cramps survive below the half lintel.
    for(let [p,q,w] of [
       [[2.7,12.114,.76],[2.749,11.649,.69],.046],[[2.749,11.649,.69],[2.867,11.233,.637],.038],
       [[2.867,11.233,.637],[3.216,11.203,.593],.037],[[3.216,11.203,.593],[3.45,11.326,.604],.034]]){
       tint('patina');beam(face(...p),face(...q),w,w*.991,6)
    }
    colony(1.32,10.463,.766,.58,6)
    colony(4.204,11.933,.589,.511,8)
    colony(2.942,7.548,1.041,.326,10)
    colony(5.656,9.881,1.193,.301,4)
    colony(5.436,6.843,.918,.243,5)
    // The dent runs diagonally into the original courses. The inner fall
    // and the broken cap have different ages and different weathering.
    for(let j=0;j<113;j++){
       const u=R(1.41,6.67),d=R(-6.67,-1.14),w=R(.071,.493)**1.4
       debris(u,1.247+w*R(.204,.537),d,w,w*.724,w*1.33,R(0,PI))
    }
    // Tapered cracks enter the adjoining stone rather than a second root curtain.
    for(let [w,profile] of [
       [.028,[[4.539,6.73],[4.391,6.23],[4.354,5.961],[4.047,5.728],[3.927,5.28],[3.733,5.252],[3.355,5.038],[3.279,4.747],[2.849,4.65],[2.796,4.449]]],
       [.018,[[3.923,5.41],[3.793,5.307],[3.142,5.282],[2.919,5.181]]],
       [.021,[[4.924,6.881],[4.878,6.187],[5.28,6.051],[5.539,5.94],[5.715,5.5],[5.891,5.41]]]
    ]){
       for(let j=1;j<profile.length;j++){
          const [u,q]=profile[j-1],[U,Q]=profile[j]
          const width=w*(1.-(j-.5)/profile.length)
          const length=Math.hypot(U-u,Q-q),x=-(Q-q)/length,z=(U-u)/length
          const at=(v,y,f,d)=>face(v+x*width*f,y+z*width*f,d)
          const core=(k,d)=>[at(u,q,k,d),at(U,Q,k*.856,d)]
          tint('wall')
          put(W.skin([core(-1.61,depth-.041),core(-.776,depth+.021),core(-.41,depth+.016)],false,false))
          put(W.skin([core(.941,depth+.004),core(1.337,depth+.019),core(3.1,depth-.097)],false,false))
          tint('moor')
          put(W.skin([core(-.46,depth+.023),core(.944,depth+.012)],false,false))
          if(j%2===1){
            tint('stone')
            debris(u-width*1.12,q+.051,depth-.054,width*2.37,width*1.133,width*1.528)
          }
       }
    }
    tint()
    // Two old roots part around the sheared cap. Follow the top first,
    // turn around the exposed arris, then divide into hanging fibres.
    grow([
       [-.74,12.202,-2.68,.24],[-.773,12.565,-1.436,.218],[-.268,12.571,-.933,.217],
       [.481,12.636,-.649,.192],[.857,12.599,.288,.203],[1.184,12.493,.784,.182],
       [1.251,12.456,1.237,.176],[1.48,12.311,1.533,.157],[1.774,11.919,1.554,.139],
       [1.723,11.483,1.484,.124],[1.462,11.165,1.398,.102],[1.639,10.621,1.411,.103],
       [1.758,10.014,1.419,.081],[1.636,9.529,1.438,.074],[1.419,9.091,1.597,.056],
       [1.759,8.761,1.591,.051],[1.906,8.294,1.482,.037],[2.274,7.981,1.348,.019],[2.399,7.734,1.126,.004]])
    grow([[.511,12.652,-.578,.124],[1.046,12.621,-.474,.145],[1.728,12.511,-.301,.111],
       [2.114,12.492,.159,.078],[2.236,12.267,.566,.084],[2.344,11.753,.998,.062],
       [2.531,11.281,1.047,.044],[2.418,10.561,1.133,.029],[2.504,10.068,1.16,.021],[2.446,9.438,1.102,.005]])
    grow([[1.613,12.067,1.551,.087],[2.004,11.821,1.455,.099],[2.274,11.636,1.392,.069],
       [2.186,11.281,1.304,.071],[1.892,10.886,1.331,.066],[1.833,10.267,1.457,.057],
       [2.03,9.475,1.336,.041],[1.917,8.783,1.278,.026],[1.976,8.349,1.331,.004]])
    grow([[.845,12.503,1.107,.084],[.927,12.561,1.353,.091],[1.046,12.337,1.527,.068],
       [.894,11.95,1.518,.071],[1.242,11.553,1.467,.054],[1.321,11.277,1.407,.04],[1.039,10.782,1.343,.019],[1.026,10.676,1.12,.005]])
    grow([[1.474,11.238,1.366,.052],[1.035,11.209,1.394,.059],[.751,10.735,1.489,.057],
       [.953,10.291,1.441,.039],[.628,9.579,1.479,.021],[.399,9.314,1.169,.005]])
    colony(.544,12.43,.47,.745,7)
    colony(1.613,11.298,1.304,.51,6)
    colony(2.31,11.791,.384,.367,6)
    colony(4.397,12.424,1.114,.707,10)
    colony(1.56,11.07,.719,.67,13)
    colony(4.078,6.711,.756,.371,7)
    colony(1.851,8.427,.986,.344,8)
    colony(5.567,h+.114,.016,1.471,17)
    colony(.072,12.309,.751,1.303,15)
    colony(4.357,6.59,.539,.579,9)
    colony(5.636,9.962,1.161,.441,5)
    grow([[5.85,12.382,-1.941,.21],[5.831,12.667,-.865,.226],[5.357,12.713,-.584,.214],
       [4.621,12.712,-.144,.216],[4.211,12.69,.384,.172],[3.841,12.702,.839,.157],
       [3.612,12.588,1.237,.159],[3.565,12.344,1.408,.134],[3.716,12.087,1.413,.115],
       [4.054,11.781,1.477,.109],[4.399,11.556,1.571,.103],[4.671,11.219,1.413,.094],
       [4.621,10.864,1.446,.086],[5.038,10.461,1.491,.076],[5.389,10.1,1.521,.055],
       [5.789,9.578,1.575,.042],[5.471,8.959,1.438,.03],[5.772,8.183,1.376,.018],[5.871,7.964,1.117,.004]])
    grow([[4.132,12.556,.154,.11],[3.641,12.611,.491,.091],[3.318,12.37,.857,.081],
       [3.687,12.079,1.393,.078],[4.212,11.965,1.494,.064],[4.665,11.631,1.589,.066],
       [5.118,11.424,1.571,.034],[5.323,11.249,1.333,.014],[5.453,11.287,1.232,.007]])
    grow([[4.633,11.178,1.385,.074],[4.369,10.842,1.365,.069],[4.634,10.519,1.441,.044],
       [4.887,10.137,1.511,.042],[4.91,9.613,1.36,.019],[4.996,9.134,1.353,.007]])
    grow([[5.207,10.285,1.468,.047],[5.788,10.241,1.483,.038],[6.049,9.89,1.591,.029],
       [6.582,9.773,1.56,.027],[6.738,9.579,1.36,.009],[6.92,9.473,1.213,.004]])
    colony(3.722,12.531,.319,.56,11)
    colony(3.534,12.144,.948,.261,7)
    colony(4.662,11.539,1.362,.524,8)
    // Only the facing failed on this side. The older, concentric wall
    // continues under the shear. Set its bonding courses back far enough
    // to catch a continuous shadow from the rough lip of the outer stone.
    tint('wall')
    arc(r-1.306,.221,A-.007,B+.005,y+5.968,y+12.407,24)
    for(let row=0;row<11;row++){
       const q=6.061+row*.572
       let x=0
       while(x<L-.054){
          const step=x+(x===0&&row%2?.653:R(1.061,1.763))
          const end=step>L-.464?L:step
          const slump=.031*sin(1.24*x+.61*row),rise=.031*sin(1.24*end+.61*row)
          tint(row===3?'pier':row===7?'slab':R()<.64?'stone':'flint')
          ashlar([[x,q+slump],[end-.021,q+rise],[end-.021,q+.555+rise],[x,q+.555+slump]],
             -1.141+R(-.047,.042),-1.491-.033*sin(3.071*x+row),.026,.028)
          x=end
       }
    }
    // The exposed inner cylinder is tied into the adjoining wall below
    // the walkway. Two diminishing haunches catch the thrust of the span.
    tint('slab')
    for(const [v,q,H,reach] of [[.034,5.247,.152,.314],[.03,5.416,.271,.438],
        [.056,5.71,.227,.395],[.162,5.966,.146,.449],[.134,10.091,.224,.369]]){
       arc(r-1.239-reach*.5,reach+.153,A+v/r,B-v/r,y+q,y+q+H,22)
    }
    for(const U of [.428,L-.428]){
       // Corbel followed by a short pilaster. All of the return remains
       // within two units of the wall and below the original promenade.
       for(const [k,x] of [4.576,5.056,5.41,5.872,6.326,6.941,7.554,8.267,8.95,9.324,9.623,9.847,10.134].entries()){
          const w=(k===1||k===2||k===3||k>8)?.456:.346
          const d=[1.487,1.756,1.919,1.894,1.815,1.817,1.801,1.821,1.865,1.951,2.067,2.157,2.027][k]
          const end=[5.051,5.407,5.857,6.317,6.927,7.542,8.252,8.936,9.319,9.612,9.851,10.122,10.378][k]
          tint(k===1||k===9?'pier':'stone')
          ashlar([[U-w,x],[U+w,x],[U+w,end],[U-w,end]],-1.18,-d,.042,.022)
       }
    }
    tint('pier')
    for(let i=0;i<13;i++){
       const p=i*PI/13+.002,e=p+PI/13-.004
       const at=(a,t)=>[L*.5+(3.01+t)*cos(a),6.813+(2.49+t)*sin(a)]
       ashlar([at(p,0),at(p,.383),at(e,.383),at(e,0)],-1.387,-1.748,.031,.023)
    }
    // An old wind rose, visible in fragments behind the lost facing. Its
    // laurel, hub, cracks and bronze ties all sit on the radius of the
    // inner drum, so the relief turns away properly in a grazing view.
    const dial=(a,h)=>[3.727+cos(a)*h,9.323+sin(a)*h]
    function course(inside,outside,front,back,n,ink,start=0,missing=[]){
       for(let i=0;i<n;i++){
          if(missing.includes(i))continue
          const t=i*PI*2/n+start,e=t+PI*2/n-.009
          tint(ink[i%ink.length])
          ashlar([dial(t,inside),dial(t,outside),dial((t+e)*.5,outside),
            dial(e,outside),dial(e,inside)],
            front+R(-.018,.014),back,.017,.023)
       }
    }
    course(1.434,1.789,-.816,-1.28,27,['flint','stone','slab','stone','pier'],.042,[2,3,15,19])
    course(1.61,1.79,-.748,-.883,27,['stone','slab'],.042,[1,2,3,15,16,19])
    course(1.296,1.46,-.789,-1.183,39,['patina','patina','bronze'],.034,[3,4,5,6,28])
    // Patinated metal catches light on bevels, not a self-lit clock face.
    course(.139,1.332,-.919,-1.253,24,['pipe','patina','pipe','pipe'],.003)
    for(let i=0;i<12;i++){
       const t=.151+i*PI/6,span=i%3?.997:1.263
       if(i===2||i===8)continue
       tint(i%3?'bronze':'oldGold')
       ashlar([dial(t-.193,.448),dial(t-.143,.799),dial(t,span),dial(t+.143,.799),
          dial(t+.193,.448),dial(t,.338)],-.714+R(-.026,.033),-.994,.017,.013)
       tint('patina')
       ashlar([dial(t,.453),dial(t+.068,.753),dial(t,span-.024),dial(t-.057,.751)],-.684,-.784,.012,.007)
    }
    course(.294,.517,-.654,-1.02,15,['bronze','oldGold'],.08)
    tint('patina')
    beam(face(3.727,9.323,-.987),face(3.727,9.323,-.593),.316,.309,24)
    tint('bronze')
    beam(face(3.727,9.323,-.648),face(3.727,9.323,-.54),.247,.189,16)
    // A loose tooth on the broken return and pieces of reddish bedding.
    for(const [x,z,d,J] of [[3.156,7.821,-.873,1],[4.636,7.131,-.607,-1],[2.005,10.25,-.537,1],[5.689,9.147,-.649,-1]]){
       for(let i=0;i<4;i++){
          const t=z+i*.133,w=.418+R(-.151,.176),p=x-J*i*.064
          tint(i===1?'umber':'flint')
          ashlar([[p-w,t],[p+.11,t],[p+.126,t+.129],[p-w+.018,t+.125]],d+R(-.078,.102),-1.223,.018,.028)
       }
    }
    grow([[5.33,11.366,-1.288,.136],[5.143,10.522,-.918,.122],[4.863,10.418,-.623,.095],
       [4.554,10.136,-.489,.078],[4.222,10.046,-.507,.058],[4.159,9.739,-.586,.042],
       [4.363,9.218,-.644,.035],[4.311,8.829,-.581,.027],[4.518,8.459,-.723,.007]])
    colony(4.892,10.441,-.573,.263,7)
    colony(3.089,7.982,-.777,.237,6)
    // The open wind gallery lost its lintel in the same direction as
    // the facing. The left stone still carries two short return blocks.
    // Broken ends expose small bedding stones and old copper cramps.
    function bed(u,v,b,e,d,g,tilt=0,stone='slab'){
       tint(stone)
       ashlar([[u,b],[v,b+tilt],[v,e+tilt],[u,e]],d,g,.023,.022)
    }
    bed(-1.342,-.131,12.368,12.692,1.477,.236,.052)
    bed(-.117,1.011,12.397,12.766,1.401,.141,-.068,'stone')
    bed(-.897,.39,12.619,12.898,1.529,.313,.027,'wall')
    bed(-.811,.309,12.927,13.283,1.401,.406,.021)
    bed(-.802,.238,13.272,13.799,1.415,.383,-.036,'stone')
    bed(-.964,.461,13.788,13.978,1.533,.296,-.053,'flint')
    bed(-1.21,.66,13.976,14.12,1.571,.263,-.07)
    bed(-1.342,.181,14.107,14.435,1.618,.177,-.075,'pier')
    tint('slab')
    ashlar([[.204,14.031],[1.948,13.923],[2.12,14.065],[1.897,14.107],
       [2.183,14.249],[1.753,14.337],[.194,14.365]],1.603,.241,.042,.048)
    tint('brine')
    ashlar([[.497,14.214],[1.771,14.129],[1.953,14.239],[2.416,14.359],[2.171,14.53],
       [1.137,14.491],[.271,14.563]],.814,.198,.029,.041)
    bed(-1.408,-.584,14.454,14.65,1.586,.221,-.043,'brine')
    bed(-.572,.681,14.408,14.599,1.553,.206,-.056)
    for(let i=0;i<6;i++){
       const u=.462+i*.229,q=14.072-.023*i
       if(i===3||i===5)continue
       bed(u,u+.168,q-(i===2?.084:.186),q,1.45,1.046,.012,'stone')
    }
    tint('harbour')
    beam(face(.126,14.249,1.541),face(.271,14.19,1.674),.102,.088)
    W.box(face(.351,14.175,1.651),.417,.121,.043,A+.351/r)
    tint('moorRail')
    for(const u of [.209,.486])beam(face(u,14.18,1.67),face(u,14.18,1.695),.036,.032)
    tint('bronze')
    sweep([[1.594,14.084,.831],[2.078,14.056,.788],[2.289,14.023,.868],
       [2.46,13.931,.984],[2.573,13.673,.946]].map(e=>face(...e)),[.043,.037,.03,.027,.018],6,13)
    bed(4.72,5.918,12.266,12.685,1.518,.207,.046,'wall')
    bed(4.646,5.712,12.663,12.84,1.624,.119,.07,'stone')
    bed(4.873,5.782,12.833,13.204,1.478,.19,.078)
    tint('brine')
    ashlar([[4.793,13.194],[5.746,13.284],[5.838,13.894],[5.671,13.913],
       [5.428,13.727],[5.092,13.683],[4.965,13.461],[4.724,13.417]],1.45,.372,.058,.052)
    // A second skin and the steeply dropped corner just under the lip.
    for(let j=0;j<3;j++){
       const x=4.74-j*.173,y=12.137-.183*j
       bed(x,x+.781,y,y+.174,1.039-.164*j,-.143,-.044,'umber')
    }
    tint('flint')
    ashlar([[4.3,11.854],[4.511,11.546],[4.816,11.693],[5.712,11.834],
       [5.5,12.249],[5.141,12.336],[4.888,12.119]],1.442,.797,.053,.035)
    grow([[-.519,12.481,1.345,.089],[-.037,12.784,1.561,.082],[.233,13.211,1.426,.072],
       [.369,13.694,1.37,.054],[.534,13.817,1.572,.046],[.895,14.014,1.675,.046],
       [1.18,14.267,1.639,.028],[1.457,14.276,1.564,.007]])
    grow([[.687,13.92,1.613,.028],[.924,13.657,1.661,.021],[.916,13.275,1.612,.013],
       [1.093,13.062,1.598,.004]])
    colony(-.597,14.549,.747,.881,11)
    colony(.966,14.291,1.118,.57,7)
    colony(5.223,13.653,.898,.447,9)
    colony(.202,12.731,1.328,.445,7)
    // The wind rose belonged to a narrow gallery above the easterly
    // gate. Two unequal bays remain on the seaward side of the parapet.
    // One has lost all but the crown stones at the far spring.
    const channel=rng(82951)
    const gallery=(x,t,u,f)=>{
       const r=(t-x)*.5
       const point=(q,w)=>[x+r-(r+w)*cos(q),13.142+(u+w)*sin(q)]
       for(let j=0;j<13;j++){
          const q=PI*j/13,e=PI*(j+1)/13
          if(f&&j>8&&j<11)continue
          tint(j===6?'slab':'wall')
          const stone=j===6?.282:.171
          const row=[point(q+.003,stone),point(q+.004,-.051),point(e-.004,-.048),point(e-.004,stone)]
          ashlar(row,channel(1.591,1.689),.837,.021,.016,channel)
          const [l,k]=point(q,.137),[p,h]=point(e,.135)
          if(!f||j<7||j>=11){
             tint('stone')
             ashlar([[l,k],[p,h],[p,14.173],[l,14.177]],1.519,.86,.019,.009,channel)
          }
          if(!f||j<7){
             tint(j%3?'brine':'slab')
             ashlar([point(q+.006,.21),point(q+.004,.092),point(e-.002,.093),point(e-.003,.213)],
                 .944,.728,.013,.01,channel)
          }
       }
       for(let j=0;j<9;j++){
          const lo=lerp(x,t,j/9),hi=lerp(x,t,(j+1)/9)
          if(f&&j===6)continue
          const q=f&&j===5?-.056:.007
          bed(lo,hi,14.135,14.413,1.566,.833,q,'stone')
          if(f&&j>=4&&j<=6)continue
          bed(lo+.006,hi-.003,14.379,14.523,1.673,.754,q*.724,'slab')
          if(j%4!==0&&j!==7)bed(lo+.003,hi-.014,14.491,14.636,1.571,1.343,.008,'brine')
       }
    }
    for(const [u,w] of [[-6.916,.429],[-3.313,.303],[-.396,.356]]){
       const p=face(u,12.233,1.254)
       tint('pier')
       lathe(p,[[0,-.531],[.324,-.418],[.786,-.163],[1.324,.204],[1.329,.433],
          [1.117,.496],[.782,.554],[.706,.846],[1.092,.915],[1.188,1.081],[0,1.093]]
          .map(([x,h])=>[x*w,h]),15)
       bed(u-w*1.19,u+w*1.19,12.363,12.585,1.634,.54,.006,'stone')
       bed(u-w,u+w,12.469,12.705,1.68,.65,.025,'slab')
       bed(u-w*1.23,u+w*1.23,13.139,13.313,1.623,.703,.007,'brine')
    }
    gallery(-6.916,-3.313,.712,true)
    gallery(-3.313,-.396,.806,false)
    grow([[-5.482,14.509,1.497,.064],[-5.116,14.584,1.678,.079],[-4.921,14.327,1.683,.062],
       [-4.838,13.914,1.702,.052],[-4.667,13.667,1.617,.041],[-4.821,13.238,1.611,.027],
       [-4.742,12.932,1.661,.021],[-4.557,12.388,1.581,.006]])
    colony(-5.612,14.482,1.031,.669,8)
    colony(-6.927,14.574,.94,.771,11)
    colony(-1.254,14.513,.857,.38,6)
 }
 tint()
}