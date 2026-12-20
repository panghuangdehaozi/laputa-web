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
 function ashlar(corners,front,back,bevel=.032,j=0){
   const n=corners.length
   const x=corners.reduce((s,pt)=>s+pt[0],0)/n,z=corners.reduce((s,pt)=>s+pt[1],0)/n
   const slim=Math.min(...corners.map(([u,q])=>Math.hypot(u-x,q-z)))
   const ring=(d,offset,disp)=>corners.map(([u,q])=>face(u+(x-u)*offset/slim+R(-j,j)*disp,q+(z-q)*offset/slim+R(-j,j)*.68*disp,d+R(-j,j)*.36))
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
 // A low unbroken ring remains under both losses. Only the inset half of
 // the east bay has lost a parapet, while the western arch has nearly gone.
 const footing=west?2.38:6.24
 if(!west){
   put(facade(W,r,A-a,0,h,t,'single'),v(0,y,0),(A+a)*.5)
   arc(r,t+.22,a,A,y+h-.36,y+h+.052,10)
 }
 arc(r,t,A,b,y,y+footing,Math.ceil(L*2))
 // Each triplet is height, left fracture boundary, right boundary. The west
 // end is the spring of a broken vaulted gateway, the east a sheared corner.
 const strata=[
    [2.38,8.48,8.77],[2.89,7.76,9.52],[3.24,5.43,9.42],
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
   [1.771,11.428],[1.232,11.684],[2.396,12.124],[2.461,12.481]]
 const NWfracture=[
   [4.689,6.24],[5.036,6.384],[5.036,6.82],[5.927,7.142],[6.206,7.179],
   [6.089,7.566],[6.344,8.344],[6.983,8.511],[6.765,9.062],[6.067,9.136],
   [6.309,9.507],[5.338,9.694],[4.707,10.41],[5.038,10.606],[4.293,11.141],
   [4.623,11.327],[3.279,11.91],[2.862,12.012],[2.114,12.5]]
 if(!west){
    shear(NEfracture,false,false)
    shear(NWfracture,true,false)
 }else{
    shear([[8.48,2.38],[9.78,2.847],[10.19,2.988],[9.916,3.412],[10.983,3.516],[11.386,3.824],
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
 function rope(coords,width,n=2){
   tint('bark')
   sweep(coords.map(([u,q,d])=>face(u,q,d)),width,10,coords.length*5,.173)
   for(let i=0;i<n;i++){
      const offset=1+Math.floor(R(0,coords.length*.5))
      const [x,z,d]=coords[offset],len=R(.62,2.33),w=width[offset]
      let nodes=[face(x,z,d)],k=i%2?1:-1
      for(let m=1;m<=6;m++){
         const t=m/6
         nodes.push(face(x+.38*k*t+.175*sin(t*6.2)*k,z-len*t,d+R(-.06,.13)))
      }
      sweep(nodes,[1,.88,.63,.51,.42,.28,.033].map(f=>w*.465*f),6,13,.126)
   }
   tint()
 }
 if(west){
    // A single surviving jamb and five-and-a-half voussoirs.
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
       ashlar([arcPoint(a,w),arcPoint(a,-.085),arcPoint(q?b-.051:b,-.084),arcPoint(b,w)],depth+R(.179,.249),-depth-.107,.036,q?.113:.03)
       if(!q)ashlar([arcPoint(a,w+.183),arcPoint(a,w-.009),arcPoint(b,w-.009),arcPoint(b,w+.183)],depth+.26,depth-.19,.018,.044)
    }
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
       ashlar(left,.633,-1.214,.056,i<3?.048:.128)
    }
    // Torn core and sagging wall cap. Pavers are keyed to the outer drum.
    tint('wall')
    ashlar([[9.711,11.314],[10.541,10.747],[11.474,10.423],[13.197,9.638],[14.81,9.267],[14.51,10.584],[13.641,11.651],[11.668,12.139],[10.693,11.814],[9.642,11.669]],.057,-1.289,.041,.118)
    tint('slab')
    ashlar([[10.321,11.622],[10.097,10.88],[11.337,10.828],[12.501,10.106],[13.9,9.663],[14.027,10.578],[13.321,11.248],[11.117,11.957]],.891,.002,.053,.176)
    tint('stone')
    ashlar([[11.011,11.344],[11.941,10.482],[12.519,10.33],[13.661,9.387],[14.079,9.62],[13.534,10.912],[12.397,11.841],[11.738,11.976]],1.322,.638,.066,.157)
    ashlar([[10.154,11.911],[10.896,11.641],[12.379,11.582],[12.653,12.297],[11.147,12.358]],.787,-depth-.121,.051,.166)
    ashlar([[12.036,11.477],[12.772,11.042],[14.817,10.726],[14.907,12.338],[12.366,12.33]],depth+.041,-depth+.146,.061,.087)
    ashlar([[13.131,11.922],[14.44,11.823],[14.746,12.556],[12.144,12.48],[11.984,12.288]],depth+.257,-depth-.095,.038,.091)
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
    // Obliquely broken rail. Last deck stones have torn corners.
    for(let k=0;k<4;k++){
       let x=offset-1.386+k*.718,close=[45.27,44.746,44.18,43.32][k]
       for(let i=0;i<5;i++){
          const start=lerp(41.15,close,i/5),end=lerp(41.15,close,(i+1)/5)
          ashlar([[x,11.971],[x+.698,11.971],[x+.679,12.48],[x+.017,12.47]],end-r-.008,start-r,.052,i===4?.214:.032)
       }
    }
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
    rock(nose.map((points,i)=>points.map(([x,y])=>face(x,y,[-1.272,.703,1.419][i]))))
    for(let i=0;i<22;i++){
       const w=R(.061,.327),d=R(-.06,.193)
       debris(R(5.94,7.268),11.684+R(-.165,.15),1.09+d,w,.82*w,1.28*w)
    }
    for(let [q,m] of [[6.05,.66],[5.84,.84],[6.61,.31]]){
       const u=q+R(-.31,.41)
       rope([[u,12.16,-4.214],[u-.26,12.49,-3.86],[u-.195,12.041,-3.37],[u+.161,11.61,-3.19],[u+.271,10.307,-3.11],[u+.093,9.89-m,-3.034]],[.11,.135,.121,.061,.034,.005],1)
    }
    for(let i=0;i<39;i++){
       const w=R(.079,.437)
       debris(R(8.397,9.128),2.385+w*.318,R(-.61,.985),w,.58*w,w*1.29)
    }
    for(const [x,q,d,s] of [[6.8,3.245,.26,.44],[5.31,3.266,.19,.713],[10.18,3.99,.572,.367],[5.196,12.32,.29,.529],[11.78,5.157,.877,.467]]){
       for(let k=0;k<7;k++)debris(x+R(-s*.69,s*.69),q,d+R(-.39,.281),s*R(.35,1.045),s*R(.22,.65),s*.81)
       colony(x,q,d,.434,7)
    }
    // A cloud-lit rent in the lower apron exposes the depth of the bridge.
    for(let i=0;i<134;i++){
       const u=R(3.111,13.27),d=R(-8.916,-.89)
       if(u>3.842&&u<11.216&&d> -6.977&&d< -1.751)continue
       const w=R(.048,.582)**1.46*(i<15?1.43:1.)
       const k=R(.39,.73)
       debris(u,1.264+k*w*.42,d,w,k*w,w*R(.77,1.68),R(0,PI))
    }
    for(let [u,q,d,h,w] of [[7.75,1.29,-7.879,.43,.926],[3.676,1.27,-3.29,.439,.704],[11.606,1.277,-3.43,.493,.935],[13.49,1.25,-5.39,.53,.894]]){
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
    colony(8.54,2.397,.583,.57,6)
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
          arc(34.877+(j-1)*.749,.733,a*D,(a+1.16)*D,1.197,R(1.267,1.283),2)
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
       [41.907,-39.149,.924],[42.871,-50.969,.821],[37.446,-42.43,.736],[36.557,-38.262,.68]]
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
    // The descending root fans out where its last support has given way.
    tint('bark')
    for(let j of [0,1,2]){
       const points=[[39.103,-40.91,9.11],[39.22,-40.97,7.54],[39.35,-41.328,6.211],[39.528,-41.8,4.3],
          [39.431,-42.63,2.133],[39.318,-43.821,.561],[38.543,-43.87,.383],[37.686,-42.261,.177],[36.87,-41.91,.054]]
       sweep(points.map(([radius,az,q],i)=>severed(radius+.201*j*cos(i),az+sin(i*1.18)*.418*j,q)),
          [.203,.187,.157,.148,.115,.113,.094,.056,.011].map(w=>w*(1.-j*.27)),9,30,.115)
    }
    tint()
 }else{
    // A diagonal shear in the outer leaf of the eastern wall. The heavier
    // cantilever retained a portion of its coping and slender overhanging pier.
    tint('stone')
    run(-.66,2.491,12.078,12.43,depth+.18,-.235)
    run(.79,1.673,11.038,11.387,depth+.12,-.151)
    run(2.93,L,11.841,12.189,depth+.13,.115)
    run(2.167,L,12.22,12.578,depth+.239,.079)
    // A single dislodged coping stone hangs by its inner end.
    ashlar([[1.08,12.127],[2.96,11.724],[3.21,12.236],[1.36,12.539]],depth+.197,-depth-.12,.079,.141)
    ashlar([[2.176,11.717],[2.564,11.197],[2.91,11.274],[3.34,11.806],[2.834,12.182]],.71,-depth,.053,.11)
    for(let k=0;k<4;k++){
      const u=4.246+k*.622
      ashlar([[u-.021,11.298],[u+.23,11.391],[u+.29,11.92],[u-.097,11.991]],depth+.191,depth-.313,.03,.061)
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
    for(let j=1;j<=4;j++){
       let u=1.49+.178*j,q=12.36+R(-.23,.17)
       rope([[u-.86,q,-1.03],[u-.33,q+.31,.16],[u-.27,q+.124,1.26],[u,q-.56,1.387],[u-.065,q-1.107,1.26],[u-.308,q-1.41-j*.373,1.17]],[.131,.106,.086,.077,.037,.004],1)
    }
    colony(1.56,11.07,.719,.67,13)
    colony(4.078,6.711,.756,.371,7)
    colony(1.851,8.427,.986,.344,8)
    colony(5.567,h+.114,.016,1.471,17)
    colony(.072,12.309,.751,1.303,15)
    colony(4.357,6.59,.539,.579,9)
    colony(5.636,9.962,1.161,.441,5)
    rope([[5.048,12.438,-.41],[4.182,12.609,.587],[3.844,12.311,1.274],[4.306,11.724,1.362],[4.931,10.924,1.315],[5.163,10.133,1.237],[5.826,8.63,1.154],[5.979,7.167,.997]], [.22,.191,.151,.113,.096,.071,.042,.006],2)
 }
 tint()
}