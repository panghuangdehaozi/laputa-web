import {tau,copper,hide,lacquer,glass} from '../旧城部件.js'
const {sin,cos,PI}=Math
const cu=copper(0xb7673d),brass=copper(0xd7a457),lit=copper(0xedbb7a),dark=0x40271e
const graphite=lacquer(0x4e5049),nickel=lacquer(0xbdb5a3),seal=0x2f2b29
// This sits inside the edge of the curved back shell. Joints under the
// upper cross rail are clear of both hair plaits at their largest swing.
export function mapPocket(b){
 const edge=hide(0x74412c),skin=hide(0x965034)
 const w=.178
 b.pad(0,-.043,-.059,w+.012,.167,.009,edge,.368,null,48)
 b.pad(0,-.047,-.065,w,.156,.0094,skin,.399,null,48)
 const flap=(x,y=.079)=>[x,y-.06*(1-(x/w)**2),-.077+.002*(x/w)**2]
 b.patch(8,52,(u,v)=>{
    const x=w*(u*2-1),[a,y,d]=flap(x)
    return [a,y+v*(.114-y),d+.007*v-.003*sin(PI*v)]
 },edge,false)
 const mouth=Array.from({length:27},(_,i)=>flap(w*(i/13-1)))
 b.tube(mouth,.0034,dark,38,7)
 b.pad(0,.019,-.078,.026,.059,.0047,skin,.55,null,22)
 b.rod([0,-.003,-.078],[0,-.003,-.086],.013,brass,.013,23)
 b.rod([0,-.003,-.085],[0,-.003,-.087],.0075,cu,.006,16)
 b.fine(()=>{
    const tan=0xe1ad73
    for(let s of [-1,1]){
       for(let j=0;j<13;j++){
          const end=v=>flap(.032*s+s*(w-.05)*(j+v)/13,.091)
          b.rod(end(0),end(.597),.00115,tan,.00114,5)
       }
       for(let j=0;j<18;j++){
         const x=(w-.017)*s,y=-.172+.0117*j
         b.rod([x,y,-.0738],[x,y+.0063,-.0738],.00111,tan,.0011,5)
       }
       for(let y of [.068,-.163]){
          b.rod([s*(w-.017),y,-.07],[s*(w-.017),y,-.079],.0067,brass,.0056,13)
       }
    }
    // A single debossed pair of tapering wings, picked out by rubbed edges.
    for(let s of [-1,1])for(let i=0;i<3;i++){
       const at=t=>[s*(.018+t*(.083-.015*i)),-.099+.021*t+.019*t*t-i*.011,-.0747]
       b.tube([at(0),at(.35),at(.69),at(1)],.0026,dark,16,7)
       b.tube([at(0),at(.35),at(.69),at(1)].map(([x,y,z])=>[x,y+.0024,z-.0003]),.0015,cu,15,6)
    }
    b.ring([0,-.108,-.075],.018,.018,.0032,brass,null,23,8)
    b.bead([0,-.108,-.075],.0082,cu,16,10)
 })
}

const marks={
 '0':[[0,.04],[.26,0],[.56,.07],[.56,.92],[.28,1],[0,.92],[0,.04]],
 '1':[[0,.8],[.31,1],[.31,.03]],
 '2':[[0,.84],[.2,1],[.51,.96],[.56,.67],[0,.02],[.59,.02]],
 '4':[[.48,0],[.48,1],[0,.297],[.613,.297]],
 '6':[[.51,.98],[.23,.94],[0,.53],[0,.072],[.38,0],[.56,.185],[.51,.442],[.24,.503],[0,.41]],
 '8':[[.23,.51],[.56,.72],[.494,.971],[.18,1],[0,.796],[.07,.617],[.56,.339],[.57,.086],[.27,0],[0,.102],[.023,.367],[.26,.51]]
}
function engrave(b,str,x,y,h,z,ink){
 let off=x-(str.length*.852-.147)*h*.5
 for(const digit of str){
    const pts=marks[digit].map(([i,j])=>[off+i*h,y+(j-.5)*h,z])
    for(let k=1;k<pts.length;k++)b.rod(pts[k-1],pts[k],h*.069,ink,h*.069,8)
    off+=.852*h
 }
}
export function compass(b,i,x,y,r){
 const ink=[i===1?0xf5d9a7:0x49311f,.375]
 const at=(a,v,h=.05)=>[x+v*r*sin(a),y+v*r*cos(a),h]
 b.ring([x,y,.049],r*.808,r*.808,.00183,dark,null,52)
 const sweep=j=>-1.93+3.64*j/32
 for(let j=0;j<=32;j++){
    const u=sweep(j)
    const w=j%8===0?.022:j%2?.0076:.013
    b.rod(at(u,j%8===0?.526:j%2?.704:.627),at(u,.788),w*r,j>27&&i!==1?[0xbc3623,.375]:ink,w*r,6)
 }
 b.fine(()=>{
    const face=(a,v)=>at(sweep(a),v,.0506)
    const scale=i===1?['0','2','4','6','8']:['0','40','80','120','160']
    if(i!==-1)for(let j=0;j<5;j++){
       const [a,c,d]=face(j*8,j===4?.352:.405)
       engrave(b,scale[j],a,c,r*(j>=3?.104:.119),d,ink)
    }
    if(i===-1){
       b.ring([x,y,.05],.014,.014,.00147,ink,null,24)
       for(let k of [-1,1])b.rod([x+.011*k,y,.051],[x+.03*k,y,.051],.0017,ink,.00123,8)
    }
    b.patch(2,27,(u,v)=>at(sweep(27+u*5),.704+.08*v,.05027),i===1?lit:[0xc53524,.375],false)
    // Slightly domed mineral glass sits outside the moving pointer.
    b.patch(13,48,(u,v)=>at(u*tau,v*.822,.056+.015*(1-v*v)),glass(0xe4f2ef))
    b.tube(Array.from({length:15},(_,j)=>at(.216+j*.042,.747,.063)),r*.011,0xf1dbb3,17,6)
 })
}

