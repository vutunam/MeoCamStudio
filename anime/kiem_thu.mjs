// Bộ kiểm thử tự động cho toàn bộ engine (World, Location Resolution, Blocking, Continuity, Camera, VFX, Backward Compatibility & Determinism)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname);
const html = fs.readFileSync(path.join(ROOT, 'phim.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);

function makeCtx() {
  const mkG = () => ({
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, setTransform() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {},
    rect() {}, roundRect() {}, quadraticCurveTo() {}, clip() {}, fill() {}, stroke() {},
    fillRect() {}, strokeRect() {}, clearRect() {}, drawImage() {},
    fillText() {}, strokeText() {}, measureText: s => ({ width: String(s || '').length * 24 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    getImageData: () => ({ data: new Uint8ClampedArray(16) }),
    putImageData() {},
    canvas: { width: 1080, height: 1920 }
  });
  const mkCanvas = (w = 1080, h = 1920) => ({ width: w, height: h, getContext: () => mkG(), toDataURL: () => 'data:image/jpeg;base64,' });
  const ctx = {
    console, Math, Date, JSON, Object, Array, Set, Map, RegExp, Error, Number, String, Boolean, Float32Array, Uint8ClampedArray, Int32Array,
    performance: { now: () => 0 },
    document: { createElement: () => mkCanvas(), fonts: { load: async () => [] } },
    window: {}
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of scripts) {
    const code = fs.readFileSync(path.join(ROOT, f), 'utf8');
    vm.runInContext(code, ctx, { filename: f });
  }
  return vm.runInContext('({KHO, NOI_, VAI, VAT, CUCHI, CU_KHAC, MU_, NGHE, THE_GIOI, DIA_DIEM, DIA_DIEM_LOI, KET_NOI, BIA_CFG, BIA_BO_CUC, BIA_TYPO_STYLES, SAFE_916, RENDER_PROFILES, datCauHinhRender, layCauHinhRender, bienDichIR, kiemDinhKB, chuanHoaKichBanChoDaoDien, ANIM_LAYERS, phaHanhDong, kiemTraTamVoi, taoQuanLyVat, vatChuyenDong, DOI_TUONG_TRANG_THAI, taoTrangThaiMoiTruong, chuyenTrangThaiDoiTuong, timDuongDi, chonGocMayDaoDien, kiemTraAnToan916, kiemTraAnToanToanPhim916, diChuyen, timNoi, timVai, ghepVai, moCanh, docKB, dungKB, mayQuay, tachChongDe, dien_, tuThe, scaleCua, vePhuDeKaraoke, phanTichBia, rutGonTieuDe, chamDiemUngVien, taoBiaDaoDien, biaKB, getBiaInfo:()=>window.BIA_INFO, stubRender:()=>{layCanh=()=>({b:"nhaSang",P:{}});veCanh=()=>{};}})', ctx);
}

const ctx = makeCtx();
const passed = [];
const check = (name, fn) => { fn(); passed.push(name); };

// 1. World & Location Registry
check('World registry & no duplicate IDs', () => {
  assert.equal(ctx.DIA_DIEM_LOI.length, 0, `Duplicate IDs: ${ctx.DIA_DIEM_LOI.join('; ')}`);
  assert.ok(ctx.THE_GIOI.meocam_company && ctx.THE_GIOI.countryside_world && ctx.THE_GIOI.everyday_world && ctx.THE_GIOI.fairy_tale_world);
  for (const id of ['vp_lam_viec', 'ngoai_cong_ty', 'via_he_cty', 'duong_canh_cty', 'quan_tra_da', 'quan_pho', 'don_canh_sat', 'tiep_dan_cong_an', 'cong_lang', 'duong_lang']) {
    assert.ok(ctx.KHO[id], `Thiếu KHO.${id}`);
    assert.ok(ctx.DIA_DIEM[id], `Thiếu DIA_DIEM.${id}`);
  }
});

// 2. Location Resolution priority & no wrong fallback
check('Location resolution priority & clean fallback', () => {
  assert.equal(ctx.timNoi('vp_lam_viec').id, 'vp_lam_viec');
  assert.equal(ctx.timNoi('đồn công an').id, 'don_canh_sat');
  assert.equal(ctx.timNoi('quầy tiếp dân công an').id, 'tiep_dan_cong_an');
  assert.equal(ctx.timNoi('ngân hàng').id, 'ngan_hang');
  assert.equal(ctx.timNoi('bệnh viện').id, 'benh_vien');
  assert.equal(ctx.timNoi('quán phở').id, 'quan_pho');
  assert.equal(ctx.timNoi('cổng làng', { theGioi: 'countryside_world' }).id, 'cong_lang');
  assert.equal(ctx.timNoi('trạm vũ trụ sao hỏa'), null, 'Địa điểm không tồn tại phải trả null thay vì map bừa');
  assert.throws(() => ctx.moCanh('khong_ton_tai_xyz'), /Không tìm thấy định nghĩa bối cảnh/);
});

// 3. Backward compatibility với 4 script mẫu cũ
for (const f of ['co_tich.txt', 'mot_nguoi_ke.txt', 'nhieu_vai.txt', 'truyen_thuong.txt']) {
  check(`Backward compatibility: ${f}`, () => {
    const raw = fs.readFileSync(path.join(ROOT, 'mau', f), 'utf8');
    const kb = ctx.docKB(raw, { kieu: f === 'co_tich.txt' ? 'cotich' : '' });
    assert.ok(kb.canh.length > 0 && kb.loi.length > 0);
    const dai = kb.loi.map(l => Math.max(0.8, l.loi.split(/\s+/).length / 4.2));
    const tl = ctx.dungKB(kb, dai);
    assert.ok(tl.shots.length > 0 && tl.T > 1);
  });
}

// 4. Test A - Office Comedy
check('Test A: Office comedy', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'mau', 'test_a_office.md'), 'utf8');
  const kb = ctx.docKB(raw);
  assert.deepEqual([...kb.canh.map(c => c.id)], ['ngoai_cong_ty', 'vp_lam_viec', 'vp_sep', 'vp_hop']);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  assert.ok(tl.shots.some(s => s.k === 'hook'));
  assert.ok(tl.shots.some(s => s.k === 'dolly_vao'));
  assert.ok(tl.shots.some(s => s.nhanNoi));
});

// 5. Test B - Office to Neighborhood (continuity + connected locations + restaurant blocking)
check('Test B: Office to neighborhood continuity & blocking', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'mau', 'test_b_neighborhood.md'), 'utf8');
  const kb = ctx.docKB(raw);
  assert.deepEqual([...kb.canh.map(c => c.id)], ['vp_lam_viec', 'ngoai_cong_ty', 'via_he_cty', 'quan_tra_da', 'quan_pho']);
  assert.ok(kb.canh[1].ketNoi, 'vp_lam_viec -> ngoai_cong_ty phải nhận kết nối vật lý');
  assert.ok(kb.canh[2].ketNoi, 'ngoai_cong_ty -> via_he_cty phải nhận kết nối vật lý');
  assert.ok(kb.canh[3].ketNoi, 'via_he_cty -> quan_tra_da phải nhận kết nối vật lý');
  assert.ok(kb.canh[4].ketNoi, 'quan_tra_da -> quan_pho phải nhận kết nối vật lý');
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  // Kiểm tra continuity đồ cầm tay (tap_ho_so giữ sang ngoai_cong_ty)
  const pOut = tl.canh[1].P['Hùng IT'];
  assert.ok(pOut.vat.some(v => v[1] === 'tap_ho_so'), 'Hùng IT phải giữ tập hồ sơ khi bước ra ngoài công ty');
  // Kiểm tra blocking quán phở (ngồi ăn)
  const pPho = tl.canh[4].P['Hùng IT'];
  assert.ok(pPho.ev.some(e => e.cu.includes('gọi món')) && pPho.ev.some(e => e.cu.includes('trả tiền')));
});

