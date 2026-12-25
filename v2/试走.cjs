// Offline exercise for the shipped single-file scene. Run node 试走.cjs.
// No browser profile or network endpoint is needed. Give just "motion",
// "jump", "cliffs", "keys", "keyboard" or "touch" as an argument to run a single part.
const assert=require('node:assert/strict')
const path=require('node:path')
const {pageURL,chrome}=require('./出图.cjs')
const {get}=require('./构建.cjs')
const sharp=get('sharp')
const proof=process.env.LAPUTA_TEST_OUT
const issues=[]
async function open(browser,view=9,touch=false,probe=false){
 const p=await browser.newPage({viewport:touch?{width:360,height:768}:{width:1360,height:765},
    hasTouch:touch,isMobile:touch,deviceScaleFactor:1,acceptDownloads:true})
 p.setDefaultTimeout(18000)
 p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('Unexpected network request '+r.url().slice(0,150))})
 p.on('pageerror',e=>issues.push(e.message))
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(-350))})
 await p.goto(pageURL+(probe?(process.argv.includes('serial')?'?capture=1':'?capture=parallel'):'?view='+view),{timeout:90000})
 await p.waitForFunction(k=>k?!!(window.study||window.failed):!document.body.classList.contains('boot'),probe,{timeout:75000})
 const error=await p.evaluate(()=>window.failed)
 assert(!error,error)
 return p
}
async function picture(p,tag){
 if(proof)await p.screenshot({type:'jpeg',quality:96,path:path.join(proof,'foot'+tag+'.jpg')})
}
async function motion(browser){
 const p=await open(browser,9,false,true)
 const summary=await p.evaluate(async()=>{
   const {views,scene,listen,acoustics}=window.study
   const R=scene.travel
   const dt=1/60
   const data={starts:0,switches:0,slides:0,steps:0,lifts:0,invalid:0,snags:[],cam:10,noise:[],peaks:[]}
   function check(ok,reason){
      if(!ok)throw new Error(reason)
   }
   async function handOver(w){
      const next=R.friend,prior=w.at.clone(),place=next.at.clone()
      R.change(await R.load(!w.boy))
      check(R.hero===next&&R.friend===w&&w.at.distanceTo(prior)<1e-7&&next.at.distanceTo(place)<1e-7,'Jump while switching')
      data.switches++
      return R.hero
   }
   function frame(w,step=dt,adjust=false){
      const f=R.frame(step,47,false,adjust)
      const track=[...f.focus,...w.at.toArray(),w.measure.y,w.measure.error,w.heading,w.speed,w.look,w.up,
          f.az,f.el,f.distance,f.span,...w.feet.flatMap(g=>[g.lift,g.roll,g.pitch,...g.mark.toArray()])]
      if(!track.every(Number.isFinite))data.invalid++
      data.cam=Math.min(data.cam,f.distance)
      return f
   }
   function pose(w,keys={},step=dt){
      const height=w.ferry.height
      const planted=w.feet.map(f=>f.air?null:f.mark.clone())
      R.step(step,keys)
      for(let [j,f] of w.feet.entries())if(planted[j]&&!f.air&&f.age>=step+.00001){
         planted[j].y+=w.ferry.height-height
         if(planted[j].distanceTo(f.mark)>.00008)data.slides++
      }
      data.steps++
      return frame(w,step)
   }
   // Both skeletons at each stable viewpoint label, using the real navigation
   // queries, camera and procedural clothing. Draw at each change of district.
   for(let who of [false,true]){
      for(const id of views.map(v=>v.i)){
         const w=await R.enter(who,id)
         const f=frame(w,.2,true)
         check(w.boy===who&&R.ground.safe(w.at.x,w.at.z,w.at.y,.032),'Unsafe start at '+id)
         if(id===31){
            const p=views[id].focus,a=Math.atan2(p[0]-w.at.x,p[2]-w.at.z)
            check(Math.hypot(w.at.x-p[0],w.at.z-p[2])<7.25&&Math.cos(a-w.heading)>.98,'Old root walk entry')
         }
         if(f.distance<.224)data.snags.push([id,who,'lens',f.distance])
         if([9,11,22,29,33,34,36,38,41,46,47,50,55,57,59].includes(id))scene.draw(f,592,333,false)
         for(let j=0;j<34;j++)pose(w,{y:1,run:j>18})
         for(let j=0;j<19;j++)pose(w,{x:who?1:-1,rotate:.32})
         if(w.distance<.09)data.snags.push([id,who,'start',w.distance])
         data.starts++
      }
   }
   for(let who of [false,true]){
      let w=await R.enter(who,9)
      if(who){
         // The flat cutting pattern sorts perfectly collinear rows. After the
         // ribbon wraps the shoulder, every sling pivot must still be bound.
         const {nodes,surface}=w.actor,pivots=surface.geometry.attributes.jointMix
         const used=new Set()
         for(let i=0;i<pivots.count;i++)used.add(Math.floor(pivots.getW(i)))
         const strap=nodes.filter(o=>/^sling\d+$/.test(o.name))
         data.strap=strap.length
         check(strap.length>0&&strap.every(o=>used.has(nodes.indexOf(o))),'Broken satchel strap')
      }
      let peak=0,walk=0
      for(let i=0;i<544;i++){
         const aim=i<174?{y:1,run:i>=71}:i<238?{}:
            i<303?{x:1,y:.3,rotate:.64}:i<327?{x:-1,run:true}:i<391?{y:-1}:{}
         pose(w,aim,i%6===0?1/40:i%6===3?1/120:dt)
         if(i===66)walk=w.speed
         peak=Math.max(peak,w.speed)
         if(i===96||i===159)w=await handOver(w)
      }
      data.peaks.push([walk,peak,w.touch])
      check(w.speed<.011&&!w.active&&w.touch>=10,'Stop or footstep error')
      check(peak>6.21&&walk>1.29&&walk<1.56,'Walk and sprint '+[walk,peak])
   }
   // A short stride can land in a seam that a sprint skips. Exercise
   // both gaits from both sides with both rigs and the actual camera.
   data.approaches=[]
   for(const id of [46,47])for(const boy of [false,true])for(const run of [false,true]){
      const w=await R.enter(boy,id)
      let elapsed=0,lost=0
      while(!R.aboard&&elapsed<(run?570:2160)){
         pose(w,{y:1,run})
         if(elapsed>12&&w.speed<.13)lost++
         elapsed++
      }
      check(R.aboard&&!lost,'Hoist approach '+[id,boy,run,elapsed,lost])
      data.approaches.push(elapsed)
   }
   // Change actor mid-ride. Without input the view follows the rising
   // stonework and turns to the exit. Moving the camera takes precedence.
   for(const [id,mode] of [[46,'auto'],[47,'auto'],[46,'drag'],[47,'quiet']]){
      let w=await R.enter(id===47,id)
      const old=R.ground.berth
      for(let j=0;j<1036&&!R.aboard;j++)pose(w,{y:1,run:true})
      for(let j=0;j<42;j++)pose(w)
      check(R.aboard,'Could not board '+id)
      const done=await R.ride(mode!=='quiet'),start=R.facing,initial=w.heading
      const anchor=w.at.clone()
      check(done&&!await R.ride(),'Call lock')
      let crossed=0,manual=0,steep=0,peak=0,prev=start
      for(let i=0;i<1150;i++){
         if(i===476){
            check(Math.hypot(anchor.x-w.at.x,anchor.z-w.at.z)<.0002,'Drift before hand-off')
            w=await handOver(w)
            anchor.copy(w.at)
         }
         if(i===301&&mode==='drag'){
            R.orbit(.327,-.021)
            manual=R.facing
         }
         const takeover=mode==='drag'&&i>779&&i<817
         const f=pose(w,takeover?{x:-1}:{})
         if(mode==='auto'&&i===337)check(Math.cos(w.heading-initial)<.69,'Did not turn toward the passing wall')
         if(mode==='drag'&&i===841)check(!w.ferry.stance&&Math.hypot(anchor.x-w.at.x,anchor.z-w.at.z)>.019,'Did not release the lift pose')
         steep=Math.max(steep,f.el)
         if(i%153===0)scene.draw(f,632,356,false)
         check(Math.abs(w.ferry.height-w.at.y)<.006,'Deck alignment')
         if(w.ferry.ride)crossed++
         if(mode==='quiet')check(Math.abs(R.facing-start)<1e-6,'Reduced motion')
         if(mode==='drag'&&i>=301)check(Math.abs(R.facing-manual)<1e-6,'Lift kept panning')
         if(i===868)check(!!R.ground.berth!==old,'Wrong sight-line chart near destination')
         if(mode==='auto')peak=Math.max(peak,Math.abs(R.facing-prev))
         prev=R.facing
      }
      if(mode!=='drag'){
         check(Math.hypot(anchor.x-w.at.x,anchor.z-w.at.z)<.0002,'Drift during lift turn')
         check((mode==='auto'?-1:1)*Math.cos(w.heading-initial)>.992,'Lift stance at the gate')
      }
      check(!!w.nav.berth!==old&&crossed>1030&&!w.ferry.ride,'Ride time / nav band')
      if(mode==='auto')check(Math.cos(R.facing-start)<-.999&&steep<27&&peak<.017,'Poor framing on the lift '+[id,steep,peak])
      else R.orbit(start+Math.PI-R.facing,0)
      for(let i=0;i<438;i++)pose(w,{y:1,run:true})
      check(!R.aboard&&Math.hypot(w.at.x,w.at.z)<49.12,'Failed to disembark')
      data.lifts++
   }
   // Settle on a chair, orbit behind a tall slatted back, switch and
   // stand. The original position on the front apron is recoverable.
   data.rests=0
   for(let who of [false,true])for(let i of [23,48,53]){
      let w=await R.enter(who,i)
      check(R.seat&&await R.ride(),'No seat '+i)
      let turn=0
      for(let j=0;j<469;j++){
         pose(w)
         if(w.rest?.stage===1)turn=Math.max(turn,Math.abs(w.turn))
      }
      check(turn<3.62,'Rushed turn at bench '+i)
      check(w.rest?.wait>.37&&w.poseAt&&w.measure.y<.55,'Failed to sit '+i)
      let prior=frame(w),start=w.at.clone()
      for(let j=0;j<240;j++){
         R.orbit(Math.PI/120,0)
         if(j===134){
            w=await handOver(w)
            check(w.rest&&w.poseAt,'Companion did not sit '+i)
            start=w.at.clone()
         }
         const f=pose(w)
         check(f.distance>.285&&Math.abs(f.el-prior.el)<2.47,'Camera caught in seat '+i)
         check(w.measure.error<.019,'Seat reach '+i)
         if(j%61===0)scene.draw(f,704,396,false)
         prior=f
      }
      check(await R.ride(),'Rise '+i)
      for(let j=0;j<169;j++)pose(w)
      check(!w.rest&&!w.poseAt&&start.distanceTo(w.at)<.001&&w.measure.y>.581,'Seat release '+i)
      data.rests++
   }
   // Approach the curved pond from both directions. Include the alternate
   // seams beside the centre line and look under each shoe, not just the hip.
   data.pond={trips:0,depth:0}
   for(const boy of [false,true])for(const run of [false,true]){
      const profile=boy?[[-.054,.103],[.015,.104],[.114,.104],[.144,.095],[.162,.083]]:
         [[-.042,.084],[.037,.084],[.098,.083],[.126,.078]]
      for(const offset of [0,-.06,.06])for(const back of [false,true]){
         const [x,z]=back?[20.847,-3.0238]:[20.322,-2.779]
         const w=await R.enter(boy,33,16,[x+.4226*offset,z+.9063*offset,back?295:115,back?32.113:32.063])
         const halt=run?84:275,v=w.at.clone()
         for(let j=0;j<halt+66;j++){
            pose(w,j>=15&&j<halt?{y:1,run}:{})
            const {at,heading}=w,s=Math.sin(heading),c=Math.cos(heading)
            for(const p of w.balance.foot)for(const [front,bottom] of profile){
               v.set(0,-bottom,front).applyQuaternion(p.axis).add(p.goal)
               const u=at.x+.1*(s*v.z+c*v.x),z=at.z+.1*(c*v.z-s*v.x)
               const height=R.ground.probe(u,z,at.y+v.y*.1,.036,.072)
               const depth=(height-at.y)*10-v.y
               data.pond.depth=Math.max(data.pond.depth,depth)
               check(depth<.035,'Foot in pond step '+[boy,run,offset,back,j,depth])
            }
         }
         check(w.distance>5.45,'Blocked pond path')
         data.pond.trips++
      }
   }
   // Release just before, during and after a sharp curb at the lily pond.
   // A foot which accepted load on the upper tread should stay up there.
   for(const [boy,t] of [[false,4.59],[false,4.71],[true,4.47]]){
      const w=await R.enter(boy,33,16)
      let highest=0
      for(let j=0;j<Math.ceil((t+.96)/dt);j++){
         const sec=j*dt
         pose(w,{y:sec>=.25&&sec<t?1:0})
         if(sec>=t)for(const f of w.feet)if(!f.air)highest=Math.max(highest,f.mark.y)
      }
      check(!w.active&&highest-Math.max(...w.feet.map(f=>f.mark.y))<.007,'Foot withdrawn from pond edge '+t)
      R.exit()
   }
   // When the camera is below the arch at the east stairs, a ray down
   // from above the player can also find the top of the lintel. It is a
   // separate floor and must not lift the camera through the stone.
   data.gate=[]
   for(const boy of [false,true])for(const back of [false,true]){
      const a=118.312*Math.PI/180,r=back?47.497:45.706
      const w=await R.enter(boy,39,3,[r*Math.sin(a),r*Math.cos(a),118.312+(back?180:0),back?12.672:12.48,3.23,.497])
      const focus=w.at.clone(),eye=w.at.clone()
      let pitch=null,peak=0,seen=0
      for(let n=0;n<760;n++){
         const q=pose(w,{y:1,run:true}),az=q.az*Math.PI/180,el=q.el*Math.PI/180
         if(pitch!==null)peak=Math.max(peak,Math.abs(q.el-pitch))
         pitch=q.el
         focus.fromArray(q.focus)
         eye.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(q.distance).add(focus)
         if(R.ground.sight(focus,eye,.001)<q.distance-.002)seen++
         const radius=Math.hypot(w.at.x,w.at.z)
         if(back?radius<45.706:radius>47.527)break
         check(n<759,'Stuck below east lintel')
      }
      data.gate.push([boy,back,+peak.toFixed(3),seen])
      check(peak<1.7&&!seen,'Camera behind arch '+JSON.stringify(data.gate))
   }
   // Reach the lookout from the street, without a scripted path. Sweep the
   // full orbit, including the side where the brass anemometer stands.
   data.lookout=[];data.greetings=[]
   for(const who of [false,true]){
      const rad=Math.PI/180
      const w=await R.enter(who,39)
      let counter=0,progress=0
      while(Math.hypot(w.at.x,w.at.z)<49.081&&counter++<1160){
         pose(w,{y:1,run:true})
         progress=Math.max(progress,w.at.y)
      }
      check(counter<1160&&progress>12.67,'East gate route')
      let seen=false,nearest=2
      const pole=118.937*rad-.32/49.19
      const sx=49.224*Math.sin(pole),sz=49.224*Math.cos(pole)
      for(let j=0;j<322;j++){
         R.orbit(2*Math.PI/322,0)
         const q=pose(w)
         const u=sx-q.focus[0],v=sz-q.focus[2]
         const a=q.az*rad,x=Math.sin(a),z=Math.cos(a)
         const length=Math.min(q.distance*Math.cos(q.el*rad),Math.max(0,u*x+v*z))
         const gap=Math.hypot(u-length*x,v-length*z)
         nearest=Math.min(nearest,gap)
         if(w.horizon&&w.settle>.71)seen=true
         if(j%103===0)scene.draw(q,704,396,false)
      }
      check(nearest>.071&&seen,'Wind gauge or horizon gesture')
      data.lookout.push([who,+w.distance.toFixed(2),seen])
      for(let id of [34,35]){
         const a=await R.enter(who,id)
         // Aim at a physical stopping point. A faster runner reaches it sooner.
         const [brake,stop]=id===34?[6.78,8.373]:[2.438,3.671]
         let wave=0,offer=0,replied=0
         const hand=[]
         for(let j=0;j<540;j++){
            const q=pose(a,{y:a.distance<stop?1:0,run:a.distance<brake})
            const visitor=a.greeting
            if(visitor){
               if(a.wave&&a.settle>0)wave=Math.max(wave,a.hat)
               offer=Math.max(offer,visitor.offer)
               if(visitor.reply>.738)replied++
               if(a.wave&&a.settle>.9&&a.hat>1.263&&a.hat<2.296){
                  const bones=a.actor.link
                  // A raised, moving hand outside the head silhouette, not a
                  // hand resting on the brim. Measure in shoulder widths.
                  const at=name=>bones[name].matrixWorld.elements
                  const width=Math.abs(at('arm1')[12]-at('arm-1')[12])
                  const side=(at('arm-1')[12]-at('hand-1')[12])/width
                  const rise=(at('hand-1')[13]-at('arm-1')[13])/width
                  if(side>.236&&rise>.057)hand.push(side)
               }
               check(Math.abs(visitor.boot[1]-visitor.boot[0])<.697,'Keeper overextended')
            }
            if(j%61===0)scene.draw(q,640,360,false)
         }
         check(wave>2.43&&offer>.7&&a.greeting.steps>=2,'Missed greeting '+[id,a.distance,wave,offer,a.greeting?.steps])
         check(replied>24&&hand.length>36&&Math.max(...hand)-Math.min(...hand)>.064,'Unclear wave and reply '+[who,id,replied,hand.length,Math.min(...hand),Math.max(...hand)])
          data.greetings.push([who,id,a.greeting.steps,hand.length,replied])
      }
   }
   // Stop on the sloping meadow behind the small circular herb bed.
   // The leading foot may use another tread on stairs. Here the two
   // boots must settle on the bank without a sustained high knee.
   // Include the two oblique approaches past the keeper as well as
   // wider arcs where the shoulder never touches its clearance.
   data.meadow=[]
   for(const boy of [false,true])for(const [walk,strafe,distance] of [[68,28,27.6],[88,70,30.93],[88,26,27.6],[68,74,28.71],[88,77,30.93],[68,79,28.71]]){
      const w=await R.enter(boy,0,0,[8.949,19.62,184.64,32.053,6.2])
      frame(w,dt,true)
      for(let j=0;j<walk;j++)pose(w,{y:1})
      for(let j=0;j<31;j++)pose(w)
      for(let j=0;j<384&&w.distance<distance;j++)pose(w,{y:1,run:true,x:j<strafe?-1:0})
      check(w.distance>=distance,'Missed garden rise '+[walk,strafe,distance,w.distance])
      let floor=1
      for(let j=1;j<=91;j++){
         const v=pose(w)
         if(j%30===0)scene.draw(v,640,360,false)
         if(j<66)continue
         check(!w.active&&!w.feet.some(f=>f.air),'Unsettled on meadow')
         const joints=w.actor.link
         for(const s of [-1,1]){
            const delta=joints['leg'+s].matrixWorld.elements[13]-joints['knee'+s].matrixWorld.elements[13]
            floor=Math.min(floor,delta)
         }
      }
      check(floor>.15,'Knee held up at rest '+[boy,walk,strafe,distance,floor])
      data.meadow.push([boy,walk,strafe,+floor.toFixed(3)])
   }
   // A side-on walk can hide a bowed knee. Exercise the same street
   // from front and back and compare each knee with its own ankle/hip
   // chord in the yaw frame. Include the return to rest and a tight orbit.
   data.approach=[]
   for(const who of [false,true]){
      for(const front of [false,true]){
         const w=await R.enter(who,15)
         if(front)R.orbit(Math.PI,0)
         frame(w,dt,true)
         let flare=0,split=0,ankles=99,after=0
         for(let j=0;j<488;j++){
            const moving=j<427,run=j>=199&&j<333
            const old=w.touch, view=pose(w,{y:moving?(front?-1:1):0,run})
            const bones=w.actor.link
            const x=(name,side)=>bones[name+side].matrixWorld.elements[12]
            if(j>447&&w.touch>old)after++
            if(j>=34&&j<419&&w.speed>1.2&&w.grade<.098){
               for(let s of [-1,1]){
                  const knee=x('knee',s),ankle=x('shoe',s),hip=x('leg',s)
                  flare=Math.max(flare,Math.abs(knee-.5*(ankle+hip)))
                  split=Math.max(split,Math.abs(x('hand',s)-hip))
               }
               ankles=Math.min(ankles,x('shoe',1)-x('shoe',-1))
            }
            if([64,71,88,101,171,235,248,389,450].includes(j))scene.draw(view,704,396,false)
         }
         data.approach.push([who,front,+flare.toFixed(4),+split.toFixed(4),+ankles.toFixed(4),after])
         check(flare<.032&&ankles>.059,'Knee drift or crossed feet')
         check(after<=1&&!w.active,'Extra steps at rest')
      }
      const w=await R.enter(who,34)
      for(let j=0;j<555;j++){
         if(j===469)R.center()
         const f=pose(w,{y:j<360?1:0,run:true,rotate:j>=360&&j<455?(who?1:-1):0})
         check(f.el<=36,'Camera above guardian')
         if(j%76===0)scene.draw(f,704,396,false)
      }
   }
   // Compare identical timed movement at different display cadences.
   const results=[]
   for(let hz of [30,60,120]){
      let w=await R.enter(false,9)
      for(let i=0;i<8*hz;i++){
         const t=i/hz
         pose(w,{y:t<6?1:0,x:t>=3&&t<4?.87:0,run:t>=2&&t<5},1/hz)
      }
      results.push([...w.at.toArray(),w.distance,w.touch])
   }
   data.cadence=results
   const rate=32000,tSec=7
   const ctx=new OfflineAudioContext(2,tSec*rate,rate)
   const sound=acoustics(ctx)
   let w=await R.enter(false,15)
   sound.hush(false,0)
   for(let i=0;i<tSec*60;i++){
      pose(w,{y:i<227?1:0,run:i>101});sound.mix(listen(w,R.facing),i*dt)
   }
   const audio=await ctx.startRendering()
   for(let c=0;c<2;c++){
      let sum=0,peak=0
      for(const v of audio.getChannelData(c)){sum+=v*v;peak=Math.max(peak,Math.abs(v))}
      data.noise.push([Math.sqrt(sum/audio.length),peak])
   }
   data.gl=scene.gl.getContext().getError()
   R.exit()
   return data
 })
 console.log('Motion',JSON.stringify(summary))
 assert.equal(summary.gl,0)
 assert.equal(summary.invalid,0)
 assert.equal(summary.slides,0)
 assert.deepEqual(summary.snags,[])
 for(const q of summary.cadence)for(let i=0;i<5;i++)assert(Math.abs(summary.cadence[0][i]-q[i])<.002)
 for(let [rms,peak] of summary.noise)assert(rms>.001&&peak<.997)
 await p.close()
}
// Exercise both character rigs over stairs, the upper pond, streets, ledges
// and both hoist landings. One press has one takeoff and one landing.
async function jumping(browser){
 const p=await open(browser,9,false,true)
 const r=await p.evaluate(async function leaps(){
 const R=study.scene.travel
 const report={leaps:0,frames:0,min:99,max:0,extreme:null,blocked:[],warnings:[],peak:0,hip:0,held:[],heights:[],clear:0}
 const add=(i,s,x)=>{if(report.warnings.length<8)report.warnings.push([i,s,x])}
 for(let boy of [false,true]){
   for(let id of [15,38,39,34,46,47,33,37,9,41,13,23,24,30,26,22,51,61,12,58,35,14,43]){
    for(let n of [0,1,2]){
     const w=await R.enter(boy,id)
     const hz=60,dt=1/hz,start=24
     let peak=0,leave=0,events=0,hip=w.balance.world,last=0,alt=0,impact=0
     for(let j=0;j<hz*2.1;j++){
       const t=(j-start)*dt
       const y=n===0?0:1
       R.step(dt,{y,run:n===2,jump:t>=0&&(n===0?t<.03:true)})
       const air=w.leap?.stage==='air'
       if(air){
          if(!last)leave++
          const h=w.at.y-w.leap.base.y
          alt=Math.max(alt,h*10);peak=Math.max(peak,(w.at.y-w.leap.launch)*10)
          if(w.nav.contact(w.at.x,w.at.y,w.at.z,.025))report.clear++
          if(w.impact?.t>w.clock-w.leap.airTime+.00001)add(id,'ghost feet',j)
       }
       if(w.impact?.landing&&w.impact.t>w.clock-dt-1e-10&&impact!==w.impact.t){events++;impact=w.impact.t}
       last=air
       const dy=Math.abs(hip-w.balance.world)
       if(dy>report.hip){report.extreme=[id,n,boy,j,w.leap?.stage];report.hip=dy}
       hip=w.balance.world
       if(!Number.isFinite(w.at.y+w.measure.error+w.balance.world+w.heading))throw Error('invalid '+id+'-'+j)
       if(w.measure.error>report.peak){report.peak=w.measure.error;report.error=[n,id,boy,j]}
       if(air&&w.boy!==boy)throw Error('actor')
       report.frames++
     }
     if(leave!==1||events!==1||w.leap||!w.nav.safe(w.at.x,w.at.z,w.at.y,.019))add(id,'jump',[n,boy,leave,events,w.at.toArray(),w.leap?.stage])
     if(id===15)report.heights.push([boy,n,peak,alt])
     if(peak<.153)report.blocked.push([boy,id,n,peak])
     report.min=Math.min(report.min,peak);report.max=Math.max(report.max,peak)
     report.leaps++
     R.exit()
    }
   }
   for(let hz of [30,60,120,144]){
     let w=await R.enter(boy,15),p0=w.at.clone(),peak=0
     for(let j=0;j<2*hz;j++){
        let t=j/hz
        R.step(1/hz,{y:1,run:true,jump:t>=.5&&t<=1.5})
        peak=Math.max(peak,(w.at.y-p0.y)*10)
     }
     report.held.push([boy,hz,peak,w.at.distanceTo(p0)*10])
     R.exit()
   }
 }
 return report
})
 assert.deepEqual(r.warnings,[])
 assert.deepEqual(r.blocked,[])
 assert.equal(r.clear,0)
 assert(r.peak<.002,'Unreachable ankle goal')
 assert(r.hip<.164,'Abrupt change at '+JSON.stringify(r.extreme))
 for(const boy of [false,true]){
    const [tap,walk,run]=r.heights.filter(a=>a[0]===boy).map(a=>a[2])
    assert(tap>.16&&tap<.363&&walk>tap+.25&&run>tap+.25)
    const rates=r.held.filter(a=>a[0]===boy)
    for(const s of rates){
       assert(Math.abs(s[2]-rates[0][2])<.008)
       assert(Math.abs(s[3]-rates[0][3])<.008)
    }
 }
 console.log(r.leaps,'jumps',r.frames,'frames, same landing at 30/60/120/144Hz, peak step',r.hip.toFixed(4),JSON.stringify(r.extreme))
 await p.close()
}
// Exercise the real controller, both terrain charts and the same geometry
// that the renderer receives. Heights in fixture coordinates are city units.
async function cliffs(browser){
 const p=await open(browser,49,false,true)
 const {tideRoutes,quayWalk}=await import('./潮路.js')
 const {landmarks,crystals}=await import('./旅人/见闻.js')
 const {compass,rest}=await import('./停机坪.js')
 const {reaches}=await import('./水渠.js')
 const gates=reaches.map(({s,c,start,end,w,H},i)=>{
    const bay=(end-start)/Math.ceil((end-start)/.47)
    return [Math.atan2(s,c)*180/Math.PI,start+([2,12,16,3,12,16,4,16][i]+.5)*bay,w/2,H]
 })
 const stats=await p.evaluate(async({landmarks,crystals,gates,compass,rest,tideRoutes,quayWalk})=>{
    const R=study.scene.travel
    const report={decks:0,landings:0,wood:0,branches:0,arcades:0,returns:0,arrivals:0,crossings:0,glides:0}
    const check=(ok,msg)=>{if(!ok)throw Error(msg)}
    const standing=(w,name)=>{
       const {x,y,z}=w.at
       check(!w.leap&&Math.abs(w.nav.probe(x,z,y,.004,.01)-y)<.009,name+' footing')
       check(!w.nav.contact(x,y,z,.024),name+' obstruction')
       const point=w.at.clone()
       for(let i=0;i<52;i++)R.step(1/30,{})
       check(!w.leap&&w.at.distanceTo(point)<.0001,name+' drift')
    }
    report.anchors=report.crystals=0
    let rescued=0
    R.onRescue=()=>rescued++
    // A pilot can hear a discovery chord but not the last courtyard or lift.
    const audioEnergy=async (quiet,cue)=>{
       const ctx=new OfflineAudioContext(1,19200,32000),sound=study.acoustics(ctx)
       sound.hush(false)
       sound.mix({wind:1,wet:1,trees:true,pan:0,rush:0,ferry:{gate:.5,height:2,velocity:.88}})
       sound.hush(false,quiet)
       if(cue)sound.cue(cue)
       const samples=(await ctx.startRendering()).getChannelData(0)
       return samples.subarray(12800).reduce((sum,x)=>sum+x*x,0)
    }
    check(await audioEnergy(false,false)>.001,'Silent walking ambience')
    check(await audioEnergy(true,false)<1e-9,'Ambience leaked into flight')
    report.cues={}
    for(const cue of ['discover','glide','milestone']){
       const energy=await audioEnergy(true,cue)
       check(energy>.001&&Number.isFinite(energy),'Silent '+cue)
       report.cues[cue]=energy
    }
    for(const point of landmarks.filter(p=>p.fastTravel)){
       const w=await R.teleportTo(point,false,0,false)
       check(w.dockScale===false,'Unrequested ship at '+point.id)
       check(!w.leap&&w.nav.berth===(point.layer==='dock'),'Teleport state '+point.id)
       check(Math.hypot(w.at.x-point.x,w.at.z-point.z)<.01,'Teleport drift '+point.id)
       standing(w,point.name)
       if(point.layer==='dock')check((await R.teleportTo(point,false,0,true)).dockScale===true,'Missing requested ship')
       if(point.id==='keeper'||point.id==='ford'){
          const keeper=point.id==='keeper',scene=study.scene
          const effect=scene.object.parent.getObjectByName(keeper?'园丁回应':'旧渡钟声')
          check(effect&&!effect.visible,'Idle response '+point.id)
          if(keeper){w.waveHello();w.waveTime=w.clock}
          else w.bellTime=w.clock
          const draw=()=>scene.draw(R.frame(1/30,47,false,true),480,270)
          for(let i=0;i<18;i++)R.step(1/30,{})
          draw()
          const phase=effect.material.uniforms.phase.value
          check(effect.visible&&Math.abs(phase-(keeper?1/3:.25))<.01,'Inactive response '+point.id)
          check(scene.gl.getContext().getError()===0,'Response GL error')
          for(let i=0;i<56;i++)R.step(1/30,{})
          draw()
          check(!effect.visible,'Lingering response '+point.id)
       }
       if(point.id==='keeper'){
          w.waveHello()
          let offered=0
          for(let i=0;i<100;i++){R.step(1/30,{});offered=Math.max(offered,w.greeting.offer)}
          check(w.wave&&offered>.25,'Gardener did not respond')
       }
       report.anchors++
    }
    // T while facing away must plant the feet, finish the turn, then
    // raise the waving hand. A manual drag stops camera assistance.
    for(const boy of [false,true]){
       const traveller=await R.enter(boy,31,0,[8.85,18.16,71,32.044])
       const start=traveller.at.clone()
       check(R.respond('wave')&&!R.respond('wave'),'Greeting debounce')
       let saw=false
       for(let i=0;i<145;i++){
          const heading=traveller.heading
          R.step(1/60,{})
          const frame=R.frame(1/60,41,false,!i)
          check(Math.abs(heading-traveller.heading)<.064,'Snapped to gardener')
          if(traveller.waveTime!=null){
             const a=traveller.visit.face-traveller.heading
             check(Math.cos(a)>.994&&traveller.at.distanceTo(start)<.003,'Waved at empty space')
             if(i>98)check(Math.cos(R.facing-traveller.visit.face)>.8&&frame.distance>.4,'Lost gardener')
             saw ||= !!(traveller.wave&&traveller.settle>.8&&traveller.greeting.offer>.14)
          }
       }
       check(saw,'No greeting after pivot')
       R.exit()
       // A very close offer used to disappear behind the player's
       // cap on the near shoulder. Measure the actual flower in frame.
       const scene=study.scene
       const flower=scene.object.parent.getObjectByName('园丁回应')
       for(const loc of [[8.657,18.268,201,32.044],[8.749,18.083,285,32.044]]){
          const guest=await R.enter(boy,31,2.7,loc)
          check(R.respond('wave'),'Close greeting not started')
          for(let k=0;k<=172;k++){
             R.step(1/60,{})
             const v=R.frame(1/60,37,false,!k)
             if(k!==141&&k!==172)continue
             scene.draw(v,736,414,false)
             const h=guest.at.clone()
             h.y+=boy?.128:.117
             const x=h.project(scene.camera).x
             const q=flower.position.clone().project(scene.camera)
             check(guest.waveTime!=null&&Math.abs(x-q.x)>.175&&Math.abs(q.x)<.91&&Math.abs(q.y)<.86,'Flower behind cap')
          }
          R.exit()
       }
       const listener=await R.enter(boy,31,0,[-29.2,37,boy?33:153,12.543])
       let tolls=0
       check(R.respond('bell',true,()=>tolls++),'Bell out of reach')
       let stage
       function screenHeight(point){
          const a=stage.az*Math.PI/180,e=stage.el*Math.PI/180
          const [x,y,z]=stage.focus,depth=(point.x-x)*Math.sin(a)+(point.z-z)*Math.cos(a)
          const up=(point.y-y)*Math.cos(e)-depth*Math.sin(e)
          const d=stage.distance-depth*Math.cos(e)-(point.y-y)*Math.sin(e)
          return .5-up*stage.distance/(d*stage.span)
       }
       for(let i=0;i<115;i++){
          const before=tolls
          R.step(1/60,{})
          stage=R.frame(1/60,41,false,!i)
          check(screenHeight(listener.at)<.878,'Feet behind the action prompt')
          if(tolls>before){
             const bell=screenHeight(listener.visit.target)
             check(bell>.014&&bell<.353,'Bell outside the frame at strike')
          }
       }
       check(tolls===1&&stage.focus[1]>13&&stage.span>1.27,'Bell or traveller out of frame')
       const desired=R.facing+.315
       R.orbit(.315,0)
       for(let i=0;i<55;i++)R.step(1/60,{})
       check(Math.abs(R.facing-desired)<1e-6&&tolls===1,'Bell took over manual camera')
       R.exit()
    }
    for(const point of crystals){
       const {x,y,z,id}=point,w=await R.enter(false,9,0,[x,z,0,y])
       const h=w.nav.probe(x,z,y,.005,.01)
       check(Math.abs(y-h)<.003&&w.nav.safe(x,z,h)&&!w.nav.contact(x,h,z,.031),'Unreachable '+id)
       check(w.at.distanceTo({x,y,z})<.004,'Shifted crystal '+id)
       report.crystals++
    }
    R.exit()
    // Cross each side of the star basin (clear of its fountain), and
    // walk down and back up the actual curved masonry in both koi ponds.
    const scene=study.scene,gpu=scene.gl,field=scene.field
    const gl=gpu.getContext()
    function readField(){
       const target=field.target,n=target.width,byte=target.texture.type===1009
       const data=byte?new Uint8Array(n*n*4):new Float32Array(n*n*4)
       gpu.setRenderTarget(target)
       gl.readPixels(0,0,n,n,gl.RGBA,byte?gl.UNSIGNED_BYTE:gl.FLOAT,data)
       gpu.setRenderTarget(null)
       check(gl.getError()===0,'Flow readback')
       let peak=0,foam=0
       const height=i=>byte?(data[i]-128)/127.5:data[i]
       for(let i=0;i<data.length;i+=4){
          peak=Math.max(peak,Math.abs(height(i)))
          foam=Math.max(foam,data[i+2]/(byte?255:1))
       }
       return {peak,foam,at:(x,z=0)=>height(((n/2+z)*n+n/2+x)*4)}
    }
    // Compare identical impulses on the same texel lattice. Only the second
    // is within a round trip of the east wall during the observation.
    function impulse(bank){
       const dx=4.2/field.target.width,z=Math.round(-13/dx)*dx
       const x=dx*(bank?Math.floor(21.641/dx)-12:Math.round(20.2/dx))
       const at=scene.camera.position.clone().set(x,32.042,z)
       const state={traveller:{at}},cam={position:at},frustum={intersectsBox:()=>true},samples={}
       field.hit({x,z,strength:.7,landing:0})
       for(let i=0;i<=155;i++){
          state.time=i/60
          field.update(cam,state,frustum)
          if([1,9,26,49,155].includes(i))samples[i]=readField()
       }
       return samples
    }
    report.banks=report.canals=report.splashes=report.wetSteps=report.toeFirst=0
    function firstWetStep(w,level,inside){
       let touch=w.touch,found=false
       return ()=>{
          if(found||touch===w.touch)return
          touch=w.touch
          const foot=w.feet.find(f=>f.s===w.impact.side).mark
          if(!inside(foot)||foot.y>=level-.0036||foot.y<level-.041)return
          check(w.impact.kind==='water'&&w.waterEvents.length,'Dry first step '+[foot.x,foot.y,foot.z,level])
          if(!w.inWater)report.toeFirst++
          report.wetSteps++;found=true
       }
    }
    for(const [cx,cz,r,a,bed] of [
       [20.2,-14,1.641,90,32.042],[20.2,-14,1.641,-90,32.042],
       [20.2,-14,3.078,0,32.042],[20.98,-14,3.078,180,32.042],
       [17.3,19.65,4.61,-90,32.035],[24.35,-5.24,4.15,90,32.035]]){
       const t=a*Math.PI/180,s=Math.sin(t),c=Math.cos(t)
       const w=await R.enter(false,9,0,[cx+(r+.21)*s,cz+(r+.21)*c,a+180,32.10])
       const offset=()=>(w.at.x-cx)*s+(w.at.z-cz)*c-r
       const stepIn=firstWetStep(w,32.075,p=>(p.x-cx)*s+(p.z-cz)*c<r-(r>4?.40:.20))
       let wet=false
       for(const d of [-1,1]){
          for(let k=0;k<210;k++){
             R.step(1/30,{heading:t+(d<0?Math.PI:0),amount:1,run:true})
             check(!w.leap&&!w.returns,'Pool step lost support '+cx+' '+a)
             if(d<0)stepIn()
             wet||=w.impact?.kind==='water'
             if(d*offset()>(d<0?.92:.22))break
          }
          if(d<0){
             check(Math.abs(w.at.y-bed)<.0001&&w.inWater>.7&&wet,'Dry bed '+cx+' '+a)
             const queue=w.waterEvents
             check(queue.length>8&&queue.length<=16,'Missing water events')
             let wake=false,foot=false
             while(queue.length){
                const e=queue.shift()
                check(Number.isFinite(e.x+e.z)&&e.y===32.075,'Invalid ripple')
                if(e.strength<.25)wake=true
                else foot=true
             }
             check(wake&&foot,'Missing stride or trailing ripple')
             if(!report.banks){
                check(w.wetness>.8&&study.listen(w,R.facing).wade>.5,'Dry wading')
                for(let i=0;i<8;i++){
                   R.step(1/30,{heading:t+Math.PI,amount:1,run:true})
                   scene.draw(R.frame(1/30,47,false,true),480,270)
                }
                const {peak,foam}=readField()
                check(peak>.01&&foam>.01,'No moving wake '+[peak,foam])
                report.wading={peak,foam,wetness:w.wetness}
             }
          }else{
             check(offset()>.2&&w.at.y>32.085&&!w.inWater,'Bank blocked '+cx+' '+a)
             if(!report.banks){
                check(w.wetness>.5&&!study.listen(w,R.facing).wade,'Wet bank audio or instant drying')
                for(let i=0;i<210;i++){
                   const prev=w.wetness
                   R.step(1/30,{})
                   check(w.wetness<=prev&&prev-w.wetness<.02,'Uneven drying')
                }
                check(w.wetness<1e-5,'Wet after 7s')
                report.wading.dry=w.wetness
             }
          }
          for(let j=0;j<25;j++)R.step(1/30,{})
       }
       report.banks++
       R.exit()
    }
    const open=impulse(false),bank=impulse(true)
    const difference=i=>Math.max(...[-4,-2,0,2,4].map(x=>Math.abs(open[i].at(x)-bank[i].at(x))))
    const fluid=report.fluid={initial:bank[1].peak,foam:bank[9].foam,early:difference(9),
       arrival:Math.abs(bank[26].at(11)),outside:bank[26].at(16),echo:difference(49),late:bank[155].peak}
    check(fluid.initial>.05&&fluid.foam>.02&&fluid.early<.003&&fluid.arrival>.002&&
       fluid.outside===0&&fluid.echo>.001&&fluid.late<fluid.initial*.2,'Wave propagation '+JSON.stringify(fluid))
    // Exercise the stair opening of every reach in both directions.
    for(const [angle,r,h,level] of gates){
       const a=angle*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
       const w=await R.enter(true,9,0,[r*s,r*c,90+angle,level])
       const offset=()=>w.at.x*c-w.at.z*s-h
       const stepIn=firstWetStep(w,level,p=>Math.abs(p.x*c-p.z*s)<=h+.0145)
       check(Math.abs(w.at.y-level+.034)<.0001&&w.inWater>.74,'Channel depth '+angle)
       for(const d of [1,-1]){
          for(let i=0;i<240;i++){
             R.step(1/30,{heading:a+d*Math.PI/2,amount:1,run:true})
             check(!w.leap&&!w.returns,'Canal step '+angle)
             if(d<0)stepIn()
             if(d*offset()>(d>0?.42:.21))break
          }
          check(d*offset()>.20&&(d>0?!w.inWater:w.inWater>.74),'Canal access '+angle)
          for(let j=0;j<25;j++)R.step(1/30,{})
       }
       report.canals++
       R.exit()
    }
    check(report.wetSteps===14,'Incomplete water entries '+JSON.stringify(report))
    // Start at several phases of the stride. Preserve the original
    // approach and include contact one frame before the hips enter.
    const starts=[.36,.37,.474]
    for(const start of starts){
       const w=await R.enter(false,9,0,[20.2+1.641+start,-14,270,32.10])
       const stepIn=firstWetStep(w,32.075,p=>p.x<20.2+1.641-.2)
       for(let i=0;i<62;i++){
          R.step(1/30,{heading:Math.PI*1.5,amount:1,run:true})
          stepIn()
       }
       R.exit()
    }
    check(report.wetSteps===14+starts.length&&report.toeFirst>0,'Missing toe splash before immersion')
    for(const [x,z,bed] of [[20.2,-14,32.042],[17.3,19.65,32.035]]){
       const w=await R.enter(false,9,0,null,false,{mode:'pilot',pos:[x,32.89,z],bearing:0})
       const start=w.at.clone()
       check(w.leap?.sailing,'Missing glide')
       scene.draw(R.frame(1/30,47,false,true),480,270)
       const ring=scene.object.parent.getObjectByName('滑翔落点')
       check(ring.visible&&Math.abs(ring.position.y-32.079)<.0001,'Submerged landing ring')
       for(let j=0;j<240&&w.leap?.stage==='air';j++)R.step(1/30,{})
       check(Math.abs(w.at.y-bed)<.003&&Math.hypot(w.at.x-start.x,w.at.z-start.z)<.01,'Glide diverted')
       check(w.impact?.kind==='water'&&w.impact.landing>.3&&w.waterEvents.length,'Dry glide landing')
       if(!report.splashes){
          check(gpu.info.programs.some(p=>gl.getUniformLocation(p.program,'hits[15]')),'Missing sixteenth GPU impulse')
          // Subtract identical seeded ambience to isolate individual strikes.
          const state=study.listen(w,R.facing)
          const sample=async(event,wade=0)=>{
             const ctx=new OfflineAudioContext(1,32000,32000),sound=study.acoustics(ctx)
             sound.hush(false,0)
             sound.mix({...state,wade:0,touch:0,event:null},0)
             sound.mix({...state,wade,touch:1,event},.21)
             sound.mix({...state,wade:0,touch:1,event:null},.76)
             return (await ctx.startRendering()).getChannelData(0)
          }
          const quiet=await sample(null)
          const spectrum=async(event,wade=0)=>{
             const clip=await sample(event,wade)
             let energy=0,peak=0,tonal=0
             for(let i=0;i<clip.length;i++){
                clip[i]-=quiet[i]
                energy+=clip[i]**2;peak=Math.max(peak,Math.abs(clip[i]))
             }
             // Strongest 450–2600 Hz bin in six 20 ms windows after impact.
             for(let start=7520;start<11360;start+=640){
                let best=0,power=0
                for(let i=0;i<640;i++)power+=clip[start+i]**2
                for(let bin=9;bin<=52;bin++){
                   let x=0,y=0
                   for(let i=0;i<640;i++){
                      const phase=2*Math.PI*bin*i/640
                      x+=clip[start+i]*Math.cos(phase);y+=clip[start+i]*Math.sin(phase)
                   }
                   best=Math.max(best,x*x+y*y)
                }
                tonal+=best/(640*power+1e-15)/6
             }
             const rms=(a,b)=>Math.sqrt(clip.subarray(a,b).reduce((sum,x)=>sum+x*x,0)/(b-a))
             return {energy,tonal,crest:peak/Math.sqrt(energy/clip.length),flow:rms(14400,22400),end:rms(30000,32000)}
          }
          const step=await spectrum({...state.event,landing:0}),splash=await spectrum(state.event)
          const turf=await spectrum({...state.event,landing:0,kind:'turf'})
          const wade=await spectrum(null,1)
          report.audio={step,turf,splash,wade}
          check(step.energy>.001&&splash.energy>step.energy,'Silent or weak landing sound')
          check([step,splash,wade].every(s=>s.tonal<.10)&&step.crest>3&&splash.flow>step.flow&&
             wade.flow>.0001&&wade.end<wade.flow*.4,'Water spectrum '+JSON.stringify(report.audio))
       }
       scene.draw(R.frame(1/30),480,270)
       const spray=scene.object.parent.getObjectByName('涉水飞沫')
       check(!w.waterEvents.length&&!R.friend.waterEvents.length&&spray.visible&&spray.geometry.attributes.position.count===96,'Missing spray')
       for(let j=0;j<32;j++)R.step(1/30,{})
       scene.draw(R.frame(1/30),480,270)
       check(!spray.visible,'Lingering spray')
       report.splashes++
       R.exit()
    }
    // Compare the same instant on the same fish with and without a visitor.
    const carp=scene.object.children.filter(o=>o.userData.surface==='carp')
    report.carp=carp.length
    const small=carp.filter(o=>Math.abs(o.geometry.boundingBox.getCenter(o.position.clone()).z+14)<3)
    check(carp.length-small.length===48&&small.length===8,'Missing school '+[carp.length,small.length])
    // Enter far enough away that the first draw is the undisturbed orbit.
    const observer=await R.enter(false,9,0,[20.2,-14,0,32.042])
    const target=carp[0],centre=()=>target.geometry.boundingBox.getCenter(observer.at.clone()).applyQuaternion(target.quaternion).add(target.position)
    const drawFish=time=>scene.draw({...R.frame(1/30),time},480,270)
    drawFish(0)
    for(const fish of carp){
       const y=fish.geometry.attributes.position
       for(let i=0;i<y.count;i++){
          const h=y.getY(i)+fish.position.y
          check(h>32.043&&h<32.075,'Exposed or grounded koi')
       }
    }
    const pos=centre()
    R.exit()
    const guest=await R.enter(true,9,0,[pos.x,pos.z,0,32.035])
    check(guest.inWater>.7,'Koi visitor outside pond')
    drawFish(.16)
    const diverted=centre()
    R.exit()
    await R.enter(false,9,0,[20.2,-14,0,32.042])
    drawFish(0);drawFish(.16)
    check(centre().distanceTo(diverted)>.055,'Koi ignored visitor')
    R.exit()
    // Enter from the two flight modes using the regular P handoff.
    // An observer on the far side of the cloud sea keeps the album start.
    for(const mode of ['free','pilot'])for(const [x,z,y,h] of [
       [0,-32.6,1.262,1.6],[-3.15,-44.624,1.258,.9],[-23.75,25.04,1.25,2.1],
       [15.5409,-9.8311,32.0378,.64],[18.65959,1.35016,45.63756,.42],
       [-4.41455,-13.62961,47.60004,.42],[2.90617,-20.23832,50.36857,.42]]){
       const eye=[x,y+h,z],camera=mode==='free'?{mode,eye,viewA:.14}:{mode,pos:[x,y+.16,z],bearing:.14}
       const w=await R.enter(mode==='pilot',9,0,null,false,camera)
       check(w.nav.berth===(y<10)&&Math.abs(w.heading-Math.PI-.14)<.001,'Wrong layer or heading')
       check(Math.hypot(w.at.x-x,w.at.z-z,w.at.y-y)<.022,'Wrong arrival '+mode)
       check(!w.nav.inWood(w.at.x,w.at.y+.087,w.at.z),'Trapped in a tree')
       standing(w,'Arrival')
       R.exit();report.arrivals++
       if(mode==='pilot'){
          const passenger=await R.enter(true,9,0,null,false,{mode,pos:eye,bearing:.14,vel:[-.6,-.8,-1.8]})
          const j=passenger.leap
          check(j?.stage==='air'&&j.sailing&&passenger.stone>.5,'Missing initial glide')
          check(passenger.nav.berth===(y<10)&&R.facing===passenger.heading&&Math.abs(R.facing-Math.PI-.14)<.001,'Air exit heading')
          check(Math.abs(Math.hypot(j.speedX,j.speedZ)-8.5)<1e-6&&j.velocity===-2.6,'Unbounded launch')
          check(Math.abs(passenger.at.y-eye[1]+.06)<1e-6,'Air exit snapped to floor')
          for(let i=0;i<8;i++)R.step(1/60,{})
          check(passenger.actor.nodes.every(n=>n.matrixWorld.elements.every(Number.isFinite)),'Invalid airborne rig')
          R.exit();report.glides++
       }
    }
    for(const eye of [[0,3.2,-38.4],[15.2,3.1,-41.4],[-15.2,1.81,-40.3]]){
       const w=await R.enter(false,9,0,null,false,{mode:'free',eye,viewA:0})
       check(w.nav.berth&&Math.hypot(w.at.x-eye[0],w.at.z-eye[2])<5.61,'Open berth')
       standing(w,'Closest quay')
       R.exit();report.arrivals++
    }
    // Use P over a high arcade rather than the default landing on the
    // quay below. Trace an arc on the floor and leave by the missing rail.
    for(const hand of [-1,1]){
       const az=Math.PI*.45-hand*4.31/48.3
       // One arrival is against the wall, the other over the intact rail.
       const r=hand>0?50.268:49.29
       const eye=[r*Math.sin(az),6.82,r*Math.cos(az)]
       const w=await R.enter(hand>0,60,0,null,false,{mode:'free',eye,viewA:az+hand*Math.PI*.5})
       check(w.nav.berth&&Math.abs(w.at.y-6.104)<.002,'Gallery entrance')
       standing(w,'Gallery')
       const arc=()=>Math.atan2(w.at.x,w.at.z)
       for(let k=0;k<452&&hand*(arc()-Math.PI*.45)<.084;k++){
          R.step(1/30,{heading:arc()+hand*Math.PI*.5,amount:1,run:true})
          check(Math.abs(w.at.y-6.104)<.002&&!w.leap,'Sill across the gallery')
       }
       check(hand*(arc()-Math.PI*.45)>=.084,'Blocked gallery')
       R.exit()
       const a=Math.PI*.45+3.832/48.3
       const jumper=await R.enter(hand>0,60,3,null,false,{mode:'free',
          eye:[49.827*Math.sin(a),6.811,49.827*Math.cos(a)],viewA:a+Math.PI})
       for(let k=0;k<81;k++)R.step(1/30,{heading:a,amount:1,run:true,jump:k>=12&&k<22})
       check(jumper.leap?.sailing&&jumper.stone>.8&&Math.hypot(jumper.at.x,jumper.at.z)>51,'Missing exit at broken rail')
       R.exit()
    }
    // A visible gangway must survive P, be walkable on all three
    // approaches, and have no invisible substitute at an empty quay.
    for(const [view,x] of [[27,-6.53],[28,6.53],[29,0]]){
       const visitor=await R.enter(view===28,view,0,null,true)
       check(visitor.dockScale&&Math.abs(visitor.at.x-x)<.005,'Wrong gangway '+view)
       for(let i=0;i<477;i++){
          R.step(1/60,{y:1,run:true})
          check(!visitor.leap&&visitor.at.y>1.236,'Missed plank '+[view,i])
       }
       check(visitor.at.z< -35.13&&visitor.at.z> -35.27,'Did not stop at the hatch '+view)
       const chart=visitor.nav
       check(chart.contact(x+.59,1.252,-34,.03),'No rail '+view)
       check(chart.sight(visitor.at.clone().set(x,1.38,-34),visitor.at.clone().set(x,1.38,-37))<1.33,'No hull for lens')
       if(view===29){
          scene.draw(R.frame(1/60,14,false,true),672,378)
          const dock=scene.object.parent.children.find(g=>g.footholds)
          for(const source of ['gangways','figures','ship'])check(dock?.children.some(m=>m.visible&&m.userData.source===source),'Missing '+source)
       }
       R.exit()
       const rider=await R.enter(view===27,view,0,null,true,{mode:'pilot',pos:[x,5.6,-38.4],bearing:0})
       const companion=R.friend
       for(let i=0;i<460&&(rider.leap||companion.leap);i++)R.step(1/60,{run:true})
       for(const actor of [rider,companion]){
          const p=actor.at
          const contact=actor.nav.probe(p.x,p.z,p.y,.007,.013)
          check(!actor.leap&&p.y>2.83&&Math.abs(contact-p.y)<.009&&/^ship/.test(actor.nav.surface()),
             'Glided through hull '+[view,p.toArray(),contact,actor.nav.surface()])
       }
       R.exit()
       const empty=await R.enter(false,view,0,null,false)
       check(empty.nav.probe(x,-34,1.25,.04,.05)===-Infinity&&!empty.nav.contact(x+.59,1.252,-34,.03),'Gangway collider remained')
       check(empty.nav.probe(x,-38.4,5.2,0,6)===-Infinity,'Invisible ship')
       R.exit()
    }
    const crew=await study.scene.outfit(),flight=study.navigation()
    flight.take(true)
    const status=flight.status()
    let w=await R.enter(false,9,0,null,false,status)
    check(w.leap?.sailing&&Math.hypot(w.at.x,w.at.z)<=56.0001,'Outer glide envelope')
    const nose=flight.plane.at.clone().set(0,0,1).applyQuaternion(flight.plane.rotation)
    check(nose.x*Math.sin(w.heading)+nose.z*Math.cos(w.heading)>.9,'Reversed nose')
    flight.releaseToCruise()
    const before=flight.plane.at.clone()
    for(const actor of [crew[1],crew[0],crew[1]]){
       R.change(actor)
       w=R.hero
       flight.cruiseOnly(1/60)
       R.step(1/60,{})
       study.scene.draw({...R.frame(1/60),plane:flight.plane},592,333)
       const wake=scene.object.parent.getObjectByName('飞行石流光').geometry.attributes.position
       for(let j=0;j<112;j+=2)check(wake.getY(j)<wake.getY(112)+.006,'Suspended ribbon')
       const stone=actor.root.localToWorld(w.at.clone().copy(actor.uniforms.jewel.value))
       for(let j=112;j<128;j++)check(w.at.clone().fromBufferAttribute(wake,j).distanceTo(stone)<.00001,'Light left the pendant during a swap')
       check(scene.object.parent.getObjectByName('浮空飞行石').visible===!!w.boy,'Wrong stone on swap')
       const other=crew.find(p=>p!==actor)
       check(actor.root.visible&&actor.root.position.equals(w.at)&&actor.mask.visible,'Walker displaced')
       check(R.friend.actor===other&&other.root.visible&&other.root.position.equals(R.friend.at)&&!other.mask.visible,'Wrong partner or shadow owner')
       check(R.friend.leap?.sailing&&other.uniforms.padSeat.value.w===0&&actor.uniforms.padSeat.value.w===0,'Both travellers should glide')
    }
    function checkStoneBrightness(){
       // Render the two optical layers by themselves. Perspective must
       // scale their area, never switch a glint to a diffuse bloom.
       scene.draw(R.frame(1/60),240,180)
       const lamp=scene.object.parent.getObjectByName('飞行石流光')
       const gr=lamp.geometry,cam=scene.camera.clone(),gl=scene.gl
       const ctx=gl.getContext(),pixels=new Uint8Array(240*180*4)
       const original={...gr.drawRange},clear=gl.autoClear,alpha=gl.getClearAlpha()
       const color=gl.getClearColor({copy:c=>c.clone()})
       const center=w.at.clone().fromBufferAttribute(gr.attributes.position,112)
       cam.fov=46;cam.aspect=4/3;cam.near=.01;cam.far=4;cam.updateProjectionMatrix()
       gl.autoClear=true;gl.setClearColor(0,1)
       try{
          for(const kind of [4,2]){
             let first=0
             while(first<gr.index.count&&gr.attributes.style.getZ(gr.index.getX(first))!==kind)first+=6
             check(first<gr.index.count,'Missing stone layer')
             gr.setDrawRange(first,6)
             const samples=[]
             for(let i=0;i<32;i++){
                const d=.184+i*.00072
                cam.position.copy(center).add(w.at.clone().set(Math.sin(w.heading),0,Math.cos(w.heading)).multiplyScalar(d))
                cam.lookAt(center);cam.updateMatrixWorld()
                gl.render(lamp,cam)
                ctx.readPixels(0,0,240,180,ctx.RGBA,ctx.UNSIGNED_BYTE,pixels)
                let light=0
                for(let j=2;j<pixels.length;j+=4)light+=pixels[j]
                samples.push(light*d*d)
             }
             const min=Math.min(...samples),max=Math.max(...samples)
             check(min>0&&max<min*1.09,'Unstable stone layer '+kind+': '+min+' … '+max)
             // Clouds and sky in the city pass only receive colour through
             // pixels with coverage. Don't lose the star over open sky.
             gl.setClearAlpha(0)
             gl.render(lamp,cam)
             ctx.readPixels(0,0,240,180,ctx.RGBA,ctx.UNSIGNED_BYTE,pixels)
             let covered=0
             for(let j=3;j<pixels.length;j+=4)if(pixels[j]>2)covered++
             check(covered>(kind===4?650:32),'No light over open sky for layer '+kind)
             gl.setClearAlpha(1)
          }
       }finally{
          gl.autoClear=clear;gl.setClearColor(color,alpha)
          gr.setDrawRange(original.start,original.count)
       }
    }
    checkStoneBrightness()
    check(before.distanceTo(flight.plane.at)>0,'Cruise stopped')
    R.exit()
    // Depart from the same compass rose that blocks feet. A background
    // aircraft may be cruising during the walk, never on the same pad.
    const parked=scene.object.children.filter(m=>m.userData.source==='flapter')
    const aircraft=scene.object.parent.getObjectByName('双人鼓翼机')
    const apron=study.navigation(),dtPad=1/60
    const foot=await R.enter(false,36,0)
    const toPad=Math.atan2(compass.x-foot.at.x,compass.z-foot.at.z)
    for(let i=0;i<151;i++)R.step(dtPad,{amount:1,heading:toPad,run:true})
    const paintPad=(extra={})=>scene.draw({...R.frame(dtPad,14,false,true),plane:apron.plane,...extra},672,378)
    paintPad()
    const {x:xPad,z:zPad}=compass,distPad=w=>Math.hypot(w.at.x-xPad,w.at.z-zPad)
    const blocked=()=>!!foot.nav.contact(xPad,compass.y-.083,zPad)
    check(parked.some(m=>m.visible)&&blocked(),'The empty pad has a collider')
    check(parked.length===6,'Missing parked airframe parts')
    for(const part of parked){
       const a=part.geometry,b=aircraft.getObjectByName('cruise_'+part.userData.surface)?.geometry
       check(a.index===b?.index&&Object.entries(a.attributes).every(([key,val])=>val===b.attributes[key]),'Second copy of flight geometry')
       check(a.drawRange.start===0&&a.drawRange.count===part.userData.levels[0],'Missing near details')
    }
    const atRest=({at,rotation,phase,power,fold})=>distPad({at})<1e-6&&Math.abs(at.y-compass.y)<1e-6&&
       Math.abs(Math.cos(compass.yaw/2)*rotation.w+Math.sin(compass.yaw/2)*rotation.y)>1-1e-6&&
       Math.cos(phase-rest.phase)>.999999&&Math.abs(power-rest.power)<.001&&fold.every((v,i)=>Math.abs(v-rest.fold[i])<.0001)
    check(distPad(foot)>.126&&distPad(foot)<.221,'Cannot approach cockpit')
    const waiting=crew.find(p=>p!==foot.actor)
    check(waiting.root.visible&&waiting.uniforms.padSeat.value.w===0&&waiting.root.position.distanceTo(R.friend.at)<.006,
       'Companion missing on first approach')
    R.exit()
    // G mounts both travellers in the same airframe. The two feet leave
    // the metal tread before it retracts. Neither a fast departure nor
    // an immediate cancellation may leave the aircraft in the air.
    report.boardings=0
    for(const boy of [true,false]){
       const course=study.navigation(),pose=crew.find(p=>p.m.boy===boy)
       course.take(false,true,null,{boy})
       const ship=course.plane
       let start=0,inner=0,outer=0,settled=0,load=0
       if(boy)course.key({code:'KeyW'})
       let support=0
       for(let i=0;i<(boy?132:192);i++){
          if(i)course.advance(dtPad)
          const k=ship.board
          if(!k)break
          check(k.boy===boy&&atRest(ship),'Early movement before lift-off')
          const first=k.phase>3.62&&k.phase<4.21,last=k.phase>3.19&&k.phase<3.43
          const loaded=k.phase>4.356&&k.phase<4.617
          const held=k.phase>2.235&&k.phase<3.241&&i%3===0
          if(i>0&&(!first||inner)&&(!last||outer)&&!loaded&&!held&&(k.time>.22||settled))continue
          scene.draw(course.frame({i:36,sun:14,time:i/60,dt:dtPad},672,378),672,378)
          if(!i)start=pose.link.hips.position.y
          const foot=s=>pose.link['shoe'+s].getWorldPosition(ship.at.clone())
          if(held){
             const contact=s=>{
                const p=ship.at.clone().set(-s*.03555,-.04981,.002).multiplyScalar(boy?1:.967/1.065)
                return pose.link['hand'+s].localToWorld(p)
             }
             const back=contact(-1),front=contact(1)
             const height=boy?.517:.598
             check(Math.abs(back.y-height)<.042&&back.z<(boy?-.469:-1.182),'Missed rear grab '+back.toArray())
             check(Math.abs(front.x+.515+.252*k.stroke)<.009,'Missed forward grab')
             support++
          }
          if(loaded){
             const joint=name=>pose.link[name].getWorldPosition(ship.at.clone())
             const m=joint('knee1').sub(joint('leg1'))
             check(m.y<.068&&k.drop>.131,'Lead knee above the belt')
             load++
          }
          if(first){inner++;check(k.tread>.999&&Math.abs(foot(1).y+(boy?.332:.352)+k.drop)<.014,'Inner boot missed tread')}
          if(last){outer++;check(k.tread>.999&&Math.abs(foot(-1).y+(boy?.332:.352))<.014,'Second boot missed tread')}
          if(k.time<.22){
             check(pose.link.hips.position.y>start+.41&&pose.uniforms.padSeat.value.w>.99,'Unseated pilot')
             settled++
          }
       }
       check(!ship.board&&inner&&outer&&settled&&load>1&&support>=5,'Incomplete boarding '+[boy,support])
       for(let i=0;i<33;i++)course.advance(dtPad)
       check(ship.at.y>compass.y+.069,'No lift after boarding')
       report.boardings++
    }
    const interrupted=study.navigation()
    interrupted.take(false,true,null,{boy:false})
    for(let i=0;i<38;i++)interrupted.advance(dtPad)
    const visitor=await R.enter(false,36,.633,null,false,interrupted.status())
    interrupted.releaseToCruise()
    interrupted.cruiseOnly(dtPad)
    const v=R.frame(dtPad,14,false,true)
    check(!interrupted.plane.board&&interrupted.plane.parked&&distPad(visitor)>.22,'P during boarding')
    const bearing=v.az*Math.PI/180
    check((visitor.at.x-xPad)*Math.sin(bearing)+(visitor.at.z-zPad)*Math.cos(bearing)>.17,'View through crew')
    standing(visitor,'Cancelled flight')
    R.exit()
    apron.take(false,true)
    check(atRest(apron.plane),'Skids or wings shift on boarding')
    for(let i=0;i<=72;i++){
       apron.advance(dtPad)
       if(!i||i===72){
          scene.draw(apron.frame({i:36,sun:14},672,378),672,378)
          check(aircraft.visible&&parked.every(m=>!m.visible)&&crew.every(c=>c.root.visible),'Departure mesh conflict')
          check(apron.status().gap>=0&&distPad(apron.plane)<.012,'Unsafe launch')
       }
    }
    check(apron.plane.at.y>compass.y+.28&&!blocked(),'Launch left a phantom airframe')
    const rider=await R.enter(false,36,3,null,false,apron.status())
    apron.releaseToCruise()
    check(rider.leap?.sailing&&distPad(rider)>.31,'Dropped through the wing')
    for(let i=0;i<225;i++){
       R.step(dtPad,{})
       apron.cruiseOnly(dtPad)
       if([0,28,53,224].includes(i)){
          paintPad()
          check(aircraft.visible!==parked.some(m=>m.visible),'Duplicate frame on return')
       }
    }
    check(atRest(apron.plane),'Skids or wings shift on touchdown')
    check(apron.plane.parked&&blocked()&&!rider.leap&&!rider.nav.contact(rider.at.x,rider.at.y,rider.at.z,.025),'Missing or blocked return')
    check(!scene.object.parent.getObjectByName('飞行石流光').visible,'Residual light after landing')
    for(const actor of [rider.actor,crew[0],crew[1]]){
       if(R.hero.actor!==actor)R.change(actor)
       R.step(dtPad,{})
       paintPad()
       const other=crew.find(p=>p!==actor)
       check(parked.some(m=>m.visible)&&!aircraft.visible,'Wrong airframe at rest')
       check(actor.root.visible&&actor.root.position.distanceTo(R.hero.at)<.04,'Missing walker on pad')
       check(other.root.visible&&other.root.position.distanceTo(R.friend.at)<.006&&
          !R.friend.leap&&other.uniforms.padSeat.value.w===0,'Companion left aboard on touchdown or swap')
    }
    R.exit()
    // Fly into the gallery from the side, then turn sharply toward
    // the outer wall. Test the articulated silhouette outside the capsule.
    for(const boy of [false,true]){
       const w=await R.enter(boy,49,1,[-23.70942,-40.9009,30.1,12.64467])
       const joints=w.actor.nodes.filter(m=>/^(?:elbow|hand)-?1$|^finger-?1_1c$/.test(m.name))
       check(joints.length===6,'Missing articulated arm joints')
       const up=w.at.clone().set(0,1,0),pt=up.clone(),from=up.clone(),prev=new Map()
       let nearWall=false,peak=0,facingStone=0,lastAz,rate=0,swing=0,turnPeak=0,room=1
       for(let j=0;j<=350;j++){
          if(j>=96&&j<126)R.orbit(155*Math.PI/5400,0)
          R.step(1/60,{y:j<102||j>127?1:0,run:true,jump:j>=17&&j<47})
          const view=R.frame(1/60,37,false,!j)
          if(!w.leap?.glide)continue
          const yaw=view.az*Math.PI/180
          // Do not keep looking straight into the side of the cross-beam
          // after the player has turned to see the next opening.
          const wall=w.nav.contact(w.at.x,w.at.y,w.at.z,.271)
          if(wall&&w.leap.glide>.66&&Math.sin(yaw)*wall.x+Math.cos(yaw)*wall.z>.873)facingStone++
          if(lastAz!=null){
             const velocity=(view.az-lastAz)*60
             if(j>156)swing=Math.max(swing,Math.abs(velocity-rate))
             turnPeak=Math.max(turnPeak,Math.abs(velocity))
             room=Math.min(room,view.distance)
             rate=velocity
          }
          lastAz=view.az
          nearWall||=Math.max(w.leap.braceLeft,w.leap.braceRight)>.72
          const p=w.poseAt||w.at
          for(const joint of joints){
             joint.getWorldPosition(pt).multiplyScalar(.1).applyAxisAngle(up,w.heading)
             if(prev.has(joint))peak=Math.max(peak,600*prev.get(joint).distanceTo(pt))
             else prev.set(joint,pt.clone())
             prev.get(joint).copy(pt)
             pt.add(p)
             from.copy(p);from.y=pt.y
             check(w.nav.sight(from,pt,.004)>=from.distanceTo(pt)-.0006,'Arm enters gallery wall at '+j)
          }
       }
       check(nearWall&&peak<6.2,'Missing or abrupt wall response '+peak)
       check(facingStone<24&&swing<22&&turnPeak<127&&room>.361,'Wall hides the descent or camera whips at the lintel '+[facingStone,swing,turnPeak,room])
       R.exit()
    }
    // Run from the garden to the tower. A rapid 730 px horizontal drag
    // cannot force the boom overhead or leave a dead band on the way back.
    for(const sign of [-1,1]){
       const w=await R.enter(sign>0,0,0,[8.949,19.62,184.64,32.053,6.2])
       for(let i=0;i<740;i++)R.step(1/60,{y:1,run:true})
       let v,prior,highest=0,nearest=1,change=0,back
       for(let i=-54;i<109;i++){
          if(i>=0&&i<19)R.orbit(sign*730*3.72/(700*19),0)
          if(i===78){back=v.az;R.orbit(-sign*.251,0)}
          R.step(1/60,{})
          v=R.frame(1/60,37,false,i===-54)
          if(i>=0){
             highest=Math.max(highest,v.el)
             nearest=Math.min(nearest,v.distance)
             change=Math.max(change,60*Math.abs(v.az-prior))
          }
          prior=v.az
       }
       check(w.distance>65&&highest<19&&nearest>.354&&change<148&&
          (back-v.az)*sign>7.6,'Tower drag '+[w.distance,highest,nearest,change,back,v.az])
       R.exit()
    }
    const remote=await R.enter(false,9,0,null,false,{mode:'free',eye:[96,24,-9],viewA:0})
    check(distPad(remote)<1.22&&remote.at.y>32.46,'A distant camera should return to the tower')
    check(remote.nav.inWood(6.4241,47.37,-5.1874),'Buried branch accepted')
    R.exit()
    // Take a real running jump into gaps at four different parts of the
    // perimeter. Hold boost for the descent, release horizontal input.
    const edges=[[-23.70942,-40.9009,30.1,12.64467],[-26.02178,-39.46409,33.4,12.63059],
       [-25.18693,39.99617,147.8,12.64287],[32.70515,34.10461,223.8,12.63073],
       [32.95569,-33.88908,315.8,12.652],[28.81594,-37.41826,322.4,12.6316]]
    for(const [k,where] of edges.entries()){
       let w=await R.enter(!!(k%2),49,1,where)
       let light=0,contact=0,velocity=0,tracking=0
       for(let j=0;j<522;j++){
          R.step(1/30,{y:j<46?1:0,run:true,jump:j>8&&j<26})
          const a=w.leap
          if(a?.stage==='air'&&a.glide>.91){
             check(a.velocity<0&&a.velocity>=-9.51,'Unexpected thrust')
             velocity=Math.min(velocity,a.velocity)
             if(w.actor.uniforms.rising.value.w>.74)light++
             if(j===118&&k===0){R.change(await R.load(true));w=R.hero}
          }
          if(a?.sailing&&w.at.y<1.62){
             const v=R.frame(1/30,37,false,!tracking)
             check(Math.abs(v.focus[1]-w.at.y-.096)<.037,'Camera lost descent')
             tracking++
          }
          if(w.impact?.landing&&w.impact.t>w.clock-1/30+1e-8){
             check(a?.velocity>=-2.55,'Hard impact on lower deck')
             contact++
          }
          check(Number.isFinite(w.at.y+w.level)&&w.measure.error<.002,'Air pose')
          check(!w.returns,'Missed dock '+k)
       }
       check(light>212&&velocity< -7.5,'Stone or glow failed')
       check(tracking>10&&contact===1&&w.nav.berth&&w.at.y>1.23&&w.at.y<1.28,'Lower deck '+k)
       standing(w,'Lower deck '+k)
       check(R.friend.nav.berth&&!R.friend.leap&&w.at.distanceTo(R.friend.at)<.39,'Partner missed deck '+k)
       standing(R.friend,'Other walker on deck '+k)
       report.landings++
       R.exit()
    }
    // Walk out of a quay opening without touching Jump. A fall near the
    // inner wall and one beyond the outer wall must recover to different
    // platforms. Holding the old input must not send the player back out.
    for(const far of [false,true]){
       const w=await R.enter(far,60,0,[0,-32.81,180,1.256])
       let fall=false,last=0,steered=false
       for(let i=0;i<1600&&!w.returns;i++){
          last=w.at.y
          const x=far&&i>173&&i<205?.73:0
          R.step(1/30,{x,y:far||i<46?1:0,run:true})
          if(w.leap?.sailing){
             fall=true
             check(w.at.y<=last+.0001||w.returns,'Second kick')
             if(Math.abs(w.at.x)>.1)steered=true
          }
       }
       check(fall&&w.returns===1&&last< -28.5&&w.nav.berth,'Bottom recovery')
       check(far?steered&&w.at.z< -46.4:w.at.z> -33.15&&w.at.z< -31.,'Nearest platform')
       const returned=w.at.clone()
       if(far)for(let i=0;i<60;i++)R.step(1/30,{y:1,run:true})
       check(w.at.distanceTo(returned)<.001,'Repeated fall')
       standing(w,'Recovery')
       for(let i=0;i<25;i++)R.step(1/30,{y:1})
       check(w.at.distanceTo(returned)>.05,'Controls not restored')
       report.returns++
       R.exit()
    }
    // Approach the open berth from the quay at the former gangways. After a rescue
    // leave the stick centred. A clear body collision does not imply a
    // clear view: check the actual sight cone past the low guard rail.
    for(const [view,hold] of [[29,118],[29,180],[29,9999],[60,9999]]){
       const w=await R.enter(view===60,view,0,view===60?[0,-32.81,180,1.256]:null,false)
       for(let i=0;i<1750&&!w.returns;i++)R.step(1/30,{y:i<hold?1:0,run:true})
       check(w.returns===1&&w.nav.berth,'Missed empty harbour '+hold)
       report.returns++
       for(let i=0;i<=180;i++){
          R.step(1/30,{})
          const f=R.frame(1/30,32,false,false)
          if(i!==10&&i!==180)continue
          const a=f.az*Math.PI/180,e=f.el*Math.PI/180
          const eye=w.at.clone().fromArray(f.focus),d=f.distance*Math.cos(e)
          eye.x+=d*Math.sin(a);eye.y+=f.distance*Math.sin(e);eye.z+=d*Math.cos(a)
          check(f.distance>.312&&f.el<29,'Camera in a corner after recovery '+hold)
          const back=w.at.clone()
          for(const h of [.014,.085,.146]){
             back.copy(w.at);back.y+=h
             check(w.nav.sight(back,eye,.019)>=eye.distanceTo(back)-.003,'Rail crosses walker after recovery')
          }
          for(let j=1;j<6;j++){
             back.copy(w.at).lerp(eye,j*.2)
             check(isFinite(w.nav.probe(back.x,back.z,w.at.y,.045,.053)),'Returned with the camera in the air shaft')
          }
       }
       standing(w,'Guard rail recovery')
       R.exit()
    }
    // Sample the actual wrist and the moving stone in the rig. On a
    // quiet descent the hand cups the light, then releases on steering.
    for(const boy of [false,true]){
       const w=await R.enter(boy,31,4.97,null,false,{mode:'pilot',pos:[53,32,11],bearing:4.8})
       const finger=w.actor.nodes.find(b=>b.name==='finger-1_1c')
       const mark=w.at.clone()
       let still=0,moving=0,last=null
       for(let f=0;f<241;f++){
          const steer=f>139
          if(steer&&f<174)R.orbit(-.033,0)
          R.step(1/60,{run:steer,y:steer?1:0})
          R.frame(1/60,37,false,!f)
          const orb=w.actor.uniforms.jewel.value
          const hand=finger.getWorldPosition(mark),d=mark.distanceTo(orb)
          if(f>41&&f<140&&d<.121)still++
          if(f>196&&d>.277)moving++
          check(w.leap?.sailing&&d>.031&&(!last||last.distanceTo(hand)<.064),'Stone or hand jumped during a turn '+f)
          last=hand.clone()
       }
       check(still>18&&moving>34,'Palm missed the stone or failed to release')
       R.exit()
    }
    // Unsteered dismount far outside the walls. Preserve the first
    // slow float, reach the actual low point and return to a solid pier.
    {
       const visitor=await R.enter(false,9,0,null,false,{mode:'pilot',pos:[79,31.2,11],bearing:0})
       let last,sky=0,coast=0
       for(let i=0;i<1140&&!visitor.returns;i++){
          last=visitor.at.y
          R.step(1/30,{})
          if(visitor.leap?.sailing){
             const v=R.frame(1/30,41,false,!i)
             check(Math.abs(v.focus[1]-visitor.at.y-.096)<.05,'Lost high dismount')
             if(i<60)check(visitor.leap.velocity>=-4.06,'Skipped slow lift')
             if(last<.75){sky++;check(visitor.leap.glide>.95,'Folded up in empty sky')}
             coast++
          }
       }
       check(visitor.returns===1&&last< -28.5&&sky<420&&coast<1140,'Excessive empty descent')
       check(visitor.nav.berth&&visitor.at.x>45,'Wrong recovery ledge')
       standing(visitor,'Distant dismount')
       report.returns++
       R.exit()
    }
    // The notch between two exposed roots above the eastern relief
    // catches the foot within a short step. Only the higher root at the
    // other end actually needs a glide on the way down.
    for(const [r,a,bearing,boy,fall] of [[46.183,69.693,-24,true,false],[46.546,61.993,156,false,true]]){
       const u=a*Math.PI/180
       const w=await R.enter(boy,12,0,[r*Math.sin(u),r*Math.cos(u),bearing,12.586,8,.45])
       let lit=0
       for(let j=0;j<342;j++){
          R.step(1/60,{run:true,y:j<316?1:0})
          lit=Math.max(lit,w.stone||0)
       }
       check(fall?lit>.9:lit<.006,'Stone at eastern root '+r)
       R.exit()
    }
    // The west walk turns through a right angle at the first tower.
    // Test the joint as well as the whole cambered outer arc in reverse.
    for(const back of [false,true])for(const arc of [false,true]){
       const D=Math.PI/180,r=54.11,a=-62.69*D
       const b=a+(arc?(back?10.879:.12):0)/r,start=arc?r:back?54:47.38
       const loc=[start*Math.sin(b),start*Math.cos(b),b/D+(arc?90:0)+(back?180:0),12.68,14,.46]
       const w=await R.enter(back,13,0,loc)
       let i=0
       for(;i<1220;i++){
          const shift=arc?Math.atan2(w.at.x,w.at.z)-b:0
          R.step(1/60,{run:true,y:Math.cos(shift),x:-Math.sin(shift)})
          const u=(Math.atan2(w.at.x,w.at.z)-a)*r,z=Math.hypot(w.at.x,w.at.z)
          check(!w.leap&&!w.returns,'Lost the outer walkway')
          if(arc?(back?u<.201:u>11.06):(back?z<47.54:z>53.99))break
       }
       check(i<1220,'Raised curb on the outer walkway')
       for(let j=0;j<31;j++)R.step(1/60,{})
       standing(w,'Outer walkway')
       report.crossings++
       R.exit()
    }
    // Both approaches must be level with the western crossing, including
    // the old narrow rib between the two losses in the ground below.
    for(const [a,inward,outward,y] of [[-37.8,41.621,46.586,1.26],[-30.69,42.03,47.891,12.6]]){
       const b=a*Math.PI/180
       for(const reverse of [false,true]){
          const r=reverse?outward:inward
          const w=await R.enter(reverse,12,0,[r*Math.sin(b),r*Math.cos(b),a+(reverse?180:0),y,13,.393])
          const take=Math.ceil((outward-inward-.354)/(reverse?.01121:.01072))
          for(let j=0;j<take+34;j++){
             R.step(1/60,{run:true,y:j<take?1:0})
             check(!w.leap&&!w.returns,'Lost footing on western crossing')
          }
          check(Math.abs(Math.hypot(w.at.x,w.at.z)-(reverse?inward:outward))<.651,'Blocked bridge approach')
          standing(w,'Western crossing')
          report.crossings++
          R.exit()
       }
    }
    for(const side of [-1,1]){
       const b=-37.8*Math.PI/180
       const w=await R.enter(side===1,12,0,[44.64*Math.sin(b),44.64*Math.cos(b),-37.8+side*90,1.26,13,.393])
       let lit=false
       for(let i=0;i<1150&&!w.returns;i++){
          R.step(1/30,{run:true,y:i<80?1:0,jump:side===1&&i>=2&&i<12})
          if(w.leap?.sailing&&w.stone>.92&&w.at.y<.92)lit=true
       }
       check(lit&&w.returns===1&&w.nav.berth,'Western breach glide')
       standing(w,'West rib rescue')
       report.returns++
       R.exit()
    }
    // Verify platforms at both sides of the pier and between the arcades.
    for(const id of [12,19,44,46,57,60])for(const boy of [false,true]){
       const w=await R.enter(boy,id)
       standing(w,'Dock '+id)
       let kicks=0,lead,prior=0
       for(let i=0;i<106;i++){
          R.step(1/60,{jump:i>=2&&i<=40})
          if(w.leap?.stage==='air'){
             const a=w.leap
             if(!prior){kicks++;lead=a.side}
             check(!a.sailing&&a.side===lead&&a.landing===lead,'Unexpected leg exchange')
             prior=1
          }else prior=0
       }
       check(kicks===1,'Jump count')
       standing(w,'Dock jump '+id)
       report.decks++
       R.exit()
    }
    // The ground slab extends under fifteen hollow pillars. Test the
    // negative space as well as both sides of the actual stone collar.
    const dock=R.ground
    for(let k=-7;k<=7;k++){
       const a=k*Math.PI/9-.032,s=Math.sin(a),c=Math.cos(a)
       check(!dock.openDeck(38.83*s,38.83*c),'Inside a pier '+k)
       // Follow the clear inner pavement at the fallen southwest span.
       const radii=k===-2?[32.25,34.5]:[-1,1].map(d=>38.83+d*(.17+(k%3?1.291*.92:1.221*1.28)))
       for(const r of radii){
          const where=[r*s-.59*c,r*c+.59*s,90+a*180/Math.PI,1.25]
          const w=await R.enter(r<38.83,57,0,where),from=w.at.clone()
          for(let j=0;j<174;j++){
             R.step(1/30,{y:j<130?1:0,run:j<32})
             check(!w.leap&&!w.returns,'Arcade lost support '+k)
          }
          check(w.at.distanceTo(from)>.982,'Cannot pass pier '+k)
          standing(w,'Arcade '+k)
          report.arcades++
          R.exit()
       }
    }
    // Follow each junction from the outer arc to the inner arcade, then
    // back with the other traveller. A hidden diagonal that hits a collar
    // can look perfectly open from directly above.
    report.spokes=0
    for(const theta of tideRoutes)for(const outward of [false,true]){
       const a=theta*Math.PI/180,r=outward?34.62:quayWalk+.04
       const spot=[r*Math.sin(a),r*Math.cos(a),theta+(outward?0:180),1.257]
       const w=await R.enter(outward,57,0,spot),from=w.at.clone()
       const tag='Junction '+theta+' / '+outward
       for(let j=0;j<545&&w.at.distanceTo(from)<10.674;j++){
          R.step(1/30,{y:1,run:true})
          check(!w.leap&&!w.returns&&w.at.y>1.249&&w.at.y<1.277,tag+' gap')
          check(j<10||w.speed>1.8,tag+' snag')
       }
       check(w.at.distanceTo(from)>10.67,tag+' turn')
       for(let j=0;j<46;j++)R.step(1/30,{})
       standing(w,tag)
       report.spokes++
       R.exit()
    }
    // Vertical jumps onto the high crown, away from the courtyard floor.
    for(const where of [[18.65959,1.35016,72.7822,45.63756],[-4.41455,-13.62961,-169.0302,47.60004],
                        [2.90617,-20.23832,159.0941,50.36857]]){
       const w=await R.enter(report.branches%2===1,21,0,where),from=w.at.clone()
       let peak=0
       for(let i=0;i<90;i++){
          R.step(1/30,{jump:i>2&&i<=22})
          peak=Math.max(peak,w.at.y-from.y)
          check(!w.leap?.sailing,'Unexpected drop from bough')
       }
       standing(w,'Bough')
       check(peak>.047&&w.at.distanceTo(from)<.008,'Bough landing')
       w.nav.probe(w.at.x,w.at.z,w.at.y,.004,.01)
       check(w.nav.surface()==='boughs','Missed wood')
       report.branches++
       R.exit()
    }
    // Launch from one high limb and catch a different surface below.
    // Include two copper cupolas that used to eject a descending body.
    for(const [where,boy,n,name,ledge] of [
       // Release the stick to catch the sloping fork, or carry across it
       // to the higher shoulder of the new crown branch.
       [[7.8202,4.39206,-25.384,46.97994],true,52,'boughs'],
       [[7.8202,4.39206,-25.384,46.97994],true,58,'boughs',46.5186],
       [[7.8202,4.39206,-25.384,46.97994],true,69,'boughs',46.5440],
       [[7.8202,4.39206,-25.384,46.97994],true,78,'boughs',46.5549],
       [[-11.34826,-15.5648,-162.213,49.32664],false,78,'boughs'],
       [[-5.626,11.15344,-82.746,49.14331],true,54,'boughs'],
       [[-21.59296,-2.34412,6.939,46.18635],false,85,'roots'],
       [[2.06697,5.45709,76.344,46.87884],false,68,'tower04_verdigris'],
       [[1.2469,11.83813,-8.714,47.68514],false,77,'tower13_verdigris']]){
       const w=await R.enter(boy,21,0,where),p=w.at.clone()
       let sailed=false,view
       const follower=R.friend
       for(let j=0;j<490;j++){
          const {x,z}=w.at
          R.step(1/30,{y:j<n?1:0,jump:j>=7&&j<23,run:true})
          if(w.leap?.sailing)sailed=true
          if(name==='boughs')view=R.frame(1/30,49,false,j===0)
          check(Math.hypot(w.at.x-x,w.at.z-z)<.037,'Sideways ejection')
          check(!w.nav.contact(w.at.x,w.at.y,w.at.z,.022),'Limb collision')
       }
       if(view){
          const az=view.az*Math.PI/180,el=view.el*Math.PI/180,d=view.distance
          const eye=w.at.clone().fromArray(view.focus)
          const shins=w.at.clone();shins.y+=.028
          eye.x+=d*Math.sin(az)*Math.cos(el);eye.y+=d*Math.sin(el);eye.z+=d*Math.cos(az)*Math.cos(el)
          check(w.nav.sight(shins,eye,.012)>eye.distanceTo(shins)-.003,'Landing hidden by wood '+n)
          check(follower===R.friend&&!follower.leap&&follower.at.distanceTo(w.at)<.33,'Companion missed the fork '+n+' at '+follower.at.toArray())
       }
       standing(w,'Tree crossing')
       w.nav.probe(w.at.x,w.at.z,w.at.y,.004,.01)
       const step=ledge==null?p.y-w.at.y>.53:Math.abs(w.at.y-ledge)<.005
       check(sailed&&step&&w.nav.surface()===name,'Target '+name+' from '+where+' after '+n+' frames, got '+w.nav.surface()+' at '+w.at.toArray())
       report.crossings++
       R.exit()
    }
    // Glide from a bough onto the visible window sill. The outer lip
    // and the step in the reveal have different supporting heights.
    for(const boy of [false,true])for(const [az,level] of [[4,33.36306],[7,33.36306],[8.5,33.38706]]){
       const w=await R.enter(boy,15,0,[-16.5512,-19.3808,az,34.4018,10,.432])
       let glow=0
       for(let j=0;j<298;j++){
          R.step(1/60,{run:true,y:j<170?1:0,jump:j>=18&&j<48})
          if(w.leap?.sailing)glow++
          R.frame(1/60,45,false,j===0)
       }
       standing(w,'Stone sill')
       const {x,y,z}=w.at
       w.nav.probe(x,z,y,.004,.01)
       check(glow>108&&Math.abs(y-level)<.002&&w.nav.surface()==='tower10','Landing on a sill')
       check(!Number.isFinite(w.nav.probe(-16.338,-17.358,33.365,.012,.065)),'Beyond sill')
       R.exit()
    }
    for(const where of [[15.5409,-9.8311,-60,32.0378],[6.1465,-29.3712,-180,32.0277],
                        [-1.6922,-27.0903,0,32.0382],[27.8781,5.2491,-180,32.1083]]){
       const w=await R.enter(report.wood%2===1,21,0,where),start=w.at.clone()
       let wood=0
       for(let f=0;f<335;f++){
          R.step(1/60,{y:f<248?1:0})
          const {x,y,z}=w.at
          const h=w.nav.probe(x,z,y,.003,.013)
          check(!w.leap&&Number.isFinite(h)&&w.measure.error<.002,'Root lost support')
          if(w.nav.surface()==='roots')wood++
       }
       check(w.at.distanceTo(start)>.431&&wood>43,'Root treated as wall')
       standing(w,'Root')
       report.wood++
       R.exit()
    }
    // Cross the rise and the two low saddles from the grass on each
    // character. These are continuous approaches, no jump required.
    for(const where of [[30.64,5.9,193,32.14],[26.17,2.1,-18,32.14],[28.12,2,0,32.14],
        [4.484,-26.13,0,32.174],[7.22,-26.701,0,32.174],[8.126,-26.226,0,32.174],
        [.9,-25.617,5,32.174],[-16.212,-23.089,5,32.174]]){
       for(const boy of [false,true]){
          const w=await R.enter(boy,31,4,where),start=w.at.clone()
          let wood=0,stuck=0,stem=false
          // On the northern ridges the approach includes a downhill
          // grade and a second ascent after the first root.
          const north=where[1]<0
          for(let i=0;i<(north?240:210);i++){
             R.step(1/60,{y:1,run:true})
             const {x,y,z}=w.at
             w.nav.probe(x,z,y,.004,.014)
             if(w.nav.surface()==='roots')wood++
             if(north)check(!w.leap&&!w.nav.inWood(x,y+.08,z),'Lost bark support '+where)
             if(i>19&&w.speed<.13){
                // Faster runners reach a trunk just after the second crest.
                // Check the real obstruction and that we can back away.
                if(where[0]===7.22&&w.at.distanceTo(start)>1.72&&w.nav.contact(x,y,z,.05)?.wall==='garden_stem'){
                   check(!w.nav.contact(x,y,z,.031),'Entered the trunk')
                   stem=true
                   break
                }
                stuck++
             }
          }
          check(!w.leap&&wood>(north?99:71)&&stuck<4&&w.at.distanceTo(start)>(north?1.:.87),'Stopped on a slope '+where)
          if(stem){
             const end=w.at.clone()
             for(let j=0;j<94;j++)R.step(1/60,{y:j>7?-1:0})
             check(!w.leap&&w.at.distanceTo(end)>.10,'Cannot leave the trunk')
          }
          report.wood++
          R.exit()
       }
    }
    // An orbit at the fork used to clear the traveller's shoulders but
    // leave their torso behind the tree for most of a two-second pan.
    for(const boy of [false,true]){
       const w=await R.enter(boy,31,11,[13.0219,7.791,234.178,32.141,10.74,.46])
       const rad=Math.PI/180
       let hidden=0,first,last
       for(let j=0;j<156;j++){
          if(j>=9&&j<129)R.orbit(-168*rad/120,0)
          R.step(1/60,{})
          const v=R.frame(1/60,37,false,!j),az=v.az*rad,el=v.el*rad
          if(!j)first=az
          last=az
          const eye=w.at.clone().fromArray(v.focus)
          eye.x+=v.distance*Math.sin(az)*Math.cos(el)
          eye.z+=v.distance*Math.cos(az)*Math.cos(el)
          eye.y+=v.distance*Math.sin(el)
          const spine=(w.poseAt||w.at).clone()
          spine.y+=.076
          if(w.nav.sight(spine,eye,.018)<eye.distanceTo(spine)-.003)hidden++
          check(v.distance>.26,'Camera collapsed at the root')
       }
       check(hidden<9&&Math.cos(first-last)<-.84,'Root occlusion '+hidden)
       R.exit()
    }
    check(rescued===report.returns,'Rescue callback count')
    return report
 },{landmarks,crystals,gates,compass,rest,tideRoutes,quayWalk})
 console.log('Gliding, steering, illuminated pendant and terrain',stats)
 await p.close()
}
// Exercise T through the real input handler. The short action affordance
// stays on screen but no notices should be written, even out of range.
async function quietKeys(browser){
 const p=await open(browser,34)
 await p.keyboard.press('p')
 await p.waitForFunction(()=>document.body.classList.contains('walking'),null,{timeout:36000})
 assert(!await p.locator('#ride').isVisible())
 await p.evaluate(()=>{
    const el=document.getElementById('notice')
    window.noticeWrites=[]
    new MutationObserver(()=>noticeWrites.push(el.textContent)).observe(el,{childList:true,subtree:true,characterData:true})
 })
 await p.keyboard.press('t')
 await p.keyboard.down('w')
 try{
    await p.waitForFunction(()=>!document.getElementById('ride').hidden&&document.getElementById('rideLabel').textContent==='挥手')
 }finally{await p.keyboard.up('w')}
 await p.keyboard.press('t')
 await p.waitForTimeout(370)
 await p.locator('#ride').click()
 await p.waitForTimeout(260)
 assert.deepEqual(await p.evaluate(()=>window.noticeWrites),[])
 await p.keyboard.press('m')
 const zoom=p.locator('#chartPlus')
 for(let i=0;i<4;i++)await zoom.click()
 await p.waitForFunction(()=>document.getElementById("chartPlus").disabled)
 assert(await zoom.isDisabled())
 await p.keyboard.press('m')
 assert(!await p.locator('#atlas').isVisible(),'Disabled zoom button must not trap the map shortcut')
 await p.close()
}
// Check the rendered controls, including the long place name and the
// expanding quality sheet. Tap targets must survive both orientations.
async function mobileControls(p){
 const overlaps=await p.evaluate(()=>{
    const nodes=['#location','.who','#compass','#quality','#help','#listen','#stick','#dash','#jump','#swap']
       .map(id=>document.querySelector(id)).filter(e=>e?.offsetWidth&&e.offsetHeight)
    const errors=[]
    for(const [i,a] of nodes.entries()){
       const r=a.getBoundingClientRect(),label=a.id||a.className
       if(r.x<0||r.right>innerWidth+1||r.y<0||r.bottom>innerHeight+1)errors.push(label+' out of bounds')
       for(const b of nodes.slice(i+1)){
          const s=b.getBoundingClientRect()
          if(Math.min(s.right,r.right)-Math.max(s.left,r.left)>2&&Math.min(s.bottom,r.bottom)-Math.max(s.top,r.top)>2)
             errors.push(label+' overlaps '+(b.id||b.className))
       }
    }
    return errors
 })
 assert.deepEqual(overlaps,[])
 const button=p.locator('#quality')
 await button.tap()
 const sheet=await p.locator('#qualityPanel').boundingBox(),{width,height}=p.viewportSize()
 assert(sheet&&sheet.x>=0&&sheet.y>=0&&sheet.x+sheet.width<=width&&sheet.y+sheet.height<=height,'Quality sheet cropped')
 await button.tap()
}
async function interactive(browser,touch=false){
 const id=touch?46:9
 const p=await open(browser,id,touch)
 const act=target=>touch?p.locator('#'+target).tap():p.locator('#'+target).click()
 const key=k=>p.keyboard.press(k)
 const wait=ms=>p.waitForTimeout(ms)
 const pressed=async id=>await p.getAttribute('#'+id,'aria-pressed')==='true'
 const isWalking=()=>p.evaluate(()=>document.body.classList.contains('walking'))
 const joined=()=>p.waitForFunction(()=>document.body.classList.contains('walking'),null,{timeout:27000})
 const select=i=>p.locator('[data-index="'+i+'"]').click()
 const who=name=>p.waitForFunction(n=>document.getElementById('playerName').textContent===n,name)
 const label=()=>p.textContent('#caption')
 const before=await label()
 if(touch)await act('walk');else await key('p')
 await joined();await who('希达');await wait(1185)
 assert(await pressed('wind'))
 assert(!await pressed('listen'))
 await picture(p,touch?'M1':'K1')
 if(touch){
    await mobileControls(p)
    const dispatch=await p.context().newCDPSession(p)
    const finger=(type,...touchPoints)=>dispatch.send('Input.dispatchTouchEvent',{type,touchPoints})
    const box=await p.locator('#stick').boundingBox()
    assert(box&&box.width>75)
    const x=box.x+box.width*.5,y=box.y+box.height*.5
    await act('jump')
    await wait(777)
    assert(await pressed('wind'))
    await act('dash')
    assert(await pressed('dash'))
    await finger('touchStart',{x,y,id:1})
    await finger('touchMove',{x,y:y-box.width*.36,id:1})
    await p.waitForFunction(()=>!document.getElementById('ride').hidden,null,{timeout:47000})
    await finger('touchEnd')
    await wait(602)
    assert.equal(await p.textContent('#rideLabel'),'升至西街')
    await picture(p,'M2')
    await act('ride')
    await p.waitForFunction(()=>document.getElementById('ride').disabled)
    await wait(2930);await act('swap');await who('巴鲁')
    await act('map');await act('chartLocate')
    await wait(193);await picture(p,'M3')
    await act('closeMap')
    await p.setViewportSize({width:744,height:360})
    await wait(613);await picture(p,'M4')
    await mobileControls(p)
    await p.waitForFunction(()=>!document.getElementById('ride').disabled,null,{timeout:58000})
    assert.equal(await p.textContent('#rideLabel'),'乘云梯下港')
    const joy=await p.locator('#stick').boundingBox()
    const a={x:joy.x+joy.width*.5,y:joy.y+joy.height*.5,id:1}
    await finger('touchStart',a)
    const b={...a,y:a.y+joy.height*.32}
    await finger('touchMove',b)
    await wait(1081)
    await finger('touchStart',b,{x:534,y:139,id:3})
    await finger('touchMove',b,{x:504,y:141,id:3})
    await wait(478);await finger('touchEnd')
    await picture(p,'M5')
    await act('return')
    assert.deepEqual(await isWalking(),false)
    assert(!await pressed('wind'))
 }else{
    await key('b');await p.waitForFunction(()=>document.querySelector('#listen').getAttribute('aria-pressed')==='true')
    await p.keyboard.down('w');await wait(781)
    await p.keyboard.down('Shift');await wait(875)
    await key('c');await who('巴鲁');await wait(441);await picture(p,'K2')
    await p.keyboard.up('Shift');await p.keyboard.up('w');await wait(548)
    await key('m')
    assert(await p.locator('#atlas').isVisible())
    const text=()=>p.textContent('#mapDistance')
    const distance=await text()
    assert(/\d/.test(distance)&&!distance.endsWith(' 0 米'),distance)
    await key('r');await key('ArrowLeft');await wait(296)
    await picture(p,'K3');await key('0');await key('Escape')
    assert(await isWalking())
    await key('Space');await wait(180)
    assert(await pressed('wind'),'Space must not pause motion')
    await wait(570);await p.keyboard.down('Space');await wait(299)
    await picture(p,'K5');await p.keyboard.up('Space');await wait(711)
    assert(await pressed('wind'))
    await key('h')
    assert(await p.locator('#guide').isVisible())
    await key('h')
    await act('wind');assert(!await pressed('wind'))
    await p.mouse.move(529,389);await p.mouse.down()
    await p.mouse.move(741,284,{steps:13});await p.mouse.up();await p.mouse.wheel(0,-147)
    await key('r');await key('i')
    assert(await p.evaluate(()=>document.body.classList.contains('hidden')))
    await key('i')
    assert(!await p.evaluate(()=>document.body.classList.contains('hidden')))
    const [shot]=await Promise.all([p.waitForEvent('download',{timeout:31500}),act('photo')])
    const png=await sharp(await shot.path()).metadata()
    assert(png.width>=3000&&png.height>=1500&&png.format==='png')
    await shot.delete()
    await p.keyboard.down('a');await wait(343)
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await wait(806)
    await key('m');const one=await text();await key('m');await wait(863)
    await key('m');assert.equal(await text(),one,'Key still down after losing focus')
    await key('Escape');await p.keyboard.up('a')
    await key('Escape')
    assert(!await isWalking())
    assert.equal(await label(),before)
    await key('v');await select(47);await key('p');await joined()
    await who('巴鲁')
    assert(!await pressed('listen'))
    await act('help');await wait(113);await picture(p,'K4')
    await key('Escape');await key('p');assert(!await isWalking())
    await key('v');await select(id)
 }
 assert.equal(await label(),before)
 console.log(touch?'Touch joysticks, boarding, map and orientation OK':'Keyboard, focus, switching, jump, pause, sound, map, clean PNG and return OK')
 await p.close()
}
async function run(){
 const browser=await chrome()
 try{
    const filter=process.argv.slice(2),check=key=>!filter.length||filter.includes(key)
    if(check('motion'))await motion(browser)
    if(check('jump'))await jumping(browser)
    if(check('cliffs'))await cliffs(browser)
    if(check('keys'))await quietKeys(browser)
    if(check('keyboard'))await interactive(browser)
    if(check('touch'))await interactive(browser,true)
    assert.deepEqual(issues,[])
    console.log('Travel OK, no network activity or runtime errors.')
 }finally{await browser.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
