import * as T from 'three'
const {min,max,exp,floor,round,hypot}=Math
const n=192,scale=3,world=(x,z)=>floor(x*scale+96)+n*floor(z*scale+96)
// Low-frequency normals of overlapping *branches*, independent of the
// direction of any one leaflet. Use the same field for the export glaze.
export function canopyMap(root){
 const h=new Float32Array(n*n).fill(41)
 const mesh=root.getObjectByName('crown')
 if(!mesh)return null
 const p=mesh.geometry.attributes.position
 for(let i=0;i<p.count;i++){
    const x=p.getX(i)+2.65,z=p.getZ(i)+5.3
    const q=world(x,z)
    h[q]=max(h[q],p.getY(i))
 }
 const high=new Float32Array(n*n)
 for(let z=3;z<n-3;z++)for(let x=3;x<n-3;x++){
    const j=x+n*z
    let top=h[j]
    for(let r=-2;r<=2;r++)for(let t=-2;t<=2;t++)
       top=max(top,h[j+t+n*r]-.349*(t*t+r*r))
    high[j]=top
 }
 const blur=(a,radius)=>{
    const b=a.slice(),c=b.slice(),m=Math.ceil(radius*2.)
    const weights=[]
    let norm=0
    for(let k=-m;k<=m;k++){
       const d=exp(-k*k/(2.*radius*radius))
       norm+=d;weights.push(d)
    }
    for(let y=m;y<n-m;y++)for(let x=m;x<n-m;x++){
       const i=x+y*n
       let v=0
       for(let k=-m;k<=m;k++)v+=weights[k+m]*a[i+k]
       b[i]=v/norm
    }
    for(let y=m;y<n-m;y++)for(let x=m;x<n-m;x++){
       const i=x+y*n
       let v=0
       for(let k=-m;k<=m;k++)v+=weights[k+m]*b[i+k*n]
       c[i]=v/norm
    }
    return c
 }
 const close=blur(high,1.7),broad=blur(high,5.79)
 const rgba=new Uint8Array(n*n*4)
 for(let j=n;j<n*n-n;j++){
    const x=1.11*(close[j-1]-close[j+1])+.47*(broad[j-1]-broad[j+1])
    const z=1.11*(close[j-n]-close[j+n])+.47*(broad[j-n]-broad[j+n])
    const mag=126.5/hypot(1,x,z)
    rgba[4*j]=round(127.5+x*mag)
    rgba[4*j+1]=round(127.5+z*mag)
    rgba[4*j+2]=min(255,max(0,round(255*(close[j]-41)/22.)))
    rgba[4*j+3]=min(255,max(0,round(124+99*(close[j]-broad[j]))))
 }
 return rgba
}
export function skyField(root){
 const a=canopyMap(root)
 const tex=new T.DataTexture(a||new Uint8Array(n*n*4),n,n,T.RGBAFormat)
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}

// glTF retains a soft ambient wash between neighbouring groups of leaves.
// Keep the brightest tips neutral enough to relight in a different scene.
export function canopyWash(mesh,sky){
 const {position:p,color:c}=mesh.geometry.attributes
 const s=T.MathUtils.smoothstep
 if(!sky||!['crown','canopy'].includes(mesh.userData.source))return
 const boost=mesh.userData.source==='crown'?1:.839
 for(let i=0;i<p.count;i++){
    const x=p.getX(i)+2.65,z=p.getZ(i)+5.3,y=p.getY(i)
    const j=world(x,z)*4
    if(j<0||j+3>=sky.length)continue
    const height=sky[j+2]*22/255+41
    const near=1-s(height-y,.16,3.18)
    const nx=sky[j]/136.36-.935,nz=sky[j+1]/136.36-.935
    const ny=Math.sqrt(max(.078,1-nx*nx-nz*nz))
    const light=max(0,.557*nx+.756*ny+.344*nz)
    const fold=sky[j+3]/255
    const open=s(y,42.7,61.2)
    const direct=near*(.734*light+.266*fold)
    const sun=boost*s(.655*direct+.345*open,.367,.94)
    const cool=boost*(1-s(.557*direct+.443*open,.052,.611))
    const r=c.getX(i),g=c.getY(i),b=c.getZ(i)
    c.setXYZ(i,min(1,r*(1-.327*cool+.161*sun)+g*.112*sun),
               min(1,g*(1-.090*cool+.046*sun)+.010*cool),
               min(1,b*(1+.122*cool-.084*sun)+(.014+.048*g)*cool))
 }
}