// 6. Test C - Public Location Comedy
check('Test C: Public location comedy', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'mau', 'test_c_public.md'), 'utf8');
  const kb = ctx.docKB(raw);
  assert.deepEqual([...kb.canh.map(c => c.id)], ['ngoai_cong_ty', 'duong_canh_cty', 'don_canh_sat', 'tiep_dan_cong_an']);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  assert.ok(tl.shots.some(s => s.k === 'the'));
  assert.ok(tl.shots.some(s => s.k === 'qua_vai'));
  assert.ok(tl.shots.some(s => s.tuKhoa));
});

// 7. Test D - Village Story
check('Test D: Village story', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'mau', 'test_d_village.md'), 'utf8');
  const kb = ctx.docKB(raw);
  assert.equal(kb.theGioi, 'countryside_world');
  assert.deepEqual([...kb.canh.map(c => c.id)], ['cong_lang', 'duong_lang', 'san_nha_que', 'nha_que_trong']);
  assert.equal(kb.canh[1].b, 'chieu', 'Phải giữ nguyên buổi chiều khi đi từ cổng làng sang đường làng');
  assert.equal(kb.canh[3].b, 'nha', 'Chuyển sang đêm phải cập nhật buổi đúng');
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  assert.ok(tl.shots.some(s => s.k === 'pan'));
});

// 8. Test E - Custom VẼ CẢNH:
check('Test E: Custom location via Markdown VẼ CẢNH:', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'mau', 'test_e_custom.md'), 'utf8');
  const kb = ctx.docKB(raw);
  assert.equal(kb.canh.length, 1);
  assert.ok(kb.canh[0].id.startsWith('tu_'));
  assert.ok(ctx.DIA_DIEM[kb.canh[0].id], 'Cảnh tự vẽ phải được đồng bộ vào DIA_DIEM');
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  assert.ok(tl.shots.length > 0);
});

// 9. Determinism check (quan trọng cho chunk render song song trên GitHub Actions)
check('Chunk render determinism (timeline + camera)', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'mau', 'test_b_neighborhood.md'), 'utf8');
  const runOnce = () => {
    const kb = ctx.docKB(raw);
    const dai = kb.loi.map(() => 2.15);
    const tl = ctx.dungKB(kb, dai);
    const cams = tl.shots.map(s => {
      const c = tl.canh[s.ci], D = ctx.KHO[c.id];
      const P = Object.values(c.P).filter(p => p.cho);
      return ctx.mayQuay(s, c, D, P, (s.t0 + s.t1) / 2);
    });
    return JSON.stringify({ T: tl.T, shots: tl.shots.length, cams });
  };
  assert.equal(runOnce(), runOnce());
});

// 10. Everyday Supporting Cast & Profession Props/Actions
check('Everyday supporting cast, distinct visuals, props & tea stall vendor', () => {
  const ids = ['co_ban_xoi', 'ba_tra_da', 'chi_ban_hoa_qua', 'chu_xe_om', 'co_ban_banh_mi', 'chu_ban_pho', 'co_tap_hoa', 'anh_cong_an', 'chu_csgt', 'bac_to_truong'];
  const sigs = new Set();
  for (const id of ids) {
    const v = ctx.VAI[id];
    assert.ok(v && v.loaiVai === 'phu_quen', `Thiếu vai phụ quen mặt ${id}`);
    // Đảm bảo mỗi nhân vật có ngoại hình khác biệt (không phải bản sao chỉ đổi màu áo)
    const sig = JSON.stringify([v.toc, v.toc_, v.sc, v.bung || 0, v.non || 0, v.mu && v.mu.id, v.mat && v.mat.gia, v.mat && v.mat.kinh, v.mat && v.mat.mep]);
    sigs.add(sig);
  }
  assert.equal(sigs.size, ids.length, 'Các nhân vật đời thường phải có tạo hình phân biệt rõ ràng');
  assert.equal(ctx.KHO.quan_tra_da.thu[0], 'ba_tra_da', 'Quán trà đá phải dùng bà bán trà đá làm nhân vật mặc định');
  assert.ok(ctx.DIA_DIEM.quan_tra_da.goiYVai.includes('ba_tra_da'));
  for (const p of ['xung_xoi', 'goi_xoi', 'am_tra', 'phich_nuoc', 'khay_tra', 'can_dia', 've_so']) assert.ok(ctx.VAT[p], `Thiếu đạo cụ ${p}`);
  for (const c of ['rót trà', 'gói hàng', 'cân hàng', 'lau cốc', 'mời khách']) assert.ok(ctx.CUCHI[c], `Thiếu cử chỉ ${c}`);
  // Kịch bản dùng cô bán xôi + bà bán trà đá qua 2 lần parse giữ nguyên ID và giọng
  const s1 = `TÊN: Sáng mua xôi uống trà đá\nCẢNH: vỉa hè cạnh công ty, sáng | Cô Bảy Bán Xôi (cầm xửng xôi, gói hàng), Hùng IT\nCô Bảy Bán Xôi (cười): Xôi xéo nóng hổi đây cháu ơi!\nCẢNH: quán trà đá | Bà Tám Trà Đá (cầm ấm trà, rót trà), Hùng IT\nBà Tám Trà Đá (cười): Ngồi xuống uống cốc trà đá mát ruột nào cháu!`;
  const kb1 = ctx.docKB(s1), kb2 = ctx.docKB(s1);
  assert.equal(kb1.vai['Cô Bảy Bán Xôi'], 'co_ban_xoi');
  assert.equal(kb1.vai['Bà Tám Trà Đá'], 'ba_tra_da');
  assert.equal(kb1.vai['Cô Bảy Bán Xôi'], kb2.vai['Cô Bảy Bán Xôi']);
  assert.equal(kb1.vai['Bà Tám Trà Đá'], kb2.vai['Bà Tám Trà Đá']);
  const tl = ctx.dungKB(kb1, kb1.loi.map(() => 2.0));
  assert.ok(tl.shots.length > 0);
});

