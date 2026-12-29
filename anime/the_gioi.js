// HỆ THỐNG THẾ GIỚI, ĐỊA ĐIỂM, KẾT NỐI & SÂN KHẤU (MỞ RỘNG TƯƠNG THÍCH 100% VỚI KHO)
const THE_GIOI={
 meocam_company:{id:'meocam_company',ten:'Thế giới Công ty Méo Cam',goi:['méo cam','meo cam','công ty','văn phòng','office','meocam_company'],macDinh:'vp_lam_viec',nhom:['office','neighborhood','public']},
 everyday_world:{id:'everyday_world',ten:'Đời thường thành phố',goi:['đời thường','thành phố','du học','everyday','everyday_world'],macDinh:'phong_tro',nhom:['residential','commercial','public','neighborhood']},
 countryside_world:{id:'countryside_world',ten:'Làng quê Việt Nam',goi:['làng quê','quê nhà','nông thôn','về quê','village','countryside_world'],macDinh:'cong_lang',nhom:['village','residential']},
 fairy_tale_world:{id:'fairy_tale_world',ten:'Thế giới Cổ tích',goi:['cổ tích','ngày xưa','thần thoại','fairy_tale','fairy_tale_world'],macDinh:'lang_da',nhom:['fairy_tale']}
};

const DIA_DIEM={},DIA_DIEM_LOI=[],KET_NOI={};
const boChu_=s=>String(s||'').normalize('NFC').toLowerCase().trim();

