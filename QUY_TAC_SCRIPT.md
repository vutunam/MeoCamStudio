# Cấu Trúc Script & Tổng Hợp Thành Phần — Méo Cam Studio

Tài liệu này **chỉ** quy định cấu trúc cú pháp script và liệt kê đầy đủ toàn bộ thành phần thực tế đang có trong dự án (nhân vật, giọng đọc, bối cảnh, đạo cụ, cảm xúc, cử chỉ, hiệu ứng, nhạc nền) để làm nguồn tra cứu khi tự sinh kịch bản gửi lên GitHub Actions.

---

## 1. Cấu trúc chuẩn của một script

### 1.1. Phần khai báo đầu file (Header)
Mỗi dòng một khóa, dạng `KHÓA: giá trị`:

| Khóa | Bắt buộc | Quy tắc giá trị |
| :--- | :---: | :--- |
| `TÊN:` | Có | Tiêu đề tập phim |
| `KIỂU:` | Nên có | `thoai` (khi có cả giọng kể & thoại nhân vật) hoặc `một người kể` (chỉ 1 giọng kể) |
| `NHẠC:` | Không | `tuoi_sang` · `nhe_nhang` · `tram_lang` · `tat` |
| `KHUNG:` | Không | `DÒNG TRÊN | DÒNG DƯỚI` (hiển thị trên cùng khung hình dọc) |
| `NGƯỜI KỂ:` | Không | `Tên (giọng <tên giọng>)` — mặc định **`Adam bựa`** |
| `VAI:` | Nên có | `Tên hiển thị = mã_vai[, giọng <tên giọng>]; Tên 2 = mã_vai_2; ...` (phân tách bằng `;`) |
| `THẾ GIỚI:` | Không | Chọn thế giới ưu tiên khi phân giải địa điểm (`meocam_company`, `everyday_world`, `countryside_world`, `fairy_tale_world`) |
| `PHONG CÁCH:` | Không | Preset đạo diễn: `hài văn phòng`, `đời thường`, `kịch tính` (mặc định: tự động) |
| `NGUỒN:` | Không | Ghi chú nguồn / disclaimer hiển thị ở màn hình kết |

### 1.2. Phần thân kịch bản (Body)
Mỗi dòng là **một lệnh** độc lập:

| Cú pháp | Chức năng |
| :--- | :--- |
| `CẢNH: <bối_cảnh>[, <buổi>] [\| <nhân_vật_1>, <nhân_vật_2>]` | Chuyển bối cảnh (`buổi`: `sáng` / `chiều` / `đêm`) và đặt nhân vật ban đầu |
| `CẢNH: <nơi_A> + <nơi_B> \| <vai_A>, <vai_B>` | Hai đầu dây gọi điện (tách 2 bối cảnh tự động) |
| `CÓ: <vai_1>, <vai_2>` | Khai báo thêm nhân vật có mặt trong cảnh hiện tại |
| `VÀO: <vai> [(cảm xúc, cử chỉ)]` | Nhân vật bước từ ngoài vào cảnh |
| `RA: <vai>` | Nhân vật rời khỏi cảnh |
| `KỂ: <nội_dung> [\| <vai> (<cảm xúc, cử chỉ>)]` | Lời người kể (mặc định giọng `Adam bựa`), kèm nhân vật/hành động |
| `KỂ: <nội_dung> \| HÌNH: <đồ_vật> [(chú thích)]` | Lời kể minh họa vật thể lớn ở giữa màn hình |
| `KỂ: <nội_dung> \| NỔI BẬT: <vai> [(cảm xúc, cử chỉ)]` | Lời kể nhấn mạnh 1 nhân vật với tia sáng & sao |
| `KỂ: <nội_dung> \| GIỚI THIỆU: <vai> [(cảm xúc, cử chỉ)] [\| <chức_danh>]` | Lời kể kèm hào quang xoay, sao lấp lánh và bảng tên Anime |
| `KỂ: <nội_dung> \| XOÁY: <chữ>` | Lời kể kèm chuyển cảnh xoáy chữ |
| `HOOK [(kiểu)]: <tiêu_đề> [\| <phụ_đề>]` | **Mở đầu giữ chân (0–3s)**: hỗ trợ kiểu `sự cố`, `thoại`, `bí ẩn`, `xung đột`, `hài` (mặc định: REC kinetic; dùng được sau `KỂ: ... \| HOOK: ...`) |
| `LUẬT: <luật_lạ_của_tập>` | **Thẻ Luật Công Ty** đóng dấu đỏ `BẮT BUỘC` (hiển thị nổi bật rồi tự ẩn để khung hình sạch, không che đầu nhân vật) |
| `GIẤY: <tiêu_đề> \| <nội_dung> [\| <con_dấu>]` | **Tờ giấy / hợp đồng / thông báo** chạy chữ dần + ký tay + đập dấu đỏ (`ĐÃ KÝ`, `PHẢI LÀM`, `CHỐT ĐƠN`...; alias: `THÔNG BÁO:`, dùng được sau `KỂ: ... \| GIẤY: ...`) |
| `TWIST: <chữ_lật_kèo>` | **Cú lật kèo kịch tính**: chớp màn hình + rung mạnh + tia tốc độ + chữ lớn (alias: `BẤT NGỜ:`, dùng được sau `KỂ: ... \| TWIST: ...`) |
| `RUNG:` / `RUNG: mạnh` | Tạo rung máy + chớp sáng tức thì trên khung hình hiện tại |
| `ĐẾM NGƯỢC: <nhãn>` | Đếm ngược `3 → 2 → 1` kèm tiếng `tách` tăng kịch tính |
| `<Tên vai> (<cảm xúc, cử chỉ>): <lời thoại>` | Thoại trực tiếp của nhân vật bằng giọng riêng của vai đó |
| `[<Tên vai>: <cử chỉ, cảm xúc>]` | Hành động không thoại |
| `GIỚI THIỆU [(kiểu)]: <vai> [(cảm xúc, cử chỉ)] [\| <chức_danh>]` | Cảnh giới thiệu nhân vật riêng (`graffiti`, `anime`, `manga`, `điện ảnh`, `hài`; tự luân phiên & chống lặp giới thiệu cùng 1 nhân vật) |
| `HIỆU ỨNG: <loại>` | Chèn hạt hiệu ứng cảm xúc (`lấp lánh`, `sốc`, `tim`, `giận`, `ý tưởng`, `mồ hôi`, `chóng mặt`, `buồn nôn`, `hỏi chấm`, `ngại đỏ`, `mắt xoáy`, `nổ tung`, `va chạm`, `sóng âm`, `đóng băng`) |
| `CHUYỂN: <kiểu>` | Chuyển cảnh cho `CẢNH:` tiếp theo (`cắt`, `vút`, `graffiti`, `chéo`, `mực`, `chớp`, `manga`, `zoom`, `hình`, `đập`, `mờ`) |
| `MÁY: <góc> [\| <vai>]` | Chỉ định góc máy 9:16 (`toàn cảnh`, `rộng`, `trung`, `cận`, `siêu cận`, `hành động`, `góc thấp`, `góc cao`, `sau lưng`, `hai người`, `nhóm`, `qua vai`, `phản ứng`, `theo sát`, `dolly vào`, `dolly ra`, `pan`, `nghiêng`) |
| `HÀNH ĐỘNG: <vai> \| <b1> -> <b2>` | Chuỗi hành động tuần tự (vd `ngồi -> gọi món`, `trả tiền -> đứng dậy`) |
| `KÍCH THƯỚC: <vai> = <mức> [\| <giây>]` | Phóng to/thu nhỏ nhân vật mượt (`khổng lồ`, `to lớn`, `tí hon`, `thu nhỏ`, `bình thường` hoặc số `0.35..2.65`; alias: `PHÓNG TO:`, `THU NHỎ:`) |
| `TRAO: <vai A> -> <vai B> \| <đồ>` | Trao đạo cụ đồng bộ từ tay nhân vật A sang tay nhân vật B |
| `NHÃN NƠI: <chữ>` | Nhãn địa điểm nổi góc trên |
| `TỪ KHÓA: <chữ>` | Chữ nhấn impact bật lớn giữa khung hình |
| `BONG BÓNG (<vai>): <chữ>` | Bong bóng thoại/suy nghĩ kiểu comic |
| `THẺ: <tiêu đề> \| <nội dung>` | Thẻ thông báo tái sử dụng |
| `ĐẶT: <đồ_1>, <đồ_2>` | Đặt thêm đạo cụ dưới sàn trong cảnh hiện tại |
| `CHỮ: <chữ>` / `DẤU: <chữ>` | Hiển thị chữ nhấn mạnh trên màn hình |
| `NGHĨ (<vai>): <chữ>` | Suy nghĩ của nhân vật |
| `XOÁY: <chữ>` | Màn hình chuyển cảnh xoáy kèm chữ |
| `BẢNG: <tiêu_đề> [\| ghi chú: <nội_dung>]` | Mở bảng số liệu (các dòng sau viết `+ <mục> = <giá trị>`) |
| `KẾT: <dòng_1> [\| <dòng_2> \| <dòng_3>]` | Màn hình kết thúc |

