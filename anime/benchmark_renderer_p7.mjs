// BENCHMARK RENDERER P7 — ĐO BASELINE (BEFORE) & OPTIMIZED (AFTER) CÙNG ĐIỀU KIỆN
// Hỗ trợ: node anime/benchmark_renderer_p7.mjs --tag=before | --tag=after
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const REPO = path.resolve(ROOT, '..');
const OUT_DIR = path.join(REPO, 'docs', 'screenshots', 'p7_renderer');
fs.mkdirSync(OUT_DIR, { recursive: true });

const tagArg = process.argv.find(a => a.startsWith('--tag='));
const TAG = tagArg ? tagArg.split('=')[1] : 'before';

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  process.env.CHROME_PATH
].filter(Boolean);

const chromeBin = CHROME_CANDIDATES.find(p => fs.existsSync(p));
if (!chromeBin) {
  console.error('BLOCKED: Không tìm thấy Google Chrome/Chromium.');
  process.exit(2);
}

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
const debugPort = 9600 + Math.floor(Math.random() * 280);
const userDataDir = path.join(REPO, '.tmp_chrome_p7bench_' + process.pid);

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

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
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

  const vsRaw = fs.readFileSync(path.join(REPO, 'episodes', 'khu_pho_bo', 'vertical_slice_p6_camera.json'), 'utf8');

  const initInfo = await evalExpr(`(() => {
    if (typeof datCauHinhRender === 'function') datCauHinhRender('preview');
    const tCompile0 = performance.now();
    if (!KN) { KN = { N: new Nguoi3D(W, H), ao: { nam: aoNguoi(0), nam_balo: aoNguoi(1), nam_lam: aoNguoi(0) } }; }
    const compileNguoiMs = performance.now() - tCompile0;

    // Instrument WebGL2 calls để đếm chính xác drawArrays, bufferData/SubData, texImage2D, finish, getUniformLocation
    const g = KN.N.g;
    const rendererInfo = (() => {
      const ext = g.getExtension('WEBGL_debug_renderer_info');
      return {
        vendor: ext ? g.getParameter(ext.UNMASKED_VENDOR_WEBGL) : g.getParameter(g.VENDOR),
        renderer: ext ? g.getParameter(ext.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER),
        version: g.getParameter(g.VERSION)
      };
    })();

    window.__glStats = { drawCalls: 0, bufferUploads: 0, bufferBytes: 0, texUploads: 0, glFinish: 0, uniformLocLookups: 0 };
    const origDraw = g.drawArrays.bind(g);
    g.drawArrays = (...a) => { window.__glStats.drawCalls++; return origDraw(...a); };
    const origBuf = g.bufferData.bind(g);
    g.bufferData = (t, d, u) => {
      window.__glStats.bufferUploads++;
      if (d && d.byteLength) window.__glStats.bufferBytes += d.byteLength;
      return origBuf(t, d, u);
    };
    const origSub = g.bufferSubData.bind(g);
    g.bufferSubData = (t, o, d) => {
      window.__glStats.bufferUploads++;
      if (d && d.byteLength) window.__glStats.bufferBytes += d.byteLength;
      return origSub(t, o, d);
    };
    const origTex = g.texImage2D.bind(g);
    g.texImage2D = (...a) => { window.__glStats.texUploads++; return origTex(...a); };
    const origFin = g.finish.bind(g);
    g.finish = () => { window.__glStats.glFinish++; return origFin(); };
    const origLoc = g.getUniformLocation.bind(g);
    g.getUniformLocation = (p, n) => { window.__glStats.uniformLocLookups++; return origLoc(p, n); };

    window.__p7Raw = ${JSON.stringify(vsRaw)};
    window.__p7Json = JSON.parse(window.__p7Raw);
    window.__p7ActionPlan = ActionEngine.compileActions(window.__p7Json);
    window.__p7CamPlan = CameraDirector.compileCameraPlan(window.__p7Json, window.__p7ActionPlan);
    const kb = docKB(window.__p7Raw);
    const TL = dungKB(kb, kb.loi.map(() => 3.0));
    window.__p7Stage = StageEngine.buildStageFromTimeline(TL, 0);
    window.__p7DynIds = ['banh_mi_1', 'coc_tra_1', 'binh_tra_1', 'to_tien_1'];
    const dynSet = new Set(window.__p7DynIds);
    window.__p7Stage.entities = window.__p7Stage.entities.filter(e => !dynSet.has(e.id));
    window.__p7Stage.signature += '_p7_bench';
    window.__p7Bo = CharacterFactory.registry.buildCharacter('bo_sinh_vien', 'bo_work');
    window.__p7Chu = CharacterFactory.registry.buildCharacter('chu_xe_om', 'xe_om_work');

    const tScene0 = performance.now();
    const sceneObj = StageEngine.acquireStageSceneObject(window.__p7Stage);
    const compilePhongMs = performance.now() - tScene0;

    window.__benchFrame = (absTime) => {
      window.__glStats = { drawCalls: 0, bufferUploads: 0, bufferBytes: 0, texUploads: 0, glFinish: 0, uniformLocLookups: 0 };
      const t0 = performance.now();
      const fr = ActionEngine.evaluateActionsAt(window.__p7ActionPlan, absTime);
      const camEv = CameraDirector.evaluateCameraAt(window.__p7CamPlan, absTime, fr, { stage: window.__p7Stage });
      const makeActor = (built, st) => {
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
      const actors = [makeActor(window.__p7Bo, fr.actors.bo_sinh_vien), makeActor(window.__p7Chu, fr.actors.chu_xe_om)];
      const dogSt = fr.animals.cho_muc;
      const dogInst = { ...AnimalFactory.getAnimal('cho_muc'), behavior: dogSt.behavior || 'idle', transform: dogSt.transform, poseOpts: { lookPitch: dogSt.lookPitch, lookYaw: dogSt.lookYaw } };
      const res = StageEngine.renderStageFrame(window.__p7Stage, G0, camEv.cam, actors, absTime, {
        animals: [dogInst], actionFrame: fr, dynamicPropIds: window.__p7DynIds
      });
      const totalMs = performance.now() - t0;
      const w = KN.N.c.width, h = KN.N.c.height;
      // Ước lượng bộ nhớ texture (tC RGBA8=4B, tN RGBA16F=8B, tP R16F=2B, tN0 RGBA16F=8B, Phong tC+tN+rbD=16B, sharedDepth nếu có)
      const texMemBytes = w * h * (4 + 8 + 2 + 8 + 16 + (KN.N.tDepthA ? 8 : 0)) + (512 * 512 * 4) + (1024 * 1024 * 4);
      const staticBufBytes = (res.metrics.mesh_vertices || 0) * 48;
      return {
        totalMs: Number(totalMs.toFixed(2)),
        renderMs: res.metrics.render_ms,
        gl: { ...window.__glStats },
        visibleMeshes: res.metrics.objects + res.metrics.dynamic_objects,
        culledMeshes: res.metrics.culled_objects || 0,
        cache: res.metrics.cache,
        propCache: ActionEngine.getPropCacheStats ? ActionEngine.getPropCacheStats() : null,
        texMemMB: Number((texMemBytes / (1024 * 1024)).toFixed(2)),
        bufMemMB: Number(((staticBufBytes + window.__glStats.bufferBytes) / (1024 * 1024)).toFixed(2)),
        sdfStats: KN.N._lastSdfStats || { maxRaySteps: 64, shadowSteps: 14, outlineSamples: 20, sharedDepthEnabled: !!KN.N.tDepthA }
      };
    };

    return {
      rendererInfo,
      shaderCompileMs: Number((compileNguoiMs + compilePhongMs).toFixed(2)),
      shaderCount: (KN.N.pDepthMerge ? 6 : 5),
      stageVertexCount: sceneObj ? sceneObj._stageMetrics.vertexCount : 0
    };
  })()`);

  async function runProfile(name, width, height, scale, times) {
    await evalExpr(`(() => { KN.N.scale = ${scale}; KN.N._taoTarget(${width}, ${height}); return true; })()`);
    // 1 warm-up frame
    await evalExpr(`window.__benchFrame(${times[0]})`);
    const samples = [];
    for (const tm of times) {
      samples.push(await evalExpr(`window.__benchFrame(${tm})`));
    }
    const msList = samples.map(s => s.totalMs).sort((a, b) => a - b);
    const avgMs = Number((msList.reduce((a, b) => a + b, 0) / msList.length).toFixed(2));
    const avgDraw = Number((samples.reduce((a, s) => a + s.gl.drawCalls, 0) / samples.length).toFixed(1));
    const avgBuf = Number((samples.reduce((a, s) => a + s.gl.bufferUploads, 0) / samples.length).toFixed(1));
    const avgTex = Number((samples.reduce((a, s) => a + s.gl.texUploads, 0) / samples.length).toFixed(1));
    const avgFin = Number((samples.reduce((a, s) => a + s.gl.glFinish, 0) / samples.length).toFixed(1));
    const avgLoc = Number((samples.reduce((a, s) => a + s.gl.uniformLocLookups, 0) / samples.length).toFixed(1));
    const avgCulled = Number((samples.reduce((a, s) => a + s.culledMeshes, 0) / samples.length).toFixed(1));
    const last = samples[samples.length - 1];
    const stageHits = last.cache ? last.cache.hits : 0;
    const stageMisses = last.cache ? last.cache.misses : 0;
    const stageHitRate = (stageHits + stageMisses) > 0 ? Number((stageHits * 100 / (stageHits + stageMisses)).toFixed(1)) : 0;
    const propHits = last.propCache ? last.propCache.hits : 0;
    const propMisses = last.propCache ? last.propCache.misses : 0;
    const propHitRate = (propHits + propMisses) > 0 ? Number((propHits * 100 / (propHits + propMisses)).toFixed(1)) : 0;

    return {
      profile: name,
      resolution: `${width}x${height}`,
      framesMeasured: samples.length,
      avgFrameMs: avgMs,
      p50FrameMs: percentile(msList, 50),
      p95FrameMs: percentile(msList, 95),
      fps: Number((1000 / Math.max(0.01, avgMs)).toFixed(2)),
      drawCallsPerFrame: avgDraw,
      bufferUploadsPerFrame: avgBuf,
      texUploadsPerFrame: avgTex,
      glFinishPerFrame: avgFin,
      uniformLocLookupsPerFrame: avgLoc,
      visibleMeshes: last.visibleMeshes,
      culledMeshesPerFrame: avgCulled,
      stageCacheHitRatePct: stageHitRate,
      propCacheHitRatePct: propHitRate,
      texMemMB: last.texMemMB,
      bufMemMB: last.bufMemMB,
      sdfStats: last.sdfStats
    };
  }

  // Cùng 12 timestamp cố định đại diện đủ các loại shot (establishing, medium, insert, OTS, reaction, tracking, two-shot, close-up)
  const TIMES_540 = [0.8, 2.5, 3.2, 5.5, 7.8, 9.8, 10.6, 12.4, 12.8, 14.54, 15.2, 16.8];
  const TIMES_1080 = [0.8, 5.5, 12.8, 14.54];

  console.log(`[P7 BENCHMARK: ${TAG.toUpperCase()}] Running 540x960 (12 frames)...`);
  const res540 = await runProfile('swiftshader_540x960', 540, 960, 0.5, TIMES_540);
  console.log(`[P7 BENCHMARK: ${TAG.toUpperCase()}] 540x960 avg=${res540.avgFrameMs}ms p50=${res540.p50FrameMs}ms p95=${res540.p95FrameMs}ms | draws=${res540.drawCallsPerFrame} finish=${res540.glFinishPerFrame} uLoc=${res540.uniformLocLookupsPerFrame}`);

  console.log(`[P7 BENCHMARK: ${TAG.toUpperCase()}] Running 1080x1920 (4 frames)...`);
  const res1080 = await runProfile('swiftshader_1080x1920', 1080, 1920, 1.0, TIMES_1080);
  console.log(`[P7 BENCHMARK: ${TAG.toUpperCase()}] 1080x1920 avg=${res1080.avgFrameMs}ms p50=${res1080.p50FrameMs}ms p95=${res1080.p95FrameMs}ms`);

  const report = {
    tag: TAG,
    timestamp: new Date().toISOString(),
    environment: {
      os: `${os.platform()} ${os.release()} (${os.arch()})`,
      cpu: os.cpus()[0] ? `${os.cpus()[0].model} (${os.cpus().length} threads)` : 'unknown',
      node: process.version,
      webgl: initInfo.rendererInfo,
      mesaLavapipeStatus: 'NOT_AVAILABLE_ON_WINDOWS_HOST (Mesa/Lavapipe requires Linux Vulkan ICD; measured on GitHub Actions ubuntu-latest in P8)'
    },
    fixture: 'episodes/khu_pho_bo/vertical_slice_p6_camera.json',
    shaderCompileMs: initInfo.shaderCompileMs,
    shaderCount: initInfo.shaderCount,
    stageVertexCount: initInfo.stageVertexCount,
    results: {
      swiftshader_540x960: res540,
      swiftshader_1080x1920: res1080
    }
  };

  const outFile = path.join(OUT_DIR, `benchmark_${TAG}.json`);
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
  console.log(`\nSaved benchmark report: ${outFile}`);
} finally {
  if (ws) ws.close();
  chrome.kill();
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
}
