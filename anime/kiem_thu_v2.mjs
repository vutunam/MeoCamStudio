// Bộ kiểm thử chuyên biệt cho Episode JSON V2, Strict Validator, Canonical IR, Timeline IR và Legacy Compatibility (Phase 1)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const html = fs.readFileSync(path.join(ROOT, 'phim.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);
const PILOT_PATH = path.join(REPO, 'episodes', 'khu_pho_bo', 'ep_001_ong_chu_goi_bo.json');
const SCHEMA_PATH = path.join(ROOT, 'schemas', 'episode.schema.v2.json');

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
  return vm.runInContext('({EpisodeEngine, docKB, dungKB, mayQuay, dien_, tuThe, KHO, VAI, VAT, CUCHI})', ctx);
}

const ctx = makeCtx();
const EE = ctx.EpisodeEngine;
const pilotRaw = fs.readFileSync(PILOT_PATH, 'utf8');
const pilotObj = JSON.parse(pilotRaw);
const clonePilot = () => JSON.parse(pilotRaw);

const passed = [];
const check = (name, fn) => { fn(); passed.push(name); };

// 0. Official JSON Schema V2 exists & valid JSON
check('00. Official Episode JSON Schema V2 exists & parses', () => {
  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.ok(schema.properties.schema_version && schema.properties.scenes && schema.properties.assets);
});

// 1. Valid JSON
check('01. Valid JSON passes strict validator', () => {
  const v = EE.validateEpisodeV2(clonePilot());
  assert.equal(v.ok, true, JSON.stringify(v.errors));
  assert.equal(v.errors.length, 0);
});

// 2. Invalid JSON syntax
check('02. Invalid JSON syntax rejected with exact error code', () => {
  const v = EE.validateEpisodeV2('{ "schema_version": "2.0.0", invalid }');
  assert.equal(v.ok, false);
  assert.equal(v.errors[0].code, 'INVALID_JSON_SYNTAX');
  assert.equal(v.errors[0].path, '$');
  const res = EE.compileInput('{ broken json');
  assert.equal(res.ok, false);
  assert.equal(res.validation.errors[0].code, 'INVALID_JSON_SYNTAX');
});

// 3. Invalid schema version
check('03. Invalid schema version rejected', () => {
  const ep = clonePilot();
  ep.schema_version = '1.0.0';
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'schema_version' && e.code === 'INVALID_SCHEMA_VERSION'));
});

// 4. Missing required field
check('04. Missing required field reported with exact path', () => {
  const ep = clonePilot();
  delete ep.title;
  delete ep.metadata.fps;
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'title' && e.code === 'MISSING_REQUIRED_FIELD'));
  assert.ok(v.errors.some(e => e.path === 'metadata.fps'));
});

// 5. Invalid data type
check('05. Invalid data type rejected', () => {
  const ep = clonePilot();
  ep.metadata.fps = 'thirty';
  ep.scenes = 'not-an-array';
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'metadata.fps'));
  assert.ok(v.errors.some(e => e.path === 'scenes' && e.code === 'INVALID_DATA_TYPE'));
});

// 6. Duplicate episode ID
check('06. Duplicate episode ID detected via seenEpisodeIds', () => {
  const v = EE.validateEpisodeV2(clonePilot(), { seenEpisodeIds: new Set(['kpb_001']) });
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'episode_id' && e.code === 'DUPLICATE_EPISODE_ID'));
});

// 7. Duplicate character ID
check('07. Duplicate character ID rejected', () => {
  const ep = clonePilot();
  ep.assets.characters.push(JSON.parse(JSON.stringify(ep.assets.characters[0])));
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'assets.characters[2].character_id' && e.code === 'DUPLICATE_CHARACTER_ID'));
});

// 8. Invalid character reference
check('08. Invalid character reference in scene actors rejected', () => {
  const ep = clonePilot();
  ep.scenes[0].actors[0].character_id = 'nhan_vat_ma';
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].actors[0].character_id' && e.code === 'UNKNOWN_CHARACTER_REF'));
});