// Khai báo sân khấu chuẩn (anchors: ngồi, đứng, vào, ra, quầy, tương tác) theo từng địa điểm
const SAN_KHAU_MAC_DINH={
 vp_lam_viec:{macDinh:'lam_viec',dung:[{x:-.75,z:2.95,yaw:-.2},{x:.75,z:2.95,yaw:.2},{x:0,z:3.18,yaw:0}],vao:{x:-2.1,z:2.95},ra:{x:-2.1,z:2.95},tuongTac:{ban:{x:-1.55,z:3.55},may_in:{x:1.75,z:3.55}}},
 vp_sep:{macDinh:'van_phong',ngoi:[{x:.35,z:4.15,yaw:0}],dung:[{x:-.65,z:2.95,yaw:-.25},{x:.65,z:2.95,yaw:.25},{x:0,z:2.85,yaw:0}],vao:{x:-2.0,z:2.9},ra:{x:-2.0,z:2.9},tuongTac:{ban_sep:{x:.35,z:3.35}}},
 vp_hop:{macDinh:'hop',ngoi:[{x:-.12,z:3.62,yaw:-.18},{x:.98,z:3.55,yaw:.40},{x:-1.02,z:3.55,yaw:-.42}],dung:[{x:-1.42,z:3.12,yaw:-.55}],vao:{x:-2.1,z:3.1},ra:{x:-2.1,z:3.1},camRong:{x:0,y:1.38,z:-1.65,f:1200,hor:960},tuongTac:{bang:{x:0,z:4.2}}},
 vp_pantry:{macDinh:'an_uong',ngoi:[{x:-.78,z:3.35,yaw:-.45},{x:.78,z:3.35,yaw:.45},{x:0,z:3.52,yaw:0}],dung:[{x:-1.25,z:2.95,yaw:-.35},{x:1.25,z:2.95,yaw:.35}],vao:{x:-2.0,z:2.9},ra:{x:-2.0,z:2.9},camRong:{x:0,y:1.34,z:-1.45,f:1240,hor:960},tuongTac:{may_cafe:{x:.45,z:3.65},tu_lanh:{x:1.7,z:3.65}}},
 vp_le_tan:{macDinh:'le_tan',dung:[{x:0,z:3.55,yaw:0},{x:-.95,z:2.85,yaw:-.35},{x:.95,z:2.85,yaw:.35}],vao:{x:-2.1,z:2.85},ra:{x:2.1,z:2.85},tuongTac:{quay:{x:0,z:3.55}}},
 vp_thang_may:{macDinh:'hanh_lang',dung:[{x:-.68,z:2.95,yaw:-.2},{x:.68,z:2.95,yaw:.2},{x:0,z:3.15,yaw:0}],vao:{x:-2.0,z:2.95},ra:{x:2.0,z:2.95},tuongTac:{thang_may:{x:-.95,z:4.1}}},
 ngoai_cong_ty:{macDinh:'ngoai_troi',dung:[{x:-.72,z:2.85,yaw:-.22},{x:.72,z:2.85,yaw:.22},{x:0,z:3.05,yaw:0}],vao:{x:-2.2,z:2.85},ra:{x:2.2,z:2.85},tuongTac:{cong:{x:0,z:4.6}}},
 via_he_cty:{macDinh:'ngoai_troi',dung:[{x:-.75,z:2.85,yaw:-.25},{x:.75,z:2.85,yaw:.25},{x:0,z:3.05,yaw:0}],vao:{x:-2.2,z:2.85},ra:{x:2.2,z:2.85}},
 duong_canh_cty:{macDinh:'ngoai_troi',dung:[{x:-.78,z:2.85,yaw:-.25},{x:.78,z:2.85,yaw:.25},{x:0,z:3.05,yaw:0}],vao:{x:-2.2,z:2.85},ra:{x:2.2,z:2.85}},
 quan_tra_da:{macDinh:'quan_nuoc',ngoi:[{x:-.78,z:3.25,yaw:-.52},{x:.78,z:3.25,yaw:.52},{x:0,z:3.48,yaw:0}],dung:[{x:-1.35,z:2.85,yaw:-.4},{x:1.35,z:2.85,yaw:.4}],vao:{x:-2.1,z:2.85},ra:{x:2.1,z:2.85},camRong:{x:0,y:1.30,z:-1.65,f:1220,hor:985},tuongTac:{ban:{x:0,z:2.75},quay:{x:0,z:3.85}}},
 quan_pho:{macDinh:'an_uong',ngoi:[{x:-.82,z:3.18,yaw:-.45},{x:.82,z:3.18,yaw:.45},{x:0,z:3.38,yaw:0}],dung:[{x:-1.32,z:2.78,yaw:-.35},{x:1.32,z:2.78,yaw:.35}],vao:{x:-2.0,z:2.78},ra:{x:-2.0,z:2.78},camRong:{x:0,y:1.36,z:-1.45,f:1240,hor:955},tuongTac:{ban:{x:0,z:2.85},quay:{x:-.65,z:3.95}}},
 quan_an:{macDinh:'an_uong',ngoi:[{x:-.82,z:3.18,yaw:-.45},{x:.82,z:3.18,yaw:.45},{x:0,z:3.38,yaw:0}],dung:[{x:-1.32,z:2.78,yaw:-.35},{x:1.32,z:2.78,yaw:.35}],vao:{x:-2.0,z:2.78},ra:{x:-2.0,z:2.78},camRong:{x:0,y:1.36,z:-1.45,f:1240,hor:955},tuongTac:{ban:{x:0,z:2.85}}},
 quan_ca_phe:{macDinh:'quan_nuoc',ngoi:[{x:-.78,z:3.18,yaw:-.45},{x:.78,z:3.18,yaw:.45},{x:0,z:3.38,yaw:0}],dung:[{x:-1.3,z:2.8,yaw:-.35},{x:1.3,z:2.8,yaw:.35}],vao:{x:-2.0,z:2.8},ra:{x:-2.0,z:2.8},camRong:{x:0,y:1.36,z:-1.45,f:1240,hor:955},tuongTac:{quay:{x:-.6,z:3.95}}},
 don_canh_sat:{macDinh:'cong_vu',dung:[{x:-.75,z:2.88,yaw:-.25},{x:.75,z:2.88,yaw:.25},{x:0,z:3.25,yaw:0}],vao:{x:-2.0,z:2.88},ra:{x:-2.0,z:2.88},tuongTac:{quay:{x:0,z:3.75}}},
 tiep_dan_cong_an:{macDinh:'cong_vu',dung:[{x:0,z:3.45,yaw:0},{x:-.85,z:2.82,yaw:-.32},{x:.85,z:2.82,yaw:.32}],vao:{x:-2.0,z:2.82},ra:{x:-2.0,z:2.82},tuongTac:{quay:{x:0,z:3.65}}},
 ben_xe:{macDinh:'ngoai_troi',dung:[{x:-.75,z:2.85,yaw:-.2},{x:.75,z:2.85,yaw:.2},{x:0,z:3.0,yaw:0}],vao:{x:-2.2,z:2.85},ra:{x:2.2,z:2.85}},
 cong_vien:{macDinh:'ngoai_troi',dung:[{x:-.78,z:2.85,yaw:-.25},{x:.78,z:2.85,yaw:.25},{x:0,z:3.0,yaw:0}],vao:{x:-2.2,z:2.85},ra:{x:2.2,z:2.85}},
 cong_lang:{macDinh:'ngoai_troi',dung:[{x:-.75,z:2.85,yaw:-.22},{x:.75,z:2.85,yaw:.22},{x:0,z:3.05,yaw:0}],vao:{x:-2.2,z:2.85},ra:{x:2.2,z:2.85}},
 duong_lang:{macDinh:'ngoai_troi',dung:[{x:-.75,z:2.85,yaw:-.22},{x:.75,z:2.85,yaw:.22},{x:0,z:3.05,yaw:0}],vao:{x:-2.2,z:2.85},ra:{x:2.2,z:2.85}},
 san_nha_que:{macDinh:'ngoai_troi',dung:[{x:-.72,z:2.85,yaw:-.22},{x:.72,z:2.85,yaw:.22},{x:0,z:3.05,yaw:0}],vao:{x:-2.1,z:2.85},ra:{x:2.1,z:2.85}},
 nha_que_trong:{macDinh:'an_uong',dung:[{x:-.75,z:2.9,yaw:-.25},{x:.75,z:2.9,yaw:.25},{x:0,z:3.05,yaw:0}],vao:{x:-1.9,z:2.9},ra:{x:-1.9,z:2.9}}
};

