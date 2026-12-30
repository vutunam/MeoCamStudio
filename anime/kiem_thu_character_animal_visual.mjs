// Kiểm thử hình ảnh WebGL2 thực tế (15 screenshots bắt buộc) & Benchmark cho Phase 4 (Character Factory & Animal Engine)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p4_character_animal');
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
const debugPort = 9500 + Math.floor(Math.random() * 350);
const userDataDir = path.join(REPO, '.tmp_chrome_p4_' + process.pid);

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
    const chk = await send('Runtime.evaluate', { expression: 'typeof CharacterFactory === "object" && typeof AnimalFactory === "object" && typeof StageEngine === "object"', returnByValue: true });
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

  const vsP4Json = fs.readFileSync(path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_p4_bo_cho_muc.json'), 'utf8');

  const report = await evalExpr(`(async () => {
    if (typeof datCauHinhRender === 'function') datCauHinhRender('preview');
    if (!KN) { KN = { N: new Nguoi3D(W, H), ao: { nam: aoNguoi(0), nam_balo: aoNguoi(1), nam_lam: aoNguoi(0) } }; }

    const tChar0 = performance.now();
    const boWork = CharacterFactory.registry.buildCharacter('bo_sinh_vien', 'bo_work');
    const boCasual = CharacterFactory.registry.buildCharacter('bo_sinh_vien', 'bo_casual');
    const chuTu = CharacterFactory.registry.buildCharacter('chu_xe_om', 'xe_om_work');
    const charCreateMs = Number((performance.now() - tChar0).toFixed(3));

    const studioBg = (g, title) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      const G = g.createLinearGradient(0, 0, 0, H);
      G.addColorStop(0, '#c6e4f7'); G.addColorStop(0.65, '#f2ead8'); G.addColorStop(1, '#d8cfc0');
      g.fillStyle = G; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(20, 28, 45, 0.72)';
      g.fillRect(40, 40, W - 80, 76);
      g.fillStyle = '#ffffff'; g.font = '800 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(title, W / 2, 78);
    };

    const renderCharacterShot = (vaiId, yaw, expr, title, camOpt) => {
      studioBg(G0, title);
      const k = VAI[vaiId];
      const d = dang({ yaw, x: 0, y: 0, z: 2.5, than: [0.02, 0, 0], dau: [0.01, 0, 0], tayT: [0.08, 0.14, 0.22], tayP: [0.08, 0.14, 0.22], chanT: [0, 0.04, 0], chanP: [0, 0.04, 0], sc: k.sc || 1 });
      const cam = camOpt || { x: 0, y: 0.96, z: -0.6, f: 1850, hor: 1040 };
      KN.N.anh(KN.N.tS, aoCua(vaiId));
      const t0 = performance.now();
      const B = BUOI.nhaSang;
      G0.drawImage(KN.N.ve(cam, d, matVai(vaiId, CharacterFactory.mapExpression(expr), { nx: 0.05 }), { vien: 6, khongBaLo: 1, vai: k, L: [-0.38, 0.65, -0.62], MS: B.MS, MB: B.MB, RIM: B.RIM, RD: [0.75, 0.5, 0.45] }), 0, 0, W, H);
      if (k.mu) veMu(null, G0, cam, { vai: vaiId, d }, B, { vien: 6 });
      const ms = Number((performance.now() - t0).toFixed(2));
      return { dataUrl: C.toDataURL('image/png'), renderMs: ms };
    };

    const renderAnimalShot = (cfg, absTime, title, yaw = 1.15) => {
      studioBg(G0, title);
      const ev = AnimalFactory.registry.evaluateAnimal({
        ...cfg,
        transform: { position: { x: 0, y: 0, z: 2.2 }, rotation: { x: 0, y: yaw, z: 0 }, scale: { x: 1, y: 1, z: 1 } }
      }, absTime);
      const cam = { x: 0, y: 0.48, z: 0.15, f: 2150, hor: 1120 };
      const t0 = performance.now();
      AnimalFactory.registry.renderAnimal(ev, null, G0, cam, BUOI.nhaSang, { vien: 5 });
      const ms = Number((performance.now() - t0).toFixed(2));
      return { dataUrl: C.toDataURL('image/png'), renderMs: ms, evalMs: ev.evalMs, vertices: ev.vertexCount };
    };

    const shots = [];
    // 1..3: Bo front / side / back
    shots.push({ name: '01_bo_front', ...renderCharacterShot(boWork.vai_id, Math.PI, 'happy', '01. Bo — Front View (two_block hair)') });
    shots.push({ name: '02_bo_side', ...renderCharacterShot(boWork.vai_id, Math.PI + 1.35, 'neutral', '02. Bo — Side View') });
    shots.push({ name: '03_bo_back', ...renderCharacterShot(boWork.vai_id, 0.15, 'neutral', '03. Bo — Back View') });

    // 4: Bo face expressions 2x2 grid (happy, surprised, angry, sad)
    {
      const grid = cvs(W, H), gg = grid.getContext('2d');
      gg.fillStyle = '#e8eff5'; gg.fillRect(0, 0, W, H);
      const exprs = [['happy', 0, 0], ['surprised', 540, 0], ['angry', 0, 960], ['sad', 540, 960]];
      let totalMs = 0;
      for (const [ex, gx, gy] of exprs) {
        const s = renderCharacterShot(boWork.vai_id, Math.PI, ex, ex.toUpperCase(), { x: 0, y: 1.48, z: 0.65, f: 2600, hor: 960 });
        totalMs += s.renderMs;
        gg.drawImage(C, 0, 0, W, H, gx, gy, 540, 960);
      }
      shots.push({ name: '04_bo_expressions', dataUrl: grid.toDataURL('image/png'), renderMs: Number(totalMs.toFixed(2)) });
    }

    // 5..7: Bo casual, Bo work, Chú Tư
    shots.push({ name: '05_bo_outfit_casual', ...renderCharacterShot(boCasual.vai_id, Math.PI - 0.18, 'smile', '05. Bo — Outfit: bo_casual') });
    shots.push({ name: '06_bo_outfit_work', ...renderCharacterShot(boWork.vai_id, Math.PI - 0.18, 'happy', '06. Bo — Outfit: bo_work (Apron)') });
    shots.push({ name: '07_chu_tu', ...renderCharacterShot(chuTu.vai_id, Math.PI + 0.18, 'happy', '07. Chú Tư — Distinct NPC Profile') });

    // 8..11: Chó Mực idle, walking, running, sniffing
    const dogBase = { animal_id: 'cho_muc', generator_id: 'procedural_dog_v1', appearance: { fur_color: '#c58a45', secondary_color: '#f1d9b1', collar_color: '#d9382c', ear_style: 'floppy' } };
    shots.push({ name: '08_cho_muc_idle', ...renderAnimalShot({ ...dogBase, behavior: 'idle' }, 0.2, '08. Chó Mực — Idle (Quadruped 21 bones)', 1.1) });
    shots.push({ name: '09_cho_muc_walk', ...renderAnimalShot({ ...dogBase, behavior: 'walk' }, 0.35, '09. Chó Mực — Walking Gait', 1.35) });
    shots.push({ name: '10_cho_muc_run', ...renderAnimalShot({ ...dogBase, behavior: 'run' }, 0.22, '10. Chó Mực — Running Gait', 1.35) });
    shots.push({ name: '11_cho_muc_sniff', ...renderAnimalShot({ ...dogBase, behavior: 'sniff' }, 0.5, '11. Chó Mực — Sniffing', 1.15) });

    // 12..14: Mèo, Gà, Chim
    shots.push({ name: '12_meo', ...renderAnimalShot({ animal_id: 'meo_1', generator_id: 'procedural_cat_v1', behavior: 'idle' }, 0.3, '12. Mèo — Feline Quadruped Rig', 1.15) });
    shots.push({ name: '13_ga', ...renderAnimalShot({ animal_id: 'ga_1', generator_id: 'procedural_chicken_v1', behavior: 'peck' }, 0.25, '13. Gà — Avian Rig (12 bones)', 1.2) });
    shots.push({ name: '14_chim', ...renderAnimalShot({ animal_id: 'chim_1', generator_id: 'procedural_bird_v1', behavior: 'flap_wings' }, 0.12, '14. Chim — Avian Rig (Flapping)', 1.1) });

    // 15: Vertical Slice — Bo cúi nhẹ nhìn Chó Mực đang ngửi bánh mì + Chú Tư nhìn theo trong Quán Bo P3!
    const raw = ${JSON.stringify(vsP4Json)};
    const kb = docKB(raw);
    const tl = dungKB(kb, kb.loi.map(() => 2.5));
    const stage = StageEngine.buildStageFromTimeline(tl, 0);
    const actors = [
      {
        p: { ten: 'bo_sinh_vien', vai: boWork.vai_id },
        vai: boWork.vai_id,
        balo: 0,
        d: dang({ yaw: Math.PI + 0.08, x: 0.12, y: 0, z: 3.55, than: [0.14, 0, 0], dau: [0.24, -0.08, 0], tayT: [0.12, 0.14, 0.30], tayP: [0.18, 0.16, 0.38], chanT: [0, 0.04, 0], chanP: [0, 0.04, 0], sc: boWork.vai.sc }),
        mat: () => matVai(boWork.vai_id, 'vui', { nx: -0.1, ny: 0.35 })
      },
      {
        p: { ten: 'chu_xe_om', vai: chuTu.vai_id },
        vai: chuTu.vai_id,
        balo: 0,
        d: dang({ yaw: Math.PI - 0.32, x: 1.18, y: 0, z: 3.65, than: [0.04, -0.10, 0], dau: [0.14, -0.25, 0], tayT: [0.08, 0.14, 0.25], tayP: [0.10, 0.14, 0.28], chanT: [0, 0.04, 0], chanP: [0, 0.04, 0], sc: chuTu.vai.sc }),
        mat: () => matVai(chuTu.vai_id, 'cuoi', { nx: -0.25, ny: 0.25 })
      }
    ];
    const choMucInst = {
      ...dogBase,
      behavior: 'sniff',
      transform: { position: { x: 0.18, y: 0, z: 2.05 }, rotation: { x: 0, y: 0.35, z: 0 }, scale: { x: 1.0, y: 1.0, z: 1.0 } }
    };
    const camVS = StageEngine.createCameraState({ x: 0.42, y: 1.32, z: -0.75, f: 1380, hor: 940 });
    const vsRes = StageEngine.renderStageFrame(stage, G0, camVS, actors, 5.2, { animals: [choMucInst] });
    shots.push({ name: '15_bo_cho_muc_quan_bo', dataUrl: C.toDataURL('image/png'), renderMs: vsRes.metrics.render_ms, metrics: vsRes.metrics });

    return {
      shots,
      charCreateMs,
      charMetrics: CharacterFactory.registry.getMetrics(),
      animalStats: AnimalFactory.registry.stats
    };
  })()`);

  const summary = {
    charCreateMs: report.charCreateMs,
    charMetrics: report.charMetrics,
    animalStats: report.animalStats,
    shots: []
  };
  for (const s of report.shots) {
    const b64 = s.dataUrl.replace(/^data:image\/png;base64,/, '');
    const buf = Buffer.from(b64, 'base64');
    const outPath = path.join(OUT_DIR, s.name + '.png');
    fs.writeFileSync(outPath, buf);
    summary.shots.push({
      name: s.name,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16),
      renderMs: s.renderMs,
      evalMs: s.evalMs,
      vertices: s.vertices,
      metrics: s.metrics
    });
  }
  console.log(JSON.stringify(summary, null, 2));
} finally {
  if (ws) try { ws.close(); } catch (_) {}
  chrome.kill();
  server.close();
  setTimeout(() => { try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {} }, 500);
}
