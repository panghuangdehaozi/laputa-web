import {causeway,outpost,observatory} from './水系.js'

// The three high lights are in the double thickness of the tower wall.
// Project each arched opening onto the slates along the same ray. Use
// the view-ray distance to each shaft for a soft airborne scattering.
export const windowLight=`
   if (p.x< -29. && p.x> -34. && p.y>32.019 && p.y<32.471 && p.z>36. && p.z<41. && uNoPaint<.5) {
      const float cs=${Math.cos(causeway)},sn=${Math.sin(causeway)};
      mat2 basis=mat2(cs,sn,-sn,cs);
      vec3 localP=vec3(basis*p.xz-vec2(0.,${outpost}),p.y-${observatory.base});
      vec2 t=localP.xy;
      if(t.x>.25&&t.x<2.24&&t.y>.38&&dot(t,t)<8.12){
         vec3 dir=normalize(vec3(.471+.09*uHour,.882,.247-.111*uHour));
         vec3 normalL=vec3(basis*N.xz,N.y);
         vec3 v=vec3(basis*(cameraPosition.xz-p.xz),cameraPosition.y-p.y);
         vec3 eye=v/max(length(v),.0001);
         vec3 crossRay=eye-dir*dot(eye,dir);
         float aperture=0.,shaft=0.,rimLight=0.;
         for(int i=0;i<3;i++){
            float a=.19634954*(float(i)+1.5);
            vec2 axis=vec2(sin(a),cos(a)),across=vec2(axis.y,-axis.x);
            float d=(2.719-dot(t,axis))/dot(dir.xy,axis);
            float h=localP.z+d*dir.z;
            float halfWidth=i==1?.184:.154;
            float side=abs(dot(t+dir.xy*d,across))/halfWidth;
            float cut=max(side,length(vec2(side,max(0.,h-.225)*8.48)));
            cut=max(cut,(.173-h)*9.73);
            float softness=.037+.226*clamp(d,0.,1.7);
            aperture+=1.-smoothstep(.97-softness,.97+softness,cut);
            rimLight+=exp(-max(0.,d)*1.939-1.27*side*side);
            vec3 ray=vec3(axis*2.72,.201)-localP;
            float along=clamp(dot(ray,crossRay)/max(.001,dot(crossRay,crossRay)),0.,length(v));
            vec3 off=ray-eye*along;
            float before=dot(off,dir);
            off-=before*dir;
            float w=dot(off,off)+.53*off.z*off.z;
            float fade=smoothstep(.03,.47,before)*(1.-smoothstep(.87,1.51,before));
            shaft+=fade*exp(-w*60.)*min(1.,length(v)*1.31);
         }
         float facing=dot(normalL,dir);
         float floorShadow=1.-smoothstep(.131,.248,distance(t,vec2(.857,1.523)));
         float sky=smoothstep(.57,2.76,length(t));
         vec3 amber=mix(vec3(1.,.876,.587),vec3(1.,.502,.204),uHour);
         final*=mix(vec3(.562,.65,.732),vec3(.955,.975,.984),sky);
         final*=1.-.49*floorShadow*(1.-smoothstep(.002,.04,localP.z));
         final+=aperture*(.4+.69*max(0.,facing))*amber*(.135+.767*final)*(.987-.314*uHour);
         final+=rimLight*(.057+.16*final)*mix(vec3(.649,.855,1.),amber,uHour);
         final+=amber*.087*shaft;
      }
   }`
