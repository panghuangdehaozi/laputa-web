import {v,PI,TAU,rng,sin,cos,polar} from './造型.js'
// Yellow flag iris fans along the quiet, shallow edge of the upper spring.
// A folded blade, upright standards, falls with a brown tongue, a bud.
// Their small motion shares the water and meadow clock in the viewer.
export function irises(B){
 const R=rng(741821)
 const col=(a,k=1)=>a.map(t=>k*t)
 function ribbon(p,A,Bb,normal,curve,tints,steps,kind='pad'){
    let last
    for(let j=0;j<=steps;j++){
       const t=j/steps,L=[]
       for(let i=-1;i<=1;i++){
          const [h,d,w,tilt,curveN]=curve(t,i)
          const pos=p.clone().addScaledVector(A,d).addScaledVector(Bb,w)
          pos.y+=h
          const n=normal.clone().addScaledVector(Bb,tilt).addScaledVector(A,curveN).normalize()
          L.push(B.vert(kind,pos,n,tints(t,i),kind==='pad'?[0,0]:[.5+i*.37,t]))
       }
       if(last)for(let k=0;k<2;k++){
          B.tri(kind,last[k],L[k],L[k+1]);B.tri(kind,last[k],L[k+1],last[k+1])
       }
       last=L
    }
 }
 const leaves=[[.122,.394,.138],[.363,.512,.102],[.113,.293,.173],[.217,.419,.097]]
 function flag(p,az,h,r,large){
    const A=polar(1,az,0),S=polar(1,az+PI/2,0)
    const a=R(-.014,.029),length=R(.036,.134)
    const pigment=leaves[R(0,4)|0]
    const thorn=R(.69,1.03)*r
    const edge=R(.17,.54)
    ribbon(p,A,S,A.clone().negate(),(t,i)=>{
       const w=thorn*(.785+.484*t-.12*cos(5*t))*Math.sqrt(1.-t)
       const dx=a*sin(t*PI)+length*t**2+.217*w*(1.-Math.abs(i))
       return [h*t+.089*h*sin(t*PI)-.061*length*t**3,dx,t**3*a+i*w,edge*i,.037*(i+1)]
    },(t,i)=>col(pigment,(.56+.81*t)*(i===0?1.206:.848)),large?8:5)
 }
 function bloom(p,az,l,height,bud){
    const centre=p.clone().add(polar(.021,az,height))
    const A=polar(1,az,0),S=polar(1,az+PI/2,0)
    for(let j=0;j<5;j++){
       const a=j*TAU/5,b=(j+1)*TAU/5
       const u=polar(.0021,a,0),v1=polar(.0021,b,0)
       B.face('pad',[p.clone().add(u),p.clone().add(v1),centre.clone().addScaledVector(v1,.642),centre.clone().addScaledVector(u,.642)],[.377,.544,.093],null,polar(.847,a+.63,.24))
    }
    for(let s of [-1,1]){
       const foot=p.clone().lerp(centre,.816)
       ribbon(foot,A,S,polar(1,az,.21),(t,i)=>[t*.031,s*(.005*t+.004*sin(PI*t)),i*.0041*sin(t*PI),.47*i,.1],(t,i)=>[.448,.537,.109],4)
    }
    for(let j=0;j<(bud?3:6);j++){
       const stand=bud||j%2,angle=j*(bud?2:1)*PI/3+az+R(-.114,.074)
       const A=polar(1,angle,0),B=polar(1,angle+PI/2,0),fall=R(.056,.271)
       let w=R(.867,1.153)*(stand?.211:.322)
       const scale=l*R(.895,1.078)
       const amber=R(.829,1.038)
       const paper=(t,i)=>{
          const arm=Math.pow(Math.max(0,sin(t*PI)),.639)
          const mode=stand?.927:.657
          const edge=w*i*arm*(.472+.793*t)*scale
          let h=stand?scale*t*(.97+.144*fall):scale*(.462*sin(t*PI)-fall*t)
          h+=.18*Math.abs(edge)+scale*.061*sin(12.*t+i)*arm
          const len=stand?bud?.126*arm:.287*t+.117*sin(t*PI):.936*Math.sin(t*1.627)
          return [h,scale*len,edge,.42*i,(stand?-.357:-.47)+t*(stand?.227:1.26)]
       }
       const tint=(t,i)=>col(!stand&&i===0&&t<.73?[.987,.332,.024]:[1.23,.689+t*.293,.117+t*.104],(i?.974:.927)*amber)
       ribbon(centre,A,B,polar(stand?-.843:.0,angle,stand?.528:1),paper,tint,8,'petal')
    }
 }
 for(let [dx,dz,count,M] of [[1.514,-2.49,13,1],[-1.506,1.252,9,.771],[-1.538,2.54,8,1.14],[1.486,-.777,9,.823],[.886,2.949,6,.693],[-1.521,-2.729,6,.71]]){
    const axis=dz>2.89?PI*.5:0
    for(let i=0;i<count;i++){
       const a=R(.0,TAU),d=i/count-.5
       const foot=polar(.033+a*.006,a,31.872,20.2+dx,dz-14).add(polar(.569*d,axis,0))
       const h=M*R(.073,.143)*(.981-.615*d*d)
       const k=R(.409,1.164)
       for(let j=0;j<11;j++){
          const width=R(.0036,.0082)
          const az=a+2.39996*j
          flag(foot.clone().add(polar(.004*j,az,0)),az,.207+h*R(.141,1.141),width,j<3)
       }
       if(i%3===1||i===6)bloom(foot,a,M*R(.017,.031),.208+h*(.951+.236*k),i%7===0&&i>0)
    }
 }
}
