"""Real-browser Playwright WebGL Render QA & Boundary Determinism Test Suite (Workstream H2/H4/I3).
Usage:
    python anime/kiem_thu_render.py [out_dir]
"""
import base64, hashlib, json, os, sys, time
import numpy as np  # type: ignore

O = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, O)
import lam_phim as LP  # type: ignore
from playwright.sync_api import sync_playwright  # type: ignore


def decode_png_rgb(png_bytes):
    import subprocess
    proc = subprocess.run(
        [LP.FF, '-v', 'error', '-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
        input=png_bytes, capture_output=True, check=True
    )
    arr = np.frombuffer(proc.stdout, dtype=np.uint8)
    assert arr.size == 1080 * 1920 * 3, f'Expected 1080x1920 RGB24, got {arr.size} bytes'
    return arr.reshape(1920, 1080, 3)


def check_frame_not_blank(rgb, label):
    mean_val = float(rgb.mean())
    std_val = float(rgb.std())
    assert mean_val > 5.0 and std_val > 8.0, f'Frame "{label}" appears blank/black (mean={mean_val:.2f}, std={std_val:.2f})'
    return {'mean': round(mean_val, 2), 'std': round(std_val, 2)}


def run_qa(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    script_office = open(os.path.join(O, 'mau', 'test_a_office.md'), encoding='utf-8').read()
    cfg = LP.lay_cau_hinh({'quality_profile': 'production'})
    t0 = time.time()
    report = {'ok': True, 'profile': cfg['quality_profile'], 'supersample_scale': cfg['supersample_scale'], 'checks': []}

    with sync_playwright() as p:
        b, pg, loi, backend = LP.mo(p, cfg)
        report['render_backend'] = backend
        kb = pg.evaluate(LP.DOC, [script_office, {'kieu': '', 'giongKe': 'Adam bựa'}])
        dai = [2.0 for _ in kb['loi']]
        env = [0.5] * 2400
        pg.evaluate('([d,e])=>{dungKB(kb,d);ENV_=e}', [dai, env])
        T = pg.evaluate('TL_.T')

        # 1. Sample 3 deterministic timestamps (start, mid, late) and verify lossless PNG 1080x1920 non-blank
        timestamps = [('start', 0.4), ('mid', round(T * 0.45, 3)), ('late', round(T * 0.82, 3))]
        for label, ts in timestamps:
            data_url = pg.evaluate("t=>veKB(t).toDataURL('image/png')", ts)
            png_bytes = base64.b64decode(data_url.split(',')[1])
            out_path = os.path.join(out_dir, f'qa_{label}.png')
            open(out_path, 'wb').write(png_bytes)
            rgb = decode_png_rgb(png_bytes)
            stats = check_frame_not_blank(rgb, label)
            report['checks'].append({'name': f'frame_{label}', 't': ts, 'bytes': len(png_bytes), 'sha256': hashlib.sha256(png_bytes).hexdigest()[:16], **stats})

        # 2. Boundary-frame determinism test: render exact same frame timestamp in a fresh browser session
        t_boundary = round(6.0, 3)
        png_a = base64.b64decode(pg.evaluate("t=>veKB(t).toDataURL('image/png')", t_boundary).split(',')[1])
        rgb_a = decode_png_rgb(png_a)
        b.close()
        assert not loi, f'JS errors during session A: {loi}'

        b2, pg2, loi2, _ = LP.mo(p, cfg)
        pg2.evaluate(LP.DOC, [script_office, {'kieu': '', 'giongKe': 'Adam bựa'}])
        pg2.evaluate('([d,e])=>{dungKB(kb,d);ENV_=e}', [dai, env])
        png_b = base64.b64decode(pg2.evaluate("t=>veKB(t).toDataURL('image/png')", t_boundary).split(',')[1])
        rgb_b = decode_png_rgb(png_b)
        b2.close()
        assert not loi2, f'JS errors during session B: {loi2}'

        mae = float(np.mean(np.abs(rgb_a.astype(np.float32) - rgb_b.astype(np.float32))))
        assert mae <= 1.0, f'Chunk boundary determinism failed: MAE={mae:.4f} > 1.0'
        report['checks'].append({'name': 'chunk_boundary_determinism', 't': t_boundary, 'mae': round(mae, 4), 'exact_match': png_a == png_b})

    report['elapsed_seconds'] = round(time.time() - t0, 2)
    json.dump(report, open(os.path.join(out_dir, 'render_qa_report.json'), 'w', encoding='utf-8'), indent=2)
    print(json.dumps(report, indent=2))
    return report


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(O, '_qa_out')
    run_qa(out)
