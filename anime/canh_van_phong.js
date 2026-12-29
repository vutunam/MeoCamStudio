// BỐI CẢNH VĂN PHÒNG MÉO CAM STUDIO (TRONG & NGOÀI VĂN PHÒNG)
// Tất cả biển hiệu, bảng viết đều dùng 100% tiếng Việt sạch sẽ, chừa vùng đứng thoáng giữa sân khấu (z ~ 2.4..3.5, x ~ -1.6..1.6).

// 1. Khu làm việc chung (Open Office)
KHO.vp_lam_viec={ten:'Khu làm việc chung',kenh:'duhoc',buoi:['nhaSang','nha'],den:[0,2.95,2.2],sang:{nhaSang:1.6,nha:2.4},troi:1,loc:'sang',nui:0,thu:['meo_cam',-.75,2.9,-.2],cam:{y:1.4,z:-1.2,hor:950},cs:.65,cw:[0,1.8,5.2],hat:['bui'],
 goi:['khu làm việc','văn phòng chung','bàn làm việc','chỗ làm','trong văn phòng','công ty','team','phòng nhân viên','open office','chỗ ngồi làm việc','phòng sản xuất'],
 anh(g){o_(g,0,0,1200,260,'#ff7f1f');cu(g,'MÉO CAM STUDIO',600,108,108,'#fff','T');cu(g,'PHÒNG SÁNG TẠO & NỘI DUNG',600,204,48,'#fff3cc','T',700);
  o_(g,0,280,900,560,'#f8fbff');g.strokeStyle='#cbd5e1';g.lineWidth=10;g.strokeRect(10,290,880,540);
  o_(g,24,304,852,86,'#1e293b');cu(g,'DEADLINE TUẦN NÀY',450,348,46,'#ffd35a','T');
  ['• Thứ 2: Chốt ý tưởng tập mới','• Thứ 3: Hoàn thiện kịch bản','• Thứ 4: Thu âm giọng Adam','• Thứ 5: Render & chỉnh sửa','• Thứ 6: Lên sóng 20h00!'].forEach((s,i)=>cu(g,s,450,446+i*76,40,i===4?'#d8362c':'#2c3e50','T',700));
  o_(g,920,280,520,520,'#1e293b');o_(g,940,300,480,480,'#0f172a');
  const bars=[140,220,180,310,270,360];bars.forEach((h,i)=>o_(g,968+i*74,730-h,50,h,['#ff8c24','#3fb8a8','#ff6b6b','#ffd35a','#4fa3d8','#7dff9a'][i]));
  cu(g,'KPI THÁNG',1180,340,38,'#fff','T');
  o_(g,0,860,400,400,'#fff');g.fillStyle='#fff';g.beginPath();g.arc(200,1060,180,0,7);g.fill();g.lineWidth=18;g.strokeStyle='#334155';g.stroke();
  for(let i=0;i<12;i++){const a=i*.5236;o_(g,200+Math.sin(a)*142-6,1060-Math.cos(a)*142-6,12,12,'#334155');}
  g.lineWidth=14;g.lineCap='round';g.beginPath();g.moveTo(200,1060);g.lineTo(200,960);g.moveTo(200,1060);g.lineTo(286,1060);g.stroke();},
 dung(L,b){const dem=b==='nha';phongHop(L,{x:3.2,z:5.2,h:3.1,t:'#eef2f6',s:'#cfd5dc',sm:.3,c:[1.35,.85,2.95,2.35],tr_:'#f8fafc'});
  for(const x of[1.33,2.14,2.93])L.hop(x,.85,5.18,x+.05,2.35,5.26,'#94a3b8');L.hop(1.25,.79,5.1,3.05,.85,5.3,'#cbd5e1');
  if(dem)L.hop(1.38,.88,5.26,2.92,2.32,5.28,'#1e293b');else L.hop(1.38,.88,5.26,2.92,2.32,5.28,'#bfe4ff',6);
  // biển công ty & bảng trắng deadline & đồng hồ
  L.hop(-2.75,2.28,5.12,.65,2.88,5.18,'#ff7f1f');bien(L,-2.72,2.30,5.11,.62,2.86,uv(0,0,1200,260),1,'#ffffff');
  L.hop(-1.35,1.15,5.14,.75,2.12,5.18,'#cbd5e1');bien(L,-1.30,1.20,5.13,.70,2.07,uv(0,280,900,560),0);
  bien(L,-2.65,1.90,5.15,-2.05,2.50,uv(0,860,400,400),0);
  // cụm bàn máy tính sát phía sau trái & phải (giữa thoáng cho nhân vật)
  const banPC=(x,z,m=0)=>{ban(L,x,z,1.35,.62,.70,'#e2c096');L.hop(x-.32,.70,z+.12,x+.32,.72,z+.22,'#334155');
   L.hop(x-.38,.80,z+.16,x+.38,1.20,z+.19,'#1e293b');L.hop(x-.35,.83,z+.155,x+.35,1.17,z+.165,m?'#38bdf8':'#ffe08a',6);
   L.hop(x-.04,.72,z+.15,x+.04,.81,z+.19,'#475569');L.hop(x-.24,.70,z-.16,x+.18,.72,z-.03,'#475569');L.mem(x+.30,.715,z-.10,.03,.015,.045,'#334155',0,1);
   voi(L,x-.48,.70,z-.04,.04,'#ff8c24',{h:.09});ghe(L,x,z-.55,{tua:-1,c:'#2c3e50',m:0,h:.40});};
  banPC(-1.95,4.15,1);banPC(.15,4.42,0);
  // tủ hồ sơ & máy in bên phải
  L.hop(2.15,0,3.65,3.05,1.65,4.25,'#cbd5e1',0,{b:1});for(let r=0;r<3;r++)L.hop(2.20,.15+r*.48,3.63,3.0,.52+r*.48,3.65,'#94a3b8');
  L.hop(2.25,1.65,3.72,2.95,1.98,4.18,'#f1f5f9');L.hop(2.35,1.76,3.70,2.85,1.88,3.72,'#1e293b');
  // cây xanh & đèn trần
  chauCay(L,-2.82,4.78,1.3);chauCay(L,2.78,4.75,1.25);chauCay(L,-2.85,2.55,.95);
  for(const x of[-1.5,1.4])for(const z of[1.6,3.6])L.hop(x-.6,3.06,z,x+.6,3.10,z+.22,dem?'#fff3d0':'#ffffff',6);}};

