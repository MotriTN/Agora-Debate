<p align="center"><img src="assets/img/hero-1200.jpg" alt="A blue Sidi Bou Said door in a whitewashed wall under pink bougainvillea" width="720"></p>

<h1 align="center">Hiwar · حوار</h1>

<p align="center"><strong>Debate, don't fight.</strong> · نتناقشو، ما نتخاصموش<br>
Tunisia's open debate square: every generation, every region, no account.</p>

<p align="center">
<img alt="HTML5" src="https://img.shields.io/badge/HTML5-native-1E5AA8">
<img alt="CSS3" src="https://img.shields.io/badge/CSS3-@layer%20%C2%B7%20OKLCH-6B7F3A">
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES%20modules-C9A227">
<img alt="No backend" src="https://img.shields.io/badge/backend-none-B3122E">
<img alt="WCAG 2.2 AA" src="https://img.shields.io/badge/WCAG-2.2%20AA-14202E">
<img alt="No framework" src="https://img.shields.io/badge/framework-none-5B6573">
</p>

| 10 pages | 8 Tunisian debates | Generations & regions | Moderator role | Open data | 0 html-validate errors |
|:-:|:-:|:-:|:-:|:-:|:-:|

Web integration project by **Mohamed Trigui**, ESC Sfax, 2026–2027. Built with native HTML, CSS and JavaScript (ES modules): no framework, no library.

---

## Contents

