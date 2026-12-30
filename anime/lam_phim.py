"""Kịch bản chữ -> phim anime vẽ bằng code (9:16 1080x1920).
python anime/lam_phim.py job.json out              làm trọn trên một máy
python anime/lam_phim.py --kiem-dinh job.json out  kiểm định cú pháp/ngữ nghĩa trước khi dựng -> out/script_validation.json
python anime/lam_phim.py --giong job.json tam      đọc lời, căn chỉnh từ, tính giờ -> tam/du_lieu.json, job_manifest.json, tieng.m4a, bia_doc.jpg, viec.json
python anime/lam_phim.py --phan tam k              dựng khúc hình thứ k (lossless PNG pipe) -> tam/hinh_kkk.mp4 + hinh_kkk.meta.json
python anime/lam_phim.py --ghep tam out            kiểm tra checksum + ghép hình/tiếng + ffprobe QC -> out/<tên>.mp4, qc_report.json, job_manifest.json, info.json
FAKE_TTS=1: thử nhanh không cần giọng."""
import base64, glob, hashlib, json, os, platform, re, shutil, subprocess, sys, threading, time, traceback, unicodedata
import numpy as np  # type: ignore

O = os.path.dirname(os.path.abspath(__file__))
GOC = os.path.dirname(O)
sys.path.insert(0, os.path.join(GOC, 'ke_chuyen'))
from playwright.sync_api import sync_playwright  # type: ignore

FF = os.environ.get('FFMPEG', 'ffmpeg')
FFPROBE = os.environ.get('FFPROBE', 'ffprobe')
log = lambda *a: print(*a, flush=True)


def tai_profiles():
    p = os.path.join(O, 'render_profiles.json')
    if os.path.exists(p):
        return json.load(open(p, encoding='utf-8'))
    return {'default_profile': 'production', 'profiles': {'production': {'quality_profile': 'production', 'aspect_ratio': '9:16', 'width': 1080, 'height': 1920, 'fps': 24, 'supersample_scale': 1.25, 'antialias': True, 'fxaa': True, 'frame_format': 'png', 'video_codec': 'libx264', 'crf': 18, 'preset': 'medium', 'pix_fmt': 'yuv420p', 'color_space': 'bt709', 'color_primaries': 'bt709', 'color_trc': 'bt709', 'audio_codec': 'aac', 'audio_bitrate': '192k', 'audio_sample_rate': 44100, 'audio_lufs': -15.0, 'audio_true_peak': -1.5, 'chunk_seconds': 6.0, 'max_parallel': 4, 'max_retries': 3, 'frame_timeout_seconds': 120, 'startup_timeout_seconds': 180}}}


def lay_cau_hinh(job):
    data = tai_profiles()
    prof_name = os.environ.get('QUALITY_PROFILE') or job.get('quality_profile') or data.get('default_profile', 'production')
    if prof_name not in data['profiles']:
        prof_name = data.get('default_profile', 'production')
    cfg = dict(data['profiles'][prof_name])
    if 'fps' in job and job['fps']:
        cfg['fps'] = int(job['fps'])
    if os.environ.get('GIAY_KHUC'):
        cfg['chunk_seconds'] = float(os.environ['GIAY_KHUC'])
    if 'supersample_scale' in job and job['supersample_scale']:
        cfg['supersample_scale'] = float(job['supersample_scale'])
    if os.environ.get('FRAME_FORMAT'):
        cfg['frame_format'] = os.environ['FRAME_FORMAT']
    cfg['aspect_ratio'] = '9:16'
    cfg['width'] = 1080
    cfg['height'] = 1920
    return cfg


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for blk in iter(lambda: f.read(65536), b''):
            h.update(blk)
    return h.hexdigest()


def sha256_str(s):
    return hashlib.sha256(str(s).encode('utf-8')).hexdigest()


def git_sha():
    try:
        return subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=GOC, capture_output=True, text=True, timeout=5).stdout.strip() or 'unknown'
    except Exception:
        return 'unknown'


def tool_version(cmd):
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=5).stdout.splitlines()
        return out[0].strip() if out else 'unknown'
    except Exception:
        return 'unknown'


def phat_hien_backend():
    mesa = glob.glob('/usr/share/vulkan/icd.d/lvp_icd*.json')
    if os.environ.get('BO_VE') == 'egl':
        return 'egl-mesa-software'
    if mesa:
        return 'vulkan-lavapipe'
    return 'swiftshader'


