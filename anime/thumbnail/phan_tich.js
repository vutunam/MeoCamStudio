// THUMBNAIL DIRECTOR — CẤU HÌNH, SEED DETERMINISTIC, PHÂN TÍCH KỊCH BẢN & PRESETS
const BIA_CFG={
 enabled:true,
 candidateCount:5,
 thumbnailSeed:null,
 compositionMode:'smart', // 'smart' | 'creative_random' | 'manual'
 typographyMode:'auto',   // 'auto' | 'comic_explosion' | 'manga_impact' | 'hand_drawn' | 'cinematic_3d' | 'glitch' | 'retro_pop'
 allowExaggeratedProps:true,
 preserveCharacterIdentity:true,
 generateDebugPreview:false,
 weights:{story:0.25,character:0.20,composition:0.15,readability:0.15,impact:0.15,balance:0.10}
};

// Seeded PRNG deterministic (Mulberry32) — không bao giờ dùng Math.random()
function biaHash(s){
 let h=2166136261>>>0;s=String(s||'meocam');
 for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
 return h>>>0;
}
function taoRNG(seed){
 let a=(typeof seed==='number'?seed:biaHash(seed))>>>0;
 const next=()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
 return{
  next,
  range:(mn,mx)=>mn+(mx-mn)*next(),
  int:(mn,mx)=>mn+Math.floor(next()*(mx-mn+1)),
  pick:L=>L[Math.floor(next()*L.length)],
  shuffle:L=>{const R=[...L];for(let i=R.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[R[i],R[j]]=[R[j],R[i]];}return R;}
 };
}

// 8 họ bố cục (Composition Families) độc lập với video timeline
const BIA_BO_CUC=[
 {id:'hero_closeup',ten:'Hero Close-up',maxVai:1,canProp:0,cam:{z:-.2,f:2280,hor:920,y:1.30},slots:[{x:0,z:2.55,yaw:-.12,sc:1.08}],titlePos:'bottom'},
 {id:'confrontation',ten:'Character Confrontation',maxVai:2,canProp:0,cam:{z:-.8,f:1720,hor:900,y:1.32},slots:[{x:-.68,z:2.75,yaw:-.62,sc:1.02},{x:.68,z:2.75,yaw:.62,sc:1.02}],titlePos:'top_bottom'},
 {id:'group_comedy',ten:'Group Comedy',maxVai:6,canProp:1,cam:{z:-1.40,f:1380,hor:930,y:1.34},slots:[{x:0,z:2.55,yaw:0,sc:1.04},{x:-.78,z:2.95,yaw:-.42,sc:.94},{x:.78,z:2.95,yaw:.42,sc:.94},{x:-.44,z:3.55,yaw:-.2,sc:.88},{x:.44,z:3.55,yaw:.2,sc:.88},{x:0,z:4.1,yaw:0,sc:.84}],titlePos:'bottom'},
 {id:'giant_prop',ten:'Giant Prop',maxVai:2,canProp:1,giantProp:1,cam:{z:-1.0,f:1640,hor:930,y:1.30},slots:[{x:-.58,z:2.75,yaw:-.35,sc:1.0},{x:.66,z:3.05,yaw:.42,sc:.92}],titlePos:'bottom'},
 {id:'cinematic_scene',ten:'Cinematic Story Scene',maxVai:3,canProp:1,cam:{z:-1.45,f:1360,hor:950,y:1.36},slots:[{x:-.38,z:2.65,yaw:-.18,sc:1.0},{x:.62,z:3.0,yaw:.30,sc:.94},{x:-.86,z:3.25,yaw:-.36,sc:.88}],titlePos:'top_bottom'},
 {id:'chaos_comedy',ten:'Chaos Composition',maxVai:3,canProp:1,chaos:1,cam:{z:-1.20,f:1500,hor:910,y:1.32,tilt:.05},slots:[{x:-.04,z:2.52,yaw:-.15,sc:1.04},{x:-.76,z:2.95,yaw:-.48,sc:.92},{x:.76,z:2.92,yaw:.48,sc:.92}],titlePos:'bottom'},
 {id:'split_contrast',ten:'Split Composition',maxVai:2,canProp:1,split:1,cam:{z:-.6,f:1850,hor:910,y:1.30},slots:[{x:-.64,z:2.65,yaw:-.15,sc:1.02},{x:.64,z:2.65,yaw:.15,sc:1.02}],titlePos:'bottom'},
 {id:'promo_poster',ten:'Promotional Poster',maxVai:3,canProp:1,poster:1,cam:{z:-1.18,f:1540,hor:920,y:1.34},slots:[{x:0,z:2.52,yaw:-.08,sc:1.06},{x:-.74,z:3.08,yaw:-.32,sc:.90},{x:.74,z:3.08,yaw:.32,sc:.90}],titlePos:'bottom'}
];

