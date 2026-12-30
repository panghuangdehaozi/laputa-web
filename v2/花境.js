import * as T from 'three'
import {colored} from './彩绘.js'
import {v,polar} from './造型.js'
import {soilAt,corbeilles} from './草坡.js'
import {kerb,inGarden} from './庭院.js'

// The first garden's cosmos, daisies, buttercups and flax, rebuilt as
// individually curved meshes. Both glTF and the browser keep their petals.
const {PI:pi,sqrt,sin,cos,floor,max,min,abs}=Math,TAU=pi*2
function rand(seed){return (a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}}
function frame(a){
 const s=sin(a),c=cos(a)
 return (x,y,z)=>[x*c+z*s,y,z*c-x*s]
}
function combine(p,q){return [p[0]+q[0],p[1]+q[1],p[2]+q[2]]}

class Pattern{
 constructor(){this.position=[];this.form=[];this.uv=[];this.f=[]}
 put(pos,part,t,value,fold=0,x=0,y=0){
  this.uv.push(x*.5+.5,y)
  this.position.push(...pos);this.form.push(part,t,value,fold)
  return this.position.length/3-1
 }
 face(a,b,c,d){this.f.push(a,b,c);if(d!=null)this.f.push(a,c,d)}
 // Flower stems keep a rounder silhouette in the nearest planters.
 stem(start,end,lo,hi,steps=4,part=0){
  const sides=this.fine?11:4
  for(let j=0;j<=steps;j++){
   let t=j/steps
   for(let i=0;i<sides;i++){
    let k=this.put(frame(i*TAU/sides)(0,0,lo+(hi-lo)*t),part,start+(end-start)*t,.55+.36*t,i*.18)
    if(j){let h=k+(i===sides-1?1-sides:1);this.face(k-sides,h-sides,h,k)}
   }
  }
 }
 leaf(a,h,len,width,slope,curve,tone){
   // Cosmos have distinctively feathery, divided leaves. The lateral leaflets grow
   // from points on the actual midrib. Daisies have a wider blade and
   // a shallow irregular tooth. Use the same positions in the GLB.
   if(this.fine){
      const f=frame(a),phase=a+.63*sin(14.08*h)
      const cosmos=this.type===0,flax=this.type===3
      const height=t=>len*(t*slope+4.*curve*t*(1.-t))+.127*width*sin(pi*t)*sin(phase+5.44*t)
      function centre(t){
          return [len*.099*sin(phase+2.273*t)*t*t,height(t)-.26*width*t*t,t*len]
      }
      const blade=(anchor,sign,length,r,bend,steps,lateral)=>{
          const basis=centre(anchor),c=cos(bend),s=sin(bend)
          const shear=sign*(.071+.12*cos(17.154*anchor+phase))
          const points=(x,t)=>{
             const arc=sin(t*pi)
             const curl=.329*sin(phase+5.8*t)+.193*cos(phase-2.26*t)
             const shape=cosmos?.08+.83*t:flax?.63+.37*t:.279+.881*t
             const serration=cosmos?1.+.082*cos(17.*t+.44*phase):1.+.098*cos(31.*t+1.84*x+phase)
             const taper=Math.pow(max(0,arc),cosmos?.643:flax?.761:.597)
             const ext=r*taper*shape*serration
             const offset=x*ext*(1+.15*sign*x*sin(phase+3.78*t))
             const v=t*length
             const centreLine=lateral?[
                basis[0]+s*v+sign*arc*length*.086,
                basis[1]+length*(t*(.18+.42*slope)+.084*arc)+.17*r*sin(t*pi),
                basis[2]+c*v+v*t*shear
             ]:centre(t)
             const x1=centreLine[0]+offset*c,z=centreLine[2]-offset*s+.178*ext*abs(x)
             const y=centreLine[1]+offset*curl-(.263+.156*sin(phase+3.74*t))*ext*abs(x)
             const value=tone*(lateral?.956:1.)+.181*t+.062*x+.117*(1-abs(x))+.037*sin(phase+t*12.)
             return this.put(f(x1,y,z),1,h,value,x,x,t)
          }
          let prev,base=points(0,0)
          for(let j=1;j<steps;j++){
             const t=j/steps
             const q=[points(-1,t),points(0,t),points(1,t)]
             if(prev){
                this.face(prev[0],q[0],q[1],prev[1])
                this.face(prev[1],q[1],q[2],prev[2])
             }else{
                this.face(base,q[0],q[1]);this.face(base,q[1],q[2])
             }
             prev=q
          }
          const tip=points(0,1)
          this.face(prev[0],tip,prev[1]);this.face(prev[1],tip,prev[2])
      }
      if(cosmos){
         blade(0,1,len,width*.421,0,10,false)
         for(let j=2;j<=7;j++){
            const sign=j%2?1:-1
            const stretch=1.15-.578*j/7+.066*sin(j*2.22+phase)
            blade(j/10,sign,len*.431*stretch,width*.269*stretch,sign*(.581+.173*cos(phase+j)),5,true)
         }
      }else blade(0,1,len,width*(flax?.619:.883),0,12,false)
      return
   }
   const f=frame(a),pt=(x,y,z)=>this.put(f(x*width,len*(y*slope+4.*curve*y*(1.-y))-.34*width*abs(x),z*len),1,h,tone+.22*y+.064*x,x,x,y)
   let c=pt(0,0,0)
   for(let [w,t] of [[.76,.24],[1,.52],[.676,.78]]){
     let l=pt(-w,t,t),m=pt(0,t,t),r=pt(w,t,t)
     if(t===.24){this.face(c,l,m);this.face(c,m,r)}
     else {this.face(l-3,l,m,m-3);this.face(m-3,m,r,r-3)}
   }
   let tip=pt(0,1,1)
   this.face(tip-3,tip,tip-2);this.face(tip-2,tip,tip-1)
 }
 // Spherical receptacles for pollen and the seed head. Each vertex carries
 // its own watercolour value and percentage of gold, separate from lighting.
 ball(center,width,height,n,part,t,tone){
    const b=this.put(combine(center,[0,-height*.58,0]),part,t,tone*.59)
    for(let j=0;j<2;j++)for(let i=0;i<n;i++){
       let a=i*TAU/n,k=this.put(combine(center,frame(a)(0,height*(j?.65:-.05),width*(j?.73:1))),part,t,tone*(j?1:.82)+.07*cos(a*4),j)
       let h=k+(i===n-1?1-n:1)
       if(j===0)this.face(b,k,h);else this.face(k-n,k,h,h-n)
    }
    const peak=this.put(combine(center,[0,height,0]),part,t,tone*1.09,1)
    for(let i=0;i<n;i++)this.face(peak,peak-n+i,peak-n+(i+1)%n)
 }
 finish(){
    this.pos=new T.Float32BufferAttribute(this.position,3)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',this.pos);geo.setIndex(this.f);geo.computeVertexNormals()
    this.normals=geo.attributes.normal.array
    this.attr=new T.Float32BufferAttribute(this.form,4)
    this.texCoords=new T.Float32BufferAttribute(this.uv,2)
    this.index=new T.Uint16BufferAttribute(this.f,1)
    this.lite=this.lite??this.f.length
    this.mid=this.mid??this.f.length
    return this
 }
}
// Scalloped cosmos, narrow daisies, buttercups and five-fold flax.
function inflorescence(kind,fine=false){
 const g=new Pattern(),u=rand(87431+kind)
 g.type=kind;g.fine=fine;g.rays=[]
 const [petals,width,lift,center]=[[8,.327,.174,.224],[12,.162,.127,.266],[5,.457,.43,.216],[5,.481,.184,.156]][kind]
 g.stem(0.,1.,.0081,.0049,fine?15:5)
 for(let i=0;i<petals;i++){
   let a=TAU*(i+.12)/petals+u(-.036,.036),w=width*u(.86,1.064),size=u(.927,1.09)
   let rise=lift+u(-.13,.14),h=u(.02,.144),crimp=u(-.087,.081)
   g.rays.push({first:g.position.length/3,a,s:sin(a),c:cos(a),rise})
   let v=u(.844,1.033)
   let f=frame(a)
   function pt(x,z){
     let y=z*rise+h*z*(z-1)*3.+.096*abs(x)+x*crimp
     let light=v+.096*x+.127*z+.076*sin(2.*a)
     return g.put(f(x*w,y,z*size),2,1,light,z,x,z)
   }
   if(g.fine){
     // Round out the shoulder, shear it to one side and roll the very edge.
     // Rays of the cosmos finish in three soft scallops. The other species
     // have a single apex or a nearly circular outline.
     const cup=u(.051,.129),wave=u(.031,.079),lobe=kind===0?.094:kind===3?.042:.017
     const pinch=u(.56,.93),cnt=kind===1?6:8
     const tipY=x=>{
        const l=1.-Math.pow(abs(x),3.)
        const b=kind===0?.993-.066*x*x-.079*x**6:kind===1?1.05-.264*Math.pow(abs(x),2.45):1.051-.105*x*x-.186*x**6
        return b-lobe*(.462+.538*cos((kind===0?3.7:1.5)*pi*x+crimp))*l
     }
     function dart(x,t){
       const z=.073+(tipY(x)-.073)*t
       const waist=.023+Math.pow(sin(t*2.014),pinch)*(.857+.218*t)
       const side=waist*x+.113*z*sin(a+z)
       const turn=crimp+wave*sin(4.*x+1.32*z+.039*i)
       const y=z*rise-h*z*(1.-z)*3.1+cup*side*side+side*turn*t+wave*max(.0,z-.688)**2*4.
       const rib=.163*(.5+.5*cos(x*13.2+z))*t
       const light=(v+.088*side+.188*z+.093*sin(2.*a)-rib-.083*side*side)*(.817+.23*t)
       return g.put(f(side*w,y,size*z),2,1,light,t,x,t)
     }
     let prev=[dart(0,0)]
     for(let t of [.146,.323,.51,.67,.847,.936,.989,1]){
        const row=[]
        for(let l=0;l<=cnt;l++){
           let idx=dart(2*l/cnt-1,t)
           if(l){
              if(prev.length===1)g.face(prev[0],row[l-1],idx)
              else g.face(prev[l-1],row[l-1],idx,prev[l])
           }
           row.push(idx)
        }
        prev=row
     }
     continue
   }
   let root=pt(0,.063)
   let i1=pt(-.729,.389),i2=pt(.012,.413),i3=pt(.863,.39)
   let j1=pt(-1,.734),j2=pt(.013,.717),j3=pt(1,.735)
   let k1=pt(-.931,.897),k2=pt(.027,.886),k3=pt(.944,.896)
   let tip=pt(0,kind===0?.946:1.038)
   let a1=pt(-.488,kind===0?1.032:.988),a2=pt(.485,kind===0?1.022:.991)
   g.face(root,i1,i2);g.face(root,i2,i3)
   g.face(i1,j1,j2,i2);g.face(i2,j2,j3,i3)
   g.face(j1,k1,k2,j2);g.face(j2,k2,k3,j3)
   g.face(k1,a1,tip,k2);g.face(k2,tip,a2,k3)
 }
 g.ball([0,.031,0],center,.146,fine?21:13,3,1,1)
 for(let i=0;i<4;i++)g.leaf(i*2.4,u(.14,.59),u(.163,.345),u(.033,.078),u(.13,.59),u(.043,.163),u(.46,.816))
 g.lite=g.f.length
 for(let i=0;i<6;i++)g.leaf(i*2.4+.723,.146+i*.106,u(.147,.396)*(1.-.067*i),u(.022,.068)*(1.-.062*i),u(.095,.69),u(.016,.154),u(.41,.752))
 for(let i=0;i<5;i++){
    const f=frame(i*TAU/5)
    const pt=(x,y,z)=>g.put(f(x,y,z),4,1,.54+.26*z)
    g.face(pt(0,-.168,0),pt(-.153,-.09,.186),pt(0,-.063,.329),pt(.153,-.09,.186))
 }
 g.mid=g.f.length
 if(fine){
    // Individual disk florets open outwards. Ripe crowns have a flared
    // ochre rim around a dark centre, closed buds sit lower in the spiral.
    const n=kind===1?56:kind===0?42:31
    for(let k=0;k<n;k++){
       const a=2.39996*k+.117*u(),q=sqrt(k/n)
       const open=q>.439+.129*sin(17.*a)
       const radius=center*u(.096,.157)
       const up=u(.021,.056)+.009*q
       const surf=.167-.072*q*q-.017*q
       const centerPoint=frame(a)(0,surf,center*q*.936)
       const add=(x,y,z,c)=>g.put(combine(centerPoint,frame(a)(x,y,z+y*.429*q)),3,1,c,1)
       const base=add(0,-.031,0,.46)
       const throat=add(0,up*(open?.637:1.216),0,open?.51:1.319)
       const ring=[]
       for(let j=0;j<6;j++){
          const angle=j*TAU/6+.311*k
          const w=radius*(open?1.:.663)
          ring.push(add(w*sin(angle),up*(j%2?1.04:.941),w*cos(angle),u(.897,1.539)))
       }
       for(let j=0;j<6;j++){
          g.face(base,ring[(j+1)%6],ring[j])
          g.face(throat,ring[j],ring[(j+1)%6])
       }
    }
 }else for(let i=0;i<26;i++){
   let f=frame(i*2.4),q=sqrt(i/26)
   let p=f(0,.163-.114*q*q,center*q*.982)
   let b=g.put(p,3,1,1.2,1)
   let y=u(.038,.065)
   let c=g.put(combine(p,f(-.029,y,.039)),3,1,1.41,.89),d=g.put(combine(p,f(.029,y,.036)),3,1,1.57,1)
   let e=g.put(combine(p,f(0,y,-.012)),3,1,1.43,1)
   g.face(c,d,e);g.face(b,c,d);g.face(b,d,e);g.face(b,e,c)
 }
 return g.finish()
}
const tint=[
 [0xff8a82,0xe76475,0xffaaa0,0xf88198,0xfb7474,0xffb9c8],
 [0xfff4cf,0xfffbdf,0xfff8ed,0xfaf7fa],
 [0xffc030,0xffad36,0xffdf53],
 [0x87c2ff,0x858bf3,0x8f90ff,0xb6afff]]
