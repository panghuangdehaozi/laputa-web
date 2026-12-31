import * as T from 'three'
import {batch,mesh,sin,cos,PI} from './造型.js'
import {longStair,stoneEngine,wheelRoom} from './机房.js'
import {treasury,mint,facets,rings,silkMask} from './宝库.js'
import {miniature,windGlobe} from './浮城仪.js'
import {rng} from '../../v2/造型.js'
import {glints,sparks} from './浮尘.js'
import {lampKit} from './铜灯.js'
import {revive} from './转运.js'
import {crystal,groundM,unitM} from '../中轴.js'
import {dock,engine,deck,spoke,spiral,descent,rim} from './地脉.js'

const sides=[-1,1]
// The storage batches follow the route, but some bound an entire arc.
// Intersect the view with the passages between floors, in metres. Only
// cull a neighbouring room when the eye is well clear of its door. Keep
// the collision batches, the seaward facade and its lights independent.
const portal=(z,w,y,h)=>new T.Box3(new T.Vector3(-w,crystal.y+y-4,z-5),new T.Vector3(w,crystal.y+y+h,z+5))
const galleryDoor=portal(descent.z,12,dock,27)
const engineDoor=portal(descent.end,10,engine,22)
const returnDoor=portal(108,9,deck,20)
const drumDoor=portal(104,10,engine,22)
const aperture=new T.Frustum(),projection=new T.Matrix4()
export function palaceView(room,cam){
 const hidden=room.concealed??=[]
 if(!cam){
    for(const item of hidden)item.visible=true
    hidden.length=0
    return
 }
 function hide(o){
    if(o.visible){o.visible=false;hidden.push(o)}
 }
 const {z}=cam.position,y=cam.position.y-crystal.y
 aperture.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 const gallery=z<descent.z+8||z<0&&y>engine-2&&aperture.intersectsBox(galleryDoor)
 const lower=y<engine-2&&(z<114||aperture.intersectsBox(returnDoor))
 if(!lower){hide(room.base);hide(room.hall)}
 const above=y>engine-3||z>96
 const stairs=above&&(z<descent.end+8||aperture.intersectsBox(engineDoor))
 const drum=above&&(z>descent.end-8||aperture.intersectsBox(engineDoor))
 const wheel=z>95||aperture.intersectsBox(y>engine-3?drumDoor:returnDoor)
 for(const {item,name,wall} of room.courses){
    if(wall===2)continue
    const see=name.startsWith('港内回廊')?gallery:name.startsWith('沉降长阶')?stairs:name.startsWith('机房')?drum:wheel
    if(!see)hide(item)
 }
 if(!gallery)hide(room.sunDust)
 if(!drum)hide(room.blueDust)
}
const path=0x8b8b77,limestone=0x766c5a,iron=0x303b42,bronze=0x8c7650
const slab=(b,x,y,z,w,h,d,c,a=0)=>b.box([x,y-h/2,z],[w,h,d],c,a)
function arc(b,a,r,y,w,h,d,c,side=1){
 b.box([side*r*sin(a),y-h/2,-r*cos(a)],[w,h,d],c,-side*a)
}
function gallery(b){
 // Seven bays have the same 12 degree pitch as the actual outside
 // arches. End stops are behind their stone returns, never in the mouths.
 const step=spoke/12
 for(let i=-42;i<42;i++){
    const a=(i+.5)*step
    arc(b,a,283,dock-.027,5.37,2.37,35,path)
    arc(b,a,283,dock+52,5.38,3,37,iron)
    if(Math.abs(i+.5)>9)arc(b,a,265.7,dock+51,5.14,51.8,2.3,limestone)
    if(Math.abs((Math.abs(i+.5)+6)%12-6)>3)arc(b,a,299.37,dock+51,5.44,52,1.24,iron)
 }
 for(const s of sides){
    arc(b,spoke*3.5,282.49,dock+51,2.5,52,37.4,iron,s)
    slab(b,s*42.6,dock+49,-231.63,1.87,50,75.5,limestone)
    slab(b,s*25.12,dock+49,-200,34.77,50,3,iron)
 }
 slab(b,0,dock,-231.64,84,3.2,75.36,path)
 slab(b,0,dock+50,-231.64,86.71,2.6,75.36,iron)
 slab(b,0,dock+49,-200,18,28,3,iron)
 // Bridge the last five metres between the high arch and the sloping
 // stair roof. The top of the first rib must meet opaque stone.
 slab(b,0,dock+22,-196.5,16.53,3.79,7.4,iron)
}
function greatStairs(b){
 const {z,end,n,half}=descent
 const length=(end-z)/n,high=(dock-engine)/n
 for(let i=0;i<n;i++){
   const y=dock-(i+1)*high,c=z+(i+.5)*length
   slab(b,0,y,c,half*2,.86,length+.003,i%10?0x6d7973:0x9c946b)
 }
 const angle=Math.atan((dock-engine)/(end-z))
 const lengthM=Math.hypot(end-z,dock-engine)+1
 const h=(engine+dock)*.5,k=(end+z)*.5
 for(const s of sides){
   slab(b,s*(half+.55),dock+19,k+2,1.36,dock-engine+22,end-z+9,iron)
   slab(b,s*half,dock+20,z-2,1,21,5.8,iron)
 }
 b.emit(new T.BoxGeometry(16,1.59,lengthM).rotateX(angle).translate(0,h+19.07,k),iron)
}
function machine(b){
 // The 96 m drum on the first level sits directly above the stone.
 // Both aligned chancels have a lintel, a real opening and a level sill.
 slab(b,0,engine,-50.5,14.4,1.18,11.06,iron)
 slab(b,0,engine,75.74,13,1.73,62.5,iron)
 for(const s of sides){
    slab(b,7.2*s,engine+14.7,-51,1.32,15.1,12.1,iron)
    slab(b,6.52*s,engine+17,74.43,1.03,17.5,59.6,iron)
 }
 slab(b,0,engine+15.4,-52,16,2,12,iron)
 slab(b,0,engine+17.4,74,14,1.78,60,iron)
 b.beam([0,engine-1.19,0],[0,engine,0],47.48,iron,47.48,72)
 b.beam([0,engine+44,0],[0,engine+45,0],49,iron,49,72)
 for(let j=0;j<64;j++){
    const a=(j+.5)*PI/32
    const h=Math.abs(sin(a))<.172?29:46
    arc(b,a,47.36,engine+45,4.93,h,1.52,j%3?0x485157:0x3a4349)
 }
}
function well(b){
 const {z,r,half,n,a}=spiral
 const turn=(PI-2*a)/n,span=turn*(r+half)+.006,high=(engine-deck)/n
 const radial=(s,m,d,y,w,h,l,c)=>slab(b,s*d*sin(m),y,z-d*cos(m),w,h,l,c,-s*m)
 slab(b,0,engine,z-r,11.72,2.36,11.8,iron)
 slab(b,0,deck,z+r,11.72,2.36,12.8,iron)
 slab(b,0,deck,146.5,11.83,1.89,78,iron)
 for(const s of sides){
    // The landing ends on the radial joint of the very first riser.
    // A rectangular overlap hides several steps and launches a runner.
    for(let k=0;k<16;k++){
       const t=a-turn*(k+.5)
       radial(s,t,r,engine,span,2.3,2*half,iron)
       radial(s,PI-t,r,deck,span,2.3,2*half,iron)
    }
    for(let i=0;i<n;i++){
       const t=a+turn*(i+.5),y=engine-(1+i)*high
       radial(s,t,r,y,span,2.3,2*half,i%9?0x697878:bronze)
       for(const k of sides)radial(s,t,r+k*(half-.36),y+1.29,span,3.77,.78,iron)
    }
    for(const y of [engine+1.37,deck+1.37]){
       const top=y>0
       slab(b,0,y,z+(top?-r+5:r+5.61),15,1.51,1,bronze)
       slab(b,s*7.3,y,z+(top?-r-5.34:r-5.44),3.2,1.56,1,iron)
    }
    slab(b,s*5.54,deck+1.24,146.5,.84,2.12,78.7,iron)
    for(let j=0;j<48;j++){
       const phi=(j+.5)*PI/48
       if(j>1)radial(s,phi,48.8,engine+23,3.39,114,1.78,iron)
    }
 }
 slab(b,0,deck-22,z,99,2,99,0x18272f)
 slab(b,0,engine+23,z,99,1.8,99,iron)
}

