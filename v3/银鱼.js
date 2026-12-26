import * as T from 'three'
import {rng,TAU,sin,cos} from '../v2/造型.js'
import {level} from './水系.js'
import {wellLight} from './水下光.js'

// A fusiform body turns into a narrow peduncle and two caudal lobes.
// x is longitudinal, +y dorsal. One buffer also holds pectorals and eyes.
function minnow(){
 const p=[],colors=[],ix=[],rays=[]
 function vertex(x,y,z,light,fin=0){
    p.push(x,y,z);colors.push(light);rays.push(fin);return colors.length-1
 }
 const n=12,rows=[
    [-.352,.019,.012],[-.218,.038,.028],[-.096,.081,.054],[-.012,.105,.069],
    [.081,.118,.076],[.15,.117,.073],[.218,.107,.068],[.289,.088,.061],
    [.325,.073,.052],[.384,.041,.032],[.403,.021,.017],[.417,.002,.001]
 ]
 for(let j=0;j<rows.length;j++){
    const [x,h,w]=rows[j]
    for(let k=0;k<n;k++){
       const a=k*TAU/n
       const id=vertex(x,h*cos(a),w*sin(a),.755-.27*cos(a)+.34*Math.exp(-11*cos(a)*cos(a)))
       if(!j)continue
       const next=j*n+(k+1)%n
       ix.push(id-n,next-n,next,id-n,next,id)
    }
 }
 function flap(a,b,c,shade,fin=0){
    ix.push(...[a,b,c].map((point,i)=>vertex(...point,shade-i*.077,fin)))
 }
 for(const s of [-1,1]){
    // The two fans flex behind a narrow peduncle. Each has a thin
    // leading ray and a notch meeting its partner at the midline.
    const root=[-.293,s*.008,0],tip=[-.574,s*.126,0],rib=[-.492,s*.071,0]
    const top=[-.417,s*.097,.007*s]
    flap(root,[-.379,s*.082,.007*s],top,.948,1)
    flap(root,top,tip,1.154,1)
    flap(root,tip,rib,.866,1)
    flap(root,rib,[-.472,s*.027,-.008*s],.726,1)
    flap(root,[-.472,s*.027,-.008*s],[-.415,0,0],.918,1)
    const joint=[.204,-.026,s*.051],tipFin=[.008,-.077,s*.163],base=[.086,.005,s*.071]
    flap(joint,tipFin,base,.955,2)
    flap(tipFin,joint,[.075,-.098,s*.149],.677,2)
    flap([.058,-.076,s*.028],[-.054,-.132,s*.052],[-.039,-.083,s*.026],.816,3)
    const z=.059*s
    for(let i=0;i<9;i++){
       const edge=(j,d)=>[.297+d*cos(TAU*j/9),.021+d*sin(TAU*j/9),z]
       const a=edge(i,.024),b=edge(i+1,.024),c=edge(i,.017),d=edge(i+1,.017)
       flap(a,b,c,1.09,4);flap(c,b,d,1.017,4)
       flap([.297,.021,.063*s],c,d,.119,4)
    }
    flap([.302,.026,.064*s],[.314,.027,.064*s],[.304,.036,.064*s],1.296,4)
 }
 const tip=[.024,.178,0]
 flap([.166,.093,0],[.041,.091,0],tip,.864,3)
 flap([.041,.091,0],[-.083,.061,0],tip,.673,3)
 flap([-.083,.061,0],[-.115,.117,0],tip,.798,3)
 flap([-.026,-.076,0],[-.18,-.118,0],[-.16,-.04,0],.85,3)
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('silk',new T.Float32BufferAttribute(colors,1))
 g.setAttribute('ray',new T.Uint8BufferAttribute(rays,1))
 g.setIndex(ix)
 return g
}

