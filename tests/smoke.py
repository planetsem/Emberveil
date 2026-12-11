"""Headless smoke test for Emberveil.
Run: bash tools/setup.sh && python3 tests/smoke.py [chrome-path] [--quick]
Fails (exit 1) on any page error. Screenshots go to tests/out/."""
import asyncio, sys, pathlib, time, threading, http.server, functools, socketserver
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
THREE = ROOT / '.cache/three/package'
OUT = ROOT / 'tests/out'; OUT.mkdir(parents=True, exist_ok=True)
args = [a for a in sys.argv[1:] if not a.startswith('--')]
CHROME = args[0] if args else None
QUICK = '--quick' in sys.argv
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT)))
PORT = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{PORT}'

async def run(W, H, tag):
    async with async_playwright() as p:
        kw = dict(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'])
        if CHROME: kw['executable_path'] = CHROME
        b = await p.chromium.launch(**kw)
        mobile = W < 600
        ctx = await b.new_context(viewport={'width': W, 'height': H}, has_touch=mobile, is_mobile=mobile)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'fonts.g' not in m.text and 'status of 404' not in m.text else None)
        pg.on('response', lambda r: errs.append('404 ' + r.url) if r.status == 404 and '/music/' not in r.url else None)
        async def route(r):
            u = r.request.url
            if 'three.min.js' in u: await r.fulfill(path=str(THREE / 'build/three.min.js'), content_type='application/javascript')
            elif 'examples/js/' in u: await r.fulfill(path=str(THREE / 'examples/js' / u.split('examples/js/')[1]), content_type='application/javascript')
            elif u.startswith(BASE): await r.continue_()
            else: await r.abort()
        await pg.route('**/*', route)
        t0 = time.time()
        await pg.goto(BASE + '/index.html')
        await pg.wait_for_selector('#title:not(.hidden)', timeout=120000)
        print(tag, 'loaded in', round(time.time() - t0, 1), 's')
        await pg.wait_for_timeout(1500); await pg.screenshot(path=str(OUT / f'{tag}_1_title.png'))
        await pg.click('#bNew'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=str(OUT / f'{tag}_2_intro.png'))
        await pg.click('#skip')
        await pg.wait_for_function("document.body.classList.contains('playing')", timeout=60000)
        await pg.wait_for_timeout(2500); await pg.screenshot(path=str(OUT / f'{tag}_3_village.png'))
        # talk to Maren
        await pg.evaluate("__ev.teleport(-6,246.2); __ev.P.yaw=Math.PI; __ev.CAM.yaw=0")
        await pg.wait_for_timeout(600)
        await pg.keyboard.press('KeyE'); await pg.wait_for_timeout(900)
        await pg.screenshot(path=str(OUT / f'{tag}_4_dialog.png'))
        for _ in range(14):
            await pg.keyboard.press('KeyE'); await pg.wait_for_timeout(450)
        await pg.screenshot(path=str(OUT / f'{tag}_5_after.png'))
        for _ in range(8):
            await pg.keyboard.press('KeyE'); await pg.wait_for_timeout(450)
        # fight near a camp
        await pg.evaluate("__ev.teleport(-140,108); __ev.CAM.yaw=Math.PI; __ev.G.dialog=false")
        await pg.wait_for_timeout(2500)
        await pg.keyboard.down('KeyJ'); await pg.wait_for_timeout(200); await pg.keyboard.up('KeyJ')
        await pg.wait_for_timeout(150); await pg.screenshot(path=str(OUT / f'{tag}_6_combat.png'))
        await pg.wait_for_timeout(1500)
        if not QUICK:
            # tower top + glide
            await pg.evaluate("const t=__ev.TOWERS[0]; __ev.teleport(t.x, t.z+3.9)")
            await pg.wait_for_timeout(500); await pg.keyboard.press('KeyE'); await pg.wait_for_function('__ev.P.state!=="ladder"', timeout=90000); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=str(OUT / f'{tag}_7_tower.png'))
            # the tower plays its cutscene now; skip it like a player would
            await pg.evaluate("if (CINE.on) CINE.skip = true; 0"); await pg.wait_for_function('!CINE.on', timeout=90000); await pg.wait_for_timeout(800)
            await pg.keyboard.press('KeyM'); await pg.wait_for_timeout(700)
            await pg.screenshot(path=str(OUT / f'{tag}_8_map.png'))
            await pg.click('[data-t=settings]'); await pg.wait_for_timeout(300)
            await pg.screenshot(path=str(OUT / f'{tag}_9_settings.png'))
            await pg.click('[data-t=inv]'); await pg.wait_for_timeout(300)
            await pg.screenshot(path=str(OUT / f'{tag}_10_inv.png'))
            if await pg.is_visible('#invClose'): await pg.evaluate('closeInventory(); 0'); await pg.wait_for_timeout(300)
            if await pg.is_visible('#mclose'): await pg.click('#mclose'); await pg.wait_for_timeout(300)
            # night at lake shrine
            await pg.evaluate("__ev.G.clock=22; const s=__ev.SHRINES[1]; __ev.teleport(s.x-12, s.z+12); __ev.CAM.yaw=Math.atan2(-12,12)+Math.PI")
            await pg.wait_for_timeout(2500); await pg.screenshot(path=str(OUT / f'{tag}_11_night.png'))
            # boss
            await pg.evaluate("__ev.G.clock=15; __ev.G.shards=4; __ev.P.maxHp=28; __ev.P.hp=28; __ev.teleport(0,-38); __ev.CAM.yaw=0")
            await pg.wait_for_timeout(9000); await pg.screenshot(path=str(OUT / f'{tag}_12_boss.png'))
            await pg.wait_for_timeout(3000); await pg.screenshot(path=str(OUT / f'{tag}_13_boss2.png'))
        fps = await pg.evaluate("document.querySelector('#fps').textContent")
        print(tag, 'hud fps text:', fps)
        await b.close()
        return errs

async def main():
    bad = False
    for W, H, tag in [(1280, 760, 'desk'), (390, 820, 'phone')]:
        errs = await run(W, H, tag)
        print(tag, 'OK' if not errs else errs[:12]); bad |= bool(errs)
        if QUICK: break
    sys.exit(1 if bad else 0)
asyncio.run(main())