const mixways=[[0,0,0,1,1,2],[1,1,1,2,1,1,3],[2,1,3,3,1,3,3],[0,1,1,2,2,1]]
export {corbeilles}
const schemes=[0,1,2,3].map(k=>inflorescence(k)),close=[0,1,2,3].map(k=>inflorescence(k,true))
export function florets(B,u){
 const p=v(),N=v(),C=new T.Color()
 const pick=list=>list[u(0,list.length)|0]
 return function flower(x,y,z,h,kind,r,angle,tilt,bend,level=0){
    const g=level>=3?close[kind]:schemes[kind],angleS=sin(angle),angleC=cos(angle)
    const E='corolla',start=B.get(E).ps.length/3
    const turns=.188*sin(7.39*x-4.32*z+1.339*angle)
    const petal=pick(tint[kind]),leaf=pick([0x5f9732,0x77a532,0x93b638,0x7f9f33])
    const phi=cos(tilt),psi=sin(tilt)
    const index=level===0?g.lite:level===1?g.mid:g.f.length
    let end=0
    for(let i=0;i<index;i++)end=max(end,g.f[i])
    const spin=u(0,TAU)
    const stage=.5+.5*sin(61.37*x+38.88*z+spin)
    const curl=stage**4
    const bud=curl>.861
    const spread=(bud?.817:.582)*curl+.112*cos(spin)-.086
    const head=1.-.231*curl+.079*cos(3.33*spin)
    const disc=1.-.326*curl+.11*cos(spin-1.608)
    // Stems in the pattern have no height until the plant is placed.
    // Keep the circles perpendicular to the new curve. Transport their
    // normals and keep every leaf base on the very same centre line.
    const nod=g.fine?.041*cos(spin):0,hook=g.fine?.032*sin(spin+angle):0
    const height=1.-.456*bend*bend
    let ray=0,sx=0,cz=1,roll=0,foldCos=1,foldSin=0,asymmetry=0
    for(let i=0;i<=end;i++){
       const part=g.form[i*4],t=g.form[i*4+1],val=g.form[i*4+2],fold=g.form[i*4+3]
       let X=g.position[i*3],Y=g.position[i*3+1],Z=g.position[i*3+2]
       let xu=g.normals[i*3],yu=g.normals[i*3+1],zu=g.normals[i*3+2]
       if(part===2){
          if(ray<g.rays.length&&i===g.rays[ray].first){
             const axis=g.rays[ray++]
             sx=axis.s;cz=axis.c
             const sway=sin(axis.a*2+spin)+.52*cos(ray*2.66-spin)
             const lift=spread+.154*sway-.324*curl*axis.rise
             foldCos=cos(lift)
             foldSin=sin(lift)
             roll=.071*cos(spin+ray*2.9)
             asymmetry=.116*cos(spin+axis.a*3.162)+.051*sway
          }
          const d=X*sx+Z*cz,f=(X*cz-Z*sx)*(1.-.36*curl*fold)
          const y=Y+roll*fold*fold+asymmetry*f
          const reach=d*foldCos-y*foldSin+.018*curl-.111*curl*fold*fold
          const stem=(1+asymmetry*fold)
          X=head*(reach*sx*stem+cz*f)
          Z=head*(reach*cz*stem-sx*f)
          Y=head*(d*foldSin+y*foldCos)*stem
          const m=xu*sx+zu*cz,k=m*(foldCos-1.)-yu*foldSin
          xu+=sx*k;zu+=cz*k;yu=m*foldSin+yu*foldCos
       }else if(part===3){
          X*=disc*head;Z*=disc*head
          Y*=head*(1.-.214*curl+.153*cos(2.*spin))
       }else if(part===4){
          X*=head;Z*=head
          Y+=curl*(X*X+Z*Z)
       }
       const greens=part<1.5
       if(part===0){
          const a=nod*(2*t-3*t*t)
          const b=2*bend*t+hook*(1.-6*t+6*t*t)
          const inv=1./sqrt(a*a+b*b+height*height)
          const dx=a*inv,dy=height*inv,dz=b*inv
          const dot=dx*X+dz*Z,f=dot/(1.+dy)
          const radius=sqrt(X*X+Z*Z)
          X-=dx*f;Y=-dot;Z-=dz*f
          xu=X/radius;yu=Y/radius;zu=Z/radius
       }
       const k=greens?h:r
       const theta=part===1?turns*t:0
       const px=(X*cos(theta)-Z*sin(theta))*k+h*nod*t*t*(1.-t),py=(greens?Y:Y*phi-Z*psi)*k
       const pz=(greens?Z*cos(theta)+X*sin(theta):Z*phi+Y*psi)*k+h*(bend*t*t+hook*t*(1.-t)*(1.-2.*t))
       p.set(x+angleC*px+angleS*pz, y+py+h*t*height, z-angleS*px+angleC*pz)
       const nx=xu*cos(theta)-zu*sin(theta),ny=greens?yu:yu*phi-zu*psi,nz=greens?zu*cos(theta)+xu*sin(theta):zu*phi+yu*psi
       N.set(angleC*nx+angleS*nz,ny,angleC*nz-angleS*nx)
       if(part===1||part===2){
          // Direction of the petal cup or the leaf blade, with a little
          // sky fill. Avoid changing normals abruptly along the fold.
          N.y+=greens?.61:.31
       }else if(part===0)N.y+=.23
       if(part===2){
          C.setHex(petal).multiplyScalar(.748*val+.219*fold+.09)
          const soul=.592*max(0,1.-2.84*fold)
          C.g=C.g*(1-soul)+.43*soul
          C.b*=1-.94*soul
       }else if(part===3)C.setRGB(min(.983,.357+.491*val),.108+.343*val,.009+.013*val)
       else if(part===1){
          C.setHex(leaf).multiplyScalar(.737*val+.221*t)
          C.b+=.014*(1.-t);C.r+=.023*g.uv[2*i+1]
       }else C.setHex(leaf).multiplyScalar(val*.884+.289*t)
       // Encode the fixed attachment height and the longitudinal
       // coordinate separately. A swaying leaf cannot detach at the stem.
       const pin=(part===1||part===2)?-2-2*Math.round(512*t)-g.uv[2*i+1]:t
       B.vert(E,p,N,C.toArray(),[pin,part===2?2.+g.uv[2*i]:part===1?-1.-g.uv[2*i]:0])
    }
    for(let i=0;i<index;i+=3)B.tri(E,start+g.f[i],start+g.f[i+1],start+g.f[i+2])
 }
}