// 2. Phòng sếp / Giám đốc
KHO.vp_sep={ten:'Phòng sếp giám đốc',kenh:'duhoc',buoi:['nhaSang','nha'],den:[0,2.9,2.4],sang:{nhaSang:1.5,nha:2.3},troi:1,loc:'sang',nui:0,thu:['sep_hoang',-.35,3.1,-.15],cam:{y:1.42,z:-1.2,hor:950},cs:.6,cw:[0,1.7,5.2],hat:['bui'],
 goi:['phòng sếp','phòng giám đốc','phòng chủ tịch','phòng tổng giám đốc','phòng lãnh đạo','bàn sếp'],
 anh(g){o_(g,0,0,1000,320,'#2c1f1a');g.lineWidth=14;g.strokeStyle='#d4a04a';g.strokeRect(16,16,968,288);cu(g,'TẦM NHÌN · KỶ LUẬT · SÁNG TẠO',500,120,44,'#ffe08a','T');cu(g,'MÉO CAM STUDIO',500,224,62,'#fff','T');
  o_(g,1020,0,600,420,'#fffdf5');g.lineWidth=16;g.strokeStyle='#8a5a30';g.strokeRect(1036,16,568,388);cu(g,'DOANH NGHIỆP',1320,120,46,'#8a5a30','T');cu(g,'XUẤT SẮC',1320,210,58,'#c8362c','T');g.fillStyle='#e8b43a';g.beginPath();g.arc(1320,316,38,0,7);g.fill();
  o_(g,0,340,760,460,'#1e293b');cu(g,'BÁO CÁO QUÝ',380,410,48,'#ffd35a','T');for(let i=0;i<5;i++){o_(g,80+i*128,740-(80+i*42),78,80+i*42,i===4?'#ff8c24':'#38bdf8');}},
 dung(L,b){const dem=b==='nha';phongHop(L,{x:3.0,z:5.2,h:3.1,t:'#efe7da',s:'#7c4d32',sm:2,tr_:'#faf6f0',c:[-2.7,.85,-1.05,2.4]});
  if(dem)L.hop(-2.7,.85,5.26,-1.05,2.4,5.28,'#1e293b');else L.hop(-2.7,.85,5.26,-1.05,2.4,5.28,'#bfe4ff',6);
  for(const x of[-2.72,-1.88,-1.05])L.hop(x,.85,5.18,x+.05,2.4,5.26,'#5a3a2a');
  // tranh khẩu hiệu & bằng khen
  L.hop(-.65,1.88,5.12,1.65,2.62,5.18,'#2c1f1a');bien(L,-.60,1.93,5.11,1.60,2.57,uv(0,0,1000,320),0);
  bien(L,1.95,1.68,5.15,2.68,2.22,uv(1020,0,600,420),0);
  // bàn sếp lớn + tủ sách phía sau
  L.hop(-.85,0,4.78,1.95,1.65,5.16,'#5a3420',3,{b:1});for(let r=0;r<3;r++){L.hop(-.78,.32+r*.42,4.74,1.88,.36+r*.42,5.16,'#7a4a2c',3);for(let i=0;i<10;i++)L.hop(-.72+i*.25,.36+r*.42,4.82,-.58+i*.25,.66+r*.42-(i%3)*.04,5.08,['#c8362c','#2f6fb8','#3f8a5a','#d4a04a','#4a3a5a'][(i+r)%5]);}
  ban(L,.35,3.85,1.9,.80,.74,'#6d3f26');L.hop(.35-.90,0,3.50,.35+.90,.69,4.20,'#5a3420',3);
  L.hop(.55,.74,3.80,1.02,.76,4.02,'#334155');L.hop(.55,.76,3.99,1.02,1.06,4.08,'#1e293b');L.hop(.58,.79,3.98,.99,1.03,3.99,'#60a5fa',6);
  L.hop(-.35,.74,3.62,.15,.77,3.90,'#fffdf4');voi(L,.22,.74,3.65,.04,'#d8453a',{h:.08});
  // ghế da sếp sau bàn & sofa khách bên trái
  ghe(L,.35,4.45,{tua:1,c:'#2a2024',m:0,h:.44,w:.52});
  L.mem(-2.15,.30,3.25,.55,.22,.85,'#4a3530',0,.25);L.mem(-2.55,.68,3.25,.14,.38,.86,'#3a2824',0,.28);L.b.push([[-2.7,0,2.38],[-1.55,.88,4.12]]);
  chauCay(L,-2.65,4.68,1.35);chauCay(L,2.55,4.45,1.3);
  for(const x of[-1.2,1.2])L.hop(x-.55,3.06,2.1,x+.55,3.10,2.35,dem?'#ffe6b0':'#ffffff',6);}};

