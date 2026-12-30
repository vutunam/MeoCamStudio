// QUADRUPED RIG — BỘ XƯƠNG 21 KHỚP & HOẠT ẢNH DETERMINISTIC CHO CHÓ VÀ MÈO (Phase 4)
// Quy ước trục cục bộ động vật: +Z hướng mũi (tiến về phía trước), +Y lên trên (sàn = 0), +X sang phải.
// Mọi pose được tính hoàn toàn từ absoluteTime (không phụ thuộc frame trước -> chia chunk GitHub Actions khớp 100%).
(function (root) {
  const NS = root.AnimalFactory || (root.AnimalFactory = {});

  const QUADRUPED_BONES = Object.freeze([
    'root', 'pelvis', 'spine', 'chest', 'neck', 'head', 'jaw', 'tail_0', 'tail_1',
    'fl_upper', 'fl_lower', 'fl_paw', 'fr_upper', 'fr_lower', 'fr_paw',
    'rl_upper', 'rl_lower', 'rl_paw', 'rr_upper', 'rr_lower', 'rr_paw'
  ]);

  const DOG_BEHAVIORS = new Set([
    'idle', 'walk', 'trot', 'run', 'stop', 'sit', 'stand', 'lie_down',
    'sniff', 'look_around', 'react', 'tail_wag', 'bark', 'jump', 'stretch'
  ]);
  const CAT_BEHAVIORS = new Set([
    'idle', 'walk', 'run', 'stop', 'sit', 'lie_down',
    'jump', 'groom', 'crouch', 'arch_back', 'look_around', 'tail_movement', 'react'
  ]);

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function smoothstep(u) { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); }

  function blendQuadrupedPoses(poseA, poseB, alpha) {
    if (!poseA) return poseB;
    if (!poseB) return poseA;
    const u = smoothstep(alpha);
    const bones = {};
    for (const k of QUADRUPED_BONES) {
      const a = poseA.bones[k] || [0, 0, 0];
      const b = poseB.bones[k] || [0, 0, 0];
      bones[k] = [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
    }
    const angles = {};
    for (const k of Object.keys(poseB.angles || {})) {
      angles[k] = lerp(poseA.angles[k] || 0, poseB.angles[k] || 0, u);
    }
    return {
      ...poseB,
      blended: true,
      blend_from: poseA.behavior,
      blend_alpha: Number(u.toFixed(4)),
      angles,
      bones
    };
  }

  // Tính vị trí 21 khớp (local space) theo species, behavior và absoluteTime
  function evaluateQuadrupedPose(species = 'dog', behavior = 'idle', absTime = 0, opts = {}) {
    if (opts && opts.blend && opts.blend.fromBehavior && opts.blend.progress < 1) {
      const baseOpts = { ...opts, blend: null };
      const pA = evaluateQuadrupedPose(species, opts.blend.fromBehavior, opts.blend.fromTime !== undefined ? opts.blend.fromTime : absTime, baseOpts);
      const pB = evaluateQuadrupedPose(species, behavior, absTime, baseOpts);
      return blendQuadrupedPoses(pA, pB, opts.blend.progress);
    }

    const t = Number(absTime) || 0;
    const isCat = species === 'cat';
    const sc = Number(opts.scale) || 1.0;
    const groundY = Number(opts.groundY) || 0;

    // Tỷ lệ giải phẫu khác biệt rõ rệt giữa Chó và Mèo + hỗ trợ tùy chỉnh JSON
    const defaultLegH = isCat ? 0.24 : 0.34;
    const defaultBodyLen = isCat ? 0.42 : 0.56;
    const legH = (Number(opts.leg_length) || defaultLegH) * sc;
    const bodyLen = (Number(opts.body_length) || defaultBodyLen) * sc;
    const bodyHeightMul = Number(opts.body_height) ? (Number(opts.body_height) / (isCat ? 0.28 : 0.40)) : 1.0;
    const hipY0 = groundY + legH * clamp(bodyHeightMul, 0.75, 1.35);
    const halfL = bodyLen * 0.5;
    const shoulderW = (isCat ? 0.075 : 0.115) * sc;
    const hipW = (isCat ? 0.070 : 0.105) * sc;
    const headScale = Number(opts.head_size) || 1.0;
    const muzzleScale = Number(opts.muzzle_length) || 1.0;
    const tailScale = Number(opts.tail_length) || 1.0;

    let bodyY = hipY0;
    let bodyPitch = 0; // dương = chúi đầu xuống
    let spineArch = 0; // dương = cong lưng lên (arch_back)
    let neckPitch = isCat ? -0.35 : -0.28;
    let headPitch = 0;
    let headYaw = 0;
    let jawOpen = 0;
    let tailYaw = Math.sin(t * (isCat ? 2.2 : 5.5)) * (isCat ? 0.35 : 0.22);
    let tailPitch = isCat ? 0.85 : 0.45;
    let breath = Math.sin(t * 2.6) * 0.008 * sc;

    // Góc chân (swing: trước/sau, bend: gập gối, lift: nhấc bàn chân)
    const legState = {
      fl: { swing: 0, bend: 0.12, lift: 0 },
      fr: { swing: 0, bend: 0.12, lift: 0 },
      rl: { swing: 0, bend: 0.18, lift: 0 },
      rr: { swing: 0, bend: 0.18, lift: 0 }
    };

    const setGait = (freq, amp, liftH, mode) => {
      // walk: 4-beat; trot: chéo đồng pha; run/gallop: 2 chân trước cùng pha
      const phases = mode === 'run'
        ? { fl: 0, fr: 0.35, rl: Math.PI, rr: Math.PI + 0.35 }
        : mode === 'trot'
          ? { fl: 0, rr: 0, fr: Math.PI, rl: Math.PI }
          : { fl: 0, rr: Math.PI * 0.5, fr: Math.PI, rl: Math.PI * 1.5 };
      for (const k of ['fl', 'fr', 'rl', 'rr']) {
        const ph = t * freq + phases[k];
        legState[k].swing = Math.sin(ph) * amp;
        const up = Math.max(0, Math.cos(ph));
        legState[k].lift = up * liftH * sc;
        legState[k].bend = 0.15 + up * 0.55;
      }
      bodyY += Math.abs(Math.sin(t * freq)) * (mode === 'run' ? 0.055 : 0.022) * sc;
      bodyPitch += Math.sin(t * freq) * (mode === 'run' ? 0.14 : 0.04);
    };

    if (behavior === 'walk') {
      setGait(isCat ? 5.2 : 5.8, 0.38, 0.05, 'walk');
      tailYaw = Math.sin(t * 5.8) * 0.35;
    } else if (behavior === 'trot') {
      setGait(8.2, 0.52, 0.075, 'trot');
      tailYaw = Math.sin(t * 8.2) * 0.45;
    } else if (behavior === 'run') {
      setGait(11.5, 0.72, 0.11, 'run');
      tailPitch = 0.15;
    } else if (behavior === 'stop') {
      // Dừng phanh nhẹ: chân trước trụ về trước, thân hơi thấp rồi ổn định
      bodyY = hipY0 - 0.025 * sc;
      bodyPitch = -0.06;
      legState.fl = { swing: 0.22, bend: 0.25, lift: 0 };
      legState.fr = { swing: 0.16, bend: 0.22, lift: 0 };
      legState.rl = { swing: -0.10, bend: 0.30, lift: 0 };
      legState.rr = { swing: -0.08, bend: 0.28, lift: 0 };
      tailYaw = Math.sin(t * 6.0) * 0.25;
    } else if (behavior === 'sit') {
      bodyY = groundY + legH * 0.66;
      bodyPitch = -0.48; // thân ngẩng lên, mông hạ sát đất
      legState.rl = { swing: 0.75, bend: 1.25, lift: 0 };
      legState.rr = { swing: 0.75, bend: 1.25, lift: 0 };
      legState.fl = { swing: -0.15, bend: 0.05, lift: 0 };
      legState.fr = { swing: -0.15, bend: 0.05, lift: 0 };
      tailPitch = -0.1;
      tailYaw = Math.sin(t * 6.5) * 0.42;
    } else if (behavior === 'lie_down') {
      bodyY = groundY + legH * 0.28;
      legState.fl = { swing: 0.85, bend: 0.9, lift: 0 };
      legState.fr = { swing: 0.85, bend: 0.9, lift: 0 };
      legState.rl = { swing: -0.65, bend: 1.3, lift: 0 };
      legState.rr = { swing: -0.65, bend: 1.3, lift: 0 };
      neckPitch = -0.15;
    } else if (behavior === 'sniff') {
      bodyPitch = 0.26;
      neckPitch = 0.68; // cúi thấp đầu sát đất/bánh mì
      headPitch = 0.25 + Math.sin(t * 10.0) * 0.06;
      headYaw = Math.sin(t * 4.2) * 0.22;
      tailYaw = Math.sin(t * 7.5) * 0.50;
    } else if (behavior === 'bark') {
      bodyPitch = -0.12;
      neckPitch = -0.42;
      headPitch = -0.18 - Math.abs(Math.sin(t * 9.0)) * 0.14;
      jawOpen = Math.max(0, Math.sin(t * 9.0)) * 0.48;
      tailYaw = Math.sin(t * 11.0) * 0.55;
    } else if (behavior === 'tail_wag' || behavior === 'tail_movement') {
      tailYaw = Math.sin(t * (isCat ? 4.2 : 12.0)) * 0.72;
      tailPitch = isCat ? 0.95 + Math.sin(t * 3.0) * 0.25 : 0.62;
    } else if (behavior === 'look_around' || behavior === 'react') {
      headYaw = Math.sin(t * 2.4) * 0.55;
      headPitch = -0.16 + Math.sin(t * 1.7) * 0.10;
      tailYaw = Math.sin(t * 8.0) * 0.48;
    } else if (behavior === 'jump') {
      const u = (t * 1.8) % 1;
      const arc = 4 * u * (1 - u);
      bodyY += arc * (isCat ? 0.42 : 0.34) * sc;
      bodyPitch = (0.5 - u) * 0.65;
      for (const k of ['fl', 'fr']) legState[k] = { swing: 0.55 * arc, bend: 0.45 * arc, lift: arc * 0.30 * sc };
      for (const k of ['rl', 'rr']) legState[k] = { swing: -0.65 * arc, bend: 0.35 * arc, lift: arc * 0.26 * sc };
    } else if (behavior === 'stretch') {
      // Vươn vai kiểu chó: vai hạ thấp, mông nhô cao, 2 chân trước duỗi thẳng về trước
      bodyY = groundY + legH * 0.76;
      bodyPitch = 0.42;
      neckPitch = -0.25;
      legState.fl = { swing: 0.68, bend: 0.08, lift: 0 };
      legState.fr = { swing: 0.68, bend: 0.08, lift: 0 };
      legState.rl = { swing: -0.22, bend: 0.15, lift: 0 };
      legState.rr = { swing: -0.22, bend: 0.15, lift: 0 };
      tailPitch = 0.75;
    } else if (behavior === 'crouch') {
      // Mèo rình mồi: hạ thấp toàn thân sát đất, đầu hướng tới trước
      bodyY = groundY + legH * 0.48;
      bodyPitch = 0.12;
      neckPitch = 0.08;
      headPitch = -0.10;
      legState.fl = { swing: 0.35, bend: 0.85, lift: 0 };
      legState.fr = { swing: 0.35, bend: 0.85, lift: 0 };
      legState.rl = { swing: -0.35, bend: 0.95, lift: 0 };
      legState.rr = { swing: -0.35, bend: 0.95, lift: 0 };
      tailPitch = -0.15;
      tailYaw = Math.sin(t * 3.8) * 0.48;
    } else if (behavior === 'arch_back') {
      // Mèo xù lông cong lưng: cột sống nhô cao, đuôi dựng đứng
      bodyY = hipY0 + 0.04 * sc;
      spineArch = 0.11 * sc;
      neckPitch = -0.12;
      headPitch = 0.15;
      tailPitch = 1.25;
      tailYaw = Math.sin(t * 2.0) * 0.12;
    } else if (behavior === 'groom' && isCat) {
      bodyY = groundY + legH * 0.65;
      bodyPitch = -0.35;
      headPitch = 0.42 + Math.sin(t * 5.0) * 0.10;
      headYaw = 0.35;
      legState.fl = { swing: 0.65, bend: 0.85, lift: 0.10 * sc };
    }

    // Gaze override (nhìn lên Bo hoặc nhìn mục tiêu cụ thể)
    if (opts.lookPitch !== undefined) headPitch = opts.lookPitch;
    if (opts.lookYaw !== undefined) headYaw = opts.lookYaw;

    const cp = Math.cos(bodyPitch), sp = Math.sin(bodyPitch);
    const bodyPt = (x, y, z) => [x, bodyY + breath + y * cp - z * sp, y * sp + z * cp];

    const rootPos = [0, groundY, 0];
    const spine = bodyPt(0, spineArch, 0);
    const pelvis = bodyPt(0, -0.02 * sc, -halfL);
    const chest = bodyPt(0, 0.02 * sc, halfL);

    const neckLen = (isCat ? 0.12 : 0.17) * sc;
    const np = bodyPitch + neckPitch;
    const neck = [
      chest[0],
      chest[1] + Math.sin(-np) * neckLen + 0.04 * sc,
      chest[2] + Math.cos(-np) * neckLen
    ];
    const headLen = (isCat ? 0.10 : 0.14) * sc * headScale;
    const hp = np + headPitch;
    const head = [
      neck[0] + Math.sin(headYaw) * headLen * 0.5,
      Math.max(groundY + 0.11 * sc, neck[1] + Math.sin(-hp) * headLen + 0.03 * sc),
      neck[2] + Math.cos(headYaw) * Math.cos(-hp) * headLen
    ];
    const jaw = [
      head[0] + Math.sin(headYaw) * 0.07 * sc * muzzleScale,
      Math.max(groundY + 0.05 * sc, head[1] - (0.04 + jawOpen * 0.06) * sc),
      head[2] + Math.cos(headYaw) * (isCat ? 0.08 : 0.14) * sc * muzzleScale
    ];

    // Đuôi 2 đốt
    const tailLen = (isCat ? 0.24 : 0.16) * sc * tailScale;
    const tail0 = [
      pelvis[0] + Math.sin(tailYaw) * tailLen * 0.45,
      pelvis[1] + Math.sin(tailPitch) * tailLen + 0.03 * sc,
      pelvis[2] - Math.cos(tailPitch) * tailLen
    ];
    const tail1 = [
      tail0[0] + Math.sin(tailYaw * 1.6) * tailLen * 0.65,
      tail0[1] + Math.sin(tailPitch + (isCat ? 0.35 : 0.15)) * tailLen,
      tail0[2] - Math.cos(tailPitch) * tailLen * 0.85
    ];

    // 4 chân (upper -> lower -> paw, kẹp paw.y >= groundY để không xuyên sàn thực tế)
    const buildLeg = (anchor, st, isFront) => {
      const upperL = legH * 0.52;
      const lowerL = legH * 0.50;
      const hip = [...anchor];
      const sw = st.swing;
      const kneeZ = hip[2] + Math.sin(sw) * upperL + (isFront ? -0.02 : 0.03) * sc;
      const kneeY = Math.max(groundY + 0.06 * sc, hip[1] - Math.cos(sw) * upperL);
      const lower = [hip[0], kneeY, kneeZ];
      const pawZ = kneeZ + Math.sin(sw - st.bend * 0.45) * lowerL;
      const pawY = groundY + clamp(st.lift, 0, legH * 0.9);
      const paw = [hip[0], pawY, pawZ];
      return { upper: hip, lower, paw };
    };

    const fl = buildLeg([chest[0] - shoulderW, chest[1] - 0.04 * sc, chest[2] - 0.03 * sc], legState.fl, true);
    const fr = buildLeg([chest[0] + shoulderW, chest[1] - 0.04 * sc, chest[2] - 0.03 * sc], legState.fr, true);
    const rl = buildLeg([pelvis[0] - hipW, pelvis[1] - 0.03 * sc, pelvis[2] + 0.04 * sc], legState.rl, false);
    const rr = buildLeg([pelvis[0] + hipW, pelvis[1] - 0.03 * sc, pelvis[2] + 0.04 * sc], legState.rr, false);

    return {
      rig_type: 'quadruped',
      species,
      behavior,
      abs_time: t,
      scale: sc,
      ground_y: groundY,
      angles: { bodyPitch, neckPitch, headPitch, headYaw, jawOpen, tailYaw, tailPitch, spineArch },
      bones: {
        root: rootPos, pelvis, spine, chest, neck, head, jaw,
        tail_0: tail0, tail_1: tail1,
        fl_upper: fl.upper, fl_lower: fl.lower, fl_paw: fl.paw,
        fr_upper: fr.upper, fr_lower: fr.lower, fr_paw: fr.paw,
        rl_upper: rl.upper, rl_lower: rl.lower, rl_paw: rl.paw,
        rr_upper: rr.upper, rr_lower: rr.lower, rr_paw: rr.paw
      }
    };
  }

  NS.QUADRUPED_BONES = QUADRUPED_BONES;
  NS.DOG_BEHAVIORS = DOG_BEHAVIORS;
  NS.CAT_BEHAVIORS = CAT_BEHAVIORS;
  NS.blendQuadrupedPoses = blendQuadrupedPoses;
  NS.evaluateQuadrupedPose = evaluateQuadrupedPose;
})(typeof window !== 'undefined' ? window : globalThis);
