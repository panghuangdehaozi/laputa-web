import {v,PI,D,sin,cos,rng,TAU,polar,min,max,lerp} from './造型.js'
import {lots} from './地块.js'

// A measured span between two walls. The adjacent houses have distinct
// rotations relative to the street. End beams land beneath the actual sills.
function join(first,offset=0){
 const l=lots[first],r=lots[first+1],a=(l.az+r.az)*.5
 const near=max(l.rad-l.s*l.d*.5,r.rad-r.s*r.d*.5)
 const far=min(l.rad+l.s*l.d*.5,r.rad+r.s*r.d*.5)
 const middle=(near+far)*.5-offset
 const edge=(q,t,z)=>(
    q.rad*sin(q.az-q.a)+t*.5*q.w*q.s*Math.sign(cos(q.a-a))+(middle-z)*sin(q.a-a)
 )/cos(q.a-a)
 const left=z=>edge(l,1,z),right=z=>edge(r,-1,z)
 const x0=(left(0)+right(0))*.5
 const gap=right(0)-left(0)
 const p=(u,y,z)=>v((x0+u)*cos(a)+(middle-z)*sin(a),l.y+y,(middle-z)*cos(a)-(x0+u)*sin(a))
 return {a,p,gap,side:(sign,z)=>(sign>0?right(z):left(z))-x0}
}
const passages=[[6,.199,'gate'],[8,.05,'gallery'],[10,.074,'bell'],[2,.132,'trellis'],[31,.039,'gate'],[59,.216,'bell']]
export function partyWall(id,side){
 return passages.some(([i])=>(side<0?i:i+1)===id)
}
export function laneside(W){
 const {box,group,tint,beam,lathe,cyl,oval,put,skin}=W
 const garden=[]
 group('laneside','南街 · 跨巷的风廊与花门','oldWood')
 function span(first,zoff,kind){
    const {a,p,gap,side}=join(first,zoff)
    const R=rng(211073+first*749)
    const tall=kind==='gallery',arch=kind==='gate',wide=kind==='trellis',bell=kind==='bell'
    const X=gap*.5,width=2*X
    const timber=(x,y,z,w,h,d,m='oldWood',turn=0)=>{
       tint(m);box(p(x,y,z),w,h,d,a+turn)
    }
    const bay=(y,z,h,d,m='oldWood',over=.018)=>{
       const l=min(side(-1,z-.5*d),side(-1,z+.5*d))
       const r=max(side(1,z-.5*d),side(1,z+.5*d))
       timber(.5*(l+r),y,z,r-l+over*2,h,d,m)
    }
    const pole=(l,r,s,m='oldWood',n=6,S=s)=>{
       tint(m);beam(p(...l),p(...r),s,S,n)
    }
    const h=tall?.541:wide?.415:bell?.593:.392
    // Stone leaves and their tapered voussoirs are in perspective even
    // from beneath. Passers-by can see sky and moss through the passage.
    if(arch||tall){
       const depth=tall?.348:.156,bottom=tall?.263:.211
       const rad=X-(tall?.106:.064),rise=h-bottom-.094
       const dr=tall?.093:.069,N=tall?19:11
       for(const t of [-1,1]){
          const x=t*(rad+.5*dr)
          timber(x,.5*bottom,0,dr,bottom+.008,depth,tall?'oldPaving':'goldFlag')
          timber(x,.053,0,dr+.043,.112,depth+.047,'oldPaving')
          timber(x,bottom-.015,0,dr+.035,.032,depth+.029,'paver')
       }
       for(let j=0;j<N;j++){
          const lo=PI*j/N+.005,hi=PI*(j+1)/N-.005
          const key=j===(N-1)/2,K=key?.029:0
          const k=.5*depth+(key?.024:R(.001,.009))
          const point=(b,r,z)=>p((rad+r)*cos(b),bottom+(rise+r*.834)*sin(b),z)
          const end=b=>[point(b,-K,-k),point(b,dr,-k),point(b,dr,k),point(b,-K,k)]
          const A=end(lo),B=end(hi)
          tint(key?'umber':j%6===1?'oldPaving':R()<.448?'limeFlag':'goldFlag')
          put(skin([A,B],true))
          for(const row of [A,B])put(W.raw(row.flatMap(x=>x.toArray()),row===A?[2,1,0,0,3,2]:[0,1,2,2,3,0]))
          const fill=(b,q)=>[point(b,dr-.003,-q),point(b,dr-.003,q),p((rad+dr)*cos(b),h-.018,q),p((rad+dr)*cos(b),h-.018,-q)]
          tint('oldPaving')
          put(skin([fill(lo-.006,k-.031),fill(hi+.006,k-.031)],false))
       }
       bay(h-.027,0,.051,depth+.047,'paver')
       if(arch){
          const radius=first===6?.065:.057
          bay(h+.008,0,.031,.163,'oldPaving')
          for(let t of [-1,1]){
             const z=t*.161
             pole([0,h-.062,z*.724],[0,h-.062,z*.886],radius,'harbour',12)
             pole([0,h-.062,z*.88],[0,h-.062,z*.94],radius*.733,'pipe',12)
             for(let k=0;k<6;k++){
                const a=TAU*k/6
                pole([.009*cos(a),h-.062+.009*sin(a),z*.941],[.033*cos(a),h-.062+.033*sin(a),z*.946],.0067,'oldGold',5,.0036)
             }
             pole([0,h-.062,z*.915],[0,h-.062,z*.986],.012,'oldGold',10)
          }
          for(let j=0;j<width/.067;j++){
             tint(j%4===0?'umber':'fireClay')
             const x=-X+.028+.063*j
             beam(p(x,h+.022,-.122),p(x,h+.055,0),.032,.031,8)
             beam(p(x,h+.055,0),p(x,h+.022,.123),.032,.032,8)
          }
          pole([-X-.037,h+.061,0],[X+.037,h+.061,0],.027,'teak')
          garden.push([p,a,X,h+.04,kind,first])
       }
    }
    if(tall){
       const y=h+.011
       const Z=.192
       bay(y,0,.03,.458,'teak')
       for(let t of [-1,1]){
          const z=t*Z
          bay(y+.363,z,.041,.047,'teak')
          bay(y+.127,z,.022,.037,'oldWood')
          bay(y+.036,z,.022,.025,'sash')
          const count=5
          for(let j=0;j<=count;j++){
             const x=lerp(-X+.036,X-.036,j/count)
             timber(x,y+.181,z,.037,.358,.043,'teak')
             timber(x,y+.318,z,.057,.038,.065,'oldWood')
             timber(x,y+.028,z,.048,.051,.053,'sash')
             for(const dir of [-1,1]){
                if(dir===-1&&!j||dir===1&&j===count)continue
                pole([x,y+.226,z],[x+dir*.112,y+.354,z],.012,'oldWood',5,.008)
             }
             if(j===count)continue
             for(let q=1;q<5;q++){
                const u=x+q*(width-.072)/(count*5)
                timber(u,y+.076,z,.009,.078,.012,'harbour')
             }
          }
          bay(y+.342,t*.253,.04,.032,'oldWood')
          for(let j=0;j<7;j++){
             let x=lerp(-X+.064,X-.063,j/6)
             pole([x,y+.349,t*.267],[x,y+.501,0],.019,'teak',6)
             timber(x,y-.03,t*.217,.037,.056,.104,'oldWood')
          }
          // Rows of half round tiles follow the pitched under-roof.
          for(let j=0;j<6;j++){
             const r=.0433*j
             bay(y+.488-r*.527,t*(r+.022),.046,.058,'fireClay')
          }
          const N=Math.ceil(width/.046)
          for(let i=0;i<=N;i++){
             const x=(i/N-.5)*width
             pole([x,y+.518,0],[x,y+.367,.277*t],.024,R()<.293?'umber':'fireClay',8,.019)
          }
       }
       pole([-X-.04,y+.536,0],[X+.04,y+.536,0],.033,'teak',10)
       for(let t of [-1,1]){
          timber(t*.374,y+.078,Z+.069,.221,.074,.113,'oldWood')
          timber(t*.374,y+.103,Z+.064,.232,.023,.119,'sash')
          for(let i of [-1,1])timber(t*.374+i*.064,y+.029,Z+.046,.015,.031,.117,'harbour')
       }
       garden.push([p,a,X,y+.113,kind,first])
    }
    if(wide||bell){
       const w=wide?.183:.121
       for(let t of [-1,1]){
          const z=t*w
          bay(h,z,.061,.047,'teak')
          bay(h+.027,z,.025,.061,'oldWood')
          for(let k of [-1,1]){
             const x=side(k,z)-.052*k
             if(wide){
                timber(x,h*.5,z,.063,h,.054,'teak')
                timber(x,.039,z,.104,.091,.107,'oldPaving')
                timber(x,.087,z,.112,.023,.115,'paver')
                timber(x,h-.071,z,.097,.05,.086,'sash')
                pole([x,h-.169,z],[x-.217*k,h-.02,z],.024,'oldWood')
             }else{
                timber(x,h-.104,z,.047,.22,.054,'teak')
                pole([x,h-.191,z],[x-.118*k,h-.02,z],.016,'oldWood')
             }
          }
       }
       for(let j=0;j<width/.093;j++)timber(j*.093-X+.045,h+.06,0,.031,.051,(w+.086)*2,'oldWood',.032*cos(j))
       if(bell){
          bay(h+.09,0,.036,.382,'patina')
          for(let t of [-1,1])bay(h+.103,.187*t,.04,.042,'oldGold')
          pole([0,h+.081,0],[0,h-.041,0],.018,'moor',8)
          const center=p(0,h-.179,0)
          tint('oldGold')
          lathe(center,[[.081,0],[.093,.009],[.094,.019],[.074,.024],[.066,.051],[.047,.108],[.057,.123],[.043,.143],[.024,.157],[0,.162]],18)
          tint('harbour')
          lathe(center,[[.074,.049],[.073,.054],[.069,.069],[.063,.069],[.062,.067]],18)
          pole([0,h-.124,0],[0,h-.21,0],.006,'moor')
          tint('oldGold');oval(p(0,h-.203,0),.02,.031,.02,a)
       }
       garden.push([p,a,X,h+.091,kind,first])
    }
 }
 for(const args of passages)span(...args)
 eastSteps(W)
 garden.orange=orange(W)
 return garden
}

