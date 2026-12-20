// Keep positions lossless. Partition triangles in their original order at
// the unsigned-short boundary. The vertex remap copies every attribute
// together, so a UV seam or a painted colour split is never collapsed.
const types={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}
const comps={VEC2:2,VEC3:3,VEC4:4,SCALAR:1}
// Some of the individually modelled faces share every attribute. Hash the
// position, then compare all attribute bytes, including tint and UV seams.
// Work on a new stream: a glTF index accessor may have several consumers.
function weld(binding,idx,count){
 const words=binding.map(([,v])=>{
   if(v.x.byteOffset%4||v.x.byteLength%(4*count))throw Error('Unsupported vertex alignment')
   return [new Uint32Array(v.x.buffer,v.x.byteOffset,v.x.byteLength/4),v.x.byteLength/(4*count)]
 })
 const p=binding.find(([sem])=>sem==='POSITION')[1].x
 const pos=new Uint32Array(p.buffer,p.byteOffset,p.length)
 let cap=1
 while(cap<count*2)cap*=2
 const head=new Uint32Array(cap),next=new Uint32Array(count),remap=new Uint32Array(count)
 let matches=0
 for(let i=0;i<count;i++){
    const a=3*i
    const h=Math.imul(14943761,pos[a])^Math.imul(17597,pos[a+1])^Math.imul(213071,pos[a+2])
    const bucket=(h^h>>>16)&(cap-1)
    let j=head[bucket]-1
    candidates:for(;j>=0;j=next[j]-1){
       for(let k=0;k<words.length;k++){
          const x=words[k][0],n=words[k][1]
          for(let d=0;d<n;d++)if(x[i*n+d]!==x[j*n+d])continue candidates
       }
       break
    }
    if(j<0){
       next[i]=head[bucket];head[bucket]=i+1
       remap[i]=i
    }else{remap[i]=j;matches++}
 }
 if(!matches)return idx
 const result=new idx.constructor(idx.length)
 for(let i=0;i<idx.length;i++){
    const j=idx[i]
    if(j>=count)throw Error('Vertex index outside its primitive')
    result[i]=remap[j]
 }
 return result
}
module.exports=function repack(json,source){
 const views=json.bufferViews,attrs=json.accessors
 json.accessors=[]
 json.bufferViews=[]
 const input=index=>{
    const a=attrs[index],k=views[a.bufferView]
    const C=types[a.componentType],n=comps[a.type]
    if(!C||!n||k.byteStride&&k.byteStride!==C.BYTES_PER_ELEMENT*n)throw Error('Unsupported attribute layout '+index)
    const x=new C(source.buffer,source.byteOffset+(k.byteOffset||0)+(a.byteOffset||0),a.count*n)
    return {x,n,a}
 }
 const bytes=[],topologies=new Map()
 let length=0
 const append=(buf,step,info)=>{
    const block=Buffer.from(buf.buffer,buf.byteOffset,buf.byteLength)
    // Repeated arrays of leaves and tufts often have identical topology.
    // Reuse only the index accessor; geometry and materials stay separate.
    let key
    if(!step){
       key=info.count+'/'+info.max[0]
       const saved=topologies.get(key)
       if(saved?.block.equals(block)){
           stats.reusedBytes+=block.length
           return saved.index
       }
       topologies.set(key,{block,index:json.accessors.length})
    }
    const desc={buffer:0,byteOffset:length,byteLength:block.length,target:step?34962:34963}
    if(step)desc.byteStride=step
    const bufferView=json.bufferViews.push(desc)-1
    bytes.push(block)
    const pad=(4-block.length%4)%4
    if(pad)bytes.push(Buffer.alloc(pad))
    length+=block.length+pad
    return json.accessors.push({...info,bufferView})-1
 }
 const stats={vertices:0,extra:0,parts:0,triangles:0,packedUVs:0,reusedBytes:0}
 for(const mesh of json.meshes){
    const primitives=[]
    for(const primitive of mesh.primitives){
       const binding=Object.entries(primitive.attributes).map(([k,i])=>[k,input(i)])
       const count=attrs[primitive.attributes.POSITION].count
       const ids=weld(binding,input(primitive.indices).x,count)
       stats.vertices+=count
       const slots=new Uint32Array(count)
       const src=new Uint32Array(Math.min(count,65535))
       const index=new Uint16Array(Math.min(196608,ids.length))
       let stream=index
       let size=0,N=0,emitted=0
       function flush(){
          if(!N)return
          const attributes={}
          for(const [sem,{n,a,x:old}] of binding){
             let info={type:a.type,count:size,componentType:a.componentType}
             if(a.normalized)info.normalized=true
             let dst
             if(sem==='NORMAL'){
                // Signed unit normals with four-byte alignment. The error is
                // under half a degree, including fine veins and close stone.
                info.componentType=5120;info.normalized=true
                dst=new Int8Array(4*size)
                for(let k=0;k<size;k++){
                   const i=src[k]*3
                   const x=old[i],y=old[i+1],z=old[i+2]
                   const scale=127/Math.sqrt(x*x+y*y+z*z)
                   if(!Number.isFinite(scale))throw Error('Invalid normal')
                   dst[4*k]=Math.round(x*scale)
                   dst[4*k+1]=Math.round(y*scale)
                   dst[4*k+2]=Math.round(z*scale)
                }
             }else if(sem==='TEXCOORD_0'&&a.min?.every(q=>q>=0)&&a.max?.every(q=>q<=1)){
                info.componentType=5123;info.normalized=true
                dst=new Uint16Array(size*2)
                for(let i=0;i<size;i++){
                   dst[2*i]=Math.round(old[src[i]*2]*65535)
                   dst[2*i+1]=Math.round(old[src[i]*2+1]*65535)
                }
                stats.packedUVs+=size
             }else if(sem==='POSITION'){
                const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
                dst=new Float32Array(size*3)
                for(let i=0;i<size;i++)for(let d=0;d<3;d++){
                   const w=old[3*src[i]+d]
                   min[d]=Math.min(min[d],w);max[d]=Math.max(max[d],w)
                   dst[3*i+d]=w
                }
                info.min=min;info.max=max
             }else{
                dst=new old.constructor(size*n)
                for(let i=0;i<size;i++)for(let j=0;j<n;j++)dst[n*i+j]=old[n*src[i]+j]
             }
             attributes[sem]=append(dst,dst.byteLength/size,info)
          }
          const indices=append(stream.slice(0,N),0,{type:'SCALAR',componentType:5123,count:N,min:[0],max:[size-1]})
          primitives.push({...primitive,attributes,indices})
          for(let k=0;k<size;k++)slots[src[k]]=0
          stats.parts++
          stats.triangles+=N/3;emitted+=size
          N=size=0
       }
       for(let i=0;i<ids.length;i+=3){
          if(size>65532){
             let extra=0
             for(let j=0;j<3;j++)if(!slots[ids[i+j]])extra++
             if(size+extra>65535)flush()
          }
          if(N+3>stream.length){
             const tmp=new Uint16Array(stream.length*2)
             tmp.set(stream);stream=tmp
          }
          for(let d=0;d<3;d++){
             const key=ids[i+d]
             if(key>=count)throw Error('Vertex index outside its primitive')
             if(!slots[key]){
                src[size]=key;slots[key]=++size
             }
             stream[N++]=slots[key]-1
          }
       }
       flush();stats.extra+=emitted-count
    }
    mesh.primitives=primitives
 }
 for(const key of ['extensionsUsed','extensionsRequired'])json[key]=[...new Set([...(json[key]||[]),'KHR_mesh_quantization'])]
 json.buffers[0].byteLength=length
 console.log('GLB packing',stats,'MiB before / after',(source.byteLength/1048576).toFixed(1),(length/1048576).toFixed(1))
 return {bytes,length}
}