### 1.3. Khung nhịp giữ chân chuẩn cho dạng video "Ở cái văn phòng này..."
1. **0–3 giây (Mở đầu trực tiếp — mặc định):** Vào thẳng **cảnh hành động, biểu cảm mạnh hoặc câu thoại gây sốc** ngay giây `0:00` để cuốn người xem ngay vào câu chuyện (không chèn màn hình tiêu đề lặp lại).
2. **Thiết lập & leo thang tình huống:** Kết hợp thoại ngắn ≤ 25 từ, đa dạng góc máy 9:16 (`góc thấp`, `góc cao`, `hành động`, `sau lưng`, `qua vai`), chuỗi `HÀNH ĐỘNG:`, `TRAO:`, `KÍCH THƯỚC:` và phản ứng hài (`HIỆU ỨNG:`, `TỪ KHÓA:`, `BONG BÓNG:`).
3. **Lật kèo & kết mở:** Lật kèo trực tiếp bằng hành động/thoại bất ngờ và chốt gọn bằng câu thoại kết hoặc `KẾT:`.
4. **Các màn hình card tùy chọn (chỉ dùng khi thật sự phù hợp, KHÔNG bắt buộc ở mọi tập):**
   - `HOOK:` / `LUẬT:` / `GIẤY:` / `TWIST:` / `ĐẾM NGƯỢC:` / `GIỚI THIỆU:` là **tùy chọn**; tránh lặp công thức mở đầu bằng `HOOK:` và kết bằng `ĐẾM NGƯỢC: 3-2-1` ở mọi video.
*(Khi kịch bản bật `PHONG CÁCH: hài văn phòng` hoặc có các lệnh nhấn mạnh, hệ thống tự kích hoạt **nhịp cắt nhanh** giảm khoảng lặng giữa các câu còn `0.10s`.)*

### 1.4. Ràng buộc kỹ thuật
- Mỗi câu `KỂ:` hoặc câu thoại nên **≤ 25–30 từ**.
- Hệ thống hỗ trợ **không giới hạn số nhân vật trong một cảnh** (tự động phân vai chính/phụ/nền, xếp nhiều lớp chiều sâu xen kẽ chống che mặt và tự chuyển multi-shot cận/trung khi nhóm đông ≥ 5 người).
- Không dùng từ khóa/biển hiệu tiếng Trung Quốc hoặc Đài Loan.
- Payload JSON gửi lên GitHub Actions (`.github/workflows/anime.yml`, input `job`):
  ```json
  {
    "script": "<nội dung script theo cấu trúc trên>",
    "nhac": "tuoi_sang",
    "giong_ke": "Adam bựa",
    "che": ""
  }
  ```
  *(Giá trị hợp lệ cho `nhac`: `tuoi_sang`, `nhe_nhang`, `tram_lang`, hoặc `tat`.)*

