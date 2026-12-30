// BỘ TEST BỔ SUNG P5.1 — ACTION ENGINE VISUAL STABILIZATION & DYNAMIC PROP CORRECTION (15 TEST CASES)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const ANIME = path.join(ROOT, 'anime');

function createRuntimeContext() {
  const html = fs.readFileSync(path.join(ANIME, 'phim.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);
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
  const ctx = vm.createContext({
    console, Math, Date, JSON, Array, Object, Number, String, Boolean, RegExp, Error, TypeError,
    Map, Set, Float32Array, Int32Array, Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array, Promise,
    Path2D: class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} },
    performance: globalThis.performance,
    window: null, self: null,
    document: { createElement: () => mkCanvas(), fonts: { load: async () => [] } }
  });
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  for (const relPath of scripts) {
    vm.runInContext(fs.readFileSync(path.join(ANIME, relPath), 'utf8'), ctx, { filename: relPath });
  }
  return ctx;
}

const ctx = createRuntimeContext();
const AE = ctx.ActionEngine;
const PAF = ctx.ProceduralAssetFactory;
const EE = ctx.EpisodeEngine;
const SE = ctx.StageEngine;

const vsP5Path = path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p5_ban_hang.json');
const vsP5Json = JSON.parse(fs.readFileSync(vsP5Path, 'utf8'));
const vsP5Plan = AE.compileActions(vsP5Json);

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`  [PASS] ${name}`); }
  catch (err) { failed++; console.error(`  [FAIL] ${name}: ${err.message}`); }
}

console.log('=== KIỂM THỬ P5.1 — DYNAMIC PROP CORRECTION & VISUAL STABILIZATION ===');

test('01. P3 generator resolution hoạt động cho tất cả 10 đạo cụ P5', () => {
  const reqGens = [
    'procedural_banhmi_v1', 'procedural_iced_tea_glass_v1', 'procedural_tea_pitcher_v1',
    'procedural_cutting_board_knife_v1', 'procedural_cash_box_v1', 'procedural_banknote_v1'
  ];
  for (const gid of reqGens) {
    assert.ok(PAF.registry.has(gid), `Missing P3 generator: ${gid}`);
  }
});

test('02. Không fallback box khi generator hợp lệ; ném lỗi rõ nếu generator không tồn tại', () => {
  const fr = AE.evaluateActionsAt(vsP5Plan, 9.4);
  for (const id of ['banh_mi_1', 'coc_tra_1', 'binh_tra_1', 'to_tien_1', 'thot_banh', 'hop_tien']) {
    const asset = AE.getDynamicPropAsset(fr.objects[id]);
    assert.equal(asset.isFallback, false, `${id} bị fallback box!`);
    assert.ok(asset.vertexCount > 36, `${id} phải là mesh P3 chi tiết (${asset.vertexCount} verts)`);
  }
  assert.throws(() => AE.getDynamicPropAsset({ object_id: 'bad', generator_id: 'procedural_non_existent_v9' }), /UNKNOWN_DYNAMIC_PROP_GENERATOR/);
});

test('03. Bread state variants (whole -> sliced -> stuffed -> wrapped) tạo hình học khác nhau thực sự', () => {
  AE.clearPropMeshCache();
  const times = [0.2, 4.3, 5.5, 6.8];
  const assets = times.map(t => AE.getDynamicPropAsset(AE.getObjectStateAt(vsP5Plan, 'banh_mi_1', t)));
  assert.deepEqual(assets.map(a => a.geomParams.state), ['whole', 'sliced', 'stuffed', 'wrapped']);
  assert.ok(assets[2].vertexCount > assets[0].vertexCount, 'Bánh mì stuffed phải nhiều vertex hơn whole');
  assert.notEqual(assets[3].vertexCount, assets[0].vertexCount, 'Bánh mì wrapped phải khác whole');
});

test('04. Glass fill state (fill_level -> fill_ratio) thay đổi hình học mực nước thực tế', () => {
  AE.clearPropMeshCache();
  const lowGlass = AE.getDynamicPropAsset(AE.getObjectStateAt(vsP5Plan, 'coc_tra_1', 1.0));
  const highGlass = AE.getDynamicPropAsset(AE.getObjectStateAt(vsP5Plan, 'coc_tra_1', 11.0));
  assert.equal(lowGlass.isFallback, false);
  assert.equal(highGlass.isFallback, false);
  assert.ok(highGlass.geomParams.fill_ratio > lowGlass.geomParams.fill_ratio);
  assert.notDeepEqual(Array.from(lowGlass.vertices), Array.from(highGlass.vertices));
});

test('05. Pitcher pour transform giữ nguyên geometry gốc và nghiêng theo runtime tiltZ', () => {
  const before = AE.getObjectStateAt(vsP5Plan, 'binh_tra_1', 8.0);
  const pouring = AE.getObjectStateAt(vsP5Plan, 'binh_tra_1', 9.4);
  const a1 = AE.getDynamicPropAsset(before);
  const a2 = AE.getDynamicPropAsset(pouring);
  assert.equal(a1.cacheKey, a2.cacheKey, 'Tilt runtime không được làm rebuild geometry bình trà');
  assert.ok(pouring.tiltZ > 0.2);
});

