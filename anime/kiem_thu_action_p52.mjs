// BỘ TEST P5.2 — ADAPTIVE MICRO-LOCOMOTION & IK CONTACT RESOLUTION (15 TEST CASES)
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
const vsPath = path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p5_ban_hang.json');
const vsJson = JSON.parse(fs.readFileSync(vsPath, 'utf8'));
const vsPlan = AE.compileActions(vsJson);

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`  [PASS] ${name}`); }
  catch (err) { failed++; console.error(`  [FAIL] ${name}: ${err.message}`); }
}

console.log('=== KIỂM THỬ P5.2 — ADAPTIVE MICRO-LOCOMOTION & IK CONTACT RESOLUTION ===');

test('01. Mục tiêu trong tầm với không tạo micro-locomotion thừa', () => {
  const tr = { position: { x: 0, y: 0, z: 3.2 }, rotation: { x: 0, y: Math.PI, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
  const plan = AE.computeMicroLocomotion(tr, { x: -0.15, y: 1.05, z: 2.95 }, { hand: 'right', scale: 1.0 });
  assert.equal(plan.needed, false);
  assert.equal(plan.stepDistance, 0);
  assert.equal(plan.code, 'ALREADY_REACHABLE');
});

test('02. Mục tiêu ngoài tầm với tạo micro-locomotion tối thiểu', () => {
  const tr = { position: { x: 0.05, y: 0, z: 3.25 }, rotation: { x: 0, y: Math.PI, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
  const plan = AE.computeMicroLocomotion(tr, { x: 0.34, y: 0.94, z: 2.86 }, { hand: 'right', scale: 1.0 });
  assert.equal(plan.needed, true);
  assert.equal(plan.blocked, false);
  assert.ok(plan.stepDistance > 0.05 && plan.stepDistance < 1.2);
  assert.ok(plan.ikErrorAfter <= 0.03, `ikErrorAfter=${plan.ikErrorAfter}`);
});

test('03. Nhân vật di chuyển mượt qua các pha bước chân, không teleport', () => {
  const tr = { position: { x: 0.05, y: 0, z: 3.25 }, rotation: { x: 0, y: Math.PI, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
  const plan = AE.computeMicroLocomotion(tr, { x: 0.55, y: 0.95, z: 2.90 }, { hand: 'right', scale: 1.0 });
  const p0 = AE.evaluateMicroStepPose(plan, 0.0);
  const pMid = AE.evaluateMicroStepPose(plan, 0.45);
  const p1 = AE.evaluateMicroStepPose(plan, 1.0);
  const d01 = AE.vecDist(p0.position, pMid.position);
  const d12 = AE.vecDist(pMid.position, p1.position);
  assert.ok(d01 > 0.01 && d12 > 0.01, 'Vị trí giữa phải nằm trung gian giữa đầu và cuối');
  assert.equal(pMid.phase, 'foot_lift');
  assert.ok(pMid.footLiftR > 0.02);
});

test('04. Absolute-time evaluation hoàn toàn deterministic cho micro-locomotion', () => {
  const a = AE.evaluateActionsAt(vsPlan, 7.25);
  AE.evaluateActionsAt(vsPlan, 18.0);
  AE.evaluateActionsAt(vsPlan, 0.5);
  const b = AE.evaluateActionsAt(vsPlan, 7.25);
  assert.deepEqual(a.actors.bo_sinh_vien.transform, b.actors.bo_sinh_vien.transform);
  assert.deepEqual(a.metrics.microLocomotion, b.metrics.microLocomotion);
});

test('05. Foot contact không vượt dưới mặt đất (footGroundError === 0)', () => {
  for (let t = 0; t <= 22; t += 0.25) {
    const fr = AE.evaluateActionsAt(vsPlan, t);
    assert.equal(fr.metrics.microLocomotion.footGroundError, 0);
    assert.ok(fr.actors.bo_sinh_vien.transform.position.y >= 0);
  }
});

test('06. Không xuyên vật cản (quầy bánh mì AABB) khi bước tới bình trà', () => {
  const obstacles = AE.buildStaticObstacles(vsPlan.entities.props);
  const cart = obstacles.find(o => o.id === 'quay_banh_mi');
  assert.ok(cart, 'Phải trích xuất được AABB quầy bánh mì');
  for (let t = 0; t <= 22; t += 0.25) {
    const p = AE.evaluateActionsAt(vsPlan, t).actors.bo_sinh_vien.transform.position;
    const insideCart = p.x > cart.minX && p.x < cart.maxX && p.z > cart.minZ && p.z < cart.maxZ;
    assert.equal(insideCart, false, `Bo xuyên vào quầy tại t=${t}: (${p.x}, ${p.z})`);
  }
});

test('07. IK được tính lại sau micro-locomotion cho cả 3 action bị lỗi ở P5.1', () => {
  const checkPoints = [
    { name: 'bo_place_board', t: 2.0 + 1.4 * 0.62, obj: 'banh_mi_1' },
    { name: 'bo_pick_pitcher', t: 7.0 + 1.4 * 0.54, obj: 'binh_tra_1' },
    { name: 'bo_handover_bread', t: 13.4 + 2.2 * 0.52, obj: 'banh_mi_1' }
  ];
  for (const cp of checkPoints) {
    const fr = AE.evaluateActionsAt(vsPlan, cp.t);
    const ik = fr.actors.bo_sinh_vien.ikRight;
    assert.ok(ik, `Missing IK for ${cp.name}`);
    assert.equal(ik.reachable, true, `${cp.name} phải reachable sau micro-locomotion (dist=${ik.dist}, max=${ik.maxReach})`);
  }
});

test('08. Contact error đạt ngưỡng <= 0.03m cho cả 3 action sau micro-locomotion', () => {
  const fr1 = AE.evaluateActionsAt(vsPlan, 2.0 + 1.4 * 0.62); // bo_place_board
  const e1 = AE.vecDist(fr1.actors.bo_sinh_vien.ikRight.clampedTarget, fr1.objects.banh_mi_1.transform.position);
  assert.ok(e1 <= 0.03, `bo_place_board contact error=${e1}`);

  const fr2 = AE.evaluateActionsAt(vsPlan, 7.0 + 1.4 * 0.54); // bo_pick_pitcher
  const e2 = AE.vecDist(fr2.actors.bo_sinh_vien.ikRight.clampedTarget, fr2.objects.binh_tra_1.transform.position);
  assert.ok(e2 <= 0.03, `bo_pick_pitcher contact error=${e2}`);

  const fr3 = AE.evaluateActionsAt(vsPlan, 13.4 + 2.2 * 0.52); // bo_handover_bread
  const e3 = AE.vecDist(fr3.actors.bo_sinh_vien.ikRight.clampedTarget, fr3.objects.banh_mi_1.transform.position);
  assert.ok(e3 <= 0.03, `bo_handover_bread contact error=${e3}`);
});

test('09. Handover hai actor hoạt động chính xác & không chiếm cùng vị trí đứng', () => {
  const fr = AE.evaluateActionsAt(vsPlan, 13.4 + 2.2 * 0.52);
  const pBo = fr.actors.bo_sinh_vien.transform.position;
  const pChu = fr.actors.chu_xe_om.transform.position;
  assert.ok(Math.hypot(pBo.x - pChu.x, pBo.z - pChu.z) >= 0.42, 'Bo và Chú Tư không được đứng chồng lên nhau');
  assert.equal(fr.actors.bo_sinh_vien.ikRight.reachable, true);
  assert.equal(fr.actors.chu_xe_om.ikRight.reachable, true);
});

test('10. Không phá single-owner state machine xuyên suốt 22s', () => {
  for (let t = 0; t <= 22; t += 0.25) {
    const fr = AE.evaluateActionsAt(vsPlan, t);
    assert.equal(fr.ownershipIntegrity.ok, true);
  }
});

test('11. Không phá hai tay hoạt động song song (bo_take_glass + bo_pick_pitcher)', () => {
  const fr = AE.evaluateActionsAt(vsPlan, 7.9);
  assert.equal(fr.objects.coc_tra_1.owner, 'bo_sinh_vien');
  assert.equal(fr.objects.binh_tra_1.owner, 'bo_sinh_vien');
  assert.equal(fr.objects.coc_tra_1.hand, 'left');
  assert.equal(fr.objects.binh_tra_1.hand, 'right');
});

test('12. Không phá action interruption', () => {
  const intr = {
    episode_id: 'intr_p52',
    assets: { characters: [{ character_id: 'bo', default_transform: { position: { x: 0, y: 0, z: 3 } } }], animals: [], props: [{ prop_id: 'b1', transform: { position: { x: 0.9, y: 0.9, z: 2.8 } } }] },
    scenes: [{
      scene_id: 's0', duration: 5, actions: [
        { action_id: 'a1', actor_id: 'bo', action_type: 'pick_up', start_time: 0, duration: 2.5, target_id: 'b1' },
        { action_id: 'a2', actor_id: 'bo', action_type: 'wave', start_time: 0.8, duration: 1.0, interrupts: ['a1'] }
      ]
    }]
  };
  const p = AE.compileActions(intr);
  const fr = AE.evaluateActionsAt(p, 1.5);
  assert.equal(fr.objects.b1.owner, null);
});

test('13. Không tạo chuyển động thừa cho action không cần tương tác (look_at)', () => {
  const fr = AE.evaluateActionsAt(vsPlan, 0.2);
  assert.equal(fr.metrics.microLocomotion.microLocomotionCount, 0);
});

test('14. Trường hợp bị chặn hoàn toàn bởi vật cản trả BLOCKED_APPROACH diagnostic', () => {
  const tr = { position: { x: 0, y: 0, z: 3.5 }, rotation: { x: 0, y: Math.PI, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
  // Bức tường lớn bao trùm toàn bộ vùng quanh mục tiêu
  const hugeWall = [{ id: 'wall_all', minX: -5, maxX: 5, minZ: -5, maxZ: 5 }];
  const res = AE.computeMicroLocomotion(tr, { x: 0.5, y: 0.9, z: 2.0 }, { hand: 'right', obstacles: hugeWall });
  assert.equal(res.needed, true);
  assert.equal(res.blocked, true);
  assert.equal(res.code, 'BLOCKED_APPROACH');
  assert.equal(res.diagnostic.code, 'BLOCKED_APPROACH');
});

test('15. Diagnostics P5.2 báo đầy đủ 8 trường metrics bắt buộc', () => {
  const fr = AE.evaluateActionsAt(vsPlan, 15.0);
  const m = fr.metrics.microLocomotion;
  for (const k of ['microLocomotionCount', 'microLocomotionDistance', 'microLocomotionDuration', 'ikContactErrorBefore', 'ikContactErrorAfter', 'unreachableCount', 'blockedApproachCount', 'footGroundError']) {
    assert.ok(typeof m[k] === 'number', `Missing numeric metric ${k}`);
  }
  assert.ok(m.microLocomotionCount >= 1);
  assert.ok(m.ikContactErrorAfter <= 0.03);
});

console.log(`\nKẾT QUẢ P5.2 MICRO-LOCOMOTION TESTS: ${passed}/${passed + failed} PASS`);
if (failed > 0) process.exit(1);
