# BÁO CÁO AUDIT SOURCE CODE — MEOCAM STUDIO

> **Ngày audit:** 2026-12-30  
> **Mục tiêu:** Đánh giá toàn bộ codebase hiện tại làm cơ sở nâng cấp thành hệ thống **JSON-Driven Procedural Anime 3D Rendering Engine** (series đầu tiên: *"Ở khu phố này..."* với nhân vật chính **Bo**).  
> **Phạm vi:** Chỉ đọc mã nguồn và chạy test logic cục bộ — không sửa đổi source code, không thay đổi workflow, không cài thư viện.

---

## 1. Tổng quan kiến trúc hiện tại

MeoCamStudio hiện là một **single-engine procedural 3D anime pipeline** thuần **Vanilla JS (WebGL2 + Canvas 2D)** kết hợp **Python + Playwright (Chromium headless) + VieNeu-TTS / faster-whisper + FFmpeg**, chạy song song theo chunk trên **GitHub Actions** (`ubuntu-latest`), khóa cứng định dạng dọc **9:16 (`1080×1920`)**.

### Trả lời trực tiếp các câu hỏi kỹ thuật (A – F)

#### A. INPUT VÀ JSON
- **Điểm nhận đầu vào:**
  - GitHub Actions: `.github/workflows/anime.yml` (`workflow_dispatch` inputs: `job_id`, `job`, `quality_profile`, `max_parallel`).
  - CLI Python: `doc_job()` trong `anime/lam_phim.py` đọc file `.json` hoặc file kịch bản `.txt`/`.md`.
- **Cấu trúc JSON hiện tại:** Chỉ là **wrapper phẳng** `{ "script": "<chuỗi Markdown>", "nhac": "...", "giong_ke": "...", "che": "...", "quality_profile": "...", "thumbnail": {...} }`.
- **JSON có mô tả scene trực tiếp không?** **Không.** JSON hiện tại chỉ bọc nguyên văn kịch bản Markdown/text trong trường `script`. Toàn bộ scene, thoại, hành động, góc máy vẫn được parse từ chuỗi Markdown bằng `docKB()` trong `anime/may.js`.
- **Cách hoạt động của Parser:** `docKB(s, o)` (`anime/may.js`) duyệt từng dòng text bằng regex (`LENH`), hỗ trợ tự chia truyện thường (`tuChia()`), bóc tách lệnh tự vẽ (`docVe()` trong `anime/ve_them.js`), rồi biên dịch thành **Typed Story IR** qua `bienDichIR()` và kiểm định qua `kiemDinhKB()` trong `anime/cau_hinh.js`.
- **Story IR & Timeline IR:**
  - **Đã có Story IR (`schema_version: "1.0.0"`):** `bienDichIR()` và `chuanHoaKichBanChoDaoDien()` trong `anime/cau_hinh.js`. Tuy nhiên, `dungKB()` vẫn phụ thuộc cấu trúc `kb` gốc từ `docKB()` (chưa nhận JSON Scene/IR trực tiếp bỏ qua Markdown).
  - **Đã có Timeline IR:** `dungKB(kb, dai, wordTimings)` trong `anime/may.js` trả về đối tượng `TL_` (`{ canh, shots, noi, am, phude, luat, interactionIssues, T }`) hoàn toàn deterministic.

#### B. 3D RENDERER
- **Công nghệ:** **WebGL2 thuần (không dùng Three.js)** kết hợp **Canvas 2D compositing**.
  - **Nhân vật:** Raymarching **SDF (Signed Distance Fields)** trong fragment shader `FS1` + pass lọc viền mực & FXAA `FS2` (`Nguoi3D` trong `anime/nguoi3d.js`).
  - **Môi trường & Đạo cụ:** Rasterization tam giác 3D WebGL2 (`Phong` trong `anime/phong.js`, `VeVat` trong `anime/cam_tay.js`).
- **Geometry, Material, Lighting:**
  - Geometry tạo 100% bằng code qua `Luoi` (`hop`, `tien`, `mem`, `vai`, `tu` trong `anime/phong.js` và `ong`, `la`, `mai` trong `anime/do_vat.js`).
  - Material dạng procedural shader ID (`M` = gỗ, gạch, vải, lá, nước, phát sáng, atlas 2D `2048×2048`) và bảng màu cel-shading 2 tông sáng/tối (`PA`/`PS` trong `mauVai()`).
  - Lighting: 1 điểm sáng `LP` + ánh cửa sổ `CW` + ánh mặt trời `SD`/`SUN` + bóng đổ ray-box/ray-sphere trong `che()` (`anime/phong.js`) + dàn đèn preset `RIG_ANH_SANG` / `chonRigAnhSang()` (`anime/kho.js`).