// 11. Visual Storytelling (Hook styles, Intro styles + anti-repeat, Physical Impact, Transitions)
check('Visual storytelling: hooks, intro styles, impact VFX & transitions', () => {
  const s = `TÊN: Test hiệu ứng hình ảnh
PHONG CÁCH: hài văn phòng
VAI: Méo Cam = meo_cam; Hùng IT = hung_it; Bà Tám Trà Đá = ba_tra_da
CẢNH: khu làm việc, sáng | Méo Cam, Hùng IT
HOOK (sự cố): CẨN THẬN TRÊN ĐẦU! | XẤP HỒ SƠ RƠI NGAY LẬP TỨC
GIỚI THIỆU (graffiti): Méo Cam | Chủ kênh
GIỚI THIỆU (manga): Hùng IT | Dev công ty
GIỚI THIỆU: Méo Cam | Không được lặp lại
Hùng IT (sốc): Ủa cái gì rơi trúng đầu vậy?!
HIỆU ỨNG: va chạm
TỪ KHÓA: BỤP!
CHUYỂN: zoom
CẢNH: quán trà đá | Bà Tám Trà Đá, Hùng IT
GIỚI THIỆU (điện ảnh): Bà Tám Trà Đá | Chủ quán
BONG BÓNG (Bà Tám Trà Đá): Uống ngụm trà cho hoàn hồn cháu ơi!
TỪ KHÓA: HẢ?!
CHUYỂN: mực
CẢNH: ngoài công ty | Méo Cam
TWIST: HÓA RA LÀ HỢP ĐỒNG TĂNG LƯƠNG!
ĐẾM NGƯỢC: MỞ RA NGAY
KẾT: Quá bất ngờ!`;
  const kb = ctx.docKB(s);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  const hookShot = tl.shots.find(x => x.k === 'hook');
  assert.equal(hookShot.kieuHook, 'su_co');
  const intros = tl.shots.filter(x => x.gioiThieu);
  assert.equal(intros.length, 3, 'Méo Cam không bị giới thiệu lặp lại lần 2');
  assert.deepEqual([...intros.map(x => x.kieuGT)], ['graffiti', 'manga', 'dien_anh']);
  assert.ok(tl.shots.some(x => x.fx === 'va_cham' && x.rung >= 1.4));
  assert.equal(tl.canh[1].chuyen, 'zoom');
  assert.equal(tl.canh[2].chuyen, 'muc');
});

// 12. System-wide integrity & conflict/overlap audit
check('Cross-system integrity & zero broken references', () => {
  for (const k of Object.keys(ctx.NOI_)) assert.ok(ctx.KHO[k], `NOI_ orphan: ${k}`);
  for (const [a, L] of Object.entries(ctx.KET_NOI)) {
    assert.ok(ctx.KHO[a], `KET_NOI broken source: ${a}`);
    for (const x of L) assert.ok(ctx.KHO[x.den], `KET_NOI broken target: ${x.den}`);
  }
  for (const [id, d] of Object.entries(ctx.DIA_DIEM)) {
    for (const v of d.goiYVai || []) assert.ok(ctx.VAI[v], `goiYVai broken: ${id}->${v}`);
  }
  for (const [id, v] of Object.entries(ctx.VAI)) {
    for (const p of v.doVat || []) assert.ok(ctx.VAT[p], `doVat broken: ${id}->${p}`);
    if (v.mu) assert.ok(ctx.MU_[v.mu.id], `mu broken: ${id}->${v.mu.id}`);
  }
  for (const k of Object.keys(ctx.CU_KHAC)) assert.ok(ctx.CUCHI[k], `CU_KHAC orphan: ${k}`);
  // Kiểm tra vai chính / phụ quen mặt không bị NGHE đè mất danh tính
  const vaiConflicts = [];
  for (const [id, v] of Object.entries(ctx.VAI)) {
    if (!v.loaiVai) continue;
    for (const g of [v.ten, ...(v.goi || [])]) {
      const r = ctx.ghepVai(g, g);
      if (r.id !== id) vaiConflicts.push(`${id}:"${g}"->${r.id}`);
    }
  }
  assert.equal(vaiConflicts.length, 0, `VAI vs NGHE conflicts: ${vaiConflicts.join(', ')}`);
});

// 13. Karaoke subtitle check (cụm ngắn không nền, chạy chữ vàng từng từ)
check('Karaoke subtitles: short chunks & per-word yellow sweep timing', () => {
  const s = `TÊN: Test karaoke\nCẢNH: khu làm việc | Hùng IT\nHùng IT (cười): Hôm nay mình đi làm sớm tận năm phút nhưng vẫn bị sếp gọi lên phòng họp!`;
  const kb = ctx.docKB(s);
  const tl = ctx.dungKB(kb, [3.2]);
  assert.ok(tl.phude.length >= 4, 'Câu dài phải tách thành nhiều cụm ngắn thay vì hiện cả câu');
  for (const p of tl.phude) {
    assert.ok(p.tu && p.tu.length >= 1 && p.tu.length <= 4, `Mỗi cụm karaoke chỉ 1-4 từ, nhận ${p.tu?.length}`);
    for (let i = 0; i < p.tu.length; i++) {
      assert.ok(p.tu[i].t1 > p.tu[i].t0);
      if (i > 0) assert.ok(p.tu[i].t0 >= p.tu[i - 1].t1 - 1e-6);
    }
  }
  const gMock = { save(){}, restore(){}, translate(){}, scale(){}, beginPath(){}, rect(){}, clip(){}, strokeText(){}, fillText(){}, measureText: s => ({ width: String(s||'').length * 24 }) };
  ctx.vePhuDeKaraoke(gMock, tl.phude[0], (tl.phude[0].t0 + tl.phude[0].t1) / 2);
});

