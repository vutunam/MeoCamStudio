# PROCEDURAL ANIME ASSET FACTORY — BÁO CÁO TRIỂN KHAI PHA 3

## 1. Tổng quan triển khai

Pha 3 xây dựng hoàn chỉnh hệ thống **Procedural Anime Asset Factory** (`anime/procedural/`, namespace `window.ProceduralAssetFactory`, IIFE) trên nền `Luoi` / `Phong` / `Nguoi3D` / `StageEngine` hiện có (không dùng Three.js, không phụ thuộc Blender/GLTF, không thay đổi `.github/workflows/anime.yml`).

- **Tổng số generator đã đăng ký:** **27 procedural generators** thuộc 8 nhóm:
  - **Architecture (4):** `procedural_house_townhouse_v1`, `procedural_shop_front_v1`, `procedural_door_window_v1`, `procedural_awning_balcony_v1`
  - **Street & Vegetation (5):** `procedural_street_road_v1`, `procedural_utility_pole_v1` (có dây điện võng catenary), `procedural_street_tree_v1`, `procedural_street_lamp_v1`, `procedural_trash_bin_v1`
  - **Furniture (6):** `procedural_banhmi_cart_v1`, `procedural_glass_cabinet_v1`, `procedural_plastic_table_v1`, `procedural_plastic_stool_v1`, `procedural_wood_chair_v1`, `procedural_display_shelf_v1`
  - **Food & Drink (5):** `procedural_banhmi_v1` (4 trạng thái `whole`/`sliced`/`stuffed`/`wrapped`), `procedural_food_tray_v1`, `procedural_iced_tea_glass_v1` (đáy ly, nước trà, đá viên, ống hút), `procedural_tea_pitcher_v1`, `procedural_ice_cooler_v1`
  - **Household (4):** `procedural_cleaning_cloth_v1`, `procedural_cutting_board_knife_v1`, `procedural_cash_box_v1`, `procedural_menu_board_v1`
  - **Vehicles (3):** `procedural_motorbike_v1`, `procedural_bicycle_v1`, `procedural_push_cart_v1`

---

## 2. Danh sách file tạo mới & chỉnh sửa