- **Tạo model nhân vật hoàn toàn bằng code:** **Có**, 100% nhân vật được tạo bằng công thức SDF + 2D Canvas face/shirt texture (`matVai()` trong `anime/mat.js`, `aoCua()` trong `anime/vai.js`, `ghepVai()` trong `anime/ghep_vai.js`).
- **Cache geometry:**
  - Cache cảnh LRU tối đa 3 cảnh (`CANH_`, `layCanh()` trong `anime/may.js`).
  - Cache lưới đạo cụ/mũ (`V.kho[id]` trong `VeVat.luoi()` ở `anime/cam_tay.js` và `veMu()` ở `anime/ghep_vai.js`).
  - Cache nền tĩnh theo shot (`S.giu` trong `veCanh()` ở `anime/kho.js`).
- **InstancedMesh / LOD:** **Chưa có.** `Phong` gộp toàn bộ cảnh vào 1 static VBO (`gl.drawArrays(TRIANGLES)`), không có `drawArraysInstanced`. `VeVat.ve()` upload lại toàn bộ vertex buffer (`bufferData(DYNAMIC_DRAW)`) sau khi transform trên CPU mỗi frame. Không có LOD (SDF nhân vật raymarch tối đa 64 bước/pixel bất kể xa/gần).

#### C. CHARACTER VÀ ANIMATION
- **Nơi tạo nhân vật:** `anime/nguoi3d.js` (SDF + skeleton), `anime/vai.js` (preset nhân vật), `anime/ghep_vai.js` (ghép động + thư viện mũ `MU_` + họa tiết áo `AO_THEM`), `anime/mat.js` (khuôn mặt & biểu cảm 2D).
- **Skeleton & IK:** Khung xương 17 phần tử `J[0..16]` trong `dang(p)` (`anime/nguoi3d.js`), dùng **2-bone analytical IK** `hai(V, T, P, a, b)` cho 2 tay & 2 chân kèm kiểm tra tầm với `kiemTraTamVoi()` và fallback pole-vector.
- **Animation:** Hơn 60 cử chỉ procedural trong `CUCHI` (`anime/dien_vien.js`), chu kỳ đi/chạy `di()`, thở đứng `dung()`, lò xo chuyển tiếp `lx()`, lắc tóc theo gia tốc `dien()` (`anime/dien.js`), đường cong 5 pha `phaHanhDong()`, khóa chân `_footLocked`, và hướng nhìn lắng nghe `q.gaze`.
- **Hành động đồng thời:** **Có**, qua hệ 7 lớp ưu tiên `ANIM_LAYERS` (`locomotion`, `full_body`, `torso`, `arm_hand`, `head_gaze`, `face_mouth`, `secondary`) trong `tuThe()` (`anime/dien_vien.js`) có ghi nhận xung đột `_layerConflicts`.
- **Tương tác vật lý nhân vật ↔ đạo cụ:**
  - **Logic/State:** Đã có máy trạng thái sở hữu đơn `taoQuanLyVat()` (`ganSoHuu`, `thaSoHuu`, `chuyenGiao`, `hoanTatChuyenGiao`, `huyChuyenGiao`) và quỹ đạo vật lý nhẹ `vatChuyenDong()` (`throw`, `fall`, `bounce`, `slide`) trong `anime/cam_tay.js`.
  - **Hình ảnh thực tế:** Đạo cụ gắn cứng vào khớp cổ tay `J[5]`/`J[8]` qua `veCam()`; `vatChuyenDong()` mới là hàm tiện ích, chưa có rigid-body / collision hay render đạo cụ bay độc lập giữa 2 nhân vật trong `veKB()`.
- **Lip-sync:** `q.noi(t)` (`anime/may.js`) hòa biên độ năng lượng audio 60Hz (`ENVs(t)` từ `tron_tieng()` trong `ke_chuyen/dung_phim.py`) với dao động âm tiết `noi()` (`anime/dien.js`) để điều khiển độ mở miệng `m` trong `matVai()` (chưa có viseme theo nguyên âm).

#### D. WORLD VÀ ASSET
- **Tạo bối cảnh:** 2 cách song song:
  - Dựng 3D thủ công từng cảnh trong `anime/canh_van_phong.js`, `canh_duhoc.js`, `canh_cotich.js`, `canh_cu.js`, `canh_them.js`.
  - Ghép từ khuôn mô tả ngắn `taoCanh()` + `CANH_KHUON` (`anime/canh_khuon.js`) và `xepPhong()`/`vePhong()` (`anime/khuon.js`).
