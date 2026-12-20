// Keep positions lossless. Partition triangles in their original order at
// the unsigned-short boundary. The vertex remap copies every attribute
// together, so a UV seam or a painted colour split is never collapsed.
const types={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}
const comps={VEC2:2,VEC3:3,VEC4:4,SCALAR:1}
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
 const bytes=[]
 let length=0
 const append=(buf,step,info)=>{
    const block=Buffer.from(buf.buffer,buf.byteOffset,buf.byteLength)
    const desc={buffer:0,byteOffset:length,byteLength:block.length,target:step?34962:34963}
    if(step)desc.byteStride=step
    const bufferView=json.bufferViews.push(desc)-1
    bytes.push(block)
    const pad=(4-block.length%4)%4
    if(pad)bytes.push(Buffer.alloc(pad))
    length+=block.length+pad
    return json.accessors.push({...info,bufferView})-1
 }
 const stats={vertices:0,extra:0,parts:0,triangles:0,packedUVs:0}
 for(const mesh of json.meshes){
    const primitives=[]
    for(const primitive of mesh.primitives){
       const binding=Object.entries(primitive.attributes).map(([k,i])=>[k,input(i)])
       const idx=input(primitive.indices)
       const count=attrs[primitive.attributes.POSITION].count
       stats.vertices+=count
       const slots=new Uint32Array(count)
       const src=new Uint32Array(Math.min(count,65535))
       const index=new Uint16Array(Math.min(196608,idx.x.length))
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
       for(let i=0;i<idx.x.length;i+=3){
          if(size>65532){
             let extra=0
             for(let j=0;j<3;j++)if(!slots[idx.x[i+j]])extra++
             if(size+extra>65535)flush()
          }
          if(N+3>stream.length){
             const tmp=new Uint16Array(stream.length*2)
             tmp.set(stream);stream=tmp
          }
          for(let d=0;d<3;d++){
             const key=idx.x[i+d]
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
