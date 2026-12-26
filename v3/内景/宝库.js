import {alcove} from './六龛.js'
import {meridian,globe} from './浮城仪.js'
import {rng} from '../../v2/造型.js'
import {sin,cos,PI,tau,abs,max,min} from './造型.js'
import {dock as y,spoke,rim,naveZ} from './地脉.js'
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
 const spin=(b,rows,c)=>lathe(b,d,rows.map(([h,r,col])=>[h*size,r*size,col]),c,15)
 spin(q,[[0,.84],[.27,.77],[.34,.62],[.48,.56],[.67,.43],[.91,.48],[1.27,.19],[2.94,.14],[3.05,.27],[3.31,.26],[3.46,.56],[3.64,.93],[3.8,.99],[3.85,.92],[3.7,.8],[3.6,0]],0x967145)
 spin(g,[[.58,.44],[.69,.51],[.8,.47],[.92,.51],[1.12,.32]],gold)
 spin(g,[[2.81,.17],[2.87,.28],[2.94,.29],[3.34,.29],[3.47,.49]],gold)
 spin(g,[[3.71,.958],[3.75,1.01],[3.84,.98]],leaf)
 const enamel=size>1?0x26706a:0x843329
 spin(q,[[.34,.638],[.392,.627],[.415,.604,enamel],[.458,.583,enamel],[.481,.583]],gold)
 spin(q,[[1.13,.293],[1.22,.242],[1.37,.214,enamel],[1.46,.19],[1.492,.193],[1.52,.158]],gold)
 spin(g,[[2.66,.159],[2.7,.215],[2.74,.164],[2.81,.162]],patina)
 spin(q,[[2.955,.296],[2.987,.307,enamel],[3.233,.307,enamel],[3.27,.296]],gold)
 spin(l,[[3.762,.767,0xfa8023],[3.99,.636],[4.31,.391,0xffefc3],[4.46,.118]],0xffb446)
 spin(g,[[4.396,.182],[4.455,.231],[4.497,.234],[4.57,.089],[4.712,.033],[4.733,0]],patina)
 // Copper ribs cup the warm glass. Narrow flutes catch the lamp on
 // the stem and continue into the five chips of coloured enamel.
 for(let i=0;i<5;i++){
    const a=tau*i/5
    const point=(h,r,u=0)=>[X+sin(a+u)*r*size,y+h*size,Z+cos(a+u)*r*size]
    g.beam(point(1.42,.185),point(2.71,.16),.028*size,gold,.014*size,5)
    g.egg(point(3.102,.305),[.061*size,.094*size,.061*size],leaf,a,0)
    g.tube([point(3.744,.937),point(3.931,.838),point(4.173,.776),
       point(4.381,.521),point(4.452,.193)],[.081*size,.036*size,.024*size],gold,6,9,0,0)
    for(const s of sides){
       g.tube([point(3.761,.943,.46*s),point(3.881,.954,.255*s),
          point(4.173,.776)],[.019*size,.042*size,.021*size],patina,5,5,0,0)
    }
    g.egg(point(4.168,.818),[size*.059,size*.076,size*.059],enamel,a,0)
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
       const z=naveZ(j)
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
    const z=naveZ(i)
    arch(a,0,y+20.96,z,13.29,2.16,8.1,2.38,0x6d7869)
    for(let k=0;k<3;k++)
       shaft(mist,[R(-12,-4),y+43,z+2*k],[R(-1,13),y-.13,z-6.1+k],1.78+k,5.7+k,0x110e08)
    // The compass and its metal rings are inlaid in the walking slab (lapidary).
 }
 arch(q,0,y,-202.5,7.39,1.67,11.72,2.63,slate)
 spandrel(q,0,-202.16,7.71,11.72,9.93,0)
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
 const wash=[green,0x913c2b,0x8d5127,0xb79150,0xba842c,0x542e25,0x21616b][type]
 const spin=(object,rows,c)=>lathe(object,d,rows.map(([a,r])=>[a*s,r*s]),c,s>.57?26:18)
 spin(type===0?q:g,profile,wash)
 const [H,r]=profile[k===0?10:k===1?8:k===2?7:10]
 for(const j of [2,6]){
    const [Y,R]=profile[j]
    spin(g,[[Y-.042,R],[Y-.008,R+.045],[Y+.055,R+.04],[Y+.075,R]],leaf)
 }
 if(s>.433){
    const [Y,r]=profile[k===0?6:k===1?8:k===2?4:9]
    // Incised bronze neck, interrupted along the handle line.
    spin(g,[[Y-.036,r*.974],[Y-.019,r+.017],[Y+.035,r+.026],[Y+.066,r*.966]],patina)
    for(let j=0;j<16;j++){
       const a=tau*j/16
       const d=(r+.015)*s
       g.egg([x+sin(a)*d,h+Y*s,z+cos(a)*d],[s*.032,s*(j%2?.037:.075),s*.031],j%4?leaf:0x107577,j,0)
    }
    // Follow the vessel's profile so the enamel and metal rim meet
    // the shoulder even when the vessel is leaning down the bank.
    const throat=[8,8,5,8][k],a=profile[throat-1],b=profile[throat]
    const band=(t,lip)=>[(a[0]+(b[0]-a[0])*t),(a[1]+(b[1]-a[1])*t)+lip]
    spin(g,[band(.11,0),band(.17,.02),band(.72,.02),band(.79,0)],type%2?0x104450:0x622429)
    for(const t of [.16,.71])spin(g,[band(t-.057,.017),band(t,.039),band(t+.065,.019)],gold)
    const [height,rad]=band(.44,.029)
    for(let j=0;j<10;j++){
       const a=j*tau/10
       const P=(u,v,dr)=>[x+s*(rad+dr)*sin(a+u),h+s*(height+v),z+s*(rad+dr)*cos(a+u)]
       const span=(b[0]-profile[throat-1][0])*.147
       const A=g.point(P(-.116,0,0),patina),B=g.point(P(.116,0,0),gold)
       const C=g.point(P(0,-span,0),gold),D=g.point(P(0,span,0),leaf)
       const E=g.point(P(0,0,.071),j%2?leaf:0xffebe0)
       g.faces.push(A,C,E,C,B,E,B,D,E,D,A,E)
    }
 }
 if(k===0||k===2){
    for(const sign of sides){
       const a=.86*i
       const pt=(dy,dr)=>[x+cos(a)*s*dr*sign,h+dy*s,z+sin(a)*s*dr*sign]
       const edge=k?.566:.51
       const curl=[pt(H-.062,r*.876),pt(H+.051,r+.154),pt(H-.107,1.073),pt(H-.351,1.17),
          pt(H-.648,1.03),pt(H-.83,edge+.097),pt(H-.908,edge)]
       g.tube(curl,[.084,.071,.064,.055,.039,.073,.087].map(w=>s*w),gold,8,18,i,.018)
       g.egg(curl[1],[.085*s,.084*s,.085*s],leaf,i,1)
       g.egg(curl[3],[.076*s,.086*s,.075*s],green,i,1)
    }
 }
}
function pearl(g,at,r,kind=0){
 const lower=kind?0x2b495b:0xac7454
 const shell=kind?0x1b9393:0xffe2b1
 lathe(g,at,[[-r,.009*r,lower],[-.74*r,.69*r,lower],[-.28*r,.96*r,shell],
    [.32*r,.96*r,shell],[.79*r,.64*r,kind?0x68c0b7:0xfff6dd],[r,0,0xffefcb]],shell,10)
}
// The stones have a table, a bevel and a dark pavilion. Keep the
// facets separate to catch a single glint as the camera passes.
function jewel(q,[x,y,z],r,a,c){
 const point=(i,t,h,light)=>{
    const u=cos(i*PI/4)*r*t*1.24,v=sin(i*PI/4)*r*t*.893
    return q.point([x+u*cos(a)+v*sin(a),y+h*r,z-u*sin(a)+v*cos(a)],c,light)
 }
 for(let i=0;i<8;i++){
    const gleam=.59+.64*(.5+.5*sin(i*4.973+a))
    const A=point(i,1,0,gleam),B=point(i+1,1,0,gleam)
    const C=point(i+.5,.611,.573,gleam*1.62)
    q.faces.push(A,B,C,B,point(i+1.5,.611,.573,gleam),C)
    q.faces.push(point(i,1,0,.19),point(0,0,-.607,.37),point(i+1,1,0,.42))
    q.faces.push(point(i+.5,.612,.573,1.36),point(i+1.5,.612,.573,1.36),point(0,0,.573,1.36))
 }
}
export function coffer(p,x,Z,angle,s,open){
 const {aged:b,gold:g,contact:f}=p
 const pt=(u,h,d)=>[x+(u*cos(angle)+d*sin(angle))*s,y+h*s,Z+(d*cos(angle)-u*sin(angle))*s]
 const box=(q,u,h,d,w,H,l,c)=>q.box(pt(u,h,d),[w*s,H*s,l*s],c,angle)
 stain(p,x,Z,s*2.17,s*1.42,angle)
 box(f,0,.63,0,2.61,1.24,1.62,0)
 if(!open)box(b,0,.64,0,2.515,1.178,1.54,0x321c1c)
 else{
    box(b,0,.486,0,2.515,.876,1.54,0x321c1c)
    for(const s of sides){
       box(b,0,1.048,s*.748,2.49,.341,.083,0x4f2024)
       box(b,s*1.225,1.048,0,.08,.341,1.531,0x6c2a26)
       box(g,0,1.22,s*.768,2.712,.073,.144,patina)
       box(g,s*1.271,1.22,0,.188,.073,1.57,patina)
       for(const h of [1.17,1.26]){
          box(g,0,h,s*.726,2.513,.016,.037,gold)
          box(g,s*1.205,h,0,.044,.016,1.408,gold)
       }
    }
 }
 for(const side of sides){
    for(const d of sides){
       box(g,side*1.15,.081,d*.653,.259,.15,.261,patina)
       box(b,side*1.15,.029,d*.653,.266,.058,.265,0x302520)
    }
    // Set dark planks inside the metal case and wrap the straps over
    // the end grain. A heavy hinged pull hangs on each short side.
    for(let k=0;k<5;k++){
       const h=.256+.204*k
       box(b,side*1.263,h,0,.038,.193,1.501,invert[(k+1)%3])
       box(b,0,h,side*.776,2.45,.193,.038,invert[k%3])
    }
    for(const z of [-.681,.681]){
       box(g,1.301*side,.666,z,.056,.953,.093,patina)
       for(const h of [.343,.648,.958])g.egg(pt(1.338*side,h,z),[.032*s,.037*s,.036*s],leaf,z,0)
    }
    for(const h of [.312,.98])box(g,side*1.292,h,0,.023,.027,1.299,gold)
    const pull=(a,d=.23)=>pt(side*1.392,.719-.225*sin(a),d*cos(a))
    for(const k of sides){
       box(g,1.338*side,.72,k*.23,.159,.157,.151,patina)
       g.egg(pt(side*1.414,.72,k*.23),[.06*s,.055*s,.052*s],leaf,k,1)
    }
    g.tube(Array.from({length:13},(_,j)=>pull(j*PI/12)),[s*.026,s*.041,s*.027],gold,8,16,0,0)
    const stone=pt(1.346*side,.731,0)
    g.egg(stone,[.057*s,.174*s,.142*s],gold,angle,0)
    g.egg(pt(1.397*side,.731,0),[.044*s,.119*s,.102*s],green,angle,0)
 }
 for(const h of open?[.12,.25]:[.12,.25,1.06,1.22])box(g,0,h,0,2.73,.073,1.68,patina)
 for(const u of [-1.19,-.69,0,.69,1.19]){
    if(open){
       for(const d of sides)box(g,u,.66,.773*d,.095,1.21,.168,gold)
    }else box(g,u,.66,0,.095,1.21,1.71,gold)
    for(const d of [-.873,.873])for(const h of [.32,.98])
       g.egg(pt(u,h,d),[s*.044,s*.048,s*.045],leaf,4,0)
 }
 for(const d of sides){
    box(g,0,.92,.89*d,.44,.36,.12,patina)
    b.egg(pt(0,.95,.96*d),[.061*s,.114*s,.061*s],red,1,0)
    box(g,0,.772,.951*d,.246,.461,.071,gold)
    box(b,0,.773,.993*d,.163,.323,.04,0x452620)
    for(const sign of sides){
       const jewel=sign===1?0x115c71:0x982634
       for(const u of [.346,.941]){
          const step=u===.346?.207:.129
          const P=(k,h,r)=>pt((u+k)*sign,.641+h,.803*d+r*d)
          const D=[P(-step,0,0),P(0,.244,0),P(step,0,0),P(0,-.244,0)]
          for(let k=0;k<4;k++)g.beam(D[k],D[(k+1)%4],.017*s,patina,.021*s,5)
          const a=g.point(P(-step*.633,0,.003),0x321d24),c=g.point(P(step*.633,0,.003),0x321d24)
          const e=g.point(P(0,.158,.003),jewel),f=g.point(P(0,-.158,.003),jewel)
          const o=g.point(P(0,0,.044),jewel,1.53)
          g.faces.push(a,e,o,e,c,o,c,f,o,f,a,o)
          g.egg(P(0,0,.056),[.04*s,.043*s,.04*s],leaf,angle,0)
       }
    }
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
    if(i){
       const a=t-PI/9
       for(const r of [.872,1.116]){
          for(const k of [-1.27,1.27]){
             b.point(lid(k,a,r),invert[i%3],.82)
             b.point(lid(k,t,r),invert[i%3])
          }
          b.strip(2,false)
       }
       for(const u of [-1.268,1.268]){
          for(const k of [a,t])for(const r of [.87,1.119])g.point(lid(u,k,r),patina)
          g.strip(2,false)
       }
    }
 }
 // The bands have flat, darkened undersides seated directly against
 // the lid. Share the stave angles so grazing views show no sky gap.
 const band=[[-.072,1.089],[-.072,1.184],[-.053,1.218],[.053,1.218],[.072,1.184],[.072,1.089]]
 for(const u of [-1.218,-.696,0,.696,1.218]){
    for(let i=0;i<=9;i++){
       const t=i*PI/9
       for(const [du,r] of band)g.point(lid(u+du,t,r),r<1.16?patina:gold)
       if(i)g.strip(band.length)
    }
    for(const k of [0,9]){
       const o=g.point(lid(u,k*PI/9,1.166),gold)
       for(const [du,r] of band)g.point(lid(u+du,k*PI/9,r),patina)
       for(let i=0;i<band.length;i++)g.faces.push(o,o+i+1,o+(i+1)%band.length+1)
    }
    for(const k of [1,4,8])g.egg(lid(u,k*PI/9,1.213),[s*.029,s*.031,s*.032],leaf,k,0)
 }
 if(!open)for(const side of sides){
    // Fan inlay on the closed end boards. The raised cases retain
    // their hollow ends so they clear the trays and velvet lining.
    const U=side*1.273
    for(let i=0;i<9;i++){
       const c=invert[i%3],a=b.point(lid(U,0,0),c,.37)
       b.faces.push(a,b.point(lid(U,i*PI/9,1.103),c),b.point(lid(U,(i+1)*PI/9,1.103),c))
    }
    for(const r of [.804,.932]){
       const line=Array.from({length:16},(_,i)=>lid(U*1.011,i*PI/15,r))
       g.tube(line,[s*.021,s*.016,s*.021],r<.9?gold:patina,5,15,0,0)
    }
    for(let i=1;i<8;i++){
       g.beam(lid(U*1.009,PI*i/8,.24),lid(U*1.009,PI*i/8,i%2?.598:.727),.025*s,gold,.009*s,5)
    }
    g.egg(pt(1.309*side,1.302,0),[.062*s,.145*s,.14*s],gold,angle,1)
    g.egg(pt(1.355*side,1.307,0),[.052*s,.113*s,.103*s],green,angle,1)
 }
 if(open){
    // Nothing spans an open case. The rim surrounds a low velvet
    // lining and an uneven drift whose slope also supports each coin.
    box(b,0,.926,0,2.426,.041,1.436,0x581b22)
    const cast=rng(441+Math.floor(x*151)),side=cast(-.334,.37),offset=cast(-.145,.037)
    const bank=(u,v)=>{
       const soft=Math.max(0,1-(u/1.223)**2)*Math.max(0,1-(v/.718)**2)
       const hill=Math.exp(-1.74*(u-side)**2-4.91*(v-offset)**2)
       return .953+soft*(.291+.309*hill+.037*sin(6.57*u+7.18*v)+.039*cos(13*v-3*u))
    }
    const tones=[0x93561d,0xc48623,0xdfb149,0xfbcd61,0xffde83]
    for(let i=0;i<=16;i++){
       const d=i*.089-.712
       for(let j=0;j<=24;j++){
          const u=(j-12)*.101
          g.point(pt(u,bank(u,d),d),tones[Math.floor(cast(0,4.99))],.22+.59*cast()*min(1,(.718-abs(d))*7))
       }
       if(i)g.strip(25,false,true)
    }
    for(let i=0;i<214;i++){
       const u=cast(-1.146,1.146),v=cast(-.619,.619)
       const r=min(cast(.061,.131),.705-abs(v),1.211-abs(u))
       const gradient=(a,b)=>(bank(u+a,v+b)-bank(u-a,v-b))/(2*r)
       const dx=gradient(r,0),dz=gradient(0,r)
       const steep=1/Math.hypot(1,dx,dz)
       const tmin=Math.min(.72-abs(v),1.22-abs(u))
       const c=tones[Math.floor(cast(tmin<.167?0:1,tmin<.167?2.74:4.99))]
       const slopeX=dx*cos(angle)+dz*sin(angle),slopeZ=dz*cos(angle)-dx*sin(angle)
       mint(g,pt(u,bank(u,v)-.007+cast(0,.012),v),s*r*steep,c,slopeX+cast(-.108,.105),slopeZ+cast(-.111,.128),i-angle,10)
    }
    const stones=[]
    for(let i=0;i<43&&stones.length<12;i++){
       const r=cast(.075,.16),u=cast(-1.01,1.01),d=cast(-.369,.45)
       if(stones.some(([x,z,q])=>Math.hypot(x-u,z-d)<(r+q)*1.024))continue
       if(d>.17&&abs(u-.7)<r+.081)continue
       stones.push([u,d,r])
       jewel(g,pt(u,bank(u,d)+.133*r,d),s*r,angle+i,
         [0xbd1924,0x147561,0x164e94,0xebaf60,0x993870][stones.length%5])
    }
    // The inside of the curved lid still has a beaten sun and wings.
    // All of the strips are fitted to the inner stave radius.
    for(const u of [-1.17,-.837,.837,1.17]){
       const arc=Array.from({length:15},(_,j)=>lid(u,PI*j/14,.792))
       g.tube(arc,[s*.019,s*.027,s*.023],patina,5,15,0,0)
       for(let k=1;k<14;k+=3)g.egg(lid(u,k*PI/14,.737),[s*.029,s*.027,s*.024],leaf,4,0)
    }
    for(let k=0;k<2;k++){
       const curve=Array.from({length:27},(_,j)=>lid((.231+.078*k)*sin(j*tau/26),1.42+.44*cos(j*tau/26)*(.81+.19*k),.741))
       g.tube(curve,[s*.019,s*.013],k?patina:leaf,5,27,0,0)
    }
    for(const sign of sides)for(let i=0;i<5;i++){
       const p=1.083+.164*i
       g.beam(lid(.318*sign,p,.757),lid((.558+.052*i)*sign,p+.096,.762),s*.025,i%2?patina:leaf,.009*s,5)
    }
    g.egg(lid(0,1.42,.749),[s*.139,s*.145,s*.119],green,0,1)
    for(const u of [-.93,.93]){
       g.beam(pt(u-.167,1.255,-.813),pt(u+.167,1.255,-.813),.067*s,patina,.067*s,9)
    }
    // A pendant strands over the lip. Space pearls by arc length,
    // including the quarter turn before the chain falls vertically.
    const row=[]
    for(let i=0;i<=32;i++){
       const k=i/32
       const u=.679-.396*k+.074*sin(k*6.)
       const v=i<16?.169+k*1.426:.882+.09*sin(min(1,(k-.5)*5.2)*PI*.5)
       const h=k<.5?max(bank(u,v)+.049,1.313-.613*(v-.762)**2):1.309-1.54*max(0,k-.53)
       row.push(pt(u,h,v))
    }
    g.tube(row,[s*.014,s*.014],patina,4,34,0,0)
    let remain=0,bead=0
    for(let i=1;i<row.length;i++){
       const A=row[i-1],B=row[i]
       const len=Math.hypot(...A.map((x,j)=>x-B[j]))
       while(remain<len){
          const r=s*(bead%6===3?.051:.045)
          pearl(g,A.map((x,j)=>x+(B[j]-x)*remain/len),r,bead++%6===3)
          remain+=s*.093
       }
       remain-=len
    }
    g.egg(row[32],[s*.088,s*.112,s*.076],gold,7,1)
    g.egg(pt(.263,.585,1.021),[s*.064,s*.081,s*.054],0x12659a,0,1)
 }
}
function diadem(q,x,h,z,s){
 for(const [y,r] of [[.09,.57],[.413,.655]])hoop(q,[x,h+s*y,z],r*s,s*.026,leaf,24,true)
 lathe(q,[x,h,z],[[0,.55],[.08,.56],[.16,.56],[.41,.65],[.45,.58],[.07,.48],[.04,.55]].map(([Y,r])=>[s*Y,s*r]),gold,18)
 for(let i=0;i<10;i++){
    const a=i*tau/10,X=x+s*.65*sin(a),Z=z+s*.65*cos(a)
    q.beam([X,h+s*.38,Z],[X,h+s*(i%2?.64:.84),Z],.149*s,leaf,.029*s,4)
    q.egg([x+s*.613*sin(a),h+s*.263,z+s*.613*cos(a)],[s*.097,s*.121,s*.091],i%2?0x197e72:0xbb1e26,a,1)
    q.egg([X,h+s*(i%2?.636:.821),Z],[s*.046,s*.06,s*.046],leaf,a,0)
 }
}

