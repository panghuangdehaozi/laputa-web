import {alcove} from './六龛.js'
import {rng} from '../../v2/造型.js'
import {sin,cos,PI,tau,abs,max,min} from './造型.js'
import {dock as y,spoke,rim} from './地脉.js'
import {stone,lathe,arch,hoop,shaft} from './铸件.js'
const sides=[-1,1],gold=0xf7be56,leaf=0xffe776,patina=0x8b742f,red=0xb02716
const slate=0x475857,rose=0x926145,ivory=0xb5a379,green=0x2c7664
const invert=[0x683823,0x895432,0x6b4a31]
const vein=0x73e7e1

// Feather the occlusion under stationary objects into the warm lamp
// wash. The floor under the arcades is set slightly lower than the nave.
function stain({shade:q},x,z,w,d,angle=0,strength=1){
 const H=y+(Math.hypot(x,z)>269.32?-.013:.014)
 for(const [r,t] of [[.002,.81],[.61,.576],[.91,.249],[1.12,0]]){
    for(let j=0;j<18;j++){
       const a=j*tau/18,u=w*r*sin(a),v=d*r*cos(a)
       q.point([x+u*cos(angle)+v*sin(angle)+r*.124,H,z+v*cos(angle)-u*sin(angle)+r*.16],0xffffff,(strength*t)**2)
    }
    if(r>.01)q.strip(18)
 }
}

