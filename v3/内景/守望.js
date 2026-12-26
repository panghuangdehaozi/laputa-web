import {Sphere} from 'three'
import {seeded} from '../../v2/旧城部件.js'
import {anchorLeg,chestPoint} from '../../v2/园丁.js'
import {memorial,shrine} from '../中轴.js'
import {v,batch,sin,cos,PI,tau,max,abs} from './造型.js'

// The three bodies touch different buttresses. These bearings are local
// to the stone. Keep the central inscription and its reflecting pool clear.
const resting=[
 [4.09,63.57,-.31,1.39,-.194,.119],
 [-6.34,61.66,.59,.32,-.17,-.19],
 [16.26,64.99,-.68,.85,.51,.098]
]
export function restingGround(group){
 const q=batch()
 for(const [u,d,yaw,hip] of resting){
    const a=memorial.angle+yaw,xyz=shrine(u,0,d)
    const length=hip<1?1.68:.94
    q.box([xyz[0]+.29*sin(a),(hip+1.42)*.5,xyz[2]+.29*cos(a)],[1.26,hip+1.44,length],0x383325,a)
 }
 const feet=q.put(group,{},false)
 feet.name='静卧的旧守卫'
 feet.visible=false
 return feet
}

function repose({bones:b,rig},index,bounds){
 const [u,d,yaw,h,lean,tilt]=resting[index]
 b.root.position.set(...shrine(u,-.038,d))
 b.root.rotation.y=memorial.angle+yaw
 b.hip.position.y=h
 b.trunk.rotation.set(lean,-tilt*.57,tilt,'YXZ')
 b.head.rotation.set([.267,.64,.41][index],-.22+index*.21,[.19,-.39,-.32][index])
 b.perch.scale.setScalar(.00001)
 for(const s of [-1,1]){
   const leg=index===0?[.254*s,0,.43+s*.08]:
     index===1?[.377*s,.04,s<0?.91:1.23]:[.34*s,0,s<0?.48:-.73]
   anchorLeg(b,s,v(...leg),s*.21,index===2&&s>0?1.35:-.08)
   let a=0,c=0
   for(let j=0;j<7;j++){
      const f=j/6
      // One arm is trapped between roots. The others lie forward on
      // the ground or curve down from a still intact shoulder.
      const lift=index===0?.13-.16*f-.13*s:index===1?.36-.4*f:lean*.12+.21*s
      const angle=index===0?-.09-s*.15+.04*sin(j):index===1?
        -(s<0?.13:.16)-(s<0?.89:1.21)*f**3-.032*s:-.12-.89*f*f+.2*s
      b['sleeve'+s+'_'+j].rotation.set(angle-a,s*.014,s*(lift-c),'ZXY')
      a=angle;c=lift
   }
   b['hand'+s].rotation.set(index===0?-.035:index===1?s<0?.13:.18:-.51,s*.21,.08*s)
 }
 rig.updateMatrixWorld(true)
 if(bounds)rig.boundingSphere=new Sphere().copy(bounds)
 else rig.computeBoundingSphere()
}

