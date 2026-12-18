// The girl in the passenger vignette on the supplied orthographic sheet.
// Local +Z points forward. Her head, woven hair, hands and boots are modelled
// in their own rest frames. The sleeves and gathered pants bend at the joints.
import * as T from 'three'
import {Workshop as Sculpt,V,seeded,tau} from './workshop.js'
const {sin,cos,min,max,abs,PI,sqrt,atan2,hypot}=Math
const {clamp,lerp,smoothstep:S}=T.MathUtils
const sides=[-1,1],Y=V(0,1,0),down=V(0,-1,0)
const yellow=[0xfad569,11],silk=[0xffe49a,11],trim=[0xd58c45,11],piping=[0xffefc6,11]
const rose=[0xd95050,11],blush=[0xf47a68,11],sash=[0xb83d3c,11],rib=[0x8b302d,11]
const leather=[0x8e5133,12],heel=[0x593529,12],honey=[0xb2764a,12],stitch=[0xf4be70,12]
const skin=[0xffd09b,13],ear=[0xe48f69,13],hands=[0xf9bc86,13]
const coffee=[0x452922,14],hazel=[0x593328,14],deep=[0x2d1c20,14],chestnut=[0x713b30,14]
const black=[0x261521,15],nut=[0x452125,15],cream=[0xfff0d9,16],feather=[0xfffcef,16.6]
const ruby=[0xcf3540,11.3],berry=[0x8b1e38,11.3],peony=[0xf45e55,11.3]
const amber=[0xe6a84f,17],lapis=[0x1675ae,18],cyan=[0x73eeef,18.1]
const char=(c,k)=>[c,k]
const hipHeight=.766,thigh=.342,shin=.332,heelHeight=.106
const hairLinks=7,linkLen=.0527
const dir=a=>V(sin(a),0,cos(a)),across=a=>V(cos(a),0,-sin(a))
const delta=(a,b)=>atan2(sin(b-a),cos(b-a))
const ease=(v,b,k,dt)=>lerp(v,b,1.-Math.exp(-dt*k))

