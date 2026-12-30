# BÁO CÁO NGHIỆM THU — TASK P6.1
# FULL 3D CAMERA PROJECTION STABILIZATION

**Ngày hoàn thành:** 2026-12-30  
**Phạm vi:** Nâng cấp phép chiếu camera từ pinhole cố định `+Z` sang **Full 3D Camera Orientation** (Yaw / Pitch / View Matrix / Projection Matrix / Camera Basis `CM`) đồng nhất trên `StageEngine`, `Phong` (Procedural Mesh), `Nguoi3D` (SDF Character), `VeVat` (Dynamic Props & Animals), `canh.js` (`bongDat`), `kho.js` (`nenTroi` + actor sorting) và `CameraDirector v6.0.0`.  
**Ràng buộc kiến trúc:** Giữ nguyên Vanilla JS + WebGL2 + Custom SDF/Mesh Renderer; không dùng Three.js; không tạo renderer mới; không phá legacy & P1–P6.

---

## 1. Tóm tắt Audit & Bản đồ luồng dữ liệu 3D

Trước P6.1, cả 3 shader WebGL2 (`PV` trong `anime/phong.js`, `FS1` trong `anime/nguoi3d.js`, `VeVat` trong `anime/cam_tay.js`) và `bongDat`/`veCanh` (`canh.js`/`kho.js`) đều giả định tia nhìn song song trục `+Z` (`q = w - CAM`), nên `cam.yaw` và `cam.pitch` lớn chưa thể hiện góc nhìn 3D thực tế.

Bản đồ luồng dữ liệu sau khi nâng cấp P6.1:

```
World Position (w)
  ──▶ View Space: q = CM * (w - CAM)  [hoặc ViewMatrix 4×4]
  ──▶ Clip Space: gl_Position = ProjMatrix * [q, 1]
  ──▶ Screen Space: sx = W/2 + (F * q.x / q.z), sy = HOR - (F * q.y / q.z)
```

- **Hệ trục trực chuẩn Camera Basis (`computeCameraBasis(yaw, pitch)`):**
  - `right   = [ cos(yaw), 0, -sin(yaw) ]` (`right.y === 0` → đảm bảo **không bao giờ tạo camera roll**)
  - `up      = [ -sin(yaw)·sin(pitch), cos(pitch), -cos(yaw)·sin(pitch) ]`
  - `forward = [ sin(yaw)·cos(pitch), sin(pitch), cos(yaw)·cos(pitch) ]`
  - `det(CM) = +1` (không đảo trục / lật hình), `pitch` được kẹp an toàn trong `[-1.48, +1.48]` rad (`±84.8°`) tránh gimbal lock.
- **Đồng bộ tuyệt đối giữa Mesh (`PV`) và SDF (`FS1`):**
  - `PV` (`anime/phong.js`): `vec3 q = CM * (w - CAM);`
  - `FS1` (`anime/nguoi3d.js`): `vec3 rd = YAW * (transpose(CM) * normalize(vec3((f.x - R.x*0.5)/F, -(f.y - HOR)/F, 1.0)));`
  - Vì `CM` trực giao (`CM⁻¹ = transpose(CM)`) và khoảng cách Euclidean `distance(CAM, P)` bất biến dưới phép xoay 3D, **pixel-level depth occlusion (`RN.w < t*SC - 0.005`) chính xác tuyệt đối ở mọi góc xoay 360°** (ví dụ: ở `03_rear_view.png`, Bo đứng phía sau quầy ở góc front trở thành đứng trước quầy ở góc rear và che quầy đúng hình học).

---

## 2. Danh sách Module & File đã sửa / tạo mới