---

## 2. Danh sách đầy đủ Giọng đọc (VieNeu-TTS miền Bắc)

- **Giọng nam:** `Adam bựa` *(mặc định người kể)*, `Hải Đăng`, `Quốc Tuấn`, `Minh Đức`, `Thiện Minh`, `Xuân Vĩnh`, `Phạm Tuyên`, `Thanh Bình`, `Thiền Tâm Đức`
- **Giọng nữ:** `Đoan Trang`, `Ngọc Huyền`, `Trúc Ly`, `Ngọc Linh`, `Quỳnh Anh`, `Mai Anh`

---

## 3. Danh sách đầy đủ Nhân vật (`VAI`)

### 3.1. Nhóm nhân vật cố định Méo Cam Studio (không bị tự đổi ngoại hình)
| Mã vai | Tên hiển thị | Từ khóa nhận diện | Đặc điểm nổi bật |
| :--- | :--- | :--- | :--- |
| `meo_cam` | Méo Cam | `méo cam`, `meo cam`, `méo cam studio`, `cậu bé mũ mèo`, `bé mèo cam`, `mc`, `chủ kênh` | Mũ mèo cam, hoodie kem, giày cam |
| `adam` | Adam | `adam`, `người dẫn`, `người kể`, `anh adam`, `host` | Sơ mi xanh navy cà vạt, kính, giày cam (`Adam bựa`) |
| `sep_hoang` | Sếp Hoàng | `sếp hoàng`, `sếp`, `anh hoàng`, `giám đốc hoàng`, `chủ tịch hoàng`, `sếp tổng` | Vest than chì, bụng hơi tròn, ria mép, cao lớn |
| `truong_phong` | Anh Minh | `anh minh`, `minh`, `trưởng phòng`, `trưởng phòng minh`, `lead` | Sơ mi xanh da trời cà vạt, đeo kính |
| `chi_lan` | Chị Lan | `chị lan`, `lan`, `hr`, `chị kế toán`, `kế toán lan`, `trưởng phòng nhân sự` | Vest tím mận, váy đen, tóc búi, đeo kính |
| `be_na` | Bé Na | `bé na`, `na`, `thực tập sinh`, `thực tập`, `gen z`, `em na`, `intern` | Áo vàng pastel, kẹp nơ hồng, tóc dài, thấp nhỏ |
| `hung_it` | Hùng IT | `hùng it`, `hùng kỹ thuật`, `it`, `anh it`, `kỹ thuật`, `dev`, `lập trình viên` | Hoodie xanh dương, tai nghe đen, kính, tóc xù |
| `tuan_sales` | Tuấn Sales | `tuấn sales`, `tuan sales`, `kinh doanh`, `sales`, `nhân viên kinh doanh`, `anh tuấn` | Sơ mi trắng, quần be, tóc vàng nâu |
| `vy_content` | Vy Content | `vy content`, `chị vy`, `vy`, `content`, `biên kịch`, `nhân viên sáng tạo`, `bạn vy` | Sơ mi xanh ngọc, tóc ngắn búi, váy xám |
| `bao_ve_cty` | Chú Ba | `chú ba`, `chú bảo vệ`, `bác bảo vệ`, `bảo vệ công ty` | Đồng phục bảo vệ xanh, mũ kê pi, ria mép |
| `shipper_cty` | Anh Shipper | `shipper`, `anh shipper`, `giao hàng`, `người giao hàng` | Áo khoác cam, mũ bảo hiểm cam |
| `khach_hang` | Khách VIP | `khách vip`, `khách hàng`, `chị khách`, `đối tác`, `sếp khách` | Vest/váy đỏ đô sang trọng, tóc dài |

### 3.1b. Nhóm nhân vật đời thường quen mặt (Recurring Supporting Cast — không bị tự đổi ngoại hình)
| Mã vai | Tên hiển thị | Từ khóa nhận diện | Đặc điểm & đạo cụ đặc trưng |
| :--- | :--- | :--- | :--- |
| `co_ban_xoi` | Cô Bảy Bán Xôi | `cô bán xôi`, `bà bán xôi`, `cô bảy bán xôi`, `người bán xôi`, `hàng xôi` | Nón lá, áo bà ba xanh rêu, tạp dề kem (`xung_xoi`, `goi_xoi`) |
| `ba_tra_da` | Bà Tám Trà Đá | `bà bán trà đá`, `bà tám trà đá`, `bà tám`, `chủ quán trà đá`, `bà bán nước` | Tóc búi bạc, kính lão, áo hoa tím, tạp dề xanh (`am_tra`, `khay_tra`, `phich_nuoc`) |
| `chi_ban_hoa_qua` | Chị Hoa Trái Cây | `chị bán hoa quả`, `cô bán hoa quả`, `bà bán trái cây`, `bán trái cây` | Mũ rơm, sơ mi caro cam, tạp dề xanh (`can_dia`, `gio`, `qua`) |
| `chu_xe_om` | Chú Tư Xe Ôm | `chú xe ôm`, `bác xe ôm`, `anh xe ôm`, `tài xế xe ôm`, `tài xế công nghệ` | Mũ bảo hiểm & áo khoác xanh lá, ria mép (`dien_thoai_`, `mu`) |
| `co_ban_banh_mi` | Cô Tư Bánh Mì | `cô bán bánh mì`, `bà bán bánh mì`, `người bán bánh mì`, `xe bánh mì` | Băng đô đỏ, áo kem, tạp dề đỏ đô (`banh_mi`, `tui_do`) |
| `chu_ban_pho` | Bác Thành Phở | `bác bán phở`, `chú bán phở`, `chủ quán phở`, `bác thành`, `đầu bếp phở` | Tóc muối tiêu, ria mép, sơ mi trắng, tạp dề xanh đậm (`noi_canh`, `dua`) |
| `co_tap_hoa` | Cô Hạnh Tạp Hóa | `cô tạp hóa`, `bà tạp hóa`, `chủ tiệm tạp hóa`, `chủ cửa hàng` | Kính, áo hoa xanh ngọc, tạp dề nâu (`tui_do`, `tien`) |
| `anh_cong_an` | Anh Tuấn Công An | `anh công an`, `chú công an`, `công an phường`, `cảnh sát khu vực` | Mũ kê pi & quân phục xanh lá (`bang_ke_hoach`, `the_nhan_vien`) |
| `chu_csgt` | Chú Hùng CSGT | `csgt`, `cảnh sát giao thông`, `chú giao thông`, `anh giao thông` | Mũ kê pi & quân phục vàng nhạt, ria mép (`bang_ke_hoach`, `loa_tay`) |
| `bac_to_truong` | Bác Lâm Tổ Trưởng | `tổ trưởng`, `tổ trưởng dân phố`, `bác tổ trưởng`, `trưởng khu phố` | Tóc bạc, kính, râu ngắn, mũ phớt nâu, sơ mi caro (`loa_tay`, `tap_ho_so`) |