def mo(p, cfg=None):
    a = ['--ignore-gpu-blocklist', '--allow-file-access-from-files', '--force-color-profile=srgb', '--disable-dev-shm-usage']
    mt = dict(os.environ)
    mesa = glob.glob('/usr/share/vulkan/icd.d/lvp_icd*.json')
    backend = phat_hien_backend()
    if backend == 'egl-mesa-software':
        a += ['--use-angle=gl-egl', '--disable-accelerated-2d-canvas']
        mt['LIBGL_ALWAYS_SOFTWARE'] = '1'
        mt.setdefault('GALLIUM_DRIVER', 'llvmpipe')
    elif backend == 'vulkan-lavapipe':
        a += ['--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface', '--disable-accelerated-2d-canvas']
        mt.update(VK_ICD_FILENAMES=mesa[0], VK_DRIVER_FILES=mesa[0])
    else:
        a += ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    try:
        b = p.chromium.launch(args=a, env=mt)
    except Exception:
        b = p.chromium.launch(args=a, env=mt, channel='chrome')
    pg = b.new_page()
    pg.set_default_timeout(0)
    loi = []
    pg.on('pageerror', lambda e: loi.append(str(e)))
    pg.goto(f'file://{O}/phim.html')
    pg.evaluate('san()')
    if cfg:
        pg.evaluate('c=>{if(typeof datCauHinhRender==="function")datCauHinhRender(c);}', cfg)
    return b, pg, loi, backend


DOC = """([s,o])=>{
  window.kb=docKB(s,o);
  return{
    ten:kb.ten,kieu:kb.kieu,nhac:kb.nhac,loi:kb.loi,bao:kb.bao,bai:kb.bai,
    canh:kb.canh.length,
    ir:kb.ir||null,
    validation:kb.validation||null,
    tom_tat:kb.canh.map((c,i)=>({so:i+1,id:c.id,ten:(KHO[c.id]||{}).ten||c.id,buoi:c.b,vai:c.ds,so_cau:c.muc.filter(x=>x.i!==undefined).length,gioi_thieu:c.muc.filter(x=>x.k==='gioi_thieu'||x.gioiThieu).length}))
  };
}"""


def tuy(job):
    return {'kieu': job.get('che', ''), 'giongKe': job.get('giong_ke') or 'Adam bựa'}