export function vines(S,list,springs){
 orangeLeaf(S,list.orange)
 const owner='lanewayRoses'
 for(let [p,a,X,h,kind,first] of list){
    const R=rng(173431+first*731)
    const flower=kind==='trellis'
    const colour=flower?[0xe9d4ff,0xb2a8fb,0xadaaf3]:first===6?[0xffb3a9,0xf3926e,0xffffff]:[0xfabc83,0xfff3d1,0xfda69b]
    const emerald=[0x6d9e52,0x428259,0x80b245,0x89c671,0xaec54a]
    const leaves=(P,w)=>{
       for(let j=0;j<5;j++){
          const b=R(0,TAU),l=w*R(.54,1.13)
          const q=P.clone().add(polar(l*.326,b,.079*l))
          S.patch(owner,'spray',R(0,16)|0,q,polar(l,b+1.57,R(-.241,.488)*l),polar(.627*l,b,.62*l),polar(.788,b,.618),.289*l,emerald[R(0,5)|0],R(.819,1.156),2,2,R()<.5)
       }
    }
    const droop=(q,dx,d)=>{
       const L=6
       const pts=[q]
       for(let k=1;k<=L;k++){
          const x=k/L
          const P=q.clone().add(v(dx*min(1,x*3)+.011*sin(k),-x*d,-.019*x))
          leaves(P,(1.4-x)*R(.028,.061))
          if(k>2&&R()<.39){
             const b=k*2.414
             S.bloom(P.clone().add(polar(.013,b,.008*cos(k))),b,.022,colour[R(0,3)|0],owner)
          }
          pts.push(P)
       }
       S.tendril(owner,pts,.0024)
    }
    if(kind==='gallery'){
       for(const side of [-1,1]){
          for(let j=0;j<6;j++){
             const P=p(.374*side+R(-.09,.09),h+.003,.261+R(-.026,.046))
             leaves(P,R(.063,.125))
             S.bloom(P.clone().add(v(.021,.04,-.044)),a,.023,colour[j%3],owner)
             if(j%4===0)droop(P,.029,R(.111,.23))
          }
       }
    }else{
       const gate=kind==='gate',z=flower?.253:gate?.107:.187
       for(let b=0;b<(flower?4:2);b++){
          const l=(b%2?-1:1)*X*R(.834,.977)
          const r=-l*(flower?R(.531,1.):R(-.211,.753))
          const k=R(.013,.083),pts=[]
          const N=flower?16:6
          for(let i=0;i<=N;i++){
             const u=i/N,x=lerp(l,r,u),z0=z*(b>1?-.734:1)+.018*sin(.451*i+b)
             const q=p(x,h+k*sin(u*PI)+.019*cos(i*1.1),z0)
             pts.push(q)
             leaves(q,R(.057,.122))
             if(b<2&&R()<(flower?.512:.255)){
                if(flower)springs.flower(q,R(.132,.242),a+PI+R(-.583,.441))
                else droop(q,R(-.05,.05),R(.037,.154))
             }
          }
          S.tendril(owner,pts,flower?.009:.006)
          if(!b&&kind!=='bell'){
             const steps=18,root=[]
             for(let i=0;i<=steps;i++){
                const t=i/steps
                const q=p(l+.052*sin(8*t),t*h,z-.052+.04*cos(t*9))
                if(i>3&&R()<.761)leaves(q,.082)
                root.push(q)
             }
             S.tendril(owner,root,.013)
          }
       }
    }
 }
}