// 9. Invalid animal reference
check('09. Invalid animal reference rejected', () => {
  const ep = clonePilot();
  ep.scenes[0].animals[0].animal_id = 'meo_khong_ton_tai';
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].animals[0].animal_id' && e.code === 'UNKNOWN_ANIMAL_REF'));
});

// 10. Invalid prop reference
check('10. Invalid prop reference rejected', () => {
  const ep = clonePilot();
  ep.scenes[0].props[0].prop_id = 'dao_cu_la';
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].props[0].prop_id' && e.code === 'UNKNOWN_PROP_REF'));
});

// 11. Invalid location reference
check('11. Invalid location reference rejected', () => {
  const ep = clonePilot();
  ep.scenes[0].location_id = 'sao_hoa';
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].location_id' && e.code === 'UNKNOWN_LOCATION_REF'));
});

// 12. Invalid action actor
check('12. Invalid action actor rejected with exact path', () => {
  const ep = clonePilot();
  ep.scenes[0].actions[2].actor_id = 'chu_tu';
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].actions[2].actor_id' && e.code === 'UNKNOWN_ACTION_ACTOR' && e.message.includes('chu_tu')));
});

// 13. Invalid action target
check('13. Invalid action target rejected', () => {
  const ep = clonePilot();
  ep.scenes[0].actions[0].target_id = 'muc_tieu_khong_co';
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].actions[0].target_id' && e.code === 'UNKNOWN_ACTION_TARGET'));
});

// 14. Invalid camera target
check('14. Invalid camera target rejected', () => {
  const ep = clonePilot();
  ep.scenes[0].camera.shots[0].target = 'ai_do_khong_co';
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].camera.shots[0].target' && e.code === 'UNKNOWN_CAMERA_TARGET'));
});

// 15. Invalid speaker
check('15. Invalid speaker rejected', () => {
  const ep = clonePilot();
  ep.scenes[0].dialogue[0].speaker_id = 'nguoi_la';
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].dialogue[0].speaker_id' && e.code === 'UNKNOWN_SPEAKER'));
});

// 16. Negative duration
check('16. Negative duration rejected on scene and action', () => {
  const ep = clonePilot();
  ep.scenes[0].duration = -5;
  ep.scenes[0].actions[0].duration = -1;
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].duration' && e.code === 'INVALID_DURATION'));
  assert.ok(v.errors.some(e => e.path === 'scenes[0].actions[0].duration' && e.code === 'INVALID_DURATION'));
});

// 17. Invalid time
check('17. Invalid start_time (negative & beyond scene duration) rejected', () => {
  const ep = clonePilot();
  ep.scenes[0].actions[0].start_time = -0.5;
  ep.scenes[0].actions[1].start_time = 999;
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].actions[0].start_time' && e.code === 'INVALID_TIME'));
  assert.ok(v.errors.some(e => e.path === 'scenes[0].actions[1].start_time' && e.code === 'INVALID_TIME'));
});

// 18. Invalid transform
check('18. Invalid transform (non-positive scale, missing axis, NaN) rejected', () => {
  const ep = clonePilot();
  ep.scenes[0].actors[0].transform = {
    position: { x: 0, y: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 0, z: -1 }
  };
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.path === 'scenes[0].actors[0].transform.position.z' && e.code === 'INVALID_TRANSFORM'));
  assert.ok(v.errors.some(e => e.path === 'scenes[0].actors[0].transform.scale.y' && e.code === 'INVALID_TRANSFORM'));
  assert.ok(v.errors.some(e => e.path === 'scenes[0].actors[0].transform.scale.z' && e.code === 'INVALID_TRANSFORM'));
});

