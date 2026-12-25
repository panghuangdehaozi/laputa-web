import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {gate,world,portal,shrine,inPortal,reach,vault,hall,tree,keel,groundM,
  memorial,crystal,coreLevel,sanctum,chamberPose,deckWidth,rootWalk,machinery,rings,stepAt,route,stations,lengths,axis,visitor,spanAt,distanceToPath} from '../../v3/中轴.js'
import {towers} from '../../v2/庭院.js'
import {anchors} from '../../v2/预留.js'
import {heart,cutaway} from '../../v3/内景/深根.js'
import {chambers} from './中枢.js'
import {rootHall,heroView,roomViews} from '../../v3/内景/根厅.js'
import {wood,stele} from '../../v3/内景/树身.js'
import {grove} from '../../v3/内景/林地.js'
import {hallDoor,shell} from '../../v3/内景/门厅.js'
import {unpack,mesh,v} from '../../v3/内景/造型.js'
import {sample} from './实景.mjs'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
test('South portal seats on the actual V3 sill and exits at the inside of the palace',()=>{
 const door=anchors().getObjectByName(gate.name)
 const anchor=v(...world(route[4]))
 close(door.position.distanceTo(anchor),0)
 assert.ok(gate.height>visitor.keeper&&gate.width>2.8)
 const advance=door.localToWorld(v(0,0,-gate.reserve/10))
 close(advance.distanceTo(v(...world(route[5]))),0)
 close(reach(route[7]),1)
 close(vault([0,0,0]),hall.apex)
 const [u,d]=inPortal(route[7][0],route[7][2])
 close(u,0);close(d,stations.forest-stations.door)
 for(let i=0;i<route.length;i++)close(v(...stepAt(lengths[i])).distanceTo(v(...route[i])),0)
 assert.ok(spanAt(stations.end)>110&&spanAt(stations.forest)<60)
 const crossed=towers.flatMap(([x,z,r],i)=>distanceToPath(x*10,z*10)<r*10?[i+1]:[])
 assert.deepEqual(crossed,[3,4,12])
 close(v(...route.at(-1)).distanceTo(v(...shrine(0,0,memorial.face))),16)
})

test('Inside the black shell, level II is directly beneath the machine, independent of the three ramparts',()=>{
 const group=new T.Group()
 const {pieces}=chambers(group)
 for(const [i,r] of rings.entries()){
   close(world([0,r.floor,0])[1],[0,12.5,23.5][i])
   assert.ok(r.ceiling>r.floor)
 }
 assert.ok(machinery.ceiling<keel.y-9.6)
 assert.ok(coreLevel.ceiling<machinery.floor)
 assert.ok(coreLevel.floor>keel.y-keel.r)
 for(const room of [coreLevel,machinery]){
   assert.ok(Math.hypot(room.r+4,keel.y-room.floor+3)<keel.r-keel.lining)
 }
 assert.ok(pieces.length>0)
 for(const {x,y,z,w,h,d} of pieces){
   assert.ok(y+h/2<machinery.ceiling&&y-h/2>machinery.floor)
   assert.ok(Math.hypot(x,z)+Math.hypot(w,d)/2<machinery.r)
 }
 close(crystal.y,(coreLevel.ceiling+coreLevel.floor)/2)
 close(world([crystal.x,crystal.y,crystal.z])[1],-10)
 close(keel.y-crystal.y,100)
 assert.ok(crystal.y+crystal.h/2<coreLevel.ceiling)
 assert.ok(crystal.y-crystal.h/2>coreLevel.floor)
})

test('A broad root flares smoothly at the shoulder without a ridge or overshoot',async()=>{
 const {batch}=await import('../../v3/内景/造型.js')
 const b=batch({bark:true}),sides=18
 b.tube([[0,3,0],[0,2,0],[0,1,0],[0,0,0]],[.35,1.8,1.92,.2],0x987663,sides,60,1,0,true)
 const p=b.geometry().getAttribute('position')
 const r=i=>Math.hypot(p.getX(i*sides),p.getZ(i*sides))
 for(let i=1;i<60;i++){
    assert.ok(r(i)>.199&&r(i)<1.921)
    assert.ok(Math.abs(r(i-1)-2*r(i)+r(i+1))<.023,'sharp collar at sample '+i)
 }
})

