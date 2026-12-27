import * as T from 'three'
import {v,workshop,facade,polar,sin,cos,PI,TAU,rng,lerp} from '../v2/造型.js'
import {mouth,level} from './水系.js'

// This chamber is drawn through the water aperture. It occupies the closed
// part of the island, without cutting away a storey of the exterior city.
// Coordinates, scale, up and lens are shared with the meadow.
export function fronds(W,start,R,length){
 const {tint,oval,put,skin}=W
 const steps=start.y<18?5:start.y<24?6:8
 tint('silt')
 oval(start,.096,.052,.08,R(0,TAU),start.y<23||length<.37?0:1)
 tint('fronds')
 for(let j=0;j<7;j++){
    const a=R(0,TAU),phase=R(0,TAU),L=length*R(.33,1.26)
    const rows=[],down=j<3,small=L<.301||start.y<16
    const n=small?4:steps
    for(let k=0;k<=n;k++){
       const t=k/n,s=t*L
       const bend=(.582*t+.178*sin(t*4.38))*L
       const x=start.x+sin(a)*bend+.086*s*sin(8*t+phase)
       const z=start.z+cos(a)*bend+.084*s*cos(4.2*t+phase)
       const y=start.y+s*(down?-.86:.87-.61*t)
       const w=.038*(.16+.84*sin(t*PI))*(1.-t*.42),az=a+t*2.4
       const left=v(x-w*cos(az),y,z+w*sin(az)),right=v(x+w*cos(az),y,z-w*sin(az))
       rows.push(small?[left,right]:[left,v(x,y+w*.43,z),right])
    }
    put(skin(rows,false,false))
 }
}

// Ribbon weed spreads only from the silt caught above a ledge. A few
// older leaves curl down the outer face and split up the straight edges.
// Bake all fans into the existing silt and leaf buffers.
function waterFern(W,base,angle,size,R,slope=0,ledge=false){
 const at=(u,h,d)=>v(base.x+u*cos(angle)+d*sin(angle),base.y+h,base.z-u*sin(angle)+d*cos(angle))
 W.tint('silt')
 for(let j=0;j<5;j++){
    const t=j*.5-1,s=size*(1.13-.58*Math.abs(t))
    const x=t*size*.28
    W.oval(at(x,x*slope-.01,-.04),s*R(.122,.205),s*R(.035,.082),s*.116,angle,ledge||base.y<20||s<.462?0:1)
 }
 W.tint('fronds')
 const lean=R(-.27,.36),fan=R(.86,1.48)
 // The lens stays above the lower gallery. Its small blades keep their
 // silhouette and curl, but do not need a folded midrib in the distance.
 const far=ledge||base.y<13,steps=far?5:base.y<20?6:base.y<24?8:9
 for(let j=0;j<15;j++){
    const start=size*R(-.287,.287),bend=R(-.364,.412)+lean
    const L=size*R(.38,1.274)*fan,phase=R(-PI,PI)
    const drop=j%5<3,width=R(.015,.049),twist=R(-1.44,1.6),rows=[]
    for(let k=0;k<=steps;k++){
       const t=k/steps
       const x=start+L*(bend*t+.071*t*sin(5.64*t+phase))
       const y=start*slope+L*(drop?(.408-1.321*t)*t:t*(.724-.634*t*t))
       const d=L*(.304*t+.088*t*sin(6.378*t+phase)+.062*sin(t*PI))-.011
       const w=width*(.09+sin(PI*t))*(1.-.396*t)
       const a=phase*.16+twist*t
       const b=cos(a)*w,c=sin(a)*w
       const left=at(x-b,y,d-c),right=at(x+b,y,d+c)
       rows.push(far?[left,right]:[left,at(x,y+w*.193,d+w*.51),right])
    }
    W.put(W.skin(rows,false,false))
 }
 W.tint('limestone')
}

