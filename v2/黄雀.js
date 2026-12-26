// The finch is part of the gardener's skinned mesh. Its feet, flight
// feathers and eyelids follow their own hinges without another draw call.
const {cos,sin,PI,abs}=Math
const plume=c=>[c,5.287],honey=0xf3ad29,sun=0xffd84f,butter=0xffeda1
const cream=0xfff4c4,umber=0x693c29,leg=0xa25c35
const pair=[-1,1]

// Let the inner flight feathers follow the curve of the back at rest.
// Roll them into the wing plane before extending the tip into the air.
export function spreadWing(b,s,open,stroke,drag=0,beat=0){
 const closed=1-open
 b['winglet'+s].rotation.set(-.041+.183*open,s*(.125-1.635*open),s*(.078*closed+stroke),'ZXY')
 b['cover'+s].rotation.z=s*(.13*closed+(1.34+.124*drag)*open)
 const flight=b['primaries'+s]
 flight.rotation.set(-.037+.221*open,s*(.232*closed-(.48*(drag-beat)+.061)*open),s*.17*drag*open,'XYZ')
 flight.scale.set(1,.638+.98*open,.826+.22*open)
}
export function songbird(b){
 // Work in millimetres for the barbs and the tiny scales on the feet.
 // Paint colour across the actual loft. No intersecting cheek, breast
 // or eye spheres. A shade change leaves the contour uninterrupted.
 function paint(rows,n,point){
    const colors=[]
    b.patch(rows,n,(s,t,j,i)=>{
       const [x,y,z,c]=point(2*PI*s,t,j,i)
       colors.push(c)
       return [.001*x,.001*y,.001*z]
    },plume(colors))
 }
 b.node('perch','trunk',.519,.919,.026)
 for(const s of pair){
    b.node('footlet'+s,'perch',.02*s,0,.003*s)
    b.rod([0,.003,0],[-s*.002,.04,-.014],.00284,plume(leg),.004,7)
    b.rod([-s*.002,.04,-.014],[0,.075,.007],.0042,plume(leg),.0039,7)
    for(const k of [-1,0,1,2]){
       const back=k===2,dx=back?0:k*.012,reach=back?-.017:k?.022:.029
       b.tube([[0,.005,0],[dx*.49,.005,reach*.55],[dx,.001,reach],[dx,-.005,reach*1.09]],.0022,plume(leg),5,5)
       b.rod([dx,-.005,reach*1.09],[dx,-.009,reach],.0018,plume(umber),.0002,5)
    }
 }
 b.node('finch','perch',0,.052,-.009)
 // Each section follows the slope of the mantle down to the rump.
 const mantle=[
    [-126,0,0,4],[-110,12,10,9],[-87,27,22,10],[-62,42,33,13],
    [-36,51,45,15],[-8,58,55,19],[18,60,59,25],[39,58,59,29],
    [59,53,57,36],[75,44,51,42],[88,33,43,47],[98,22,33,52],[103,0,1,54]
 ]
 paint(mantle.length-1,36,(a,t,k)=>{
    const [z,w,h,y]=mantle[k],d=sin(a)
    const belly=d-.0063*z+.044*cos(7*a+.09*z)
    const tone=belly<-.54?cream:belly<-.31?0xffefaa:belly<-.14?0xffe478:belly<.44?sun:belly<.83?0xf6be39:honey
    return [w*cos(a),y+h*d,z,tone]
 })
 b.node('fanTail','finch',0,.014,-.075)
 // Five slim rectrices, with pale outer edges and a shallow notch.
 for(let k=-2;k<=2;k++){
    const a=abs(k)
    paint(13,8,(u,t)=>{
       const w=.036+sin(t*PI)**.34
       const c=t>.915?butter:a===2&&cos(u)*k>1.1?0xffe99a:t<.45?0xecad34:a===2?0x714334:a===1?0x9e5a27:0xd58426
       return [k*(4.7+7*t)+cos(u)*w*8,5-a*2.5+sin(u)*w*2.46-22*t+3*t*t,-(106+4*a)*t,c]
    })
 }
 for(const s of pair){
    // The coverts and remiges roll out together. Turning the folded
    // wing at the shoulder exposes the full span of the leading edge.
    b.node('winglet'+s,'finch',.04*s,.054,.02)
    b.node('cover'+s,'winglet'+s)
    const bow=[
       [27,-19,-12,1,2],[20,-9,-10,12,16],[6,-2,-10,17,24],
       [-12,1,-9,20,28],[-32,3,-9,19,28],[-51,3,-10,16,23],
       [-67,4,-11,8,16],[-82,4,-14,5,11],[-89,4,-16,1,1]
    ]
    paint(bow.length-1,24,(a,t,k)=>{
       const [z,x,y,w,h]=bow[k]
       return [s*(x+cos(a)*w),y+sin(a)*h,z,t<.32?sun:t<.63?0xf7bc31:honey]
    })
    b.node('primaries'+s,'cover'+s,.007*s,-.013,-.055)
    // Overlap individual asymmetrical vanes. The outer row has a long
    // curved leading edge, the inner row closes against the mantle.
    function feather(layer,k,n){
       const f=k/(n-1),long=layer===0,bow=sin(f*PI)
       const start=long?21:layer===1?35:42
       const len=long?135+15*bow-81*f**1.58:layer===1?93+9*bow-29*f:62+14*bow-17*f
       const tint=long?[0x4f3434,0x654137,0x6c4131,0x7a4a33,0x925936,0xa16133,0xbd7734,0xd49537,0xdfa22e][k]:
          layer===1?0xc4802b:0xf7b52c
       paint(12,8,(a,t)=>{
          const axis=sin(t*PI),edge=axis**.395
          const width=sin(a)
          const vane=(long?11:12)*width*edge
          const keel=cos(a)*edge*1.92
          const y=(f-.5)*(long?37+21*t:47)-1-4.3*axis+sin(3*f)*2
          const x=layer===0?3.6:layer===1?7.5:11.9-8.7*(1-t)**3-1.23*f
          // Barred secondaries show one broken, creamy line when the
          // primaries fold. The short down blends into the shoulder.
          const gloss=long?(width<-.66&&t<.866?0xc38333:tint):
             layer===1?(t>.76+.075*f?(k===0||k===6?0xe3a23b:butter):tint):
             (t>.916?0xffcf3c:sun)
          const sweep=6*(2*f-1)**2*(1-t*t)
          return [s*(x+.5*k+keel+axis*4.8-.65*t*t*k-sweep),y+vane,start-len*t+vane*(.18+f*.43),gloss]
       })
    }
    for(const [j,n] of [9,7,6].entries())for(let i=0;i<n;i++)feather(j,i,n)
 }
 b.node('birdhead','finch',0,.078,.055)
 // The nape flows under the shoulders, with soft saffron cheek feathers,
 // a pale chin and a short crown. Elevation is relative to the head pivot.
 const crown=[
    [-35,0,0,2],[-31,22,23,4],[-26,33,34,4],[-19,41,41,3],[-12,47,47,2],
    [-6,51,50,1],[1,53,52,0],[6,54,53,-1],[12,54,53,-1],[18,53,52,-1],
    [24,51,51,-1],[29,49,49,-1],[34,46,46,-2],[39,42,43,-2],[44,37,39,-2],
    [49,30,31,-3],[54,21,22,-3],[56,12,13,-4],[57,0,0,-4]
 ]
 function profile(y){
    const i=crown.findIndex(row=>row[0]>=y)
    const [a,b,c,d]=crown[i-1],[e,f,g,h]=crown[i],k=(y-a)/(e-a)
    return [b+(f-b)*k,c+(g-c)*k,d+(h-d)*k]
 }
 paint(crown.length-1,56,(a,t,j)=>{
    const [y,w,d,k]=crown[j],x=w*sin(a),z=k+d*cos(a)
    const blush=((z-25)/15)**2+((y+1)/9)**2
    const line=y+.16*z
    const shade=blush<.46?0xff9050:blush<1.24?0xffb754:
       line<-5&&z>1?cream:line<5&&z>1?butter:line<12&&z>4?0xffe782:
       abs(y-34+.025*(z-34)**2)<2.6&&abs(x)>21&&abs(x)<37?0xffea80:
       y>37?0xffcb39:sun
    return [x,y,z,shade]
 })
 for(let j=-1;j<=1;j++){
    const x=7.2*j
    paint(6,8,(a,t)=>{
       const w=sin(PI*t)**.56
       return [x*(1+.72*t)+10*w*cos(a)-13*t*t,49-6*abs(j)+4*w*sin(a)+11*sin(PI*t)+4*t*t+3*j*t,8-(52-8*abs(j))*t,j===0?0xffd54a:0xffce3d]
    })
 }
 for(const s of pair){
    // Follow the surface around the temple. Flatten only this curved
    // eyelid on a blink. The little catchlight stays inside the iris.
    b.node('finchEye'+s,'birdhead',0,.014,0)
    function iris(x,y,l){
       const [w,h,k]=profile(14+y)
       const a=.63*s+x/53
       return [(w+l)*sin(a),y,k+(h+l)*cos(a)]
    }
    paint(12,28,(a,r)=>{
       const x=10.46*r*cos(a),y=11.62*r*sin(a)
       const c=r>.968?0x824522:r>.856?0x271923:y<-5?0x9a5229:y<-3.8?0x663624:0x191626
       return [...iris(x,y,.63+1.29*(1-r*r)),c]
    })
    for(const [x,y,w] of [[-2.74,3.61,2.82],[2.67,-3.43,1.15]]){
       paint(3,14,(a,t)=>[...iris(x+w*t*cos(a),y+w*t*sin(a),2.08),0xfffce9])
    }
    b.at('birdhead')
 }
 // Two short overlapping bills, with the dark gape hinged underneath.
 function bill(upper){
    paint(6,14,(a,t)=>{
       const w=(1-t**1.57),height=sin(a)
       const base=upper?8:0
       const tone=upper?height<0?0x713920:height<.6?0xcb6a25:0xf79a27:height>.2?0x4b271d:0xae4e23
       const width=upper?12.8:10.65
       return [cos(a)*w*width,base+(upper?1.5:-1.38)-t*t*(upper?5.63:1.47)+height*w*(upper?(height<0?5.76:7.63):3.73),(upper?46:0)+t*(upper?22:20),tone]
    })
 }
 bill(true)
 b.node('warble','birdhead',0,.0066,.046)
 bill(false)
}
