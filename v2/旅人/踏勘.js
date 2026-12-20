import {movingHoist,lift} from '../云梯.js'
import {carriage} from './云渡.js'
import {prospect} from '../西台.js'
import {bollards,berth as quay} from '../下城.js'
import {towers,ponds} from '../庭院.js'
import {corbeilles} from '../花境.js'
import {site} from '../园丁.js'
import {compass} from '../鼓翼机.js'
import * as T from 'three'
import {maxRise} from './pattern.js'
const {sin,cos,hypot,min,max,abs,floor,sqrt}=Math
const MASK=1048575,STRIDE=MASK+1
// Flat ranges in typed arrays avoid keeping half a million JS arrays alive.
function grid(xz,y,lo,hi,saved){
 const a=Math.ceil(58*xz),n=a*2,b=floor(lo*y),h=floor(hi*y)-b+1
 const offsets=saved?.offsets||new Uint32Array(n*n*h+1)
 function key(i,j,k){
    if(i< -a||i>=a||j< -a||j>=a||k<b||k>=b+h)return -2
    return (k-b)*n*n+(i+a)*n+(j+a)
 }
 return {xz,y,offsets,key,ids:saved?.ids,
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
 ...towers.map(([x,z,r])=>[x,z,r-.09]),
 ...ponds.map(([x,z,r])=>[x,z,r-.108]),
 ...corbeilles.map(([x,z,r])=>[x,z,r*1.127,32.254]),
 [site.x,site.z,.107,32.386],
 [prospect.x,prospect.z,.204,32.594],
 ...[[-.123,.089,32.262],[-.042,.194,32.275],[.072,.15,32.289],[.132,.103,32.308]].map(([i,r,top])=>[
     compass.x+sin(compass.yaw)*i,compass.z+cos(compass.yaw)*i,r,top
 ])
]
const drums=bollards.flatMap(x=>[quay.zInner+.312,quay.zOuter-.312].map(z=>[x,z,.169,1.513]))
const largeProps=objects.filter(row=>row[3])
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
export function survey(root,berth=false,cached=null){
 const job=surveyBatches(root,berth,cached)
 let part
 do{part=job.next()}while(!part.done)
 return part.value
}
export function* surveyBatches(root,berth=false,cached=null){
 const posts=berth?drums:objects,highProps=berth?drums:largeProps
 const stop=carriage({height:berth?lift.lower:lift.upper},false)
 const lower=berth?.974:12.27,upper=berth?2.69:34.26
 const fine=grid(3.5,1.28,lower,upper,cached?.fine),wide=grid(.5,.33,lower,upper,cached?.wide),levels=[fine,wide]
 const position=[],index=[],names=[]
 const ignored=new Set('pollen fireClay fir frond tuft fray twigs spume spray springVein pad petal corolla fallen cascade filaments copper carp lamp keeper flapLight hide windscreen membrane vessel enamel shoulder canopy skypane orchardMist fabric moss loam planer'.split(' '))
 let count=cached?.count||0,capacity=0,steps=0
 for(let pass=0;pass<(cached?1:2);pass++){
   if(pass)for(const table of levels)table.size()
   let slot=0
   for(const o of root.children){
    const {source,surface,foliage}=o.userData,g=o.geometry,b=g.boundingBox
    if(movingHoist(source)||foliage||ignored.has(surface)||b.max.y<lower||b.min.y>upper)continue
    if(/^(boughs|sentinel|flapter|flowerbeds|rivers|surf|calendar|millWheel|racemes|espalier|wind|gardenAutumn|alleyLeaves|vane)/.test(source))continue
    const ix=g.index.array,ps=g.attributes.position.array
    if(ix.length/3>=STRIDE)throw Error('过大的地形分区')
    const mesh=slot++*STRIDE
    if(!pass){position.push(ps);index.push(ix);names.push(o.name)}
    if(cached)continue
    const noGround=/^(bush|ivory|gloom|pool|canal|stem|oldWood|beamOil|sash|verdigris|bark|moor|oldpane|orchard|recess|riverbed|windowPane)$/.test(surface)
    const detail=/^(beamOil|oldGold|bronze|patina|harbour|sash)$/.test(surface)
    for(let k=0;k<ix.length;k+=3){
       if((++steps&8191)===0)yield steps
       const a=ix[k]*3,b=ix[k+1]*3,c=ix[k+2]*3
       const x=ps[a],y=ps[a+1],z=ps[a+2]
       const ly=min(y,ps[b+1],ps[c+1]),hy=max(y,ps[b+1],ps[c+1])
       if(hy<lower||ly>upper)continue
       const lx=min(x,ps[b],ps[c]),hx=max(x,ps[b],ps[c])
       const lz=min(z,ps[b+2],ps[c+2]),hz=max(z,ps[b+2],ps[c+2])
       if(detail&&max(hx-lx,hy-ly,hz-lz)<.037)continue
       const ux=ps[b]-x,uz=ps[b+2]-z,uy=ps[b+1]-y
       const vx=ps[c]-x,vz=ps[c+2]-z,vy=ps[c+1]-y
       const dx=uy*vz-vy*uz,dz=ux*vy-vx*uy,dy=uz*vx-ux*vz
       const good=!noGround&&abs(dy)>1e-11&&dy*dy>(dx*dx+dz*dz)*.972
       const table=(1+(hx-lx)*fine.xz)*(1+(hz-lz)*fine.xz)*(1+(hy-ly)*fine.y)>84?wide:fine
       const id=(mesh+k/3)|(good?0:0x80000000),limitX=floor(hx*table.xz),limitZ=floor(hz*table.xz),limitY=floor(min(upper,hy)*table.y)
       for(let X=floor(lx*table.xz);X<=limitX;X++)
       for(let Z=floor(lz*table.xz);Z<=limitZ;Z++)
       for(let Y=floor(max(lower,ly)*table.y);Y<=limitY;Y++){
          const code=table.key(X,Z,Y)
          if(code<0)continue
          if(!pass)table.offsets[code]++
          else table.ids[--table.offsets[code]]=id
       }
       if(!pass)count++
    }
   }
 }
 if(cached&&(names.length!==cached.names.length||names.some((n,i)=>cached.names[i]!==n)))
    throw Error('行走地形与模型的分区次序不同')
 capacity=fine.ids.length+wide.ids.length
 // Only offsets and triangle IDs cross the boundary. The read-only position
 // and index arrays are shared with the renderer on the receiving end.
 const packet=()=>({berth,count,names,fine:{offsets:fine.offsets,ids:fine.ids},wide:{offsets:wide.offsets,ids:wide.ids}})
 // Signed barycentrics at the exact XZ. Several stories may have the
 // same plan position, so only search within reach of the current foot.
 let last=-1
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
       const X=floor(x*L.xz),Z=floor(z*L.xz),hi=floor(highest*L.y)
       for(let j=floor(lowest*L.y);j<=hi;j++){
          const id0=L.key(X,Z,j)
          if(id0<0)continue
          for(let i=L.offsets[id0];i<L.offsets[id0+1];i++){
             const id=L.ids[i]
             if(id>=0x80000000)continue
             const part=id>>>20,f=(id&MASK)*3
             const P=position[part],I=index[part],a=I[f]*3,b=I[f+1]*3,c=I[f+2]*3
             const X=P[a],Z=P[a+2]
             const ax=P[b]-X,az=P[b+2]-Z,bx=P[c]-X,bz=P[c+2]-Z
             const px=x-X,pz=z-Z,det=ax*bz-az*bx
             const u=(px*bz-pz*bx)/det
             if(u<-.00002||u>1.00002)continue
             const v=(pz*ax-px*az)/det
             if(v<-.00002||u+v>1.00002)continue
             const h=P[a+1]*(1-u-v)+P[b+1]*u+P[c+1]*v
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
    const d=.0064
    let q=probe(x+d,z,y,up,down)
    q=max(q,probe(x-d,z,y,up,down))
    q=max(q,probe(x,z+d,y,up,down))
    q=max(q,probe(x,z-d,y,up,down))
    return h===-Infinity||q-h<.0168||(h<y-.023&&q>y-.012&&q-h<.042)?max(h,q):h
 }
 function visit(x,y,z,r,lo,hi,accept){
    if(!Number.isFinite(x+y+z))return
    for(const L of levels){
       const X=floor((x+r)*L.xz),Z=floor((z+r)*L.xz),Y=floor((y+hi)*L.y)
       for(let i=floor((x-r)*L.xz);i<=X;i++)
       for(let j=floor((z-r)*L.xz);j<=Z;j++)
       for(let k=floor((y+lo)*L.y);k<=Y;k++){
          const id0=L.key(i,j,k)
          if(id0<0)continue
          for(let f=L.offsets[id0];f<L.offsets[id0+1];f++){
             const id=L.ids[f]&0x7fffffff,part=id>>>20,t=(id&MASK)*3
             const P=position[part],I=index[part],a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3
             if(min(P[a],P[b],P[c])>x+r||max(P[a],P[b],P[c])<x-r)continue
             if(min(P[a+2],P[b+2],P[c+2])>z+r||max(P[a+2],P[b+2],P[c+2])<z-r)continue
             if(min(P[a+1],P[b+1],P[c+1])>y+hi||max(P[a+1],P[b+1],P[c+1])<y+lo)continue
             accept(P,a,b,c,id)
          }
       }
    }
 }
 const normal={x:0,z:0,depth:0,wall:''}
 function contact(x,y,z,r=.033){
    if(x< -48.05&&z>9.53&&z<11.979){
       const hit=stop.contact(x,y,z,r)
       if(hit)return hit
    }
    let best=r*r,cx=0,cz=0,wall=-1
    if(berth||y>31.963){
       for(let i=0;i<posts.length;i++){
          const [u,v,s]=posts[i]
          if(abs(x-u)>s+r||abs(z-v)>s+r)continue
          const d=gap(x,z,u,v)
          if(d<s+r){
             normal.x=(x-u)/max(.00001,d);normal.z=(z-v)/max(.00001,d)
             normal.depth=s+r-d;normal.wall='post'+i
             return normal
          }
       }
    }
    const bottom=berth?.032:.047,top=.152
    visit(x,y,z,r,bottom,top,(p,a,b,c,id)=>{
       for(let j=0;j<3;j++){A[j]=p[a+j];A[j+3]=p[b+j];A[j+6]=p[c+j]}
       const m=clip(A,9,B,y+bottom,1),n=clip(B,m,A,y+top,-1)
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
    if(wall<0)return null
    const d=sqrt(best)
    normal.x=d<1e-8?0:cx/d;normal.z=d<1e-8?0:cz/d
    normal.depth=r-d;normal.wall=names[wall>>>20]
    return normal
 }
 function safe(x,z,y,r=.031){
    // The central shell has no interior floor yet. Stop at the edge of
    // the exposed quay, even if the shell of the keel is visible beneath.
    if(y>31.92&&abs(x-20.2)<1.644+r&&abs(z+14)<3.081+r)return false
    if(berth&&(x*x+z*z<(28.981+r)**2||y<1.176))return false
    // The support disc must remain on this side of a broken edge.
    return land(x+r,z,y,.065,.073)>-Infinity&&land(x-r,z,y,.065,.073)>-Infinity&&
       land(x,z+r,y,.065,.073)>-Infinity&&land(x,z-r,y,.065,.073)>-Infinity
 }
 function move(p,dx,dz){
    const d=hypot(dx,dz)
    if(d<1e-9)return 0
    const {x,y,z}=p
    const attempt=(ax,az,slide)=>{
       let u=x+ax,v=z+az,h=land(u,v,y)
       if(h===-Infinity)return false
       const push=contact(u,h,v)
       if(push){
          if(!slide)return false
          const inward=push.x*ax+push.z*az
          if(inward<0){ax-=inward*push.x;az-=inward*push.z}
          u=x+ax+push.x*.00002;v=z+az+push.z*.00002
          h=land(u,v,y)
          if(h===-Infinity||contact(u,h,v))return false
       }
       if(!safe(u,v,h))return false
       p.set(u,h,v);return true
    }
    if(!attempt(dx,dz,true)){
       // Ease along a broken lip instead of halting diagonal input.
       if(!attempt(dx,0,false)&&!attempt(0,dz,false))return 0
    }
    return hypot(p.x-x,p.z-z)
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
    for(const [u,v,r,top] of highProps){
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
 return {packet,berth,around,land,probe,contact,safe,move,sight,surface:()=>last===-2?'hoistCart_oldWood':names[last>>>20],stats:[count,capacity,(capacity+fine.offsets.length+wide.offsets.length)*4]}
}
