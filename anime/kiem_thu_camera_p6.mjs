// BỘ TEST P6 — AUTONOMOUS CINEMATIC CAMERA DIRECTOR (28 TEST CASES)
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
const CD = ctx.CameraDirector;
const AE = ctx.ActionEngine;
const EE = ctx.EpisodeEngine;
const SE = ctx.StageEngine;

const vsP6Path = path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p6_camera.json');
const vsP6Raw = fs.readFileSync(vsP6Path, 'utf8');
const vsP6Json = JSON.parse(vsP6Raw);
const actionPlan = AE.compileActions(vsP6Json);
const cameraPlan = CD.compileCameraPlan(vsP6Json, actionPlan);

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`  [PASS] ${name}`); }
  catch (err) { failed++; console.error(`  [FAIL] ${name}: ${err.message}`); }
}

console.log('=== KIỂM THỬ P6 — AUTONOMOUS CINEMATIC CAMERA DIRECTOR ===');

test('01. Đọc đúng camera.shots từ Episode JSON V2 (10 shots qua 2 scene)', () => {
  assert.equal(cameraPlan.ok, true, JSON.stringify(cameraPlan.diagnostics));
  assert.equal(cameraPlan.shots.length, 10);
  assert.equal(cameraPlan.shots[0].type, 'establishing');
  assert.equal(cameraPlan.shots[9].type, 'wide');
});

test('02. Đủ 14 loại shot điện ảnh được đăng ký với cấu hình framing riêng', () => {
  const expected = [
    'wide', 'establishing', 'medium', 'close_up', 'extreme_close_up', 'two_shot',
    'over_the_shoulder', 'reaction', 'tracking', 'insert', 'follow', 'dolly', 'pan', 'tilt'
  ];
  for (const t of expected) {
    assert.ok(CD.shotRegistry.has(t), `Missing shot type: ${t}`);
  }
  assert.equal(CD.shotRegistry.listTypes().length, 14);
});

test('03. Kiểm tra thời gian shot hợp lệ & phát hiện target không tồn tại', () => {
  const bad = {
    episode_id: 'bad_cam',
    assets: { characters: [{ character_id: 'bo' }], animals: [], props: [] },
    scenes: [{
      scene_id: 's0', duration: 5,
      camera: { shots: [{ id: 's1', type: 'medium', start: 0, end: 2, target: 'ghost_actor' }] }
    }]
  };
  const cp = CD.compileCameraPlan(bad);
  assert.equal(cp.ok, false);
  assert.ok(cp.diagnostics.some(d => d.code === 'UNKNOWN_CAMERA_TARGET'));
});

test('04. Target resolution (scene, character, animal, dynamic prop)', () => {
  const fr = AE.evaluateActionsAt(actionPlan, 12.5);
  assert.equal(CD.resolveSubjectInfo('bo_sinh_vien', fr).kind, 'character');
  assert.equal(CD.resolveSubjectInfo('cho_muc', fr).kind, 'animal');
  assert.equal(CD.resolveSubjectInfo('banh_mi_1', fr).kind, 'prop');
  assert.equal(CD.resolveSubjectInfo('scene', fr).kind, 'scene');
});

test('05. Tracking human actor (Chu Tu đi bộ tới quầy: camera di chuyển theo X)', () => {
  const f1 = AE.evaluateActionsAt(actionPlan, 9.7);
  const f2 = AE.evaluateActionsAt(actionPlan, 11.4);
  const c1 = CD.evaluateCameraAt(cameraPlan, 9.7, f1);
  const c2 = CD.evaluateCameraAt(cameraPlan, 11.4, f2);
  assert.notEqual(c1.cam.x, c2.cam.x);
});

