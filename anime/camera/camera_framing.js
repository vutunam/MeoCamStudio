// CAMERA FRAMING ENGINE & 9:16 VERTICAL SAFE-AREA VALIDATOR (Phase 6)
// Tính camera transform thực tế cho cả 14 loại shot + kiểm tra bounds chủ thể/mặt/đạo cụ trong safe area 9:16.
(function (root) {
  const NS = root.CameraDirector || (root.CameraDirector = {});

  // Vùng an toàn 9:16 cho viewport 1080x1920 (chừa lề trên cho HUD/title và lề dưới 320px cho karaoke subtitle)
  const SAFE_AREA_916 = Object.freeze({
    left: 70,
    right: 1010,
    top: 160,
    bottom: 1600,
    width: 1080,
    height: 1920
  });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Lấy world position & kích thước ước lượng của 1 thực thể (actor, animal, prop hoặc scene)
  function resolveSubjectInfo(id, actionFrame, stage) {
    if (!id || id === 'scene') {
      return { id: 'scene', kind: 'scene', position: { x: 0.35, y: 1.0, z: 3.1 }, height: 2.2, width: 2.4, depth: 1.5, faceY: 1.5, found: true };
    }
    if (actionFrame) {
      if (actionFrame.actors && actionFrame.actors[id]) {
        const a = actionFrame.actors[id];
        const sc = a.scale || 1.0;
        const h = (a.sitting ? 1.32 : 1.72) * sc;
        return { id, kind: 'character', position: { ...a.transform.position }, height: h, width: 0.56 * sc, depth: 0.36 * sc, faceY: a.transform.position.y + h * 0.84, found: true };
      }
      if (actionFrame.animals && actionFrame.animals[id]) {
        const an = actionFrame.animals[id];
        return { id, kind: 'animal', position: { ...an.transform.position }, height: 0.62, width: 0.45, depth: 0.72, faceY: an.transform.position.y + 0.48, found: true };
      }
      if (actionFrame.objects && actionFrame.objects[id]) {
        const o = actionFrame.objects[id];
        return { id, kind: 'prop', position: { ...o.transform.position }, height: 0.24, width: 0.28, depth: 0.24, faceY: o.transform.position.y + 0.12, found: true };
      }
    }
    if (stage && Array.isArray(stage.entities)) {
      const ent = stage.entities.find(e => e.id === id);
      if (ent && ent.bounds) {
        return {
          id,
          kind: ent.kind || 'prop',
          position: { x: ent.bounds.center.x, y: ent.bounds.min.y, z: ent.bounds.center.z },
          height: ent.bounds.size.y || 1.0,
          width: ent.bounds.size.x || 0.6,
          depth: ent.bounds.size.z || 0.6,
          faceY: ent.bounds.max.y - 0.2,
          found: true
        };
      }
    }
    return { id, kind: 'missing', position: { x: 0.35, y: 0, z: 3.1 }, height: 1.7, width: 0.6, depth: 0.4, faceY: 1.45, found: false };
  }

  // Đo bounds màn hình 2D của chủ thể, khuôn mặt và kiểm tra vi phạm safe area 9:16
  function evaluateSafeArea916(cam, subjects = [], opts = {}) {
    const SE = root.StageEngine;
    if (!SE || typeof SE.projectWorldToScreen !== 'function') {
      return { ok: true, violations: [], clipping: [], subjectBounds: [] };
    }
    const allowTight = !!opts.allowTightCrop;
    const violations = [];
    const clipping = [];
    const subjectBounds = [];

    for (const s of subjects) {
      if (!s || s.kind === 'scene') continue;
      const hw = (s.width || 0.5) * 0.5;
      const hd = (s.depth || 0.4) * 0.5;
      const b3d = {
        min: { x: s.position.x - hw, y: s.position.y, z: s.position.z - hd },
        max: { x: s.position.x + hw, y: s.position.y + (s.height || 1.6), z: s.position.z + hd }
      };
      const sb = SE.projectBoundsToScreen(b3d, cam);
      const facePt = SE.projectWorldToScreen({ x: s.position.x, y: s.faceY || (s.position.y + 1.4), z: s.position.z }, cam);
      subjectBounds.push({ id: s.id, kind: s.kind, screenBounds: sb, facePoint: facePt });

      if (!sb || !sb.visible) {
        violations.push({ id: s.id, code: 'SUBJECT_OFFSCREEN', message: `Subject "${s.id}" is behind camera or invisible.` });
        clipping.push({ id: s.id, side: 'behind' });
        continue;
      }

      // Luôn kiểm tra mặt nhân vật không bị cắt khỏi khung hình
      if (s.kind === 'character' && facePt.visible) {
        if (facePt.x < SAFE_AREA_916.left || facePt.x > SAFE_AREA_916.right || facePt.y < SAFE_AREA_916.top || facePt.y > SAFE_AREA_916.bottom) {
          violations.push({ id: s.id, code: 'FACE_OUTSIDE_SAFE_AREA', facePoint: facePt });
        }
      }

      if (!allowTight) {
        if (sb.x0 < 20) clipping.push({ id: s.id, side: 'left', value: sb.x0 });
        if (sb.x1 > SAFE_AREA_916.width - 20) clipping.push({ id: s.id, side: 'right', value: sb.x1 });
        if (sb.y0 < 40) clipping.push({ id: s.id, side: 'top', value: sb.y0 });
        if (sb.x0 < SAFE_AREA_916.left || sb.x1 > SAFE_AREA_916.right) {
          violations.push({ id: s.id, code: 'HORIZONTAL_SAFE_AREA_VIOLATION', x0: sb.x0, x1: sb.x1 });
        }
      }
    }

    return {
      ok: violations.length === 0 && clipping.length === 0,
      violations,
      clipping,
      subjectBounds
    };
  }

  // Tính toán camera state thực tế cho 1 shot tại progress u [0..1] (hỗ trợ đủ 14 loại shot!)
  function computeShotCamera(shot, u, actionFrame, stage, opts = {}) {
    const SE = root.StageEngine;
    const reg = NS.shotRegistry;
    const type = shot.type || shot.shot_type || 'medium';
    const def = reg.get(type) || reg.get('medium');
    const lens = NS.resolveLens(shot, def);
    const k = clamp(Number(u) || 0, 0, 1);
    const sk = k * k * (3 - 2 * k);

    let fallbackUsed = false;
    const trackedIds = [];

    const primaryId = shot.tracking_target || shot.target || 'scene';
    let primary = resolveSubjectInfo(primaryId, actionFrame, stage);
    if (!primary.found) {
      fallbackUsed = true;
      primary = resolveSubjectInfo('scene', actionFrame, stage);
    }
    if (primary.kind !== 'scene') trackedIds.push(primary.id);

    // Tìm nhân vật thứ hai cho two_shot / over_the_shoulder
    let secondary = null;
    if (shot.secondary_target) {
      secondary = resolveSubjectInfo(shot.secondary_target, actionFrame, stage);
      if (secondary.found && secondary.kind !== 'scene') trackedIds.push(secondary.id);
    } else if ((type === 'two_shot' || type === 'over_the_shoulder') && actionFrame && actionFrame.actors) {
      const others = Object.keys(actionFrame.actors).filter(id => id !== primary.id);
      if (others.length) {
        secondary = resolveSubjectInfo(others[0], actionFrame, stage);
        if (secondary.found) trackedIds.push(secondary.id);
      }
    }

    // Mặc định đặt camera phía trước chủ thể (-Z là hướng nhìn về camera của engine Phong/Nguoi3D)
    let cx = primary.position.x;
    let cy = primary.kind === 'prop' ? (primary.position.y + 0.18) : (primary.kind === 'animal' ? 0.62 : def.heightOffset);
    let cz = primary.position.z - def.distance;
    let f = lens.f;
    let hor = def.hor;
    let yaw = 0;
    let pitch = 0;

    // Hành vi framing & chuyển động riêng cho từng loại trong 14 loại shot!
    if (type === 'wide') {
      cx = 0.35; cy = 1.48; cz = -1.65; hor = 960;
    } else if (type === 'establishing') {
      cx = 0.35 + (sk - 0.5) * 0.28;
      cy = 1.65 - sk * 0.12;
      cz = -2.10 + sk * 0.55; // slow push-in giới thiệu không gian
      hor = 980;
    } else if (type === 'medium') {
      cx = primary.position.x;
      cy = primary.kind === 'animal' ? 0.58 : 1.28;
      cz = primary.position.z - def.distance;
      hor = 930;
    } else if (type === 'close_up') {
      cx = primary.position.x;
      cy = primary.faceY || 1.46;
      cz = primary.position.z - def.distance;
      hor = 910;
    } else if (type === 'extreme_close_up') {
      cx = primary.position.x;
      cy = primary.kind === 'prop' ? (primary.position.y + 0.08) : (primary.faceY || 1.50);
      cz = primary.position.z - def.distance;
      hor = 900;
    } else if (type === 'two_shot' && secondary && secondary.found) {
      cx = (primary.position.x + secondary.position.x) * 0.5;
      const midZ = Math.min(primary.position.z, secondary.position.z);
      const spanX = Math.abs(primary.position.x - secondary.position.x);
      cz = midZ - Math.max(def.distance, 2.8 + spanX * 1.45);
      cy = 1.32;
      hor = 940;
    } else if (type === 'over_the_shoulder') {
      // Full 3D Over-The-Shoulder: đặt camera thực sự phía sau vai người tiền cảnh (fg), nhìn chéo về đối phương (bg)
      const fg = secondary && secondary.found ? secondary : primary;
      const bg = secondary && secondary.found ? primary : primary;
      const dx = bg.position.x - fg.position.x;
      const dz = bg.position.z - fg.position.z;
      const dist = Math.hypot(dx, dz) || 1;
      const ux = dx / dist, uz = dz / dist;
      // Vector vuông góc bên phải hướng nhìn từ fg -> bg
      const rx = uz, rz = -ux;
      let sideSign;
      if (shot.ots_side === 'left') sideSign = -1;
      else if (shot.ots_side === 'right') sideSign = 1;
      else sideSign = fg.position.x >= bg.position.x ? 1 : -1;

      const backDist = Math.max(0.85, Math.min(1.35, def.distance * 0.42));
      const shoulderOffset = 0.42 * sideSign;
      cx = fg.position.x - ux * backDist + rx * shoulderOffset;
      cz = fg.position.z - uz * backDist + rz * shoulderOffset;
      cy = (fg.faceY || 1.46) + 0.04;
      hor = 940;
      if (SE && typeof SE.computeLookAtAngles === 'function') {
        const aim = {
          x: bg.position.x * 0.82 + fg.position.x * 0.18,
          y: (bg.faceY || 1.44) - 0.06,
          z: bg.position.z * 0.82 + fg.position.z * 0.18
        };
        const ang = SE.computeLookAtAngles({ x: cx, y: cy, z: cz }, aim);
        yaw = ang.yaw;
        pitch = ang.pitch;
      } else {
        yaw = -sideSign * 0.35;
      }
    } else if (type === 'reaction') {
      cx = primary.position.x;
      cy = primary.faceY || 1.44;
      cz = primary.position.z - def.distance;
      hor = 915;
    } else if (type === 'insert') {
      cx = primary.position.x;
      cy = primary.position.y + (primary.kind === 'prop' ? 0.14 : 0.95);
      cz = primary.position.z - def.distance;
      hor = 940;
    } else if (type === 'tracking') {
      // Bám sát chuyển động ngang + sâu của đối tượng theo world transform tại t
      cx = primary.position.x;
      cy = primary.kind === 'animal' ? 0.55 : 1.25;
      cz = primary.position.z - def.distance;
      hor = 935;
    } else if (type === 'follow') {
      // Bám lệch phía sau/chéo chủ thể đang di chuyển và nhìn thực tế về chủ thể
      cx = primary.position.x - 0.55;
      cy = primary.kind === 'animal' ? 0.68 : 1.38;
      cz = primary.position.z - def.distance;
      hor = 940;
      if (SE && typeof SE.computeLookAtAngles === 'function') {
        const ang = SE.computeLookAtAngles(
          { x: cx, y: cy, z: cz },
          { x: primary.position.x, y: primary.kind === 'animal' ? 0.42 : 1.18, z: primary.position.z }
        );
        yaw = ang.yaw;
        pitch = ang.pitch;
      } else {
        yaw = 0.15;
      }
    } else if (type === 'dolly') {
      const dir = shot.movement === 'dolly_out' ? -1 : 1;
      const shift = dir * (sk - 0.5) * 1.15;
      cx = primary.position.x;
      cy = primary.kind === 'animal' ? 0.62 : 1.32;
      cz = primary.position.z - def.distance + shift;
      hor = 935;
    } else if (type === 'pan') {
      // Full 3D Pan: giữ chân máy ổn định và xoay thực tế góc yaw quanh trục dọc Y
      const dir = shot.movement === 'pan_left' ? -1 : 1;
      const span = Number.isFinite(shot.pan_angle) ? shot.pan_angle : 0.48;
      cx = primary.position.x;
      cy = 1.38;
      cz = primary.position.z - def.distance;
      yaw = dir * (sk - 0.5) * span;
      hor = 940;
    } else if (type === 'tilt') {
      // Full 3D Tilt: xoay thực tế góc pitch quanh trục ngang kết hợp pedestal nhẹ
      const dir = shot.movement === 'tilt_down' ? -1 : 1;
      const span = Number.isFinite(shot.tilt_angle) ? shot.tilt_angle : 0.36;
      cx = primary.position.x;
      cy = 1.22 + dir * (sk - 0.5) * 0.42;
      cz = primary.position.z - def.distance;
      pitch = dir * (sk - 0.5) * span;
      hor = 940;
    }

    // Override tường minh từ JSON nếu có camera_position / position / look_at / yaw / pitch
    if (shot.camera_position || shot.position) {
      const cp = shot.camera_position || shot.position;
      if (Number.isFinite(cp.x)) cx = cp.x;
      if (Number.isFinite(cp.y)) cy = cp.y;
      if (Number.isFinite(cp.z)) cz = cp.z;
    }
    if (shot.look_at && SE && typeof SE.computeLookAtAngles === 'function') {
      const ang = SE.computeLookAtAngles({ x: cx, y: cy, z: cz }, shot.look_at);
      yaw = ang.yaw;
      pitch = ang.pitch;
    }
    if (Number.isFinite(shot.yaw)) yaw = shot.yaw;
    if (Number.isFinite(shot.pitch)) pitch = shot.pitch;

    let cam = SE && typeof SE.createCameraState === 'function'
      ? SE.createCameraState({ x: cx, y: cy, z: cz, f, hor, yaw, pitch, tilt: 0 })
      : { x: cx, y: cy, z: cz, f, hor, yaw, pitch, tilt: 0, viewport: { width: 1080, height: 1920 } };

    // Kiểm tra 9:16 safe area bằng phép chiếu Full 3D mới và tự lùi dọc trục -forward nếu bị cắt ngoài biên
    const trackedSubjects = secondary && secondary.found && type === 'two_shot' ? [primary, secondary] : [primary];
    let safeArea = evaluateSafeArea916(cam, trackedSubjects, { allowTightCrop: def.allowTightCrop });
    const allowSafePullback = !def.allowTightCrop && primary.kind !== 'scene' && type !== 'pan' && type !== 'tilt' && !shot.camera_position && !shot.position;
    if (!safeArea.ok && allowSafePullback) {
      for (let step = 1; step <= 3 && !safeArea.ok; step++) {
        const fwd = (cam.basis && cam.basis.forward) || [0, 0, 1];
        cam = SE.createCameraState({
          ...cam,
          x: cam.x - fwd[0] * 0.45,
          y: cam.y - fwd[1] * 0.45,
          z: cam.z - fwd[2] * 0.45,
          f: Math.max(950, cam.f * 0.92),
          tilt: 0
        });
        safeArea = evaluateSafeArea916(cam, trackedSubjects, { allowTightCrop: false });
      }
    }

    return {
      cam,
      lens,
      safeArea,
      trackedIds,
      primary,
      secondary,
      fallbackUsed
    };
  }

  NS.SAFE_AREA_916 = SAFE_AREA_916;
  NS.resolveSubjectInfo = resolveSubjectInfo;
  NS.evaluateSafeArea916 = evaluateSafeArea916;
  NS.computeShotCamera = computeShotCamera;
})(typeof window !== 'undefined' ? window : globalThis);
