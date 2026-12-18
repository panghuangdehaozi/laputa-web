import * as T from 'three'
import {breezeGL} from './meadow.js'
const {PI,abs,min,max,cos,sin,floor,hypot}=Math
const up=new T.Vector3(0,1,0)
function dice(seed){return(a=0,b=1)=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return a+(b-a)*seed/4294967296}}

// Side streets of the two terraces. First measure the space actually left
// by neighbouring walls. The fruit trees grow only on open, unshared sides.
export function workStreet({homes,streets,obstacles,local,fieldBeds,box,beam,frame,face,cottageLight,end}){
 function available(p,slot){
   let aperture=7
   for(let o of obstacles){
      if(o===slot||p.y<o.p.y-.123||p.y>o.p.y+o.h+.15)continue
      let [x,z]=local(p,o)
      aperture=min(aperture,hypot(max(0,abs(x)-o.w),max(0,abs(z)-o.d)))
   }
   return aperture
 }
 const paint=[0x6b9384,0x508795,0x907146,0xad5741,0x468377,0x80674a]
 for(let house of homes){
   let {p,a,w,d,h,inner,slot}=house
   let salt=(p.x*710823+p.z*110811+p.y*8796653)>>>0
   let base=frame(p,a)
   let family=dice(salt)
   let shade=house.shutter||paint[floor(family(0,paint.length))]
   let trim=family()<.66?0xe2c099:0xc48865
   let wood=family()<.66?0x6b4736:0x865439
   const ash=family()<.53?0x9d8d73:0x95765c
   let used=false
   for(let side of [-1,1]){
     let seed=(salt^((side+2)*679833689))>>>0,u=dice(seed)
     let centre=base(side*w*.5,0,0),theta=a+side*PI*.5,f=frame(centre,theta)
     let mid=available(centre,slot),left=available(f(-d*.354,0,0),slot),right=available(f(d*.354,0,0),slot)
     let gap=min(mid,.05+left,.05+right)
     if(max(mid,left,right)<.84)continue
     const plank=(x,y,z,W,H,D,c,m=5.6)=>box(f(x,y,z),W,H,D,c,theta,m)
     const rail=(x,y,X,Y,z,r,c,m=5.6)=>beam(f(x,y,z),f(X,Y,z),r,r,c,m)
     const chance=(inner?.237:.284)+min(.163,gap*.027)
     const fruit=gap>1.42&&mid>1.59&&!used&&u()<chance,berry=u()<.49
     if(fruit)used=true
     const full=fruit&&(inner||h<=5)
     const x0=inner?u(-.334,.338):u(-.111,.111)
     const profile=gap>.865?u():.29
     // Sills, lime-washed stone returns, some oak frames and corbels.
     if(inner){
       plank(0,.245,.018,d+.1,.49,.154,ash,1)
       plank(0,.511,.055,d+.114,.079,.176,trim,1)
     }else plank(0,.399,.049,d+.035,.091,.089,trim,1)
     if(profile<.56){
        for(let t of [-1,1]){
          let length=h-(inner?.677:.73)
          let n=floor(length/.551)
          let sz=length/n
          for(let j=0;j<n;j+=2){
              let span=u(.213,.363)
              plank(t*(d*.5-span*.41),.516+(j+.5)*sz,.012,span,sz*.811,.111,u()<.256?0xcaa67d:trim,1)
          }
        }
     }else if(profile<.869){
        for(let t of [-1,1]){
          let x=t*(d*.5-.128)
          plank(x,h*.511,.028,.126,h-.332,.126,wood)
          rail(x,h-.986,x-.789*t,h-.14,.046,.112,wood)
        }
        plank(0,2.216,.04,d+.032,.138,.104,wood)
     }
     if(!inner){
       plank(0,h-.241,.081,d+.39,.134,.159,wood)
       for(let x of [-d*.373,0,d*.373]){
          plank(x,h-.324,.112,.123,.167,.307,wood)
          if(profile>.628)beam(f(x,h-.629,.134),f(x,h-.293,.29),.071,.083,wood,5.6)
       }
       // A dull green half-pipe with a brass clip at each rafter end.
       if(profile>.186){
         plank(0,h-.036,.293,d+.439,.086,.136,0x5d766e,4)
         for(let j=0;j<=4;j++)plank((j/4-.5)*(d+.247),h-.052,.311,.043,.097,.148,0xbd9161,4)
       }
     }
     function window(x,y,W,H,add,fullShutters=true){
       if(add)cottageLight(f(x,y,.001),theta,W,H,0xc3906e)
       let r=.665*W
       if(profile<.396){
          let nn=7
          for(let j=0;j<nn;j++){
             let k=j*PI/nn+.014,m=(j+1)*PI/nn-.014
             let c=j===3?0xeacb97:j%2?0xae6a4b:0xcd835d
             let at=(a,R)=>f(x+R*cos(a),y+H+sin(a)*R,.061)
             face(at(k,r),at(k,r+.086),at(m,r+.086),at(m,r),c,1)
          }
       }
       if(fullShutters&&profile>.246){
         for(let t of [-1,1]){
            let xx=x+t*(r+.14)
            plank(xx,y+H*.442,.089,.203,H+.063,.068,shade)
            for(let j of [.124,.753])plank(xx,y+H*j,.129,.212,.045,.042,wood)
            for(let j of [.27,.419,.569])plank(xx,y+H*j,.126,.171,.021,.036,shade)
         }
       }
       if(y>2.61&&u()>.427&&gap>1.2){
          plank(x,y-.082,.181,.829,.198,.298,u()>.572?0xa75b3c:0x678b81,1)
          plank(x,y+.009,.182,.883,.052,.338,0xdfb487,1)
          fieldBeds.push([f(x,y+.032,.197),.21,theta])
       }
     }
     let x=d*.26
     if(!inner){
       for(let t of [-1,1]){
          window(x*t,h-1.512,.467,.701,false)
          if(h>5)window(x*t,.86,.467,.732,false,profile<.69)
       }
     }else{
       if(h>4.632&&profile>.257){
          for(let s of [-1,1])window(.775*s,h-1.803,.416,.73,true)
       }else window(0,h-1.756,.458,.729,true)
       if(!fruit){
          if(profile>.38&&h>4.081&&gap>1.62){
             cottageLight(f(x0,0,.003),theta,.821,1.658,shade,1)
             plank(x0,2.248,.13,1.32,.134,.374,trim,1)
             for(let t of [-1,1])plank(x0+t*.54,2.121,.086,.122,.166,.224,wood)
          }else if(h>4.052)window(x0,.89,.488,.74,true)
       }
     }
     if(!fruit)continue
     // The espalier and tendrils sit within the walking margin at head height.
     const top=inner?h-2.11:h-1.795
     const size=full?min(d*u(.274,.419),(d*.5-abs(x0)-.107)*.91):max(.259,min(.507,x-.52))
     const upper=full?min(top,u(2.18,3.121)):h-.63
     const wide=full&&upper>1.58
     const levels=max(2,floor((upper-.27)/u(.498,.767)))
     const ledge=wide?.71:1.011
     const limit=wide?upper-.16:h-.718
     for(let t of [-1,1]){
       const dx=x0+t*(wide?.776:.58)*size
       plank(dx,.5*limit+.196,.089,.041,limit-.178,.053,wood)
     }
     for(let i=0;i<levels;i++){
       let y=ledge+(limit-ledge)*i/(levels-1)
       plank(x0,y,.108,size*(wide?2.153:1.667),.046,.042,u()<.7?wood:0xad7750)
     }
     streets.push({f,theta,seed,berry,wide,size,x0,ledge,levels,limit,mid,inner,gap,h,d})
   }
 }
 end()
}