test('06. Tracking animal (Cho Muc đi vào quán: camera bám theo X của chó)', () => {
  const f1 = AE.evaluateActionsAt(actionPlan, 12.1);
  const f2 = AE.evaluateActionsAt(actionPlan, 13.4);
  const c1 = CD.evaluateCameraAt(cameraPlan, 12.1, f1);
  const c2 = CD.evaluateCameraAt(cameraPlan, 13.4, f2);
  assert.equal(c1.shot.type, 'tracking');
  assert.ok(c2.cam.x > c1.cam.x, `Camera phải bám theo Chó Mực sang phải (${c1.cam.x} -> ${c2.cam.x})`);
});

test('07. Tracking dynamic prop (Insert bánh mì bám theo tọa độ banh_mi_1)', () => {
  const fr = AE.evaluateActionsAt(actionPlan, 5.5);
  const ev = CD.evaluateCameraAt(cameraPlan, 5.5, fr);
  assert.equal(ev.shot.type, 'insert');
  assert.ok(Math.abs(ev.cam.x - fr.objects.banh_mi_1.transform.position.x) < 0.05);
  assert.ok(ev.cam.f > 2800, 'Insert shot phải dùng ống kính tiêu cự dài');
});

test('08. Two-shot framing giữ cả Bo và Chú Tư trong cùng khung hình', () => {
  const fr = AE.evaluateActionsAt(actionPlan, 14.544);
  const ev = CD.evaluateCameraAt(cameraPlan, 14.544, fr);
  assert.equal(ev.shot.type, 'two_shot');
  const pBo = SE.projectWorldToScreen(fr.actors.bo_sinh_vien.transform.position, ev.cam);
  const pChu = SE.projectWorldToScreen(fr.actors.chu_xe_om.transform.position, ev.cam);
  assert.ok(pBo.visible && pChu.visible);
  assert.ok(pBo.x > 40 && pBo.x < 1040 && pChu.x > 40 && pChu.x < 1040);
});

test('09. OTS (over_the_shoulder) framing lệch vai với yaw khác 0', () => {
  const fr = AE.evaluateActionsAt(actionPlan, 7.6);
  const ev = CD.evaluateCameraAt(cameraPlan, 7.6, fr);
  assert.equal(ev.shot.type, 'over_the_shoulder');
  assert.ok(Math.abs(ev.cam.yaw) > 0.05);
});

test('10. Reaction shot với dialogue & Autonomous Decision Engine', () => {
  const autoPlan = CD.compileCameraPlan(vsP6Json, actionPlan, { forceAutonomous: true });
  assert.equal(autoPlan.ok, true);
  assert.ok(autoPlan.shots.length >= 4);
  assert.ok(autoPlan.shots.some(s => s.type === 'establishing'));
  assert.ok(autoPlan.shots.some(s => s.type === 'two_shot'));
});

test('11. Offscreen dialogue tự chọn reaction shot cho người nghe, không quay chỗ trống', () => {
  const autoPlan = CD.compileCameraPlan(vsP6Json, actionPlan, { forceAutonomous: true });
  const offShot = autoPlan.shots.find(s => s.reason === 'offscreen_dialogue_reaction');
  assert.ok(offShot, 'Autonomous director phải nhận diện offscreen_dialogue');
  assert.equal(offShot.type, 'reaction');
  assert.equal(offShot.target, 'bo_sinh_vien', 'Người nghe Bo phải được quay khi Chú Tư nói offscreen');
});

test('12. Insert shot nhấn mạnh đạo cụ khác biệt rõ ràng với wide shot', () => {
  const fr = AE.evaluateActionsAt(actionPlan, 5.5);
  const ins = CD.evaluateCameraAt(cameraPlan, 5.5, fr);
  const wide = CD.evaluateCameraAt(cameraPlan, 21.0, AE.evaluateActionsAt(actionPlan, 21.0));
  assert.ok(ins.cam.f > wide.cam.f * 2.0);
  assert.ok(ins.cam.z > wide.cam.z + 1.5);
});