- **Bản đồ & kết nối địa điểm:** **Có** trong `anime/the_gioi.js`: 4 thế giới `THE_GIOI`, registry `DIA_DIEM`, đồ thị kết nối `KET_NOI` (`ketNoiDiaDiem()`, `timKetNoi()` hỗ trợ 1–2 bước nối).
- **Anchor & Navigation:** **Có** — `SAN_KHAU_MAC_DINH` (anchors `ngoi`, `dung`, `vao`, `ra`, `tuongTac`, `camRong`) và `timDuongDi()` (`anime/the_gioi.js`) tìm đường tránh vật cản AABB + nhân vật khác (1 điểm trung gian hoặc vòng 4 điểm), nội suy X/Z theo polyline trong `dien_().van(t)` (`anime/may.js`).
- **Quản lý đạo cụ:** Registry `VAT` (`anime/cam_tay.js`, `anime/cam_tay2.js`), phân loại grip (`mot`, `hai`, `dai`, `xach`, `keo`, `dat`), sở hữu qua `taoQuanLyVat()`.
- **Hệ thống động vật:** **Chưa có hệ thống động vật thực sự.** Hiện chỉ có 5 **đạo cụ tĩnh cầm 2 tay** (`meo`, `cho`, `tho`, `heo`, `ga`) dựng bằng vài khối cầu `thu4()` trong `anime/cam_tay2.js` — không có skeleton, không có locomotion, không đứng/chạy độc lập, không biểu cảm hay tương tác như actor.

#### E. CAMERA VÀ ĐẠO DIỄN
- **Nơi điều khiển:** `mayQuay()`, `chonGocMayDaoDien()`, `kiemTraAnToan916()`, `kiemTraAnToanToanPhim916()` trong `anime/may.js`.
- **Các loại shot hiện có (17 loại + card shots):** `toan`, `rong`, `trung`, `can`, `sieu_can`, `hai_nguoi`, `nhom`, `qua_vai`, `phan_ung`, `theo_sat`, `dolly_vao`, `dolly_ra`, `pan`, `nghieng`, `goc_thap`, `goc_cao`, `sau_lung`, `hanh_dong` (cộng card shots: `tia`, `hook`, `luat`, `giay`, `twist`, `dem_nguoc`, `bang`, `hinh`, `xoay`, `the`, `ket`).
- **Theo dõi chuyển động nhân vật:** **Có**, `mayQuay()` đọc vị trí thực tế `posMap` (sau `tachChongDe()`), theo dõi `v = q_.van(t)` ở `theo_sat`/`rong`/`toan`, và tự thích ứng tầm nhìn theo `scaleCua()`.
- **Continuity giữa các shot:** Đã có chống lặp shot liên tiếp trong `chonGocMayDaoDien()` (`prevShot === k -> -18đ`), giữ buổi (`timBuoi()`), giữ trạng thái môi trường (`envStore`), giữ vị trí/tỷ lệ nhân vật. **Chưa có** kiểm tra toán học quy tắc trục 180° cho 2 nhân vật đối thoại góc chéo hay nội suy camera mượt giữa các shot.

#### F. GITHUB ACTIONS
- **Các job trong `.github/workflows/anime.yml`:** 3 job tuần tự:
  1. `giong` (timeout 90p): kiểm định fail-early (`--kiem-dinh`), chạy VieNeu-TTS + Whisper (`--giong`), tạo `tieng.m4a`, `bia_doc.jpg`, `du_lieu.json`, `job_manifest.json`, `viec.json`.
  2. `hinh` (timeout 40p/chunk, `matrix.k`, `max-parallel` mặc định `4`): render song song từng khúc 6 giây (`--phan`), xuất `hinh_kkk.mp4`, `hinh_kkk.meta.json` (SHA-256), `keyframes/`.
  3. `ghep` (timeout 20p): tải toàn bộ artifact, kiểm tra SHA-256, ghép video+audio (`--ghep`), chạy `ffprobe` + QC Gate (`qc_report.json`), và chỉ phát hành GitHub Release (`--phat-hanh`) khi cả upstream lẫn QC đều pass.
- **Runner & Môi trường:** `ubuntu-latest`, Python 3.12 (`ke_chuyen/requirements.txt` pinned: `numpy==2.1.3`, `scipy==1.14.1`, `playwright==1.49.1`, `faster-whisper==1.1.0`, cài riêng `vieneu==3.8.7`).
- **Cài WebGL/Mesa/Lavapipe:** `.github/cai_goi.sh` cài `ffmpeg`, `mesa-vulkan-drivers`, `libegl1`, `libgles2`, `libegl-mesa0`, `libgl1-mesa-dri` (cache `.deb` ở `~/deb`), kiểm tra `/usr/share/vulkan/icd.d/lvp_icd*.json`. `mo()` trong `anime/lam_phim.py` hỗ trợ 3 backend: `egl-mesa-software`, `vulkan-lavapipe`, fallback `swiftshader`.
- **FFmpeg & Playwright:** Playwright mở `file://.../anime/phim.html`, gọi `veKB(t).toDataURL('image/png')` từng frame, Python decode base64 và pipe thẳng vào `ffmpeg -f image2pipe -c:v png ... -c:v libx264` (`bt709`, `yuv420p`). Khi ghép dùng `ffmpeg -f concat -c copy -movflags +faststart`.
- **Chia chunk, Cache, Artifact, Retry:**
  - Chia chunk cố định `chunk_seconds = 6.0` (tối đa 20 chunk).
  - Cache: `~/venv`, `~/.cache/huggingface` + `~/.cache/vieneu` + `~/.cache/ms-playwright`, `~/deb`.
  - Retry: job `hinh` thử tối đa 3 lần đổi backend `for v in egl vulkan egl` với `timeout 600` mỗi lần; có watchdog `canh_treo()` (`os._exit(3)` khi treo frame).
