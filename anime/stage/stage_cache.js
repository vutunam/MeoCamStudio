// STAGE CACHE — CACHE GEOMETRY TĨNH & SÂN KHẤU THEO SCENE_ID + REVISION (Phase 2)
// Geometry tĩnh chỉ dựng 1 lần; vật thể động chỉ cập nhật transform; sẵn sàng cho Instancing & LOD ở P7.
(function (root) {
  const NS = root.StageEngine || (root.StageEngine = {});

  function hashKey(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ('00000000' + h.toString(16)).slice(-8);
  }

  class StageCache {
    constructor(maxEntries = 24) {
      this.maxEntries = maxEntries;
      this.scenes = new Map();       // key -> { scene_id, revision, signature, stage, meshVertexCount, byteSize, builtAt, hits }
      this.geometries = new Map();   // geomKey -> { vertices, vertexCount, byteSize, refCount }
      this.stats = { hits: 0, misses: 0, invalidations: 0, geometryReuse: 0 };
    }

    makeSceneKey(sceneId, revision = '1', signature = '') {
      return `${sceneId}::r${revision}::${hashKey(signature)}`;
    }

    getScene(sceneId, revision = '1', signature = '') {
      const key = this.makeSceneKey(sceneId, revision, signature);
      const entry = this.scenes.get(key);
      if (entry) {
        entry.hits++;
        this.stats.hits++;
        return entry;
      }
      this.stats.misses++;
      return null;
    }

    setScene(sceneId, revision, signature, payload) {
      const key = this.makeSceneKey(sceneId, revision, signature);
      // Nếu cùng scene_id đã có bản cũ với revision/signature khác -> tự động giải phóng bản cũ
      for (const [k, v] of this.scenes.entries()) {
        if (v.scene_id === sceneId && k !== key) {
          this._disposeEntry(v);
          this.scenes.delete(k);
          this.stats.invalidations++;
        }
      }
      if (this.scenes.size >= this.maxEntries) {
        const oldestKey = this.scenes.keys().next().value;
        this._disposeEntry(this.scenes.get(oldestKey));
        this.scenes.delete(oldestKey);
      }
      const entry = {
        key,
        scene_id: sceneId,
        revision: String(revision || '1'),
        signature: hashKey(signature),
        stage: payload.stage,
        sceneObj: payload.sceneObj || null,
        meshVertexCount: payload.meshVertexCount || 0,
        byteSize: payload.byteSize || 0,
        buildMs: payload.buildMs || 0,
        hits: 0
      };
      this.scenes.set(key, entry);
      return entry;
    }

    getOrBuildGeometry(geomKey, builderFn) {
      const existing = this.geometries.get(geomKey);
      if (existing) {
        existing.refCount++;
        this.stats.geometryReuse++;
        return existing;
      }
      const verts = builderFn();
      const arr = verts instanceof Float32Array ? verts : Float32Array.from(verts || []);
      const rec = {
        geomKey,
        vertices: arr,
        vertexCount: Math.floor(arr.length / 12),
        byteSize: arr.byteLength,
        refCount: 1
      };
      this.geometries.set(geomKey, rec);
      return rec;
    }

    invalidateScene(sceneId) {
      let count = 0;
      for (const [k, v] of this.scenes.entries()) {
        if (v.scene_id === sceneId) {
          this._disposeEntry(v);
          this.scenes.delete(k);
          this.stats.invalidations++;
          count++;
        }
      }
      return count;
    }

    clear() {
      for (const v of this.scenes.values()) this._disposeEntry(v);
      this.scenes.clear();
      this.geometries.clear();
      this.stats.invalidations++;
    }

    _disposeEntry(entry) {
      if (!entry || !entry.sceneObj || !entry.sceneObj.P) return;
      const P = entry.sceneObj.P;
      const g = P.g;
      if (!g) return;
      try {
        if (P.vao) g.deleteVertexArray(P.vao);
        if (P.tC) g.deleteTexture(P.tC);
        if (P.tN) g.deleteTexture(P.tN);
        if (P.tA) g.deleteTexture(P.tA);
        if (P.rbD) g.deleteRenderbuffer(P.rbD);
        if (P.fb) g.deleteFramebuffer(P.fb);
      } catch (_) {}
    }

    getMetrics() {
      let totalSceneBytes = 0;
      let totalGeomBytes = 0;
      for (const s of this.scenes.values()) totalSceneBytes += s.byteSize || 0;
      for (const g of this.geometries.values()) totalGeomBytes += g.byteSize || 0;
      return {
        cached_scenes: this.scenes.size,
        cached_geometries: this.geometries.size,
        total_scene_bytes: totalSceneBytes,
        total_geometry_bytes: totalGeomBytes,
        hits: this.stats.hits,
        misses: this.stats.misses,
        invalidations: this.stats.invalidations,
        geometry_reuse: this.stats.geometryReuse
      };
    }
  }

  NS.StageCache = StageCache;
  NS.defaultCache = new StageCache(24);
})(typeof window !== 'undefined' ? window : globalThis);
