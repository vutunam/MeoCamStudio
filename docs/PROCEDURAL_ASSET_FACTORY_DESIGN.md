# PROCEDURAL ANIME ASSET FACTORY — KIẾN TRÚC & THIẾT KẾ (PHASE 3)

## 1. Tổng quan kiến trúc

Procedural Anime Asset Factory (`anime/procedural/`, namespace `window.ProceduralAssetFactory`, IIFE) cung cấp hệ thống tạo hình học 3D hoàn toàn bằng code trên nền `Luoi` / `Phong` (WebGL2) — không dùng Three.js, không phụ thuộc Blender/GLTF, không ghép ảnh PNG thay cho hình học chính.

```text
Episode JSON V2 (generator_id, generator_version, geometry_spec, material_spec)
        │
        ▼
Validator (P1) ──▶ Kiểm tra generator_id trong ProceduralAssetRegistry
        │
        ▼
StageBuilder (P2) ──▶ ProceduralAssetFactory.resolveEntityAsset()
        │
        ├──▶ MaterialLibrary (anime palette + shader code M + material cache)
        ├──▶ GeometryLibrary + Generator.buildGeometry(L, params, materials)
        ├──▶ InteractionAnchors (bounds thực + local -> world anchors)
        └──▶ Local Geometry Cache + StageCache (reuse VBO/vertices)
        │
        ▼
appendTransformedGeometry() ──▶ Gộp vào Luoi chung của Phong (2 draw calls static!)
        │
        ▼
WebGL2 Render (Phong + Nguoi3D shared pixel-level depth texture S.P.tN)
```

---

## 2. Cấu trúc module (`anime/procedural/`)

| File | Vai trò |
|---|---|
| [material_library.js](file:///d:/meo-cam-anime/anime/procedural/material_library.js) | `MaterialLibrary`: 31 vật liệu anime chuẩn chia 6 nhóm (Building, Street, Food, Drink, Furniture, Natural), ánh xạ trực tiếp mã cel-shading `M` của `phong.js`, hỗ trợ procedural color variation theo seed và cache vật liệu. |
| [geometry_library.js](file:///d:/meo-cam-anime/anime/procedural/geometry_library.js) | Tạo `Luoi` local, `addCatenaryWire()` (dây điện võng catenary nhiều đoạn), `computeVerticesBounds()` (tính AABB thực từ Float32Array), `appendTransformedGeometry()` (transform đỉnh & shadow boxes từ Local → World). |
| [interaction_anchors.js](file:///d:/meo-cam-anime/anime/procedural/interaction_anchors.js) | Tự động tạo 8 anchor chuẩn (`origin`, `center`, `top`, `bottom`, `front`, `back`, `left`, `right`) từ bounds thực + gộp các anchor chuyên biệt (`counter_top`, `bread_display`, `glass_grip`, `seat_center`, `hand_grip`, `placement_surface`, ...). |
| [registry.js](file:///d:/meo-cam-anime/anime/procedural/registry.js) | `ProceduralAssetRegistry`: đăng ký generator, cấm trùng ID, validate semver & parameters (type/min/max/enum), cache geometry theo `generator_id@version::matRev::paramsHash`, đồng bộ `StageCache`. |
| [generators/architecture.js](file:///d:/meo-cam-anime/anime/procedural/generators/architecture.js) | 4 generator kiến trúc phố Việt Nam (`procedural_house_townhouse_v1`, `procedural_shop_front_v1`, `procedural_door_window_v1`, `procedural_awning_balcony_v1`). |
| [generators/street.js](file:///d:/meo-cam-anime/anime/procedural/generators/street.js) | 5 generator đường phố & cây xanh (`procedural_street_road_v1`, `procedural_utility_pole_v1`, `procedural_street_tree_v1`, `procedural_street_lamp_v1`, `procedural_trash_bin_v1`). |
| [generators/furniture.js](file:///d:/meo-cam-anime/anime/procedural/generators/furniture.js) | 6 generator nội thất quán & nhà (`procedural_banhmi_cart_v1`, `procedural_glass_cabinet_v1`, `procedural_plastic_table_v1`, `procedural_plastic_stool_v1`, `procedural_wood_chair_v1`, `procedural_display_shelf_v1`). |
| [generators/food_drink.js](file:///d:/meo-cam-anime/anime/procedural/generators/food_drink.js) | 5 generator đồ ăn & đồ uống (`procedural_banhmi_v1`, `procedural_food_tray_v1`, `procedural_iced_tea_glass_v1`, `procedural_tea_pitcher_v1`, `procedural_ice_cooler_v1`). |
| [generators/household_vehicles.js](file:///d:/meo-cam-anime/anime/procedural/generators/household_vehicles.js) | 7 generator đồ gia dụng & phương tiện (`procedural_cleaning_cloth_v1`, `procedural_cutting_board_knife_v1`, `procedural_cash_box_v1`, `procedural_menu_board_v1`, `procedural_motorbike_v1`, `procedural_bicycle_v1`, `procedural_push_cart_v1`). |
| [index.js](file:///d:/meo-cam-anime/anime/procedural/index.js) | `resolveEntityAsset()`: phân giải generator từ JSON, báo lỗi tường minh `missing_generator` nếu generator chưa đăng ký và không khai báo fallback. |
| [catalogs/khu_pho_bo.json](file:///d:/meo-cam-anime/anime/procedural/catalogs/khu_pho_bo.json) | Catalog tài sản mẫu cho bối cảnh phố Việt Nam (không chứa kịch bản tập phim). |

---

## 3. Quy ước đăng ký Generator & Khai báo JSON

### Đăng ký một generator mới
```js
ProceduralAssetFactory.registry.register({
  generator_id: 'procedural_example_v1',
  version: '1.0.0',
  category: 'furniture',
  defaultParams: { width: 1.0, color: '#d69c5e' },
  paramSchema: { width: { type: 'number', min: 0.3, max: 3.0 } },
  buildMaterials(params, matLib) { return { wood: matLib.get('wood', { color: params.color }) }; },
  buildGeometry(L, params, M) { /* dùng L.hop / L.tien / L.mem / L.ong / L.mai */ },
  buildAnchors(params, bounds) { return [ProceduralAssetFactory.makeAnchor('hand_grip', 'hand_grip_anchor', { x: 0, y: 0.5, z: 0 })]; }
});
```

### Khai báo trong Episode JSON V2
```json
{
  "prop_id": "quay_banh_mi",
  "name": "Quầy bánh mì của Bo",
  "generator_id": "procedural_banhmi_cart_v1",
  "generator_version": "1.0.0",
  "type": "food_cart",
  "geometry_spec": { "width": 1.48, "depth": 0.64, "counter_height": 0.88, "has_wheels": true, "has_glass_cabinet": true },
  "transform": { "position": { "x": -0.05, "y": 0, "z": 2.85 }, "rotation": { "x": 0, "y": 0, "z": 0 }, "scale": { "x": 1, "y": 1, "z": 1 } }
}
```

### Chính sách Generator Resolution
- **Đã đăng ký trong Registry:** Build geometry + material + bounds thực + local/world anchors, lưu cache và gộp vào `Luoi` của `Phong`.
- **Chưa đăng ký & không khai báo fallback:** Trả về lỗi `missing_generator` tường minh (không âm thầm thay bằng khối hộp).
- **Chưa đăng ký & có `fallback_asset_id` / `allow_fallback: true` / legacy generator:** Định tuyến an toàn qua đường fallback cũ.
