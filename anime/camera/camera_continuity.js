// CINEMATIC CONTINUITY CONTROLLER — 180-DEGREE RULE, SCREEN DIRECTION & COLLISION GUARD (Phase 6)
(function (root) {
  const NS = root.CameraDirector || (root.CameraDirector = {});

  // Tính phía của camera so với trục tương tác (interaction axis) nối từ actorA -> actorB trên mặt phẳng XZ
  // Trả về +1 (phía trái trục) hoặc -1 (phía phải trục)
  function computeAxisSide(actorAPos, actorBPos, camPos) {
    if (!actorAPos || !actorBPos || !camPos) return 1;
    const ax = (actorBPos.x || 0) - (actorAPos.x || 0);
    const az = (actorBPos.z || 0) - (actorAPos.z || 0);
    const cx = (camPos.x || 0) - (actorAPos.x || 0);
    const cz = (camPos.z || 0) - (actorAPos.z || 0);
    const cross = ax * cz - az * cx;
    return cross >= 0 ? 1 : -1;
  }

  // Thực thi quy tắc 180 độ: nếu camera vượt trục hội thoại (sideSign đảo dấu mà không được phép),
  // tự động chiếu đối xứng vị trí camera về đúng phía trục đã thiết lập.
  function enforce180DegreeRule(cam, actorAPos, actorBPos, expectedSide = null, opts = {}) {
    if (!actorAPos || !actorBPos || !cam) {
      return { cam, side: expectedSide || 1, violated: false, corrected: false };
    }
    const ax = (actorBPos.x || 0) - (actorAPos.x || 0);
    const az = (actorBPos.z || 0) - (actorAPos.z || 0);
    const axisLen = Math.hypot(ax, az);
    if (axisLen < 0.15) {
      return { cam, side: expectedSide || 1, violated: false, corrected: false };
    }

    const curSide = computeAxisSide(actorAPos, actorBPos, cam);
    if (expectedSide === null || expectedSide === undefined || curSide === expectedSide || opts.allowAxisCross) {
      return { cam, side: curSide, violated: false, corrected: false };
    }

    // Chiếu đối xứng điểm camera qua đường thẳng nối actorA -> actorB
    const ux = ax / axisLen, uz = az / axisLen;
    const px = cam.x - actorAPos.x, pz = cam.z - actorAPos.z;
    const proj = px * ux + pz * uz;
    const footX = actorAPos.x + ux * proj;
    const footZ = actorAPos.z + uz * proj;
    const reflected = {
      ...cam,
      x: Number((2 * footX - cam.x).toFixed(4)),
      z: Number((2 * footZ - cam.z).toFixed(4)),
      continuity_corrected: true
    };
    return {
      cam: reflected,
      side: expectedSide,
      violated: true,
      corrected: true,
      diagnostic: {
        severity: 'WARNING',
        code: 'AXIS_180_CORRECTED',
        message: 'Camera crossed the 180-degree interaction axis and was reflected to preserve left/right screen continuity.'
      }
    };
  }

  // Kiểm tra screen direction continuity: chiều chuyển động ngang trên màn hình (+1 phải / -1 trái)
  function computeScreenDirection(prevWorldPos, curWorldPos, cam) {
    const SE = root.StageEngine;
    if (!SE || !prevWorldPos || !curWorldPos || !cam) return 0;
    const p1 = SE.projectWorldToScreen(prevWorldPos, cam);
    const p2 = SE.projectWorldToScreen(curWorldPos, cam);
    const dx = p2.x - p1.x;
    if (Math.abs(dx) < 1.5) return 0;
    return dx > 0 ? 1 : -1;
  }

  // Chống camera xuyên vật cản (tường, quầy hàng, bàn) tận dụng StageEngine.preventCameraCollision
  function guardCameraObstacles(cam, solidBounds = [], margin = 0.30) {
    const SE = root.StageEngine;
    if (SE && typeof SE.preventCameraCollision === 'function' && Array.isArray(solidBounds) && solidBounds.length) {
      return SE.preventCameraCollision(cam, solidBounds, margin);
    }
    return cam;
  }

  NS.computeAxisSide = computeAxisSide;
  NS.enforce180DegreeRule = enforce180DegreeRule;
  NS.computeScreenDirection = computeScreenDirection;
  NS.guardCameraObstacles = guardCameraObstacles;
})(typeof window !== 'undefined' ? window : globalThis);