// Phân loại thế giới & nhóm mặc định cho các cảnh có sẵn
const PHAN_LOAI_MAC_DINH={
 vp_lam_viec:['meocam_company','office'],vp_sep:['meocam_company','office'],vp_hop:['meocam_company','office'],
 vp_pantry:['meocam_company','office'],vp_le_tan:['meocam_company','office'],vp_thang_may:['meocam_company','office'],
 san_thuong_cty:['meocam_company','office'],ham_xe_cty:['meocam_company','office'],van_phong:['meocam_company','office'],
 ngoai_cong_ty:['meocam_company','neighborhood'],via_he_cty:['meocam_company','neighborhood'],duong_canh_cty:['meocam_company','neighborhood'],
 quan_tra_da:['meocam_company','neighborhood'],quan_pho:['meocam_company','neighborhood'],quan_ca_phe:['meocam_company','neighborhood'],
 cua_hang:['meocam_company','neighborhood'],ben_xe:['meocam_company','public'],
 don_canh_sat:['meocam_company','public'],tiep_dan_cong_an:['meocam_company','public'],cong_vien:['meocam_company','public'],khu_pho:['meocam_company','neighborhood'],
 cong_lang:['countryside_world','village'],duong_lang:['countryside_world','village'],san_nha_que:['countryside_world','village'],
 nha_que_trong:['countryside_world','village'],canh_dong:['countryside_world','village'],cho_que:['countryside_world','village'],nong_trai:['countryside_world','village']
};

// Gợi ý nhân vật phù hợp từng địa điểm (chỉ là metadata tham khảo, KHÔNG tự động spawn ngoài kịch bản)
const GOI_Y_VAI={
 quan_tra_da:['ba_tra_da','chu_xe_om'],
 via_he_cty:['co_ban_xoi','co_ban_banh_mi','chu_xe_om'],
 duong_canh_cty:['chu_xe_om','chu_csgt','shipper_cty'],
 quan_pho:['chu_ban_pho','chu_quan'],
 quan_an:['chu_quan','nam_lam'],
 cua_hang:['co_tap_hoa'],
 don_canh_sat:['anh_cong_an','chu_csgt'],
 tiep_dan_cong_an:['anh_cong_an'],
 khu_pho:['bac_to_truong','co_hang_xom','chu_hang_xom','co_ban_xoi'],
 cho_que:['chi_ban_hoa_qua','co_ban_xoi','co_hang_xom'],
 cong_lang:['bac_to_truong','ong','ba'],
 ngoai_cong_ty:['bao_ve_cty','shipper_cty','chu_xe_om']
};

