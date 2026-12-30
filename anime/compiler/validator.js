// STRICT JSON VALIDATOR — EPISODE JSON V2 (Phase 1)
// Kiểm tra chặt cú pháp JSON, schema_version, kiểu dữ liệu, trùng ID, tham chiếu, transform, timeline, xung đột hành động và tương thích generator.
(function (root) {
  const NS = root.EpisodeEngine || (root.EpisodeEngine = {});

  const ENUMS = {
    quality_profile: new Set(['preview', 'production', 'ultra']),
    time_of_day: new Set(['morning', 'noon', 'afternoon', 'evening', 'night', 'indoor_day', 'indoor_night']),
    weather: new Set(['sunny', 'cloudy', 'rainy', 'windy', 'foggy', 'clear']),
    species: new Set(['dog', 'cat', 'chicken', 'bird']),
    env_category: new Set(['background', 'neighborhood', 'building', 'room', 'street', 'shop', 'furniture', 'decoration', 'vegetation']),
    anchor_type: new Set([
      'standing_anchor', 'sitting_anchor', 'entrance_anchor', 'exit_anchor',
      'interaction_anchor', 'hand_grip_anchor', 'object_target_anchor', 'camera_anchor'
    ]),
    action_type: new Set([
      'idle', 'move', 'walk', 'walk_to', 'run', 'run_to', 'approach', 'retreat', 'turn', 'sit', 'sit_down', 'stand', 'stand_up',
      'gesture', 'clean', 'pickup', 'pick_up', 'place', 'put_down', 'handover', 'receive', 'use',
      'reach', 'grab', 'hold', 'release', 'pull', 'push', 'lift', 'carry', 'point', 'wave',
      'bend', 'crouch', 'squat', 'lean', 'kneel',
      'interact', 'look_at', 'react', 'greet', 'call', 'listen', 'nod', 'shake_head', 'point_at', 'talk_to', 'laugh_with',
      'take_bread', 'place_on_board', 'cut', 'add_ingredient', 'assemble_food', 'wrap_food', 'serve_food',
      'take_glass', 'pick_up_pitcher', 'pour_drink', 'place_glass', 'drink',
      'scale', 'sniff', 'sniff_target', 'bark', 'tail_wag', 'approach_target', 'follow_actor',
      'open_door', 'close_door', 'pull_chair', 'move_chair', 'switch_object_state', 'activate_object',
      'enter', 'exit', 'stop'
    ]),
    channel: new Set(['full_body', 'locomotion', 'torso', 'arm_hand', 'head_gaze', 'face_mouth']),
    dialogue_type: new Set(['narration', 'direct_dialogue', 'internal_monologue', 'offscreen_dialogue']),
    lip_sync_mode: new Set(['auto', 'enabled', 'disabled']),
    shot_type: new Set([
      'wide', 'establishing', 'medium', 'close_up', 'extreme_close_up',
      'two_shot', 'over_the_shoulder', 'reaction', 'tracking', 'insert',
      'follow', 'dolly', 'pan', 'tilt'
    ]),
    movement: new Set(['static', 'dolly_in', 'dolly_out', 'pan_left', 'pan_right', 'tilt_up', 'tilt_down', 'track', 'follow']),
    transition: new Set(['cut', 'fade', 'whip', 'graffiti', 'flash', 'wipe', 'smooth']),
    layer_role: new Set(['background', 'interaction_stage', 'foreground'])
  };

  // Danh mục generator đã triển khai ở renderer hiện tại vs dự kiến ở P3/P4
  const IMPLEMENTED_GENERATORS = new Set([
    'sdf_humanoid_v1', 'legacy_vai_v1', 'mesh_prop_v1', 'legacy_vat_v1',
    'legacy_kho_v1', 'khuon_room_v1'
  ]);

  const GEN_ID_RE = /^[a-z][a-z0-9_.-]{1,63}$/;
  const SEMVER_RE = /^\d+\.\d+\.\d+$/;
  const SCHEMA_V2_RE = /^2\.\d+\.\d+$/;

  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const isNum = v => typeof v === 'number' && Number.isFinite(v);
  const isStr = v => typeof v === 'string' && v.trim().length > 0;

  function defaultChannelForAction(actionType) {
    if (['walk', 'run', 'move', 'enter', 'exit', 'turn'].includes(actionType)) return 'locomotion';
    if (['sit', 'stand', 'idle', 'stop'].includes(actionType)) return 'full_body';
    if (['look_at', 'react'].includes(actionType)) return 'head_gaze';
    if (['bark', 'sniff'].includes(actionType)) return 'full_body';
    return 'arm_hand';
  }

  function validateEpisodeV2(input, opts = {}) {
    const errors = [];
    const warnings = [];
    const addErr = (path, code, message, extra = {}) => errors.push({ severity: 'ERROR', path, code, message, ...extra });
    const addWarn = (path, code, message, extra = {}) => warnings.push({ severity: 'WARNING', path, code, message, ...extra });

    // 1. JSON syntax
    let data = input;
    if (typeof input === 'string') {
      try {
        data = JSON.parse(input);
      } catch (e) {
        addErr('$', 'INVALID_JSON_SYNTAX', `Invalid JSON syntax: ${e.message}`);
        return buildResult(errors, warnings, null);
      }
    }
    if (!isObj(data)) {
      addErr('$', 'INVALID_ROOT_TYPE', 'Episode JSON root must be a JSON object.');
      return buildResult(errors, warnings, null);
    }

    // 2. Schema version & top-level required fields
    if (!isStr(data.schema_version)) {
      addErr('schema_version', 'MISSING_REQUIRED_FIELD', 'Missing required string field: schema_version');
    } else if (!SCHEMA_V2_RE.test(data.schema_version)) {
      addErr('schema_version', 'INVALID_SCHEMA_VERSION', `Unsupported schema_version "${data.schema_version}". Expected 2.x.x.`);
    }

    for (const req of ['episode_id', 'series_id', 'title']) {
      if (!isStr(data[req])) addErr(req, 'MISSING_REQUIRED_FIELD', `Missing or empty required string field: ${req}`);
    }
    if (opts.seenEpisodeIds && isStr(data.episode_id) && opts.seenEpisodeIds.has(data.episode_id)) {
      addErr('episode_id', 'DUPLICATE_EPISODE_ID', `Duplicate episode_id: ${data.episode_id}`);
    }

    // Helpers for transform & dimensions
    const checkVec3 = (v, path, requirePositive = false) => {
      if (!isObj(v)) { addErr(path, 'INVALID_TRANSFORM', `${path} must be an object {x, y, z}.`); return; }
      for (const axis of ['x', 'y', 'z']) {
        if (!isNum(v[axis])) addErr(`${path}.${axis}`, 'INVALID_TRANSFORM', `${path}.${axis} must be a finite number.`);
        else if (requirePositive && v[axis] <= 0) addErr(`${path}.${axis}`, 'INVALID_TRANSFORM', `${path}.${axis} must be > 0.`);
      }
    };
    const checkTransform = (tr, path) => {
      if (tr === undefined) return;
      if (!isObj(tr)) { addErr(path, 'INVALID_TRANSFORM', `${path} must be an object.`); return; }
      if (tr.position !== undefined) checkVec3(tr.position, `${path}.position`, false);
      if (tr.rotation !== undefined) checkVec3(tr.rotation, `${path}.rotation`, false);
      if (tr.scale !== undefined) checkVec3(tr.scale, `${path}.scale`, true);
    };
    const checkDimensions = (dim, path) => {
      if (dim === undefined) return;
      if (!isObj(dim)) { addErr(path, 'INVALID_DATA_TYPE', `${path} must be an object {width, height, depth}.`); return; }
      for (const k of ['width', 'height', 'depth']) {
        if (!isNum(dim[k]) || dim[k] <= 0) addErr(`${path}.${k}`, 'INVALID_DATA_TYPE', `${path}.${k} must be a number > 0.`);
      }
    };
    const checkGenerator = (obj, path) => {
      const hasProcedural = !!(root.ProceduralAssetFactory && root.ProceduralAssetFactory.registry && root.ProceduralAssetFactory.registry.has(obj.generator_id));
      if (!isStr(obj.generator_id)) {
        addErr(`${path}.generator_id`, 'MISSING_REQUIRED_FIELD', 'Missing required field: generator_id');
      } else if (!GEN_ID_RE.test(obj.generator_id)) {
        addErr(`${path}.generator_id`, 'INVALID_GENERATOR_ID', `Invalid generator_id format: "${obj.generator_id}"`);
      } else if (!IMPLEMENTED_GENERATORS.has(obj.generator_id) && !hasProcedural) {
        addWarn(`${path}.generator_id`, 'GENERATOR_NOT_YET_IMPLEMENTED', `Asset generator "${obj.generator_id}" is valid in schema but not yet implemented in Phase 1 renderer (scheduled for later phases).`, {
          generator_id: obj.generator_id, generator_version: obj.generator_version || null
        });
      }
      if (!isStr(obj.generator_version) || !SEMVER_RE.test(obj.generator_version)) {
        addErr(`${path}.generator_version`, 'INVALID_GENERATOR_VERSION', `Invalid generator_version "${obj.generator_version}". Expected semver x.y.z.`);
      }
    };
    const checkAnchors = (anchors, path, anchorSet) => {
      if (anchors === undefined) return;
      if (!Array.isArray(anchors)) { addErr(path, 'INVALID_DATA_TYPE', `${path} must be an array.`); return; }
      anchors.forEach((a, i) => {
        const ap = `${path}[${i}]`;
        if (!isObj(a)) { addErr(ap, 'INVALID_NESTED_STRUCTURE', `${ap} must be an object.`); return; }
        if (!isStr(a.anchor_id)) addErr(`${ap}.anchor_id`, 'MISSING_REQUIRED_FIELD', 'Missing anchor_id');
        else if (anchorSet) {
          if (anchorSet.has(a.anchor_id)) addErr(`${ap}.anchor_id`, 'DUPLICATE_ID', `Duplicate anchor_id: ${a.anchor_id}`);
          anchorSet.add(a.anchor_id);
        }
        if (!isStr(a.type) || !ENUMS.anchor_type.has(a.type)) {
          addErr(`${ap}.type`, 'UNSUPPORTED_ENUM', `Unsupported anchor type: "${a.type}"`);
        }
        if (!isObj(a.transform)) addErr(`${ap}.transform`, 'MISSING_REQUIRED_FIELD', 'Anchor requires transform.');
        else checkTransform(a.transform, `${ap}.transform`);
      });
    };

    // 3. Metadata
    if (!isObj(data.metadata)) {
      addErr('metadata', 'MISSING_REQUIRED_FIELD', 'Missing required object: metadata');
    } else {
      const m = data.metadata;
      if (!isNum(m.duration) || m.duration <= 0) addErr('metadata.duration', 'INVALID_DURATION', 'metadata.duration must be a number > 0.');
      if (!Number.isInteger(m.fps) || m.fps < 12 || m.fps > 60) addErr('metadata.fps', 'INVALID_DATA_TYPE', 'metadata.fps must be an integer between 12 and 60.');
      if (!Number.isInteger(m.seed) || m.seed < 0) addErr('metadata.seed', 'INVALID_DATA_TYPE', 'metadata.seed must be a non-negative integer.');
      if (!isStr(m.quality_profile) || !ENUMS.quality_profile.has(m.quality_profile)) {
        addErr('metadata.quality_profile', 'UNSUPPORTED_ENUM', `Unsupported quality_profile: "${m.quality_profile}"`);
      }
      if (!isObj(m.resolution) || !Number.isInteger(m.resolution.width) || !Number.isInteger(m.resolution.height) || m.resolution.width <= 0 || m.resolution.height <= 0) {
        addErr('metadata.resolution', 'INVALID_DATA_TYPE', 'metadata.resolution must contain positive integers {width, height}.');
      }
    }

    // 4. Assets (Characters, Animals, Props, Environments)
    const charIds = new Set();
    const animalIds = new Set();
    const propIds = new Set();
    const envIds = new Set();
    const locationIds = new Set();
    const locationAnchors = new Map();

    if (!isObj(data.assets)) {
      addErr('assets', 'MISSING_REQUIRED_FIELD', 'Missing required object: assets');
    } else {
      const A = data.assets;
      // Characters
      if (!Array.isArray(A.characters) || A.characters.length === 0) {
        addErr('assets.characters', 'MISSING_REQUIRED_FIELD', 'assets.characters must be a non-empty array.');
      } else {
        A.characters.forEach((c, i) => {
          const p = `assets.characters[${i}]`;
          if (!isObj(c)) { addErr(p, 'INVALID_NESTED_STRUCTURE', `${p} must be an object.`); return; }
          if (!isStr(c.character_id)) addErr(`${p}.character_id`, 'MISSING_REQUIRED_FIELD', 'Missing character_id');
          else if (charIds.has(c.character_id)) addErr(`${p}.character_id`, 'DUPLICATE_CHARACTER_ID', `Duplicate character_id: ${c.character_id}`);
          else charIds.add(c.character_id);
          if (!isStr(c.name)) addErr(`${p}.name`, 'MISSING_REQUIRED_FIELD', 'Missing character name');
          checkGenerator(c, p);
          checkDimensions(c.dimensions, `${p}.dimensions`);
          checkTransform(c.default_transform, `${p}.default_transform`);
        });
      }
      // Animals (optional array)
      if (A.animals !== undefined) {
        if (!Array.isArray(A.animals)) addErr('assets.animals', 'INVALID_DATA_TYPE', 'assets.animals must be an array.');
        else {
          A.animals.forEach((an, i) => {
            const p = `assets.animals[${i}]`;
            if (!isObj(an)) { addErr(p, 'INVALID_NESTED_STRUCTURE', `${p} must be an object.`); return; }
            if (!isStr(an.animal_id)) addErr(`${p}.animal_id`, 'MISSING_REQUIRED_FIELD', 'Missing animal_id');
            else if (animalIds.has(an.animal_id) || charIds.has(an.animal_id)) addErr(`${p}.animal_id`, 'DUPLICATE_ID', `Duplicate animal_id: ${an.animal_id}`);
            else animalIds.add(an.animal_id);
            if (!isStr(an.species) || !ENUMS.species.has(an.species)) addErr(`${p}.species`, 'UNSUPPORTED_ENUM', `Unsupported animal species: "${an.species}"`);
            if (an.scale !== undefined && (!isNum(an.scale) || an.scale <= 0)) addErr(`${p}.scale`, 'INVALID_DATA_TYPE', 'Animal scale must be > 0.');
            checkGenerator(an, p);
            checkTransform(an.default_transform, `${p}.default_transform`);
            checkAnchors(an.interaction_points, `${p}.interaction_points`, null);
          });
        }
      }
      // Props
      if (!Array.isArray(A.props)) {
        addErr('assets.props', 'MISSING_REQUIRED_FIELD', 'assets.props must be an array.');
      } else {
        A.props.forEach((pr, i) => {
          const p = `assets.props[${i}]`;
          if (!isObj(pr)) { addErr(p, 'INVALID_NESTED_STRUCTURE', `${p} must be an object.`); return; }
          if (!isStr(pr.prop_id)) addErr(`${p}.prop_id`, 'MISSING_REQUIRED_FIELD', 'Missing prop_id');
          else if (propIds.has(pr.prop_id)) addErr(`${p}.prop_id`, 'DUPLICATE_ID', `Duplicate prop_id: ${pr.prop_id}`);
          else propIds.add(pr.prop_id);
          if (!isStr(pr.type)) addErr(`${p}.type`, 'MISSING_REQUIRED_FIELD', 'Missing prop type');
          checkGenerator(pr, p);
          checkDimensions(pr.dimensions, `${p}.dimensions`);
          checkTransform(pr.transform, `${p}.transform`);
          checkAnchors(pr.interaction_points, `${p}.interaction_points`, null);
          checkAnchors(pr.grip_points, `${p}.grip_points`, null);
        });
      }
      // Environments (hierarchical)
      const walkEnv = (env, p) => {
        if (!isObj(env)) { addErr(p, 'INVALID_NESTED_STRUCTURE', `${p} must be an object.`); return; }
        if (!isStr(env.environment_id)) addErr(`${p}.environment_id`, 'MISSING_REQUIRED_FIELD', 'Missing environment_id');
        else if (envIds.has(env.environment_id)) addErr(`${p}.environment_id`, 'DUPLICATE_ID', `Duplicate environment_id: ${env.environment_id}`);
        else envIds.add(env.environment_id);
        if (env.category !== undefined && !ENUMS.env_category.has(env.category)) {
          addErr(`${p}.category`, 'UNSUPPORTED_ENUM', `Unsupported environment category: "${env.category}"`);
        }
        checkGenerator(env, p);
        checkDimensions(env.dimensions, `${p}.dimensions`);
        checkTransform(env.transform, `${p}.transform`);
        checkAnchors(env.anchors, `${p}.anchors`, null);
        if (env.children !== undefined) {
          if (!Array.isArray(env.children)) addErr(`${p}.children`, 'INVALID_DATA_TYPE', `${p}.children must be an array.`);
          else env.children.forEach((ch, ci) => walkEnv(ch, `${p}.children[${ci}]`));
        }
      };
      if (!Array.isArray(A.environments)) {
        addErr('assets.environments', 'MISSING_REQUIRED_FIELD', 'assets.environments must be an array.');
      } else {
        A.environments.forEach((env, i) => walkEnv(env, `assets.environments[${i}]`));
      }
    }

    // 5. World & Locations
    if (!isObj(data.world)) {
      addErr('world', 'MISSING_REQUIRED_FIELD', 'Missing required object: world');
    } else {
      const W_ = data.world;
      if (!isStr(W_.world_id)) addErr('world.world_id', 'MISSING_REQUIRED_FIELD', 'Missing world.world_id');
      if (!isStr(W_.time_of_day) || !ENUMS.time_of_day.has(W_.time_of_day)) {
        addErr('world.time_of_day', 'UNSUPPORTED_ENUM', `Unsupported world.time_of_day: "${W_.time_of_day}"`);
      }
      if (W_.weather !== undefined && !ENUMS.weather.has(W_.weather)) {
        addErr('world.weather', 'UNSUPPORTED_ENUM', `Unsupported world.weather: "${W_.weather}"`);
      }
      if (!Array.isArray(W_.locations) || W_.locations.length === 0) {
        addErr('world.locations', 'MISSING_REQUIRED_FIELD', 'world.locations must be a non-empty array.');
      } else {
        W_.locations.forEach((loc, i) => {
          const p = `world.locations[${i}]`;
          if (!isObj(loc)) { addErr(p, 'INVALID_NESTED_STRUCTURE', `${p} must be an object.`); return; }
          if (!isStr(loc.location_id)) addErr(`${p}.location_id`, 'MISSING_REQUIRED_FIELD', 'Missing location_id');
          else if (locationIds.has(loc.location_id)) addErr(`${p}.location_id`, 'DUPLICATE_ID', `Duplicate location_id: ${loc.location_id}`);
          else {
            locationIds.add(loc.location_id);
            const aSet = new Set();
            checkAnchors(loc.anchors, `${p}.anchors`, aSet);
            locationAnchors.set(loc.location_id, aSet);
          }
          if (!isStr(loc.name)) addErr(`${p}.name`, 'MISSING_REQUIRED_FIELD', 'Missing location name');
          checkTransform(loc.transform, `${p}.transform`);
          checkDimensions(loc.dimensions, `${p}.dimensions`);
          if (Array.isArray(loc.environment_refs)) {
            loc.environment_refs.forEach((er, ei) => {
              if (!envIds.has(er)) addErr(`${p}.environment_refs[${ei}]`, 'UNKNOWN_ENVIRONMENT_REF', `Unknown environment_id: ${er}`);
            });
          }
        });
        // Check connected_locations & initial_location
        if (!isStr(W_.initial_location) || !locationIds.has(W_.initial_location)) {
          addErr('world.initial_location', 'UNKNOWN_LOCATION_REF', `Unknown initial_location: ${W_.initial_location}`);
        }
        W_.locations.forEach((loc, i) => {
          if (Array.isArray(loc.connected_locations)) {
            loc.connected_locations.forEach((cid, ci) => {
              if (!locationIds.has(cid)) addErr(`world.locations[${i}].connected_locations[${ci}]`, 'UNKNOWN_LOCATION_REF', `Unknown connected location_id: ${cid}`);
            });
          }
        });
      }
    }

    // 6. Cast
    const castCharIds = new Set();
    if (!Array.isArray(data.cast) || data.cast.length === 0) {
      addErr('cast', 'MISSING_REQUIRED_FIELD', 'cast must be a non-empty array.');
    } else {
      data.cast.forEach((m, i) => {
        const p = `cast[${i}]`;
        if (!isObj(m)) { addErr(p, 'INVALID_NESTED_STRUCTURE', `${p} must be an object.`); return; }
        if (!isStr(m.character_id) || !charIds.has(m.character_id)) {
          addErr(`${p}.character_id`, 'UNKNOWN_CHARACTER_REF', `Unknown character_id in cast: ${m.character_id}`);
        } else if (castCharIds.has(m.character_id)) {
          addErr(`${p}.character_id`, 'DUPLICATE_ID', `Duplicate character_id in cast: ${m.character_id}`);
        } else castCharIds.add(m.character_id);
        if (m.initial_location && !locationIds.has(m.initial_location)) {
          addErr(`${p}.initial_location`, 'UNKNOWN_LOCATION_REF', `Unknown initial_location: ${m.initial_location}`);
        }
        checkTransform(m.initial_transform, `${p}.initial_transform`);
        if (Array.isArray(m.initial_props)) {
          m.initial_props.forEach((pr, pi) => {
            if (!propIds.has(pr)) addErr(`${p}.initial_props[${pi}]`, 'UNKNOWN_PROP_REF', `Unknown prop_id: ${pr}`);
          });
        }
      });
    }

    // 7. Scenes, Actions, Dialogue, Camera
    const sceneIds = new Set();
    const allEntityIds = new Set([...charIds, ...animalIds, ...propIds, ...envIds, ...locationIds]);

    if (data.scenes === undefined) {
      addErr('scenes', 'MISSING_REQUIRED_FIELD', 'Missing required array field: scenes');
    } else if (!Array.isArray(data.scenes)) {
      addErr('scenes', 'INVALID_DATA_TYPE', 'scenes must be an array.');
    } else if (data.scenes.length === 0) {
      addErr('scenes', 'MISSING_REQUIRED_FIELD', 'scenes must be a non-empty array.');
    } else {
      data.scenes.forEach((sc, si) => {
        const sp = `scenes[${si}]`;
        if (!isObj(sc)) { addErr(sp, 'INVALID_NESTED_STRUCTURE', `${sp} must be an object.`); return; }
        if (!isStr(sc.scene_id)) addErr(`${sp}.scene_id`, 'MISSING_REQUIRED_FIELD', 'Missing scene_id');
        else if (sceneIds.has(sc.scene_id)) addErr(`${sp}.scene_id`, 'DUPLICATE_ID', `Duplicate scene_id: ${sc.scene_id}`);
        else sceneIds.add(sc.scene_id);

        if (!isStr(sc.location_id) || !locationIds.has(sc.location_id)) {
          addErr(`${sp}.location_id`, 'UNKNOWN_LOCATION_REF', `Unknown location_id: ${sc.location_id}`);
        }
        if (!isNum(sc.duration) || sc.duration <= 0) {
          addErr(`${sp}.duration`, 'INVALID_DURATION', `${sp}.duration must be a number > 0.`);
        }
        const scDur = isNum(sc.duration) && sc.duration > 0 ? sc.duration : 0;
        const locAnchorSet = locationAnchors.get(sc.location_id) || new Set();

        // Stage refs
        if (sc.stage !== undefined) {
          if (!isObj(sc.stage)) addErr(`${sp}.stage`, 'INVALID_DATA_TYPE', `${sp}.stage must be an object.`);
          else {
            for (const layerKey of ['background', 'interaction_stage', 'foreground']) {
              if (sc.stage[layerKey] !== undefined) {
                if (!Array.isArray(sc.stage[layerKey])) addErr(`${sp}.stage.${layerKey}`, 'INVALID_DATA_TYPE', 'Must be an array.');
                else sc.stage[layerKey].forEach((refId, ri) => {
                  if (!allEntityIds.has(refId)) addErr(`${sp}.stage.${layerKey}[${ri}]`, 'UNKNOWN_ENVIRONMENT_REF', `Unknown stage entity ref: ${refId}`);
                });
              }
            }
          }
        }

        // Scene actors
        const sceneActors = new Set();
        (sc.actors || []).forEach((a, ai) => {
          const ap = `${sp}.actors[${ai}]`;
          if (!isObj(a)) { addErr(ap, 'INVALID_NESTED_STRUCTURE', `${ap} must be an object.`); return; }
          if (!isStr(a.character_id) || !charIds.has(a.character_id)) {
            addErr(`${ap}.character_id`, 'UNKNOWN_CHARACTER_REF', `Unknown character_id: ${a.character_id}`);
          } else sceneActors.add(a.character_id);
          checkTransform(a.transform, `${ap}.transform`);
          if (Array.isArray(a.props)) {
            a.props.forEach((pr, pi) => {
              if (!propIds.has(pr)) addErr(`${ap}.props[${pi}]`, 'UNKNOWN_PROP_REF', `Unknown prop_id: ${pr}`);
            });
          }
        });

        // Scene animals
        const sceneAnimals = new Set();
        (sc.animals || []).forEach((an, ai) => {
          const ap = `${sp}.animals[${ai}]`;
          if (!isObj(an)) { addErr(ap, 'INVALID_NESTED_STRUCTURE', `${ap} must be an object.`); return; }
          if (!isStr(an.animal_id) || !animalIds.has(an.animal_id)) {
            addErr(`${ap}.animal_id`, 'UNKNOWN_ANIMAL_REF', `Unknown animal_id: ${an.animal_id}`);
          } else sceneAnimals.add(an.animal_id);
          checkTransform(an.transform, `${ap}.transform`);
        });

        // Scene props
        const sceneProps = new Set();
        (sc.props || []).forEach((pr, pi) => {
          const pp = `${sp}.props[${pi}]`;
          if (!isObj(pr)) { addErr(pp, 'INVALID_NESTED_STRUCTURE', `${pp} must be an object.`); return; }
          if (!isStr(pr.prop_id) || !propIds.has(pr.prop_id)) {
            addErr(`${pp}.prop_id`, 'UNKNOWN_PROP_REF', `Unknown prop_id: ${pr.prop_id}`);
          } else sceneProps.add(pr.prop_id);
          if (pr.owner_id && !charIds.has(pr.owner_id) && !animalIds.has(pr.owner_id)) {
            addErr(`${pp}.owner_id`, 'UNKNOWN_CHARACTER_REF', `Unknown prop owner_id: ${pr.owner_id}`);
          }
          if (pr.layer_role && !ENUMS.layer_role.has(pr.layer_role)) {
            addErr(`${pp}.layer_role`, 'UNSUPPORTED_ENUM', `Unsupported layer_role: "${pr.layer_role}"`);
          }
          checkTransform(pr.transform, `${pp}.transform`);
        });

        const validActionActors = new Set([...charIds, ...animalIds]);
        const validTargets = new Set([...allEntityIds, ...locAnchorSet]);

        // Actions
        const actionIds = new Set();
        const actionById = new Map();
        const actionsList = Array.isArray(sc.actions) ? sc.actions : [];
        actionsList.forEach((act, ai) => {
          const ap = `${sp}.actions[${ai}]`;
          if (!isObj(act)) { addErr(ap, 'INVALID_NESTED_STRUCTURE', `${ap} must be an object.`); return; }
          if (!isStr(act.action_id)) addErr(`${ap}.action_id`, 'MISSING_REQUIRED_FIELD', 'Missing action_id');
          else if (actionIds.has(act.action_id)) addErr(`${ap}.action_id`, 'DUPLICATE_ID', `Duplicate action_id: ${act.action_id}`);
          else { actionIds.add(act.action_id); actionById.set(act.action_id, { act, path: ap }); }

          if (!isStr(act.actor_id) || !validActionActors.has(act.actor_id)) {
            addErr(`${ap}.actor_id`, 'UNKNOWN_ACTION_ACTOR', `Unknown actor_id: ${act.actor_id}`);
          }
          if (!isStr(act.action_type) || !ENUMS.action_type.has(act.action_type)) {
            addErr(`${ap}.action_type`, 'UNSUPPORTED_ENUM', `Unsupported action_type: "${act.action_type}"`);
          }
          if (!isNum(act.start_time) || act.start_time < 0) {
            addErr(`${ap}.start_time`, 'INVALID_TIME', `${ap}.start_time must be >= 0.`);
          } else if (scDur > 0 && act.start_time >= scDur) {
            addErr(`${ap}.start_time`, 'INVALID_TIME', `${ap}.start_time (${act.start_time}s) exceeds scene duration (${scDur}s).`);
          }
          if (!isNum(act.duration) || act.duration <= 0) {
            addErr(`${ap}.duration`, 'INVALID_DURATION', `${ap}.duration must be > 0.`);
          }
          if (act.target_id !== undefined && act.target_id !== null) {
            if (!isStr(act.target_id) || !validTargets.has(act.target_id)) {
              addErr(`${ap}.target_id`, 'UNKNOWN_ACTION_TARGET', `Unknown target_id: ${act.target_id}`);
            }
          }
          if (act.prop_id !== undefined && act.prop_id !== null && (!isStr(act.prop_id) || !propIds.has(act.prop_id))) {
            addErr(`${ap}.prop_id`, 'UNKNOWN_PROP_REF', `Unknown prop_id: ${act.prop_id}`);
          }
          if (act.channel !== undefined && !ENUMS.channel.has(act.channel)) {
            addErr(`${ap}.channel`, 'UNSUPPORTED_ENUM', `Unsupported action channel: "${act.channel}"`);
          }
          if (act.destination !== undefined) checkVec3(act.destination, `${ap}.destination`, false);
        });

        // Action dependency & conflict validation (same actor + same channel overlap without interrupt)
        actionsList.forEach((act, ai) => {
          const ap = `${sp}.actions[${ai}]`;
          if (!isObj(act)) return;
          if (Array.isArray(act.depends_on)) {
            act.depends_on.forEach((depId, di) => {
              if (!actionById.has(depId)) {
                addErr(`${ap}.depends_on[${di}]`, 'UNKNOWN_ACTION_DEPENDENCY', `Unknown depends_on action_id: ${depId}`);
              } else {
                const dep = actionById.get(depId).act;
                if (isNum(dep.start_time) && isNum(dep.duration) && isNum(act.start_time) && act.start_time < dep.start_time + dep.duration - 1e-6) {
                  addErr(`${ap}.start_time`, 'DEPENDENCY_TIME_VIOLATION', `Action "${act.action_id}" starts at ${act.start_time}s before dependency "${depId}" finishes at ${(dep.start_time + dep.duration).toFixed(2)}s.`);
                }
              }
            });
          }
        });

        // Check conflicting actions on same actor & same channel
        for (let i = 0; i < actionsList.length; i++) {
          const a1 = actionsList[i];
          if (!isObj(a1) || !isNum(a1.start_time) || !isNum(a1.duration)) continue;
          const ch1 = a1.channel || defaultChannelForAction(a1.action_type);
          const e1 = a1.start_time + a1.duration;
          for (let j = i + 1; j < actionsList.length; j++) {
            const a2 = actionsList[j];
            if (!isObj(a2) || !isNum(a2.start_time) || !isNum(a2.duration)) continue;
            if (a1.actor_id !== a2.actor_id) continue;
            const ch2 = a2.channel || defaultChannelForAction(a2.action_type);
            const e2 = a2.start_time + a2.duration;
            const overlaps = a1.start_time < e2 - 1e-6 && a2.start_time < e1 - 1e-6;
            if (!overlaps) continue;
            const g1 = a1.interaction && (a1.interaction.grip || a1.interaction.hand);
            const g2 = a2.interaction && (a2.interaction.grip || a2.interaction.hand);
            const distinctHands = ch1 === 'arm_hand' && ch2 === 'arm_hand' && g1 && g2 && g1 !== g2;
            const sameChannel = !distinctHands && (ch1 === ch2 || ch1 === 'full_body' || ch2 === 'full_body');
            const explicitlyInterrupted = (Array.isArray(a2.interrupts) && a2.interrupts.includes(a1.action_id)) ||
                                          (Array.isArray(a1.interrupts) && a1.interrupts.includes(a2.action_id));
            if (sameChannel && !explicitlyInterrupted) {
              addErr(`${sp}.actions[${j}]`, 'CONFLICTING_ACTION', `Conflicting actions "${a1.action_id}" (${ch1}) and "${a2.action_id}" (${ch2}) overlap for actor "${a1.actor_id}" without explicit interrupts.`);
            }
          }
        }

        // Dialogue
        const dlgIds = new Set();
        (sc.dialogue || []).forEach((dl, di) => {
          const dp = `${sp}.dialogue[${di}]`;
          if (!isObj(dl)) { addErr(dp, 'INVALID_NESTED_STRUCTURE', `${dp} must be an object.`); return; }
          if (!isStr(dl.dialogue_id)) addErr(`${dp}.dialogue_id`, 'MISSING_REQUIRED_FIELD', 'Missing dialogue_id');
          else if (dlgIds.has(dl.dialogue_id)) addErr(`${dp}.dialogue_id`, 'DUPLICATE_ID', `Duplicate dialogue_id: ${dl.dialogue_id}`);
          else dlgIds.add(dl.dialogue_id);

          if (!isStr(dl.type) || !ENUMS.dialogue_type.has(dl.type)) {
            addErr(`${dp}.type`, 'UNSUPPORTED_ENUM', `Unsupported dialogue type: "${dl.type}"`);
          }
          if (!isStr(dl.speaker_id) || !charIds.has(dl.speaker_id)) {
            addErr(`${dp}.speaker_id`, 'UNKNOWN_SPEAKER', `Unknown speaker_id: ${dl.speaker_id}`);
          }
          if (!isStr(dl.text)) addErr(`${dp}.text`, 'MISSING_REQUIRED_FIELD', 'Dialogue text must be a non-empty string.');
          if (!isNum(dl.start_time) || dl.start_time < 0) addErr(`${dp}.start_time`, 'INVALID_TIME', `${dp}.start_time must be >= 0.`);
          if (dl.duration !== undefined && (!isNum(dl.duration) || dl.duration <= 0)) {
            addErr(`${dp}.duration`, 'INVALID_DURATION', `${dp}.duration must be > 0.`);
          }
          if (dl.lip_sync_mode !== undefined && !ENUMS.lip_sync_mode.has(dl.lip_sync_mode)) {
            addErr(`${dp}.lip_sync_mode`, 'UNSUPPORTED_ENUM', `Unsupported lip_sync_mode: "${dl.lip_sync_mode}"`);
          }
        });

        // Camera shots
        if (sc.camera !== undefined) {
          if (!isObj(sc.camera)) addErr(`${sp}.camera`, 'INVALID_DATA_TYPE', `${sp}.camera must be an object.`);
          else if (sc.camera.shots !== undefined) {
            if (!Array.isArray(sc.camera.shots)) addErr(`${sp}.camera.shots`, 'INVALID_DATA_TYPE', `${sp}.camera.shots must be an array.`);
            else {
              const shotIds = new Set();
              sc.camera.shots.forEach((sh, ki) => {
                const kp = `${sp}.camera.shots[${ki}]`;
                if (!isObj(sh)) { addErr(kp, 'INVALID_NESTED_STRUCTURE', `${kp} must be an object.`); return; }
                const sid = isStr(sh.shot_id) ? sh.shot_id : (isStr(sh.id) ? sh.id : null);
                const stype = isStr(sh.shot_type) ? sh.shot_type : (isStr(sh.type) ? sh.type : null);
                const sStart = isNum(sh.start_time) ? sh.start_time : (isNum(sh.start) ? sh.start : null);
                const sDur = isNum(sh.duration) ? sh.duration : (isNum(sh.end) && sStart !== null ? (sh.end - sStart) : null);

                if (!sid) addErr(`${kp}.shot_id`, 'MISSING_REQUIRED_FIELD', 'Missing shot_id');
                else if (shotIds.has(sid)) addErr(`${kp}.shot_id`, 'DUPLICATE_ID', `Duplicate shot_id: ${sid}`);
                else shotIds.add(sid);
                if (!stype || !ENUMS.shot_type.has(stype)) {
                  addErr(`${kp}.shot_type`, 'UNSUPPORTED_ENUM', `Unsupported camera shot_type: "${stype}"`);
                }
                if (sStart === null || sStart < 0) addErr(`${kp}.start_time`, 'INVALID_TIME', `${kp}.start_time must be >= 0.`);
                if (sDur === null || sDur <= 0) addErr(`${kp}.duration`, 'INVALID_DURATION', `${kp}.duration must be > 0.`);
                if (sh.target !== undefined && sh.target !== null && sh.target !== 'scene' && (!isStr(sh.target) || !validTargets.has(sh.target))) {
                  addErr(`${kp}.target`, 'UNKNOWN_CAMERA_TARGET', `Unknown camera target: ${sh.target}`);
                }
                if (sh.tracking_target !== undefined && sh.tracking_target !== null && sh.tracking_target !== 'scene' && (!isStr(sh.tracking_target) || !validTargets.has(sh.tracking_target))) {
                  addErr(`${kp}.tracking_target`, 'UNKNOWN_CAMERA_TARGET', `Unknown camera tracking_target: ${sh.tracking_target}`);
                }
                if (sh.focal_length !== undefined && (!isNum(sh.focal_length) || sh.focal_length <= 0)) {
                  addErr(`${kp}.focal_length`, 'INVALID_DATA_TYPE', `${kp}.focal_length must be > 0.`);
                }
                if (sh.fov !== undefined && (!isNum(sh.fov) || sh.fov <= 0 || sh.fov >= 180)) {
                  addErr(`${kp}.fov`, 'INVALID_DATA_TYPE', `${kp}.fov must be in (0, 180).`);
                }
                if (sh.position !== undefined) checkVec3(sh.position, `${kp}.position`, false);
                if (sh.camera_position !== undefined) checkVec3(sh.camera_position, `${kp}.camera_position`, false);
                if (sh.rotation !== undefined) checkVec3(sh.rotation, `${kp}.rotation`, false);
                if (sh.movement !== undefined && !ENUMS.movement.has(sh.movement)) {
                  addErr(`${kp}.movement`, 'UNSUPPORTED_ENUM', `Unsupported camera movement: "${sh.movement}"`);
                }
                if (sh.transition !== undefined && !ENUMS.transition.has(sh.transition)) {
                  addErr(`${kp}.transition`, 'UNSUPPORTED_ENUM', `Unsupported camera transition: "${sh.transition}"`);
                }
              });
            }
          }
        }
      });
    }

    return buildResult(errors, warnings, data);
  }

  function buildResult(errors, warnings, parsed) {
    return {
      schema_version: '2.0.0',
      ok: errors.length === 0,
      counts: {
        BLOCKER: 0,
        ERROR: errors.length,
        WARNING: warnings.length,
        INFO: 0
      },
      errors,
      warnings,
      issues: [...errors, ...warnings],
      parsed: errors.length === 0 ? parsed : null
    };
  }

  NS.ENUMS = ENUMS;
  NS.IMPLEMENTED_GENERATORS = IMPLEMENTED_GENERATORS;
  NS.defaultChannelForAction = defaultChannelForAction;
  NS.validateEpisodeV2 = validateEpisodeV2;
})(typeof window !== 'undefined' ? window : globalThis);
