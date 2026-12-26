import {rng} from '../../v2/造型.js'
import {cos,sin,max,PI,tau} from './造型.js'

// Near the memorial the visitor can look along the leaves from ground
// level. Arch a rib from the root, then curl each half independently.
export function basalLeaf(q,[x,y,z],a,turn,rise,fall,len,width,tint){
 const step=len>.6?10:7
 const fold=sin(4.5*a),tip=max(.045,rise-fall)
 const ribs=[-1,-.48,-.052,0,.052,.48,1]
 function row(j,gain=0){
    for(const s of ribs){
       const b=Math.abs(s),flank=s*b
       const t=(j+.69*b*sin(PI*j/step))/step,angle=a+t*turn,u=len*t
       const swell=sin(PI*t),w=width*(.003+swell**.79)*(.88+.16*t)
       const base=y+len*(tip*t+swell*(.099+.29*rise))
       const px=x+u*sin(angle),pz=z+u*cos(angle)
       const r=s*w*(1+.108*flank*sin(a+6*t)+.047*b*sin(28*t+a+s))
       const h=w*(b*(.172-.29*b)+.21*fold*flank+.077*sin(19*t+s)*b+(s?0:.065))
       const light=(.38+.63*swell+.21*t)*(s===0?1.62:1+.24*s+.115*cos(j*2.71+b)+gain*(1.47-b))
       q.point([px+cos(angle)*r,base+h,pz-sin(angle)*r],tint,light)
    }
    if(j)q.strip(ribs.length,false,true)
 }
 for(let j=0;j<=step;j++){
    if(len>.66&&j>0&&j<step-1&&j%2===0){
       row(j-.087,-.035);row(j,.45);row(j+.047)
    }else row(j)
 }
}

// Petals bend around a shallow cup. The lower faces take on the colour
// of the stones, while the notched rims face the opening overhead.
export function bloom(q,p,u,y,d,r,a,rose=false){
 const o=p(u,y,d),heart=q.point(o,0xffb341)
 const lean=.48*sin(a*2+d),tilt=.76+.31*cos(a*1.56)
 const forward=sin(tilt),up=cos(tilt)
 for(let j=0;j<5;j++){
    const h=a+j*tau/5,b=cos(h),s=sin(h)
    function petal(t,w,l,c){
       const x=t*b-w*s,v=t*s+w*b,z=up*v+forward*l
       return q.point(p(u+(x*cos(lean)+z*sin(lean))*r,y+(up*l-forward*v)*r,
          d+(z*cos(lean)-x*sin(lean))*r),c,.926+.067*b)
    }
    const root=rose?0xf5876f:0xf8c36a
    const lip=rose?0xffc5ac:0xfffee2
    const k=petal(.45,-.31,.16,root)
    petal(.76,-.402,.33,lip)
    petal(1,-.17,.41,lip)
    petal(.93,.01,.34,lip)
    petal(.98,.25,.33,lip)
    petal(.61,.412,.32,lip)
    petal(.38,.29,.09,root)
    const m=petal(.57,0,.087,rose?0xff987a:0xffecbe)
    q.faces.push(heart,k,m,heart,m,k+6)
    for(let h=0;h<6;h++)q.faces.push(k+h,k+h+1,m)
 }
 q.egg(p(u+.136*r*sin(lean),y+.135*r*up,d+.136*r*forward),[r*.224,r*.168,r*.211],0xf9a52e,a,0)
}

export function offering(q,p){
 const R=rng(53971)
 // A few cut flowers on the upper lip. The bent stems settle on the
 // stone before separating at their inflorescences.
 for(const [x,y,z,r] of [[.58,.605,.079,.066],[.44,.611,.134,.073],[.38,.586,.156,.046],
                          [.33,.611,.063,.059],[.61,.584,.156,.052],[.51,.58,.18,.041]]){
    const a=R(0,tau),rose=x===.51||x===.33
    const stalk=[p(R(-.28,-.12),.551,R(.041,.173)),p(.02,.555,.096),p(.21,.563,.083),p(x,y,z)]
    q.tube(stalk,[.006,.006,.004,.004],0x89a64e,5,8,a)
    bloom(q,p,x,y,z,r,a,rose)
    const v=R(.13,.37),edge=R(.05,.133)
    const i=q.point(p(v-.12,.555,.105),0x305b35)
    q.point(p(v,.564,edge-.029),0x396938)
    q.point(p(v+.125,.556,edge),0x699340)
    q.point(p(v,.571,edge+.031),0x376b39)
    q.point(p(v,.578,edge),0x92a944)
    for(let k=0;k<4;k++)q.faces.push(i+4,i+k,i+(k+1)%4)
 }
 // The scattered petals lie on the same sill as the stems.
 for(const [x,z,a] of [[.713,.108,1.7],[-.361,.153,2.8],[.894,.084,-.661]]){
    const i=q.point(p(x,.548,z),0xf7c474)
    for(let j=0;j<=7;j++){
       const b=j*tau/7,r=.029*(.93+.27*cos(b))
       q.point(p(x+r*cos(a+b),.549+.005*sin(b)**2,z+r*sin(a+b)),j<2?0xffc5ac:0xfff1ce)
       if(j)q.faces.push(i,i+j+1,i+j)
    }
 }
 // Running moss and white wood flowers follow the broken line at
 // the foot. Leave the stone and the path open through the centre.
 for(const sign of [-1,1]){
    for(let j=0;j<32;j++){
       const u=sign*(.43+2.23*R()**.51),d=.107+R(0,.069)
       const s=R(.048,.21)*(.41+.27*Math.abs(u))
       const y=R(.006,.05)
       q.egg(p(u,y,d),[1.28*s,s*.69,.93*s],j%2?0x497633:0x366038,j,1)
       for(let i=0;i<6;i++){
          const a=R(0,tau),l=R(.088,.312),r=R(.009,.029)
          const x=u+s*R(-1,1),v=d+R(.054,.221)
          for(let k=0;k<=3;k++){
             const t=k/3,h=x+l*cos(a)*.71*t*t,f=l*(1.24*t-.42*t*t)-.021
             const w=r*(1.001-t*t)
             const tip=v+l*t*t*.39,col=k<2?0x306a33:0x86ac42
             q.point(p(h-w,f,tip),col,.35+.56*t)
             q.point(p(h+w,f,tip+w*.69),col,.51+.68*t)
             if(k)q.strip(2,false)
          }
       }
    }
    for(const [x,d,n] of [[1.71,.42,7],[2.12,.35,4],[2.66,.84,6],[3.44,1.3,4],[3.97,2.76,5]]){
       const u=sign*(x+R(-.29,.24)),v=d+R(-.04,.42)+(sign<0?.27:0)
       for(let i=0;i<n;i++){
          const dx=R(-.234,.271),h=R(.143,.549)*(sign===1?.84:1.08),z=v+R(-.179,.149)
          q.tube([p(u,-.029,v),p(u+.45*dx,h*.67,z-.073),p(u+dx,h,z)],
             [.006,.004,.003],0x729241,4,5,i)
          bloom(q,p,u+dx,h,z,R(.025,.064),R(0,tau),i===3)
       }
    }
 }
}
