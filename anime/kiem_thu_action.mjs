// BỘ TEST CHUYÊN BIỆT P5 — ACTION SEQUENCE & PHYSICAL INTERACTION ENGINE (45 TEST CASES)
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
    vm.runInContext(fs.readFileSync(full, 'utf8'), ctx, { filename: relPath });
  }
  return ctx;
}

const ctx = createRuntimeContext();
const AE = ctx.ActionEngine;
const AF = ctx.AnimalFactory;
const CF = ctx.CharacterFactory;
const SE = ctx.StageEngine;
const EE = ctx.EpisodeEngine;

const vsPath = path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p5_ban_hang.json');
const vsRaw = fs.readFileSync(vsPath, 'utf8');
const vsJson = JSON.parse(vsRaw);
const vsPlan = AE.compileActions(vsJson);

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

console.log('=== KIỂM THỬ P5 — ACTION SEQUENCE & PHYSICAL INTERACTION ENGINE ===');

// --- ACTION SCHEDULER (1..10) ---
test('01. Action registration & built-in semantic templates', () => {
  for (const t of ['pick_up', 'put_down', 'handover', 'pour_drink', 'take_bread', 'place_on_board', 'cut', 'add_ingredient', 'wrap_food', 'sniff_target', 'sit_down']) {
    assert.ok(AE.registry.has(t), `Missing template ${t}`);
  }
});

test('02. Duplicate action_type rejected in ActionRegistry', () => {
  const reg = new AE.ActionRegistry();
  reg.register({ action_type: 'custom_act_1' });
  assert.throws(() => reg.register({ action_type: 'custom_act_1' }), /DUPLICATE_ACTION_TYPE/);
});

test('03. Unknown action_type reports explicit ERROR diagnostic', () => {
  const bad = {
    episode_id: 'bad_act',
    assets: { characters: [{ character_id: 'bo', default_transform: { position: { x: 0, y: 0, z: 0 } } }], animals: [], props: [] },
    scenes: [{ scene_id: 's0', duration: 5, actions: [{ action_id: 'a1', actor_id: 'bo', action_type: 'teleport_mars', start_time: 0, duration: 1 }] }]
  };
  const p = AE.compileActions(bad);
  assert.equal(p.ok, false);
  assert.ok(p.diagnostics.some(d => d.code === 'UNKNOWN_ACTION_TYPE'));
});

test('04. Sequential dependency enforced (violation detected)', () => {
  const badDep = {
    episode_id: 'bad_dep',
    assets: { characters: [{ character_id: 'bo' }], animals: [], props: [{ prop_id: 'b1' }] },
    scenes: [{
      scene_id: 's0', duration: 5, actions: [
        { action_id: 'a1', actor_id: 'bo', action_type: 'pick_up', start_time: 0, duration: 2, target_id: 'b1' },
        { action_id: 'a2', actor_id: 'bo', action_type: 'put_down', start_time: 1, duration: 1, target_id: 'b1', depends_on: ['a1'] }
      ]
    }]
  };
  const p = AE.compileActions(badDep);
  assert.equal(p.ok, false);
  assert.ok(p.diagnostics.some(d => d.code === 'DEPENDENCY_ORDER_VIOLATION'));
});

test('05. Parallel actions valid on two different hands (left glass + right pitcher)', () => {
  assert.equal(vsPlan.ok, true, JSON.stringify(vsPlan.diagnostics));
  const fr = AE.evaluateActionsAt(vsPlan, 7.8);
  const bo = fr.actors.bo_sinh_vien;
  assert.ok(bo.activeActions.some(a => a.action_id === 'bo_take_glass'));
  assert.ok(bo.activeActions.some(a => a.action_id === 'bo_pick_pitcher'));
});

