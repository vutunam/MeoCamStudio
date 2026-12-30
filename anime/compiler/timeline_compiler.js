// TIMELINE COMPILER — CANONICAL EPISODE IR (v2.0.0) -> TIMELINE IR (TL_) TƯƠNG THÍCH DIRECTOR & RENDERER HIỆN TẠI
// Không chuyển JSON thành Markdown, không dùng docKB(). Dùng trực tiếp các primitive của engine hiện có (KHO, VAI, VAT, CUCHI, PHAN_K, timDuongDi, taoQuanLyVat, kiemTraAnToanToanPhim916).
(function (root) {
  const NS = root.EpisodeEngine || (root.EpisodeEngine = {});

  const SHOT_MAP = {
    wide: 'rong',
    establishing: 'toan',
    medium: 'trung',
    close_up: 'can',
    extreme_close_up: 'sieu_can',
    two_shot: 'hai_nguoi',
    over_the_shoulder: 'qua_vai',
    reaction: 'phan_ung',
    tracking: 'theo_sat',
    insert: 'can',
    follow: 'theo_sat',
    dolly: 'dolly_vao',
    pan: 'pan',
    tilt: 'nghieng'
  };

  const TRANSITION_MAP = {
    cut: 'cat',
    fade: 'mo',
    whip: 'vut',
    graffiti: 'graffiti',
    flash: 'chop',
    wipe: 'hinh'
  };

  const ACTION_TO_CUCHI = {
    idle: [],
    clean: ['làm việc'],
    walk: ['đi'],
    move: ['đi'],
    run: ['chạy'],
    wave: ['vẫy tay'],
    sit: ['ngồi'],
    stand: ['đứng dậy'],
    pickup: ['nhận đồ'],
    place: ['đưa tay'],
    handover: ['đưa tay'],
    look_at: ['nhìn quanh'],
    turn: ['nhìn quanh'],
    react: ['giật mình'],
    stop: [],
    enter: ['đi vào'],
    exit: ['đi'],
    gesture: ['nói'],
    use: ['làm việc'],
    interact: ['đưa tay']
  };

  function resolveKhoId(loc) {
    const K = typeof root.KHO === 'object' ? root.KHO : {};
    if (K[loc.location_id]) return loc.location_id;
    if (loc.fallback_location_id && K[loc.fallback_location_id]) return loc.fallback_location_id;
    return loc.outdoor ? (K.quan_tra_da ? 'quan_tra_da' : Object.keys(K)[0] || 'vp_lam_viec') : (K.vp_lam_viec ? 'vp_lam_viec' : Object.keys(K)[0] || 'vp_lam_viec');
  }

  function resolveBuoi(timeOfDay, khoId) {
    const D = (typeof root.KHO === 'object' && root.KHO[khoId]) || { buoi: ['sang'] };
    const B = D.buoi || ['sang'];
    const map = {
      morning: ['sang', 'nhaSang'],
      noon: ['sang', 'nhaSang'],
      afternoon: ['chieu', 'sang', 'nhaSang'],
      evening: ['chieu', 'dem', 'nha'],
      night: ['dem', 'nha'],
      indoor_day: ['nhaSang', 'sang'],
      indoor_night: ['nha', 'dem']
    };
    const prefs = map[timeOfDay] || ['sang', 'nhaSang'];
    for (const p of prefs) if (B.includes(p)) return p;
    return B[0];
  }

  function resolveVaiId(ch) {
    const CF = root.CharacterFactory;
    if (CF && CF.registry && CF.registry.has(ch.character_id)) {
      const built = CF.registry.buildCharacter(ch.character_id, ch.outfit_id);
      if (built && built.vai_id) return built.vai_id;
    }
    const V = typeof root.VAI === 'object' ? root.VAI : {};
    if (V[ch.character_id]) return ch.character_id;
    if (ch.fallback_asset_id && V[ch.fallback_asset_id]) return ch.fallback_asset_id;
    if (ch.outfit && ch.outfit.apron && V.nam_lam) return 'nam_lam';
    return V.nam ? 'nam' : (Object.keys(V)[0] || 'nam');
  }

  function resolveVatId(pr) {
    if (!pr) return null;
    const VT = typeof root.VAT === 'object' ? root.VAT : {};
    if (VT[pr.prop_id]) return pr.prop_id;
    if (pr.fallback_asset_id && VT[pr.fallback_asset_id]) return pr.fallback_asset_id;
    return null;
  }

  function mapGesture(act) {
    const C = typeof root.CUCHI === 'object' ? root.CUCHI : {};
    if (act.animation && C[act.animation]) return [act.animation];
    const mapped = ACTION_TO_CUCHI[act.action_type] || [];
    return mapped.filter(k => !Object.keys(C).length || C[k]);
  }

  function buildKaraokeChunks(text, tStart, dur, isDirect, wordTiming) {
    const phanK = typeof root.PHAN_K === 'function'
      ? root.PHAN_K
      : (s => [String(s || '').trim().split(/\s+/).filter(Boolean)]);
    const cum = phanK(text);
    const out = [];
    if (wordTiming && Array.isArray(wordTiming.words) && wordTiming.words.length && !wordTiming.low_confidence) {
      let wi = 0;
      cum.forEach((ws, ki) => {
        const tu = [];
        for (const w of ws) {
          const rec = wordTiming.words[Math.min(wi++, wordTiming.words.length - 1)];
          tu.push({ w, t0: tStart + Math.max(0, rec.start || 0), t1: tStart + Math.max((rec.start || 0) + 0.04, rec.end || 0) });
        }
        const s0 = tu[0].t0;
        const s1 = ki === cum.length - 1 ? Math.max(tStart + dur + 0.08, tu[tu.length - 1].t1) : tu[tu.length - 1].t1;
        out.push({ t0: s0 - (ki ? 0 : 0.04), t1: s1, s: ws.join(' '), tu, noi: isDirect, timingSource: wordTiming.source || 'acoustic_word' });
      });
      return out;
    }
    const trong = w => Math.max(2, w.replace(/[^\p{L}\d]/gu, '').length) + (/[,;:]/.test(w) ? 2.5 : /[.!?…]/.test(w) ? 3.5 : 0) + 1.2;
    const tongW = cum.flat().reduce((a, w) => a + trong(w), 0) || 1;
    let q = tStart;
    const tSrc = wordTiming && wordTiming.low_confidence ? 'phrase_fallback_low_confidence' : 'weighted_estimate';
    cum.forEach((ws, ki) => {
      const s0 = q;
      const tu = [];
      ws.forEach(w => {
        const dt = dur * trong(w) / tongW;
        tu.push({ w, t0: q, t1: q + dt });
        q += dt;
      });
      const s1 = ki === cum.length - 1 ? tStart + dur + 0.10 : q;
      out.push({ t0: s0 - (ki ? 0 : 0.04), t1: s1, s: ws.join(' '), tu, noi: isDirect, timingSource: tSrc });
    });
    return out;
  }

  // Tạo đối tượng kb tương thích với lam_phim.py (DOC / TTS / biaKB) từ Canonical Episode IR
  function compileIRToDirectorKB(canonicalIR, validation) {
    const vai = {};
    const charById = {};
    for (const c of canonicalIR.assets.characters) {
      vai[c.character_id] = resolveVaiId(c);
      charById[c.character_id] = c;
    }
    const locById = {};
    for (const loc of canonicalIR.world.locations) locById[loc.location_id] = loc;

    const loi = canonicalIR.dialogue.map(dl => ({
      ai: dl.speaker_id,
      ke: dl.type === 'narration' || dl.type === 'internal_monologue' ? 1 : 0,
      loi: dl.text.replace(/…|\.\.\./g, ',').replace(/^\s*,/, '').trim(),
      hien: dl.subtitle && dl.subtitle.text ? dl.subtitle.text : dl.text,
      giong: dl.voice_id,
      dialogue_type: dl.type,
      lip_sync_enabled: dl.lip_sync_enabled
    }));

    const canh = canonicalIR.scenes.map(sc => {
      const loc = locById[sc.location_id];
      const khoId = resolveKhoId(loc);
      const buoi = resolveBuoi(sc.time_of_day, khoId);
      return {
        id: khoId,
        source_location_id: sc.location_id,
        b: buoi,
        ds: sc.actors.map(a => a.character_id),
        chuyen: TRANSITION_MAP[sc.transition && sc.transition.in] || 'cat',
        muc: sc.dialogue.map(dl => ({
          k: dl.type === 'narration' || dl.type === 'internal_monologue' ? 'ke' : 'noi',
          i: dl.line_index,
          ai: dl.speaker_id,
          e: dl.emotion || 'n',
          hien: dl.text
        }))
      };
    });

    const narrator = canonicalIR.cast.find(c => c.is_narrator);
    return {
      isEpisodeV2: true,
      schema_version: canonicalIR.metadata.schema_version,
      ten: canonicalIR.episode.title,
      kieu: 'thoai',
      khung: [],
      nhac: (canonicalIR.audio && canonicalIR.audio.music) || 'nhe_nhang',
      nguon: '',
      theGioi: canonicalIR.world.world_id,
      phongCach: canonicalIR.metadata.style || 'doi_thuong',
      vai,
      ke: narrator ? narrator.character_id : null,
      canh,
      loi,
      bao: (validation && validation.warnings || []).map(w => `${w.path}: ${w.message}`),
      bai: '',
      thieu: [],
      tuVe: [],
      ir: canonicalIR,
      canonicalIR,
      validation: validation || { ok: true, counts: { BLOCKER: 0, ERROR: 0, WARNING: 0, INFO: 0 }, issues: [] }
    };
  }

  // Biên dịch Canonical Episode IR -> Timeline IR (TL_) tương thích trực tiếp với veKB() & mayQuay()
  function compileIRToTimeline(canonicalIR, dai, wordTimings) {
    const locById = {};
    for (const loc of canonicalIR.world.locations) locById[loc.location_id] = loc;
    const charById = {};
    for (const c of canonicalIR.assets.characters) charById[c.character_id] = c;
    const propById = {};
    for (const p of canonicalIR.assets.props) propById[p.prop_id] = p;

    const propMgr = typeof root.taoQuanLyVat === 'function' ? root.taoQuanLyVat() : null;
    const envStore = {};
    const tl = {
      canh: [],
      shots: [],
      noi: [],
      am: [],
      phude: [],
      nguoi: [],
      luat: [],
      propState: propMgr ? propMgr.state : null,
      interactionIssues: [],
      envStates: [],
      envStore,
      ir: canonicalIR,
      canonicalIR,
      animals: [],
      worldProps: [],
      stageLayers: [],
      continuity: canonicalIR.continuity,
      T: 0
    };

    const am = (t, ten, to = 1) => tl.am.push({ t: Math.max(0, t), ten, to });
    let sceneCursor = 0;

    canonicalIR.scenes.forEach((sc, ci) => {
      const loc = locById[sc.location_id];
      const khoId = resolveKhoId(loc);
      const D = (typeof root.KHO === 'object' && root.KHO[khoId]) || { buoi: ['sang'], ngoaiTroi: loc.outdoor };
      const buoi = resolveBuoi(sc.time_of_day, khoId);
      const envKey = sc.location_id;
      if (!envStore[envKey] && typeof root.taoTrangThaiMoiTruong === 'function') {
        envStore[envKey] = root.taoTrangThaiMoiTruong(khoId);
      }
      tl.envStates.push(envStore[envKey] || null);

      // Tính thời lượng thực của scene (có cập nhật nếu TTS dai kéo dài hơn dự kiến)
      let scDur = Number(sc.duration);
      for (const dl of sc.dialogue) {
        const ttsDur = Array.isArray(dai) && Number.isFinite(dai[dl.line_index]) ? dai[dl.line_index] : dl.duration;
        scDur = Math.max(scDur, dl.rel_start_time + ttsDur + 0.15);
      }
      const t0 = Number(sceneCursor.toFixed(4));
      const t1 = Number((t0 + scDur).toFixed(4));

      // Khởi tạo nhân vật P theo đúng tọa độ world X/Y/Z từ Canonical IR
      const P = {};
      for (const a of sc.actors) {
        const ch = charById[a.character_id];
        const pos = a.transform.position;
        const rotY = a.transform.rotation.y || 0;
        const scVal = a.transform.scale ? a.transform.scale.y : 1;
        const initPropId = a.props && a.props.length ? resolveVatId(propById[a.props[0]]) : null;
        if (initPropId && propMgr) propMgr.ganSoHuu(a.props[0], a.character_id, t0);
        P[a.character_id] = {
          ten: a.character_id,
          displayName: a.name,
          vai: resolveVaiId(ch),
          s: (a.character_id.length * 7 + ci * 3) % 19,
          cho: { x: pos.x, z: pos.z, tr: pos.x - 1.5, ph: pos.x + 1.5 },
          huong: rotY,
          offscreen: !!a.offscreen,
          vat: initPropId ? [[t0 - 1, initPropId, 0, 1]] : [],
          scaleT: [[t0 - 1, scVal, 0.01]],
          kinhT: [[-1, 0]],
          nonT: [[-1, 0]],
          ben: 0,
          ev: [{ t: t0 - 1, cu: [] }],
          mat: [[t0 - 1, a.emotion || 'n']],
          hien: [[t0, t1 + 0.001]],
          di: [],
          noi: []
        };
      }

      // Lưu metadata động vật & đạo cụ cảnh ở tọa độ tuyệt đối để các pha sau/renderer dùng
      for (const an of sc.animals) {
        tl.animals.push({
          ...an,
          scene_id: sc.scene_id,
          scene_index: ci,
          abs_start_time: t0,
          abs_end_time: t1
        });
      }
      for (const pr of sc.props) {
        tl.worldProps.push({
          ...pr,
          scene_id: sc.scene_id,
          scene_index: ci,
          abs_start_time: t0,
          abs_end_time: t1
        });
      }
      tl.stageLayers.push({ scene_id: sc.scene_id, scene_index: ci, stage: sc.stage });

      // Biên dịch Actions (tuần tự + song song giữ nguyên abs_start_time, dùng timDuongDi khi có destination)
      const obstacles = typeof root.vatCanCuaCanh === 'function' ? root.vatCanCuaCanh(khoId) : [];
      for (const act of sc.actions) {
        const aStart = Number((t0 + act.rel_start_time).toFixed(4));
        const aEnd = Number((aStart + act.duration).toFixed(4));
        if (act.actor_kind === 'animal') {
          tl.animals.push({
            animal_id: act.actor_id,
            scene_id: sc.scene_id,
            scene_index: ci,
            action_id: act.action_id,
            action_type: act.action_type,
            abs_start_time: aStart,
            abs_end_time: aEnd,
            destination: act.destination,
            target_id: act.target_id,
            is_parallel: act.is_parallel
          });
          continue;
        }
        const p = P[act.actor_id];
        if (!p) continue;
        const cu = mapGesture(act);
        if (cu.length) p.ev.push({ t: aStart, cu });
        if (act.emotion) p.mat.push([aStart, act.emotion]);

        // Nếu có di chuyển (destination hoặc target là nhân vật/anchor)
        if (['walk', 'run', 'move', 'enter', 'exit'].includes(act.action_type)) {
          let dest = act.destination;
          if (!dest && act.target_id && P[act.target_id]) {
            const tp = P[act.target_id].cho;
            dest = { x: tp.x + (p.cho.x < tp.x ? -0.75 : 0.75), y: 0, z: tp.z };
          } else if (!dest && act.target_id && loc.anchors_by_id[act.target_id]) {
            dest = loc.anchors_by_id[act.target_id].transform.position;
          }
          if (dest) {
            const from = { x: p.cho.x, z: p.cho.z };
            const pathRes = typeof root.timDuongDi === 'function'
              ? root.timDuongDi(from, { x: dest.x, z: dest.z }, obstacles, [])
              : { waypoints: [from, { x: dest.x, z: dest.z }], distance: Math.hypot(dest.x - from.x, dest.z - from.z), reachable: true };
            const wps = pathRes.waypoints && pathRes.waypoints.length >= 2 ? pathRes.waypoints : [from, { x: dest.x, z: dest.z }];
            const cumDist = [0];
            let tot = 0;
            for (let wi = 1; wi < wps.length; wi++) {
              tot += Math.hypot(wps[wi].x - wps[wi - 1].x, wps[wi].z - wps[wi - 1].z);
              cumDist.push(tot);
            }
            p.di.push({
              t: aStart, d: act.duration, x0: from.x, x1: dest.x,
              waypoints: wps, cumDist, totalDist: tot,
              chay: act.action_type === 'run', mai: 1, het: aEnd
            });
            p.cho.x = dest.x;
            p.cho.z = dest.z;
            if (p.offscreen && act.action_type === 'enter') p.offscreen = false;
            am(aStart + 0.15, 'buoc', 0.6);
          }
        }

        // Xử lý đạo cụ (place / pickup / handover)
        if (act.action_type === 'place' && act.prop_id) {
          if (propMgr) propMgr.thaSoHuu(act.prop_id, act.actor_id, aStart);
          p.vat.push([aStart + act.duration * 0.5, null, 0, 0]);
        } else if (act.action_type === 'pickup' && act.prop_id) {
          const vatId = resolveVatId(propById[act.prop_id]);
          if (propMgr) propMgr.ganSoHuu(act.prop_id, act.actor_id, aStart);
          if (vatId) p.vat.push([aStart + 0.25, vatId, 0, 0]);
        } else if (act.action_type === 'handover' && act.prop_id && act.target_id && P[act.target_id]) {
          const vatId = resolveVatId(propById[act.prop_id]);
          const tContact = aStart + Math.min(0.45, act.duration * 0.45);
          let ok = true;
          if (propMgr) {
            const tr = propMgr.chuyenGiao(act.prop_id, act.actor_id, act.target_id, aStart, tContact, aEnd, p.cho, P[act.target_id].cho);
            ok = tr.ok;
            if (ok) propMgr.hoanTatChuyenGiao(act.prop_id, tContact);
          }
          if (ok && vatId) {
            p.vat.push([tContact, null, 0, 0]);
            P[act.target_id].vat.push([tContact, vatId, 0, 0]);
          }
          am(tContact, 'bup', 0.65);
        }
      }

      // Biên dịch Dialogue (phân biệt chặt 4 loại + lip-sync rule)
      for (const dl of sc.dialogue) {
        const dStart = Number((t0 + dl.rel_start_time).toFixed(4));
        const dDur = Array.isArray(dai) && Number.isFinite(dai[dl.line_index]) ? dai[dl.line_index] : dl.duration;
        const dEnd = Number((dStart + dDur).toFixed(4));
        tl.noi.push({
          t: dStart, i: dl.line_index, type: dl.type, speaker_id: dl.speaker_id,
          lip_sync_enabled: dl.lip_sync_enabled, is_offscreen: dl.is_offscreen
        });

        const sp = P[dl.speaker_id];
        if (sp) {
          // CHỈ kích hoạt lip-sync (p.noi) khi lip_sync_enabled === true (direct_dialogue / offscreen_dialogue)
          // narration & internal_monologue KHÔNG kích hoạt nhép miệng
          if (dl.lip_sync_enabled) {
            sp.noi.push([dStart, dEnd]);
          }
          if (dl.emotion && !dl.is_offscreen) {
            sp.mat.push([dStart, dl.emotion]);
          }
        }

        if (dl.subtitle && dl.subtitle.enabled) {
          const wt = wordTimings && wordTimings[dl.line_index] ? wordTimings[dl.line_index] : null;
          const chunks = buildKaraokeChunks(dl.subtitle.text || dl.text, dStart, dDur, dl.type === 'direct_dialogue', wt);
          for (const ch_ of chunks) {
            tl.phude.push({ ...ch_, dialogue_type: dl.type, speaker_id: dl.speaker_id });
          }
        }
      }

      // Biên dịch Camera shots (từ JSON camera.shots hoặc fallback sang Director nếu chưa khai báo)
      const scShots = (sc.camera && sc.camera.shots) || [];
      if (scShots.length) {
        for (const sh of scShots) {
          const sStart = Number((t0 + sh.rel_start_time).toFixed(4));
          const sEnd = Number(Math.min(t1, sStart + sh.duration).toFixed(4));
          const k = SHOT_MAP[sh.shot_type] || 'trung';
          const ai = [];
          if (sh.target && P[sh.target]) ai.push(sh.target);
          else if (sh.tracking_target && P[sh.tracking_target]) ai.push(sh.tracking_target);
          tl.shots.push({
            t0: sStart,
            t1: sEnd,
            ci,
            k,
            co: k,
            x0: 0,
            ai: ai.length ? ai : undefined,
            v2Shot: sh,
            directorDecision: { usedDirector: false, explicitOverride: true, shotType: k },
            intent: {
              purpose: sh.shot_type === 'establishing' ? 'establish' : sh.shot_type === 'reaction' ? 'react' : 'narrate',
              primarySubjects: ai,
              shotSize: k,
              motion: sh.movement || 'static',
              axis: 1
            }
          });
        }
      } else {
        const autoShot = typeof root.chonGocMayDaoDien === 'function'
          ? root.chonGocMayDaoDien(['toan', 'rong', 'trung'], { actorCount: sc.actors.length, shotIdx: ci, purpose: 'establish' })
          : { shotType: 'toan', score: 50 };
        tl.shots.push({
          t0, t1, ci, k: autoShot.shotType, co: autoShot.shotType, x0: 0,
          directorDecision: { usedDirector: true, explicitOverride: false, shotType: autoShot.shotType, score: autoShot.score },
          intent: { purpose: 'establish', primarySubjects: Object.keys(P), shotSize: autoShot.shotType, motion: 'static', axis: 1 }
        });
      }

      // Sắp xếp timeline cho từng nhân vật
      for (const p of Object.values(P)) {
        p.ev.sort((a, b) => a.t - b.t);
        p.mat.sort((a, b) => a[0] - b[0]);
      }

      tl.canh.push({
        id: khoId,
        source_location_id: sc.location_id,
        b: buoi,
        t0,
        t1,
        noi: 0,
        noiSau: 0,
        chuyen: TRANSITION_MAP[sc.transition && sc.transition.in] || 'cat',
        ketNoi: null,
        hai: null,
        P,
        amb: (typeof root.AMB === 'object' && root.AMB[khoId]) || (loc.outdoor ? 'pho' : 'phong')
      });

      sceneCursor = t1;
    });

    tl.shots.sort((a, b) => a.t0 - b.t0);
    tl.shots.forEach((s, i) => { s.i = i; });
    tl.noi.sort((a, b) => a.t - b.t);
    tl.phude.sort((a, b) => a.t0 - b.t0);
    tl.T = Number(sceneCursor.toFixed(3));

    if (propMgr && propMgr.issues.length) tl.interactionIssues.push(...propMgr.issues);
    if (typeof root.kiemTraAnToanToanPhim916 === 'function') {
      const qc916 = root.kiemTraAnToanToanPhim916(tl);
      tl.safeAreaQC = qc916;
      if (qc916 && qc916.issues && qc916.issues.length) tl.interactionIssues.push(...qc916.issues);
    }

    return tl;
  }

  NS.SHOT_MAP = SHOT_MAP;
  NS.compileIRToDirectorKB = compileIRToDirectorKB;
  NS.compileIRToTimeline = compileIRToTimeline;
})(typeof window !== 'undefined' ? window : globalThis);