// 6 phong cách Typography chuyên biệt + bảng màu tương phản cao
const BIA_TYPO_STYLES=['comic_explosion','manga_impact','hand_drawn','cinematic_3d','glitch','retro_pop'];
const BIA_PALETTES={
 office_comedy:{bg1:'#140b2e',bg2:'#ff7f1f',c1:'#ffffff',c2:'#ffe234',accent:'#ff4d4f',stroke:'#0e0826'},
 street_life:{bg1:'#0f2622',bg2:'#f59e0b',c1:'#fffdf4',c2:'#fde047',accent:'#10b981',stroke:'#0a1418'},
 village:{bg1:'#1e180c',bg2:'#d97706',c1:'#fffbeb',c2:'#fcd34d',accent:'#ef4444',stroke:'#1a1008'},
 dramatic:{bg1:'#090414',bg2:'#b91c1c',c1:'#ffffff',c2:'#ff4d4f',accent:'#facc15',stroke:'#05020a'},
 fairy_tale:{bg1:'#140c2e',bg2:'#7c3aed',c1:'#fff7d6',c2:'#fde047',accent:'#ec4899',stroke:'#120726'}
};

// Rút gọn tiêu đề thông minh (giữ nghĩa + dấu tiếng Việt + tách 2 dòng có phân cấp nhấn mạnh)
function rutGonTieuDe(tenGoc,hookText,twistText){
 let raw=(tenGoc||'').trim();
 if(!raw&&hookText)raw=hookText;
 raw=raw.replace(/^(ở cái văn phòng này[,:\s-]*|chuyện lạ văn phòng[,:\s-]*|tập\s*\d+[,:\s-]*)/i,'').trim();
 if(raw.length<6&&tenGoc)raw=tenGoc.trim();
 // Giữ tối đa ~9 từ có nghĩa, không cắt cụt vô nghĩa
 const words=raw.split(/\s+/).filter(Boolean);
 const clean=words.slice(0,10).join(' ');
 const up=clean.toUpperCase();
 // Tự tách thành 2 dòng: dòng 1 thiết lập, dòng 2 nhấn mạnh (từ khóa chính)
 const ws=up.split(/\s+/);
 if(ws.length<=3)return{dong1:'',dong2:up+(up.endsWith('?')||up.endsWith('!')?'':'!'),goc:tenGoc};
 // Ưu tiên ngắt ở từ nối tự nhiên
 const ngatIdx=ws.findIndex((w,i)=>i>=2&&i<=ws.length-2&&/^(MÀ|NHƯNG|SẼ|LẠI|BỊ|ĐƯỢC|PHẢI|THÌ|VÀ)$/.test(w));
 const cut=ngatIdx>0?ngatIdx:Math.max(2,Math.floor(ws.length*.45));
 const d1=ws.slice(0,cut).join(' ');
 let d2=ws.slice(cut).join(' ');
 if(!/[?!]$/.test(d2))d2+='?!';
 return{dong1:d1,dong2:d2,goc:tenGoc};
}

