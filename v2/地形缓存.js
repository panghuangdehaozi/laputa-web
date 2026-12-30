// Only the two walk grids and four static light fields are persisted.
// One replaceable record per origin, independent of the journal.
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
 // Blob snapshots the live view synchronously, before the city worker
 // transfers its buffer. Leave differencing to the cache stream so that
 // handing over the city never waits for a second full-size grid.
 const gzip=new CompressionStream('gzip'),copy=new Blob([array])
 let offset=0,prev=0
 const stream=new ReadableStream({
    async pull(controller){
       if(offset===copy.size){controller.close();return}
       // Slice on word boundaries. Browser stream chunks need not be
       // aligned, and the first word still depends on the preceding slice.
       const end=Math.min(offset+512*1024,copy.size)
       const chunk=await copy.slice(offset,end).arrayBuffer()
       const words=new Uint32Array(chunk)
       for(let i=0;i<words.length;i++){
          const value=words[i]
          words[i]=value-prev
          prev=value
       }
       offset=end
       controller.enqueue(new Uint8Array(chunk))
    }
 }).pipeThrough(gzip)
 return new Response(stream).arrayBuffer()
}
export async function expandGrid(buffer){
 const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
 const data=new Uint32Array(await new Response(stream).arrayBuffer())
 for(let i=1;i<data.length;i++)data[i]+=data[i-1]
 return data
}
// Same layout as the four unsigned-byte textures in 静光. Keep a single
// gzip member. Its checksum and expected size must pass before upload.
const sizes={plan:768*768*4,wood:256*80*256,canopy:192*192*4,fans:512*512*4}
export function compressLight(wash){
 if(!wash)return
 const fields=[]
 for(const k in sizes){
    if(!(wash[k] instanceof Uint8Array)||wash[k].length!==sizes[k])return
    fields.push(wash[k])
 }
 // The live fields can be transferred as soon as the blob is made.
 const body=new Blob(fields).stream().pipeThrough(new CompressionStream('gzip'))
 return new Response(body).arrayBuffer()
}
export async function expandLight(buffer){
 if(!buffer)return
 const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
 const data=await new Response(stream).arrayBuffer()
 if(data.byteLength!==Object.values(sizes).reduce((a,b)=>a+b))return
 const wash={}
 let start=0
 for(const k in sizes){
    wash[k]=new Uint8Array(data,start,sizes[k])
    start+=sizes[k]
 }
 return wash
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
    const [walk,wash]=await Promise.all([transform(saved.walk,expandGrid),expandLight(saved.wash).catch(()=>{})])
    if(walk.berth||!walk.dock.berth||walk.dock.shore?.length!==131072)return
    for(const chart of [walk,walk.dock])for(const {offsets,ids} of [chart.fine,chart.wide]){
       if(!offsets.length||offsets[0]!==0||offsets.at(-1)!==ids.length)return
    }
    return {walk,wash}
 }catch{} // Private browsing, storage pressure or a damaged entry.
}
export async function saveSurvey(version,walk,wash){
 try{
    const [packed,light]=await Promise.all([transform(walk,compressGrid),compressLight(wash)])
    let bytes=packed.dock.shore.byteLength
    for(const chart of [packed,packed.dock])for(const part of [chart.fine,chart.wide])
       bytes+=part.ids.byteLength+part.offsets.byteLength
    const limit=20*1024*1024
    if(bytes<limit)await record({version,walk:packed,wash:light&&bytes+light.byteLength<limit?light:undefined})
 }catch{} // Saving is optional, and never delays entry.
}
