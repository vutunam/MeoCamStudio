# P5 AUDIT — HỆ THỐNG INTERACTION HIỆN TẠI (MEOCAM STUDIO)

## 1. Thành phần đã có & tái sử dụng trực tiếp
1. **7 lớp animation (`ANIM_LAYERS`)** trong [dien_vien.js](file:///d:/meo-cam-anime/anime/dien_vien.js): `locomotion (10)`, `full_body (20)`, `torso (30)`, `arm_hand (40)`, `head_gaze (50)`, `face_mouth (60)`, `secondary (70)` cùng `tuThe()` và `phaHanhDong()` (5 pha: anticipation → execution → contact → follow → recovery).
2. **Skeleton 17 khớp & 2-bone IK** trong [nguoi3d.js](file:///d:/meo-cam-anime/anime/nguoi3d.js):
   - `dang(p)` trả về 17 khớp `J[0..16]` (`J[5]` cổ tay trái, `J[8]` cổ tay phải), hỗ trợ trực tiếp `ikT` / `ikP` ở **world space** khi phần tử thứ 7 là `1` (`[wx, wy, wz, px, py, pz, 1]`).
   - `kiemTraTamVoi(V, T, 0.25, 0.225)` trả `{ reachable, dist, maxReach: 0.475, clampedTarget }` (có tính `sc` khi đổi world→local).
3. **Anchors nhân vật & động vật:**
   - `CharacterFactory.computeCharacterAnchors()` ([character_factory.js](file:///d:/meo-cam-anime/anime/characters/character_factory.js)): `hand_left`, `hand_right`, `head`, `face`, `feet`, `body_center`.
   - `AnimalFactory.computeAnimalAnchors()` ([animal_factory.js](file:///d:/meo-cam-anime/anime/animals/animal_factory.js)): 10 anchors Quadruped (`nose`, `mouth`, `head`, `back`, `tail`, 4 paws, `ground_contact`), 8 anchors Avian.
   - `ProceduralAssetFactory` ([interaction_anchors.js](file:///d:/meo-cam-anime/anime/procedural/interaction_anchors.js)): local→world anchor cho 27 generators (gồm `glass_grip`, `counter_top`, `bread_display`, `seat_center`, ...).
4. **Prop Ownership & Kinematic Motion** trong [cam_tay.js](file:///d:/meo-cam-anime/anime/cam_tay.js):
   - `taoQuanLyVat()`: state machine sở hữu đơn (`ganSoHuu`, `thaSoHuu`, `chuyenGiao`, `hoanTatChuyenGiao`, `huyChuyenGiao`, `kiemTraToanVen`).
   - `vatChuyenDong()`: quỹ đạo deterministic `throw`, `fall`, `bounce`, `slide`.
   - `VeVat.ve(cam, vertices, f, fn, { nguoi, phong, B, vien })`: render bất kỳ lưới `Float32Array` nào với transform `f(p)` / `fn(n)` và pixel-level occlusion qua `S.P.tN`.
5. **Pathfinding:** `timDuongDi()` trong [the_gioi.js](file:///d:/meo-cam-anime/anime/the_gioi.js) và `AnimalFactory.registry.evaluateNavigation()`.
6. **Stage Compositor:** `StageEngine.renderStageFrame()` ([stage_compositor.js](file:///d:/meo-cam-anime/anime/stage/stage_compositor.js)) đã render `Phong` + `Nguoi3D` + `AnimalFactory` trong cùng WebGL2 context `KN.N.g`.

## 2. Khoảng trống cần giải quyết ở P5
1. **Chưa có Action Registry & Semantic Templates:** Các hành động phức tạp (`pick_up`, `put_down`, `handover`, `pour_drink`, `prepare_food`, `cut`, `wrap_food`, `pay`, `sniff_target`) chưa được phân rã tự động thành phase timeline có thể tái sử dụng.
2. **Chưa có Absolute-time Action Evaluator:** `taoQuanLyVat()` hiện có dạng stateful (gọi theo thứ tự sự kiện), chưa có lớp đánh giá thuần theo `absoluteTime` để đảm bảo **chunk-safe determinism** và **scene continuity** tự động.
3. **Chưa nối IK world-space vào đạo cụ procedural P3:** `veCam()` hiện chỉ vẽ đạo cụ `VAT` cũ; chưa có `Dynamic Prop Renderer` trong `StageEngine.renderStageFrame()` để vẽ các đạo cụ P3 di động (bánh mì, cốc trà, bình trà, dao, tiền) theo world transform từ `ActionEngine` (di chuyển theo tay khi `held`, đứng yên tại placement anchor khi `placed`, xoay nghiêng khi `pour_drink`).
4. **Chưa có Multi-actor Handover Synchronization & Conflict Diagnostics:** Chưa có session đồng bộ giver/receiver (tiếp xúc tay tại thời điểm chuyển giao, kiểm tra tầm với, không nhân đôi/biến mất vật thể, xử lý interrupt).
5. **Chưa có Animal Target Coordinator:** Chưa có lớp nối trực tiếp target anchor (ví dụ `banh_mi_nhan` / `bo_sinh_vien`) vào `AnimalFactory` (navigation + gaze + sniff + react) theo timeline chung của Episode JSON V2.