// 19. Valid parallel actions
check('19. Valid parallel actions (multi-actor & multi-channel) preserved without error', () => {
  const res = EE.compileEpisodeV2(clonePilot());
  assert.equal(res.ok, true);
  const sc0 = res.canonicalIR.scenes[0];
  // chu_xe_om chạy (locomotion) + vẫy tay (arm_hand) song song với cho_muc đi ngang qua ngửi đồ ăn
  const runAct = sc0.actions.find(a => a.action_id === 'act_chu_tu_chay_toi');
  const waveAct = sc0.actions.find(a => a.action_id === 'act_chu_tu_vay_tay');
  const dogAct = sc0.actions.find(a => a.action_id === 'act_cho_di_ngang_ngui');
  assert.ok(runAct && waveAct && dogAct);
  assert.equal(runAct.is_parallel, true);
  assert.equal(waveAct.is_parallel, true);
  assert.equal(dogAct.is_parallel, true);
  assert.ok(runAct.parallel_with.includes('act_chu_tu_vay_tay'));
  assert.ok(runAct.parallel_with.includes('act_cho_di_ngang_ngui'));
});

// 20. Invalid conflicting action
check('20. Conflicting overlapping actions on same actor & channel rejected', () => {
  const ep = clonePilot();
  ep.scenes[0].actions.push({
    action_id: 'act_conflict_walk',
    actor_id: 'chu_xe_om',
    action_type: 'walk',
    channel: 'locomotion',
    start_time: 7.0,
    duration: 2.0
  });
  const v = EE.validateEpisodeV2(ep);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => e.code === 'CONFLICTING_ACTION'));
});

// 21. Narration lip-sync disabled
check('21. Narration disables lip-sync in Canonical IR and Timeline IR', () => {
  const res = EE.compileInput(clonePilot());
  assert.equal(res.ok, true);
  const narr = res.canonicalIR.dialogue.filter(d => d.type === 'narration');
  assert.ok(narr.length >= 2);
  for (const d of narr) assert.equal(d.lip_sync_enabled, false);

  const tl = ctx.dungKB(res.kb, res.kb.loi.map(() => 2.5));
  const boP = tl.canh[0].P.bo_sinh_vien;
  // Bo trong scene 0 có 2 narration (t=0.4 & t=5.3) và chỉ 1 direct_dialogue (t=12.7) -> p.noi chỉ có đúng 1 mục ở t >= 12.7
  assert.equal(boP.noi.length, 1, 'Narration của Bo không được kích hoạt lip-sync p.noi');
  assert.ok(boP.noi[0][0] >= 12.6, 'Lip-sync của Bo chỉ được phép kích hoạt ở đoạn direct_dialogue');
});

// 22. Direct dialogue lip-sync enabled
check('22. Direct dialogue enables lip-sync in Canonical IR and Timeline IR', () => {
  const res = EE.compileInput(clonePilot());
  const directs = res.canonicalIR.dialogue.filter(d => d.type === 'direct_dialogue');
  assert.ok(directs.length >= 3);
  for (const d of directs) assert.equal(d.lip_sync_enabled, true);

  const tl = ctx.dungKB(res.kb, res.kb.loi.map(() => 2.2));
  assert.ok(tl.canh[0].P.bo_sinh_vien.noi.length === 1, 'Bo direct dialogue ở scene 0 phải kích hoạt p.noi');
  assert.ok(tl.canh[0].P.chu_xe_om.noi.length >= 1, 'Chu Tu direct dialogue ở scene 0 phải kích hoạt p.noi');
  assert.ok(tl.canh[1].P.chu_xe_om.noi.length === 1, 'Chu Tu direct dialogue ở scene 1 phải kích hoạt p.noi');
});

