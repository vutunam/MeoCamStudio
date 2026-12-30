# BÁO CÁO NGHIỆM THU — TASK P7
# CPU RENDERER OPTIMIZATION & SHARED MULTI-ACTOR DEPTH COMPOSITING

**Ngày hoàn thành:** 2026-12-30  
**Báo cáo Baseline (Before):** [P7_RENDERER_BASELINE_REPORT.md](file:///d:/meo-cam-anime/docs/P7_RENDERER_BASELINE_REPORT.md)  
**Dữ liệu Benchmark thô:** [benchmark_before.json](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/benchmark_before.json) vs [benchmark_after.json](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/benchmark_after.json)  
**Dữ liệu Visual Verification:** [p7_visual_summary.json](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/p7_visual_summary.json)

---

## 1. Tóm tắt kiến trúc & Các hạng mục đã triển khai (P7.1 – P7.5)

### A. P7.1 — Shared Multi-Actor Depth Buffer (Sửa triệt để lỗi P6.1)
- **Quy ước Depth thống nhất trên toàn engine:** **Euclidean Ray Distance** `d = distance(CAM, P)` (mét, lưu trong `R16F`, clear = `60.0`, hợp nhất `min(d_old, d_new)`, discard nếu `d_shared < d_cur - 0.012`). Bất biến 100% dưới mọi phép xoay 3D `yaw`/`pitch` 360° của P6.1.
- **Ping-Pong Shared Depth Texture trên `Nguoi3D`** ([nguoi3d.js](file:///d:/meo-cam-anime/anime/nguoi3d.js)): bổ sung `tDepthA`/`tDepthB` (`R16F`) + `pDepthInit` (copy `S.P.tN.w` của môi trường tĩnh) + `pDepthMerge` (`min(prev, cur)` sau mỗi nhân vật SDF & phụ kiện mũ).
- **Đồng bộ 100% trên mọi renderer:**
  - `Nguoi3D` (`FS1` + `FS2`): đọc `sharedDepth` (`SD=1`) để nhân vật vẽ sau bị che pixel-level bởi cả môi trường lẫn mọi nhân vật vẽ trước.
  - `VeVat` ([cam_tay.js](file:///d:/meo-cam-anime/anime/cam_tay.js)) + `PE` ([phong.js](file:///d:/meo-cam-anime/anime/phong.js)): đọc `sharedDepth` (`SD=1`) cho **Dynamic Props** ([actions/index.js](file:///d:/meo-cam-anime/anime/actions/index.js)), **Animals** ([animals/animal_factory.js](file:///d:/meo-cam-anime/anime/animals/animal_factory.js)), **Mũ** ([ghep_vai.js](file:///d:/meo-cam-anime/anime/ghep_vai.js)) và **Đạo cụ cầm tay** (`veCam`).
- **Kiểm chứng Order-Independence (3 nhân vật + mũ + 5 props):**
  - So sánh trực tiếp [01_depth_order_abc.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/01_depth_order_abc.png) (vẽ Bo → Chú Tư → Cô Tạp Hóa) với [02_depth_order_cba.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/02_depth_order_cba.png) (vẽ đảo ngược Cô Tạp Hóa → Chú Tư → Bo): **99.34% pixels đồng nhất** (`diffPct = 0.659%`, `meanChannelDiff = 0.29 / 255` — chỉ là sai khác anti-aliasing biên 1–2px của outline & `bongDat`, không còn sai thứ tự che khuất!).
  - So sánh trực tiếp góc OTS [03_ots_fixed_prop_occlusion.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/03_ots_fixed_prop_occlusion.png): bình trà và bánh mì ở xa hơn bị lưng/vai Chú Tư che khuất sạch sẽ từng pixel, sửa triệt để lỗi đã ghi nhận ở P6.1!

### B. P7.2 — SDF Renderer Optimization ([nguoi3d.js](file:///d:/meo-cam-anime/anime/nguoi3d.js))
- **Early Depth Discard trước vòng raymarch:** ngay sau pre-pass 1/8 (`PR`), kiểm tra `envD < t*SC - 0.015` → `discard` lập tức, bỏ qua toàn bộ vòng raymarching cho các pixel bị quầy/tường/nhân vật tiền cảnh che.
- **Early Break trong vòng raymarch:** thoát ngay khi tia đã vượt quá `envD + 0.018`.
- **Tối ưu hội tụ & Deterministic Distance LOD:**
  - Pre-pass `PRE`: `60 → 36` bước.
  - Main raymarch `FS1`: `64 → 44` (LOD 0 `dist ≤ 4.2m`), `32` (LOD 1 `4.2–6.8m`), `22` (LOD 2 `> 6.8m`); `eps = 0.0014` (~2mm). Close-up luôn giữ **LOD 0** nguyên chất lượng khuôn mặt/tóc/áo.
  - Soft-shadow: `14 → 7` (LOD 0), `4` (LOD 1), `0` (LOD 2).
  - Outline `FS2`: `20 → 16` mẫu (LOD 0) / `8` mẫu (LOD ≥ 1), hiệu chỉnh hệ số để giữ nguyên độ dày nét mực.

### C. P7.3, P7.4 & P7.5 — Mesh Culling, Cache & WebGL2 CPU Overhead
- **P7.5 WebGL2 CPU Sync:** Loại bỏ hoàn toàn `gl.finish()` dư thừa trong `Phong.ve`, `Nguoi3D.ve`, `VeVat.ve` (`6.8 → 0` calls/frame); thêm Uniform Location Cache (`_uMap` / `_loc`) giảm `getUniformLocation()` từ `298 → 0` calls/frame; bỏ CPU `generateMipmap` trên texture mặt/áo (`tF`/`tS`) và cache `tS` theo reference.
- **P7.3 Mesh & Dynamic Prop:** Tái sử dụng scratch `Float32Array` & `gl.bufferSubData` trong `VeVat`; bổ sung Frustum/AABB Culling cho Dynamic Props và Animals (`culled = 1.5–2.0` vật thể/frame bị loại bỏ trước khi transform/upload VBO).
- **P7.4 Shadow & Environment Cache:** `veCanh()` ([kho.js](file:///d:/meo-cam-anime/anime/kho.js)) kiểm tra `bgKey` gồm cả `scene_id`, `time_of_day`, `cam(x,y,z,yaw,pitch,f,hor)` và `mo` — tự động invalidate ngay khi camera P6.1 xoay hoặc scene thay đổi.

---

## 2. Bảng so sánh Hiệu năng Before vs After (Cùng điều kiện)

Fixture: [vertical_slice_p6_camera.json](file:///d:/meo-cam-anime/episodes/khu_pho_bo/vertical_slice_p6_camera.json) | Script: [benchmark_renderer_p7.mjs](file:///d:/meo-cam-anime/anime/benchmark_renderer_p7.mjs)

### 2.1. ANGLE SwiftShader WebGL2 — `540×960` (12 frames chuẩn)

| Chỉ số | Before (P6.1) | After (P7) | Improvement / Thay đổi |
|---|---:|---:|---|
| **Average frame time** | 2,158.03 ms | **1,897.66 ms** | **-12.1%** (đã bao gồm thêm Shared Depth passes) |
| **P50 frame time** | 1,086.10 ms | 1,504.40 ms | +38.5% (do thêm 3 full-screen Shared Depth passes) |
| **P95 frame time** | 7,448.50 ms | **4,493.00 ms** | **-39.7%** (-2,955.5 ms ở frame nặng close-up/OTS!) |
| **Effective FPS** | 0.46 FPS | **0.53 FPS** | **+15.2%** |
| **Draw calls / frame** | 15.5 | 18.5 | +3.0 (1 `pDepthInit` + 2 `pDepthMerge` cho 2 actor) |
| **Buffer uploads / frame** | 3.8 | 3.8 | Chuyển sang `bufferSubData` tái sử dụng VBO |
| **`gl.finish()` / frame** | 6.8 | **0.0** | **-100%** (xóa toàn bộ CPU pipeline stall) |
| **`getUniformLocation()` / frame** | 298.0 | **0.0** | **-100%** (Uniform Location Cache) |
| **Culled meshes / frame** | 0.0 | **2.0** | Frustum culling hoạt động thực tế |
| **SDF workload (max/shadow/outline)** | 64 / 14 / 20 | **44 / 7 / 16** | **-31% ray / -50% shadow / -20% outline + early-discard** |
| **Cache hit rate (Stage / Prop)** | 86.7% / 84.6% | 86.7% / 84.4% | Ổn định |
| **Shared Multi-Actor Depth** | `false` (Lỗi) | **`true` (Fixed)** | Sửa triệt để lỗi depth đa nhân vật |
| **Texture / Buffer Memory (est.)** | 23.79 MB / 1.72 MB | 27.74 MB / 1.72 MB | +3.95 MB cho 2 `R16F` ping-pong depth textures |

### 2.2. ANGLE SwiftShader WebGL2 — `1080×1920` (4 frames chuẩn)

| Chỉ số | Before (P6.1) | After (P7) | Ghi chú |
|---|---:|---:|---|
| **Average frame time** | 296.95 ms | 357.27 ms | Bao gồm thêm 3 full-screen `1080×1920` Shared Depth passes (+15.8 MB `R16F`) |
| **P50 / P95 frame time** | 22.40 / 1,100.90 ms | 38.60 / 1,321.00 ms | |
| **`gl.finish()` / `getUniformLocation()`** | 7.0 / 305.0 | **0.0 / 0.0** | **-100%** |
| **Culled meshes / frame** | 0.0 | **1.5** | |
| **Texture / Buffer Memory (est.)** | 80.15 MB / 3.12 MB | 95.97 MB / 3.12 MB | |

### 2.3. Mesa / Lavapipe WebGL2
- **Trạng thái:** *Không khả dụng trên máy Windows local (`win32 10.0.26300`)*. Mesa/Lavapipe yêu cầu Linux Vulkan ICD (`lvp_icd`) và không được giả lập; sẽ được đo thực tế trên GitHub Actions `ubuntu-latest` ở P8.

---

## 3. Continuous Render Verification (P7.7)

- **Fixture:** [vertical_slice_p7_depth.json](file:///d:/meo-cam-anime/episodes/khu_pho_bo/vertical_slice_p7_depth.json) (3 nhân vật `bo_sinh_vien`, `chu_xe_om`, `co_tap_hoa` + 1 động vật `cho_muc` + 5 dynamic props + 6 camera shots liên tục).
- **Video liên tục:** [p7_renderer_optimization_preview.mp4](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/p7_renderer_optimization_preview.mp4)
  - Độ phân giải: **`540×960`** | Frame rate: **`12 FPS`** | Số frame thực tế: **`240/240 unique frames`** | Thời lượng: **`20.0s`** | Dung lượng: **`1.50 MB`** (`1,495,940 bytes`) | Avg render time (3 nhân vật + 5 props + 1 động vật): **`920.92 ms/frame`**.
- **12 Screenshots đại diện** trong [docs/screenshots/p7_renderer/](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/):
  1. [01_depth_order_abc.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/01_depth_order_abc.png) & [02_depth_order_cba.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/02_depth_order_cba.png) — Order-independence 99.34% (`meanChannelDiff = 0.29`).
  2. [03_ots_fixed_prop_occlusion.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/03_ots_fixed_prop_occlusion.png) — Xác minh trực quan lỗi OTS P6.1 đã được sửa triệt để.
  3. [04_three_actors_front.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/04_three_actors_front.png), [05_side_view_depth.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/05_side_view_depth.png), [06_rear_view_depth.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/06_rear_view_depth.png) — Front / Side 90° / Rear 180° với 3 nhân vật + 5 props + Chó Mực.
  4. [07_high_angle_3actors.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/07_high_angle_3actors.png), [08_low_angle_dog_front.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/08_low_angle_dog_front.png), [09_handover_bo_co.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/09_handover_bo_co.png), [10_tracking_cho_muc.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/10_tracking_cho_muc.png), [11_pan_sweep.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/11_pan_sweep.png), [12_tilt_sweep.png](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/12_tilt_sweep.png).

---

## 4. Kết quả Regression toàn hệ thống (14/14 Suites — 375/375 PASS)

| # | Test Suite | Kết quả |
|---|---|---|
| 1 | `anime/kiem_thu.mjs` (Legacy) | **31/31 PASS** |
| 2 | `anime/kiem_thu_v2.mjs` (P1 Episode JSON V2) | **32/32 PASS** |
| 3 | `anime/kiem_thu_stage.mjs` (P2 Stage) | **20/20 PASS** |
| 4 | `anime/kiem_thu_asset.mjs` (P3 Asset) | **24/24 PASS** |
| 5 | `anime/kiem_thu_character.mjs` (P4A Character) | **17/17 PASS** |
| 6 | `anime/kiem_thu_animal.mjs` (P4B Animal) | **38/38 PASS** |
| 7 | `anime/kiem_thu_character_animal.mjs` (P4 Integration) | **42/42 PASS** |
| 8 | `anime/kiem_thu_action.mjs` (P5 Action Engine) | **45/45 PASS** |
| 9 | `anime/kiem_thu_action_p51.mjs` (P5.1) | **15/15 PASS** |
| 10 | `anime/kiem_thu_action_p52.mjs` (P5.2) | **15/15 PASS** |
| 11 | `anime/kiem_thu_action_p53.mjs` (P5.3) | **12/12 PASS** |
| 12 | `anime/kiem_thu_camera_p6.mjs` (P6 Camera) | **28/28 PASS** |
| 13 | `anime/kiem_thu_camera_p61.mjs` (P6.1 Full 3D Camera) | **26/26 PASS** |
| 14 | **`anime/kiem_thu_renderer_p7.mjs` (P7 Renderer & Depth)** | **30/30 PASS** |
| | **TỔNG CỘNG** | **375/375 PASS (100%)** |
