// ENTRYPOINT THỐNG NHẤT CHO 3 ĐỊNH DẠNG ĐẦU VÀO: EPISODE JSON V2 | LEGACY JSON WRAPPER | MARKDOWN
// Không bao giờ nhầm Episode JSON V2 với Legacy JSON wrapper; giữ 100% tương thích ngược với docKB() và dungKB().
(function (root) {
  const NS = root.EpisodeEngine || (root.EpisodeEngine = {});

  function detectInputFormat(input) {
    if (input !== null && typeof input === 'object' && !Array.isArray(input)) {
      if (typeof input.schema_version === 'string' && /^2\./.test(input.schema_version)) {
        return { format: 'episode_v2', parsed: input };
      }
      if (typeof input.script === 'string') {
        return { format: 'legacy_json', parsed: input };
      }
      // Object không có script nhưng có các trường đặc trưng Episode V2 -> định tuyến vào episode_v2 để validator báo lỗi chi tiết
      if ('episode_id' in input || 'scenes' in input || 'assets' in input || 'schema_version' in input) {
        return { format: 'episode_v2', parsed: input };
      }
      return { format: 'unknown_object', parsed: input };
    }
    if (typeof input === 'string') {
      const trimmed = input.trim();
      if (trimmed.startsWith('{')) {
        try {
          const obj = JSON.parse(trimmed);
          return detectInputFormat(obj);
        } catch (e) {
          // Chuỗi bắt đầu bằng "{" nhưng lỗi JSON -> báo rõ JSON syntax error ở episode_v2
          return { format: 'invalid_json', error: e.message, raw: input };
        }
      }
      return { format: 'markdown', raw: input };
    }
    return { format: 'invalid', raw: input };
  }

  function compileInput(input, opts = {}) {
    const det = detectInputFormat(input);
    if (det.format === 'invalid_json') {
      const val = NS.validateEpisodeV2(input, opts);
      return { ok: false, format: 'episode_v2', validation: val, canonicalIR: null, kb: null };
    }
    if (det.format === 'episode_v2') {
      const res = NS.compileEpisodeV2(det.parsed, opts);
      if (!res.ok) {
        return { ok: false, format: 'episode_v2', validation: res.validation, canonicalIR: null, kb: null };
      }
      const kb = NS.compileIRToDirectorKB(res.canonicalIR, res.validation);
      return { ok: true, format: 'episode_v2', validation: res.validation, canonicalIR: res.canonicalIR, kb };
    }
    if (det.format === 'legacy_json') {
      const script = det.parsed.script;
      const mergedOpts = { ...opts, kieu: opts.kieu || det.parsed.che || '', giongKe: opts.giongKe || det.parsed.giong_ke || null };
      const kb = typeof root._docKBLegacy === 'function' ? root._docKBLegacy(script, mergedOpts) : root.docKB(script, mergedOpts);
      return { ok: !!(kb && kb.validation ? kb.validation.ok : true), format: 'legacy_json', validation: kb && kb.validation || null, canonicalIR: kb && kb.ir || null, kb };
    }
    if (det.format === 'markdown') {
      const kb = typeof root._docKBLegacy === 'function' ? root._docKBLegacy(det.raw, opts) : root.docKB(det.raw, opts);
      return { ok: !!(kb && kb.validation ? kb.validation.ok : true), format: 'markdown', validation: kb && kb.validation || null, canonicalIR: kb && kb.ir || null, kb };
    }
    return {
      ok: false,
      format: det.format,
      validation: { ok: false, counts: { BLOCKER: 1, ERROR: 0, WARNING: 0, INFO: 0 }, errors: [{ severity: 'ERROR', path: '$', code: 'UNSUPPORTED_INPUT', message: 'Unsupported input format.' }], warnings: [], issues: [] },
      canonicalIR: null,
      kb: null
    };
  }

  NS.detectInputFormat = detectInputFormat;
  NS.compileInput = compileInput;
})(typeof window !== 'undefined' ? window : globalThis);
