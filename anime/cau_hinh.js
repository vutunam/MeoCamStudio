// CẤU HÌNH RENDER THỐNG NHẤT, TRÌNH BIÊN DỊCH IR CÓ KIỂU (TYPED IR) VÀ KIỂM ĐỊNH KỊCH BẢN (SCRIPT VALIDATOR)
// Giữ nguyên 100% cú pháp Markdown cũ qua lớp adapter; mọi module phía sau đọc cấu hình & IR chuẩn hóa từ đây.
const IR_SCHEMA_VERSION = '1.0.0';

const RENDER_PROFILES = {
  preview: {
    quality_profile: 'preview', aspect_ratio: '9:16', width: 1080, height: 1920, fps: 24,
    supersample_scale: 1.0, antialias: true, fxaa: false, frame_format: 'png',
    video_codec: 'libx264', crf: 23, preset: 'veryfast', pix_fmt: 'yuv420p',
    color_space: 'bt709', color_primaries: 'bt709', color_trc: 'bt709',
    audio_lufs: -15.0, audio_true_peak: -1.5, chunk_seconds: 6.0, max_parallel: 4, seed: 42
  },
  production: {
    quality_profile: 'production', aspect_ratio: '9:16', width: 1080, height: 1920, fps: 24,
    supersample_scale: 1.25, antialias: true, fxaa: true, frame_format: 'png',
    video_codec: 'libx264', crf: 18, preset: 'medium', pix_fmt: 'yuv420p',
    color_space: 'bt709', color_primaries: 'bt709', color_trc: 'bt709',
    audio_lufs: -15.0, audio_true_peak: -1.5, chunk_seconds: 6.0, max_parallel: 4, seed: 42
  },
  ultra: {
    quality_profile: 'ultra', aspect_ratio: '9:16', width: 1080, height: 1920, fps: 30,
    supersample_scale: 1.5, antialias: true, fxaa: true, frame_format: 'png',
    video_codec: 'libx264', crf: 16, preset: 'slow', pix_fmt: 'yuv420p',
    color_space: 'bt709', color_primaries: 'bt709', color_trc: 'bt709',
    audio_lufs: -15.0, audio_true_peak: -1.5, chunk_seconds: 6.0, max_parallel: 4, seed: 42
  }
};

let RENDER_CFG = { ...RENDER_PROFILES.production };

function datCauHinhRender(cfg = {}) {
  const profName = cfg.quality_profile && RENDER_PROFILES[cfg.quality_profile] ? cfg.quality_profile : (RENDER_CFG.quality_profile || 'production');
  const base = RENDER_PROFILES[profName] || RENDER_PROFILES.production;
  RENDER_CFG = {
    ...base,
    ...cfg,
    aspect_ratio: '9:16',
    width: 1080,
    height: 1920,
    supersample_scale: Math.max(1.0, Math.min(2.0, Number(cfg.supersample_scale ?? base.supersample_scale) || 1.0)),
    fps: Math.max(12, Math.min(60, Number(cfg.fps ?? base.fps) || 24))
  };
  if (typeof KN !== 'undefined' && KN && KN.N && typeof KN.N.datTiLe === 'function') {
    KN.N.datTiLe(RENDER_CFG.supersample_scale);
  }
  return RENDER_CFG;
}

function layCauHinhRender() {
  return { ...RENDER_CFG };
}

// Băm FNV-1a 32-bit deterministic cho source_hash / config_hash / seed
function bamChuoi(s) {
  let h = 2166136261 >>> 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return ('00000000' + h.toString(16)).slice(-8);
}

// Tập lệnh hợp lệ (dùng để phát hiện lệnh sai chính tả / không tồn tại, tránh nuốt im lặng)
const LENH_HOP_LE = /^(TÊN|TÊN PHIM|KIỂU|KHUNG|NHẠC|VAI|NGƯỜI KỂ|THẾ GIỚI|PHONG CÁCH|CẢNH|CẢNH \d+|CÓ|CHUYỂN|MÁY|GÓC MÁY|HÀNH ĐỘNG|KÍCH THƯỚC|PHÓNG TO|THU NHỎ|TRAO|NHÃN NƠI|TỪ KHÓA|BONG BÓNG|THẺ|KỂ|VÀO|RA|CHỮ|XOÁY|KẾT|BẢNG|NGUỒN|DẤU|NGHĨ|GIỚI THIỆU|HIỆU ỨNG|HOOK|LUẬT|GIẤY|THÔNG BÁO|TWIST|BẤT NGỜ|RUNG|ĐẾM NGƯỢC|BÀI ĐĂNG|ĐẶT|VẼ CẢNH|VẼ ĐỒ|VẼ NGƯỜI|TƯƠNG TÁC|MỞ|ĐÓNG|BẬT|TẮT|ĐẶT ĐỒ|NHẶT)$/i;

