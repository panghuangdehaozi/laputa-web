import {T,V,unit,lerp,both,smooth,bell} from '../旅人/pattern.js'
import {rollSole,groundRadius} from '../旅人/shoes.js'
import {reach,loc,ori,euler,flutter,carry} from '../旅人/pose.js'
import {grasp} from '../旅人/sleeves.js'
import {elbowBias,grip,boardingRail,gatePull,clutchLink,pilotGrab,guardTop} from './handles.js'
import {aircraftScale as K,foot} from '../停机坪.js'

// Ported from the local film's entry rig. Work in metres relative to the
// aircraft. The ground is the top of the compass, the next contacts are
// the deployed tread and the cockpit floor. Count down to the seat detent.
const {sin,cos,sqrt,min,max,abs,PI}=Math
const stepTop=-.5193*K,deck=-.1607*K,ground=-10*foot.drop
// Shape-preserving cubic interpolation. In particular, repeated heights
// are exact holds. No overshoot into or below a horizontal contact.
function track(rows,t){
 const N=rows.length
 for(let i=1;i<N;i++)if(!(rows[i-1][0]<rows[i][0]))throw Error('Unordered key times '+rows[i-1][0]+' / '+rows[i][0])
 if(t<=rows[0][0])return rows[0].slice(1)
 if(t>=rows[N-1][0])return rows[N-1].slice(1)
 let j=0
 while(j<N-2&&t>rows[j+1][0])j++
 const l=rows[j],r=rows[j+1]
 const length=r[0]-l[0],x=(t-l[0])/length
 const out=[]
 for(let i=1;i<l.length;i++){
    const sec=k=>(rows[k+1][i]-rows[k][i])/(rows[k+1][0]-rows[k][0])
    function vel(k){
       if(k===0||k===N-1)return 0
       let a=sec(k-1),b=sec(k)
       return a*b<=0?0:2*a*b/(a+b)
    }
    out.push(lerp(l[i],r[i],x*x*(3-2*x))+x*(1-x)*length*(vel(j)*(1-x)-vel(j+1)*x))
 }
 return out
}
// The passenger closes the aft guard after the pilot has taken the yoke.
// The two short hydraulic stays present the pan below the sill,
// then carry the lead foot smoothly up to meet the second heel.
function stepDrop(phase){
   return .139*smooth(3.556,4.347,phase)
}
export function boardPose(boy,phase){
 const time=phase+(boy?0:.625)
 const active=boy?'F':'R'
 return {boy,active,phase,time,stroke:assist(phase),
    drop:stepDrop(phase),tread:smooth(1.86,2.64,phase),rail:smooth(1.13,1.69,phase),
    hold:smooth(1.229,1.67,phase)*smooth(3.73,3.298,phase),
    stow:boy?smooth(.449,.846,time):0,
    ...(boy?{open:0,bolt:0,twist:0}:gate(time))}
}
function bootPath(p,s,t,initial,z0){
 const boy=p.m.boy,first=s<0
 const upper=(boy?-.107:-.139)*K,footwell=boy?-.373:-.395
 const heel=groundRadius(boy)
 const start=[.73,.128*s*K,initial.y-heel,initial.z-z0,s*.071,.10363]
 // Each row is time, x, sole height, longitudinal offset, heading, pitch.
 const lip=boy?-.684:-.713,front=boy?.044:.017
 const outsideX=boy?-.66:-.668,rear=boy?-.146:-.133
 const pivot=boy?-1.171:-1.156
 const path=first?[start,
  [1.013,-.171,.005,.179,-.411,.028],
  [1.26,-.268,.003,.115,-.686,.004],
  [1.57,-.338,-.056,.001,-1.264,-.073],
  [1.96,-.392,deck+.021,-.076,-1.569,-.019],
  [2.23,-.477,deck+.046,-.071,-1.626,.062],
    [2.38,-.538,-.066,-.064,-1.58,.074],
    [2.578,-.628,-.176,-.081,-1.494,.308],
    [2.713,-.659,-.326,rear,-1.357,.434],
    [2.814,outsideX,stepTop,rear,pivot,.605],
    [2.954,outsideX,stepTop,rear,pivot,.498],
    [3.153,outsideX,stepTop,rear,pivot,.0],
    [3.565,outsideX,stepTop,rear,pivot,.0],
    [3.692,-.823,-.389,-.115,-1.027,.212],
    [3.84,-.954,-.516,-.069,-.589,.541],
    [3.986,-1.082,-.706,.071,.157,.554],
    [4.081,-1.078,ground,.126,.631,.382],
    [4.312,-1.078,ground,.126,.631,0],
    [5.067,-1.078,ground,.126,.631,0],
    [5.162,-1.078,ground,.126,.631,-.086],
    [5.442,-1.138,ground+.062,.091,.813,.152],
    [5.785,-1.258,ground,.015,1.051,.115],
    [6.011,-1.258,ground,.015,1.051,0],
    [6.38,-1.258,ground,.015,1.051,0]
 ]:[start,
  [1.163,.128*K,initial.y-heel,initial.z-z0,.071,.10363],
  [1.379,.072,.009,.174,-.371,.188],
  [1.66,-.137,-.004,boy?.182:.154,-.872,.205],
  [1.884,footwell+.016,-.036,boy?.144:.103,-1.341,.098],
  [2.019,footwell,upper,boy?.114:.135,boy?-1.442:-1.396,0],
  [2.19,footwell,upper,boy?.114:.135,boy?-1.442:-1.396,0],
    [2.61,footwell,upper,.114,boy?-1.442:-1.396,.103],
    [2.912,footwell,upper,.114,boy?-1.442:-1.396,boy?.658:.567],
    [3.016,-.406,upper+.019,boy?.112:.12,-1.39,boy?.739:.676],
    [3.139,-.548,boy?-.122:-.181,boy?.102:.119,-1.223,boy?.759:.681],
    [3.282,-.669,-.268,.051,-.537,.283],
    [3.437,lip,stepTop,front,boy?.134:.255,0],
    [3.535,lip,stepTop,front,boy?.134:.255,0],
    [4.338,lip,stepTop,front,boy?.134:.255,0],
    [4.47,-.736,-.406,front-.035,.624,.069],
    [4.621,boy?-.889:-.884,boy?-.394:-.405,boy?-.059:-.046,1.056,boy?.152:.125],
    [4.745,boy?-1.03:-.999,boy?-.443:-.445,boy?-.089:-.081,1.221,boy?.328:.123],
    [4.89,(boy?-1.18:-1.198),-.668,-.115,1.234,.422],
    [5.032,(boy?-1.183:-1.202),ground,-.12,1.217,.213],
    [5.262,(boy?-1.183:-1.202),ground,-.12,1.217,0],
    [6.38,(boy?-1.183:-1.202),ground,-.12,1.217,0]
 ]
 let [x,y,z,yaw,pitch]=track(path,t)
 if(!first)y-=stepDrop(t)*smooth(4.957,4.719,t)
 if(boy&&!first){
    // Let the toe follow the outside curve of the tread before sliding
    // over it. Both the sole and the leading heel keep their landing marks.
    const roll=bell(t-4.627,.226)*smooth(4.405,4.548,t)*smooth(5.032,4.89,t)
    x-=.041*roll;y-=.025*roll;z-=.013*roll
 }
 // Start lifting the inner heel before turning the sole across the base of the controls.
 if(boy&&!first&&t>1.163&&t<1.472)y+=.0085*bell(t-1.26,.064)*smooth(1.163,1.229,t)*(1-smooth(1.354,1.472,t))
 const frame=rollSole(boy,V(x,y,z0+z),yaw,pitch)
 const amount=smooth(first?.73:1.163,first?1.01:1.38,t)
 frame.goal.lerp(initial,1-amount)
 frame.axis.slerp(euler(Math.atan(.104),s*.071,0,'XYZ'),1-amount)
 frame.amount=amount
 return frame
}
const poseBody=(boy,t)=>{
 const seat=boy?.30888:.41016,h=boy?0:.037,r=boy?0:.024
 // time, outward travel, height, side shift, pelvis turn, chest pitch,
 // balance about the spine. The chest begins to turn before the hips.
 return track([
 [.46,0,seat,0,0,boy?.127:.045,0],
 [.898,.023,seat+.007,.004,-.081,.179,-.041],
 [1.371,.092,seat+.009,boy?.023:.002,-.576,.216,-.048],
 [1.906,boy?.145:.161,boy?.327:.405,boy?.047:.043,-1.341,.296,.032],
 [2.012,boy?.167:.193,boy?.323:.397,.045,-1.444,.391,.055],
 [2.259,.287,.366+h+.008,.038,-1.523,.461,.061],
 [2.541,.394,.427-r,.026,-1.557,.343,.088],
 [2.811,.494,.337,.034,-1.587,.259,.075],
 ],t)
}
// A small sink precedes each transfer. The front shoulder reaches the
// support before the hips leave the planted heel. Torso yaw is relative
// to the belt and becomes independent of the stepping foot in the turn.
function climbBody(boy,u,g,pose){
 let low=boy?0:.024
 const climb=track([
   [2.227,.268,.398,.041,-1.521,.465,.06],
   [2.442,.389,.411,.025,-1.496,.316,.093],
   [2.698,.516,.313,.024,-1.182,.277,.064],
   [2.842,.581,.261,-.007,-1.414,.342,.087],
   [3.042,.653,.22,-.024,-1.278,.244,.088],
   [3.241,.705,.184,-.059,-.685,.156,.052],
   [3.467,.724,.159,-.049,-.167,.216,-.014],
   [3.601,.735,.174,-.03,-.089,.188,-.055],
   [3.78,.806,.124,.008,.006,.181,-.072],
   [3.969,.872,-.041,.026,.146,.283,-.064],
   [4.173,.94,g+.611,.019,.265,.378,-.09],
   [4.289,.987,g+.591,.036,.379,.409,-.062],
   // His shoulders lead the turn. The belt stays square to the
   // planted boot until his knee has cleared the rim of the step.
   [4.522,1.045,g+.634,.044,boy?.654:.743,.34,-.055],
   [4.857,1.11,g+.638,.039,.96,.302,-.03],
   [5.142,1.121,g+.607,.014,.933,.222,.011],
   [5.427,1.144,g+.643,-.028,.852,.076,.036],
   [5.83,1.159,g+.635,-.063,.902,.057,.011],
   [6.103,1.192,g+.65,-.056,1.016,.033,0],
   [6.38,1.203,g+.652,-.053,1.085,.024,-.012]
 ],u)
 // The wider passenger cuff needs more room outside the step lip.
 const high=bell(u-4.99,.354)
 climb[0]+=(boy?.039:.055)*high
 climb[2]+=(boy?.011:.014)*high
 climb[3]+=(boy?.123:.156)*high
 climb[1]+=(boy?.009:.016)*bell(u-4.763,.197)
 climb[1]-=low-.035*bell(u-2.941,.234)
 // Settle over the upper shoe while the outer heel is still on
 // the tread. The free shoulder opens to balance the moving knee.
 const support=bell(u-2.791,.307)
 climb[0]-=.069*support
 climb[4]-=.257*bell(u-2.927,.346)
 climb[3]+=.105*bell(u-2.823,.173)
 return pose.map((x,i)=>lerp(x,climb[i],smooth(2.207,2.493,u)))
}
function climbLook(boy,u){
 // Eyes and then sternum lead the first heel, and look along the second
 // foothold before the knee turns. Different delays for the two seats.
 const v=u+(boy?.037:-.051)*bell(u-4.704,.926)
 return track([
    [2.092,-.187,0],[2.394,-.111,.126],[2.77,.429,.286],
    [3.251,.564,.188],[3.566,.497,.046],[3.868,.352,-.216],
    [4.183,.222,-.126],[4.648,.087,-.521],[5.118,-.111,-.788],
    [5.602,.248,-.536],[5.976,.299,-.125],[6.38,-.154,-.071]
 ],v)
}

