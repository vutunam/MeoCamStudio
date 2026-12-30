// AVIAN RIG — BỘ XƯƠNG 12 KHỚP & HOẠT ẢNH DETERMINISTIC CHO GÀ VÀ CHIM (Phase 4)
// Độc lập hoàn toàn với QuadrupedRig & HumanoidRig.
(function (root) {
  const NS = root.AnimalFactory || (root.AnimalFactory = {});

  const AVIAN_BONES = Object.freeze([
    'root', 'body', 'neck', 'head', 'beak', 'wing_l', 'wing_r', 'tail',
    'leg_l', 'foot_l', 'leg_r', 'foot_r'
  ]);

  const CHICKEN_BEHAVIORS = new Set(['idle', 'walk', 'run', 'peck', 'flap_wings', 'look_around', 'react']);
  const BIRD_BEHAVIORS = new Set(['perch', 'hop', 'flap_wings', 'takeoff', 'fly', 'turn', 'land', 'turn_head', 'idle']);

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function smoothstep(u) { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); }

  function blendAvianPoses(poseA, poseB, alpha) {
    if (!poseA) return poseB;
    if (!poseB) return poseA;
    const u = smoothstep(alpha);
    const bones = {};
    for (const k of AVIAN_BONES) {
      const a = poseA.bones[k] || [0, 0, 0];
      const b = poseB.bones[k] || [0, 0, 0];
      bones[k] = [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
    }
    const angles = {};
    for (const k of Object.keys(poseB.angles || {})) {
      angles[k] = lerp(poseA.angles[k] || 0, poseB.angles[k] || 0, u);
    }
    return { ...poseB, blended: true, blend_from: poseA.behavior, blend_alpha: Number(u.toFixed(4)), angles, bones };
  }

  function evaluateAvianPose(species = 'chicken', behavior = 'idle', absTime = 0, opts = {}) {
    if (opts && opts.blend && opts.blend.fromBehavior && opts.blend.progress < 1) {
      const baseOpts = { ...opts, blend: null };
      const pA = evaluateAvianPose(species, opts.blend.fromBehavior, opts.blend.fromTime !== undefined ? opts.blend.fromTime : absTime, baseOpts);
      const pB = evaluateAvianPose(species, behavior, absTime, baseOpts);
      return blendAvianPoses(pA, pB, opts.blend.progress);
    }

    const t = Number(absTime) || 0;
    const isBird = species === 'bird';
    const sc = Number(opts.scale) || 1.0;
    const groundY = Number(opts.groundY) || 0;

    const legH = (Number(opts.leg_length) || (isBird ? 0.11 : 0.22)) * sc;
    let bodyY = groundY + legH + (isBird ? 0.04 : 0.08) * sc;
    let bodyPitch = 0;
    let bodyRoll = 0;
    let headPitch = 0;
    let headYaw = 0;
    let wingFlap = 0;
    let legLSwing = 0, legRSwing = 0;
    let footLLift = 0, footRLift = 0;

    if (behavior === 'walk' || behavior === 'run') {
      const freq = behavior === 'run' ? 11.0 : 6.2;
      const amp = behavior === 'run' ? 0.55 : 0.35;
      legLSwing = Math.sin(t * freq) * amp;
      legRSwing = Math.sin(t * freq + Math.PI) * amp;
      footLLift = Math.max(0, Math.cos(t * freq)) * 0.05 * sc;
      footRLift = Math.max(0, Math.cos(t * freq + Math.PI)) * 0.05 * sc;
      // Đầu gà gật nhịp đặc trưng khi đi
      headPitch = Math.sin(t * freq * 2) * 0.12;
      bodyY += Math.abs(Math.sin(t * freq)) * 0.02 * sc;
    } else if (behavior === 'peck') {
      const p = Math.max(0, Math.sin(t * 6.5));
      bodyPitch = 0.45 * p;
      headPitch = 0.65 * p;
    } else if (behavior === 'flap_wings') {
      wingFlap = Math.sin(t * 16.0) * 0.95;
      bodyY += Math.max(0, Math.sin(t * 16.0)) * 0.04 * sc;
    } else if (behavior === 'hop' && isBird) {
      const u = (t * 2.5) % 1;
      const arc = 4 * u * (1 - u);
      bodyY += arc * 0.16 * sc;
      footLLift = arc * 0.14 * sc;
      footRLift = arc * 0.14 * sc;
    } else if (behavior === 'fly' || behavior === 'takeoff' || behavior === 'turn') {
      const alt = behavior === 'takeoff' ? Math.min(1.2, t * 0.55) : 1.1 + Math.sin(t * 2.2) * 0.15;
      bodyY += alt * sc;
      bodyPitch = -0.18;
      bodyRoll = behavior === 'turn' ? Math.sin(t * 2.5) * 0.45 : 0;
      wingFlap = Math.sin(t * 18.0) * 1.15;
      footLLift = Math.max(0, (bodyY - groundY) - legH * 0.6);
      footRLift = Math.max(0, (bodyY - groundY) - legH * 0.6);
    } else if (behavior === 'land') {
      const u = Math.min(1, t * 0.8);
      bodyY += (1 - u) * 0.85 * sc;
      wingFlap = (1 - u) * Math.sin(t * 14.0) * 0.9;
    } else if (behavior === 'look_around' || behavior === 'turn_head' || behavior === 'react') {
      headYaw = Math.sin(t * 3.2) * 0.65;
      headPitch = -0.10;
    }

    const body = [0, bodyY, 0];
    const neck = [0, bodyY + (isBird ? 0.06 : 0.14) * sc, (isBird ? 0.07 : 0.12) * sc];
    const head = [
      Math.sin(headYaw) * 0.04 * sc,
      Math.max(groundY + 0.06 * sc, neck[1] + (isBird ? 0.05 : 0.11) * sc - Math.sin(headPitch) * 0.12 * sc),
      neck[2] + Math.cos(headYaw) * (isBird ? 0.04 : 0.07) * sc
    ];
    const beak = [
      head[0] + Math.sin(headYaw) * (isBird ? 0.06 : 0.08) * sc,
      Math.max(groundY + 0.02 * sc, head[1] - 0.015 * sc - Math.sin(headPitch) * 0.05 * sc),
      head[2] + Math.cos(headYaw) * (isBird ? 0.07 : 0.09) * sc
    ];
    const wingSpan = (Number(opts.wing_span) || (isBird ? 0.18 : 0.20)) * sc;
    const wingL = [-wingSpan, bodyY + Math.sin(wingFlap + bodyRoll) * wingSpan * 0.85, 0];
    const wingR = [wingSpan, bodyY + Math.sin(wingFlap - bodyRoll) * wingSpan * 0.85, 0];
    const tail = [0, bodyY + (isBird ? 0.03 : 0.12) * sc, -(isBird ? 0.14 : 0.22) * sc];
    const hipX = (isBird ? 0.035 : 0.065) * sc;
    const legL = [-hipX, bodyY - 0.05 * sc, 0];
    const legR = [hipX, bodyY - 0.05 * sc, 0];
    const footL = [-hipX, groundY + Math.max(0, footLLift), Math.sin(legLSwing) * legH * 0.6];
    const footR = [hipX, groundY + Math.max(0, footRLift), Math.sin(legRSwing) * legH * 0.6];

    return {
      rig_type: 'avian',
      species,
      behavior,
      abs_time: t,
      scale: sc,
      ground_y: groundY,
      angles: { bodyPitch, bodyRoll, headPitch, headYaw, wingFlap },
      bones: {
        root: [0, groundY, 0], body, neck, head, beak,
        wing_l: wingL, wing_r: wingR, tail,
        leg_l: legL, foot_l: footL, leg_r: legR, foot_r: footR
      }
    };
  }

  NS.AVIAN_BONES = AVIAN_BONES;
  NS.CHICKEN_BEHAVIORS = CHICKEN_BEHAVIORS;
  NS.BIRD_BEHAVIORS = BIRD_BEHAVIORS;
  NS.blendAvianPoses = blendAvianPoses;
  NS.evaluateAvianPose = evaluateAvianPose;
})(typeof window !== 'undefined' ? window : globalThis);