[Why Hiwar](#why-hiwar) · [Features](#features) · [Screenshots](#screenshots) · [Run it](#run-it) · [Architecture](#architecture) · [Data & privacy](#data--privacy) · [Quality](#quality) · [Requirements → files](#requirements--files) · [Deliverables](#deliverables) · [History](#project-history) · [Credits](#credits)

## Why Hiwar

*Hiwar* (حوار) means **dialogue**. Online debate in Tunisia often turns into insults, regionalism or personal attacks, and many people stay silent for fear of being exposed. Hiwar offers the opposite: an open square where anyone can argue with sources, rebut a precise point, and say **“Changed my mind”** when someone convinced them. Stances are anonymous; people may add their generation and governorate so everyone can see **how Tunisia thinks**: where Gen Z and their parents agree, where the coast and the interior part ways.

## Features

**Debate between people**
- Start a debate (a closed question), post arguments of at least 80 characters with an optional source, **rebut** a specific argument.
- Write in **Derja** (Arabic or Latin letters), **Arabic**, **French** or **English**; right-to-left text is handled automatically (`dir="auto"`).
- **Convincing** votes, **Changed my mind** (switches your stance and credits the author), live For/Against meter, 14-day opinion curve.
- Feeds sorted **Trending / New / Divided / Active**, themes, search, profiles, leaderboard, live “N new arguments” pill when online.

**How Tunisia thinks**
- Optional, anonymous **generation** (Gen Z, Millennials, Gen X, 58+) and **governorate** (24 + abroad).
- Each debate shows **how generations stand**; the **Observatory** shows the generation gap, where minds change, the most convincing arguments and opinion by theme, with **CSV / JSON** export.

**Safe and local**
- **No account**: no email, no phone number, no password. Each device has an anonymous identity.
- **Charter red lines**: no named individuals, no regionalism (*jihawiya*), no attacks on religion, no defamation. Insult filter in English, French and Derja.
- **Sensitive topic** flag with a visible notice. **Data saver** mode for limited mobile data.

**Transparent moderation**
- 3 reports automatically hide a post. Moderators (invite code) review a queue: hide, restore, dismiss, close / reopen, pin, write the official summary, block a spamming device (read-only).
- Every action is published in the **public moderation log**.

**AI in the background, people first**
- Optional helpers that run **on the device** (Chrome built-in AI), folded away under the human arguments: thread summary, the other side's best case, tone & fallacy check, French / Arabic translation, private practice room.
- They never vote, never post and never judge public debates.

**Native web extras**
- **App-like mobile navigation**: bottom tab bar with an accessible “More” menu (`aria-expanded`, Esc, focus return).
- Opening `index.html` directly as a file shows a clear message explaining how to run it.
- Works **without JavaScript** (static content), **offline reading** (PWA), dark mode, cross-document **View Transitions**, scroll-driven animations, **Popover API**, `<dialog>`, container queries, **magnetic hover effect** (disabled on touch screens and with reduced motion).

## Screenshots

| Home | Debate | Observatory |
|:-:|:-:|:-:|
| ![Home](docs/captures/home-desktop-light.jpg) | ![Debate](docs/captures/debate-desktop-light.jpg) | ![Observatory](docs/captures/observatory-desktop-light.jpg) |
| **Moderation** | **Mobile, dark** | **Start a debate** |
| ![Moderation](docs/captures/moderation-desktop-light.jpg) | ![Mobile dark](docs/captures/debate-mobile-dark.jpg) | ![Start a debate](docs/captures/start-desktop-light.jpg) |

All 40 captures (10 pages × mobile / desktop × light / dark): [`docs/rapport_presentation.md`](docs/rapport_presentation.md).

## Run it

ES modules and `fetch()` need a small local server (opening the file directly will not work):

```bash
git clone https://github.com/MotriTN/Agora-Debate.git
cd Agora-Debate
python3 -m http.server 8000
# open http://localhost:8000
```

There is **no server**: the starting debates come from `data/motions.json` and everything you post is saved in your browser (`localStorage`). A banner says so, with a *Reset data* button.

**Test both roles:** open the site in a normal window (member) and a private window, then go to *Moderation* and enter the demo code **`HIWAR-MOD-2026`**.

## Architecture

```
index.html debats.html debat.html proposer.html profil.html observatoire.html
moderation.html arene.html a-propos.html offline.html     (generated by tools/build_pages.py)
manifest.webmanifest  sw.js
css/
  main.css            @layer reset, tokens, base, layout, components, utilities
  tokens.css          primitives (OKLCH) → semantic roles, dark theme remap
  components/*.css    button header footer motion-card badge meter argument field accordion
                      dialog ai-panel arena sections social extras
js/
  main.js             per-page init (body[data-page]), data saver, magnetic effect, shell
  api.js              data layer: loads data/motions.json, stores contributions in localStorage
  identity.js         anonymous device identity (UUID + random username)
  thread.js filters.js home.js form.js profile.js observatory.js moderation.js magnetic.js
  menu.js theme.js a11y.js storage.js render.js pwa.js
  ai/                 ai-core prompts summarize steelman translate coach arena judge
data/                 motions.json  arena-demo.json   (static content + demo seed)
assets/               img (avif/webp/jpg × 480/800/1200)  icons (SVG sprite, PWA)  fonts (woff2)
tools/                build_pages.py generate_images.py generate_maquettes.py
                      contrast-check.mjs check_site.py capture.py
docs/                 course documents (Markdown sources)
livrables/            the 4 deliverables as PDF, ready to submit
```

## Data & privacy

- **No backend** (course constraint): static HTML + `data/*.json`; contributions live in the visitor's browser (`localStorage`), so the prototype shows the full experience on one device.
- **No account, no email, no phone, no cookie, no analytics.** Each device gets a random identity (`js/identity.js`).
- The data layer (`js/api.js`) applies the rules a server would: text length, insult filter (English, French, Derja), posting limits, closed debates, auto-hide on report, moderator-only actions with a public log.
- Optional generation and governorate only feed anonymous totals.
- To share debates between users, only `js/api.js` would need a server behind it; the pages would not change.

## Quality

```bash
npx html-validate *.html          # 0 errors on 10 pages
node tools/contrast-check.mjs      # every text pair ≥ 4.5:1 in light and dark themes
python3 tools/check_site.py        # links, paths, imports, headless Chromium with and without JS
python3 tools/capture.py           # regenerate the 40 screenshots
```

## Requirements → files

| Requirement | Where |
|---|---|
| ≥ 5 semantic, valid pages with shared header / nav / footer | `*.html`, `tools/build_pages.py`, `.htmlvalidate.json` |
| List page (≥ 6 cards, static + JSON), detail page `?id=` with `<noscript>`, form page | `debats.html`, `debat.html`, `proposer.html`, `js/filters.js`, `js/thread.js`, `js/form.js` |
| 3+ distinct layouts | `css/layout.css` (`.l-hero`, `.l-grid`, `.l-sidebar`, `.l-debate`, `.l-split`) |
| Two-level tokens, dark theme | `css/tokens.css` |
| `@layer`, BEM, native nesting, ≥ 5 components, micro-interactions, reduced motion | `css/main.css`, `css/components/*.css`, `css/utilities.css` |
| Mobile-first, Flexbox + Grid, fluid units, container queries | `css/layout.css`, `css/components/motion-card.css`, `css/components/arena.css` |
| `<picture>` avif/webp/jpg, `srcset` + `sizes`, lazy loading, LCP priority | `tools/build_pages.py`, `tools/generate_images.py`, `assets/img/` |
| SVG icons, 2 self-hosted fonts with `font-display: swap` | `assets/icons/sprite.svg`, `css/base.css`, `assets/fonts/` |
| Mobile menu (`aria-expanded`, Esc, focus return), persisted theme | `js/menu.js`, `js/theme.js` |
| JSON rendering with `fetch` | `js/api.js`, `js/render.js` |
| Accessible form validation (`aria-invalid`, `aria-describedby`, live status) | `js/form.js`, `css/components/field.css` |
| Skip link, `:focus-visible`, live announcements, targets ≥ 24 px | `js/a11y.js`, `css/base.css`, `css/components/header.css` |
| Contrast ≥ 4.5:1 in both themes | `tools/contrast-check.mjs` |
| No framework, no backend (content in JSON + HTML) | `data/motions.json`, `js/api.js`, `*.html` |
| Extras: View Transitions, scroll-driven animations, Popover, dialog, PWA | `css/components/extras.css`, `css/components/dialog.css`, `sw.js`, `manifest.webmanifest` |

## Deliverables

| Deliverable | Ready-to-submit PDF | Source |
|---|---|---|
| Cahier des charges (idea, audience, goals, site map, scope, architecture, design, zoning) | [`1_Cahier_des_charges.pdf`](livrables/1_Cahier_des_charges.pdf) | [`docs/cahier_des_charges.md`](docs/cahier_des_charges.md) |
| Zoning wireframes, mobile + desktop, 10 pages | included in the cahier | [`docs/maquettes/`](docs/maquettes/) |
| AI integration report (tools, verbatim prompts, validation, rejected proposals) | [`3_Rapport_integration_IA.pdf`](livrables/3_Rapport_integration_IA.pdf) | [`docs/rapport_ia.md`](docs/rapport_ia.md) |
| Presentation report (40 screenshots + functional descriptions) | [`4_Rapport_presentation.pdf`](livrables/4_Rapport_presentation.pdf) | [`docs/rapport_presentation.md`](docs/rapport_presentation.md) |
| Public GitHub repository link + Git history | [`2_Depot_GitHub.pdf`](livrables/2_Depot_GitHub.pdf) | this repository |
| Development journal | — | [`docs/journal_developpement.md`](docs/journal_developpement.md) |
| 5-minute oral script + likely questions | — | [`docs/presentation_orale.md`](docs/presentation_orale.md) |
| Task plan | — | [`TASKS.md`](TASKS.md) |

The course documents are written in French; the interface and code are in English.

> **Transparency.** This project was built by one student (the brief plans groups of 3–4) with heavy use of Claude Code, as declared in the AI report. The author's own validation (W3C, Axe, keyboard tests, code walkthrough) is tracked in the checklists of `docs/rapport_ia.md`.

## Project history

1. **Agora (V1, PRs #1–#9):** AI-assisted debate training site in French, built phase by phase from the course brief.
2. **Social network (V2):** debates without login, moderator role, Observatory, English interface. A Supabase backend was prototyped and tested, then removed (see 4).
3. **Hiwar (V3, PRs #10–#13):** Tunisian identity and debates, generations and regions, local constraints, people-first design.
4. **Compliance (PR #14):** re-checked against the brief; backend removed (“Aucun backend”), local data only, PDF deliverables in `livrables/`.

## Credits

Design and development: **Mohamed Trigui**, ESC Sfax, 2026–2027. Fonts: Fraunces and Inter (SIL Open Font License). Artwork generated by script (`tools/generate_images.py`). Code generated with Claude Code from decisions made with Claude; see [`docs/rapport_ia.md`](docs/rapport_ia.md). Starting debates and usernames are fictional.
