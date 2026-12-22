import {canopyMap,canopyWash} from './日冠.js'
import {woodField,woodOnStone} from './根影.js'
import {returnLight} from './烘色.js'
import {ambient} from './环境遮蔽.js'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {Box3,Triangle,Ray} from 'three'
import {v,polar,D} from './造型.js'
import * as T from 'three'
import {towers} from './庭院.js'
import {anchors} from './预留.js'
import {berth} from './下城.js'
import {generate} from './模型.js'
export async function file(){
 const object=generate()
 for(const o of object.children)if(o.userData.source==='sentinel'){
    delete o.userData.rig
    delete o.userData.spans
 }
 for(const o of object.children)if(o.userData.source==='flapter'){
    // The static interchange file needs neither the flight palette nor
    // the movable mesh's draw-range metadata.
    o.geometry.deleteAttribute('joint')
    delete o.userData.joints
    delete o.userData.limit
    delete o.userData.far
 }
 ambient(object)
 const sky=canopyMap(object),roots=woodField(object)
 const paints=new Map()
 // Vertex pigments remain linear. Embed sRGB images and convert WebGL UVs
 // to the top-left convention of glTF. Align packed RGBA to four bytes.
 for(const o of object.children){
    const id=o.material.name
    returnLight(o)
    canopyWash(o,sky)
    woodOnStone(o,roots)
    if(!paints.has(id)){
       const model=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92,metalness:0,alphaTest:o.material.alphaTest})
       if(id==='pool'){
          model.roughness=.223;model.transparent=true;model.opacity=.396;model.depthWrite=false
          model.color.setRGB(.881,1.,.958)
       }
       if(id==='windscreen'||id==='membrane'){
          model.transparent=true;model.opacity=id==='membrane'?.401:.276;model.roughness=.218;model.depthWrite=false
       }
       if(id==='celeste'){model.roughness=.13;model.metalness=.35}
       if(id==='orrery'){model.roughness=.331;model.metalness=.448}
       if(id==='vessel'){model.roughness=.373;model.metalness=.286}
       if(id==='keeper'){model.roughness=.537;model.metalness=.344}
       if(id==='harbour'||id==='oldGold'||id==='ropeIron'){model.roughness=.612;model.metalness=.31}
       if(id==='lamp'){model.emissive.setRGB(.54,.096,.027)}
       if(id==='spume'){
          model.transparent=true;model.opacity=.681;model.depthWrite=false
          model.emissive.setRGB(.214,.231,.224)
       }
       if(id==='honeyGlass'||id==='deckLamp')model.emissive.setRGB(.882,.392,.091)
       if(id==='canal')model.emissive.setRGB(.017,.107,.129)
       if(id==='leaves')model.emissive.setRGB(.012,.023,.009)
       if(id==='moorRail'||id==='pipe'){model.roughness=.589;model.metalness=.224}
       if(id==='vault'||id==='slab')model.emissive.setRGB(.008,.013,.023)
       if(id==='cascade'||id==='filaments'){
          model.transparent=true;model.opacity=id==='cascade'?.885:.478;model.depthWrite=false
          model.emissive.setRGB(.055,.134,.173);model.roughness=.356
       }
       // Carry a small fraction of the skylight on the white chalk and
       // brushed iron in viewers which don't include the local cloud layer.
       if(id==='ivory'||id==='chalk')model.emissive.setRGB(.027,.043,.062)
       if(id==='sealMetal')model.emissive.setRGB(.026,.013,.011)
       if(id==='shell')model.emissive.setRGB(.004,.011,.022)
       if(id==='ivory')model.color.setRGB(.914,.979,1)
       if(id==='shell'||id==='bronze'||id==='lip'){model.roughness=.73;model.metalness=.14}
       model.name=id;model.userData={...o.material.userData}
       if(id==='cascade'||id==='filaments')model.userData.mapId='silk'
       paints.set(id,model)
    }
    o.material=paints.get(id)
    const g=o.geometry,uv=g.attributes.uv,c=g.attributes.color
    if(c.itemSize===3){
       const rgba=new Uint8Array(c.count*4)
       for(let k=0;k<c.count;k++){
          rgba[4*k]=c.array[3*k];rgba[4*k+1]=c.array[3*k+1];rgba[4*k+2]=c.array[3*k+2];rgba[4*k+3]=255
       }
       // Fade the free falls as water turns to mist, even without the web shader.
       if(id==='cascade'||id==='filaments')for(let k=0;k<c.count;k++){
          const q=uv.getY(k),i=Math.floor(q*.5),t=q-2*i
          const back=uv.getX(k)>1.5,u=uv.getX(k)-(back?2:0),end=i===2||i===6||i===7||i===9,thin=id==='filaments'
          // Keep the larger folds when a viewer has reduced the water map
          // to just a few texels. Tint and alpha vary together in the wash.
          const seed=16.654*i+1.32
          const ridge=u+.019*Math.sin(seed+t*5.3)+.022*Math.cos(14*u+seed-t*3.1)
          const bands=.476+.229*Math.sin(ridge*21.62+seed+t*2.26)+.167*Math.cos(49.11*ridge-t*7.3+2*seed)+.102*Math.cos(84.*u+3.*t)
          const light=T.MathUtils.smoothstep(bands,.146,.821)
          const flow=T.MathUtils.smoothstep(t,.013,.167),edge=T.MathUtils.smoothstep(Math.min(u,1-u),-.003,thin?.302:.091)
          const froth=end?0:T.MathUtils.smoothstep(t,.829,1)
          const drift=end?1-T.MathUtils.smoothstep(t+.066*(.467-light),.5,.989):1.
          const v=thin?.62+.34*light:.113+.759*light+.16*froth
          const mass=thin?.613:(.179+.769*light)*(back?.537:1)
          rgba[4*k+3]=Math.round(255*drift*mass*(1-flow+flow*edge)*(thin?flow:1))
          uv.setY(k,1-t)
          uv.setX(k,i%2===0?1-u:u)
          rgba[4*k]=Math.min(255,Math.round(14+168*v+.289*rgba[4*k]))
          rgba[4*k+1]=Math.min(255,Math.round(78+122*v+.375*rgba[4*k+1]))
          rgba[4*k+2]=Math.min(255,Math.round(132+99*v+.237*rgba[4*k+2]))
       }
       if(id==='spume')for(let k=0;k<c.count;k++){
          const a=Math.max(0,uv.getX(k)),b=uv.getY(k)
          const crest=T.MathUtils.smoothstep(a,.001,.064)
          rgba[4*k+3]=Math.round((.081+.796*crest)*(.91+.09*Math.cos(17*b))*255)
       }
       g.setAttribute('color',new T.BufferAttribute(rgba,4,true))
    }
    if(!paints.get(id).userData.mapId)g.deleteAttribute('uv')
    else for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))
 }
 // Maintain one assembly and a foot pivot per tower so a single building can
 // be worked on independently in a DCC. Mesh positions remain bit-identical
 // to the browser version even after round-tripping through glTF.
 const parts=object.children.length
 for(let [i,[x,z]] of towers.entries()){
   const id=String(i+1).padStart(2,'0')
   const assembly=new T.Group()
   assembly.name='Tower_'+id
   assembly.position.set(x,32,z)
   for(let o of object.children.slice())if(o.userData.source==='tower'+id){
     assembly.add(o)
     o.position.copy(assembly.position).negate()
   }
   if(!assembly.children.length)throw Error('Missing tower '+id)
   object.add(assembly)
 }
 object.add(anchors())
 // Export at actual study size. GLB world coordinates are metres, while
 // the parametric source uses a 100-unit diameter to compare silhouettes.
 object.scale.setScalar(10)
 object.userData={title:object.userData.title,units:'metres',sourceUnitInMetres:10,
   nominalDiameter:1000,shipLength:312,shipBeam:84,shipHeight:82,
   mooringLength:345,mooringWidth:105,entryMarkers:16,
   basis:'Reconstructed scale study. City dimensions and port are design choices.'}
 object.updateMatrixWorld(true)
 // The binary exporter uses the browser FileReader event, even for untextured scenes.
 if(!globalThis.FileReader)globalThis.FileReader=class{
   readAsArrayBuffer(b){b.arrayBuffer().then(r=>{this.result=r;this.onloadend?.({target:this})})}
 }
 const out=await new GLTFExporter().parseAsync(object,{binary:true,onlyVisible:false,trs:true})
 const verify=await new GLTFLoader().parseAsync(out,'')
 let triangles=0,n=0
 verify.scene.traverse(o=>{
   if(o.isMesh){
     n++;triangles+=o.geometry.index.count/3
     if(!o.geometry.attributes.position.array.every(Number.isFinite))throw Error('Invalid positions')
     if(!o.geometry.attributes.normal.array.every(Number.isFinite))throw Error('Invalid normals')
   }
 })
 verify.scene.updateMatrixWorld(true)
 const extent=new Box3().setFromObject(verify.scene)
 const entries=verify.scene.getObjectByName('Reserved_Entries')
 if(entries?.children.length!==16||verify.scene.getObjectByName('ship'))throw Error('Exterior scope mismatch')
 console.log({parts:n,triangles,min:extent.min.toArray(),max:extent.max.toArray(),bytes:out.byteLength})
 if(n!==parts||n<26||triangles<655000)throw Error('Import verification failed')
 // Check the diameter against the built fabric. The wind-pruned tree on
 // the eastern cliff projects past it. Give that planting a separate,
 // explicit bound without increasing the permitted size of the city.
 const core=new Box3(),stone=new Box3(),masonry=new Box3(),plants=new Box3()
 verify.scene.traverse(o=>{
    if(!o.isMesh)return
    const k=o.userData.source
    const b=new Box3().setFromObject(o)
    if(k==='hangingGarden')plants.union(b)
    else core.union(b)
    if(k==='outerWest'||k==='outerEast'){
       stone.union(b)
       if(o.material.name==='wall'||o.material.name==='pier')masonry.union(b)
    }
 })
 for(const axis of ['x','z']){
    // Enforce the same wall-and-pier extent as an independent import
    // before packing the textures. Trim and cliff trees stay separate.
    const diameter=masonry.max[axis]-masonry.min[axis]
    if(Math.abs(diameter-1000)>=12)throw Error('Masonry diameter '+axis+' '+diameter)
    const size=stone.max[axis]-stone.min[axis]
    if(size<990||stone.max[axis]>521||stone.min[axis]<-521)throw Error('Outer wall dimensions '+axis+' '+size)
 }
 if(extent.min.y< -290||extent.max.y>655||core.max.x>521||core.min.x< -521||core.max.x-core.min.x<990)throw Error('Dimensions outside reference envelope')
 if(plants.isEmpty()||plants.min.x< -521||plants.max.x>553||plants.min.z< -521||plants.max.z>521)throw Error('Cliff tree dimensions')
 console.log('Masonry diameter (m)',masonry.max.x-masonry.min.x,masonry.max.z-masonry.min.z)
 // Restore design units on this validation instance only.
 verify.scene.scale.setScalar(.1)
 verify.scene.updateMatrixWorld(true)
 checkPort(verify.scene)
 checkEntries(verify.scene,entries)
 return new Uint8Array(out)
}

