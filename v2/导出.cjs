// Textures are packed into standard, self-contained GLB image bufferViews.
const fs=require('node:fs')
const align=buf=>Buffer.concat([buf,Buffer.alloc((4-buf.length%4)%4)])
module.exports=async function({nodeFile,out,src,sharp,maps,get}){
 const buffer=Buffer.from(await nodeFile('净空.js').file())
 const json=JSON.parse(buffer.toString('utf8',20,20+buffer.readUInt32LE(12)))
 const old=buffer.subarray(28+buffer.readUInt32LE(12))
 const packed=require('./压紧.cjs')(json,old)
 const bin=packed.bytes,used=new Map()
 let length=packed.length
 maps.silk=await require('./水帘.cjs')(sharp)
 json.images=[]
 json.textures=[]
 json.samplers=[{magFilter:9729,minFilter:9987,wrapS:33648,wrapT:33648},{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}]
 for(const mat of json.materials){
   const id=mat.extras.mapId
   if(!id)continue
   if(!used.has(id)){
     const pic=sharp(maps[id])
     const alpha=mat.alphaMode==='MASK'||id==='silk'
     const image=alpha?await pic.png({palette:true,quality:96,effort:5,colors:256}).toBuffer():await pic.removeAlpha().jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer()
     const view=json.bufferViews.push({buffer:0,byteOffset:length,byteLength:image.length})-1
     const source=json.images.push({name:id,mimeType:alpha?'image/png':'image/jpeg',bufferView:view})-1
     const location=json.textures.push({name:id,source,sampler:['bark','tile','stone','meadow','scumble'].includes(id)?1:0})-1
     used.set(id,location)
     bin.push(align(image));length+=bin.at(-1).length
   }
   mat.pbrMetallicRoughness.baseColorTexture={index:used.get(id)}
 }
 json.buffers[0].byteLength=length
 json.asset.generator='Laputa exterior / Three.js'
 let str=JSON.stringify(json)
 while(Buffer.byteLength(str)%4)str+=' '
 const head=Buffer.alloc(20),binHeader=Buffer.alloc(8),size=28+Buffer.byteLength(str)+length
 head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(size,8)
 head.writeUInt32LE(Buffer.byteLength(str),12);head.writeUInt32LE(0x4e4f534a,16)
 binHeader.writeUInt32LE(length,0);binHeader.writeUInt32LE(0x004e4942,4)
 const glb=Buffer.concat([head,Buffer.from(str),binHeader,...bin])
 if(glb.length!==size)throw Error('Invalid size')
 const file=out('拉普达_V2_整城外观.glb')
 fs.writeFileSync(file,glb)
 console.log('GLB',glb.length,'bytes,',json.images.length,'embedded textures,',json.materials.length,'materials.')
}