// 3. Phòng họp công ty
KHO.vp_hop={ten:'Phòng họp công ty',kenh:'duhoc',buoi:['nhaSang','nha'],den:[0,2.95,2.4],sang:{nhaSang:1.55,nha:2.3},troi:1,loc:'sang',nui:0,thu:['truong_phong',-.8,3.1,-.25],cam:{y:1.4,z:-1.45,f:1240,hor:950},cs:.65,cw:[0,1.8,5.1],hat:['bui'],
 sanKhau:{macDinh:'hop',ngoi:[{x:-.12,z:3.62,yaw:-.18},{x:.98,z:3.55,yaw:.40},{x:-1.02,z:3.55,yaw:-.42}],dung:[{x:-1.42,z:3.12,yaw:-.55}],camRong:{x:0,y:1.38,z:-1.65,f:1200,hor:960}},
 goi:['phòng họp công ty','phòng họp lớn','phòng thuyết trình','buổi họp','họp team','họp tuần','họp sếp','meeting room','phòng họp'],
 anh(g){o_(g,0,0,1200,640,'#0f172a');g.lineWidth=18;g.strokeStyle='#334155';g.strokeRect(10,10,1180,620);
  o_(g,30,30,1140,100,'#ff7f1f');cu(g,'HỌP TRIỂN KHAI KỊCH BẢN MỚI',600,80,50,'#fff','T');
  const bars=[160,260,210,330,390];bars.forEach((h,i)=>{o_(g,120+i*190,540-h,110,h,['#38bdf8','#4ade80','#facc15','#fb923c','#f43f5e'][i]);cu(g,'T'+(i+2),175+i*190,578,36,'#e2e8f0','T');});
  o_(g,1220,0,600,360,'#fff');g.lineWidth=14;g.strokeStyle='#cbd5e1';g.strokeRect(1230,10,580,340);cu(g,'GÓP Ý / CHỐT',1520,70,42,'#2c3e50','T');['1. Mở đầu cuốn hút','2. Giọng Adam tự nhiên','3. Nhân vật rõ nét'].forEach((s,i)=>cu(g,s,1520,155+i*66,34,'#475569','T',700));},
 dung(L,b){const dem=b==='nha';phongHop(L,{x:3.2,z:5.2,h:3.1,t:'#e6edf4',s:'#7b8794',sm:.3,tr_:'#f8fafc'});
  // màn chiếu TV lớn giữa tường
  L.hop(-1.55,1.25,5.12,1.55,2.65,5.18,'#1e293b');bien(L,-1.50,1.30,5.11,1.50,2.60,uv(0,0,1200,640),1,'#ffffff');
  L.hop(1.75,1.32,5.13,2.95,2.15,5.18,'#cbd5e1');bien(L,1.80,1.37,5.12,2.90,2.10,uv(1220,0,600,360),0);
  // bàn họp ở trung tâm (z=2.85) để mọi người ngồi phía sau bàn hướng ra màn hình rõ mặt + đồ trên bàn
  ban(L,0,2.85,2.75,.82,.68,'#d4a373');L.hop(-.38,.68,2.72,.38,.70,2.96,'#475569');voi(L,.85,.68,2.82,.042,'#38bdf8',{h:.14});voi(L,-.88,.68,2.82,.042,'#ff8c24',{h:.11});L.hop(.25,.68,2.65,.62,.70,2.92,'#fffdf4');
  for(const x of[-1.02,0,1.02])ghe(L,x,3.62,{tua:1,c:'#2c3e50',m:0,h:.40});
  chauCay(L,-2.72,4.65,1.35);chauCay(L,2.75,4.65,1.2);
  for(const x of[-1.4,1.4])L.hop(x-.65,3.06,2.2,x+.65,3.10,2.45,dem?'#fff3d0':'#ffffff',6);}};