// Check the GLB as re-imported, including meshes shared by the interactive study.
export function checkPort(scene){
 const bbox=new Box3(v(-15.6,-3.9,-42.6),v(15.6,4.3,-34.2))
 const size=bbox.getSize(v())
 const {floor,cz,width,length,zInner}=berth
 if(bbox.min.x<=-length/2||bbox.max.x>=length/2||bbox.min.z<=cz-width/2||bbox.max.z>=cz+width/2)throw Error("Invalid dock envelope")
 const bb=new Box3().copy(bbox);bb.min.y=-62;bb.expandByScalar(.002)
 const checks=[['vertical approach',bb],
   ['full opening',new Box3(v(-length/2+.001,-62,cz-width/2+.001),v(length/2-.001,4.302,cz+width/2-.001))]]
 // Each clear lane is 8 m wide and 3 m high, ending at the inner threshold. Compare against actual permanent triangles.
 for(let j of [-1,0,1]){
   for(let i=0;i<10;i++){
     const z=-34.88+i*.55,x=6.53*j*Math.min(-z/32,1)
     checks.push(['route '+j+' at '+z.toFixed(1),new Box3(v(x-.41,floor+.025,z-.32),v(x+.41,floor+.325,z+.32))])
   }
 }
 // A continuous corridor around the lower ring, at the inner edge of the berth.
 for(let i=0;i<720;i++){
   const p=polar(32.337,i*.5*D,floor+.178)
   checks.push(['perimeter '+i,new Box3().setFromCenterAndSize(p,v(.38,.30,.38))])
 }
 const samples=checks.slice(2).filter(([,b])=>b.min.z>zInner||b.min.z<cz-width/2||Math.abs(b.min.x)>length/2).map(([k,b])=>{
    const p=b.getCenter(v());p.y=floor+.02
    return {key:k,ray:new Ray(p,v(0,-1,0)),touch:false}
 })
 const triangle=new Triangle(),bounds=new Box3(),fail=new Set(),hit=v()
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
    if(!o.isMesh)return
    const pos=o.geometry.attributes.position,idx=o.geometry.index.array
    const extent=new Box3().setFromObject(o)
    const local=checks.filter(([k,b])=>b.intersectsBox(extent))
    if(!local.length)return
    for(let i=0;i<idx.length;i+=3){
       triangle.setFromAttributeAndIndices(pos,idx[i],idx[i+1],idx[i+2])
       triangle.a.applyMatrix4(o.matrixWorld);triangle.b.applyMatrix4(o.matrixWorld);triangle.c.applyMatrix4(o.matrixWorld)
       if(triangle.a.y>4.32&&triangle.b.y>4.32&&triangle.c.y>4.32)continue
       bounds.makeEmpty().expandByPoint(triangle.a).expandByPoint(triangle.b).expandByPoint(triangle.c)
       if(bounds.max.y>=floor-.001&&bounds.min.y<=floor+.02)for(const q of samples){
           if(q.touch||!q.ray.intersectsBox(bounds))continue
           const point=q.ray.intersectTriangle(triangle.a,triangle.b,triangle.c,false,hit)
           if(point&&point.y>=floor-.001)q.touch=true
       }
       for(const [k,b] of local)if(b.intersectsBox(bounds)&&b.intersectsTriangle(triangle)){
          const id=o.name+' / '+k
          if(!fail.has(id)&&fail.size<10)console.log(id,bounds.min.toArray(),bounds.max.toArray())
          fail.add(id)
       }
    }
 })
 const holes=samples.filter(q=>!q.touch)
 if(holes.length)throw Error('Ground gap: '+holes.slice(0,4).map(q=>q.key))
 if(fail.size)throw Error('Clearance conflicts: '+fail.size)
 console.log('Verified 345 x 105 m opening, ship envelope (x,y,z) m',size.toArray().map(x=>Math.round(10*x)), '3 approaches, apron ground samples',samples.length)
}

