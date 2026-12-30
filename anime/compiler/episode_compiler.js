// EPISODE JSON V2 COMPILER -> CANONICAL EPISODE IR (v2.0.0)
// Biên dịch độc lập hoàn toàn với Markdown/docKB(). Xuất Canonical Episode IR thuần dữ liệu (không chứa WebGL/DOM/Canvas).
(function (root) {
  const NS = root.EpisodeEngine || (root.EpisodeEngine = {});
  const CANONICAL_IR_VERSION = '2.0.0';

  function hashStr(s) {
    if (typeof root.bamChuoi === 'function') return root.bamChuoi(s);
    let h = 2166136261 >>> 0;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ('00000000' + h.toString(16)).slice(-8);
  }

  function normVec3(v, def = { x: 0, y: 0, z: 0 }) {
    if (!v || typeof v !== 'object') return { ...def };
    return { x: Number(v.x || 0), y: Number(v.y || 0), z: Number(v.z || 0) };
  }

  function normTransform(tr, defPos = { x: 0, y: 0, z: 3 }) {
    const t = tr || {};
    return {
      position: normVec3(t.position, defPos),
      rotation: normVec3(t.rotation, { x: 0, y: 0, z: 0 }),
      scale: normVec3(t.scale, { x: 1, y: 1, z: 1 })
    };
  }

  function normDimensions(d, def = { width: 0.6, height: 1.7, depth: 0.4 }) {
    if (!d || typeof d !== 'object') return { ...def };
    return { width: Number(d.width), height: Number(d.height), depth: Number(d.depth) };
  }

  function computeBounds(transform, dimensions) {
    const p = transform.position;
    const s = transform.scale;
    const w = (dimensions.width * s.x) / 2;
    const h = dimensions.height * s.y;
    const d = (dimensions.depth * s.z) / 2;
    return {
      min: { x: Number((p.x - w).toFixed(4)), y: Number(p.y.toFixed(4)), z: Number((p.z - d).toFixed(4)) },
      max: { x: Number((p.x + w).toFixed(4)), y: Number((p.y + h).toFixed(4)), z: Number((p.z + d).toFixed(4)) }
    };
  }

  function resolveLipSyncEnabled(dlg) {
    if (dlg.lip_sync_mode === 'enabled') return true;
    if (dlg.lip_sync_mode === 'disabled') return false;
    // Quy tắc bắt buộc: narration & internal_monologue tắt lip-sync; direct_dialogue & offscreen_dialogue bật lip-sync
    if (dlg.type === 'narration' || dlg.type === 'internal_monologue') return false;
    return true;
  }

  function estimateDurationFromText(text, isNarration) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
    return Number(Math.max(0.8, words / (isNarration ? 4.4 : 4.0)).toFixed(3));
  }

  function normalizeEnvHierarchy(env) {
    const tr = normTransform(env.transform, { x: 0, y: 0, z: 3 });
    const dim = normDimensions(env.dimensions, { width: 4, height: 3, depth: 4 });
    return {
      environment_id: env.environment_id,
      name: env.name || env.environment_id,
      category: env.category || 'building',
      generator_id: env.generator_id,
      generator_version: env.generator_version,
      parameters: env.parameters ? JSON.parse(JSON.stringify(env.parameters)) : {},
      transform: tr,
      dimensions: dim,
      bounds: computeBounds(tr, dim),
      anchors: (env.anchors || []).map(a => ({
        anchor_id: a.anchor_id,
        type: a.type,
        transform: normTransform(a.transform, { x: 0, y: 0, z: 0 }),
        metadata: a.metadata ? JSON.parse(JSON.stringify(a.metadata)) : {}
      })),
      material: env.material ? JSON.parse(JSON.stringify(env.material)) : {},
      children: (env.children || []).map(normalizeEnvHierarchy)
    };
  }

  function compileEpisodeV2(input, opts = {}) {
    const validation = NS.validateEpisodeV2(input, opts);
    if (!validation.ok) {
      return { ok: false, validation, canonicalIR: null };
    }
    const rawStr = typeof input === 'string' ? input : JSON.stringify(input);
    const src = validation.parsed;
    const sourceHash = hashStr(rawStr);

    // 1. Metadata
    const meta = {
      schema_version: src.schema_version,
      episode_id: src.episode_id,
      series_id: src.series_id,
      title: src.title,
      description: src.metadata.description || '',
      language: src.metadata.language || 'vi',
      declared_duration: Number(src.metadata.duration),
      fps: Number(src.metadata.fps),
      resolution: { width: src.metadata.resolution.width, height: src.metadata.resolution.height },
      aspect_ratio: `${src.metadata.resolution.width}:${src.metadata.resolution.height}`,
      seed: Number(src.metadata.seed),
      quality_profile: src.metadata.quality_profile,
      style: src.metadata.style || 'doi_thuong',
      coordinate_system: src.metadata.coordinate_system || { x: 'right', y: 'up', z: 'depth_forward', units: 'meters' }
    };

    // 2. Assets (Characters, Animals, Props, Environments)
    const charMap = new Map();
    const characters = src.assets.characters.map(c => {
      const tr = normTransform(c.default_transform, { x: 0, y: 0, z: 3 });
      const dim = normDimensions(c.dimensions, { width: 0.55, height: 1.72, depth: 0.35 });
      const rec = {
        character_id: c.character_id,
        generator_id: c.generator_id,
        generator_version: c.generator_version,
        name: c.name,
        fallback_asset_id: c.fallback_asset_id || null,
        appearance: c.appearance ? JSON.parse(JSON.stringify(c.appearance)) : {},
        body: c.body ? JSON.parse(JSON.stringify(c.body)) : {},
        face: c.face ? JSON.parse(JSON.stringify(c.face)) : {},
        hair: c.hair ? JSON.parse(JSON.stringify(c.hair)) : {},
        eyes: c.eyes ? JSON.parse(JSON.stringify(c.eyes)) : {},
        outfit: c.outfit ? JSON.parse(JSON.stringify(c.outfit)) : {},
        accessories: c.accessories ? JSON.parse(JSON.stringify(c.accessories)) : [],
        dimensions: dim,
        voice: {
          voice_id: (c.voice && c.voice.voice_id) || 'Adam bựa',
          narrator_voice_id: (c.voice && (c.voice.narrator_voice_id || c.voice.voice_id)) || 'Adam bựa',
          pitch: (c.voice && c.voice.pitch) || 1.0,
          speed: (c.voice && c.voice.speed) || 1.0
        },
        animation_profile: c.animation_profile ? JSON.parse(JSON.stringify(c.animation_profile)) : {},
        default_transform: tr,
        bounds: computeBounds(tr, dim)
      };
      charMap.set(rec.character_id, rec);
      return rec;
    });

    const animalMap = new Map();
    const animals = (src.assets.animals || []).map(a => {
      const tr = normTransform(a.default_transform, { x: 0, y: 0, z: 3.1 });
      const sc = Number(a.scale || 1);
      const dim = { width: 0.4 * sc, height: 0.45 * sc, depth: 0.7 * sc };
      const rec = {
        animal_id: a.animal_id,
        name: a.name || a.animal_id,
        species: a.species,
        generator_id: a.generator_id,
        generator_version: a.generator_version,
        appearance: a.appearance ? JSON.parse(JSON.stringify(a.appearance)) : {},
        scale: sc,
        animation_profile: a.animation_profile ? JSON.parse(JSON.stringify(a.animation_profile)) : {},
        behavior: a.behavior ? JSON.parse(JSON.stringify(a.behavior)) : {},
        default_transform: tr,
        bounds: computeBounds(tr, dim),
        interaction_points: (a.interaction_points || []).map(pt => ({
          anchor_id: pt.anchor_id, type: pt.type, transform: normTransform(pt.transform, { x: 0, y: 0, z: 0 })
        }))
      };
      animalMap.set(rec.animal_id, rec);
      return rec;
    });

    const propMap = new Map();
    const props = (src.assets.props || []).map(p => {
      const tr = normTransform(p.transform, { x: 0, y: 0, z: 3 });
      const dim = normDimensions(p.dimensions, { width: 0.3, height: 0.3, depth: 0.3 });
      const rec = {
        prop_id: p.prop_id,
        name: p.name || p.prop_id,
        generator_id: p.generator_id,
        generator_version: p.generator_version,
        type: p.type,
        fallback_asset_id: p.fallback_asset_id || null,
        geometry_spec: p.geometry_spec ? JSON.parse(JSON.stringify(p.geometry_spec)) : {},
        material_spec: p.material_spec ? JSON.parse(JSON.stringify(p.material_spec)) : {},
        dimensions: dim,
        transform: tr,
        bounds: computeBounds(tr, dim),
        interaction_points: (p.interaction_points || []).map(pt => ({
          anchor_id: pt.anchor_id, type: pt.type, transform: normTransform(pt.transform, { x: 0, y: 0, z: 0 })
        })),
        grip_points: (p.grip_points || []).map(pt => ({
          anchor_id: pt.anchor_id, type: pt.type, transform: normTransform(pt.transform, { x: 0, y: 0, z: 0 })
        })),
        state: p.state ? JSON.parse(JSON.stringify(p.state)) : {}
      };
      propMap.set(rec.prop_id, rec);
      return rec;
    });

    const environments = (src.assets.environments || []).map(normalizeEnvHierarchy);

    // 3. World & Locations
    const locationMap = new Map();
    const locations = src.world.locations.map(loc => {
      const tr = normTransform(loc.transform, { x: 0, y: 0, z: 0 });
      const dim = normDimensions(loc.dimensions, { width: 8, height: 4, depth: 8 });
      const anchorsById = {};
      const anchors = (loc.anchors || []).map(a => {
        const na = {
          anchor_id: a.anchor_id,
          type: a.type,
          transform: normTransform(a.transform, { x: 0, y: 0, z: 3 }),
          metadata: a.metadata ? JSON.parse(JSON.stringify(a.metadata)) : {}
        };
        anchorsById[na.anchor_id] = na;
        return na;
      });
      const rec = {
        location_id: loc.location_id,
        name: loc.name,
        fallback_location_id: loc.fallback_location_id || null,
        outdoor: !!loc.outdoor,
        transform: tr,
        dimensions: dim,
        bounds: computeBounds(tr, dim),
        anchors,
        anchors_by_id: anchorsById,
        entrances: [...(loc.entrances || [])],
        exits: [...(loc.exits || [])],
        connected_locations: [...(loc.connected_locations || [])],
        environment_refs: [...(loc.environment_refs || [])]
      };
      locationMap.set(rec.location_id, rec);
      return rec;
    });

    const world = {
      world_id: src.world.world_id,
      initial_location: src.world.initial_location,
      time_of_day: src.world.time_of_day,
      weather: src.world.weather || 'sunny',
      lighting: src.world.lighting ? JSON.parse(JSON.stringify(src.world.lighting)) : {},
      environment: src.world.environment ? JSON.parse(JSON.stringify(src.world.environment)) : {},
      config: src.world.config ? JSON.parse(JSON.stringify(src.world.config)) : {},
      locations
    };

    // 4. Cast & initial continuity state
    const continuityState = {
      characters: {},
      props: {},
      animals: {},
      locations: {},
      current_location: world.initial_location
    };

    const cast = src.cast.map(m => {
      const ch = charMap.get(m.character_id);
      const loc = locationMap.get(m.initial_location || world.initial_location);
      const anchor = m.initial_anchor && loc ? loc.anchors_by_id[m.initial_anchor] : null;
      const tr = m.initial_transform ? normTransform(m.initial_transform) : (anchor ? normTransform(anchor.transform) : normTransform(ch.default_transform));
      const rec = {
        character_id: m.character_id,
        name: ch.name,
        role: m.role || 'supporting',
        is_narrator: !!m.is_narrator,
        initial_location: m.initial_location || world.initial_location,
        initial_anchor: m.initial_anchor || null,
        initial_transform: tr,
        initial_emotion: m.initial_emotion || 'n',
        initial_outfit: m.initial_outfit || (ch.outfit && ch.outfit.preset) || 'default',
        initial_props: [...(m.initial_props || [])]
      };
      continuityState.characters[m.character_id] = {
        location_id: rec.initial_location,
        transform: tr,
        look_direction: { x: 0, y: 0, z: -1 },
        outfit: rec.initial_outfit,
        emotion: rec.initial_emotion,
        owned_props: [...rec.initial_props]
      };
      for (const pid of rec.initial_props) {
        continuityState.props[pid] = { owner_id: m.character_id, location_id: rec.initial_location, transform: tr, state: {} };
      }
      return rec;
    });

    // 5. Compile Scenes -> Absolute Timeline, Actions, Dialogue, Camera, Continuity
    let cursor = 0;
    const compiledScenes = [];
    const flatActions = [];
    const flatDialogue = [];
    const flatCamera = [];
    const flatEvents = [];
    const continuitySnapshots = [];

    src.scenes.forEach((sc, si) => {
      const absStart = Number(cursor.toFixed(4));
      const scDur = Number(sc.duration);
      const absEnd = Number((absStart + scDur).toFixed(4));
      const loc = locationMap.get(sc.location_id);

      const resolveEntityTransform = (explicitTr, anchorId, fallbackTr) => {
        if (explicitTr) return normTransform(explicitTr);
        if (anchorId && loc && loc.anchors_by_id[anchorId]) return normTransform(loc.anchors_by_id[anchorId].transform);
        return normTransform(fallbackTr);
      };

      const scActors = (sc.actors || []).map(a => {
        const ch = charMap.get(a.character_id);
        const prev = continuityState.characters[a.character_id];
        const tr = resolveEntityTransform(a.transform, a.anchor_id, prev ? prev.transform : ch.default_transform);
        const rec = {
          character_id: a.character_id,
          name: ch.name,
          anchor_id: a.anchor_id || null,
          transform: tr,
          depth_z: tr.position.z,
          bounds: computeBounds(tr, ch.dimensions),
          emotion: a.emotion || (prev && prev.emotion) || 'n',
          offscreen: !!a.offscreen,
          props: [...(a.props || (prev ? prev.owned_props : []))]
        };
        continuityState.characters[a.character_id] = {
          ...(prev || {}),
          location_id: sc.location_id,
          transform: tr,
          emotion: rec.emotion,
          owned_props: [...rec.props]
        };
        return rec;
      });

      const scProps = (sc.props || []).map(p => {
        const pr = propMap.get(p.prop_id);
        const tr = resolveEntityTransform(p.transform, p.anchor_id, pr.transform);
        const mergedState = { ...pr.state, ...(p.state || {}) };
        const rec = {
          prop_id: p.prop_id,
          name: pr.name,
          type: pr.type,
          anchor_id: p.anchor_id || null,
          owner_id: p.owner_id || null,
          transform: tr,
          depth_z: tr.position.z,
          bounds: computeBounds(tr, pr.dimensions),
          layer_role: p.layer_role || 'interaction_stage',
          state: mergedState
        };
        continuityState.props[p.prop_id] = {
          owner_id: rec.owner_id,
          location_id: sc.location_id,
          transform: tr,
          state: mergedState
        };
        return rec;
      });

      const scAnimals = (sc.animals || []).map(an => {
        const am = animalMap.get(an.animal_id);
        const tr = resolveEntityTransform(an.transform, an.anchor_id, am.default_transform);
        const rec = {
          animal_id: an.animal_id,
          name: am.name,
          species: am.species,
          anchor_id: an.anchor_id || null,
          transform: tr,
          depth_z: tr.position.z,
          bounds: computeBounds(tr, { width: 0.4 * am.scale, height: 0.45 * am.scale, depth: 0.7 * am.scale }),
          behavior: an.behavior || (am.behavior && am.behavior.default) || 'idle'
        };
        continuityState.animals[an.animal_id] = { location_id: sc.location_id, transform: tr, behavior: rec.behavior };
        return rec;
      });

      // Compile actions with absolute timestamps + parallel / dependency classification
      const rawActions = sc.actions || [];
      const scActions = rawActions.map(act => {
        const relStart = Number(act.start_time);
        const dur = Number(act.duration);
        const relEnd = Number((relStart + dur).toFixed(4));
        const absAStart = Number((absStart + relStart).toFixed(4));
        const absAEnd = Number((absStart + relEnd).toFixed(4));
        const channel = act.channel || NS.defaultChannelForAction(act.action_type);
        const parallelWith = rawActions
          .filter(other => {
            if (other === act) return false;
            const oCh = other.channel || NS.defaultChannelForAction(other.action_type);
            const overlaps = relStart < (other.start_time + other.duration) - 1e-6 && other.start_time < relEnd - 1e-6;
            if (!overlaps) return false;
            return other.actor_id !== act.actor_id || oCh !== channel;
          })
          .map(other => other.action_id);
        const isParallel = parallelWith.length > 0;
        const executionMode = (act.depends_on && act.depends_on.length)
          ? 'sequential_dependency'
          : (act.interrupts && act.interrupts.length)
            ? 'interrupted'
            : (act.preconditions && act.preconditions.length)
              ? 'state_dependent'
              : isParallel
                ? 'parallel'
                : 'standalone';

        const compiled = {
          action_id: act.action_id,
          scene_id: sc.scene_id,
          scene_index: si,
          actor_id: act.actor_id,
          actor_kind: animalMap.has(act.actor_id) ? 'animal' : 'character',
          action_type: act.action_type,
          channel,
          execution_mode: executionMode,
          is_parallel: isParallel,
          parallel_with: parallelWith,
          rel_start_time: relStart,
          rel_end_time: relEnd,
          abs_start_time: absAStart,
          abs_end_time: absAEnd,
          duration: dur,
          target_id: act.target_id || null,
          receiver_id: act.receiver_id || (act.interaction && act.interaction.receiver_id) || null,
          surface_id: act.surface_id || (act.interaction && act.interaction.surface_id) || null,
          prop_id: act.prop_id || null,
          interaction_point: act.interaction_point || null,
          interaction: act.interaction ? JSON.parse(JSON.stringify(act.interaction)) : null,
          destination: act.destination ? normVec3(act.destination) : null,
          placement_position: act.placement_position ? normVec3(act.placement_position) : null,
          animation: act.animation || act.action_type,
          emotion: act.emotion || null,
          priority: Number.isFinite(act.priority) ? act.priority : 50,
          depends_on: [...(act.depends_on || [])],
          preconditions: [...(act.preconditions || [])],
          interrupts: [...(act.interrupts || [])],
          resulting_state: act.resulting_state ? JSON.parse(JSON.stringify(act.resulting_state)) : {}
        };
        // Update continuity from resulting_state
        if (compiled.resulting_state && continuityState.characters[act.actor_id]) {
          const cs = continuityState.characters[act.actor_id];
          if (compiled.destination) cs.transform = { ...cs.transform, position: compiled.destination };
          if (compiled.emotion) cs.emotion = compiled.emotion;
          if (compiled.resulting_state.prop_placed && compiled.prop_id) {
            cs.owned_props = cs.owned_props.filter(x => x !== compiled.prop_id);
            if (continuityState.props[compiled.prop_id]) continuityState.props[compiled.prop_id].owner_id = null;
          }
        }
        flatActions.push(compiled);
        return compiled;
      });

      // Compile dialogue (narration / direct_dialogue / internal_monologue / offscreen_dialogue)
      const scDialogue = (sc.dialogue || []).map(dl => {
        const ch = charMap.get(dl.speaker_id);
        const relStart = Number(dl.start_time);
        const dur = Number(dl.duration || estimateDurationFromText(dl.text, dl.type === 'narration'));
        const absDStart = Number((absStart + relStart).toFixed(4));
        const absDEnd = Number((absDStart + dur).toFixed(4));
        const lipSyncEnabled = resolveLipSyncEnabled(dl);
        const voiceId = dl.voice_id || (dl.type === 'narration' ? ch.voice.narrator_voice_id : ch.voice.voice_id);
        const lineIndex = flatDialogue.length;
        const compiled = {
          dialogue_id: dl.dialogue_id,
          line_index: lineIndex,
          scene_id: sc.scene_id,
          scene_index: si,
          type: dl.type,
          speaker_id: dl.speaker_id,
          speaker_name: ch.name,
          text: dl.text,
          rel_start_time: relStart,
          abs_start_time: absDStart,
          abs_end_time: absDEnd,
          duration: dur,
          voice_id: voiceId,
          lip_sync_mode: dl.lip_sync_mode || 'auto',
          lip_sync_enabled: lipSyncEnabled,
          is_offscreen: dl.type === 'offscreen_dialogue',
          offscreen_direction: dl.offscreen_direction || null,
          emotion: dl.emotion || null,
          subtitle: {
            enabled: dl.subtitle && dl.subtitle.enabled !== undefined ? !!dl.subtitle.enabled : true,
            text: (dl.subtitle && dl.subtitle.text) || dl.text
          }
        };
        flatDialogue.push(compiled);
        return compiled;
      });

      // Compile camera shots
      const scShots = ((sc.camera && sc.camera.shots) || []).map(sh => {
        const relStart = Number(sh.start_time);
        const dur = Number(sh.duration);
        const compiled = {
          shot_id: sh.shot_id,
          scene_id: sc.scene_id,
          scene_index: si,
          shot_type: sh.shot_type,
          target: sh.target || null,
          tracking_target: sh.tracking_target || null,
          position: sh.position ? normVec3(sh.position) : null,
          rotation: sh.rotation ? normVec3(sh.rotation) : null,
          direction: sh.direction ? normVec3(sh.direction) : null,
          focal_length: sh.focal_length || null,
          field_of_view: sh.field_of_view || null,
          rel_start_time: relStart,
          abs_start_time: Number((absStart + relStart).toFixed(4)),
          abs_end_time: Number((absStart + relStart + dur).toFixed(4)),
          duration: dur,
          movement: sh.movement || 'static',
          transition: sh.transition || 'cut',
          camera_anchor: sh.camera_anchor || null
        };
        flatCamera.push(compiled);
        return compiled;
      });

      // Compile scene events
      const scEvents = (sc.events || []).map(ev => {
        const relStart = Number(ev.start_time);
        const dur = Number(ev.duration || 0);
        const compiled = {
          ...ev,
          scene_id: sc.scene_id,
          scene_index: si,
          rel_start_time: relStart,
          abs_start_time: Number((absStart + relStart).toFixed(4)),
          abs_end_time: Number((absStart + relStart + dur).toFixed(4))
        };
        flatEvents.push(compiled);
        return compiled;
      });

      continuityState.current_location = sc.location_id;
      continuitySnapshots.push({
        scene_id: sc.scene_id,
        abs_time: absEnd,
        state: JSON.parse(JSON.stringify(continuityState))
      });

      compiledScenes.push({
        scene_index: si,
        scene_id: sc.scene_id,
        location_id: sc.location_id,
        location_name: loc.name,
        time_of_day: sc.time_of_day || world.time_of_day,
        outdoor: loc.outdoor,
        abs_start_time: absStart,
        abs_end_time: absEnd,
        duration: scDur,
        stage: {
          background: [...((sc.stage && sc.stage.background) || [])],
          interaction_stage: [...((sc.stage && sc.stage.interaction_stage) || [])],
          foreground: [...((sc.stage && sc.stage.foreground) || [])]
        },
        actors: scActors,
        props: scProps,
        animals: scAnimals,
        events: scEvents,
        actions: scActions,
        dialogue: scDialogue,
        camera: { shots: scShots },
        transition: sc.transition || { in: si === 0 ? 'fade' : 'cut', out: 'cut', duration: 0.25 }
      });

      cursor = absEnd;
    });

    const totalDuration = Number(cursor.toFixed(4));
    const canonicalIR = {
      canonical_ir_version: CANONICAL_IR_VERSION,
      episode: {
        episode_id: meta.episode_id,
        series_id: meta.series_id,
        title: meta.title,
        total_duration: totalDuration,
        total_scenes: compiledScenes.length,
        total_actions: flatActions.length,
        total_dialogue: flatDialogue.length
      },
      metadata: meta,
      world,
      assets: { characters, animals, props, environments },
      cast,
      scenes: compiledScenes,
      timeline: {
        total_duration: totalDuration,
        fps: meta.fps,
        total_frames: Math.max(1, Math.round(totalDuration * meta.fps)),
        scene_ranges: compiledScenes.map(s => ({
          scene_id: s.scene_id, start: s.abs_start_time, end: s.abs_end_time, duration: s.duration
        }))
      },
      events: flatEvents,
      actions: flatActions,
      dialogue: flatDialogue,
      camera: { shots: flatCamera },
      continuity: {
        initial: continuitySnapshots.length ? continuitySnapshots[0].state : continuityState,
        snapshots: continuitySnapshots,
        final: continuityState
      },
      audio: src.audio ? JSON.parse(JSON.stringify(src.audio)) : { music: 'nhe_nhang', music_volume: 45 },
      subtitles: src.subtitles ? JSON.parse(JSON.stringify(src.subtitles)) : { enabled: true, style: 'karaoke', safe_y: 1480 },
      render_metadata: {
        source_hash: sourceHash,
        seed: meta.seed,
        quality_profile: meta.quality_profile,
        renderer_independent: true,
        warnings: validation.warnings
      }
    };

    return { ok: true, validation, canonicalIR };
  }

  NS.CANONICAL_IR_VERSION = CANONICAL_IR_VERSION;
  NS.compileEpisodeV2 = compileEpisodeV2;
})(typeof window !== 'undefined' ? window : globalThis);
