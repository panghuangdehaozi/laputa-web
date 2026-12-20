// A static glaze for the exported sheets. The live version draws separate
// ripples from the same local cross-stream and down-stream coordinates.
module.exports=async sharp=>{
 const w=512,h=1024,pixels=Buffer.alloc(w*h*4)
 const {floor,sin,cos,max,min,pow}=Math
 const hash=(x,y)=>{
    let h=Math.imul(x,7316287)^Math.imul(y,379841)
    h=Math.imul(h^(h>>>16),0x45d9f3b)
    h=Math.imul(h^(h>>>16),0x45d9f3b)
    return ((h^(h>>>16))>>>0)/4294967296
 }
 const ease=x=>x*x*(3-2*x),clamp=t=>max(0,min(t,1))
 const noise=(u,v)=>{
    const x=floor(u),y=floor(v),a=ease(u-x),b=ease(v-y)
    return (hash(x,y)*(1.-a)+a*hash(x+1,y))*(1.-b)+b*(hash(x,y+1)*(1.-a)+a*hash(x+1,y+1))
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,t=y/h
    const stream=u+.0084*sin(5.72*t+17*u)+.0026*sin(28.41*u+8.19*t)+.0032*(noise(u*14,t*9)-.5)
    const broad=noise(stream*22.1,t*1.48)
    const mid=noise(stream*71,t*4.41)
    const grit=noise(241*stream,11.3*t)
    const drop=noise(266*u,241*t)
    const foam=ease(clamp((t-.841)*6.32))*(.5+.32*grit)+.28*(1.-ease(clamp(t*5.6)))
    const k=clamp(.24*broad+.324*mid+.199*grit+.101*drop+.286*foam+.085)
    const spray=noise(u*9+t*.288,3.11*t)
    const stripe=ease(clamp((k-.371)*2.572+.394*(spray-.5)))
    const brush=noise(stream*158-.35*grit,21.69*t+.3*drop)
    const lace=ease(clamp((brush*.67+grit*.24+.261*drop-.577)*3.57))
    const edge=ease(clamp((min(u,1-u)-.031*(drop-.5))*15.))
    const off=(y*w+x)*4
    pixels[off]=min(255,87+160*stripe+64*lace)
    pixels[off+1]=min(255,171+84*stripe+39*lace)
    pixels[off+2]=min(255,208+47*stripe+21*lace)
    pixels[off+3]=max(0,min(255,(187+68*stripe+10*lace)*(.41+.59*edge)))
 }
 return sharp(pixels,{raw:{width:w,height:h,channels:4}}).png().toBuffer()
}
