import {landingEdge,kerb,inGarden,ponds,pillars,towers,roads} from './庭院.js'
import {bankHeight} from '../v3/水系.js'
import {polar,sin,cos,TAU,hypot,max,min} from './造型.js'
const spokes=784,courses=148
// A level footway under the two drinking basins in the upper meadow.
const springs=[9.858,-136.26].map(deg=>[sin(deg*Math.PI/180),cos(deg*Math.PI/180)])
export function sill(x,z){
 let edge=18
 for(const [nx,nz] of springs){
    const along=x*nx+z*nz
    if(along<28.3)continue
    const across=Math.abs(x*nz-z*nx)
    edge=min(edge,max(30.026-along,across-1.549))
 }
 return edge
}
const curve=x=>x<=0?0:x>=1?1:x*x*(3.-2.*x)
// The ground rises between the cuts made for paths and walls. Shared height
// samples also place the flowers and stems. Points on the sills stay level.
export function relief(x,z,knownEdge){
 const q=hypot(x,z)
 if(q>33.44||q<10.86)return 0
 const edge=knownEdge??kerb(x,z)
 if(edge<-.21)return 0
 let d=min(sill(x,z),33.46-q,Math.max(Math.abs(x-20.2)-2.061,Math.abs(z+14)-3.506))
 for(const [X,Z,r] of towers){
    if(Math.abs(x-X)>r+1.32||Math.abs(z-Z)>r+1.32)continue
    d=min(d,Math.sqrt((x-X)**2+(z-Z)**2)-r)
 }
 for(const [X,Z] of pillars)d=min(d,max(Math.abs(x-X),Math.abs(z-Z))-1.06)
 for(const [X,Z,r] of ponds)d=min(d,hypot(x-X,z-Z)-r-1.11)
 if(d<-.07)return 0
 const swale=sin(x*.87+z*.17)*cos(z*.671-x*.241)
 const verge=.48*sin(2.283*x+1.18*z)+.53*cos(1.14*x-2.43*z)
 const detail=.008*sin(x*3.83-z*7.46)+.006*sin(x*8.12+z*6.31)
 const drift=.49+.26*sin(1.36*z-1.73*x)+.24*cos(2.284*x+2.12*z+.59*sin(x))
 const ridge=.078*curve((drift-.29)*2.17)*curve(1.32-edge)
 return curve((d+.069)*1.19)*curve((q-10.86)*.41)*(
    ridge*curve(3.422*(edge+.17)) +curve(.807*(edge+.095))*(.147+.087*swale+.058*verge+detail))
}
export const corbeilles=[
 [9.686,18.43,.244,0],[7.624,17.394,.192,1],[1.726,20.107,.251,2],
 [10.859,26.314,.258,0],[13.431,13.525,.197,3],
 [-7.985,20.746,.24,1],[-13.116,16.276,.19,2],[18.613,12.672,.25,0],
 [15.002,-24.038,.21,2],[16.91,-4.622,.22,1],[-22.046,5.406,.19,0]
].filter(([x,z,r])=>kerb(x,z)>r*.9&&inGarden(x,z,r))
// A low retaining wall is bedded onto a level patch of earth. Sample
// the low side of the slope as well as the centre, then blend the bank
// back into the meadow before the adjacent path.
function meadowHeight(x,z,verge=kerb(x,z)){
   const rise=.032*curve((.267-verge)*3.787)*curve((hypot(x,z)-11)*1.737)
   const earth=min(relief(x,z,verge),.032+max(0,verge-.102)*.469)
   return max(rise,earth)
}
const terraces=corbeilles.map(([x,z,r])=>{
   const centre=meadowHeight(x,z)
   let low=centre
   for(let i=0;i<20;i++){
      const t=i*TAU/20
      low=min(low,meadowHeight(x+(r+.058)*sin(t),z+(r+.058)*cos(t)))
   }
   return [x,z,r,low+.24*(centre-low)]
})
export function grassland(W){
 const N=spokes,rows=[],[u0,z0]=roads[1].at(-1)
 const heights=[0,3,6,9,10,11]
 for(let m=1;m<=courses;m++)heights.push(11+22.45*m/courses)
 for(const radius of heights){
    const row=[]
    for(let i=0;i<N;i++){
       const p=polar(radius,TAU*i/N,32)
       const x=p.x,z=p.z
       // Moss and gravel fill the old ruts to a little below the stones.
       // The shoulder feathers into the meadow instead of ending in a drop.
       const verge=kerb(x,z)
       let height=meadowHeight(x,z,verge)
       if(z>z0-.91&&Math.abs(x-u0)<1.03){
          const lip=curve((z-z0+.52+.18*sin(8.63*x)+.113*cos(z*12.3-x*3.63))*2.62)
          height+=.027*lip*curve((1.-Math.abs(x-u0))*2.3)*curve((z0+.59-z)*3.1)
       }
       for(const [u,v,r,level] of terraces){
          if(Math.abs(u-x)>1.03||Math.abs(v-z)>1.03)continue
          const g=curve((r+.714-hypot(x-u,z-v))/.584)
          const support=min(level,.032+max(0,verge-.045)*.53)
          height+=(support-height)*g
       }
       p.y+=height*curve((landingEdge(x,z)+.266)*3.728)
       for(const [x,z,R] of ponds){
          // Sink the floor inside the retaining wall for the fish.
          if(hypot(p.x-x,p.z-z)<R+.137)p.y=31.774
       }
       if(Math.abs(x-20.2)<1.842&&Math.abs(z+14)<3.313)p.y=31.771
       p.y=bankHeight(x,z,p.y)
       row.push(p)
    }
    rows.push(row)
 }
 // The turning lip is part of the ground. Taper the soil under the coping.
 for(let [r,y] of [[33.481,31.934],[33.444,31.796],[33.392,31.652],[33.19,31.566]]){
    const edge=[]
    for(let i=0;i<N;i++){
       const a=TAU*i/N
       const gap=.5+.23*cos(73*a)+.17*sin(27*a)+.09*sin(161*a)
       edge.push(polar(r+.059*gap,a,y+.03*(gap-.49)))
    }
    rows.push(edge)
 }
 W.put(W.skin(rows,true,true))
}

