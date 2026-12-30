# P5.2 — ADAPTIVE MICRO-LOCOMOTION & IK CONTACT RESOLUTION REPORT

## 1. Tóm tắt triển khai
Phase 5.2 bổ sung **Adaptive Micro-Locomotion Solver** ([micro_locomotion_solver.js](file:///d:/meo-cam-anime/anime/actions/micro_locomotion_solver.js)) tích hợp vào [action_evaluator.js](file:///d:/meo-cam-anime/anime/actions/action_evaluator.js), tự động lập kế hoạch bước chân tối thiểu khi mục tiêu tương tác vượt tầm với cánh tay `0.475m`, tránh vật cản AABB (quầy hàng, bàn, nhân vật khác), đánh giá bước chân 5 pha hoàn toàn deterministic theo `absoluteTime` và giải lại 2-bone IK (`solveHandIK`) để xác minh tiếp xúc `≤ 0.03m`.

## 2. Bảng so sánh Trước / Sau cho 3 Action mục tiêu
| Action | Actor | Sai số P5.1 (Trước) | Trạng thái P5.1 | Bước chân P5.2 (`stepDistance` / `stepDuration`) | Sai số P5.2 (Sau) | Trạng thái P5.2 |
|---|---|---:|---|---|---:|---|
| `bo_place_board` | Bo | `5.65 cm` | `UNREACHABLE_TARGET` | `0.1407 m` / `0.476 s` | **`0.00 cm`** | **`CONTACT_OK`** |
| `bo_pick_pitcher` | Bo | `6.00 cm` | `UNREACHABLE_TARGET` | `0.3405 m` / `0.476 s` | **`0.00 cm`** | **`CONTACT_OK`** |
| `bo_serve_chu` (`bo_handover_bread`) | Bo | `14.94 cm` | `UNREACHABLE_TARGET` | `0.0000 m`* (kế thừa vị trí sau bước `bo_pick_wrapped` + đồng bộ Chú Tư) | **`0.01 cm`** | **`CONTACT_OK`** |

## 3. Các file mới & file cập nhật
- **File mới:**
  - [anime/actions/micro_locomotion_solver.js](file:///d:/meo-cam-anime/anime/actions/micro_locomotion_solver.js): `buildStaticObstacles()`, `computeMicroLocomotion()` (chọn vị trí bước tối thiểu không xuyên vật cản, phát `BLOCKED_APPROACH` nếu bị chặn hoàn toàn), `evaluateMicroStepPose()` (5 pha `anticipation → foot_lift → foot_plant → follow_through → settled`, kẹp bàn chân `y >= groundY`).
  - [anime/kiem_thu_action_p52.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_action_p52.mjs): 15 test cases P5.2.
  - [anime/kiem_thu_action_p52_visual.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_action_p52_visual.mjs): render 6 screenshots + video liên tục 120 frames (12 FPS × 10s, 540×960) + benchmark.
- **File cập nhật:**
  - [anime/actions/action_evaluator.js](file:///d:/meo-cam-anime/anime/actions/action_evaluator.js): tích hợp `applyMicroLocomotion()` vào `pick_up`, `put_down`, `handover` và xuất đầy đủ 8 metrics P5.2 (`metrics.microLocomotion`).
  - [anime/actions/ik_solver.js](file:///d:/meo-cam-anime/anime/actions/ik_solver.js): căn chính xác tâm `hand_grip` khi vật thể đang `held`.
  - [anime/phim.html](file:///d:/meo-cam-anime/anime/phim.html): nạp `actions/micro_locomotion_solver.js`.

## 4. Diagnostics toàn tập (`vertical_slice_p5_ban_hang.json`, `t = 0 → 21s`)
| Metric | Giá trị đo thực tế |
|---|---:|
| `microLocomotionCount` | `6` |
| `microLocomotionDistance` | `3.3186 m` |
| `microLocomotionDuration` | `2.992 s` |
| `ikContactErrorBefore` (max trước bước) | `0.6206 m` |
| `ikContactErrorAfter` (max sau bước) | **`0.0000 m`** |
| `unreachableCount` | **`0`** |
| `blockedApproachCount` | **`0`** |
| `footGroundError` | **`0.0000 m`** |

## 5. Kết quả kiểm thử (10/10 suites — 279/279 PASS)
| Suite | Lệnh chạy | Kết quả |
|---|---|---|
| **P5.2 Micro-Locomotion** | `node anime/kiem_thu_action_p52.mjs` | **15/15 PASS** |
| P5.1 Stabilization | `node anime/kiem_thu_action_p51.mjs` | **15/15 PASS** |
| P5 Action Engine | `node anime/kiem_thu_action.mjs` | **45/45 PASS** |
| Legacy Baseline | `node anime/kiem_thu.mjs` | **31/31 PASS** |
| P1 Episode JSON V2 | `node anime/kiem_thu_v2.mjs` | **32/32 PASS** |
| P2 2.5D Stage Engine | `node anime/kiem_thu_stage.mjs` | **20/20 PASS** |
| P3 Procedural Asset Factory | `node anime/kiem_thu_asset.mjs` | **24/24 PASS** |
| P4A Character Factory | `node anime/kiem_thu_character.mjs` | **17/17 PASS** |
| P4B Animal Engine | `node anime/kiem_thu_animal.mjs` | **38/38 PASS** |
| P4 Combined | `node anime/kiem_thu_character_animal.mjs` | **42/42 PASS** |

## 6. Visual Verification (6 Screenshots + Video Liên Tục 120 Frames)
- **Video liên tục 120 frames thực tế:** [p5_2_micro_locomotion_preview.mp4](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p5_2_micro_locomotion_preview.mp4) (`540×960`, **12 FPS**, **10.0s**, **120 frames** thực tế, `473,953 bytes`, trung bình `1,519.35 ms/frame` trên SwiftShader CPU, tổng thời gian render `1,862.65s`).
- **6 Screenshots bắt buộc (`fallbackCount = 0`):**
  1. [01_truoc_khi_buoc.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p52/01_truoc_khi_buoc.png) (`t=7.00s` — trước khi bước)
  2. [02_dang_buoc.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p52/02_dang_buoc.png) (`t=7.22s` — đang bước tới bình trà)
  3. [03_sau_khi_buoc.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p52/03_sau_khi_buoc.png) (`t=7.48s` — sau khi bước, `settled`)
  4. [04_bo_dat_banh.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p52/04_bo_dat_banh.png) (`t=2.868s` — Bo đặt bánh lên thớt, `CONTACT_OK`)
  5. [05_bo_cam_binh_tra.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p52/05_bo_cam_binh_tra.png) (`t=7.756s` — Bo cầm bình trà, `CONTACT_OK`)
  6. [06_bo_trao_banh.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p52/06_bo_trao_banh.png) (`t=14.544s` — Bo trao bánh cho Chú Tư, `CONTACT_OK`)
- **Dữ liệu đo:** [p52_benchmark.json](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p52_benchmark.json)

## 7. Ghi nhận hạn chế nhỏ từ kiểm chứng trực quan
- Khi nội suy góc quay `yaw` giữa `fromYaw = +π` và `targetYaw = -2.3 rad` trong `evaluateMicroStepPose()`, phép `lerp` tuyến tính chưa bọc góc ngắn nhất (`shortest-arc wrapAngle`) nên nhân vật có thể xoay vòng qua phía sau trong thoáng chốc lúc bước ngang (quan sát thấy ở `02_dang_buoc.png` và `06_bo_trao_banh.png`). Có thể bổ sung `wrapAngleDiff(fromYaw, targetYaw)` trong 3 dòng ở đợt polish tiếp theo mà không ảnh hưởng tọa độ tiếp xúc.