// Phân tích kịch bản đã parse (kb) — tái sử dụng hoàn toàn docKB(), không viết parser thứ 2
function phanTichBia(kb){
 const vaiCount={},vaiCam={},vaiCu={},vaiSc={},vaiProp={},props=[],envs=[],events=[];
 let hookText='',twistText='',luatText='',conflictCount=0;
 const allText=[];
 for(const c of kb.canh||[]){
  envs.push({id:c.id,b:c.b,ten:(KHO[c.id]||{}).ten||c.id});
  for(const a of c.ds||[])vaiCount[a]=(vaiCount[a]||0)+1;
  for(const x of c.muc||[]){
   if(x.hien)allText.push(x.hien);
   if(x.k==='hook'){hookText=hookText||x.s;events.push('hook');}
   if(x.k==='twist'){twistText=twistText||x.s;events.push('twist');conflictCount+=2;}
   if(x.k==='luat'){luatText=luatText||x.s;events.push('rule');}
   if(x.k==='giay'||x.k==='the')events.push('document');
   if(x.k==='kich_thuoc'){vaiSc[x.ten]=x.sc;events.push(x.sc>1.2?'giant':'tiny');}
   if(x.k==='fx'&&(x.loai==='va_cham'||x.loai==='no_tung'))events.push('chaos');
   const actor=x.ai||x.ten;
   if(x.do&&typeof VAT==='object'&&VAT[x.do]){props.push(x.do);if(actor&&VAT[x.do].cam!=='dat'&&!vaiProp[actor])vaiProp[actor]=x.do;}
   if(x.k==='trao'&&x.do&&typeof VAT==='object'&&VAT[x.do]&&VAT[x.do].cam!=='dat'){if(x.tu&&!vaiProp[x.tu])vaiProp[x.tu]=x.do;}
   if(actor){
    vaiCount[actor]=(vaiCount[actor]||0)+2;
    if(x.e){vaiCam[actor]=x.e;if(/tuc|gian|ngac|khoc|chong_mat|can_loi/.test(x.e))conflictCount++;}
    if(x.cu&&x.cu.length)vaiCu[actor]=x.cu[0];
   }
   for(const q of x.nguoi||[]){
    vaiCount[q.ten]=(vaiCount[q.ten]||0)+2;
    if(q.do&&typeof VAT==='object'&&VAT[q.do]){props.push(q.do);if(VAT[q.do].cam!=='dat'&&!vaiProp[q.ten])vaiProp[q.ten]=q.do;}
    if(q.e)vaiCam[q.ten]=q.e;
    if(q.cu&&q.cu.length)vaiCu[q.ten]=q.cu[0];
   }
  }
 }
 // Sắp xếp nhân vật theo tần suất & mức độ quan trọng
 const sortedVai=Object.entries(vaiCount).sort((a,b)=>b[1]-a[1]).map(([ten])=>{
  const id=(kb.vai&&kb.vai[ten])||'ban_nam';
  const v=typeof VAI==='object'&&VAI[id]?VAI[id]:VAI.nam;
  const sig=(v.doVat||[]).find(p=>typeof VAT==='object'&&VAT[p]&&VAT[p].cam!=='dat');
  return{ten,id:v.id||id,e:vaiCam[ten]||'ngac',cu:vaiCu[ten]||null,scMul:vaiSc[ten]||1,prop:vaiProp[ten]||sig||null,doVat:v.doVat||[]};
 });
 // Nếu kịch bản không có nhân vật nào rõ, lấy mặc định từ vai hoặc meo_cam
 if(!sortedVai.length){
  const first=Object.keys(kb.vai||{})[0];
  sortedVai.push({ten:first||'Méo Cam',id:(first&&kb.vai[first])||'meo_cam',e:'ngac',cu:'giơ tay',doVat:[]});
 }
 // Gộp thêm đạo cụ signature của nhân vật chính nếu kịch bản ít prop
 for(const v of sortedVai.slice(0,2))for(const p of v.doVat||[])if(typeof VAT==='object'&&VAT[p]&&!props.includes(p))props.push(p);
 const uniqueProps=[...new Set(props)].filter(id=>typeof VAT==='object'&&VAT[id]&&VAT[id].cam!=='dat');
 // Xác định thể loại & bảng màu
 const world=kb.theGioi||(envs[0]&&typeof DIA_DIEM==='object'&&DIA_DIEM[envs[0].id]?DIA_DIEM[envs[0].id].theGioi:'meocam_company');
 let genre='office_comedy';
 if(world==='fairy_tale_world')genre='fairy_tale';
 else if(world==='countryside_world')genre='village';
 else if(envs.some(e=>/quan_tra_da|via_he|quan_pho|cho_que|don_canh_sat/.test(e.id)))genre='street_life';
 else if(kb.phongCach==='kich_tinh'||conflictCount>=4)genre='dramatic';

 const title=rutGonTieuDe(kb.ten,hookText,twistText);
 const badge=luatText?'LUẬT LẠ!':twistText?'CÚ LẬT KÈO!':conflictCount>=2?'SỐC THẬT SỰ!':'CHUYỆN LẠ!';
 return{
  title,badge,hookText,twistText,luatText,genre,world,
  palette:BIA_PALETTES[genre]||BIA_PALETTES.office_comedy,
  chars:sortedVai,
  props:uniqueProps.slice(0,4),
  envs:envs.length?envs:[{id:'vp_lam_viec',b:'nhaSang',ten:'Văn phòng'}],
  events:[...new Set(events)],
  conflictCount,
  rawLen:allText.join(' ').length
 };
}
