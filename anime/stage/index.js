// STAGE ENGINE ENTRYPOINT (Phase 2)
// Gom toàn bộ API dưới namespace window.StageEngine và cung cấp helper đánh giá đồng bộ Stage + Camera + Occlusion.
(function (root) {
  const NS = root.StageEngine || (root.StageEngine = {});

  function evaluateFrame(tl, sceneIndex, t, opts = {}) {
    const stage = NS.buildStageFromTimeline(tl, sceneIndex, opts);
    const shot = (tl && Array.isArray(tl.shots) && tl.shots.find(s => s.ci === sceneIndex && t >= s.t0 && t < s.t1))
      || (tl && Array.isArray(tl.shots) && tl.shots.find(s => s.ci === sceneIndex))
      || null;

    const cam = NS.evaluateStageCamera(shot && shot.v2Shot ? shot.v2Shot : null, stage, t, opts.fallbackCam);
    const depthOrder = NS.sortEntitiesByDepth(stage.entities, cam);
    const occlusions = {};
    for (const ent of stage.entities) {
      if (ent.kind === 'character') {
        occlusions[ent.id] = NS.analyzeCharacterOcclusion(ent, stage.entities, cam);
      }
    }
    return {
      stage,
      shot,
      camera: cam,
      depthOrder,
      occlusions
    };
  }

  NS.VERSION = '2.0.0';
  NS.evaluateFrame = evaluateFrame;
})(typeof window !== 'undefined' ? window : globalThis);
