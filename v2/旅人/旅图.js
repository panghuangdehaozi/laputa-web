import {compass as pad} from '../停机坪.js'
import {viewport} from '../屏幕.js'
import {landmarks,crystals} from './见闻.js'
import {lookout,walkLine} from '../看云台.js'
import {portWay} from '../引灯.js'
import {benches} from '../木椅.js'
import {lift,liftPoint} from '../云梯.js'
import {prospect} from '../西台.js'
import {spans} from '../水渠.js'
// A field map drafted from the same plans as the architecture. The drawing
// is made lazily. No image tiles, geographic services or network requests.
import {lots} from '../地块.js'
import {towers,ponds,roads} from '../庭院.js'
import {basins,hilltop} from '../../v3/水系.js'
import {visits} from '../../v3/水庭漫游.js'
import {destinations} from '../../v3/内景/门径.js'
import {insideChart,lowerSheet,underBridge} from '../../v3/内景/罗盘.js'
import {berthEntry} from '../../v3/内景/地脉.js'
const waypoints=[...visits,...destinations,berthEntry]
import {streets} from '../阶街.js'
import {middleLine,lowerWay} from '../过街.js'
import {chime,ford} from '../旧渡.js'
import {slopes,ruinedWay} from './梯距.js'
import {rng,D,TAU,PI} from '../造型.js'
import {berth,bollards} from '../下城.js'
const {sin,cos,abs,min,max,hypot,round}=Math
const $=id=>document.getElementById(id)
const clamp=(x,a,b)=>max(a,min(b,x))
const radial=(r,a)=>[sin(a)*r,cos(a)*r]
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const arc=(r,a=0,b=TAU,n=90)=>range(n+1,i=>radial(r,a+(b-a)*i/n))
const walk=middleLine.map(p=>[p.x,p.z])
const chestnut='#786447',tide='#648e83',ochre='#bd7545',paper='#fff5d0',cream='#fff7de'
function drawing(c){
 function brush(fill,stroke,size=.093){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=size;c.strokeStyle=stroke;c.stroke()}
 }
 function line(rows,stroke,size,fill=null){
    c.beginPath();c.moveTo(...rows[0])
    for(let i=1;i<rows.length;i++)c.lineTo(...rows[i])
    if(fill)c.closePath()
    brush(fill,stroke,size)
 }
 function circle(x,z,r,fill,stroke=null,size){
    c.beginPath();c.arc(x,z,r,0,TAU)
    brush(fill,stroke,size)
 }
 function rectangle(x,z,w,h,a,fill,stroke=null,size=.086){
    c.save();c.translate(x,z);c.rotate(-a)
    c.beginPath();c.rect(-w/2,-h/2,w,h)
    brush(fill,stroke,size);c.restore()
 }
 return {brush,line,circle,rectangle}
}
const moss=['#aac383','#afc17a','#8eb378','#819d6a','#8ea45e','#bdc779']
export function plan(port,ship,dimension,canvas=document.createElement('canvas')){
 canvas.width=canvas.height=dimension
 const c=canvas.getContext('2d'),R=rng(3739325)
 const {brush,line,circle,rectangle}=drawing(c)
 c.translate(dimension/2,dimension/2);c.scale(dimension/112,dimension/112)
 c.lineCap=c.lineJoin='round'
 const fill=port?'#d7cfad':'#c6ce9c'
 for(let [r,color,w] of [[53.03,'#6b94888f',.066],[52.74,'#6b948859',.09],[51.5,'#6b948857',.106]]){
    circle(0,0,r,null,color,w)
 }
 for(let j=0;j<96;j++)line([radial(53.1,TAU*j/96),radial(53.1+(j%8?.32:.76),TAU*j/96)],'#b39757',j%8?.061:.141)
 circle(.517,1.017,49.13,'#6e8c8166')
 circle(0,0,49.17,fill,chestnut,.137)
 const wall=(r,number,offset,w)=>{
    function band(r,color,width){
       for(let [l,h] of r>46?[[-180,-54.9],[-39,63],[71.2,180]]:[[0,360]])line(arc(r,l*D,h*D,141),color,width)
    }
    band(r+.063,'#7c6d51',w+.237)
    band(r,'#d2bf93',w);band(r-.19,paper,.251)
    for(let j=0;j<number;j++){
       const a=j*TAU/number+offset
       if(r>46&&abs(a-TAU+46*D)<7*D)continue
       const radius=r>46?1.75:r>37?1.409:1.28
       const [x,z]=radial(r+.39,a)
       circle(x+.13,z+.172,radius,'#79634488')
       circle(x,z,radius,'#e8d8b0',chestnut,.114)
       circle(x,z,radius*.637,'#aaa18c',chestnut,.067)
       circle(x,z,radius*.569,'#c5ad82','#f6ecc5',.124)
       circle(x-.15,z-.197,radius*.31,'#edca8c')
    }
 }
 function hedge(x,z,r,shades=moss){
    circle(x+.163*r,z+.384*r,r*1.064,'#657c5863')
    circle(x,z,r,shades[Math.floor(R(0,shades.length))],'#526d4c80',.047)
    for(let i=0;i<7;i++){
       const a=R(0,TAU),dx=r*R(.213,.931)
       circle(x+dx*sin(a),z+dx*cos(a),r*R(.23,.544),shades[i%shades.length])
    }
    circle(x-.32*r,z-.56*r,.367*r,'#f5e9aa77')
    circle(x+.488*r,z,.13*r,'#6e814b9e')
 }
 function meadow(radius,count){
    for(let i=0;i<count;i++){
       const a=R(0,TAU),r=Math.sqrt(R())*radius
       const [x,y]=radial(r,a)
       const d=R(.12,1.756)
       circle(x,y,d,i%3?'#fdf1bd19':'#538b6b17')
       if(i%3===1)circle(x,y,.081,i%2?'#647e5181':'#faf9d67f')
    }
 }
 if(!port){
    meadow(47,1844)
    for(let [r,k] of [[40.4,136],[32.096,132]]){
       circle(0,0,r+.12,'#8b806144')
       circle(0,-.198,r-.47,fill)
       meadow(r-1.49,638)
       for(let i=0;i<k;i++){
          const p=radial(r+R(-1.719,1.423),R(0,TAU))
          hedge(...p,R(.182,.776))
       }
    }
    wall(40.32,18,-.032,1.623);wall(33.05,17,.104,1.519)
    for(let a of [9.858,-136.26,-66.845]){
       for(let [w,h,tint] of [[1.753,19.78,chestnut],[1.5,19.611,'#f8e6af'],[.859,19.611,'#61adc1']])
          rectangle(...radial(40.03,a*D),w,h,a*D,tint)
    }
    for(let {landings} of spans){
       const path=[]
       for(let {point,side} of landings)for(let k=0;k<=8;k++){
          const p=point(side<0?1-k/8:k/8)
          path.push([p.x,p.z])
       }
       line(path,chestnut,1.06);line(path,cream,.793)
    }
    for(let [r,y,l,h,w] of streets){
       const path=arc(r,l*D,h*D,28)
       line(path,'#b5a279',w+.296);line(path,paper,w)
    }
    for(let lot of lots){
       const {x,z,w,d,s,a,palette}=lot
       const color=['#b86846','#b78153','#7e9b89'][palette]||'#c58755'
       rectangle(x+.124,z+.231,w*s+.127,d*s+.13,a,'#816e5873')
       rectangle(x,z,w*s+.092,d*s+.09,a,color,'#624d3e',.085)
       const [u,v]=radial(d*s*.249,a)
       rectangle(x-u,z-v,w*s,d*s*.425,a,'#ffe3be78')
       rectangle(x,z,w*s,.061,a,chestnut)
    }
    for(let i=0;i<98;i++){
       const a=R(0,TAU),r=R(25.11,30.189)
       hedge(...radial(r,a),R(.307,1.307))
    }
    const {x:ox,z:oz,r:outer}=prospect
    circle(ox,oz,outer,'#ddd4ab',chestnut,.147)
    for(let r of [5.78,4.96,3.44,2.38,1.26])circle(ox,oz,r,null,'#988565',.083)
    for(let i=0;i<12;i++){
       const f=r=>[ox+sin(i*PI/6)*r,oz+cos(i*PI/6)*r]
       line([f(.512),f(i%3===0?2.6:1.6)],'#907641',.12)
    }
    for(let [n,a0,a1,r] of [[2,-62.4,-34.73,4.35],[3,-112.34,-157.85,4.83]]){
       let pylons=Array.from({length:n+1},(_,j)=>{
         const a=(a0+(a1-a0)*j/n)*D
         return [ox+sin(a)*r,oz+cos(a)*r]
       })
       line(pylons.slice(0,-1),'#a18054',.139)
       for(const pt of pylons)circle(...pt,.212,'#efe2b7',chestnut,.075)
    }
    circle(ox,oz,.733,'#457d76',chestnut,.091)
    circle(ox,oz,.52,'#ebcc75',chestnut,.073)
    for(const b of basins)line(b.path,'#526f5a',.09,b.id===0?'#447583':'#639697')
    const crossing=[roads.at(-1).at(-1),hilltop()]
    line(crossing,'#715c48',1.046);line(crossing,'#f7dfab',.706)
    circle(...hilltop(),3.142,'#a3b975',chestnut,.151)
    rectangle(...hilltop(-.69,1.66),.99,1.02,0,'#efe1b1',chestnut)
    for(let road of roads){
       line(road,'#8a804d98',1.296);line(road,'#fae9bc',.983)
       line(road,'#fff8de',.352)
    }
    for(let [x,z,r] of towers){
       circle(x+.213,z+.411,r,'#5d777b71')
       circle(x,z,r,'#f8e9be',chestnut,.121)
       circle(x,z,r*.839,'#d6c48b',chestnut,.089)
       circle(x,z,r*.619,'#7aab9e',chestnut,.089)
       for(let j=0;j<12;j++){
          const a=j*TAU/12,p=d=>[x+sin(a)*r*d,z+cos(a)*r*d]
          line([p(.215),p(.632)],'#d5dfbf',.081)
       }
       circle(x,z,r*.269,cream,chestnut)
       circle(x,z,r*.146,'#b27645')
    }
    rectangle(20.2,-14,4.32,7.19,0,cream,chestnut,.069)
    rectangle(20.2,-14,3.744,6.661,0,'#e9d790',chestnut,.054)
    rectangle(20.2,-14,3.28,6.156,0,'#7db8bf','#407e8a',.097)
    circle(20.2,-14,1.19,null,'#b7ede4',.132)
    for(let i=0;i<8;i++){
       const a=i*PI/4,r=i%2?.588:.851
       line([[20.2,-14],[20.2+r*sin(a),-14+r*cos(a)]],'#efe2a9',.139)
    }
    for(let [x,z,r] of ponds){
       circle(x,z,r+.393,'#e9d790',chestnut,.057)
       circle(x,z,r+.21,cream,chestnut,.052)
       circle(x,z,r,'#7db8bf','#407e8a',.115)
       circle(x,z,r*.834,null,'#b7ede4',.152)
       for(let j=0;j<30;j++){
          const a=R(0,TAU),d=r*R(.638,.971)
          circle(x+sin(a)*d,z+cos(a)*d,R(.096,.296),j%4?'#658954':'#fff2d3','#648e83',.043)
       }
       for(let j=0;j<9;j++){
          const X=x+R(-1.79,1.8),Z=z+R(-2.,2)
          line([[X-.317,Z],[X+.19,Z]],'#fffae6ab',.127)
       }
    }
    for(let i=0;i<21;i++){
       const a=TAU*(i+.173*R(-1,1))/21
       const p=(angle,r)=>[r*sin(angle),r*cos(angle)]
       const q=[p(a,3.7),p(a+.121,8),p(a-.026,11.831),p(a+.046,R(13.,18.3))]
       line(q,'#785433cb',.54);line(q,'#dab36e',.222)
    }
    c.save();c.scale(1.141,.86)
    circle(.351,.63,10.527,'#42644965');circle(0,0,10.41,'#708956','#495e44',.129)
    for(let i=0;i<157;i++){
       const a=R(0,TAU),r=10.169*(1-i/157)**.56
       const tonal=['#56794b','#7c9c51','#87ad62','#74924b','#adc160','#b2b950'].slice(min(2,Math.floor(i/47)))
       hedge(...radial(r,a),R(.69,2.427),tonal)
    }
    c.restore()
    const between=slopes.slice(0,2).map(({r,h,width},i)=>[radial(r,h),radial(r,h+.48/r),radial(i?30.95:39.73,h+.48/r)])
    const quay=lowerWay.map(p=>[p.x,p.z])
    const approach=arc(47.625,-86.28*D,lift.angle,19)
    const east=[radial(44.64,118.312*D),...range(16,t=>radial(...walkLine(t/15))),[lookout.x,lookout.z]]
    for(let path of [quay,approach,walk,east,...between]){
       line(path,chestnut,1.006);line(path,paper,.786)
    }
    const crest=arc(43.404,-54.146*D,-39.233*D,72)
    const ferry=range(39,i=>{const p=ford(41.29+.163*i,0);return [p.x,p.z]})
    for(let path of [crest,ferry]){
       line(path,chestnut,1.167);line(path,cream,.951)
    }
    for(let {r,l,h,width,n,main} of [...slopes,...ruinedWay]){
       line(arc(r,l,h),chestnut,width+.252)
       line(arc(r,l,h),'#f7ddb3',width+.109)
       line(arc(r,l,h),main?'#d79249':'#cbab7a',width*.76)
       for(let i=0;i<=n*3;i++){
          const a=l+(h-l)*i/(n*3)
          line([radial(r-.42*width,a),radial(r+.42*width,a)],cream,i%3?.09:.217)
       }
    }
    // Very small plan-view glyphs for the moored aircraft and the gardener.
    c.save();c.translate(pad.x,pad.z);c.rotate(Math.PI-pad.yaw);c.scale(.58,.58)
    for(let k of [-1,1]){
       for(let l of [-1,1]){
          c.beginPath();c.ellipse(k*1.163,l*.348,1.148,.221,k*l*.232,0,TAU)
          brush('#edf4dd','#684b38',.073)
       }
    }
    rectangle(0,0,.597,1.38,0,'#bf703e',chestnut,.088)
    circle(0,-.593,.447,'#e49752',chestnut)
    c.restore()
    circle(8.47,18.06,.511,'#b8814e','#604127',.127)
 }else{
    circle(0,0,30.83,'#6b7c6c',chestnut,.183)
    circle(0,0,29.03,'#9fb0a0',chestnut,.166)
    for(let r of [28.53,27.88,25.187,24.88])circle(0,0,r,null,'#44645c77',.089)
    for(let i=0;i<30;i++){
       const a=i*TAU/30
       line(arc(30.72,a+.061,a+.148,12),'#785f46',1.411)
       line(arc(30.72,a+.061,a+.148,12),'#e3ca92',1.033)
    }
    for(let r of [32.34,44.38]){
       line(arc(r),chestnut,1.251);line(arc(r),cream,1.13)
    }
    for(let i=-7;i<=7;i++){
       const a=i*20*D-.032,p=radial(38.83,a),r=i%3===0?1.553:1.198
       circle(...p,r,'#b6a077',chestnut,.079)
       circle(...p,r*.763,'#e5d4a4',chestnut,.073)
       circle(...p,r*.438,'#ad865e')
    }
    const guide=portWay.map(u=>[u.x,u.z])
    line(guide,chestnut,1.451);line(guide,cream,1.24)
    line(guide,'#348281',.487)
    for(let i=3;i<guide.length-2;i+=14)circle(...guide[i],.326,'#ffe58a',chestnut,.061)
    const {length,width,cz,zInner,zOuter}=berth
    rectangle(0,cz,length+.98,width+.976,0,'#bb975e',chestnut,.271)
    rectangle(0,cz,length,width,0,'#75a9b4',chestnut,.132)
    for(let x of bollards)for(let z of [zInner+.282,zOuter-.282])circle(x,z,.211,'#845533')
    for(let k=-1;k<=1;k++){
       const l=k*6.53
       line([[l,zInner],[l,-32.41],[l*.924,-29.6]],paper,1.314)
    }
    if(ship){
       c.beginPath();c.ellipse(0,cz,15.153,3.779,0,0,TAU);brush('#8f8c6e',chestnut,.246)
       c.beginPath();c.ellipse(0,cz,13.968,3.022,0,0,TAU);brush('#aabea0',chestnut,.143)
       for(let i=-5;i<=5;i++)rectangle(i*2.36,cz,.191,6.041*Math.sqrt(1-(i/6)**2),0,chestnut)
       rectangle(1.38,cz,6.2,2.24,0,'#c8885b',chestnut,.101)
    }
 }
 wall(48.3,20,0,1.77)
 // Keep the two failed bays independent, with a serrated outside edge.
 for(let [l,h] of [[-54.9,-39],[63,71.2]]){
    let n=round((h-l)*2)
    for(let j=0;j<n;j++){
       const a=(l+(h-l)*j/n)*D,r=R(46.854,49.083)
       circle(...radial(r,a),R(.198,.67),'#cfb790',chestnut,.056)
       if(j%4===0)hedge(...radial(r-.812,a),.629)
    }
 }
 const pier=liftPoint(0,0,0)
 const board=[port?-3.22:-3.28,0].map(d=>{const p=liftPoint(0,0,d);return [p.x,p.z]})
 line(board,chestnut,1.32);line(board,cream,.947)
 rectangle(pier.x,pier.z,1.537,1.32,lift.angle,ochre,chestnut,.094)
 circle(pier.x,pier.z,.358,cream,chestnut,.076)
 if(!port){
    circle(chime.x,chime.z,.375,'#b9653c',cream,.122)
    circle(chime.x,chime.z,.103,cream)
 }
 return canvas
}

