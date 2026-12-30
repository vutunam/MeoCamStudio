# EPISODE JSON V2 — BÁO CÁO TRIỂN KHAI PHA 1

## 1. Tổng quan kiến trúc đã triển khai

Pha 1 xây dựng hoàn chỉnh đường ống **JSON-Driven Compiler** chạy trực tiếp trên nền tảng Vanilla JS + WebGL2 hiện có (không cài Three.js, không tạo renderer mới, không thay đổi `.github/workflows/anime.yml`):

```text
Episode JSON V2 ──▶ Strict Validator ──▶ Episode Compiler ──▶ Canonical Episode IR (v2.0.0)
                                                                      │
                                                                      ▼
Legacy JSON ────┐                                             Timeline Compiler
                ├──▶ docKB() (Legacy Parser) ──▶ dungKB() ──▶ Timeline IR (TL_) ──▶ Director & veKB()
Markdown ───────┘
```

Cả 3 định dạng đầu vào (Episode JSON V2, Legacy JSON wrapper `{ script, nhac, ... }`, Markdown cũ) hội tụ về cùng một cấu trúc `TL_` của Director & Renderer hiện tại.

---

## 2. Danh sách file tạo mới và chỉnh sửa

### File tạo mới
1. [anime/schemas/episode.schema.v2.json](file:///d:/meo-cam-anime/anime/schemas/episode.schema.v2.json) — JSON Schema Draft 2020-12 chính thức cho Episode JSON V2.
2. [anime/compiler/validator.js](file:///d:/meo-cam-anime/anime/compiler/validator.js) — Strict Validator kiểm tra 20+ hạng mục, trả đường dẫn lỗi chính xác (`scenes[0].actions[2].actor_id`), phát hiện xung đột hành động (`CONFLICTING_ACTION`) và cảnh báo `GENERATOR_NOT_YET_IMPLEMENTED` không chặn biên dịch IR.
3. [anime/compiler/episode_compiler.js](file:///d:/meo-cam-anime/anime/compiler/episode_compiler.js) — Compiler độc lập hoàn toàn với Markdown/`docKB()`, biên dịch sang **Canonical Episode IR (`canonical_ir_version: "2.0.0"`)** thuần dữ liệu JSON (không chứa WebGL/DOM/Canvas), tính thời gian tuyệt đối (`abs_start_time`/`abs_end_time`), phân loại `parallel`/`sequential_dependency`/`state_dependent`/`interrupted`, tính `bounds` 3D và `continuity` snapshots.
4. [anime/compiler/timeline_compiler.js](file:///d:/meo-cam-anime/anime/compiler/timeline_compiler.js) — Chuyển đổi Canonical Episode IR → `kb` (tương thích `lam_phim.py` / TTS) và `TL_` (tương thích `veKB()`, `mayQuay()`, `dien_()`, `tuThe()`, `timDuongDi()`, `taoQuanLyVat()`, `PHAN_K()`, `kiemTraAnToanToanPhim916()`).
5. [anime/compiler/index.js](file:///d:/meo-cam-anime/anime/compiler/index.js) — Entrypoint thống nhất (`detectInputFormat`, `compileInput`) phân biệt chính xác 3 định dạng đầu vào.
6. [episodes/khu_pho_bo/ep_001_ong_chu_goi_bo.json](file:///d:/meo-cam-anime/episodes/khu_pho_bo/ep_001_ong_chu_goi_bo.json) — Pilot fixture *"Ông chú gọi Bo"* (2 scenes: `quan_bo`, `dau_ngo`; nhân vật `bo_sinh_vien`, `chu_xe_om`; động vật `cho_muc`; 6 đạo cụ; hành động tuần tự + song song; narration + offscreen_dialogue + direct_dialogue; 5 camera shots).
7. [anime/kiem_thu_v2.mjs](file:///d:/meo-cam-anime/anime/kiem_thu_v2.mjs) — Bộ test tự động 32 case cho Episode JSON V2 và runtime Director.

### File chỉnh sửa (tối thiểu, tương thích ngược 100%)
1. [anime/phim.html](file:///d:/meo-cam-anime/anime/phim.html) — Nạp tuần tự 4 script `compiler/validator.js`, `compiler/episode_compiler.js`, `compiler/timeline_compiler.js`, `compiler/index.js` theo đúng quy ước IIFE / namespace `window.EpisodeEngine`.
2. [anime/may.js](file:///d:/meo-cam-anime/anime/may.js) — Lưu bản gốc `_docKBLegacy`, cập nhật `docKB()` nhận diện Episode JSON V2 & Legacy JSON wrapper trước khi vào parser Markdown; `dungKB()` định tuyến `kb.isEpisodeV2` sang `EpisodeEngine.compileIRToTimeline()`.
3. [anime/lam_phim.py](file:///d:/meo-cam-anime/anime/lam_phim.py) — Cập nhật `doc_job()` nhận diện file Episode JSON V2 (`schema_version` dạng `2.x.x`) giữ nguyên chuỗi JSON để truyền vào `docKB()` mà không phá vỡ Legacy JSON wrapper.

---

## 3. Public API (`window.EpisodeEngine`)

| API | Module | Chức năng |
|---|---|---|
| `EpisodeEngine.validateEpisodeV2(input, opts)` | `validator.js` | Kiểm tra chặt JSON/Object, trả `{ ok, errors, warnings, issues, parsed }`. Hỗ trợ `opts.seenEpisodeIds`. |
| `EpisodeEngine.compileEpisodeV2(input, opts)` | `episode_compiler.js` | Validate + biên dịch sang `{ ok, validation, canonicalIR }`. |
| `EpisodeEngine.compileIRToDirectorKB(canonicalIR, validation)` | `timeline_compiler.js` | Tạo đối tượng `kb` cho TTS & Director. |
| `EpisodeEngine.compileIRToTimeline(canonicalIR, dai, wordTimings)` | `timeline_compiler.js` | Tạo `TL_` tương thích trực tiếp `veKB()` và `mayQuay()`. |
| `EpisodeEngine.detectInputFormat(input)` | `index.js` | Phân loại `episode_v2` / `legacy_json` / `markdown` / `invalid_json`. |
| `EpisodeEngine.compileInput(input, opts)` | `index.js` | Entrypoint 1 cửa cho mọi định dạng đầu vào. |

---

## 4. Kết quả kiểm thử thực tế

### Các lệnh đã chạy thành công (Node v25.0.0 trên Windows)
1. **`node anime/kiem_thu_v2.mjs`** → **PASS 32/32**:
   - Đủ 31/31 test case bắt buộc (Valid JSON, Invalid JSON syntax, Invalid schema version, Missing required field, Invalid data type, Duplicate episode ID, Duplicate character ID, Invalid character/animal/prop/location/action actor/action target/camera target/speaker ref, Negative duration, Invalid time, Invalid transform, Valid parallel actions, Invalid conflicting action, Narration lip-sync disabled, Direct dialogue lip-sync enabled, Offscreen dialogue, Future generator warning, Canonical IR v2.0.0 pure data, Timeline IR, Absolute timeline conversion, Determinism, Legacy JSON compatibility, Markdown compatibility, Full pilot fixture compilation) + schema validation check.
   - Bao gồm **Director runtime verification**: gọi thực tế `mayQuay()`, `dien_()`, `tuThe()` trên `TL_` của pilot fixture tại 6 mốc thời gian xuyên suốt 2 scene.
2. **`node anime/kiem_thu.mjs`** → **PASS 31/31**:
   - Giữ nguyên 100% file test cũ không sửa đổi; toàn bộ 31/31 test legacy (World, Location, 4 script mẫu cũ, Test A–E, Karaoke, Thumbnail, 9:16 Cinema, Pathfinding, Env state, IR parity) đều PASS.

### Các test chưa chạy được trên máy local
- **`anime/kiem_thu_python.py`** và **`anime/kiem_thu_render.py`**: **Chưa chạy được** vì máy Windows local không cài Python 3 / Playwright / numpy (chỉ có Node v25.0.0, FFmpeg, Chrome). Pipeline Python sẽ được kiểm chứng khi chạy trên runner GitHub Actions (Linux + Python + Playwright).

---

## 5. Hạn chế còn tồn tại trong phạm vi Pha 1 (dự kiến giải quyết ở P2–P8)

- **Animal & Procedural Asset Generators:** Các `generator_id` tương lai (`procedural_quadruped_v2`, `procedural_prop_v2`, `procedural_neighborhood_v2`, `procedural_shop_v2`) hiện được validator đánh dấu cảnh báo `GENERATOR_NOT_YET_IMPLEMENTED`; renderer hiện tại chỉ render qua `fallback_asset_id` / `fallback_location_id` (động vật chưa có Animal Rig & mesh 3D).
- **Stage 2.5D Occlusion:** `TL_.stageLayers`, `TL_.worldProps`, `TL_.animals` đã mang đầy đủ tọa độ `X/Y/Z` và `bounds`, nhưng renderer hiện tại chưa dùng depth-sort 2.5D đầy đủ giữa vật thể tiền cảnh và nhân vật (thuộc Pha 2).
- **Action Sequence Engine:** `TL_` đã giữ nguyên hành động song song và mốc thời gian tuyệt đối, nhưng blending phức tạp giữa nhiều hành động vật lý/tương tác tay-đạo cụ theo `interaction_points` sẽ được nâng cấp ở Pha 5.
