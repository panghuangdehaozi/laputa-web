// Static counterpart of a few local washes in the WebGL paint shader.
// Keep occlusion in the colour attribute. Lamp glass alone is self-lit.
import * as T from 'three'
const {sin,cos,min,max,hypot,pow}=Math
const ramp=(k,a,b)=>T.MathUtils.smoothstep(k,a,b)
const clamp=k=>max(0,min(1,k))
export function returnLight(mesh){
 const id=mesh.userData.surface
 const {position:p,normal:n,color:c,uv}=mesh.geometry.attributes
 const source=mesh.userData.source
 const stone=['wall','stone','slab','flint','vault','pier','dockStone','dockSlate'].includes(id)
 const bright=id==='ivory'||id==='chalk'
 const port=['ropeIron','moorRail','harbour','oldGold','pipe','valve','bronze'].includes(id)
 const bronze=id==='sealMetal'
 if(!(stone||port||bright||bronze||['bark','lawn','canal','spume','pad'].includes(id)))return
 for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
    let r=c.getX(i),g=c.getY(i),b=c.getZ(i)
    const R=Math.sqrt(x*x+z*z)
    if(stone||port){
       const quay=(1.-ramp(y,9.,12.3))*ramp(R,28.2,31.52)*(1.-ramp(R,46.7,49.6))
       if(quay>0){
          const lamp=1.-ramp(Math.abs(y-3.1),0,4.2)
          const cloud=(.42+.58*max(0,-n.getY(i)))*quay
          r*=1.-.246*quay
          g*=1.-.056*quay
          b*=1.+.456*quay
          r+=.024*cloud
          g+=.064*cloud
          b+=.104*cloud
          if(port){
             r+=.093*lamp*quay;g+=.047*lamp*quay;b+=.012*lamp*quay
          }
       }
       if(source==='heart'&&y>.58){
          const facing=(x*n.getX(i)+z*n.getZ(i))/max(.01,R)
          const clear=1.-ramp(R,29.722,31.176)
          const cave=1.-.91*max(clear,ramp(-facing,.36,.93)*ramp(y,2.61,9.))
          r*=cave;g*=.032+.968*cave;b*=.161+.839*cave
          if(y>30.81&&n.getY(i)<-.5){r*=.07;g*=.082;b*=.141}
       }
       if(stone&&R>33.497){
          // Edge oxidation and moss survive in the static model as vertex
          // washes. Keep the inside of the quay and arch soffits cool.
          const h=R>45?12.5:R>37?23.5:31.5
          const lip=R>45?49.54:R>37?41.585:34.175
          const outside=ramp(R-lip,-.587,.009)*(1.-ramp(R-lip,1.18,1.574))
          const exposure=outside*(1.-ramp(Math.abs(n.getY(i)),.47,.874))*(1.-ramp(y-h,.34,1.41))
          if(exposure>.012){
             const ds=hypot(x-.17121*R,z-.98523*R)
             const dw=hypot(x+.91945*R,z-.39321*R)
             const dn=hypot(x+.69139*R,z+.72249*R)
             const spray=1.-ramp(min(ds,dw,dn),.673,3.946)
             const ht=Math.abs(h-y)
             const drip=.39*sin(1.307*x+.17*y-.617*z)+.436*cos(1.669*z-.716*x+.037*y)+.174*cos(x*4.71-6.631*z)
             const pocket=.416*cos(.67*x+.391*z)+.42*sin(1.42*x-.43*z)+.164*drip
             const cap=.89*max(1.-ramp(ht,.023,1.317+.7*drip+.25*pocket),spray)
             const moss=exposure*ramp(.284*drip+.42*pocket+.786*cap,.084,.922)
             const iron=ramp((x*.697+z*.717)/R,-.31,.891)
             const mineral=ramp((-x*.435-z*.902)/R,.091,.796)
             r*=1.+exposure*(.11*iron-.085*mineral)-.563*moss
             g=g*(1.-.061*iron*exposure-.094*moss)+.021*moss
             b*=1.+exposure*(.159*mineral-.123*iron)-.392*moss
          }
       }
       if(id==='vault'){r*=.63;g*=.74;b*=.94}
       if(stone&&y>7.){r*=.917;g*=.976;b=b*1.041+.018}
    }
    if(bright){r*=.918;g=min(g+.021,.98);b=b*1.094+.033}
    if(bronze){r=r*1.39+.016;g=g*1.48+.022;b=b*1.64+.027}
    if(id==='lawn'){
       const shade=.537+.201*sin(1.637*x+.817*z)+.146*cos(2.13*z-.861*x)+.106*sin(4.*x)*sin(4.53*z)
       const d=.687+.446*shade
       r*=.693*d;g*=.844*d;b=b*.85*d+.061
       uv.setXY(i,(x*.697-z*.163+.047*sin(2.1*z)),(z*.617+x*.144+.058*cos(1.517*x)))
    }
    if(id==='pad'){r*=.85;b=b*1.02+.021}
    if(id==='bark'){
       const D=clamp(.496+.203*sin(x*2.41+y*.613)+.197*sin(z*1.24+y*1.761)+.188*cos(x*1.2-z*1.527))
       const moss=ramp(D,.423,.819)*ramp(n.getY(i),-.821,.74)*ramp(y,31.,32.14)
       r=r*(.95-.372*moss)+.013
       g=g*(1.04+.221*moss)+.071*moss
       b=b*(1.28+.332*moss)+.023+.021*moss
    }
    if(id==='canal'){
       const u=.36*sin(16.7*x-3.6*z)+.49*cos(15.219*z-1.63*x)+.213*sin(33.761*x+z*48.)
       r*=.79+.071*u;g*=.819+.055*u;b=b*1.237+.071
    }
    if(id==='spume'){r*=.817;g*=.96}
    c.setXYZ(i,clamp(r),clamp(g),clamp(b))
 }
}