// Lost corners, palm-sized joints and a single course of fluting
// under the rolled edge. Each course begins at a different joint.
function planter(B,X,Z,R,base){
 const u=rand(Math.round((X+Z*1011)*4096))
 const p=(a,r,h)=>polar(R+r,a,base+h,X,Z)
 const tint=(c,w=.81)=>[.863*c,w*c,.557*c]
 const point=v(X,base-.012,Z),count=32
 function masonry(profile,n,offset,cap=false){
    const joins=Array.from({length:n},(_,k)=>TAU*(k+offset+u(-.113,.117))/n)
    for(let i=0;i<n;i++){
       const phase=joins[i],theta=i===n-1?joins[0]+TAU:joins[i+1]
       const a=phase+.0016,b=theta-.0016,h=u(-.0014,.0018)
       const tf=u(.84,1.052),gold=u(.685,.803),corner=u(-.0041,-.0002)
       const damage=u(-.00218,-.0006),bulge=u(-.0016,.0007)
       const ring=[],m=X===9.686||X===7.624?(cap?5:7):cap?2:3
       for(let j=0;j<=m;j++){
          const t=j/m,angle=a+(b-a)*t
          const eroded=(1.-t)**8+(.617+sin(3.17*phase)*.224)*t**7
          const flute=Math.pow(sin(pi*t),1.1)
          const row=profile.map(([r,y,c,f=0],z)=>{
            const e=Math.min(1,Math.max(.0,(y+.02)/.014))
            const slant=1.-.711*t,chip=cap?e*eroded*(.638+.414*sin(z*.67)):0
            const high=cap?y+e*h+damage*chip+.00037*sin(angle*21.8+z):y
            const depth=r+bulge+f*flute+corner*chip+.00048*sin(z*.72+angle*34.)
            return {q:p(angle,depth,high),tone:tint(c*tf*(1-.183*chip-.149*flute*Math.sign(-f)),gold)}
          })
          if(j)for(let k=1;k<row.length;k++){
             let A=ring.at(-1)[k-1],C=row[k],D=row[k-1],F=ring.at(-1)[k]
             B.face('planter',[A.q,F.q,C.q,D.q],[A.tone,F.tone,C.tone,D.tone])
          }
          ring.push(row)
          if(j&&j<m)continue
          for(let k=1;k<row.length;k++){
             const back=q=>p(angle,-.0184,q.y-base)
             const A=row[k-1].q,C=row[k].q
             B.face('planter',[A,C,back(C),back(A)],tint(.568))
          }
       }
       const A=p(phase,-.006,-.015),C=p(theta,-.006,-.015)
       if(cap){
          B.face('loam',[point,A,C],[.092,.055,.024])
          B.face('planter',[p(phase,.003,-.23),p(theta,.003,-.23),C,A],tint(.383))
       }
    }
 }
 masonry([[-.021,-.023,.64],[-.020,-.003,.88],[-.017,.002,.97],[-.01,.005,1.1],
          [.004,.006,1.14],[.012,.003,1.07],[.015,-.002,1.01],[.014,-.008,.97],
          [.011,-.013,.78],[.006,-.015,.72],[.008,-.017,.85],[.009,-.021,.86],[.005,-.024,.59]],count,0,true)
 masonry([[.007,-.024,.671],[.011,-.026,.781],[.011,-.029,.89],[.010,-.031,1.01,-.001],
          [.009,-.037,1.,-.0034],[.011,-.056,.894,-.0039],[.014,-.06,.939,-.0021],[.018,-.062,.957],
          [.021,-.064,.947],[.021,-.069,.847],[.019,-.072,.682],[.019,-.079,.862]],count*2,.94)
 masonry([[.019,-.079,.72],[.028,-.083,1.13],[.031,-.087,1.04],[.031,-.096,.973],
          [.027,-.1,.773],[.031,-.107,.786],[.031,-.264,.71]],count,.44)
}

