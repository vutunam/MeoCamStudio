// AUTONOMOUS CINEMATIC CAMERA DIRECTOR — PLANNER & ABSOLUTE-TIME EVALUATOR (Phase 6)
// Đọc camera.shots từ Episode JSON V2 hoặc tự động đạo diễn shot từ ActionEngine + Dialogue + Offscreen Dialogue + Animal events.
(function (root) {
  const NS = root.CameraDirector || (root.CameraDirector = {});

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Chuẩn hóa 1 shot từ JSON (hỗ trợ cả P1 shot_id/shot_type/start_time/duration và P6 id/type/start/end)
  function normalizeShot(raw, sceneStart, sceneIndex, sceneId, defaultTransDur = 0.45) {
    const id = raw.id || raw.shot_id || `shot_${sceneIndex}_${Math.round((raw.start ?? raw.start_time ?? 0) * 100)}`;
    const type = raw.type || raw.shot_type || 'medium';
    const relStart = raw.start !== undefined ? Number(raw.start) : Number(raw.start_time || 0);
    const dur = raw.end !== undefined ? Math.max(0.1, Number(raw.end) - relStart) : Math.max(0.1, Number(raw.duration || 3.0));
    const absStart = raw.abs_start_time !== undefined ? Number(raw.abs_start_time) : Number((sceneStart + relStart).toFixed(4));
    const absEnd = raw.abs_end_time !== undefined ? Number(raw.abs_end_time) : Number((absStart + dur).toFixed(4));
    return {
      id,
      shot_id: id,
      type,
      shot_type: type,
      scene_index: sceneIndex,
      scene_id: sceneId,
      rel_start: relStart,
      duration: Number(dur.toFixed(4)),
      abs_start: absStart,
      abs_end: absEnd,
      target: raw.target || 'scene',
      secondary_target: raw.secondary_target || null,
      tracking_target: raw.tracking_target || null,
      focal_length: Number.isFinite(raw.focal_length) ? Number(raw.focal_length) : null,
      fov: Number.isFinite(raw.fov) ? Number(raw.fov) : null,
      focus_distance: Number.isFinite(raw.focus_distance) ? Number(raw.focus_distance) : null,
      camera_anchor: raw.camera_anchor || null,
      camera_position: raw.camera_position || raw.position || null,
      look_at: raw.look_at || null,
      yaw: Number.isFinite(raw.yaw) ? Number(raw.yaw) : null,
      pitch: Number.isFinite(raw.pitch) ? Number(raw.pitch) : null,
      ots_side: raw.ots_side || null,
      pan_angle: Number.isFinite(raw.pan_angle) ? Number(raw.pan_angle) : null,
      tilt_angle: Number.isFinite(raw.tilt_angle) ? Number(raw.tilt_angle) : null,
      movement: raw.movement || 'static',
      transition: raw.transition || 'cut',
      transition_duration: raw.transition_duration !== undefined ? Number(raw.transition_duration) : (raw.transition === 'cut' ? 0 : defaultTransDur),
      transition_curve: raw.transition_curve || 'smoothstep',
      allow_axis_cross: !!raw.allow_axis_cross,
      autonomous: false
    };
  }

  // Autonomous Decision Engine: tự sinh danh sách shot có priority, minimum shot duration & hysteresis
  function generateAutonomousShots(scene, sceneStart, sceneIndex, actionPlan, opts = {}) {
    const minDur = opts.minShotDuration ?? 1.6;
    const scDur = Number(scene.duration) || 10;
    const scId = scene.scene_id || `scene_${sceneIndex}`;
    const defaultTrans = opts.transitionDuration ?? 0.40;
    const actors = (scene.actors || []).map(a => a.character_id).filter(Boolean);
    const firstActor = actors[0] || 'scene';
    const secondActor = actors[1] || null;

    // Thu thập các sự kiện có ý nghĩa đạo diễn trong scene
    const candidates = [];

    // 1. Mở đầu địa điểm mới: Establishing (0..2.2s)
    candidates.push({ start: 0, end: Math.min(2.2, scDur), type: 'establishing', target: 'scene', priority: 60, reason: 'scene_opening' });

    // 2. Dialogue & Offscreen Dialogue
    for (const dl of (scene.dialogue || [])) {
      const s = Number(dl.start_time) || 0;
      const d = Math.max(minDur, Number(dl.duration) || 2.5);
      const isOffscreen = dl.type === 'offscreen_dialogue';
      if (isOffscreen) {
        // Offscreen dialogue: quay phản ứng người nghe hoặc OTS, không quay vào chỗ trống!
        const listener = actors.find(id => id !== dl.speaker_id) || firstActor;
        candidates.push({
          start: s, end: Math.min(scDur, s + d),
          type: 'reaction', target: listener, secondary_target: dl.speaker_id,
          priority: 82, reason: 'offscreen_dialogue_reaction'
        });
      } else if (dl.type === 'direct_dialogue') {
        candidates.push({
          start: s, end: Math.min(scDur, s + d),
          type: secondActor ? 'medium' : 'close_up', target: dl.speaker_id || firstActor,
          priority: 72, reason: 'direct_dialogue'
        });
      }
    }

    // 3. Actions (handover -> two_shot, food/drink prep -> insert, walk/run -> tracking, animal -> medium/close_up)
    for (const act of (scene.actions || [])) {
      const s = Number(act.start_time) || 0;
      const d = Math.max(minDur, Number(act.duration) || 1.8);
      if (act.action_type === 'handover' || act.action_type === 'serve_food') {
        candidates.push({ start: s, end: Math.min(scDur, s + d), type: 'two_shot', target: act.actor_id, secondary_target: act.receiver_id || secondActor, priority: 85, reason: 'handover' });
      } else if (['cut', 'add_ingredient', 'wrap_food', 'pour_drink'].includes(act.action_type) && act.target_id) {
        candidates.push({ start: s, end: Math.min(scDur, s + d), type: 'insert', target: act.target_id, priority: 78, reason: 'prop_emphasis' });
      } else if (['walk', 'walk_to', 'run', 'run_to'].includes(act.action_type)) {
        candidates.push({ start: s, end: Math.min(scDur, s + d), type: 'tracking', target: act.actor_id, tracking_target: act.actor_id, priority: 66, reason: 'locomotion' });
      } else if (act.action_type === 'sniff' || act.action_type === 'sniff_target') {
        candidates.push({ start: s, end: Math.min(scDur, s + d), type: 'close_up', target: act.actor_id, priority: 74, reason: 'animal_action' });
      }
    }

    // 4. Kết thúc cảnh: Wide (2s cuối)
    if (scDur >= 6) {
      candidates.push({ start: scDur - 2.0, end: scDur, type: 'wide', target: 'scene', priority: 55, reason: 'scene_closing' });
    }

    // Chọn chuỗi shot không chồng lấn với priority + minShotDuration + hysteresis
    candidates.sort((a, b) => a.start - b.start || b.priority - a.priority);
    const shots = [];
    let cursor = 0;
    let idx = 0;

    while (cursor < scDur - 0.05) {
      // Tìm ứng viên phù hợp nhất tại cursor
      const active = candidates.filter(c => c.start <= cursor + 0.35 && c.end > cursor + 0.4);
      active.sort((a, b) => b.priority - a.priority);
      const best = active[0] || { type: 'medium', target: firstActor, end: scDur, priority: 40, reason: 'default_fill' };

      // Hysteresis: nếu shot kế tiếp giống hệt shot trước thì kéo dài shot trước thay vì cắt
      const prev = shots[shots.length - 1];
      const segEnd = Math.min(scDur, Math.max(cursor + minDur, best.end));
      if (prev && prev.type === best.type && prev.target === best.target) {
        prev.abs_end = Number((sceneStart + segEnd).toFixed(4));
        prev.duration = Number((prev.abs_end - prev.abs_start).toFixed(4));
      } else {
        shots.push({
          id: `auto_${scId}_${idx++}`,
          shot_id: `auto_${scId}_${idx}`,
          type: best.type,
          shot_type: best.type,
          scene_index: sceneIndex,
          scene_id: scId,
          rel_start: Number(cursor.toFixed(4)),
          duration: Number((segEnd - cursor).toFixed(4)),
          abs_start: Number((sceneStart + cursor).toFixed(4)),
          abs_end: Number((sceneStart + segEnd).toFixed(4)),
          target: best.target,
          secondary_target: best.secondary_target || null,
          tracking_target: best.tracking_target || (best.type === 'tracking' || best.type === 'follow' ? best.target : null),
          focal_length: null,
          fov: null,
          focus_distance: null,
          camera_anchor: null,
          camera_position: null,
          look_at: null,
          movement: best.type === 'dolly' ? 'dolly_in' : 'static',
          transition: shots.length === 0 ? 'fade' : 'smooth',
          transition_duration: shots.length === 0 ? 0 : defaultTrans,
          transition_curve: 'smoothstep',
          allow_axis_cross: false,
          autonomous: true,
          reason: best.reason
        });
      }
      cursor = segEnd;
    }
    return shots;
  }

  // Biên dịch Camera Plan từ Episode JSON V2 / Canonical IR (kết hợp explicit shots & autonomous fallback)
  function compileCameraPlan(input, actionPlan = null, opts = {}) {
    const diagnostics = [];
    const addDiag = (severity, code, message, extra = {}) => diagnostics.push({ severity, code, message, ...extra });

    if (!input || typeof input !== 'object') {
      addDiag('ERROR', 'INVALID_INPUT', 'compileCameraPlan requires Episode JSON V2 or Canonical IR.');
      return { ok: false, shots: [], scenes: [], diagnostics };
    }

    const validTargets = new Set(['scene']);
    if (input.entities) {
      for (const id of Object.keys(input.entities.characters || {})) validTargets.add(id);
      for (const id of Object.keys(input.entities.animals || {})) validTargets.add(id);
      for (const id of Object.keys(input.entities.props || {})) validTargets.add(id);
    } else if (input.assets) {
      for (const c of (input.assets.characters || [])) validTargets.add(c.character_id);
      for (const a of (input.assets.animals || [])) validTargets.add(a.animal_id);
      for (const p of (input.assets.props || [])) validTargets.add(p.prop_id);
    }

    const rawScenes = Array.isArray(input.scenes) ? input.scenes : [];
    const allShots = [];
    const scenes = [];
    const seenIds = new Set();
    let cursor = 0;

    for (let sIdx = 0; sIdx < rawScenes.length; sIdx++) {
      const sc = rawScenes[sIdx];
      const scStart = sc.abs_start !== undefined ? Number(sc.abs_start) : cursor;
      const scDur = Number(sc.duration) || 10;
      const scEnd = sc.abs_end !== undefined ? Number(sc.abs_end) : (scStart + scDur);
      cursor = scEnd;

      const scId = sc.scene_id || `scene_${sIdx}`;
      scenes.push({ scene_index: sIdx, scene_id: scId, abs_start: scStart, abs_end: scEnd, duration: scDur });

      const camCfg = sc.camera || input.camera || null;
      const defaultTrans = (camCfg && Number.isFinite(camCfg.transition_duration)) ? Number(camCfg.transition_duration) : 0.45;
      const rawShots = camCfg && Array.isArray(camCfg.shots) && camCfg.shots.length ? camCfg.shots : null;

      if (rawShots && !opts.forceAutonomous) {
        const sceneShots = [];
        for (const r of rawShots) {
          const sh = normalizeShot(r, scStart, sIdx, scId, defaultTrans);
          if (seenIds.has(sh.id)) {
            addDiag('ERROR', 'DUPLICATE_SHOT_ID', `Duplicate shot id "${sh.id}".`, { shot_id: sh.id });
          } else {
            seenIds.add(sh.id);
          }
          if (!NS.shotRegistry.has(sh.type)) {
            addDiag('ERROR', 'UNKNOWN_SHOT_TYPE', `Unsupported shot type "${sh.type}" in shot "${sh.id}".`, { shot_id: sh.id });
          }
          if (sh.duration <= 0) {
            addDiag('ERROR', 'INVALID_SHOT_DURATION', `Shot "${sh.id}" has non-positive duration.`, { shot_id: sh.id });
          }
          if (sh.target && !validTargets.has(sh.target)) {
            addDiag('ERROR', 'UNKNOWN_CAMERA_TARGET', `Unknown target "${sh.target}" in shot "${sh.id}".`, { shot_id: sh.id });
          }
          if (sh.tracking_target && !validTargets.has(sh.tracking_target)) {
            addDiag('ERROR', 'UNKNOWN_TRACKING_TARGET', `Unknown tracking_target "${sh.tracking_target}" in shot "${sh.id}".`, { shot_id: sh.id });
          }
          sceneShots.push(sh);
        }
        sceneShots.sort((a, b) => a.abs_start - b.abs_start);
        // Kiểm tra trùng thời gian shot trong cùng scene
        for (let i = 1; i < sceneShots.length; i++) {
          if (sceneShots[i].abs_start < sceneShots[i - 1].abs_end - 1e-4) {
            addDiag('WARNING', 'OVERLAPPING_SHOTS', `Shot "${sceneShots[i].id}" overlaps "${sceneShots[i - 1].id}".`, { shot_id: sceneShots[i].id });
          }
        }
        allShots.push(...sceneShots);
      } else {
        // Tự động đạo diễn bằng Autonomous Decision Engine
        const autoShots = generateAutonomousShots(sc, scStart, sIdx, actionPlan, { transitionDuration: defaultTrans, minShotDuration: opts.minShotDuration });
        allShots.push(...autoShots);
      }
    }

    allShots.sort((a, b) => a.abs_start - b.abs_start);
    const hasErrors = diagnostics.some(d => d.severity === 'ERROR');
    return {
      ok: !hasErrors,
      episode_id: input.episode_id || 'episode',
      total_duration: cursor,
      scenes,
      shots: allShots,
      axisSideByScene: {},
      diagnostics
    };
  }

  // Đánh giá Camera State tại absoluteTime (hoàn toàn deterministic, chunk-safe 100%)
  function evaluateCameraAt(cameraPlan, absoluteTime = 0, actionFrame = null, opts = {}) {
    const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    const t0 = now();
    const t = Math.max(0, Number(absoluteTime) || 0);
    const stage = opts.stage || null;
    const solidBounds = opts.solidBounds || (stage && stage.solidBounds) || [];

    const shots = (cameraPlan && cameraPlan.shots) || [];
    if (!shots.length) {
      const fallback = root.StageEngine ? root.StageEngine.createCameraState({}) : { x: 0, y: 1.35, z: -1, f: 1330, hor: 930 };
      return { cam: fallback, shot: null, fallbackCount: 1, safeArea: { ok: true, violations: [], clipping: [] }, continuity: { axisViolated: false }, metrics: { evalMs: 0, framingMs: 0, transitionMs: 0, trackedCount: 0 } };
    }

    // Tìm shot đang active tại t (nửa khoảng [abs_start, abs_end), shot cuối nhận cả abs_end)
    let activeIdx = 0;
    for (let i = 0; i < shots.length; i++) {
      const sh = shots[i];
      const isLast = i === shots.length - 1;
      if (t >= sh.abs_start - 1e-6 && (isLast ? t <= sh.abs_end + 1e-6 : t < sh.abs_end - 1e-6)) {
        activeIdx = i;
        break;
      }
      if (t >= sh.abs_end) activeIdx = i;
    }

    const curShot = shots[activeIdx];
    const prevShot = activeIdx > 0 ? shots[activeIdx - 1] : null;
    const uCur = clamp((t - curShot.abs_start) / Math.max(0.01, curShot.duration), 0, 1);

    const tf0 = now();
    const curFrame = NS.computeShotCamera(curShot, uCur, actionFrame, stage, opts);
    let cam = curFrame.cam;
    const framingMs = Number((now() - tf0).toFixed(3));

    // Thực thi 180-degree continuity rule khi có 2 nhân vật trong actionFrame
    let continuity = { axisViolated: false, axisCorrected: false, axisSide: 1 };
    if (actionFrame && actionFrame.actors) {
      const actorList = Object.values(actionFrame.actors);
      if (actorList.length >= 2) {
        const pA = actorList[0].transform.position;
        const pB = actorList[1].transform.position;
        const sceneKey = curShot.scene_id || 'scene_0';
        const expectedSide = cameraPlan.axisSideByScene[sceneKey] ?? NS.computeAxisSide(pA, pB, cam);
        if (cameraPlan.axisSideByScene[sceneKey] === undefined) {
          cameraPlan.axisSideByScene[sceneKey] = expectedSide;
        }
        const check180 = NS.enforce180DegreeRule(cam, pA, pB, expectedSide, { allowAxisCross: curShot.allow_axis_cross });
        cam = check180.cam;
        continuity = { axisViolated: check180.violated, axisCorrected: check180.corrected, axisSide: check180.side };
      }
    }

    // Chống xuyên tường / vật cản tĩnh
    cam = NS.guardCameraObstacles(cam, solidBounds, 0.30);

    // Smooth Transition giữa prevShot -> curShot trong khoảng transition_duration
    const tt0 = now();
    let inTransition = false;
    let transProgress = 1;
    const transDur = (prevShot && prevShot.scene_index === curShot.scene_index) ? (curShot.transition_duration || 0) : 0;
    if (prevShot && transDur > 0 && (t - curShot.abs_start) < transDur) {
      const prevFrame = NS.computeShotCamera(prevShot, 1.0, actionFrame, stage, opts);
      const rawP = clamp((t - curShot.abs_start) / transDur, 0, 1);
      cam = NS.interpolateCamera(prevFrame.cam, cam, rawP, { curve: curShot.transition_curve || 'smoothstep' });
      inTransition = true;
      transProgress = cam.transition_progress;
    }
    const transitionMs = Number((now() - tt0).toFixed(3));
    const evalMs = Number((now() - t0).toFixed(3));

    return {
      absolute_time: Number(t.toFixed(4)),
      cam,
      shot: {
        id: curShot.id,
        type: curShot.type,
        target: curShot.target,
        tracking_target: curShot.tracking_target,
        progress: Number(uCur.toFixed(4)),
        in_transition: inTransition,
        transition_progress: transProgress,
        transition_duration: transDur,
        lens: curFrame.lens
      },
      safeArea: curFrame.safeArea,
      continuity,
      trackedIds: curFrame.trackedIds,
      fallbackCount: curFrame.fallbackUsed ? 1 : 0,
      metrics: {
        evalMs,
        framingMs,
        transitionMs,
        trackedCount: curFrame.trackedIds.length
      }
    };
  }

  NS.generateAutonomousShots = generateAutonomousShots;
  NS.compileCameraPlan = compileCameraPlan;
  NS.evaluateCameraAt = evaluateCameraAt;
})(typeof window !== 'undefined' ? window : globalThis);