// An old bird emblem repeated on the bronze doors and the containers,
// with broken outer primaries and a separate stone shadow on the wall.
function sunbird({gold:g,lamp:l},x,Y,z,s,blue=false){
 const center=[x,Y,z]
 for(let i=0;i<3;i++){
    const r=s*(1.11-i*.116)
    hoop(g,center,r,s*[.09,.019,.066][i],i===1?patina:gold,32)
 }
 g.beam([x,Y,z-.14*s],[x,Y,z+.11*s],s*.83,patina,s*.73,16)
 g.beam([x,Y,z-.19*s],[x,Y,z-.12*s],s*.39,gold,s*.51,12)
 l.egg([x,Y,z-.215*s],[s*.24,s*.32,s*.123],blue?vein:0xffd971,0,0)
 for(const sign of sides){
    for(let i=0;i<8;i++){
       const Y0=-.83+i*.212
       const ps=[[.91,Y0],[1.5+i*.13,Y0+.16],[2.47+i*.36,Y0+.71+i*.128],
         [2.16+i*.353,Y0+.39+i*.124],[1.5+i*.12,Y0-.03]]
       const p=ps.map(([u,v],j)=>g.point([x+s*u*sign,Y+v*s,z+s*(j===1?-.19:.01)],i%2?gold:leaf,.62+.077*j))
       for(let j=1;j<4;j++)g.faces.push(p[0],p[j],p[j+1])
       g.beam([x+s*sign*.91,Y+Y0*s,z+.09*s],[x+s*sign*(2.16+i*.35),Y+s*(Y0+.39+i*.124),z+.06*s],.086*s,patina,.015*s,4)
    }
 }
 for(let i=0;i<5;i++){
    const x0=x+(i-2)*s*.217
    g.beam([x0,Y-s*.88,z],[x0,Y-s*(1.38+.17*(2-abs(i-2))),z],s*.134,i===2?leaf:gold,.016*s,4)
 }
}
function column(parts,X,Z,seed,order=0){
 const {stone:q,gold:g,aged:a,lamp:l,contact:f}=parts
 const color=order?0x777d6b:0x8d8d72,w=order?1.37:1.54
 const H=order?17.14:21.6
 const d=[X,y,Z]
 stain(parts,X,Z,3.29,3.52)
 stone(q,d,4.37,.77,4.37,slate,0,.19)
 stone(q,[X,y+.72,Z],4.18,.24,4.18,ivory)
 f.box([X,y+H*.5,Z],[4.28,H,4.28],0)
 lathe(q,d,[[.92,2.14],[1.26,1.99],[1.42,w+.3],[1.54,w],[H-2.8,w-.19],[H-2.34,w-.1],[H-2,1.96],[H,2.17]],color,12)
 for(let j=0;j<12;j++){
    const phi=(j+.5)*tau/12
    const pt=(h,r)=>[X+sin(phi)*r,y+h,Z+cos(phi)*r]
    a.beam(pt(1.54,w-.034),pt(H-2.59,w-.183),.082,slate,.067,7)
    if(!order){
       g.beam(pt(H-2.64,w),pt(H-.49,2.19),.091,patina,.229,4)
       if(j%3===0)l.egg(pt(H-1.81,2.06),[.16,.38,.16],0xffd885,2,0)
    }
 }
 for(const h of [1.29,1.57,5.33,H-.82,H-2.41]){
    const r=h<1.5||h>H-2?2.09:w+.109
    lathe(a,d,[[h-.15,r-.21],[h-.12,r],[h+.05,r],[h+.13,r-.26]],h===5.33?0x4a7263:0x988456,12)
 }
 stone(q,[X,y+H,Z],4.77,.45,4.77,ivory)
 if(!order){
    lathe(q,d,[[H+.45,2.18],[H+1.38,1.12],[44.7,1.26],[48,2.74]],slate,12)
    // Moss caught on the west face of the high stone courses.
    for(let j=0;j<3;j++){
       const a=seed*.81+j*.31,r=h=>w+(h>H-2.51?.65:0)
       const p=h=>[X+r(h)*sin(a+.17*sin(.48*h)),y+h,Z+r(h)*cos(a+.17*sin(.48*h))]
       q.tube([p(H),p(H-1.23),p(H-3.31),p(12.6),p(6+seed%5)], [.12,.18,.067,.043,.012],0x354329,5,13,j,.1)
       for(let k=0;k<8;k++)q.egg(p(H-1-j*.22-k*.4),[.38,.36,.47],k%3?0x365435:0x567341,k,0)
    }
 }
}
// Bronze braziers, raised high enough to see above the spoil heaps.
function lampstand(parts,X,Z,size=1){
 const {gold:g,lamp:l,aged:q,mist,contact:f}=parts
 stain(parts,X,Z,1.37*size,1.71*size)
 const d=[X,y,Z]
 const spin=(b,rows,c)=>lathe(b,d,rows.map(([h,r])=>[h*size,r*size]),c,10)
 spin(q,[[0,.84],[.27,.77],[.34,.62],[.48,.56],[.67,.43],[.91,.48],[1.27,.19],[2.94,.14],[3.05,.27],[3.31,.26],[3.46,.56],[3.64,.93],[3.8,.99],[3.85,.92],[3.7,.8],[3.6,0]],0x967145)
 spin(g,[[.58,.44],[.69,.51],[.8,.47],[.92,.51],[1.12,.32]],gold)
 spin(g,[[2.81,.17],[2.87,.28],[2.94,.29],[3.34,.29],[3.47,.49]],gold)
 spin(g,[[3.71,.958],[3.75,1.01],[3.84,.98]],leaf)
 spin(l,[[3.78,.77],[3.96,.58],[4.26,.29],[4.3,.03]],0xffd490)
 for(let i=0;i<6;i++){
    const p=[X+sin(i*PI/3)*.93*size,y+3.8*size,Z+cos(i*PI/3)*.93*size]
    g.beam(p,[p[0],p[1]+.62*size,p[2]],.12*size,patina,.011,5)
 }
 f.box([X,y+1.58*size,Z],[1.12*size,3.36*size,1.12*size],0)
 shaft(mist,[X,y+4.92*size,Z],[X,y+3.23*size,Z],1.62*size,1.32*size,0x482101)
}
// The arch stones sit in a thick wall. Span the area above the arch
// with cut masonry so the sky can only show through the curved opening.
function spandrel(q,x,z,r,h,width,a){
 const C=cos(a),S=sin(a)
 const point=(u,H,d)=>[x+u*C+d*S,y+H,z+d*C-u*S]
 const row=(u,v)=>{
    q.point(point(u,v,0),0x748078,.64)
    q.point(point(u,46.67,0),0x738273,.87)
    q.point(point(u,50.41,0),0x484f48,.91)
 }
 row(-width,h)
 for(let i=0;i<=28;i++){
    const t=i*PI/28
    row(-r*cos(t),h+r*sin(t))
    q.strip(3,false)
 }
 row(width,h)
 q.strip(3,false)
 for(const s of sides){
    q.box(point(0,h+r+4.11,s*.25),[width*2,.93,.73],slate,a)
    q.box(point(0,h+r+4.46,s*.49),[width*2,.37,.85],ivory,a)
 }
}
function galleries(p,R){
 const {stone:q,aged:a,contact:f,gold:g,lamp:l,mist}=p
 // A ring of vaults. Visitors entering by any of the side doors can
 // follow the turquoise floor ribbon round to the central arch.
 for(let j=-3;j<=3;j++){
    const ang=j*spoke
    for(const s of sides){
       const t=ang+s*.057
       const [x,,z]=rim(t,286.37,y)
       column(p,x,z,4+j+s,true)
       const [u,,w]=rim(ang+s*.041,290.17,y)
       lampstand(p,u,w,1.03)
    }
    const center=rim(ang,286.37,y)
    arch(q,...center,14.77,1.84,16.47,3.46,0x9a987e,-ang)
    spandrel(q,center[0],center[2],15.31,16.47,30.32,-ang)
    const p0=rim(ang,296.5,y+46)
    shaft(mist,p0,rim(ang+.024,272,y),3.11,9.68,0x171f1a)
    if(j){
       // Carved recesses behind the lateral doors.
       const pos=(u,h,d)=>[u*cos(ang)+d*sin(ang),y+h,u*sin(ang)-d*cos(ang)]
       alcove(p,j,pos)
       arch(q,...pos(0,0,267.35),9.8,2,12.12,3.08,slate,-ang)
       for(const s of sides){
          stone(q,pos(s*15,0,271),5.88,3,4.61,0x756b58,-ang)
          f.box(pos(s*15,1.53,271),[5.7,3.06,4.58],0,-ang)
       }
       for(let i=0;i<7;i++){
          const side=i%2?1:-1
          const [x,,z]=pos(side*(3.41+1.99*(i>>1)),.14,272.86+R(-.36,.71))
          urn(p,x,y,z,R(.59,1.48),i+abs(j))
       }
    }
 }
 for(let i=-56;i<56;i++){
    const ang=i*spoke/16,mid=ang+spoke/32
    for(const d of [279,282.77]){
       const point=t=>rim(t,d,y+.016)
       a.beam(point(ang),point(ang+spoke/16),.076,patina,.077,5)
       if(i%2===0)l.beam(point(mid),point(ang+spoke/16),.037,vein,.038,5)
    }
 }
 // Ribbed portico, then an abruptly taller nave.
 arch(q,0,y,-268.81,13.48,2.79,15.86,3.62,ivory)
 spandrel(q,0,-268.81,14.32,15.86,41.98,0)
 for(const s of sides){
    const x=14.61*s
    for(let j=0;j<5;j++){
       const z=-269.86+j*18
       column(p,x,z,j+2*s)
       if(j<4)arch(q,x,y+18.24,z+9,7.54,2.42,2.88,3.13,0x9e9273,PI*.5,17)
       column(p,34.47*s,z,12+j,true)
       if(j<4)arch(a,41.17*s,y,z+9,6.8,2.3,11.17,2.46,0x657061,PI*.5,17)
       lampstand(p,s*8.91,z+3.77,j===2?1.24:.86)
    }
    for(const d of [2.86,3.24,5.65]){
       a.box([s*d,y+.009,-233.68],[d===3.24?.32:.087,.038,74.12],d===3.24?0x624532:patina)
    }
    for(let j=0;j<35;j++){
       const z=-268+j*2
       stone(g,[s*3.24,y+.033,z],.164,.017,.164,gold,PI/4,.006)
       if(j%2===0)l.box([s*2.88,y+.029,z],[.052,.02,.84],vein)
    }
 }
 for(let i=1;i<=3;i++){
    const z=-269.86+i*18
    arch(a,0,y+20.96,z,13.29,2.16,8.1,2.38,0x6d7869)
    for(let k=0;k<3;k++)
       shaft(mist,[R(-12,-4),y+43,z+2*k],[R(-1,13),y-.13,z-6.1+k],1.78+k,5.7+k,0x110e08)
    for(const r of [1.53,2.02,2.18])hoop(a,[0,y+.036,z],r,.043,patina,40,true)
    for(let j=0;j<8;j++){
       const t=j*PI/4
       for(const s of sides){
          const k=q.point([sin(t)*1.44,y+.037,z+1.44*cos(t)],0xffd064)
          q.point([sin(t+.39*s)*.41,y+.037,z+.41*cos(t+.39*s)],s===1?0xd5954f:0xb87938)
          q.point([0,y+.037,z],0x97754a)
          q.faces.push(k,k+1,k+2)
       }
    }
 }
 arch(q,0,y,-202.5,7.39,1.67,11.72,2.63,slate)
 for(const s of sides){
    for(let j=0;j<4;j++){
       const X=s*(9.7+j*2.04),H=18.42-j*2.58
       stone(q,[X,y,-203],1.85,H,3.4,0x7a7e65)
       lathe(g,[X,y+H,-203],[[0,.74],[.4,1.18],[.71,.48],[3.1,.027]],gold,8)
    }
    l.box([s*7.73,y+5.3,-203.95],[.12,10.23,.12],vein)
    f.box([13*s,y+7,-203],[10.47,14,3.54],0)
 }
 sunbird(p,0,y+24.72,-204.43,3.53,true)
 for(const s of sides)shaft(mist,[s*4.28,y+34.27,-202.92],[s*2.19,y+.5,-237],1.67,4.76,0x0c0a04)
}
// The contents predate the quay. Footed drinking cups, amphorae, tall
// censers and inlaid cases have distinct outlines from a child's height.
const profiles=[
 [[0,.35],[.14,.36],[.24,.17],[.52,.12],[.62,.35],[.92,.66],[1.4,.76],[1.66,.55],[1.78,.34],[2.1,.3],[2.24,.51],[2.34,.52],[2.32,.44],[2.16,.23],[1.89,.17],[1.87,0]],
 [[0,.36],[.05,.39],[.11,.29],[.18,.094],[.46,.065],[.53,.17],[.63,.12],[.84,.49],[1.12,.55],[1.25,.52],[1.26,.45],[1.05,.47],[.91,.33],[.83,0]],
 [[0,.55],[.17,.53],[.24,.39],[.59,.96],[.89,.93],[1.08,.71],[1.23,.55],[1.28,.83],[1.39,.82],[1.4,.71],[1.18,.44],[1,0]],
 [[0,.41],[.17,.5],[.33,.29],[.61,.38],[.68,.5],[1.18,.31],[1.22,.39],[1.31,.22],[1.79,.12],[1.87,.28],[2.14,.48],[2.2,.51],[2.22,.41],[2,.19],[1.94,0]]
]
function urn(p,x,h,z,s,i){
 const {gold:g,aged:q}=p
 const k=i%4,profile=profiles[k],d=[x,h,z],type=i%7
 if(h===y){
    if(Math.hypot(x,z)>269.32)d[1]=h-=.027
    const [height]=profile[k===0?11:k===1?9:k===2?9:11]
    const w=[.69,.43,.859,.478][k]*s
    stain(p,x,z,w*1.62,w*1.84)
    if(height*s>.34)lathe(p.contact,d,[[0,w*.84],[height*s,w],[height*s,0]],0,9)
 }
 const wash=[green,gold,0xc37923,0xc79949,0xcfa051,0x8b5332,leaf][type]
 const spin=(object,rows,c)=>lathe(object,d,rows.map(([a,r])=>[a*s,r*s]),c,s>.81?16:10)
 spin(type===0?q:g,profile,wash)
 const [H,r]=profile[k===0?10:k===1?8:k===2?7:10]
 for(const j of [2,6]){
    const [Y,R]=profile[j]
    spin(g,[[Y-.042,R],[Y-.008,R+.045],[Y+.055,R+.04],[Y+.075,R]],leaf)
 }
 if(k===0||k===2){
    for(const sign of sides){
       const a=.86*i
       const pt=(dy,dr)=>[x+cos(a)*s*dr*sign,h+dy*s,z+sin(a)*s*dr*sign]
       g.tube([pt(H-.12,r*.81),pt(H+.06,1.06),pt(H-.39,1.23),pt(H-.9,k?.78:.68)],
          [.111,.094,.066,.1],gold,6,12,i,.032)
    }
 }
}
function coffer(p,x,Z,angle,s,open){
 const {aged:b,gold:g,contact:f}=p
 const pt=(u,h,d)=>[x+(u*cos(angle)+d*sin(angle))*s,y+h*s,Z+(d*cos(angle)-u*sin(angle))*s]
 const box=(q,u,h,d,w,H,l,c)=>q.box(pt(u,h,d),[w*s,H*s,l*s],c,angle)
 stain(p,x,Z,s*2.17,s*1.42,angle)
 box(f,0,.63,0,2.61,1.24,1.62,0)
 box(b,0,.66,0,2.51,1.15,1.54,0x643f30)
 for(const h of [.12,.25,1.06,1.22])box(g,0,h,0,2.73,.073,1.68,patina)
 for(const u of [-1.19,-.69,0,.69,1.19]){
    box(g,u,.66,0,.095,1.21,1.71,gold)
    for(const d of [-.873,.873])for(const h of [.32,.98])
       g.egg(pt(u,h,d),[s*.044,s*.048,s*.045],leaf,4,0)
 }
 for(const d of sides){
    box(g,0,.92,.89*d,.44,.36,.12,patina)
    b.egg(pt(0,.95,.96*d),[.061*s,.114*s,.061*s],red,1,0)
 }
 const lid=(u,t,r)=>{
    const X=Math.cos(t)*.791*r,Y=Math.sin(t)*.49*r
    const height=open?1.23+.94*(X+.8)+.31*Y:1.23+Y
    const depth=open?-.8+.31*(X+.8)-.94*Y:X
    return pt(u,height,depth)
 }
 for(let i=0;i<10;i++){
    const t=i*PI/9
    for(const u of [-1.27,1.27])f.point(lid(u,t,1.21),0)
    if(i)f.strip(2,false)
    b.beam(lid(-1.27,t,1),lid(1.27,t,1),s*.131,invert[i%3],s*.131,7)
 }
 for(const u of [-1.23,-.71,0,.71,1.23]){
    g.tube(Array.from({length:10},(_,j)=>lid(u,PI*j/9,1.23)),[s*.086,s*.086],gold,6,13,0,0)
 }
 if(open){
    for(let i=0;i<9;i++)g.egg(pt(Math.cos(i*2)*.81,1.22,.17*sin(i*7)),[s*.42,s*(.21+i*.022),s*.35],
      i%4===0?red:i%3===0?green:leaf,i,0)
    for(let i=0;i<32;i++){
       const k=i/31
       g.egg(pt(.68-.53*k+.096*cos(k*7),1.4-.87*k**3,.57+.42*sin(k*2.28)),[s*.049,s*.049,s*.049],0xffecc2,3,0)
    }
 }
}
function diadem(q,x,h,z,s){
 lathe(q,[x,h,z],[[0,.55],[.08,.56],[.16,.56],[.41,.65],[.45,.58],[.07,.48],[.04,.55]].map(([Y,r])=>[s*Y,s*r]),gold,18)
 for(let i=0;i<10;i++){
    const a=i*tau/10,X=x+s*.65*sin(a),Z=z+s*.65*cos(a)
    q.beam([X,h+s*.38,Z],[X,h+s*(i%2?.64:.84),Z],.149*s,leaf,.029*s,4)
    q.egg([x+s*.583*sin(a),h+s*.28,z+s*.583*cos(a)],[s*.091,s*.121,s*.091],i%2?0x217a7d:0xbb1e26,a,0)
 }
}

