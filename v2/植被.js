import {windward,skirts} from './树梢.js'
import {headland} from './看云台.js'
import {wayside} from './小径.js'
import {cliffBlooms} from './悬圃.js'
import {bellGrass} from './旧渡.js'
import {boxgardens} from './钟廊.js'
import {finialMoss} from './盔亭.js'
import {trimHedge,hedgeLeaves} from './新梢.js'
import {runners as starVines} from './星廊.js'
import {aqueductFern} from './泉垣.js'
import {wellIvy} from './泉亭.js'
import {cliffGardens} from './崖花.js'
import {ruins} from './生石.js'
import {windflowers} from './墙头.js'
import {garlands} from './藤花.js'
import {verges} from './台地.js'
import {espalier} from './蔷薇.js'
import {epiphytes,edges,saxifrage} from './苔径.js'
import {riparian} from './溪岸.js'
import {laneUnder} from './阶街.js'
import {vines as arbourVines} from './青巷.js'
import {rewild} from './旧街.js'
import {orchard} from './四季庭.js'
import {curtains} from './垂藤.js'
import {relief,soilAt} from './草坡.js'
import {towers,ponds,pillars,inGarden,onRoad,kerb,roads} from './庭院.js'
import * as T from 'three'
import {v,polar,rng,lerp,sin,cos,D,TAU,PI,max,min,abs} from './造型.js'
import {anchors} from './预留.js'
const UP=v(0,1,0)
const tau=TAU
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const onAngle=a=>v(sin(a),0,cos(a))
const delta=(a,b)=>Math.abs(Math.atan2(sin(a-b),cos(a-b)))
const entries=anchors().children.map(o=>({p:o.position,w:o.userData.widthM/20,h:o.userData.clearHeightM/10,d:o.userData.depthM/20,inv:-o.rotation.y}))
export function doorstep(p,r=.2){
 for(const door of entries){
   if(p.y+r<door.p.y-.04||p.y-r>door.p.y+door.h+.08)continue
   const dx=p.x-door.p.x,dz=p.z-door.p.z
   if(dx*dx+dz*dz> (r+door.w+door.d+1)**2)continue
   const x=dx*cos(door.inv)+dz*sin(door.inv),z=dz*cos(door.inv)-dx*sin(door.inv)
   if(Math.abs(x)<door.w+r+.08&&Math.abs(z)<door.d+r+.19)return true
 }
 return false
}
// A leaf fan bends around a stem. Every fan stays in object space in every view.
// Four related paintings share each atlas. UV margins keep their edges separate.
// Keep the ring of small leaves in typed pages. Five unbounded arrays
// of JS doubles for each bed used more than the finished city itself.
function stream(ArrayType,width){
 const cap=width*3072,segments=[]
 let p=null,offset=0,length=0
 const advance=()=>{
    if(p)segments.push(p)
    p=new ArrayType(cap);offset=0
 }
 const put3=(x,y,z)=>{
    if(!p||offset===cap)advance()
    p[offset++]=x;p[offset++]=y;p[offset++]=z
    length+=3
 }
 const put2=(x,y)=>{
    if(!p||offset===cap)advance()
    p[offset++]=x;p[offset++]=y
    length+=2
 }
 function indices(){
    for(let i=0;i<arguments.length;i+=3)put3(arguments[i],arguments[i+1],arguments[i+2])
 }
 return {
    get length(){return length},
    push:ArrayType===Uint32Array?indices:width===2?put2:put3,
    accept(a){
       if(!a.length)return
       if(p)segments.push(p.subarray(0,offset))
       p=null;offset=0
       segments.push(a);length+=a.length
    },
    attr(Type=ArrayType,dim=width,norm=false){
       const a=new Type(length)
       let k=0
       for(const s of segments){a.set(s,k);k+=s.length}
       if(p)a.set(p.subarray(0,offset),k)
       segments.length=0;p=null
       return new T.BufferAttribute(a,dim,norm)
    }
 }
}
function bed(root){
 const sets=new Map()
 function chunk(owner,id){
   const key=owner+'_'+id
   if(!sets.has(key))sets.set(key,{owner,id,p:stream(Float32Array,3),n:stream(Float32Array,3),c:stream(Uint8Array,3),uv:stream(Float32Array,2),ii:stream(Uint32Array,3)})
   return sets.get(key)
 }
 const tone=new T.Color(),Q1=v(),N1=v()
 // A tuft hugs a twig in three dimensions. Its top and two lobed skirts
 // sample the same paint atlas. The lower ring curls back into the supporting
 // foliage, giving a closed silhouette for views along the rim of the tree.
 function tufted(B,cell,p,right,up,out,bend,hue,light,reverse,closed=false){
    const mid=B.p.length/3
    const w=right.length(),h=up.length(),U=right.clone().normalize(),V=up.clone().normalize(),N=out.clone().normalize()
    const phase=13.371*p.x+7.031*p.z+11.872*p.y
    const pitch=sin(phase*.66),tilt=cos(3.381*phase)
    const curled=closed&&B.owner==='arboretum'&&p.y>30.41&&w>.293
    const count=curled?(w>.691?14:11):closed?(B.owner==='arboretum'&&B.id!=='spray'?w>.75?10:8:w>.69?10:7):w>1.22?9:w>.64?7:6
    const amp=(.78+.14*tilt)*min(.75*w,bend)
    const offset=(.111+.071*pitch)*amp
    tone.setHex(hue)
    function point(x,y,s,arc,nx,ny,d,l){
       const q=Q1.copy(p).addScaledVector(right,x).addScaledVector(up,y).addScaledVector(N,arc-offset)
       const n=N1.copy(N).multiplyScalar(d).addScaledVector(U,nx).addScaledVector(V,ny)
       // Blend cap normals short of its horizon. Terminating sprigs turn
       // with the branch while still sharing the canopy's larger light.
       n.y+=.189+.081*s
       n.normalize()
       const k=light*l*(.913+y*.112+.046*n.y)
       B.c.push(clamp(tone.r*k)*255,clamp(tone.g*k)*255,clamp(tone.b*k)*255)
       B.p.push(q.x,q.y,q.z);B.n.push(n.x,n.y,n.z)
       const uvx=reverse?.5-x:.5+x
       if(closed&&B.id!=='spray'){
          const u=.5+.964*(uvx-.5),t=.5-.96*y
          B.uv.push((cell%2+.008+.984*clamp(u))*.5,1.-((cell>>1)+.008+.984*clamp(t))*.5)
       }else B.uv.push((cell%4+.006+.988*clamp(uvx))*.25,1.-((cell>>2)+.006+.988*clamp(.5-y))*.25)
    }
    point(.029*pitch,.053*tilt,0,.637*amp,.094*tilt,.074*pitch,1,1.143)
    for(let ring=0;ring<2;ring++)for(let j=0;j<count;j++){
       const a=TAU*(j+(ring?.38:0))/count+phase*.438
       const f=cos(3*a+phase)+.67*sin(5*a-.281*phase)+.55*sin(a*2.)
       const c=cos(a),s=sin(a)
       const distortion=.939+.073*f+(curled&&ring?.098*sin(j*3.17+phase*3.46):0)
       const height=ring?-.078+.084*f+.066*c*tilt+(curled?.174*cos(4.159*j+phase):0):.402+.074*f+.057*s*pitch
       const spread=ring?.493:.241+.021*tilt
       const radius=ring?(curled?.956:.817):.531
       point(c*spread*distortion,s*spread*(1.+.068*f+(curled&&ring?.084*sin(4.202*j-phase):0)),ring,height*amp,radius*c,radius*s,ring?(curled?.41:.673):.937,ring?.858+.097*f:1.031+.032*f)
       const u=mid+j+1,vv=mid+1+(j+1)%count
       if(!ring)B.ii.push(mid,u,vv)
       else B.ii.push(u,u+count,vv,vv,u+count,vv+count)
    }
    // Fold the underside back into a twig. From a street beneath the
    // bough, the lower mantle closes the open arc left by a single cap.
    if(curled){
       // A soft turn into the shaded face. One fan spanning the entire
       // back made a single straight ridge against the trunk from below.
       const lip=mid+count+1,back=lip+count,hub=back+count
       for(let j=0;j<count;j++){
          const a=TAU*(j+.765)/count+phase*.438
          const a0=cos(a),b0=sin(a),f=sin(2.37*j+phase)
          const d=.291+.063*f
          point(a0*d,b0*d,1,(-.432+.139*f)*amp,a0*.684,b0*.691,-.594,.732+.065*f)
          const k=(j+1)%count
          B.ii.push(lip+j,back+j,lip+k,lip+k,back+j,back+k,hub,back+k,back+j)
       }
       point(-.061*pitch,.059*tilt,1,-.603*amp,-.109*pitch,.117*tilt,-.863,.75)
    }else if(closed){
       const underside=mid+count*2+1
       point(-.081*pitch,.069*tilt,1,-.616*amp,-.123*pitch,.066*tilt,-.335,.754)
       for(let j=0;j<count;j++){
          const k=mid+count+1
          B.ii.push(underside,k+(j+1)%count,k+j)
       }
    }
 }
 // A living willow leaf narrows gradually into a recurved point. Fold
 // each half away from the midrib, then roll the last third in the wind.
 const ribsLong=[.081,.213,.401,.574,.721,.854,.944]
 const ribsShort=[.119,.329,.548,.732,.907]
 function lance(owner,p,az,length,width,lean,roll,hue,level){
    const B=chunk(owner,'frond'),i=B.p.length/3
    const sinA=sin(az),cosA=cos(az)
    const twist=sin(p.x*24.517+p.z*35.71+az*1.233),bow=cos(p.y*51.12+az)
    const l=length*(.813+.053*bow)
    const w=min(width*(.644+.106*twist),.121*l)
    const ribs=l>.086?ribsLong:ribsShort
    const glow=level*(.967+.105*twist)
    tone.setHex(hue)
    function row(t,point=false){
       const base=B.p.length/3
       const wave=sin(PI*t),tail=t*t*t
       const swing=az+.658*roll+.631*twist*(t-.361)+.218*wave
       const dx=cos(swing),dz=-sin(swing)
       const arc=lean*t*(1.181-.546*t)+wave*(.069+.079*bow)-.087*tail
       const turn=w*(.47*twist*wave+(.653*roll+.279*bow)*tail)
       const height=p.y-l*(t+.032*twist*wave)
       const blade=point?0:wave**.715*(1.252-.581*t)
       for(let edge=point?0:-1;edge<=(point?0:1);edge++){
          const u=edge*blade*(1.+.096*edge*bow)
          const fold=w*(.208-.35*Math.abs(u))*(wave+.367*tail)
          const n=N1.set(sinA+.469*u*dx,.228+.624*lean-.607*t,cosA+.469*u*dz).normalize()
          const reach=l*arc+fold,drift=turn+w*u
          B.p.push(p.x+reach*sinA+drift*dx,height+.182*drift*roll,p.z+reach*cosA+drift*dz)
          B.n.push(n.x,n.y,n.z)
          const g=glow*(.61+.443*t+.238*wave+.166*(edge===0)-.079*u)
          B.c.push(clamp(tone.r*g)*255,clamp(tone.g*g)*255,clamp(tone.b*g)*255)
          B.uv.push(u*.411,3+t)
       }
       return base
    }
    row(0,true)
    let prev=-1
    for(const t of ribs){
       const j=row(t)
       if(prev<0)B.ii.push(i,j,j+1,i,j+1,j+2)
       else B.ii.push(prev,j,prev+1,prev+1,j,j+1,prev+1,j+1,prev+2,prev+2,j+1,j+2)
       prev=j
    }
    const end=row(1,true)
    B.ii.push(prev,end,prev+1,prev+1,end,prev+2)
 }
 function knot(owner,p,u,vv,hue,light,spin){
    const B=chunk(owner,'frond'),offset=B.p.length/3
    const H=min(u.length(),vv.length())*.222
    const verts=9,axis=vv.clone().normalize(),side=u.clone().normalize()
    tone.setHex(hue)
    const add=(x,z,y,lum)=>{
       const pt=Q1.copy(p).addScaledVector(u,x).addScaledVector(vv,z)
       pt.y+=H*y
       const n=N1.copy(side).multiplyScalar(x).addScaledVector(axis,z)
       n.y=y*.36+.215;n.normalize()
       B.p.push(pt.x,pt.y,pt.z)
       B.n.push(n.x,n.y,n.z)
       B.uv.push(x,1.57+.22*z)
       B.c.push(clamp(tone.r*lum)*255,clamp(tone.g*lum)*255,clamp(tone.b*lum)*255)
    }
    add(.03,-.056,.657,light)
    add(-.051,.028,-.512,.619*light)
    for(let i=0;i<verts;i++){
       const a=TAU*i/verts+spin,skew=cos(5.*a)+sin(8.124*a+.532)
       const r=.219+.026*skew
       add(r*cos(a),r*sin(a),.127*sin(a*3.)+.081*cos(5.833*a),(.825+.064*skew)*light)
       const j=offset+2+i,k=offset+2+(i+1)%verts
       B.ii.push(offset,k,j,offset+1,j,k)
    }
 }
 function tuft(owner,cell,p,right,up,out,w,hue,level,flip){
    tufted(chunk(owner,'spray'),cell,p,right,up,out,w,hue,level,flip,true)
 }
 // Small orchard boughs used to be rectangular, even where the painted
 // leaf pattern reaches the edge of its swatch. Keep the leaf colour,
 // but shape the rim itself and roll each lobe around a different vein.
 // A small whorl costs about the same as the old two-by-two patch.
 function lobes(B,cell,p,side,up,normal,w,hue,light,flip){
    const start=B.p.length/3
    const seed=p.x*41.321+p.y*17.844+p.z*61.217
    const phase=sin(seed),tilt=cos(seed*3.843)
    const crown=w>.219
    const l=crown?10:w>.131?8:6
    const x0=.053*phase,y0=.048*tilt
    const c=cell%2,r=cell>>1,u=.244*(flip?-1:1)
    const amp=w*(.237+.056*tilt)
    const inv=1/max(.0001,w),invH=1/max(.0001,up.length())
    tone.setHex(hue)
    function petal(x,y,z,n,bright){
       const q=Q1.copy(p).addScaledVector(side,x).addScaledVector(up,y).addScaledVector(normal,z*amp)
       const t=N1.copy(normal).multiplyScalar(n).addScaledVector(side,x*inv*1.319).addScaledVector(up,y*invH*1.387)
       t.y+=.19
       t.normalize()
       const a=bright*light*(.896+.114*y+.068*t.y)
       B.p.push(q.x,q.y,q.z);B.n.push(t.x,t.y,t.z)
       B.c.push(255*clamp(tone.r*a),255*clamp(tone.g*a),255*clamp(tone.b*a))
       B.uv.push((c+.5)*.5+u*clamp(x*1.91,-1,1),1.-(r+.5)*.5+.245*clamp(y*1.912,-1,1))
    }
    petal(x0,y0,.772,1,1.093)
    // Larger sprays have a folded underside instead of an open rim.
    if(crown)petal(-y0,-x0,-.522,-.683,.712)
    const first=start+1+Number(crown)
    for(let j=0;j<l;j++){
       const theta=(j+.173*sin(seed+j*4.146))*TAU/l+phase*1.927
       const a=sin(theta),b=cos(theta)
       const shape=.44+.051*cos(3.*theta+seed)+.041*sin(4.*theta+tilt)+.039*(j%2)
       const bow=.182*sin(theta*2.+seed)+.136*cos(theta*5.-phase)
       const x=b*shape,y=a*(shape+.031*tilt)
       petal(x,y,bow-.077+.192*a*phase,.613+.13*bow,.86+.194*bow+.124*phase*b)
       const i=first+j,next=first+(j+1)%l
       B.ii.push(start,i,next)
       if(crown)B.ii.push(start+1,next,i)
    }
 }
 function patch(owner,id,cell,p,right,up,out,bend,hue,level,sx=1,sy=1,reverse=false,conform=0,normalMix=.32,origin=[0,0]){
   const B=chunk(owner,id),base=B.p.length/3
   if(owner==='arboretum'&&(id==='camphor'||id==='sprigs')){
      const diameter=right.length()
      if(diameter>(p.y>31?.365:.514))
         return tufted(B,cell,p,right,up,out,diameter*.434,hue,level,reverse,true)
      if(p.y>30.4||diameter>.159)
         return lobes(B,cell,p,right,up,out,diameter,hue,level,reverse)
   }
   if((id==='camphor'||id==='sprigs')&&owner.startsWith('garden')&&right.length()>.222)
      return tufted(B,cell,p,right,up,out,bend,hue,level,reverse,true)
   if((owner==='chosenBeds'||owner==='wildBark'||owner==='wayside'&&right.length()>.066||owner==='canopy'||owner==='evergreen'||owner==='hangingGarden'||owner.startsWith('garden'))&&id==='spray')return tufted(B,cell,p,right,up,out,bend,hue,level,reverse,owner==='evergreen'&&right.length()>.49||owner.startsWith('garden')&&p.y<34&&right.length()>.12)
   const {p:P,n:N,uv:Q,ii:I,c:C}=B
   const U=right.clone().normalize(),V=up.clone().normalize()
   const norm=out.clone().normalize()
   const radius=conform?Math.hypot(p.x-origin[0],p.z-origin[1]):0
   tone.setHex(hue)
   const left=cell%2===0?.003:.502,top=cell<2?.997:.494
   const full=cell===-1
   for(let j=0;j<=sy;j++){
     const y=j/sy,vv=y-.5
     for(let i=0;i<=sx;i++){
       const x=i/sx,uu=x-.5
       const pos=Q1.copy(p).addScaledVector(right,uu).addScaledVector(up,vv)
       const relief=bend*(.38-uu*uu*1.31-.96*vv*vv)
       pos.addScaledVector(norm,relief)
       if(conform){
         const R=Math.hypot(pos.x-origin[0],pos.z-origin[1]),scale=(radius+relief*conform)/R
         pos.x=origin[0]+(pos.x-origin[0])*scale;pos.z=origin[1]+(pos.z-origin[1])*scale
       }
       const n=N1.copy(norm).addScaledVector(U,uu*normalMix).addScaledVector(V,vv*normalMix).normalize()
       P.push(pos.x,pos.y,pos.z);N.push(n.x,n.y,n.z)
       if(id==='spray')Q.push((cell%4+.008+.984*(reverse?1.-x:x))*.25,1.-((cell>>2)+.008+.984*(1.-y))*.25)
       else Q.push(full?.004+.992*x:left+.488*(reverse?1-x:x),full?.02+.974*y:top-.481*(1-y))
       const light=level*(.854+.264*y)
       C.push(clamp(tone.r*light)*255,clamp(tone.g*light)*255,clamp(tone.b*light)*255)
       if(i&&j){
         const a=base+j*(sx+1)+i
         I.push(a-sx-2,a-sx-1,a,a-sx-2,a,a-1)
       }
     }
   }
 }
 // Keep the order in which the single-threaded nursery would have
 // emitted leaves. A transferred mesh remains intact until another
 // bed contributes to its material. Only those shared batches need
 // rebasing, followed by one linear copy at the end.
 function insert(list){
    for(const o of list){
       if(!o.userData.foliage){root.add(o);continue}
       const B=chunk(o.userData.source,o.userData.surface)
       const n=B.p.length/3,g=o.geometry
       if(!n)B.original=o
       B.p.accept(g.attributes.position.array)
       B.n.accept(g.attributes.normal.array)
       B.c.accept(g.attributes.color.array)
       B.uv.accept(g.attributes.uv.array)
       const a=g.index.array
       if(n){
          const shifted=new Uint32Array(a.length)
          for(let j=0;j<a.length;j++)shifted[j]=n+a[j]
          B.ii.accept(shifted)
       }else B.ii.accept(a)
    }
 }
 function finish(){
   for(const [key,B] of sets){
     if(!B.p.length)continue
     if(B.original&&B.p.length===B.original.geometry.attributes.position.array.length){
        root.add(B.original)
        continue
     }
     const geo=new T.BufferGeometry()
     geo.setAttribute('position',B.p.attr());geo.setAttribute('normal',B.n.attr())
     geo.setAttribute('uv',B.uv.attr())
     geo.setAttribute('color',B.c.attr(Uint8Array,3,true))
     geo.setIndex(B.ii.attr(B.p.length/3<=65535?Uint16Array:Uint32Array,1));geo.computeBoundingBox();geo.computeBoundingSphere()
     const o=new T.Mesh(geo)
     o.name=key;o.userData={title:'枝叶 · '+key,source:B.owner,surface:B.id,foliage:true}
     o.castShadow=true;o.receiveShadow=true
     root.add(o)
   }
 }
 // Anchored tapered blades with a soft lean in the direction of the light.
 function blade(owner,p,a,w,h,lean,hue){
   if(owner==='garden'&&p.y<32.23){
     const d=kerb(p.x,p.z)
     if(d<-.011)return
     const t=clamp((d+.011)/.129)
     h*=.291+.709*t
     lean*=.125+.875*t
   }
   const B=chunk(owner,'tuft'),k=B.p.length/3
   tone.setHex(hue)
   const right=polar(w,a,0)
   const tip=polar(lean,a+PI/2,h).add(v(.29*h,.01*h,.06*h))
   const n=polar(.22,a-.42,.974).normalize()
   for(let j=0;j<5;j++){
     const t=j<2?0:j===4?1:.54
     const q=p.clone().addScaledVector(right,j===4?0:(j%2===0?-1:1)*(1-t*.55))
     q.x+=tip.x*t*t;q.z+=tip.z*t*t;q.y+=tip.y*t
     B.p.push(q.x,q.y,q.z);B.n.push(n.x,n.y,n.z)
     let g=.75+.65*t
     B.c.push(255*clamp(tone.r*g),255*clamp(tone.g*g),255*clamp(tone.b*g));B.uv.push(t,tip.y)
   }
   B.ii.push(k,k+1,k+3,k,k+3,k+2,k+2,k+3,k+4)
 }
 function tendril(owner,nodes,width){
   const B=chunk(owner,'twigs'),canopy=owner==='canopy',sides=width<.031?3:5
   let lastRight
   for(let j=0;j<nodes.length;j++){
     const p=nodes[j],t=j/(nodes.length-1),r=width*(1-.912*t)
     const k=B.p.length/3
     const dir=nodes[Math.min(nodes.length-1,j+1)].clone().sub(nodes[Math.max(j-1,0)]).normalize()
     const right=lastRight?lastRight.clone().addScaledVector(dir,-dir.dot(lastRight)):
        v(1,0,0).cross(dir)
     if(right.lengthSq()<.000001)right.set(0,0,1).cross(dir)
     right.normalize()
     if(canopy)lastRight=right
     const up=dir.clone().cross(right).normalize()
     for(let i=0;i<sides;i++){
       const a=i*TAU/sides,n=right.clone().multiplyScalar(cos(a)).addScaledVector(up,sin(a))
       const u=p.clone().addScaledVector(n,r)
       B.p.push(u.x,u.y,u.z);B.n.push(n.x,n.y,n.z)
       B.c.push(42,52,13);B.uv.push(t,i/sides)
       const a0=k+i,a1=k+(i+1)%sides
       if(j>0)B.ii.push(a0-sides,a1-sides,a0,a1-sides,a1,a0)
     }
   }
 }
 // Folded leaflets turn around a common vein. Unlike a billboard this keeps
 // a tapered profile at grazing angles, especially on the sunlit boundary.
 // Slender, folded tufts root in their own local frame on the bark.
 const mossShape=[[0,0,0,.321],[-1,.679,0,.846],[0,.779,.14,1.134],[1,.667,0,.697],[0,1.161,.163,1.42]]
 function velvet(owner,p,n,U,V,size,R,hue){
    const B=chunk(owner,'frond'),count=R(7,17)|0,phi=R(0,TAU)
    tone.setHex(hue)
    const P=v(),N=v(),Y=n.clone().addScaledVector(UP,.253).normalize()
    for(let k=0;k<count;k++){
       const a=phi+k*2.39996+.22*R(),x=cos(a),y=sin(a)
       const shade=R(.781,1.21),dist=Math.sqrt((k+.113)/count)
       const len=size*R(.139,.337)*(1.-.641*dist),w=len*R(.178,.501)
       const a0=size*dist*.32,b0=-size*(.041+.108*dist*dist)
       const tip=R(-.396,.413),i=B.p.length/3
       for(const [j,z,q,l] of mossShape){
          const s=a0+len*z*(.56*dist+.293*tip)
          P.copy(p).addScaledVector(U,x*s-y*w*j).addScaledVector(V,y*s+x*w*j).addScaledVector(Y,b0+len*(z+q))
          N.copy(Y).addScaledVector(U,x*.27-y*j*.516).addScaledVector(V,y*.27+x*j*.516).normalize()
          B.p.push(P.x,P.y,P.z);B.n.push(N.x,N.y,N.z);B.uv.push(0,0)
          B.c.push(255*clamp(tone.r*l*shade),255*clamp(tone.g*l*shade),255*clamp(tone.b*l*shade))
       }
       B.ii.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+4,i+3)
    }
 }
 // Curved pinnate fronds for the waist-height beds and the damp roots.
 // Leaflets are joined at the rachis. Unlike the very distant blades the
 // lower leaflets spring from the shaded underside and curl at the edge.
 function fern(owner,p,n,L,a,light,hue){
    const B=chunk(owner,'frond')
    const D=polar(.813,a,.226).addScaledVector(n,.74).normalize()
    const U=UP.clone().cross(D).normalize(),F=D.clone().cross(U).normalize()
    const phi=a+.467*sin(181.7*p.x-97.1*p.z+167.3*p.y)
    const k=sin(38.7*a+phi*13.682),pitch=.219+.171*k
    tone.setHex(hue)
    const stem=t=>p.clone().addScaledVector(D,L*(t-.043))
       .addScaledVector(U,.114*L*t*sin(phi+3.21*t))
       .addScaledVector(UP,L*(pitch*sin(2.92*t)-.114*t*t-.021))
    const vein=F.clone().lerp(n,.471).normalize()
    function vertex(q,normal,val,x=0,t=0){
       const i=B.p.length/3
       B.p.push(q.x,q.y,q.z);B.n.push(normal.x,normal.y,normal.z)
       B.c.push(255*clamp(tone.r*val),255*clamp(tone.g*val),255*clamp(tone.b*val))
       B.uv.push(x,3.+t)
       return i
    }
    let prev
    const m=L>.117?7:5
    for(let j=0;j<=m+1;j++){
       const t=j/(m+1),q=stem(t),s=L*(.0116-.0069*t)
       const h=vertex(q.clone().addScaledVector(U,-s),vein,.79+t*.22)
       vertex(q.clone().addScaledVector(U,s),vein,.528+.21*t)
       if(j)B.ii.push(prev,prev+1,h,h,h+1,prev+1)
       prev=h
    }
    for(let j=0;j<m;j++)for(const sign of [-1,1]){
       const t=(j+.542+.2*sign)/(m+.533),turn=a+1.476*sign+phi+2.4*j
       const span=L*(.281-.159*t+.051*sin(3.9*t)+.032*cos(turn))
       const tip=U.clone().multiplyScalar(sign*(.96-.309*t)).addScaledVector(D,.257+.554*t)
          .addScaledVector(F,.262*sin(turn)).normalize()
       const side=vein.clone().cross(tip).normalize()
       const w=span*(.156+.049*cos(.731+5.6*turn))
       const origin=stem(t)
       const twist=.399*sin(turn)
       const S=.741+.321*t+.115*cos(turn)
       const V=(u,y)=>{
          const leaf=sin(PI*y)
          const edge=w*u*(.994+.096*sin(12.*y+u+phi))*leaf
          const q=origin.clone().addScaledVector(tip,span*y)
             .addScaledVector(side,edge+.122*leaf*span*twist)
             .addScaledVector(vein,span*(.132*leaf-.093*y*y)+edge*twist-.34*abs(edge))
          const n0=vein.clone().addScaledVector(side,.45*u-.74*twist).addScaledVector(tip,.517*y-.123).normalize()
          return vertex(q,n0,light*S*(.838+.271*y+.146*(1.-abs(u))+.092*u),u,y)
       }
       const b=V(0,0)
       let l
       for(let y of [.236,.513,.773]){
          const x=V(-1,y)
          V(0,y);V(1,y)
          if(l===undefined)B.ii.push(b,x,x+1,b,x+1,x+2)
          else for(let k=l;k<=l+1;k++)B.ii.push(k,k+3,k+1,k+1,k+3,k+4)
          l=x
       }
       const e=V(0,1)
       B.ii.push(l,e,l+1,l+1,e,l+2)
    }
 }
 const pinna=[[0,0,0,.592],[.314,-.064,.009,.747],[.513,0,.039,1.074],
    [.388,.072,.007,.825],[.651,-.059,.002,.899],[.724,.055,-.014,.978],[1,0,-.039,1.233]]
 function frond(owner,p,n,length,az,light,hue){
    if((owner==='chosenBeds'&&p.x>7&&p.x<11&&p.z>16.73&&p.z<19.2)||(owner==='wildBark'||owner==='roots')&&p.y<35.81&&length>.035||owner==='windowBox'||owner==='neighbourhood')
       return fern(owner,p,n,length,az,light,hue)
    const B=chunk(owner,'frond')
    const dir=polar(.71,az,.21).addScaledVector(n,.84).normalize()
    const side=UP.clone().cross(dir).normalize()
    const normal=dir.clone().cross(side).normalize().lerp(n,.49).normalize()
    const seed=p.x*23.78-p.z*43.55+p.y*29.67+az*.69
    const curve=sin(seed),twist=cos(seed*.789)
    tone.setHex(hue)
    const vertex=(q,nn,u,t,g)=>{
       B.p.push(q.x,q.y,q.z);B.n.push(nn.x,nn.y,nn.z)
       const l=g*light
       B.c.push(255*clamp(tone.r*l),255*clamp(tone.g*l),255*clamp(tone.b*l))
       B.uv.push(u,3.+t)
    }
    const rows=length<.146||owner==='canopy'||owner==='evergreen'?3:4
    let prev=-1
    for(let j=0;j<=rows;j++){
       const t=j*.977/rows
       const core=p.clone().addScaledVector(dir,length*(t-.047))
          .addScaledVector(UP,length*((.133+.063*curve)*sin(t*3.063)-.136*t*t-.018))
          .addScaledVector(side,length*t*t*.131*twist)
       const base=B.p.length/3
       const stem=.013-.009*t
       for(const sign of [-1,1])vertex(core.clone().addScaledVector(side,sign*stem*length),normal,.23,0,.573+.291*t)
       if(prev>=0)B.ii.push(prev,prev+1,base,base,prev+1,base+1)
       prev=base
       if(j===rows)break
       for(const sign of [-1,1]){
          const k=B.p.length/3
          const shift=sin(2.61*j+seed+sign*.931)
          const w=length*((rows===3?1.076:.964)+.107*shift-.524*t)
          const tip=side.clone().multiplyScalar(sign*(.302-.103*t+.029*curve))
             .addScaledVector(dir,.213+.13*t+.037*shift).addScaledVector(normal,.061*twist+.048*shift)
          const lip=normal.clone().cross(tip).normalize()
          // A raised spine, broad shoulders, narrow heel and turned tip.
          for(const [u,f,h,g] of pinna){
             const bend=h+sin(PI*u)*(.016+.022*shift)+t*f*.327
             const pt=core.clone().addScaledVector(tip,w*u).addScaledVector(lip,w*f).addScaledVector(normal,w*bend)
             const nn=normal.clone().addScaledVector(lip,3.21*f+.269*shift).addScaledVector(dir,.472*u-.194).normalize()
             vertex(pt,nn,f*4.94,u,g*(.764+.461*t))
          }
          B.ii.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+3,k+2,k+5,k+2,k+4,k+6,k+5,k+2,k+6)
       }
    }
 }
 // Summer drifts of star flowers, with dark centres on raised stalks.
 function bloom(p,az,size,hue,owner="garden"){
   const B=chunk(owner,'pollen'),idx=B.p.length/3
   const up=owner==='neighbourhood'?polar(.728+.11*sin(p.y*67.),az,.691).normalize():polar(.41,az,.913).normalize()
   function mark(q,tone,h){
     B.p.push(q.x,q.y,q.z)
     B.n.push(up.x,up.y,up.z)
     B.c.push(255*clamp(tone.r*h),255*clamp(tone.g*h),255*clamp(tone.b*h))
     B.uv.push(0,0)
   }
   const core=new T.Color(0xe88429),tip=new T.Color(0xffd641)
   const left=polar(1.,az+PI/2,0),right=left.clone().cross(up)
   tone.setHex(hue)
   const n=hue===0xfffbea||hue===0xf8f5ef?8:5
   const r=size*(owner==='garden'?.64:.89)
   // Five shallow cups, a folded ridge, a turned-back outer edge and
   // a little boss of pollen. The smallest blossoms are hand-sized in
   // the nearest basin, so their petal roots must join the receptacle.
   const pot=owner==='neighbourhood'||owner==='windowBox'||owner==='wayside'&&size>.0126
   if(owner==='chosenBeds'||pot){
      const feature=owner==='chosenBeds'&&p.y>31&&p.x>7.1&&p.x<11&&p.z>16&&p.z<19.1
      const offset=sin(14.32*p.x+.74*p.y+17.91*p.z)
      const turn=pot?.707+offset*.199:.551+offset*.268
      const F=polar(turn,az,1.12-turn).normalize()
      const U=polar(1,az+PI/2,0),V=F.clone().cross(U)
      const map=(x,y,z)=>p.clone().addScaledVector(U,r*x).addScaledVector(V,r*z).addScaledVector(F,r*y)
      function put(q,c,g,x,y){
         const j=B.p.length/3
         B.p.push(q.x,q.y,q.z)
         const N=F.clone().addScaledVector(U,x*.22).addScaledVector(V,y*.22).normalize()
         B.n.push(N.x,N.y,N.z);B.uv.push(0,0)
         B.c.push(clamp(c.r*g)*255,clamp(c.g*g)*255,clamp(c.b*g)*255)
         return j
      }
      const center=put(map(0,.281,0),tip,1.17,0,0)
      const lobes=n*2
      for(let k=0;k<lobes;k++){
         const a=k*TAU/lobes,dx=cos(a),dy=sin(a)
         const j=put(map(dx*.327,.108,dy*.327),k%2?core:tip,.931,dx,dy)
         B.ii.push(center,j,k===lobes-1?center+1:j+1)
      }
      if(feature)for(let k=0;k<11;k++){
         const t=k*2.4,d=.227*Math.sqrt(k/11)
         const z=.299-.33*d
         const x=d*cos(t),y=d*sin(t)
         const j=put(map(x,z+.071,y),tip,1.327,x,y)
         for(let s=0;s<3;s++){
            const a=s*TAU/3
            put(map(x+.049*cos(a),z-.031,y+.049*sin(a)),s===0?core:tip,.914,x,y)
         }
         B.ii.push(j,j+1,j+2,j,j+2,j+3,j,j+3,j+1)
      }
      const nLong=feature?8:pot&&size<.015?3:4
      for(let k=0;k<n;k++){
         const a=az+TAU*k/n+.041*sin(2*k+offset)
         const dy=sin(a),dx=cos(a)
         const width=(n>6?.327:pot?.511:.41)*(.961+.09*sin(4.*k+.61+offset))
         const lift=.139+.081*sin(1.821*k+offset)
         const scale=.889+.073*sin(2.423*k-1.871*offset)
         let previous
         for(let i=0;i<=nLong;i++){
            const t=i/nLong
            const f=.11+t*scale
            const spread=width*(.049+Math.pow(sin(PI*t*(pot?.959:.978)),pot?.432:.541))*(.658+.49*t)
            const row=[]
            for(let u=-1;u<=1;u++){
               const side=spread*u+.057*t*sin(az+t*2.+k)
               const along=f-.032*t*u*u-(pot&&i===nLong&&u===0?.022:0)
               const x=dx*along-dy*side,y=dy*along+dx*side
               const hi=.068+t*(lift+.106*t)+.27*Math.abs(side)+u*.047*t
               const col=tone.clone().lerp(core,.663*(1.-t)**4)
               row.push(put(map(x,hi,y),col,.796+.287*t+.086*(1.-Math.abs(u)),x,y))
            }
            if(previous)for(let d=0;d<2;d++){
               const b=previous[d],c=previous[d+1],e=row[d],f=row[d+1]
               B.ii.push(b,e,c,c,e,f)
            }
            previous=row
         }
      }
      return
   }
   const top=p.clone().addScaledVector(up,.311*r)
   mark(top,tip,1.083)
   for(let k=0;k<n;k++){
      const a=TAU*k/n+az,off=.637*PI/n
      const pt=(q,t,f)=>p.clone().addScaledVector(left,r*cos(q)*t).addScaledVector(right,r*sin(q)*t).addScaledVector(up,r*f)
      const b=idx+1+k*7
      mark(pt(a,.248,.072),core,.926)
      mark(pt(a-.777*off,.294,.067),tone,.771)
      mark(pt(a+.777*off,.294,.067),tone,.725)
      mark(pt(a-.81*off,.81,.105),tone,.949)
      mark(pt(a+.81*off,.854,.109),tone,.964)
      mark(pt(a-.327*off,.99,.236),tone,1.132)
      mark(pt(a+.289*off,1.,.261),tone,1.071)
      B.ii.push(idx,b,idx+1+((k+1)%n)*7,b+1,b+2,b+3,b+3,b+2,b+4,b+3,b+4,b+5,b+5,b+4,b+6)
   }
 }
 const ivyWide=[
    [0,.244,1.182],[0,0,.72],[-.349,-.141,1.03],[-.764,-.098,1.153],
    [-.65,.106,.827],[-.842,.241,.93],[-1.012,.436,1.112],[-.906,.526,.94],
    [-.717,.574,.867],[-.419,.534,.71],[-.339,.739,.921],[-.182,.947,1.032],
    [0,1.171,1.291],[.194,.96,1.071],[.334,.803,.953],[.412,.538,.914],
    [.659,.596,.82],[.878,.551,.931],[1.041,.471,1.22],[.878,.263,.944],
    [.656,.119,.782],[.766,-.09,1.126],[.371,-.134,1.01]
 ]
 const ivySmall=[
    [0,.253,1.144],[0,0,.739],[-.376,-.117,.99],[-.803,-.077,1.128],[-.643,.121,.861],
    [-1.052,.468,1.094],[-.779,.553,.897],[-.432,.514,.727],[-.282,.853,.971],
    [0,1.141,1.19],[.281,.841,.999],[.44,.513,.849],[.832,.571,1.032],[1.014,.491,1.187],
    [.68,.142,.853],[.744,-.101,1.12],[.343,-.138,.941]
 ]
 // A folded, lobate ivy leaf, connected at the stalk. The two faces are
 // lit separately. A small central spine catches grazing light.
 function ivy(owner,p,a,turn,w,L,hue,lum,folded=false){
    const B=chunk(owner,'frond'),k=B.p.length/3
    tone.setHex(hue)
    const U=polar(1,a+PI/2,0),N=polar(1,a,0)
    const V=U.clone().multiplyScalar(sin(turn)).addScaledVector(UP,-cos(turn)).addScaledVector(N,.31)
    const side=U.multiplyScalar(cos(turn)).addScaledVector(UP,sin(turn))
    const normal=N.clone().addScaledVector(UP,.32)
    if(folded||owner==='chosenBeds'||owner==='wayside'&&p.x>35.1&&p.z< -9.4||(owner==='wildBark'||owner==='roots')&&p.y<34.9&&w>.012){
       // A rooted five-lobed blade. The stalk sits in a cleft between its
       // two basal lobes, each rib flaring away from the petiole.
       const skew=.135*cos(34.*p.y+28.*p.z),angle=5.97*turn+18.47*p.x
       const arch=.15+.113*sin(angle),ridge=.066+.043*cos(angle)
       const fan=[
         [0,0,.78],[-.202,-.049,.904],[-.491,-.1,1.07],[-.757,-.083,1.132],
         [-.665,.091,.844],[-.723,.224,.809],[-.905,.284,.896],[-1.03,.467,1.217],
         [-.838,.536,.927],[-.661,.559,.75],[-.444,.527,.71],[-.39,.716,.889],
         [-.25,.828,.891],[-.18,.921,.975],[0,1.174,1.29],
         [.157,.948,1.11],[.271,.834,.877],[.365,.724,.989],[.396,.567,.884],
         [.67,.611,.875],[.833,.561,.996],[1.035,.481,1.196],[.816,.303,.843],
         [.763,.222,.861],[.647,.105,.888],[.811,-.044,1.16],[.534,-.077,1.01],[.22,-.047,.91]
       ]
       const add=(x,y,s,g)=>{
          const dx=x*s,dy=.257*(1.-s)+s*y
          const camber=arch*sin(PI*dy)+ridge*(1.-s)+.172*dx*dx+.061*dx*sin(13.*dy+angle)
          const q=p.clone().addScaledVector(V,dy*L).addScaledVector(side,(dx+dy*skew)*w).addScaledVector(N,camber*w)
          const n=normal.clone().addScaledVector(side,dx*-.43+.054*sin(21.*dy)).addScaledVector(UP,.34-.613*dy).normalize()
          const pigment=(.824+.224*s)*g*lum
          B.p.push(q.x,q.y,q.z);B.n.push(n.x,n.y,n.z);B.uv.push(dx,dy-3.)
          B.c.push(255*clamp(tone.r*pigment),255*clamp(tone.g*pigment),255*clamp(tone.b*pigment))
       }
       const n=fan.length
       add(0,0,0,1.17)
       for(let s of [.446,1])for(let [i,[x,y,g]] of fan.entries()){
          const rib=[3,7,14,21,25].includes(i)
          add(x,y,s,rib&&s<1?1.54:s===1?g:.84)
       }
       for(let j=0;j<n;j++){
          const a=k+1+j,b=k+1+(j+1)%n
          B.ii.push(k,a,b,a,a+n,b+n,a,b+n,b)
       }
       return
    }
    // A light version for the long chains on the ramparts. One fan
    // follows the five lobes, with a basal cleft, rolled edges and veins
    // drawn in the same coordinates as the close-up leaves.
    const phase=24.169*p.y-19.51*p.x+turn*1.71+37.23*p.z
    const curl=sin(phase),slant=.126*cos(1.67*phase),reach=1+.133*curl
    const irregular=.097*sin(2.31*phase)
    const pattern=w>.033?ivyWide:ivySmall
    const h=.227+slant*.23
    for(let j=0;j<pattern.length;j++){
       const [u,t,d]=pattern[j]
       const x=u*(.95+.088*cos(phase))+t*t*slant
       const y=(j===0?h:t)+x*irregular
       const z=j===1?0:.128*sin(3.6*y)+.191*u*u+.071*sin(t*8.72+phase)*u+(j===0?.154:.006)-.152*t*t*curl
       const q=p.clone().addScaledVector(V,y*L*reach).addScaledVector(side,x*w).addScaledVector(N,z*w)
       const nn=normal.clone().addScaledVector(side,-.331*u-.131*curl).addScaledVector(UP,.357-.47*t+.128*curl).normalize()
       B.p.push(q.x,q.y,q.z);B.n.push(nn.x,nn.y,nn.z)
       B.uv.push(u,(j===0?h:t)-3)
       const val=d*lum*(.912+.153*sin(phase+u*1.27+y*5.62))
       B.c.push(255*clamp(tone.r*val),255*clamp(tone.g*val),255*clamp(tone.b*val))
    }
    for(let j=1;j<pattern.length;j++)B.ii.push(k,k+j,j+1===pattern.length?k+1:k+j+1)
 }
 // A cupped leaf with a folded midrib and a turned lip, for low sills.
 // The two longitudinal creases carry the picked-out light into the GLB.
 const sprig=[[0,0,.0,.57],[.28,-.73,.041,.903],[.34,0,.093,1.01],[.28,.672,.036,.849],[.674,-1.,0,1.12],[.697,0,.066,1.217],[.658,.922,.03,.984],[.942,-.603,-.069,1.29],[1.07,.065,-.094,1.15],[.91,.714,-.115,1.082]]
 function geranium(owner,p,az,L,depth,turn,hue,shade,near=false){
    const B=chunk(owner,'frond'),k=B.p.length/3
    const right=polar(1,az+PI/2,0),forward=onAngle(az)
    const field=owner==='chosenBeds'
    const width=L*(field?.249+.076*sin(az+turn*5.41):.374+.093*sin(az+turn*4.86))
    const N=forward.clone().multiplyScalar(-sin(turn)).addScaledVector(UP,cos(turn))
    const dir=forward.multiplyScalar(cos(turn)).addScaledVector(UP,sin(turn))
    tone.setHex(hue)
    const roll=.248*sin(az*4.46+turn)
    // At the spillway the viewer sees both faces of the leaves. Each
    // edge rolls away from its rib at a slightly different rate.
    if(near&&(L>.046||owner==='chosenBeds')){
       const phase=az*4.163+turn*2.314
       const add=(t,u)=>{
          const edge=Math.abs(u),arch=sin(PI*t)
          const flare=Math.pow(Math.max(.0001,arch),.69)*(.69+.539*t)
          const wave=sin(28*t+u*1.47+phase)
          const widthAt=flare*(1+(field?.091:.046)*wave+.079*u*sin(t*7.44+phase))
          const across=widthAt*u,slip=.124*t*sin(2.78*t+az)
          const curl=.055*edge*wave+.111*roll*across
          const lift=(.23-.056*edge+.041*cos(phase)+.063*edge*edge+curl)*arch-(depth+.04)*t*t*t
          const q=Q1.copy(p).addScaledVector(right,(across+slip)*width*.892)
             .addScaledVector(dir,L*(t+.061*across*roll)).addScaledVector(N,L*lift)
          const n=N1.copy(N).addScaledVector(dir,-.63*cos(PI*t)+2.41*depth*t*t)
             .addScaledVector(right,.36*u-.52*u*edge-roll*.56-.331*u*wave).normalize()
          const light=shade*(.68+.392*arch+.394*t+.061*wave*edge+.183*(1.-edge)*arch)
          B.p.push(q.x,q.y,q.z);B.n.push(n.x,n.y,n.z)
          B.uv.push(across*(field?1.41:1),3+t)
          B.c.push(clamp(tone.r*light)*255,clamp(tone.g*light)*255,clamp(tone.b*light)*255)
       }
       const rows=L>.093?10:L>.031?8:6
       add(0,0)
       for(let i=1;i<rows;i++){
          const b=B.p.length/3
          for(let x=-2;x<=2;x++)add(i/rows,x*.5)
          for(let j=b;j<b+4;j++){
             if(i===1)B.ii.push(k,j,j+1)
             else B.ii.push(j-5,j,j+1,j-5,j+1,j-4)
          }
       }
       const end=B.p.length/3
       add(1,0)
       for(let j=end-5;j<end-1;j++)B.ii.push(j,end,j+1)
       return
    }
    for(const [t,side,offset,val] of sprig){
       const slide=.112*sin(2.78*t+az)*t
       const dx=(side+slide)*width
       const bend=offset+roll*side*.246+.19*sin(PI*t)-depth*t*t*t
       const q=p.clone().addScaledVector(right,dx).addScaledVector(dir,L*t).addScaledVector(N,L*bend)
       const n=N.clone().addScaledVector(dir,-.3+.89*t+depth*t).addScaledVector(right,.44*side-roll).normalize()
       const s=shade*val
       B.p.push(q.x,q.y,q.z);B.n.push(n.x,n.y,n.z);B.uv.push(side,3+t)
       B.c.push(255*clamp(tone.r*s),255*clamp(tone.g*s),255*clamp(tone.b*s))
    }
    B.ii.push(k,k+1,k+2,k,k+2,k+3)
    for(let j=k+1;j<=k+5;j++)if((j-k)%3)B.ii.push(j,j+3,j+1,j+1,j+3,j+4)
 }
 return {insert,patch,knot,lance,tuft,blade,tendril,frond,bloom,ivy,velvet,finish,geranium}
}
function surface(mesh,density,R,fn){
 const {position:P,normal:N}=mesh.geometry.attributes,idx=mesh.geometry.index.array
 const a=v(),b=v(),c=v(),na=v(),nb=v(),nc=v(),A=v(),B=v()
 for(let i=0;i<idx.length;i+=3){
   a.fromBufferAttribute(P,idx[i]);b.fromBufferAttribute(P,idx[i+1]);c.fromBufferAttribute(P,idx[i+2])
   const qty=Math.floor(.5*density*A.subVectors(b,a).cross(B.subVectors(c,a)).length()+R())
   if(!qty)continue
   na.fromBufferAttribute(N,idx[i]);nb.fromBufferAttribute(N,idx[i+1]);nc.fromBufferAttribute(N,idx[i+2])
   for(let j=0;j<qty;j++){
     const u=Math.sqrt(R()),x=1-u,y=u*R(),z=u-y
     const p=v().addScaledVector(a,x).addScaledVector(b,y).addScaledVector(c,z)
     const n=v().addScaledVector(na,x).addScaledVector(nb,y).addScaledVector(nc,z).normalize()
     fn(p,n)
   }
 }
}
// Six low-resolution depth maps filter leaf fans completely buried in the
// solid canopy or in adjacent boughs. Keep a margin for grazing directions.
function visibleShell(mesh){
 const quantum=.357,side=210,count=side*side
 const largest=new Float32Array(count*3).fill(-Infinity)
 const smallest=new Float32Array(count*3).fill(Infinity)
 const bin=(x,z)=>Math.floor(x/quantum+105)+side*Math.floor(z/quantum+105)
 const scrape=(offset,q)=>{
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const u=offset+i+side*j
     largest[u]=max(largest[u],q);smallest[u]=min(smallest[u],q)
   }
 }
 const P=mesh.geometry.attributes.position
 for(let i=0;i<P.count;i++){
   const x=P.getX(i),y=P.getY(i)-51.65,z=P.getZ(i)
   scrape(bin(x,y),z)
   scrape(bin(x,z)+count,y)
   scrape(bin(y,z)+2*count,x)
 }
 const edge=(i,u)=>u>largest[i]-1.489||u<smallest[i]+1.489
 return p=>{
    let {x,y,z}=p;y-=51.65
    return edge(bin(x,y),z)||edge(bin(x,z)+count,y)||edge(bin(y,z)+2*count,x)
 }
}
// The smallest sprays grow beyond the rounded mass. Each starts on the
// measured surface, branching into fans on a sloping, bent twig. The lower
// edge has pendant growth while upper tips reach towards the light.
function fringe(tree,S,visible){
 const R=rng(4703019)
 const lean=(p,az,reach,dh)=>p.clone().add(polar(reach,az,dh))
 surface(tree,.551,R,(p,n)=>{
    if(!visible(p)||p.y<43.03)return
    const wave=.457*sin(.716*p.x-.474*p.z+.165*p.y)+.317*cos(.316*p.x+.463*p.y)+.226*sin(p.z*.768-.141*p.y)
    const a=Math.atan2(p.x+2.65,p.z+5.3)
    const radial=Math.hypot((p.x+2.65)/26.3,(p.z+5.3)/19.7)
    const low=clamp((51-p.y)/6.1),top=clamp((p.y-51.3)/9)
    const rim=clamp((radial-.546)*3.127)
    const drape=rim*low
    const drop=R()<.166+.329*drape-.126*top
    if(n.y<-.37&&rim<.35||R()>.529+.237*wave+.319*rim) return
    const w=R(.249,.756)*(1+.681*drape+.174*wave)
    const roll=R(-.673,.695)
    const az=a+.376*wave+roll
    const slope=R(-.021,.51)+top*.386-(drop?.529:.096)-drape*(drop?.798:.358)
    const axis=polar(.482+.261*rim,az,slope).addScaledVector(n,.792).normalize()
    const start=p.clone().addScaledVector(n,-.11*w)
    const joint=p.clone().addScaledVector(axis,.56*w).add(polar(.17*w,az+PI/2,w*.168))
    const end=p.clone().addScaledVector(axis,w).add(polar(.218*w,az+roll,w*(drop?-.273:.151)))
    if(start.distanceToSquared(end)<.007)return
    S.tendril('canopy',[start,joint,end],w*.0192)
    const coast=wave+.21*R(-1,1)+top*.519+.26*n.y
    const hue=coast>.516?0xfcff9b:coast>-.056?0xf1ffc5:coast>-.46?0xc1ffe5:0xa0edff
    const level=R(.862,1.103)+.102*wave+.188*top+.088*n.y
    const sun=R()>.376
    for(let i=-1;i<2;i++){
       const bearing=az+i*R(.688,1.106)+.173*roll
       const reach=(i===0?.504:R(.257,.39))*w
       const A=i===0?end:joint.clone().lerp(end,i===1?.283:.068)
       const tip=lean(A,bearing,reach,reach*(slope+R(-.372,.628)))
       const q=A.clone().lerp(tip,.622).add(v(0,reach*.169,0))
       S.tendril('canopy',[A,q,tip],w*.0134)
       const N=polar(.84,bearing,.557).lerp(n,.321).addScaledVector(UP,.29).normalize()
       const along=polar(1,bearing+PI/2,.063).addScaledVector(UP,R(-.339,.313)).normalize()
       const up=N.clone().cross(along).normalize()
       const size=w*(i?R(.31,.68):R(.57,.841))
       const mid=q.clone().lerp(tip,.116)
       S.patch('canopy','spray',R(0,16)|0,mid,along.multiplyScalar(size),up.multiplyScalar(size*R(.623,1.046)),N,.368*size,hue,level*(i===0?1.147:.951),2,2,i===1,0,.489)
       if(i===0||sun&&R()>.43){
          const bud=top>.37?(coast>.214?0xc2d562:0x72a755):(coast>.087?0x86a94e:0x4b8b61)
          S.frond('canopy',tip,N,w*R(.199,.467),bearing+.14,level*1.087,bud)
       }
    }
 })
}