// 4. Phòng Pantry / Nghỉ trưa
KHO.vp_pantry={ten:'Phòng pantry nghỉ trưa',kenh:'duhoc',buoi:['nhaSang','nha'],den:[0,2.9,2.2],sang:{nhaSang:1.6,nha:2.4},troi:1,loc:'sang',nui:0,thu:['be_na',-.55,2.85,-.2],cam:{y:1.38,z:-1.3,f:1260,hor:950},cs:.6,cw:[0,1.7,5.0],hat:['bui'],hoi:[[.45,1.18,4.35,1.1]],
 sanKhau:{macDinh:'an_uong',ngoi:[{x:-.78,z:3.35,yaw:-.45},{x:.78,z:3.35,yaw:.45},{x:0,z:3.52,yaw:0}],camRong:{x:0,y:1.34,z:-1.45,f:1240,hor:960}},
 goi:['pantry','phòng ăn công ty','phòng nghỉ trưa','chỗ pha cà phê','khu pantry','nhà ăn công ty','phòng trà','quầy cà phê văn phòng','giờ nghỉ trưa'],
 anh(g){o_(g,0,0,1000,240,'#3f8a5a');cu(g,'GIỜ NGHỈ TRƯA · PANTRY',500,98,64,'#fff','T');cu(g,'Cà phê ngon · Tinh thần khỏe',500,180,40,'#d9f99d','T',700);
  o_(g,1020,0,500,320,'#fff8e7');cu(g,'NỘI QUY',1270,66,46,'#d8453a','T');['1. Rửa cốc sau khi uống','2. Dọn gọn hộp cơm','3. Tiết kiệm điện nước'].forEach((s,i)=>cu(g,s,1270,140+i*58,32,'#3a3048','T',700));},
 dung(L,b){const dem=b==='nha';phongHop(L,{x:3.0,z:5.0,h:3.0,t:'#f5efe4',s:'#d8c2a6',sm:.3,tr_:'#fcfaf5'});
  L.hop(-2.2,2.26,4.92,1.6,2.78,4.98,'#3f8a5a');bien(L,-2.16,2.30,4.91,1.56,2.74,uv(0,0,1000,240),1,'#fff');
  bien(L,1.82,1.62,4.95,2.72,2.20,uv(1020,0,500,320),0);
  // quầy pha cà phê + lò vi sóng + tủ lạnh
  L.hop(-1.35,0,4.12,1.65,.90,4.92,'#cbd5e1',0,{b:1});L.hop(-1.40,.90,4.06,1.70,.95,4.95,'#c98c50',3);
  L.hop(-.75,.95,4.28,-.20,1.25,4.68,'#f1f5f9');L.hop(-.72,.99,4.26,-.36,1.21,4.28,'#1e293b'); // lò vi sóng
  L.hop(.22,.95,4.22,.68,1.38,4.65,'#2c3e50');L.hop(.32,.96,4.18,.58,1.15,4.22,'#ff8c24');voi(L,.45,.95,4.14,.045,'#ffffff',{h:.11}); // máy pha cafe
  for(let i=0;i<5;i++)voi(L,.85+i*.14,.95,4.45,.04,['#ff8c24','#38bdf8','#ffffff','#fb7185','#4ade80'][i],{h:.09});
  L.hop(1.85,0,4.10,2.78,1.82,4.90,'#e2e8f0',0,{b:1});L.hop(1.85,1.18,4.08,2.78,1.20,4.90,'#94a3b8'); // tủ lạnh
  chauCay(L,-2.55,4.55,1.2);chauCay(L,-2.55,2.55,.95);
  // bàn ăn trưa nhỏ ở trung tâm phía trước ghế
  ban(L,0,2.72,1.65,.62,.64,'#e2c096');voi(L,-.35,.64,2.70,.042,'#ff8c24',{h:.10});voi(L,.38,.64,2.72,.042,'#38bdf8',{h:.10});
  for(const x of[-.78,.78])ghe(L,x,3.38,{tua:1,c:'#3f8a5a',m:0,h:.40});
  for(const x of[-1.3,1.3])L.hop(x-.55,2.96,2.1,x+.55,3.0,2.35,dem?'#fff3d0':'#ffffff',6);}};

