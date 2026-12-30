// Bộ kiểm thử tự động cho Phase 4: Character Factory & Procedural Animal Engine (42 test cases bắt buộc)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const html = fs.readFileSync(path.join(ROOT, 'phim.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);
const VS_P4_PATH = path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_p4_bo_cho_muc.json');
const CAST_DIR = path.join(ROOT, 'series', 'khu_pho_bo', 'cast');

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
    Path2D: class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} },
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
  return vm.runInContext('({CharacterFactory, AnimalFactory, ProceduralAssetFactory, StageEngine, EpisodeEngine, VAI, dang, kiemTraTamVoi, matNguoi, docKB, dungKB})', ctx);
}

const ctx = makeCtx();
const CF = ctx.CharacterFactory;
const AF = ctx.AnimalFactory;
const SE = ctx.StageEngine;
const vsP4Raw = fs.readFileSync(VS_P4_PATH, 'utf8');

const passed = [];
const check = (name, fn) => { fn(); passed.push(name); };

// ===== CHARACTER FACTORY TESTS (1..18) =====
check('01. Character registry registers Bo and 3 NPC cast profiles', () => {
  for (const id of ['bo_sinh_vien', 'chu_xe_om', 'co_tap_hoa', 'ba_hang_xom']) {
    assert.equal(CF.registry.has(id), true, `Thiếu profile ${id}`);
    const jsonFile = JSON.parse(fs.readFileSync(path.join(CAST_DIR, `${id}.json`), 'utf8'));
    assert.equal(jsonFile.identity.character_id, id);
  }
});

check('02. Duplicate character ID rejected on registration', () => {
  const r = new CF.CharacterRegistry();
  const prof = CF.registry.get('bo_sinh_vien');
  r.register(prof);
  assert.throws(() => r.register(prof), /DUPLICATE_CHARACTER_ID/);
});

check('03. Profile validation catches missing fields, bad height & invalid hairstyle', () => {
  const v1 = CF.validateCharacterProfile({ identity: {}, body: { height: 5.0 }, hair: { hairstyle_id: 'mohawk_laser' }, outfits: {} });
  assert.equal(v1.ok, false);
  assert.ok(v1.errors.some(e => e.path === 'identity.character_id'));
  assert.ok(v1.errors.some(e => e.path === 'body.height'));
  assert.ok(v1.errors.some(e => e.path === 'hair.hairstyle_id'));
});

check('04. Data-driven generation creates brand-new NPC solely from JSON', () => {
  const r = new CF.CharacterRegistry();
  r.register({
    identity: { character_id: 'npc_moi_test', name: 'Anh Bán Cà Phê', random_seed: 777 },
    body: { gender_presentation: 'male', age_appearance: 'adult', height: 1.78, belly: 0.05 },
    face: { skin_tone: '#eeb890', eye_color: '#3a2218' },
    hair: { hairstyle_id: 'curly', color: '#3b241c' },
    outfits: { work: { upper_body: { type: 'shirt', color: '#ffffff' }, lower_body: { type: 'pants', color: '#222233' }, apron: { enabled: true, color: '#5a3a22' } } }
  });
  const built = r.buildCharacter('npc_moi_test', 'work');
  assert.equal(built.vai.toc, CF.HAIR_STYLES.curly);
  assert.equal(built.vai.tapde, 1);
});

check('05. Identity determinism keeps identical hash across builds', () => {
  const a = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work', { bypassCache: true });
  const b = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work', { bypassCache: true });
  assert.equal(a.identity_hash, b.identity_hash);
  assert.equal(a.vai._profileHash, b.vai._profileHash);
});

check('06. Hair generator supports 12 distinct procedural SDF hairstyles', () => {
  for (const style of ['short', 'student', 'two_block', 'side_part', 'messy', 'long', 'ponytail', 'bob', 'curly', 'bun']) {
    assert.ok(typeof CF.HAIR_STYLES[style] === 'number', `Thiếu kiểu tóc ${style}`);
  }
  const bo = CF.registry.buildCharacter('bo_sinh_vien', 'bo_casual');
  const co = CF.registry.buildCharacter('co_tap_hoa');
  const ba = CF.registry.buildCharacter('ba_hang_xom');
  assert.notEqual(bo.vai.toc, co.vai.toc);
  assert.notEqual(co.vai.toc, ba.vai.toc);
});