// Both tower beds already have hand-placed leaves. Projecting canopy
// cards on their moss can send a several-metre bough through the ceiling.
const towerBed=id=>id==='lookout'||id==='grassTower'
function foliage(root,S,zone='both',dispatch){
 let R=rng(947)
 const tips=rng(372096)
 function bough(owner,p,n,w,h,shade,colour,id,cell,edge=false){
   const axis=polar(1.,.937+.213*sin(.361*p.x+.36*p.z)+.14*sin(.67*p.y),.057)
   const u=axis.addScaledVector(n,-axis.dot(n))
   if(u.lengthSq()<.22)u.crossVectors(v(.7,.23,-.42),n)
   u.normalize()
   const v1=n.clone().cross(u).normalize()
   const angle=R(-.79,.79),roll=owner.startsWith('garden')?R(-.239,.22):R(-.34,.362)
   const U=u.clone().multiplyScalar(cos(angle)).addScaledVector(v1,sin(angle))
   const V=v1.clone().multiplyScalar(cos(angle)).addScaledVector(u,-sin(angle))
   V.applyAxisAngle(U,roll)
   const N=U.clone().cross(V).normalize().lerp(UP,.176).normalize()
   const garden=owner.startsWith('garden')
   const upFace=clamp((n.y-.25)*1.83)
   const base=p.clone().addScaledVector(n,w*(garden?-.028-.043*upFace:edge?-.021:.005))
   const small=garden&&upFace>.21
   S.patch(owner,id,cell,base,U.multiplyScalar(w),V.multiplyScalar(h),N,w*(garden?.558:.466),colour,shade,small?3:2,small?3:2,R()>.5)
 }
 if(zone!=='low'){
 const visible=visibleShell(root.getObjectByName('crown'))
 // Large patches follow their supporting bough. The fringe, its understory
 // and the sun-facing tips have deliberately different paint scales.
 const tree=root.getObjectByName('crown')
 fringe(tree,S,visible)
 skirts(S)
 const shade =(p)=>.47*sin(p.x*.201+p.z*.276+p.y*.127)+.322*cos(p.z*.431-p.y*.451)+.208*sin(p.x*.666+p.z*.077)
 function tuft(p,n,w,h,small=false){
    const az=Math.atan2(p.x+2.65,p.z+5.3)
    const lean=.36*sin(az*5+.73)+.18*sin(p.y*.51+p.z*.61)
    const swell=clamp((p.y-51.5)/5.2)
    const heading=.937+.32*sin(p.x*.432+p.y*.328)+.51*cos(p.z*.287-p.x*.193)
    const forward=polar(1.,az+.24*sin(.841*p.y+.247*p.x),0).lerp(polar(1.,heading,0),swell).normalize()
    const right=v().crossVectors(UP,forward).normalize()
    const buoy=clamp(n.y*.413+.42)
    const wisp=R(-.897,.848)
    const normal=n.clone().lerp(forward.clone().setY(.548+1.12*swell).normalize(),small?.268:.384).normalize()
    const U=right.clone().addScaledVector(normal,-right.dot(normal)).normalize()
    const V=normal.clone().cross(U).normalize()
    if(V.y<0){U.negate();V.negate()}
    const angle=lean*(1.-swell)+wisp+R(-.33,.36)*swell
    const u=U.clone().multiplyScalar(cos(angle)).addScaledVector(V,sin(angle))
    const v0=V.clone().multiplyScalar(cos(angle)).addScaledVector(U,-sin(angle))
    const roll=small?R(-.675,.62):R(-.439,.42)
    v0.applyAxisAngle(u,roll)
    normal.crossVectors(u,v0).normalize()
    const base=p.clone().addScaledVector(n,small?R(.146,.336):R(-.037,.106)*w)
    const high=clamp((p.y-44.)/17.4),m=shade(p)
    const warm=m*.257+.644*high+.171*buoy+R(-.094,.056)
    const hue=warm>.818?0xfffb9c:warm>.642?0xfdfdad:warm>.494?0xe7f6c4:warm>.291?0xbfefe4:0x98e1fa
    const level=.736+.214*high+.221*buoy+.167*m+R(-.057,.071)
    const bend=small?w*.413:w*.478
    S.patch('canopy','spray',R(0,16)|0,base,u.multiplyScalar(w),v0.multiplyScalar(h),normal,bend,hue,level,small?2:3,2,R()>.5,0,.735)
 }
 surface(tree,1.613,R,(p,n)=>{
   if(!visible(p)||p.y<43.2&&Math.hypot(p.x+2.65,p.z+5.3)<10.61)return
   const variation=shade(p)
   const w=R(1.103,2.453)*(1+variation*.218)
   tuft(p,n,w,w*R(.657,1.071))
 })
 surface(tree,2.269,R,(p,n)=>{
   if(n.y<-.79||p.y<43||!visible(p))return
   if(R()<.22-.19*shade(p))return
   const w=R(.471,1.445)
   tuft(p.clone().addScaledVector(n,.134),n,w,w*R(.661,.944),true)
 })
 // Three plumes share a sloping twig. The lower plumes curl down at
 // different heights so the silhouette tapers through quite small leaves.
 const tipRand=rng(9612508)
 surface(tree,.375,tipRand,(p,n)=>{
    const a=Math.atan2(p.x+2.65,p.z+5.3),k=shade(p)
    const radial=Math.hypot((p.x+2.65)/26.4,(p.z+5.3)/20.5)
    if(!visible(p)||p.y<42.95||radial<.44&&n.y<.16||tipRand()<.203-k*.152)return
    const sky=clamp((p.y-50.)/9.5),wind=clamp((p.y-52.)*.179)
    const heading=a+.316*sin(3.63*p.z)+tipRand(-.532,.54)
    const side=polar(1,heading+PI*.5,0)
    const dir=polar(.87,heading,tipRand(-.357,.259)).lerp(v(.72,.57,.366),wind*.77)
    dir.addScaledVector(n,.622).normalize()
    const w=tipRand(.289,1.039)*(.957+.17*k)
    const e=p.clone().addScaledVector(dir,w*tipRand(.411,.713))
    const knuckle=p.clone().lerp(e,.53).addScaledVector(side,.074*w).addScaledVector(UP,.106*w)
    const light=tipRand(.876,1.21)+.166*k+sky*.149+.079*n.y
    const green=k*.207+.41*sky+.129*n.y
    const hue=green>.43?0xfffb91:green>.28?0xeeffb1:green>.119?0xe9f5da:green>-.071?0xc4f0dd:0x97e9ee
    S.tendril('canopy',[p.clone().addScaledVector(n,-w*.172),knuckle,e],.028*w)
    for(const j of [-1,0,1]){
       const tip=e.clone().addScaledVector(side,w*j*.237).addScaledVector(dir,j?-.27*w:.034*w)
       const width=w*(j?tipRand(.391,.791):tipRand(.691,1.02))
       const out=n.clone().lerp(dir,.41).addScaledVector(side,.42*j).addScaledVector(UP,.476).normalize()
       const x=side.clone().addScaledVector(out,-side.dot(out)).normalize()
       const y=out.clone().cross(x).normalize()
       const angle=j*.334+tipRand(-.36,.34)
       const right=x.clone().multiplyScalar(cos(angle)).addScaledVector(y,sin(angle))
       const up=y.clone().multiplyScalar(cos(angle)).addScaledVector(x,-sin(angle))
       tip.y+=w*(tipRand(-.121,.135)-(j?.037:.067))
       if(j)S.tendril('canopy',[knuckle,tip.clone().addScaledVector(out,width*.109)],.018*w)
       S.patch('canopy','spray',tipRand(0,16)|0,tip,right.multiplyScalar(width),up.multiplyScalar(width*tipRand(.537,.924)),out,.415*width,hue,light*(j?.978:1.066),2,2,j===1,0,.627)
    }
    if(radial>.651&&tipRand()<.461)S.frond('canopy',e,dir,w*tipRand(.163,.418),heading,light,green>.174?0x9abb53:0x508a52)
 })
 }
 if(zone==='sky')return
 // Separate the garden stream so canopy edits never move the street greenery.
 R=rng(1689361569)
 for(const mesh of root.children.filter(m=>m.userData.surface==='fir')){
   const owner=mesh.userData.source
   if(owner==='hangingGarden')continue
   // Shoots grow continuously over the highest points, with true leaf
   // profiles facing in every direction. A smooth support is never the tip.
   const {position:P}=mesh.geometry.attributes
   const I=mesh.geometry.index.array
   // Mesh islands correspond to the individual tree crowns, independent of
   // which side of a projected triangle is facing the sun.
   const roots=new Int32Array(P.count)
   for(let j=0;j<roots.length;j++)roots[j]=j
   const get=i=>{while(roots[i]!==i){roots[i]=roots[roots[i]];i=roots[i]}return i}
   for(let k=0;k<I.length;k+=3){
     const id=get(I[k])
     roots[get(I[k+1])]=id;roots[get(I[k+2])]=id
   }
   const peaks=new Map()
   for(let i=0;i<P.count;i++){
      const f=get(i)
      if(!peaks.has(f))peaks.set(f,{n:0,y:0,v:[]})
      const c=peaks.get(f)
      c.n++;c.v.push(i);c.y=Math.max(c.y,P.getY(i))
   }
   for(const {n,y,v:points} of peaks.values()){
     if(n<46)continue
     const top=points.filter(i=>P.getY(i)>y-.276)
     for(let k=0;k<91;k++){
       const idx=top[tips(0,top.length)|0]
       const p=v().fromBufferAttribute(P,idx)
       const aa=2.39996*k
       const out=polar(.822,aa,.586).normalize()
       const w=tips(.105,.217)
       const dir=polar(w*.582,aa,w*tips(.21,.604))
       let N=polar(-.635,aa,.794).normalize()
       const base=p.clone().addScaledVector(dir,.256)
       S.patch(owner,k%4?'sprigs':'camphor',k%3===0?0:3,base,polar(w,aa+PI/2,tips(-.036,.028)),dir,N,.15*w,k%3?0xdef590:0xbede86,tips(.754,1.132),2,2,k%2===1)
       if(k%2===0)S.frond(owner,p,out,w*.783,aa,tips(.76,1.356),k%3===0?0x81ac59:0x538048)
     }
   }
   // At the lowest whorl the camera sees the dark backs of the sprays.
   // Grow short clusters on the exposed underside and bend them downward
   // into their own stems. Use a separate stream for these local tips.
   const under=rng(589236+P.count)
   surface(mesh,49,under,(p,n)=>{
      if(n.y>-.29||p.y>33.09||doorstep(p,.273))return
      const az=Math.atan2(n.x,n.z),hang=under(.059,.154)
      const edge=polar(under(.37,.711),az,-under(.43,.85)).normalize()
      const a=p.clone().addScaledVector(n,-.019)
      const fork=p.clone().addScaledVector(edge,.417*hang)
      const end=p.clone().addScaledVector(edge,hang)
      const light=under(.65,1.013)+.117*cos(3.746*az+p.x)
      S.tendril(owner,[a,fork,end],.0028)
      const axis=polar(1,az+under(-.493,.676),-.433).normalize()
      const w=hang*under(1.21,2.37)
      S.patch(owner,'sprigs',under(0,4)|0,fork,polar(w,az+PI*.5,under(-.22,.29)*w),
         polar(.4*w,az,.76*w),axis,w*.47,0xa9c892,light,3,3,under()>.5)
      if(under()<.573)S.frond(owner,fork,edge,hang*.829,az+under(-.678,.682),.59+.621*light,0x63915b)
   })
   surface(mesh,45.76,R,(p,n)=>{
      if(p.y<32||n.y<-.63||doorstep(p,.374))return
      const w=R(.134,.376)*(n.y>.59?.881:1),s=sunrise(p,n),id=R()<.805?'spray':'sprigs'
      bough(owner,p,n,w,w*R(.61,.88),R(.77,1.06),s>.54?0xeeef99:0xc7f1e7,id,id==='spray'?R(0,16)|0:s>.54?0:R()<.5?3:2)
      if(R()<(n.y>.56?.34:.173)){
         const a=Math.atan2(n.x,n.z)
         S.frond(owner,p.clone().addScaledVector(n,-w*.062),n,w*R(.356,.592),a+.65,s+.375,s>.54?0x94b562:0x477250)
      }
   })
 }
 // Both nurseries sample the same deformed hedge surfaces. Take the
 // worker snapshot after sculpting the garden AND the terrace hedges.
 const hedges=[trimHedge(root),trimHedge(root,true)]
 const ground=dispatch?.(root)
 for(const hedge of hedges)hedgeLeaves(hedge,S,surface,kerb,doorstep)
 function sunrise(p,n){return .326+.21*n.y+.155*sin(2.27*p.y+.51*p.x+p.z)+R(-.13,.37)}
 for(const mesh of root.children.filter(m=>m.userData.surface==='bush')){
   const owner=mesh.userData.source
   if(owner.startsWith('garden')||owner==='hangingGarden'||towerBed(owner))continue
   surface(mesh,7.196,R,(p,n)=>{
     if(n.y<-.73||p.y<4&&(owner!=='outerWest'||p.y<1.26))return
     if(owner==='landscape'&&p.y<(p.y<18?12.75:23.79))return
     const garden=owner.startsWith('garden')
     // The bridge vines hang from a coping, not from the canopy.
     // A tree-sized spray here crosses the path at eye level.
     const w=owner==='span'?R(.047,.144):garden?R(.238,.761):R(.179,.742),h=w*R(.58,.97)
     if(doorstep(p,.57*w))return
     const id=R()>(garden?.832:.79)?'camphor':'spray'
     const cell=id==='spray'?R(0,16)|0:n.y>.25?R()<.48?0:1:R()>.48?2:3
     bough(owner,p,n,w,h,R(.84,1.028),R()>.45?0xe9ffa2:0xfbfebe,id,cell)
     if(n.y>-.16&&R()<(garden?.25:.152))S.frond(owner,p,n,R(.093,.292),R(0,TAU),R(.79,1.33),n.y>.28?0x82a63b:0x648639)
   })
 }
 return ground
}
const rings=[[48.3,20,12.5,1.24,0],[40.32,18,23.5,1.265,-.032],[33.05,17,31.5,1.125,.104]]
export function canopyAtDawn(root){
 const S=bed(root)
 bendTree(root)
 foliage(root,S,'sky')
 S.finish()
}
// The stone streets and their climbing roses share a few blossom
// coordinates. Resolve those anchors here, keeping functions and city
// geometry on their originating thread. Only small planting lists travel.
export function plantAhead(runners,flowers,dispatch){
 const buds=[],alley=new T.Group(),S=bed(alley)
 arbourVines(S,flowers.laneways,{flower:(q,size,a)=>buds.push([q,size,a])})
 S.finish()
 const ready=dispatch({
    dwellings:{buds,rows:runners.slice()},
    canopy:{scrub:runners.scrub}
 })
 return {alley,ready,ground:dispatch.ground}
}
function wallGarden(root,S,runners,trellis){
 const springs=garlands(root,S)
 curtains(S,runners,doorstep,springs)
 trellis(springs)
 springs.finish()
}
function balconies(root,S,windowBoxes){
 if(!windowBoxes)return
 casements(S,windowBoxes)
 espalier(root,S,windowBoxes.sides)
}
function roadside(root,S,scrub){
 verges(root,S,doorstep)
 riparian(S)
 orchard(root,S,doorstep,scrub)
}
export function gardenWing(key,job,houses){
 const group=new T.Group(),S=bed(group)
 const point=p=>v(p.x,p.y,p.z)
 if(key==='canopy'){
    for(const b of job.scrub)b.p=point(b.p)
    roadside(group,S,job.scrub)
    S.finish()
 }else if(key==='dwellings'){
    for(const q of job.rows)q.line=q.line.map(point)
    wallGarden(group,S,job.rows,springs=>{
       for(const [p,size,a] of job.buds)springs.flower(point(p),size,a)
    })
    S.finish()
    group.userData.end=group.children.length
    const second=bed(group)
    balconies(group,second,houses)
    second.finish()
 }else throw Error('Unknown planting list '+key)
 return group
}
function groundPlants(root,S,heightAt){
 meadow(S,heightAt)
 drifts(S,heightAt)
 onStone(root,S)
 understory(root,S)
 epiphytes(root,S,surface,doorstep)
 edges(S,heightAt)
 windflowers(S,doorstep)
}
export function meadowWing(root){
 const group=new T.Group(),S=bed(group)
 groundPlants(root,S,soilAt(root))
 S.finish()
 return group
}
export function* plant(root,runners=[],windowBoxes=null,flowers=[],cliff=null,canopy=null,beds=null){
 // Limit the volume below each planting bed to the soil depth. The bottom
 // faces of the narrow open-sided walks can be seen from the mooring.
 const m=root.children.find(m=>m.userData.source==='landscape')
 if(m){
    const pos=m.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i),deck=y<18?12.48:23.49
      if(y<deck)pos.setY(i,deck-.089*Math.tanh((deck-y)/.17))
    }
    m.geometry.computeBoundingBox()
 }
 const S=bed(root)
 if(!canopy)bendTree(root)
 const ground=foliage(root,S,canopy?'low':'both',beds?.ground)
 yield [70,'展开藤架']
 let garden
 if(beds){
    garden=beds.ready?.then?(yield beds.ready):beds.ready
    const side=garden.dwellings.children.slice(),end=garden.dwellings.userData.end
    S.insert(side.slice(0,end))
    S.insert(beds.alley.children.slice())
    S.insert(side.slice(end))
 }else{
    wallGarden(root,S,runners,springs=>arbourVines(S,flowers.laneways,springs))
    balconies(root,S,windowBoxes)
 }
 yield [72,'栽种花架']
 rewild(S,flowers)
 boxgardens(S,flowers.fronts?.urns||[])
 finialMoss(S)
 if(garden)S.insert(garden.canopy.children.slice())
 else roadside(root,S,runners.scrub)
 yield [74,'铺开草甸']
 const heightAt=soilAt(root)
 if(ground)S.insert((yield ground).children.slice())
 else groundPlants(root,S,heightAt)
 yield [75,'点缀树根']
 yield [76,'种下野花']
 ruins(root,S,surface)
 bellGrass(root,S)
 cliffGardens(S)
 wellIvy(S)
 aqueductFern(S,heightAt)
 starVines(S)
 wayside(root,S);headland(S)
 if(cliff)cliffBlooms(S,cliff)
 yield [78,'收拢枝叶']
 if(canopy)root.add(...canopy)
 S.finish()
 fitCrown(root)
}
// Give the wood and the solid boughs their final shape before growing
// their shoots. Their normals, sampled areas and tangent frames then follow
// the slope of the branch, including the underside of each hanging limb.
function bendTree(root){
 const list=root.children.filter(o=>['crown','boughs'].includes(o.userData.source))
 const moved=v()
 for(const mesh of list){
    const pos=mesh.geometry.attributes.position,limb=mesh.userData.source==='boughs'
    for(let i=0;i<pos.count;i++){
       windward(pos.getX(i),pos.getY(i),pos.getZ(i),moved)
       pos.setXYZ(i,moved.x,moved.y,moved.z)
    }
    const geo=mesh.geometry
    geo.computeBoundingBox();geo.computeBoundingSphere()
    if(!limb)geo.computeVertexNormals()
    else{
       // Maintain the soft normals shared by the bark's UV seam.
       const a=geo.attributes.normal.array.slice()
       geo.computeVertexNormals()
       const N=geo.attributes.normal,u=v(),w=v()
       for(let i=0;i<N.count;i++){
          u.fromBufferAttribute(N,i);w.fromArray(a,i*3)
          u.lerp(w,.34).normalize()
          N.setXYZ(i,u.x,u.y,u.z)
       }
    }
 }
}