test('Primary roots wrap the stone and reach the lower shell without entering the machine or the stone',()=>{
 const group=new T.Group()
 const {lines,roots,crystal:stone}=heart(group)
 cutaway(group)
 assert.deepEqual(axis,[0,0])
 assert.equal(crystal.x,axis[0]);assert.equal(crystal.z,axis[1])
 close(world([0,tree.top,0])[1],62.5)
 close(keel.y,-groundM)
 group.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(stone.children[0])
 close(box.getCenter(v()).y,crystal.y)
 close(box.getSize(v()).y,crystal.h)
 for(const line of lines){
   assert.ok(line[0][1]>=0&&Math.hypot(line[0][0],line[0][2])<tree.foot)
   assert.ok(line.at(-1)[1]<coreLevel.floor-65)
   for(let i=1;i<line.length;i++)assert.ok(line[i][1]<line[i-1][1],'root reversed along the vertical')
   for(const [x,y,z] of line){
      if(y<keel.y)assert.ok(Math.hypot(x,y-keel.y,z)<keel.r-keel.lining)
      else assert.ok(Math.hypot(x,z)<80,'root entered the dock ring')
   }
 }
 const p=roots.geometry.attributes.position,local=v(),toStone=stone.matrixWorld.clone().invert()
 for(let i=0;i<p.count;i++){
   local.fromBufferAttribute(p,i)
   const {x,y,z}=local
   if(y<keel.y)assert.ok(Math.hypot(x,y-keel.y,z)<keel.r-keel.lining,'outside of shell')
   if(y>=machinery.floor&&y<=machinery.ceiling){
     assert.ok(Math.hypot(x,z)>machinery.r+4,'root intrudes into upper machine drum')
   }
   if(Math.abs(y-crystal.y)>crystal.h/2)continue
   local.applyMatrix4(toStone)
   const gauge=(Math.abs(local.x)+Math.abs(local.z))/crystal.r+Math.abs(local.y)*2/crystal.h
   assert.ok(gauge>1,'root enters the octahedral crystal')
 }
 for(const o of group.children.filter(o=>o.isMesh)){
    o.geometry.computeBoundingSphere()
    assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
 }
})

