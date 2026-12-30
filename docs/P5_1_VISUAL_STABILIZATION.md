# P5.1 — ACTION ENGINE VISUAL STABILIZATION & DYNAMIC PROP CORRECTION REPORT

## 1. Lỗi tìm được & Nguyên nhân gốc rễ
1. **Dynamic Prop Fallback thành khối hộp màu nâu:**
   - Trong [anime/actions/index.js](file:///d:/meo-cam-anime/anime/actions/index.js), `getDynamicPropVertices()` kiểm tra `if (built && built.ok && built.asset && built.asset.vertices)` trong khi `ProceduralAssetFactory.registry.buildAsset()` trả về trực tiếp `{ vertices, cacheKey, fromCache, ... }` (không có wrapper `{ ok, asset }`), làm mọi dynamic prop rơi vào nhánh fallback `L.hop(...)`.
   - Ngoài ra `getDynamicPropVertices()` truyền `fill_level` (runtime state) vào `procedural_iced_tea_glass_v1` thay vì `fill_ratio` (geometry parameter khai báo trong `paramSchema`).
   - Trong `vertical_slice_p5_ban_hang.json`, `thot_banh` ghi `procedural_cutting_board_v1` (tên đúng là `procedural_cutting_board_knife_v1`) và `to_tien_1` ghi `procedural_paper_bag_v1` (chưa đăng ký).
2. **Video kiểm chứng P5 chưa đủ mượt:** Video P5 ban đầu chỉ gồm 22 keyframes (1 fps).

## 2. File đã sửa & Giải pháp tách Geometry Parameters vs Runtime State
- [anime/procedural/generators/household_vehicles.js](file:///d:/meo-cam-anime/anime/procedural/generators/household_vehicles.js): đăng ký thêm generator chính thức `procedural_banknote_v1` (xấp tiền giấy có viền xanh + nhãn mệnh giá + `hand_grip` anchor).
- [anime/actions/index.js](file:///d:/meo-cam-anime/anime/actions/index.js) (`v5.1.0`):
  - Thêm `extractGeometryParams(obj, gen)` lọc chỉ các tham số thuộc `gen.paramSchema` / `defaultParams`; ánh xạ `prop_variant → state` (cho bánh mì `whole | sliced | stuffed | wrapped`) và `fill_level → fill_ratio` lượng tử bước `0.05` (cho cốc trà đá). Không rò runtime state (`owner`, `tiltZ`, `is_held`) vào generator.
  - Thêm `getDynamicPropAsset(obj, opts)` gọi đúng `PAF.registry.buildAsset()`, cache theo `(generator_id, version, geomParams)` độc lập với runtime transform; **bỏ hoàn toàn silent fallback box** (ném `UNKNOWN_DYNAMIC_PROP_GENERATOR` / `DYNAMIC_PROP_BUILD_FAILED` nếu lỗi, chỉ fallback khi `allow_fallback: true`).
  - `renderDynamicProps()` đo chi tiết `perPropMs`, `vboUploads`, `glFinishCalls`, `drawCalls`, `fallbackCount`.
- [anime/actions/ik_solver.js](file:///d:/meo-cam-anime/anime/actions/ik_solver.js): thêm `measureIKContactError(ikResult, objectState, anchorId, threshold)` đo sai số khoảng cách world-space giữa cổ tay đã giải IK và interaction anchor của vật thể.
- [anime/stage/stage_compositor.js](file:///d:/meo-cam-anime/anime/stage/stage_compositor.js): truyền tiếp `gl_finish_calls`, `dynamic_prop_fallback_count`, `per_prop_ms` vào `metrics`.
- [episodes/khu_pho_bo/vertical_slice_p5_ban_hang.json](file:///d:/meo-cam-anime/episodes/khu_pho_bo/vertical_slice_p5_ban_hang.json): cập nhật `thot_banh` → `procedural_cutting_board_knife_v1` và `to_tien_1` → `procedural_banknote_v1`.
- [anime/kiem_thu_action_p51.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_action_p51.mjs): bộ 15 test bổ sung P5.1.
- [anime/kiem_thu_action_p51_visual.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_action_p51_visual.mjs): render 11 screenshots P5.1 + video liên tục 96 frames (12 FPS × 8s, 540×960) + đo IK contact errors & per-prop benchmark.

## 3. Kết quả kiểm thử (9/9 suites — 264/264 PASS)
| Suite | Lệnh chạy | Kết quả |
|---|---|---|
| **P5.1 Stabilization** | `node anime/kiem_thu_action_p51.mjs` | **15/15 PASS** |
| P5 Action Engine | `node anime/kiem_thu_action.mjs` | **45/45 PASS** |
| Legacy Baseline | `node anime/kiem_thu.mjs` | **31/31 PASS** |
| P1 Episode JSON V2 | `node anime/kiem_thu_v2.mjs` | **32/32 PASS** |
| P2 2.5D Stage Engine | `node anime/kiem_thu_stage.mjs` | **20/20 PASS** |
| P3 Procedural Asset Factory | `node anime/kiem_thu_asset.mjs` | **24/24 PASS** |
| P4A Character Factory | `node anime/kiem_thu_character.mjs` | **17/17 PASS** |
| P4B Animal Engine | `node anime/kiem_thu_animal.mjs` | **38/38 PASS** |
| P4 Combined | `node anime/kiem_thu_character_animal.mjs` | **42/42 PASS** |

## 4. Visual Verification (11 Screenshots + Video Liên Tục 96 Frames)
- **Total fallback boxes trên toàn bộ 11 screenshots + 96 video frames:** **`0`** (100% mesh P3 chi tiết).
- **Video liên tục thực tế:** [p5_ban_hang_continuous_preview.mp4](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p5_ban_hang_continuous_preview.mp4)
  - Độ phân giải: **540 × 960**
  - Frame rate thực tế: **12 FPS** (`96` frames đánh giá riêng biệt qua `evaluateActionsAt()` từ `t = 11.5s → 19.5s`, thời lượng `8.0s`, dung lượng `329,152 bytes`, thời gian render tổng `1,661.21s` trên CPU SwiftShader).
- **11 Screenshots (540×960 PNG, `fallbackCount = 0`):**
  1. [01_banh_mi_nguyen.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/01_banh_mi_nguyen.png) (`t=0.20s` — `whole`)
  2. [02_banh_mi_tren_thot.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/02_banh_mi_tren_thot.png) (`t=3.20s` — `placed` trên thớt gỗ)
  3. [03_banh_mi_chuan_bi.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/03_banh_mi_chuan_bi.png) (`t=5.50s` — `stuffed` đầy đủ nhân thịt, dưa chuột, rau, ớt)
  4. [04_banh_mi_da_goi.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/04_banh_mi_da_goi.png) (`t=6.80s` — `wrapped` giấy trắng sọc đỏ)
  5. [05_bo_cam_banh.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/05_bo_cam_banh.png) (`t=12.90s` — Bo cầm bánh mì gói giấy)
  6. [06_bo_trao_banh.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/06_bo_trao_banh.png) (`t=14.30s` — Bo trao bánh cho Chú Tư)
  7. [07_chu_nhan_banh.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/07_chu_nhan_banh.png) (`t=14.60s` — Chú Tư nhận bánh đúng contact)
  8. [08_chu_cam_banh.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/08_chu_cam_banh.png) (`t=15.40s` — Chú Tư cầm bánh mì)
  9. [09_bo_cam_binh_tra.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/09_bo_cam_binh_tra.png) (`t=7.95s` — Bo 2 tay song song cầm cốc thủy tinh + bình trà xanh)
  10. [10_tra_trong_coc.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/10_tra_trong_coc.png) (`t=10.60s` — Cốc trà đá đầy 92% có đá viên nổi)
  11. [11_bo_cat_tien.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51/11_bo_cat_tien.png) (`t=20.40s` — Bo cất tiền vào hộp tiền)

## 5. Đo sai số IK Contact thực tế (`measureIKContactError`)
| Mốc | Thời điểm | Actor | Đạo cụ | Sai số (m) | Reachable | Kết quả |
|---|---:|---|---|---:|---|---|
| `bo_take_bread` | 1.264s | `bo_sinh_vien` | `banh_mi_1` | `0.0600` | `true` | `CONTACT_OK` |
| `bo_place_board` | 2.868s | `bo_sinh_vien` | `banh_mi_1` | `0.0565` | `false` | `UNREACHABLE_TARGET` (clamped) |
| `bo_pick_pitcher` | 7.756s | `bo_sinh_vien` | `binh_tra_1` | `0.0600` | `false` | `UNREACHABLE_TARGET` (clamped) |
| `bo_handover_bread` | 14.544s | `bo_sinh_vien` | `banh_mi_1` | `0.1494` | `false` | `UNREACHABLE_TARGET` (clamped) |
| `chu_receive_bread` | 14.544s | `chu_xe_om` | `banh_mi_1` | `0.0600` | `true` | `CONTACT_OK` |
| `bo_store_money` | 20.116s | `bo_sinh_vien` | `to_tien_1` | `0.0600` | `true` | `CONTACT_OK` |

*Nhận xét trung thực:* 3 mốc `UNREACHABLE_TARGET` xảy ra do Bo đứng cố định tại `z = 3.25` cách điểm đặt/bình trà/trung điểm trao hơi vượt tầm với cánh tay `0.475m` (khoảng `5.6–14.9 cm`). Hệ thống đã **không giả vờ contact** và **không kéo dài tay bất thường** mà clamp an toàn + phát diagnostic `UNREACHABLE_TARGET` kèm `suggestedStepPos`.

## 6. Performance Benchmark (540×960 WebGL2 SwiftShader)
- Dữ liệu chi tiết: [p51_benchmark.json](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p51_benchmark.json)
- **Cold-start frame 0:** `26,814.7 ms` (compile shader WebGL2 lần đầu).
- **Warm-up 96 frames liên tục:** trung bình **`1,846.6 ms/frame`** (min `892.2 ms`, max `2,321.5 ms`).
- **Action Engine CPU eval:** `0.2–0.5 ms/frame`.
- **Per-prop render time (warm):**
  - `banh_mi_1` (`procedural_banhmi_v1`, 4,440 verts, cache hit): `5.0 ms`
  - `coc_tra_1` (`procedural_iced_tea_glass_v1`, 732 verts): `1.5 ms`
  - `binh_tra_1` (`procedural_tea_pitcher_v1`, 768 verts, cache hit): `0.8 ms`
  - `to_tien_1` (`procedural_banknote_v1`, 108 verts, cache hit): `0.2 ms`
- **Draw calls / VBO uploads / `gl.finish()` per frame:** `18 draw calls`, `5 VBO uploads`, `8 gl.finish()` calls.
- **Dynamic Prop Geometry Cache:** `7 entries`, **`421 hits / 7 misses`** (hit rate **98.36%**).

## 7. Giới hạn còn tồn tại (để xử lý ở các pha sau)
1. **Tự động bước tới gần khi `UNREACHABLE_TARGET`:** Hiện `solveHandIK` trả về `suggestedStepPos` nhưng chưa tự chèn micro-locomotion step cho nhân vật để kéo 3 mốc trên về `0.00m` contact error.
2. **Chi phí `8 gl.finish()` / frame trên SwiftShader CPU:** Làm tốc độ warm-up 540×960 dừng ở `~1.85s/frame` (không phải realtime 30 FPS trên CPU); sẽ xử lý bằng batch rendering & loại bỏ `gl.finish()` dư ở **P7**.
