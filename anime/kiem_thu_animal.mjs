// BỘ TEST CHUYÊN BIỆT P4B — PROCEDURAL ANIMAL ENGINE (38 TEST CASES)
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
    window: null,
    self: null,
    document: { createElement: () => mkCanvas(), fonts: { load: async () => [] } }
  });
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;

  for (const relPath of scripts) {
    const full = path.join(ANIME, relPath);
    const code = fs.readFileSync(full, 'utf8');
    vm.runInContext(code, ctx, { filename: relPath });
  }
  return ctx;
}

const ctx = createRuntimeContext();
const AF = ctx.AnimalFactory;
const SE = ctx.StageEngine;
const EC = ctx.EpisodeEngine;

let passed = 0, failed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

console.log('=== KIỂM THỬ P4B — PROCEDURAL ANIMAL ENGINE ===');

test('01. AnimalRegistry đăng ký đủ 4 generator chuẩn', () => {
  const ids = AF.registry.listIds();
  assert.ok(ids.includes('procedural_dog_v1'));
  assert.ok(ids.includes('procedural_cat_v1'));
  assert.ok(ids.includes('procedural_chicken_v1'));
  assert.ok(ids.includes('procedural_bird_v1'));
});

test('02. validateAnimalProfile() bắt lỗi profile không hợp lệ', () => {
  assert.equal(AF.validateAnimalProfile(null).valid, false);
  assert.equal(AF.validateAnimalProfile({ animal_id: 'x', generator_id: 'unknown_gen' }).valid, false);
  assert.equal(AF.validateAnimalProfile({ animal_id: 'x', generator_id: 'procedural_dog_v1', scale: -1 }).valid, false);
  assert.equal(AF.validateAnimalProfile({ animal_id: 'valid_dog', generator_id: 'procedural_dog_v1', scale: 1.0 }).valid, true);
});

test('03. registerAnimalProfile() chống trùng animal_id', () => {
  assert.throws(() => AF.registerAnimalProfile({ animal_id: 'cho_muc', generator_id: 'procedural_dog_v1' }), /DUPLICATE_ANIMAL_ID/);
});

test('04. registerAnimalProfile(), getAnimal(), listAnimals() hoạt động đầy đủ', () => {
  const custom = AF.registerAnimalProfile({
    animal_id: 'cho_vang_test',
    name: 'Chó Vàng',
    generator_id: 'procedural_dog_v1',
    appearance: { fur_color: '#d49a42', ear_shape: 'pointed', scale: 1.1 }
  });
  assert.equal(custom.animal_id, 'cho_vang_test');
  assert.equal(AF.getAnimal('cho_vang_test').species, 'dog');
  assert.ok(AF.listAnimals().includes('cho_vang_test'));
  assert.ok(AF.listAnimals().includes('cho_muc'));
});

test('05. 4 file JSON trong anime/animals/profiles/ hợp lệ với validateAnimalProfile()', () => {
  const dir = path.join(ANIME, 'animals', 'profiles');
  for (const file of ['dog_street.json', 'cat_domestic.json', 'chicken_domestic.json', 'bird_sparrow.json']) {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    const v = AF.validateAnimalProfile(raw);
    assert.equal(v.valid, true, `${file} invalid: ${v.errors.join(', ')}`);
  }
});

test('06. Dog generator tạo mesh procedural hợp lệ cho cho_muc', () => {
  const res = AF.buildAnimal('cho_muc', { absTime: 0.5 });
  assert.equal(res.species, 'dog');
  assert.equal(res.rig_type, 'quadruped');
  assert.ok(res.vertexCount > 300);
  assert.ok(res.triangleCount > 100);
});

test('07. Dog appearance customization (body_length, ear_shape, pattern, muzzle_length)', () => {
  const a = AF.registry.evaluateAnimal({ animal_id: 'd1', generator_id: 'procedural_dog_v1', appearance: { body_length: 0.52, ear_shape: 'floppy', pattern: 'solid' } }, 0);
  const b = AF.registry.evaluateAnimal({ animal_id: 'd2', generator_id: 'procedural_dog_v1', appearance: { body_length: 0.72, ear_shape: 'pointed', pattern: 'spotted' } }, 0);
  assert.ok(b.pose.bones.chest[2] - b.pose.bones.pelvis[2] > a.pose.bones.chest[2] - a.pose.bones.pelvis[2]);
  assert.ok(b.vertexCount > a.vertexCount, 'spotted pattern phải thêm mesh đốm');
});

