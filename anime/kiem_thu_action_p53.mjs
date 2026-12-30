// BỘ TEST P5.3 — ANGULAR INTERPOLATION & MICRO-LOCOMOTION ANIMATION POLISH (12 TEST CASES)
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

console.log('=== KIỂM THỬ P5.3 — ANGULAR INTERPOLATION & ANIMATION POLISH ===');

test('01. wrapAngleDiff: +π -> -2.3 chọn cung ngắn nhất (+0.8416 rad, không quay -5.44 rad)', () => {
  const diff = AE.wrapAngleDiff(Math.PI, -2.3);
  assert.ok(Math.abs(diff - (2 * Math.PI - Math.PI - 2.3)) < 1e-4);
  assert.ok(Math.abs(diff) < 1.0);
  const mid = AE.lerpAngleShortest(Math.PI, -2.3, 0.5);
  assert.ok(mid < -2.5 || mid > 2.5, `Góc giữa phải nằm quanh biên ±π, nhận được ${mid}`);
});

test('02. wrapAngleDiff: -π -> +2.3 chọn cung ngắn nhất (-0.8416 rad)', () => {
  const diff = AE.wrapAngleDiff(-Math.PI, 2.3);
  assert.ok(Math.abs(diff - (-0.84159265)) < 1e-4);
  const mid = AE.lerpAngleShortest(-Math.PI, 2.3, 0.5);
  assert.ok(Math.abs(mid - 2.7208) < 1e-3);
});

test('03. wrapAngleDiff: +3.0 -> -3.0 đi qua biên ±π với cung ngắn (+0.2832 rad)', () => {
  const diff = AE.wrapAngleDiff(3.0, -3.0);
  assert.ok(Math.abs(diff - (2 * Math.PI - 6.0)) < 1e-4);
  const mid = AE.lerpAngleShortest(3.0, -3.0, 0.5);
  assert.ok(Math.abs(Math.abs(mid) - Math.PI) < 1e-4, `Tại 50% phải đi qua ±π, nhận được ${mid}`);
});

test('04. wrapAngleDiff: -3.0 -> +3.0 đi qua biên ±π với cung ngắn (-0.2832 rad)', () => {
  const diff = AE.wrapAngleDiff(-3.0, 3.0);
  assert.ok(Math.abs(diff - (6.0 - 2 * Math.PI)) < 1e-4);
  const mid = AE.lerpAngleShortest(-3.0, 3.0, 0.5);
  assert.ok(Math.abs(Math.abs(mid) - Math.PI) < 1e-4);
});

test('05. Hai góc giống nhau: diff = 0 và mọi mốc u giữ nguyên góc', () => {
  for (const a of [0, 1.25, -2.5, Math.PI]) {
    assert.equal(AE.wrapAngleDiff(a, a), 0);
    for (const u of [0, 0.25, 0.5, 0.75, 1.0]) {
      assert.ok(Math.abs(AE.wrapAngleDiff(AE.lerpAngleShortest(a, a, u), a)) < 1e-6);
    }
  }
});

test('06. Quay đúng 180 độ (0 -> +π) ổn định & deterministic', () => {
  const d = AE.wrapAngleDiff(0, Math.PI);
  assert.ok(Math.abs(Math.abs(d) - Math.PI) < 1e-6);
  const m50 = AE.lerpAngleShortest(0, Math.PI, 0.5);
  assert.ok(Math.abs(Math.abs(m50) - Math.PI / 2) < 1e-6);
});

test('07. Nội suy đều đặn tại 0%, 25%, 50%, 75%, 100% cho +π -> -2.3', () => {
  const from = Math.PI, to = -2.3;
  const diff = AE.wrapAngleDiff(from, to);
  const samples = [0, 0.25, 0.5, 0.75, 1.0].map(u => AE.lerpAngleShortest(from, to, u));
  for (let i = 0; i < samples.length; i++) {
    const expected = AE.normalizeAngle(from + diff * (i * 0.25));
    assert.ok(Math.abs(AE.wrapAngleDiff(samples[i], expected)) < 1e-6);
  }
});

