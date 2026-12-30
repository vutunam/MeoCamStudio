// ACTION ENGINE ENTRYPOINT & DYNAMIC PROP WEBGL2 RENDER ADAPTER (Phase 5)
// Kết nối ActionEngine với ProceduralAssetFactory + VeVat + StageEngine (dùng chung S.P.tN depth occlusion).
(function (root) {
  const NS = root.ActionEngine || (root.ActionEngine = {});

  const _propMeshCache = new Map();
  const _propCacheStats = { hits: 0, misses: 0 };

  // Tách bạch Geometry Parameters vs Runtime State: chỉ truyền tham số hợp lệ theo gen.paramSchema!
  function extractGeometryParams(obj, gen) {
    const schema = (gen && gen.paramSchema) || {};
    const defaults = (gen && gen.defaultParams) || {};
    const raw = { ...(obj.geometry_spec || {}) };

    // Ánh xạ runtime state sang geometry parameter hợp lệ nếu generator có hỗ trợ
    if (schema.state && obj.prop_variant && obj.prop_variant !== 'default') {
      const allowed = schema.state.enum;
      if (!allowed || allowed.includes(obj.prop_variant)) {
        raw.state = obj.prop_variant;
      }
    }
    if (schema.fill_ratio && Number.isFinite(obj.fill_level)) {
      const min = schema.fill_ratio.min ?? 0;
      const max = schema.fill_ratio.max ?? 0.95;
      // Lượng tử bước 0.05 để tái sử dụng geometry cache hiệu quả mà vẫn thể hiện mực nước mượt
      const qFill = Math.round(Math.max(min, Math.min(max, obj.fill_level)) * 20) / 20;
      raw.fill_ratio = qFill;
    }

    // Lọc chỉ giữ các key thuộc paramSchema hoặc defaultParams (không rò runtime state như owner/tiltZ/is_held)
    const clean = {};
    for (const k of Object.keys(raw)) {
      if (k in schema || k in defaults) {
        clean[k] = raw[k];
      }
    }
    return clean;
  }

  function getDynamicPropAsset(obj, opts = {}) {
    const PAF = root.ProceduralAssetFactory;
    const gid = obj.generator_id;

    if (gid && PAF && PAF.registry) {
      if (!PAF.registry.has(gid)) {
        if (!opts.allowFallback && !obj.allow_fallback) {
          throw new Error(`UNKNOWN_DYNAMIC_PROP_GENERATOR: "${gid}" for object "${obj.object_id}" is not registered in ProceduralAssetFactory.`);
        }
      } else {
        const gen = PAF.registry.get(gid);
        const geomParams = extractGeometryParams(obj, gen);
        const cacheKey = `${gid}@${gen.version || '1.0.0'}::${JSON.stringify(geomParams)}`;
        if (_propMeshCache.has(cacheKey)) {
          _propCacheStats.hits++;
          return { ..._propMeshCache.get(cacheKey), fromCache: true };
        }
        _propCacheStats.misses++;
        const built = PAF.registry.buildAsset(gid, geomParams);
        if (!built || !built.vertices || !built.vertices.length) {
          throw new Error(`DYNAMIC_PROP_BUILD_FAILED: Generator "${gid}" returned empty vertices for "${obj.object_id}".`);
        }
        const entry = {
          generator_id: gid,
          version: gen.version || '1.0.0',
          geomParams,
          cacheKey: built.cacheKey || cacheKey,
          vertices: built.vertices,
          vertexCount: built.vertexCount || Math.floor(built.vertices.length / 12),
          triangleCount: built.triangleCount || Math.floor(built.vertices.length / 36),
          localAnchors: built.localAnchors || [],
          isFallback: false
        };
        _propMeshCache.set(cacheKey, entry);
        return { ...entry, fromCache: false };
      }
    }

    if (!opts.allowFallback && !obj.allow_fallback) {
      throw new Error(`MISSING_DYNAMIC_PROP_GENERATOR: Object "${obj.object_id}" has no valid generator_id and fallback is disabled.`);
    }

    const LuoiCls = typeof Luoi === 'function' ? Luoi : root.Luoi;
    if (typeof LuoiCls !== 'function') return null;
    const L = new LuoiCls();
    L.hop(-0.06, 0, -0.06, 0.06, 0.12, 0.06, '#d9a45b', 0);
    const verts = Float32Array.from(L.v);
    return {
      generator_id: 'explicit_fallback',
      version: '0.0.0',
      geomParams: {},
      cacheKey: `fallback::${obj.object_id}`,
      vertices: verts,
      vertexCount: Math.floor(verts.length / 12),
      triangleCount: Math.floor(verts.length / 36),
      localAnchors: [],
      isFallback: true,
      fromCache: false
    };
  }

  function getDynamicPropVertices(obj, opts = {}) {
    const asset = getDynamicPropAsset(obj, opts);
    return asset ? asset.vertices : null;
  }

  // Render các đạo cụ di động từ kết quả evaluateActionsAt() qua VeVat (dùng Shared Multi-Actor Depth Buffer P7.1 + Frustum Culling P7.3!)
  function renderDynamicProps(evaluatedFrame, sceneObj, g, cam, B, opts = {}) {
    if (!evaluatedFrame || !evaluatedFrame.objects) {
      return { rendered: 0, culled: 0, vboUploads: 0, glFinishCalls: 0, drawCalls: 0, perPropMs: {}, fallbackCount: 0 };
    }
    let knRef = root.KN;
    try { if (KN) knRef = KN; } catch (_) {}
    const VeVatCls = typeof VeVat === 'function' ? VeVat : root.VeVat;
    if (!knRef || !knRef.N || typeof VeVatCls !== 'function') {
      return { rendered: 0, culled: 0, vboUploads: 0, glFinishCalls: 0, drawCalls: 0, perPropMs: {}, fallbackCount: 0 };
    }
    const V = knRef.V || (knRef.V = new VeVatCls(knRef.N));
    const SE = root.StageEngine;

    const dynamicIds = opts.propIds ? new Set(opts.propIds) : null;
    const distSq = o => {
      const dx = (o.transform.position.x || 0) - (cam.x || 0);
      const dy = (o.transform.position.y || 0) - (cam.y || 0);
      const dz = (o.transform.position.z || 0) - (cam.z || 0);
      return dx * dx + dy * dy + dz * dz;
    };
    const objs = Object.values(evaluatedFrame.objects)
      .filter(o => o.state !== 'hidden' && (!dynamicIds || dynamicIds.has(o.object_id)))
      .sort((a, b) => distSq(b) - distSq(a));

    let rendered = 0, culled = 0, vboUploads = 0, glFinishCalls = 0, drawCalls = 0, fallbackCount = 0;
    const perPropMs = {};
    const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    const W_ = typeof W === 'number' ? W : 1080, H_ = typeof H === 'number' ? H : 1920;

    for (const obj of objs) {
      const tp0 = now();
      const tr = obj.transform;
      const px = tr.position.x, py = tr.position.y, pz = tr.position.z;

      // Frustum / AABB culling nhanh trước khi transform vertices & upload VBO
      if (SE && typeof SE.projectBoundsToScreen === 'function') {
        const pad = 0.35 * Math.max(tr.scale.x || 1, tr.scale.y || 1, tr.scale.z || 1);
        const sb = SE.projectBoundsToScreen({
          min: { x: px - pad, y: py - pad, z: pz - pad },
          max: { x: px + pad, y: py + pad, z: pz + pad }
        }, cam);
        if (!sb || !sb.visible || sb.x1 < -40 || sb.x0 > W_ + 40 || sb.y1 < -40 || sb.y0 > H_ + 40) {
          culled++;
          continue;
        }
      }

      const asset = getDynamicPropAsset(obj, opts);
      if (!asset || !asset.vertices || !asset.vertices.length) continue;
      if (asset.isFallback) fallbackCount++;
      const verts = asset.vertices;
      const yaw = tr.rotation.y || 0, cy = Math.cos(yaw), sy = Math.sin(yaw);
      const tz = tr.rotation.z || 0, cz = Math.cos(tz), sz = Math.sin(tz);
      const sx = tr.scale.x || 1, sy_ = tr.scale.y || 1, sz_ = tr.scale.z || 1;
      const rot = p => {
        const x1 = p[0] * cz - p[1] * sz, y1 = p[0] * sz + p[1] * cz, z1 = p[2];
        return [x1 * cy + z1 * sy, y1, -x1 * sy + z1 * cy];
      };
      const f = p => {
        const r = rot([p[0] * sx, p[1] * sy_, p[2] * sz_]);
        return [r[0] + px, r[1] + py, r[2] + pz];
      };
      const useSD = !!(knRef.N._sharedDepthActive && typeof knRef.N.sharedDepthTex === 'function');
      const c_ = V.ve(cam, verts, f, rot, {
        sharedDepth: useSD ? knRef.N.sharedDepthTex() : null,
        nguoi: useSD ? null : (sceneObj && sceneObj.P ? sceneObj.P.tN : null),
        phong: sceneObj && sceneObj.P ? sceneObj.P.tN : null,
        B: B || { MS: [1, 1, 0.97], MB: [0.88, 0.88, 1.02] },
        vien: (opts.vien || 4.5) * 0.78
      });
      if (c_ && g) {
        vboUploads++;
        drawCalls += 2;
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(c_, 0, 0, W_, H_);
        rendered++;
      } else {
        culled++;
      }
      perPropMs[obj.object_id] = {
        ms: Number((now() - tp0).toFixed(2)),
        generator_id: asset.generator_id,
        vertexCount: asset.vertexCount,
        fromCache: asset.fromCache,
        isFallback: asset.isFallback
      };
    }
    return { rendered, culled, vboUploads, glFinishCalls, drawCalls, perPropMs, fallbackCount };
  }

  function clearPropMeshCache() {
    _propMeshCache.clear();
    _propCacheStats.hits = 0;
    _propCacheStats.misses = 0;
  }
  function getPropCacheStats() {
    return { entries: _propMeshCache.size, hits: _propCacheStats.hits, misses: _propCacheStats.misses };
  }

  function resolveInteraction(action, context = {}) {
    if (!action || !context.actorTransform || !context.targetWorldPos) return null;
    return NS.solveHandIK(context.actorTransform, context.targetWorldPos, {
      hand: action.hand || (action.interaction && action.interaction.grip) || 'right',
      scale: context.scale || 1.0
    });
  }

  function getInteractionDiagnostics(evaluatedOrPlan) {
    if (!evaluatedOrPlan) return [];
    return evaluatedOrPlan.diagnostics || [];
  }

  NS.VERSION = '5.1.0';
  NS.extractGeometryParams = extractGeometryParams;
  NS.getDynamicPropAsset = getDynamicPropAsset;
  NS.getDynamicPropVertices = getDynamicPropVertices;
  NS.getPropCacheStats = getPropCacheStats;
  NS.resolveInteraction = resolveInteraction;
  NS.getInteractionDiagnostics = getInteractionDiagnostics;
  NS.renderDynamicProps = renderDynamicProps;
  NS.clearPropMeshCache = clearPropMeshCache;
})(typeof window !== 'undefined' ? window : globalThis);