// 23. Offscreen dialogue
check('23. Offscreen dialogue preserves offscreen state & emits audio + subtitle', () => {
  const res = EE.compileInput(clonePilot());
  const off = res.canonicalIR.dialogue.find(d => d.type === 'offscreen_dialogue');
  assert.ok(off, 'Phải có offscreen_dialogue trong pilot');
  assert.equal(off.is_offscreen, true);
  assert.equal(off.speaker_id, 'chu_xe_om');
  const tl = ctx.dungKB(res.kb, res.kb.loi.map(() => 2.0));
  const offEntry = tl.noi.find(n => n.type === 'offscreen_dialogue');
  assert.ok(offEntry && offEntry.is_offscreen === true);
  assert.ok(tl.phude.some(p => p.dialogue_type === 'offscreen_dialogue'));
});

// 24. Asset generator not yet implemented warning
check('24. Future asset generators produce WARNING without blocking IR compilation', () => {
  const res = EE.compileEpisodeV2(clonePilot());
  assert.equal(res.ok, true);
  assert.ok(res.validation.warnings.length > 0);
  assert.ok(res.validation.warnings.some(w => w.code === 'GENERATOR_NOT_YET_IMPLEMENTED' && w.generator_id === 'procedural_quadruped_v2'));
  assert.ok(res.canonicalIR !== null);
});

// 25. Canonical IR generation (pure data, renderer-independent)
check('25. Canonical IR v2.0.0 generated as pure serializable data', () => {
  const res = EE.compileEpisodeV2(clonePilot());
  assert.equal(res.ok, true);
  const ir = res.canonicalIR;
  assert.equal(ir.canonical_ir_version, '2.0.0');
  assert.equal(ir.render_metadata.renderer_independent, true);
  for (const key of ['episode', 'metadata', 'world', 'assets', 'cast', 'scenes', 'timeline', 'events', 'actions', 'dialogue', 'camera', 'continuity', 'render_metadata']) {
    assert.ok(key in ir, `Thiếu nhóm IR: ${key}`);
  }
  const roundtrip = JSON.parse(JSON.stringify(ir));
  assert.equal(roundtrip.episode.episode_id, 'kpb_001');
  assert.equal(roundtrip.assets.characters[0].character_id, 'bo_sinh_vien');
  assert.ok(ctx.VAI.bo && ctx.VAI.bo.ten, 'Không được ghi đè ID nhân vật cũ "bo" trong VAI');
});

// 26. Timeline IR generation
check('26. Timeline IR (TL_) generated with all required Director fields', () => {
  const kb = ctx.docKB(pilotRaw);
  assert.equal(kb.isEpisodeV2, true);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  for (const key of ['canh', 'shots', 'noi', 'am', 'phude', 'luat', 'interactionIssues', 'T']) {
    assert.ok(key in tl, `Thiếu trường TL_.${key}`);
  }
  assert.equal(tl.canh.length, 2);
  assert.ok(tl.shots.length >= 5);
  assert.ok(tl.animals.length >= 1);
  assert.ok(tl.worldProps.length >= 6);
  assert.ok(tl.stageLayers.length === 2);
  assert.ok(tl.T > 20);
});

// 27. Correct absolute timeline
check('27. Relative scene times accurately converted to episode absolute timeline', () => {
  const res = EE.compileEpisodeV2(clonePilot());
  const ir = res.canonicalIR;
  const s0 = ir.scenes[0];
  const s1 = ir.scenes[1];
  assert.equal(s0.abs_start_time, 0);
  assert.equal(s0.abs_end_time, 18);
  assert.equal(s1.abs_start_time, 18);
  assert.equal(s1.abs_end_time, 26);

  const s1Act = s1.actions.find(a => a.action_id === 'act_chu_tu_chi_ngo');
  assert.equal(s1Act.rel_start_time, 1.0);
  assert.equal(s1Act.abs_start_time, 19.0);
  assert.equal(s1Act.abs_end_time, 21.5);

  const s1Dlg = s1.dialogue.find(d => d.dialogue_id === 'dlg_006');
  assert.equal(s1Dlg.rel_start_time, 1.2);
  assert.equal(s1Dlg.abs_start_time, 19.2);
});

