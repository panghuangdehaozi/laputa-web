// Only the two walk grids are persisted, never the gigabyte of generated
// meshes. One replaceable record per origin, independent of the journal.
// The hashed worker URL includes all its imports and changes with the model.
function record(value){
 return new Promise((resolve,reject)=>{
    const request=indexedDB.open('laputa-terrain',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('maps')
    request.onblocked=request.onerror=()=>reject(Error('Storage unavailable'))
    request.onsuccess=()=>{
       const db=request.result
       try{
          const tx=db.transaction('maps',value?'readwrite':'readonly'),store=tx.objectStore('maps')
          const job=value?store.put(value,'current'):store.get('current')
          tx.oncomplete=()=>resolve(job.result)
          tx.onabort=()=>reject(tx.error)
       }catch(e){reject(e)}
       finally{db.close()}
    }
 })
}

// Cell offsets are monotone, and triangle IDs within a cell are ordered.
// Unsigned adjacent differences compress well, including the high wall bit.
// Snapshot before transferring the live buffers to the renderer.
export function compressGrid(array){
 const delta=new Uint32Array(array.length)
 let prev=0
 for(let i=0;i<array.length;i++){
    const value=array[i]
    delta[i]=value-prev
    prev=value
 }
 const stream=new Blob([delta]).stream().pipeThrough(new CompressionStream('gzip'))
 return new Response(stream).arrayBuffer()
}
export async function expandGrid(buffer){
 const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
 const data=new Uint32Array(await new Response(stream).arrayBuffer())
 for(let i=1;i<data.length;i++)data[i]+=data[i-1]
 return data
}
async function transform(walk,convert){
 async function table(t){
    const [ids,offsets]=await Promise.all([convert(t.ids),convert(t.offsets)])
    return {ids,offsets}
 }
 async function chart({berth,count,names,shore,fine,wide}){
    const coast=shore?.slice()
    const [a,b]=await Promise.all([table(fine),table(wide)])
    return {berth,count,names,shore:coast,fine:a,wide:b}
 }
 const [upper,dock]=await Promise.all([chart(walk),chart(walk.dock)])
 return {...upper,dock}
}
export async function loadSurvey(version){
 try{
    const saved=await record()
    if(saved?.version!==version)return
    const walk=await transform(saved.walk,expandGrid)
    if(walk.berth||!walk.dock.berth||walk.dock.shore?.length!==131072)return
    for(const chart of [walk,walk.dock])for(const {offsets,ids} of [chart.fine,chart.wide]){
       if(!offsets.length||offsets[0]!==0||offsets.at(-1)!==ids.length)return
    }
    return walk
 }catch{} // Private browsing, storage pressure or a damaged entry.
}
export async function saveSurvey(version,walk){
 try{
    const packed=await transform(walk,compressGrid)
    let bytes=packed.dock.shore.byteLength
    for(const chart of [packed,packed.dock])for(const part of [chart.fine,chart.wide])
       bytes+=part.ids.byteLength+part.offsets.byteLength
    if(bytes<20*1024*1024)await record({version,walk:packed})
 }catch{} // Saving is optional, and never delays entry.
}
