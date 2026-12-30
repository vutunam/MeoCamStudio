// Chụp 4 ảnh kiểm chứng P4A bổ sung: Cô Tạp Hóa, Bà Hàng Xóm, 4 kiểu tóc mới KT 8-11, và cả 4 nhân vật trong StageEngine Quán Bo
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p4a_character_factory');
const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  process.env.CHROME_PATH
].filter(Boolean);

const chromeBin = CHROME_CANDIDATES.find(p => fs.existsSync(p));
if (!chromeBin) { console.error('BLOCKED: Chrome not found.'); process.exit(2); }
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const fullPath = path.resolve(REPO, '.' + decodeURIComponent((req.url || '/').split('?')[0]));
  if (!fullPath.startsWith(REPO) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fullPath).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const httpPort = server.address().port;
const debugPort = 9650 + Math.floor(Math.random() * 250);
const userDataDir = path.join(REPO, '.tmp_chrome_p4a_' + process.pid);

const chrome = spawn(chromeBin, [
  '--headless=new', '--disable-gpu-sandbox', '--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist',
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  `--remote-debugging-port=${debugPort}`, `--user-data-dir=${userDataDir}`, '--window-size=1080,1920',
  `http://127.0.0.1:${httpPort}/anime/phim.html`
], { stdio: 'ignore' });

async function waitForTarget() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      const page = list.find(t => t.type === 'page' && t.url.includes('phim.html'));
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch (_) {}
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('Timeout waiting for Chrome DevTools');
}