// Gợi ý lệnh gần nhất khi gõ sai chính tả
const DS_LENH_GOI_Y = ['TÊN', 'THẾ GIỚI', 'PHONG CÁCH', 'KIỂU', 'NHẠC', 'VAI', 'CẢNH', 'CHUYỂN', 'MÁY', 'HÀNH ĐỘNG', 'TRAO', 'HOOK', 'LUẬT', 'GIẤY', 'TWIST', 'HIỆU ỨNG', 'GIỚI THIỆU', 'TỪ KHÓA', 'BONG BÓNG', 'THẺ', 'NHÃN NƠI', 'KỂ', 'VÀO', 'RA', 'KẾT', 'ĐẶT', 'TƯƠNG TÁC'];
function goiYLenh(cmd) {
  const c = String(cmd || '').toUpperCase().trim();
  let best = null, score = 0;
  for (const k of DS_LENH_GOI_Y) {
    let hit = 0;
    for (const ch of c) if (k.includes(ch)) hit++;
    const s = hit / Math.max(c.length, k.length);
    if (s > score) { score = s; best = k; }
  }
  return score >= 0.45 ? best : null;
}

// Phân loại beat kể chuyện cho từng mục trong kịch bản
function xacDinhBeat(item, sceneIdx, totalScenes) {
  if (item.k === 'hook') return 'hook';
  if (item.k === 'twist') return 'twist';
  if (item.k === 'ket') return 'ending';
  if (item.k === 'gioi_thieu') return 'character_intro';
  if (item.k === 'luat' || item.k === 'giay') return 'setup';
  if (item.k === 'dem_nguoc') return 'escalation';
  if (sceneIdx === 0) return 'setup';
  if (sceneIdx === totalScenes - 1) return 'payoff';
  return 'escalation';
}

// Ánh xạ cử chỉ / lệnh cũ sang Typed Semantic Action trong Interaction Graph
function suyLuanHanhDongNguNghia(item, sceneId) {
  const out = [];
  if (item.k === 'trao') {
    out.push({
      type: 'TransferProp',
      actor: item.tu,
      target: item.den,
      prop: item.do || null,
      hand: 'right',
      requires: ['actor_present', 'target_present', 'prop_owned_by_actor'],
      expected_contact: true
    });
    return out;
  }
  if (item.k === 'tuong_tac_moi_truong') {
    out.push({
      type: item.hanhDong || 'Operate',
      actor: item.ten,
      target: item.doiTuong,
      operation: item.trangThai || 'activate',
      prop: item.do || null,
      scene_id: sceneId,
      expected_contact: true
    });
    return out;
  }
  const actor = item.ten || item.ai || null;
  if (!actor) return out;
  const cuList = item.cu || [];
  for (const c of cuList) {
    if (c === 'ngồi' || c === 'ngồi xổm') out.push({ type: 'Sit', actor, target: 'seat', expected_contact: true });
    else if (c === 'đứng dậy') out.push({ type: 'Stand', actor, target: 'seat', expected_contact: false });
    else if (c === 'đi' || c === 'chạy' || c === 'chạy tới' || c === 'chạy nước rút') out.push({ type: 'Approach', actor, target: 'waypoint', fast: c !== 'đi', expected_contact: false });
    else if (c === 'chỉ tay' || c === 'chỉ bảng') out.push({ type: 'LookAt', actor, target: c === 'chỉ bảng' ? 'board' : 'target', gesture: c, expected_contact: false });
    else if (c === 'đẩy') out.push({ type: 'Push', actor, target: 'object', expected_contact: true });
    else if (c === 'kéo') out.push({ type: 'Pull', actor, target: 'object', expected_contact: true });
    else if (c === 'ném') out.push({ type: 'Throw', actor, prop: item.do || null, expected_contact: true });
    else if (c === 'bắt') out.push({ type: 'Catch', actor, prop: item.do || null, expected_contact: true });
    else if (c === 'in máy' || c === 'bấm thang máy' || c === 'gõ máy') out.push({ type: 'Operate', actor, target: c === 'in máy' ? 'printer' : c === 'bấm thang máy' ? 'elevator' : 'computer', operation: c, expected_contact: true });
    else if (c === 'nhận đồ') out.push({ type: 'Grasp', actor, prop: item.do || null, hand: 'both', expected_contact: true });
    else if (c === 'đưa tay') out.push({ type: 'Reach', actor, prop: item.do || null, hand: 'right', expected_contact: true });
  }
  if (item.do === null) out.push({ type: 'Release', actor, prop: null, hand: 'right', expected_contact: false });
  else if (item.do) out.push({ type: 'Grasp', actor, prop: item.do, hand: 'right', expected_contact: true });
  if (item.e && ['ngac', 'tuc', 'gian', 'khoc', 'cuoi', 'ngai', 'chong_mat', 'buon_non'].includes(item.e)) {
    out.push({ type: 'React', actor, emotion: item.e, expected_contact: false });
  }
  return out;
}

