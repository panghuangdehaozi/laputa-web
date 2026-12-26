import {test} from 'node:test'
import assert from 'node:assert/strict'
import {almanac,forecast,skies,period} from '../v3/四时.js'
import {hilltop} from '../v3/水系.js'
import {openAir} from '../v3/雨幕.js'
import {Vector3} from 'three'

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
   const frame=scene.advance(0)
   assert.deepEqual(scene.advance(period),frame)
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