export function espalier(streets,grove,shoots){
 let fruit=streets.fruit=[],roses=streets.roses=[]
 for(let {f,theta,seed,berry,wide,size,x0,ledge,levels,limit} of streets){
   let u=dice(seed^1199028)
   let x=new T.Vector3(cos(theta),0,-sin(theta)),z=new T.Vector3(sin(theta),0,cos(theta))
   let vine=u(),flower=berry?roses:fruit,sideShoot=dice(seed^277511)
   const g=(px,py,pz)=>f(x0+px,py,pz)
   const vec=(px,py,pz)=>x.clone().multiplyScalar(px).addScaledVector(up,py).addScaledVector(z,pz)
   function twig(p,q,w){
      let a=q.clone().sub(p),v=a.clone().cross(z)
      if(v.lengthSq()<.000004||a.lengthSq()<.000002)return
      v.normalize().multiplyScalar(w)
      shoots.blade(p,a,v,.139,.339,3,.018)
      shoots.blade(p,a,a.clone().cross(v).normalize().multiplyScalar(w),.21,.109,3,.012)
   }
   function bud(p,side,strong,s){
      let count=u()<.37?6:4
      let l=u(.081,.178)*s
      for(let j=0;j<count;j++){
        const a=j*2.4+u(-.31,.31)
        const dir=vec(sin(a)*.683+side*.507,cos(a)*.81+strong,u(-.082,.65))
        dir.normalize().multiplyScalar(l*u(.527,1.36))
        const width=dir.clone().cross(vec(u(-.38,.38),u(-.69,.391),1.)).normalize().multiplyScalar(dir.length()*u(.202,.365))
        shoots.blade(p,dir,width,u(.24,.891)+.092*dir.y,.21,10,.123)
      }
   }
   function bloom(p,type,sign,k){
      const b=p.clone().addScaledVector(x,u(.001,.076)*sign).addScaledVector(z,u(.048,.092))
      b.y+=type?u(-.039,.049):-.036
      twig(p,b,.0072)
      let r=type?u(.043,.107):u(.041,.068)
      flower.push([b,r*k,theta+u(-.877,.864),u(0,2*PI),vine,u()])
   }
   // A trunk leans one way as it climbs, and reverses at the next tie.
   // The lateral branches fan out in irregular tiers on the lattice.
   let p=g(u(-.108,.109),-.017,.16),last=-.017
   let phase=u(0,2*PI)
   for(let row=0;row<levels;row++){
      const ya=ledge+(limit-ledge)*row/(levels-1)
      let X,Y
      for(let j=1;j<=6;j++){
        const y=last+(ya-last)*j/6
        X=.057*sin(phase+5.92*y)+.023*cos(13.*y)
        Y=.152+.032*sin(9.1*y)
        const q=g(X,y,Y)
        twig(p,q,.069-.046*y/limit)
        if(j%3===0&&row>0)bud(q,row%2?1:-1,.578,.84)
        p=q
      }
      last=ya
      for(let sign of [-1,1]){
        let old=p,l=size*u(.717,1.073),tilt=u(.023,.261),sag=u(.093,.26)
        let n=max(4,floor(l*u(6.87,9.36)))
        let growth=u(.655,1.121),slant=u(-.7,.7)
        for(let j=1;j<=n;j++){
           let t=j/n,x=X+sign*l*t
           let y=ya-.07+tilt*t+sag*t*sin(5.71*t+phase)+u(-.042,.042)
           let b=g(x,y,.167+u(-.023,.044)+.027*sin(6.*t))
           twig(old,b,.027-.017*t)
           let q=b.clone().add(vec(sign*u(-.067,.069),u(.063,.231)*(j%2?.881:-1),u(-.046,.082)))
           twig(b,q,.009)
           if(j===1||j===n-1||n>7&&j===5){
              let w=(wide?.576:.419)*growth
              grove.layer(b,theta+u(-.28,.28),u(-.148,.317),w*1.26,w*u(.633,1.12),u()<.47?1:2,1,u(-.051,.076),7,.065,slant*.51,2,.43)
           }
           bud(q,sign,j%2?.426:-.163,growth)
           bud(b,sign,u(-.09,.431),growth*1.18)
           if(u()<(berry?.331:.273)&&j>1){
              bloom(q,berry,sign,1.07)
              if(berry&&u()<.481)bloom(b,berry,-sign,.87)
           }
           if(wide&&j>=2&&j<n&&sideShoot()<.263){
              // Secondary spurs escape the ties. A few bend down under
              // their own weight instead of growing back toward the sun.
              let prev=q,reach=sideShoot(.109,.43),apex=sideShoot(.197,.611)*(sideShoot()<.81?1:-.781)
              let bend=sideShoot(.103,.368),turn=sign*(sideShoot()<.37?-1:1)
              for(let k=1;k<=4;k++){
                 let f=k*.25,axis=reach*(.54+.42*f)
                 let pt=q.clone().add(vec(turn*f*axis,apex*f+bend*sin(PI*f),.037*sin(PI*f)))
                 twig(prev,pt,.017-.009*f)
                 bud(pt,turn,apex,sideShoot(.646,1.066))
                 if(k===2||k===4)grove.layer(pt,theta+sideShoot(-.347,.367),sideShoot(.021,.359),.416,.342,1,1,sideShoot(-.08,.041),7,.114,.314,2,.38)
                 prev=pt
              }
           }
           old=b
        }
      }
   }
 }
}