// Paper, a wind rose and small groups of engraved clouds. Keep these in
// screen space to make the annotations readable at both zoom extremes.
function mariner(c,W,H,X,Y,unit){
 const {brush,circle,line}=drawing(c)
 const d=clamp(min(W,H)/598,.68,1)
 // The backing store rounds width and height to whole pixels. Extend
 // the paper past a fractional last row/column so a prior pan never
 // contributes to its colour, even on the first frame.
 c.fillStyle='#f7f0d9';c.fillRect(0,0,W+1,H+1)
 const gr=c.createRadialGradient(W*.42,H*.47,1,W*.5,H*.5,max(W,H)*.74)
 gr.addColorStop(0,'#fff9e3');gr.addColorStop(1,'#e1e2c6')
 c.fillStyle=gr;c.fillRect(0,0,W+1,H+1)
 let block=unit*10
 if(block>137)block/=5
 for(let u=X%block;u<W;u+=block)line([[u,0],[u,H]],'#97975530',.692)
 for(let v=Y%block;v<H;v+=block)line([[0,v],[W,v]],'#97975530',.692)
 const R=rng(4310515)
 for(let [x,y,l,sgn] of [[.093,.618,1,1],[.857,.77,1.17,-1],[.97,.189,1.49,-1],[.228,.09,.68,1],[-.12,.29,1.73,1],[.81,.923,.78,1]]){
    c.save();c.translate(x*W,y*H);c.scale(sgn*l*d,l*d)
    c.beginPath();c.moveTo(0,0)
    let a=0
    for(let j=0;j<7;j++){
       const w=R(12,31),h=(.43+.57*sin(PI*j/7))*R(19,52)
       c.bezierCurveTo(a-4,-h,a+w+8,-.91*h,a+w,0)
       a+=w
    }
    brush('#fefbe47a','#a3ae935e',1)
    for(let j of [0,1,2])line([[R(-16,20),j*4],[a+R(-29,22),j*4]],'#a8ae897e',.762)
    c.restore()
 }
 c.save()
 c.translate(W-54*d,52*d);c.scale(d,d)
 for(let r of [18,20,25])circle(0,0,r,null,'#80694794',.78)
 for(let i=0;i<32;i++){
    const a=i*TAU/32
    line([radial(i%4?22:19,a),radial(25,a)],chestnut,.61)
 }
 for(let i=0;i<8;i++){
    c.rotate(PI/4)
    const r=i%2?31:16
    line([[0,0],[4,4],[0,r],[-4,4]],chestnut,.79,i===3?'#cc5e39':cream)
    line([[0,0],[4,4],[0,r]],null,0,i===3?'#97371f':'#647669')
 }
 circle(0,0,4.2,'#ad6b35','#78512c',.92)
 c.fillStyle='#683c26';c.font='bold 15px Georgia';c.textAlign='center';c.fillText('N',0,-34)
 c.restore()
 const size=unit>32?2:unit>11?5:unit>5?10:20
 const l=size*unit
 c.save();c.translate(26*d,H-24*d);c.lineJoin='miter'
 line([[0,-5],[0,0],[l,0],[l,-5]],'#6d6243',1.34)
 line([[l/2,0],[l/2,-3]],'#6d6243',1.07)
 c.textAlign='left';c.textBaseline='alphabetic';c.font='italic 13px Georgia';c.fillStyle='#625636';c.fillText(size*10+' m',0,-9)
 c.restore()
 // Occupied ink, including the north letter and distance caption.
 return [[W-88*d,3*d,W-20*d,86*d],[26*d-3,H-24*d-26,26*d+max(39,l+3),H-24*d+3]]
}
// The engraving is fixed at overview scale. No traveller, destination,
// room, route or journal content is baked into this first sheet.
function backdrop(c,W,H,dx,dz,space,art){
 c.lineCap=c.lineJoin='round';c.textBaseline='middle'
 const key=mariner(c,W,H,dx,dz,space)
 c.imageSmoothingEnabled=true
 c.imageSmoothingQuality='high'
 c.drawImage(art,dx-space*56,dz-space*56,space*112,space*112)
 return key
}
export function printCity({W,H,r,size}){
 const paper=new OffscreenCanvas(round(W*r),round(H*r))
 const ctx=paper.getContext('2d',{alpha:false})
 ctx.setTransform(r,0,0,r,0,0)
 const art=plan(false,false,size,new OffscreenCanvas(1,1))
 try{
    const key=backdrop(ctx,W,H,W/2,H/2,min(W,H)/112,art)
    return {W,H,r,size,key,bitmap:paper.transferToImageBitmap()}
 }finally{art.width=art.height=1}
}
const westGate=['西门云梯',...radial(lift.r,lift.angle),1]
export const principal=[westGate,
 ...destinations.map(p=>[p.name,p.x,p.z,1]),
 ['临云塔',...hilltop(),1],['沉城水庭',.14,26.01,1],
 ...benches.map(s=>[s.title,s.p.x,s.p.z,2]),
 ['观星台',prospect.x,prospect.z,1],['南水桥',6.66,38.35,2],
 ['大树',0,0,1],['园丁',8.469,18.062,1],['鼓翼机',pad.x,pad.z,3],
 ['北港',0,-46.01,1],['跨瀑长阶',-41.72,13.66,1],['莲池',17.3,19.65,1],
 ['断桥旧渡',chime.x,chime.z,1],['西南长阶',-31.35,31.49,2],['通天石阶',-9.248,34.48,1],['游鱼池',24.35,-5.24,1],
 ['照星池',20.2,-14,2],['东北双塔',14.318,-20.72,1],['塔前石径',-7.04,19.02,2],['水渠回廊',-21.88,27.405,2],
 ['东门',30.34,25.64,2],['西庭垂根',-24.9,2.6,2],['林下花园',-4.34,-28.331,2],
 ['水磨坊',6.952,42.833,2],['钟楼小院',...radial(46.04,53.512*D),2],['藏图廊',...radial(44.526,183.171*D),2],['上城钟廊',...radial(37.139,112.938*D),2],
 ['看云台',lookout.x,lookout.z,2],['山城红瓦',-1.492,44.77,2],['长街树影',39.24,-20.77,2],['西北望台',-45.02,-10.86,2]
]
export const harbour=[westGate,['引灯道',...radial(36.37,-111*D),1],
 ['北港泊岸',0,-38.44,1],['下城拱廊',-39.33,5.74,1],['东门',34.154,34.154,1],
 ['西南断口',-32.23,32.26,1],['西门',-47.705,7.56,2],['宝库大门',0,-28.94,1],['王家宝库',0,-22.8,1],['沉降长阶',0,-14.8,2],['回旋石阶',3.89,15.67,1],
 ['临云长廊',0,43.36,1],['东侧残垣',43.682,18.013,2]
]
// Some engraved labels use a shorter name than the journal.
const labels=new Map(landmarks.map(p=>[p.name,p.id]))
const vistaLabels=new Map(waypoints.map(p=>[p.name,p.id]))
vistaLabels.set('大树','heart')
labels.set('园丁','keeper');labels.set('鼓翼机','hangar')
function annotate(c,W,H,points,port,zoom,book,placed,areas,below,focus){
 const {circle}=drawing(c)
 c.lineCap=c.lineJoin='round';c.textAlign='center';c.textBaseline='middle'
 const density=clamp(min(W,H)/611,.751,1.086)
 const font=round(clamp(13.76*density*Math.pow(zoom,.133),11,17))
 const serif=' "Noto Serif SC",SimSun,"Songti SC",serif'
 const occupied=areas.slice()
 const markers=new Map()
 for(const [x,y,r,id] of placed){
    // A dotted discovery hint is 14px across, smaller than its
    // placement cell. Keep the ink clear without losing a whole line.
    const edge=!id&&r===9?8.5:r+3
    occupied.push([x-edge,y-edge,x+edge,y+edge])
    if(id)markers.set(id,[x,y,r])
 }
 const canPlace=(x,y,l,h)=>{
    if(x-l<3||y-h<6||x+l>W-3||y+h>H-4)return false
    if(occupied.some(([u,v,w,z])=>x+l>u&&y+h>v&&x-l<w&&y-h<z))return false
    occupied.push([x-l-4,y-h-4,x+l+4,y+h+4])
    return true
 }
 // Keep a pointer from crossing a neighbouring star or the heading
 // arrow. Work in CSS pixels, independent of the canvas pixel ratio.
 function crosses(u,v,dx,dy){
    const norm=dx*dx+dy*dy
    if(!norm)return false
    return placed.some(([a,b,r,id])=>{
       if(!id||r<14||a===u&&b===v)return false
       const t=clamp(((a-u)*dx+(b-v)*dy)/norm,0,1)
       return (u+t*dx-a)**2+(v+t*dy-b)**2<(r-1)**2
    })
 }
 const places=port?[...harbour,...(below?[['飞行石中枢',0,0,1],['中枢石门',0,10.8,2]]:[['巨石机房',0,0,1],['引光廊',0,7.91,2]])]:principal
 // Label enabled stars before the printed sights. Keep the selected
 // destination first. The vault instructions also refer to the treasury.
 const stars=[...landmarks,...waypoints].filter(p=>markers.get(p.id)?.[2]>=17)
 const titles=new Set(stars.map(p=>p.id))
 const entries=stars.sort((a,b)=>Number(b.id===focus)-Number(a.id===focus))
    .map(p=>[p.name,p.x,p.z,1])
 const rest=places.filter(([n])=>!titles.has(labels.get(n)||vistaLabels.get(n)))
 if(port){
    const route=n=>n==='王家宝库'?2:n==='巨石机房'?1:0
    rest.sort(([a],[b])=>route(b)-route(a))
 }
 entries.push(...rest)
 for(let [name,x,z,p] of entries){
    const id=labels.get(name)
    if(id&&!book.seen.has(id)&&!markers.has(id))continue
    const pin=id||vistaLabels.get(name)
    const mark=markers.get(pin)
    const [u,v,r=4]=mark||points(x,z)
    if(p===2&&zoom<1.692||u<0||u>W||v<0||v>H)continue
    const size=p===2?font-1:font
    c.font='600 '+size+'px'+serif
    const l=c.measureText(name).width*.5+3,h=size*.619
    const ax=l+r+6,ay=h+r+6,sgn=u<.5*W?-1:1
    // Read the two star names outwards. Leave the central axis for
    // the stairs and keep their captions clear of the landmark halos.
    const offs=port&&mark?[[sgn*(ax+3),0],[sgn*(ax+3),ay*.59],[sgn*(ax+3),-ay*.59]]:[]
    const compact=min(W,H)<330
    // Read outwards from each end of the stepped axis. On the upper
    // chart alternate crowded stars across the route instead of
    // lining up three captions above the southern tower.
    if(compact&&zoom<1.4){
       if(port){
          if(name==='巨石机房')offs.push([-ax-10,10],[ax+12,4],[-ax-8,0])
          if(name==='回旋石阶')offs.push([ax+11,-3],[-ax-7,-5],[ax+7,-11])
          if(name==='临云长廊')offs.push([-ax-6,-1],[ax+8,2])
       }else if(mark){
          if(pin==='cistern')offs.push([ax+6,ay*.55],[ax+19,10],[0,ay+8])
          if(pin==='outpost'||pin==='grove')offs.push([-ax-2,0],[-ax-7,-11])
       }
    }
    if(port&&name==='王家宝库'&&compact){
       for(const dy of [ay+5,ay,ay+12])offs.push([-ax-13,dy],[ax+13,dy])
    }
    if(port&&!mark&&abs(x)<.01)offs.push([0,ay+6],[ax+8,ay])
    offs.push([0,-ay],[0,ay],[sgn*ax,0],[-sgn*ax,0])
    for(let side of [sgn,-sgn])for(let t of [-1,1]){
       offs.push([side*(ax-6),t*ay],[side*(ax+3),t*ay*.59])
    }
    const priority=!!mark&&r>=17||port&&['王家宝库','巨石机房','回旋石阶','临云长廊'].includes(name)
    if(priority){
       for(let side of [sgn,-sgn])for(let t of [-1,1]){
          offs.push([side*(ax+8),t*ay*1.5],[side*(ax+22),t*ay*.9],[0,t*(ay+18)])
       }
    }
    // On a pocket chart, reach the clear water beside the engraved
    // ring. A fine pointer keeps distant text attached to its star.
    if(compact&&priority){
       for(let d of [0,7,14,28,42,56])for(let side of [sgn,-sgn]){
          for(let y of [0,-10,10,-18,18,-26,26,-36,36,-48,48])offs.push([side*(ax+d),y])
          offs.push([side*11,-ay-d],[side*11,ay+d])
       }
    }
    for(let [dx,dy] of offs){
       if(priority&&crosses(u,v,dx,dy)||!canPlace(u+dx,v+dy,l,h))continue
       if(priority&&(abs(dx)>ax+1||abs(dy)>ay+5||abs(dx)>1&&abs(dy)>ay*.55)){
          const k=1-min(l/max(abs(dx),.01),h/max(abs(dy),.01))
          c.beginPath();c.moveTo(u,v);c.lineTo(u+dx*k,v+dy*k)
          c.strokeStyle='#fff6d7';c.lineWidth=3.4;c.stroke()
          c.strokeStyle='#35594f';c.lineWidth=1.3;c.stroke()
       }
       if(!mark&&(dx||dy)){
          circle(u,v,3.418,cream,chestnut,1.076)
          circle(u,v,1.789,ochre)
       }
       c.fillStyle='#463921';c.lineWidth=3.691;c.strokeStyle='#fff9dfeb'
       c.strokeText(name,u+dx,v+dy);c.fillText(name,u+dx,v+dy);break
    }
 }
}
// Draw trails below stars, names and the heading arrow.
function footprint(c,points,route,hero){
 const {circle,line}=drawing(c)
 const [X,Y]=points(hero.at.x,hero.at.z)
 c.lineCap=c.lineJoin='round'
 if(route.length>1){
    // A return from below the city or a change of level starts a new
    // stroke. Never draw a path through an unexplored courtyard.
    let pts=[]
    const stroke=()=>{
       if(pts.length<2)return
       circle(...pts[0],5.63,cream,'#a73e28',1.81)
       line(pts,'#fff6dd',5.117);line(pts,'#bb4223',2.977)
       c.setLineDash([1.61,8]);line(pts,'#fff7d0',1.157);c.setLineDash([])
    }
    for(const [x,z,start] of route){
       if(start){stroke();pts=[]}
       pts.push(points(x,z))
    }
    pts.push([X,Y])
    stroke()
 }
}
// Keep the heading above route lines and site leaders at every zoom.
function compassNeedle(c,hero,points,density){
 const {circle,line}=drawing(c)
 const [X,Y]=points(hero.at.x,hero.at.z)
 c.save()
 c.translate(X,Y);c.scale(density,density);c.rotate(-hero.heading)
 c.shadowColor='#401b1d57';c.shadowBlur=6;c.shadowOffsetY=2
 circle(0,0,13.16,cream,'#74321c',1.17)
 c.shadowColor='transparent'
 line([[0,17.87],[-8.33,-7.21],[0,-4.173],[8.33,-7.21]],'#fff7df',3.426,'#b83e20')
 line([[0,17.87],[-8.33,-7.21],[0,-4.173],[8.33,-7.21]],'#732a1b',.87,'#d34523')
 line([[0,17.39],[0,-3.87],[7.429,-6.837]],'#90311c',.36,'#963119')
 c.restore()
}
// Put the travel card in the margin with the most room. It can
// share the chart with a long recorded path on widescreen or portrait.
function positionTrip(card,W,H,tools,placed,focus,route,points,key){
   if(card.hidden||card.offsetTop>=H&&card.offsetParent?.clientHeight>H)return null
   const w=card.offsetWidth,h=card.offsetHeight
   const edge=min(17,max(4,(W-w)*.5),max(4,(H-h)*.5))
   const farX=W-w-edge,farY=H-h-edge
   // A narrow phone has a horizontal zoom bar at the foot. Allow
   // the card to sit just above that bar, clear of the northern pair.
   const rows=[edge,farY,(H-h)*.5,min(edge,7)]
   // Leave the ship silhouette visible on portrait tablets.
   const quay=focus==='vault'||focus==='dock'
   if(quay)rows.push(max(edge,farY-44))
   if(tools[1]-h-5>=edge)rows.push(tools[1]-h-5)
   let best=Infinity,box
   for(let x of [edge,farX,(W-w)*.5])for(let y of rows){
      if(x===(W-w)*.5&&y===(H-h)*.5)continue
      const at=(u,v,r)=>u>x-r&&v>y-r&&u<x+w+r&&v<y+h+r
      const [l,t,r,b]=tools
      let score=x+w>l&&x<r&&y+h>t&&y<b?1e6:0
      for(const [u,v,U,V] of key){
         if(x+w>u&&x<U&&y+h>v&&y<V)score+=34000
      }
      // Prefer the blank sea to the central stairs and the port axis.
      const dx=max(0,x-W*.5,W*.5-x-w),dy=max(0,y-H*.5,H*.5-y-h)
      score+=max(0,min(W,H)*.433-Math.hypot(dx,dy))*3
      if(quay){
         const [left,top]=points(-16,-40),[right,bottom]=points(16,-28)
         if(x+w>left&&x<right&&y+h>top&&y<bottom)score+=500
      }
      for(const q of placed){
         if(at(q[0],q[1],q[2]+3))score+=q[3]===focus||q[3]==='here'?1e5:q[3]?1100:55
      }
      if(route){
         const stride=max(1,Math.floor(route.length/180))
         for(let i=0;i<route.length;i+=stride){
            if(at(...points(route[i][0],route[i][1]),9))score+=6
         }
      }
      // Prefer corners to the middle of a path. Keep the card stable
      // during small drags until it would cover the current position.
      if(x===(W-w)*.5||y===(H-h)*.5)score+=7
      if(x===Math.round(card.offsetLeft)&&y===Math.round(card.offsetTop))score-=12
      if(score<best){
         box=[round(x),round(y),round(x+w),round(y+h)]
         best=score
      }
   }
   card.style.left=box[0]+'px'
   card.style.top=box[1]+'px'
   return box
}
export function atlas(getBook,onTeleport,canTravel,preview){
 const dialog=$('atlas'),sheet=$('chart')
 const c=sheet.getContext('2d',{alpha:false})
 const pressed=new Map()
 let zoom=1,du=0,dv=0,space=0,dx=0,dz=0,art=null,port=false,hero=null
 const trackIndex=w=>w.nav.room==='grove'?2:w.nav.room==='heart'?3+(+underBridge(w.at)):+w.nav.berth
 let route=[],tracks=[[],[],[],[],[]],ticket=0,returns=0
 function begin(w){
    tracks=[[],[],[],[],[]];route=tracks[trackIndex(w)];returns=w.returns||0
    route.push([w.at.x,w.at.z,true])
 }
 function record(w){
    const layer=trackIndex(w)
    const start=route!==tracks[layer]||returns!==(w.returns||0)
    returns=w.returns||0
    route=tracks[layer]
    const p=route[route.length-1]
    if(start||!p||hypot(w.at.x-p[0],w.at.z-p[1])>.053){
       if(route.length>8600)route=tracks[layer]=route.filter((q,k)=>q[2]||k%2===0).slice(-6450)
       route.push([w.at.x,w.at.z,start])
    }
 }
 let book,segmenter
 const card=$('trip'),marks=$('mapMarks')
 function pins(){
    marks.replaceChildren()
    card.hidden=true
    delete card.dataset.stop
    for(const p of [...landmarks,...waypoints]){
       if(!canTravel(p)||port!==(p.layer==='dock')&&!(port&&p.id==='heart'&&below()))continue
       const b=document.createElement('button')
       b.className='windMark';b.dataset.landmark=p.id
       b.title=p.name;b.setAttribute('aria-label',p.name+' · 乘风传送')
       b.setAttribute('aria-controls','trip')
       b.setAttribute('aria-expanded','false')
       b.textContent='✧'
       b.onclick=e=>{
          preview?.(p)
          for(const pin of marks.children)pin.setAttribute('aria-expanded',String(pin===b))
          $('tripName').textContent=p.name
          const note=$('tripNote')
          // Break at Chinese word boundaries without changing spoken text.
          // ICU interprets the last two characters of 云海里 as a nautical
          // mile. Keep the whole phrase together, including on older browsers.
          const words=p.subtitle.split(/(从?云海里?)/).flatMap((part,i)=>{
             if(i%2)return part
             if(typeof Intl.Segmenter!=='function')return part.split('')
             segmenter??=new Intl.Segmenter('zh',{granularity:'word'})
             return Array.from(segmenter.segment(part),s=>s.segment)
          })
          note.replaceChildren(...words.map(segment=>{
             if(segment.length<2)return segment
             const word=document.createElement('span')
             word.textContent=segment
             return word
          }))
          $('travelTo').setAttribute('aria-label','乘风前往'+p.name)
          card.hidden=false
          card.dataset.stop=p.id
          request()
          $('travelTo').onclick=()=>{dialog.close();onTeleport(p)}
          // A keyboard selection should lead directly to the action,
          // without traversing every other map landmark first.
          if(e.detail===0)$('travelTo').focus({preventScroll:true})
       }
       b.point=p;marks.append(b)
    }
 }
 $('closeTrip').onclick=()=>{
    card.hidden=true
    const pin=marks.querySelector('[data-landmark="'+card.dataset.stop+'"]')
    pin?.setAttribute('aria-expanded','false')
    pin?.focus({preventScroll:true})
    request()
 }
 const below=()=>hero?.nav.room==='heart'&&underBridge(hero.at)
 function layer(){
    $('mapTitle').textContent=!port?'拉普达漫游图':hero.nav.room!=='heart'?'北港与下城':below()?'黑色半球 · 第二层':'宝库与巨石机房'
    $('mapLayer').textContent=port?'上城':'北港'
    art=null
    pins()
 }
 $('mapLayer').onclick=()=>{port=!port;layer();home()}
 const pixelRatio=()=>clamp(window.devicePixelRatio,1.55,2.37)
 let paintedWidth=0,paintedHeight=0,paintedRatio=0
 const resolution=()=>matchMedia('(pointer:coarse)').matches?1792:2688
 let first=null
 // Measure the real CSS box without opening the dialog or taking focus.
 function pageSize(){
    if(dialog.open||typeof OffscreenCanvas==='undefined')return
    dialog.classList.add('measureChart')
    try{
       const W=sheet.clientWidth,H=sheet.clientHeight,r=pixelRatio()
       if(W&&H&&round(W*r)*round(H*r)<=2500000)return {W,H,r,size:resolution()}
    }finally{dialog.classList.remove('measureChart')}
 }
 function accept(page){
    first?.bitmap.close()
    first=page
 }
 function background(W,H,r){
    const size=resolution(),page=first
    first=null
    if(page){
       const {bitmap}=page
       try{
          if(!port&&zoom===1&&page.W===W&&page.H===H&&page.r===r&&page.size===size){
             c.resetTransform()
             c.drawImage(bitmap,0,0)
             return page.key
          }
       }catch{/* Fall through and draw directly if the transfer was lost. */}
       finally{
          c.setTransform(r,0,0,r,0,0)
          bitmap.close()
       }
    }
    return backdrop(c,W,H,dx,dz,space,art??=plan(port,hero.dockScale,size))
 }
 function paint(){
    ticket=0
    if(!dialog.open||!hero)return
    const W=sheet.clientWidth,H=sheet.clientHeight
    if(!(W&&H))return
    const r=pixelRatio()
    const w=round(W*r),h=round(H*r)
    if(sheet.width!==w||sheet.height!==h){sheet.width=w;sheet.height=h}
    c.setTransform(r,0,0,r,0,0)
    const base=min(W,H)/112
    space=base*zoom
    du=clamp(du,-54.2,54.2);dv=clamp(dv,-54.2,54.2)
    if(zoom===1){du=0;dv=0}
    dx=W/2-du*space;dz=H/2-dv*space
    const points=(x,z)=>[dx+x*space,dz+z*space]
    const key=background(W,H,r)
    const here=port===lowerSheet(hero)
    if(port||here&&hero.nav.room&&zoom>1.5)insideChart(c,port?'heart':hero.nav.room,dx,dz,space,false,hero.at)
    if(here)footprint(c,points,tracks[trackIndex(hero)],hero)
    const ctl=$('mapTools'),left=ctl.offsetLeft,top=ctl.offsetTop
    const tools=[left-5,top-5,left+ctl.offsetWidth+5,top+ctl.offsetHeight+5]
    // The meadow and the garden are less than one marker apart at
    // overview scale. Give both a hit area and lead back to the exact site.
    const density=clamp(min(W,H)/611,.751,1.086)
    const placed=here?[[...points(hero.at.x,hero.at.z),21*density,'here']]:[]
    // Try the exact site first, then small radial steps. Two travel
    // buttons can be at the same screen pixel as a newly teleported
    // traveller. Reserve the compass and the full hit area of each star.
    const pinRadius=matchMedia('(pointer:coarse)').matches?20:17
    // The quay and vault are nearly collinear in the overview. Spread
    // them symmetrically, tapering to exact anchors as the user zooms.
    const gap=port?abs(landmarks.find(p=>p.id==='dock').z-berthEntry.z)*space:0
    const spread=port?Math.sqrt(max(0,(2*pinRadius+18)**2-gap*gap))*.5:0
    function place(x,y,r,id=null){
       const [l,t,right,bottom]=tools
       const inside=(u,v)=>u>=r&&u<=W-r&&v>=r&&v<=H-r&&
          (u+r<l||u-r>right||v+r<t||v-r>bottom)&&
          !key.some(([a,b,x,y])=>u+r+2>a&&u-r-2<x&&v+r+2>b&&v-r-2<y)&&
          !placed.some(([a,b,s])=>(u-a)**2+(v-b)**2<(r+s+(r===pinRadius&&s===pinRadius?5:1))**2)
       const keep=(u,v)=>{placed.push([u,v,r,id]);return [u,v]}
       const px=clamp(x,r,W-r),py=clamp(y,r,H-r)
       if(inside(px,py))return keep(px,py)
       const a=here?Math.atan2(y-placed[0][1],x-placed[0][0]):0
       for(let d=8;d<=96;d+=4)for(let k=0;k<16;k++){
          const angle=a+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/8
          const u=px+Math.cos(angle)*d,v=py+Math.sin(angle)*d
          if(inside(u,v))return keep(u,v)
       }
       return keep(px,py)
    }
    for(const b of marks.children){
       const [x,y]=points(b.point.x,b.point.z)
       b.hidden=x<0||x>W||y<0||y>H
       if(b.hidden)continue
       const side=b.point.id==='dock'?-1:b.point.id==='vault'?1:0
       const [u,v]=place(x+side*spread,y,pinRadius,b.point.id)
       if(u!==x||v!==y){
          c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
          c.strokeStyle='#166751';c.lineWidth=1.6;c.stroke()
       }
       b.style.left=u+'px';b.style.top=v+'px'
    }
    for(const p of landmarks){
       if(port!==(p.layer==='dock'))continue
       const known=book.seen.has(p.id)
       if(canTravel(p))continue
       const [x,y]=points(p.x,p.z)
       // At overview scale the garden hint would otherwise hide under
       // the meadow's travel button. Keep the leader on the true position.
       if(x<0||x>W||y<0||y>H)continue
       const [u,v]=place(x,y,9,known?p.id:null)
       c.save()
       if(u!==x||v!==y){
          c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
          c.strokeStyle='#78552e66';c.lineWidth=1;c.stroke()
       }
       c.translate(u,v)
       if(known){
          c.rotate(Math.PI/4)
          c.fillStyle='#14795f';c.strokeStyle='#f6d693';c.lineWidth=1.5
          c.fillRect(-6,-6,12,12);c.strokeRect(-6,-6,12,12)
       }else{
          c.beginPath();c.arc(0,0,7,0,Math.PI*2)
          c.setLineDash([2.6,3]);c.strokeStyle='#78552e99';c.lineWidth=1.6;c.stroke()
       }
       c.restore()
    }
    for(const p of crystals){
       const lit=book.lit.has(p.id)
       if(port!==(p.layer==='dock')||!lit&&Math.hypot(p.x-hero.at.x,p.y-hero.at.y,p.z-hero.at.z)>3)continue
       const [x,y]=points(p.x,p.z)
       if(x<0||x>W||y<0||y>H)continue
       const [u,v]=place(x,y,7)
       c.save();c.translate(u,v);c.rotate(Math.PI/4)
       c.fillStyle=lit?'#ffc650':'#63f3ff';c.strokeStyle='#126562';c.lineWidth=2
       c.fillRect(-4,-4,8,8);c.strokeRect(-4,-4,8,8);c.restore()
    }
    const note=positionTrip(card,W,H,tools,placed,card.dataset.stop,here?tracks[trackIndex(hero)]:null,points,key)
    annotate(c,W,H,points,port,zoom,book,placed,note?[...key,tools,note]:[...key,tools],below(),card.dataset.stop)
    if(here)compassNeedle(c,hero,points,density)
    $('chartPlus').disabled=zoom>5.99
    $('chartMinus').disabled=zoom<1.01
    paintedWidth=W;paintedHeight=H;paintedRatio=r
 }
 function request(){
    if(!ticket)ticket=requestAnimationFrame(paint)
 }
 function expand(f,x=null,y=null){
    const before=zoom
    zoom=clamp(zoom*f,1,6)
    const u=sheet.clientWidth*.5,v=sheet.clientHeight*.5
    // Pin the point under the cursor. For a keyboard or button zoom
    // from the full sheet centre the first close view on the walker.
    if(x!==null){
       du+=(x-u)*(1-before/zoom)/space
       dv+=(y-v)*(1-before/zoom)/space
    }else if(before===1&&hero&&lowerSheet(hero)===port){du=hero.at.x;dv=hero.at.z}
    request()
 }
 function home(){zoom=1;du=dv=0;request()}
 function locate(){
    if(!hero)return
    if(port!==lowerSheet(hero)){port=lowerSheet(hero);layer()}
    du=hero.at.x;dv=hero.at.z;zoom=max(2.86,zoom);request()
 }
 function show(R,who,place,center=false){
    if(!R?.hero||dialog.open)return
    book=getBook()
    hero=R.hero;port=lowerSheet(hero)
    const progress=$('progressText')
    progress.textContent='已寻访 '+book.seen.size+' / 20 处风景　飞行石共鸣 '+book.lit.size+' / 10'
    const views=book.seen.size===landmarks.length,stones=book.lit.size===crystals.length
    if(views||stones){
       const badge=document.createElement('b')
       badge.textContent=views&&stones?'✦ 旅记圆满':views?'✦ 全境已览':'✦ 共鸣圆满'
       progress.append(badge)
    }
    $('mapArea').textContent=who+' · '+place
    $('mapDistance').textContent='本段走过 '+round(hero.distance).toLocaleString('zh-CN')+' 米'
    sheet.setAttribute('aria-label',who+'正位于'+place+'。拖动查看路线，滚轮或双指缩放。')
    dialog.showModal()
    layer()
    du=dv=0;zoom=1
    if(center)locate()
    // The synchronous paint below includes the minimap's locate request.
    if(ticket)cancelAnimationFrame(ticket)
    paint()
 }
 const clear=()=>{
    pressed.clear();sheet.classList.remove('drag')
    cancelAnimationFrame(ticket);ticket=0
    marks.replaceChildren();card.hidden=true
    if(art){art.width=art.height=1;art=null}
    sheet.width=sheet.height=1;hero=null
 }
 dialog.addEventListener('close',()=>{if(!dialog.open)clear()})
 $('closeMap').onclick=()=>dialog.close()
 $('chartPlus').onclick=()=>expand(1.632)
 $('chartMinus').onclick=()=>expand(1/1.632)
 $('chartHome').onclick=home
 $('chartLocate').onclick=locate
 // Opening the modal also wakes its ResizeObserver. The first paint
 // already used the visible sheet, including the current pixel ratio.
 new ResizeObserver(()=>{
    if(dialog.open&&(sheet.clientWidth!==paintedWidth||sheet.clientHeight!==paintedHeight||pixelRatio()!==paintedRatio))request()
 }).observe(sheet)
 sheet.onwheel=e=>{
    e.preventDefault()
    expand(Math.exp(clamp(-e.deltaY*(e.deltaMode?.037:.0016),-.58,.58)),e.offsetX,e.offsetY)
 }
 sheet.ondblclick=e=>zoom<4?expand(1.816,e.offsetX,e.offsetY):home()
 sheet.addEventListener('touchmove',e=>e.preventDefault(),{passive:false})
 sheet.onpointerdown=e=>{
    if(e.button!==0)return
    sheet.setPointerCapture(e.pointerId)
    const {x,y}=viewport.point(e)
    pressed.set(e.pointerId,[x,y]);sheet.classList.add('drag')
 }
 sheet.onpointermove=e=>{
    const a=pressed.get(e.pointerId)
    if(!a||!space)return
    const {x,y}=viewport.point(e)
    const b=Array.from(pressed.values()).find(p=>p!==a)
    const n=b?2:1
    du-=(x-a[0])/(space*n);dv-=(y-a[1])/(space*n)
    if(b){
       const f=hypot(x-b[0],y-b[1])/max(2,hypot(a[0]-b[0],a[1]-b[1]))
       const origin=viewport.origin(sheet.getBoundingClientRect())
       expand(f,(x+b[0])/2-origin.x,(y+b[1])/2-origin.y)
    }
    pressed.set(e.pointerId,[x,y]);request()
 }
 sheet.onpointerup=sheet.onlostpointercapture=sheet.onpointercancel=e=>{
    pressed.delete(e.pointerId)
    if(!pressed.size)sheet.classList.remove('drag')
 }
 // The last zoom click disables its own button, which can return
 // focus to the document. The map still owns its keys until closed.
 window.addEventListener('keydown',e=>{
    if(!dialog.open||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey)return
    const key=e.key.toLowerCase()
    // Changing focus from a star to the departure button must not
    // let a held Return key confirm a second, unintended action.
    if(key==='enter'&&e.repeat){e.preventDefault();return}
    if(key==='m'){if(!e.repeat)dialog.close()}
    else if(key==='+'||key==='=')expand(1.4)
    else if(key==='-')expand(1/1.4)
    else if(key==='home'||key==='0')home()
    else if(key==='r')locate()
    else if(key.startsWith('arrow')){
       const k=49/space
       du+=key==='arrowleft'?-k:key==='arrowright'?k:0
       dv+=key==='arrowup'?-k:key==='arrowdown'?k:0
       request()
    }else return
    e.preventDefault()
 })
 return {dialog,record,show,begin,pageSize,accept,get trail(){return route},finish(){if(dialog.open)dialog.close();route=[];tracks=[[],[],[],[],[]]}}
}
