import * as T from 'three'
import {measureBox} from './包围.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// All coordinates are relative. Y up, front on +Z. Angles from +Z toward +X.
export const D=Math.PI/180, TAU=Math.PI*2
export const {sin,cos,PI,hypot,max,min,abs,sqrt}=Math
export const v=(x,y,z)=>new T.Vector3(x,y,z)
export const polar=(r,a,y,x=0,z=0)=>v(x+r*sin(a),y,z+r*cos(a))
export const lerp=(a,b,t)=>a+(b-a)*t
export function rng(s){return (a=0,b=1)=>{s=(s*1664525+1013904223)>>>0;return lerp(a,b,s/4294967296)}}
const U=v(0,1,0), zero=v(0,0,0)
export const dims={outer:100,base:57,levels:[0,12.5,23.5,31.5],top:62.5,axis:[0,17,0]}

// New workshop shells have a tightly packed Float32 position stream.
// Accumulate in face order, rounding on every store just as Three does.
// Retain Three's general path for raw triangle soup or custom indices.
function smoothNormals(g){
 const index=g.index
 if(!index||index.itemSize!==1||index.normalized||index.isInterleavedBufferAttribute){
    g.computeVertexNormals()
    return
 }
 const p=g.attributes.position.array,ids=index.array,n=new Float32Array(p.length)
 for(let i=0;i<ids.length;i+=3){
    const a=ids[i]*3,b=ids[i+1]*3,c=ids[i+2]*3
    const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2]
    const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2]
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
    n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz
    n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz
    n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz
 }
 for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2]
    const inv=1/(Math.sqrt(x*x+y*y+z*z)||1)
    n[i]=x*inv;n[i+1]=y*inv;n[i+2]=z*inv
 }
 const normals=new T.BufferAttribute(n,3)
 normals.needsUpdate=true
 g.setAttribute('normal',normals)
}

