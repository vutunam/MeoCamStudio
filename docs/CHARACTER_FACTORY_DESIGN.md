# DATA-DRIVEN ANIME CHARACTER FACTORY — DESIGN (PHASE 4)

## 1. Mục tiêu & Kiến trúc

`window.CharacterFactory` ([anime/characters/character_factory.js](file:///d:/meo-cam-anime/anime/characters/character_factory.js)) biến toàn bộ quá trình tạo nhân vật anime 3D thành **data-driven JSON** trên nền `Nguoi3D` SDF + `mat.js` + `vai.js` + `ghep_vai.js` (không dùng Three.js, giữ nguyên skeleton 17 khớp và 2-bone IK).

```text
Character Profile JSON (identity, body, face, hair, outfits, animation_profile, voice)
        │
        ▼
CharacterRegistry.register() ──▶ validateCharacterProfile() (cấm trùng ID, kiểm tra height/hairstyle/outfits)
        │
        ▼
CharacterRegistry.buildCharacter(id, outfitId) ──▶ compileProfileToVAI() + Cache
        │
        ├──▶ Nguoi3D SDF (12 kiểu tóc KT 0..11, body sc/bung, apron, sleeves, skirt)
        ├──▶ mat.js (eyeColor, eyeHighlight, 14+ expressions, Level 1 & Level 2 Viseme lip-sync)
        ├──▶ veMu() (phụ kiện đầu 3D như mũ bảo hiểm)
        └──▶ computeCharacterAnchors() (hand_left, hand_right, head, face, feet, body_center)
```

---

## 2. Public API (`window.CharacterFactory`)

- `CharacterFactory.registerProfile(profile)` — Đăng ký profile JSON, cấm trùng `character_id`.
- `CharacterFactory.validateProfile(profile)` — Kiểm tra schema, khoảng `height` (`0.9..2.3m`), `hairstyle_id`, `outfits`.
- `CharacterFactory.getCharacter(characterId)` — Trả về JSON profile đã đăng ký.
- `CharacterFactory.getOutfit(characterId, outfitId)` — Trả về cấu hình outfit.
- `CharacterFactory.compileCharacterToVAI(characterId, outfitId)` — Biên dịch sang entry `VAI` tương thích `Nguoi3D`/`matVai`/`aoCua`/`veMu`.
- `CharacterFactory.computeCharacterAnchors(character, worldTransform, poseJ)` — Xuất 6 anchor chuẩn (`hand_left`, `hand_right`, `head`, `face`, `feet`, `body_center`).
- `CharacterFactory.listCharacters()` — Liệt kê toàn bộ `character_id` đã đăng ký.
- `CharacterFactory.mapExpression(expr)` & `CharacterFactory.evaluateLipSync(amp, isNarration, phonemeHint)` — Hỗ trợ 14+ biểu cảm chuẩn và Viseme (`A`, `E`, `I`, `O`, `U`, `MBP`, `FV`, `OPEN`, `CLOSE`) kèm cờ `source: 'phoneme_viseme' | 'amplitude_fallback' | 'narration_disabled'`.

## 3. Character Profile Schema

- **`identity`:** `character_id`, `generator_id` (`procedural_humanoid_anime_v1`), `generator_version`, `name`, `series_id`, `character_revision`, `random_seed`.
- **`body`:** `gender_presentation`, `age_appearance`, `height` (`0.9..2.3m`), `body_shape`, `belly`, `head_ratio`, `torso_ratio`, `shoulder_width`.
- **`face`:** `skin_tone`, `eye_shape`, `eye_color`, `eye_highlight`, `eyebrow_shape`, `facial_details` (`glasses`, `mustache_color`, `beard_length`).
- **`hair`:** `hairstyle_id` (12 kiểu SDF: `messy`, `bun`, `chef_wrap`, `long`, `topknot`, `side_part`, `balding`, `short`, `student`/`two_block`, `bob`, `ponytail`, `curly`), `color`, `length`, `volume`, `bangs`.
- **`outfits` & `default_outfit`:** Mỗi outfit định nghĩa `upper_body` (`tshirt`, `shirt`, `hoodie`, `jacket`, `vest`, `floral`, `traditional`, `plaid`), `lower_body` (`pants`, `skirt`), `shoes`, `apron`, `accessories`.
  - **Outfit Switching (`switchOutfit`):** giữ nguyên `identity_hash`, `face`, `hair`, `body`, `voice` — chỉ đổi trang phục & phụ kiện.
- **`animation_profile` & `voice`:** Tách biệt hoàn toàn khỏi hình học.

---

## 3. Hair, Expression & Lip-sync Upgrades

- **Hair SDF (`anime/nguoi3d.js`):** Bổ sung 4 kiểu tóc hình học mới (`KT = 8`: two-block/student, `KT = 9`: bob ngang cằm, `KT = 10`: ponytail đuôi ngựa cao, `KT = 11`: curly xoăn bồng) nâng tổng lên 12 kiểu tóc thực sự khác nhau ở cả 3 góc nhìn trước/nghiêng/sau.
- **Expression Adapter (`EXPRESSION_MAP`):** Ánh xạ 14+ biểu cảm chuẩn (`neutral`, `happy`, `smile`, `laugh`, `surprised`, `shocked`, `confused`, `thinking`, `angry`, `sad`, `scared`, `embarrassed`, `tired`, `speaking`) sang `matNguoi()`.
- **Lip-sync 2 cấp (`evaluateLipSync` + `mat.js`):**
  - Cấp 1: `close` / `small` / `open` / `wide` từ biên độ `ENVs`.
  - Cấp 2: Viseme `MBP`, `A`, `E`, `I`, `O`, `U`, `FV`.
  - `narration` tắt hoàn toàn lip-sync; `direct_dialogue` bật lip-sync cho đúng speaker.
