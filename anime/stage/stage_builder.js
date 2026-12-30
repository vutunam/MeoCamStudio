// STAGE BUILDER — CHUYỂN TIMELINE IR / CANONICAL IR -> 2.5D STAGE & PROCEDURAL LUOI (Phase 2)
// Độc lập series: không hardcode khu phố Bo; dựng mọi thực thể từ khai báo IR (category, type, transform, dimensions, material).
(function (root) {
  const NS = root.StageEngine || (root.StageEngine = {});

  function inferLayer(ent, stageMeta) {
    if (ent.layer_role && ['background', 'interaction_stage', 'foreground'].includes(ent.layer_role)) {
      return ent.layer_role;
    }
    if (stageMeta) {
      if (Array.isArray(stageMeta.foreground) && stageMeta.foreground.includes(ent.id)) return 'foreground';
      if (Array.isArray(stageMeta.background) && stageMeta.background.includes(ent.id)) return 'background';
      if (Array.isArray(stageMeta.interaction_stage) && stageMeta.interaction_stage.includes(ent.id)) return 'interaction_stage';
    }
    if (ent.kind === 'character' || ent.kind === 'animal' || ent.kind === 'prop') return 'interaction_stage';
    const cat = ent.category || '';
    if (['background', 'neighborhood', 'building', 'street'].includes(cat)) return 'background';
    return 'interaction_stage';
  }

  // Duyệt cây environment phân cấp (Local -> Parent -> World) để đưa tất cả node vào Stage
  function flattenEnvironments(envList, parentWorldTr, stageMeta, outEntities, outAnchors) {
    if (!Array.isArray(envList)) return;
    for (const env of envList) {
      const localTr = NS.normalizeTransform(env.transform);
      const worldTr = parentWorldTr ? NS.composeTransform(parentWorldTr, localTr) : localTr;
      const dim = NS.normalizeDimensions(env.dimensions, { width: 2, height: 2, depth: 2 });
      const bounds = NS.computeWorldBounds(worldTr, dim);
      const id = env.environment_id;
      const layer = inferLayer({ id, kind: 'environment', category: env.category, layer_role: env.parameters && env.parameters.layer_role }, stageMeta);

      const ent = {
        id,
        name: env.name || id,
        kind: 'environment',
        category: env.category || 'building',
        generator_id: env.generator_id,
        generator_version: env.generator_version,
        layer,
        static: true,
        can_occlude: env.parameters && env.parameters.can_occlude !== undefined ? !!env.parameters.can_occlude : true,
        local_transform: localTr,
        world_transform: worldTr,
        dimensions: dim,
        bounds,
        pivot: { x: 0, y: 0, z: 0 },
        material: env.material || {},
        parameters: env.parameters || {},
        anchors: []
      };

      // Nếu generator tồn tại trong ProceduralAssetFactory -> dựng geometry thực & đồng bộ bounds + anchors
      const PAF = root.ProceduralAssetFactory;
      if (PAF && typeof PAF.resolveEntityAsset === 'function') {
        const res = PAF.resolveEntityAsset(ent);
        ent.assetResolution = res;
        if (res.ok && res.status === 'resolved' && res.asset) {
          ent.proceduralAsset = res.asset;
          ent.dimensions = res.asset.dimensions;
          ent.bounds = NS.computeWorldBounds(worldTr, res.asset.dimensions, res.asset.pivot);
          const worldAncs = PAF.transformAnchorsToWorld(res.asset.localAnchors, worldTr);
          for (const wa of worldAncs) {
            ent.anchors.push(wa);
            if (wa && wa.anchor_id) outAnchors.set(`${id}.${wa.anchor_id}`, wa);
          }
        }
      }

      if (Array.isArray(env.anchors)) {
        for (const a of env.anchors) {
          const resolved = NS.resolveAnchorWorld(a, worldTr);
          if (resolved) {
            ent.anchors.push(resolved);
            if (resolved.anchor_id) outAnchors.set(resolved.anchor_id, resolved);
          }
        }
      }

      outEntities.push(ent);
      if (Array.isArray(env.children) && env.children.length) {
        flattenEnvironments(env.children, worldTr, stageMeta, outEntities, outAnchors);
      }
    }
  }

  // Xây dựng Stage từ Timeline IR (TL_) + sceneIndex (tương thích cả Episode V2 và Legacy TL_)
  function buildStageFromTimeline(tl, sceneIndex = 0, opts = {}) {
    const tStart = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const cache = opts.cache || NS.defaultCache;
    const ir = (tl && (tl.canonicalIR || tl.ir)) || null;
    const tlScene = tl && tl.canh ? tl.canh[sceneIndex] : null;
    const irScene = ir && ir.scenes ? ir.scenes[sceneIndex] : null;
    const sceneId = (irScene && irScene.scene_id) || (tlScene && `${tlScene.id}_s${sceneIndex}`) || `scene_${sceneIndex}`;
    const revision = String(opts.revision || (ir && ir.render_metadata && ir.render_metadata.source_hash) || '1');

    const stageMeta = (tl && tl.stageLayers && tl.stageLayers[sceneIndex] && tl.stageLayers[sceneIndex].stage)
      || (irScene && irScene.stage)
      || { background: [], interaction_stage: [], foreground: [] };

    const signature = JSON.stringify({
      sceneId,
      location: (irScene && irScene.location_id) || (tlScene && tlScene.id) || '',
      stageMeta,
      props: (irScene && irScene.props || []).map(p => [p.prop_id, p.owner_id, p.transform && p.transform.position]),
      envs: (ir && ir.assets && ir.assets.environments || []).map(e => e.environment_id)
    });

    if (!opts.bypassCache && cache) {
      const hit = cache.getScene(sceneId, revision, signature);
      if (hit && hit.stage) return hit.stage;
    }

    const entities = [];
    const entityMap = new Map();
    const anchorMap = new Map();
    const layers = { background: [], interaction_stage: [], foreground: [] };
    const solidBounds = [];

    // 1. Location anchors & world bounds
    let loc = null;
    if (ir && ir.world && Array.isArray(ir.world.locations) && irScene) {
      loc = ir.world.locations.find(l => l.location_id === irScene.location_id) || null;
    }
    const locWorldTr = loc ? NS.normalizeTransform(loc.transform) : NS.normalizeTransform();
    if (loc && Array.isArray(loc.anchors)) {
      for (const a of loc.anchors) {
        const res = NS.resolveAnchorWorld(a, locWorldTr);
        if (res && res.anchor_id) anchorMap.set(res.anchor_id, res);
      }
    }

    // 2. Environments (từ IR assets.environments, lọc theo stageMeta nếu có khai báo)
    const referencedStageIds = new Set([
      ...(stageMeta.background || []),
      ...(stageMeta.interaction_stage || []),
      ...(stageMeta.foreground || [])
    ]);
    if (ir && ir.assets && Array.isArray(ir.assets.environments)) {
      const allEnvs = [];
      flattenEnvironments(ir.assets.environments, null, stageMeta, allEnvs, anchorMap);
      for (const ent of allEnvs) {
        if (!referencedStageIds.size || referencedStageIds.has(ent.id) || ent.layer === 'background' || ent.layer === 'foreground') {
          entities.push(ent);
        }
      }
    }

    // 3. World Props (từ TL_.worldProps hoặc irScene.props)
    const propAssetMap = new Map();
    if (ir && ir.assets && Array.isArray(ir.assets.props)) {
      for (const pa of ir.assets.props) propAssetMap.set(pa.prop_id, pa);
    }
    const sceneProps = (tl && Array.isArray(tl.worldProps) && tl.worldProps.filter(p => p.scene_index === sceneIndex))
      || (irScene && irScene.props)
      || [];
    for (const sp of sceneProps) {
      // Đạo cụ đang trên tay nhân vật không dựng vào static mesh môi trường
      if (sp.owner_id) continue;
      const asset = propAssetMap.get(sp.prop_id) || {};
      const worldTr = NS.normalizeTransform(sp.transform || asset.transform);
      const dim = NS.normalizeDimensions(sp.dimensions || asset.dimensions, { width: 0.5, height: 0.5, depth: 0.5 });
      const bounds = NS.computeWorldBounds(worldTr, dim);
      const id = sp.prop_id;
      const layer = inferLayer({ id, kind: 'prop', layer_role: sp.layer_role }, stageMeta);
      const ent = {
        id,
        name: sp.name || asset.name || id,
        kind: 'prop',
        type: sp.type || asset.type || 'box',
        generator_id: asset.generator_id || 'mesh_prop_v1',
        generator_version: asset.generator_version,
        fallback_asset_id: asset.fallback_asset_id,
        layer,
        static: true,
        can_occlude: true,
        local_transform: worldTr,
        world_transform: worldTr,
        dimensions: dim,
        bounds,
        pivot: { x: 0, y: 0, z: 0 },
        material: asset.material_spec || {},
        geometry_spec: asset.geometry_spec || {},
        parameters: asset.parameters || {},
        state: sp.state || asset.state || {},
        anchors: []
      };
      const PAF = root.ProceduralAssetFactory;
      if (PAF && typeof PAF.resolveEntityAsset === 'function') {
        const res = PAF.resolveEntityAsset(ent);
        ent.assetResolution = res;
        if (res.ok && res.status === 'resolved' && res.asset) {
          ent.proceduralAsset = res.asset;
          ent.dimensions = res.asset.dimensions;
          ent.bounds = NS.computeWorldBounds(worldTr, res.asset.dimensions, res.asset.pivot);
          const worldAncs = PAF.transformAnchorsToWorld(res.asset.localAnchors, worldTr);
          for (const wa of worldAncs) {
            ent.anchors.push(wa);
            if (wa && wa.anchor_id) anchorMap.set(`${id}.${wa.anchor_id}`, wa);
          }
        }
      }
      for (const pt of [...(asset.interaction_points || []), ...(asset.grip_points || [])]) {
        const res = NS.resolveAnchorWorld(pt, worldTr);
        if (res) {
          ent.anchors.push(res);
          if (res.anchor_id) anchorMap.set(res.anchor_id, res);
        }
      }
      entities.push(ent);
    }

    // 4. Characters (dynamic actors từ TL_.canh[sceneIndex].P hoặc irScene.actors)
    const charAssetMap = new Map();
    if (ir && ir.assets && Array.isArray(ir.assets.characters)) {
      for (const ca of ir.assets.characters) charAssetMap.set(ca.character_id, ca);
    }
    const actorSource = (irScene && irScene.actors) || (tlScene && tlScene.P ? Object.values(tlScene.P).map(p => ({
      character_id: p.ten,
      name: p.displayName || p.ten,
      transform: { position: { x: p.cho.x, y: 0, z: p.cho.z }, rotation: { x: 0, y: p.huong || 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      offscreen: !!p.offscreen
    })) : []);

    for (const a of actorSource) {
      const ca = charAssetMap.get(a.character_id) || {};
      const worldTr = NS.normalizeTransform(a.transform || ca.default_transform, { x: 0, y: 0, z: 3 });
      const dim = NS.normalizeDimensions(ca.dimensions, { width: 0.56, height: 1.72, depth: 0.36 });
      const bounds = NS.computeWorldBounds(worldTr, dim);
      entities.push({
        id: a.character_id,
        name: a.name || ca.name || a.character_id,
        kind: 'character',
        layer: 'interaction_stage',
        static: false,
        can_occlude: true,
        offscreen: !!a.offscreen,
        local_transform: worldTr,
        world_transform: worldTr,
        dimensions: dim,
        bounds,
        pivot: { x: 0, y: 0, z: 0 }
      });
    }

    // 5. Animals (từ TL_.animals hoặc irScene.animals — sẵn sàng cho P4)
    const sceneAnimals = (irScene && irScene.animals) || (tl && Array.isArray(tl.animals) ? tl.animals.filter(x => x.scene_index === sceneIndex && !x.action_id) : []);
    for (const an of sceneAnimals) {
      const worldTr = NS.normalizeTransform(an.transform, { x: 0, y: 0, z: 2.8 });
      const dim = { width: 0.42, height: 0.48, depth: 0.72 };
      const bounds = NS.computeWorldBounds(worldTr, dim);
      entities.push({
        id: an.animal_id,
        name: an.name || an.animal_id,
        kind: 'animal',
        species: an.species || 'dog',
        layer: 'interaction_stage',
        static: false,
        can_occlude: true,
        local_transform: worldTr,
        world_transform: worldTr,
        dimensions: dim,
        bounds,
        pivot: { x: 0, y: 0, z: 0 }
      });
    }

    for (const ent of entities) {
      entityMap.set(ent.id, ent);
      const bucket = layers[ent.layer] || layers.interaction_stage;
      bucket.push(ent);
      if (ent.static && ent.can_occlude && ent.layer !== 'background') {
        solidBounds.push(ent.bounds);
      }
    }

    const buildMs = Number(((typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - tStart).toFixed(3));
    const stage = {
      stage_version: '2.0.0',
      scene_id: sceneId,
      scene_index: sceneIndex,
      revision,
      signature,
      location_id: (irScene && irScene.location_id) || (tlScene && tlScene.id) || 'default',
      kho_id: (tlScene && tlScene.id) || (loc && loc.fallback_location_id) || 'vp_lam_viec',
      time_of_day: (irScene && irScene.time_of_day) || (ir && ir.world && ir.world.time_of_day) || 'morning',
      outdoor: loc ? !!loc.outdoor : true,
      coordinate_system: NS.COORDINATE_SYSTEM,
      entities,
      entityMap,
      anchorMap,
      layers,
      solidBounds,
      static_count: entities.filter(e => e.static).length,
      dynamic_count: entities.filter(e => !e.static).length,
      build_ms: buildMs
    };

    if (cache) {
      cache.setScene(sceneId, revision, signature, {
        stage,
        meshVertexCount: 0,
        byteSize: entities.length * 512,
        buildMs
      });
    }
    return stage;
  }

  // Cập nhật transform động của nhân vật theo thời gian t (không dựng lại static stage)
  function updateDynamicActor(stage, actorId, position, yaw = 0, scale = 1) {
    if (!stage || !stage.entityMap) return null;
    const ent = stage.entityMap.get(actorId);
    if (!ent) return null;
    const tr = {
      position: NS.vec3(position),
      rotation: { x: 0, y: yaw, z: 0 },
      scale: { x: scale, y: scale, z: scale }
    };
    ent.local_transform = tr;
    ent.world_transform = tr;
    ent.bounds = NS.computeWorldBounds(tr, ent.dimensions, ent.pivot);
    return ent;
  }

  // Sinh hình học procedural vào Luoi (phong.js) cho tất cả thực thể tĩnh của Stage
  // Cho phép Phong xuất S.P.tN depth texture chính xác ở mọi vật thể Background / Interaction Stage / Foreground!
  function populateLuoiFromStage(L, stage, opts = {}) {
    if (!L || !stage) return { drawnObjects: 0, vertexCount: 0, proceduralObjects: 0, missingGenerators: [] };
    const startVerts = L.v.length;
    let drawnObjects = 0;
    let proceduralObjects = 0;
    const missingGenerators = [];
    const PAF = root.ProceduralAssetFactory;

    // 1. Mặt đất / đường phố mặc định CHỈ vẽ khi scene chưa tự khai báo procedural_street_road_v1
    const hasCustomRoad = stage.entities.some(e => e.generator_id === 'procedural_street_road_v1');
    if (opts.includeGround !== false && stage.outdoor && !hasCustomRoad) {
      L.hop(-14, -0.06, -2, 14, 0, 26, '#c7c2b8', 11);   // mặt vỉa hè lát gạch
      L.hop(-16, -0.08, 6.2, 16, -0.01, 14.5, '#595d69', 1); // lòng đường nhựa
      L.hop(-16, -0.02, 6.0, 16, 0.04, 6.25, '#d6d2c8', 1);  // bó vỉa hè
      drawnObjects += 3;
    }

    for (const ent of stage.entities) {
      if (!ent.static) continue;

      // Ưu tiên tuyệt đối geometry chi tiết từ ProceduralAssetFactory (Phase 3)
      if (ent.proceduralAsset && PAF && typeof PAF.appendTransformedGeometry === 'function') {
        PAF.appendTransformedGeometry(L, ent.proceduralAsset.vertices, ent.proceduralAsset.shadowBoxes, ent.world_transform);
        drawnObjects++;
        proceduralObjects++;
        continue;
      }
      if (ent.assetResolution && ent.assetResolution.status === 'missing_generator') {
        missingGenerators.push({ entity_id: ent.id, generator_id: ent.generator_id, error: ent.assetResolution.error });
        if (opts.strictGenerators) {
          throw new Error(ent.assetResolution.error);
        }
        continue;
      }
      const b = ent.bounds;
      const mat = ent.material || {};
      const color = mat.color || mat.primary_color || '#c89b6e';
      const accent = mat.accent_color || '#e06d3a';
      const type = (ent.type || ent.category || '').toLowerCase();
      const mCode = Number.isFinite(mat.shader_mat) ? mat.shader_mat : 0;

      if (type === 'food_cart' || type === 'counter') {
        // Quầy hàng: thân tủ dưới + mặt quầy + tủ kính trên + mái che nhỏ
        const hLower = b.min.y + (b.max.y - b.min.y) * 0.68;
        L.hop(b.min.x, b.min.y, b.min.z, b.max.x, hLower, b.max.z, color, 3, { b: 1 });
        L.hop(b.min.x - 0.04, hLower, b.min.z - 0.05, b.max.x + 0.04, hLower + 0.06, b.max.z + 0.04, '#e6e8ec', 0, { b: 1 });
        // Khung tủ kính góc trái để vẫn nhìn thấy nhân vật phía sau quầy
        const midX = b.min.x + (b.max.x - b.min.x) * 0.42;
        L.hop(b.min.x + 0.04, hLower + 0.06, b.min.z + 0.04, midX, b.max.y, b.max.z - 0.04, '#d9eef7', 0);
        // Bảng mặt trước quầy
        L.hop(b.min.x + 0.06, b.min.y + 0.14, b.min.z - 0.015, b.max.x - 0.06, hLower - 0.08, b.min.z, accent, 0);
        drawnObjects++;
      } else if (type === 'table') {
        const topY = b.max.y;
        L.hop(b.min.x, topY - 0.05, b.min.z, b.max.x, topY, b.max.z, color, 3, { b: 1 });
        const legW = 0.045;
        for (const lx of [b.min.x + 0.05, b.max.x - 0.05 - legW]) {
          for (const lz of [b.min.z + 0.05, b.max.z - 0.05 - legW]) {
            L.hop(lx, b.min.y, lz, lx + legW, topY - 0.05, lz + legW, '#5c4636', 3);
          }
        }
        drawnObjects++;
      } else if (type === 'chair' || type === 'stool') {
        const seatY = b.max.y;
        L.hop(b.min.x, seatY - 0.045, b.min.z, b.max.x, seatY, b.max.z, color, 0, { b: 1 });
        const legW = 0.032;
        for (const lx of [b.min.x + 0.02, b.max.x - 0.02 - legW]) {
          for (const lz of [b.min.z + 0.02, b.max.z - 0.02 - legW]) {
            L.hop(lx, b.min.y, lz, lx + legW, seatY - 0.045, lz + legW, color, 0);
          }
        }
        drawnObjects++;
      } else if (type === 'drink' || type === 'cup') {
        const cx = b.center.x, cz = b.center.z;
        const r = Math.min(b.size.x, b.size.z) * 0.45;
        L.tien(cx, b.min.y, cz, [[r * 0.75, 0], [r, b.size.y], [r * 0.85, b.size.y], [0, b.size.y * 0.88]], ['#e8f6ff', '#e8f6ff', '#c98a38', '#c98a38'], 0, { n: 14 });
        drawnObjects++;
      } else if (type === 'food') {
        L.mem(b.center.x, b.center.y, b.center.z, b.size.x * 0.5, b.size.y * 0.5, b.size.z * 0.5, color || '#e09a48', 0, 0.75);
        drawnObjects++;
      } else if (type === 'pole' || type === 'utility_pole') {
        const cx = b.center.x, cz = b.center.z;
        const r = Math.max(0.07, Math.min(b.size.x, b.size.z) * 0.48);
        L.hop(cx - r, b.min.y, cz - r, cx + r, b.max.y, cz + r, color || '#7a7e8a', 1, { b: 1 });
        // Xà ngang đỉnh cột
        L.hop(cx - 0.42, b.max.y - 0.35, cz - 0.05, cx + 0.42, b.max.y - 0.27, cz + 0.05, '#4b505c', 0);
        drawnObjects++;
      } else if (type === 'awning' || type === 'canopy') {
        L.hop(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, color || '#d9483b', 0, { b: 1 });
        drawnObjects++;
      } else if (type === 'vegetation' || type === 'tree' || type === 'branch') {
        const cx = b.center.x, cz = b.center.z;
        if (b.min.y < 0.3 && b.size.y > 1.2) {
          // Thân cây + tán lá
          L.hop(cx - 0.14, b.min.y, cz - 0.14, cx + 0.14, b.min.y + b.size.y * 0.55, cz + 0.14, '#6e4d38', 3);
          L.mem(cx, b.min.y + b.size.y * 0.72, cz, b.size.x * 0.48, b.size.y * 0.32, b.size.z * 0.48, color || '#3d8b4d', 8, 0.75);
        } else {
          // Cành cây tiền cảnh trên cao
          L.hop(b.min.x, b.center.y - 0.04, b.center.z - 0.04, b.max.x, b.center.y + 0.04, b.center.z + 0.04, '#5e402e', 3);
          L.mem(b.center.x, b.center.y, b.center.z, b.size.x * 0.45, b.size.y * 0.42, b.size.z * 0.45, color || '#2f7a42', 8, 0.8);
        }
        drawnObjects++;
      } else if (type === 'building' || type === 'shop' || type === 'neighborhood') {
        // Mặt tiền nhà phố / quán với cửa và viền mái
        L.hop(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, color || '#e8dcc8', mCode || 1, { b: 1 });
        // Biển hiệu phía trên mặt tiền
        const signY0 = Math.min(b.max.y - 0.55, Math.max(b.min.y + 2.1, b.max.y * 0.68));
        if (b.size.y >= 2.2) {
          L.hop(b.min.x + 0.25, signY0, b.min.z - 0.08, b.max.x - 0.25, signY0 + 0.48, b.min.z, accent, 0);
        }
        drawnObjects++;
      } else {
        // Fallback hình hộp chuẩn theo bounds thực
        L.hop(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, color, mCode, { b: ent.can_occlude ? 1 : 0 });
        drawnObjects++;
      }
    }

    return {
      drawnObjects,
      proceduralObjects,
      missingGenerators,
      vertexCount: Math.floor((L.v.length - startVerts) / 12)
    };
  }

  NS.buildStageFromTimeline = buildStageFromTimeline;
  NS.updateDynamicActor = updateDynamicActor;
  NS.populateLuoiFromStage = populateLuoiFromStage;
})(typeof window !== 'undefined' ? window : globalThis);
