# EPISODE JSON V2 — SPECIFICATION (Schema `2.0.0`)

- **Schema chính thức:** [anime/schemas/episode.schema.v2.json](file:///d:/meo-cam-anime/anime/schemas/episode.schema.v2.json) (JSON Schema Draft 2020-12)
- **Pilot fixture:** [episodes/khu_pho_bo/ep_001_ong_chu_goi_bo.json](file:///d:/meo-cam-anime/episodes/khu_pho_bo/ep_001_ong_chu_goi_bo.json)
- **Hệ tọa độ chuẩn (World Coordinate System):**
  - `x`: trục ngang (phải dương, đơn vị mét).
  - `y`: trục cao (sàn = `0`, lên trên dương).
  - `z`: trục chiều sâu (ra xa camera dương).
  - Trùng khớp với hệ tọa độ gốc của `Nguoi3D`, `Phong`, `THE_GIOI`, `may.js` nên không đảo trục.

---

## 1. Cấu trúc cấp cao (Top-Level)

| Trường | Bắt buộc | Kiểu | Mô tả |
|---|---|---|---|
| `schema_version` | Có | `string` (`^2\.\d+\.\d+$`) | Phiên bản schema (`"2.0.0"`). |
| `episode_id` | Có | `string` | ID duy nhất của tập phim (VD: `"kpb_001"`). |
| `series_id` | Có | `string` | ID series (VD: `"khu_pho_bo"`). |
| `title` | Có | `string` | Tiêu đề tập phim. |
| `metadata` | Có | `object` | Thời lượng, FPS, độ phân giải, seed, `quality_profile`, `coordinate_system`. |
| `world` | Có | `object` | Thế giới, danh sách địa điểm (`locations`), thời gian, thời tiết, ánh sáng. |
| `assets` | Có | `object` | Khai báo `characters`, `animals`, `props`, `environments`. |
| `cast` | Có | `array` | Phân vai, người kể chuyện (`is_narrator`), vị trí & đạo cụ khởi đầu. |
| `scenes` | Có | `array` | Danh sách cảnh với không gian 2.5D, hành động, thoại, camera, chuyển cảnh. |
| `audio` | Không | `object` | Nhạc nền, âm lượng, ambience, giọng kể mặc định. |
| `subtitles` | Không | `object` | Cấu hình phụ đề karaoke (`enabled`, `style`, `safe_y`). |

---

## 2. Chi tiết các khối chính

### 2.1. `metadata`
- Bắt buộc: `duration > 0`, `fps` (`1..120`), `resolution: { width, height }`, `seed` (số nguyên), `quality_profile` (`preview | production | ultra`).
- Tùy chọn: `description`, `language` (mặc định `"vi"`), `style`, `coordinate_system`.

### 2.2. `world` & `locations`
- `world_id`, `initial_location` (phải khớp 1 `location_id` trong `locations`), `time_of_day` (`morning | noon | afternoon | evening | night | indoor_day | indoor_night`), `weather` (`sunny | cloudy | rainy | windy | foggy | clear`).
- Mỗi phần tử trong `world.locations`:
  - `location_id`, `name`, `outdoor`, `fallback_location_id` (tùy chọn cho Pha 1).
  - `transform: { position, rotation, scale }`, `dimensions: { width, height, depth }`.
  - `anchors[]`: gồm `anchor_id`, `type` (`standing_anchor | sitting_anchor | entrance_anchor | exit_anchor | interaction_anchor | hand_grip_anchor | object_target_anchor | camera_anchor`), `transform`.
  - `entrances[]`, `exits[]`, `connected_locations[]`.

### 2.3. `assets`
Mọi asset khai báo `generator_id` (`^[a-z][a-z0-9_.-]{1,63}$`) và `generator_version` (`semver`).
- **`characters[]`:** `character_id`, `name`, `generator_id`, `generator_version`, `fallback_asset_id`, `appearance`, `body`, `face`, `hair`, `eyes`, `outfit`, `accessories`, `dimensions`, `voice`, `animation_profile`, `default_transform`.
  - *Quy ước:* Nhân vật Bo dùng ID `bo_sinh_vien` (không ghi đè ID `bo` cũ trong `anime/vai.js`).
- **`animals[]`:** `animal_id`, `species` (`dog | cat | chicken | bird`), `generator_id`, `appearance`, `scale`, `animation_profile`, `behavior`, `default_transform`, `interaction_points`.
- **`props[]`:** `prop_id`, `type`, `generator_id`, `generator_version`, `geometry_spec`, `material_spec`, `dimensions`, `transform`, `interaction_points`, `grip_points`, `state`.
- **`environments[]`:** Hỗ trợ cấu trúc phân cấp đệ quy `children[]`, gồm `environment_id`, `category` (`background | neighborhood | building | room | street | shop | furniture | decoration | vegetation`), `generator_id`, `parameters`, `transform`, `dimensions`, `anchors`, `material`.

### 2.4. `scenes[]` và 2.5D Stage Data
- `scene_id`, `location_id`, `duration > 0`, `time_of_day`.
- `stage: { background[], interaction_stage[], foreground[] }` — metadata phân tầng staging (không thay thế tọa độ `z` thực).
- `actors[]`: `character_id`, `anchor_id`, `transform`, `emotion`, `offscreen`, `props[]`.
- `props[]`: `prop_id`, `anchor_id`, `transform`, `owner_id`, `layer_role`, `state`.
- `animals[]`: `animal_id`, `anchor_id`, `transform`, `behavior`.

### 2.5. `actions[]` (Tuần tự & Song song)
- `action_id`, `actor_id` (nhân vật hoặc động vật), `action_type` (`idle | move | walk | run | turn | sit | stand | gesture | clean | pickup | place | handover | use | interact | look_at | react | scale | sniff | bark | enter | exit | wave | stop`).
- `start_time` (giây tương đối trong scene, `0 <= start_time < scene.duration`), `duration > 0`.
- `channel` (`full_body | locomotion | torso | arm_hand | head_gaze | face_mouth`), `priority`, `target_id`, `prop_id`, `interaction_point`, `destination`, `animation`, `emotion`.
- Quan hệ hành động:
  - `depends_on[]`: hành động chỉ được bắt đầu sau khi các dependency kết thúc (`sequential_dependency`).
  - `preconditions[]`: ràng buộc trạng thái (`state_dependent`).
  - `interrupts[]`: cho phép ngắt một hành động đang chạy cùng actor/channel (`interrupted`).
  - `resulting_state`: cập nhật continuity sau hành động.
- **Quy tắc song song vs xung đột:**
  - Khác `actor_id` hoặc cùng `actor_id` nhưng khác `channel` (không phải `full_body`): hợp lệ (`is_parallel: true`, lưu `parallel_with[]`).
  - Cùng `actor_id` và trùng `channel` (hoặc 1 trong 2 là `full_body`) chồng thời gian mà không khai báo `interrupts`: báo lỗi `CONFLICTING_ACTION`.

### 2.6. `dialogue[]` (4 loại bắt buộc)
| `type` | Lip-sync mặc định (`lip_sync_mode: "auto"`) | Hành vi |
|---|---|---|
| `narration` | **TẮT** (`false`) | Voice-over người kể, nhân vật vẫn diễn bình thường, không nhép miệng. |
| `internal_monologue` | **TẮT** (`false`) | Độc thoại nội tâm, không nhép miệng. |
| `direct_dialogue` | **BẬT** (`true`) | Thoại trực tiếp trên khung hình, kích hoạt `p.noi` lip-sync. |
| `offscreen_dialogue` | **BẬT** (`true`) | Thoại từ ngoài khung hình, giữ nguyên vị trí `offscreen`, phát audio & phụ đề. |

### 2.7. `camera.shots[]`
Hỗ trợ đủ 14 `shot_type`: `wide`, `establishing`, `medium`, `close_up`, `extreme_close_up`, `two_shot`, `over_the_shoulder`, `reaction`, `tracking`, `insert`, `follow`, `dolly`, `pan`, `tilt`.
Mỗi shot hỗ trợ `shot_id`, `shot_type`, `target`, `tracking_target`, `position`, `rotation`, `direction`, `focal_length`, `field_of_view`, `start_time`, `duration`, `movement`, `transition`, `camera_anchor`.

---

## 3. Ví dụ tối giản hợp lệ

```json
{
  "schema_version": "2.0.0",
  "episode_id": "demo_001",
  "series_id": "khu_pho_bo",
  "title": "Ví dụ tối giản",
  "metadata": {
    "duration": 10,
    "fps": 30,
    "resolution": { "width": 1080, "height": 1920 },
    "seed": 1001,
    "quality_profile": "production"
  },
  "world": {
    "world_id": "bo_neighborhood",
    "initial_location": "quan_bo",
    "time_of_day": "morning",
    "weather": "sunny",
    "locations": [
      { "location_id": "quan_bo", "name": "Quán Bo", "outdoor": true, "fallback_location_id": "quan_tra_da" }
    ]
  },
  "assets": {
    "characters": [
      { "character_id": "bo_sinh_vien", "name": "Bo", "generator_id": "sdf_humanoid_v1", "generator_version": "1.0.0", "fallback_asset_id": "nam_lam" }
    ],
    "animals": [],
    "props": [],
    "environments": []
  },
  "cast": [{ "character_id": "bo_sinh_vien", "role": "protagonist", "is_narrator": true, "initial_location": "quan_bo" }],
  "scenes": [
    {
      "scene_id": "scene_001",
      "location_id": "quan_bo",
      "duration": 10,
      "actors": [{ "character_id": "bo_sinh_vien" }],
      "actions": [{ "action_id": "a1", "actor_id": "bo_sinh_vien", "action_type": "idle", "start_time": 0, "duration": 4 }],
      "dialogue": [{ "dialogue_id": "d1", "type": "narration", "speaker_id": "bo_sinh_vien", "text": "Một buổi sáng đẹp trời.", "start_time": 0.5, "duration": 2.5 }],
      "camera": { "shots": [{ "shot_id": "s1", "shot_type": "establishing", "target": "bo_sinh_vien", "start_time": 0, "duration": 10 }] }
    }
  ]
}
```
