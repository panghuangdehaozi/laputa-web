// CPU counterpart to breath() in meadow.js. Keep wind in the same
// world coordinates for loose braids, cloth and the sound of leaves.
const {sin,cos,max,min}=Math
function curve(x,l,h){let t=max(0,min(1,(x-l)/(h-l)));return t*t*(3.-2.*t)}
export function gust(x,z,sec){
 x+=7;z-=30
 let cross=-.622*x+.783*z
 let t=sec-.169*(.783*x+.622*z)+.183*sin(.437*cross+.63*sec)
 let phase=.763*t-.36+.416*sin(.341*t)-.25*sin(.19*t)
 let e=max(curve(sin(phase),-.183,.974),.386*curve(sin(phase-1.19),.47,.988))*(.878+.142*cos(.39*t-.17))
 return .048+.027*sin(t*2.67)+e*(.754+.18*sin(3.12*t+.27*cross)+.106*sin(5.37*t-.47*cross))
}