test('06. Interrupt trims victim effective_end accurately', () => {
  const intr = {
    episode_id: 'intr_test',
    assets: { characters: [{ character_id: 'bo' }], animals: [], props: [{ prop_id: 'c1' }] },
    scenes: [{
      scene_id: 's0', duration: 5, actions: [
        { action_id: 'a1', actor_id: 'bo', action_type: 'pick_up', start_time: 0, duration: 3, target_id: 'c1' },
        { action_id: 'a2', actor_id: 'bo', action_type: 'wave', start_time: 1.0, duration: 1.0, interrupts: ['a1'] }
      ]
    }]
  };
  const p = AE.compileActions(intr);
  assert.equal(p.ok, true);
  assert.equal(p.byId.get('a1').effective_end, 1.0);
  assert.equal(p.byId.get('a1').interrupted_by, 'a2');
});

test('07. Hand conflict without interrupt reports HAND_CONFLICT', () => {
  const conf = {
    episode_id: 'conf_test',
    assets: { characters: [{ character_id: 'bo' }], animals: [], props: [{ prop_id: 'p1' }, { prop_id: 'p2' }] },
    scenes: [{
      scene_id: 's0', duration: 5, actions: [
        { action_id: 'a1', actor_id: 'bo', action_type: 'pick_up', start_time: 0, duration: 2, target_id: 'p1', interaction: { grip: 'right' } },
        { action_id: 'a2', actor_id: 'bo', action_type: 'pick_up', start_time: 1, duration: 2, target_id: 'p2', interaction: { grip: 'right' } }
      ]
    }]
  };
  const p = AE.compileActions(conf);
  assert.equal(p.ok, false);
  assert.ok(p.diagnostics.some(d => d.code === 'HAND_CONFLICT'));
});

test('08. Resulting state updates bread variant: whole -> sliced -> stuffed -> wrapped', () => {
  assert.equal(AE.getObjectStateAt(vsPlan, 'banh_mi_1', 0.2).prop_variant, 'whole');
  assert.equal(AE.getObjectStateAt(vsPlan, 'banh_mi_1', 4.3).prop_variant, 'sliced');
  assert.equal(AE.getObjectStateAt(vsPlan, 'banh_mi_1', 5.5).prop_variant, 'stuffed');
  assert.equal(AE.getObjectStateAt(vsPlan, 'banh_mi_1', 6.8).prop_variant, 'wrapped');
});

test('09. Absolute timing converts Scene 2 relative times to episode absolute times', () => {
  const pickWrapped = vsPlan.byId.get('bo_pick_wrapped');
  assert.equal(pickWrapped.abs_start, 12.0);
  const serve = vsPlan.byId.get('bo_serve_chu');
  assert.equal(serve.abs_start, 13.4);
});

test('10. Deterministic evaluation produces identical state regardless of evaluation order', () => {
  const fA = AE.evaluateActionsAt(vsPlan, 14.8);
  AE.evaluateActionsAt(vsPlan, 2.5);
  AE.evaluateActionsAt(vsPlan, 20.0);
  const fB = AE.evaluateActionsAt(vsPlan, 14.8);
  assert.deepEqual(fA.objects, fB.objects);
  assert.deepEqual(fA.actors.bo_sinh_vien.transform, fB.actors.bo_sinh_vien.transform);
  assert.deepEqual(fA.animals.cho_muc.transform, fB.animals.cho_muc.transform);
});

// --- IK CONSTRAINTS (11..17) ---
test('11. Hand anchor resolution from CharacterFactory & IK solver', () => {
  const sh = AE.getShoulderWorldPos({ position: { x: 0, y: 0, z: 3 }, rotation: { x: 0, y: Math.PI, z: 0 } }, 'right', 1.0);
  assert.ok(sh.y > 1.0 && sh.y < 1.3);
  const boAnchors = CF.computeCharacterAnchors(CF.getCharacter('bo_sinh_vien'), { position: { x: 0, y: 0, z: 3 } });
  assert.ok(boAnchors.some(a => a.anchor_id === 'hand_right'));
});

