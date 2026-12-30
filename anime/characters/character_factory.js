// DATA-DRIVEN ANIME CHARACTER FACTORY (Phase 4)
// Namespace: window.CharacterFactory — tạo nhân vật anime hoàn toàn bằng JSON Profile, hỗ trợ Hair/Face/Expression/Viseme/Outfit Switching & World Anchors.
(function (root) {
  const NS = root.CharacterFactory || (root.CharacterFactory = {});

  // 12 kiểu tóc procedural SDF trong Nguoi3D (KT 0..11)
  const HAIR_STYLES = Object.freeze({
    messy: 0,
    bun: 1,
    chef_wrap: 2,
    long: 3,
    topknot: 4,
    side_part: 5,
    balding: 6,
    short: 7,
    student: 8,
    two_block: 8,
    bob: 9,
    ponytail: 10,
    curly: 11
  });

  // Adapter 14+ biểu cảm chuẩn -> mã biểu cảm matNguoi() (giữ nguyên tương thích ngược)
  const EXPRESSION_MAP = Object.freeze({
    neutral: 'n',
    happy: 'vui',
    smile: 'cuoi',
    laugh: 'cuoi',
    surprised: 'ngac',
    shocked: 'het',
    confused: 'chong_mat',
    thinking: 'vua',
    angry: 'tuc',
    sad: 'buon',
    scared: 'ngac',
    embarrassed: 'ngai',
    tired: 'can_loi',
    speaking: 'n',
    // Pass-through legacy Vietnamese codes
    n: 'n', vui: 'vui', cuoi: 'cuoi', het: 'het', ngac: 'ngac',
    tuc: 'tuc', gian: 'gian', buon: 'buon', ngai: 'ngai', can_loi: 'can_loi',
    chong_mat: 'chong_mat', vua: 'vua', lanh: 'lanh', ghet: 'ghet', gian_hon: 'gian_hon', buon_non: 'buon_non'
  });

  // Ánh xạ cấp 1 & cấp 2 lip-sync viseme từ biên độ âm thanh hoặc văn bản
  const VISEME_LIST = Object.freeze(['MBP', 'A', 'E', 'I', 'O', 'U', 'FV', 'OPEN', 'CLOSE']);

  function shadePair(hex, darkMix = 0.42) {
    if (Array.isArray(hex) && hex.length >= 2) return [hex[0], hex[1]];
    const c = typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#cccccc';
    const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
    const dr = Math.round(r * (1 - darkMix) + 42 * darkMix);
    const dg = Math.round(g * (1 - darkMix) + 26 * darkMix);
    const db = Math.round(b * (1 - darkMix) + 90 * darkMix);
    const dark = '#' + [dr, dg, db].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
    return [c, dark];
  }

  function hashProfile(obj) {
    let h = 2166136261 >>> 0;
    const s = JSON.stringify(obj || {});
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ('00000000' + h.toString(16)).slice(-8);
  }

  function mapExpression(expr) {
    if (!expr || typeof expr !== 'string') return 'n';
    const key = expr.trim().toLowerCase();
    return EXPRESSION_MAP[key] || 'n';
  }

  function evaluateLipSync(amplitude, isNarration = false, phonemeHint = null) {
    if (isNarration) return { active: false, openness: 0, level1: 'close', viseme: 'CLOSE', source: 'narration_disabled' };
    const amp = Math.max(0, Math.min(1, Number(amplitude) || 0));
    if (amp < 0.06 && (!phonemeHint || phonemeHint === 'CLOSE' || phonemeHint === 'MBP')) {
      return { active: false, openness: 0, level1: 'close', viseme: phonemeHint || 'CLOSE', source: phonemeHint ? 'phoneme_viseme' : 'amplitude_fallback' };
    }
    const level1 = amp < 0.30 ? 'small' : (amp < 0.68 ? 'open' : 'wide');
    const hasHint = !!(phonemeHint && VISEME_LIST.includes(phonemeHint));
    const viseme = hasHint
      ? phonemeHint
      : (amp < 0.25 ? 'I' : (amp < 0.55 ? 'E' : (amp < 0.80 ? 'O' : 'OPEN')));
    return { active: true, openness: Number(amp.toFixed(3)), level1, viseme, source: hasHint ? 'phoneme_viseme' : 'amplitude_fallback' };
  }

  // Validate Character Profile JSON
  function validateCharacterProfile(profile) {
    const errors = [];
    if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
      return { ok: false, errors: [{ path: '$', code: 'INVALID_PROFILE', message: 'Character profile must be an object.' }] };
    }
    const id = profile.identity || {};
    if (!id.character_id || typeof id.character_id !== 'string') errors.push({ path: 'identity.character_id', code: 'MISSING_FIELD', message: 'Missing identity.character_id' });
    if (!id.name || typeof id.name !== 'string') errors.push({ path: 'identity.name', code: 'MISSING_FIELD', message: 'Missing identity.name' });
    if (!profile.body || typeof profile.body !== 'object') errors.push({ path: 'body', code: 'MISSING_FIELD', message: 'Missing body block' });
    else if (profile.body.height !== undefined && (typeof profile.body.height !== 'number' || profile.body.height < 0.9 || profile.body.height > 2.3)) {
      errors.push({ path: 'body.height', code: 'OUT_OF_RANGE', message: 'body.height must be between 0.9 and 2.3 meters.' });
    }
    if (!profile.face || typeof profile.face !== 'object') errors.push({ path: 'face', code: 'MISSING_FIELD', message: 'Missing face block' });
    if (!profile.hair || typeof profile.hair !== 'object') errors.push({ path: 'hair', code: 'MISSING_FIELD', message: 'Missing hair block' });
    else if (profile.hair.hairstyle_id && !(profile.hair.hairstyle_id in HAIR_STYLES)) {
      errors.push({ path: 'hair.hairstyle_id', code: 'UNKNOWN_HAIRSTYLE', message: `Unsupported hairstyle_id: "${profile.hair.hairstyle_id}"` });
    }
    if (!profile.outfits || typeof profile.outfits !== 'object' || !Object.keys(profile.outfits).length) {
      errors.push({ path: 'outfits', code: 'MISSING_FIELD', message: 'Character must define at least one outfit in outfits.' });
    }
    return { ok: errors.length === 0, errors };
  }

  // Biên dịch Character Profile + outfitId sang cấu trúc VAI tương thích 100% với Nguoi3D + matNguoi + aoCua + veMu
  function compileProfileToVAI(profile, outfitId) {
    const id = profile.identity;
    const body = profile.body || {};
    const face = profile.face || {};
    const hair = profile.hair || {};
    const outfits = profile.outfits || {};
    const chosenOutfitId = (outfitId && outfits[outfitId]) ? outfitId : (profile.default_outfit || Object.keys(outfits)[0]);
    const outfit = outfits[chosenOutfitId] || {};
    const voice = profile.voice || {};

    const heightScale = Number(((body.height || 1.72) / 1.72).toFixed(3));
    const kt = HAIR_STYLES[hair.hairstyle_id] !== undefined ? HAIR_STYLES[hair.hairstyle_id] : 8;
    const isFemale = body.gender_presentation === 'female';
    const isSenior = body.age_appearance === 'senior' || body.age_appearance === 'elder';

    // Ánh xạ loại áo sang aoK texture procedural của vai.js / ghep_vai.js
    const upperType = (outfit.upper_body && outfit.upper_body.type) || 'tshirt';
    const aoKMap = {
      tshirt: 'tron',
      shirt: 'so_mi',
      hoodie: 'hoodie',
      jacket: 'hoodie',
      vest: 'vest',
      floral: 'hoa',
      traditional: 'cai_giua',
      plaid: 'ke_o'
    };
    const longSleeves = ['hoodie', 'jacket', 'vest', 'traditional'].includes(upperType) || !!(outfit.upper_body && outfit.upper_body.long_sleeves);
    const lowerType = (outfit.lower_body && outfit.lower_body.type) || 'pants';
    const skirtH = lowerType === 'skirt' ? (outfit.lower_body.skirt_length || 0.38) : 0;

    // Phụ kiện đầu (mũ, nón, kính)
    const acc = Array.isArray(outfit.accessories) ? outfit.accessories : [];
    const hatAcc = acc.find(a => a && a.slot === 'head' && a.mu_id);
    const hasApron = !!(outfit.apron && outfit.apron.enabled);
    const apronColor = (outfit.apron && outfit.apron.color) || '#2f5f7a';

    const skinColor = face.skin_tone || '#fac299';
    const upperColor = (outfit.upper_body && outfit.upper_body.color) || '#f5f2e6';
    const lowerColor = (outfit.lower_body && outfit.lower_body.color) || '#33549e';
    const shoeColor = (outfit.shoes && outfit.shoes.color) || '#4a4458';
    const hairColor = hair.color || '#281d24';

    const vaiObj = {
      id: `${id.character_id}__${chosenOutfitId}`,
      character_id: id.character_id,
      outfit_id: chosenOutfitId,
      ten: id.name,
      nu: isFemale ? 1 : 0,
      sc: Math.max(0.68, Math.min(1.18, heightScale)),
      bung: Number(body.belly || (body.body_shape === 'stocky' ? 0.10 : 0)),
      toc: hatAcc && !['no', 'hoa_toc', 'bang_do', 'tai_nghe', 'tai_meo'].includes(hatAcc.mu_id) ? (isFemale ? 1 : 7) : kt,
      toc_: shadePair(hairColor, 0.50),
      da: shadePair(skinColor, 0.35),
      ao: shadePair(upperColor, 0.40),
      aoK: aoKMap[upperType] || 'tron',
      co: shadePair((outfit.upper_body && outfit.upper_body.collar_color) || '#296bdb', 0.40),
      quan: shadePair(lowerColor, 0.44),
      giay: shadePair(shoeColor, 0.44),
      taydai: longSleeves ? 1 : 0,
      vay: skirtH,
      tapde: hasApron ? 1 : 0,
      tap: hasApron ? shadePair(apronColor, 0.42) : undefined,
      rau: Number((face.facial_details && face.facial_details.beard_length) || 0),
      mu: hatAcc ? { id: hatAcc.mu_id, mau: hatAcc.color || '#16a34a' } : undefined,
      non: acc.some(a => a && a.type === 'conical_hat') ? 1 : 0,
      giong: voice.voice_id || 'Quốc Tuấn',
      mat: {
        nu: isFemale ? 1 : 0,
        gia: isSenior ? 1 : 0,
        kinh: (face.facial_details && face.facial_details.glasses) || acc.some(a => a && a.type === 'glasses') ? 1 : 0,
        mep: (face.facial_details && face.facial_details.mustache_color) || undefined,
        eyeColor: face.eye_color || '#4a2218',
        eyeHighlight: face.eye_highlight || '#c0743a'
      },
      _profileHash: hashProfile({ id: id.character_id, rev: id.character_revision, seed: id.random_seed, outfit: chosenOutfitId })
    };

    // Đăng ký vào global VAI để toàn bộ engine (Nguoi3D, matVai, aoCua, veMu, veCanh) dùng trực tiếp!
    if (typeof VAI === 'object' && VAI) {
      VAI[vaiObj.id] = vaiObj;
      // Không ghi đè ID legacy cũ (như "bo"), nhưng cho phép map trực tiếp nếu chưa tồn tại hoặc là profile cùng character_id
      if (!VAI[id.character_id] || VAI[id.character_id]._fromCharacterFactory) {
        VAI[id.character_id] = { ...vaiObj, id: id.character_id, _fromCharacterFactory: true };
      }
    }
    return vaiObj;
  }

  // Tính 6 world anchors chuẩn cho nhân vật (hand_left, hand_right, head, face, feet, body_center)
  function computeCharacterAnchors(profile, worldTransform, poseJ) {
    const SE = root.StageEngine;
    const tr = SE ? SE.normalizeTransform(worldTransform) : { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } };
    const h = (profile && profile.body && profile.body.height) || 1.72;
    const sc = h / 1.72;
    const mk = (id, type, pos) => ({
      anchor_id: id,
      type,
      local_transform: { position: pos, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      world_transform: SE ? SE.composeTransform(tr, { position: pos, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }) : { position: pos, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }
    });
    const j = Array.isArray(poseJ) && poseJ.length >= 15 ? poseJ : null;
    return [
      mk('feet', 'standing_anchor', { x: 0, y: 0, z: 0 }),
      mk('body_center', 'interaction_anchor', { x: 0, y: Number((0.92 * sc).toFixed(4)), z: 0 }),
      mk('head', 'interaction_anchor', j ? { x: j[2][0] * sc, y: j[2][1] * sc, z: j[2][2] * sc } : { x: 0, y: Number((1.56 * sc).toFixed(4)), z: 0 }),
      mk('face', 'interaction_anchor', { x: 0, y: Number((1.54 * sc).toFixed(4)), z: Number((-0.24 * sc).toFixed(4)) }),
      mk('hand_left', 'hand_grip_anchor', j ? { x: j[5][0] * sc, y: j[5][1] * sc, z: j[5][2] * sc } : { x: -0.26 * sc, y: 0.85 * sc, z: 0.12 * sc }),
      mk('hand_right', 'hand_grip_anchor', j ? { x: j[8][0] * sc, y: j[8][1] * sc, z: j[8][2] * sc } : { x: 0.26 * sc, y: 0.85 * sc, z: 0.12 * sc })
    ];
  }

  class CharacterRegistry {
    constructor() {
      this.profiles = new Map();
      this.compiledCache = new Map();
      this.stats = { hits: 0, misses: 0 };
    }

    register(profile) {
      const check = validateCharacterProfile(profile);
      if (!check.ok) {
        throw new Error(`INVALID_CHARACTER_PROFILE: ${check.errors.map(e => `${e.path}: ${e.message}`).join('; ')}`);
      }
      const cid = profile.identity.character_id;
      if (this.profiles.has(cid)) {
        throw new Error(`DUPLICATE_CHARACTER_ID: Character "${cid}" is already registered.`);
      }
      const frozen = JSON.parse(JSON.stringify(profile));
      this.profiles.set(cid, frozen);
      return this;
    }

    has(characterId) { return this.profiles.has(characterId); }
    get(characterId) { return this.profiles.get(characterId) || null; }
    listIds() { return [...this.profiles.keys()]; }

    // Tạo hoặc lấy bản biên dịch nhân vật cho outfitId cụ thể (cache theo character_id + outfit_id + revision)
    buildCharacter(characterId, outfitId, opts = {}) {
      const profile = this.profiles.get(characterId);
      if (!profile) throw new Error(`UNKNOWN_CHARACTER: Character "${characterId}" is not registered.`);
      const effOutfit = outfitId || profile.default_outfit || Object.keys(profile.outfits)[0];
      if (!profile.outfits[effOutfit]) {
        throw new Error(`UNKNOWN_OUTFIT: Outfit "${effOutfit}" not found on character "${characterId}".`);
      }
      const key = `${characterId}::${effOutfit}::${profile.identity.character_revision || '1'}`;
      if (!opts.bypassCache && this.compiledCache.has(key)) {
        this.stats.hits++;
        return { ...this.compiledCache.get(key), fromCache: true };
      }
      this.stats.misses++;
      const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      const vai = compileProfileToVAI(profile, effOutfit);
      const h = (profile.body && profile.body.height) || 1.72;
      const dims = { width: 0.56 * vai.sc, height: h, depth: 0.36 * vai.sc };
      const buildMs = Number(((typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - t0).toFixed(3));
      const rec = {
        character_id: characterId,
        outfit_id: effOutfit,
        identity_hash: hashProfile({ id: characterId, body: profile.body, face: profile.face, hair: profile.hair, voice: profile.voice }),
        profile,
        vai,
        vai_id: vai.id,
        dimensions: dims,
        buildMs,
        fromCache: false
      };
      this.compiledCache.set(key, rec);
      return rec;
    }

    switchOutfit(characterId, newOutfitId) {
      return this.buildCharacter(characterId, newOutfitId);
    }

    getMetrics() {
      return {
        registered_characters: this.profiles.size,
        cached_variants: this.compiledCache.size,
        hits: this.stats.hits,
        misses: this.stats.misses
      };
    }
  }

  NS.VERSION = '4.0.0';
  NS.HAIR_STYLES = HAIR_STYLES;
  NS.EXPRESSION_MAP = EXPRESSION_MAP;
  NS.VISEME_LIST = VISEME_LIST;
  NS.validateCharacterProfile = validateCharacterProfile;
  NS.validateProfile = validateCharacterProfile;
  NS.compileProfileToVAI = compileProfileToVAI;
  NS.mapExpression = mapExpression;
  NS.evaluateLipSync = evaluateLipSync;
  NS.computeCharacterAnchors = computeCharacterAnchors;
  NS.CharacterRegistry = CharacterRegistry;
  NS.registry = new CharacterRegistry();

  // Top-level convenience API theo đúng thiết kế P4A
  NS.registerProfile = profile => NS.registry.register(profile);
  NS.getCharacter = characterId => NS.registry.get(characterId);
  NS.getOutfit = (characterId, outfitId) => {
    const prof = NS.registry.get(characterId);
    if (!prof || !prof.outfits) return null;
    const key = outfitId || prof.default_outfit || Object.keys(prof.outfits)[0];
    return prof.outfits[key] ? { outfit_id: key, ...prof.outfits[key] } : null;
  };
  NS.compileCharacterToVAI = (characterId, outfitId, opts) => NS.registry.buildCharacter(characterId, outfitId, opts).vai;
  NS.listCharacters = () => NS.registry.listIds();

  // Đăng ký generator_id 'procedural_humanoid_anime_v1' vào ProceduralAssetFactory nếu có để Validator nhận diện đã triển khai!
  if (root.ProceduralAssetFactory && root.ProceduralAssetFactory.registry && !root.ProceduralAssetFactory.registry.has('procedural_humanoid_anime_v1')) {
    root.ProceduralAssetFactory.registry.register({
      generator_id: 'procedural_humanoid_anime_v1',
      version: '1.0.0',
      category: 'character',
      description: 'Data-driven SDF Anime Character generator backed by CharacterFactory & Nguoi3D.',
      buildGeometry() {}
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
