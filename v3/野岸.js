import {ivyBlade} from './常春藤.js'
import {Float32BufferAttribute} from 'three'
import {v,polar,D,TAU,rng,sin,cos,abs,max,min,facade} from '../v2/造型.js'
import {level,basins,sill} from './水系.js'
import {ponds} from '../v2/庭院.js'

// The open faces of the old reservoir have three ages. Cut stone survives
// by the steps, broken blocks support low mounds, and here and there the
// soil has made a small shelf out over the water. Leave the sightline from
// the south sill to the arch clear, even with the camera near the ground.
export function rushes(W,seed,detail=false){
 const R=rng(seed)
 const leaves=[],leaf=[],ribs=[],flower=[],petals=[],hue=[]
 // Each side of a blade rolls away from the spine. The tip nods down,
 // with the greatest bend on the longest leaves at the edge of a clump.
 function blade(p,a,w,h,lean,attached=false){
    const i=leaves.length/3,x=sin(a),z=cos(a)
    const roll=.24*sin(3.19*a+p.z),curl=.295*h+.107*lean
    function point(u,t){
       const wave=sin(Math.PI*u)
       const dx=lean*u*(.647+.353*u),dz=w*t+.137*lean*roll*u*u
       const dy=h*u+wave*curl-.114*h*u*u*u+w*(t*roll-.31*abs(t))
       leaves.push(p.x+x*dx+z*dz,p.y+dy,p.z+z*dx-x*dz)
       // The pair halfway up a flower bends with that point on its stem.
       ribs.push(attached?t+8:t,u-5)
    }
    point(0,0)
    const knots=detail&&h>.053?[[.118,.47],[.262,.679],[.412,.884],[.567,1],
       [.681,.954],[.798,.731],[.919,.373]]:[[.285,.632],[.57,1],[.811,.711]]
    for(const [u,width] of knots){
       point(u,-width);point(u,0);point(u,width)
    }
    const tip=i+knots.length*3+1
    point(1,0)
    leaf.push(i,i+1,i+2,i,i+2,i+3)
    for(let j=i+1;j<tip-3;j+=3){
       for(let k=j;k<=j+1;k++)leaf.push(k,k+3,k+1,k+1,k+3,k+4)
    }
    leaf.push(tip-3,tip,tip-2,tip-2,tip,tip-1)
 }
 // Put woodland flowers in a separate UV band from floating lilies.
 // U selects the same sway as the leaves. Negative V identifies the
 // stems and golden centres in the shared petal material.
 const flowerUV=(u,t)=>hue.push(u-100,t)
 function windflower(base,p,a,w,coral=false){
    const r=min(.00196,.084*w)
    const x=cos(a),z=-sin(a),h=p.y-base.y
    const steps=detail?6:2
    for(let j=0;j<=steps;j++){
       const t=j/steps,d=.53*t+.47*t*t
       const curve=detail?h*.056*sin(a*3.1)*sin(t*Math.PI*2):0
       const cx=base.x+(p.x-base.x)*d+curve*x,cz=base.z+(p.z-base.z)*d+curve*z
       const k=flower.length/3
       for(let u=0;u<3;u++){
          const b=a+TAU*u/3
          flower.push(cx+r*cos(b),base.y+t*h,cz+r*sin(b))
          flowerUV(u,-7+t)
          const next=(u+1)%3
          if(j)petals.push(k-3+u,k+u,k-3+next,k-3+next,k+u,k+next)
       }
       if(j===steps/2){
          const start=v(cx,base.y+.5*h,cz)
          blade(start,a+1.135,.25*w,.285*h,1.92*w,true)
          blade(start,a-1.738,.196*w,.194*h,1.52*w,true)
       }
    }
    // A low calyx joins the stem to the cup, including the underside
    // visible at water level. Open and younger blooms lean separately.
    const age=.5+.5*cos(p.x*12.75+p.z*4.1+a)
    if(detail||coral){
       const foot=flower.length/3
       flower.push(p.x,p.y-w*.078,p.z);flowerUV(0,-6)
       for(let i=0;i<10;i++){
          const b=a+i*TAU/10,r=w*(i%2?.151:.311)
          flower.push(p.x+sin(b)*r,p.y+w*(i%2?.131:.19),p.z+cos(b)*r)
          flowerUV(i,-6)
          petals.push(foot,foot+1+(i+1)%10,foot+1+i)
       }
    }
    const centre=flower.length/3
    flower.push(p.x,p.y+w*(coral?.451:.347),p.z);flowerUV(0,-1)
    for(let j=0;j<5;j++){
       const b=a+j*TAU/5
       flower.push(p.x+sin(b)*w*.291,p.y+.151*w,p.z+cos(b)*w*.291)
       flowerUV(j,-1)
       petals.push(centre,centre+1+j,centre+1+(j+1)%5)
    }
    for(let j=0;j<5;j++){
       const b=a+j*TAU/5,n=flower.length/3
       const dx=sin(b)*w,dz=cos(b)*w
       if(coral){
          // Broad, overlapping lips with a dent in the centre. A twist
          // between petals breaks the radial symmetry of the open cup.
          const cup=R(.56,.78)-.349*age,lean=.175*sin(a*3.14)
          for(let k=0;k<=7;k++){
             const u=k/7
             for(let i=0;i<5;i++){
                const s=i*.5-1,rim=u*u*u
                const t=s*(.043+.518*Math.pow(sin(2.48*u),.82))+.126*u
                const reach=.056+u*(.813+.174*age)-.194*rim*s*s-.05*rim*cos(5.2*s)
                const y=.085+cup*u*(1.38-.38*u)+.091*s*s*u+.136*t+.035*sin(6*s+b)*u
                flower.push(p.x+dx*reach+dz*t,p.y+w*y+lean*(dx*x+dz*z)*u,p.z+dz*reach-dx*t)
                flowerUV(-100+.48*s,u)
                if(k&&i){
                   const q=flower.length/3-1
                   petals.push(q-6,q-1,q,q-6,q,q-5)
                }
             }
          }
          continue
       }
       if(detail&&w>.0075){
          // Round, cupped flowers with a rim of transmitted light.
          const cup=.401+.207*sin(a+b*3)
          for(let k=0;k<=6;k++){
             const u=k/6,h=.055+u*.89
             for(const side of [-1,0,1]){
                const t=side*(.044+.448*sin(u*2.94)),reach=h-.143*t*t
                const lift=.13+u*u*cup+.284*abs(t)+.059*sin(k*1.83+b)
                flower.push(p.x+dx*reach+dz*t,p.y+w*lift+.392*(dx*x+dz*z)*u,p.z+dz*reach-dx*t)
                flowerUV(t,u)
             }
             if(k)for(const i of [0,1]){
                const l=n+3*k+i
                petals.push(l-3,l,l+1,l-3,l+1,l-2)
             }
          }
          continue
       }
       for(const [u,t,h] of [[.08,0,.08],[.62,.36,.21],[.99,.213,.339],[1,-.125,.41],[.635,-.348,.223]]){
          flower.push(p.x+dx*u+dz*t,p.y+w*h+.271*u*(dx*x+dz*z),p.z+dz*u-dx*t)
          flowerUV(t,u)
       }
       for(let k=1;k<4;k++)petals.push(n,n+k+1,n+k)
    }
 }
 // Marsh mallows cover the retreat. Fold the broad blades along a
 // curved rib and stagger the scallops between adjacent leaves.
 function mallow(p,a,size,open,height){
    const close=detail&&size>.058
    const rows=close?15:9
    const pleats=close?[-1,-.88,-.652,-.327,0,.327,.652,.88,1]:[-1,-.468,0,.468,1]
    for(let j=0;j<6;j++){
       const b=a+j*2.399,w=size*R(.25,.42),run=size*R(.48,.79)
       const lift=size*R(.29,.79),roll=R(-.716,.816)
       const x=sin(b),z=cos(b)
       for(let i=0;i<=rows;i++){
          const t=i/rows,width=Math.sqrt(sin(Math.PI*t))*(1.216-.471*t)*(.94+.07*cos(t*25))
          for(const m of pleats){
             const u=m*width,d=t*run+w*(.054*cos(m*8.16)-.103*abs(u))
             const fold=close?.089*u*sin(t*17+b)+.042*cos(t*26-2.4*abs(m))*width-.226*u*u:0
             const y=lift*sin(t*2.079)+w*(u*roll-.218*abs(u)-t*t*.541+fold)
             const l=leaves.length/3
             leaves.push(p.x+d*x+w*z*u,p.y+y*height,p.z+d*z-w*x*u)
             ribs.push(u,t-5)
             const last=l-pleats.length
             if(i&&m!==-1)leaf.push(last-1,last,l,last-1,l,l-1)
          }
       }
    }
    if(open){
       const tip=polar(size*.471,a,p.y+size*height*R(.717,.954),p.x,p.z)
       windflower(p,tip,a,size*R(.136,.211),true)
    }
 }
 // A leaf hangs from its petiole and folds either side of its rib.
 // The two basal lobes point back up the vine, the terminal lobe tapers.
 const ivyR=rng(seed+8123)
 function ivyLeaf(p,a,w,side){
    const x=sin(a),z=cos(a),yaw=side*ivyR(.206,.937)
    const width=ivyR(1.18,1.81),tilt=ivyR(.17,.47),twist=ivyR(-.38,.38)
    const bend=ivyR(-.29,.29),curl=ivyR(.11,.32)
    ivyBlade((u,t,lift)=>{
       const k=leaves.length/3,d=t*1.62,q=u*width+t*t*bend
       const depth=d*tilt+lift*1.38+twist*q+sin(t*2.94)*curl
       const span=q*cos(yaw)+d*sin(yaw)
       leaves.push(p.x+w*(x*depth+z*span),p.y+w*(q*sin(yaw)-d*cos(yaw)),p.z+w*(z*depth-x*span))
       ribs.push(u*1.83,t/1.17-5)
       return k
    },leaf,ivyR)
 }
 function spray(p,size,open=true){
    const ph=R(0,TAU),count=Math.ceil(R(7,12))
    for(let k=0;k<count;k++){
       const a=ph+2.397*k+R(-.21,.21),t=k/count
       const h=size*R(.71,1.041)*(1.-.712*t)
       blade(p,a,size*R(.087,.157),h,R(.527,.942)*size*(.68+.731*t))
    }
    if(open)for(let j=0;j<3;j++){
       const a=ph+2.42*j,tip=polar(size*R(.214,.57),a,p.y+size*R(.888,1.329),p.x,p.z)
       windflower(p,tip,a,min(.036,size*R(.123,.223)))
    }
 }
 function finish(){
    for(const [surface,xyz,ids,uv] of [['frond',leaves,leaf,ribs],['petal',flower,petals,hue]]){
       if(!ids.length)continue
       W.tint(surface)
       const g=W.raw(xyz,ids)
       g.setAttribute('grainMap',new Float32BufferAttribute(uv,2))
       W.put(g)
    }
 }
 return {spray,windflower,mallow,ivyLeaf,finish}
}

