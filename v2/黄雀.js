// The finch is part of the gardener's skinned mesh. Its feet, flight
// feathers and eyelids follow their own hinges without another draw call.
const {cos,sin,PI,abs}=Math
const plume=c=>[c,5.287],honey=0xf3ad29,sun=0xffd84f,butter=0xffeda1
const cream=0xfff7d4,umber=0x693c29,ink=0x231b24,leg=0x975434
const pair=[-1,1]
export function songbird(b){
 // Work in millimetres for the barbs and the tiny scales on the feet.
 const oval=(ink,x,y,z,w,h,d,roll=0,pan=0,n=12)=>b.ball(.001*x,.001*y,.001*z,.001*w,.001*h,.001*d,plume(ink),[roll,pan,0],n,Math.max(5,n>>1))
 const hull=(c,rows)=>b.shell(rows.map(r=>r.map(a=>.001*a)),plume(c),20)
 // Each flight feather has a slightly vaulted vane and a tapered quill.
 function vane(s,c,x,y,z,w,h,len,sweep,rise){
    b.patch(7,8,(u,t)=>{
       const a=u*2*PI
       const width=(.03+sin(t*PI)**.51)*(.78+.33*t)
       return [.001*s*(x+t*sweep+cos(a)*w*width),.001*(y+rise*t+h*width*sin(a)+2.6*sin(PI*t)),.001*(z-len*t)]
    },plume(c))
 }
 b.node('perch','trunk',.519,.919,.026)
 for(const s of pair){
    b.node('footlet'+s,'perch',.023*s,0,.002*s)
    b.rod([0,.003,0],[0,.047,-.013],.0038,plume(leg),.0049,7)
    b.rod([0,.046,-.013],[0,.069,.004],.0049,plume(leg),.004,7)
    for(const k of [-1,0,1,2]){
       const back=k===2,dx=back?0:k*.012,reach=back?-.017:k?.022:.029
       b.tube([[0,.005,0],[dx*.49,.005,reach*.55],[dx,.001,reach],[dx,-.005,reach*1.09]],.0022,plume(leg),5,5)
       b.rod([dx,-.005,reach*1.09],[dx,-.009,reach],.0018,plume(umber),.0002,5)
    }
 }
 b.node('finch','perch',0,.052,-.009)
 // A low belly, a higher nape and a continuous, swept mantle.
 hull(sun,[[-16,1,1,18],[-10,31,47,6],[2,46,78,-6],[18,55,92,-12],[36,58,91,-8],[56,55,74,3],[71,47,61,18],[86,36,45,32],[96,12,22,40],[99,0,0,40]])
 oval(cream,0,24,28,52,46,66,-.39,0,22)
 oval(honey,0,45,-35,47,24,74,-.353,0,16)
 b.node('fanTail','finch',0,.014,-.073)
 for(let k=-2;k<=2;k++){
    const a=abs(k)
    vane(1,a===2?umber:a===1?0xae662b:0xd99a31,4*k,4-a*1.91,0,9,3.44,132-a*8,9*k,-19-a*2)
    vane(1,a===2?butter:0xefad39,12*k,1-a*1.87,-101+a*5,6,2.14,24-a*2,k,-5)
 }
 for(const s of pair){
    b.node('winglet'+s,'finch',.043*s,.055,.019)
    oval(0xe8a12f,s*4,-11,-31,17,35,60,-.217,s*.098,17)
    b.node('primaries'+s,'winglet'+s,.004*s,-.008,-.036)
    const colours=[0x44323a,0x563630,0x80432a,0x95532c,0xb06532,0xd48c34,0xe5a133]
    for(let k=0;k<7;k++){
       const y=12-k*5.5,z=8-k*3,l=153-4*k-1.83*k*k
       vane(s,colours[k],3,y,z,5.7,9,l,1.6-.37*k,-21-4.2*k)
       vane(s,k<2?butter:0xf6bd56,8,y-9-k*1.5,z-l*.55,1.4,1.73,l*.266,-.13,-7-1.4*k)
    }
    for(let k=0;k<6;k++){
       const t=k*.2
       vane(s,k<3?0xb66428:0xe9962e,11,16-7*k,24,6,10,107-40*t,3-6*t,-16-k*3)
       vane(s,butter,16,3-6.7*k,-36+4*k,2.41,6,17-3*t,1,-6-1.63*k)
       vane(s,k<2?0xf2a324:sun,15,14-6*k,29,6.6,8,57-13*t,3,-12-2.7*k)
    }
    b.at('winglet'+s)
    oval(sun,s*13,-3,-18,13,28,39,-.35,s*.081,16)
    for(let i=0;i<4;i++)oval(i%2?0xffeb87:butter,s*(22+i%2*2),7-7*i,-29+i*3,3.5,6,19-i*2,-.429,0,10)
 }
 b.node('birdhead','finch',0,.078,.055)
 // One continuous crown. Warm auriculars, pale throat and a dark eye line.
 hull(sun,[[-27,0,0],[-20,34,34,3],[-5,46,47,3],[12,51,53],[29,48,48,-1],[43,40,41,-3],[54,27,28,-3],[59,11,11,-5],[60,0,0,-5]])
 oval(butter,0,-.7,19,43,28,39,-.08,0,18)
 for(let j=-1;j<=1;j++)oval(j===0?0xffdf66:0xf9c23b,8*j,51,-18,7,5.6,28-6*abs(j),.057,.19*j,10)
 for(const s of pair){
    oval(0xf5a136,s*41,2,18,10,11,17,.32,.38*s,14)
    oval(0xffbc47,s*42,4,19,11,9,16,.32,.38*s)
    oval(0xd48424,s*41,17,17,5,5,20,.092,-.479*s)
    oval(0xffeb92,s*35.4,31,21.4,5.6,3.49,18,.147,-.612*s)
    oval(0xffdb62,s*37,18,30,8.5,12.8,13,0,-.764*s,14)
    b.node('finchEye'+s,'birdhead',.037*s,.017,.031)
    oval(ink,1*s,0,1,9.7,11,11,0,-.69*s,17)
    oval(0x914623,3*s,-5,4,7.7,4,7)
    oval(0x170f16,4*s,1,4,8,8,9,0,0,14)
    oval(0xfffdeb,8*s-2,4,10,3.3,3.2,3.1)
    b.at('birdhead')
 }
 // The two mandibles pivot independently at the gape.
 b.rod([0,.011,.041],[0,.009,.088],.0122,plume(0xc17125),.0008,9)
 oval(0xffb136,0,15,60,9,6,20,.237,0,12)
 b.node('warble','birdhead',0,.008,.045)
 b.rod([0,0,0],[0,-.004,.038],.0084,plume(umber),.0005,9)
}