// Ratchet disc on the exposed face of each clevis. It follows the
// driving journal, while the feathering joint is free to pitch separately.
export function journal(b,s,f,h,z){
 const k=s+'_'+f
 b.at('root')
 const u=.678*s
 b.rod([u,h,z+.092*f],[u,h,z+.119*f],.067,cu,.062,36)
 b.rod([u,h,z+.118*f],[u,h,z+.124*f],.055,seal,.052,36)
 b.ring([u,h,z+.119*f],.059,.059,.0041,lit,null,35)
 b.node('cam'+k,'root',u,h,z+.124*f)
 const axis=a=>[0,0,a*f]
 b.rod(axis(-.004),axis(.011),.042,graphite,.041,32)
 b.rod(axis(.011),axis(.018),.023,brass,.019,25)
 b.rod(axis(.017),axis(.023),.0145,dark,.014,6)
 b.rod(axis(.023),axis(.025),.0113,nickel,.0097,6)
 b.rod([-.006,0,.025*f],[.006,0,.025*f],.0018,seal,.0018,8)
 b.fine(()=>{
   for(let j=0;j<16;j++)b.place([0,0,.005*f],[0,0,tau*j/16],()=>{
      b.box(0,.044,0,.0095,.012,.0115,brass)
      if(j%4===0)b.rod([0,.019,.011*f],[0,.040,.011*f],.0047,cu,.0033,10)
   })
   b.ring(axis(.012),.037,.037,.0036,brass,null,35)
   b.bead([.029*s,0,.012*f],.0081,lit,17,12)
   // A crank drives a short telescoping plunger. The offset hinge is
   // downstream of the crank, so folding never steers its cylinder.
   const d=a=>[s*.035,.005,a*f]
   b.rod(d(.007),d(.049),.0107,nickel,.0109,18)
   b.rod(d(.017),d(.039),.0159,cu,.0162,24)
   b.rod(d(.041),d(.049),.0123,lit,.0118,24)
   b.rod(d(.048),d(.053),.0087,dark,.0084,6)
 })
 b.at('root')
 const pivot=[s*.724,h-.198,z+.152*f]
 // An outboard clevis carries the sleeve over the rolled gunwale.
 // Stop the solid lug behind the eye so both sides of the pin show.
 const lug=x=>[s*x,pivot[1],pivot[2]]
 b.rod(lug(.422),lug(.607),.047,graphite,.034,28)
 b.rod(lug(.545),lug(.618),.041,cu,.034,32)
 b.rod(lug(.604),lug(.622),.038,brass,.038,32)
 b.rod(lug(.62),lug(.697),.03,graphite,.017,24)
 b.rod(lug(.631),lug(.646),.032,seal,.03,24)
 for(let side of [-1,1]){
    const at=x=>[s*x,pivot[1],pivot[2]+.026*side]
    b.rod(lug(.661),at(.695),.022,graphite,.014,24)
    b.rod(at(.695),at(.724),.014,graphite,.019,24)
 }
 const wrist=q=>[pivot[0],pivot[1],pivot[2]+q*f]
 b.rod(wrist(-.042),wrist(.043),.021,cu,.021,28)
 for(let side of [-1,1]){
   const cap=t=>wrist(side*t)
   b.rod(cap(.04),cap(.046),.023,graphite,.023,28)
   b.rod(cap(.046),cap(.053),.0177,brass,.0173,28)
   b.rod(cap(.053),cap(.057),.0136,dark,.0128,6)
   b.rod(cap(.057),cap(.059),.0104,nickel,.0095,6)
 }
 const axial=y=>[0,y,0]
 const drive=b.node('pump'+k,'root',...pivot)
 b.rod(axial(.003),axial(.088),.019,cu,.0165,26)
 b.rod(axial(.017),axial(.026),.021,brass,.021,28)
 b.rod(axial(.078),axial(.095),.019,graphite,.019,24)
 b.rod(axial(.094),axial(.103),.019,lit,.015,28)
 b.node('pushrod'+k,drive)
 b.rod(axial(-.031),axial(0),.009,graphite,.013,18)
 b.rod(axial(-.144),axial(-.02),.0089,nickel,.0089,19)
 b.rod(axial(-.035),axial(-.026),.0112,brass,.0112,24)
 b.node('knuckle'+k,'root',u,h,z)
 b.rod([-.038*s,0,0],[.074*s,0,0],.045,graphite,.032,28)
 b.rod([.041*s,0,0],[.056*s,0,0],.043,brass,.042,26)
 b.rod([.067*s,0,-.032],[.067*s,0,.032],.026,cu,.026,19)
 b.at('root')
}
