import {rushes} from './rushes.js'
import {windGL} from './meadow.js'
const {PI:pi,sin,cos,floor,hypot}=Math
const tau=pi*2
const seedRand=s=>(a=0,b=1)=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return a+(b-a)*s/4294967296}
const rgb=(hex,k=1)=>[((hex>>16)&255)*k/255,((hex>>8)&255)*k/255,(hex&255)*k/255]

function selectPads(lilies,basins){
  const rand=seedRand(48662),spots=[]
  for(let {x,z,r} of basins){
    const bed=lilies.filter(({p})=>hypot(p.x-x,p.z-z)<r)
    let taken=[]
    function settle(xx,zz,width,flower){
       let distance=hypot(xx-x,zz-z)
       if(distance+width>r-.317||r<6&&distance-width<1.576)return false
       if(r<6){
          let key=Math.round(Math.atan2(xx-x,zz-z)*9/tau)*tau/9
          let reach=.708+.423*r
          if(hypot(xx-x-reach*sin(key),zz-z-reach*cos(key))<width+.171)return false
       }
       if(taken.some(p=>hypot(p.x-xx,p.z-zz)<(p.radius+width)*1.029))return false
       taken.push({x:xx,z:zz,radius:width,flower})
       return true
    }
    bed.sort((a,b)=>Number(b.flower)-Number(a.flower))
    for(let pos of bed){
       let {p,size,flower}=pos
       let w=flower?rand(.208,.319):size*rand(.596,.9)
       let ok=settle(p.x,p.z,w,flower)
       for(let j=0;j<7&&!ok;j++){
          let theta=rand(-pi,pi),t=rand(.37,1.089)
          ok=settle(p.x+t*sin(theta),p.z+t*cos(theta),w,flower)
       }
       if(!ok||!flower)continue
       const point=taken.at(-1)
       for(let j=0;j<7;j++){
          let theta=rand(-pi,pi),R=rand(.083,.24)
          let d=(w+R)*rand(1.07,1.736)
          settle(point.x+d*sin(theta),point.z+d*cos(theta),R,false)
       }
    }
    spots.push(...taken)
  }
  return spots
}

