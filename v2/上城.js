import {coping} from './泉垣.js'
import {waterGarden} from '../v3/水庭.js'
import {cloudTower} from '../v3/悬桥.js'
import {brokenPier,archSurvives,fluted} from '../v3/残石.js'
import {whiteDoor,galleryDoor,gardenGate} from './门道.js'
import {casement} from './廊饰.js'
import {grassland} from './草坡.js'
import {capitals} from './水庭.js'
import {dome} from './穹顶.js'
import {cypress} from './庭树.js'
import {towers,ponds,pillars,paving,inGarden,onRoad} from './庭院.js'
import {towerDoors} from './预留.js'
import * as T from 'three'
import {towerTrim,galleryAt} from './门楣.js'
import {v,polar,rng,facade,sin,cos,PI,TAU,D,lerp,hypot,min,max} from './造型.js'

export function terrace(W){
 const {put,group,cyl,box,lathe,oval,beam,arc}=W
 const dice=rng(20411),leaf=rng(7161983)
 group('garden','上层庭院、水池与断柱')
 const floor=32
 for(let [x,z,R] of ponds){
   W.tint("pool")
   const surface=new T.CircleGeometry(R-.062,128)
   surface.rotateX(-PI/2)
   put(surface,v(x,32.075,z))
   W.tint('riverbed')
   cyl(v(x,32.035-.037/2,z),R-.073,R-.074,.037,128)
   W.tint()
   // Two broad treads and a narrow coping meet the paved lip at +.133.
   // Every rise stays under the walker's .028 limit.
   lathe(v(x,32,z),[[R-.62,-.31],[R-.62,.060],[R-.40,.060],[R-.40,.085],
      [R-.22,.085],[R-.22,.109],[R-.11,.109],[R-.11,.111],[R+.063,.111],
      [R+.063,.088],[R+.26,.088],[R+.26,.066],[R+.51,.066],[R+.51,.043],[R+.73,.043],[R+.73,-.078]],156)
 }
 W.tint("lawn")
 grassland(W)
 W.tint()
 // Graceful curved colonnade beyond the pond
 for(let j=0;j<=9;j++){
   const [x,z]=ponds[0],a=(2+j*13)*D,p=polar(4.82,a,32.26,x,z)
   const foot=p.clone();foot.y=32.418
   lathe(foot,[[.25,-.384],[.252,-.286],[.239,-.278],[.233,-.272],[.211,-.265],[.204,-.232],[.189,-.224],[.189,-.131],[.2,-.118],[.208,-.094],[.25,-.072],[.248,-.07],[.242,.052],[.21,.07],[.215,.113],[.179,.155],[.158,.162]],16)
   if(brokenPier(j))continue
   const cap=p.clone();cap.y=35.046
   lathe(cap,[[.132,-.128],[.169,-.109],[.168,-.072],[.137,-.042],[.223,.034],[.245,.093],[.192,.143]],16)
   if(archSurvives(j)){
     let b=a+6.5*D
     box(polar(4.82,b,35.34,x,z),1.129,.306,.54,b)
     box(polar(4.82,b,35.497,x,z),1.12,.067,.627,b)
     box(polar(4.82,b,35.234,x,z),1.104,.061,.592,b)
   }
 }
 // Projecting platform on the west side
 lathe(v(-30.95,31.9,1.5),[[0,-2.33],[2.63,-2.33],[6.2,-.55],[6.36,-.32],[6.54,-.31],[6.54,.14],[0,.14]],56)
 paving(W)
 capitals(W)
 W.tint('chalk')
 fluted(W,v(-10.24,32.45,24.59),v(-13.47,32.5,20.66),.46,.52,18,true)
 coping(W)
 W.tint("bush")
 // Low hedges with individual shelter trees
 for(let [x,z,n] of [[-26,8,9],[-20,-17,11],[-16,16,7],[23,2,5],[0,26,5],[19,-17,10],[9.1,-24.26,5],[-13,-23,7],[-17,22,8],[23,11,4],[-26,-6,8],[1,-24,6]]){
   for(let i=0;i<n;i++){
     const w=dice(.26,.771),u=x+dice(-2.5,2.5),j=z+dice(-2,2)
     if(!inGarden(u,j,.48)||onRoad(u,j,.74))continue
     // Old clumps have an open side and an uneven sunlit shoulder.
     // Lobes lean towards the exposed rim. The road and doorways stay clear.
     const wind=Math.atan2(u,j)+leaf(-.74,.706)
     const peak=leaf(.376,.631)
     oval(v(u,32.101+w*.266,j),w*.733,w*.58,.626*w,wind,1)
     for(let m=0;m<5;m++){
        const heading=wind+2.413*m,l=leaf(.381,.622),d=w*leaf(.381,.761)
        const pos=polar(d,heading,32.107+w*(.124+.412*l+.199*cos(m*4.01)),u,j)
        if(!inGarden(pos.x,pos.z,.382)||onRoad(pos.x,pos.z,.513))continue
        oval(pos,w*l,w*leaf(.267,.516),w*l*.86,heading,1)
     }
     oval(polar(w*.3,wind,32.102+w*peak,u,j),w*.509,w*leaf(.377,.612),w*.474,wind+.267,1)
     if(i===0||i===1)cypress(W,u,j,(2.76+.62*w+.426*cos(u*.54+j))*(i===1?.638+.133*sin(j*.63):1.058))
   }
 }

 function tower(x,z,r,top,N,slot){
   const key=String(slot+1).padStart(2,'0')
   group('tower'+key,'白塔与穹顶 · '+key,'ivory')
   const H=top-floor
   const fields=r>3?3:2, band=H/fields
   // A recessed, unlit threshold lining inside the footprint. No walls across
   // apertures and no rooms. Small height offsets prevent coincident surfaces.
   W.tint('recess')
   const dark=r-.092
   const mark=(towers.findIndex(t=>t[0]===x&&t[1]===z)+1)*.0008
   cyl(v(x,32.002+mark,z),dark,dark,.006,56)
   W.tint()
   const entry=towerDoors.find(([,X,Z])=>X===x&&Z===z)
   const angle=entry?entry[4]:0,step=TAU/N
   const balcony=galleryAt(slot,angle,N,band)
   const style=[0,2,1,2,1,3,1,2,0,2,1,2,1,3,0,1,2,0,1,1,3,0][slot]
   function visible(a){
      const u=x+r*sin(a),t=z+r*cos(a)
      for(const [cx,cz,rad] of towers)if(x!==cx&&hypot(u-cx,t-cz)<rad-.13)return false
      return true
   }
   function ring(y,cut=false){
      const q=r-.09,profile=[[q,-.026],[r+.085,-.026],[r+.075,.112],[q,.134]]
      const off=cut?step*.5:0
      put(new T.LatheGeometry(profile.map(([u,h])=>new T.Vector2(u,h)),48,angle+off,TAU-2*off),v(x,y,z))
   }
   for(let layer=0;layer<fields;layer++){
     let base=floor+layer*band,w=layer===0&&r>3?.41:.267
     const crown=layer===fields-1
     // On the exposed drums, short upper lights sit well below the cornice.
     // The lower storey is taller and its jambs line up with the entrance.
     const highSlits=crown&&[1,4,6,9,10,11,19].includes(slot)
     const lookout=layer===1&&!crown&&[2,3,5,8,9].includes(slot)
     const pair=crown&&!highSlits&&style===1&&r>2.43&&band>1.9
     const form=(!crown&&style===3&&slot!==11||lookout&&slot===9)?2:1
     const arch=highSlits?.212:lookout?.201:layer===0?.355:crown?.297:.263
     const h=Math.min(band*arch,crown?band-.919:band)
     const sill=highSlits?.501:lookout?.574:pair?.366:.414
     const row=Math.min(band*sill,crown?band-.696-h:band-.17-h)
     w=Math.min(w*(highSlits?.857:lookout?.891:style===2?1.13:1.),step*(r-.15)*.47)
     const apertures=pair?[[-.149,row,.211,h,1,.021],[.149,row,.211,h,1,.021]]:[[0,row,w,h,form,.025]]
     const bay=facade(W,r-.146,step,0,band,.292,apertures)
     const solid=layer===0&&!entry&&[1,5,6,8,9,10,15].includes(slot)?facade(W,r-.146,step,0,band,.292,[]):null
     ring(base,entry&&layer===0)
     for(let j=0;j<N;j++){
       const a=angle+j*step+layer*step*([1,9,12,20].includes(slot)?0.:.477)
       if(layer===0&&entry&&j===0){
         if(entry[0]==='South'){
            put(facade(W,r-.146,step,0,band+.13,.292,[[0,.038,1.265,1.832,1,.035]]),v(x,floor-.13,z),a)
            gardenGate(W,v(x,0,z),a,r)
            continue
         }
         const w=.62,H=Math.min(band*.89,1.21)
         put(facade(W,r-.146,step,0,band+.13,.292,[[0,.038,w,H,1,.038]]),v(x,floor-.13,z),a)
         const point=(u,y,extra=0)=>polar(r+extra,a+u/r,floor+y,x,z)
         for(const sign of [-1,1]){
           const p=point(sign*.355,0,.032)
           lathe(p,[[.088,0],[.088,.128],[.056,.161],[.05,H-.407],[.087,H-.372],[.081,H-.341]],12)
         }
         const curve=t=>point(.356*cos(t),H-.438+.42*sin(t),.041)
         for(let i=0;i<14;i++)beam(curve(i*PI/14),curve((i+1)*PI/14),.061,.061,7)
         whiteDoor(W,v(x,0,z),a,r,H,slot)
       }else if(layer===1&&j===balcony?.gate){
         const y=balcony.level+.017,width=r>3?.561:.471,height=r>3?.946:.862
         put(facade(W,r-.146,step,0,band,.292,[[0,y-base,width,height,1,.017]]),v(x,base,z),a)
         galleryDoor(W,x,z,r,a,y,width,height,slot)
       }else {
         if(solid&&(j+slot)%5<2){
            put(solid,v(x,base,z),a)
            continue
         }
         put(bay,v(x,base,z),a)
         if(visible(a)){
           const level=base+row,wide=pair?.612:w+(highSlits?.057:.095)
           for(const [shift,b,w,h,F] of apertures){
              casement(W,x,z,r,a+shift/(r-.146),base+b,w,h,layer,slot,j,F,style)
           }
           if(!highSlits)box(polar(r+.009,a,level-.022,x,z),wide,.046,.117,a)
           if(form===2)box(polar(r-.007,a,level+h+.04,x,z),wide+.028,.094,.121,a)
           if(form===2&&r>2){
             for(let side of [-1,1])box(polar(r-.007,a+side*(wide-.056)/(2*r),level+.5*h,x,z),.064,h+.047,.097,a+side*wide/(2*r))
           }
         }
       }
     }
   }
   towerTrim(W,x,z,r,top,style,N,angle,entry,visible,slot,balcony)
   dome(W,x,z,r,top,slot)
 }
 // A cluster beside the ancient trunk. Low drums step towards the lawns.
 for(let [slot,[x,z,R,h]] of towers.entries()){
    const count=[17,19,17,20,16,18,19,21,17,20,15,14,15,11,13,11,11,11,11,10,11,12][slot]
    tower(x,z,R,h,count,slot)
 }
 waterGarden(W)
 cloudTower(W)
}
