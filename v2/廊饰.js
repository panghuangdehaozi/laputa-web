import {PI,D,TAU,polar,v,sin,cos,rng,min} from './造型.js'
import * as T from 'three'
import {ponds} from './庭院.js'

// Recess each pane from the reveal. Some open lunettes have lost their
// lead cames, leaving the external frame against an unlit, empty aperture.
export function casement(W,x,z,r,axis,y,w,h,tier,slot,bay,form,style){
 const {box,beam,tint,put}=W,seed=slot*109+bay*71+tier*29
 const glass=rng(seed+98211),a=axis
 const sunk=.113+glass(-.023,.042)
 const at=(s,y0,t=-sunk)=>polar(r+t,a+s/r,y+y0,x,z)
 const bar=(x,y,w,h,depth=.025,z=-sunk+.021)=>box(at(x,y,z),w,h,depth,a+x/r)
 const round=form!==2
 const width=w-.047,H=h-.044
 const lift=round?min(.64*w,h*.36)-.023:0
 const shoulder=h-lift-.022
 const rake=width*.5
 const point=q=>[rake*cos(q),shoulder+sin(q)*lift]
 const opened=tier>0&&(style===3?seed%6===1:seed%12===2)
 const broken=seed%11===3&&tier>0
 const bottom=.052+shoulder*(style===1?.46:.562)
 const lowRails=width>.392&&tier===0
 // Leaded lights are individually seated. Each has its own cast, ripples
 // and slight set in its frame. The fan sits under the round arch.
 const frame=broken||opened
 if(!opened){
    const cut=rng(10481+seed)
    const glassType=(slot+bay+tier)%4===0?'oldpane':'skypane'
    const light=(ps,q,lo,hi,depth=0)=>{
       const x0=ps[0][0],x1=ps[ps.length-1][0]
       const d=cut(-.0023,.0023)
       const P=[],I=[],uv=[]
       const key=cut()>.78?(glassType==='oldpane'?'skypane':'oldpane'):glassType
       tint(frame?'gloom':key)
       for(const [x,y] of ps){
          const u=(x-x1)/(x0-x1),t=(y-lo)/Math.max(.001,hi-lo)
          P.push(...at(x,y,-sunk+depth+d*(u-.467)+.0027*t*sin(seed+q)).toArray())
          uv.push(u,t)
       }
       for(let j=2;j<ps.length;j++)I.push(0,j-1,j)
       const pane=W.raw(P,I)
       if(!frame)pane.setAttribute('grainMap',new T.Float32BufferAttribute(uv,2))
       put(pane)
    }
    const row=(div,y0,y1,index)=>{
       for(let k=0;k<div;k++){
          const left=width*(k/div-.5),right=width*((k+1)/div-.5)
          const corners=[[right,y0],[right,y1],[left,y1],[left,y0]]
          light(corners,index+k,y0,y1)
       }
    }
    if(frame)row(1,.023,shoulder,1)
    else{
       row(lowRails?4:2,.023,bottom,1)
       row(2,bottom,shoulder,5)
    }
    if(round)light(Array.from({length:11},(_,i)=>point(PI*i/10)),7,shoulder,shoulder+lift)
 }
 const weight=width>.439?.018:.013
 if(!opened&&!broken){
   tint(style===2||style===3?'sash':'moor')
   bar(0,H*.5+.027,weight,H+.006,.022)
   bar(0,bottom,width+.012,weight*1.08,.028)
   if(lowRails)for(let s of [-1,1]){
      bar(.25*width*s,(bottom+.021)*.5,.0097,bottom,.021)
   }
   if(round&&tier<2){
      bar(0,shoulder,width+.006,weight*.85)
      if(width>.32)for(let s of [-1,1])beam(at(0,shoulder,-sunk+.021),at(...point(s>0?.739:PI-.739),-sunk+.021),.007,.006,5)
   }
   for(let side of [-1,1])bar(rake*side,shoulder*.5+.011,.018,shoulder-.01,.028)
   bar(0,.022,width+.018,.023,.049)
   if(lowRails&&seed%5!==1){
      // Pivot pins and the short lever sit on the inner side of the transom.
      tint('moorRail')
      for(let side of [-1,1]){
         bar(side*(rake-.011),bottom-.044,.042,.021,.02,-sunk+.04)
         bar(side*(rake-.004),bottom-.041,.015,.051,.019,-sunk+.042)
      }
      const sign=bay%2?1:-1
      tint(seed%7===2?'moorRail':'bronze')
      bar(0,bottom,.034,.046,.019,-sunk+.041)
      beam(at(0,bottom,-sunk+.053),at(.056*sign,bottom-.016,-sunk+.059),.008,.011,7)
   }
 }
 if(round&&tier===0){
    tint('chalk')
    // Five voussoirs and a projecting key on the outside arch.
    const rx=.5*w+.053,ry=lift+.089
    for(let j=0;j<9;j++){
       if(broken&&j===2)continue
       let A=PI*j/9+.009,E=PI*(j+1)/9-.009
       const o=j===4?.092:.054
       const row=(q,d)=>[at(cos(q)*(rx-.052),shoulder+sin(q)*(ry-.04),d),at(cos(q)*(rx+o),shoulder+sin(q)*(ry+o),d)]
       const rows=[row(A,-.019),row(A,o),row(E,o),row(E,-.019)]
       const P=rows.flat().flatMap(p=>p.toArray())
       put(W.raw(P,[0,1,3,0,3,2,2,3,5,2,5,4,4,5,7,4,7,6,0,2,4,0,4,6,1,7,5,1,5,3]))
    }
 }else if(tier===0&&w>.456&&bay%3!==1){
    tint('ivory')
    bar(0,-.097,w+.074,.052,.107,.035)
    for(let s of [-1,1])bar(s*w*.308,-.172,.079,.105,.096,.028)
    if(style===2&&!broken){
       tint('bronze')
       const fold=glass(-.12,-.018)
       const t=new T.Quaternion().setFromEuler(new T.Euler(fold,a,0,'YXZ'))
       box(at(0,h+.11,.053),w+.205,.044,.242,t)
    }
 }
 tint()
}

