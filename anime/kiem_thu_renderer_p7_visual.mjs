// P7.7 CONTINUOUS RENDER VERIFICATION: 12 SCREENSHOTS (GỒM DEPTH ORDER-INDEPENDENCE & OTS FIX) + VIDEO 240 FRAMES (12 FPS x 20s, 540x960)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p7_renderer');
const FRAMES_DIR = path.join(OUT_DIR, '_frames_240');
const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  process.env.CHROME_PATH
].filter(Boolean);

const chromeBin = CHROME_CANDIDATES.find(p => fs.existsSync(p));
if (!chromeBin) {
  console.error('BLOCKED: Không tìm thấy Google Chrome.');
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
const debugPort = 9620 + Math.floor(Math.random() * 250);
const userDataDir = path.join(REPO, '.tmp_chrome_p7vis_' + process.pid);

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
      expression: 'typeof CameraDirector === "object" && typeof ActionEngine === "object" && typeof StageEngine === "object"',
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

  const vsP7Raw = fs.readFileSync(path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_p7_depth.json'), 'utf8');
  const vsP6Raw = fs.readFileSync(path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_p6_camera.json'), 'utf8');

  await evalExpr(`(() => {
    if (typeof datCauHinhRender === 'function') datCauHinhRender('preview');
    if (!KN) { KN = { N: new Nguoi3D(W, H), ao: { nam: aoNguoi(0), nam_balo: aoNguoi(1), nam_lam: aoNguoi(0) } }; }
    KN.N.scale = 0.5;
    KN.N._taoTarget(540, 960);

    window.__outCvs = document.createElement('canvas');
    window.__outCvs.width = 540;
    window.__outCvs.height = 960;
    window.__outG = window.__outCvs.getContext('2d');

    // Setup P7 depth fixture (3 nhân vật + 1 động vật + 5 dynamic props)
    window.__p7Raw = ${JSON.stringify(vsP7Raw)};
    window.__p7Json = JSON.parse(window.__p7Raw);
    const comp7 = EpisodeEngine.compileEpisodeV2(window.__p7Json);
    window.__p7ActionPlan = ActionEngine.compileActions(comp7.canonicalIR);
    window.__p7CamPlan = CameraDirector.compileCameraPlan(window.__p7Json, window.__p7ActionPlan);
    const kb7 = docKB(window.__p7Raw);
    const tl7 = dungKB(kb7, kb7.loi.map(() => 3.0));
    window.__p7Stage = StageEngine.buildStageFromTimeline(tl7, 0);
    window.__p7DynIds = ['banh_mi_sau', 'banh_mi_truoc', 'coc_tra_1', 'binh_tra_1', 'to_tien_1'];
    const dyn7 = new Set(window.__p7DynIds);
    window.__p7Stage.entities = window.__p7Stage.entities.filter(e => !dyn7.has(e.id));
    window.__p7Stage.signature += '_p7_vis';

    // Setup P6 fixture để so sánh trực tiếp OTS fix với P6.1
    window.__p6Raw = ${JSON.stringify(vsP6Raw)};
    window.__p6Json = JSON.parse(window.__p6Raw);
    window.__p6ActionPlan = ActionEngine.compileActions(window.__p6Json);
    const kb6 = docKB(window.__p6Raw);
    const tl6 = dungKB(kb6, kb6.loi.map(() => 3.0));
    window.__p6Stage = StageEngine.buildStageFromTimeline(tl6, 0);
    window.__p6DynIds = ['banh_mi_1', 'coc_tra_1', 'binh_tra_1', 'to_tien_1'];
    const dyn6 = new Set(window.__p6DynIds);
    window.__p6Stage.entities = window.__p6Stage.entities.filter(e => !dyn6.has(e.id));
    window.__p6Stage.signature += '_p7_ots_check';

    window.__bo = CharacterFactory.registry.buildCharacter('bo_sinh_vien', 'bo_work');
    window.__chu = CharacterFactory.registry.buildCharacter('chu_xe_om', 'xe_om_work');
    window.__co = CharacterFactory.registry.buildCharacter('co_tap_hoa');

    window.__makeActor = (built, st) => {
      const p = {
        yaw: st.transform.rotation.y || Math.PI,
        x: st.transform.position.x, y: st.transform.position.y, z: st.transform.position.z,
        hx: st.weightShiftX || 0, hong: st.hipY || 0.668, gh: st.sitting ? 1 : 0,
        than: [st.bodyPitch || 0, 0, 0], dau: [st.headPitch || 0, st.headYaw || 0, 0],
        tayT: [0.08, 0.14, 0.22], tayP: [0.08, 0.14, 0.22],
        chanT: [0, 0.04, 0], chanP: [0, 0.04, 0],
        botT: st.botT || null, botP: st.botP || null,
        ikP: st.ikRight ? st.ikRight.dangIK : null, ikT: st.ikLeft ? st.ikLeft.dangIK : null,
        sc: built.vai.sc
      };
      return {
        p: { ten: st.actor_id, vai: built.vai_id },
        vai: built.vai_id, balo: 0, d: dang(p),
        mat: () => matVai(built.vai_id, CharacterFactory.mapExpression(st.emotion || 'neutral'), { nx: 0, ny: 0 })
      };
    };

    window.__renderP7 = (absTime, opts = {}) => {
      const useP6 = !!opts.useP6;
      const fr = ActionEngine.evaluateActionsAt(useP6 ? window.__p6ActionPlan : window.__p7ActionPlan, absTime);
      const stage = useP6 ? window.__p6Stage : window.__p7Stage;
      const dynIds = useP6 ? window.__p6DynIds : window.__p7DynIds;
      let cam, shotLabel = '';
      if (opts.camSpec) {
        if (opts.camSpec.shot) {
          const ev = CameraDirector.computeShotCamera(opts.camSpec.shot, opts.camSpec.u ?? 0.5, fr, stage);
          cam = ev.cam;
          shotLabel = opts.camSpec.shot.type.toUpperCase();
        } else {
          cam = StageEngine.createCameraState(opts.camSpec);
          shotLabel = 'CUSTOM';
        }
      } else {
        const ev = CameraDirector.evaluateCameraAt(window.__p7CamPlan, absTime, fr, { stage });
        cam = ev.cam;
        shotLabel = ev.shot ? ev.shot.type.toUpperCase() : 'AUTO';
      }

      let actors;
      if (useP6) {
        actors = [window.__makeActor(window.__bo, fr.actors.bo_sinh_vien), window.__makeActor(window.__chu, fr.actors.chu_xe_om)];
      } else {
        const aBo = window.__makeActor(window.__bo, fr.actors.bo_sinh_vien);
        const aChu = window.__makeActor(window.__chu, fr.actors.chu_xe_om);
        const aCo = window.__makeActor(window.__co, fr.actors.co_tap_hoa);
        actors = opts.reverseOrder ? [aCo, aChu, aBo] : [aBo, aChu, aCo];
      }

      const dogSt = fr.animals.cho_muc;
      const dogInst = { ...AnimalFactory.getAnimal('cho_muc'), behavior: dogSt.behavior || 'walk', transform: dogSt.transform, poseOpts: { lookPitch: dogSt.lookPitch, lookYaw: dogSt.lookYaw } };

      const res = StageEngine.renderStageFrame(stage, G0, cam, actors, absTime, {
        animals: [dogInst], actionFrame: fr, dynamicPropIds: dynIds, preserveOrder: !!opts.preserveOrder
      });

      if (!opts.noHud) {
        G0.setTransform(1, 0, 0, 1, 0, 0);
        G0.fillStyle = 'rgba(14, 20, 34, 0.80)';
        G0.fillRect(24, 24, W - 48, 96);
        G0.fillStyle = '#ffffff'; G0.font = '800 28px sans-serif'; G0.textAlign = 'left'; G0.textBaseline = 'middle';
        G0.fillText(opts.label || ('P7 [' + shotLabel + '] t=' + absTime.toFixed(2) + 's | SharedDepth:ON'), 48, 54);
        G0.fillStyle = '#8ef5a8'; G0.font = '600 21px sans-serif';
        G0.fillText(
          'Actors:' + actors.length + ' | Props:' + dynIds.length + ' | Culled:' + (res.metrics.culled_objects || 0) + ' | Yaw:' + (cam.yaw * 180 / Math.PI).toFixed(1) + '° Pitch:' + (cam.pitch * 180 / Math.PI).toFixed(1) + '°',
          48, 92
        );
      }

      window.__outG.drawImage(C, 0, 0, W, H, 0, 0, 540, 960);
      const dataUrl = opts.format === 'jpeg' ? window.__outCvs.toDataURL('image/jpeg', 0.90) : window.__outCvs.toDataURL('image/png');
      return {
        dataUrl,
        renderMs: res.metrics.render_ms,
        sharedDepth: res.metrics.shared_depth_enabled,
        culled: res.metrics.culled_objects || 0
      };
    };

    // Đo pixel diff giữa Order A->B->C và Order C->B->A (không HUD)
    window.__compareDepthOrder = () => {
      const camSpec = { x: 0.15, y: 1.38, z: -0.65, look_at: { x: 0.15, y: 1.10, z: 2.55 }, f: 1320, hor: 940 };
      window.__renderP7(1.5, { camSpec, preserveOrder: true, reverseOrder: false, noHud: true });
      const d1 = window.__outG.getImageData(0, 0, 540, 960).data.slice();
      window.__renderP7(1.5, { camSpec, preserveOrder: true, reverseOrder: true, noHud: true });
      const d2 = window.__outG.getImageData(0, 0, 540, 960).data.slice();
      let diffPx = 0, sumAbs = 0;
      const total = 540 * 960;
      for (let i = 0; i < d1.length; i += 4) {
        const dr = Math.abs(d1[i] - d2[i]) + Math.abs(d1[i + 1] - d2[i + 1]) + Math.abs(d1[i + 2] - d2[i + 2]);
        sumAbs += dr;
        if (dr > 18) diffPx++;
      }
      return {
        totalPixels: total,
        diffPixelsAboveThreshold: diffPx,
        diffPct: Number((diffPx * 100 / total).toFixed(3)),
        meanChannelDiff: Number((sumAbs / (total * 3)).toFixed(3))
      };
    };
    return true;
  })()`);

const ORDER_ONLY = process.argv.includes('--order-only');
  // 0. Kiểm chứng order-independence trực tiếp bằng pixel diff
  const orderDiff = await evalExpr('window.__compareDepthOrder()');
  console.log('[DEPTH ORDER-INDEPENDENCE]', JSON.stringify(orderDiff));

  // 1. Render 12 screenshots đại diện
  const pivot = { x: 0.10, y: 1.10, z: 2.55 };
  const SHOTS_12 = [
    { name: '01_depth_order_abc', t: 1.5, opts: { camSpec: { x: 0.15, y: 1.38, z: -0.65, look_at: pivot, f: 1320, hor: 940 }, preserveOrder: true, reverseOrder: false, label: '01. SHARED DEPTH — Order A→B→C (Bo, Chu, Co)' } },
    { name: '02_depth_order_cba', t: 1.5, opts: { camSpec: { x: 0.15, y: 1.38, z: -0.65, look_at: pivot, f: 1320, hor: 940 }, preserveOrder: true, reverseOrder: true, label: '02. SHARED DEPTH — Order C→B→A (Co, Chu, Bo)' } },
    { name: '03_ots_fixed_prop_occlusion', t: 14.54, opts: { useP6: true, camSpec: { shot: { type: 'over_the_shoulder', target: 'bo_sinh_vien', secondary_target: 'chu_xe_om', ots_side: 'left', focal_length: 36 }, u: 0.5 }, label: '03. OTS FIXED — Props Occluded By Foreground Actor' } },
    { name: '04_three_actors_front', t: 2.2, opts: { camSpec: { x: 0.05, y: 1.42, z: -1.15, look_at: pivot, f: 1240, hor: 945 }, label: '04. 3 ACTORS + DOG + 5 PROPS (Front View)' } },
    { name: '05_side_view_depth', t: 2.2, opts: { camSpec: { x: -3.20, y: 1.38, z: 2.55, look_at: pivot, f: 1340, hor: 940 }, label: '05. SIDE VIEW (Yaw +90°) — Multi-Actor Depth' } },
    { name: '06_rear_view_depth', t: 2.2, opts: { camSpec: { x: 0.10, y: 1.45, z: 6.10, look_at: pivot, f: 1320, hor: 940 }, label: '06. REAR VIEW (Yaw 180°) — Reversed Occlusion' } },
    { name: '07_high_angle_3actors', t: 2.2, opts: { camSpec: { x: 0.35, y: 3.55, z: -0.85, look_at: { x: 0.0, y: 0.85, z: 2.45 }, f: 1280, hor: 940 }, label: '07. HIGH ANGLE — 3 Actors + 5 Props + Dog' } },
    { name: '08_low_angle_dog_front', t: 4.5, opts: { camSpec: { x: -0.25, y: 0.42, z: -0.60, look_at: { x: 0.10, y: 1.45, z: 2.45 }, f: 1300, hor: 940 }, label: '08. LOW ANGLE — Dog Foreground vs Actors' } },
    { name: '09_handover_bo_co', t: 8.5, opts: { label: '09. HANDOVER — Bo Trao Bánh Mì Cho Cô Tạp Hóa' } },
    { name: '10_tracking_cho_muc', t: 13.5, opts: { label: '10. TRACKING — Bám Theo Chó Mực' } },
    { name: '11_pan_sweep', t: 18.2, opts: { label: '11. CAMERA 3D PAN — Yaw Sweep' } },
    { name: '12_tilt_sweep', t: 21.2, opts: { label: '12. CAMERA 3D TILT — Pitch Sweep' } }
  ];

  const shotResults = [];
  const shotsToRun = ORDER_ONLY ? SHOTS_12.slice(0, 2) : SHOTS_12;
  for (const s of shotsToRun) {
    const r = await evalExpr(`window.__renderP7(${s.t}, ${JSON.stringify({ ...s.opts, format: 'png' })})`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(OUT_DIR, `${s.name}.png`), buf);
    shotResults.push({
      file: `${s.name}.png`,
      t: s.t,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12),
      renderMs: r.renderMs,
      sharedDepth: r.sharedDepth,
      culled: r.culled
    });
    console.log(`[SCREENSHOT] ${s.name}.png | ${buf.length}B | ${r.renderMs}ms | sd=${r.sharedDepth}`);
  }
  if (ORDER_ONLY) {
    const prev = JSON.parse(fs.readFileSync(path.join(OUT_DIR, 'p7_visual_summary.json'), 'utf8'));
    prev.depthOrderIndependence = orderDiff;
    prev.screenshots[0] = shotResults[0];
    prev.screenshots[1] = shotResults[1];
    fs.writeFileSync(path.join(OUT_DIR, 'p7_visual_summary.json'), JSON.stringify(prev, null, 2));
    fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
    process.exit(0);
  }

  // 2. Render video liên tục 240 frames (12 FPS x 20s, 540x960) từ timeline thực tế vertical_slice_p7_depth.json
  const TOTAL_FRAMES = 240;
  const FPS = 12;
  const tStart = Date.now();
  const renderTimes = [];
  const hashes = new Set();

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const absTime = Number(((i / FPS) * (21.8 / 20.0)).toFixed(4));
    const r = await evalExpr(`window.__renderP7(${absTime}, { format: 'jpeg' })`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/jpeg;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(FRAMES_DIR, `frame_${String(i).padStart(4, '0')}.jpg`), buf);
    hashes.add(crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12));
    renderTimes.push(r.renderMs);
    if (i % 30 === 0 || i === TOTAL_FRAMES - 1) {
      console.log(`[VIDEO FRAME ${i + 1}/${TOTAL_FRAMES}] t=${absTime.toFixed(2)}s | ${r.renderMs}ms | culled=${r.culled}`);
    }
  }

  const videoPath = path.join(OUT_DIR, 'p7_renderer_optimization_preview.mp4');
  execFileSync('ffmpeg', [
    '-y', '-framerate', String(FPS),
    '-i', path.join(FRAMES_DIR, 'frame_%04d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart',
    videoPath
  ], { stdio: 'ignore' });
  const videoBytes = fs.statSync(videoPath).size;
  const totalRenderSec = Number(((Date.now() - tStart) / 1000).toFixed(1));
  const avgMs = Number((renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length).toFixed(2));

  const summary = {
    depthOrderIndependence: orderDiff,
    screenshots: shotResults,
    video: {
      path: 'docs/screenshots/p7_renderer/p7_renderer_optimization_preview.mp4',
      resolution: '540x960',
      fps: FPS,
      frames: TOTAL_FRAMES,
      uniqueFrames: hashes.size,
      durationSec: Number((TOTAL_FRAMES / FPS).toFixed(2)),
      sizeBytes: videoBytes,
      totalRenderSec,
      avgRenderMs: avgMs
    }
  };
  fs.writeFileSync(path.join(OUT_DIR, 'p7_visual_summary.json'), JSON.stringify(summary, null, 2));
  console.log('\n=== P7.7 VISUAL VERIFICATION SUMMARY ===');
  console.log(JSON.stringify(summary, null, 2));

  fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
} finally {
  if (ws) ws.close();
  chrome.kill();
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
}