export function sleepUnderTree(group,guide,packet,cached){
 const sleepers=[],q=batch(),u=seeded(2407)
 // Bake only the vines and flowers. The armour reuses the living
 // keeper's single vertex/index buffer with a separate frozen skeleton.
 const p=(node,x,y,z)=>v(x,y,z).applyMatrix4(node.matrixWorld).toArray()
 function shoot([x,y,z],height,f){
    const a=u(0,tau),d=height*u(.09,.61),w=height*.097
    const tip=[x+cos(a)*d,y+height,z+sin(a)*d]
    for(let i=0;i<3;i++){
       const t=i*.5,l=(1-t*t)*w
       for(const s of [-1,1])q.point([x+cos(a)*d*t*t+sin(a)*s*l,y+height*t,z+sin(a)*d*t*t-cos(a)*s*l],
            i?0x8da94e:0x1e4a2c,.71+t*.65)
       if(i)q.strip(2,false)
    }
    if(f){
       const [x,y,z]=tip
       for(let j=0;j<5;j++){
          const a=tau*j/5
          q.egg([x+cos(a)*.013,y+sin(a)*.011,z-sin(a)*.007],[.011,.01,.009],0xfff7da,a,0)
       }
       q.egg(tip,[.011,.01,.013],0xf1bd62,0,0)
    }
    return tip
 }
 function velvet(node,surface,seed){
    const tint=[0x27452b,0x426535,0x597434,0x70853f,0x8d9b48]
    for(let j=0;j<=11;j++){
       const t=j/11
       for(let i=0;i<51;i++){
          const a=i/51*tau
          const k=sin(5*a+seed+t)+.6*sin(11*a-2*t)
          q.point(p(node,...surface(a,t,k)),tint[j<2?0:j<6?1:j<9?2:3],.84+.17*k+u(-.08,.08))
       }
       if(j)q.strip(51)
    }
    // The soft underside of the moss peels from the chest. Short
    // leaflets curl around the shell and follow the seam into the shade.
    const dew=seeded(2484+seed)
    for(let j=0;j<171;j++){
       const a=j*2.399,k=dew(.014,.738)
       const pos=p(node,...surface(a,k,sin(5*a+seed+k)+.6*sin(11*a-2*k)))
       const size=dew(.014,.071)*(seed<4?1:.51)
       fern(pos,1.571-a-memorial.angle+dew(-.85,.85),size,size*.31)
    }
    // Short lobes hang off the lip. Keep each tuft embedded in the
    // moving outline of the seam, including the underside of the mask.
    const edge=seeded(617+seed),n=seed<4?86:43
    for(let j=0;j<n;j++){
       const a=(j+edge(-.32,.32))*tau/n,t=edge(.001,.057)
       const drip=sin(5*a+seed+t)+.6*sin(11*a-2*t)
       const point=p(node,...surface(a,t,drip))
       const width=edge(.014,.042)*(seed<4?1.02:.59)
       const h=width*(1.17+.41*drip)
       q.egg(point,[width*1.19,h,width],tint[edge()<.56?0:1],a,0)
       if(j%4===0&&seed<4)fern(point,1.57-a-memorial.angle,edge(.036,.099),width*.53)
    }
    for(let j=0;j<129;j++){
       const a=u(0,tau),t=u(.05,.98),point=p(node,...surface(a,t,0)),r=u(.012,.04)
       q.egg(point,[r,r*.73,r*1.22],tint[Math.floor(t*3+u(.1,1.84))],a,0)
       if(t>.48&&u()<.82)shoot(point,u(.046,.135),j%13===0)
    }
 }
 // The first arm ring and the shoulder joint sag at different angles.
 // Bridge the seam with a skirt of moss that thins to tiny fernlets on
 // the dry outer plate. Each leaf has two folded faces and a darker root.
 function fern(point,a,len,width){
    const [x,y,z]=point,dx=cos(a),dz=sin(a)
    for(let i=0;i<6;i++){
       const t=i*.2,h=len*(t*.23-t*t*.68),w=width*(sin(PI*t)**.69+.027)
       for(const s of [-1,0,1]){
          const r=len*t*(1+.144*sin(4*t))
          q.point([x+dx*r+s*dz*w,y+h+(s===0?w*.39:0),z+dz*r-s*dx*w],
            !i?0x132f20:i<3?0x31643c:s===0?0x8aaf49:0x5e8d36,.71+t*.46)
       }
       if(i)q.strip(3,false)
    }
 }
 function mantle(trunk,s,i){
    const rim=(a,t)=>{
       const h=.416+.102*sin(a*3+s*2.4)+.017*cos(17*a)+.036*sin(a*8+i)
       const k=t*.5*PI
       const r=.219*cos(k)+.012*sin(a*4+i)*(1.-t)+.007*sin(17*a+9*t+s)
       const y=h+(.94-h)*sin(k)**.73+.032*sin(3*a+1.3*i)*t*(1-t)
       return p(trunk,s*(.548+r*sin(a)),y,.93*r*cos(a))
    }
    for(let k=0;k<=9;k++){
       for(let j=0;j<48;j++){
          const a=j*tau/48
          q.point(rim(a,k/9),k===0?0x173c2b:k<5?0x35643a:k<8?0x55823b:0x749549,
                u(.864,1.13)+.1*sin(a*7+s))
       }
       if(k)q.strip(48,true,s<0)
    }
    const hem=seeded(3997+2*i+s)
    for(let j=0;j<41;j++){
       const a=j*tau/41,base=rim(a,hem(.001,.027)),b=hem(.012,.034)
       q.egg(base,[b,b*hem(.8,1.83),b*.91],j%3===0?0x31512c:0x24462b,a,0)
    }
    for(let j=0;j<99;j++){
       const a=j*2.399,k=u(.014,.925),point=rim(a,k),size=u(.014,.043)
       q.egg(point,[size,size*.919,size*1.12],k<.24?0x22533a:k>.71?0x638b36:0x467634,a,0)
       if(j%3===0)fern(point,a-.74,u(.042,.104),size*.64)
       if(j%4===1&&k>.53)shoot(point,u(.056,.145),j%5===0)
    }
    for(let j=0;j<15;j++){
       const a=u(-.14,2.72)
       const base=rim(a,.018)
       const down=[base[0]-.012*s,base[1]-u(.055,.211),base[2]+u(.01,.046)]
       q.tube([base,down],[.008,.0023],0x31532b,4,3,a,.08)
       fern(down,1.6+.84*s,u(.024,.066),.019)
    }
 }
 let roost
 resting.forEach((row,i)=>{
    const old=guide.sleep(),b=old.bones
    sleepers.push(old)
    repose(old,i,packet?.rest[i])
    if(cached)return
    velvet(b.trunk,(a,t,k)=>{
       const base=.448+.147*sin(4*a+.7*i)+.036*sin(13*a)+.056*cos(a)+.049*cos(a*7.+.5*i)+.023*sin(17*a+i)
       const y=base+(.946-base)*t
       return chestPoint(a,y,.018+.019*t+.008*k)
    },i)
    velvet(b.head,(a,t,k)=>{
       // Expose one side of the face plate under a soft hanging edge.
       const h=.052+.201*cos(a)+.047*sin(5*a+i)+.048*sin(11*a)
       const y=h+(.439-h)*t,cap=max(.025,1-t*t)
       const r=(.219+.012*k-.016*cos(a))*Math.sqrt(cap)
       return [sin(a)*r,y,cos(a)*r-.004]
    },i+4)
    for(const s of [-1,1]){
       mantle(b.trunk,s,i)
       if(i===1&&s===1)roost=shoot(p(b.trunk,.53,.926,.076),.154,true)
       for(let j=0;j<15;j++){
          const a=(j*.377+1.11*i)+s
          const k=.23+.11*sin(a*3)
          fern(p(b.head,.149*sin(a),k,.16*cos(a)),a,.047,u(.007,.017))
       }
       const node=b.root
       const side=s===1?.14:.072
       // A thick root passes behind one leg, catches the wrist, and
       // disappears into the moss bank. Branchlets wind around the cuffs.
       const anchored=i===2?.85:.42
       const fleck=s===1?0x485638:0x374331
       q.tube([p(node,s*2.85,-.45,-3.84),p(node,s*1.9,.09,-2.68),
         p(node,s*.92,anchored,-.87),p(node,s*.78,.31,.04),
         p(node,s*.49,.19,.46),p(node,s*.17,-.23,1.62)],
          [side*2.6,side*2,side*1.5,side,.061,.007],fleck,9,27,i+1,.146)
       for(let j=0;j<4;j++){
          const o=s*u(.42,1.11)
          q.tube([p(node,o,.02,-2.47),p(node,o*.78,.34,-.39),
             p(node,o,.27,.08),p(node,o*1.16,.14,.31),p(node,o*1.75,-.04,.92)],
             [.111,.054,.047,.024,.006],j%2?0x3e432c:0x455332,6,16,j,.18)
       }
       const points=[]
       for(let j=0;j<24;j++){
          const k=Math.floor(j/4),joint=b['sleeve'+s+'_'+k],a=i+s*j*.35
          const bud=p(joint,.162*sin(a),-(j%4)*.057,.15*cos(a))
          if(j%2===0||i===1)fern(bud,a+cos(2*j),u(.046,.104),u(.009,.027))
          points.push(bud)
       }
       q.tube(points,[.022,.018,.013,.009,.002],0x51602c,6,33,i,.14)
       for(let j=0;j<42;j++){
          const a=u(0,tau),pt=p(node,s*u(.14,1.03),u(-.03,.08),u(-.13,.67))
          q.egg(pt,[.16,u(.04,.166),.18],j%2?0x30592d:0x467531,a,0)
          shoot(pt,u(.19,.43),j%7===1)
       }
    }
 })
 if(cached)return {sleepers,overgrowth:cached,roost:packet.roost}
 const overgrowth=q.put(group)
 overgrowth.name='苔衣 · 细根与石竹'
 return {sleepers,overgrowth,roost}
}
