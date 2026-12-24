import {towers} from '../../v2/庭院.js'
import {gate,hall,memorial,shrine,stations,route,keel,rings,crystal,machinery,coreLevel,tree,groundM,unitM,distanceToPath} from '../../v3/中轴.js'

export function drawPlan(el,roots){
 const ring='#44655d',warm='#f5bd6d',white='#f4f5df',pale='#b5cabb',teal='#7be6d7'
 const line=(x,y,a,b,c=ring,stroke=1,d='')=>`<path fill="none" stroke="${c}" stroke-width="${stroke}" stroke-dasharray="${d}" d="M${x} ${y}L${a} ${b}"/>`
 const text=(x,y,t,c=white,size=15,anchor='start')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${c}" font-size="${size}">${t}</text>`
 const ellipse=(x,y,a,b,f='none',c=ring,w=1)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`
 const dot=(x,y,r,c)=>ellipse(x,y,r,r,c,'none')
 const [x,,z]=shrine(0,0,memorial.face)
 const x0=295,y0=306,k=1.42,cx=917,cy=424,q=.548
 const yPage=y=>cy+(keel.y-y)*q
 const tip=yPage(crystal.y)
 const machine=yPage((machinery.floor+machinery.ceiling)*.5)
 const roof=cy-groundM*q
 const [xx,,zz]=route[7]
 let plan=''
 for(let i=-180;i<=180;i+=30){
   plan+=line(-180,i,180,i,'#23423e',.64)+line(i,-180,i,192,'#23423e',.64)
 }
 for(const [x,z,r] of towers)plan+=ellipse(x*unitM,z*unitM,r*unitM,r*unitM,'none','#678278',.64)
 plan+=ellipse(0,0,hall.rx,hall.rz,'#204d43',teal,.9)
 plan+=ellipse(0,0,tree.foot,tree.foot,'#685442','#c29864')
 plan+=ellipse(0,0,tree.shaft,tree.shaft,'#554635','#c29864')
 plan+=line(-146,0,146,0,pale,.6,'3,4')+line(0,-151,0,150,pale,.6,'3,4')
 for(const [i,[X,Z,R]] of towers.entries()){
   const u=X*unitM,b=Z*unitM,r=R*unitM
   if(distanceToPath(u,b)>r)continue
   plan+='<g opacity=".84" stroke-dasharray="3,2">'+ellipse(u,b,r,r,'none','#ff9874',1.15)+'</g>'
   const dx=i===11?-18:i===2?-18:13
   const dz=i===11?6:i===2?-7:22
   plan+=dot(u+dx,b+dz,8,'#923e28')+text(u+dx,b+dz+3.5,i+1,white,9.8,'middle')
 }
 plan+=dot(0,0,2.6,white)+text(0,-12,'树脚 Ø '+tree.foot*2+' m',white,11,'middle')
 plan+=text(0,18,'城心 (0, 0)',white,10,'middle')
 plan+=`<polyline points="${route.map(([x,,z])=>x+','+z).join(' ')}" fill="none" stroke="${warm}" stroke-linejoin="round" stroke-width="2.1"/>`
 for(const [a,,b] of [route[0],route[4],route[7],route.at(-1)])plan+=dot(a,b,3.4,warm)
 plan+=line(gate.x,gate.z,-118,gate.z,warm,.69)+text(-123,gate.z+3,'南塔门',warm,10,'end')
 plan+=line(xx,zz,-117,96,warm,.69)+text(-122,99,'林缘',warm,10,'end')
 plan+=line(-70,190,0,190,warm,.69)+text(5,193,'水庭石桥',warm,10)
 plan+=line(x,z,58,54,white,.8)+text(62,57,'墓碑',white,10)+dot(x,z,2.6,white)
 plan+=line(-121,-140,121,-140,teal,.7)+text(0,-144,'东西 '+hall.rx*2+' m',teal,10.5,'middle')
 plan+=line(136,-130,136,130,teal,.7)+text(143,-20,'南北',teal,10.5)+text(143,-6,hall.rz*2+' m',teal,10.5)
 const r=keel.r*q
 let lower=''
 for(const s of [-1,1]){
   const path=rings.flatMap(({r,floor,ceiling})=>[[r,floor],[r,ceiling]])
   path.push([hall.rx,0])
   lower+=`<polyline stroke="#899c83" stroke-width="1.65" fill="none" points="${path.map(([x,h])=>[cx+s*q*x,yPage(h)].join(',')).join(' ')}"/>`
 }
 function room({r,ceiling,floor},color){
   const w=r*q
   return `<rect x="${cx-w}" y="${yPage(ceiling)}" width="${w*2}" height="${(ceiling-floor)*q}" fill="#0f272b" stroke="${color}" stroke-width="1.5"/>`
 }
 lower+=room(coreLevel,teal)
 // Project each actual root run. Draw the room last to expose the
 // clear space behind the roots, as in the open side of the 3D drum.
 for(const [i,points] of roots.entries()){
   let path='M'+(cx+points[0][0]*q)+' '+yPage(points[0][1])
   for(let j=1;j<points.length;j++){
     const [x,y]=points[j], [prev,h]=points[j-1]
     path+=' Q'+(cx+prev*q)+' '+yPage(h)+' '+(cx+(prev+x)*q/2)+' '+yPage((y+h)/2)
   }
   lower+=`<path d="${path}" fill="none" stroke="${['#a28158','#70523c','#d0a67b'][i%3]}" stroke-width="2.3" stroke-linecap="round"/>`
 }
 lower+=room(machinery,warm)
 for(const [x,y] of [[-19,2],[-12,-5],[-5,3],[4,-3],[11,4],[17,-5]]){
   lower+=`<rect x="${cx+x-2.7}" y="${machine+y-2.7}" width="5.4" height="5.4" fill="#495e63" stroke="#d7c18e" stroke-width=".7"/>`
 }
 const depth=h=>(keel.y-h).toFixed(0)
 const range=room=>depth(room.ceiling)+'–'+depth(room.floor)+' m'
 el.innerHTML=`<svg viewBox="0 0 1240 664" role="img" aria-label="入口路线与全城中轴剖面">
 ${text(29,37,'01　上层庭园平面',warm,21)}${text(568,36,'北 ↑',pale,14,'end')}
 ${line(29,54,568,54)}${line(595,10,595,647)}
 <defs><clipPath id="bounds"><rect x="13" y="64" width="568" height="541"/></clipPath></defs>
 <g clip-path="url(#bounds)"><g transform="translate(${x0} ${y0}) scale(${k})">${plan}</g></g>
 ${text(31,616,'门槛 · 西 '+(-gate.x).toFixed(2)+' m，南 '+gate.z.toFixed(2)+' m　　全程约 '+stations.end.toFixed(0)+' m',white,16)}
 ${text(31,643,'橙色虚线所示的 12、3、4 号塔与路线相交，接入时需打通内墙。','#ffb698',14)}
 ${text(628,37,'02　整城中轴剖面',warm,21)}${text(1210,37,'独立比例　／　米',pale,14,'end')}
 ${line(628,54,1210,54)}
 <path d="M ${cx-r} ${cy} A ${r} ${r} 0 0 0 ${cx+r} ${cy}" fill="#213d3b" stroke="#91b1a2" stroke-width="1.75"/>
 ${line(cx-keel.city*q,cy,cx+keel.city*q,cy,'#92a798')}${line(cx-rings[2].r*q,roof,cx+rings[2].r*q,roof,ring)}
 ${lower}
 ${ellipse(cx-6,122,141,47,'#2b5846','#729c77')}${ellipse(cx+12,110,100,38,'#38684e','#729c77')}
 <path d="M851 ${roof}V${roof-28}Q917 ${roof-89} 983 ${roof-28}V${roof}" fill="#2a5051" stroke="${teal}" stroke-width="1.3"/>
 <path d="M885 ${roof}Q900 195 880 123H954Q934 195 949 ${roof}Z" fill="#765c41" stroke="#ba925f"/>
 ${line(cx,72,cx,cy+r,white,.85,'4,5')}
 <path d="M${cx} ${tip-q*crystal.h/2} L${cx+q*crystal.r} ${tip} ${cx} ${tip+q*crystal.h/2} ${cx-q*crystal.r} ${tip}Z" fill="#23c7ec" stroke="white" stroke-width="1.7"/>
 ${text(655,112,'树冠',white)}${line(695,108,774,108,pale)}
 ${text(1024,180,'内顶高点 +'+hall.apex+' m',teal)}${line(976,195,1018,176,teal)}
 ${text(1035,236,'庭园基准面',white)}
 ${text(655,410,'整城直径 1,000 m',pale)}${text(1178,410,'半球顶面　0 m',pale,15,'end')}
 ${line(771,machine,cx-machinery.r*q,machine,warm,1.25)}${dot(cx-machinery.r*q,machine,2.2,warm)}
 ${text(646,machine+5,'一层　巨石机房',warm,16)}${text(646,machine+27,range(machinery),pale,15)}
 ${line(cx+10,tip,1080,tip,teal,1.1)}${dot(cx+10,tip,2,teal)}
 ${text(1089,tip+5,'二层　中枢室',teal,16)}${text(1089,tip+27,range(coreLevel),pale,15)}
 ${text(1089,tip+49,'石心深 '+depth(crystal.y)+' m',white,15)}
 ${line(753,539,cx-34,539,pale,.85)}${text(745,544,'下垂主根',pale,15,'end')}
 ${text(631,616,'巨树与飞行石同轴　　石心在庭园下方 '+(-crystal.y).toFixed(1)+' m',white,16)}
 ${text(631,643,'从黑色半球顶面向下分层。室内尺寸与飞行石高度为 V3 设计值。',pale,14)}
 </svg>`
 // Present the same two drawings vertically on a narrow screen.
 const whole=el.firstElementChild
 const strips=document.createElement('div')
 strips.className='strips'
 for(const [i,box] of ['0 0 590 664','612 0 628 664'].entries()){
   const svg=whole.cloneNode(true)
   svg.setAttribute('viewBox',box)
   svg.querySelector('clipPath').id='bounds'+i
   svg.querySelector('[clip-path]').setAttribute('clip-path','url(#bounds'+i+')')
   strips.appendChild(svg)
 }
 el.appendChild(strips)
}
