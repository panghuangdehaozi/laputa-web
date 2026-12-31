import {test} from 'node:test'
import assert from 'node:assert/strict'
import {almanac,forecast,skies,period} from '../v3/四时.js'
import {hilltop} from '../v3/水系.js'
import {openAir} from '../v3/雨幕.js'
import {Vector3,Group,Triangle,Raycaster,PerspectiveCamera,OrthographicCamera} from 'three'
import {veil} from '../v2/近云.js'
import {workshop} from '../v2/造型.js'
import {fortress} from '../v2/城体.js'
import {signals} from '../v2/门灯.js'
import {wickSites,windows} from '../v3/灯盏.js'
import {scout} from '../v3/塔畔.js'
import {squirrel,bound,stride} from '../v3/狐松鼠.js'
import {visitors} from '../v2/飞羽.js'
import {padU,padV} from '../v3/水系.js'

test('Near clouds can reuse a still camera but must relight immediately after a sky change',()=>{
 const eye=new OrthographicCamera(-90,90,52,-52,.1,900)
 eye.position.set(48,-11,81)
 eye.lookAt(0,17,0)
 const env={uSun:{value:new Vector3(.62,.77,.12)},uHour:{value:1}}
 const samples=[]
 const gl={setRenderTarget(){},render(scene){
    samples.push(scene.children[0].material.uniforms.night.value)
 }}
 const bank=veil(gl,env,{weather:{tufts:null}},false)
 const state={span:104,el:-13.72,sun:95,mistAz:31,mistHeight:-9,moveX:0,moveY:0,time:9.7}
 const paint=()=>bank.draw(eye,state,600,320,false)
 assert(paint()>.9)
 paint()
 assert.deepEqual(samples,[1],'steady frames must reuse the plate')
 env.uHour.value=0
 paint()
 assert.deepEqual(samples,[1,0],'the daylight frame still carries peach clouds')
 env.uSun.value.set(-.4,.4,.6)
 paint()
 assert.equal(samples.length,3,'wrong key light after changing time of day')
 state.time+=.083
 paint()
 assert.equal(samples.length,4)
})

test('five pairs of waylights grip real jambs, with a single point for each mounted lens',()=>{
   const W=workshop()
   for(const _ of fortress(W)){}
   const {children}=W.finish()
   const lamps=children.filter(m=>m.userData.source==='waylights')
   const masonry=children.filter(m=>m.userData.source!=='waylights')
   assert.equal(signals.length,10)
   const {wax,positions}=wickSites({children:lamps.concat(lamps)})
   assert.deepEqual(wax.slice().sort(),[2,2,2,2,2,2,2,2,3,3])
   assert.deepEqual(wickSites({children:lamps.filter(m=>m.userData.surface==='patina')}).wax,[])
   for(const {light,at,reach,blue} of signals){
      const i=wax.findIndex((_,j)=>new Vector3().fromArray(positions,j*3).distanceTo(light)<1e-4)
      assert.equal(wax[i],blue?3:2)
      const back=at(0,0,0).sub(light).normalize()
      for(const y of [-.354,-.176,.109]){
         const [hit]=new Raycaster(at(0,y,reach+.28),back,0,2).intersectObjects(masonry,false)
         assert.ok(hit,'missing jamb behind lamp')
         const height=reach+.28-hit.distance
         assert.ok(height>-.09&&height<.154,'support buried or disconnected')
      }
   }
})

test('night windows read the live foreground cloud pass even when it starts idle',()=>{
   const layer=new Group(),cam=new PerspectiveCamera()
   const u={front:{value:null},cloudFront:{value:0},depthBuf:{value:null}}
   const env={uSeason:{value:{x:1}},uHour:{value:0}}
   const refresh=windows(new Group(),layer,u,env)
   refresh(cam,true)
   const [halo]=layer.children
   const uniforms=halo.material.uniforms
   u.front.value={texture:'crossing'}
   u.cloudFront.value=.94
   refresh(cam,true)
   assert.equal(uniforms.front.value,u.front.value)
   assert.equal(uniforms.cloudFront.value,.94)
   assert.equal(uniforms.depthBuf,u.depthBuf)
   assert.equal(layer.children.length,1)
   refresh(cam,false)
   assert.equal(halo.visible,false)
})

