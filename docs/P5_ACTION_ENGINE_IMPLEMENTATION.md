# P5 ACTION ENGINE IMPLEMENTATION REPORT (MEOCAM STUDIO)

## 1. Tóm tắt triển khai
Phase 5 đã hoàn thiện **Action Sequence & Physical Interaction Engine (`window.ActionEngine v5.0.0`)**, tích hợp trực tiếp vào `EpisodeEngine` (JSON V2 Validator & Canonical IR), `StageEngine` (`renderStageFrame`), `CharacterFactory` (`dang()` world-space IK), và `AnimalFactory` (navigation + sniff + gaze).

## 2. Danh sách file mới & file sửa
### File tạo mới
- [anime/actions/action_registry.js](file:///d:/meo-cam-anime/anime/actions/action_registry.js)
- [anime/actions/ik_solver.js](file:///d:/meo-cam-anime/anime/actions/ik_solver.js)
- [anime/actions/action_compiler.js](file:///d:/meo-cam-anime/anime/actions/action_compiler.js)
- [anime/actions/action_evaluator.js](file:///d:/meo-cam-anime/anime/actions/action_evaluator.js)
- [anime/actions/index.js](file:///d:/meo-cam-anime/anime/actions/index.js)
- [episodes/khu_pho_bo/vertical_slice_p5_ban_hang.json](file:///d:/meo-cam-anime/episodes/khu_pho_bo/vertical_slice_p5_ban_hang.json)
- [anime/kiem_thu_action.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_action.mjs)
- [anime/kiem_thu_action_visual.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_action_visual.mjs)
- [docs/P5_ACTION_ENGINE_AUDIT.md](file:///d:/meo-cam-anime/docs/P5_ACTION_ENGINE_AUDIT.md)
- [docs/P5_ACTION_ENGINE_DESIGN.md](file:///d:/meo-cam-anime/docs/P5_ACTION_ENGINE_DESIGN.md)
- [docs/screenshots/p5_actions/p5_ban_hang_preview.mp4](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p5_ban_hang_preview.mp4) + 9 PNG screenshots + [benchmark.json](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/benchmark.json)

### File cập nhật
- [anime/phim.html](file:///d:/meo-cam-anime/anime/phim.html): nạp 5 module `anime/actions/` theo đúng thứ tự dependency.
- [anime/compiler/validator.js](file:///d:/meo-cam-anime/anime/compiler/validator.js): mở rộng `ENUMS.action_type` cho các semantic action P5 và cho phép 2 action `arm_hand` chạy song song trên 2 tay khác nhau (`left` vs `right`).
- [anime/compiler/episode_compiler.js](file:///d:/meo-cam-anime/anime/compiler/episode_compiler.js): bảo toàn thêm `receiver_id`, `surface_id`, `interaction`, `placement_position` trong Canonical IR (tương thích ngược 100%).
- [anime/stage/stage_compositor.js](file:///d:/meo-cam-anime/anime/stage/stage_compositor.js): tích hợp `ActionEngine.renderDynamicProps()` trong `renderStageFrame()` dùng chung `S.P.tN` depth occlusion.

## 3. Kết quả kiểm thử tự động (8/8 suites — 249/249 PASS)
| Suite | Lệnh chạy | Kết quả |
|---|---|---|
| **P5 Action Engine** | `node anime/kiem_thu_action.mjs` | **45/45 PASS** |
| Legacy Baseline | `node anime/kiem_thu.mjs` | **31/31 PASS** |
| P1 Episode JSON V2 | `node anime/kiem_thu_v2.mjs` | **32/32 PASS** |
| P2 2.5D Stage Engine | `node anime/kiem_thu_stage.mjs` | **20/20 PASS** |
| P3 Procedural Asset Factory | `node anime/kiem_thu_asset.mjs` | **24/24 PASS** |
| P4A Character Factory | `node anime/kiem_thu_character.mjs` | **17/17 PASS** |
| P4B Animal Engine | `node anime/kiem_thu_animal.mjs` | **38/38 PASS** |
| P4 Combined | `node anime/kiem_thu_character_animal.mjs` | **42/42 PASS** |

## 4. Visual Verification (9 mốc quan trọng + Video 22s MP4)
- **Video kiểm chứng:** [p5_ban_hang_preview.mp4](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/p5_ban_hang_preview.mp4) (`22s`, `540×960`, `377,508 bytes`, ghép từ 22 WebGL2 keyframes liên tục bằng FFmpeg).
- **Determinism:** Render lặp mốc `t = 1.45s` cho PNG **byte-identical (`identicalDataUrl: true`)**.

| # | Mốc thời gian | Screenshot | Action Eval (ms) | Render (ms) |
|---|---|---|---:|---:|
| 1 | `t = 1.45s` (Bo lấy bánh mì) | [01_bo_lay_banh.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/01_bo_lay_banh.png) | 1.8 | 80,255.4 (cold) |
| 2 | `t = 4.30s` (Bánh trên thớt & cắt) | [02_banh_tren_thot.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/02_banh_tren_thot.png) | 1.0 | 112.6 |
| 3 | `t = 7.95s` (Bo cầm cốc & bình trà) | [03_bo_cam_binh_tra.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/03_bo_cam_binh_tra.png) | 0.7 | 4,870.6 |
| 4 | `t = 9.40s` (Rót trà vào cốc) | [04_rot_tra.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/04_rot_tra.png) | 0.6 | 4,704.3 |
| 5 | `t = 14.30s` (Bo trao bánh cho Chú Tư) | [05_bo_trao_banh.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/05_bo_trao_banh.png) | 0.9 | 5,438.0 |
| 6 | `t = 15.10s` (Chú Tư nhận bánh mì) | [06_chu_nhan_banh.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/06_chu_nhan_banh.png) | 0.8 | 3,246.7 |
| 7 | `t = 17.85s` (Chú Tư trao tiền) | [07_chu_trao_tien.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/07_chu_trao_tien.png) | 0.7 | 4,540.3 |
| 8 | `t = 20.40s` (Bo cất tiền vào hộp) | [08_bo_cat_tien.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/08_bo_cat_tien.png) | 0.4 | 353.6 |
| 9 | `t = 16.50s` (Chó Mực ngửi thức ăn) | [09_cho_muc_ngui.png](file:///d:/meo-cam-anime/docs/screenshots/p5_actions/09_cho_muc_ngui.png) | 0.2 | 106.5 |

## 5. Benchmark CPU & WebGL2 (SwiftShader)
- **Action Evaluation (`evaluateActionsAt`):** trung bình **0.24 ms/frame** (`objectState: 0.20 ms`, `transform: 0.00 ms`) — gần như zero-overhead trên CPU.
- **Dynamic VBO uploads:** trung bình **5 uploads/frame** (4 dynamic props + 1 animal).
- **WebGL2 Full-Stage Render (1080×1920, 2 SDF actors + 4 dynamic props + 1 animal + Phong shop):** trung bình **3,992 ms/frame** trên SwiftShader CPU (cold frame đầu compile shader 80s; các frame không đổi pose animal xuống 106–353 ms).

## 6. Hạn chế trung thực & Bước tiếp theo
1. **Mesh fallback ở một số dynamic prop:** Trong `getDynamicPropVertices()`, một vài tham số truyền vào `PAF.registry.buildAsset()` (như `fill_level` không khai báo trong `paramSchema`) khiến `buildAsset()` fallback sang khối hộp đại diện màu nâu; cần chuẩn hóa mapping `paramSchema` cho dynamic props để hiển thị full mesh chi tiết P3 (ổ bánh mì có nhân, bình trà trong suốt).
2. **Chi phí SwiftShader khi render nhiều `VeVat` pass/frame:** Mỗi `VeVat.ve()` gọi `gl.finish()` và render 2 pass riêng (5 uploads = ~3.9s/frame trên CPU). Sẽ gom batch dynamic meshes & loại bỏ `gl.finish()` dư thừa ở **P7 (CPU Renderer Optimization)**.
3. **Camera tự động theo dõi hành động:** Video preview P5 dùng góc máy cố định toàn cảnh quầy để kiểm chứng rõ tương tác; tự động cắt góc máy theo `camera.shots` (close-up tay rót trà, two-shot trao bánh, tracking Chó Mực) sẽ triển khai ở **P6 (Autonomous Camera Director)**.