let ws;
try {
  ws = new WebSocket(await waitForTarget());
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
  let idSeq = 1;
  const pending = new Map();
  ws.addEventListener('message', ev => {
    const d = JSON.parse(ev.data);
    if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); }
  });
  const send = (method, params = {}) => new Promise((res, rej) => { const id = idSeq++; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable');
  for (let i = 0; i < 40; i++) {
    const chk = await send('Runtime.evaluate', { expression: 'typeof CharacterFactory === "object" && typeof CharacterFactory.compileCharacterToVAI === "function"', returnByValue: true });
    if (chk.result && chk.result.value === true) break;
    await new Promise(r => setTimeout(r, 200));
  }

  const vsP3Json = fs.readFileSync(path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_quan_bo_p3.json'), 'utf8');
  const res = await send('Runtime.evaluate', {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      if (typeof datCauHinhRender === 'function') datCauHinhRender('preview');
      if (!KN) { KN = { N: new Nguoi3D(W, H), ao: { nam: aoNguoi(0), nam_balo: aoNguoi(1), nam_lam: aoNguoi(0) } }; }

      const boV = CharacterFactory.compileCharacterToVAI('bo_sinh_vien', 'bo_work');
      const chuV = CharacterFactory.compileCharacterToVAI('chu_xe_om', 'xe_om_work');
      const coV = CharacterFactory.compileCharacterToVAI('co_tap_hoa');
      const baV = CharacterFactory.compileCharacterToVAI('ba_hang_xom');

      const drawSingle = (vaiObj, yaw, expr, label, camOpt) => {
        G0.setTransform(1, 0, 0, 1, 0, 0);
        const G = G0.createLinearGradient(0, 0, 0, H);
        G.addColorStop(0, '#c6e4f7'); G.addColorStop(0.65, '#f2ead8'); G.addColorStop(1, '#d8cfc0');
        G0.fillStyle = G; G0.fillRect(0, 0, W, H);
        G0.fillStyle = 'rgba(20,28,45,0.72)'; G0.fillRect(40, 40, W - 80, 76);
        G0.fillStyle = '#fff'; G0.font = '800 34px sans-serif'; G0.textAlign = 'center'; G0.textBaseline = 'middle';
        G0.fillText(label, W / 2, 78);
        const d = dang({ yaw, x: 0, y: 0, z: 2.5, than: [0.02, 0, 0], dau: [0.01, 0, 0], tayT: [0.08, 0.14, 0.22], tayP: [0.08, 0.14, 0.22], chanT: [0, 0.04, 0], chanP: [0, 0.04, 0], sc: vaiObj.sc || 1 });
        const cam = camOpt || { x: 0, y: 0.96, z: -0.6, f: 1850, hor: 1040 };
        KN.N.anh(KN.N.tS, aoCua(vaiObj.id));
        const B = BUOI.nhaSang;
        G0.drawImage(KN.N.ve(cam, d, matVai(vaiObj.id, CharacterFactory.mapExpression(expr), { nx: 0.05 }), { vien: 6, khongBaLo: 1, vai: vaiObj, L: [-0.38, 0.65, -0.62], MS: B.MS, MB: B.MB, RIM: B.RIM, RD: [0.75, 0.5, 0.45] }), 0, 0, W, H);
      };

      const shots = [];

      // 1. Cô Tạp Hóa (Front + Side)
      {
        const out = cvs(W, H), g = out.getContext('2d');
        drawSingle(coV, Math.PI, 'happy', 'Cô Hạnh Tạp Hóa — Front (Bob Hair + Glasses)');
        g.drawImage(C, 0, 0, W, H, 0, 0, 540, 960);
        drawSingle(coV, Math.PI + 1.25, 'neutral', 'Cô Hạnh — Side');
        g.drawImage(C, 0, 0, W, H, 540, 0, 540, 960);
        drawSingle(coV, 0.2, 'neutral', 'Cô Hạnh — Back');
        g.drawImage(C, 0, 0, W, H, 0, 960, 540, 960);
        drawSingle(coV, Math.PI, 'surprised', 'Cô Hạnh — Surprised', { x: 0, y: 1.42, z: 0.65, f: 2550, hor: 960 });
        g.drawImage(C, 0, 0, W, H, 540, 960, 540, 960);
        shots.push({ name: 'co_tap_hoa_turnaround', dataUrl: out.toDataURL('image/png') });
      }

      // 2. Bà Hàng Xóm (Front + Side + Back + Angry)
      {
        const out = cvs(W, H), g = out.getContext('2d');
        drawSingle(baV, Math.PI, 'happy', 'Bà Tám Hàng Xóm — Front (Silver Bun)');
        g.drawImage(C, 0, 0, W, H, 0, 0, 540, 960);
        drawSingle(baV, Math.PI + 1.25, 'neutral', 'Bà Tám — Side');
        g.drawImage(C, 0, 0, W, H, 540, 0, 540, 960);
        drawSingle(baV, 0.2, 'neutral', 'Bà Tám — Back');
        g.drawImage(C, 0, 0, W, H, 0, 960, 540, 960);
        drawSingle(baV, Math.PI, 'angry', 'Bà Tám — Angry', { x: 0, y: 1.32, z: 0.65, f: 2550, hor: 960 });
        g.drawImage(C, 0, 0, W, H, 540, 960, 540, 960);
        shots.push({ name: 'ba_hang_xom_turnaround', dataUrl: out.toDataURL('image/png') });
      }

      // 3. 4 kiểu tóc SDF mới (KT 8 Two-Block, KT 9 Bob, KT 10 Ponytail, KT 11 Curly)
      {
        const out = cvs(W, H), g = out.getContext('2d');
        const list = [
          [8, 'KT 8: Two-Block / Student', Math.PI - 0.35, 0, 0],
          [9, 'KT 9: Bob Hair', Math.PI - 0.35, 540, 0],
          [10, 'KT 10: Ponytail (Side-Back)', Math.PI + 1.35, 0, 960],
          [11, 'KT 11: Curly / Wavy', Math.PI - 0.35, 540, 960]
        ];
        for (const [kt, lbl, yaw, gx, gy] of list) {
          const vTmp = { ...boV, toc: kt };
          drawSingle(vTmp, yaw, 'smile', lbl, { x: 0, y: 1.48, z: 0.55, f: 2450, hor: 960 });
          g.drawImage(C, 0, 0, W, H, gx, gy, 540, 960);
        }
        shots.push({ name: 'all_4_hairstyles_new', dataUrl: out.toDataURL('image/png') });
      }

      // 4. Cả 4 nhân vật trong sân khấu 2.5D Quán Bo (StageEngine + pixel-level occlusion)
      {
        const kb = docKB(${JSON.stringify(vsP3Json)});
        const tl = dungKB(kb, kb.loi.map(() => 2.5));
        const stage = StageEngine.buildStageFromTimeline(tl, 0);
        const mkA = (id, vaiObj, pos, yaw, expr) => ({
          p: { ten: id, vai: vaiObj.id }, vai: vaiObj.id, balo: 0,
          d: dang({ yaw: Math.PI + yaw, x: pos.x, y: 0, z: pos.z, than: [0.02, 0, 0], dau: [0.01, 0, 0], tayT: [0.08, 0.14, 0.22], tayP: [0.12, 0.14, 0.28], chanT: [0, 0.04, 0], chanP: [0, 0.04, 0], sc: vaiObj.sc }),
          mat: () => matVai(vaiObj.id, CharacterFactory.mapExpression(expr), { nx: 0.05 })
        });
        const actors = [
          mkA('bo_sinh_vien', boV, { x: 0.12, z: 3.55 }, 0.05, 'happy'),
          mkA('chu_xe_om', chuV, { x: 1.18, z: 3.65 }, -0.25, 'smile'),
          mkA('co_tap_hoa', coV, { x: -0.78, z: 2.25 }, 0.35, 'happy'),
          mkA('ba_hang_xom', baV, { x: 0.62, z: 2.18 }, -0.30, 'neutral')
        ];
        const cam = StageEngine.createCameraState({ x: 0.18, y: 1.42, z: -1.65, f: 1180, hor: 960 });
        const r = StageEngine.renderStageFrame(stage, G0, cam, actors, 1.0);
        shots.push({ name: 'cast_4_in_stage_quan_bo', dataUrl: C.toDataURL('image/png'), metrics: r.metrics });
      }
      return shots;
    })()`
  });

  if (res.exceptionDetails) throw new Error(res.exceptionDetails.text + ' ' + JSON.stringify(res.exceptionDetails.exception || {}));
  const out = [];
  for (const s of res.result.value) {
    const buf = Buffer.from(s.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
    const p = path.join(OUT_DIR, s.name + '.png');
    fs.writeFileSync(p, buf);
    out.push({ name: s.name, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16), metrics: s.metrics });
  }
  console.log(JSON.stringify(out, null, 2));
} finally {
  if (ws) try { ws.close(); } catch (_) {}
  chrome.kill();
  server.close();
  setTimeout(() => { try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {} }, 500);
}
