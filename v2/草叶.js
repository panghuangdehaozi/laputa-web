import {PRESETS} from './画质.js'
import {embankments} from './台地细草.js'
import * as T from 'three'
import {TAU,v,polar,sin,cos,hypot,rng} from './造型.js'
import {soilAt,sill} from './草坡.js'
import {inGarden,kerb} from './庭院.js'
import {islandTurf,nearTower} from '../v3/水系.js'
import {painter} from './绘制.js'
import {corbeilles} from './花境.js'

// Dense ground growth only when the camera is in the upper garden. Less
// dense outlines and all flower heads remain on the permanent GLB geometry.
// In world space the seeds are stable between viewpoints, even after a pan.
function bunch(){
 const p=[],n=[],index=[],C=[],uv=[]
 const u=rng(2791357)
 for(let j=0;j<6;j++){
    const a=j*2.4+.03,t=u(.448,1.06),w=u(.017,.034),b=u(.166,.987)
    const angle=a+u(-.62,.62),base=polar(.216*u(),angle,0)
    const shade=u(.78,1.064)
    const k=p.length/3
    for(let [q,side] of [[0,-1],[0,1],[.436,-.771],[.436,.771],[.783,-.34],[.783,.34],[1,0]]){
       const bend=polar(t*(q*q*.59+.373*q)*b,a,t*q*(1.-q*q*b*.186))
       const pt=base.clone().add(bend).add(polar(side*w,angle+1.57,.013*side))
       const dir=polar(.29,a,.957)
       p.push(...pt.toArray());n.push(...dir.toArray());uv.push(q,b)
       const s=shade*(.24+.38*q+.529*q*q)
       C.push(.371*s,.677*s,.086*s)
    }
    index.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4,k+4,k+5,k+6)
 }
 return {
    position:new T.Float32BufferAttribute(p,3),normal:new T.Float32BufferAttribute(n,3),
    color:new T.Float32BufferAttribute(C,3),uv:new T.Float32BufferAttribute(uv,2),
    index:new T.Uint16BufferAttribute(index,1)
 }
}
let sharedBunch
// Near a chipped kerb there can be a stone, half a flag or a hole. Use
// the real upper triangles of that cell to keep the blades in the soil.
function kerbMask(root){
 const g=root.children.find(o=>o.userData.source==='garden'&&o.userData.surface==='path').geometry
 const P=g.attributes.position.array,I=g.index.array,cache=new Map()
 const key=(i,j)=>i*487+j
 const bin=x=>Math.floor(x*5.71)
 for(let k=0;k<I.length;k+=3){
    const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3
    if(P[a+1]<32||P[b+1]<32||P[c+1]<32)continue
    const ax=P[a],az=P[a+2],bx=P[b],bz=P[b+2],cx=P[c],cz=P[c+2]
    const area=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
    if(Math.abs(area)<1e-6)continue
    const low=bin(Math.min(ax,bx,cx)-.006),high=bin(Math.max(ax,bx,cx)+.006)
    const bottom=bin(Math.min(az,bz,cz)-.006),top=bin(Math.max(az,bz,cz)+.006)
    const sign=Math.sign(area)
    for(let i=low;i<=high;i++)for(let j=bottom;j<=top;j++){
       const id=key(i,j)
       let tests=cache.get(id)
       if(!tests){tests=[];cache.set(id,tests)}
       tests.push(sign*(k+1))
    }
 }
 return (x,z,margin)=>{
    const tests=cache.get(key(bin(x),bin(z)))
    if(!tests)return false
    outer:for(let i=0;i<tests.length;i++){
       const q=tests[i],k=Math.abs(q)-1
       let a=I[k+2]*3
       for(let j=0;j<3;j++){
          const b=I[k+j]*3,dx=P[b]-P[a],dz=P[b+2]-P[a+2]
          const d=(dx*(z-P[a+2])-dz*(x-P[a]))*Math.sign(q)
          if(d<0&&d*d>margin*margin*(dx*dx+dz*dz))continue outer
          a=b
       }
       return true
    }
    return false
 }
}
export function swardMaterial(TEX,env){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.userData={mapId:null,kind:30}
 painter({children:[{isMesh:true,material:mat}]},TEX,env)
 const paint=mat.onBeforeCompile
 const target=new T.Vector3(),reach={value:3.5}
 mat.onBeforeCompile=shader=>{
    paint(shader)
    shader.fragmentShader=shader.fragmentShader.replace('uniform float uKind;','const float uKind=30.;')
    shader.uniforms.grassEye={value:target}
    shader.uniforms.rangeG=reach
    shader.vertexShader='uniform vec4 uWingJets[2];\n'+shader.vertexShader
    shader.vertexShader='attribute vec4 placement; attribute vec4 stock; uniform vec3 grassEye;uniform float rangeG;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       vec3 transformed=position;
       vec2 base=placement.xz;
       float turn=stock.x;
       float distanceToEye=length(base-grassEye.xz);
       bool closeCrop=placement.w<0.;
       float reach=closeCrop?min(rangeG,1.67):rangeG;
       float attenuation=1.-smoothstep(.62*reach,reach,distanceToEye);
       float t=uv.x;
       float height=abs(placement.w)*attenuation;
       vec2 bend=vec2(cos(turn),sin(turn));
       transformed.xz=vec2(dot(position.xz,bend),dot(position.xz,vec2(-bend.y,bend.x)));
       transformed.xz*=closeCrop?vec2(1.741,1.447):vec2(1.2,1.1);
       float band=base.x*4.3+base.y*2.1;
       float gust=base.x*1.47-base.y*1.718+1.27*sin(base.y*2.1)-1.77*uTime;
       float ruffle=.57*sin(gust)+.174*cos(2.7*gust+.45*band)+.236*sin(band+turn-3.1*uTime);
       transformed.xz+=vec2(.39,.132)*t*t*(.78+1.256*ruffle);
       transformed.y*=1.-.073*t*ruffle;
       // Pin the root. Let the air roll the tip outwards and expose
       // the pale side of the blade as it bends below each wing.
       if(uWingJets[0].w+uWingJets[1].w>.001){
          for(int i=0;i<2;i++){
             vec4 jet=uWingJets[i];
             vec2 outflow=base-jet.xz;
             float h=jet.y-placement.y;
             float r2=dot(outflow,outflow);
             if(h<.0||h>.73||r2>.31)continue;
             float width=.269+.357*h;
             float air=jet.w*(1.-smoothstep(.125,.73,h))*(1.-smoothstep(.0,width*width,r2));
             float press=t*t*air*(.963+.134*ruffle);
             transformed.xz+=1.17*press*outflow*inversesqrt(.0026+r2);
             transformed.y*=1.-.611*press;
             vColor.rgb*=1.+.212*press;
          }
       }
       if(uWalker.w>.5){
          vec3 stepAt=uCompanion.w>.5&&distance(placement.xyz,uCompanion.xyz)<distance(placement.xyz,uWalker.xyz)?uCompanion.xyz:uWalker.xyz;
          vec2 away=base-stepAt.xz;
          float d=length(away);
          // Bend rather than clip the first dozen centimetres in front
          // of a low camera. Keep the clumps at the sides at full height.
          vec2 track=uWalker.xz-grassEye.xz;
          vec2 axis=track/max(length(track),.039);
          vec2 sight=base-grassEye.xz;
          float a=dot(sight,axis);
          float edge=abs(sight.x*axis.y-sight.y*axis.x);
          float low=1.-smoothstep(.093,.244,grassEye.y-placement.y);
          float aisle=(1.-smoothstep(.042,.157,edge))*smoothstep(-.03,.042,a)*(1.-smoothstep(.27,.841,a));
          float mask=max(1.-smoothstep(.032,.207,distanceToEye),.548*aisle)*low;
          float sink=.724*mask;
          transformed.y*=1.-sink*(.621+.364*t);
          transformed.xz+=t*t*vec2(.412,.173)*mask;
          float push=(1.-smoothstep(.028,.087,d))*t*(1.-smoothstep(.059,.146,abs(placement.y-stepAt.y)));
          transformed.xz+=away/max(.013,d)*push*.87;
          transformed.y*=1.-push*.87;
       }
       transformed=transformed*height+placement.xyz;
       vColor.rgb*=stock.yzw;
    `)
 }
 mat.customProgramCacheKey=()=> 'garden-sward'
 return {mat,target,reach}
}
export function sward(scene,root,TEX,env){
 const paved=kerbMask(root)
 const group=new T.Group(),floor=soilAt(root),cache=new Map()
 const grass=sharedBunch??=bunch()
 const {mat,target,reach}=swardMaterial(TEX,env)
 group.name='草坡 · 碎光中细草'
 scene.add(group)
 const cell=1.63
 let banks=null,quality=PRESETS.ultra.grass
 // Scratch arrays are reused by successive cells. Upload only occupied entries.
 const capacity=4*PRESETS.ultra.grass.closeM**2
 const ps=new Float32Array(capacity),stock=new Float32Array(capacity)
 function inFlowers(x,z){
    for(let i=0;i<corbeilles.length;i++){
       const bed=corbeilles[i]
       if((x-bed[0])**2+(z-bed[1])**2<(bed[2]+.014)**2)return true
    }
    return false
 }
 const tile=(i,j,closeCrop=false,level=32)=>{
   const pitch=closeCrop?.802:cell
   const g=new T.InstancedBufferGeometry(),u=rng((i*11197+j*147181+28796+Number(closeCrop)*287367)>>>0)
   const m=closeCrop?quality.closeM:quality.midM
   let used=0
   const outcrop=level===32&&nearTower((i+.5)*pitch,(j+.5)*pitch,4.3)
   for(let k=0;k<m*m;k++){
      const a=k%m,b=Math.floor(k/m)
      const x=(i+(a+u())/m)*pitch,z=(j+(b+u())/m)*pitch
      let edge=1,h
      const street=level!==32
      if(street){
         h=banks.soil(x,z,level)
         if(h===0)continue
         edge=banks.cover()
         if(u()>edge*1.689)continue
      }else if(outcrop){
         h=islandTurf(x,z)
         if(!h)continue
      }else{
         if(!inGarden(x,z,closeCrop?-.233:-.134)||sill(x,z)<.019)continue
         const d=edge=kerb(x,z)
         // Stone, not the original road width, is the limit of the
         // grass. Let short leaves return where the kerb has fallen in.
         if(d<(closeCrop?-.374:-.242)||d<.059&&paved(x,z,closeCrop?.0029:.0057))continue
         if(d<.041&&u()>(closeCrop?.816+1.43*d:.533+1.853*d))continue
         if(inFlowers(x,z))continue
         h=floor(x,z)
      }
      const d=street?.291:edge
      const s=.46+.123*sin(z*2.1-x*6.9)+.18*cos(z*8.61+x*4.41)+.117*sin(9.81*z-x*3.16)+.124*cos(19*x+15*z)+.124*sin(27*x-11*z)
      const lean=.41+.433*cos(5.71*x+z)+.12*sin(x*3.42-z*3.26)
      const c=.36+.246*sin(4.18*x-7*z)+.105*cos(13.416*x+z*5.62)+.14*sin(z*3.582+x*2.617)
      const light=u(.713,1.131)
      const drift=.221*Math.sin(2.96*x+.54*z)+.121*Math.sin(2.57*z+1.133*x)
      const coarse=(.024+.059*s+.022*drift)*u(.693,1.318)*(.345+.655*T.MathUtils.smoothstep(d,-.061,.098))
      const short=(.011+.027*s+.006*lean)*u(.481,1.103)*(.567+.433*T.MathUtils.smoothstep(d,-.121,.046))
      const height=(closeCrop?-Math.max(.009,short):Math.max(.017,coarse))*(street?.378+.768*edge:1.)
      const bank=h-(closeCrop?.0028:.0048)
      if(!street&&(h<31.972||d<-.119&&bank+Math.abs(height)<32.038))continue
      ps[used]=x;ps[used+1]=bank;ps[used+2]=z;ps[used+3]=height
      stock[used]=u(0,TAU)+.367*lean
      stock[used+1]=(.531+.628*c)*light
      stock[used+2]=(.684+.422*c)*light
      stock[used+3]=(.411+.771*lean)*light
      used+=4
   }
   g.setIndex(grass.index)
   g.setAttribute('position',grass.position)
   g.setAttribute('normal',grass.normal)
   g.setAttribute('color',grass.color)
   g.setAttribute('uv',grass.uv)
   g.setAttribute('placement',new T.InstancedBufferAttribute(ps.slice(0,used),4))
   g.setAttribute('stock',new T.InstancedBufferAttribute(stock.slice(0,used),4))
   g.instanceCount=used/4
   const p=v((i+.5)*pitch,level+(outcrop?.553:.159),(j+.5)*pitch)
   g.boundingSphere=new T.Sphere(p,pitch*.762+.108)
   const o=new T.Mesh(g,mat)
   o.receiveShadow=true;o.castShadow=false
   group.add(o)
   return o
 }

 const frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere(v(),cell*.76+.111)
 const previous=new T.Matrix4(),pending=[]
 let valid=false,lastQuick,count=0
 function release(o){
    group.remove(o)
    // WebGLGeometries deletes all attached buffers on dispose.
    const g=o.geometry
    g.setIndex(null)
    g.deleteAttribute('position');g.deleteAttribute('normal')
    g.deleteAttribute('color');g.deleteAttribute('uv')
    g.dispose()
 }
 function setQuality(cfg){
    if(quality.closeCrop===cfg.closeCrop&&quality.closeM===cfg.closeM&&quality.midM===cfg.midM&&quality.reach===cfg.reach)return
    quality=cfg
    for(const o of cache.values())release(o)
    cache.clear()
    valid=false;count=0
 }
 function build(){
    // Select just the two nearest outstanding cells without sorting the whole list.
    for(let n=0;n<2&&count;n++){
       let k=0
       for(let i=1;i<count;i++)if(pending[i].distance<pending[k].distance)k=i
       const job=pending[k]
       pending[k]=pending[--count];pending[count]=job
       const o=tile(job.i,job.j,job.fine,job.level)
       o.visible=o.geometry.instanceCount>0
       cache.set(job.id,o)
       if(cache.size>91){
          const oldest=cache.keys().next().value
          release(cache.get(oldest));cache.delete(oldest)
       }
    }
 }
 function update(cam,state,quick){
    const y=cam.position.y,radius=hypot(cam.position.x,cam.position.z)
    const tower=nearTower(cam.position.x,cam.position.z)
    const level=y>31.697&&y<39.173&&(radius<38.061||tower)?32:y>=22.981&&y<27.27&&radius>29.37&&radius<46.831?23.49:y>=12.11&&y<16.33&&radius>35.836&&radius<55.113?12.48:0
    if(state.clay||state.isolate||!state.distance||!level){
       group.visible=false;return
    }
    if(level!==32&&!banks)banks=embankments(root)
    group.visible=true
    cam.updateMatrixWorld()
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    if(valid&&lastQuick===quick&&previous.equals(vp)){
       build()
       return
    }
    valid=true;lastQuick=quick;previous.copy(vp)
    frustum.setFromProjectionMatrix(vp)
    target.copy(cam.position)
    count=0
    reach.value=quick?Math.min(3.165,quality.reach):quality.reach
    for(let o of cache.values())o.visible=false
    for(let layer=0;layer<2;layer++){
       const fine=layer===1
       if(fine&&(quick||!quality.closeCrop))continue
       const r=fine?1.67:reach.value
       const pitch=fine?.802:cell
       sphere.radius=pitch*.76+.111
       for(let i=Math.floor((target.x-r)/pitch);i<=Math.floor((target.x+r)/pitch);i++){
          for(let j=Math.floor((target.z-r)/pitch);j<=Math.floor((target.z+r)/pitch);j++){
             const p=sphere.center.set((i+.5)*pitch,level+(tower&&level===32?.553:.159),(j+.5)*pitch)
             if(Math.hypot(p.x-target.x,p.z-target.z)>r+pitch*.71||!frustum.intersectsSphere(sphere))continue
             const id=i*257+j+(fine?39800:0)+(level===32?0:level>18?81281:162562)
             const o=cache.get(id)
             if(o){
                cache.delete(id);cache.set(id,o)
                o.visible=o.geometry.instanceCount>0
             }else{
                const job=pending[count]??={}
                count++
                job.i=i;job.j=j;job.fine=fine;job.level=level;job.id=id
                job.distance=p.distanceToSquared(target)
             }
          }
       }
    }
    build()
 }
 // Only the offline album precomputes all cells for a one-shot still.
 update.finishStill=()=>{if(group.visible)while(count)build()}
 update.setQuality=setQuality
 update.group=group
 return update
}
