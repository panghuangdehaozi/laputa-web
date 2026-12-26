import {Box3,Frustum,Matrix4,Vector4} from 'three'

// Only the empty airframe on the compass enters the city's static sun
// map. A takeoff changes a few texels at the tower, never the full atlas.
// Redraw every caster along these rays so the deck reappears underneath.
export function berthShadow(object,shadow){
 const pad=new Box3()
 for(const mesh of object.children){
    if(mesh.userData.source!=='flapter'||!mesh.castShadow)continue
    const g=mesh.geometry
    if(!g.boundingBox)g.computeBoundingBox()
    pad.union(g.boundingBox)
 }
 const area=new Box3(),previous=new Vector4()
 const tile={clip:new Matrix4(),bounds:new Frustum()}
 let active=null
 function begin(){
    const {map,camera}=shadow
    if(!map||pad.isEmpty()||map.scissorTest||camera.userData.windowClip||active)return false
    const {width:w,height:h}=map
    area.copy(pad).applyMatrix4(shadow.matrix)
    // Two whole texels outside the footprint include the raster edge.
    const x=Math.max(0,Math.floor(area.min.x*w)-2),y=Math.max(0,Math.floor(area.min.y*h)-2)
    const dx=Math.min(w,Math.ceil(area.max.x*w)+2)-x,dy=Math.min(h,Math.ceil(area.max.y*h)+2)-y
    if(dx<=0||dy<=0)return false
    // Leave the actual light and viewport alone. The extra frustum is
    // for draw selection only, so texels match a complete shadow pass.
    tile.clip.set(w/dx,0,0,(w-2*x-dx)/dx, 0,h/dy,0,(h-2*y-dy)/dy, 0,0,1,0, 0,0,0,1)
       .multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
    tile.bounds.setFromProjectionMatrix(tile.clip)
    camera.userData.windowClip=tile
    active=map
    previous.copy(map.scissor)
    map.scissor.set(x,y,dx,dy)
    map.scissorTest=true
    return true
 }
 function end(){
    if(!active)return
    shadow.camera.userData.windowClip=null
    active.scissor.copy(previous)
    active.scissorTest=false
    active=null
 }
 return {begin,end}
}