export function workshop(){
 const bodies=[], finishes=new Map(), root=new T.Group(), cache=new Map()
 const mat=new T.MeshStandardMaterial({color:0xf3f2ed,roughness:.96,metalness:0,side:T.DoubleSide})
 mat.name='Plaster'
 root.name='Laputa_Exterior'
 let part,owner
 const defaults={keel:'shell',garden:'chalk',palace:'ivory',roots:'bark',boughs:'bark',crown:'leaves',ties:'stone',quay:'slab',terraces:'stone'}
 function group(key,title,base=null){if(base)defaults[key]=base;owner={key,title};tint()}
 function tint(material=defaults[owner.key]||'wall'){
   const key=owner.key
   // Keep first-use order for the exported names and collision slots.
   // Thousands of ornaments switch finish on an already built wall.
   let paints=finishes.get(key)
   if(!paints)finishes.set(key,paints=new Map())
   part=paints.get(material)
   if(!part){
     const id=paints.size?key+'_'+material:key
     part={key:id,owner:key,title:owner.title,pigment:material,list:[],nv:0,ni:0}
     paints.set(material,part)
     bodies.push(part)
   }
 }
 const cached=(key,fn)=>{if(!cache.has(key))cache.set(key,fn());return cache.get(key)}
 function put(g,p=zero,a=0,s=[1,1,1]){
   const m=new T.Matrix4().compose(p,typeof a==='number'?new T.Quaternion().setFromAxisAngle(U,a):a,v(...s))
   part.list.push({g,m,angle:typeof a==='number'?a:0})
   part.nv+=g.attributes.position.count
   part.ni+=g.index?.count??g.attributes.position.count
 }
 function finish(){
   const norm=new T.Matrix3()
   for(const block of bodies){
     if(!block.nv)continue
     const grain=block.pigment==='bark'||block.list.some(k=>k.g.userData.projection||k.g.attributes.grainMap)?new Float32Array(block.nv*2).fill(NaN):null
     let verts=new Float32Array(block.nv*3),nn=new Float32Array(block.nv*3),idx=new Uint32Array(block.ni),off=0,k=0
     for(const {g,m,angle} of block.list){
       const {position,normal,grainMap}=g.attributes
       if(grain&&grainMap)grain.set(grainMap.array,off*2)
       const surface=g.userData.projection
       if(grain&&surface){
         const {rad,uv}=surface
         const span=({ivory:3.04,chalk:3.85,pier:5.9,stone:5.6,wall:6.7})[block.pigment]||5
         const wrap=max(1,Math.round(TAU*rad/span))
         const rowPitch=surface.flute?TAU*rad/wrap:span
         const dx=m.elements[12],dy=m.elements[13],dz=m.elements[14]
         const du=dx*.2711+dz*.0321,dv=dx*.051-dz*.193
         for(let k=0;k<uv.length;k++)if(Number.isFinite(uv[k])){
            grain[2*(k+off)]=(uv[k]+angle)*wrap/TAU+du
            grain[2*(k+off)+1]=(position.getY(k)+dy)/rowPitch+dv
         }
       }
       const M=m.elements,N=norm.getNormalMatrix(m).elements
       const P=position.array,Q=normal.array
       // Affine transforms only. Batch tightly packed attributes without
       // temporary Vector3s or polymorphic getters on the hot path.
       const n3=3*position.count,base=3*off
       for(let i=0;i<n3;i+=3){
         const x=P[i],y=P[i+1],z=P[i+2],u=Q[i],t=Q[i+1],w=Q[i+2],j=base+i
         const a=N[0]*u+N[3]*t+N[6]*w,b=N[1]*u+N[4]*t+N[7]*w,c=N[2]*u+N[5]*t+N[8]*w
         const s=1/(Math.sqrt(a*a+b*b+c*c)||1)
         verts[j]=M[0]*x+M[4]*y+M[8]*z+M[12]
         verts[j+1]=M[1]*x+M[5]*y+M[9]*z+M[13]
         verts[j+2]=M[2]*x+M[6]*y+M[10]*z+M[14]
         nn[j]=a*s;nn[j+1]=b*s;nn[j+2]=c*s
       }
       if(g.index){
         const ids=g.index.array
         for(let j=0;j<ids.length;j++)idx[k++]=ids[j]+off
       }else for(let j=0;j<position.count;j++)idx[k++]=j+off
       off+=position.count
     }
     // Remove coincident pole faces and unreferenced vertices before sharing with other DCCs.
     const oldToNew=new Uint32Array(block.nv),p2=new Float32Array(verts.length),n2=new Float32Array(nn.length)
     const wood=grain?new Float32Array(grain.length):null
     let vi=0,ii=0
     for(let j=0;j<idx.length;j+=3){
       const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3
       const dx=verts[b]-verts[a],dy=verts[b+1]-verts[a+1],dz=verts[b+2]-verts[a+2],ex=verts[c]-verts[a],ey=verts[c+1]-verts[a+1],ez=verts[c+2]-verts[a+2]
       const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
       if(nx*nx+ny*ny+nz*nz<1e-18)continue
       for(let q=0;q<3;q++){
         const id=idx[j+q]
         if(oldToNew[id]===0){
           const w=vi*3,z=id*3
           if(wood){wood[2*vi]=grain[2*id];wood[2*vi+1]=grain[2*id+1]}
           for(let m=0;m<3;m++){p2[w+m]=verts[z+m];n2[w+m]=nn[z+m]}
           if(n2[w]===0&&n2[w+1]===0&&n2[w+2]===0){const area=Math.hypot(nx,ny,nz);n2[w]=nx/area;n2[w+1]=ny/area;n2[w+2]=nz/area}
           oldToNew[id]=++vi
         }
         idx[ii++]=oldToNew[id]-1
       }
     }
     const geometry=new T.BufferGeometry()
     const trim=(a,n)=>a.length===n?a:a.slice(0,n)
     geometry.setAttribute('position',new T.BufferAttribute(trim(p2,vi*3),3))
     geometry.setAttribute('normal',new T.BufferAttribute(trim(n2,vi*3),3))
     geometry.setIndex(new T.BufferAttribute(vi<65535?new Uint16Array(idx.subarray(0,ii)):trim(idx,ii),1))
     if(wood)geometry.setAttribute('grainMap',new T.BufferAttribute(trim(wood,vi*2),2))
     measureBox(geometry)
     const mesh=new T.Mesh(geometry,mat)
     mesh.userData.surface=block.pigment
     mesh.userData.source=block.owner
     mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=block.key
     mesh.userData.title=block.title
     for(let i=0;i<verts.length;i++)if(!Number.isFinite(verts[i])||!Number.isFinite(nn[i]))throw Error('Invalid mesh '+block.key)
     root.add(mesh);block.list.length=0
   }
   return root
 }
 function box(p,w,h,d,a=0){
   put(cached('box',()=>new T.BoxGeometry()),p,a,[w,h,d])
 }
 // Projection replaces the primitive UVs. Every cap sector in the stock
 // cylinder uses a separate (but identical) centre. Reuse the first
 // index on each cap, leaving the hard seam along the rim intact.
 function turned(f,n){
    const g=new T.CylinderGeometry(f,1,1,n)
    const ix=g.index.array
    for(const {start,count,materialIndex} of g.groups){
       if(!materialIndex)continue
       const center=ix[start+2]
       for(let j=start+5;j<start+count;j+=3)ix[j]=center
    }
    return g
 }
 function cyl(p,rt,rb,h,s=24){
   const f=+(rt/rb).toFixed(5)
   put(cached('c'+s+':'+f,()=>turned(f,s)),p,0,[rb,h,rb])
 }
 function beam(x,y,r1,r2=r1,N=8){
   const dir=y.clone().sub(x)
   const q=new T.Quaternion().setFromUnitVectors(U,dir.clone().normalize())
   const f=+(r2/r1).toFixed(3)
   put(cached('b'+N+':'+f,()=>turned(f,N)),x.clone().lerp(y,.5),q,[r1,dir.length(),r1])
 }
 function oval(p,rx,ry,rz,a=0,n=1){
   put(cached('o'+n,()=>{const g=new T.IcosahedronGeometry(1,n);g.deleteAttribute('uv');return mergeVertices(g)}),p,a,[rx,ry,rz])
 }
 function raw(x,ind,normal=true){
   let m=new T.BufferGeometry()
   m.setAttribute('position',new T.Float32BufferAttribute(x,3))
   m.setIndex(ind)
   if(normal)smoothNormals(m)
   return m
 }
 // Closed shell wrapped between two equal-length loops, with continuous normals.
 function skin(rows,flip=false,close=true){
   const N=rows[0].length,count=rows.length*N,sides=close?N:N-1
   const points=new Float32Array(count*3)
   const mesh=new T.BufferGeometry()
   const Index=count>65535?Uint32Array:Uint16Array
   const ids=new Index(6*(rows.length-1)*sides)
   let k=0
   for(let j=0;j<rows.length;j++)for(let i=0;i<N;i++){
     const a=j*N+i,b=j*N+(i+1)%N
     rows[j][i].toArray(points,a*3)
     if(j>0&&i<sides){
       ids[k++]=a-N;ids[k++]=flip?a:b-N;ids[k++]=flip?b-N:a
       ids[k++]=b-N;ids[k++]=flip?a:b;ids[k++]=flip?b:a
     }
   }
   mesh.setAttribute('position',new T.BufferAttribute(points,3))
   mesh.setIndex(new T.BufferAttribute(ids,1))
   smoothNormals(mesh)
   return mesh
 }
 function sweep(points,radii,n=10,segments=0,ridges=0,ground=null,bank=false){
   const laid=ground&&part.owner==='roots'&&part.pigment==='bark'
   const mature=part.owner==='roots'&&part.pigment==='bark'&&!ground&&n>=8&&Math.max(...radii)>.182
   const heel=!bank&&part.owner==='roots'&&part.pigment==='bark'&&
     points.some((p,i)=>p.y>31.8&&p.y<33.33&&radii[i]>.041&&p.x>9&&p.x<16.73&&p.z>4.24&&p.z<13.3)
   const seed=points[0].x*.419+points[0].z*.471
   if(mature)n=max(n,Math.max(...radii)>.57?32:21)
   const path=new T.CatmullRomCurve3(points)
   const base=segments||max(6,points.length*3)
   // Even a small shoot on the tower can fill the frame from the lawn.
   // Resolve the return into the soil and round its silhouette there.
   if(heel)n=max(n,mature?27:Math.max(...radii)>.14?15:11)
   const west=!ground&&part.pigment==='bark'&&part.owner==='roots'&&
      points.some((p,j)=>p.x< -20.69&&p.x> -24.13&&p.y<37.93&&p.y>32.672&&p.z> -4.4&&p.z<1.78&&radii[j]>.027)
   if(west)n=max(n,mature?(n>30?44:26):Math.max(...radii)>.087?19:13)
   const steps=west?max(base,min(192,Math.ceil(path.getLength()/.048))):
      heel?max(base,min(221,Math.ceil(path.getLength()/.063))):base
   const rows=[],trace=[],profile=[]
   for(let i=0;i<=steps;i++){
     const t=i/steps,at=(part.pigment==='bark'?path.getUtoTmapping(t):t)*(radii.length-1),j=min(Math.floor(at),radii.length-2)
     const p=path.getPointAt(t),r=lerp(radii[j],radii[j+1],at-j)
     trace.push(p);profile.push(ground?(ground(p,r,t)??r):r)
   }
   // Tangent transport follows the root *after* it has bent around a kerb.
   // Reparameterise by the actual length, including the short descent into soil.
   const line=ground?new T.CatmullRomCurve3(trace):path
   const frames=line.computeFrenetFrames(steps,false)
   const side=v()
   for(let i=0;i<=steps;i++){
     const t=i/steps,at=ground?line.getUtoTmapping(t)*steps:i,j=min(Math.floor(at),steps-1)
     const r=lerp(profile[j],profile[j+1],at-j),p=ground?line.getPoint(at/steps):trace[i]
     const row=[]
     if(bank)side.crossVectors(U,frames.tangents[i]).normalize()
     const taper=laid&&!bank&&p.y>31.79&&p.y<32.82?
        T.MathUtils.smoothstep(r,.037,.127)*T.MathUtils.smoothstep(Math.hypot(p.x,p.z),17.6,21.2)*
        T.MathUtils.smoothstep(p.y,31.79,31.99)*(1.-T.MathUtils.smoothstep(p.y,32.36,32.82)):0
     for(let k=0;k<n;k++){
       const a=TAU*k/n
       if(bank){
          // A ground root sinks into a flared apron. Keep each section
          // upright as it turns; a transported circular tube would expose
          // its underside when the shoot bends sharply downhill.
          const s=sin(a),u=cos(a)
          const bend=.82*u+.33*u*u*u+.043*sin(t*8.37+seed)
          const high=max(0,s)
          const crown=.792+.037*cos(8.*t+seed)+ridges*.33*sin(5.*a+3.*t)
          const profile=high*high*(.45+.55*high)*(crown+.543)-.543+.312*min(0,s)
          const q=p.clone().addScaledVector(side,bend*r*1.274)
          q.y+=r*profile
          row.push(q)
          continue
       }
       let b=r*(1+ridges*(.7*sin(5*a+t*5)+.3*sin(9*a+t*4)))
       if(west){
          // Attenuate the fine fluting on thin rootlets where fewer
          // sections meet at each turn of the winding grain.
          const detail=T.MathUtils.smoothstep(n,13,38)
          b=r*(1+ridges*((.35+.219*detail)*sin(5*a+t*5)+.217*detail*sin(9*a+t*4)))
       }
       if(taper)b=lerp(b,r,.892*taper)
       if(heel&&!mature)b=r*.392+b*.608+r*.052*sin(3*a-t*6.24+seed)
       if(mature){
          const lobe=sin(a*3.+seed+t*7.21)
          const hollow=.5+.5*cos(7*a+seed+.676*cos(t*8.27+a)+t*5.16)
          const swell=sin(a*2.0-seed+t*9.76)*.067+.037*lobe
          const ridge=.144*hollow**4-.054+.017*cos(11.*a+seed-3.71*t)
          b+=r*(swell+ridge*(west?.621:1))
       }
       const q=p.clone().addScaledVector(frames.normals[i],cos(a)*b).addScaledVector(frames.binormals[i],sin(a)*b)
       if(taper){
          // Flare an emerging root into the soil instead of exposing
          // a vertical pipe wall at knee height. Navigation, shadows and
          // attached plants all read this same cross section.
          const rise=(q.y-p.y)/r,top=max(0,rise)
          const shoulder=1.+taper*(.322+.101*(1.-top))
          q.x=p.x+(q.x-p.x)*shoulder
          q.z=p.z+(q.z-p.z)*shoulder
          const profile=top*top*(.633+.564*top)-.49+.318*min(0,rise)
          q.y+=taper*r*(profile-rise)
       }
       row.push(q)
     }
     rows.push(row)
   }
   if(west){
      // At small wall returns the inner grain bunches up under the
      // outside of the elbow. Round the ridges along the fibre rather
      // than blurring their cross-section or the fork against the stone.
      const tangent=v(),last=v(),now=v()
      for(let pass=0;pass<4;pass++)for(let k=0;k<n;k++){
         last.copy(rows[0][k])
         for(let i=1;i<steps;i++){
            now.copy(rows[i][k])
            tangent.copy(last).add(rows[i+1][k]).multiplyScalar(.5)
            const tight=T.MathUtils.smoothstep(now.distanceTo(tangent),.001,.016)
            const blend=.267+.384*tight
            rows[i][k].lerp(tangent,blend)
            last.copy(now)
         }
      }
   }
   for(const [j,sign] of [[0,-1],[rows.length-1,1]]){
     const pts=rows[j].map(k=>k.toArray()).flat(),ind=[]
     for(let i=1;i<n-1;i++)ind.push(...(sign===1?[0,i,i+1]:[0,i+1,i]))
     put(raw(pts,ind))
   }
   if(part.pigment!=='bark'){put(skin(rows));return}
   // Follow the arc length and average normal directions along the UV cut.
   const geo=skin(rows.map(row=>[...row,row[0]]),false,false)
   const tint=[],len=line.getLength(),radius=Math.max(...radii),repeat=Math.max(1,Math.ceil(TAU*radius/5.69))
   const nn=geo.attributes.normal
   // Keep the seam at an integer turn. On a bend, the outside has a
   // longer way to travel than the inside. Integrate that difference
   // along each ridge, fading out old turns to avoid accumulating twist.
   const bend=mature||heel||bank||west?new Float32Array(n):null
   let grain=0
   for(let i=0;i<=steps;i++){
     const a=i*(n+1),b=a+n,t=i/steps
     const join=v().fromBufferAttribute(nn,a).add(v().fromBufferAttribute(nn,b)).normalize()
     nn.setXYZ(a,join.x,join.y,join.z);nn.setXYZ(b,join.x,join.y,join.z)
     if(i>0){
        const pitch=max(bend?.865:1.71,min(5.34,PI*(profile[i]+profile[i-1])/repeat))
        const d=len/steps
        grain+=d/pitch
        if(bend){
           const decay=Math.exp(-d/(pitch*.49))
           for(let k=0;k<n;k++){
              const arc=rows[i][k].distanceTo(rows[i-1][k])
              bend[k]=max(-.253,min(.253,bend[k]*decay+.834*(arc-d)/pitch))
           }
        }
     }
     for(let k=0;k<=n;k++){
        const angle=k/n,d=grain
        if(bend){
           const p=k%n
           const dv=.509*bend[p]+.2455*(bend[(p+1)%n]+bend[(p+n-1)%n])
           tint.push(repeat*angle+.026*sin(d*4.047+seed)+.031*d,d+dv+.019*sin(angle*TAU*3+t*5.46))
        }else tint.push(repeat*angle+.061*sin(d*5.11)+.041*d,d+.047*sin(angle*TAU*3+t*5.46))
     }
   }
   geo.setAttribute('grainMap',new T.Float32BufferAttribute(tint,2))
   put(geo)
 }
 // lo and hi are world elevations. The optional centre affects X/Z only.
 function arc(r,t,start,end,lo,hi,N=max(3,Math.ceil((end-start)*30)),origin=zero){
   const sh=new T.Shape()
   for(let i=0;i<=N;i++){const a=start+(end-start)*i/N;sh[i?'lineTo':'moveTo']((r+t/2)*sin(a),-(r+t/2)*cos(a))}
   for(let i=N;i>=0;--i){const a=start+(end-start)*i/N;sh.lineTo((r-t/2)*sin(a),-(r-t/2)*cos(a))}
   sh.closePath()
   let g=new T.ExtrudeGeometry(sh,{depth:hi-lo,bevelEnabled:false})
   g.rotateX(-PI/2)
   put(g,v(origin.x,lo,origin.z))
 }
 function lathe(p,profile,N=32){
   const m=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),N)
   // Long shafts use a closed unwrap along the actual courses.
   const rad=max(...profile.map(k=>k[0]))
   if(['wall','pier','ivory','stone','chalk'].includes(part.pigment)&&rad>.39&&rad<18&&profile.at(-1)[1]-profile[0][1]>.45*rad){
      const uv=new Float32Array(m.attributes.position.count).fill(NaN)
      for(let j=0;j<=N;j++)for(let i=0;i<profile.length;i++){
        if(profile[i][0]>.118*rad)uv[j*profile.length+i]=j*TAU/N
      }
      m.userData.projection={rad:rad*.94,uv,flute:rad<1.4}
   }
   put(m,p)
 }
 return {group,tint,put,box,cyl,beam,lathe,oval,sweep,raw,skin,arc,finish}
}

