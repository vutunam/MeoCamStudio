// ACTION COMPILER & ABSOLUTE-TIME SCHEDULER (Phase 5)
// Biên dịch Episode JSON V2 / Canonical Episode IR thành CompiledActionPlan thuần dữ liệu,
// kiểm tra dependency, precondition, interrupt, xung đột tay/channel và tạo sự kiện sở hữu chuẩn.
(function (root) {
  const NS = root.ActionEngine || (root.ActionEngine = {});

  function clonePt(p, fallback = { x: 0, y: 0, z: 0 }) {
    if (!p) return { ...fallback };
    return { x: Number(p.x) || 0, y: Number(p.y) || 0, z: Number(p.z) || 0 };
  }

  function cloneTransform(tr) {
    return {
      position: clonePt(tr && tr.position),
      rotation: clonePt(tr && tr.rotation),
      scale: clonePt(tr && tr.scale, { x: 1, y: 1, z: 1 })
    };
  }

  function extractEntities(input) {
    // Hỗ trợ nhận trực tiếp Canonical IR hoặc raw Episode JSON V2
    const isCanonical = !!(input && input.ir_version && input.entities);
    const actors = new Map();
    const animals = new Map();
    const props = new Map();

    if (isCanonical) {
      for (const c of Object.values(input.entities.characters || {})) {
        actors.set(c.character_id, {
          actor_id: c.character_id,
          actor_type: 'character',
          name: c.name || c.character_id,
          outfit_id: c.outfit_id || null,
          scale: (c.default_transform && c.default_transform.scale && c.default_transform.scale.y) || 1.0,
          transform: cloneTransform(c.default_transform)
        });
      }
      for (const a of Object.values(input.entities.animals || {})) {
        animals.set(a.animal_id, {
          animal_id: a.animal_id,
          actor_type: 'animal',
          species: a.species || 'dog',
          generator_id: a.generator_id || 'procedural_dog_v1',
          appearance: a.appearance || {},
          default_behavior: (a.behavior && a.behavior.default) || (typeof a.behavior === 'string' ? a.behavior : 'idle'),
          transform: cloneTransform(a.default_transform || a.transform)
        });
      }
      for (const p of Object.values(input.entities.props || {})) {
        props.set(p.prop_id, {
          prop_id: p.prop_id,
          name: p.name || p.prop_id,
          generator_id: p.generator_id || null,
          type: p.type || 'prop',
          geometry_spec: p.geometry_spec || {},
          initial_state: (p.state && p.state.status) || p.initial_state || 'world',
          prop_variant: (p.geometry_spec && p.geometry_spec.state) || 'default',
          transform: cloneTransform(p.transform)
        });
      }
    } else if (input && input.assets) {
      for (const c of (input.assets.characters || [])) {
        actors.set(c.character_id, {
          actor_id: c.character_id,
          actor_type: 'character',
          name: c.name || c.character_id,
          outfit_id: c.outfit_id || null,
          scale: (c.default_transform && c.default_transform.scale && c.default_transform.scale.y) || 1.0,
          transform: cloneTransform(c.default_transform)
        });
      }
      for (const a of (input.assets.animals || [])) {
        animals.set(a.animal_id, {
          animal_id: a.animal_id,
          actor_type: 'animal',
          species: a.species || 'dog',
          generator_id: a.generator_id || 'procedural_dog_v1',
          appearance: a.appearance || {},
          default_behavior: (a.behavior && a.behavior.default) || (typeof a.behavior === 'string' ? a.behavior : 'idle'),
          transform: cloneTransform(a.default_transform || a.transform)
        });
      }
      for (const p of (input.assets.props || [])) {
        props.set(p.prop_id, {
          prop_id: p.prop_id,
          name: p.name || p.prop_id,
          generator_id: p.generator_id || null,
          type: p.type || 'prop',
          geometry_spec: p.geometry_spec || {},
          initial_state: (p.state && p.state.status) || p.initial_state || 'world',
          prop_variant: (p.geometry_spec && p.geometry_spec.state) || 'default',
          transform: cloneTransform(p.transform)
        });
      }
    }

    return { actors, animals, props };
  }

  function compileActions(input, opts = {}) {
    const reg = opts.registry || NS.registry;
    const diagnostics = [];
    const addDiag = (severity, code, message, extra = {}) => diagnostics.push({ severity, code, message, ...extra });

    if (!input || typeof input !== 'object') {
      addDiag('ERROR', 'INVALID_INPUT', 'compileActions requires Canonical Episode IR or Episode JSON V2 object.');
      return { ok: false, actions: [], scenes: [], entities: {}, diagnostics };
    }

    const { actors, animals, props } = extractEntities(input);
    const rawScenes = Array.isArray(input.scenes) ? input.scenes : [];
    const scenes = [];
    const compiledActions = [];
    const seenIds = new Set();

    let sceneCursor = 0;
    for (let sIdx = 0; sIdx < rawScenes.length; sIdx++) {
      const sc = rawScenes[sIdx];
      const scStart = sc.abs_start !== undefined ? Number(sc.abs_start) : sceneCursor;
      const scDur = Number(sc.duration) || 10;
      const scEnd = sc.abs_end !== undefined ? Number(sc.abs_end) : (scStart + scDur);
      sceneCursor = scEnd;

      scenes.push({
        scene_index: sIdx,
        scene_id: sc.scene_id || `scene_${sIdx}`,
        location_id: sc.location_id || 'default',
        abs_start: Number(scStart.toFixed(4)),
        abs_end: Number(scEnd.toFixed(4)),
        duration: scDur
      });

      const list = Array.isArray(sc.actions) ? sc.actions : [];
      for (const act of list) {
        if (!act || !act.action_id) {
          addDiag('ERROR', 'MISSING_ACTION_ID', `Action in scene "${sc.scene_id}" is missing action_id.`);
          continue;
        }
        if (seenIds.has(act.action_id)) {
          addDiag('ERROR', 'DUPLICATE_ACTION_ID', `Duplicate action_id "${act.action_id}".`, { action_id: act.action_id });
          continue;
        }
        seenIds.add(act.action_id);

        const tpl = reg.get(act.action_type);
        if (!tpl) {
          addDiag('ERROR', 'UNKNOWN_ACTION_TYPE', `Unknown action_type "${act.action_type}" for action "${act.action_id}".`, { action_id: act.action_id, actor_id: act.actor_id });
          continue;
        }

        const isChar = actors.has(act.actor_id);
        const isAnim = animals.has(act.actor_id);
        if (!isChar && !isAnim) {
          addDiag('ERROR', 'UNKNOWN_ACTOR', `Actor "${act.actor_id}" in action "${act.action_id}" does not exist.`, { action_id: act.action_id, actor_id: act.actor_id });
          continue;
        }
        const actorType = isAnim ? 'animal' : 'character';

        const relStart = Number(act.start_time !== undefined ? act.start_time : act.rel_start_time) || 0;
        const absStart = act.abs_start !== undefined ? Number(act.abs_start)
          : (act.abs_start_time !== undefined ? Number(act.abs_start_time) : (scStart + relStart));
        const dur = Math.max(0.05, Number(act.duration) || tpl.duration_profile.default);
        const absEnd = act.abs_end !== undefined ? Number(act.abs_end)
          : (act.abs_end_time !== undefined ? Number(act.abs_end_time) : (absStart + dur));

        const interaction = act.interaction || {};
        const hand = interaction.grip || interaction.hand || tpl.hand || null;
        const channel = act.channel || tpl.channel || 'arm_hand';
        const priority = act.priority !== undefined ? Number(act.priority) : tpl.priority;

        // Xác định target object / receiver / surface
        const targetId = act.target_id || interaction.target_id || null;
        const receiverId = act.receiver_id || interaction.receiver_id || null;
        const surfaceId = act.surface_id || interaction.surface_id || null;
        const targetAnchor = act.interaction_point || interaction.target_anchor || null;
        const actorAnchor = interaction.actor_anchor || (hand === 'left' ? 'hand_left' : 'hand_right');

        if (tpl.required_targets.includes('object') && !targetId) {
          addDiag('ERROR', 'MISSING_TARGET', `Action "${act.action_id}" (${act.action_type}) requires target_id.`, { action_id: act.action_id, actor_id: act.actor_id });
        }
        if (tpl.required_targets.includes('receiver') && !receiverId) {
          addDiag('ERROR', 'MISSING_RECEIVER', `Handover action "${act.action_id}" requires receiver_id.`, { action_id: act.action_id, actor_id: act.actor_id });
        }
        if (receiverId && !actors.has(receiverId)) {
          addDiag('ERROR', 'UNKNOWN_RECEIVER', `Receiver "${receiverId}" in action "${act.action_id}" does not exist.`, { action_id: act.action_id, actor_id: act.actor_id });
        }

        compiledActions.push({
          action_id: act.action_id,
          scene_index: sIdx,
          scene_id: sc.scene_id || `scene_${sIdx}`,
          actor_id: act.actor_id,
          actor_type: actorType,
          action_type: act.action_type,
          category: tpl.category,
          channel,
          priority,
          hand,
          abs_start: Number(absStart.toFixed(4)),
          abs_end: Number(absEnd.toFixed(4)),
          effective_end: Number(absEnd.toFixed(4)),
          duration: Number(dur.toFixed(4)),
          target_id: targetId,
          receiver_id: receiverId,
          surface_id: surfaceId,
          destination: act.destination ? clonePt(act.destination) : null,
          placement_position: act.placement_position ? clonePt(act.placement_position) : (interaction.placement_position ? clonePt(interaction.placement_position) : null),
          actor_anchor: actorAnchor,
          target_anchor: targetAnchor,
          interaction,
          animation: act.animation || {},
          emotion: act.emotion || (act.animation && act.animation.emotion) || null,
          depends_on: Array.isArray(act.depends_on) ? [...act.depends_on] : [],
          preconditions: Array.isArray(act.preconditions) ? [...act.preconditions] : [],
          interrupts: Array.isArray(act.interrupts) ? [...act.interrupts] : [],
          resulting_state: act.resulting_state || tpl.state_effects || {},
          interrupted_by: null,
          interrupted_at: null,
          template: tpl
        });
      }
    }

    // Sắp xếp ổn định theo abs_start -> priority -> action_id
    compiledActions.sort((a, b) => a.abs_start - b.abs_start || a.priority - b.priority || a.action_id.localeCompare(b.action_id));
    const byId = new Map(compiledActions.map(a => [a.action_id, a]));

    // 1. Giải interrupts (cắt effective_end của hành động bị ngắt)
    for (const act of compiledActions) {
      for (const targetActId of act.interrupts) {
        const victim = byId.get(targetActId);
        if (!victim) {
          addDiag('WARNING', 'UNKNOWN_INTERRUPT_TARGET', `Action "${act.action_id}" interrupts unknown action "${targetActId}".`, { action_id: act.action_id });
          continue;
        }
        if (act.abs_start > victim.abs_start && act.abs_start < victim.effective_end) {
          victim.effective_end = act.abs_start;
          victim.interrupted_by = act.action_id;
          victim.interrupted_at = act.abs_start;
        }
      }
    }

    // 2. Kiểm tra depends_on
    for (const act of compiledActions) {
      for (const depId of act.depends_on) {
        const dep = byId.get(depId);
        if (!dep) {
          addDiag('ERROR', 'MISSING_DEPENDENCY', `Action "${act.action_id}" depends on unknown action "${depId}".`, { action_id: act.action_id, actor_id: act.actor_id });
          continue;
        }
        if (act.abs_start < dep.effective_end - 1e-4) {
          addDiag('ERROR', 'DEPENDENCY_ORDER_VIOLATION', `Action "${act.action_id}" starts at ${act.abs_start}s before dependency "${depId}" ends at ${dep.effective_end}s.`, { action_id: act.action_id, actor_id: act.actor_id, dep_id: depId });
        }
      }
    }

    // 3. Kiểm tra xung đột channel & cùng tay cho từng actor
    for (let i = 0; i < compiledActions.length; i++) {
      const a = compiledActions[i];
      for (let j = i + 1; j < compiledActions.length; j++) {
        const b = compiledActions[j];
        if (b.abs_start >= a.effective_end - 1e-4) break;
        if (a.actor_id !== b.actor_id) continue;
        if (b.interrupts.includes(a.action_id) || a.interrupts.includes(b.action_id)) continue;

        const sameHand = a.hand && b.hand && a.hand === b.hand && a.channel === 'arm_hand' && b.channel === 'arm_hand';
        const sameChannel = a.channel === b.channel || a.channel === 'full_body' || b.channel === 'full_body';
        // Nếu 2 arm_hand dùng 2 tay khác nhau (left vs right) -> HỢP LỆ song song!
        if (a.channel === 'arm_hand' && b.channel === 'arm_hand' && a.hand && b.hand && a.hand !== b.hand) {
          continue;
        }
        if (sameHand || sameChannel) {
          addDiag('ERROR', sameHand ? 'HAND_CONFLICT' : 'CHANNEL_CONFLICT',
            `Actions "${a.action_id}" and "${b.action_id}" conflict on ${sameHand ? `hand "${a.hand}"` : `channel "${a.channel}"`} for actor "${a.actor_id}".`,
            { action_id: b.action_id, prev_action_id: a.action_id, actor_id: a.actor_id });
        }
      }
    }

    const hasErrors = diagnostics.some(d => d.severity === 'ERROR');
    return {
      ok: !hasErrors,
      episode_id: input.episode_id || 'episode',
      total_duration: sceneCursor,
      scenes,
      actions: compiledActions,
      byId,
      entities: { actors, animals, props },
      diagnostics
    };
  }

  NS.compileActions = compileActions;
})(typeof window !== 'undefined' ? window : globalThis);
