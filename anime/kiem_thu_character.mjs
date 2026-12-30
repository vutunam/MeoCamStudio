// Bộ kiểm thử chuyên biệt P4A — Data-Driven Anime Character Factory (17 test cases bắt buộc)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const html = fs.readFileSync(path.join(ROOT, 'phim.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);
const CAST_DIR = path.join(ROOT, 'series', 'khu_pho_bo', 'cast');
const VS_P3_PATH = path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_quan_bo_p3.json');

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
  return vm.runInContext('({CharacterFactory, StageEngine, EpisodeEngine, VAI, dang, kiemTraTamVoi, matNguoi, docKB, dungKB})', ctx);
}

const ctx = makeCtx();
const CF = ctx.CharacterFactory;
const SE = ctx.StageEngine;
const passed = [];
const check = (name, fn) => { fn(); passed.push(name); };

// 1. Profile validation
check('01. Profile validation rejects missing fields, invalid height & unsupported hairstyle', () => {
  const bad = CF.validateProfile({ identity: {}, body: { height: 4.5 }, hair: { hairstyle_id: 'unknown_hair' }, outfits: {} });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some(e => e.path === 'identity.character_id'));
  assert.ok(bad.errors.some(e => e.path === 'body.height'));
  assert.ok(bad.errors.some(e => e.path === 'hair.hairstyle_id'));
});

// 2. Duplicate ID
check('02. Duplicate character_id throws error on registerProfile', () => {
  assert.throws(() => CF.registerProfile(CF.getCharacter('bo_sinh_vien')), /DUPLICATE_CHARACTER_ID/);
});

// 3. Character registration (new JSON profile without extra JS)
check('03. Character registration creates new NPC purely from JSON profile', () => {
  CF.registerProfile({
    identity: { character_id: 'anh_ban_pho_p4a', generator_id: 'procedural_humanoid_anime_v1', generator_version: '1.0.0', name: 'Anh Phở', character_revision: '1.0.0', random_seed: 42 },
    body: { gender_presentation: 'male', age_appearance: 'adult', height: 1.75, belly: 0.06 },
    face: { skin_tone: '#eeb58c', eye_color: '#3a2218' },
    hair: { hairstyle_id: 'ponytail', color: '#2b2024' },
    default_outfit: 'work',
    outfits: { work: { upper_body: { type: 'tshirt', color: '#ffffff' }, lower_body: { type: 'pants', color: '#2b3240' }, apron: { enabled: true, color: '#1e3a5f' } } }
  });
  assert.ok(CF.listCharacters().includes('anh_ban_pho_p4a'));
});

// 4. Character retrieval & 4 JSON cast files on disk
check('04. Character retrieval & all 4 series cast JSON files exist and match', () => {
  for (const id of ['bo_sinh_vien', 'chu_xe_om', 'co_tap_hoa', 'ba_hang_xom']) {
    const p = CF.getCharacter(id);
    assert.ok(p && p.identity.character_id === id);
    const disk = JSON.parse(fs.readFileSync(path.join(CAST_DIR, `${id}.json`), 'utf8'));
    assert.equal(disk.identity.character_id, id);
    assert.ok(CF.getOutfit(id));
  }
});

// 5. Hair styles 0-11
check('05. Hair styles cover full KT 0-11 including 4 new procedural styles (8..11)', () => {
  const vals = new Set(Object.values(CF.HAIR_STYLES));
  for (let kt = 0; kt <= 11; kt++) {
    assert.ok(vals.has(kt), `Thiếu kiểu tóc KT=${kt}`);
  }
  assert.equal(CF.HAIR_STYLES.two_block, 8);
  assert.equal(CF.HAIR_STYLES.bob, 9);
  assert.equal(CF.HAIR_STYLES.ponytail, 10);
  assert.equal(CF.HAIR_STYLES.curly, 11);
});

// 6. Face configuration
check('06. Face configuration differs distinctly across all 4 cast members', () => {
  const bo = CF.compileCharacterToVAI('bo_sinh_vien', 'bo_work');
  const chu = CF.compileCharacterToVAI('chu_xe_om', 'xe_om_work');
  const co = CF.compileCharacterToVAI('co_tap_hoa');
  const ba = CF.compileCharacterToVAI('ba_hang_xom');
  assert.notEqual(bo.da[0], chu.da[0]);
  assert.ok(chu.mat.mep);
  assert.equal(co.mat.kinh, 1);
  assert.equal(ba.mat.gia, 1);
  assert.equal(bo.mat.kinh, 0);
});

// 7. Expression mapping & Viseme lip-sync (A/E/I/O/U/MBP/FV/OPEN/CLOSE)
check('07. Expression mapping (14+ standard) & Viseme lip-sync (including narration guard)', () => {
  for (const e of ['neutral', 'happy', 'smile', 'laugh', 'surprised', 'shocked', 'confused', 'thinking', 'angry', 'sad', 'scared', 'embarrassed', 'tired', 'speaking']) {
    assert.ok(ctx.matNguoi(CF.mapExpression(e), { eyeColor: '#4e281a' }));
  }
  for (const vs of ['A', 'E', 'I', 'O', 'U', 'MBP', 'FV', 'OPEN', 'CLOSE']) {
    assert.ok(CF.VISEME_LIST.includes(vs));
    assert.ok(ctx.matNguoi('n', { m: 0.6, viseme: vs }));
  }
  const narr = CF.evaluateLipSync(0.9, true);
  assert.equal(narr.active, false);
  const fallback = CF.evaluateLipSync(0.6, false);
  assert.equal(fallback.source, 'amplitude_fallback');
  const hint = CF.evaluateLipSync(0.6, false, 'O');
  assert.equal(hint.source, 'phoneme_viseme');
});