test('08. Dog Quadruped Rig đủ 21 khớp chuẩn', () => {
  const pose = AF.evaluateAnimalPose('cho_muc', 1.0, 'idle');
  assert.equal(AF.QUADRUPED_BONES.length, 21);
  for (const b of AF.QUADRUPED_BONES) {
    assert.ok(Array.isArray(pose.bones[b]) && pose.bones[b].length === 3, `Missing bone ${b}`);
  }
});

test('09. Dog walk gait chuyển động theo chu kỳ 4 nhịp', () => {
  const p0 = AF.evaluateAnimalPose('cho_muc', 0.0, 'walk');
  const p1 = AF.evaluateAnimalPose('cho_muc', 0.3, 'walk');
  assert.notEqual(p0.bones.fl_paw[2], p1.bones.fl_paw[2]);
  assert.notEqual(p0.bones.fl_paw[2], p0.bones.fr_paw[2]);
});

test('10. Dog trot gait khác walk gait (chéo đồng pha)', () => {
  const pw = AF.evaluateAnimalPose('cho_muc', 0.25, 'walk');
  const pt = AF.evaluateAnimalPose('cho_muc', 0.25, 'trot');
  assert.ok(Math.abs(pt.bones.fl_paw[2] - pw.bones.fl_paw[2]) > 0.01);
  assert.ok(Math.abs(pt.bones.fl_paw[2] - pt.bones.rr_paw[2]) > 0.1);
});

test('11. Dog run gait khác walk và trot (biên độ lớn hơn)', () => {
  const pt = AF.evaluateAnimalPose('cho_muc', 0.15, 'trot');
  const pr = AF.evaluateAnimalPose('cho_muc', 0.15, 'run');
  assert.notEqual(pt.angles.bodyPitch, pr.angles.bodyPitch);
});

test('12. Dog stop behavior hoạt động đúng', () => {
  assert.ok(AF.DOG_BEHAVIORS.has('stop'));
  const ps = AF.evaluateAnimalPose('cho_muc', 1.0, 'stop');
  assert.equal(ps.behavior, 'stop');
  assert.ok(ps.bones.fl_paw[1] >= 0);
});

test('13. Dog sit & lie_down hạ thân hợp lý', () => {
  const pIdle = AF.evaluateAnimalPose('cho_muc', 0, 'idle');
  const pSit = AF.evaluateAnimalPose('cho_muc', 0, 'sit');
  const pLie = AF.evaluateAnimalPose('cho_muc', 0, 'lie_down');
  assert.ok(pSit.bones.pelvis[1] < pIdle.bones.pelvis[1]);
  assert.ok(pLie.bones.spine[1] < pSit.bones.spine[1]);
});

test('14. Dog sniff cúi đầu xuống thấp hơn idle', () => {
  const pIdle = AF.evaluateAnimalPose('cho_muc', 0.5, 'idle');
  const pSniff = AF.evaluateAnimalPose('cho_muc', 0.5, 'sniff');
  assert.ok(pSniff.bones.head[1] < pIdle.bones.head[1]);
});

test('15. Dog bark, tail_wag, jump, stretch đều hoạt động', () => {
  const pBark = AF.evaluateAnimalPose('cho_muc', 0.15, 'bark');
  const pWag = AF.evaluateAnimalPose('cho_muc', 0.12, 'tail_wag');
  const pJump = AF.evaluateAnimalPose('cho_muc', 0.25, 'jump');
  const pStretch = AF.evaluateAnimalPose('cho_muc', 0.5, 'stretch');
  assert.ok(pBark.angles.jawOpen > 0.1);
  assert.ok(Math.abs(pWag.angles.tailYaw) > 0.2);
  assert.ok(pJump.bones.spine[1] > 0.45);
  assert.ok(pStretch.angles.bodyPitch > 0.3);
});