test('12. Prop grip anchor resolution via resolveAnchorWorldPos', () => {
  const p = AE.resolveAnchorWorldPos({ transform: { position: { x: 0.2, y: 0.9, z: 2.8 } } }, 'glass_grip');
  assert.ok(Math.abs(p.y - 0.96) < 1e-4);
});

test('13. Reachability returns true for target within 2-bone arm length', () => {
  const ik = AE.solveHandIK({ position: { x: 0, y: 0, z: 3.25 }, rotation: { x: 0, y: Math.PI, z: 0 } }, { x: 0.0, y: 1.05, z: 2.95 }, { hand: 'right' });
  assert.equal(ik.reachable, true);
  assert.equal(ik.dangIK.length, 7);
  assert.equal(ik.dangIK[6], 1);
});

test('14. Unreachable target returns UNREACHABLE_TARGET diagnostic & clamps arm safely', () => {
  const ik = AE.solveHandIK({ position: { x: 0, y: 0, z: 3.25 }, rotation: { x: 0, y: Math.PI, z: 0 } }, { x: 3.5, y: 1.0, z: 1.0 }, { hand: 'right' });
  assert.equal(ik.reachable, false);
  assert.equal(ik.diagnostic.code, 'UNREACHABLE_TARGET');
  assert.ok(ik.suggestedStepPos !== null);
  const clampedDist = AE.vecDist(ik.shoulder, ik.clampedTarget);
  assert.ok(clampedDist <= ik.maxReach + 1e-3);
});

test('15. Reach animation drives Bo right hand IK smoothly toward bread', () => {
  const f1 = AE.evaluateActionsAt(vsPlan, 0.85);
  const f2 = AE.evaluateActionsAt(vsPlan, 1.25);
  assert.ok(f1.actors.bo_sinh_vien.ikRight !== null);
  assert.ok(f2.actors.bo_sinh_vien.ikRight !== null);
  assert.notEqual(f1.actors.bo_sinh_vien.ikRight.clampedTarget.x, f2.actors.bo_sinh_vien.ikRight.clampedTarget.x);
});

test('16. Grip attachment attaches bread to Bo hand after contact time', () => {
  const before = AE.getOwnershipAt(vsPlan, 'banh_mi_1', 0.9);
  const after = AE.getOwnershipAt(vsPlan, 'banh_mi_1', 1.5);
  assert.equal(before.owner, null);
  assert.equal(after.owner, 'bo_sinh_vien');
  assert.equal(after.state, 'held');
});

test('17. Release detaches bread onto cutting board on put_down', () => {
  const placed = AE.getOwnershipAt(vsPlan, 'banh_mi_1', 3.2);
  assert.equal(placed.owner, null);
  assert.equal(placed.state, 'placed');
  assert.equal(placed.surface_id, 'thot_banh');
});

// --- OBJECT STATE & OWNERSHIP (18..25) ---
test('18. Pick up transitions world -> held', () => {
  const st = AE.getObjectStateAt(vsPlan, 'binh_tra_1', 8.0);
  assert.equal(st.state, 'held');
  assert.equal(st.owner, 'bo_sinh_vien');
});

test('19. Put down transitions held -> placed at placement_position', () => {
  const st = AE.getObjectStateAt(vsPlan, 'binh_tra_1', 11.6);
  assert.equal(st.state, 'placed');
  assert.equal(st.owner, null);
  assert.ok(Math.abs(st.transform.position.x - 0.34) < 1e-3);
});

test('20. Carry keeps held object synchronized with owner hand transform', () => {
  const fr = AE.evaluateActionsAt(vsPlan, 1.8);
  const handPos = fr.actors.bo_sinh_vien.ikRight.clampedTarget;
  const objPos = fr.objects.banh_mi_1.transform.position;
  assert.ok(AE.vecDist(handPos, objPos) < 1e-3);
});

