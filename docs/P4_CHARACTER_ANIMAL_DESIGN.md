# PHASE 4 — AUDIT & DESIGN: CHARACTER FACTORY & PROCEDURAL ANIMAL ENGINE

## 1. Kết quả Audit hệ thống hiện tại

1. **`VAI` (`anime/vai.js`):** Định nghĩa nhân vật dạng dictionary (`toc` 0..7, `da`, `ao`, `quan`, `giay`, `toc_`, `co`, `tap`, `tapde`, `taydai`, `vay`, `bung`, `rau`, `non`, `sc`, `aoK`, `mat`, `mu`).
2. **`ghepVai()` (`anime/ghep_vai.js`):** Parse chuỗi mô tả tiếng Việt tự do thành entry `VAI[tu_hash]`; chưa có cấu trúc JSON Profile chuẩn, chưa có Outfit Switching giữ nguyên danh tính.
3. **Hair SDF (`anime/nguoi3d.js`):** Đang có 8 kiểu (`KT = 0..7`). Cần mở rộng thêm 4 kiểu tóc procedural mới trong `FS1` (`KT = 8`: two-block/student, `KT = 9`: bob, `KT = 10`: ponytail, `KT = 11`: curly/wavy) để đạt 12 kiểu tóc hình học thực sự khác nhau.
4. **Face & Expressions (`anime/mat.js`):** Đã có 16 biểu cảm nội bộ (`n`, `ngac`, `cuoi`, `het`, `vui`, `gian`, `tuc`, `gian_hon`, `ghet`, `ngai`, `buon_non`, `chong_mat`, `can_loi`, `lanh`, `vua`, `buon`), vẽ trên canvas 1024×1024 dán lên SDF đầu. Cần thêm tham số màu mống mắt (`eyeColor`), dáng mắt (`eyeShape`), adapter 14+ tên biểu cảm chuẩn tiếng Anh (`neutral`, `happy`, `smile`, `laugh`, `surprised`, `shocked`, `confused`, `thinking`, `angry`, `sad`, `scared`, `embarrassed`, `tired`, `speaking`), và viseme lip-sync (`A/E/I/O/U/MBP/FV`).
5. **Skeleton 17 khớp & 2-bone IK (`anime/nguoi3d.js`):** Giữ nguyên toàn bộ `dang(p)` và `kiemTraTamVoi()`, ánh xạ tỷ lệ cơ thể JSON (`height`, `body_shape`, `belly`, `shoulder`) an toàn qua `sc` và `bung` để không lệch khớp IK.
6. **Renderer & Occlusion (`phong.js`, `cam_tay.js`, `kho.js`, `stage/`):** Dùng chung 1 WebGL2 context `KN.N.g`. `VeVat.ve()` hỗ trợ render mesh động có test depth môi trường `phong: S.P.tN` (`OC = 1`). Do đó, động vật 3D có thể dùng **Rigid-Part Skeletal Transforms** đẩy qua `VeVat.ve(..., { phong: S.P.tN })` để đạt **pixel-level occlusion với môi trường** mà không cần tạo renderer/canvas mới.

---

## 2. Kiến trúc Character Factory (`anime/characters/`, `window.CharacterFactory`)

- `character_factory.js`:
  - `CharacterRegistry`: đăng ký JSON Profile, cấm trùng `character_id`, validate đầy đủ các khối `identity`, `body`, `face`, `hair`, `outfits`, `animation_profile`, `voice`.
  - `HAIR_STYLES`: ánh xạ 12 kiểu tóc (`short`, `student`, `two_block`, `side_part`, `messy`, `long`, `ponytail`, `bob`, `curly`, `bun`, `balding`, `under_hat`) sang `KT = 0..11`.
  - `EXPRESSION_MAP`: ánh xạ 14+ biểu cảm chuẩn sang `matNguoi()` + cấu hình tham số mặt nhất quán theo identity.
  - `compileCharacterToVAI(characterId, outfitId)`: biên dịch JSON Profile + Outfit sang entry `VAI` tương thích trực tiếp `Nguoi3D`, `veMu`, `matVai`, `aoCua`, `dien_`, `tuThe`, giữ nguyên identity khi đổi outfit.
  - `computeCharacterAnchors(character, worldTransform)`: xuất `hand_left`, `hand_right`, `head`, `face`, `feet`, `body_center` trong local & world space.
- `anime/series/khu_pho_bo/cast/`: 4 JSON profile độc lập (`bo_sinh_vien.json`, `chu_xe_om.json`, `co_tap_hoa.json`, `ba_hang_xom.json`) + `cast_bundle.js` nạp vào `CharacterFactory` cho trình duyệt/VM.

---

## 3. Kiến trúc Procedural Animal Engine (`anime/animals/`, `window.AnimalFactory`)

- `quadruped_rig.js`:
  - Bộ xương 21 khớp cho động vật 4 chân (Chó & Mèo), đánh giá hoàn toàn deterministic theo `absoluteTime`: `evaluateQuadrupedPose(species, behavior, absTime, params)`.
  - Đủ gait 4 chân chuẩn (walk, trot, run), ground contact (không xuyên sàn `y >= 0`), ngồi (`sit`), nằm (`lie_down`), cúi ngửi (`sniff`), sủa (`bark`), vẫy đuôi (`tail_wag`), nhảy/liếm lông cho mèo (`jump`, `groom`).
- `avian_rig.js`:
  - Bộ xương 12 khớp cho động vật 2 chân có cánh (Gà & Chim): `evaluateAvianPose(species, behavior, absTime, params)` (walk, run, peck, flap_wings, perch, hop, takeoff, fly, land, turn_head).
- `animal_generators.js` & `animal_factory.js`:
  - `AnimalRegistry` quản lý 4 generator chính thức: `procedural_dog_v1`, `procedural_cat_v1`, `procedural_chicken_v1`, `procedural_bird_v1`.
  - Mỗi bộ phận giải phẫu (skull, muzzle, jaw, ears, neck, chest, torso, pelvis, 4 legs + paws, tail, eyes, nose; hoặc body, wings, beak, comb, feet) được dựng bằng `Luoi` procedural chi tiết (silhouette nhận diện rõ từng loài), lưu cache local theo `species + appearance`, và lắp ráp theo bone transform tại `absoluteTime`.
  - Xuất đầy đủ `bounds`, `anchors` (`nose`, `mouth`, `head`, `back`, `tail`, `front_paws`, `rear_paws`, `beak`, `wings`, `feet`, `ground_contact`), và tích hợp trực tiếp vào `StageCompositor` / `veCanh()` với `phong: S.P.tN` pixel-level occlusion.
  - Ghi nhận giới hạn: Animal-vs-Environment đạt pixel-level occlusion qua `S.P.tN`; Animal-vs-Character dùng depth sorting theo `worldZ` (giống giới hạn Character-vs-Character từ P2).