// 8. Body proportions
check('08. Body proportions produce distinct heights & builds (Chu Tu > Bo > Co Tap Hoa > Ba Hang Xom)', () => {
  const chu = CF.compileCharacterToVAI('chu_xe_om');
  const bo = CF.compileCharacterToVAI('bo_sinh_vien');
  const co = CF.compileCharacterToVAI('co_tap_hoa');
  const ba = CF.compileCharacterToVAI('ba_hang_xom');
  assert.ok(chu.sc > bo.sc && bo.sc > co.sc && co.sc > ba.sc);
  assert.ok(chu.bung > bo.bung);
});

// 9. Skeleton compatibility
check('09. Skeleton 17-joint dang() works cleanly across all 4 cast heights', () => {
  for (const id of ['bo_sinh_vien', 'chu_xe_om', 'co_tap_hoa', 'ba_hang_xom']) {
    const vai = CF.compileCharacterToVAI(id);
    const pose = ctx.dang({ yaw: Math.PI, x: 0, y: 0, z: 3, than: [0, 0, 0], dau: [0, 0, 0], sc: vai.sc });
    assert.equal(pose.J.length, 17);
  }
});

// 10. IK compatibility
check('10. 2-bone IK resolves within reach for cast characters', () => {
  const bo = CF.compileCharacterToVAI('bo_sinh_vien', 'bo_work');
  const pose = ctx.dang({ yaw: Math.PI, x: 0, y: 0, z: 3, than: [0, 0, 0], dau: [0, 0, 0], ikP: [0.20, 0.34, 0.32, 1, -0.5, 0], sc: bo.sc });
  assert.equal(pose._ikDiag.right.reachable, true);
});

// 11. Outfit switching
check('11. Outfit switching toggles apron/sleeves/hoodie cleanly', () => {
  const casual = CF.compileCharacterToVAI('bo_sinh_vien', 'bo_casual');
  const work = CF.compileCharacterToVAI('bo_sinh_vien', 'bo_work');
  const rain = CF.compileCharacterToVAI('bo_sinh_vien', 'bo_rain');
  assert.equal(casual.tapde, 0);
  assert.equal(work.tapde, 1);
  assert.equal(rain.taydai, 1);
  assert.equal(rain.aoK, 'hoodie');
});

// 12. Identity consistency across outfit switches
check('12. Identity consistency preserved when switching outfits (face, hair, body, voice, hash)', () => {
  const a = CF.registry.buildCharacter('bo_sinh_vien', 'bo_casual');
  const b = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work');
  assert.equal(a.identity_hash, b.identity_hash);
  assert.equal(a.vai.toc, b.vai.toc);
  assert.equal(a.vai.sc, b.vai.sc);
  assert.equal(a.vai.giong, b.vai.giong);
});

// 13. Anchor computation
check('13. Anchor computation produces local & world anchors (hand_left, hand_right, head, face, feet, body_center)', () => {
  const prof = CF.getCharacter('bo_sinh_vien');
  const ancs = CF.computeCharacterAnchors(prof, { position: { x: 0.5, y: 0, z: 3.2 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } });
  const map = new Map(ancs.map(a => [a.anchor_id, a]));
  for (const k of ['hand_left', 'hand_right', 'head', 'face', 'feet', 'body_center']) assert.ok(map.has(k));
  assert.equal(map.get('feet').world_transform.position.y, 0);
  assert.ok(map.get('head').world_transform.position.y > 1.4);
});

// 14. Determinism
check('14. Deterministic compilation produces identical VAI hash across fresh builds', () => {
  const a = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work', { bypassCache: true });
  const b = CF.registry.buildCharacter('bo_sinh_vien', 'bo_work', { bypassCache: true });
  assert.equal(a.vai._profileHash, b.vai._profileHash);
  assert.equal(a.identity_hash, b.identity_hash);
});

// 15. Episode JSON integration (referencing character_id without redeclaring full appearance)
check('15. Episode JSON V2 resolves CharacterFactory profiles cleanly via character_id', () => {
  const raw = fs.readFileSync(VS_P3_PATH, 'utf8');
  const kb = ctx.docKB(raw);
  assert.equal(kb.isEpisodeV2, true);
  assert.ok(ctx.VAI[kb.vai.bo_sinh_vien], 'Bo phải map vào VAI hợp lệ');
  assert.ok(ctx.VAI[kb.vai.chu_xe_om], 'Chú Tư phải map vào VAI hợp lệ');
});

// 16. StageEngine integration (world transform, bounds, depth, occlusion)
check('16. StageEngine builds bounds, depth and occlusion for CharacterFactory actors', () => {
  const raw = fs.readFileSync(VS_P3_PATH, 'utf8');
  const kb = ctx.docKB(raw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const cam = SE.createCameraState({ x: 0.1, y: 1.4, z: -1.2 });
  const bo = stage.entityMap.get('bo_sinh_vien');
  const occ = SE.analyzeCharacterOcclusion(bo, stage.entities, cam);
  assert.equal(occ.is_occluded, true);
  assert.ok(occ.occluded_by.some(o => o.occluder_id === 'quay_banh_mi'));
});

// 17. Legacy character compatibility
check('17. Legacy VAI characters (including legacy "bo" = Bố quê and KT 0-7) remain untouched', () => {
  assert.equal(ctx.VAI.bo.ten, 'Bố quê');
  assert.equal(ctx.VAI.nam.toc, 0);
  assert.equal(ctx.VAI.meo_cam.toc, 7);
});

console.log(`PASS CHARACTER FACTORY P4A (${passed.length}/${passed.length}):\n- ${passed.join('\n- ')}`);
