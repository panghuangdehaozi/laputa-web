import {Vector3} from 'three'
import {sill,smooth} from './水系.js'
import {family} from './池畔.js'

const {min,max,sin,cos,exp,sqrt}=Math
export const joints=10
// The outside pair hang over the edge. In repose, their tips curl away
// from the litter. The middle ones tuck beside the next animal.
const curl=[.324,-.286,-.153,-.294,.351,-.322]
const vec=()=>new Vector3()
function radius(k,size){
 const u=k/joints
 return size*(.187-.031*u-.057*u*u)*(k===joints?.45:k===joints-1?.94:1)
}

// Keep a soft clearance from the other animal. Solve along the contact
// normal rather than flicking a tail immediately to the opposite side.
function repel(a,b,r){
 const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z,q=x*x+y*y+z*z
 if(q>=r*r||q<1e-13)return
 const f=(r/sqrt(q)-1)*.84
 a.x+=f*x;a.y+=f*y;a.z+=f*z
}

export function tails(){
 const group=family.map(()=>({
    line:Array.from({length:joints+1},vec),
    target:Array.from({length:joints+1},vec),
    back:vec(),front:vec(),centre:vec()
 }))
 const bones=group.flatMap(g=>g.line)
 let last
 const v=vec(),axis=vec()
 function update(t,list){
    if(last===t)return
    const dt=t-last
    last=t
    const reset=!(dt>0&&dt<=.16)
    for(const [i,b] of list.entries()){
       const rig=group[i],l=b.size,s=sin(b.heading),c=cos(b.heading)
       const h=sin(b.pitch),a=cos(b.pitch)
       const root=rig.centre.set(b.x,b.y,b.z)
       function along(p,z,y){
          const d=(z*a+y*h)*l
          p.set(root.x-s*d,root.y+(y*a-z*h)*l,root.z+c*d)
       }
       along(rig.back,.218,.013)
       along(rig.front,-.224,-.024)
       const anchor=rig.line[0]
       const curve=curl[i]*(1-b.run)
       along(anchor,.281*b.stretch,-.049)
       // A slower response toward the tip lets the rump turn first.
       // Continue the curve around the lip only for the exposed rings.
       // Integrate along the length, so curling the last few rings back
       // toward the flank doesn't stretch the tip into a straight rod.
       let side=0,reach=0
       for(let k=1;k<=joints;k++){
          const u=k/joints,r=u*u,p=rig.target[k],v=(k-.5)/joints
          const yaw=1.76*b.sway*v+curve*(5.12*v*v-.318)
          side+=l*.874*sin(yaw)/joints
          reach+=l*.874*cos(yaw)/joints
          p.x=anchor.x+c*side-s*reach
          p.z=anchor.z+s*side+c*reach
          const drape=smooth(((sill.z-p.z)/l-.048)/.787)
          p.x+=s*.179*drape*l
          p.z-=c*.179*drape*l
          const floor=sill.y+l*(.174-.023*u-.051*r)
          const up=max(0,anchor.y-floor)*(1-smooth(u/.588))
          p.y=floor+up+l*(r*b.flick+.016*sin(6.247*u)-.543*drape)
          if(reset)rig.line[k].copy(p)
          else rig.line[k].lerp(p,1-exp(-dt*52/(1+3.96*u)))
       }
    }
    // Enforce length, flexion, neighbour and stone constraints on the
    // short centrelines only. Each rounded cross-section lives on the GPU.
    for(let pass=0;pass<4;pass++)for(let i=0;i<group.length;i++){
       const {line}=group[i],b=list[i],link=b.size*.874/joints
       for(let k=1;k<=joints;k++){
          const p=line[k],base=line[k-1],r=radius(k,b.size)
          if(k<joints){
             v.addVectors(base,line[k+1]).multiplyScalar(.5)
             p.lerp(v,.41)
          }
          v.subVectors(p,base)
          const d=v.length()
          if(d>.00001)p.addScaledVector(v,.822*(link/d-1))
          for(let j=max(0,i-2);j<=min(i+2,list.length-1);j++)if(j!==i){
             const {back,centre,front,line:other}=group[j],s=list[j].size
             if(centre.distanceToSquared(p)>.0196)continue
             repel(p,front,r+.29*s)
             repel(p,centre,r+.335*s*family[j].breadth)
             repel(p,back,r+.304*s)
             for(let g=2;g<=joints;g++)repel(p,other[g],r+radius(g,s))
          }
          const over=min(0,p.z-sill.z-.0018)
          if(over>-r)p.y=max(p.y,sill.y+.886*sqrt(max(0,r*r-over*over)))
          // During a tight turn a neighbour can squeeze two rings into
          // the same spot. Spread that bend over the remaining joints.
          v.subVectors(p,base)
          if(k>1){
             axis.subVectors(base,line[k-2]).normalize()
             const bend=max(0,.683*link-v.dot(axis))
             if(bend>0)v.addScaledVector(axis,.334*bend)
          }
          v.clampLength(.612*link,1.114*link)
          p.addVectors(base,v)
       }
    }
 }
 return {bones,update}
}
