import {PI,cos,sin,min,max,rng} from './造型.js'

// Each address has distinct street and court elevations. The space between
// buildings and the width of the stair landings are part of the town plan.
const front={
   1:'arcade',3:'bay',5:'gallery',
   6:'oven',8:'oriel',9:'loggia',11:'civic',
   14:'mill',15:'press',16:'garden',17:'bay',20:'arcade',
   22:'civic',24:'gallery',26:'civic',27:'garden',
   28:'sundial',29:'bay',30:'mill',31:'loggia',32:'oriel',
   34:'oven',36:'arcade',37:'bay',38:'gallery',40:'mill',42:'sundial',43:'oven',44:'press',
   46:'garden',47:'civic',49:'arcade',52:'bay',53:'garden',54:'gallery',56:'sundial',
   58:'mill',59:'oven',60:'loggia',62:'civic',63:'garden',65:'gallery',
   66:'oriel',68:'loggia',70:'sundial',72:'bay',75:'press',76:'oven',
   77:'civic',79:'gallery',82:'arcade',83:'mill',84:'loggia',85:'sundial',
   87:'garden',89:'gallery',90:'oriel',93:'press',95:'loggia',96:'garden'
}
const back={
   0:'garden',2:'oven',4:'loggia',5:'press',
   6:'bay',7:'garden',8:'sundial',9:'arcade',10:'mill',11:'oriel',
   14:'press',15:'gallery',16:'loggia',18:'garden',21:'bay',22:'oven',
   24:'press',26:'oriel',28:'arcade',30:'loggia',32:'oven',
   33:'mill',35:'arcade',37:'oriel',39:'garden',41:'sundial',43:'loggia',
   47:'gallery',50:'mill',52:'arcade',53:'press',55:'oven',57:'oriel',
   58:'sundial',59:'garden',60:'press',61:'bay',62:'loggia',63:'arcade',
   65:'sundial',67:'garden',68:'press',69:'mill',72:'gallery',74:'arcade',
   76:'garden',77:'press',78:'loggia',82:'oriel',84:'gallery',86:'bay',
   88:'sundial',91:'mill',92:'gallery',93:'oven',96:'press'
}
export const facade=(id,t)=>t===1?front[id]:back[id]
// The stoop and the street furniture use the very same jamb positions.
// Local +x is right when looking at this elevation from the street.
const offsets={bay:-.274,garden:.299,arcade:.288,oven:-.288,civic:.274,sundial:0,
 loggia:-.189,mill:.121,press:0,oriel:-.22,gallery:-.22}