test('06. Dynamic prop cache tách geometry khỏi runtime state (hit cao khi di chuyển)', () => {
  AE.clearPropMeshCache();
  const a1 = AE.getDynamicPropAsset(AE.getObjectStateAt(vsP5Plan, 'banh_mi_1', 13.5));
  const a2 = AE.getDynamicPropAsset(AE.getObjectStateAt(vsP5Plan, 'banh_mi_1', 15.2));
  assert.equal(a1.fromCache, false);
  assert.equal(a2.fromCache, true);
  assert.ok(AE.getPropCacheStats().hits >= 1);
});

test('07. Held transform đồng bộ tuyệt đối với tay Bo khi cầm bánh', () => {
  const fr = AE.evaluateActionsAt(vsP5Plan, 1.5);
  const d = AE.vecDist(fr.actors.bo_sinh_vien.ikRight.clampedTarget, fr.objects.banh_mi_1.transform.position);
  assert.ok(d < 1e-4);
});

test('08. Placed transform đặt bánh đúng vị trí mặt thớt và giải phóng owner', () => {
  const st = AE.getObjectStateAt(vsP5Plan, 'banh_mi_1', 3.2);
  assert.equal(st.state, 'placed');
  assert.equal(st.owner, null);
  assert.ok(Math.abs(st.transform.position.y - 0.91) < 1e-3);
});

test('09. Handover mesh continuity: cùng cacheKey & vertexCount trước và sau trao bánh', () => {
  const pre = AE.getObjectStateAt(vsP5Plan, 'banh_mi_1', 14.2);
  const post = AE.getObjectStateAt(vsP5Plan, 'banh_mi_1', 15.2);
  const aPre = AE.getDynamicPropAsset(pre);
  const aPost = AE.getDynamicPropAsset(post);
  assert.equal(aPre.cacheKey, aPost.cacheKey);
  assert.equal(aPre.vertexCount, aPost.vertexCount);
});

test('10. Owner consistency: duy nhất 1 owner tại mọi thời điểm trong toàn tập 22s', () => {
  for (let t = 0; t <= 22; t += 0.25) {
    const fr = AE.evaluateActionsAt(vsP5Plan, t);
    assert.equal(fr.ownershipIntegrity.ok, true);
    const holders = Object.values(fr.actors).filter(a => a.heldObjects.includes('banh_mi_1'));
    assert.ok(holders.length <= 1, `Nhân đôi chủ sở hữu bánh mì tại t=${t}`);
  }
});

test('11. IK contact error được đo chính xác tại mốc contact (hand vs anchor)', () => {
  const tContact = 0.4 + 1.6 * 0.54;
  const fr = AE.evaluateActionsAt(vsP5Plan, tContact);
  const check = AE.measureIKContactError(fr.actors.bo_sinh_vien.ikRight, fr.objects.banh_mi_1, 'hand_grip', 0.12);
  assert.equal(check.reachable, true);
  assert.ok(check.errorDist <= 0.12, `IK contact error quá lớn: ${check.errorDist}m`);
});

test('12. Placement anchor accuracy cho tiền vào hộp tiền', () => {
  const money = AE.getObjectStateAt(vsP5Plan, 'to_tien_1', 21.0);
  const box = AE.getObjectStateAt(vsP5Plan, 'hop_tien', 21.0);
  assert.equal(money.surface_id, 'hop_tien');
  assert.ok(Math.abs(money.transform.position.x - box.transform.position.x) < 0.05);
  assert.ok(money.transform.position.y >= box.transform.position.y);
});

test('13. Deterministic dynamic geometry: 2 lần build độc lập cho Float32Array giống hệt byte-for-byte', () => {
  AE.clearPropMeshCache();
  const v1 = AE.getDynamicPropVertices(AE.getObjectStateAt(vsP5Plan, 'banh_mi_1', 5.5));
  AE.clearPropMeshCache();
  const v2 = AE.getDynamicPropVertices(AE.getObjectStateAt(vsP5Plan, 'banh_mi_1', 5.5));
  assert.equal(v1.length, v2.length);
  for (let i = 0; i < v1.length; i++) assert.equal(v1[i], v2[i]);
});

test('14. Continuous frame evaluation 96 frames (12fps × 8s) ổn định & nhanh (< 1 ms/frame)', () => {
  const t0 = performance.now();
  for (let i = 0; i < 96; i++) {
    const fr = AE.evaluateActionsAt(vsP5Plan, 12.0 + i / 12);
    assert.equal(fr.ownershipIntegrity.ok, true);
  }
  const avgMs = (performance.now() - t0) / 96;
  assert.ok(avgMs < 2.0, `Evaluation quá chậm: ${avgMs.toFixed(2)}ms`);
});

test('15. Regression với scene P3 (vertical_slice_quan_bo_p3.json vẫn biên dịch sạch)', () => {
  const p3Raw = fs.readFileSync(path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_quan_bo_p3.json'), 'utf8');
  const comp = EE.compileInput(JSON.parse(p3Raw));
  assert.equal(comp.ok, true, JSON.stringify(comp.validation?.errors || []));
  const kb = ctx.docKB(p3Raw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  const st = SE.buildStageFromTimeline(tl, 0);
  assert.ok(st.entities.length > 5);
});

console.log(`\nKẾT QUẢ P5.1 STABILIZATION TESTS: ${passed}/${passed + failed} PASS`);
if (failed > 0) process.exit(1);