// Biên dịch đối tượng kb (từ docKB) thành Typed Story Intermediate Representation (IR) có phiên bản
function bienDichIR(kb, opt = {}) {
  const cfg = layCauHinhRender();
  const rawScript = String(opt.raw || '');
  const sourceHash = bamChuoi(rawScript || JSON.stringify(kb.loi || []));
  const configHash = bamChuoi(JSON.stringify(cfg));
  const seed = Number.isFinite(opt.seed) ? opt.seed : (parseInt(sourceHash, 16) >>> 0);

  const characters = Object.entries(kb.vai || {}).map(([name, assetId]) => {
    const v = (typeof VAI !== 'undefined' && VAI[assetId]) ? VAI[assetId] : {};
    return {
      name,
      asset_id: assetId,
      canonical_id: (typeof vaiGoc === 'function') ? vaiGoc(assetId) : assetId,
      role: v.vaiTro || v.ten || assetId,
      scale: v.sc || 1.0,
      outfit: v.aoK || 'default',
      hat: v.mu ? v.mu.id : (v.non ? 'non_la' : null),
      voice: v.giong || 'Adam bựa',
      initial_emotion: 'n'
    };
  });

  const scenes = (kb.canh || []).map((c, ci) => {
    const D = (typeof KHO !== 'undefined' && KHO[c.id]) ? KHO[c.id] : {};
    const DD = (typeof DIA_DIEM !== 'undefined' && DIA_DIEM[c.id]) ? DIA_DIEM[c.id] : {};
    const beats = [];
    const actions = [];
    const lines = [];
    (c.muc || []).forEach((item, mi) => {
      const beatType = xacDinhBeat(item, ci, kb.canh.length);
      beats.push({ index: mi, kind: item.k, beat: beatType, line_index: item.i ?? null });
      const acts = suyLuanHanhDongNguNghia(item, c.id);
      for (const a of acts) actions.push({ scene_index: ci, item_index: mi, ...a });
      if (item.i !== undefined && kb.loi && kb.loi[item.i]) {
        const L = kb.loi[item.i];
        lines.push({
          line_index: item.i,
          speaker: L.ai,
          is_narrator: !!L.ke,
          text: L.hien || L.loi,
          voice: L.giong || 'Adam bựa',
          emotion: item.e || 'n',
          alignment_ref: `line_${String(item.i).padStart(3, '0')}`
        });
      }
    });
    return {
      scene_index: ci,
      scene_id: `scene_${String(ci + 1).padStart(2, '0')}`,
      location_id: c.id,
      location_name: D.ten || c.id,
      world_id: DD.theGioi || kb.theGioi || 'meocam_company',
      time_of_day: c.b,
      outdoor: !!D.ngoaiTroi,
      connected_from_prev: c.ketNoi || null,
      transition_in: c.chuyen || (c.ketNoi ? 'cat' : 'mo'),
      cast: [...(c.ds || [])],
      beats,
      lines,
      actions
    };
  });

  return {
    schema_version: IR_SCHEMA_VERSION,
    episode_id: opt.episode_id || `ep_${sourceHash}`,
    title: kb.ten || 'Phim',
    language: 'vi',
    mode: kb.kieu || 'thoai',
    style: kb.phongCach || 'tu_dong',
    world_id: kb.theGioi || (scenes[0] ? scenes[0].world_id : 'meocam_company'),
    music: kb.nhac || 'tram_lang',
    source_hash: sourceHash,
    config_hash: configHash,
    seed,
    render_config: cfg,
    characters,
    scenes,
    total_lines: (kb.loi || []).length,
    total_scenes: scenes.length
  };
}

