// MATERIAL LIBRARY — THƯ VIỆN VẬT LIỆU ANIME 3D THỐNG NHẤT (Phase 3)
// Kết hợp bảng màu anime palette + mã shader cel-shading (M) của phong.js + procedural variation + material cache.
(function (root) {
  const NS = root.ProceduralAssetFactory || (root.ProceduralAssetFactory = {});

  const PALETTE = {
    // Building
    concrete:       { category: 'building', color: '#c8c4bc', accent: '#9e9a92', shader_mat: 1, roughness: 0.85 },
    painted_wall:   { category: 'building', color: '#f2e4cc', accent: '#d8c2a0', shader_mat: 1, roughness: 0.78 },
    brick:          { category: 'building', color: '#c46248', accent: '#8e3d2b', shader_mat: 0.5, roughness: 0.88 },
    tile:           { category: 'building', color: '#b9573c', accent: '#8a3a28', shader_mat: 10, roughness: 0.72 },
    metal_shutter:  { category: 'building', color: '#7890a4', accent: '#536878', shader_mat: 0, roughness: 0.45 },
    glass:          { category: 'building', color: '#bfe8f8', accent: '#e6f8fd', shader_mat: 6, roughness: 0.12 },
    wood:           { category: 'building', color: '#b9784c', accent: '#7a4a2c', shader_mat: 3, roughness: 0.68 },
    // Street
    asphalt:        { category: 'street', color: '#535866', accent: '#3e424e', shader_mat: 1, roughness: 0.92 },
    sidewalk:       { category: 'street', color: '#ccc6bc', accent: '#b2aca2', shader_mat: 11, roughness: 0.86 },
    cement:         { category: 'street', color: '#aeb2ba', accent: '#8c9098', shader_mat: 1, roughness: 0.88 },
    road_marking:   { category: 'street', color: '#f7f3e3', accent: '#ffd35a', shader_mat: 0, roughness: 0.70 },
    metal:          { category: 'street', color: '#6b7585', accent: '#48505e', shader_mat: 0, roughness: 0.35 },
    rusted_metal:   { category: 'street', color: '#8a5844', accent: '#623a2c', shader_mat: 1, roughness: 0.82 },
    // Food
    bread:          { category: 'food', color: '#e2a24a', accent: '#b87228', shader_mat: 0, roughness: 0.74 },
    vegetable:      { category: 'food', color: '#4da84c', accent: '#2f7a38', shader_mat: 0, roughness: 0.65 },
    meat:           { category: 'food', color: '#c4543e', accent: '#8c3224', shader_mat: 0, roughness: 0.52 },
    sauce:          { category: 'food', color: '#d83828', accent: '#f0a23e', shader_mat: 0, roughness: 0.35 },
    paper_wrap:     { category: 'food', color: '#f5eedc', accent: '#d8c9a8', shader_mat: 1, roughness: 0.82 },
    // Drink
    clear_glass:    { category: 'drink', color: '#d8f1fa', accent: '#ffffff', shader_mat: 0, roughness: 0.14 },
    water:          { category: 'drink', color: '#8fd8f0', accent: '#d8f4ff', shader_mat: 0, roughness: 0.18 },
    ice:            { category: 'drink', color: '#eefaff', accent: '#bfe8f8', shader_mat: 6, roughness: 0.15 },
    tea:            { category: 'drink', color: '#c98834', accent: '#8f561a', shader_mat: 0, roughness: 0.25 },
    plastic_bottle: { category: 'drink', color: '#a8dff5', accent: '#3a86c8', shader_mat: 0, roughness: 0.28 },
    // Furniture
    plastic_blue:   { category: 'furniture', color: '#2f78c4', accent: '#1e5896', shader_mat: 0, roughness: 0.40 },
    plastic_red:    { category: 'furniture', color: '#d4443c', accent: '#9e2a24', shader_mat: 0, roughness: 0.40 },
    plastic_green:  { category: 'furniture', color: '#3b9a62', accent: '#266e44', shader_mat: 0, roughness: 0.40 },
    steel:          { category: 'furniture', color: '#cfd6df', accent: '#929ca8', shader_mat: 0, roughness: 0.30 },
    fabric:         { category: 'furniture', color: '#e26a5a', accent: '#b8483a', shader_mat: 4, roughness: 0.85 },
    // Natural
    leaf:           { category: 'natural', color: '#3f8f4e', accent: '#75b858', shader_mat: 8, roughness: 0.72 },
    bark:           { category: 'natural', color: '#6e4c3a', accent: '#4d3224', shader_mat: 3, roughness: 0.88 },
    soil:           { category: 'natural', color: '#644838', accent: '#483226', shader_mat: 13, roughness: 0.94 },
    flower:         { category: 'natural', color: '#ff8fb0', accent: '#ffd35a', shader_mat: 0, roughness: 0.65 }
  };

  function clampByte(n) { return Math.max(0, Math.min(255, Math.round(n))); }

  function shiftHex(hex, delta) {
    if (!hex || typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) return '#cccccc';
    const r = clampByte(parseInt(hex.slice(1, 3), 16) + delta);
    const g = clampByte(parseInt(hex.slice(3, 5), 16) + delta);
    const b = clampByte(parseInt(hex.slice(5, 7), 16) + delta);
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  function hashSeed(seed) {
    let h = 2166136261 >>> 0;
    const s = String(seed || '0');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ((h % 1000) / 1000) - 0.5;
  }

  class MaterialLibrary {
    constructor() {
      this.cache = new Map();
      this.stats = { hits: 0, misses: 0 };
    }

    listNames() {
      return Object.keys(PALETTE);
    }

    has(name) {
      return Object.prototype.hasOwnProperty.call(PALETTE, name);
    }

    get(name, overrides = {}) {
      const base = PALETTE[name] || PALETTE.painted_wall;
      const variation = Number.isFinite(overrides.variation) ? overrides.variation : 0;
      const seed = overrides.seed !== undefined ? String(overrides.seed) : '';
      const key = `${name}|${overrides.color || ''}|${overrides.accent || ''}|${overrides.shader_mat ?? ''}|${variation}|${seed}`;
      if (this.cache.has(key)) {
        this.stats.hits++;
        return this.cache.get(key);
      }
      this.stats.misses++;
      const delta = variation ? Math.round(hashSeed(seed || name) * 32 * variation) : 0;
      const color = overrides.color || (delta ? shiftHex(base.color, delta) : base.color);
      const accent = overrides.accent || (delta ? shiftHex(base.accent, delta) : base.accent);
      const mat = Object.freeze({
        name: this.has(name) ? name : 'painted_wall',
        category: base.category,
        color,
        accent,
        dark: shiftHex(color, -32),
        light: shiftHex(color, 26),
        shader_mat: Number.isFinite(overrides.shader_mat) ? overrides.shader_mat : base.shader_mat,
        roughness: Number.isFinite(overrides.roughness) ? overrides.roughness : base.roughness
      });
      this.cache.set(key, mat);
      return mat;
    }

    getMetrics() {
      return {
        cached_materials: this.cache.size,
        hits: this.stats.hits,
        misses: this.stats.misses
      };
    }

    clear() {
      this.cache.clear();
      this.stats = { hits: 0, misses: 0 };
    }
  }

  NS.PALETTE = PALETTE;
  NS.shiftHex = shiftHex;
  NS.MaterialLibrary = MaterialLibrary;
  NS.materials = new MaterialLibrary();
})(typeof window !== 'undefined' ? window : globalThis);