test('Lower chamber contains a continuous open walkway with a reachable control stone and sightline to the crystal',()=>{
 const lower=new T.Group(),trunk=new T.Group(),source=heart(trunk)
 const hall=rootHall(lower,source)
 hall.show(true)
 lower.updateMatrixWorld(true);trunk.updateMatrixWorld(true)
 const ray=new T.Raycaster()
 const {secondary,branches,plants,path,edges,wall,buttons}=hall
 // Filter large batches to the inspection volume on the landing and bridge.
 function nearWalk(o){
   const pos=o.geometry.attributes.position,ids=o.geometry.index.array,keep=[]
   const ox=o.matrixWorld.elements[12],oy=o.matrixWorld.elements[13]-crystal.y-sanctum.deck
   for(let i=0;i<ids.length;i+=3){
     const a=ids[i],b=ids[i+1],c=ids[i+2]
     if(Math.min(pos.getY(a),pos.getY(b),pos.getY(c))+oy>3.5||Math.max(pos.getY(a),pos.getY(b),pos.getY(c))+oy<.02||
       Math.min(pos.getX(a),pos.getX(b),pos.getX(c))+ox>1.9||Math.max(pos.getX(a),pos.getX(b),pos.getX(c))+ox< -3.3||
       Math.max(pos.getZ(a),pos.getZ(b),pos.getZ(c))<sanctum.end-1)continue
     keep.push(a,b,c)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',pos);g.setIndex(keep)
   const obj=new T.Mesh(g,o.material)
   obj.name=o.name;obj.matrixWorld.copy(o.matrixWorld)
   return obj
 }
 const hard=[source.roots,secondary,branches,edges,wall,...buttons]
 const barriers=hard.map(nearWalk)
 for(let s=0;s<=rootWalk;s+=.25){
   const [at]=chamberPose(s)
   for(const d of [-.85,0,.85]){
     const p=v(...at);p.x+=d
     ray.set(p,v(0,-1,0));ray.far=2
     const floor=ray.intersectObject(path)[0]
     assert.ok(floor,'missing deck at '+s+' m')
     assert.ok(Math.abs(floor.distance-visitor.eye)<.012,'high step or gap at '+s)
     ray.set(p.add(v(0,.055-visitor.eye,0)),v(0,1,0));ray.far=3.3
     const obstacle=ray.intersectObjects(barriers,false)[0]
     assert.ok(!obstacle,(obstacle?.object.name||'')+' at '+s+' m / '+d)
   }
 }
 const facet=source.crystal.children[0]
 for(const view of [heroView,roomViews[0],roomViews[2],['','','',...chamberPose(rootWalk)]]){
    const p=v(...view[3]),q=v(crystal.x,crystal.y,crystal.z)
    ray.set(p,q.clone().sub(p).normalize());ray.far=p.distanceTo(q)
    const hit=ray.intersectObjects([...hard,facet],false)[0]
    assert.equal(hit?.object===facet,true,view[0]+' blocked by '+hit?.object.name)
 }
 const p=v(...heroView[3]),slab=sanctum.console
 const q=v(slab.x,crystal.y+sanctum.deck+slab.height*.5,slab.z)
 ray.set(p,q.clone().sub(p).normalize());ray.far=p.distanceTo(q)
 assert.ok(buttons.includes(ray.intersectObjects(hard,false)[0]?.object))
 assert.equal(ray.intersectObjects(plants,false).length,0,'the high grass covers the switch')
 const inv=source.crystal.matrixWorld.clone().invert()
 for(const root of [branches,secondary]){
   const attr=root.geometry.attributes.position
   for(let i=0;i<attr.count;i++){
     p.fromBufferAttribute(attr,i).applyMatrix4(root.matrixWorld).applyMatrix4(inv)
     assert.ok((Math.abs(p.x)+Math.abs(p.z))/crystal.r+2*Math.abs(p.y)/crystal.h>1,root.name+' inside the crystal')
   }
 }
 // At eye height the front shoulder and the tip should be veiled from
 // more than one direction, with gaps still revealing the inner light.
 const eye=v(...heroView[3])
 let behind=0,open=0
 for(let y=-14;y<=14;y+=2)for(let x=-10;x<=10;x+=2){
   const to=v(crystal.x+x,crystal.y+y,crystal.z)
   ray.set(eye,to.sub(eye).normalize());ray.far=80
   const hit=ray.intersectObject(facet)[0]
   if(!hit)continue
   ray.far=hit.distance
   if(ray.intersectObject(branches).length)behind++
   else open++
 }
 assert.ok(behind>10&&open>10,'lost the gaps between interlaced branches')
 const m=new T.Matrix4()
 let highLeft=0,highRight=0
 for(const o of plants){
   o.geometry.computeBoundingBox()
   assert.ok(o.isInstancedMesh)
   for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,m)
     const {x,y,z}=p.setFromMatrixPosition(m)
     assert.ok(Math.abs(x)<deckWidth(z)&&Math.abs(y-sanctum.deck)<.05,'unsupported grass')
     // The side aisle curves from the last wide flags to the lectern.
     // A low boot-height fringe can survive along either worn edge.
     if(z>slab.z&&z<44){
        const dz=z-slab.z
        const centre=slab.x-dz*(.402+.024*dz)
        if(Math.abs(x-centre)<.81)assert.ok(o.geometry.boundingBox.max.y*m.elements[5]<.21,'grass across the approach '+[x,z])
     }
     if(z<53&&y+o.geometry.boundingBox.max.y*m.elements[5]>sanctum.deck+visitor.eye){
        if(x<0)highLeft++
        else highRight++
     }
   }
 }
 assert.ok(highLeft>25&&highRight>25,'missing tall growth at the root collar')
 hall.show(false)
 assert.ok(!lower.visible&&source.roots.material!==hall.kit.wood)
})