function balcony(W,foot,theta,width,reach,R){
 const {tint,put,raw,lathe,box,skin}=W
 const pos=(x,y,z)=>v(foot.x+x*cos(theta)+z*sin(theta),foot.y+y,foot.z-x*sin(theta)+z*cos(theta))
 const q=(x,y,z,b,h,d)=>box(pos(x,y,z),b,h,d,theta)
 const half=width*.5
 tint('coping')
 q(0,-.082,reach*.44,width+.064,.105,reach+.17)
 q(0,-.143,reach*.45,width+.143,.039,reach+.211)
 q(0,-.195,reach*.456,width-.056,.069,reach+.127)
 // A pair of carved brackets rather than a shelf stuck to the wall.
 for(const side of [-1,1]){
    const x=side*half*.686
    const profile=[[-.182,-.207],[reach*.97,-.207],[reach*.898,-.304],
      [reach*.558,-.359],[reach*.238,-.479],[reach*.111,-.757],[-.182,-.794]]
    const rows=[-.071,.071].map(offset=>profile.map(([z,y])=>pos(x+offset,y,z)))
    put(skin(rows))
    const flat=rows.flat().flatMap(p=>p.toArray()),indices=[]
    for(let j=1;j<profile.length-1;j++)indices.push(0,j,j+1,7,j+8,j+7)
    put(raw(flat,indices))
 }
 tint('limestone')
 const pitch=width/8
 for(let j=0;j<=8;j++){
    const x=(j-4)*pitch
    if(j>0&&j<8&&R()<.117)continue
    lathe(pos(x,0,reach),[[.057,-.042],[.056,.026],[.027,.052],[.043,.154],
        [.03,.209],[.052,.226],[.052,.274]],7)
 }
 for(const side of [-1,1]){
    for(let j=0;j<3;j++)q(side*half,.102,reach*j*.333,.063,.266,.074)
    q(side*half,.265,reach*.454,.113,.061,reach*1.12)
    q(side*half,.29,reach,.097,.162,.088)
 }
 q(0,.283,reach,width+.12,.064,.107)
 tint('silt')
 for(let k=0;k<9;k++){
    const x=R(-half,half)
    W.oval(pos(x,-.011,reach*R(.74,1)),R(.033,.159),R(.012,.054),.069,theta,0)
 }
 const roots=rng(Math.round((foot.x+foot.z)*1157))
 for(let k=0;k<3;k++)fronds(W,pos(-half+.129*k,-.019,reach+.071),roots,roots(.164,.52))
 if(roots()>.49&&foot.y<30.08)waterFern(W,pos(half-.136,.311,reach+.044),theta,roots(.426,.693),roots)
}

// Only build the city-facing half of the drums. Sleeves behind the
// apertures stop light leaking through two unrelated rows of windows.
// Long streamers colonise joints in the deeper masonry. Their cushions
// curl around projecting courses, clear of the tall windows below.
function seep(W,at,angle,r,h,L,R){
 const p=(s,y,d)=>at(angle+s/r,h+y,.112+d)
 W.tint('silt')
 const pad=[]
 for(let k=0;k<=8;k++){
    const t=k*.25-1,u=t*.433*L
    const w=(1-t*t)*L*R(.051,.136)+.004
    pad.push([p(u,w+.024,-.095),p(u,w,.047),p(u,-w,.068),p(u,-1.31*w,-.139)])
 }
 W.put(W.skin(pad,false,false))
 W.tint('fronds')
 const bias=R(-.28,.28)
 for(let j=0;j<16;j++){
    const root=R(-.371,.371),fan=root+bias,phase=R(0,TAU)
    const size=L*R(.33,1.43)*(1.-.9*Math.abs(root)),reach=R(.073,.246)
    const w=R(.019,.047)*L,rows=[]
    for(let k=0;k<=6;k++){
       const t=k/6
       const dx=root*L+size*t*(.7*fan+.084*sin(t*6.39+phase))
       const y=j%5===0?size*t*(.75-t*t*.52):size*t*(.27-1.3*t)
       const z=.019+size*t*(reach+.086*cos(t*5.13+phase))+.21*size*sin(PI*t)
       const width=w*(.076+sin(PI*t))*(.97-t*.384)
       const a=phase+t*2.56
       const x=width*cos(a),d=width*sin(a)
       rows.push([p(dx-x,y,z-d),p(dx+x,y,z+d)])
    }
    W.put(W.skin(rows,false,false))
 }
 W.tint('limestone')
}

