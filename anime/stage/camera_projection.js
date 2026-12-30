// CAMERA PROJECTION — WORLD -> CAMERA -> SCREEN & DIRECTOR CAMERA ADAPTER (Phase 2)
// Tương thích 100% với công thức pinhole của Phong (phong.js) và Nguoi3D (nguoi3d.js) + giữ safe area 9:16.
(function (root) {
  const NS = root.StageEngine || (root.StageEngine = {});

  const DEFAULT_VIEWPORT = Object.freeze({ width: 1080, height: 1920 });
  const IDENTITY_MAT3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const MAX_PITCH = 1.48; // ~84.8° tránh gimbal lock

  function clamp(x, a, b) {
    return Math.max(a, Math.min(b, x));
  }

  function safeNum(v, fallback) {
    return Number.isFinite(v) ? v : fallback;
  }

  function normalizeAngle(rad) {
    let a = safeNum(rad, 0);
    a = ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    return a <= -Math.PI ? Math.PI : a;
  }

  function smoothstep(x) {
    const k = clamp(x, 0, 1);
    return k * k * (3 - 2 * k);
  }

  // Tính hệ trục trực chuẩn Camera Basis & ma trận CM (3x3 column-major: World -> Camera)
  // Quy ước: yaw=0 nhìn +Z, yaw=+π/2 nhìn +X, yaw=π nhìn -Z; pitch>0 ngẩng lên (+Y), pitch<0 cúi xuống (-Y); roll=0
  function computeCameraBasis(yaw = 0, pitch = 0) {
    const y = normalizeAngle(yaw);
    const p = clamp(safeNum(pitch, 0), -MAX_PITCH, MAX_PITCH);
    const cy = Math.cos(y), sy = Math.sin(y);
    const cp = Math.cos(p), sp = Math.sin(p);
    const right = [cy, 0, -sy];
    const up = [-sy * sp, cp, -cy * sp];
    const forward = [sy * cp, sp, cy * cp];
    // Column-major cho GLSL mat3 CM sao cho (CM * d) = (dot(right,d), dot(up,d), dot(forward,d))
    const CM = new Float32Array([
      right[0], up[0], forward[0],
      right[1], up[1], forward[1],
      right[2], up[2], forward[2]
    ]);
    return { right, up, forward, CM, yaw: y, pitch: p };
  }

  // Tính góc (yaw, pitch) để camera tại camPos nhìn chính xác vào targetPos (không roll)
  function computeLookAtAngles(camPos, targetPos) {
    const c = NS.vec3 ? NS.vec3(camPos) : { x: camPos.x || 0, y: camPos.y || 0, z: camPos.z || 0 };
    const t = NS.vec3 ? NS.vec3(targetPos) : { x: targetPos.x || 0, y: targetPos.y || 0, z: targetPos.z || 0 };
    const dx = t.x - c.x;
    const dy = t.y - c.y;
    const dz = t.z - c.z;
    const horiz = Math.hypot(dx, dz);
    if (horiz < 1e-6 && Math.abs(dy) < 1e-6) return { yaw: 0, pitch: 0 };
    const yaw = horiz < 1e-6 ? 0 : normalizeAngle(Math.atan2(dx, dz));
    const pitch = clamp(Math.atan2(dy, Math.max(1e-6, horiz)), -MAX_PITCH, MAX_PITCH);
    return { yaw: Number(yaw.toFixed(6)), pitch: Number(pitch.toFixed(6)) };
  }

  // Lấy ma trận 3x3 CM an toàn từ bất kỳ camera object nào (tương thích ngược legacy cam không có CM)
  function getCameraCM(cam) {
    if (!cam) return IDENTITY_MAT3;
    if (cam.CM && cam.CM.length === 9 && Number.isFinite(cam.CM[0])) return cam.CM;
    const yaw = safeNum(cam.yaw, 0);
    const pitch = safeNum(cam.pitch, 0);
    if (Math.abs(yaw) < 1e-7 && Math.abs(pitch) < 1e-7) return IDENTITY_MAT3;
    return computeCameraBasis(yaw, pitch).CM;
  }

  // Ma trận View 4x4 (column-major): World -> Camera Space
  function buildViewMatrix4(camPos, basis) {
    const { right: r, up: u, forward: f } = basis;
    const tx = -(r[0] * camPos.x + r[1] * camPos.y + r[2] * camPos.z);
    const ty = -(u[0] * camPos.x + u[1] * camPos.y + u[2] * camPos.z);
    const tz = -(f[0] * camPos.x + f[1] * camPos.y + f[2] * camPos.z);
    return new Float32Array([
      r[0], u[0], f[0], 0,
      r[1], u[1], f[1], 0,
      r[2], u[2], f[2], 0,
      tx,   ty,   tz,   1
    ]);
  }

  // Ma trận Projection 4x4 (column-major): khớp chính xác công thức clip-space của Phong/Nguoi3D
  function buildProjectionMatrix4(cam) {
    const vp = cam.viewport || DEFAULT_VIEWPORT;
    const w = Math.max(1, safeNum(vp.width, 1080));
    const h = Math.max(1, safeNum(vp.height, 1920));
    const f = Math.max(100, safeNum(cam.f, 1330));
    const hor = safeNum(cam.hor, h * 0.484375);
    const near = Math.max(0.05, safeNum(cam.near, 0.15));
    const far = Math.max(near + 0.5, safeNum(cam.far, 80));
    const sx = (2 * f) / w;
    const sy = (2 * f) / h;
    const yOff = 1 - (2 * hor) / h;
    const sz = (far + near) / (far - near);
    const tz = -(2 * far * near) / (far - near);
    return new Float32Array([
      sx, 0,  0,    0,
      0,  sy, 0,    0,
      0,  yOff, sz, 1,
      0,  0,  tz,   0
    ]);
  }

  // Nhân 2 ma trận 4x4 column-major (C = A * B)
  function mulMat4(A, B) {
    const C = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        C[c * 4 + r] =
          A[0 * 4 + r] * B[c * 4 + 0] +
          A[1 * 4 + r] * B[c * 4 + 1] +
          A[2 * 4 + r] * B[c * 4 + 2] +
          A[3 * 4 + r] * B[c * 4 + 3];
      }
    }
    return C;
  }

  // Tạo trạng thái camera 3D chuẩn đầy đủ (position, yaw, pitch, lens, CM, View/Proj/ViewProj matrices)
  function createCameraState(opts = {}) {
    const vp = opts.viewport || DEFAULT_VIEWPORT;
    const vw = Math.max(1, safeNum(vp.width, 1080));
    const vh = Math.max(1, safeNum(vp.height, 1920));
    const x = safeNum(opts.x, 0);
    const y = safeNum(opts.y, 1.35);
    const z = safeNum(opts.z, -1.0);

    let f;
    if (Number.isFinite(opts.f)) {
      f = Math.max(100, opts.f);
    } else if (Number.isFinite(opts.fov) && opts.fov > 5 && opts.fov < 165) {
      f = Math.max(100, vh / (2 * Math.tan((opts.fov * Math.PI / 180) * 0.5)));
    } else if (Number.isFinite(opts.focal_length)) {
      f = Math.max(100, opts.focal_length * 38);
    } else {
      f = 1330;
    }

    const fovRad = 2 * Math.atan(vh / (2 * f));
    const near = Math.max(0.05, safeNum(opts.near, 0.15));
    const far = Math.max(near + 0.5, safeNum(opts.far, 80));
    const hor = safeNum(opts.hor, 930);

    // Nếu truyền look_at mà chưa truyền yaw/pitch tường minh, tự tính hướng nhìn 3D chính xác
    let yaw = Number.isFinite(opts.yaw) ? opts.yaw : null;
    let pitch = Number.isFinite(opts.pitch) ? opts.pitch : null;
    if (opts.look_at && (yaw === null || pitch === null)) {
      const ang = computeLookAtAngles({ x, y, z }, opts.look_at);
      if (yaw === null) yaw = ang.yaw;
      if (pitch === null) pitch = ang.pitch;
    }
    yaw = normalizeAngle(yaw ?? 0);
    pitch = clamp(safeNum(pitch ?? 0, 0), -MAX_PITCH, MAX_PITCH);

    const basis = computeCameraBasis(yaw, pitch);
    const cam = {
      x,
      y,
      z,
      f: Number(f.toFixed(2)),
      hor,
      yaw: Number(yaw.toFixed(6)),
      pitch: Number(pitch.toFixed(6)),
      tilt: safeNum(opts.tilt, 0),
      near,
      far,
      aspect: Number((vw / vh).toFixed(6)),
      fov_deg: Number((fovRad * 180 / Math.PI).toFixed(2)),
      dof_blur: safeNum(opts.dof_blur, 0),
      viewport: { width: vw, height: vh },
      orientation: { yaw: Number(yaw.toFixed(6)), pitch: Number(pitch.toFixed(6)), roll: 0 },
      basis: { right: basis.right, up: basis.up, forward: basis.forward },
      CM: basis.CM
    };
    cam.viewMatrix = buildViewMatrix4(cam, basis);
    cam.projMatrix = buildProjectionMatrix4(cam);
    cam.viewProjMatrix = mulMat4(cam.projMatrix, cam.viewMatrix);
    return cam;
  }

  // World Space -> Camera Space (dùng chính ma trận trực giao CM khớp 100% với shader PV và FS1)
  function worldToCamera(worldPoint, cam) {
    const p = NS.vec3(worldPoint);
    const dx = p.x - (cam.x || 0);
    const dy = p.y - (cam.y || 0);
    const dz = p.z - (cam.z || 0);
    const M = getCameraCM(cam);
    const qx = M[0] * dx + M[3] * dy + M[6] * dz;
    const qy = M[1] * dx + M[4] * dy + M[7] * dz;
    const qz = M[2] * dx + M[5] * dy + M[8] * dz;
    return {
      x: qx,
      y: qy,
      z: qz,
      ray_distance: Math.hypot(dx, dy, dz)
    };
  }

  // Camera Space -> Screen Space (khớp 100% với PV trong phong.js và FS1 trong nguoi3d.js)
  function cameraToScreen(camPoint, cam) {
    const vp = cam.viewport || DEFAULT_VIEWPORT;
    const z = camPoint.z;
    const visible = z > (cam.near || 0.15);
    const safeZ = Math.max(cam.near || 0.15, z);
    const scale = cam.f / safeZ;
    let sx = vp.width * 0.5 + camPoint.x * scale;
    let sy = cam.hor - camPoint.y * scale;
    if (cam.tilt) {
      const cx = vp.width * 0.5, cy = 760;
      const tx = sx - cx, ty = sy - cy;
      const c = Math.cos(cam.tilt), s = Math.sin(cam.tilt);
      sx = cx + tx * c - ty * s;
      sy = cy + tx * s + ty * c;
    }
    return {
      x: Number(sx.toFixed(2)),
      y: Number(sy.toFixed(2)),
      scale: Number(scale.toFixed(4)),
      depth_z: Number(z.toFixed(4)),
      ray_distance: Number((camPoint.ray_distance || Math.hypot(camPoint.x, camPoint.y, camPoint.z)).toFixed(4)),
      visible
    };
  }

  // World Space -> Screen Space trực tiếp
  function projectWorldToScreen(worldPoint, cam) {
    return cameraToScreen(worldToCamera(worldPoint, cam), cam);
  }

  // Chiếu AABB 3D sang hình chữ nhật 2D trên màn hình
  function projectBoundsToScreen(bounds, cam) {
    if (!bounds || !bounds.min || !bounds.max) return null;
    const { min, max } = bounds;
    const pts = [
      { x: min.x, y: min.y, z: min.z }, { x: max.x, y: min.y, z: min.z },
      { x: min.x, y: max.y, z: min.z }, { x: max.x, y: max.y, z: min.z },
      { x: min.x, y: min.y, z: max.z }, { x: max.x, y: min.y, z: max.z },
      { x: min.x, y: max.y, z: max.z }, { x: max.x, y: max.y, z: max.z }
    ];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    let minZ = Infinity, maxZ = -Infinity, anyVisible = false;
    for (const pt of pts) {
      const sp = projectWorldToScreen(pt, cam);
      if (sp.visible) anyVisible = true;
      if (sp.x < x0) x0 = sp.x;
      if (sp.y < y0) y0 = sp.y;
      if (sp.x > x1) x1 = sp.x;
      if (sp.y > y1) y1 = sp.y;
      if (sp.depth_z < minZ) minZ = sp.depth_z;
      if (sp.depth_z > maxZ) maxZ = sp.depth_z;
    }
    return {
      x0: Number(x0.toFixed(2)),
      y0: Number(y0.toFixed(2)),
      x1: Number(x1.toFixed(2)),
      y1: Number(y1.toFixed(2)),
      width: Number(Math.max(0, x1 - x0).toFixed(2)),
      height: Number(Math.max(0, y1 - y0).toFixed(2)),
      min_z: Number(minZ.toFixed(4)),
      max_z: Number(maxZ.toFixed(4)),
      visible: anyVisible
    };
  }

  // Ngăn camera xuyên qua vật thể tĩnh trong stage khi tracking/dolly
  function preventCameraCollision(cam, solidBoundsList, margin = 0.28) {
    if (!Array.isArray(solidBoundsList) || !solidBoundsList.length) return cam;
    let { x, y, z } = cam;
    let adjusted = false;
    for (const b of solidBoundsList) {
      if (!b || !b.min || !b.max) continue;
      const inX = x >= b.min.x - margin && x <= b.max.x + margin;
      const inY = y >= b.min.y - margin && y <= b.max.y + margin;
      const inZ = z >= b.min.z - margin && z <= b.max.z + margin;
      if (inX && inY && inZ) {
        // Lùi camera về phía trước vật cản (giảm z) để giữ góc nhìn sạch
        z = Math.min(z, b.min.z - margin);
        adjusted = true;
      }
    }
    return adjusted ? { ...cam, x, y, z, collision_adjusted: true } : cam;
  }

  // Đánh giá camera từ Episode V2 shot (v2Shot) + stage entities + anchors + thời gian t
  function evaluateStageCamera(v2Shot, stage, t, fallbackCam) {
    const base = createCameraState(fallbackCam || {});
    if (!v2Shot) return base;

    const u = clamp((t - (v2Shot.abs_start_time ?? v2Shot.rel_start_time ?? 0)) / Math.max(0.25, v2Shot.duration || 1), 0, 1);
    const k = smoothstep(u);

    // Tìm target hoặc tracking_target trong stage
    const findTargetPos = id => {
      if (!id || !stage) return null;
      const ent = stage.entityMap && stage.entityMap.get(id);
      if (ent && ent.world_transform) return ent.world_transform.position;
      const anc = stage.anchorMap && stage.anchorMap.get(id);
      if (anc && anc.world_transform) return anc.world_transform.position;
      return null;
    };

    const anchorPos = v2Shot.camera_anchor ? findTargetPos(v2Shot.camera_anchor) : null;
    const trackPos = findTargetPos(v2Shot.tracking_target) || findTargetPos(v2Shot.target);

    let x = base.x, y = base.y, z = base.z, f = base.f, hor = base.hor, tilt = base.tilt;

    if (v2Shot.position) {
      x = v2Shot.position.x; y = v2Shot.position.y; z = v2Shot.position.z;
    } else if (anchorPos) {
      x = anchorPos.x; y = anchorPos.y; z = anchorPos.z;
    }

    // Tinh chỉnh theo loại shot chuẩn
    const st = v2Shot.shot_type || 'medium';
    if (st === 'establishing' || st === 'wide') {
      f = v2Shot.focal_length ? v2Shot.focal_length * 36 : 1220;
      hor = 940;
      y = Math.max(1.38, y);
      z = Math.min(-1.05, z);
    } else if (st === 'close_up' || st === 'reaction' || st === 'insert') {
      f = v2Shot.focal_length ? v2Shot.focal_length * 42 : 1920;
      hor = 880;
      if (trackPos && !v2Shot.position) {
        x = trackPos.x;
        y = 1.40;
        z = trackPos.z - 2.45;
      }
    } else if (st === 'extreme_close_up') {
      f = 2350;
      hor = 840;
      if (trackPos && !v2Shot.position) {
        x = trackPos.x;
        y = 1.46;
        z = trackPos.z - 2.1;
      }
    } else if (st === 'two_shot' || st === 'over_the_shoulder') {
      f = 1580;
      hor = 910;
      if (trackPos && !v2Shot.position) {
        x = trackPos.x * 0.6;
        y = 1.34;
        z = Math.min(trackPos.z - 3.3, -0.5);
      }
    } else if (st === 'tracking' || st === 'follow') {
      f = 1540;
      hor = 920;
      if (trackPos) {
        x = trackPos.x * 0.75;
        z = Math.min(trackPos.z - 3.4, -0.45);
      }
    } else if (st === 'tilt') {
      tilt = 0.06 * (k - 0.5);
    }

    // Góc cao / thấp theo rotation.x (pitch quy đổi mượt sang y + hor để không biến dạng SDF)
    if (v2Shot.rotation && Number.isFinite(v2Shot.rotation.x) && Math.abs(v2Shot.rotation.x) > 0.01) {
      const pitch = clamp(v2Shot.rotation.x, -0.35, 0.35);
      y += pitch * 1.1;
      hor -= pitch * 340;
    }

    // Chuyển động camera (dolly / pan / tilt / track / follow)
    const mv = v2Shot.movement || 'static';
    if (mv === 'dolly_in') { z += 0.45 * k; f *= (1 + 0.08 * k); }
    else if (mv === 'dolly_out') { z -= 0.45 * k; f *= (1 - 0.06 * k); }
    else if (mv === 'pan_left') { x -= 0.55 * (k - 0.5); }
    else if (mv === 'pan_right') { x += 0.55 * (k - 0.5); }
    else if (mv === 'tilt_up') { hor += 140 * k; y += 0.12 * k; }
    else if (mv === 'tilt_down') { hor -= 140 * k; y -= 0.12 * k; }
    else if ((mv === 'track' || mv === 'follow') && trackPos) {
      x = base.x + (trackPos.x - base.x) * (0.45 + 0.55 * k);
    }

    const solidBounds = stage && Array.isArray(stage.solidBounds) ? stage.solidBounds : [];
    const safeCam = preventCameraCollision(
      createCameraState({ x, y, z, f, hor, tilt, dof_blur: (st === 'close_up' || st === 'extreme_close_up') ? 4 : 0 }),
      solidBounds
    );
    return safeCam;
  }

  NS.DEFAULT_VIEWPORT = DEFAULT_VIEWPORT;
  NS.IDENTITY_MAT3 = IDENTITY_MAT3;
  NS.computeCameraBasis = computeCameraBasis;
  NS.computeLookAtAngles = computeLookAtAngles;
  NS.getCameraCM = getCameraCM;
  NS.buildViewMatrix4 = buildViewMatrix4;
  NS.buildProjectionMatrix4 = buildProjectionMatrix4;
  NS.mulMat4 = mulMat4;
  NS.createCameraState = createCameraState;
  NS.worldToCamera = worldToCamera;
  NS.cameraToScreen = cameraToScreen;
  NS.projectWorldToScreen = projectWorldToScreen;
  NS.projectBoundsToScreen = projectBoundsToScreen;
  NS.preventCameraCollision = preventCameraCollision;
  NS.evaluateStageCamera = evaluateStageCamera;
})(typeof window !== 'undefined' ? window : globalThis);