test('16. Cat generator có hình thái và kích thước khác hẳn Dog', () => {
  const dog = AF.buildAnimal('cho_muc', { absTime: 0 });
  const cat = AF.buildAnimal('meo_tam_the', { absTime: 0 });
  assert.equal(cat.species, 'cat');
  assert.ok(cat.pose.bones.head[1] < dog.pose.bones.head[1], 'Đầu mèo phải thấp hơn đầu chó');
  assert.ok(cat.local_bounds.size.z < dog.local_bounds.size.z, 'Thân mèo ngắn hơn chó');
  assert.notEqual(cat.vertexCount, dog.vertexCount);
});

test('17. Cat behaviors đầy đủ (gồm crouch, arch_back, groom, jump)', () => {
  for (const b of ['idle', 'walk', 'run', 'stop', 'sit', 'lie_down', 'jump', 'groom', 'crouch', 'arch_back', 'look_around', 'tail_movement']) {
    assert.ok(AF.CAT_BEHAVIORS.has(b), `Missing cat behavior ${b}`);
    const p = AF.evaluateAnimalPose('meo_tam_the', 0.35, b);
    assert.equal(p.behavior, b);
  }
  const pIdle = AF.evaluateAnimalPose('meo_tam_the', 0, 'idle');
  const pArch = AF.evaluateAnimalPose('meo_tam_the', 0, 'arch_back');
  assert.ok(pArch.bones.spine[1] > pIdle.bones.spine[1], 'arch_back phải cong cột sống lên cao');
});

test('18. Chicken generator dùng Avian Rig 12 khớp độc lập', () => {
  const ch = AF.buildAnimal('ga_ta', { absTime: 0.2 });
  assert.equal(ch.rig_type, 'avian');
  assert.equal(AF.AVIAN_BONES.length, 12);
  assert.ok(ch.vertexCount > 150);
});

test('19. Chicken behaviors (idle, walk, run, peck, flap_wings, look_around, react)', () => {
  for (const b of ['idle', 'walk', 'run', 'peck', 'flap_wings', 'look_around', 'react']) {
    const p = AF.evaluateAnimalPose('ga_ta', 0.25, b);
    assert.equal(p.behavior, b);
  }
  const pIdle = AF.evaluateAnimalPose('ga_ta', 0.25, 'idle');
  const pPeck = AF.evaluateAnimalPose('ga_ta', 0.25, 'peck');
  assert.ok(pPeck.bones.beak[1] < pIdle.bones.beak[1]);
});

test('20. Bird generator dùng Avian Rig 12 khớp', () => {
  const bd = AF.buildAnimal('chim_se', { absTime: 0.4 });
  assert.equal(bd.species, 'bird');
  assert.equal(bd.rig_type, 'avian');
  assert.ok(bd.vertexCount > 100);
});

test('21. Bird behaviors (perch, hop, flap_wings, takeoff, fly, turn, land)', () => {
  for (const b of ['perch', 'hop', 'flap_wings', 'takeoff', 'fly', 'turn', 'land']) {
    assert.ok(AF.BIRD_BEHAVIORS.has(b), `Missing bird behavior ${b}`);
    const p = AF.evaluateAnimalPose('chim_se', 0.4, b);
    assert.equal(p.behavior, b);
  }
  const pPerch = AF.evaluateAnimalPose('chim_se', 0.4, 'perch');
  const pFly = AF.evaluateAnimalPose('chim_se', 0.4, 'fly');
  assert.ok(pFly.bones.body[1] > pPerch.bones.body[1] + 0.5);
});

test('22. Quadruped animation blending mượt (walk -> sniff)', () => {
  const pWalk = AF.evaluateAnimalPose('cho_muc', 1.0, 'walk');
  const pSniff = AF.evaluateAnimalPose('cho_muc', 1.0, 'sniff');
  const pMid = AF.evaluateAnimalPose('cho_muc', 1.0, 'sniff', { blend: { fromBehavior: 'walk', progress: 0.5 } });
  assert.equal(pMid.blended, true);
  const lo = Math.min(pWalk.bones.head[1], pSniff.bones.head[1]);
  const hi = Math.max(pWalk.bones.head[1], pSniff.bones.head[1]);
  assert.ok(pMid.bones.head[1] >= lo - 1e-6 && pMid.bones.head[1] <= hi + 1e-6);
});

