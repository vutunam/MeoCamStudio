"""Chụp các cảnh trong kho: python anime/chup_kho.py <thư mục ra> [tên cảnh[:buổi] ...]"""
import base64, io, os, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
O = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    a = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files']
    try: b = p.chromium.launch(args=a)
    except Exception: b = p.chromium.launch(args=a, channel='chrome')
    pg = b.new_page(); pg.on('pageerror', lambda e: print('LOI', e)); pg.goto('file://' + O + '/xem.html'); pg.evaluate('nap()')
    ds = sys.argv[2:] or pg.evaluate("Object.keys(KHO)"); I = []
    for d in ds:
        t = time.time(); ten, _, buoi = d.partition(':')
        try: u = pg.evaluate("([a,b])=>xemCanh(a,b||undefined).toDataURL('image/jpeg',.92)", [ten, buoi])
        except Exception as e: print(ten, 'HONG', str(e)[:300]); continue
        m = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))); m.save(f"{out}/{d.replace(':', '_')}.jpg", quality=92); I.append(m.resize((405, 720), Image.LANCZOS)); print(d, round(time.time() - t, 1), flush=True)
    c = min(6, len(I)); S = Image.new('RGB', (405 * c, 720 * -(-len(I) // c)))
    for i, m in enumerate(I): S.paste(m, (405 * (i % c), 720 * (i // c)))
    S.save(f'{out}/bang.jpg', quality=88)
