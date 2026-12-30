// ACTION REGISTRY & SEMANTIC ACTION TEMPLATES (Phase 5)
// Quản lý toàn bộ danh mục action tái sử dụng (không hardcode nội dung tập phim).
(function (root) {
  const NS = root.ActionEngine || (root.ActionEngine = {});

  const DEFAULT_PHASES = {
    simple: [
      { name: 'anticipation', start: 0.0, end: 0.15 },
      { name: 'execution', start: 0.15, end: 0.75 },
      { name: 'recover', start: 0.75, end: 1.0 }
    ],
    pick_up: [
      { name: 'approach', start: 0.0, end: 0.18 },
      { name: 'align', start: 0.18, end: 0.28 },
      { name: 'reach', start: 0.28, end: 0.50 },
      { name: 'contact', start: 0.50, end: 0.58 },
      { name: 'grip', start: 0.58, end: 0.68 },
      { name: 'attach', start: 0.68, end: 0.80 },
      { name: 'recover', start: 0.80, end: 1.0 }
    ],
    put_down: [
      { name: 'align', start: 0.0, end: 0.20 },
      { name: 'reach', start: 0.20, end: 0.55 },
      { name: 'contact', start: 0.55, end: 0.65 },
      { name: 'release', start: 0.65, end: 0.78 },
      { name: 'recover', start: 0.78, end: 1.0 }
    ],
    handover: [
      { name: 'align', start: 0.0, end: 0.18 },
      { name: 'extend', start: 0.18, end: 0.45 },
      { name: 'contact', start: 0.45, end: 0.58 },
      { name: 'transfer', start: 0.58, end: 0.72 },
      { name: 'recover', start: 0.72, end: 1.0 }
    ],
    pour_drink: [
      { name: 'align', start: 0.0, end: 0.16 },
      { name: 'lift', start: 0.16, end: 0.34 },
      { name: 'tilt_pour', start: 0.34, end: 0.76 },
      { name: 'un_tilt', start: 0.76, end: 0.90 },
      { name: 'recover', start: 0.90, end: 1.0 }
    ],
    sit_down: [
      { name: 'approach', start: 0.0, end: 0.25 },
      { name: 'align', start: 0.25, end: 0.42 },
      { name: 'bend', start: 0.42, end: 0.62 },
      { name: 'lower', start: 0.62, end: 0.85 },
      { name: 'settle', start: 0.85, end: 1.0 }
    ]
  };

  class ActionRegistry {
    constructor() {
      this.actions = new Map();
    }

    register(def) {
      if (!def || !def.action_type) throw new Error('Action definition requires action_type.');
      if (this.actions.has(def.action_type)) {
        throw new Error(`DUPLICATE_ACTION_TYPE: "${def.action_type}" is already registered.`);
      }
      const norm = {
        action_id: def.action_id || `tpl_${def.action_type}`,
        action_type: def.action_type,
        category: def.category || 'general',
        required_actor_type: def.required_actor_type || 'character',
        channel: def.channel || 'arm_hand',
        priority: def.priority ?? 40,
        hand: def.hand || null,
        required_anchors: def.required_anchors || [],
        required_targets: def.required_targets || [],
        phases: def.phases || DEFAULT_PHASES.simple,
        animation_mapping: def.animation_mapping || {},
        interaction_mapping: def.interaction_mapping || null,
        state_effects: def.state_effects || null,
        duration_profile: def.duration_profile || { min: 0.3, default: 1.5, max: 30 }
      };
      this.actions.set(norm.action_type, norm);
      return norm;
    }

    has(type) { return this.actions.has(type); }
    get(type) { return this.actions.get(type) || null; }
    listTypes() { return [...this.actions.keys()]; }

    getPhaseAt(actionType, normalizedProgress) {
      const def = this.actions.get(actionType);
      const phases = (def && def.phases) || DEFAULT_PHASES.simple;
      const u = Math.max(0, Math.min(1, normalizedProgress));
      for (const ph of phases) {
        if (u >= ph.start && u <= ph.end) {
          const span = Math.max(1e-5, ph.end - ph.start);
          return { name: ph.name, localProgress: (u - ph.start) / span, progress: u };
        }
      }
      const last = phases[phases.length - 1];
      return { name: last.name, localProgress: 1, progress: u };
    }
  }

  const registry = new ActionRegistry();

  // A. Character Movement
  for (const [type, ch, prio] of [
    ['walk', 'locomotion', 10], ['walk_to', 'locomotion', 10],
    ['run', 'locomotion', 10], ['run_to', 'locomotion', 10],
    ['move', 'locomotion', 10], ['approach', 'locomotion', 10],
    ['retreat', 'locomotion', 10], ['turn', 'locomotion', 10],
    ['stop', 'full_body', 20], ['enter', 'locomotion', 10], ['exit', 'locomotion', 10]
  ]) {
    registry.register({ action_type: type, category: 'movement', required_actor_type: 'any', channel: ch, priority: prio });
  }

  // B. Hand & Prop Interaction Actions
  registry.register({
    action_type: 'pick_up', category: 'hand', channel: 'arm_hand', priority: 45, hand: 'right',
    required_anchors: ['hand_right', 'hand_grip'], required_targets: ['object'],
    phases: DEFAULT_PHASES.pick_up,
    interaction_mapping: { mode: 'attach', contactPhase: 0.54 },
    state_effects: { object_state: 'held', ownership: 'acquire' }
  });
  registry.register({
    action_type: 'pickup', category: 'hand', channel: 'arm_hand', priority: 45, hand: 'right',
    required_anchors: ['hand_right', 'hand_grip'], required_targets: ['object'],
    phases: DEFAULT_PHASES.pick_up,
    interaction_mapping: { mode: 'attach', contactPhase: 0.54 },
    state_effects: { object_state: 'held', ownership: 'acquire' }
  });
  registry.register({
    action_type: 'put_down', category: 'hand', channel: 'arm_hand', priority: 45, hand: 'right',
    required_anchors: ['hand_right', 'placement_surface'], required_targets: ['object'],
    phases: DEFAULT_PHASES.put_down,
    interaction_mapping: { mode: 'place', contactPhase: 0.62 },
    state_effects: { object_state: 'placed', ownership: 'release' }
  });
  registry.register({
    action_type: 'place', category: 'hand', channel: 'arm_hand', priority: 45, hand: 'right',
    required_anchors: ['hand_right', 'placement_surface'], required_targets: ['object'],
    phases: DEFAULT_PHASES.put_down,
    interaction_mapping: { mode: 'place', contactPhase: 0.62 },
    state_effects: { object_state: 'placed', ownership: 'release' }
  });
  registry.register({
    action_type: 'handover', category: 'hand', channel: 'arm_hand', priority: 50, hand: 'right',
    required_anchors: ['hand_right', 'hand_grip'], required_targets: ['object', 'receiver'],
    phases: DEFAULT_PHASES.handover,
    interaction_mapping: { mode: 'transfer', contactPhase: 0.52 },
    state_effects: { object_state: 'transferred', ownership: 'transfer' }
  });
  registry.register({
    action_type: 'receive', category: 'hand', channel: 'arm_hand', priority: 50, hand: 'right',
    required_anchors: ['hand_right'], required_targets: ['object'],
    phases: DEFAULT_PHASES.handover,
    interaction_mapping: { mode: 'receive', contactPhase: 0.52 },
    state_effects: { object_state: 'held', ownership: 'receive' }
  });
  for (const type of ['reach', 'grab', 'hold', 'release', 'pull', 'push', 'lift', 'carry', 'point', 'wave', 'gesture', 'use', 'interact', 'clean']) {
    registry.register({ action_type: type, category: 'hand', channel: 'arm_hand', priority: 40, hand: 'right' });
  }

  // C. Body Actions
  registry.register({ action_type: 'sit', category: 'body', required_actor_type: 'any', channel: 'full_body', priority: 25, phases: DEFAULT_PHASES.sit_down });
  registry.register({ action_type: 'sit_down', category: 'body', required_actor_type: 'character', channel: 'full_body', priority: 25, phases: DEFAULT_PHASES.sit_down });
  for (const type of ['stand', 'stand_up', 'idle', 'bend', 'crouch', 'squat', 'lean', 'kneel', 'scale']) {
    registry.register({ action_type: type, category: 'body', required_actor_type: 'any', channel: 'full_body', priority: 20 });
  }

  // D. Social & Gaze Actions
  for (const type of ['look_at', 'greet', 'call', 'listen', 'nod', 'shake_head', 'point_at', 'react', 'talk_to', 'laugh_with']) {
    registry.register({ action_type: type, category: 'social', required_actor_type: 'any', channel: 'head_gaze', priority: 50 });
  }

  // E. Food Preparation Actions (semantic templates)
  registry.register({
    action_type: 'take_bread', category: 'food', channel: 'arm_hand', priority: 45, hand: 'right',
    phases: DEFAULT_PHASES.pick_up,
    interaction_mapping: { mode: 'attach', contactPhase: 0.54 },
    state_effects: { object_state: 'held', ownership: 'acquire' }
  });
  registry.register({
    action_type: 'place_on_board', category: 'food', channel: 'arm_hand', priority: 45, hand: 'right',
    phases: DEFAULT_PHASES.put_down,
    interaction_mapping: { mode: 'place', contactPhase: 0.62 },
    state_effects: { object_state: 'placed', ownership: 'release' }
  });
  registry.register({
    action_type: 'cut', category: 'food', channel: 'arm_hand', priority: 45, hand: 'right',
    interaction_mapping: { mode: 'tool_use', contactPhase: 0.50 },
    state_effects: { target_prop_state: 'sliced' }
  });
  registry.register({
    action_type: 'add_ingredient', category: 'food', channel: 'arm_hand', priority: 45, hand: 'right',
    interaction_mapping: { mode: 'modify', contactPhase: 0.55 },
    state_effects: { target_prop_state: 'stuffed' }
  });
  registry.register({
    action_type: 'assemble_food', category: 'food', channel: 'arm_hand', priority: 45, hand: 'right',
    interaction_mapping: { mode: 'modify', contactPhase: 0.55 },
    state_effects: { target_prop_state: 'stuffed' }
  });
  registry.register({
    action_type: 'wrap_food', category: 'food', channel: 'arm_hand', priority: 45, hand: 'right',
    interaction_mapping: { mode: 'modify', contactPhase: 0.60 },
    state_effects: { target_prop_state: 'wrapped' }
  });
  registry.register({
    action_type: 'serve_food', category: 'food', channel: 'arm_hand', priority: 50, hand: 'right',
    phases: DEFAULT_PHASES.handover,
    interaction_mapping: { mode: 'transfer', contactPhase: 0.52 },
    state_effects: { object_state: 'transferred', ownership: 'transfer' }
  });

  // F. Drink Preparation Actions
  registry.register({
    action_type: 'take_glass', category: 'drink', channel: 'arm_hand', priority: 45, hand: 'left',
    phases: DEFAULT_PHASES.pick_up,
    interaction_mapping: { mode: 'attach', contactPhase: 0.54 },
    state_effects: { object_state: 'held', ownership: 'acquire' }
  });
  registry.register({
    action_type: 'pick_up_pitcher', category: 'drink', channel: 'arm_hand', priority: 45, hand: 'right',
    phases: DEFAULT_PHASES.pick_up,
    interaction_mapping: { mode: 'attach', contactPhase: 0.54 },
    state_effects: { object_state: 'held', ownership: 'acquire' }
  });
  registry.register({
    action_type: 'pour_drink', category: 'drink', channel: 'arm_hand', priority: 48, hand: 'right',
    phases: DEFAULT_PHASES.pour_drink,
    interaction_mapping: { mode: 'pour', contactPhase: 0.55 },
    state_effects: { target_prop_state: 'filled', fill_level: 0.9 }
  });
  registry.register({
    action_type: 'place_glass', category: 'drink', channel: 'arm_hand', priority: 45, hand: 'left',
    phases: DEFAULT_PHASES.put_down,
    interaction_mapping: { mode: 'place', contactPhase: 0.62 },
    state_effects: { object_state: 'placed', ownership: 'release' }
  });
  registry.register({ action_type: 'drink', category: 'drink', channel: 'arm_hand', priority: 45, hand: 'right' });

  // G. Animal Actions
  for (const [type, ch] of [
    ['sniff', 'full_body'], ['sniff_target', 'full_body'],
    ['bark', 'full_body'], ['tail_wag', 'torso'],
    ['approach_target', 'locomotion'], ['follow_actor', 'locomotion']
  ]) {
    registry.register({ action_type: type, category: 'animal', required_actor_type: 'animal', channel: ch, priority: 35 });
  }

  // H. Environment Actions
  for (const type of ['open_door', 'close_door', 'pull_chair', 'move_chair', 'switch_object_state', 'activate_object']) {
    registry.register({ action_type: type, category: 'environment', channel: 'arm_hand', priority: 40, hand: 'right' });
  }

  NS.DEFAULT_PHASES = DEFAULT_PHASES;
  NS.ActionRegistry = ActionRegistry;
  NS.registry = registry;
})(typeof window !== 'undefined' ? window : globalThis);
