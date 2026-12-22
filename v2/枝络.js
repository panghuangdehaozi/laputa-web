import * as T from 'three'
import {v,polar,rng,sin,cos,PI,TAU,lerp,min,max,D} from './造型.js'
import {crowns} from './穹顶.js'
import {towers} from './庭院.js'

// Buttress roots. World-space guide points carry a radius. Local secondary
// branches follow the profile of one particular dome before twisting along
// the wall. The cambered ground roots taper below the turf.
export function tracery(W,soil){
 const R=rng(1920863),point=([x,y,z])=>v(x,y,z)
 const wrap=(base,y,h,phi,r)=>{
    const [x,z]=towers[base]
    return [...polar(h,phi*D,y,x,z).toArray(),r]
 }
 const grips=[]
 const drum=(id,theta,y,r,clearance=.66)=>{
    const [,,,top]=towers[id],pitch=(top-32.)/(towers[id][2]>3?3:2)
    const at=Math.abs((y-32.045)/pitch-Math.round((y-32.045)/pitch))*pitch
    const offset=Math.max(clearance*r,(.091-.043*Math.min(at,1.))*Math.min(1.,r/.044))
    const p=wrap(id,y,towers[id][2]+offset,theta,r)
    if(r>.049)grips.push({p,id})
    return p
 }
 function roof(id,theta,t,w){
   const [x,z,r,top]=towers[id],mode=crowns[id]
   const a=t*PI*.5,s=sin(a),c=cos(a)
   const high=({bell:.604,aged:.468,rib:.561,eave:.534,lantern:.463})[mode]*r
   let radius=c*.995,alt=high*s+.191
   if(mode==='bell')radius=c*(.983-.322*s+.106*s*s)
   if(mode==='eave'){radius=c*(1.039-.101*s);alt=high*(.65*s+.35*t)+.183}
   return wrap(id,top+alt+w*s*.59,r*radius+c*w*.61,theta,w)
 }
 function grip(points,extra=0,laid=false,grain=.193){
    const P=points.map(point),width=points.map(q=>q[3])
    const thick=max(...width),N=thick>.46?14:thick>.19?10:7
    W.sweep(P,width,N,points.length*(N===14?8:6),grain,laid?soil:null)
    if(!extra)return
    const line=new T.CatmullRomCurve3(P),nn=P.length*3
    const dirs=line.computeFrenetFrames(nn,false)
    for(let k=0;k<extra;k++){
       const phase=TAU*(k+R(-.25,.25))/extra
       const q=[],r=[],c=R(.12,.31),turn=R(-3.26,3.31)
       for(let j=0;j<=nn;j++){
         const s=j/nn,x=line.getUtoTmapping(s)
         const y=x*(P.length-1),i=Math.min(P.length-2,Math.floor(y))
         const w=lerp(width[i],width[i+1],y-i)
         const a=phase+turn*s+.239*sin(7.5*s+k)
         const m=.77+.176*sin(5.7*s+phase)
         q.push(line.getPoint(x).addScaledVector(dirs.normals[j],w*cos(a)*m).addScaledVector(dirs.binormals[j],w*sin(a)*m))
         r.push(.001+w*c*(.64+.45*sin(PI*s)))
       }
       W.sweep(q,r,6,nn*2,.15,laid?soil:null)
    }
 }
 // South-east. A secondary buttress divides high on the roof. One part
 // slips into the hollow behind the lantern tower, the other spreads across
 // its neighbour and follows the exposed side of the lower drum.
 const fork=[8.61,43.98,6.04,.59]
 const divide=drum(4,27,38.64,.374)
 const heel=drum(4,14,34.22,.287)
 grip([[4.69,45.86,3.87,.77],fork,roof(4,23,.49,.52),roof(4,17,.24,.483),
    roof(4,19,.035,.41),divide,drum(4,28,37.4,.285),drum(4,22,35.6,.243),heel,
    drum(4,11,32.65,.39),[9.09,32.376,7.99,.251],[8.32,32.14,8.65,.081],[7.78,31.91,8.31,.009]],3)
 grip([divide,drum(4,34,37.89,.18),drum(4,42,37.33,.137),drum(4,41,36.94,.106),drum(4,46,36.38,.104),
    drum(4,57,35.76,.058),drum(4,64,35.54,.01)],1)
 grip([heel,drum(4,5,33.86,.167),drum(4,-12,33.33,.145),drum(4,-15,32.47,.148),
    [6.95,32.14,7.26,.109],[6.46,31.88,7.46,.019]],1)
 const elbow=[11.34,39.48,6.67,.366]
 const foot=[10.54,32.39,10.01,.316]
 grip([[11.05,40.46,6.74,.47],elbow,[11.21,38.474,6.962,.331],[11.09,37.31,7.11,.283],[10.614,36.26,7.59,.251],[10.293,35.67,8.198,.188],[10.21,35.51,8.47,.241],
    [10.263,35.312,8.964,.187],
    drum(13,124,34.998,.247),drum(13,111,34.41,.239),drum(13,108,33.81,.158),drum(13,104,33.29,.227),drum(13,110,32.89,.211),foot,
    [10.66,32.225,10.99,.24],[11.531,32.13,11.6,.113],[11.46,32.084,12.341,.047],[11.795,31.91,12.896,.006]],2)
 grip([[10.692,36.4,7.414,.102],roof(13,159,.18,.126),roof(13,139,.4,.12),roof(13,79,.48,.081),
   roof(13,65,.259,.051),roof(13,41,.17,.004)],1)
 grip([foot,[11.58,32.249,9.732,.217],[12.048,32.238,8.465,.126],
     [12.408,32.34,7.776,.148],[12.57,32.384,7.465,.167],[12.716,32.36,7.077,.068]],1)
 grip([foot,[10.54,32.199,11.39,.169],[9.97,32.222,12.49,.123],[9.91,32.061,12.946,.093],
    [10.04,32.1,13.69,.064],[9.62,31.93,14.759,.008]],1)
 // The exposed radial in front of the smaller tower has two shoulders.
 const elbow2=[12.388,36.809,5.237,.249]
 grip([[10.14,41.782,6.859,.324],[11.512,40.51,5.83,.347],[12.21,39.54,5.083,.271],drum(4,67,38.519,.251),
    elbow2,drum(17,-38,35.256,.203),drum(17,-32,34.563,.16),drum(17,-14,33.51,.118),
    drum(17,-16,32.44,.188),[14.08,32.28,5.43,.181],[14.44,32.15,6.35,.125],[15.27,31.92,7.381,.015]],2)
 grip([elbow2,roof(17,-47,.249,.138),roof(17,-22,.378,.123),roof(17,12,.22,.086),
    roof(17,17,.053,.06),drum(17,27,35.16,.04),drum(17,27,34.66,.006)],1)
 // The older, leeward trunk bends over two roofs. Short roots come out
 // either side of the eaves. Two turns wrap the low tower to the west.
 const west=[-15.15,43.26,-3.15,1.09]
 const crux=roof(0,-35,.20,.519)
 grip([[-8.8,44.28,-4.62,1.3],west,roof(0,-17,.62,.866),roof(0,-29,.424,.637),crux,roof(0,-34,.03,.47),
     drum(0,-31,38.94,.451),drum(0,-37,37.46,.276),drum(0,-38,35.87,.238),
     drum(0,-43,34.27,.146),drum(0,-39,32.45,.187),[-19.98,32.18,1.09,.137],[-19.93,31.83,2.193,.01]],3)
 grip([crux,roof(0,-49,.167,.266),roof(0,-61,.067,.189),drum(0,-69,39.81,.17),
      drum(0,-73,38.36,.098),drum(0,-83,37.51,.012)],1)
 const split=[-20.95,39.82,-1.01,.425]
 grip([split,[-21.19,38.12,.09,.426],[-21.47,36.858,.31,.306],drum(18,-31,35.19,.279),
      drum(18,-14,34.17,.271),drum(18,-18,33.67,.25),drum(18,-11,32.79,.242),
      [-21.9,32.33,.88,.228],[-22.11,32.16,2.07,.186],[-22.57,32.04,2.54,.082],[-23.29,31.86,2.34,.008]],2)
 grip([[-21.53,36.52,.28,.171],roof(18,-41,.338,.16),roof(18,-6,.313,.132),roof(18,-3,.176,.12),
     roof(18,14,.032,.068),drum(18,25,34.26,.003)],1)
 // A split following the crease between western white towers.
 const under=[-12.085,44.33,-.35,.585]
 grip([[-7.76,44.94,-3.73,1.176],[-9.85,44.336,-2.69,.757],under,roof(1,-102,.61,.539),roof(1,-81,.37,.439),
      roof(1,-74,.16,.366),roof(1,-65,.026,.32),drum(1,-65,41.04,.245),drum(1,-71,39.87,.193),
      drum(1,-64,37.44,.134),drum(1,-70,36.86,.063),drum(1,-69,35.96,.015)],2)
 const fold=roof(1,-81,.37,.268)
 grip([fold,roof(1,-95,.233,.205),roof(1,-105,.118,.143),roof(1,-104,.014,.148),
      drum(1,-115,41.86,.1),drum(1,-128,41.36,.013)],1)
 // A thin runner goes down the sunny tower. The trunk divides at the
 // junction of the two larger domes, then releases the main southern facade.
 const crest=[-2.09,45.53,1.18,.886]
 const pool=roof(3,44,.457,.407)
 grip([[-3.725,46.871,-3.761,1.119],crest,roof(3,117,.62,.683),roof(3,83,.667,.487),pool,
    roof(3,39,.166,.363),roof(3,44,.007,.279),drum(3,42,41.18,.2),drum(3,39,40.31,.15),
    drum(3,40,39.71,.118),drum(3,49,38.247,.086),drum(3,65,37.97,.043),drum(3,74,37.21,.007)],2)
 grip([pool,roof(3,61,.311,.204),roof(3,79,.233,.127),roof(3,94,.186,.107),roof(3,112,.136,.064),
    roof(3,122,.05,.013)],1)
 grip([crest,roof(2,138,.526,.61),roof(2,124,.41,.409),roof(2,102,.29,.274),roof(2,87,.133,.21),
   roof(2,77,.016,.166),drum(2,69,40.09,.133),drum(2,61,39.03,.078),drum(2,64,38.61,.004)],2)
 // In the north the long root separates before the pale, high roof.
 const saddle=[-.425,44.671,-13.521,.856]
 const knee=roof(7,-114,.37,.544)
 grip([[.061,45.17,-10.623,.984],saddle,roof(7,-68,.47,.746),knee,roof(7,-143,.226,.381),
      roof(7,-156,.028,.314),drum(7,-157,41.42,.28),drum(7,-161,39.87,.249),
      drum(7,-151,38.23,.228),drum(7,-157,35.04,.181),drum(7,-169,33.49,.117),
      [3.042,32.458,-21.959,.211],[3.841,32.238,-23.08,.125],[3.524,31.87,-23.844,.019]],2)
 grip([knee,roof(7,-128,.527,.246),roof(7,-163,.541,.171),roof(7,-187,.441,.157),roof(7,-210,.26,.087),
     roof(7,-216,.11,.036),roof(7,-222,.024,.011)],2)
 grip([saddle,roof(8,56,.44,.594),roof(8,72,.488,.43),roof(8,111,.39,.324),roof(8,133,.112,.295),
      roof(8,126,.009,.271),drum(8,130,39.34,.21),drum(8,117,38.08,.171),drum(8,125,37.17,.119),
      drum(8,113,36.11,.064),drum(8,110,34.93,.009)],2)
 // The interstice to the east carries one narrower runner along the crown
 // line of the white stone. It reappears past the eave and goes into soil.
 const cove=[4.87,43.94,-2.858,.866]
 grip([[.16,45.66,-3.93,1.068],cove,roof(5,-51,.43,.49),roof(5,-25,.324,.371),roof(5,-6,.172,.337),
    roof(5,16,.032,.322),drum(5,18,41.311,.222),drum(5,15,40.86,.151),drum(5,16,39.35,.11),
    drum(5,24,38.28,.079),drum(5,23,37.673,.049),drum(5,27,37.392,.006)],2)
 grip([cove,roof(5,-95,.394,.48),roof(5,-111,.248,.397),roof(5,-152,.219,.266),
     roof(6,31,.421,.221),roof(6,54,.247,.144),roof(6,67,.161,.067),roof(6,72,.019,.006)],2)
 // Hairline branches fan out from the older shoots and flatten into joints.
 const support=grips.slice()
 for(const [i,angle,y,sweep,reach,w,hand] of [
   [3,40,39.77,-7,2.247,.092,-1],[3,42.4,40.96,19,2.37,.089,1],
   [4,22,35.6,13,2.17,.086,1],
   [4,26,37.7,-17.2,3.159,.113,-1],
   [5,17,39.69,-19.146,2.129,.091,-1],[5,24,38.28,7,1.508,.039,1],
   [5,18,40.74,8,1.56,.063,-1],[7,-155,40.7,18,3.42,.094,1],
   [0,-28,38.731,10.8,4.022,.145,1],[1,-65,41.41,16,2.547,.09,-1]
 ]){
    const path=[]
    for(let j=0;j<=6;j++){
       const t=j/6,s=angle+(sweep+sin(5*t)*hand*5.15)*t+1.74*sin(5.42*t)*hand
       path.push(drum(i,s,y-reach*t+.035*sin(t*8.),w*(1.024-.981*t),.84))
    }
    const base=point(path[0])
    const close=support.filter(o=>o.id===i).map(o=>[o.p,base.distanceTo(point(o.p))]).sort((a,b)=>a[1]-b[1])[0]
    if(!close||close[1]>.396)continue
    path[0]=[...close[0].slice(0,3),w*1.131]
    grip(path)
    const k=R()<.43?2:3
    const [u,q,d,b]=path[k],t=towers[i]
    const az=Math.atan2(u-t[0],d-t[1])/D
    const step=hand*5.7/t[2]
    grip([[u,q,d,b*.665],drum(i,az-step,q-.11,b*.625),drum(i,az-1.4*step,q-.545,b*.48),drum(i,az-2.7*step,q-.928,.005)])
 }
 // Small roots hug the soil, disappearing under the bed at a turn in a path.
 const toes=[
  [[13.396,32.612,5.681,.164],[13.436,32.44,6.133,.284],[13.683,32.37,6.372,.328],[14.33,32.254,6.421,.241],[14.77,32.274,6.625,.237],[14.827,32.233,7.313,.217],[15.68,32.012,8.887,.139],[15.194,32.014,10.31,.112],[15.724,31.853,11.531,.002]],
  [[12.326,32.106,10.333,.09],[12.193,32.121,10.737,.099],[12.271,32.061,11.32,.056],[12.273,32.02,12.62,.067],[13.268,31.918,13.12,.001]],
  [[13.594,32.42,6.307,.184],[13.85,32.325,6.772,.196],[14.236,32.21,7.019,.148],[14.298,32.121,7.543,.117],[14.218,32.054,7.848,.096],[14.453,32.006,8.359,.085],[14.811,32.04,8.76,.066],[14.81,32.01,9.138,.063],[14.324,31.921,9.679,.005]],
  [[-22.989,32.29,-4.46,.19],[-23.291,32.23,-5.72,.148],[-22.513,32.081,-6.128,.135],[-22.752,32.01,-7.304,.088],[-21.227,31.946,-9.001,.004]],
  [[1.42,32.378,-23.207,.26],[2.143,32.213,-23.681,.147],[2.161,32.072,-24.33,.112],[2.69,32.077,-24.97,.066],[2.69,31.861,-25.983,.005]]
 ]
 for(let i=0;i<toes.length;i++){
    const row=toes[i]
    grip(row,1,true)
    const points=row.map(point),k=points.length
    for(let j=1;j<k-1;j++){
       const pivot=points[j],dir=points[j+1].clone().sub(pivot)
       const heading=Math.atan2(dir.x,dir.z)
       for(const s of [-1,1]){
          const rr=row[j][3],phi=heading+R(.41,1.16)*s
          const rr0=R(.68,2.1),P=[[pivot.x,pivot.y,pivot.z,rr*.56]]
          for(let t of [.19,.44,.69,.83,1.]){
             const a=phi+.284*sin(t*6)+.115*cos(t*10.74+i)
             const h=lerp(pivot.y,31.864,t)+.043*sin(PI*t*2)
             const u=polar(t*rr0,a,h,pivot.x,pivot.z)
             P.push([...u.toArray(),rr*(1.-t)*.483+.004])
          }
          grip(P,0,true)
       }
    }
 }
 // The exposed south-east elbow. A lignified lip splits at the
 // first bend, bears against the adjacent drum and reunites below.
 grip([[10.71,36.484,7.45,.144],[10.708,36.071,7.878,.117],
    [10.523,35.861,8.23,.122],[10.426,35.752,8.631,.113],[10.47,35.481,8.944,.154],
    [10.383,35.171,9.425,.121],[10.444,34.94,9.68,.094],[10.486,34.443,9.847,.052],
    [10.456,34.362,9.981,.024]])
 grip([[10.215,35.424,8.471,.112],[10.093,35.088,8.862,.092],
    [10.14,34.837,9.33,.135],[10.363,34.421,9.802,.144],
    [10.324,34.18,9.868,.077],[10.476,33.626,9.94,.061],[10.527,33.04,10.121,.025]])
 grip([[10.455,35.46,8.928,.066],[10.46,35.57,8.638,.063],[10.388,35.552,8.23,.075],
    [10.231,35.266,7.853,.068],[10.073,35.157,7.385,.082],[9.927,35.001,7.166,.088]])
 grip([[10.224,35.252,7.836,.032],[10.156,35.147,7.798,.039],[10.152,34.912,7.621,.043],
    [10.031,34.897,7.487,.031],[9.819,34.657,7.299,.023]])
 grip([[10.515,34.317,9.993,.079],[10.64,34.029,9.976,.103],[10.653,33.792,10.097,.087],
    [10.541,33.682,10.209,.052],[10.476,33.421,10.224,.047],[10.42,33.038,10.11,.023]])
 // The west side parts around the hood of a single high window.
 grip([[-22.72,36.233,-.626,.123],[-22.943,35.873,-.926,.068],
    [-23.034,35.5,-1.164,.087],[-22.945,35.067,-1.658,.099],[-22.973,34.93,-1.959,.088],
    [-22.815,34.743,-2.237,.105],[-22.696,34.415,-2.454,.063]])
 grip([[-22.997,34.9,-1.944,.041],[-22.87,34.71,-2.073,.035],
    [-22.875,34.547,-2.294,.042],[-22.908,34.145,-2.532,.016],[-22.623,33.919,-2.703,.007]])
}
