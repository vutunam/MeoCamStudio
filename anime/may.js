// MÁY ĐỌC KỊCH BẢN + ĐẠO DIỄN: chữ -> cảnh, nhân vật, cử chỉ, góc máy, phụ đề.
// docKB(chữ, {kieu, giongKe}) -> kb;  dungKB(kb, độ dài từng câu) -> TL;  veKB(giây) vẽ khung hình lên canvas C.
const bo=s=>s.normalize('NFC').toLowerCase().trim(),coTu=(s,w)=>new RegExp('(^|[^\\p{L}])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^\\p{L}])','u').test(s);
const NOI_={ // tên gọi trong kịch bản
 san_nha_que:['sân nhà quê','sân nhà','nhà quê','ngoài sân','sân nhà ở quê','quê nhà','ở quê','về quê'],nha_que_trong:['trong nhà','nhà quê, trong nhà','bếp nhà quê','bếp nhà','mâm cơm','bữa cơm','trong nhà quê','nhà mẹ'],van_phong:['văn phòng','phòng tư vấn','méo cam studio','studio','phòng làm việc'],vp_lam_viec:['khu làm việc','văn phòng chung','bàn làm việc','chỗ làm','trong văn phòng','công ty','team','phòng nhân viên','open office','chỗ ngồi làm việc','phòng sản xuất'],vp_sep:['phòng sếp','phòng giám đốc','phòng chủ tịch','phòng tổng giám đốc','phòng lãnh đạo','bàn sếp'],vp_hop:['phòng họp công ty','phòng họp lớn','phòng thuyết trình','buổi họp','họp team','họp tuần','họp sếp','meeting room','phòng họp'],vp_pantry:['pantry','phòng ăn công ty','phòng nghỉ trưa','chỗ pha cà phê','khu pantry','nhà ăn công ty','phòng trà','quầy cà phê văn phòng','giờ nghỉ trưa'],vp_le_tan:['lễ tân','sảnh lễ tân','sảnh công ty','sảnh văn phòng','quầy lễ tân','cửa công ty','vào công ty'],vp_thang_may:['thang máy','hành lang','cửa thang máy','chờ thang máy','hành lang công ty','tầng văn phòng','sảnh thang máy'],ngoai_cong_ty:['ngoài công ty','ngoài văn phòng','trước công ty','cổng công ty','tòa nhà công ty','trước tòa nhà','mặt tiền công ty','đến công ty','tan làm','về công ty','trước sảnh'],san_thuong_cty:['sân thượng','ban công','ban công công ty','sân thượng công ty','giờ giải lao','trên sân thượng','rooftop'],ham_xe_cty:['hầm xe','bãi xe','gửi xe','chỗ gửi xe','hầm gửi xe','bãi gửi xe','nhà xe công ty','bãi xe công ty','lấy xe'],quan_tra_da:['trà đá','quán trà đá','vỉa hè','cà phê vỉa hè','quán nước gần công ty','cổng sau công ty','ngồi trà đá','chém gió'],san_bay:['sân bay','nhà ga sân bay'],may_bay:['máy bay','trên máy bay'],pho_dem:['phố đêm','chợ đêm','đường phố','phố','ngoài đường'],cua_hang:['cửa hàng tiện lợi','cửa hàng','siêu thị','quán trà sữa'],ga_tau:['ga tàu','sân ga','ga tàu điện','tàu điện','chuyến tàu','bến xe'],lop_hoc:['lớp học','phòng học','thư viện','giảng đường'],cong_truong:['cổng trường','trường đại học','sân trường','trường học','khuôn viên trường'],xuong:['xưởng','nhà máy','kho hàng','xưởng làm việc'],
 phong_giat:['phòng giặt','máy giặt','tiệm giặt','chỗ giặt đồ','nhà giặt'],nha_ba_chu:['nhà bà chủ','nhà bà chủ nhà','nhà chủ nhà','phòng khách','nhà cô chủ'],
 canh_dong:['cánh đồng','ruộng lúa','đồng lúa','ngoài đồng'],phong_tro:['phòng trọ','ký túc xá','phòng ngủ','căn phòng','nhà trọ'],quan_mi:['quán mì','quán ăn','bếp quán','nhà hàng','quán mì bò','quán cơm','quán cà phê','quán'],
 lang_da:['làng cổ','cây đa','giếng nước','đầu làng','cổng làng','làng quê','trong làng','ngôi làng','giếng'],nha_tranh:['nhà tranh','túp lều','căn nhà tranh','sân nhà tranh','lều tranh'],trong_nha_tranh:['trong nhà tranh','bếp lửa','trong lều','trong túp lều','bếp xưa'],rung_than:['rừng thần','rừng','khu rừng','rừng sâu','trong rừng'],ao_sen:['ao sen','đầm sen','bờ ao','ao'],ben_song:['bến sông','bờ sông','dòng sông','sông'],cho_que:['chợ quê','phiên chợ','chợ'],cung_vua:['cung vua','ngai vàng','trong cung','đại điện','hoàng cung'],san_rong:['sân rồng','trước cung điện','cung điện','sân đình','kinh thành','lễ hội'],hang_kho_bau:['hang kho báu','hang đá','hang động','hang','kho báu'],thuy_cung:['thủy cung','long cung','dưới biển','dưới nước','đáy biển'],nui_tien:['núi tiên','trên núi','cõi tiên','thiên đình','trên mây','đỉnh núi','tiên giới']};
for(const[id,D]of Object.entries(KHO))if(D.goi&&!NOI_[id]){const x=new Set([bo(D.ten),'ký túc xá','quán trà sữa','phòng phỏng vấn']);for(const k in NOI_)NOI_[k]=NOI_[k].filter(n=>!x.has(n)||!D.goi.includes(n)&&n!==bo(D.ten));NOI_[id]=D.goi;}
// cảnh khuôn "phòng họp" trùng tên với vp_hop: bỏ bản khuôn và khôi phục từ khóa "phòng họp" cho vp_hop
if(KHO.vp_hop&&KHO.phong_hop){delete KHO.phong_hop;delete NOI_.phong_hop;if(typeof DIA_DIEM==='object')delete DIA_DIEM.phong_hop;NOI_.vp_hop=[...new Set([...(NOI_.vp_hop||[]),'phòng họp','phòng phỏng vấn'])];NOI_.vp_sep=[...new Set([...(NOI_.vp_sep||[]),'phòng giám đốc','văn phòng giám đốc'])];}
// Fallback có kiểm soát: chỉ map những nơi thật sự chưa có cảnh riêng trong KHO, không map sai đồn công an/ngân hàng/bệnh viện/công viên
const NOI_GAN={'biệt thự':'nha_ba_chu','xe khách':'may_bay','suối':'ben_song','đền':'lang_da','chùa':'lang_da','miếu':'lang_da'};
const AMB={san_nha_que:'que',canh_dong:'que',lang_da:'que',nha_tranh:'que',ao_sen:'que',ben_song:'que',rung_than:'dem',nui_tien:'que',san_bay:'san_bay',may_bay:'may_bay',pho_dem:'pho',cho_que:'pho',ga_tau:'pho',cong_truong:'que',xuong:'xuong',quan_mi:'bep',quan_pho:'bep',quan_an:'bep',phong_tro:'phong',phong_giat:'xuong',trong_nha_tranh:'dem',ngoai_cong_ty:'pho',via_he_cty:'pho',duong_canh_cty:'pho',san_thuong_cty:'pho',ham_xe_cty:'xuong',quan_tra_da:'pho',vp_lam_viec:'phong',vp_sep:'phong',vp_hop:'phong',vp_pantry:'phong',vp_le_tan:'phong',vp_thang_may:'phong',don_canh_sat:'phong',tiep_dan_cong_an:'phong',cong_lang:'que',duong_lang:'que',cong_vien:'que',ben_xe:'pho',khu_pho:'pho'};
function timNoi(s,opt={}){
 s=bo(s);const sClean=s.replace(/[,.]?\s*(ban )?(sáng|trưa|chiều|tối|đêm|đêm mưa|ban ngày|hoàng hôn)(?=$|,).*$/,'').trim();
 const tg=opt.theGioi||null;
 const thuocTG=id=>tg&&typeof DIA_DIEM==='object'&&DIA_DIEM[id]&&DIA_DIEM[id].theGioi===tg;
 // 1. Exact location ID
 if(KHO[sClean])return{id:sClean,kieu:'id'};
 if(KHO[s])return{id:s,kieu:'id'};
 // 2. Exact registered alias / display name (ưu tiên thế giới hiện tại)
 let exact=null;
 for(const[id,L]of Object.entries(NOI_)){if(!KHO[id])continue;const ds=[bo(KHO[id].ten),...L];if(ds.includes(sClean)||ds.includes(s)){if(!exact||thuocTG(id)||(KHO[id].tu&&!KHO[exact].tu))exact=id;}}
 if(exact)return{id:exact,kieu:'alias'};
 // 3. Unambiguous word-boundary match (ưu tiên cụm dài nhất, cảnh tự vẽ và khớp thế giới)
 let b=null,d=0;
 for(const[id,L]of Object.entries(NOI_)){if(!KHO[id])continue;for(const n of[bo(KHO[id].ten),...L]){if(!n)continue;const k=n.length+(KHO[id].tu?.6:0)+(thuocTG(id)?.45:0);if(k>d&&(coTu(sClean,n)||coTu(s,n))){d=k;b=id;}}}
 if(b)return{id:b,kieu:'ten'};
 // 4. Controlled fallback
 for(const[n,id]of Object.entries(NOI_GAN))if(KHO[id]&&(coTu(sClean,n)||coTu(s,n)))return{id,gan:n,kieu:'gan'};
 return null;
}
const coBuoiRo=s=>/đêm|tối|khuya|chiều|hoàng hôn|sáng|trưa|ban ngày|bình minh/.test(bo(s));
const timBuoi=(s,id,buoiTruoc)=>{s=bo(s);const w=/đêm|tối|khuya/.test(s)?'dem':/chiều|hoàng hôn/.test(s)?'chieu':/sáng|trưa|ban ngày|bình minh/.test(s)?'sang':null,B=KHO[id].buoi;
 const mapB=x=>{if(!x)return null;if(B.includes(x))return x;if((x==='dem'||x==='nha')&&B.includes('nha'))return'nha';if((x==='dem'||x==='nha')&&B.includes('dem'))return'dem';if((x==='sang'||x==='chieu'||x==='nhaSang')&&B.includes('nhaSang'))return'nhaSang';if(x==='nhaSang'&&B.includes('sang'))return'sang';return null;};
 if(w)return mapB(w)||B[0];
 if(buoiTruoc){const giu=mapB(buoiTruoc);if(giu)return giu;}
 return B[0];};
// đoán nét mặt, cử chỉ từ lời khi kịch bản không ghi
const DOAN_E=[['buon_non',/buồn nôn|mắc ói|nôn nao|say xe|phát ốm/],['chong_mat',/chóng mặt|choáng|hoa mắt|xây xẩm|xỉu/],['ngai',/ngại|đỏ mặt|ngượng|xấu hổ|e thẹn/],['gian_hon',/giận hờn|hờn dỗi|phồng má|dỗi rồi/],['ghet',/ghét|chán ghét|khó chịu/],['can_loi',/cạn lời|bó tay|ngán ngẩm/],['tuc',/tức điên|nổi điên|nổi đóa|điên tiết|cay cú/],['khoc',/khóc|nước mắt|nức nở|òa lên/],['ngac',/giật mình|bất ngờ|hóa ra|không ngờ|bỗng|đột nhiên|sững|hoảng|sốc|\?!|cái gì/],['gian',/tức giận|nổi giận|quát|mắng|đuổi|độc ác|cút/],['buon',/buồn|nhớ nhà|nhớ mẹ|một mình|cô đơn|lo lắng|mệt|tủi|đói|rét|thở dài|xin lỗi|trượt|nợ|hối hận|nghèo/],['vui',/vui vẻ|hớn hở|hạnh phúc|thích quá/],['cuoi',/cười|vui|mừng|cảm ơn|thành công|đậu rồi|đỗ|tuyệt/]];
const DOAN_C=[['gọi điện',/gọi điện|gọi về|điện thoại reo|nghe máy|a ?lô|alo|mẹ gọi/],['xem điện thoại',/nhắn tin|tin nhắn|điện thoại|mở máy|zalo|facebook/],['lắc đầu',/tôi lắc đầu/],['ăn',/bát mì|ăn mì|ăn cơm|bữa tối|gói mì|bát cơm|húp/],['cầm hộ chiếu',/hộ chiếu|visa|vé máy bay|tấm vé|cầm vé/],['quỳ',/quỳ/],['chắp tay',/van xin|cầu xin|khấn|lạy/],['cúi chào',/cúi đầu|xin lỗi|cảm ơn|dạ thưa|xin chào|chào /],['ôm',/ôm chầm|ôm lấy|ôm mẹ|ôm con/],['nhảy mừng',/reo lên|nhảy lên|sung sướng/],['lau mồ hôi',/mồ hôi|mệt lả|kiệt sức/],['làm việc',/làm thêm|rửa bát|dọn dẹp|lau bàn|đi làm|cấy lúa|quét nhà|nấu cơm|tan ca|ca làm/],['suy nghĩ',/nghĩ|tính toán|tự hỏi|phân vân|học bài|đếm lại/],['chạy',/chạy/],['đi',/bước đi|lên đường|đi bộ|đi mãi|bước xuống|bước ra|cuốc bộ/],['chỉ tay',/chỉ tay|chỉ vào|kia kìa/],['vẫy tay',/vẫy|tạm biệt/],['lau nước mắt',/khóc|nước mắt/],['ngồi',/ngồi/],['lắc đầu',/không được|lắc đầu|không phải/],['gật đầu',/gật đầu|đồng ý|vâng/]];
const doanE=s=>{s=bo(s);const m=DOAN_E.find(([,r])=>r.test(s));return m&&m[0];},doanC=s=>{s=bo(s);const m=DOAN_C.find(([,r])=>r.test(s));return m&&m[0];};
const G_NAM=['Hải Đăng','Quốc Tuấn','Minh Đức','Thiện Minh','Xuân Vĩnh','Phạm Tuyên','Thanh Bình','Adam bựa'],G_NU=['Trúc Ly','Ngọc Huyền','Mai Anh','Quỳnh Anh','Ngọc Linh','Đoan Trang'];
const LENH=/^\s*(TÊN|KIỂU|KHUNG|NHẠC|VAI|NGƯỜI KỂ|THẾ GIỚI|PHONG CÁCH|CẢNH|CHUYỂN|MÁY|GÓC MÁY|HÀNH ĐỘNG|KÍCH THƯỚC|PHÓNG TO|THU NHỎ|TRAO|NHÃN NƠI|TỪ KHÓA|BONG BÓNG|THẺ|KỂ|VÀO|RA|CHỮ|XOÁY|KẾT|BẢNG|NGUỒN|DẤU|NGHĨ|GIỚI THIỆU|HIỆU ỨNG|HOOK|LUẬT|GIẤY|THÔNG BÁO|TWIST|BẤT NGỜ|RUNG|ĐẾM NGƯỢC|BÀI ĐĂNG)\s*(\([^)]*\))?\s*:/i;
const docScale=s=>{const x=bo(s||'');if(/khổng lồ|siêu to/.test(x))return 1.85;if(/to lớn|phóng to|lớn/.test(x))return 1.55;if(/tí hon|siêu nhỏ|bé xíu/.test(x))return .52;if(/thu nhỏ|nhỏ/.test(x))return .68;if(/bình thường|gốc|mặc định/.test(x))return 1;const v=parseFloat(x.replace(',','.'));return Number.isFinite(v)?Math.max(.35,Math.min(2.65,v)):1;};

const docChuyen=s=>{s=bo(s);return/cắt|hard|cut/.test(s)?'cat':/vút|whip|liếc/.test(s)?'vut':/graffiti|sơn/.test(s)?'graffiti':/chéo|diagonal/.test(s)?'cheo':/mực|ink/.test(s)?'muc':/chớp|flash/.test(s)?'chop':/manga|truyện|ô/.test(s)?'manga':/zoom|phóng/.test(s)?'zoom':/hình|tròn|wipe/.test(s)?'hinh':/đập|impact|sốc/.test(s)?'dap':'mo';};
const docHookKieu=s=>{s=bo(s||'');return/sự cố|va chạm|rơi/.test(s)?'su_co':/thoại|câu hỏi|sốc/.test(s)?'thoai':/bí ẩn|mystery/.test(s)?'bi_an':/xung đột|cãi|tranh/.test(s)?'xung_dot':/hài|comedy/.test(s)?'hai':'mac_dinh';};
const docGioiThieuKieu=s=>{s=bo(s||'');return/graffiti|đường phố/.test(s)?'graffiti':/manga|truyện/.test(s)?'manga':/điện ảnh|cinematic/.test(s)?'dien_anh':/hài|comic/.test(s)?'hai':/anime/.test(s)?'anime':null;};
const docMay=s=>{s=bo(s);return/siêu cận|extreme/.test(s)?'sieu_can':/góc thấp|low angle|từ dưới/.test(s)?'goc_thap':/góc cao|high angle|từ trên/.test(s)?'goc_cao':/sau lưng|từ sau|behind/.test(s)?'sau_lung':/hành động|toàn thân|action/.test(s)?'hanh_dong':/toàn cảnh|establishing|toàn/.test(s)?'toan':/hai người|two/.test(s)?'hai_nguoi':/qua vai|ots|over/.test(s)?'qua_vai':/phản ứng|reaction/.test(s)?'phan_ung':/theo sát|follow|track/.test(s)?'theo_sat':/dolly vào|tiến vào|đẩy vào/.test(s)?'dolly_vao':/dolly ra|lùi ra|kéo ra/.test(s)?'dolly_ra':/pan|lia/.test(s)?'pan':/nghiêng|tilt|dutch/.test(s)?'nghieng':/cận/.test(s)?'can':/trung/.test(s)?'trung':/nhóm|group/.test(s)?'nhom':'rong';};