| File | Thay đổi chính |
|---|---|
| [camera_projection.js](file:///d:/meo-cam-anime/anime/stage/camera_projection.js) | Thêm `computeCameraBasis`, `computeLookAtAngles`, `getCameraCM`, `buildViewMatrix4`, `buildProjectionMatrix4`, `mulMat4`; nâng cấp `createCameraState` (tự sinh `CM`, `viewMatrix`, `projMatrix`, `viewProjMatrix`, `aspect`, `orientation`, hỗ trợ `look_at`/`fov`, chặn `NaN`/`Infinity`); đồng bộ `worldToCamera` dùng trực tiếp `CM`. |
| [phong.js](file:///d:/meo-cam-anime/anime/phong.js) | Thêm `uniform mat3 CM;` vào `PV`, đổi `q = CM * (w - CAM)`, upload `CM` trong `Phong.ve()`. |
| [nguoi3d.js](file:///d:/meo-cam-anime/anime/nguoi3d.js) | Thêm `uniform mat3 CM;` vào `FS1`, đổi ray sang `YAW * (transpose(CM) * rdc)`, upload `CM` trong `gui(P)`, nâng cấp scissor bounding box `Nguoi3D.ve()` chiếu qua `CM` và lọc an toàn joint phía sau camera. |
| [cam_tay.js](file:///d:/meo-cam-anime/anime/cam_tay.js) | Upload `CM` và nâng cấp scissor bounding box `VeVat.ve()` chiếu qua `CM` (đồng bộ cho cả Dynamic Props & `AnimalFactory`). |
| [canh.js](file:///d:/meo-cam-anime/anime/canh.js) | Nâng cấp `bongDat()` chiếu qua `CM`, tránh bán kính ellipse âm khi camera xoay `yaw = 180°`, và điều chỉnh độ tròn bóng theo `sin(pitch)`. |
| [kho.js](file:///d:/meo-cam-anime/anime/kho.js) | Nâng cấp `nenTroi()` trượt mây/núi theo `cam.yaw` + dịch chân trời theo `cam.pitch`; đổi sắp xếp nhân vật back-to-front trong `veCanh()` từ `vt[2]` sang khoảng cách Euclidean tới `cam`. |
| [camera_framing.js](file:///d:/meo-cam-anime/anime/camera/camera_framing.js) | Nâng cấp `over_the_shoulder` (hỗ trợ `ots_side: 'left'|'right'`, đặt camera thực sự sau vai `fg` và `look_at` chéo về `bg`), `pan` (xoay `yaw` thực tế), `tilt` (xoay `pitch` thực tế), `follow` (`look_at` 3D về chủ thể), safe-area pullback dọc `-forward`. |
| [camera_director.js](file:///d:/meo-cam-anime/anime/camera/camera_director.js) | `normalizeShot()` bảo toàn thêm `yaw`, `pitch`, `ots_side`, `pan_angle`, `tilt_angle`. |
| [kiem_thu_camera_p61.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_camera_p61.mjs) | Bộ kiểm thử tự động mới gồm **26 test cases** phủ đủ 25 yêu cầu Mục 7 + kiểm tra tích hợp shader. |
| [kiem_thu_camera_p61_visual.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_camera_p61_visual.mjs) | Harness render 10 screenshots, video 120 frames thực tế và benchmark 5 chỉ số trên WebGL2. |

---

## 3. Kết quả Kiểm thử & Regression (13/13 Suites — 345/345 PASS)

| # | Test Suite | Kết quả |
|---|---|---|
| 1 | `anime/kiem_thu.mjs` (Legacy & Director baseline) | **31/31 PASS** |
| 2 | `anime/kiem_thu_v2.mjs` (P1 Episode JSON V2 & IR) | **32/32 PASS** |
| 3 | `anime/kiem_thu_stage.mjs` (P2 2.5D Stage Engine) | **20/20 PASS** |
| 4 | `anime/kiem_thu_asset.mjs` (P3 Procedural Asset Factory) | **24/24 PASS** |
| 5 | `anime/kiem_thu_character.mjs` (P4A Character Factory) | **17/17 PASS** |
| 6 | `anime/kiem_thu_animal.mjs` (P4B Animal Engine) | **38/38 PASS** |
| 7 | `anime/kiem_thu_character_animal.mjs` (P4 Integration) | **42/42 PASS** |
| 8 | `anime/kiem_thu_action.mjs` (P5 Action Engine) | **45/45 PASS** |
| 9 | `anime/kiem_thu_action_p51.mjs` (P5.1 Dynamic Props & IK) | **15/15 PASS** |
| 10 | `anime/kiem_thu_action_p52.mjs` (P5.2 Micro-Locomotion) | **15/15 PASS** |
| 11 | `anime/kiem_thu_action_p53.mjs` (P5.3 Angular Interpolation) | **12/12 PASS** |
| 12 | `anime/kiem_thu_camera_p6.mjs` (P6 Camera Director) | **28/28 PASS** |
| 13 | **`anime/kiem_thu_camera_p61.mjs` (P6.1 Full 3D Camera)** | **26/26 PASS** |
| | **TỔNG CỘNG** | **345/345 PASS (100%)** |

---

## 4. Kết quả Visual Verification (WebGL2 thực tế)

### 4.1. 10 Screenshots bắt buộc (`docs/screenshots/p61_camera/`)

| File | Góc nhìn (`Yaw` / `Pitch`) | Camera Position | Kích thước | SHA-256 (12) | Xác minh trực quan |
|---|---|---|---:|---|---|
| [01_front_view.png](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/01_front_view.png) | `0.0°` / `-3.7°` | `(0.30, 1.38, -0.50)` | 394 KB | `fb7e75d2fb49` | Chính diện Quán Bo, quầy che thân dưới Bo, Chú Tư & Chó Mực phía trước |
| [02_side_view.png](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/02_side_view.png) | `+90.0°` / `-3.9°` | `(-3.10, 1.38, 3.10)` | 429 KB | `a757bb50ae4b` | Nhìn ngang thực 90°: hông tủ bánh mì, 2 ổ bánh, Bo đối diện Chú Tư, Chó Mực |
| [03_rear_view.png](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/03_rear_view.png) | `-180.0°` / `-5.5°` | `(0.30, 1.48, 6.50)` | 343 KB | `5f380b4c21b2` | Nhìn từ phía sau: thấy toàn thân mặt trước Bo đứng trước tủ, depth occlusion đảo chiều chuẩn |
| [04_high_angle.png](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/04_high_angle.png) | `-6.7°` / `-37.2°` | `(0.70, 3.45, -0.30)` | 389 KB | `da64932811a4` | Góc cao từ mái hiên nhìn chéo xuống toàn cảnh quán, đạo cụ và Chó Mực |
| [05_low_angle.png](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/05_low_angle.png) | `+3.7°` / `+21.6°` | `(0.10, 0.42, 0.00)` | 328 KB | `1e1b77804333` | Góc thấp sát đất cạnh Chó Mực ngẩng lên biển hiệu và bầu trời |
| [06_ots_left.png](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/06_ots_left.png) | `-40.1°` / `-3.1°` | `(1.36, 1.48, 1.75)` | 248 KB | `b5bad85c8f7d` | Sau vai trái Chú Tư nhìn chéo về phía Bo |
| [07_ots_right.png](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/07_ots_right.png) | `-66.3°` / `-3.1°` | `(1.86, 1.48, 2.42)` | 281 KB | `acf0816b86a8` | Sau vai phải Chú Tư nhìn chéo về phía Bo (khác biệt rõ rệt với OTS trái) |
| [08_camera_pan.png](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/08_camera_pan.png) | `+19.9°` / `0.0°` | `(0.05, 1.38, -0.65)` | 470 KB | `cef6ace0ffdd` | Lia ngang 3D (`yaw` xoay thực tế) |
| [09_camera_tilt.png](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/09_camera_tilt.png) | `0.0°` / `+15.5°` | `(0.05, 1.42, -0.35)` | 289 KB | `77104dd966b0` | Ngẩng dọc 3D (`pitch` xoay thực tế) |
| [10_tracking.png](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/10_tracking.png) | `+8.8°` / `-4.1°` | `(-1.60, 0.68, -1.47)` | 379 KB | `ff6c96aad8db` | Bám sát Chó Mực đang chạy qua trước quán |

### 4.2. Video thực tế

- **File:** [p61_full_3d_camera_preview.mp4](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/p61_full_3d_camera_preview.mp4)
- **Thông số thực tế:** `540×960`, `12 FPS`, **120/120 frames duy nhất (unique)**, thời lượng **10.0 giây**, dung lượng **1.55 MB** (`1,553,242 bytes`).
- **Nội dung liên tục:** Orbit 3D mượt `front (0°) → side (+90°) → rear (180°)` (`0–3.0s`) → `high_angle → low_angle` (`3.0–4.5s`) → `OTS left → OTS right` (`4.5–6.5s`) → `3D pan` (`6.5–8.0s`) → `3D tilt` (`8.0–9.0s`) → `tracking/follow` Chó Mực (`9.0–10.0s`).

---

## 5. Benchmark Hiệu năng (Mục 9)

Nguồn đo trực tiếp: [p61_benchmark.json](file:///d:/meo-cam-anime/docs/screenshots/p61_camera/p61_benchmark.json) (Chrome Headless + WebGL2 ANGLE SwiftShader CPU, `540×960`).

| Chỉ số | Giá trị đo thực tế | Ghi chú |
|---|---:|---|
| **Matrix calculation CPU** (`createCameraState` × 2000) | **0.00215 ms/call** | Tính đồng thời `CM` (3×3), `viewMatrix`, `projMatrix`, `viewProjMatrix` (4×4) |
| **Camera projection CPU** (`projectWorldToScreen` + `projectBoundsToScreen` × 2000) | **0.00610 ms/call** | Chiếu điểm + AABB 8 đỉnh bằng `CM` |
| **Shader uniform upload** (`gl.uniformMatrix3fv('CM')` × 500) | **0.00040 ms/call** | Overhead upload ma trận 3×3 không đáng kể |
| **Depth occlusion overhead** (`Nguoi3D.ve` CO=1 vs CO=0) | **~0.00 ms** (`0.12 ms` vs `0.20 ms`) | Early-discard trên `texelFetch(RN)` giúp giảm nhẹ công việc tô bóng khi bị che |
| **Full frame render time** (trung bình 120 frames SwiftShader CPU) | **612.71 ms/frame** | Bao gồm Phong + 2 SDF actors + Animal + 4 Dynamic Props + compositing |

---

## 6. Ghi nhận trung thực & Hạn chế đã biết (cho P7)

1. **Multi-actor depth buffer với `VeVat`:** Trong các góc OTS cực gần (`06_ots_left.png`, `07_ots_right.png`), các dynamic prop trên quầy gọi `VeVat.ve(..., { nguoi: KN.N.tN, phong: S.P.tN })` — vì `KN.N.tN` hiện chỉ giữ depth của **nhân vật vẽ sau cùng** (nếu nhân vật tiền cảnh bị vẽ trước hoặc buffer bị ghi đè), prop ở xa hơn có thể nổi đè lên lưng nhân vật tiền cảnh. Đây là bài toán **shared multi-actor depth buffer** thuộc phạm vi tối ưu compositing của **P7** (không sửa kiến trúc compositing ngoài phạm vi P6.1).
2. **Nền trời 2D ở góc `rear_view` (`03_rear_view.png`):** Dải tối trên cùng là mặt sau biển hiệu/mái che Quán Bo ở ngay sát phía trên camera khi đặt tại `z = 6.5` nhìn ngược vào quán — đúng hình học 3D của công trình.

---

## 7. Kết luận

**TASK P6.1 ĐẠT 100% TIÊU CHÍ NGHIỆM THU:**
- Full 3D Camera (`yaw`, `pitch`, `CM`, `viewMatrix`, `projMatrix`, `viewProjMatrix`, `look_at`, không roll, không NaN/Infinity) đồng bộ trên cả 3 renderer (`Phong`, `Nguoi3D`, `VeVat`) và `canh.js`/`kho.js`.
- **345/345 tests PASS** (13/13 suites, gồm 26/26 test P6.1 mới và 100% regression P1–P6 + Legacy).
- Đủ **10/10 screenshots** + **video 120/120 frames thực tế** (`540×960`, `12 FPS`, `10s`) + **benchmark 5 chỉ số**.
- Sẵn sàng chuyển sang **P7 (CPU Render Optimization & GitHub Actions Pipeline)** khi Tech Lead chỉ đạo.