### 3.2. Nhóm nhân vật đời thường / công sở bổ sung
| Mã vai | Tên hiển thị | Từ khóa nhận diện |
| :--- | :--- | :--- |
| `nam` | Nam du học sinh | `nam`, `du học sinh nam`, `sinh viên`, `tôi`, `con trai`, `cậu`, `em trai`, `chàng trai` |
| `nam_lam` | Nam đi làm thêm | `nam đi làm`, `nam làm thêm`, `nhân viên`, `phục vụ` |
| `nu` | Nữ du học sinh | `nữ`, `cô gái`, `em gái`, `chị gái`, `con gái`, `nữ chính`, `cô bé` |
| `ban_nam` | Bạn nam | `bạn cùng phòng`, `bạn nam`, `bạn thân`, `tuấn`, `hùng` |
| `ban_nam2` | Bạn nam tóc vàng | `bạn nam tóc vàng`, `thiếu gia`, `anh lạ`, `anh khóa trên`, `đàn anh` |
| `ban_nu` | Bạn nữ | `bạn nữ`, `nữ phụ`, `nữ phụ trà xanh`, `trà xanh`, `em họ` |
| `ban_nu2` | Bạn nữ tóc ngắn | `bạn nữ tóc ngắn`, `chị khóa trên`, `đàn chị` |
| `me` | Mẹ quê | `mẹ`, `mẹ quê`, `bà mẹ`, `má` |
| `bo` | Bố quê | `bố`, `ba`, `bố quê`, `ông bố`, `cha` |
| `ba` | Bà | `bà`, `bà nội`, `bà ngoại`, `bà cụ`, `bà lão` |
| `ong` | Ông | `ông`, `ông nội`, `ông ngoại`, `ông cụ`, `ông lão`, `lão gia`, `sư phụ` |
| `co_hang_xom` | Cô hàng xóm | `cô hàng xóm`, `cô tám`, `cô tư`, `hàng xóm`, `thím`, `dì`, `bác gái`, `cô` |
| `chu_hang_xom` | Chú hàng xóm | `chú hàng xóm`, `ông hàng xóm`, `chú ba`, `chú`, `bác`, `bác trai` |
| `ba_chu` | Bà chủ nhà | `bà chủ`, `chủ nhà`, `bà chủ nhà`, `bà chủ quán`, `mẹ chồng`, `phu nhân` |
| `chu_quan` | Chủ quán | `chủ quán`, `ông chủ quán`, `chú chủ quán`, `đầu bếp` |
| `tu_van` | Anh tư vấn | `anh tư vấn`, `tư vấn viên`, `tư vấn`, `trợ lý`, `quản gia`, `quản lý` |
| `co_giao` | Cô giáo | `cô giáo`, `giáo viên`, `nữ tổng tài`, `cô nhân viên`, `lễ tân` |
| `thay_giao` | Thầy giáo | `thầy giáo`, `thầy`, `giáo sư`, `hiệu trưởng` |
| `tong_tai` | Tổng tài | `tổng tài`, `giám đốc`, `chủ tịch`, `chú rể`, `chàng rể` |
| `nu_tong_tai` | Quý cô | `quý cô`, `tiểu thư`, `cô dâu`, `cô chủ`, `bà hoàng` |
| `bac_si` | Bác sĩ | `bác sĩ`, `thần y` |
| `y_ta` | Y tá | `y tá`, `bảo mẫu` |
| `bao_ve` | Bảo vệ | `bảo vệ`, `công an`, `cảnh sát`, `vệ sĩ`, `đại ca`, `hải quan` |
| `be_trai` | Bé trai | `bé trai`, `cậu bé`, `em bé`, `thằng bé`, `cháu trai` |
| `be_gai` | Bé gái | `bé gái`, `cô bé con`, `cháu gái`, `con bé` |

### 3.3. Nhóm nhân vật cổ tích
`trai_ngheo` (Chàng trai nghèo), `co_tam` (Cô Tấm), `co_cam` (Cô Cám), `di_ghe` (Dì ghẻ), `but` (Ông Bụt), `vua` (Nhà vua), `hoang_hau` (Hoàng hậu), `hoang_tu` (Hoàng tử), `cong_chua` (Công chúa), `linh` (Lính hầu), `phu_ong` (Phú ông), `me_ngheo` (Mẹ nghèo), `yeu_quai` (Yêu quái).

### 3.4. Tự tạo thêm vai mới bằng mô tả (`VẼ NGƯỜI:`)
Cú pháp: `VẼ NGƯỜI: <tên> = <người gốc>, <áo + màu>, <quần/váy + màu>, <tóc + màu>, <mũ + màu>, <chi tiết khác>`

---