// 14. Thumbnail Director: analyzer, title shortener, 8 layouts, 6 typo styles, seed reproducibility & isolation
check('Thumbnail Director: analysis, 8 layouts, 6 typo styles, seed & isolation', () => {
  assert.equal(ctx.BIA_BO_CUC.length, 8);
  assert.equal(ctx.BIA_TYPO_STYLES.length, 6);
  const tShort = ctx.rutGonTieuDe('Ở CÁI VĂN PHÒNG NÀY, AI ĐI MUỘN SẼ ĐƯỢC LÀM SẾP MỘT NGÀY', '', '');
  assert.ok(tShort.dong1 && tShort.dong2 && /LÀM SẾP/.test(tShort.dong2), `Tiêu đề rút gọn chưa nhấn mạnh: ${JSON.stringify(tShort)}`);

  ctx.stubRender();
  const raw = fs.readFileSync(path.join(ROOT, 'mau', 'test_b_neighborhood.md'), 'utf8');
  const kb = ctx.docKB(raw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  const snapBefore = JSON.stringify({ T: tl.T, shots: tl.shots.length, phude: tl.phude.length, khung: kb.khung });

  // Cùng seed phải cho kết quả giống hệt nhau
  ctx.biaKB({ thumbnailSeed: 'seed-alpha' });
  const info1 = JSON.parse(JSON.stringify(ctx.getBiaInfo()));
  ctx.biaKB({ thumbnailSeed: 'seed-alpha' });
  const info2 = JSON.parse(JSON.stringify(ctx.getBiaInfo()));
  assert.deepEqual(info1.selected, info2.selected, 'Cùng thumbnailSeed phải tái lập 100%');
  assert.equal(info1.candidates.length, 5, 'Phải sinh đủ 5 ứng viên để chấm điểm');

  // Khác seed phải tạo sự đa dạng (ít nhất một trong các seed tạo khác biệt layout hoặc typo)
  const combos = new Set();
  for (const s_ of ['seed-1', 'seed-2', 'seed-3', 'seed-4', 'seed-5']) {
    ctx.biaKB({ thumbnailSeed: s_ });
    const inf = ctx.getBiaInfo();
    combos.add(inf.selected.layout + ':' + inf.selected.typo);
  }
  assert.ok(combos.size >= 2, 'Các seed khác nhau phải tạo ra bố cục/typo đa dạng');

  // Isolation: không mutate video timeline hay script state
  const snapAfter = JSON.stringify({ T: tl.T, shots: tl.shots.length, phude: tl.phude.length, khung: kb.khung });
  assert.equal(snapBefore, snapAfter, 'Thumbnail Director không được làm thay đổi trạng thái video');

  // Single character + long title + safe fallback
  const kb1 = ctx.docKB(`TÊN: Một mình ở văn phòng suốt đêm và cái kết không ai ngờ tới trong công ty\nCẢNH: khu làm việc | Méo Cam\nMéo Cam (sốc): Sao cả công ty tắt đèn hết rồi?!`);
  ctx.dungKB(kb1, [2.0]);
  const cOut = ctx.biaKB({ kb: kb1, thumbnailSeed: 'single-1' });
  assert.ok(cOut && typeof cOut.toDataURL === 'function');
  assert.equal(ctx.getBiaInfo().selected.actors[0], 'meo_cam');
});

// 15. Dynamic scaling, ceiling awareness, object handover, Méo Cam hat & camera adaptation
check('Dynamic scaling, object handover, full-body gestures & camera adaptation', () => {
  // Méo Cam hat identity
  assert.equal(ctx.VAI.meo_cam.mu.id, 'mu_meo');
  assert.equal(ctx.VAI.meo_cam.toc, 7);
  // Full-body gestures mới
  for (const c of ['ngồi xổm', 'vấp ngã', 'đá', 'lùi lại', 'đẩy', 'kéo', 'ném', 'bắt', 'gãi đầu', 'ngước nhìn', 'cúi nhìn', 'tựa']) {
    assert.ok(ctx.CUCHI[c], `Thiếu cử chỉ toàn thân: ${c}`);
  }
  const s = `TÊN: Méo Cam hóa khổng lồ trong văn phòng
VAI: Méo Cam = meo_cam; Hùng IT = hung_it
CẢNH: khu làm việc, sáng | Méo Cam (cầm ly cà phê), Hùng IT
TRAO: Méo Cam -> Hùng IT | ly cà phê
Hùng IT (vui): Cảm ơn Méo Cam nhé!
PHÓNG TO: Méo Cam | khổng lồ
Méo Cam (cười): Ối giời ơi mình cao chạm trần văn phòng rồi!
THU NHỎ: Hùng IT | tí hon
Hùng IT (sốc): Sao tôi lại bé xíu thế này?!`;
  const kb = ctx.docKB(s);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  const c0 = tl.canh[0], P = Object.values(c0.P);
  const pMeo = c0.P['Méo Cam'], pHung = c0.P['Hùng IT'];
  // Handover: Méo Cam bỏ ly cà phê, Hùng IT nhận ly cà phê
  assert.ok(pMeo.vat.some(v => v[1] === null), 'Người đưa phải thả vật sau khi trao');
  assert.ok(pHung.vat.some(v => v[1] === 'ly_cafe'), 'Người nhận phải cầm được vật sau khi trao');
  // Dynamic scaling + safe bounds + ceiling hunch + look-up/down
  const tLate = tl.T - 0.3;
  assert.ok(ctx.scaleCua(pMeo, tLate) > 1.7, 'Méo Cam phải phóng to lên >1.7x');
  assert.ok(ctx.scaleCua(pHung, tLate) < 0.6, 'Hùng IT phải thu nhỏ xuống <0.6x');
  const qMeo = ctx.dien_(pMeo, tLate, P, 0), poseMeo = ctx.tuThe(qMeo, tLate);
  const qHung = ctx.dien_(pHung, tLate, P, 0), poseHung = ctx.tuThe(qHung, tLate);
  assert.ok(poseMeo.than[0] > 0.1, 'Người khổng lồ chạm trần phải tự khom nhẹ');
  assert.ok(poseHung.dau[0] < -0.1, 'Người nhỏ phải tự ngước đầu nhìn người khổng lồ');
  // Camera adaptation khi nhân vật khổng lồ
  const camNormal = ctx.mayQuay(tl.shots[0], c0, ctx.KHO[c0.id], P, tl.shots[0].t0 + 0.1);
  const camGiant = ctx.mayQuay(tl.shots[tl.shots.length - 1], c0, ctx.KHO[c0.id], [pMeo], tLate);
  assert.ok(camGiant.y > camNormal.y, 'Camera phải tự nâng tầm mắt khi quay nhân vật khổng lồ');
  // Thumbnail Director phản ánh scale lớn trong truyện
  const infoBia = ctx.phanTichBia(kb);
  assert.ok(infoBia.events.includes('giant') && infoBia.events.includes('tiny'));
});

// 16. Dynamic Multi-Character Staging (1, 2, 3, 4, 5, 6, 8, 10, 12 nhân vật, không cắt bỏ, staggered depth, multi-shot)
check('Dynamic multi-character staging: 1 to 12 characters, no truncation & multi-shot', () => {
  const pool = [
    ['Méo Cam', 'meo_cam'], ['Hùng IT', 'hung_it'], ['Sếp Hoàng', 'sep_hoang'], ['Chị Lan', 'chi_lan'],
    ['Bé Na', 'be_na'], ['Tuấn Sales', 'tuan_sales'], ['Vy Content', 'vy_content'], ['Chú Ba', 'bao_ve_cty'],
    ['Anh Shipper', 'shipper_cty'], ['Khách VIP', 'khach_hang'], ['Bà Tám Trà Đá', 'ba_tra_da'], ['Cô Bảy Bán Xôi', 'co_ban_xoi']
  ];
  for (const n of [1, 2, 3, 4, 5, 6, 8, 10, 12]) {
    const sub = pool.slice(0, n);
    const vaiLine = sub.map(([t, id]) => `${t} = ${id}`).join('; ');
    const dsLine = sub.map(([t]) => t).join(', ');
    const s = `TÊN: Họp ${n} người\nVAI: ${vaiLine}\nCẢNH: khu làm việc, sáng | ${dsLine}\n${sub[0][0]} (vui): Xin chào tất cả mọi người!\n${sub[Math.min(1, n - 1)][0]} (cười): Cả team đều có mặt đầy đủ rồi!`;
    const kb = ctx.docKB(s);
    assert.equal(kb.canh[0].ds.length, n, `Không được cắt bỏ nhân vật khi n=${n}`);
    const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
    const actors = Object.values(tl.canh[0].P);
    assert.equal(actors.length, n, `Tất cả ${n} nhân vật phải có trong timeline`);
    for (const p of actors) assert.ok(p.cho && Number.isFinite(p.cho.x) && Number.isFinite(p.cho.z));
    if (n >= 5) {
      // Phải có nhiều lớp chiều sâu z (staggered rows) và multi-shot focus vào người nói
      const zs = new Set(actors.map(p => Math.round(p.cho.z * 10)));
      assert.ok(zs.size >= 2, `Nhóm ${n} người phải xếp nhiều lớp chiều sâu z`);
      assert.ok(tl.shots.some(sh => sh.k === 'can' || sh.k === 'trung' || sh.k === 'hai_nguoi'), 'Nhóm đông phải tự chuyển multi-shot cận/trung');
    }
  }
});

// 17. Portrait 9:16 cinematic camera (low/high/behind/action), shout wave, sequential choreography & safety zone check
check('Portrait 9:16 cinema: low/high/action cams, shout wave, choreography & safe zone', () => {
  assert.equal(ctx.SAFE_916.w, 1080);
  assert.equal(ctx.SAFE_916.h, 1920);
  assert.ok(ctx.CUCHI['hét'] && ctx.CUCHI['chạy tới']);
  const s = `TÊN: Test điện ảnh 9:16
VAI: Méo Cam = meo_cam; Hùng IT = hung_it
CẢNH: ngoài công ty, sáng | Méo Cam, Hùng IT
MÁY: góc thấp | Méo Cam
Méo Cam (hét): Chạy ngay đi mọi người ơi!
HIỆU ỨNG: sóng âm
MÁY: góc cao | Hùng IT
HÀNH ĐỘNG: Hùng IT | đẩy -> đá -> vấp ngã
MÁY: sau lưng | Méo Cam
Hùng IT (sốc): Ối giời ơi ngã rồi!`;
  const kb = ctx.docKB(s);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  const c0 = tl.canh[0], P = Object.values(c0.P);
  const camLow = ctx.mayQuay(tl.shots.find(x => x.k === 'goc_thap'), c0, ctx.KHO[c0.id], P, tl.shots[0].t0 + 0.1);
  const camHigh = ctx.mayQuay(tl.shots.find(x => x.k === 'goc_cao'), c0, ctx.KHO[c0.id], P, tl.shots[0].t0 + 0.1);
  assert.ok(camLow.y < 1.0 && camHigh.y > 1.7, `Góc thấp (${camLow.y}) và góc cao (${camHigh.y}) phải khác biệt rõ`);
  assert.ok(tl.shots.some(x => x.fx === 'song_am'), 'Hiệu ứng sóng âm phải được gắn vào timeline');
  // Chuỗi HÀNH ĐỘNG phải có timestamp tăng dần, không đè cùng mốc thời gian
  const evs = c0.P['Hùng IT'].ev.filter(e => e.cu.some(k => ['đẩy', 'đá', 'vấp ngã'].includes(k)));
  assert.equal(evs.length, 3);
  assert.ok(evs[1].t > evs[0].t && evs[2].t > evs[1].t, 'Các bước trong HÀNH ĐỘNG phải nối tiếp theo thời gian');
  // Safety zone check 9:16 với đúng vị trí thật của nhân vật đang quay
  const pMeo = c0.P['Méo Cam'];
  const safe = ctx.kiemTraAnToan916(camLow, [{ d: { vt: [pMeo.cho.x, 0, pMeo.cho.z], sc: 1 } }], true);
  assert.equal(safe.ok, true, `Vùng an toàn 9:16 báo lỗi: ${safe.canhBao.join(', ')}`);
});

// 18. Regression test từ phân tích video am-02: phòng họp 6 người không xuyên ghế, PHÓNG TO/HÀNH ĐỘNG tạo beat shot riêng, TRAO không dính ly qua cảnh, thumbnail không ghép nhầm đạo cụ
check('Regression am-02: seated back-row z, beat shots, prop ownership & giant separation', () => {
  const s = `TÊN: Ở cái văn phòng này, ai hét to nhất sẽ hóa khổng lồ
THẾ GIỚI: meocam_company
VAI: Méo Cam = meo_cam; Hùng IT = hung_it; Sếp Hoàng = sep_hoang; Chị Lan = chi_lan; Bé Na = be_na; Vy Content = vy_content; Bà Tám Trà Đá = ba_tra_da; Cô Bảy Bán Xôi = co_ban_xoi

CẢNH: phòng họp | Sếp Hoàng, Chị Lan, Méo Cam, Hùng IT, Bé Na, Vy Content
Sếp Hoàng (giận, đập bàn): Ai làm trễ deadline đứng lên ngay!
PHÓNG TO: Sếp Hoàng | khổng lồ
Hùng IT (sợ): Dạ em quên lưu file ạ!
THU NHỎ: Hùng IT | tí hon

CẢNH: quán trà đá | Bà Tám Trà Đá (cầm ấm trà, rót trà), Cô Bảy Bán Xôi (cầm xửng xôi), Hùng IT, Méo Cam
Méo Cam (vui, cầm ly cà phê): Uống ngay cốc trà gừng nóng này đi anh!
TRAO: Méo Cam -> Hùng IT | ly cà phê

CHUYỂN: graffiti
CẢNH: ngoài công ty | Sếp Hoàng, Hùng IT, Méo Cam
Hùng IT (hét): SẾP ƠI CHO NGHỈ SỚM ĐI!
PHÓNG TO: Hùng IT | 2.1
Sếp Hoàng (sốc): Trời đất ơi cao quá!
HÀNH ĐỘNG: Sếp Hoàng | lùi lại -> vấp ngã
HIỆU ỨNG: va chạm
TỪ KHÓA: RẦM!
Méo Cam (cười): Chốt đơn nghỉ sớm!`;
  const kb = ctx.docKB(s);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  // 1. Phòng họp 6 người: 3 người đứng sau phải lùi hẳn sau hàng ghế (z >= 4.1)
  const pHop = Object.values(tl.canh[0].P);
  const dungSau = pHop.filter(p => !p.tuNgoi && p.ten !== 'Sếp Hoàng');
  assert.ok(dungSau.length >= 2, 'Phải có người đứng hàng sau trong phòng họp 6 người');
  for (const p of dungSau) assert.ok(p.cho.z >= 4.1, `${p.ten} đứng quá sát ghế (z=${p.cho.z})`);
  // 2. Sếp Hoàng phóng to khi đang ngồi phải tự đứng dậy; Hùng IT thu nhỏ khi đang ngồi phải giữ gốc mặt ghế (y > 0)
  assert.equal(tl.canh[0].P['Sếp Hoàng'].tuNgoi, 0, 'Sếp Hoàng phóng to phải đứng dậy tránh xuyên bàn');
  const pHungHop = tl.canh[0].P['Hùng IT'], tHungSmall = tl.canh[0].t1 - 0.1;
  const poseHungSmall = ctx.tuThe(ctx.dien_(pHungHop, tHungSmall, pHop, 0), tHungSmall);
  assert.ok(poseHungSmall.y > 0.15, `Người ngồi bị thu nhỏ phải nâng y giữ gốc mặt ghế (y=${poseHungSmall.y})`);
  // 3. Quán trà đá: Hùng IT là người nhận TRAO nên không được cầm sẵn ly_cafe từ đầu cảnh
  const pHungTra = tl.canh[1].P['Hùng IT'];
  assert.ok(!pHungTra.vat.some(v => v[0] < tl.canh[1].t0 && v[1] === 'ly_cafe'), 'Hùng IT không được cầm sẵn ly cà phê trước khi TRAO');
  // 4. Sang Cảnh 3 (ngoài công ty), ly_cafe phải được reset, không dính tay Hùng IT
  const pHungNgoai = tl.canh[2].P['Hùng IT'];
  assert.ok(!pHungNgoai.vat.some(v => v[1] === 'ly_cafe'), 'Đạo cụ ly_cafe không được dính sang cảnh địa điểm khác');
  // 5. TỪ KHÓA: RẦM! và HIỆU ỨNG: va chạm phải gắn vào shot hành động của Sếp Hoàng chứ không gắn ngược vào câu thoại Sếp Hoàng
  const shotRam = tl.shots.find(sh => sh.tuKhoa === 'RẦM!');
  assert.ok(shotRam && shotRam.fx === 'va_cham', 'RẦM! và va chạm phải gắn cùng shot hành động');
  assert.equal(shotRam.k, 'hanh_dong', `RẦM! phải nằm trên shot hanh_dong, nhận ${shotRam.k}`);
  // 6. tachChongDe tách 2 người khổng lồ đủ rộng & mayQuay theo L_pos nhắm đúng người nói
  const fakeL = [
    { p: tl.canh[2].P['Sếp Hoàng'], d: { vt: [-0.2, 0, 2.8], sc: 1.85 } },
    { p: tl.canh[2].P['Hùng IT'], d: { vt: [0.2, 0, 2.8], sc: 2.10 } }
  ];
  ctx.tachChongDe(fakeL, ['Hùng IT']);
  assert.ok(Math.abs(fakeL[1].d.vt[0] - fakeL[0].d.vt[0]) >= 1.4, '2 người khổng lồ phải được tách rộng tránh xuyên thân');
  // 7. Thumbnail Director không được gán nhầm ấm trà / xửng xôi cho Méo Cam hay Sếp Hoàng
  const infoBia = ctx.phanTichBia(kb);
  const cMeo = infoBia.chars.find(x => x.ten === 'Méo Cam');
  const cSep = infoBia.chars.find(x => x.ten === 'Sếp Hoàng');
  assert.ok(!cMeo || (cMeo.prop !== 'am_tra' && cMeo.prop !== 'xung_xoi'), `Méo Cam bị gán nhầm đạo cụ: ${cMeo?.prop}`);
  assert.ok(!cSep || (cSep.prop !== 'am_tra' && cSep.prop !== 'xung_xoi'), `Sếp Hoàng bị gán nhầm đạo cụ: ${cSep?.prop}`);
});

// 19. Typed Story IR & Strict Script Validation (Workstream Phase 1)
check('Typed Story IR schema, shared render config & strict script validation', () => {
  const cfgProd = ctx.datCauHinhRender({ quality_profile: 'production' });
  assert.equal(cfgProd.aspect_ratio, '9:16');
  assert.equal(cfgProd.width, 1080);
  assert.equal(cfgProd.height, 1920);
  assert.equal(cfgProd.frame_format, 'png');
  assert.equal(cfgProd.supersample_scale, 1.25);

  const rawValid = fs.readFileSync(path.join(ROOT, 'mau', 'test_a_office.md'), 'utf8');
  const kb = ctx.docKB(rawValid);
  assert.ok(kb.ir && kb.ir.schema_version === '1.0.0');
  assert.equal(kb.ir.total_scenes, 4);
  assert.equal(kb.ir.total_lines, 5);
  assert.ok(kb.validation && kb.validation.ok === true);

  // Unknown command & malformed syntax must fail validation (ERROR -> ok === false)
  const rawTypo = `TÊN: Test lệnh sai\nCẢNH: khu làm việc | Hùng IT\nHOK: Sai chính tả lệnh!\nHùng IT (vui): Xin chào!`;
  const kbTypo = ctx.docKB(rawTypo);
  assert.equal(kbTypo.validation.ok, false, 'Lệnh sai chính tả HOK: phải làm validation.ok === false');
  assert.ok(kbTypo.validation.issues.some(i => i.code === 'UNKNOWN_COMMAND' && i.severity === 'ERROR' && i.line === 3), 'Phải phát hiện lệnh sai chính tả HOK: mức ERROR tại dòng 3');

  const rawMalformed = `TÊN: Test thiếu tham số\nCẢNH: khu làm việc | Méo Cam, Hùng IT\nTRAO: Méo Cam\nHùng IT (vui): Xin chào!`;
  const kbMal = ctx.docKB(rawMalformed);
  assert.equal(kbMal.validation.ok, false, 'Lệnh TRAO thiếu mũi tên phải làm validation.ok === false');
  assert.ok(kbMal.validation.issues.some(i => i.code === 'MALFORMED_COMMAND' && i.severity === 'ERROR' && i.line === 3));

  // Empty script must fail validation with BLOCKER
  const kbEmpty = ctx.docKB('TÊN: Kịch bản rỗng\nCẢNH: khu làm việc | Hùng IT');
  assert.equal(kbEmpty.validation.ok, false);
  assert.ok(kbEmpty.validation.counts.BLOCKER >= 1);
});

// 20. 7-Layer Animation System, Multi-Phase Curves, IK Reach & Listener Gaze (Workstream B)
check('Layered animation priorities, conflict detection, multi-phase curves, IK reach & listener gaze', () => {
  assert.equal(Object.keys(ctx.ANIM_LAYERS).length, 7);
  // Multi-phase action curve
  const pAnt = ctx.phaHanhDong(0.07);
  const pExec = ctx.phaHanhDong(0.25);
  const pContact = ctx.phaHanhDong(0.45);
  const pRec = ctx.phaHanhDong(0.75);
  assert.equal(pAnt.phase, 'anticipation');
  assert.equal(pExec.phase, 'execution');
  assert.equal(pContact.phase, 'contact');
  assert.equal(pRec.phase, 'recovery');

  // IK reach check
  const reachOk = ctx.kiemTraTamVoi([0, 0.5, 0], [0, 0.5, 0.35], 0.25, 0.225);
  const reachFar = ctx.kiemTraTamVoi([0, 0.5, 0], [0, 0.5, 1.5], 0.25, 0.225);
  assert.equal(reachOk.reachable, true);
  assert.equal(reachFar.reachable, false);

  // Concurrent arm gestures log conflict deterministically & foot-locking works
  const mockP = { x: 0, z: 3, yaw: 0, vai: 'hung_it', s: 3, ev: [{ t: 0, cu: ['chỉ tay', 'vẫy tay'] }], noi: () => ({ mo: 0, gat: 0 }) };
  const pose = ctx.tuThe(mockP, 0.5);
  assert.equal(pose._footLocked, true);
  assert.ok(Array.isArray(mockP._layerConflicts) && mockP._layerConflicts.length > 0, 'Xung đột cùng lớp arm_hand phải được ghi nhận');

  // Listener gaze turns head toward active speaker
  const s = `TÊN: Test lắng nghe\nVAI: Hùng IT = hung_it; Chị Lan = chi_lan\nCẢNH: khu làm việc | Hùng IT, Chị Lan\nHùng IT (vui): Chị Lan ơi xem giúp em bản báo cáo này với!`;
  const kb = ctx.docKB(s);
  const tl = ctx.dungKB(kb, [2.4]);
  const c0 = tl.canh[0], P = Object.values(c0.P);
  const tMid = tl.noi[0].t + 1.0;
  const qLan = ctx.dien_(c0.P['Chị Lan'], tMid, P, 0);
  const gazeLan = qLan.gaze(tMid);
  assert.ok(Math.abs(gazeLan.yaw) > 0.05, `Người nghe (Chị Lan) phải quay đầu nhìn người nói, nhận yaw=${gazeLan.yaw}`);
});

// 21. Authoritative Prop Ownership, Synchronized Handover & Object Physics (Workstream C)
check('Authoritative prop ownership, double-ownership guard, handover & physics trajectories', () => {
  const mgr = ctx.taoQuanLyVat();
  assert.equal(mgr.ganSoHuu('ly_cafe', 'Méo Cam', 0.5).ok, true);
  // Attempting to assign same prop to another actor without release must fail with DOUBLE_OWNERSHIP
  const dup = mgr.ganSoHuu('ly_cafe', 'Hùng IT', 1.0);
  assert.equal(dup.ok, false);
  assert.equal(dup.code, 'DOUBLE_OWNERSHIP');
  // Phased handover: before contact owner stays with sender; after hoanTatChuyenGiao at contact owner becomes receiver
  const trRes = mgr.chuyenGiao('ly_cafe', 'Méo Cam', 'Hùng IT', 1.5, 1.92, 2.4, { x: -0.5, z: 3 }, { x: 0.5, z: 3 });
  assert.equal(trRes.ok, true);
  assert.equal(trRes.committed, false);
  assert.equal(mgr.lay('ly_cafe').owner, 'Méo Cam');
  assert.equal(mgr.lay('ly_cafe').transferState, 'handover_in_progress');
  const trDone = mgr.hoanTatChuyenGiao('ly_cafe', 1.92);
  assert.equal(trDone.ok, true);
  assert.equal(trDone.committed, true);
  assert.equal(mgr.lay('ly_cafe').owner, 'Hùng IT');
  assert.equal(mgr.lay('ly_cafe').transferState, 'held_by_receiver');
  // Non-owner cannot transfer
  const badTr = mgr.chuyenGiao('ly_cafe', 'Sếp Hoàng', 'Méo Cam', 2.5, 2.9, 3.3);
  assert.equal(badTr.ok, false);
  assert.equal(badTr.code, 'TRANSFER_NON_OWNER');
  assert.equal(mgr.lay('ly_cafe').owner, 'Hùng IT');
  // Interrupted handover recovers back to sender
  const tr2 = mgr.chuyenGiao('ly_cafe', 'Hùng IT', 'Sếp Hoàng', 3.5, 3.92, 4.4);
  assert.equal(tr2.ok, true);
  const rec = mgr.huyChuyenGiao('ly_cafe', 3.7, 'actor_moved_away');
  assert.equal(rec.ok, true);
  assert.equal(mgr.lay('ly_cafe').owner, 'Hùng IT');
  assert.equal(mgr.lay('ly_cafe').transferState, 'held_by_giver');
  // Placing prop releases ownership and stores world position
  const rel = mgr.thaSoHuu('ly_cafe', 'Hùng IT', 4.5, 'desk', [0.4, 0.78, 3.2]);
  assert.equal(rel.ok, true);
  assert.equal(mgr.lay('ly_cafe').owner, null);
  assert.equal(mgr.lay('ly_cafe').transferState, 'placed_in_world');
  assert.deepEqual(mgr.lay('ly_cafe').worldPos, [0.4, 0.78, 3.2]);
  // Physics throw arc rises above endpoints at midpoint
  const pMid = ctx.vatChuyenDong('throw', 0.5, 0, 1.0, [0, 1, 3], [1, 1, 3]);
  assert.ok(pMid[1] > 1.25, `Quỹ đạo ném ở giữa phải vồng lên cao hơn điểm đầu/cuối (y=${pMid[1]})`);
});

// 22. Stateful Environment Objects & Obstacle-Aware Navigation (Workstream D)
check('Stateful environment objects, locked-door guard & obstacle-aware pathfinding', () => {
  const env = ctx.taoTrangThaiMoiTruong('vp_lam_viec');
  assert.equal(env.objects.printer.state, 'idle');
  const rPrint = ctx.chuyenTrangThaiDoiTuong(env, 'printer', 'printing', 1.2);
  assert.equal(rPrint.ok, true);
  assert.equal(rPrint.sfx, 'may_in');
  // Locked door cannot open directly
  assert.equal(ctx.chuyenTrangThaiDoiTuong(env, 'door', 'locked', 2.0).ok, true);
  assert.equal(ctx.chuyenTrangThaiDoiTuong(env, 'door', 'open', 2.5).ok, false);

  // Script TƯƠNG TÁC: command schedules state transition & SFX
  const s = `TÊN: Test tương tác máy in\nVAI: Hùng IT = hung_it\nCẢNH: khu làm việc | Hùng IT\nTƯƠNG TÁC: Hùng IT | máy in | printing\nHùng IT (vui): Máy in chạy rồi!`;
  const kb = ctx.docKB(s);
  const tl = ctx.dungKB(kb, [1.8]);
  assert.equal(tl.envStates[0].objects.printer.state, 'printing');
  assert.ok(tl.am.some(a => a.ten === 'may_in'));

  // Obstacle-aware navigation detours around desk AABB
  const obs = [[[-0.5, 0, 2.6], [0.5, 0.9, 3.4]]];
  const pathDetour = ctx.timDuongDi({ x: -1.2, z: 3.0 }, { x: 1.2, z: 3.0 }, obs, []);
  assert.equal(pathDetour.detoured, true, 'Đường đi bị bàn chắn ngang phải tự vòng tránh vật cản');
  assert.ok(pathDetour.waypoints.length >= 3);
});

// 23. Camera Director Scoring, Shot Intent & Full-Frame 9:16 Safe-Area Validator (Workstream E)
check('Camera director deterministic scoring, shot intent & full-frame 9:16 safe-area QC', () => {
  const pick1 = ctx.chonGocMayDaoDien(['rong', 'trung', 'can', 'hai_nguoi'], { prevShot: 'rong', strongEmotion: true, shotIdx: 2 });
  assert.equal(pick1.shotType, 'can');
  const pick2 = ctx.chonGocMayDaoDien(['rong', 'trung', 'can', 'hai_nguoi'], { prevShot: 'can', hasHandover: true, shotIdx: 3 });
  assert.equal(pick2.shotType, 'hai_nguoi');

  // Full-frame 9:16 validator catches offscreen head & subtitle overflow
  const cam = { x: 0, y: 1.35, z: -1, f: 1330, hor: 930 };
  const badSafe = ctx.kiemTraAnToan916(cam, [{ p: { ten: 'Test' }, d: { vt: [3.5, 0, 3.0], sc: 1 } }], true, { subtitleBox: { x0: -20, x1: 1120, y1: 1850 } });
  assert.equal(badSafe.ok, false);
  assert.ok(badSafe.issues.some(i => i.code === 'HEAD_OUT_OF_FRAME_X'));
  assert.ok(badSafe.issues.some(i => i.code === 'SUBTITLE_OUT_OF_SAFE_AREA'));
});

// 24. Acoustic Word Alignment Consumption in dungKB (Workstream G)
check('Acoustic word-level timestamps & explicit low-confidence fallback in karaoke subtitles', () => {
  const s = `TÊN: Test căn chỉnh từ\nCẢNH: khu làm việc | Hùng IT\nHùng IT (vui): Hôm nay trời đẹp quá!`;
  const kb = ctx.docKB(s);
  const wtGood = [{
    source: 'faster_whisper_word',
    low_confidence: false,
    words: [
      { w: 'Hôm', start: 0.0, end: 0.3 }, { w: 'nay', start: 0.3, end: 0.6 },
      { w: 'trời', start: 0.6, end: 1.0 }, { w: 'đẹp', start: 1.0, end: 1.4 }, { w: 'quá!', start: 1.4, end: 1.9 }
    ]
  }];
  const tlGood = ctx.dungKB(kb, [2.0], wtGood);
  assert.equal(tlGood.phude[0].timingSource, 'faster_whisper_word');
  const tlFallback = ctx.dungKB(kb, [2.0], [{ source: 'speech_envelope_fallback', low_confidence: true, words: [] }]);
  assert.equal(tlFallback.phude[0].timingSource, 'phrase_fallback_low_confidence');
});

// 25. P0.1: Camera Director wired into production dungKB shot generation + explicit MÁY: override preserved
check('P0.1: Camera director wired into dungKB shot orchestration & explicit override preserved', () => {
  const s = `TÊN: Test đạo diễn góc máy\nVAI: Méo Cam = meo_cam; Hùng IT = hung_it\nCẢNH: khu làm việc | Méo Cam, Hùng IT\nMéo Cam (vui): Chào Hùng nhé!\nHùng IT (sốc): Ủa thật không vậy?!\nMÁY: góc thấp | Méo Cam\nMéo Cam (cười): Thật trăm phần trăm!`;
  const kb = ctx.docKB(s);
  const tl = ctx.dungKB(kb, [1.8, 1.8, 1.8]);
  const dialogueShots = tl.shots.filter(sh => sh.directorDecision);
  assert.ok(dialogueShots.length >= 3);
  assert.equal(dialogueShots[0].directorDecision.usedDirector, true, 'Shot tự động phải đi qua chonGocMayDaoDien');
  assert.equal(dialogueShots[1].directorDecision.usedDirector, true);
  assert.ok(['can', 'sieu_can', 'phan_ung'].includes(dialogueShots[1].k), `Cảm xúc sốc phải chọn cận/phản ứng, nhận ${dialogueShots[1].k}`);
  assert.equal(dialogueShots[2].directorDecision.explicitOverride, true, 'Lệnh MÁY: tường minh phải được giữ nguyên');
  assert.equal(dialogueShots[2].k, 'goc_thap');
});

// 26. P0.2: Safe-area validation wired into production dungKB planning + intentional offscreen tolerance
check('P0.2: 9:16 safe-area validation wired into dungKB planning & offscreen tolerance', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'mau', 'test_a_office.md'), 'utf8');
  const kb = ctx.docKB(raw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  assert.ok(tl.safeAreaReport && tl.safeAreaReport.checkedShots > 0, 'dungKB phải chạy kiemTraAnToanToanPhim916');
  assert.equal(tl.safeAreaReport.ok, true, `Test A phải đạt 9:16 safe-area, lỗi: ${JSON.stringify(tl.safeAreaReport.issues)}`);

  // Intentional offscreen character is not flagged, while required offscreen head is flagged
  const cam = { x: 0, y: 1.35, z: -1, f: 1330, hor: 930 };
  const offIgnored = ctx.kiemTraAnToan916(cam, [{ p: { ten: 'Ngoài khung' }, intentionalOffscreen: true, d: { vt: [5.0, 0, 3.0], sc: 1 } }], false);
  assert.equal(offIgnored.ok, true);
  const reqHandFail = ctx.kiemTraAnToan916(cam, [{ p: { ten: 'Tay cắt' }, d: { vt: [0, 0, 3.0], sc: 1, J: Array.from({ length: 17 }, (_, i) => i === 8 ? [4.0, 1.0, 0] : [0, 1.0, 0]), yaw: Math.PI } }], false, { requireHands: true });
  assert.equal(reqHandFail.ok, false);
});

