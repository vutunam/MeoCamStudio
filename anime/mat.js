const kep01=x=>Math.max(0,Math.min(1,x));
// MẶT và ÁO: nét mực vẽ lên bề mặt khối
const FC=document.createElement('canvas');FC.width=FC.height=1024;
const MU='#1a0f16';
function net(g,P,w,mau=MU){ // nét cọ qua các điểm, nhọn hai đầu
 const n=26,A=[],B=[],[a,b,c,d]=P.length===4?P:[P[0],[(P[0][0]+2*P[1][0])/3,(P[0][1]+2*P[1][1])/3],[(P[2][0]+2*P[1][0])/3,(P[2][1]+2*P[1][1])/3],P[2]];
 for(let i=0;i<=n;i++){const t=i/n,u=1-t,q=k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k],dq=k=>3*u*u*(b[k]-a[k])+6*u*t*(c[k]-b[k])+3*t*t*(d[k]-c[k]);const x=q(0),y=q(1),dx=dq(0),dy=dq(1),L=Math.hypot(dx,dy)||1,r=w/2*Math.pow(Math.sin(Math.PI*(.04+.92*t)),.75);A.push([x-dy/L*r,y+dx/L*r]);B.unshift([x+dy/L*r,y-dx/L*r]);}
 g.fillStyle=mau;g.beginPath();A.concat(B).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.fill();}