function orange(W){
 const {tint,lathe,sweep,beam,oval,box}=W
 const R=rng(411102),a=-5.754*D
 const foot=polar(45.753,a,12.702)
 const p=(x,y,z)=>foot.clone().add(polar(x,a+PI*.5,y)).add(polar(-z,a,0))
 const fans=[]
 tint('paver')
 lathe(foot,[[.001,-.039],[.196,-.039],[.201,.014],[.183,.036],[.176,.046],[.175,.112],[.185,.118],[.192,.151],[.177,.163],[.153,.165],[.143,.072]],16)
 tint('oldPaving')
 for(let j=0;j<16;j++){
    const t=j*PI/8
    box(p(.173*sin(t),.079,.173*cos(t)),.041,.057,.017,a-t)
 }
 tint('oldWood')
 W.cyl(p(0,.14,0),.153,.153,.012,24)
 tint('orchard')
 const trunk=[[0,.096,0],[.006,.186,-.013],[-.009,.314,.042],[-.047,.506,.026],[.017,.738,.098],[-.092,.971,.139]]
 const chain=trunk.map(q=>p(...q))
 sweep(chain,[.09,.066,.052,.04,.039,.018],13,25,.096)
 for(let t of [-1,1])sweep([chain[1],p(.056*t,.161,.009),p(.128*t,.139,.053)],[.037,.024,.012],7,9)
 for(let i=0;i<12;i++){
    const dir=2.4*i-.791
    const h=R(.558,.73)+i*.047
    const len=R(.27,.433)*(.9+.231*cos(i*1.96))
    const x=min(.233,.71*len*sin(dir)-.098),z=len*cos(dir)+.188
    const end=p(x,h,z),bend=p(.593*x,h-.11,.571*z),first=chain[i<3?2:i<6?3:4]
    const offset=first.clone().lerp(bend,.42).add(v(0,.061,-.021))
    tint('orchard')
    sweep([first,offset,bend,end],[.024,.018,.014,.007],7,11,.116)
    for(let k=0;k<5;k++){
       const a=dir+2.408*k
       const tip=end.clone().add(polar(R(.059,.188),a,R(-.082,.117)))
       tint('orchard')
       beam(end,tip,.006,.003,5)
       fans.push([tip,a,k===1])
       if(R()<.309){
          const fruit=tip.clone().add(v(.006,-.046,.007))
          beam(tip,fruit,.0021,.0017,5)
          tint(R()<.52?'oldGold':'dial')
          oval(fruit,.015,.017,.015,a,1)
          tint('moor')
          oval(fruit.clone().add(v(0,.016,0)),.007,.003,.009,a,0)
       }
    }
 }
 return [fans,p]
}
function orangeLeaf(S,[fans,p]){
 const R=rng(23213),k='citrus'
 for(let [tip,a,bloom] of fans){
    const hue=tip.y>13.536?0xa9d35d:0x599847
    for(let j=0;j<7;j++){
       const w=R(.126,.23),b=a+j*2.032
       const q=tip.clone().add(polar(w*.224,b,.01))
       const n=polar(.77,b,.638)
       S.patch(k,'spray',R(0,16)|0,q,polar(w,b+PI*.5,R(-.41,.28)*w),polar(.443*w,b,.789*w),n,w*.278,hue,R(.812,1.182),2,2,j%2===0)
       if(j%2===0)S.frond(k,tip,n,w*.62,b,R(.87,1.29),hue)
       if(bloom&&j===5)S.bloom(q,b,.018,0xfffbea,k)
    }
 }
 for(let j=0;j<36;j++){
    const a=j*1.421
    const q=p(.138*sin(a),.144,.138*cos(a))
    S.frond(k,q,polar(.657,a,.729),R(.047,.129),a,R(.84,1.31),0x6eac51)
 }
}