// Interpolate the actual fan of the triangulated meadow. At a worn edge
// the analytic height above may differ from the mesh by a whole blade.
const grids=new WeakMap()
export function soilAt(root){
 const lawn=root.children.find(o=>o.userData.source==='garden'&&o.userData.surface==='lawn')
 if(grids.has(lawn.geometry))return grids.get(lawn.geometry)
 const P=lawn.geometry.attributes.position,N=spokes,d=TAU/N
 const sine=Math.sin(d/2)
 const inv=courses/22.45
 // Merging meshes compacts the fan and UV projection splits the seams.
 // Recover the actual radial bins from XZ. Never depend on vertex order.
 const heights=new Float32Array(N*(6+courses)).fill(NaN)
 for(let k=0;k<P.count;k++){
    const x=P.getX(k),z=P.getZ(k),r=Math.hypot(x,z)
    if(r<10.999||r>33.4507)continue
    const row=5+Math.round((r-11)*inv)
    const j=(Math.round(Math.atan2(x,z)/d)+N)%N
    heights[row*N+j]=P.getY(k)
 }
 if(heights.subarray(5*N).some(isNaN))throw Error("Incomplete meadow")
 const at=(x,z)=>{
    const a=Math.atan2(x,z)+TAU
    const j=Math.floor(a/d),off=a-(j+.5)*d
    const q=Math.sqrt(x*x+z*z)
    if(q>33.44||q<11)return 32
    const r=q*Math.cos(off)/Math.cos(.5*d)
    const t=5+Math.max(0,(r-11)*inv)
    const i=Math.min(4+courses,t|0),f=t-i
    const r0=11+(i-5)/inv,r1=r0+1/inv
    const w=(q*Math.sin(off)/sine+r)*.5
    const k0=i*N+j%N,k1=i*N+(j+1)%N
    const b=heights[k1],c=heights[k0+N]
    if(w<=r0*(1-f)){
       const g=Math.max(0,w/r0)
       return heights[k0]*(1-f-g)+b*g+c*f
    }
    const h=Math.min(f,(w-r0*(1-f))/r1)
    return b*(1-f)+c*(f-h)+heights[k1+N]*h
 }
 grids.set(lawn.geometry,at)
 return at
}
