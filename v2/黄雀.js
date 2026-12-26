// The finch is part of the gardener's skinned mesh. Its feet, flight
// feathers and eyelids follow their own hinges without another draw call.
const {cos,sin,PI,abs}=Math
const plume=c=>[c,5.287],honey=0xf3ad29,sun=0xffd84f,butter=0xffeda1
const cream=0xfff7d4,umber=0x693c29,leg=0x975434
const pair=[-1,1]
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
    [-36,50,44,15],[-8,55,53,19],[18,57,59,25],[39,55,59,29],
    [59,50,55,36],[75,40,49,41],[88,29,38,45],[96,17,27,47],[101,0,1,51]
 ]
 paint(mantle.length-1,36,(a,t,k)=>{
    const [z,w,h,y]=mantle[k],d=sin(a)
    const belly=d-.0041*z
    const tone=belly<-.37?0xfff2bf:belly<.16?0xffe579:belly<.55?sun:belly<.83?0xf6be39:honey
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
          return [s*(x+.5*k+keel+axis*4.8-.65*t*t*k),y+vane,start-len*t+vane*(.18+f*.43),gloss]
       })
    }
    for(const [j,n] of [9,7,6].entries())for(let i=0;i<n;i++)feather(j,i,n)
 }
 b.node('birdhead','finch',0,.078,.055)
 // The nape flows under the shoulders, with soft saffron cheek feathers,
 // a pale chin and a short crown. Elevation is relative to the head pivot.
 const crown=[
    [-31,0,0,2],[-28,20,21,4],[-24,29,33,4],[-17,38,40,3],[-10,44,45,2],
    [-4,47,48,1],[1,49,49,0],[6,50,51,-1],[12,50,51,-1],[18,49,50,-1],
    [24,48,49,-1],[29,46,47,-1],[34,43,44,-2],[39,40,41,-2],[44,35,36,-2],
    [49,28,28,-3],[53,19,19,-3],[55,11,11,-4],[56,0,0,-4]
 ]
 function profile(y){
    const i=crown.findIndex(row=>row[0]>=y)
    const [a,b,c,d]=crown[i-1],[e,f,g,h]=crown[i],k=(y-a)/(e-a)
    return [b+(f-b)*k,c+(g-c)*k,d+(h-d)*k]
 }
 paint(crown.length-1,56,(a,t,j)=>{
    const [y,w,d,k]=crown[j],x=w*sin(a),z=k+d*cos(a)
    const blush=((z-21)/17)**2+((y-1)/10)**2
    const line=y-.079*z
    const shade=y<-.21*z-6&&z>0?0xffe68f:blush<.57?0xff9642:blush<1.25?0xffaf38:
       line<2&&z>5?butter:abs(line-27+.012*(z-28)**2)<2.8&&z>16&&z<45?0xffed90:
       line>22&&z<6||y>42?0xffca39:line<17&&line>10&&z<-9?0xf3b138:sun
    return [x,y,z,shade]
 })
 for(let j=-1;j<=1;j++){
    const x=8*j
    paint(6,8,(a,t)=>{
       const w=sin(PI*t)**.56
       return [x*(1+.4*t)+8*w*cos(a),47-4*abs(j)+5*w*sin(a)+9*sin(PI*t)-3*t+.76*sin(2.9*t),4-(51-7*abs(j))*t,j===0?0xffd651:0xffca38]
    })
 }
 for(const s of pair){
    // Follow the surface around the temple. Flatten only this curved
    // eyelid on a blink. The little catchlight stays inside the iris.
    b.node('finchEye'+s,'birdhead',0,.014,0)
    function iris(x,y,l){
       const [w,h,k]=profile(14+y)
       const a=.678*s+x/49
       return [(w+l)*sin(a),y,k+(h+l)*cos(a)]
    }
    paint(12,28,(a,r)=>{
       const x=9.6*r*cos(a),y=10.58*r*sin(a)
       const c=r>.968?0x824522:r>.856?0x271923:y<-5?0x9a5229:y<-3.8?0x663624:0x191626
       return [...iris(x,y,.63+1.29*(1-r*r)),c]
    })
    for(const [x,y,w] of [[-2.54,3.41,2.46],[2.67,-3.43,.92]]){
       paint(3,14,(a,t)=>[...iris(x+w*t*cos(a),y+w*t*sin(a),2.08),0xfffce9])
    }
    b.at('birdhead')
 }
 // Two short overlapping bills, with the dark gape hinged underneath.
 function bill(upper){
    paint(6,14,(a,t)=>{
       const w=(1-t**1.16),height=sin(a)
       const base=upper?8:0
       const tone=upper?height<0?0x713920:height<.6?0xcb6a25:0xf79a27:height>.2?0x4b271d:0xae4e23
       const width=upper?10.8:8.2
       return [cos(a)*w*width,base+(upper?1.5:-1.38)-t*(upper?5.63:1.47)+height*w*(upper?(height<0?5.76:7.63):3.73),(upper?44:0)+t*(upper?29:27.2),tone]
    })
 }
 bill(true)
 b.node('warble','birdhead',0,.0066,.044)
 bill(false)
}