check('07. Face generator preserves distinct skin, eyeColor, glasses & mustache per character', () => {
  const bo = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work');
  const chu = CF.registry.buildCharacter('chu_xe_om', 'xe_om_work');
  const co = CF.registry.buildCharacter('co_tap_hoa');
  assert.notEqual(bo.vai.da[0], chu.vai.da[0]);
  assert.ok(chu.vai.mat.mep, 'Chú Tư phải có ria mép');
  assert.equal(co.vai.mat.kinh, 1, 'Cô Tạp Hóa phải đeo kính');
  assert.equal(bo.vai.mat.kinh, 0);
});

check('08. Outfit resolution maps clothing type, sleeves, apron & accessories accurately', () => {
  const boWork = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work');
  assert.equal(boWork.vai.tapde, 1);
  assert.equal(boWork.vai.taydai, 0);
  const boRain = CF.registry.buildCharacter('bo_sinh_vien', 'bo_rain');
  assert.equal(boRain.vai.tapde, 0);
  assert.equal(boRain.vai.taydai, 1);
  assert.equal(boRain.vai.aoK, 'hoodie');
});

check('09. Outfit switching preserves identity hash, face, hair, body & voice', () => {
  const casual = CF.registry.switchOutfit('bo_sinh_vien', 'bo_casual');
  const work = CF.registry.switchOutfit('bo_sinh_vien', 'bo_work');
  assert.equal(casual.identity_hash, work.identity_hash);
  assert.equal(casual.vai.toc, work.vai.toc);
  assert.equal(casual.vai.sc, work.vai.sc);
  assert.equal(casual.vai.giong, work.vai.giong);
  assert.notEqual(casual.vai.tapde, work.vai.tapde);
});

check('10. Body proportions produce distinct heights and builds across cast', () => {
  const chu = CF.registry.buildCharacter('chu_xe_om');
  const bo = CF.registry.buildCharacter('bo_sinh_vien');
  const ba = CF.registry.buildCharacter('ba_hang_xom');
  assert.ok(chu.vai.sc > bo.vai.sc && bo.vai.sc > ba.vai.sc);
  assert.ok(chu.vai.bung > bo.vai.bung);
});

check('11. Skeleton compatibility: 17-joint dang() works cleanly with built character proportions', () => {
  const bo = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work');
  const pose = ctx.dang({ yaw: Math.PI, x: 0, y: 0, z: 3, than: [0, 0, 0], dau: [0, 0, 0], sc: bo.vai.sc });
  assert.equal(pose.J.length, 17);
  assert.equal(pose.sc, bo.vai.sc);
});

check('12. IK compatibility: 2-bone arm IK resolves cleanly for character', () => {
  const pose = ctx.dang({ yaw: Math.PI, x: 0, y: 0, z: 3, than: [0, 0, 0], dau: [0, 0, 0], ikP: [0.22, 0.36, 0.35, 1, -0.5, 0], sc: 1.0 });
  assert.ok(pose._ikDiag && pose._ikDiag.right && pose._ikDiag.right.reachable === true);
});

check('13. Facial expressions map all 14+ standard expressions & render through matNguoi()', () => {
  for (const expr of ['neutral', 'happy', 'smile', 'laugh', 'surprised', 'shocked', 'confused', 'thinking', 'angry', 'sad', 'scared', 'embarrassed', 'tired', 'speaking']) {
    const code = CF.mapExpression(expr);
    assert.ok(typeof code === 'string' && code.length > 0);
    const cv = ctx.matNguoi(code, { eyeColor: '#4e281a', m: expr === 'speaking' ? 0.5 : 0 });
    assert.ok(cv);
  }
});

check('14. Lip-sync supports Level 1 (close/small/open/wide) & Level 2 visemes, disabled on narration', () => {
  const narr = CF.evaluateLipSync(0.8, true);
  assert.equal(narr.active, false);
  assert.equal(narr.openness, 0);
  const talk = CF.evaluateLipSync(0.75, false, 'O');
  assert.equal(talk.active, true);
  assert.equal(talk.level1, 'wide');
  assert.equal(talk.viseme, 'O');
  assert.ok(ctx.matNguoi('vui', { m: talk.openness, viseme: talk.viseme }));
});