## 4. Danh sách đầy đủ Bối cảnh (`CẢNH:`)

### 4.1. Bối cảnh văn phòng Méo Cam Studio (ưu tiên dùng)
**Trong văn phòng:**
- `vp_lam_viec` — Khu làm việc chung (`khu làm việc`, `văn phòng chung`, `bàn làm việc`, `chỗ làm`, `trong văn phòng`, `công ty`, `open office`)
- `vp_sep` — Phòng sếp giám đốc (`phòng sếp`, `phòng giám đốc`, `phòng chủ tịch`, `bàn sếp`)
- `vp_hop` — Phòng họp công ty (`phòng họp công ty`, `phòng họp`, `phòng thuyết trình`, `buổi họp`, `họp team`, `meeting room`)
- `vp_pantry` — Phòng pantry nghỉ trưa (`pantry`, `phòng nghỉ trưa`, `chỗ pha cà phê`, `phòng trà`, `quầy cà phê văn phòng`)
- `vp_le_tan` — Sảnh lễ tân công ty (`lễ tân`, `sảnh lễ tân`, `sảnh công ty`, `quầy lễ tân`)
- `vp_thang_may` — Hành lang thang máy (`thang máy`, `hành lang`, `chờ thang máy`, `sảnh thang máy`)
- `van_phong` — Văn phòng Méo Cam Studio (`văn phòng`, `méo cam studio`, `studio`, `phòng làm việc`)

**Ngoài văn phòng & Lân cận:**
- `ngoai_cong_ty` — Ngoài tòa nhà công ty (`ngoài công ty`, `ngoài văn phòng`, `trước công ty`, `cổng công ty`, `tòa nhà công ty`, `tan làm`)
- `via_he_cty` — Vỉa hè cạnh công ty (`vỉa hè công ty`, `lề đường`, `đi bộ vỉa hè`)
- `duong_canh_cty` — Đường cạnh công ty (`đường trước công ty`, `mặt đường`, `đường lớn`, `ngã tư`)
- `san_thuong_cty` — Sân thượng công ty (`sân thượng`, `ban công`, `ban công công ty`, `rooftop`)
- `ham_xe_cty` — Hầm gửi xe công ty (`hầm xe`, `bãi xe`, `gửi xe`, `nhà xe công ty`, `lấy xe`)
- `quan_tra_da` — Quán trà đá vỉa hè (`trà đá`, `quán trà đá`, `vỉa hè`, `cà phê vỉa hè`, `chém gió`)
- `quan_pho` — Quán phở bún (`quán phở`, `quán bún`, `quán bún bò`, `tiệm phở`)
- `tiep_dan_cong_an` — Quầy tiếp dân công an (`phòng tiếp dân`, `tiếp dân công an`, `quầy công an`, `phòng trực ban`)
- `cong_lang` — Cổng làng quê (`cổng làng`, `đầu làng quê`, `lối vào làng`)
- `duong_lang` — Đường làng quê (`đường làng`, `con đường làng`, `ngõ làng`, `đường quê`)

### 4.2. Bối cảnh đô thị / đời sống
`pho_dem` (Phố đêm), `cua_hang` (Cửa hàng tiện lợi), `quan_mi` (Quán phở & mì), `ga_tau` (Ga tàu điện), `san_bay` (Sân bay), `may_bay` (Trong máy bay), `lop_hoc` (Lớp học), `cong_truong` (Cổng trường đại học), `xuong` (Xưởng làm việc), `phong_tro` (Phòng trọ), `phong_giat` (Phòng giặt đồ), `nha_ba_chu` (Nhà bà chủ / phòng khách), `san_nha_que` (Sân nhà ở quê), `nha_que_trong` (Trong nhà, mâm cơm), `canh_dong` (Cánh đồng làng quê).

### 4.3. Bối cảnh ghép từ khuôn (`canh_khuon.js`)
**Trong nhà:** `tiem_cat_toc` (Tiệm cắt tóc), `phong_an` (Phòng ăn), `nha_bep` (Nhà bếp), `phong_ngu` (Phòng ngủ), `ky_tuc_xa` (Ký túc xá), `benh_vien` (Phòng bệnh), `phong_kham` (Phòng khám), `hieu_thuoc` (Hiệu thuốc), `ngan_hang` (Ngân hàng), `buu_dien` (Bưu điện), `quan_ca_phe` (Quán cà phê), `tiem_banh` (Tiệm bánh), `quan_an` (Quán ăn), `bep_quan` (Bếp nhà hàng), `thu_vien` (Thư viện), `khach_san` (Khách sạn), `phong_gym` (Phòng tập), `nha_ve_sinh` (Nhà vệ sinh), `tiem_quan_ao` (Tiệm quần áo), `tiem_sua_xe` (Tiệm sửa xe), `karaoke` (Phòng karaoke), `phong_khach` (Phòng khách), `tiec` (Tiệc sinh nhật), `don_canh_sat` (Đồn cảnh sát), `san_khau_nha` (Sân khấu).

**Ngoài trời:** `cong_vien` (Công viên), `bai_bien` (Bãi biển), `ben_xe` (Bến xe), `cong_truong_xd` (Công trường), `hoi_cho` (Hội chợ), `khu_vui_choi` (Khu vui chơi), `khu_pho` (Khu phố), `bai_do_xe` (Bãi đỗ xe), `rap_xiec` (Rạp xiếc), `nong_trai` (Nông trại), `be_boi` (Bể bơi).

### 4.4. Bối cảnh cổ tích
`lang_da` (Làng cổ), `nha_tranh` (Nhà tranh), `trong_nha_tranh` (Trong nhà tranh), `rung_than` (Rừng thần), `ao_sen` (Ao sen), `ben_song` (Bến sông), `cho_que` (Chợ quê xưa), `cung_vua` (Cung vua), `san_rong` (Sân rồng), `hang_kho_bau` (Hang kho báu), `thuy_cung` (Thủy cung), `nui_tien` (Núi tiên).