// Kiểm định cú pháp + ngữ nghĩa kịch bản -> đối tượng chuẩn cho script_validation.json
function kiemDinhKB(raw, kb, ir, tl) {
  const issues = [];
  const add = (severity, code, line, message, extra = {}) => {
    issues.push({ severity, code, line: line || null, message, ...extra });
  };

  // 1. Quét dòng thô tìm lệnh lạ / sai chính tả (tránh nuốt im lặng thành lời kể)
  const lines = String(raw || '').normalize('NFC').split(/\r?\n/);
  let inPost = false;
  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].trim().replace(/^(?:[-•–]\s+|\d+[.)]\s+)/, '');
    if (!rawLine || rawLine.startsWith('#') || /^[-=_*]{3,}$/.test(rawLine)) continue;
    if (/^BÀI ĐĂNG\s*:/i.test(rawLine)) { inPost = true; continue; }
    if (inPost) continue;
    const m = rawLine.match(/^([A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼỀỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴỶỸ0-9 ]{2,24})(?:\s*\([^)]*\))?\s*:/);
    if (m) {
      const cmd = m[1].trim();
      const wasUnknownChar = kb && kb.bao && kb.bao.some(b => b.includes(`chưa biết "${cmd}"`));
      const isCharDialogue = !wasUnknownChar && kb && kb.vai && Object.keys(kb.vai).some(v => v.toUpperCase() === cmd);
      if (!LENH_HOP_LE.test(cmd) && !isCharDialogue && cmd === cmd.toUpperCase() && /[A-ZÀ-Ỹ]/.test(cmd)) {
        const sug = goiYLenh(cmd);
        add('ERROR', 'UNKNOWN_COMMAND', i + 1, `Lệnh không nhận diện được "${cmd}:"`, {
          command: cmd,
          expected_syntax: sug ? `${sug}: <nội dung>` : 'LỆNH: <nội dung>',
          suggestion: sug ? `Có phải bạn muốn viết "${sug}:"?` : 'Kiểm tra lại danh sách lệnh trong QUY_TAC_SCRIPT.md'
        });
      }
    }
    // Kiểm tra cú pháp bắt buộc bị thiếu tham số của các lệnh quan trọng
    if (/^TRAO\s*:/i.test(rawLine) && !/^TRAO\s*:\s*[^-→]+(?:->|→)\s*[^|]+/i.test(rawLine)) {
      add('ERROR', 'MALFORMED_COMMAND', i + 1, 'Lệnh TRAO: thiếu mũi tên "->" hoặc người nhận.', {
        command: 'TRAO', expected_syntax: 'TRAO: Người gửi -> Người nhận | tên đạo cụ'
      });
    } else if (/^HÀNH\s*ĐỘNG\s*:/i.test(rawLine) && !/^HÀNH\s*ĐỘNG\s*:\s*[^|]+\|\s*.+/i.test(rawLine)) {
      add('ERROR', 'MALFORMED_COMMAND', i + 1, 'Lệnh HÀNH ĐỘNG: thiếu dấu "|" hoặc danh sách động tác.', {
        command: 'HÀNH ĐỘNG', expected_syntax: 'HÀNH ĐỘNG: Tên nhân vật | bước 1 -> bước 2'
      });
    } else if (/^TƯƠNG\s*TÁC\s*:/i.test(rawLine) && !/^TƯƠNG\s*TÁC\s*:\s*[^|]+\|\s*.+/i.test(rawLine)) {
      add('ERROR', 'MALFORMED_COMMAND', i + 1, 'Lệnh TƯƠNG TÁC: thiếu dấu "|" hoặc đối tượng tương tác.', {
        command: 'TƯƠNG TÁC', expected_syntax: 'TƯƠNG TÁC: Tên nhân vật | đối tượng | trạng thái'
      });
    } else if (/^CẢNH\s*(?:\d+)?\s*[:.]\s*$/i.test(rawLine)) {
      add('ERROR', 'MALFORMED_COMMAND', i + 1, 'Lệnh CẢNH: bị trống tên địa điểm.', {
        command: 'CẢNH', expected_syntax: 'CẢNH: tên địa điểm, buổi | Danh sách nhân vật'
      });
    }
  }

  // 2. Kiểm tra điều kiện chặn (BLOCKER)
  if (!kb || !kb.loi || !kb.loi.length) {
    add('BLOCKER', 'EMPTY_DIALOGUE', null, 'Kịch bản không có câu thoại hoặc lời kể nào để đọc.');
  }
  if (!kb || !kb.canh || !kb.canh.length) {
    add('BLOCKER', 'EMPTY_SCENES', null, 'Kịch bản không có cảnh nào hợp lệ.');
  }

  // 3. Kiểm tra trùng lặp alias / ID trong registry
  if (typeof DIA_DIEM_LOI !== 'undefined' && DIA_DIEM_LOI.length) {
    for (const err of DIA_DIEM_LOI) add('ERROR', 'DUPLICATE_LOCATION_ID', null, err);
  }

  // 4. Chuyển cảnh báo từ parser (kb.bao) sang phân loại rõ ràng
  for (const w of (kb && kb.bao) || []) {
    const lineMatch = String(w).match(/^Dòng\s+(\d+)\s*:\s*(.+)$/);
    const ln = lineMatch ? parseInt(lineMatch[1], 10) : null;
    const msg = lineMatch ? lineMatch[2] : w;
    if (/chưa có cảnh/.test(msg)) add('WARNING', 'MISSING_LOCATION', ln, msg);
    else if (/chưa có đồ/.test(msg)) add('WARNING', 'MISSING_PROP', ln, msg);
    else if (/chưa biết/.test(msg)) add('WARNING', 'UNKNOWN_CHARACTER', ln, msg);
    else if (/cùng một kiểu nhân vật/.test(msg)) add('WARNING', 'DUPLICATE_CHARACTER_VISUAL', ln, msg);
    else add('WARNING', 'PARSER_WARNING', ln, msg);
  }

  // 5. Kiểm tra ngữ nghĩa trên IR (tài sản, mục tiêu tương tác, hành động thiếu đối tượng)
  if (ir && ir.scenes) {
    for (const sc of ir.scenes) {
      if (typeof KHO !== 'undefined' && !KHO[sc.location_id]) {
        add('BLOCKER', 'UNRESOLVED_LOCATION', null, `Không tìm thấy địa điểm "${sc.location_id}" trong KHO.`, { entity: sc.location_id });
      }
      for (const act of sc.actions || []) {
        if (act.type === 'TransferProp') {
          if (!sc.cast.includes(act.actor) || !sc.cast.includes(act.target)) {
            add('ERROR', 'INVALID_HANDOVER_ACTOR', null, `TRAO giữa "${act.actor}" và "${act.target}" có nhân vật không thuộc cảnh ${sc.scene_id}.`);
          }
          if (act.prop && typeof VAT !== 'undefined' && !VAT[act.prop]) {
            add('ERROR', 'MISSING_PROP_ASSET', null, `Đạo cụ "${act.prop}" trong lệnh TRAO không tồn tại trong VAT.`, { entity: act.prop });
          }
        }
      }
    }
  }

  // 6. Nếu có timeline + báo cáo tương tác (từ Phase 4), gom vào validation
  if (tl && tl.interactionIssues && tl.interactionIssues.length) {
    for (const ii of tl.interactionIssues) {
      add(ii.severity || 'WARNING', ii.code || 'INTERACTION_ISSUE', null, ii.message, { entity: ii.entity, time: ii.time });
    }
  }

  const counts = { BLOCKER: 0, ERROR: 0, WARNING: 0, INFO: 0 };
  for (const x of issues) counts[x.severity] = (counts[x.severity] || 0) + 1;
  return {
    schema_version: IR_SCHEMA_VERSION,
    ok: counts.BLOCKER === 0 && counts.ERROR === 0,
    source_hash: ir ? ir.source_hash : bamChuoi(raw),
    config_hash: ir ? ir.config_hash : bamChuoi(JSON.stringify(RENDER_CFG)),
    counts,
    issues
  };
}

// Adapter hợp đồng chuẩn hóa duy nhất từ IR/parser sang đạo diễn dungKB() (P1.3)
function chuanHoaKichBanChoDaoDien(kb) {
  const ir = (kb && kb.ir) ? kb.ir : bienDichIR(kb || {});
  const scenes = (kb && kb.canh ? kb.canh : []).map((c, ci) => {
    const irSc = (ir.scenes && ir.scenes[ci]) ? ir.scenes[ci] : {};
    return {
      ...c,
      id: irSc.location_id || c.id,
      b: irSc.time_of_day || c.b,
      ds: irSc.cast && irSc.cast.length ? irSc.cast : c.ds,
      world_id: irSc.world_id || kb.theGioi || 'meocam_company',
      env_key: c.envKey || irSc.location_id || c.id,
      ir_scene: irSc
    };
  });
  return { ir, scenes, mode: ir.mode || kb.kieu || 'thoai', style: ir.style || kb.phongCach || 'tu_dong' };
}