// A closed solid. Both rings use the tangent plane of the supporting
// triangle, including coins seen edge-on at the foot of a steep bank.
export function mint(q,[x,h,z],r,c,dx=0,dz=0,angle=0,n=9){
 const thick=r*.216
 let first
 for(const [w,t,f] of [[1,0,.39],[1,.76,.882],[.864,1,1.34]]){
    for(let j=0;j<n;j++){
       const a=j*tau/n+angle,u=sin(a)*r*w,v=cos(a)*r*w
       const i=q.point([x+u,h+dx*u+dz*v+t*thick,z+v],c,f*(1+.19*cos(3*a)))
       if(!j&&!t)first=i
    }
    if(t)q.strip(n)
 }
 const m=q.point([x,h+thick*.92,z],c,.736)
 for(let j=0;j<n;j++){
    const a=first+j,b=first+(j+1)%n
    q.faces.push(m,a+2*n,b+2*n)
    if(j>0&&j<n-1)q.faces.push(first,b,a)
 }
}

// A change of distance can add thousands of loose coins. Share the actual
// warped edges with both the close relief and the small static stacks.
export function silkMask(rows){
 if(!rows)return
 let l=Infinity,r=-Infinity,b=l,f=r
 for(let i=0;i<rows.length;i+=2){
    l=min(l,rows[i]);r=max(r,rows[i])
    b=min(b,rows[i+1]);f=max(f,rows[i+1])
 }
 return (x,z,coin=.115)=>{
    const margin=coin+.083
    if(x<l-margin||x>r+margin||z<b-margin||z>f+margin)return false
    for(let i=0;i<rows.length;i+=4){
       const u=x-rows[i],v=z-rows[i+1]
       const a=rows[i+2]-rows[i],c=rows[i+3]-rows[i+1]
       const t=min(1,max(0,(a*u+c*v)/(a*a+c*c)))
       if((u-a*t)**2+(v-c*t)**2<margin*margin)return true
    }
    return false
 }
}