def nhanh(x, k, sr):
    return np.frombuffer(subprocess.run([FF, '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', f'atempo={k}', '-f', 'f32le', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stdout, np.float32).copy()


def doc_job(path):
    raw = open(path, encoding='utf-8-sig').read()
    try:
        j = json.loads(raw, strict=False)
        if isinstance(j, dict):
            sv = str(j.get('schema_version') or '')
            if sv.startswith('2.'):
                meta = j.get('metadata') or {}
                aud = j.get('audio') or {}
                return {
                    'script': raw,
                    'episode_v2': j,
                    'job_id': j.get('episode_id'),
                    'quality_profile': meta.get('quality_profile'),
                    'fps': meta.get('fps'),
                    'nhac': aud.get('music'),
                    'nhac_vol': aud.get('music_volume', 50),
                    'giong_ke': aud.get('narrator_voice') or 'Adam bựa'
                }
            if 'script' in j:
                return j
    except Exception:
        pass
    return {'script': raw}


def kiem_dinh(job, out):
    """Kiểm định kịch bản sớm (fail-early) trước khi tải model TTS hoặc chạy render."""
    os.makedirs(out, exist_ok=True)
    # P8: Preflight Node.js kiểm tra Strict Episode JSON V2 + Generator Compatibility trước khi mở Chromium
    if job.get('episode_v2') and shutil.which('node'):
        tmp_ep = os.path.join(out, '_episode_v2_preflight.json')
        pre_out = os.path.join(out, 'preflight_v2.json')
        with open(tmp_ep, 'w', encoding='utf-8') as f:
            f.write(job['script'])
        r = subprocess.run(['node', os.path.join(O, 'kiem_tra_v2_ci.mjs'), tmp_ep, '--out', pre_out], cwd=GOC, capture_output=True, text=True)
        try:
            os.remove(tmp_ep)
        except Exception:
            pass
        if r.returncode != 0:
            raise RuntimeError('Preflight Episode JSON V2 thất bại: ' + (r.stdout or r.stderr)[-400:])
    cfg = lay_cau_hinh(job)
    with sync_playwright() as p:
        b, pg, loi, backend = mo(p, cfg)
        kb = pg.evaluate(DOC, [job['script'], tuy(job)])
        b.close()
    val = kb.get('validation') or {'ok': bool(kb.get('loi')), 'counts': {'BLOCKER': 0 if kb.get('loi') else 1, 'ERROR': 0, 'WARNING': 0, 'INFO': 0}, 'issues': []}
    if loi:
        val['ok'] = False
        val['counts']['BLOCKER'] = val['counts'].get('BLOCKER', 0) + len(loi)
        for e in loi:
            val['issues'].append({'severity': 'BLOCKER', 'code': 'JS_RUNTIME_ERROR', 'line': None, 'message': e})
    json.dump(val, open(os.path.join(out, 'script_validation.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    log(f"Kiểm định kịch bản: ok={val['ok']} | counts={val['counts']}")
    if not val['ok']:
        raise RuntimeError('Kịch bản không đạt kiểm định: ' + '; '.join(i['message'] for i in val['issues'] if i['severity'] in ('BLOCKER', 'ERROR'))[:300])
    return val


def giong(job, tam):
    import dung_phim as D  # type: ignore
    t0 = time.time()
    os.makedirs(tam, exist_ok=True)
    cfg = lay_cau_hinh(job)
    FPS = int(cfg['fps'])
    KHUC = float(cfg['chunk_seconds'])

    with sync_playwright() as p:
        b, pg, loi, backend = mo(p, cfg)
        kb = pg.evaluate(DOC, [job['script'], tuy(job)])
        log('Phim:', kb['ten'], '| Kiểu:', kb['kieu'], '| Profile:', cfg['quality_profile'], f"({cfg['width']}x{cfg['height']}@{FPS}fps, ss={cfg['supersample_scale']}x, pipe={cfg['frame_format']})", '| Câu:', len(kb['loi']), '| Cảnh:', kb['canh'])
        for c in kb.get('tom_tat', []):
            gt = f" | giới thiệu: {c['gioi_thieu']}" if c.get('gioi_thieu') else ''
            log(f"  [Cảnh {c['so']}] {c['ten']} ({c['id']}, {c['buoi']}) | vai: {', '.join(c['vai'])} | {c['so_cau']} câu{gt}")
        if kb['bao']:
            log('Lưu ý kịch bản:', kb['bao'])
        if loi:
            log('Lỗi JS:', loi)
        val = kb.get('validation') or {'ok': bool(kb['loi']), 'counts': {'BLOCKER': 0, 'ERROR': 0, 'WARNING': 0, 'INFO': 0}, 'issues': []}
        json.dump(val, open(f'{tam}/script_validation.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
        if not kb['loi']:
            b.close()
            raise RuntimeError('Kịch bản chưa có câu nào để đọc. Hãy xem QUY_TAC_SCRIPT.md.')
        if not val.get('ok', True):
            b.close()
            raise RuntimeError('Kịch bản lỗi kiểm định (BLOCKER/ERROR): ' + '; '.join(x['message'] for x in val.get('issues', []) if x.get('severity') in ('BLOCKER', 'ERROR'))[:300])

        G, kt = D.doc_giong(kb['loi'], tam)
        if kb['kieu'] == 'ke':
            G = [nhanh(x, 1.08, D.SR) for x in G]
        dai = [round(len(x) / D.SR, 3) for x in G]

        # Căn chỉnh mốc thời gian từng từ theo âm thanh thực qua provider boundary (hoặc fallback tường minh)
        align_provider = job.get('alignment_provider') or os.environ.get('ALIGNMENT_PROVIDER', 'auto')
        word_timings = D.can_chinh_danh_sach(G, kb['loi'], D.SR, provider_name=align_provider)

        tl = pg.evaluate("""([d,wt])=>{
          const t=dungKB(kb,d,wt);
          return{
            T:t.T,noi:t.noi,am:t.am,
            interactionIssues:t.interactionIssues||[],
            shots:t.shots.map(s=>({t0:s.t0,t1:s.t1,co:s.co,k:s.k,intent:s.intent||null})),
            canh:t.canh.map(c=>({t0:c.t0,t1:c.t1,amb:c.amb,id:c.id}))
          };
        }""", [dai, word_timings])

        w, env = D.tron_tieng(tl, G, job.get('nhac') or kb['nhac'], float(job.get('nhac_vol', 50)), tam)
        missing_speech = [{'line_index': idx, 'speaker': kb['loi'][idx].get('ai', 'unknown'), 'text': k['cau']} for idx, k in enumerate(kt) if k.get('mat_tieng')]
        audio_qc = D.kiem_tra_am_thanh(w, tl['T'], stage='pre_loudnorm_mix', missing_speech=missing_speech)
        lufs = cfg.get('audio_lufs', -15.0)
        tp = cfg.get('audio_true_peak', -1.5)
        abr = cfg.get('audio_bitrate', '192k')
        subprocess.run([FF, '-v', 'error', '-y', '-i', w, '-af', f'loudnorm=I={lufs}:TP={tp}', '-ar', str(cfg.get('audio_sample_rate', 44100)), '-c:a', cfg.get('audio_codec', 'aac'), '-b:a', abr, f'{tam}/tieng.m4a'], check=True)
        audio_qc['final_audio_artifact'] = 'tieng.m4a'

        N = max(1, int(round(tl['T'] * FPS)))
        max_chunks = max(1, min(20, int(-(-N // max(1, int(round(KHUC * FPS)))))))
        moc = [N * i // max_chunks for i in range(max_chunks + 1)]
        assert moc[0] == 0 and moc[-1] == N, f'Lỗi chia khung hình: {moc} vs {N}'
        chunks_spec = [{'chunk': i, 'start_frame': moc[i], 'end_frame': moc[i + 1], 'frames': moc[i + 1] - moc[i]} for i in range(max_chunks)]

        manifest = {
            'schema_version': '1.0.0',
            'job_id': job.get('job_id') or os.environ.get('JOB_ID') or 'local',
            'commit_sha': git_sha(),
            'workflow_run_id': os.environ.get('GITHUB_RUN_ID') or 'local',
            'source_hash': sha256_str(job['script']),
            'config_hash': sha256_str(json.dumps(cfg, sort_keys=True)),
            'render_config': cfg,
            'render_backend': backend,
            'python_version': platform.python_version(),
            'ffmpeg_version': tool_version([FF, '-version']),
            'tts_model_version': 'FAKE_TTS' if os.environ.get('FAKE_TTS') else 'vieneu==3.8.7',
            'duration_seconds': tl['T'],
            'total_frames': N,
            'chunks': chunks_spec,
            'audio_qc': audio_qc,
            'word_alignment_sources': sorted(list({wt['source'] for wt in word_timings})),
            'interaction_issues': tl.get('interactionIssues', []),
            'ir_summary': {'title': kb['ten'], 'scenes': kb['canh'], 'lines': len(kb['loi'])}
        }
        json.dump(manifest, open(f'{tam}/job_manifest.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

        json.dump({
            'job': job, 'cfg': cfg, 'dai': dai, 'word_timings': word_timings, 'env': env, 'moc': moc, 'T': tl['T'],
            'kb': {k: kb[k] for k in ('ten', 'kieu', 'bao', 'bai')}, 't0': t0,
            'audio_qc': audio_qc, 'interaction_issues': tl.get('interactionIssues', []),
            'doc_chua_ro': [k['cau'] for k in kt if k['diem'] < .8][:20],
            'cau_mat_tieng': [k['cau'] for k in kt if k.get('mat_tieng')][:20],
            'chua_kiem_giong': any(k.get('chua_kiem') for k in kt)
        }, open(f'{tam}/du_lieu.json', 'w', encoding='utf-8'), ensure_ascii=False)
        json.dump(list(range(max_chunks)), open(f'{tam}/viec.json', 'w'))

        bia_opt = job.get('thumbnail') if isinstance(job.get('thumbnail'), dict) else {}
        if 'thumbnail_seed' in job and 'thumbnailSeed' not in bia_opt:
            bia_opt = {**bia_opt, 'thumbnailSeed': job['thumbnail_seed']}
        bia_res = pg.evaluate("o=>({img:biaKB(o).toDataURL('image/jpeg',.94),info:window.BIA_INFO||null})", bia_opt)
        open(f'{tam}/bia_doc.jpg', 'wb').write(base64.b64decode(bia_res['img'].split(',')[1]))
        if bia_res.get('info') and bia_res['info'].get('selected'):
            sel = bia_res['info']['selected']
            log(f"Ảnh bìa: {sel.get('layout')} | typo: {sel.get('typo')} | điểm: {sel.get('score')} | seed: {bia_res['info'].get('seed')}")
        b.close()
        assert not loi, loi
    log(f"Tiếng xong sau {time.time() - t0:.0f}s, phim {tl['T']:.1f}s ({N} frames @ {FPS}fps), chia {max_chunks} khúc")
    return max_chunks


def canh_treo(startup_s=180):
    m = [time.time(), startup_s]
    def f():
        while True:
            time.sleep(3)
            if time.time() - m[0] > m[1]:
                log(f'Bị treo {m[1]} giây, bỏ lượt này')
                os._exit(3)
    threading.Thread(target=f, daemon=True).start()
    return m


def phan(tam, k):
    d = json.load(open(f'{tam}/du_lieu.json', encoding='utf-8'))
    cfg = d.get('cfg') or lay_cau_hinh(d['job'])
    FPS = int(cfg['fps'])
    fmt = cfg.get('frame_format', 'png')
    nhip = canh_treo(int(cfg.get('startup_timeout_seconds', 180)))
    frame_to = int(cfg.get('frame_timeout_seconds', 120))
    a, c = d['moc'][k], d['moc'][k + 1]
    ra = f'{tam}/hinh_{k:03d}.mp4'
    kf_dir = os.path.join(tam, 'keyframes')
    os.makedirs(kf_dir, exist_ok=True)
    t0 = time.time()

    with sync_playwright() as p:
        b, pg, loi, backend = mo(p, cfg)
        pg.evaluate(DOC, [d['job']['script'], tuy(d['job'])])
        pg.evaluate('([d,wt,e])=>{dungKB(kb,d,wt);ENV_=e}', [d['dai'], d.get('word_timings'), d['env']])

        in_codec = 'png' if fmt == 'png' else 'mjpeg'
        mime = 'image/png' if fmt == 'png' else 'image/jpeg'
        jq = float(cfg.get('jpeg_quality', 0.95))
        ff_cmd = [
            FF, '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', in_codec, '-framerate', str(FPS), '-i', '-',
            '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
            '-colorspace', cfg.get('color_space', 'bt709'),
            '-color_primaries', cfg.get('color_primaries', 'bt709'),
            '-color_trc', cfg.get('color_trc', 'bt709'),
            '-c:v', cfg.get('video_codec', 'libx264'),
            '-crf', str(cfg.get('crf', 18)),
            '-preset', str(cfg.get('preset', 'medium')),
            ra + '.t.mp4'
        ]
        f = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE)
        js_frame = f"t=>veKB(t).toDataURL('{mime}'" + ("" if fmt == 'png' else f",{jq}") + ")"
        for i in range(a, c):
            raw_bytes = base64.b64decode(pg.evaluate(js_frame, i / FPS).split(',')[1])
            f.stdin.write(raw_bytes)
            if i == a or i == (a + c) // 2 or i == c - 1:
                tag = 'start' if i == a else ('mid' if i == (a + c) // 2 else 'end')
                ext = 'png' if fmt == 'png' else 'jpg'
                open(os.path.join(kf_dir, f'chunk_{k:03d}_{tag}.{ext}'), 'wb').write(raw_bytes)
            nhip[:] = [time.time(), frame_to]
            if (i - a) % FPS == 0:
                log(f'khúc {k}: {i - a}/{c - a} ({time.time() - t0:.0f}s)')
        nhip[:] = [time.time(), 180]
        f.stdin.close()
        rc = f.wait()
        b.close()
        assert rc == 0 and not loi, f'ffmpeg rc={rc}, js={loi}'

    os.replace(ra + '.t.mp4', ra)
    meta = {
        'chunk': k, 'start_frame': a, 'end_frame': c, 'frames': c - a,
        'sha256': sha256_file(ra), 'bytes': os.path.getsize(ra),
        'render_seconds': round(time.time() - t0, 2),
        'render_backend': backend, 'frame_format': fmt,
        'fps': FPS, 'crf': cfg.get('crf', 18), 'preset': cfg.get('preset', 'medium')
    }
    json.dump(meta, open(f'{tam}/hinh_{k:03d}.meta.json', 'w', encoding='utf-8'), indent=2)


def kiem_tra_mp4(mp4_path, cfg, expected_T):
    issues = []
    if not os.path.exists(mp4_path):
        return {'ok': False, 'issues': [{'severity': 'BLOCKER', 'code': 'MP4_MISSING', 'message': 'Không tìm thấy file MP4 đầu ra.'}]}
    try:
        out = subprocess.run([FFPROBE, '-v', 'error', '-show_format', '-show_streams', '-of', 'json', mp4_path], capture_output=True, text=True, check=True).stdout
        probe = json.loads(out)
    except Exception as e:
        return {'ok': False, 'issues': [{'severity': 'BLOCKER', 'code': 'FFPROBE_FAILED', 'message': f'ffprobe lỗi: {e}'}]}
    v_streams = [s for s in probe.get('streams', []) if s.get('codec_type') == 'video']
    a_streams = [s for s in probe.get('streams', []) if s.get('codec_type') == 'audio']
    if len(v_streams) != 1:
        issues.append({'severity': 'BLOCKER', 'code': 'INVALID_VIDEO_STREAMS', 'message': f'Cần đúng 1 luồng video, tìm thấy {len(v_streams)}.'})
    if len(a_streams) != 1:
        issues.append({'severity': 'BLOCKER', 'code': 'INVALID_AUDIO_STREAMS', 'message': f'Cần đúng 1 luồng audio, tìm thấy {len(a_streams)}.'})
    vs = v_streams[0] if v_streams else {}
    as_ = a_streams[0] if a_streams else {}
    w = int(vs.get('width', 0) or 0)
    h = int(vs.get('height', 0) or 0)
    if w != 1080 or h != 1920:
        issues.append({'severity': 'BLOCKER', 'code': 'WRONG_DIMENSIONS', 'message': f'Kích thước sai 9:16 1080x1920: nhận {w}x{h}.'})
    dur = float(probe.get('format', {}).get('duration', 0) or 0)
    if expected_T and abs(dur - float(expected_T)) > 0.75:
        issues.append({'severity': 'ERROR', 'code': 'AV_DURATION_MISMATCH', 'message': f'Thời lượng MP4 ({dur:.2f}s) lệch timeline ({expected_T:.2f}s).'})
    return {
        'ok': not any(i['severity'] in ('BLOCKER', 'ERROR') for i in issues),
        'width': w, 'height': h, 'video_codec': vs.get('codec_name'), 'pix_fmt': vs.get('pix_fmt'),
        'fps': vs.get('r_frame_rate'), 'audio_codec': as_.get('codec_name'),
        'duration_seconds': round(dur, 3), 'size_bytes': os.path.getsize(mp4_path),
        'issues': issues
    }


def ghep(tam, out):
    d = json.load(open(f'{tam}/du_lieu.json', encoding='utf-8'))
    cfg = d.get('cfg') or lay_cau_hinh(d['job'])
    os.makedirs(out, exist_ok=True)
    n = len(d['moc']) - 1
    chunk_issues = []
    chunk_metas = []
    for k in range(n):
        fp = f'{tam}/hinh_{k:03d}.mp4'
        mp = f'{tam}/hinh_{k:03d}.meta.json'
        if not os.path.exists(fp):
            chunk_issues.append({'severity': 'BLOCKER', 'code': 'MISSING_CHUNK', 'message': f'Thiếu khúc hình {k:03d}.'})
            continue
        if not os.path.exists(mp):
            chunk_issues.append({'severity': 'ERROR', 'code': 'MISSING_CHUNK_META', 'message': f'Thiếu metadata kiểm tra toàn vẹn cho khúc {k:03d}.'})
        else:
            m = json.load(open(mp, encoding='utf-8'))
            chunk_metas.append(m)
            actual_sha = sha256_file(fp)
            if not m.get('sha256'):
                chunk_issues.append({'severity': 'ERROR', 'code': 'MISSING_CHUNK_CHECKSUM', 'message': f'Thiếu SHA-256 trong metadata của khúc {k:03d}.'})
            elif m['sha256'] != actual_sha:
                chunk_issues.append({'severity': 'BLOCKER', 'code': 'CHUNK_CHECKSUM_MISMATCH', 'message': f'Sai checksum SHA-256 ở khúc {k:03d}.'})
    if any(i['severity'] == 'BLOCKER' for i in chunk_issues):
        raise RuntimeError('; '.join(i['message'] for i in chunk_issues))

    ten = re.sub(r'[^a-z0-9]+', '_', unicodedata.normalize('NFD', d['kb']['ten'].lower().replace('đ', 'd')).encode('ascii', 'ignore').decode()).strip('_')[:50] or 'phim'
    mp4_out = f'{out}/{ten}.mp4'
    open(f'{tam}/ds.txt', 'w').write(''.join(f"file 'hinh_{k:03d}.mp4'\n" for k in range(n)))
    subprocess.run([FF, '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tam}/ds.txt', '-i', f'{tam}/tieng.m4a', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', mp4_out], check=True)

    if os.path.exists(f'{tam}/bia_doc.jpg'):
        shutil.copy2(f'{tam}/bia_doc.jpg', f'{out}/bia_doc.jpg')
        shutil.copy2(f'{tam}/bia_doc.jpg', f'{out}/thumbnail.jpg')
    for fn in ('job_manifest.json', 'script_validation.json'):
        if os.path.exists(f'{tam}/{fn}'):
            shutil.copy2(f'{tam}/{fn}', f'{out}/{fn}')
    if os.path.isdir(f'{tam}/keyframes'):
        shutil.copytree(f'{tam}/keyframes', f'{out}/keyframes', dirs_exist_ok=True)

    probe_qc = kiem_tra_mp4(mp4_out, cfg, d['T'])
    audio_qc = d.get('audio_qc') or {'ok': True, 'issues': []}
    manifest = json.load(open(f'{out}/job_manifest.json', encoding='utf-8')) if os.path.exists(f'{out}/job_manifest.json') else {}
    manifest_issues = []
    if not manifest:
        manifest_issues.append({'severity': 'ERROR', 'code': 'MISSING_MANIFEST', 'message': 'Thiếu job_manifest.json để truy xuất nguồn gốc.'})
    else:
        for req_k in ('source_hash', 'config_hash', 'render_config', 'total_frames'):
            if not manifest.get(req_k):
                manifest_issues.append({'severity': 'ERROR', 'code': 'MISSING_MANIFEST_FIELD', 'message': f'Thiếu trường bắt buộc "{req_k}" trong job_manifest.json.'})
    all_issues = list(chunk_issues) + list(probe_qc.get('issues', [])) + list(audio_qc.get('issues', [])) + list(d.get('interaction_issues', [])) + manifest_issues
    blockers = [i for i in all_issues if i.get('severity') == 'BLOCKER']
    errors = [i for i in all_issues if i.get('severity') == 'ERROR']
    warnings = [i for i in all_issues if i.get('severity') == 'WARNING']
    infos = [i for i in all_issues if i.get('severity') == 'INFO']
    qc_ok = len(blockers) == 0 and len(errors) == 0
    total_render_s = round(sum(m.get('render_seconds', 0) for m in chunk_metas), 2)
    wall_s = round(time.time() - d['t0'], 2)

    qc_report = {
        'ok': qc_ok,
        'blockers': blockers, 'errors': errors, 'warnings': warnings, 'infos': infos,
        'source_hash': manifest.get('source_hash'), 'config_hash': manifest.get('config_hash'),
        'commit_sha': manifest.get('commit_sha', git_sha()), 'workflow_run_id': manifest.get('workflow_run_id', 'local'),
        'output_path': ten + '.mp4',
        'width': probe_qc.get('width'), 'height': probe_qc.get('height'), 'fps': probe_qc.get('fps'),
        'duration_seconds': probe_qc.get('duration_seconds'), 'video_codec': probe_qc.get('video_codec'), 'audio_codec': probe_qc.get('audio_codec'),
        'audio_issues': audio_qc.get('issues', []), 'chunk_issues': chunk_issues, 'interaction_violations': d.get('interaction_issues', []),
        'render_backend': manifest.get('render_backend', phat_hien_backend()),
        'ffmpeg_version': manifest.get('ffmpeg_version', tool_version([FF, '-version'])),
        'python_version': platform.python_version(),
        'tts_model_version': manifest.get('tts_model_version', 'unknown'),
        'render_seconds': total_render_s, 'wall_seconds': wall_s
    }
    json.dump(qc_report, open(f'{out}/qc_report.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    metrics = {
        'quality_profile': cfg['quality_profile'], 'fps': cfg['fps'], 'supersample_scale': cfg['supersample_scale'],
        'frame_format': cfg['frame_format'], 'crf': cfg['crf'], 'preset': cfg['preset'],
        'total_frames': d['moc'][-1], 'chunks': len(chunk_metas),
        'sum_chunk_render_seconds': total_render_s, 'wall_seconds': wall_s,
        'mp4_bytes': probe_qc.get('size_bytes', 0), 'chunk_metrics': chunk_metas
    }
    json.dump(metrics, open(f'{out}/render_metrics.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    info = {
        'ok': qc_ok, 'loai': 'anime', 'che': d['job'].get('che', ''), 'kieu': d['kb']['kieu'], 'title': d['kb']['ten'],
        'seconds': round(d['T'], 1), 'file': ten + '.mp4', 'co_doc': True,
        'quality_profile': cfg['quality_profile'], 'qc_ok': qc_ok,
        'canh_bao': d['kb']['bao'][:30], 'bai': d['kb']['bai'][:3000],
        'doc_chua_ro': d['doc_chua_ro'], 'cau_mat_tieng': d['cau_mat_tieng'], 'chua_kiem_giong': d['chua_kiem_giong'],
        'phut_dung': round(wall_s / 60, 1), 'script': d['job']['script']
    }
    if not qc_ok:
        info['error'] = 'QC gate thất bại: ' + '; '.join(i['message'] for i in (blockers + errors))[:300]
        ghi(out, info)
        raise RuntimeError(info['error'])
    return info


XEM = '''([s,o,b])=>{const kb=docKB(s,o);if(!kb.loi.length)return null;dungKB(kb,kb.loi.map(l=>Math.max(.7,l.loi.split(/\\s+/).length/(kb.kieu==='ke'?4.6:4.2))));ENV_=[.5];
 const S=TL_.shots.filter(s=>s.t1-s.t0>.7).slice(0,60),V=kb.tuVe.slice(0,12),n=S.length+V.length,cot=6,w=360,h=640,a=cvs(cot*w,Math.ceil(n/cot)*h),g=a.getContext('2d');window.XT={S,V,cot,w,h,a,g};return{n:S.length,ve:V.map(v=>v.id),cot,tong:n,ten:kb.ten};}'''
XEM1 = '''i=>{const{S,V,cot,w,h,g}=XT,x=i%cot*w,y=(i/cot|0)*h;if(i<S.length){const s=S[i];veKB(s.t0+(s.t1-s.t0)*.6);g.drawImage(C,x,y,w,h);}else{const v=V[i-S.length];if(v.loai==='nguoi')g.drawImage(anhVai(v.id,w,h),x,y,w,h);else if(v.loai==='do'){g.fillStyle='#efe3ce';g.fillRect(x,y,w,h);g.drawImage(anhVat(v.id,360),x,y+(h-w)/2,w,w);}else{xemCanh(v.id,undefined,1,0);g.drawImage(C,x,y,w,h);}}}'''


def xem(job, out):
    nhip = canh_treo()
    os.makedirs(out, exist_ok=True)
    t0 = time.time()
    cfg = lay_cau_hinh(job)
    with sync_playwright() as p:
        b, pg, loi, _ = mo(p, cfg)
        k = pg.evaluate(XEM, [job['script'], tuy(job), 0])
        if not k:
            return ghi(out, {'ok': False, 'error': 'Kịch bản chưa có câu nào để đọc.'})
        for i in range(k['tong']):
            pg.evaluate(XEM1, i)
            nhip[:] = [time.time(), 90]
        img = base64.b64decode(pg.evaluate("()=>XT.a.toDataURL('image/jpeg',.88)").split(',')[1])
        open(f'{out}/xem.jpg', 'wb').write(img)
        open(f'{out}/storyboard_contact_sheet.jpg', 'wb').write(img)
        b.close()
        assert not loi, loi
    ghi(out, {'ok': True, **k})
    log(f"Vẽ thử {k['tong']} hình: {time.time() - t0:.0f}s")


def ghi(out, info):
    os.makedirs(out, exist_ok=True)
    json.dump(info, open(f'{out}/info.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)


def loi_(e):
    traceback.print_exc()
    return {'ok': False, 'loai': 'anime', 'error': ('' if isinstance(e, RuntimeError) else 'Máy dựng gặp lỗi, hãy gửi dòng này cho Claude: ') + str(e)[:400]}


def kiem_tra_phat_hanh(out_dir, job_id, sha_short='', gh_bin='gh', dry_run=False):
    """Fail-safe Release Gate (P0.5): chỉ cho phép xóa/tạo Release khi qc_report.json, info.json và file MP4 hợp lệ 100%."""
    qc_path = os.path.join(out_dir, 'qc_report.json')
    info_path = os.path.join(out_dir, 'info.json')
    if not os.path.exists(qc_path):
        raise RuntimeError('RELEASE_BLOCKED: Thiếu qc_report.json.')
    if not os.path.exists(info_path):
        raise RuntimeError('RELEASE_BLOCKED: Thiếu info.json.')
    try:
        qc = json.load(open(qc_path, encoding='utf-8'))
        info = json.load(open(info_path, encoding='utf-8'))
    except Exception as e:
        raise RuntimeError(f'RELEASE_BLOCKED: File QC/info JSON bị lỗi định dạng: {e}')
    if not isinstance(qc, dict) or qc.get('ok') is not True:
        raise RuntimeError('RELEASE_BLOCKED: qc_report.json có ok != true.')
    if qc.get('blockers') or qc.get('errors'):
        raise RuntimeError(f"RELEASE_BLOCKED: qc_report.json vẫn còn {len(qc.get('blockers', []))} blockers, {len(qc.get('errors', []))} errors.")
    if not isinstance(info, dict) or info.get('ok') is not True:
        raise RuntimeError('RELEASE_BLOCKED: info.json có ok != true.')
    mp4_name = qc.get('output_path') or info.get('file')
    if not mp4_name:
        raise RuntimeError('RELEASE_BLOCKED: Không có tên file MP4 trong qc_report.json/info.json.')
    mp4_path = os.path.join(out_dir, mp4_name)
    if not os.path.exists(mp4_path) or os.path.getsize(mp4_path) <= 0:
        raise RuntimeError(f'RELEASE_BLOCKED: Thiếu hoặc rỗng file MP4 mục tiêu ({mp4_path}).')

    tag = f'am-{job_id}'
    title = f'{tag} ({sha_short})' if sha_short else tag
    assets = [info_path, qc_path]
    for extra in ('job_manifest.json', 'script_validation.json', 'render_metrics.json', 'thumbnail.jpg'):
        ep = os.path.join(out_dir, extra)
        if os.path.exists(ep):
            assets.append(ep)
    for bia in sorted(glob.glob(os.path.join(out_dir, 'bia_*.jpg'))):
        if bia not in assets:
            assets.append(bia)
    assets.append(mp4_path)

    if dry_run:
        return {'ok': True, 'tag': tag, 'title': title, 'assets': assets}

    subprocess.run([gh_bin, 'release', 'delete', tag, '--yes', '--cleanup-tag'], check=False)
    subprocess.run([gh_bin, 'release', 'create', tag, *assets, '--title', title, '--notes-file', info_path, '--prerelease'], check=True)
    return {'ok': True, 'tag': tag, 'title': title, 'assets': assets}


if __name__ == '__main__':
    A = sys.argv[1:]
    if A[0] == '--xem':
        xem(doc_job(A[1]), A[2]); sys.exit()
    if A[0] == '--phan':
        phan(A[1], int(A[2])); sys.exit()
    try:
        if A[0] == '--kiem-dinh':
            kiem_dinh(doc_job(A[1]), A[2]); sys.exit()
        if A[0] == '--giong':
            giong(doc_job(A[1]), A[2]); sys.exit()
        if A[0] == '--ghep':
            ghi(A[2], ghep(A[1], A[2])); sys.exit()
        if A[0] == '--phat-hanh':
            res = kiem_tra_phat_hanh(A[1], A[2], A[3] if len(A) > 3 else '')
            log(f"Phát hành thành công: {res['tag']} ({len(res['assets'])} assets)")
            sys.exit()
        job = doc_job(A[0]) if A[0].endswith('.json') else {'script': open(A[0], encoding='utf-8-sig').read(), 'che': A[2] if len(A) > 2 else ''}
        out = A[1]; tam = f'{out}/_tam'
        for k in range(giong(job, tam)):
            phan(tam, k)
        ghi(out, ghep(tam, out))
    except Exception as e:
        if A[0] == '--phat-hanh':
            log(str(e)); sys.exit(1)
        ghi(A[2] if A[0].startswith('--') else A[1], loi_(e))
        sys.exit(1)