function mound(p,x,z,w,H,d,R,seed){
 const {gold:g}=p
 stain(p,x,z,w*1.27,d*1.19,0,.91)
 const point=(a,t)=>{
    const k=1+.089*cos(a*3+seed)+.043*sin(11*a+t)
    const h=H*(1-t**1.56)*(1.+.093*sin(7*a+1.61*seed)*t+.057*cos(24*t+9*a)*t-.19*t)
    return [x+w*sin(a)*t*k,y+max(.016,h),z+d*cos(a)*t*k]
 }
 const tones=[0xa3651b,0xbd7d20,0xe6951c,0xe7b231,0xffe359,0xffd569]
 for(let j=0;j<=11;j++){
    for(let i=0;i<38;i++){
       const k=R(0,4.91)
       p.coins.point(point(i*tau/38,j/11),tones[Math.floor(k)],.5+.21*R())
    }
    if(j)p.coins.strip(38)
 }
 // The visible bank itself is surveyed. It remains climbable all
 // the way to the irregular rim, even around a broken lower ledge.
 for(let j=0;j<Math.floor(7*w*d+106);j++){
    const a=R(0,tau),t=Math.sqrt(R(.02,1.29)),s=R(.037,.142)
    const [u,h,v]=point(a,t)
    const tilt=R(-.45,.45)
    const c=tones[Math.floor(R(0,5.99))]
    for(let i=0;i<6;i++){
       const b=i*tau/6,dx=cos(b)*s,dz=sin(b)*s
       const k=g.point([u+dx,h+s*.34+tilt*dx,v+dz],c,i<4?1:.66)
       if(i>=2)g.faces.push(k-i,k-1,k)
    }
 }
 for(let j=0;j<14;j++){
    const [u,h,v]=point(j*2.4,R(.04,1.08))
    const size=R(.27,.82)
    if(j%6===1)diadem(g,u,h,v,size)
    else urn(p,u,h-size*.16,v,size,j+seed)
 }
}
// A few spilled chains and lidded stacks have a real silhouette at
// ankle height. The broad banks use the engraved fragment treatment.
function spill(p,x,z,angle,seed){
 const R=rng(43841+seed),{gold:g,aged:b}=p
 const pt=(u,h,v)=>[x+u*cos(angle)+v*sin(angle),y+h,z+v*cos(angle)-u*sin(angle)]
 const pigments=[0xe9b848,0xb76e25,0xeba64b,0xe5d09e]
 for(let k=0;k<34;k++){
    const u=R(-1.14,.96),v=R(-.42,.48)+.21*sin(4*u)
    const n=k<3?3+Math.floor(R(0,7)):1
    const [px,,pz]=pt(u,0,v)
    const a=R(-1,1),r=R(.048,.095)
    for(let i=0;i<n;i++){
       const dy=.017*i,c=pigments[(k+i)%4],d=r*.87
       const centre=g.point(pt(u,dy+.029,v),c,.89)
       for(let j=0;j<=8;j++){
          const t=tau*j/8,cx=sin(t),cz=cos(t),rise=dy+.03+cx*.007*a
          const b=g.point(pt(u+d*cx,rise,v+d*cz),c,1.31)
          g.point(pt(u+r*cx,rise-.009,v+r*cz),c,.74)
          g.point(pt(u+r*cx,rise-.028,v+r*cz),c,.49)
          if(j)g.faces.push(centre,b-3,b,b-3,b-2,b,b,b-2,b+1,b-2,b-1,b+1,b+1,b-1,b+2)
       }
    }
    if(n>1)stain(p,px,pz,r*1.46,r*1.68)
 }
 for(let j=0;j<=28;j++){
    const t=j*.173
    const u=.273*(1.07+cos(t)),v=.458*sin(t)-.37
    const r=j===28?.097:.039
    const jewel=j===28?(seed%2?0xaf242c:0x11636d):0xe9d79f
    const q=j===28?b:g
    q.egg(pt(u,r+.012,v),[r,r,r*1.13],jewel,j,0)
 }
}