// The authored crown is 54 × 46.28, registered to the trunk and towers.
// Keep its rest bounds fixed. Fitting to procedural leaf tips would move
// walkable branches and the camera's collision surface on every trim.
function fitCrown(root){
 const sprigs=root.children.filter(o=>['crown','canopy','boughs'].includes(o.userData.source))
 const box=new T.Box3(v(-32.919117,41.646755,-30.013155),v(26.498556,65.465111,18.681602))
 const c=box.getCenter(v()),s=box.getSize(v())
 const X=54/s.x,Y=(62.5-46.146)/(box.max.y-45.),Z=46.28/s.z
 for(const o of sprigs){
    const {position:P,normal:N}=o.geometry.attributes
    const branch=o.userData.source==='boughs'
    const n=v()
    for(let i=0;i<P.count;i++){
       const x=P.getX(i),y=P.getY(i),z=P.getZ(i)
       // Transform the low branch tips with their leaves. Only the neck
       // inside the old trunk is stationary.
       const q=branch?clamp(max((y-39.36)/5.,((x+2.65)**2+(z+5.3)**2-15.)/102.)):1.
       P.setXYZ(i,lerp(x,(x-c.x)*X-2.65,q),lerp(y,(y-45.)*Y+46.146,q),lerp(z,(z-c.z)*Z-5.3,q))
       n.set(N.getX(i)/lerp(1,X,q),N.getY(i)/lerp(1,Y,q),N.getZ(i)/lerp(1,Z,q)).normalize()
       N.setXYZ(i,n.x,n.y,n.z)
    }
    o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere()
 }
}