test('23. Avian animation blending mượt (perch -> fly)', () => {
  const pPerch = AF.evaluateAnimalPose('chim_se', 0.5, 'perch');
  const pFly = AF.evaluateAnimalPose('chim_se', 0.5, 'fly');
  const pMid = AF.evaluateAnimalPose('chim_se', 0.5, 'fly', { blend: { fromBehavior: 'perch', progress: 0.5 } });
  assert.equal(pMid.blended, true);
  assert.ok(pMid.bones.body[1] > pPerch.bones.body[1] && pMid.bones.body[1] < pFly.bones.body[1]);
});

test('24. Deterministic evaluation theo absoluteTime (chunk-safe)', () => {
  AF.registry.invalidateCache();
  const a = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', behavior: 'walk' }, 3.25, { bypassCache: true });
  const b = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', behavior: 'walk' }, 3.25, { bypassCache: true });
  assert.deepEqual(a.pose.bones, b.pose.bones);
  assert.equal(a.vertices.length, b.vertices.length);
  for (let i = 0; i < a.vertices.length; i++) assert.equal(a.vertices[i], b.vertices[i]);
});

test('25. Ground contact mặc định (groundY = 0) chống xuyên sàn mọi gait', () => {
  for (const beh of ['idle', 'walk', 'trot', 'run', 'stop', 'sit', 'sniff']) {
    for (const t of [0, 0.2, 0.5, 0.9]) {
      const p = AF.evaluateAnimalPose('cho_muc', t, beh);
      for (const paw of ['fl_paw', 'fr_paw', 'rl_paw', 'rr_paw']) {
        assert.ok(p.bones[paw][1] >= 0, `${beh}@${t} ${paw} y=${p.bones[paw][1]}`);
      }
    }
  }
});

test('26. Ground contact sàn nâng (groundY = 0.45) tuân thủ mặt sàn thực', () => {
  const pDog = AF.evaluateAnimalPose('cho_muc', 0.3, 'walk', { groundY: 0.45 });
  for (const paw of ['fl_paw', 'fr_paw', 'rl_paw', 'rr_paw']) {
    assert.ok(pDog.bones[paw][1] >= 0.45 - 1e-6);
  }
  const pCh = AF.evaluateAnimalPose('ga_ta', 0.3, 'walk', { groundY: 0.45 });
  assert.ok(pCh.bones.foot_l[1] >= 0.45 - 1e-6 && pCh.bones.foot_r[1] >= 0.45 - 1e-6);
});

test('27. Dog/Cat đủ 10 anchors chuẩn P4B (tách riêng 4 bàn chân)', () => {
  const res = AF.buildAnimal('cho_muc', { absTime: 0.5 });
  const ids = new Set(res.anchors.map(a => a.anchor_id));
  for (const req of ['nose', 'mouth', 'head', 'back', 'tail', 'front_left_paw', 'front_right_paw', 'rear_left_paw', 'rear_right_paw', 'ground_contact']) {
    assert.ok(ids.has(req), `Missing quadruped anchor: ${req}`);
  }
});

test('28. Chicken/Bird đủ 8 anchors chuẩn P4B (tách riêng 2 cánh và 2 chân)', () => {
  const res = AF.buildAnimal('chim_se', { absTime: 0.5 });
  const ids = new Set(res.anchors.map(a => a.anchor_id));
  for (const req of ['beak', 'head', 'left_wing', 'right_wing', 'tail', 'left_foot', 'right_foot', 'ground_contact']) {
    assert.ok(ids.has(req), `Missing avian anchor: ${req}`);
  }
});

