// P8 PREFLIGHT GATE — KIỂM ĐỊNH EPISODE JSON V2, GENERATORS, ACTIONS & CAMERA TRƯỚC KHI RENDER TRÊN CI
// Cách dùng: node anime/kiem_tra_v2_ci.mjs <job_or_episode.json> [--out <report.json>]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const inputPath = args[0];
const outIdx = args.indexOf('--out');
const outPath = outIdx >= 0 ? args[outIdx + 1] : null;

if (!inputPath || !fs.existsSync(inputPath)) {
  console.error('ERROR: Thiếu đường dẫn file input hợp lệ.');
  process.exit(2);
}

const rawText = fs.readFileSync(inputPath, 'utf8').replace(/^\uFEFF/, '');
let parsed = null;
try { parsed = JSON.parse(rawText); } catch (_) {}

// Nạp engine runtime trong VM sạch (chỉ mất ~0.3s, không cần Chromium)
const html = fs.readFileSync(path.join(ROOT, 'anime', 'phim.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);
const sandbox = {
  console, Math, Date, JSON, Number, String, Boolean, Array, Object, Map, Set, RegExp, Error, TypeError, RangeError,
  Float32Array, Int32Array, Uint8Array, Uint16Array, Uint32Array, ArrayBuffer, DataView, Promise, WeakMap,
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
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'anime', rel), 'utf8'), sandbox, { filename: rel });
}

const isV2 = !!(parsed && typeof parsed === 'object' && String(parsed.schema_version || '').startsWith('2.'));
const report = {
  ok: true,
  format: isV2 ? 'episode_json_v2' : 'legacy',
  input: path.relative(ROOT, path.resolve(inputPath)).replace(/\\/g, '/'),
  episode_id: isV2 ? (parsed.episode_id || 'unknown') : 'legacy',
  duration: isV2 ? Number((parsed.metadata && parsed.metadata.duration) || 0) : null,
  fps: isV2 ? Number((parsed.metadata && parsed.metadata.fps) || 24) : null,
  quality_profile: isV2 ? ((parsed.metadata && parsed.metadata.quality_profile) || 'production') : ((parsed && parsed.quality_profile) || 'production'),
  generators: { supported: [], unsupported: [] },
  errors: [],
  warnings: []
};

if (isV2) {
  const EE = sandbox.EpisodeEngine;
  const PAF = sandbox.ProceduralAssetFactory;
  const AF = sandbox.AnimalFactory;
  const AE = sandbox.ActionEngine;
  const CD = sandbox.CameraDirector;

  const compiled = EE.compileEpisodeV2(parsed);
  if (!compiled.ok) {
    report.ok = false;
    const rawErrs = compiled.errors || (compiled.validation && compiled.validation.errors) || compiled.diagnostics || [];
    for (const e of rawErrs) {
      report.errors.push(typeof e === 'string' ? { code: 'SCHEMA_V2_ERROR', message: e } : e);
    }
  }

  // Kiểm tra khả năng hỗ trợ generator thực tế trước khi cấp phát runner render
  const checkGen = (kind, id, gid) => {
    if (!gid) return;
    let supported = false;
    if (kind === 'character') {
      supported = gid === 'procedural_humanoid_anime_v1' || gid === 'character_factory_sdf_v1';
    } else if (kind === 'animal') {
      supported = !!(AF && AF.registry && AF.registry.has(gid));
    } else {
      supported = !!(PAF && PAF.registry && PAF.registry.has(gid));
    }
    if (supported) {
      report.generators.supported.push({ kind, id, generator_id: gid });
    } else {
      report.generators.unsupported.push({ kind, id, generator_id: gid });
      report.errors.push({
        code: 'UNSUPPORTED_GENERATOR',
        message: `Generator "${gid}" (${kind}: "${id}") chưa được đăng ký trong engine.`
      });
      report.ok = false;
    }
  };

  const assets = parsed.assets || {};
  for (const c of (assets.characters || [])) checkGen('character', c.character_id, c.generator_id);
  for (const a of (assets.animals || [])) checkGen('animal', a.animal_id, a.generator_id);
  for (const p of (assets.props || [])) checkGen('prop', p.prop_id, p.generator_id);
  for (const e of (assets.environments || [])) checkGen('environment', e.environment_id, e.generator_id);

  // Kiểm tra ActionEngine & CameraDirector preflight
  if (compiled.canonicalIR) {
    const actionPlan = AE.compileActions(compiled.canonicalIR);
    for (const d of (actionPlan.diagnostics || [])) {
      if (d.severity === 'ERROR') {
        report.errors.push(d);
        report.ok = false;
      } else {
        report.warnings.push(d);
      }
    }
    const camPlan = CD.compileCameraPlan(parsed, actionPlan);
    if (!camPlan.ok) {
      report.ok = false;
      for (const d of (camPlan.diagnostics || [])) {
        if (d.severity === 'ERROR') report.errors.push(d);
        else report.warnings.push(d);
      }
    }
    report.scene_count = (compiled.canonicalIR.scenes || []).length;
    report.shot_count = (camPlan.shots || []).length;
  }
} else {
  // Legacy JSON ({ script }) hoặc Markdown thuần
  const scriptText = (parsed && typeof parsed === 'object' && typeof parsed.script === 'string') ? parsed.script : rawText;
  if (!scriptText || !scriptText.trim()) {
    report.ok = false;
    report.errors.push({ code: 'EMPTY_SCRIPT', message: 'Nội dung kịch bản rỗng.' });
  } else {
    const kb = sandbox.docKB(scriptText, {});
    if (!kb || !kb.loi || !kb.loi.length) {
      report.ok = false;
      report.errors.push({ code: 'NO_DIALOGUE_LINES', message: 'Không tìm thấy câu thoại hợp lệ trong kịch bản legacy.' });
    } else {
      report.scene_count = (kb.canh || []).length;
      report.line_count = kb.loi.length;
    }
  }
}

if (outPath) {
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
}

console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);
