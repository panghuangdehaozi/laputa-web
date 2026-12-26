import {Vector3,Box3} from 'three'

// One scene unit is ten metres. For a flight over open water we need no
// extra mesh, no baked navigation map and no second copy of the buildings.
// Clip only the triangles along the route into 40 cm cells. The 3D distance
// field is continuous between tiles and resolves arches and open shafts.
const {min,max,floor,sqrt,ceil,abs}=Math
const density=25,edge=16,padding=6,width=edge+padding*2,plane=width*width
const reach=padding*padding,far=padding/density
const soft=new Set(('pollen frond tuft twigs spume spray springVein pad petal corolla fallen cascade filaments carp veil sprigs splash moss moor flotsam haze').split(' '))
const largeKey=(x,y,z)=>x+1024*(y+1024*z)
const delta=new Float32Array(reach+1)
for(let i=0;i<=reach;i++)delta[i]=sqrt(i)/density
function clip(poly,n,out,axis,start,sign){
 let k=0,i=n-3
 for(let j=0;j<n;i=j,j+=3){
    const a=(poly[i+axis]-start)*sign,b=(poly[j+axis]-start)*sign
    if((a<0)!==(b<0)){
       const t=a/(a-b)
       out[k++]=poly[i]+(poly[j]-poly[i])*t
       out[k++]=poly[i+1]+(poly[j+1]-poly[i+1])*t
       out[k++]=poly[i+2]+(poly[j+2]-poly[i+2])*t
    }
    if(b>=0){out[k++]=poly[j];out[k++]=poly[j+1];out[k++]=poly[j+2]}
 }
 return k
}