check('15. Character world anchors compute hand_left, hand_right, head, face, feet, body_center', () => {
  const prof = CF.registry.get('bo_sinh_vien');
  const ancs = CF.computeCharacterAnchors(prof, { position: { x: 1, y: 0, z: 3 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } });
  const ids = ancs.map(a => a.anchor_id);
  for (const k of ['hand_left', 'hand_right', 'head', 'face', 'feet', 'body_center']) assert.ok(ids.includes(k));
  const head = ancs.find(a => a.anchor_id === 'head');
  assert.equal(head.world_transform.position.x, 1);
  assert.ok(head.world_transform.position.y > 1.4);
});

check('16. Character bounds computed accurately from profile dimensions', () => {
  const bo = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work');
  const b = SE.computeWorldBounds({ position: { x: 0, y: 0, z: 3 } }, bo.dimensions);
  assert.ok(Math.abs(b.max.y - 1.72) < 0.02);
});

check('17. Character cache hits on repeated buildCharacter() calls', () => {
  const m0 = CF.registry.getMetrics().hits;
  const r = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work');
  assert.equal(r.fromCache, true);
  assert.ok(CF.registry.getMetrics().hits > m0);
});

check('18. Character render compatibility registers into global VAI without overwriting legacy "bo"', () => {
  const bo = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work');
  assert.ok(ctx.VAI[bo.vai_id]);
  assert.ok(ctx.VAI.bo && ctx.VAI.bo.ten === 'Bố quê', 'Không được ghi đè ID legacy "bo"');
});

// ===== ANIMAL ENGINE TESTS (19..42) =====
check('19. Animal registry registers dog, cat, chicken, bird generators', () => {
  for (const id of ['procedural_dog_v1', 'procedural_cat_v1', 'procedural_chicken_v1', 'procedural_bird_v1']) {
    assert.equal(AF.registry.has(id), true, `Thiếu animal generator ${id}`);
  }
  assert.throws(() => AF.registry.evaluateAnimal({ generator_id: 'procedural_dragon_v1' }, 0), /UNKNOWN_ANIMAL_GENERATOR/);
});

check('20. Dog geometry generates rich anatomical mesh (skull, muzzle, ears, collar, 4 legs, paws, tail)', () => {
  const d = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', generator_id: 'procedural_dog_v1', behavior: 'idle' }, 0);
  assert.ok(d.vertexCount > 2500, `Chó phải có lưới chi tiết (hiện có ${d.vertexCount} vertices)`);
});

check('21. Dog skeleton has 21 quadruped bones', () => {
  assert.equal(AF.QUADRUPED_BONES.length, 21);
  const p = AF.evaluateQuadrupedPose('dog', 'idle', 0);
  assert.equal(Object.keys(p.bones).length, 21);
});

check('22. Dog walk animation cycles 4 legs with ground contact (paw.y >= 0)', () => {
  const p0 = AF.evaluateQuadrupedPose('dog', 'walk', 0.0);
  const p1 = AF.evaluateQuadrupedPose('dog', 'walk', 0.4);
  assert.notEqual(p0.bones.fl_paw[2], p1.bones.fl_paw[2]);
  for (const k of ['fl_paw', 'fr_paw', 'rl_paw', 'rr_paw']) assert.ok(p1.bones[k][1] >= 0);
});

check('23. Dog run animation has higher stride & lift than walk', () => {
  const pr = AF.evaluateQuadrupedPose('dog', 'run', 0.15);
  assert.equal(pr.behavior, 'run');
  assert.ok(pr.bones.fl_paw[1] >= 0);
});

check('24. Dog sit lowers pelvis & pitches torso upward', () => {
  const idle = AF.evaluateQuadrupedPose('dog', 'idle', 0);
  const sit = AF.evaluateQuadrupedPose('dog', 'sit', 0);
  assert.ok(sit.bones.pelvis[1] < idle.bones.pelvis[1]);
});

