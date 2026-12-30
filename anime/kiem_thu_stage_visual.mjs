// Kiểm thử hình ảnh WebGL2 thực tế & Benchmark cho Vertical Slice Quán Bo (Phase 2)
// Dùng trực tiếp Node 25 native (http + fetch + WebSocket) + Chrome headless (SwiftShader WebGL2), không cần cài thư viện ngoài.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p2_vertical_slice');
const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  process.env.CHROME_PATH
].filter(Boolean);

const chromeBin = CHROME_CANDIDATES.find(p => fs.existsSync(p));
if (!chromeBin) {
  console.error('BLOCKED: Không tìm thấy Google Chrome trên máy local.');
  process.exit(2);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.png': 'image/png'
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const fullPath = path.resolve(REPO, '.' + urlPath);
  if (!fullPath.startsWith(REPO) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const httpPort = server.address().port;
const debugPort = 9222 + Math.floor(Math.random() * 500);
const userDataDir = path.join(REPO, '.tmp_chrome_p2_' + process.pid);

const chrome = spawn(chromeBin, [
  '--headless=new',
  '--disable-gpu-sandbox',
  '--no-sandbox',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${userDataDir}`,
  '--window-size=1080,1920',
  `http://127.0.0.1:${httpPort}/anime/phim.html`
], { stdio: 'ignore' });

async function waitForTarget() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      const list = await r.json();
      const page = list.find(t => t.type === 'page' && t.url.includes('phim.html'));
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch (_) {}
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('Timeout waiting for Chrome DevTools target');
}

let ws;
try {
  const wsUrl = await waitForTarget();
  ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let msgId = 1;
  const pending = new Map();
  ws.addEventListener('message', ev => {
    const data = JSON.parse(ev.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) reject(new Error(data.error.message));
      else resolve(data.result);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = msgId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Runtime.enable');
  await new Promise(r => setTimeout(r, 800));

  const evalExpr = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text + ' ' + JSON.stringify(res.exceptionDetails.exception || {}));
    }
    return res.result ? res.result.value : null;
  };

  const vsJson = fs.readFileSync(path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_quan_bo.json'), 'utf8');

  const report = await evalExpr(`(async () => {
    const raw = ${JSON.stringify(vsJson)};
    const kb = docKB(raw);
    const tl = dungKB(kb, kb.loi.map(() => 2.5));
    const stage = StageEngine.buildStageFromTimeline(tl, 0);

    // Dùng chế độ preview 540x960 (scale = 1 trên 1080x1920 hoặc render 1080x1920 trực tiếp)
    if (typeof datCauHinhRender === 'function') datCauHinhRender('preview');

    function makeActorRenderList(boPos, chuPos, t) {
      const mk = (id, vai, pos, yaw) => ({
        p: { ten: id, vai },
        vai,
        balo: 0,
        d: dang({
          yaw: Math.PI + yaw,
          x: pos.x, y: pos.y || 0, z: pos.z,
          than: [0.02, 0, 0],
          dau: [0.01, yaw * 0.3, 0],
          tayT: [0.08, 0.14, 0.25],
          tayP: [0.12, 0.14, 0.28],
          chanT: [0, 0.04, 0],
          chanP: [0, 0.04, 0],
          sc: 1
        }),
        mat: () => matNguoi('vui', { nx: 0.05 })
      });
      return [
        mk('bo_sinh_vien', 'nam_lam', boPos, 0.08),
        mk('chu_xe_om', 'chu_xe_om', chuPos, -0.25)
      ];
    }

    const cases = [
      {
        name: 'test_a_bo_sau_quay_wide',
        label: 'Test A + D + E1: Bo sau quầy (z=3.55), Chú Tư (z=3.75), góc rộng',
        boPos: { x: 0.05, y: 0, z: 3.55 },
        chuPos: { x: 1.15, y: 0, z: 3.75 },
        cam: StageEngine.createCameraState({ x: 0.1, y: 1.45, z: -1.4, f: 1220, hor: 940 }),
        t: 1.0
      },
      {
        name: 'test_b_bo_truoc_quay_medium',
        label: 'Test B + E2: Bo trước quầy (z=2.15), góc ngang nhìn quầy',
        boPos: { x: 0.05, y: 0, z: 2.15 },
        chuPos: { x: 1.15, y: 0, z: 3.75 },
        cam: StageEngine.createCameraState({ x: 0.15, y: 1.38, z: -0.95, f: 1460, hor: 930 }),
        t: 7.0
      },
      {
        name: 'test_c_cot_dien_che_bo_closeup',
        label: 'Test C + E3: Cột điện tiền cảnh (z=1.55) che Bo (z=3.25), góc cận',
        boPos: { x: -0.25, y: 0, z: 3.25 },
        chuPos: { x: 1.15, y: 0, z: 3.75 },
        cam: StageEngine.createCameraState({ x: -0.22, y: 1.38, z: -0.75, f: 1720, hor: 910 }),
        t: 14.0
      }
    ];

    const outputs = [];
    for (const tc of cases) {
      const actors = makeActorRenderList(tc.boPos, tc.chuPos, tc.t);
      const res = StageEngine.renderStageFrame(stage, G0, tc.cam, actors, tc.t);
      const occ = StageEngine.analyzeCharacterOcclusion(stage.entityMap.get('bo_sinh_vien'), stage.entities, tc.cam);
      const dataUrl = C.toDataURL('image/png');
      outputs.push({ name: tc.name, label: tc.label, metrics: res.metrics, occlusion: occ, dataUrl });
    }

    // Test F: Determinism (render lại Test A lần 2 với cùng tham số)
    const tc0 = cases[0];
    const actors0b = makeActorRenderList(tc0.boPos, tc0.chuPos, tc0.t);
    const res0b = StageEngine.renderStageFrame(stage, G0, tc0.cam, actors0b, tc0.t);
    const dataUrl0b = C.toDataURL('image/png');

    return {
      outputs,
      determinism: {
        byteIdentical: outputs[0].dataUrl === dataUrl0b,
        renderMs2: res0b.metrics.render_ms
      }
    };
  })()`);

  const summary = { cases: [], determinism: report.determinism };
  for (const o of report.outputs) {
    const b64 = o.dataUrl.replace(/^data:image\/png;base64,/, '');
    const buf = Buffer.from(b64, 'base64');
    const outPath = path.join(OUT_DIR, o.name + '.png');
    fs.writeFileSync(outPath, buf);
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
    summary.cases.push({
      name: o.name,
      label: o.label,
      file: outPath,
      bytes: buf.length,
      sha256,
      metrics: o.metrics,
      is_occluded: o.occlusion.is_occluded,
      occluded_by: o.occlusion.occluded_by.map(x => x.occluder_id)
    });
  }
  console.log(JSON.stringify(summary, null, 2));
} finally {
  if (ws) try { ws.close(); } catch (_) {}
  chrome.kill();
  server.close();
  setTimeout(() => { try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {} }, 500);
}
