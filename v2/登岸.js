import {Box3,DynamicDrawUsage,Sphere,BufferGeometry,ShaderMaterial,BackSide,Mesh} from 'three'
import {rng,TAU,sin,cos} from './造型.js'

// A unit of model length is ten metres. Join the two side hatches to
// the centre hatch by way of the flagstones. All turns lie on the deck
// or in the shadow of a ship's doorway. Nothing enters the reserved hall.
const {PI,min,max,floor,abs,sqrt}=Math
const run=.519,turn=.108,inside=.235,berth=6.53
const threshold=-35.091,crossing=-31.917
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const course=[]
let x=berth-turn,z=threshold,a=0,length=0
function append(l,angle=0){
   const r=angle?l/angle:0
   course.push({x,z,a,r,l,start:length})
   if(angle){x+=r*(cos(a)-cos(a+angle));z+=r*(sin(a+angle)-sin(a))}
   else{x+=l*sin(a);z+=l*cos(a)}
   length+=l
   a+=angle
}
for(let j of [-1,1]){
   const r=run+j*turn
   append(crossing-run-threshold)
   append(PI*.5*r,j*PI*.5)
   append(berth-inside-2*run)
   append(PI*.5*r,j*PI*.5)
   append(crossing-run-threshold)
   append(PI*turn,PI)
}
export function travelled(p,t){
   // Neighbours ease together. The final term is each traveller's
   // own cadence, small enough to leave a gap when both feet plant.
   return p.origin+t*p.speed+.032*sin(.594*t+p.side)+.009*sin(t*1.271+p.phase)
}
export function passage(p,d,q){
   let t=d-length*floor(d/length),j=0
   while(j+1<course.length&&t>=course[j+1].start)j++
   const {x,z,a,r,start}=course[j]
   const e=t-start,b=r?a+e/r:a
   const s=sin(b),c=cos(b)
   // The queues spread into loose pairs between the waiting parties.
   // Taper back to the hatch centre as each one approaches the U turn.
   const spread=p.spread||0
   const x0=x+(r?r*(cos(a)-c):e*s),z0=z+(r?r*(s-sin(a)):e*c)
   const level=smooth((z0-threshold-.126)/.71)
   const along=Math.abs(x0)
   const centre=level*smooth((along-.92)/.976)*smooth((5.56-along)/.726)
   const drift=p.lane+.011*sin(t*TAU*4/length+p.phase)
   const offset=drift+(level*.035+centre*.156)*spread
   // Open the stream into two files on either side of the walking lane.
   // Hold the old door positions aboard, then fan out over the gangway.
   // The foot sampler below follows exactly the same path as the torso.
   const u=min(1,max(0,(z0+34.97)/1.94))
   const fan=smooth(u)
   // Keep the centre files aboard the narrow approach. Open out only
   // on the quay, with a continuous tangent on either side of the hinge.
   const b0=min(1,max(0,(z0+33.074)/.877))
   const quay=smooth(b0),side=smooth((x0-4.68)/.98)
   const wide=1-smooth((x0-.94)/2.42)
   const spreadX=.019+.2*quay
   const shift=spreadX*wide-.148*c*side
   q.x=p.side*(x0+offset*c+shift*fan)
   q.z=z0-offset*s
   // Differentiate both the turning radius and the offset. Otherwise
   // the shoulders lead the heels through the narrow end of a bend.
   const slope=k=>k>0&&k<1?6*k*(1-k):0
   const bend=r?1/r:0
   const across=.2*wide*c*slope(b0)/.877-spreadX*s*slope((x0-.94)/2.42)/2.42+
      .148*s*(bend*side-c*slope((x0-4.68)/.98)/.98)
   const speed=1-offset*bend
   const heading=s*speed+shift*c*slope(u)/1.94+fan*across
   const norm=1/sqrt(heading*heading+c*c*speed*speed)
   q.s=p.side*heading*norm;q.c=c*speed*norm
   q.y=q.z< -33.109?1.252:1.262
   return q
}
export function streams(){
   const rnd=rng(701325),paths=[]
   for(const side of [-1,1]){
      const count=side===1?54:58,speed=side===1?.1347:.1473
      const lines=[],gap=length/count
      // Keep some pairs together, then leave a gap where someone has
      // stopped to greet a friend. Close the circuit without a seam.
      let extra=0
      for(let i=0;i<count;i++){
         const u=rnd(),space=u<.42?rnd(0,.069):u<.802?rnd(.13,.351):rnd(.537,.891)
         extra+=space
         lines.push(space)
      }
      let origin=rnd(.08,gap)
      const stride=.216
      for(let i=0;i<count;i++){
         const phase=rnd(0,TAU)
         const p={side,phase,speed,lane:rnd(-.023,.017),spread:rnd(-1,.24),
            step:rnd(.121,.158),origin}
         origin+=stride+lines[i]*(length-stride*count)/extra
         paths.push(p)
      }
   }
   return paths
}
// Leave room for luggage as well as elbows. Only the fixed waiting
// groups need to query the space swept by the moving queues.
export function offRoute(){
   const row={lane:0,phase:0,side:1},P={}
   const near=[]
   for(let i=0;i<360;i++){
      passage(row,length*i/360,P)
      near.push(P.x,P.z)
   }
   return (x,z)=>{
      x=abs(x)
      for(let j=0;j<near.length;j+=2)if((near[j]-x)**2+(near[j+1]-z)**2<.145**2)return false
      return true
   }
}

