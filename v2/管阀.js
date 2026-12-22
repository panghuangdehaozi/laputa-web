import * as T from 'three'
import {v,polar,PI,TAU,sin,cos} from './造型.js'

// Paired feed and return lines on the six stone piers of the port. They
// enter the masonry again above the cornice. Their joints face the walk.
export function pipework(W){
 const {group,tint,box,beam,cyl,oval,sweep,lathe}=W
 const delta=TAU/30
 group('valves','临云泊岸 · 回水管、吊箍、导轮与闸阀','moorRail')
 for(let j=-4;j<=3;j++){
    const a=PI+(j+.5)*delta
    const p=(x,y,r)=>polar(r,a,y).add(polar(x,a+PI*.5,0))
    const point=(x,y,r,theta,w)=>p(x+w*sin(theta),y+w*cos(theta),r)
    const slab=(key,x,y,r,w,h,d)=>{tint(key);box(p(x,y,r),w,h,d,a)}
    const link=(id,x,y,r,z,w,t=w,n=14)=>{tint(id);beam(p(x,y,r),p(x,y,z),w,t,n)}
    const ctrl=Math.abs(j+.5)<2
    const location=[1.98,2.516,2.285,2.717,2.143,2.374,2.91,2.427][j+4]
    const die=[6.739,6.067,7.103,6.432,6.727,7.308,6.375,6.169][j+4]
    const s=j%2===0?-1:1
    const flange=(x,y,z,r)=>{
       tint('harbour');cyl(p(x,y,z),r*1.351,r*1.351,.114,16)
       for(let dy of [-.043,.043]){
          tint('oldGold');cyl(p(x,y+dy,z),r*1.48,r*1.48,.029,16)
       }
       for(let k=0;k<6;k++){
          const t=k*PI/3
          tint('ropeIron')
          const pt=p(x+sin(t)*1.271*r,y,z+cos(t)*1.271*r)
          cyl(pt,.012,.012,.15,6)
          tint('oldGold')
          cyl(pt.clone().add(v(0,.073,0)),.017,.017,.017,6)
       }
    }
    for(let side of [-1,1]){
       const x=side*.143
       const r=s===side?.087:.058
       const Z=31.747+(s===side?.023:-.024)
       const low=side===s?1.715:1.589,high=die+(side===s?.063:-.523)
       const K=side===s?'moorRail':'pipe'
       tint(K)
       beam(p(x,low+.127,Z),p(x,high-.161,Z),r,r,15)
       for(let [h,k] of [[low,1],[high,-1]]){
          const line=[p(x,h,31.312),p(x,h,31.548),p(x,h+.012*k,Z-.083),p(x,h+.059*k,Z-.023),p(x,h+.122*k,Z),p(x,h+.199*k,Z)]
          sweep(line,line.map(()=>r),14,14)
          link('harbour',x,h,31.463,31.607,r*1.582,r*1.577)
          link('oldGold',x,h,31.564,31.618,r*1.387)
       }
       flange(x,high-.391,Z,r)
       flange(x,side===s?location+.51:location+.229,Z,r)
       if(s===side&&ctrl)flange(x,4.156,Z,r)
    }
    for(let y of [1.914,3.72+(j%3)*.134,die-.872]){
       const top=y>4.
       slab('harbour',0,y,31.591,.613,.206,.143)
       slab('ropeIron',0,y,31.821,.59,.061,.036)
       for(let side of [-1,1]){
          link('harbour',.255*side,y,31.481,31.859,.041,.037)
          link('oldGold',.255*side,y,31.836,31.87,.031,.026,6)
          if(top){
             tint('ropeIron');beam(p(.256*side,y,31.826),p(.256*side,y-.216,31.472),.028,.039,7)
          }
       }
    }
    // Handwheel, spindle, six fluted lobes and an offset counterweight.
    const x=s*.141,y=location
    const R=(ctrl?.192:.13)*(j%2===0?.93:1.059)
    link('harbour',x,y,31.563,31.886,.137,.093)
    link('oldGold',x,y,31.866,31.911,.101,.093)
    link('ropeIron',x,y,31.873,32.018,.033)
    link('oldGold',x,y,31.989,32.054,.065,.048)
    link('harbour',x,y,32.042,32.066,.041,.041,6)
    const count=ctrl?6:4,phase=(j+4)*.701
    for(let i=0;i<32;i++){
       const pointAt=n=>point(x,y,32.012,n*TAU/32+phase,R*(1.+.029*sin(count*n*TAU/32)))
       tint('valve')
       beam(pointAt(i),pointAt(i+1),.018,.018,6)
    }
    for(let i=0;i<count;i++){
       const t=TAU*i/count+phase
       tint('valve')
       const end=point(x,y,32.012,t,R)
       beam(point(x,y,32.009,t-.412,.022),end,.018,.011,6)
       tint('oldGold')
       oval(end,.021,.021,.021,0,0)
    }
    if(ctrl||j===-3){
       const q=-s*.106,Y=location+.741
       // A stepped brass case, enamel sweep and a separate spindle. The
       // scale sits inside a proud rim so it reads from the gangway too.
       link('harbour',q,Y,31.583,31.854,.148,.174,24)
       link('oldGold',q,Y,31.838,31.875,.177,.177,40)
       link('bronze',q,Y,31.872,31.893,.179,.164,40)
       link('ropeIron',q,Y,31.891,31.895,.149,.149,40)
       link('dial',q,Y,31.894,31.897,.139,.139,40)
       const stroke=(id,t,b,lo,hi,w,d=31.9)=>{
          tint(id)
          beam(point(q,Y,d,t,lo),point(q,Y,d,b,hi),w,w,5)
       }
       for(let z=-12;z<=12;z++){
          const t=z*.1905,major=z%4===0
          stroke('harbour',t,t,major?.088:z%2?.109:.099,.12,major?.0047:.0025)
          if(z<12)stroke(z>=7?'valve':z< -8?'patina':'bronze',t,t+.191,.128,.128,.004)
          if(major)stroke('ropeIron',t,t,.073,.076,.0041)
       }
       for(let i=0;i<4;i++){
          const theta=(i+.5)*PI*.5
          link('oldGold',q+.156*sin(theta),Y+.156*cos(theta),31.892,31.899,.008,.006,8)
       }
       const dir=.397+1.16*sin(j+1.)
       tint('valve')
       beam(point(q,Y,31.908,dir-PI,.039),point(q,Y,31.908,dir,.109),.01,.0025,6)
       link('harbour',q,Y,31.896,31.915,.017,.014,16)
       link('oldGold',q,Y,31.914,31.919,.009,.008,8)
    }
    // A smaller relief line leaves the principal return at different
    // levels, bending into a brass stop in the nearest engaged column.
    if(j%3!==0){
       let h=die-1.32
       let path=[p(.127*s,h,31.773),p(.291*s,h,31.763),p(.404*s,h+.093,31.732),p(.535*s,h+.116,31.713),p(.627*s,h+.116,31.632),p(.627*s,h+.116,31.362)]
       tint('pipe');sweep(path,path.map(()=>.034),10,15)
       link('harbour',.627*s,h+.116,31.328,31.446,.092,.091)
       link('oldGold',.627*s,h+.116,31.429,31.491,.071,.061)
    }
 }
}