test('13. Dolly interpolation thay đổi Z liên tục theo thời gian', () => {
  const f1 = AE.evaluateActionsAt(actionPlan, 18.5);
  const f2 = AE.evaluateActionsAt(actionPlan, 19.8);
  const c1 = CD.evaluateCameraAt(cameraPlan, 18.5, f1);
  const c2 = CD.evaluateCameraAt(cameraPlan, 19.8, f2);
  assert.equal(c1.shot.type, 'dolly');
  assert.ok(c2.cam.z < c1.cam.z - 0.2, `dolly_out phải lùi Z (${c1.cam.z} -> ${c2.cam.z})`);
});

test('14. Pan interpolation xoay yaw & quét ngang liên tục', () => {
  const sh = { type: 'pan', target: 'bo_sinh_vien', movement: 'pan_right' };
  const fr = AE.evaluateActionsAt(actionPlan, 3.0);
  const a = CD.computeShotCamera(sh, 0.0, fr);
  const b = CD.computeShotCamera(sh, 1.0, fr);
  assert.ok(b.cam.yaw > a.cam.yaw + 0.1);
});

test('15. Tilt interpolation thay đổi pitch & horizon liên tục', () => {
  const sh = { type: 'tilt', target: 'bo_sinh_vien', movement: 'tilt_up' };
  const fr = AE.evaluateActionsAt(actionPlan, 3.0);
  const a = CD.computeShotCamera(sh, 0.0, fr);
  const b = CD.computeShotCamera(sh, 1.0, fr);
  assert.ok(b.cam.y > a.cam.y + 0.3 && b.cam.pitch > a.cam.pitch + 0.1);
});

test('16. Shortest-arc rotation trong transition không quay vòng qua biên ±π', () => {
  const cA = SE.createCameraState({ yaw: 3.0 });
  const cB = SE.createCameraState({ yaw: -3.0 });
  const mid = CD.interpolateCamera(cA, cB, 0.5, { curve: 'linear' });
  assert.ok(Math.abs(Math.abs(mid.yaw) - Math.PI) < 1e-3);
});

test('17. 180-degree rule phát hiện & hiệu chỉnh khi camera vượt trục tương tác', () => {
  const pA = { x: 0, y: 0, z: 3 }, pB = { x: 1, y: 0, z: 3 };
  const side0 = CD.computeAxisSide(pA, pB, { x: 0.5, y: 1.3, z: 0.5 });
  const crossedCam = { x: 0.5, y: 1.3, z: 5.5 };
  const res = CD.enforce180DegreeRule(crossedCam, pA, pB, side0);
  assert.equal(res.violated, true);
  assert.equal(res.corrected, true);
  assert.equal(CD.computeAxisSide(pA, pB, res.cam), side0);
});

test('18. Screen direction continuity nhất quán cho Chó Mực đi sang phải', () => {
  const f1 = AE.evaluateActionsAt(actionPlan, 12.2);
  const f2 = AE.evaluateActionsAt(actionPlan, 13.2);
  const cam = CD.evaluateCameraAt(cameraPlan, 12.5, f1).cam;
  const dir = CD.computeScreenDirection(f1.animals.cho_muc.transform.position, f2.animals.cho_muc.transform.position, cam);
  assert.equal(dir, 1);
});

test('19. Smooth transition không teleport camera giữa các shot cùng scene', () => {
  const fr = AE.evaluateActionsAt(actionPlan, 2.35);
  const tStart = CD.evaluateCameraAt(cameraPlan, 2.19, fr).cam;
  const tMid = CD.evaluateCameraAt(cameraPlan, 2.40, fr).cam;
  const tEnd = CD.evaluateCameraAt(cameraPlan, 2.70, fr).cam;
  assert.ok(Math.hypot(tMid.z - tStart.z, tMid.x - tStart.x) < Math.hypot(tEnd.z - tStart.z, tEnd.x - tStart.x) + 0.2);
});

test('20. Absolute-time deterministic 100% (chunk-safe)', () => {
  const fr = AE.evaluateActionsAt(actionPlan, 14.544);
  const a = CD.evaluateCameraAt(cameraPlan, 14.544, fr);
  CD.evaluateCameraAt(cameraPlan, 1.0, AE.evaluateActionsAt(actionPlan, 1.0));
  CD.evaluateCameraAt(cameraPlan, 21.0, AE.evaluateActionsAt(actionPlan, 21.0));
  const b = CD.evaluateCameraAt(cameraPlan, 14.544, fr);
  assert.deepEqual(a.cam, b.cam);
});