// The reveal in the masonry and its timberwork share the same arch.
export function lightBay([x,y,w,H,mode,num],i){
 const height=H*(num===3?.606:num===2?.647:.733)
 const width=w*(num===3?.249:num===2?.366:.712)
 const center=x+w*(i-(num-1)/2)*(num===3?.282:.394)
 const base=y+(num===3?.12:.068)*H
 return [center,base,width,height,num===3?1:mode===1?0:1]
}
// Curved front wall. A recess is cut into the face, then a smaller arch is cut
// into its back. Each bevel, reveal and slit has actual depth at grazing angles.
export function facade(W,r,alpha,y0,y1,thick,style='double'){
 const h=y1-y0,b=r*alpha/2
 let pos=[],index=[],radial=[]
 const add=([x,y],z)=>{pos.push(x,y+y0,z);return pos.length/3-1}
 function face(contour,holes,z,flip=false){
   const off=pos.length/3
   const convert=p=>p.map(([x,y])=>new T.Vector2(x,y))
   for(let p of [contour,...holes])for(let xy of p)add(xy,z)
   const tris=T.ShapeUtils.triangulateShape(convert(contour),holes.map(convert))
   for(let t of tris){if(flip)t.reverse();index.push(...t.map(i=>off+i))}
   radial.push([off,pos.length/3,flip?-1:1])
 }
 function wall(A,z,B,q,flip=false){
   for(let i=0;i<A.length;i++){
     let j=(i+1)%A.length
     const a=add(A[i],z),b=add(A[j],z),c=add(B[j],q),d=add(B[i],q)
     if(flip)index.push(a,d,b,b,d,c)
     else index.push(a,b,d,b,c,d)
   }
 }
 function opening(x,y,w,H,mode=0,shrink=0){
   const half=w/2-shrink, top=y+H-shrink, foot=y+shrink,t=min(half*1.28,H*.36),s=top-t
   if(mode===2)return [[x-half,foot],[x+half,foot],[x+half,top],[x-half,top]]
   let A=[[x-half,foot],[x+half,foot],[x+half,s]]
   if(mode===1)for(let i=1;i<12;i++)A.push([x+half*cos(PI*i/12),s+t*sin(PI*i/12)])
   else for(let i=1;i<12;i++){let l=i<=6?i/6:(12-i)/6;A.push([x+(i<=6?1:-1)*half*(1-l*l),s+t*(1.45*l-.45*l*l)])}
   A.push([x-half,s]);return A
 }
 const d=thick/2
 const all=[]
 const slices=Math.max(6,Math.ceil(b*1.75))
 for(let i=0;i<=slices;i++)all.push([-b+2*b*i/slices,0])
 for(let i=slices;i>=0;i--)all.push([-b+2*b*i/slices,h])
 wall(all,d,all,-d,true)
 if(!Array.isArray(style))face(all,[],-d,true)
 const cuts=[]
 function inset(x,y,width,height,z,depth,bevel,mode=0){
   const A=opening(x,y,width,height,mode),B=opening(x,y,width,height,mode,bevel)
   wall(A,z,B,z-bevel);wall(B,z-bevel,B,z-depth)
   return [A,B]
 }
 if(Array.isArray(style)){
   // Through arches. Coordinates are distance along the curved wall and height above the plinth.
   const inner=[]
   for(const [x,y,width,H,form=1,step=.135] of style){
     const A=opening(x,y,width,H,form),B=opening(x,y,width,H,form,step)
     wall(A,d,B,d-step)
     wall(B,d-step,B,-d+step)
     wall(B,-d+step,A,-d)
     cuts.push(A);inner.push(A)
   }
   face(all,inner,-d,true)
 }else if(style?.panels){
   for(let row of style.panels){
      const [x,y,w,H,mode,num,layers,room]=row
      const [A,B]=inset(x,y,w,H,d,.413,min(.113,w*.022),mode)
      cuts.push(A)
      const inner=[]
      for(let i=0;i<num;i++){
         const [cx,sy,W0,H0,arch]=lightBay(row,i)
         const vault=room?.[i],depth=vault?vault.depth-.413:.26
         const [C,E]=inset(cx,sy,W0,H0,d-.413,depth,.069,arch)
         inner.push(C)
         if(vault){
            face(E,[],d-vault.depth)
            continue
         }
         const slots=[]
         for(let j=0;j<layers;j++){
            const cy=sy+H0*(layers>1?.145+.531*(j/(layers-1)):.336)
            const [F,G]=inset(cx,cy,min(.413,W0*.173),H0*(layers===1?.277:.156),d-.673,.35,.028,1)
            slots.push(F);face(G,[],d-1.023)
         }
         face(E,slots,d-.673)
      }
      face(B,inner,d-.413)
   }
 }else if(style==='double'||style==='single'){
   const margin=b*.18, pitch=b-margin
   for(let sign of (style==='double'?[-1,1]:[0])){
     const x=sign*pitch*.5,w=pitch*(sign?.945:1.82),y=.67,H=h-1.64
     const [A,B]=inset(x,y,w,H,d,.38,.115)
     cuts.push(A)
     const inner=[]
     for(let side of [-1,1]){
       const cx=x+side*w*.213
       const [C,E]=inset(cx,y+.23,w*.39,H*.754,d-.38,.315,.068)
       inner.push(C)
       const slots=[]
       for(const cy of [.245,.49]){
         const [F,G]=inset(cx,y+cy*H,.246,H*.091,d-.695,.324,.028,1)
         slots.push(F);face(G,[],d-1.019)
       }
       face(E,slots,d-.695)
     }
     const [F,G]=inset(x,y+H*.782,w*.095,H*.102,d-.38,.35,.038,1)
     inner.push(F);face(G,[],d-.73);face(B,inner,d-.38)
   }
 }else{
   const [A,B]=inset(0,.11,1.59*b,h-.38,d,thick*.72,.076,1)
   cuts.push(A);face(B,[],d-thick*.72)
 }
 face(all,cuts,d)
 // Curved plaster faces shade radially. Reveal edges keep sharp face normals.
 return roundCourses(W,pos,index,radial,r,b)
}

