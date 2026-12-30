// DEPTH & OCCLUSION MANAGER (Phase 2)
// Tính toán chiều sâu thực theo World Z & Ray Distance, phân tích cặp che khuất hình học (AABB + Z),
// và phối hợp với shared pixel-level depth texture S.P.tN của Phong + Nguoi3D.
(function (root) {
  const NS = root.StageEngine || (root.StageEngine = {});

  const LAYER_PRIORITY = Object.freeze({
    background: 0,
    interaction_stage: 1,
    foreground: 2
  });

  // Tính khoảng cách thực từ camera tới thực thể (khớp công thức distance(CAM, P) trong phong.js & t*SC trong nguoi3d.js)
  function computeEntityDepth(entity, cam) {
    const pos = entity.world_transform ? entity.world_transform.position : NS.vec3(entity.position);
    const bounds = entity.bounds || NS.computeWorldBounds(entity.world_transform, entity.dimensions);
    const camPt = NS.worldToCamera(pos, cam);
    const frontZ = bounds.min.z - cam.z;
    const backZ = bounds.max.z - cam.z;
    const centerZ = bounds.center.z - cam.z;
    return {
      entity_id: entity.id,
      layer: entity.layer || 'interaction_stage',
      world_z: pos.z,
      front_z: Number(frontZ.toFixed(4)),
      back_z: Number(backZ.toFixed(4)),
      center_z: Number(centerZ.toFixed(4)),
      ray_distance: Number(camPt.ray_distance.toFixed(4))
    };
  }

  // Sắp xếp danh sách thực thể từ xa tới gần (back-to-front) theo tọa độ Z thực tế, KHÔNG dùng layer để ghi đè Z
  function sortEntitiesByDepth(entities, cam) {
    return entities
      .map(ent => ({ entity: ent, depth: computeEntityDepth(ent, cam) }))
      .sort((a, b) => {
        if (Math.abs(b.depth.center_z - a.depth.center_z) > 1e-4) {
          return b.depth.center_z - a.depth.center_z;
        }
        return (LAYER_PRIORITY[a.depth.layer] || 1) - (LAYER_PRIORITY[b.depth.layer] || 1);
      });
  }

  // Kiểm tra 2 hình chữ nhật 2D trên màn hình có chồng lấn không
  function screenRectOverlap(r1, r2) {
    if (!r1 || !r2 || !r1.visible || !r2.visible) return null;
    const x0 = Math.max(r1.x0, r2.x0);
    const y0 = Math.max(r1.y0, r2.y0);
    const x1 = Math.min(r1.x1, r2.x1);
    const y1 = Math.min(r1.y1, r2.y1);
    if (x1 <= x0 || y1 <= y0) return null;
    const area = (x1 - x0) * (y1 - y0);
    return {
      x0: Number(x0.toFixed(2)),
      y0: Number(y0.toFixed(2)),
      x1: Number(x1.toFixed(2)),
      y1: Number(y1.toFixed(2)),
      area: Number(area.toFixed(2))
    };
  }

  // Phân tích quan hệ che khuất giữa một nhân vật và danh sách vật thể sân khấu (quầy, bàn, cột điện, mái hiên...)
  // Trả về danh sách occluders thực sự che khuất (một phần hoặc toàn phần) nhân vật trên khung hình hiện tại.
  function analyzeCharacterOcclusion(characterEntity, stageEntities, cam) {
    const charBounds = characterEntity.bounds;
    const charRect = NS.projectBoundsToScreen(charBounds, cam);
    if (!charRect || !charRect.visible) {
      return { character_id: characterEntity.id, visible: false, occluded_by: [], in_front_of: [] };
    }
    const charArea = Math.max(1, charRect.width * charRect.height);
    const occludedBy = [];
    const inFrontOf = [];

    for (const ent of stageEntities) {
      if (!ent || ent.id === characterEntity.id || !ent.can_occlude || !ent.bounds) continue;
      const entRect = NS.projectBoundsToScreen(ent.bounds, cam);
      const ov = screenRectOverlap(charRect, entRect);
      if (!ov) continue;

      const charZ = charBounds.center.z;
      const entFrontZ = ent.bounds.min.z;
      const entBackZ = ent.bounds.max.z;
      const coverage = Number(Math.min(1, ov.area / charArea).toFixed(4));

      // Vật thể nằm gần camera hơn nhân vật (tọa độ Z nhỏ hơn) -> che khuất phần trùng lặp của nhân vật
      if (entFrontZ < charZ - 0.02 && entBackZ <= charZ + 0.35) {
        occludedBy.push({
          occluder_id: ent.id,
          layer: ent.layer,
          occluder_z: Number(ent.bounds.center.z.toFixed(4)),
          character_z: Number(charZ.toFixed(4)),
          overlap_rect: ov,
          coverage_ratio: coverage,
          partial: coverage < 0.95
        });
      } else if (charZ < entFrontZ - 0.02) {
        inFrontOf.push({
          object_id: ent.id,
          layer: ent.layer,
          object_z: Number(ent.bounds.center.z.toFixed(4)),
          character_z: Number(charZ.toFixed(4)),
          overlap_rect: ov
        });
      }
    }

    return {
      character_id: characterEntity.id,
      visible: true,
      screen_rect: charRect,
      occluded_by: occludedBy,
      in_front_of: inFrontOf,
      is_occluded: occludedBy.length > 0
    };
  }

  // Kiểm tra nhanh 1 điểm world (x, y, z) có bị che bởi 1 AABB theo tia từ camera không (hữu ích cho test logic & occlusion verification)
  function isPointOccludedByBounds(point, bounds, cam) {
    const o = { x: cam.x, y: cam.y, z: cam.z };
    const p = NS.vec3(point);
    const dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 1e-5) return false;
    const dir = { x: dx / dist, y: dy / dist, z: dz / dist };
    let tmin = 0, tmax = dist - 0.01;
    for (const axis of ['x', 'y', 'z']) {
      const d = dir[axis];
      if (Math.abs(d) < 1e-8) {
        if (o[axis] < bounds.min[axis] || o[axis] > bounds.max[axis]) return false;
      } else {
        let t1 = (bounds.min[axis] - o[axis]) / d;
        let t2 = (bounds.max[axis] - o[axis]) / d;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return false;
      }
    }
    return tmin > 0.05 && tmin < dist - 0.01;
  }

  NS.LAYER_PRIORITY = LAYER_PRIORITY;
  NS.computeEntityDepth = computeEntityDepth;
  NS.sortEntitiesByDepth = sortEntitiesByDepth;
  NS.screenRectOverlap = screenRectOverlap;
  NS.analyzeCharacterOcclusion = analyzeCharacterOcclusion;
  NS.isPointOccludedByBounds = isPointOccludedByBounds;
})(typeof window !== 'undefined' ? window : globalThis);
