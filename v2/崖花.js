import {polar,rng,sin,cos,TAU,PI,D,min,max,lerp} from './造型.js'
// Rain has carried soil over the high dressed-stone cornice. The turf curls
// underneath itself, and at the ends of each tongue disappears under the
// upper meadow. The same triangles support the flowers, fern and rootlets.
const banks=[
 [-74.8,-70.9],[-63.15,-60.99],[-51,-42.6],[-32.4,-21.59],
 [14.1,23.26],[32.3,44.56],[53.7,65.62],[73.14,79.84],
 [94.65,104.76],[117.5,129.13],[140.35,149.51],[158.31,170.76],
 [-174.7,-167.73],[-156.17,-146.55],[-131.52,-125.34],[-113.24,-104.43]
]
const owner='capMeadow'
const crest=u=>u<0?0:u>1?1:u*u*(3-2*u)
const patch=(start,end,seed)=>{
   const n=Math.ceil((end-start)*6.4),rows=[],R=rng(seed)
   const side=R(0,TAU),wild=R(0,TAU)
   for(let i=0;i<=n;i++){
      const a=lerp(start,end,i/n)*D,k=a*34
      const u=crest(min(i/(5+2*cos(side)),(n-i)/(7+2*sin(wild))))
      const lobe=u*(.409+.293*sin(1.28*k+wild)+.223*cos(3.52*k+side)+.077*sin(9.17*k+wild))
      const scallop=.129*cos(3.12*k+side)+.067*sin(6.1*k+wild)+.027*cos(15.53*k+side)+R(-.031,.031)
      const reach=lerp(33.26,34.42+.14*lobe+scallop,u)
      const crestY=31.841+u*(.205+.112*lobe+.1*scallop)
      const roll=.155+.099*sin(k*2.8+side)+.051*cos(k*9.5+wild)
      const startY=31.976
      const points=[[32.501+.067*sin(2.23*k+side),startY],[32.941+.087*sin(2.23*k+side),min(32.012+.029*lobe,crestY-.057*u)],
         [33.076+.159*u,crestY+.014*u+R(-.009,.009)],[33.043+.375*u,crestY+.069*u],
         [reach-.442*u-.111,crestY+(.084+.063*roll)*u],
         [reach-.268*u-.069,crestY+(.018+.122*roll)*u],
         [reach-.092*u-.036,crestY-.044*u],
         [reach-.006,crestY-(.172+.11*roll)*u],
         [reach+.034*scallop,crestY-(.328+.28*roll)*u],
         [reach-.05*u,crestY-(.463+.56*roll)*u],
         [lerp(33.248,34.048,u),crestY-(.56+.68*roll)*u],
         [lerp(33.17,33.638,u),31.362]]
      rows.push(points.map(([r,y])=>polar(r,a,y)))
   }
   return rows
}
export function highTurf(W){
   W.group(owner,'崖上的花原','lawn')
   for(const [i,[a,b]] of banks.entries())W.put(W.skin(patch(a,b,106581+i),false,false))
}
function sample(rows,x,y){
   const i=x|0,j=y|0,d=x-i,e=y-j
   const a=rows[i][j],b=rows[i][j+1],c=rows[i+1][j],h=rows[i+1][j+1]
   return d+e<1?a.clone().multiplyScalar(1-d-e).addScaledVector(b,e).addScaledVector(c,d):
     h.clone().multiplyScalar(d+e-1).addScaledVector(c,1-e).addScaledVector(b,1-d)
}
export function cliffGardens(S){
   const R=rng(6743761)
   for(const [i,[a,b]] of banks.entries()){
      const rows=patch(a,b,106581+i),n=rows.length-1
      const T=(x,r)=>sample(rows,max(.01,min(n-.01,x)),r)
      // Flowers occur in drifts with gaps and satellite clumps.
      for(let k=0;k<(b-a)*(i===8||i===4?5.73:3.182);k++){
          const x=R(5.4,n-7.1) + .07*cos(k),d=R(2.16,6.07),h=R(.052,.14),turn=R(0,TAU)
          const shade=R()
          const hue=shade<.55?0xfffbea:shade<.71?0xffcf4e:shade<.83?0xffe9c3:shade<.932?0xa6affd:0xff97a2
          for(let l=0;l<R(3,8);l++){
             const ang=turn+l*2.39,r=.43*Math.sqrt(l)
             const base=T(x+r*1.74*sin(ang),max(1.712,min(6.29,d+.68*r*cos(ang))))
             if(base.y<32.007)continue
             const length=h*R(.57,1.24)
             const top=base.clone().add(polar(length*.276,ang,length))
             const mid=base.clone().lerp(top,.534).add(polar(length*.078,ang+.84,0))
             base.y-=.005
             S.tendril(owner,[base,mid,top],R(.0015,.0028))
             S.bloom(top,ang,R(.014,.037),R()<.088?0xfffbea:hue,owner)
             for(let j=0;j<3;j++)S.blade(owner,base,ang+j*2.19,R(.0023,.0087),R(.38,.78)*length,length*.39,j?0x87b349:0x557d39)
          }
      }
      for(let k=0;k<n*4.57;k++){
         const x=R(3,n-4),edge=R()<.622,y=edge?R(5.42,8.29):R(1.79,5.68)
         const p=T(x,y),f=R(.036,.105),az=Math.atan2(p.x,p.z)
         const tone=R()<.27?0x627e28:R()<.61?0x99b63e:0x7da847
         p.y-=.006
         for(let l=0;l<3;l++){
            const L=f*R(.69,1.2)
            S.blade(owner,p,edge?az+R(-1.1,1.1):R(0,TAU),R(.0026,.0071),L,L*R(.25,1.31),tone)
         }
      }
      // Clinging rootlets and rolled fern tips below the lip.
      for(let k=0;k<n*.389;k++){
         const x=R(6.17,n-7.41),p=T(x,8.25),az=Math.atan2(p.x,p.z),l=R(.214,.902)
         if(Math.hypot(p.x,p.z)<34.31)continue
         const mid=p.clone().add(polar(.035,az,-.36*l)),side=polar(1,az+PI/2,0)
         const tip=p.clone().addScaledVector(side,R(-.13,.13)).add(polar(-.086,az,-l))
         const stem=[p,mid,tip]
         S.tendril(owner,stem,R(.006,.014))
         const m=R(4,9)|0
         for(let j=0;j<m;j++){
            const t=j/m,v=t<.36?p.clone().lerp(mid,t/.36):mid.clone().lerp(tip,(t-.36)/.64)
            S.ivy(owner,v,az,R(.46,1.35)*(j%2?1:-1),.035*(1-.39*t),.075*(1-.41*t),j%3?0x4a7932:0x91a944,R(.78,1.18))
         }
         if(k%2===0)S.frond(owner,p,polar(1,az,-.27),R(.18,.34),az+R(-1.2,1.2),R(.66,1.08),0x749a3c)
      }
   }
}
