"""Quay video lướt qua các cảnh trong kho: python anime/luot_kho.py <file.mp4> [giây mỗi cảnh]"""
import base64, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
O = os.path.dirname(os.path.abspath(__file__)); ra = sys.argv[1]; D = float(sys.argv[2]) if len(sys.argv) > 2 else 1.6
with sync_playwright() as p:
    a = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files']
    try: b = p.chromium.launch(args=a)
    except Exception: b = p.chromium.launch(args=a, channel='chrome')
    pg = b.new_page(); pg.on('pageerror', lambda e: print('LOI', e)); pg.goto('file://' + O + '/xem.html'); pg.evaluate('nap()')
    f = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '24', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-movflags', '+faststart', ra], stdin=subprocess.PIPE); n = int(D * 24); t0 = time.time()
    for ten in pg.evaluate('Object.keys(KHO)'):
        pg.evaluate("t=>{window.S_=moCanh(t)}", ten)
        for i in range(n):
            u = pg.evaluate("""([u,t])=>{const S=S_,g=G0;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;const c={x:0,y:1.35,z:-1,f:1330,hor:930,...(S.cam||{})};c.x+=tr(-.16,.16,u);c.z+=tr(0,.42,u);veCanh(S,g,c,[],t);if(BUOI[S.b].loc==='dem'||S.toi)phuDem(g);else phu(g);thoai(g,S.ten,1780,58);return C.toDataURL('image/jpeg',.92)}""", [i / n, i / 24 + 1])
            f.stdin.write(base64.b64decode(u.split(',')[1]))
        print(ten, round(time.time() - t0), flush=True)
    f.stdin.close(); assert f.wait() == 0; print('xong')
