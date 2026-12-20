import * as T from 'three'

// Store the distance to the wood in a small grid around the palace. Taking
// a maximum keeps the thin, fluted roots from casting a darker silhouette
// just because a patch of their bark has a finer tessellation.
const W=256,H=80,L=W*H,S=5,ox=143,oz=145,oy=-152
export function woodField(root){
 const sources=root.children.filter(o=>o.userData?.surface==='bark'&&o.userData?.source==='roots')
 if(!sources.length)return null
 const data=new Uint8Array(L*W)
 for(const o of sources){
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i++){
       const x=p.getX(i)*S+ox,y=p.getY(i)*S+oy,z=p.getZ(i)*S+oz
       if(x<1||x>=W-2||y<1||y>=H-2||z<1||z>=W-2)continue
       const a=x|0,b=y|0,c=z|0
       for(let k=c;k<=c+1;k++)for(let j=b;j<=b+1;j++)for(let q=a;q<=a+1;q++){
          const n=q+j*W+k*L,d=(q-x)*(q-x)+(j-y)*(j-y)+(k-z)*(k-z)
          const m=Math.min(255,269-85*d)
          if(m>data[n])data[n]=m
       }
    }
 }
 // A compact separation field reaches across the gaps between samples.
 for(let stride of [1,W,L]){
    for(let i=stride;i<data.length;i++){
       const m=data[i-stride]-58
       if(m>data[i])data[i]=m
    }
    for(let i=data.length-stride-1;i>=0;i--){
       const m=data[i+stride]-58
       if(m>data[i])data[i]=m
    }
 }
 // Turn the discrete traces of ridges into one soft-edged contact shadow.
 const temp=new Uint8Array(data.length)
 for(let d of [1,W,L,1,W,L]){
    for(let i=d;i<data.length-d;i++)temp[i]=(data[i-d]+2*data[i]+data[i+d]+2)>>2
    data.set(temp)
 }
 return data
}
export function woodTexture(root){
 const data=woodField(root)
 const t=data?new T.Data3DTexture(data,W,H,W):new T.Data3DTexture(new Uint8Array(1),1,1,1)
 t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter
 t.needsUpdate=true
 return t
}

export function woodOnStone(o,data){
 if(!data||!['ivory','chalk','roof','sunTile','umber','verdigris'].includes(o.userData.surface))return
 const {position:p,color:c}=o.geometry.attributes
 for(let i=0;i<p.count;i++){
    const x=p.getX(i)*S+ox,y=p.getY(i)*S+oy,z=p.getZ(i)*S+oz
    if(x<1||x>=W-2||y<1||y>=H-2||z<1||z>=W-2)continue
    const a=Math.round(x)+Math.round(y)*W+Math.round(z)*L
    const d=T.MathUtils.smoothstep(data[a],61,246)
    c.setXYZ(i,c.getX(i)*(1-.582*d),c.getY(i)*(1-.493*d),c.getZ(i)*(1-.442*d))
 }
}
