// Bộ kiểm thử tự động cho Procedural Anime Asset Factory (Phase 3 — 24 test cases bắt buộc)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const html = fs.readFileSync(path.join(ROOT, 'phim.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);
const VS_P3_PATH = path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_quan_bo_p3.json');
const CATALOG_PATH = path.join(ROOT, 'procedural', 'catalogs', 'khu_pho_bo.json');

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
  return vm.runInContext('({ProceduralAssetFactory, StageEngine, EpisodeEngine, docKB, dungKB, Luoi})', ctx);
}

const ctx = makeCtx();
const PAF = ctx.ProceduralAssetFactory;
const reg = PAF.registry;
const SE = ctx.StageEngine;
const vsP3Raw = fs.readFileSync(VS_P3_PATH, 'utf8');

const passed = [];
const check = (name, fn) => { fn(); passed.push(name); };

// 1. Registry registration
check('01. Registry registration exposes all procedural generator families', () => {
  const ids = reg.listIds();
  assert.ok(ids.length >= 20, `Kỳ vọng >= 20 generators, hiện có ${ids.length}`);
  for (const id of [
    'procedural_house_townhouse_v1', 'procedural_shop_front_v1', 'procedural_street_road_v1',
    'procedural_utility_pole_v1', 'procedural_street_tree_v1', 'procedural_banhmi_cart_v1',
    'procedural_plastic_table_v1', 'procedural_plastic_stool_v1', 'procedural_banhmi_v1',
    'procedural_iced_tea_glass_v1', 'procedural_motorbike_v1'
  ]) {
    assert.equal(reg.has(id), true, `Thiếu generator ${id}`);
  }
});

// 2. Duplicate generator ID
check('02. Duplicate generator ID throws error on registration', () => {
  const tmpReg = new PAF.ProceduralAssetRegistry();
  tmpReg.register({ generator_id: 'test_dup_v1', version: '1.0.0', buildGeometry() {} });
  assert.throws(() => {
    tmpReg.register({ generator_id: 'test_dup_v1', version: '1.0.0', buildGeometry() {} });
  }, /Duplicate generator_id/);
});

// 3. Unknown generator
check('03. Unknown generator rejected cleanly', () => {
  const chk = reg.validateParameters('procedural_spaceship_v9', {});
  assert.equal(chk.ok, false);
  assert.equal(chk.errors[0].code, 'UNKNOWN_GENERATOR');
  assert.throws(() => reg.buildAsset('procedural_spaceship_v9', {}), /UNKNOWN_GENERATOR/);
});

// 4. Invalid parameters
check('04. Invalid parameters (type, range, enum) rejected with details', () => {
  const r1 = reg.validateParameters('procedural_house_townhouse_v1', { floors: 99, roof_type: 'straw' });
  assert.equal(r1.ok, false);
  assert.ok(r1.errors.some(e => e.param === 'floors' && e.code === 'PARAM_OUT_OF_RANGE'));
  assert.ok(r1.errors.some(e => e.param === 'roof_type' && e.code === 'INVALID_PARAM_ENUM'));
  assert.throws(() => reg.buildAsset('procedural_banhmi_v1', { state: 'burned' }), /INVALID_GENERATOR_PARAMS/);
});

// 5. Generator version
check('05. Generator version compatibility enforced on major mismatch', () => {
  const ok = reg.buildAsset('procedural_banhmi_cart_v1', {}, { expectedVersion: '1.0.0' });
  assert.equal(ok.version, '1.0.0');
  assert.throws(() => reg.buildAsset('procedural_banhmi_cart_v1', {}, { expectedVersion: '2.0.0' }), /INCOMPATIBLE_GENERATOR_VERSION/);
});

// 6. House geometry
check('06. House geometry (Vietnamese townhouse multi-floor) produces rich mesh', () => {
  const a = reg.buildAsset('procedural_house_townhouse_v1', { floors: 2, balcony_type: 'iron_rail', has_awning: true });
  assert.ok(a.vertexCount > 400, `Nhà phố phải có chi tiết kiến trúc (hiện có ${a.vertexCount} vertices)`);
  assert.ok(a.dimensions.height >= 5.5);
});

// 7. Shop geometry
check('07. Shop front geometry produces interior depth, awning & signage', () => {
  const a = reg.buildAsset('procedural_shop_front_v1', { shop_type: 'quan_an', width: 4.2 });
  assert.ok(a.vertexCount > 250);
  assert.ok(a.localAnchors.some(x => x.anchor_id === 'shop_entrance'));
});

// 8. Road geometry
check('08. Street road geometry produces sidewalk, curb, asphalt, drain & markings', () => {
  const a = reg.buildAsset('procedural_street_road_v1', { length: 20, has_drain: true, has_markings: true });
  assert.ok(a.vertexCount > 200);
  assert.ok(a.dimensions.width >= 19.9);
});

