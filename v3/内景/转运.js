import * as T from 'three'
import {sections,boxes} from '../../v2/索引段.js'

// Only the immutable, expensive parts cross the worker boundary. Lights,
// shared uniforms, joints, timers and render targets belong to the viewer.
// Keep metres, joint channels, atlas addresses and overbright pigments in
// their original form. Unit-range paint and normals can go straight from
// the worker into normalized WebGL attributes without an unpacking pass.
function attribute([key,a]){
 const v=a.array,signed=key==='normal'
 if(v instanceof Float32Array&&(signed||key==='color'||key==='shelter')){
    const packed=signed?new Int16Array(v.length):new Uint16Array(v.length)
    const scale=signed?32767:65535,min=signed?-1:0
    for(let i=0;i<v.length;i++){
       if(!(v[i]>=min&&v[i]<=1))return [key,v,a.itemSize,a.normalized]
       packed[i]=Math.round(v[i]*scale)
    }
    return [key,packed,a.itemSize,true]
 }
 return [key,v,a.itemSize,a.normalized]
}
function store(g,split=false){
 const attributes=Object.entries(g.attributes).map(attribute)
 if(!g.boundingSphere)g.computeBoundingSphere()
 return {attributes,index:g.index?.array,sphere:g.boundingSphere,
    cuts:split&&g.index?.count>156000?sections(g):undefined}
}
export function revive({index,attributes,sphere,cuts}){
 const g=new T.BufferGeometry()
 for(const [name,a,n,normal] of attributes)g.setAttribute(name,new T.BufferAttribute(a,n,normal))
 if(index)g.setIndex(new T.BufferAttribute(index,1))
 if(sphere)g.boundingSphere=new T.Sphere().copy(sphere)
 if(cuts)g.userData.sections=boxes(cuts)
 return g
}
export function transport(room,precast=false){
 const packet={nav:room.nav.packet()}
 packet.nav.shapes=room.nav.shapes
 if(room.nav.room==='grove'){
    packet.roof=[room.wall,room.ribs,room.glass].map(o=>store(o.geometry))
    packet.garden={}
    const entries=['trunk','tablet','grass','stems','ivy','tufts','flowers','ferns','arch','overgrowth'].map(k=>[k,room[k]])
    entries.push(['shade',room.leaves.shade],['spray',room.leaves.spray[0]],['tips',room.leaves.spray[1]])
    for(const [key,o] of entries){
       // Mirror, doorway, sunlight and walking cameras each see different
       // sides of the tree. Bind only rigid metre-space faces to the cuts.
       packet.garden[key]={g:store(o.geometry,!o.isInstancedMesh),name:o.name,cast:o.castShadow,visible:o.visible,
           soft:o.userData.soft,matrix:o.instanceMatrix?.array,colors:o.instanceColor?.array,bounds:o.boundingSphere}
    }
    packet.guide={joints:room.guide.joints,body:store(room.guide.rig.geometry)}
    packet.roost=room.roost
    packet.rest=room.sleepers.map(o=>o.rig.boundingSphere)
 }else{
    if(precast||!room.purses)packet.struck=room.impressions()
    else {packet.purses=room.purses;packet.veils=room.veils}
    packet.courses=room.courses.map(({item,name,mode,wall})=>({
       g:store(item.geometry,mode===1||mode===4),name,mode,wall
    }))
    packet.root=store(room.source.roots.geometry,true)
    packet.stones=room.stones.map(o=>[o.name,store(o.geometry)])
    packet.tangle=Object.fromEntries(Object.entries(room.tangle).map(([k,o])=>[k,store(o.geometry)]))
    packet.boughs=store(room.branches.geometry)
 }
 const handles=new Set()
 function collect(o){
   if(!o||typeof o!=='object')return
   if(ArrayBuffer.isView(o))handles.add(o.buffer)
   else for(const child of Object.values(o))collect(child)
 }
 collect(packet)
 return [packet,[...handles]]
}
export function groveFrom(group,packet){
 const items={}
 for(const [key,{g,name,cast,visible,soft,matrix,colors,bounds}] of Object.entries(packet)){
   const geometry=revive(g)
   const options={vertexColors:geometry.hasAttribute('color'),side:T.DoubleSide}
   const o=matrix?new T.InstancedMesh(geometry,new T.MeshLambertMaterial(options),matrix.length/16):
     new T.Mesh(geometry,new T.MeshStandardMaterial({...options,roughness:.96}))
   if(matrix){
      o.instanceMatrix=new T.InstancedBufferAttribute(matrix,16)
      o.instanceColor=new T.InstancedBufferAttribute(colors,3)
      if(bounds)o.boundingSphere=new T.Sphere().copy(bounds)
      else o.computeBoundingSphere()
   }
   o.name=name;o.visible=visible;o.castShadow=cast;o.receiveShadow=true
   o.userData.soft=soft
   items[key]=o
   group.add(o)
 }
 const {shade,spray,tips,...rest}=items
 return {...rest,leaves:{shade,spray:[spray,tips]}}
}
