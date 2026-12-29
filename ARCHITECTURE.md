# Kiến trúc Mở rộng Thế giới Truyện — MeoCamStudio

## 1. Nguyên tắc thiết kế
- **Mở rộng tăng dần**, giữ nguyên toàn bộ renderer WebGL/Canvas (`phong.js`, `nguoi3d.js`, `kho.js`), hệ nhân vật (`vai.js`), và pipeline GitHub Actions (`anime/lam_phim.py`, `.github/workflows/anime.yml`).
- **Tương thích ngược 100%** với `KHO`, `NOI_`, `VẼ CẢNH:`, `VẼ ĐỒ:`, `VẼ NGƯỜI:` và toàn bộ script cũ.
- **Tách biệt rõ 4 lớp:**
  1. **Thế giới & Địa điểm (`anime/the_gioi.js`, `anime/kho.js`, `anime/canh_khuon.js`)**: định nghĩa *Ở ĐÂU* (World, Location metadata, anchors, kết nối vật lý).
  2. **Kịch bản Markdown (`docKB` trong `anime/may.js`)**: định nghĩa *CHUYỆN GÌ* (thoại, hành động, chuyển cảnh, góc máy, hiệu ứng).
  3. **Đạo diễn & Continuity (`dungKB` + `mayQuay` trong `anime/may.js`)**: quyết định *DÀN DỰNG THẾ NÀO* (blocking theo anchors, giữ trạng thái đồ cầm tay/buổi, bước đi khi chuyển địa điểm nối nhau, chọn góc máy theo phong cách hoặc lệnh tường minh).
  4. **Trình diễn & Render (`veKB`, `dien_vien.js`, `lam_phim.py`)**: render deterministic từng frame cho chunk rendering song song.

## 2. Thành phần cốt lõi mới / nâng cấp
- **`anime/the_gioi.js`**:
  - `THE_GIOI`: 4 thế giới (`meocam_company`, `everyday_world`, `countryside_world`, `fairy_tale_world`).
  - `DIA_DIEM` & `dangKyDiaDiem()`: registry mở rộng tương thích `KHO`, phát hiện trùng ID qua `DIA_DIEM_LOI`.
  - `KET_NOI`, `ketNoiDiaDiem()`, `timKetNoi()`: đồ thị kết nối vật lý (`cua`, `hanh_lang`, `thang_may`, `cong`, `duong`).
  - `SAN_KHAU_MAC_DINH`: anchors (`ngoi`, `dung`, `vao`, `ra`, `tuongTac`, `camRong`) cho từng địa điểm.
- **`anime/canh_khuon.js`**: bổ sung 6 địa điểm thiết yếu bằng template `taoCanh()`: `via_he_cty`, `duong_canh_cty`, `quan_pho`, `tiep_dan_cong_an`, `cong_lang`, `duong_lang` (không phình 3D geometry thừa).
- **`anime/may.js`**:
  - `timNoi()` phân giải 6 cấp: Exact ID → Exact alias → Word-boundary dài nhất (ưu tiên thế giới & cảnh tự vẽ) → Controlled fallback (`NOI_GAN` đã loại bỏ các map sai) → Cảnh báo rõ ràng.
  - Continuity xuyên cảnh: giữ đồ cầm tay (`vatGiu`), giữ buổi (`timBuoi`) khi đi qua địa điểm nối nhau mà không đổi buổi, tự tạo bước đi vào nhẹ cho nhân vật di chuyển giữa 2 nơi nối nhau.
  - Camera `mayQuay()`: hỗ trợ `toan`, `rong`, `trung`, `can`, `sieu_can`, `hai_nguoi`, `nhom`, `qua_vai`, `phan_ung`, `theo_sat`, `dolly_vao`, `dolly_ra`, `pan`, `nghieng`.
  - Chuyển cảnh (`veChuyenCanh`): `cat`, `vut`, `graffiti`, `manga`, `hinh`, `dap`, `mo`.
  - Popup & Comedy VFX: `NHÃN NƠI:`, `TỪ KHÓA:`, `BONG BÓNG:`, `THẺ:`, hiệu ứng `dau_hoi`, `ngai_do`, `mat_xoay`, `no_tung`, `dong_bang`.
- **`anime/dien_vien.js`**: bổ sung hành động tái sử dụng đa bối cảnh (`gọi món`, `phục vụ`, `trả tiền`, `nhận đồ`, `bấm thang máy`, `chờ đợi`, `nhìn quanh`, `chào nghiêm`, `đứng dậy`, `rót trà`, `gói hàng`, `cân hàng`, `lau cốc`, `mời khách`).
- **`anime/thumbnail/` (Thumbnail Director):**
  - `phan_tich.js`: cấu hình `BIA_CFG`, PRNG deterministic (`taoRNG`), phân tích kịch bản (`phanTichBia`), rút gọn tiêu đề phân cấp (`rutGonTieuDe`), 8 họ bố cục & 6 phong cách Typography.
  - `ve_bia.js`: hiệu ứng đồ họa thumbnail (`veHieuUngBia`), bộ Typography 6 style dùng font metrics thực tế (`veTieuDeBia`), và bộ dựng cảnh 3D độc lập trên canvas riêng (`veCanhBia`) không ảnh hưởng trạng thái video.
  - `dao_dien.js`: sinh 5 ứng viên đa dạng, chấm điểm tự động theo 6 tiêu chí (`chamDiemUngVien`), chọn ứng viên cao điểm nhất, fallback an toàn (`biaAnToan`), tích hợp trực tiếp vào `biaKB(opt)` và `anime/lam_phim.py` (xuất `tam/bia_doc.jpg`).
- **`anime/cau_hinh.js` & `anime/render_profiles.json`**: cấu hình render thống nhất (`preview` / `production` / `ultra`, khóa 9:16 1080×1920, supersampling `1.0x`/`1.25x`/`1.5x`, lossless PNG frame pipe, H.264 BT.709 `yuv420p`), trình biên dịch **Typed Story IR (`bienDichIR`)**, và bộ kiểm định cú pháp/ngữ nghĩa (`kiemDinhKB` -> `script_validation.json`).
- **`anime/kiem_thu.mjs` & `anime/kiem_thu_render.py`**: bộ test tự động **27 case logic/tích hợp** (world, resolver, backward compatibility 4 script cũ, 5 test A–E, dàn nhân vật, VFX, karaoke, Thumbnail Director, dynamic scaling, multi-character staging 1–12 người, 9:16 cinema, regression am-02, Typed IR, 7-layer animation, IK reach, listener gaze, prop ownership/handover, stateful environments, obstacle-aware pathfinding, camera director scoring, full-frame 9:16 safe-area QC, acoustic word alignment) + **real-browser Playwright WebGL QA & chunk-boundary determinism** (`kiem_thu_render.py`).

## 3. Kiểm thử & Pipeline thực tế
- Chạy kiểm thử logic & tích hợp (27/27): `node anime/kiem_thu.mjs`.
- Chạy kiểm thử WebGL thực + determinism biên khúc: `python anime/kiem_thu_render.py`.
- Chạy render end-to-end local (dùng `FAKE_TTS=1` để thử nhanh không cần tải model giọng): `python anime/lam_phim.py anime/mau/test_a_office.md out_test`.
- Pipeline GitHub Actions (`.github/workflows/anime.yml`) đã pin Python 3.12 + `ke_chuyen/requirements.txt`, thêm bước fail-early `--kiem-dinh`, kiểm tra SHA-256 từng khúc, `ffprobe` + audio QC gate (`qc_report.json`), và chỉ phát hành release khi không có `BLOCKER`/`ERROR`.
