// CAMERA SHOT REGISTRY & LENS/FOV CONVERTER — 14 SHOT TYPES (Phase 6)
// Quy ước cảm biến dọc 9:16 (height = 36mm full-frame vertical equivalent, viewport 1080x1920):
// focal_length (mm) -> f (px) = (focal_length / 36) * viewport.height
// fov_deg (vertical) = 2 * atan(viewport.height / (2 * f)) * 180 / PI
// Quy tắc ưu tiên: focal_length > fov > default focal_length của shot type.
(function (root) {
  const NS = root.CameraDirector || (root.CameraDirector = {});

  const SENSOR_H_MM = 36.0;
  const DEFAULT_VP = { width: 1080, height: 1920 };

  function focalLengthToPx(focalMm, vp = DEFAULT_VP) {
    const fl = Math.max(14, Math.min(200, Number(focalMm) || 35));
    return Number(((fl / SENSOR_H_MM) * vp.height).toFixed(2));
  }

  function fovDegToPx(fovDeg, vp = DEFAULT_VP) {
    const clamped = Math.max(10, Math.min(110, Number(fovDeg) || 54));
    const rad = (clamped * Math.PI) / 180;
    return Number((vp.height / (2 * Math.tan(rad * 0.5))).toFixed(2));
  }

  function pxToFovDeg(fPx, vp = DEFAULT_VP) {
    const rad = 2 * Math.atan(vp.height / (2 * Math.max(100, Number(fPx) || 1330)));
    return Number(((rad * 180) / Math.PI).toFixed(2));
  }

  function pxToFocalLength(fPx, vp = DEFAULT_VP) {
    return Number((((Number(fPx) || 1330) / vp.height) * SENSOR_H_MM).toFixed(2));
  }

  // Giải quyết lens theo thứ tự ưu tiên focal_length > fov > shot default
  function resolveLens(shotCfg, shotDef, vp = DEFAULT_VP) {
    let fPx, source;
    if (shotCfg && Number.isFinite(shotCfg.focal_length) && shotCfg.focal_length > 0) {
      fPx = focalLengthToPx(shotCfg.focal_length, vp);
      source = 'focal_length';
    } else if (shotCfg && Number.isFinite(shotCfg.fov) && shotCfg.fov > 0) {
      fPx = fovDegToPx(shotCfg.fov, vp);
      source = 'fov';
    } else {
      fPx = focalLengthToPx((shotDef && shotDef.defaultFocalLength) || 35, vp);
      source = 'shot_default';
    }
    return {
      f: fPx,
      focal_length: pxToFocalLength(fPx, vp),
      fov_deg: pxToFovDeg(fPx, vp),
      source,
      // Renderer hiện tại chưa có optical DOF thực sự; focus_distance chỉ lưu metadata
      focus_distance: (shotCfg && Number.isFinite(shotCfg.focus_distance)) ? shotCfg.focus_distance : null,
      optical_dof_supported: false
    };
  }

  class ShotRegistry {
    constructor() {
      this.shots = new Map();
    }

    register(def) {
      if (!def || !def.type) throw new Error('Shot definition requires type.');
      if (this.shots.has(def.type)) throw new Error(`DUPLICATE_SHOT_TYPE: "${def.type}"`);
      this.shots.set(def.type, {
        type: def.type,
        category: def.category || 'framing',
        defaultFocalLength: def.defaultFocalLength || 35,
        distance: def.distance ?? 3.4,
        heightOffset: def.heightOffset ?? 1.28,
        hor: def.hor ?? 940,
        lateralOffset: def.lateralOffset ?? 0,
        allowTightCrop: !!def.allowTightCrop,
        motionMode: def.motionMode || 'static',
        priority: def.priority ?? 50,
        description: def.description || ''
      });
      return this;
    }

    has(type) { return this.shots.has(type); }
    get(type) { return this.shots.get(type) || null; }
    listTypes() { return [...this.shots.keys()]; }
  }

  const registry = new ShotRegistry();

  // 14 loại shot điện ảnh bắt buộc với hành vi framing & chuyển động khác biệt thực sự
  const DEFINITIONS = [
    // Establishing & framing
    { type: 'wide', category: 'framing', defaultFocalLength: 24, distance: 4.9, heightOffset: 1.48, hor: 960, priority: 30, description: 'Khung rộng toàn cảnh môi trường và bố cục tổng thể.' },
    { type: 'establishing', category: 'framing', defaultFocalLength: 22, distance: 5.5, heightOffset: 1.65, hor: 980, motionMode: 'slow_push', priority: 60, description: 'Giới thiệu địa điểm, không gian và vị trí các nhân vật.' },
    { type: 'medium', category: 'framing', defaultFocalLength: 38, distance: 3.1, heightOffset: 1.28, hor: 930, priority: 50, description: 'Trung cảnh ưu tiên thân trên và tương tác hội thoại.' },
    { type: 'close_up', category: 'framing', defaultFocalLength: 62, distance: 2.05, heightOffset: 1.46, hor: 910, priority: 70, description: 'Cận cảnh khuôn mặt và biểu cảm nhân vật.' },
    { type: 'extreme_close_up', category: 'framing', defaultFocalLength: 92, distance: 1.45, heightOffset: 1.50, hor: 900, allowTightCrop: true, priority: 75, description: 'Siêu cận tập trung chi tiết mắt, bàn tay hoặc vật thể.' },
    { type: 'two_shot', category: 'framing', defaultFocalLength: 32, distance: 3.65, heightOffset: 1.32, hor: 940, priority: 65, description: 'Giữ đồng thời hai nhân vật tương tác trong cùng khung hình.' },
    // Dialogue & reaction
    { type: 'over_the_shoulder', category: 'dialogue', defaultFocalLength: 46, distance: 2.65, heightOffset: 1.42, hor: 925, lateralOffset: 0.42, priority: 68, description: 'Quay qua vai nhân vật tiền cảnh hướng tới người đối diện.' },
    { type: 'reaction', category: 'dialogue', defaultFocalLength: 56, distance: 2.25, heightOffset: 1.44, hor: 915, priority: 72, description: 'Tập trung biểu cảm phản ứng của người nghe.' },
    // Motion & object emphasis
    { type: 'tracking', category: 'motion', defaultFocalLength: 36, distance: 3.3, heightOffset: 1.25, hor: 935, motionMode: 'tracking', priority: 62, description: 'Di chuyển song song theo chuyển động của đối tượng.' },
    { type: 'insert', category: 'object', defaultFocalLength: 76, distance: 1.55, heightOffset: 0.98, hor: 940, allowTightCrop: true, priority: 78, description: 'Cận cảnh nhấn mạnh đạo cụ hoặc thao tác tay.' },
    { type: 'follow', category: 'motion', defaultFocalLength: 34, distance: 3.55, heightOffset: 1.35, hor: 945, motionMode: 'follow', priority: 60, description: 'Bám theo phía sau/chéo nhân vật hoặc động vật đang di chuyển.' },
    { type: 'dolly', category: 'motion', defaultFocalLength: 38, distance: 3.8, heightOffset: 1.32, hor: 935, motionMode: 'dolly', priority: 64, description: 'Tịnh tiến camera liên tục lại gần hoặc ra xa chủ thể.' },
    { type: 'pan', category: 'motion', defaultFocalLength: 34, distance: 3.9, heightOffset: 1.38, hor: 940, motionMode: 'pan', priority: 58, description: 'Lia máy ngang quanh trục dọc quét qua không gian/nhân vật.' },
    { type: 'tilt', category: 'motion', defaultFocalLength: 36, distance: 3.6, heightOffset: 1.25, hor: 940, motionMode: 'tilt', priority: 58, description: 'Nghiêng góc máy dọc từ thấp lên cao hoặc cao xuống thấp.' }
  ];

  for (const d of DEFINITIONS) registry.register(d);

  NS.SENSOR_H_MM = SENSOR_H_MM;
  NS.focalLengthToPx = focalLengthToPx;
  NS.fovDegToPx = fovDegToPx;
  NS.pxToFovDeg = pxToFovDeg;
  NS.pxToFocalLength = pxToFocalLength;
  NS.resolveLens = resolveLens;
  NS.ShotRegistry = ShotRegistry;
  NS.shotRegistry = registry;
})(typeof window !== 'undefined' ? window : globalThis);