// 5. Sảnh lễ tân công ty
KHO.vp_le_tan={ten:'Sảnh lễ tân công ty',kenh:'duhoc',buoi:['nhaSang','nha'],den:[0,3.1,2.2],sang:{nhaSang:1.6,nha:2.4},troi:1,loc:'sang',nui:0,thu:['chi_lan',-.9,2.85,-.25],cam:{y:1.42,z:-1.3,hor:960},cs:.65,cw:[0,1.9,5.3],hat:['bui'],
 goi:['lễ tân','sảnh lễ tân','sảnh công ty','sảnh văn phòng','quầy lễ tân','cửa công ty','vào công ty'],
 anh(g){o_(g,0,0,1400,320,'#ff7f1f');g.lineWidth=18;g.strokeStyle='#fff3cc';g.strokeRect(14,14,1372,292);cu(g,'MÉO CAM STUDIO',700,126,120,'#fff','T');cu(g,'WELCOME · CHÀO MỪNG QUÝ KHÁCH',700,236,52,'#fff3cc','T',700);},
 dung(L,b){const dem=b==='nha';phongHop(L,{x:3.3,z:5.4,h:3.3,t:'#f1f5f9',s:'#dce3ea',sm:.3,tr_:'#ffffff'});
  // backdrop logo MÉO CAM STUDIO
  L.hop(-2.2,1.65,5.28,2.2,2.78,5.38,'#ff7f1f');bien(L,-2.16,1.69,5.27,2.16,2.74,uv(0,0,1400,320),1,'#fff');
  // quầy lễ tân lùi về sau
  L.hop(-1.55,0,4.05,1.55,.98,4.68,'#1e293b',0,{b:1});L.hop(-1.60,.98,3.98,1.60,1.05,4.72,'#f8fafc');
  L.hop(-1.50,.15,4.03,1.50,.32,4.05,'#ff7f1f');
  L.hop(-.35,1.05,4.28,.35,1.38,4.34,'#334155');
  chauCay(L,-2.65,4.75,1.55);chauCay(L,2.65,4.75,1.55);
  for(const x of[-1.6,1.6])L.hop(x-.65,3.26,2.3,x+.65,3.30,2.55,dem?'#fff3d0':'#ffffff',6);}};