// Petals have a cup at the base and curl back over the outer whorl.
// The lemon has an uneven skin, a smaller blossom end and a raised tip.
function fruitShape(rose){
 const pts=[],norm=[],inks=[],tri=[]
 function vert(x,y,z,nx,ny,nz,r,g,b,k=0){
   let n=hypot(nx,ny,nz)
   pts.push(x,y,z);norm.push(nx/n,ny/n,nz/n);inks.push(r,g,b,k)
 }
 const seg=rose?7:10,h=rose?4:10
 for(let i=0;i<=h;i++){
   let a=i/h*PI,rb=sin(a)*(.82+.151*sin(a)+.037*sin(2*a))
   for(let j=0;j<seg;j++){
      let b=j/seg*2*PI,x=rb*cos(b),z=rb*sin(b)
      let k=pts.length/3,light=.479+.47*cos(a*.8)
      if(rose)vert(x*.235,.061+cos(a)*.207,.39+z*.124,x,cos(a),z,.806,.312,.086,0)
      else vert(x,-1.22+cos(a)*1.22+(i===h?-.146:0),z,x,cos(a)*.797,z,.877+.091*light,.509+.413*light,.066+.201*light,0)
      if(i<h){
         let next=k+(j+1===seg?1-seg:1)
         tri.push(k,next,k+seg,k+seg,next,next+seg)
      }
   }
 }
 if(!rose){
   // The little point at the end, stalk and five sepals distinguish
   // a hanging fruit from a string of yellow spheres.
   for(let j=0;j<5;j++){
      let a=j/5*PI*2,b=(j+1)/5*PI*2
      let k=pts.length/3
      for(let u of [a,b]){
         vert(.069*cos(u),.256,.069*sin(u),cos(u),.06,sin(u),.217,.313,.076,0)
         vert(.096*cos(u),-.016,.096*sin(u),cos(u),.123,sin(u),.396,.513,.108,0)
         vert(.204*cos(u),-.007,.204*sin(u),.3*cos(u),1.,.3*sin(u),.371,.463,.084,0)
      }
      let m=(a+b)*.5
      vert(.519*cos(m),-.174,.519*sin(m),.45*cos(m),1.,.416*sin(m),.408,.579,.112,0)
      tri.push(k,k+1,k+3,k+3,k+1,k+4,k+1,k+2,k+4,k+2,k+5,k+4,k+2,k+6,k+5)
   }
 }else{
  const u=dice(479719)
  for(let i=0;i<18;i++){
    const a=i*2.4,r=u(.069,.25),x=cos(a)*r,y=.072+sin(a)*r,z=u(.469,.587)
    let k=pts.length/3
    vert(x-.017,y,.356,-.711,.112,.711,.841,.394,.062)
    vert(x+.017,y,.356,.711,.112,.711,.813,.352,.054)
    vert(x-.043,y,z,.0,.7,1.,1.063,.65,.04)
    vert(x+.043,y,z,.0,.7,1.,1.069,.723,.107)
    vert(x,y+.076,z+.013,.1,1.,.313,1.178,.938,.372)
    tri.push(k,k+1,k+3,k,k+3,k+2,k+2,k+3,k+4)
  }
  for(let layer=0;layer<3;layer++){
   let len=[1.,.721,.494][layer],n=6-layer
   for(let j=0;j<n;j++){
      const a=(j/n+.07*layer)*2*PI+u(-.117,.117),w=len*u(.521,.764),f=u(-.029,.061)
      for(let i=0;i<=3;i++)for(let l=-1;l<=1;l++){
         let t=i/3,b=(.078+t*.896)*len
         let x=b*cos(a)-l*w*sin(a)*[.093,.731,.86,.41][i],y=b*sin(a)+l*w*cos(a)*[.093,.731,.86,.41][i]
         let z=.053+(.266+layer*.157)*t+.103*l*l*t+f*(1.+l)+.102*sin(t*PI)
         let k=pts.length/3,c=1.-layer*.109+t*.14
         vert(x,y+.128*z,z,-.727*cos(a)+.23*l*sin(a),-.697*sin(a)-.226*l*cos(a),.781+.433*t,c,c*(.183+.358*t),c*(.284+.283*t),1)
         if(i<3&&l<1)tri.push(k,k+3,k+1,k+3,k+4,k+1)
      }
   }
  }
 }
 return {pts,norm,inks,tri}
}
const plantVert=breezeGL+`
attribute vec4 origin,angles,tint;
varying vec3 loc,N,dye;
varying float fruit;
uniform float tm;
uniform vec3 eye;
void main(){
  float a=angles.x,b=angles.y;
  mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
  mat2 tilt=mat2(cos(b),sin(b),-sin(b),cos(b));
  bool rose=tint.a>.5;
  vec3 local=position,nn=normal;
  fruit=step(1.,angles.w);
  if(fruit<.5){
    local.xy=tilt*local.xy; nn.xy=tilt*nn.xy;
  }else{
    local.xz=tilt*local.xz; nn.xz=tilt*nn.xz;
  }
  float wind=sin(dot(origin.xz,vec2(.152,.093))-tm*1.23);
  float phase=breath(origin.xz,tm+.041*(origin.y-30.));
  float d=(.15+.094*wind)*phase*.282;
  local.xy+=vec2(-local.y,local.x)*d;
  local.xz=rot*local.xz;nn.xz=rot*nn.xz;
  float r=distance(origin.xyz,eye)/projectionMatrix[1][1];
  loc=origin.xyz+local*origin.w*(1.-smoothstep(18.2,25.,r));
  loc.xz+=vec2(.025,.019)*phase*wind;
  N=nn;
  vec3 base=tint.rgb;
  if(rose){
     vec3 peach=base*vec3(1.,1.135,.81);
     vec3 pearl=vec3(1.044,.814,.809)*base.r;
     vec3 pink=base*vec3(1.,.571,.991);
     base=mix(mix(pink,peach,step(.4,angles.z)),pearl,step(.825,angles.z));
  }else if(fruit>.5){
     base.g-=.114*step(.487,angles.z);
     base.r-=.238*smoothstep(1.45,2.,angles.w);
  }
  dye=base;
  gl_Position=projectionMatrix*viewMatrix*vec4(loc,1.);
}`
const plantFrag=`
varying vec3 loc,N,dye;
varying float fruit;
void main(){
   vec3 nn=normalize(N);
   float diffuse=.5+.5*dot(nn,light);
   float sun=hardShadow(loc+light*.081);
   vec3 eyeDir=normalize(eye-loc),highlight=normalize(eyeDir+light);
   vec3 cool=dye*vec3(.627,.658,.696)+vec3(.027,.048,.058);
   vec3 bright=dye*vec3(1.115,1.054,.938);
   float lightness=clamp(.326+.671*diffuse+.087*nn.y,.31,1.);
   vec3 c=mix(cool,bright,sun*smoothstep(.18,.722,diffuse))*(.435+.644*lightness);
   float glint=pow(max(0.,dot(nn,highlight)),29.);
   if(fruit>.5){
      float rind=noise(143.*(loc.xz+loc.y*vec2(.78,-.689)));
      c*=.87+.13*rind;
      c+=vec3(.147,.125,.021)*smoothstep(.756,.967,rind);
   }
   c+=glint*(.046+.223*fruit)*(.347+.546*sun);
   c+=vec3(.089,.083,.027)*pow(max(0.,1.-abs(dot(eyeDir,nn))),3.);
   vec3 ink=pillow(vec2(loc.x+loc.z,loc.y)*2.066);
   c*=.919+.163*ink.g;
   gl_FragColor=vec4(air(c,loc),.617);
}`
export function streetGardens({streets,shader,paintGL,add}){
 let active=[]
 const mat=shader(plantVert,paintGL+plantFrag)
 for(let rose of [true,false]){
   const {pts,norm,inks,tri}=fruitShape(rose),sets=new Map()
   for(let [o,r,a,t,c,raw] of (rose?streets.roses:streets.fruit)){
      const slot=floor((Math.atan2(o.x,o.z)+PI)*1.78)
      if(!sets.has(slot))sets.set(slot,{data:[],box:new T.Box3()})
      const set=sets.get(slot)
      set.box.expandByPoint(o)
      set.data.push(o.x,o.y,o.z,r,a,t,c,raw+(rose?0:1))
   }
   for(let {data,box} of sets.values()){
     const g=new T.InstancedBufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
     g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
     g.setAttribute('tint',new T.Float32BufferAttribute(inks,4))
     g.setIndex(tri)
     const v=new T.InstancedInterleavedBuffer(new Float32Array(data),8)
     g.setAttribute('origin',new T.InterleavedBufferAttribute(v,4,0))
     g.setAttribute('angles',new T.InterleavedBufferAttribute(v,4,4))
     g.instanceCount=data.length/8
     g.boundingSphere=box.expandByScalar(.296).getBoundingSphere(new T.Sphere())
     active.push([add(g,mat),box])
   }
 }
 return cam=>{for(let [obj,box] of active)obj.visible=box.distanceToPoint(cam.position)<25.3*cam.projectionMatrix.elements[5]}
}