- **Giới hạn CPU & RAM trên `ubuntu-latest` (4 vCPU, 16 GB RAM):**
  - WebGL2 software rendering + supersampling `1.25x` (`1350×2400`) hoặc `1.5x` (`1620×2880`) kết hợp SDF raymarching 64 bước/pixel × N nhân vật cực tốn CPU.
  - Pipe PNG base64 qua Playwright IPC (~2.5–3.5 MB PNG → ~4.5 MB base64/frame) gây áp lực CPU encode/decode & GC Chromium.
  - Job `giong` chạy cả VieNeu-TTS + `faster-whisper` (`small` int8) trên CPU cùng Chromium → có rủi ro sát ngưỡng RAM/timeout với kịch bản dài > 40–60 câu.

---

## 2. Sơ đồ luồng dữ liệu từ JSON đến MP4

```mermaid
flowchart TD
    A["Input JSON (workflow_dispatch / job.json)\n{script: Markdown, nhac, quality_profile}"] --> B["lam_phim.py: doc_job() + lay_cau_hinh()"]
    B --> C["Playwright + phim.html: docKB() -> bienDichIR() + kiemDinhKB()"]
    C --> D["script_validation.json (Fail-Early Gate)"]
    D --> E["ke_chuyen/dung_phim.py: doc_giong() (VieNeu-TTS + Whisper)\n+ can_chinh_danh_sach() (word timestamps)"]
    E --> F["Playwright: dungKB(kb, dai, word_timings)\n-> Timeline IR (TL_) + kiemTraAnToanToanPhim916()"]
    F --> G["tron_tieng() + kiem_tra_am_thanh() + FFmpeg loudnorm\n-> tieng.m4a + du_lieu.json + job_manifest.json + bia_doc.jpg"]
    G --> H["GitHub Actions Matrix: hinh (max-parallel: 4, 6s/chunk)"]
    H --> I["lam_phim.py --phan: veKB(t) -> PNG base64 -> FFmpeg libx264\n-> hinh_kkk.mp4 + hinh_kkk.meta.json (SHA-256)"]
    I --> J["lam_phim.py --ghep: Verify SHA-256 -> FFmpeg concat + mux tieng.m4a"]
    J --> K["kiem_tra_mp4() (ffprobe) -> qc_report.json + render_metrics.json"]
    K --> L["lam_phim.py --phat-hanh: kiem_tra_phat_hanh() -> GitHub Release (.mp4 + assets)"]
```

---

## 3. Danh sách module và chức năng thực tế