function blouse(b){
 b.node('pelvis','root',0,hipHeight,0)
 b.shell([[-.064,.038,.058,0],[-.049,.121,.091,-.006],[-.026,.146,.109,-.004],[.025,.147,.114,-.004],[.066,.139,.101,-.004],[.091,.125,.095],[.095,.01,.009]],rose,28,.92)
 b.node('body','pelvis',0,.048,0)
 // The tucked hem expands into loose fabric, with smaller gathers by the belt.
 b.shell([[-.012,.113,.084],[.019,.136,.099],[.032,.139,.109],[.053,.153,.116],[.086,.154,.123],
  [.126,.143,.111],[.22,.154,.117,.004],[.277,.168,.12,.006],[.321,.18,.108,.008],
  [.354,.169,.095,.011],[.372,.126,.085,.009],[.385,.081,.068,.004],[.387,.032,.041]],yellow,42,.971,
   ([x,y,z],p,i)=>{
     const fold=(.048*sin(p*9.+4.32*y)+.034*sin(6.*p-3.)+.027*sin(p*14.+1.1))*Math.exp(-((y-.059)**2)/.0073)
     return [x*(1.+fold),y+.004*cos(p*5.62)*(i<5?1:0),z*(1.+fold)]
   })
 b.shell([[-.023,.132,.106],[.009,.142,.11],[.044,.14,.11],[.051,.13,.097]],sash,32,.933,
   (p,a)=>[p[0],p[1]+.006*sin(a+1),p[2]])
 for(let h of [-.014,.034])b.ring([0,h,0],.14,.11,.0039,blush,[PI/2,.0,-.037])
 b.shell([[.364,.058,.056],[.421,.051,.049,.007],[.463,.061,.054,.013],[.486,.057,.056,.014]],skin,22)
 b.ring([0,.381,.006],.079,.07,.014,silk,[PI/2-.087,0,0])
 b.ring([0,.389,.006],.076,.067,.005,trim,[PI/2-.087,0,0])
 b.ring([0,.387,.006],.064,.056,.006,piping,[PI/2-.087,0,0])
 b.fine(()=>{
    b.tube([[0,.217,.122],[.003,.133,.118],[-.023,.063,.126]],.0031,silk)
    for(let s of sides){
       b.tube([[s*.117,.089,-.083],[s*.107,.057,-.093],[s*.106,.046,-.081]],.0046,trim)
       b.tube([[s*.093,.049,-.093],[s*.056,.067,-.128],[s*.047,.126,-.108]],.0041,silk)
       b.tube([[s*.125,.221,-.076],[s*.061,.178,-.107],[s*.013,.166,-.114]],.0028,silk)
    }
 })
 // A small glass charm in a brass bezel. A separate hinge allows it to lag
 // the body by a few degrees during a run.
 const tie=[0x673a2c,12]
 b.tube([[-.061,.405,-.012],[-.041,.408,-.043],[0,.41,-.05],[.041,.408,-.043],[.061,.405,-.012]],.00336,tie)
 for(let s of sides)b.tube([[.061*s,.405,-.012],[.073*s,.395,.042],[.071*s,.372,.079],[.047*s,.321,.119],[.005*s,.266,.139]],.0037,tie,19,6)
 b.node('pendant','body',0,.266,.138)
 b.ring([0,0,0],.0062,.009,.0022,amber)
 b.ball(0,-.029,.002,.0217,.0265,.0079,amber)
 b.ball(0,-.03,.008,.0182,.0234,.009,lapis)
 b.bead([-.006,-.022,.016],.0042,cyan,9,5)
 b.tube([[-.01,-.033,.015],[-.001,-.038,.018],[.009,-.033,.016]],.00126,cyan,6,4)
 // Cloth belt knot at the left hip.
 b.at('body')
 b.ball(-.141,.011,-.034,.022,.034,.033,rib,[0,0,.24])
 for(let i of [0,1]){
   b.node('bow'+i,'body',-.149,.011,-.035)
   b.patch(8,6,(x,t)=>[-.013*sin(t*PI)-.007-.026*t,-.152*t*(1.-i*.28)+abs(x-.5)*.031*t**4,
     (x-.5)*.063-.038*t+.014*sin(t*5.+i)+.023*i],i?rose:sash,false)
 }
}
function leg(b,s){
 const dx=s*.095
 b.node('leg'+s,'pelvis',dx,0,0)
 // The profile runs continuously through the knee, which is blended to the
 // lower joint at render time. Fullness and creases gather over the cuff.
 b.shell([[-.569,.057,.057],[-.55,.062,.061],[-.536,.073,.077],[-.51,.099,.094,-.013],
   [-.485,.113,.115,-.006],[-.445,.118,.123],[-.426,.119,.127],
   [-.411,.12,.129,.001],[-.399,.121,.13,.002],[-.389,.12,.131,.003],
   [-.381,.119,.132,.004],[-.373,.118,.133,.005],[-.365,.117,.133,.006],
   [-.358,.117,.134,.0065],[-.351,.116,.134,.007],[-.345,.115,.134,.0075],
   [-.339,.115,.134,.008],[-.333,.115,.134,.0085],[-.326,.115,.134,.009],
   [-.318,.114,.134,.0095],[-.31,.114,.134,.01],[-.302,.114,.135,.011],
   [-.294,.114,.136,.011],[-.283,.115,.137,.009],
   [-.263,.117,.139],[-.19,.117,.14,-.006],[-.111,.113,.135,-.007],[-.049,.108,.12,-.009],
   [.017,.083,.109,-.006],[.05,.046,.069],[.067,.011,.028]],rose,34,.968,
    ([x,y,z],p,i)=>{
      const amount=sin(PI*clamp((-y-.216)/.346,0,1))**2
      const wrap=.019*sin(3.*p+6.9*y*s)+.031*amount*sin(7.*p-6.14*y)+.037*sin(12.*p+3.*y)*S(-y,.436,.539)
      const opening=.024*S(-y,.0,.22)-.023*S(-y,.392,.569)
      return [x*(1.+wrap)+s*(opening-.026*S(y,-.095,.042)),y,z*(1.+wrap)]
   })
 b.fine(()=>{
   b.tube([[s*.063,.03,-.03],[s*.098,-.061,-.039],[s*.122,-.194,-.026],[s*.132,-.266,-.019],
     [s*.139,-.331,-.003],[s*.14,-.439,.007],[s*.116,-.502,-.007],[s*.062,-.548,0]],.00269,blush)
   b.tube([[s*.094,-.086,.042],[s*.075,-.126,.091],[s*.058,-.14,.114]],.0051,sash)
 })
 b.node('knee'+s,'leg'+s,0,-thigh,0)
 b.shell([[-.262,.047,.051],[-.236,.064,.063],[-.213,.069,.066],[-.201,.061,.064]],sash,26)
 b.shell([[-.359,.036,.037],[-.314,.043,.045],[-.252,.049,.051],[-.23,.053,.055]],piping,24)
 for(let i of [0,1,2])b.ring([0,-.244+.016*i,0],.062+.003*i,.063,.0036,i===2?blush:rose,[PI/2,0,0])
 b.node('boot'+s,'knee'+s,0,-shin,0)
 b.shell([[-.092,.048,.097,.029],[-.071,.061,.114,.036],[-.045,.06,.108,.034],
   [-.021,.055,.084,.019],[.006,.053,.065,.006],[.059,.054,.061],[.069,.057,.062]],leather,23,.761)
 b.pad(0,-.087,.036,.064,.018,.122,heel,.512,null,23)
 b.pad(0,-.073,.038,.065,.007,.122,honey,.432,null,21)
 b.ball(0,-.05,.091,.061,.034,.07,leather,[.116,0,0],18,9)
 b.shell([[.039,.06,.066],[.071,.064,.069],[.075,.058,.061]],honey,21,.96)
 b.pad(s*.054,.026,.014,.006,.014,.023,amber)
 b.fine(()=>{
   b.ring([0,-.064,.038],.063,.116,.0026,stitch,[PI/2,0,0])
   b.tube([[-.055,-.065,.1],[0,-.024,.103],[.055,-.065,.1]],.0031,honey)
   for(let j=0;j<3;j++){
     let y=.023-.017*j,z=.062+.009*j
     b.tube([[-.027,y,z-.007],[.002,y-.003,z+.008],[.027,y,z-.007]],.00265,heel,8,6)
   }
 })
}

