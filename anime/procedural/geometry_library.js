// GEOMETRY LIBRARY — CÔNG CỤ TẠO LƯỚI LOCAL, TRANSFORM VÀ ĐƯỜNG CONG CATENARY (Phase 3)
// Tương thích 100% với định dạng 12-float/vertex của Luoi (phong.js): [px,py,pz, nx,ny,nz, cr,cg,cb, u,v, m].
(function (root) {
  const NS = root.ProceduralAssetFactory || (root.ProceduralAssetFactory = {});

  function createLocalLuoi() {
    const LuoiCls = typeof Luoi === 'function' ? Luoi : root.Luoi;
    if (typeof LuoiCls !== 'function') {
      throw new Error('Luoi class is not loaded. Ensure phong.js is loaded before procedural geometry_library.js.');
    }
    return new LuoiCls();
  }

  // Vẽ dây điện võng tự nhiên (catenary curve) giữa 2 điểm p0 -> p1 bằng các đoạn ống nối liền
  function addCatenaryWire(L, p0, p1, sag = 0.25, radius = 0.008, color = '#282c36', segments = 10) {
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = p0[0] + (p1[0] - p0[0]) * t;
      const z = p0[2] + (p1[2] - p0[2]) * t;
      const linearY = p0[1] + (p1[1] - p0[1]) * t;
      const drop = 4 * sag * t * (1 - t);
      pts.push([x, linearY - drop, z]);
    }
    for (let i = 0; i < segments; i++) {
      L.ong(pts[i], pts[i + 1], radius, radius, color, 0, 5);
    }
  }

  // Tính bounding box chính xác từ Float32Array đỉnh 12-float/vertex
  function computeVerticesBounds(verts) {
    if (!verts || verts.length < 12) {
      return {
        min: { x: 0, y: 0, z: 0 },
        max: { x: 0, y: 0, z: 0 },
        center: { x: 0, y: 0, z: 0 },
        size: { x: 0, y: 0, z: 0 }
      };
    }
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < verts.length; i += 12) {
      const x = verts[i], y = verts[i + 1], z = verts[i + 2];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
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

  // Biến đổi mảng đỉnh local space (Float32Array) sang world space theo transform và gộp thẳng vào Luoi đích
  function appendTransformedGeometry(targetLuoi, localVertices, localShadowBoxes, worldTransform) {
    if (!targetLuoi || !localVertices || !localVertices.length) return 0;
    const SE = root.StageEngine;
    const tr = SE && SE.normalizeTransform ? SE.normalizeTransform(worldTransform) : {
      position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }
    };
    const px = tr.position.x, py = tr.position.y, pz = tr.position.z;
    const sx = tr.scale.x, sy = tr.scale.y, sz = tr.scale.z;
    const rx = tr.rotation.x || 0, ry = tr.rotation.y || 0, rz = tr.rotation.z || 0;
    const hasRot = Math.abs(rx) > 1e-6 || Math.abs(ry) > 1e-6 || Math.abs(rz) > 1e-6;

    const rotVec = (x, y, z) => {
      if (!hasRot) return [x, y, z];
      let a = x, b = y, c = z;
      if (rx) { const cs = Math.cos(rx), sn = Math.sin(rx); const nb = b * cs - c * sn, nc = b * sn + c * cs; b = nb; c = nc; }
      if (ry) { const cs = Math.cos(ry), sn = Math.sin(ry); const na = a * cs + c * sn, nc = -a * sn + c * cs; a = na; c = nc; }
      if (rz) { const cs = Math.cos(rz), sn = Math.sin(rz); const na = a * cs - b * sn, nb = a * sn + b * cs; a = na; b = nb; }
      return [a, b, c];
    };

    const dest = targetLuoi.v;
    const n = localVertices.length;
    for (let i = 0; i < n; i += 12) {
      const [wx, wy, wz] = rotVec(localVertices[i] * sx, localVertices[i + 1] * sy, localVertices[i + 2] * sz);
      let [nx, ny, nz] = rotVec(localVertices[i + 3], localVertices[i + 4], localVertices[i + 5]);
      const nl = Math.hypot(nx, ny, nz) || 1;
      dest.push(
        wx + px, wy + py, wz + pz,
        nx / nl, ny / nl, nz / nl,
        localVertices[i + 6], localVertices[i + 7], localVertices[i + 8],
        localVertices[i + 9], localVertices[i + 10], localVertices[i + 11]
      );
    }

    if (Array.isArray(localShadowBoxes) && localShadowBoxes.length) {
      for (const box of localShadowBoxes) {
        const [a0, b0] = box;
        const p0 = rotVec(a0[0] * sx, a0[1] * sy, a0[2] * sz);
        const p1 = rotVec(b0[0] * sx, b0[1] * sy, b0[2] * sz);
        targetLuoi.b.push([
          [Math.min(p0[0], p1[0]) + px, Math.min(p0[1], p1[1]) + py, Math.min(p0[2], p1[2]) + pz],
          [Math.max(p0[0], p1[0]) + px, Math.max(p0[1], p1[1]) + py, Math.max(p0[2], p1[2]) + pz]
        ]);
      }
    }
    return Math.floor(n / 12);
  }

  NS.createLocalLuoi = createLocalLuoi;
  NS.addCatenaryWire = addCatenaryWire;
  NS.computeVerticesBounds = computeVerticesBounds;
  NS.appendTransformedGeometry = appendTransformedGeometry;
})(typeof window !== 'undefined' ? window : globalThis);