// A folded sash winds from the shoulder of a heap to its foot. Search
// for a clear route past the vessels before cutting it to the gold below.
// The border and the tassels use the same height samples as the silk.
function brocade(p,seed,at,surface,wares){
 const b=p.aged,g=p.gold
 const azimuth=[1.37,4.12,0,1.78,0,4.92,4.33,1.64][seed]
 if(!azimuth)return
 const start=seed%2?.264:.408,end=seed%3?.912:.829
 const wine=seed===1||seed===6
 const palette=wine?[0x330f21,0x842333,0xb43637]:[0x121e34,0x134759,0x307b7b]
 const mid=(a,t)=>at(a+.092*sin(t*6.04+seed)+.134*t,start+(end-start)*t)
 const span=wine?.556:.682
 let best=azimuth,cost=Infinity
 for(let i=-9;i<=9;i++){
   const a=azimuth+i*.069
   let penalty=i*i*.0024
   for(let j=0;j<=16;j++){
      const [x,,z]=mid(a,j/16)
      for(const [u,v,,r] of wares){
         const d=Math.hypot(x-u,z-v)
         penalty+=max(0,span+r-d)**2*(.57+j/18)
      }
   }
   if(penalty<cost){best=a;cost=penalty}
 }
 const C=cos(best),S=sin(best)
 const loom=(t,u)=>{
    const [X,,Z]=mid(best,t),s=span*(1+.131*sin(13*t+seed)+.121*t)*u
    const drag=.041*sin(11*t+5*u+seed)+.047*t*u
    const x=X+C*s+S*drag,z=Z-S*s+C*drag
    const f=.5+.5*sin(9.47*u+2.42*sin(5*t+.42+u)+2*t+.63*sin(13*t-3*u))
    const k=sin(t*16.+u*2.+seed)*.5+.5
    const lift=.037+.039*(1-u**4)+(.028+.097*k)*f**1.7+
       .038*(1+cos(36*t-4*u+seed))*(.37+.63*t)+.035*u*u*sin(21*t+6*u)
    return [x,surface(x,z)+lift,z,f]
 }
 const uvs=[-1,-.961,-.913,-.889,-.81,-.768,-.69,-.643,-.535,-.4,-.241,-.11,0,.11,.241,.4,.535,.643,.69,.768,.81,.889,.913,.961,1]
 for(let k=0;k<=56;k++){
    for(const u of uvs){
       const t=k/56+(k===0?.014*cos(8*u):k===56?.016*sin(4*u):0)
       const [x,h,z,f]=loom(t,u),v=abs(u)
       const trim=v>.927||v>.69&&v<.8||k===52||k===54
       const pattern=abs(v-.42)+.099*abs(k%8-4)
       const ink=trim?0xc29754:pattern<.096?0xffd882:palette[f>.81?2:f<.25?0:1]
       b.point([x,h,z],ink,.461+.724*f)
    }
    if(k)b.strip(uvs.length,false)
 }
 // Rolled edges and a few twisted gilt threads sit on the same
 // moving cross-section as the velvet, even over the tight folds.
 const stitch=(u,t,h)=>{
    const [x,y,z]=loom(t,u)
    return [x,y+h,z]
 }
 for(const s of [-1,1]){
    const hem=Array.from({length:57},(_,i)=>stitch(s,i/56,-.007))
    b.tube(hem,[.032,.042,.037],palette[0],6,59,seed,.073)
    const braid=Array.from({length:65},(_,i)=>stitch(s*(.827+.036*cos(i*1.56)),i/64,.009))
    g.tube(braid,[.012,.014],leaf,5,72,s,0)
 }
 for(const t of [.123,.342,.556,.816]){
    for(const s of [-1,1]){
       const points=Array.from({length:19},(_,i)=>{
          const a=i*PI/18
          return stitch(s*.429*sin(a)**1.47,t+.078*cos(a),.015)
       })
       g.tube(points,[.011,.019,.011],gold,5,19,seed,.023)
    }
    pearl(g,stitch(0,t,.042),.043,1)
 }
 for(let j=0;j<=19;j++){
    const u=j/9.5-1
    const path=[]
    for(let k=0;k<7;k++){
       const t=1+.016*sin(4*u)+k*(.015+.004*sin(5*j))
       path.push(stitch(u+.048*sin(k*.72+j),t,.006))
    }
    g.tube(path,[.019,.012,.024,.005],j%4?gold:leaf,5,8,j,0)
 }
 // A few seed pearls on top of the folds draw the contour from the
 // front, where the coins underneath are entirely covered.
 const onCloth=[]
 for(let j=0;j<=36;j++){
    const [x,h,z]=loom(.55+.174*cos(j*.103),.851-.0466*j)
    const r=j===18?.071:.033
    onCloth.push([x,h+.018,z])
    if(j===18)jewel(g,[x,h+.053,z],r,seed,wine?0x135852:0x9c1c22)
    else pearl(g,[x,h+r*.94,z],r,j%7===3)
 }
 g.tube(onCloth,[.011,.011],gold,4,36,0,0)
 const rows=p.coins.veils[seed]=new Float32Array(57*4)
 for(let i=0;i<=56;i++){
    const [x,,z]=loom(i/56,-1),[u,,v]=loom(i/56,1)
    rows.set([x,z,u,v],4*i)
 }
 return silkMask(rows)
}

