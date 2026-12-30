// P6.1 VISUAL VERIFICATION: 10 FULL 3D CAMERA SCREENSHOTS + 120-FRAME VIDEO (12 FPS x 10s, 540x960) + 5-METRIC BENCHMARK
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p61_camera');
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
const userDataDir = path.join(REPO, '.tmp_chrome_p61_' + process.pid);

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
      expression: 'typeof CameraDirector === "object" && typeof ActionEngine === "object" && typeof StageEngine === "object" && typeof StageEngine.computeCameraBasis === "function"',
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

    window.__p61Raw = ${JSON.stringify(vsRaw)};
    window.__p61Json = JSON.parse(window.__p61Raw);
    window.__p61ActionPlan = ActionEngine.compileActions(window.__p61Json);
    const kb = docKB(window.__p61Raw);
    const TL = dungKB(kb, kb.loi.map(() => 3.0));
    window.__p61Stage = StageEngine.buildStageFromTimeline(TL, 0);
    window.__p61DynamicPropIds = ['banh_mi_1', 'coc_tra_1', 'binh_tra_1', 'to_tien_1'];
    const dynSet = new Set(window.__p61DynamicPropIds);
    window.__p61Stage.entities = window.__p61Stage.entities.filter(e => !dynSet.has(e.id));
    window.__p61Stage.signature += '_p61_dyn';
    window.__p61Bo = CharacterFactory.registry.buildCharacter('bo_sinh_vien', 'bo_work');
    window.__p61Chu = CharacterFactory.registry.buildCharacter('chu_xe_om', 'xe_om_work');

    window.__makeActorObj = (built, st) => {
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

    window.__renderP61Custom = (absTime, camSpec, label, format = 'png') => {
      const fr = ActionEngine.evaluateActionsAt(window.__p61ActionPlan, absTime);
      let cam;
      if (camSpec.shot) {
        const ev = CameraDirector.computeShotCamera(camSpec.shot, camSpec.u ?? 0.5, fr, window.__p61Stage);
        cam = ev.cam;
      } else {
        cam = StageEngine.createCameraState(camSpec);
      }
      const boSt = fr.actors.bo_sinh_vien;
      const chuSt = fr.actors.chu_xe_om;
      const dogSt = fr.animals.cho_muc;
      const actors = [
        window.__makeActorObj(window.__p61Bo, boSt),
        window.__makeActorObj(window.__p61Chu, chuSt)
      ];
      const dogInst = {
        ...AnimalFactory.getAnimal('cho_muc'),
        behavior: dogSt.behavior || 'idle',
        transform: dogSt.transform,
        poseOpts: { lookPitch: dogSt.lookPitch, lookYaw: dogSt.lookYaw }
      };

      const res = StageEngine.renderStageFrame(window.__p61Stage, G0, cam, actors, absTime, {
        animals: [dogInst],
        actionFrame: fr,
        dynamicPropIds: window.__p61DynamicPropIds
      });

      const yawDeg = (cam.yaw * 180 / Math.PI).toFixed(1);
      const pitchDeg = (cam.pitch * 180 / Math.PI).toFixed(1);
      G0.setTransform(1, 0, 0, 1, 0, 0);
      G0.fillStyle = 'rgba(14, 20, 34, 0.80)';
      G0.fillRect(24, 24, W - 48, 96);
      G0.fillStyle = '#ffffff'; G0.font = '800 30px sans-serif'; G0.textAlign = 'left'; G0.textBaseline = 'middle';
      G0.fillText(label, 48, 54);
      G0.fillStyle = '#7be3ff'; G0.font = '600 22px sans-serif';
      G0.fillText(
        'Cam(' + cam.x.toFixed(2) + ',' + cam.y.toFixed(2) + ',' + cam.z.toFixed(2) + ') | Yaw ' + yawDeg + '° | Pitch ' + pitchDeg + '° | FOV ' + cam.fov_deg + '°',
        48, 92
      );

      window.__outG.drawImage(C, 0, 0, W, H, 0, 0, 540, 960);
      const dataUrl = format === 'jpeg' ? window.__outCvs.toDataURL('image/jpeg', 0.90) : window.__outCvs.toDataURL('image/png');
      return {
        dataUrl,
        cam: { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch, f: cam.f, fov_deg: cam.fov_deg },
        renderMs: res.metrics.render_ms
      };
    };

    // Benchmark 5 chỉ số riêng theo Mục 9 P6.1
    window.__runP61Benchmark = () => {
      const DEG = Math.PI / 180;
      const t0 = performance.now();
      let lastCam = null;
      for (let i = 0; i < 2000; i++) {
        lastCam = StageEngine.createCameraState({ x: 1.2, y: 1.5, z: 0.4, yaw: (i % 360) * DEG, pitch: ((i % 60) - 30) * DEG });
      }
      const matrixCalcMs = (performance.now() - t0) / 2000;

      const t1 = performance.now();
      const b3d = { min: { x: 0, y: 0, z: 2.8 }, max: { x: 0.6, y: 1.7, z: 3.4 } };
      for (let i = 0; i < 2000; i++) {
        StageEngine.projectWorldToScreen({ x: 0.3, y: 1.4, z: 3.1 }, lastCam);
        StageEngine.projectBoundsToScreen(b3d, lastCam);
      }
      const projectionMs = (performance.now() - t1) / 2000;

      // Shader uniform upload overhead thực tế trên WebGL2
      const g = KN.N.g;
      g.useProgram(KN.N.p1);
      const locCM = g.getUniformLocation(KN.N.p1, 'CM');
      const t2 = performance.now();
      for (let i = 0; i < 500; i++) {
        g.uniformMatrix3fv(locCM, false, lastCam.CM);
      }
      const shaderUploadMs = (performance.now() - t2) / 500;

      // Depth occlusion overhead: so sánh Nguoi3D.ve có phong:tN (CO=1) vs không có (CO=0)
      const fr = ActionEngine.evaluateActionsAt(window.__p61ActionPlan, 14.54);
      const boActor = window.__makeActorObj(window.__p61Bo, fr.actors.bo_sinh_vien);
      const face = boActor.mat();
      const camTest = StageEngine.createCameraState({ x: 0.25, y: 1.45, z: -0.4, look_at: { x: 0.25, y: 1.15, z: 3.1 } });
      const S = StageEngine.getStagePhong ? StageEngine.getStagePhong(window.__p61Stage) : null;
      const tN = S && S.P ? S.P.tN : KN.N.tN0;

      const t3 = performance.now();
      for (let i = 0; i < 5; i++) KN.N.ve(camTest, boActor.d, face, { vai: VAI[boActor.vai], phong: null });
      const noOccMs = (performance.now() - t3) / 5;

      const t4 = performance.now();
      for (let i = 0; i < 5; i++) KN.N.ve(camTest, boActor.d, face, { vai: VAI[boActor.vai], phong: tN });
      const withOccMs = (performance.now() - t4) / 5;

      return {
        matrixCalcMs: Number(matrixCalcMs.toFixed(5)),
        projectionMs: Number(projectionMs.toFixed(5)),
        shaderUploadMs: Number(shaderUploadMs.toFixed(5)),
        noOcclusionCharMs: Number(noOccMs.toFixed(2)),
        withOcclusionCharMs: Number(withOccMs.toFixed(2)),
        depthOcclusionOverheadMs: Number((withOccMs - noOccMs).toFixed(2))
      };
    };
    return true;
  })()`);

  // 1. Render 10 screenshots bắt buộc theo Mục 8
  const pivot = { x: 0.30, y: 1.15, z: 3.10 };
  const SHOTS_10 = [
    { name: '01_front_view', t: 14.54, spec: { x: pivot.x, y: 1.38, z: pivot.z - 3.6, look_at: pivot, f: 1380, hor: 940 }, label: '01. FRONT VIEW (Yaw 0°)' },
    { name: '02_side_view', t: 14.54, spec: { x: pivot.x - 3.4, y: 1.38, z: pivot.z, look_at: pivot, f: 1380, hor: 940 }, label: '02. SIDE VIEW (Yaw +90°)' },
    { name: '03_rear_view', t: 14.54, spec: { x: pivot.x, y: 1.48, z: pivot.z + 3.4, look_at: pivot, f: 1380, hor: 940 }, label: '03. REAR VIEW (Yaw 180°)' },
    { name: '04_high_angle', t: 14.54, spec: { x: pivot.x + 0.4, y: 3.45, z: pivot.z - 3.4, look_at: { x: pivot.x, y: 0.85, z: pivot.z }, f: 1340, hor: 940 }, label: '04. HIGH ANGLE (Pitch -37°)' },
    { name: '05_low_angle', t: 14.54, spec: { x: pivot.x - 0.2, y: 0.42, z: pivot.z - 3.1, look_at: { x: pivot.x, y: 1.65, z: pivot.z }, f: 1340, hor: 940 }, label: '05. LOW ANGLE (Pitch +22°)' },
    { name: '06_ots_left', t: 14.54, spec: { shot: { type: 'over_the_shoulder', target: 'bo_sinh_vien', secondary_target: 'chu_xe_om', ots_side: 'left', focal_length: 36 }, u: 0.5 }, label: '06. OTS LEFT (Over Left Shoulder)' },
    { name: '07_ots_right', t: 14.54, spec: { shot: { type: 'over_the_shoulder', target: 'bo_sinh_vien', secondary_target: 'chu_xe_om', ots_side: 'right', focal_length: 36 }, u: 0.5 }, label: '07. OTS RIGHT (Over Right Shoulder)' },
    { name: '08_camera_pan', t: 14.54, spec: { shot: { type: 'pan', target: 'bo_sinh_vien', movement: 'pan_right', pan_angle: 0.72, focal_length: 34 }, u: 0.92 }, label: '08. CAMERA PAN (3D Yaw Sweep)' },
    { name: '09_camera_tilt', t: 14.54, spec: { shot: { type: 'tilt', target: 'bo_sinh_vien', movement: 'tilt_up', tilt_angle: 0.56, focal_length: 34 }, u: 0.92 }, label: '09. CAMERA TILT (3D Pitch Sweep)' },
    { name: '10_tracking', t: 12.85, spec: { shot: { type: 'follow', target: 'cho_muc', tracking_target: 'cho_muc', focal_length: 36 }, u: 0.5 }, label: '10. TRACKING / FOLLOW (Chó Mực)' }
  ];

  const shotResults = [];
  for (const s of SHOTS_10) {
    const r = await evalExpr(`window.__renderP61Custom(${s.t}, ${JSON.stringify(s.spec)}, ${JSON.stringify(s.label)}, 'png')`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(OUT_DIR, `${s.name}.png`), buf);
    shotResults.push({
      file: `${s.name}.png`,
      t: s.t,
      yawDeg: Number((r.cam.yaw * 180 / Math.PI).toFixed(1)),
      pitchDeg: Number((r.cam.pitch * 180 / Math.PI).toFixed(1)),
      camPos: `${r.cam.x.toFixed(2)},${r.cam.y.toFixed(2)},${r.cam.z.toFixed(2)}`,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12),
      renderMs: r.renderMs
    });
    console.log(`[SCREENSHOT] ${s.name}.png | yaw=${shotResults.at(-1).yawDeg}° pitch=${shotResults.at(-1).pitchDeg}° | ${buf.length}B | ${r.renderMs}ms`);
  }

  // 2. Render 120 frames thực tế (12 FPS x 10s, 540x960) thể hiện rõ front -> side -> rear, high/low, OTS L/R, pan, tilt, tracking
  const TOTAL_FRAMES = 120;
  const FPS = 12;
  const tVideoStart = Date.now();
  const renderTimes = [];
  const hashes = new Set();

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    let absTime = 14.54;
    let spec;
    let label;

    if (i < 36) {
      // 0.0 - 3.0s: Orbit 3D mượt từ front (0°) -> side (+90°) -> rear (180°)
      const u = i / 35;
      const theta = u * Math.PI; // 0 -> π
      const rad = 3.55;
      const cx = pivot.x - Math.sin(theta) * rad;
      const cz = pivot.z - Math.cos(theta) * rad;
      spec = { x: cx, y: 1.42, z: cz, look_at: pivot, f: 1380, hor: 940 };
      label = `P6.1 ORBIT 3D (${(theta * 180 / Math.PI).toFixed(0)}°) — Front→Side→Rear`;
      absTime = 13.8 + u * 1.4;
    } else if (i < 54) {
      // 3.0 - 4.5s: High angle -> Low angle
      const u = (i - 36) / 17;
      const cy = 3.45 * (1 - u) + 0.42 * u;
      const aimY = 0.85 * (1 - u) + 1.65 * u;
      spec = { x: pivot.x + 0.35 * (1 - u), y: cy, z: pivot.z - 3.3, look_at: { x: pivot.x, y: aimY, z: pivot.z }, f: 1340, hor: 940 };
      label = `P6.1 PITCH 3D — High Angle → Low Angle`;
      absTime = 14.54;
    } else if (i < 78) {
      // 4.5 - 6.5s: OTS Left -> OTS Right
      const side = i < 66 ? 'left' : 'right';
      const u = (i - 54) / 23;
      spec = { shot: { type: 'over_the_shoulder', target: 'bo_sinh_vien', secondary_target: 'chu_xe_om', ots_side: side, focal_length: 36 }, u };
      label = `P6.1 OTS ${side.toUpperCase()} — Over The Shoulder`;
      absTime = 14.2 + u * 0.7;
    } else if (i < 96) {
      // 6.5 - 8.0s: 3D Pan sweep
      const u = (i - 78) / 17;
      spec = { shot: { type: 'pan', target: 'bo_sinh_vien', movement: 'pan_right', pan_angle: 0.78, focal_length: 34 }, u };
      label = `P6.1 3D PAN — Yaw Sweep`;
      absTime = 14.54;
    } else if (i < 108) {
      // 8.0 - 9.0s: 3D Tilt sweep
      const u = (i - 96) / 11;
      spec = { shot: { type: 'tilt', target: 'bo_sinh_vien', movement: 'tilt_up', tilt_angle: 0.58, focal_length: 34 }, u };
      label = `P6.1 3D TILT — Pitch Sweep`;
      absTime = 14.54;
    } else {
      // 9.0 - 10.0s: Tracking / Follow Chó Mực đang chạy
      const u = (i - 108) / 11;
      absTime = 12.1 + u * 1.3;
      spec = { shot: { type: 'follow', target: 'cho_muc', tracking_target: 'cho_muc', focal_length: 36 }, u };
      label = `P6.1 TRACKING — Follow Chó Mực`;
    }

    const r = await evalExpr(`window.__renderP61Custom(${absTime.toFixed(4)}, ${JSON.stringify(spec)}, ${JSON.stringify(label)}, 'jpeg')`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/jpeg;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(FRAMES_DIR, `frame_${String(i).padStart(4, '0')}.jpg`), buf);
    hashes.add(crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12));
    renderTimes.push(r.renderMs);
    if (i % 20 === 0 || i === TOTAL_FRAMES - 1) {
      console.log(`[VIDEO FRAME ${i + 1}/${TOTAL_FRAMES}] yaw=${(r.cam.yaw * 180 / Math.PI).toFixed(1)}° pitch=${(r.cam.pitch * 180 / Math.PI).toFixed(1)}° | ${r.renderMs}ms`);
    }
  }

  const videoPath = path.join(OUT_DIR, 'p61_full_3d_camera_preview.mp4');
  execFileSync('ffmpeg', [
    '-y', '-framerate', String(FPS),
    '-i', path.join(FRAMES_DIR, 'frame_%04d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart',
    videoPath
  ], { stdio: 'ignore' });
  const videoBytes = fs.statSync(videoPath).size;
  const videoRenderSec = Number(((Date.now() - tVideoStart) / 1000).toFixed(1));
  const avgRenderMs = Number((renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length).toFixed(2));

  // 3. Chạy Benchmark 5 chỉ số
  const perf = await evalExpr('window.__runP61Benchmark()');
  perf.avgFrameRenderMs = avgRenderMs;

  const summary = {
    screenshots: shotResults,
    video: {
      path: 'docs/screenshots/p61_camera/p61_full_3d_camera_preview.mp4',
      resolution: '540x960',
      fps: FPS,
      frames: TOTAL_FRAMES,
      uniqueFrames: hashes.size,
      durationSec: Number((TOTAL_FRAMES / FPS).toFixed(2)),
      sizeBytes: videoBytes,
      totalRenderSec: videoRenderSec
    },
    performance: perf
  };
  fs.writeFileSync(path.join(OUT_DIR, 'p61_benchmark.json'), JSON.stringify(summary, null, 2));
  console.log('\n=== P6.1 VISUAL & PERFORMANCE SUMMARY ===');
  console.log(JSON.stringify(summary, null, 2));

  fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
} finally {
  if (ws) ws.close();
  chrome.kill();
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
}