// 9. Furniture geometry (banhmi cart, plastic table, stool)
check('09. Furniture geometry (cart, table, stool) produces realistic proportions & anchors', () => {
  const cart = reg.buildAsset('procedural_banhmi_cart_v1', { has_wheels: true, has_glass_cabinet: true });
  const table = reg.buildAsset('procedural_plastic_table_v1', { shape: 'square' });
  const stool = reg.buildAsset('procedural_plastic_stool_v1', { color: '#2f78c4' });
  assert.ok(cart.vertexCount > 600);
  assert.ok(table.vertexCount > 150);
  assert.ok(stool.vertexCount > 200);
  assert.ok(cart.localAnchors.some(x => x.anchor_id === 'counter_top'));
  assert.ok(stool.localAnchors.some(x => x.anchor_id === 'seat_center'));
});

// 10. Food geometry (4 banh mi states + tray)
check('10. Food geometry generates distinct geometry per banh mi state & tray', () => {
  const whole = reg.buildAsset('procedural_banhmi_v1', { state: 'whole' });
  const stuffed = reg.buildAsset('procedural_banhmi_v1', { state: 'stuffed' });
  const wrapped = reg.buildAsset('procedural_banhmi_v1', { state: 'wrapped' });
  const tray = reg.buildAsset('procedural_food_tray_v1', {});
  assert.ok(stuffed.vertexCount > whole.vertexCount);
  assert.ok(wrapped.vertexCount > whole.vertexCount);
  assert.ok(tray.vertexCount > 300);
});

// 11. Drink geometry (iced tea glass with ice + pitcher)
check('11. Drink geometry generates iced tea glass (tea + ice + grip) & pitcher', () => {
  const glass = reg.buildAsset('procedural_iced_tea_glass_v1', { has_ice: true, fill_ratio: 0.8 });
  const pitcher = reg.buildAsset('procedural_tea_pitcher_v1', {});
  assert.ok(glass.vertexCount > 250);
  assert.ok(glass.localAnchors.some(x => x.anchor_id === 'glass_grip'));
  assert.ok(glass.localAnchors.some(x => x.anchor_id === 'glass_base'));
  assert.ok(pitcher.vertexCount > 250);
});

// 12. Vehicle geometry (motorbike + bicycle + push cart)
check('12. Vehicle geometry generates motorbike, bicycle & push cart with distinct parts', () => {
  const moto = reg.buildAsset('procedural_motorbike_v1', { color: '#d8453a' });
  const bike = reg.buildAsset('procedural_bicycle_v1', {});
  const cart = reg.buildAsset('procedural_push_cart_v1', {});
  assert.ok(moto.vertexCount > 1000);
  assert.ok(bike.vertexCount > 400);
  assert.ok(cart.vertexCount > 200);
  assert.ok(moto.localAnchors.some(x => x.anchor_id === 'seat_center'));
});

