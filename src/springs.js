import {lipRadius} from './loggia.js'
const {PI,sin,cos}=Math
const sand=0xe5be89,marble=0xfff3d2,shade=0x61422e,turquoise=0x3f846e,bronze=0xb18346
export function springHeads({polar,frame,face,box,beam,channel,solid,windowAt,cyl,waterAngles}){
 // Water is held in a shallow spring before the first drop. The same
 // three arches serve the aqueducts under the residential terrace.
 const rosette=(f,a,z,centre,r,sign)=>{
   const pos=(t,k,d)=>f(k*r*cos(t*PI/8),centre+k*r*sin(t*PI/8),z+sign*d),n=polar(sign,a,0)
   for(let j=0;j<16;j++){
     face(pos(j,1.16,0),pos(j+1,1.16,0),pos(j+1,1.16,.055),pos(j,1.16,.055),shade,4)
     face(pos(j,1.16,.055),pos(j+1,1.16,.055),pos(j+1,1.,.055),pos(j,1.,.055),bronze,4,1.,n)
     face(pos(j,1.,.052),pos(j+1,1.,.052),pos(0,0,.052),null,turquoise,4,1,n)
     let k=j%2?.408:.843,h=j%2?.843:.408
     face(pos(j,k,.06),pos(j+1,h,.06),pos(0,0,.094),null,marble,4,j%2?.84:1,n)
   }
 }
 const outlet=(a,r,y,w,h,garden)=>{
    const f=frame(polar(r,a,y),a),span=w/3,d=garden?.534:1.128
    const fnt=polar(1,a,0)
    box(f(0,.5*h,-d*.5),w+.802,h+.29,d,0xf1ddbd,a,0)
    box(f(0,h*.94,-d*.5),w+.943,.162,d+.123,marble,a,1)
    box(f(0,h+.164,-d*.5),w+.762,.118,d+.013,sand,a)
    // An open dark recess, inset stone arch and little low submerged weir.
    for(let j=-1;j<=1;j++){
       let x=j*span,b=span*.322,t=h-.45*b-.189
       windowAt(f(x,.115,.013),a,2*b,t-.115,0x173639)
       for(let side of [-1,1]){
         box(f(x+(b+.06)*side,t*.5,.073),.12,t,.173,sand,a,1)
         box(f(x+(b+.07)*side,t-.012,.079),.179,.082,.213,marble,a,1)
       }
       const pt=(i,R,z)=>f(x+R*cos(i*PI/10),t+R*sin(i*PI/10),z)
       for(let k=0;k<10;k++){
          let y=k+.99,u=b+.128
          face(pt(k,b,.15),pt(y,b,.15),pt(y,u,.15),pt(k,u,.15),k==4||k==5?sand:marble,1,.91+.073*cos(k*1.49),fnt)
          face(pt(k,b,.003),pt(y,b,.003),pt(y,b,.15),pt(k,b,.15),sand,1,.73)
          face(pt(k,u,.003),pt(y,u,.003),pt(y,u,.15),pt(k,u,.15),sand,1)
       }
       for(let i=-1;i<=1;i++){
          let k=1-.063*i*i
          box(f(x+i*b*.4,k*(t+b-.098)*.5+.089,.081),.035,(t+b-.098)*k,.038,0x5b7662,a,4)
       }
    }
    for(let i of [-1,1]){
       let x=i*(w/2+.263)
       box(f(x,h*.43,.015),.378,h*.95,.544,sand,a)
       box(f(x,h*.93,.04),.482,.142,.645,marble,a,1)
       box(f(x,h+.113,.022),.349,.195,.392,0xa7a269,a)
    }
    if(garden){
       box(f(0,.237,-d-.072),w+.994,.294,.23,sand,a,1)
       box(f(0,h*.517,-d-.027),w+.2,.175,.11,turquoise,a,4)
       for(let x of [-2.31,2.31])box(f(x,h*.5,-d-.062),.33,h+.35,.198,marble,a,1)
       rosette(f,a,-d-.118,.695,.347,-1)
    }
 }
 for(let a of waterAngles){
   // Inner side of the headwall looks onto the grass and path.
   let f=frame(polar(49.785,a,30),a)
   outlet(a,49.785,30,4.11,1.124,true)
   box(f(0,.192,.689),4.942,.32,1.549,0x579388,a,4)
   channel(f(0,.45,.729),4.484,1.494,a)
   solid(f(0,.075,.362),5.198,2.18,1.29,a)
   for(let s of [-1,1]){
     box(f(2.444*s,.342,.689),.472,.66,1.692,marble,a,1)
     box(f(2.444*s,.691,.689),.509,.115,1.701,sand,a,1)
   }
   for(let [r,y] of [[51,30],[68,17],[87,4]]){
      let p=frame(polar(r,a,y),a)
      box(p(0,.085,-.335),4.648,.477,1.139,sand,a)
      box(p(0,.34,-.122),4.708,.138,.676,0x478777,a,4)
      for(let side of [-1,1]){
         let x=2.465*side
         box(p(x,.239,-.334),.525,.808,1.24,sand,a)
         box(p(x,.645,-.334),.598,.156,1.29,marble,a,1)
         box(p(x,.17,.277),.313,.647,.147,0x86aa7a,a,4)
         for(let i=0;i<3;i++)box(p(x,-.245-.266*i,.115),.514-i*.083,.307,.596-i*.139,sand,a)
      }
   }
 }
 for(let j=1;j<=5;j++){
   outlet(j*PI/3,68.912,15.91,2.899,1.229,false)
   let a=j*PI/3,f=frame(polar(lipRadius,a,16),a)
   box(f(0,-.14,-.034),3.29,.345,.591,0x4a746d,a,4)
   for(let t of [-1,1]){
      box(f(1.652*t,.131,-.256),.48,1.237,.631,sand,a)
      box(f(1.652*t,.70,-.256),.536,.149,.709,marble,a,1)
      box(f(1.652*t,.529,-.256),.514,.083,.657,turquoise,a,4)
      box(f(1.652*t,-.299,-.246),.541,.213,.738,sand,a,1)
      for(let i=0;i<4;i++)box(f(1.652*t,-.517-i*.237,-.33-.041*i),.554-i*.049,.266,.841-i*.144,sand,a)
      for(let k of [-1,1])box(f(t*1.652+.138*k,.067,.069),.058,.793,.059,marble,a,1)
      box(f(t*1.652,.071,.07),.146,.641,.04,bronze,a,4)
      box(f(t*1.652,.131,.099),.099,.37,.04,turquoise,a,4)
   }
 }
}
