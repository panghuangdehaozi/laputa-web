import {movingHoist} from './云梯.js'
import * as T from 'three'
// The album, walk and GLB use identical geometry. A distant plate sees most
// of the city. At pedestrian height only a handful of sectors are visible.
// Reorder opaque triangles once, in place, and draw just the contiguous
// visible ranges. Normals, AO, welds and all original vertices are retained.
const {min,max,floor,abs,sqrt}=Math
const skip=new Set(['carp','pool','fallen','cascade','filaments','spume','veil','flapLight','membrane','windscreen'])
function parcel(o){
 const g=o.geometry,p=g.attributes.position.array,indices=g.index.array
 if(movingHoist(o.userData.source)||skip.has(o.userData.surface)||o.material.transparent||!o.matrixWorld.equals(identity)||
    o.userData.source==='sentinel'||o.userData.source==='millWheel'||o.userData.source==='calendar'||o.userData.source?.startsWith('vane')||g.groups.length||indices.length<3900)return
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
 const inv=1/(size*3),blocks=new Map(),ix=new Uint16Array(n)
 let num=0
 for(let j=0,i=0;j<indices.length;j+=3,i++){
    const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3
    const x=floor((p[a]+p[b]+p[c])*inv+127.5),y=floor((p[a+1]+p[b+1]+p[c+1])*inv+127.5),z=floor((p[a+2]+p[b+2]+p[c+2])*inv+127.5)
    const id=(x<<18)|(z<<9)|y
    let l=blocks.get(id)
    if(!l){
       const key=split(x)|(split(z)<<1)|(split(y)<<2)
       l={key,k:num++,count:0,start:0,end:0,x:Infinity,y:Infinity,z:Infinity,X:-Infinity,Y:-Infinity,Z:-Infinity}
       blocks.set(id,l)
    }
    ix[i]=l.k;l.count+=3
    l.x=min(l.x,p[a],p[b],p[c]);l.y=min(l.y,p[a+1],p[b+1],p[c+1]);l.z=min(l.z,p[a+2],p[b+2],p[c+2])
    l.X=max(l.X,p[a],p[b],p[c]);l.Y=max(l.Y,p[a+1],p[b+1],p[c+1]);l.Z=max(l.Z,p[a+2],p[b+2],p[c+2])
 }
 if(num===1||num>65534)return [base]
 const plan=Array.from(blocks.values()).sort((a,b)=>a.key-b.key)
 const start=new Uint32Array(num),copy=new indices.constructor(indices.length)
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
const identity=new T.Matrix4()
// The walk index addresses triangles by number, so zoning must happen
// first. Keep the draw intervals in the same order on both sides of the
// worker boundary. Only plain numbers need to accompany the geometry.
export function districtsOf(object){
 return object.children.map(o=>parcel(o)?.map(({begin,end,b})=>
    [begin,end,b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z])||null)
}
export function partitions(gl,object,eye,mirror){
 const frustum=new T.Frustum(),vp=new T.Matrix4()
 const parcels=new Map()
 const regions=object.parcels
 delete object.parcels
 for(const o of object.children){
    const part=regions?regions.get(o.geometry)?.map(([begin,end,x,y,z,X,Y,Z])=>({
       begin,end,b:new T.Box3(new T.Vector3(x,y,z),new T.Vector3(X,Y,Z))
    })):parcel(o)
    if(part){
       if(part[part.length-1].end!==o.geometry.index.count)throw Error('视野索引与模型不符 '+o.name)
       parcels.set(o,part)
    }
 }
 const shadowBounds=new T.Frustum()
 let camera=null,reflection=false,nearShadow=null,fresh=true
 // The shadow and whole-city passes continue to use the uncut draw range.
 function prepare(c){
    camera=c;fresh=true
    if(!c)return
    reflection=c===mirror
    c.updateMatrixWorld()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
 }
 const direct=gl.renderBufferDirect
 gl.renderBufferDirect=function(c,s,g,m,o,group){
    // The local sunlight camera covers just a few paving stones. Its
    // depth pass uses the same geometry ranges, with its own frustum.
    const depth=c===nearShadow
    if(depth&&fresh){
       shadowBounds.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
       fresh=false
    }
    const bounds=depth?shadowBounds:frustum
    const part=(c===camera||depth)&&!group?parcels.get(o):null
    if(!part)return direct.call(gl,c,s,g,m,o,group)
    const old=g.drawRange,first=old.start,count=old.count
    let begin=-1,last=0
    // Very small holes cost less than an additional state change.
    for(let i=0;i<part.length;i++){
       const k=part[i],box=k.b
       if(!depth&&reflection&&box.max.y<32.06||!bounds.intersectsBox(box))continue
       if(begin===-1)begin=k.begin
       else if(k.begin-last>7611){
          g.setDrawRange(begin,last-begin)
          direct.call(gl,c,s,g,m,o,group)
          begin=k.begin
       }
       last=k.end
    }
    if(begin!==-1){
       g.setDrawRange(begin,last-begin)
       direct.call(gl,c,s,g,m,o,group)
       g.setDrawRange(first,count)
    }
 }
 return Object.assign(prepare,{parcels,shadow(cam){nearShadow=cam}})
}
