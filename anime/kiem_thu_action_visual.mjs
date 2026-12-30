// Kiểm thử hình ảnh WebGL2 (9 screenshots mốc quan trọng) + Video kiểm chứng MP4 & Benchmark cho Phase 5 (ActionEngine)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p5_actions');
const FRAMES_DIR = path.join(OUT_DIR, '_frames');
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
const userDataDir = path.join(REPO, '.tmp_chrome_p5_' + process.pid);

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

  // Khởi tạo stage + plan một lần trong browser
  await evalExpr(`(() => {
    if (typeof datCauHinhRender === 'function') datCauHinhRender('preview');
    if (!KN) { KN = { N: new Nguoi3D(W, H), ao: { nam: aoNguoi(0), nam_balo: aoNguoi(1), nam_lam: aoNguoi(0) } }; }
    window.__p5Raw = ${JSON.stringify(vsRaw)};
    window.__p5Json = JSON.parse(window.__p5Raw);
    window.__p5Plan = ActionEngine.compileActions(window.__p5Json);
    const kb = docKB(window.__p5Raw);
    const TL = dungKB(kb, kb.loi.map(() => 3.0));
    window.__p5Stage = StageEngine.buildStageFromTimeline(TL, 0);
    window.__p5Bo = CharacterFactory.registry.buildCharacter('bo_sinh_vien', 'bo_work');
    window.__p5Chu = CharacterFactory.registry.buildCharacter('chu_xe_om', 'xe_om_work');
    window.__p5DynamicPropIds = ['banh_mi_1', 'coc_tra_1', 'binh_tra_1', 'to_tien_1'];
    const dynSet = new Set(window.__p5DynamicPropIds);
    // Loại bỏ 4 prop di động khỏi static Phong mesh để chỉ tồn tại duy nhất 1 bản sao động qua ActionEngine!
    window.__p5Stage.entities = window.__p5Stage.entities.filter(e => !dynSet.has(e.id));
    window.__p5Stage.signature += '_dyn_filtered';

    window.__renderP5At = (absTime, label) => {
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

      // Vẽ thanh HUD nhỏ trên cùng để kiểm chứng trạng thái vật thể & thời gian trực quan
      G0.setTransform(1, 0, 0, 1, 0, 0);
      G0.fillStyle = 'rgba(16, 22, 36, 0.76)';
      G0.fillRect(28, 28, W - 56, 98);
      G0.fillStyle = '#ffffff'; G0.font = '800 30px sans-serif'; G0.textAlign = 'left'; G0.textBaseline = 'middle';
      const titleTxt = label || ('t=' + absTime.toFixed(2) + 's | ' + (fr.scene ? fr.scene.scene_id : ''));
      G0.fillText(titleTxt, 52, 58);
      G0.fillStyle = '#ffd966'; G0.font = '600 22px sans-serif';
      const bm = fr.objects.banh_mi_1, tr = fr.objects.coc_tra_1, mn = fr.objects.to_tien_1;
      G0.fillText(
        'BanhMi:' + bm.prop_variant + '(' + (bm.owner || bm.state) + ')  |  Tra:' + Math.round((tr.fill_level || 0) * 100) + '%  |  Tien:' + (mn.owner || mn.state) + '  |  ChoMuc:' + dogSt.behavior,
        52, 98
      );

      return {
        dataUrl: C.toDataURL('image/png'),
        actionEvalMs: fr.metrics.eval_ms,
        objectStateMs: fr.metrics.object_state_ms,
        transformMs: fr.metrics.transform_ms,
        renderMs: res.metrics.render_ms,
        vboUploads: res.metrics.vbo_uploads,
        drawCalls: res.metrics.draw_calls,
        owners: { banh_mi_1: bm.owner, binh_tra_1: fr.objects.binh_tra_1.owner, coc_tra_1: tr.owner, to_tien_1: mn.owner }
      };
    };
    return true;
  })()`);

  // 1. Render 9 mốc screenshot bắt buộc
  const KEYFRAMES = [
    { name: '01_bo_lay_banh', t: 1.45, label: '01. Bo lấy bánh mì (t=1.45s)' },
    { name: '02_banh_tren_thot', t: 4.30, label: '02. Bánh trên thớt & cắt (t=4.30s)' },
    { name: '03_bo_cam_binh_tra', t: 7.95, label: '03. Bo cầm cốc & bình trà (t=7.95s)' },
    { name: '04_rot_tra', t: 9.40, label: '04. Rót trà vào cốc (t=9.40s)' },
    { name: '05_bo_trao_banh', t: 14.30, label: '05. Bo trao bánh cho Chú Tư (t=14.30s)' },
    { name: '06_chu_nhan_banh', t: 15.10, label: '06. Chú Tư nhận bánh mì (t=15.10s)' },
    { name: '07_chu_trao_tien', t: 17.85, label: '07. Chú Tư trao tiền (t=17.85s)' },
    { name: '08_bo_cat_tien', t: 20.40, label: '08. Bo cất tiền vào hộp (t=20.40s)' },
    { name: '09_cho_muc_ngui', t: 16.50, label: '09. Chó Mực ngửi thức ăn (t=16.50s)' }
  ];

  const shotSummary = [];
  let firstShotData = null;
  for (const kf of KEYFRAMES) {
    const r = await evalExpr(`window.__renderP5At(${kf.t}, ${JSON.stringify(kf.label)})`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(OUT_DIR, `${kf.name}.png`), buf);
    if (!firstShotData) firstShotData = r.dataUrl;
    shotSummary.push({
      file: `${kf.name}.png`,
      t: kf.t,
      bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12),
      actionEvalMs: r.actionEvalMs,
      renderMs: r.renderMs,
      vboUploads: r.vboUploads,
      owners: r.owners
    });
  }

  // Kiểm tra determinism byte-identical trên mốc 1
  const repeatFirst = await evalExpr(`window.__renderP5At(1.45, ${JSON.stringify(KEYFRAMES[0].label)})`);
  const determinismOk = repeatFirst.dataUrl === firstShotData;

  // 2. Render 22 frames liên tục (0s -> 22s @ 1fps => video 22s mượt qua FFmpeg) cho video preview MP4
  const FPS = 1;
  const TOTAL_SEC = 22;
  const TOTAL_FRAMES = TOTAL_SEC * FPS;
  const frameMetrics = [];
  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const t = Number((i / FPS).toFixed(3));
    const r = await evalExpr(`window.__renderP5At(${t}, null)`);
    const buf = Buffer.from(r.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
    fs.writeFileSync(path.join(FRAMES_DIR, `frame_${String(i).padStart(4, '0')}.png`), buf);
    frameMetrics.push({ t, actionEvalMs: r.actionEvalMs, objectStateMs: r.objectStateMs, transformMs: r.transformMs, renderMs: r.renderMs, vboUploads: r.vboUploads });
  }

  // 3. Ghép MP4 bằng FFmpeg
  const mp4Path = path.join(OUT_DIR, 'p5_ban_hang_preview.mp4');
  execFileSync('ffmpeg', [
    '-y',
    '-framerate', String(FPS),
    '-i', path.join(FRAMES_DIR, 'frame_%04d.png'),
    '-vf', 'scale=540:960:flags=lanczos,fps=15',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-crf', '22',
    '-movflags', '+faststart',
    mp4Path
  ], { stdio: 'ignore' });
  const mp4Bytes = fs.statSync(mp4Path).size;

  // Dọn thư mục frame tạm sau khi ghép MP4
  fs.rmSync(FRAMES_DIR, { recursive: true, force: true });

  const avg = arr => Number((arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length)).toFixed(2));
  const benchmark = {
    generatedAt: new Date().toISOString(),
    renderer: 'WebGL2 (Headless Chrome SwiftShader)',
    resolution: '1080x1920 (screenshots), 540x960 (preview MP4)',
    video: { file: 'p5_ban_hang_preview.mp4', durationSec: TOTAL_SEC, renderedKeyframes: TOTAL_FRAMES, bytes: mp4Bytes },
    determinism: { identicalDataUrl: determinismOk },
    metrics: {
      avgActionEvalMs: avg(frameMetrics.map(x => x.actionEvalMs)),
      avgObjectStateMs: avg(frameMetrics.map(x => x.objectStateMs)),
      avgTransformMs: avg(frameMetrics.map(x => x.transformMs)),
      avgRenderMs: avg(frameMetrics.map(x => x.renderMs)),
      avgVboUploads: avg(frameMetrics.map(x => x.vboUploads))
    },
    shots: shotSummary
  };
  fs.writeFileSync(path.join(OUT_DIR, 'benchmark.json'), JSON.stringify(benchmark, null, 2));
  console.log('RENDERED 9 P5 SCREENSHOTS + 22s MP4 PREVIEW SUCCESSFULLY:');
  console.table(shotSummary.map(({ owners, ...rest }) => rest));
  console.log('DETERMINISM:', benchmark.determinism);
  console.log('BENCHMARK:', benchmark.metrics);
  console.log('VIDEO:', benchmark.video);
} finally {
  if (ws) try { ws.close(); } catch (_) {}
  try { chrome.kill(); } catch (_) {}
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
}
