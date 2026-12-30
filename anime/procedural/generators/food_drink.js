// FOOD & DRINK GENERATORS — BÁNH MÌ VN, KHAY NGUYÊN LIỆU, CỐC TRÀ ĐÁ, BÌNH TRÀ, THÙNG ĐÁ (Phase 3)
(function (root) {
  const NS = root.ProceduralAssetFactory;
  if (!NS || !NS.registry) return;
  const reg = NS.registry;
  const mkA = NS.makeAnchor;

  // 1. Bánh mì Việt Nam (4 trạng thái: whole | sliced | stuffed | wrapped)
  reg.register({
    generator_id: 'procedural_banhmi_v1',
    version: '1.0.0',
    category: 'food',
    description: 'Ổ bánh mì Việt Nam với 4 trạng thái (nguyên ổ, đã rạch, có nhân thịt rau, gói giấy) kèm điểm cầm.',
    defaultParams: { state: 'stuffed', length: 0.28, radius: 0.055 },
    paramSchema: {
      state: { type: 'string', enum: ['whole', 'sliced', 'stuffed', 'wrapped'] },
      length: { type: 'number', min: 0.14, max: 0.45 },
      radius: { type: 'number', min: 0.03, max: 0.10 }
    },
    buildMaterials(p, lib) {
      return {
        bread: lib.get('bread'),
        veg: lib.get('vegetable'),
        meat: lib.get('meat'),
        sauce: lib.get('sauce'),
        paper: lib.get('paper_wrap')
      };
    },
    buildGeometry(L, p, M) {
      const hl = p.length * 0.5, r = p.radius;
      // Ổ bánh mì thuôn 2 đầu
      L.mem(0, r * 0.85, 0, hl, r * 0.85, r * 0.95, M.bread.color, 0, 0.85);
      // Vết rạch trên lưng bánh
      L.hop(-hl * 0.55, r * 1.48, -r * 0.12, hl * 0.55, r * 1.66, r * 0.12, M.bread.light, 0);

      if (p.state === 'sliced' || p.state === 'stuffed') {
        // Khe rạch ngang
        L.hop(-hl * 0.72, r * 0.82, -r * 0.98, hl * 0.72, r * 0.98, -r * 0.35, M.bread.dark, 0);
      }
      if (p.state === 'stuffed') {
        // Nhân thịt, chả, dưa chuột, rau mùi & ớt nhô ra từ khe rạch
        L.mem(-hl * 0.28, r * 0.96, -r * 0.85, hl * 0.25, r * 0.24, r * 0.22, M.meat.color, 0, 0.8);
        L.mem(hl * 0.22, r * 0.96, -r * 0.85, hl * 0.24, r * 0.22, r * 0.20, '#e6b89c', 0, 0.8); // chả lụa
        for (const x of [-hl * 0.42, 0, hl * 0.42]) {
          L.mem(x, r * 1.06, -r * 0.96, 0.032, 0.014, 0.022, M.veg.color, 0, 0.9); // dưa chuột & rau mùi
        }
        L.mem(hl * 0.08, r * 1.02, -r * 1.02, 0.022, 0.010, 0.012, M.sauce.color, 0, 0.9); // ớt đỏ
      }
      if (p.state === 'wrapped') {
        // Giấy gói bánh mì bọc 2/3 thân bánh
        L.mem(-hl * 0.18, r * 0.86, 0, hl * 0.72, r * 0.94, r * 1.04, M.paper.color, M.paper.shader_mat, 0.65);
        L.hop(-hl * 0.45, r * 0.75, -r * 1.06, hl * 0.15, r * 0.95, r * 1.06, '#d94c32', 0);
      }
    },
    buildAnchors(p) {
      return [
        mkA('hand_grip', 'hand_grip_anchor', { x: 0, y: p.radius * 0.85, z: 0 }),
        mkA('handover_point', 'interaction_anchor', { x: 0, y: p.radius * 0.85, z: -p.radius })
      ];
    }
  });

  // 2. Khay nguyên liệu bánh mì (thịt, chả, pate, dưa chuột, rau mùi, đồ chua)
  reg.register({
    generator_id: 'procedural_food_tray_v1',
    version: '1.0.0',
    category: 'food',
    description: 'Khay inox đựng nguyên liệu bánh mì (pate, thịt, chả, dưa chuột, đồ chua, rau mùi).',
    defaultParams: { width: 0.44, depth: 0.28, height: 0.06 },
    paramSchema: { width: { type: 'number', min: 0.2, max: 0.8 } },
    buildMaterials(p, lib) {
      return {
        steel: lib.get('steel'),
        meat: lib.get('meat'),
        veg: lib.get('vegetable'),
        sauce: lib.get('sauce')
      };
    },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, hd = p.depth / 2, h = p.height;
      L.hop(-hw, 0, -hd, hw, 0.015, hd, M.steel.color, 0);
      // 4 thành khay
      L.hop(-hw, 0, -hd, hw, h, -hd + 0.012, M.steel.dark, 0);
      L.hop(-hw, 0, hd - 0.012, hw, h, hd, M.steel.dark, 0);
      L.hop(-hw, 0, -hd, -hw + 0.012, h, hd, M.steel.dark, 0);
      L.hop(hw - 0.012, 0, -hd, hw, h, hd, M.steel.dark, 0);
      // 4 cụm nguyên liệu bên trong
      L.mem(-hw * 0.48, h * 0.72, -hd * 0.35, 0.075, 0.025, 0.055, '#8f5b42', 0, 0.8); // pate
      L.mem(hw * 0.42, h * 0.72, -hd * 0.35, 0.08, 0.028, 0.055, M.meat.color, 0, 0.8); // thịt xá xíu
      L.mem(-hw * 0.42, h * 0.72, hd * 0.38, 0.085, 0.026, 0.055, M.veg.color, 0, 0.85); // dưa chuột + rau
      L.mem(hw * 0.45, h * 0.72, hd * 0.38, 0.075, 0.024, 0.052, '#f09a3e', 0, 0.85); // đồ chua cà rốt
    },
    buildAnchors(p) {
      return [
        mkA('hand_grip_left', 'hand_grip_anchor', { x: -p.width / 2, y: p.height * 0.7, z: 0 }),
        mkA('hand_grip_right', 'hand_grip_anchor', { x: p.width / 2, y: p.height * 0.7, z: 0 })
      ];
    }
  });

  // 3. Cốc trà đá thủy tinh (thành ly, đáy ly, nước trà, đá viên, miệng ly, điểm cầm & đặt)
  reg.register({
    generator_id: 'procedural_iced_tea_glass_v1',
    version: '1.0.0',
    category: 'drink',
    description: 'Cốc trà đá thủy tinh có đáy dày, nước trà hổ phách, đá viên nổi và vành miệng ly.',
    defaultParams: { height: 0.14, radius: 0.044, fill_ratio: 0.78, has_ice: true, has_straw: false },
    paramSchema: {
      height: { type: 'number', min: 0.08, max: 0.24 },
      radius: { type: 'number', min: 0.025, max: 0.075 },
      fill_ratio: { type: 'number', min: 0, max: 0.95 }
    },
    buildMaterials(p, lib) {
      return {
        glass: lib.get('clear_glass'),
        tea: lib.get('tea'),
        ice: lib.get('ice')
      };
    },
    buildGeometry(L, p, M) {
      const h = p.height, r = p.radius, rBot = r * 0.78;
      // Đáy thủy tinh dày + thành ly hơi loe
      L.tien(0, 0, 0, [
        [rBot, 0], [rBot * 1.02, h * 0.12], [r, h], [r * 0.92, h], [r * 0.92, h * 0.92]
      ], [M.glass.light, M.glass.color, M.glass.color, M.glass.light, M.glass.light], 0, { n: 18 });

      // Phần nước trà bên trong
      if (p.fill_ratio > 0.05) {
        const fh = h * (0.14 + 0.80 * p.fill_ratio);
        const rTop = rBot + (r - rBot) * (fh / h);
        L.tien(0, h * 0.12, 0, [
          [rBot * 0.86, 0], [rTop * 0.88, fh - h * 0.12], [0, fh - h * 0.12]
        ], M.tea.color, 0, { n: 16 });

        // Các viên đá nổi trên mặt trà
        if (p.has_ice) {
          const iy = fh - 0.012;
          L.hop(-r * 0.48, iy - 0.015, -r * 0.22, -r * 0.04, iy + 0.018, r * 0.26, M.ice.color, M.ice.shader_mat);
          L.hop(r * 0.06, iy - 0.012, -r * 0.34, r * 0.46, iy + 0.020, r * 0.14, M.ice.accent, M.ice.shader_mat);
          L.hop(-r * 0.20, iy - 0.010, r * 0.08, r * 0.24, iy + 0.016, r * 0.48, M.ice.color, M.ice.shader_mat);
        }
      }
      if (p.has_straw) {
        L.ong([r * 0.15, h * 0.2, 0], [r * 0.55, h * 1.38, 0], 0.0045, 0.0045, '#e2483a', 0, 6);
      }
    },
    buildAnchors(p) {
      return [
        mkA('glass_grip', 'hand_grip_anchor', { x: 0, y: p.height * 0.52, z: 0 }),
        mkA('hand_grip', 'hand_grip_anchor', { x: 0, y: p.height * 0.52, z: 0 }),
        mkA('glass_base', 'object_target_anchor', { x: 0, y: 0, z: 0 })
      ];
    }
  });

  // 4. Bình trà đá / phích trà quán vỉa hè
  reg.register({
    generator_id: 'procedural_tea_pitcher_v1',
    version: '1.0.0',
    category: 'drink',
    description: 'Bình trà đá nhựa có nắp bật, vòi rót và quai cầm.',
    defaultParams: { height: 0.26, radius: 0.085, color: '#2f8fd0' },
    paramSchema: { height: { type: 'number', min: 0.15, max: 0.40 } },
    buildMaterials(p, lib) { return { body: lib.get('plastic_bottle', { color: p.color }), lid: lib.get('plastic_red', { color: '#f0f4f8' }) }; },
    buildGeometry(L, p, M) {
      const h = p.height, r = p.radius;
      L.tien(0, 0, 0, [[r * 0.88, 0], [r, h * 0.82], [r * 0.92, h * 0.86]], M.body.color, 0, { n: 18 });
      L.tien(0, h * 0.86, 0, [[r * 0.96, 0], [r * 0.84, h * 0.14], [0, h * 0.14]], M.lid.color, 0, { n: 18 });
      // Quai cầm bên phải & vòi rót bên trái
      L.ong([r * 0.95, h * 0.72, 0], [r * 1.48, h * 0.68, 0], 0.014, 0.014, M.lid.dark, 0, 7);
      L.ong([r * 1.48, h * 0.68, 0], [r * 1.42, h * 0.24, 0], 0.014, 0.014, M.lid.dark, 0, 7);
      L.ong([r * 1.42, h * 0.24, 0], [r * 0.92, h * 0.22, 0], 0.014, 0.014, M.lid.dark, 0, 7);
      L.ong([-r * 0.85, h * 0.74, 0], [-r * 1.25, h * 0.88, 0], 0.022, 0.012, M.body.light, 0, 7);
    },
    buildAnchors(p) {
      return [
        mkA('hand_grip', 'hand_grip_anchor', { x: p.radius * 1.45, y: p.height * 0.48, z: 0 }),
        mkA('pour_spout', 'interaction_anchor', { x: -p.radius * 1.25, y: p.height * 0.88, z: 0 })
      ];
    }
  });

  // 5. Thùng đá quán trà đá
  reg.register({
    generator_id: 'procedural_ice_cooler_v1',
    version: '1.0.0',
    category: 'drink',
    description: 'Thùng đựng đá giữ nhiệt màu đỏ có nắp trắng và tay xách.',
    defaultParams: { width: 0.44, depth: 0.32, height: 0.38, color: '#d4443c' },
    paramSchema: { width: { type: 'number', min: 0.25, max: 0.8 } },
    buildMaterials(p, lib) { return { body: lib.get('plastic_red', { color: p.color }) }; },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, hd = p.depth / 2, h = p.height;
      L.hop(-hw, 0, -hd, hw, h * 0.82, hd, M.body.color, 0, { b: 1 });
      L.hop(-hw - 0.015, h * 0.82, -hd - 0.015, hw + 0.015, h, hd + 0.015, '#f5f7fa', 0);
      L.ong([-hw, h * 0.72, 0], [hw, h * 0.72, 0], 0.012, 0.012, '#cfd6df', 0, 6);
    },
    buildAnchors(p) { return [mkA('lid_top', 'placement_surface', { x: 0, y: p.height, z: 0 })]; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
