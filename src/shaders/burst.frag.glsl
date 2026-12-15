uniform float uClock,uDomeLift;
uniform vec2 uVault;
varying vec3 vP,vHue;
varying float vPower;
void main(){
  float t=uClock-183.;
  #ifdef JET
    float x=vP.x,y=vP.y;
    vec2 q=vec2(x*9.,7.41*y-4.*t);
    float h=f2(q);
    float m=sn(q*vec2(5.614,2.174)+vec2(h,.18*t));
    float n=sn(q*vec2(19.,3.51)+m*.473);
    float width=.291+.097*h;
    float a=sd(x+.021*(h-.5),width)*(.291+.713*h+.237*m);
    a+=sd(x,.076)*(.592+.611*n);
    float peel=smoothstep(.384,.649,t);
    float column=smoothstep(.012,.17,t)*(1.-smoothstep(.324,.589,t));
    a+=column*sd(x,.697)*(.654+.491*h+.156*n);
    a*=smoothstep(0.,.043,y)*(1.-smoothstep(.471,1.,y));
    float shatter=smoothstep(.134,.32,t);
    a*=.652-.262*peel;
    a*=1.-shatter*(.769-.631*sd(x,.073));
    float vapour=(.31+.321*sn(q*2.13)+.449*m)*sd(x,.889)*(1.-smoothstep(.491,1.,abs(x)));
    a+=peel*vapour*.432*smoothstep(.007,.093,y)*(1.-smoothstep(.477,.981,y));
    float rise=smoothstep(.189,.417,t);
    float aperture=1.-smoothstep(mix(134.,427.,rise),mix(363.,621.,rise),vP.z-uDomeLift);
    a*=aperture*(1.-.331*shatter);
    float stem=sd(x-(h-.41)*.016,.025);
    float scatter=smoothstep(.438,.731,t);
    float seam=sd(x+.049*(m-.59)+.044*sin(14.*y+.47*h),.023)+sd(x-.069+.026*h+.033*sin(22.*y+t*2.),.018);
    stem=mix(stem,.429*stem+.337*seam,scatter);
    // The outer shell tears away, leaving a narrower thread. Let its
    // front overtake the lifted shell, then open the far cloud layer.
    float launch=smoothstep(.109,.284,t);
    float tip=mix(.117,4.55,launch);
    float upper=smoothstep(.084,.207,t)*(1.-smoothstep(.71*tip,tip,y));
    float taper=smoothstep(.017,.173,y)*(1.-smoothstep(3.2,4.52,y));
    float trail=upper*smoothstep(.18,.72,y);
    a+=trail*sd(x,.192)*(.069+.196*m+.14*h);
    float needle=sd(x+.012*(h-.5),.015);
    stem=mix(stem,.68*stem+.75*needle,trail);
    float fire=taper*max(aperture,upper)*(stem+.247*sd(x,.104))*(.36+h*.76+.916*n);
    float warm=smoothstep(.763,1.261,t);
    vec3 hue=mix(vec3(.463,1.123,.557),vec3(.063,.791,.427),peel);
    vec3 colour=mix(vec3(1.13,1.831,.914),vec3(1.979,1.63,.713),warm);
    float power=max(vPower,uVault.y);
    gl_FragColor=vec4(hue*a*(vPower/max(.001,power))+colour*fire*shatter*(1.-.319*scatter),power);
  #elif defined(SHARDS)
    vec2 p=gl_PointCoord-.5;
    float a=sat(1.-4.*dot(p,p));
    gl_FragColor=vec4(vHue,a*a*vPower);
  #else
    vec2 uv=vec2(7.16*vP.x-1.83*t,vP.z*321.+.71*vP.y);
    float h=sn(uv)+.27*sn(uv*vec2(2.71,7.4)+t);
    float edge=sd(vP.y+.341*(h-.5),.357)*(1.-vP.y*vP.y);
    float flicker=.146+.531*h+1.21*sd(h-.612,.071);
    float a=smoothstep(.072,.316,vP.x)*(1.-smoothstep(.791,.978,vP.x));
    gl_FragColor=vec4(vHue,vPower*a*edge*flicker);
  #endif
}