test('Bridge treads, passage, meadow and standing spot form a continuous full-size sightline',async()=>{
 const all=new T.Group(),[bank,robot,sheeta,pazu]=await Promise.all(sample().map(unpack))
 for(const [g,ref] of [[robot,3.38],[sheeta,1.4],[pazu,1.45]]){
   assert.ok(Math.abs(g.boundingBox.max.y-ref)<.04)
 }
 mesh(all,bank,new T.MeshBasicMaterial({side:T.DoubleSide}))
 hallDoor(all);shell(all);grove(all)
 const trunk=wood(all);const tablet=stele(all,{trunk})
 all.updateMatrixWorld(true)
 const ray=new T.Raycaster(),down=v(0,-1,0),prev=[]
 // Restrict each static batch to the triangles that could meet a walker.
 const colliders=[]
 for(const o of all.children){
   if(!o.isMesh||o.userData.soft)continue
   const p=o.geometry.attributes.position,indices=o.geometry.index.array
   const keep=[]
   for(let i=0;i<indices.length;i+=3){
     const a=indices[i],b=indices[i+1],c=indices[i+2]
     if(Math.min(p.getY(a),p.getY(b),p.getY(c))>4.6||Math.max(p.getY(a),p.getY(b),p.getY(c))<-.3)continue
     if(Math.max(p.getX(a),p.getX(b),p.getX(c))< -74||Math.min(p.getX(a),p.getX(b),p.getX(c))> -15||
        Math.max(p.getZ(a),p.getZ(b),p.getZ(c))<66)continue
     keep.push(a,b,c)
   }
   if(keep.length){
     const g=new T.BufferGeometry()
     g.setAttribute('position',p);g.setIndex(keep)
     colliders.push(new T.Mesh(g,o.material))
   }
 }
 for(let i=0;i<=Math.ceil(stations.end*4);i++){
    const s=i/4,[x,,z]=stepAt(s)
    const candidates=colliders
    ray.set(v(x,1.45,z),down);ray.far=1.65
    const p=ray.intersectObjects(candidates,false)[0]
    assert.ok(p,'floor ends at '+s)
    const height=p.point.y
    assert.ok(height>-.095,'missing ground at '+s+' m')
    if(i)assert.ok(Math.abs(height-prev[i-1])<.33,'high step at '+s+' m, '+prev[i-1]+' to '+height)
    prev.push(height)
    if(i%2===0){
      const [a,,b]=stepAt(s+.52)
      if(a===x&&b===z)continue
      const dir=v(a-x,0,b-z).normalize()
      for(const side of [-.72,0,.72]){
         for(const h of [.56,1.45,3.44]){
            ray.set(v(x+side*dir.z,h+height,z-side*dir.x),dir);ray.far=.53
            assert.ok(!ray.intersectObjects(candidates,false).length,'obstacle at '+s+' m / '+side+' m / '+h+' m')
         }
      }
    }
 }
 // The stone must read in the glade rather than disappear behind the wood.
 for(const origin of [shrine(0,visitor.eye,memorial.stop),shrine(-22,2.12,93)]){
   for(const h of [2.5,7,9.5]){
     const p=v(...origin),target=v(...shrine(0,h,memorial.face))
     ray.set(p,target.sub(p).normalize());ray.far=72
     assert.equal(ray.intersectObjects([trunk,tablet],false)[0]?.object===tablet,true,'obscured memorial at '+h)
   }
 }
})