function drum(W,X,Z,r,theta,range,top,lo,count,pattern,R){
 const {put,tint,box,skin}=W
 const step=range/count,centre=v(X,0,Z),wet=rng(15174+Math.round(137*X))
 const runoff=rng(47713+Math.round(359*X))
 const at=(a,y,o=0)=>polar(r+o,a,y,X,Z)
 const strip=(low,high,b,d)=>[...Array(count*4+1)].map((_,i)=>{
    const a=theta-range*.5+range*i/(count*4)
    return [at(a,low,b),at(a,high,d)]
 })
 tint('recess')
 put(skin(strip(lo-.2,Math.min(top,level-.287)-.024,-.253,-.252),false,false))
 // A damp cap covers every sleeve below the plane. Never let the lens
 // above the water look down between the exterior and its dark lining.
 const bands=pattern.length
 let y=Math.min(top,level-.287)
 tint('silt')
 W.cyl(v(X,y-.039,Z),r+.006,r+.006,.081,72)
 tint('coping')
 W.lathe(centre,[[r-.134,y-.06],[r+.051,y-.151],[r+.081,y-.125],
    [r+.083,y+.013],[r+.054,y+.033],[r-.068,y+.033],[r-.079,y-.033]],72)
 for(let k=0;k<bands;k++){
    const [height,style,opening]=pattern[k]
    const low=y-height
    const H=Math.min(height-.18,style===3?height*.83:style===2?.421:style===1?.756:1.107)
    const width=style===3?r*step*.787:style===1?.214:style===2?.153:.43
    const foot=style===3?.019:style===2?height*.396:height*.233
    const plain=facade(W,r-.069,step,0,height,.138,[])
    const bay=facade(W,r-.069,step,0,height,.138,[[0,foot,width,H,1,.017]])
    const door=facade(W,r-.069,step,0,height,.138,[[0,foot,.454,Math.min(height-foot-.026,1.13),1,.025]])
    tint('limestone')
    for(let j=0;j<count;j++){
       const a=theta+(j-(count-1)*.5)*step
       const port=opening?.includes(j)
       const dark=!port&&style!==3&&((j*11+19*k)%7===0||j%4===1&&k%3===1)
       put(port?door:dark?plain:bay,v(X,low,Z),a)
       if(dark)continue
       if(style===3){
          const p=at(a+step*.5,low+.019,.012)
          W.lathe(p,[[.168,0],[.164,.103],[.104,.176],[.084,H-.29],
            [.113,H-.276],[.121,H-.21],[.196,H-.164],[.181,H-.095]],10)
       }else if(port)balcony(W,at(a,low+foot),a,R(1.207,1.567),R(.547,.897),R)
       else if(style!==2){
          const p=at(a,low+foot-.03)
          box(p,width+.13,.049,.123,a)
       }
       tint('limestone')
    }
    if(k%2===0||style===3){
       tint('coping')
       const ring=[[-.046,-.137],[.038,-.122],[.042,-.067],[.132,.008],[.131,.074],[-.043,.076]]
       const profile=ring.map(([q,h])=>new T.Vector2(r+q,low+h))
       put(new T.LatheGeometry(profile,4*count,theta-range*.5,range),centre)
       // Only the projecting ledges trap enough silt. Let the vegetation
       // hang in separate patches between the windows of nearby towers.
       if(k%2===0&&k<=4){
          const a=theta+range*wet(-.23,.23),w=wet(.82,1.72)
          waterFern(W,at(a,low+.086,.107),a,w,wet,0,true)
       }
       if(k>=2){
          const a=theta+range*runoff(-.346,.346)
          seep(W,at,a,r,low,runoff(1.034,2.16),runoff)
          if(k>=4&&X<2.1)seep(W,at,a+.194,r,low,runoff(.69,1.13),runoff)
       }
    }
    y=low
 }
 if(y>lo){
    tint('limestone');put(skin(strip(lo,y,.12,0),false,false))
 }
}