function arm(b,s){
 b.node('shoulder'+s,'body',.163*s,.322,0)
 b.shell([[-.462,.024,.021],[-.413,.031,.029],[-.35,.034,.032],[-.286,.041,.04],
    [-.256,.043,.04,.003],[-.226,.042,.043,-.001],[-.196,.043,.041,.003],[-.114,.047,.046],[-.047,.038,.041]],skin,19)
 b.shell([[-.161,.051,.053],[-.14,.068,.071],[-.126,.085,.089],[-.089,.096,.099],
    [-.027,.094,.098],[.03,.082,.081],[.055,.053,.064],[.072,.029,.027],[.074,.003,.004]],yellow,31,1,
    ([x,y,z],a)=>{let fold=.023*sin(9.*a+y*17.)+.074*S(-y,.096,.166)*sin(12.*a-8.*y)
       return [.925*x*(1+fold),y,.933*z*(1+fold)]})
 b.shell([[-.184,.052,.054],[-.158,.059,.059],[-.149,.058,.059]],silk,24)
 b.ring([0,-.148,0],.059,.059,.0052,trim,[PI/2,0,0])
 b.ring([0,-.182,0],.052,.055,.0038,piping,[PI/2,0,0])
 b.node('elbow'+s,'shoulder'+s,0,-.224,0)
 b.node('palm'+s,'elbow'+s,0,-.216,0)
 b.ball(0,-.045,.004,.022,.056,.034,skin,[.114,0,-s*.178],17)
 b.ball(-s*.011,-.041,.032,.016,.029,.016,hands,[-.294,0,-s*.226])
 b.ball(-s*.02,-.067,.038,.011,.021,.011,skin,[-.15,0,-s*.285])
 for(let j=0;j<4;j++){
    let z=.029-.016*j,y=-.064+.007*(j-1)**2
    let w=[.026,.029,.028,.021][j],xx=-s*.012
    let q=[xx,y-w,z-.004]
    b.rod([-s*.005,y,z],q,.00935,hands,.009,9)
    b.bead(q,.0092,skin)
    let t=[xx-s*.012,y-w-.774*w,z-.012]
    b.rod(q,t,.0091,skin,.0079,9)
    b.bead(t,.0079,skin,8,5)
 }
}
const headShape=[
 [.0,.027,.034,.063],[.008,.049,.049,.057],[.022,.071,.07,.051],
 [.041,.089,.083,.046],[.067,.108,.099,.034],[.091,.124,.113,.026],
 [.124,.132,.125,.019],[.157,.136,.132,.014],[.188,.134,.135,.003],
 [.221,.112,.119,-.012],[.253,.086,.091,-.015],[.274,.052,.049,-.018],[.278,.014,.014,-.019]]
