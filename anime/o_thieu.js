// VẼ TAY: ô chưa có hình hợp. Máy hỏi AI: trong kho có hình nào đúng ý không; không có thì chọn đồ vật hoặc nơi chốn để trang tự ghép hình mới (net_but.js).
// AI chỉ chọn tên, không vẽ. o: {hop, o(): các ô thiếu, kho(): {names, meta}, dung(): hình đã dùng, dat(ô, tên hình), them(tên, meta), api}
window.OThieu=o=>{let dang=0,hen=0,ly='';const hoi=new Set(),xong=[],kh=x=>x.big+'|'+x.say,el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
 const nut=(t,f,c)=>{const b=el('button',c||'btn ghost',t);b.type='button';b.onclick=f;return b;},gon=s=>s.normalize('NFC').toLowerCase().trim(),maTen=s=>s.normalize('NFD').replace(/[đĐ]/g,'d').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
 function lenh(L){const K=o.kho(),dg=new Set(o.dung()),T=K.names.filter(n=>!dg.has(n)&&!n.startsWith('ve_'));lenh.T=T;const vat=Object.values(HP.VAT).filter(v=>!v.tu).map(v=>v.ten),noi=Object.values(HP.KHO).filter(v=>!v.tu).map(v=>v.ten);
  return`Bạn chọn hình minh hoạ cho video vẽ tay tiếng Việt. Mỗi ô dưới đây cần MỘT hình để người xem nhìn vào là hiểu ý chính của ô.

CÁC Ô:
${L.map((x,i)=>`Ô ${i+1}: "${x.big}"${x.small?` (${x.small})`:''}. Lời đọc: ${x.say.slice(0,220)}`).join('\n')}

Với mỗi ô, chọn MỘT trong ba cách, ưu tiên từ trên xuống:
1. HÌNH số: nếu danh sách hình có sẵn có hình nói ĐÚNG ý của ô.
2. ĐỒ: một đến ba đồ vật cụ thể nói được ý của ô, nối bằng dấu +, món quan trọng nhất đứng đầu.
3. CẢNH: một nơi chốn, chỉ khi ô nói về chính nơi đó.
Đừng chọn hình chỉ liên quan xa. Hai ô không dùng chung một hình.

HÌNH CÓ SẴN:
${T.map((n,i)=>(i+1)+'. '+((K.meta[n]||{}).ten||n.replace(/_/g,' '))).join('\n')}

ĐỒ CÓ SẴN: ${vat.join(', ')}.

NƠI CÓ SẴN: ${noi.join(', ')}.

Đồ vật chưa có sẵn thì vẫn dùng được, nhưng phải thêm một dòng khai báo ở cuối:
VẼ ĐỒ: tên đồ | khuôn: tên khuôn | màu: #màu_chính #màu_phụ | chữ: "CHỮ"
Khuôn là một trong: ${Object.keys(HP.KHUON).join(', ')}. Chọn khuôn có dáng giống món đó. Chữ chỉ ghi khi món thật có chữ.

CHỈ trả về các dòng đúng dạng sau, không giải thích:
Ô 1: HÌNH 25
Ô 2: ĐỒ kéo + máy sấy tóc
Ô 3: CẢNH thư viện
Ô 4: ĐỒ hộp sữa
VẼ ĐỒ: hộp sữa | khuôn: hộp | màu: #ffffff #4fa3d8 | chữ: "SỮA"`;}
 // câu trả lời -> [{o, hinh} | {o, do:[mã]} | {o, canh:mã}]
 function doc(t,L,T){t=String(t||'').normalize('NFC').replace(/[*`]/g,'');HP.docVe(t);const ra=[],dg=new Set();for(const l of t.split(/\r?\n/)){const m=l.trim().match(/^\W*Ô\s*(\d+)\s*[:=]\s*(HÌNH|ĐỒ|CẢNH)\s*:?\s*(.+)$/iu);if(!m)continue;const x=L[m[1]-1];if(!x||ra.some(r=>r.o===x))continue;const k=m[2].toUpperCase(),v=m[3].replace(/[.;]\s*$/,'');
   if(k==='HÌNH'){const n=T[parseInt(v.replace(/\D*/,''))-1];if(n&&!dg.has(n)){dg.add(n);ra.push({o:x,hinh:n});}}
   else if(k==='ĐỒ'){const D=[...new Set(v.split(/\s*[+,&]\s*/).map(s=>gon(s)&&HP.timDo(gon(s))).filter(Boolean))].slice(0,3);if(D.length)ra.push({o:x,do:D});}
   else{const q=HP.timNoi(v);if(q&&!q.gan)ra.push({o:x,canh:q.id});}}
  return ra;}
 // không có AI: ô nhắc tới đồ vật hay nơi nào có sẵn thì lấy ngay thứ đó
 const doan=x=>{const D=HP.timDo(gon(x.big+' '+(x.small||'')))||HP.timDo(gon(x.say));if(D)return{o:x,do:[D]};const q=HP.timNoi(x.big+' '+x.say);return q&&!q.gan?{o:x,canh:q.id}:null;};
 async function luu(r){if(r.hinh)return r.hinh;const T=r.do?r.do.map(i=>HP.VAT[i]):[HP.KHO[r.canh]],ten='ve_'+(r.canh?'canh_':'')+T.map((v,i)=>maTen(v.ten)+(v.tu?'_'+(r.do?r.do[i]:r.canh).slice(-4):'')).join('_').slice(0,54),K=o.kho();if(K.names.includes(ten))return ten;
  await Promise.all([700,800,900].map(w=>document.fonts.load(w+' 60px T','Đậuởệ'))).catch(()=>0);const c=r.do?netBut(r.do):netCanh(r.canh),u=c.toDataURL('image/png'),meta={ten:T.map(v=>v.ten).join(' và '),tu_khoa:T.map(v=>gon(v.ten).replace(/^(cái|chiếc|con|cây|quả|tờ|bộ|đôi|tấm|bức) /,'')),may_ve:1};
  const d=await o.api('/api/kho-ve',{name:ten,ten:meta.ten,tu_khoa:meta.tu_khoa,b64:u.split(',')[1]});o.them(d.name||ten,meta,u);return d.name||ten;}
 async function tim(L){if(dang||!L.length)return;L=L.slice(0,12);dang=1;ly='';L.forEach(x=>hoi.add(kh(x)));hien();let R=[],hong=0;try{const c=lenh(L),T=lenh.T;try{const d=await o.api('/api/kho-chon',{lenh:c});R=doc(d.chon,L,T);}catch(e){hong=1;}for(const x of L)if(!R.some(r=>r.o===x)){const d=doan(x);if(d)R.push(d);}
   for(const r of R)try{const n=await luu(r);if(o.dat(r.o,n))xong.push({big:r.o.big,moi:!r.hinh});}catch(e){ly='Có hình chưa lưu được: '+e.message;}}finally{dang=0;if(hong)ly='AI đang bận nên máy chỉ tìm theo chữ trong ô.'+(ly?' '+ly:'');hien();}}
 function hien(){const D=o.hop,L=o.o();clearTimeout(hen);D.replaceChildren();const moi=L.filter(x=>!hoi.has(kh(x)));if(!L.length&&!xong.length&&!dang){D.hidden=true;return;}D.hidden=false;
  D.append(el('b','',dang?'Máy đang tìm hình cho các ô còn thiếu…':L.length?`Còn ${L.length} ô chưa có hình hợp`:'Ô nào cũng có hình rồi'));
  const nx=xong.filter(x=>x.moi).length;D.append(el('p','muted',dang?'Khoảng nửa phút. Bạn cứ để trang mở.':ly||(moi.length?'Máy sẽ tự tìm trong kho, không có thì tự vẽ thêm.':xong.length?`Máy đã chọn hình cho ${xong.length} ô`+(nx?`, trong đó vẽ mới ${nx} hình và cất vào kho.`:'.')+' Không ưng thì bấm "Đổi hình" ở ô đó.':'Bạn có thể bấm tìm lại hoặc tự chọn hình ở từng ô.')));
  if(!dang&&L.length){D.append(nut(moi.length?'Tìm hình ngay':'Tìm lại',()=>tim(o.o())));if(moi.length)hen=setTimeout(()=>tim(o.o().filter(x=>!hoi.has(kh(x)))),2500);}}
 return{hien,doc,lenh};};