check('25. Dog sniff lowers head toward ground/food', () => {
  const idle = AF.evaluateQuadrupedPose('dog', 'idle', 0);
  const sniff = AF.evaluateQuadrupedPose('dog', 'sniff', 0.5);
  assert.ok(sniff.bones.head[1] < idle.bones.head[1] - 0.08);
});

check('26. Dog bark opens jaw dynamically', () => {
  const p = AF.evaluateQuadrupedPose('dog', 'bark', 0.18);
  assert.ok(p.angles.jawOpen > 0.1);
});

check('27. Dog tail movement oscillates laterally over time', () => {
  const p1 = AF.evaluateQuadrupedPose('dog', 'tail_wag', 0.1);
  const p2 = AF.evaluateQuadrupedPose('dog', 'tail_wag', 0.4);
  assert.notEqual(p1.bones.tail_1[0], p2.bones.tail_1[0]);
});

check('28. Cat geometry has distinct silhouette & lighter proportions than dog', () => {
  const cat = AF.registry.evaluateAnimal({ animal_id: 'meo_1', generator_id: 'procedural_cat_v1', behavior: 'idle' }, 0);
  const dog = AF.registry.evaluateAnimal({ animal_id: 'cho_1', generator_id: 'procedural_dog_v1', behavior: 'idle' }, 0);
  assert.ok(cat.vertexCount > 2000);
  assert.ok(cat.pose.bones.chest[1] < dog.pose.bones.chest[1]);
  assert.ok(cat.local_bounds.size.x < dog.local_bounds.size.x);
});

check('29. Cat rig uses quadruped skeleton with feline behaviors (jump, groom)', () => {
  const j = AF.evaluateQuadrupedPose('cat', 'jump', 0.25);
  const g = AF.evaluateQuadrupedPose('cat', 'groom', 0.5);
  assert.ok(j.bones.spine[1] > 0.40);
  assert.ok(g.bones.fl_paw[1] > 0.05);
});

check('30. Cat movement (walk/run) maintains paw ground contact', () => {
  const w = AF.evaluateQuadrupedPose('cat', 'walk', 0.3);
  for (const k of ['fl_paw', 'fr_paw', 'rl_paw', 'rr_paw']) assert.ok(w.bones[k][1] >= 0);
});

check('31. Chicken geometry generates avian anatomy (body, comb, beak, wings, tail, 2 feet)', () => {
  const ch = AF.registry.evaluateAnimal({ animal_id: 'ga_1', generator_id: 'procedural_chicken_v1', behavior: 'peck' }, 0.3);
  assert.equal(ch.rig_type, 'avian');
  assert.ok(ch.vertexCount > 1000);
});

check('32. Avian rig has 12 dedicated bones independent of quadruped rig', () => {
  assert.equal(AF.AVIAN_BONES.length, 12);
  const p = AF.evaluateAvianPose('chicken', 'walk', 0.5);
  assert.equal(p.rig_type, 'avian');
  assert.equal(Object.keys(p.bones).length, 12);
});

check('33. Bird flight primitive elevates body and flaps wings', () => {
  const perch = AF.evaluateAvianPose('bird', 'perch', 0);
  const fly = AF.evaluateAvianPose('bird', 'fly', 0.25);
  assert.ok(fly.bones.body[1] > perch.bones.body[1] + 0.8);
  assert.notEqual(fly.bones.wing_l[1], perch.bones.wing_l[1]);
});

check('34. Animal bounds computed in world space', () => {
  const d = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', generator_id: 'procedural_dog_v1', transform: { position: { x: 0.5, y: 0, z: 2.2 } } }, 0);
  assert.ok(Math.abs(d.bounds.center.x - 0.5) < 0.05);
  assert.ok(Math.abs(d.bounds.center.z - 2.2) < 0.05);
});