function cheek(x,y){
 let i=0;while(i+2<headShape.length&&headShape[i+1][0]<y)i++
 const a=headShape[i],b=headShape[i+1],t=clamp((y-a[0])/(b[0]-a[0]),0,1)
 const r=lerp(a[1],b[1],t),d=lerp(a[2],b[2],t),z=lerp(a[3],b[3],t)
 return d*sqrt(max(.001,1.-(x/r)**2))+z
}
function portrait(b){
 b.node('head','body',0,.426,.018)
 b.shell(headShape,[0xffc994,13.23],60)
 b.ball(0,.168,-.032,.147,.132,.161,coffee,null,44,21)
 // A low bridge, small rounded nose, an ink line for a smile.
 b.ball(0,.089,.138,.0092,.012,.00774,skin,[.3,0,0],14)
 b.tube([[-.002,.084,.147],[.002,.081,.147],[.006,.081,.145]],.0011,[0x99503c,13],8,5)
 // The ink of the mouth is drawn directly on the moving cheek below.
 for(let s of sides){
   b.ball(.13*s,.094,-.009,.025,.037,.022,skin,[0,.271*s,-s*.284],17,10)
   b.ball(.14*s,.095,.006,.011,.022,.009,ear,[0,.31*s,-.268*s])
   let line=(points,du=.003)=>points.map(([x,y])=>[s*x,y,cheek(x,y)+du])
   b.tube(line([[.026,.15],[.041,.155],[.056,.157],[.072,.154],[.085,.148]]),.00314,hazel,13)
   b.node('eye'+s,'head',0,.116,0)
   const cap=(x,y,rx,ry,z,ink,soft)=>{
      b.patch(7,24,(t,l)=>{
          let w=l*cos(t*tau),v=l*sin(t*tau)
          let X=x+rx*w,Y=.116+y+v*ry+.00197*w
          return [X*s,Y-.116,cheek(X,Y)+z+soft*(1.-l*l)]
      },ink)
   }
   cap(.055,-.0008,.022,.019,.00236,cream,.00087)
   cap(.053,.0014,.01343,.02084,.0044,black,.00074)
   cap(.053,-.0016,.01159,.01638,.00534,[0x55352b,15.2],.00106)
   cap(.053,.0018,.00873,.0139,.00632,black,.00104)
   cap(.052,-.01142,.00641,.00431,.00761,[0xa16c48,15.4],.00024)
   cap(.048,.00987,.00472,.00568,.00847,feather,.00036)
   cap(.061,-.007,.00222,.00266,.0088,cream,.0007)
   const lash=[[.032,.12],[.04,.13],[.052,.1376],[.066,.136],[.075,.129],[.079,.122]]
   for(let j=0;j<lash.length-1;j++){
      let [x0,y0]=lash[j],[x1,y1]=lash[j+1]
      let k=j>0&&j<4?.00297:.00181
      b.rod([x0*s,y0-.116,cheek(x0,y0)+.0051],[x1*s,y1-.116,cheek(x1,y1)+.0051],k,black,k,7)
   }
   b.tube([[s*.068,.016,cheek(.068,.132)+.006],[s*.076,.014,cheek(.076,.13)+.005],[s*.082,.016,cheek(.082,.132)+.004]],.0017,black)
   b.at('head')
 }
}


