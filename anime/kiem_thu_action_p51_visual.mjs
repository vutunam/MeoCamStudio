// P5.1 VISUAL STABILIZATION: 11 SCREENSHOTS BẮT BUỘC + VIDEO LIÊN TỤC 96 FRAMES (12 FPS x 8s, 540x960) + PER-PROP BENCHMARK
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p5_actions');
const P51_DIR = path.join(OUT_DIR, 'p51');
const FRAMES_DIR = path.join(P51_DIR, '_frames_96');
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

fs.mkdirSync(P51_DIR, { recursive: true });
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
const userDataDir = path.join(REPO, '.tmp_chrome_p51_' + process.pid);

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
      expression: 'typeof ActionEngine === "object" && typeof AnimalFactory === "object" && typeof CharacterFactory === "object" && typeof StageEngine === "object" && typeof veMu === "function"',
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
    // Render WebGL2 ở 540x960 (scale = 0.5) để khớp đúng độ phân giải preview 540x960 & tăng tốc 4x trên SwiftShader!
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
    window.__p5Stage.signature += '_p51_dyn';
    window.__p5Bo = CharacterFactory.registry.buildCharacter('bo_sinh_vien', 'bo_work');
    window.__p5Chu = CharacterFactory.registry.buildCharacter('chu_xe_om', 'xe_om_work');

    window.__renderP51At = (absTime, label, format = 'png') => {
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
          hong: st.hipY || 0.668,
          gh: st.sitting ? 1 : 0,
          than: [st.bodyPitch || 0, 0, 0],
          dau: [st.headPitch || 0, st.headYaw || 0, 0],
          tayT: [0.08, 0.14, 0.22],
          tayP: [0.08, 0.14, 0.22],
          chanT: [0, 0.04, 0],
          chanP: [0, 0.04, 0],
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

      // Thanh HUD kiểm chứng trực quan
      G0.setTransform(1, 0, 0, 1, 0, 0);
      G0.fillStyle = 'rgba(16, 22, 36, 0.78)';
      G0.fillRect(24, 24, W - 48, 96);
      G0.fillStyle = '#ffffff'; G0.font = '800 30px sans-serif'; G0.textAlign = 'left'; G0.textBaseline = 'middle';
      G0.fillText(label || ('P5.1 t=' + absTime.toFixed(2) + 's | ' + (fr.scene ? fr.scene.scene_id : '')), 48, 54);
      G0.fillStyle = '#ffd966'; G0.font = '600 22px sans-serif';
      const bm = fr.objects.banh_mi_1, tr = fr.objects.coc_tra_1, mn = fr.objects.to_tien_1;
      G0.fillText(
        'BanhMi:' + bm.prop_variant + '(' + (bm.owner || bm.state) + ') | Tra:' + Math.round((tr.fill_level || 0) * 100) + '% | Tien:' + (mn.owner || mn.state) + ' | Fallbacks:' + res.metrics.dynamic_prop_fallback_count,
        48, 92
      );

      window.__outG.drawImage(C, 0, 0, W, H, 0, 0, 540, 960);
      const dataUrl = format === 'jpeg' ? window.__outCvs.toDataURL('image/jpeg', 0.90) : window.__outCvs.toDataURL('image/png');
      return {
        dataUrl,
        actionEvalMs: fr.metrics.eval_ms,
        renderMs: res.metrics.render_ms,
        vboUploads: res.metrics.vbo_uploads,
        glFinishCalls: res.metrics.gl_finish_calls,
        drawCalls: res.metrics.draw_calls,
        fallbackCount: res.metrics.dynamic_prop_fallback_count,
        perPropMs: res.metrics.per_prop_ms
      };
    };

    // Đo IK Contact Errors tại 6 mốc contact chính thức
    const contacts = [
      { label: 'bo_take_bread', t: 0.4 + 1.6 * 0.54, actor: 'bo_sinh_vien', hand: 'ikRight', obj: 'banh_mi_1', anchor: 'hand_grip' },
      { label: 'bo_place_board', t: 2.0 + 1.4 * 0.62, actor: 'bo_sinh_vien', hand: 'ikRight', obj: 'banh_mi_1', anchor: 'hand_grip' },
      { label: 'bo_pick_pitcher', t: 7.0 + 1.4 * 0.54, actor: 'bo_sinh_vien', hand: 'ikRight', obj: 'binh_tra_1', anchor: 'hand_grip' },
      { label: 'bo_handover_bread', t: 13.4 + 2.2 * 0.52, actor: 'bo_sinh_vien', hand: 'ikRight', obj: 'banh_mi_1', anchor: 'hand_grip' },
      { label: 'chu_receive_bread', t: 13.4 + 2.2 * 0.52, actor: 'chu_xe_om', hand: 'ikRight', obj: 'banh_mi_1', anchor: 'hand_grip' },
      { label: 'bo_store_money', t: 19.0 + 1.8 * 0.62, actor: 'bo_sinh_vien', hand: 'ikRight', obj: 'to_tien_1', anchor: 'hand_grip' }
    ];
    window.__ikContacts = contacts.map(c => {
      const fr = ActionEngine.evaluateActionsAt(window.__p5Plan, c.t);
      const ik = fr.actors[c.actor][c.hand];
      const m = ActionEngine.measureIKContactError(ik, fr.objects[c.obj], c.anchor, 0.12);
      return { ...c, t: Number(c.t.toFixed(3)), errorDist: m.errorDist, reachable: m.reachable, valid: m.valid, code: m.code };
    });
    return window.__ikContacts;
  })()`);

  const ikContacts = await evalExpr('window.__ikContacts');

  // 1. Render 11 screenshots bắt buộc (540x960 PNG, zero fallback boxes!)
  const SHOTS = [
    { name: '01_banh_mi_nguyen', t: 0.20, label: '01. Bánh mì nguyên (whole)' },
    { name: '02_banh_mi_tren_thot', t: 3.20, label: '02. Bánh mì trên thớt (placed)' },
    { name: '03_banh_mi_chuan_bi', t: 5.50, label: '03. Bánh mì có nhân (stuffed)' },
    { name: '04_banh_mi_da_goi', t: 6.80, label: '04. Bánh mì đã gói giấy (wrapped)' },
    { name: '05_bo_cam_banh', t: 12.90, label: '05. Bo cầm bánh mì đã gói' },
    { name: '06_bo_trao_banh', t: 14.30, label: '06. Bo trao bánh cho Chú Tư' },
    { name: '07_chu_nhan_banh', t: 14.60, label: '07. Chú Tư nhận bánh (contact)' },
    { name: '08_chu_cam_banh', t: 15.40, label: '08. Chú Tư cầm bánh mì' },
    { name: '09_bo_cam_binh_tra', t: 7.95, label: '09. Bo cầm bình trà & cốc' },
    { name: '10_tra_trong_coc', t: 10.60, label: '10. Trà đá trong cốc (92%)' },
    { name: '11_bo_cat_tien', t: 20.40, label: '11. Bo cất tiền vào hộp tiền' }
  ];

  const shotResults = [];
  let totalFallbacks = 0;
  for (const s of SHOTS) {
    const r = await evalExpr(`window.__renderP51At(${s.t}, ${JSON.stringify(s.label)}, 'png')`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(P51_DIR, `${s.name}.png`), buf);
    totalFallbacks += r.fallbackCount;
    shotResults.push({
      file: `${s.name}.png`,
      t: s.t,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12),
      actionEvalMs: r.actionEvalMs,
      renderMs: r.renderMs,
      vboUploads: r.vboUploads,
      glFinishCalls: r.glFinishCalls,
      drawCalls: r.drawCalls,
      fallbackCount: r.fallbackCount,
      perPropMs: r.perPropMs
    });
  }

  // 2. Render video liên tục 96 frames thực tế (8.0s @ 12 FPS, t = 11.5s -> 19.5s) ở 540x960
  const FPS = 12;
  const DURATION = 8;
  const TOTAL_FRAMES = FPS * DURATION; // 96 frames
  const START_T = 11.5;
  const warmRenderTimes = [];
  const tVid0 = performance.now();

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const t = Number((START_T + i / FPS).toFixed(4));
    const r = await evalExpr(`window.__renderP51At(${t}, null, 'jpeg')`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/jpeg;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(FRAMES_DIR, `frame_${String(i).padStart(4, '0')}.jpg`), buf);
    warmRenderTimes.push(r.renderMs);
    totalFallbacks += r.fallbackCount;
  }
  const videoRenderSec = Number(((performance.now() - tVid0) / 1000).toFixed(2));

  const mp4Path = path.join(OUT_DIR, 'p5_ban_hang_continuous_preview.mp4');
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
  const cacheStats = await evalExpr('ActionEngine.getPropCacheStats()');

  const report = {
    generatedAt: new Date().toISOString(),
    resolution: '540x960',
    renderer: 'WebGL2 (Headless Chrome SwiftShader, scale=0.5)',
    totalFallbackBoxes: totalFallbacks,
    ikContacts,
    video: {
      file: 'p5_ban_hang_continuous_preview.mp4',
      resolution: '540x960',
      fps: FPS,
      durationSec: DURATION,
      actualRenderedFrames: TOTAL_FRAMES,
      timeRange: [START_T, START_T + DURATION],
      totalRenderWallSec: videoRenderSec,
      bytes: mp4Bytes
    },
    benchmark: {
      coldStartRenderMs: shotResults[0].renderMs,
      warmAvgRenderMs: avg(warmRenderTimes),
      warmMinRenderMs: Math.min(...warmRenderTimes),
      warmMaxRenderMs: Math.max(...warmRenderTimes),
      drawCallsPerFrame: shotResults[1].drawCalls,
      vboUploadsPerFrame: shotResults[1].vboUploads,
      glFinishPerFrame: shotResults[1].glFinishCalls,
      propCacheStats: cacheStats,
      samplePerPropMs: shotResults[4].perPropMs
    },
    shots: shotResults
  };

  fs.writeFileSync(path.join(OUT_DIR, 'p51_benchmark.json'), JSON.stringify(report, null, 2));
  console.log('P5.1 RENDERED 11 SCREENSHOTS + 96-FRAME 12FPS VIDEO SUCCESSFULLY:');
  console.table(shotResults.map(({ perPropMs, ...rest }) => rest));
  console.log('IK CONTACTS:', ikContacts);
  console.log('TOTAL FALLBACK BOXES:', totalFallbacks);
  console.log('VIDEO:', report.video);
  console.log('BENCHMARK:', report.benchmark);
} finally {
  if (ws) try { ws.close(); } catch (_) {}
  try { chrome.kill(); } catch (_) {}
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
}
