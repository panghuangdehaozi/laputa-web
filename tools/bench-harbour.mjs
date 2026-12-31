// One cold build per Node process so the high-water mark includes no
// previous city. Measure before hashing, transfer, posing or drawing.
import {createHash} from 'node:crypto'
import {buildPort} from '../v2/尺度.js'

const start=performance.now()
const {body,rows}=buildPort(true)
const ms=performance.now()-start
const peakKiB=process.resourceUsage().maxRSS
const people=body.children.find(o=>o.userData.source==='figures').geometry

// The generated arrays and animation marks must match on the same runtime.
const digest=createHash('sha256').update(JSON.stringify(rows))
for(const {geometry:g} of body.children){
   for(const a of Object.values(g.attributes))digest.update(a.array)
   digest.update(g.index.array)
}
console.log(JSON.stringify({ms:+ms.toFixed(2),peakMiB:+(peakKiB/1024).toFixed(2),
   passengers:rows.length,vertices:people.attributes.position.count,indices:people.index.count,
   sha256:digest.digest('hex')}))