### File tạo mới
1. [anime/procedural/material_library.js](file:///d:/meo-cam-anime/anime/procedural/material_library.js) — 31 vật liệu anime palette + cel-shading shader code + variation + material cache.
2. [anime/procedural/geometry_library.js](file:///d:/meo-cam-anime/anime/procedural/geometry_library.js) — `createLocalLuoi`, `addCatenaryWire`, `computeVerticesBounds`, `appendTransformedGeometry`.
3. [anime/procedural/interaction_anchors.js](file:///d:/meo-cam-anime/anime/procedural/interaction_anchors.js) — 8 standard bounds anchors + custom interaction/grip anchors + `transformAnchorsToWorld`.
4. [anime/procedural/registry.js](file:///d:/meo-cam-anime/anime/procedural/registry.js) — `ProceduralAssetRegistry` (validate semver/params, cấm trùng ID, geometry cache tích hợp `StageCache`).
5. [anime/procedural/generators/architecture.js](file:///d:/meo-cam-anime/anime/procedural/generators/architecture.js)
6. [anime/procedural/generators/street.js](file:///d:/meo-cam-anime/anime/procedural/generators/street.js)
7. [anime/procedural/generators/furniture.js](file:///d:/meo-cam-anime/anime/procedural/generators/furniture.js)
8. [anime/procedural/generators/food_drink.js](file:///d:/meo-cam-anime/anime/procedural/generators/food_drink.js)
9. [anime/procedural/generators/household_vehicles.js](file:///d:/meo-cam-anime/anime/procedural/generators/household_vehicles.js)
10. [anime/procedural/index.js](file:///d:/meo-cam-anime/anime/procedural/index.js) — `resolveEntityAsset()` (báo lỗi rõ `missing_generator` thay vì âm thầm fallback khối hộp).
11. [anime/procedural/catalogs/khu_pho_bo.json](file:///d:/meo-cam-anime/anime/procedural/catalogs/khu_pho_bo.json) — Catalog tài sản mẫu cho khu phố Việt Nam.
12. [episodes/khu_pho_bo/vertical_slice_quan_bo_p3.json](file:///d:/meo-cam-anime/episodes/khu_pho_bo/vertical_slice_quan_bo_p3.json) — Vertical Slice Quán Bo P3 (100% procedural generators, 0 khối hộp mặc định).
13. [anime/kiem_thu_asset.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_asset.mjs) — Bộ test tự động 24 case cho Procedural Asset Factory.
14. [anime/kiem_thu_asset_visual.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_asset_visual.mjs) — Script render & benchmark 4 góc camera WebGL2 bằng Headless Chrome SwiftShader.

### File chỉnh sửa (tương thích ngược 100%)
1. [anime/compiler/validator.js](file:///d:/meo-cam-anime/anime/compiler/validator.js) — Nhận diện tất cả generator đã đăng ký trong `ProceduralAssetFactory.registry`.
2. [anime/stage/stage_builder.js](file:///d:/meo-cam-anime/anime/stage/stage_builder.js) — Tự động giải quyết generator P3 cho `environment`/`prop`, đồng bộ bounds & world anchors, và gọi `appendTransformedGeometry()` vào `Luoi` chung.
3. [anime/phim.html](file:///d:/meo-cam-anime/anime/phim.html) — Nạp 10 script `procedural/*.js` trước `compiler/` và `stage/`.

---

## 3. Kết quả kiểm thử tự động (107/107 PASS)

- `node anime/kiem_thu_asset.mjs`: **PASS 24/24**
- `node anime/kiem_thu_stage.mjs`: **PASS 20/20**
- `node anime/kiem_thu_v2.mjs`: **PASS 32/32**
- `node anime/kiem_thu.mjs`: **PASS 31/31**

---

## 4. Screenshot kiểm chứng WebGL2 thực tế (Vertical Slice Quán Bo P3)

Chạy bằng `node anime/kiem_thu_asset_visual.mjs` (Chrome Headless + SwiftShader WebGL2, 1080×1920):

| Góc camera | Nội dung xác minh | Ảnh chụp WebGL2 |
|---|---|---|
| **Góc 1 — Toàn cảnh khu phố** | Nhà phố 2 tầng (ban công lan can), mặt tiền quán Bo (mái hiên sọc xanh trắng, biển hiệu + 3 đèn), đường phố + bó vỉa, cột điện + dây điện catenary, cây xanh, xe máy đỏ, quầy bánh mì, bàn ghế trà đá, Bo & Chú Tư. | [p3_01_wide_street.png](file:///d:/meo-cam-anime/docs/screenshots/p3_quan_bo/p3_01_wide_street.png) |
| **Góc 2 — Trung Bo sau quầy** | Bo đứng sau quầy bánh mì & tủ kính, pixel-level occlusion cắt sắc nét qua tủ kính và đạo cụ trên mặt quầy. | [p3_02_medium_bo_counter.png](file:///d:/meo-cam-anime/docs/screenshots/p3_quan_bo/p3_02_medium_bo_counter.png) |
| **Góc 3 — Cận đồ ăn & đồ uống** | Chi tiết ổ bánh mì có nhân thịt/rau/ớt, thớt gỗ + dao thép, khay nguyên liệu, khăn lau xanh, ly trà đá thủy tinh. | [p3_03_closeup_food_drink.png](file:///d:/meo-cam-anime/docs/screenshots/p3_quan_bo/p3_03_closeup_food_drink.png) |
| **Góc 4 — Ngang Bo & Chú Tư** | Tương quan không gian giữa Bo sau quầy và Chú Tư cạnh bàn trà đá, bình trà có quai & 2 ghế nhựa xanh/đỏ. | [p3_04_two_actors_interaction.png](file:///d:/meo-cam-anime/docs/screenshots/p3_quan_bo/p3_04_two_actors_interaction.png) |

---

## 5. Benchmark CPU thực tế (19 Procedural Assets + 2 Nhân vật, 1080×1920)

| Chỉ số | Giá trị đo thực tế |
|---|---|
| Số đối tượng sân khấu (`objects`) | 21 (19 procedural static + 2 dynamic actors) |
| Tổng số đỉnh / tam giác (`mesh_vertices` / `triangles`) | **92,040 vertices / ~30,680 triangles** (~4.42 MB VBO) |
| Số draw calls / frame | **8** (tất cả 19 static procedural assets gộp chung 1 static VBO → chỉ 2 draw calls cho toàn bộ môi trường!) |
| Số framebuffer | **3** (không tăng thêm so với P2) |
| Tổng thời gian dựng 18 assets trong Registry (`total_build_ms`) | **171 ms** (cache reuse 100% cho `coc_tra_da_2` trùng tham số `coc_tra_da_1`) |
| Thời gian dựng Stage + upload VAO lần đầu (`build_ms`) | **132.7 ms** |
| Thời gian render mỗi frame sau warm-up (`render_ms`) | **22.6 ms – 99.0 ms** (trung bình ~52 ms trên CPU SwiftShader ở 1080×1920) |
| Material cache | 48 cached materials, 15 cache hits |

---

## 6. Giới hạn còn tồn tại (thuộc P4–P7)

- **Biển hiệu chữ động (Canvas Atlas text):** Mặt tiền quán & nhà phố hiện dựng khung biển hiệu 3D nổi sạch đẹp nhưng chưa ghi chữ động theo `parameters.sign_text` lên texture atlas (có thể bổ sung khi mở rộng shader atlas ở P7).
- **Độ trong suốt kính thật (Alpha blending):** Tủ kính & ly thủy tinh đang dùng shader opaque cel-shading của `Phong` để đảm bảo ghi depth chính xác vào `S.P.tN`; chưa có pass kính bán trong suốt riêng (transparent pass sẽ xem xét ở P7 nếu cần).
- **Character & Animal Generators:** Chưa triển khai Character Factory nâng cao cho Bo và Animal Rig cho chó/mèo/gà/chim (thuộc P4).
