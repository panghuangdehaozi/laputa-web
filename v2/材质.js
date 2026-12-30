import {measureBounds} from './包围.js'
import * as T from 'three'
import {v} from './造型.js'

// The same UVs and linear vertex pigments are used by the local viewer and the portable GLB.
// The fourth field is the surface family used for the extra painted detail pass.
export const library={
 limeFlag:['wash',0xb6a685,.426,16],
 goldFlag:['wash',0xc4b18b,.429,16],
 silverFlag:['wash',0xafa282,.395,16],
 brine:['wash',0xab9478,.976,53],
 kelpStone:['wash',0x8d8069,1.247,53],
 saltGrey:['wash',0xa39583,1.162,53],
 orrery:['wash',0xd6a764,.12,51],
 celeste:[null,0x3088b2,.1,52],
 valve:['rust',0xb44622,.571,39],
 pipe:['rust',0x43877a,1.128,39],
 dial:['wash',0xf0d294,.74,39],
 vault:['tile',0x948471,2.519,1],
 recess:['tile',0x716759,1.647,48],
 spume:[null,0xffffff,1.,45],
 dockStone:['tile',0xa99674,1.79,43],
 dockSlate:['tile',0x7c816e,1.611,43],
 moorRail:['rust',0xbd884f,.351,44],
 sealMetal:['rust',0xffffff,.67,42],
 riverbed:['wash',0x5cad9f,1.366,23],
 corolla:[null,0xffffff,1,28],
 planter:[null,0xffffff,1,29],
 loam:[null,0xffffff,1,29],
 skypane:[null,0x3b6475,1,31],
 oldpane:[null,0x485854,1,31],
 gloom:[null,0x192c38,1,31],
 sash:['wash',0x8f845f,.65,17],
 teak:['wash',0x845135,.361,17],
 oldWood:['wash',0x936340,.246,17],
 aquamarine:['wash',0x5393a1,.21,17],
 seaFoam:['wash',0x84ada5,.137,17],
 indigo:['wash',0x345068,.321,17],
 ceramic:['wash',0x5a9099,.28,17],
 ocherPane:[null,0xf4c984,.1,31],
 fireClay:['wash',0xb76947,.27,17],
 moor:['wash',0x575c50,.123,17],
 vessel:[null,0xffffff,1,32],
 enamel:[null,0xffffff,1,33],
 flapLight:[null,0xffffff,1,34],
 windscreen:[null,0xffffff,1,35],
 membrane:[null,0xffffff,1,36],
 hide:[null,0xffffff,1,37],
 fallen:[null,0xffffff,1,38],
 harbour:['wash',0x466066,.827,39],
 ropeIron:['rust',0x505763,1.386,39],
 sounding:['rust',0xc58446,.786,54],
 safetyPaint:['wash',0xffcd75,.174,17],
 signalTrim:['wash',0xffd680,.19,55],
 signalRed:['wash',0xe45236,.44,55],
 oldGold:['rust',0xc89353,1.037,39],
 hawser:['bark',0xc29a66,.125,39],
 honeyGlass:[null,0xffbe58,1,40],
 iceGlass:[null,0x3088b2,.1,56],
 deckLamp:[null,0xffd898,.24,40],
 cargoGlass:[null,0x20374a,.19,41],
 keeper:[null,0xffffff,1,25],
 lamp:[null,0xffffff,1,26],
 shoulder:[null,0xffffff,1,27],
 carp:[null,0xffffff,1,24],
 orchard:['bark',0x8c6857,.83,4],
 oldPaving:['tile',0xafa791,1.11,16],
 lane:['tile',0xbeb79f,1.14,16],
 paver:['tile',0xdacdb3,1.31,16],
 cascade:['wash',0x7fd7dc,.97,21],
 filaments:['wash',0xb2e8ec,.97,22],
 springPool:[null,0x408d96,1.,49],
 springVein:[null,0xbef6f7,1.,50],
 canal:['wash',0x69b8b0,2.73,20],
 limewash:['tile',0xffffff,1.41,16],
 beamOil:['wash',0xffffff,1.2,17],
 pantile:['stone',0xffffff,.91,18],
 windowPane:[null,0xffffff,.84,19],
 hull:  ['wash',0xb8d4dd,8.6,13],
 band:  ['rust',0xc9a574,2.7,13],
 bridge:['tile',0xe3cb98,2.55,13],
 people:[null,0xffb35c,1,14],
 flint: ['wash',0xb39469,1.53,1],
 wall:  ['tile', 0xd9b68b,6.7,1],
 stone: ['tile', 0xe5c59c,5.6,1],
 walkstone:['tile',0xe6d4b5,1.084,1],
 facing:['wash',0xb9b3a2,.307,1],
 honeyStone:['wash',0xd5bd8f,.221,1],
 pier:  ['tile', 0xedc68e,5.9,1],
 slab:  ['tile', 0xe2c19b,4.8,1],
 verdigris:['stone',0xb8c5aa,3.52,2],
 sunTile:['stone',0xf7ebc8,3.66,2],
 umber: ['stone',0xc58968,3.26,2],
 roof:  ['stone',0xe2d8c5,3.3,2],
 ivory: ['tile', 0xfdf6e8,3.04,3],
 alabaster:['tile',0xf7e7cb,.956,3],
 chalk: ['tile', 0xfff1c8,3.85,3],
 grout: ['meadow',0x7e875e,1.362,8],
 path:  ['tile', 0xd6c295,2.1,3],
 heartwood:['wash',0xdfaa6e,3.76,15],
 bark:  ['bark', 0xb99f85,5.3,4],
 leaves:['scumble', 0xf4ffe3,6.34,5],
 fir:   ['scumble',0xcaf2b8,1.93,5],
 bush:  ['scumble', 0xd3e99f,2.04,5],
 lip:   ['wash', 0x94876b,5.6,6],
 shell: ['wash', 0x65758b,9.6,6],
 pool:  [null,   0x2e9fa7,3.8,7],
 tarn:  [null,   0x195364,3.8,7],
 lawn:  ['meadow',0xa4d486,4.99,8],
 patina:['rust', 0x83aaa0,2.9,9],
 seaBronze:['wash',0x70a788,2.942,9],
 bronze:['rust', 0xdfab71,3.4,9],
 inlay: ['tile', 0xffdc93,2.7,9],
 edge:  ['wash', 0x252a34,4.1,6],
 shade: [null,   0x383943,1.8,10],
 stem:  ['bark', 0x968266,3,4],
 pollen:[null,   0xffffff,1,10],
 petal: [null,   0xffedbc,1,47],
 frond: [null,   0xffffff,1,5],
 twigs: [null,   0x777845,1,5],
 tuft:  [null,   0x8a9b45,1,12],
 pad:   [null,   0x78af56,1,46]
}
const sat=x=>Math.min(1,Math.max(x,0))
// Split only along the edge between two texture projections. Flat joint faces
// retain their own normals. There is no polar seam on the circular ramparts.
// The material pass visits one mesh at a time. Reuse its temporary
// projection space within this group only. Each geometry takes an exact
// copy of its finished attributes before the next mesh may overwrite them.
function project(mesh,scratch){
 const surface=mesh.userData.surface,[map,hex,scale,kind]=library[surface]
 const G=mesh.geometry,vert=G.attributes.position,normal=G.attributes.normal,I=G.index.array
 const pitch=1/scale,grain=G.attributes.grainMap
 // At most one new vertex per index, and at most three per source vertex.
 const N=vert.count,n=Math.min(I.length,3*N)
 // The workers tend to start with the largest roofs and tree roots.
 // Release an oversized bank when the remaining pieces get small.
 // Keep modest banks through changes of scale to avoid repeated growth.
 const shrink=scratch.pos&&scratch.pos.length>3*Math.max(65536,4*n)
 if(shrink||!scratch.indexMap||scratch.indexMap.length<3*N)scratch.indexMap=new Uint32Array(3*N)
 else scratch.indexMap.fill(0,0,3*N)
 if(shrink||!scratch.pos||scratch.pos.length<n*3){
    scratch.pos=new Float32Array(n*3)
    scratch.nor=new Float32Array(n*3)
    scratch.uv=new Float32Array(n*2)
    scratch.color=new Uint8Array(n*3)
 }
 const {indexMap,pos,nor,uv,color}=scratch
 // n is an upper bound, so small meshes never need a 32-bit staging index.
 const idx=n<65535?new Uint16Array(I.length):new Uint32Array(I.length)
 const a=v(),b=v(),c=v(),d=v(),e=v()
 const base=new T.Color(hex),col=new T.Color(),ledgeGreen=new T.Color(.183,.311,.146)
 const radial=kind===1||kind===6,weathered=kind>=1&&kind<=8||surface==='path'
 const wild=kind===47&&['grassTower','shoreline','tide'].includes(mesh.userData.source)
 let count=0
 for(let i=0;i<I.length;i+=3){
   const j=I[i],k=I[i+1],l=I[i+2]
   a.fromBufferAttribute(vert,j);b.fromBufferAttribute(vert,k);c.fromBufferAttribute(vert,l)
   d.subVectors(b,a).cross(e.subVectors(c,a))
   const px=Math.abs(d.x),py=Math.abs(d.y),pz=Math.abs(d.z)
   const axis=py>px&&py>pz?1:px>pz?0:2
   for(let m=0;m<3;m++){
     // A supplied unwrap already resolves the seam. Splitting the
     // same vertex again on the dominant projection axis wastes memory.
     const id=I[m+i],custom=grain&&Number.isFinite(grain.getX(id))
     const key=custom?id:axis*N+id
     if(!indexMap[key]){
       const n3=count*3,n2=count*2
       const x=vert.getX(id),y=vert.getY(id),z=vert.getZ(id)
       const nx=normal.getX(id),ny=normal.getY(id),nz=normal.getZ(id)
       pos[n3]=x;pos[n3+1]=y;pos[n3+2]=z
       nor[n3]=nx;nor[n3+1]=ny;nor[n3+2]=nz
       uv[n2]=(axis===0?z:x)*pitch
       uv[n2+1]=(axis===1?z:y)*pitch
       if(custom){
         uv[n2]=grain.getX(id);uv[n2+1]=grain.getY(id)
       }
       col.copy(base)
       const r=radial?Math.sqrt(x*x+z*z):0
       const w=weathered?Math.sin(.62*x+.47*z+.375*y)*.52+Math.sin(1.27*x-.74*y+.84*z)*.28+Math.sin(.22*x+.57*y+z*.14)*.20:0
       let f=1
       if(kind===1){
         f=.93+.09*w
         if(mesh.userData.source==='heart'||mesh.userData.source==='ties')f*=.78
         const ledge=r>45.4?12.5:r>38?23.5:31.5
         const reveal=mesh.userData.source.startsWith('outer')?49.54:mesh.userData.source==='middle'?41.585:mesh.userData.source==='citadel'?34.175:0
         if(reveal&&surface==='wall')f*=1-.50*sat((reveal-r)*1.26)
         if(mesh.userData.source==='heart'&&r<31.5&&y>.73&&y<31.34){
           const facing=(nx*x+nz*z)/Math.max(.1,r)
           if(facing<-.62)f*=.156
           else if(r<30.21)f*=.49
         }
         if(y<.58)f*=.80
         if(y>ledge-.06&&ny>.57&&w>-.39&&r<49.9&&surface!=='pier'){
           col.lerp(ledgeGreen,.236+.145*w)
         }
       }
       if(kind===2){
         f=1+.137*w;col.b*=.849;col.g*=.916
         if(surface==='verdigris'){
            col.r*=.67;col.b*=1.35
            // Oxide collects on the shaded cheek, leaving a strip of
            // russet on the dry side, interleaved with the wash shader.
            if(mesh.userData.source==='tower13'){
              const p=sat(.56+.56*nx+.33*ny+.47*w)
              col.r*=1-.949*p;col.g*=1+.426*p;col.b*=1+.81*p
            }
          }else if(surface==='roof'&&mesh.userData.source==='tower12'){
            col.g*=.569+.109*w;col.b*=.928
          }
       }
       if(kind===3){f=.971+.044*w;if(surface==='ivory')col.b=1}
       if(surface==='path'&&custom){
          const t=grain.getX(id)-(x+.367*z)*.871
          const g=grain.getY(id)-(z-.367*x)*.871
          f*=.861+.219*t+.088*g
          col.b*=.93+.26*g;col.g*=.976+.098*g
          if(ny<.79){f*=.871+.094*ny;col.g*=1.091}
          // Low shoulders stay damp. Feather the colour from the top
          // surface into the turf without tinting elevated dry flags.
          const moss=sat((32.041-y)*127)*sat(.54+.35*w+.27*t)
          col.r*=1-.783*moss;col.g*=1-.306*moss;col.b*=1-.676*moss
       }
       if(kind===16&&mesh.userData.source==='stonePaths'&&custom){
          const t=grain.getX(id)-(x+.267*z)*.642
          const g=grain.getY(id)-(z-.267*x)*.642
          f*=.847+.167*t+.126*g
          col.g*=.968+.063*g
          col.b*=.896+.187*g+.073*t
          if(ny<.86)f*=.734+.239*ny
       }
       if(kind===4){f=.91+.16*w;col.g*=1.08}
       if(kind===5){
         const t=surface==='leaves'?sat((y-41)/20):.55
         col.r*=.71+.33*t+.17*w;col.g*=.82+.24*t+.09*w;col.b*=1.06-.32*t
         f=.84+.14*w+.091*ny
       }
       if(kind===6){f=.81+.24*w;if(r<27.9&&y>-.3)f*=.61}
       if(kind===8){f=.96+.1*w}
       if(kind===7)f=.9+.12*w
       if(wild){
          const tone=Math.sin(3.41*x-.79*z)+Math.cos(6.72*z+1.42*x)
          if(tone>1.12)col.setHex(0xff9d70)
          else if(tone>.59)col.setHex(0xfed656)
          else if(tone< -1.04)col.setHex(0xc2d6ff)
       }
       color[n3]=Math.round(sat(col.r*f)*255);color[n3+1]=Math.round(sat(col.g*f)*255);color[n3+2]=Math.round(sat(col.b*f)*255)
       indexMap[key]=++count
     }
     idx[m+i]=indexMap[key]-1
   }
 }
 const out=new T.BufferGeometry()
 out.setAttribute('position',new T.BufferAttribute(pos.slice(0,count*3),3))
 out.setAttribute('normal',new T.BufferAttribute(nor.slice(0,count*3),3))
 out.setAttribute('color',new T.BufferAttribute(color.slice(0,count*3),3,true))
 out.setAttribute('uv',new T.BufferAttribute(uv.slice(0,count*2),2))
 out.setIndex(new T.BufferAttribute(count<65535&&n>=65535?new Uint16Array(idx):idx,1))
 measureBounds(out)
 mesh.geometry=out
 G.dispose()
}
export function pigment(object,prepared=false){
 const materials=new Map(),scratch={}
 for(const o of object.children){
   if(!o.isMesh)continue
   const surface=o.userData.surface
   if(!surface)throw Error('Missing surface '+o.name)
   if(!prepared&&!o.userData.foliage&&!o.userData.painted)project(o,scratch)
   const [map,hex,scale,kind]=library[surface]??[surface,0xffffff,1,11]
   if(o.userData.foliage&&kind!==11&&!['tuft','twigs','frond','pollen'].includes(surface))throw Error('Foliage material collision '+surface)
   if(!materials.has(surface)){
     const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:o.userData.foliage?.41:0})
     mat.name=surface
     mat.userData={mapId:map,kind}
     materials.set(surface,mat)
   }
   o.material=materials.get(surface)
   if(surface==='windscreen'||surface==='membrane'){
      const pane=surface==='windscreen'
      o.castShadow=false
      o.material.transparent=true;o.material.depthWrite=false
      o.renderOrder=pane?7:6
      o.material.opacity=pane?.248:.421;o.material.forceSinglePass=true
   }
   if(surface==='pool'||surface==='tarn'||surface==='canal'||surface==='springVein'){
      o.castShadow=false;o.renderOrder=surface==='springVein'?10:surface==='canal'?8:9
      o.material.transparent=true;o.material.depthWrite=false;o.material.forceSinglePass=true
   }
   if(surface==='cascade'||surface==='filaments')o.castShadow=false
 }
 return object
}