### 4.5. Tự tạo bối cảnh mới (`VẼ CẢNH:`)
```text
VẼ CẢNH: <tên> | trong nhà hoặc ngoài trời | sáng, chiều hoặc đêm | tường #rrggbb | sàn #rrggbb gạch/gỗ/trơn/cỏ/đất
biển: "<TÊN BIỂN>" #rrggbb
sau: <món 1>, <món 2>
tường: <món treo>
bên: <món hai bên>
trần: <món treo trần>
```

---

## 5. Danh sách đầy đủ Cảm xúc & Trạng thái khuôn mặt (`NET`)

| Mã trạng thái | Từ khóa gọi trong ngoặc `( ... )` | Đặc trưng hiển thị |
| :--- | :--- | :--- |
| `n` | `bình thường`, `ấm áp`, `hiền`, `dịu dàng`, `yêu`, `xao xuyến`, `nhẹ nhàng`, `tươi` | Gương mặt tự nhiên, mỉm cười nhẹ |
| `cuoi` | `cười`, `mừng` | Mắt cười cong nhắm, tươi vui |
| `vui` | `vui`, `vui vẻ`, `hạnh phúc`, `hớn hở`, `tươi vui`, `thích thú` | Mắt mở to long lanh, má hồng, miệng cười rộng |
| `het` | `mừng rỡ`, `sung sướng`, `phấn khích`, `hò reo`, `hào hứng` | Cười há lớn, mắt cười phấn khích |
| `ngai` | `ngại`, `đỏ mặt`, `ngượng`, `xấu hổ`, `e thẹn`, `bẽn lẽn`, `ngại ngùng` | **Hai má & sống mũi đỏ ửng kèm vạch `///`**, mắt liếc e thẹn, miệng `w`, giọt mồ hôi |
| `gian_hon` | `giận hờn`, `hờn dỗi`, `dỗi`, `phồng má`, `hờn`, `giận dỗi` | Má phồng đỏ, lông mày nhíu, liếc mắt, miệng chu lệch |
| `ghet` | `ghét`, `chán ghét`, `khó chịu`, `ác cảm`, `kỳ thị`, `nhăn mặt`, `cau có`, `khinh` | Bóng tối trên trán, mắt liếc, lông mày lệch, miệng méo |
| `tuc` | `tức`, `tức giận`, `tức điên`, `nổi điên`, `nổi đóa`, `điên tiết`, `cay cú`, `uất ức` | Trán ửng đỏ, lông mày gắt, **dấu gân giận 💢 trên trán** |
| `gian` | `giận`, `quát`, `gằn`, `độc ác`, `cáu`, `bực`, `hét` | Lông mày nhíu sâu, miệng quát |
| `buon_non` | `buồn nôn`, `mắc ói`, `ói`, `nôn nao`, `say xe`, `muốn nôn`, `phát ốm` | **Mặt xanh**, mắt nhắm `> <`, miệng lượn sóng, giọt mồ hôi |
| `chong_mat` | `chóng mặt`, `choáng`, `choáng váng`, `hoa mắt`, `xây xẩm`, `xỉu`, `ngất`, `say sẩm` | **Mắt xoáy ốc quay liên tục**, miệng há ngơ ngác |
| `can_loi` | `cạn lời`, `bó tay`, `ngán ngẩm`, `bất lực`, `cứng họng` | Mắt lim dim, bóng tối trên trán, miệng ngang, giọt mồ hôi to |
| `ngac` | `sốc`, `hoảng`, `giật mình`, `sợ`, `kinh ngạc`, `ngạc nhiên`, `bất ngờ`, `ngơ`, `khó hiểu`, `tái mặt` | Mắt mở to, đồng tử co, miệng chữ O |
| `khoc` | `khóc`, `nức nở`, `đau`, `mếu` | Mắt rưng rưng, nước mắt chảy |
| `buon` | `buồn`, `ái ngại`, `lo`, `thương`, `mệt`, `nhớ`, `tủi`, `thở dài`, `run`, `hối hận`, `bối rối` | Lông mày cụp, ánh mắt trầm |
| `vua` | `vênh`, `nhếch`, `kiêu`, `mỉa`, `đắc ý`, `tự hào`, `tinh nghịch`, `nham hiểm`, `gian xảo` | Một mày nhướn, cười nhếch mép |
| `lanh` | `lạnh`, `nghiêm`, `tỉnh bơ`, `quyết tâm`, `bình thản` | Mắt hẹp nghiêm nghị, miệng phẳng |

---

## 6. Danh sách đầy đủ Cử chỉ & Hành động (`CUCHI`)

