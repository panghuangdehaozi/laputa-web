// Offline exercise for the shipped single-file scene. Run node 试走.cjs.
// No browser profile or network endpoint is needed. Give just "motion",
// "jump", "keyboard" or "touch" as an argument to run a single part.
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
         if(f.distance<.224)data.snags.push([id,who,'lens',f.distance])
         if([9,11,22,29,33,34,36,38,41,46,47,50,55,57,59].includes(id))scene.draw(f,592,333,false)
         for(let j=0;j<34;j++)pose(w,{y:1,run:j>18})
         for(let j=0;j<19;j++)pose(w,{x:who?1:-1,rotate:.32})
         if(w.distance<.09)data.snags.push([id,who,'start',w.distance])
         data.starts++
      }
   }
   for(let who of [false,true]){
      const w=await R.enter(who,9)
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
         if(i===96||i===159){
            const last=w.at.clone()
            R.change(await R.load(!w.boy))
            check(last.distanceTo(w.at)<1e-7,'Jump while switching')
            data.switches++
         }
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
      const w=await R.enter(id===47,id)
      const old=R.ground.berth
      for(let j=0;j<1036&&!R.aboard;j++)pose(w,{y:1,run:true})
      for(let j=0;j<42;j++)pose(w)
      check(R.aboard,'Could not board '+id)
      const done=await R.ride(mode!=='quiet'),start=R.facing
      check(done&&!await R.ride(),'Call lock')
      let crossed=0,manual=0,steep=0,peak=0,prev=start
      for(let i=0;i<1150;i++){
         if(i===476){R.change(await R.load(!w.boy));data.switches++}
         if(i===301&&mode==='drag'){
            R.orbit(.327,-.021)
            manual=R.facing
         }
         const f=pose(w,{})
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
      const w=await R.enter(who,i)
      check(R.seat&&await R.ride(),'No seat '+i)
      for(let j=0;j<469;j++)pose(w)
      check(w.rest?.wait>.37&&w.poseAt&&w.measure.y<.55,'Failed to sit '+i)
      let prior=frame(w),start=w.at.clone()
      for(let j=0;j<240;j++){
         R.orbit(Math.PI/120,0)
         if(j===134){R.change(await R.load(!w.boy));data.switches++}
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
    await p.waitForFunction(()=>!document.getElementById('ride').disabled,null,{timeout:58000})
    assert.equal(await p.textContent('#rideLabel'),'下到港口')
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
    await key('l')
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
    await key('l');const one=await text();await key('l');await wait(863)
    await key('l');assert.equal(await text(),one,'Key still down after losing focus')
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
     if(check('keyboard'))await interactive(browser)
    if(check('touch'))await interactive(browser,true)
    assert.deepEqual(issues,[])
    console.log('Travel OK, no network activity or runtime errors.')
 }finally{await browser.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