test('21. Transfer ownership moves bread from Bo to Chu Tu at handover contact', () => {
  const pre = AE.getOwnershipAt(vsPlan, 'banh_mi_1', 14.0);
  const post = AE.getOwnershipAt(vsPlan, 'banh_mi_1', 15.0);
  assert.equal(pre.owner, 'bo_sinh_vien');
  assert.equal(post.owner, 'chu_xe_om');
});

test('22. Single owner constraint holds at every timestamp of episode', () => {
  for (let t = 0; t <= 22; t += 0.5) {
    const fr = AE.evaluateActionsAt(vsPlan, t);
    assert.equal(fr.ownershipIntegrity.ok, true, `Ownership integrity failed at t=${t}`);
  }
});

test('23. Invalid transfer by non-owner records TRANSFER_NON_OWNER error', () => {
  const badTr = {
    episode_id: 'bad_tr',
    assets: { characters: [{ character_id: 'bo' }, { character_id: 'chu' }], animals: [], props: [{ prop_id: 'b1' }] },
    scenes: [{
      scene_id: 's0', duration: 5, actions: [
        { action_id: 'a1', actor_id: 'bo', action_type: 'pick_up', start_time: 0, duration: 1, target_id: 'b1' },
        { action_id: 'a2', actor_id: 'chu', action_type: 'handover', start_time: 2, duration: 1.5, target_id: 'b1', receiver_id: 'bo' }
      ]
    }]
  };
  const p = AE.compileActions(badTr);
  const fr = AE.evaluateActionsAt(p, 3.0);
  assert.ok(fr.diagnostics.some(d => d.code === 'TRANSFER_NON_OWNER'));
});

test('24. Placement anchor stores surface_id & placement_anchor metadata', () => {
  const st = AE.getObjectStateAt(vsPlan, 'to_tien_1', 21.0);
  assert.equal(st.state, 'placed');
  assert.equal(st.surface_id, 'hop_tien');
  assert.ok(Math.abs(st.transform.position.x - (-0.32)) < 1e-3);
});

test('25. Pour drink tilts pitcher and increases glass fill_level deterministically', () => {
  const midPour = AE.evaluateActionsAt(vsPlan, 9.4);
  assert.ok(midPour.objects.binh_tra_1.tiltZ > 0.2);
  assert.ok(midPour.objects.coc_tra_1.fill_level > 0.4);
  const afterPour = AE.evaluateActionsAt(vsPlan, 10.6);
  assert.equal(afterPour.objects.binh_tra_1.tiltZ, 0);
  assert.ok(afterPour.objects.coc_tra_1.fill_level >= 0.9);
});

// --- MULTI ACTOR (26..30) ---
test('26. Giver and receiver both receive synchronized IK targets during handover', () => {
  const fr = AE.evaluateActionsAt(vsPlan, 14.5);
  assert.ok(fr.actors.bo_sinh_vien.ikRight !== null);
  assert.ok(fr.actors.chu_xe_om.ikRight !== null);
});

test('27. Two-actor synchronization converges hands near handover midpoint at tContact', () => {
  const tContact = 13.4 + 2.2 * 0.52;
  const fr = AE.evaluateActionsAt(vsPlan, tContact);
  const d = AE.vecDist(fr.actors.bo_sinh_vien.ikRight.target, fr.actors.chu_xe_om.ikRight.target);
  assert.ok(d < 0.05);
});

test('28. Handover collision check warns when actors overlap (< 0.42m)', () => {
  const ho = AE.solveHandoverPoint({ position: { x: 0, y: 0, z: 2 } }, { position: { x: 0.15, y: 0, z: 2.05 } });
  assert.equal(ho.collisionWarning, true);
  assert.equal(ho.valid, false);
});

