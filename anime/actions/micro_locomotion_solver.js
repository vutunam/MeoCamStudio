// ADAPTIVE MICRO-LOCOMOTION SOLVER (Phase 5.2)
// Tự động tính bước tiếp cận tối thiểu, tránh vật cản (quầy/bàn/tường), giữ ground contact
// và đánh giá chuyển động bước chân hoàn toàn deterministic theo absoluteTime.
(function (root) {
  const NS = root.ActionEngine || (root.ActionEngine = {});

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function smoothstep(u) { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); }

  // Chuẩn hóa góc về khoảng (-π, π]
  function normalizeAngle(a) {
    let x = Number(a) || 0;
    while (x > Math.PI) x -= 2 * Math.PI;
    while (x <= -Math.PI) x += 2 * Math.PI;
    return x;
  }

  // Tính hiệu góc theo cung ngắn nhất trong (-π, π] (không quay vòng qua phía sau ở biên -π/+π)
  function wrapAngleDiff(fromYaw, targetYaw) {
    let d = (Number(targetYaw) || 0) - (Number(fromYaw) || 0);
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d <= -Math.PI) d += 2 * Math.PI;
    return d;
  }

  // Nội suy góc theo cung ngắn nhất và chuẩn hóa kết quả về (-π, π]
  function lerpAngleShortest(fromYaw, targetYaw, u) {
    const k = clamp(Number(u) || 0, 0, 1);
    const diff = wrapAngleDiff(fromYaw, targetYaw);
    return normalizeAngle((Number(fromYaw) || 0) + diff * k);
  }

  function pointHitsObstacle(x, z, obstacles, actorRadius = 0.22) {
    if (!Array.isArray(obstacles)) return false;
    for (const ob of obstacles) {
      if (!ob) continue;
      if (x >= ob.minX - actorRadius && x <= ob.maxX + actorRadius &&
          z >= ob.minZ - actorRadius && z <= ob.maxZ + actorRadius) {
        return true;
      }
    }
    return false;
  }

  // Trích xuất AABB vật cản tĩnh từ danh sách props (quầy hàng, bàn, tủ)
  function buildStaticObstacles(propsMap, excludeIds = []) {
    const excl = new Set(excludeIds);
    const list = [];
    for (const [id, p] of propsMap.entries()) {
      if (excl.has(id)) continue;
      if (!['food_cart', 'table', 'counter', 'wall', 'furniture'].includes(p.type)) continue;
      const pos = (p.transform && p.transform.position) || { x: 0, y: 0, z: 0 };
      const halfW = p.type === 'food_cart' ? 0.62 : 0.36;
      const halfD = p.type === 'food_cart' ? 0.24 : 0.28;
      list.push({
        id,
        minX: pos.x - halfW,
        maxX: pos.x + halfW,
        minZ: pos.z - halfD,
        maxZ: pos.z + halfD
      });
    }
    return list;
  }

  // Tính vị trí đứng tối thiểu cần thiết để tay chạm tới targetWorldPos mà không xuyên vật cản
  function computeMicroLocomotion(actorTransform, targetWorldPos, opts = {}) {
    const hand = opts.hand || 'right';
    const scale = Number(opts.scale) || 1.0;
    const obstacles = opts.obstacles || [];
    const otherActors = opts.otherActors || [];
    const contactThreshold = opts.contactThreshold ?? 0.03;
    const actorRadius = opts.actorRadius ?? 0.14;

    const basePos = (actorTransform && actorTransform.position) || { x: 0, y: 0, z: 0 };
    const baseYaw = (actorTransform && actorTransform.rotation && actorTransform.rotation.y) || Math.PI;

    // 1. Kiểm tra tầm với hiện tại trước khi tạo bước
    const beforeIK = NS.solveHandIK(actorTransform, targetWorldPos, { hand, scale });
    const beforeErr = Number(NS.vecDist(beforeIK.clampedTarget, targetWorldPos).toFixed(4));
    if (beforeIK.reachable && beforeErr <= contactThreshold) {
      return {
        needed: false,
        blocked: false,
        fromPos: { ...basePos },
        targetPos: { ...basePos },
        fromYaw: baseYaw,
        targetYaw: baseYaw,
        stepDistance: 0,
        ikErrorBefore: beforeErr,
        ikErrorAfter: beforeErr,
        code: 'ALREADY_REACHABLE'
      };
    }

    // 2. Tính hướng đứng & độ lệch vai của tay tương tác
    const side = hand === 'left' ? -1 : 1;
    const desiredYaw = opts.preserveYaw ? baseYaw : Math.atan2(targetWorldPos.x - basePos.x, targetWorldPos.z - basePos.z);
    // Giữ hướng mặt hợp lý: nếu target rất gần trục Z trước mặt, giữ yaw tự nhiên
    const evalYaw = Math.abs(targetWorldPos.z - basePos.z) > 0.08 ? desiredYaw : baseYaw;
    const cy = Math.cos(evalYaw), sy = Math.sin(evalYaw);

    // Khoảng cách ngang tối đa an toàn từ vai đến target
    const shoulderY = basePos.y + 1.155 * scale;
    const dy = targetWorldPos.y - shoulderY;
    const maxArmR = 0.475 * scale * 0.92; // biên an toàn dưới safeR (0.96)
    const maxHorizR = Math.sqrt(Math.max(0.04, maxArmR * maxArmR - dy * dy));

    // Vị trí vai lý tưởng gần target nhất trên mặt phẳng XZ
    const shOffsetX = 0.205 * side * scale * cy;
    const shOffsetZ = -0.205 * side * scale * sy;
    const idealBaseX = targetWorldPos.x - shOffsetX;
    const idealBaseZ = targetWorldPos.z - shOffsetZ;

    const dx = idealBaseX - basePos.x;
    const dz = idealBaseZ - basePos.z;
    const distXZ = Math.hypot(dx, dz) || 1e-6;
    const neededMove = Math.max(0, distXZ - maxHorizR * 0.85);

    // Tạo danh sách ứng viên vị trí đứng theo thứ tự ưu tiên dịch chuyển nhỏ nhất
    const ux = dx / distXZ, uz = dz / distXZ;
    const candidates = [];

    // Ứng viên 1: bước tối thiểu dọc theo vector tiến tới mục tiêu
    candidates.push({ x: basePos.x + ux * neededMove, y: basePos.y, z: basePos.z + uz * neededMove });
    // Ứng viên 2: bước thêm một chút (gần tâm vùng với hơn)
    candidates.push({ x: basePos.x + ux * Math.min(distXZ, neededMove + 0.08), y: basePos.y, z: basePos.z + uz * Math.min(distXZ, neededMove + 0.08) });
    // Ứng viên 3: chỉ trượt ngang X giữ nguyên Z (rất tự nhiên khi Bo di chuyển dọc sau quầy!)
    candidates.push({ x: idealBaseX, y: basePos.y, z: basePos.z });
    // Ứng viên 4: trượt ngang X + tiến nhẹ Z phía ngoài biên vật cản
    for (const zOff of [-0.04, -0.08, -0.14, 0.02, 0.08, 0.14]) {
      candidates.push({ x: idealBaseX, y: basePos.y, z: basePos.z + zOff });
    }
    // Ứng viên 5: quét vòng tròn quanh target ở bán kính an toàn (0.28..maxHorizR)
    for (let deg = 0; deg < 360; deg += 30) {
      const a = (deg * Math.PI) / 180;
      const r = Math.min(maxHorizR * 0.82, 0.34);
      candidates.push({ x: idealBaseX + Math.cos(a) * r, y: basePos.y, z: idealBaseZ + Math.sin(a) * r });
    }

    let best = null;
    for (const cand of candidates) {
      if (pointHitsObstacle(cand.x, cand.z, obstacles, actorRadius)) continue;
      // Kiểm tra không chồng lên vị trí đứng của nhân vật khác
      let overlapsOther = false;
      for (const oa of otherActors) {
        if (Math.hypot(cand.x - oa.x, cand.z - oa.z) < 0.42) { overlapsOther = true; break; }
      }
      if (overlapsOther) continue;

      const candTr = {
        position: cand,
        rotation: { x: 0, y: evalYaw, z: 0 },
        scale: actorTransform.scale || { x: 1, y: 1, z: 1 }
      };
      const testIK = NS.solveHandIK(candTr, targetWorldPos, { hand, scale });
      const err = Number(NS.vecDist(testIK.clampedTarget, targetWorldPos).toFixed(4));
      if (testIK.reachable && err <= contactThreshold) {
        const moveDist = Math.hypot(cand.x - basePos.x, cand.z - basePos.z);
        if (!best || moveDist < best.stepDistance) {
          best = {
            targetPos: { x: Number(cand.x.toFixed(4)), y: Number(cand.y.toFixed(4)), z: Number(cand.z.toFixed(4)) },
            targetYaw: Number(evalYaw.toFixed(4)),
            stepDistance: Number(moveDist.toFixed(4)),
            ikErrorAfter: err
          };
        }
      }
    }

    if (!best) {
      return {
        needed: true,
        blocked: true,
        fromPos: { ...basePos },
        targetPos: { ...basePos },
        fromYaw: baseYaw,
        targetYaw: baseYaw,
        stepDistance: 0,
        ikErrorBefore: beforeErr,
        ikErrorAfter: beforeErr,
        code: 'BLOCKED_APPROACH',
        diagnostic: {
          severity: 'WARNING',
          code: 'BLOCKED_APPROACH',
          message: `Cannot find unobstructed micro-locomotion position to reach (${targetWorldPos.x.toFixed(2)}, ${targetWorldPos.y.toFixed(2)}, ${targetWorldPos.z.toFixed(2)}).`
        }
      };
    }

    return {
      needed: true,
      blocked: false,
      fromPos: { ...basePos },
      targetPos: best.targetPos,
      fromYaw: baseYaw,
      targetYaw: best.targetYaw,
      stepDistance: best.stepDistance,
      ikErrorBefore: beforeErr,
      ikErrorAfter: best.ikErrorAfter,
      code: 'MICRO_LOCOMOTION_PLANNED'
    };
  }

  // Đánh giá chuyển động bước chân deterministic theo progress [0..1]
  // 5 pha: anticipation (0..0.18) -> weight shift & foot lift (0.18..0.72) -> foot plant (0.72..0.88) -> follow-through (0.88..1.0)
  function evaluateMicroStepPose(plan, progress, opts = {}) {
    const u = clamp(progress, 0, 1);
    const groundY = Number(opts.groundY) || 0;
    const from = plan.fromPos, to = plan.targetPos;

    let phase = 'settled';
    let moveU = 1;
    let hipDrop = 0;
    let weightShiftX = 0;
    let footLiftL = 0;
    let footLiftR = 0;
    let footStrideL = 0;
    let footStrideR = 0;

    if (u < 0.18) {
      phase = 'anticipation';
      const k = smoothstep(u / 0.18);
      moveU = k * 0.05;
      hipDrop = -0.018 * k;
      weightShiftX = -0.025 * k;
    } else if (u < 0.72) {
      phase = 'foot_lift';
      const k = (u - 0.18) / 0.54;
      const sk = smoothstep(k);
      moveU = 0.05 + sk * 0.85;
      const arc = Math.sin(k * Math.PI);
      hipDrop = -0.018 * (1 - arc) + 0.010 * arc;
      weightShiftX = lerp(-0.025, 0.025, sk);
      // Chân phải nhấc bước trước, chân trái trụ chắc chắn trên mặt đất (groundY)
      footLiftR = arc * 0.075;
      footStrideR = (sk - 0.5) * Math.min(0.22, plan.stepDistance * 0.9);
      footStrideL = -(sk - 0.5) * Math.min(0.10, plan.stepDistance * 0.4);
    } else if (u < 0.88) {
      phase = 'foot_plant';
      const k = smoothstep((u - 0.72) / 0.16);
      moveU = 0.90 + k * 0.10;
      hipDrop = -0.012 * Math.sin(k * Math.PI);
      weightShiftX = lerp(0.025, 0, k);
      footLiftL = Math.sin(k * Math.PI) * 0.032; // chân sau thu về đóng thế
    } else {
      phase = 'follow_through';
      const k = smoothstep((u - 0.88) / 0.12);
      moveU = 1.0;
      hipDrop = -0.005 * (1 - k);
    }

    const pos = {
      x: Number(lerp(from.x, to.x, moveU).toFixed(4)),
      y: groundY,
      z: Number(lerp(from.z, to.z, moveU).toFixed(4))
    };
    const yaw = Number(lerpAngleShortest(plan.fromYaw, plan.targetYaw, smoothstep(clamp(u / 0.8, 0, 1))).toFixed(4));

    // Kẹp cả 2 bàn chân >= groundY để không bao giờ xuyên mặt đất
    const leftFootY = Math.max(groundY, groundY + footLiftL);
    const rightFootY = Math.max(groundY, groundY + footLiftR);
    const footGroundError = Number(Math.max(0, groundY - Math.min(leftFootY, rightFootY)).toFixed(4));

    return {
      phase,
      progress: Number(u.toFixed(4)),
      position: pos,
      yaw,
      hipY: Number((0.668 + hipDrop).toFixed(4)),
      weightShiftX: Number(weightShiftX.toFixed(4)),
      footLiftL: Number(footLiftL.toFixed(4)),
      footLiftR: Number(footLiftR.toFixed(4)),
      botT: [-0.095, Number((0.09 + footLiftL).toFixed(4)), Number(footStrideL.toFixed(4)), 0],
      botP: [0.095, Number((0.09 + footLiftR).toFixed(4)), Number(footStrideR.toFixed(4)), 0],
      footGroundError
    };
  }

  NS.normalizeAngle = normalizeAngle;
  NS.wrapAngleDiff = wrapAngleDiff;
  NS.lerpAngleShortest = lerpAngleShortest;
  NS.buildStaticObstacles = buildStaticObstacles;
  NS.computeMicroLocomotion = computeMicroLocomotion;
  NS.evaluateMicroStepPose = evaluateMicroStepPose;
})(typeof window !== 'undefined' ? window : globalThis);