function span(W,x,z,y,rise,r,w,az){
 const {put,tint,skin,raw}=W
 const p=(u,h,d)=>v(x+u*cos(az)+sin(az)*d,y+h,z+cos(az)*d-u*sin(az))
 const camber=u=>.326*(1.-Math.min(1,(u/(r+1.23))**2))
 // A full round arch with a walkway inside the upper spandrel.
 const face=[[-r-1.72,-7],[-r,-7]]
 for(let j=0;j<=48;j++)face.push([-r*cos(PI*j/48),rise*sin(PI*j/48)])
 face.push([r,-7],[r+1.72,-7])
 for(let i=0;i<=32;i++){
    const u=(r+1.72)*(1-i/16)
    face.push([u,rise+1.176+camber(u)])
 }
 const openings=[]
 for(let i=-4;i<=4;i++){
    const u=i*r*.222,d=.107,base=rise+.295+.05*cos(i*1.69)+camber(u)*.63
    const slot=[[u-d,base],[u+d,base]]
    for(let j=0;j<=8;j++)slot.push([u+d*cos(j*PI/8),base+.38+.168*sin(j*PI/8)])
    openings.push(slot)
 }
 const asPoints=path=>path.map(([x,y])=>new T.Vector2(x,y))
 const cells=T.ShapeUtils.triangulateShape(asPoints(face),openings.map(asPoints))
 const paths=[face,...openings]
 tint('limestone')
 for(const sign of [-1,1]){
    const vertices=paths.flat().flatMap(([u,h])=>p(u,h,sign*w).toArray())
    put(raw(vertices,cells.flatMap(([a,b,c])=>sign>0?[a,b,c]:[a,c,b])))
 }
 for(const row of paths)put(skin([-w,w].map(d=>row.map(([u,h])=>p(u,h,d)))))
 tint('coping')
 for(const sign of [-1,1]){
    for(let j=0;j<24;j++){
       const rows=[j+.012,j+.988].map(k=>{
          const a=k*PI/24
          return [[-.034,-.045],[.18,-.046],[.16,.029],[0,.029]].map(([q,d])=>
              p(-(r+q)*cos(a),(rise+q)*sin(a),sign*(w+d)))
       })
       put(skin(rows))
    }
    const u=sign*(r+.223)
    W.box(p(u,-2.48,0),.556,5.173,w*2+.237,az)
    W.box(p(u,.075,0),.736,.262,w*2+.491,az)
 }
 const R=rng(Math.round(1009*y))
 // Tangled growth around a few joints only. Keep the window row and
 // the middle of the bridge clear for the crossing shoals.
 const water=rng(773+Math.round(y*87))
 if(y>12)for(const s of [-1,1]){
    const side=az+(s<0?PI:0)
    for(const k of s<0?[5.09,5.47,6.32,19.71]:[3.65,4.82,5.04,5.67,6.164,18.32,20.17]){
       const a=k*PI/24
       const slope=s*(rise+.152)*cos(a)/((r+.152)*sin(a))
       const size=k>16?water(.26,.472):water(.305,.715)
       waterFern(W,p(-(r+.152)*cos(a),(rise+.152)*sin(a),s*(w+.018)),side,size,water,slope)
    }
 }
 if(y>12){
    // An apron of roots just below the arch feet. The two nearest
    // piers have different exposures to light, and to the current.
    const drips=rng(Math.round(y*83))
    for(const side of [-1,1]){
       const face=y>24?1:side,reach=side*(r+.223)
       const at=(u,h,d)=>p(reach+u,h,face*(w+.134+d))
       seep(W,at,0,1,.174,side===face?1.623:.973,drips)
    }
 }
 const width=r+1.113,top=u=>rise+1.297+camber(u)
 const curb=[[-w-.066,-.256],[-w-.124,-.21],[-w-.124,-.16],[-w-.077,-.128],
    [-w-.128,-.079],[-w-.128,-.029],[w+.128,-.029],[w+.118,-.079],[w+.056,-.087],[w+.059,-.216]]
 put(skin(Array.from({length:41},(_,i)=>{
    const u=width*(i/20-1)
    return curb.map(([d,h])=>p(u,top(u)+h,d))
 })))
 for(let j=0;j<28;j++){
    const u=width*(j/14-1),v=u+width/14-.003,d=w+R(.142,.181)
    const block=[u,u+.012,v-.009,v].map((l,i)=>{
       const h=top(l)+R(.002,.017)-(i===0||i===3?.021:0)
       return [p(l,h-.084,-d),p(l,h,-d),p(l,h,d),p(l,h-.079,d)]
    })
    tint('coping');put(skin(block))
    if(y>12?(j<7||j===9||j===19||j>22):(j===4||j===6||j===7||j===17||j===23)){
       tint('silt')
       const L=R(.147,.42)
       W.oval(p(u,top(u)+.015,d-.13),L,L*.21,R(.097,.203),az,1)
       if(j%3!==2)fronds(W,p(u,top(u)+.011,d-.038),R,R(.229,.673))
    }
 }
 // On the two lower spans just the returns of the coping survive.
 // Each stone follows the bowed floor. Lengths vary where one end has
 // fallen in and only the sill suggests where the rail used to run.
 if(y<16){
    const rubble=rng(2741+Math.floor(y*703))
    for(const s of [-1,1]){
       const edge=s*(w+.062),side=az+(s<0?PI:0)
       const foot=(u,h,d=0)=>p(u,top(u)+h,edge+s*d)
       const runs=s>0?[[-.918,-.544,6],[.398,.839,4]]:[[-.69,-.47,3],[.087,.482,5]]
       tint('coping')
       for(const [a,b,n] of runs){
          const left=a*width,right=b*width
          const rail=(base,fat,h)=>{
             const ring=[[fat,base],[fat,base+h],[-fat,base+h],[-fat,base]]
             put(skin(Array.from({length:n+1},(_,j)=>
                ring.map(([d,k])=>foot(left+(right-left)*j/n,k,d)))))
          }
          rail(-.086,.083,.137)
          for(let i=0;i<=n;i++){
             const u=left+(right-left)*i/n
             if(i===0||i===n){
                W.lathe(foot(u,.019),[[.127,0],[.115,.09],[.088,.134],[.089,.384],
                   [.129,.411],[.128,.468],[.106,.482],[.09,.53],[.011,.587]],9)
             }else if(rubble()<.789){
                W.lathe(foot(u,.041),[[.07,0],[.071,.042],[.045,.074],[.034,.293],[.066,.34],[.066,.368]],7)
             }
          }
          rail(.388,.064,.079)
          if(n>3){
             const u=left+(right-left)*rubble(.55,.88)
             waterFern(W,foot(u,.053,.053),side,rubble(.54,1.22),rubble)
             tint('coping')
          }
       }
       // A handful of broken flags and trailing ribbons give the ledge
       // a less regular silhouette from the bank and the bottom of the well.
       for(let k=0;k<11;k++){
          const at=foot((k<7?.54:-.53)*width+rubble(-.582,.487),.012,rubble(-.3,-.084))
          tint(k%3?'silt':'coping')
          W.oval(at,rubble(.034,.159),rubble(.026,.088),rubble(.068,.17),az+k,1)
       }
    }
 }
}