test('29. computeAnimalAnchors() chuyển local -> world chính xác theo transform', () => {
  const pose = AF.evaluateAnimalPose('cho_muc', 0, 'idle');
  const tr = { position: { x: 2.0, y: 0, z: 3.5 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
  const anchors = AF.computeAnimalAnchors({ species: 'dog' }, tr, pose);
  const gc = anchors.find(a => a.anchor_id === 'ground_contact');
  assert.ok(Math.abs(gc.world_transform.position.x - 2.0) < 1e-3);
  assert.ok(Math.abs(gc.world_transform.position.z - 3.5) < 1e-3);
});

test('30. evaluateNavigation() deterministic theo absTime', () => {
  const n1 = AF.registry.evaluateNavigation({ x: -1.5, y: 0, z: 2.1 }, { x: 0.2, y: 0, z: 2.1 }, 0, 4, 2.0);
  const n2 = AF.registry.evaluateNavigation({ x: -1.5, y: 0, z: 2.1 }, { x: 0.2, y: 0, z: 2.1 }, 0, 4, 2.0);
  assert.deepEqual(n1.position, n2.position);
  assert.equal(n1.progress, 0.5);
  assert.ok(n1.position.x > -1.5 && n1.position.x < 0.2);
});

test('31. Pose/Geometry Cache hoạt động thực sự (miss -> hit -> invalidate)', () => {
  AF.registry.invalidateCache();
  const st0 = AF.registry.getCacheStats();
  const r1 = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', behavior: 'sniff' }, 1.5);
  const r2 = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', behavior: 'sniff' }, 1.5);
  assert.equal(r1.cacheHit, false);
  assert.equal(r2.cacheHit, true);
  assert.ok(AF.registry.getCacheStats().cacheHits > st0.cacheHits);
  AF.registry.invalidateCache();
  assert.equal(AF.registry.getCacheStats().entries, 0);
});

test('32. Unknown generator ném lỗi rõ ràng', () => {
  assert.throws(() => AF.registry.evaluateAnimal({ animal_id: 'x', generator_id: 'procedural_dragon_v9' }, 0), /UNKNOWN_ANIMAL_GENERATOR/);
});

test('33. buildAnimal() báo lỗi rõ nếu animal_id chưa đăng ký', () => {
  assert.throws(() => AF.buildAnimal('non_existent_animal'), /UNKNOWN_ANIMAL_ID/);
});

const vsPath = path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_animal_cho_muc.json');
const vsRaw = fs.readFileSync(vsPath, 'utf8');
const vsJson = JSON.parse(vsRaw);
let vsTL = null;

test('34. Vertical Slice vertical_slice_animal_cho_muc.json pass JSON V2 Compiler', () => {
  const comp = EC.compileInput(vsJson);
  assert.equal(comp.ok, true, JSON.stringify(comp.validation?.errors || []));
  const kb = ctx.docKB(vsRaw);
  vsTL = ctx.dungKB(kb);
  assert.ok(vsTL.animals.length >= 1);
});

test('35. Vertical Slice đủ 4 camera shots (wide, medium, close_up, two_shot)', () => {
  const shots = vsJson.scenes[0].camera.shots.map(s => s.shot_type);
  assert.ok(shots.includes('wide'));
  assert.ok(shots.includes('medium'));
  assert.ok(shots.includes('close_up'));
  assert.ok(shots.includes('two_shot'));
});

test('36. StageBuilder dựng được Stage với Chó Mực, Bo, Chú Tư và Quán Bo', () => {
  const stage = SE.buildStageFromTimeline(vsTL, 0, { t: 6.0 });
  const dogEnt = stage.entities.find(e => e.id === 'cho_muc' || e.entity_id === 'cho_muc');
  assert.ok(dogEnt, 'Stage phải chứa entity cho_muc');
  assert.ok(dogEnt.bounds && dogEnt.bounds.center);
});

test('37. Depth ordering: Chó Mực (z=2.10) gần camera hơn Quầy (z=2.85) và Bo (z=3.55)', () => {
  const stage = SE.buildStageFromTimeline(vsTL, 0, { t: 6.0 });
  const dog = stage.entities.find(e => e.id === 'cho_muc' || e.entity_id === 'cho_muc');
  const cart = stage.entities.find(e => e.id === 'quay_banh_mi' || e.entity_id === 'quay_banh_mi');
  const bo = stage.entities.find(e => e.id === 'bo_sinh_vien' || e.entity_id === 'bo_sinh_vien');
  assert.ok(dog.bounds.center.z < cart.bounds.center.z);
  assert.ok(cart.bounds.center.z < bo.bounds.center.z);
});

test('38. Performance sanity: cacheHit nhanh hơn cold-start', () => {
  AF.registry.invalidateCache();
  const cold = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', behavior: 'run' }, 2.0);
  const warm = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', behavior: 'run' }, 2.0);
  assert.equal(cold.cacheHit, false);
  assert.equal(warm.cacheHit, true);
  assert.ok(warm.evalMs <= cold.evalMs + 2.0);
});

console.log(`\nKẾT QUẢ P4B ANIMAL TESTS: ${passed}/${passed + failed} PASS`);
if (failed > 0) process.exit(1);
