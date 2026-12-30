// P5.3 VISUAL VERIFICATION: 4 SCREENSHOTS BẮT BUỘC + VIDEO LIÊN TỤC 96 FRAMES (12 FPS x 8s, 540x960)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p5_actions');
const P53_DIR = path.join(OUT_DIR, 'p53');
const FRAMES_DIR = path.join(P53_DIR, '_frames_96');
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

fs.mkdirSync(P53_DIR, { recursive: true });
fs.mkdirSync(FRAMES_DIR, { recursive: true });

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
const userDataDir = path.join(REPO, '.tmp_chrome_p53_' + process.pid);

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
  '--window-size=540,960',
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
    const chk = await send('Runtime.evaluate', {
      expression: 'typeof ActionEngine === "object" && typeof ActionEngine.lerpAngleShortest === "function" && typeof StageEngine === "object" && typeof veMu === "function"',
      returnByValue: true
    });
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

  const vsRaw = fs.readFileSync(path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_p5_ban_hang.json'), 'utf8');

  await evalExpr(`(() => {
    if (typeof datCauHinhRender === 'function') datCauHinhRender('preview');
    if (!KN) { KN = { N: new Nguoi3D(W, H), ao: { nam: aoNguoi(0), nam_balo: aoNguoi(1), nam_lam: aoNguoi(0) } }; }
    KN.N.scale = 0.5;
    KN.N._taoTarget(540, 960);

    window.__outCvs = document.createElement('canvas');
    window.__outCvs.width = 540;
    window.__outCvs.height = 960;
    window.__outG = window.__outCvs.getContext('2d');

    window.__p5Raw = ${JSON.stringify(vsRaw)};
    window.__p5Json = JSON.parse(window.__p5Raw);
    window.__p5Plan = ActionEngine.compileActions(window.__p5Json);
    const kb = docKB(window.__p5Raw);
    const TL = dungKB(kb, kb.loi.map(() => 3.0));
    window.__p5Stage = StageEngine.buildStageFromTimeline(TL, 0);
    window.__p5DynamicPropIds = ['banh_mi_1', 'coc_tra_1', 'binh_tra_1', 'to_tien_1'];
    const dynSet = new Set(window.__p5DynamicPropIds);
    window.__p5Stage.entities = window.__p5Stage.entities.filter(e => !dynSet.has(e.id));
    window.__p5Stage.signature += '_p53_dyn';
    window.__p5Bo = CharacterFactory.registry.buildCharacter('bo_sinh_vien', 'bo_work');
    window.__p5Chu = CharacterFactory.registry.buildCharacter('chu_xe_om', 'xe_om_work');

    window.__renderP53At = (absTime, label, format = 'png') => {
      const fr = ActionEngine.evaluateActionsAt(window.__p5Plan, absTime);
      const boSt = fr.actors.bo_sinh_vien;
      const chuSt = fr.actors.chu_xe_om;
      const dogSt = fr.animals.cho_muc;

      const makeActorObj = (built, st) => {
        const p = {
          yaw: st.transform.rotation.y || Math.PI,
          x: st.transform.position.x,
          y: st.transform.position.y,
          z: st.transform.position.z,
          hx: st.weightShiftX || 0,
          hong: st.hipY || 0.668,
          gh: st.sitting ? 1 : 0,
          than: [st.bodyPitch || 0, 0, 0],
          dau: [st.headPitch || 0, st.headYaw || 0, 0],
          tayT: [0.08, 0.14, 0.22],
          tayP: [0.08, 0.14, 0.22],
          chanT: [0, 0.04, 0],
          chanP: [0, 0.04, 0],
          botT: st.botT || null,
          botP: st.botP || null,
          ikP: st.ikRight ? st.ikRight.dangIK : null,
          ikT: st.ikLeft ? st.ikLeft.dangIK : null,
          sc: built.vai.sc
        };
        if (st.sitting) { p.bT = [-0.11, 0.09, 0.30, 0]; p.bP = [0.11, 0.09, 0.30, 0]; }
        return {
          p: { ten: st.actor_id, vai: built.vai_id },
          vai: built.vai_id,
          balo: 0,
          d: dang(p),
          mat: () => matVai(built.vai_id, CharacterFactory.mapExpression(st.emotion || 'neutral'), { nx: 0, ny: 0 })
        };
      };

      const actors = [
        makeActorObj(window.__p5Bo, boSt),
        makeActorObj(window.__p5Chu, chuSt)
      ];
      const dogInst = {
        ...AnimalFactory.getAnimal('cho_muc'),
        behavior: dogSt.behavior || 'idle',
        transform: dogSt.transform,
        poseOpts: { lookPitch: dogSt.lookPitch, lookYaw: dogSt.lookYaw }
      };

      const cam = StageEngine.createCameraState({ x: 0.36, y: 1.32, z: -0.68, f: 1420, hor: 940 });
      const res = StageEngine.renderStageFrame(window.__p5Stage, G0, cam, actors, absTime, {
        animals: [dogInst],
        actionFrame: fr,
        dynamicPropIds: window.__p5DynamicPropIds
      });

      const ml = fr.metrics.microLocomotion;
      G0.setTransform(1, 0, 0, 1, 0, 0);
      G0.fillStyle = 'rgba(16, 22, 36, 0.78)';
      G0.fillRect(24, 24, W - 48, 96);
      G0.fillStyle = '#ffffff'; G0.font = '800 30px sans-serif'; G0.textAlign = 'left'; G0.textBaseline = 'middle';
      G0.fillText(label || ('P5.3 t=' + absTime.toFixed(2) + 's | Shortest-Arc Yaw'), 48, 54);
      G0.fillStyle = '#ffd966'; G0.font = '600 22px sans-serif';
      G0.fillText(
        'BoYaw:' + boSt.transform.rotation.y.toFixed(3) + ' rad | Bo(' + boSt.transform.position.x.toFixed(2) + ',' + boSt.transform.position.z.toFixed(2) + ') | Err:' + ml.ikContactErrorAfter.toFixed(3) + 'm',
        48, 92
      );

      window.__outG.drawImage(C, 0, 0, W, H, 0, 0, 540, 960);
      const dataUrl = format === 'jpeg' ? window.__outCvs.toDataURL('image/jpeg', 0.90) : window.__outCvs.toDataURL('image/png');
      return {
        dataUrl,
        boYaw: Number(boSt.transform.rotation.y.toFixed(4)),
        renderMs: res.metrics.render_ms,
        fallbackCount: res.metrics.dynamic_prop_fallback_count
      };
    };
    return true;
  })()`);

  // 1. Render 4 screenshots bắt buộc
  const SHOTS = [
    { name: '01_truoc_khi_quay', t: 7.00, label: '01. Trước khi quay (t=7.00s)' },
    { name: '02_dang_quay_giua_buoc', t: 7.22, label: '02. Đang quay giữa bước (t=7.22s)' },
    { name: '03_sau_khi_quay', t: 7.48, label: '03. Sau khi quay (t=7.48s)' },
    { name: '04_thoi_diem_trao_banh', t: 14.544, label: '04. Thời điểm trao bánh (t=14.54s)' }
  ];

  const shotResults = [];
  for (const s of SHOTS) {
    const r = await evalExpr(`window.__renderP53At(${s.t}, ${JSON.stringify(s.label)}, 'png')`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(P53_DIR, `${s.name}.png`), buf);
    shotResults.push({
      file: `${s.name}.png`,
      t: s.t,
      boYaw: r.boYaw,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12),
      renderMs: r.renderMs,
      fallbackCount: r.fallbackCount
    });
  }

  // 2. Render 96 frames thực tế (12 FPS x 8.0s): Bo bước đến bình trà (40 frames) + Bo trao bánh cho Chú Tư (56 frames)
  const FPS = 12;
  const timestamps = [];
  for (let i = 0; i < 40; i++) timestamps.push(Number((6.90 + i / FPS).toFixed(4)));
  for (let i = 0; i < 56; i++) timestamps.push(Number((12.20 + i / FPS).toFixed(4)));

  const renderTimes = [];
  const tVid0 = performance.now();
  for (let i = 0; i < timestamps.length; i++) {
    const r = await evalExpr(`window.__renderP53At(${timestamps[i]}, null, 'jpeg')`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/jpeg;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(FRAMES_DIR, `frame_${String(i).padStart(4, '0')}.jpg`), buf);
    renderTimes.push(r.renderMs);
  }
  const wallSec = Number(((performance.now() - tVid0) / 1000).toFixed(2));

  const mp4Path = path.join(OUT_DIR, 'p5_3_animation_polish_preview.mp4');
  execFileSync('ffmpeg', [
    '-y',
    '-framerate', String(FPS),
    '-i', path.join(FRAMES_DIR, 'frame_%04d.jpg'),
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-crf', '22',
    '-movflags', '+faststart',
    mp4Path
  ], { stdio: 'ignore' });
  const mp4Bytes = fs.statSync(mp4Path).size;
  fs.rmSync(FRAMES_DIR, { recursive: true, force: true });

  const avg = arr => Number((arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length)).toFixed(2));
  const report = {
    generatedAt: new Date().toISOString(),
    resolution: '540x960',
    video: {
      file: 'p5_3_animation_polish_preview.mp4',
      resolution: '540x960',
      fps: FPS,
      durationSec: Number((timestamps.length / FPS).toFixed(2)),
      actualRenderedFrames: timestamps.length,
      totalRenderWallSec: wallSec,
      avgRenderMs: avg(renderTimes),
      bytes: mp4Bytes
    },
    shots: shotResults
  };

  fs.writeFileSync(path.join(OUT_DIR, 'p53_benchmark.json'), JSON.stringify(report, null, 2));
  console.log('P5.3 RENDERED 4 SCREENSHOTS + 96-FRAME 12FPS VIDEO SUCCESSFULLY:');
  console.table(shotResults);
  console.log('VIDEO:', report.video);
} finally {
  if (ws) try { ws.close(); } catch (_) {}
  try { chrome.kill(); } catch (_) {}
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
}
