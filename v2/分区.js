import {movingHoist} from './云梯.js'
import {lookoutView} from '../v3/塔窗.js'
import {sections,boxes} from './索引段.js'
import * as T from 'three'
// The album, walk and GLB use identical geometry. A distant plate sees most
// of the city. At pedestrian height only a handful of sectors are visible.
// Reorder opaque triangles once, in place, and draw just the contiguous
// visible ranges. Normals, AO, welds and all original vertices are retained.
const {min,max,floor,abs,sqrt}=Math
const skip=new Set(['carp','pool','fallen','cascade','filaments','spume','veil','flapLight','membrane','windscreen'])
const falls=new Set(['cascade','filaments','spume'])
function fixedMesh(o){
 const {source,surface}=o.userData
 return source!=='flapter'&&!movingHoist(source)&&!skip.has(surface)&&!o.material.transparent&&
    source!=='sentinel'&&source!=='millWheel'&&source!=='calendar'&&!source?.startsWith('vane')&&
    !source?.startsWith('windRose')&&!o.geometry.groups.length&&o.matrixWorld.equals(identity)
}
function parcel(o,scratch){
 const g=o.geometry,p=g.attributes.position.array,indices=g.index.array
 // The waterfall is blended back to front. Keep every face in its
 // authored order and leave room for gusts, crests and wheel spray.
 if(falls.has(o.userData.surface)&&!g.groups.length&&o.matrixWorld.equals(identity)){
    return boxes(sections(g),o.userData.surface==='spume'?1.45:.84)
 }
 if(indices.length<3900||!fixedMesh(o))return
 const b=g.boundingBox,n=indices.length/3
 const longest=max(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z)
 const leaf=o.userData.foliage
 const sway=leaf?.61:o.userData.surface==='corolla'?.116:.019
 const base={begin:0,end:indices.length,b:b.clone().expandByScalar(sway)}
 if(longest<1.93||n<8410)return [base]
 // Spatial sectors keep a whole house, tree or buttress in the
 // same parcel. Grouping by bit interleaving also coalesces neighbours.
 const size=max(3.62,min(19.8,sqrt(5400000/n)),longest/26)
 const split=n=>{
    n&=0x3ff
    n=(n|n<<16)&0x30000ff;n=(n|n<<8)&0x300f00f;n=(n|n<<4)&0x30c30c3
    return (n|n<<2)&0x9249249
 }
 // The worker sorts one mesh at a time. Only the ordered indices and
 // bounds survive this call. Reuse the temporary cell IDs and reorder
 // buffer for subsequent meshes, never for a different batch.
 scratch??={}
 if(!scratch.cells||scratch.cells.length<n)scratch.cells=new Uint16Array(n)
 const inv=1/(size*3),blocks=new Map(),ix=scratch.cells
 let num=0,previous,cell
 for(let j=0,i=0;j<indices.length;j+=3,i++){
    const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3
    const x=floor((p[a]+p[b]+p[c])*inv+127.5),y=floor((p[a+1]+p[b+1]+p[c+1])*inv+127.5),z=floor((p[a+2]+p[b+2]+p[c+2])*inv+127.5)
    const id=(x<<18)|(z<<9)|y
    let l=id===previous?cell:blocks.get(id)
    if(!l){
       const key=split(x)|(split(z)<<1)|(split(y)<<2)
       l={key,k:num++,count:0,start:0,end:0,x:Infinity,y:Infinity,z:Infinity,X:-Infinity,Y:-Infinity,Z:-Infinity}
       blocks.set(id,l)
    }
    previous=id;cell=l
    ix[i]=l.k;l.count+=3
    l.x=min(l.x,p[a],p[b],p[c]);l.y=min(l.y,p[a+1],p[b+1],p[c+1]);l.z=min(l.z,p[a+2],p[b+2],p[c+2])
    l.X=max(l.X,p[a],p[b],p[c]);l.Y=max(l.Y,p[a+1],p[b+1],p[c+1]);l.Z=max(l.Z,p[a+2],p[b+2],p[c+2])
 }
 if(num===1||num>65534)return [base]
 const plan=Array.from(blocks.values()).sort((a,b)=>a.key-b.key)
 if(!scratch.order||scratch.order.byteLength<indices.byteLength)scratch.order=new ArrayBuffer(indices.byteLength)
 const start=new Uint32Array(num),copy=new indices.constructor(scratch.order,0,indices.length)
 let end=0
 for(let q of plan){
    start[q.k]=q.begin=end
    end+=q.count;q.end=end
    q.b=new T.Box3(new T.Vector3(q.x,q.y,q.z),new T.Vector3(q.X,q.Y,q.Z)).expandByScalar(sway)
 }
 for(let j=0,t=0;j<indices.length;t++){
   const slot=ix[t],s=start[slot];start[slot]+=3
   copy[s]=indices[j++];copy[s+1]=indices[j++];copy[s+2]=indices[j++]
 }
 indices.set(copy)
 return plan
}

