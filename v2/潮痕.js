import {v,polar,lerp,sin,cos,PI,TAU,rng} from './造型.js'

// At the quay a capital is thirty metres overhead. The blocks by the
// gangway can instead be read at arm's length. Lay each return around
// the pier itself, so the beds stay horizontal even on a turning face.
export function quayFoot(W,p,a,index){
 const {tint,lathe,put,beam,skin}=W,R=rng(97915+index*36113)
 const q=(r,t,y)=>polar(r,a+t,p.y+y,p.x,p.z)
 const collar=(key,profile,N=64)=>{tint(key);lathe(p,profile,N)}
 collar('recess',[[.967,-.029],[.967,.308],[.906,.342],[.764,.452],[.627,.999]],60)
 collar('wall',[[.794,.451],[.657,1.084],[.632,1.205],[.571,7.84],[.78,8.1],[.95,8.18],[1.1,9.1]],36)
 function course(key,n,lo,hi,r,top,offset,depth=.012){
    const step=TAU/n
    for(let k=0;k<n;k++){
       const az=offset+step*(k-n*.5)
       if(Math.abs(az)>2.091)continue
       const A=az-step*.5+.00077,B=az+step*.5-.00077
       const hue=R()
       tint(hue<.146?'saltGrey':hue<.318?'kelpStone':key)
       const taper=R(-.0018,.00191)
       const base=lo+R(.0002,.0014),cap=hi-R(.00027,.00144)
       const chamfer=R(.00256,.0047)
       const chip=R()<.36?R(.004,.013):0
       const curve=(t,amount,y,d)=>{
          const b=lerp(A+d,B-d,t)
          const margin=Math.max(0,1-t*4.8)
          return q(amount+taper-(1-t)*.0012-chip*margin,b,y-chip*.56*margin)
       }
       const rail=(radius,y,d)=>[0,.166,.497,.81,1].map(t=>curve(t,radius,y,d))
       const rows=[
          rail(r-depth,base,0),rail(r-.003,base,.0016),rail(r,base+chamfer,.0038),
          rail(top,cap-chamfer,.0038),rail(top-.0038,cap,.0016),rail(top-depth,cap,0)
       ]
       put(skin(rows,false,false))
       for(let j of [0,4]){
          const edge=rows.map(row=>row[j])
          const back=edge.map(k=>k.clone().sub(p).multiply(v(.954,1,.954)).add(p))
          put(skin([edge,back],j===4,false))
       }
    }
 }
 const stagger=R(.04,.18),count=21+index%4
 const heights=[-.017,.048,.126,.219,.303]
 for(let j=0;j<4;j++)course(j?'brine':'kelpStone',count,heights[j],heights[j+1],.985,.985,stagger+j*PI/count,.018)
 collar('harbour',[[.971,.034],[.991,.038],[.993,.046],[.987,.055],[.975,.058]])
 collar('kelpStone',[[.972,.299],[.988,.302],[.992,.315],[.988,.327],[.963,.339],[.961,.344],[.946,.351],[.799,.452],[.788,.458]])
 // The sloping apron laps the recessed bed all the way to the upper fillet.
  course('kelpStone',24,.343,.463,.969,.798,stagger*.873,.027)
  collar('moorRail',[[.778,.449],[.804,.454],[.812,.465],[.806,.48],[.778,.487]])
 const cap=[.484,.573,.66,.747,.833,.918]
 for(let j=0;j<5;j++){
    const size=t=>.797-(t-.472)*.217
    course(j===4?'saltGrey':'brine',19,cap[j],cap[j+1],size(cap[j]),size(cap[j+1]),(j%2)*.169+.021*index)
 }
 collar('vault',[[.681,.912],[.711,.915],[.721,.948],[.713,.962],[.697,.971],[.657,.991]])
 const ring=index%3===0?.224:.124
 collar('harbour',[[.976,ring-.016],[.99,ring-.014],[.992,ring+.014],[.976,ring+.017]])
 const mark=(material,t,y,radius,from,to,points=8)=>{
    tint(material);beam(q(from,t,y),q(to,t,y),radius,radius*.921,points)
 }
 for(let i=-8;i<=8;i++){
    const u=(i+.5)*.193
    if(Math.abs(u)<.33)continue
    mark('oldGold',u,ring,.0091,.991,.9954,10)
    mark('ropeIron',u,ring,.00536,.994,.9981,6)
 }
 // Enamel discs indicate the mooring positions, inlaid by hand along
 // the two returns. The four points follow the curve of the masonry.
 const dia=(index%2?.055:.069)
 for(let side of [-1,1]){
    const angle=side*(index%2?.841:.948)
    const y=index%3===0?.136:.215
    mark('ropeIron',angle,y,dia+.006,.981,.995,24)
    mark('moorRail',angle,y,dia,.994,.998,24)
    mark('harbour',angle,y,dia-.007,.997,.999,24)
    const N=index%2===0?8:6,u=PI/N
    for(let i=0;i<2*N;i++){
       const point=j=>{
          let r=(j%2?.221:j%4?.477:.723)*dia,theta=j*u
          return q(1.0002,angle+sin(theta)*r,y+cos(theta)*r)
       }
       tint(i%2?'bronze':'patina')
       const c=q(1.001,angle,y)
       put(W.raw([...point(i+1).toArray(),...point(i).toArray(),...c.toArray()],[0,1,2]))
    }
    mark('oldGold',angle,y,.0065,1.,1.005)
 }
 tint()
}

// The smaller returns of the seven arches. A dark groove under each
// projecting course, green copper and dogs around the lower tie.
export function jambFoot(W,p,a,index){
 const {lathe,tint,beam}=W
 const side=index%2?1:-1
 const shoe=(key,profile)=>{tint(key);lathe(p,profile,40)}
 shoe('wall',[[.205,.451],[.229,.482],[.205,.806],[.197,1.17],[.193,4.27],[.244,4.39],[.281,4.52],[.27,4.707]])
 shoe('kelpStone',[[.321,-.019],[.321,.048],[.31,.054],[.311,.063],[.307,.166],[.296,.174],[.302,.207],[.286,.223],[.269,.239],[.259,.255],[.247,.301],[.249,.409],[.226,.483],[.212,.553]])
 shoe('harbour',[[.298,.145],[.314,.148],[.317,.154],[.315,.184],[.303,.19],[.295,.191]])
 shoe('brine',[[.317,.006],[.327,.011],[.332,.026],[.329,.033],[.319,.035]])
 for(let j=0;j<3;j++){
    const h=.31+.045*j,r=j===2?.25:.251
    shoe(j===1?'brine':'saltGrey',[[r-.007,h],[r+.001,h+.004],[r+.001,h+.037],[r-.005,h+.043]])
 }
 const dot=(u,y,r)=>polar(r,u,y).add(p)
 for(let j=0;j<15;j++){
    const t=a+side*TAU*(j+.42)/18
    if(cos(t-a)<-.48)continue
    const p1=dot(t,.165,.313),p2=dot(t,.165,.322)
    tint('oldGold');beam(p1,p2,.009,.0066,7)
    tint('ropeIron');beam(p2,dot(t,.165,.323),.0046,.0041,6)
 }
 tint()
}