function hair(b){
 const u=seeded(837)
 b.at('head')
 // Sculpt a low nape and a swept fringe with the hairline high at the temples.
 const crown=(a,v,out=0)=>{
    let k=cos(a)
    let angle=lerp(-1.254+.447*S(k,-.84,.05)+.887*S(k,-.085,.94),PI*.5,v)
    let rad=cos(angle)
    let j=.0026*(.4+rad)*sin(12.*a+2.362*v)
    return [(.154+out+j)*rad*sin(a),.166+(.153+out+j)*sin(angle),-.019+(.178+out+j)*rad*k]
 }
 b.patch(20,72,(s,t)=>crown(s*tau,t),coffee)
 // Locks follow a curved centreline, with a slim pointed tip and laminar highlights.
 const lock=(points,w,r,pigment,kind=0)=>{
   let sp=new T.CatmullRomCurve3(points.map(p=>V(...p)))
   b.patch(10,10,(s,t)=>{
     let q=sp.getPoint(t),a=s*tau
     let tangent=sp.getTangent(t)
     let outward=q.clone().sub(V(0,.166,-.025)).normalize()
     let side=outward.clone().cross(tangent).normalize()
     let n=tangent.clone().cross(side)
     let k=(.31+.69*sin((.01+.96*t)*PI)**.56)*(1.-.97*t**4.)
     if(kind)k=(.32+.78*sin(t*.81*PI))*(1.-.977*t**6)
     q.addScaledVector(side,k*w*cos(a)).addScaledVector(n,k*r*sin(a))
     return q
   },pigment)
 }
 const bangs=[
   [[-.038,.275,.076],[-.056,.239,.132],[-.079,.196,.128],[-.088,.152,.123]],
   [[-.003,.283,.066],[-.054,.239,.116],[-.096,.203,.107],[-.116,.125,.081]],
   [[-.009,.285,.082],[-.042,.244,.135],[-.046,.203,.155],[-.034,.159,.146]],
   [[-.021,.283,.079],[-.023,.249,.125],[-.006,.204,.162],[.028,.166,.15]],
   [[-.023,.277,.091],[.016,.243,.137],[.053,.198,.142],[.093,.168,.108]],
   [[.019,.282,.08],[.062,.237,.125],[.099,.182,.111],[.118,.113,.075]],
   [[.047,.277,.079],[.083,.22,.102],[.119,.17,.082],[.135,.136,.055]]
 ]
 for(let [j,curve] of bangs.entries())lock(curve,[.027,.031,.031,.037,.041,.034,.021][j],.017,j===1||j===3||j===6?coffee:hazel)
 for(let s of sides){
   lock([[s*.057,.272,.088],[s*.113,.227,.084],[s*.129,.138,.063],[s*.115,.079,.062]],.023,.012,coffee)
   lock([[s*.123,.222,.053],[s*.141,.182,.029],[s*.145,.119,.014],[s*.12,.081,.029]],.015,.011,hazel)
   lock([[s*.099,.21,-.136],[s*.127,.159,-.124],[s*.11,.076,-.102],[s*.128,.051,-.068]],.042,.02,coffee)
 }
 lock([[-.008,.292,.043],[-.045,.3,.083],[-.069,.319,.098],[-.059,.346,.094]],.009,.006,hazel)
 lock([[-.02,.278,.076],[-.066,.274,.11],[-.119,.249,.114],[-.145,.221,.112]],.012,.009,coffee)
 // A few highlights split and rejoin as the strands are drawn toward a braid.
 for(let s of sides)for(let j=0;j<8;j++){
   let a=PI+(j+.26)*.172*s
   let begin=V(...crown(a,.764,.001))
   let mid=V(...crown(a+.11*s,.487,.001))
   let end=V(...crown(a,.219,.0004))
   let pull=V(.103*-s,.084,-.106)
   lock([begin,mid,end,pull].map(p=>p.toArray()),u(.014,.034),u(.004,.011),j%3===0?hazel:coffee)
 }
 const band=(t,v,extra=0)=>{
   let a=(t-.5)*3.753
   const z=.006+.014*cos(a)+(v-.5)*(.044+.037*cos(a))
   let r=sqrt(1.-((z+.019)/.183)**2)-.069*(1.-S(cos(a),-.154,.469))
   return [(.1611+extra)*r*sin(a),.166+(.1638+extra)*r*cos(a),z]
 }
 b.patch(7,56,(t,v)=>band(t,v),ruby,false)
 for(let r of [0,.99])b.tube(Array.from({length:26},(_,j)=>band(j/25,r,.00036)),.00381,r>.5?peony:berry,38,7)
 b.fine(()=>{
   b.tube(Array.from({length:17},(_,i)=>band(.16+.032*i,.772,.001)),.00173,peony,38,6)
   for(let i=0;i<14;i++){
     let a=PI*(.454+i*.082),curve=[]
     for(let k=0;k<10;k++)curve.push(crown(a+.042*sin(k/5.),.329+.39*k/9,.0032))
     b.tube(curve,u(.0007,.00141),i%3?hazel:chestnut,15,5)
   }
 })
 // Three strands are woven continuously through seven hinged sections.
 for(let s of sides){
   b.at('head')
   b.ball(s*.101,.092,-.124,.052,.049,.062,deep,[0,.02,-s*.411])
   let last='head'
   for(let i=0;i<hairLinks;i++){
     let scale=1.08-i*.068
     let tag='plait'+s+'_'+i
     b.node(tag,last,i?0:s*.117,i?-linkLen:.091,i?0:-.143);last=tag
     for(let k=0;k<3;k++){
       let phase=tau*k/3
       let shade=k===0?hazel:k===1?coffee:char(0x392224,14)
       const line=(t,r=0)=>{
          const v=t+i,a=s*PI*.784*v+phase
          let x=.0189*scale*cos(a),z=.011*scale*sin(2.*a)
          return V(x,-linkLen*t,z)
       }
       b.patch(9,8,(u,t)=>{
          let angle=u*tau
          let r=.0165*scale*(.984+.092*sin((t+i)*PI*3.+phase))
          let p=line(t*1.132-.066)
          let dir=line(t+.066).sub(line(t-.066)).normalize()
          let normal=V(0,0,1).cross(dir).normalize()
          let back=dir.clone().cross(normal)
          return p.addScaledVector(normal,r*cos(angle)).addScaledVector(back,r*sin(angle))
       },shade)
     }
     b.ball(0,-linkLen,.001,.0249*scale,.022,.0214*scale,coffee,null,10,7)
   }
   b.node('end'+s,last,0,-linkLen,0)
   b.shell([[-.028,.019,.02],[-.021,.022,.021],[-.004,.021,.021],[0,.016,.017]],ruby,19)
   b.ring([0,-.009,0],.021,.021,.0024,peony,[PI/2,0,0])
   b.bead([s*.018,-.014,-.009],.009,berry)
   for(let j=0;j<5;j++){
      const a=j*tau/5
      const dx=.023*cos(a),dz=.018*sin(a)
      lock([[.006*cos(a),-.017,.006*sin(a)],[dx*.61,-.048,dz*.556],[dx,-.081,dz],[dx*.73+s*.024,-u(.099,.133),dz*.893]],.021,.015,j%2===0?hazel:coffee,1)
   }
 }
}
export function tailor(){
 const b=new Sculpt()
 blouse(b)
 for(let s of sides){leg(b,s);arm(b,s)}
 portrait(b);hair(b)
 const model=b.finish()
 const geo=model.body.geometry
 const links=geo.attributes.links,pos=geo.attributes.position
 const weights=new Float32Array(pos.count*4)
 for(let i=0;i<pos.count;i++){
    let bone=model.joints[links.getX(i)]
    let leg=bone.name.startsWith('leg'),arm=bone.name.startsWith('shoulder')
    if(!leg&&!arm)continue
    let axis=leg?thigh:.224,zone=leg?.084:.045
    let amount=S(-pos.getY(i),axis-zone,axis+zone)
    if(amount<=.0001)continue
    let id=model.joints.findIndex(k=>k.parent===bone.name)
    if(id<0)continue
    weights[i*4+1]=axis
    weights[i*4+3]=id+amount*.99
 }
 let attr=new T.BufferAttribute(weights,4)
 for(let part of [model.body.geometry,model.body.simple])part.setAttribute('jointMix',attr)
 return model
}

