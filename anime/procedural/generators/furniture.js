// FURNITURE GENERATORS — QUẦY BÁNH MÌ, TỦ KÍNH, BÀN NHỰA, GHẾ NHỰA, GHẾ GỖ, KỆ HÀNG (Phase 3)
(function (root) {
  const NS = root.ProceduralAssetFactory;
  if (!NS || !NS.registry) return;
  const reg = NS.registry;
  const mkA = NS.makeAnchor;

  // 1. Quầy xe bánh mì Việt Nam chi tiết (ưu tiên #1)
  reg.register({
    generator_id: 'procedural_banhmi_cart_v1',
    version: '1.0.0',
    category: 'furniture',
    description: 'Quầy xe bánh mì Việt Nam có bánh xe, thân tủ, mặt bàn inox, tủ kính 2 tầng, tay đẩy và bảng mặt trước.',
    defaultParams: {
      width: 1.45, depth: 0.65, counter_height: 0.88, cabinet_height: 0.56,
      body_color: '#d69c5e', accent_color: '#d94c32', has_wheels: true, has_glass_cabinet: true
    },
    paramSchema: {
      width: { type: 'number', min: 0.9, max: 2.5 },
      depth: { type: 'number', min: 0.45, max: 1.1 },
      counter_height: { type: 'number', min: 0.72, max: 1.05 }
    },
    buildMaterials(p, lib) {
      return {
        body: lib.get('wood', { color: p.body_color }),
        accent: lib.get('painted_wall', { color: p.accent_color }),
        steel: lib.get('steel'),
        glass: lib.get('glass'),
        wheel: lib.get('metal', { color: '#2b2d36' })
      };
    },
    buildGeometry(L, p, M) {
      const w = p.width, d = p.depth, hw = w / 2, hd = d / 2, ch = p.counter_height;
      const baseOff = p.has_wheels ? 0.14 : 0.04;

      // Bánh xe đẩy 4 góc
      if (p.has_wheels) {
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const wx = sx * (hw - 0.14), wz = sz * (hd - 0.10);
            L.ong([wx, 0.075, wz - 0.03], [wx, 0.075, wz + 0.03], 0.075, 0.075, M.wheel.color, 0, 14);
            L.ong([wx, 0.075, wz - 0.034], [wx, 0.075, wz + 0.034], 0.035, 0.035, M.steel.color, 0, 10);
            L.hop(wx - 0.025, 0.08, wz - 0.025, wx + 0.025, baseOff + 0.02, wz + 0.025, M.steel.dark, 0);
          }
        }
      }

      // Thân tủ dưới + khung inox 4 góc
      L.hop(-hw, baseOff, -hd, hw, ch - 0.04, hd, M.body.color, M.body.shader_mat, { b: 1 });
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          L.hop(sx * hw - (sx > 0 ? 0.035 : 0.01), baseOff, sz * hd - (sz > 0 ? 0.035 : 0.01),
                sx * hw + (sx < 0 ? 0.035 : 0.01), ch, sz * hd + (sz < 0 ? 0.035 : 0.01), M.steel.color, 0);
        }
      }
      // Bảng màu nổi mặt trước + viền trang trí trắng
      L.hop(-hw + 0.07, baseOff + 0.09, -hd - 0.015, hw - 0.07, ch - 0.11, -hd + 0.005, M.accent.color, 0);
      L.hop(-hw + 0.13, baseOff + 0.15, -hd - 0.022, hw - 0.13, ch - 0.17, -hd - 0.013, '#fff6e4', 0);
      L.hop(-hw + 0.16, baseOff + 0.18, -hd - 0.026, hw - 0.16, ch - 0.20, -hd - 0.020, M.accent.color, 0);

      // Mặt bàn inox rộng nhô nhẹ ra ngoài
      L.hop(-hw - 0.04, ch - 0.04, -hd - 0.04, hw + 0.04, ch + 0.015, hd + 0.04, M.steel.color, 0, { b: 1 });

      // Tay đẩy inox bên hông phải
      L.ong([hw + 0.02, ch - 0.05, -hd + 0.08], [hw + 0.14, ch - 0.05, -hd + 0.08], 0.016, 0.016, M.steel.dark, 0, 6);
      L.ong([hw + 0.02, ch - 0.05, hd - 0.08], [hw + 0.14, ch - 0.05, hd - 0.08], 0.016, 0.016, M.steel.dark, 0, 6);
      L.ong([hw + 0.14, ch - 0.05, -hd + 0.08], [hw + 0.14, ch - 0.05, hd - 0.08], 0.018, 0.018, M.steel.color, 0, 8);

      // Tủ kính trưng bày bên trái quầy (để hở bên phải cho thao tác & nhìn rõ người bán!)
      if (p.has_glass_cabinet) {
        const gx0 = -hw + 0.04, gx1 = -hw + w * 0.44;
        const gy0 = ch + 0.015, gy1 = ch + p.cabinet_height;
        const gz0 = -hd + 0.04, gz1 = hd - 0.06;
        // 4 trụ khung nhôm
        for (const x of [gx0, gx1]) {
          for (const z of [gz0, gz1]) {
            L.hop(x - 0.016, gy0, z - 0.016, x + 0.016, gy1, z + 0.016, M.steel.color, 0);
          }
        }
        // Tầng kính giữa + nắp trên
        const gMid = (gy0 + gy1) * 0.52;
        L.hop(gx0, gMid - 0.008, gz0, gx1, gMid + 0.008, gz1, M.glass.color, 0);
        L.hop(gx0 - 0.02, gy1 - 0.02, gz0 - 0.02, gx1 + 0.02, gy1 + 0.02, gz1 + 0.02, M.steel.color, 0);
        // Mặt kính mỏng mặt trước & mặt hông (sáng phản chiếu nhẹ)
        L.hop(gx0 + 0.018, gy0 + 0.02, gz0 - 0.006, gx1 - 0.018, gy1 - 0.02, gz0 + 0.006, M.glass.color, 0);
        // Các ổ bánh mì mẫu xếp bên trong tủ kính
        for (let i = 0; i < 3; i++) {
          L.mem(gx0 + 0.14 + i * 0.16, gy0 + 0.06, (gz0 + gz1) * 0.5, 0.06, 0.045, 0.13, '#e2a24a', 0, 0.8);
        }
        // Bóng đèn vàng ấm trên trần tủ kính
        L.mem((gx0 + gx1) * 0.5, gy1 - 0.045, (gz0 + gz1) * 0.5, 0.08, 0.02, 0.03, '#ffe794', 6, 0.8);
      }
    },
    buildAnchors(p) {
      const ch = p.counter_height, hd = p.depth / 2;
      return [
        mkA('counter_top', 'placement_surface', { x: p.width * 0.18, y: ch + 0.015, z: 0 }),
        mkA('bread_display', 'placement_surface', { x: -p.width * 0.25, y: ch + p.cabinet_height * 0.54, z: 0 }),
        mkA('customer_side', 'standing_anchor', { x: 0, y: 0, z: -hd - 0.65 }),
        mkA('vendor_side', 'standing_anchor', { x: 0.1, y: 0, z: hd + 0.45 })
      ];
    }
  });

  // 2. Tủ kính trưng bày độc lập
  reg.register({
    generator_id: 'procedural_glass_cabinet_v1',
    version: '1.0.0',
    category: 'furniture',
    description: 'Tủ kính trưng bày khung nhôm 2 tầng có chân đế.',
    defaultParams: { width: 1.1, depth: 0.52, height: 1.15, base_color: '#e8dfd2' },
    paramSchema: { width: { type: 'number', min: 0.5, max: 2.4 }, height: { type: 'number', min: 0.6, max: 2.2 } },
    buildMaterials(p, lib) { return { base: lib.get('painted_wall', { color: p.base_color }), steel: lib.get('steel'), glass: lib.get('glass') }; },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, hd = p.depth / 2, bh = p.height * 0.45;
      L.hop(-hw, 0, -hd, hw, bh, hd, M.base.color, 0, { b: 1 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        L.hop(sx * hw - 0.018, bh, sz * hd - 0.018, sx * hw + 0.018, p.height, sz * hd + 0.018, M.steel.color, 0);
      }
      L.hop(-hw + 0.02, bh + (p.height - bh) * 0.5, -hd + 0.02, hw - 0.02, bh + (p.height - bh) * 0.5 + 0.015, hd - 0.02, M.glass.color, 0);
      L.hop(-hw - 0.02, p.height - 0.025, -hd - 0.02, hw + 0.02, p.height, hd + 0.02, M.steel.color, 0);
    },
    buildAnchors(p) { return [mkA('placement_surface', 'placement_surface', { x: 0, y: p.height, z: 0 })]; }
  });

  // 3. Bàn nhựa (vuông hoặc tròn) kiểu quán vỉa hè VN
  reg.register({
    generator_id: 'procedural_plastic_table_v1',
    version: '1.0.0',
    category: 'furniture',
    description: 'Bàn nhựa quán trà đá (vuông hoặc tròn) có viền gờ, 4 chân vát nhẹ và điểm đặt đồ.',
    defaultParams: { shape: 'square', width: 0.72, depth: 0.54, height: 0.56, color: '#2f78c4' },
    paramSchema: {
      shape: { type: 'string', enum: ['square', 'round'] },
      width: { type: 'number', min: 0.4, max: 1.5 },
      height: { type: 'number', min: 0.35, max: 0.9 }
    },
    buildMaterials(p, lib) { return { plastic: lib.get('plastic_blue', { color: p.color }) }; },
    buildGeometry(L, p, M) {
      const h = p.height, hw = p.width / 2, hd = p.depth / 2;
      if (p.shape === 'round') {
        L.tien(0, h - 0.045, 0, [[hw, 0], [hw, 0.045], [0, 0.045]], M.plastic.color, 0, { n: 24 });
        L.tien(0, h - 0.065, 0, [[hw * 0.92, 0], [hw * 0.92, 0.02]], M.plastic.dark, 0, { n: 24 });
      } else {
        L.hop(-hw, h - 0.045, -hd, hw, h, hd, M.plastic.color, 0, { b: 1 });
        L.hop(-hw + 0.025, h - 0.075, -hd + 0.025, hw - 0.025, h - 0.045, hd - 0.025, M.plastic.dark, 0);
      }
      // 4 chân hơi choãi tự nhiên
      const lx = hw * 0.78, lz = (p.shape === 'round' ? hw : hd) * 0.78;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          L.ong([sx * lx * 1.08, 0, sz * lz * 1.08], [sx * lx * 0.92, h - 0.045, sz * lz * 0.92], 0.022, 0.028, M.plastic.dark, 0, 8);
        }
      }
    },
    buildAnchors(p) {
      return [
        mkA('placement_surface', 'placement_surface', { x: 0, y: p.height, z: 0 }),
        mkA('table_center', 'object_target_anchor', { x: 0, y: p.height, z: 0 })
      ];
    }
  });

  // 4. Ghế nhựa thấp/cao kiểu quán trà đá VN
  reg.register({
    generator_id: 'procedural_plastic_stool_v1',
    version: '1.0.0',
    category: 'furniture',
    description: 'Ghế nhựa quán trà đá Việt Nam có mặt ghế bo viền, 4 chân choãi và thanh giằng.',
    defaultParams: { height: 0.34, width: 0.30, color: '#2f78c4' },
    paramSchema: { height: { type: 'number', min: 0.22, max: 0.60 }, width: { type: 'number', min: 0.22, max: 0.48 } },
    buildMaterials(p, lib) { return { plastic: lib.get('plastic_blue', { color: p.color }) }; },
    buildGeometry(L, p, M) {
      const h = p.height, hw = p.width / 2;
      // Mặt ghế + gờ bo dưới + lỗ cầm tay giữa mặt ghế
      L.hop(-hw, h - 0.036, -hw, hw, h, hw, M.plastic.color, 0, { b: 1 });
      L.hop(-hw + 0.015, h - 0.06, -hw + 0.015, hw - 0.015, h - 0.036, hw - 0.015, M.plastic.dark, 0);
      L.hop(-0.045, h - 0.002, -0.016, 0.045, h + 0.004, 0.016, M.plastic.dark, 0);
      // 4 chân choãi + thanh giằng ngang
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          L.ong([sx * (hw + 0.028), 0, sz * (hw + 0.028)], [sx * (hw - 0.025), h - 0.04, sz * (hw - 0.025)], 0.016, 0.021, M.plastic.color, 0, 7);
        }
      }
      const gy = h * 0.36, gx = hw + 0.008;
      L.ong([-gx, gy, -gx], [gx, gy, -gx], 0.011, 0.011, M.plastic.dark, 0, 6);
      L.ong([-gx, gy, gx], [gx, gy, gx], 0.011, 0.011, M.plastic.dark, 0, 6);
      L.ong([-gx, gy, -gx], [-gx, gy, gx], 0.011, 0.011, M.plastic.dark, 0, 6);
      L.ong([gx, gy, -gx], [gx, gy, gx], 0.011, 0.011, M.plastic.dark, 0, 6);
    },
    buildAnchors(p) {
      return [
        mkA('seat_center', 'sitting_anchor', { x: 0, y: p.height, z: 0 }),
        mkA('hand_grip', 'hand_grip_anchor', { x: 0, y: p.height, z: 0 })
      ];
    }
  });

  // 5. Ghế gỗ có lưng tựa
  reg.register({
    generator_id: 'procedural_wood_chair_v1',
    version: '1.0.0',
    category: 'furniture',
    description: 'Ghế gỗ có mặt ngồi, 4 chân và lưng tựa nan ngang.',
    defaultParams: { seat_height: 0.44, width: 0.42, back_height: 0.44, color: '#b57444' },
    paramSchema: { seat_height: { type: 'number', min: 0.3, max: 0.6 } },
    buildMaterials(p, lib) { return { wood: lib.get('wood', { color: p.color }) }; },
    buildGeometry(L, p, M) {
      const sh = p.seat_height, hw = p.width / 2;
      L.hop(-hw, sh - 0.04, -hw, hw, sh, hw, M.wood.color, M.wood.shader_mat, { b: 1 });
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const topY = sz > 0 ? sh + p.back_height : sh - 0.04;
          L.hop(sx * (hw - 0.04) - 0.02, 0, sz * (hw - 0.04) - 0.02, sx * (hw - 0.04) + 0.02, topY, sz * (hw - 0.04) + 0.02, M.wood.dark, M.wood.shader_mat);
        }
      }
      // 2 nan lưng tựa
      for (const ry of [sh + p.back_height * 0.42, sh + p.back_height * 0.82]) {
        L.hop(-hw + 0.02, ry - 0.04, hw - 0.06, hw - 0.02, ry + 0.04, hw - 0.02, M.wood.color, M.wood.shader_mat);
      }
    },
    buildAnchors(p) { return [mkA('seat_center', 'sitting_anchor', { x: 0, y: p.seat_height, z: 0 })]; }
  });

  // 6. Kệ hàng / tủ lạnh nhỏ
  reg.register({
    generator_id: 'procedural_display_shelf_v1',
    version: '1.0.0',
    category: 'furniture',
    description: 'Kệ trưng bày 3 tầng có khung thép và đồ xếp trên kệ.',
    defaultParams: { width: 1.0, depth: 0.40, height: 1.35, color: '#c4864c' },
    paramSchema: { width: { type: 'number', min: 0.5, max: 2.5 }, height: { type: 'number', min: 0.6, max: 2.2 } },
    buildMaterials(p, lib) { return { wood: lib.get('wood', { color: p.color }), steel: lib.get('steel') }; },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, hd = p.depth / 2;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        L.hop(sx * hw - 0.02, 0, sz * hd - 0.02, sx * hw + 0.02, p.height, sz * hd + 0.02, M.steel.dark, 0);
      }
      for (let i = 0; i < 3; i++) {
        const y = 0.16 + i * ((p.height - 0.24) / 2);
        L.hop(-hw, y - 0.03, -hd, hw, y, hd, M.wood.color, M.wood.shader_mat, { b: i === 2 ? 1 : 0 });
      }
    },
    buildAnchors(p) { return [mkA('placement_surface', 'placement_surface', { x: 0, y: p.height - 0.08, z: 0 })]; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
