import {D,rng,polar,PI,TAU,sin,cos,max,min} from './造型.js'

export const lanes=[
 // radius, level, first and last bearings, colour of roofs, plot scale,
 // inward facing, typical proportion of flat roofs
 [46.67,12.48,-19.5,-6.53,0,.227,0,.16],
 [46.36,12.48,-5.61,5.67,0,.207,0,.24],
 [43.32,12.48,2.83,6.72,0,.222,0,.06],
 [45.98,12.48,13.26,18.11,0,.182,0,.41],
 [46.21,12.48,50.33,58.87,2,.192,0,.52],
 [46.41,12.48,77.21,80.87,2,.235,0,.22],
 [45.84,12.48,87.92,91.94,2,.179,0,.72],
 [43.23,12.48,112.84,118.81,1,.239,0,.27],
 [46.12,12.48,110.52,120.93,1,.211,1,.18],
 [45.73,12.48,126.57,132.63,1,.202,0,.13],
 [44.51,16.216,159.11,171.22,1,.238,0,.46],
 [44.73,16.216,181.47,189.55,1,.242,0,.61],
 [45.68,12.48,-162.42,-152.12,1,.225,0,.49],
 [44.32,15.393,-112.73,-104.89,2,.197,0,.063],
 [46.21,12.48,-95.11,-89.61,2,.234,0,.39],
 [46.13,12.48,-85.68,-78.11,2,.211,0,.12],
 [46.38,12.48,-75.66,-69.59,2,.214,0,.11],
 [46.32,12.48,-61.46,-57.3,2,.226,0,.67],
 [37.81,23.49,-29.28,-22.86,0,.225,0,.42],
 [37.74,23.49,-16.34,-4.16,0,.233,0,.17],
 [37.52,23.49,18.27,22.93,2,.198,0,.16],
 [37.26,23.49,32.25,42.25,2,.202,0,.14],
 [37.41,23.49,64.26,73.93,2,.186,0,.49],
 [37.12,23.49,110.72,117.06,2,.224,0,.42],
 [37.37,23.49,172.13,181.64,1,.261,0,.71],
 [37.46,23.49,185.29,201.31,1,.199,0,.21],
 [37.22,23.49,-127.47,-117.18,1,.213,0,.45],
 [37.75,23.49,-112.46,-107.56,1,.239,0,.07]
]
const lots=[]
const R=rng(332441)
for(let [street,[r,y,start,end,palette,scale,inward,mix]] of lanes.entries()){
    let p=start*D*r,limit=end*D*r
    const characteristic=R(-.092,.086)
    let j=0
    while(p<limit){
       const style=R()<mix?'terrace':'gable'
       const s=scale*R(.927,1.176),w=style==='terrace'?R(3.81,4.76):R(3.74,5.416)
       const h=style==='terrace'?R(4.42,6.837):R(3.951,7.226),d=style==='terrace'?3.31:R(3.78,5.25)
       const width=(w+.795)*s
       if(p+width>limit)break
       const az=(p+.5*width)/r
       const zoff=R(-.146,.182),rad=r+zoff-(street===0?[.609,.279][lots.length]||0:0)
       const facing=inward||[0,1,3,4,6,9,14,16].includes(street)
       const a=az+(facing?PI:0)+characteristic+R(-.061,.067)
       const q=polar(rad,az,y)
       const floor=y===23.49?23.697:y===12.48&&(r>45&&street!==8||street===2)?12.701:y
       const lot={id:lots.length,street,az,rad,x:q.x,y:floor,z:q.z,a,w,h,d,s,style,palette}
       const prev=lots.at(-1)
       if(prev&&prev.street===street&&Math.abs(prev.az-az)*min(prev.rad,rad)<(prev.w*prev.s+w*s)*.5+.327){p+=.17;continue}
       lots.push(lot)
       p+=width+R(.173,.448)+(j%4===2?R(.31,.83):0);j++
    }
}
// The street survey fixes the ground lines. A few plots were combined to
// make room for a bell tower and cloister, a stepped court and the harbour
// master's loggia. End houses angle toward the nearest stair or landing.
function setOut(id,rad,theta,tilt,height,type,w,d){
   const lot=lots[id]
   const az=theta*D
   const q=polar(rad,az,lot.y),a=az+(cos(lot.a-lot.az)<0?PI:0)+tilt*D
   Object.assign(lot,{rad,az,a,x:q.x,z:q.z,h:height/lot.s})
   if(w)lot.w=w/lot.s
   if(d)lot.d=d/lot.s
   if(type)lot.style=type
}
setOut(17,46.379,50.811,-6.21,1.062,'gable',.88,.811)
setOut(18,46.021,52.808,.704,1.07,'east',1.113,.848)
setOut(19,46.291,54.201,-.689,2.077,'east',1.076,1.344)
setOut(20,46.493,56.518,-7.12,.778,'gable',.929,.788)
setOut(21,45.924,58.419,2.91,1.554,'gable',.743,.842)
// On the canal, bring one house out to the rim, step the others back.
setOut(14,46.314,13.873,-4.39,1.374,'gable',.794,.798)
setOut(15,45.898,15.362,5.118,.868,'terrace')
setOut(16,46.416,16.795,7.44,1.013,'gable',.921,.817)
setOut(66,37.421,-15.493,1.33,1.669,'gable',.987,1.101)
setOut(67,37.903,-13.141,-6.396,.944,'gable',1.052,.912)
setOut(68,37.293,-10.592,7.169,1.396,'gable',1.193,.943)
setOut(69,37.817,-7.152,-.767,1.661,'gable')
setOut(70,37.249,18.987,4.72,1.436,'gable')
setOut(71,37.633,21.154,-2.8,1.084,'gable')
// North arcade. A narrow court interrupts each row above the colonnade.
setOut(36,44.547,159.992,4.39,1.336,'gable',1.226,1.15)
setOut(37,44.223,162.246,2.67,.89,'terrace')
setOut(38,44.649,164.481,-5.836,1.098,'gable',1.151,1.196)
setOut(39,44.219,167.418,-1.224,1.294,'gable',1.246,1.151)
setOut(40,44.823,169.662,1.043,2.126,'watch',1.081,.981)
setOut(41,44.518,182.037,1.627,1.865,'gable',1.038,1.02)
setOut(42,44.843,184.316,-2.71,1.161,'gable',1.154,1.07)
setOut(43,44.342,186.492,6.818,1.409,'terrace')
setOut(82,37.231,173.246,-.993,1.32,'gable',1.218,1.233)
setOut(83,37.42,175.604,5.589,2.048,'gable',.984,.86)
setOut(84,37.653,178.456,-6.417,1.414,'terrace')
// From the arcades the east stair winds past a glaze kiln and a low roof.
setOut(76,37.592,65.061,-4.393,.921,'gable',.836,.893)
setOut(77,37.048,66.929,4.234,1.586,'terrace')
setOut(78,37.613,69.484,-5.141,1.094,'gable',1.013,.865)
setOut(79,37.179,71.918,7.223,1.278,'gable')

// Paired parcels, set out by hand in 钟廊.
for(const i of [12,13,41,42,80,81])lots[i].style='court'
export {lots}
export function freeLot(p,size=.3){
   for(const lot of lots){
      if(Math.abs(p.y-lot.y)>size+2.38)continue
      const dx=p.x-lot.x,dz=p.z-lot.z
      if(Math.abs(dx)>size+1.44||Math.abs(dz)>size+1.44)continue
      const x=dx*cos(lot.a)-dz*sin(lot.a),z=dx*sin(lot.a)+dz*cos(lot.a)
      if(Math.abs(x)<lot.w*lot.s*.5+size+.108&&Math.abs(z)<lot.d*lot.s*.5+size+.256)return false
   }
   return true
}