function vault(W){
 // A short drop of cut stone matches every notch above the street.
 const rows=[[-.13,0],[.055,.012],[.111,.004],[.47,0],[.508,-.042],
    [.568,-.043],[.624,.028],[.662,.077]].map(([h,d])=>
       mouth.map(([x,z])=>v(x*(1+d),level-h,25+(z-25)*(1+d))))
 W.tint('limestone')
 W.put(W.skin(rows))
 const loop=mouth.map(([x,z])=>new T.Vector2(x,z))
 const edge=[[-30,0],[30,0],[30,58],[-30,58]].map(([x,z])=>new T.Vector2(x,z))
 const cells=T.ShapeUtils.triangulateShape(edge,[loop])
 W.tint('soffit')
 W.put(W.raw(edge.concat(loop).flatMap(k=>[k.x,level-.016,k.y]),cells.flat()))
 // The north bank overhangs the first bridge. Leave a ribbed stone
 // soffit on its underside, interrupted by a broken drain and fine roots.
 const R=rng(902057)
 const flagged=(x,z,d,w,h,l)=>W.box(v(x,level-d-h*.5,z),w,h,l,0)
 for(let i=-3;i<4;i++){
    const x=.336+.871*i
    W.tint('soffit')
    for(let j=0;j<5;j++){
       if((i===2&&j===4)||(i===-1&&j===2))continue
       flagged(x,18.64+.988*j,0,.866,R(.118,.174),.981)
    }
    if(i%2===0){
       W.tint('limestone')
       flagged(x-.427,20.93,.092,.166,.189,4.73)
       flagged(x-.427,20.93,.267,.227,.041,4.73)
    }
 }
 W.tint('coping')
 for(const z of [19.07,21.51,23.02]){
    flagged(.19,z,.113,5.785,.24,.213)
    flagged(.19,z,.35,5.813,.047,.267)
 }
 W.tint('recess')
 flagged(2.083,22.596,.041,.681,.076,.83)
 W.tint('limestone')
 for(let i=0;i<6;i++)flagged(1.783+.117*i,22.596,.089,.038,.116,.774)
 W.tint('root')
 for(let k=0;k<17;k++){
    const x=k<13?R(-2.316,-1.129):R(1.87,2.424)
    const z=R(22.306,23.286),d=R(.693,1.761),w=R(.007,.026)
    W.sweep([v(x,31.963,z),v(x-.11,31.627,z+.147),v(x-.07,32.-d*.813,z+.226),
       v(x+.032,32.-d,z+.274)],[w*1.45,w,.55*w,.002],5,13,.067)
 }
}

