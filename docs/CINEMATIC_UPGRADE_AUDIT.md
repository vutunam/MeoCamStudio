# MEOCAMSTUDIO — CINEMATIC ANIMATION UPGRADE AUDIT (9:16 PORTRAIT)

## 1. Pipeline thực tế (14 bước từ Markdown → MP4 + Thumbnail)
1. **Markdown Input** → `job.json` (GitHub Actions `workflow_dispatch` hoặc file `.md`/`.txt`).
2. **Script Parsing & Validation** → `docVe()` ([anime/ve_them.js](../anime/ve_them.js)) tách `VẼ CẢNH`/`VẼ ĐỒ`/`VẼ NGƯỜI`, sau đó `docKB()` ([anime/may.js](../anime/may.js)) parse lệnh, nhân vật, bối cảnh, thoại, hành động.
3. **World & Location Resolution** → `THE_GIOI`, `DIA_DIEM`, `KET_NOI` ([anime/the_gioi.js](../anime/the_gioi.js)) + `timNoi()` ([anime/may.js](../anime/may.js)).
4. **Character & Asset Loading** → `VAI` ([anime/vai.js](../anime/vai.js)), `ghepVai()` & `MU_` ([anime/ghep_vai.js](../anime/ghep_vai.js)), `VAT` & `veCam()` ([anime/cam_tay.js](../anime/cam_tay.js), [anime/cam_tay2.js](../anime/cam_tay2.js)).
5. **Scene Planning & Staging** → `phanLoaiVaiCanh()`, `choDung()`, `xepNhom()`, `tachChongDe()` ([anime/may.js](../anime/may.js)).
6. **Timeline & Action Scheduling** → `dungKB()` ([anime/may.js](../anime/may.js)) tạo `TL_` (authoritative timeline: `canh`, `shots`, `noi`, `am`, `phude`, `luat`, `ev`, `vat`, `scaleT`, `di`).
7. **Full-Body Rig & Pose Interpolation** → `tuThe()` ([anime/dien_vien.js](../anime/dien_vien.js)) + `dien()`, `di()`, `dung()`, `raNgoai()` ([anime/dien.js](../anime/dien.js)) + `dang()` ([anime/nguoi3d.js](../anime/nguoi3d.js)).
8. **Camera Direction (9:16)** → `mayQuay()` ([anime/may.js](../anime/may.js)).
9. **3D Environment & Effects** → `moCanh()`, `veCanh()`, `HAT` ([anime/kho.js](../anime/kho.js)), `Phong` ([anime/phong.js](../anime/phong.js)), `veHieuUngCamXuc()`, `veChuyenCanh()` ([anime/may.js](../anime/may.js)).
10. **TTS & Audio Mixing** → `dung_phim.py` (`ke_chuyen/dung_phim.py`) sinh giọng VieNeu-TTS và envelope `ENV_` + trộn BGM/SFX.
11. **Karaoke Subtitles** → `PHAN_K()` + `vePhuDeKaraoke()` ([anime/may.js](../anime/may.js)) đồng bộ theo thời lượng audio thực `dai`.
12. **Chunk Rendering** → `lam_phim.py --phan` ([anime/lam_phim.py](../anime/lam_phim.py)) render song song từng chunk 6s qua Playwright/Chromium + Mesa/EGL.
13. **FFmpeg Assembly & Release** → `lam_phim.py --ghep` + `.github/workflows/anime.yml`.
14. **Independent Thumbnail Director** → `biaKB()` → `taoBiaDaoDien()` ([anime/thumbnail/](../anime/thumbnail/)) xuất `tam/bia_doc.jpg`.

## 2. Phân loại năng lực & điểm nâng cấp (từ video tham chiếu 9:16)
| Hạng mục | Trạng thái trước audit | Nâng cấp thực hiện |
|---|---|---|
| Portrait 9:16 (1080×1920) | Có nhánh `W>=H` thừa trong `choDung()` | Chuẩn hóa 100% Portrait 9:16 + định nghĩa `SAFE_916` (top hook, face band, action band, karaoke subtitle `y=1480`, tránh UI TikTok/Shorts) |
| Góc máy điện ảnh 9:16 | Thiếu low-angle, high-angle, back-follow, full-body action framing | Bổ sung `goc_thap`, `goc_cao`, `sau_lung`, `hanh_dong` trong `mayQuay()` + predictive tracking khi nhân vật di chuyển |
| Chuyển động đa pha & hiệu ứng hét | Một số động tác hành động (`đá`, `ném`, `đẩy`) còn 1 pha đơn | Nâng cấp anticipation → execution → follow-through → recovery; thêm cử chỉ `hét` + hiệu ứng vòng sóng âm `song_am` |
| Xung đột hành động cùng nhân vật | `HÀNH ĐỘNG:` xếp chồng có thể sát nhau quá gần | Thêm bước timing tuần tự rõ ràng & conflict guard không ghi đè cùng thời điểm |
| Portrait Safety Validator | Chưa có hàm kiểm tra tự động safe-zone | Bổ sung `kiemTraAnToan916(cam, nguoi, phude)` kiểm tra khung mặt/chân/phụ đề |

## 3. Rủi ro Regression & Bảo vệ
- **Rủi ro:** Thay đổi `mayQuay()` hoặc `choDung()` có thể làm lệch khung hình 4 script cũ hoặc chunk boundary.
- **Bảo vệ:** Mọi góc máy & hiệu ứng mới hoàn toàn deterministic theo `(s, t)`, giữ nguyên nhánh mặc định cho `n <= 4`, xác minh bằng `node anime/kiem_thu.mjs` trên toàn bộ script cũ + mới.