| File | Chức năng thực tế | Hàm / Class chính |
|---|---|---|
| `anime/phim.html` | Entry browser tải tuần tự toàn bộ 28 script JS (không bundler) | `san()`, `thuGia()` |
| `anime/cau_hinh.js` | Render profiles, hash deterministic, Typed Story IR, validator | `RENDER_PROFILES`, `datCauHinhRender`, `bamChuoi`, `bienDichIR`, `kiemDinhKB`, `chuanHoaKichBanChoDaoDien` |
| `anime/render_profiles.json` | Nguồn cấu hình `preview`/`production`/`ultra` (9:16 1080×1920) | JSON schema `1.0.0` |
| `anime/may.js` | Parser Markdown, đạo diễn timeline, camera, VFX 2D, karaoke, render frame | `docKB`, `dungKB`, `veKB`, `mayQuay`, `chonGocMayDaoDien`, `kiemTraAnToan916`, `kiemTraAnToanToanPhim916`, `choDung`, `tachChongDe`, `vePhuDeKaraoke` |
| `anime/nguoi3d.js` | Renderer nhân vật SDF WebGL2 (supersampling + FXAA) & 17-joint 2-bone IK | `Nguoi3D`, `datTiLe`, `dang`, `kiemTraTamVoi`, `mauVai` |
| `anime/phong.js` | Renderer lưới 3D WebGL2 cho bối cảnh, shadow ray-box/sphere, viền mực | `Luoi`, `Phong`, `damBaoKichThuoc`, `cauNguoi` |
| `anime/kho.js` | Kho cảnh `KHO`, dàn đèn `RIG_ANH_SANG`, trời mây, hạt, compositing `veCanh` | `moCanh`, `veCanh`, `chonRigAnhSang`, `nenTroi`, `HAT` |
| `anime/the_gioi.js` | Registry 4 thế giới, đồ thị kết nối, anchors, máy trạng thái đồ vật, pathfinding | `THE_GIOI`, `DIA_DIEM`, `KET_NOI`, `SAN_KHAU_MAC_DINH`, `DOI_TUONG_TRANG_THAI`, `timKetNoi`, `chuyenTrangThaiDoiTuong`, `timDuongDi` |
| `anime/vai.js` | Định nghĩa preset nhân vật chính/phụ/đời thường/cổ tích & áo | `VAI`, `V()`, `timVai`, `aoCua` |
| `anime/ghep_vai.js` | Ghép nhân vật động từ mô tả, thư viện mũ `MU_` & họa tiết áo `AO_THEM` | `ghepVai`, `veMu`, `MU_`, `AO_THEM` |
| `anime/dien.js` | Động học cơ bản: đứng thở, đi/chạy, lò xo, nhịp nói, lắc tóc | `dung`, `di`, `lx`, `noi`, `chop`, `dien`, `raNgoai` |
| `anime/dien_vien.js` | 60+ cử chỉ, hệ 7 lớp animation, đường cong 5 pha, foot-lock, gaze | `CUCHI`, `ANIM_LAYERS`, `phaHanhDong`, `tuThe`, `docNgoac` |
| `anime/mat.js` | Vẽ texture khuôn mặt & biểu cảm 2D (mắt, lông mày, miệng, kính, râu) | `matVai`, `matNguoi` |
| `anime/cam_tay.js` & `anime/cam_tay2.js` | Kho đạo cụ `VAT`, renderer `VeVat`, quyền sở hữu đơn, vật lý nhẹ | `VeVat`, `veCam`, `taoQuanLyVat`, `vatChuyenDong`, `timDo`, `thu4` |
| `anime/canh_khuon.js` & `anime/khuon.js` | Sinh bối cảnh nhanh từ mô tả khuôn text + đồ nội thất | `taoCanh`, `CANH_KHUON`, `xepPhong`, `vePhong` |
| `anime/canh_*.js`, `do_vat.js`, `canh.js`, `nha.js`, `phongtro.js`, `quanmi.js` | Khối xây dựng bối cảnh & vật thể 3D procedural | `KHO.*`, `ban`, `ghe`, `cayTan`, `xeMay`, `phongHop`, `datNen` |
| `anime/ve_them.js` | Parser lệnh vẽ động `VẼ CẢNH:`, `VẼ ĐỒ:`, `VẼ NGƯỜI:` từ script | `docVe` |
| `anime/thumbnail/*` | Thumbnail Director độc lập (8 layout, 6 typo, 5 ứng viên chấm điểm) | `phanTichBia`, `veCanhBia`, `taoBiaDaoDien`, `chamDiemUngVien` |
| `anime/lam_phim.py` | Orchestrator CLI: validate, TTS, chunk render PNG→H264, ghép, QC, release | `kiem_dinh`, `giong`, `phan`, `ghep`, `kiem_tra_mp4`, `kiem_tra_phat_hanh` |
| `ke_chuyen/dung_phim.py` | VieNeu-TTS, Whisper word alignment, trộn nhạc/SFX, audio QC | `doc_giong`, `tai_bo_can_chinh`, `can_chinh_tu`, `can_chinh_danh_sach`, `tron_tieng`, `kiem_tra_am_thanh` |
| `anime/kiem_thu.mjs`, `kiem_thu_python.py`, `kiem_thu_render.py` | Test tự động JS (31 case), Python offline (4 suite), Playwright WebGL QA | `check()`, test suites |
| `anime/hinh_chung.js`, `may_ve.js`, `net_but.js`, `o_thieu.js`, `ve_phang.js`, `dung.py`, `gop_hinh.py`, `chup_kho.py`, `luot_kho.py`, `xem.html` | Công cụ phụ trợ / legacy (không load trong `phim.html`) | Preview / batch tools |

---

## 4. Những chức năng đã có và có thể tái sử dụng

1. **Engine 3D Procedural nhẹ, zero external model files:** `Nguoi3D` (SDF + cel-shading + viền mực), `Phong` + `Luoi` (mesh procedural), `VeVat` (đạo cụ) và `matVai()` (biểu cảm 2D).
2. **Skeleton 17 khớp + 2-bone IK + Hệ 7 lớp Animation:** `dang()`, `hai()`, `kiemTraTamVoi()`, `ANIM_LAYERS`, `phaHanhDong()`, `tuThe()`, foot-lock, active listener `gaze`.
3. **World Graph & Navigation:** `THE_GIOI`, `DIA_DIEM`, `KET_NOI`, `SAN_KHAU_MAC_DINH`, `timDuongDi()` tránh vật cản AABB, `DOI_TUONG_TRANG_THAI` + `envStore`.
4. **Prop Ownership & Handover State Machine:** `taoQuanLyVat()` kiểm soát đơn sở hữu + `chuyenGiao()` / `hoanTatChuyenGiao()` / `huyChuyenGiao()`.
5. **Camera Director & 9:16 Safe-Area QC:** `mayQuay()` (17 loại shot), `chonGocMayDaoDien()`, `kiemTraAnToan916()`, `kiemTraAnToanToanPhim916()`.
6. **Pipeline GitHub Actions Production-Hardened:** Fail-early `--kiem-dinh`, VieNeu-TTS + `faster-whisper` alignment + Audio QC, chia chunk song song có SHA-256 checksum, `ffprobe` gate, fail-safe Release Gate (`--phat-hanh`), và Thumbnail Director độc lập.
7. **Typed Story IR nền tảng:** `bienDichIR()` và `chuanHoaKichBanChoDaoDien()` trong `anime/cau_hinh.js` đã có sẵn cấu trúc phiên bản `1.0.0`.

