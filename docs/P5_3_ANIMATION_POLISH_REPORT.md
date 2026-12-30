# P5.3 — ANGULAR INTERPOLATION & MICRO-LOCOMOTION ANIMATION POLISH REPORT

## 1. Nguyên nhân lỗi
Trong P5.2, hàm `evaluateMicroStepPose()` của [micro_locomotion_solver.js](file:///d:/meo-cam-anime/anime/actions/micro_locomotion_solver.js) dùng nội suy tuyến tính trực tiếp `lerp(plan.fromYaw, plan.targetYaw, k)`. Khi `fromYaw` và `targetYaw` nằm hai phía của ranh giới `-π / +π` (ví dụ `fromYaw = +2.8753 rad` và `targetYaw = -2.1662 rad`), hiệu góc tuyến tính là `-5.0415 rad` thay vì cung ngắn nhất `+1.2417 rad`, khiến nhân vật quay vòng một cung lớn ra phía sau (`yaw ≈ 0`) ở giữa bước chân.

## 2. Công thức nội suy góc cung ngắn nhất
Triển khai trong [anime/actions/micro_locomotion_solver.js](file:///d:/meo-cam-anime/anime/actions/micro_locomotion_solver.js):
- **Chuẩn hóa góc về `(-π, π]`:**
  `normalizeAngle(a)` cộng/trừ `2π` để đưa về khoảng `(-π, π]`.
- **Hiệu góc cung ngắn nhất trong `(-π, π]`:**
  `wrapAngleDiff(fromYaw, targetYaw)` đưa `targetYaw - fromYaw` về `(-π, π]`.
- **Nội suy cung ngắn nhất theo `absoluteTime`:**
  `lerpAngleShortest(fromYaw, targetYaw, u) = normalizeAngle(fromYaw + wrapAngleDiff(fromYaw, targetYaw) * clamp(u, 0, 1))`.

Không thay đổi vị trí bước chân (`position`), thời gian bước (`stepDuration`), hay kết quả 2-bone IK (`solveHandIK`).

## 3. Bảng kiểm tra các trường hợp góc bắt buộc (`kiem_thu_action_p53.mjs`)
| Trường hợp | `fromYaw` | `targetYaw` | `wrapAngleDiff` (rad) | Mốc 50% (rad) | Kết quả |
|---|---:|---:|---:|---:|---|
| `+π → -2.3` | `+3.1416` | `-2.3000` | `+0.8416` | `-2.7208` | **PASS** (qua biên `±π`) |
| `-π → +2.3` | `-3.1416` | `+2.3000` | `-0.8416` | `+2.7208` | **PASS** (qua biên `±π`) |
| `+3.0 → -3.0` | `+3.0000` | `-3.0000` | `+0.2832` | `+3.1416` | **PASS** (liên tục qua `±π`) |
| `-3.0 → +3.0` | `-3.0000` | `+3.0000` | `-0.2832` | `+3.1416` | **PASS** (liên tục qua `±π`) |
| Hai góc giống nhau | `a` | `a` | `0.0000` | `a` | **PASS** (mọi mốc `0..100%`) |
| Quay đúng 180° | `0.0000` | `+3.1416` | `+3.1416` | `+1.5708` | **PASS** (deterministic) |
| Mốc `0/25/50/75/100%` | `+π` | `-2.3` | `+0.8416` | Đều nhau từng 25% | **PASS** |

## 4. Xác nhận không thay đổi `stepDistance` & `CONTACT_OK`
- `bo_place_board` (`t = 2.868s`): `CONTACT_OK`, `err = 0.0000 m`, `stepDistance = 0.1407 m`.
- `bo_pick_pitcher` (`t = 7.756s`): `CONTACT_OK`, `err = 0.0000 m`, `stepDistance = 0.3405 m`.
- `bo_serve_chu` (`t = 14.544s`): `CONTACT_OK`, `err = 0.0001 m`.

## 5. Kết quả Regression (11/11 suites — 291/291 PASS)
| Suite | Lệnh chạy | Kết quả |
|---|---|---|
| **P5.3 Angular Polish** | `node anime/kiem_thu_action_p53.mjs` | **12/12 PASS** |
| P5.2 Micro-Locomotion | `node anime/kiem_thu_action_p52.mjs` | **15/15 PASS** |
| P5.1 Stabilization | `node anime/kiem_thu_action_p51.mjs` | **15/15 PASS** |
| P5 Action Engine | `node anime/kiem_thu_action.mjs` | **45/45 PASS** |
| Legacy Baseline | `node anime/kiem_thu.mjs` | **31/31 PASS** |
| P1 Episode JSON V2 | `node anime/kiem_thu_v2.mjs` | **32/32 PASS** |
| P2 2.5D Stage Engine | `node anime/kiem_thu_stage.mjs` | **20/20 PASS** |
| P3 Procedural Asset Factory | `node anime/kiem_thu_asset.mjs` | **24/24 PASS** |
| P4A Character Factory | `node anime/kiem_thu_character.mjs` | **17/17 PASS** |
| P4B Animal Engine | `node anime/kiem_thu_animal.mjs` | **38/38 PASS** |
| P4 Combined | `node anime/kiem_thu_character_animal.mjs` | **42/42 PASS** |

## 6. Visual Verification (4 Screenshots + Video 96 Frames)
- **Video liên tục 96 frames:** [p5_3_animation_polish_preview.mp4](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p5_3_animation_polish_preview.mp4) (`540×960`, **12 FPS**, **8.0s**, **96 frames** thực tế, `384,604 bytes`, trung bình `1,405.49 ms/frame` trên SwiftShader CPU).
- **4 Screenshots bắt buộc (`fallbackCount = 0`):**
  1. [01_truoc_khi_quay.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p53/01_truoc_khi_quay.png) (`t=7.00s`, `BoYaw: 2.8753 rad`)
  2. [02_dang_quay_giua_buoc.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p53/02_dang_quay_giua_buoc.png) (`t=7.22s`, `BoYaw: -2.7525 rad` — hướng mặt ra trước quầy, đã khắc phục triệt để lỗi xoay lưng của P5.2!)
  3. [03_sau_khi_quay.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p53/03_sau_khi_quay.png) (`t=7.48s`, `BoYaw: -2.1662 rad`)
  4. [04_thoi_diem_trao_banh.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p53/04_thoi_diem_trao_banh.png) (`t=14.544s`, `CONTACT_OK`)
- **Dữ liệu đo:** [p53_benchmark.json](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p53_benchmark.json)