const outfit=`
varying float patina;
varying vec3 localPt,rawN;
varying vec4 shadeInk;
varying vec3 place,rest,N;
uniform float inside,joy;
void main(){
   vec3 V=normalize(eye-place),n=normalize(N);
   if(dot(n,V)<0.)n=-n;
   float m=shadeInk.a;
   vec3 base=shadeInk.rgb;
   float facing=dot(n,V),d=dot(n,light),rim=pow(1.-min(1.,facing),3.2);
   float sh=hardShadow(place+.08*light+n*.028);
   float leaf=leafCover(place+light*.302);
   sh*=.084+.916*leafRay(place,leaf);
   float cavity=smoothstep(.061,.803,patina);
   float room=shelterAt(place+n*.26);
   float plane=.344+.216*n.y+.43*d;
   float wash=noise(rest.xy*77.+rest.z*13.);
   float glaze=noise(rest.xz*149.+rest.y*61.);
   vec3 stem=vec3(1.);
   bool skin=m>12.5&&m<13.5,hair=m>13.5&&m<14.5;
   float band=.57*smoothstep(.024,.156,plane)+.34*smoothstep(.096,.813,plane)+.09*smoothstep(.624,.819,plane);
   float key=.208+.791*band*sh;
   float shine=max(0.,dot(normalize(V+light),n));
   vec3 sky=vec3(.552,.647,.794);
   vec3 ink=vec3(.159,.081,.101);
   float outline=1.-smoothstep(.017,.172,facing);
   if(skin){
     if(m>13.18&&localPt.z>.0){
        float flush=length((vec2(abs(localPt.x),localPt.y)-vec2(.078,.083))*vec2(32.1,62.));
        base=mix(base,vec3(1.,.56,.452),.403*(1.-smoothstep(.02,1.,flush)));
        float fringe=smoothstep(.138,.197,localPt.y);
        base*=1.-vec3(.083,.181,.207)*fringe;
     }
     sky=vec3(.827,.701,.725);
     key=.522+.478*sh*smoothstep(-.28,.211,d);
     cavity=m>13.18?.128:.354;
     outline*=.71;
     base+=vec3(.016,.024,.047);
     ink=vec3(.541,.231,.124);
   }else if(hair){
     sky=vec3(.581,.63,.801);
     float spec=pow(shine,11.);
     float cord=sin(213.2*localPt.x+27.6*localPt.y+18.19*localPt.z);
     float silkiness=sin(109.1*localPt.y-17.*localPt.z+1.631*cord+wash*1.446);
     float shineLine=smoothstep(.32,.591,n.y+cord*.08)*(1.-smoothstep(.49,.664,n.y+cord*.092));
     base+=vec3(.132,.093,.062)*(.5+.5*silkiness)*(.08+.68*spec+.54*shineLine);
     base+=vec3(.106,.076,.052)*smoothstep(.245,.39,spec)*(.37+.49*sh);
     base*=.89+.153*wash;
     ink=vec3(.098,.046,.069);
   }else if(m<12.5){
     float weave=sin(rest.y*362.+rest.z*296.)*sin(rest.x*391.-rest.z*108.);
     base*=.954+.052*wash+.046*glaze+.012*weave;
     if(m>11.5)base+=pow(shine,18.)*vec3(.165,.119,.078);
     else sky=vec3(.742,.718,.794);
   }
   float depth=1.-.163*room;
   vec3 c=base*mix(sky,vec3(1.066,1.016,.968),key);
   c+=vec3(.033,.036,.044)*(1.-key);
   c*=mix(.863,1.004,smoothstep(-.94,.61,n.y));
   c*=depth*(1.-cavity*(skin?.138:hair?.236:.271)*(.927-.401*sh*band));
   c+=vec3(.158,.131,.081)*(.12+.88*sh)*rim;
   if(m<14.5)c=mix(c,ink,outline*(hair?.97:skin?.536:.706));
   if(skin)c+=vec3(.019,.007,.006)*(1.-key);
   if(m>13.18&&m<13.36&&localPt.z>.08){
     // The silhouette of a smile lives on the skin. Vary the lower lip
     // and shadow with the wind, the effort of a jump and a greeting.
     float h=localPt.y;
     float aa=clamp(.49*fwidth(h),.00056,.0031);
     float halfWidth=.021+.0023*joy;
     float v=localPt.x/halfWidth,rise=min(1.,v*v);
     float bottom=.0484+.0061*rise-.0175*joy*sqrt(1.-rise);
     float top=.0497+.0051*rise+.0087*joy*(1.-rise);
     float trim=max(abs(localPt.x)-halfWidth,max(bottom-h-.0007,h-top-.0008));
     float mask=1.-smoothstep(-aa,aa,trim);
     vec3 lip=vec3(.371,.132,.107);
     float inner=smoothstep(.0011,.0036,min(halfWidth-abs(localPt.x),min(h-bottom,top-h)));
     float tongue=1.-smoothstep(.27,.534,(h-bottom)/max(.0001,top-bottom)+.12*rise);
     vec3 tint=mix(vec3(.414,.133,.147),vec3(.93,.474,.386),tongue);
     lip=mix(lip,tint,inner);
     float arc=abs(bottom-h-.0058+.001*rise);
     c=mix(c,vec3(.887,.567,.423),.34*(1.-smoothstep(.001,.0024+aa,arc))*(1.-smoothstep(.15,.54,abs(v))));
     c=mix(c,lip*(.84+.18*key),.97*mask);
   }
   if(m>14.5&&m<16.8)c=base*(m>16.45?1.22:.842+.166*sh);
   if(m>16.8&&m<17.7)c+=.442*pow(shine,23.)+.117*rim;
   if(m>17.7){
       c=base*vec3(.781,1.223,1.479)*(.628+.443*facing)+vec3(.043,.128,.149);
       c+=vec3(.51,.823,.95)*pow(shine,15.)+.176*rim;
   }
   // Preserve the painted half-tones on the face under the fringe.
   gl_FragColor=vec4(air(c,place),skin||m>14.5?.876:.929);
}`


