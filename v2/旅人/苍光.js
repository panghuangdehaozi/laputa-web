import * as T from 'three'
const {sin,cos,PI,min,max}=Math

// One small transparent draw for the pendant bloom, two curved glints
// and scattered sparks. All positions are local to the character. Depth
// testing is left on so the body, masonry and trees can cover the light.
export function skyStone(scene){
   const steps=32,dust=26,halos=6
   const count=4*(steps+1)+4*(dust+halos)
   const g=new T.BufferGeometry()
   const attr=(name,n,live=true)=>{
      const a=new T.BufferAttribute(new Float32Array(count*n),n)
      if(live)a.setUsage(T.DynamicDrawUsage)
      g.setAttribute(name,a)
      return a
   }
   const pos=attr('position',3),ray=attr('ray',3),offset=attr('edge',2,false),style=attr('style',3)
   const ids=[]
   for(let side=0;side<2;side++)for(let i=0;i<=steps;i++){
      const j=2*(side*(steps+1)+i)
      offset.setXY(j,-1,i/steps);offset.setXY(j+1,1,i/steps)
      if(i<steps)ids.push(j,j+1,j+3,j,j+3,j+2)
   }
   for(let j=4*(steps+1);j<count;j+=4){
      for(let i=0;i<4;i++)offset.setXY(j+i,i&1?1:-1,i&2?1:-1)
      ids.push(j,j+1,j+3,j,j+3,j+2)
   }
   g.setIndex(ids)
   const mat=new T.ShaderMaterial({
      depthWrite:false,transparent:true,side:T.DoubleSide,
      uniforms:{power:{value:0}},
      vertexShader:`
       attribute vec2 edge;
       attribute vec3 ray,style;
       varying vec2 edgeUV;
       varying float alpha,kind;
       void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          float k=length(modelViewMatrix[0].xyz)*style.x;
          vec2 dir=(modelViewMatrix*vec4(ray,0.)).xy;
          vec2 normal2=vec2(dir.y,-dir.x)*inversesqrt(max(1.e-10,dot(dir,dir)));
          mv.xy+=k*(style.z<.5?normal2*edge.x:edge);
          edgeUV=edge;alpha=style.y;kind=style.z;
          gl_Position=projectionMatrix*mv;
       }`,
      fragmentShader:`
       uniform float power;
       varying vec2 edgeUV;
       varying float alpha,kind;
       void main(){
          float d=dot(edgeUV,edgeUV),glow,core;
          if(kind<.5){
             float a=edgeUV.x*edgeUV.x;
             glow=exp(-a*5.);
             core=exp(-a*92.);
          }else{
             glow=max(0.,exp(-4.81*d)-.008);
             core=exp(-23.*d);
             if(kind>1.5){
                vec2 uv=abs(edgeUV);
                float star=exp(-5.1*min(uv.x,uv.y)-2.83*max(uv.x,uv.y));
                core+=2.*star*star;
             }
          }
          vec3 blue=vec3(.072,.766,1.);
          vec3 c=mix(blue,vec3(.892,1.,1.),min(1.,core*1.24));
          gl_FragColor=vec4(c,clamp((.54*glow+.9*core)*alpha*power,0.,1.));
       }`
   })
   mat.forceSinglePass=true
   const o=new T.Mesh(g,mat)
   o.scale.setScalar(.1)
   o.visible=false;o.frustumCulled=false;o.renderOrder=4
   scene.add(o)
   return w=>{
      const strength=w?.actor.uniforms.rising.value.w||0
      o.visible=strength>.006
      if(!o.visible)return
      mat.uniforms.power.value=strength
      const {actor,clock:t,heading,at,boy}=w
      const {x,y,z}=actor.uniforms.jewel.value
      o.position.copy(at);o.rotation.y=heading
      const flow=min(1,w.speed*.139)
      let j=0
      // These are highlights in the updraft, not solid wings. The tail
      // of each curve breaks up independently of the other.
      for(let s of [-1,1]){
         const start=j
         for(let i=0;i<=steps;i++){
            const u=i/steps,f=sin(PI*u)
            const h=2.54*t+s*.63-u*4.39
            const a=x+s*((.67+.063*sin(h))*sin(2.07*u)+.094*u)
            const b=y+(.057*sin(h)-.168)*f+.116*u+.191*u*u-.074*flow*u
            const c=z-.187*u-(.493+.357*flow)*u*u+.045*sin(h*.73)*f
            const mask=f*(.675+.168*cos(14.4*u-t*5.8+s)+.107*sin(t*2.24+s))
            for(let k=0;k<2;k++){
               pos.setXYZ(j,a,b,c)
               style.setXYZ(j,.008+.031*f,mask,0)
               j++
            }
         }
         for(let n=start;n<j;n+=2){
            const a=max(start,n-2),b=min(j-2,n+2)
            const dx=pos.getX(b)-pos.getX(a),dy=pos.getY(b)-pos.getY(a),dz=pos.getZ(b)-pos.getZ(a)
            ray.setXYZ(n,dx,dy,dz);ray.setXYZ(n+1,dx,dy,dz)
         }
      }
      const glow=(x,y,z,r,k,tag=1)=>{
         for(let i=0;i<4;i++){
            pos.setXYZ(j,x,y,z);style.setXYZ(j,r,k,tag);j++
         }
      }
      const wave=.5+.5*sin(4.13*t)
      glow(x,y,z,.593+.061*wave,.42)
      glow(x,y,z+.011,.159,.726)
      glow(x,y,z+.015,boy?.069:.047,1.22,2)
      glow(x,y-.013,z,boy?.034:.02,1.269)
      for(let s of [-1,1]){
         // Light scattered in the wake of the shoulders. The core stays
         // at the actual jewel and cannot be seen through the character.
         const a=3.46*t+.733*s
         glow(x+s*(.268+.061*sin(a)),y+.039*cos(a)-.052,z-.353,.263,.225+.071*cos(a))
      }
      for(let i=0;i<dust;i++){
         const u=(t*(.593+.127*sin(i*4.1))+i*.61803)%1
         const s=i%2?1:-1
         const h=sin(u*PI)
         const dx=s*(.093+(.387+.164*sin(4.91*i))*sin(u*2.)+.167*u)
         const dy=u*(.58+.219*cos(i*2.49))-.239+.06*sin(i+4.1*u)
         const dz=.06*sin(1.61*i)-u*(.39+.638*flow)
         glow(x+dx,y+dy,z+dz,(.03+.017*sin(i*4.88))*h,1.133*h,2)
      }
      pos.needsUpdate=ray.needsUpdate=style.needsUpdate=true
   }
}