// Match detail to the projected size of the small embellishments. Never
// drop a primary canopy, wall, trunk or roof with this test. Use each
// parcel's closest point so the nearest blossoms stay at full detail.
// Whole-mesh ranges are independent of the smaller parcel ranges below.
// A mesh can be subject to both an owner and a surface limit.
export function detailRange(source,surface,quick){
 const limit=source==='sentinel'||source==='flapter'?82:Infinity
 if(surface==='fallen')return 19
 if(surface==='corolla')return 32
 if(surface==='tuft'||surface==='pollen'||surface==='twigs'||surface==='carp'||
    surface==='pad'&&source?.startsWith('shallows'))return 33
 if(surface==='frond'||surface==='moor'||surface==='sash'){
    if(source!=='terraces')return 73
    if(quick&&surface==='frond')return 115
 }
 return limit
}
function range(o){
 const {surface,source}=o.userData
 switch(surface){
   case 'pollen':case 'tuft':return 25
   case 'twigs':return source==='canopy'?49:33
   case 'corolla':return 31
   case 'pad':return 31
   case 'frond':
      if(/^(chosenBeds|flowerbeds|gardenWork|garden|inTheJoints|wayside|verge|mossBanks)$/.test(source))return 41
      if(/^(evergreen|boughs|canopy|wildBark|roots)$/.test(source))return 63
      return 84
 }
 return Infinity
}
// Reject a sector only if its entire projection is behind the central
// drum, or behind the unbroken underside of the garden. Cylinders and
// planes here are inset from the actual stone. No frame history is used.
function massing(){
 let x,y,z,r,nx,nz,enabled=false,below=false
 function update(cam,full,keel){
    enabled=full;below=keel
    if(!full)return
    x=cam.position.x;y=cam.position.y;z=cam.position.z
    r=Math.sqrt(x*x+z*z);nx=x/(r||1);nz=z/(r||1)
 }
 function behind(box){
    if(!enabled)return false
    const l=box.min,h=box.max
    // The keel has an unbroken, double-sided lathed shell of radius
    // 28.23 below the equator. Test a smaller, strictly interior cap.
    // At ONE fraction of the ray, the complete projected box must be in
    // that cap. A miss costs a draw, never a hole along the silhouette.
    if(below){
       const u=(l.x+h.x)*.5-x,v=(l.y+h.y)*.5-y,w=(l.z+h.z)*.5-z
       const stop=h.y>-.25?(-.25-y)/(h.y-y):1
       const t=min(stop,-(x*u+y*v+z*w)/(u*u+v*v+w*w))
       if(t>0){
          const a=abs(x+t*u)+t*(h.x-l.x)*.5
          const b=abs(y+t*v)+t*(h.y-l.y)*.5
          const c=abs(z+t*w)+t*(h.z-l.z)*.5
          if(a*a+b*b+c*c<765)return true
       }
    }
    if((y>31.424&&h.y<31.284)||(y<31.284&&l.y>31.424)){
       // Extremal squared radius on this convex projection occurs at a
       // corner. The two horizontal faces are homothetic about the eye.
       const dy=31.351-y
       let hidden=true
       for(let v=0;v<2;v++){
          const t=dy/((v?l.y:h.y)-y)
          const u=max(abs(x+t*(l.x-x)),abs(x+t*(h.x-x)))
          const w=max(abs(z+t*(l.z-z)),abs(z+t*(h.z-z)))
          if(u*u+w*w>1062.){hidden=false;break}
       }
       if(hidden)return true
    }
    if(r<29.65||y>=31.35&&l.y>=31.35||y<1.18&&h.y<1.18)return false
    const a=nx*l.x,b=nx*h.x,c=nz*l.z,d=nz*h.z
    const near=max(a,b)+max(c,d)
    if(near>23.94)return false
    const far=min(a,b)+min(c,d)
    const lateral=max(abs(min(nz*l.x,nz*h.x)-max(nx*l.z,nx*h.z)),
       abs(max(nz*l.x,nz*h.x)-min(nx*l.z,nx*h.z)))
    // Intersect every sightline with the same vertical section of the
    // opaque cylinder. Clip only when the whole projected box fits.
    const u=near<-.21?0:near<11.93?12:near<19.9?20:24
    const back=(r-u)/(r-far),front=(r-u)/(r-near)
    if((lateral*front)**2+u*u>803.)return false
    return y+(l.y-y)*(l.y>y?back:front)>1.18&&y+(h.y-y)*(h.y>y?front:back)<31.35
 }
 return {update,behind}
}
const identity=new T.Matrix4()
// The walk index addresses triangles by number, so zoning must happen
// first. Keep the draw intervals in the same order on both sides of the
// worker boundary. Only plain numbers need to accompany the geometry.
export function districtsOf(object){
 const scratch={}
 return object.children.map(o=>parcel(o,scratch)?.map(({begin,end,b})=>
    [begin,end,b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z])||null)
}
// Called only after the opaque draw. The optional underwater copy uses
// a different scene. Here only camera layers and uniforms have changed,
// so traversing the city again cannot update a transform.
export function waterOverlay(gl,scene,cam,sprayLayer){
 const clear=gl.autoClear,auto=scene.matrixWorldAutoUpdate
 try{
    gl.autoClear=false;cam.layers.set(1);cam.layers.enable(sprayLayer)
    scene.matrixWorldAutoUpdate=false
    gl.render(scene,cam)
 }finally{
    scene.matrixWorldAutoUpdate=auto
    cam.layers.set(0);gl.autoClear=clear
 }
}
export function partitions(gl,object,eye,mirror){
 const frustum=new T.Frustum(),vp=new T.Matrix4()
 const parcels=new Map(),small=new Map(),frozen=new WeakMap()
 // The exterior scene and its city group have fixed transforms. A
 // freshly composed parent otherwise forces a full world-matrix pass
 // for every light, reflection and camera, even for invisible stonework.
 const exterior=object.parent?.isScene
 if(exterior)for(const root of [object.parent,object]){
    if(root.matrixAutoUpdate)root.updateMatrix()
    root.matrixAutoUpdate=false
 }
 const regions=object.parcels
 delete object.parcels
 for(const o of object.children){
    // The escapement weights translate even though their initial
    // bounding boxes are in world coordinates. Leave all rigs live.
    if(exterior&&o.isMesh&&!o.children.length&&o.matrixAutoUpdate&&
       o.userData.source&&!o.userData.source.startsWith('windBalance')&&fixedMesh(o)){
       o.updateMatrix()
       o.matrixAutoUpdate=false
       frozen.set(o,o.geometry)
    }
    const part=regions?regions.get(o.geometry)?.map(([begin,end,x,y,z,X,Y,Z])=>({
       begin,end,b:new T.Box3(new T.Vector3(x,y,z),new T.Vector3(X,Y,Z))
    })):parcel(o)
    if(part){
       if(part[part.length-1].end!==o.geometry.index.count)throw Error('视野索引与模型不符 '+o.name)
       part.maxRange=range(o)
       part.flow=falls.has(o.userData.surface)
       parcels.set(o,part)
    }else if(o.geometry.boundingBox&&(fixedMesh(o)||o.userData.surface==='fallen')){
       // Single pieces need no index sorting or copies across the worker
       // boundary. Preserve their own draw ranges and leave shadows alone.
       small.set(o,o.geometry.boundingBox.clone().expandByScalar(o.userData.foliage?.61:.12))
    }
 }
 const shadowBounds=new T.Frustum(),localBounds=new T.Frustum(),localVP=new T.Matrix4()
 let camera=null,reflection=false,nearShadow=null,keyDepth=null,fresh=true
 // The shadow and whole-city passes continue to use the uncut draw range.
 const walls=massing(),lookout=lookoutView()
 const keel=object.children.find(o=>o.userData.source==='keel'&&o.userData.surface==='edge')
 const outside=o=>o.name!=='heart'&&o.name!=='quay'
 const covered=[]
 // The gangway, passengers and actors keep moving while the eye rests.
 // Record empty draws only on a repeated live view. Never change a
 // caster list during a shadow refresh or carry it into a reflection.
 const empty=[],view=new T.Matrix4(),lens=new T.Matrix4(),at=new T.Vector3()
 let learning=false,recorded=false,lastBelow
 function stationary(c,below){
    if(below!==lastBelow||!view.equals(c.matrixWorldInverse)||!lens.equals(c.projectionMatrix)||!at.equals(c.position)){
       lastBelow=below
       view.copy(c.matrixWorldInverse);lens.copy(c.projectionMatrix);at.copy(c.position)
       recorded=false
       empty.length=0
       return
    }
    if(!recorded){
       learning=recorded=true
       return
    }
    if(gl.shadowMap.needsUpdate||gl.shadowMap.autoUpdate)return
    for(const o of empty){
       if(!o.visible||o.parent!==object||o.children.length||o.matrixAutoUpdate||
          frozen.get(o)!==o.geometry||o.geometry.userData.sections||
          !o.matrix.equals(identity)||!o.matrixWorld.equals(identity))continue
       o.visible=false
       covered.push(o)
    }
 }
 let limits=false,angular=1,inside=false,nave=false,priming=false
 function prepare(c,lod=false,fixed=false,scale=1,treasury=false,rehearsal=false){
    for(const o of covered)o.visible=true
    covered.length=0
    camera=c;fresh=true;learning=false
    nave=treasury
    priming=rehearsal&&c===eye&&lod
    if(!c)return
    // Between sunlight refreshes the exterior need not even enter
    // Three's sort lists. Restore it on the very next pass. A pending
    // shadow bake still sees every caster and uses the draw guard below.
    if(nave&&!gl.shadowMap.needsUpdate){
       for(const o of object.children)if(o.visible&&outside(o)){
          o.visible=false;covered.push(o)
       }
    }
    reflection=c===mirror
    limits=lod
    const below=lod&&fixed&&!reflection&&c===eye&&c.isPerspectiveCamera&&
       c.position.y<-1&&c.position.lengthSq()>1600&&c.near<=.1&&
       keel?.visible&&keel.parent===object&&keel.material.visible&&!keel.material.transparent&&
       keel.layers.test(c.layers)&&keel.matrixWorld.equals(identity)&&
       keel.geometry.drawRange.start===0&&keel.geometry.drawRange.count>=keel.geometry.index.count
    walls.update(c,fixed&&!reflection,below)
    // Measure fine stems and individual leaves in the actual target
    // pixels. The off-axis crop must not magnify them. The woody branches
    // and complete sprays defining the skyline have infinite range.
    angular=min(2.75,max(.861,(reflection?eye:c).projectionMatrix.elements[5]*.515))
    if(reflection)angular*=max(.47,scale)
    c.updateMatrixWorld()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
    inside=fixed&&!reflection&&lookout.update(c.position,frustum)
    if(exterior&&c===eye&&lod&&fixed&&!nave&&!reflection&&!c.userData.windowClip&&
       gl.shadowMap&&object.matrix.equals(identity)&&object.matrixWorld.equals(identity))stationary(c,below)
 }
 const direct=gl.renderBufferDirect
 gl.renderBufferDirect=function(c,s,g,m,o,group){
    // The two covered warm-ups bind the same sunlight VAOs as the
    // visible city. The renderer invalidates this disposable depth map
    // before it can be reused. Never trim the local or character maps.
    if(priming&&c===keyDepth&&!group&&o.parent===object&&g.index&&g.drawRange.count>3){
       const {start,count}=g.drawRange
       try{
          g.setDrawRange(start,3)
          return direct.call(gl,c,s,g,m,o,group)
       }finally{g.setDrawRange(start,count)}
    }
    // Two pieces of the exterior continue into the treasury. The shell
    // remains visible beyond the first flight of stairs. Keep both and
    // the full shadow casters, even when the seven arches are behind us.
    if(nave&&c===camera&&o.parent===object&&outside(o))return
    // The local sunlight camera covers just a few paving stones. Its
    // depth pass uses the same geometry ranges, with its own frustum.
    const tile=c.userData.windowClip
    const depth=c===nearShadow||tile&&c.isOrthographicCamera
    if(c===nearShadow&&fresh){
       shadowBounds.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
       fresh=false
    }
    // The pool and tower use smaller windows of the original projection.
    if(tile&&o.frustumCulled&&!tile.bounds.intersectsObject(o))return
    // A gallery and its quay copy share the same metre-scale buffers.
    // Project the actual eye into that mesh's frame for this pass only.
    const local=!group&&g.userData.sections&&g.drawRange.start===0&&g.drawRange.count>=g.index.count
    const bounds=local?localBounds.setFromProjectionMatrix(
       (tile?localVP.copy(tile.clip):localVP.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)).multiply(o.matrixWorld)
    ):tile?tile.bounds:depth?shadowBounds:frustum
    const part=local?g.userData.sections:(c===camera||depth)&&!group?parcels.get(o):null
    if(!part){
       const b=c===camera&&!group&&small.get(o)
       // Street litter spans a thin horizontal band. Its sphere reaches
       // the quay, but even the peak gust (.031 along X) fits the .12
       // padding. Keep the moving batch out of static occlusion tests.
       if(b&&o.matrixWorld.equals(identity)&&(!bounds.intersectsBox(b)||
           o.userData.surface!=='fallen'&&(reflection&&b.max.y<32.06||walls.behind(b)||inside&&lookout.hides(b)))){
          if(learning&&frozen.get(o)===g)empty.push(o)
          return
       }
       return direct.call(gl,c,s,g,m,o,group)
    }
    const old=g.drawRange,first=old.start,count=old.count
    const exterior=!local&&!depth&&!part.flow
    const limit=limits&&exterior?part.maxRange*angular:Infinity
    // Both close cameras rehearse behind the opaque loading page.
    // Bind the same ranges and run a triangle through every program.
    // Preserve full geometry for reflections and local shadow maps.
    const warm=priming&&c===camera&&exterior
    let begin=-1,last=0
    // Very small holes cost less than an additional state change.
    try{
       for(let i=0;i<part.length;i++){
          const k=part[i],box=k.b
          if(exterior&&reflection&&box.max.y<32.06||!bounds.intersectsBox(box))continue
          if(limit!==Infinity&&box.distanceToPoint(c.position)>limit)continue
          if(exterior&&(walls.behind(box)||inside&&lookout.hides(box)))continue
          if(begin===-1)begin=k.begin
          else if(k.begin-last>7611){
             g.setDrawRange(begin,warm?min(3,last-begin):last-begin)
             direct.call(gl,c,s,g,m,o,group)
             begin=k.begin
          }
          last=k.end
       }
       if(begin!==-1){
          g.setDrawRange(begin,warm?min(3,last-begin):last-begin)
          direct.call(gl,c,s,g,m,o,group)
       }else if(learning&&c===camera&&exterior&&frozen.get(o)===g)empty.push(o)
    }finally{
       if(begin!==-1)g.setDrawRange(first,count)
    }
 }
 return Object.assign(prepare,{parcels,shadow(cam,key){nearShadow=cam;keyDepth=key}})
}