// 13. Material selection & caching
check('13. MaterialLibrary resolves anime palette materials and caches reuse', () => {
  const lib = new PAF.MaterialLibrary();
  const m1 = lib.get('bread');
  const m2 = lib.get('bread');
  assert.strictEqual(m1, m2);
  assert.equal(lib.getMetrics().hits, 1);
  const mVar = lib.get('painted_wall', { variation: 0.3, seed: 42 });
  assert.ok(/^#[0-9a-f]{6}$/i.test(mVar.color));
});

// 14. Geometry bounds
check('14. Geometry bounds computed accurately from generated vertices', () => {
  const stool = reg.buildAsset('procedural_plastic_stool_v1', { height: 0.34, width: 0.30 });
  assert.ok(Math.abs(stool.bounds.min.y - 0) < 0.01);
  assert.ok(Math.abs(stool.bounds.max.y - 0.34) < 0.02);
});

// 15. Interaction anchors
check('15. Interaction anchors include standard + generator-specific local anchors', () => {
  const cart = reg.buildAsset('procedural_banhmi_cart_v1', {});
  const ids = cart.localAnchors.map(a => a.anchor_id);
  for (const k of ['origin', 'center', 'top', 'bottom', 'front', 'back', 'counter_top', 'bread_display', 'customer_side', 'vendor_side']) {
    assert.ok(ids.includes(k), `Thiếu anchor "${k}" trên quầy bánh mì`);
  }
});

// 16. World transform of generated geometry & anchors
check('16. World transform maps local vertices & anchors accurately into World Space', () => {
  const glass = reg.buildAsset('procedural_iced_tea_glass_v1', {});
  const tr = { position: { x: 1.2, y: 0.56, z: 3.0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
  const L = new ctx.Luoi();
  const added = PAF.appendTransformedGeometry(L, glass.vertices, glass.shadowBoxes, tr);
  assert.equal(added, glass.vertexCount);
  const wb = PAF.computeVerticesBounds(Float32Array.from(L.v));
  assert.ok(Math.abs(wb.center.x - 1.2) < 0.02);
  assert.ok(Math.abs(wb.min.y - 0.56) < 0.02);
  assert.ok(Math.abs(wb.center.z - 3.0) < 0.02);
});

// 17. Geometry cache hit
check('17. Geometry cache returns cached asset for identical parameters', () => {
  reg.invalidate('procedural_plastic_stool_v1');
  const a1 = reg.buildAsset('procedural_plastic_stool_v1', { height: 0.34, width: 0.30, color: '#2f78c4' });
  const a2 = reg.buildAsset('procedural_plastic_stool_v1', { color: '#2f78c4', width: 0.30, height: 0.34 });
  assert.equal(a1.fromCache, false);
  assert.equal(a2.fromCache, true);
  assert.strictEqual(a1.vertices, a2.vertices);
});

// 18. Cache invalidation
check('18. Cache invalidation clears cached asset and forces clean rebuild', () => {
  const removed = reg.invalidate('procedural_plastic_stool_v1');
  assert.ok(removed >= 1);
  const a3 = reg.buildAsset('procedural_plastic_stool_v1', { height: 0.34, width: 0.30, color: '#2f78c4' });
  assert.equal(a3.fromCache, false);
});

// 19. Deterministic generation
check('19. Deterministic generation produces identical vertices across fresh builds', () => {
  const a1 = reg.buildAsset('procedural_utility_pole_v1', { height: 4.8, has_wires: true }, { bypassCache: true });
  const a2 = reg.buildAsset('procedural_utility_pole_v1', { height: 4.8, has_wires: true }, { bypassCache: true });
  assert.equal(a1.vertexCount, a2.vertexCount);
  for (let i = 0; i < a1.vertices.length; i++) {
    assert.equal(a1.vertices[i], a2.vertices[i]);
  }
});

// 20. Static stage reuse
check('20. Static stage reuses cached scene and shared procedural geometries', () => {
  const cache = new SE.StageCache(8);
  const kb = ctx.docKB(vsP3Raw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const s1 = SE.buildStageFromTimeline(tl, 0, { cache });
  const s2 = SE.buildStageFromTimeline(tl, 0, { cache });
  assert.strictEqual(s1, s2);
  assert.equal(cache.getMetrics().hits, 1);
});

// 21. Episode JSON generator resolution (0 unimplemented warnings for P3 vertical slice)
check('21. Episode JSON V2 resolves all P3 procedural generators without unimplemented warnings', () => {
  const val = ctx.EpisodeEngine.validateEpisodeV2(vsP3Raw);
  assert.equal(val.ok, true, JSON.stringify(val.errors));
  assert.equal(val.warnings.length, 0, `Không được còn warning GENERATOR_NOT_YET_IMPLEMENTED: ${JSON.stringify(val.warnings)}`);
});

// 22. Missing generator error (never silently fall back to box)
check('22. Missing generator without fallback returns explicit error instead of silent box', () => {
  const res = PAF.resolveEntityAsset({ id: 'mystery', generator_id: 'procedural_unregistered_v1', parameters: {} });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'missing_generator');
  assert.ok(res.error.includes('procedural_unregistered_v1'));
});

// 23. Render integration into StageBuilder & Luoi
check('23. Render integration populates Luoi from procedural generators with zero missing generators', () => {
  const kb = ctx.docKB(vsP3Raw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const L = new ctx.Luoi();
  const built = SE.populateLuoiFromStage(L, stage, { strictGenerators: true });
  assert.equal(built.missingGenerators.length, 0);
  assert.equal(built.proceduralObjects, 19);
  assert.ok(built.vertexCount > 10000, `Quán Bo P3 phải có mesh chi tiết (hiện có ${built.vertexCount} vertices)`);
});

// 24. Vertical slice asset completeness & catalog validity
check('24. Vertical slice P3 & khu_pho_bo catalog cover all required categories', () => {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  assert.equal(catalog.catalog_id, 'khu_pho_bo');
  const allCatalogEntries = Object.values(catalog.assets).flat();
  for (const item of allCatalogEntries) {
    assert.equal(reg.has(item.generator_id), true, `Catalog tham chiếu generator chưa đăng ký: ${item.generator_id}`);
  }
  const kb = ctx.docKB(vsP3Raw);
  const tl = ctx.dungKB(kb, kb.loi.map(() => 2.5));
  const stage = SE.buildStageFromTimeline(tl, 0, { bypassCache: true });
  const cats = new Set(stage.entities.filter(e => e.proceduralAsset).map(e => e.proceduralAsset.category));
  for (const reqCat of ['architecture', 'street', 'vegetation', 'furniture', 'food', 'drink', 'household', 'vehicles']) {
    assert.ok(cats.has(reqCat), `Vertical slice P3 thiếu nhóm tài sản: ${reqCat}`);
  }
});

console.log(`PASS ASSET FACTORY P3 (${passed.length}/${passed.length}):\n- ${passed.join('\n- ')}`);
