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
 function tube(n,ink,sections,width,round=true){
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
          q.copy(p).addScaledVector(X,r*s).addScaledVector(Z,h*c).multiplyScalar(.001)
          N.copy(Z).multiplyScalar(c*r/h).addScaledVector(X,s).addScaledVector(d,slope)
          B.vert(id,q,N,col)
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
 function palm(skin,k,style,end,hand){
    const d=axis(end,hand)
    const grips=style===1||style===2||style===6
    const forward=Math.abs(d.z)>.79?v(0,1,0):v(0,0,1)
    if(style===11)forward.set(0,1,0)
    if(style===2)forward.set(0,1,0)
    if(style===6)forward.set(k,-.47,-.16)
    const X=normal(forward,d),Z=cross(X,d)
    const sign=style===6||style===11?-k:style===2?(Z.y<0?-1:1):(-k*Z.x>0?1:-1)
    const pos=(x,y,z=0)=>point(hand).addScaledVector(X,x).addScaledVector(d,y).addScaledVector(Z,z*sign).toArray()
    const bend=style===11?.617:style===6?.85:grips?1.23:style===9||style===8||style===5?.24:.68
    const len=style===6?.915:grips?.79:style===11?.878:.966
    tube(8,skin,[
       [mix(end,hand,-.155),2.79,2.414,.928],
       [mix(end,hand,.19),2.81,2.29,.92],
       [pos(.03,-.82),3.71,2.08],
       [pos(-.213,1.82),3.62,1.84],
       [pos(-.311,2.77,.137),3.18,1.15,.92]
    ],X)
    // A relaxed little finger trails its neighbour. Only the fingertips
    // fan out when waving. Packages use a close grip over the corner.
    for(let j=0;j<4;j++){
       const x=2.418-j*1.674,l=[5.54,6.14,5.72,4.59][j]*len
       const t=bend*(.82+j*.086),spread=style===11?.936:grips?1.041:style>=7?1.453:1.173
       const dx=style===1||style===6?.81:style===11?.906:1
       tube(5,skin,[
          [pos(x*dx,1.33,-.11),.892,1.18,.954],
          [pos(x*(dx+.047),1.61+l*.451,.273*t),.81,.946,1.03],
          [pos(x*spread,1.83+l*(.857-.406*t*t),t*l*.641),.723,.811],
          [pos(x*spread,1.95+l*(1-.681*t*t),t*l*.829),.446,.429,.918]
       ],X)
    }
    tube(6,skin,[
       [pos(1.57,-2.797,.48),1.63,1.495],
       [pos(3.463,-.585,1.33),1.398,1.29],
       [pos(4.284-.942*bend,1.574,1.91+1.021*bend),1.136,1.08],
       [pos(4.017-1.33*bend,3.41,2.244+1.383*bend),.55,.548]
    ],X)
 }
 function sleeve(k,style,shoulder,elbow,end,hand,jacket,lining,skin,worker){
    const roll=worker?.242:.816
    const above=t=>mix(shoulder,elbow,t),below=t=>mix(elbow,end,t)
    // Roll the shoulder into the coat. The line of the sleeve rounds
    // the elbow even where the traveller has folded an arm against a bag.
    const cap=above(-.316),crest=above(-.21),turn=above(-.095)
    cap[0]-=k*2.39;crest[0]-=k*.951;turn[0]-=k*.15
    const bend=1-axis(shoulder,elbow).dot(axis(elbow,end))
    const curve=t=>{
       const start=above(.681-.052*bend),stop=below(.328+.061*bend)
       return mix(mix(start,elbow,t),mix(elbow,stop,t),t)
    }
    tube(10,jacket,[
       [cap,3.19,3.78,.889],[crest,5.821,5.992,.957],
       [turn,7.326,7.183,1.049],[above(.064),7.882,7.836,1.028],
       [above(.279),7.549,7.491],[above(.552),6.411,6.346,.918],
       [curve(.04),6.691,6.799,.765],[curve(.171),7.064,7.104,1.057],
       [curve(.369),6.339,6.246,.878],[curve(.56),6.113,6.41,.76],
       [curve(.788),worker?5.71:6.739,worker?5.83:6.685,1.027],
       ...worker?[]:[[curve(1),6.079,6.156],[below(.649),5.67,5.23],
          [below(.736),5.981,5.623,1.045],[below(.847),4.83,4.892,.836]]
    ])
    if(worker)tube(9,skin,[[curve(.688),4.85,4.613,.429],[below(.389),4.97,4.648,.54],
       [below(.519),4.698,4.279,.99],[below(.677),4.103,3.877,1.06],
       [below(.911),3.115,3.036,.964],[mix(end,hand,.024),2.725,2.491,.964]])
    const r=worker?7.081:5.682
    tube(10,lining,[
       [below(roll-.113),r*.863,r*.872,.745],[below(roll-.066),r*.979,r*.962,.951],
       [below(roll),r,r,1.133],[below(roll+.071),r*.94,r*.967,.775],
       [below(roll+.118),r*.981,r*.971,1.082],[below(roll+.168),r*.911,r*.909,.616]
    ])
    palm(skin,k,style,end,hand)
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