export function lilyPads({lilies,basins,add,geom,shader,paintGL}){
 let ps=[],ink=[],idx=[],uv=[],petal=[],ring=[],circle=[],rr=[]
 const u=seedRand(9764)
 const spots=selectPads(lilies,basins)
 rushes({spots,basins,add,geom,shader,paintGL})
 for(let {x,z,radius:r,flower} of spots){
   const phase=u(0,tau),angle=u(0,tau),tone=u(.89,1.094)
   function vertex(dx,y,dz,type,color,s,t){
      let i=ps.length/3
      ps.push(x+dx,30.509+y,z+dz)
      petal.push(phase,dx,dz)
      ink.push(...color,type);uv.push(s,t)
      return i
   }
   function face(a,b,c,d){idx.push(a,b,c);if(d!=null)idx.push(a,c,d)}
   let colors=[0x65934c,0x6b9e57,0x447c4d,0x79a84e,0x448965,0x81a049,0x578c44]
   const color=colors[floor(u(0,colors.length))]
   // A notch opens from the leaf's centre, the outside edge dips into water.
   const N=37,interval=u(.237,.41),ry=u(.877,1.063)
   let center=vertex(0,-.002,0,0,rgb(color,.64),0,0)
   for(let j=0;j<=N;j++){
      let t=j/N,a=t*(tau-interval)+angle,scale=(1.+.073*sin(4*a+phase)+.033*cos(9.*a))
      for(let [k,h] of [[.423,.005],[.836,.008],[1,.005]]){
        let value=tone*(.762+.247*k+.118*cos(2*a+.1))
        if(k===1)value*=1.094
        let dx=r*k*scale*sin(a),dz=ry*r*k*scale*cos(a)
        let y=h+.016*k*k*sin(4.*a+phase)
        let cur=vertex(dx,y,dz,0,rgb(color,value),t*k,k)
        if(j>0){
          if(k===.423)face(center,cur-3,cur)
          else face(cur-4,cur-3,cur,cur-1)
        }
      }
   }
   const shade=ring.length/3
   for(let [q,w] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     ring.push(x+q*r*2.345,30.493,z+w*r*2.345);circle.push(q,w,phase)
   }
   rr.push(shade,shade+1,shade+2,shade,shade+2,shade+3)
   if(!flower)continue
   const diameter=u(.123,.174),rose=u(),lift=u(.18,.49)
   // Three spirals of individually cupped petals, uneven on the water side.
   for(let tier=0;tier<3;tier++){
     const count=10-tier,rad=diameter*(1.15-.279*tier),w=diameter*(.336-.04*tier)
     for(let j=0;j<count;j++){
        const a=j*tau/count+phase+tier*2.4+u(-.109,.109),c=cos(a),s=sin(a)
        let length=rad*u(.816,1.126),tilt=lift-.024+.334*tier+u(-.148,.139)
        let key=u(.931,1.061)
        const pt=(i,t)=>{
          let h=.002+diameter*(tilt*(.44*t+.654*t*t)+.226*t*(1.-t)+.133*Math.abs(i))
          let dist=diameter*.068+length*t
          let blush=(.13+.72*rose)*(1.-t*.866)+.021*tier
          let value=(.788+.303*t+.067*i)*key
          let col=[1.093,1.-.68*blush,.933-.453*blush].map(k=>k*value)
          return vertex(dist*s+i*w*c,h,dist*c-i*w*s,1,col,.5+i*.48,t)
        }
        let root=pt(0,0)
        for(let [t,width] of [[.266,.718],[.542,1.],[.747,.815],[.926,.271]]){
           let left=pt(-width,t),mid=pt(0,t),right=pt(width,t)
           if(t===.266){face(root,left,mid);face(root,mid,right)}
           else{face(left-3,left,mid,mid-3);face(mid-3,mid,right,right-3)}
        }
        let tip=pt(.04,1)
        face(tip-3,tip,tip-2);face(tip-2,tip,tip-1)
     }
   }
   for(let j=0;j<31;j++){
     let a=j*2.39996,l=diameter*(.117+.177*j/31),h=diameter*u(.429,.764)
     let p=(t,s,w)=>vertex(l*t*sin(a+s),h*t,l*t*cos(a+s),2,rgb(0xffc638,w),0,t)
     let q=p(0,0,.7),l0=p(.871,-.208,1.031),l1=p(.863,.207,.946),c=p(1.081,.069,1.379)
     face(q,l0,c,l1)
   }
 }
 const vs=`
    attribute vec4 ink;
    attribute vec3 stem;
    uniform float tm;
    varying vec3 pt; varying vec2 v; varying vec4 tint;
    void main(){
      float sway=sin(.953*tm+stem.x*2.+.41*position.z);
      vec3 p=position;
      p.y+=.0041*sway+stem.y*.0253*sway-stem.z*.031*cos(1.192*tm+stem.x);
      p.xz+=.009*vec2(cos(.81*tm+stem.x),sway);
      pt=p;v=uv;tint=ink;
      gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
    }`
 const fs=paintGL+windGL+`
    uniform sampler2D floss;
    varying vec3 pt; varying vec2 v; varying vec4 tint;
    void main(){
      float k=tint.a;
      float sun=gardenSun(pt);
      vec3 c=tint.rgb;
      if(k<.5){
        float y=v.y;
        float angle=v.x/max(.019,y);
        float ridge=abs(fract(angle*14.+.093*sin(y*4.7+angle*13.))-.5);
        float vein=(1.-smoothstep(.013,.041+min(.096,fwidth(ridge)),ridge))*smoothstep(.107,.32,y);
        float wash=noise(pt.xz*43.);
        c+=vec3(.116,.16,.079)*vein*(1.-.487*y);
        float side=abs(fract(y*8.9-1.6*ridge+wash*.27)-.5);
        c+=vec3(.072,.098,.074)*(1.-smoothstep(.014,.115,side))*smoothstep(.29,.54,y)*(1.-2.*ridge);
        c+=.081*(wash-.516);
        c*=vec3(.948,1.,.962)+.121*noise(16.*pt.xz);
        c+=vec3(.141,.121,.036)*smoothstep(.847,1.,y);
        c*=.743+.261*smoothstep(.14,.486,y);
      }else if(k<1.5){
         vec3 fibre=texture2D(floss,vec2(.54,.53)+v*.419).rgb;
         c+=.62*(fibre-.843);
      }
      c=mix(c*vec3(.699,.76,.886)+vec3(.01,.06,.085),c*vec3(1.08,1.032,.987),sun);
      gl_FragColor=vec4(air(c,pt),.289);
    }`
 add(geom({position:[ps,3],uv:[uv,2],ink:[ink,4],stem:[petal,3]},idx),shader(vs,fs))
 const ringMat=shader(`attribute vec3 dart;varying vec3 v;void main(){
      v=dart;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,`uniform float tm;varying vec3 v;void main(){
      float r=length(v.xy);
      float s=1.-smoothstep(.31,.533,r);
      float h=fract(v.z*.313+tm*.221);
      float d=abs(r-.462-.47*h);
      float arc=(1.-smoothstep(.002,.014+fwidth(r),d))*smoothstep(-.68,.081,sin(v.x*15.+tm)+v.y*.5);
      gl_FragColor=vec4(mix(vec3(.052,.261,.24),vec3(.76,.993,.934),arc),.39*s+.218*arc*(1.-h));
   }`,{transparent:true,depthWrite:false,forceSinglePass:true})
 let overlay=add(geom({position:[ring,3],dart:[circle,3]},rr),ringMat)
 overlay.renderOrder=3
}
