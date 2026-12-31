// The finch is part of the gardener's skinned mesh. Its feet, flight
// feathers and eyelids follow their own hinges without another draw call.
const {cos,sin,PI,abs}=Math
const plume=c=>[c,5.287],honey=0xf3ad29,sun=0xffd84f,butter=0xffeda1
const cream=0xfff4c4,umber=0x693c29,leg=0xa25c35
const pair=[-1,1]

// Let the inner flight feathers follow the curve of the back at rest.
// Roll them into the wing plane before extending the tip into the air.
export function spreadWing(b,s,open,stroke,drag=0,beat=0){
 const closed=1-open,bend=(beat-drag)*open
 const up=Math.max(0,bend)
 b['winglet'+s].rotation.set(-.046+.18*open,s*(.137-(1.51+.09*drag)*open+.068*up),s*(.078*closed+stroke),'ZXY')
 b['cover'+s].rotation.z=s*(.116*closed+(1.367+.109*drag)*open-.096*up)
 b['shield'+s].scale.set(1-.37*open,1-.192*open,1-.19*open)
 const flight=b['primaries'+s]
 // Fold at the wrist during recovery, then let the tips catch up.
 flight.rotation.set(-.04+(.175-.139*drag)*open,s*(.259*closed+.43*bend-.135*up-.061*open),s*(.153*drag-.048)*open,'XYZ')
 flight.scale.set(1,.701+.944*open-.101*up,.831+.216*open-.03*up)
 // The long leading quills meet the air before the inner vanes. They
 // flex around the wrist, fan on recovery and close on the power stroke.
 for(let i=0;i<9;i++){
    const f=i/8,tip=1-f
    const pin=b['pin'+s+i]
    pin.rotation.set((.5-f)*(.208*bend+.079*open),
       s*(.297*tip*bend-.185*open*drag*tip*tip),
       s*(.216*bend+.098*open*beat+.067*drag*open)*tip,'YXZ')
 }
}
export function songbird(b){
 // Work in millimetres for the barbs and the tiny scales on the feet.
 // Paint colour across the actual loft. No intersecting cheek, breast
 // or eye spheres. A shade change leaves the contour uninterrupted.
 function paint(rows,n,point){
    const colors=[]
    return b.patch(rows,n,(s,t,j,i)=>{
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
    b.node('toes'+s,'footlet'+s)
    for(const k of [-1,0,1,2]){
       const back=k===2,dx=back?0:k*.012,reach=back?-.017:k?.022:.029
       b.tube([[0,.005,0],[dx*.49,.005,reach*.55],[dx,.001,reach],[dx,-.005,reach*1.09]],.0022,plume(leg),5,5)
       b.rod([dx,-.005,reach*1.09],[dx,-.009,reach],.0018,plume(umber),.0002,5)
    }
 }
 b.node('finch','perch',0,.052,-.009)
 // Each section follows the slope of the mantle down to the rump.
 const mantle=[
    [-126,0,0,5],[-110,13,11,9],[-87,29,22,11],[-62,41,34,14],
    [-36,49,46,18],[-8,56,57,24],[18,59,65,29],[39,58,65,31],
    [59,55,59,33],[75,49,51,34],[88,41,42,35],[98,31,31,36],
    [104,21,21,37],[107,11,11,37],[108,0,0,37]
 ]
 paint(mantle.length-1,36,(a,t,k)=>{
    const [z,w,h,y]=mantle[k],d=sin(a)
    const belly=y+h*d-.34*z+2.4*cos(7*a+.09*z)
    const tone=belly<4?cream:belly<17?0xffed98:belly<31?0xffe472:
       belly<52?sun:belly<73?0xf7c13c:honey
    // Scoop out the upper breast under the pivot. The cheeks must
    // remain visible when the head tips forward to inspect the hand.
    return [w*cos(a),y+h*d,z,tone]
 })
 b.node('fanTail','finch',0,.014,-.075)
 // Five slim rectrices, with pale outer edges and a shallow notch.
 for(let k=-2;k<=2;k++){
    const a=abs(k)
    paint(13,8,(u,t)=>{
       const w=.036+sin(t*PI)**.368
       const c=t>.89?butter:a===2&&cos(u)*k>1.1?0xffe99a:t<.42?0xecad34:a===2?0x603b33:a===1?0x8f5029:0xb7712e
       return [k*(5.4+6.9*t)+cos(u)*w*8,6-a*(3.1+1.7*t)+sin(u)*w*2.12-42*t+31*t*t,-(97+8*a)*t,c]
    })
 }
 for(const s of pair){
    // The coverts and remiges roll out together. Turning the folded
    // wing at the shoulder exposes the full span of the leading edge.
    b.node('winglet'+s,'finch',.04*s,.054,.02)
    b.node('cover'+s,'winglet'+s)
    b.node('shield'+s,'cover'+s)
    const bow=[
       [30,-19,-12,1,2],[23,-9,-11,13,16],[9,0,-11,19,25],
       [-12,2,-10,22,30],[-32,3,-9,20,29],[-46,2,-10,15,21],
       [-57,2,-11,9,14],[-64,2,-13,5,8],[-67,2,-15,1,1]
    ]
    paint(bow.length-1,24,(a,t,k)=>{
       const [z,x,y,w,h]=bow[k]
       const down=t+.083*sin(a)-.028*cos(4*a)
       return [s*(x+cos(a)*w),y+sin(a)*h,z,down<.28?0xffdf73:down<.59?sun:0xf7bc33]
    })
    b.node('primaries'+s,'cover'+s,.007*s,-.013,-.055)
    // Overlap individual asymmetrical vanes. The outer row has a long
    // curved leading edge, the inner row closes against the mantle.
    function feather(layer,k,n){
       const f=k/(n-1),long=layer===0,bow=sin(f*PI)
       if(long)b.node('pin'+s+k,'primaries'+s)
       else if(k===0)b.at('primaries'+s)
       const start=long?21:layer===1?35:42
       const len=long?[131,149,153,144,129,113,94,73,55][k]:layer===1?99+9*bow-34*f:[58,72,79,67,57,43][k]
       const tint=long?[0x4f3434,0x654137,0x6c4131,0x7a4a33,0x925936,0xa16133,0xbd7734,0xd49537,0xdfa22e][k]:
          layer===1?0xc4802b:0xf7b52c
       paint(12,8,(a,t)=>{
          const axis=sin(t*PI),edge=axis**(long?.521:.693)
          const width=sin(a)
          const vane=(long?10.7:9.51+1.74*bow)*width*edge
          const keel=cos(a)*edge*(long?3.27:2.64-.74*bow)
          const y=(f-.5)*(long?35+31*t*t:48)*(1-.57*(1-t)**4)-2-7*axis+sin(3*f)*3
          const x=layer===0?3.6:layer===1?7.5:11.5-10.8*(1-t)**3-2*f+1.1*bow
          // Barred secondaries show one broken, creamy line when the
          // primaries fold. The short down blends into the shoulder.
          const gloss=t<.25?0xf8c13b:long?(width<-.66&&t<.915?0xd49949:t>.965?0x543439:tint):
             layer===1?(t>.76+.062*bow?(k===0||k===6?0xdc872d:butter):tint):
             (t>.84?0xffe887:width<-.66?0xf6bd37:sun)
          const sweep=7.1*(2*f-1)**2*(1-.65*t*t)+(long?8.9*t**3*(1-f):0)
          return [s*(x+.61*k+keel+axis*5.9-.92*t*t*k-sweep),y+vane,start-len*t+vane*(.21+f*.38),gloss]
       })
    }
    for(const [j,n] of [9,7,6].entries())for(let i=0;i<n;i++)feather(j,i,n)
    // Short underwing coverts bridge the shoulder and the bases of
    // the primaries on the upstroke. Leave the dark tips exposed.
    for(let k=0;k<5;k++)paint(8,6,(a,t)=>{
       const w=sin(PI*t)**.62,f=k-2
       const edge=sin(a)*w
       return [s*(-1.7-6.3*w+3.75*w*cos(a)+.43*f*f),
          -4+f*(5.4+6.7*t)+12.3*edge-4*w,
          48-(85-4*f*f-5*f)*t+4*edge,t<.61?0xf8bf39:t<.83?0xffdd70:0xe49b37]
    })
 }
 b.node('birdhead','finch',0,.085,.055)
 // The nape flows under the shoulders, with soft saffron cheek feathers,
 // a pale chin and a short crown. Elevation is relative to the head pivot.
 const crown=[
    [-35,0,0,2],[-31,23,24,3],[-26,33,35,3],[-19,41,42,3],[-12,46,48,2],
    [-6,49,51,1],[1,51,53,0],[6,52,54,-1],[12,52,54,-1],[18,51,53,-1],
    [24,49,52,-2],[29,47,50,-3],[34,44,47,-4],[39,40,43,-5],[44,35,38,-6],
    [48,28,31,-7],[51,20,23,-8],[53,12,14,-9],[54,0,0,-9]
 ]
 function profile(y){
    const i=crown.findIndex(row=>row[0]>=y)
    const [a,b,c,d]=crown[i-1],[e,f,g,h]=crown[i],k=(y-a)/(e-a)
    return [b+(f-b)*k,c+(g-c)*k,d+(h-d)*k]
 }
 const neck=paint(crown.length-1,56,(a,t,j)=>{
    const [y,w,d,k]=crown[j],x=w*sin(a),z=k+d*cos(a)
    const blush=((z-19)/17)**2+((y+1)/9)**2
    const line=y+.013*(z-19)**2
    // Feather the ochre under the crown into the back instead of
    // drawing a circular colour boundary around the head.
    const fall=Math.min(1,Math.max(0,(38-y+4*sin(7*a)+2*cos(13*a))/37))
    const nape=0xffd046-0x10000*Math.round(7*fall)-0x100*Math.round(19*fall)-Math.round(18*fall)
    const shade=blush<.56?0xff8c39:blush<1.32?0xffb145:
       y<1&&z>40?0xffdf65:line<5?0xffe777:y<17&&z>35?0xffdb59:
       abs(y-30+.016*(z-29)**2)<3.3&&z>4&&z<47?0xffed97:
       z<0?nape:y>37?0xffc837:sun
    const fluff=Math.max(0,1-((y+14)/21)**2)*Math.max(0,-cos(a))
    return [x,y-fluff*(3+2*sin(11*a)),z-2.5*fluff,shade]
 })
 // Comb the down towards the mantle. Keep the brow and cheek normals
 // intact so the eye highlights survive a turn into the light.
 const {normal,position}=neck.attributes
 for(let i=0;i<normal.count;i++){
    const z=position.getZ(i),y=position.getY(i)
    const w=z>=0?Math.min(1,z*38,-y*48):Math.min(1,-z*29,(.029-y)*32)
    if(w<=0)continue
    const x=normal.getX(i),u=normal.getY(i)*(1-w)+(z>=0?.24:.42)*w,v=normal.getZ(i)
    const r=Math.hypot(x,u,v)
    normal.setXYZ(i,x/r,u/r,v/r)
 }
 for(let j=-1;j<=1;j++){
    const x=8.2*j
    paint(8,8,(a,t)=>{
       const w=sin(PI*t)**.56
       return [x*(1+.58*t)+11*w*cos(a)-18*t*t,48-3*abs(j)+3*w*sin(a)+9*sin(PI*t)+8*t*t+3*j*t,11-(61-9*abs(j))*t,j===0?0xffdf63:0xffce3d]
    })
 }
 for(const s of pair){
    // Follow the surface around the temple. Flatten only this curved
    // eyelid on a blink. The little catchlight stays inside the iris.
    b.node('finchEye'+s,'birdhead',0,.014,0)
    function iris(x,y,l){
       const [w,h,k]=profile(14+y)
       const a=.689*s+x/52
       return [(w+l)*sin(a),y,k+(h+l)*cos(a)]
    }
    paint(12,28,(a,r)=>{
       const x=10.97*r*cos(a),y=11.14*r*sin(a)+.086*s*x
       const c=r>.968?(y<0?0xffde88:0x97511e):r>.856?0x271923:y<-5?0xb26232:y<-3.8?0x663624:0x191626
       return [...iris(x,y,.63+1.29*(1-r*r)),c]
    })
    for(const [x,y,w] of [[-3.06,3.62,2.97],[2.67,-3.43,1.33]]){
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
       const width=upper?14.9:12.58
       return [cos(a)*w*width,base+(upper?1.73:-1.38)-t*t*(upper?6.12:1.85)+height*w*(upper?(height<0?5.76:8.84):4.68),(upper?46:0)+t*(upper?30:28),tone]
    })
 }
 bill(true)
 b.node('warble','birdhead',0,.0066,.046)
 bill(false)
}
