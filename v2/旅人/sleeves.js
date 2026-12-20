import {hand} from './hand.js'
import {both,clamp,lerp,bell,spow,smooth,tau,table,spline,offset,mirror,hz,ink,skin,hair,linen,leather,brass} from './pattern.js'
const {sin,cos,abs,max,min,PI}=Math
export function sleeves(b,m){
 const {boy,armX,shoulder,elbow,wrist}=m,shirt=linen(boy?0xe8e0c7:0xeabd67)
 const seam=boy?0x95734e:0x99521f
 for(let s of both){
   const a=s*armX,first=b.parts.length
   // The parent and child rotations must share the physical shoulder
   // pivot. The waist's own origin is far below the armhole.
   b.bone('socket'+s,'waist',a,shoulder,0)
   b.at('arm'+s)
   // The split is low enough for the gathering at the shoulder, high
   // enough to let elbow flexion distribute across both sides of the seam.
   const length=boy?48:50
   const above=(x,y)=>y>elbow+length
   b.bend((x,y)=>above(x,y)?'socket'+s:'elbow'+s,(x,y,z)=>{
     if(above(x,y)){
       let w=clamp((y-elbow-length)/(shoulder-elbow-length+20))
       return boy?.694*w*(1.-.686*(1.-smooth(.0,.354,w))):.286*w
     }
     const t=clamp((elbow+length-y)/(boy?84:94))
     if(!boy)return t+.052*sin(t*tau)
     const hollow=smooth(-9.311,12,z+.16*(x-a)*s)
     const outside=t+.019*sin(t*tau)
     return lerp(outside,t+.066*sin(t*tau),hollow)
   },()=>{
     let profile=boy?
      [[312.13,11.57,12.54],[312.47,15.61,16.22],[313.9,19.19,19.22],
       [317.9,21.18,21.42],[322.3,20.03,20.93],[323.97,19.87,20.51],
       [326,19.82,20.28],[330.62,20.47,20.24],[333.21,19.42,19.92],
       [334.19,17.37,17.88],[335.37,16.7,17.47],[338,17.8,18],[343,18.45,18.93],[348,18.07,18.01],[356,18.64,18.76],[363,18.94,18.98],[374,19.57,19.87],[387,18.26,19.69],[401,17.94,20.01],[419,17.82,22.47],[428,16.66,21.08],[435,14.71,17.65],[440.61,11.97,12.75],[444.3,6.9,7.81],[445.83,.13,.19]]:
      [[270.65,10.6,11.4],[274,11.3,11.56],[279,13.83,14.37],[283,19.68,18.72],[295,21.58,21.92],[309,19.8,20.4],[324,17.6,18.51],[341,16.86,18.6],[353,15.82,17.3],[376,14.79,18.3],[398,14.6,18.9],[409,14.7,19.25],[419,13.4,17.88],[426,10,13],[430,.17,.19]]
     let base=profile[0][0]
     const f=b.loft(profile.map(([y,rx,rz])=>[y,rx,rz,0,a]),shirt,boy?88:92,boy?8:9,1,([x,y,z],u)=>{
       let d=1.38*bell(y-base-14,17)*sin(u*8+.4*cos(u*3)+s*y*.085)
        +.64*bell(y-elbow,23)*sin(u*5+1.8)
        +.77*bell(y-398,23)*cos(5*u+.051*y)
       let p=x-a
       let q=boy?y-351+p*s*.79:y-342-p*s*.93
       d+=(-2.42*bell(q,2.94)+1.73*bell(q-5.34,4.29))*smooth(-.22,.86,cos(u))
       d+=(-1.4*bell(y-elbow+7-z*.87,3.08)+1.03*bell(y-elbow+12-z*.87,4.6))*smooth(.1,.81,-s*sin(u))
       if(boy){
          // Pinch near the armhole and open along the grain towards the elbow.
          const front=smooth(-.51,.69,cos(u))
          // Allow the cloth under the turned cuff to give when the
          // pilot draws the column close to his chest.
          d-=2.87*bell(y-381.91,12.4)*smooth(.33,.947,cos(u))
          const tuck=y-384+p*s*(.49+.081*s)-1.84*s
          d+=(-1.37*bell(tuck,3.91)+.983*bell(tuck-5.3,5.1))*front
          const dart=p*s+6.14-.16*(y-401)+.37*s
          d+=(-1.89*bell(dart,2.36)+.88*bell(dart+3.88,3.18))*bell(y-397,19.6)*front
          const fold=y-346.37+.643*p*s+1.63*s
          d+=(-1.53*bell(fold,2.47)+.814*bell(fold+5.1,3.8))*(1-front)
          // The point of the elbow lifts the cloth, with a little ring
          // of tension just above it and slack drawn under the cuff.
          const shell=smooth(-.06,.84,-cos(u))
          const around=smooth(-.84,.61,s*sin(u))
          d+=shell*(3.22*bell(y-350,6.71)-.88*bell(y-342,2.72)-.833*bell(y-362,3.31))
          const neck=y-372+z*.621+p*.083*s
          const crease=y-360-z*.508-p*.073*s
          d+=around*(-1.823*bell(neck,2.91)+.79*bell(neck-5.4,3.817))
          d+=around*(-1.426*bell(crease,2.22)+1.23*bell(crease+4.07,3.19))
          // Gather a diagonal fold from the gusset into the sleeve.
          const fan=smooth(-.74,.71,s*sin(u))
          const creaseA=y-390.3-.566*z+.099*p*s+.727*s
          const creaseB=y-382.9-.328*z+.046*p*s+.827*s
          const swell=2.84*bell(y-372,19.1)
          d+=fan*(swell-1.729*bell(creaseA,2.293)+.976*bell(creaseA-4.931,4.23))
          d+=fan*(-.976*bell(creaseB,3.2)+1.268*bell(creaseB+4.12,2.97))
          // Narrow folds fan out from the underside of the armhole.
          const pleat=y-402.36+.588*s*p+.16*z+1.32*s
          const pinch=y-373.49+z*.471+.689*s*p-.54*s
          d+=fan*(-1.36*bell(pleat,2.44)+.78*bell(pleat-4.145,4.37))
          d+=shell*(-1.19*bell(pinch,2.18)+.834*bell(pinch+4.41,3.5))
          d*=1-.787*smooth(409,426,y)
       }else{
          // Fullness above the gathering. Two biased folds meet the
          // straight shoulder seam, their lit sides cresting unevenly.
          const side=smooth(-.73,.59,s*sin(u))
          const back=smooth(-.51,.821,-cos(u))
          const seam=y-317.1+.71*z-.296*s*p+2.16*s
          const ridge=y-360.17-.512*z+.574*s*p+1.07*s
          const backFold=y-390.117+.471*s*p+.168*z-1.143*s
          const shoulder=y-407.64+.537*s*p+.119*z
          d+=side*(1.28*bell(y-359,21.4)+1.04*bell(y-399,16.7))
          d+=side*(-1.853*bell(seam,2.86)+1.073*bell(seam+4.9,4.62))
          d+=side*(-1.248*bell(ridge,3.33)+.967*bell(ridge-5.74,5.64))
          d+=back*(-1.371*bell(backFold,2.64)+.897*bell(backFold+4.19,3.37))
          d+=side*(-.911*bell(shoulder,2.48)+.799*bell(shoulder-4.69,3.71))
       }
       let top=smooth(shoulder-5,shoulder+24,y)
       let inset=(boy?8.315:6)*top
       let press=boy?smooth(armX+8,armX-13,x*s)*smooth(shoulder-13,shoulder+19,y):0
       if(boy&&y<350){
         // Turn the rolled fabric back into the sleeve in a single
         // surface. No hard cuff slicing through the elbow while driving.
         const turn=1-smooth(331,350,y),r=smooth(312.2,315,y)
         const angle=u*s,drift=.633*s+.64
         const inward=smooth(-.48,-.78,s*sin(u))
         const outside=1.-inward
         const j=.923*sin(3*u+s*y*.166)+.53*sin(5*u+1.38)
         // A turn of the shirt pulls diagonally across the elbow. The
         // lower edge curls under, the next layer sinks into that fold.
         const notch=y-322.89-.33*p*s-1.72*cos(2*u+drift)
         const turnback=-2.09*bell(notch,1.47)+1.28*bell(notch+2.41,2.96)
         const lift=bell(y-323.62,9.21)*outside
         const rim=outside*(.76*cos(u*2+drift)+.87)
         d=lerp(d,.74*j*r+turnback*lift+.29*rim*r-.242*inward*r,turn)
         const gather=.75*cos(2.17*s+2*u)+.74*sin(4*angle-.813*s)
         y+=turn*(1.13*sin(2*u)+1.52*cos(u)+.037*s*p+gather*r)
         y+=turn*(1.35+2.13*smooth(313,334,y)+.514*s)*outside
       }
       // Dress the cap under the binding. Pull the inner portion of
       // the roll inward and the upper shoulder down into the opening.
       let inner=boy?bell(y-431,11.62)*smooth(-4.26,13.74,-p*s):0
       // Dress the inner face of the sleeve into the armhole. Leave
       // fullness on the outside of the elbow and under the turned cuff.
       const gusset=boy?(5.44*bell(y-370,27.51)+2.84*bell(y-327,20.63))*smooth(.09,.94,-s*sin(u)):2.26*bell(y-287,11.47)*smooth(.064,.963,-s*sin(u))
       const eased=boy&&s>0?7.62*bell(y-371.7,15.12)*smooth(-.109,.739,-cos(u))*smooth(.41,-.34,s*sin(u)):0
       const taper=boy&&s>0?6.72*bell(y-375,15.71)*smooth(.13,.708,-s*sin(u)):0
       return [x+sin(u)*d+s*(gusset+taper)-s*inset,y-(boy?5.84:0)*top-(boy?1.92:0)*press-1.13*inner,(z+d*cos(u)+eased)*(1-.297*press-.082*inner)]
     })
     let fg=(u,y,d=.42)=>offset(f(u*s,y),s*d*sin(u),0,d*cos(u))
     const lines=boy?
       [[[-.83,363],[-.51,358],[-.17,354],[.19,348],[.51,347]],[[-.8,354],[-.49,350],[-.25,349],[.14,345]],[[-.17,386+2*s],[.06,383+2*s],[.367,381+2*s],[.53,379+2*s]],[[-.09,425],[-.198,413],[-.339,401],[-.436,389]]]:
       [[[-.56,333],[-.19,338],[.12,343],[.43,349]],[[-.43,331],[-.06,335],[.16,339]],[[-.67,405],[-.61,382],[-.35,363]]]
     for(let path of lines)b.cut(path.map(([u,y])=>fg(u,y)),.46,seam)
     if(boy){
       for(let k of [314.22,333.47]){
          const edge=b.edge(u=>fg(u,k+.32*sin(3*u),.186),.0,tau,116)
          b.contour(edge,k===314.22?.381:.419,seam,{steps:136})
       }
       for(let [a0,a1] of [[-.64,.752],[1.91,3.36]]){
          const trace=(u,d)=>fg(u,322.89+6.53*sin(u)+1.72*cos(2*u+.633*s+.64)+d,.263)
          b.cut(b.edge(u=>trace(u,0),a0,a1,31),.438,0x916647)
          b.cut(b.edge(u=>trace(u,-1.48),a0+.09,a1-.24,23),.241,0xffedc4)
       }
       b.cut(b.edge(u=>fg(u,320.6-5.42*u+.4*s),-.51,.147,19),.323,0xac8258)
       b.cut(b.edge(u=>fg(u,346.3-13.7*sin(u)-1.47*s),2.45,3.321,21),.413,0x957052)
     }
     for(let j=0;j<(boy?5:7);j++){
       let u=j*tau/7-.21
       if(boy)b.cut([fg(u,335.4),fg(u+.141,338.61),fg(u+.22,344.1+2.3*cos(j*2))],.371,seam)
       else {
           // Pinched silk at the opening. The drawn edge follows the
           // actual swell instead of cutting across the cuff in a chord.
           const end=base+20.9+3.79*cos(j*3.41)
           const line=(q,d=0)=>fg(u-.232*q-.063*sin(q*PI)+d,
              base+7.94+(end-base-7.94)*q,.221)
           b.cut(b.edge(q=>line(q),0,1,14),.347,0xac6328)
           if(j!==2)b.cut(b.edge(q=>line(q,.068),.101,.78,11),.237,0xffda91)
       }
     }
     if(boy){
       b.cut(b.edge(u=>fg(u,370.9-10.36*cos(u),.35),.63,1.79,17),.437,0xa88567)
       b.cut(b.edge(u=>fg(u,361.26+9.12*cos(u),.31),1.287,2.537,17),.42,0x9a784e)
       b.cut(b.edge(u=>fg(u,389.4+10.64*cos(u)-.753*s,.235),1.124,2.737,29),.439,0xa57957)
       b.cut(b.edge(u=>fg(u,382.6+6.51*cos(u)-.73*s,.295),1.709,2.681,22),.342,0x956844)
       b.cut(b.edge(u=>fg(u,375.41+6.031*cos(u)-.733*s,.341),1.957,2.58,22),.236,0xffe8b6)
       b.cut(b.edge(u=>fg(u,356.93+8.81*cos(u),.26),1.665,2.474,17),.314,0xffefcb)
     }
     b.cut(b.edge(y=>fg((boy?-1.39:1.46)+(boy?.156:.27)*sin(.089*y),y),boy?335.14:base+9,shoulder+6,32),.37,seam)
   })
   b.at('elbow'+s)
   if(!boy){
     const trim=b.loft([[270.65,10.365,11.17],[271.31,12.15,12.26],[273.2,12.43,12.49],[277.91,12.69,13.02],[278.6,11.89,12.41]].map(([y,r,d])=>[y,r,d,0,a]),linen(0xf1b747),72,5)
     for(let k of [271.36,277.852])b.contour(b.edge(u=>trim(u,k)),.394,0x9e5523)
     // Cover the raw edge with a running stitch. Keep the thread and
     // the little shell button attached to the same sleeve bone.
     for(let j=0;j<26;j++){
        let u=j*tau/26
        b.cut(b.edge(t=>offset(trim(t,272.869+.149*sin(4*t)),.127*sin(t),0,.127*cos(t)),u,u+.132,4),.172,0xffdda2)
     }
     b.ball(a+s*12.414,274.684,0,1.121,2.368,2.371,linen(0xffdf96))
     for(let d of [-1,1])b.ball(a+s*13.487,274.684+.612*d,0,.189,.266,.261,ink(0xa5652e),null,14,8)
     b.rod([a+s*13.583,274.089,0],[a+s*13.583,275.286,0],.105,linen(0xffe8bc))
   }
   // Shift the gathers as a single piece, including the drawn seams
   // and covered button. Leave the wrist free to pronate at the handrail.
   for(const {g} of b.parts.slice(first)){
      const pts=g.attributes.position
      for(let i=0;i<pts.count;i++){
         const y=pts.getY(i)
         const offset=boy?-6.48*smooth(412,339,y):(-5.86+.943*smooth(-.6,11,pts.getZ(i)))*smooth(399,287,y)
         pts.setY(i,y+offset)
      }
      g.computeVertexNormals()
   }
   hand(b,m,s)
 }
}
export function grasp(nodes,s,g=0,rest=.16){
 nodes['thumb'+s].position.y=-.025*(nodes.pouch?1.065:.967)
 nodes['palm'+s].position.x=-s*g*.00807*(nodes.pouch?1:.967/1.065)
 for(let i=0;i<4;i++){
    const key='finger'+s+'_'+i
    const lead=[.501,.953,1.439,1.85][i]
    const lean=rest*lead+(s<0?-.013:.014)*[.3,.55,-.81,.67][i]
    // Cup the metacarpals into the grip before the middle and terminal
    // joints close. The web of each pair of fingers follows its base.
    nodes[key].position.x=s*(.0008-g*[.00928,.01026,.01071,.01073][i]*(nodes.pouch?1:.967/1.065))
    nodes[key].rotation.set([-.091,-.019,.035,.123][i]*(1-g),s*[.161,.093,-.024,-.141][i]*(1-g),-s*lerp(lean,[.867,.914,.918,.838][i],g))
    nodes[key+'b'].rotation.z=-s*lerp([.218,.382,.489,.562][i],[.996,1.155,1.044,.915][i],g)
    nodes[key+'c'].rotation.z=-s*lerp([.183,.231,.291,.337][i],[.848,.886,.972,.946][i],g)
 }
 nodes['thumb'+s].rotation.set(-.081-g*.479,s*lerp(-.12,-.164,g),-s*lerp(.086,.91,g))
 nodes['thumbTip'+s].rotation.set(.23+.191*g,0,s*lerp(.18,.093,g))
}