test('one complete visit moves from clear air through showers, sunbreak, sunset, stars and dawn',()=>{
   let prev=forecast('flow')
   assert.deepEqual(prev,forecast('sun'))
   for(let frame=1;frame<=period*10;frame++){
      const sky=forecast('flow',frame/10)
      for(const [channel,value] of Object.entries(sky)){
         assert.ok(value>=0&&value<=1)
         assert.ok(Math.abs(value-prev[channel])<.019)
      }
      if(sky.rain>.12)assert.ok(sky.cloud>.15)
      if(sky.arc>.1)assert.ok(sky.wet>.21)
      prev=sky
   }
   assert.deepEqual(prev,forecast('sun'))
   assert.ok(forecast('flow',86).rain>.85)
   assert.equal(forecast('flow',126).arc,1)
   assert.equal(forecast('flow',216).hour,1)
   assert.equal(forecast('flow',273).night,1)
})

test('repeated sky changes start from the displayed colour, quiet visitors can skip the transition',()=>{
   const scene=almanac()
   scene.advance(67)
   for(const [name] of skies.slice(1)){
      const before={...scene.value}
      scene.choose(name)
      assert.deepEqual(scene.advance(0),before)
      scene.advance(.626)
   }
   const after={...scene.value}
   scene.choose('unknown')
   assert.equal(scene.mode,'sun')
   assert.deepEqual(scene.advance(0),after)
   scene.advance(2)
   assert.deepEqual(scene.value,forecast('sun'))
   scene.choose('night')
   assert.deepEqual(scene.advance(0,true),forecast('night'))
   scene.choose('flow')
   assert.ok(scene.advance(2).rain>.85)
   const frame={...scene.advance(0)}
   const next=scene.advance(period)
   for(const k in frame)assert.ok(Math.abs(frame[k]-next[k])<1e-12)
})

test('mist stops under the tower, vaults and interior ceilings but can fall on the open grass',()=>{
   const [x,z]=hilltop()
   const p=new Vector3(x,32.56,z)
   assert.equal(openAir(p),true)
   assert.equal(openAir(p,{room:'grove'}),false)
   assert.equal(openAir(p,{sight:()=>.62}),false)
   assert.equal(openAir(p,{sight:(a,b)=>a.distanceTo(b)}),true)
   p.y=32.08
   assert.equal(openAir(p),false)
   assert.equal(openAir(p.set(0,-1,0)),false)
   assert.equal(openAir(p.set(0,2,-29)),false)
})

test('the wind rose scout listens, bounds away from either visitor and stays off the pad',()=>{
   const [x,z]=hilltop(padU,padV)
   const scout1=scout(),start=scout1.at.clone()
   const cliff=start.clone().add(new Vector3(0,0,2))
   const close={at:start.clone().add(new Vector3(.01,0,.005))}
   const prev=new Vector3()
   let pause=0,moving=0,top=0
   for(let i=0;i<60*64;i++){
      prev.copy(scout1.at)
      const f=scout1.advance(1/60,{at:cliff},i>=125&&i<=181?close:null,null,{rain:i>3300?.93:0})
      if(i<=125)assert.ok(start.distanceTo(scout1.at)<.003)
      if(i===211)assert.ok(start.distanceTo(scout1.at)>.28)
      if(f.run<.08)pause++
      if(f.run>.76)moving++
      top=Math.max(top,Math.abs(f.look))
      assert.ok(scout1.at.distanceTo(prev)<.009)
      assert.ok(Math.hypot(scout1.at.x-x,scout1.at.z-z)>.447)
   }
   assert.ok(pause>820&&moving>180&&top>.32)
})