// Lock each foot to the track in world space for the whole support
// phase, including a change of heading. The other foot travels in an
// arc. Evaluate absolute time, so paused and exported views agree.
const P={},A={},B={},foot={},next={}

function stride(p,d,side,q){
   let on=d/p.step+p.phase+(side>0?.5:0)
   const u=on-floor(on),start=d+(.277-u)*p.step
   passage(p,start,A)
   passage(p,start+p.step,B)
   const v=min(1,max(0,(u-.554)/.446)),k=smooth(v)
   const lane=side*.00827
   const x=A.x+lane*A.c+(B.x-A.x+lane*(B.c-A.c))*k
   const z=A.z-lane*A.s+(B.z-A.z-lane*(B.s-A.s))*k
   const h=sin(PI*v)**2
   q.x=(x-P.x)*P.c-(z-P.z)*P.s-lane
   q.z=(x-P.x)*P.s+(z-P.z)*P.c
   q.y=A.y+(B.y-A.y)*k+.0114*h-P.y
   const s=A.s+(B.s-A.s)*k,c=A.c+(B.c-A.c)*k
   const n=1./max(.3,sqrt(s*s+c*c))
   q.c=(P.c*c+P.s*s)*n;q.s=(P.c*s-P.s*c)*n
   q.wx=x;q.wz=z;q.ws=s*n;q.wc=c*n;q.lift=h
   return q
}
// Reserve room before the visitor reaches a queue. Keep a chosen side
// until they pass. Otherwise a shoulder crossing the middle of the line
// would snap a passenger from one side of the path to the other.
function clearance(e,p,hero,mate,c,s){
   const reach=e.path?.364:.412
   let left=0,right=0,hold=false
   for(let i=0;i<2;i++){
      const w=i?mate:hero
      if(!w||abs(p.y-w.y)>.196)continue
      const dx=p.x-w.x,dz=p.z-w.z
      const cross=dx*c-dz*s,along=abs(dx*s+dz*c)
      if(abs(cross)>.249||along>=reach)continue
      const radius=.103*smooth((reach-along)/(reach-.08))
      if(abs(cross)<.054)hold=true
      // Keep the nearest free gap on either side of the party, including
      // a gap between them. A second independent push would undo the first.
      if(abs(cross)<radius){
         right=max(right,radius-cross)
         left=min(left,-radius-cross)
      }
   }
   if(!right){e.yieldSide=0;return 0}
   for(let i=0;i<2;i++){
      const w=i?mate:hero
      if(!w||abs(p.y-w.y)>.196)continue
      const dx=p.x-w.x,dz=p.z-w.z
      const cross=dx*c-dz*s,along=abs(dx*s+dz*c)
      const radius=.103*smooth((reach-along)/(reach-.08))
      if(abs(right+cross)<radius)right=radius-cross
      if(abs(left+cross)<radius)left=-radius-cross
   }
   if(!hold||!e.yieldSide||abs(right+left)>.103)e.yieldSide=right< -left?1:-1
   return e.yieldSide>0?min(.146,right):max(-.146,left)
}
// A bystander should only react to an approaching path, independently
// of which way their own toes point. Teleports do not imply a heading.
function heading(w,q,dt){
   const x=w?w.x-q.x:0,z=w?w.z-q.z:0,r=x*x+z*z
   const moving=dt>0&&dt<.22&&r>dt*dt*.0036&&r<dt*dt*2.25
   const length=moving?sqrt(r):1
   q.s=moving?x/length:0;q.c=moving?z/length:0
   q.x=w?.x;q.z=w?.z
}
function makeWay(e,p,hero,mate,t,lead,friend){
   const dt=t-e.lastSeen
   e.lastSeen=t
   const old=e.shift||0
   if(!hero){
      e.yieldSide=e.shift=e.shuffle=0
      return 0
   }
   // Keep the axis through the recovery. Re-evaluating it every frame
   // caused two wide scissor steps even for an entirely clear pass.
   if(!e.path&&(!old||!(dt>0&&dt<.22))){
      let range=.412*.412,threat=false
      for(let i=0;i<2;i++){
         const w=i?mate:hero
         if(!w||abs(p.y-w.y)>.196)continue
         const x=p.x-w.x,z=p.z-w.z,r=x*x+z*z
         const q=i?friend:lead,moving=q.c||q.s
         if(r>=range||r>.011&&(x*q.s+z*q.c<=0||abs(x*q.c-z*q.s)>.103))continue
         range=r;threat=true
         if(moving){
            e.c=q.c;e.s=q.s
         }else{
            const back=abs(x*p.c-z*p.s)>abs(x*p.s+z*p.c)
            e.c=back?p.s:p.c;e.s=back?-p.c:p.s
         }
      }
      if(!threat){e.shift=e.shuffle=e.yieldSide=0;return 0}
   }
   const c=e.path?p.c:e.c,s=e.path?p.s:e.s
   const target=clearance(e,p,hero,mate,c,s)
   // On a broadside crossing the nearest free place can switch sides.
   // Give the passenger time to get there, keeping both feet in sync.
   const v=e.path?(target?.273:.177):target?.164:.135
   const timed=dt>0&&dt<.22
   const step=e.shift=timed?old+min(v*dt,max(-v*dt,(target-old)*(1-Math.exp(-23*dt)))):target
   e.shuffle=timed?min(1,abs(step-old)/(.068*dt)):0
   if(abs(step)<.0001){e.shift=e.shuffle=0;return 0}
   let mx=step*c,mz=-step*s
   // At the turnaround the closed bulkhead is only a few steps behind.
   if(p.z+mz< -35.199){
      mz=-35.199-p.z
      mx=max(-.087,min(.087,step))
   }
   if(p.z< -33.12){
      const lane=Math.round(p.x/berth)*berth
      mx=min(lane+.522,max(lane-.522,p.x+mx))-p.x
   }
   p.x+=mx;p.z+=mz
   if(e.path)for(const q of [foot,next]){q.wx+=mx;q.wz+=mz}
   return step
}
// Use the spare UV field to fade whole silhouettes in front of the lens.
function occlusion(p,hero,eye){
   if(!hero||!eye||Math.abs(hero.y-p.y)>.58)return 0
   const ax=eye.x-hero.x,az=eye.z-hero.z,r=max(.0001,ax*ax+az*az)
   const dx=p.x-hero.x,dz=p.z-hero.z,u=(ax*dx+az*dz)/r
   if(u<=0||u>1.42)return 0
   const aim=hero.y+.095
   const height=aim+(eye.y-aim)*min(u,1)
   const vertical=smooth((p.y+.205-height)/.032)*smooth((height-p.y+.043)/.045)
   const side=Math.abs(az*dx-ax*dz)/sqrt(r)
   // The cone narrows towards the eye. The old, widening cone erased
   // walkers at the screen edge even with clear air between the faces.
   const screen=smooth((.059-.022*min(1,u)-side)/.021)*smooth(u/.097)*smooth((1.11-u)/.149)
   return vertical*screen
}
// Project one narrow, coloured edge around nearby silhouettes. Both draws
// reuse the same posed buffers, including the moving draw range. Fade the
// width to zero well before a person leaves the foreground portion.
function contours(mesh){
   const g=new BufferGeometry()
   for(const [k,a] of Object.entries(mesh.geometry.attributes))g.setAttribute(k,a)
   g.setIndex(mesh.geometry.index)
   const m=new ShaderMaterial({
      side:BackSide,vertexColors:true,depthWrite:false,
      vertexShader:`varying vec3 dye;
        void main(){
           vec4 q=modelViewMatrix*vec4(position,1.);
           vec3 n=normalMatrix*normal;
           float near=1.-smoothstep(.36,1.05,length(q.xyz));
           float skin=step(1.,uv.y)*smoothstep(.17,.43,color.r);
           float width=near*min(.00053,-.000734*q.z)*(1.-.54*skin);
           q.xy+=width*n.xy*inversesqrt(.046+dot(n.xy,n.xy));
           q.z-=width*.97;
           dye=color.rgb;
           gl_Position=projectionMatrix*q;
        }`,
      fragmentShader:`varying vec3 dye;
        void main(){gl_FragColor=vec4(vec3(.037,.019,.021)+.155*dye,1.);}`
   })
   const lines=new Mesh(g,m)
   lines.name='北港 · 衣缘'
   lines.frustumCulled=false
   lines.visible=false
   lines.renderOrder=1
   mesh.add(lines)
   return lines
}