// The left grip releases a spring latch. Twist, pull the gate through the
// initial travel, then uncurl as the return spring carries the rail clear.
function gate(t){
 const winding=-.401*smooth(.248,.561,t)
 const seat=.163*smooth(.016,.177,t)*(1-smooth(.174,.336,t))
 const twist=seat+winding*(1-smooth(.836,1.171,t))+.019*bell(t-1.194,.06)
 const bolt=gatePull(winding)*(1-smooth(1.364,1.517,t))
 const open=track([[.539,0],[.747,.054],[.926,.181],[1.221,.411],[1.592,.698],[1.924,.913],[2.312,1]],t)[0]
 return {twist,bolt,open}
}
function gateHand(initial,time){
 const {twist,open}=gate(time)
 const {center,axis}=grip(false,-1)
 const pivot=V(-.39,-.142,-1.357).multiplyScalar(K)
 const yaw=euler(0,-1.986*open,0)
 const turn=euler().setFromAxisAngle(axis,twist)
 center.multiplyScalar(K)
 initial.pos.sub(center).applyQuaternion(turn).add(center).sub(pivot).applyQuaternion(yaw).add(pivot)
 initial.rot.premultiply(turn).premultiply(yaw)
}
const railRest=2.388
function assist(u){
 return smooth(railRest,4.397,u)+.074*bell(u-2.851,.277)*smooth(2.39,2.632,u)*smooth(3.88,3.422,u)
}
function brace(p,u){
 if(u<1.247||u>5.998)return
 const entry=u>2.338
 const {boy}=p.m,n=p.link
 const {center}=boardingRail(boy,entry?assist(u):0)
 const arm=n.arm1,elbow=n.elbow1,hand=n.hand1
 const mix=smooth(1.247,1.753,u)*(1-(entry?smooth(5.166,5.998,u):smooth(3.096,3.712,u)))
 const held=smooth(1.986,2.153,u)*(1-(entry?smooth(5.006,5.179,u):smooth(2.907,3.033,u)))
 const theta=lerp(.753,1.284,smooth(1.899,2.92,u))-.352*bell(u-2.981,.283)-(entry?1.279*smooth(2.976,4.346,u):0)
 const q=euler(-PI*.5,-PI*.5,0,'XYZ').multiply(euler(0,0,-theta))
 const [dx,dy,dz]=entry?track([[2.851,0,0,0],[4.597,0,0,0],[4.986,-.023,0,0],[5.133,-.027,0,0],[5.346,-.096,.107,-.076],[5.612,-.17,.056,-.135],[5.999,-.285,-.157,-.124]],u):track([
    [1.363,.286,.069,-.061],
    [1.635,.221,.064,-.028],
    [1.857,.114,.071,-.004],
    [2.009,.055,.039,0],
    [2.093,boy?.005:.014,0,0],
    [2.142,0,0,0],
    [2.905,0,0,0],
    [boy?2.945:2.954,-.017,0,0],
    [boy?3.032:3.056,-.059,.043,.001],
    [3.155,-.113,.071,.005],
    [3.285,-.183,.029,.027],
    [3.53,-.248,-.174,.035],
    [3.712,-.284,-.225,.021]
 ],u)
 const target=center.sub(V(-.03555,-.04981,.002).multiplyScalar(boy?1:.967/1.065).applyQuaternion(q))
 target.add(V(dx,dy,dz))
 const clear=smooth(2.429,3.166,u)
 const pole=V(.384-.861*clear,-.361+.452*clear,-.079+1.364*smooth(1.977,2.883,u))
 if(entry){
    pole.lerp(V(.728,.232,.671),smooth(2.858,3.323,u))
    pole.lerp(V(1,.121,-.234),smooth(3.37,4.44,u))
 }
 // Turn the elbow as the weight reaches the wrist. Keep the inner
 // sleeve off the waist before the rolled cuff passes the cowling.
 if(u>2.304&&u<4.051){
   // As the shoulder crosses the grip, turn the elbow in the plane
   // normal to the load. A fixed world pole can flip at this point.
   const axis=target.clone().sub(loc(arm)).normalize()
   const back=V(-axis.z,0,axis.x).normalize(),rise=back.clone().cross(axis)
   const bend=track([[2.318,3.567],[2.471,2.574],[2.643,1.414],[2.836,.376],[3.082,.203],[3.205,.181],[3.329,.387],[3.549,1.522],[3.783,2.606],[3.951,2.944],[4.05,3.01]],u)[0]
   pole.lerp(back.multiplyScalar(cos(bend)).addScaledVector(rise,sin(bend)).multiplyScalar(pole.length()),smooth(2.304,2.467,u)*smooth(4.051,3.806,u))
 }
 if(boy)pole.z+=.071*bell(u-1.985,.151)-.261*bell(u-2.083,.238)
 const rest=[arm,elbow,hand].map(a=>a.quaternion.clone())
 const error=reach(arm,elbow,hand,target,pole,q)
 const loose=1-smooth(1.836,2.091,u)*(1-(entry?smooth(5.192,5.581,u):smooth(2.922,3.169,u)))
 if(loose>0){
   const fwd=loc(hand).sub(loc(elbow)).normalize(),base=V(0,-1,0).applyQuaternion(q)
   const correct=euler().setFromUnitVectors(base,fwd)
   hand.quaternion.slerp(ori(elbow).invert().multiply(correct).multiply(q),.784*loose)
 }
 ;[arm,elbow,hand].forEach((a,i)=>a.quaternion.slerp(rest[i],1-mix))
 grasp(n,1,held,.176)
 const begin=smooth(1.602,1.932,u)*(1.-(entry?smooth(5.311,5.599,u):smooth(2.976,3.149,u)))
 const open=smooth(2.035,2.169,u)*(1-(entry?smooth(4.995,5.144,u):smooth(2.883,3.005,u)))
 n.thumb1.rotation.set(lerp(-.081,-.56,begin),lerp(-.12,-.164,begin),-lerp(.086,lerp(1.192,.91,open),begin))
 n.thumbTip1.rotation.set(lerp(.23,.421,begin),0,lerp(.18,.093,begin))
 return error
}
// The outer hand takes over from the lifting jack before the inner
// foot clears the sill. It bears on the seat frame or pulls the guard
// with it, and only lets go when the cushion has taken the weight.
export function outerRest(boy,u){
 if(boy){
    const {y,z}=pilotGrab
    const x=track([[1.87,-.352],[2.257,-.383],[2.762,-.536],
       [2.994,-.564],[3.522,-.572]],u)[0]
    return {contact:V(x,y,z),along:V(-1,0,0)}
 }
 const t=u+.625,{open}=gate(t)
 const pivot=clutchLink(-1).hinge
 const hinge=euler(0,-1.986*open,0)
 const section=track([[.211,.986],[.436,1.131],[.737,1.214],[1.164,1.25],[1.557,1.243],
    [2.166,1.136],[2.913,.97],[3.392,.966]],u)[0]
 const [x,y]=track(guardTop.map(([x,y,z])=>[-z,-x,y]),section)
 const contact=V(x,y,-section).sub(pivot).applyQuaternion(hinge).add(pivot).multiplyScalar(K)
 const along=V(-.078,-.228,1).normalize().applyQuaternion(hinge)
 return {contact,along}
}
function catchRail(p,u){
 const {boy}=p.m,n=p.link
 const end=boy?1.91:.639
 const lift=smooth(4.287,boy?3.392:3.288,u)
 const returnArm=smooth(end,boy?1.012:.082,u)
 const mix=lift*(1-returnArm)
 if(mix<.0001)return
 const upper=n['arm-1'],elbow=n['elbow-1'],hand=n['hand-1']
 const saved=[upper,elbow,hand].map(o=>o.quaternion.clone())
 const {contact,along:z}=outerRest(boy,u)
 const load=bell(u-2.883,.419)+.69*bell(u-2.142,.344)
 const pull=smooth(2.618,1.581,u)
 const draw=V(.277+.716*pull,.343+.47*load,.967-.614*pull)
 const x=draw.clone().cross(z).normalize(),y=z.clone().cross(x)
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 const wrist=contact.sub(V(.03555,-.04981,.002).multiplyScalar(boy?1:.967/1.065).applyQuaternion(q))
 const pole=V(-.781-.323*load,-.826-.164*pull,.357-.369*pull)
 upper.position.y+=mix*(.014-.031*load)
 upper.position.x-=mix*.023*pull
 upper.position.z-=mix*.016*pull
 const reachIn=sin(PI*lift),release=sin(PI*returnArm)
 wrist.x-=.078*reachIn+(boy?.04:.014)*release
 wrist.y+=.121*reachIn+(boy?.101:.063)*release
 wrist.z+=.067*reachIn+(boy?.169:.126)*release
 // Ease the final few degrees of elbow extension before taking the rail.
 const reachAxis=wrist.clone().sub(loc(upper)),d=reachAxis.length()
 const span=elbow.position.length()+hand.position.length()-.0037
 if(d>span-.042)wrist.addScaledVector(reachAxis,
    (span-.042+.042*Math.tanh((d-span+.042)/.042)-d)/d)
 reach(upper,elbow,hand,wrist,pole,q)
 for(const [i,o]of [upper,elbow,hand].entries())o.quaternion.slerp(saved[i],1.-mix)
 // The fingers close a little later than the elbow. They slide on the
 // thicker brass tube before transferring to the narrower leather grip.
 const grasped=smooth(3.471,3.119,u)*smooth(end-.19,end+.038,u)
 if(u>.264&&mix>.019){
   grasp(n,-1,(boy?.86:.72)*grasped,.176)
   n['thumb-1'].rotation.set(-.1-.401*grasped,.122+.041*grasped,.17+.72*grasped)
   n['thumbTip-1'].rotation.set(.207+.185*grasped,0,-.18+.091*grasped)
 }
}
function controls(p,s,t,u,phase,initial){
 let n=p.link,side=s===1,boy=p.m.boy
 const push=!boy&&!side
 const set=push?smooth(.011,.131,t)*(1-smooth(.14,.313,t)):0
 const drive=push?smooth(.13,.38,t)*(1-smooth(.643,.883,t)):0
 if(push){
    // The palm stops following the swinging latch over a finite interval.
    // Keep the grip exact until the fingers clear its leather wrap.
    const blend=.079
    gateHand(initial,min(t,.885)-max(0,blend-abs(t-.885))**2/(4*blend))
    t-=.483
 }
 const delay=side?.033:0
 let free=push?smooth(.283,.475,t):smooth(.281+delay,.611+delay,t)
 // Uncurl before drawing the palm back, then open the arm on the side
 // opposite the stepping leg. The near arm clears the opening first.
 const arm=n['arm'+s],elbow=n['elbow'+s],hand=n['hand'+s]
 const swing=s*(.299*bell(u-3.698,.438)-.246*bell(u-4.827,.368))
 const [lift,spread,flex,turn]=track([
    [.483,.004,.371,-1.611,.0],
    [.812,-.166,.34,-1.876,.073],
    [1.198,-.231,.357,-1.561,.082],
    [1.712,-.421,.241,-1.116,.072],
    [2.216,-.245,.386,-.842,.031],
    [2.79,.184,.661,-.748,-.156],
    [3.122,.193,.776,-.497,-.033],
    [3.567,.167,.564,-.446,.105],
    [3.966,-.042,.608,-.334,.067],
    [4.432,.138,.673,-.614,.036],
    [4.907,.182,.421,-.414,.083],
    [5.527,.101,.284,-.213,.0],
    [6.18,.067,.251,-.152,.022]
 ],u)
 const a=smooth(.539,.924,t)
 // Turn the free wrist inward as it clears the ferrule. The pilot also
 // draws his leading arm inboard to keep the wing tip below his fingers.
 const tucked=side?(boy?.104*bell(u-3.872,.282):.091*bell(u-.47,.272)):0
 const z=spread-tucked+(boy&&side?.109+.083*bell(u-1.75,.155):0)+(side?(boy?.425:.492):boy?.384:.342)*bell(u-(side?1.968:2.221),side?.469:.351)+.083*smooth(5.,5.731,u)
 const engaged=smooth(.707,.983,u)*(1.-smooth(1.827,2.344,u))
 const wing=boy&&side?.102*bell(u-3.867,.298):0
 const rot=euler(lift+swing-wing-(side?0:.249)*engaged-(!side&&!boy?.354*bell(u-2.32,.284):0),turn*s,(z-(side?.142:.131)*engaged)*s,'ZXY')
 // Keep fingertips above the inboard brass cap through the release arc.
 const clearance=boy?0:bell(t-.827,.204)
 const q=euler(flex-(side?.338:.241)*clearance,side?-.617*engaged+.237*bell(u-.882,.224)+.43*bell(u-1.881,.295):0,-s*.084)
 const palm=euler(.04+.117*sin(2.86*t)*phase,0,-s*.134)
 arm.quaternion.slerp(rot,a)
 elbow.quaternion.slerp(q,a)
 hand.quaternion.slerp(palm,a)
 const spreadThumb=smooth(.152+delay,.312+delay,t)
 const thumbHome=smooth(.457+delay,.693+delay,t)
 // Let the leading hand uncurl first as the control returns to rest.
 const open=boy&&side?.018:0
 grasp(n,s,1-smooth(.171+delay-open,.459+delay-open,t)-.112*set,.176)
 n['thumb'+s].rotation.set(lerp(-.56,-.081,thumbHome),s*lerp(-.164,-.12,thumbHome),-s*lerp(.91+.251*spreadThumb,.086,thumbHome))
 n['thumbTip'+s].rotation.set(lerp(.421,.23,thumbHome),0,s*lerp(.093,.18,thumbHome))
 if(push){
    for(let i=0;i<4;i++){
       const finger=n['finger'+s+'_'+i]
       const load=[1,.71,.317,.146][i]*set
       finger.rotation.z-=.071*load
       n['finger'+s+'_'+i+'b'].rotation.z-=.268*load
       n['finger'+s+'_'+i+'c'].rotation.z-=.383*load
    }
    n['thumb'+s].rotation.x+=.217*set
    n['thumb'+s].rotation.z-=.166*set
    n['thumbTip'+s].rotation.x-=.173*set
 }
 if(a<1){
    const wrist=initial.pos.clone()
    wrist.y+=(boy?.071:side?.098:.081)*free
    wrist.z-=boy?.012*free-.037*smooth(.341+delay,.604+delay,t):.052*smooth(.418+delay,.677+delay,t)
    wrist.x-=s*(boy?.012:side?.048:.036)*free
    const pole=elbowBias(boy,s)
    if(boy)pole.x+=s*.203*free
    if(push){
       pole.x+=s*(.37*set-.144*drive)
       pole.z+=.139*set-.076*drive
    }
    reach(arm,elbow,hand,wrist,pole,initial.rot)
    arm.quaternion.slerp(rot,a)
    elbow.quaternion.slerp(q,a)
    hand.quaternion.slerp(palm,a)
 }
}
// Start from the ordinary seated posture. Its hand and ankle targets
// follow the same levers as the flight controller. Finish in that exact
// posture, including the idle head turn and the swing of the satchel.
export function climb(p,boarding,clock){
 const {boy,phase:u,time:t}=boarding
 const weight=smooth(.016,.399,t)
 if(!weight)return
 const n=p.link
 const saved=weight<1?p.nodes.map(o=>[o.position.clone(),o.quaternion.clone()]):null
 const look=saved&&p.look.clone(),breath=saved&&p.life.clone()
 const z0=(boy?-.271:-1.072)*K,start=smooth(.163,.846,u),ending=smooth(5.63,6.084,u)
 const wrists=both.map(s=>({pos:loc(n['hand'+s]),rot:ori(n['hand'+s])}))
 const boots=both.map(s=>bootPath(p,s,u,loc(n['shoe'+s]),z0))
 const [x,heave,z,angle,lean,bank]=climbBody(boy,u,ground,poseBody(boy,u))
 const y=heave-.0093*bell(u-2.153,.179)
 const drive=1.-smooth(4.89,6.262,u)
 const shift=sin(1.616*clock)*.007*ending
 const [eyeTurn,aim]=climbLook(boy,u)
 // Look at the far support as the other shoe rolls off the tread.
 // Start the twist at the shoulder and let the belt unwind into the seat.
 const spot=bell(u-3.595,.522),push=bell(u-2.766,.315)
 const pullGate=boy?0:smooth(1.291,.917,u)*smooth(.261,.698,u)
 const ahead=aim+(boy?.334:.235)*bell(u-4.115,.392)-.24*bell(u-1.343,.51)
    -(boy?.342:.248)*bell(u-3.424,.37)+.121*push-.139*pullGate
 n.hips.rotation.set(.028*(1-start),angle,-.34*bank,'YXZ')
 n.hips.position.set(-x,y,z+z0)
 const base=ori(n.hips)
 let limit=Infinity
 const len=(p.m.seat-p.m.ankle)*unit-.00116
 for(let [j,s] of both.entries()){
    const v=n['leg'+s].position.clone().applyQuaternion(base)
    let d=boots[j].goal.clone().sub(n.hips.position).sub(v)
    let width=d.x*d.x+d.z*d.z
    let maxHeight=boots[j].goal.y-v.y+sqrt(max(0,len*len-width))
    limit=min(limit,maxHeight)
 }
 const margin=limit-y
 n.hips.position.y=min(y,limit)-max(0,.019-abs(margin))**2/.076+shift*.306
 n.waist.quaternion.slerp(euler(lean+shift+.063*push-.059*spot,ahead,bank-.058*spot+.087*pullGate,'YXZ'),start)
 const lookDown=.142*bell(u-2.868,.194)+.213*smooth(.172,1.35,u)+.107*bell(u-3.488,.493)+.122*bell(u-4.941,.48)
 const follow=.041*bell(u-2.42,.36)-.077*bell(u-4.02,.314)
 // His chin approaches the high collar when loading the first boot.
 // Let the eyes look down the last few degrees while the head levels.
 const relief=boy?.078*bell(u-5.044,.333)+.182*bell(u-3.061,.391):0
 n.head.rotation.set(-.76*lean+lookDown+follow+.017*cos(2.1*clock)-relief,eyeTurn-ahead*.36+.032*sin(2.69*clock)-.791*spot-.313*pullGate,bank*-.465+.017*sin(2.58*clock),'YXZ')
 p.look.set(eyeTurn*3.65-1.831*bell(u-3.73,.48)-.613*pullGate+.437*sin(2.02*clock),.431-4.78*lookDown-7.03*relief,0,lerp(.36,.926,ending))
 p.life.set(.38*bell(u-3.968,.23),.61*bell(u-4.108,.413),.037,.143)
 for(let [j,s] of both.entries()){
   const shoe=boots[j]
   let facing=lerp(angle,shoe.yaw-s*.076,.43*shoe.amount)
   if(s>0)facing-=(boy?.262:.135)*bell(u-3.195,.213)
   const line=shoe.goal.clone().sub(loc(n['leg'+s])).applyAxisAngle(V(0,1,0),-facing)
   const weight=smooth(.594,1.767,u)
   const flare=(s<0?.076*bell(u-3.533,.174):0)-.09*bell(u-4.104,.26)+.062*bell(u-4.806,.288)+(s>0?bell(u-3.229,.396)*(boy?.068:-.098):0)+(!boy?(s<0?.086:.093)*bell(u-4.428,.371):0)
   if(s===1){
      // Lead with the knee, following the toes. A wide cuff needs
      // less abduction now that the jack is carrying the pan.
      const fold=bell(u-4.636,.349)
      facing-=(boy?.012:.123)*fold
      line.z-=(boy?.041:.068)*fold
      line.y-=(boy?.063:.102)*fold
   }
    if(!boy&&s===1)facing-=.239*bell(u-1.847,.113)
   const pole=V(s*lerp(.19,(boy?.044:.106)+flare,weight),lerp(.2,line.z,weight),lerp(1,-line.y,weight))
      .applyAxisAngle(V(0,1,0),facing)
   reach(n['leg'+s],n['knee'+s],n['shoe'+s],shoe.goal,pole,shoe.axis)
   controls(p,s,t,u,drive,wrists[j])
    const counter=(boy?.248:.507)*bell(u-3.009,.223)+(boy?.633:.467)*bell(u-2.626,.175)+.54*bell(u-4.471,.55)+.227*bell(u-5.667,.283)
    n['arm'+s].rotation.x-=(s<0?.166:-.14)*counter
    n['arm'+s].rotation.z+=s*(s<0?.598:.17)*counter+(s<0&&!boy?-.46*bell(u-4.827,.281):0)
    n['elbow'+s].rotation.x-=(s<0?.363:.103)*counter
 }
 brace(p,u)
 catchRail(p,u)
 flutter(p,clock,.041+.033*bell(u-3.936,1),.161*bank,.639*start*drive,lean)
 if(!boy){
   n['braid-1_0'].rotation.x+=.307*bell(u-4.813,.626)+.161*bell(u-2.884,.233)
   n['braid1_0'].rotation.x+=.276*bell(u-2.325,.421)+.155*bell(u-3.785,.198)
 }else{
   n.pouch.userData.slingAir=1-smooth(.37,1.172,u)
   // carry adds its resting angle. Replace the neutral seat rotation.
   n.pouch.rotation.y-=.23
   n.pouch.rotation.z+=.097*start+.028*drive
   carry(p,smooth(2.943,4.526,u))
   n.pouch.position.y+=.031*bell(u-3.162,.259)
   // The satchel follows the twist under the elbow and rolls back as the knee rises.
   const twist=smooth(6.02,5.33,u)*smooth(4.284,4.922,u),lift=bell(u-4.592,.326)
   const soft=twist*(1-bell(u-4.713,.228))
   n.pouch.position.add(V(4*twist+.3*lift-10.21*soft,30*twist+20*lift-23*soft,lift+3*soft).multiplyScalar(.0025))
   const spin=-.46*twist+.275*lift
   n.pouch.position.applyAxisAngle(V(0,1,0),spin)
   n.pouch.rotation.y+=spin
   // Swing about the front gusset while the thigh pushes the rear edge around the hip.
   const move=bell(u-4.652,.187)
   const pin=V(-3.32,.53,19.94).multiplyScalar(unit)
   n.pouch.position.add(pin.clone().applyQuaternion(n.pouch.quaternion))
   n.pouch.rotateOnWorldAxis(V(0,1,0),.282*move)
   n.pouch.position.sub(pin.applyQuaternion(n.pouch.quaternion))
   n.pouch.position.addScaledVector(V(2.164,-5.2,-1.42),unit*move)
   n.pouch.userData.sling=[twist,lift]
   n.pouch.rotation.x+=.082*bell(u-2.658,.618)-.124*bell(u-4.539,.312)
 }
 const roll=sin(2*angle)
 p.uniforms.padSeat.value.x+=(boy?.00074:.00049)*roll*roll
 p.uniforms.padSeat.value.w=1-smooth(2.29,2.566,u)
 if(saved){
    for(const [i,o] of p.nodes.entries()){
       o.position.lerp(saved[i][0],1-weight)
       o.quaternion.slerp(saved[i][1],1-weight)
    }
    p.look.lerp(look,1-weight)
    p.life.lerp(breath,1-weight)
 }
}