- **Di chuyển & vận động:** `đi` (`bước đi`, `đi bộ`, `kéo vali`, `đạp xe`, `đi ra`, `bỏ đi`), `chạy` (`chạy vội`, `chạy theo`, `chạy nhanh`), `chạy nước rút` (`chạy bán sống bán chết`, `bỏ chạy`), `đi vào` (`bước vào`, `vào`), `nhảy` (`nhảy lên`, `bật nhảy`), `nhảy mừng` (`tung tăng`), `nhảy cẫng` (`nhảy cao`, `nhảy tưng tưng`), `lén lút` (`rình`, `nhòm`, `nhón chân`), `bật ngửa` (`xỉu ngang`, `ngã ngửa`), `quay lưng` (`quay đi`, `quay mặt`), `quỳ`, `ngồi` (`ngồi xuống`, `ngồi bệt`, `ngồi một mình`), `ngồi xổm` (`cúi thấp`, `núp`), `vấp ngã` (`té ngã`, `trượt chân`), `đá` (`sút`), `lùi lại` (`giật lùi`), `đẩy` (`đẩy bàn`, `xô`), `kéo` (`kéo cửa`), `ném` (`quăng`), `bắt` (`chụp lấy`), `gãi đầu`, `ngước nhìn`, `cúi nhìn`, `tựa` (`dựa tường`), `hét` (`hét to`, `la lớn`), `chạy tới` (`lao tới`).
- **Hoạt động văn phòng:** `ký giấy` (`ký tên`, `ký`, `đặt bút ký`, `viết giấy`), `đóng dấu` (`đập dấu`, `cộp dấu`, `đóng mộc`), `in máy` (`photo`, `in tài liệu`, `đứng máy in`, `bấm máy in`), `đập bàn` (`vỗ bàn`), `tung giấy` (`ném giấy`, `quăng hồ sơ`, `xé giấy`), `bắt tay` (`chốt kèo`), `gõ máy` (`đánh máy`, `gõ phím`, `gõ laptop`, `làm máy tính`), `làm việc`, `chỉ bảng` (`thuyết trình`, `trình bày`, `giảng`, `chỉ màn hình`), `uống cà phê` (`uống cafe`, `uống nước`, `nhâm nhi`), `vươn vai` (`duỗi người`, `giãn cơ`), `ngáp` (`buồn ngủ`, `ngủ gật`), `suy nghĩ` (`nghĩ`, `chống cằm`, `tính toán`, `viết`, `đọc sách`, `học`), `gọi điện` (`nghe điện`, `nghe máy`, `gọi video`), `xem điện thoại` (`nhắn tin`, `đọc tin`, `lướt`, `cầm điện thoại`, `chụp ảnh`), `cầm hộ chiếu` (`giơ vé`, `cầm vé`, `visa`).
- **Phản ứng & tương tác:** `nói` (`kể`, `hỏi`, `thì thầm`, `la`), `chỉ tay` (`chỉ`), `che miệng` (`bịt miệng`), `đưa tay` (`đưa`, `trao`, `mời`, `chìa`, `đỡ`), `nhận đồ` (`đón lấy`, `nhận lấy`), `gọi món` (`đặt món`, `order`), `phục vụ` (`bưng đồ`, `dọn món`), `trả tiền` (`thanh toán`, `tính tiền`), `rót trà` (`rót nước`, `pha trà`), `gói hàng` (`gói xôi`, `bọc hàng`, `múc xôi`), `cân hàng` (`cân hoa quả`, `cân trái cây`), `lau cốc` (`rửa cốc`, `lau ly`), `mời khách` (`chào khách`, `mời vào`), `bấm thang máy` (`gọi thang máy`), `chờ đợi` (`đứng chờ`, `chờ xe`), `nhìn quanh` (`ngó nghiêng`, `quan sát`), `chào nghiêm` (`báo cáo`), `đứng dậy` (`đứng lên`, `rời ghế`), `nhìn tay`, `đút túi`, `khoanh tay`, `chống nạnh`, `giơ tay` (`ăn mừng`, `reo`), `giơ cao`, `vẫy tay` (`vẫy`, `chào tay`, `tạm biệt`), `ôm đầu` (`vò đầu`, `gãi đầu`), `cúi chào` (`cúi đầu`, `cúi gập`, `chào`, `xin lỗi`), `gật đầu`, `lắc đầu`, `vỗ tay`, `ôm`, `chắp tay` (`van xin`, `cầu xin`, `lạy`, `khấn`), `tát` (`đánh`), `thở dài`, `run` (`run rẩy`, `rét`), `lau nước mắt` (`quệt nước mắt`, `dụi mắt`), `lau mồ hôi` (`lau trán`), `giật mình` (`hoảng hốt`, `giật nảy`, `hốt hoảng`), `chóng mặt` (`choáng`, `hoa mắt`, `xây xẩm`), `buồn nôn` (`mắc ói`, `nôn nao`), `giận hờn` (`dỗi`, `hờn dỗi`, `quay mặt dỗi`), `bê bát` (`bê`, `bưng`), `ăn` (`ăn mì`, `ăn cơm`, `uống`, `húp`), `làm phép` (`vung gậy`, `hóa phép`).

---

## 7. Danh sách đầy đủ Đạo cụ (`VAT`)

Dùng trong ngoặc bằng động từ + tên đồ (ví dụ `cầm laptop`, `xách túi`, `kéo vali`) hoặc `ĐẶT: <tên>` cho đồ đặt sàn.

- **Đạo cụ văn phòng (`cam_tay2.js`):**
  - Một tay (`mot`): `ly_cafe` (ly cà phê), `the_nhan_vien` (thẻ nhân viên), `mic_quay` (micro thu âm), `con_dau` (con dấu đỏ), `loa_tay` (loa cầm tay)
  - Hai tay (`hai`): `tap_ho_so` (tập hồ sơ), `hop_com` (hộp cơm trưa), `bang_ke_hoach` (bảng kế hoạch), `xap_giay` (xấp giấy in), `giay_ky` (tờ giấy ký), `tai_lieu_do` (bìa trình ký)
- **Đạo cụ nghề nghiệp đời thường (`cam_tay2.js`):**
  - `xung_xoi` (xửng xôi), `goi_xoi` (gói xôi lá chuối), `am_tra` (ấm trà), `phich_nuoc` (phích nước nóng), `khay_tra` (khay trà đá), `can_dia` (cân đĩa hoa quả), `ve_so` (xấp vé số)