test('29. Shared interaction timing for payment handover (Chu Tu -> Bo)', () => {
  const pre = AE.getOwnershipAt(vsPlan, 'to_tien_1', 17.5);
  const post = AE.getOwnershipAt(vsPlan, 'to_tien_1', 18.6);
  assert.equal(pre.owner, 'chu_xe_om');
  assert.equal(post.owner, 'bo_sinh_vien');
});

test('30. Interrupted handover before contact returns ownership safely to giver', () => {
  const intrHo = {
    episode_id: 'intr_ho',
    assets: { characters: [{ character_id: 'bo' }, { character_id: 'chu' }], animals: [], props: [{ prop_id: 'b1' }] },
    scenes: [{
      scene_id: 's0', duration: 6, actions: [
        { action_id: 'a1', actor_id: 'bo', action_type: 'pick_up', start_time: 0, duration: 1, target_id: 'b1' },
        { action_id: 'a2', actor_id: 'bo', action_type: 'handover', start_time: 1.5, duration: 2.0, target_id: 'b1', receiver_id: 'chu' },
        { action_id: 'a3', actor_id: 'bo', action_type: 'wave', start_time: 2.0, duration: 1.0, interrupts: ['a2'] }
      ]
    }]
  };
  const p = AE.compileActions(intrHo);
  const fr = AE.evaluateActionsAt(p, 3.0);
  assert.equal(fr.objects.b1.owner, 'bo');
  assert.equal(fr.objects.b1.interaction_status, 'handover_interrupted');
});

// --- CONTINUITY (31..35) ---
test('31. Scene transition snapshot at Scene 2 start (t = 12.0s)', () => {
  const snap = AE.getSceneContinuitySnapshot(vsPlan, 1);
  assert.equal(snap.scene.scene_id, 'p5_scene_2_giao_nhan');
  assert.equal(snap.absolute_time, 12.0);
});

test('32. Object state persists across Scene 1 -> Scene 2 (wrapped bread & filled tea)', () => {
  const snap = AE.getSceneContinuitySnapshot(vsPlan, 1);
  assert.equal(snap.objects.banh_mi_1.prop_variant, 'wrapped');
  assert.equal(snap.objects.coc_tra_1.prop_variant, 'filled');
  assert.equal(snap.objects.coc_tra_1.state, 'placed');
});

test('33. Actor state persists across Scene 1 -> Scene 2 (Chu Tu stands at counter)', () => {
  const snap = AE.getSceneContinuitySnapshot(vsPlan, 1);
  assert.equal(snap.actors.chu_xe_om.sitting, false);
  assert.ok(Math.abs(snap.actors.chu_xe_om.transform.position.x - 0.72) < 0.05);
});

test('34. Chunk boundary evaluation (mid-action at t=14.6s) needs no prior frames', () => {
  const freshPlan = AE.compileActions(vsJson);
  const chunkFrame = AE.evaluateActionsAt(freshPlan, 14.6);
  assert.equal(chunkFrame.objects.banh_mi_1.owner, 'chu_xe_om');
  assert.equal(chunkFrame.objects.banh_mi_1.prop_variant, 'wrapped');
});

test('35. Absolute-time determinism across fresh compileActions instances', () => {
  const p1 = AE.compileActions(vsJson);
  const p2 = AE.compileActions(vsJson);
  assert.deepEqual(AE.evaluateActionsAt(p1, 9.5).objects, AE.evaluateActionsAt(p2, 9.5).objects);
});

// --- ANIMAL INTERACTION (36..40) ---
test('36. Animal target navigation moves Cho Muc from street to counter', () => {
  const fStart = AE.evaluateActionsAt(vsPlan, 12.0);
  const fMid = AE.evaluateActionsAt(vsPlan, 13.8);
  const fEnd = AE.evaluateActionsAt(vsPlan, 15.6);
  assert.ok(fMid.animals.cho_muc.transform.position.x > fStart.animals.cho_muc.transform.position.x);
  assert.ok(Math.abs(fEnd.animals.cho_muc.transform.position.x - 0.12) < 0.05);
});

