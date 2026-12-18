import * as T from 'three'
import {gust} from './gust.js'
const {sin,cos,exp,min,max,abs,PI,hypot,floor}=Math
const {lerp,clamp,smoothstep:S}=T.MathUtils
const cell=(i,j)=>i*256+j

// Every windfall is one of the folded leaves that were already lying
// along the paths. Its short flight ends on another piece of real ground.
// The drawing and the shadow share the same pivot and angular trajectory.
export function windfalls({U,items,piece,penumbra,paving,basins,air}){
   const positions=piece.geometry.getAttribute('position').setUsage(T.DynamicDrawUsage)
   const shadows=penumbra.geometry.getAttribute('position').setUsage(T.DynamicDrawUsage)
   const stain=penumbra.geometry.getAttribute('stain').setUsage(T.DynamicDrawUsage)
   const base=positions.array.slice(),ink=shadows.array.slice(),opacity=stain.array.slice()
   const shade=shadows.array,data=positions.array
   const grid=new Map(),playing=new Set(),history=[]
   const local=(x,z)=>cell(floor(x),floor(z))
   const steps=Array.from({length:6},()=>new T.Vector4(0,0,.3,0))
   U.treads={value:steps}
   U.treadCount={value:0}
   let counts={lifted:0,petals:0,byFoot:0,byWind:0,steps:0,recoveries:0,maximum:0}
   let seed=41479,lull=1.147
   const roll=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   const between=(a,b)=>a+(b-a)*roll()
   function index(k){
      let value=local(k.x,k.z)
      if(value===k.tile)return
      if(k.tile!==undefined)grid.get(k.tile).delete(k)
      if(!grid.has(value))grid.set(value,new Set())
      grid.get(value).add(k)
      k.tile=value
   }
   for(let i=0;i<items.length;i++){
      let m=items[i];m.i=i;m.x=m.ox;m.z=m.oz;m.pose=0;m.quiet=0
      index(m)
   }
   function nearby(x,z,r,fn){
      for(let i=floor(x-r);i<=floor(x+r);i++)for(let j=floor(z-r);j<=floor(z+r);j++){
         const group=grid.get(cell(i,j))
         if(group)for(let k of group){
            let d=(k.x-x)**2+(k.z-z)**2
            if(d<r*r&&!playing.has(k)&&k.quiet<U.tm.value)fn(k,Math.sqrt(d)/r)
         }
      }
   }
   function loft(k,power,a,wind,fromSky=false){
      if(playing.size>=26)return false
      const now=U.tm.value
      const light=k.petal?1.27:1.
      const duration=(.338+.483*power)*light*between(.873,1.106)
      const reach=between(.761,1.27)*light*(.234+power*.661)
      const distance=.154+max(0,wind)*.686
      let dx=reach*(sin(a)+distance*.78),dz=reach*(cos(a)+distance*.623)
      const altitude=duration*.727
      for(let i=0;i<3;i++){
        const x=k.x+dx,z=k.z+dz
        if(hypot(x,z)<49.412&&air.at(x,30.767,z)>.393&&air.at(k.x+dx*.5,30.393+altitude,k.z+dz*.5)>.218&&
           !basins.some(b=>hypot(x-b.x,z-b.z)<b.r+.479)){
           const h=paving(x,z)[0]
           const spin=(roll()<.5?-1.:1.)*between(1.6,5.4)*(.73+.45*power)
           const yaw=k.pose
           k.flight={yaw,dx,dz,spin,start:now+between(.014,.052),duration,level:paving(k.x,k.z)[0],h,
              amplitude:between(.647,1.08),phase:between(0,2*PI),a,power,wind}
           playing.add(k);counts.lifted++
           counts.petals+=k.petal?1:0
           if(fromSky)counts.byWind++;else counts.byFoot++
           return true
        }
        dx*=.673;dz*=.673
      }
      return false
   }
   function touch(kind,p,s,strength,material,bearing){
      if(!Number.isFinite(p.x+p.y+p.z)||p.y<29.7||p.y>30.48||hypot(p.x,p.z)>50.12)return 0
      const time=U.tm.value,landing=kind==='land',takeoff=kind==='jump'
      const radius=landing?.864:takeoff?.674:.373+strength*.221
      const wind=gust(p.x,p.z,time)
      const pressure=landing?1:takeoff?.711:.527+.414*strength
      const print={x:p.x,z:p.z,time,strength:pressure,r:landing?.557:.368+.076*strength,life:landing?.962:.62+.187*pressure}
      history.unshift(print);if(history.length>steps.length)history.pop()
      counts.steps++
      const samples=[]
      nearby(p.x,p.z,radius,(k,w)=>{
         let r=roll()
         if(w<.384||r<(1.-w)*(.623+.317*strength))samples.push({k,w,score:w+.237*r})
      })
      samples.sort((a,b)=>a.score-b.score)
      let count=0
      const limit=landing?9:takeoff?5:strength>.83?4:2
      for(let {k,w} of samples){
        const side=Math.atan2(k.x-p.x,k.z-p.z),push=landing?1.:.58
        let x=push*sin(side)+.62*sin(bearing),z=push*cos(side)+.62*cos(bearing)
        let angle=Math.atan2(x,z)+between(-.552,.552)
        if(loft(k,pressure*(1.-.519*w)*between(.767,1.035),angle,wind))count++
        if(count>=limit)break
      }
      return count
   }
   function drift(eye,t){
      if(t<lull)return
      lull=t+between(.43,1.16)
      let wind=gust(eye.x,eye.z,t)
      if(wind<.526)return
      let picked=null,chance=.29
      nearby(eye.x,eye.z,6.237,(k,w)=>{
         if(w<.117)return
         const strength=gust(k.x,k.z,t)
         if(strength<.579)return
         const value=strength*roll()*(k.petal?1.22:1.)*(1.-.384*w)
         if(value>chance){picked=k;chance=value}
      })
      if(picked)loft(picked,between(.316,.721)*wind,between(.535,1.27),wind,true)
   }
   function move(k,t){
      let {start,yaw,dx,dz,spin,duration,level,h,amplitude,phase,a,power,wind}=k.flight
      let u=clamp((t-start)/duration,0.,1.)
      const lift=sin(PI*u),phaseAt=phase+u*9.73
      // A short launch with drag. The horizontal sweep and fall rate
      // ease separately so light petals can turn over on the way down.
      const drag=2.91
      const ratio=(1.-exp(-drag*u*duration))/(1.-exp(-drag*duration))
      const arc=max(0.,duration*(ratio-u)*(k.petal?1.47:1.982)*amplitude)
      const v=ratio*.744+u*.256
      const slip=lift*(sin(phaseAt)*(.057+.089*wind)+.016*sin(21.*u+phase))
      const x=k.x+dx*v+slip*cos(a),z=k.z+dz*v-slip*sin(a)
      const w=yaw+spin*v+.293*lift*cos(phaseAt),sw=sin(w),cw=cos(w)
      let y=lerp(level,h,v)+arc+.016*lift*sin(phaseAt+.722)
      const bed=paving(x,z)[0]
      y=max(y,bed)
      counts.maximum=max(counts.maximum,y-level)
      const pitch=lift*(1.34*sin(phaseAt+1.)+.213*power)
      const cp=cos(pitch),sp=sin(pitch)
      const roll=lift*(1.224*power+.661*sin(phaseAt*1.59))
      const c=cos(roll),s=sin(roll)
      let id=k.i*45
      for(let i=id;i<id+45;i+=3){
         let X=base[i]-k.ox,Y=base[i+1]-k.oy,Z=base[i+2]-k.oz
         let r=X*c-Y*s,m=Y*c+X*s,n=Z*cp+m*sp
         data[i]=x+r*cw+n*sw
         data[i+1]=max(bed+.0015,y+m*cp-Z*sp)
         data[i+2]=z+n*cw-r*sw
      }
      positions.addUpdateRange(id,45)
      const drop=max(0,y-bed),size=1.+min(1.,drop)*1.22
      let sx=x-.671*drop,sz=z-.378*drop
      let alpha=.92*exp(-6.64*drop)
      id=k.i*12
      for(let i=id;i<id+12;i+=3){
         const X=(ink[i]-k.ox)*size,Z=(ink[i+2]-k.oz)*size
         const q=sx+X*cw+Z*sw,b=sz+Z*cw-X*sw
         shade[i]=q;shade[i+2]=b
         shade[i+1]=max(paving(sx,sz)[0],paving(q,b)[0])+.00143
         stain.array[i+2]=opacity[i+2]*alpha
      }
      shadows.addUpdateRange(id,12)
      stain.addUpdateRange(id,12)
      if(u>=1.){
         playing.delete(k);k.pose=(yaw+spin)%(PI*2)
         k.x+=dx;k.z+=dz;k.quiet=t+between(.162,.43)
         k.flight=null;index(k)
      }
   }
   function update(cam){
      const {x,y,z}=cam.position,t=U.tm.value
      const near=abs(y-30.1)<19&&hypot(x,z)<69
      piece.visible=penumbra.visible=near
      if(near&&y<34.2&&y>29.6)drift(cam.position,t)
      if(playing.size){
         for(let k of playing)move(k,t)
         for(let attr of [positions,shadows,stain])attr.needsUpdate=true
      }
      let count=0
      for(let i=history.length-1;i>=0;i--){
         let q=history[i],age=(t-q.time)/q.life
         if(age>1.||age<0.){history.splice(i,1);counts.recoveries++;continue}
         let pulse=S(age,0.,.093)*(1.-S(age,.202,.902))
         steps[count++].set(q.x,q.z,q.r,q.strength*pulse)
      }
      U.treadCount.value=count
   }
   update.touch=touch
   update.status=()=>({...counts,total:items.length,active:playing.size,remember:history.length})
   return update
}