- **Cầm một tay (`mot`):** `tien` (tiền), `phong_bi` (phong bì), `hoa` (bó hoa), `coc` (cốc nước), `chia_khoa` (chìa khóa), `qua` (quả táo), `but` (cây bút), `mic` (micro), `keo` (cái kéo), `luoc` (cái lược), `may_say` (máy sấy tóc), `guong_tay` (cái gương), `den_pin` (đèn pin), `dao` (con dao), `dua` (đôi đũa), `banh_mi` (bánh mì), `kem` (cây kem), `chuoi` (nải chuối), `ngo` (bắp ngô), `chai` (chai rượu), `lo_thuoc` (lọ thuốc), `sao` (cây sáo), `dien_thoai_` (điện thoại cũ), `dong_ho_` (đồng hồ), `nhan` (chiếc nhẫn), `kinh_lup` (kính lúp), `bua` (cái búa), `quat_giay` (quạt giấy), `the` (tấm thẻ), `ban_la` (bàn là).
- **Cầm hai tay (`hai`):** `giay` (tờ giấy), `sach` (quyển sách), `giay_khen` (bằng khen), `buc_anh` (bức ảnh), `hop_qua` (hộp quà), `banh` (bánh sinh nhật), `may_anh` (máy ảnh), `laptop` (máy tính), `ca` (con cá), `noi_` (nồi cơm), `gau_bong` (gấu bông), `noi_canh` (nồi canh), `meo` (con mèo), `cho` (con chó), `tho` (con thỏ), `heo` (con lợn), `ga` (con gà), `pizza` (bánh pizza), `dia_do_an` (đĩa đồ ăn), `dua_hau` (quả dưa hấu), `dan_ghi_ta` (đàn ghi ta), `trong_` (cái trống), `bong_da` (quả bóng), `khan` (cái khăn), `ao` (cái áo), `giay_` (đôi giày), `mu` (cái mũ), `bao` (bao gạo), `cup` (chiếc cúp), `bang_go` (tấm biển), `em_be` (em bé), `binh_hoa` (bình hoa), `ro_bot` (rô bốt).
- **Vật dài (`dai`):** `riu` (rìu), `riu_vang` (rìu vàng), `riu_bac` (rìu bạc), `gay` (cây gậy), `gay_phep` (gậy phép), `choi` (cây chổi), `kiem` (thanh kiếm), `o` (cái ô), `can_cau` (cần câu), `cuoc` (cái cuốc), `co` (lá cờ), `may_hut_bui` (máy hút bụi).
- **Xách (`xach`):** `tui` (túi xách), `tui_do` (túi đồ), `gio` (cái giỏ), `xo` (xô nước), `den_long` (đèn lồng), `trung` (làn trứng), `gio_hoa` (giỏ hoa).
- **Kéo (`keo`):** `vali` (vali).
- **Đặt dưới sàn (`dat`):** `ban` (cái bàn), `ghe` (cái ghế), `cay` (chậu cây), `xe_may` (xe máy), `thung` (đống thùng), `may_giat` (máy giặt), `tu_lanh` (tủ lạnh), `xe_dap` (xe đạp), `giuong` (cái giường).
- **Tự khai báo đồ mới (`VẼ ĐỒ:`):**
  `VẼ ĐỒ: <tên đồ> | khuôn: <khuôn> | màu: #chính #phụ | chữ: "<CHỮ>"`
  *(Các khuôn hỗ trợ: `hộp`, `túi`, `chai`, `lọ`, `cốc`, `bát`, `đĩa`, `thẻ`, `tờ`, `sách`, `gậy`, `dụng cụ`, `máy`, `quả tròn`, `quả dài`, `thú`, `bó`, `vải`, `cầu`, `thùng`)*
- **Phụ kiện mặt/đầu trong ngoặc:** `đeo kính`, `bỏ kính`, `đội nón`, `bỏ nón`.
- **Mũ hỗ trợ khi tạo vai bằng `VẼ NGƯỜI:`:** `bao_hiem`, `cong_nhan`, `luoi_trai`, `len`, `kepi`, `dau_bep`, `rom`, `phot`, `tot_nghiep`, `noel`, `vuong_mien`, `no`, `hoa_toc`, `bang_do`, `tai_nghe`, `khan_dau`, `y_ta`, `phu_thuy`, `tai_meo`, `mu_meo`.

---

## 8. Danh sách Hiệu ứng (`HIỆU ỨNG:` & lệnh đặc biệt)

- **`HOOK: <tiêu đề> [| <phụ đề>]`** — Màn hình Hook mở đầu giữ chân 0–3s (tia sáng + rung máy + nhãn nổi).
- **`LUẬT: <nội dung>`** — Thẻ nội quy đóng dấu đỏ `BẮT BUỘC` + tự động ghim thanh `LUẬT` ở trên màn hình (`LUẬT: TẮT` để ẩn).
- **`GIẤY: <tiêu đề> | <nội dung> [| <con dấu>]`** (hoặc `THÔNG BÁO:`) — Tờ giấy/clipboard viết chữ dần + nét chữ ký + đóng dấu đỏ.
- **`TWIST: <chữ>`** (hoặc `BẤT NGỜ:`) — Cú lật kèo (chớp trắng + rung mạnh + tia tốc độ đỏ vàng).
- **`RUNG:`** / **`RUNG: mạnh`** — Rung khung hình + chớp sáng tạo lực nhấn.
- **`ĐẾM NGƯỢC: <nhãn>`** — Hiệu ứng đếm ngược `3 → 2 → 1` tạo căng thẳng.
- **`GIỚI THIỆU: <vai> [(cảm xúc, cử chỉ)] | <chức danh>`** — Sóng xung kích ánh sáng + hào quang kép xoay theo màu vai + sao 4 cánh lấp lánh + bảng tên Anime trượt vào.
- **`NỔI BẬT: <vai> [(cảm xúc, cử chỉ)]`** — Tia sáng tập trung + sao lấp lánh quanh 1 nhân vật.
- **`HIỆU ỨNG:`** `lấp lánh` · `sốc` · `tim` · `giận` · `ý tưởng` · `mồ hôi` · `chóng mặt` (sao xoay quanh đầu) · `buồn nôn` (bong bóng xanh).
- **`XOÁY: <chữ>`** — Chuyển cảnh xoáy kèm chữ nhấn mạnh.
- **`BẢNG: <tiêu đề>`** — Bảng số liệu động (thêm dòng `+ <tên> = <số>`).
- **`CHỮ: <chữ>`** / **`NGHĨ (<vai>): <chữ>`** / **`KẾT: <dòng 1> | <dòng 2>`** — Chữ nhấn mạnh / suy nghĩ / kết phim.