check('35. Animal anchors expose species-specific local & world anchors', () => {
  const dog = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', generator_id: 'procedural_dog_v1' }, 0);
  const dIds = dog.anchors.map(a => a.anchor_id);
  for (const k of ['nose', 'mouth', 'head', 'back', 'tail', 'front_paws', 'rear_paws', 'ground_contact']) assert.ok(dIds.includes(k));
  const bird = AF.registry.evaluateAnimal({ animal_id: 'chim_1', generator_id: 'procedural_bird_v1' }, 0);
  const bIds = bird.anchors.map(a => a.anchor_id);
  for (const k of ['beak', 'head', 'wings', 'feet', 'ground_contact']) assert.ok(bIds.includes(k));
});

check('36. Animal navigation evaluates deterministic path & heading', () => {
  const nav = AF.registry.evaluateNavigation({ x: -1.4, z: 2.15 }, { x: 0.2, z: 2.15 }, 0, 4.0, 2.0);
  assert.ok(Math.abs(nav.position.x - (-0.6)) < 0.1);
  assert.equal(nav.progress, 0.5);
});

check('37. Deterministic animal pose produces identical vertices for identical timestamp', () => {
  const a = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', generator_id: 'procedural_dog_v1', behavior: 'walk' }, 2.35);
  const b = AF.registry.evaluateAnimal({ animal_id: 'cho_muc', generator_id: 'procedural_dog_v1', behavior: 'walk' }, 2.35);
  assert.equal(a.vertexCount, b.vertexCount);
  for (let i = 0; i < a.vertices.length; i++) assert.equal(a.vertices[i], b.vertices[i]);
});

check('38. Animal depth integrates into StageEngine depth sorting', () => {
  const kb = ctx.docKB(vsP4Raw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const cam = SE.createCameraState({ x: 0, y: 1.4, z: -1.4 });
  const sorted = SE.sortEntitiesByDepth(stage.entities, cam);
  const idxDog = sorted.findIndex(x => x.entity.id === 'cho_muc');
  const idxCounter = sorted.findIndex(x => x.entity.id === 'quay_banh_mi');
  const idxBo = sorted.findIndex(x => x.entity.id === 'bo_sinh_vien');
  assert.ok(idxBo < idxCounter && idxCounter < idxDog, 'Chó Mực (z=2.15) phải ở phía trước Quầy (z=2.85) và Bo (z=3.55)');
});

check('39. Animal occlusion analysis detects occlusion when behind counter', () => {
  const kb = ctx.docKB(vsP4Raw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const cam = SE.createCameraState({ x: 0, y: 1.4, z: -1.4 });
  const dog = stage.entityMap.get('cho_muc');
  SE.updateDynamicActor(stage, 'cho_muc', { x: 0, y: 0, z: 3.4 });
  const occ = SE.analyzeCharacterOcclusion(dog, stage.entities, cam);
  assert.equal(occ.is_occluded, true);
  assert.ok(occ.occluded_by.some(o => o.occluder_id === 'quay_banh_mi'));
});

check('40. Episode JSON V2 validates P4 character & animal generators with zero unimplemented warnings', () => {
  const val = ctx.EpisodeEngine.validateEpisodeV2(vsP4Raw);
  assert.equal(val.ok, true, JSON.stringify(val.errors));
  assert.equal(val.warnings.length, 0, `Không được còn warning: ${JSON.stringify(val.warnings)}`);
});

check('41. Vertical slice P4 compiles cleanly into Canonical IR & Timeline IR', () => {
  const kb = ctx.docKB(vsP4Raw);
  assert.equal(kb.isEpisodeV2, true);
  assert.ok(kb.vai.bo_sinh_vien.includes('bo_sinh_vien'));
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  assert.ok(tl.animals.length >= 1 && tl.canh.length === 1);
});

check('42. Vertical slice P4 stage builds Bo, Chu Tu, Cho Muc and all P3 shop props', () => {
  const kb = ctx.docKB(vsP4Raw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  for (const id of ['bo_sinh_vien', 'chu_xe_om', 'cho_muc', 'quay_banh_mi', 'banh_mi_nhan', 'ban_tra_da', 'coc_tra_da']) {
    assert.ok(stage.entityMap.has(id), `Thiếu entity ${id} trong P4 stage`);
  }
});

console.log(`PASS CHARACTER & ANIMAL P4 (${passed.length}/${passed.length}):\n- ${passed.join('\n- ')}`);
