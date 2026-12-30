// SMOOTH CAMERA TRANSITION EVALUATOR — DETERMINISTIC & SHORTEST-ARC (Phase 6)
// Hỗ trợ 4 curves (linear, smoothstep, ease_in_out, cubic), nội suy position/lens/orientation không roll bất thường.
(function (root) {
  const NS = root.CameraDirector || (root.CameraDirector = {});

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, u) { return a + (b - a) * u; }

  function easeCurve(u, curve = 'smoothstep') {
    const t = clamp(Number(u) || 0, 0, 1);
    if (curve === 'linear') return t;
    if (curve === 'ease_in_out') return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    if (curve === 'cubic') return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    // default smoothstep
    return t * t * (3 - 2 * t);
  }

  function shortestAngleLerp(a, b, u) {
    const AE = root.ActionEngine;
    if (AE && typeof AE.lerpAngleShortest === 'function') {
      return AE.lerpAngleShortest(a, b, u);
    }
    let d = (Number(b) || 0) - (Number(a) || 0);
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d <= -Math.PI) d += 2 * Math.PI;
    let out = (Number(a) || 0) + d * clamp(u, 0, 1);
    while (out > Math.PI) out -= 2 * Math.PI;
    while (out <= -Math.PI) out += 2 * Math.PI;
    return out;
  }

  // Nội suy hai trạng thái camera theo progress [0..1] (pure deterministic, không phụ thuộc FPS)
  function interpolateCamera(camA, camB, progress, opts = {}) {
    if (!camA) return camB;
    if (!camB) return camA;
    const curve = opts.curve || 'smoothstep';
    const k = easeCurve(progress, curve);
    const SE = root.StageEngine;

    const x = Number(lerp(camA.x, camB.x, k).toFixed(4));
    const y = Number(lerp(camA.y, camB.y, k).toFixed(4));
    const z = Number(lerp(camA.z, camB.z, k).toFixed(4));
    const f = Number(lerp(camA.f, camB.f, k).toFixed(2));
    const hor = Number(lerp(camA.hor, camB.hor, k).toFixed(2));
    const yaw = Number(shortestAngleLerp(camA.yaw || 0, camB.yaw || 0, k).toFixed(4));
    const pitch = Number(shortestAngleLerp(camA.pitch || 0, camB.pitch || 0, k).toFixed(4));
    // Giữ camera roll/tilt = 0 trong transition để không bao giờ gây nghiêng bất thường
    const tilt = 0;

    const state = SE && typeof SE.createCameraState === 'function'
      ? SE.createCameraState({ x, y, z, f, hor, yaw, pitch, tilt, viewport: camB.viewport || camA.viewport })
      : { x, y, z, f, hor, yaw, pitch, tilt };

    return {
      ...state,
      in_transition: k > 0 && k < 1,
      transition_progress: Number(k.toFixed(4)),
      transition_curve: curve
    };
  }

  NS.easeCurve = easeCurve;
  NS.shortestAngleLerp = shortestAngleLerp;
  NS.interpolateCamera = interpolateCamera;
})(typeof window !== 'undefined' ? window : globalThis);
