"""Quality checks: local links/paths, JSON ids, framework imports, then headless Chromium
with and without JavaScript (console errors, h1 count, content present, overflow).

Comment ça marche : un petit serveur HTTP local sert le dossier ; Playwright ouvre chaque
page deux fois (JS activé puis désactivé) et vérifie ce qu'un humain vérifierait à l'œil.
Run: python3 tools/check_site.py
"""
import functools
import http.server
import json
import re
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PAGES = ["index.html", "debats.html", "debat.html", "arene.html", "proposer.html", "profil.html", "observatoire.html", "moderation.html", "a-propos.html", "offline.html"]
problems = []

# 1. Local references in HTML, CSS and sw.js
for f in [*ROOT.glob("*.html"), *ROOT.glob("css/**/*.css"), ROOT / "sw.js"]:
    text = f.read_text(encoding="utf-8")
    refs = re.findall(r'(?:href|src)="([^"#?:]+)', text) + re.findall(r'url\("?([^")]+)', text)
    refs += re.findall(r"(?:srcset)=\"([^\"]+)\"", text)
    if f.name == "sw.js":
        refs = re.findall(r"'([^']+\.[a-z0-9]+)'", text)
    for ref in refs:
        for part in ref.split(","):
            path = part.strip().split(" ")[0]
            if not path or path.startswith(("http", "data:", "mailto:")):
                continue
            if not (f.parent / path).exists() and not (ROOT / path).exists():
                problems.append(f"{f.name}: missing {path}")

# 2. JSON ids vs images and builder slugs
data = json.loads((ROOT / "data/motions.json").read_text(encoding="utf-8"))
for m in data["motions"]:
    if not (ROOT / f"assets/img/motion-{m['id']}-800.jpg").exists():
        problems.append(f"no image for {m['id']}")
    if not 3 <= len(m["pro"]) <= 4 or not 3 <= len(m["con"]) <= 4:
        problems.append(f"{m['id']}: argument count")

# 3. No framework imports
for f in ROOT.glob("js/**/*.js"):
    for line in f.read_text(encoding="utf-8").splitlines():
        if re.search(r"""\bfrom\s+['"](?!\.)|\bimport\(['"](?!\.)|require\(""", line):
            problems.append(f"{f.name}: non-relative import: {line.strip()}")

# 4. Headless browser checks
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


handler = functools.partial(Quiet, directory=str(ROOT))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch()
    for js in (True, False):
        ctx = browser.new_context(java_script_enabled=js, viewport={"width": 390, "height": 844})
        for name in PAGES + ["debat.html?id=military-service", "debats.html?theme=education"]:
            page = ctx.new_page()
            errors = []
            page.on("console", lambda msg, e=errors: msg.type == "error" and e.append(msg.text))
            page.on("pageerror", lambda exc, e=errors: e.append(str(exc)))
            page.goto(f"http://127.0.0.1:8765/{name}", wait_until="networkidle")
            tag = f"{name} ({'JS' if js else 'no-JS'})"
            if page.locator("h1").count() != 1:
                problems.append(f"{tag}: h1 count {page.locator('h1').count()}")
            if page.evaluate("document.documentElement.scrollWidth > innerWidth + 1"):
                problems.append(f"{tag}: horizontal overflow")
            if len(page.inner_text("main")) < 80:
                problems.append(f"{tag}: main looks empty")
            problems.extend(f"{tag}: {e}" for e in errors)
            if js and name.startswith("debat.html?id="):
                if "service" not in page.inner_text("h1").lower():
                    problems.append(f"{tag}: detail not rendered from id")
            if js and name.startswith("debats.html?theme="):
                page.wait_for_timeout(600); visible = page.locator("[data-motion-list] > li").count()
                if visible != 2:
                    problems.append(f"{tag}: filter shows {visible} cards, expected 2")
            page.close()
        ctx.close()
    browser.close()
server.shutdown()

print("\n".join(problems) if problems else "All checks passed")
raise SystemExit(1 if problems else 0)
