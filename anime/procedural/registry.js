// PROCEDURAL ASSET REGISTRY — QUẢN LÝ TOÀN BỘ GENERATOR, VALIDATION & GEOMETRY CACHE (Phase 3)
// Độc lập với cốt truyện và từng tập phim; tích hợp thẳng với StageCache (P2) và Validator (P1).
(function (root) {
  const NS = root.ProceduralAssetFactory || (root.ProceduralAssetFactory = {});

  const GEN_ID_RE = /^[a-z][a-z0-9_.-]{1,63}$/;
  const SEMVER_RE = /^\d+\.\d+\.\d+$/;

  function canonicalizeParams(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(canonicalizeParams);
    const sorted = {};
    for (const k of Object.keys(obj).sort()) sorted[k] = canonicalizeParams(obj[k]);
    return sorted;
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ('00000000' + h.toString(16)).slice(-8);
  }

  class ProceduralAssetRegistry {
    constructor() {
      this.generators = new Map();
      this.localCache = new Map(); // cache local geometry (vertices + shadowBoxes + bounds + anchors)
      this.stats = { builds: 0, cacheHits: 0, cacheMisses: 0, totalBuildMs: 0 };
    }

    register(def) {
      if (!def || typeof def !== 'object') throw new Error('Generator definition must be an object.');
      if (!def.generator_id || !GEN_ID_RE.test(def.generator_id)) {
        throw new Error(`Invalid generator_id: "${def.generator_id}"`);
      }
      if (!def.version || !SEMVER_RE.test(def.version)) {
        throw new Error(`Invalid generator version for "${def.generator_id}": "${def.version}"`);
      }
      if (this.generators.has(def.generator_id)) {
        throw new Error(`Duplicate generator_id: "${def.generator_id}"`);
      }
      if (typeof def.buildGeometry !== 'function') {
        throw new Error(`Generator "${def.generator_id}" must implement buildGeometry(L, params, materials).`);
      }
      this.generators.set(def.generator_id, {
        generator_id: def.generator_id,
        version: def.version,
        category: def.category || 'prop',
        description: def.description || '',
        defaultParams: def.defaultParams || {},
        paramSchema: def.paramSchema || {},
        lod: def.lod || { high: 1.0, medium: 0.7, low: 0.4 },
        validateParams: typeof def.validateParams === 'function' ? def.validateParams : null,
        buildMaterials: typeof def.buildMaterials === 'function' ? def.buildMaterials : (() => ({})),
        buildGeometry: def.buildGeometry,
        buildAnchors: typeof def.buildAnchors === 'function' ? def.buildAnchors : (() => [])
      });
      return this;
    }

    has(generatorId) {
      return this.generators.has(generatorId);
    }

    get(generatorId) {
      return this.generators.get(generatorId) || null;
    }

    list(category) {
      const all = [...this.generators.values()];
      return category ? all.filter(g => g.category === category) : all;
    }

    listIds() {
      return [...this.generators.keys()];
    }

    // Kiểm tra tham số đầu vào so với paramSchema & validateParams của generator
    validateParameters(generatorId, rawParams = {}) {
      const gen = this.generators.get(generatorId);
      if (!gen) {
        return { ok: false, errors: [{ code: 'UNKNOWN_GENERATOR', message: `Unknown generator_id: "${generatorId}"` }] };
      }
      if (rawParams !== null && rawParams !== undefined && (typeof rawParams !== 'object' || Array.isArray(rawParams))) {
        return { ok: false, errors: [{ code: 'INVALID_PARAMS_TYPE', message: 'Generator parameters must be an object.' }] };
      }
      const merged = { ...gen.defaultParams, ...(rawParams || {}) };
      const errors = [];

      for (const [k, rule] of Object.entries(gen.paramSchema)) {
        const val = merged[k];
        if (val === undefined) {
          if (rule.required) errors.push({ code: 'MISSING_PARAM', param: k, message: `Missing required param "${k}"` });
          continue;
        }
        if (rule.type === 'number') {
          if (typeof val !== 'number' || !Number.isFinite(val)) {
            errors.push({ code: 'INVALID_PARAM_TYPE', param: k, message: `Param "${k}" must be a finite number.` });
          } else {
            if (rule.min !== undefined && val < rule.min) errors.push({ code: 'PARAM_OUT_OF_RANGE', param: k, message: `Param "${k}" (${val}) < min (${rule.min}).` });
            if (rule.max !== undefined && val > rule.max) errors.push({ code: 'PARAM_OUT_OF_RANGE', param: k, message: `Param "${k}" (${val}) > max (${rule.max}).` });
          }
        } else if (rule.type === 'string') {
          if (typeof val !== 'string') errors.push({ code: 'INVALID_PARAM_TYPE', param: k, message: `Param "${k}" must be a string.` });
          else if (rule.enum && !rule.enum.includes(val)) errors.push({ code: 'INVALID_PARAM_ENUM', param: k, message: `Param "${k}" ("${val}") not in [${rule.enum.join(', ')}].` });
        } else if (rule.type === 'boolean') {
          if (typeof val !== 'boolean') errors.push({ code: 'INVALID_PARAM_TYPE', param: k, message: `Param "${k}" must be a boolean.` });
        }
      }

      if (gen.validateParams) {
        const customErrs = gen.validateParams(merged);
        if (Array.isArray(customErrs)) errors.push(...customErrs);
      }

      return { ok: errors.length === 0, errors, normalizedParams: merged };
    }

    makeCacheKey(generatorId, version, normalizedParams, materialRevision = '1') {
      const canonical = JSON.stringify(canonicalizeParams(normalizedParams || {}));
      return `${generatorId}@${version}::m${materialRevision}::${hashString(canonical)}`;
    }

    // Build tài sản (hoặc lấy từ cache) — trả về { vertices, shadowBoxes, vertexCount, triangleCount, bounds, dimensions, pivot, localAnchors, materials, cacheKey, fromCache, buildMs }
    buildAsset(generatorId, rawParams = {}, opts = {}) {
      const gen = this.generators.get(generatorId);
      if (!gen) {
        throw new Error(`UNKNOWN_GENERATOR: Generator "${generatorId}" is not registered.`);
      }
      if (opts.expectedVersion && opts.expectedVersion !== gen.version) {
        const majExp = String(opts.expectedVersion).split('.')[0];
        const majAct = String(gen.version).split('.')[0];
        if (majExp !== majAct) {
          throw new Error(`INCOMPATIBLE_GENERATOR_VERSION: "${generatorId}" requires major v${majExp}, registered v${gen.version}.`);
        }
      }

      const check = this.validateParameters(generatorId, rawParams);
      if (!check.ok) {
        throw new Error(`INVALID_GENERATOR_PARAMS (${generatorId}): ${check.errors.map(e => e.message).join('; ')}`);
      }

      const params = check.normalizedParams;
      const matRev = String(opts.materialRevision || '1');
      const cacheKey = this.makeCacheKey(generatorId, gen.version, params, matRev);

      if (!opts.bypassCache && this.localCache.has(cacheKey)) {
        this.stats.cacheHits++;
        const cached = this.localCache.get(cacheKey);
        return { ...cached, fromCache: true };
      }

      this.stats.cacheMisses++;
      this.stats.builds++;
      const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();

      const matLib = opts.materialLibrary || NS.materials;
      const materials = gen.buildMaterials(params, matLib);
      const L = NS.createLocalLuoi();
      gen.buildGeometry(L, params, materials);

      const vertices = Float32Array.from(L.v);
      const shadowBoxes = L.b.map(b => [[...b[0]], [...b[1]]]);
      const bounds = NS.computeVerticesBounds(vertices);
      const customAnchors = gen.buildAnchors(params, bounds) || [];
      const localAnchors = NS.buildStandardAnchors(bounds, customAnchors);
      const vertexCount = Math.floor(vertices.length / 12);
      const triangleCount = Math.floor(vertexCount / 3);
      const buildMs = Number(((typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - t0).toFixed(3));
      this.stats.totalBuildMs = Number((this.stats.totalBuildMs + buildMs).toFixed(3));

      // Đồng bộ vào StageCache (P2) nếu có sẵn
      const stageCache = opts.stageCache || (root.StageEngine && root.StageEngine.defaultCache);
      if (stageCache && typeof stageCache.getOrBuildGeometry === 'function') {
        stageCache.getOrBuildGeometry(cacheKey, () => vertices);
      }

      const result = {
        generator_id: generatorId,
        version: gen.version,
        category: gen.category,
        cacheKey,
        params,
        materials,
        vertices,
        shadowBoxes,
        vertexCount,
        triangleCount,
        byteSize: vertices.byteLength,
        bounds,
        dimensions: { width: bounds.size.x, height: bounds.size.y, depth: bounds.size.z },
        pivot: { x: 0, y: 0, z: 0 },
        localAnchors,
        lod: gen.lod,
        buildMs,
        fromCache: false
      };

      if (!opts.bypassCache) {
        this.localCache.set(cacheKey, result);
      }
      return result;
    }

    invalidate(generatorId) {
      if (!generatorId) {
        const n = this.localCache.size;
        this.localCache.clear();
        return n;
      }
      let removed = 0;
      for (const key of [...this.localCache.keys()]) {
        if (key.startsWith(`${generatorId}@`)) {
          this.localCache.delete(key);
          removed++;
        }
      }
      return removed;
    }

    getMetrics() {
      let totalBytes = 0, totalVerts = 0, totalTris = 0;
      for (const item of this.localCache.values()) {
        totalBytes += item.byteSize || 0;
        totalVerts += item.vertexCount || 0;
        totalTris += item.triangleCount || 0;
      }
      return {
        registered_generators: this.generators.size,
        cached_assets: this.localCache.size,
        cache_hits: this.stats.cacheHits,
        cache_misses: this.stats.cacheMisses,
        total_builds: this.stats.builds,
        total_build_ms: this.stats.totalBuildMs,
        cached_vertices: totalVerts,
        cached_triangles: totalTris,
        cached_bytes: totalBytes
      };
    }
  }

  NS.ProceduralAssetRegistry = ProceduralAssetRegistry;
  NS.registry = new ProceduralAssetRegistry();
})(typeof window !== 'undefined' ? window : globalThis);
