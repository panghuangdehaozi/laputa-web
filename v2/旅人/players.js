import {Draft,T,V,both,skin,unit,hz,linen} from './pattern.js'
import {portraitHead} from './portrait.js'
import {portrait} from './gouache.js'
import {pilotCap} from './cap.js'
import {vest} from './vest.js'
import {blouse} from './blouse.js'
import {breeches} from './trousers.js'
import {footwear} from './footwear.js'
import {sleeves,grasp} from './sleeves.js'
export function sizes(boy){
 return {boy,h:boy?459:451,waist:boy?313:327,seat:boy?267:256,
   shoulder:boy?419:407,elbow:boy?346.5:336,wrist:boy?267:258.5,armX:boy?56:50,
   hip:boy?32:23,knee:boy?153:151,ankle:boy?42:34,length:boy?583:565}
}
export function tailor(boy){
 const b=new Draft(),m=sizes(boy),{h,seat,waist,shoulder,armX,knee,ankle,hip,elbow,wrist}=m
 b.bone('hips','root',0,seat,0)
 b.bone('waist','hips',0,waist,0)
 b.bone('neck','waist',0,h-20,0)
 for(let s of both){
   b.bone('arm'+s,'waist',s*armX,shoulder,0)
   b.bone('elbow'+s,'arm'+s,s*armX,elbow,0)
   b.bone('hand'+s,'elbow'+s,s*armX,wrist,0)
   b.bone('leg'+s,'hips',s*hip,seat,0)
   b.bone('knee'+s,'leg'+s,s*hip,knee,0)
   b.bone('shoe'+s,'knee'+s,s*hip,ankle,0)
 }
 b.at('neck')
 portraitHead(b,boy,h)
 if(boy){pilotCap(b);vest(b)}
 else blouse(b)
 sleeves(b,m);breeches(b,m);footwear(b,m)
 return b.finish()
}
export function player(shop,boy,ao,model=tailor(boy)){
 const m=sizes(boy)
 const look=new T.Vector4(0,0,0,.82),life=new T.Vector4(0,0,0,0),wash=V(1,1,1)
 const body=shop.make(model,{width:2.18,height:.735,outfit:portrait,pattern:true,ao,outline:.0021,
  extra:{rising:{value:new T.Vector4(0,0,model.joints.findIndex(j=>j.name==='waist'),0)},
    wristShade:{value:[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)]},capShade:{value:new T.Vector4(0,0,0,0)},kneeLoad:{value:new T.Vector2()},padSeat:{value:new T.Vector4(0,0,0,0)},toStage:{value:new T.Matrix4()},fromStage:{value:new T.Matrix4()},jewel:{value:new T.Vector4(0,0,0,0)},look:{value:look},breathLife:{value:life},wash:{value:wash},clothFlow:{value:new T.Vector4(0,0,0,Number(boy))}}})
 for(let s of both){
   body.link['arm'+s].rotation.z=s*.237
   body.link['elbow'+s].rotation.set(-.073,0,s*(boy?-.081:-.112))
   body.link['hand'+s].rotation.z=-.106*s
   body.link['shoe'+s].rotation.y=(boy?.35:.18)*s
   grasp(body.link,s)
 }
 return {...body,m,body,look,life,wash}
}
