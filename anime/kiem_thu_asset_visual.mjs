// Kiểm thử hình ảnh WebGL2 thực tế & Benchmark cho Vertical Slice Quán Bo P3 (Procedural Asset Factory)
// Chụp 4 góc camera bắt buộc: toàn cảnh phố, góc trung Bo sau quầy, góc cận bánh mì & trà đá, góc ngang Bo + Chú Tư.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p3_quan_bo');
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
const debugPort = 9400 + Math.floor(Math.random() * 400);
const userDataDir = path.join(REPO, '.tmp_chrome_p3_' + process.pid);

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
  for (let i = 0; i < 40; i++) {
    const chk = await send('Runtime.evaluate', { expression: 'typeof docKB === "function" && typeof ProceduralAssetFactory === "object" && typeof StageEngine === "object"', returnByValue: true });
    if (chk.result && chk.result.value === true) break;
    await new Promise(r => setTimeout(r, 200));
  }

  const evalExpr = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text + ' ' + JSON.stringify(res.exceptionDetails.exception || {}));
    }
    return res.result ? res.result.value : null;
  };

  const vsP3Json = fs.readFileSync(path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_quan_bo_p3.json'), 'utf8');

  const report = await evalExpr(`(async () => {
    const raw = ${JSON.stringify(vsP3Json)};
    const kb = docKB(raw);
    const tl = dungKB(kb, kb.loi.map(() => 2.5));
    const stage = StageEngine.buildStageFromTimeline(tl, 0);
    if (typeof datCauHinhRender === 'function') datCauHinhRender('preview');

    const mkActor = (id, vai, pos, yaw) => ({
      p: { ten: id, vai },
      vai,
      balo: 0,
      d: dang({
        yaw: Math.PI + yaw,
        x: pos.x, y: pos.y || 0, z: pos.z,
        than: [0.02, 0, 0],
        dau: [0.01, yaw * 0.3, 0],
        tayT: [0.08, 0.14, 0.25],
        tayP: [0.16, 0.14, 0.35],
        chanT: [0, 0.04, 0],
        chanP: [0, 0.04, 0],
        sc: 1
      }),
      mat: () => matNguoi('vui', { nx: 0.05 })
    });

    const actors = [
      mkActor('bo_sinh_vien', 'nam_lam', { x: 0.12, y: 0, z: 3.55 }, 0.08),
      mkActor('chu_xe_om', 'chu_xe_om', { x: 1.18, y: 0, z: 3.65 }, -0.25)
    ];

    const shots = [
      {
        name: 'p3_01_wide_street',
        label: 'Góc rộng toàn bộ quán Bo, nhà phố, cột điện + dây điện, cây xanh, xe máy',
        cam: StageEngine.createCameraState({ x: 0.0, y: 1.55, z: -2.1, f: 1120, hor: 980 }),
        t: 1.0
      },
      {
        name: 'p3_02_medium_bo_counter',
        label: 'Góc trung Bo sau quầy bánh mì + tủ kính (pixel-level occlusion)',
        cam: StageEngine.createCameraState({ x: 0.08, y: 1.38, z: 0.15, f: 1480, hor: 930 }),
        t: 6.0
      },
      {
        name: 'p3_03_closeup_food_drink',
        label: 'Góc cận ổ bánh mì có nhân, khay nguyên liệu, thớt dao, khăn lau & ly trà đá',
        cam: StageEngine.createCameraState({ x: 0.26, y: 1.16, z: 1.65, f: 2200, hor: 880 }),
        t: 11.0
      },
      {
        name: 'p3_04_two_actors_interaction',
        label: 'Góc ngang tương quan Bo sau quầy, Chú Tư cạnh bàn trà đá, bình trà & ghế nhựa',
        cam: StageEngine.createCameraState({ x: 0.65, y: 1.36, z: -0.35, f: 1380, hor: 940 }),
        t: 16.0
      }
    ];

    const outputs = [];
    for (const sh of shots) {
      const res = StageEngine.renderStageFrame(stage, G0, sh.cam, actors, sh.t);
      outputs.push({
        name: sh.name,
        label: sh.label,
        metrics: res.metrics,
        dataUrl: C.toDataURL('image/png')
      });
    }

    return {
      outputs,
      registryMetrics: ProceduralAssetFactory.registry.getMetrics(),
      materialMetrics: ProceduralAssetFactory.materials.getMetrics()
    };
  })()`);

  const summary = {
    cases: [],
    registryMetrics: report.registryMetrics,
    materialMetrics: report.materialMetrics
  };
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
      metrics: o.metrics
    });
  }
  console.log(JSON.stringify(summary, null, 2));
} finally {
  if (ws) try { ws.close(); } catch (_) {}
  chrome.kill();
  server.close();
  setTimeout(() => { try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {} }, 500);
}