---

## 5. Những chức năng còn thiếu (đối chiếu mục tiêu dự án & series *"Ở khu phố này..."* — nhân vật Bo)

1. **JSON-Native Scene/Episode Schema & Direct Compiler:**
   - Chưa thể nhận trực tiếp JSON mô tả tập phim (`characters`, `animals`, `world/locations`, `props`, `scenes`, `beats`, `actions`, `camera`, `dialogue`) mà không phải viết chuỗi Markdown trong trường `script`.
   - `chuanHoaKichBanChoDaoDien()` mới chỉ wrap lại `kb` từ `docKB()`, chưa có **JSON Episode Schema v2 → Timeline IR compiler** độc lập.
2. **Data-Driven Procedural Character & Outfit Generator (không cần sửa JS cho tập mới):**
   - `VAI` (`anime/vai.js`) và `KT` hair SDF (`KT == 0..7` trong `anime/nguoi3d.js`) vẫn hardcode trong JS; muốn tạo nhân vật chính **Bo** với ngoại hình/kiểu tóc/phụ kiện riêng bền vững qua cả series vẫn phải sửa JS hoặc bị giới hạn bởi bộ mô tả đơn giản của `ghepVai()`.
3. **Hệ thống Động vật Procedural thực sự (Animal Rig & Behavior):**
   - Hiện tại chỉ có 5 đạo cụ tĩnh cầm tay (`thu4()` trong `anime/cam_tay2.js`).
   - Thiếu hoàn toàn: **Quadruped/Bird procedural rig** (chó, mèo, gà, chim đứng/đi/chạy/vẫy đuôi/nhảy trên mặt đất), animation riêng cho động vật, và tương tác giữa nhân vật người (Bo) với động vật.
4. **Procedural Architecture & Neighborhood Builder (Data-Driven từ JSON):**
   - `taoCanh()` (`anime/canh_khuon.js`) mới chỉ dựng phòng hộp đơn giản 1 lớp từ DSL text; các khu phố/nhà cửa ngoài trời chi tiết vẫn phải code tay từng khối trong `canh_*.js`.
   - Thiếu **JSON Neighborhood/Building Generator** để mô tả dãy nhà phố, ngõ hẻm, tiệm tạp hóa, sân nhà Bo, cây cối, xe cộ bằng tham số JSON mà không sửa JS.
5. **Tương tác vật lý thực trên khung hình & Animation đồ vật môi trường:**
   - `vatChuyenDong()` (`anime/cam_tay.js`) chưa được nối vào vòng render `veKB()` để vẽ đạo cụ bay/rơi/trượt độc lập giữa không gian.
   - `DOI_TUONG_TRANG_THAI` (`anime/the_gioi.js`) mới đổi state logic + SFX, **chưa có mesh động** (cửa xoay bản lề, bóng đèn bật/tắt, máy in chạy giấy).
6. **Camera Continuity nâng cao & Chuyển động mượt:**
   - Chưa có nội suy mượt camera chuyển cảnh trong cùng scene, chưa có 180-degree axis enforcement thật sự bằng vector vị trí 2 nhân vật, chưa hỗ trợ camera bám theo động vật hoặc đạo cụ đang bay.
7. **Lip-sync theo Viseme:** Hiện chỉ mở/đóng miệng theo biên độ âm lượng (`ENVs`), chưa có khẩu hình nguyên âm (`A/E/I/O/U`).

---

## 6. Những điểm nghẽn khi render CPU (GitHub Actions `ubuntu-latest`)

