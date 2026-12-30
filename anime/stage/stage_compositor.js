// STAGE COMPOSITOR — ĐIỀU PHỐI RENDER WEBGL2 (PHONG + NGUOI3D SHARED DEPTH) & METRICS (Phase 2)
// Không tạo WebGL2 context mới; tái sử dụng hoàn toàn KN.N (Nguoi3D) + Phong với pixel-level occlusion qua S.P.tN.
(function (root) {
  const NS = root.StageEngine || (root.StageEngine = {});

  // Tạo hoặc lấy đối tượng Scene S (tương thích hoàn toàn với veCanh) từ Stage + Cache
  function acquireStageSceneObject(stage, opts = {}) {
    const cache = opts.cache || NS.defaultCache;
    const cached = cache && cache.getScene(stage.scene_id, stage.revision, stage.signature);
    if (cached && cached.sceneObj && !opts.forceRebuild) {
      return cached.sceneObj;
    }

    const LuoiCls = typeof Luoi === 'function' ? Luoi : root.Luoi;
    const PhongCls = typeof Phong === 'function' ? Phong : root.Phong;
    const Nguoi3DCls = typeof Nguoi3D === 'function' ? Nguoi3D : root.Nguoi3D;
    if (typeof LuoiCls !== 'function' || typeof PhongCls !== 'function' || typeof Nguoi3DCls !== 'function') {
      return null;
    }
    const W_ = typeof W === 'number' ? W : (root.W || 1080);
    const H_ = typeof H === 'number' ? H : (root.H || 1920);
    const aoNguoiFn = typeof aoNguoi === 'function' ? aoNguoi : root.aoNguoi;
    const cvsFn = typeof cvs === 'function' ? cvs : root.cvs;
    let knRef = root.KN;
    try { if (KN) knRef = KN; } catch (_) {}
    if (!knRef) {
      knRef = {
        N: new Nguoi3DCls(W_, H_),
        ao: typeof aoNguoiFn === 'function' ? { nam: aoNguoiFn(0), nam_balo: aoNguoiFn(1), nam_lam: aoNguoiFn(0) } : {}
      };
      try { KN = knRef; } catch (_) {}
      root.KN = knRef;
    }

    const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const L = new LuoiCls();
    const built = NS.populateLuoiFromStage(L, stage, opts);

    const at = typeof cvsFn === 'function' ? cvsFn(512, 512) : document.createElement('canvas');
    if (!at.width) { at.width = 512; at.height = 512; }
    const gAt = at.getContext('2d');
    if (gAt) {
      gAt.fillStyle = '#ffffff';
      gAt.fillRect(0, 0, at.width, at.height);
    }

    const buoi = stage.time_of_day === 'night' || stage.time_of_day === 'indoor_night'
      ? 'dem'
      : (stage.time_of_day === 'evening' || stage.time_of_day === 'afternoon' ? 'chieu' : 'sang');

    const P = new PhongCls(knRef.N, L, at, opts.lightPos || [0.5, 4.2, 1.5]);
    const sceneObj = {
      id: stage.scene_id,
      ten: stage.location_id,
      b: buoi,
      ngoaiTroi: stage.outdoor ? 1 : 0,
      troi: stage.outdoor ? 1 : 0,
      bongDat: 1,
      vat: L.b,
      P,
      stage,
      _stageMetrics: {
        drawnObjects: built.drawnObjects,
        vertexCount: built.vertexCount,
        byteSize: L.v.length * 4,
        buildMs: Number(((typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - t0).toFixed(3))
      }
    };

    if (cache) {
      cache.setScene(stage.scene_id, stage.revision, stage.signature, {
        stage,
        sceneObj,
        meshVertexCount: built.vertexCount,
        byteSize: L.v.length * 4,
        buildMs: sceneObj._stageMetrics.buildMs
      });
    }
    return sceneObj;
  }

  // Render một frame 2.5D từ Stage + Camera + Actors qua pipeline veCanh() hiện có (shared depth S.P.tN)
  function renderStageFrame(stage, g, cam, actors, t, opts = {}) {
    const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const sceneObj = acquireStageSceneObject(stage, opts);
    if (!sceneObj || typeof root.veCanh !== 'function') {
      return { rendered: false, reason: 'renderer_unavailable' };
    }

    // Cập nhật vị trí dynamic actors vào stage để phân tích occlusion chính xác
    for (const n of actors) {
      if (n && n.p && n.d && n.d.vt) {
        NS.updateDynamicActor(stage, n.p.ten, { x: n.d.vt[0], y: n.d.vt[1], z: n.d.vt[2] }, n.d.yaw || 0, n.d.sc || 1);
      }
    }

    // Gọi veCanh() hiện có: Phong render ra S.P.tN -> khởi tạo Shared Multi-Actor Depth Buffer -> Nguoi3D raymarch & merge depth!
    root.veCanh(sceneObj, g, cam, actors, t, {
      vien: opts.vien || 5,
      vienNen: opts.vienNen || 2,
      mo: opts.mo || cam.dof_blur || 0,
      giu: opts.giu,
      preserveOrder: !!opts.preserveOrder
    });

    // Render các đạo cụ di động từ ActionEngine (P5) dùng Shared Multi-Actor Depth Buffer (P7.1) + Frustum Culling (P7.3)
    let renderedDynamicProps = 0, culledDynamicProps = 0, propVboUploads = 0, propGlFinish = 0, propPerMs = {}, propFallbackCount = 0;
    const AE = root.ActionEngine;
    if (AE && typeof AE.renderDynamicProps === 'function' && opts.actionFrame) {
      const rp = AE.renderDynamicProps(opts.actionFrame, sceneObj, g, cam, opts.lightRig, {
        vien: opts.vien || 4.5,
        propIds: opts.dynamicPropIds
      });
      renderedDynamicProps = rp.rendered;
      culledDynamicProps = rp.culled || 0;
      propVboUploads = rp.vboUploads;
      propGlFinish = rp.glFinishCalls || 0;
      propPerMs = rp.perPropMs || {};
      propFallbackCount = rp.fallbackCount || 0;
    }

    // Render các động vật độc lập (AnimalFactory P4) dùng Shared Multi-Actor Depth Buffer + sắp xếp khoảng cách camera 3D
    let renderedAnimals = 0, culledAnimals = 0;
    const AF = root.AnimalFactory;
    if (AF && AF.registry && Array.isArray(opts.animals) && opts.animals.length) {
      const distSqA = an => {
        const p = (an.transform && an.transform.position) || { x: 0, y: 0, z: 0 };
        const dx = p.x - (cam.x || 0), dy = p.y - (cam.y || 0), dz = p.z - (cam.z || 0);
        return dx * dx + dy * dy + dz * dz;
      };
      const sortedAnimals = [...opts.animals].sort((a, b) => distSqA(b) - distSqA(a));
      for (const an of sortedAnimals) {
        const evaluated = an.vertices ? an : AF.registry.evaluateAnimal(an, t, an.poseOpts || {});
        if (AF.registry.renderAnimal(evaluated, sceneObj, g, cam, opts.lightRig, { vien: opts.vien || 4.5 })) {
          renderedAnimals++;
        } else {
          culledAnimals++;
        }
      }
    }

    const renderMs = Number(((typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - t0).toFixed(3));
    const numActors = actors.length;
    let knRefM = root.KN; try { if (KN) knRefM = KN; } catch (_) {}
    const metrics = {
      scene_id: stage.scene_id,
      objects: stage.entities.length,
      static_objects: stage.static_count,
      dynamic_objects: numActors + renderedAnimals + renderedDynamicProps,
      culled_objects: culledDynamicProps + culledAnimals,
      shared_depth_enabled: !!(knRefM && knRefM.N && knRefM.N._sharedDepthActive),
      draw_calls: 2 + numActors * 3 + renderedAnimals * 2 + renderedDynamicProps * 2,
      vbo_uploads: renderedAnimals + propVboUploads,
      gl_finish_calls: 0,
      dynamic_prop_fallback_count: propFallbackCount,
      per_prop_ms: propPerMs,
      framebuffers: 5,
      render_passes: 2 + numActors * 3 + renderedAnimals * 2 + renderedDynamicProps * 2,
      build_ms: sceneObj._stageMetrics.buildMs,
      render_ms: renderMs,
      mesh_vertices: sceneObj._stageMetrics.vertexCount,
      cache: (opts.cache || NS.defaultCache).getMetrics()
    };
    return { rendered: true, sceneObj, metrics };
  }

  NS.acquireStageSceneObject = acquireStageSceneObject;
  NS.renderStageFrame = renderStageFrame;
})(typeof window !== 'undefined' ? window : globalThis);
