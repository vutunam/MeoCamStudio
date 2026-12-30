// ABSOLUTE-TIME DETERMINISTIC ACTION EVALUATOR, OWNERSHIP & CONTINUITY MANAGER (Phase 5)
// Đánh giá toàn bộ trạng thái nhân vật, đạo cụ, động vật, IK và quyền sở hữu tại bất kỳ timestamp tuyệt đối nào.
// Hoàn toàn không phụ thuộc frame trước (chunk-safe 100% cho GitHub Actions).
(function (root) {
  const NS = root.ActionEngine || (root.ActionEngine = {});

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smoothstep(u) { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); }
  function lerp(a, b, u) { return a + (b - a) * u; }

  function createOwnershipTracker() {
    if (typeof root.taoQuanLyVat === 'function') return root.taoQuanLyVat();
    // Fallback nhẹ nếu chạy trong môi trường không nạp cam_tay.js
    const state = {}, issues = [];
    const ensure = id => (state[id] || (state[id] = { id, owner: null, location: 'world', transferState: 'placed_in_world', hand: null, surface: null, worldPos: [0, 0, 0], pendingTransfer: null, history: [] }));
    return {
      state, issues,
      lay: id => state[id] || null,
      ganSoHuu(id, actor, t, hand = 'right') {
        const st = ensure(id);
        if (st.owner && st.owner !== actor) {
          issues.push({ severity: 'ERROR', code: 'DOUBLE_OWNERSHIP', entity: id, time: t, message: `"${id}" already owned by "${st.owner}".` });
          return { ok: false, code: 'DOUBLE_OWNERSHIP', owner: st.owner };
        }
        st.owner = actor; st.location = 'hand'; st.transferState = 'held_by_giver'; st.hand = hand; st.surface = null;
        return { ok: true, state: st };
      },
      thaSoHuu(id, actor, t, surface = 'counter', worldPos = null) {
        const st = ensure(id);
        if (st.owner && actor && st.owner !== actor) {
          issues.push({ severity: 'ERROR', code: 'RELEASE_NON_OWNER', entity: id, time: t, message: `"${actor}" is not owner of "${id}".` });
          return { ok: false, code: 'RELEASE_NON_OWNER', owner: st.owner };
        }
        st.owner = null; st.location = surface ? 'surface' : 'world'; st.transferState = 'placed_in_world'; st.hand = null; st.surface = surface;
        if (worldPos) st.worldPos = worldPos;
        return { ok: true, state: st };
      },
      chuyenGiao(id, sender, receiver, tStart, tContact, tEnd) {
        const st = ensure(id);
        if (st.owner && st.owner !== sender) {
          issues.push({ severity: 'ERROR', code: 'TRANSFER_NON_OWNER', entity: id, time: tStart, message: `"${sender}" is not owner of "${id}".` });
          return { ok: false, code: 'TRANSFER_NON_OWNER', owner: st.owner };
        }
        st.owner = sender; st.location = 'hand'; st.transferState = 'handover_in_progress';
        st.pendingTransfer = { sender, receiver, tStart, tContact, tEnd };
        return { ok: true, committed: false, tContact, state: st };
      },
      hoanTatChuyenGiao(id, t) {
        const st = state[id];
        if (!st || !st.pendingTransfer) return { ok: false };
        if (t < st.pendingTransfer.tContact - 1e-6) return { ok: true, committed: false, state: st };
        st.owner = st.pendingTransfer.receiver; st.location = 'hand'; st.transferState = 'held_by_receiver'; st.hand = 'right'; st.pendingTransfer = null;
        return { ok: true, committed: true, state: st };
      },
      huyChuyenGiao(id, t, reason = 'interrupted') {
        const st = state[id];
        if (!st || !st.pendingTransfer) return { ok: false };
        st.owner = st.pendingTransfer.sender; st.location = 'hand'; st.transferState = 'held_by_giver'; st.pendingTransfer = null;
        issues.push({ severity: 'WARNING', code: 'HANDOVER_INTERRUPTED', entity: id, time: t, message: `Handover "${id}" interrupted (${reason}).` });
        return { ok: true, recoveredOwner: st.owner, state: st };
      },
      kiemTraToanVen() { return { ok: !issues.some(x => x.severity === 'ERROR'), issues }; }
    };
  }

  function clonePt(p) { return { x: Number(p.x) || 0, y: Number(p.y) || 0, z: Number(p.z) || 0 }; }

  // Đánh giá toàn bộ trạng thái tại absoluteTime một cách thuần túy (deterministic)
  function evaluateActionsAt(plan, absoluteTime = 0, context = {}) {
    const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    const tEval0 = now();
    const t = Math.max(0, Number(absoluteTime) || 0);
    const reg = context.registry || NS.registry;
    const ownership = createOwnershipTracker();
    const runtimeDiags = [];
    const staticObstacles = (context.obstacles) || (typeof NS.buildStaticObstacles === 'function' ? NS.buildStaticObstacles(plan.entities.props) : []);
    const microStats = {
      microLocomotionCount: 0,
      microLocomotionDistance: 0,
      microLocomotionDuration: 0,
      ikContactErrorBefore: 0,
      ikContactErrorAfter: 0,
      unreachableCount: 0,
      blockedApproachCount: 0,
      footGroundError: 0,
      events: []
    };

    // Helper: áp dụng Adaptive Micro-Locomotion nếu mục tiêu nằm ngoài tầm với
    const applyMicroLocomotion = (actor, act, targetWorldPos, hand, effectiveU, isActive, stepFrac = 0.34) => {
      if (typeof NS.computeMicroLocomotion !== 'function' || !targetWorldPos) return null;
      const otherActors = Object.values(actorStates)
        .filter(o => o.actor_id !== actor.actor_id)
        .map(o => o.transform.position);
      const stepPlan = NS.computeMicroLocomotion(actor.transform, targetWorldPos, {
        hand,
        scale: actor.scale,
        obstacles: staticObstacles,
        otherActors,
        contactThreshold: 0.03
      });
      if (!stepPlan.needed) return stepPlan;

      const stepDur = Number((act.duration * stepFrac).toFixed(4));
      if (stepPlan.blocked) {
        microStats.blockedApproachCount++;
        microStats.unreachableCount++;
        if (stepPlan.diagnostic) runtimeDiags.push({ ...stepPlan.diagnostic, action_id: act.action_id, actor_id: actor.actor_id });
        microStats.events.push({
          action_id: act.action_id, actor_id: actor.actor_id, status: 'BLOCKED_APPROACH',
          stepDistance: 0, stepDuration: 0,
          ikErrorBefore: stepPlan.ikErrorBefore, ikErrorAfter: stepPlan.ikErrorAfter
        });
        return stepPlan;
      }

      microStats.microLocomotionCount++;
      microStats.microLocomotionDistance = Number((microStats.microLocomotionDistance + stepPlan.stepDistance).toFixed(4));
      microStats.microLocomotionDuration = Number((microStats.microLocomotionDuration + stepDur).toFixed(4));
      microStats.ikContactErrorBefore = Math.max(microStats.ikContactErrorBefore, stepPlan.ikErrorBefore);
      microStats.ikContactErrorAfter = Math.max(microStats.ikContactErrorAfter, stepPlan.ikErrorAfter);

      const stepU = clamp(effectiveU / Math.max(0.05, stepFrac), 0, 1);
      const pose = NS.evaluateMicroStepPose(stepPlan, stepU, { groundY: 0 });
      actor.transform.position = { ...pose.position };
      actor.transform.rotation.y = pose.yaw;
      microStats.footGroundError = Math.max(microStats.footGroundError, pose.footGroundError);

      if (isActive && stepU < 1.0) {
        actor.hipY = pose.hipY;
        actor.weightShiftX = pose.weightShiftX;
        actor.botT = pose.botT;
        actor.botP = pose.botP;
        actor.microLocomotionPhase = pose.phase;
      } else if (isActive) {
        actor.microLocomotionPhase = 'settled';
      }

      microStats.events.push({
        action_id: act.action_id, actor_id: actor.actor_id, status: 'STEP_PLANNED',
        fromPos: stepPlan.fromPos, targetPos: stepPlan.targetPos,
        stepDistance: stepPlan.stepDistance, stepDuration: stepDur,
        ikErrorBefore: stepPlan.ikErrorBefore, ikErrorAfter: stepPlan.ikErrorAfter,
        stepProgress: Number(stepU.toFixed(3)), phase: pose.phase
      });
      return stepPlan;
    };

    // 1. Khởi tạo trạng thái gốc của mọi actor, animal, prop
    const actorStates = {};
    for (const [id, a] of plan.entities.actors.entries()) {
      actorStates[id] = {
        actor_id: id,
        actor_type: 'character',
        outfit_id: a.outfit_id,
        scale: a.scale || 1.0,
        transform: {
          position: clonePt(a.transform.position),
          rotation: clonePt(a.transform.rotation),
          scale: clonePt(a.transform.scale)
        },
        bodyPitch: 0,
        headPitch: 0,
        headYaw: 0,
        sitting: false,
        hipY: 0.668,
        emotion: 'neutral',
        ikRight: null,
        ikLeft: null,
        heldObjects: [],
        activeActions: [],
        layerOwners: {}
      };
    }

    const animalStates = {};
    for (const [id, an] of plan.entities.animals.entries()) {
      animalStates[id] = {
        animal_id: id,
        species: an.species,
        generator_id: an.generator_id,
        appearance: an.appearance || {},
        behavior: an.default_behavior || 'idle',
        transform: {
          position: clonePt(an.transform.position),
          rotation: clonePt(an.transform.rotation),
          scale: clonePt(an.transform.scale)
        },
        lookPitch: undefined,
        lookYaw: undefined,
        targetId: null,
        targetAnchorPos: null,
        activeActions: []
      };
    }

    const objectStates = {};
    for (const [id, p] of plan.entities.props.entries()) {
      objectStates[id] = {
        object_id: id,
        generator_id: p.generator_id,
        type: p.type,
        state: p.initial_state || 'world', // world | held | carried | transferred | placed | consumed | hidden
        prop_variant: p.prop_variant || 'default', // whole | sliced | stuffed | wrapped
        fill_level: p.type === 'drink' ? 0.25 : 0,
        owner: null,
        hand: null,
        surface_id: null,
        attachment_anchor: null,
        placement_anchor: null,
        tiltZ: 0,
        transform: {
          position: clonePt(p.transform.position),
          rotation: clonePt(p.transform.rotation),
          scale: clonePt(p.transform.scale)
        },
        initial_transform: {
          position: clonePt(p.transform.position),
          rotation: clonePt(p.transform.rotation),
          scale: clonePt(p.transform.scale)
        },
        interaction_status: 'idle'
      };
    }

    // Helper: lấy world position của 1 thực thể bất kỳ (prop, actor, animal)
    const getEntityPos = (id, anchorId) => {
      if (!id) return null;
      if (objectStates[id]) return NS.resolveAnchorWorldPos(objectStates[id], anchorId);
      if (actorStates[id]) return { ...actorStates[id].transform.position };
      if (animalStates[id]) return { ...animalStates[id].transform.position };
      return null;
    };

    const tObj0 = now();
    // 2. Replay tất cả actions đã bắt đầu (abs_start <= t) theo thứ tự thời gian tuyệt đối
    for (const act of plan.actions) {
      if (act.abs_start > t + 1e-6) break;

      const isActive = t >= act.abs_start && t <= act.effective_end;
      const isCompleted = t > act.effective_end;
      const rawU = clamp((t - act.abs_start) / Math.max(0.01, act.duration), 0, 1);
      const effectiveU = isCompleted
        ? clamp((act.effective_end - act.abs_start) / Math.max(0.01, act.duration), 0, 1)
        : rawU;
      const phaseInfo = reg.getPhaseAt(act.action_type, effectiveU);

      // ----- A. ANIMAL ACTIONS -----
      if (act.actor_type === 'animal' && animalStates[act.actor_id]) {
        const an = animalStates[act.actor_id];
        if (isActive) {
          an.activeActions.push({ action_id: act.action_id, action_type: act.action_type, phase: phaseInfo.name, progress: Number(effectiveU.toFixed(3)) });
        }
        if ((act.action_type === 'walk' || act.action_type === 'run' || act.action_type === 'approach_target' || act.action_type === 'move') && (act.destination || act.target_id)) {
          const dest = act.destination || getEntityPos(act.target_id, act.target_anchor);
          if (dest) {
            const u = smoothstep(effectiveU);
            const from = an.transform.position;
            const nx = lerp(from.x, dest.x, u);
            const nz = lerp(from.z, dest.z, u);
            const dx = dest.x - from.x, dz = dest.z - from.z;
            if (Math.hypot(dx, dz) > 0.01) an.transform.rotation.y = Math.atan2(dx, dz);
            an.transform.position = { x: Number(nx.toFixed(4)), y: 0, z: Number(nz.toFixed(4)) };
            if (isActive) an.behavior = act.action_type === 'run' ? 'run' : 'walk';
          }
        } else if (act.action_type === 'sniff' || act.action_type === 'sniff_target') {
          const tp = getEntityPos(act.target_id, act.target_anchor || 'bread_display');
          if (tp) {
            an.targetId = act.target_id;
            an.targetAnchorPos = tp;
            const dx = tp.x - an.transform.position.x, dz = tp.z - an.transform.position.z;
            if (Math.hypot(dx, dz) > 0.01 && isActive) an.transform.rotation.y = Math.atan2(dx, dz);
          }
          if (isActive) an.behavior = 'sniff';
        } else if (act.action_type === 'look_at' || act.action_type === 'react') {
          const tp = getEntityPos(act.target_id, act.target_anchor);
          if (tp && isActive) {
            an.targetId = act.target_id;
            an.targetAnchorPos = tp;
            const dx = tp.x - an.transform.position.x;
            const dy = (tp.y + 1.1) - (an.transform.position.y + 0.45);
            const dz = tp.z - an.transform.position.z;
            const targetYaw = Math.atan2(dx, dz);
            const relYaw = clamp(targetYaw - an.transform.rotation.y, -0.75, 0.75);
            an.lookYaw = Number(relYaw.toFixed(3));
            an.lookPitch = Number(clamp(-Math.atan2(dy, Math.max(0.25, Math.hypot(dx, dz))), -0.65, 0.55).toFixed(3));
            if (an.behavior === 'walk' || an.behavior === 'sniff') an.behavior = 'idle';
          }
        } else if (act.action_type === 'tail_wag' && isActive) {
          an.behavior = 'tail_wag';
        } else if ((act.action_type === 'stop' || act.action_type === 'sit' || act.action_type === 'bark') && isActive) {
          an.behavior = act.action_type;
        }
        continue;
      }

      // ----- B. CHARACTER ACTIONS -----
      const actor = actorStates[act.actor_id];
      if (!actor) continue;

      if (isActive) {
        actor.activeActions.push({
          action_id: act.action_id,
          action_type: act.action_type,
          channel: act.channel,
          hand: act.hand,
          phase: phaseInfo.name,
          progress: Number(effectiveU.toFixed(3))
        });
        actor.layerOwners[act.channel] = { action_id: act.action_id, priority: act.priority };
        if (act.emotion) actor.emotion = act.emotion;
      }

      // B1. Locomotion (walk_to, run_to, move, approach, turn)
      if ((act.action_type === 'walk' || act.action_type === 'walk_to' || act.action_type === 'run' || act.action_type === 'run_to' || act.action_type === 'move' || act.action_type === 'approach') && act.destination) {
        const u = smoothstep(effectiveU);
        const from = actor.transform.position;
        const dx = act.destination.x - from.x, dz = act.destination.z - from.z;
        if (Math.hypot(dx, dz) > 0.02) actor.transform.rotation.y = Math.atan2(dx, dz);
        actor.transform.position = {
          x: Number(lerp(from.x, act.destination.x, u).toFixed(4)),
          y: Number(lerp(from.y, act.destination.y, u).toFixed(4)),
          z: Number(lerp(from.z, act.destination.z, u).toFixed(4))
        };
      } else if (act.action_type === 'turn' && act.target_id) {
        const tp = getEntityPos(act.target_id);
        if (tp) {
          const targetYaw = Math.atan2(tp.x - actor.transform.position.x, tp.z - actor.transform.position.z);
          actor.transform.rotation.y = lerp(actor.transform.rotation.y, targetYaw, smoothstep(effectiveU));
        }
      }

      // B2. Sit down / Stand up / Pull chair
      if (act.action_type === 'sit' || act.action_type === 'sit_down') {
        const seatPos = act.target_id ? getEntityPos(act.target_id, 'seat_center') : null;
        const k = smoothstep(clamp((effectiveU - 0.35) / 0.5, 0, 1));
        if (seatPos) {
          const uMove = smoothstep(clamp(effectiveU / 0.4, 0, 1));
          actor.transform.position.x = lerp(actor.transform.position.x, seatPos.x, uMove);
          actor.transform.position.z = lerp(actor.transform.position.z, seatPos.z, uMove);
        }
        actor.hipY = lerp(0.668, 0.425, k);
        actor.sitting = k > 0.5;
        actor.bodyPitch = lerp(0, 0.06, k);
      } else if (act.action_type === 'stand' || act.action_type === 'stand_up') {
        const k = smoothstep(effectiveU);
        actor.hipY = lerp(0.425, 0.668, k);
        actor.sitting = k < 0.5;
      } else if ((act.action_type === 'pull_chair' || act.action_type === 'move_chair') && act.target_id && objectStates[act.target_id]) {
        const chair = objectStates[act.target_id];
        if (act.destination) {
          const u = smoothstep(effectiveU);
          chair.transform.position = NS.lerpPt(chair.transform.position, act.destination, u);
        }
      }

      // B3. Gaze (look_at)
      if (act.action_type === 'look_at' && act.target_id && isActive) {
        const tp = getEntityPos(act.target_id, act.target_anchor);
        if (tp) {
          const dx = tp.x - actor.transform.position.x;
          const dy = tp.y - (actor.transform.position.y + 1.45 * actor.scale);
          const dz = tp.z - actor.transform.position.z;
          const yawTo = Math.atan2(dx, dz);
          actor.headYaw = Number(clamp(yawTo - actor.transform.rotation.y, -0.75, 0.75).toFixed(3));
          actor.headPitch = Number(clamp(-Math.atan2(dy, Math.max(0.25, Math.hypot(dx, dz))), -0.45, 0.55).toFixed(3));
        }
      }

      // B4. Prop Pick Up (pick_up / pickup / take_bread / take_glass / pick_up_pitcher)
      const isPickUp = ['pick_up', 'pickup', 'take_bread', 'take_glass', 'pick_up_pitcher'].includes(act.action_type);
      if (isPickUp && act.target_id && objectStates[act.target_id]) {
        const obj = objectStates[act.target_id];
        const hand = act.hand || 'right';
        const contactFrac = (act.template.interaction_mapping && act.template.interaction_mapping.contactPhase) || 0.54;
        const tContact = act.abs_start + act.duration * contactFrac;
        const objGripPos = NS.resolveAnchorWorldPos(obj, act.target_anchor || 'hand_grip');

        // Adaptive Micro-Locomotion nếu đạo cụ nằm ngoài tầm với trước khi reach
        applyMicroLocomotion(actor, act, objGripPos, hand, effectiveU, isActive, 0.34);
        const restPos = NS.getRestHandWorldPos(actor.transform, hand, actor.scale);

        if (t >= tContact && !act.interrupted_by) {
          const res = ownership.ganSoHuu(obj.object_id, actor.actor_id, tContact, hand);
          if (res.ok) {
            obj.owner = actor.actor_id;
            obj.hand = hand;
            obj.state = 'held';
            obj.attachment_anchor = hand === 'left' ? 'hand_left' : 'hand_right';
            obj.interaction_status = 'attached';
          }
        }
        if (isActive) {
          let handTarget;
          if (effectiveU < contactFrac) {
            const reachU = smoothstep(clamp((effectiveU - 0.25) / Math.max(0.05, contactFrac - 0.25), 0, 1));
            handTarget = NS.lerpPt(restPos, objGripPos, reachU);
          } else {
            const recU = smoothstep(clamp((effectiveU - contactFrac) / Math.max(0.05, 1 - contactFrac), 0, 1));
            const carryPos = { x: restPos.x, y: restPos.y + 0.08, z: restPos.z + 0.05 };
            handTarget = NS.lerpPt(objGripPos, carryPos, recU);
          }
          const ik = NS.solveHandIK(actor.transform, handTarget, { hand, scale: actor.scale });
          if (ik.diagnostic) runtimeDiags.push({ ...ik.diagnostic, action_id: act.action_id, actor_id: actor.actor_id });
          if (hand === 'left') actor.ikLeft = ik; else actor.ikRight = ik;
          actor.bodyPitch = Math.max(actor.bodyPitch, 0.10 * Math.sin(effectiveU * Math.PI));
        }
      }

      // B5. Prop Put Down / Place (put_down / place / place_on_board / place_glass)
      const isPutDown = ['put_down', 'place', 'place_on_board', 'place_glass'].includes(act.action_type);
      if (isPutDown && act.target_id && objectStates[act.target_id]) {
        const obj = objectStates[act.target_id];
        const hand = obj.hand || act.hand || 'right';
        const contactFrac = (act.template.interaction_mapping && act.template.interaction_mapping.contactPhase) || 0.62;
        const tContact = act.abs_start + act.duration * contactFrac;
        const surfacePos = act.placement_position
          || (act.surface_id && getEntityPos(act.surface_id, act.target_anchor || 'placement_surface'))
          || { x: obj.initial_transform.position.x, y: obj.initial_transform.position.y, z: obj.initial_transform.position.z };

        // Adaptive Micro-Locomotion nếu vị trí đặt nằm ngoài tầm với
        applyMicroLocomotion(actor, act, surfacePos, hand, effectiveU, isActive, 0.34);
        const restPos = NS.getRestHandWorldPos(actor.transform, hand, actor.scale);

        if (t >= tContact && !act.interrupted_by) {
          const res = ownership.thaSoHuu(obj.object_id, actor.actor_id, tContact, act.surface_id || 'counter', [surfacePos.x, surfacePos.y, surfacePos.z]);
          if (res.ok) {
            obj.owner = null;
            obj.hand = null;
            obj.state = 'placed';
            obj.surface_id = act.surface_id || 'counter';
            obj.placement_anchor = act.target_anchor || 'placement_surface';
            obj.attachment_anchor = null;
            obj.tiltZ = 0;
            obj.transform.position = clonePt(surfacePos);
            obj.interaction_status = 'placed';
          }
        }
        if (isActive) {
          let handTarget;
          if (effectiveU < contactFrac) {
            const reachU = smoothstep(clamp((effectiveU - 0.22) / Math.max(0.05, contactFrac - 0.22), 0, 1));
            handTarget = NS.lerpPt(restPos, surfacePos, reachU);
          } else {
            const recU = smoothstep(clamp((effectiveU - contactFrac) / Math.max(0.05, 1 - contactFrac), 0, 1));
            handTarget = NS.lerpPt(surfacePos, restPos, recU);
          }
          const ik = NS.solveHandIK(actor.transform, handTarget, { hand, scale: actor.scale });
          if (ik.diagnostic) runtimeDiags.push({ ...ik.diagnostic, action_id: act.action_id, actor_id: actor.actor_id });
          if (hand === 'left') actor.ikLeft = ik; else actor.ikRight = ik;
        }
      }

      // B6. Food Preparation (cut, add_ingredient, assemble_food, wrap_food)
      if (['cut', 'add_ingredient', 'assemble_food', 'wrap_food'].includes(act.action_type) && act.target_id && objectStates[act.target_id]) {
        const obj = objectStates[act.target_id];
        const contactFrac = (act.template.interaction_mapping && act.template.interaction_mapping.contactPhase) || 0.55;
        const tContact = act.abs_start + act.duration * contactFrac;
        if (t >= tContact && !act.interrupted_by) {
          const nextVariant = (act.resulting_state && act.resulting_state.prop_variant)
            || (act.template.state_effects && act.template.state_effects.target_prop_state);
          if (nextVariant) obj.prop_variant = nextVariant;
        }
        if (isActive) {
          const basePos = clonePt(obj.transform.position);
          const osc = Math.sin(effectiveU * Math.PI * 6) * 0.05;
          const handTarget = { x: basePos.x + osc, y: basePos.y + 0.08 + Math.abs(osc) * 0.5, z: basePos.z };
          const ik = NS.solveHandIK(actor.transform, handTarget, { hand: act.hand || 'right', scale: actor.scale });
          actor.ikRight = ik;
          actor.bodyPitch = Math.max(actor.bodyPitch, 0.14);
          actor.headPitch = Math.max(actor.headPitch, 0.25);
        }
      }

      // B7. Drink Pouring (pour_drink)
      if (act.action_type === 'pour_drink' && act.target_id && objectStates[act.target_id]) {
        const glass = objectStates[act.target_id];
        const pitcherId = (act.interaction && act.interaction.tool_id) || Object.values(objectStates).find(o => o.owner === actor.actor_id && o.hand === 'right')?.object_id;
        const pitcher = pitcherId ? objectStates[pitcherId] : null;
        const pourStart = act.abs_start + act.duration * 0.34;
        const pourEnd = act.abs_start + act.duration * 0.76;

        if (t >= pourStart && !act.interrupted_by) {
          const fillU = clamp((t - pourStart) / Math.max(0.05, pourEnd - pourStart), 0, 1);
          glass.fill_level = Number(lerp(0.25, 0.92, fillU).toFixed(3));
          if (fillU >= 0.95) glass.prop_variant = 'filled';
        }
        if (isActive) {
          const pourSpot = { x: glass.transform.position.x + 0.08, y: glass.transform.position.y + 0.24, z: glass.transform.position.z };
          const restPos = NS.getRestHandWorldPos(actor.transform, 'right', actor.scale);
          let handTarget = restPos;
          let tilt = 0;
          if (effectiveU < 0.34) {
            handTarget = NS.lerpPt(restPos, pourSpot, smoothstep(effectiveU / 0.34));
          } else if (effectiveU <= 0.76) {
            handTarget = pourSpot;
            tilt = 0.68 * Math.sin(((effectiveU - 0.34) / 0.42) * Math.PI);
          } else {
            handTarget = NS.lerpPt(pourSpot, restPos, smoothstep((effectiveU - 0.76) / 0.24));
          }
          const ik = NS.solveHandIK(actor.transform, handTarget, { hand: 'right', scale: actor.scale });
          actor.ikRight = ik;
          if (pitcher) pitcher.tiltZ = Number(tilt.toFixed(3));
        } else if (pitcher && isCompleted) {
          pitcher.tiltZ = 0;
        }
      }

      // B8. Multi-Actor Handover (handover / serve_food)
      if ((act.action_type === 'handover' || act.action_type === 'serve_food') && act.target_id && act.receiver_id && objectStates[act.target_id] && actorStates[act.receiver_id]) {
        const obj = objectStates[act.target_id];
        const receiver = actorStates[act.receiver_id];
        const contactFrac = (act.template.interaction_mapping && act.template.interaction_mapping.contactPhase) || 0.52;
        const tContact = act.abs_start + act.duration * contactFrac;
        const hoInitial = NS.solveHandoverPoint(actor.transform, receiver.transform);

        // Adaptive Micro-Locomotion cho cả giver và receiver nếu trung điểm trao vượt tầm với
        applyMicroLocomotion(actor, act, hoInitial.point, 'right', effectiveU, isActive, 0.30);
        applyMicroLocomotion(receiver, act, hoInitial.point, 'right', effectiveU, isActive, 0.30);
        const ho = NS.solveHandoverPoint(actor.transform, receiver.transform);

        if (ho.collisionWarning) {
          runtimeDiags.push({ severity: 'WARNING', code: 'ACTOR_COLLISION', action_id: act.action_id, message: `Giver "${actor.actor_id}" and receiver "${receiver.actor_id}" are too close (${ho.actorDist}m).` });
        }

        // Luôn bắt đầu phiên chuyển giao qua taoQuanLyVat()
        const trStart = ownership.chuyenGiao(obj.object_id, actor.actor_id, receiver.actor_id, act.abs_start, tContact, act.abs_end, actor.transform.position, receiver.transform.position);
        if (!trStart.ok) {
          runtimeDiags.push({ severity: 'ERROR', code: trStart.code, action_id: act.action_id, actor_id: actor.actor_id, message: `Invalid handover of "${obj.object_id}".` });
        } else if (act.interrupted_by && act.interrupted_at < tContact) {
          // Bị ngắt trước thời điểm tiếp xúc -> hoàn trả cho giver!
          ownership.huyChuyenGiao(obj.object_id, act.interrupted_at, `interrupted_by:${act.interrupted_by}`);
          obj.owner = actor.actor_id;
          obj.state = 'held';
          obj.interaction_status = 'handover_interrupted';
        } else if (t >= tContact) {
          const done = ownership.hoanTatChuyenGiao(obj.object_id, t);
          if (done.ok && done.committed) {
            obj.owner = receiver.actor_id;
            obj.hand = 'right';
            obj.state = 'held';
            obj.attachment_anchor = 'hand_right';
            obj.interaction_status = 'transferred';
          }
        } else {
          obj.interaction_status = 'handover_in_progress';
        }

        if (isActive) {
          const giverRest = NS.getRestHandWorldPos(actor.transform, 'right', actor.scale);
          const recRest = NS.getRestHandWorldPos(receiver.transform, 'right', receiver.scale);
          let giverHand, recHand;
          if (effectiveU < contactFrac) {
            const u = smoothstep(effectiveU / Math.max(0.05, contactFrac));
            giverHand = NS.lerpPt(giverRest, ho.point, u);
            recHand = NS.lerpPt(recRest, ho.point, u);
          } else {
            const u = smoothstep((effectiveU - contactFrac) / Math.max(0.05, 1 - contactFrac));
            giverHand = NS.lerpPt(ho.point, giverRest, u);
            recHand = NS.lerpPt(ho.point, recRest, u);
          }
          actor.ikRight = NS.solveHandIK(actor.transform, giverHand, { hand: 'right', scale: actor.scale });
          receiver.ikRight = NS.solveHandIK(receiver.transform, recHand, { hand: 'right', scale: receiver.scale });
          receiver.activeActions.push({ action_id: `${act.action_id}_recv`, action_type: 'receive', channel: 'arm_hand', hand: 'right', phase: phaseInfo.name, progress: Number(effectiveU.toFixed(3)) });
        }
      }
    }

    const objectStateMs = Number((now() - tObj0).toFixed(3));

    // 3. Đồng bộ world transform của mọi vật thể đang được cầm (attached to owner's hand!)
    const tTr0 = now();
    for (const obj of Object.values(objectStates)) {
      if (obj.owner && actorStates[obj.owner]) {
        const ownerActor = actorStates[obj.owner];
        if (!ownerActor.heldObjects.includes(obj.object_id)) ownerActor.heldObjects.push(obj.object_id);
        const hand = obj.hand || 'right';
        const ik = hand === 'left' ? ownerActor.ikLeft : ownerActor.ikRight;
        const handWorld = ik ? ik.clampedTarget : NS.getRestHandWorldPos(ownerActor.transform, hand, ownerActor.scale);
        obj.transform.position = {
          x: Number(handWorld.x.toFixed(4)),
          y: Number(handWorld.y.toFixed(4)),
          z: Number(handWorld.z.toFixed(4))
        };
        obj.transform.rotation = {
          x: 0,
          y: ownerActor.transform.rotation.y || 0,
          z: obj.tiltZ || 0
        };
      }
    }
    const transformMs = Number((now() - tTr0).toFixed(3));
    const totalEvalMs = Number((now() - tEval0).toFixed(3));

    // Xác định scene hiện tại theo t (nửa khoảng [abs_start, abs_end), scene cuối nhận cả abs_end)
    let currentScene = plan.scenes[0] || null;
    for (let i = 0; i < plan.scenes.length; i++) {
      const sc = plan.scenes[i];
      const isLast = i === plan.scenes.length - 1;
      if (t >= sc.abs_start - 1e-6 && (isLast ? t <= sc.abs_end + 1e-6 : t < sc.abs_end - 1e-6)) {
        currentScene = sc;
        break;
      }
    }

    return {
      absolute_time: Number(t.toFixed(4)),
      scene: currentScene,
      actors: actorStates,
      animals: animalStates,
      objects: objectStates,
      ownershipIntegrity: ownership.kiemTraToanVen(),
      diagnostics: [...plan.diagnostics, ...ownership.issues, ...runtimeDiags],
      metrics: {
        eval_ms: totalEvalMs,
        object_state_ms: objectStateMs,
        transform_ms: transformMs,
        microLocomotion: microStats
      }
    };
  }

  function getActorStateAt(plan, actorId, absoluteTime, context = {}) {
    const res = evaluateActionsAt(plan, absoluteTime, context);
    return res.actors[actorId] || res.animals[actorId] || null;
  }

  function getObjectStateAt(plan, objectId, absoluteTime, context = {}) {
    const res = evaluateActionsAt(plan, absoluteTime, context);
    return res.objects[objectId] || null;
  }

  function getOwnershipAt(plan, objectId, absoluteTime, context = {}) {
    const obj = getObjectStateAt(plan, objectId, absoluteTime, context);
    if (!obj) return null;
    return {
      object_id: obj.object_id,
      owner: obj.owner,
      hand: obj.hand,
      state: obj.state,
      surface_id: obj.surface_id,
      interaction_status: obj.interaction_status
    };
  }

  // Continuity snapshot tại ranh giới chuyển scene (sceneIndex)
  function getSceneContinuitySnapshot(plan, sceneIndex, context = {}) {
    const sc = plan.scenes[sceneIndex];
    if (!sc) return null;
    return evaluateActionsAt(plan, sc.abs_start, context);
  }

  NS.evaluateActionsAt = evaluateActionsAt;
  NS.getActorStateAt = getActorStateAt;
  NS.getObjectStateAt = getObjectStateAt;
  NS.getOwnershipAt = getOwnershipAt;
  NS.getSceneContinuitySnapshot = getSceneContinuitySnapshot;
})(typeof window !== 'undefined' ? window : globalThis);
