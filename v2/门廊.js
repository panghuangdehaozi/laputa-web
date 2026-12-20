import {v,polar,rng,D,PI,TAU,cos,sin,lerp} from './造型.js'
import {sill} from './预留.js'

// Everything here belongs to the thickness of the wall and its existing
// stone threshold. No floor, room or mass is added to the hollow centre.
export const gates=[-3,5].map((n,i)=>[33.05,(n+.5)*TAU/17+.104,sill.upper,i])
   .concat([-6,3].map((n,i)=>[40.32,(n+.5)*20*D-.032,sill.middle,i+2]))
export function jambs(W){
 const {tint,group,box,beam,cyl,lathe,put}=W
 const rand=rng(6123749)
 for(const [r,A,y,i] of gates){
   const west=i%2===0,high=i<2
   group('portico'+i,['西廊 · 双灯门','东廊 · 日轮门','西街 · 星盘门','东街 · 长风门'][i],'slab')
   const B=high?1.334:1.866,back=high?-1.89:-2.21
   const p=(x,h,z)=>polar(r+z,A,y+h).add(polar(x,A+PI*.5,0))
   const stone=(m,x,h,z,w,t,d)=>{tint(m);box(p(x,h,z),w,t,d,A)}
   const line=(m,x,h,z,u,k,d,a,b=a,n=7)=>{tint(m);beam(p(x,h,z),p(u,k,d),a,b,n)}
   const glass=high?'honeyGlass':'deckLamp'
   const gold=west?'oldGold':'bronze'
   function light(x,z,base,s=1){
      const center=p(x,base,z)
      function profile(material,data){
        tint(material)
        lathe(center,data.map(([r,y])=>[s*r,s*y]),8)
      }
      profile('harbour',[[0,0],[.044,0],[.051,.013],[.026,.026],[.036,.032]])
      profile(gold,[[.036,.026],[.041,.037],[.03,.041],[.039,.047]])
      profile(glass,[[.029,.04],[.041,.095],[.04,.128],[.029,.147],[0,.15]])
      for(let j=0;j<8;j++){
         const a=j*PI*.25
         const t=(b,k)=>center.clone().add(polar(b*s,a,k*s))
         tint('harbour')
         beam(t(.029,.037),t(.042,.095),.0028*s,.0023*s,5)
         beam(t(.042,.095),t(.042,.133),.0023*s,.0029*s,5)
      }
      profile(gold,[[.041,.119],[.044,.12],[.044,.124],[.041,.126]])
      profile('patina',[[.037,.13],[.058,.136],[.059,.141],[.021,.155],[.012,.173],[0,.174]])
      profile(gold,[[0,.163],[.013,.173],[0,.19]])
   }
   // Broad pitched stones run to the original seam without hiding the
   // survey point. Beyond it two iron runners mark the old sliding leaves.
   const start=high?1.16:1.146
   for(const [from,to] of [[start,.045],[-.045,-1.104]]){
     const N=high?6:5
     for(let n=0;n<N;n++){
        const t=from+(to-from)*(n+.5)/N
        const width=B-.33,parts=high?7+n%2:8+n%2
        for(let j=0;j<parts;j++){
           const q=(2*(j+.5)/parts-1)*width
           const mat=Math.abs(q)>.73*width?'dockSlate':n>3?'vault':rand()<.434?'lane':'oldPaving'
           stone(mat,q,-.015+rand(-.0004,.0004),t,2*width/parts-.002,.039,(from-to)/N-.003)
        }
        for(let sign of [-1,1]){
           stone('harbour',sign*(width-.098),.00436,t,.017,.0023,(from-to)/N-.004)
           if(n%3===0)stone(gold,sign*(width-.071),.00473,t,.023,.0024,.013)
        }
     }
   }
   for(let z of [-1.15,-1.198,-.041,.04,start+.022,start+.058]){
      stone(z<0?'harbour':gold,0,-.005,z,2*B-.17,.019,.019)
   }
   for(let sign of [-1,1]){
      for(let k=0;k<3;k++){
         const a=sign,z=[.921,.207,-.841][k]
         const x=(B-(k===1?.081:.148))*a
         const radius=k===1?.127:.173
         const H=high?2.284:3.68
         stone('vault',x,.049,z,radius*1.91,.157,radius*2.08)
         stone('paver',x,.142,z,radius*1.78,.039,radius*1.95)
         tint('flint')
         const base=p(x,.154,z)
         lathe(base,[[radius*.88,0],[radius*.87,.052],[radius*.69,.08],[radius*.62,.15],[radius*.54,H-.237],[radius*.62,H-.174],[radius*.83,H-.136],[radius*.89,H-.094],[0,H-.094]],16)
         for(let a of [.047,.134,H-.234,H-.126]){
           tint(a<.06||a>H-.168?'patina':gold)
           const size=a>.08&&a<H-.135?.717:.916
           lathe(base,[[.56*radius,a],[size*radius,a+.001],[(size+.024)*radius,a+.013],[size*radius,a+.021],[.55*radius,a+.023]],16)
         }
         // Exposed ribs on the warm side of the shaft.
         for(let m of [-2,-1,0,1,2]){
            const t=A+Math.PI*.5*(m*.37-sign)
            const q=d=>base.clone().add(polar(radius*(.591-.058*d),t,.168+d*(H-.442)))
            tint('vault')
            beam(q(0),q(1),.0071,.0052,5)
         }
         stone('oldPaving',x,H+.094,z,radius*1.931,.103,radius*2.131)
         if(k===1)continue
         const post=x-a*.181
         const level=k===0?.28:.371
         stone('harbour',x-a*.112,level,z,.257,.028,.113)
         line('harbour',x-a*.157,level-.159,z,x-a*.206,level,z,.017,.013)
         light(post,z,level+.012,k===0?.933:.816)
         for(let m=0;m<3;m++){
             const t=z+.066*(m-1)
             line(gold,x-.068*a,.247,t,x-.069*a,.296,t,.009,.007)
         }
      }
      // Open bands of scales and punched bronze along the jambs.
      const xx=(B-.104)*sign
      for(let z of [-.482,.566]){
        const H=high?1.744:2.452
        const b=z<0?.545:.361
        stone('harbour',xx,H*.5+.158,z,.046,H,b)
        for(let j=0;j<5;j++){
           const t=z+b*(j-2)*.178
           const u=.578*H+.036*(j-2)**2
           stone(j%2?'patina':'moorRail',xx-.026*sign,.58*H+.11,t,.021,u,.019)
           tint(gold)
           const node=p(xx-.052*sign,.58*H+.11+u*.48,t)
           cyl(node,.017,.015,.043,7)
        }
        stone('patina',xx-.033*sign,.34,z,.078,.105,b+.036)
      }
   }
   // Small jewels suspended from a cross rib. They clear the aperture at
   // its full working height. The lights stop short of the darker back edge.
   const spring=high?2.349:3.768,span=high?1.202:1.748
   for(let [n,z] of [1.014,-.898].entries()){
      for(let j=0;j<25;j++){
         const pt=(u,r)=>p((span+r)*cos(u),spring+(span*.981+r)*sin(u),z)
         const a=PI*(j+.013)/25,b=PI*(j+.987)/25
         const size=j===12?.104:.078
         tint(j%4?'slab':'vault')
         beam(pt(a,0),pt(b,0),size,size,8)
         tint(n?'patina':gold)
         beam(pt(a,-.086),pt(b,-.086),.011,.012,6)
      }
      const end=spring+span*.981-.094
      const y0=end-(n?.417:.572)
      line('patina',0,end,z,0,y0,z,.013)
      light(0,z,y0-.201,1.217)
   }
   // A safety railing follows the existing drop beyond the reserved
   // aperture. This separate mesh can be removed when the floor is extended.
   group('ledge'+i,'环廊 · 门后临空石栏 '+(i+1),'vault')
   const x=high?1.277:1.804
   const base=high?-.034:-.002
   const rail=(x0,z0,x1,z1,n)=>{
      const pt=(t,h)=>p(lerp(x0,x1,t),h+base,lerp(z0,z1,t))
      const Y=(x,z)=>A+Math.atan2(-z,x)
      const length=Math.hypot(z1-z0,x1-x0),angle=Y(x1-x0,z1-z0)
      for(let j=0;j<n;j++){
          const k=(j+.5)/n
          tint('vault');box(pt(k,.016),length/n-.003,.068,.091,angle)
          tint('patina')
          for(let h of [.055,.109])beam(pt(j/n,h),pt((j+1)/n,h),.006,.006,6)
          tint(gold)
          beam(pt(j/n,.157),pt((j+1)/n,.157),.012,.012,8)
          for(let u of [.31,.69]){
             const f=(j+u)/n
             tint('harbour');beam(pt(f,.046),pt(f,.153),.0047,.0042,6)
             tint('oldGold');beam(pt(f,.084),pt(f,.091),.01,.009,6)
          }
      }
      for(let m=0;m<=n;m++){
         const j=m/n,post=pt(j,0)
         tint('oldPaving')
         lathe(post,[[.041,-.03],[.042,.069],[.027,.081],[.026,.136],[.038,.146],[.04,.166],[0,.166]],8)
         if(m%4===(west?1:2)&&m<n)light(lerp(x0,x1,j),lerp(z0,z1,j),base+.166,.761)
      }
   }
   rail(-x,back,x,back,high?10:14)
   for(let a of [-1,1])rail(x*a,back+.052,x*a,-1.083,4)
 }
}