export const nectar=[]
export function gardens(root){
 const u=rand(944316),B=colored('flowerbeds','庭院 · 花钵和石缝间的繁花')
 const floor=soilAt(root),plant=florets(B,u),pick=a=>a[u(0,a.length)|0]
 function field(X,Z,R,mode,n,bed=false){
    let y0=floor(X,Z)
    if(bed){
       planter(B,X,Z,R,y0+.067)
       for(let j=0;j<64;j++)u()
    }
    const drift=u(0,TAU)
    for(let i=0;i<n;i++){
       const d=sqrt((i+.5)/n),a=i*2.399963+drift+u(-.19,.19)
       const scale=u(.69,1.192)*(1.-d*d*.292)
       const x=X+sin(a)*R*d*.904,z=Z+cos(a)*R*d*.904
       if(!bed&&(kerb(x,z)<-.039||!inGarden(x,z,-.11)))continue
       const y=bed?y0+.04:floor(x,z)-.006
       const kind=pick(mixways[mode]),h=(bed?.106:.0692)*scale*[1.15,.97,.819,.921][kind]
       const r=[.0118,.0087,.0075,.0082][kind]*u(.812,1.283)
       const alpha=a+u(-1.392,1.392),bend=u(.094,.498)
       const close=bed&&(Math.hypot(X-9.68,Z-18.43)<2.5||X===18.613)
       plant(x,y,z,h,kind,r,alpha,u(.06,1.035),bend,close?3:bed?i%4===0?2:1:0)
       if(i%4===0)nectar.push([x+h*bend*sin(alpha),y+h*(1-.456*bend*bend)+r*.36,z+h*bend*cos(alpha)])
    }
    B.finishPiece()
 }
 nectar.length=0
 for(const [x,z,r,m] of corbeilles)field(x,z,r,m,Math.floor(57*r/.23),true)
 for(const [x,z,r,m,n] of [[8.382,17.193,.265,2,17],[8.786,18.65,.289,0,18],[9.307,18.407,.196,1,15],[8.984,16.71,.431,1,23],[11.7,14.014,.31,3,24],[13.02,14.884,.392,1,27],[8.639,23.355,.31,0,16],[8.462,25.81,.184,2,11],[8.683,25.695,.172,2,12],[5.64,17.004,.338,1,18],[5.92,16.894,.221,1,13],[.646,20.216,.278,3,22],[2.538,19.913,.331,0,21],[17.072,8.143,.194,1,17],[18.962,9.569,.274,1,21],[17.437,-6.421,.34,3,27],[19.048,-8.241,.194,3,19],[-17.123,16.236,.256,0,23],[-12.763,19.111,.328,2,18],[-6.97,17.183,.438,1,18],[12.05,26.521,.265,1,19]]){
   field(x,z,r,m,Math.round(n*1.422))
 }
 B.commit(root)
}
