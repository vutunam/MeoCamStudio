# ANIMAL ENGINE DESIGN — PHASE 4B (MEOCAM STUDIO)

## 1. Mục tiêu & Kiến trúc bắt buộc
- Xây dựng **Procedural Animal Engine** (`window.AnimalFactory`) hoàn toàn bằng **Vanilla JavaScript + Custom WebGL2 (`Luoi` + `Phong` + `VeVat`)**, không dùng Three.js, Blender, GLTF, không tạo canvas/renderer thứ hai.
- Động vật là **actor độc lập** trong cùng hệ tọa độ thế giới 2.5D (`+X` phải, `+Y` lên, `+Z` sâu) với `StageEngine`, `StageCache`, `CharacterFactory` và `Episode JSON V2`.
- Sử dụng **Rigid-Part Skeletal Transforms** kết hợp `VeVat.ve(cam, vertices, f, rot, { nguoi: S.P.tN, phong: S.P.tN })` trong cùng WebGL2 context `KN.N.g` để có **pixel-level occlusion với môi trường `Phong`**.

## 2. Cấu trúc Module (`anime/animals/`)
| File | Chức năng |
|---|---|
| `anime/animals/quadruped_rig.js` | Bộ xương 21 khớp (`QUADRUPED_BONES`), 15 hành vi Chó, 13 hành vi Mèo, ground contact theo `groundY`, animation blending (`blendQuadrupedPoses`). |
| `anime/animals/avian_rig.js` | Bộ xương 12 khớp (`AVIAN_BONES`) độc lập, 7 hành vi Gà, 9 hành vi Chim, ground contact theo `groundY`, animation blending (`blendAvianPoses`). |
| `anime/animals/animal_factory.js` | `AnimalRegistry`, 4 generators (`procedural_dog_v1`, `procedural_cat_v1`, `procedural_chicken_v1`, `procedural_bird_v1`), Profile Registry, Pose/Geometry Cache, 10/8 Interaction Anchors, Navigation (`timDuongDi`), WebGL2 Render Adapter (`VeVat`). |
| `anime/animals/profiles/dog_street.json` | Profile mẫu Chó Mực (`cho_muc`). |
| `anime/animals/profiles/cat_domestic.json` | Profile mẫu Mèo Phố (`meo_tam_the`). |
| `anime/animals/profiles/chicken_domestic.json` | Profile mẫu Gà Ta (`ga_ta`). |
| `anime/animals/profiles/bird_sparrow.json` | Profile mẫu Chim Sẻ (`chim_se`). |

## 3. Skeleton & Behaviors
### 3.1. Quadruped Rig (21 khớp — Chó & Mèo)
`root`, `pelvis`, `spine`, `chest`, `neck`, `head`, `jaw`, `tail_0`, `tail_1`, `fl_upper`, `fl_lower`, `fl_paw`, `fr_upper`, `fr_lower`, `fr_paw`, `rl_upper`, `rl_lower`, `rl_paw`, `rr_upper`, `rr_lower`, `rr_paw`.
- **Chó (`DOG_BEHAVIORS`, 15):** `idle`, `walk` (4-beat), `trot` (chéo đồng pha), `run` (gallop), `stop`, `sit`, `stand`, `lie_down`, `sniff`, `look_around`, `react`, `tail_wag`, `bark`, `jump`, `stretch`.
- **Mèo (`CAT_BEHAVIORS`, 13):** `idle`, `walk`, `run`, `stop`, `sit`, `lie_down`, `jump`, `groom`, `crouch`, `arch_back`, `look_around`, `tail_movement`, `react`.

### 3.2. Avian Rig (12 khớp — Gà & Chim)
`root`, `body`, `neck`, `head`, `beak`, `wing_l`, `wing_r`, `tail`, `leg_l`, `foot_l`, `leg_r`, `foot_r`.
- **Gà (`CHICKEN_BEHAVIORS`, 7):** `idle`, `walk`, `run`, `peck`, `flap_wings`, `look_around`, `react`.
- **Chim (`BIRD_BEHAVIORS`, 9):** `perch`, `hop`, `flap_wings`, `takeoff`, `fly`, `turn`, `land`, `turn_head`, `idle`.

## 4. Public API (`window.AnimalFactory`)
- `validateAnimalProfile(profile)` — kiểm tra schema, generator tồn tại, phạm vi scale/appearance.
- `registerAnimalProfile(profile)` — đăng ký profile mới, ném `DUPLICATE_ANIMAL_ID` nếu trùng.
- `getAnimal(animalId)` — tra cứu profile đã đăng ký.
- `buildAnimal(animalId, opts)` — dựng pose + mesh + bounds + anchors cho động vật.
- `evaluateAnimalPose(animalId, absoluteTime, behavior, params)` — đánh giá pose deterministic theo `absoluteTime`, hỗ trợ `groundY` và `blend: { fromBehavior, progress }`.
- `computeAnimalAnchors(animal, transform, pose)` — chuyển toàn bộ anchor local → world space.
- `listAnimals()` — liệt kê danh sách `animal_id` đã đăng ký.

## 5. Interaction Anchors chuẩn
- **Dog / Cat (10 chuẩn + 2 legacy alias):** `nose`, `mouth`, `head`, `back`, `tail`, `front_left_paw`, `front_right_paw`, `rear_left_paw`, `rear_right_paw`, `ground_contact` (giữ `front_paws`, `rear_paws`).
- **Chicken / Bird (8 chuẩn + 2 legacy alias):** `beak`, `head`, `left_wing`, `right_wing`, `tail`, `left_foot`, `right_foot`, `ground_contact` (giữ `wings`, `feet`).

## 6. Determinism, Caching & Ground Contact
- **Chunk-safe Determinism:** Mọi pose và navigation đều là hàm thuần của `absoluteTime` (không dùng state frame trước).
- **Pose/Geometry Cache:** Key lượng tử 1/60s (`gid|behavior|qT|groundY|gaze|blend|appearance`), giới hạn LRU 256 entries, đo `cacheHits`/`cacheMisses`.
- **Ground Contact:** Nhận `opts.groundY` thực tế (mặc định `0`), kẹp mọi `paw.y >= groundY` và `foot.y >= groundY`.