// 6. Hành lang & Thang máy
KHO.vp_thang_may={ten:'Hành lang thang máy',kenh:'duhoc',buoi:['nhaSang','nha'],den:[0,2.95,2.2],sang:{nhaSang:1.5,nha:2.3},troi:1,loc:'sang',nui:0,thu:['tuan_sales',0,2.9,0],cam:{y:1.42,z:-1.2,hor:950},cs:.6,cw:[0,1.8,5.0],
 goi:['thang máy','hành lang','cửa thang máy','chờ thang máy','hành lang công ty','tầng văn phòng','sảnh thang máy'],
 anh(g){o_(g,0,0,600,180,'#0f172a');cu(g,'▲  08',300,90,92,'#7dff9a','T');
  o_(g,620,0,500,600,'#f8fafc');g.lineWidth=16;g.strokeStyle='#ff7f1f';g.strokeRect(632,12,476,576);cu(g,'TẦNG 8',870,96,58,'#ff7f1f','T');['• Lễ tân','• Phòng họp','• Khu làm việc','• Phòng sếp'].forEach((s,i)=>cu(g,s,870,220+i*88,42,'#334155','T',700));},
 dung(L,b){const dem=b==='nha';phongHop(L,{x:3.0,z:5.0,h:3.0,t:'#e5e7eb',s:'#cbd5e1',sm:.3,tr_:'#f8fafc'});
  // hai thang máy inox
  for(const x of[-1.25,.85]){L.hop(x-.72,0,4.88,x+.72,2.28,5.0,'#475569');L.hop(x-.64,0,4.86,x-.02,2.18,4.90,'#cbd5e1');L.hop(x+.02,0,4.86,x+.64,2.18,4.90,'#cbd5e1');
   L.hop(x-.32,2.34,4.86,x+.32,2.58,4.92,'#0f172a');bien(L,x-.30,2.36,4.85,x+.30,2.56,uv(0,0,600,180),1,'#7dff9a');}
  // bảng tầng + cây nước uống
  bien(L,-2.72,1.35,4.95,-2.12,2.08,uv(620,0,500,600),0);
  L.hop(2.15,0,4.35,2.60,.95,4.78,'#f8fafc',0,{b:1});L.tien(2.38,.95,4.56,[[.16,0],[.17,.36],[.08,.48],[.08,.56]],'#7dd3fc',0,{n:20});
  for(const x of[-1.2,1.2])L.hop(x-.55,2.96,2.1,x+.55,3.0,2.35,dem?'#fff3d0':'#ffffff',6);}};

// 7. Mặt tiền ngoài tòa nhà công ty
KHO.ngoai_cong_ty={ten:'Ngoài tòa nhà công ty',kenh:'duhoc',buoi:['sang','chieu','dem'],ngoaiTroi:1,troi:1,dx:220,thu:['meo_cam',0,2.75,0],cam:{y:1.45,z:-1.7,hor:990},hat:{sang:['canh'],chieu:['canh'],dem:['dom']},den:[0,2.8,3.6],sang:{dem:2.0},quang:{dem:[[-1.8,2.5,4.8,1.5,'255,210,120'],[1.8,2.5,4.8,1.5,'255,210,120'],[0,3.2,5.6,2.2,'255,160,60']]},
 goi:['ngoài công ty','ngoài văn phòng','trước công ty','cổng công ty','tòa nhà công ty','trước tòa nhà','mặt tiền công ty','đến công ty','tan làm','về công ty','trước sảnh'],
 anh(g){o_(g,0,0,1500,300,'#1e293b');g.lineWidth=18;g.strokeStyle='#ff8c24';g.strokeRect(14,14,1472,272);cu(g,'MÉO CAM STUDIO',750,124,126,'#ff9f1c','T');cu(g,'TÒA NHÀ VĂN PHÒNG',750,232,54,'#ffffff','T',700);},
 dung(L,b){const T=b==='dem';datNen(L,'#a8aeb8',11,-1.6,22,.3);L.hop(-2.6,0,-1.6,2.6,.04,5.4,'#cbd5e1',.3);
  // tòa nhà kính hiện đại
  L.hop(-5.5,0,6.2,5.5,7.2,10.5,'#e2e8f0',.5);
  for(let r=0;r<4;r++)for(let i=-4;i<=4;i++){const l=T&&((i*3+r*5)%2===0);L.hop(i*1.12-.44,2.85+r*1.02,6.12,i*1.12+.44,3.62+r*1.02,6.20,l?'#ffd98a':'#7dd3fc',l?6:0);}
  // sảnh cửa kính tầng trệt
  L.hop(-2.2,0,5.9,2.2,2.45,6.25,'#1e293b');L.hop(-1.85,0,5.88,1.85,2.22,5.92,T?'#ffe6a8':'#bae6fd',T?6:0);L.hop(-.03,0,5.86,.03,2.22,5.93,'#334155');
  L.hop(-2.6,2.42,5.55,2.6,2.62,6.35,'#334155');
  L.hop(-2.35,2.65,5.76,2.35,3.42,5.88,'#1e293b');bien(L,-2.31,2.69,5.72,2.31,3.38,uv(0,0,1500,300),T?1:0,'#fff');
  // cây xanh + xe máy đậu lệch hai bên
  cayTan(L,-3.7,4.9,{h:2.5,r:1.2,s:11});cayTan(L,3.8,5.0,{h:2.6,r:1.3,s:22});
  chauCay(L,-2.45,5.4,1.1);chauCay(L,2.45,5.4,1.1);
  xeMay(L,2.95,3.9,'#e08a2c',.92,-1);xeMay(L,-3.1,4.0,'#3f7fd0',.92,1);}};

