# BÁO CÁO AUDIT & BASELINE HIỆU NĂNG RENDERER — P7.0

**Ngày đo:** 2026-12-30  
**Script benchmark:** [benchmark_renderer_p7.mjs](file:///d:/meo-cam-anime/anime/benchmark_renderer_p7.mjs) (`--tag=before`)  
**Dữ liệu thô:** [benchmark_before.json](file:///d:/meo-cam-anime/docs/screenshots/p7_renderer/benchmark_before.json)  
**Fixture chuẩn:** [vertical_slice_p6_camera.json](file:///d:/meo-cam-anime/episodes/khu_pho_bo/vertical_slice_p6_camera.json) (2 nhân vật SDF `bo_sinh_vien`, `chu_xe_om` + 1 động vật `cho_muc` + 4 dynamic props + Quán Bo 20,328 vertices).

---

## 1. Môi trường đo Baseline

| Thành phần | Thông số thực tế |
|---|---|
| **OS** | `win32 10.0.26300 (x64)` |
| **CPU** | `13th Gen Intel(R) Core(TM) i5-13420H (12 threads)` |
| **Node.js** | `v25.0.0` |
| **WebGL2 Backend (1)** | **ANGLE SwiftShader CPU** (`Vulkan 1.3.0 SwiftShader Device (Subzero)`) |
| **WebGL2 Backend (2)** | **Mesa/Lavapipe:** *Không khả dụng trên máy Windows local* (yêu cầu Linux Vulkan ICD `lvp_icd`; không giả lập số liệu, sẽ đo trên GitHub Actions `ubuntu-latest` ở P8). |

---

## 2. Kết quả Baseline (Before Optimization)

| Nhóm | Chỉ số | SwiftShader `540×960` (12 frames) | SwiftShader `1080×1920` (4 frames) |
|---|---|---:|---:|
| **Tổng thể** | Average frame time | **2,158.03 ms** | **296.95 ms** |
| | P50 frame time | **1,086.10 ms** | **22.40 ms** |
| | P95 frame time | **7,448.50 ms** | **1,100.90 ms** |
| | Effective FPS | **0.46 FPS** | **3.37 FPS** |
| **Shader** | Compile & link time | **335.60 ms** | **335.60 ms** |
| | Shader program count | **5 programs** | **5 programs** |
| **GPU/CPU calls** | Draw calls / frame | **15.5** | **16.0** |
| | Buffer uploads / frame | **3.8** | **4.0** |
| | Texture uploads / frame | **4.0** | **4.0** |
| | `gl.finish()` calls / frame | **6.8** | **7.0** |
| | `gl.getUniformLocation()` / frame | **298.0** | **305.0** |
| **SDF Workload** | Max raymarch steps | **64** | **64** |
| | Soft-shadow steps | **14** | **14** |
| | Outline texture samples (`FS2`) | **20** | **20** |
| | Early depth discard trước raymarch | **Không** | **Không** |
| | Distance LOD | **Không** | **Không** |
| **Mesh & Culling** | Visible meshes | **15** | **17** |
| | Culled meshes / frame | **0** | **0** |
| **Cache** | Stage cache hit rate | **86.7%** | **90.0%** |
| | Prop mesh cache hit rate | **84.6%** | **88.9%** |
| **Compositing** | Shared multi-actor depth buffer | **FALSE (Lỗi P6.1)** | **FALSE (Lỗi P6.1)** |
| **Memory (est.)** | Texture memory | **23.79 MB** | **80.15 MB** |
| | Buffer memory | **1.72 MB** | **3.12 MB** |

---

## 3. Phân tích Nút thắt & Lỗi phát hiện từ Audit Source Code

1. **Lỗi Rendering Correctness (P7.1 — Nghiêm trọng):**
   - `ActionEngine.renderDynamicProps()` ([actions/index.js](file:///d:/meo-cam-anime/anime/actions/index.js)) và `AnimalFactory.renderAnimal()` ([animals/animal_factory.js](file:///d:/meo-cam-anime/anime/animals/animal_factory.js)) truyền `nguoi: sceneObj.P.tN` thay vì depth của các nhân vật SDF.
   - `Nguoi3D.ve()` ([nguoi3d.js](file:///d:/meo-cam-anime/anime/nguoi3d.js)) xóa `tN` mỗi lần vẽ nhân vật, nên không tồn tại depth tổng hợp đa nhân vật.
2. **CPU Sync & WebGL2 Overhead (P7.5):**
   - **6.8–7.0 lần `gl.finish()`/frame** (`Phong.ve`, `Nguoi3D.ve`, `VeVat.ve`) gây pipeline stall nặng trên SwiftShader (khiến P95 vọt lên `7,448.5 ms`).
   - **298–305 lần `gl.getUniformLocation()`/frame** lặp lại đồng bộ trên mọi pass.
   - **4 lần `texImage2D` + `generateMipmap`/frame** dù texture áo (`tS`) và mặt (`tF`) không đổi.
3. **SDF Raymarching & Outline Workload (P7.2):**
   - `FS1` chạy 64 bước raymarch + 14 bước soft-shadow kể cả trên các pixel đã bị quầy/tường che khuất trước đó (lãng phí ~40% workload).
   - Chưa có distance LOD deterministic cho nhân vật ở xa.
   - `FS2` lấy 20 mẫu texture/pixel trên toàn bộ scissor box.
4. **Mesh, Dynamic Prop & Environment Cache (P7.3 / P7.4):**
   - `VeVat.ve()` cấp phát `new Float32Array` mới + `bufferData` mới mỗi draw call, chưa có frustum culling cho dynamic props & animals.
   - `veCanh()` vẽ lại `Phong.ve()` + `nenTroi()` mỗi frame kể cả khi camera & scene tĩnh hoàn toàn.

---

## 4. Mục tiêu tối ưu P7 (dựa trên Baseline)

- **Correctness:** Sửa triệt để Shared Multi-Actor Depth Buffer (`sharedDepthEnabled = true`), đạt 100% order-independent depth occlusion giữa Mesh ↔ SDF ↔ Dynamic Props ↔ Animals.
- **WebGL2 CPU Calls:** Giảm `gl.finish()` từ `6.8` → **`0`**, giảm `gl.getUniformLocation()` từ `298` → **`0`** (sau warm-up), giảm `texUploads` thừa ≥ 50%.
- **Frame Time (SwiftShader `540×960`):** Giảm đáng kể cả Average, P50 và đặc biệt P95 mà vẫn giữ nguyên 100% chất lượng hình ảnh và pixel-level depth occlusion.
