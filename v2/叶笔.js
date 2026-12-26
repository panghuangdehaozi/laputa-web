import * as T from 'three'
import {rng,TAU,sin,cos,max,min} from './造型.js'

// A sequence of pressure strokes laid across a fan of leaves. Red carries
// the local value, green stays with the entire shoot, blue is the spark
// on its folded tip. Wrap on all four boundaries for seamless projection.
const n=512
export function fanBrush(){
 const ink=new Uint8Array(n*n*4),R=rng(204138)
 for(let j=0;j<ink.length;j+=4){
    ink[j]=72;ink[j+1]=82;ink[j+2]=18;ink[j+3]=255
 }
 function dab(x,y,w,h,a,dip,pressure,green,tip,alpha=1.){
    const u=cos(a),v=sin(a),bend=R(-.38,.34),flag=R(-.33,.21)
    const dx=Math.ceil(w*Math.abs(u)+h*1.45*Math.abs(v))
    const dy=Math.ceil(w*Math.abs(v)+h*1.45*Math.abs(u))
    const left=Math.floor(x-dx),bottom=Math.floor(y-dy)
    for(let j=bottom;j<=y+dy;j++)for(let i=left;i<=x+dx;i++){
       const l=((i-x)*u+(j-y)*v)/w
       if(l<=-1||l>=1)continue
       const k=(-(i-x)*v+(j-y)*u)/h-bend*(l*l-.55)
       const edge=1.-l*l-1.29*Math.abs(k)*(1+flag*l)
       if(edge<=0)continue
       const fill=alpha*min(1,edge*2.73)
       const o=((i&511)+((j&511)<<9))<<2
       const c=min(255,dip+pressure*(.52+.41*l+.258*k+.106*edge))
       ink[o]+=fill*(c-ink[o])
       ink[o+1]+=fill*(green-ink[o+1])
       ink[o+2]+=fill*(tip*(.514+.473*l)-ink[o+2])
    }
 }
 // A dark stroke tucks under each lighter leaf. Vary both the spacing of
 // the pairs and the angle between the lobes as the twig turns.
 for(let i=0;i<1110;i++){
    const x=R(0,n),y=R(0,n),yaw=R(0,TAU),l=R(12,36)
    const bend=R(-.69,.69),hue=R(42,241)
    const value=R(42,154),spark=R(-28,85)+.713*value
    dab(x,y,l*.72,l*.419,yaw,18,value*.539,hue,.073*value,.839)
    for(let j=0;j<7;j++){
       const side=j%2?-1:1
       const t=(j+R(-.49,.53))*.148
       const a=yaw+bend*(t-.18)
       const dir=a+(j===6?.16:side*R(.52,1.26))
       const s=(t-.48)*l
       const size=R(.174,.436)*l*(1.-.308*t)
       const w=R(.276,.725)*size
       const px=x+cos(a)*s+.601*size*cos(dir),py=y+sin(a)*s+.601*size*sin(dir)
       const p=value+R(0,57)+t*33
       dab(px,py-1.92,size*1.109,w*1.236,dir,14,p*.608,hue*.923,.128*spark,.88)
       dab(px,py,size,w,dir,p*.583,p*.738,hue,R(.571,1.116)*spark)
       if(j===6||R()<.22)dab(px+size*.311*cos(dir),py+size*.311*sin(dir)+.76,
           size*.483,w*.489,dir-.11,p*.771,137,hue,245,.911)
    }
 }
 return ink
}
export function fansTexture(ink=fanBrush()){
 const texture=new T.DataTexture(ink,n,n,T.RGBAFormat)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.magFilter=T.LinearFilter
 texture.anisotropy=4
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}
