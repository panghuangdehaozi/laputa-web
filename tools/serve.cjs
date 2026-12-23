const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {once}=require('node:events')
const root=path.resolve(__dirname,'../dist')
const rules=fs.readFileSync(path.join(root,'_headers'),'utf8').trim().split(/\r?\n(?=\/)/).map(block=>{
  const [pattern,...rows]=block.split(/\r?\n/)
  return {pattern,rows:rows.map(row=>row.trim()).filter(row=>row && !row.startsWith('!'))}
})
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',webp:'image/webp',mp3:'audio/mpeg',bin:'application/octet-stream',txt:'text/plain; charset=utf-8'}
const port=Number(process.env.PORT || 4173)
function serve(req,res){
  const uri = new URL(req.url,'http://localhost').pathname
  const name=uri==='/'?'/index.html':uri
  if (!/^\/(index\.html|credits\.txt|assets\/[a-f0-9]{20}\.(webp|bin|mp3|js))$/.test(name)) return res.writeHead(404).end()
  const file=path.join(root,name)
  if(!fs.existsSync(file))return res.writeHead(404).end()
  for(const {pattern,rows} of rules){
    if(pattern.endsWith('*')?uri.startsWith(pattern.slice(0,-1)):uri===pattern)
      for(const row of rows){const i=row.indexOf(':');res.setHeader(row.slice(0,i),row.slice(i+1).trim())}
  }
  res.setHeader('Content-Type',types[path.extname(name).slice(1)])
  res.setHeader('Content-Length',fs.statSync(file).size)
  fs.createReadStream(file).pipe(res)
}
module.exports=()=>http.createServer(serve)
// Some Windows machines allocate low ephemeral ports (including 4045),
// which Chrome rejects before making a request. Bind a dynamic high port
// for each test. The regular preview still honours PORT or uses 4173.
module.exports.forTest=async()=>{
  const http=module.exports()
  for(let attempt=0;;attempt++){
    try{
      http.listen(49152+Math.floor(Math.random()*16384),'127.0.0.1')
      await once(http,'listening')
      return http
    }catch(e){
      if(attempt>=7||!['EACCES','EADDRINUSE'].includes(e.code))throw e
    }
  }
}
if(require.main===module)module.exports().listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
