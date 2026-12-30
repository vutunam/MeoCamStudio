// NHÂN VẬT KHỐI: dựng bằng công thức (SDF), tô mảng sáng tối, viền mực. Không có file model, không có ảnh.
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
const FS1=`#version 300 es
precision highp float;precision highp int;
layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;
uniform vec2 R;uniform float F,HOR;uniform vec3 CAM,L,VT;uniform mat3 YAW,TM,HM,CM;uniform vec3 J[17];uniform sampler2D FACE,SHIRT;uniform float HC,BP,SC,BL,AP,NL,TD;uniform int KT;uniform vec3 PA[14],PS[14];uniform vec3 MS,MB,RIM,RD;uniform sampler2D RN;uniform float CO,SD,LOD,VY,GH,RA,KV;uniform sampler2D PR;uniform vec3 BW,HL;
// J: 0 hong 1 nguc 2 dau 3 vaiT 4 khuyuT 5 tayT 6 vaiP 7 khuyuP 8 tayP 9 hongT 10 goiT 11 coT 12 hongP 13 goiP 14 coP 15 huongbanT 16 huongbanP
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float el(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float rc(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il2=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;vec3 q=pa*l2-ba*y;float x2=dot(q,q),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return (sqrt(x2*a2*il2)+y*rr)*il2-r1;}
float cc(vec3 p,vec3 a,vec3 b,float ra,float rb){float rba=rb-ra,baba=dot(b-a,b-a),papa=dot(p-a,p-a),paba=dot(p-a,b-a)/baba,x=sqrt(max(0.,papa-paba*paba*baba)),cax=max(0.,x-((paba<.5)?ra:rb)),cay=abs(paba-.5)-.5,k=rba*rba+baba,f=clamp((rba*(x-ra)+paba*baba)/k,0.,1.),cbx=x-ra-f*rba,cby=paba-f,s=(cbx<0.&&cay<0.)?-1.:1.;return s*sqrt(min(cax*cax+cay*cay*baba,cbx*cbx+cby*cby*baba));}
float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
vec2 u(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
float shoe(vec3 p,vec3 a,vec3 f){vec3 r=normalize(cross(vec3(0,1,0),f)),n=cross(f,r);vec3 q=p-a;q=vec3(dot(q,r),dot(q,n),dot(q,f));float d=el(q-vec3(0,-.035,.075),vec3(.075,.062,.15));d=sm(d,length(q-vec3(0,-.005,-.01))-.07,.05);return max(d,-(q.y+.075));}
float sole(vec3 p,vec3 a,vec3 f){vec3 r=normalize(cross(vec3(0,1,0),f)),n=cross(f,r);vec3 q=p-a;q=vec3(dot(q,r),dot(q,n),dot(q,f));vec2 e=q.xz-vec2(0,.065);float d=(length(e/vec2(.082,.155))-1.)*.08;return max(d,abs(q.y+.073)-.016);}
float tay(vec3 p,vec3 a,vec3 d,float sd){vec3 q=p-a-d*.07;float B=length(q)-.13;if(B>.06)return B;vec3 X=vec3(1,0,0)*TM,l=normalize(cross(d,X)),n=normalize(cross(l,d))*sd;
 float r=rc(p,a+d*.02,a+d*.055,.040,.046);for(int i=0;i<4;i++){float k=float(i)-1.5;vec3 b=a+d*.06+l*k*.025;float L=.055-.007*abs(k-.4);vec3 m=b+d*L,e=m+d*.03-n*.028;r=min(r,min(rc(p,b,m,.0195,.018),rc(p,m,e,.018,.015)));}
 vec3 t0=a+d*.02+l*.035;r=sm(r,rc(p,t0,t0+l*.028+d*.05-n*.012,.021,.017),.012);return r;}
vec2 map(vec3 p){
 vec2 r=vec2(9.,0.);
 vec3 h=HM*(p-J[2]);float hb=length(h-vec3(0,.05,0))-(NL>.5||KT==3?.76:KT==4||RA>.01?.58:.46);
 if(hb>.12)r=vec2(hb,1.);else{
  float d=el(h-vec3(0,.05,-.015),vec3(.262,.272,.272));d=sm(d,el(h-vec3(0,-.10,.05),vec3(.172,.168,.195)),.12);
  d=sm(d,el(h-vec3(0,-.035,.262),vec3(.024,.04,.034)),.035);
  float e=el(vec3(abs(h.x)-.262,h.y+.02,h.z+.0),vec3(.036,.066,.046));d=sm(d,e,.015);r=u(r,d,1.);
  float t=9.;vec3 h0=h;h-=HL*(.12+1.5*max(h.y,0.)+.9*max(-h.z,0.));if(KT==0){
  // toc
  t=el(h-vec3(0,.095,-.035),vec3(.292,.285,.296));float cut=h.y-.135-.05*smoothstep(.0,.25,abs(h.x))*-1.;cut=max(-(h.y-.14+.42*h.x*h.x*4.*.0),0.);
  float face=max(h.z-(-.02+smoothstep(-.1,.18,h.y)*.06),-(h.y-.15));t=max(t,min(h.z+.05-.0,1.)<0.?-h.y-.2+.2*smoothstep(.0,-.25,h.z)*-1.:.13-h.y);
  // chom toc: mai truoc va dinh dau
  float s=rc(h,vec3(-.16,.27,.16),vec3(-.235,.10,.225),.085,.006);
  s=min(s,rc(h,vec3(-.09,.29,.18),vec3(-.13,.085,.292),.085,.005));
  s=min(s,rc(h,vec3(.0,.3,.18),vec3(-.035,.10,.31),.085,.005));
  s=min(s,rc(h,vec3(.09,.29,.18),vec3(.07,.075,.302),.085,.005));
  s=min(s,rc(h,vec3(.16,.27,.15),vec3(.175,.09,.262),.085,.005));
  s=min(s,rc(h,vec3(.22,.2,.06),vec3(.275,.02,.12),.075,.005));
  s=min(s,rc(h,vec3(-.22,.2,.06),vec3(-.28,.02,.12),.075,.005));
  s=min(s,rc(h,vec3(-.05,.3,.0),vec3(-.16,.445,.05),.1,.005));
  s=min(s,rc(h,vec3(.05,.31,.0),vec3(.03,.48,.03),.1,.005));
  s=min(s,rc(h,vec3(.1,.28,-.02),vec3(.225,.41,.02),.1,.005));
  s=min(s,rc(h,vec3(-.16,.22,-.08),vec3(-.33,.33,-.08),.1,.005));
  s=min(s,rc(h,vec3(.16,.22,-.1),vec3(.345,.27,-.12),.1,.005));
  s=min(s,rc(h,vec3(0.,.2,-.17),vec3(.03,.33,-.37),.12,.005));
  s=min(s,rc(h,vec3(-.1,.05,-.2),vec3(-.15,-.03,-.36),.12,.005));
  s=min(s,rc(h,vec3(.1,.05,-.2),vec3(.17,.0,-.36),.12,.005));
  s=min(s,rc(h,vec3(0.,-.05,-.2),vec3(.0,-.2,-.26),.1,.005));
  t=sm(t,s,.03);}
  else if(KT==1){t=el(h-vec3(0,.075,-.035),vec3(.288,.292,.29));t=max(t,-el(h-vec3(0,-.13,.27),vec3(.222,.33,.24)));t=max(t,-h.y-.17);
   vec3 g=vec3(abs(h.x),h.yz);t=sm(t,rc(g,vec3(.02,.29,.13),vec3(.235,.06,.175),.06,.03),.04);t=sm(t,rc(g,vec3(.235,.06,.185),vec3(.25,-.12,.10),.03,.008),.03);t=sm(t,length((h-vec3(0,-.03,-.32))*vec3(1.,1.1,1.1))-.115,.03);}
  else if(KT==3){t=el(h-vec3(0,.075,-.035),vec3(.290,.294,.292));t=max(t,-el(h-vec3(0,-.15,.28),vec3(.226,.31,.245)));t=max(t,-h.y-.20);t=sm(t,el(h-vec3(0,-.23,-.150),vec3(.258,.42,.135)),.06);vec3 g=vec3(abs(h.x),h.yz);t=sm(t,rc(g,vec3(.232,.12,.13),vec3(.268,-.36,.06),.062,.02),.03);
   float s=rc(h,vec3(-.15,.28,.16),vec3(-.205,.075,.235),.08,.006);s=min(s,rc(h,vec3(-.06,.30,.18),vec3(-.105,.075,.292),.08,.005));s=min(s,rc(h,vec3(.04,.30,.18),vec3(.02,.085,.310),.08,.005));s=min(s,rc(h,vec3(.13,.28,.16),vec3(.145,.07,.275),.08,.006));t=sm(t,s,.03);}
  else if(KT==4){t=el(h-vec3(0,.07,-.03),vec3(.284,.288,.288));t=max(t,-el(h-vec3(0,-.14,.28),vec3(.235,.335,.25)));t=max(t,-h.y-.15);t=sm(t,length((h-vec3(0,.385,-.06))*vec3(1.,.85,1.))-.082,.02);r=u(r,max(abs(h.y-.330)-.020,length(h.xz-vec2(0,-.06))-.088),12.);}
  else if(KT==5){t=el(h-vec3(0,.068,-.028),vec3(.280,.284,.288));t=max(t,-el(h-vec3(0,-.12,.28),vec3(.246,.292,.255)));t=max(t,-h.y-.13);t=sm(t,rc(h,vec3(-.17,.255,.15),vec3(.10,.275,.20),.085,.075),.03);t=sm(t,rc(h,vec3(.08,.285,.19),vec3(.245,.13,.17),.07,.018),.02);}
  else if(KT==6){t=el(h-vec3(0,.05,-.03),vec3(.285,.284,.292));t=max(t,-el(h-vec3(0,-.02,.24),vec3(.25,.34,.24)));t=max(t,max(-h.y-.16,h.y-.085-.25*max(-h.z,0.)));}
  else if(KT==7){t=el(h-vec3(0,.055,-.025),vec3(.272,.274,.274));t=max(t,-el(h-vec3(0,-.12,.275),vec3(.245,.295,.265)));t=max(t,max(-h.y-.13,h.y-.114));
   float s=rc(h,vec3(-.15,.108,.185),vec3(-.175,.046,.232),.034,.006);s=min(s,rc(h,vec3(-.065,.108,.205),vec3(-.085,.052,.254),.036,.006));s=min(s,rc(h,vec3(.035,.108,.208),vec3(.015,.048,.256),.036,.006));s=min(s,rc(h,vec3(.13,.108,.188),vec3(.16,.048,.235),.034,.006));t=sm(t,s,.018);}
  else if(KT==8){
   // two-block / student hairstyle: dinh day, mai che lech nhe, gay om gon
   t=el(h-vec3(0,.085,-.032),vec3(.290,.288,.294));t=max(t,-el(h-vec3(0,-.13,.275),vec3(.232,.305,.252)));t=max(t,-h.y-.14);
   float s=rc(h,vec3(-.16,.27,.16),vec3(-.20,.08,.235),.074,.008);
   s=min(s,rc(h,vec3(-.07,.29,.18),vec3(-.11,.085,.282),.078,.006));
   s=min(s,rc(h,vec3(.02,.29,.18),vec3(.07,.09,.285),.076,.006));
   s=min(s,rc(h,vec3(.12,.27,.16),vec3(.19,.08,.245),.074,.008));
   s=min(s,rc(h,vec3(.22,.16,.04),vec3(.265,.0,.10),.062,.010));
   s=min(s,rc(h,vec3(-.22,.16,.04),vec3(-.265,.0,.10),.062,.010));
   t=sm(t,s,.028);}
  else if(KT==9){
   // bob hair ngang cam uon cup
   t=el(h-vec3(0,.075,-.032),vec3(.292,.294,.295));t=max(t,-el(h-vec3(0,-.14,.28),vec3(.225,.315,.248)));t=max(t,-h.y-.21);
   vec3 g=vec3(abs(h.x),h.yz);
   t=sm(t,rc(g,vec3(.22,.12,.06),vec3(.255,-.15,.08),.075,.045),.035);
   t=sm(t,el(h-vec3(0,-.11,-.15),vec3(.265,.19,.14)),.045);
   float s=rc(h,vec3(-.14,.28,.16),vec3(-.18,.085,.245),.072,.008);s=min(s,rc(h,vec3(0,.29,.18),vec3(-.02,.09,.285),.078,.008));s=min(s,rc(h,vec3(.14,.28,.16),vec3(.18,.085,.245),.072,.008));t=sm(t,s,.028);}
  else if(KT==10){
   // ponytail duoi ngua cao phia sau
   t=el(h-vec3(0,.075,-.032),vec3(.286,.290,.290));t=max(t,-el(h-vec3(0,-.13,.275),vec3(.232,.325,.248)));t=max(t,-h.y-.15);
   float tail=rc(h,vec3(0,.22,-.27),vec3(0,.08,-.44),.075,.055);tail=sm(tail,rc(h,vec3(0,.08,-.44),vec3(0,-.26,-.40),.060,.020),.03);
   t=sm(t,tail,.025);r=u(r,length(h-vec3(0,.22,-.26))-.058,12.);}
  else if(KT==11){
   // curly / wavy toc xoan bong benh
   t=el(h-vec3(0,.095,-.035),vec3(.315,.305,.312));t=max(t,-el(h-vec3(0,-.13,.285),vec3(.230,.305,.252)));t=max(t,-h.y-.15);
   float c1=min(length(h-vec3(-.22,.22,.08))-.11,length(h-vec3(.22,.22,.08))-.11);
   c1=min(c1,min(length(h-vec3(0,.32,.04))-.12,length(h-vec3(-.14,.30,-.08))-.11));
   c1=min(c1,min(length(h-vec3(.14,.30,-.08))-.11,length(h-vec3(0,.20,-.24))-.12));
   t=sm(t,c1,.045);}
  else{t=el(h-vec3(0,.065,-.025),vec3(.276,.279,.286));t=max(t,-el(h-vec3(0,-.12,.27),vec3(.255,.30,.27)));t=max(t,-h.y-.13);}
  if(KV>.5){float bd=max(el(h-vec3(0,.06,-.02),vec3(.300,.314,.310)),abs(h.y-.15-.12*h.z)-.045);if(KT==2){bd=min(bd,rc(h,vec3(.0,.10,-.32),vec3(.10,.01,-.36),.03,.018));bd=min(bd,rc(h,vec3(.0,.10,-.32),vec3(-.08,-.02,-.36),.03,.016));}r=u(r,bd,12.);}
  if(RA>.01){vec3 g=vec3(abs(h.x),h.yz);float b=rc(h,vec3(0,-.225,.205),vec3(0,-.23-RA,.23),.062,.008);b=sm(b,rc(g,vec3(.075,-.195,.215),vec3(.05,-.22-RA*.6,.225),.034,.006),.03);r=u(r,b,5.);}
  h=h0;if(NL>1.5){vec3 g=h-vec3(0,.145,-.03);g.yz=mat2(.985,-.17,.17,.985)*g.yz;float mu=el(g,vec3(.308,.215,.308));mu=max(mu,-g.y-.01);float v=max(el(g-vec3(0,.01,0),vec3(.316,.055,.316)),abs(g.y-.015)-.032);mu=sm(mu,v,.015);vec3 eg=vec3(abs(g.x),g.yz);float tai=rc(eg,vec3(.13,.15,.02),vec3(.23,.35,.03),.062,.012);mu=sm(mu,tai,.025);r=u(r,mu,12.);}
  else if(NL>.5){vec3 g=h-vec3(0,.135,-.03);g.yz=mat2(.985,.17,-.17,.985)*g.yz;float c=cc(g,vec3(0),vec3(0,.36,0),.50,.008);c=max(c,-cc(g-vec3(0,-.035,0),vec3(0,-.02,0),vec3(0,.36,0),.505,.0));r=u(r,c*.8,12.);}
  r=u(r,t,5.);
 }
 vec3 b=TM*(p-J[0]);float bb=length(b-vec3(0,.28,-.05))-.44;
 if(bb>.15)r=u(r,bb,2.);else{
  vec3 q=b*vec3(.80,1.,1.12);float d=rc(q,vec3(0,.1,0),vec3(0,.40,0),.142,.145);
  d=sm(d,rc(b,vec3(-.13,.47,-.005),vec3(.13,.47,-.005),.07,.07),.09);
  float hem=cc(b*vec3(.84,1.,1.1),vec3(0,-.115,0),vec3(0,.2,0),.180,.140)-.008;d=sm(d,hem,.05);if(BL>.01)d=sm(d,el(b-vec3(0,.14,.055),vec3(.19,.20,.155)*(1.+BL)),.08);d*=.86;r=u(r,d,2.);if(AP>.5){float a=max(d-.013,max(max(abs(b.x)-.135-.09*smoothstep(.34,.22,b.y),b.y-.40),.03-b.z));float kz=max(max((TM*(J[10]-J[0])).z,(TM*(J[13]-J[0])).z)-.03,0.)*clamp(-b.y/.29,0.,1.);a=min(a,.85*bx(b-vec3(0,-.17,.165+BL*.12+kz),vec3(.185,.16,.012),.01));r=u(r,a,11.);}
  r=u(r,rc(b,vec3(0,.47,.0),vec3(0,.6,.015),.066,.062),1.);
  float co=abs(length((b-vec3(0,.535,.005)).xz*vec2(1.,1.1))-.085)-.012;co=max(co,abs(b.y-.535-.25*b.z*-1.)-.022);r=u(r,co*.8,8.);
  float bp=BP<.5?9.:bx(b-vec3(0,.27,-.245),vec3(.165,.22,.095),.06);if(BP>.5)bp=min(bp,bx(b-vec3(0,.18,-.35),vec3(.115,.09,.04),.03));r=u(r,bp,6.);
 }
 float ba=min(length(p-J[4]),length(p-J[7]))-.42;if(HC>3.5)ba=min(ba,length(p-BW-vec3(0,.05,0))-.24);if(ba>.10){if(ba<r.x)r=vec2(ba,1.);}else{
 // tay ao, tay
 vec3 eT=mix(J[3],J[4],.78),eP=mix(J[6],J[7],.78);
 float sl=min(cc(p,J[3],eT,.074,.094),cc(p,J[6],eP,.074,.094))-.01;sl=min(sl,min(length(p-J[3])-.088,length(p-J[6])-.088));r.x=r.x;
 if(TD>.5){sl=min(min(cc(p,J[3],J[4],.078,.070),cc(p,J[4],mix(J[4],J[5],.93),.070,.080)),min(cc(p,J[6],J[7],.078,.070),cc(p,J[7],mix(J[7],J[8],.93),.070,.080)))-.008;sl=min(sl,min(min(length(p-J[3])-.088,length(p-J[6])-.088),min(length(p-J[4])-.079,length(p-J[7])-.079)));}
 if(r.y==2.)r.x=sm(r.x,sl,.006+.05*smoothstep(.30,.43,b.y));else r=u(r,sl,2.);
 float ar=min(rc(p,J[3],J[4],.055,.052),rc(p,J[4],J[5],.054,.040));ar=min(ar,min(rc(p,J[6],J[7],.055,.052),rc(p,J[7],J[8],.054,.040)));
 vec3 dT=normalize(J[5]-J[4]),dP=normalize(J[8]-J[7]);
 ar=min(ar,min(tay(p,J[5],dT,-1.),tay(p,J[8],dP,1.)));
 r=u(r,ar,1.);
 float ps=HC<.5?9.:bx(YAW*vec3(0)+TM*(p-(J[8]+dP*.10))-vec3(-.01,.05,.03),vec3(.075,.10,.014),.008);if(HC>4.5){vec3 e=J[8]+dP*.06;r=u(r,rc(p,e+vec3(0,.10,-.03),e+vec3(.0,-.22,.05),.011,.011),10.);}else if(HC>3.5){vec3 q=p-BW-vec3(0,.065,0);float w=length(q-vec3(0,.095,0))-.165;w=max(w,q.y-.075);w=max(w,-(length(q-vec3(0,.10,0))-.150));w=min(w,cc(q,vec3(0,-.085,0),vec3(0,-.05,0),.07,.075));r=u(r,w,13.);float c=max(length(q-vec3(0,.095,0))-.153,q.y-.045);c=min(c,el(q-vec3(.03,.05,-.02),vec3(.055,.018,.04)));r=u(r,c,10.);}else if(HC<1.5)r=u(r,ps,9.);else{vec3 q=TM*(p-(J[8]+dP*.085));q=HC<2.5?q-vec3(-.028,.035,.0):q-vec3(0,.045,.02);if(HC<2.5){q.yz=mat2(.94,.34,-.34,.94)*q.yz;}else q.yz=mat2(.8,.6,-.6,.8)*q.yz;r=u(r,bx(q,HC<2.5?vec3(.014,.125,.062):vec3(.062,.012,.125),.01),10.);}
 }
 float bq=p.y-J[0].y-.16;if(bq>.10){if(bq<r.x)r=vec2(bq,3.);}else{
 // quan
 float lg=min(cc(p,J[9],J[10],.092,.09),cc(p,J[10],mix(J[10],J[11],.93),.092,.088))-.008;lg=min(lg,min(cc(p,J[12],J[13],.092,.09),cc(p,J[13],mix(J[13],J[14],.93),.092,.088))-.008);
 lg=min(lg,min(length(p-J[10])-.099,length(p-J[13])-.099));
 if(VY>.01)lg=max(lg,p.y-VY-.02);else lg=sm(lg,el(b-vec3(0,-.02,0),vec3(.15,.10,.115)),.05);r=u(r,lg,3.);
 r=u(r,min(rc(p,J[10],J[11],.05,.045),rc(p,J[13],J[14],.05,.045)),7.);
 r=u(r,min(shoe(p,J[11],J[15]),shoe(p,J[14],J[16])),4.);r=u(r,min(sole(p,J[11],J[15]),sole(p,J[14],J[16])),7.);
 if(VY>.01){vec3 m=mix(J[11],J[14],.5);float w=.232+.40*abs(J[11].z-J[14].z)+.45*max(abs(J[11].x-J[14].x)-.21,0.);r=u(r,.82*(cc(p,J[0]+vec3(0,.05,-.005),vec3(mix(J[0].x,m.x,.8),VY,mix(J[0].z,m.z,.8)),.196,w)-.01),2.);}
 if(GH>.5){vec3 q=p-vec3(J[0].x,0.,J[0].z-.02);float g=max(length(q.xz)-.19,abs(q.y-.27)-.035)-.01;g=min(g,max(length(q.xz)-.055,abs(q.y-.12)-.12));g=min(g,max(length(q.xz)-.15,abs(q.y-.012)-.012));r=u(r,g,10.);}
 }
 return r;}
vec3 nor(vec3 p,float E){vec2 e=vec2(E,-E);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
void main(){vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
#ifdef PRE
 f=vec2(gl_FragCoord.x*8.,R.y-gl_FragCoord.y*8.);
#endif
 vec3 rd=normalize(vec3((f.x-R.x*.5)/F,-(f.y-HOR)/F,1.));vec3 ro=YAW*(CAM-VT)/SC;rd=YAW*(transpose(CM)*rd);
 vec3 c=mix(J[0],J[2],.35);float B=dot(ro-c,rd),D=B*B-dot(ro-c,ro-c)+1.35*1.35;
#ifdef PRE
 // lượt dò thô: mỗi ô 8x8 điểm chỉ đi một tia mập, để lượt sau khỏi đi lại từ đầu
 oC=vec4(-1.);oN=vec4(0);float cr=6.2/F;D+=.15;if(D<0.)return;float t=max(.05,-B-sqrt(D)),t1=-B+sqrt(D);
 for(int i=0;i<36;i++){float d=map(ro+rd*t).x*.96,k=t*cr;if(d<k){oC=vec4(max((t-k)*.996-.004,.05));return;}t+=max(d-k*.7,k*.3);if(t>t1)return;}oC=vec4(t);}
#else
 oC=vec4(0);oN=vec4(0,0,0,9.);float t=texelFetch(PR,ivec2(gl_FragCoord.xy)/8,0).r;if(t<0.||D<0.)discard;
 float envD=CO>.5?(SD>.5?texelFetch(RN,ivec2(gl_FragCoord.xy),0).r:texelFetch(RN,ivec2(gl_FragCoord.xy),0).w):99.;
 if(CO>.5&&envD<t*SC-.015)discard;
 float t1=-B+sqrt(D);vec2 h=vec2(1,0);float eps=.0014*length(ro-c)*.6;int maxSt=LOD<.5?44:(LOD<1.5?32:22);int i=0;for(;i<44;i++){if(i>=maxSt)break;h=map(ro+rd*t);if(h.x<eps||t>t1)break;t+=h.x*.96;if(CO>.5&&t*SC>envD+.018){t=t1+1.;break;}}
 if(t>t1||h.x>.02)discard;
 if(CO>.5&&envD<t*SC-.005)discard;
 vec3 p=ro+rd*t,n=nor(p,h.y>4.5&&h.y<5.5?.006:.0014);float m=h.y;vec3 l=normalize(YAW*L);
 vec3 a=vec3(1);vec3 sh;
 int mi=int(m+.5);a=PA[mi];sh=PS[mi];
 a*=MS;sh*=MB;float nl=dot(n,l);
 vec3 hp=HM*(p-J[2]);
 // bong do tren nguoi (tat self-shadow loang lo tren khuon mat va than ao)
 bool laMat=m<1.5&&length(hp)<.42;
 bool tatBong=laMat||(m>1.5&&m<2.5&&(TM*(p-J[0])).y<.40);
 float so=1.;float s=.03;int shSt=LOD<.5?7:(LOD<1.5?4:0);if(nl>.02&&!tatBong&&shSt>0)for(int k=0;k<7;k++){if(k>=shSt)break;float d=map(p+n*.012+l*s).x;so=min(so,9.*d/s);if(d<.002)break;s+=clamp(d,.025,.10);if(s>.9)break;}
 float w=min(fwidth(nl),.05)+.012;float li=smoothstep(.10-w,.10+w,nl)*(tatBong?1.:(m>4.5&&m<5.5?mix(.55,1.,smoothstep(.25,.45,so)):smoothstep(.25,.45,so)));
 vec4 ink=vec4(0);
 if(m<1.5&&length(hp)<.42&&hp.z>.02){vec2 uv=vec2(hp.x/.53+.5,.5-(hp.y+.022)/.53);ink=texture(FACE,uv);li=max(li*.999,smoothstep(.2,.24,ink.a)*.0);}
 vec3 bp=TM*(p-J[0]);if(m>1.5&&m<2.5){vec2 uv=vec2(bp.x/.7*.5+.25+(n.z<0.?.5:0.),1.-(bp.y+.1)/.72);if(abs(bp.x)<.21)ink=texture(SHIRT,uv);}
 vec3 col=mix(sh,a,li);
 if(m<1.5)col=mix(col,vec3(1.,.90,.76)*MS,smoothstep(.80-w,.80+w,nl)*li*.55);
 if(m>12.5){vec3 q=p-BW-vec3(0,.065,0);float k=step(abs(q.y-.035),.012)*step(.14,length(q.xz));ink=vec4(vec3(.82,.16,.14)*k,k);}
 if(m>9.5&&m<10.5&&HC>3.5&&HC<4.5){vec3 q=p-BW+vec3(0,0,.075);float k=sin(q.x*150.+sin(q.z*60.)*2.)*.5+.5;a=mix(vec3(.93,.55,.16),vec3(1.,.86,.50),step(.45,k));if(length(q.xz-vec2(.03,.055))<.05)a=vec3(.50,.22,.14);if(length(q.xz-vec2(-.055,.07))<.028)a=vec3(.36,.66,.25);col=a*mix(MB*.8,MS,li);}
 if(m>11.5&&m<12.5&&NL>.5&&NL<1.5){float k=fract(length(hp.xz)*24.);col*=1.-.22*step(.72,k);col*=.94+.1*step(.5,fract(atan(hp.x,hp.z)*13.));}
 if(m>11.5&&m<12.5&&NL>1.5){vec3 g=hp-vec3(0,.145,-.03);g.yz=mat2(.985,-.17,.17,.985)*g.yz;if(g.z>.02&&g.y>.18&&abs(g.x)>.12&&abs(g.x)<.24){col=mix(col,vec3(1.,.78,.68)*mix(MB,MS,li),.75);}if(g.y<.05){col*=1.-.08*step(.5,fract(atan(g.x,g.z)*16.));}}
 if(m>4.5&&m<5.5&&KT!=2){float g=dot(normalize(l-rd),n);float st=sin(atan(hp.x,hp.z+.2)*46.)*.5+.5;col=mix(col,vec3(.50,.36,.38)*MS,smoothstep(.35,.65,1.-abs(hp.y-.235-.03*st)/.05-.25+.0*g)*smoothstep(.1,.5,st)*li*.9);}
 if(m>5.5&&m<6.5){float z=smoothstep(.006,.003,abs(bp.y-.36))*step(n.z,-.1);col=mix(col,vec3(.12,.06,.06),z);}
 if(m>8.5){vec2 q=(TM*(p-(J[8]+dPv())))\u002exy;}
 if(m>8.5&&m<9.5){vec3 q=TM*(p-(J[8]+normalize(J[8]-J[7])*.10))-vec3(-.01,.05,.03);float k=abs(length(q.xy-vec2(0,-.005))-.026)-.006;k=min(k,max(abs(q.y-.058)-.006,abs(q.x)-.045));k=min(k,max(abs(q.y+.06)-.005,abs(q.x)-.03));ink=vec4(vec3(1.,.82,.35),1.)*smoothstep(.003,-.001,k);}
 // vien sang nguoc troi chieu
 float rim=1.-max(0.,dot(n,-rd));float side=dot(n,normalize(YAW*RD));col=mix(col,RIM,smoothstep(.62,.68,rim)*smoothstep(.35,.45,side)*.85);
 col=mix(col,ink.rgb/max(ink.a,.001)*mix(vec3(.74,.70,.86)*mix(MB,vec3(1),.35),mix(MS,vec3(1),.4),li),ink.a);
 oC=vec4(col,1.);oN=vec4(n*.5+.5,t*SC+m*20.);}
#endif`.replace(/ if\(m<1\.5&&length\(hp\)<\.42\)\{vec3 fn[^\n]*\n/,'').replace(/ if\(m>8\.5\)\{vec2 q[^\n]*\n/,'');
const FS2=`#version 300 es
precision highp float;uniform sampler2D C,N,PR,RN;uniform vec2 R;uniform float W,SIL,AA,CO,SD,LOD;out vec4 o;
void main(){vec2 p=gl_FragCoord.xy;ivec2 g=ivec2(p)/8;if(texelFetch(PR,g,0).r<0.&&texelFetch(PR,g+ivec2(1,0),0).r<0.&&texelFetch(PR,g-ivec2(1,0),0).r<0.&&texelFetch(PR,g+ivec2(0,1),0).r<0.&&texelFetch(PR,g-ivec2(0,1),0).r<0.)discard;vec4 c=texelFetch(C,ivec2(p),0),n=texelFetch(N,ivec2(p),0);float e=0.,outl=0.,minZ=99.;
 int maxR=LOD<.5?2:1;
 for(int r=1;r<=2;r++){if(r>maxR)break;for(int i=0;i<8;i++){float a=float(i)*.7854+float(r)*.39,rr=W*(r==1?.45:.92);vec2 q=p+vec2(cos(a),sin(a))*rr;vec4 m=texture(N,q/R);float ca=texture(C,q/R).a;outl+=ca;if(ca>.5)minZ=min(minZ,mod(m.w,20.));
  if(c.a>.5&&ca>.5){float ma=floor(m.w/20.),mb=floor(n.w/20.);float dm=step(.5,abs(ma-mb)),dz=step(.075,mod(m.w,20.)-mod(n.w,20.));vec3 a1=m.xyz*2.-1.,b1=n.xyz*2.-1.;float dn=step(dot(a1,b1),.35);if(mb>8.5)dm*=1.,dz=0.,dn=0.;e+=max(max(dm,dz),dn*.8);}}}
 float scaleE=LOD<.5?1.25:2.2;
 e=smoothstep(2.4,8.,e*scaleE);float O=smoothstep(.6,5.,outl*scaleE);float envD=SD>.5?texelFetch(RN,ivec2(p),0).r:texelFetch(RN,ivec2(p),0).w;if(CO>.5&&c.a<.5&&minZ<90.&&envD<minZ-.015)O=0.;vec3 ink=vec3(.075,.045,.085);
 vec3 baseRgb=c.rgb;
 if(AA>.5&&c.a>.5){vec4 cL=texture(C,(p+vec2(-.75,0.))/R),cR=texture(C,(p+vec2(.75,0.))/R),cU=texture(C,(p+vec2(0.,.75))/R),cD=texture(C,(p+vec2(0.,-.75))/R);float sw=1.+cL.a+cR.a+cU.a+cD.a;vec3 avg=(baseRgb+cL.rgb*cL.a+cR.rgb*cR.a+cU.rgb*cU.a+cD.rgb*cD.a)/max(1.,sw);baseRgb=mix(baseRgb,avg,clamp(e*.55+.12,0.,.6));}
 vec3 col=mix(ink,baseRgb,c.a*(1.-e));float A=max(c.a,O);
 if(SIL>.5){float k=c.a*(1.-e*.9);col=mix(vec3(.05,.0,.02),vec3(1.,.985,.95),k);}
 o=vec4(col*A,A);}`;
const FS_DINIT=`#version 300 es
precision highp float;uniform sampler2D RN;uniform float HAS;out vec4 o;
void main(){float d=HAS>.5?texelFetch(RN,ivec2(gl_FragCoord.xy),0).w:60.;o=vec4(d,0.,0.,1.);}`;
const FS_DMERGE=`#version 300 es
precision highp float;uniform sampler2D PREV,C,N;uniform float ENC;out vec4 o;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float d0=texelFetch(PREV,p,0).r;float a=texelFetch(C,p,0).a;float raw=texelFetch(N,p,0).w;float d1=ENC>.5?mod(raw,20.):raw;o=vec4((a>.5&&d1<d0)?d1:d0,0.,0.,1.);}`;
// BẢNG VAI: thêm người mới chỉ cần thêm một dòng. Mỗi màu: [chỗ sáng, chỗ tối]
const VAI={
 nam:{toc:0,da:['#fac299','#b87075'],ao:['#f5f2e6','#9499cc'],quan:['#33549e','#1a245c'],giay:['#ed4033','#851a38'],toc_:['#281d24','#110d18'],co:['#296bdb','#1a3385']},
 me:{toc:1,taydai:1,non:1,da:['#efb489','#a9656a'],ao:['#9a4f9e','#4f2a6e'],quan:['#2c2a3c','#14121f'],giay:['#d98a4a','#7a4030'],toc_:['#2f262b','#15101a'],co:['#7d3d84','#43225c'],khan:['#f3dda0','#b08a6a']},
 chu_quan:{toc:2,bung:.16,tapde:1,da:['#eeb088','#aa6266'],ao:['#eef0ee','#9096c0'],quan:['#4a4a5c','#23233a'],giay:['#3a3a48','#1a1a28'],toc_:['#3a3338','#1a161f'],co:['#d8dcdc','#8a90b8'],khan:['#d63a30','#7d1a38'],tap:['#c23a34','#6e1a3a']}};
VAI.nam_lam={...VAI.nam,tapde:1,tap:['#2f5f7a','#1a2a52']}; // chàng trai lúc làm thêm, đeo tạp dề
const _h=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function mauVai(k,hc,tat){const L=[k.da,k.da,k.ao,k.quan,tat?['#f2f2f2','#9999c7']:k.giay,k.toc_,['#ff9e1a','#b84d2e'],['#f7f7f7','#9e9ecc'],k.co,['#0d6b45','#083838'],['#333645','#171729'],k.tap||k.da,k.khan||k.da,['#fbf6ec','#a09ac6']];return[L.flatMap(q=>_h(q[0])),L.flatMap(q=>_h(q[1]))];}
class Nguoi3D{
 constructor(w,h,scale){this.baseW=w;this.baseH=h;const cfgScale=(typeof RENDER_CFG!=='undefined'&&RENDER_CFG.supersample_scale)?RENDER_CFG.supersample_scale:1;this.scale=Math.max(1,Math.min(2,Number(scale||cfgScale)||1));const sw=Math.round(w*this.scale),sh=Math.round(h*this.scale);const c=this.c=document.createElement('canvas');c.width=sw;c.height=sh;const g=this.g=c.getContext('webgl2',{premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:true});g.getExtension('EXT_color_buffer_float');g.getExtension('EXT_color_buffer_half_float');
  const mk=(v,f)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));g.attachShader(p,x);}g.bindAttribLocation(p,0,'a');g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p;};
  this.p1=mk(VS,FS1);this.p0=mk(VS,FS1.replace('#version 300 es','#version 300 es\n#define PRE'));this.p2=mk(VS,FS2);this.pDepthInit=mk(VS,FS_DINIT);this.pDepthMerge=mk(VS,FS_DMERGE);this._uMap=new WeakMap();this._lastShirtCv=null;this._depthIdx=0;this._sharedDepthActive=false;const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  this.tx=(i,f,ty,tw,th)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,i,tw||this.c.width,th||this.c.height,0,f,ty,null);for(const k of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.NEAREST);for(const k of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);return t;};
  this.mk=mk;this.fbP=g.createFramebuffer();this.fb=g.createFramebuffer();this.fbDepthA=g.createFramebuffer();this.fbDepthB=g.createFramebuffer();this.tF=g.createTexture();this.tS=g.createTexture();this._taoTarget(sw,sh);}
 _loc(prog,name){let m=this._uMap.get(prog);if(!m){m=Object.create(null);this._uMap.set(prog,m);}if(!(name in m))m[name]=this.g.getUniformLocation(prog,name);return m[name];}
 _taoTarget(sw,sh){const g=this.g;for(const t of[this.tC,this.tN,this.tP,this.tN0,this.tDepthA,this.tDepthB])if(t)g.deleteTexture(t);this.c.width=sw;this.c.height=sh;this.tC=this.tx(g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,sw,sh);this.tN=this.tx(g.RGBA16F,g.RGBA,g.HALF_FLOAT,sw,sh);this.tP=this.tx(g.R16F,g.RED,g.HALF_FLOAT,sw,sh);this.tN0=this.tx(g.RGBA16F,g.RGBA,g.HALF_FLOAT,sw,sh);this.tDepthA=this.tx(g.R16F,g.RED,g.HALF_FLOAT,sw,sh);this.tDepthB=this.tx(g.R16F,g.RED,g.HALF_FLOAT,sw,sh);g.bindFramebuffer(g.FRAMEBUFFER,this.fbP);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.tP,0);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.tC,0);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT1,g.TEXTURE_2D,this.tN,0);g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1]);g.bindFramebuffer(g.FRAMEBUFFER,this.fbDepthA);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.tDepthA,0);g.bindFramebuffer(g.FRAMEBUFFER,this.fbDepthB);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.tDepthB,0);}
 sharedDepthTex(){return this._depthIdx===0?this.tDepthA:this.tDepthB;}
 beginSharedDepth(envDepthTex){const g=this.g,w=this.c.width,h=this.c.height;this._depthIdx=0;this._sharedDepthActive=true;g.useProgram(this.pDepthInit);g.bindFramebuffer(g.FRAMEBUFFER,this.fbDepthA);g.viewport(0,0,w,h);g.disable(g.SCISSOR_TEST);g.disable(g.DEPTH_TEST);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,envDepthTex||this.tN0);g.uniform1i(this._loc(this.pDepthInit,'RN'),0);g.uniform1f(this._loc(this.pDepthInit,'HAS'),envDepthTex?1:0);g.drawArrays(g.TRIANGLES,0,3);}
 mergeSharedDepth(colorTex,normalDepthTex,isSdfEncoded=true){if(!this._sharedDepthActive)return;const g=this.g,w=this.c.width,h=this.c.height,srcTex=this._depthIdx===0?this.tDepthA:this.tDepthB,dstFb=this._depthIdx===0?this.fbDepthB:this.fbDepthA;g.useProgram(this.pDepthMerge);g.bindFramebuffer(g.FRAMEBUFFER,dstFb);g.viewport(0,0,w,h);g.disable(g.SCISSOR_TEST);g.disable(g.DEPTH_TEST);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,srcTex);g.uniform1i(this._loc(this.pDepthMerge,'PREV'),0);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,colorTex);g.uniform1i(this._loc(this.pDepthMerge,'C'),1);g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,normalDepthTex);g.uniform1i(this._loc(this.pDepthMerge,'N'),2);g.uniform1f(this._loc(this.pDepthMerge,'ENC'),isSdfEncoded?1:0);g.drawArrays(g.TRIANGLES,0,3);this._depthIdx^=1;}
 endSharedDepth(){this._sharedDepthActive=false;}
 datTiLe(scale){const s=Math.max(1,Math.min(2,Number(scale)||1));if(Math.abs(s-this.scale)<1e-3)return;this.scale=s;this._taoTarget(Math.round(this.baseW*s),Math.round(this.baseH*s));}
 anh(t,cv){if(t===this.tS&&this._lastShirtCv===cv)return;if(t===this.tS)this._lastShirtCv=cv;const g=this.g;g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,cv);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);}
 // cam {x,y,z,f,hor}; d: dáng từ dang(); box [x,y,w,h] vùng cần vẽ
 ve(cam,d,face,o={}){const g=this.g,w=this.c.width,h=this.c.height,ss=this.scale||1,cf=cam.f*ss,chor=cam.hor*ss;this.anh(this.tF,face);
  const cm=(cam&&cam.CM&&cam.CM.length===9)?cam.CM:((typeof StageEngine!=='undefined'&&StageEngine.getCameraCM)?StageEngine.getCameraCM(cam):[1,0,0,0,1,0,0,0,1]);
  let b=[1e9,1e9,-1e9,-1e9],anyFront=false,anyBehind=false;const y=d.yaw,cy=Math.cos(y),sy=Math.sin(y);d.J.slice(0,15).forEach((j,i)=>{const q=d.sc||1,dx=(j[0]*cy+j[2]*sy)*q+d.vt[0]-cam.x,dy=j[1]*q+d.vt[1]-cam.y,dz=(-j[0]*sy+j[2]*cy)*q+d.vt[2]-cam.z,X=cm[0]*dx+cm[3]*dy+cm[6]*dz,Y=cm[1]*dx+cm[4]*dy+cm[7]*dz,Z=cm[2]*dx+cm[5]*dy+cm[8]*dz;if(Z<=.05){anyBehind=true;return;}anyFront=true;const s=cf/Math.max(.2,Z),r=(i===2?.70:i<2?.46:.34)*s*q,px=w/2+X*s,py=chor-Y*s;b=[Math.min(b[0],px-r),Math.min(b[1],py-r),Math.max(b[2],px+r),Math.max(b[3],py+r)];});
  if(!anyFront){g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);g.disable(g.SCISSOR_TEST);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);return this.c;}
  if(anyBehind){b=[0,0,w,h];}
  const x0=Math.max(0,Math.floor(b[0])),y0=Math.max(0,Math.floor(b[1])),x1=Math.min(w,Math.ceil(b[2])),y1=Math.min(h,Math.ceil(b[3]));
  // Deterministic Distance LOD: close-up/medium (<=4.2m) luôn LOD 0 giữ nguyên chi tiết mặt/tóc/áo
  const actorDist=Math.hypot(d.vt[0]-cam.x,(d.vt[1]+1.1)-cam.y,d.vt[2]-cam.z);
  const lod=o.lod!==undefined?o.lod:(actorDist>6.8?2:(actorDist>4.2?1:0));
  const useSD=o.sharedDepth?1:0;
  this._lastSdfStats={maxRaySteps:lod<0.5?44:(lod<1.5?32:22),shadowSteps:lod<0.5?7:(lod<1.5?4:0),outlineSamples:lod<0.5?16:8,lod,sharedDepthEnabled:!!useSD};
  const gui=P=>{const U=n=>this._loc(P,n);g.useProgram(P);g.uniform3fv(U('BW'),d.bat);g.uniform3fv(U('HL'),d.toc);g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,P===this.p0?this.tN0:this.tP);g.uniform1i(U('PR'),3);
  
  g.uniform2f(U('R'),w,h);g.uniform1f(U('F'),cf);g.uniform1f(U('HOR'),chor);g.uniform3f(U('CAM'),cam.x,cam.y,cam.z);g.uniform3fv(U('VT'),d.vt);g.uniform3fv(U('L'),o.L||[-.55,.62,-.56]);
  g.uniformMatrix3fv(U('YAW'),false,d.YAW);g.uniformMatrix3fv(U('TM'),false,d.TM);g.uniformMatrix3fv(U('HM'),false,d.HM);g.uniformMatrix3fv(U('CM'),false,cm);g.uniform3fv(U('J'),d.J.flat());
  g.uniform1f(U('HC'),+d.hc||0);g.uniform1f(U('BP'),o.khongBaLo?0:1);g.uniform3fv(U('MS'),o.MS||[1,1,1]);g.uniform3fv(U('MB'),o.MB||[1,1,1]);g.uniform3fv(U('RIM'),o.RIM||[1,.72,.52]);g.uniform3fv(U('RD'),o.RD||[.85,.35,.45]);g.uniform1f(U('CO'),o.phong?1:0);g.uniform1f(U('SD'),useSD);g.uniform1f(U('LOD'),lod);{const k=o.vai||VAI.nam;g.uniform1f(U('SC'),d.sc||1);g.uniform1f(U('BL'),k.bung||0);g.uniform1f(U('AP'),k.tapde?1:0);g.uniform1f(U('NL'),Number(o.non??k.non)||0);g.uniform1f(U('TD'),k.taydai?1:0);g.uniform1i(U('KT'),k.toc);g.uniform1f(U('VY'),d.gh?0:(k.vay||0));g.uniform1f(U('GH'),d.gh?1:0);g.uniform1f(U('RA'),k.rau||0);g.uniform1f(U('KV'),k.bang||k.toc===2?1:0);const M=mauVai(k,+d.hc||0,o.tat);g.uniform3fv(U('PA'),M[0]);g.uniform3fv(U('PS'),M[1]);}g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,o.phong||this.tN0);g.uniform1i(U('RN'),2);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.tF);g.uniform1i(U('FACE'),0);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.tS);g.uniform1i(U('SHIRT'),1);
  };
  gui(this.p0);g.bindFramebuffer(g.FRAMEBUFFER,this.fbP);g.viewport(0,0,Math.ceil(w/8),Math.ceil(h/8));g.disable(g.SCISSOR_TEST);g.clearBufferfv(g.COLOR,0,[-1,0,0,0]);const X0=Math.floor(x0/8),Y0=Math.floor((h-y1)/8);g.enable(g.SCISSOR_TEST);g.scissor(X0,Y0,Math.max(0,Math.ceil(x1/8)-X0),Math.max(0,Math.ceil((h-y0)/8)-Y0));g.drawArrays(g.TRIANGLES,0,3);
  gui(this.p1);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,w,h);g.disable(g.SCISSOR_TEST);g.clearBufferfv(g.COLOR,0,[0,0,0,0]);g.clearBufferfv(g.COLOR,1,[.5,.5,.5,9]);g.enable(g.SCISSOR_TEST);g.scissor(x0,h-y1,Math.max(0,x1-x0),Math.max(0,y1-y0));g.drawArrays(g.TRIANGLES,0,3);
  g.useProgram(this.p2);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);g.disable(g.SCISSOR_TEST);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.SCISSOR_TEST);const V=n=>this._loc(this.p2,n);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.tC);g.uniform1i(V('C'),0);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.tN);g.uniform1i(V('N'),1);g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,this.tP);g.uniform1i(V('PR'),2);g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,o.phong||this.tN0);g.uniform1i(V('RN'),3);g.uniform2f(V('R'),w,h);g.uniform1f(V('W'),(o.vien||5)*ss);g.uniform1f(V('SIL'),o.bong?1:0);g.uniform1f(V('AA'),(typeof RENDER_CFG!=='undefined'&&RENDER_CFG.fxaa)?1:0);g.uniform1f(V('CO'),o.phong?1:0);g.uniform1f(V('SD'),useSD);g.uniform1f(V('LOD'),lod);g.drawArrays(g.TRIANGLES,0,3);return this.c;}
}
// ma trận (cột trước, như GLSL) đổi từ thế giới vào khung xương
const nh=(A,B)=>{const r=Array(9).fill(0);for(let c=0;c<3;c++)for(let i=0;i<3;i++)for(let k=0;k<3;k++)r[c*3+i]+=A[k*3+i]*B[c*3+k];return r;},cv=A=>[A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]],nv=(A,v)=>[0,1,2].map(i=>A[i]*v[0]+A[3+i]*v[1]+A[6+i]*v[2]);
const qx=a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,c,s,0,-s,c];},qy=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0,1,0,s,0,c];},qz=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,s,0,-s,c,0,0,0,1];};
const cong=(a,b)=>a.map((x,i)=>x+b[i]);
// p: yaw, x,y,z ; hong(y) ; than[cúi,xoay,nghiêng] ; dau[gật,quay,nghiêng] ; tayT/P [nâng trước, dang, gập, xoay vào] ; chanT/P [đưa trước, dang, gập gối, mũi chân]
// p thêm: hx,hz (dồn hông), khung[xoay,nghiêng] (xương chậu), vaiT/vaiP [nhô lên, đưa ra trước], botT/botP [x,y,z,gập bàn chân] (chân bám điểm), toc[x,z], bat (vị trí bát, toạ độ thế giới)
// ikT/ikP: [x,y,z, hướng khuỷu x,y,z] tính từ hông theo thân; thêm phần tử thứ 7 = 1 thì x,y,z là toạ độ thế giới
// Kiểm tra tầm với IK 2 khớp (Workstream B4)
function kiemTraTamVoi(V,T,a=.25,b=.225){
 const D=T.map((x,k)=>x-V[k]),d=Math.hypot(...D)||1e-6,maxR=a+b,safeR=maxR*.96;
 if(d<=safeR)return{reachable:true,dist:d,maxReach:maxR,clampedTarget:T};
 const U=D.map(x=>x/d);
 return{reachable:false,dist:d,maxReach:maxR,clampedTarget:V.map((x,k)=>x+U[k]*safeR)};
}
function dang(p){const hip=[p.hx||0,p.hong??.70,p.hz||0],sc=p.sc||1,vt=[p.x||0,p.y||0,p.z||0],cy=Math.cos(p.yaw),sy=Math.sin(p.yaw),vao=v=>{const X=(v[0]-vt[0])/sc,Y=(v[1]-vt[1])/sc,Z=(v[2]-vt[2])/sc;return[X*cy-Z*sy,Y,X*sy+Z*cy];};
 const Rb=nh(qy(p.than[1]),nh(qz(p.than[2]),qx(p.than[0]))),J=Array(17);J[0]=hip;J[1]=cong(hip,nv(Rb,[0,.36,0]));
 const hR=nh(Rb,nh(qy(p.dau[1]),nh(qx(p.dau[0]),qz(p.dau[2]))));const co_=cong(hip,nv(Rb,[0,.56,.0]));J[2]=cong(co_,nv(hR,[0,.30,.02]));
 const hai=(V,T,P,a,b)=>{const D=T.map((x,k)=>x-V[k]),d=Math.hypot(...D)||1e-6,L=a+b,m=L*.93,dd=d<m?d:m+(L-m-.001)*(1-Math.exp(-(d-m)/(L-m))),U=D.map(x=>x/d),h=(a*a-b*b+dd*dd)/(2*dd),r=Math.sqrt(Math.max(0,a*a-h*h)),k=P[0]*U[0]+P[1]*U[1]+P[2]*U[2];let Q=P.map((x,j)=>x-U[j]*k),q=Math.hypot(...Q);if(q<1e-4){const fb=Math.abs(U[1])<.9?[0,1,0]:[1,0,0];const k2=fb[0]*U[0]+fb[1]*U[1]+fb[2]*U[2];Q=fb.map((x,j)=>x-U[j]*k2);q=Math.hypot(...Q)||1;}return[V.map((x,j)=>x+U[j]*h+Q[j]/q*r),V.map((x,j)=>x+U[j]*dd)];};
 const ikDiag={};
 const tay=(s,a,q,vv,i)=>{let v=cong(hip,nv(Rb,[.205*s,.455+(vv?vv[0]:0),(vv?vv[1]:0)]));if(q){const T=q[6]?vao(q.slice(0,3)):cong(hip,nv(Rb,q.slice(0,3))),chk=kiemTraTamVoi(v,T,.25,.225);ikDiag[s<0?'left':'right']={reachable:chk.reachable,dist:Number(chk.dist.toFixed(3)),maxReach:chk.maxReach};const D=T.map((x,k)=>x-v[k]),d=Math.hypot(...D)||1e-6,e=.045*mem((d-.30)/.25);v=v.map((x,k)=>x+D[k]/d*e);[J[i+1],J[i+2]]=hai(v,T,nv(Rb,q.slice(3,6)),.25,.225);}else{const Q=nh(Rb,nh(qz(s*a[1]),nh(qx(-a[0]),qy(s*(a[3]||0)))));J[i+1]=cong(v,nv(Q,[0,-.25,0]));J[i+2]=cong(J[i+1],nv(nh(Q,qx(-a[2])),[0,-.225,0]));}J[i]=v;};tay(-1,p.tayT||[0,.1,.2],p.ikT,p.vaiT,3);tay(1,p.tayP||[0,.1,.2],p.ikP,p.vaiP,6);
 const K=nh(qy(p.khung?p.khung[0]:0),qz(p.khung?p.khung[1]:0));
 const chan=(s,a,b,i,f)=>{const v=cong(hip,nv(K,[.088*s,-.03,0]));J[i]=v;if(b){[J[i+1],J[i+2]]=hai(v,b.slice(0,3),[s*.12,0,1],.30,.28);J[f]=nv(nh(qy(s*.13),qx(b[3]||0)),[0,0,1]);}else{const Q=nh(qz(s*a[1]),qx(-a[0]));J[i+1]=cong(v,nv(Q,[0,-.30,0]));const Q2=nh(Q,qx(a[2]));J[i+2]=cong(J[i+1],nv(Q2,[0,-.28,0]));J[f]=nv(nh(Q2,nh(qy(s*.15),qx(a[3]||0))),[0,0,1]);}};chan(-1,p.chanT||[0,.03,0],p.botT,9,15);chan(1,p.chanP||[0,.03,0],p.botP,12,16);
 const t=p.toc||[0,0];return{gh:p.gh,sc,hc:p.hc,J,yaw:p.yaw,vt,toc:[t[0],0,t[1]],bat:p.bat?vao(p.bat):J[5].map((x,k)=>(x+J[8][k])/2+(k===2?.075:0)),YAW:cv(qy(p.yaw)),TM:cv(Rb),HM:cv(hR),_ikDiag:ikDiag};}
