import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

// Independent portable preview. No city generator, uniforms or custom materials.
window.importGLB=async()=>{
 const file=document.querySelector('input').files[0]
 const data=await file.arrayBuffer()
 const {scene}=await new GLTFLoader().parseAsync(data,'')
 scene.updateMatrixWorld(true)
 const all=new T.Box3().setFromObject(scene)
 const planted=new T.Box3(),rock=new T.Box3(),box=new T.Box3(),outfall=new T.Box3(),wall=new T.Box3()
 scene.traverse(o=>{
   if(!o.isMesh)return
   const ext=new T.Box3().setFromObject(o)
   const source=o.userData.source??o.parent.userData.source
   if(source==='hangingGarden')planted.union(ext);else rock.union(ext)
   if(['cascade','filaments','spume'].includes(o.material.name))outfall.union(ext)
   else box.union(ext)
   if(['outerEast','outerWest'].includes(o.userData.source??o.parent.userData.source)&&['wall','pier'].includes(o.material.name))wall.union(ext)
 })
 const span=b=>b.getSize(new T.Vector3()).toArray()
 const height=box.max.y-box.min.y
 const markers=scene.getObjectByName('Reserved_Entries')
 const size=box.getSize(new T.Vector3()).toArray()
 let faces=0,meshes=0
 const names=[],textures=new Set()
 scene.traverse(o=>{
   if(!o.isMesh)return
   if(!o.geometry.index||!o.geometry.attributes.position||!o.geometry.attributes.color)throw Error('Missing mesh attribute: '+o.name)
   if(o.material.map?.image?.width>0)textures.add(o.material.map)
   if(o.material.userData.mapId&&(!o.material.map||o.material.map.image.width<1))throw Error('Bad image: '+o.name)
   meshes++;faces+=o.geometry.index.count/3
   names.push(o.material.name)
 })
 const entries=markers.children.map(o=>({
    id:o.name,at:o.getWorldPosition(new T.Vector3()).toArray(),w:o.userData.widthM
 }))
 const ambient=new T.HemisphereLight(0xfff6d7,0xabc8fb,1.84)
 const sun=new T.DirectionalLight(0xfff3d9,2.69)
 sun.position.set(2000,1800,500)
 const fill=new T.DirectionalLight(0xd4ebff,1.1)
 fill.position.set(-200,1000,-900)
 scene.add(ambient,sun,fill)
 const canvas=document.getElementById('test')
 const gl=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
 gl.setSize(1380,1140,false)
 gl.setClearColor(0xd4e0df)
 const cam=new T.OrthographicCamera(-670,670,555,-555,1,5600)
 cam.position.set(800,583,1990);cam.lookAt(0,141,0)
 gl.render(scene,cam)
 const image=canvas.toDataURL('image/jpeg',.96).split(',')[1]
 const err=gl.getContext().getError()
 gl.dispose()
 const collected=[]
 scene.traverse(o=>{if(/^Tower_[0-9]{2}$/.test(o.name))collected.push(o)})
 const towerCount=collected.length
 const pivotsOK=collected.every(o=>Math.abs(o.getWorldPosition(new T.Vector3()).y-320)<.01&&o.children.length>=3&&o.children.every(q=>q.isMesh))
 return {towerCount,pivotsOK,all:span(all),rock:span(rock),lip:planted.max.x,stem:planted.min.x,outfall:span(outfall),wall:span(wall),size,entries,faces,meshes,names:[...new Set(names)],textures:textures.size,height,image,err}
}