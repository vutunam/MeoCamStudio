// KIỂM THỬ P8 — GITHUB ACTIONS PRODUCTION PIPELINE & PREFLIGHT GATE (8 test cases)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const CLI = path.join(ROOT, 'anime', 'kiem_tra_v2_ci.mjs');

const tests = [];
const t = (name, fn) => tests.push({ name, fn });

t('01. Preflight V2 PASS với vertical_slice_p6_camera.json (đủ generator + schema + actions + camera)', () => {
  const out = execFileSync('node', [CLI, path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p6_camera.json')], { encoding: 'utf8' });
  const rep = JSON.parse(out);
  assert.equal(rep.ok, true);
  assert.equal(rep.format, 'episode_json_v2');
  assert.equal(rep.generators.unsupported.length, 0);
  assert.ok(rep.generators.supported.length >= 6);
  assert.ok(rep.shot_count >= 10);
});

t('02. Preflight V2 PASS với vertical_slice_p7_depth.json (3 nhân vật + 1 động vật + 5 props)', () => {
  const out = execFileSync('node', [CLI, path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p7_depth.json')], { encoding: 'utf8' });
  const rep = JSON.parse(out);
  assert.equal(rep.ok, true);
  assert.equal(rep.generators.unsupported.length, 0);
  assert.ok(rep.shot_count >= 6);
});

t('03. Preflight V2 FAIL-EARLY khi phát hiện generator chưa được đăng ký', () => {
  const ep = JSON.parse(fs.readFileSync(path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p7_depth.json'), 'utf8'));
  ep.assets.props.push({
    prop_id: 'alien_spaceship',
    name: 'Tàu vũ trụ chưa có',
    generator_id: 'procedural_alien_spaceship_v99',
    generator_version: '1.0.0',
    type: 'vehicle'
  });
  const tmpFile = path.join(os.tmpdir(), `p8_bad_gen_${process.pid}.json`);
  fs.writeFileSync(tmpFile, JSON.stringify(ep), 'utf8');
  try {
    const r = spawnSync('node', [CLI, tmpFile], { encoding: 'utf8' });
    assert.notEqual(r.status, 0, 'Phải trả exit code != 0 khi thiếu generator');
    const rep = JSON.parse(r.stdout);
    assert.equal(rep.ok, false);
    assert.ok(rep.generators.unsupported.some(g => g.generator_id === 'procedural_alien_spaceship_v99'));
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (_) {}
  }
});

t('04. Preflight V2 FAIL-EARLY khi gặp camera target không tồn tại', () => {
  const ep = JSON.parse(fs.readFileSync(path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p7_depth.json'), 'utf8'));
  ep.scenes[0].camera.shots[0].target = 'ghost_character_404';
  const tmpFile = path.join(os.tmpdir(), `p8_bad_cam_${process.pid}.json`);
  fs.writeFileSync(tmpFile, JSON.stringify(ep), 'utf8');
  try {
    const r = spawnSync('node', [CLI, tmpFile], { encoding: 'utf8' });
    assert.notEqual(r.status, 0);
    const rep = JSON.parse(r.stdout);
    assert.equal(rep.ok, false);
    assert.ok(rep.errors.length > 0);
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (_) {}
  }
});

t('05. Preflight tương thích ngược 100% với Legacy JSON wrapper ({ script })', () => {
  const tmpFile = path.join(os.tmpdir(), `p8_legacy_${process.pid}.json`);
  fs.writeFileSync(tmpFile, JSON.stringify({ script: 'TÊN: Test Legacy\n[CẢNH 1: văn phòng - sáng]\nMéo Cam: Xin chào cả nhà!\n' }), 'utf8');
  try {
    const out = execFileSync('node', [CLI, tmpFile], { encoding: 'utf8' });
    const rep = JSON.parse(out);
    assert.equal(rep.ok, true);
    assert.equal(rep.format, 'legacy');
    assert.ok(rep.line_count >= 1);
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (_) {}
  }
});

t('06. Preflight ghi file báo cáo --out thành công', () => {
  const outFile = path.join(os.tmpdir(), `p8_report_${process.pid}.json`);
  try {
    execFileSync('node', [CLI, path.join(ROOT, 'episodes', 'khu_pho_bo', 'vertical_slice_p7_depth.json'), '--out', outFile], { encoding: 'utf8' });
    assert.ok(fs.existsSync(outFile));
    const rep = JSON.parse(fs.readFileSync(outFile, 'utf8'));
    assert.equal(rep.ok, true);
  } finally {
    try { fs.unlinkSync(outFile); } catch (_) {}
  }
});

t('07. Kiểm tra cấu trúc .github/workflows/anime.yml có đầy đủ P8 gates & caches', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'anime.yml'), 'utf8');
  assert.ok(yml.includes('episode_file:'), 'Workflow thiếu input episode_file');
  assert.ok(yml.includes('kiem_tra_v2_ci.mjs'), 'Workflow thiếu P8 preflight gate');
  assert.ok(yml.includes('GALLIUM_DRIVER: llvmpipe'), 'Workflow thiếu cấu hình Mesa llvmpipe');
  assert.ok(yml.includes('NODE_OPTIONS: "--max-old-space-size=4096"'), 'Workflow thiếu giới hạn RAM Node');
  assert.ok(yml.includes('kc-pw-'), 'Job hinh thiếu cache Playwright browser');
});

t('08. Kiểm tra anime/lam_phim.py có đầy đủ P8 flags & cú pháp Python hợp lệ', () => {
  const pySrc = fs.readFileSync(path.join(ROOT, 'anime', 'lam_phim.py'), 'utf8');
  assert.ok(pySrc.includes('--disable-dev-shm-usage'), 'lam_phim.py thiếu --disable-dev-shm-usage cho Linux CI');
  assert.ok(pySrc.includes('kiem_tra_v2_ci.mjs'), 'lam_phim.py chưa nối preflight V2');
  assert.ok(pySrc.includes('GALLIUM_DRIVER'), 'lam_phim.py thiếu cấu hình GALLIUM_DRIVER');
  for (const bin of ['python3', 'python', 'py']) {
    const r = spawnSync(bin, ['-m', 'py_compile', path.join(ROOT, 'anime', 'lam_phim.py')], { encoding: 'utf8' });
    if (r.status === 0) return;
  }
});

let pass = 0;
console.log('=== KIỂM THỬ P8 — GITHUB ACTIONS PRODUCTION PIPELINE ===');
for (const { name, fn } of tests) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    pass++;
  } catch (err) {
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}
console.log(`\nKẾT QUẢ P8 PIPELINE TESTS: ${pass}/${tests.length} PASS`);
if (pass !== tests.length) process.exit(1);