function docKB(s,o={}){
 // Tự nhận diện Episode JSON V2 và Legacy JSON wrapper trước khi vào parser Markdown (Phase 1)
 if(typeof EpisodeEngine==='object'&&EpisodeEngine&&typeof EpisodeEngine.detectInputFormat==='function'){
  const det=EpisodeEngine.detectInputFormat(s);
  if(det.format==='episode_v2'||det.format==='invalid_json'){
   const res=EpisodeEngine.compileInput(s,o);
   if(res.ok&&res.kb)return res.kb;
   return{isEpisodeV2:true,ten:'',kieu:'thoai',khung:[],nhac:'tram_lang',nguon:'',theGioi:null,phongCach:'tu_dong',canh:[],loi:[],bao:(res.validation&&res.validation.errors||[]).map(e=>`${e.path}: ${e.message}`),bai:'',vai:{},thieu:[],tuVe:[],ir:null,canonicalIR:null,validation:res.validation};
  }
  if(det.format==='legacy_json'){
   o={...o,kieu:o.kieu||det.parsed.che||'',giongKe:o.giongKe||det.parsed.giong_ke||null};
   s=det.parsed.script;
  }
 }
 s=s.normalize('NFC').replace(/`{3}\w*|`|\*\*|__/g,'').replace(/[“”]/g,'"');const V_=docVe(s),kb={thieu:[],tuVe:V_.ten,ten:'',kieu:null,khung:[],nhac:'tram_lang',nguon:'',theGioi:null,phongCach:'tu_dong',canh:[],loi:[],bao:[],bai:'',vai:{},doan:0};
 s=V_.con;kb.bao.push(...V_.loi);if(typeof DIA_DIEM_LOI!=='undefined'&&DIA_DIEM_LOI.length)kb.bao.push(...DIA_DIEM_LOI);const bd=s.search(/^\s*BÀI ĐĂNG\s*:/im);if(bd>=0){kb.bai=s.slice(bd).replace(/^\s*BÀI ĐĂNG\s*:\s*/i,'').trim();s=s.slice(0,bd);}
 const coCanh=/^\s*CẢNH\s*(\d+)?\s*[:.]/im.test(s);if(!coCanh)s=tuChia(s,kb);
 const vai=kb.vai,giong={};let c=null,cho=null,ke=null,gKe=o.giongKe||null,n=0,chuyenCho=null;const bao=(x)=>kb.bao.push(`Dòng ${n+1}: ${x}`);
 const giongCua=t=>{if(giong[t])return giong[t];const v=VAI[vai[t]],g=v.giong,da=new Set(Object.values(giong));return giong[t]=da.has(g)?(v.nu?G_NU:G_NAM).find(x=>!da.has(x))||g:g;};
 const THAY=[['nam','ban_nam','ban_nam2','tong_tai','tu_van'],['nu','ban_nu','ban_nu2','y_ta','co_giao'],['bo','chu_hang_xom','thay_giao'],['me','co_hang_xom','ba_chu'],['trai_ngheo','hoang_tu','linh'],['co_tam','co_cam','cong_chua']],CO_DINH=new Set(['meo_cam','adam','sep_hoang','truong_phong','chi_lan','be_na','hung_it','tuan_sales','vy_content','bao_ve_cty','shipper_cty','khach_hang']),doiKieu=(m,t)=>{if(CO_DINH.has(m)||(VAI[m]&&VAI[m].loaiVai))return m;const da=Object.entries(vai).filter(([k])=>k!==t).map(x=>x[1]);if(!da.includes(m))return m;const L=THAY.find(L=>L.includes(m));return L&&L.find(x=>!da.includes(x))||m;};
 const thieu=(loai,ten)=>{ten=ten.normalize('NFC').toLowerCase().trim();const bu=loai==='canh'?(/đêm|tối/.test(ten)?'đêm':/chiều|hoàng hôn/.test(ten)?'chiều':'sáng'):'';ten=ten.replace(/[,.]?\s*(ban )?(sáng|trưa|chiều|tối|đêm|đêm mưa|ban ngày|hoàng hôn)(?=$|,).*$/,'').replace(/[(),"]/g,' ').replace(/\s+/g,' ').trim().slice(0,40);if(ten.length>1&&!kb.thieu.some(x=>x.ten===ten&&x.loai===loai))kb.thieu.push({loai,ten,bu});},gan=(o,g)=>{for(const k of['do','doc','kinh','non'])if(g[k]!==undefined)o[k]=g[k];(g.thieu||[]).forEach(t=>thieu('do',t));return o;};
 const lay=t=>{t=t.replace(/[“”"]/g,'').trim();const k=Object.keys(vai).find(x=>bo(x)===bo(t));if(k)return k;let m=timVai(t);const Ng=timNghe(t);if(Ng&&(!m||Ng.d>=Math.max(0,...VAI[m].goi.filter(x=>coTu(bo(t),x)).map(x=>x.length)))){vai[t]=ghepVai(t,t).id;return t;}if(!m){bao(`chưa biết "${t}" là ai, tạm dùng Bạn nam. Thêm dòng VAI: ${t} = kiểu nhân vật`);m='ban_nam';}vai[t]=doiKieu(m,t);return t;};
 const tach=t=>t.split(/;|,(?![^(]*\))/).map(p=>p.match(/^\s*([^(]+?)\s*(?:\((.*)\))?\s*$/)).filter(Boolean).map(z=>{const g=docNgoac(z[2]);if(g.la.length)bao(`chưa có cử chỉ "${g.la.join(', ')}", bỏ qua`);return gan({ten:lay(z[1]),e:g.e,cu:g.cu},g);});
 const macDinhCanh=()=>o.kieu==='cotich'?'lang_da':(kb.theGioi&&typeof THE_GIOI!=='undefined'&&THE_GIOI[kb.theGioi]?THE_GIOI[kb.theGioi].macDinh:'vp_lam_viec');
 const canh=()=>{if(!c){c={id:macDinhCanh(),ds:[],muc:[]};c.b=KHO[c.id].buoi[0];kb.canh.push(c);}return c;},them=x=>canh().muc.push(x);
 const noi=(x,l)=>{l=l.trim().replace(/^"(.*)"$/,'$1').trim();if(l.split(/\s+/).length>34)bao('câu dài quá, nên tách làm hai');x.i=kb.loi.length;const hien=l.replace(/\*/g,'');kb.loi.push({ai:x.ai||'ke',ke:x.k==='ke'?1:0,loi:hien.replace(/…|\.\.\./g,',').replace(/^\s*,/,'').trim(),hien});x.hien=hien;them(x);};
 const D=s.split(/\r?\n/);for(n=0;n<D.length;n++){let l=D[n].trim().replace(/^(?:[-•–]\s+|\d+[.)]\s+)/,''),m;if(!l||l.startsWith('#')||/^[-=_*]{3,}$/.test(l))continue;
  if(m=l.match(/^TÊN(?: PHIM)?\s*:\s*(.+)/i))kb.ten=m[1].trim();
  else if(m=l.match(/^KIỂU\s*:\s*(.+)/i)){if(/người/i.test(m[1])&&/một|1/i.test(m[1]))kb.kieu='ke';}
  else if(m=l.match(/^THẾ\s*GIỚI\s*:\s*(.+)/i)){const tg=typeof timTheGioi==='function'?timTheGioi(m[1]):null;if(tg)kb.theGioi=tg;else bao(`chưa rõ thế giới "${m[1].trim()}"`);}
  else if(m=l.match(/^PHONG\s*CÁCH\s*:\s*(.+)/i)){const pc=bo(m[1]);kb.phongCach=/hài|văn phòng|nhanh|comedy/.test(pc)?'hai_van_phong':/kịch tính|drama|căng/.test(pc)?'kich_tinh':/đời thường|nhẹ|chậm/.test(pc)?'doi_thuong':'tu_dong';if(kb.phongCach==='hai_van_phong')kb.nhanh=1;}
  else if(m=l.match(/^CHUYỂN\s*:\s*(.+)/i)){chuyenCho=docChuyen(m[1]);}
  else if(m=l.match(/^(?:GÓC\s*)?MÁY\s*:\s*(.+)/i)){const pp=m[1].split('|').map(x=>x.trim());them({k:'may',cheDo:docMay(pp[0]),ai:pp[1]?pp[1].split(/[,;]/).map(x=>lay(x.trim())).filter(Boolean):null});}
  else if(m=l.match(/^NHÃN\s*NƠI\s*:\s*(.+)/i)){them({k:'nhan_noi',s:m[1].trim()});}
  else if(m=l.match(/^TỪ\s*KHÓA\s*:\s*(.+)/i)){them({k:'tu_khoa',s:m[1].trim()});}
  else if(m=l.match(/^BONG\s*BÓNG\s*(?:\(([^)]*)\))?\s*:\s*(.+)/i)){them({k:'bong_bong',ten:m[1]?lay(m[1]):null,s:m[2].trim()});}
  else if(m=l.match(/^THẺ\s*:\s*(.+)/i)){const pp=m[1].split('|').map(x=>x.trim()).filter(Boolean);them({k:'the',tieuDe:pp.length>1?pp[0]:'THÔNG BÁO',noiDung:pp.length>1?pp[1]:(pp[0]||'')});}
  else if(m=l.match(/^HÀNH\s*ĐỘNG\s*:\s*([^|]+)\|\s*(.+)/i)){const ai=lay(m[1]);const buoc=m[2].split(/->|→|;/).map(x=>x.trim()).filter(Boolean);buoc.forEach((b_,bi)=>{const g=docNgoac(b_);if(g.la.length)bao(`chưa có bước hành động "${g.la.join(', ')}"`);them(gan({k:'lam',ten:ai,e:g.e,cu:g.cu,cung:bi>0?1:0,buocIdx:bi},g));});}
  else if(m=l.match(/^KÍCH\s*THƯỚC\s*:\s*([^=|]+)[=|]\s*([^|]+)(?:\|\s*(.+))?$/i)){const ai=lay(m[1]),sc=docScale(m[2]),dur=Math.max(.2,Math.min(4,parseFloat((m[3]||'0.9').replace(',','.'))||.9));them({k:'kich_thuoc',ten:ai,sc,dur});}
  else if(m=l.match(/^(PHÓNG\s*TO|THU\s*NHỎ)\s*:\s*([^|]+)(?:\|\s*(.+))?$/i)){const ai=lay(m[2]),laTo=/phóng/i.test(m[1]),sc=m[3]?docScale(m[3]):(laTo?1.75:.55);them({k:'kich_thuoc',ten:ai,sc,dur:.9});}
  else if(m=l.match(/^TRAO\s*:\s*([^-→]+?)\s*(?:->|→)\s*([^|]+)(?:\|\s*(.+))?$/i)){const tu=lay(m[1]),den=lay(m[2]),doId=m[3]?timDo(m[3].trim(),1,1):null;them({k:'trao',tu,den,do:doId});}
  else if(m=l.match(/^TƯƠNG\s*TÁC\s*:\s*([^|]+)\|\s*([^|]+)(?:\|\s*(.+))?$/i)){const ai=lay(m[1]),objRaw=bo(m[2]),stRaw=bo(m[3]||'');const mapObj=/cửa/.test(objRaw)?'door':/ghế/.test(objRaw)?'chair':/máy in|printer/.test(objRaw)?'printer':/màn hình|máy tính|monitor/.test(objRaw)?'monitor':/thang máy|elevator/.test(objRaw)?'elevator':/cà phê|cafe|coffee/.test(objRaw)?'coffee_machine':'desk_item';const mapSt=stRaw||(mapObj==='door'?'open':mapObj==='printer'?'printing':mapObj==='elevator'?'called':mapObj==='coffee_machine'?'brewing':'active');them({k:'tuong_tac_moi_truong',ten:ai,doiTuong:mapObj,trangThai:mapSt});}
  else if(m=l.match(/^KHUNG\s*:\s*(.+)/i))kb.khung=m[1].split('|').map(x=>x.trim()).filter(Boolean).slice(0,2);
  else if(m=l.match(/^NHẠC\s*:\s*(.+)/i)){const x=bo(m[1]);kb.nhac=/tươi|vui|sáng/.test(x)?'tuoi_sang':/nhẹ/.test(x)?'nhe_nhang':/trầm|buồn|kịch/.test(x)?'tram_lang':/^[a-z0-9_]+$/.test(x)?x:'tram_lang';}
  else if(m=l.match(/^NGUỒN\s*:\s*(.+)/i))kb.nguon=m[1].trim();
  else if(m=l.match(/^VAI\s*:\s*(.+)/i))m[1].split(/;/).forEach(p=>{const[a,b=a]=p.split('=').map(x=>x.trim());if(!a)return;const g=b.match(/giọng\s+([^,]+)/i),gv=ghepVai(b,a),v=gv.id;if(gv.thieu)thieu('nguoi',gv.thieu);vai[a]=(VAI[v]||{}).tu?v:doiKieu(v,a);if(g)giong[a]=g[1].trim();if(c)c.doi=1;});
  else if(m=l.match(/^NGƯỜI KỂ\s*:\s*(.+)/i)){const g=m[1].match(/giọng\s+([^,)]+)/i);if(g)gKe=g[1].trim();const t=m[1].replace(/,?\s*\(?giọng.*/i,'').trim();if(t&&!/^(lời dẫn|dẫn chuyện)$/i.test(t))ke=t;}
  else if(m=l.match(/^CẢNH\s*(?:\d+)?\s*[:.]\s*(.+)/i)){const[noi_,nguoi]=m[1].split('|');const cTruoc=c;let q=timNoi(noi_.split('+')[0],{theGioi:kb.theGioi});if(!q){q={id:c?c.id:macDinhCanh()};bao(`chưa có cảnh "${noi_.trim()}", tạm dùng ${KHO[q.id].ten}. Gợi ý: dùng VẼ CẢNH: hoặc chọn địa điểm có sẵn`);thieu('canh',noi_.split('+')[0]);}else if(q.gan)thieu('canh',noi_.split('+')[0]),bao(`chưa có cảnh "${q.gan}", tạm dùng cảnh gần giống: ${KHO[q.id].ten}`);
   const kn=cTruoc&&typeof timKetNoi==='function'?timKetNoi(cTruoc.id,q.id):null;
   const bMoi=timBuoi(noi_,q.id,(!coBuoiRo(noi_)&&cTruoc&&kn)?cTruoc.b:null);
   c={id:q.id,b:bMoi,ds:[],muc:[],hai:/\+/.test(noi_)?timNoi(noi_.split('+')[1],{theGioi:kb.theGioi}):null,chuyen:chuyenCho,ketNoi:kn};chuyenCho=null;kb.canh.push(c);cho=null;if(nguoi)tach(nguoi).forEach(p=>{c.ds.push(p.ten);if(p.e||p.cu.length||p.do||p.kinh)c.muc.push({k:'lam',...p});});}
  else if(m=l.match(/^CÓ\s*:\s*(.+)/i))tach(m[1]).forEach(p=>{canh().ds.push(p.ten);if(p.e||p.cu.length)c.muc.push({k:'lam',...p});});
  else if(m=l.match(/^(VÀO|RA)\s*:\s*(.+)/i))tach(m[2]).forEach(p=>them({k:bo(m[1])==='ra'?'ra':'vao',...p}));
  else if(m=l.match(/^GIỚI\s*THIỆU\s*(?:\(([^)]*)\))?\s*:\s*([^|]+)(?:\|\s*(.+))?$/i)){const p=tach(m[2])[0];if(p){p.vaiTro=(m[3]||'').trim();p.kieuGT=docGioiThieuKieu(m[1]);them({k:'gioi_thieu',...p});}}
  else if(m=l.match(/^HIỆU\s*ỨNG\s*:\s*(.+)/i)){const hx=bo(m[1]);them({k:'fx',loai:/sóng âm|vang|tiếng hét|gào/.test(hx)?'song_am':/va chạm|rơi đầu|vật rơi|đập đầu/.test(hx)?'va_cham':/tim|yêu|thích/.test(hx)?'tim':/giận|tức|nóng/.test(hx)?'gian':/sốc|bất ngờ|sét|chớp/.test(hx)?'soc':/ý tưởng|bóng đèn|sáng kiến/.test(hx)?'y_tuong':/mồ hôi|run/.test(hx)?'mo_hoi':/ngại|đỏ mặt|xấu hổ/.test(hx)?'ngai_do':/mắt xoáy|xoáy mắt/.test(hx)?'mat_xoay':/hỏi chấm|khó hiểu|bối rối|ngơ/.test(hx)?'dau_hoi':/nổ tung|nổ|bùng/.test(hx)?'no_tung':/đóng băng|freeze|đứng hình/.test(hx)?'dong_bang':/sao choáng|chóng mặt|choáng|hoa mắt/.test(hx)?'chong_mat':/buồn nôn|ói/.test(hx)?'buon_non':'lap_lanh'});}
  else if(m=l.match(/^HOOK\s*(?:\(([^)]*)\))?\s*:\s*(.+)/i)){const pp=m[2].split('|').map(x=>x.trim()).filter(Boolean);them({k:'hook',s:pp[0]||'',phu:pp[1]||'',kieuHook:docHookKieu(m[1])});kb.nhanh=1;}
  else if(m=l.match(/^LUẬT\s*:\s*(.+)/i)){const v=m[1].trim();them({k:'luat',s:/^tắt$/i.test(v)?'':v});kb.nhanh=1;}
  else if(m=l.match(/^(?:GIẤY|THÔNG\s*BÁO)\s*:\s*(.+)/i)){const pp=m[1].split('|').map(x=>x.trim()).filter(Boolean);them({k:'giay',tieuDe:pp.length>1?pp[0]:'PHIẾU GHI CHÚ',noiDung:pp.length>1?pp[1]:(pp[0]||''),dau:pp[2]||'ĐÃ KÝ'});kb.nhanh=1;}
  else if(m=l.match(/^(?:TWIST|BẤT\s*NGỜ)\s*:\s*(.+)/i)){them({k:'twist',s:m[1].trim()});kb.nhanh=1;}
  else if(m=l.match(/^RUNG\s*:\s*(.*)/i)){them({k:'rung',manh:/mạnh|to|lớn/i.test(m[1])?1.6:1});}
  else if(m=l.match(/^ĐẾM\s*NGƯỢC\s*:\s*(.*)/i)){them({k:'dem_nguoc',s:m[1].trim()});kb.nhanh=1;}
  else if(m=l.match(/^(?:CHỮ|DẤU)\s*:\s*(.+)/i))them({k:'chu',s:m[1]});else if(m=l.match(/^XOÁY\s*:\s*(.+)/i))them({k:'xoay',s:m[1]});
  else if(m=l.match(/^KẾT\s*:\s*(.+)/i))them({k:'ket',s:m[1].split('|').map(x=>x.trim()).filter(Boolean)});
  else if(m=l.match(/^NGHĨ\s*(?:\(([^)]*)\))?\s*:\s*(.+)/i))them({k:'nghi',ten:m[1]?lay(m[1]):null,s:m[2]});
  else if(m=l.match(/^BẢNG\s*:\s*([^|]+)(?:\|\s*(?:ghi chú\s*:)?\s*(.+))?/i)){cho={k:'bang',ten:m[1].trim(),ghi:(m[2]||'').trim(),hang:[]};them(cho);}
  else if((m=l.match(/^\+\s*(.+?)\s*=\s*(.+)$/))&&cho){cho.hang.push([m[1],m[2]]);them({k:'hang',b:cho,j:cho.hang.length-1});}
  else if(m=l.match(/^KỂ\s*(?:\(([^)]*)\))?\s*:\s*([^|]+?)\s*(?:\|\s*(.+))?$/i)){const x={k:'ke'},h=m[3]||'';let z;if(m[1])x.ai=lay(m[1]);
   if(z=h.match(/^HÌNH\s*:\s*([^(]+?)\s*(?:\((.+)\))?$/i)){x.hinh=timDo(z[1],0)&&!DO_VAT.ten.includes(bo(z[1]))?null:DO_VAT.ma(z[1]);x.chu=z[2]||'';if(!x.hinh&&(x.vat=timDo(z[1])))x.hinh='3d';if(!x.hinh){thieu('do',z[1]);bao(`chưa có đồ vật "${z[1].trim()}", thay bằng cảnh thường`);}}
   else if(z=h.match(/^XOÁY\s*:\s*(.+)$/i))x.xoay=z[1];
   else if(z=h.match(/^HOOK\s*:\s*(.+)$/i)){const pp=z[1].split('|').map(q=>q.trim());x.hook={s:pp[0]||'',phu:pp[1]||''};kb.nhanh=1;}
   else if(z=h.match(/^LUẬT\s*:\s*(.+)$/i)){x.luat=z[1].trim();kb.nhanh=1;}
   else if(z=h.match(/^(?:GIẤY|THÔNG\s*BÁO)\s*:\s*(.+)$/i)){const pp=z[1].split('|').map(q=>q.trim());x.giay={tieuDe:pp.length>1?pp[0]:'PHIẾU GHI CHÚ',noiDung:pp.length>1?pp[1]:(pp[0]||''),dau:pp[2]||'ĐÃ KÝ'};kb.nhanh=1;}
   else if(z=h.match(/^(?:TWIST|BẤT\s*NGỜ)\s*:\s*(.+)$/i)){x.twist=z[1].trim();kb.nhanh=1;}
   else if(z=h.match(/^GIỚI\s*THIỆU\s*:\s*([^|]+)(?:\|\s*(.+))?$/i)){const pp=tach(z[1]).slice(0,1);if(pp.length){x.nguoi=pp;x.tia=1;x.gioiThieu=1;x.vaiTro=(z[2]||'').trim();}}
   else if(z=h.match(/^NỔI BẬT\s*:\s*(.+)$/i)){x.nguoi=tach(z[1]).slice(0,1);x.tia=1;}
   else if(z=h.match(/^VÀO\s*:\s*(.+)$/i)){x.nguoi=tach(z[1]);x.vao=1;}else if(z=h.match(/^\*?\s*(.+?)\s+tát\s+(.+)$/i)){x.nguoi=[...tach(z[1]),...tach(z[2])];x.nguoi[0].cu=['tát'];x.nguoi[1].e='ngac';}
   else if(h)x.nguoi=tach(h);noi(x,m[2]);}
  else if(m=l.match(/^\*\s*(.+?)\s+tát\s+(.+)$/i)){them({k:'lam',ten:lay(m[1]),cu:['tát'],e:'gian'});them({k:'lam',ten:lay(m[2]),cu:[],e:'ngac',cung:1});}
  else if(m=l.match(/^\[\s*([^:\]]+?)\s*:\s*([^\]]+)\]$/)){const g=docNgoac(m[2]);if(g.la.length)bao(`chưa có cử chỉ "${g.la.join(', ')}", bỏ qua`);them(gan({k:'lam',ten:lay(m[1]),e:g.e,cu:g.cu},g));}
  else if(m=l.match(/^ĐẶT\s*:\s*(.+)/i))m[1].split(/[;,]/).forEach(t=>{t=t.trim();if(!t)return;const id=timDo(t);if(id)(canh().dat=c.dat||[]).push(id);else{thieu('do',t);bao(`chưa có đồ "${t}"`);}});
  else if(m=l.match(/^([^:("]{1,30}?)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/)){const g=docNgoac(m[2]);if(g.la.length)bao(`chưa hiểu "${g.la.join(', ')}", bỏ qua`);noi(gan({k:'noi',ai:lay(m[1]),e:g.e,cu:g.cu},g),m[3]);}
  else if(m=l.match(/^([^:(]{1,30}?)\s*\(([^)]*)\)$/)){const g=docNgoac(m[2]);them(gan({k:'lam',ten:lay(m[1]),e:g.e,cu:g.cu},g));}
  else noi({k:'ke'},l);}
 // ai kể: mặc định giọng Adam bựa cho Méo Cam Studio (vẫn cho phép từng nhân vật nói giọng riêng)
 const coThoai=kb.canh.some(c=>c.muc.some(x=>x.k==='noi'));if(!kb.kieu)kb.kieu=coThoai?'thoai':'ke';const toi=kb.loi.some(l=>l.ke&&/(^|\s)(tôi|mình|tớ)(\s|,|$)/i.test(l.loi));
 if(ke)ke=lay(ke);else if(toi)ke=Object.keys(vai).find(k=>/^(tôi|mình|adam|méo cam)$/i.test(k))||(Object.keys(vai)[0]||(vai['Adam']='adam','Adam'));kb.ke=ke;if(gKe===null)gKe=o.kieu==='cotich'?'Thiền Tâm Đức':'Adam bựa';
 for(const c of kb.canh)for(const x of c.muc)if(x.i!==undefined){const L=kb.loi[x.i];L.giong=x.k==='ke'?(x.ai?giongCua(x.ai):gKe):giongCua(x.ai);}
 for(const c of kb.canh){const d=new Set(c.ds);for(const x of c.muc){for(const a of[x.k==='noi'?x.ai:null,x.k==='bang'?null:x.ten,x.k==='trao'?x.tu:null,x.k==='trao'?x.den:null,...(x.nguoi||[]).map(p=>p.ten)])if(a)d.add(a);}if(!d.size&&ke)d.add(ke);if(!d.size&&Object.keys(vai).length)d.add(Object.keys(vai)[0]);c.ds=[...d];}
 kb.canh=kb.canh.filter(c=>c.muc.length);if(kb.doan)kb.canh=kb.canh.reduce((R,c)=>{const q=R[R.length-1];if(q&&q.id===c.id&&q.b===c.b){q.muc.push(...c.muc);q.ds=[...new Set([...q.ds,...c.ds])];}else R.push(c);return R;},[]);const kiem={};for(const[a,v]of Object.entries(vai)){if(kiem[v])kb.bao.push(`${a} và ${kiem[v]} cùng một kiểu nhân vật nên trông giống hệt nhau`);kiem[v]=a;}
 for(const c of kb.canh)if(c.dat)c.id=canhCoDo(c.id,c.dat);tachDauDay(kb);if(!kb.ten)kb.ten=(kb.loi[0]?kb.loi[0].hien.split(/\s+/).slice(0,8).join(' '):'Phim');kb.bao=[...new Set(kb.bao)];
 if(typeof bienDichIR==='function'){kb.ir=bienDichIR(kb,{raw:s});kb.validation=kiemDinhKB(s,kb,kb.ir);}
 return kb;}

// Gọi điện: người ở đầu dây bên kia phải ở nơi của họ, không đứng chung phòng với người gọi.
const NHA={me:'nha_que_trong',bo:'nha_que_trong',ba:'nha_que_trong',ong:'nha_que_trong',me_ngheo:'nha_que_trong',ba_chu:'nha_ba_chu',chu_quan:'quan_mi',co_giao:'van_phong',thay_giao:'van_phong',tu_van:'van_phong',bac_si:'van_phong',tong_tai:'van_phong'};
function canhCoDo(id,dat){const G=KHO[id],ma='tu_dat_'+id+'_'+dat.join('_');if(KHO[ma])return ma;KHO[ma]={...G,tu:1,goc:G.goc||id,luoi:null,anh(g,b){G.anh&&G.anh(g,b);},dung(L,b){let M=L;if(G.luoi){const q=G.luoi();for(let i=0;i<q.v.length;i++)L.v.push(q.v[i]);L.b.push(...q.b);L.s.push(...q.s);}else G.dung(L,b);const[,X,Z]=G.thu||[0,0,3];dat.slice(0,4).forEach((d,i)=>{let best=[1e9,0,0];for(const x of i%2?[1.05,1.35,-1.05,-1.35,.7,-.7]:[-1.05,-1.35,1.05,1.35,-.7,.7])for(const z of[Z+.75,Z+.45,Z+1.1]){let p=Math.abs(x-(i%2?1.05:-1.05))*.6+Math.abs(z-Z-.75);for(const[a,e]of L.b)if(e[1]>.12&&a[1]<1.4&&x>a[0]-.35&&x<e[0]+.35&&z>a[2]-.3&&z<e[2]+.3)p+=5;if(p<best[0])best=[p,x,z];}
  const[,x,z]=best,P=new Luoi(),D=VAT[d],up=D.cam==='dat'||D.cam==='keo'?0:D.cam==='xach'?.45:.10,q=x>0?.35:-.35,c=Math.cos(q),s_=Math.sin(q),k=D.co||1;D.ve(P,()=>[0,0,.001,.001]);for(let i=0;i<P.v.length;i+=12){const[a,e,f]=P.v.slice(i,i+3),[m,n,o]=P.v.slice(i+3,i+6);P.v[i]=x+(a*c+f*s_)*k;P.v[i+1]=e*k+up;P.v[i+2]=z+(-a*s_+f*c)*k;P.v[i+3]=m*c+o*s_;P.v[i+5]=-m*s_+o*c;}for(let i=0;i<P.v.length;i++)L.v.push(P.v[i]);L.b.unshift([[x-.4*k,0,z-.28],[x+.4*k,.8,z+.28]]);});}};return ma;}
const gocCanh=id=>(KHO[id]||{}).goc||id;
const DTHOAI=p=>p.cu&&p.cu.some(k=>k==='gọi điện'||k==='xem điện thoại');
function tachDauDay(kb){if(kb.kieu!=='ke')return;const xa=(p,c)=>{const n=NHA[vaiGoc(kb.vai[p.ten])];return n&&p.ten!==kb.ke&&n!==c.id&&!(n==='nha_que_trong'&&c.id==='san_nha_que')?n:null;},co=kb.canh.some(c=>c.muc.some(x=>(x.nguoi||[]).some(DTHOAI)||/gọi điện|điện thoại|nhắn tin|cuộc gọi|đầu dây|gọi video/i.test(x.hien||'')));if(!co)return;const R=[];
 for(const c of kb.canh){const gap=new Set();for(const x of c.muc)if(x.nguoi&&x.nguoi.length>1&&!x.nguoi.some(DTHOAI))x.nguoi.forEach(p=>gap.add(p.ten)); // đã đứng cùng nhau ngoài đời trong cảnh này
  const goi=new Set();for(const x of c.muc)for(const p of x.nguoi||[])if(DTHOAI(p)&&xa(p,c)&&!gap.has(p.ten))goi.add(p.ten);const rieng=/^(phong_tro|phong_giat|lop_hoc|may_bay|xuong)$/.test(c.id);
  let q=null;const mo=(id,b,m)=>{if(!q||q.id!==id){q={...c,id,b,muc:[],ds:[],noi:m};R.push(q);}return q;};
  for(const x of c.muc){let n=null;if(x.nguoi&&x.nguoi.length){const X=x.nguoi.filter(p=>goi.has(p.ten)||rieng&&x.nguoi.length===1&&xa(p,c)&&!gap.has(p.ten)),G=x.nguoi.filter(p=>!X.includes(p));if(X.length){const noiX=X.some(p=>p.cu.includes('nói')),noiG=G.some(p=>p.cu.includes('nói'));if(!G.length||noiX&&!noiG){n=xa(X[0],c);x.nguoi=X;for(const p of X)if(!DTHOAI(p))p.cu=['gọi điện',...p.cu.filter(k=>k==='nói')];}else x.nguoi=G;}}
   const Q=n?mo(n,KHO[n].buoi[0],1):mo(c.id,c.b,R.length&&q?1:0);Q.muc.push(x);for(const p of x.nguoi||[])if(!Q.ds.includes(p.ten))Q.ds.push(p.ten);}
  for(const Q of R)if(!Q.ds.length&&kb.ke)Q.ds.push(kb.ke);}
 kb.canh=R;}

// Truyện viết thường (không có dòng CẢNH): tự chia câu, tự đoán nơi, người, cử chỉ
function tuChia(s,kb){kb.doan=1;const R=[],D=s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);let dau=[];const cotich=/ngày xửa|ngày xưa|nhà vua|công chúa|ông bụt|tấm cám|thạch sanh|phú ông|hoàng tử/i.test(s);
 if(D.length>1&&D[0].split(/\s+/).length<=12&&!/[.!?:"]$/.test(D[0])&&!LENH.test(D[0]))R.push('TÊN: '+D.shift());
 let noi_=null,cuoi_=null;const theo=t=>{const q=timNoi(t.replace(/^.*?:/,''))||null;let id=q&&!q.gan?q.id:null;if(id&&cotich!==(KHO[id].kenh==='cotich')&&!(cotich&&id==='canh_dong')){const L=Object.entries(NOI_).filter(([k])=>(KHO[k].kenh==='cotich')===cotich).find(([,L])=>L.some(n=>n.length>2&&coTu(bo(t),n)));id=L?L[0]:null;}const dem=/đêm|khuya|tối hôm/i.test(t)?', đêm':/chiều/i.test(t)?', chiều':/sáng/i.test(t)?', sáng':'';if(!noi_&&!id)id=cotich?'lang_da':'phong_tro';if(id&&id!==noi_){noi_=id;R.push(`CẢNH: ${id==='phong_tro'?'phòng trọ':NOI_[id][0]}${dem}`);}};
 for(const l of D){if(LENH.test(l)){(noi_||/^(TÊN|KIỂU|VAI|NHẠC|KHUNG|NGƯỜI KỂ)/i.test(l)?R:R).push(l);continue;}
  const m=l.match(/^([^:"]{1,24}?)\s*(\([^)]*\))?\s*:\s*(.+)$/);if(m&&m[1].split(/\s+/).length<=4&&(timVai(m[1])||/^\p{Lu}/u.test(m[1]))&&!/(nói|hỏi|bảo|rằng)$/i.test(m[1])){theo(m[3]);R.push(l);continue;}
  for(let c of l.match(/[^.!?…]+[.!?…]*["”]?/g)||[l]){c=c.trim();if(c.length<2)continue;const P=[];const w=c.split(/\s+/).length;if(w>22){let q='';for(const x of c.split(/(?<=[,;:])\s+/)){if(q&&(q+' '+x).split(/\s+/).length>18){P.push(q);q=x;}else q=q?q+' '+x:x;}P.push(q);}else P.push(c);
   for(const x of P){theo(x);const ng=[];if(cotich||/mẹ|bố|chủ|thầy|cô|bà|bác sĩ|tư vấn/i.test(x))for(const[id,v]of Object.entries(VAI)){if(!v.goi)continue;const g=v.goi.find(g=>(g.length>2||g==='mẹ'||g==='bố')&&coTu(bo(x),g));if(g&&!ng.some(y=>y[1]===id)&&(cotich?/trai_ngheo|co_|di_ghe|but|vua|hoang|cong_chua|linh|phu_ong|me_ngheo|yeu/.test(id):/^(me|bo|chu_quan|ba_chu|co_giao|thay_giao|tu_van|bac_si)$/.test(id)))ng.push([g[0].toUpperCase()+g.slice(1),id]);}
    const toi=/(^|\s)(tôi|mình)(\s|,|\.|$)/i.test(x);let h=ng.slice(0,2).map(y=>y[0]);const que=/^(san_nha_que|nha_que_trong|canh_dong|lang_da)$/.test(noi_),nhaMe=!cotich&&h.some(a=>/^(Mẹ|Bố)$/.test(a));if(h.length)cuoi_=h[0];else if(!toi&&cuoi_&&/^(rồi |thế là |lúc ấy,? )?(ông|bà|anh|cô|chú|thầy|mẹ)(\s)/i.test(x))h=[cuoi_];if(nhaMe&&!que){const chu_=/^(rồi |đúng lúc đó,? |lúc ấy,? |hôm ấy,? |thế là )?(mẹ|bố)\s/i.test(x);h=h.filter(a=>!/^(Mẹ|Bố)$/.test(a));if(chu_){const a=/^.{0,16}bố/i.test(x)?'Bố':'Mẹ';R.push('CẢNH: trong nhà quê','KỂ: '+x.replace(/\|/g,',')+` | ${a} (gọi điện${/hỏi|nói|bảo|dặn/i.test(x)?', nói':''})`,`CẢNH: ${noi_==='phong_tro'?'phòng trọ':NOI_[noi_][0]}`);continue;}}if(toi)h=['Tôi',...h.filter(a=>a!=='Tôi')].slice(0,2);R.push('KỂ: '+x.replace(/\|/g,',')+(h.length?' | '+h.join('; '):''));}}}
 return R.join('\n');}

// ---------- ĐẠO DIỄN ----------
let KB_,TL_,ENV_=[];const ENVs=t=>{const i=t*60,a=i|0;return tr(ENV_[a]||0,ENV_[a+1]||0,i-a);};
const RONG=1080;
// Vùng an toàn chuẩn 9:16 Portrait (1080x1920) — tránh UI TikTok/Shorts ở đáy & vùng tai thỏ trên
const SAFE_916={w:1080,h:1920,topMin:110,leftMin:32,rightMax:1048,faceMin:320,faceMax:1220,subY:1480,chuSubY:1280,bottomSafe:1720};
// Kiểm tra an toàn toàn khung 9:16: đầu, thân, bàn tay, đạo cụ cầm tay và vùng phụ đề (Workstream E4 + P0.2)
function kiemTraAnToan916(cam,nguoi,coPhuDe,opts={}){
 const canhBao=[],issues=[],subTop=coPhuDe?(opts.subTop||SAFE_916.subY-120):SAFE_916.bottomSafe;
 const sceneId=opts.sceneId||null,shotId=opts.shotId||null;
 for(const n of nguoi||[]){
  if(!n||!n.d||!n.d.vt||n.intentionalOffscreen)continue;
  const[x,y,z]=n.d.vt,sc=n.d.sc||1,ten=n.p?n.p.ten:(n.vai||'actor');
  const dauP=pj(cam,[x,y+1.65*sc,z]),chanP=pj(cam,[x,y+.05,z]);
  if(dauP[0]<SAFE_916.leftMin||dauP[0]>SAFE_916.rightMax){
   const msg=`${ten}: mặt lệch biên ngang (${Math.round(dauP[0])}px)`;
   canhBao.push(msg);issues.push({severity:'ERROR',code:'HEAD_OUT_OF_FRAME_X',sceneId,shotId,actor:ten,edge:dauP[0]<SAFE_916.leftMin?'left':'right',detail:msg});
  }
  if(dauP[1]<SAFE_916.topMin||dauP[1]>subTop){
   const msg=`${ten}: mặt ngoài vùng an toàn dọc (${Math.round(dauP[1])}px)`;
   canhBao.push(msg);issues.push({severity:'ERROR',code:'HEAD_OUT_OF_FRAME_Y',sceneId,shotId,actor:ten,edge:dauP[1]<SAFE_916.topMin?'top':'bottom',detail:msg});
  }
  if(opts.checkFullBody&&(chanP[1]>SAFE_916.h+80||chanP[1]<SAFE_916.topMin)){
   const msg=`${ten}: thân/chân bị cắt khỏi khung dọc (${Math.round(chanP[1])}px)`;
   canhBao.push(msg);issues.push({severity:'WARNING',code:'BODY_CROPPED_Y',sceneId,shotId,actor:ten,edge:chanP[1]<SAFE_916.topMin?'top':'bottom',detail:msg});
  }
  if(n.d.J&&n.d.J[5]&&n.d.J[8]&&typeof raNgoai==='function'){
   for(const[ji,lbl]of[[5,'tay trái'],[8,'tay phải']]){
    const hp=pj(cam,raNgoai(n.d,n.d.J[ji]));
    if(hp[0]<10||hp[0]>SAFE_916.w-10||hp[1]<40||hp[1]>SAFE_916.h-40){
     const msg=`${ten}: ${lbl} bị cắt rìa khung (${Math.round(hp[0])},${Math.round(hp[1])})`;
     canhBao.push(msg);issues.push({severity:opts.requireHands?'ERROR':'WARNING',code:'HAND_CROPPED',sceneId,shotId,actor:ten,detail:msg});
    }
   }
  }
  if(n.do&&!n.intentionalOffscreenProp&&n.d.J&&n.d.J[8]&&typeof raNgoai==='function'){
   const pp=pj(cam,raNgoai(n.d,n.d.J[8]));
   if(pp[0]<20||pp[0]>SAFE_916.w-20||pp[1]<60||pp[1]>subTop+80){
    const msg=`${ten}: đạo cụ "${n.do}" bị cắt hoặc chạm vùng phụ đề`;
    canhBao.push(msg);issues.push({severity:opts.requireProps?'ERROR':'WARNING',code:'PROP_CROPPED',sceneId,shotId,actor:ten,prop:n.do,detail:msg});
   }
  }
 }
 if(coPhuDe&&opts.subtitleBox){
  const sb=opts.subtitleBox;
  if(sb.x0<24||sb.x1>SAFE_916.w-24||sb.y1>SAFE_916.bottomSafe+60){
   const msg=`Phụ đề vượt vùng an toàn 9:16 (${Math.round(sb.x0)}..${Math.round(sb.x1)}, y=${Math.round(sb.y1)})`;
   canhBao.push(msg);issues.push({severity:'ERROR',code:'SUBTITLE_OUT_OF_SAFE_AREA',sceneId,shotId,detail:msg});
  }
 }
 return{ok:!issues.some(i=>i.severity==='ERROR'||i.severity==='BLOCKER'),canhBao,issues};
}
const CARD_SHOTS_916=new Set(['hook','luat','giay','twist','dem_nguoc','ket','bang','hinh','xoay','the','tia']);
function kiemTraAnToanToanPhim916(tl){
 const issues=[],checked=[];
 for(let si=0;si<(tl.shots||[]).length;si++){
  const s=tl.shots[si];
  if(CARD_SHOTS_916.has(s.k))continue;
  const c=tl.canh[s.ci];if(!c)continue;
  const D=KHO[c.id]||{};
  const P=Object.values(c.P||{}).filter(p=>p.cho);
  if(!P.length)continue;
  const tMid=(s.t0+s.t1)/2,samples=[s.t0+.05,tMid,Math.max(s.t0+.05,s.t1-.05)];
  const requireInteract=!!(s.intent&&s.intent.purpose==='interact');
  for(const ts of samples){
   const vis=P.filter(p=>p.hien&&p.hien.some(([a,b])=>a<=ts+.01&&b>ts));
   if(!vis.length)continue;
   const cam=mayQuay(s,c,D,vis,ts);
   const nguoi=vis.map(p=>{
    const q=dien_(p,ts,vis,D.ngoaiTroi),v=q.van?q.van(ts):q;
    const sc=((VAI[p.vai]||{}).sc||1)*scaleCua(p,ts);
    const cv_=q.vat&&q.vat(ts);
    const inFocus=!s.ai||!s.ai.length||s.ai.includes(p.ten);
    return{p,vai:p.vai,do:cv_&&cv_.id,intentionalOffscreen:!inFocus||!!p.offscreen,d:{vt:[v.x,0,v.z],sc}};
   });
   const sub=tl.phude&&tl.phude.find(p=>ts>=p.t0&&ts<p.t1);
   const subBox=sub?{x0:Math.max(40,540-Math.min(480,(sub.s||'').length*18)),x1:Math.min(1040,540+Math.min(480,(sub.s||'').length*18)),y1:SAFE_916.subY+44}:null;
   const res=kiemTraAnToan916(cam,nguoi,!!sub,{sceneId:`scene_${s.ci+1}`,shotId:`shot_${si}`,checkFullBody:(s.k==='toan'||s.k==='rong'||s.k==='hanh_dong'),requireHands:requireInteract,requireProps:requireInteract,subtitleBox:subBox});
   if(res.issues.length)issues.push(...res.issues);
  }
  checked.push(si);
 }
 return{ok:!issues.some(i=>i.severity==='ERROR'||i.severity==='BLOCKER'),checkedShots:checked.length,issues};
}
// Đạo diễn góc máy có chấm điểm deterministic & giữ trục 180 độ (Workstream E1 & E2)
function chonGocMayDaoDien(candidates,ctx={}){
 const list=candidates&&candidates.length?candidates:['trung','can','rong'];
 let best=list[0],bestScore=-1e9;
 for(let idx=0;idx<list.length;idx++){
  const k=list[idx];
  let sc=50;
  if(ctx.prevShot===k)sc-=18;
  if(ctx.strongEmotion&&(k==='can'||k==='sieu_can'||k==='phan_ung'))sc+=24;
  if(ctx.hasHandover&&(k==='hai_nguoi'||k==='trung'||k==='nhom'))sc+=26;
  if(ctx.fullBodyAction&&(k==='hanh_dong'||k==='rong'||k==='toan'))sc+=25;
  if(ctx.actorCount>=5&&ctx.shotIdx===0&&k==='toan')sc+=30;
  if(ctx.actorCount>=5&&ctx.shotIdx>0&&(k==='can'||k==='trung'||k==='hai_nguoi'))sc+=16;
  if(ctx.actorCount===2&&(k==='hai_nguoi'||k==='qua_vai'||k==='can'))sc+=12;
  if(ctx.isTableScene&&(k==='rong'||k==='nhom'))sc+=14;
  if(ctx.purpose==='establish'&&(k==='toan'||k==='rong'))sc+=22;
  if(ctx.purpose==='react'&&(k==='phan_ung'||k==='can'))sc+=20;
  // Deterministic tie-break dựa theo chỉ số shot
  sc+=((idx+((ctx.shotIdx||0)%list.length))%list.length)*.01;
  if(sc>bestScore){bestScore=sc;best=k;}
 }
 return{shotType:best,score:Number(bestScore.toFixed(2))};
}
// tìm chỗ đứng động cho MỌI số lượng nhân vật (1..12+) tối ưu riêng cho Portrait 9:16: xếp nhiều lớp chiều sâu xen kẽ (staggered multi-depth) chống che mặt & tránh nội thất
function choDung(S,n){const thu=S.thu||[0,0,3],[,X,Z]=thu,V=(S.vat||[]).filter(([a,b])=>b[1]>.12&&a[1]<1.5&&(b[0]-a[0])<5),cz=(S.cam&&S.cam.z)??-1,f=(S.cam&&S.cam.f)||1330;const dung_=(x,z,r=.28)=>{let p=0;for(const[a,b]of V){const dx=Math.max(a[0]-x,0,x-b[0]),dz=Math.max(a[2]-z,0,z-b[2]),q=Math.hypot(dx,dz);if(q<r)p+=6+(r-q)*20;}for(const[a,b]of V)if(b[1]>.75&&b[2]<z&&a[2]>cz+.5){const k=(z-cz)/((a[2]+b[2])/2-cz),x0=a[0]*k,x1=b[0]*k;if(x>x0-.14&&x<x1+.14)p+=5;}return p;};
 // Nhóm đông (>=5) trong khung dọc 9:16: ưu tiên chiều sâu z, mỗi hàng 3-4 người xen kẽ chống che mặt
 if(n>4){
  const perRow=n>=10?4:3,rows=Math.ceil(n/perRow),R=[];
  for(let r=0;r<rows;r++){
   const cnt=Math.min(perRow,n-r*perRow);
   const zRow=Z-0.18+r*0.64;
   const riaRow=(zRow-cz)*W/2/f*.94-.32;
   const span=Math.min(riaRow*1.82,(cnt-1)*.78);
   const stagger=(r%2&&cnt<perRow)?.16:(r%2?.12:0);
   for(let j=0;j<cnt;j++){
    let x=cnt===1?0:(-span/2+span*(j/(cnt-1)))+stagger;
    x=Math.max(-riaRow,Math.min(riaRow,x));
    let bestZ=zRow,bestP=dung_(x,zRow,.22);
    for(const dz of[.18,-.18,.34]){const q=dung_(x,zRow+dz,.22)+Math.abs(dz);if(q<bestP){bestP=q;bestZ=zRow+dz;}}
    const ria=(bestZ-cz)*W/2/f*.90-.30;
    R.push({x,z:bestZ,hang:r,tr:Math.max(-ria,x-.35),ph:Math.min(ria,x+.35)});
   }
  }
  return R;
 }
 const kc=n===1?0:n===2?1.22:n===3?1.04:.88,minSep=n<=2?.88:.76;let best=null;for(let cx=-1;cx<=1.01;cx+=.1)for(let dz=-.5;dz<=.51;dz+=.1){const P=[];let c=Math.abs(cx-(n===1?X:X*.35))*1.3+Math.abs(dz)*1.2;for(let i=0;i<n;i++){const x=cx+(i-(n-1)/2)*kc,z0=Z+dz+(n>2&&i===1?.24:0);let b=null;for(const e of[0,.22,-.22,.42]){const q=dung_(x,z0+e)+Math.abs(e)*2;if(!b||q<b[0])b=[q,z0+e];}const ria=(b[1]-cz)*W/2/f*.98-.38;if(Math.abs(x)>ria)c+=(Math.abs(x)-ria)*14;c+=b[0];P.push({x,z:b[1]});}
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const d=Math.hypot(P[i].x-P[j].x,(P[i].z-P[j].z)*.55);if(d<minSep)c+=(minSep-d)*32;}
  if(!best||c<best[0])best=[c,P];}
 // nới tách lần cuối nếu còn gần nhau
 const R=best[1].sort((a,b)=>a.x-b.x);for(let it=0;it<4;it++)for(let i=0;i<R.length-1;i++){const dx=R[i+1].x-R[i].x;if(dx<minSep){const push=(minSep-dx)*.52;R[i].x-=push;R[i+1].x+=push;}}
 // khoảng đi ngang được
 return R.map(p=>{const di_=s=>{let d=0;while(d<1.5&&dung_(p.x+s*(d+.1),p.z,.22)<.5)d+=.1;return p.x+s*d;};const ria=(p.z-cz)*W/2/f*.9-.32;return{...p,hang:0,tr:Math.min(p.x,Math.max(-ria,di_(-1))),ph:Math.max(p.x,Math.min(ria,di_(1)))};});}
const CANH_={};function layCanh(id,b){const k=id+':'+b;if(CANH_[k]){CANH_[k].dung_=performance.now();return CANH_[k];}const L=Object.entries(CANH_);if(L.length>=3){const[x,S]=L.sort((a,b)=>a[1].dung_-b[1].dung_)[0],g=S.P.g;for(const q of[S.P.tC,S.P.tN,S.P.tA])g.deleteTexture(q);g.deleteFramebuffer(S.P.fb);g.deleteVertexArray(S.P.vao);g.deleteProgram(S.P.p);g.deleteProgram(S.P.e);delete CANH_[x];}const S=moCanh(id,b);S.dung_=performance.now();return CANH_[k]=S;}
const hopCanh={};function choCua(id,n){const k=id+n;if(hopCanh[k])return hopCanh[k];const D=KHO[id];let L;if(D.luoi)L=D.luoi();else{L=new Luoi();if(!L_||!L_.hoa){L_=L_||{};L_.hoa=L_.hoa||(R=>[...Array(34)].map(()=>[R(),R(),R(),R()]))(sr(77));}D.dung(L,D.buoi[0]);}return hopCanh[k]=choDung({...D,vat:L.b},n);}
// Chia câu thành các cụm ngắn (3-5 từ / 1 dòng) cho phụ đề karaoke, không hiện cả câu dài
const PHAN_K=(s,maxW=4,maxC=22)=>{const w=s.trim().split(/\s+/).filter(Boolean),R=[];let cur=[];for(const x of w){const next=[...cur,x].join(' ');if(cur.length&&(cur.length>=maxW||next.length>maxC)){R.push(cur);cur=[x];}else{cur.push(x);if(/[,.;:!?…]$/.test(x)&&cur.length>=2){R.push(cur);cur=[];}}}if(cur.length)R.push(cur);return R;};
function vePhuDeKaraoke(g,p,t){
 const k=mem((t-p.t0+.04)/.08),tu=p.tu||[];if(!tu.length)return;
 const full=tu.map(x=>x.w).join(' ');let q=72;g.font=`900 ${q}px T`;
 const tot0=g.measureText(full).width;if(tot0>W-110)q*=(W-110)/tot0;
 g.save();g.globalAlpha=k;g.font=`900 ${q}px T`;g.textAlign='left';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=q*.24;g.strokeStyle='#0e0826';
 const sp=g.measureText(' ').width,ws=tu.map(x=>g.measureText(x.w).width);
 const tot=ws.reduce((a,b)=>a+b,0)+sp*Math.max(0,tu.length-1);
 let x=W/2-tot/2;const y=SAFE_916.subY;
 tu.forEach((u,i)=>{
  const w=ws[i],prog=t<=u.t0?0:t>=u.t1?1:(t-u.t0)/Math.max(.01,u.t1-u.t0);
  const sc=prog>0&&prog<1?1+.07*Math.sin(prog*Math.PI):1,cx=x+w/2;
  g.save();g.translate(cx,y);g.scale(sc,sc);g.translate(-cx,-y);
  // 1. Nền chữ trắng viền đen (không nền hộp)
  g.strokeText(u.w,x,y);g.fillStyle='#ffffff';g.fillText(u.w,x,y);
  // 2. Lớp chữ vàng chạy mượt từ trái sang phải đúng theo nhịp nói
  if(prog>0){g.save();g.beginPath();g.rect(x-q*.2,y-q,w*prog+q*.25,q*2);g.clip();g.strokeText(u.w,x,y);g.fillStyle='#ffe234';g.fillText(u.w,x,y);g.restore();}
  g.restore();
  x+=w+sp;
 });
 g.restore();
}
// ai là người đeo kính trong câu kể: người được nhắc gần nhất trước chữ "đeo kính"
function aiDeo(s,T,ke){const f=x=>x.normalize('NFC').toLowerCase().replace(/[^\p{L}\d]+/gu,' ').trim(),m=(' '+f(s)).match(/^(.*?) (đeo|mang) (cặp )?kính( |$)/);if(!m)return null;let r=null,i=-1;for(const t of T)for(const q of t===ke?['tôi','mình',f(t)]:[f(t),f(t).split(' ')[0]]){const k=(m[1]+' ').lastIndexOf(' '+q+' ');if(k>i){i=k;r=t;}}return r;}
const LAY=x=>{const o={};for(const k of['do','doc','kinh','non'])if(x[k]!==undefined)o[k]=x[k];return o;};
// Tự nhận diện ngữ cảnh của mọi cảnh (họp, quán nước, ăn uống, công vụ, làm việc) để xếp chỗ ngồi & góc máy phù hợp
function nguCanhCua(id){const D=KHO[id]||{};if(D.sanKhau)return D.sanKhau;if(typeof DIA_DIEM==='object'&&DIA_DIEM[id]&&DIA_DIEM[id].sanKhau)return DIA_DIEM[id].sanKhau;const t=bo((D.ten||'')+' '+id);
 if(/hop|họp/.test(t))return{macDinh:'hop'};
 if(/tra_da|ca_phe|cà phê|trà đá|trà sữa/.test(t))return{macDinh:'quan_nuoc'};
 if(/quan_an|quan_pho|phong_an|pantry|quan_mi|quán ăn|quán phở|phòng ăn|nhà hàng/.test(t))return{macDinh:'an_uong'};
 if(/canh_sat|cong_an|tiep_dan|le_tan/.test(t))return{macDinh:'cong_vu'};
 return null;}
const DONG_DI=new Set(['đi','chạy','chạy nước rút','nhảy','nhảy mừng','nhảy cẫng','quỳ','đi vào','chỉ bảng','in máy','đứng dậy','phục vụ','bấm thang máy']);
function phanLoaiVaiCanh(c){
 const diem={};for(const a of c.ds||[])diem[a]=1;
 for(const x of c.muc||[]){
  if(x.k==='noi'&&x.ai)diem[x.ai]=(diem[x.ai]||0)+5;
  if(x.k==='lam'&&x.ten)diem[x.ten]=(diem[x.ten]||0)+3;
  if(x.k==='trao'){if(x.tu)diem[x.tu]=(diem[x.tu]||0)+4;if(x.den)diem[x.den]=(diem[x.den]||0)+4;}
  if(x.k==='kich_thuoc'&&x.ten)diem[x.ten]=(diem[x.ten]||0)+4;
  for(const q of x.nguoi||[])diem[q.ten]=(diem[q.ten]||0)+3;
 }
 return diem;
}
function vatCanCuaCanh(id){
 const D=KHO[id];if(!D)return[];
 let L;
 if(D.luoi)L=D.luoi();
 else{L=new Luoi();if(!L_||!L_.hoa){L_=L_||{};L_.hoa=(R=>[...Array(34)].map(()=>[R(),R(),R(),R()]))(sr(77));}D.dung(L,D.buoi[0]);}
 return(L.b||[]).filter(([a,b])=>b[1]>.12&&a[1]<1.5&&(b[0]-a[0])<5);
}
function dungKB(kb,dai,wordTimings){KB_=kb;
 if(kb&&kb.isEpisodeV2&&kb.canonicalIR&&typeof EpisodeEngine==='object'&&typeof EpisodeEngine.compileIRToTimeline==='function'){
  return TL_=EpisodeEngine.compileIRToTimeline(kb.canonicalIR,dai,wordTimings);
 }
 const norm=typeof chuanHoaKichBanChoDaoDien==='function'?chuanHoaKichBanChoDaoDien(kb):{scenes:kb.canh,mode:kb.kieu,style:kb.phongCach};const kinh={},non={},vatGiu={},scaleGiu={},daGT=new Set(),envStore={};const propMgr=typeof taoQuanLyVat==='function'?taoQuanLyVat():null;const tl={canh:[],shots:[],noi:[],am:[],phude:[],nguoi:[],luat:[],propState:propMgr?propMgr.state:null,interactionIssues:[],envStates:[],envStore,ir:norm.ir||kb.ir||null};let t=0,luatHien='',soGT=0;const am=(t,ten,to=1)=>tl.am.push({t:Math.max(0,t),ten,to}),ke=norm.mode==='ke',nhanh=!!kb.nhanh||norm.style==='hai_van_phong',pc=norm.style||'tu_dong';
 (norm.scenes||kb.canh).forEach((c,ci)=>{const t0=t,P={},D=KHO[c.id],NC=nguCanhCua(c.id),diemVai=phanLoaiVaiCanh(c),nhom=ke?null:[...c.ds].sort((a,b)=>(diemVai[b]||0)-(diemVai[a]||0)),envKey=c.env_key||c.id;if(!envStore[envKey]||c.resetEnv){envStore[envKey]=typeof taoTrangThaiMoiTruong==='function'?taoTrangThaiMoiTruong(c.id):null;}const envState=envStore[envKey];tl.envStates.push(envState);const QUE=/^(me|bo|ba|ong|me_ngheo)$/,maXa=c.ds.find(a=>{const n=NHA[vaiGoc(kb.vai[a])];return n&&n!==c.id&&!QUE.test(vaiGoc(kb.vai[a]))&&c.muc.some(x=>(x.ten===a||x.ai===a)&&DTHOAI(x));}),goi=c.muc.some(x=>(x.cu||[]).includes('gọi điện')||(x.nguoi||[]).some(p=>p.cu.includes('gọi điện')))||c.muc.some(x=>x.hien&&/gọi điện|a ?lô|gọi video/i.test(x.hien)),coQ=c.ds.some(a=>QUE.test(vaiGoc(kb.vai[a]))),haiNoi=c.hai&&c.hai.id!==c.id?c.hai:goi&&coQ&&c.ds.some(a=>!QUE.test(vaiGoc(kb.vai[a])))&&!/que|dong|nha_tranh/.test(c.id)?{id:'nha_que_trong'}:!ke&&maXa&&c.ds.length>1?{id:NHA[vaiGoc(kb.vai[maXa])]}:null,benB=a=>!!haiNoi&&(c.hai&&c.hai.id!==c.id?(coQ?QUE.test(vaiGoc(kb.vai[a])):a!==c.ds[0]):maXa&&haiNoi.id!=='nha_que_trong'?a===maXa:QUE.test(vaiGoc(kb.vai[a])));const them=(a,x)=>P[a]=P[a]||{ten:a,vat:vatGiu[a]?[[t0-1,vatGiu[a],0,1]]:[],scaleT:[[t0-1,scaleGiu[a]||1,.01]],kinhT:[[-1,kinh[a]||0]],nonT:[[-1,non[a]||0]],ben:benB(a)?1:0,vai:kb.vai[a]||'nam',s:(a.length*7+a.charCodeAt(0)*3+ci)%19,ev:[],mat:[],hien:[],di:[],noi:[],...x};
  const cTruoc=ci>0?kb.canh[ci-1]:null;if(cTruoc&&cTruoc.id!==c.id&&(c.chuyen||!c.ketNoi))for(const k of Object.keys(vatGiu))delete vatGiu[k];
  const nhanTrao=new Set(c.muc.filter(x=>x.k==='trao').map(x=>x.den)),coDoRieng=new Set(c.muc.filter(x=>x.do&&(x.ten||x.ai)).map(x=>x.ten||x.ai));
  const aiDungRieng=new Set();for(const x of c.muc){const dsC=[...(x.cu||[])];if(dsC.some(k=>DONG_DI.has(k))){if(x.ten)aiDungRieng.add(x.ten);if(x.ai)aiDungRieng.add(x.ai);}for(const q of x.nguoi||[])if((q.cu||[]).some(k=>DONG_DI.has(k)))aiDungRieng.add(q.ten);}
  const tuNgoi=a=>!!(NC&&/^(hop|quan_nuoc|an_uong)$/.test(NC.macDinh)&&!haiNoi&&!aiDungRieng.has(a));
  const xepNhom=L=>{if(haiNoi&&L.length>1&&L.some(a=>benB(a))&&L.some(a=>!benB(a))){xepNhom(L.filter(benB));xepNhom(L.filter(a=>!benB(a)));return;}const n=L.length,id_=L.length&&benB(L[0])?haiNoi.id:c.id,Q=choCua(id_,n),G_=nguCanhCua(id_),seats=G_&&G_.ngoi;let si=0,di_=0;const meanX=Q.length?Q.reduce((s,q)=>s+q.x,0)/Q.length:0,dungSau=[];L.forEach((a,i)=>{them(a);P[a].vaiTroCanh=i===0?'chinh':i<=2?'phu':'nen';if(seats&&tuNgoi(a)&&si<seats.length){const st=seats[si++];P[a].cho={x:st.x,z:st.z,tr:st.x-.2,ph:st.x+.2};P[a].huong=st.yaw||0;P[a].tuNgoi=1;}else if(G_&&G_.dung&&di_<G_.dung.length&&(aiDungRieng.has(a)||!seats)&&n<=4){const st=G_.dung[di_++];P[a].cho={x:st.x,z:st.z,tr:st.x-.45,ph:st.x+.45};P[a].huong=st.yaw||0;}else if(seats&&si>0){dungSau.push(a);}else{const qi=Q[i]||Q[Q.length-1];P[a].cho={...qi};P[a].huong=n===1?((qi.x>0?1:-1)*.16):qi.x<meanX-.08?-.42:qi.x>meanX+.08?.42:0;if(tuNgoi(a)&&n<=4)P[a].tuNgoi=1;}});
   // Xếp hàng đứng phía sau lùi hẳn sau hàng ghế ngồi (chống tựa ghế xuyên ngực)
   if(dungSau.length&&seats&&seats.length){const maxZ=Math.max(...seats.map(s=>s.z));const zBack=maxZ+.62,span=Math.min(2.1,(dungSau.length-1)*.82);dungSau.forEach((a,j)=>{const x=dungSau.length===1?0:(-span/2+span*(j/(dungSau.length-1)));P[a].cho={x,z:zBack,tr:x-.35,ph:x+.35};P[a].huong=x<-.15?-.32:x>.15?.32:0;P[a].tuNgoi=0;});}};
  const vaoSau=new Set(c.muc.filter(x=>x.k==='vao').map(x=>x.ten));
  const chungNguoi=cTruoc&&c.ketNoi&&!c.chuyen?new Set(cTruoc.ds.filter(a=>c.ds.includes(a))):new Set();
  if(!ke){xepNhom(nhom);nhom.forEach(a=>{if(!vaoSau.has(a)){P[a].hien.push([t0,1e9]);if(P[a].tuNgoi){P[a].ev.push({t:t0-1,cu:['ngồi'],cat:1});if(NC&&NC.macDinh==='quan_nuoc'&&!vatGiu[a]&&!nhanTrao.has(a)&&!coDoRieng.has(a))P[a].vat.push([t0-1,'ly_cafe',0,1]);}else if(chungNguoi.has(a)&&P[a].cho){const s_=NC&&NC.vao&&NC.vao.x<0?-1:1;P[a].di.push({t:t0,d:.95,x0:P[a].cho.x+s_*.85,x1:P[a].cho.x});}}});}
  let mayCho=null;
  const shot=(a,b,x)=>{const s={t0:a,t1:b,ci,...x};const explicitOverride=!!(mayCho&&!['tia','xoay','hook','luat','giay','twist','dem_nguoc','bang','hinh','ket','the'].includes(s.k));if(explicitOverride){s.k=mayCho.cheDo;if(mayCho.ai&&mayCho.ai.length)s.ai=mayCho.ai;mayCho=null;}
   s.directorDecision=s.directorDecision||{usedDirector:false,explicitOverride,shotType:s.k};
   s.intent=s.intent||{purpose:s.k==='hook'?'hook':s.k==='twist'?'reveal':s.k==='ket'?'ending':s.k==='toan'?'establish':s.k==='phan_ung'?'react':s.k==='hai_nguoi'?'interact':'narrate',primarySubjects:s.ai||[],shotSize:s.k,motion:['dolly_vao','dolly_ra','pan','theo_sat'].includes(s.k)?s.k:'static',axis:1};
   tl.shots.push(s);return s;},cu=(a,t,g,cat)=>{const p=P[a];if(!p)return;if(g.do!==undefined||cat){if(g.do!==undefined){if(propMgr){if(vatGiu[a]&&vatGiu[a]!==g.do)propMgr.thaSoHuu(vatGiu[a],a,t);if(g.do)propMgr.ganSoHuu(g.do,a,t);}vatGiu[a]=g.do||null;}p.vat.push([t,g.do!==undefined?(g.do||null):(vatGiu[a]||null),g.doc,cat]);}if(g.kinh)p.kinhT.push([t,kinh[a]=g.kinh]);if(g.non)p.nonT.push([t,non[a]=g.non]);if(g.cu&&g.cu.length||cat)p.ev.push({t,cu:g.cu||[],cat});if(g.e)p.mat.push([t,g.e]);};
  let dem=0,truoc='',cuoiKe=null;t+=.12;const co_=()=>Object.values(P).filter(p=>p.hien.some(([a,b])=>a<=t+.01&&b>t));
  const choThoai=(x,i)=>{for(let j=i+1;j<c.muc.length;j++){const y=c.muc[j];if(y.i!==undefined)return y;if(y.k==='ket'||y.k==='xoay'||y.k==='chu')return null;}return null;};
  if(ci&&!c.noi)am(t0-.05,c.chuyen==='dap'?'dau':c.chuyen==='vut'||c.chuyen==='graffiti'?'vut':'vut_nhe',.65);
  let bang=null,lam=[];
  c.muc.forEach((x,i)=>{const d=x.i!==undefined?dai[x.i]:0,nghi=nhanh?.10:ke?.16:.24;
   if(x.k==='may'){mayCho=x;return;}
   if(x.k==='nhan_noi'){const sCuoi=tl.shots[tl.shots.length-1];if(sCuoi&&sCuoi.ci===ci){sCuoi.nhanNoi=x.s;}else{shot(t,t+1.6,{k:'toan',nhanNoi:x.s});t+=1.6;dem++;}am(t,'ting',.55);return;}
   if(x.k==='tu_khoa'){const sCuoi=tl.shots[tl.shots.length-1];if(sCuoi&&sCuoi.ci===ci){sCuoi.tuKhoa=x.s;sCuoi.rung=Math.max(sCuoi.rung||0,.8);}else{shot(t,t+1.5,{k:'rong',tuKhoa:x.s,rung:.9});t+=1.5;dem++;}am(t,'dau',.75);return;}
   if(x.k==='bong_bong'){const sCuoi=tl.shots[tl.shots.length-1];if(sCuoi&&sCuoi.ci===ci&&(!x.ten||!sCuoi.ai||sCuoi.ai.includes(x.ten))){sCuoi.bongBong={ten:x.ten,s:x.s};}else{shot(t,t+1.9,{k:x.ten&&P[x.ten]?'can':'rong',ai:x.ten?[x.ten]:undefined,bongBong:{ten:x.ten,s:x.s}});t+=1.9;dem++;}am(t,'bup',.65);return;}
   if(x.k==='the'){shot(t,t+2.2,{k:'the',tieuDe:x.tieuDe,noiDung:x.noiDung});am(t,'ting',.85);t+=2.2;dem++;return;}
   if(x.k==='kich_thuoc'){if(!P[x.ten])them(x.ten);const p=P[x.ten];scaleGiu[x.ten]=x.sc;p.scaleT.push([t,x.sc,x.dur||.85]);if(x.sc>1.25&&p.tuNgoi){p.tuNgoi=0;p.ev.push({t,cu:[]});}am(t,x.sc>1?'vut':'bup',.85);const e=Math.max(1.0,(x.dur||.85)+.22);shot(t,t+e,{k:x.sc>1.25?'toan':x.sc<.75?'can':'rong',ai:[x.ten]});t+=e;dem++;return;}
   if(x.k==='trao'){if(!P[x.tu])them(x.tu);if(!P[x.den])them(x.den);const doId=x.do||vatGiu[x.tu]||null;cu(x.tu,t,{cu:P[x.tu].tuNgoi?['ngồi','đưa tay']:['đưa tay']});cu(x.den,t+.15,{cu:P[x.den].tuNgoi?['ngồi','nhận đồ']:['nhận đồ']});let trOk=true;if(doId){if(propMgr){const trStart=propMgr.chuyenGiao(doId,x.tu,x.den,t,t+.42,t+.95,P[x.tu].cho,P[x.den].cho);trOk=trStart.ok;if(trOk)propMgr.hoanTatChuyenGiao(doId,t+.42);}if(trOk){vatGiu[x.tu]=null;vatGiu[x.den]=doId;P[x.tu].vat.push([t+.42,null,0,0]);P[x.den].vat.push([t+.42,doId,0,0]);}}am(t+.40,'bup',.65);shot(t,t+1.15,{k:'hai_nguoi',ai:[x.tu,x.den],intent:{purpose:'interact',action:'TransferProp',primarySubjects:[x.tu,x.den],requiredProps:doId?[doId]:[],contactTime:t+.42,shotSize:'hai_nguoi',motion:'static',axis:1}});t+=1.15;dem++;return;}
   if(x.k==='tuong_tac_moi_truong'){if(!P[x.ten])them(x.ten);const res=envState&&typeof chuyenTrangThaiDoiTuong==='function'?chuyenTrangThaiDoiTuong(envState,x.doiTuong,x.trangThai,t):{ok:true};if(!res.ok)tl.interactionIssues.push({severity:'WARNING',code:'ENV_STATE_INVALID',entity:x.doiTuong,time:t,message:res.error});const cuMap={printer:'in máy',elevator:'bấm thang máy',monitor:'gõ máy',door:'đưa tay',coffee_machine:'uống cà phê',chair:'ngồi'};cu(x.ten,t,{cu:[cuMap[x.doiTuong]||'đưa tay']});if(res.sfx)am(t+.22,res.sfx,.75);shot(t,t+1.1,{k:'trung',ai:[x.ten],intent:{purpose:'interact',action:'Operate',primarySubjects:[x.ten],target:x.doiTuong,shotSize:'trung',motion:'static',axis:1}});t+=1.1;dem++;return;}
   if(x.k==='lam'){if(!ke){if(!P[x.ten]){them(x.ten);}const tAct=t+(x.buocIdx?x.buocIdx*.45:(x.cung?.15:0));cu(x.ten,tAct,{...LAY(x),e:x.e,cu:x.cu});const y=choThoai(x,i),dv=(x.cu||[]).some(k=>k==='đi'||k==='chạy'||k==='chạy tới');if(dv)diChuyen(P[x.ten],tAct,2.2,(x.cu||[]).some(k=>k==='chạy'||k==='chạy tới'),am,undefined,[],vatCanCuaCanh(c.id));if((x.cu||[]).includes('ôm')&&P[x.ten].cho){const b=Object.values(P).find(p=>p.ten!==x.ten&&p.cho&&p.hien.length&&p.ben===P[x.ten].ben);if(b){const p=P[x.ten],s=p.cho.x<b.cho.x?-1:1;p.di.push({t:tAct,d:.9,x0:p.cho.x,x1:b.cho.x+s*.56});p.huong=s*1.15;b.huong=-s*.8;b.ev.push({t:tAct+.5,cu:['ôm']});}}if((x.cu||[]).includes('tát'))am(tAct+.2,'dau',1.2);const fullBody=(x.cu||[]).some(k=>['nhảy','nhảy mừng','nhảy cẫng','quỳ','đi','chạy','chạy tới','đá','vấp ngã','đẩy','kéo','ném','lùi lại'].includes(k));const nextK=c.muc[i+1]&&c.muc[i+1].k,coSauFx=nextK==='fx'||nextK==='tu_khoa'||nextK==='rung';if(!y||(x.cu||[]).includes('tát')||mayCho||x.buocIdx!==undefined||fullBody||coSauFx){const e=x.cung?.75:1.15;shot(t,t+e,{k:fullBody?'hanh_dong':'can',ai:[x.ten]});t+=e;dem++;}else if(c.muc[i-1]===undefined||c.muc[i-1].k!=='lam'){if(dv||(x.cu||[]).length&&i===0){shot(t,t+1.0,{k:fullBody?'hanh_dong':'rong'});t+=1.0;dem++;}}}else lam.push(x);return;}
   if(x.k==='vao'){if(P[x.ten]){const p=P[x.ten],khac=co_().filter(q=>q!==p&&q.cho);const traiN=khac.filter(q=>q.cho.x<p.cho.x).length,phaiN=khac.filter(q=>q.cho.x>p.cho.x).length;const s=traiN<phaiN?-1:traiN>phaiN?1:(p.cho.x<0?-1:1);p.hien.push([t,1e9]);p.di.push({t,d:1.7,x0:p.cho.x+s*1.9,x1:p.cho.x});cu(x.ten,t+1.5,{...LAY(x),e:x.e,cu:x.cu});for(let k=0;k<4;k++)am(t+.2+k*.4,'buoc',.7);const e=choThoai(x,i)?1.5:1.9;shot(t,t+e,{k:'rong'});t+=e;dem++;}return;}
   if(x.k==='gioi_thieu'){if(!x.kieuGT&&daGT.has(x.ten))return;daGT.add(x.ten);const kieuGT=x.kieuGT||'anime';if(!P[x.ten])them(x.ten);const p=P[x.ten];if(!p.cho)xepNhom(ke?[x.ten]:[...new Set([...co_().map(q=>q.ten),x.ten])]);p.hien.push([t,ke?t+2.6:1e9]);cu(x.ten,t,{...LAY(x),e:x.e||'cuoi',cu:x.cu&&x.cu.length?x.cu:['vẫy tay']},1);am(t,'vut',1.0);am(t+.08,'dau',1.2);am(t+.26,'bup',1.0);am(t+.36,'ting',.9);shot(t,t+2.6,{k:'tia',ai:[x.ten],gioiThieu:1,kieuGT,rung:1.3,chop:1,tenGT:x.ten,vaiTro:x.vaiTro||((VAI[p.vai]||{}).vaiTro)||''});t+=2.6;dem++;return;}
   if(x.k==='fx'){const sCuoi=tl.shots[tl.shots.length-1];if(sCuoi){sCuoi.fx=x.loai;if(x.loai==='va_cham'){sCuoi.rung=Math.max(sCuoi.rung||0,1.4);sCuoi.chop=1;}}am(t,x.loai==='gian'||x.loai==='va_cham'||x.loai==='no_tung'?'dau':'ting',x.loai==='va_cham'?1.1:.75);return;}
   if(x.k==='rung'){const sCuoi=tl.shots[tl.shots.length-1];if(sCuoi){sCuoi.rung=x.manh||1;sCuoi.chop=1;}am(t,'dau',1.0);return;}
   if(x.k==='hook'){shot(t,t+2.2,{k:'hook',s:x.s,phu:x.phu,kieuHook:x.kieuHook||'mac_dinh',rung:1.2});am(t,'vut',1.0);am(t+.08,'dau',1.1);am(t+.25,'ting',.9);t+=2.2;dem++;return;}
   if(x.k==='luat'){luatHien=x.s;tl.luat.push([t,luatHien]);if(x.s){shot(t,t+2.4,{k:'luat',s:x.s,rung:1.0});am(t,'giay',1.0);am(t+.28,'chot',1.0);t+=2.4;dem++;}return;}
   if(x.k==='giay'){shot(t,t+2.6,{k:'giay',tieuDe:x.tieuDe,noiDung:x.noiDung,dau:x.dau});am(t,'giay',1.0);am(t+.55,'dau',1.1);t+=2.6;dem++;return;}
   if(x.k==='twist'){shot(t,t+2.0,{k:'twist',s:x.s,rung:1.6,chop:1});am(t,'tram',1.2);am(t+.06,'dau',1.2);am(t+.18,'vut',1.0);t+=2.0;dem++;return;}
   if(x.k==='dem_nguoc'){shot(t,t+2.1,{k:'dem_nguoc',s:x.s});for(let q=0;q<3;q++)am(t+q*.62,'tach',1.0);am(t+1.85,'ting',1.1);t+=2.1;dem++;return;}
   if(x.k==='ra'){if(P[x.ten]){const p=P[x.ten],s=p.cho.x<0?-1:1;p.di.push({t,d:1.9,x0:p.cho.x,x1:p.cho.x+s*2.1});p.hien[p.hien.length-1][1]=t+1.9;shot(t,t+1.7,{k:'rong'});t+=1.7;}return;}
   if(x.k==='bang'){bang=x;x.t=t;am(t,'giay',1);return;}if(x.k==='hang'){x.b.hien=x.b.hien||[];x.b.hien[x.j]=t+.1;am(t+.1,'tach',.8);const y=c.muc[i+1];if(!y||y.i===undefined&&y.k!=='hang'){shot(t,t+1.1,{k:'bang',b:x.b});t+=1.1;}return;}
   if(x.k==='chu'||x.k==='nghi'){const L=x.k==='nghi'?`“${x.s}”`:x.s;if(bang){shot(t,t+1.5,{k:'bang',b:bang,dau:L});am(t,'dau',.8);t+=1.5;return;}shot(t,t+1.8,{k:x.ten&&P[x.ten]?'can':'rong',ai:x.ten?[x.ten]:undefined,chu:L});t+=1.8;return;}
   if(x.k==='xoay'){shot(t,t+1.5,{k:'xoay',chu:x.s});am(t,'vut',1);t+=1.5;return;}
   if(x.k==='ket'){shot(t,t+3.4,{k:'ket',s:x.s});am(t,'ting',.8);t+=3.4;return;}
   // câu có tiếng: chia cụm ngắn kiểu karaoke + ưu tiên mốc thời gian từ đồng bộ âm thanh thực (wordTimings) nếu có
   const v=t+(i===0||c.muc.slice(0,i).every(y=>y.i===undefined)?.22:.05),het=v+d+nghi,y0=t;tl.noi.push({t:v,i:x.i});
   const cum=PHAN_K(x.hien),wt=wordTimings&&wordTimings[x.i]?wordTimings[x.i]:null;
   if(wt&&Array.isArray(wt.words)&&wt.words.length&&!wt.low_confidence){
    let wi=0;
    cum.forEach((ws,ki)=>{
     const tu=[];
     for(const w of ws){
      const rec=wt.words[Math.min(wi++,wt.words.length-1)];
      tu.push({w,t0:v+Math.max(0,rec.start||0),t1:v+Math.max((rec.start||0)+.04,rec.end||0)});
     }
     const tStart=tu[0].t0,tEnd=ki===cum.length-1?Math.max(v+d+.08,tu[tu.length-1].t1):tu[tu.length-1].t1;
     tl.phude.push({t0:tStart-(ki?0:.04),t1:tEnd,s:ws.join(' '),tu,noi:x.k==='noi',timingSource:wt.source||'acoustic_word'});
    });
   }else{
    const trong=w=>Math.max(2,w.replace(/[^\p{L}\d]/gu,'').length)+(/[,;:]/.test(w)?2.5:/[.!?…]/.test(w)?3.5:0)+1.2;
    const tongW=cum.flat().reduce((a,w)=>a+trong(w),0)||1;let q=v;
    const tSrc=wt&&wt.low_confidence?'phrase_fallback_low_confidence':'weighted_estimate';
    cum.forEach((ws,ki)=>{const tStart=q,tu=[];ws.forEach(w=>{const dt=d*trong(w)/tongW;tu.push({w,t0:q,t1:q+dt});q+=dt;});const tEnd=ki===cum.length-1?v+d+.10:q;tl.phude.push({t0:tStart-(ki?0:.04),t1:tEnd,s:ws.join(' '),tu,noi:x.k==='noi',timingSource:tSrc});});
   }
   if(x.k==='noi'){if(!P[x.ai])them(x.ai);const p=P[x.ai];if(!p.cho){const dsHien=[...new Set([...co_().map(q=>q.ten),x.ai])];xepNhom(dsHien);}p.noi.push([v,v+d]);const e=x.e||doanE(x.hien),g0=x.cu&&x.cu.length?x.cu:p.ev.length&&p.ev[p.ev.length-1].t>t-1.2&&p.ev[p.ev.length-1].cu.length?null:[doanC(x.hien)||'nói'].filter(k=>!['đi','chạy','ngồi','ăn','làm việc'].includes(k));
     const g=p.tuNgoi&&g0&&!g0.some(k=>DONG_DI.has(k)||k==='ngồi')?['ngồi',...g0]:g0;
     cu(x.ai,v-.1,{...LAY(x),e:e||'n',cu:g||[]});if(g&&g[0]!=='nói'&&!['gọi điện','quỳ','ngồi','bê bát','ăn','xem điện thoại','khoanh tay'].includes(g[0])&&d>2.4)p.ev.push({t:v+1.9,cu:p.tuNgoi?['ngồi','nói']:['nói']});
     const giu=['gọi điện','quỳ','ngồi','bê bát','ăn','xem điện thoại','làm việc','khoanh tay'];const hienTai=[...p.ev].reverse().find(q=>q.cu.length);if(!hienTai||!giu.includes(hienTai.cu[0]))p.ev.push({t:v+d+.15,cu:p.tuNgoi?['ngồi']:[]});
     const sl=co_().length,laBan=!!(NC&&/^(hop|quan_nuoc|an_uong)$/.test(NC.macDinh)&&sl>1&&sl<=4),manh=['khoc','ngac','gian','tuc','chong_mat','buon_non','ngai','can_loi'].includes(e);
     const mauGoc=sl>=5?['can','trung','hai_nguoi','can','rong']:pc==='kich_tinh'?['dolly_vao','can','qua_vai','sieu_can']:pc==='hai_van_phong'?['hai_nguoi','can','phan_ung','trung']:['nhom','can','trung','can'];
     const prevS=tl.shots[tl.shots.length-1],prevK=prevS?prevS.k:null;
     const dirCands=sl>1?(laBan?(dem===0?['rong','nhom']:['nhom','rong','can','hai_nguoi']):(dem===0?['toan','rong']:mauGoc)):['trung','can','dolly_vao'];
     const dirPick=(typeof chonGocMayDaoDien==='function')?chonGocMayDaoDien(dirCands,{prevShot:prevK,strongEmotion:manh&&dem>0,hasHandover:!!x.do,actorCount:sl,shotIdx:dem,isTableScene:laBan,purpose:dem===0?'establish':manh?'react':'narrate'}):{shotType:dirCands[0],score:0};
     let k=dirPick.shotType;
     if(manh&&dem>0&&k!=='sieu_can'&&k!=='can'&&k!=='phan_ung')k=pc==='kich_tinh'?'sieu_can':'can';if(k==='can'&&truoc==='can'+x.ai)k=laBan?'nhom':'trung';truoc=k+x.ai;
     const dirInfo={usedDirector:!mayCho,explicitOverride:!!mayCho,score:dirPick.score,candidates:dirCands};
     if(d>4.6&&k!=='can'&&k!=='sieu_can'){const m=v+d*.52;shot(y0,m,{k,ai:[x.ai],directorDecision:dirInfo});shot(m,het,{k:'can',ai:[x.ai],directorDecision:{usedDirector:true,explicitOverride:false,score:dirPick.score,candidates:['can']}});truoc='can'+x.ai;}else shot(y0,het,{k,ai:[x.ai],directorDecision:dirInfo});dem++;t=het;
     if(e==='ngac'||e==='tuc')am(y0,'dau',.6);return;}
   // lời kể
   if(bang&&!x.nguoi&&!x.hinh){shot(y0,het,{k:'bang',b:bang});t=het;return;}bang=null;
   if(x.xoay){shot(y0,Math.min(het,y0+1.5),{k:'xoay',chu:x.xoay});am(y0,'vut',1);if(het>y0+1.6)shot(y0+1.5,het,{k:'rong'});t=het;return;}
   if(x.hook){shot(y0,het,{k:'hook',s:x.hook.s,phu:x.hook.phu,rung:1.2});am(y0,'vut',1);am(y0+.08,'dau',1.1);t=het;return;}
   if(x.luat){luatHien=x.luat;tl.luat.push([y0,luatHien]);shot(y0,het,{k:'luat',s:x.luat,rung:1.0});am(y0,'giay',1);am(y0+.28,'chot',1);t=het;return;}
   if(x.giay){shot(y0,het,{k:'giay',tieuDe:x.giay.tieuDe,noiDung:x.giay.noiDung,dau:x.giay.dau});am(y0,'giay',1);am(y0+.55,'dau',1.1);t=het;return;}
   if(x.twist){shot(y0,het,{k:'twist',s:x.twist,rung:1.6,chop:1});am(y0,'tram',1.2);am(y0+.06,'dau',1.2);t=het;return;}
   if(x.hinh){shot(y0,het,{k:'hinh',hinh:x.hinh,chu:x.chu,vat:x.vat});am(y0,'ting',.6);t=het;return;}
   if(ke){let N=x.nguoi;if(!N){N=lam.length?lam.map(l=>({...LAY(l),ten:l.ten,e:l.e,cu:l.cu||[]})):cuoiKe&&!/(^|\s)(tôi|mình)(\s|,|\.|$)/i.test(x.hien)&&dem%3?cuoiKe.map(p=>({ten:p.ten,cu:[]})):[{ten:kb.ke||c.ds[0],cu:[]}].filter(p=>p.ten);}lam=[];
     N=N.filter((p,k)=>N.findIndex(q=>q.ten===p.ten)===k);{const c0=N.find(p=>coTu(bo(x.hien),bo(p.ten)))||N[0];if(c0){if(!N.some(p=>p.do)&&!(c0.cu||[]).some(k=>/điện|ăn|bát|hộ chiếu/.test(k))){const d=doanDo(x.hien);if(d)c0.do=d;}{const d_=aiDeo(x.hien,Object.keys(kb.vai),kb.ke),n_=d_&&N.find(p=>p.ten===d_);if(n_)n_.kinh=1;else if(d_)kinh[d_]=1;}}}const tu=doanC(x.hien),te=doanE(x.hien);N.forEach((p,k)=>{if(!p.cu)p.cu=[];if(!p.cu.length&&k===0&&tu)p.cu=[tu];if(!p.e)p.e=k===0?te||(p.cu.some(q=>/lau nước mắt/.test(q))?'khoc':'n'):te==='cuoi'?'cuoi':'n';});
     const ten=N.map(p=>p.ten),cungNhom=cuoiKe&&cuoiKe.length===N.length&&cuoiKe.every(p=>ten.includes(p.ten));if(!cungNhom)xepNhom([...ten].sort((a,b)=>Object.keys(kb.vai).indexOf(a)-Object.keys(kb.vai).indexOf(b)));else{const g={};ten.forEach(a=>g[a]=P[a].cho);}
     N.forEach(p=>{const q=P[p.ten];const cho={cho:{...q.cho},huong:q.huong};q.hien.push([y0,het+.001,cho]);if(x.vao){const s=q.cho.x<0?-1:1;q.di.push({t:y0,d:Math.min(1.6,Math.max(1.1,(het-y0)*.7)),x0:q.cho.x+s*1.7,x1:q.cho.x,het});for(let k=0;k<3;k++)am(y0+.2+k*.4,'buoc',.6);}const kn=p.cu.includes('nói')||(p.ten===kb.ke&&!N.some(z=>z.cu.includes('nói')));const cuDung=q.tuNgoi&&!p.cu.some(k=>DONG_DI.has(k)||k==='ngồi')?['ngồi',...p.cu]:p.cu;cu(p.ten,y0,{...LAY(p),e:p.e,cu:cuDung.length?cuDung:[]},1);if(kn)q.noi.push([v,v+d]);if(!p.cu.length&&d>1.5)q.ev.push({t:v+.35,cu:[...(q.tuNgoi?['ngồi']:[]),N.length>1&&p===N[0]?'nói':['nói','suy nghĩ','thở dài','gật đầu'][(dem+q.s)%4]]});if(!x.vao&&p.cu.some(k=>k==='đi'||k==='chạy'))diChuyen(q,y0,het-y0,p.cu.includes('chạy'),am,het,N.filter(n=>n!==p&&P[n.ten]).map(n=>P[n.ten].cho.x),vatCanCuaCanh(c.id));});
     const e=N[0]&&N[0].e;let k=x.tia?'tia':x.vao||N.some(p=>p.cu.some(k=>['đi','chạy','nhảy mừng','quỳ'].includes(k)))?'rong':dem===0?'rong':N.length>1?['nhom','rong','nhom'][dem%3]:['trung','can','rong','can'][dem%4];if(N.length===1&&['khoc','ngac'].includes(e)&&k==='trung')k='can';if(x.tia){am(y0,'dau',.9);am(y0,'vut',.8);}
     if(d>4.8&&k!=='tia'){const m=v+d*.5;shot(y0,m,{k,ai:ten});shot(m,het,{k:k==='can'?'trung':N.length>1?'nhom':'can',ai:ten});}else shot(y0,het,{k,ai:ten,gioiThieu:x.gioiThieu,rung:x.tia?1.3:0,chop:x.tia?1:0,tenGT:x.gioiThieu&&ten[0],vaiTro:x.vaiTro});cuoiKe=N;}
   else{const e=doanE(x.hien),ai=x.ai&&P[x.ai]?x.ai:null,H=co_(),chinh=ai||(H.find(p=>coTu(bo(x.hien),bo(p.ten)))||{}).ten||(kb.ke&&P[kb.ke]&&H.includes(P[kb.ke])?kb.ke:H[0]&&H[0].ten);
     // Nếu nhân vật người kể (vd Adam) đang đứng trong khung hình lúc KỂ:, cho mấp máy môi tự nhiên!
     if(kb.ke&&P[kb.ke]&&H.includes(P[kb.ke]))P[kb.ke].noi.push([v,v+d]);
     if(chinh&&!x.ai){const d=doanDo(x.hien);if(d&&!P[chinh].vat.some(q=>q[0]>t-3))cu(chinh,v,{do:d});const d_=aiDeo(x.hien,Object.keys(kb.vai),kb.ke);if(d_)P[d_]?cu(d_,v,{kinh:1}):kinh[d_]=1;}if(chinh){const p=P[chinh],l=p.ev[p.ev.length-1];if(!l||l.t<t-1.4){const g=doanC(x.hien);if(g&&g!=='đi'&&g!=='chạy')cu(chinh,v,{cu:p.tuNgoi&&g!=='ngồi'?['ngồi',g]:[g],e});else if(e)cu(chinh,v,{e});}}
     const laBan=!!(NC&&/^(hop|quan_nuoc|an_uong)$/.test(NC.macDinh)&&H.length>1);
     let k=dem===0?'rong':H.length>1?(laBan?['rong','nhom','rong'][dem%3]:['nhom','rong','can'][dem%3]):['trung','rong','can'][dem%3];shot(y0,het,{k,ai:k==='nhom'||k==='rong'?undefined:chinh?[chinh]:undefined});}
   dem++;t=het;});
  if(t<t0+1.2){shot(t,t0+1.2,{k:'rong'});t=t0+1.2;}t+=ci===kb.canh.length-1?.5:(kb.canh[ci+1]||{}).noi?.02:.12;tl.shots[tl.shots.length-1].t1=t;tl.shots.find(s=>s.ci===ci).t0=t0;
  for(const p of Object.values(P)){if(ke){const h=p.hien[p.hien.length-1],L=tl.shots[tl.shots.length-1];if(h&&h[1]>=L.t0+.05)h[1]=1e9;const h0=p.hien[0];if(h0&&h0[0]<t0+.2)h0[0]=t0;}p.ev.sort((a,b)=>a.t-b.t);p.mat.sort((a,b)=>a[0]-b[0]);if(!p.ev.length)p.ev.push({t:t0-1,cu:[]});}
  for(const s of tl.shots)if(s.ci===ci&&haiNoi){const a=(s.ai||[]).find(a=>P[a]);s.ben=a&&benB(a)?1:0;if(s.ai)s.ai=s.ai.filter(a=>!P[a]||benB(a)===!!s.ben);}if(haiNoi)for(const p of Object.values(P))if(!p.ev.some(e=>e.cu.includes('gọi điện')))p.ev=[{t:t0-1,cu:['gọi điện']}];else p.ev=p.ev.filter(e=>e.cu.length&&!e.cu.includes('nói'));
  tl.canh.push({noi:c.noi,noiSau:(kb.canh[ci+1]||{}).noi,chuyen:c.chuyen||null,ketNoi:c.ketNoi||null,t0,t1:t,id:c.id,b:c.b,hai:haiNoi&&{id:haiNoi.id,b:KHO[haiNoi.id].buoi[0]},P,amb:c.b==='dem'&&AMB[gocCanh(c.id)]==='que'?'dem':AMB[gocCanh(c.id)]||(D.ngoaiTroi?c.b==='dem'?'dem':'que':'phong')});});
 tl.shots.forEach((s,i)=>{s.i=i;s.co=s.k==='ket'?'chu':s.k;s.x0=s.k!=='rong'&&s.k!=='xoay'?0:(i%2?-1:1);});if(propMgr&&propMgr.issues.length)tl.interactionIssues.push(...propMgr.issues);tl.T=Math.round(t*1000)/1000;tl.safeAreaReport=kiemTraAnToanToanPhim916(tl);if(!tl.safeAreaReport.ok)tl.interactionIssues.push(...tl.safeAreaReport.issues.filter(x=>x.severity==='ERROR'||x.severity==='BLOCKER'));return TL_=tl;}
function diChuyen(p,t,d,chay,am,het,ng=[],obstacles=[]){if(!p||!p.cho)return;const q={...p.cho};for(const x of ng){if(x>q.x)q.ph=Math.max(q.x,Math.min(q.ph,x-.76));else q.tr=Math.min(q.x,Math.max(q.tr,x+.76));}const v=chay?1.35:.72,L=Math.min(v*d,Math.max(.12,q.ph-q.tr)),phai=q.ph-q.x>=q.x-q.tr;let a=phai?Math.max(q.tr,q.x-L*.4):Math.min(q.ph,q.x+L*.4),b=phai?a+L:a-L;b=Math.max(q.tr,Math.min(q.ph,b));const wp=typeof timDuongDi==='function'?timDuongDi({x:a,z:q.z},{x:b,z:q.z},obstacles||[],ng.map(x=>({x,z:q.z}))):null;const pts=wp&&wp.reachable!==false&&wp.waypoints&&wp.waypoints.length>=2?wp.waypoints:[{x:a,z:q.z},{x:b,z:q.z}];const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z));const tot=cum[cum.length-1];p.di.push({t,d,x0:pts[0].x,x1:pts[pts.length-1].x,z0:pts[0].z,z1:pts[pts.length-1].z,waypoints:pts,cumDist:cum,totalDist:tot,detoured:!!(wp&&wp.detoured),reachable:wp?wp.reachable!==false:true,mai:1,chay,het});for(let k=0;k*.42<d;k++)am(t+k*(chay?.26:.42),'buoc',.6);}
// Lớp bảo vệ cuối cùng trước khi vẽ: đảm bảo 2 nhân vật đang đứng cùng khung không bao giờ đè lên nhau (kể cả khi phóng to khổng lồ)
function tachChongDe(L,focus){if(L.length<2)return;const S=[...L].sort((a,b)=>a.d.vt[0]-b.d.vt[0]);const dongNguoi=L.length>4,fSet=focus&&focus.length?new Set(focus):null;for(let it=0;it<6;it++){let doi=0;for(let i=0;i<S.length-1;i++){const A=S[i],B=S[i+1],dx=B.d.vt[0]-A.d.vt[0],dz=Math.abs(B.d.vt[2]-A.d.vt[2]),scA=A.d.sc||1,scB=B.d.sc||1,avgSc=(scA+scB)/2,giantBoost=Math.max(scA,scB)>1.35?1.14:1;const minSep=(dongNguoi?.64:.80)*avgSc*giantBoost,zLim=(dongNguoi?.50:.62)*Math.max(1,avgSc*.92);if(dx<minSep&&dz<zLim){const gap=minSep-dx,fA=fSet&&A.p&&fSet.has(A.p.ten),fB=fSet&&B.p&&fSet.has(B.p.ten);const wA=fA&&!fB?.22:fB&&!fA?.82:.52,wB=1.04-wA;A.d.vt[0]-=gap*wA;B.d.vt[0]+=gap*wB;A.d.vt[2]+=.02;B.d.vt[2]-=.02;doi=1;}}if(!doi)break;}
 // Nếu người khổng lồ phía trước che thẳng mặt người phía sau, dịch nhẹ người phía sau sang ngang cho ló mặt
 for(const A of S){const scA=A.d.sc||1;if(scA<=1.35)continue;for(const B of S){if(B===A||B.d.vt[2]<=A.d.vt[2]+.20)continue;const dx=B.d.vt[0]-A.d.vt[0],lim=.52*scA;if(Math.abs(dx)<lim){const dir=dx>=0?1:-1;B.d.vt[0]=A.d.vt[0]+dir*(lim+.18);}}}}
// Hiệu ứng giới thiệu nhân vật kiểu Anime Cut-In + Kinetic Typography (KHÔNG khung chữ nhật bó buộc!)
function veSao4(g,x,y,r,mau,a=1){g.save();g.translate(x,y);g.globalAlpha=a;g.fillStyle=mau;g.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4,R=i%2?r*.24:r;g.lineTo(Math.cos(q)*R,Math.sin(q)*R);}g.closePath();g.fill();g.restore();}
function veHaoQuang(g,u,mau='#ff9f1c',ten='',kieu='anime'){g.save();const cx=W/2,cy=H*.44;
 if(kieu==='manga'){
  g.fillStyle='#f8fafc';g.fillRect(0,0,W,H);
  g.strokeStyle='#0f172a';g.lineWidth=18;g.strokeRect(32,32,W-64,H-64);
  g.beginPath();g.moveTo(32,H*.24);g.lineTo(W-32,H*.18);g.moveTo(32,H*.76);g.lineTo(W-32,H*.82);g.stroke();
  veTiaVien(g,u,'#0f172a',.35);
  g.fillStyle=mau;g.globalAlpha=.22;g.fillRect(50,H*.22,W-100,H*.56);
  g.restore();return;
 }
 if(kieu==='dien_anh'){
  const G=g.createRadialGradient(cx,cy,60,cx,cy,920);G.addColorStop(0,'#261b40');G.addColorStop(.55,'#110c22');G.addColorStop(1,'#05030b');
  g.fillStyle=G;g.fillRect(0,0,W,H);
  g.fillStyle='#05030b';g.fillRect(0,0,W,120);g.fillRect(0,H-120,W,120);
  for(let i=0;i<16;i++){const R=sr(i*17+5),bx=R()*W,by=200+R()*(H-400),br=18+R()*44;g.globalAlpha=.14+.10*Math.sin(u*3+i);g.fillStyle=i%2?mau:'#ffe27a';g.beginPath();g.arc(bx,by,br,0,7);g.fill();}
  g.restore();return;
 }
 if(kieu==='graffiti'){
  const G=g.createLinearGradient(0,0,W,H);G.addColorStop(0,'#111827');G.addColorStop(1,'#1e1b4b');g.fillStyle=G;g.fillRect(0,0,W,H);
  // mảng sơn phun & vết cọ đường phố
  for(let i=0;i<14;i++){const R=sr(i*23+9),sx=120+R()*(W-240),sy=260+R()*(H-560),sr_=40+R()*120;g.globalAlpha=.24;g.fillStyle=[mau,'#ffe234','#38bdf8','#ff4f87'][i%4];g.beginPath();g.arc(sx,sy,sr_*mem(u/.25),0,7);g.fill();}
  g.globalAlpha=.92;g.save();g.translate(cx,cy);g.rotate(-.18);g.fillStyle=mau;g.fillRect(-750,-190,1500,380);g.restore();
  g.restore();return;
 }
 if(kieu==='hai'){
  tia(g,cx,cy,u*1.4,[mau,'#ffe234','#fff7d6','#ff6b6b','#1e1b4b'],140,260);
  g.restore();return;
 }
 // Mặc định: nền radial pop-art tươi rực + tia năng lượng + halftone viền + sao 4 cánh (đồng bộ phong cách Avatar Méo Cam)
 const laCam=/^#ff(8c24|9f1c|7f1f)$/i.test(mau);
 const c0=laCam?'#fff3b0':(typeof nhat==='function'?nhat(mau,.68):'#fff3b0');
 const c1=laCam?'#ffab2e':mau;
 const c2=laCam?'#e85d04':(typeof dam==='function'?dam(mau,.30):'#c2410c');
 const G0_=g.createRadialGradient(cx,cy,70,cx,cy,Math.max(W,H)*.62);
 G0_.addColorStop(0,c0);G0_.addColorStop(.38,c1);G0_.addColorStop(1,c2);
 g.fillStyle=G0_;g.fillRect(0,0,W,H);
 // 24 tia năng lượng trắng xoay chậm từ tâm
 g.save();g.translate(cx,cy);g.rotate(u*.18);
 for(let i=0;i<24;i++){g.rotate(Math.PI/12);g.fillStyle='rgba(255,255,255,.14)';g.beginPath();g.moveTo(0,0);g.lineTo(-42,-H);g.lineTo(42,-H);g.closePath();g.fill();}
 g.restore();
 // Hạt halftone trắng dịu ở vùng viền
 g.save();g.fillStyle='rgba(255,255,255,.18)';
 for(let y=34;y<H;y+=44)for(let x=34;x<W;x+=44){const d=Math.hypot((x-cx)/(W*.52),(y-cy)/(H*.48));if(d>.52){g.beginPath();g.arc(x,y,Math.min(8.5,(d-.52)*15),0,7);g.fill();}}
 g.restore();
 // Vòng sóng bùng nổ nhẹ lúc mở cảnh
 if(u<.42){const k=u/.42,R=110+k*660;g.globalAlpha=(1-k)*.82;g.strokeStyle='#ffffff';g.lineWidth=20*(1-k)+3;g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();}
 // Sao 4 cánh trắng lấp lánh xung quanh nhân vật
 [[175,380,30],[905,350,34],[150,920,26],[925,880,28],[240,640,20],[840,610,22]].forEach(([sx,sy,sr_],i)=>{
  const a=.68+.32*Math.sin(u*6+i*1.3);veSao4(g,sx,sy,sr_*(.9+.12*Math.sin(u*5+i)),'#ffffff',a);
 });
 g.restore();}
function veBangTen(g,ten,vaiTro,u,mau='#ff9f1c'){if(!ten||window.BIA_)return;
 // Từng chữ cái đập bụp lần lượt vào màn hình — KHÔNG có hộp/khung chữ nhật nào phía sau!
 const txt=ten.toUpperCase(),chars=[...txt];
 let co_=128;g.font=`900 ${co_}px T`;const wAll=g.measureText(txt).width;if(wAll>900)co_*=900/wAll;
 g.font=`900 ${co_}px T`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 const widths=chars.map(c=>g.measureText(c).width),tot=widths.reduce((a,b)=>a+b,0);
 let curX=W/2-tot/2;const baseY=1270;
 // đường gạch nhấn chéo bằng cọ neon phía dưới chân chữ (không bao quanh chữ!)
 const lineK=mem((u-.10)/.24);
 g.save();g.strokeStyle=mau;g.lineWidth=16;g.lineCap='round';g.beginPath();g.moveTo(W/2-tot*.52,baseY+co_*.58);g.lineTo(W/2-tot*.52+tot*1.04*lineK,baseY+co_*.46);g.stroke();g.restore();
 chars.forEach((ch,i)=>{
  const cw=widths[i],cx=curX+cw/2;curX+=cw;if(ch===' ')return;
  const du=u-i*.028;if(du<0)return;
  const sc=du<.16?2.4-1.45*mem(du/.16):1+.09*Math.exp(-(du-.16)*11)*Math.cos((du-.16)*26);
  const rot=((i%2?1:-1)*(.065+(i%3)*.018)),dy=Math.sin(i*1.7)*8;
  g.save();g.translate(cx,baseY+dy);g.rotate(rot);g.scale(sc,sc);
  // bóng khối 3D chéo sắc nét
  for(let d=14;d>=3;d-=3){g.lineWidth=co_*.24;g.strokeStyle='#090414';g.strokeText(ch,d,d*1.15);g.fillStyle='#090414';g.fillText(ch,d,d*1.15);}
  // viền đen dày + chữ trắng/neon nổi bật trực tiếp trên hình
  g.lineWidth=co_*.22;g.strokeStyle='#090414';g.strokeText(ch,0,0);
  const G=g.createLinearGradient(0,-co_*.55,0,co_*.55);G.addColorStop(0,'#ffffff');G.addColorStop(.55,'#fff2a6');G.addColorStop(1,mau);
  g.fillStyle=G;g.fillText(ch,0,0);
  g.restore();
 });
 // dòng chức danh nổi tự do gọn gàng phía dưới, không hộp vàng cứng
 if(vaiTro&&u>.20){const vu=u-.20,vk=mem(vu/.22),vy=baseY+co_*.96;
  g.save();g.globalAlpha=vk;g.translate(W/2+(1-vk)*80,vy);g.rotate(-.03);
  const roleTxt='●  '+vaiTro.toUpperCase();let q=40;g.font=`900 ${q}px T`;const wr=g.measureText(roleTxt).width;if(wr>880)q*=880/wr;
  chuVien(g,roleTxt,0,0,q,'#ffe234',900);
  g.restore();}
}
function veHieuUngCamXuc(g,x,y,u,loai){if(!loai)return;g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';for(let i=0;i<10;i++){const R=sr(i*13+3),p=(u*.9+R())%1,px=x+(R()-.5)*420+Math.sin(u*4+i)*22,py=y-p*320,a=Math.min(1,(1-p)*1.3);g.globalAlpha=a;
 if(loai==='tim'){const sz=44+R()*26;g.font=`900 ${sz}px T`;g.lineWidth=8;g.strokeStyle='#2a0a18';g.strokeText('♥',px,py);g.fillStyle='#ff4f87';g.fillText('♥',px,py);}
 else if(loai==='gian'){g.strokeStyle='#ffffff';g.lineWidth=14;g.beginPath();g.moveTo(px-18,py-5);g.lineTo(px-5,py-5);g.lineTo(px-5,py-18);g.moveTo(px+18,py+5);g.lineTo(px+5,py+5);g.lineTo(px+5,py+18);g.stroke();g.strokeStyle='#e52420';g.lineWidth=8;g.stroke();}
 else if(loai==='soc'){const sz=62+R()*24;g.font=`900 ${sz}px T`;g.lineWidth=12;g.strokeStyle='#140a24';g.strokeText('!',px,py);g.fillStyle='#ffd35a';g.fillText('!',px,py);}
 else if(loai==='y_tuong'){veSao4(g,px,py,28+R()*18,'#ffe27a',a);}
 else if(loai==='mo_hoi'){g.fillStyle='#7dd3fc';g.strokeStyle='#1d4ed8';g.lineWidth=5;g.beginPath();g.ellipse(px,py,12,20,0,0,7);g.fill();g.stroke();}
 else if(loai==='chong_mat'){const a2=u*4.2+i*.6283;veSao4(g,x+Math.cos(a2)*220,y-220+Math.sin(a2)*62,22+(i%2)*12,i%2?'#ffe27a':'#f472b6',.95);}
 else if(loai==='buon_non'){g.fillStyle='#86efac';g.strokeStyle='#14532d';g.lineWidth=5;g.beginPath();g.arc(px,py,14+R()*12,0,7);g.fill();g.stroke();}
 else if(loai==='dau_hoi'){const sz=54+R()*24;g.font=`900 ${sz}px T`;g.lineWidth=10;g.strokeStyle='#1e1b4b';g.strokeText('?',px,py);g.fillStyle='#38bdf8';g.fillText('?',px,py);}
 else if(loai==='ngai_do'){g.fillStyle='rgba(255,95,125,.55)';g.beginPath();g.ellipse(x+(i%2?-155:155),y-40+((i*17)%30),52,22,0,0,7);g.fill();}
 else if(loai==='mat_xoay'){const a2=u*7+i*.6283;g.strokeStyle='#fde047';g.lineWidth=6;g.beginPath();g.arc(x+Math.cos(a2)*170,y-140+Math.sin(a2)*70,18+(i%3)*7,0,5.2);g.stroke();}
 else if(loai==='no_tung'){const ang=i*.6283+u*2,rr=90+p*340;veSao4(g,x+Math.cos(ang)*rr,y-100+Math.sin(ang)*rr*.8,26+(i%3)*12,i%2?'#ff4d4f':'#ffe234',1-p);}
 else if(loai==='va_cham'){
  // Chuỗi va chạm vật lý: 0..0.28s vật rơi từ trên xuống -> 0.28..0.65s sóng xung kích + bùng nổ -> 0.55s+ sao choáng quay quanh đầu
  if(u<.30&&i===0){const fall=mem(u/.28),oy=y-560+fall*360;g.globalAlpha=1;g.fillStyle='#cbd5e1';g.strokeStyle='#1e293b';g.lineWidth=8;g.beginPath();g.roundRect(x-54,oy-44,108,88,16);g.fill();g.stroke();}
  if(u>=.24&&u<.80){const du=(u-.24)/.56;if(i===0){g.globalAlpha=(1-du)*.9;g.strokeStyle='#ffe234';g.lineWidth=18*(1-du)+3;g.beginPath();g.arc(x,y-190,40+du*290,0,7);g.stroke();}const ang=i*.6283,rr=40+du*260;veSao4(g,x+Math.cos(ang)*rr,y-190+Math.sin(ang)*rr*.7,24*(1-du)+8,i%2?'#ff4d4f':'#ffe234',1-du);}
  if(u>=.45){const fade=1-mem((u-1.9)/.45),a2=u*4.6+i*.6283;veSao4(g,x+Math.cos(a2)*210,y-230+Math.sin(a2)*56,20+(i%2)*10,i%2?'#ffe27a':'#ff9f1c',fade*.95);}
 }
 else if(loai==='song_am'){
  // Vòng sóng âm lan tỏa ngay từ miệng/đầu nhân vật đang hét (tọa độ x,y đã chiếu từ 3D)
  if(i<5){const k=(u*1.45+i*.20)%1,r=45+k*300;g.globalAlpha=(1-k)*.92;g.strokeStyle=i%2?'#ffe234':'#ffffff';g.lineWidth=11*(1-k)+3.5;g.beginPath();g.arc(x+(i%2?-14:14),y-i*14,r,0,7);g.stroke();}
 }
 else if(loai==='dong_bang'){g.strokeStyle='rgba(186,230,253,.75)';g.lineWidth=7;g.strokeRect(24+i*5,24+i*5,W-48-i*10,H-48-i*10);}
 else{veSao4(g,px,py,22+R()*20,i%2?'#fff8d6':'#ff9f1c',a);}}g.restore();}
const viTri=(p,t)=>{const h=p.hien.find(([a,b,c])=>c&&a<=t+.001&&b>t);return h?h[2]:{cho:p.cho,huong:p.huong};};
function scaleCua(p,t){const L=p&&p.scaleT;if(!L||!L.length)return 1;let v=1;for(const[t0,sc,dur]of L){if(t<t0)break;const k=dur>.02?mem((t-t0)/dur):1;v=tr(v,sc,k);}return Math.max(.35,Math.min(2.65,v));}
function dien_(p,t,cP,ngoaiTroi){const v=viTri(p,t),q={x:v.cho.x,z:v.cho.z,yaw:v.huong,vai:p.vai,s:p.s,ev:p.ev,scMul:t_=>scaleCua(p,t_),tran:ngoaiTroi?0:3.0};
 if(cP){
  q.nhinCao=t_=>{const mySc=scaleCua(p,t_);let mx=mySc,mn=mySc;for(const o of cP){if(o===p)continue;const s_=scaleCua(o,t_);if(s_>mx)mx=s_;if(s_<mn)mn=s_;}if(mx>mySc*1.32)return-.28;if(mySc>mn*1.32)return.20;return 0;};
  // Phản ứng lắng nghe & LookAt về phía người đang nói (Workstream B5)
  q.gaze=t_=>{
   const selfSpeaking=p.noi.some(([a,b])=>t_>=a&&t_<=b);
   if(selfSpeaking)return{yaw:0,pitch:0,nod:0};
   const sp=cP.find(o=>o!==p&&o.cho&&o.noi&&o.noi.some(([a,b])=>t_>=a&&t_<=b));
   if(!sp)return{yaw:0,pitch:0,nod:0};
   const dx=(sp.cho.x||0)-(v.cho.x||0),dz=(sp.cho.z||0)-(v.cho.z||0);
   const targetYaw=Math.max(-.45,Math.min(.45,Math.atan2(dx,Math.max(.4,Math.abs(dz)+.8))*.55));
   const nod=Math.sin(t_*2.6+p.s)>.82?.035*Math.sin((t_*2.6+p.s)*3):0;
   return{yaw:targetYaw,pitch:0,nod};
  };
 }
 if(p.vat.length)q.vat=t=>{let m=null;for(const x of p.vat){if(x[0]>t)break;m=x;}if(!m||!m[1]||!VAT[m[1]])return null;const D=VAT[m[1]],C=CAM_TAY[D.cam]||{},w=m[3]?1:mem((t-m[0])/.35),L=(a,b)=>a.map((v,i)=>tr(b[i],v,w)),tay={};if(C.T)tay.T=L(C.T,NGHI_T);if(C.P)tay.P=L(C.P,NGHI_P);return{id:m[1],cam:D.cam,doc:m[2],tay};};
 q.noi=t=>{const n=p.noi.find(([a,b])=>t>=a-.05&&t<=b);if(!n)return{mo:0,gat:0};
  const env=Math.min(1,ENVs(t)),nhip=noi(t,n[0],n[1]);
  // Hòa biên độ âm thanh thực với nhịp âm tiết tự nhiên để mồm KHÔNG BAO GIỜ bị đơ khi giọng nhỏ hoặc ở bản xem thử
  const e=env>.10?Math.min(1,env*.85+nhip.mo*.35):Math.max(env,nhip.mo*.78);
  return{mo:e,gat:.02*Math.sin((t-n[0])*7.3+p.s)*mem((t-n[0])/.2)*(1-mem((t-n[1]+.1)/.2))+.018*e};};
 const D=[...p.di].reverse().find(d=>t>=d.t-(d.het?0:.3)&&!(d.het&&t>=d.het));if(D)q.van=t=>{const u=t-D.t,T=D.d;const k=D.mai?kep(u/T):(k=>k<.8?k/.8*.9:.9+.1*(1-Math.pow(1-(k-.8)/.2,2)))(kep(u/T));let x=tr(D.x0,D.x1,k),z=q.z,L=Math.abs(D.x1-D.x0),s=D.x1>D.x0?-1:1,yawTarget=s*1.12;if(D.waypoints&&D.waypoints.length>=2&&D.totalDist>1e-4){L=D.totalDist;const targetD=L*k,cum=D.cumDist||[0,L];let seg=0;while(seg<D.waypoints.length-2&&targetD>cum[seg+1])seg++;const pA=D.waypoints[seg],pB=D.waypoints[seg+1],segLen=Math.max(1e-5,cum[seg+1]-cum[seg]),fSeg=kep((targetD-cum[seg])/segLen);x=tr(pA.x,pB.x,fSeg);z=tr(pA.z,pB.z,fSeg);const dx=pB.x-pA.x,dz=pB.z-pA.z;yawTarget=Math.atan2(-dx,Math.max(.2,Math.abs(dz)+.45));}const w=D.mai?mem((u+.3)/.3)*(1-mem((u-T)/.3)):mem((u+.3)/.3)*(1-mem((u-T*.86)/(T*.2)));return{x,z,w:L<.05?0:w,phi:L*k/(D.chay?.87:.667),yaw:yawTarget,chay:D.chay};};return q;}
const LEN={khoc:'buon'};
function matCua(p,t,noi_,deo){let e='n',t0=-9;for(const[a,x]of p.mat){if(a>t)break;if(x!==e){e=x;t0=a;}}const R=sr(p.s*7+3),L=[];let x=R()*2;while(x<t+1){L.push(x);x+=1.9+R()*2.6;}const nh=Math.max(chop(t,L.slice(-4)),t0>0?chop(t,[t0]):0),kh=e==='khoc';return matVai(p.vai,LEN[e]||e,{...(deo?{kinh:deo>0?1:0}:{}),t,nham:kh?Math.max(nh,.25):nh,m:noi_>.04?Math.min(1,noi_*1.05):undefined,nx:.22*nhe(t*.5,p.s+11)-(p.nhin||0),ny:e==='buon'||kh?.35:.1*nhe(t*.4,p.s+13),may:e==='buon'||kh?.5+.4*nhe(t*.6,p.s):e==='n'?.25*Math.max(0,nhe(t*.7,p.s+1)):0,le:kh?kep((t-t0)/1.5)*.85:undefined});}
const BALO=new Set(['san_bay','cong_truong','ga_tau','pho_dem']);
function mayQuay(s,c,D,P,t,L_pos){const k=mem((t-s.t0)/Math.max(.6,s.t1-s.t0)),goc={x:0,y:1.35,z:-1,f:1330,hor:930,...(D.cam||{}),...((s.k==='rong'||s.k==='toan')&&D.sanKhau&&D.sanKhau.camRong?D.sanKhau.camRong:{})};const posMap=L_pos?Object.fromEntries(L_pos.filter(n=>n.p&&n.d&&n.d.vt).map(n=>[n.p.ten,n.d])):null;const dau=(p,at)=>{const tAt=at??(s.t0+.05),q_=dien_(p,tAt),v=q_.van?q_.van(at??((s.k==='rong'||s.k==='toan'||s.k==='theo_sat')?t:s.t1)):q_;let g=0;for(const e of p.ev){if(e.t>s.t1-.2)break;g=e.cu.includes('quỳ')?.31:e.cu.includes('ngồi')||p.tuNgoi?.24:0;}const sc=((VAI[p.vai]||{}).sc||1)*scaleCua(p,tAt);const dReal=posMap&&posMap[p.ten];return{x:dReal?dReal.vt[0]:v.x,z:dReal?dReal.vt[2]:v.z,y:(dReal?dReal.vt[1]:0)+(1.50-g)*sc,sc};};
 const maxSc=P.length?Math.max(...P.map(p=>scaleCua(p,t))):1,minSc=P.length?Math.min(...P.map(p=>scaleCua(p,t))):1;
 const giantK=maxSc>1.25?Math.min(1.65,maxSc):1,tinyK=maxSc<.78?Math.max(.55,maxSc):1;
 if(s.k==='toan'||!P.length){const h=P.map(p=>dau(p,t)),mx=h.length?h.reduce((a,b)=>a+b.x,0)/h.length:0;return{...goc,x:goc.x+mx*.22,y:goc.y+(giantK-1)*.45,z:goc.z-.22+.26*k-(giantK-1)*.85,f:Math.max(980,goc.f*.90/Math.pow(giantK,.35))};}
 if(s.k==='rong'){const h=P.map(p=>dau(p,t)),mx=h.length?h.reduce((a,b)=>a+b.x,0)/h.length:0;return{...goc,x:goc.x+mx*.35*(.6+.4*k)+s.x0*.10*(k-.5),y:goc.y+(giantK-1)*.42,z:goc.z+.16+.40*k-(giantK-1)*.80,f:goc.f/Math.pow(giantK,.30)};}
 if(s.k==='pan'){const h=P.map(p=>dau(p,t)),mx=h.length?h.reduce((a,b)=>a+b.x,0)/h.length:0;return{...goc,x:goc.x+mx*.3+(k-.5)*.95*(s.x0||1),z:goc.z+.12,f:goc.f*1.04};}
 const N=(s.ai?P.filter(p=>s.ai.includes(p.ten)):P);let H_=(N.length?N:P).map(p=>dau(p,s.k==='theo_sat'?t:t));
 if((s.k==='nhom'||s.k==='hai_nguoi')&&H_.length<2)H_=P.map(p=>dau(p,t));
 const xa=Math.min(...H_.map(h=>h.x)),xb=Math.max(...H_.map(h=>h.x)),x=(xa+xb)/2,z=H_.reduce((a,b)=>a+b.z,0)/H_.length,yy=H_.reduce((a,b)=>a+b.y,0)/H_.length;
 const locMaxSc=Math.max(1,...H_.map(h=>h.sc||1)),locMinSc=Math.min(1,...H_.map(h=>h.sc||1));
 let f=1560,sc_=Math.min(640,W/(xb-xa+.98)),Y=740,dx=0,dzOff=0,tinh=1,tilt=0,cyBase=1.28;
 if(s.k==='sieu_can'&&H_.length===1){f=2480;sc_=1180;Y=830;}
 else if((s.k==='can'||s.k==='phan_ung')&&H_.length===1){f=2150;sc_=960;Y=790;}
 else if(s.k==='trung'&&H_.length===1){f=1720;sc_=640;Y=700;}
 else if(s.k==='hanh_dong'){f=1420;sc_=Math.min(540,W/(xb-xa+1.35));Y=660;tinh=0;}
 else if(s.k==='goc_thap'){f=1680;sc_=Math.min(720,W/(xb-xa+1.05));Y=790;cyBase=.86;tinh=0;}
 else if(s.k==='goc_cao'){f=1560;sc_=Math.min(600,W/(xb-xa+1.15));Y=690;cyBase=1.88;tinh=0;}
 else if(s.k==='sau_lung'){f=1440;sc_=Math.min(560,W/(xb-xa+1.25));Y=680;cyBase=1.42;tinh=0;}
 else if(s.k==='qua_vai'){f=1850;sc_=740;Y=750;dx=(x>=0?-.28:.28);}
 else if(s.k==='theo_sat'){f=1680;sc_=660;Y=720;tinh=0;}
 else if(s.k==='dolly_vao'){f=1720;sc_=tr(610,880,k);Y=tr(710,780,k);tinh=0;}
 else if(s.k==='dolly_ra'){f=1720;sc_=tr(880,580,k);Y=tr(780,700,k);tinh=0;}
 else if(s.k==='nghieng'){f=1920;sc_=820;Y=760;tilt=.07*(s.i%2?1:-1);}
 // Tự thích ứng góc máy theo scale động (khổng lồ -> mở rộng, tí hon -> tiến gần)
 if(locMaxSc>1.25){sc_/=Math.min(1.75,locMaxSc*.88);tinh=0;}
 else if(locMinSc<.78&&H_.length===1){sc_*=Math.min(1.45,1/Math.max(.55,locMinSc));tinh=0;}
 const dz=f/sc_,cy=Math.max(.55,Math.min(2.2,cyBase*(locMaxSc>1.25?Math.min(1.5,locMaxSc*.85):locMinSc<.78?locMinSc:1))),hor=Y+(yy-cy)*sc_;
 return{x:x+dx,y:cy,z:z-dz+dzOff,f,hor,tinh,tilt};}
const hopDen=(g,a)=>{if(a<=0)return;g.save();g.globalAlpha=Math.min(1,a);g.fillStyle='#0b0616';g.fillRect(0,0,W,H);g.restore();};
function veChuyenCanh(g,kieu,a){if(a<=0||kieu==='cat')return;
 if(kieu==='vut'){g.save();g.globalAlpha=Math.min(1,a*1.1);const G=g.createLinearGradient(0,0,W,0);G.addColorStop(0,'rgba(15,10,32,.95)');G.addColorStop(.5,'rgba(255,159,28,.85)');G.addColorStop(1,'rgba(15,10,32,.95)');g.fillStyle=G;g.fillRect(-W*(1-a),0,W*1.3,H);g.restore();return;}
 if(kieu==='graffiti'){g.save();g.translate(W/2,H/2);g.rotate(-.24);const w=W*1.8*a;g.fillStyle='#ff7f1f';g.fillRect(-w/2,-H,w,H*2);g.fillStyle='#140b28';g.fillRect(-w*.36,-H,w*.72,H*2);g.restore();return;}
 if(kieu==='cheo'){g.save();g.fillStyle='#0f172a';g.beginPath();g.moveTo(0,0);g.lineTo(W*a*1.6,0);g.lineTo(W*a*1.1,H);g.lineTo(0,H);g.closePath();g.fill();g.restore();return;}
 if(kieu==='zoom'){g.save();const r=Math.max(1,(1-a)*980);const G=g.createRadialGradient(W/2,H/2,r*.2,W/2,H/2,r+260);G.addColorStop(0,'rgba(255,255,255,0)');G.addColorStop(1,`rgba(11,6,22,${Math.min(1,a*1.25)})`);g.fillStyle=G;g.fillRect(0,0,W,H);g.restore();return;}
 if(kieu==='chop'){g.save();g.globalAlpha=Math.min(1,a*1.1);g.fillStyle='#ffffff';g.fillRect(0,0,W,H);g.restore();return;}
 if(kieu==='muc'){g.save();g.fillStyle='#0b0616';for(let i=0;i<9;i++){const R=sr(i*19+7),cx=R()*W,cy=R()*H;g.beginPath();g.arc(cx,cy,a*(380+R()*320),0,7);g.fill();}g.restore();return;}
 if(kieu==='manga'){g.save();g.globalAlpha=Math.min(1,a);g.fillStyle='#ffffff';g.fillRect(0,0,W,H);g.strokeStyle='#0f172a';g.lineWidth=18;g.strokeRect(26,26,W-52,H-52);g.beginPath();g.moveTo(0,H*.48);g.lineTo(W,H*.52);g.stroke();g.restore();return;}
 if(kieu==='hinh'){g.save();g.fillStyle='#0b0616';g.beginPath();g.rect(0,0,W,H);g.arc(W/2,H/2,Math.max(1,(1-a)*1200),0,7,true);g.fill();g.restore();return;}
 if(kieu==='dap'){g.save();g.globalAlpha=Math.min(1,a*1.2);g.fillStyle=a>.5?'#ffffff':'#0b0616';g.fillRect(0,0,W,H);g.restore();return;}
 hopDen(g,a);}
function veNhanNoi(g,s,u){if(!s||window.BIA_)return;const k=mem(u/.22)*(1-mem((u-1.3)/.25));if(k<=.01)return;g.save();g.globalAlpha=k;g.translate(64+(1-k)*-40,120);g.fillStyle='rgba(15,23,42,.88)';g.strokeStyle='#ff8c24';g.lineWidth=5;g.font='900 36px T';const tw=Math.min(W-220,g.measureText(s.toUpperCase()).width+68);g.beginPath();g.roundRect(0,0,tw,72,18);g.fill();g.stroke();g.fillStyle='#ff8c24';g.fillRect(0,14,10,44);g.fillStyle='#ffffff';g.textAlign='left';g.textBaseline='middle';g.fillText(s.toUpperCase(),28,37,tw-48);g.restore();}
function veTuKhoa(g,s,u,yPos=420){if(!s||window.BIA_)return;const up=s.toUpperCase(),laImpact=/^(BỤP|RẦM|CHÁT|XOẢNG|ĐOÀNG|BÙM|HẢ|GÌ CƠ|TRỜI ƠI|KHÔNG THỂ)/i.test(up);const k=laImpact?(u<.16?2.2-1.25*mem(u/.16):1+.08*Math.exp(-(u-.16)*11)*Math.cos((u-.16)*26)):(1-Math.exp(-u*10)*Math.cos(u*16));const rx=laImpact&&u<.35?Math.sin(u*85)*10*(1-u/.35):0;g.save();g.translate(W/2+rx,yPos);g.rotate(laImpact?-.07:-.04);g.scale(k,k);chuTo(g,up,0,0,laImpact?112:90,laImpact?'#ff4d4f':'#ffe234',W-140);g.restore();}
function veBongBong(g,b,u){if(!b||!b.s||window.BIA_)return;const k=1-Math.exp(-u*9)*Math.cos(u*15);g.save();g.translate(W/2,310);g.scale(k,k);const L=goiDong(g,b.s,44,W-240,800),bh=Math.max(120,L.length*56+56),bw=Math.min(W-140,Math.max(380,...L.map(x=>{g.font='800 44px T';return g.measureText(x).width+90;})));g.fillStyle='#ffffff';g.strokeStyle='#1e293b';g.lineWidth=9;g.beginPath();g.roundRect(-bw/2,-bh/2,bw,bh,34);g.fill();g.stroke();g.beginPath();g.moveTo(-26,bh/2-2);g.lineTo(0,bh/2+44);g.lineTo(30,bh/2-2);g.closePath();g.fill();g.stroke();g.fillStyle='#1e293b';g.textAlign='center';g.textBaseline='middle';L.forEach((x,i)=>{g.font='800 44px T';g.fillText(x,0,(i-(L.length-1)/2)*56);});g.restore();}
function veTheThongBao(g,tieuDe,noiDung,u){const k=1-Math.exp(-u*9)*Math.cos(u*14);g.save();g.fillStyle='rgba(10,6,26,.52)';g.fillRect(0,0,W,H);g.translate(W/2,H*.44);g.scale(k,k);g.fillStyle='#f8fafc';g.strokeStyle='#1e293b';g.lineWidth=10;g.beginPath();g.roundRect(-430,-230,860,460,30);g.fill();g.stroke();g.fillStyle='#2563eb';g.beginPath();g.roundRect(-430,-230,860,112,[30,30,0,0]);g.fill();g.stroke();chuVien(g,(tieuDe||'THÔNG BÁO').toUpperCase(),0,-174,50,'#ffffff',900);const L=goiDong(g,noiDung||'',54,740,800);g.fillStyle='#1e293b';g.textAlign='center';g.textBaseline='middle';L.forEach((x,i)=>{g.font='800 54px T';g.fillText(x,0,46+(i-(L.length-1)/2)*72,740);});g.restore();}
// Hiệu ứng giữ chân kiểu viral Shorts: HOOK, LUẬT CÔNG TY, GIẤY GHI/ĐÓNG DẤU, TWIST, ĐẾM NGƯỢC, TIA TỐC ĐỘ
function veTiaVien(g,u,mau='#ffffff',a=.45){g.save();g.globalAlpha=a;g.strokeStyle=mau;for(let i=0;i<36;i++){const ang=i/36*6.2832+Math.sin(u*18+i)*.02,r0=390+(i%3)*55,r1=1080;g.lineWidth=3+(i%4)*3;g.beginPath();g.moveTo(W/2+Math.cos(ang)*r0,H*.46+Math.sin(ang)*r0*1.15);g.lineTo(W/2+Math.cos(ang)*r1,H*.46+Math.sin(ang)*r1*1.15);g.stroke();}g.restore();}
function veHookCard(g,s,phu,u,kieu='mac_dinh'){g.save();
 const bangMau={su_co:['#1c070b','#3b0a14','#ef4444','#fde047'],thoai:['#071426','#0f2a4a','#38bdf8','#ffe234'],bi_an:['#070716','#161233','#a855f7','#e2e8f0'],xung_dot:['#240808','#4a0d0d','#f97316','#ffffff'],hai:['#1a1004','#3a2408','#facc15','#ff6b6b'],mac_dinh:['#070512','#140d28','#ff7f1f','#ffe234']}[kieu]||['#070512','#140d28','#ff7f1f','#ffe234'];
 const G=g.createLinearGradient(0,0,W,H);G.addColorStop(0,bangMau[0]);G.addColorStop(.5,bangMau[1]);G.addColorStop(1,bangMau[0]);
 g.fillStyle=G;g.fillRect(0,0,W,H);
 if(kieu==='su_co'||kieu==='xung_dot')veTiaVien(g,u,bangMau[2],.48);
 g.strokeStyle='rgba(255,140,36,.12)';g.lineWidth=2;const off=(u*90)%90;
 for(let x=0;x<W;x+=90){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}
 for(let y=off;y<H;y+=90){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
 const sl=mem(u/.22);g.save();g.translate(W/2,H*.45);g.rotate(-.16);
 g.fillStyle=bangMau[2];g.globalAlpha=.22;g.fillRect(-900+(1-sl)*-400,-240,1800,480);
 g.globalAlpha=1;g.fillRect(-900,-244,1800,8);g.fillRect(-900,236,1800,8);g.restore();
 if(kieu==='mac_dinh'){g.strokeStyle='rgba(255,255,255,.78)';g.lineWidth=8;const m=72,l=66;for(const[x,y,dx,dy]of[[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]]){g.beginPath();g.moveTo(x,y+dy*l);g.lineTo(x,y);g.lineTo(x+dx*l,y);g.stroke();}if(Math.sin(u*9)>-.3){g.fillStyle='#ff2e4c';g.beginPath();g.arc(m+34,m+34,14,0,7);g.fill();}g.fillStyle='#ffffff';g.font='800 30px T';g.textAlign='left';g.textBaseline='middle';g.fillText('REC  MÉO CAM',m+62,m+35);}
 const L=goiDong(g,(s||'').toUpperCase(),96,W-150);
 L.forEach((line,i)=>{const du=u-i*.11;if(du<0)return;const sc=du<.18?2.1-1.15*mem(du/.18):1+.06*Math.exp(-(du-.18)*10)*Math.cos((du-.18)*22);
  g.save();g.translate(W/2,H*.43+(i-(L.length-1)/2)*122);g.rotate(i%2?.025:-.035);g.scale(sc,sc);
  chuVien(g,line,0,0,96,i%2?bangMau[3]:'#ffffff',900);g.restore();});
 if(phu&&u>.24){const pu=u-.24,pk=mem(pu/.22);g.save();g.globalAlpha=pk;g.translate(W/2,H*.43+L.length*72+55);
  const P=goiDong(g,phu,46,W-180,800);P.forEach((x,i)=>chuVien(g,x,0,i*58,46,bangMau[2],800));g.restore();}
 g.restore();}
function veLuatCard(g,s,u){const k=1-Math.exp(-u*9)*Math.cos(u*15);g.save();
 g.fillStyle='rgba(10,6,26,.55)';g.fillRect(0,0,W,H);
 g.translate(W/2,H*.44);g.scale(k,k);
 // thẻ nội quy công ty
 g.fillStyle='#fffdf4';g.strokeStyle='#1e293b';g.lineWidth=12;g.beginPath();g.roundRect(-440,-290,880,580,32);g.fill();g.stroke();
 g.fillStyle='#ff7f1f';g.beginPath();g.roundRect(-440,-290,880,124,[32,32,0,0]);g.fill();g.stroke();
 chuVien(g,'LUẬT CÔNG TY',0,-228,58,'#ffffff',900);
 const L=goiDong(g,s||'',64,760,900);g.fillStyle='#1e293b';g.textAlign='center';g.textBaseline='middle';
 L.forEach((x,i)=>{g.font='900 64px T';g.fillText(x,0,10+(i-(L.length-1)/2)*82,760);});
 // con dấu BẮT BUỘC đập xuống sau 0.25s
 if(u>.24){const du=u-.24,sz=1+1.3*Math.exp(-du*12);g.save();g.translate(215,185);g.rotate(-.18);g.scale(sz,sz);g.lineWidth=10;g.strokeStyle='#dc2626';g.fillStyle='rgba(255,245,245,.92)';g.beginPath();g.roundRect(-165,-48,330,96,16);g.fill();g.stroke();g.fillStyle='#dc2626';g.font='900 46px T';g.fillText('BẮT BUỘC',0,2);g.restore();}
 g.restore();}
function veGiayGhi(g,tieuDe,noiDung,dau,u){const k=1-Math.exp(-u*9)*Math.cos(u*14);g.save();
 g.fillStyle='rgba(12,8,28,.52)';g.fillRect(0,0,W,H);
 g.translate(W/2,H*.44);g.rotate(Math.sin(u*1.4)*.015);g.scale(k,k);
 // bóng + tờ giấy có kẹp clipboard
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.roundRect(-390,-330,800,720,24);g.fill();
 g.fillStyle='#8a5a30';g.strokeStyle='#2a1a10';g.lineWidth=10;g.beginPath();g.roundRect(-410,-360,820,740,26);g.fill();g.stroke();
 g.fillStyle='#fffdf5';g.beginPath();g.roundRect(-372,-312,744,660,12);g.fill();g.stroke();
 g.fillStyle='#64748b';g.beginPath();g.roundRect(-130,-390,260,72,18);g.fill();g.stroke();
 // tiêu đề tờ giấy
 g.fillStyle='#1e293b';g.font='900 48px T';g.textAlign='center';g.textBaseline='middle';g.fillText((tieuDe||'PHIẾU GHI CHÚ').toUpperCase(),0,-238,660);
 g.fillStyle='#ff7f1f';g.fillRect(-290,-196,580,8);
 // dòng kẻ giấy + chữ viết dần ra
 g.strokeStyle='#e2e8f0';g.lineWidth=4;for(let i=0;i<5;i++){g.beginPath();g.moveTo(-300,-110+i*76);g.lineTo(300,-110+i*76);g.stroke();}
 const L=goiDong(g,noiDung||'',54,620,800),hien=Math.min(1,u/.55),tong=L.join(' ').length;let da=0;
 g.fillStyle='#1e3a8a';g.font='800 54px T';
 L.forEach((x,i)=>{const n=Math.max(0,Math.min(x.length,Math.floor(tong*hien)-da));da+=x.length+1;if(n>0)g.fillText(x.slice(0,n),0,-128+i*76,620);});
 // nét chữ ký ở góc trái
 if(u>.38){const sk=kep((u-.38)/.35);g.strokeStyle='#1d4ed8';g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(-270,250);g.quadraticCurveTo(-210,190,-160,248);if(sk>.5)g.quadraticCurveTo(-110,275,-60,220);g.stroke();}
 // con dấu đỏ đập xuống
 if(u>.52){const du=u-.52,sz=1+1.4*Math.exp(-du*12);g.save();g.translate(180,225);g.rotate(-.16);g.scale(sz,sz);g.lineWidth=11;g.strokeStyle='#dc2626';g.fillStyle='rgba(255,240,240,.92)';g.beginPath();g.roundRect(-165,-52,330,104,16);g.fill();g.stroke();g.fillStyle='#dc2626';g.font='900 50px T';g.fillText((dau||'ĐÃ KÝ').toUpperCase(),0,2,300);g.restore();}
 g.restore();}
function veTwist(g,s,u){g.save();
 tia(g,W/2,H*.44,u*1.8,['#1a0518','#b91c1c','#ef4444','#fde047','#09020a'],170,380);
 veTiaVien(g,u,'#fde047',.55);
 const z=1+.45*Math.exp(-u*10);g.translate(W/2,H*.44);g.scale(z,z);
 g.fillStyle='#dc2626';g.beginPath();g.roundRect(-190,-210,380,68,34);g.fill();g.lineWidth=6;g.strokeStyle='#fde047';g.stroke();
 chuVien(g,'CÚ LẬT KÈO!',0,-176,38,'#fde047',900);
 chuTo(g,(s||'KHÔNG NGỜ TỚI!').toUpperCase(),0,10,96,'#ffffff',W-150);
 g.restore();}
function veDemNguoc(g,s,u){g.save();g.fillStyle='rgba(10,6,26,.65)';g.fillRect(0,0,W,H);
 const buoc=Math.min(2,Math.floor(u/.62)),so=3-buoc,du=u-buoc*.62,z=1+.8*Math.exp(-du*10);
 if(s)chuVien(g,s.toUpperCase(),W/2,H*.28,58,'#ffe27a',900);
 g.translate(W/2,H*.46);g.scale(z,z);chuVien(g,String(so),0,0,260,so===1?'#ff4d4f':'#ffffff',900);g.restore();}
function veGhimLuat(g,s){if(!s||window.BIA_)return;g.save();const y=KB_.khung.length?276:132;
 g.fillStyle='rgba(15,23,42,.86)';g.strokeStyle='#ff8c24';g.lineWidth=5;g.beginPath();g.roundRect(64,y,W-128,68,34);g.fill();g.stroke();
 g.fillStyle='#ff7f1f';g.beginPath();g.roundRect(72,y+8,148,52,26);g.fill();
 g.fillStyle='#ffffff';g.font='900 28px T';g.textAlign='center';g.textBaseline='middle';g.fillText('LUẬT',146,y+35);
 g.fillStyle='#ffe27a';let q=32;g.font=`800 ${q}px T`;const mx=W-320,w=g.measureText(s).width;if(w>mx)q*=mx/w;g.font=`800 ${q}px T`;g.textAlign='left';g.fillText(s,238,y+35);g.restore();}
function veKB(t){const g=G0,tl=TL_;if(KN&&KN.N.g.isContextLost())throw Error('mất bộ vẽ 3D');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';const s=tl.shots.find(s=>t<s.t1)||tl.shots[tl.shots.length-1],c=tl.canh[s.ci],u=t-s.t0,Q_n=s.ben?c.hai:c,useStage25D=!!(tl.canonicalIR&&typeof StageEngine!=='undefined'&&StageEngine.buildStageFromTimeline),stage25D=useStage25D?StageEngine.buildStageFromTimeline(tl,s.ci):null,S=(useStage25D&&StageEngine.acquireStageSceneObject(stage25D))||layCanh(Q_n.id,Q_n.b),D=KHO[Q_n.id]||{};
 // rung máy khi có RUNG / HOOK / TWIST
 const coRung=s.rung&&u<.45;if(coRung){const rAmp=18*(s.rung||1)*(1-u/.45);g.save();g.translate(Math.sin(u*95)*rAmp,Math.cos(u*110)*rAmp);}
 const P=Object.values(c.P).filter(p=>p.cho&&(!c.hai||p.ben===(s.ben||0))&&p.hien.some(([a,b])=>a<=t+.001&&b>t)),NOISE={};
 const dongNguoi=(L,o={})=>L.map(p=>{const q=dien_(p,t,P,D.ngoaiTroi),d=dien(x=>tuThe(q,x),t),v=VAI[p.vai]||VAI.nam;const cv_=q.vat&&q.vat(t),mk=(L=>{let r=0;for(const x of L){if(x[0]>t)break;r=x[1];}return r;});return{d,p,vai:p.vai,do:cv_&&cv_.id,non:mk(p.nonT)>0?1:mk(p.nonT)<0?0:undefined,balo:BALO.has(gocCanh(Q_n.id))&&/^(nam|ban_nam|nu)$/.test(p.vai),mat:()=>matCua(p,t,q.noi(t).mo,mk(p.kinhT))};});
 const phep=(cam,L)=>{for(const n of L){const k=n.d.J&&tuThe(dien_(n.p,t),t).phep;if(!k)continue;const h=raNgoai(n.d,n.d.J[8]),q=pj(cam,h);g.save();g.globalCompositeOperation='screen';for(let i=0;i<26;i++){const R=sr(i+((t*2.2+i/26)|0)*41),w=(t*2.2+i/26)%1,a=R()*6.28,r=w*(120+R()*190),X=q[0]+Math.cos(a)*r,Y=q[1]+Math.sin(a)*r+w*w*90,z=(1-w)*20+3,G=g.createRadialGradient(X,Y,0,X,Y,z*2);G.addColorStop(0,'rgba(255,250,200,.95)');G.addColorStop(.3,'rgba(255,220,110,.6)');G.addColorStop(1,'rgba(255,190,60,0)');g.fillStyle=G;g.fillRect(X-z*2,Y-z*2,z*4,z*4);}g.restore();}};
 const nenMo=(m=16)=>{const cam={x:0,y:1.35,z:-1,f:1330,hor:930,...(D.cam||{})};veCanh(S,g,cam,[],t,{mo:m,giu:'nen'+s.ci});};
 if(s.k==='tia'||s.k==='xoay'){const target=s.k==='tia'&&P.length?P.filter(p=>s.ai.includes(p.ten))[0]:null;const vInfo=target?(VAI[target.vai]||{}):{};const mauGT=vInfo.mauChu||'#ff9f1c';if(s.k==='tia'&&P.length){veHaoQuang(g,u,mauGT,s.tenGT||target.ten,s.kieuGT||'anime');const L=dongNguoi([target||P[0]]);for(const n of L){const z=1+.15*Math.exp(-u*6);n.d.vt=[0,n.d.vt[1],3];const cam={x:0,y:1.28,z:0,f:2250*z,hor:800+(1.5*n.d.sc-1.28)*750*z};KN.N.anh(KN.N.tS,aoCua(n.vai));g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(KN.N.ve(cam,n.d,n.mat(),{vien:8,khongBaLo:1,vai:VAI[n.vai],L:[-.35,.72,-.6],MS:[1,.98,.95],MB:[.95,.85,1],RIM:[1,.95,.65]}),0,0,W,H);if((VAI[n.vai]||{}).mu)veMu(null,g,cam,n,{MS:[1,.98,.95],MB:[.95,.85,1]},{vien:8});}if(s.gioiThieu||target){veBangTen(g,s.tenGT||target.ten,s.vaiTro||vInfo.vaiTro||'',u,mauGT);}}else{const M=['#2a1450','#4a2a8a','#7a4fd0','#f0b8ff','#1a0c38'];tia(g,W/2,H*.42,t,M,150,120);const z=1+.5*Math.exp(-u*9);chuTo(g,s.chu||'',W/2,H*.44,120*z,'#fff3c8',W-150);}}
 else if(s.k==='hinh'){nenMo(18);g.fillStyle='rgba(24,12,52,.38)';g.fillRect(0,0,W,H);const k=1-Math.exp(-u*9)*Math.cos(u*17);const G=g.createRadialGradient(W/2,800,30,W/2,800,620);G.addColorStop(0,'rgba(255,240,190,.55)');G.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=G;g.fillRect(0,0,W,H);g.save();g.translate(W/2,800+Math.sin(t*1.6)*9);g.rotate(Math.sin(t*1.1)*.025);g.scale(1.55*k,1.55*k);if(!s.vat)DO_VAT.DO[s.hinh](g,s.chu||'',u);g.restore();if(s.vat){const V=KN.V||(KN.V=new VeVat(KN.N)),v=V.luoi(s.vat);let a=[1e9,1e9],b=[-1e9,-1e9];for(let i=0;i<v.length;i+=12)for(let j=0;j<2;j++){a[j]=Math.min(a[j],v[i+j]);b[j]=Math.max(b[j],v[i+j]);}const cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2,q=1.15/Math.max(b[0]-a[0],b[1]-a[1])*k,an=-.45+.35*Math.sin(t*1.1),c1=Math.cos(an),s1=Math.sin(an),R=p=>[p[0]*c1+p[2]*s1,p[1],-p[0]*s1+p[2]*c1],f=p=>{const r=R([(p[0]-cx)*q,(p[1]-cy)*q,p[2]*q]);return[r[0],r[1]+.015*Math.sin(t*2),r[2]];},r=V.ve({x:0,y:.35,z:-3,f:1900,hor:560},v,f,R,{vien:7,B:{MS:[1,1,.97],MB:[.86,.86,1]}});if(r){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(r,0,0,W,H);}if(s.chu)chuVien(g,s.chu,W/2,1270,74,'#ffe27a');}}
 else if(s.k==='bang'){nenMo(18);bangTien(g,s.b,t,s.dau,u);}
 else if(s.k==='hook'){veHookCard(g,s.s,s.phu,u,s.kieuHook||'mac_dinh');}
 else if(s.k==='luat'){nenMo(16);veLuatCard(g,s.s,u);}
 else if(s.k==='giay'){nenMo(16);veGiayGhi(g,s.tieuDe,s.noiDung,s.dau,u);}
 else if(s.k==='twist'){veTwist(g,s.s,u);}
 else if(s.k==='dem_nguoc'){nenMo(14);veDemNguoc(g,s.s,u);}
 else if(s.k==='the'){nenMo(14);veTheThongBao(g,s.tieuDe,s.noiDung,u);}
 else{const L=dongNguoi(P);tachChongDe(L,s.ai);const baseCam=mayQuay(s,c,D,s.k==='rong'||s.k==='toan'?P:P.length?P:[],t,L);const cam=(useStage25D&&s.v2Shot&&StageEngine.evaluateStageCamera)?StageEngine.evaluateStageCamera(s.v2Shot,stage25D,t,baseCam):baseCam;g.save();let z=1;if(cam.tinh||cam.tilt){if(cam.tinh)z=1.0+.035*mem(u/Math.max(1.4,s.t1-s.t0));g.translate(W/2,760);if(cam.tilt)g.rotate(cam.tilt);g.scale(z,z);g.translate(-W/2,-760);}
  veCanh(S,g,cam,L,t,{mo:(s.k==='can'||s.k==='sieu_can'||s.k==='phan_ung')?7:s.k==='trung'?2.5:0,vien:(s.k==='can'||s.k==='sieu_can')?6.5:5,giu:cam.tinh?'s'+s.i+'_'+(s.k==='can'?0:Math.floor(u*(D.ngoaiTroi?8:3))):undefined});phep(cam,L);if((s.k==='can'||s.k==='sieu_can'||s.k==='phan_ung')&&L.length===1){const eNow=(L[0].p.mat.filter(x=>x[0]<=t).pop()||[])[1];if(eNow==='tuc'||eNow==='ngac'||eNow==='het')veTiaVien(g,u,eNow==='tuc'?'#ff6b6b':'#fff7d6',.32);}if(s.fx){const fxN=(s.ai&&s.ai.length&&L.find(n=>n.p&&s.ai.includes(n.p.ten)))||L[0];let fxX=W/2,fxY=760;if(fxN&&fxN.d&&fxN.d.vt){const[vx,vy,vz]=fxN.d.vt,sc=fxN.d.sc||1,q2=pj(cam,[vx,vy+(s.fx==='song_am'?1.42:1.58)*sc,vz]);fxX=Math.max(120,Math.min(W-120,q2[0]));fxY=Math.max(180,Math.min(H-420,q2[1]));}veHieuUngCamXuc(g,fxX,fxY,u,s.fx);}g.restore();}
 if(coRung)g.restore();
 if(s.chop&&u<.18){g.save();g.globalAlpha=(1-u/.18)*.65;g.fillStyle='#ffffff';g.fillRect(0,0,W,H);g.restore();}
 if(S.b==='dem'||D.toi)phuDem(g);else phu(g);
 if(s.nhanNoi)veNhanNoi(g,s.nhanNoi,u);
 if(s.bongBong)veBongBong(g,s.bongBong,u);
 if(s.tuKhoa)veTuKhoa(g,s.tuKhoa,u,s.bongBong?535:420);
 const p=tl.phude.find(p=>t>=p.t0&&t<p.t1);
 if(s.k==='ket'){g.fillStyle='rgba(14,7,32,.55)';g.fillRect(0,0,W,H);const k=1-Math.exp(-u*8)*Math.cos(u*14);g.save();g.translate(W/2,820);g.scale(k,k);const L=s.s.length>1?s.s:[s.s[0]||'',''],A=L.slice(0,-1).flatMap(x=>goiDong(g,x,84,W-150));A.forEach((x,i)=>chuVien(g,x,0,(i-(A.length-1)/2)*108,84,'#ffe9a8'));if(L[L.length-1])goiDong(g,L[L.length-1],50,W-190).forEach((x,i)=>chuVien(g,x,0,(A.length+1)/2*108+28+i*64,50,'#fff'));g.restore();if(KB_.nguon)goiDong(g,KB_.nguon,30,W-160,500).forEach((x,i)=>chuVien(g,x,W/2,1700+i*40,30,'#e8e0f0'));}
 if(s.chu&&!['hinh','xoay','bang'].includes(s.k)){const k=1-Math.exp(-u*10)*Math.cos(u*16);g.save();g.translate(W/2,p?SAFE_916.chuSubY:SAFE_916.subY-40);g.scale(k,k);goiDong(g,s.chu,78,W-140).forEach((x,i,A)=>chuVien(g,x,0,(i-(A.length-1)/2)*98,78,'#ffe27a'));g.restore();}
 // Đã bỏ thanh đầu đề cố định (KHUNG:) và thanh ghim LUẬT ở trên cùng để khung hình sạch và thoáng hơn
 if(p&&s.k!=='ket')vePhuDeKaraoke(g,p,t);
 const dau=t-c.t0,cuoi=c.t1-t,chIn=c.chuyen||(c.ketNoi?'cat':'mo'),chOut=(tl.canh[s.ci+1]&&(tl.canh[s.ci+1].chuyen||(tl.canh[s.ci+1].ketNoi?'cat':'mo')))||'mo';if(s.ci&&!c.noi&&dau<.22)veChuyenCanh(g,chIn,1-dau/.22);if(!c.noiSau&&cuoi<.16)veChuyenCanh(g,chOut,1-cuoi/.16);if(tl.T-t<.45)hopDen(g,1-(tl.T-t)/.45);if(KN.N.g.isContextLost())throw Error('mất bộ vẽ 3D');return C;}
const chuVien=(g,s,x,y,co_,mau,d=900)=>{g.font=`${d} ${co_}px T`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=co_*.25;g.strokeStyle='#0e0826';g.strokeText(s,x,y);g.fillStyle=mau;g.fillText(s,x,y);};
const goiDong=(g,s,co_,rong,d=900)=>{g.font=`${d} ${co_}px T`;const R=[];let l='';for(const w of s.split(/\s+/)){const q=l?l+' '+w:w;if(l&&g.measureText(q).width>rong){R.push(l);l=w;}else l=q;}if(l)R.push(l);return R;};
const chuTo=(g,s,x,y,co_,mau,rong)=>{const L=goiDong(g,s,co_,rong);L.forEach((q,i)=>chuVien(g,q,x,y+(i-(L.length-1)/2)*co_*1.2,co_,mau));};
function bangTien(g,b,t,dau,u){const n=b.hang.length,h=Math.min(112,860/Math.max(1,n)),y0=Math.max(300,820-(n*h+230)/2),HH=n*h+210+(b.ghi?70:0),k=1-Math.exp(-Math.max(0,t-b.t)*9)*Math.cos(Math.max(0,t-b.t)*15);g.save();g.translate(W/2,y0+HH/2);g.scale(k,k);g.translate(-W/2,-y0-HH/2);g.fillStyle='rgba(10,5,30,.45)';g.beginPath();g.roundRect(84,y0+18,W-150,HH,34);g.fill();g.fillStyle='#fff8e8';g.strokeStyle='#1b1030';g.lineWidth=9;g.beginPath();g.roundRect(70,y0,W-140,HH,34);g.fill();g.stroke();g.save();g.clip();g.fillStyle='#e2483a';g.fillRect(70,y0,W-140,138);g.restore();g.stroke();let q=60;g.font=`900 ${q}px T`;const w=g.measureText(b.ten).width;if(w>W-230)q*=(W-230)/w;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.font=`900 ${q}px T`;g.fillText(b.ten,W/2,y0+72);
 b.hang.forEach(([a,v],i)=>{const t0=(b.hien||[])[i];if(t0===undefined||t<t0)return;const z=mem((t-t0)/.22),y=y0+138+h*(i+.5)+14,am_=/^\s*[-−–]/.test(v),cuoi=/còn lại|tổng/i.test(a);g.save();g.globalAlpha=z;g.translate((1-z)*-60,0);if(cuoi){g.fillStyle='#ffe28a';g.fillRect(88,y-h/2+6,W-176,h-12);}let s1=Math.min(44,h*.42);g.font=`700 ${s1}px T`;g.fillStyle='#2a1c38';g.textAlign='left';const rv=Math.min(52,h*.48);g.font=`900 ${rv}px T`;const wv=g.measureText(v).width;g.font=`700 ${s1}px T`;const wa=g.measureText(a).width,mx=W-260-wv;if(wa>mx){s1*=mx/wa;g.font=`700 ${s1}px T`;}g.fillText(a,108,y);g.textAlign='right';g.font=`900 ${rv}px T`;g.fillStyle=am_?'#d0342a':'#1f8a4c';g.fillText(v,W-108,y);g.restore();});if(b.ghi){g.font='600 30px T';g.textAlign='center';g.fillStyle='#7a6a80';let s=30;const w=g.measureText(b.ghi).width;if(w>W-220)g.font=`600 ${30*(W-220)/w}px T`;g.fillText(b.ghi,W/2,y0+HH-42);}g.restore();
 if(dau){const z=1+1.2*Math.exp(-u*11);g.save();g.translate(W/2,y0+HH*.62);g.rotate(-.14);g.scale(z,z);g.font='900 74px T';const w=g.measureText(dau.toUpperCase()).width,m=Math.min(1,(W-240)/w);g.scale(m,m);g.lineWidth=10;g.strokeStyle='#d0241c';g.fillStyle='rgba(255,245,235,.9)';g.beginPath();g.roundRect(-w/2-34,-66,w+68,132,18);g.fill();g.stroke();g.fillStyle='#d0241c';g.textAlign='center';g.textBaseline='middle';g.fillText(dau.toUpperCase(),0,4);g.restore();}}
// ảnh bìa: giao cho Thumbnail Director dựng cảnh độc lập, chấm điểm nhiều ứng viên và chọn bản tốt nhất
function biaKB(opt={}){if(typeof taoBiaDaoDien==='function')return taoBiaDaoDien(opt);const tl=TL_,s=tl.shots[0];veKB(s.t0+.1);return C;}
