// MÁY TỰ VẼ THÊM: đọc khối "VẼ ĐỒ" và "VẼ CẢNH" trong kịch bản, dựng thành hình khối. Không chạy mã lạ, chỉ nhận vài lệnh vẽ.
const SO_=/[-+]?\d+(?:[.,]\d+)?/g,MAU_=/#[0-9a-f]{6}\b/gi,kep2=(v,a,b)=>Math.max(a,Math.min(b,v));
const tenMon=(cho,ng)=>Object.values(MON).filter(m=>m.cho===cho&&(ng===undefined||!!m.ngoai===ng)).map(m=>m.ten).join(', ');
const HUONG_NGUOI=()=>`Bạn KHÔNG phải vẽ. Phần mềm có sẵn các bộ phận dựng đẹp, bạn chỉ TẢ người đó bằng đúng một dòng, phần mềm tự ghép:
VẼ NGƯỜI: tên kiểu người = người gốc, áo loại màu, quần hoặc váy màu, tóc kiểu màu, mũ màu, chi tiết khác

Người gốc, chọn MỘT, hợp giới tính và tuổi: bạn nam, bạn nữ, nam du học sinh, nữ du học sinh, anh tư vấn, cô giáo, chú hàng xóm (trung niên), cô hàng xóm (trung niên), bố quê, bà chủ nhà, ông (già), bà (già), bé trai, bé gái.
Áo: áo thun, sơ mi, sơ mi kẻ caro, áo sọc, áo khoác, vest, sơ mi cà vạt, áo hoa, áo bà ba, áo dài, áo phản quang, áo thể thao, áo lính, áo cà sa, áo cổ trang, áo siêu nhân.
Tóc: tóc xù, tóc chải, tóc búi, tóc dài, tóc búi cao, hói, đầu trọc.
Trên đầu, tối đa một thứ: ${Object.values(MU_).map(m=>m.ten).join(', ')}.
Chi tiết khác, chỉ khi cần: tạp dề, đeo kính, có ria, râu ngắn, râu dài, béo, gầy, cao lớn, da ngăm.
Màu viết ngay sau món đó bằng tên màu hoặc mã #rrggbb. Chọn trang phục để người xem nhìn vào biết ngay người đó làm nghề gì.`,MAU_NGUOI=`VẼ NGƯỜI: người nuôi ong = chú hàng xóm, áo khoác #f4f0e0, quần trắng, mũ rơm vàng nhạt, có ria
VẼ NGƯỜI: cô bán trà sữa = bạn nữ, áo thun hồng, tạp dề #7a4a2c, tóc búi nâu, mũ lưỡi trai hồng, quần đen`;
const HUONG_VE=()=>`Bạn KHÔNG phải vẽ. Phần mềm có sẵn các món dựng đẹp, bạn chỉ CHỌN TÊN MÓN và MÀU, phần mềm tự xếp chỗ.

BỐI CẢNH viết như sau, mỗi mục một dòng, thiếu mục nào cũng được:
VẼ CẢNH: tên cảnh | trong nhà hoặc ngoài trời | sáng, chiều hoặc đêm | tường #màu | sàn #màu gạch, gỗ, trơn, cỏ hoặc đất
biển: "TÊN BIỂN HIỆU" #màu           (chỉ khi nơi đó có biển, tối đa 20 chữ cái)
sau: hai hoặc ba món đứng sát tường sau, món quan trọng nhất ở giữa
tường: một hoặc hai món treo tường    (chỉ trong nhà)
bên: một hoặc hai món ở hai bên
trần: một món treo trần               (chỉ trong nhà)

Món đứng TRONG NHÀ: ${tenMon('san',false)}.
Món TREO TƯỜNG: ${tenMon('tuong')}. Bảng giá, bảng đen, áp phích ghi được chữ: bảng giá "THỰC ĐƠN".
Món TREO TRẦN: ${tenMon('tran')}.
Món NGOÀI TRỜI: ${tenMon('san',true)}, thùng rác, sân khấu, thùng hàng, ghế chờ.
Đổi màu một món thì ghi màu ngay sau tên: sô pha #a83a4a.
Màu tường phải SÁNG và nhạt. Chọn món đúng với nơi đó, người xem nhìn vào là biết ngay đang ở đâu.

ĐỒ CẦM TAY viết đúng một dòng:
VẼ ĐỒ: tên đồ | khuôn: tên khuôn | màu: #màu_chính #màu_phụ | chữ: "CHỮ IN TRÊN ĐỒ"
Khuôn là một trong: ${Object.keys(KHUON).join(', ')}. Chọn khuôn có dáng giống món đó nhất. Chữ chỉ ghi khi món thật có chữ, tối đa 10 chữ cái.`;
const MAU_VE=`VẼ CẢNH: tiệm trà | trong nhà | sáng | tường #f0e2c4 | sàn #a8683a gỗ
biển: "TIỆM TRÀ" #3f7a4a
sau: quầy pha chế, bàn cà phê
tường: bảng giá "TRÀ NGON"
bên: chậu cây, kệ hàng
trần: đèn lồng

VẼ CẢNH: bờ hồ | ngoài trời | chiều | sàn #7fae5a cỏ
sau: cây hoa, ghế đá, cột đèn
bên: bụi cây, hàng rào

VẼ ĐỒ: hộp sữa | khuôn: hộp | màu: #ffffff #4fa3d8 | chữ: "SỮA"
VẼ ĐỒ: củ gừng | khuôn: quả dài | màu: #d8a860 #c8904a`;
function khoiVe(L,cmd,l,A,o={}){l=l.replace(/#([0-9a-f])([0-9a-f])([0-9a-f])(?![0-9a-f])/gi,'#$1$1$2$2$3$3');const t=l.replace(/"[^"]*"/g,' '),c=(t.match(MAU_)||[]).map(x=>x.toLowerCase()),n=(t.replace(MAU_,' ').match(SO_)||[]).map(x=>parseFloat(x.replace(',','.'))),m=v=>v/100,mau_=c[0]||'#c9b8a0',du=k=>n.length>=k&&n.every(Number.isFinite);if(n.some(v=>Math.abs(v)>3000))return 0;
 if(o.canh&&/^(hộp|cầu|trụ|nón|chữ|đồ)$/.test(cmd)){const D=cmd==='đồ',x=n[0],y=D?0:n[1],z=D?n[1]:n[2],w=D?40:cmd==='hộp'||cmd==='chữ'?Math.abs(n[3])/2:Math.abs(n[3]),y0=D?0:cmd==='trụ'||cmd==='nón'?y:y-(cmd==='hộp'?Math.abs(n[4])/2:Math.abs(n[4]??n[3])),y1=D?90:cmd==='trụ'||cmd==='nón'?y+n[4]:2*y-y0;if(z<345&&y1>18&&y0<215&&x-w<(z<200?130:85)&&x+w>-(z<200?130:85))return 1;} // chừa chỗ cho nhân vật và ống kính
 const b=(x0,y0,z0,x1,y1,z1)=>{if(o.canh&&y0<1.5&&y1>.15&&Math.max(x1-x0,z1-z0)>.15&&L.b.length<40)L.b.push([[x0,y0,z0],[x1,y1,z1]]);};
 if(cmd==='hộp'&&du(6)){const[x,y,z,w,h,d]=n.map(m),[a,e,f]=[w,h,d].map(v=>Math.max(.004,Math.abs(v))/2);L.hop(x-a,y-e,z-f,x+a,y+e,z+f,mau_,/gỗ/.test(l)?3:/gạch/.test(l)?.5:/vải/.test(l)?4:0);b(x-a,y-e,z-f,x+a,y+e,z+f);return 1;}
 if(cmd==='cầu'&&du(4)){const[x,y,z,r1,r2=r1,r3=r1]=n.map(m);L.mem(x,y,z,...[r1,r2,r3].map(v=>Math.max(.004,Math.abs(v))),mau_,/sáng/.test(l)?6:0,1);b(x-r1,y-r2,z-r3,x+r1,y+r2,z+r3);return 1;}
 if((cmd==='trụ'||cmd==='nón')&&du(5)){const[x,y,z,r,h]=n.map(m),R=Math.max(.004,Math.abs(r));L.tien(x,y,z,cmd==='nón'?[[0,0],[R,.0001],[.002,h]]:[[0,0],[R,.0001],[R,h],[0,h+.0001]],mau_,/sáng/.test(l)?6:0,{n:24});b(x-R,y,z-R,x+R,y+h,z+R);return 1;}
 if(cmd==='ống'&&du(7)){const[x,y,z,a,e,f,r,r2=r]=n.map(m);L.ong([x,y,z],[a,e,f],Math.max(.003,Math.abs(r)),Math.max(.002,Math.abs(r2)),mau_,/gỗ/.test(l)?3:0,12);return 1;}
 if(cmd==='chữ'&&du(5)){const[x,y,z,w,h]=n.map(m),s=(l.match(/"([^"]*)"/)||[,''])[1].slice(0,28),ti=Math.abs(w/h)||1,u=A(g=>{g.fillStyle=c[1]||'#fffdf4';g.fillRect(0,0,256,256);g.save();g.translate(128,128);g.scale(1/Math.max(1,ti),1/Math.max(1,1/ti));let q=170;g.font=`900 ${q}px T,"Noto Sans CJK TC"`;const W_=g.measureText(s).width,mx=236*Math.max(1,ti);if(W_>mx)q*=mx/W_;q=Math.min(q,190*Math.max(1,1/ti));g.font=`900 ${q}px T,"Noto Sans CJK TC"`;g.fillStyle=c[0]||'#2a1c38';g.fillText(s,0,6);g.restore();});const a=Math.abs(w)/2,e=Math.abs(h)/2;L.hop(x-a,y-e,z,x+a,y+e,z+.012,c[1]||'#fffdf4');mpA(L,x-a,y-e,z-.004,x+a,y+e,u);return 1;}
 if(o.canh){if(cmd==='cửa sổ'&&du(4)){const[x,y,w,h]=n.map(m);cuaSo(L,x,y-Math.abs(h)/2,o.sau??4.995,Math.abs(w),Math.abs(h),{sang:o.dem?0:0,k:'#8a5a3a'});return 1;}
  if(cmd==='đồ'){const id=timDo((l.match(/"([^"]*)"/)||l.match(/^đồ\s+([^\d-]+)/i)||[,''])[1]);if(id&&du(2)){const[x,z]=n.map(m),q=(n[2]||0)*Math.PI/180,cs=Math.cos(q),sn=Math.sin(q),P=new Luoi();VAT[id].ve(P,A);const D=VAT[id],up=D.cam==='dat'||D.cam==='keo'?0:.62,k=D.cam==='dat'?1:1;for(let i=0;i<P.v.length;i+=12){const[a,e,f]=P.v.slice(i,i+3),[p,r,s]=P.v.slice(i+3,i+6);P.v[i]=x+(a*cs+f*sn)*k;P.v[i+1]=e*k+up;P.v[i+2]=z+(-a*sn+f*cs)*k;P.v[i+3]=p*cs+s*sn;P.v[i+5]=-p*sn+s*cs;}for(let i=0;i<P.v.length;i++)L.v.push(P.v[i]);b(x-.4,0,z-.3,x+.4,.8,z+.3);return 1;}return id?0:'chưa có';}
  if(cmd==='cây'&&du(2)){const[x,z,h=2.6]=n.map(m);cayTan(L,x,z,{h:kep2(h*.62,.6,4),r:kep2(h*.34,.3,2),n:60});return 1;}
  if(cmd==='nhà'&&du(4)){const[x,z,w,h]=n.map(m);nha3(L,{x,z,w:kep2(Math.abs(w),1,7),d:2.2,h:kep2(Math.abs(h)*.62,1,3),cao:kep2(Math.abs(h)*.38,.4,1.6),tuong:c[0]||'#ecca86',mai:c[1]||'#b9573c',hien:.35,cot:2});cuaGo(L,x,z,.85,1.55,'#8a4f2c');for(const s of[-1,1])if(w>2.4)cuaSo(L,x+s*w*.3,.75,z,.6,.7,{sang:o.dem});return 1;}}
 return 0;}
const LENH_VE=/^(hộp|cầu|trụ|nón|ống|chữ|cửa sổ|đồ|cây|nhà)(?=\s|"|$)|^(biển|sau|sàn|tường|bên|hai bên|trần|treo|nền)(?=\s*[:：])/i,maBam=s=>{let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36);};
// tách các khối VẼ ra khỏi kịch bản, đăng ký vào kho. Trả {con: kịch bản còn lại, ten: [...], loi: [...]}
function docVe(s){for(const k in NGHE_TU)delete NGHE_TU[k];for(const k of Object.keys(VAI))if(VAI[k].tu)delete VAI[k];const nguoi=[];s=s.normalize('NFC').replace(/^[ \t]*VẼ\s+NGƯỜI\s*[:：]\s*([^=|\n]{1,40})[=|]([^\n]{3,300})$/gimu,(_,t,m)=>{t=bo(t).replace(/["'<>]/g,'');NGHE_TU[t]=m.replace(/\|/g,',').trim();nguoi.push(t);return'';});for(const k of Object.keys(VAT))if(VAT[k].tu)delete VAT[k];for(const k of Object.keys(KHO))if(KHO[k].tu){delete KHO[k];delete NOI_[k];}const loi=[],ten=[],D=s.split(/\r?\n/);let b=null;const B=[];
 for(let i=0;i<D.length;i++){const l=D[i].trim().replace(/^(?:[-•*]\s+)/,''),m=l.match(/^VẼ\s+(ĐỒ|CẢNH)\s*:\s*(.+)$/i);if(m){b={loai:/cảnh/i.test(m[1])?'canh':'do',dau:m[2].split('|').map(x=>x.trim()),L:[],n:i};B.push(b);D[i]='';continue;}if(!b)continue;if(!l||l.startsWith('#')&&!/^#[0-9a-f]{6}/i.test(l)){D[i]='';continue;}const c=l.normalize('NFC').match(LENH_VE);if(c){if(b.L.length<140)b.L.push([(c[1]||c[2]).toLowerCase(),l.normalize('NFC'),i]);D[i]='';}else b=null;}
 for(const b of B){const t=(b.dau[0]||'').normalize('NFC').toLowerCase().replace(/["'<>]/g,'').slice(0,40),y=b.dau.slice(1).join(' | ').toLowerCase();const mau2=(y.match(/#[0-9a-f]{6}\b/g)||[]),chu=(b.dau.slice(1).join(' | ').match(/["“]([^"”]{1,24})["”]/)||[])[1],kn=b.loai==='do'&&!b.L.length&&t&&timKhuon(y),cu_=b.L.some(x=>!LENH_KHUON.test(x[1]));
  if(kn){const K=KHUON[kn],ma='tu_'+maBam(t+y);ten.push({loai:'do',ten:t,id:ma});vat(ma,t,[t.replace(/^(cái|chiếc|con|cây|quả|tờ|bộ|đôi|tấm|bức) /,'')].filter(x=>x.length>2),CAM_(y)||K.cam,(L,A)=>K.ve(L,A,mau2,chu),{tu:1});continue;}
  if(b.loai==='canh'&&t&&!cu_&&b.L.length){const ng=/ngoài/.test(y),ma='tu_'+maBam(t+b.dau.join()+b.L.map(x=>x[1]).join()),m=k=>(y.match(new RegExp(k+'\\s*:?\\s*(#[0-9a-f]{6})'))||[])[1];if(xepPhong({ngoai:ng,L:b.L.map(x=>x[1])}).mon.length){ten.push({loai:'canh',ten:t,id:ma});const B=ng?['sang','chieu','dem']:['nhaSang','nha'],w=/đêm|tối/.test(y)?(ng?'dem':'nha'):/chiều|hoàng hôn/.test(y)&&ng?'chieu':B[0];taoCanh(ma,{ten:t[0].toUpperCase()+t.slice(1),ngoai:ng,buoi:[w,...B.filter(x=>x!==w)],tuong:m('tường'),san:m('sàn'),kieu:(y.match(/sàn[^|]*/)||[''])[0],L:b.L.map(x=>x[1])},{tu:1,kenh:'tu'});NOI_[ma]=[t];continue;}}
  // bản vẽ kiểu cũ (tự tính toạ độ): kho đã có món đó thì dùng kho
  if(t&&cu_&&(b.loai==='do'?timDo(t):(q=>q&&!q.gan)(timNoi(t))))continue;
  if(!t||b.L.length<2){loi.push(`Dòng ${b.n+1}: bản vẽ "${b.dau[0]||''}" trống`);continue;}
  const thu=new Luoi(),gia=()=>[0,0,1,1],opt={canh:b.loai==='canh'};let hong=0;for(const[c,l,i]of b.L){let k=0;try{k=khoiVe(thu,c,l,gia,opt);}catch(e){k=0;}if(k!==1)hong++;}if(hong>b.L.length*.5){loi.push(`Dòng ${b.n+1}: bản vẽ "${t}" sai dạng, chưa dùng được`);continue;}
  const ma='tu_'+maBam(t+b.dau.join()+b.L.map(x=>x[1]).join());ten.push({loai:b.loai,ten:t,id:ma});
  if(b.loai==='do'){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<thu.v.length;i+=12){x0=Math.min(x0,thu.v[i]);x1=Math.max(x1,thu.v[i]);y0=Math.min(y0,thu.v[i+1]);y1=Math.max(y1,thu.v[i+1]);}const cam=/đặt|đất|sàn/.test(y)?'dat':/hai/.test(y)?'hai':/dài/.test(y)?'dai':/xách/.test(y)?'xach':'mot',to=Math.max(x1-x0,y1-y0),mx={mot:.42,hai:.62,dai:1.5,xach:.62,dat:2.2}[cam],mn={mot:.14,hai:.22,dai:.6,xach:.28,dat:.3}[cam];
   vat(ma,t,[t.replace(/^(cái|chiếc|con|cây|quả|tờ|bộ|đôi|tấm|bức) /,'')].filter(x=>x.length>2),cam,(L,A)=>{for(const[c,l]of b.L)try{khoiVe(L,c,l,A);}catch(e){}},{tu:1,co:to>mx?mx/to:to<mn?mn/to:1});}
  else{const ngoai=/ngoài/.test(y),buoi=/đêm|tối/.test(y)?'dem':/chiều|hoàng hôn/.test(y)?'chieu':'sang',tg=(y.match(/tường\s*(#[0-9a-f]{6})/)||[,'#eadfc8'])[1],sn=(y.match(/sàn\s*(#[0-9a-f]{6})/)||[,ngoai?'#7a9a5a':'#c9a27a'])[1],kieu=/gạch/.test(y)?.3:/gỗ/.test(y)?2:/cỏ|đất/.test(y)?13:0,co_=/cỏ/.test(y);
   KHO[ma]={tu:1,ten:t[0].toUpperCase()+t.slice(1),kenh:'tu',buoi:ngoai?[buoi]:[buoi==='dem'?'nha':'nhaSang'],ngoaiTroi:ngoai?1:0,troi:1,lang:ngoai&&co_?1:0,nui:ngoai?undefined:0,loc:buoi,dx:(ma.charCodeAt(4)*37)%1500,den:[.5,2.7,1.6],sang:ngoai?(buoi==='dem'?{dem:1.4}:undefined):buoi==='dem'?2.4:1.6,cs:.4,thu:['nam',0,2.75,-.1],cam:ngoai?{y:1.45,z:-1.6,hor:985}:{y:1.4},hat:ngoai?(buoi==='dem'?['dom']:['canh']):['bui'],
    anh(g){this.ve_=g;},dung(L){const S_=this,g=S_.ve_,A=f=>{const i=(S_.o_=(S_.o_||0)+1)-1,x=(i%8)*256,y=((i/8|0)%8)*256;if(g){g.save();g.translate(x,y);g.beginPath();g.rect(0,0,256,256);g.clip();g.textAlign='center';g.textBaseline='middle';f(g);g.restore();}return[(x+2)/2048,(y+2)/2048,(x+254)/2048,(y+254)/2048];};S_.o_=0;
     if(ngoai){datNen(L,sn,9,-1.6,14,kieu||13);if(co_)thamCo(L,-8,8,3.4,12,3600,{hoa:.03});}else phongHop(L,{x:2.7,z:5,h:3,t:tg,s:sn,sm:kieu,tr_:mix(tg,'#ffffff',.5)});
     for(const[c,l]of b.L)try{khoiVe(L,c,l,A,{canh:1,dem:buoi==='dem',sau:ngoai?6:4.995});}catch(e){}if(!ngoai)for(const x of[-1.2,1.2])if(buoi!=='dem')L.hop(x-.5,2.96,1.9,x+.5,3.0,2.15,'#ffffff',6);}};NOI_[ma]=[t];}}
 for(const t of nguoi)ten.push({loai:'nguoi',ten:t,id:ghepVai(t,t).id});if(typeof dongBoDiaDiem==='function')dongBoDiaDiem();return{con:D.join('\n'),ten,loi};}
// câu lệnh nhờ AI vẽ những thứ còn thiếu
const lenhVe=(T,truyen='')=>`Bạn là người dựng cảnh cho phim hoạt hình. Hãy dựng những thứ sau:
${T.map(x=>`- ${{canh:'CẢNH',do:'ĐỒ',nguoi:'NGƯỜI'}[x.loai]}: ${x.ten}${x.bu?` (buổi ${x.bu})`:''}`).join('\n')}
${truyen?`\nDùng trong câu chuyện: ${truyen.slice(0,600)}\n`:''}
${T.every(x=>x.loai==='nguoi')?HUONG_NGUOI():HUONG_VE()+(T.some(x=>x.loai==='nguoi')?'\n\nNGƯỜI:\n'+HUONG_NGUOI():'')}

VÍ DỤ ĐÚNG DẠNG:
${T.every(x=>x.loai==='nguoi')?MAU_NGUOI:MAU_VE+(T.some(x=>x.loai==='nguoi')?'\n'+MAU_NGUOI:'')}

Giữ đúng tên như danh sách cần dựng. Chỉ dùng tên món có trong danh sách của phần mềm. CHỈ trả về các khối VẼ trong MỘT khối mã, không giải thích.`;
// lấy một bản vẽ từ câu trả lời của AI, ép đúng tên đã hỏi. Sai dạng thì trả null
function nhanVe(tl,x){if(x.loai==='nguoi'){const M=[...String(tl||'').normalize('NFC').matchAll(/VẼ\s+NGƯỜI\s*[:：]\s*([^=|\n]{1,60})[=|]([^\n]{3,300})/giu)].map(m=>[bo(m[1]),m[2].replace(/[|;]/g,',').replace(/[*`]/g,'').trim()]),k=M.find(m=>m[0]===x.ten)||M[0];return k&&docTa(k[1]).n>=2?`VẼ NGƯỜI: ${x.ten} = ${k[1].slice(0,220)}`:null;}const D=String(tl||'').normalize('NFC').split(/\r?\n/).map(l=>l.trim().replace(/^(?:[-•*>]\s+|\d+[.)]\s+|\*\*)/,'').replace(/\*\*$/,'').trim());let dau=null;const ra=[];
 for(const l of D){const m=l.match(/^VẼ\s+(ĐỒ|CẢNH)\s*:\s*(.+)$/i);if(m)ra.push(dau=[/cảnh/i.test(m[1])?'canh':'do',m[2].split('|').map(s=>s.trim()),[]]);else if(dau&&LENH_KHUON.test(l))dau[2].push(l.slice(0,160));}
 const q=ra.find(r=>r[0]===x.loai&&r[1][0].toLowerCase()===x.ten)||ra.find(r=>r[0]===x.loai);if(!q)return null;const y=q[1].slice(1).join(' | ');
 // AI hay chép cả buổi vào biển hiệu: "TIỆM TRÀ ĐÊM" -> "TIỆM TRÀ"
 if(!/(đêm|tối|sáng|chiều)$/.test(x.ten))q[2]=q[2].map(l=>/^biển/i.test(l)?l.replace(/\s+(BUỔI\s+)?(ĐÊM|TỐI|SÁNG|CHIỀU)(?=\s*["”])/iu,''):l);
 if(x.loai==='do')return timKhuon(y.toLowerCase())?`VẼ ĐỒ: ${x.ten} | ${y}`:null;
 return xepPhong({ngoai:/ngoài/i.test(y),L:q[2]}).mon.length>=2?`VẼ CẢNH: ${x.ten} | ${y}\n${q[2].slice(0,8).join('\n')}`:null;}
// AI bận thì máy tự ghép mẫu chung, lúc nào cũng có hình dùng được
const DOAN_KHUON=[[/^(con|chú) /,'thú'],[/chai|bình|lọ nước/,'chai'],[/lọ|hũ|hộp thuốc/,'lọ'],[/cốc|ly|tách/,'cốc'],[/bát|tô|nồi|chè|cháo|phở|bún|mì/,'bát'],[/đĩa|bánh|cơm|món|thịt|xôi/,'đĩa'],[/thẻ|vé|phiếu|bưu thiếp/,'thẻ'],[/tờ|giấy|đơn|bản|thực đơn/,'tờ'],[/sách|vở|sổ|cuốn|quyển/,'sách'],[/gậy|cán|sào|cột|giáo/,'gậy'],[/máy|đài|điều khiển|điện/,'máy'],[/củ|dưa|cà/,'quả dài'],[/quả|trái|viên/,'quả tròn'],[/bó|nắm|rau|lúa|hành/,'bó'],[/vải|chăn|khăn|gối|chiếu/,'vải'],[/quả cầu|bóng/,'cầu'],[/thùng|xô|chậu/,'thùng'],[/túi|bịch|bao|giỏ/,'túi'],[/cái |chiếc /,'dụng cụ']];
function veMau(x){if(x.loai==='nguoi'){const h=parseInt(maBam(x.ten),36)>>>0,M=['đỏ','cam','xanh lá','xanh dương','tím','hồng','xanh ngọc'],nu=/(^|\s)(nữ|cô|chị|bà|mẹ|thím|dì)(\s|$)/.test(x.ten);return`VẼ NGƯỜI: ${x.ten} = ${/già|cụ|lão|ông/.test(x.ten)?nu?'bà':'ông':/bác|chú|cô|thím/.test(x.ten)?nu?'cô hàng xóm':'chú hàng xóm':nu?'bạn nữ':'bạn nam'}, ${['sơ mi','áo khoác','áo thun','sơ mi kẻ caro'][h%4]} ${M[(h>>3)%7]}, quần ${['đen','xanh đậm','nâu'][(h>>6)%3]}`;}const s=maBam(x.ten).charCodeAt(1)%7;if(x.loai==='do'){const k=(DOAN_KHUON.find(d=>d[0].test(x.ten))||[0,'hộp'])[1];return`VẼ ĐỒ: ${x.ten} | khuôn: ${k} | màu: ${VUI[s]} ${nhat(VUI[s],.6)}${/hộp|túi|thùng|tờ|sách/.test(k)?` | chữ: "${x.ten.replace(/^(cái|chiếc|quyển|tờ|cuốn) /,'').toUpperCase().slice(0,12)}"`:''}`;}
 const ng=/bãi|đường|sân|đồi|núi|rừng|vườn|cánh đồng|bờ|cầu|đảo|làng|phố|ngõ|hồ|suối|thác/.test(x.ten),tiem=/tiệm|quán|cửa hàng|hiệu|sạp|trung tâm|công ty|trạm|nhà hàng|siêu thị|shop/.test(x.ten);
 return ng?`VẼ CẢNH: ${x.ten} | ngoài trời | ${x.bu||'sáng'} | sàn #7fae5a ${/phố|đường|sân|cầu|ngõ/.test(x.ten)?'gạch':'cỏ'}\nsau: cây, ghế đá, cây\nbên: bụi cây, cột đèn`:`VẼ CẢNH: ${x.ten} | trong nhà | ${x.bu||'sáng'} | tường ${nhat(VUI[s],.72)} | sàn #c98c50 gỗ\n${tiem?`biển: "${x.ten.toUpperCase().slice(0,22)}" ${VUI[s]}\nsau: kệ hàng, quầy, kệ hàng\nbên: chậu cây, ghế chờ`:'sau: tủ, bàn dài\ntường: cửa sổ, tranh\nbên: chậu cây, ghế chờ'}`;}
// bỏ một bản vẽ khỏi kịch bản
function xoaVe(s,loai,ten){let bo_=0;return s.split(/\r?\n/).filter(l=>{const t=l.trim().normalize('NFC'),m=t.match(/^VẼ\s+(ĐỒ|CẢNH)\s*:\s*([^|]+)/i),ng=t.match(/^VẼ\s+NGƯỜI\s*[:：]\s*([^=|]+)/iu);if(ng){bo_=0;return!(loai==='nguoi'&&bo(ng[1])===ten);}if(m){bo_=(/cảnh/i.test(m[1])?'canh':'do')===loai&&m[2].trim().toLowerCase()===ten;return!bo_;}if(bo_&&(LENH_VE.test(t)||LENH_KHUON.test(t)))return false;if(t)bo_=0;return true;}).join('\n').trimEnd();}