// 8. Sân thượng / Ban công công ty
KHO.san_thuong_cty={ten:'Sân thượng công ty',kenh:'duhoc',buoi:['chieu','sang','dem'],ngoaiTroi:1,troi:1,dx:420,thu:['vy_content',-.4,2.8,-.2],cam:{y:1.45,z:-1.5,hor:990},hat:{sang:['canh'],chieu:['canh'],dem:['dom']},den:[0,2.7,3.8],sang:{dem:2.0},quang:{dem:[[-1.6,2.4,4.2,1.2,'255,205,120'],[1.6,2.4,4.2,1.2,'255,205,120']]},
 goi:['sân thượng','ban công','ban công công ty','sân thượng công ty','giờ giải lao','trên sân thượng','rooftop'],
 dung(L,b){const T=b==='dem';datNen(L,'#b8bec6',8,-1.6,9,.3);
  // lan can sắt kính nhìn ra trời
  L.hop(-5.5,0,5.1,5.5,.30,5.3,'#94a3b8');L.hop(-5.5,1.02,5.16,5.5,1.08,5.24,'#334155');
  for(let x=-5;x<=5;x+=1.25)L.hop(x-.04,.30,5.16,x+.04,1.02,5.24,'#334155');
  // dàn đèn dây phía trên
  L.ong([-3.2,2.75,4.2],[3.2,2.75,4.2],.012,.012,'#1e293b',0,6);
  for(let i=-4;i<=4;i++)L.mem(i*.68,2.62,4.2,.06,.06,.06,T?'#fff0a8':'#fde68a',T?6:0,1);
  // bàn cafe nhỏ hai bên, giữa thoáng
  ban(L,-2.15,4.25,.80,.55,.68,'#a8713f');ban(L,2.15,4.25,.80,.55,.68,'#a8713f');
  chauCay(L,-3.0,4.65,1.2);chauCay(L,3.0,4.65,1.2);chauCay(L,-1.25,4.78,.85);chauCay(L,1.25,4.78,.85);}};

