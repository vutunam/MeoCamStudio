# ANIMAL ENGINE IMPLEMENTATION REPORT — PHASE 4B (MEOCAM STUDIO)

## 1. Tóm tắt triển khai
P4B đã hoàn thiện **Procedural Animal Engine** (`window.AnimalFactory v4.2.0`), tích hợp đầy đủ với `Episode JSON V2`, `StageEngine`, `VeVat` WebGL2 và kiểm chứng bằng **204/204 unit/integration tests PASS** cùng **12 WebGL2 screenshots thực tế** tại `docs/screenshots/p4b_animal/`.

## 2. Danh sách file mới & file sửa
### File tạo mới
- [anime/animals/profiles/dog_street.json](file:///d:/meo-cam-anime/anime/animals/profiles/dog_street.json)
- [anime/animals/profiles/cat_domestic.json](file:///d:/meo-cam-anime/anime/animals/profiles/cat_domestic.json)
- [anime/animals/profiles/chicken_domestic.json](file:///d:/meo-cam-anime/anime/animals/profiles/chicken_domestic.json)
- [anime/animals/profiles/bird_sparrow.json](file:///d:/meo-cam-anime/anime/animals/profiles/bird_sparrow.json)
- [episodes/khu_pho_bo/vertical_slice_animal_cho_muc.json](file:///d:/meo-cam-anime/episodes/khu_pho_bo/vertical_slice_animal_cho_muc.json)
- [anime/kiem_thu_animal.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_animal.mjs)
- [anime/kiem_thu_animal_visual.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_animal_visual.mjs)
- [docs/screenshots/p4b_animal/benchmark.json](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/benchmark.json) (cùng 12 PNG screenshots)

### File cập nhật
- [anime/animals/quadruped_rig.js](file:///d:/meo-cam-anime/anime/animals/quadruped_rig.js): bổ sung `stop`, `jump`, `stretch` (Chó), `stop`, `crouch`, `arch_back` (Mèo), `groundY`, tùy chỉnh hình thái JSON, `blendQuadrupedPoses()`.
- [anime/animals/avian_rig.js](file:///d:/meo-cam-anime/anime/animals/avian_rig.js): bổ sung `turn` (Chim), `groundY`, `blendAvianPoses()`.
- [anime/animals/animal_factory.js](file:///d:/meo-cam-anime/anime/animals/animal_factory.js): bổ sung Profile Registry & Public API P4B, tách đủ 10/8 anchors, bật Pose/Geometry Cache LRU, hỗ trợ appearance JSON đầy đủ.
- [anime/compiler/validator.js](file:///d:/meo-cam-anime/anime/compiler/validator.js): bổ sung `'tail_wag'` vào `ENUMS.action_type` (tương thích ngược 100%).

## 3. Kết quả kiểm thử tự động (7/7 suites — 204/204 PASS)
| Suite | Lệnh chạy | Kết quả |
|---|---|---|
| P4B Animal Engine | `node anime/kiem_thu_animal.mjs` | **38/38 PASS** |
| Legacy Baseline | `node anime/kiem_thu.mjs` | **31/31 PASS** |
| P1 Episode JSON V2 | `node anime/kiem_thu_v2.mjs` | **32/32 PASS** |
| P2 2.5D Stage Engine | `node anime/kiem_thu_stage.mjs` | **20/20 PASS** |
| P3 Procedural Asset Factory | `node anime/kiem_thu_asset.mjs` | **24/24 PASS** |
| P4A Character Factory | `node anime/kiem_thu_character.mjs` | **17/17 PASS** |
| P4 Combined Character & Animal | `node anime/kiem_thu_character_animal.mjs` | **42/42 PASS** |

## 4. Kết quả Render WebGL2 (12 Screenshots) & Determinism
- **Môi trường:** Headless Chrome WebGL2 SwiftShader, độ phân giải **1080×1920**.
- **Determinism:** Render lặp `01_cho_muc_front.png` tại cùng `absTime = 0.0` cho **PNG byte-identical (`identicalDataUrl: true`, `repeatCacheHit: true`)**.

| # | Screenshot | Vertices | Triangles | Pose (ms) | Mesh (ms) | Render (ms) |
|---|---|---:|---:|---:|---:|---:|
| 1 | [01_cho_muc_front.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/01_cho_muc_front.png) | 29,928 | 9,976 | 1.3 | 71.1 | 91.1 (cold) |
| 2 | [02_cho_muc_side.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/02_cho_muc_side.png) | 29,928 | 9,976 | 0.0 (hit) | 0.0 (hit) | 4.8 |
| 3 | [03_cho_muc_back.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/03_cho_muc_back.png) | 29,928 | 9,976 | 0.0 (hit) | 0.0 (hit) | 3.1 |
| 4 | [04_cho_muc_idle.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/04_cho_muc_idle.png) | 29,928 | 9,976 | 0.1 | 46.7 | 4.8 |
| 5 | [05_cho_muc_walk.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/05_cho_muc_walk.png) | 29,928 | 9,976 | 0.4 | 48.7 | 4.4 |
| 6 | [06_cho_muc_run.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/06_cho_muc_run.png) | 29,928 | 9,976 | 0.1 | 48.4 | 3.7 |
| 7 | [07_cho_muc_sniff.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/07_cho_muc_sniff.png) | 29,928 | 9,976 | 0.1 | 60.4 | 6.0 |
| 8 | [08_cho_muc_tail_wag.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/08_cho_muc_tail_wag.png) | 29,928 | 9,976 | 0.2 | 41.2 | 3.7 |
| 9 | [09_meo.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/09_meo.png) | 25,440 | 8,480 | 0.1 | 28.6 | 2.0 |
| 10 | [10_ga.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/10_ga.png) | 13,764 | 4,588 | 0.8 | 17.7 | 2.3 |
| 11 | [11_chim.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/11_chim.png) | 6,960 | 2,320 | 0.2 | 12.4 | 0.8 |
| 12 | [12_cho_muc_bo_quan_bo.png](file:///d:/meo-cam-anime/docs/screenshots/p4b_animal/12_cho_muc_bo_quan_bo.png) | Full Stage | Full Stage | — | — | 209.9 |

## 5. Benchmark Cold-start vs Warm-up
- **Cold-start solo animal (shader/first pass):** `91.1 ms` (`poseMs: 1.3 ms`, `meshMs: 71.1 ms`).
- **Warm-up solo animal (cache hit):** `evalMs: 0.2–0.3 ms`, `renderMs: 0.8–6.0 ms` (không tái dựng mesh).
- **Warm-up 10-frame animated walk (cache miss từng frame mới + VBO upload):** trung bình `549.05 ms` trên SwiftShader CPU (dao động `52.7–883 ms` do GC/SwiftShader software rasterizer).
- **Full Vertical Slice scene (Bo + Chú Tư + Chó Mực + Quán Bo P3):** `209.9 ms/frame`.
- **Draw calls / VBO uploads:** `1 draw call` + `1 VBO upload` cho mỗi animal qua `VeVat.ve()`.
- **Cache memory estimate:** `~3.9 MB` cho 20 pose entries (giới hạn LRU 256 entries).

## 6. Hạn chế trung thực & Hướng xử lý tiếp theo
1. **Animal-vs-Character occlusion:** Hiện dùng **World Z depth sorting** giữa `Nguoi3D` SDF và `VeVat` (chưa có shared pixel depth buffer giữa 2 actor động). Animal-vs-Environment (`Phong` `S.P.tN`) đã đạt pixel-level occlusion.
2. **Vertex count trên CPU:** `Luoi.mem` tạo ~29,928 vertices cho Chó Mực (~48 ms mesh build khi đổi pose). Ở P7 sẽ giảm subdivision + áp dụng LOD theo khoảng cách camera và GPU bone transform để cắt thời gian dựng mesh xuống < 5 ms.
3. **Khớp cổ Mèo/Chim ở góc ngang:** Quan sát trực quan ảnh `09_meo.png` và `11_chim.png` cho thấy khoảng nối `neck → head` còn khe nhỏ ở góc nghiêng; sẽ nối kín bằng cầu cổ ở đợt Art Polish P7.
4. **Chưa có AI hành vi phức tạp & tương tác vật lý tự động:** P4B chỉ cung cấp rig, pose evaluation, blending, navigation và anchors; phối hợp hành động đa thực thể sẽ triển khai ở **P5**.
