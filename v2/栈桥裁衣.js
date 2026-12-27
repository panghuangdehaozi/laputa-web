import {v,TAU,sin,cos} from './造型.js'

// The crew are drawn in a single batch. Sections here are in centimetres,
// in the local coordinates of the limb, not in ship or deck space.
export function tailoring(B,id,tint){
 const rings=B.get(id)
 const point=p=>v(...p)
 const mix=(a,b,t)=>point(a).lerp(point(b),t).toArray()
 const axis=(a,b)=>point(b).sub(point(a)).normalize()
 const cross=(a,b)=>v().crossVectors(a,b).normalize()
 function normal(u,d){
    const q=u.clone().addScaledVector(d,-u.dot(d))
    if(q.lengthSq()<.02)return normal(Math.abs(d.x)>.81?v(0,1,0):v(1,0,0),d)
    return q.normalize()
 }
 // Each ring transports the sleeve seam through a bend. Broad normals
 // keep the cotton highlight continuous across the outside of an elbow.
 function tube(n,ink,sections,width,round=true,pleats=0){
    let X=width,start=rings.ps.length/3
    const rgb=tint(ink)
    for(let i=0;i<sections.length;i++){
       const [p0,r,h=r,shade=1]=sections[i],p=point(p0)
       const [before,left]=sections[Math.max(0,i-1)]
       const [after,right]=sections[Math.min(sections.length-1,i+1)]
       const d=point(after).sub(point(before))
       const slope=round?(left-right)/Math.max(d.length(),.6):0
       d.normalize()
       X=normal(X||v(0,0,1),d)
       const Z=cross(X,d)
       const col=[rgb[0]*shade,rgb[1]*shade,rgb[2]*shade]
       const q=v(),N=v()
       for(let j=0;j<n;j++){
          const a=j*TAU/n,s=sin(a),c=cos(a)
          const pucker=pleats&&i>2?.83*cos(3*a+.38*i)+.511*sin(5*a-.31*i):0
          const fall=pucker*(i>5?.69:.38)
          q.copy(p).addScaledVector(X,(r+.42*fall)*s).addScaledVector(Z,(h+.49*fall)*c)
          if(pleats&&i>2)q.addScaledVector(d,pleats*(.96*s+.45*c)*sin(i*.463))
          q.multiplyScalar(.001)
          N.copy(Z).multiplyScalar(c*r/h).addScaledVector(X,s).addScaledVector(d,slope-.23*fall)
          B.vert(id,q,N,fall?col.map(v=>v*(1+.24*fall)):col)
          if(i){
             const k=start+j,l=start+(j+1)%n
             B.tri(id,k-n,l-n,k)
             B.tri(id,k,l-n,l)
          }
       }
       start+=n
    }
    const first=start-n*sections.length,last=start-n
    for(let j=1;j<n-1;j++){
       B.tri(id,first,first+j+1,first+j)
       B.tri(id,last,last+j,last+j+1)
    }
 }
 // Shape a palm along the forearm. The thumb always stays on the
 // leading edge and the fingers close towards the object being carried.
 function pinch(skin,end,F,strap){
    const wide=axis(F(0,-1,0),F(0,1,0))
    const palm=F(4.742,0,1.328)
    tube(10,skin,[[mix(end,palm,-.16),2.69,2.317,.75],[end,2.801,2.428,.886],
       [mix(end,palm,.5),2.929,2.423],[mix(end,palm,.81),3.292,2.238],
       [palm,3.672,2.051],[F(3.313,.022,1.325),3.627,1.787],
       [F(2.117,.064,1.038),3.162,1.192,.876]],wide)
    for(let j=0;j<4;j++){
       const v=2.37-1.577*j,t=j?2.581:2.022
       const q=(u,x,z,r,light=1)=>[F(u,v+x,z),r,r*1.09,light]
       const a=j-1
       const lead=f=>[q(3.764,-v*.197,1.343,.937,.876),q(2.412+.204*a,.067,1.707+.217*f,.929,1.163),
                       q(.4+.193*a,.107,1.287+f,.803,.987)]
       tube(6,skin,strap?[...lead(.467),
          q(-1.341+.211*a,.054,1.091-.11*a,.759,.977),q(-2.243+.097*a,.047,.389-.091*a,.703,.974),
          q(-2.454+.085*a,-.099,-.64-.18*a,.621,.835),q(-1.846+.102*a,-.196,-1.478-.152*a,.417,.662)]
          :j<2?[...lead(0),q(-1.61,-.246,.981,.747,.894),q(-t-.468,-.388,.776,.673,.887),
          q(-t-1.143,-.41,.689,.519,.865),q(-t-1.42,-.461,.646,.248,.813)]
          :[...lead(.146),q(.04+.397*a,.069,.213,.729,.96),q(.391+.39*a,.044,-1.13,.649,.77),
          q(1.443+.549*a,.137,-1.53,.512,.683),q(1.897+.51*a,.181,-1.427,.344,.63)],wide)
    }
    tube(6,skin,[[F(6.246,1.58,.14),1.483],[F(4.238,2.702,.046),1.535],
       [F(2.817,3.656,-.943),1.307,1.12,.888],[F(1.333,3.957,-1.187),1.018,1.01,.867],
       [F(-.129,3.915,-.972),.846,.811,.81],[F(-.739,3.636,-.785),.526,.639,.774]])
 }
 function palm(skin,k,style,end,hand){
    const d=axis(end,hand)
    const grips=style===1||style===2||style===6
    const forward=Math.abs(d.z)>.79?v(0,1,0):v(0,0,1)
    if(style===2)forward.set(0,1,0)
    if(style===6)forward.set(k,-.47,-.16)
    const X=normal(forward,d),Z=cross(X,d)
    const sign=style===6?-k:style===2?(Z.y<0?-1:1):(-k*Z.x>0?1:-1)
    const pos=(x,y,z=0)=>point(hand).addScaledVector(X,x).addScaledVector(d,y).addScaledVector(Z,z*sign).toArray()
    const bend=style===6?.89:grips?1.13:style===9||style===8||style===5?.238:.725
    const len=style===6?.91:grips?.77:.936
    tube(8,skin,[
       [mix(end,hand,-.155),2.79,2.414,.928],
       [mix(end,hand,.19),2.933,2.479,.829],
       [mix(end,hand,.514),3.029,2.298,.963],
       [pos(.04,-.62),3.61,2.036],
       [pos(-.24,1.427),3.599,1.86,1.02],
       [pos(-.294,2.862,.137),3.232,1.106,.856]
    ],X)
    // A relaxed little finger trails its neighbour. Only the fingertips
    // fan out when waving. Packages use a close grip over the corner.
    for(let j=0;j<4;j++){
       const x=2.42-j*1.64,l=[5.62,6.34,5.76,4.48][j]*len
       const t=bend*(.768+j*.102),spread=grips?1.014:style===9?1.372:1.087
       const dx=style===1||style===6?.88:1
       const root=2.16-.083*(j-1)**2
       // Two knuckles turn in succession. A relaxed index still reaches
       // forward as the ring and little fingers roll into the palm.
       const m=.416*t-.137,b=t*1.41,c=t*2.04
       let u=root,z=-.194
       const joint=(portion,angle,s,width,hue)=>{
          u+=l*portion*cos(angle);z+=l*portion*sin(angle)
          return [pos(x*s,u,z),width,width*1.092,hue]
       }
       tube(5,skin,[
          [pos(x*dx,root-.694,-.085),.931,1.053,.786],
          joint(.189,m,dx,.944,1.03),
          joint(.281,m,spread,.833,1.01),
          joint(.296,b,spread,.736,.86),
          joint(.182,c,spread,.65,.87),
          joint(.06,c,spread,.379,.69)
       ],X)
    }
    tube(6,skin,[
       [pos(1.57,-2.797,.48),1.63,1.495],
       [pos(3.574,-.759,1.33),1.412,1.29,.971],
       [pos(4.518-.843*bend,1.447,1.781+1.021*bend),1.165,1.08,.921],
       [pos(4.537-1.177*bend,3.117,1.973+1.283*bend),.871,.778,.861],
       [pos(4.227-1.29*bend,3.789,2.321+1.329*bend),.462,.492,.706]
    ],X)
 }
 function sleeve(k,style,shoulder,elbow,end,hand,jacket,lining,skin,worker,grip){
    const roll=worker?.242:.839
    const above=t=>mix(shoulder,elbow,t),below=t=>mix(elbow,end,t)
    // Roll the shoulder into the coat. The line of the sleeve rounds
    // the elbow even where the traveller has folded an arm against a bag.
    const cap=above(-.316),crest=above(-.201),turn=above(-.081)
    cap[0]-=k*3.313;crest[0]-=k*1.536;turn[0]-=k*.439
    const bend=1-axis(shoulder,elbow).dot(axis(elbow,end))
    const curve=t=>{
       const start=above(.681-.052*bend),stop=below(.328+.061*bend)
       return mix(mix(start,elbow,t),mix(elbow,stop,t),t)
    }
    tube(10,jacket,[
       [cap,3.163,3.593,.782],[crest,5.643,6.176,.992],
       [turn,7.266,7.427,1.068],[above(.064),7.619,7.826,1.062],
       [above(.279),7.549,7.491],[above(.552),6.411,6.346,.918],
       [curve(.04),6.691,6.799,.765],[curve(.171),7.064,7.104,1.057],
       [curve(.369),6.339,6.246,.878],[curve(.56),6.113,6.41,.76],
       [curve(.788),worker?5.71:6.739,worker?5.83:6.685,1.027],
       ...worker?[]:[[curve(1),6.079,6.156],[below(.649),5.67,5.23],
          [below(.736),5.981,5.623,1.045],[below(.847),4.83,4.892,.836]]
    ],null,true,k)
    if(worker)tube(9,skin,[[curve(.688),4.85,4.613,.429],[below(.389),4.97,4.648,.54],
       [below(.519),4.698,4.279,.99],[below(.677),4.103,3.877,1.06],
       [below(.911),3.115,3.036,.964],[mix(end,hand,.024),2.725,2.491,.964]])
    const r=worker?7.081:5.682
    tube(10,lining,[
       [below(roll-.113),r*.863,r*.872,.745],[below(roll-.066),r*.979,r*.962,.951],
       [below(roll),r,r,1.133],[below(roll+.071),r*.94,r*.967,.775],
       [below(roll+.118),r*.993,r*.979,1.116],[below(roll+.161),r*.924,r*.912,.774],
       [below(roll+.182),r*.709,r*.736,.362]
    ])
    const start=rings.ps.length
    if(style===10||style===11)pinch(skin,end,grip,style===11)
    else palm(skin,k,style,end,hand)
    return start
 }
 function trunk(color,x,y,z,w,h,d,corner){
    const a=w/2,b=d/2,c=corner
    const outline=[[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]]
    const ring=(s,f)=>outline.map(([u,v])=>point([x+u*s,y+f,z+v*s]).multiplyScalar(.001))
    const rgb=tint(color),base=ring(.936,-h/2),top=ring(.936,h/2)
    const rows=[base,ring(1,-h/2+c*.39),ring(1,h/2-c*.39),top]
    const normals=[[-.17,-1],[.17,-1],[1,-.17],[1,.17],[.17,1],[-.17,1],[-1,.17],[-1,-.17]]
    let last
    for(let i=0;i<4;i++){
       const indices=rows[i].map((p,j)=>B.vert(id,p,v(normals[j][0],[-1.418,-.157,.157,1.418][i],normals[j][1]),rgb))
       if(last)for(let j=0;j<8;j++){
          const k=(j+1)%8
          B.tri(id,last[j],indices[j],indices[k])
          B.tri(id,last[j],indices[k],last[k])
       }
       last=indices
    }
    B.face(id,top.reverse(),rgb)
    B.face(id,base,rgb)
 }
 return {tube,sleeve,trunk}
}
