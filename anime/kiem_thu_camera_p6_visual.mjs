// P6 VISUAL VERIFICATION: 8 SHOT SCREENSHOTS + VIDEO LIÊN TỤC 120 FRAMES (12 FPS x 10s, 540x960) + CAMERA BENCHMARK
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p6_camera');
const FRAMES_DIR = path.join(OUT_DIR, '_frames_120');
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
const userDataDir = path.join(REPO, '.tmp_chrome_p6_' + process.pid);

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
      expression: 'typeof CameraDirector === "object" && typeof ActionEngine === "object" && typeof StageEngine === "object" && typeof veMu === "function"',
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

  const vsRaw = fs.readFileSync(path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_p6_camera.json'), 'utf8');

  await evalExpr(`(() => {
    if (typeof datCauHinhRender === 'function') datCauHinhRender('preview');
    if (!KN) { KN = { N: new Nguoi3D(W, H), ao: { nam: aoNguoi(0), nam_balo: aoNguoi(1), nam_lam: aoNguoi(0) } }; }
    KN.N.scale = 0.5;
    KN.N._taoTarget(540, 960);

    window.__outCvs = document.createElement('canvas');
    window.__outCvs.width = 540;
    window.__outCvs.height = 960;
    window.__outG = window.__outCvs.getContext('2d');

    window.__p6Raw = ${JSON.stringify(vsRaw)};
    window.__p6Json = JSON.parse(window.__p6Raw);
    window.__p6ActionPlan = ActionEngine.compileActions(window.__p6Json);
    window.__p6CamPlan = CameraDirector.compileCameraPlan(window.__p6Json, window.__p6ActionPlan);
    const kb = docKB(window.__p6Raw);
    const TL = dungKB(kb, kb.loi.map(() => 3.0));
    window.__p6Stage = StageEngine.buildStageFromTimeline(TL, 0);
    window.__p6DynamicPropIds = ['banh_mi_1', 'coc_tra_1', 'binh_tra_1', 'to_tien_1'];
    const dynSet = new Set(window.__p6DynamicPropIds);
    window.__p6Stage.entities = window.__p6Stage.entities.filter(e => !dynSet.has(e.id));
    window.__p6Stage.signature += '_p6_dyn';
    window.__p6Bo = CharacterFactory.registry.buildCharacter('bo_sinh_vien', 'bo_work');
    window.__p6Chu = CharacterFactory.registry.buildCharacter('chu_xe_om', 'xe_om_work');

    window.__renderP6At = (absTime, label, format = 'png') => {
      const fr = ActionEngine.evaluateActionsAt(window.__p6ActionPlan, absTime);
      const camEv = CameraDirector.evaluateCameraAt(window.__p6CamPlan, absTime, fr, { stage: window.__p6Stage });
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
        makeActorObj(window.__p6Bo, boSt),
        makeActorObj(window.__p6Chu, chuSt)
      ];
      const dogInst = {
        ...AnimalFactory.getAnimal('cho_muc'),
        behavior: dogSt.behavior || 'idle',
        transform: dogSt.transform,
        poseOpts: { lookPitch: dogSt.lookPitch, lookYaw: dogSt.lookYaw }
      };

      const res = StageEngine.renderStageFrame(window.__p6Stage, G0, camEv.cam, actors, absTime, {
        animals: [dogInst],
        actionFrame: fr,
        dynamicPropIds: window.__p6DynamicPropIds
      });

      const sh = camEv.shot;
      G0.setTransform(1, 0, 0, 1, 0, 0);
      G0.fillStyle = 'rgba(14, 20, 34, 0.78)';
      G0.fillRect(24, 24, W - 48, 96);
      G0.fillStyle = '#ffffff'; G0.font = '800 30px sans-serif'; G0.textAlign = 'left'; G0.textBaseline = 'middle';
      G0.fillText(label || ('P6 [' + sh.type.toUpperCase() + '] t=' + absTime.toFixed(2) + 's | ' + sh.target), 48, 54);
      G0.fillStyle = '#ffd966'; G0.font = '600 22px sans-serif';
      G0.fillText(
        'Cam(' + camEv.cam.x.toFixed(2) + ',' + camEv.cam.y.toFixed(2) + ',' + camEv.cam.z.toFixed(2) + ') | ' + sh.lens.focal_length + 'mm (FOV ' + sh.lens.fov_deg + '°) | Safe:' + (camEv.safeArea.ok ? 'OK' : 'WARN'),
        48, 92
      );

      window.__outG.drawImage(C, 0, 0, W, H, 0, 0, 540, 960);
      const dataUrl = format === 'jpeg' ? window.__outCvs.toDataURL('image/jpeg', 0.90) : window.__outCvs.toDataURL('image/png');
      return {
        dataUrl,
        shot: sh,
        cam: { x: camEv.cam.x, y: camEv.cam.y, z: camEv.cam.z, f: camEv.cam.f, hor: camEv.cam.hor, yaw: camEv.cam.yaw, pitch: camEv.cam.pitch },
        safeAreaOk: camEv.safeArea.ok,
        safeViolations: camEv.safeArea.violations.length,
        clippingCount: camEv.safeArea.clipping.length,
        axisViolated: camEv.continuity.axisViolated,
        fallbackCount: camEv.fallbackCount,
        camMetrics: camEv.metrics,
        renderMs: res.metrics.render_ms
      };
    };
    return true;
  })()`);

  // 1. Render 8 screenshots đại diện cho 8 loại shot khác nhau
  const SHOTS = [
    { name: '01_establishing', t: 0.80, label: '01. ESTABLISHING — Quán Bo (22mm)' },
    { name: '02_medium', t: 3.20, label: '02. MEDIUM — Bo đặt bánh mì (36mm)' },
    { name: '03_insert', t: 5.50, label: '03. INSERT — Cận ổ bánh mì nhân (72mm)' },
    { name: '04_over_the_shoulder', t: 7.80, label: '04. OVER THE SHOULDER — Bo rót trà (44mm)' },
    { name: '05_reaction', t: 10.60, label: '05. REACTION — Chú Tư tiến tới (54mm)' },
    { name: '06_tracking', t: 12.80, label: '06. TRACKING — Bám theo Chó Mực (38mm)' },
    { name: '07_two_shot', t: 14.54, label: '07. TWO-SHOT — Bo trao bánh Chú Tư (30mm)' },
    { name: '08_close_up', t: 16.80, label: '08. CLOSE-UP — Chú Tư nói chuyện (58mm)' }
  ];

  const shotResults = [];
  for (const s of SHOTS) {
    const r = await evalExpr(`window.__renderP6At(${s.t}, ${JSON.stringify(s.label)}, 'png')`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(OUT_DIR, `${s.name}.png`), buf);
    shotResults.push({
      file: `${s.name}.png`,
      t: s.t,
      shotType: r.shot.type,
      target: r.shot.target,
      focalMm: r.shot.lens.focal_length,
      camPos: `${r.cam.x.toFixed(2)},${r.cam.y.toFixed(2)},${r.cam.z.toFixed(2)}`,
      safeAreaOk: r.safeAreaOk,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12),
      renderMs: r.renderMs
    });
  }

  // 2. Render 120 frames thực tế (12 FPS x 10.0s) quét liên tục qua tất cả 10 shots (t = 0.0s -> 22.0s)
  const FPS = 12;
  const TOTAL_FRAMES = 120;
  const frameLogs = [];
  const tVid0 = performance.now();
  for (let i = 0; i < TOTAL_FRAMES; i++) {
    // Rải 120 frames qua trọn 22s của vertical slice (bao phủ đủ 10 shots + transitions + tracking + trao bánh!)
    const t = Number(((i / (TOTAL_FRAMES - 1)) * 21.8).toFixed(4));
    const r = await evalExpr(`window.__renderP6At(${t}, null, 'jpeg')`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/jpeg;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(FRAMES_DIR, `frame_${String(i).padStart(4, '0')}.jpg`), buf);
    frameLogs.push({
      frame: i, t, shotType: r.shot.type, inTransition: r.shot.in_transition,
      evalMs: r.camMetrics.evalMs, framingMs: r.camMetrics.framingMs, transitionMs: r.camMetrics.transitionMs,
      trackedCount: r.camMetrics.trackedCount, safeViolations: r.safeViolations, clipping: r.clippingCount,
      axisViolated: r.axisViolated, fallbackCount: r.fallbackCount, renderMs: r.renderMs
    });
  }
  const wallSec = Number(((performance.now() - tVid0) / 1000).toFixed(2));

  const mp4Path = path.join(OUT_DIR, 'p6_autonomous_camera_preview.mp4');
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

  const avg = arr => Number((arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length)).toFixed(3));
  const sum = arr => arr.reduce((a, b) => a + b, 0);
  const report = {
    generatedAt: new Date().toISOString(),
    resolution: '540x960',
    video: {
      file: 'p6_autonomous_camera_preview.mp4',
      resolution: '540x960',
      fps: FPS,
      durationSec: Number((TOTAL_FRAMES / FPS).toFixed(2)),
      actualRenderedFrames: TOTAL_FRAMES,
      totalRenderWallSec: wallSec,
      bytes: mp4Bytes
    },
    cameraDiagnostics: {
      avgCameraEvalMs: avg(frameLogs.map(x => x.evalMs)),
      avgFramingMs: avg(frameLogs.map(x => x.framingMs)),
      avgTransitionMs: avg(frameLogs.map(x => x.transitionMs)),
      avgTrackedObjects: avg(frameLogs.map(x => x.trackedCount)),
      totalSafeAreaViolations: sum(frameLogs.map(x => x.safeViolations)),
      totalSubjectClipping: sum(frameLogs.map(x => x.clipping)),
      totalContinuityViolations: frameLogs.filter(x => x.axisViolated).length,
      totalFallbacks: sum(frameLogs.map(x => x.fallbackCount)),
      avgRenderMs: avg(frameLogs.map(x => x.renderMs))
    },
    shots: shotResults
  };

  fs.writeFileSync(path.join(OUT_DIR, 'p6_benchmark.json'), JSON.stringify(report, null, 2));
  console.log('P6 RENDERED 8 SHOT SCREENSHOTS + 120-FRAME 12FPS VIDEO SUCCESSFULLY:');
  console.table(shotResults);
  console.log('CAMERA DIAGNOSTICS:', report.cameraDiagnostics);
  console.log('VIDEO:', report.video);
} finally {
  if (ws) try { ws.close(); } catch (_) {}
  try { chrome.kill(); } catch (_) {}
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
}
