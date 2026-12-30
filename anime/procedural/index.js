// PROCEDURAL ASSET FACTORY ENTRYPOINT & GENERATOR RESOLVER (Phase 3)
(function (root) {
  const NS = root.ProceduralAssetFactory || (root.ProceduralAssetFactory = {});
  const LEGACY_GENERATORS = new Set([
    'sdf_humanoid_v1', 'legacy_vai_v1', 'mesh_prop_v1', 'legacy_vat_v1',
    'legacy_kho_v1', 'khuon_room_v1'
  ]);

  // Giải quyết generator cho 1 entity từ Episode JSON / Canonical IR / Stage
  function resolveEntityAsset(entity, opts = {}) {
    if (!entity || !entity.generator_id) {
      return { ok: false, status: 'missing_generator_id', error: 'Entity has no generator_id.' };
    }
    const gid = entity.generator_id;
    if (NS.registry && NS.registry.has(gid)) {
      const mergedParams = {
        ...(entity.parameters || {}),
        ...(entity.geometry_spec || {})
      };
      // Truyền màu từ material_spec nếu generator hỗ trợ tham số màu tương ứng
      if (entity.material && entity.material.color && mergedParams.color === undefined && mergedParams.wall_color === undefined) {
        const defP = NS.registry.get(gid).defaultParams || {};
        if ('wall_color' in defP) mergedParams.wall_color = entity.material.color;
        else if ('body_color' in defP) mergedParams.body_color = entity.material.color;
        else if ('color' in defP) mergedParams.color = entity.material.color;
      }
      if (entity.material && entity.material.accent_color) {
        const defP = NS.registry.get(gid).defaultParams || {};
        if ('accent_color' in defP && mergedParams.accent_color === undefined) mergedParams.accent_color = entity.material.accent_color;
      }
      const asset = NS.registry.buildAsset(gid, mergedParams, {
        expectedVersion: entity.generator_version,
        bypassCache: opts.bypassCache,
        stageCache: opts.stageCache
      });
      return { ok: true, status: 'resolved', asset };
    }
    if (LEGACY_GENERATORS.has(gid) || entity.allow_fallback === true || entity.fallback_asset_id) {
      return { ok: true, status: 'fallback', generator_id: gid, reason: 'Legacy or explicit fallback generator.' };
    }
    return {
      ok: false,
      status: 'missing_generator',
      generator_id: gid,
      error: `Generator "${gid}" is not registered in ProceduralAssetRegistry and fallback is not enabled.`
    };
  }

  NS.VERSION = '3.0.0';
  NS.LEGACY_GENERATORS = LEGACY_GENERATORS;
  NS.resolveEntityAsset = resolveEntityAsset;
})(typeof window !== 'undefined' ? window : globalThis);