test('08. Không có discontinuity (bước nhảy góc lớn) khi đi qua biên -π/+π', () => {
  let prev = AE.lerpAngleShortest(3.0, -3.0, 0);
  for (let i = 1; i <= 100; i++) {
    const cur = AE.lerpAngleShortest(3.0, -3.0, i / 100);
    const step = Math.abs(AE.wrapAngleDiff(prev, cur));
    assert.ok(step < 0.01, `Phát hiện bước nhảy góc ${step} rad tại i=${i}`);
    prev = cur;
  }
});

test('09. evaluateMicroStepPose giữ nguyên kết thúc đúng targetYaw & vị trí bước chân', () => {
  const plan = {
    fromPos: { x: 0.19, y: 0, z: 3.23 },
    targetPos: { x: -0.29, y: 0, z: 3.23 },
    fromYaw: Math.PI,
    targetYaw: -2.3,
    stepDistance: 0.48
  };
  const pMid = AE.evaluateMicroStepPose(plan, 0.4);
  const pEnd = AE.evaluateMicroStepPose(plan, 1.0);
  assert.ok(Math.abs(AE.wrapAngleDiff(pMid.yaw, Math.PI)) < 1.0, `Giữa bước Bo không được quay lưng (yaw=${pMid.yaw})`);
  assert.ok(Math.abs(AE.wrapAngleDiff(pEnd.yaw, -2.3)) < 1e-3);
  assert.ok(Math.abs(pEnd.position.x - plan.targetPos.x) < 1e-6);
  assert.ok(Math.abs(pEnd.position.y - plan.targetPos.y) < 1e-6);
  assert.ok(Math.abs(pEnd.position.z - plan.targetPos.z) < 1e-6);
});

test('10. Trong vertical_slice_p5_ban_hang.json, Bo không bao giờ quay lưng qua yaw=0 khi bước tới bình trà (t=7.0..7.5s)', () => {
  for (let t = 7.0; t <= 7.5; t += 0.05) {
    const yaw = AE.evaluateActionsAt(vsPlan, t).actors.bo_sinh_vien.transform.rotation.y;
    const distFromFront = Math.abs(AE.wrapAngleDiff(yaw, Math.PI));
    assert.ok(distFromFront < 1.5, `Bo bị xoay vòng ra phía sau tại t=${t.toFixed(2)}s (yaw=${yaw.toFixed(3)})`);
  }
});

test('11. Contact error và stepDistance của 3 action P5.2 giữ nguyên chính xác (CONTACT_OK <= 0.03m)', () => {
  for (const [t, obj] of [[2.868, 'banh_mi_1'], [7.756, 'binh_tra_1'], [14.544, 'banh_mi_1']]) {
    const fr = AE.evaluateActionsAt(vsPlan, t);
    const ik = fr.actors.bo_sinh_vien.ikRight;
    const err = AE.vecDist(ik.clampedTarget, fr.objects[obj].transform.position);
    assert.equal(ik.reachable, true);
    assert.ok(err <= 0.03, `t=${t} err=${err}`);
  }
});

test('12. Deterministic tuyệt đối cho yaw interpolation theo absoluteTime', () => {
  const y1 = AE.evaluateActionsAt(vsPlan, 7.22).actors.bo_sinh_vien.transform.rotation.y;
  AE.evaluateActionsAt(vsPlan, 19.0);
  const y2 = AE.evaluateActionsAt(vsPlan, 7.22).actors.bo_sinh_vien.transform.rotation.y;
  assert.equal(y1, y2);
});

console.log(`\nKẾT QUẢ P5.3 ANGULAR POLISH TESTS: ${passed}/${passed + failed} PASS`);
if (failed > 0) process.exit(1);
