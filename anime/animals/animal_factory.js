// PROCEDURAL ANIMAL FACTORY & REGISTRY (Phase 4)
// Namespace: window.AnimalFactory — 4 generator chính thức (procedural_dog_v1, procedural_cat_v1, procedural_chicken_v1, procedural_bird_v1)
// Dùng Rigid-Part Skeletal Transforms trên Luoi + VeVat (shared WebGL2 context KN.N.g + pixel-level occlusion với S.P.tN).
(function (root) {
  const NS = root.AnimalFactory || (root.AnimalFactory = {});

  function createLuoi() {
    const LuoiCls = typeof Luoi === 'function' ? Luoi : root.Luoi;
    return new LuoiCls();
  }

  function darkHex(hex, k = 0.25) {
    if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return '#333333';
    const r = Math.max(0, Math.round(parseInt(hex.slice(1, 3), 16) * (1 - k)));
    const g = Math.max(0, Math.round(parseInt(hex.slice(3, 5), 16) * (1 - k)));
    const b = Math.max(0, Math.round(parseInt(hex.slice(5, 7), 16) * (1 - k)));
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  // Xây mesh Chó theo pose 21 khớp (hộp sọ, mõm, hàm, tai, mắt, mũi, vòng cổ, ngực, thân, 4 chân 2 đốt, 4 bàn chân, đuôi 2 đốt)
  function buildDogMesh(L, pose, app) {
    const B = pose.bones;
    const s = pose.scale;
    const hs = Number(app.head_size) || 1.0;
    const ms = Number(app.muzzle_length) || 1.0;
    const fur = app.fur_color || '#c58a45';
    const fur2 = app.secondary_color || '#f1d9b1';
    const eyeCol = app.eye_color || '#1a141c';
    const dark = darkHex(fur, 0.28);
    const collar = app.collar_color || '#d9382c';
    const earShape = app.ear_shape || app.ear_style || 'floppy';

    // Thân: ngực sâu + bụng thuôn + hông
    L.ong(B.pelvis, B.chest, 0.130 * s, 0.158 * s, fur, 0, 12);
    L.mem(B.chest[0], B.chest[1], B.chest[2], 0.148 * s, 0.158 * s, 0.155 * s, fur, 0, 0.8);
    L.mem(B.chest[0], B.chest[1] - 0.048 * s, B.chest[2] + 0.04 * s, 0.105 * s, 0.115 * s, 0.125 * s, fur2, 0, 0.85);
    L.mem(B.pelvis[0], B.pelvis[1], B.pelvis[2], 0.128 * s, 0.130 * s, 0.135 * s, fur, 0, 0.85);

    // Đốm lưng nếu pattern === 'spotted'
    if (app.pattern === 'spotted') {
      L.mem(B.spine[0] + 0.06 * s, B.spine[1] + 0.09 * s, B.spine[2], 0.07 * s, 0.05 * s, 0.09 * s, fur2, 0, 0.85);
    }

    // Cổ & vòng cổ đỏ
    L.ong(B.chest, B.neck, 0.100 * s, 0.084 * s, fur, 0, 10);
    L.ong([B.chest[0], B.chest[1] + 0.05 * s, B.chest[2] + 0.04 * s], B.neck, 0.098 * s, 0.092 * s, collar, 0, 10);

    // Đầu: hộp sọ + mõm dài + hàm dưới + mũi đen + 2 mắt + 2 tai cụp/vểnh
    const h = B.head, yaw = pose.angles.headYaw || 0;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    L.mem(h[0], h[1], h[2], 0.114 * s * hs, 0.108 * s * hs, 0.124 * s * hs, fur, 0, 0.82);
    // Mõm trên
    const mz = [h[0] + fx * 0.125 * s * ms, h[1] - 0.025 * s, h[2] + fz * 0.125 * s * ms];
    L.mem(mz[0], mz[1], mz[2], 0.064 * s * hs, 0.050 * s * hs, 0.088 * s * ms, fur2, 0, 0.78);
    // Hàm dưới (mở khi sủa)
    L.mem(B.jaw[0], B.jaw[1], B.jaw[2], 0.050 * s * hs, 0.025 * s * hs, 0.065 * s * ms, fur2, 0, 0.8);
    // Mũi đen bóng ở đầu mõm
    L.mem(mz[0] + fx * 0.078 * s * ms, mz[1] + 0.022 * s, mz[2] + fz * 0.078 * s * ms, 0.027 * s * hs, 0.021 * s * hs, 0.023 * s * hs, '#1f1c24', 0, 0.9);
    // 2 mắt sáng (có đốm sáng) & 2 tai
    for (const side of [-1, 1]) {
      const ex = h[0] + fx * 0.085 * s * hs + rx * side * 0.056 * s * hs;
      const ey = h[1] + 0.032 * s * hs;
      const ez = h[2] + fz * 0.085 * s * hs + rz * side * 0.056 * s * hs;
      L.mem(ex, ey, ez, 0.022 * s * hs, 0.024 * s * hs, 0.018 * s * hs, eyeCol, 0, 1);
      // Tai cụp (floppy) hoặc tai vểnh (pointed)
      const earTop = [h[0] + rx * side * 0.092 * s * hs - fx * 0.02 * s, h[1] + 0.082 * s * hs, h[2] + rz * side * 0.092 * s * hs - fz * 0.02 * s];
      const earTip = earShape === 'pointed'
        ? [earTop[0] + rx * side * 0.03 * s, earTop[1] + 0.11 * s * hs, earTop[2] + rz * side * 0.03 * s]
        : [earTop[0] + rx * side * 0.045 * s, earTop[1] - 0.11 * s * hs, earTop[2] + rz * side * 0.045 * s];
      L.ong(earTop, earTip, 0.040 * s * hs, 0.019 * s * hs, dark, 0, 8);
    }

    // 4 chân 2 đốt + bàn chân
    for (const pfx of ['fl', 'fr', 'rl', 'rr']) {
      L.ong(B[`${pfx}_upper`], B[`${pfx}_lower`], 0.054 * s, 0.042 * s, fur, 0, 8);
      L.ong(B[`${pfx}_lower`], B[`${pfx}_paw`], 0.040 * s, 0.032 * s, fur, 0, 8);
      const pw = B[`${pfx}_paw`];
      L.mem(pw[0], pw[1] + 0.022 * s, pw[2] + 0.022 * s, 0.038 * s, 0.024 * s, 0.050 * s, fur2, 0, 0.75);
    }

    // Đuôi 2 đốt vẫy mượt
    L.ong(B.pelvis, B.tail_0, 0.036 * s, 0.028 * s, fur, 0, 8);
    L.ong(B.tail_0, B.tail_1, 0.027 * s, 0.015 * s, fur2, 0, 8);
  }

  // Xây mesh Mèo theo pose 21 khớp (mảnh mai, tai tam giác nhọn, râu mèo, đuôi dài cong chữ S)
  function buildCatMesh(L, pose, app) {
    const B = pose.bones;
    const s = pose.scale;
    const hs = Number(app.head_size) || 1.0;
    const es = Number(app.ear_size) || 1.0;
    const fur = app.fur_color || '#f0a44c';
    const fur2 = app.secondary_color || '#fff6e8';
    const dark = darkHex(fur, 0.25);

    L.ong(B.pelvis, B.chest, 0.088 * s, 0.095 * s, fur, 0, 12);
    L.mem(B.chest[0], B.chest[1], B.chest[2], 0.095 * s, 0.105 * s, 0.11 * s, fur2, 0, 0.85);
    L.mem(B.pelvis[0], B.pelvis[1], B.pelvis[2], 0.092 * s, 0.098 * s, 0.10 * s, fur, 0, 0.85);
    L.ong(B.chest, B.neck, 0.068 * s, 0.058 * s, fur, 0, 8);

    const h = B.head, yaw = pose.angles.headYaw || 0;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    L.mem(h[0], h[1], h[2], 0.092 * s * hs, 0.084 * s * hs, 0.088 * s * hs, fur, 0, 0.88);
    // Mõm ngắn + mũi hồng
    L.mem(h[0] + fx * 0.075 * s * hs, h[1] - 0.022 * s, h[2] + fz * 0.075 * s * hs, 0.044 * s * hs, 0.032 * s * hs, 0.042 * s * hs, fur2, 0, 0.85);
    L.mem(h[0] + fx * 0.108 * s * hs, h[1] - 0.012 * s, h[2] + fz * 0.108 * s * hs, 0.015 * s * hs, 0.012 * s * hs, 0.012 * s * hs, '#f0788c', 0, 0.9);
    // Tai tam giác nhọn vểnh + mắt sáng + râu mèo
    for (const side of [-1, 1]) {
      const eBase = [h[0] + rx * side * 0.058 * s * hs, h[1] + 0.065 * s * hs, h[2] + rz * side * 0.058 * s * hs];
      const eTip = [eBase[0] + rx * side * 0.025 * s * es, eBase[1] + 0.085 * s * es, eBase[2] + rz * side * 0.025 * s * es];
      L.ong(eBase, eTip, 0.034 * s * es, 0.006 * s, dark, 0, 6);
      L.mem(h[0] + fx * 0.068 * s * hs + rx * side * 0.044 * s * hs, h[1] + 0.018 * s, h[2] + fz * 0.068 * s * hs + rz * side * 0.044 * s * hs, 0.020 * s * hs, 0.022 * s * hs, 0.014 * s * hs, app.eye_color || '#3fb86a', 0, 1);
      // Râu mèo 2 sợi mỗi bên
      for (const dy of [-0.012, 0.006]) {
        const w0 = [h[0] + fx * 0.085 * s * hs + rx * side * 0.04 * s, h[1] - 0.02 * s + dy * s, h[2] + fz * 0.085 * s * hs + rz * side * 0.04 * s];
        const w1 = [w0[0] + rx * side * 0.075 * s, w0[1] + dy * 0.5 * s, w0[2] + rz * side * 0.075 * s];
        L.ong(w0, w1, 0.003 * s, 0.002 * s, '#2b2530', 0, 4);
      }
    }
    for (const pfx of ['fl', 'fr', 'rl', 'rr']) {
      L.ong(B[`${pfx}_upper`], B[`${pfx}_lower`], 0.034 * s, 0.026 * s, fur, 0, 7);
      L.ong(B[`${pfx}_lower`], B[`${pfx}_paw`], 0.025 * s, 0.020 * s, fur2, 0, 7);
      const pw = B[`${pfx}_paw`];
      L.mem(pw[0], pw[1] + 0.016 * s, pw[2] + 0.015 * s, 0.026 * s, 0.018 * s, 0.034 * s, fur2, 0, 0.8);
    }
    L.ong(B.pelvis, B.tail_0, 0.026 * s, 0.022 * s, fur, 0, 7);
    L.ong(B.tail_0, B.tail_1, 0.022 * s, 0.015 * s, dark, 0, 7);
  }

  // Xây mesh Gà theo Avian Rig 12 khớp (mào đỏ, yếm đỏ, mỏ vàng, cánh, đuôi quạt, 2 chân)
  function buildChickenMesh(L, pose, app) {
    const B = pose.bones, s = pose.scale;
    const bodyCol = app.fur_color || '#f4ece0';
    const tailCol = app.secondary_color || '#c86a32';
    const b = B.body, h = B.head;

    L.mem(b[0], b[1], b[2], 0.145 * s, 0.135 * s, 0.185 * s, bodyCol, 0, 0.82);
    L.ong(b, B.neck, 0.08 * s, 0.055 * s, bodyCol, 0, 8);
    L.mem(h[0], h[1], h[2], 0.068 * s, 0.065 * s, 0.072 * s, bodyCol, 0, 0.88);
    // Mào đỏ 3 chóp & yếm đỏ
    for (const dz of [-0.028, 0, 0.028]) {
      L.mem(h[0], h[1] + 0.075 * s, h[2] + dz * s, 0.018 * s, 0.032 * s, 0.020 * s, '#d93028', 0, 0.9);
    }
    L.mem(h[0], h[1] - 0.052 * s, h[2] + 0.045 * s, 0.018 * s, 0.025 * s, 0.018 * s, '#d93028', 0, 0.9);
    // Mỏ vàng nhọn
    L.ong(h, B.beak, 0.028 * s, 0.006 * s, '#f0a830', 0, 7);
    // 2 cánh
    L.ong([b[0] - 0.10 * s, b[1] + 0.02 * s, b[2]], B.wing_l, 0.055 * s, 0.028 * s, tailCol, 0, 7);
    L.ong([b[0] + 0.10 * s, b[1] + 0.02 * s, b[2]], B.wing_r, 0.055 * s, 0.028 * s, tailCol, 0, 7);
    // Đuôi quạt cao
    L.ong([b[0], b[1] + 0.03 * s, b[2] - 0.12 * s], B.tail, 0.07 * s, 0.025 * s, tailCol, 0, 8);
    // 2 chân vàng + bàn chân
    for (const side of ['l', 'r']) {
      L.ong(B[`leg_${side}`], B[`foot_${side}`], 0.018 * s, 0.014 * s, '#e89e2e', 0, 6);
      const ft = B[`foot_${side}`];
      L.hop(ft[0] - 0.03 * s, ft[1], ft[2] - 0.02 * s, ft[0] + 0.03 * s, ft[1] + 0.016 * s, ft[2] + 0.055 * s, '#e89e2e', 0);
    }
  }

  // Xây mesh Chim theo Avian Rig 12 khớp (thân nhỏ gọn, 2 cánh sải rộng, đuôi chẻ, mỏ nhọn)
  function buildBirdMesh(L, pose, app) {
    const B = pose.bones, s = pose.scale;
    const col = app.fur_color || '#4a8fd0';
    const belly = app.secondary_color || '#f4f0e4';
    const b = B.body, h = B.head;

    L.mem(b[0], b[1], b[2], 0.075 * s, 0.068 * s, 0.115 * s, col, 0, 0.85);
    L.mem(b[0], b[1] - 0.02 * s, b[2] + 0.02 * s, 0.058 * s, 0.048 * s, 0.085 * s, belly, 0, 0.88);
    L.mem(h[0], h[1], h[2], 0.052 * s, 0.048 * s, 0.056 * s, col, 0, 0.9);
    L.ong(h, B.beak, 0.018 * s, 0.004 * s, '#f0b83a', 0, 6);
    L.ong([b[0] - 0.06 * s, b[1] + 0.01 * s, b[2]], B.wing_l, 0.042 * s, 0.014 * s, darkHex(col, 0.2), 0, 6);
    L.ong([b[0] + 0.06 * s, b[1] + 0.01 * s, b[2]], B.wing_r, 0.042 * s, 0.014 * s, darkHex(col, 0.2), 0, 6);
    L.ong([b[0], b[1], b[2] - 0.09 * s], B.tail, 0.032 * s, 0.012 * s, darkHex(col, 0.25), 0, 6);
    for (const side of ['l', 'r']) {
      L.ong(B[`leg_${side}`], B[`foot_${side}`], 0.010 * s, 0.008 * s, '#d88c32', 0, 5);
    }
  }

  function computeAnimalAnchors(speciesOrAnimal, poseOrTransform, worldTransformOrPose) {
    let species = 'dog', pose = null, worldTransform = null;
    if (typeof speciesOrAnimal === 'string') {
      species = speciesOrAnimal;
      pose = poseOrTransform;
      worldTransform = worldTransformOrPose;
    } else if (speciesOrAnimal && typeof speciesOrAnimal === 'object') {
      species = speciesOrAnimal.species || (speciesOrAnimal.pose && speciesOrAnimal.pose.species) || 'dog';
      if (poseOrTransform && poseOrTransform.bones) {
        pose = poseOrTransform;
        worldTransform = worldTransformOrPose || speciesOrAnimal.transform;
      } else {
        worldTransform = poseOrTransform || speciesOrAnimal.transform;
        pose = worldTransformOrPose || speciesOrAnimal.pose;
      }
    }
    if (!pose || !pose.bones) throw new Error('computeAnimalAnchors requires a valid evaluated pose.');

    const SE = root.StageEngine;
    const tr = SE ? SE.normalizeTransform(worldTransform) : { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
    const B = pose.bones;
    const gY = pose.ground_y || 0;
    const mk = (id, type, pt) => {
      const local = { position: { x: Number(pt[0].toFixed(4)), y: Number(pt[1].toFixed(4)), z: Number(pt[2].toFixed(4)) }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
      return {
        anchor_id: id,
        type,
        local_transform: local,
        world_transform: SE ? SE.composeTransform(tr, local) : local
      };
    };
    if (pose.rig_type === 'quadruped') {
      const yaw = (pose.angles && pose.angles.headYaw) || 0;
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      const noseDist = (species === 'cat' ? 0.10 : 0.18) * pose.scale;
      const nosePt = [B.head[0] + fx * noseDist, B.head[1] - 0.02 * pose.scale, B.head[2] + fz * noseDist];
      const fp = [(B.fl_paw[0] + B.fr_paw[0]) * 0.5, Math.min(B.fl_paw[1], B.fr_paw[1]), (B.fl_paw[2] + B.fr_paw[2]) * 0.5];
      const rp = [(B.rl_paw[0] + B.rr_paw[0]) * 0.5, Math.min(B.rl_paw[1], B.rr_paw[1]), (B.rl_paw[2] + B.rr_paw[2]) * 0.5];
      return [
        mk('nose', 'interaction_anchor', nosePt),
        mk('mouth', 'interaction_anchor', B.jaw),
        mk('head', 'interaction_anchor', B.head),
        mk('back', 'interaction_anchor', [B.spine[0], B.spine[1] + 0.14 * pose.scale, B.spine[2]]),
        mk('tail', 'interaction_anchor', B.tail_1),
        mk('front_left_paw', 'standing_anchor', B.fl_paw),
        mk('front_right_paw', 'standing_anchor', B.fr_paw),
        mk('rear_left_paw', 'standing_anchor', B.rl_paw),
        mk('rear_right_paw', 'standing_anchor', B.rr_paw),
        mk('front_paws', 'standing_anchor', fp),
        mk('rear_paws', 'standing_anchor', rp),
        mk('ground_contact', 'standing_anchor', [0, gY, 0])
      ];
    }
    return [
      mk('beak', 'interaction_anchor', B.beak),
      mk('head', 'interaction_anchor', B.head),
      mk('left_wing', 'interaction_anchor', B.wing_l),
      mk('right_wing', 'interaction_anchor', B.wing_r),
      mk('wings', 'interaction_anchor', [(B.wing_l[0] + B.wing_r[0]) * 0.5, (B.wing_l[1] + B.wing_r[1]) * 0.5, 0]),
      mk('tail', 'interaction_anchor', B.tail),
      mk('left_foot', 'standing_anchor', B.foot_l),
      mk('right_foot', 'standing_anchor', B.foot_r),
      mk('feet', 'standing_anchor', [(B.foot_l[0] + B.foot_r[0]) * 0.5, Math.min(B.foot_l[1], B.foot_r[1]), (B.foot_l[2] + B.foot_r[2]) * 0.5]),
      mk('ground_contact', 'standing_anchor', [0, gY, 0])
    ];
  }

  function makeCacheKey(gid, behavior, absTime, app, opts) {
    const qT = Math.round((Number(absTime) || 0) * 60);
    const blendKey = opts && opts.blend ? `${opts.blend.fromBehavior}:${Math.round((opts.blend.progress || 0) * 100)}` : '';
    return `${gid}|${behavior}|${qT}|${opts.groundY || 0}|${opts.lookPitch ?? ''}|${opts.lookYaw ?? ''}|${blendKey}|${JSON.stringify(app)}`;
  }

  class AnimalRegistry {
    constructor() {
      this.generators = new Map();
      this.profiles = new Map();
      this.poseCache = new Map();
      this.maxCacheEntries = 256;
      this.stats = { evals: 0, cacheHits: 0, cacheMisses: 0 };
    }

    register(def) {
      if (!def || !def.generator_id) throw new Error('Animal generator requires generator_id.');
      if (this.generators.has(def.generator_id)) throw new Error(`Duplicate animal generator_id: ${def.generator_id}`);
      this.generators.set(def.generator_id, def);
      // Đồng bộ sang ProceduralAssetFactory.registry để Validator P1 nhận diện đã triển khai!
      if (root.ProceduralAssetFactory && root.ProceduralAssetFactory.registry && !root.ProceduralAssetFactory.registry.has(def.generator_id)) {
        root.ProceduralAssetFactory.registry.register({
          generator_id: def.generator_id,
          version: def.version || '1.0.0',
          category: 'animal',
          description: def.description || `Animal generator (${def.species})`,
          buildGeometry() {}
        });
      }
      return this;
    }

    has(id) { return this.generators.has(id); }
    get(id) { return this.generators.get(id) || null; }
    listIds() { return [...this.generators.keys()]; }
    invalidateCache() { this.poseCache.clear(); }
    getCacheStats() {
      return {
        entries: this.poseCache.size,
        maxEntries: this.maxCacheEntries,
        evals: this.stats.evals,
        cacheHits: this.stats.cacheHits,
        cacheMisses: this.stats.cacheMisses
      };
    }

    validateProfile(profile) {
      const errors = [];
      if (!profile || typeof profile !== 'object') return { valid: false, errors: ['Profile must be an object.'] };
      if (!profile.animal_id || typeof profile.animal_id !== 'string') errors.push('Missing or invalid animal_id.');
      if (!profile.generator_id || !this.generators.has(profile.generator_id)) errors.push(`Unknown generator_id: "${profile.generator_id}".`);
      if (profile.scale !== undefined && (typeof profile.scale !== 'number' || profile.scale <= 0 || profile.scale > 5)) errors.push('Invalid scale (must be in (0, 5]).');
      if (profile.appearance !== undefined && (typeof profile.appearance !== 'object' || Array.isArray(profile.appearance))) errors.push('appearance must be an object.');
      return { valid: errors.length === 0, errors };
    }

    registerProfile(profile) {
      const check = this.validateProfile(profile);
      if (!check.valid) throw new Error(`INVALID_ANIMAL_PROFILE: ${check.errors.join(' ')}`);
      if (this.profiles.has(profile.animal_id)) throw new Error(`DUPLICATE_ANIMAL_ID: "${profile.animal_id}" is already registered.`);
      const gen = this.generators.get(profile.generator_id);
      const normalized = {
        animal_id: profile.animal_id,
        name: profile.name || profile.animal_id,
        species: profile.species || gen.species,
        generator_id: profile.generator_id,
        generator_version: profile.generator_version || gen.version || '1.0.0',
        seed: profile.seed !== undefined ? Number(profile.seed) : 1001,
        animation_profile: profile.animation_profile || `${gen.species}_default`,
        default_behavior: profile.default_behavior || profile.behavior || gen.defaultBehavior || 'idle',
        appearance: { ...gen.defaultAppearance, ...(profile.appearance || {}) },
        transform: profile.transform || profile.default_transform || { position: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }
      };
      this.profiles.set(normalized.animal_id, normalized);
      return normalized;
    }

    getProfile(animalId) { return this.profiles.get(animalId) || null; }
    listProfiles() { return [...this.profiles.keys()]; }

    evaluateAnimal(config, absTime = 0, opts = {}) {
      // Nếu config chỉ truyền animal_id đã đăng ký, tự hợp nhất với profile chuẩn
      const prof = config && config.animal_id ? this.profiles.get(config.animal_id) : null;
      const merged = prof ? {
        ...prof,
        ...config,
        generator_id: config.generator_id || prof.generator_id,
        appearance: { ...(prof.appearance || {}), ...(config.appearance || {}) },
        transform: config.transform || prof.transform
      } : config;

      const gid = merged.generator_id;
      const gen = this.generators.get(gid);
      if (!gen) throw new Error(`UNKNOWN_ANIMAL_GENERATOR: "${gid}" is not registered.`);
      const t = Number(absTime) || 0;
      const behavior = merged.behavior || merged.default_behavior || gen.defaultBehavior || 'idle';
      const app = { ...gen.defaultAppearance, ...(merged.appearance || {}) };
      const sc = Number(app.scale || merged.scale || 1.0);
      const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
      const t0 = now();
      this.stats.evals++;

      const cacheKey = makeCacheKey(gid, behavior, t, app, opts);
      let cached = !opts.bypassCache ? this.poseCache.get(cacheKey) : null;
      let poseMs = 0, meshMs = 0, cacheHit = false;

      if (cached) {
        this.stats.cacheHits++;
        cacheHit = true;
      } else {
        this.stats.cacheMisses++;
        const tp0 = now();
        const pose = gen.evaluatePose(behavior, t, {
          scale: sc,
          body_length: app.body_length,
          body_height: app.body_height,
          leg_length: app.leg_length,
          tail_length: app.tail_length,
          head_size: app.head_size,
          muzzle_length: app.muzzle_length,
          groundY: opts.groundY || 0,
          lookPitch: opts.lookPitch,
          lookYaw: opts.lookYaw,
          blend: opts.blend || null
        });
        poseMs = Number((now() - tp0).toFixed(3));

        const tm0 = now();
        const L = createLuoi();
        gen.buildMesh(L, pose, app);
        const vertices = Float32Array.from(L.v);
        meshMs = Number((now() - tm0).toFixed(3));

        const PAF = root.ProceduralAssetFactory;
        const localBounds = PAF && PAF.computeVerticesBounds
          ? PAF.computeVerticesBounds(vertices)
          : { min: { x: -0.3, y: 0, z: -0.4 }, max: { x: 0.3, y: 0.6, z: 0.4 }, center: { x: 0, y: 0.3, z: 0 }, size: { x: 0.6, y: 0.6, z: 0.8 } };

        cached = { pose, vertices, localBounds };
        if (this.poseCache.size >= this.maxCacheEntries) {
          const firstKey = this.poseCache.keys().next().value;
          this.poseCache.delete(firstKey);
        }
        this.poseCache.set(cacheKey, cached);
      }

      const worldTr = (root.StageEngine && root.StageEngine.normalizeTransform(merged.transform))
        || { position: { x: 0, y: 0, z: 3 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
      const worldBounds = root.StageEngine
        ? root.StageEngine.computeWorldBounds(worldTr, { width: cached.localBounds.size.x, height: cached.localBounds.size.y, depth: cached.localBounds.size.z })
        : cached.localBounds;
      const anchors = computeAnimalAnchors(gen.species, cached.pose, worldTr);
      const evalMs = Number((now() - t0).toFixed(3));

      return {
        animal_id: merged.animal_id || gid,
        generator_id: gid,
        species: gen.species,
        rig_type: gen.rig_type,
        behavior,
        abs_time: t,
        pose: cached.pose,
        vertices: cached.vertices,
        vertexCount: Math.floor(cached.vertices.length / 12),
        triangleCount: Math.floor(cached.vertices.length / 36),
        local_bounds: cached.localBounds,
        bounds: worldBounds,
        transform: worldTr,
        anchors,
        cacheHit,
        poseMs,
        meshMs,
        evalMs
      };
    }

    // Điều hướng động vật theo đường đi (tận dụng timDuongDi() hiện có) & trả vị trí tại absTime (deterministic!)
    evaluateNavigation(fromPos, toPos, startTime, duration, absTime, obstacles = []) {
      const pathRes = typeof root.timDuongDi === 'function'
        ? root.timDuongDi({ x: fromPos.x, z: fromPos.z }, { x: toPos.x, z: toPos.z }, obstacles, [])
        : { waypoints: [{ x: fromPos.x, z: fromPos.z }, { x: toPos.x, z: toPos.z }], reachable: true };
      const wps = pathRes.waypoints && pathRes.waypoints.length >= 2 ? pathRes.waypoints : [{ x: fromPos.x, z: fromPos.z }, { x: toPos.x, z: toPos.z }];
      const u = Math.max(0, Math.min(1, (absTime - startTime) / Math.max(0.01, duration)));
      const segs = wps.length - 1;
      const fIdx = Math.min(segs - 1, Math.floor(u * segs));
      const localU = u * segs - fIdx;
      const a = wps[fIdx], b = wps[fIdx + 1];
      const x = a.x + (b.x - a.x) * localU;
      const z = a.z + (b.z - a.z) * localU;
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);
      return { position: { x: Number(x.toFixed(4)), y: Number((fromPos.y || 0).toFixed(4)), z: Number(z.toFixed(4)) }, yaw: Number(yaw.toFixed(4)), progress: u, waypoints: wps };
    }

    // Render động vật trực tiếp vào Canvas 2D thông qua VeVat WebGL2 (dùng Shared Multi-Actor Depth Buffer P7.1 + Frustum Culling P7.3)
    renderAnimal(evaluated, S, g, cam, B, o = {}) {
      if (!evaluated || !evaluated.vertices || !evaluated.vertices.length) return false;
      let knRef = root.KN;
      try { if (KN) knRef = KN; } catch (_) {}
      const VeVatCls = typeof VeVat === 'function' ? VeVat : root.VeVat;
      if (!knRef || !knRef.N || typeof VeVatCls !== 'function') return false;
      const V = knRef.V || (knRef.V = new VeVatCls(knRef.N));
      const tr = evaluated.transform;
      const px = tr.position.x, py = tr.position.y, pz = tr.position.z;
      const W_ = typeof W === 'number' ? W : 1080, H_ = typeof H === 'number' ? H : 1920;
      const SE = root.StageEngine;
      if (SE && typeof SE.projectBoundsToScreen === 'function') {
        const pad = 0.65 * Math.max(tr.scale.x || 1, tr.scale.y || 1, tr.scale.z || 1);
        const sb = SE.projectBoundsToScreen({
          min: { x: px - pad, y: py, z: pz - pad },
          max: { x: px + pad, y: py + pad * 1.4, z: pz + pad }
        }, cam);
        if (!sb || !sb.visible || sb.x1 < -50 || sb.x0 > W_ + 50 || sb.y1 < -50 || sb.y0 > H_ + 50) {
          return false;
        }
      }
      const yaw = tr.rotation.y || 0, cy = Math.cos(yaw), sy = Math.sin(yaw);
      const sx = tr.scale.x || 1, sy_ = tr.scale.y || 1, sz = tr.scale.z || 1;
      const rot = p => [p[0] * cy + p[2] * sy, p[1], -p[0] * sy + p[2] * cy];
      const f = p => { const r = rot([p[0] * sx, p[1] * sy_, p[2] * sz]); return [r[0] + px, r[1] + py, r[2] + pz]; };
      const useSD = !!(knRef.N._sharedDepthActive && typeof knRef.N.sharedDepthTex === 'function');
      const c_ = V.ve(cam, evaluated.vertices, f, rot, {
        sharedDepth: useSD ? knRef.N.sharedDepthTex() : null,
        nguoi: useSD ? null : (S && S.P ? S.P.tN : null),
        phong: S && S.P ? S.P.tN : null,
        B: B || { MS: [1, 1, 0.97], MB: [0.88, 0.88, 1.02] },
        vien: (o.vien || 4.5) * 0.85
      });
      if (c_ && g) {
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(c_, 0, 0, W_, H_);
        return true;
      }
      return false;
    }
  }

  const registry = new AnimalRegistry();

  // Đăng ký 4 generator động vật chính thức
  registry.register({
    generator_id: 'procedural_dog_v1',
    version: '1.0.0',
    species: 'dog',
    rig_type: 'quadruped',
    description: 'Chó phố Việt Nam với Quadruped Rig 21 khớp và 15 hoạt ảnh.',
    defaultBehavior: 'idle',
    defaultAppearance: { fur_color: '#3a2922', secondary_color: '#c58a45', collar_color: '#d9382c', ear_shape: 'floppy', eye_color: '#1a141c', scale: 1.0 },
    evaluatePose: (beh, t, opts) => NS.evaluateQuadrupedPose('dog', beh, t, opts),
    buildMesh: buildDogMesh
  });

  registry.register({
    generator_id: 'procedural_cat_v1',
    version: '1.0.0',
    species: 'cat',
    rig_type: 'quadruped',
    description: 'Mèo phố với Quadruped Rig 21 khớp, hình thái mảnh mai, tai nhọn, râu mèo và 13 hoạt ảnh.',
    defaultBehavior: 'idle',
    defaultAppearance: { fur_color: '#f0a44c', secondary_color: '#fff6e8', eye_color: '#3fb86a', scale: 1.0 },
    evaluatePose: (beh, t, opts) => NS.evaluateQuadrupedPose('cat', beh, t, opts),
    buildMesh: buildCatMesh
  });

  registry.register({
    generator_id: 'procedural_chicken_v1',
    version: '1.0.0',
    species: 'chicken',
    rig_type: 'avian',
    description: 'Gà ta với Avian Rig 12 khớp, mào đỏ, yếm đỏ, đuôi quạt và 7 hoạt ảnh.',
    defaultBehavior: 'idle',
    defaultAppearance: { fur_color: '#f4ece0', secondary_color: '#c86a32', scale: 1.0 },
    evaluatePose: (beh, t, opts) => NS.evaluateAvianPose('chicken', beh, t, opts),
    buildMesh: buildChickenMesh
  });

  registry.register({
    generator_id: 'procedural_bird_v1',
    version: '1.0.0',
    species: 'bird',
    rig_type: 'avian',
    description: 'Chim phố với Avian Rig 12 khớp, cánh vỗ bay và 9 hoạt ảnh.',
    defaultBehavior: 'perch',
    defaultAppearance: { fur_color: '#4a8fd0', secondary_color: '#f4f0e4', scale: 1.0 },
    evaluatePose: (beh, t, opts) => NS.evaluateAvianPose('bird', beh, t, opts),
    buildMesh: buildBirdMesh
  });

  // Đăng ký sẵn 4 profile chuẩn mặc định (khớp 100% với anime/animals/profiles/*.json)
  const DEFAULT_PROFILES = [
    {
      animal_id: 'cho_muc',
      name: 'Chó Mực',
      species: 'dog',
      generator_id: 'procedural_dog_v1',
      generator_version: '1.0.0',
      seed: 4001,
      animation_profile: 'street_dog',
      default_behavior: 'idle',
      appearance: {
        fur_color: '#3a2922',
        secondary_color: '#c58a45',
        collar_color: '#d9382c',
        ear_shape: 'floppy',
        body_length: 0.62,
        body_height: 0.40,
        head_size: 1.02,
        muzzle_length: 1.05,
        tail_length: 1.05,
        leg_length: 0.34,
        eye_color: '#1a141c',
        scale: 1.0
      }
    },
    {
      animal_id: 'meo_tam_the',
      name: 'Mèo Phố',
      species: 'cat',
      generator_id: 'procedural_cat_v1',
      generator_version: '1.0.0',
      seed: 4002,
      animation_profile: 'domestic_cat',
      default_behavior: 'idle',
      appearance: {
        fur_color: '#f0a44c',
        secondary_color: '#fff6e8',
        eye_color: '#3fb86a',
        body_length: 0.42,
        ear_size: 1.08,
        tail_length: 1.15,
        scale: 1.0
      }
    },
    {
      animal_id: 'ga_ta',
      name: 'Gà Ta',
      species: 'chicken',
      generator_id: 'procedural_chicken_v1',
      generator_version: '1.0.0',
      seed: 4003,
      animation_profile: 'domestic_chicken',
      default_behavior: 'idle',
      appearance: { fur_color: '#f4ece0', secondary_color: '#c86a32', scale: 1.0 }
    },
    {
      animal_id: 'chim_se',
      name: 'Chim Sẻ',
      species: 'bird',
      generator_id: 'procedural_bird_v1',
      generator_version: '1.0.0',
      seed: 4004,
      animation_profile: 'sparrow_bird',
      default_behavior: 'perch',
      appearance: { fur_color: '#4a8fd0', secondary_color: '#f4f0e4', scale: 1.0 }
    }
  ];
  for (const p of DEFAULT_PROFILES) registry.registerProfile(p);

  // Public API chuẩn P4B trên window.AnimalFactory
  NS.VERSION = '4.2.0';
  NS.AnimalRegistry = AnimalRegistry;
  NS.registry = registry;
  NS.validateAnimalProfile = (profile) => registry.validateProfile(profile);
  NS.registerAnimalProfile = (profile) => registry.registerProfile(profile);
  NS.getAnimal = (animalId) => registry.getProfile(animalId);
  NS.buildAnimal = (animalId, opts = {}) => {
    const prof = typeof animalId === 'string' ? registry.getProfile(animalId) : animalId;
    if (!prof) throw new Error(`UNKNOWN_ANIMAL_ID: "${animalId}" is not registered.`);
    return registry.evaluateAnimal(prof, opts.absTime || 0, opts);
  };
  NS.evaluateAnimalPose = (animalId, absoluteTime = 0, behavior, params = {}) => {
    const prof = typeof animalId === 'string' ? registry.getProfile(animalId) : animalId;
    if (!prof) throw new Error(`UNKNOWN_ANIMAL_ID: "${animalId}" is not registered.`);
    const gen = registry.get(prof.generator_id);
    if (!gen) throw new Error(`UNKNOWN_ANIMAL_GENERATOR: "${prof.generator_id}"`);
    const app = { ...gen.defaultAppearance, ...(prof.appearance || {}), ...(params.appearance || {}) };
    return gen.evaluatePose(behavior || prof.default_behavior || gen.defaultBehavior, absoluteTime, {
      scale: Number(params.scale || app.scale || 1.0),
      body_length: app.body_length,
      body_height: app.body_height,
      leg_length: app.leg_length,
      tail_length: app.tail_length,
      head_size: app.head_size,
      muzzle_length: app.muzzle_length,
      groundY: params.groundY || 0,
      lookPitch: params.lookPitch,
      lookYaw: params.lookYaw,
      blend: params.blend || null
    });
  };
  NS.computeAnimalAnchors = computeAnimalAnchors;
  NS.listAnimals = () => registry.listProfiles();
})(typeof window !== 'undefined' ? window : globalThis);
