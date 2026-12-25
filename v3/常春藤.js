// A single joined midrib, a pair of basal lobes, and two small side
// lobes. Share this contour between the curtain wall and the galleries.
export function ivyBlade(tip,faces,leaf){
 const i=tip(0,0,0,.47)
 tip(0,.36,.085,1.28)
 tip(0,.73,.063,1.08)
 tip(0,1.17,.119,.79)
 for(const e of [-1,1]){
    const f=e*leaf(.82,1.15)
    const j=tip(.14*f,-.044,.01,.76)
    tip(.29*f,-.008,-.06,.94)
    tip(.37*f,.116,-.08,.74)
    tip(.36*f,.229,-.063,.87)
    tip(.53*f,.46,-.051,1.03)
    tip(.31*f,.491,-.037,.86)
    tip(.243*f,.736,-.022,1.02)
    tip(.115*f,.878,.053,.89)
    const tri=(a,b,c)=>faces.push(a,e>0?b:c,e>0?c:b)
    tri(i,j,i+1)
    for(let m=0;m<5;m++)tri(i+1,j+m,j+m+1)
    tri(i+1,j+5,i+2)
    tri(i+2,j+5,j+6)
    tri(i+2,j+6,j+7)
    tri(i+2,j+7,i+3)
 }
}