function meadow(S,heightAt){
 const R=rng(227213),Q=rng(338591),greens=[0x86a643,0x709836,0x74983e,0xadc653,0x637d2c,0xa8b850]
 function tuft(owner,x,y,z,amt,height){
   const g=greens[R(0,greens.length)|0]
   if(owner==='garden')y=Math.max(y,heightAt(x,z))
   for(let j=0;j<amt;j++){
     const a=R(0,TAU),h=height*R(.27,1)
     const pt=polar(R(0,.72*height),a,y-.024,x,z)
     if(owner==='garden')pt.y=heightAt(pt.x,pt.z)-.008
     S.blade(owner,pt,a,R(.0017,.0041),h,h*R(-.74,.74),g)
   }
 }
 function flowers(owner,p,yaw,w,cell){
   // A miniature leaning clump. Individual stems and blossoms hold
   // their shape looking sideways or down into the lawn.
   const garden=owner==='garden',count=garden?5:3
   const vivid=[0xfbc448,0xf9f7d7,0xffb4c6,0xd1c2fd][cell]
   const tint=[0x7fa33b,0x9fb955,0x629842,0x7cac48][cell]
   const scale=garden?.882:1.
   const step=R(.84,1.11),mirror=R()<.5?1:-1
   for(let i=0;i<count;i++){
      const angle=yaw+mirror*2.399*i
      const b=p.clone().add(polar(Q(.009,.35)*w,angle,0))
      if(garden&&(kerb(b.x,b.z)<-.003||doorstep(b,.209)||!inGarden(b.x,b.z,.009)))continue
      if(garden)b.y=heightAt(b.x,b.z)-.006
      else b.y-=.089
      const h=(.045+.208*w)*Q(.67,1.296)*step
      const top=b.clone().add(polar(.37*h,angle+.236,h))
      const mid=b.clone().lerp(top,.61).add(polar(.091*h,yaw,.01))
      S.tendril(owner,[b,mid,top],.00192)
      S.bloom(top,angle,Q(.013,.028)*scale,i===2?0xfffbea:vivid,owner)
      for(let k=0;k<3;k++){
         const q=b.clone().lerp(mid,.19*k)
         S.blade(owner,q,angle+2.27*k,Q(.003,.008),h*Q(.31,.719),.409*h,tint)
      }
   }
 }
 for(let i=0;i<6200;i++){
    let p=polar(Math.sqrt(R(130,1014)),R(0,TAU),32)
    if(!inGarden(p.x,p.z,0)||onRoad(p.x,p.z,.63)||doorstep(p,.47))continue
    let mass=sin(p.x*1.9)*sin(p.z*.94)+.6*cos(p.z*.63+p.x*.84)
    if(mass<-.1&&R()<.6)continue
    tuft('garden',p.x,p.y,p.z,6,R(.058,.147))
    if(mass>.22&&R()<.228)flowers('garden',p,R(0,TAU),R(.27,.58),R()*4|0)
 }
 for(let [x,z,r] of [...towers,...ponds.map(([x,z,r])=>[x,z,r+1.44]),...pillars.map(([x,z])=>[x,z,1.29])]){
    for(let i=0;i<r*18;i++){
       const a=R(0,TAU),p=polar(r+R(.041,.86),a,32,x,z)
       if(!inGarden(p.x,p.z,-.325)||onRoad(p.x,p.z,.713)||doorstep(p,.58))continue
       const w=R(.24,.75)
       if(R()<.384)flowers('garden',p,a+R(-.91,.91),w,R(0,4)|0)
       tuft('garden',p.x,p.y,p.z,7,.139)
    }
 }
 // Tufts encroach on some joints. Long bare stretches stay between drifts.
 for(const row of roads)for(let k=1;k<row.length;k++){
    const [x,z]=row[k-1],[X,Z]=row[k],dx=X-x,dz=Z-z
    const length=Math.hypot(dx,dz)
    for(let side of [-1,1]){
       for(let j=0;j<length*10.67;j++){
          const s=R(),w=R(.538,.914)*side
          const xx=x+s*dx+dz/length*w,zz=z+s*dz-dx/length*w
          const d=kerb(xx,zz)
          if(d<-.092||!inGarden(xx,zz,-.135)||doorstep(v(xx,32,zz),.17))continue
          const mass=.56*sin(xx*2.8+zz)+.41*cos(zz*3.-xx*.74)+.38*sin(xx*6.7+4.7*zz)
          if(mass<R(-.67,.266))continue
          tuft('garden',xx,d<.028?32.04:32,zz,R(4,10)|0,R(.045,.181)*(.93+.29*mass))
          if(d<.009||mass<.011||R()>.41)continue
          const yaw=R(0,TAU),u=R(.06,.187)
          const count=R(2,5)|0
          for(let i=0;i<count;i++){
             const a=yaw+i*2.7,b=polar(R(.01,.103),a,32,xx,zz),h=u*R(.63,1.27)
             b.y=heightAt(b.x,b.z)-.006
             const end=polar(.32*h,a,b.y+h,b.x,b.z)
             S.tendril('garden',[b,end],.00156)
             S.bloom(end,a,R(.01,.022),mass>.59?0xf8c647:sin(xx+zz)>.42?0xa5adff:0xfffbea)
          }
       }
    }
 }
 for(const [r,n,H,d,A] of rings){
    for(let i=0;i<r*13;i++){
      const a=R(0,TAU)
      if(r>46&&(delta(a,-45*D)<.169||delta(a,67*D)<.095))continue
      const t=sin(17*a+.6)*.53+.26*sin(8*a+4)+.21*sin(a*51+1)
      if(t<-.25&&R()<.86)continue
      const p=polar(r+R(-.54,d+.08),a,H+.132)
      if(laneUnder(Math.hypot(p.x,p.z),a,H,.378))continue
      tuft('terraces',p.x,p.y,p.z,5,R(.065,.157))
      if(t>.01&&R()<.416)flowers('terraces',p,a+R(-.639,.523),R(.291,.78),R()<.57?0:2)
    }
 }
 // Tufts overtake the last few joints of the old, disconnected spur.
 for(let i=0;i<96;i++){
    const x=R(-4.65,-3.39),z=R(30.51,31.147)
    const cover=z-.095*sin(x*11.73)+.43*Math.abs(x+3.93)-30.89
    if(cover<-.089)continue
    const h=R(.043,.184)*(.97+cover)
    tuft('garden',x,32,z,9,h)
    if(i%4===0&&cover>.04)S.frond('garden',v(x,heightAt(x,z)-.009,z),polar(.67,i,.57),h,2.45*i,1,0x77a245)
 }
}
function onStone(root,S){
 const R=rng(105213),F=rng(4745318)
 for(const mesh of root.children.filter(m=>m.userData.surface==='bark'||m.userData.surface==='stem')){
    surface(mesh,.857,R,(p,n)=>{
      if(n.y<-.45||p.y>44||p.y<2.1||doorstep(p,.55)||p.y>31.1&&p.y<32.036)return
      if(p.y<31.1&&Math.hypot(p.x,p.z)<33.9)return
      if(mesh.userData.surface==='stem'&&mesh.userData.source.startsWith('garden'))return
      const w=R(.13,.736),N=n.clone().addScaledVector(UP,.34).normalize()
      const right=UP.clone().cross(n).normalize().multiplyScalar(w)
      const up=polar(.182*w,R(0,TAU),.623*w)
      const type=R()>.53?0:3,hue=R()<.33?0xd2ed79:0xa2d17d,flip=R()<.5
      if(p.y>31.9&&mesh.userData.surface==='bark'){
          saxifrage(S,p,n,mesh.userData.source,F)
      }else S.patch(mesh.userData.source,'sprigs',type,p,right,up,N,w*.22,hue,.933,2,2,flip)
    })
 }
 // Meandering wall-grown ivy is anchored at roof edges, leaving areas of bare plaster.
 for(let [x,z,r,top] of towers){
    for(let i=0;i<r*.81;i++){
      const a=R(0,TAU),q=polar(r+.24,a,top,x,z)
      if(towers.some(([X,Z,A])=>X!==x&&Math.hypot(q.x-X,q.z-Z)<A+.1))continue
      let l=R(.58,1.75)*min(1.76,r*.58),w=l*R(.631,1.148)
      const p=polar(r+.138,a,top+.162-.50*l,x,z)
      if(doorstep(p,l*.61))continue
      let U=polar(w,a+PI/2,.037)
      S.patch('garden','trails',-1,p,U,v(.037,l,0),onAngle(a),.172,0xd7f0a3,.975,4,3,false,1,.32,[x,z])
      for(let j=0;j<7;j++){
         const ang=a+R(-.5,.55)*w/r,pt=polar(r+.05,ang,top+R(.043,.224),x,z)
         S.patch('garden','sprigs',R()<.56?0:2,pt,polar(R(.32,.677),ang+PI/2,.041),v(.015,R(.22,.48),.073),onAngle(ang),.063,0xc5e479,.94,2,2,R()<.5)
      }
    }
 }
}
function understory(root,S){
 const R=rng(104210)
 // Root-grown ferns, pendulous branch tips and patches of flowers emerge from
 // the same fixed surfaces as their supporting stems.
 for(const mesh of root.children.filter(m=>['bark','bush'].includes(m.userData.surface))){
   const rootMesh=mesh.userData.surface==='bark',owner=mesh.userData.source
   if(towerBed(owner))continue
   surface(mesh,rootMesh?1.213:1.093,R,(p,n)=>{
     if(p.y<10||p.y>43.67||n.y<-.33||doorstep(p,.63))return
     if(rootMesh){
       if(p.y<31&&Math.hypot(p.x,p.z)<33.98||p.y>31&&p.y<32.06)return
       if(!inGarden(p.x,p.z,-1.1)&&p.y<33.01&&Math.hypot(p.x,p.z)<30.4)return
       if(sin(.7*p.y+.8*p.x)+.83*sin(p.z*1.6-.6*p.y)<.033)return
     }else if(owner.startsWith('garden')||R()<.57)return
     const N=n.clone().lerp(UP,.222).normalize()
     const tangent=UP.clone().cross(n).normalize()
     if(rootMesh){
       if(p.y>32.25&&p.y<40.8&&R()<.51){
         let yaw=Math.atan2(n.x,n.z)
         for(let j=0;j<3;j++){
            const len=R(.109,.276),gain=R(.68,1.126),hue=R()<.32?0x99b943:0x568042
            if(n.y>.11&&Math.cos(.91*p.y+.71*p.z)+Math.sin(.811*p.x+p.z)>-.25)
               S.frond(owner,p,N,len,yaw+j*1.79,gain,hue)
         }
       }
       return
     }
     const spray=1
     for(let m=0;m<spray;m++){
       const w=R(.111,.377)
       const u=tangent.clone().multiplyScalar(w)
       const b=R()<.42?1:3
       const out=N.clone().multiplyScalar(w*(b===0?-.48:.25))
       out.y=w*R(.33,.852)
       const first=p.clone().addScaledVector(out,b===0?-.29:.37).addScaledVector(u,R(-.168,.168))
       u.y=R(-.18,.18)*w
       S.patch(owner,'varieties',b,first,u,out,N,w*.25,b===3?0xfffbd1:0xeafec5,R(.92,1.19),2,2,R()<.5)
     }
   })
 }
 // A flowering vine follows the outside of the broken garden arcade.
 const [poolX,poolZ]=ponds[0]
 for(const [j,dir,len] of [[0,1,.9],[1,-1,1.38],[1,1,.67],[6,1,.64],[7,-1,1.21],[8,1,.37]]){
    const a=(2+13*j)*D,post=polar(4.82,a,0,poolX,poolZ)
    const axis=[polar(4.78,a,35.43,poolX,poolZ)]
    for(let i=0;i<17;i++){
       const t=i/16,ang=a+dir*(.5+1.18*t+.23*sin(5.2*t+j))
       const p=polar(t<.25?.342:.201,ang,35.584-t*len,post.x,post.z)
       axis.push(p)
       const w=(1.1-t*.71)*R(.123,.419),u=polar(w,ang+PI/2,.023)
       const vertical=polar(.056,ang,w*.775)
       S.patch('garden','varieties',i%6===0?3:0,p,u,vertical,onAngle(ang),w*.29,0xffedad,1.12,2,2,i%2===0)
    }
    S.tendril('garden',axis,.025)
 }
 // A weathered cap shelters a mat of ivy. Individual runners loop over the
 // inside edge, then follow the column or hang free at the end of a runner.
 for(let [j,tail,rise,width] of [[0,1.23,.069,.69],[2,.431,.078,.379],[6,.74,.108,.472],[8,1.49,.091,.577],[9,.694,.067,.468]]){
    const a=(2+13*j)*D
    for(let k=0;k<32;k++){
       const th=a+width*.11*R(-1,1),w=R(.125,.411)+.066
       const pos=polar(R(4.538,4.988),th,35.528+R(-.024,rise),poolX,poolZ)
       const n=polar(-.814,th,.592)
       S.patch('garden','camphor',R()<.41?0:3,pos,polar(w,th+PI/2,.013),polar(-w*.527,th,.432*w),n,.248*w,0xcbe37a,1.082,2,2,R()>.5)
    }
    for(let m=-2;m<=2;m++){
       const th=a+width*.042*m,nodes=[polar(4.85,th,35.495,poolX,poolZ)]
       const length=tail*R(.47,1.057)
       for(let i=0;i<=11;i++){
          const t=i/11,q=th+.017*sin(6*t+1.2*j*m)*t
          const r=4.483+.099*t+.031*sin(i*.924+m)
          const point=polar(r,q,35.532-t*length,poolX,poolZ)
          nodes.push(point)
          const w=R(.136,.36)*(1.092-.736*t)
          if(i===11||R()<.17){
             S.frond('garden',point,polar(-.8,q,-.2),.114,-q,.968,0x84a33b)
          }else{
             const u=polar(w,q+PI/2,.014)
             S.patch('garden',i%4?'sprigs':'varieties',i%4?0:3,point,u,v(.016,.684*w,.045),polar(-1,q,.147),.194*w,0xd5e794,1.164,2,2,m%2===0)
          }
       }
       S.tendril('garden',nodes,.016)
    }
 }
 // Short irregular tongues of meadow grow over the top coping. The wall
 // beyond is visible at low angles, with no straight exposed strip of turf.
 const outer=rng(318704)
 for(let m=0;m<1420;m++){
    const a=m*TAU/1420+outer(-.001,.001),mass=.51*sin(a*32)+.46*cos(a*19.1)+.22*cos(a*61.2)
    const p=polar(33.429,a,31.994)
    if(kerb(p.x,p.z)<.349)continue
    if(mass>-.15||outer()<.26){
       let b=a+PI/2
       for(let j=0;j<5;j++){
          const start=polar(33.352+outer(-.129,.088),a+outer(-.002,.002),31.981)
          const h=outer(.056,.175)*(.795+mass*.46)
          S.blade('garden',start,b+outer(-.51,.51),outer(.004,.013),h,-.8*h,0x91b944)
       }
       const q=polar(33.401,a,31.954),w=outer(.226,.61)
       const drop=polar(.098,a,w*outer(.451,.979))
       S.patch('garden','sprigs',mass>.5?0:2,q,polar(w,b,0),drop,onAngle(a).lerp(UP,.26),w*.347,0xcdec91,1.21,2,2,outer()<.56)
    }
 }
 // Low clover, sorrel and sedges. Bend the actual folded leaves rather
 // than crossing the walking area with a crown-sized cluster.
 const seed=rng(32141937),earth=soilAt(root)
 for(let i=0;i<4736;i++){
   const p=polar(Math.sqrt(R(156,1004)),R(0,TAU),32)
   if(!inGarden(p.x,p.z,-.16)||onRoad(p.x,p.z,.782)||doorstep(p,.55))continue
   const wet=sin(1.9*p.x-1.22*p.z)*sin(1.04*p.z+.33*p.x)
   const near=onRoad(p.x,p.z,1.61)||!inGarden(p.x,p.z,.95)
   if(!near&&wet<.12)continue
   const yaw=R(0,TAU),w=R(.203,.492)
   const hue=wet>.63?0x76aa35:wet>.39?0x97b94b:0x609240
   const seeds=near||wet>.58?3:2
   for(let j=0;j<seeds;j++){
      const a=yaw+2.397*j,reach=j?w*seed(.144,.421):0
      const q=polar(reach,a,0,p.x,p.z)
      q.y=earth(q.x,q.z)-.002
      const size=w*seed(.128,.181)
      for(let k=0;k<5;k++){
         const ang=a+k*2.384+seed(-.351,.351)
         const l=size*seed(.59,1.09)
         S.blade('garden',q,ang,l*seed(.063,.123),l,l*.434,hue)
         if(k%2===0)S.geranium('garden',q,ang+.57,l*1.17,seed(.083,.46),seed(.422,1.212),hue,seed(1.006,1.24))
      }
      if(wet>.412&&seed()<.608){
         const end=polar(size*.49,a,size*seed(.929,1.42)).add(q)
         const mid=q.clone().lerp(end,.56);mid.x+=size*.094
         S.tendril('garden',[q,mid,end],.0011)
         S.bloom(end,a,seed(.0046,.013),seed()<.59?0xf9f4d6:0xffed8a)
      }
   }
 }
}

