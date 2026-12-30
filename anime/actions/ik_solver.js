// IK INTERACTION SOLVER & ANCHOR RESOLVER (Phase 5)
// Tận dụng kiemTraTamVoi() của Nguoi3D + CharacterFactory/AnimalFactory/ProceduralAssetFactory anchors.
(function (root) {
  const NS = root.ActionEngine || (root.ActionEngine = {});

  function vecDist(a, b) {
    return Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0), (a.z || 0) - (b.z || 0));
  }

  function lerpPt(a, b, u) {
    const k = Math.max(0, Math.min(1, u));
    return {
      x: a.x + (b.x - a.x) * k,
      y: a.y + (b.y - a.y) * k,
      z: a.z + (b.z - a.z) * k
    };
  }

  // Tính vị trí vai world-space của nhân vật (khớp với công thức dang() trong nguoi3d.js)
  function getShoulderWorldPos(actorTransform, hand = 'right', scale = 1.0) {
    const pos = (actorTransform && actorTransform.position) || { x: 0, y: 0, z: 0 };
    const yaw = (actorTransform && actorTransform.rotation && actorTransform.rotation.y) || 0;
    const sc = Number(scale) || 1.0;
    const side = hand === 'left' ? -1 : 1;
    // Trong dang(): hip.y ≈ 0.70, vai ở [0.205 * side, 0.455, 0] từ hông => y ≈ 1.155 * sc
    const lx = 0.205 * side * sc;
    const ly = 1.155 * sc;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    return {
      x: pos.x + lx * cy,
      y: pos.y + ly,
      z: pos.z - lx * sy
    };
  }

  // Tính vị trí bàn tay nghỉ world-space của nhân vật
  function getRestHandWorldPos(actorTransform, hand = 'right', scale = 1.0) {
    const pos = (actorTransform && actorTransform.position) || { x: 0, y: 0, z: 0 };
    const yaw = (actorTransform && actorTransform.rotation && actorTransform.rotation.y) || 0;
    const sc = Number(scale) || 1.0;
    const side = hand === 'left' ? -1 : 1;
    const lx = 0.24 * side * sc;
    const ly = 0.88 * sc;
    const lz = 0.26 * sc;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    return {
      x: pos.x + lx * cy + lz * sy,
      y: pos.y + ly,
      z: pos.z - lx * sy + lz * cy
    };
  }

  // Giải world position của anchor trên một prop/character/animal
  function resolveAnchorWorldPos(entity, anchorId) {
    if (!entity) return null;
    if (Array.isArray(entity.anchors) && anchorId) {
      const found = entity.anchors.find(a => a.anchor_id === anchorId || a.id === anchorId);
      if (found && found.world_transform && found.world_transform.position) {
        return { ...found.world_transform.position };
      }
      if (found && found.local_transform && found.local_transform.position && entity.transform) {
        const SE = root.StageEngine;
        if (SE && SE.composeTransform) {
          return { ...SE.composeTransform(entity.transform, found.local_transform).position };
        }
      }
    }
    // Fallback theo transform gốc + offset hợp lý theo loại anchor
    const base = (entity.transform && entity.transform.position) || entity.position || { x: 0, y: 0, z: 0 };
    if (anchorId === 'counter_top' || anchorId === 'placement_surface' || anchorId === 'table_top') {
      const h = (entity.dimensions && entity.dimensions.height) || 0.88;
      return { x: base.x, y: base.y + h, z: base.z };
    }
    if (anchorId === 'glass_grip' || anchorId === 'hand_grip') {
      // Khi vật thể đang ở trạng thái held, transform.position đã căn đúng theo tâm grip của bàn tay
      if (entity.state === 'held') return { x: base.x, y: base.y, z: base.z };
      return { x: base.x, y: base.y + 0.06, z: base.z };
    }
    if (anchorId === 'seat_center' || anchorId === 'sitting_point') {
      return { x: base.x, y: base.y + 0.44, z: base.z };
    }
    return { x: base.x, y: base.y, z: base.z };
  }

  // Giải 2-bone IK reachability & clamp an toàn (tận dụng kiemTraTamVoi của Nguoi3D)
  function solveHandIK(actorTransform, targetWorldPos, opts = {}) {
    const hand = opts.hand || 'right';
    const scale = Number(opts.scale) || 1.0;
    const shoulder = getShoulderWorldPos(actorTransform, hand, scale);
    const upperLen = 0.25 * scale;
    const lowerLen = 0.225 * scale;
    const checkFn = typeof root.kiemTraTamVoi === 'function' ? root.kiemTraTamVoi : null;

    let reachable, dist, maxReach, clamped;
    if (checkFn) {
      const res = checkFn([shoulder.x, shoulder.y, shoulder.z], [targetWorldPos.x, targetWorldPos.y, targetWorldPos.z], upperLen, lowerLen);
      reachable = res.reachable;
      dist = res.dist;
      maxReach = res.maxReach;
      clamped = { x: res.clampedTarget[0], y: res.clampedTarget[1], z: res.clampedTarget[2] };
    } else {
      dist = vecDist(shoulder, targetWorldPos);
      maxReach = upperLen + lowerLen;
      const safeR = maxReach * 0.96;
      reachable = dist <= safeR;
      if (reachable) {
        clamped = { ...targetWorldPos };
      } else {
        const k = safeR / Math.max(1e-6, dist);
        clamped = {
          x: shoulder.x + (targetWorldPos.x - shoulder.x) * k,
          y: shoulder.y + (targetWorldPos.y - shoulder.y) * k,
          z: shoulder.z + (targetWorldPos.z - shoulder.z) * k
        };
      }
    }

    // Nếu không với tới, tính vị trí đề xuất nhân vật bước tới gần target
    let suggestedStepPos = null;
    if (!reachable && actorTransform && actorTransform.position) {
      const dx = targetWorldPos.x - actorTransform.position.x;
      const dz = targetWorldPos.z - actorTransform.position.z;
      const horiz = Math.hypot(dx, dz) || 1e-6;
      const idealDist = Math.max(0.28, maxReach * 0.72);
      const moveD = Math.max(0, horiz - idealDist);
      suggestedStepPos = {
        x: Number((actorTransform.position.x + (dx / horiz) * moveD).toFixed(4)),
        y: actorTransform.position.y,
        z: Number((actorTransform.position.z + (dz / horiz) * moveD).toFixed(4))
      };
    }

    const side = hand === 'left' ? -1 : 1;
    // Format chuẩn ikT/ikP cho dang(p) trong nguoi3d.js (phần tử thứ 7 = 1 => world space)
    const dangIK = [
      Number(clamped.x.toFixed(4)),
      Number(clamped.y.toFixed(4)),
      Number(clamped.z.toFixed(4)),
      side * 0.85, -0.55, -0.15, 1
    ];

    return {
      hand,
      reachable,
      dist: Number(dist.toFixed(4)),
      maxReach: Number(maxReach.toFixed(4)),
      shoulder,
      target: { ...targetWorldPos },
      clampedTarget: clamped,
      dangIK,
      suggestedStepPos,
      diagnostic: reachable ? null : {
        code: 'UNREACHABLE_TARGET',
        severity: 'WARNING',
        hand,
        dist: Number(dist.toFixed(3)),
        maxReach: Number(maxReach.toFixed(3)),
        message: `Target (${targetWorldPos.x.toFixed(2)}, ${targetWorldPos.y.toFixed(2)}, ${targetWorldPos.z.toFixed(2)}) exceeds ${hand} arm reach (${dist.toFixed(2)}m > ${maxReach.toFixed(2)}m).`
      }
    };
  }

  // Tính điểm trao nhận đồng bộ giữa giver và receiver (tránh xuyên người & nằm trong tầm với)
  function solveHandoverPoint(giverTransform, receiverTransform, opts = {}) {
    const gPos = (giverTransform && giverTransform.position) || { x: 0, y: 0, z: 0 };
    const rPos = (receiverTransform && receiverTransform.position) || { x: 0.8, y: 0, z: 0 };
    const actorDist = Math.hypot(rPos.x - gPos.x, rPos.z - gPos.z);
    const minSep = 0.42; // chống xuyên người
    const maxHandoverDist = 1.65;
    const mid = {
      x: (gPos.x + rPos.x) * 0.5,
      y: opts.handoverHeight ?? 1.06,
      z: (gPos.z + rPos.z) * 0.5
    };
    const collisionWarning = actorDist < minSep;
    const tooFarWarning = actorDist > maxHandoverDist;
    return {
      point: mid,
      actorDist: Number(actorDist.toFixed(3)),
      collisionWarning,
      tooFarWarning,
      valid: !collisionWarning && !tooFarWarning
    };
  }

  // Đo sai số khoảng cách world-space giữa bàn tay đã giải IK và interaction anchor của đạo cụ tại thời điểm contact
  function measureIKContactError(ikResult, objectState, anchorId = 'hand_grip', threshold = 0.08) {
    if (!ikResult || !ikResult.clampedTarget || !objectState) {
      return { valid: false, errorDist: Infinity, threshold, code: 'MISSING_CONTACT_DATA' };
    }
    const anchorPos = resolveAnchorWorldPos(objectState, anchorId);
    const errorDist = Number(vecDist(ikResult.clampedTarget, anchorPos).toFixed(4));
    const valid = ikResult.reachable && errorDist <= threshold;
    return {
      valid,
      reachable: ikResult.reachable,
      errorDist,
      threshold,
      handPos: { ...ikResult.clampedTarget },
      anchorPos,
      code: valid ? 'CONTACT_OK' : (!ikResult.reachable ? 'UNREACHABLE_TARGET' : 'CONTACT_MISMATCH')
    };
  }

  NS.vecDist = vecDist;
  NS.lerpPt = lerpPt;
  NS.getShoulderWorldPos = getShoulderWorldPos;
  NS.getRestHandWorldPos = getRestHandWorldPos;
  NS.resolveAnchorWorldPos = resolveAnchorWorldPos;
  NS.solveHandIK = solveHandIK;
  NS.solveHandoverPoint = solveHandoverPoint;
  NS.measureIKContactError = measureIKContactError;
})(typeof window !== 'undefined' ? window : globalThis);