function tendrils(W,R){
 const strands=[
   [[-4.09,32.22,25.98],[-3.69,31.12,26.51],[-3.16,30.63,25.85],[-3.31,29.58,25.309],
     [-3.12,28.34,24.96],[-2.91,26.52,24.71],[-3.47,24.55,25.21],[-3.89,22.08,26.81],[-4.12,18.1,26.3]],
   [[-4.24,32.15,21.41],[-3.83,31.21,21.86],[-3.57,30.88,22.62],[-3.25,29.7,23.16],
     [-3.79,28.63,23.94],[-3.46,27.77,24.26],[-3.17,26.38,24.48],[-3.22,23.29,24.94],[-4.21,21.22,25.61]],
   [[3.76,32.17,24.26],[3.54,31.06,24.32],[3.399,30.25,24.86],[3.22,29.138,24.31],
     [3.38,27.82,23.08],[2.893,26.23,22.563],[3.22,24.35,23.04],[3.71,21.73,23.11],[4.32,19.14,24.33]]
 ]
 for(const [j,row] of strands.entries()){
    const master=row.map(a=>v(...a))
    const curve=new T.CatmullRomCurve3(master)
    const rad=j===0?.416:j===1?.297:.167
    W.tint('root')
    W.sweep(master,[1.37,1,1.162,.864,.987,.788,.631,.359,.024].map(k=>k*rad),21,54,.197)
    for(let i=0;i<16;i++){
       const phase=R(0,TAU),spin=R(6,15),width=R(.029,.182)
       const points=[],radii=[]
       for(let k=0;k<=13;k++){
          const t=k/13,a=phase+t*spin,p=curve.getPoint(t)
          const d=rad*(1.187+.411*sin(t*11+phase))*(1.-t*.611)
          p.x+=cos(a)*d;p.z+=sin(a)*d
          points.push(p);radii.push(width*(1.17-t))
       }
       W.sweep(points,radii,8,41,.185)
    }
 }
 // Finer buttresses take different routes down the two drum walls.
 const runners=[
    [[-3.63,31.812,26.31],[-3.346,30.113,26.078],[-2.896,29.176,25.79],
       [-2.758,28.67,25.213],[-3.163,27.175,24.911],[-3.327,25.409,25.927],
       [-3.512,24.73,26.264],[-3.09,22.716,26.18],[-3.89,21.228,26.418]],
    [[-3.83,30.348,26.52],[-3.175,29.703,25.391],[-3.433,29.162,24.31],
       [-3.153,28.683,23.968],[-2.831,27.872,24.201],[-2.872,26.735,24.069],
       [-3.159,24.877,23.542],[-2.65,23.095,23.099],[-3.247,20.223,23.096]],
    [[3.662,31.828,24.186],[3.208,30.287,24.827],[3.577,29.757,25.569],
       [3.664,29.103,25.201],[3.368,28.324,24.312],[3.665,27.809,23.848],
       [3.212,26.91,22.91],[3.186,25.534,22.767],[3.712,23.113,23.14]]
 ]
 for(const path of runners){
    const runner=new T.CatmullRomCurve3(path.map(a=>v(...a)))
    for(let k=0;k<7;k++){
       const points=[],radii=[],width=k===0?.112:R(.012,.073),angle=k*2.398
       for(let j=0;j<=16;j++){
          const t=j/16,q=runner.getPoint(t)
          const d=k?.196*(1.-t*.57):0
          q.x+=d*sin(angle+t*14);q.z+=d*cos(angle+t*14)
          points.push(q);radii.push(width*(1.16-t))
       }
       W.tint('root')
       W.sweep(points,radii,6,39,.211)
       if(k===1)for(const j of [4,6,14])fronds(W,points[j],R,R(.128,.469))
    }
 }
}