// Broken banks of clover and foxglove hug the stones. Every foreground
// flower has a stem; a handful of flat petals are shed onto the nearby way.
function drifts(S,heightAt){
 const R=rng(843232),herb=rng(409466)
 const point=(x,z,y)=>v(x,heightAt(x,z)+y-32,z)
 function spray(x,z,h,yaw,choice,petals=1){
    if(doorstep(v(x,32.2,z),.17)||kerb(x,z)<-.008)return
    const base=point(x,z,31.994)
    const top=polar(.31*h,yaw,h+.019).add(base)
    const mid=base.clone().lerp(top,.53)
    mid.x+=h*.22;mid.z-=h*.1
    const hue=[0xfff1c6,0xf5b541,0xeaaac4,0xaac0ff,0xf8f5ef,0xffefd9][choice%6]
    S.tendril('garden',[base,mid,top],R(.0013,.0026))
    S.bloom(top,yaw,R(.016,.038)*petals,hue)
    for(let i=0;i<3;i++){
       const b=base.clone().lerp(mid,R(0,.71))
       const az=yaw+2.4*i,l=h*R(.29,.73)
       S.blade('garden',b,az,R(.0041,.011),l,.97*l,i?0x86a948:0x577e34)
    }
    if(choice===3){
       for(let j=0;j<3;j++){
         const p=mid.clone().lerp(top,.13+.245*j)
         const a=yaw+j*2.4
         S.bloom(p,a,R(.014,.031),R()<.5?0xe3e6fa:0x938cd3)
       }
    }
 }
 // Groups have a dominant blossom and follow pools of soil, independent
 // of the regular spacing of the flagstones and the tower windows.
 for(const [x,z,w,angle,N,spring] of [
   [14.93,8.58,1.35,.39,9,4],[16.83,9.11,1.32,.14,17,1],
   [16.94,10.58,1.16,.23,9,5],[17.19,11.25,1.37,-.11,12,0],
   [14.86,11.78,1.61,.47,11,2],[17.06,7.25,1.37,.34,14,3],
   [18.83,9.67,1.14,.32,14,5],[19.44,11.01,1.36,1.46,11,1],
   [20.06,12.2,1.48,1.41,13,3],[20.357,10.44,.8,1.25,12,4],
   [17.33,12.46,1.18,-.16,15,5],[18.92,12.54,1.07,.36,8,5],
   [14.31,-21.96,1.12,.35,8,3],[15.31,-23.79,.82,1.16,14,4],
   [12.54,-22.791,.82,.76,9,4],[13.136,-23.941,.7,-.23,18,2],
   [15.158,-26.116,1.62,1.18,11,1],[11.43,-24.854,1.27,-.79,11,3],
   [13.567,-26.552,1.51,.7,14,4],[16.27,-25.46,1.32,.14,11,0],
   [23.87,11.58,1.64,.734,14,4],[19.169,2.728,1.24,1.2,9,0],
   [7.78,18.83,1.76,2.3,11,5],[4.93,17.906,1.04,.16,17,3],
   [-9.26,23.639,1.62,-.172,12,5],[-20.74,.822,1.5,1.42,12,4],
   [-19.372,4.421,1.17,.732,12,3],[-22.42,3.67,1.428,1.374,12,5]
 ]){
    for(let k=0;k<N;k++){
       const step=R(-1,1)
       const pt=polar(w*step,angle,0,x,z).add(polar(R(-.26,.26),angle+PI*.5,0))
       if(!inGarden(pt.x,pt.z,-.273)||kerb(pt.x,pt.z)<-.073)continue
       const h=R(.13,.255)*(1-.27*Math.abs(step))
       for(let i=0;i<R(3,7);i++){
          const a=R(0,TAU)
          const q=polar(R(0,.192),a,0,pt.x,pt.z)
          spray(q.x,q.z,h*R(.716,1.48),a,R()<.852?spring:R(0,6)|0)
       }
    }
 }
 // Rushes follow the damp soil beyond the coping. Distinct stands
 // interrupt the circular outline, with bare gaps on the traffic side.
 // Keep the two stone lips and the access from the path clear.
 const reed=rng(832411)
 for(const [which,turn,length,depth,baseHue] of [
    [0,22,4.31,.44,0xe9db85],[0,67,3.48,.68,0xffdec4],
    [0,117,4.24,.53,0xc2aafc],[0,155,1.61,.32,0xffda8c],
    [0,291,1.91,.45,0xffcb9a],[0,320,1.31,.267,0xfdecff],
    [1,10,1.87,.432,0xf8d171],[1,47,4.85,.482,0xffeac3],
    [1,97,2.08,.617,0xcdbbfa],[1,143,2.212,.471,0xd7b1f9],
    [1,207,4.323,.703,0xffddd2],[1,243,1.72,.311,0xfbecd5]
 ]){
    const [x,z,r]=ponds[which]
    for(let j=0;j<length*11;j++){
       const step=reed(-1.,1.),pool=1.-step*step
       const az=turn*D+step*length*.5/(r+1.5)
       const off=reed(.062,.176)+pool*reed(-.01,depth)
       const b=polar(r+1.349+off,az,32,x,z)
       if(kerb(b.x,b.z)<.057||!inGarden(b.x,b.z,-1.018)||doorstep(b,.224))continue
       b.y=heightAt(b.x,b.z)-.003
       const span=(.47+.536*pool)*reed(.124,.306)
       const hue=reed()<.39?0x84a936:reed()>.54?0x49813c:0x6f993e
       const bow=reed(0,TAU)
       for(let k=0;k<6;k++){
          const a=bow+2.396*k,L=span*reed(.548,1.144)
          const pitch=reed(.598,1.262)
          S.geranium('garden',b,a,L*.97,reed(.143,.327),pitch,hue,reed(.67,1.29))
          S.blade('garden',b,a+.77,reed(.004,.011),L*reed(.73,1.38),L*.433,hue)
       }
       if(reed()<.748){
          const stem=span*reed(.987,1.37)
          const tip=polar(.376*stem,bow,stem).add(b)
          const mid=b.clone().lerp(tip,.51).add(polar(stem*.064,bow+1.68,0))
          S.tendril('garden',[b,mid,tip],.00233)
          const tint=reed()<.74?baseHue:0xfffbea
          S.bloom(tip,bow,reed(.032,.055),tint)
          if(j%3===1){
             // A loose panicle with its own stalk for every floret.
             for(const hand of [-1,1,2]){
                const dir=bow+hand*2.277
                const side=tip.clone().add(polar(stem*.116,dir,-stem*reed(.037,.216)))
                const joint=mid.clone().lerp(tip,reed(.238,.42))
                S.tendril('garden',[joint,side],.00163)
                S.bloom(side,dir,reed(.015,.032),hand===2?0xfffce7:tint)
             }
          }
       }
    }
 }
 // New growth on the outside bend of the older walks. Moss settles into
 // gaps and turns around slabs, leaving a clean strip down the middle.
 for(const route of roads)for(let i=1;i<route.length;i++){
    const [a,b]=route[i-1],[x,z]=route[i],len=Math.hypot(x-a,z-b)
    const angle=Math.atan2(z-b,a-x)
    for(let k=0;k<len*7;k++){
       const t=R(),d=R(.47,.856)*(R()>.5?1:-1)
       let X=lerp(a,x,t)+d*sin(angle),Z=lerp(b,z,t)+d*cos(angle)
       const distance=kerb(X,Z)
       if(distance<-.19||distance>.166||doorstep(v(X,32.093,Z),.34)||!inGarden(X,Z,-.3))continue
       let s=.62*sin(X*1.16+Z*1.59)+.32*sin(X*3.09-Z*3.86)+.26*cos(X*2.33+Z)
       if(s<-.1||s<R(-.12,.55))continue
       // Find exposed soil on the irregular verge. A broad canopy spray
       // rooted below a paving flag used to protrude as a cut green plate.
       // Grow small, curled leaves in threes, at the actual ground level.
       const base=point(X,Z,31.997)
       const l=R(.097,.424),seed=R(0,TAU)
       const hue=s>.63?0x799c33:s>.23?0x609337:0x47854e
       for(let j=0;j<4;j++){
          const a=seed+j*2.39996
          const q=polar(l*herb(.071,.713),a,0,X,Z)
          const room=kerb(q.x,q.z)
          if(room<.044||!inGarden(q.x,q.z,0))continue
          q.y=heightAt(q.x,q.z)-.003
          const h=min(room*.731,l*herb(.161,.288)+.011)
          for(let k=0;k<3;k++){
             const az=a+k*2.11+herb(-.22,.22)
             S.geranium('garden',q,az,h*herb(.703,1.171),herb(.084,.229),herb(.573,1.235),hue,herb(.975,1.32))
             S.blade('garden',q,az-.436,h*.092,h*.886,h*.64,hue)
          }
       }
       for(let j=0;j<4;j++){
          const r=R(0,TAU),u=R(.046,.157),q=polar(.055,r,-.014).add(base)
          q.y=heightAt(q.x,q.z)-.004
          S.blade('garden',q,r,.008,u,.53*u,0x98ae42)
       }
       if(s>.36&&R()<.36)spray(X,Z,R(.082,.18),angle,R()<.436?1:0,.76)
    }
 }
}

