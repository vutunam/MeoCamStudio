// CAST LOADER — ĐĂNG KÝ DÀN NHÂN VẬT SERIES KHU PHỐ BO VÀO CharacterFactory.registry (Phase 4)
// Đồng bộ dữ liệu với anime/series/khu_pho_bo/cast/*.json để trình duyệt & VM nạp không cần fetch bất đồng bộ.
(function (root) {
  const CF = root.CharacterFactory;
  if (!CF || !CF.registry) return;

  const CAST_PROFILES = [
    {
      identity: { character_id: 'bo_sinh_vien', generator_id: 'procedural_humanoid_anime_v1', generator_version: '1.0.0', name: 'Bo', series_id: 'khu_pho_bo', character_revision: '1.0.0', random_seed: 1001 },
      body: { gender_presentation: 'male', age_appearance: 'young_adult', height: 1.72, body_shape: 'lean_athletic', belly: 0, head_ratio: 1.0, torso_ratio: 1.0, shoulder_width: 1.0 },
      face: { skin_tone: '#fac299', eye_shape: 'round', eye_color: '#4e281a', eye_highlight: '#d48844', eyebrow_shape: 'friendly', facial_details: { glasses: false, beard_length: 0 } },
      hair: { hairstyle_id: 'two_block', color: '#261c24', length: 'short_medium', volume: 1.0, bangs: 'soft_parted' },
      default_outfit: 'bo_work',
      outfits: {
        bo_casual: { label: 'Trang phục sinh viên đời thường', upper_body: { type: 'tshirt', color: '#f5f2e6', collar_color: '#296bdb', long_sleeves: false }, lower_body: { type: 'pants', color: '#33549e' }, shoes: { type: 'sneakers', color: '#e24838' }, apron: { enabled: false }, accessories: [] },
        bo_work: { label: 'Trang phục bán bánh mì có tạp dề', upper_body: { type: 'tshirt', color: '#f5f2e6', collar_color: '#296bdb', long_sleeves: false }, lower_body: { type: 'pants', color: '#33549e' }, shoes: { type: 'sneakers', color: '#e24838' }, apron: { enabled: true, color: '#2b6078' }, accessories: [] },
        bo_rain: { label: 'Trang phục ngày mưa', upper_body: { type: 'hoodie', color: '#3b82b8', collar_color: '#265a82', long_sleeves: true }, lower_body: { type: 'pants', color: '#2a3448' }, shoes: { type: 'sneakers', color: '#3a3e4c' }, apron: { enabled: false }, accessories: [] }
      },
      animation_profile: { idle: 'energetic_student', walk: 'brisk', run: 'agile', talk: 'expressive', work_gestures: ['clean_table', 'hold_banhmi', 'hold_glass', 'handover'] },
      voice: { voice_id: 'Quốc Tuấn', narrator_voice_id: 'Quốc Tuấn', speaking_style: 'friendly_storyteller', pitch: 1.02 }
    },
    {
      identity: { character_id: 'chu_xe_om', generator_id: 'procedural_humanoid_anime_v1', generator_version: '1.0.0', name: 'Chú Tư', series_id: 'khu_pho_bo', character_revision: '1.0.0', random_seed: 1002 },
      body: { gender_presentation: 'male', age_appearance: 'middle_aged', height: 1.76, body_shape: 'stocky', belly: 0.11, head_ratio: 1.0, torso_ratio: 1.05, shoulder_width: 1.08 },
      face: { skin_tone: '#e3a97d', eye_shape: 'sharp', eye_color: '#2c1e1a', eye_highlight: '#9a6638', eyebrow_shape: 'thick', facial_details: { glasses: false, mustache_color: '#382f36', beard_length: 0 } },
      hair: { hairstyle_id: 'side_part', color: '#453e46', length: 'short', volume: 0.9 },
      default_outfit: 'xe_om_work',
      outfits: {
        xe_om_work: { label: 'Áo khoác xe ôm xanh lá & mũ bảo hiểm', upper_body: { type: 'jacket', color: '#188240', collar_color: '#0e5228', long_sleeves: true }, lower_body: { type: 'pants', color: '#2b2c34' }, shoes: { type: 'sandals', color: '#45424c' }, apron: { enabled: false }, accessories: [{ slot: 'head', mu_id: 'bao_hiem', color: '#16a34a' }] },
        xe_om_casual: { label: 'Áo sơ mi kẻ ca-rô đời thường', upper_body: { type: 'plaid', color: '#5f88b0', collar_color: '#3a5a7a', long_sleeves: false }, lower_body: { type: 'pants', color: '#464a54' }, shoes: { type: 'sandals', color: '#45424c' }, apron: { enabled: false }, accessories: [] }
      },
      animation_profile: { idle: 'relaxed_veteran', walk: 'steady', run: 'heavy_jog', talk: 'jovial' },
      voice: { voice_id: 'Xuân Vĩnh', speaking_style: 'warm_humorous', pitch: 0.95 }
    },
    {
      identity: { character_id: 'co_tap_hoa', generator_id: 'procedural_humanoid_anime_v1', generator_version: '1.0.0', name: 'Cô Hạnh Tạp Hóa', series_id: 'khu_pho_bo', character_revision: '1.0.0', random_seed: 1003 },
      body: { gender_presentation: 'female', age_appearance: 'adult', height: 1.64, body_shape: 'average', belly: 0.04 },
      face: { skin_tone: '#f4bc94', eye_shape: 'gentle', eye_color: '#3b231c', eye_highlight: '#b87644', facial_details: { glasses: true, beard_length: 0 } },
      hair: { hairstyle_id: 'bob', color: '#2f2228', length: 'medium', volume: 1.0 },
      default_outfit: 'shopkeeper',
      outfits: {
        shopkeeper: { label: 'Áo hoa tạp hóa & tạp dề nâu', upper_body: { type: 'floral', color: '#3fb8a8', collar_color: '#287c72', long_sleeves: false }, lower_body: { type: 'pants', color: '#334155' }, shoes: { type: 'sandals', color: '#5a4a4a' }, apron: { enabled: true, color: '#7c4d32' }, accessories: [{ type: 'glasses' }] }
      },
      animation_profile: { idle: 'alert_vendor', walk: 'quick', talk: 'lively' },
      voice: { voice_id: 'Mai Anh', speaking_style: 'sharp_friendly', pitch: 1.04 }
    },
    {
      identity: { character_id: 'ba_hang_xom', generator_id: 'procedural_humanoid_anime_v1', generator_version: '1.0.0', name: 'Bà Tám Hàng Xóm', series_id: 'khu_pho_bo', character_revision: '1.0.0', random_seed: 1004 },
      body: { gender_presentation: 'female', age_appearance: 'senior', height: 1.54, body_shape: 'petite', belly: 0.05 },
      face: { skin_tone: '#ebb68e', eye_shape: 'gentle', eye_color: '#362826', eye_highlight: '#8c7066', facial_details: { glasses: true, beard_length: 0 } },
      hair: { hairstyle_id: 'bun', color: '#d4d4de', length: 'medium', volume: 0.9 },
      default_outfit: 'home_traditional',
      outfits: {
        home_traditional: { label: 'Áo bà ba tím & quần đen', upper_body: { type: 'traditional', color: '#8a6298', collar_color: '#644472', long_sleeves: true }, lower_body: { type: 'pants', color: '#2c2a3a' }, shoes: { type: 'sandals', color: '#4e403c' }, apron: { enabled: false }, accessories: [{ type: 'glasses' }] }
      },
      animation_profile: { idle: 'gentle_elder', walk: 'slow', talk: 'chatty' },
      voice: { voice_id: 'Đoan Trang', speaking_style: 'warm_nosy_neighbor', pitch: 0.96 }
    }
  ];

  for (const prof of CAST_PROFILES) {
    if (!CF.registry.has(prof.identity.character_id)) {
      CF.registry.register(prof);
    }
  }
  CF.SERIES_KHU_PHO_BO_CAST = CAST_PROFILES;
})(typeof window !== 'undefined' ? window : globalThis);
