# P6 — AUTONOMOUS CINEMATIC CAMERA DIRECTOR REPORT (MEOCAM STUDIO)

## 1. Audit camera cũ
- Hệ thống cũ sử dụng `StageEngine.createCameraState()` trong [anime/stage/camera_projection.js](file:///d:/meo-cam-anime/anime/stage/camera_projection.js) (pinhole `{ x, y, z, f, hor, yaw, pitch, tilt, fov_deg, viewport: 1080×1920 }`) cùng `mayQuay()` / `chonGocMayDaoDien()` trong [anime/may.js](file:///d:/meo-cam-anime/anime/may.js).
- Giới hạn cũ: chưa có Shot Registry 14 loại shot có framing/lens riêng biệt, chưa có Autonomous Decision Engine đọc trực tiếp từ `ActionEngine` + `offscreen_dialogue`, chưa có bộ kiểm soát 180-degree continuity, chưa có transition shortest-arc deterministic và chưa tự động hiệu chỉnh 9:16 safe area.

## 2. Kiến trúc Camera mới (`window.CameraDirector v6.0.0`)
Tái sử dụng 100% pipeline World → Camera → Screen của `StageEngine` (không tạo renderer mới, không dùng Three.js):
```
Episode JSON V2 / Canonical IR + ActionEngine Plan
  → CameraDirector.compileCameraPlan() (Explicit camera.shots OR Autonomous Decision Engine)
  → ShotRegistry (14 Shot Types + focal_length/FOV priority)
  → CameraFraming (Single/Two-shot/OTS/Insert/Tracking + 9:16 Safe-Area Guard)
  → CameraContinuity (180-Degree Rule + Screen Direction + Obstacle Guard)
  → CameraTransition (Linear/Smoothstep/Ease-In-Out/Cubic + Shortest-Arc Rotation + Zero Roll)
  → StageEngine.renderStageFrame()
```

## 3. Danh sách file mới & file cập nhật
### File tạo mới
- [anime/camera/shot_registry.js](file:///d:/meo-cam-anime/anime/camera/shot_registry.js)
- [anime/camera/camera_transition.js](file:///d:/meo-cam-anime/anime/camera/camera_transition.js)
- [anime/camera/camera_continuity.js](file:///d:/meo-cam-anime/anime/camera/camera_continuity.js)
- [anime/camera/camera_framing.js](file:///d:/meo-cam-anime/anime/camera/camera_framing.js)
- [anime/camera/camera_director.js](file:///d:/meo-cam-anime/anime/camera/camera_director.js)
- [anime/camera/index.js](file:///d:/meo-cam-anime/anime/camera/index.js)
- [episodes/khu_pho_bo/vertical_slice_p6_camera.json](file:///d:/meo-cam-anime/episodes/khu_pho_bo/vertical_slice_p6_camera.json)
- [anime/kiem_thu_camera_p6.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_camera_p6.mjs)
- [anime/kiem_thu_camera_p6_visual.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_camera_p6_visual.mjs)
- [docs/screenshots/p6_camera/p6_autonomous_camera_preview.mp4](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/p6_autonomous_camera_preview.mp4) + 8 PNG screenshots + [p6_benchmark.json](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/p6_benchmark.json)

### File cập nhật
- [anime/phim.html](file:///d:/meo-cam-anime/anime/phim.html): nạp 6 module `anime/camera/`.
- [anime/compiler/validator.js](file:///d:/meo-cam-anime/anime/compiler/validator.js): hỗ trợ thêm schema P6 (`id/type/start/end`, `target: "scene"`, `focal_length`, `fov`, `camera_position`, `transition: "smooth"`), giữ 100% tương thích ngược.

## 4. Camera Shot Registry (14 loại shot)
Đăng ký đầy đủ 14 shot với tiêu cự mặc định (`focal_length` mm trên cảm biến dọc 36mm), khoảng cách, chiều cao và hành vi chuyển động riêng:
`wide (24mm)`, `establishing (22mm, slow push)`, `medium (38mm)`, `close_up (62mm)`, `extreme_close_up (92mm)`, `two_shot (32mm)`, `over_the_shoulder (46mm, lateral offset + yaw)`, `reaction (56mm)`, `tracking (36mm, bám world transform)`, `insert (76mm, cận đạo cụ)`, `follow (34mm, bám chéo)`, `dolly (38mm, tịnh tiến Z)`, `pan (34mm, lia ngang + yaw)`, `tilt (36mm, nghiêng dọc + pitch/hor)`.
- **Quy tắc ưu tiên lens:** `focal_length > fov > shot default`. `focus_distance` được lưu metadata (ghi rõ `optical_dof_supported: false` vì renderer hiện tại không có optical DOF).

## 5. JSON Schema thay đổi
Hỗ trợ đồng thời định dạng P1 (`shot_id/shot_type/start_time/duration`) và P6 (`id/type/start/end/focal_length/fov/tracking_target/transition_duration/camera_position/look_at/secondary_target`), kiểm tra chặt target tồn tại, thời gian hợp lệ, trùng ID và cảnh báo `OVERLAPPING_SHOTS`.

## 6. Camera Decision Rules (Autonomous Mode)
`generateAutonomousShots()` đọc trực tiếp ActionEngine + Dialogue + Offscreen Dialogue + Animal events:
- Mở cảnh → `establishing`; kết cảnh → `wide`.
- `handover` / `serve_food` → `two_shot` (priority 85).
- `offscreen_dialogue` → `reaction` quay người nghe, không quay khoảng trống (priority 82).
- `cut/add_ingredient/wrap_food/pour_drink` → `insert` cận đạo cụ (priority 78).
- `sniff/sniff_target` → `close_up` động vật (priority 74); `walk/run` → `tracking` (priority 66).
- Chống rung góc bằng `minShotDuration = 1.6s` và hysteresis gộp shot trùng liền kề.

## 7. Tracking Implementation
`resolveSubjectInfo()` giải world transform tại `absoluteTime` cho cả 4 loại mục tiêu: `character`, `animal`, `prop`, `scene`. `tracking`/`follow`/`insert` bám trực tiếp theo tọa độ 3D thời gian thực từ `ActionEngine.evaluateActionsAt()`.

## 8. Continuity Implementation
- **180-degree rule (`enforce180DegreeRule`):** xác định `axisSide` từ trục nối 2 actor trên mặt phẳng XZ; nếu camera vượt trục không có `allow_axis_cross`, tự chiếu đối xứng qua trục để giữ vị trí trái/phải.
- **Screen direction (`computeScreenDirection`):** xác nhận chiều di chuyển màn hình nhất quán (`+1` sang phải cho Chó Mực).
- **Obstacle guard (`guardCameraObstacles`):** tái sử dụng `StageEngine.preventCameraCollision()` chống xuyên tường/quầy.
- **Missing target fallback:** fallback an toàn về `scene` và ghi nhận `fallbackCount`.

## 9. Transition Implementation
`interpolateCamera()` nội suy `x/y/z`, `f/hor` và `yaw/pitch` theo **shortest-arc** (`ActionEngine.lerpAngleShortest`), hỗ trợ 4 curves (`linear`, `smoothstep`, `ease_in_out`, `cubic`), giữ `tilt/roll = 0` tuyệt đối, hoàn toàn deterministic theo `absoluteTime`.

## 10. Safe-Area Verification (9:16)
`evaluateSafeArea916()` chiếu AABB chủ thể và điểm mặt sang màn hình `1080×1920` (vùng an toàn `x: [70..1010], y: [160..1600]` chừa vùng karaoke subtitle). Nếu chủ thể ngoài safe area (và không phải `allowTightCrop`), tự động lùi camera (`z - 0.45`, giảm `f`) để đảm bảo không crop mất mặt hoặc tay.
- Kết quả trên toàn bộ 120 frames: **`totalSafeAreaViolations: 0`, `totalSubjectClipping: 0`, `totalContinuityViolations: 0`, `totalFallbacks: 0`**.

## 11. Visual Screenshots & Video (120 Frames @ 12 FPS)
- **Video liên tục 120 frames:** [p6_autonomous_camera_preview.mp4](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/p6_autonomous_camera_preview.mp4) (`540×960`, **12 FPS**, **10.0s**, **120 frames** thực tế, `1,134,252 bytes`).
- **8 Screenshots đại diện 8 loại shot khác nhau (`safeAreaOk = true` 100%):**

| # | Shot Type | Target | Focal (mm) | Camera `(x, y, z)` | Screenshot |
|---|---|---|---:|---|---|
| 1 | `establishing` | `scene` | 22 | `(0.29, 1.61, -1.93)` | [01_establishing.png](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/01_establishing.png) |
| 2 | `medium` | `bo_sinh_vien` | 36 | `(0.19, 1.28, 0.13)` | [02_medium.png](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/02_medium.png) |
| 3 | `insert` | `banh_mi_1` | 72 | `(0.14, 1.05, 1.37)` | [03_insert.png](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/03_insert.png) |
| 4 | `over_the_shoulder` | `bo_sinh_vien` | 44 | `(0.65, 1.42, -0.45)` | [04_over_the_shoulder.png](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/04_over_the_shoulder.png) |
| 5 | `reaction` | `chu_xe_om` | 54 | `(0.89, 1.44, 0.45)` | [05_reaction.png](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/05_reaction.png) |
| 6 | `tracking` | `cho_muc` | 38 | `(-1.07, 0.55, -1.22)` | [06_tracking.png](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/06_tracking.png) |
| 7 | `two_shot` | `bo_sinh_vien` | 30 | `(0.38, 1.32, -1.03)` | [07_two_shot.png](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/07_two_shot.png) |
| 8 | `close_up` | `chu_xe_om` | 58 | `(0.72, 1.44, 0.70)` | [08_close_up.png](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/08_close_up.png) |

## 12. Performance Benchmark (Camera CPU Evaluation)
- Dữ liệu chi tiết: [p6_benchmark.json](file:///d:/meo-cam-anime/docs/screenshots/p6_camera/p6_benchmark.json)
- `avgCameraEvalMs`: **`0.102 ms/frame`**
- `avgFramingMs`: **`0.069 ms/frame`**
- `avgTransitionMs`: **`0.022 ms/frame`**
- `avgTrackedObjects`: **`1.033`**
- `avgRenderMs` (WebGL2 SwiftShader 540×960): `1,236.3 ms/frame` (chi phí nằm ở software rasterizer, sẽ tối ưu ở **P7**).

## 13. Regression Results (12/12 suites — 319/319 PASS)
- `kiem_thu_camera_p6.mjs`: **28/28 PASS**
- `kiem_thu_action_p53.mjs`: **12/12 PASS**
- `kiem_thu_action_p52.mjs`: **15/15 PASS**
- `kiem_thu_action_p51.mjs`: **15/15 PASS**
- `kiem_thu_action.mjs`: **45/45 PASS**
- `kiem_thu.mjs`: **31/31 PASS**
- `kiem_thu_v2.mjs`: **32/32 PASS**
- `kiem_thu_stage.mjs`: **20/20 PASS**
- `kiem_thu_asset.mjs`: **24/24 PASS**
- `kiem_thu_character.mjs`: **17/17 PASS**
- `kiem_thu_animal.mjs`: **38/38 PASS**
- `kiem_thu_character_animal.mjs`: **42/42 PASS**

## 14. Những hạn chế còn lại
1. **Optical Depth-of-Field:** Renderer WebGL2 hiện tại chưa có bokeh/DOF vật lý theo `focus_distance` (chỉ có `dof_blur` 2D); `focus_distance` hiện được lưu metadata cho tương lai.
2. **Pinhole Camera Yaw/Pitch trên `Phong`/`Nguoi3D`:** Engine shader `Phong`/`Nguoi3D` hiện tối ưu cho hướng chiếu chính dọc `+Z` kết hợp `cam.x`, `cam.y`, `cam.z`, `cam.f`, `cam.hor`; góc xoay `yaw`/`pitch` lớn (như OTS quay ngược 180°) sẽ đạt hiệu ứng đẹp hơn nếu bổ sung full view-matrix 3D ở đợt nâng cấp shader P7.