function casements(S,{beds,trails}){
 const R=rng(16331),owner='neighbourhood'
 const colors=[0xf8b89b,0xfe6963,0xf8c763,0xa4aff3,0xfaf5de,0xc36689,0xffe8c6]
 const greens=[0x779438,0x456637,0x86a749,0x83a94a,0x397452,0x65843a]
 const pick=palette=>palette[Math.floor(R(0,palette.length))]
 for(let [p,r,a] of beds){
    const flower=pick(colors),hue=pick(greens),az=a+PI*.5
    const stretch=R(.796,1.139)
    const over=R()<.411
    const size=max(.021,min(.074,r)),left=polar(1,az,0),N=onAngle(a)
    const pos=(x,y,z)=>p.clone().addScaledVector(left,x*size).addScaledVector(N,z*size).addScaledVector(UP,y*size)
    for(let j=-1;j<=1;j++){
       const base=pos(j*.559,.067,R(-.267,.228))
       const b=a+j*.6+R(-.273,.273)
       for(let k=0;k<4;k++){
          const lift=over&&k===1?R(.186,.486):R(.471,1.236)
          const az=b+(k-1.55)*.781
          const colour=k===0?pick(greens):hue
          S.geranium(owner,base,az,size*R(.588,1.026)*stretch,R(.049,.33),lift,colour,R(.73,1.172))
       }
       if(j&&R()<.24)continue
       const dst=pos(j*R(.61,.907),R(.956,1.78)*stretch,R(-.104,.4))
       const mid=base.clone().lerp(dst,.552).addScaledVector(left,size*R(-.214,.21))
       S.tendril(owner,[base,mid,dst],size*.041)
       S.geranium(owner,mid,b+R(-1.716,1.716),size*R(.368,.618),.02,.286,hue,1.24)
       S.bloom(dst,b,size*R(.291,.498),R()<.179?pick(colors):flower,owner)
       if(j===0&&over){
          const q=pos(R(-.553,.691),1.18*stretch,.626)
          S.tendril(owner,[mid,q],size*.028)
          S.bloom(q,a+.134,size*.292,flower,owner)
       }
    }
    if(over){
       const k=R(-.57,.57)
       const pts=[pos(k,.053,.019),pos(k,.256,.343),pos(k+.117,.089,.655)]
       for(let j=1;j<=4;j++){
          const q=pos(k+.246*sin(j*1.68+a),-.321*j,.721-.033*j)
          pts.push(q)
          S.ivy(owner,q,a+R(-.317,.317),.91*(j%2?1:-1),size*R(.177,.269),size*R(.384,.525),hue,R(.721,1.15))
       }
       S.tendril(owner,pts,size*.038)
    }
 }
 for(const [p,a,width,l] of trails){
    const dir=polar(1,a+PI/2,0)
    const b=R(-1.1,1.1),limit=min(4,max(2,Math.round(width/.096)))
    const hue=pick(greens)
    const radius=clamp(width*.126,.023,.064)
    for(let k=0;k<limit;k++){
       const path=[]
       const phi=R(0,TAU),dx=width*((k+.47)/limit-.51)*.854
       const len=l*R(.411,.986),count=clamp(Math.round(len/(radius*.911)),4,19)
       for(let j=0;j<=count;j++){
          const t=j/count
          const drift=.751*radius*sin(2.866*PI*t+phi)+.17*width*t*t*b
          const reach=j===0?-.036:(.48+.411*sin(8.04*t+phi))*radius
          const pt=p.clone().addScaledVector(dir,dx+drift).add(polar(reach,a,-len*t))
          path.push(pt)
          if(j>0)for(let q of [-1,1]){
             const base=pt.clone().lerp(path[j-1],q===1?.134:.536)
             const w=radius*R(.691,1.416)*(1-.423*t)
             const c=R()<.28?pick(greens):hue
             const yaw=a+q*R(-.146,.834)
             if(k===0&&j===count||j%4===0&&q===1)S.geranium(owner,base,yaw+q*.971,w*1.343,.217,-.439,c,R(.728,1.229))
             else S.ivy(owner,base,yaw,q*R(.619,1.591),w*.63,w*1.09,c,R(.744,1.257))
          }
       }
       S.tendril(owner,path,radius*.102)
    }
 }
}