export function dress(shop){
  const actor=shop.make(tailor(),{height:.821,width:2.62,outfit})
  actor.joy=actor.opaque.material.uniforms.joy={value:0}
  return actor
}

import {gust} from './gust.js'
const Q=()=>new T.Quaternion()
// Pilot seat corners in the airframe's own coordinates. As she leans
// into a bank, solve for the elbow in the frame of her moving blouse.
// This keeps both palms planted on the leather while the shoulders move.
function brace(n,s){
   const upper=n['shoulder'+s],lower=n['elbow'+s],palm=n['palm'+s]
   const worldToChest=n.body.quaternion.clone().invert()
   let goal=V(.216*s,.752,-.673)
   goal.sub(n.pelvis.position).sub(n.body.position).applyQuaternion(worldToChest).sub(upper.position)
   let length=clamp(goal.length(),.12,.4397),direction=goal.normalize()
   let reach=(.224*.224-.216*.216+length*length)/(2*length)
   let lift=sqrt(max(0,.224*.224-reach*reach))
   let pole=V(.582*s,-1.,.031)
   pole.addScaledVector(direction,-pole.dot(direction)).normalize()
   const joint=pole.multiplyScalar(lift).addScaledVector(direction,reach)
   const forearm=Q().setFromUnitVectors(down,direction.multiplyScalar(length).sub(joint).normalize())
   upper.quaternion.setFromUnitVectors(down,joint.normalize())
   lower.quaternion.copy(upper.quaternion).invert().multiply(forearm)
   let co=cos(.073),si=sin(.073)
   const rest=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,s*co,s*si),V(0,si,-co),V(-s,0,0)))
   palm.quaternion.copy(forearm).invert().multiply(worldToChest).multiply(rest)
}
function hinge(x=0){return {x,v:0}}
function spring(h,target,rate,dt,damping=.76){
 if(dt===0){h.x=target;h.v=0;return h.x}
 let size=Math.ceil(dt*112),step=dt/size
 for(let i=0;i<size;i++){
    h.v+=((target-h.x)*rate*rate-2.*rate*damping*h.v)*step
    h.x+=h.v*step
 }
 return h.x
}
// Rotations accumulate down each plait. Goals are specified as absolute
// inclinations, so an accelerating turn never winds seven hinges around
// each other. The free ends follow the head with a short phase lag.
function braids(n){
 let strands=sides.map(s=>Array.from({length:hairLinks},(_,i)=>({
   bone:n['plait'+s+'_'+i],pitch:hinge(),swing:hinge()
 })))
 let pendant=hinge(),loose=hinge()
 return function(dt,time,p,facing,motion,run,flight,vSpeed,twist,land,step,ride=0){
    const air=gust(p.x,p.z,time)
    const breeze=air*(.783*cos(facing)-.622*sin(facing))
    const draft=air*(.783*sin(facing)+.622*cos(facing))
    const drive=motion*.194+run*.377+flight*.162+.504*ride
    const slap=clamp(vSpeed*.039,-.253,.211)
    const sway=twist*.056+breeze*.267+.071*sin(time*2.26)+motion*.084*sin(step+.52)
    const head=n.head.rotation,body=n.body.rotation
    for(let k=0;k<2;k++){
       let s=sides[k],prevX=0,prevZ=0
       for(let i=0;i<hairLinks;i++){
          let f=i/(hairLinks-1),item=strands[k][i]
          let flutter=(.034+.106*motion+.049*air)*sin(2.*step-2.53*f+s*.47+time*.45)
          let x=.48-.34*f+drive*(.84+.24*f)+flutter+land*.25-slap*f-draft*.214
          let z=s*(.422-.219*f+.13*motion+.051*cos(time*3.72-1.72*f+s)) + sway*(.46+.59*f)
          if(i){
             x=lerp(x,prevX-.042,.45)
             z=lerp(z,prevZ-s*.031,.55)
          }
          x-=.43*(body.x+head.x)
          const u=clamp(spring(item.pitch,clamp(x,.042,1.43),30.-f*13.,dt,.67),.012,1.56)
          let v=spring(item.swing,clamp(z,-1.,1.),28.-f*13.,dt,.651)
          if(i<3)v=s*max(.234-i*.062,s*v)
          item.bone.rotation.set(u-prevX,0,v-prevZ,'ZXY')
          prevX=u;prevZ=v
       }
       n['end'+s].rotation.set(-.13-.18*sin(time*4.31+s+step)*motion,.05*s,.098*s-.34*sway)
       n['bow'+k].rotation.set(.37+drive*.97+.072*sin(time*5.63+k)+.067*air,.121*k,-.21-.11*k-.08*cos(step))
    }
    let twistP=spring(pendant,-.064-.224*run-.167*flight-.192*land-.157*abs(sin(step))*motion-.065*ride,25,dt)
    let swingP=spring(loose,.12*twist+.232*motion*sin(step)+.048*sin(time*3.)+.07*breeze,19,dt)
    n.pendant.rotation.set(min(.05,twistP),0,clamp(swingP,-.83,.83))
 }
}
function gaze(n,t,idle,angle,look,activity,air,steer,breath,ride){
   const wave=sin(t*.753)+.34*sin(t*1.367)
   const a=sin(.283*t-.8),b=sin(.611*t+.14)
   const glancing=idle*S(a,-.31,.36)*S(b,-.78,-.11)
   const turned=.583*sin(delta(angle,look+PI))
   n.head.rotation.set(-.05+.042*wave*idle-.11*glancing-.118*activity-.103*air+.042*breath-.077*ride,
      idle*(.118*wave+glancing*.483+.194*turned)+clamp(steer*.024,-.267,.267)+.044*ride*sin(t*1.1),
      -.038*idle-.04*glancing+.019*wave-.052*air,'YXZ')
   // The second blink in some pairs is briefer and never in phase with gait.
   let cycle=(t+1.718)%16.758,blink=0
   for(let [at,dur] of [[3.26,.149],[7.982,.163],[8.337,.127],[11.353,.151],[15.4,.154]]){
      let v=(cycle-at)/dur
      if(v>0&&v<1)blink=max(blink,1.-S(abs(v-.422),.005,v<.422?.422:.578))
   }
   for(let s of sides){
      n['eye'+s].scale.y=1.-blink*.951
      n['eye'+s].position.z=.0029*blink
   }
}


