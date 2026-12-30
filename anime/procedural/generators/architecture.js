// ARCHITECTURE GENERATORS — KIẾN TRÚC PHỐ VIỆT NAM (Phase 3)
// Gồm: procedural_house_townhouse_v1, procedural_shop_front_v1, procedural_door_window_v1, procedural_awning_balcony_v1
(function (root) {
  const NS = root.ProceduralAssetFactory;
  if (!NS || !NS.registry) return;
  const reg = NS.registry;
  const mkA = NS.makeAnchor;

  // 1. Nhà phố ống Việt Nam nhiều tầng
  reg.register({
    generator_id: 'procedural_house_townhouse_v1',
    version: '1.0.0',
    category: 'architecture',
    description: 'Nhà phố ống Việt Nam nhiều tầng với ban công, lan can, cửa chính, cửa sổ, mái và biển hiệu.',
    defaultParams: {
      width: 4.2, depth: 3.0, floors: 2, floor_height: 2.8,
      wall_color: '#f0e2c8', accent_color: '#2f6b9a',
      roof_type: 'flat', facade_style: 'modern_vn',
      balcony_type: 'iron_rail', door_type: 'rolling_shutter', window_type: 'casement',
      has_awning: true, has_sign: true, awning_color: '#d4483b', seed: 1
    },
    paramSchema: {
      width: { type: 'number', min: 2.4, max: 12 },
      depth: { type: 'number', min: 1.5, max: 10 },
      floors: { type: 'number', min: 1, max: 5 },
      floor_height: { type: 'number', min: 2.2, max: 4.0 },
      roof_type: { type: 'string', enum: ['flat', 'tile', 'corrugated'] },
      door_type: { type: 'string', enum: ['wood', 'glass', 'rolling_shutter', 'iron'] },
      balcony_type: { type: 'string', enum: ['iron_rail', 'concrete', 'none'] }
    },
    buildMaterials(p, lib) {
      return {
        wall: lib.get('painted_wall', { color: p.wall_color, variation: 0.15, seed: p.seed }),
        trim: lib.get('concrete', { color: '#e6dfd4' }),
        accent: lib.get('painted_wall', { color: p.accent_color }),
        roof: p.roof_type === 'tile' ? lib.get('tile') : lib.get('concrete', { color: '#8f96a0' }),
        shutter: lib.get('metal_shutter'),
        glass: lib.get('glass'),
        wood: lib.get('wood'),
        metal: lib.get('metal'),
        awning: lib.get('fabric', { color: p.awning_color })
      };
    },
    buildGeometry(L, p, M) {
      const w = p.width, d = p.depth, hw = w / 2, hd = d / 2;
      const fh = p.floor_height, floors = Math.round(p.floors), totalH = fh * floors;
      const frontZ = -hd;

      // Chân tường ốp đá & thân nhà chính
      L.hop(-hw - 0.04, 0, -hd - 0.03, hw + 0.04, 0.32, hd + 0.03, M.trim.dark, M.trim.shader_mat);
      L.hop(-hw, 0.32, -hd, hw, totalH, hd, M.wall.color, M.wall.shader_mat, { b: 1 });

      // Cột biên mặt tiền tạo chiều sâu khối kiến trúc
      for (const s of [-1, 1]) {
        L.hop(s * hw - (s > 0 ? 0.24 : 0), 0, frontZ - 0.10, s * hw + (s < 0 ? 0.24 : 0), totalH, frontZ + 0.04, M.wall.dark, M.wall.shader_mat);
      }

      // Tầng trệt: cửa chính theo door_type
      const dw = Math.min(w * 0.58, 2.2), dh = Math.min(fh * 0.78, 2.25);
      L.hop(-dw / 2 - 0.08, 0, frontZ - 0.08, dw / 2 + 0.08, dh + 0.08, frontZ, M.trim.dark, 0);
      if (p.door_type === 'rolling_shutter') {
        L.hop(-dw / 2, 0.02, frontZ - 0.04, dw / 2, dh, frontZ, M.shutter.color, 0);
        for (let y = 0.18; y < dh - 0.1; y += 0.18) {
          L.hop(-dw / 2 + 0.02, y, frontZ - 0.055, dw / 2 - 0.02, y + 0.025, frontZ - 0.035, M.shutter.dark, 0);
        }
        // Hộp lô cửa cuốn trên đỉnh
        L.hop(-dw / 2 - 0.06, dh, frontZ - 0.22, dw / 2 + 0.06, dh + 0.22, frontZ, M.shutter.dark, 0);
      } else if (p.door_type === 'glass') {
        L.hop(-dw / 2, 0.04, frontZ - 0.04, dw / 2, dh, frontZ, M.glass.color, M.glass.shader_mat);
        L.hop(-0.025, 0.04, frontZ - 0.06, 0.025, dh, frontZ - 0.02, M.metal.color, 0);
      } else {
        L.hop(-dw / 2, 0.02, frontZ - 0.05, dw / 2, dh, frontZ, M.wood.color, M.wood.shader_mat);
        L.hop(-0.02, 0.02, frontZ - 0.07, 0.02, dh, frontZ - 0.04, M.wood.dark, 3);
      }

      // Mái hiên tầng trệt
      if (p.has_awning) {
        const ay = dh + 0.28;
        const stripes = Math.max(4, Math.round(w / 0.45));
        const sw = w / stripes;
        for (let i = 0; i < stripes; i++) {
          const x0 = -hw + i * sw, x1 = x0 + sw;
          const col = i % 2 === 0 ? M.awning.color : '#fff6e8';
          L.mai([x0, ay - 0.22, frontZ - 0.85], [x1, ay - 0.22, frontZ - 0.85], [x1, ay + 0.14, frontZ], [x0, ay + 0.14, frontZ], col, 0, { day_: 0.04 });
        }
        // Thanh chống thép mái hiên
        for (const s of [-1, 1]) {
          L.ong([s * (hw - 0.18), ay - 0.22, frontZ - 0.82], [s * (hw - 0.18), ay - 0.45, frontZ], 0.018, 0.018, M.metal.color, 0, 6);
        }
      }

      // Biển hiệu phía trên tầng 1
      if (p.has_sign) {
        const sy0 = fh - 0.36, sy1 = fh + 0.16;
        L.hop(-hw + 0.18, sy0, frontZ - 0.16, hw - 0.18, sy1, frontZ - 0.02, M.accent.color, 0);
        L.hop(-hw + 0.24, sy0 + 0.06, frontZ - 0.175, hw - 0.24, sy1 - 0.06, frontZ - 0.155, '#fff6e0', 0);
      }

      // Các tầng trên: gờ phân tầng + cửa sổ + ban công + lan can
      for (let f = 1; f < floors; f++) {
        const fy = f * fh;
        // Gờ ban công đua ra phía trước
        L.hop(-hw - 0.06, fy - 0.10, frontZ - 0.52, hw + 0.06, fy + 0.04, frontZ + 0.02, M.trim.color, M.trim.shader_mat, { b: 1 });

        if (p.balcony_type === 'iron_rail') {
          // Tay vịn + song sắt ban công
          L.hop(-hw + 0.04, fy + 0.86, frontZ - 0.50, hw - 0.04, fy + 0.91, frontZ - 0.44, M.metal.dark, 0);
          for (let x = -hw + 0.14; x <= hw - 0.12; x += 0.22) {
            L.ong([x, fy + 0.04, frontZ - 0.47], [x, fy + 0.88, frontZ - 0.47], 0.012, 0.012, M.metal.color, 0, 5);
          }
          for (const s of [-1, 1]) {
            L.hop(s * (hw - 0.06) - 0.03, fy + 0.04, frontZ - 0.50, s * (hw - 0.06) + 0.03, fy + 0.91, frontZ, M.metal.dark, 0);
          }
        } else if (p.balcony_type === 'concrete') {
          L.hop(-hw + 0.02, fy + 0.04, frontZ - 0.50, hw - 0.02, fy + 0.82, frontZ - 0.38, M.wall.light, 1);
        }

        // Cửa sổ tầng trên (2 cửa đối xứng hoặc 1 cửa lớn)
        const winCount = w >= 4.0 ? 2 : 1;
        for (let wi = 0; wi < winCount; wi++) {
          const wx = winCount === 1 ? 0 : (wi === 0 ? -w * 0.24 : w * 0.24);
          const ww = winCount === 1 ? Math.min(1.5, w * 0.45) : Math.min(1.05, w * 0.28);
          const wy0 = fy + 0.82, wy1 = fy + fh - 0.55;
          L.hop(wx - ww / 2 - 0.05, wy0 - 0.05, frontZ - 0.07, wx + ww / 2 + 0.05, wy1 + 0.05, frontZ, M.wood.dark, 3);
          L.hop(wx - ww / 2, wy0, frontZ - 0.05, wx + ww / 2, wy1, frontZ, M.glass.color, M.glass.shader_mat);
          L.hop(wx - 0.02, wy0, frontZ - 0.08, wx + 0.02, wy1, frontZ - 0.04, '#ffffff', 0);
          L.hop(wx - ww / 2, (wy0 + wy1) * 0.5 - 0.02, frontZ - 0.08, wx + ww / 2, (wy0 + wy1) * 0.5 + 0.02, frontZ - 0.04, '#ffffff', 0);
        }
      }

      // Mái nhà
      if (p.roof_type === 'tile') {
        L.mai([-hw - 0.22, totalH - 0.05, frontZ - 0.35], [hw + 0.22, totalH - 0.05, frontZ - 0.35], [hw + 0.18, totalH + 1.05, 0], [-hw - 0.18, totalH + 1.05, 0], M.roof.color, M.roof.shader_mat, { day_: 0.08 });
        L.mai([-hw - 0.22, totalH - 0.05, hd + 0.25], [hw + 0.22, totalH - 0.05, hd + 0.25], [hw + 0.18, totalH + 1.05, 0], [-hw - 0.18, totalH + 1.05, 0], M.roof.color, M.roof.shader_mat, { day_: 0.08 });
      } else {
        // Sân thượng + lan can tường thấp
        L.hop(-hw - 0.10, totalH, -hd - 0.15, hw + 0.10, totalH + 0.14, hd + 0.10, M.trim.color, 1);
        L.hop(-hw - 0.04, totalH + 0.14, frontZ - 0.10, hw + 0.04, totalH + 0.52, frontZ + 0.06, M.wall.dark, 1);
      }
    },
    buildAnchors(p, b) {
      return [
        mkA('entrance', 'entrance_anchor', { x: 0, y: 0, z: b.min.z - 0.35 }),
        mkA('front_sidewalk', 'standing_anchor', { x: 0, y: 0, z: b.min.z - 0.9 }),
        mkA('sign_center', 'interaction_anchor', { x: 0, y: p.floor_height - 0.1, z: b.min.z - 0.18 })
      ];
    }
  });

  // 2. Mặt tiền cửa hàng Việt Nam (quán ăn / quán trà đá / tạp hóa / sửa xe / nhà dân)
  reg.register({
    generator_id: 'procedural_shop_front_v1',
    version: '1.0.0',
    category: 'architecture',
    description: 'Mặt tiền cửa hàng phố Việt Nam có mái hiên bạt, bậc tam cấp, cửa rộng và biển hiệu nổi.',
    defaultParams: {
      shop_type: 'quan_an', width: 4.0, height: 3.2, depth: 2.2,
      wall_color: '#f5e8d0', sign_color: '#d94832', awning_color: '#2e7d58', seed: 2
    },
    paramSchema: {
      shop_type: { type: 'string', enum: ['quan_an', 'quan_tra_da', 'tap_hoa', 'sua_xe', 'nha_dan'] },
      width: { type: 'number', min: 2.2, max: 10 },
      height: { type: 'number', min: 2.4, max: 5.0 },
      depth: { type: 'number', min: 1.0, max: 6.0 }
    },
    buildMaterials(p, lib) {
      return {
        wall: lib.get('painted_wall', { color: p.wall_color, variation: 0.1, seed: p.seed }),
        sign: lib.get('painted_wall', { color: p.sign_color }),
        awning: lib.get('fabric', { color: p.awning_color }),
        shutter: lib.get('metal_shutter'),
        tile: lib.get('concrete', { color: '#d8d0c4', shader_mat: 0.3 }),
        metal: lib.get('metal'),
        wood: lib.get('wood')
      };
    },
    buildGeometry(L, p, M) {
      const w = p.width, h = p.height, d = p.depth, hw = w / 2, hd = d / 2, fz = -hd;
      // Bậc thềm vào quán
      L.hop(-hw - 0.1, 0, fz - 0.35, hw + 0.1, 0.12, hd, M.tile.color, M.tile.shader_mat);
      // Tường 2 bên & tường hậu (tạo không gian bên trong có chiều sâu thật!)
      L.hop(-hw, 0.12, fz, -hw + 0.45, h, hd, M.wall.color, M.wall.shader_mat, { b: 1 });
      L.hop(hw - 0.45, 0.12, fz, hw, h, hd, M.wall.color, M.wall.shader_mat, { b: 1 });
      L.hop(-hw, 0.12, hd - 0.25, hw, h, hd, M.wall.dark, M.wall.shader_mat, { b: 1 });
      L.hop(-hw, h - 0.65, fz, hw, h, hd, M.wall.color, M.wall.shader_mat);

      // Lô cửa cuốn phía trên khung cửa mở
      L.hop(-hw + 0.42, h - 0.88, fz - 0.12, hw - 0.42, h - 0.62, fz + 0.08, M.shutter.color, 0);

      // Biển hiệu lớn nổi phía trên
      L.hop(-hw - 0.04, h - 0.58, fz - 0.22, hw + 0.04, h + 0.12, fz - 0.02, M.sign.color, 0, { b: 1 });
      L.hop(-hw + 0.14, h - 0.46, fz - 0.24, hw - 0.14, h, fz - 0.21, '#fff8e2', 0);
      // Đèn chiếu biển hiệu
      for (const s of [-0.32, 0, 0.32]) {
        L.ong([s * w, h + 0.08, fz - 0.18], [s * w, h + 0.14, fz - 0.52], 0.015, 0.015, M.metal.dark, 0, 6);
        L.mem(s * w, h + 0.10, fz - 0.54, 0.06, 0.035, 0.05, '#ffe89c', 6, 0.8);
      }

      // Mái hiên bạt sọc đua ra phía trước
      const ay = h - 0.72;
      const nS = Math.max(4, Math.round(w / 0.42));
      const sw = (w + 0.2) / nS;
      for (let i = 0; i < nS; i++) {
        const x0 = -hw - 0.1 + i * sw, x1 = x0 + sw;
        const col = i % 2 === 0 ? M.awning.color : '#fff5e4';
        L.mai([x0, ay - 0.32, fz - 1.15], [x1, ay - 0.32, fz - 1.15], [x1, ay + 0.12, fz], [x0, ay + 0.12, fz], col, 0, { day_: 0.04 });
      }
      for (const s of [-1, 1]) {
        L.ong([s * (hw - 0.12), ay - 0.32, fz - 1.12], [s * (hw - 0.12), ay - 0.58, fz], 0.018, 0.018, M.metal.color, 0, 6);
      }
    },
    buildAnchors(p, b) {
      return [
        mkA('shop_entrance', 'entrance_anchor', { x: 0, y: 0.12, z: -p.depth / 2 - 0.3 }),
        mkA('interior_center', 'standing_anchor', { x: 0, y: 0.12, z: 0 }),
        mkA('counter_slot', 'object_target_anchor', { x: -p.width * 0.18, y: 0.12, z: -p.depth / 2 - 0.65 })
      ];
    }
  });

  // 3. Cửa & Cửa sổ tách rời (dùng cho tương tác/animation sau này)
  reg.register({
    generator_id: 'procedural_door_window_v1',
    version: '1.0.0',
    category: 'architecture',
    description: 'Cửa gỗ, cửa kính, cửa cuốn, cửa sắt hoặc cửa sổ có khung riêng.',
    defaultParams: { kind: 'wood_door', width: 1.0, height: 2.1, depth: 0.12, color: '#9a5f38' },
    paramSchema: {
      kind: { type: 'string', enum: ['wood_door', 'glass_door', 'rolling_shutter', 'iron_door', 'window', 'sliding_window'] },
      width: { type: 'number', min: 0.5, max: 4.0 },
      height: { type: 'number', min: 0.5, max: 3.5 }
    },
    buildMaterials(p, lib) {
      return {
        main: p.kind === 'glass_door' ? lib.get('glass') : (p.kind === 'rolling_shutter' ? lib.get('metal_shutter') : lib.get('wood', { color: p.color })),
        frame: lib.get('wood', { color: '#5c3a24' }),
        glass: lib.get('glass'),
        metal: lib.get('metal')
      };
    },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, h = p.height, hd = p.depth / 2;
      // Khung bao
      L.hop(-hw - 0.05, 0, -hd, -hw, h + 0.05, hd, M.frame.color, M.frame.shader_mat);
      L.hop(hw, 0, -hd, hw + 0.05, h + 0.05, hd, M.frame.color, M.frame.shader_mat);
      L.hop(-hw - 0.05, h, -hd, hw + 0.05, h + 0.05, hd, M.frame.color, M.frame.shader_mat);
      // Cánh cửa
      if (p.kind === 'window' || p.kind === 'sliding_window' || p.kind === 'glass_door') {
        L.hop(-hw, 0.02, -hd * 0.4, hw, h, hd * 0.4, M.glass.color, M.glass.shader_mat);
        L.hop(-0.02, 0.02, -hd * 0.7, 0.02, h, hd * 0.7, M.metal.color, 0);
      } else {
        L.hop(-hw, 0.01, -hd * 0.5, hw, h, hd * 0.5, M.main.color, M.main.shader_mat, { b: 1 });
        L.mem(hw - 0.14, h * 0.48, -hd * 0.75, 0.028, 0.028, 0.03, '#f0c25a', 0, 1);
      }
    },
    buildAnchors(p) {
      return [
        mkA('handle', 'hand_grip_anchor', { x: p.width / 2 - 0.14, y: p.height * 0.48, z: -p.depth * 0.6 }),
        mkA('hinge_left', 'interaction_anchor', { x: -p.width / 2, y: p.height * 0.5, z: 0 })
      ];
    }
  });

  // 4. Mái hiên / Ban công tiền cảnh
  reg.register({
    generator_id: 'procedural_awning_balcony_v1',
    version: '1.0.0',
    category: 'architecture',
    description: 'Mái hiên bạt sọc, mái tôn hoặc ban công lan can kim loại có thể dùng làm lớp tiền cảnh.',
    defaultParams: { kind: 'striped_awning', width: 3.4, depth: 1.0, height: 0.35, color: '#d4483b', stripe_color: '#fff6e8' },
    paramSchema: {
      kind: { type: 'string', enum: ['striped_awning', 'corrugated_roof', 'balcony'] },
      width: { type: 'number', min: 1.0, max: 10 },
      depth: { type: 'number', min: 0.4, max: 3.0 }
    },
    buildMaterials(p, lib) {
      return {
        fabric: lib.get('fabric', { color: p.color }),
        metal: lib.get('metal')
      };
    },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, hd = p.depth / 2, h = p.height;
      const stripes = Math.max(4, Math.round(p.width / 0.42));
      const sw = p.width / stripes;
      for (let i = 0; i < stripes; i++) {
        const x0 = -hw + i * sw, x1 = x0 + sw;
        const col = p.kind === 'corrugated_roof' ? (i % 2 === 0 ? '#5c7c99' : '#4a6884') : (i % 2 === 0 ? M.fabric.color : p.stripe_color);
        L.mai([x0, 0, -hd], [x1, 0, -hd], [x1, h, hd], [x0, h, hd], col, 0, { day_: 0.04 });
        // Diềm rủ phía trước mái hiên
        if (p.kind === 'striped_awning') {
          L.hop(x0, -0.14, -hd - 0.02, x1, 0, -hd + 0.02, col, 0);
        }
      }
      // Khung ống thép đỡ mái
      L.ong([-hw, -0.02, -hd], [hw, -0.02, -hd], 0.018, 0.018, M.metal.dark, 0, 6);
      for (const s of [-1, 1]) {
        L.ong([s * (hw - 0.1), -0.02, -hd], [s * (hw - 0.1), h, hd], 0.018, 0.018, M.metal.color, 0, 6);
      }
    },
    buildAnchors(p) {
      return [mkA('under_center', 'standing_anchor', { x: 0, y: -2.4, z: 0 })];
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