// A ray on a threshold needs only the few blocks below that door. Use
// conservative boxes in mesh space, retaining the exact triangles from the
// round-tripped GLB for the narrow phase. No simplified collision data here.
function sectionsOfDoors(){
 const chunks=new WeakMap()
 const stride=3*192
 function build(g){
    const ranges=[],p=g.attributes.position,idx=g.index.array,temp=v()
    for(let first=0;first<idx.length;first+=stride){
       const end=Math.min(first+stride,idx.length),box=new Box3()
       for(let i=first;i<end;i++)box.expandByPoint(temp.fromBufferAttribute(p,idx[i]))
       ranges.push({first,end,box})
    }
    chunks.set(g,ranges)
    return ranges
 }
 return function sections(o,region,inspect){
    if(!o.isMesh)return
    const g=o.geometry
    if(!g.boundingBox)g.computeBoundingBox()
    const inv=o.matrixWorld.clone().invert()
    const local=region.clone().applyMatrix4(inv).expandByScalar(.000001)
    if(!local.intersectsBox(g.boundingBox))return
    const ranges=chunks.get(g)||build(g)
    for(const range of ranges)if(local.intersectsBox(range.box)){
       if(inspect(range.first,range.end)===false)return
    }
 }
}

export function checkEntries(scene,entries){
 scene.updateMatrixWorld(true)
 const errors=new Set(),sections=sectionsOfDoors()
 for(const point of entries.children){
    const {widthM:w,clearHeightM:h,depthM:d}=point.userData
    const b=new Box3(v(-w/20,.007,-d/20),v(w/20,h/10,d/20))
    const broad=b.clone().applyMatrix4(point.matrixWorld)
    const inv=point.matrixWorld.clone().invert()
    const tests=[-.413,0,.413].map(x=>{
       const origin=v(x*w/10,.418,0).applyMatrix4(point.matrixWorld)
       const r=new T.Raycaster(origin,v(0,-1,0),0,.593)
       broad.expandByPoint(origin).expandByPoint(r.ray.at(.593,v()))
       return {r,hits:[]}
    })
    scene.traverse(o=>{
       if(!o.isMesh)return
       const g=o.geometry,idx=g.index.array,positions=g.attributes.position
       const mat=inv.clone().multiply(o.matrixWorld),tri=new Triangle()
       const {start,count}=g.drawRange
       try{
          sections(o,broad,(first,end)=>{
             // Preserve the importer’s own material side and ray semantics.
             const lo=Math.max(first,start),hi=Math.min(end,start+count)
             if(hi>lo){
                g.setDrawRange(lo,hi-lo)
                for(const {r,hits}of tests)r.intersectObject(o,false,hits)
             }
             for(let i=first;i<end;i+=3){
                tri.setFromAttributeAndIndices(positions,idx[i],idx[i+1],idx[i+2])
                tri.a.applyMatrix4(mat);tri.b.applyMatrix4(mat);tri.c.applyMatrix4(mat)
                if(b.intersectsTriangle(tri)){errors.add(point.name+' / '+o.name);break}
             }
          })
       }finally{g.setDrawRange(start,count)}
    })
    for(const {hits}of tests){
       if(!hits.length||Math.abs(hits[0].distance-.418)>.0002)errors.add('Sill '+point.name+' '+hits[0]?.distance)
    }
 }
 if(errors.size)throw Error('Blocked entrance '+[...errors].join(', '))
 const reserve=new Box3(v(-19.5,1.38,-19.5),v(19.5,30.78,19.5))
 scene.traverse(o=>{
    sections(o,reserve,(first,end)=>{
       const p=o.geometry.attributes.position,idx=o.geometry.index.array,tri=new Triangle()
       for(let i=first;i<end;i+=3){
          tri.setFromAttributeAndIndices(p,idx[i],idx[i+1],idx[i+2])
          tri.a.applyMatrix4(o.matrixWorld);tri.b.applyMatrix4(o.matrixWorld);tri.c.applyMatrix4(o.matrixWorld)
          if(reserve.intersectsTriangle(tri))throw Error('Reserved volume occupied by '+o.name)
       }
    })
 })
 console.log('Clear exterior thresholds',entries.children.length,'central interior reserve empty')
}