// 27. P0.3: Pathfinding waypoints drive actual character X & Z transforms in dien_()
check('P0.3: Pathfinding waypoints drive intermediate X and Z character transforms', () => {
  const obs = [[[-0.2, 0, 2.6], [0.2, 1.0, 3.4]]];
  const p = { ten: 'Hùng IT', vai: 'hung_it', s: 1, cho: { x: -0.9, z: 3.0, tr: -1.1, ph: 1.3 }, huong: 0, vat: [], scaleT: [[0, 1, 0.01]], kinhT: [[-1, 0]], nonT: [[-1, 0]], ev: [{ t: 0, cu: ['đi'] }], mat: [], hien: [[0, 10]], di: [], noi: [] };
  ctx.diChuyen(p, 0, 2.6, false, () => {}, 2.6, [], obs);
  assert.equal(p.di.length, 1);
  assert.equal(p.di[0].detoured, true, 'diChuyen phải vòng tránh vật cản được truyền vào');
  assert.ok(p.di[0].waypoints.length >= 3);
  const q = ctx.dien_(p, 1.0, [p], 0);
  const vMid = q.van(1.0);
  assert.notEqual(Math.round(vMid.z * 100), 300, `Tọa độ Z giữa đường phải thay đổi theo waypoint vòng tránh, nhận z=${vMid.z}`);
  // Blocked goal inside obstacle returns reachable: false without silent teleport
  const blocked = ctx.timDuongDi({ x: -1.2, z: 3.0 }, { x: 0, z: 3.0 }, obs, []);
  assert.equal(blocked.reachable, false);
});