test('the scout pauses on three feet once for an approaching visitor, in either direction',()=>{
   for(const hz of [30,60,120])for(const side of [-1,1]){
      const s=scout(),pet=squirrel(new Group()),pads=pet.shadow.material.uniforms.pads.value
      const yaw=s.yaw+.47*side,at=s.at.clone()
      const approach=d=>at.copy(s.at).addScaledVector(new Vector3(Math.sin(yaw),0,Math.cos(yaw)),d)
      const visitor={at}
      let lifts=0,up=false
      for(let i=0;i<hz*3.5;i++){
         const t=i/hz
         approach(t<1.3?.26:t<1.45?.51:t<1.91?.41:t<2.1?.64:.25)
         const f=s.advance(1/hz,side<0?visitor:null,side>0?visitor:null)
         pet.pose(f)
         if(Math.abs(f.curious)>.94){
            if(!up)lifts++
            if(lifts===1)assert.equal(Math.sign(f.curious),side)
            assert.equal(pads[f.curious>0?8:2],0)
            assert.ok(pads[f.curious>0?2:8]>.78&&pads[5]>.9&&pads[11]>.9)
            assert.equal(f.groom,0)
            up=true
         }else up=false
      }
      assert.equal(lifts,2)
      const wet=scout()
      for(let i=0;i<hz*2;i++){
         const f=wet.advance(1/hz,visitor,null,null,{rain:i<hz*1.2?.84:.15})
         assert.equal(f.curious,0)
      }
   }
})

test('both travellers can wake the tower scout without it creeping along the path asleep',()=>{
   for(const second of [false,true]){
      const s=scout(),origin=s.at.clone(),night=forecast('night')
      const near={at:origin.clone().add(new Vector3(.21,0,.04))}
      const far={at:origin.clone().add(new Vector3(0,0,1.4))}
      for(let i=0;i<600;i++)s.advance(1/60,far,null,null,night)
      assert.ok(s.pose.nap>.98&&s.pose.run===0)
      assert.ok(s.at.distanceTo(origin)<.004)
      for(let i=0;i<40;i++)s.advance(1/60,second?far:near,second?near:null,null,night)
      assert.ok(s.pose.nap<.03&&s.pose.run===0)
      assert.ok(s.at.distanceTo(origin)<.004)
   }
})

test('a downpour causes one shake on dry ground and a visitor can interrupt it',()=>{
   for(const fps of [30,60,120]){
      const rain=forecast('rain'),arc=forecast('arc'),s=scout()
      const step=weather=>s.advance(1/fps,null,null,null,weather)
      let events=0,seconds=0,prev=-1
      for(let i=0;i<fps*20;i++){
         const p=step(i<fps*1.3?rain:arc)
         if(p.dry>=0){
            assert.ok(i>=fps*1.3&&p.run<.08&&(p.dry>=.78||!p.groom),'shake overlapped running or washing')
            if(prev<0)events++
            seconds+=1/fps
         }
         prev=p.dry
      }
      assert.ok(events===1&&seconds>1.15&&seconds<1.24)
      const damp=scout()
      for(let i=0;i<fps*1.8;i++)damp.advance(1/fps,null,null,null,i<fps*1.3?rain:arc)
      assert.ok(damp.pose.dry>0)
      const close={at:damp.at.clone().add(new Vector3(.06,0,0))}
      assert.ok(damp.advance(1/fps,null,close,null,arc).dry<0)
   }
})