export function treasury(p){
 for(const [j,[x,z,a]] of [[3.92,-264.5,-.73],[-4.09,-239,.14],[4.31,-252,.86],[-5.11,-231,.58]].entries())spill(p,x,z,a,j)
 const R=rng(4321)
 galleries(p,R)
 for(const [i,[x,z,w,h,d]] of [
   [-11.71,-264,6.63,2.6,5.64],[12.57,-260,6.34,3.24,6.7],
   [11.91,-244,7.57,2.76,7.42],[-15.71,-243,8.98,4.21,8.04],
   [-10.17,-228,6.02,2.16,5.62],[14.56,-226,8.41,4.56,7.57],
   [22.83,-211.34,7.11,3.1,5.76],[-22,-211,7.42,3.45,5.9],
   [29.48,-241.82,5.74,2.6,9.6],[-32.32,-232.4,6.07,3.51,7.5]
 ].entries())mound(p,x,z,w,h,d,R,i)
 for(const [x,z,a,s,open] of [[5.18,-266,.39,.82,true],[-5.08,-255,-.73,.91,false],
    [5.84,-251,2.49,1,true],[-6.42,-238,-.56,.82,true],[-4.87,-232,.36,.71,true],
    [6.41,-229,-.42,1.11,false],[7,-220,.34,.88,true],[33,-256,.32,1.28,false],
    [-22.73,-217,.63,.91,true],[23.18,-222,-1.65,1.1,true]])coffer(p,x,z,a,s,open)
 for(let j=0;j<14;j++){
    const s=j%2?1:-1
    const x=s*R(4.81,6.21),z=-264+j*3.87
    urn(p,x,y,z,R(.29,.84),j)
    if(j%3===0)diadem(p.gold,x-s*.88,y,z-.8,.51)
 }
}
