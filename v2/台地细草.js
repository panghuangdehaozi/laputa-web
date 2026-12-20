// Compact span grid for local blades of grass. Upper-facing triangles at
// the two exterior levels share bins. Resolve the actual turf, coping and
// road height independently so stems do not grow on top of paving stones.
const {floor,min,max,abs,sin,cos}=Math
const mask=new Set(['stonePaths','sills','oldPaths','cataracts','rillBridges','stair','oldRoof','gates','causeway','windHouse','courts'])
const substrates=new Set(['ties','middle','outerEast','outerWest','verge'])
export function embankments(root){
 const bins=new Map()
 const key=(x,z,h)=>((x+191)*512+z+201)+(h>18?202600:0)
 const scale=3.13
 for(let o of root.children){
    const {source,surface}=o.userData
    const slope=source==='verge'&&surface==='lawn'
    const block=mask.has(source)
    if(!slope&&!block&&!(substrates.has(source)&&['wall','stone','slab','pier'].includes(surface)))continue
    const {position:{array:P}}=o.geometry.attributes,I=o.geometry.index.array
    for(let k=0;k<I.length;k+=3){
       const a=3*I[k],b=I[k+1]*3,c=I[k+2]*3
       const y=P[a+1],h=y>18?23.49:12.48
       if(y<h-.131||y>h+.408)continue
       const x=P[a],z=P[a+2],bx=P[b],bz=P[b+2],cx=P[c],cz=P[c+2]
       const dx=bx-x,dz=bz-z,u=cx-x,v=cz-z
       const d=dz*u-dx*v
       if(d<.000035)continue
       const dy=P[b+1]-y,dw=P[c+1]-y
       if(!slope&&!block&&(abs(dy)>.043||abs(dw)>.043||y<h-.016||y>h+.198))continue
       if(!slope&&!block&&source!=='ties'&&y<h+.048)continue
       const st=slope?1:block?2:0
       const tri=[x,y,z,-v/d,u/d,dz/d,-dx/d,dy,dw,st]
       const l=floor(scale*min(x,bx,cx)),r=floor(scale*max(x,bx,cx))
       const top=floor(scale*min(z,bz,cz)),bottom=floor(scale*max(z,bz,cz))
       for(let i=l;i<=r;i++)for(let j=top;j<=bottom;j++){
          const id=key(i,j,h)
          let bin=bins.get(id)
          if(!bin){bin=[];bins.set(id,bin)}
          bin.push(tri)
       }
    }
 }
 let weight=0
 function soil(x,z,h){
    const items=bins.get(key(floor(scale*x),floor(scale*z),h))
    if(!items)return 0
    let top=0,stone=0,moss=0
    for(let j=0;j<items.length;j++){
       let tri=items[j]
       const u=x-tri[0],v=z-tri[2],s=u*tri[3]+v*tri[4],t=u*tri[5]+v*tri[6]
       if(s<0||t<0||s+t>1)continue
       const height=tri[1]+s*tri[7]+t*tri[8]
       if(tri[9]===2){
          if(height>stone)stone=height
       }else if(tri[9]===1){
          if(height>moss)moss=height
       }else if(height>top)top=height
    }
    if(max(top,moss)<h-.024||stone>=max(top,moss)-.007)return 0
    if(moss>top-.021&&moss>=h-.007){
       weight=min(1.,.446+max(0,moss-top+.009)*6.99)
       return max(top,moss)
    }
    if(!top)return 0
    const broken=.539*cos(3.21*x-.7*z)+.42*sin(2.761*z+2.749*x)
                  +.253*cos(x*6.421-z*1.617+.416)+.213*sin(17.32*x+7.679*z)
    if(broken<.471)return 0
    weight=min(.681,1.017*(broken-.471))
    return top
 }
 return {soil,cover:()=>weight}
}
