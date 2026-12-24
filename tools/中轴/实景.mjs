// Sample the actual V3 bridge, threshold, and three standing figures in
// Node. No second copy of the city or actor models ships with the game.
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {workshop} from '../../v2/造型.js'
import {terrace} from '../../v2/上城.js'
import {sentinel,site} from '../../v2/园丁.js'
import {player,tailor} from '../../v2/旅人/players.js'
import {lighter,seam} from '../../v2/旅人/轻装.js'
import {gate,groundM,unitM,inPortal} from '../../v3/中轴.js'

function child(boy){
 const ao=new Uint8Array(readFileSync(new URL(boy?'../../v2/旅人/B.ao':'../../v2/旅人/A.ao',import.meta.url)))
 const packet=seam(lighter(tailor(boy),ao,.003))
 const nodes=[]
 const {link}=player({make({joints}){
   const link={}
   for(const {name,parent,pt} of joints){
     const o=link[name]=new T.Object3D()
     nodes.push(o);o.position.set(...pt)
     if(parent!==-1)link[parent].add(o)
   }
   return {link}
 }},boy,null,packet)
 link.neck.rotation.x=-.25
 link.waist.rotation.x=-.035
 link.root.updateMatrixWorld(true)
 const g=packet.body.geometry,{position,normal,links,glaze,jointMix}=g.attributes
 const p=new T.Vector3(),q=p.clone(),c=new T.Color(),colors=[]
 for(let i=0;i<position.count;i++){
   const m=nodes[links.getX(i)].matrixWorld
   const j=jointMix.getW(i),t=j<.5?0:Math.min(1,(j%1)/.99)
   p.fromBufferAttribute(position,i)
   if(t)q.fromBufferAttribute(jointMix,i).negate().add(p).applyMatrix4(nodes[Math.floor(j)].matrixWorld)
   p.applyMatrix4(m)
   if(t)p.lerp(q,t)
   position.setXYZ(i,p.x,p.y,p.z)
   p.fromBufferAttribute(normal,i).transformDirection(m);normal.setXYZ(i,p.x,p.y,p.z)
   c.setRGB(glaze.getX(i),glaze.getY(i),glaze.getZ(i),T.SRGBColorSpace)
   colors.push(c.r,c.g,c.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeBoundingBox();g.translate(0,-g.boundingBox.min.y,0)
 return [new T.Mesh(g)]
}
function keeper(){
 const root=new T.Group()
 sentinel(root)
 const low=new T.Box3().setFromObject(root).min.y
 for(const o of root.children)o.geometry.translate(-site.x,-low,-site.z).rotateY(-site.yaw).scale(unitM,unitM,unitM)
 return root.children
}
const palette={
 ivory:0xe4dab5,chalk:0xeadfca,stone:0xb6b794,paver:0xe1d19d,oldPaving:0xb1aa86,
 oldGold:0xbd7933,harbour:0x544939,inlay:0xe3b963,bronze:0x765a37,patina:0x659081,
 lawn:0x659547,bush:0x366440,stem:0x726548,fir:0x356449,path:0xe2cc99,grout:0x928461,
 recess:0x324137,tarn:0x226578,silt:0x264347,facing:0xaea981,oldpane:0x304a51,
 skypane:0x659699,gloom:0x2c3b41,moorRail:0xc1a76a,roof:0x96512b,umber:0x76492f
}
function pack(meshes,street=false){
 const bytes=[],indices=[],p=new T.Vector3(),n=new T.Vector3(),c=new T.Color()
 // Fixed vertex record: signed millimetres for people, centimetres for
 // architecture, then normals (signed bytes) and linear vertex colours.
 const scale=street?100:1000
 for(const {geometry:g,userData:data} of meshes){
   const {position,normal,color}=g.attributes,face=g.index.array,local=new Map()
   const tint=new T.Color(palette[data.surface]??0xbba77e)
   function write(i){
     if(local.has(i))return local.get(i)
     const k=bytes.length/12;local.set(i,k)
     p.fromBufferAttribute(position,i)
     if(street){
       p.multiplyScalar(unitM);p.y-=groundM
       // End the water underneath the last high tread of the crossing.
       // The original water spans large triangles across the rear lining.
       const [u,d]=inPortal(p.x,p.z)
       if(data.surface==='tarn'&&d> -3.2&&Math.abs(u)<43){
         p.x+=(d+3.2)*Math.sin(gate.angle)
         p.z+=(d+3.2)*Math.cos(gate.angle)
       }
     }
     n.fromBufferAttribute(normal,i)
     if(color)c.fromBufferAttribute(color,i)
     else c.copy(tint)
     for(const q of p.toArray()){
       const v=Math.round(scale*q)
       if(!(Math.abs(v)<32768))throw Error('Vertex out of range')
       bytes.push(v&255,(v>>8)&255)
     }
     for(const q of n.toArray())bytes.push(Math.round(q*127)&255)
     for(const q of c.toArray())bytes.push(Math.min(255,Math.round(q*255)))
     return k
   }
   for(let j=0;j<face.length;j+=3){
      if(street){
        const i=face[j],x=position.getX(i)*unitM,z=position.getZ(i)*unitM
        const [u,s]=inPortal(x,z)
        if(data.source==='tide'&&data.surface!=='tarn'&&s>-.4&&Math.abs(u)<7)continue
        if((s>4&&Math.abs(u)<12&&data.surface!=='tarn')||s>27||s< -61||Math.abs(u)>47)continue
      }
      indices.push(write(face[j]),write(face[j+1]),write(face[j+2]))
   }
 }
 const header=new Uint32Array([scale,bytes.length/12,indices.length])
 return gzipSync(Buffer.concat([Buffer.from(header.buffer),Buffer.from(bytes),Buffer.from(new Uint32Array(indices).buffer)])).toString('base64')
}
export function sample(){
 const w=workshop();terrace(w)
 const meshes=w.finish().children.filter(o=>/^(tower(12|13|17)|tide|garden)$/.test(o.userData.source))
 if(!meshes.some(o=>o.userData.source==='tower12'))throw Error(gate.name)
 return [pack(meshes,true),pack(keeper()),pack(child(false)),pack(child(true))]
}