// Scatter over the actual collision triangles. The interior builder
// can ship the instance arrays directly. Even then only near piles
// enter the GPU, and neither the harbour nor collision survey duplicates
// the relief. A local build without workers casts each heap on demand.
function relief(palace,bank,material,purses,struck,veils){
 const {position:p,color:shade}=bank.attributes,index=bank.index.array
 const stride=facets*(rings+1),faces=6*facets*rings
 const layers=[],copies=[],at=new T.Vector3(),base=new T.Vector3()
 const q=batch()
 mint(q,[0,0,0],1,0xf7d985,0,0,0,12)
 const coin=q.geometry()
 // Give the compiler the exact instancing and colour defines without
 // creating a visible pile or uploading its transforms at startup.
 const coinPass=new T.InstancedMesh(coin,material,0)
 coinPass.instanceColor=new T.InstancedBufferAttribute(new Float32Array(0),3)
 function strike(start){
    const random=rng(12798+start),tints=[0xd2ad68,0xe8a24a,0xffdc8f,0xab6138,0xedd993,0xffefae]
    const axis=new T.Vector3(0,1,0),n=new T.Vector3(),x=new T.Vector3(),z=x.clone(),a=x.clone()
    const spin=new T.Quaternion(),point=new T.Vector3(),rot=new T.Quaternion(),m=new T.Matrix4(),size=new T.Vector3()
    const tint=new T.Color()
    const loose=purses[start/faces],covered=silkMask(veils?.[start/faces]),occupied=new Set()
    function face(f){
       a.fromBufferAttribute(p,index[f])
       x.fromBufferAttribute(p,index[f+1]).sub(a)
       z.fromBufferAttribute(p,index[f+2]).sub(a)
       return n.crossVectors(x,z).length()
    }
    // Give the small banks a denser cast, yet keep a bounded number
    // of strikes for the largest. Carry the rounding into the next face.
    let area=0,carry=random()
    for(let f=start;f<start+faces;f+=3)area+=face(f)
    const density=Math.min(15.74,(7812-loose.length/8)/area)
    // The fractional carry bounds the total cast. Write straight into
    // GPU-ready storage without an intermediate list of JS numbers.
    const capacity=Math.ceil(area*density)+loose.length/8
    const data=new Float32Array(capacity*16),colors=new Float32Array(capacity*3)
    const sphere=new T.Sphere()
    let cursor=0,maxRadius=0
    function place(r){
       m.compose(point,rot,size.setScalar(r)).toArray(data,cursor*16)
       tint.toArray(colors,cursor*3)
       sphere.expandByPoint(point)
       maxRadius=Math.max(maxRadius,r)
       cursor++
    }
    for(let f=start;f<start+faces;f+=3){
       carry+=face(f)*density
       const count=Math.floor(carry)
       carry-=count
       if(!count)continue
       n.normalize()
       if(n.y<0)n.negate()
       for(let j=0;j<count;j++){
          // Several attempts on this triangle reduce the bare patches
          // between clumps. Leave overlap for the loose piles below.
          let u,v,key
          for(let pick=0;pick<5;pick++){
             u=random();v=random()
             if(u+v>1){u=1-u;v=1-v}
             point.copy(a).addScaledVector(x,u).addScaledVector(z,v)
             key=Math.round(point.x/.14)+1024*Math.round(point.y/.14)+1048576*Math.round(point.z/.14)
             if(!occupied.has(key))break
          }
          occupied.add(key)
          const lode=sin(point.x*1.89+cos(point.z*2.18))+sin(point.z*1.34+point.y*2.81)
          const r=random(.054,.133),h=random(-.092,.094)*r
          point.y+=h
          base.set(n.x+random(-.29,.29),n.y,n.z+random(-.26,.26)).normalize()
          rot.setFromUnitVectors(axis,base).multiply(spin.setFromAxisAngle(axis,random(-3,3)))
          const pick=random()
          tint.setHex(lode>1.41?(pick<.38?0xe8dfbb:0xffd88a):
             lode< -1.26?(pick<.71?0xbf7842:0x9b5127):tints[Math.floor(pick*tints.length)])
          // A bright token under an urn must still lie in the urn's shadow.
          const occlusion=shade.getX(index[f])*(1-u-v)+shade.getX(index[f+1])*u+shade.getX(index[f+2])*v
          const gain=T.MathUtils.smoothstep(occlusion,.12,.572)
          tint.multiplyScalar(random(.437,1.084)*(.114+.91*gain)*(.82+.166*lode))
          if(!covered?.(point.x,point.z,r))place(r)
       }
    }
    for(let i=0;i<loose.length;i+=8){
       point.fromArray(loose,i)
       base.set(-loose[i+5],1,-loose[i+6]).normalize()
       rot.setFromUnitVectors(axis,base).multiply(spin.setFromAxisAngle(axis,loose[i+7]))
       tint.setHex(loose[i+4])
       place(loose[i+3])
    }
    // Include the beveled edge and the shader's descent into the bank.
    sphere.radius+=1.024*maxRadius+.108
    return {matrix:data.subarray(0,cursor*16),color:colors.subarray(0,cursor*3),sphere}
 }
 function impressions(){
    return struck??=purses.map((_,j)=>strike(j*faces))
 }
 function reveal(j){
    const {matrix,color,sphere}=struck?.[j]??strike(j*faces)
    const instances=new T.InstancedMesh(coin,material,0)
    instances.count=matrix.length/16
    instances.instanceMatrix=new T.InstancedBufferAttribute(matrix,16)
    instances.instanceColor=new T.InstancedBufferAttribute(color,3)
    instances.boundingSphere=new T.Sphere().copy(sphere)
    instances.name='金币 · 浮雕'
    palace.add(instances)
    return instances
 }
 function scatter(eye,facade){
    if(!eye)return
    at.copy(eye).multiplyScalar(unitM)
    at.y-=groundM+crystal.y
    for(let j=0;j*stride<p.count;j++){
       const near=base.fromBufferAttribute(p,j*stride).distanceToSquared(at)<29*29
       if(near&&!layers[j])layers[j]=reveal(j)
       const pile=layers[j]
       if(!pile)continue
       pile.visible=near
       // Up to the inner lintel we draw the quay view. Instances are
       // created after its facade, so share both GPU attributes on demand.
       if(near&&facade&&!copies[j]){
          const peer=new T.InstancedMesh(coin,material,0)
          peer.name=pile.name
          peer.instanceMatrix=pile.instanceMatrix
          peer.instanceColor=pile.instanceColor
          peer.boundingSphere=pile.boundingSphere.clone()
          peer.count=pile.count
          copies[j]=peer
          facade.add(peer)
       }
       if(copies[j])copies[j].visible=near
    }
 }
 return {impressions,scatter,coinPass}
}
export function lowerCity(scene,packet,soles,onGallery){
 const palace=new T.Group()
 palace.position.y=crystal.y
 scene.add(palace)
 const solids=[],courses=[]
 const kit=lampKit(soles)
 let purses=packet?.purses,veils=packet?.veils
 let model,mirror
 const globeName='港内回廊 · 浮城仪'
 function record(geometry,name,mode,wall){
    if(!packet?.courses){
       // Keep the collision surface untouched. Normals are unit vectors
       // and the copper shader only needs the square root of each dye.
       // The factor of 204 leaves headroom above white for worn edges.
       const a=geometry.attributes
       const n=a.normal.array,c=a.color.array
       const normal=new Int8Array(n.length),ink=new Uint8Array(c.length)
       for(let i=0;i<n.length;i++){
          normal[i]=Math.round(n[i]*127)
          ink[i]=Math.min(255,Math.round(Math.sqrt(Math.max(0,c[i]))*204))
       }
       geometry.setAttribute('normal',new T.BufferAttribute(normal,3,true))
       geometry.setAttribute('color',new T.BufferAttribute(ink,3,true))
    }
    const item=mesh(palace,geometry,kit.material(mode),false)
    item.name=name
    if(name===globeName)model=item
    if(wall)solids.push([item,'stone'])
    if(wall===2)item.visible=false
    courses.push({item,name,mode,wall})
 }
 if(packet?.courses)for(const {g,name,mode,wall} of packet.courses)record(revive(g),name,mode,wall)
 else for(const [name,build,finish] of [['港内回廊',gallery,treasury],['沉降长阶',greatStairs,longStair],['机房',machine,stoneEngine],['旋阶',well,wheelRoom]]){
    const floor=batch()
    build(floor)
    record(floor.geometry(),name,0,1)
    if(!finish)continue
    const parts={}
    for(const k of ['stone','gold','lamp','mist','aged','moving','coins','script','shade','contact'])parts[k]=batch({bark:k==='moving'||k==='script'})
    finish(parts)
    if(finish===treasury){
       const city=batch()
       miniature(city)
       record(city.geometry(),globeName,1,0)
    }
    purses??=parts.coins.purses
    veils??=parts.coins.veils
    let key=0
    for(const [k,b] of Object.entries(parts)){
       if(b.faces.length)record(b.geometry(),name+' · '+k,k==='contact'?0:key,k==='contact'?2:k==='coins'?1:0)
       key++
    }
    // The treasury, its miniature and all its materials are complete.
    // A slow staircase or engine build can now be timed independently.
    if(finish===treasury)onGallery?.()
 }
 const sunDust=glints(palace,kit.uniforms.hour,dock)
 const blueDust=sparks(palace,kit.uniforms.hour,engine)
 const {impressions,scatter,coinPass}=relief(palace,courses.find(c=>c.mode===6).item.geometry,kit.material(1),purses,packet?.struck,veils)
 function updatePalace(state,friend,atlas,light,eye,facade){
    kit.update(state,friend,atlas,light)
    if(model){
       windGlobe(model,kit.uniforms.hour.value)
       // Keep the view through the doorway on the same frame as the hall.
       if(facade&&mirror?.parent!==facade)mirror=facade.getObjectByName(globeName)
       if(mirror){
          mirror.position.copy(model.position)
          mirror.quaternion.copy(model.quaternion)
       }
    }
    scatter(eye,facade)
 }
 return {palace,solids,courses,purses,veils,impressions,coinPass,sunDust,blueDust,updatePalace}
}
