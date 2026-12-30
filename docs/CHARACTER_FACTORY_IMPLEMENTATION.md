# DATA-DRIVEN ANIME CHARACTER FACTORY — IMPLEMENTATION REPORT (PHASE 4)

## 1. File tạo mới & chỉnh sửa

### Tạo mới
1. [anime/characters/character_factory.js](file:///d:/meo-cam-anime/anime/characters/character_factory.js) — `CharacterRegistry`, `validateCharacterProfile`, `compileProfileToVAI`, `HAIR_STYLES` (12 kiểu), `EXPRESSION_MAP` (14+ biểu cảm chuẩn), `evaluateLipSync` (Level 1 + Level 2 Viseme), `computeCharacterAnchors`, đăng ký generator `procedural_humanoid_anime_v1`.
2. Hồ sơ JSON dàn nhân vật Series Khu Phố Bo (`anime/series/khu_pho_bo/cast/`):
   - [bo_sinh_vien.json](file:///d:/meo-cam-anime/anime/series/khu_pho_bo/cast/bo_sinh_vien.json) (Bo: tóc `two_block`, 3 outfits `bo_casual` / `bo_work` / `bo_rain`)
   - [chu_xe_om.json](file:///d:/meo-cam-anime/anime/series/khu_pho_bo/cast/chu_xe_om.json) (Chú Tư: dáng `stocky`, da ngăm, ria mép, áo khoác xe ôm + mũ bảo hiểm)
   - [co_tap_hoa.json](file:///d:/meo-cam-anime/anime/series/khu_pho_bo/cast/co_tap_hoa.json) (Cô Hạnh: tóc `bob`, đeo kính, áo hoa + tạp dề)
   - [ba_hang_xom.json](file:///d:/meo-cam-anime/anime/series/khu_pho_bo/cast/ba_hang_xom.json) (Bà Tám: dáng nhỏ `1.54m`, tóc bạc `bun`, áo bà ba truyền thống)
   - [cast_loader.js](file:///d:/meo-cam-anime/anime/series/khu_pho_bo/cast/cast_loader.js)

### Chỉnh sửa (tương thích ngược 100%)
1. [anime/nguoi3d.js](file:///d:/meo-cam-anime/anime/nguoi3d.js) — Thêm 4 kiểu tóc SDF hình học mới (`KT = 8`: two-block/student, `KT = 9`: bob, `KT = 10`: ponytail, `KT = 11`: curly).
2. [anime/mat.js](file:///d:/meo-cam-anime/anime/mat.js) — Hỗ trợ `eyeColor`, `eyeHighlight` từ JSON profile và Level 2 Viseme (`MBP`, `A`, `E`, `I`, `O`, `U`, `FV`).
3. [anime/compiler/timeline_compiler.js](file:///d:/meo-cam-anime/anime/compiler/timeline_compiler.js) — `resolveVaiId()` ưu tiên biên dịch nhân vật qua `CharacterFactory.registry.buildCharacter(character_id, outfit_id)`.
4. [anime/phim.html](file:///d:/meo-cam-anime/anime/phim.html) — Nạp `character_factory.js` và `cast_loader.js`.

---

## 2. Kết quả kiểm thử & Screenshot WebGL2 thực tế

- `node anime/kiem_thu_character.mjs` ([kiem_thu_character.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_character.mjs)): **PASS 17/17** (Profile validation, Duplicate ID, Character registration, Character retrieval, Hair styles 0–11, Face configuration, Expression mapping & Viseme `A/E/I/O/U/MBP/FV/OPEN/CLOSE`, Body proportions, 17-joint Skeleton, 2-bone IK, Outfit switching, Identity consistency, Anchor computation, Determinism, Episode JSON integration, StageEngine integration, Legacy character compatibility).
- Toàn bộ baseline giữ nguyên **100% PASS**: `kiem_thu.mjs` (**31/31**), `kiem_thu_v2.mjs` (**32/32**), `kiem_thu_stage.mjs` (**20/20**), `kiem_thu_asset.mjs` (**24/24**).
- Ảnh chụp WebGL2 thực tế (`docs/screenshots/p4_character_animal/` & `docs/screenshots/p4a_character_factory/`):
  - Bo 3 góc nhìn: [01_bo_front.png](file:///d:/meo-cam-anime/docs/screenshots/p4_character_animal/01_bo_front.png), [02_bo_side.png](file:///d:/meo-cam-anime/docs/screenshots/p4_character_animal/02_bo_side.png), [03_bo_back.png](file:///d:/meo-cam-anime/docs/screenshots/p4_character_animal/03_bo_back.png)
  - Bo 4 biểu cảm (`happy`/`surprised`/`angry`/`sad`): [04_bo_expressions.png](file:///d:/meo-cam-anime/docs/screenshots/p4_character_animal/04_bo_expressions.png)
  - Bo đổi outfit giữ nguyên danh tính: [05_bo_outfit_casual.png](file:///d:/meo-cam-anime/docs/screenshots/p4_character_animal/05_bo_outfit_casual.png) vs [06_bo_outfit_work.png](file:///d:/meo-cam-anime/docs/screenshots/p4_character_animal/06_bo_outfit_work.png)
  - Chú Tư: [07_chu_tu.png](file:///d:/meo-cam-anime/docs/screenshots/p4_character_animal/07_chu_tu.png)
  - Cô Hạnh Tạp Hóa (Front/Side/Back/Surprised): [co_tap_hoa_turnaround.png](file:///d:/meo-cam-anime/docs/screenshots/p4a_character_factory/co_tap_hoa_turnaround.png)
  - Bà Tám Hàng Xóm (Front/Side/Back/Angry): [ba_hang_xom_turnaround.png](file:///d:/meo-cam-anime/docs/screenshots/p4a_character_factory/ba_hang_xom_turnaround.png)
  - 4 kiểu tóc SDF mới (KT 8 Two-Block, KT 9 Bob, KT 10 Ponytail, KT 11 Curly): [all_4_hairstyles_new.png](file:///d:/meo-cam-anime/docs/screenshots/p4a_character_factory/all_4_hairstyles_new.png)
  - Cả 4 nhân vật trong StageEngine Quán Bo (21 static+dynamic objects, 14 draw calls, 3 framebuffers, pixel-level occlusion): [cast_4_in_stage_quan_bo.png](file:///d:/meo-cam-anime/docs/screenshots/p4a_character_factory/cast_4_in_stage_quan_bo.png)

---

## 3. Benchmark & Giới hạn

- **Thời gian tạo 3 biến thể nhân vật (`bo_work`, `bo_casual`, `chu_xe_om`):** `9.1 ms` (4 cache hits, 3 misses).
- **Thời gian render nhân vật SDF sau warm-up (SwiftShader 1080×1920):** `0.9 ms – 25.5 ms` mỗi góc máy (riêng frame đầu có `veMu` compile shader `VeVat` một lần duy nhất ~38s trên SwiftShader).
- **Giới hạn:** Tỷ lệ cơ thể JSON hiện ánh xạ qua `sc` tổng thể và `bung` (chưa tách rời tỷ lệ dài tay/chân từng đoạn độc lập trong shader `Nguoi3D` để giữ nguyên 100% tương thích 2-bone IK hiện tại).
