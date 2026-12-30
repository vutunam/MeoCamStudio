// WORLD TRANSFORM — HỆ TỌA ĐỘ THỐNG NHẤT 2.5D STAGE ENGINE (Phase 2)
// Quy ước: X ngang (phải dương), Y cao (sàn = 0, lên dương), Z chiều sâu (ra xa camera dương), đơn vị mét.
// Chuỗi chuyển đổi: Local Space -> Parent Space -> World Space.
(function (root) {
  const NS = root.StageEngine || (root.StageEngine = {});

  const COORDINATE_SYSTEM = Object.freeze({
    x: 'right',
    y: 'up',
    z: 'depth_forward',
    units: 'meters',
    handedness: 'left_handed_screen_depth'
  });

  function vec3(v, def = { x: 0, y: 0, z: 0 }) {
    if (Array.isArray(v)) {
      return { x: Number(v[0] || 0), y: Number(v[1] || 0), z: Number(v[2] || 0) };
    }
    if (!v || typeof v !== 'object') return { x: def.x, y: def.y, z: def.z };
    return {
      x: Number.isFinite(v.x) ? Number(v.x) : def.x,
      y: Number.isFinite(v.y) ? Number(v.y) : def.y,
      z: Number.isFinite(v.z) ? Number(v.z) : def.z
    };
  }

  function normalizeTransform(tr, defPos = { x: 0, y: 0, z: 0 }) {
    const t = tr || {};
    return {
      position: vec3(t.position, defPos),
      rotation: vec3(t.rotation, { x: 0, y: 0, z: 0 }),
      scale: vec3(t.scale, { x: 1, y: 1, z: 1 })
    };
  }

  function normalizeDimensions(dim, def = { width: 0.6, height: 1.7, depth: 0.4 }) {
    if (!dim || typeof dim !== 'object') return { ...def };
    return {
      width: Number.isFinite(dim.width) && dim.width > 0 ? Number(dim.width) : def.width,
      height: Number.isFinite(dim.height) && dim.height > 0 ? Number(dim.height) : def.height,
      depth: Number.isFinite(dim.depth) && dim.depth > 0 ? Number(dim.depth) : def.depth
    };
  }

  // Quay điểm theo Euler XYZ (radian)
  function rotateEulerXYZ(p, rot) {
    let x = p.x, y = p.y, z = p.z;
    const rx = rot.x || 0, ry = rot.y || 0, rz = rot.z || 0;
    if (rx) {
      const c = Math.cos(rx), s = Math.sin(rx);
      const ny = y * c - z * s, nz = y * s + z * c;
      y = ny; z = nz;
    }
    if (ry) {
      const c = Math.cos(ry), s = Math.sin(ry);
      const nx = x * c + z * s, nz = -x * s + z * c;
      x = nx; z = nz;
    }
    if (rz) {
      const c = Math.cos(rz), s = Math.sin(rz);
      const nx = x * c - y * s, ny = x * s + y * c;
      x = nx; y = ny;
    }
    return { x, y, z };
  }

  // Chuyển điểm từ Local Space sang Parent Space theo transform cục bộ
  function localToParentPoint(localPoint, localTransform, pivot) {
    const p = vec3(localPoint);
    const pv = vec3(pivot);
    const tr = normalizeTransform(localTransform);
    const scaled = {
      x: (p.x - pv.x) * tr.scale.x,
      y: (p.y - pv.y) * tr.scale.y,
      z: (p.z - pv.z) * tr.scale.z
    };
    const rot = rotateEulerXYZ(scaled, tr.rotation);
    return {
      x: Number((rot.x + tr.position.x + pv.x).toFixed(5)),
      y: Number((rot.y + tr.position.y + pv.y).toFixed(5)),
      z: Number((rot.z + tr.position.z + pv.z).toFixed(5))
    };
  }

  // Gộp transform cha + con thành World Transform
  function composeTransform(parentTransform, localTransform) {
    const p = normalizeTransform(parentTransform);
    const l = normalizeTransform(localTransform);
    const scaledLocalPos = {
      x: l.position.x * p.scale.x,
      y: l.position.y * p.scale.y,
      z: l.position.z * p.scale.z
    };
    const rotPos = rotateEulerXYZ(scaledLocalPos, p.rotation);
    return {
      position: {
        x: Number((p.position.x + rotPos.x).toFixed(5)),
        y: Number((p.position.y + rotPos.y).toFixed(5)),
        z: Number((p.position.z + rotPos.z).toFixed(5))
      },
      rotation: {
        x: Number((p.rotation.x + l.rotation.x).toFixed(5)),
        y: Number((p.rotation.y + l.rotation.y).toFixed(5)),
        z: Number((p.rotation.z + l.rotation.z).toFixed(5))
      },
      scale: {
        x: Number((p.scale.x * l.scale.x).toFixed(5)),
        y: Number((p.scale.y * l.scale.y).toFixed(5)),
        z: Number((p.scale.z * l.scale.z).toFixed(5))
      }
    };
  }

  // Chuyển điểm qua cả chuỗi hierarchy (node -> parent -> ... -> root)
  function localToWorldPoint(localPoint, nodeChain) {
    let pt = vec3(localPoint);
    if (!Array.isArray(nodeChain)) return pt;
    for (let i = 0; i < nodeChain.length; i++) {
      const node = nodeChain[i];
      pt = localToParentPoint(pt, node.transform || node, node.pivot);
    }
    return pt;
  }

  // Tính AABB bounding box trong World Space (có tính xoay & scale, gốc đáy ở y = 0 theo chuẩn nhân vật/đồ vật)
  function computeWorldBounds(worldTransform, dimensions, pivot = { x: 0, y: 0, z: 0 }) {
    const tr = normalizeTransform(worldTransform);
    const dim = normalizeDimensions(dimensions);
    const pv = vec3(pivot);
    const hw = dim.width * 0.5;
    const hd = dim.depth * 0.5;
    const corners = [
      { x: -hw, y: 0, z: -hd }, { x: hw, y: 0, z: -hd },
      { x: -hw, y: 0, z: hd }, { x: hw, y: 0, z: hd },
      { x: -hw, y: dim.height, z: -hd }, { x: hw, y: dim.height, z: -hd },
      { x: -hw, y: dim.height, z: hd }, { x: hw, y: dim.height, z: hd }
    ];
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (const c of corners) {
      const w = localToParentPoint(c, tr, pv);
      if (w.x < minX) minX = w.x;
      if (w.y < minY) minY = w.y;
      if (w.z < minZ) minZ = w.z;
      if (w.x > maxX) maxX = w.x;
      if (w.y > maxY) maxY = w.y;
      if (w.z > maxZ) maxZ = w.z;
    }
    return {
      min: { x: Number(minX.toFixed(4)), y: Number(minY.toFixed(4)), z: Number(minZ.toFixed(4)) },
      max: { x: Number(maxX.toFixed(4)), y: Number(maxY.toFixed(4)), z: Number(maxZ.toFixed(4)) },
      center: {
        x: Number(((minX + maxX) * 0.5).toFixed(4)),
        y: Number(((minY + maxY) * 0.5).toFixed(4)),
        z: Number(((minZ + maxZ) * 0.5).toFixed(4))
      },
      size: {
        x: Number((maxX - minX).toFixed(4)),
        y: Number((maxY - minY).toFixed(4)),
        z: Number((maxZ - minZ).toFixed(4))
      }
    };
  }

  // Phân giải anchor cục bộ của một entity hoặc location sang World Transform
  function resolveAnchorWorld(anchor, parentWorldTransform) {
    if (!anchor) return null;
    const localTr = normalizeTransform(anchor.transform || anchor);
    const worldTr = parentWorldTransform ? composeTransform(parentWorldTransform, localTr) : localTr;
    return {
      anchor_id: anchor.anchor_id || null,
      type: anchor.type || 'standing_anchor',
      local_transform: localTr,
      world_transform: worldTr
    };
  }

  NS.COORDINATE_SYSTEM = COORDINATE_SYSTEM;
  NS.vec3 = vec3;
  NS.normalizeTransform = normalizeTransform;
  NS.normalizeDimensions = normalizeDimensions;
  NS.rotateEulerXYZ = rotateEulerXYZ;
  NS.localToParentPoint = localToParentPoint;
  NS.composeTransform = composeTransform;
  NS.localToWorldPoint = localToWorldPoint;
  NS.computeWorldBounds = computeWorldBounds;
  NS.resolveAnchorWorld = resolveAnchorWorld;
})(typeof window !== 'undefined' ? window : globalThis);
