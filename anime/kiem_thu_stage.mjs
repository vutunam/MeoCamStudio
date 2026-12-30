// Bộ kiểm thử tự động cho 2.5D Anime Cinematic Stage Engine (Phase 2)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const html = fs.readFileSync(path.join(ROOT, 'phim.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);
const PILOT_PATH = path.join(REPO, 'episodes', 'khu_pho_bo', 'ep_001_ong_chu_goi_bo.json');
const VS_PATH = path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_quan_bo.json');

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
  return vm.runInContext('({StageEngine, EpisodeEngine, docKB, dungKB, Luoi, KHO})', ctx);
}

const ctx = makeCtx();
const SE = ctx.StageEngine;
const vsRaw = fs.readFileSync(VS_PATH, 'utf8');
const pilotRaw = fs.readFileSync(PILOT_PATH, 'utf8');

const passed = [];
const check = (name, fn) => { fn(); passed.push(name); };

// 1. World transform
check('01. World transform & unified coordinate system', () => {
  assert.deepEqual(SE.COORDINATE_SYSTEM.x, 'right');
  assert.deepEqual(SE.COORDINATE_SYSTEM.y, 'up');
  assert.deepEqual(SE.COORDINATE_SYSTEM.z, 'depth_forward');
  const w = SE.localToWorldPoint({ x: 1, y: 2, z: 3 }, [{ position: { x: 2, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }]);
  assert.equal(w.x, 3);
  assert.equal(w.y, 2);
  assert.equal(w.z, 7);
});

// 2. Local transform (scale + rotation + translation)
check('02. Local transform applies scale, Euler rotation and translation', () => {
  const pt = SE.localToParentPoint(
    { x: 1, y: 0, z: 0 },
    { position: { x: 0, y: 1, z: 2 }, rotation: { x: 0, y: Math.PI / 2, z: 0 }, scale: { x: 2, y: 1, z: 1 } }
  );
  assert.ok(Math.abs(pt.x - 0) < 1e-4);
  assert.ok(Math.abs(pt.y - 1) < 1e-4);
  assert.ok(Math.abs(pt.z - 0) < 1e-4);
});

// 3. Parent transform (hierarchical composition)
check('03. Parent transform composes parent + child hierarchy accurately', () => {
  const parent = { position: { x: 0, y: 0, z: 8.8 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
  const child = { position: { x: -3.2, y: 0, z: -1.2 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
  const world = SE.composeTransform(parent, child);
  assert.equal(world.position.x, -3.2);
  assert.equal(world.position.z, 7.6);
});

// 4. World-to-screen projection
check('04. World-to-screen projection matches Phong/Nguoi3D pinhole formula', () => {
  const cam = SE.createCameraState({ x: 0, y: 1.35, z: -1.0, f: 1330, hor: 930 });
  const sp = SE.projectWorldToScreen({ x: 0, y: 1.35, z: 3.0 }, cam);
  assert.equal(sp.visible, true);
  assert.equal(sp.x, 540);
  assert.equal(sp.y, 930);
  assert.equal(sp.depth_z, 4);
  const behind = SE.projectWorldToScreen({ x: 0, y: 1.35, z: -2.0 }, cam);
  assert.equal(behind.visible, false);
});

// 5. Camera transform (worldToCamera + yaw/pitch + collision guard)
check('05. Camera transform handles worldToCamera and prevents wall clipping', () => {
  const cam = SE.createCameraState({ x: 0, y: 1.2, z: 2.8 });
  const wall = { min: { x: -1, y: 0, z: 2.5 }, max: { x: 1, y: 2.5, z: 3.2 } };
  const safe = SE.preventCameraCollision(cam, [wall], 0.3);
  assert.equal(safe.collision_adjusted, true);
  assert.ok(safe.z <= 2.2 + 1e-6);
});

// 6. Entity bounds
check('06. Entity bounds computes accurate 3D AABB from transform & dimensions', () => {
  const b = SE.computeWorldBounds(
    { position: { x: 0, y: 0, z: 2.85 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
    { width: 1.4, height: 1.24, depth: 0.62 }
  );
  assert.equal(b.min.x, -0.7);
  assert.equal(b.max.x, 0.7);
  assert.equal(b.min.y, 0);
  assert.equal(b.max.y, 1.24);
  assert.ok(Math.abs(b.min.z - 2.54) < 1e-4);
  assert.ok(Math.abs(b.max.z - 3.16) < 1e-4);
});

// 7. Anchor resolution
check('07. Anchor resolution transforms local anchor into World Space', () => {
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const anc = stage.anchorMap.get('anchor_sau_quay');
  assert.ok(anc && anc.world_transform.position.z === 3.55);
  const camAnc = stage.anchorMap.get('anchor_cam_rong');
  assert.ok(camAnc && camAnc.type === 'camera_anchor' && camAnc.world_transform.position.z === -1.4);
});

// 8. Background stage
check('08. Background stage contains distant neighborhood, buildings and trees', () => {
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const bgIds = stage.layers.background.map(e => e.id);
  assert.ok(bgIds.includes('env_day_nha_pho'));
  assert.ok(bgIds.includes('env_nha_ben_trai'));
  assert.ok(bgIds.includes('env_cay_xa'));
  // Con env_nha_ben_trai phải được kế thừa tọa độ Z của cha (8.8 - 1.2 = 7.6)
  const leftHouse = stage.entityMap.get('env_nha_ben_trai');
  assert.equal(leftHouse.world_transform.position.z, 7.6);
});

// 9. Interaction stage
check('09. Interaction stage contains characters, counter, table, chairs and props', () => {
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const ids = stage.layers.interaction_stage.map(e => e.id);
  for (const id of ['bo_sinh_vien', 'chu_xe_om', 'quay_banh_mi', 'ban_tra_da', 'ghe_nhua_1', 'coc_tra_da', 'banh_mi_bo']) {
    assert.ok(ids.includes(id), `Thiếu ${id} trong interaction_stage`);
  }
});

// 10. Foreground stage
check('10. Foreground stage contains utility pole, awning and near branch', () => {
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const fgIds = stage.layers.foreground.map(e => e.id);
  for (const id of ['fg_cot_dien', 'fg_mai_hien', 'fg_canh_cay']) {
    assert.ok(fgIds.includes(id), `Thiếu ${id} trong foreground`);
  }
});

// 11. Depth ordering (back-to-front by real world Z)
check('11. Depth ordering sorts strictly by real World Z (back-to-front)', () => {
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const cam = SE.createCameraState({ x: 0, y: 1.4, z: -1.4 });
  const sorted = SE.sortEntitiesByDepth(stage.entities, cam);
  for (let i = 1; i < sorted.length; i++) {
    assert.ok(sorted[i - 1].depth.center_z >= sorted[i].depth.center_z - 1e-4, 'Depth ordering phải giảm dần theo Z');
  }
  const idxBg = sorted.findIndex(x => x.entity.id === 'env_day_nha_pho');
  const idxBo = sorted.findIndex(x => x.entity.id === 'bo_sinh_vien');
  const idxCounter = sorted.findIndex(x => x.entity.id === 'quay_banh_mi');
  const idxPole = sorted.findIndex(x => x.entity.id === 'fg_cot_dien');
  assert.ok(idxBg < idxBo && idxBo < idxCounter && idxCounter < idxPole);
});

// 12. Character/object occlusion (Test A: Bo behind counter, Test B: Bo in front of counter, Test C: Pole occludes Bo)
check('12. Character/object occlusion (Test A behind counter, Test B in front, Test C foreground pole)', () => {
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const cam = SE.createCameraState({ x: 0, y: 1.4, z: -1.4, f: 1220, hor: 940 });
  const bo = stage.entityMap.get('bo_sinh_vien');
  const counter = stage.entityMap.get('quay_banh_mi');
  const pole = stage.entityMap.get('fg_cot_dien');

  // Test A: Bo đứng sau quầy (z=3.55 vs quầy z=2.85) -> chân Bo (y=0.45) bị quầy che, đầu Bo (y=1.55) không bị quầy che
  SE.updateDynamicActor(stage, 'bo_sinh_vien', { x: 0.05, y: 0, z: 3.55 });
  const occA = SE.analyzeCharacterOcclusion(bo, stage.entities, cam);
  assert.equal(occA.is_occluded, true);
  assert.ok(occA.occluded_by.some(o => o.occluder_id === 'quay_banh_mi' && o.partial === true));
  assert.equal(SE.isPointOccludedByBounds({ x: 0.05, y: 0.45, z: 3.55 }, counter.bounds, cam), true);
  assert.equal(SE.isPointOccludedByBounds({ x: 0.05, y: 1.55, z: 3.55 }, counter.bounds, cam), false);

  // Test B: Bo bước ra trước quầy (z=2.15 < quầy z=2.54..3.16) -> Bo đứng trước quầy, không bị quầy che
  SE.updateDynamicActor(stage, 'bo_sinh_vien', { x: 0.05, y: 0, z: 2.15 });
  const occB = SE.analyzeCharacterOcclusion(bo, stage.entities, cam);
  assert.equal(occB.occluded_by.some(o => o.occluder_id === 'quay_banh_mi'), false);
  assert.ok(occB.in_front_of.some(o => o.object_id === 'quay_banh_mi'));

  // Test C: Bo đứng sau cột điện tiền cảnh (x=-0.25, z=3.25; cột x=-0.25, z=1.55) -> bị fg_cot_dien che
  SE.updateDynamicActor(stage, 'bo_sinh_vien', { x: -0.25, y: 0, z: 3.25 });
  const occC = SE.analyzeCharacterOcclusion(bo, stage.entities, cam);
  assert.ok(occC.occluded_by.some(o => o.occluder_id === 'fg_cot_dien' && o.layer === 'foreground'));
  assert.equal(SE.isPointOccludedByBounds({ x: -0.25, y: 1.2, z: 3.25 }, pole.bounds, cam), true);
});

// 13. Camera movement (dolly_in, pan_right across 3 shots)
check('13. Camera movement updates position/focal length smoothly across 3 shots', () => {
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const shotPan = tl.shots[1].v2Shot;
  const camPan0 = SE.evaluateStageCamera(shotPan, stage, 6.0);
  const camPan1 = SE.evaluateStageCamera(shotPan, stage, 11.5);
  assert.ok(camPan1.x > camPan0.x, 'pan_right phải dịch cam.x sang phải');

  const shotDolly = tl.shots[2].v2Shot;
  const camDol0 = SE.evaluateStageCamera(shotDolly, stage, 12.0);
  const camDol1 = SE.evaluateStageCamera(shotDolly, stage, 17.5);
  assert.ok(camDol1.z > camDol0.z && camDol1.f > camDol0.f, 'dolly_in phải tiến cam.z và tăng focal length');
});

// 14. Camera tracking
check('14. Camera tracking follows dynamic target movement in world space', () => {
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const trackShot = { shot_type: 'tracking', tracking_target: 'bo_sinh_vien', movement: 'track', abs_start_time: 0, duration: 4 };
  SE.updateDynamicActor(stage, 'bo_sinh_vien', { x: -1.2, y: 0, z: 3.0 });
  const c1 = SE.evaluateStageCamera(trackShot, stage, 3.5);
  SE.updateDynamicActor(stage, 'bo_sinh_vien', { x: 1.4, y: 0, z: 3.0 });
  const c2 = SE.evaluateStageCamera(trackShot, stage, 3.5);
  assert.ok(c2.x > c1.x + 1.0, 'Tracking camera phải bám theo sự dịch chuyển của target');
});

// 15. Static geometry cache & procedural Luoi generation
check('15. Static geometry cache hits on repeated evaluation and generates Luoi mesh', () => {
  const cache = new SE.StageCache(8);
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const s1 = SE.buildStageFromTimeline(tl, 0, { cache });
  const s2 = SE.buildStageFromTimeline(tl, 0, { cache });
  assert.strictEqual(s1, s2, 'Lần gọi thứ 2 cùng scene_id + revision phải trúng cache');
  assert.equal(cache.getMetrics().hits, 1);

  const L = new ctx.Luoi();
  const built = SE.populateLuoiFromStage(L, s1);
  assert.ok(built.drawnObjects >= 12, `Phải dựng đủ vật thể (hiện có ${built.drawnObjects})`);
  assert.ok(built.vertexCount > 200, `Phải sinh đủ vertex 3D (hiện có ${built.vertexCount})`);
});

// 16. Scene cache invalidation
check('16. Scene cache invalidates cleanly on revision change or explicit invalidateScene()', () => {
  const cache = new SE.StageCache(8);
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const s1 = SE.buildStageFromTimeline(tl, 0, { cache, revision: 'v1' });
  const s2 = SE.buildStageFromTimeline(tl, 0, { cache, revision: 'v2' });
  assert.notStrictEqual(s1, s2);
  assert.equal(cache.getMetrics().cached_scenes, 1);
  const removed = cache.invalidateScene('vs_scene_001');
  assert.equal(removed, 1);
  assert.equal(cache.getMetrics().cached_scenes, 0);
});

// 17. Deterministic stage evaluation
check('17. Deterministic stage, camera and occlusion evaluation for identical inputs', () => {
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const f1 = SE.evaluateFrame(tl, 0, 2.0, { bypassCache: true });
  const f2 = SE.evaluateFrame(tl, 0, 2.0, { bypassCache: true });
  assert.equal(JSON.stringify(f1.camera), JSON.stringify(f2.camera));
  assert.equal(JSON.stringify(f1.occlusions), JSON.stringify(f2.occlusions));
  assert.equal(
    JSON.stringify(f1.depthOrder.map(d => [d.entity.id, d.depth.center_z])),
    JSON.stringify(f2.depthOrder.map(d => [d.entity.id, d.depth.center_z]))
  );
});

// 18. Timeline integration (stageLayers, worldProps, animals, canonicalIR)
check('18. Timeline integration consumes stageLayers, worldProps, animals and characters', () => {
  const kb = ctx.docKB(pilotRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  assert.ok(stage.entityMap.has('bo_sinh_vien'));
  assert.ok(stage.entityMap.has('chu_xe_om'));
  assert.ok(stage.entityMap.has('cho_muc'));
  assert.ok(stage.entityMap.has('quay_banh_mi'));
  assert.ok(stage.entityMap.has('ban_quan_bo'));
});

// 19. Legacy compatibility (legacy Markdown TL_ works without canonicalIR)
check('19. Legacy compatibility: Markdown Timeline IR builds stage cleanly without breaking', () => {
  const md = fs.readFileSync(path.join(ROOT, 'mau', 'test_a_office.md'), 'utf8');
  const kb = ctx.docKB(md);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  assert.ok(stage.scene_id && stage.entities.length >= 1);
  const frame = SE.evaluateFrame(tl, 0, 1.0, { bypassCache: true });
  assert.ok(frame.camera && Number.isFinite(frame.camera.f));
});

// 20. Pilot scene compilation & 3-angle camera evaluation on Vertical Slice
check('20. Pilot & Vertical Slice compile with NPC ordering & 3 distinct camera angles', () => {
  const kb = ctx.docKB(vsRaw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const fWide = SE.evaluateFrame(tl, 0, 1.0, { bypassCache: true });
  const fCounter = SE.evaluateFrame(tl, 0, 8.0, { bypassCache: true });
  const fClose = SE.evaluateFrame(tl, 0, 15.0, { bypassCache: true });
  assert.ok(fWide.camera.f < fCounter.camera.f && fCounter.camera.f < fClose.camera.f);
  // NPC Chú Tư đứng sau quầy/bàn (z=3.75) có vị trí sâu hơn Bo (z=3.55)
  const zChu = fWide.stage.entityMap.get('chu_xe_om').world_transform.position.z;
  const zBo = fWide.stage.entityMap.get('bo_sinh_vien').world_transform.position.z;
  assert.ok(zChu > zBo);
});

console.log(`PASS STAGE 2.5D (${passed.length}/${passed.length}):\n- ${passed.join('\n- ')}`);
