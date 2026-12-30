import {Box3,Sphere} from 'three'

// Model builders finish tightly packed XYZ positions. Three's generic
// sphere builder computes a second AABB, even directly after computing
// the first one. Reuse its centre and retain the exact farthest vertex.
export function measureBox(g){
 const p=g.attributes.position
 if(!p||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||
    !(p.array instanceof Float32Array)||g.morphAttributes.position){
    g.computeBoundingBox()
    return null
 }
 const a=p.array,box=g.boundingBox??=new Box3()
 let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity
 for(let i=0;i<a.length;i+=3){
    const u=a[i],v=a[i+1],w=a[i+2]
    x=Math.min(x,u);y=Math.min(y,v);z=Math.min(z,w)
    X=Math.max(X,u);Y=Math.max(Y,v);Z=Math.max(Z,w)
 }
 box.min.set(x,y,z);box.max.set(X,Y,Z)
 return a
}
export function measureBounds(g){
 const a=measureBox(g)
 if(!a){g.computeBoundingSphere();return}
 const sphere=g.boundingSphere??=new Sphere()
 const c=g.boundingBox.getCenter(sphere.center)
 let far=0
 for(let i=0;i<a.length;i+=3){
    const dx=a[i]-c.x,dy=a[i+1]-c.y,dz=a[i+2]-c.z
    far=Math.max(far,dx*dx+dy*dy+dz*dz)
 }
 sphere.radius=Math.sqrt(far)
}