export function silver(uniforms,channels){
 const g=minnow(),R=rng(196532),orbit=[],channel=[],stamp=[],species=[]
 // Pockets of still water between schools keep the scale of the ruins.
 // Each shoal follows its own current; the nearest fish are small enough
 // to vanish into a highlight at a shallow viewing angle.
 const groups=channels||[
   // count, centre, depth, major/minor radii, speed, length, spread
   [13,-.41,25.8,.316,1.93,.801,.153,.079,.571],
   [9,1.35,26.44,.637,1.42,.731,-.214,.119,.573],
   [12,-.146,24.613,1.104,2.14,.662,.138,.142,.636],
   [7,-1.51,26.62,1.853,1.061,.662,-.296,.118,.674],
   [9,.36,24.198,2.37,1.673,.872,-.238,.162,.593],
   [17,.167,23.967,3.986,2.056,1.031,.124,.144,.874],
   [12,-.341,25.458,5.372,1.92,1.191,-.144,.139,.987],
   [6,-.163,21.376,7.742,1.755,1.212,.219,.159,.871],
   [24,.109,24.807,9.615,2.162,1.415,.141,.128,.825],
   [8,-.396,25.118,12.42,1.868,1.228,-.142,.173,.673],
   [15,-.312,20.075,9.341,1.51,.676,-.252,.126,.956],
   // Fry keep to the warm shallows along the broken flagstones.
   [11,.526,27.207,.239,.864,.384,.32,.054,.792],
   [9,-1.608,26.853,.328,.857,.539,-.341,.069,.91],
   // Smaller, scattered shoals in the still water below the third bridge.
   [8,.25,24.138,15.827,1.739,1.036,.115,.196,.68],
   [6,-.126,22.908,18.756,1.902,.817,-.097,.208,.98],
   [12,.064,23.499,23.194,1.364,.627,.108,.173,1.159]
 ]
 for(const [index,[n,x,z,d,w,h,speed,L,S,az=0]] of groups.entries()){
    const seed=R(0,TAU)
    const kind=channels?index%3:[0,1,2,0,1,2,1,0,2,1,0,0,0,2,1,0][index]
    for(let i=0;i<n;i++){
       const o=(i/(n-1)-.5)*R(.82,1.6)
       const a=seed+o*S+R(-.109,.133)
       orbit.push(x,level-d+R(-S,S)*Math.min(.451,d*(channels?.167:.466)),z,a)
       channel.push(channels?w*R(.65,1):w+R(-.281,.118),channels?h*R(.63,1):h+R(-.23,.18),speed,L*R(.719,1.277))
       stamp.push(R(0,TAU),R(.741,1.25),R(.713,1.234),az)
       species.push(kind&&n>7&&i%6===3?0:kind)
    }
 }
 for(const [k,array] of Object.entries({orbit,channel,stamp})){
    g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(array),4))
 }
 g.setAttribute('species',new T.InstancedBufferAttribute(new Uint8Array(species),1))
 g.instanceCount=orbit.length/4
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
    vertexShader:`
    attribute vec4 orbit,channel,stamp;
    attribute float silk,ray,species;
    varying vec4 markings;
    uniform float sunkenTime,flatWater;
    uniform vec3 swimmer,lantern;
    ${wellLight}
    uniform vec4 waterFriend;
    varying vec3 outputLight;
    void main(){
       float s=sunkenTime,j=stamp.x;
       float a=orbit.w+channel.z*s+.085*sin(j+s*.827);
       float d=32.075-orbit.y;
       vec3 c=orbit.xyz+vec3(channel.x*sin(a),.063*sin(a*3.+j+s*.38),channel.y*cos(a));
       vec3 F=normalize(vec3(channel.x*cos(a),.08*cos(3.*a+j+s*.52),-channel.y*sin(a)))*sign(channel.z);
       mat2 bendAt=mat2(cos(stamp.w),sin(stamp.w),-sin(stamp.w),cos(stamp.w));
       c.xz=orbit.xz+bendAt*(c.xz-orbit.xz);
       F.xz=bendAt*F.xz;
       // The shallow shoals part and dive gently under a swimmer. The
       // envelope follows the same ramp as the stroke animation ashore.
       vec2 fromWake=c.xz-swimmer.xy;
       float splash=swimmer.z;
       if(waterFriend.w>.5&&waterFriend.y<32.074&&waterFriend.y>31.9&&distance(c.xz,waterFriend.xz)<length(fromWake)){
          splash=1.;fromWake=c.xz-waterFriend.xz;
       }
       float range=length(fromWake);
       float response=splash*(1.-smoothstep(.43,1.29,d))*
          (1.-smoothstep(.034,.52+.092*sin(j),range));
       vec2 shear=fromWake*inversesqrt(.005+range*range);
       c.xz+=mix(.152,.057,step(.001,abs(stamp.w)))*shear*response;
       c.y-=(.237+.046*sin(j))*response;
       F.xz+=.556*response*shear;
       F.y+=.511*response*dot(F.xz,shear);
       F=normalize(F);
       vec3 R=normalize(cross(F,vec3(0.,1.,0.)));
       vec3 U=cross(R,F);
       vec3 p=position;
       // Same orbit buffer, three silhouettes. Fry dart in the shallows,
       // gold perch fan their paired pectorals and ribbon fish trail their
       // long upper and lower tail rays round the sunken bridge.
       float perch=1.-step(.5,abs(1.-species));
       float ribbon=step(1.5,species);
       float fry=1.-perch-ribbon;
       float age=smoothstep(.69,1.23,stamp.z);
       float caudal=1.-step(.5,abs(ray-1.));
       float paired=1.-step(.5,abs(ray-2.));
       float fin=(1.-step(.5,abs(ray-3.)))*smoothstep(.098,.17,abs(position.y));
       float wing=paired*smoothstep(.08,.16,abs(p.z));
       p.y*=.739+.33*age+.574*perch+.163*ribbon;
       p.z*=.811+.22*age+.35*perch+.173*ribbon;
       p.x*=1.-.171*perch;
       float tip=smoothstep(.31,.581,-position.x)*caudal;
       p.y*=1.+.44*fin*perch+.73*tip*ribbon;
       p.x+=fin*perch*.062-.032*tip*ribbon;
       p.y+=wing*(.079*sin(j+s*3.11)+.061*cos(a*1.77)-.021);
       p.z*=1.+wing*(.131*cos(j+2.19*s)+.189*perch);
       float bend=smoothstep(-.173,.756,-p.x);
       // Brief tail kicks alternate with a glide. Direction and route stay
       // independent of the action so a school cannot drift through stone.
       float beat=stamp.y*(9.1+4.26*fry-1.38*perch)*s+j+.711*sin(2.84*s+j);
       float effort=.31+.69*smoothstep(-.59,.77,sin(3.1*s*stamp.y+j));
       p.z+=bend*(.185*effort+.12*response)*sin(beat+6.71*p.x);
       p.x+=.043*tip*abs(sin(beat+6.71*p.x));
       float bank=.26*sin(j+s*1.3)+(.279+.155*perch)*sin(2.*a)*sign(channel.z);
       p.yz=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.yz;
       vec3 pos=c+channel.w*(p.x*F+p.y*U+p.z*R);
       pos.y=mix(pos.y,32.075,flatWater);
       // A flank catches the light in a turn. From below, a passing
       // fish reads against the lit surface as a cooler silhouette.
       vec3 view=normalize(cameraPosition-pos);
       float back=smoothstep(.26,.87,-view.y);
       float band=sunBand(across(c.xz+refracted()*d,s));
       float shine=pow(max(0.,sin(a*6.+j+s*1.213)),6.)*.438*abs(dot(R,view));
       shine+=band*.226*smoothstep(.17,.68,silk);
       float dist=length(cameraPosition-pos);
       vec3 silver=mix(vec3(.233,.646,.671),vec3(.898,.967,.863),.277+.442*silk+shine);
       float gill=smoothstep(.17,.33,position.x)*smoothstep(.18,.62,silk);
       silver*=mix(vec3(.827,.988,1.06),vec3(1.13,1.,.789),age);
       vec3 gold=mix(vec3(.31,.32,.109),vec3(1.42,.907,.331),smoothstep(.33,.94,silk+.32*shine));
       vec3 reef=mix(vec3(.023,.219,.482),vec3(.435,1.07,1.14),smoothstep(.38,.941,silk));
       silver=mix(silver,gold,perch*(.47+.231*age));
       silver=mix(silver,reef,ribbon*(.29+.362*age));
       silver+=vec3(.173,.089,.032)*gill;
       silver.r*=1.-.282*smoothstep(1.87,12.4,d);
       silver.b+=.137*smoothstep(1.5,9.,d);
       silver=mix(silver,vec3(1.44,.537,.168),.391*perch*max(wing,tip));
       silver=mix(silver,vec3(.6,.831,.967),ribbon*tip*.708);
       vec3 flank=silver*min(1.173,(silk+shine)*(.627+.536*age));
       markings=vec4(position.xy,species+.36*age,ray);
       flank*=mix(vec3(.84,.911,.991),vec3(1.16,1.13,1.06),band);
       flank*=mix(vec3(1.),vec3(.31,.564,.677),back);
       outputLight=mix(vec3(.019,.159,.216),flank,exp(-.024*d-.053*dist));
       gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,
    fragmentShader:`
    uniform float sundown;
    uniform vec4 uSeason;
    varying vec3 outputLight;
    varying vec4 markings;
    void main(){
       vec3 c=outputLight;
       vec2 p=markings.xy;
       float aa=fwidth(p.y)+.003;
       float detail=1.-smoothstep(.035,.135,fwidth(p.x));
       if(markings.w<.5){
          // Broken bands belong to the flank, not to the fins or eyes.
          float body=(1.-smoothstep(.13,.219,p.x))*smoothstep(-.278,-.145,p.x);
          float stripe=sin(p.x*(36.+6.*markings.z)+p.y*11.+1.43*sin(p.x*11.+p.y*9.+markings.z));
          float dark=smoothstep(.23,.91,stripe)*smoothstep(-.067,.043,p.y);
          float line=1.-smoothstep(.008,.019+aa,abs(p.y-.019+.27*p.x*p.x));
          if(markings.z>1.5)c*=1.+body*detail*(.31*line-.342*dark);
          else if(markings.z>.5)c*=1.-.296*dark*detail*body;
          else c*=1.+body*detail*line*.391;
       }
       gl_FragColor=vec4(c*mix(vec3(1.),vec3(.706,.775,.891),sundown)
         *mix(vec3(1.),vec3(.5,.63,.84),uSeason.x)*(1.-.19*uSeason.y),1.);
    }
    `})
 const fish=new T.Mesh(g,material)
 fish.frustumCulled=false
 fish.name='银鳞'
 return fish
}

export function plankton(uniforms){
 const p=[],r=[],R=rng(91401)
 for(let k=0;k<1174;k++){
    p.push(R(-4.3,4.3),R(17.2,32.02),R(18.6,28.69))
    r.push(R(.523,1.673),R(0,TAU))
 }
 // Pockets of air trapped in two broken arch joints and a low root.
 // A negative radius distinguishes them within the same point draw.
 for(const [x,y,z] of [[-1.982,29.74,21.93],[1.533,29.75,22.421],[1.911,21.6,26.66]]){
    const beat=R(0,TAU)
    for(let k=0;k<12;k++){
       p.push(x+R(-.059,.059),y,z+R(-.061,.061))
       r.push(-R(.54,1.39),beat+.24*k+R(-.061,.076))
    }
 }
 for(let k=0;k<214;k++){
    p.push(R(-3.73,3.73),R(11.35,17.2),R(19.62,27.64))
    r.push(R(.45,1.57),R(0,TAU))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('floaters',new T.Float32BufferAttribute(r,2))
 const material=new T.ShaderMaterial({depthWrite:false,transparent:true,uniforms,
    vertexShader:`
       uniform float sunkenTime,flatWater,density;
       uniform vec3 lantern;
       ${wellLight}
       attribute vec2 floaters;
       varying float light,bubble;
       void main(){
          float a=sunkenTime*.168+floaters.y;
          vec3 q=position+vec3(.148*cos(a),.19*sin(a*.46),.114*sin(a));
          bubble=step(floaters.x,0.);
          float age=fract((position.y<24.?.046:.084)*sunkenTime+floaters.y*.15915);
          if(bubble>.5){
             q=position+vec3(.061*sin(a+age*17.),age*min(5.12,32.069-position.y),.048*cos(a*2.+age*16.));
          }
          float ray=sunBand(across(q.xz+refracted()*(32.075-q.y),sunkenTime));
          q.y=mix(q.y,32.075,flatWater);
          vec4 view=viewMatrix*vec4(q,1.);
          gl_Position=projectionMatrix*view;
          float d=-view.z;
          gl_PointSize=clamp(floaters.x*density*.0061/(.6+max(d,0.)),1.25,5.2);
          light=(.123+.416*ray)*smoothstep(.16,.49,d)*(1.-smoothstep(3.,9.,d))*(.63+.37*cos(7.*a))*(1.-flatWater);
          if(bubble>.5){
             gl_PointSize=clamp(-floaters.x*density*.019/(.42+max(d,0.)),1.,16.);
             light=smoothstep(0.,.078,age)*(1.-smoothstep(.82,1.,age))*smoothstep(.12,.48,d)
                *(1.-smoothstep(3.,8.1,d))*(1.-flatWater);
          }
       }`,
    fragmentShader:`varying float light,bubble;
    uniform vec4 uSeason;
    void main(){
       vec2 p=gl_PointCoord-.5;
       float r=length(p);
       float a=1.-smoothstep(.1,.47,r);
       if(bubble>.5)a=.28*(1.-smoothstep(.014,.113,abs(r-.34)))+.68*(1.-smoothstep(.02,.201,length(p+.18)));
       gl_FragColor=vec4(.782,.962,.839,light*a*(1.-.64*uSeason.x-.31*uSeason.y));
    }`})
 return new T.Points(g,material)
}