test('a wet upright scout plants its front feet before whipping the ears and flinging drops',()=>{
   for(const fps of [30,60,120]){
      const s=scout(),pet=squirrel(new Group()),clock=almanac('rain')
      const guest={at:s.at.clone().add(new Vector3(-.24,0,.103))}
      const spine=pet.rig.children[0],paws=[1,3].map(i=>spine.children[i].children[0].children[0])
      const height=new Vector3(),last=[0,0]
      let lowering=0,braced=0
      for(let i=0;i<4*fps;i++){
         if(i===Math.round(1.1*fps))clock.choose('arc')
         clock.advance(1/fps)
         const pose=s.advance(1/fps,guest,null,null,clock.value)
         pet.pose(pose)
         for(const [j,paw] of paws.entries()){
            const y=height.setFromMatrixPosition(paw.matrixWorld).y
            if(pose.dry>=0&&pose.dry<.45){
               if(!pose.dry)assert.ok(y>.105,'start upright')
               assert.ok((last[j]-y)*fps<1.2,'snapped down onto a forefoot')
               if(!j&&y>.016&&y<.128)lowering+=1/fps
               if(pose.dry>.23){
                  assert.ok(y<.004,'forepaw floated during the shake')
                  if(!j)braced+=1/fps
               }
            }
            last[j]=y
         }
      }
      assert.ok(lowering>.123&&braced>.16,'missing the descent or the brace')
   }
})

test('a sleeping scout wraps its brush beside the muzzle and wakes eyes first',()=>{
   for(const fps of [30,60,120]){
      const s=scout(),pet=squirrel(new Group(),false,1.04)
      const bones=pet.mesh.material.uniforms.bones.value
      const near={at:s.at.clone().add(new Vector3(.21,0,.04))}
      const night=forecast('night'),tip=new Vector3(),last=new Vector3()
      let awake=false,unfurled=false
      for(let i=0;i<fps*8;i++){
         const guest=i<fps*7?null:near
         pet.pose(s.advance(1/fps,guest,null,null,night))
         tip.setFromMatrixPosition(bones.at(-1))
         const blink=pet.mesh.material.uniforms.expression.value.x
         if(i===fps*7-1){
            const cheek=new Vector3().setFromMatrixPosition(bones[1])
            assert.ok(blink>.97&&tip.x<cheek.x&&tip.distanceTo(cheek)<.16,'the tail must rest alongside the face')
         }
         if(guest){
            assert.ok(tip.distanceTo(last)*fps<3.6,'brush snapped open')
            if(blink<.32&&tip.y<.16)awake=true
            if(awake&&tip.y>.32)unfurled=true
         }
         last.copy(tip)
      }
      assert.ok(awake&&unfurled)
   }
})

test('front paws catch the bound before the hocks, hold the ground and lift to the muzzle',()=>{
   const fox=squirrel(new Group())
   const spine=fox.rig.children[0]
   const paws=spine.children.slice(1,5).map(arm=>arm.children[0].children[0])
   const pads=fox.shadow.material.uniforms.pads.value
   const pos=new Vector3(),last=[null,null,null,null],first=[]
   for(let i=0;i<=240;i++){
      const tread=i/240,air=bound(tread,1)
      fox.pose({time:tread/3,tread,air,run:1,turn:.57})
      for(const [j,paw] of paws.entries()){
         pos.setFromMatrixPosition(paw.matrixWorld)
         assert.ok(pos.y>.001&&Math.abs(pos.x-pads[3*j])<1e-5)
         assert.ok(Math.abs(pos.z+.018-pads[3*j+1])<1e-5)
         if(air>.85)assert.ok(pads[3*j+2]<.55)
         if(pads[3*j+2]>.955){
            const z=tread*stride+pos.z
            first[j]??=tread
            if(last[j]!=null)assert.ok(Math.abs(z-last[j])<.0001,'a planted toe slid')
            last[j]=z
         }else last[j]=null
      }
   }
   assert.ok(Math.max(first[0],first[2])<Math.min(first[1],first[3]))
   fox.pose({time:1.71,groom:1})
   const muzzle=spine.children[0].children[0].getWorldPosition(new Vector3())
   for(let j=0;j<4;j++){
      pos.setFromMatrixPosition(paws[j].matrixWorld)
      if(j%2===0)assert.ok(pos.distanceTo(muzzle)<.09&&pads[3*j+2]===0)
      else assert.ok(pos.y<.003)
   }
})

