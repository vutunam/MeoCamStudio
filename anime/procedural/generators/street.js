// STREET GENERATORS — ĐƯỜNG PHỐ, VỈA HÈ, CỘT ĐIỆN + DÂY ĐIỆN CATENARY, CÂY XANH (Phase 3)
(function (root) {
  const NS = root.ProceduralAssetFactory;
  if (!NS || !NS.registry) return;
  const reg = NS.registry;
  const mkA = NS.makeAnchor;

  // 1. Đường phố + vỉa hè + bó vỉa + nắp cống + vạch kẻ đường
  reg.register({
    generator_id: 'procedural_street_road_v1',
    version: '1.0.0',
    category: 'street',
    description: 'Mặt đường nhựa, vạch kẻ đường, bó vỉa bê tông, vỉa hè lát gạch và nắp cống thoát nước.',
    defaultParams: { length: 20, sidewalk_depth: 5.5, road_depth: 7.5, has_drain: true, has_markings: true },
    paramSchema: {
      length: { type: 'number', min: 4, max: 60 },
      sidewalk_depth: { type: 'number', min: 1.5, max: 12 },
      road_depth: { type: 'number', min: 2.5, max: 16 }
    },
    buildMaterials(p, lib) {
      return {
        sidewalk: lib.get('sidewalk'),
        asphalt: lib.get('asphalt'),
        curb: lib.get('cement', { color: '#d8d4ca' }),
        marking: lib.get('road_marking'),
        metal: lib.get('metal')
      };
    },
    buildGeometry(L, p, M) {
      const hl = p.length / 2;
      // Vỉa hè phía trước quán (y = 0)
      L.hop(-hl, -0.08, -p.sidewalk_depth * 0.5, hl, 0, p.sidewalk_depth * 0.5, M.sidewalk.color, M.sidewalk.shader_mat);
      // Bó vỉa hè
      const cz = p.sidewalk_depth * 0.5;
      L.hop(-hl, -0.06, cz, hl, 0.03, cz + 0.18, M.curb.color, M.curb.shader_mat);
      // Mặt đường nhựa thấp hơn vỉa hè 6cm
      L.hop(-hl, -0.14, cz + 0.18, hl, -0.06, cz + 0.18 + p.road_depth, M.asphalt.color, M.asphalt.shader_mat);
      // Vạch kẻ đường đứt khúc
      if (p.has_markings) {
        const mz = cz + 0.18 + p.road_depth * 0.45;
        for (let x = -hl + 1.0; x < hl - 1.0; x += 2.6) {
          L.hop(x, -0.058, mz - 0.07, x + 1.4, -0.052, mz + 0.07, M.marking.color, 0);
        }
      }
      // Nắp cống thoát nước ven bó vỉa
      if (p.has_drain) {
        L.hop(-1.8, -0.058, cz + 0.24, -1.25, -0.048, cz + 0.62, M.metal.dark, 0);
        for (let i = 0; i < 4; i++) {
          L.hop(-1.74 + i * 0.12, -0.049, cz + 0.28, -1.68 + i * 0.12, -0.044, cz + 0.58, '#232730', 0);
        }
      }
    },
    buildAnchors(p) {
      return [
        mkA('sidewalk_center', 'standing_anchor', { x: 0, y: 0, z: 0 }),
        mkA('road_center', 'standing_anchor', { x: 0, y: -0.06, z: p.sidewalk_depth * 0.5 + 2.5 })
      ];
    }
  });

  // 2. Cột điện bê tông + hộp công tơ + xà sứ + dây điện võng catenary
  reg.register({
    generator_id: 'procedural_utility_pole_v1',
    version: '1.0.0',
    category: 'street',
    description: 'Cột điện bê tông phố Việt Nam có xà ngang, sứ cách điện, hộp điện và dây điện võng catenary.',
    defaultParams: {
      height: 4.8, radius: 0.11, has_wires: true, wire_span: 5.5, wire_sag: 0.35, has_meter_box: true
    },
    paramSchema: {
      height: { type: 'number', min: 2.5, max: 9.0 },
      radius: { type: 'number', min: 0.06, max: 0.25 },
      wire_span: { type: 'number', min: 1.0, max: 18 }
    },
    buildMaterials(p, lib) {
      return {
        pole: lib.get('cement', { color: '#7e8490' }),
        metal: lib.get('metal', { color: '#4c5360' }),
        insulator: lib.get('painted_wall', { color: '#b85c42' }),
        box: lib.get('metal_shutter', { color: '#d0d7df' })
      };
    },
    buildGeometry(L, p, M) {
      const h = p.height, r = p.radius;
      // Chân đế + thân cột hơi thuôn dần lên đỉnh
      L.tien(0, 0, 0, [[r * 1.25, 0], [r * 1.15, 0.25], [r, 0.28], [r * 0.78, h]], M.pole.color, M.pole.shader_mat, { n: 12 });
      L.b.push([[-r, 0, -r], [r, h, r]]);

      // Đai thép & hộp công tơ điện
      if (p.has_meter_box) {
        L.hop(-0.14, 1.45, -r - 0.13, 0.14, 1.92, -r + 0.02, M.box.color, 0);
        L.hop(-0.11, 1.50, -r - 0.14, 0.11, 1.88, -r - 0.125, M.box.dark, 0);
      }

      // 2 tầng xà thép & sứ cách điện
      const y1 = h - 0.45, y2 = h - 0.90;
      for (const y of [y1, y2]) {
        L.hop(-0.55, y - 0.035, -0.04, 0.55, y + 0.035, 0.04, M.metal.color, 0);
        for (const ix of [-0.45, -0.18, 0.18, 0.45]) {
          L.tien(ix, y + 0.035, 0, [[0.035, 0], [0.025, 0.07], [0.032, 0.09]], M.insulator.color, 0, { n: 8 });
        }
      }

      // Hệ thống dây điện võng catenary sang 2 phía
      if (p.has_wires && NS.addCatenaryWire) {
        const span = p.wire_span;
        for (const [ix, iy] of [[-0.45, y1 + 0.08], [0.45, y1 + 0.08], [-0.45, y2 + 0.08], [0.45, y2 + 0.08]]) {
          NS.addCatenaryWire(L, [ix, iy, 0], [ix + span, iy - 0.05, 0.25], p.wire_sag, 0.008, '#232730', 10);
          NS.addCatenaryWire(L, [ix, iy, 0], [ix - span, iy - 0.05, -0.15], p.wire_sag * 0.9, 0.008, '#232730', 10);
        }
      }
    },
    buildAnchors(p) {
      return [
        mkA('wire_attach_top', 'interaction_anchor', { x: 0, y: p.height - 0.37, z: 0 }),
        mkA('base', 'standing_anchor', { x: 0, y: 0, z: 0 })
      ];
    }
  });

  // 3. Cây đường phố (thân + cành + tán lá anime + chậu/bồn cây)
  reg.register({
    generator_id: 'procedural_street_tree_v1',
    version: '1.0.0',
    category: 'vegetation',
    description: 'Cây xanh đường phố hoặc chậu cây cảnh có thân, cành, nhiều cụm tán lá anime và bồn cây.',
    defaultParams: { height: 3.4, canopy_radius: 1.05, has_planter: true, leaf_color: '#3f8f4e', seed: 11 },
    paramSchema: {
      height: { type: 'number', min: 0.8, max: 7.0 },
      canopy_radius: { type: 'number', min: 0.3, max: 2.5 }
    },
    buildMaterials(p, lib) {
      return {
        bark: lib.get('bark', { variation: 0.12, seed: p.seed }),
        leaf: lib.get('leaf', { color: p.leaf_color, variation: 0.15, seed: p.seed }),
        soil: lib.get('soil'),
        planter: lib.get('concrete', { color: '#d4ccc0' })
      };
    },
    buildGeometry(L, p, M) {
      const h = p.height, r = p.canopy_radius;
      // Bồn cây / chậu cây
      if (p.has_planter) {
        const pr = Math.max(0.28, r * 0.42);
        L.hop(-pr, 0, -pr, pr, 0.34, pr, M.planter.color, M.planter.shader_mat, { b: 1 });
        L.hop(-pr + 0.05, 0.32, -pr + 0.05, pr - 0.05, 0.36, pr - 0.05, M.soil.color, M.soil.shader_mat);
      }
      const baseY = p.has_planter ? 0.32 : 0;
      const trunkTop = baseY + h * 0.56;
      // Thân chính hơi nghiêng tự nhiên
      L.ong([0, baseY, 0], [0.05, baseY + h * 0.30, 0.02], 0.11, 0.085, M.bark.color, M.bark.shader_mat, 10);
      L.ong([0.05, baseY + h * 0.30, 0.02], [0.02, trunkTop, 0], 0.085, 0.055, M.bark.color, M.bark.shader_mat, 10);
      // 3 cành chính
      const branches = [[-0.55, 0.38, -0.25], [0.58, 0.42, 0.15], [0.08, 0.52, -0.35]];
      for (const [bx, by, bz] of branches) {
        L.ong([0.02, trunkTop - 0.15, 0], [bx * r, trunkTop + by * r, bz * r], 0.048, 0.024, M.bark.dark, M.bark.shader_mat, 7);
      }
      // Cụm tán lá anime phân tầng (sáng/tối)
      const puffs = [
        [0, trunkTop + r * 0.55, 0, r * 0.78, r * 0.60, r * 0.74, M.leaf.light],
        [-r * 0.52, trunkTop + r * 0.28, -r * 0.18, r * 0.56, r * 0.46, r * 0.54, M.leaf.color],
        [r * 0.54, trunkTop + r * 0.32, r * 0.12, r * 0.58, r * 0.48, r * 0.54, M.leaf.color],
        [0.08, trunkTop + r * 0.18, -r * 0.34, r * 0.52, r * 0.42, r * 0.48, M.leaf.dark]
      ];
      for (const [cx, cy, cz, rx, ry, rz, col] of puffs) {
        L.mem(cx, cy, cz, rx, ry, rz, col, M.leaf.shader_mat, 0.78);
      }
      L.s.push([0, trunkTop + r * 0.4, 0, r * 0.85]);
    },
    buildAnchors(p) {
      return [mkA('shade_spot', 'standing_anchor', { x: 0.8, y: 0, z: -0.6 })];
    }
  });

  // 4. Đèn đường, biển báo & thùng rác
  reg.register({
    generator_id: 'procedural_street_lamp_v1',
    version: '1.0.0',
    category: 'street',
    description: 'Đèn đường cột thép cong và chụp đèn phát sáng.',
    defaultParams: { height: 4.0, arm_length: 0.85, lit: false },
    paramSchema: { height: { type: 'number', min: 2.0, max: 7.0 } },
    buildMaterials(p, lib) { return { metal: lib.get('metal') }; },
    buildGeometry(L, p, M) {
      L.tien(0, 0, 0, [[0.14, 0], [0.10, 0.28], [0.045, 0.32], [0.035, p.height]], M.metal.color, 0, { n: 12 });
      L.ong([0, p.height, 0], [p.arm_length, p.height + 0.18, 0], 0.03, 0.024, M.metal.color, 0, 8);
      L.hop(p.arm_length - 0.12, p.height + 0.14, -0.10, p.arm_length + 0.22, p.height + 0.22, 0.10, M.metal.dark, 0);
      L.mem(p.arm_length + 0.06, p.height + 0.12, 0, 0.12, 0.04, 0.07, p.lit ? '#ffe99a' : '#eef4fa', 6, 0.8);
    },
    buildAnchors(p) { return [mkA('light_source', 'interaction_anchor', { x: p.arm_length + 0.06, y: p.height + 0.1, z: 0 })]; }
  });

  reg.register({
    generator_id: 'procedural_trash_bin_v1',
    version: '1.0.0',
    category: 'street',
    description: 'Thùng rác nhựa công cộng có nắp đậy và vành miệng.',
    defaultParams: { height: 0.72, radius: 0.20, color: '#3b9a62' },
    paramSchema: { height: { type: 'number', min: 0.3, max: 1.2 } },
    buildMaterials(p, lib) { return { bin: lib.get('plastic_green', { color: p.color }) }; },
    buildGeometry(L, p, M) {
      const r = p.radius, h = p.height;
      L.tien(0, 0, 0, [[r * 0.82, 0], [r, h * 0.86], [r * 1.06, h * 0.88], [r * 1.06, h * 0.93]], M.bin.color, 0, { n: 16 });
      L.tien(0, h * 0.93, 0, [[r * 1.04, 0], [r * 0.45, h * 0.10], [0, h * 0.11]], M.bin.dark, 0, { n: 16 });
      L.b.push([[-r, 0, -r], [r, h, r]]);
    },
    buildAnchors(p) { return [mkA('lid_top', 'object_target_anchor', { x: 0, y: p.height, z: 0 })]; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
