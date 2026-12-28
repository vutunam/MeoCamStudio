# Méo Cam Studio — Anime Video Generator

Dự án tách riêng chỉ giữ lại hệ thống dựng phim **Anime 3D** và workflow GitHub Actions.

## Cấu trúc dự án
- `.github/workflows/anime.yml`: Workflow dựng phim trên GitHub Actions (TTS VieNeu + render Mesa 3D + ghép FFmpeg -> xuất ra Releases).
- `.github/cai_goi.sh`: Cài đặt `ffmpeg`, font chữ và Mesa trên runner Ubuntu.
- `anime/`: Engine dựng phim 3D, nhân vật (`vai.js`, `ghep_vai.js`, `nguoi3d.js`, `mat.js`), bối cảnh (`canh_*.js`, `kho.js`), kịch bản mẫu (`mau/`).
- `ke_chuyen/dung_phim.py`: Module tạo giọng đọc VieNeu-TTS & trộn âm thanh dùng chung.
- `engine/phat_am.json`, `engine/assets/`: Từ điển phát âm, font chữ (`Montserrat.ttf`) và nhạc nền.

## Cách chạy trên GitHub Actions
1. Tạo repo mới trên GitHub (khuyên dùng **Public** để không giới hạn phút Actions), push mã nguồn này lên nhánh `main`.
2. Vào tab **Actions** → bật workflows → chọn **Dung phim anime** → **Run workflow**.
3. Nhập `job_id` (ví dụ `meo_cam_01`) và `job` dạng JSON `{"script": "..."}`.
4. Tải video `.mp4` và ảnh bìa `bia_doc.jpg` tại mục **Releases** (tag `am-<job_id>`).

## Chạy kiểm tra nhanh trên máy (local)
```powershell
$env:FAKE_TTS="1"
& "D:\05. TTS Tool\VieNeu-TTS\.venv\Scripts\python.exe" anime/lam_phim.py anime/mau/co_tich.txt out
```