// 28. P1.1 & P1.3 & P2.2: Env state persistence across scenes, normalized IR contract & render_profiles.json parity
check('P1.1/P1.3/P2.2: Env state persistence across scenes, normalized IR parity & render_profiles.json consistency', () => {
  const s = `TÊN: Test giữ trạng thái phòng\nVAI: Hùng IT = hung_it\nCẢNH: khu làm việc | Hùng IT\nTƯƠNG TÁC: Hùng IT | máy in | printing\nHùng IT (vui): Bắt đầu in!\nCẢNH: ngoài công ty | Hùng IT\nHùng IT (n): Ra ngoài hít thở.\nCẢNH: khu làm việc | Hùng IT\nHùng IT (cười): Quay lại máy in vẫn đang in!`;
  const kb = ctx.docKB(s);
  const norm = ctx.chuanHoaKichBanChoDaoDien(kb);
  assert.equal(norm.scenes.length, kb.ir.total_scenes);
  const tl = ctx.dungKB(kb, [1.5, 1.5, 1.5]);
  assert.equal(tl.envStates[0].objects.printer.state, 'printing');
  assert.equal(tl.envStates[2].objects.printer.state, 'printing', 'Quay lại cùng địa điểm phải giữ nguyên trạng thái máy in');
  assert.equal(tl.envStates[1].objects.printer, undefined, 'Địa điểm khác không được kế thừa trạng thái máy in');

  // Render profiles single-source parity with anime/render_profiles.json
  const jsonProfiles = JSON.parse(fs.readFileSync(path.join(ROOT, 'render_profiles.json'), 'utf8')).profiles;
  for (const name of ['preview', 'production', 'ultra']) {
    for (const k of ['aspect_ratio', 'width', 'height', 'fps', 'supersample_scale', 'frame_format', 'crf', 'preset']) {
      assert.equal(ctx.RENDER_PROFILES[name][k], jsonProfiles[name][k], `Mismatch RENDER_PROFILES.${name}.${k} vs render_profiles.json`);
    }
  }
});

console.log(`PASS (${passed.length}/${passed.length}):\n- ${passed.join('\n- ')}`);