// A split mantle falls from the cornice around one side of a shaft.
export function ivy(W,centre,a,height,radius,plant,R){
 const N=Math.ceil(height/.121)
 const {x,y,z}=centre
 const paths=[]
 for(let s=0;s<3;s++){
    const points=[]
    const start=s===0?0:s===1?.351:.793
    for(let i=0;i<=N;i++){
       const t=i/N
       if(t<start&&t>.01)continue
       if(!i&&start)continue
       const angle=a+.544*sin(7.9*t+.241*s)+1.1*t+s*.355+.134*cos(t*18.4)
       const r=radius+.014+.038*cos(8*t)
       const p=polar(r,angle,y+t*height,x,z)
       if(i>0&&R()<.94){
          const span=R(.034,.133)*(1.28-.74*t)
          W.tint('bush');W.oval(p,span,span*1.346,span*.738,angle,1)
          if(R()>.263)plant.spray(p,R(.052,.128),false)
       }
       points.push(p)
    }
    paths.push(points)
 }
 W.tint('twigs')
 for(const path of paths)for(let j=1;j<path.length;j++)W.beam(path[j-1],path[j],.017,.013,6)
}
function stones(W,R){
 // Collapsed sections and a pair of ends of a former crossing. They
 // point to each other across the inlet, not to the middle of the road.
 for(const [x,z,w,h,d,angle] of [
    [-3.753,26.889,.439,.183,.435,-.23],[-3.612,26.649,.637,.147,.312,-.27],
    [-3.277,26.933,.419,.144,.228,.316],[-3.536,27.461,.758,.351,.38,.12],
    [-3.62,27.891,.31,.149,.29,-.33],[-4.27,23.71,.277,.256,.75,.092],
    [3.822,24.694,.603,.273,.751,-.086],[3.861,24.167,.567,.358,.318,.066],
    [3.427,24.483,.397,.204,.792,-.187],[3.041,24.447,.367,.179,.443,.057],
    [3.832,27.228,.534,.178,.382,-.052],[3.221,27.388,.287,.237,.639,-.038],
    [-1.768,23.618,.461,.233,.419,.162],[-1.723,23.954,.414,.173,.391,-.124],
    [-1.774,28.149,.382,.163,.443,.036],[-1.687,27.844,.429,.143,.226,.148]
 ]){
    W.tint(R()>.341?'facing':'paver')
    const top=31.929+h
    W.box(v(x,top-h*.5,z),w,h,d,angle)
    if(h>.197){
       W.tint('bush')
       for(let i=0;i<4;i++){
          const k=R(.041,.122)
          W.oval(v(x+R(-.48,.48)*w,top+R(-.022,.007),z+R(-.4,.5)*d),k,k*.388,k*.889,angle,1)
       }
    }
 }
}
function well(W,R,plant){
 // Only a small, off-centre run still carries its lintel. Across the
 // rest of the arc, low plinths disappear into the encroaching lawn.
 const c=v(-21.37,32.106,16.84),r=1.582
 const h=1.453,start=-169*D,gap=21.5*D
 for(let k=-1;k<=6;k++){
    const a=start+k*gap,pos=polar(r,a,c.y,c.x,c.z)
    W.tint('stone')
    W.box(v(pos.x,c.y+.024,pos.z),.252,.156,.254,a)
    W.tint('chalk')
    W.lathe(pos,[[.12,.074],[.121,.12],[.094,.136],[.089,.185],[.103,.19],[.079,.227]],16)
    const tall=k>=0&&k<=4
    const top=tall?h:k===5?.629:.351
    const rows=[[],[],[],[]]
    for(let j=0;j<24;j++){
       const ph=j*TAU/24,lobe=j%2?.009:0
       const dh=tall?0:R(-.02,.031)+.041*cos(ph)
       const point=(w,dy)=>polar(w,ph,pos.y+dy,pos.x,pos.z)
       rows[0].push(point(.081-lobe,.215))
       rows[1].push(point(.069-lobe,top-.094+dh))
       rows[2].push(point(.065-lobe,top-.066+dh))
       rows[3].push(point(0,top-.067+dh))
    }
    W.put(W.skin(rows))
    if(tall){
       W.lathe(pos,[[.057,h-.12],[.079,h-.096],[.073,h-.063],[.116,h-.041],[.114,h]],16)
       W.box(v(pos.x,c.y+h,pos.z),.204,.06,.204,a)
       if(k!==4){
          const L=a-.03,U=a+gap+.03
          W.arc(r,.135,L,U,c.y+h+.027,c.y+h+.099,6,c)
          W.arc(r,.18,L,U,c.y+h+.098,c.y+h+.132,6,c)
       }
    }
    if(k===0||k===4)ivy(W,pos,a+1.72,h,.074,plant,R)
    if(!tall||k===3)plant.spray(polar(r-.038,a-.061,c.y+.049,c.x,c.z),R(.12,.23))
 }
}
// An old arcade survives between two turns in the canal. A few arches
// remain open all the way through, the western end sinks into the sod.
function gardenScreen(W,plant){
 const R=rng(70941)
 const r=12.494,az=-.101,x=-1.675,z=20.834
 const origin=polar(-r,az,31.872,x,z)
 const at=(u,h,rise=0)=>polar(r+rise,az+u/r,32+h,origin.x,origin.z)
 const cuts=Array.from({length:5},(_,j)=>[(j-2)*.303,.018,.219,.512,1,.011])
 W.tint('alabaster')
 W.put(facade(W,r,1.557/r,0,.611,.173,cuts),origin,az)
 for(let j=-3;j<=3;j++){
    const u=j*.219
    W.tint(j===2?'facing':'chalk')
    W.box(at(u,.488+R(-.006,.007)),.217,.071,.187,az+u/r)
    if(j===0||j===-1)continue
    const l=R(.056,.087)
    W.tint('bush')
    W.oval(at(u,.518,.029),l*1.27,l*.611,l*.92,az,1)
    plant.spray(at(u,.521,.061),l,false)
 }
 for(const side of [-1,1]){
    W.tint('facing')
    const b=az+side*.79/r
    W.box(at(.795*side,.212),.191,.692,.222,b)
    W.box(at(.795*side,.577),.227,.063,.263,b-.071)
    if(side===1)W.box(at(.801,.668),.204,.133,.205,b+.1)
    for(let j=0;j<8;j++){
       const p=at(side*R(.735,.907),.067,R(-.312,.327))
       W.tint('bush');W.oval(p,.124,R(.067,.211),.101,b,1)
       plant.spray(p,R(.052,.19),j===3)
    }
 }
 // A second, broken flight of ivy falls over the column capital.
 const d=v(.5,39.743,21.9)
 for(let i=0;i<7;i++){
    const a=-1.212+i*.119,h=i===4?1.952:R(.136,.872)
    const path=[],width=[]
    for(let j=0;j<=12;j++){
       const t=j/12,m=a+.047*sin(4.6*t+i)
       const p=polar(.887+.043*sin(t*2.184)+.029*sin(t*7.051),m,d.y+.26-h*t,d.x,d.z)
       path.push(p);width.push(.022-.017*t)
       const l=R(.064,.189)*(1.01-.59*t)
       W.tint('bush');W.oval(p,l,l*.867,l*.764,a,1)
       if(i%3===0&&j%3===0)plant.spray(p,l,false)
    }
    W.tint('twigs');W.sweep(path,width,6,21)
 }
 ivy(W,v(.5,32.855,21.9),-.499,3.626,.498,plant,R)
 ivy(W,v(11,34.753,15.1),1.134,3.309,.511,plant,R)
}
function waterside(W){
 // A projecting flag with chipped corners. Its back sits flush with the
 // path. The ledge is walkable, the little hollow behind it is all leaves.
 const {x,y,z}=sill
 const outline=[[-.247,.068],[-.223,.012],[-.194,0],[.193,0],[.216,.011],
    [.223,.028],[.285,.038],[.304,.116],[.298,.337],[-.231,.33],[-.243,.256]]
 const row=(k,h)=>outline.map(([u,w])=>v(x+k*u,y+h,z+.16+(w-.16)*k))
 const cap=row(.983,0),fan=[]
 for(let j=1;j<cap.length-1;j++)fan.push(0,j+1,j)
 W.tint('facing')
 W.put(W.skin([row(.977,-.082),row(1,-.007),cap],true))
 W.tint('paver')
 W.put(W.raw(cap.flatMap(p=>p.toArray()),fan))
 const R=rng(54231)
 const plant=rushes(W,24890,true)
 for(const [dx,dz,r,n] of [[.288,.073,.098,12],[-.19,.281,.088,7],
    [.184,.284,.106,12],[-.035,.289,.128,13],[.084,.343,.155,8]]){
    for(let j=0;j<n;j++){
       const a=j*2.399+dx,d=r*Math.sqrt(j/n)
       const p=v(x+dx+d*sin(a),y-.012,z+dz+d*cos(a)*.681)
       const s=r*R(.753,1.199)*(1.11-.336*j/n)
       // Low leaves along the approach let a child see over the hollow.
       const pocket=min(1,max(0,(p.z-z-.206)*12.4))*(1-min(1,max(0,(p.x-x+.048)*11)))
       const height=.48+.52*min(1,max(0,(p.x-x-.022)*6))+.194*pocket
       plant.mallow(p,a,s,j%3===1&&(p.x>x+.067||j===1),height)
       if(j%2===0)plant.spray(p,s*.856*height,false)
    }
 }
 // Root the small plants on the stone return, leaving a still patch
 // of water between the two banks for the passing insects and fish.
 for(const [dx,w] of [[-.788,.146],[-.599,.068],[.418,.107]]){
    for(let k=0;k<9;k++){
       const b=R(0,TAU),u=dx+w*sin(b)*R(.24,.93)
       const p=v(x+u,y-.011,z+.135+w*.156*cos(b))
       plant.spray(p,R(.023,.072),k===3)
       if(k%2)plant.ivyLeaf(p,b,R(.016,.031),k%4===1?1:-1)
       if(k%3===0)plant.mallow(p,b,R(.042,.075),k===0,.82)
    }
 }
 plant.finish()
}
// Thin strips of sedge where surviving joints collect soil. Leave the
// straight edges of the old wharf and the bays of cut stone in view.
// The ashlar takes its height from the same lip as the underwater walk.
function margins(W,plant){
 const R=rng(29314)
 for(const b of basins){
    if(b.id===2)continue
    for(const e of b.lines){
       if(b.id===1&&e.x< -5.6&&e.u> -8.4||b.id===0&&e.z===28.28&&e.u<e.x)continue
       if(e.L<.638)continue
       const angle=Math.atan2(e.nx,e.nz)
       const at=(t,d,h)=>v(e.x+t*e.a+e.nx*d,level+h,e.z+t*e.b+e.nz*d)
       const lean=R(.01,.27)
       for(let k=lean;k<e.L;k+=R(.78,1.58)){
          if(R()<.266)continue
          const span=min(e.L-k,R(.224,.824))
          if(span<.155)continue
          const m=Math.ceil(span*15)
          const wet=R(.044,.109)
          for(let j=0;j<=m;j++){
             const u=j/m,t=(k+u*span)/e.L
             const r=(.517+.536*sin(u*Math.PI))*R(.059,.125)
             const d=.016-wet*sin(u*Math.PI)+R(-.028,.034)
             const p=at(t,d,.022)
             W.tint('bush')
             W.oval(p,1.414*r,r*.361,r*.746,angle+R(-.32,.32),j%3?0:1)
             if(j%2)plant.spray(at(t,d+r*.57,.038),R(.046,.139),j===3&&k<.44)
             if(j%3===1)for(let l=0;l<4;l++){
                plant.ivyLeaf(at(t+R(-.034,.032)/e.L,d-r*.538,.038+R(-.01,.019)),
                   angle+3.14+R(-.621,.642),R(.019,.046),l%2?1:-1)
             }
          }
       }
    }
 }
}
export function wildBanks(W){
 const R=rng(384430),plant=rushes(W,27911)
 W.group('shoreline','水庭 · 缺口、叶丛与旧柱','lawn')
 stones(W,R)
 well(W,R,plant)
 ivy(W,v(.5,32.855,21.9),1.672,5.141,.503,plant,R)
 ivy(W,v(-18.65,32.848,14),-.463,2.762,.483,plant,R)
 for(const [x,z,w,h,a,n] of [
   [-3.341,27.633,.742,.49,.23,19],[-2.469,28.179,.483,.36,-.29,14],
   [1.961,28.193,.398,.37,-.517,11],[3.282,27.319,.817,.55,.562,23],
   [3.79,24.423,.52,.413,.541,18],[-2.816,20.81,.221,.18,.614,13],
   [-4.26,23.22,.371,.545,.004,15],[-1.896,23.395,.474,.378,.216,13],
   [.081,22.869,.82,.324,.329,9],[1.497,22.456,.282,.19,.5,5],
   [-22.38,17.71,.473,.321,-.345,15],[-20.694,15.311,.79,.57,1.586,17],
   [-9.531,17.464,.514,.399,.082,12],[-5.47,17.632,.37,.257,.052,8]
 ]){
    const r=max(w,h)
    W.tint('bush')
    for(let i=0;i<6;i++){
       const a0=i*2.415
       const u=x+w*.52*sin(a0),t=z+h*.59*cos(a0),s=r*R(.293,.66)
       W.oval(v(u,level+.013,t),s*.837,s*R(.137,.311),s*R(.437,.831),a+R(-.291,.289),1)
    }
    for(let i=0;i<n;i++){
       const q=i*2.431+a,rad=R(.43,1.12)
       const l=w*rad*sin(q),t=h*rad*cos(q)
       const at=v(x+l*cos(a)+t*sin(a),level+.016+r*.055*(1.-rad),z-l*sin(a)+t*cos(a))
       plant.spray(at,R(.081,.174)*(1.51-.456*rad),i%2===0)
    }
 }
 // Discontinuous wild strips instead of a hedge around every opening.
 for(const b of basins.slice(3)){
    const sides=b.lines.filter(e=>e.L>.69)
    for(let k=0;k<(b.id%3===0?3:1);k++){
       const e=sides[Math.floor(R()*sides.length)]
       const u=R(.061,.946),a=Math.atan2(e.nx,e.nz)
       const here=(t,d,h)=>v(e.x+e.a*t+d*e.nx,level+h,e.z+e.b*t+d*e.nz)
       for(let j=0;j<9;j++){
          const t=min(1,max(0,u+R(-.694,.61)/e.L)),s=R(.057,.26)*(1-.8*abs(t-u))
          const p=here(t,R(-.077,.27),.012)
          W.tint('bush')
          W.oval(p,s*1.381,s*R(.377,.797),s,a,1)
          if(R()>.39)plant.spray(p,R(.06,.146),R()>.76)
       }
    }
 }
 const [cx,cz]=ponds[0]
 for(const j of [3,4]){
    const a=(2+13*j)*D
    const c=polar(4.82,a,32.725,cx,cz)
    ivy(W,c,a+.539,j===3?.316:1.261,.15,plant,R)
    for(let k=0;k<9;k++){
       const p=polar(4.94+R(-.163,.583),a+R(-.071,.092),32.051,cx,cz)
       plant.spray(p,R(.048,.167),k%2===0)
    }
 }
 gardenScreen(W,plant)
 waterside(W)
 margins(W,plant)
 plant.finish()
}