// e: n, ngac (mắt to), cuoi, het, vui, gian, tuc, gian_hon, ghet, ngai, buon_non, chong_mat, can_loi, lanh, vua, buon ; nham: nhắm 0..1 ; nx,ny: hướng nhìn ; t: giây (để xoáy ốc quay)
function matNguoi(e,o={}){const g=FC.getContext('2d');g.clearRect(0,0,1024,1024);const nx=o.nx||0,ny=o.ny||0,tt=o.t||0;
 const to=(e==='ngac'?1.22:e==='vui'?1.08:1)*(o.kieu?.84:1),Y=535,X=[-163,163];
 // Hiệu ứng màu nền trên mặt theo cảm xúc (đỏ ửng, xanh mặt buồn nôn, bóng đen tức/ghét)
 if(e==='ngai'){
  const bg=g.createRadialGradient(512,628,40,512,628,360);bg.addColorStop(0,'rgba(255,95,120,.48)');bg.addColorStop(.55,'rgba(255,110,130,.28)');bg.addColorStop(1,'rgba(255,110,130,0)');
  g.fillStyle=bg;g.fillRect(100,480,824,340);
  g.globalAlpha=.72;for(const s of X){g.fillStyle='#ff5c7c';g.beginPath();g.ellipse(512+s*1.12,648,96,42,0,0,7);g.fill();}g.globalAlpha=1;
  for(const s of[-1,1])for(let i=0;i<5;i++)net(g,[[512+s*(108+i*30),676],[512+s*(118+i*30),654],[512+s*(130+i*30),632]],7,'#d83a5a');
  for(let i=-1;i<=1;i++)net(g,[[486+i*24,638],[492+i*24,620],[498+i*24,606]],5,'#d83a5a');
 }else if(e==='buon_non'){
  const sg=g.createLinearGradient(0,220,0,660);sg.addColorStop(0,'rgba(110,190,100,.62)');sg.addColorStop(.55,'rgba(140,210,120,.30)');sg.addColorStop(1,'rgba(140,210,120,0)');
  g.fillStyle=sg;g.fillRect(120,180,784,500);
  for(let i=0;i<6;i++){g.fillStyle='rgba(80,150,80,.28)';g.fillRect(210+i*112,240,14,220);}
 }else if(e==='ghet'||e==='can_loi'){
  const dg=g.createLinearGradient(0,180,0,460);dg.addColorStop(0,'rgba(45,42,88,.48)');dg.addColorStop(1,'rgba(45,42,88,0)');
  g.fillStyle=dg;g.fillRect(120,180,784,300);
  for(let i=0;i<5;i++){g.fillStyle='rgba(40,36,80,.36)';g.fillRect(250+i*125,210,10,150);}
 }else if(e==='tuc'){
  const ag=g.createLinearGradient(0,220,0,580);ag.addColorStop(0,'rgba(235,55,45,.34)');ag.addColorStop(1,'rgba(235,55,45,0)');
  g.fillStyle=ag;g.fillRect(120,200,784,380);
 }
 g.globalAlpha=e==='gian_hon'?.68:e==='vui'?.58:o.nu?.5:.34;for(const s of X){g.fillStyle=e==='buon_non'?'#9cc88a':'#f0705e';g.beginPath();g.ellipse(512+s*1.18,652,e==='gian_hon'?68:54,e==='gian_hon'?38:26,0,0,7);g.fill();}g.globalAlpha=1;
 if(['cuoi','het','ngac','vui'].includes(e))for(const s of[-1,1])for(let i=0;i<3;i++)net(g,[[512+s*(172+i*22),668],[512+s*(178+i*22)-4,655],[512+s*(186+i*22),640]],5,'#c4503f');
 for(const s of[-1,1]){const x=512+s*158,y=Y,w=70*Math.min(to,1.1),h=66*to*(e==='lanh'||e==='vua'||e==='ghet'||e==='gian_hon'?.74:e==='can_loi'?.68:1)*(1-.86*Math.min(1,(o.nham||0)*1.3));
  const nham=o.nham||0;
  if(e==='cuoi'||e==='het'){net(g,[[x-s*66,y+20],[x-s*30,y-62],[x+s*40,y-58],[x+s*78,y+26]],25);net(g,[[x+s*60,y-6],[x+s*82,y-8],[x+s*98,y-24]],11);net(g,[[x-s*34,y+38],[x,y+48],[x+s*34,y+36]],6,'#a4483f');}
  else if(e==='buon_non'){
   // mắt nhắm nghiền hình > <
   net(g,[[x-s*64,y-36],[x+s*22,y+2],[x-s*62,y+38]],22);
   net(g,[[x-s*30,y+52],[x+s*4,y+58],[x+s*42,y+46]],6,'#5a7a52');
  }
  else if(e==='chong_mat'){
   // mắt xoáy ốc quay nhẹ
   g.save();g.translate(x,y);g.rotate(tt*5.5*(s>0?1:-1));
   g.fillStyle='#fffdf8';g.beginPath();g.arc(0,0,66,0,7);g.fill();g.lineWidth=14;g.strokeStyle=MU;g.stroke();
   g.beginPath();g.lineWidth=10;g.lineCap='round';for(let k=0;k<48;k++){const a=k*.32,r=4+k*1.08;k?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r);}g.stroke();
   g.restore();
  }
  else if(e==='can_loi'){
   // mắt lim dim cạn lời
   g.fillStyle='#fffdf8';g.beginPath();g.roundRect(x-64,y-18,128,46,20);g.fill();
   g.fillStyle='#1d0d10';g.beginPath();g.arc(x+nx*14,y+6,14,0,7);g.fill();
   net(g,[[x-72,y-16],[x,y-20],[x+72,y-16]],22);
   net(g,[[x-56,y+34],[x,y+38],[x+56,y+34]],7);
  }
  else if(nham>.72){net(g,[[x-s*68,y+20],[x-s*26,y+52],[x+s*36,y+50],[x+s*78,y+14]],19);}
  else{const p=new Path2D();p.moveTo(x-s*68,y+22);p.bezierCurveTo(x-s*52,y-h*1.02,x+s*36,y-h*1.12,x+s*72,y-8);p.bezierCurveTo(x+s*62,y+h*.72,x-s*30,y+h*.92,x-s*68,y+22);g.fillStyle='#fffdf8';g.fill(p);g.save();g.clip(p);
   const offX=e==='ngai'?22*s:e==='gian_hon'?-26:e==='ghet'?28:nx*20-s*2;
   const ix=x+offX,iy=y-2+ny*18+(e==='ngai'?6:0),r=(e==='ngac'?39:e==='tuc'?41:e==='vui'?52:49);const G=g.createLinearGradient(0,iy-r,0,iy+r*1.2);G.addColorStop(0,'#1d0d10');G.addColorStop(.5,o.eyeColor||'#4a2218');G.addColorStop(1,o.eyeHighlight||'#c0743a');g.fillStyle=G;g.beginPath();g.ellipse(ix,iy,r*.92,r*1.14,0,0,7);g.fill();g.lineWidth=6;g.strokeStyle=MU;g.stroke();g.fillStyle='#0d0608';g.beginPath();g.ellipse(ix,iy+2,r*.42,r*.56,0,0,7);g.fill();
   g.fillStyle='rgba(60,40,90,.28)';g.fillRect(x-90,y-h*1.2,180,h*.52);g.fillStyle='#fff';g.beginPath();g.ellipse(ix-17,iy-20,e==='vui'?19:15,e==='vui'?22:18,0,0,7);g.fill();g.beginPath();g.ellipse(ix+16,iy+24,e==='vui'?10:7,e==='vui'?11:8,0,0,7);g.fill();g.restore();
   net(g,[[x-s*76,y+30],[x-s*56,y-h*1.08],[x+s*36,y-h*1.2],[x+s*88,y-14]],24);net(g,[[x+s*70,y-26],[x+s*92,y-22],[x+s*104,y-38]],12);net(g,[[x-s*36,y+h*.74],[x+s*4,y+h*.9],[x+s*54,y+h*.42]],7);net(g,[[x-s*52,y-h*.98],[x-s*4,y-h*1.42],[x+s*66,y-h*.78]],6,'#7d3c38');}
  const by=y-(o.may||0)*26-(e==='ngac'?168:e==='n'?124:e==='buon'?128:e==='vui'?146:134);
  if(e==='het'||e==='vui')net(g,[[x-s*70,by+30],[x-s*20,by-6],[x+s*40,by-34],[x+s*88,by+2]],30);
  else if(e==='gian'||e==='tuc')net(g,[[x-s*84,by+58],[x-s*36,by+24],[x+s*36,by-14],[x+s*88,by-18]],34);
  else if(e==='gian_hon')net(g,[[x-s*78,by+42],[x-s*30,by+18],[x+s*36,by+0],[x+s*84,by+4]],28);
  else if(e==='ghet')net(g,s<0?[[x-s*78,by+36],[x-s*30,by+22],[x+s*36,by+8],[x+s*86,by+22]]:[[x-s*78,by+24],[x-s*30,by+4],[x+s*36,by-12],[x+s*86,by+8]],28);
  else if(e==='lanh'||e==='can_loi')net(g,[[x-s*76,by+34],[x-s*28,by+16],[x+s*36,by+6],[x+s*88,by+18]],27);
  else if(e==='vua')net(g,s<0?[[x-s*76,by+30],[x-s*28,by+14],[x+s*36,by+4],[x+s*88,by+18]]:[[x-s*76,by+2],[x-s*28,by-28],[x+s*36,by-38],[x+s*88,by-4]],27);
  else if(e==='buon'||e==='ngai'||e==='buon_non')net(g,[[x-s*78,by-26],[x-s*40,by-24],[x+s*36,by+2],[x+s*84,by+34]],25);
  else if(e==='chong_mat')net(g,[[x-s*70,by+(s<0?-16:12)],[x-s*24,by-10],[x+s*36,by-14],[x+s*84,by+(s<0?24:-16)]],24);
  else net(g,[[x-s*70,by+(e==='n'?18:4)],[x-s*24,by-14],[x+s*36,by-26],[x+s*88,by+12]],27);}
 // Dấu gân giận (💢) trên trán khi tức
 if(e==='tuc'){g.save();g.translate(716,320);g.strokeStyle='#d8262c';g.lineWidth=14;g.lineCap='round';for(let k=0;k<4;k++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(14,-14);g.quadraticCurveTo(10,-10,48,-10);g.moveTo(14,-14);g.quadraticCurveTo(10,-10,14,-48);g.stroke();}g.restore();}
 // Giọt mồ hôi to trên thái dương khi cạn lời / buồn nôn / ngại
 if(e==='can_loi'||e==='buon_non'||e==='ngai'){g.save();g.translate(746,e==='ngai'?350:320);g.fillStyle='#bae6fd';g.strokeStyle='#3b82f6';g.lineWidth=8;g.beginPath();g.moveTo(0,-44);g.quadraticCurveTo(32,12,0,34);g.quadraticCurveTo(-32,12,0,-44);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(-8,-6,7,0,7);g.fill();g.restore();}
 if(o.kieu==='me'){for(const s of[-1,1]){const x=512+s*158;net(g,[[x+s*88,Y-8],[x+s*104,Y-18],[x+s*122,Y-20]],5,'#9a5548');net(g,[[x+s*88,Y+6],[x+s*106,Y+8],[x+s*122,Y+16]],5,'#9a5548');net(g,[[512+s*98,640],[512+s*132,690],[512+s*124,742]],7,'#a35a4c');}}
 if(o.kieu==='chu'){for(const s of[-1,1]){const x=512+s*158;net(g,[[512+s*92,632],[512+s*138,684],[512+s*136,752]],9,'#96503f');net(g,[[x-s*40,Y+72],[x,Y+88],[x+s*44,Y+70]],6,'#9a5548');}g.fillStyle='#2c2228';g.beginPath();g.moveTo(400,700);g.quadraticCurveTo(440,644,512,660);g.quadraticCurveTo(584,644,624,700);g.quadraticCurveTo(570,690,512,694);g.quadraticCurveTo(454,690,400,700);g.fill();}
 if(o.gia)for(const s of[-1,1]){const x=512+s*158;net(g,[[512+s*92,632],[512+s*138,684],[512+s*136,752]],8,'#96503f');net(g,[[x-s*40,Y+72],[x,Y+88],[x+s*44,Y+70]],6,'#9a5548');net(g,[[x+s*88,Y-8],[x+s*104,Y-18],[x+s*122,Y-20]],5,'#9a5548');net(g,[[512+s*20,330],[512+s*80,322],[512+s*150,336]],6,'#b0705c');}
 if(o.mep){g.fillStyle=o.mep;g.beginPath();g.moveTo(392,712);g.quadraticCurveTo(440,640,512,662);g.quadraticCurveTo(584,640,632,712);g.quadraticCurveTo(572,684,512,690);g.quadraticCurveTo(452,684,392,712);g.fill();}
 if(o.kinh){g.lineWidth=13;g.strokeStyle='#241a2a';for(const s of[-1,1]){g.beginPath();g.roundRect(512+s*160-92,Y-78,184,158,46);g.stroke();g.fillStyle='rgba(210,235,255,.16)';g.fill();}g.beginPath();g.moveTo(444,Y-14);g.quadraticCurveTo(512,Y-38,580,Y-14);g.stroke();}
 net(g,[[530,606],[540,626],[520,634]],9,'#8f3f3a');
 const my=728,mo=kep01(o.m||0);
 // Hàm vẽ miệng mở khi đang nói (mấp máy mượt theo mo 0..1 và hợp sắc thái từng cảm xúc)
 const miengNoi=(W0,H0,cuoi_=0,buon_=0)=>{
  const W=W0+24*mo,h=14+H0*mo,p=new Path2D(),yL=my+(cuoi_?-18:buon_?10:-10),yM=my+(cuoi_?-2:buon_?-12:-4);
  p.moveTo(512-W,yL);p.quadraticCurveTo(512,yM,512+W,yL);
  p.bezierCurveTo(512+W*.82,my+h,512-W*.82,my+h,512-W,yL);
  g.fillStyle='#5a1320';g.fill(p);g.save();g.clip(p);
  if(mo>.16){g.fillStyle='#fffaf0';g.fillRect(400,yL-16,230,20+10*mo);}
  g.fillStyle='#e4626c';g.beginPath();g.ellipse(512,my+h*.82,W*.58,Math.max(12,h*.36),0,0,7);g.fill();
  g.restore();g.lineWidth=9;g.lineJoin='round';g.strokeStyle=MU;g.stroke(p);
  net(g,[[492,my+h+14],[512,my+h+20],[534,my+h+13]],6,'#b5584c');
 };
 if(mo>.06||o.viseme){
  // Cấp 2 Viseme (A/E/I/O/U/MBP/FV/OPEN/CLOSE) hoặc Cấp 1 theo biên độ giọng nói mo 0..1
  const vs=o.viseme;
  if(vs==='MBP'||vs==='CLOSE'){net(g,[[466,my+4],[496,my+4],[528,my+4],[558,my+4]],13);}
  else if(vs==='O'||vs==='U'){const rx=vs==='U'?28:40,ry=vs==='U'?32:46,p=new Path2D();p.ellipse(512,my+12,rx,ry,0,0,7);g.fillStyle='#5a1320';g.fill(p);g.lineWidth=9;g.strokeStyle=MU;g.stroke(p);}
  else if(vs==='I'||vs==='E'){miengNoi(vs==='E'?78:68,vs==='E'?44:30,1,0);}
  else if(vs==='FV'){miengNoi(54,22,0,0);}
  else if(vs==='OPEN'||vs==='A'){miengNoi(74,72,1,0);}
  else if(e==='cuoi'||e==='het'||e==='vui')miengNoi(e==='het'?86:72,e==='het'?82:64,1,0);
  else if(e==='gian'||e==='tuc'||e==='ghet')miengNoi(68,66,0,1);
  else if(e==='ngac'||e==='chong_mat')miengNoi(46,62,0,0);
  else if(e==='ngai'||e==='gian_hon')miengNoi(42,42,e==='ngai'?1:0,e==='gian_hon'?1:0);
  else if(e==='buon_non')miengNoi(50,40,0,1);
  else miengNoi(58,56,0,e==='buon'?1:0);
 }
 else if(e==='buon_non'){
  net(g,[[448,my+16],[474,my-14],[510,my+20],[546,my-12]],14,'#3a4d34');
  net(g,[[546,my-12],[562,my+10],[578,my+2]],12,'#3a4d34');
 }else if(e==='chong_mat'){
  const p=new Path2D();p.ellipse(512,my+14,32,26,.12,0,7);g.fillStyle='#5a1320';g.fill(p);g.lineWidth=9;g.strokeStyle=MU;g.stroke(p);
 }else if(e==='gian_hon'){
  net(g,[[486,my+6],[520,my-10],[554,my+10],[572,my-4]],13);
  net(g,[[506,my+36],[526,my+42],[546,my+34]],6,'#b5584c');
 }else if(e==='ghet'){
  net(g,[[450,my+14],[488,my+4],[532,my+18],[574,my-6]],13);
 }else if(e==='ngai'){
  net(g,[[470,my+2],[492,my+18],[512,my+6]],11);
  net(g,[[512,my+6],[532,my+18],[554,my+2]],11);
 }else if(e==='can_loi'){
  net(g,[[462,my+8],[500,my+8],[540,my+8],[564,my+8]],11);
 }else if(e==='gian'||e==='tuc'){
  net(g,[[448,my+16],[490,my-14],[534,my-14],[578,my+18]],13);net(g,[[492,my+44],[512,my+50],[534,my+43]],6,'#b5584c');
 }else if(e==='lanh'){
  net(g,[[470,my+2],[498,my+2],[530,my+2],[556,my]],11);net(g,[[492,my+44],[512,my+50],[534,my+43]],6,'#b5584c');
 }else if(e==='vua'){
  net(g,[[470,my+4],[500,my+14],[546,my+8],[588,my-22]],12);net(g,[[492,my+44],[512,my+50],[534,my+43]],6,'#b5584c');
 }else if(e==='buon'){
  if(o.meu)net(g,[[462,my+10+Math.sin(o.meu*9)*3],[490,my-12],[540,my-10],[568,my+12]],11);
  else net(g,[[458,my+8],[490,my-8],[532,my-8],[572,my+10]],11);
  net(g,[[492,my+44],[512,my+50],[534,my+43]],6,'#b5584c');
 }else if(e==='n'){
  net(g,[[462,my-6],[490,my+10],[530,my+10],[570,my-12]],11);net(g,[[492,my+38],[512,my+44],[534,my+37]],6,'#b5584c');
 }else if(e==='ngac'){
  const p=new Path2D();p.ellipse(514,my+10,36,46,0,0,7);g.fillStyle='#5a1320';g.fill(p);g.save();g.clip(p);g.fillStyle='#e0606a';g.beginPath();g.ellipse(514,my+50,30,24,0,0,7);g.fill();g.restore();g.lineWidth=10;g.strokeStyle=MU;g.stroke(p);
 }else if(e==='vui'){
  const p=new Path2D();p.moveTo(436,my-18);p.quadraticCurveTo(512,my+8,588,my-18);p.bezierCurveTo(576,my+66,448,my+66,436,my-18);g.fillStyle='#5a1320';g.fill(p);g.save();g.clip(p);g.fillStyle='#fffaf0';g.fillRect(420,my-24,184,26);g.fillStyle='#ec6a72';g.beginPath();g.ellipse(512,my+46,40,22,0,0,7);g.fill();g.restore();g.lineWidth=9;g.lineJoin='round';g.strokeStyle=MU;g.stroke(p);
 }else if(e==='cuoi'){
  net(g,[[454,my-14],[490,my+14],[534,my+14],[572,my-16]],11);net(g,[[492,my+42],[512,my+48],[534,my+41]],6,'#b5584c');
 }else{
  const o1=1.35,W=118,p=new Path2D();p.moveTo(512-W,my-34);p.bezierCurveTo(512-W*.4,my-14,512+W*.4,my-14,512+W,my-34);p.bezierCurveTo(512+W*.86,my+92*o1,512-W*.86,my+92*o1,512-W,my-34);g.fillStyle='#5a1320';g.fill(p);g.save();g.clip(p);g.fillStyle='#fffaf0';g.beginPath();g.ellipse(512,my-34,W*1.05,36,0,0,7);g.fill();g.fillStyle='#ec6a72';g.beginPath();g.ellipse(512,my+78*o1,W*.62,38*o1,0,0,7);g.fill();g.restore();g.lineWidth=11;g.lineJoin='round';g.strokeStyle=MU;g.stroke(p);net(g,[[512-W-12,my-50],[512-W-6,my-38],[512-W+4,my-28]],9);net(g,[[512+W+12,my-50],[512+W+6,my-38],[512+W-4,my-28]],9);
 }
 if(o.le)for(const s of[-1,1]){const x=512+s*158,k=o.le;g.save();g.globalAlpha=.95;g.fillStyle='#dff3ff';g.beginPath();g.ellipse(x+s*6,Y+58,46,12,0,0,7);g.fill();const x0=x+(s<0?-22:26),L=kep01(k*1.25-(s<0?.25:0))*250;if(L>4){const p=new Path2D();p.moveTo(x0-9,Y+58);p.bezierCurveTo(x0-12,Y+58+L*.5,x0-15+s*8,Y+50+L*.8,x0-17+s*12,Y+58+L);p.arc(x0+s*12,Y+58+L,17,Math.PI,0,true);p.bezierCurveTo(x0+15+s*8,Y+50+L*.8,x0+10,Y+58+L*.5,x0+9,Y+58);g.fillStyle='rgba(190,228,255,.92)';g.fill(p);g.lineWidth=5;g.strokeStyle='#5f86c4';g.stroke(p);g.fillStyle='#fff';g.beginPath();g.ellipse(x0-5+s*12,Y+52+L,5,9,.3,0,7);g.fill();}g.restore();}
 return FC;}