// The east alley is the only one opening directly onto the old rampart.
// Land on its 1.75 metre rise with a flight built to a short walking stride.
const E=118.312*D
export function throughEast(r,a,extra=0){
 return r>=46.19-extra&&r<47.689+extra&&Math.abs(r*sin(a-E))<.21+extra&&cos(a-E)>.99
}
function eastSteps(W){
 const {box,beam,tint,cyl}=W
 const width=.318,R=rng(11358)
 const p=(d,t,h)=>polar(d,E,12.48+h).add(polar(t,E+PI*.5,0))
 const N=10,start=46.374,l=.0485
 const stage=(i,h)=>p(start+(i+.5)*l,0,h)
 for(let j=0;j<N;j++){
    const top=.01819*(j+1)
    tint('oldPaving')
    box(stage(j,top*.5-.014),width,top+.01,l+.0003,E)
    const split=R(-.089,.069)
    for(let side of [-1,1]){
       const size=width*.5-split*side
       const cap=p(start+(j+.5)*l-.0037,split+side*size*.5,top-.0089)
       tint(j%4===0?'goldFlag':R()<.381?'silverFlag':'limeFlag')
       box(cap,size-.0009,.0179,l-.00045,E)
       if(j%2===0){
          tint('oldPaving')
          const r=start+(j+.998)*l
          box(p(r,side*.171,top*.5-.012),.048,top+.057,2*l+.003,E)
          tint('paver')
          box(p(r,side*.171,top+.026),.053,.019,2*l-.001,E)
       }
    }
 }
 // A low inside rail stays behind the lip of the arched gate.
 for(let s of [-1,1]){
    let last
    for(let i of [0,4,8]){
       const h=.01819*(i+1)
       const at=y=>p(start+(i+1)*l,.171*s,h+y)
       tint('harbour')
       cyl(at(.087),.006,.009,.129,9)
       tint('oldGold')
       cyl(at(.042),.014,.017,.022,12)
       cyl(at(.143),.012,.011,.018,10)
       if(last){
          tint('pipe')
          beam(at(.136),last,.007,.007,8)
       }
       last=at(.136)
    }
 }
 // The paved cut crosses the planted walk and fans into the crown of
 // the old stone wall. Changes in height stay below a single riser.
 for(let i=0;i<8;i++){
    const t=i/7
    const a=start+N*l+i*.102
    const h=.193-.006*t+.0027*sin(6*t)
    const width=.158+.067*t
    const line=.026*cos(1.23*i)
    for(let s of [-1,1]){
       const w=width-line*s
       tint(R()<.611?'oldPaving':'goldFlag')
       box(p(a+.051,line+s*w*.5,h-.057),w-.001,.114,.101,E)
    }
 }
}