// A low voussoir arch over the high walk. Model the intrados, spandrels
// and underside in a single closed strip. The reflecting pool sees both.
export function haunch(W,slot,b){
 const {put,box,beam,lathe,tint}=W
 const [x,z]=ponds[0]
 const F=(s,h,r)=>polar(r,b+s/4.82,h,x,z)
 const sill=34.724,ry=.438,rx=.386,top=35.222
 const stone=(a,f,d0,d1,lo,hi)=>{
    const pts=[]
    for(let u of [a,f]){
       for(let [rad,level] of [[d0,lo],[d1,lo],[d1,hi],[d0,hi]]){
          const y=level===-1?top:sill+(ry+level)*sin(u)
          const q=F((rx+Math.max(.0,level))*cos(u),y,rad)
          pts.push(...q.toArray())
       }
    }
    const idx=[]
    for(let k=0;k<4;k++){const h=(k+1)%4;idx.push(k,k+4,h+4,k,h+4,h)}
    idx.push(0,1,2,0,2,3,4,7,6,4,6,5)
    put(W.raw(pts,idx))
 }
 tint('ivory')
 for(let k=0;k<15;k++){
   const a=k*PI/15,e=(k+1)*PI/15
   stone(a,e,4.64,4.997,0,-1)
   tint(k===7&&slot%3===0?'inlay':'chalk')
   stone(a+.002,e-.002,4.606,5.042,-.016,k===7?.111:.057)
   tint('ivory')
 }
 // Springing blocks on the shoulders, with a plinth on the outside face.
 for(let s of [-1,1]){
    const pt=F(.459*s,sill+.227,4.817)
    box(pt,.189,.499,.346,b+.101*s)
    box(F(.47*s,sill-.027,4.817),.207,.069,.417,b+.101*s)
 }
 if(slot===0||slot===8){
    tint('patina')
    const cap=F(slot===0?-.529:.529,35.518,4.82)
    lathe(cap,[[.183,0],[.187,.069],[.123,.083],[.092,.147],[.127,.166],[.065,.273],[.025,.311],[.003,.339]],10)
 }
 tint('chalk')
}
