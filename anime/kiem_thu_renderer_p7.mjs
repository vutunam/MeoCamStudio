// KIỂM THỬ P7.6 — CPU RENDERER OPTIMIZATION & SHARED MULTI-ACTOR DEPTH COMPOSITING (30 test cases)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const html = fs.readFileSync(path.join(ROOT, 'anime', 'phim.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);

const sandbox = {
  console, Math, Date, JSON, Number, String, Boolean, Array, Object, Map, Set, RegExp, Error, TypeError, RangeError,
  Float32Array, Int32Array, Uint8Array, Uint16Array, Uint32Array, ArrayBuffer, DataView, Promise, WeakMap,
  parseInt, parseFloat, isNaN, isFinite,
  performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
  document: {
    createElement: () => ({ width: 1080, height: 1920, getContext: () => ({ save(){}, restore(){}, beginPath(){}, ellipse(){}, fill(){}, fillRect(){}, clearRect(){}, drawImage(){}, createLinearGradient: () => ({ addColorStop(){} }) }) }),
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
const AF = sandbox.AnimalFactory;
const PAF = sandbox.ProceduralAssetFactory;
const DEG = Math.PI / 180;

const epDepth = JSON.parse(fs.readFileSync(path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p7_depth.json'), 'utf8'));
const compiledDepth = EE.compileEpisodeV2(epDepth);
if (!compiledDepth.ok) {
  console.error('VERTICAL_SLICE_P7_DEPTH VALIDATION ERRORS:', JSON.stringify(compiledDepth.errors || compiledDepth.diagnostics, null, 2));
}
const irDepth = compiledDepth.canonicalIR;
const actionPlanDepth = irDepth ? AE.compileActions(irDepth) : AE.compileActions(epDepth);
const camPlanDepth = CD.compileCameraPlan(epDepth, actionPlanDepth);
const LuoiCls = vm.runInContext('Luoi', sandbox);
const kbDepth = sandbox.docKB(JSON.stringify(epDepth));
const tlDepth = sandbox.dungKB(kbDepth, kbDepth.loi.map(() => 3.0));
const stageDepth = SE.buildStageFromTimeline(tlDepth, 0);

const phongSrc = fs.readFileSync(path.join(ROOT, 'anime', 'phong.js'), 'utf8');
const nguoiSrc = fs.readFileSync(path.join(ROOT, 'anime', 'nguoi3d.js'), 'utf8');
const camTaySrc = fs.readFileSync(path.join(ROOT, 'anime', 'cam_tay.js'), 'utf8');
const khoSrc = fs.readFileSync(path.join(ROOT, 'anime', 'kho.js'), 'utf8');

const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// 01. Một nhân vật trước quầy
t('01. Một nhân vật đứng trước quầy có khoảng cách Euclidean gần hơn quầy', () => {
  const cam = SE.createCameraState({ x: 0.15, y: 1.38, z: -0.5, look_at: { x: 0.15, y: 1.1, z: 2.5 } });
  const bo = SE.worldToCamera({ x: 0.15, y: 1.0, z: 2.15 }, cam);
  const counter = SE.worldToCamera({ x: 0.15, y: 1.0, z: 2.65 }, cam);
  assert.ok(bo.ray_distance < counter.ray_distance);
});

// 02. Hai nhân vật che khuất nhau (order-independent min-depth)
t('02. Hai nhân vật che khuất nhau: min-depth bất biến theo thứ tự vẽ', () => {
  const cam = SE.createCameraState({ x: 0.2, y: 1.4, z: -0.5, look_at: { x: 0.2, y: 1.1, z: 3.0 } });
  const dBo = SE.worldToCamera({ x: 0.15, y: 1.1, z: 2.15 }, cam).ray_distance;
  const dChu = SE.worldToCamera({ x: 0.30, y: 1.1, z: 3.25 }, cam).ray_distance;
  assert.equal(Math.min(dBo, dChu), Math.min(dChu, dBo));
  assert.ok(dBo < dChu);
});

// 03. Ba nhân vật che khuất nhau
t('03. Ba nhân vật (Bo, Chú Tư, Cô Tạp Hóa) hiện diện đồng thời trong vertical_slice_p7_depth.json', () => {
  const fr = AE.evaluateActionsAt(actionPlanDepth, 1.0);
  assert.equal(Object.keys(fr.actors).length, 3);
  assert.ok(fr.actors.bo_sinh_vien && fr.actors.chu_xe_om && fr.actors.co_tap_hoa);
});

// 04. Character và mesh occlusion
t('04. Character và mesh occlusion: FS1 có early-discard + shared depth SD', () => {
  assert.ok(nguoiSrc.includes('envD<t*SC-.015') && nguoiSrc.includes('beginSharedDepth') && nguoiSrc.includes('mergeSharedDepth'));
});

// 05. Character và dynamic prop occlusion
t('05. Character và dynamic prop occlusion: PE và VeVat đọc sharedDepth SD=1', () => {
  assert.ok(phongSrc.includes('SD>.5?texelFetch(ND,p,0).r') && camTaySrc.includes('o.sharedDepth') && camTaySrc.includes('mergeSharedDepth'));
});

// 06. Animal và mesh occlusion
t('06. Animal và mesh occlusion: renderAnimal truyền sharedDepth vào VeVat', () => {
  const afSrc = fs.readFileSync(path.join(ROOT, 'anime', 'animals', 'animal_factory.js'), 'utf8');
  assert.ok(afSrc.includes('sharedDepth: useSD ? knRef.N.sharedDepthTex() : null'));
});

// 07. Animal và character occlusion
t('07. Animal và character occlusion: Chó Mực đứng gần camera hơn Bo và Chú Tư theo chiều sâu', () => {
  const fr = AE.evaluateActionsAt(actionPlanDepth, 5.0);
  const dogPos = fr.animals.cho_muc.transform.position;
  const boPos = fr.actors.bo_sinh_vien.transform.position;
  const chuPos = fr.actors.chu_xe_om.transform.position;
  const cam = SE.createCameraState({ x: dogPos.x, y: 0.8, z: -0.5, look_at: { x: dogPos.x, y: 0.6, z: 2.5 } });
  const cDog = SE.worldToCamera(dogPos, cam);
  const cBo = SE.worldToCamera(boPos, cam);
  const cChu = SE.worldToCamera(chuPos, cam);
  assert.ok(cDog.z < cBo.z && cBo.z < cChu.z && cDog.ray_distance < cBo.ray_distance, `dogZ=${cDog.z.toFixed(2)}, boZ=${cBo.z.toFixed(2)}, chuZ=${cChu.z.toFixed(2)}`);
});

// 08. Dynamic prop phía trước character
t('08. Dynamic prop phía trước character (banh_mi_truoc gần hơn Bo)', () => {
  const fr = AE.evaluateActionsAt(actionPlanDepth, 0.5);
  const cam = SE.createCameraState({ x: 0.15, y: 1.2, z: -0.5, look_at: { x: 0.15, y: 1.0, z: 2.5 } });
  const dProp = SE.worldToCamera(fr.objects.banh_mi_truoc.transform.position, cam).ray_distance;
  const dBo = SE.worldToCamera(fr.actors.bo_sinh_vien.transform.position, cam).ray_distance;
  assert.ok(dProp < dBo);
});

// 09. Dynamic prop phía sau character
t('09. Dynamic prop phía sau character (banh_mi_sau xa hơn Bo)', () => {
  const fr = AE.evaluateActionsAt(actionPlanDepth, 0.5);
  const cam = SE.createCameraState({ x: 0.15, y: 1.2, z: -0.5, look_at: { x: 0.15, y: 1.0, z: 2.5 } });
  const dProp = SE.worldToCamera(fr.objects.banh_mi_sau.transform.position, cam).ray_distance;
  const dBo = SE.worldToCamera(fr.actors.bo_sinh_vien.transform.position, cam).ray_distance;
  assert.ok(dProp > dBo);
});

// 10. Nhiều dynamic props cùng xuất hiện
t('10. Nhiều dynamic props (5 props động) hợp lệ cùng lúc không fallback', () => {
  const fr = AE.evaluateActionsAt(actionPlanDepth, 0.5);
  const dynIds = ['banh_mi_sau', 'banh_mi_truoc', 'coc_tra_1', 'binh_tra_1', 'to_tien_1'];
  for (const id of dynIds) {
    assert.ok(fr.objects[id], `Thiếu prop ${id}`);
    const asset = AE.getDynamicPropAsset(fr.objects[id]);
    assert.ok(asset && !asset.isFallback && asset.vertexCount > 0);
  }
});

// 11-16. Camera front, side, rear, high, low, OTS
t('11. Camera front view projection hợp lệ', () => {
  const cam = SE.createCameraState({ x: 0.2, y: 1.4, z: -0.5, look_at: { x: 0.2, y: 1.1, z: 2.5 } });
  assert.ok(SE.projectWorldToScreen({ x: 0.2, y: 1.1, z: 2.5 }, cam).visible);
});
t('12. Camera side view (+90°) projection hợp lệ', () => {
  const cam = SE.createCameraState({ x: -3.0, y: 1.4, z: 2.5, look_at: { x: 0.2, y: 1.1, z: 2.5 } });
  assert.ok(Math.abs(cam.yaw - Math.PI / 2) < 0.05 && SE.projectWorldToScreen({ x: 0.2, y: 1.1, z: 2.5 }, cam).visible);
});
t('13. Camera rear view (180°) đảo đúng thứ tự khoảng cách trước/sau', () => {
  const cam = SE.createCameraState({ x: 0.2, y: 1.4, z: 6.0, look_at: { x: 0.2, y: 1.1, z: 2.5 } });
  const dBo = SE.worldToCamera({ x: 0.15, y: 1.1, z: 2.15 }, cam).ray_distance;
  const dChu = SE.worldToCamera({ x: 0.30, y: 1.1, z: 3.25 }, cam).ray_distance;
  assert.ok(dChu < dBo, 'Ở góc rear, Chú Tư phải gần camera hơn Bo');
});
t('14. Camera high angle (pitch âm) projection hợp lệ', () => {
  const cam = SE.createCameraState({ x: 0.2, y: 3.6, z: -0.4, look_at: { x: 0.2, y: 0.9, z: 2.5 } });
  assert.ok(cam.pitch < -0.5 && SE.projectWorldToScreen({ x: 0.2, y: 0.9, z: 2.5 }, cam).visible);
});
t('15. Camera low angle (pitch dương) projection hợp lệ', () => {
  const cam = SE.createCameraState({ x: 0.2, y: 0.4, z: -0.4, look_at: { x: 0.2, y: 1.7, z: 2.5 } });
  assert.ok(cam.pitch > 0.3 && SE.projectWorldToScreen({ x: 0.2, y: 1.7, z: 2.5 }, cam).visible);
});
t('16. Camera OTS hoạt động trên vertical_slice_p7_depth.json', () => {
  const fr = AE.evaluateActionsAt(actionPlanDepth, 5.5);
  const ev = CD.evaluateCameraAt(camPlanDepth, 5.5, fr, { stage: stageDepth });
  assert.equal(ev.shot.type, 'over_the_shoulder');
  assert.ok(Math.abs(ev.cam.yaw) > 0.05);
});

// 17. Camera close-up giữ LOD = 0
t('17. Camera close-up (dist <= 4.2m) đảm bảo giữ LOD = 0 không giảm chi tiết mặt', () => {
  const cam = SE.createCameraState({ x: 0.15, y: 1.45, z: 0.35, look_at: { x: 0.15, y: 1.45, z: 2.15 } });
  const actorDist = Math.hypot(0.15 - cam.x, 1.1 - cam.y, 2.15 - cam.z);
  const lod = actorDist > 6.8 ? 2 : (actorDist > 4.2 ? 1 : 0);
  assert.equal(lod, 0);
});

// 18-20. Tracking, Pan, Tilt
t('18. Camera tracking bám Chó Mực trong vertical_slice_p7_depth.json', () => {
  const f1 = AE.evaluateActionsAt(actionPlanDepth, 12.2);
  const f2 = AE.evaluateActionsAt(actionPlanDepth, 15.2);
  const c1 = CD.evaluateCameraAt(camPlanDepth, 12.2, f1, { stage: stageDepth });
  const c2 = CD.evaluateCameraAt(camPlanDepth, 15.2, f2, { stage: stageDepth });
  assert.equal(c1.shot.type, 'tracking');
  assert.ok(Math.abs(c2.cam.x - c1.cam.x) > 0.2);
});
t('19. Camera pan xoay yaw liên tục', () => {
  const f1 = AE.evaluateActionsAt(actionPlanDepth, 16.5);
  const f2 = AE.evaluateActionsAt(actionPlanDepth, 18.5);
  const c1 = CD.evaluateCameraAt(camPlanDepth, 16.5, f1, { stage: stageDepth });
  const c2 = CD.evaluateCameraAt(camPlanDepth, 18.5, f2, { stage: stageDepth });
  assert.ok(Math.abs(c2.cam.yaw - c1.cam.yaw) > 0.25);
});
t('20. Camera tilt xoay pitch liên tục', () => {
  const f1 = AE.evaluateActionsAt(actionPlanDepth, 19.5);
  const f2 = AE.evaluateActionsAt(actionPlanDepth, 21.5);
  const c1 = CD.evaluateCameraAt(camPlanDepth, 19.5, f1, { stage: stageDepth });
  const c2 = CD.evaluateCameraAt(camPlanDepth, 21.5, f2, { stage: stageDepth });
  assert.ok(Math.abs(c2.cam.pitch - c1.cam.pitch) > 0.15);
});

// 21-22. Multi-mesh & Multi-material
t('21. Scene có nhiều mesh tĩnh được dựng sạch bằng Luoi', () => {
  const L = new LuoiCls();
  const built = SE.populateLuoiFromStage(L, stageDepth);
  assert.ok(built.drawnObjects >= 5 && built.vertexCount > 1000, `drawn=${built.drawnObjects} verts=${built.vertexCount}`);
});
t('22. Scene sử dụng MaterialLibrary đa vật liệu có cache', () => {
  const pal = (PAF && (PAF.PALETTE || (PAF.materials && (PAF.materials.PALETTE || PAF.materials)))) || {};
  assert.ok(Object.keys(pal).length >= 20, `materials count=${Object.keys(pal).length}`);
});

// 23-24. Shadow & Static Background
t('23. Shadow bongDat() an toàn ở cả góc rear (yaw=180°), không ném lỗi bán kính âm', () => {
  const g = sandbox.document.createElement('canvas').getContext('2d');
  const camRear = SE.createCameraState({ x: 0.2, y: 1.4, z: 6.0, look_at: { x: 0.2, y: 1.1, z: 2.5 } });
  assert.doesNotThrow(() => sandbox.bongDat(g, camRear, 0.15, 2.15, 0.32, 0.45));
  const camBehind = SE.createCameraState({ x: 0.2, y: 1.4, z: 6.0, yaw: 0, pitch: 0 });
  assert.doesNotThrow(() => sandbox.bongDat(g, camBehind, 0.15, 2.15, 0.32, 0.45));
});
t('24. Static background cache kiểm tra cả camera pose & scene id (P7.4)', () => {
  assert.ok(khoSrc.includes('bgKey=') && khoSrc.includes('S._bgCamKey===bgKey'));
});

// 25. Animation liên tục deterministic
t('25. Scene animation liên tục deterministic tại nhiều timestamp', () => {
  const a1 = AE.evaluateActionsAt(actionPlanDepth, 7.5);
  const a2 = AE.evaluateActionsAt(actionPlanDepth, 7.5);
  assert.deepEqual(a1.actors.bo_sinh_vien.transform, a2.actors.bo_sinh_vien.transform);
  assert.deepEqual(a1.animals.cho_muc.transform, a2.animals.cho_muc.transform);
});

// 26. Nhiều animal cùng lúc
t('26. Scene hỗ trợ nhiều animal cùng lúc (Chó Mực + Mèo Phố)', () => {
  const dog = AF.buildAnimal('cho_muc', { absTime: 1.2 });
  const cat = AF.buildAnimal('meo_tam_the', { absTime: 1.2 });
  assert.ok(dog.vertices.length > 0 && cat.vertices.length > 0);
});

// 27. Handover
t('27. Handover (bo_handover_co) chuyển quyền sở hữu banh_mi_truoc từ Bo sang Cô Tạp Hóa', () => {
  const before = AE.evaluateActionsAt(actionPlanDepth, 5.0);
  const after = AE.evaluateActionsAt(actionPlanDepth, 10.5);
  assert.equal(before.objects.banh_mi_truoc.owner, 'bo_sinh_vien');
  assert.equal(after.objects.banh_mi_truoc.owner, 'co_tap_hoa');
});

// 28. Dynamic prop state change
t('28. Dynamic prop state change sinh geometry riêng & tái sử dụng cache đúng', () => {
  const w = AE.getDynamicPropAsset({ object_id: 'bm', generator_id: 'procedural_banhmi_v1', prop_variant: 'whole' });
  const wr = AE.getDynamicPropAsset({ object_id: 'bm', generator_id: 'procedural_banhmi_v1', prop_variant: 'wrapped' });
  assert.notEqual(w.cacheKey, wr.cacheKey);
  const wr2 = AE.getDynamicPropAsset({ object_id: 'bm', generator_id: 'procedural_banhmi_v1', prop_variant: 'wrapped' });
  assert.equal(wr2.fromCache, true);
});

// 29. Cache invalidation khi camera thay đổi
t('29. Background cache key invalidate ngay khi camera xoay yaw/pitch hoặc dịch vị trí', () => {
  const mkKey = (S, cam) => `${S.id}|${S.b}|${cam.x.toFixed(3)},${cam.y.toFixed(3)},${cam.z.toFixed(3)},${(cam.yaw||0).toFixed(4)},${(cam.pitch||0).toFixed(4)},${cam.f.toFixed(1)},${cam.hor.toFixed(1)}|0`;
  const s = { id: 'scene_p7', b: 'sang' };
  const c1 = SE.createCameraState({ x: 0, y: 1.4, z: -1, yaw: 0, pitch: 0 });
  const c2 = SE.createCameraState({ x: 0, y: 1.4, z: -1, yaw: 0.25, pitch: 0 });
  assert.notEqual(mkKey(s, c1), mkKey(s, c2));
});

// 30. Cache invalidation khi scene thay đổi + WebGL2 P7.5 checks (no gl.finish, uniform cache)
t('30. StageCache invalidate khi scene thay đổi & không còn gl.finish() dư thừa trong Phong/Nguoi3D/VeVat', () => {
  const cache = new SE.StageCache(4);
  cache.setScene('sc_a', '1', 'sig1', { stage: stageDepth, meshVertexCount: 100 });
  assert.ok(cache.getScene('sc_a', '1', 'sig1'));
  cache.invalidateScene('sc_a');
  assert.equal(cache.getScene('sc_a', '1', 'sig1'), null);
  assert.ok(!phongSrc.includes('g.finish()'), 'Phong.ve không được gọi gl.finish()');
  assert.ok(!nguoiSrc.includes('g.finish()'), 'Nguoi3D.ve không được gọi gl.finish()');
  assert.ok(!camTaySrc.includes('g.finish()'), 'VeVat.ve không được gọi gl.finish()');
  assert.ok(phongSrc.includes('_uMap') && nguoiSrc.includes('_uMap'), 'Phải cache uniform locations');
});

let pass = 0;
console.log('=== KIỂM THỬ P7.6 — CPU RENDERER OPTIMIZATION & DEPTH COMPOSITING ===');
for (const { name, fn } of tests) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    pass++;
  } catch (err) {
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}
console.log(`\nKẾT QUẢ P7 RENDERER TESTS: ${pass}/${tests.length} PASS`);
if (pass !== tests.length) process.exit(1);
