// HOUSEHOLD & VEHICLE GENERATORS — KHĂN LAU, THỚT + DAO, HỘP TIỀN, MENU, XE MÁY, XE ĐẠP, XE ĐẨY (Phase 3)
(function (root) {
  const NS = root.ProceduralAssetFactory;
  if (!NS || !NS.registry) return;
  const reg = NS.registry;
  const mkA = NS.makeAnchor;

  // 1. Khăn lau bàn có nếp gấp vải
  reg.register({
    generator_id: 'procedural_cleaning_cloth_v1',
    version: '1.0.0',
    category: 'household',
    description: 'Khăn lau bàn vải caro có nếp gấp mềm.',
    defaultParams: { width: 0.24, depth: 0.18, color: '#4fa3c8' },
    paramSchema: { width: { type: 'number', min: 0.1, max: 0.5 } },
    buildMaterials(p, lib) { return { fabric: lib.get('fabric', { color: p.color }) }; },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, hd = p.depth / 2;
      L.mem(0, 0.016, 0, hw, 0.016, hd, M.fabric.color, M.fabric.shader_mat, 0.45);
      L.mem(hw * 0.15, 0.032, 0, hw * 0.72, 0.012, hd * 0.82, M.fabric.light, M.fabric.shader_mat, 0.55);
    },
    buildAnchors() { return [mkA('hand_grip', 'hand_grip_anchor', { x: 0, y: 0.025, z: 0 })]; }
  });

  // 2. Thớt gỗ + dao làm bánh mì
  reg.register({
    generator_id: 'procedural_cutting_board_knife_v1',
    version: '1.0.0',
    category: 'household',
    description: 'Thớt gỗ tự nhiên kèm dao làm bánh mì cán gỗ.',
    defaultParams: { width: 0.34, depth: 0.24, has_knife: true },
    paramSchema: { width: { type: 'number', min: 0.18, max: 0.6 } },
    buildMaterials(p, lib) { return { wood: lib.get('wood', { color: '#cf9a62' }), steel: lib.get('steel') }; },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, hd = p.depth / 2;
      L.hop(-hw, 0, -hd, hw, 0.026, hd, M.wood.color, M.wood.shader_mat);
      L.hop(-hw + 0.04, 0.026, -hd + 0.02, -hw + 0.09, 0.028, -hd + 0.05, M.wood.dark, 0);
      if (p.has_knife) {
        // Lưỡi dao thép & cán gỗ đặt chéo trên mặt thớt
        L.hop(-0.08, 0.027, -0.025, 0.09, 0.033, 0.028, M.steel.light, 0);
        L.hop(0.09, 0.026, -0.016, 0.19, 0.044, 0.016, M.wood.dark, 3);
      }
    },
    buildAnchors() {
      return [
        mkA('knife_grip', 'hand_grip_anchor', { x: 0.14, y: 0.038, z: 0 }),
        mkA('placement_surface', 'placement_surface', { x: -0.02, y: 0.026, z: 0 })
      ];
    }
  });

  // 3. Hộp đựng tiền bán hàng
  reg.register({
    generator_id: 'procedural_cash_box_v1',
    version: '1.0.0',
    category: 'household',
    description: 'Hộp đựng tiền kim loại có nắp, khóa gài và tay xách nhỏ.',
    defaultParams: { width: 0.24, depth: 0.17, height: 0.10, color: '#2f6a96' },
    paramSchema: { width: { type: 'number', min: 0.14, max: 0.45 } },
    buildMaterials(p, lib) { return { box: lib.get('metal', { color: p.color }), steel: lib.get('steel') }; },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, hd = p.depth / 2, h = p.height;
      L.hop(-hw, 0, -hd, hw, h * 0.72, hd, M.box.color, 0);
      L.hop(-hw - 0.005, h * 0.72, -hd - 0.005, hw + 0.005, h, hd + 0.005, M.box.light, 0);
      L.hop(-0.024, h * 0.56, -hd - 0.012, 0.024, h * 0.78, -hd, M.steel.color, 0);
    },
    buildAnchors(p) { return [mkA('hand_grip', 'hand_grip_anchor', { x: 0, y: p.height + 0.02, z: 0 })]; }
  });

  // 3b. Xấp tiền giấy bán hàng (dùng cho giao dịch thanh toán P5)
  reg.register({
    generator_id: 'procedural_banknote_v1',
    version: '1.0.0',
    category: 'household',
    description: 'Tờ/xấp tiền giấy bán hàng có viền xanh và nhãn mệnh giá.',
    defaultParams: { width: 0.145, depth: 0.068, thickness: 0.008, color: '#6cb87e' },
    paramSchema: {
      width: { type: 'number', min: 0.08, max: 0.25 },
      depth: { type: 'number', min: 0.04, max: 0.14 }
    },
    buildMaterials(p, lib) {
      return {
        bill: lib.get('paper_wrap', { color: p.color }),
        ink: lib.get('paper_wrap', { color: '#2b6a42' })
      };
    },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, hd = p.depth / 2, th = p.thickness;
      // 2 tờ hơi lệch góc cho silhouette rõ ràng
      L.hop(-hw, 0, -hd, hw, th * 0.65, hd, M.bill.color, 0);
      L.hop(-hw * 0.92, th * 0.65, -hd * 0.88, hw * 0.92, th, hd * 0.88, M.bill.light, 0);
      L.hop(-hw * 0.36, th, -hd * 0.45, hw * 0.36, th + 0.0025, hd * 0.45, M.ink.color, 0);
    },
    buildAnchors(p) {
      return [
        mkA('hand_grip', 'hand_grip_anchor', { x: 0, y: p.thickness * 0.5, z: 0 }),
        mkA('handover_point', 'interaction_anchor', { x: 0, y: p.thickness * 0.5, z: 0 })
      ];
    }
  });

  // 4. Biển menu chữ A vỉa hè
  reg.register({
    generator_id: 'procedural_menu_board_v1',
    version: '1.0.0',
    category: 'household',
    description: 'Biển menu chữ A dựng vỉa hè khung gỗ mặt bảng đen.',
    defaultParams: { width: 0.54, height: 0.92, color: '#9a6238' },
    paramSchema: { width: { type: 'number', min: 0.3, max: 1.0 } },
    buildMaterials(p, lib) { return { wood: lib.get('wood', { color: p.color }) }; },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, h = p.height;
      // 2 mặt nghiêng chữ A
      L.mat([[-hw, 0, -0.22], [hw, 0, -0.22], [hw, h, -0.02], [-hw, h, -0.02]], M.wood.color, 3);
      L.mat([[-hw + 0.05, 0.14, -0.205], [hw - 0.05, 0.14, -0.205], [hw - 0.05, h - 0.08, -0.032], [-hw + 0.05, h - 0.08, -0.032]], '#2c3038', 0);
      L.mat([[-hw, 0, 0.22], [hw, 0, 0.22], [hw, h, 0.02], [-hw, h, 0.02]], M.wood.dark, 3);
      L.b.push([[-hw, 0, -0.22], [hw, h, 0.22]]);
    },
    buildAnchors(p) { return [mkA('front_face', 'interaction_anchor', { x: 0, y: p.height * 0.55, z: -0.14 })]; }
  });

  // 5. Xe máy phổ thông Việt Nam (bánh trước/sau, khung, thân vỏ, yên, tay lái, đèn, gương, ống xả)
  reg.register({
    generator_id: 'procedural_motorbike_v1',
    version: '1.0.0',
    category: 'vehicles',
    description: 'Xe máy phổ thông Việt Nam tách đủ cụm bánh, khung, thân xe, yên, tay lái, đèn, gương và ống xả.',
    defaultParams: { color: '#d8453a', scale: 1.0, facing: 1 },
    paramSchema: { scale: { type: 'number', min: 0.6, max: 1.5 } },
    buildMaterials(p, lib) {
      return {
        body: lib.get('painted_wall', { color: p.color, shader_mat: 0 }),
        metal: lib.get('metal', { color: '#383d48' }),
        chrome: lib.get('steel'),
        tire: lib.get('metal', { color: '#24262e' }),
        seat: lib.get('metal', { color: '#2d2834' })
      };
    },
    buildGeometry(L, p, M) {
      const s = p.scale, f = p.facing >= 0 ? 1 : -1;
      const X = v => v * s * f, Y = v => v * s, Z = v => v * s;

      // Bánh sau (-0.54) & bánh trước (+0.56) + vành hợp kim + giảm xóc
      for (const bx of [-0.54, 0.56]) {
        L.ong([X(bx), Y(0.24), Z(-0.055)], [X(bx), Y(0.24), Z(0.055)], 0.24 * s, 0.24 * s, M.tire.color, 0, 18);
        L.ong([X(bx), Y(0.24), Z(-0.062)], [X(bx), Y(0.24), Z(0.062)], 0.13 * s, 0.13 * s, M.chrome.color, 0, 14);
        L.ong([X(bx), Y(0.24), Z(-0.066)], [X(bx), Y(0.24), Z(0.066)], 0.045 * s, 0.045 * s, M.metal.color, 0, 10);
      }
      // Giảm xóc trước & sau
      L.ong([X(0.56), Y(0.24), Z(-0.07)], [X(0.34), Y(0.92), Z(-0.06)], 0.024 * s, 0.024 * s, M.chrome.color, 0, 8);
      L.ong([X(0.56), Y(0.24), Z(0.07)], [X(0.34), Y(0.92), Z(0.06)], 0.024 * s, 0.024 * s, M.chrome.color, 0, 8);
      L.ong([X(-0.54), Y(0.24), Z(-0.09)], [X(-0.42), Y(0.58), Z(-0.09)], 0.020 * s, 0.020 * s, M.chrome.dark, 0, 7);

      // Khung sàn để chân & thân vỏ sau
      L.hop(Math.min(X(-0.24), X(0.26)), Y(0.24), Z(-0.14), Math.max(X(-0.24), X(0.26)), Y(0.33), Z(0.14), M.metal.color, 0);
      L.mem(X(-0.34), Y(0.52), 0, 0.38 * s, 0.18 * s, 0.14 * s, M.body.color, 0, 0.65);
      // Yếm trước
      L.mem(X(0.36), Y(0.60), 0, 0.10 * s, 0.30 * s, 0.18 * s, M.body.color, 0, 0.65);
      L.mem(X(0.46), Y(0.44), 0, 0.18 * s, 0.06 * s, 0.10 * s, M.body.dark, 0, 0.7); // chắn bùn trước

      // Yên xe
      L.mem(X(-0.26), Y(0.71), 0, 0.34 * s, 0.065 * s, 0.13 * s, M.seat.color, 0, 0.55);

      // Cụm đầu xe, tay lái, đèn pha, đèn hậu & 2 gương chiếu hậu
      L.mem(X(0.33), Y(0.94), 0, 0.11 * s, 0.09 * s, 0.13 * s, M.body.color, 0, 0.7);
      L.ong([X(0.30), Y(0.96), Z(-0.28)], [X(0.30), Y(0.96), Z(0.28)], 0.020 * s, 0.020 * s, M.metal.color, 0, 8);
      L.mem(X(0.42), Y(0.92), 0, 0.05 * s, 0.065 * s, 0.08 * s, '#fff4c4', 6, 0.9); // đèn pha
      L.mem(X(-0.72), Y(0.56), 0, 0.035 * s, 0.045 * s, 0.065 * s, '#ff4d42', 6, 0.9); // đèn hậu
      for (const sz of [-1, 1]) {
        L.ong([X(0.31), Y(0.98), Z(sz * 0.14)], [X(0.28), Y(1.16), Z(sz * 0.25)], 0.008 * s, 0.008 * s, M.metal.color, 0, 5);
        L.mem(X(0.27), Y(1.17), Z(sz * 0.26), 0.02 * s, 0.035 * s, 0.055 * s, M.chrome.color, 0, 0.8);
      }

      // Ống xả mạ crôm bên phải
      L.ong([X(-0.08), Y(0.25), Z(-0.14)], [X(-0.62), Y(0.34), Z(-0.16)], 0.032 * s, 0.044 * s, M.chrome.color, 0, 10);
      L.b.push([[Math.min(X(-0.75), X(0.75)), 0, Z(-0.22)], [Math.max(X(-0.75), X(0.75)), Y(1.15), Z(0.22)]]);
    },
    buildAnchors(p) {
      const s = p.scale, f = p.facing >= 0 ? 1 : -1;
      return [
        mkA('seat_center', 'sitting_anchor', { x: -0.22 * s * f, y: 0.76 * s, z: 0 }),
        mkA('hand_grip_left', 'hand_grip_anchor', { x: 0.30 * s * f, y: 0.96 * s, z: -0.25 * s }),
        mkA('hand_grip_right', 'hand_grip_anchor', { x: 0.30 * s * f, y: 0.96 * s, z: 0.25 * s })
      ];
    }
  });

  // 6. Xe đạp & Xe đẩy hàng
  reg.register({
    generator_id: 'procedural_bicycle_v1',
    version: '1.0.0',
    category: 'vehicles',
    description: 'Xe đạp phố có 2 bánh, khung tam giác, yên, tay lái và giỏ trước.',
    defaultParams: { color: '#3b8c88', scale: 1.0 },
    paramSchema: { scale: { type: 'number', min: 0.6, max: 1.4 } },
    buildMaterials(p, lib) { return { frame: lib.get('metal', { color: p.color }), tire: lib.get('metal', { color: '#24262e' }) }; },
    buildGeometry(L, p, M) {
      const s = p.scale;
      for (const bx of [-0.46, 0.46]) {
        L.ong([bx * s, 0.28 * s, -0.025 * s], [bx * s, 0.28 * s, 0.025 * s], 0.27 * s, 0.27 * s, M.tire.color, 0, 16);
        L.ong([bx * s, 0.28 * s, -0.028 * s], [bx * s, 0.28 * s, 0.028 * s], 0.21 * s, 0.21 * s, '#cfd6df', 0, 14);
      }
      const seg = (a, b) => L.ong([a[0] * s, a[1] * s, 0], [b[0] * s, b[1] * s, 0], 0.018 * s, 0.018 * s, M.frame.color, 0, 7);
      seg([-0.46, 0.28], [-0.04, 0.28]);
      seg([-0.04, 0.28], [-0.18, 0.72]);
      seg([-0.18, 0.66], [0.34, 0.70]);
      seg([-0.04, 0.28], [0.34, 0.64]);
      seg([-0.46, 0.28], [-0.18, 0.66]);
      seg([0.46, 0.28], [0.30, 0.84]);
      L.mem(-0.20 * s, 0.76 * s, 0, 0.12 * s, 0.035 * s, 0.07 * s, '#2a2632', 0, 0.6);
      L.ong([0.30 * s, 0.84 * s, -0.22 * s], [0.30 * s, 0.84 * s, 0.22 * s], 0.014 * s, 0.014 * s, '#cfd6df', 0, 7);
      L.hop(0.36 * s, 0.56 * s, -0.12 * s, 0.58 * s, 0.76 * s, 0.12 * s, '#c89250', 4);
    },
    buildAnchors(p) { return [mkA('seat_center', 'sitting_anchor', { x: -0.20 * p.scale, y: 0.78 * p.scale, z: 0 })]; }
  });

  reg.register({
    generator_id: 'procedural_push_cart_v1',
    version: '1.0.0',
    category: 'vehicles',
    description: 'Xe đẩy hàng 4 bánh có sàn phẳng và tay đẩy gập.',
    defaultParams: { width: 0.85, depth: 0.52, color: '#3b78b8' },
    paramSchema: { width: { type: 'number', min: 0.5, max: 1.5 } },
    buildMaterials(p, lib) { return { deck: lib.get('plastic_blue', { color: p.color }), steel: lib.get('steel') }; },
    buildGeometry(L, p, M) {
      const hw = p.width / 2, hd = p.depth / 2;
      L.hop(-hw, 0.14, -hd, hw, 0.19, hd, M.deck.color, 0, { b: 1 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        L.ong([sx * (hw - 0.10), 0.065, sz * (hd - 0.08) - 0.025], [sx * (hw - 0.10), 0.065, sz * (hd - 0.08) + 0.025], 0.065, 0.065, '#24262e', 0, 12);
      }
      for (const sz of [-1, 1]) {
        L.ong([-hw + 0.05, 0.19, sz * (hd - 0.06)], [-hw + 0.05, 0.88, sz * (hd - 0.06)], 0.016, 0.016, M.steel.color, 0, 7);
      }
      L.ong([-hw + 0.05, 0.88, -hd + 0.06], [-hw + 0.05, 0.88, hd - 0.06], 0.018, 0.018, M.steel.dark, 0, 8);
    },
    buildAnchors(p) {
      return [
        mkA('hand_grip', 'hand_grip_anchor', { x: -p.width / 2 + 0.05, y: 0.88, z: 0 }),
        mkA('placement_surface', 'placement_surface', { x: 0, y: 0.19, z: 0 })
      ];
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
