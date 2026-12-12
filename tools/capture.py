"""Take screenshots of every page: mobile 390 px and desktop 1440 px, light and dark.

Comment ça marche : un serveur local sert le site, Playwright (Chromium headless) ouvre
chaque page avec le thème forcé via localStorage, attend le rendu, coupe les animations
et enregistre une capture pleine page dans docs/captures/.
Run: python3 tools/capture.py
"""
import functools
import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "captures"
PAGES = {"home": "index.html", "debates": "debats.html", "debate": "debat.html?id=phones-in-schools", "arena": "arene.html",
         "start": "proposer.html", "profile": "profil.html", "observatory": "observatoire.html", "moderation": "moderation.html",
         "about": "a-propos.html", "offline": "offline.html"}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 8766), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch()
    for device, size in (("mobile", (390, 844)), ("desktop", (1440, 900))):
        for theme in ("light", "dark"):
            ctx = browser.new_context(viewport={"width": size[0], "height": size[1]}, reduced_motion="reduce",
                                      color_scheme=theme, service_workers="block")
            ctx.add_init_script(f"localStorage.setItem('agora:theme', JSON.stringify('{theme}'))")
            for slug, url in PAGES.items():
                page = ctx.new_page()
                page.goto(f"http://127.0.0.1:8766/{url}", wait_until="networkidle")
                page.evaluate("document.fonts.ready")
                page.wait_for_timeout(300)
                page.screenshot(path=str(OUT / f"{slug}-{device}-{theme}.jpg"), full_page=True, type="jpeg", quality=70)
                page.close()
            ctx.close()
    browser.close()
server.shutdown()
print("captures written to", OUT)