test('21. Safe-area validation 9:16 kiểm tra subject bounds & face bounds', () => {
  const fr = AE.evaluateActionsAt(actionPlan, 3.0);
  const ev = CD.evaluateCameraAt(cameraPlan, 3.0, fr);
  assert.equal(ev.safeArea.ok, true, JSON.stringify(ev.safeArea.violations));
  assert.ok(ev.safeArea.subjectBounds.length >= 1);
});

test('22. Camera target bị mất có fallback an toàn về scene (fallbackCount = 1)', () => {
  const sh = { type: 'medium', target: 'deleted_actor_999' };
  const res = CD.computeShotCamera(sh, 0.5, AE.evaluateActionsAt(actionPlan, 3.0));
  assert.equal(res.fallbackUsed, true);
  assert.ok(Number.isFinite(res.cam.x) && Number.isFinite(res.cam.z));
});

test('23. Camera chống xuyên vật cản tĩnh (wall/counter collision guard)', () => {
  const wall = [{ min: { x: -2, y: 0, z: -1.2 }, max: { x: 2, y: 3, z: -0.8 } }];
  const camInside = SE.createCameraState({ x: 0, y: 1.3, z: -1.0 });
  const safe = CD.guardCameraObstacles(camInside, wall, 0.30);
  assert.equal(safe.collision_adjusted, true);
  assert.ok(safe.z <= -1.49);
});

test('24. Shot transition không gây camera roll/tilt bất thường (tilt === 0)', () => {
  for (let t = 0; t <= 22; t += 0.5) {
    const ev = CD.evaluateCameraAt(cameraPlan, t, AE.evaluateActionsAt(actionPlan, t));
    assert.equal(ev.cam.tilt, 0, `Roll/tilt khác 0 tại t=${t}`);
  }
});

test('25. Quy tắc ưu tiên lens: focal_length > fov > shot default & metadata focus_distance', () => {
  const l1 = CD.resolveLens({ focal_length: 50, fov: 90, focus_distance: 2.5 }, CD.shotRegistry.get('medium'));
  assert.equal(l1.source, 'focal_length');
  assert.equal(l1.focal_length, 50);
  assert.equal(l1.focus_distance, 2.5);
  assert.equal(l1.optical_dof_supported, false);
  const l2 = CD.resolveLens({ fov: 60 }, CD.shotRegistry.get('medium'));
  assert.equal(l2.source, 'fov');
  assert.ok(Math.abs(l2.fov_deg - 60) < 0.2);
});

test('26. Episode JSON V2 Validator chấp nhận vertical_slice_p6_camera.json sạch sẽ', () => {
  const comp = EE.compileInput(vsP6Json);
  assert.equal(comp.ok, true, JSON.stringify(comp.validation?.errors || []));
});

test('27. Không phá ActionEngine P5 & StageEngine integration', () => {
  const fr = AE.evaluateActionsAt(actionPlan, 14.544);
  assert.equal(fr.ownershipIntegrity.ok, true);
  assert.equal(fr.metrics.microLocomotion.unreachableCount, 0);
});

test('28. Performance camera evaluation < 2 ms/frame trên CPU', () => {
  const fr = AE.evaluateActionsAt(actionPlan, 14.0);
  const t0 = performance.now();
  for (let i = 0; i < 100; i++) CD.evaluateCameraAt(cameraPlan, (i % 22) + 0.1, fr);
  const avg = (performance.now() - t0) / 100;
  assert.ok(avg < 2.0, `Camera eval quá chậm: ${avg.toFixed(3)} ms`);
});

console.log(`\nKẾT QUẢ P6 CAMERA DIRECTOR TESTS: ${passed}/${passed + failed} PASS`);
if (failed > 0) process.exit(1);
