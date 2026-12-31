import {movingHoist,lift} from '../云梯.js'
import {southMouth} from '../../v3/中轴.js'
import {carriage} from './云渡.js'
import {prospect} from '../西台.js'
import {bollards,berth as quay} from '../下城.js'
import {towers} from '../庭院.js'
import {corbeilles} from '../花境.js'
import {site} from '../园丁.js'
import {parked,occupiesPad} from '../停机坪.js'
import * as T from 'three'
import {quaySection,sectionY,accessible} from './岸线.js'
import {maxRise} from './pattern.js'
const {sin,cos,hypot,min,max,abs,floor,sqrt}=Math
const MASK=1048575,STRIDE=MASK+1
// Flat ranges in typed arrays avoid keeping half a million JS arrays alive.
function grid(xz,y,lo,hi,saved,box=null){
 const a=Math.ceil(58*xz),b=floor(lo*y),h=floor(hi*y)-b+1
 const l=box?floor(box[0]*xz):-a,r=box?floor(box[1]*xz)+1:a
 const f=box?floor(box[2]*xz):-a,t=box?floor(box[3]*xz)+1:a
 const width=r-l,depth=t-f
 const slots=width*depth*h+1
 if(saved&&saved.offsets?.length!==slots)throw Error('不匹配的地形索引')
 const offsets=saved?.offsets||new Uint32Array(slots)
 return {xz,y,offsets,ids:saved?.ids,l,r,f,t,b,h,width,depth,stride:width*depth,
    size(){
       let total=0
       for(let j=0;j<offsets.length;j++){total+=offsets[j];offsets[j]=total}
       this.ids=new Uint32Array(total)
    }}
}
const gap=(x,z,a,b)=>sqrt((x-a)*(x-a)+(z-b)*(z-b))
// Horizontal discs are confined to tall props whose tiny timbers, legs or
// individual spokes should not catch the character. Walls, ramps, gaps and
// roots are tested directly against the authored triangles.
const objects=[
 ...towers.map(([x,z,r,top])=>[x,z,r-.09,top]),
 [site.x,site.z,.107,32.386],
 [prospect.x,prospect.z,.204,32.594],
 ...parked
]
const padStart=objects.length-parked.length
const drums=bollards.flatMap(x=>[quay.zInner+.312,quay.zOuter-.312].map(z=>[x,z,.169,1.513]))
const largeProps=[...corbeilles.map(([x,z,r])=>[x,z,r+.014,32.19]),...objects.slice(towers.length).filter(row=>row[3])]
// Clip to the height of the traveller. Projecting an entire leaning arch
// would close the passage; testing a point alone would miss a narrow post.
const A=new Float64Array(24),B=new Float64Array(24)
function clip(a,n,b,y,side){
 let i=n-3,m=0
 for(let j=0;j<n;j+=3){
    const input=(a[i+1]-y)*side>=0,output=(a[j+1]-y)*side>=0
    if(input!==output){
       const t=(y-a[i+1])/(a[j+1]-a[i+1])
       b[m++]=a[i]+t*(a[j]-a[i])
       b[m++]=y
       b[m++]=a[i+2]+t*(a[j+2]-a[i+2])
    }
    if(output){b[m++]=a[j];b[m++]=a[j+1];b[m++]=a[j+2]}
    i=j
 }
 return m
}
// Shared acceleration structure for the soles, the body and the camera.
// Very large pier and terrace triangles go into a coarser level; at no point
// is the full model cloned. Positions are in city units, 1 unit = 10 m.
// Work in small, transferable batches of triangles. The scene is already
// available to the camera while these ranges are being indexed. Offline
// geometry tests can drain the same iterator synchronously.
export function survey(root,berth=false,cached=null,room=null){
 const job=surveyBatches(root,berth,cached,room)
 let part
 do{part=job.next()}while(!part.done)
 return part.value
}
export function* surveyBatches(root,berth=false,cached=null,room=null){
 const posts=room?[]:berth?drums:objects,highProps=room?[]:berth?drums:largeProps
 const stop=carriage({height:berth?lift.lower:lift.upper},false)
 // Overlap the two charts so that a descent also sees the lower
 // galleries, the dock's vertical piers and the underside of the deck.
 const lower=room?.minY??(berth?-2.31:11.91),upper=room?.maxY??(berth?12.68:53.68)
 // Above the highest street only the coarse table is necessary.
 const fineTop=min(upper,34.26)
 // The upper forks have steep saddles. The clearance for shins must
 // follow the slope limit so a supporting branch does not push sideways.
 const woodGrade=height=>height>fineTop?.195:.311
 const fine=grid(room?.name==='heart'?3.35:room?5:berth?2.78:3.5,room?.name==='heart'?1.35:room?2:berth?1.:1.28,lower,fineTop,cached?.fine,room?.box)
 const wide=grid(room?1:.5,room?.8:.33,lower,upper,cached?.wide,room?.box),levels=[fine,wide]
 const position=[],index=[],names=[],wood=[]
 const section=berth&&!cached&&root.children.some(o=>o.userData.source==='quay')?quaySection():null
 const ignored=new Set('pool tarn canal leaves bush pollen fireClay fir frond tuft fray twigs spume spray springVein pad petal corolla fallen cascade filaments copper carp lamp keeper flapLight hide windscreen membrane vessel enamel shoulder canopy skypane orchardMist fabric moss loam planer'.split(' '))
 // A moored ship is an optional, independent layer in this chart.
 // Keep triangle IDs stable when the city arrives pre-indexed from the
 // worker. A visit to an empty port does not build any ship geometry.
 function* append(children,layers,lower,upper,saved=null,ship=false){
    const [fine,wide]=layers,limit=min(upper,fineTop)
    let count=saved?.count||0,steps=0
    const start=position.length
    // A dense city scan visits a few million identical boxes twice.
    // Keep the compact ones until their offsets have been allocated.
    // Never retain scratch space in a saved chart, moving part or room.
    const ranges=[]
    let budget=!room&&!saved&&!ship&&max(fine.offsets.length,wide.offsets.length)<0x7ffffe?8*1024*1024:0
    for(let pass=0;pass<(saved?1:2);pass++){
      if(pass)for(const table of layers)table.size()
      let slot=start
      for(const o of children){
       const {source,surface,foliage}=o.userData,g=o.geometry,b=g.boundingBox
       // The flowers can part, their stone planter and soil cannot.
       const bed=source==='flowerbeds'&&(surface==='planter'||surface==='loam')
       if(movingHoist(source)||!bed&&(foliage||ignored.has(surface))||b.max.y<lower||b.min.y>upper)continue
       if(/^(sentinel|flapter|rivers|surf|calendar|millWheel|racemes|espalier|wind|gardenAutumn|alleyLeaves|vane)/.test(source))continue
       const ix=g.index.array,ps=g.attributes.position.array
       if(ix.length/3>=STRIDE)throw Error('过大的地形分区')
       const mesh=slot++*STRIDE
       const timber=/^(bark|stem|orchard|heartwood)$/.test(surface)
       if(!pass){position.push(ps);index.push(ix);names.push(o.name);wood.push(timber)}
       if(saved)continue
       const ixCount=ix.length/3
       if(!pass&&ixCount>=2048&&ixCount<=budget){
          ranges[slot-1]=new Uint32Array(ixCount)
          budget-=ixCount
       }
       const cache=ranges[slot-1]
       const roof=surface==='verdigris'&&/^tower\d+/.test(source)
       const stoneTrim=surface==='ivory'&&/^tower\d+/.test(source)
       const noGround=!roof&&/^(ivory|gloom|pool|canal|oldWood|beamOil|sash|verdigris|moor|oldpane|recess|windowPane)$/.test(surface)
       const detail=/^(beamOil|oldGold|bronze|patina|harbour|sash)$/.test(surface)
       for(let k=0;k<ix.length;k+=3){
          if((++steps&8191)===0)yield steps
          if(pass&&cache){
             const cell=cache[k/3]
             if(!cell)continue
             if(cell!==1){
                // 23-bit origin, level, three 2-bit extents and wall bit.
                const table=(cell&0x800000)?wide:fine
                const begin=(cell&0x7fffff)-2
                const sz=(cell>>>24)&3,sx=(cell>>>26)&3,sy=(cell>>>28)&3
                const id=(mesh+k/3)|(cell&0x80000000)
                for(let j=0;j<=sy;j++)for(let i=0;i<=sx;i++){
                   const pos=begin+j*table.stride+i*table.depth
                   for(let code=pos;code<=pos+sz;code++)table.ids[--table.offsets[code]]=id
                }
                continue
             }
          }
          const a=ix[k]*3,b=ix[k+1]*3,c=ix[k+2]*3
          const x=ps[a],y=ps[a+1],z=ps[a+2]
          const ly=min(y,ps[b+1],ps[c+1]),hy=max(y,ps[b+1],ps[c+1])
          if(hy<lower||ly>upper)continue
          if(!ship&&section&&!pass&&ly<=sectionY&&hy>=sectionY)section.cut(ps,a,b,c)
          const lx=min(x,ps[b],ps[c]),hx=max(x,ps[b],ps[c])
          const lz=min(z,ps[b+2],ps[c+2]),hz=max(z,ps[b+2],ps[c+2])
          if(detail&&max(hx-lx,hy-ly,hz-lz)<.037)continue
          const table=hy>limit||(1+(hx-lx)*fine.xz)*(1+(hz-lz)*fine.xz)*(1+(hy-ly)*fine.y)>84?wide:fine
          // Cache the grade with the box. Large outliers repeat the
          // original clipping pass, with no additional table entries.
          if(!pass)count++
          let id
          if(pass||cache){
             const ux=ps[b]-x,uz=ps[b+2]-z,uy=ps[b+1]-y
             const vx=ps[c]-x,vz=ps[c+2]-z,vy=ps[c+1]-y
             const dx=uy*vz-vy*uz,dz=ux*vy-vx*uy,dy=uz*vx-ux*vz
             // A branch supports soles only from above. A projecting sill
             // may support a traveller, but the rest of the moulding is solid.
             const sill=stoneTrim&&ly>32.25&&hy-ly<.0002&&dy>.011
             // The quay cut removes masonry under the paving. A ship's
             // local Y can be much lower, especially on its tailplanes.
             const deck=source==='ship'&&!o.userData.rotor
             const good=(!berth||hy>1.169||deck)&&!(source==='gangways'&&ly>1.29)&&(!noGround||sill)&&(timber||deck?dy:abs(dy))>1e-11&&
                dy*dy>(dx*dx+dz*dz)*(timber?woodGrade(hy):.972)
             id=(mesh+k/3)|(good?0:0x80000000)
          }
          // Clip once per box and visit adjacent Z slots consecutively.
          const {xz,y:ys,l,r,f,t,b:base,h,width,depth,offsets,ids}=table
          const firstX=max(floor(lx*xz),l),limitX=min(floor(hx*xz),r-1)
          const firstZ=max(floor(lz*xz),f),span=min(floor(hz*xz),t-1)-firstZ
          const firstY=max(floor(ly*ys),base),limitY=min(floor(hy*ys),base+h-1)
          if(!pass&&cache){
             const dx=limitX-firstX,dy=limitY-firstY
             if(dx<0||dy<0||span<0)continue
             const begin=((firstY-base)*width+firstX-l)*depth+firstZ-f
             cache[k/3]=dx>3||dy>3||span>3?1:
                (begin+2)|(table===wide?0x800000:0)|(span<<24)|(dx<<26)|(dy<<28)|(id&0x80000000)
          }
          for(let Y=firstY;Y<=limitY;Y++)
          for(let X=firstX;X<=limitX;X++){
             const first=((Y-base)*width+X-l)*depth+firstZ-f
             if(!pass)for(let code=first;code<=first+span;code++)offsets[code]++
             else for(let code=first;code<=first+span;code++)ids[--offsets[code]]=id
          }
       }
      }
    }
    return count
 }
 const count=yield* append(root.children,levels,lower,upper,cached)
 if(cached&&(names.length!==cached.names.length||names.some((n,i)=>cached.names[i]!==n)))
    throw Error('行走地形与模型的分区次序不同')
 const capacity=fine.ids.length+wide.ids.length,baseCount=names.length
 let moored=null,preparing=null,hullEnd=baseCount
 function* shipTables(group){
    const out=[]
    // Survey each rigid part once in its local coordinates. Use the
    // live translations for soles, walls and camera ribbons. Staging
    // a picture can move the render meshes without moving the player.
    for(const key of ['ship','gangways','quayPath']){
       const parts=group.children.filter(o=>o.userData.source===key)
       const mesh=parts[0]
       if(!mesh)continue
       // The path and boarding planks occupy a thin strip at one
       // height. Do not allocate a hull-sized volume for either strip.
       const extent=new T.Box3()
       for(const o of parts)extent.union(o.geometry.boundingBox)
       const {min:a,max:b}=extent,bounds=[a.x,b.x,a.z,b.z]
       const tables=[grid(4,2,a.y,b.y,null,bounds),grid(.83,.76,a.y,b.y,null,bounds)]
       yield* append(parts,tables,a.y,b.y,null,true)
       if(key==='ship')hullEnd=names.length
       const live=group.arrival
       const bridge=key==='gangways'
       const motion=bridge?live?.bridge:key==='ship'?live?.deck:null
       for(const table of tables){
          table.moving=motion||mesh.position
          if(bridge)table.link=motion||mesh
          out.push(table)
       }
    }
    return out
 }
 // Slice the same survey across flight frames. Don't expose a partial
 // ship. An early dismount finishes the pending iterator before probing.
 function prepareShip(group){
    if(!berth||!group||moored)return true
    preparing??=shipTables(group)
    const batch=preparing.next()
    if(!batch.done)return false
    moored=batch.value
    preparing=null
    return true
 }
 function setShip(group){
    if(!berth)return
    if(!group){levels.length=2;return}
    while(!prepareShip(group)){}
    if(levels.length===2)levels.push(...moored)
 }
 // Send only the compact section and indices. Vertex arrays are shared
 // with the renderer on the receiving end.
 const shore=cached?.shore??section?.finish()
 const openDeck=(x,z)=>accessible(shore,x,z)
 const packet=()=>({berth,count,names:names.slice(0,baseCount),shore,fine:{offsets:fine.offsets,ids:fine.ids},wide:{offsets:wide.offsets,ids:wide.ids}})
 // Signed barycentrics at the exact XZ. Several stories may have the
 // same plan position, so only search within reach of the current foot.
 let last=-1
 // The hull batch includes the rotors, whose mesh names differ from
 // the body. The bridge and the shore path have their own motion.
 const onHull=()=>last>=0&&(last>>>20)>=baseCount&&(last>>>20)<hullEnd
 function probe(x,z,from,up=.029,down=.052){
    const highest=from+up,lowest=from-down
    let best=-Infinity
    last=-1
    if(!Number.isFinite(x+from+z))return -Infinity
    if(x< -48.05&&z>9.53&&z<11.979){
       const floorY=stop.land(x,z,from,up,down)
       if(floorY!==-Infinity){last=-2;return floorY}
    }
    for(const L of levels){
       if(L.link&&!L.link.visible)continue
       const dy=L.moving?.y||0,dz=L.moving?.z||0
       const X=floor(x*L.xz),Z=floor((z-dz)*L.xz)
       if(X<L.l||X>=L.r||Z<L.f||Z>=L.t)continue
       const lo=max(0,floor((lowest-dy)*L.y)-L.b),hi=min(L.h-1,floor((highest-dy)*L.y)-L.b)
       const column=(X-L.l)*L.depth+Z-L.f
       for(let j=lo;j<=hi;j++){
          const id0=j*L.stride+column
          for(let i=L.offsets[id0];i<L.offsets[id0+1];i++){
             const id=L.ids[i]
             if(id>=0x80000000)continue
             const part=id>>>20,f=(id&MASK)*3
             const P=position[part],I=index[part],a=I[f]*3,b=I[f+1]*3,c=I[f+2]*3
             const X=P[a],Z=P[a+2]
             const ax=P[b]-X,az=P[b+2]-Z,bx=P[c]-X,bz=P[c+2]-Z
             const px=x-X,pz=z-dz-Z,det=ax*bz-az*bx
             const u=(px*bz-pz*bx)/det
             if(u<-.00002||u>1.00002)continue
             const v=(pz*ax-px*az)/det
             if(v<-.00002||u+v>1.00002)continue
             const h=P[a+1]*(1-u-v)+P[b+1]*u+P[c+1]*v+dy
             if(h>best&&h>=lowest&&h<=highest){best=h;last=id}
          }
       }
    }
    return best
 }
 // Span a narrow mortar joint with the sole but never bridge a missing
 // section of pavement. A high riser is left for the next actual step.
 function land(x,z,y,up=maxRise,down=.048,strict=false){
    const h=probe(x,z,y,up,down)
    if(strict&&h===-Infinity)return h
    if(h>y-.0051)return h
    // A sole can bridge a mortar joint. A single toe on the side of a
    // tapering twig must not suspend the character over the void.
    if(y>fineTop||last>=0&&wood[last>>>20])return h
    const d=.0064
    let q=probe(x+d,z,y,up,down)
    q=max(q,probe(x-d,z,y,up,down))
    q=max(q,probe(x,z+d,y,up,down))
    q=max(q,probe(x,z-d,y,up,down))
    return h===-Infinity||q-h<.0168||(h<y-.023&&q>y-.012&&q-h<.042)?max(h,q):h
 }
 const shifted=new Float64Array(9)
 function visit(x,worldY,worldZ,r,lo,hi,accept){
    if(!Number.isFinite(x+worldY+worldZ))return
    for(const L of levels){
       if(L.link&&!L.link.visible)continue
       const dy=L.moving?.y||0,dz=L.moving?.z||0,y=worldY-dy,z=worldZ-dz
       // Clip the sweep to this grid once. In particular, a camera far
       // from the ship should not walk through all six empty ship grids.
       const x0=max(L.l,floor((x-r)*L.xz)),X=min(L.r-1,floor((x+r)*L.xz))
       if(x0>X)continue
       const z0=max(L.f,floor((z-r)*L.xz)),Z=min(L.t-1,floor((z+r)*L.xz))
       if(z0>Z)continue
       const y0=max(0,floor((y+lo)*L.y)-L.b),Y=min(L.h-1,floor((y+hi)*L.y)-L.b)
       if(y0>Y)continue
       for(let i=x0;i<=X;i++)
       for(let j=z0;j<=Z;j++)
       for(let k=y0;k<=Y;k++){
          const id0=k*L.stride+(i-L.l)*L.depth+j-L.f
          for(let f=L.offsets[id0];f<L.offsets[id0+1];f++){
             const id=L.ids[f]&0x7fffffff,part=id>>>20,t=(id&MASK)*3
             const P=position[part],I=index[part],a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3
             if(min(P[a],P[b],P[c])>x+r||max(P[a],P[b],P[c])<x-r)continue
             if(min(P[a+2],P[b+2],P[c+2])>z+r||max(P[a+2],P[b+2],P[c+2])<z-r)continue
             if(min(P[a+1],P[b+1],P[c+1])>y+hi||max(P[a+1],P[b+1],P[c+1])<y+lo)continue
             if(!dy&&!dz)accept(P,a,b,c,id,L.ids[f]<0x80000000)
             else{
                for(let j=0;j<9;j+=3){
                   const h=j===0?a:j===3?b:c
                   shifted[j]=P[h];shifted[j+1]=P[h+1]+dy;shifted[j+2]=P[h+2]+dz
                }
                accept(shifted,0,3,6,id,L.ids[f]<0x80000000)
             }
          }
       }
    }
 }
 // Inside a fork the top of one limb can be buried in another. Count
 // oriented crossings above the chest. Overlapping solid branches add
 // their winding, whereas a genuine canopy overhead cancels out.
 function inWood(x,y,z){
    if(berth||y>upper)return false
    let winding=0
    const seen=new Set()
    visit(x,y,z,0,0,upper-y,(P,a,b,c,id)=>{
       if(!wood[id>>>20]||seen.has(id))return
       const ax=P[b]-P[a],az=P[b+2]-P[a+2],bx=P[c]-P[a],bz=P[c+2]-P[a+2]
       const px=x-P[a],pz=z-P[a+2],det=ax*bz-az*bx
       if(abs(det)<1e-12)return
       const u=(px*bz-pz*bx)/det,v=(ax*pz-az*px)/det
       if(u<0||v<0||u+v>1)return
       seen.add(id)
       if(P[a+1]*(1-u-v)+P[b+1]*u+P[c+1]*v>y)winding+=det<0?1:-1
    })
    return winding>0
 }
 const normal={x:0,z:0,depth:0,wall:''}
 let keeper
 function contact(x,y,z,r=.033,preview=false,toe=false){
    if(x< -48.05&&z>9.53&&z<11.979){
       const hit=stop.contact(x,y,z,r)
       if(hit)return hit
    }
    // Clipping the terrain first keeps a passing keeper from masking a wall.
    let best=r*r,cx=0,cz=0,wall=-1
    if(berth?y>1.09&&y<1.552:y>31.963){
       for(let i=0;i<posts.length;i++){
          if(!berth&&i===padStart&&!occupiesPad(root.padFlight))break
          const [u,v,s,top]=posts[i]
          if(top&&y>top)continue
          if(abs(x-u)>s+r||abs(z-v)>s+r)continue
          if(!berth&&i===11&&southMouth(x,y,z))continue
          const d=gap(x,z,u,v)
          if(d<s+r){
             normal.x=(x-u)/max(.00001,d);normal.z=(z-v)/max(.00001,d)
             normal.depth=s+r-d;normal.wall='post'+i
             return normal
          }
       }
    }
    const bottom=toe?.009:berth?.032:.047,top=toe?.06:.152
    visit(x,y,z,r,bottom,top,(p,a,b,c,id,tread)=>{
       // The long braking probe sees the rising flank of a root before
       // the feet get there. Ignore only climbable faces in that preview.
       // The actual body and camera still test the entire trunk.
       if(toe&&(!wood[id>>>20]||tread))return
       if(preview&&tread&&wood[id>>>20])return
       for(let j=0;j<3;j++){A[j]=p[a+j];A[j+3]=p[b+j];A[j+6]=p[c+j]}
       const ankle=wood[id>>>20]&&tread?max(bottom,y>fineTop?.078:.064):bottom
       const m=clip(A,9,B,y+ankle,1),n=clip(B,m,A,y+top,-1)
       if(!n)return
       let pos=false,neg=false,at=n-3
       for(let j=0;j<n;j+=3){
          const dx=A[at]-x,dz=A[at+2]-z,ux=A[j]-A[at],uz=A[j+2]-A[at+2]
          const side=dx*uz-dz*ux
          if(side>1e-10)pos=true
          if(side< -1e-10)neg=true
          const t=-(dx*ux+dz*uz)/max(1e-20,ux*ux+uz*uz)
          const u=min(1,max(0,t)),vx=dx+u*ux,vz=dz+u*uz,k=vx*vx+vz*vz
          if(k<best){best=k;cx=-vx;cz=-vz;wall=id}
          at=j
       }
       if(pos!==neg){best=0;wall=id}
    })
    if(wall<0){
       if(!keeper||y>32.399||y<31.9)return null
       const u=x-keeper.x*.1,v=z-keeper.z*.1,d=hypot(u,v)
       if(d>=.058+r)return null
       normal.x=u/max(.00001,d);normal.z=v/max(.00001,d)
       normal.depth=.058+r-d;normal.wall='keeper'
       return normal
    }
    const d=sqrt(best)
    normal.x=d<1e-8?0:cx/d;normal.z=d<1e-8?0:cz/d
    normal.depth=r-d;normal.wall=names[wall>>>20]
    return normal
 }
 // Exclude only the unfinished core. A cliff with a missing
 // neighbour is traversable. The larger footprint is for a *stationary*
 // placement (entry, a seat or a return from beneath the island).
 function reserved(x,z,y,r){
    return berth&&y>.71&&y<10.57&&x*x+z*z<(28.981+r)**2
 }
 function safe(x,z,y,r=.031){
    if(reserved(x,z,y,r))return false
    if(berth&&y<1.176&&(probe(x,z,y,.012,.045)===-Infinity||!onHull()))return false
    return land(x+r,z,y,.065,.073)>-Infinity&&land(x-r,z,y,.065,.073)>-Infinity&&
       land(x,z+r,y,.065,.073)>-Infinity&&land(x,z-r,y,.065,.073)>-Infinity
 }
 function move(p,dx,dz,traveller){
    if(hypot(dx,dz)<1e-9)return 0
    const {x,y,z}=p
    const attempt=(ax,az,slide)=>{
       let u=x+ax,v=z+az,h=land(u,v,y)
       const push=contact(u,h===-Infinity?y:h,v)
       if(push){
          if(!slide)return false
          const inward=push.x*ax+push.z*az
          if(inward<0){ax-=inward*push.x;az-=inward*push.z}
          // Bias away from the wall only out of the remaining forward
          // travel. A fixed bias can outweigh a slow oblique step.
          const bias=inward<0?min(.00002,.5*(ax*ax+az*az)/-inward):.00002
          u=x+ax+push.x*bias;v=z+az+push.z*bias
          h=land(u,v,y)
          if(contact(u,h===-Infinity?y:h,v))return false
       }
       const lost=h===-Infinity
       if(traveller){
          if(reserved(u,v,lost?y:h,.031))return false
          traveller.leftGround=lost
       }else if(lost||!safe(u,v,h))return false
       p.set(u,lost?y:h,v);return true
    }
    if(!attempt(dx,dz,true)&&!attempt(dx,0,false)&&!attempt(0,dz,false))return 0
    return hypot(p.x-x,p.z-z)
 }

 // Sweep at the soles' actual height. Flying over a low parapet is
 // possible, passing through the vertical surface of a high wall is not.
 // The undercroft ends in a closed hemisphere below the indexed masonry.
 function drift(p,dx,dz){
    const {x,y,z}=p
    let u=x+dx,v=z+dz
    if(!room&&y< -2.078){
       // Below the dock, follow the curved keel.
       const radius=sqrt(max(0,28.57**2-min(0,y+.153)**2))
       const d=hypot(u,v)
       if(d<radius&&d>.0001){u*=radius/d;v*=radius/d}
    }
    if(room||y>=-2.078||levels.length>2){
       const hit=contact(u,y,v,.032)||(!berth&&contact(u,y,v,.012,false,true))
       if(hit){
          const dot=min(0,hit.x*dx+hit.z*dz)
          u-=dot*hit.x;v-=dot*hit.z
          if(contact(u,y,v,.031)||!berth&&contact(u,y,v,.011,false,true)){u=x;v=z}
       }
       if(reserved(u,v,y,.031)){u=x;v=z}
    }
    p.x=u;p.z=v
 }
 // A descending shoulder can catch a sloping cornice even if the
 // horizontal sweep cleared it. Project onto its exterior, not through
 // it, including on the last tick before a landing.
 function project(p,y){
    for(let i=0;i<5;i++){
       const hit=contact(p.x,y,p.z,.033)||(!berth&&contact(p.x,y,p.z,.012,false,true))
       if(!hit)return
       if(hit.x*hit.x+hit.z*hit.z<.5){
          // Directly above a thin post. Pick the shortest open side.
          for(let r=.012;r<.086;r+=.012)for(let k=0;k<12;k++){
             const x=p.x+r*sin(k*Math.PI/6),z=p.z+r*cos(k*Math.PI/6)
             if(!contact(x,y,z,.033)){p.x=x;p.z=z;return}
          }
          return
       }
       p.x+=hit.x*(hit.depth+.00026)
       p.z+=hit.z*(hit.depth+.00026)
    }
 }
 // On two converging limbs the horizontal correction alone can be
 // several steps long. Spend part of this descent sliding along the
 // bark instead. Only reduce the shoulder clearance, never the floor.
 function separate(p,y,from,reach){
    project(p,y)
    const dx=p.x-from.x,dz=p.z-from.z,d=hypot(dx,dz)
    if(d<=reach)return
    const u=reach/d
    const clear=(t,h)=>{
       const x=from.x+dx*t,z=from.z+dz*t
       if(contact(x,h,z,.026)||!berth&&contact(x,h,z,.007,false,true))return false
       p.x=x;p.z=z
       return true
    }
    if(clear(u,y))return
    for(let q=.75;q>0;q-=.25){
       const h=from.y+(y-from.y)*q
       if(clear(u,h))return h
    }
    // No room below yet. Continue along the ledge until the next clear
    // vertical slice. Leave the body in place if two walls meet.
    for(let k=1;k>=.125;k*=.5)if(clear(u*k,from.y))return from.y
    // A toe already caught inside a crevice must be allowed to withdraw
    // even when the full foot clearance needs more than one time step.
    if(!contact(from.x+dx*u,from.y,from.z+dz*u,.026)){
       p.x=from.x+dx*u;p.z=from.z+dz*u
    }else{p.x=from.x;p.z=from.z}
    return from.y
 }
 // Intersect each triangle with the entire horizontal ribbon between
 // aim and lens. Three parallel rays miss thin rails and give alternating
 // front and back solutions at a narrow edge.
 function sight(from,to,spread=.023){
    const X=from.x,Y=from.y,Z=from.z
    const dX=to.x-X,dY=to.y-Y,dZ=to.z-Z
    const flat=sqrt(dX*dX+dZ*dZ),length=sqrt(flat*flat+dY*dY)
    if(length<.00001)return length
    const rx=dX/length,ry=dY/length,rz=dZ/length
    const sx=flat>1e-8?-dZ/flat:1,sz=flat>1e-8?dX/flat:0
    const nx=-sz*ry,ny=flat/length,nz=sx*ry
    const r=max(abs(dX),abs(dZ))*.5+spread
    let best=length
    function segment(ax,ay,az,a,bx,by,bz,b,cx,cy,cz,c){
       const ab=a/(a-b||1),ac=a/(a-c||1)
       const ex=ax+ab*(bx-ax),ez=az+ab*(bz-az)
       const fx=ax+ac*(cx-ax),fz=az+ac*(cz-az)
       const w1=ex*sx+ez*sz,w2=fx*sx+fz*sz
       if(min(w1,w2)>spread||max(w1,w2)<-spread)return
       const t1=ex*rx+(ay+ab*(by-ay))*ry+ez*rz
       const t2=fx*rx+(ay+ac*(cy-ay))*ry+fz*rz
       if(min(t1,t2)>=best||max(t1,t2)<0)return
       const dir=w2-w1||1e-12
       const u=(-spread-w1)/dir,v=(spread-w1)/dir
       const lo=max(0,min(u,v)),hi=min(1,max(u,v))
       const s=t1+(t2-t1)*lo,t=t1+(t2-t1)*hi
       if(max(s,t)>=0)best=min(best,max(0,min(s,t)))
    }
    visit(X+dX*.5,Y,Z+dZ*.5,r,min(0,dY)-.00001,max(0,dY)+.00001,(P,i,j,k)=>{
       const ax=P[i]-X,ay=P[i+1]-Y,az=P[i+2]-Z
       const bx=P[j]-X,by=P[j+1]-Y,bz=P[j+2]-Z
       const cx=P[k]-X,cy=P[k+1]-Y,cz=P[k+2]-Z
       const a=nx*ax+ny*ay+nz*az,b=nx*bx+ny*by+nz*bz,c=nx*cx+ny*cy+nz*cz
       if(min(a,b,c)>0||max(a,b,c)<0)return
       if(a<=0&&b>=0&&c>=0||a>=0&&b<=0&&c<=0)segment(ax,ay,az,a,bx,by,bz,b,cx,cy,cz,c)
       else if(b<=0&&a>=0&&c>=0||b>=0&&a<=0&&c<=0)segment(bx,by,bz,b,ax,ay,az,a,cx,cy,cz,c)
       else segment(cx,cy,cz,c,ax,ay,az,a,bx,by,bz,b)
    })
    return best
 }
 // A continuous avoidance angle around wings, garden pots and shoulders.
 // A ray that barely misses a shoulder one frame and hits it the next
 // must not send the whole camera from eye level to the zenith.
 function around(at,yaw,phi,distance){
    if(!berth&&(at.y<31.74||at.y>32.68))return phi
    const x=sin(yaw),z=cos(yaw)
    let target=phi
    for(const object of highProps){
       if(object===parked[0]&&!occupiesPad(root.padFlight))break
       const [u,v,r,top]=object
       const dx=u-at.x,dz=v-at.z
       const l=hypot(dx,dz),gap=l-r
       if(gap>distance+.157||top<at.y+.052)continue
       const front=(dx*x+dz*z)/max(.0001,l)
       const side=sqrt(max(0,1-Math.pow(min(.998,(r+.018)/l),2)))
       const start=side-.94
       const wide=T.MathUtils.smoothstep(front,start-.23,start+.661)
       const weight=wide*(1-T.MathUtils.smoothstep(gap,distance*.731,distance+.108))
       const climb=Math.atan2(top-at.y-.069,max(.041,gap+.013))
       // A tall prop in the foreground must not drive an orbit over
       // the traveller's head. Close foreground leaves and metal have
       // a separate, feathered line of sight in the paint shader.
       const rise=min(max(phi,.297),climb)
       target=max(target,phi+weight*(rise-phi))
    }
    return target
 }
 // Sampling paws cannot change the active material under a walker's shoe.
 function sample(...at){
    const saved=last,height=probe(...at)
    last=saved
    return height
 }
 return {packet,setShip,prepareShip,berth,sample,onHull,set keeper(p){keeper=p},get keeper(){return keeper},room:room?.name,openDeck,inWood,onWood:()=>last>=0&&wood[last>>>20],around,land,probe,contact,safe,move,drift,separate,sight,surface:()=>last===-2?'hoistCart_oldWood':names[last>>>20],stats:[count,capacity,(capacity+fine.offsets.length+wide.offsets.length)*4]}
}
