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
- **`anime/dien_vien.js`**: bổ sung hành động tái sử dụng đa bối cảnh (`gọi món`, `phục vụ`, `trả tiền`, `nhận đồ`, `bấm thang máy`, `chờ đợi`, `nhìn quanh`, `chào nghiêm`, `đứng dậy`).
- **`anime/kiem_thu.mjs`**: bộ test tự động 12 case (registry, resolver, backward compatibility 4 script cũ, 5 test A–E, chunk determinism).

## 3. Kiểm thử & Hạn chế hiện tại
- Chạy kiểm thử logic & determinism: `node anime/kiem_thu.mjs`.
- Máy local chưa cài Python/Playwright nên chưa render video `.mp4` thực tế tại local; pipeline render `.mp4` giữ nguyên tương thích với `.github/workflows/anime.yml` (có thể chạy trực tiếp qua GitHub Actions `workflow_dispatch` với nội dung từ `anime/mau/test_a_office.md` đến `test_e_custom.md`).