function dangKyDiaDiem(id,meta={}){
 if(!id)return null;
 const da=DIA_DIEM[id];
 if(da&&!meta.capNhat&&!meta.tu&&da.nguon!==meta.nguon)DIA_DIEM_LOI.push(`Trùng mã địa điểm "${id}" (${da.ten} / ${meta.ten||id})`);
 const D=KHO[id]||{};
 const pl=PHAN_LOAI_MAC_DINH[id]||(D.kenh==='cotich'?['fairy_tale_world','fairy_tale']:D.tu?['everyday_world','custom']:['everyday_world',D.ngoaiTroi?'neighborhood':'residential']);
 const rec={
  id,
  ten:meta.ten||D.ten||id,
  theGioi:meta.theGioi||pl[0],
  nhom:meta.nhom||pl[1],
  ngoaiTroi:meta.ngoaiTroi!==undefined?!!meta.ngoaiTroi:!!D.ngoaiTroi,
  buoi:meta.buoi||D.buoi||(D.ngoaiTroi?['sang','chieu','dem']:['nhaSang','nha']),
  goi:[...new Set([...(meta.goi||[]),...(D.goi||[])].map(boChu_).filter(Boolean))],
  sanKhau:meta.sanKhau||D.sanKhau||SAN_KHAU_MAC_DINH[id]||null,
  goiYVai:meta.goiYVai||GOI_Y_VAI[id]||[],
  nguon:meta.nguon||(D.tu?'tu':D.khuon?'khuon':'kho'),
  tu:!!(meta.tu||D.tu)
 };
 DIA_DIEM[id]=rec;
 if(D&&rec.sanKhau&&!D.sanKhau)D.sanKhau=rec.sanKhau;
 return rec;
}

function ketNoiDiaDiem(a,b,loai='cua',haiChieu=true){
 if(!a||!b||a===b)return;
 const them=(u,v)=>{const L=KET_NOI[u]||(KET_NOI[u]=[]);if(!L.some(x=>x.den===v))L.push({den:v,loai});};
 them(a,b);
 if(haiChieu)them(b,a);
}

// Tìm kết nối vật lý giữa 2 địa điểm (trực tiếp 1 bước hoặc qua 1 điểm trung gian như sảnh/vỉa hè)
function timKetNoi(a,b){
 if(!a||!b||a===b)return null;
 const L=KET_NOI[a]||[];
 const trucTiep=L.find(x=>x.den===b);
 if(trucTiep)return{buoc:1,loai:trucTiep.loai,qua:null};
 for(const x of L){
  const L2=KET_NOI[x.den]||[];
  const tiep=L2.find(y=>y.den===b);
  if(tiep)return{buoc:2,loai:tiep.loai,qua:x.den};
 }
 return null;
}

function timTheGioi(s){
 s=boChu_(s);if(!s)return null;
 if(THE_GIOI[s])return s;
 for(const[id,w]of Object.entries(THE_GIOI))if(w.goi.some(g=>s===g||s.includes(g)))return id;
 return null;
}

// Đồng bộ toàn bộ KHO vào DIA_DIEM và khởi tạo đồ thị kết nối chuẩn
function dongBoDiaDiem(){
 for(const[id,D]of Object.entries(KHO)){
  if(!DIA_DIEM[id]||D.tu)dangKyDiaDiem(id,{capNhat:1});
 }
 for(const id of Object.keys(DIA_DIEM))if(!KHO[id])delete DIA_DIEM[id];
}

