"""Build the 4 course deliverables as PDF in livrables/ from the Markdown sources in docs/.

How it works: each Markdown file is converted to HTML (python-markdown), styled with a
small print stylesheet in the Hiwar palette, then printed to PDF by headless Chromium
(Playwright). Relative image paths (maquettes, captures) keep working because the
HTML is written next to the sources in docs/.
Run: python3 tools/build_livrables.py   (needs: pip install markdown playwright)
"""
import re
from pathlib import Path

import markdown
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
OUT = ROOT / "livrables"
FILES = [
    ("cahier_des_charges.md", "1_Cahier_des_charges.pdf"),
    ("depot_github.md", "2_Depot_GitHub.pdf"),
    ("rapport_ia.md", "3_Rapport_integration_IA.pdf"),
    ("rapport_presentation.md", "4_Rapport_presentation.pdf"),
]
TREE = """<ul class="tree"><li>Accueil (index.html)<ul><li>Débats (debats.html) → Débat (debat.html?id=…) → Profil (profil.html?u=…)</li>
<li>Lancer un débat (proposer.html)</li><li>Observatoire (observatoire.html)</li><li>Salle d'entraînement (arene.html)</li>
<li>Modération (moderation.html)</li><li>À propos (a-propos.html)</li><li>Hors ligne (offline.html, service worker)</li></ul></li></ul>"""
CSS = """
@page { size: A4; margin: 16mm 14mm; }
body { font-family: Inter, "Segoe UI", Arial, sans-serif; color: #14202E; font-size: 10.5pt; line-height: 1.5; }
h1 { font-family: Georgia, serif; color: #1E5AA8; font-size: 22pt; border-bottom: 3px solid #1E5AA8; padding-bottom: 6px; }
h2 { font-family: Georgia, serif; color: #1E5AA8; font-size: 15pt; margin-top: 22px; break-after: avoid; }
h3, h4 { color: #174A8C; break-after: avoid; }
table { border-collapse: collapse; width: 100%; margin: 10px 0; font-size: 9.5pt; break-inside: auto; }
th, td { border: 1px solid #D5DAE1; padding: 5px 7px; text-align: left; vertical-align: top; }
th { background: #E6EFFB; }
tr { break-inside: avoid; }
code { background: #EEF0F3; padding: 1px 4px; border-radius: 3px; font-size: 9pt; }
pre { background: #EEF0F3; padding: 10px; border-radius: 6px; white-space: pre-wrap; font-size: 8.5pt; }
blockquote { border-left: 4px solid #C9A227; margin: 10px 0; padding: 4px 12px; background: #FBF1D6; }
img { max-width: 100%; height: auto; }
td img { max-height: 230px; }
.cover { text-align: center; padding: 30px 0 10px; color: #5B6573; font-size: 9pt; }
.tree { font-size: 10pt; }
"""


def render(md_text):
    md_text = re.sub(r"```mermaid.*?```", "MERMAID_TREE", md_text, flags=re.S)
    html = markdown.markdown(md_text, extensions=["tables", "fenced_code"])
    return html.replace("<p>MERMAID_TREE</p>", TREE)


def main():
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        for src, pdf in FILES:
            body = render((DOCS / src).read_text(encoding="utf-8"))
            html = f"<!DOCTYPE html><html lang='fr'><head><meta charset='utf-8'><style>{CSS}</style></head><body>{body}" \
                   f"<p class='cover'>Hiwar · حوار · Mohamed Trigui · ESC Sfax 2026–2027 · https://github.com/MotriTN/Agora-Debate</p></body></html>"
            tmp = DOCS / f"_{src}.html"
            tmp.write_text(html, encoding="utf-8")
            page.goto(tmp.as_uri())
            page.wait_for_load_state("networkidle")
            page.pdf(path=str(OUT / pdf), format="A4", print_background=True)
            tmp.unlink()
            print("written", pdf)
        browser.close()


if __name__ == "__main__":
    main()