// Viewed from above, the street disappears one storey at a time. All the
// distant arcades use the existing stone and recess buffers. Their outer
// drum also closes the narrow slits between towers at the lowest viewpoint.
function lowerWell(W){
   const {put,skin,tint}=W,centre=v(0,0,23.42)
   const at=(r,a,y)=>polar(r,a,y,centre.x,centre.z)
   tint('recess')
   put(skin(Array.from({length:65},(_,i)=>[at(8.33,i*TAU/64,-7),at(8.33,i*TAU/64,31.86)]),false,false))
   for(const [low,high,r,count,spin] of [[-4.2,2.45,4.18,11,.144],[2.45,6.12,4.57,14,-.072],[6.12,10.43,5.27,16,.136]]){
      const da=TAU/count
      tint('coping')
      W.lathe(centre,[[r+.81,high],[r-.22,high],[r-.22,high-.08],[r-.045,high-.22],[r-.045,high-.3]],count*4)
      tint('limestone')
      for(let i=0;i<count;i++){
         const start=i*da+spin,h=high-.3
         const where=(u,y,extra=0)=>at(r+extra,start+da*u,y)
         const rows=[]
         for(let k=0;k<=10;k++){
            const a=k*PI/10,u=.5-.403*cos(a)
            const edge=h-1.51+1.225*sin(a)
            rows.push([where(u,h),where(u,edge),where(u,edge,.41),where(u,h,.41)])
         }
         put(skin(rows))
         put(skin([-.097,.097].map(u=>[where(u,low),where(u,h),where(u,h,.42),where(u,low,.42)])))
      }
   }
   const silt=rng(3972)
   for(const [radius,y,origin,size] of [[4.424,6.12,.26,1.37],[5.21,10.43,1.82,1.87],[5.12,10.43,4.74,1.43]]){
      for(let i=0;i<6;i++){
         const angle=origin+silt(-.211,.206)
         waterFern(W,at(radius,angle,y-.04),angle+PI,size*silt(.387,1.137),silt)
      }
   }
   span(W,.06,23.59,8.27,2.22,2.247,.346,.721)
   span(W,-.13,22.06,1.57,2.47,1.96,.318,-.469)
}

export function drownedStreet(){
 const W=workshop(),R=rng(73921)
 W.group('submerged','城下旧街','limestone')
 vault(W)
 drum(W,-7.431,23.609,4.311,1.396,3.418,32.32,9,14,
    [[1.432,2],[2.08,1,[4,8]],[1.776,2],[2.64,3],[1.93,1,[9]],[2.21,0],[3.312,3]],R)
 drum(W,7.734,24.39,4.102,-1.481,3.44,32.52,9,13,
    [[1.217,2],[1.886,0,[4,9]],[2.67,1,[6]],[2.116,2],[2.68,3],[1.98,0],[2.28,1]],R)
 drum(W,1.93,12.932,5.263,-.267,3.94,32.23,8,17,
    [[1.991,0],[2.258,3],[2.363,1,[4,11]],[3.21,2],[1.943,1],[2.247,3]],R)
 drum(W,-4.917,15.422,3.926,.716,3.75,32.276,8,12,
    [[2.338,1,[7]],[2.567,2],[2.67,3],[1.986,1],[2.296,2],[2.78,0]],R)
 drum(W,.34,34.64,6.351,PI,2.83,32.12,9,19,
    [[1.744,1,[6]],[2.474,0,[8,12]],[1.866,2],[2.556,3],[2.124,1],[2.469,0]],R)
 drum(W,-6.87,30.178,3.823,2.236,2.739,32.367,10,10,
    [[1.34,2],[2.675,1,[5]],[3.428,3],[2.187,0],[2.908,2]],R)
 drum(W,5.685,29.953,2.66,-2.29,3.24,32.263,10,10,
    [[2.617,1,[3]],[1.772,2],[2.63,3],[2.355,2],[2.82,0]],R)
 span(W,-.224,21.435,25.517,2.246,2.711,.581,-.123)
 span(W,.14,27.836,20.223,2.87,3.48,.409,.194)
 span(W,.23,19.681,15.127,2.761,2.517,.376,.065)
 tendrils(W,R)
 lowerWell(W)
 const city=W.finish()
 for(const m of city.children)if(m.userData.surface==='fronds')m.userData.foliage=true
 return city
}
