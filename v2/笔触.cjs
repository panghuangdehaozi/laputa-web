// Paint the masks at build time from branching strokes. Neutral green leaf
// midtones receive the colour of their branch in both the GLB and browser.
const {sin,cos,PI,pow,min,max,floor,ceil,hypot}=Math
const hash=n=>(a=0,b=1)=>a+(b-a)*((n=(n*1664525+1013904223)>>>0)/4294967296)
const clamp=v=>max(0,min(1,v))
const mix=(a,b,t)=>a+(b-a)*t
function surface(w,h,seed){
 const data=Buffer.alloc(w*h*4),rand=hash(seed)
 // Two joined wet daubs, one narrower at the tip, have small breaks on
 // their dry edge. Strokes are independent of the destination resolution.
 function mark(x,y,l,r,angle,light,hue,opacity=1,wrap=false){
   const u=cos(angle),v=sin(angle),cut=rand(-1,1),tip=rand(.05,.39)
   const red=23+light*99+max(0,light-.51)*58+hue*13
   const green=70+108*light+3*hue
   const blue=67+19*light-13*hue+max(.39-light,0)*16
   const range=l+r
   const lx=wrap?floor(x-range):max(0,floor(x-range)),hx=wrap?ceil(x+range):min(w,ceil(x+range))
   const ly=wrap?floor(y-range):max(0,floor(y-range)),hy=wrap?ceil(y+range):min(h,ceil(y+range))
   for(let j=ly;j<hy;j++)for(let i=lx;i<hx;i++){
     const a=((i-x)*u+(j-y)*v)/l,b=((j-y)*u-(i-x)*v)/r
     const d=(b+cut*.18*(.56-a*a))*(1.+tip*a)
     let q=a*a+d*d
     if(q>1.139)continue
     const brush=.045*cos(12.*a+3*d+tip*15)+.072*sin(-4.*a+9.*d+cut*3)*sin(3*a)
     q=clamp((.99-q+brush)*7.6)*opacity
     if(q<=.02)continue
     const k=4*((j+h)%h*w+(i+w)%w)
     const g=.984-.057*d+.064*a+.044*brush
     const coverage=q+(1-q)*data[k+3]/255
     const weight=q/coverage
     data[k]=min(255,mix(data[k],red*g,weight))
     data[k+1]=min(255,mix(data[k+1],green*g,weight))
     data[k+2]=min(255,mix(data[k+2],blue*g,weight))
     data[k+3]=min(255,255*coverage+.5)
   }
 }
 return {data,mark}
}
function leafPaint(){
 const n=320,N=n*4,grid=surface(N,N,312541),R=hash(557123)
 for(let j=0;j<16;j++){
   const pods=[],T=R(-.56,.65)
   const m=R(5,9)|0
   for(let i=0;i<m;i++){
      const t=i/(m-1)-.5
      const x=t*.535+R(-.039,.039)
      const y=T*x*.37+.097*sin(5.1*x+j)+R(-.064,.074)
      let w=(1-.44*Math.abs(t))*R(.128,.192)*n
      if(j%5===1)w*=.757
      const h=w*R(.71,1.255)
      for(let k=0;k<(j%4===2?6:11);k++){
         const rad=k===0?0:R(.53,1.18),a=k*2.398+j
         const X=x*n+cos(a)*rad*w,Y=y*n+sin(a)*rad*h
         const L=w*R(.32,.625)*(k?.83:1.12)
         const U=L*R(.67,1.33)
         const light=.51-.33*Y/n+.15*sin(j+i*2.06)+R(-.13,.13)
         const hue=R(-.72,1.04)
         pods.push({X,Y,L,U,light,hue,k})
      }
   }
   const x=(.5+j%4)*n,y=(.5+(j>>2))*n
   const scale=.456*n/max(...pods.map(({X,Y,L,U})=>max(Math.abs(X)+1.6*L,Math.abs(Y)+1.56*U)))
   const dot=(u,v,l,h,a,t,b,alpha)=>grid.mark(x+u*scale,y+v*scale,l*scale,h*scale,a,t,b,alpha)
   pods.sort((a,b)=>a.light-b.light)
   for(let {X,Y,L,U,light,hue} of pods){
     dot(X,Y,L*1.05,U*.913,T*.5,light-.073,hue,.88)
     for(let i=0;i<29;i++){
       const angle=R(0,2*PI),d=pow(R(),.558),s=cos(angle)*d,t=sin(angle)*d
       const l=L*R(.18,.42)
       const f=T+(t>.1?.64:-.64)+R(-.5,.45)
       const b=light-.128*t+R(-.118,.114)
       dot(X+s*L,Y+t*U,l,l*R(.49,.83),f,b,hue,R(.66,1))
     }
     const lightEdge=R()<.66
     for(let i=0;i<24;i++){
       const a=R(-PI*.92,PI*.16),d=R(.25,1.248)
       const u=X+L*cos(a)*d,v=Y+U*sin(a)*d
       const l=R(1.8,4.83)
       const tone=light+R(-.171,lightEdge?.337:.09)
       for(let k=0;k<3;k++){
         const yaw=a+R(-.87,.87)
         dot(u+cos(yaw)*l*.692,v+sin(yaw)*l*.63,l,l*R(.388,.74),yaw,tone+R(-.057,.08),hue,R(.61,.99))
       }
     }
   }
 }
 return [grid.data,N]
}
function stipple(){
 const n=768,G=surface(n,n,86017),R=hash(15897)
 for(let p=0;p<n*n;p++){
    G.data[p*4]=51;G.data[p*4+1]=117;G.data[p*4+2]=68;G.data[p*4+3]=255
 }
 for(let i=0;i<482;i++){
    const a=R(-.84,.81),x=R(0,n),y=R(0,n),r=R(11,42),v=R(.31,.661),hue=R(-1,1)
    G.mark(x,y,r,.631*r,a,v-.116,hue,.68,true)
    for(let j=0;j<52;j++){
       const t=R(0,2*PI),s=Math.sqrt(R()),u=cos(t)*s,f=sin(t)*s
       const l=R(.1,.46)*r,h=l*R(.35,.75)
       const q=v-.128*f+R(-.111,.133)
       const X=x+r*u,Y=y+r*(f*.76+a*u*.45)
       G.mark(X,Y,l,h,t+a,q,hue,.836,true)
       if(R()<.38)for(let k=0;k<5;k++){
          const b=R(-PI,PI)
          G.mark(X+R(-l,l),Y+h*R(-1.33,.19),R(1.29,4.46),R(.675,2.29),b,q+R(-.027,.233),hue,.85,true)
       }
    }
 }
 return [G.data,n]
}
// Piecewise UV patches are quilted along the least visible path in the
// overlap. A single cycle wraps in both directions. This keeps the fine
// masonry, wood grain and moss away from the mirrored chevrons at UV seams.
async function cyclic(sharp,bytes,Lx,Ly){
 const {data,info}=await sharp(bytes).removeAlpha().raw().toBuffer({resolveWithObject:true})
 let {width:w,height:h}=info
 let src=data
 for(let [horizontal,loss] of [[true,Lx],[false,Ly]]){
    const W=horizontal?w:h,H=horizontal?h:w
    const period=W-loss,num=period*H
    const at=(x,y)=>3*(horizontal?y*w+x:x*w+y)
    const dst=Buffer.alloc(num*3)
    const str=loss-4
    const path=new Int16Array(str*H)
    let prev=new Float32Array(str),next=prev.slice()
    const delta=(a,b)=>{
       const g=src[a+1]-src[b+1],u=src[a]-src[b],v=src[a+2]-src[b+2]
       return Math.sqrt(.62*g*g+.24*u*u+.14*v*v)
    }
    const diff=(x,y)=>delta(at(x,y),at(x+period,y))
    for(let y=0;y<H;y++){
       for(let j=0;j<str;j++){
          const x=j+2
          let k=j,least=prev[j]
          if(j>0&&prev[j-1]+2.42<least){least=prev[j-1]+2.42;k=j-1}
          if(j<str-1&&prev[j+1]+2.42<least){least=prev[j+1]+2.42;k=j+1}
          let e=.48*diff(x,y)+.26*(diff(x-1,y)+diff(x+1,y))
          next[j]=least+e+Math.max(0,e-34)**1.26+(y===0||y===H-1?300*Math.abs(j-(str>>1)):0)
          path[y*str+j]=k
       }
       let swap=prev;prev=next;next=swap
    }
    let cut=str>>1
    for(let y=H-1;y>=0;y--){
       const s=cut+2
       for(let x=0;x<period;x++){
          const b=3*(horizontal?y*period+x:x*H+y)
          if(x<s-2||x>s+2){
             const a=at(x<s?period+x:x,y)
             for(let j=0;j<3;j++)dst[b+j]=src[a+j]
          }else{
             const d=diff(x,y),f=clamp(.5+(s-x)/(d<22?5:d<54?3:1.91))
             const l=at(period+x,y),r=at(x,y)
             for(let j=0;j<3;j++)dst[b+j]=Math.round(mix(src[r+j],src[l+j],f))
          }
       }
       cut=path[y*str+cut]
    }
    src=dst
    if(horizontal)w=period;else h=period
 }
 return sharp(src,{raw:{width:w,height:h,channels:3}}).webp({quality:93}).toBuffer()
}
module.exports=async function(sharp,maps){
 for(const [name,x,y] of [['tile',25,15],['stone',86,89],['bark',81,102],['meadow',91,112]]){
   maps[name]=await cyclic(sharp,maps[name],x,y)
 }
 for(const [name,make] of [['scumble',stipple],['spray',leafPaint]]){
   const [bytes,size]=make()
   maps[name]=await sharp(bytes,{raw:{width:size,height:size,channels:4}}).webp({quality:92,alphaQuality:90}).toBuffer()
 }
}
