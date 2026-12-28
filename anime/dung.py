"""Kiểu phim anime: mọi hình vẽ bằng code (nguoi3d.js: người, phong.js: đồ vật trong nhà, canh.js: trời mây cỏ cây).
python anime/dung.py <tên phim> <thư mục ra>                 -> video.mp4
python anime/dung.py <tên phim> <thư mục ra> xem 1.5 4 9     -> xem.jpg (chụp thử vài giây)"""
import base64, io, os, subprocess, sys, time
O = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(O, '..', 'ke_chuyen'))
from playwright.sync_api import sync_playwright
TIENG = {  # nhạc, độ to, tiếng nền [từ, đến, loại], tiếng động [giây, tên, to]
 'canh_dong': ('tuoi_sang', 58, [(0, 6.1, 'que'), (7, 11.5, 'que')], [(.22 + .436 * k, 'buoc', 1.1) for k in range(8)] + [(3.4, 'giay', 1.6), (4.65, 'dau', 1.1), (4.68, 'ting', 1.3), (6.0, 'vut', 1.3), (6.1, 'dau', 1.6), (6.1, 'tram', 1.4), (6.98, 'vut', 1.6), (7.0, 'dau', 1.5), (7.05, 'vo', .5), (7.3, 'ting', 1.5), (7.6, 'vut_nhe', 1.3), (8.4, 'vut_nhe', 1.2)]),
 'phong_tro': ('tram_lang', 56, [(0, 14.4, 'mua')], [(4.15, 'vut_nhe', .4), (8.0, 'dau', .35), (10.75, 'tach', .8), (11.0, 'tach', .6), (12.0, 'tram', .5)]),
 'quan_mi': ('nhe_nhang', 56, [(0, 4.6, 'que'), (4.6, 15.8, 'bep'), (15.8, 21.2, 'mua')], [(4.55, 'vut_nhe', .7)] + [(4.6 + .5 * k, 'buoc', .8) for k in range(5)] + [(8.1, 'tach', 1.0), (13.4, 'tach', .5), (15.8, 'vut_nhe', .4), (19.4, 'ting', .7)]),
}
def main():
    ten, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); FPS = 24
    with sync_playwright() as p:
        a = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--force-color-profile=srgb']
        try: b = p.chromium.launch(args=a)
        except Exception: b = p.chromium.launch(args=a, channel='chrome')
        pg = b.new_page(); loi = []; pg.on('pageerror', lambda e: loi.append(str(e))); pg.goto('file://' + O + '/xem.html'); T = pg.evaluate('t=>nap(t)', ten)
        anh = lambda t: base64.b64decode(pg.evaluate("t=>ve(t).toDataURL('image/jpeg',.93)", t).split(',')[1])
        if len(sys.argv) > 3:
            from PIL import Image
            I = [Image.open(io.BytesIO(anh(float(t)))).resize((540, 960), Image.LANCZOS) for t in sys.argv[4:]]; S = Image.new('RGB', (540 * len(I), 960))
            for i, m in enumerate(I): S.paste(m, (540 * i, 0))
            S.save(f'{out}/xem.jpg', quality=90); print(loi); return
        f = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', f'{out}/hinh.mp4'], stdin=subprocess.PIPE); t0 = time.time(); n = int(T * FPS)
        for i in range(n):
            f.stdin.write(anh(i / FPS))
            if i % 48 == 0: print(i, n, round(time.time() - t0), flush=True)
        f.stdin.close(); assert f.wait() == 0 and not loi, loi
    import dung_phim as D
    nhac, vol, canh, am = TIENG[ten]; w, _ = D.tron_tieng(dict(T=T, noi=[], shots=[], am=[dict(t=a, ten=b, to=c) for a, b, c in am], canh=[dict(t0=a, t1=b, amb=c) for a, b, c in canh]), [], nhac, vol, out)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/hinh.mp4', '-i', w, '-map', '0:v', '-map', '1:a', '-af', 'loudnorm=I=-15:TP=-1.5', '-ar', '44100', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-c:v', 'copy', '-movflags', '+faststart', f'{out}/video.mp4'], check=True); print('xong')
main()