// A tarnished orrery, half sunk in the bank. Its rolling hoops meet at
// the same pair of axle pins, with a separate glass bead on each orbit.
function orrery(p,x,h,z,s,a){
 const g=p.gold,b=p.aged,C=cos(a),S=sin(a)
 const loc=(u,v,w)=>[x+s*(u*C+w*S),h+s*v,z+s*(w*C-u*S)]
 lathe(g,[x,h,z],[[0,.444],[.12,.459],[.14,.42],[.211,.39],[.293,.189],[.473,.12],[.562,.16]].map(([v,r])=>[v*s,r*s]),patina,20)
 hoop(g,loc(0,.168,0),.428*s,.026*s,leaf,22,true)
 const hub=loc(0,1.18,0)
 b.egg(hub,[.25*s,.248*s,.25*s],0x17596a,a,2)
 for(let j=0;j<3;j++){
    const r=[.684,.568,.465][j],inc=[0,1.104,-.79][j]
    const point=t=>loc(r*cos(t),1.18+r*sin(t)*cos(inc),r*sin(t)*sin(inc))
    g.tube(Array.from({length:41},(_,i)=>point(i*tau/40)),[s*.035,s*.035],j?gold:leaf,6,42,0,0)
    const q=point(.973+j*2.07),size=s*(.082+j*.014)
    g.egg(q,[size,size,size],[0xe9bf74,0xaf2526,0x5bbfb6][j],j,1)
    if(j===0)for(let i=0;i<24;i++){
        const t=i*PI/12
        g.beam(point(t),loc(.61*cos(t),1.18+.61*sin(t),0),s*.017,patina,s*.01,4)
    }
 }
 g.beam(loc(-.82,1.18,0),loc(.82,1.18,0),s*.027,gold,s*.027,7)
 for(const sign of sides){
    g.egg(loc(.765*sign,1.18,0),[.062*s,.062*s,.062*s],leaf,0,1)
    g.tube([loc(0,.326,0),loc(sign*.419,.44,0),loc(sign*.744,.783,0),loc(sign*.761,1.198,0)],
       [.084*s,.041*s,.036*s],patina,7,19,sign,0)
 }
}
export const facets=56,rings=18
function mound(p,x,z,w,H,d,R,seed){
 const {gold:g}=p
 stain(p,x,z,w*1.27,d*1.19,0,.91)
 const tones=[0x946322,0xbd802a,0xdba238,0xf2be4a,0xffe683,0xe2cb93]
 const wares=[]
 // Low hummocks, narrow fans of spilt metal and separate ridges near
 // the lip interrupt the old smooth cone. The centre remains climbable.
 const point=(a,t)=>{
    const k=1+.106*cos(a*3+seed)+.082*sin(7*a+t)+.026*cos(13*a+2.34*seed)*t
    const f=t*(1-t)
    const ripple=sin(7*a+1.61*seed)*.162+.098*cos(18*t+5*a)+.042*cos(29*t-9*a)+R(-.048,.048)
    // Different angles of repose and an off-axis saddle give the
    // banks individual silhouettes while keeping the surveyed peak.
    const angle=a-1.478*seed
    const pressure=.27*sin(2.78*seed+1.)*cos(angle)+.21*cos(2*angle+.71*t)
    const fall=1.714+.317*cos(1.41*seed)
    // Sediment runs down a different valley each time the hoard
    // settles. Off-centre stacks interrupt the skyline and spread out
    // into broad fans at the hem. Keep the base and peak heights exact.
    const lobe=(angle,reach,spread)=>Math.exp((cos(a-angle)-1)*spread-((t-reach)**2)*16)
    const bend=seed*1.97+.59
    const slides=.293*lobe(bend,.71,6.34)+.212*lobe(bend+2.16,.48,8.73)
       -.223*lobe(bend+.83,.51,5.28)-.178*lobe(bend-1.3,.47,8.63)
       +.165*lobe(bend-1.76,.8,9.17)
    const h=H*min(1.002,(1-t**fall)**(1.42+.22*sin(seed*.88))*(1.-.201*t)+
       (ripple+pressure*1.39+slides*4.3)*f+.032*sin(6*a+1.59*t+seed)*sin(t*PI))
    return [x+w*sin(a)*t*k,y+max(.003,h),z+d*cos(a)*t*k]
 }
 const rows=Array.from({length:rings+1},(_,j)=>
    Array.from({length:facets},(_,i)=>point(i*tau/facets,j/rings)))
 // Sample the very same indexed triangle as the walking survey. This
 // matters most at the rim, where a parametric guess lifts the goblets.
 function face(a,t){
    const i=a*facets/tau,j=t*rings
    const s=Math.floor(i),u=(s+1)%facets,b=Math.min(Math.floor(j),rings-1)
    const l=rows[b],r=rows[b+1],k=i-s,f=j-b
    const A=l[s],B=l[u],C=r[s],D=r[u]
    // batch.strip() splits along A--D. At the centre A and B
    // coincide, leaving only the triangle between the first spokes.
    const upper=k>=f&&b
    const a0=A,a1=upper?B:D,a2=upper?D:C
    const U=b?(upper?k-f:k):k*f,V=b?(upper?f:f-k):(1-k)*f
    const [X,Y,Z]=a0.map((n,i)=>n+U*(a1[i]-n)+V*(a2[i]-n))
    const e=a1[0]-a0[0],v=a1[2]-a0[2],m=a1[1]-a0[1]
    const E=a2[0]-a0[0],L=a2[2]-a0[2],M=a2[1]-a0[1],det=e*L-E*v
    return [X,Y,Z,(m*L-M*v)/det,(e*M-E*m)/det]
 }
 // Sample the triangle under each point of a vessel's *whole* foot.
 // An averaged normal leaves air under the downhill rim of a wide pot.
 function surface(X,Z){
    const a=Math.atan2((X-x)/w,(Z-z)/d)
    const s=Math.floor((a+tau)*facets/tau)%facets,u=(s+1)%facets
    for(let j=0;j<rings;j++){
       const A=rows[j][s],D=rows[j+1][u]
       const dx=D[0]-A[0],dz=D[2]-A[2],x=X-A[0],z=Z-A[2]
       for(let k=j?0:1;k<2;k++){
          const B=k?rows[j+1][s]:rows[j][u]
          const bx=B[0]-A[0],bz=B[2]-A[2],det=dx*bz-dz*bx
          const t=(x*bz-z*bx)/det,v=(dx*z-dz*x)/det
          if(t>=-1e-6&&v>=-1e-6&&t+v<=1.000001)return A[1]+(D[1]-A[1])*t+(B[1]-A[1])*v
       }
    }
    return y
 }
 for(let i=0;i<14;i++){
    const crown=i===0&&seed%3!==2||i===5&&seed%2===1||i===9&&seed%2===0
    const a=(i*2.399+seed*1.41+2.88)%tau,t=i===0?.089:i===5?.64:R(.27,.94)
    const [u,h,v,dx,dz]=face(a,t)
    const s=i===0?.804:i===5?.676:R(.32,.81)
    const foot=s*(crown?.55:profiles[(seed+i)%4][0][1])
    if(wares.some(([X,Z,r])=>Math.hypot(X-u,Z-v)<(r+foot)*1.78))continue
    const shoulder=s*(crown?.63:[.68,.46,.83,.42][(seed+i)%4])
    wares.push([u,v,foot,shoulder])
    const tilt=min(i%3===2?.86:.64,.573/max(.1,Math.hypot(dx,dz)))
    let base=h-s*(crown?.153:[.714,.339,.75,.451][(seed+i)%4])
    for(let j=0;j<32;j++){
       const a=tau*j/32,S=sin(a),C=cos(a),m=(S*dx+C*dz)*tilt
       const t=foot/Math.hypot(1,m)
       base=min(base,surface(u+t*S,v+t*C)-m*t-.034)
    }
    base=max(y+.001,base)
    const settle=[g,p.aged].map(q=>q.onSlope([u,base,v],dx*tilt,dz*tilt))
    if(crown)diadem(g,u,base,v,s)
    else urn(p,u,base,v,s,seed+i)
    for(const turn of settle)turn()
    // Loose strands of seed pearls and a heavier pendant settle into
    // the furrows, changing direction over the two shoulders of a pile.
    if((seed+i===14&&!crown)||(i===0&&seed%2===0)){
       const path=[],fall=a+(crown?-.15:.38)
       for(let k=0;k<=50;k++){
          const t=k/50,l=s*.39+t*3.82
          const cross=.341*sin(6.2*t+seed)+.193*sin(12.7*t)
          const X=u+l*sin(fall)+cross*cos(fall),Z=v+l*cos(fall)-cross*sin(fall)
          const Y=max(y,surface(X,Z))
          const P=[X,Y+.032,Z]
          path.push(P)
          const pendant=k===50
          const size=pendant?.139:k%5===0?.064:.047
          const tone=pendant?(seed%2?0x8f1821:0x147879):k%5===0?0x891d29:0xffecd0
          g.egg([X,Y+size*.83,Z],[size,size*.96,size],tone,t,pendant?1:0)
          if(pendant){
             hoop(g,[X,Y+size*.94,Z],size,.018,leaf,16,true)
             if(Y<y+.014)stain(p,X,Z,.19,.22,0,.88)
          }
       }
       g.tube(path,[.017,.024,.013],gold,5,71,seed)
    }
 }
 if(seed===2||seed===4){
    const start=seed===2?4.2:1.06
    for(let j=0;j<42;j++){
       const [u,h,v,dx,dz]=face(start+.051*(j%2?1:-1)*Math.floor(j/2),.529+.072*(j%4))
       if(wares.some(([X,Z,,r])=>Math.hypot(X-u,Z-v)<r+.981))continue
       const base=h-.12
       const turns=[g,p.aged].map(q=>q.onSlope([u,base,v],dx*.56,dz*.56))
       orrery(p,u,base,v,.821,seed===2?-1.21:1.61)
       for(const finish of turns)finish()
       wares.push([u,v,.341,.48])
       break
    }
 }
 const covered=brocade(p,seed,face,surface,wares)
 // Project the contacts slightly away from the western openings. The
 // broad shadow survives the switch from stamped coins to painted metal.
 const contact=(x,z)=>{
    let dark=1
    for(const [u,v,,r] of wares){
       const k=((u+.11-x)**2+.832*(v+.163-z)**2)/(r+.703)**2
       dark=min(dark,.006+.994*min(k*k*1.12,1))
    }
    return dark
 }
 for(let j=0;j<=rings;j++){
    for(const pos of rows[j]){
       const shadow=contact(pos[0],pos[2])
       p.coins.point(pos,tones[Math.floor(R(0,4.89))],shadow*R(.59,.862))
    }
    if(j)p.coins.strip(facets,true,true)
 }
 // A broken clasp and its settings slid in a short fan down each
 // ridge. Seat them in the same faces as the metal, never on a
 // horizontal plane through the middle of the hoard.
 const spill=rng(80137+seed),stones=[0x193682,0x8d1024,0x04806f,0x5d337d]
 for(let k=0;k<4;k++){
    const a=tau*((seed*.413+k*.26+.257)%1),t=spill(.137,.584)
    const hue=stones[(k+seed)%4]
    for(let i=0;i<9;i++){
       const u=i/9
       const [X,Y,Z,dx,dz]=face((a+tau+.247*sin(u*4.2+seed)+spill(-.15,.15))%tau,t+.377*u)
       if(contact(X,Z)<.62||Y<y+.051||covered?.(X,Z,i?.124:.268))continue
       const r=i===0?.184:spill(.043,.114)
       const settle=g.onSlope([X,Y,Z],dx,dz)
       if(!i){
          hoop(g,[X,Y+.029,Z],r,.029,leaf,18,true)
          hoop(g,[X,Y+.019,Z],r*1.26,.016,patina,18,true)
       }
       jewel(g,[X,Y+.227*r,Z],r,spill(0,tau),i%4===2?0xffdfa8:hue)
       settle()
    }
 }
 const metal=rng(72182+seed),purse=[]
 // Little towers and fallen stacks collect in eddies on the shallower
 // side of the spill. Their axes follow the bank rather than world Y.
 // Store just transforms in the same packet as the surrounding change.
 const stack=rng(83219+seed)
 let piles=0
 for(let j=0;j<59&&piles<9;j++){
    const a=(x<0?PI*.5:PI*1.5)+stack(-1.281,1.278)
    const [X,H,Z,dx,dz]=face(a,stack(.528,.966))
    if(H<y+.028||Math.hypot(dx,dz)>.61||contact(X,Z)<.85||covered?.(X,Z))continue
    const tone=stack(),peak=stack(7,14)
    for(let k=0;k<7;k++){
       const side=a+2.4*k,r=stack(.071,.108)
       const u=X+.229*Math.sqrt(k)*sin(side),v=Z+.229*Math.sqrt(k)*cos(side)
       const height=surface(u,v)
       if(height<y+.009||contact(u,v)<.64||covered?.(u,v))continue
       const sx=(surface(u+r,v)-surface(u-r,v))/(2*r)
       const sz=(surface(u,v+r)-surface(u,v-r))/(2*r)
       if(Math.hypot(sx,sz)>.73)continue
       const count=Math.max(1,Math.floor(peak*(1-k/7)+stack(-1.2,1.8)))
       const advance=.207*r/Math.hypot(1,sx,sz)
       for(let n=0;n<count;n++){
          const t=advance*n
          const c=tone>.81?(n%4?0xe9d7a6:0xb98b51):tones[Math.floor(stack(1,5))]
          purse.push(u-sx*t+stack(-.008,.008),height-.006+t,v-sz*t+stack(-.008,.008),r,c,sx,sz,a+n*.472)
       }
    }
    piles++
 }
 // Keep these loose pieces as positions, radii, dye and orientation.
 // The chamber only stamps them if their heap is in the foreground.
 // Broken rims of loose metal bank up just outside the pottery.
 // Keep individual coins dark on the side away from the entrance.
 for(const [u,v,foot,r] of wares){
    const bearing=metal(0,tau),n=Math.ceil(26*r+4)
    for(let j=0;j<n;j++){
       const a=bearing+tau*j/n+metal(-.15,.15),S=sin(a),C=cos(a)
       const reach=metal(foot+.024,r+.183),X=u+reach*S,Z=v+reach*C
       const radius=metal(.046,.081),h=surface(X,Z)
       if(covered?.(X,Z))continue
       const dx=(surface(X+radius,Z)-surface(X-radius,Z))/(radius*2)
       const dz=(surface(X,Z+radius)-surface(X,Z-radius))/(radius*2)
       const count=Math.floor(metal(1.03,3.67)+1.33+1.24*sin(a*3))
       for(let k=0;k<count;k++){
          const tint=tones[Math.floor(metal(0,j%5?3.97:4.97))]
          purse.push(X,h-.01+k*.204*radius,Z,radius,tint,dx-S*.139,dz-C*.139,a+metal(-.3,.3))
       }
    }
 }
 // Scatter small tongues past the last contour onto the paving.
 for(let i=0;i<facets;i++){
    if(metal()>.464)continue
    const a=rows[rings][i],b=rows[rings][(i+1)%facets]
    const scale=metal(.018,.056)
    for(let j=0;j<6;j++){
       const t=metal(.007,.992),k=scale*metal(.05,.851)
       const u=a[0]+(b[0]-a[0])*t+(a[0]-x)*k
       const v=a[2]+(b[2]-a[2])*t+(a[2]-z)*k
       const height=y+(Math.hypot(u,v)>269.32?-.021:.006)
       const rad=metal(.041,.089)
       mint(g,[u,height,v],rad,tones[Math.floor(metal(1,5.99))],.019,.037*j/6,t*6)
    }
 }
 for(let j=0;j<(seed<6?58:29);j++){
    const a=metal(0,tau),t=metal(.126,1)
    const n=metal(3,10)
    for(let i=0;i<n;i++){
       const radius=min(1,max(.078,t+metal(-.066,.074)))
       const [u,h,v,dx,dz]=face((a+tau+metal(-.077,.077))%tau,radius)
       if(wares.some(([x,z,r])=>Math.hypot(x-u,z-v)<r))continue
       const r=metal(.043,.108)
       if(contact(u,v)<.43||covered?.(u,v))continue
       const count=i===0&&radius>.534?Math.floor(metal(2,9)):1
       for(let l=0;l<count;l++){
          purse.push(u,h-.004+r*.205*l,v,r,tones[Math.floor(metal(1,5.99))],
            dx+metal(-.134,.155),dz+metal(-.12,.15),a+i)
       }
    }
 }
 p.coins.purses.push(new Float32Array(purse))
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
       mint(g,pt(u,.012+.216*i*r,v),r,pigments[(k+i)%4],.058*a,0,a)
    }
    if(n>1)stain(p,px,pz,r*1.46,r*1.68)
 }
 for(let j=0;j<=28;j++){
    const t=j*.173
    const u=.273*(1.07+cos(t)),v=.458*sin(t)-.37
    const r=j===28?.097:.039
    const jewel=j===28?(seed%2?0xaf242c:0x11636d):0xe9d79f
    const q=j===28?b:g
    q.egg(pt(u,r+.012,v),[r,r,r*1.13],jewel,j,1)
 }
}

export function treasury(p){
 p.coins.purses=[]
 p.coins.veils=[]
 for(const [j,[x,z,a]] of [[3.92,-264.5,-.73],[-4.09,-239,.14],[4.31,-252,.86],[-5.11,-231,.58]].entries())spill(p,x,z,a,j)
 const R=rng(4321)
 galleries(p,R)
 meridian(p)
 stain(p,globe.x,globe.z,2.39,2.05,.37,1.13)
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