function aoVai(ten){const c=cvs(2048,1024),g=c.getContext('2d'),M=ten==='me'?'#4a2566':'#6a6c92';
 for(const k of[0,1024]){g.save();g.translate(k,0);if(!k){if(ten==='me'){net(g,[[512,150],[516,500],[512,960]],9,M);for(const y of[270,420,570,720,860]){g.fillStyle='#f3d9ef';g.beginPath();g.arc(530,y,13,0,7);g.fill();g.lineWidth=4;g.strokeStyle=M;g.stroke();}
    const R=sr(6);for(let i=0;i<46;i++){const x=200+R()*640,y=140+R()*800;g.fillStyle='rgba(247,200,232,.75)';for(let j=0;j<5;j++){g.beginPath();g.arc(x+Math.cos(j*1.257)*11,y+Math.sin(j*1.257)*11,7,0,7);g.fill();}g.fillStyle='#ffe28a';g.beginPath();g.arc(x,y,6,0,7);g.fill();}}
   net(g,[[330,900],[400,830],[430,720]],15,M);net(g,[[700,910],[640,840],[620,740]],15,M);net(g,[[250,700],[330,712],[390,672]],12,M);}g.restore();}return c;}
function aoNguoi(day=1){const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d');
 for(const k of[0,1024]){g.save();g.translate(k,0);const M='#4a4668';
  if(!k){ // trước: dây ba lô, nếp áo, chữ
   if(day)for(const s of[-1,1]){g.save();g.beginPath();g.moveTo(512+s*150,120);g.bezierCurveTo(512+s*200,330,512+s*230,520,512+s*330,640);g.lineWidth=92;g.strokeStyle=MU;g.stroke();g.lineWidth=74;g.strokeStyle='#ff9d1c';g.stroke();g.lineWidth=5;g.setLineDash([20,14]);g.strokeStyle='#8a3a10';g.stroke();g.restore();}
   g.fillStyle='#2a6fd6';g.fillRect(180,560,664,84);g.fillStyle='#e8402f';g.fillRect(180,652,664,26);
   net(g,[[330,900],[400,830],[430,720]],16,M);net(g,[[700,910],[640,840],[620,740]],16,M);net(g,[[470,960],[500,900],[490,820]],12,M);net(g,[[250,760],[330,770],[390,730]],13,M);net(g,[[790,740],[720,770],[660,750]],13,M);}
  g.restore();}
 return c;}
