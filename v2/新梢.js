// Sand the supporting volumes and then lay leaf clusters on the exposed
// skin only. A shared grid suppresses shoots buried inside adjoining bushes.
import {measureBounds} from './包围.js'
import {lookout,vane} from './看云台.js'
import {v,polar,sin,cos,PI,TAU,min,max,rng} from './造型.js'
const {floor,hypot}=Math
const up=v(0,1,0)
const clamp=x=>min(1,max(0,x))
const mix=(x,y,t)=>x+(y-x)*t
export function trimHedge(root,rim=false){
 const garden=root.children.filter(o=>(rim?o.userData.source==='terraces':o.userData.source.startsWith('garden'))&&o.userData.surface==='bush')
 const base=y=>rim?(y>29?31.631:y>17?23.619:12.619):32.041
 const grid=new Map()
 const id=(x,z)=>(x+128)*256+z+128
 const rand=rng(651243)
 for(const mesh of garden){
    const G=mesh.geometry,{position:P,normal:N}=G.attributes,I=G.index.array
    // A shrub is a family of overlapping, closed, subdivided
    // icosahedra. Each clump has its own height, shoulder and lean.
    // On the wall the same bushes share a mesh with smaller, faceted
    // cushions with three vertices per face. Faces are consecutive inside each closed shell.
    let i=0
    while(i<I.length){
       let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity
       const ids=new Set()
       for(let k=0;k<60;k++)ids.add(I[i++])
       if(ids.size!==60||!rim)for(let k=0;k<180;k++)ids.add(I[i++])
       if(ids.size!==60&&ids.size!==42)throw Error('灌木分枝数据不完整 '+ids.size+' '+i)
       for(let j of ids){
          const a=P.getX(j),b=P.getY(j),c=P.getZ(j)
          x=min(x,a);y=min(y,b);z=min(z,c)
          X=max(X,a);Y=max(Y,b);Z=max(Z,c)
       }
       const cx=.5*(x+X),cy=.5*(y+Y),cz=.5*(z+Z)
       const u=.5*(X-x),w=.5*(Y-y),d=.5*(Z-z)
       const item=[cx,cy,cz,.871/(u*u),.956/(w*w),.892/(d*d)]
       for(let m=floor(x);m<=floor(X);m++)for(let n=floor(z);n<=floor(Z);n++){
          let key=id(m,n)
          if(!grid.has(key))grid.set(key,[])
          grid.get(key).push(item)
       }
       const phi=rand(.0,TAU),roll=rand(-.139,.156),bow=rand(-.176,.21)
       for(let j of ids){
          const dx=P.getX(j)-cx,dy=P.getY(j)-cy,dz=P.getZ(j)-cz
          const a=dx/u,b=dy/w,c=dz/d
          const h=.079*cos(4.6*a+phi+.84*b)*sin(4.4*b+2.31*c)
             +.061*cos(4.77*c-1.23*phi+2.45*a)+.054*sin(6.28*c-3.41*b+phi+.92*a)
          const twist=.058*(b-.354)*sin(phi+2.47*c+.92*a)
          const tip=.858+.047*b+h+twist
          P.setXYZ(j,cx+dx*tip+roll*dy,cy+dy*(.891+1.105*h)+dx*.42*bow,cz+dz*tip+bow*dy)
          const vec=v().fromBufferAttribute(N,j)
          vec.x+=.267*sin(6.47*a+phi)*cos(b*5.31+c)
          vec.y+=.149+.161*sin(phi+b*4.71+c)
          vec.z+=.188*sin(c*4.22-3.61*b+phi)
          vec.normalize()
          N.setXYZ(j,vec.x,vec.y,vec.z)
       }
    }
    measureBounds(G)
 }
 const visible=(p,n)=>{
    const x=p.x+.089*n.x,y=p.y+.089*n.y,z=p.z+.089*n.z
    if(y<base(y)||n.y<-.746)return false
    const group=grid.get(id(floor(x),floor(z)))
    if(group)for(let [cx,cy,cz,a,b,c] of group)
       if((x-cx)**2*a+(y-cy)**2*b+(z-cz)**2*c<.616)return false
    return true
 }
 return {garden,rim,base,visible}
}
export function hedgeLeaves({garden,rim,base,visible},S,surface,kerb,doorstep){
 // A few related colours applied to whole sweeps of leaves, not noise
 // from one leaf to the next. The pale new growth favours the southwest.
 const R=rng(1206427),owner='evergreen'
 const grass=(p,n)=>{
    const h=clamp((p.y-base(p.y)+.012)/.674)
    return clamp(.269+.233*n.y+.128*h+.126*n.x-.064*n.z+
        .119*sin(3.513*p.x+.57*p.z+1.737*p.y)+.129*cos(3.117*p.z-3.416*p.y-2.86*p.x)
        +.138*cos(10.01*p.x+5.281*p.z)*sin(7.83*p.z-.136*p.x+8.439*p.y))
 }
 function patch(p,n,w,h,value,angle,newGrowth=false){
    const normal=n.clone().add(polar(.346,angle,.471+value*.209)).normalize()
    let side=polar(1,angle+1.571,.162+R(-.484,.286))
    side.addScaledVector(normal,-normal.dot(side)).normalize()
    const axial=normal.clone().cross(side).normalize()
    const roll=R(-.487,.416),U=side.clone().multiplyScalar(cos(roll)).addScaledVector(axial,sin(roll))
    const V=side.clone().multiplyScalar(-sin(roll)).addScaledVector(axial,cos(roll))
    const hue=value> .792?0xffe975:value>.596?0xf2fc99:value>.371?0xe9f0bd:value>.197?0xbbe8d9:0xbfe0fc
    const light=R(.781,1.016)*(.683+.687*value)
    const base=p.clone().addScaledVector(n,newGrowth?.014:.043*w)
    S.patch(owner,'spray',R(0,16)|0,base,U.multiplyScalar(w),V.multiplyScalar(h),normal,
       (newGrowth?.486:.519)*w,hue,light,2,2,R()>.5)
 }
 const flowerRing=R(0,TAU)
 const dark=[0x38774a,0x2e674d,0x499554],warm=[0x70a745,0x92bc50,0x619644],newborn=[0xa1bf4c,0xd1cf68,0xadd05b]
 function twig(p,n,g,a,l){
    const growth=polar(.43,a,R(.092,.77)).addScaledVector(n,.809).normalize()
    const side=up.clone().cross(growth).normalize()
    const foot=p.clone().addScaledVector(n,-.018)
    const A=p.clone().addScaledVector(growth,l*.518).addScaledVector(side,l*.066)
    const end=p.clone().addScaledVector(growth,l).addScaledVector(up,.008)
    S.tendril(owner,[foot,A,end],.0029)
    let type=g>.785?newborn:g>.416?warm:dark
    S.frond(owner,A.clone().lerp(p,.41),growth,l*.833,a+.33,
       R(.981,1.41),type[R(0,3)|0])
    const branch=R(-1,1)
    if(branch>.391){
       const w=R(.063,.148)
       patch(end,growth,w,w*R(.49,.963),min(1,g+.093),a,true)
    }else{
       const tip=end.clone().lerp(A,.137)
       S.frond(owner,tip,n,l*R(.395,.664),a+branch*2.67,R(1.076,1.541),type[R(0,3)|0])
    }
    let accent=.515*sin(1.614*p.x-1.23*p.z+flowerRing)+.485*cos(1.461*p.y+2.47*p.z+.219*p.x)
    if(n.y>-.27&&accent>.247&&R()<.581){
       const hue=accent>.72?0xfff5c2:accent>.573?0xffeaec:0xf78c94
       S.bloom(end,a,R(.018,.034),hue,owner)
       if(R()<.511)S.bloom(A,a-1.36,R(.014,.022),0xfffbea,owner)
    }
 }
 for(const mesh of garden)surface(mesh,rim?50.61:83.41,R,(p,n)=>{
    if(!visible(p,n)||doorstep(p,.149))return
    const town=rim?Math.min(Math.hypot(p.x-lookout.x,p.z-lookout.z)-.338,Math.hypot(p.x-vane.x,p.z-vane.z)-.241):kerb(p.x,p.z)
    if(rim&&town<.025)return
    const val=grass(p,n)
    const shrink=mix(.47,1,clamp((town+.074)/.349))
    const a=Math.atan2(n.x,n.z)+R(-1.114,1.362)
    const len=(rim?R(.178,.412):R(.137,.317))*shrink
    patch(p,n,len,len*R(.642,1.12),val,a)
    const thick=R()<.476+.178*n.y
    if(thick){
       const k=R(.096,.171)*shrink
       const aux=p.clone().add(polar(len*.298,a-.881,.032))
       patch(aux,n,k,k*R(.583,.91),min(1,.106+val),a-.479,true)
    }
    if(R()<(rim?.096:thick?.289:.213)&&town>-.052&&n.y>-.44)twig(p,n,val,a,R(.084,.162)*shrink)
 })
}