test('the forelegs come round the bib and brush alternate cheeks in a sustained wash',()=>{
   const animal=squirrel(new Group())
   const chest=animal.rig.children[0],head=chest.children[0]
   const elbows=[1,3].map(i=>chest.children[i].children[0])
   const paws=elbows.map(o=>o.children[0])
   const up=new Set(),foot=new Vector3(),joint=new Vector3()
   const {attributes:{position,fur},index}=animal.mesh.geometry,cheeks=[]
   const pad=new Vector3(),closest=new Vector3()
   for(let i=0;i<index.count;i+=3){
      if(fur.getW(index.getX(i))!==1)continue
      const tri=new Triangle().setFromAttributeAndIndices(position,index.getX(i),index.getX(i+1),index.getX(i+2))
      if(Math.max(tri.a.z,tri.b.z,tri.c.z)>.055)cheeks.push(tri)
   }
   for(let k=0;k<=120;k++){
      animal.pose({time:k/60,groom:1,look:.73})
      const points=paws.map((paw,i)=>{
         const side=i?1:-1
         joint.setFromMatrixPosition(elbows[i].matrixWorld)
         assert.ok(joint.x*side>.065,'elbow folded through the chest')
         foot.setFromMatrixPosition(paw.matrixWorld)
         head.worldToLocal(foot)
         assert.ok(foot.x*side>.011&&foot.z>.061,'paw crossed behind muzzle')
         head.worldToLocal(paw.localToWorld(pad.set(0,.023,.022)))
         assert.ok(cheeks.some(face=>face.closestPointToPoint(pad,closest).distanceTo(pad)<.0025),'pad missed the visible cheek')
         return foot.y
      })
      if(Math.abs(points[0]-points[1])>.019)up.add(points[0]>points[1]?0:1)
   }
   assert.equal(up.size,2)
})

test('one instanced flock alternates strokes and glides independently and repeats at a fixed time',()=>{
   const update=visitors(new Group(),{uHour:{value:0}})
   const mesh=update.group.children[0],g=mesh.geometry
   const data=g.attributes.flight.array
   assert.ok(g.isInstancedBufferGeometry&&g.instanceCount>20)
   assert.ok(g.attributes.position.array.every(Number.isFinite))
   assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
   let coasting=0,flapping=0,mixed=0
   const step=t=>update(t,{}, {span:28})
   step(0)
   const initial=data.slice()
   for(let frame=0;frame<60*10;frame++){
      step(frame/60)
      if(Math.abs(data[3])<1e-6&&Math.abs(data[2])<.08)coasting++
      if(Math.abs(data[3])>.77)flapping++
      if(Math.abs(data[3])<1e-6&&Math.abs(data[7])>.41)mixed++
      assert.ok(data.every(Number.isFinite))
   }
   assert.ok(coasting>30&&flapping>30&&mixed>3)
   step(0)
   assert.deepEqual(data,initial)
})

test('the two scales share one coat, not their poses, with a finite matrix for every joint',()=>{
   const group=new Group()
   const small=squirrel(group),other=squirrel(group,true,1.01,3.9)
   assert.equal(small.mesh.geometry,other.mesh.geometry)
   const kin=small.mesh.material.uniforms.bones.value
   assert.notEqual(kin[0],other.mesh.material.uniforms.bones.value[0])
   assert.ok(small.mesh.material.vertexShader.includes('bones['+kin.length+']'))
   const attr=small.mesh.geometry.attributes
   const set=new Set(attr.joint.array)
   assert.equal(set.size,kin.length)
   assert.ok(Array.from(set).every(i=>kin[i]))
   const p=new Vector3(),end=new Vector3()
   const last=kin.at(-1)
   p.setFromMatrixPosition(last)
   for(let i=0;i<=140;i++){
      const t=i/140
      small.pose({time:t*2.41,tread:3*t,run:t,listen:1-t,look:.662* Math.sin(t*2),turn:t-.5})
      assert.ok(kin.every(m=>m.elements.every(Number.isFinite)))
      if(i>0)assert.ok(end.distanceTo(new Vector3().setFromMatrixPosition(last))<.091)
      end.setFromMatrixPosition(last)
   }
   assert.ok(p.distanceTo(end)>.13)
})