// Unroll the brickwork before bending it. Triangulating directly on the
// cylinder leaves long chords from the window heads across the facade. Split
// each triangle in the unrolled plane, including both sides of every reveal.
// Each cut vertex is cached by edge so adjoining facets meet along the arc.
function roundCourses(W,flat,indices,faces,rad,halfSpan){
 const turn=[],cross=new Map(),out=[]
 for(const [a,b,s] of faces)for(let i=a;i<b;i++)turn[i]=s
 const x=i=>flat[i*3], step=halfSpan/Math.ceil(halfSpan/Math.sqrt(.020*rad))
 const slice=(a,b,plane,k)=>{
    if(a>b){const t=a;a=b;b=t}
    if(abs(x(a)-plane)<1e-7)return a
    if(abs(x(b)-plane)<1e-7)return b
    const key=(a*65536+b)*512+(k+256)
    const old=cross.get(key)
    if(old!==undefined)return old
    const f=(plane-x(a))/(x(b)-x(a))
    const m=flat.length/3
    flat.push(plane,lerp(flat[3*a+1],flat[3*b+1],f),lerp(flat[3*a+2],flat[3*b+2],f))
    turn[m]=turn[a];cross.set(key,m)
    return m
 }
 const fan=(points)=>{
   for(let q=2;q<points.length;q++){
     const a=points[0],b=points[q-1],c=points[q]
     if(a!==b&&a!==c&&b!==c)out.push(a,b,c)
   }
 }
 for(let t=0;t<indices.length;t+=3){
    let poly=[indices[t],indices[t+1],indices[t+2]]
    const xi=x(poly[0]),xj=x(poly[1]),xk=x(poly[2])
    const lo=Math.floor((min(xi,xj,xk)+1e-7)/step)+1
    const hi=Math.ceil((max(xi,xj,xk)-1e-7)/step)
    for(let i=lo;i<hi;i++){
       const l=[],h=[],plane=step*i
       for(let k=0;k<poly.length;k++){
          const a=poly[k],b=poly[(k+1)%poly.length]
          const da=x(a)-plane,db=x(b)-plane
          if(da<=1e-7)l.push(a)
          if(da>=-1e-7)h.push(a)
          if((da< -1e-7&&db>1e-7)||(da>1e-7&&db< -1e-7)){
            const id=slice(a,b,plane,i)
            l.push(id);h.push(id)
          }
       }
       fan(l)
       poly=h
    }
    fan(poly)
 }
 const uv=new Float32Array(flat.length/3).fill(NaN)
 for(let i=0;i<flat.length;i+=3){
    const a=flat[i]/rad,r=rad+flat[i+2]
    if(turn[i/3])uv[i/3]=a
    flat[i]=r*sin(a);flat[i+2]=r*cos(a)
 }
 const geo=W.raw(flat,out),n=geo.attributes.normal
 for(let i=0;i<n.count;i++)if(turn[i])n.setXYZ(i,sin(uv[i])*turn[i],0,cos(uv[i])*turn[i])
 geo.userData.projection={rad,uv}
 return geo
}