export function porch({id,w,s},t=1){
 const style=facade(id,t),side=id%2===0?t:-t
 const span=style==='civic'||style==='sundial'?min(1.09,w*.238):style==='mill'||style==='press'?.436*w:.857
 const width=style?min(span,span>1.381?.271/s+.241:.176/s+.057):.91
 const x=style?w*side*offsets[style]:0
 return {x,width,style,side}
}
const paints={
   arcade:[0xe4c799,0x985139,0x517b71],bay:[0xe2c7a9,0x814635,0x3e776e],
   civic:[0xf9dda5,0x9e6345,0x688083],garden:[0xe5d59d,0x955b3c,0x497c7d],
   gallery:[0xf0d4a1,0x744836,0xab6945],loggia:[0xd6b089,0x8b6149,0x596d83],
   mill:[0xdeae7c,0x6e3e2b,0x957244],oriel:[0xf2d6ac,0x725043,0x597b82],
   oven:[0xffd29f,0x984b31,0xb46944],press:[0xffdaaa,0x6b4a36,0x487a79],
   sundial:[0xecd5aa,0x874a33,0x538172]
}
const ink=0x302f33,iron=0x414844,gold=0xd7a152,lead=0x445958
const {abs,round,ceil}=Math
export function streetside(kit,item,t,peak){
 const {f,face,box,beam,fieldBeds,trails}=kit
 const {id,d,w,h,a,s}=item,{x:entry,style:kind,side,width:opening}=porch(item,t)
 if(!kind)return
 const u=rng(29171+id*1051+t*911),[stone,oak,paint]=paints[kind]
 const angle=a+(t===1?0:PI)
 const p=(x,y,z)=>f(x*t,y,t*(d/2+z))
 const board=(x,y,z,W,H,D,c=oak,m=4,k=1,r=0)=>box(p(x,y,z),W,H,D,c,angle+r,m,k)
 const bar=(x,y,z,X,Y,Z,r,c=oak,D=r,m=4)=>beam(p(x,y,z),p(X,Y,Z),r,D,c,m)
 const flat=(l,b,r,y,z,c,m=4,k=1)=>face(p(l,b,z),p(r,b,z),p(r,y,z),p(l,y,z),c,m,k)
 const centre=(x,y,z)=>(r,a)=>p(x+r*cos(a),y+r*sin(a),z)
 const width=.5*w,ceilY=h-.182
 const shade=u()<.7?paint:0x395e59
 const faded=u()<.7?0xc1ab80:0xbba489
 const frame=u()<.55?oak:0x805638
 const brass=u()<.4?0xb97f34:0xdea04a
 const glass=[0x20363e,0x294053,0x2a444a,0x325053,0x44564b]
 function disc(x,y,z,R,c,N=16){
    const pt=centre(x,y,z)
    for(let j=0;j<N;j++)face(p(x,y,z),pt(R,PI*2*j/N),pt(R,PI*2*(j+1)/N),null,c,4)
 }
 function ring(x,y,z,r,R,c,m=4,start=0,sweep=PI*2,N=22,deep=.018){
    const pt=centre(x,y,z),bk=centre(x,y,z-deep)
    for(let j=0;j<N;j++){
       const l=start+sweep*j/N,k=l+sweep/N
       face(pt(r,l),pt(R,l),pt(R,k),pt(r,k),c,m,.965+.086*sin(3*l))
       if(deep){
          face(bk(R,k),pt(R,k),pt(R,l),bk(R,l),c,m,.81)
          face(bk(r,l),pt(r,l),pt(r,k),bk(r,k),c,m,.67)
       }
    }
 }
 // The arch is built in front of a dark reveal, including the soffit.
 // Each voussoir has a real return and a different depth along the course.
 function vault(x,y,z,r,H,rim,blocks=true,c=stone,inner=ink){
    const n=blocks?(r>.51?13:9):12
    const pt=(a,b,Z)=>p(x+(r+b)*cos(a),y+(H+b)*sin(a),Z)
    for(let j=0;j<n;j++){
       const dz=blocks?.005:0,l=PI*j/n,b=l+dz,e=l+PI/n-dz
       const top=rim*(blocks&&j===(n-1)*.5?1.33:1)
       const fz=z+(blocks?u(.061,.095):.037),shade=blocks?u(.77,1.08):1
       face(p(x,y-.006,z-.054),pt(l,.007,z-.054),pt(l+PI/n,.007,z-.054),null,inner,4,.76)
       face(pt(b,0,fz),pt(b,top,fz),pt(e,top,fz),pt(e,0,fz),c,blocks?1:4,shade)
       face(pt(b,0,z-.082),pt(b,0,fz),pt(e,0,fz),pt(e,0,z-.082),c,4,.536)
       face(pt(e,top,z-.109),pt(e,top,fz),pt(b,top,fz),pt(b,top,z-.109),c,blocks?1:4,.69)
    }
 }
 function panes(x,y,z,W,H,count=2,rows=2,c=frame,slats=false,reflect=0){
    const L=x-W*.5,B=y
    flat(L,B,L+W,B+H,z-.017,ink)
    const tint=glass[(id+round(abs(x*3.6))+reflect)%glass.length]
    for(let j=0;j<rows;j++)for(let i=0;i<count;i++){
       const k=u(.871,1.08)*(1+.132*j)
       const l=L+i*W/count,r=l+W/count,b=B+j*H/rows,e=b+H/rows
       const lit=reflect===1&&j===0&&i===0
       flat(l+.014,b+.014,r-.014,e-.014,z,lit?0xb98f55:tint,7,k)
       // A reflection crosses the entire casement, including mullions.
       // Keep a subdued glint in the static export. Daylight is view-dependent.
       const base=B+H*(.234+.118*sin(id+x)+.073*(i/count-.5))
       if(!lit&&base>b+.035&&base<e-.089&&i!==count-1){
          const rise=.073*H/count,depth=min(.073,H*.051)
          face(p(l+.013,base,z+.002),p(r-.013,base+rise,z+.002),p(r-.013,base+rise+depth,z+.002),p(l+.013,base+.81*depth,z+.002),0x557076,7,.883)
       }
    }
    for(let j=0;j<=rows;j++){
       const edge=j===0||j===rows
       board(x,B+H*j/rows,z+.022,W+.057,edge?.062:.028,.054,edge?c:0xd5b184)
    }
    for(let i=0;i<=count;i++){
       const edge=i===0||i===count
       board(L+W*i/count,B+H*.5,z+.024,edge?.058:i%2?.027:.046,H+.043,.069,edge?c:i%2?0xdfc18d:c)
    }
    board(x,y-.071,z+.044,W+.21,.085,.188,stone,1)
    if(slats){
       for(const q of [-1,1]){
          const wid=min(.322,W*.391),pos=x+q*(W*.5+wid*.5+.069)
          board(pos,y+.51*H,z+.038,wid,H+.036,.081,shade)
          for(let j=0;j<5;j++)board(pos,y+H*(.24+j*.122),z+.082,wid*.9,.043,.027,paint,4,.786+.126*j/4)
          for(let off of [.111,.907])board(pos,y+H*off,z+.078,wid+.046,.038,.036,oak)
       }
    }
 }
 function door(top,colour=paint,arch=true){
    const x=entry,W=opening,r=W*.5
    const rise=arch?min(r*.82,.258*top):0,H=top-rise
    flat(x-r-.064,.016,x+r+.064,H+.025,.082,ink)
    const count=W>.877?9:7
    for(let j=0;j<count;j++){
       const dx=W*(j+.5)/count-r
       board(x+dx,H*.493+.03,.116,W/count-.007,H*.956,.042,colour,4,u(.837,1.01))
    }
    for(let l of [-1,1]){
       board(x+l*(r+.033),H*.5,.118,.086,H+.042,.133,frame)
       board(x+l*(r+.115),H*.5,.079,.127,H,.194,stone,1)
       board(x+l*(r+.116),.184,.091,.182,.341,.229,faded,1)
       board(x+l*(r+.106),H-.049,.108,.197,.101,.234,faded,1)
    }
    if(arch){
       vault(x,H,.16,r+.063,rise,.117,true,stone,0x24444c)
       for(let j=-2;j<=2;j++){
          const t=.416*j
          bar(x,H,.157,x+t*r,H+rise*Math.sqrt(1-t*t),.157,.022,0xca9a67)
       }
    }else{
       board(x,H+.049,.104,W+.39,.144,.24,stone,1)
       board(x,H+.144,.124,W+.476,.051,.288,faded,1)
    }
    board(x,H,.164,W+.087,.061,.065,frame)
    for(const y of [.213*H,.779*H]){
       board(x-.52*r,y,.154,r*.9,.038,.022,iron)
       for(let k=0;k<3;k++)board(x-r*(.861-.29*k),y,.167,.018,.021,.012,brass)
    }
    board(x+.558*r,H*.48,.155,.094,.188,.036,iron)
    ring(x+.558*r,H*.473,.181,.034,.05,brass,4,0,PI*2,9,.019)
    board(x,.047,.167,W+.364,.102,.376,0xdbc39d,1)
    board(x,.023,.316,W+.5,.052,.197,0xbfa98a,1)
 }
 function plant(x,y,z,W=.77,c=0xa36245,lush=1){
    board(x,y-.117,z,W,.188,.268,c,1)
    board(x,y-.023,z,W+.046,.062,.304,0xd29467,1)
    board(x,y+.011,z,W-.046,.021,.23,0x49352b,4)
    for(const t of [-1,1]){
       board(x+W*t*.34,y-.207,z-.019,.078,.051,.298,oak)
       bar(x+W*t*.34,y-.214,z+.095,x+W*t*.34,y-.379,max(.063,z-.269),.041,iron)
    }
    const n=max(1,round(W*1.67*lush))
    for(let i=0;i<n;i++)fieldBeds.push([p(x+W*((i+.5)/n-.5),y+.017,z+.027),min(.264,.49*W/n),angle])
 }
 function vine(x,y,z,W,L){
    trails.push([p(x,y,z),angle,W,L])
 }
 function ledge(x,y,z,W,D,c=oak){
    board(x,y,z+D*.5,W,.102,D,c)
    board(x,y-.081,z+D-.051,W-.086,.076,.138,faded,1)
    for(const l of [-1,1]){
       const a=x+l*(W*.5-.142)
       board(a,y-.217,z+.064,.146,.381,.136,frame)
       bar(a,y-.406,z+.087,a,y-.055,z+D-.053,.097,oak,.082)
    }
 }
 // Hand-cut valance with linked arms. The centre of the cloth sags and
 // the outermost rib is lifted by the wind washing along the street.
 function awning(x,y,W,D,c,cream=0xefe0aa){
    const count=round(W*3.6)|1
    board(x,y,.053,W+.146,.086,.126,frame)
    const edge=(f,t,drop=0)=>p(x+(f-.5)*W,y-t*.293-.099*sin(PI*t)-.061*sin(PI*f)*t-.023*sin(PI*f*count)*t-drop,
       .088+D*t+.025*t*sin(2*PI*f+id))
    for(let j=0;j<count;j++){
       const l=j/count,r=(j+1)/count,col=j%2===0?c:cream
       for(let i=0;i<4;i++){
          const a=i/4,b=(i+1)/4
          const m=l+a/count,n=l+b/count
          for(let j=0;j<4;j++){
             const a0=j/4,b0=(j+1)/4
             face(edge(m,a0),edge(m,b0),edge(n,b0),edge(n,a0),col,4,1.-.147*a0)
          }
          face(edge(m,1,.113+.044*sin(PI*a)),edge(n,1,.113+.044*sin(PI*b)),edge(n,1),edge(m,1),col,4,.765)
       }
    }
    beam(edge(0,.953,.046),edge(1,.953,.046),.027,.029,iron,4)
    for(let i of [0,1]){
       beam(edge(i,0),edge(i,1),.043,.034,frame,4)
       beam(edge(i,0,.726),edge(i,1,.016),.036,.036,lead,4)
    }
 }
 // A three-sided oriel. Glazing, leaded lights and copper roof all turn
 // the same corners. There is no camera-facing sheet behind the mullions.
 function oriel(x,y,W,H,D,c=paint){
    const rx=W*.5,k=min(rx*.39,D*.72),z=.068
    const pt=[[-rx,z],[-rx+k,z+D],[rx-k,z+D],[rx,z]]
    ledge(x,y,z,W+.193,D+.116)
    for(let i=0;i<3;i++){
       const [a,b]=pt[i],[l,r]=pt[i+1],n=i===1?max(2,round((l-a)/.417)):1
       const v=(t,k,Z=0)=>p(x+a+(l-a)*t,k,b+(r-b)*t+Z)
       const roof=(u,t)=>p(x+(a+(l-a)*t)*(1.134-.122*u),y+H+.021+.283*u-.036*sin(PI*u),(b+(r-b)*t+.117)*(1-u)+.032*u)
       for(let j=0;j<n;j++){
          const l=j/n,r=(j+1)/n
          face(v(l,y+.029),v(r,y+.029),v(r,y+H),v(l,y+H),i===1?0x254550:i===0?0x465f61:0x263840,7,u(.897,1.082))
          const b0=y+(.376+.055*cos(id)+.189*(l-.5))*H
          face(v(l,b0,.004),v(r,b0+.189*H/n,.004),v(r,b0+.189*H/n+.043*H,.004),v(l,b0+.043*H,.004),0x62777b,7,.828)
          const colour=(i+j+id)%3===0?0x477671:c
          for(let s=0;s<3;s++){
             const u=s/3,q=(s+1)/3
             face(roof(u,l),roof(u,r),roof(q,r),roof(q,l),colour,4,1+.056*s)
             beam(roof(u,l),roof(q,l),.022,.027,0x638778,4)
          }
          const barAt=v(l,y+H*.5,.009)
          box(barAt,j===0?.081:.028,H+.045,j===0?.083:.044,j===0?oak:stone,angle,4)
       }
       for(let j of [.039,.26,.706,1.]){
          const a=y+j*H,r=j===1||j===.039?.083:.033
          beam(v(0,a),v(1,a),r,r,j===.706?faded:oak,4)
       }
       beam(roof(0,0),roof(0,1),.069,.086,0x486768,4)
    }
    board(x+rx,y+.5*H,z,.081,H+.043,.085,oak)
    for(let sign of [-1,1]){
       bar(x+sign*(rx-k),y+.051,z+D,x+sign*(rx-.146),y-.414,.074,.119,frame,.113)
       board(x+sign*(rx-k),y+.5*H,z+D,.091,H+.114,.091,oak)
    }
 }
 function arches(x,y,W,H,N,railing=false){
    const post=min(.185,.127*W/N),pitch=(W-post)/N,r=(pitch-post)*.5
    const rise=min(r*.92,H*.441),line=y+H-rise
    const deep=railing?.296:.167
    board(x,y-.074,deep*.56,W+.191,.197,deep+.143,stone,1)
    board(x,y-.175,deep*.46,W+.089,.075,deep+.051,faded,1)
    for(let i=0;i<N;i++){
       const X=x+(i+.5-N*.5)*pitch
       vault(X,line,deep-.014,r,rise,post*.711,true,stone,0x2c4045)
       flat(X-r,y,X+r,line-.002,.018,0x403d36)
       flat(X-.8*r,y+.029,X+.8*r,line-.017,.023,0x2f434a,7)
       board(X,(line+y)*.5,.064,.057,line-y,.086,paint)
       board(X,line,.089,r*2,.065,.132,0x885a3a)
       if(railing){
          for(let j=-1;j<=1;j++){
             const q=X+j*r*.529
             board(q,y+.245,deep,.06,.441,.084,stone,1)
             for(let k of [.073,.322])board(q,y+k,deep,.092,.093,.098,faded,1)
          }
       }
    }
    if(railing)board(x,y+.444,deep,W+.021,.064,.135,stone,1)
    for(let j=0;j<=N;j++){
       const X=x+(j-.5*N)*pitch
       board(X,(line+y)*.5,deep*.581,post,line-y,deep+.071,stone,1)
       for(let k of [0,line-y-.146]){
          board(X,y+k+.068,deep*.62,.05+post,.137,deep+.091,faded,1)
          board(X,y+k+.139,deep*.64,.131+post,.039,deep+.116,stone,1)
       }
    }
 }
 function dial(x,y,r,clock=false){
    disc(x,y,.077,r*1.13,faded,24)
    ring(x,y,.119,r*.934,r*1.073,oak,1,0,2*PI,25,.093)
    disc(x,y,.106,r*.965,clock?0x426460:0xe3bd74,24)
    ring(x,y,.138,r*.852,r*.923,gold,4,0,PI*2,24,.031)
    ring(x,y,.119,r*.384,r*.43,brass)
    for(let i=0;i<12;i++){
       const q=PI*i/6
       const len=r*(i%3?.68:.59)
       bar(x+len*cos(q),y+len*sin(q),.137,x+r*.821*cos(q),y+r*.821*sin(q),.137,r*.066,clock?0xf5d78a:oak)
       if(i%3===0)disc(x+r*1.118*cos(q),y+r*1.118*sin(q),.112,.057,gold,8)
    }
    disc(x,y,.173,r*.144,gold,12)
    if(clock){
       bar(x,y,.152,x+.476*r,y+.592*r,.152,.028,stone)
       bar(x,y,.151,x-.517*r,y+.122*r,.151,.043,gold)
    }else{
       const q=p(x,y,.187),Y=p(x,y+r*.373,.154),Z=p(x,y+.293*r,.34+r*.39)
       face(q,Y,Z,null,iron,4);face(Z,Y,q,null,iron,4)
    }
 }
 function lintel(x,y,W,c=oak){board(x,y,.105,W,.119,.207,c);board(x,y+.084,.153,W+.063,.059,.187,stone,1)}
 function posts(x,y,W,H,n=2,c=frame){
    for(let j=0;j<=n;j++){
       const v=x+W*(j/n-.5)
       board(v,y+H/2,.063,.119,H,.138,c)
       if(j===0||j===n)bar(v,y+H-.657,.079,v+(j?-.587:.587),y+H-.058,.079,.087,c)
    }
 }
 function eave(x,y,W,c){
    board(x,y,.246,W,.095,.544,c)
    board(x,y-.077,.497,W+.046,.103,.084,lead)
    const n=ceil(W/.57)
    for(let j=0;j<=n;j++){
       const X=x+(j/n-.5)*(W-.217)
       board(X,y-.15,.236,.057,.11,.557,oak)
       if(j===0||j===n)bar(X,y-.51,.065,X,y-.137,.429,.062,frame)
    }
 }
 function trellis(x,y,W,H){
    posts(x,y,W,H,2)
    for(let j=1;j<5;j++)board(x,y+j*H/5,.128,W+.144,.031,.067,lead)
    for(let i=0;i<=7;i++){
       const q=x+W*(i/7-.5)
       board(q,y+H*.493,.112,.037,H+.069,.052,paint)
    }
    vine(x+.069,y+H*.846,.173,W*.925,H*.806)
 }
 function loft(x,y,W,H){
    const half=W/2
    board(x,y+.5*H,.058,W+.091,H+.06,.077,ink)
    const col=kind==='mill'?0x845036:paint
    for(let i=0;i<8;i++)board(x+W*((i+.5)/8-.5),y+H*.5,.091,W*.121,H,.079,col,4,u(.78,1.035))
    for(let t of [-1,1]){
       board(x+t*(half+.033),y+.5*H,.107,.103,H+.152,.16,oak)
       for(let Y of [.11,.856])board(x+t*(half*.5+.019),y+Y*H,.154,half-.063,.078,.05,oak)
       bar(x+t*(half-.064),y+.134*H,.136,x+.056*t,y+.844*H,.136,.067,faded,.055)
    }
    board(x,y+H+.035,.121,W+.395,.137,.271,frame)
    board(x,y-.046,.135,W+.321,.114,.29,stone,1)
 }
 function hoist(x,y,drop){
    board(x,y,.516,.135,.164,1.076,frame)
    board(x,y-.338,.091,.156,.791,.172,frame)
    bar(x,y-.686,.145,x,y-.059,.681,.102,oak)
    for(const z of [.126,.614,.999])board(x,y,z,.171,.202,.049,iron)
    const v=y-.192
    for(let j=0;j<13;j++){
       const k=2*PI*j/13,l=2*PI*(j+1)/13
       bar(x,v+.116*sin(k),.864+.116*cos(k),x,v+.116*sin(l),.864+.116*cos(l),.078,iron,.047)
    }
    for(let l of [-1,1]){
       board(x+l*.076,y-.119,.856,.04,.287,.124,brass)
       board(x,y-.21-.5*drop,.864+l*.117,.013,drop+.054,.019,0x443e38)
    }
    ring(x,y-.221-drop,.869,.071,.097,iron,4,.14,PI*1.61,13,.025)
    board(x,y-.182-drop,.859,.071,.072,.281,brass)
 }
 function light(x,y){
    const z=.283
    board(x,y+.023,.068,.099,.271,.11,iron)
    board(x,y+.126,.208,.051,.056,.389,iron)
    board(x,y-.082,z,.171,.223,.169,0xffc968,4)
    for(let q of [-1,1]){
       board(x,y-.082+.121*q,z,.216,.039,.212,iron)
       for(let k of [-1,1])board(x+q*.086,y-.075,z+k*.085,.019,.25,.019,lead)
    }
    board(x,y+.069,z,.164,.036,.152,brass)
 }
 // Irregular quoins are an accent at corners; a single strip of unbroken
 // stucco is deliberately left on some narrow houses.
 if(['civic','loggia','arcade','sundial'].includes(kind)){
    for(let t of [-1,1]){
       const N=round((h-.22)/u(.341,.485))
       for(let j=1;j<N;j++){
          if(j%2===0&&u()<.38)continue
          const W=u(.237,.423),v=(h-.26)/N
          board(t*(width-.46*W),.068+v*(j+.5),.029,W,v-.016,.097,j%2?faded:stone,1,u(.846,1.081))
       }
    }
 }
 const tall=h>=5.73
 const split=clamped(h*(tall?.341:.471),1.939,2.47)
 const sill=split+.253,upper=tall?(h+split)*.5:ceilY
 const floorH=upper-sill,doorHeight=min(split-.254,.262/s+.163)
 const e=.274*w
 const singleRow=(N,y,H,offset=0,span=w)=> {
    for(let j=0;j<N;j++){
       const X=offset+span*((j+.5)/N-.5)
       panes(X,y,.038,min(.87,span/N*.516),H,2,H>.916?3:2,frame)
    }
 }
 if(kind==='bay'){
    door(doorHeight,shade,false)
    light(-side*(e-.686),doorHeight-.214)
    panes(side*w*.122,.581,.038,.426*w,doorHeight-.635,4,2,frame,false,1)
    lintel(0,split-.017,w+.052)
    oriel(side*.119*w,sill,w*.473,min(floorH-.484,1.36),.459,paint)
    const X=-side*e
    panes(X,sill+.186,.043,.488,min(1.139,floorH-.46),2,2,frame,false)
    plant(X,sill+.075,.19)
    vine(side*.317*w,sill-.062,.652,.614,.953)
    if(tall){singleRow(3,upper+.269,min(h-upper-.569,1.36));posts(0,upper,w-.183,h-upper,3)}
 }else if(kind==='garden'){
    const X=-side*w*.138,D=min(1.863,w*.423)
    door(doorHeight,oak)
    panes(X,.493,.052,D,doorHeight-.538,4,3,paint,false,1)
    plant(X,.412,.17,D+.072,0x7f9476)
    awning(X,doorHeight+.173,D+.421,.655,0x57876a)
    lintel(0,split+.117,w+.178,paint)
    const base=sill+.113,high=min(h-base-.516,2.077)
    oriel(-side*w*.031,base,w*.744,high,.595,0x70a599)
    plant(-side*.193*w,base+.037,.77,.674,0x976849)
    vine(side*.244*w,base+.007,.71,1.27,1.682)
    if(h-base-high>1.375)arches(0,base+high+.714,w*.811,h-base-high-1.034,4)
    if(h>5)vine(-w*.373,h-.116,.198,1.632,2.42)
 }else if(kind==='oven'||kind==='arcade'){
    const sign=side*(kind==='oven'?-1:1)
    door(doorHeight,kind==='oven'?oak:shade)
    const c=-sign*w*.155
    arches(c,.412,w*.442,doorHeight-.467,kind==='oven'?1:2)
    plant(c,.367,.309,w*.442,0x9e5938,.836)
    if(kind==='oven')eave(c,doorHeight+.204,w*.561,0xb3643d)
    if(kind==='oven'){
       posts(0,split-.043,w-.215,h-split,3)
       board(0,split-.033,.052,w+.041,.127,.16)
       loft(0,sill,.832,min(1.114,floorH-.248))
       for(let q of [-1,1])panes(q*w*.325,sill+.157,.039,.429,min(.93,floorH-.512))
       ledge(0,sill-.055,.08,1.391,.477)
    }else{
       arches(0,sill,w*.864,min(1.974,floorH-.164),id%3===0?3:4,true)
       vine(w*.226*sign,sill+.416,.368,1.197,1.856)
    }
    if(tall){
       if(kind==='arcade'){singleRow(2,upper+.316,min(.96,h-upper-.648));trellis(0,upper+.186,.786,h-upper-.482)}
       else singleRow(3,upper+.256,min(.934,h-upper-.621))
    }
 }else if(kind==='sundial'||kind==='civic'){
    const old=kind==='sundial'
    door(doorHeight,old?0x517676:0x864b30)
    if(old)for(let q of [-1,1]){
       const r=w*.316*q
       panes(r,.583,.058,.369,doorHeight-.719,1,2,paint)
       board(r,doorHeight-.081,.099,.694,.11,.217,stone,1)
    }else arches(-side*w*.139,.49,.42*w,doorHeight-.519,2)
    const lean=old?0:-side*.174*w
    lintel(0,split-.031,w+.15,faded)
    dial(lean,sill+floorH*.491,min(floorH*.396,w*(old?.179:.146)),old)
    if(old){
       for(let l of [-1,1]){
          const p=l*w*.322
          panes(p,sill+.177,.074,.389,min(1.112,floorH-.441),1,3)
          board(p,sill+.074,.098,.782,.073,.221,stone,1)
       }
    }else{
       const H=min(floorH-.306,1.579)
       arches(side*w*.223,sill+.083,.266*w,H,2,true)
       plant(side*w*.223,sill+.498,.395,.788)
    }
    if(tall){
       eave(0,upper,w+.106,0x72614a)
       arches(0,upper+.406,w*.787,h-upper-.739,old?4:3)
       vine(side*w*.293,upper-.086,.552,1.452,2.941)
    }else if(!old)vine(-side*w*.368,h-.081,.145,1.076,h*.616)
 }else if(kind==='loggia'){
    const D=-entry
    door(doorHeight,shade)
    panes(D,.557,.071,.827,max(.556,doorHeight-.676),2,2,oak,true)
    plant(D,.438,.211,.953)
    const H=min(floorH,1.971)
    arches(0,sill,w*.883,H-.114,3,true)
    eave(0,sill+H-.009,w*.945,shade)
    light(entry-side*(opening*.5+.322),doorHeight-.135)
    if(tall)singleRow(3,upper+.302,min(h-upper-.684,1.136))
    vine(side*width*.746,sill+.443,.399,.664,1.384)
 }else if(kind==='press'||kind==='mill'){
    const mill=kind==='mill',X=entry,W=.436*w
    door(doorHeight,oak,mill)
    panes(-side*e,.493,.041,.522,max(.581,doorHeight-.678),2,2,paint)
    if(!mill)light(side*e,doorHeight-.272)
    if(mill)awning(X,doorHeight+.342,W+.239,.692,id%2?0xbb6c37:0x966449)
    lintel(0,split,w+.164,frame)
    posts(0,split+.041,w-.16,h-split-.154,mill?3:2)
    if(mill){
       const Y=sill+.147
       loft(0,Y,w*.278,min(floorH-.377,1.365))
       ledge(0,Y-.037,.059,w*.41,.517)
       for(let q of [-1,1]){
          const x=q*.329*w
          panes(x,sill+.151,.037,.419,min(floorH-.496,1.123),2,2,oak)
          if(q===side)plant(x,sill+.083,.192,.734)
       }
       if(tall){
          board(0,upper+.042,.126,w+.04,.137,.244)
          loft(0,upper+.264,w*.217,min(h-upper-.522,1.231))
          for(let q of [-1,1])bar(q*width*.906,upper+.157,.095,q*.19*w,h-.273,.095,.111)
       }
       hoist(0,h-.263,clamped(h-sill-.51,.623,2.893))
    }else{
       loft(-side*w*.227,sill+.132,1.051,min(1.22,floorH-.51))
       panes(side*w*.239,sill+.144,.032,.761,min(1.093,floorH-.438))
       ledge(0,sill-.073,.082,.797*w,.554)
       for(let i=0;i<=12;i++){
          const X=(i/12-.5)*w*.751
          board(X,sill+.232,.594,.056,.602,.079,i%4?shade:oak)
       }
       board(0,sill+.517,.607,.784*w,.071,.098,frame)
       if(tall)singleRow(2,upper+.293,min(.859,h-upper-.74))
       plant(side*.23*w,sill+.109,.526,1.182)
       vine(-side*.361*w,sill-.063,.619,1.384,1.938)
    }
 }else{
    const X=entry
    const or=kind==='oriel'
    door(doorHeight,paint,or)
    if(or){
       panes(-X,.575,.076,min(.779,.17*w),doorHeight-.702,2,2,oak,true)
       plant(-X,.481,.207)
       oriel(0,sill,w*.622,min(floorH-.422,1.477),.557)
       if(tall){lintel(0,upper,w+.033,faded);arches(0,upper+.334,w*.69,h-upper-.614,3)}
    }else{
       loft(-X,.563,w*.298,doorHeight-.567)
       eave(X,doorHeight+.235,1.468,paint)
       const Y=sill-.084
       const W=.869*w,H=min(floorH-.166,1.75)
       ledge(0,Y,.07,W,.566)
       posts(0,Y+.019,W-.097,H,4)
       panes(0,Y+.185,.159,W-.375,H-.385,8,2,frame)
       for(let i=0;i<4;i++){
          board((i-1.5)*W*.25,Y+.19,.593,.233*w,.312,.107,paint)
          board((i-1.5)*W*.25,Y+.201,.659,.19*w,.148,.026,0x846848)
       }
       eave(0,Y+H,W+.176,shade)
       if(tall)singleRow(3,upper+.314,min(h-upper-.693,1.137))
       vine(side*.314*w,Y-.102,.521,1.116,1.218)
    }
 }
 if(peak>h+.657){
    const R=min(.367,(peak-h)*.21)
    for(let l of [-1,1])bar(l*(width+.205),h-.084,.259,0,peak-.07,.259,.116,oak)
    if(id%3!==2){
       disc(0,h+.39*(peak-h),.073,R*.93,ink)
       ring(0,h+.39*(peak-h),.111,R*.735,R,stone,1,0,2*PI,15,.101)
       for(let i=-1;i<=1;i++)board(0,h+.39*(peak-h)+R*i*.338,.134,R*(i?1.19:1.43),.051,.031,paint)
    }else{
       for(let q of [-1,1])bar(w*.393*q,h,.093,0,h+(peak-h)*.711,.093,.089)
       board(0,(h+peak)*.5,.09,.111,(peak-h)*.92,.091,frame)
    }
 }
}
function clamped(x,lo,hi){return max(lo,min(x,hi))}
