// INTERACTION ANCHORS — HỆ THỐNG ANCHOR CHUẨN CHO ASSET 3D (Phase 3)
// Sinh tự động các anchor cơ bản từ bounding box thực (local space) + merge các anchor tương tác chuyên biệt của từng generator.
(function (root) {
  const NS = root.ProceduralAssetFactory || (root.ProceduralAssetFactory = {});

  function makeAnchor(anchorId, type, pos, rot = { x: 0, y: 0, z: 0 }) {
    return {
      anchor_id: anchorId,
      type,
      transform: {
        position: { x: Number(pos.x.toFixed(4)), y: Number(pos.y.toFixed(4)), z: Number(pos.z.toFixed(4)) },
        rotation: { x: Number(rot.x || 0), y: Number(rot.y || 0), z: Number(rot.z || 0) },
        scale: { x: 1, y: 1, z: 1 }
      }
    };
  }

  // Tạo bộ anchor chuẩn từ bounds thực của geometry trong local space
  function buildStandardAnchors(bounds, customAnchors = []) {
    const b = bounds || { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 }, center: { x: 0, y: 0, z: 0 } };
    const map = new Map();
    const add = a => map.set(a.anchor_id, a);

    add(makeAnchor('origin', 'interaction_anchor', { x: 0, y: 0, z: 0 }));
    add(makeAnchor('center', 'interaction_anchor', b.center));
    add(makeAnchor('top', 'object_target_anchor', { x: b.center.x, y: b.max.y, z: b.center.z }));
    add(makeAnchor('bottom', 'object_target_anchor', { x: b.center.x, y: b.min.y, z: b.center.z }));
    add(makeAnchor('front', 'interaction_anchor', { x: b.center.x, y: b.center.y, z: b.min.z }));
    add(makeAnchor('back', 'interaction_anchor', { x: b.center.x, y: b.center.y, z: b.max.z }));
    add(makeAnchor('left', 'interaction_anchor', { x: b.min.x, y: b.center.y, z: b.center.z }));
    add(makeAnchor('right', 'interaction_anchor', { x: b.max.x, y: b.center.y, z: b.center.z }));

    for (const ca of customAnchors) {
      if (ca && ca.anchor_id) add(ca);
    }
    return [...map.values()];
  }

  // Quy đổi toàn bộ local anchors sang world anchors theo worldTransform
  function transformAnchorsToWorld(localAnchors, worldTransform) {
    const SE = root.StageEngine;
    return (localAnchors || []).map(a => {
      if (SE && typeof SE.resolveAnchorWorld === 'function') {
        return SE.resolveAnchorWorld(a, worldTransform);
      }
      return { anchor_id: a.anchor_id, type: a.type, local_transform: a.transform, world_transform: a.transform };
    });
  }

  NS.makeAnchor = makeAnchor;
  NS.buildStandardAnchors = buildStandardAnchors;
  NS.transformAnchorsToWorld = transformAnchorsToWorld;
})(typeof window !== 'undefined' ? window : globalThis);