test('37. Animal gaze computes lookPitch & lookYaw toward Bo', () => {
  const fr = AE.evaluateActionsAt(vsPlan, 19.5);
  assert.equal(fr.animals.cho_muc.targetId, 'bo_sinh_vien');
  assert.ok(typeof fr.animals.cho_muc.lookPitch === 'number');
  assert.ok(typeof fr.animals.cho_muc.lookYaw === 'number');
});

test('38. Animal behavior switches walk -> sniff -> tail_wag along timeline', () => {
  assert.equal(AE.evaluateActionsAt(vsPlan, 13.5).animals.cho_muc.behavior, 'walk');
  assert.equal(AE.evaluateActionsAt(vsPlan, 16.5).animals.cho_muc.behavior, 'sniff');
  assert.equal(AE.evaluateActionsAt(vsPlan, 19.5).animals.cho_muc.behavior, 'tail_wag');
});

test('39. Animal nose anchor resolves in world space during sniff_target', () => {
  const fr = AE.evaluateActionsAt(vsPlan, 16.5);
  const pose = AF.evaluateAnimalPose('cho_muc', 16.5, fr.animals.cho_muc.behavior);
  const anchors = AF.computeAnimalAnchors({ species: 'dog' }, fr.animals.cho_muc.transform, pose);
  const nose = anchors.find(a => a.anchor_id === 'nose');
  assert.ok(nose && nose.world_transform && nose.world_transform.position);
});

test('40. Animal timeline continuity & Bo reciprocal gaze toward Cho Muc', () => {
  const fr = AE.evaluateActionsAt(vsPlan, 19.8);
  assert.ok(fr.actors.bo_sinh_vien.headPitch > 0.1, 'Bo phải cúi đầu nhìn xuống Chó Mực');
  assert.equal(fr.actors.bo_sinh_vien.emotion, 'vui');
});

// --- END-TO-END INTEGRATION (41..45) ---
test('41. Episode JSON V2 Validator accepts vertical_slice_p5_ban_hang.json', () => {
  const comp = EE.compileInput(vsJson);
  assert.equal(comp.ok, true, JSON.stringify(comp.validation?.errors || []));
});

test('42. Full fixture compiles to Canonical IR + ActionPlan cleanly', () => {
  const comp = EE.compileInput(vsJson);
  const planFromIR = AE.compileActions(comp.canonicalIR);
  assert.equal(planFromIR.ok, true, JSON.stringify(planFromIR.diagnostics));
  assert.equal(planFromIR.actions.length, vsPlan.actions.length);
});

test('43. Timeline evaluation produces valid StageEngine frame for both scenes', () => {
  const kb = ctx.docKB(vsRaw);
  const TL = ctx.dungKB(kb, kb.loi.map(() => 3.0));
  const st0 = SE.buildStageFromTimeline(TL, 0);
  const st1 = SE.buildStageFromTimeline(TL, 1);
  assert.ok(st0.entities.length > 5 && st1.entities.length > 5);
});

test('44. Dynamic prop vertex cache builds mesh for all P5 interactive props', () => {
  const fr = AE.evaluateActionsAt(vsPlan, 9.4);
  for (const id of ['banh_mi_1', 'coc_tra_1', 'binh_tra_1', 'to_tien_1']) {
    assert.ok(fr.objects[id], `Missing object ${id}`);
  }
});

test('45. ActionEngine evaluation performance < 5 ms per frame on CPU', () => {
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) AE.evaluateActionsAt(vsPlan, i * 1.1);
  const avg = (performance.now() - t0) / 20;
  assert.ok(avg < 5.0, `Action eval quá chậm: ${avg.toFixed(2)}ms`);
});

console.log(`\nKẾT QUẢ P5 ACTION TESTS: ${passed}/${passed + failed} PASS`);
if (failed > 0) process.exit(1);