// Đồ thị kết nối Thế giới Công ty Méo Cam & khu vực lân cận
[
 ['vp_lam_viec','vp_sep','cua'],
 ['vp_lam_viec','vp_hop','cua'],
 ['vp_lam_viec','vp_pantry','cua'],
 ['vp_lam_viec','vp_le_tan','hanh_lang'],
 ['vp_lam_viec','vp_thang_may','hanh_lang'],
 ['vp_sep','vp_hop','hanh_lang'],
 ['vp_le_tan','vp_thang_may','hanh_lang'],
 ['vp_thang_may','san_thuong_cty','thang_may'],
 ['vp_thang_may','ham_xe_cty','thang_may'],
 ['vp_le_tan','ngoai_cong_ty','cong'],
 ['ham_xe_cty','ngoai_cong_ty','duong'],
 ['ngoai_cong_ty','via_he_cty','duong'],
 ['ngoai_cong_ty','duong_canh_cty','duong'],
 ['via_he_cty','quan_tra_da','duong'],
 ['via_he_cty','quan_pho','cua'],
 ['via_he_cty','quan_ca_phe','cua'],
 ['via_he_cty','cua_hang','cua'],
 ['via_he_cty','ben_xe','duong'],
 ['via_he_cty','duong_canh_cty','duong'],
 ['duong_canh_cty','don_canh_sat','duong'],
 ['duong_canh_cty','cong_vien','duong'],
 ['duong_canh_cty','khu_pho','duong'],
 ['don_canh_sat','tiep_dan_cong_an','cua'],
 // Làng quê
 ['cong_lang','duong_lang','duong'],
 ['duong_lang','san_nha_que','cong'],
 ['duong_lang','canh_dong','duong'],
 ['duong_lang','cho_que','duong'],
 ['san_nha_que','nha_que_trong','cua'],
 // Đời thường
 ['phong_tro','khu_pho','cua'],
 ['khu_pho','quan_mi','cua'],
 ['khu_pho','pho_dem','duong'],
 ['khu_pho','cua_hang','cua']
].forEach(([a,b,loai])=>ketNoiDiaDiem(a,b,loai,true));

dongBoDiaDiem();

// MÁY TRẠNG THÁI ĐỐI TƯỢNG MÔI TRƯỜNG & DẪN ĐƯỜNG TRÁNH VẬT CẢN (Workstream D2 & D3)
const DOI_TUONG_TRANG_THAI={
 door:{states:['closed','opening','open','closing','locked'],default:'closed',sfx:{opening:'tu',closing:'tu',open:'tu',locked:'tach'}},
 chair:{states:['pushed_in','pulled_out','occupied','rotating'],default:'pushed_in',sfx:{pulled_out:'vut_nhe',pushed_in:'vut_nhe'}},
 printer:{states:['idle','printing','jammed','finished'],default:'idle',sfx:{printing:'may_in',jammed:'dau',finished:'ting'}},
 monitor:{states:['idle','active','warning','presentation'],default:'idle',sfx:{active:'tach',warning:'dau',presentation:'ting'}},
 elevator:{states:['idle','called','opening','closing','moving'],default:'idle',sfx:{called:'tach',opening:'ting',closing:'tu',moving:'vut_nhe'}},
 coffee_machine:{states:['idle','brewing','ready'],default:'idle',sfx:{brewing:'nuoc',ready:'ting'}},
 desk_item:{states:['placed','picked_up','moved','knocked_over'],default:'placed',sfx:{placed:'bup',knocked_over:'dau'}}
};

const DOI_TUONG_MAC_DINH_NOI={
 vp_lam_viec:{door:'closed',printer:'idle',monitor:'active',chair:'pushed_in'},
 vp_sep:{door:'closed',monitor:'active',chair:'occupied',desk_item:'placed'},
 vp_hop:{door:'closed',monitor:'presentation',chair:'pushed_in'},
 vp_pantry:{door:'open',coffee_machine:'idle',chair:'pushed_in'},
 vp_thang_may:{elevator:'idle',door:'closed'},
 vp_le_tan:{door:'open',monitor:'active'}
};

function taoTrangThaiMoiTruong(locationId){
 const base=DOI_TUONG_MAC_DINH_NOI[locationId]||{door:'closed'};
 const objs={};
 for(const[k,st]of Object.entries(base))objs[k]={type:k,state:st,history:[{t:0,state:st}]};
 return{locationId,objects:objs};
}

