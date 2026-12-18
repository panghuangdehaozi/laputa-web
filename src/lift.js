// Retain the oak's surveyed ground line. The first boughs reach upward
// before they spread. Carry the branches, foliage and lichens together.
const S=(a,b,y)=>{const t=Math.max(0,Math.min(1,(y-a)/(b-a)));return t*t*(3-2*t)}
function lift(y){return 5.35*S(7.71,23.62,y)-4.16*S(30.,58.,y)}
function scale(y){return 1.-.095*S(9.,27.,y)}
export function spread(x,y,z,i=0,j=1,k=0){
  if(y<=7.71)return [x,y,z,i,j,k,1]
  const s=scale(y),dt=.002
  const ds=(scale(y+dt)-scale(y-dt))*.25e3
  const dy=(lift(y+dt)-lift(y-dt))*.25e3
  // Inverse transpose of the local differential to orient bark normals.
  const ny=(s*j-ds*(x*i+z*k))/(1+dy)
  const d=1/(Math.hypot(i,ny,k)||1)
  return [s*x,y+lift(y),s*z,i*d,ny*d,k*d,s]
}
export function boughs(buds,moss){
  for(const b of buds){
    const [x,y,z,,, ,s]=spread(b[0],b[1],b[2])
    const crown=1.-.16*S(4,14,b[2]-.11*b[0])*(1-S(27,38,b[1]))
    b[0]=x;b[1]=y;b[2]=z;b[4]*=crown*s
  }
  for(const m of moss){
    const [x,y,z,i,j,k,s]=spread(...m)
    m[0]=x;m[1]=y;m[2]=z;m[3]=i;m[4]=j;m[5]=k;m[6]*=s
  }
}