function articulate(mesh,rows,ink){
   const {position,normal,uv}=mesh.geometry.attributes
   const mask=uv.setUsage(DynamicDrawUsage).array
   const bind=position.array.slice(),directions=normal.array.slice()
   // The integer part of U carries the short occlusion fade. Paint stays
   // attached to the bind pose, including the elbow and finger creases.
   const paper=j=>.5+3.51*bind[j]-.973*bind[j+2]
   // The adults stand at slightly different heights. Preserve foot
   // contact and the measured stride, varying the rise at the waist.
   for(const e of rows){
      const offset=e.height
      // In a live arrival only queues already on shore are present.
      // A traveller just rounding the hatch bend must also wait for
      // the bridge, even if they have already crossed the half turn.
      if(e.path){
         const d=travelled(e.path,0),u=d-length*floor(d/length)
         if(passage(e.path,d,P).z< -33.024){
            const exit=u<course[6].start?course[6].start:length
            e.board=max(d+.001,d-u+exit-turn*PI*.5)
         }
      }
      if(e.folding){
         // Feather the bend across the last rings of the upper sleeve.
         e.folding.start=e.folding.first+6*10*3
         e.folding.end=e.bound[e.handed===1?4:2]
         e.folding.elbow[1]+=offset
      }
      const [a,,c,,f,g,h,end]=e.bound
      for(let j=a,i=2*(a/3);j<end;j+=3,i+=2){
         mask[i]=paper(j)
         const palm=j>=e.hands[0]&&j<c||j>=e.hands[1]&&j<f
         mask[i+1]=5*bind[j+1]+(palm?2:j>=g&&j<h?1:0)
         bind[j+1]+=offset*smooth((bind[j+1]-.05)/.052)
      }
      if(e.folding){
         const q=e.folding
         q.base=bind.slice(q.start,q.end)
         q.normals=directions.slice(q.start,q.end)
      }
   }
   const out=position.setUsage(DynamicDrawUsage).array,rot=normal.setUsage(DynamicDrawUsage).array
   // Transform contiguous pieces in one pass. Hats, coats, straps and
   // parcels move with the part carrying them. No per-person draw calls.
   function rigid(lo,hi,c,s,x,y,z,angle=0,lift=.127,depth=0){
      const C=cos(angle),S=sin(angle)
      for(let j=lo;j<hi;j+=3){
         const a=bind[j],b=bind[j+1]-lift,k=bind[j+2]-depth
         const f=depth+k*C+b*S
         out[j]=x+a*c+f*s
         out[j+1]=y+lift+b*C-k*S
         out[j+2]=z+f*c-a*s
         const u=directions[j],v=directions[j+1],w=directions[j+2],m=w*C+v*S
         rot[j]=u*c+m*s;rot[j+1]=v*C-w*S;rot[j+2]=m*c-u*s
      }
   }
   // Bend the forearm about its own elbow before the arm swings at
   // the shoulder. Blend at the cuff, and use the rest pose every tick.
   function fold(row,pitch,roll){
      const {start,end,elbow:[X,Y,Z],base,normals}=row
      const C=cos(pitch),S=sin(pitch),c=cos(roll),s=sin(roll)
      for(let j=start;j<end;j+=3){
         const i=j-start,t=smooth(i/129)
         const x=base[i]-X,y=base[i+1]-Y,z=base[i+2]-Z
         const q=C*y-S*z
         bind[j]=X+x+(c*x-s*q-x)*t
         bind[j+1]=Y+y+(s*x+c*q-y)*t
         bind[j+2]=Z+z+(S*y+C*z-z)*t
         const a=normals[i],b=normals[i+1],d=normals[i+2],m=C*b-S*d
         directions[j]=a+(c*a-s*m-a)*t
         directions[j+1]=b+(s*a+c*m-b)*t
         directions[j+2]=d+(S*b+C*d-d)*t
      }
   }
   // One foot holds while the other lifts. Blend down from the knee so
   // the shoe keeps its shape, and move the shadow with the supporting sole.
   const pace=.032
   function shuffle(e,lo,hi,i,weight,sway,dip){
      if(!e.planted||e.shift)rigid(lo,hi,P.c,P.s,P.x,P.y,P.z)
      const [x,z,w,d,c,s,alpha]=e.stamps[i]
      let dx=0,dz=0,lift=0
      if(e.shuffle){
         const beat=abs(e.shift)/pace
         const lead=e.shift*(P.c*e.c+P.s*e.s)<0?1:2
         const u=beat-floor(beat),q=min(1,max(0,2*u-(i===lead?0:1)))
         const offset=(smooth(q)-u)*pace*Math.sign(e.shift)*e.shuffle
         lift=4*q*(1-q)*e.shuffle
         dx=offset*e.c
         dz=-offset*e.s
         for(let j=lo;j<hi;j+=3){
            const k=1-smooth((bind[j+1]-.016)/.048)
            const looser=1-k
            out[j]+=k*dx+looser*sway*e.c
            out[j+1]+=k*lift*.0073+looser*dip
            out[j+2]+=k*dz-looser*sway*e.s
         }
      }
      if(weight>0)ink.drop(x+P.x-e.x+dx,z+P.z-e.z+dz,w,d,c,s,alpha*weight*(1-lift*.58))
   }
   function leg(lo,hi,q,side,bob){
      const hip=side*.00827
      const drop=.073+bob-q.y
      const gap=max(0,.039*.039-.25*(drop*drop+q.z*q.z+q.x*q.x))
      const forward=sqrt(gap)-.0035
      const knee=.5*q.z+forward,up=.5*(q.y+bob)+q.z*forward/.075
      for(let j=lo;j<hi;j+=3){
         const h=bind[j+1],r=bind[j]-hip,m=bind[j+2]
         const boot=1-min(1,max(0,(h-.014)*31.25))
         const thigh=min(1,max(0,(h-.046)*25.64))
         const middle=1-boot-thigh
         const dx=(q.x+q.s*m+(q.c-1)*r)*boot+.52*q.x*middle
         const dz=(q.z-q.s*r+(q.c-1)*m)*boot+middle*knee
         const x=r+hip+dx,z=m+dz
         out[j]=P.x+x*P.c+z*P.s
         out[j+1]=P.y+h+boot*q.y+middle*up+thigh*bob
         out[j+2]=P.z+z*P.c-x*P.s
         rot[j]=directions[j]*P.c+directions[j+2]*P.s
         rot[j+1]=directions[j+1]
         rot[j+2]=directions[j+2]*P.c-directions[j]*P.s
      }
   }
   // A passenger occupies one contiguous block in the single skinned
   // batch. Keep the whole crowd on the same clock, but only bend and
   // upload bodies in sight. Leave extra room around the elbows, cases,
   // and raised hands when they enter the field of view.
   const focus=new Sphere(undefined,.186)
   const index=mesh.geometry.index.setUsage(DynamicDrawUsage)
   const base=index.array.slice()
   // Crew blocks begin in authored order. An arriving passenger often
   // changes only the last few blocks. Keep an unchanged prefix in both
   // the CPU and GPU buffers, including the near outlines that share it.
   const order=rows.slice()
   const lines=contours(mesh)
   let clipped=false
   function schedule(){
      let count=0,slot=0,first=-1
      for(const close of [true,false]){
         for(const p of rows){
            if(!p.inView||p.drawEdges!==close)continue
            if(first<0&&order[slot]!==p)first=count
            order[slot++]=p
            if(first>=0)index.array.set(base.subarray(p.from,p.to),count)
            count+=p.to-p.from
         }
         if(close){
            lines.geometry.setDrawRange(0,count)
            lines.visible=count>0
         }
      }
      order.length=slot
      mesh.geometry.setDrawRange(0,count)
      if(first<0)return
      // Several simulation steps may precede the next actual draw.
      // Include an outstanding earlier write in the shared dirty span.
      const pending=index.updateRanges[0]
      if(pending)first=min(first,pending.start)
      index.clearUpdateRanges()
      index.addUpdateRange(first,count-first)
      index.needsUpdate=true
   }
   const lead={},friend={}
   let last=-Infinity,foreground=false
   return (t,hero,eye,frustum,traffic,mate)=>{
      const active=hero&&Math.abs(hero.x)<9&&hero.z< -30&&hero.z> -36&&Math.abs(hero.y-1.25)<.71?hero:null
      if(t===last&&!active&&!foreground&&!frustum&&!clipped&&traffic==null)return
      const dt=t-last
      heading(active,lead,dt)
      heading(active&&mate,friend,dt)
      clipped=!!frustum
      foreground=!!active
      let changed=false,crop=false,any=false
      last=t
      const walking=traffic==null?1:smooth(traffic/.41)
      for(const e of rows){
         const {x,y,z,path,phase,yaw,bound,style,handed,tilt}=e
         const [a,b,c,d,f,g,h,end]=bound
         const breath=sin(t*(1.41+phase*.044)+phase)
         const glance=sin(t*.724+phase)+.463*sin(t*1.811+3.61*phase)
         let step=0,rock=0,part=0,distance=0
         if(path){
            distance=travelled(path,traffic??t)
            if(traffic!=null&&distance<e.board){
               if(e.inView){e.inView=false;crop=true}
               continue
            }
            passage(path,distance,P)
         }else{
            P.x=x;P.y=y;P.z=z;P.c=cos(yaw);P.s=sin(yaw)
         }
         focus.center.set(P.x,P.y+.094,P.z)
         const visible=!frustum||frustum.intersectsSphere(focus)
         if(e.inView!==visible){e.inView=visible;crop=true}
         if(!visible)continue
         // The overall quay box can be in view while every person is
         // behind the lens. A dirty buffer with no ranges uploads in full.
         if(!any){
            any=true
            position.clearUpdateRanges();normal.clearUpdateRanges()
            ink.begin(active)
         }
         if(path){
            stride(path,distance,-1,foot)
            stride(path,distance,1,next)
            if(walking<1)for(const q of [foot,next]){
               q.x*=walking;q.z*=walking;q.y*=walking
               q.c=1+(q.c-1)*walking;q.s*=walking;q.lift*=walking
               const side=q===foot?-1:1
               q.wx=P.x+(side*.00827+q.x)*P.c+q.z*P.s
               q.wz=P.z+q.z*P.c-(side*.00827+q.x)*P.s
            }
            const cycle=TAU*(distance/path.step+path.phase)
            step=-cos(cycle-.153)*walking
            rock=(-.00264-.00229*cos(2*(cycle-.185)))*walking
         }
         part=makeWay(e,P,active,mate,t,lead,friend)
         let sway=0
         if(!path&&e.shuffle){
            const beat=TAU*part/pace
            sway=-.0063*sin(beat)*e.shuffle
            rock=-.0023*(1-cos(beat))*e.shuffle
         }
         if(frustum){
            position.addUpdateRange(a,end-a)
            normal.addUpdateRange(a,end-a)
         }
         const cover=active?max(occlusion(P,active,eye),occlusion(P,mate,eye)):0
         const old=e.veil||0
         // Only dither during a handover. The side of a face at rest may
         // graze the view cone indefinitely without covering the player.
         const flow=active&&dt>0&&dt<.22
         const hide=cover>(flow&&old>.5?.29:.65)?1:0
         const veil=flow?old+min(6*dt,max(-4.75*dt,hide-old)):hide
         const edges=!!eye&&veil<.001&&focus.center.distanceToSquared(eye)<1.55
         if(e.drawEdges!==edges){e.drawEdges=edges;crop=true}
         const weight=1-veil
         if(path){
            if(!e.planted||part||walking){
               leg(a,b,foot,-1,rock);leg(c,d,next,1,rock)
            }
            ink.drop(P.x+.006,P.z-.004,5.4,6.2,P.c,P.s,.346*weight)
            for(const q of [foot,next])ink.drop(q.wx,q.wz,1.82,3.1,q.wc,q.ws,(.768-.431*q.lift)*weight)
         }else if(active){
            const [u,v,w,depth,ca,sa,strength]=e.stamps[0]
            if(weight>0)ink.drop(u+P.x-x,v+P.z-z,w,depth,ca,sa,strength*weight)
            shuffle(e,a,b,1,weight,sway,rock);shuffle(e,c,d,2,weight,sway,rock)
         }else if(!e.planted){
            rigid(a,b,P.c,P.s,P.x,y,P.z);rigid(c,d,P.c,P.s,P.x,y,P.z)
         }
         // A change of stance must still redraw the soles once. Shadows,
         // breathing, hands and faces continue on every visible tick.
         e.planted=!part&&(!path||traffic===0)
         if(Math.abs(veil-(e.veil||0))>.0001){
            e.veil=veil
            const level=Math.round(veil*512)
            for(let j=a,i=2*(a/3);j<end;j+=3,i+=2)mask[i]=level+paper(j)
            uv.addUpdateRange(2*(a/3),2*((end-a)/3));changed=true
         }
         const {temper,stanceShift,speaker}=e
         const pause=sin(.978*t+phase+.361*sin(phase*3+t*.762))
         const turn=(.054+.023*temper)*step+.026*glance+.034*stanceShift*pause-1.71*part+10*sway
         const drift=path?.00204*sin(phase+t*.748)-.00145*step:.00161*glance+.0017*pause*stanceShift
         const X=P.x+drift*P.c+(sway?sway*e.c:0),Z=P.z-drift*P.s-(sway?sway*e.s:0),Y=P.y+rock+.0007*breath
         const C=P.c*cos(turn)-P.s*sin(turn),S=P.s*cos(turn)+P.c*sin(turn)
         const action=smooth(.33+.876*sin(t*(1.194+.077*phase)+phase))
         const detail=sin(t*(2.486+.212*phase)+phase)*action
         const read=style===10?smooth(.229+.731*sin(t*(.774+.065*phase)+phase)):0
         const lean=.013*breath+.036*read+(path?.022+.018*step*step:.023*pause)+
             (style===2?.036:0)+(speaker?.029*detail:0)
         const upper=.126+e.height
         // Transport the arm pivots with the leaning chest.
         const s=sin(lean),c0=cos(lean)
         const push=(upper-.091)*s+tilt*(c0-1)
         const AX=X+S*push,AZ=Z+C*push,AY=Y+(upper-.091)*(c0-1)-tilt*s
         const arm=k=>{
            if(style===2||style===12)return 0
            if(k===handed){
               if(style===10)return -.082+.151*read+.022*breath
               if(style===11)return 0
               if(style>=3&&style<=6||style===13)return .012*breath
               if(style>=7&&style<=9)return (style===9?.072:.114)*detail+.041*pause
            }
            if(path)return k*step*(style===1&&k===handed?.112:.281+.111*temper)
            return .035*breath+.023*glance+.042*k*stanceShift
         }
         if(e.folding){
            const wave=style===9,sign=e.handed
            const pitch=wave?.114*pause:.207*detail-.117*pause
            const roll=wave?-.147+.239*sin(t*5.488+phase)*action:.11*detail
            fold(e.folding,pitch,sign*roll)
         }
         const L=arm(-1),R=arm(1)
         rigid(b,c,C,S,AX,AY,AZ,lean+L,upper,tilt)
         rigid(d,f,C,S,AX,AY,AZ,lean+R,upper,tilt)
         rigid(f,g,C,S,X,Y,Z,lean,.091)
         const look=.169*glance*(style===5?.24:style===10?.411:1)-2.17*part-.043*step
         const lc=cos(look),ls=sin(look)
         const nod=e.talking?(speaker?.071:.109)*sin(t*(speaker?3.86:4.52)+phase)*action:0
         const neck=.139+e.height,front=tilt+.002
         const offset=(neck-.091)*s+front*(c0-1)
         rigid(g,h,C*lc-S*ls,S*lc+C*ls,X+offset*S,Y+(neck-.091)*(c0-1)-front*s,Z+offset*C,
             lean+.047*breath+nod+.231*read,neck,front)
         const cycle=t/(2.37+temper*2.68)+phase
         const blink=smooth(1-abs(cycle-Math.round(cycle))*(2.37+temper*2.68)/.102)
         // A glance starts at the pupil. The upper lid follows the gaze
         // down to the ticket. Move the catchlight with the iris.
         const glanceX=.000264*glance+.000117*pause
         const glanceY=.000067*pause-.000212*read
         for(const [start,finish,pupil,fleck] of e.eyes){
            const mid=.5*(out[start+1]+out[pupil-2])
            for(let j=pupil;j<fleck;j+=3){
               out[j]+=C*glanceX;out[j+2]-=S*glanceX;out[j+1]+=glanceY
            }
            if(blink>0)for(let j=start+1;j<finish;j+=3)out[j]+=(mid-out[j])*.964*blink
         }
         if(e.lips){
            const low=out[e.lips+1],open=.17+.854*action*(.56+.44*sin(t*18+phase))
            for(let j=e.lips+1;j<e.rim;j+=3)out[j]=low+.000692+(out[j]-low-.000692)*open
         }
         if(end>h){
            const swing=style===1||style===10?(handed===1?R:L):0
            rigid(h,end,C,S,AX,AY,AZ,lean+swing,upper,tilt)
         }
      }
      if(crop)schedule()
      if(!any)return
      if(changed)uv.needsUpdate=true
      position.needsUpdate=true;normal.needsUpdate=true
      ink.finish()
   }
}
export function embark(root,rows,ink){
   const mesh=root.children.find(o=>o.userData.source==='figures')
   mesh.castShadow=false
   root.tide=articulate(mesh,rows,ink)
   root.tide(0)
   // The authored box covers every passenger over the whole crossing.
   // A scan of the first pose cannot improve either of these limits.
   const box=mesh.geometry.boundingBox??=new Box3()
   box.min.set(-7.56,1.241,-35.32)
   box.max.set(7.56,1.457,-31.094)
   box.getBoundingSphere(mesh.geometry.boundingSphere??=new Sphere())
}
