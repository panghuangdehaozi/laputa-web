// Weathered cottage carpentry. All details stay inside the original
// building line below the lintel. Upper stories can overhang the lane.
const {sin,cos,PI,abs,floor,min,max}=Math
function family(p){
 let k=(p.x*73561+p.z*589241+p.y*341173)>>>0
 return (a=0,b=1)=>{k=(Math.imul(1664525,k)+1013904223)>>>0;return a+(b-a)*k/4294967296}
}
export function cottage({beam,box,frame,face,cyl,fieldBeds,trails,leafCards},f,a,w,d,h,peak,shutter,first,firstLeaf){
 const u=family(f(0,0,0))
 const timber=u()<.39,colour=u()<.44?0x805237:u()<.42?0x645844:0x573d2e
 const sorrel=0xaa7549,ivory=0xe4caa7
 // Anchor the top of each creeper on its actual ledge and trim the width
 // to the length of its support. The eaves stay clear above the door.
 for(let j=first;j<trails.length;j++){
    const [p,angle,breadth,length]=trails[j],q=p.clone().sub(f(0,0,0))
    let x=q.x*cos(a)-q.z*sin(a),s=q.x*sin(a)+q.z*cos(a)>0?1:-1
    x=Math.sign(x||1)*min(abs(x),.354*w)
    const width=min(breadth,.81*(w-2*abs(x)+.286))
    const k=trails[j]
    k[0].copy(f(x,h+.082,s*(d*.5+.139)))
    k[2]=width;k[3]=min(h-.39,length)
 }
 for(let j=firstLeaf;j<leafCards.length;j++){
    const clump=leafCards[j],q=clump.p.clone().sub(f(0,0,0))
    const x=q.x*cos(a)-q.z*sin(a)
    clump.p.copy(f(max(-w*.433,min(w*.433,x)),h+.053,d*.5+.057))
    clump.w*=.867
 }
 // The small posts at the corners let a little of the plaster show between
 // the stones. In one quarter only the upper floor is timbered.
 for(let side of [-1,1]){
   const angle=a+(side===-1?PI:0),depth=d/2
   const p=(x,y,z)=>f(side*x,y,side*(depth+z))
   const plank=(x,y,z,w,h,d,c,m=5.6)=>box(p(x,y,z),w,h,d,c,angle,m)
   const stick=(l,r,w,c,m=5.6)=>beam(p(...l),p(...r),w,w,c,m)
   if(timber){
      for(let s of [-1,1]){
        plank(s*(w*.5-.041),h*.524,.014,.163,h*.908,.136,colour)
        if(w>3.48){
          plank(s*w*.156,(h+2.293)*.5,.041,.091,h-2.293,.091,colour)
          stick([s*(w*.5-.129),h-.053,.054],[s*w*.212,h-.771,.054],.122,colour)
        }
      }
      plank(0,2.218,.058,w+.138,.121,.117,colour)
      plank(0,h-.146,.066,w+.25,.156,.134,colour)
      if(h>5.731)plank(0,4.101,.064,w+.17,.11,.118,colour)
   }else{
      for(let s of [-1,1]){
         const piece=floor(h/.42)
         for(let j=0;j<piece;j++)if(j%2===0&&u()>.116){
            const sz=u(.183,.317)
            const tone=u()<.67?ivory:0xc8a778
            plank(s*(w*.5-.427*sz),.537+.42*j,.018,sz,.341,.12,tone,1)
         }
      }
      if(h>4.124&&u()<.539)plank(0,2.184,.063,w+.047,.097,.11,0xc69160,1)
   }
   // Double blades on the gable, or a small open truss with a kingpost.
   let slope=(peak-h)/(w*.5+.25)
   if(u()<.686)for(let sign of [-1,1]){
      let x=sign*(w*.5+.23)
      stick([x,h-.091,.267],[0,peak-.079,.267],.064,sorrel)
      let length=w*u(.137,.213)
      plank(sign*length,h+(peak-h-length*slope)*.48,.057,.083,(peak-h-length*slope)*.942,.085,colour)
   }
   if(u()<.661&&h>4.451){
      let shield=u(.898,1.37),sill=2.433
      // The balcony rails sit above head height and cast a barred shadow.
      plank(0,sill-.028,.314,shield+.192,.093,.813,colour)
      for(let i=0;i<=6;i++){
         let x=shield*(i/6-.5)
         plank(x,sill+.255,.667,i%3?.036:.072,.565,.064,shutter)
      }
      plank(0,sill+.528,.667,shield+.104,.07,.089,colour)
      for(let side of [-1,1]){
         plank(side*shield*.5,sill+.528,.339,.049,.067,.681,colour)
         plank(side*shield*.5,sill+.262,.384,.046,.536,.056,shutter)
         stick([side*.394,sill-.268,.165],[side*.394,sill-.061,.636],.057,sorrel)
      }
      if(u()<.413){
         plank(0,sill+.127,.576,.857,.206,.267,0xa16747,1)
         fieldBeds.push([p(0,sill+.213,.576),.21,angle])
      }
   }
   // Iron hinges and a curved brick hood over the oak door.
   if(u()<.68){
      for(let j=0;j<11;j++){
         const q=j*PI/11+.011,r=(j+1)*PI/11-.011
         const pt=(b,w)=>p(w*cos(b),1.632+w*sin(b),.121)
         face(pt(q,.469),pt(q,.604),pt(r,.604),pt(r,.469),j===5?0xe3c79b:u()<.38?0xb66e4a:0xc99563,1,.912+.074*sin(j),p(0,0,1).sub(p(0,0,0)))
      }
   }
   if(side>0&&u()<.687||u()<.296){
      let x=(u()<.5?-1:1)*(w*.5-.096)
      const c=0x56736b
      plank(x,h*.5,.146,.105,h-.344,.113,c,4)
      for(let y=.72;y<h-.14;y+=1.687)plank(x,y,.145,.161,.061,.186,0x976545,4)
      stick([x,h-.26,.146],[x,h-.06,.339],.113,c,4)
      stick([x,.298,.146],[x,.142,.256],.107,c,4)
   }
   for(let t of [-1,1]){
      let x=t*w*.31
      for(let y of [.67,2.5,4.33]){
         if(y+1.55>h)continue
         if((y<2&&w>3.24)||y>2&&y<4&&h>=4.9||y>4&&w>4.31){
           for(let j of [-1,1]){
              const side=x+.385*j
              for(let i=0;i<4;i++)plank(side,y+.224+.133*i,.144,.171,.022,.039,shutter)
           }
         }
      }
   }
 }
}
export function rowHouse({f,p,w,h,a,beam,box,face,fieldBeds,vertex,P,rgb,B,pitched,cottageLight,trails}){
 const u=family(p)
 const c=u()<.47?0xa7533a:0xa57955
 const q=u()
 if(q<.472){
    let top=h+u(.883,1.849),level=h+.219
    for(let t of [-1,1]){
       const s=t===1?a:a+PI
       face(f(-w/2,level,t*1.65),f(w/2,level,t*1.65),f(0,top,t*1.65),null,0xe1c193,1.21,1,P(sin(s),0,cos(s)))
       if(top-level>1.021)cottageLight(f(0,level+.018,t*1.658),s,.366,.336,0xb78c5d,2)
       for(let j of [-1,1])beam(f(0,top-.071,t*1.85),f(j*(w*.5+.175),level-.093,t*1.85),.073,.08,0x624437,5.6)
    }
    pitched({f,a,w,d:3.31,h:level,peak:top,roof:u()<.78?0xcc7656:0x6f9890,P,vertex,B,face,box,rgb})
 }else{
    for(let sign of [-1,1]){
       box(f(0,h+.346,sign*1.703),w+.053,.307,.194,0xd4b289,a,1)
       box(f(sign*(w*.5-.075),h+.35,0),.187,.325,3.292,0xd4b289,a,1)
    }
    if(q>.716){
       const y=h+u(.41,.81)
       box(f(.84,y,-.774),.461,1.451,.406,0xecdbbc,a)
       box(f(.84,y+.726,-.774),.56,.151,.541,c,a,1)
    }
 }
 for(let s of [-1,1]){
    box(f(s*(w*.5-.037),1.127,1.639),.193,2.16,.191,0xc9a071,a,1)
    let z=1.817
    if(u()<.64){
       box(f(s*.98,h-1.798,z),.873,.167,.309,c,a,1)
       fieldBeds.push([f(s*.98,h-1.735,z),.21,a])
    }
 }
 if(u()<.518)trails.push([f((u()-.5)*1.8,h+.223,1.921),a,u(1.105,2.213),u(1.69,3.592)])
}
