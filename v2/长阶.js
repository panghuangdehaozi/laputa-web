import * as T from 'three'
import {rng,polar,PI,sin,cos} from './造型.js'

// Real stair courses. Smooth sunken centres in the foot traffic lanes;
// the wet, discoloured edge joints collect tiny cushions of wall rue.
export const ferns=[]
export function flights(W,r,lo,da,y,Rise,w,count,risers,run,L,pos){
 const {beam,lathe,box,put,tint}=W
 const R=rng(y<16?41584:275145)
 if(y<16)ferns.length=0
 for(let j=0;j<count;j++){
    const a=lo+da*j,p=(u,h,t)=>pos(j,u,h,t)
    const going=run/risers,height=Rise/risers
    const slab=(u,h,t0,t1,depth,grade)=>{
       const bottom=h-.022-height*.61
       const rim=R(.00136,.00278),round=R(.0012,.00251)
       const mid=(t0+t1)*.5
       const scuff=(1.-Math.min(1,Math.abs(mid)/(.445*w)))**2
       const sag=.00136*scuff*R(.268,1.02)
       const pivot=(t,z,b)=>p(u+z,h+b,t)
       // Profile in the plane of motion. The lip is slightly rounded into
       // the face of each riser. At a landing only the first lip is exposed.
       const points=[
          [0,bottom-h],[0,-rim*1.1],[round*.454,-rim*.367],[round*1.43,-sag],
          [depth,-sag*.287],[depth,bottom-h]
       ]
       const edge=t=>points.map(([q,b])=>pivot(t,q,b))
       const A=edge(t0),B=edge(t1),xyz=[],indices=[]
       const face=ps=>{
          const k=xyz.length/3
          for(const q of ps)xyz.push(...q.toArray())
          for(let i=2;i<ps.length;i++)indices.push(k,k+i-1,k+i)
       }
       // Hard normals around the nosing preserve its narrow glint.
       for(let i=1;i<points.length;i++)face([A[i-1],B[i-1],B[i],A[i]])
       face(A);face(B.reverse())
       const g=W.raw(xyz,indices)
       const grain=[],dx=R(0,1),dz=R(0,1)
       for(let i=0;i<xyz.length;i+=3){
          const x=xyz[i],y=xyz[i+1],z=xyz[i+2]
          grain.push(dx+2.833*(x*sin(a)+z*cos(a)),dz+2.451*(y+x*cos(a)-z*sin(a)))
       }
       g.setAttribute('grainMap',new T.Float32BufferAttribute(grain,2))
       const faded=grade===2?R()<.61:grade===1?R()<.294:R()<.116
       tint(faded?'oldPaving':R()<.627?'paver':'lane')
       put(g)
       if(grade===2&&R()<.378){
          const outer=mid>0?1:-1
          const stem=p(u+.002,h-.0007,outer*R(.259,.386)*w)
          ferns.push([stem,a,outer])
       }
    }
    // A continuous underside takes the load between the piers.
    const plate=(d,h)=>[p(d,h-.167,-.477*w),p(d,h-.025,-.477*w),p(d,h-.025,.477*w),p(d,h-.167,.477*w)]
    tint('oldPaving')
    put(W.skin([plate(0,0),plate(run,Rise),plate(L,Rise)]))
    for(let k=0;k<=risers;k++){
       const landing=k===risers
       const u=k*going,h=height*Math.min(risers,k+1)
       const N=landing?5:R()<.56?6:5
       const f=landing?L-run:going
       // The stones bed into a continuous mortar course. A toe over a
       // joint must meet this course, not the sloping masonry beneath it.
       const bed=[]
       for(let z of [-w*.5+.004,w*.5-.004]){
          bed.push(...p(u-.00031,h-.025,z).toArray(),...p(u-.00031,h-.00218,z).toArray(),
                   ...p(u+f+.00013,h-.00218,z).toArray())
       }
       tint('oldPaving')
       put(W.raw(bed,[0,3,4,0,4,1,1,4,5,1,5,2]))
       let prev=-w*.5
       for(let s=0;s<N;s++){
          const edge=s===N-1?w*.5:-w*.5+w*(s+R(.785,1.183))/N
          const gap=.000693
          slab(u+.00019,h+R(-.00032,.00034),prev+gap,edge-gap,f-.00041,s===0||s===N-1?2:landing?1:0)
          prev=edge
       }
    }
    for(let s of [-1,1]){
       const t=s*(w*.5-.047)
       const rail=(d,q,z=0)=>p(d,q+Rise*Math.min(d/run,1),t+s*z)
       // Parallel mouldings along the slope and the level resting space.
       const profile=(u0,u1,outline,mat)=>{
          const U=[u0,u1],vertices=[],idx=[]
          tint(mat)
          for(let i=1;i<outline.length;i++){
             const row=(d,k)=>rail(d,outline[k][1],outline[k][0])
             const A=row(u0,i-1),B=row(u1,i-1),C=row(u1,i),D=row(u0,i)
             const k=vertices.length/3
             const quad=s>0?[A,D,C,B]:[A,B,C,D]
             for(let v of quad)vertices.push(...v.toArray())
             idx.push(k,k+1,k+2,k,k+2,k+3)
          }
          for(let u of U){
             const k=vertices.length/3
             let e=outline.slice(0,-1).map(([z,q])=>rail(u,q,z))
             if((u===u1)===(s>0))e=e.reverse()
             for(let q of e)vertices.push(...q.toArray())
             for(let a=2;a<e.length;a++)idx.push(k,k+a-1,k+a)
          }
          put(W.raw(vertices,idx))
       }
       const bottom=[[-.052,-.13],[-.052,.017],[-.043,.028],[-.043,.045],[-.052,.05],[-.052,.057],[-.045,.061],[.048,.061],[.055,.056],[.055,.046],[.041,.041],[.041,.01],[.055,.0],[.055,-.13],[-.052,-.13]]
       const cap=[[-.031,.143],[-.037,.149],[-.037,.156],[-.027,.162],[.027,.162],[.037,.156],[.037,.148],[.034,.143],[-.031,.143]]
       const segments=3+Number(w>.895)
       for(let k=0;k<=segments;k++){
          const x=Math.min(k/segments,1)*run,xx=k===segments?L:run*(k+1)/segments
          profile(x+.0006,xx-.0006,bottom,R()<.36?'paver':'oldPaving')
          profile(x+.00072,xx-.00069,cap,R()<.64?'paver':'lane')
          tint('patina')
          beam(rail(x,.121,-.041),rail(xx,.121,-.041),.0064,.0064,8)
          const node=rail(x,0)
          const A=a+x/r
          if(!k||k===segments){
             tint('oldPaving')
             box(rail(x,.105),.071,.125,.076,A)
             tint('paver')
             for(let [h,w,d] of [[.067,.081,.018],[.144,.08,.014],[.169,.092,.018]])
                 box(rail(x,h),w,d,w,A)
             tint('patina')
             box(rail(x,.171),.094,.004,.094,A)
          }else{
             tint('paver')
             lathe(node,[[.028,.043],[.031,.069],[.019,.073],[.014,.089],[.011,.119],[.016,.127],[.025,.14],[.025,.155]],10)
             tint('bronze')
             lathe(node,[[.019,.081],[.018,.088]],10)
          }
          if(k<segments){
             for(const q of [.31,.68]){
                const t=x+(xx-x)*q
                tint('patina')
                beam(rail(t,.057),rail(t,.145),.003,.003,6)
                tint('bronze')
                lathe(rail(t,.095),[[.004,-.013],[.009,.003],[.004,.011]],6)
             }
          }
          if(k===segments&&j%3===(s===1?1:0)){
             // An enclosed brass light at every third landing.
             const post=rail(x,.177)
             tint('bronze')
             lathe(post,[[.028,0],[.029,.013],[.019,.018],[.026,.022]],8)
             tint('lamp')
             lathe(post,[[.018,.02],[.023,.052],[.014,.071],[0,.073]],8)
             tint('patina')
             for(let q=0;q<8;q++){
                const a=q*PI*.25
                beam(rail(x,.198).add(polar(.021,a,0)),rail(x,.244).add(polar(.024,a,0)),.00195,.00172,5)
             }
             lathe(post,[[.034,.064],[.037,.07],[.009,.089],[.006,.104],[0,.106]],8)
          }
       }
    }
 }
}