function chuyenTrangThaiDoiTuong(envState,objName,nextState,t=0){
 const spec=DOI_TUONG_TRANG_THAI[objName];
 if(!spec)return{ok:false,error:`Không có định nghĩa đối tượng môi trường "${objName}"`};
 if(!spec.states.includes(nextState))return{ok:false,error:`Trạng thái "${nextState}" không hợp lệ cho "${objName}"`};
 if(!envState.objects[objName])envState.objects[objName]={type:objName,state:spec.default,history:[]};
 const obj=envState.objects[objName];
 if(objName==='door'&&obj.state==='locked'&&(nextState==='opening'||nextState==='open')){
  return{ok:false,prev:obj.state,next:nextState,sfx:'tach',error:'Cửa đang khóa, không thể mở trực tiếp'};
 }
 const prev=obj.state;
 obj.state=nextState;
 obj.history.push({t,prev,state:nextState});
 return{ok:true,prev,next:nextState,sfx:(spec.sfx&&spec.sfx[nextState])||null};
}

// Tìm đường đi deterministic tránh vật cản AABB và nhân vật khác (Workstream D3 + P0.3)
function timDuongDi(from,to,obstacles=[],otherActors=[],margin=.34){
 const p0={x:from.x||0,z:from.z||3},p1={x:to.x||0,z:to.z||3};
 const dist0=Math.hypot(p1.x-p0.x,p1.z-p0.z);
 if(dist0<.08)return{waypoints:[p0,p1],distance:dist0,detoured:false,reachable:true};
 const blocked=(x,z)=>{
  for(const[a,b]of obstacles||[]){
   if(b[1]<=.12||a[1]>=1.6)continue;
   if(x>=a[0]-margin&&x<=b[0]+margin&&z>=a[2]-margin&&z<=b[2]+margin)return true;
  }
  for(const o of otherActors||[]){
   if(Math.hypot(x-(o.x||0),z-(o.z||0))<.62)return true;
  }
  return false;
 };
 if(blocked(p0.x,p0.z)||blocked(p1.x,p1.z)){
  return{waypoints:[p0],distance:0,detoured:false,reachable:false,reason:'start_or_goal_inside_obstacle'};
 }
 const segClear=(a,b)=>{
  const steps=Math.max(4,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.18));
  for(let i=1;i<steps;i++){
   const u=i/steps;
   if(blocked(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u))return false;
  }
  return true;
 };
 if(segClear(p0,p1))return{waypoints:[p0,p1],distance:dist0,detoured:false,reachable:true};
 const midX=(p0.x+p1.x)/2,midZ=(p0.z+p1.z)/2;
 const candidates=[];
 for(const dz of[-.55,.55,-.95,.95,-1.35,1.35,-1.75,1.75]){
  for(const dx of[0,-.45,.45,-.9,.9]){
   const wp={x:midX+dx,z:midZ+dz};
   if(!blocked(wp.x,wp.z)&&segClear(p0,wp)&&segClear(wp,p1)){
    const d=Math.hypot(wp.x-p0.x,wp.z-p0.z)+Math.hypot(p1.x-wp.x,p1.z-wp.z);
    candidates.push({wp,d});
   }
  }
 }
 if(candidates.length){
  candidates.sort((a,b)=>a.d-b.d);
  return{waypoints:[p0,candidates[0].wp,p1],distance:candidates[0].d,detoured:true,reachable:true};
 }
 // Thử đường vòng 4 điểm song song trục X/Z để tránh bàn/tủ rộng
 const boxCands=[];
 for(const dz of[-.85,.85,-1.25,1.25,-1.65,1.65]){
  const w1={x:p0.x,z:p0.z+dz},w2={x:p1.x,z:p1.z+dz};
  if(!blocked(w1.x,w1.z)&&!blocked(w2.x,w2.z)&&segClear(p0,w1)&&segClear(w1,w2)&&segClear(w2,p1)){
   const d=Math.hypot(w1.x-p0.x,w1.z-p0.z)+Math.hypot(w2.x-w1.x,w2.z-w1.z)+Math.hypot(p1.x-w2.x,p1.z-w2.z);
   boxCands.push({pts:[p0,w1,w2,p1],d});
  }
 }
 if(boxCands.length){
  boxCands.sort((a,b)=>a.d-b.d);
  return{waypoints:boxCands[0].pts,distance:boxCands[0].d,detoured:true,reachable:true};
 }
 return{waypoints:[p0],distance:0,detoured:false,reachable:false,reason:'no_clear_path_around_obstacles'};
}