export function traveler({shop,cam}){
 const actor=dress(shop),n=actor.link,root=n.root,plaits=braids(n)
 const legs=sides.map((s,i)=>({
    s,upper:n['leg'+s],lower:n['knee'+s],shoe:n['boot'+s],trace:actor.footprints[i]
 }))
 let riding=false
 function ride(dt,time,craft){
    const status=craft.status()
    if(!status)return
    let {bank,climb,bearing,speed,phase,arm,seat}=status
    let sway=sin(phase)*.007
    root.position.copy(craft.root.position)
    root.quaternion.copy(craft.root.quaternion)
    root.scale.setScalar(1)
    n.pelvis.position.set(0,.365,-1.072)
    n.body.position.y=.048+.004*sin(time*1.643)
    let lean=clamp(.132+.173*S(speed,1.45,18.)+.067*climb+sway,.091,.379)
    n.body.rotation.set(lean,-.232*bank,.293*bank,'YXZ')
    gaze(n,time,.297,bearing+PI,bearing,.416,0,bank*2.,sin(time*1.864),1)
    n.head.rotation.x-=.882*(lean-.117)
    n.head.rotation.y-=.586*bank
    actor.joy.value=.676+.21*S(speed,1.16,14.)+.078*sin(time*2.42)
    for(let l of legs){
       const s=l.s
       brace(n,s)
       l.upper.rotation.set(-1.455,0,s*.216,'XZY')
       l.lower.rotation.set(1.623,0,-s*.177)
       l.shoe.rotation.set(-.162,s*.073,0)
       l.trace.set(0,0,0,0)
    }
    plaits(riding?dt:0,time,root.position,bearing+PI,.537,.228,0,0,bank*3,0,time*2.32,.39+.61*S(speed,.116,16.922))
    riding=true
    actor.refresh()
    if(n.head.getWorldPosition(V()).distanceTo(cam.position)<.404)actor.opaque.visible=false
 }
 return {ride}
}