// 9. Bãi / Hầm gửi xe công ty
KHO.ham_xe_cty={ten:'Hầm gửi xe công ty',kenh:'duhoc',buoi:['nha','nhaSang'],den:[0,2.75,2.2],sang:{nha:2.1,nhaSang:1.6},troi:1,loc:'dem',nui:0,thu:['bao_ve_cty',-.7,2.9,-.2],cam:{y:1.4,z:-1.4,hor:960},
 goi:['hầm xe','bãi xe','gửi xe','chỗ gửi xe','hầm gửi xe','bãi gửi xe','nhà xe công ty','bãi xe công ty','lấy xe'],
 anh(g){o_(g,0,0,1200,260,'#1e293b');o_(g,16,16,1168,228,'#0f172a');cu(g,'GỬI XE NHÂN VIÊN',600,104,84,'#ffd35a','T');cu(g,'VUI LÒNG QUẸT THẺ · CHẠY CHẬM',600,196,42,'#fff','T',700);},
 dung(L){phongHop(L,{x:3.8,z:5.6,h:2.9,t:'#64748b',s:'#475569',sm:13,tr_:'#475569'});
  bien(L,-1.6,2.12,5.52,1.6,2.72,uv(0,0,1200,260),1,'#fff');
  // hai cột bê tông kẻ vàng đen hai bên
  for(const x of[-2.55,2.55]){L.hop(x-.24,0,3.6,x+.24,2.9,4.08,'#94a3b8');for(let y=.2;y<1.1;y+=.22)L.hop(x-.25,y,3.58,x+.25,y+.11,4.10,((y*10|0)%2)?'#1e293b':'#ffd035');}
  // xe máy xếp hai bên
  xeMay(L,-2.15,4.55,'#d8453a',.95,1);xeMay(L,-1.25,4.95,'#3f7fd0',.95,1);
  xeMay(L,2.15,4.55,'#ff8c24',.95,-1);xeMay(L,1.25,4.95,'#4caf6a',.95,-1);
  for(const x of[-1.6,1.6])L.hop(x-.65,2.85,2.2,x+.65,2.89,2.45,'#f8fafc',6);}};

// 10. Quán cà phê / Trà đá vỉa hè cạnh công ty
KHO.quan_tra_da={ten:'Quán trà đá vỉa hè',kenh:'duhoc',buoi:['sang','chieu','dem'],ngoaiTroi:1,troi:1,dx:650,thu:['ba_tra_da',-.55,2.85,-.2],cam:{y:1.35,z:-1.55,f:1250,hor:985},hat:{sang:['canh'],chieu:['canh'],dem:['dom']},den:[0,2.6,3.8],sang:{dem:2.0},quang:{dem:[[0,2.2,4.4,1.6,'255,200,110']]},
 sanKhau:{macDinh:'quan_nuoc',ngoi:[{x:-.78,z:3.25,yaw:-.52},{x:.78,z:3.25,yaw:.52},{x:0,z:3.48,yaw:0}],camRong:{x:0,y:1.30,z:-1.65,f:1220,hor:985}},
 goi:['trà đá','quán trà đá','vỉa hè','cà phê vỉa hè','quán nước gần công ty','cổng sau công ty','ngồi trà đá','chém gió'],
 anh(g){o_(g,0,0,1200,260,'#1f8a5a');o_(g,14,14,1172,232,'#156c45');cu(g,'CÀ PHÊ · TRÀ ĐÁ',600,104,96,'#ffe08a','T');cu(g,'BÁNH MÌ · HƯỚNG DƯƠNG · NGHỈ TRƯA',600,198,42,'#fff','T',700);},
 dung(L,b){const T=b==='dem';datNen(L,'#b4b8c0',10,-1.6,14,.3);
  // tường quán phía sau
  L.hop(-4.2,0,5.2,4.2,3.1,6.2,'#e8d4b0',1);L.hop(-2.4,2.15,5.12,2.4,2.85,5.20,'#1f8a5a');bien(L,-2.36,2.19,5.11,2.36,2.81,uv(0,0,1200,260),T);
  // quầy nước sát tường + bàn trà đá trung tâm có cốc trà & đĩa hướng dương để 2-3 người ngồi uống nước trò chuyện
  L.hop(-1.55,0,4.35,1.55,.84,4.95,'#a8713f',3,{b:1});voi(L,-.55,.84,4.55,.10,'#38bdf8',{h:.22});voi(L,.55,.84,4.55,.08,'#ff8c24',{h:.18});
  ban(L,0,2.72,1.15,.62,.54,'#3f7fd0');
  voi(L,-.30,.54,2.70,.042,'#bae6fd',{h:.11});voi(L,.30,.54,2.70,.042,'#bae6fd',{h:.11});voi(L,0,.54,2.68,.09,'#fef3c7',{h:.03});
  for(const x of[-.78,.78])ghe(L,x,3.26,{c:'#e2483a',m:0,h:.36,w:.34});
  ban(L,-2.25,4.1,.70,.48,.44,'#3f7fd0');ban(L,2.25,4.1,.70,.48,.44,'#3f7fd0');
  cayTan(L,-4.0,4.8,{h:2.6,r:1.3,s:31});cayTan(L,4.1,4.8,{h:2.7,r:1.3,s:42});}};