// 28. Deterministic output for identical JSON and seed
check('28. Deterministic Canonical IR and Timeline IR across repeated compilations', () => {
  const r1 = EE.compileInput(pilotRaw);
  const r2 = EE.compileInput(pilotRaw);
  assert.deepEqual(r1.canonicalIR, r2.canonicalIR);
  const dai = r1.kb.loi.map(() => 2.0);
  const tl1 = ctx.dungKB(r1.kb, dai);
  const tl2 = ctx.dungKB(r2.kb, dai);
  assert.equal(JSON.stringify(tl1.shots), JSON.stringify(tl2.shots));
  assert.equal(JSON.stringify(tl1.noi), JSON.stringify(tl2.noi));
  assert.equal(tl1.T, tl2.T);
});

// 29. Legacy JSON compatibility
check('29. Legacy JSON wrapper routed to legacy parser without confusion', () => {
  const legacyPayload = JSON.stringify({
    script: '# Tập cũ\n[CẢNH: văn phòng | sáng]\nMéo Cam: Chào cả nhà!',
    nhac: 'tuoi_sang',
    che: ''
  });
  const det = EE.detectInputFormat(legacyPayload);
  assert.equal(det.format, 'legacy_json');
  const kb = ctx.docKB(legacyPayload);
  assert.ok(!kb.isEpisodeV2);
  assert.equal(kb.canh.length, 1);
  assert.ok(kb.loi.length >= 1);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  assert.ok(tl.shots.length > 0 && tl.T > 1);
});

// 30. Markdown compatibility
check('30. Legacy Markdown script routed to docKB parser unchanged', () => {
  const md = fs.readFileSync(path.join(ROOT, 'mau', 'test_a_office.md'), 'utf8');
  assert.equal(EE.detectInputFormat(md).format, 'markdown');
  const kb = ctx.docKB(md);
  assert.ok(!kb.isEpisodeV2);
  assert.deepEqual([...kb.canh.map(c => c.id)], ['ngoai_cong_ty', 'vp_lam_viec', 'vp_sep', 'vp_hop']);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.0));
  assert.ok(tl.shots.length > 0 && tl.T > 5);
});

// 31. Full fixture compilation + Director runtime verification
check('31. Full pilot fixture compiles & executes through Director runtime (mayQuay/dien_/tuThe)', () => {
  const kb = ctx.docKB(pilotRaw);
  assert.equal(kb.isEpisodeV2, true);
  assert.equal(kb.ten, 'Ông chú gọi Bo');
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.2));
  assert.equal(tl.canh.length, 2);
  // Kiểm tra Director thực tế tiêu thụ TL_ ở nhiều mốc thời gian trên cả 2 scene (y hệt veKB)
  for (const t of [0.2, 4.5, 8.0, 14.5, 19.0, 23.0]) {
    const sh = tl.shots.find(s => t >= s.t0 && t < s.t1) || tl.shots[tl.shots.length - 1];
    const c = tl.canh[sh.ci];
    const D = ctx.KHO[c.id];
    const P = Object.values(c.P).filter(p => p.cho && p.hien.some(([a, b]) => a <= t + 0.001 && b > t));
    const cam = ctx.mayQuay(sh, c, D, P, t);
    assert.ok(cam && Number.isFinite(cam.x) && Number.isFinite(cam.y) && Number.isFinite(cam.z), `mayQuay thất bại tại t=${t}`);
    for (const p of P) {
      const q = ctx.dien_(p, t, P, D.ngoaiTroi);
      assert.ok(q && Number.isFinite(q.x) && Number.isFinite(q.z), `dien_ thất bại cho ${p.ten} tại t=${t}`);
      const pose = ctx.tuThe(q, t);
      assert.ok(pose && typeof pose === 'object', `tuThe thất bại cho ${p.ten} tại t=${t}`);
    }
  }
});

console.log(`PASS EPISODE V2 (${passed.length}/${passed.length}):\n- ${passed.join('\n- ')}`);
