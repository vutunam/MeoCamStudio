// KIỂM THỬ P6.1 — FULL 3D CAMERA PROJECTION STABILIZATION (26 test cases)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const html = fs.readFileSync(path.join(ROOT, 'anime', 'phim.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);

const sandbox = {
  console, Math, Date, JSON, Number, String, Boolean, Array, Object, Map, Set, RegExp, Error, TypeError, RangeError,
  Float32Array, Int32Array, Uint8Array, Uint16Array, Uint32Array, ArrayBuffer, DataView, Promise,
  parseInt, parseFloat, isNaN, isFinite,
  performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
  document: {
    createElement: () => ({ width: 1080, height: 1920, getContext: () => ({}) }),
    getElementById: () => null,
    querySelector: () => null
  },
  Path2D: class Path2D {},
  location: { search: '' },
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {}
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

for (const rel of scripts) {
  const full = path.join(ROOT, 'anime', rel);
  const code = fs.readFileSync(full, 'utf8');
  vm.runInContext(code, sandbox, { filename: rel });
}

const SE = sandbox.StageEngine;
const CD = sandbox.CameraDirector;
const AE = sandbox.ActionEngine;
const EE = sandbox.EpisodeEngine;
const DEG = Math.PI / 180;

const ep = JSON.parse(fs.readFileSync(path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p6_camera.json'), 'utf8'));
const compiled = EE.compileEpisodeV2(ep);
const ir = compiled.canonicalIR;
const actionPlan = AE.compileActions(ir);
const camPlan = CD.compileCameraPlan(ep, actionPlan);

function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function det3(M) {
  // M column-major: col0=[0,1,2], col1=[3,4,5], col2=[6,7,8]
  return M[0] * (M[4] * M[8] - M[5] * M[7])
       - M[3] * (M[1] * M[8] - M[2] * M[7])
       + M[6] * (M[1] * M[5] - M[2] * M[4]);
}
function allFinite(arr) {
  for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) return false;
  return true;
}

const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// 1. Yaw = 0°
t('01. Camera yaw = 0° (identity CM, forward=+Z, right=+X, up=+Y)', () => {
  const cam = SE.createCameraState({ x: 0, y: 1.4, z: 0, yaw: 0, pitch: 0 });
  assert.ok(Math.abs(cam.basis.forward[2] - 1) < 1e-6);
  assert.ok(Math.abs(cam.basis.right[0] - 1) < 1e-6);
  assert.ok(Math.abs(cam.basis.up[1] - 1) < 1e-6);
  const p = SE.worldToCamera({ x: 1, y: 2.4, z: 5 }, cam);
  assert.ok(Math.abs(p.x - 1) < 1e-5 && Math.abs(p.y - 1) < 1e-5 && Math.abs(p.z - 5) < 1e-5);
});

// 2. Yaw = 90°
t('02. Camera yaw = 90° (nhìn về +X, right=-Z, không roll)', () => {
  const cam = SE.createCameraState({ x: 0, y: 1.4, z: 0, yaw: 90 * DEG, pitch: 0 });
  assert.ok(Math.abs(cam.basis.forward[0] - 1) < 1e-5 && Math.abs(cam.basis.forward[2]) < 1e-5);
  assert.ok(Math.abs(cam.basis.right[2] + 1) < 1e-5);
  assert.ok(Math.abs(cam.basis.up[1] - 1) < 1e-5);
  const sp = SE.projectWorldToScreen({ x: 4, y: 1.4, z: 0 }, cam);
  assert.ok(sp.visible && Math.abs(sp.x - 540) < 1 && Math.abs(sp.y - cam.hor) < 1);
});

// 3. Yaw = 180°
t('03. Camera yaw = 180° (nhìn ngược về -Z, right=-X)', () => {
  const cam = SE.createCameraState({ x: 0, y: 1.4, z: 5, yaw: 180 * DEG, pitch: 0 });
  assert.ok(Math.abs(cam.basis.forward[2] + 1) < 1e-5);
  assert.ok(Math.abs(cam.basis.right[0] + 1) < 1e-5);
  const sp = SE.projectWorldToScreen({ x: 0, y: 1.4, z: 1 }, cam);
  assert.ok(sp.visible && Math.abs(sp.depth_z - 4) < 1e-3 && Math.abs(sp.x - 540) < 1);
});

// 4. Yaw = 270° (-90°)
t('04. Camera yaw = 270° / -90° (nhìn về -X, right=+Z)', () => {
  const cam = SE.createCameraState({ x: 4, y: 1.4, z: 0, yaw: 270 * DEG, pitch: 0 });
  assert.ok(Math.abs(cam.basis.forward[0] + 1) < 1e-5);
  assert.ok(Math.abs(cam.basis.right[2] - 1) < 1e-5);
  const sp = SE.projectWorldToScreen({ x: 0, y: 1.4, z: 0 }, cam);
  assert.ok(sp.visible && Math.abs(sp.depth_z - 4) < 1e-3 && Math.abs(sp.x - 540) < 1);
});

// 5. Pitch = +30°
t('05. Camera pitch = +30° (ngẩng lên, forward.y = +sin 30°)', () => {
  const cam = SE.createCameraState({ x: 0, y: 1.0, z: 0, yaw: 0, pitch: 30 * DEG });
  assert.ok(Math.abs(cam.basis.forward[1] - 0.5) < 1e-5);
  const ptOnAxis = { x: 0, y: 1.0 + 4 * Math.sin(30 * DEG), z: 4 * Math.cos(30 * DEG) };
  const sp = SE.projectWorldToScreen(ptOnAxis, cam);
  assert.ok(sp.visible && Math.abs(sp.x - 540) < 1 && Math.abs(sp.y - cam.hor) < 1);
});

// 6. Pitch = -30°
t('06. Camera pitch = -30° (cúi xuống, forward.y = -sin 30°)', () => {
  const cam = SE.createCameraState({ x: 0, y: 3.0, z: 0, yaw: 0, pitch: -30 * DEG });
  assert.ok(Math.abs(cam.basis.forward[1] + 0.5) < 1e-5);
  const ptOnAxis = { x: 0, y: 3.0 - 4 * Math.sin(30 * DEG), z: 4 * Math.cos(30 * DEG) };
  const sp = SE.projectWorldToScreen(ptOnAxis, cam);
  assert.ok(sp.visible && Math.abs(sp.x - 540) < 1 && Math.abs(sp.y - cam.hor) < 1);
});

// 7. Pitch = +60°
t('07. Camera pitch = +60° (góc thấp nhìn lên cao)', () => {
  const cam = SE.createCameraState({ x: 0, y: 0.3, z: 0, yaw: 0, pitch: 60 * DEG });
  assert.ok(Math.abs(cam.basis.forward[1] - Math.sin(60 * DEG)) < 1e-5);
  const pt = { x: 0, y: 0.3 + 3 * Math.sin(60 * DEG), z: 3 * Math.cos(60 * DEG) };
  const sp = SE.projectWorldToScreen(pt, cam);
  assert.ok(sp.visible && Math.abs(sp.y - cam.hor) < 1.5);
});

// 8. Pitch = -60°
t('08. Camera pitch = -60° (góc cao nhìn xuống đất)', () => {
  const cam = SE.createCameraState({ x: 0, y: 4.5, z: 0, yaw: 0, pitch: -60 * DEG });
  assert.ok(Math.abs(cam.basis.forward[1] + Math.sin(60 * DEG)) < 1e-5);
  const pt = { x: 0, y: 4.5 - 3 * Math.sin(60 * DEG), z: 3 * Math.cos(60 * DEG) };
  const sp = SE.projectWorldToScreen(pt, cam);
  assert.ok(sp.visible && Math.abs(sp.y - cam.hor) < 1.5);
});

// 9. Combined yaw & pitch
t('09. Camera kết hợp yaw + pitch (trực chuẩn, det=+1, không roll)', () => {
  const cam = SE.createCameraState({ x: 2, y: 2.8, z: 1, yaw: 135 * DEG, pitch: -25 * DEG });
  const { right, up, forward } = cam.basis;
  assert.ok(Math.abs(dot3(right, up)) < 1e-6);
  assert.ok(Math.abs(dot3(right, forward)) < 1e-6);
  assert.ok(Math.abs(dot3(up, forward)) < 1e-6);
  assert.ok(Math.abs(right[1]) < 1e-6, 'Không tạo camera roll (right.y === 0)');
  assert.ok(Math.abs(det3(cam.CM) - 1) < 1e-5, 'det(CM) phải bằng +1 (không lật trục)');
});

// 10. Front view of character
t('10. Camera nhìn nhân vật từ phía trước (front view)', () => {
  const target = { x: 0.2, y: 1.4, z: 3.1 };
  const cam = SE.createCameraState({ x: 0.2, y: 1.4, z: 0.1, look_at: target });
  assert.ok(Math.abs(cam.yaw) < 1e-4 && Math.abs(cam.pitch) < 1e-4);
  const sp = SE.projectWorldToScreen(target, cam);
  assert.ok(sp.visible && Math.abs(sp.x - 540) < 1 && Math.abs(sp.y - cam.hor) < 1);
});

// 11. Rear view of character
t('11. Camera nhìn nhân vật từ phía sau (rear view, yaw ≈ π)', () => {
  const target = { x: 0.2, y: 1.4, z: 3.1 };
  const cam = SE.createCameraState({ x: 0.2, y: 1.4, z: 6.1, look_at: target });
  assert.ok(Math.abs(Math.abs(cam.yaw) - Math.PI) < 1e-4);
  const sp = SE.projectWorldToScreen(target, cam);
  assert.ok(sp.visible && Math.abs(sp.x - 540) < 1 && Math.abs(sp.y - cam.hor) < 1);
});

// 12. Left side view of character
t('12. Camera nhìn nhân vật từ bên trái (left side view, yaw ≈ +90°)', () => {
  const target = { x: 0.2, y: 1.4, z: 3.1 };
  const cam = SE.createCameraState({ x: -2.8, y: 1.4, z: 3.1, look_at: target });
  assert.ok(Math.abs(cam.yaw - Math.PI / 2) < 1e-4);
  const sp = SE.projectWorldToScreen(target, cam);
  assert.ok(sp.visible && Math.abs(sp.x - 540) < 1 && Math.abs(sp.depth_z - 3.0) < 1e-3);
});

// 13. Right side view of character
t('13. Camera nhìn nhân vật từ bên phải (right side view, yaw ≈ -90°)', () => {
  const target = { x: 0.2, y: 1.4, z: 3.1 };
  const cam = SE.createCameraState({ x: 3.2, y: 1.4, z: 3.1, look_at: target });
  assert.ok(Math.abs(cam.yaw + Math.PI / 2) < 1e-4);
  const sp = SE.projectWorldToScreen(target, cam);
  assert.ok(sp.visible && Math.abs(sp.x - 540) < 1 && Math.abs(sp.depth_z - 3.0) < 1e-3);
});

// 14. OTS Left
t('14. Camera OTS trái (đặt sau vai trái fg, hướng nhìn 3D về bg)', () => {
  const af = AE.evaluateActionsAt(actionPlan, 6.0);
  const res = CD.computeShotCamera({ type: 'over_the_shoulder', target: 'bo_sinh_vien', secondary_target: 'chu_xe_om', ots_side: 'left' }, 0.5, af, null);
  assert.ok(Math.abs(res.cam.yaw) > 0.05, 'OTS trái phải có yaw 3D thực tế');
  const bgPos = af.actors.bo_sinh_vien.transform.position;
  const spBg = SE.projectWorldToScreen({ x: bgPos.x, y: 1.4, z: bgPos.z }, res.cam);
  assert.ok(spBg.visible && spBg.x > 100 && spBg.x < 980, 'Chủ thể đối diện phải nằm trong khung hình');
});

// 15. OTS Right
t('15. Camera OTS phải (đặt sau vai phải fg, góc nhìn khác biệt rõ với OTS trái)', () => {
  const af = AE.evaluateActionsAt(actionPlan, 6.0);
  const left = CD.computeShotCamera({ type: 'over_the_shoulder', target: 'bo_sinh_vien', secondary_target: 'chu_xe_om', ots_side: 'left' }, 0.5, af, null);
  const right = CD.computeShotCamera({ type: 'over_the_shoulder', target: 'bo_sinh_vien', secondary_target: 'chu_xe_om', ots_side: 'right' }, 0.5, af, null);
  const posDiff = Math.hypot(right.cam.x - left.cam.x, right.cam.z - left.cam.z);
  assert.ok(posDiff > 0.5, `OTS trái và phải phải ở hai bên vai khác nhau (diff=${posDiff.toFixed(2)}m)`);
  assert.ok(Math.abs(right.cam.yaw - left.cam.yaw) > 0.15, 'Yaw của OTS trái và phải phải khác biệt rõ');
});

// 16. Camera Pan
t('16. Camera pan (xoay yaw thực tế, điểm tĩnh trượt ngang rõ rệt trên màn hình)', () => {
  const af = AE.evaluateActionsAt(actionPlan, 4.0);
  const s0 = CD.computeShotCamera({ type: 'pan', target: 'bo_sinh_vien', movement: 'pan_right', pan_angle: 0.6 }, 0.0, af, null);
  const s1 = CD.computeShotCamera({ type: 'pan', target: 'bo_sinh_vien', movement: 'pan_right', pan_angle: 0.6 }, 1.0, af, null);
  assert.ok(s1.cam.yaw - s0.cam.yaw > 0.55);
  const p = { x: 0.2, y: 1.4, z: 3.1 };
  const p0 = SE.projectWorldToScreen(p, s0.cam);
  const p1 = SE.projectWorldToScreen(p, s1.cam);
  assert.ok(p0.x - p1.x > 250, 'Khi pan sang phải, vật cố định phải trượt sang trái trên màn hình');
});

// 17. Camera Tilt
t('17. Camera tilt (xoay pitch thực tế, điểm tĩnh trượt dọc rõ rệt trên màn hình)', () => {
  const af = AE.evaluateActionsAt(actionPlan, 4.0);
  const s0 = CD.computeShotCamera({ type: 'tilt', target: 'bo_sinh_vien', movement: 'tilt_up', tilt_angle: 0.5 }, 0.0, af, null);
  const s1 = CD.computeShotCamera({ type: 'tilt', target: 'bo_sinh_vien', movement: 'tilt_up', tilt_angle: 0.5 }, 1.0, af, null);
  assert.ok(s1.cam.pitch - s0.cam.pitch > 0.45);
  const p = { x: 0.2, y: 1.4, z: 3.1 };
  const p0 = SE.projectWorldToScreen(p, s0.cam);
  const p1 = SE.projectWorldToScreen(p, s1.cam);
  assert.ok(p1.y - p0.y > 200, 'Khi tilt ngẩng lên, vật cố định phải trượt xuống dưới trên màn hình');
});

// 18. Tracking human actor
t('18. Camera tracking nhân vật (bám world transform Chú Tư)', () => {
  const afA = AE.evaluateActionsAt(actionPlan, 9.7);
  const afB = AE.evaluateActionsAt(actionPlan, 11.4);
  const cA = CD.computeShotCamera({ type: 'follow', target: 'chu_xe_om', tracking_target: 'chu_xe_om' }, 0.2, afA, null);
  const cB = CD.computeShotCamera({ type: 'follow', target: 'chu_xe_om', tracking_target: 'chu_xe_om' }, 0.8, afB, null);
  const spA = SE.projectWorldToScreen(afA.actors.chu_xe_om.transform.position, cA.cam);
  const spB = SE.projectWorldToScreen(afB.actors.chu_xe_om.transform.position, cB.cam);
  assert.ok(spA.visible && spB.visible);
  assert.ok(Math.abs(cB.cam.x - cA.cam.x) > 0.2, 'Camera follow phải dịch theo world transform của Chú Tư');
});

// 19. Tracking animal
t('19. Camera tracking động vật (bám world transform Chó Mực)', () => {
  const afA = AE.evaluateActionsAt(actionPlan, 12.1);
  const afB = AE.evaluateActionsAt(actionPlan, 13.4);
  const cA = CD.computeShotCamera({ type: 'tracking', target: 'cho_muc', tracking_target: 'cho_muc' }, 0.1, afA, null);
  const cB = CD.computeShotCamera({ type: 'tracking', target: 'cho_muc', tracking_target: 'cho_muc' }, 0.9, afB, null);
  assert.ok(cB.cam.x > cA.cam.x + 0.1);
});

// 20. Tracking dynamic prop
t('20. Camera tracking dynamic prop (bám world transform banh_mi_1)', () => {
  const af = AE.evaluateActionsAt(actionPlan, 5.2);
  const prop = af.objects.banh_mi_1;
  const res = CD.computeShotCamera({ type: 'insert', target: 'banh_mi_1', tracking_target: 'banh_mi_1' }, 0.5, af, null);
  const sp = SE.projectWorldToScreen(prop.transform.position, res.cam);
  assert.ok(sp.visible && Math.abs(sp.x - 540) < 30);
});

// 21. Character (SDF ray) & Environment (PV mesh) projection sync
t('21. Character (FS1 SDF ray) và Environment (PV mesh) đồng bộ projection tuyệt đối', () => {
  const angles = [
    [0, 0], [45 * DEG, -15 * DEG], [90 * DEG, 20 * DEG], [180 * DEG, -30 * DEG], [-120 * DEG, 35 * DEG]
  ];
  const worldPt = { x: 0.45, y: 1.55, z: 3.25 };
  for (const [yaw, pitch] of angles) {
    const cam = SE.createCameraState({
      x: worldPt.x - Math.sin(yaw) * Math.cos(pitch) * 3.5,
      y: worldPt.y - Math.sin(pitch) * 3.5,
      z: worldPt.z - Math.cos(yaw) * Math.cos(pitch) * 3.5,
      yaw, pitch
    });
    // 1. PV chiếu worldPt ra pixel (fx, fy)
    const sp = SE.projectWorldToScreen(worldPt, cam);
    // 2. FS1 tạo tia rdc từ pixel (fx, fy) rồi nhân transpose(CM)
    const rx = (sp.x - cam.viewport.width * 0.5) / cam.f;
    const ry = -(sp.y - cam.hor) / cam.f;
    const rz = 1.0;
    const len = Math.hypot(rx, ry, rz);
    const rdc = [rx / len, ry / len, rz / len];
    const M = cam.CM; // col0=[r0,u0,f0], col1=[r1,u1,f1], col2=[r2,u2,f2]
    // transpose(CM) * rdc = rdc[0]*right + rdc[1]*up + rdc[2]*forward
    const rdWorld = [
      M[0] * rdc[0] + M[1] * rdc[1] + M[2] * rdc[2],
      M[3] * rdc[0] + M[4] * rdc[1] + M[5] * rdc[2],
      M[6] * rdc[0] + M[7] * rdc[1] + M[8] * rdc[2]
    ];
    // So sánh với hướng thực từ cam tới worldPt
    const dx = worldPt.x - cam.x, dy = worldPt.y - cam.y, dz = worldPt.z - cam.z;
    const dLen = Math.hypot(dx, dy, dz);
    const expected = [dx / dLen, dy / dLen, dz / dLen];
    const cosErr = dot3(rdWorld, expected);
    assert.ok(cosErr > 0.99999, `Mismatch giữa PV và FS1 tại yaw=${yaw.toFixed(2)}, pitch=${pitch.toFixed(2)}: cos=${cosErr}`);
  }
});

// 22. Depth occlusion invariance across rotation
t('22. Depth occlusion (ray_distance = distance(CAM, P)) chính xác khi camera xoay 360°', () => {
  const counter = { x: 0, y: 1.0, z: 2.5 };
  const charBehind = { x: 0, y: 1.0, z: 3.5 };
  // Từ phía trước (z=0, yaw=0): counter gần hơn charBehind -> counter che charBehind
  const camFront = SE.createCameraState({ x: 0, y: 1.3, z: 0, look_at: counter });
  const cFront = SE.worldToCamera(counter, camFront);
  const bFront = SE.worldToCamera(charBehind, camFront);
  assert.ok(cFront.ray_distance < bFront.ray_distance);
  // Từ phía sau (z=6, yaw=180°): charBehind gần hơn counter -> charBehind che counter!
  const camRear = SE.createCameraState({ x: 0, y: 1.3, z: 6, look_at: charBehind });
  const cRear = SE.worldToCamera(counter, camRear);
  const bRear = SE.worldToCamera(charBehind, camRear);
  assert.ok(bRear.ray_distance < cRear.ray_distance);
});

// 23. Safe-area after camera rotation
t('23. Safe-area 9:16 dùng phép chiếu 3D mới sau khi xoay camera', () => {
  const subject = { id: 'bo_sinh_vien', kind: 'character', position: { x: 0, y: 0, z: 3 }, height: 1.72, width: 0.56, depth: 0.36, faceY: 1.44 };
  // Camera xoay lệch 45° ra khỏi nhân vật -> nhân vật phải báo vi phạm safe-area / offscreen
  const camAway = SE.createCameraState({ x: 0, y: 1.4, z: 0, yaw: 65 * DEG, pitch: 0 });
  const saAway = CD.evaluateSafeArea916(camAway, [subject]);
  assert.equal(saAway.ok, false, 'Safe-area phải phát hiện chủ thể bị lệch khỏi khung hình khi xoay camera');
  // Camera nhìn trực diện từ phía sau vào đúng nhân vật -> safe-area OK
  const camRear = SE.createCameraState({ x: 0, y: 1.4, z: 6.5, look_at: { x: 0, y: 1.1, z: 3 } });
  const saRear = CD.evaluateSafeArea916(camRear, [subject]);
  assert.equal(saRear.ok, true, 'Safe-area phải OK khi rear-view nhìn đúng vào nhân vật');
});

// 24. Deterministic at same timestamp
t('24. Deterministic 100% khi đánh giá cùng timestamp (matrices + projected coords)', () => {
  const af = AE.evaluateActionsAt(actionPlan, 6.25);
  const r1 = CD.evaluateCameraAt(camPlan, 6.25, af);
  const r2 = CD.evaluateCameraAt(camPlan, 6.25, af);
  assert.deepEqual([...r1.cam.CM], [...r2.cam.CM]);
  assert.deepEqual([...r1.cam.viewMatrix], [...r2.cam.viewMatrix]);
  assert.deepEqual([...r1.cam.projMatrix], [...r2.cam.projMatrix]);
  assert.deepEqual([...r1.cam.viewProjMatrix], [...r2.cam.viewProjMatrix]);
});

// 25. No NaN / Infinity in matrices or projected coordinates
t('25. Không phát sinh NaN/Infinity trong matrix hoặc projected coords kể cả edge cases', () => {
  const edgeCams = [
    SE.createCameraState({ x: 0, y: 0, z: 0, yaw: 0, pitch: 89 * DEG }),
    SE.createCameraState({ x: 0, y: 0, z: 0, yaw: 0, pitch: -89 * DEG }),
    SE.createCameraState({ x: 1, y: 2, z: 3, look_at: { x: 1, y: 2, z: 3 } }), // trùng cam & target
    SE.createCameraState({ x: NaN, y: Infinity, z: -Infinity, f: NaN, yaw: NaN, pitch: NaN })
  ];
  for (const cam of edgeCams) {
    assert.ok(allFinite(cam.CM), 'CM chứa giá trị không hữu hạn');
    assert.ok(allFinite(cam.viewMatrix), 'viewMatrix chứa giá trị không hữu hạn');
    assert.ok(allFinite(cam.projMatrix), 'projMatrix chứa giá trị không hữu hạn');
    assert.ok(allFinite(cam.viewProjMatrix), 'viewProjMatrix chứa giá trị không hữu hạn');
    const sp = SE.projectWorldToScreen({ x: 0, y: 1.4, z: 3 }, cam);
    assert.ok(Number.isFinite(sp.x) && Number.isFinite(sp.y) && Number.isFinite(sp.depth_z));
  }
});

// 26. Shader integration check across Phong, Nguoi3D, VeVat
t('26. Tích hợp uniform mat3 CM đồng nhất trên cả Phong, Nguoi3D và VeVat', () => {
  const phongSrc = fs.readFileSync(path.join(ROOT, 'anime', 'phong.js'), 'utf8');
  const nguoiSrc = fs.readFileSync(path.join(ROOT, 'anime', 'nguoi3d.js'), 'utf8');
  const camTaySrc = fs.readFileSync(path.join(ROOT, 'anime', 'cam_tay.js'), 'utf8');
  assert.ok(phongSrc.includes('uniform mat3 CM') && phongSrc.includes('CM*(w-CAM)'), 'phong.js PV thiếu CM');
  assert.ok(nguoiSrc.includes('YAW,TM,HM,CM') && nguoiSrc.includes('transpose(CM)*rd'), 'nguoi3d.js FS1 thiếu transpose(CM)*rd');
  assert.ok(camTaySrc.includes("U('CM')"), 'cam_tay.js VeVat thiếu uniformMatrix3fv CM');
});

let pass = 0;
console.log('=== KIỂM THỬ P6.1 — FULL 3D CAMERA PROJECTION STABILIZATION ===');
for (const { name, fn } of tests) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    pass++;
  } catch (err) {
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}
console.log(`\nKẾT QUẢ P6.1 FULL 3D CAMERA TESTS: ${pass}/${tests.length} PASS`);
if (pass !== tests.length) process.exit(1);
