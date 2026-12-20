import {tau,hz,bell,smooth,lerp,offset,both} from './pattern.js'
const {sin,cos,PI,abs,max}=Math
// The neck and exposed throat use one continuous surface, running
// from the cut edge of the garment up under the jaw. The wooden clasp
// and the cord share these same coordinates, including the nape.
export function neckline(b,boy,seam,n){
  const y0=boy?456:444.25,top=boy?486:480
  const color=hz(boy?0xf9cca5:0xffdfbf,1.5)
  const at=(u,v)=>{
    const start=seam(u),c=cos(u),s=sin(u)
    const t=Math.min(1.,v),a=Math.pow(1.-t,2.33)
    const y=v<1?lerp(start[1]-.17,y0,t):lerp(y0,top,v-1.)
    const d=smooth(y0+13,top,y),trapezius=1.-smooth(y0-10,y0+2,y)
    const line=bell(y-y0-4.74,12.76)
    const radius=(boy?16.81:16.14)+4.47*d-(boy?.41:1.182)*line
    let x=lerp(s*radius,start[0]*.997,a),z=lerp(c*(radius+.26)+.83*d,start[2]*.998,a)
    const motion=.47*bell(abs(s)-.41-.0092*(y-y0),.14)*smooth(.03,.7,c)
    const clavicle=bell(v-.212-.071*Math.abs(s),.069)*smooth(.46,.91,c)
    // Draw the throat forward under the chin while the base flares out to the clavicle.
    const lift=smooth(y0-4.22,y0+12.45,y)
    z+=(1.-a)*(.417*clavicle+.704*motion+.26*c*trapezius+.469*line*c)
      +(boy?2.22:1.75)*lift-1.33*line*smooth(1.6,.68,c)
    return [x,y,z]
  }
  b.patch(68,2*n,(u,v)=>at(u*tau,v*2),color)
  const over=(u,v,out=0,up=0)=>offset(at(u,v),out*sin(u),up,out*cos(u))
  if(!boy){
    for(const s of both){
      const line=b.edge(t=>over(s*(.248+.548*t),.209+.119*t-.063*t*t,.064),0,1,26)
      b.cut(line,.32,0xac6250)
    }
  }
  return over
}
export function cordPath(at,s){
  const arc=[]
  for(let j=0;j<=17;j++){
     const t=j/17,a=lerp(PI+.012,1.265,t)
     const v=.797-.065*t*t
     arc.push(at(s*a,v,.978+.113*t*t))
  }
  arc.push([17.19*s,439.99,9.31],[16.69*s,436.95,13.64],
     [15.52*s,432.84,18.7],[13.91*s,428.07,23.1],[11.91*s,423.33,27.19],
     [9.68*s,418.22,31.52],[7.24*s,412.13,35.42],
     [4.21*s,405.24,38.971],[.867*s,400.61,41.516])
  return arc
}
