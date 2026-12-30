# PROCEDURAL ANIME ENGINE — ROADMAP DÀI HẠN (P1 → P8)

Kiến trúc nền tảng: **Vanilla JavaScript + WebGL2 + Custom SDF Character Renderer + Custom Procedural Mesh Renderer + Canvas 2D + Python/Playwright/FFmpeg + GitHub Actions (CPU Mesa/Lavapipe)**. Không sử dụng Three.js.

---

## P1 — Episode JSON V2, Strict Validator & Canonical Episode IR (`HOÀN THÀNH`)
- [x] Official JSON Schema V2 ([episode.schema.v2.json](file:///d:/meo-cam-anime/anime/schemas/episode.schema.v2.json)).
- [x] Strict JSON Validator với đường dẫn lỗi chi tiết, phát hiện xung đột hành động và cảnh báo generator chưa triển khai.
- [x] Episode Compiler độc lập với Markdown/`docKB()`, xuất Canonical Episode IR `v2.0.0` thuần dữ liệu.
- [x] Timeline Compiler tích hợp trực tiếp vào Director (`TL_`) hiện tại, phân biệt 4 loại thoại (`narration`, `direct_dialogue`, `internal_monologue`, `offscreen_dialogue`).
- [x] Tương thích ngược 100% với Markdown cũ và Legacy JSON wrapper.
- [x] Pilot fixture *"Ông chú gọi Bo"* (`ep_001_ong_chu_goi_bo.json`) + 32/32 V2 tests & 31/31 legacy tests PASS.

---

## P2 — 2.5D Anime Cinematic Stage Engine (`HOÀN THÀNH`)
- [x] Hệ tọa độ thế giới `X/Y/Z` thống nhất (`Local → Parent → World → Camera → Screen`) trong `anime/stage/`.
- [x] Phân tầng `background`, `interaction_stage`, `foreground` kèm tọa độ Z & AABB bounds thực.
- [x] Pixel-level depth occlusion giữa `Phong` (WebGL2 `S.P.tN`) và `Nguoi3D` SDF (`FS1` + `FS2`), sửa bóng đất 2D không đè vật che.
- [x] Stage Cache theo `scene_id + revision + signature` (20.6 ms build, 32.8–45.1 ms/frame sau warm-up).
- [x] Vertical Slice Quán Bo (`vertical_slice_quan_bo.json`) xác minh thực tế bằng screenshot WebGL2 (Test A/B/C/D/E/F byte-identical) + 20/20 Stage tests, 32/32 V2 tests, 31/31 Legacy tests PASS.

---

## P3 — Procedural Asset Factory (`HOÀN THÀNH`)
- [x] `ProceduralAssetRegistry` (`anime/procedural/`) với 27 generators chi tiết (Architecture, Street + dây điện catenary, Vegetation, Furniture, Food 4 trạng thái bánh mì, Drink, Household, Vehicles).
- [x] `MaterialLibrary` (31 vật liệu anime palette + cel-shading + material cache) & `InteractionAnchors` (local → world).
- [x] Tích hợp vào `validator.js` và `stage_builder.js` + `StageCache` (gộp toàn bộ static mesh về 2 draw calls).
- [x] Vertical Slice Quán Bo P3 (`vertical_slice_quan_bo_p3.json`) + Catalog (`khu_pho_bo.json`) + 4 screenshot WebGL2 thực tế + 24/24 Asset tests, 20/20 Stage tests, 32/32 V2 tests, 31/31 Legacy tests (107/107 PASS).

---

## P4 — Character Factory (P4A) & Procedural Animal Engine (P4B) (`HOÀN THÀNH`)
- [x] **P4A CharacterFactory** (`anime/characters/`): JSON Character Profiles (`bo_sinh_vien.json`, `chu_xe_om.json`, `co_tap_hoa.json`, `ba_hang_xom.json`), Outfit Switching giữ nguyên danh tính, 12 kiểu tóc SDF (`KT 0–11`), 14+ biểu cảm & 9 viseme lip-sync, giữ nguyên skeleton 17 khớp & 2-bone IK (`kiem_thu_character.mjs`: 17/17 PASS).
- [x] **P4B AnimalFactory** (`anime/animals/`): Quadruped Rig 21 khớp (Chó 15 hành vi, Mèo 13 hành vi), Avian Rig 12 khớp (Gà 7 hành vi, Chim 9 hành vi), animation blending mượt, `groundY` ground contact, 4 JSON profiles (`anime/animals/profiles/`), 10/8 Interaction Anchors, Pose/Geometry Cache LRU, Vertical Slice `vertical_slice_animal_cho_muc.json` (4 shots), 12 screenshot WebGL2 byte-identical (`kiem_thu_animal.mjs`: 38/38 PASS).
- [x] Tổng kết kiểm thử P1–P4B: **204/204 tests PASS** (38 P4B + 42 P4 + 17 P4A + 24 P3 + 20 P2 + 32 P1 + 31 Legacy).

---

## P5 — Action Sequence & Physical Interaction Engine (`HOÀN THÀNH`)
- [x] `ActionEngine` (`anime/actions/`): Action Registry (60+ semantic templates), Action Compiler & Absolute-time Scheduler (`depends_on`, `interrupts`, `HAND_CONFLICT` / `CHANNEL_CONFLICT`, hỗ trợ 2 tay song song).
- [x] Deterministic Absolute-time Evaluator (`0.24 ms/frame`), 2-bone IK Interaction Solver (`kiemTraTamVoi` + `UNREACHABLE_TARGET` clamp), Single-owner Prop State Machine (`taoQuanLyVat`), Multi-actor Handover Sync & Scene Continuity.
- [x] Tích hợp Animal Interaction (navigation, `sniff_target`, `look_at`, `tail_wag`) và `ActionEngine.renderDynamicProps()` trong `StageEngine.renderStageFrame()` (`S.P.tN` occlusion).
- [x] Vertical Slice `vertical_slice_p5_ban_hang.json` (2 scenes, 9 mốc screenshot + video MP4 22s `p5_ban_hang_preview.mp4` byte-identical).
- [x] **P5.1 Visual Stabilization:** Tách sạch Geometry Parameters vs Runtime State (`extractGeometryParams`, `fill_level → fill_ratio`, `prop_variant → state`), bổ sung `procedural_banknote_v1`, loại bỏ hoàn toàn silent fallback box (`0` fallback trên 11 screenshots + 96 frames video liên tục `12 FPS × 8s` `p5_ban_hang_continuous_preview.mp4`), đo `measureIKContactError` thực tế.
- [x] **P5.2 Adaptive Micro-Locomotion & IK Contact Resolution:** [micro_locomotion_solver.js](file:///d:/meo-cam-anime/anime/actions/micro_locomotion_solver.js) tự động bước tối thiểu tránh vật cản AABB, 5 pha bước chân deterministic (`footGroundError: 0`), giải lại IK đưa cả 3 action (`bo_place_board`, `bo_pick_pitcher`, `bo_serve_chu`) về `CONTACT_OK` (`≤ 0.01 cm`), 6 screenshots + video liên tục 120 frames (`12 FPS × 10s`) `p5_2_micro_locomotion_preview.mp4`.
- [x] **P5.3 Angular Interpolation Polish:** Triển khai `normalizeAngle()`, `wrapAngleDiff()`, `lerpAngleShortest()` theo cung ngắn nhất qua biên `-π / +π` trong `evaluateMicroStepPose()`, loại bỏ hiện tượng xoay lưng vòng qua sau, giữ nguyên `stepDistance` & `CONTACT_OK`, 4 screenshots + video liên tục 96 frames (`12 FPS × 8s`) `p5_3_animation_polish_preview.mp4` + **291/291 tests PASS** (11 suites).

---

## P6 — Autonomous Camera Director (`HOÀN THÀNH`)
- [x] `CameraDirector` (`anime/camera/`): `ShotRegistry` (14 loại shot có framing/lens/chuyển động riêng, ưu tiên `focal_length > fov > default`), `CameraFraming` (9:16 Safe-Area Validator tự hiệu chỉnh tránh crop mặt/tay), `CameraContinuity` (180-degree rule, screen direction, obstacle guard, missing-target fallback), `CameraTransition` (4 curves + shortest-arc rotation + zero roll).
- [x] `Autonomous Decision Engine` đọc trực tiếp `ActionEngine` + `Dialogue` + `offscreen_dialogue` + `Animal` với priority, `minShotDuration` & hysteresis; đánh giá deterministic chỉ **0.102 ms/frame**.
- [x] Vertical Slice `vertical_slice_p6_camera.json` (10 shots đa dạng, 8 screenshots đại diện + video liên tục 120 frames `12 FPS × 10s` `p6_autonomous_camera_preview.mp4`, 0 safe-area/continuity violations) + **319/319 tests PASS** (12 suites).
- [x] **P6.1 Full 3D Camera Projection Stabilization:** Nâng cấp phép chiếu Full 3D Camera (`yaw`, `pitch`, `CM` 3×3 trực chuẩn, `viewMatrix`, `projMatrix`, `viewProjMatrix`, `computeLookAtAngles`, zero roll, zero NaN/Infinity) đồng bộ trên `StageEngine`, `Phong` (`PV`), `Nguoi3D` (`FS1`), `VeVat`, `canh.js` (`bongDat`), `kho.js` (`nenTroi` + Euclidean actor sort) và `CameraDirector` (OTS trái/phải 3D thực tế, 3D Pan/Tilt/Follow); 10 screenshots (`01_front_view`..`10_tracking`) + video 120 frames `p61_full_3d_camera_preview.mp4` + 5-metric benchmark ([P61_FULL_3D_CAMERA_PROJECTION_REPORT.md](file:///d:/meo-cam-anime/docs/P61_FULL_3D_CAMERA_PROJECTION_REPORT.md)) + **345/345 tests PASS** (13 suites).

---

## P7 — CPU Renderer Optimization & Shared Multi-Actor Depth Compositing (`HOÀN THÀNH`)
- [x] **P7.1 Shared Multi-Actor Depth Buffer:** Ping-pong `R16F` depth texture (`tDepthA`/`tDepthB`, quy ước Euclidean Ray Distance `distance(CAM, P)`, hợp nhất `min(d_old, d_new)`), đồng bộ `SD=1` trên `Nguoi3D`, `Phong/PE`, `VeVat`, `veCanh`, `veMu`, Dynamic Props & Animals; sửa triệt để lỗi OTS prop occlusion và đạt 99.34% order-independence trên 3 nhân vật + mũ + 5 props.
- [x] **P7.2–P7.5 CPU/WebGL2 Optimization:** Early depth discard trước raymarch, deterministic distance LOD (close-up giữ LOD 0), giảm `gl.finish()` (`6.8 → 0`) và `getUniformLocation()` (`298 → 0`), bỏ CPU `generateMipmap` trên `tF`/`tS`, scratch buffer + `bufferSubData` + Frustum Culling (`2.0` culled/frame), cache nền tĩnh `veCanh()` có camera/scene invalidation; giảm P95 `540×960` **-39.7%** (`7,448.5 → 4,493.0 ms`).
- [x] Fixture `vertical_slice_p7_depth.json` + 12 screenshots + video 240 frames (`540×960`, `12 FPS`, `20s`) + [P7_RENDERER_BASELINE_REPORT.md](file:///d:/meo-cam-anime/docs/P7_RENDERER_BASELINE_REPORT.md) + [P7_RENDERER_OPTIMIZATION_REPORT.md](file:///d:/meo-cam-anime/docs/P7_RENDERER_OPTIMIZATION_REPORT.md) + 30/30 P7 tests PASS.

---

## P8 — GitHub Actions Production Pipeline (`HOÀN THÀNH`)
- [x] Preflight CI Gate [kiem_tra_v2_ci.mjs](file:///d:/meo-cam-anime/anime/kiem_tra_v2_ci.mjs) kiểm tra Strict Episode JSON V2, generator compatibility (Characters/Animals/Props/Environments), ActionEngine & CameraDirector fail-early (~0.3s, không cần Chromium), tương thích ngược 100% Legacy.
- [x] Nâng cấp [lam_phim.py](file:///d:/meo-cam-anime/anime/lam_phim.py) (`--disable-dev-shm-usage`, `GALLIUM_DRIVER=llvmpipe`, nối preflight V2) và [.github/workflows/anime.yml](file:///d:/meo-cam-anime/.github/workflows/anime.yml) (`episode_file` input, Node 20 preflight gate, Playwright cache trên worker `hinh`, giới hạn RAM `NODE_OPTIONS`).
- [x] [P8_GITHUB_ACTIONS_PIPELINE_REPORT.md](file:///d:/meo-cam-anime/docs/P8_GITHUB_ACTIONS_PIPELINE_REPORT.md) + **383/383 tests PASS** (15/15 suites).