1. **SDF Raymarching nhân vật trên CPU (Điểm nghẽn #1):**
   - `Nguoi3D.ve()` (`anime/nguoi3d.js`) chạy 3 shader pass (`p0` 1/8 res + `p1` full res 64 bước SDF + `p2` outline 20-tap + FXAA) **cho từng nhân vật một** và gọi `gl.finish()` sau mỗi nhân vật.
   - Khi `production` bật `supersample_scale = 1.25` (`1350×2400`) hoặc `ultra` `1.5` (`1620×2880`) với 5–8 nhân vật, chi phí CPU tăng tuyến tính theo `số nhân vật × scale²`.
2. **Đồng bộ cứng `gl.finish()` + CPU readback / PNG Base64 IPC (Điểm nghẽn #2):**
   - Mỗi frame gọi `gl.finish()` nhiều lần (`Phong.ve()`, `Nguoi3D.ve()`, `VeVat.ve()`), sau đó `veKB(t).toDataURL('image/png')` (`anime/lam_phim.py`) nén PNG bằng CPU trong Chromium → mã hóa base64 → truyền qua Playwright CDP IPC → Python decode base64 → pipe sang FFmpeg.
3. **Transform đỉnh đạo cụ bằng JavaScript trên CPU mỗi frame:**
   - `VeVat.ve()` (`anime/cam_tay.js`) duyệt vòng lặp JS qua toàn bộ đỉnh `q[k+j]` trên CPU rồi `gl.bufferData(..., DYNAMIC_DRAW)` mỗi frame thay vì truyền `mat4` uniform lên vertex shader.
4. **Tính lại bóng ray-box / ray-sphere mỗi pixel môi trường (`Phong` `PF`):**
   - Fragment shader `PF` (`anime/phong.js`) lặp `NB <= 44` hộp + `NS <= 64` cầu cho mỗi pixel nền ở mọi shot camera chuyển động (`toan`, `rong`, `dolly`, `pan`, `theo_sat`, `hanh_dong`).
5. **Thiếu Instancing & LOD:** Mở rộng sang khu phố đông người/cây cối/nhà cửa sẽ làm phình VBO và số bước raymarch nếu không có LOD/instancing.

---

## 7. Các rủi ro khi nâng cấp

1. **Rủi ro vỡ tương thích ngược:** Đập bỏ `docKB()` thay vì biên dịch song song về cùng một **Canonical Scene/Timeline IR** sẽ làm hỏng các tập cũ và 31 test hồi quy trong `anime/kiem_thu.mjs`.
2. **Rủi ro quá tải CPU/RAM trên GitHub Actions:** Thêm động vật + nhà phố chi tiết + mesh động mà chưa tối ưu `gl.finish()`, PNG base64 IPC và LOD có thể làm chunk 6s chạm `timeout 600`.
3. **Rủi ro phình kiến trúc (Dual Engine):** Đưa Three.js vào song song với `Nguoi3D`/`Phong` sẽ gây lệch depth buffer (`tN` occlusion) và không đồng nhất phong cách cel-shading/outline.
4. **Rủi ro lệch kiểm thử giữa Logic và Render thực:** Nhiều tính năng hiện mới kiểm chứng ở mức unit/mock; thiếu fixture render ngắn chuẩn hóa trên CI dễ lọt lỗi clipping/staging.
5. **Rủi ro đồng bộ trạng thái giữa các chunk song song:** Động vật di chuyển, đạo cụ bay (`vatChuyenDong`) và mesh môi trường động bắt buộc phải là hàm thuần `f(t)` theo Timeline IR; mọi trạng thái tích lũy theo frame trước sẽ gây giật hình ở biên chunk.

---

## 8. Kiến trúc đề xuất cho hệ thống mới (JSON-Driven Procedural Anime 3D Engine)

Giữ nguyên nền tảng **WebGL2 Procedural nhẹ + Playwright/FFmpeg + GitHub Actions**, nâng cấp thành **5 lớp tách biệt rõ ràng**, trong đó **Episode JSON v2** là công dân hạng nhất:

```mermaid
flowchart LR
    subgraph L1["1. Input Layer"]
        J["Episode JSON v2\n(world, cast, animals, props, scenes, shots)"]
        M["Markdown Legacy\n(docKB adapter)"]
    end
    subgraph L2["2. Compiler & Validator Layer"]
        IR["Canonical Episode IR v2\n(JSON Schema validated + deterministic seed)"]
        DIR["Director Compiler\n(Blocking, Pathfinding, Prop Graph,\nAnimal AI, Camera Director -> Timeline IR)"]
    end
    subgraph L3["3. Procedural Asset Factories (Data-Driven)"]
        CH["Character Factory\n(Parametric SDF/Mesh + Outfit/Hair JSON)"]
        AN["Animal Factory\n(Quadruped/Bird Procedural Rig + Gaits)"]
        WD["Neighborhood & Building Factory\n(Modular Streets, Houses, Dynamic Doors/Props)"]
    end
    subgraph L4["4. CPU-Optimized WebGL2 Renderer"]
        REN["Unified WebGL2 Pipeline\n(GPU Matrix Transform, Instancing, SDF LOD,\nDynamic Env Meshes, Zero-redundant gl.finish)"]
    end
    subgraph L5["5. Production & CI Pipeline"]
        CI["GitHub Actions\n(TTS+Align -> Parallel Chunks -> QC Gate -> Release)"]
    end
    J --> IR
    M --> IR
    IR --> DIR
    DIR --> CH & AN & WD
    CH & AN & WD --> REN
    REN --> CI
```

**Nguyên tắc cốt lõi:**
- **100% Data-Driven:** Nhân vật mới (như **Bo** và cư dân khu phố), động vật mới, căn nhà/con hẻm mới, đạo cụ mới đều khai báo bằng JSON tham số hoặc catalog JSON — không sửa JS khi làm tập mới.
- **Pure-Function Frame Evaluation `renderFrame(timelineIR, t)`:** Đảm bảo determinism tuyệt đối ở mọi biên chunk song song.
- **Tối ưu CPU Runner ngay từ thiết kế:** GPU `mat4` transform cho đạo cụ/mũ/động vật, SDF LOD theo khoảng cách camera, Instanced Rendering cho vật thể lặp, bỏ `gl.finish()` dư thừa.

---

## 9. Thứ tự nâng cấp tối ưu (Roadmap theo pha)

1. **Pha 1 — Episode JSON Schema v2 & Direct Compiler:** Định nghĩa JSON Schema chuẩn cho tập phim, validator nghiêm ngặt, và compiler JSON → `Timeline IR` (giữ `docKB()` làm adapter Markdown → JSON v2).
2. **Pha 2 — Tối ưu hiệu năng CPU Renderer:** Đưa transform `VeVat` lên vertex shader (`mat4` uniform), bỏ `gl.finish()` thừa, thêm SDF LOD trong `Nguoi3D`, hỗ trợ dynamic scene objects (cửa mở, bóng đèn, đạo cụ bay `vatChuyenDong`).
3. **Pha 3 — Data-Driven Character Factory & Series Cast ("Bo" và Khu phố):** Tách cấu hình nhân vật (tỷ lệ, kiểu tóc tham số, trang phục, mũ, màu sắc, giọng đọc) sang JSON spec; tạo bộ nhân vật chuẩn cho series *"Ở khu phố này..."*.
4. **Pha 4 — Procedural Animal Engine (Quadruped & Bird):** Xây dựng `AnimalRig` procedural (xương 4 chân/2 cánh, animation `idle`/`walk`/`run`/`sit`/`bark`/`jump`, pathfinding dùng chung `timDuongDi()`, tương tác giữa Bo và thú cưng).
5. **Pha 5 — Procedural Neighborhood & Architecture Builder:** Xây dựng `NeighborhoodBuilder` data-driven từ JSON (mặt đường, vỉa hè, dãy nhà ống Việt Nam tham số hóa, cây cối, cột điện, xe cộ) kèm instancing cho nền xa.
6. **Pha 6 — Camera Director v2 & CI Benchmark:** 180-degree axis enforcement, nội suy camera mượt, theo dõi động vật/đạo cụ bay, và benchmark thực tế trên GitHub Actions `ubuntu-latest` Lavapipe.

---

## 10. Đề xuất nhiệm vụ triển khai đầu tiên sau khi audit

**Nhiệm vụ #1 đề xuất: Thiết kế & triển khai `Episode JSON Schema v2` + `JSON-to-Timeline Compiler` + `Strict JSON Validator` (Pha 1).**

- Là **hợp đồng dữ liệu trung tâm (Single Source of Truth)** cho toàn bộ các pha tiếp theo (nhân vật Bo, động vật, nhà phố, tương tác vật lý, camera).
- Không can thiệp sớm vào shader WebGL2 nên rủi ro hồi quy rất thấp, bảo toàn **31/31 test cũ** qua adapter `docKB() -> Episode JSON v2`.
- Cho phép viết và chạy ngay **tập pilot JSON đầu tiên của series *"Ở khu phố này..."* (với Bo)** end-to-end trên pipeline GitHub Actions hiện tại.

---

## Phụ lục: Kết quả kiểm tra thực tế (Local Windows)

| Lệnh đã chạy | Kết quả | Ghi chú |
|---|---|---|
| `node anime/kiem_thu.mjs` | **PASS (31/31)** | Chạy thực tế trên Node v25.0.0 (~11s); pass toàn bộ 31 test (world, resolver, 4 script legacy, test A–E, karaoke, Thumbnail Director, scaling/handover, multi-char 1–12, 9:16 cinema, regression am-02, Typed IR, 7-layer animation, prop ownership, pathfinding, camera director, acoustic alignment). |
| `python anime/kiem_thu_python.py` | **CHƯA CHẠY ĐƯỢC** | Máy local Windows chưa cài Python 3 (`python.exe` là WindowsApps Store alias, exit code 1). |
| `python anime/kiem_thu_render.py` | **CHƯA CHẠY ĐƯỢC** | Thiếu Python 3 + Playwright/numpy ở máy local (và không chạy render nặng trong pha audit). |