export function airspace(object,parcels=new Map(),moving=null){
 const bins=[],regions=new Map(),cache=new Map()
 const p0=new Vector3(),p1=new Vector3(),bounds=new Box3(p0,p1)
 const flat=new Float64Array(9),zLo=new Float64Array(24),zHi=zLo.slice(),yLo=zLo.slice(),yHi=zLo.slice()
 const field=new Uint8Array(plane*width)
 const rows=new Uint8Array(width)
 let scale=null,offset=0,hidden=false,anchor=-1,nTiles=0,nRegions=0,nTest=0
 let hull=null,links=null,launch=null
 function add(group,aux=false){
    for(const o of group.children){
       const {source,surface,foliage}=o.userData
       if(soft.has(surface)||foliage&&surface!=='bark'||source==='figures'||source==='flapter'||source==='calendar'||source==='millWheel')continue
       const crown=source==='crown'||source==='canopy'||source==='boughs'
       const g=o.geometry
       if(!g?.index)continue
       if(!g.boundingBox)g.computeBoundingBox()
       const ix=g.index.array,p=g.attributes.position.array
       const spans=parcels.get(o)||[{begin:0,end:ix.length,b:g.boundingBox}]
       for(const {begin,end,b} of spans)bins.push({ix,p,begin,end,b,crown,aux,ship:source==='ship'})
    }
 }
 add(object)
 // Beyond each open sill is a reserved volume with no rooms yet. Keep
 // the inspection camera on the exterior side of the twilight falloff.
 const exterior=object.children.some(o=>o.userData.source==='dockReturns')
 function layers(extra=null,dy=0,noTree=false){
    // Moving hull and gangways have their own reusable distance fields.
    // Do not invalidate every cached tile in the city on each lift tick.
    if(extra?.arrival)dy=0
    if(extra===scale&&dy===offset&&noTree===hidden)return
    if(extra!==scale){
       if(anchor<0)anchor=bins.length
       bins.length=anchor
       hull=links=null
       if(extra?.arrival){
          const parts=key=>({children:extra.children.filter(m=>m.userData.source===key)})
          hull=airspace(parts('ship'));links=airspace(parts('gangways'))
          add(parts('quayPath'))
       }else if(extra)add(extra,true)
    }
    offset=dy;scale=extra;hidden=noTree
    regions.clear();cache.clear();launch=null
 }
 // Four tiles share the same broad-phase search. Retain indices only.
 function region(i,j,k){
    const id=largeKey(i,j,k)
    const saved=regions.get(id)
    if(saved)return saved
    const span=edge*4/density,r=padding/density
    const x=i*span-r,y=j*span-r,z=k*span-r
    const X=(i+1)*span+r,Y=(j+1)*span+r,Z=(k+1)*span+r
    const hits=[]
    for(const {ix,p,begin,end,b,crown,aux,ship} of bins){
       if(crown&&hidden||aux&&!ship&&offset!==0)continue
       const dy=ship?offset:0,lo=y-dy,hi=Y-dy
       p0.set(x,lo,z);p1.set(X,hi,Z)
       if(!b.intersectsBox(bounds))continue
       const valid=[]
       for(let l=begin;l<end;l+=3){
          const a=ix[l]*3,b=ix[l+1]*3,c=ix[l+2]*3
          if(max(p[a],p[b],p[c])<x||min(p[a],p[b],p[c])>X||
             max(p[a+2],p[b+2],p[c+2])<z||min(p[a+2],p[b+2],p[c+2])>Z||
             max(p[a+1],p[b+1],p[c+1])<lo||min(p[a+1],p[b+1],p[c+1])>hi)continue
          valid.push(l)
       }
       if(valid.length)hits.push({ix,p,dy,list:Uint32Array.from(valid)})
    }
    if(regions.size>=36)regions.delete(regions.keys().next().value)
    regions.set(id,hits);nRegions++
    return hits
 }
 // Slice the triangle along Z, then each slab along Y. The interval in X
 // covers even thin rails and oblique roofs. Avoid marking their whole box.
 function raster(a,b,c,p,dy,x,y,z){
    let Z0=min(p[a+2],p[b+2],p[c+2])*density-z
    let Z1=max(p[a+2],p[b+2],p[c+2])*density-z
    if(Z1<0||Z0>=width)return false
    if(max(p[a],p[b],p[c])*density<x||min(p[a],p[b],p[c])*density>=x+width)return false
    y-=dy*density
    if(max(p[a+1],p[b+1],p[c+1])*density<y||min(p[a+1],p[b+1],p[c+1])*density>=y+width)return false
    for(let j=0;j<9;j+=3){
       const s=j===0?a:j===3?b:c
       flat[j]=p[s]*density-x;flat[j+1]=p[s+1]*density-y;flat[j+2]=p[s+2]*density-z
    }
    for(let k=max(0,floor(Z0));k<=min(width-1,floor(Z1));k++){
       const n=clip(flat,9,zLo,2,k,1)
       if(n===0)continue
       const m=clip(zLo,n,zHi,2,k+1,-1)
       let l=width,h=-1
       for(let t=1;t<m;t+=3){l=min(l,zHi[t]);h=max(h,zHi[t])}
       for(let j=max(0,floor(l));j<=min(width-1,floor(h));j++){
          const s=clip(zHi,m,yLo,1,j,1)
          if(s===0)continue
          const end=clip(yLo,s,yHi,1,j+1,-1)
          let left=width,right=-1
          for(let t=0;t<end;t+=3){left=min(left,yHi[t]);right=max(right,yHi[t])}
          const base=j*width+k*plane
          for(let i=max(0,floor(left));i<=min(width-1,floor(right));i++)field[base+i]=0
       }
    }
    return true
 }
 function transform(start,step){
    for(let i=0;i<width;i++)rows[i]=field[start+i*step]
    for(let i=padding;i<width-padding;i++){
       let d=rows[i]
       for(let j=1;j*j<d;j++)d=min(d,min(rows[i-j],rows[i+j])+j*j)
       field[start+i*step]=d
    }
 }
 function bake(i,j,k){
    const candidates=region(i>>6,j>>6,k>>6)
    if(!candidates.length)return null
    field.fill(reach)
    const x=i-padding,y=j-padding,z=k-padding
    let any=false
    for(const {ix,p,dy,list} of candidates){
       nTest+=list.length
       for(let t of list)if(raster(ix[t]*3,ix[t+1]*3,ix[t+2]*3,p,dy,x,y,z))any=true
    }
    if(!any)return null
    const tile=new Uint8Array(edge**3)
    for(let s=0;s<field.length;s+=width)transform(s,1)
    for(let s=0;s<width;s++)for(let u=padding;u<padding+edge;u++)transform(s*plane+u,width)
    for(let t=0;t<edge;t++)for(let u=0;u<edge;u++){
       const base=(t+padding)*width+u+padding
       transform(base,plane)
       for(let v=0;v<edge;v++)tile[v*256+t*16+u]=field[(v+padding)*plane+base]
    }
    return tile
 }
 // A takeoff over a tile corner can touch eight cold tiles in one frame.
 // Centre one more tile on the caller, on the same voxel lattice. Keep
 // its padded volume inside the broad phase that supplied its triangles.
 // Only static distance is cached. Ships and the keeper still move.
 function origin(v){
    const cell=floor(v*density),lo=cell&~63
    return max(lo,min(lo+64-edge,cell-(edge>>1)))
 }
 function primeLaunch(X,Y,Z){
    if(abs(X)>61||abs(Z)>61||Y>86||Y< -53)return
    // Relative to the ground, skids start at +.078 and a fully raised
    // envelope reaches +.633 after the .36 vertical clearance sweep.
    const x=origin(X),y=origin(Y+.36),z=origin(Z)
    if(launch&&x===launch.x&&y===launch.y&&z===launch.z)return
    // Repeated boardings often have all regular tiles in memory already.
    let missing=0
    for(let i=x>>4;i<=((x+15)>>4);i++)for(let j=y>>4;j<=((y+15)>>4);j++)for(let k=z>>4;k<=((z+15)>>4);k++){
       if(!cache.has(largeKey(i,j,k)))missing++
    }
    if(missing<2)return
    launch={x,y,z,tile:bake(x,y,z)};nTiles++
 }
 function sample(x,y,z){
    if(launch){
       const a=x-launch.x,b=y-launch.y,c=z-launch.z
       if(((a|b|c)&~15)===0)return launch.tile?delta[launch.tile[a+16*b+256*c]]:far
    }
    const i=x>>4,j=y>>4,k=z>>4,id=largeKey(i,j,k)
    let tile=cache.get(id)
    if(tile===undefined){
       tile=bake(i*edge,j*edge,k*edge);nTiles++
       if(cache.size>=1536)cache.delete(cache.keys().next().value)
       cache.set(id,tile)
    }
    return tile?delta[tile[(x&15)+16*(y&15)+256*(z&15)]]:far
 }
 function at(X,Y,Z){
    if(abs(X)>61||abs(Z)>61||Y>86||Y< -53)return far
    const x=X*density-.5,y=Y*density-.5,z=Z*density-.5
    const i=floor(x),j=floor(y),k=floor(z),u=x-i,v=y-j,w=z-k
    let solid=(1-w)*((1-v)*((1-u)*sample(i,j,k)+u*sample(i+1,j,k))+v*((1-u)*sample(i,j+1,k)+u*sample(i+1,j+1,k)))+
       w*((1-v)*((1-u)*sample(i,j,k+1)+u*sample(i+1,j,k+1))+v*((1-u)*sample(i,j+1,k+1)+u*sample(i+1,j+1,k+1)))
    if(hull&&abs(X)<16.3&&Z< -32.7&&Z> -43.2){
       const {dy,dz}=scale.arrival
       if(abs(Y-dy)<4.84)solid=min(solid,hull.at(X,Y-dy,Z))
       if(dy===0&&abs(Y-1.25)<.61)solid=min(solid,links.at(X,Y,Z-dz))
    }
    if(moving)solid=min(solid,moving(X,Y,Z))
    if(!exterior||Y<.52||Y>31.8||X*X+Z*Z>900)return solid
    const radius=sqrt(X*X+Z*Z)
    return min(solid,max(radius-28.688,.77-Y,Y-30.1),max(radius-29.677,22.91-Y,Y-31.534))
 }
 const a=new Vector3(),n=new Vector3(),step=new Vector3()
 function normal({x,y,z}){
    const h=.019
    return n.set(at(x+h,y,z)-at(x-h,y,z),at(x,y+h,z)-at(x,y-h,z),at(x,y,z+h)-at(x,y,z-h)).normalize()
 }
 const dist=({x,y,z})=>at(x,y,z)
 function fit(p,r=.052){
    for(let i=0;i<9;i++){
       const gap=r-dist(p)
       if(gap<.0004)return true
       p.addScaledVector(normal(p),gap+.001)
    }
    return dist(p)>=r-.002
 }
 // A short swept step slides along an oblique surface at any frame rate.
 function move(p,v,r=.051){
    if(v.lengthSq()<1e-12)return false
    let count=ceil(v.length()/.026),hit=false
    step.copy(v).divideScalar(count)
    for(let i=0;i<count;i++){
       a.copy(p).add(step)
       const d=dist(a)
       if(d>=r){p.copy(a);continue}
       hit=true
       const current=dist(p)
       if(d>current){p.copy(a);continue}
       const grad=normal(p),toward=grad.dot(step)
       if(toward<0)a.addScaledVector(grad,-toward)
       const next=dist(a)
       if(next<r)a.addScaledVector(normal(a),r-next+.0003)
       if(dist(a)>=min(r-.0006,current-.00001))p.copy(a)
    }
    return hit
 }
 function beam(p,axis,limit,r=.044){
    let d=0
    while(d<limit){
       const gap=at(p.x+axis.x*d,p.y+axis.y*d,p.z+axis.z*d)-r
       if(gap<.0016)break
       d+=max(.0056,gap*.789)
    }
    return min(limit,d)
 }
 const stats=()=>({tiles:nTiles,regions:nRegions,tested:nTest})
 return {at,dist,fit,move,normal,beam,layers,primeLaunch,stats}
}
