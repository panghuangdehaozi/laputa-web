import * as T from 'three'
const D=Math.PI/180
const polar=(r,a)=>[r*Math.sin(a*D),r*Math.cos(a*D)]
const arc=(r,...angles)=>angles.map(a=>polar(r,a))
// Gardens: the wide arc, under the birches, then north behind the old oak.
// Two streets and a parapet have different slopes, stops and stride lengths.
export const circuits=[
 {kind:'花径',speed:.76,h:30.14,start:0.2478646,stops:[.316,.541,.819],
 path:[[-19.39,34.05],[-16.1,35.44],[-12.4,36.21],[-9.7,36.75],[-6.2,38.12],
 [-4.68,38.86],[-4.19,40.11],[-5.37,41.125],[-7.44,42.14],[-9.13,44.073],[-10.43,45.036],[-15.18,44.49],
 [-20.4,42.3],[-22.57,40.37],[-22.13,38.44],[-21.23,36.58]]},
 {kind:'白桦',speed:.84,h:30.14,start:.49,stops:[.118,.475,.772],path:[
   ...arc(39,-101,-98,-91,-83,-79),polar(41.69,-73),polar(43.01,-69),polar(43.4,-64),
   polar(43.39,-61),polar(45.5,-60),polar(46.53,-61),
   ...arc(47,-66,-72,-79,-87,-92,-101,-109,-116),polar(46.81,-118),polar(43.86,-118),polar(40.65,-108)]},
 {kind:'北庭',speed:.718,h:30.14,start:.79,stops:[.233,.57],path:[
   ...arc(38.96,153,158,164,172,181,188,195,202,208),polar(40.33,210),polar(45.24,210),polar(47,208),
   ...arc(47,202,195),polar(45.5,189),polar(46.6,183),polar(46.89,174),polar(46.66,168),polar(45.76,162),polar(46.81,157),polar(47,153),polar(46.02,150.9),polar(43,150),polar(40,150)]},
 {kind:'红瓦巷',speed:.802,h:4,start:.68,stops:[.218,.808],shuttle:true,path:[
  ...arc(76.8,-6,-3,0,3,6,9,12,15,18)]},
 {kind:'小拱门',speed:.891,h:17,start:.206,stops:[.4,.778],shuttle:true,path:[
   ...arc(57.62,94,98,103,108,114,118,121,127,130,132)]},
 {kind:'云桥',speed:.958,h:4,start:.58,stops:[.25,.73],shuttle:true,path:[
   polar(92.6,90),polar(97,90.16),polar(103,90),polar(109,89.81),polar(115,89.88),polar(118.94,90)]}
]
export function trail({path,h,shuttle}){
 const curve=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,h,z)),!shuttle)
 curve.arcLengthDivisions=840
 return curve
}
