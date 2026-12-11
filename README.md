<p align="center"><img src="assets/img/hero-1200.jpg" alt="Arches stylisées en terracotta, olive et or sur fond de marbre" width="720"></p>

<h1 align="center">Agora</h1>
<p align="center"><strong>Débattre mieux, pas plus fort.</strong><br>Plateforme d'entraînement au débat avec une IA qui tourne sur votre appareil.</p>

<p align="center">
<img alt="HTML5" src="https://img.shields.io/badge/HTML5-natif-B5543A">
<img alt="CSS3" src="https://img.shields.io/badge/CSS3-@layer%20%C2%B7%20OKLCH-6B7F3A">
<img alt="JavaScript" src="https://img.shields.io/badge/JS-modules%20ES-C9A227">
<img alt="WCAG 2.2 AA" src="https://img.shields.io/badge/WCAG-2.2%20AA-1F2328">
<img alt="IA locale" src="https://img.shields.io/badge/IA-sur%20l'appareil-C9A227">
<img alt="Sans framework" src="https://img.shields.io/badge/framework-aucun-6B7F3A">
</p>

<p align="center"><a href="https://motritn.github.io/Agora-Debate/"><strong>Voir le site</strong></a></p>

| 7 pages | 8 motions | 14 composants CSS | 6 fonctions IA | 0 erreur html-validate | 4,5:1 contraste minimum |
|:-:|:-:|:-:|:-:|:-:|:-:|

Projet d'intégration web : **Mohamed Trigui**, ESC Sfax, 2026–2027.

## Fonctionnalités

- **Motions** : 8 questions de société, arguments Pour / Contre, sources, jauge, filtres par thème, statut et mot-clé.
- **Détail** : vote local, résumé IA des deux camps, steelman du camp opposé, traduction EN / AR.
- **Arène** : 3 manches contre un adversaire IA, fiche du juge IA, historique local.
- **Proposer** : formulaire accessible, coach IA de ton et de sophismes.
- **Sans JS** : tout le contenu est en HTML ; **hors ligne** : PWA avec service worker.
- **Thème clair / sombre**, View Transitions, animations au défilement, Popover API, `<dialog>`.

## IA embarquée

| Fonction | Page | API Chrome | Repli |
|---|---|---|---|
| Résumer les deux camps | `debat` | `Summarizer` | Synthèse rédigée |
| Steelman | `debat` | `LanguageModel` | Masqué |
| Traduire EN / AR | `debat` | `LanguageDetector` + `Translator` | Masqué |
| Adversaire | `arene` | `LanguageModel` + `promptStreaming()` | Match de démo |
| Juge | `arene` | `prompt()` + `responseConstraint` | Verdict de démo |
| Coach de ton + sophismes | `proposer` | `LanguageModel` + schéma JSON | Validation classique |

Aucun serveur, aucune clé d'API, aucune bibliothèque : rien ne quitte l'appareil.

## Architecture

```
*.html (7 pages)  manifest.webmanifest  sw.js
css/main.css → @layer reset, tokens, base, layout, components, utilities
css/components/  button header footer motion-card badge meter argument field accordion dialog ai-panel arena sections extras
js/main.js → menu theme a11y storage filters render form vote pwa
js/ai/  ai-core prompts summarize translate steelman arena judge coach
data/  motions.json arena-demo.json
assets/  img (avif/webp/jpg × 480/800/1200)  icons (sprite SVG, PWA)  fonts (Fraunces, Inter woff2)
tools/  build_pages.py generate_images.py generate_maquettes.py contrast-check.mjs check_site.py capture.py
docs/  cahier_des_charges.md maquettes/ rapport_ia.md rapport_presentation.md journal_developpement.md presentation_orale.md captures/
```

## Exigence → fichier

| Exigence | Fichier(s) |
|---|---|
| ≥ 5 pages sémantiques valides, header/nav/footer partagés | `*.html`, `tools/build_pages.py`, `.htmlvalidate.json` |
| Liste ≥ 6 cartes (HTML + JSON) | `debats.html`, `js/render.js`, `data/motions.json` |
| Détail `?id=` + noscript | `debat.html`, `js/render.js` |
| Formulaire | `proposer.html`, `js/form.js` |
| 3 mises en page distinctes | `css/layout.css` (`.l-hero`, `.l-grid`, `.l-sidebar`, `.l-debate`, `.l-arena`) |
| Tokens primitives → sémantiques, thème sombre | `css/tokens.css` |
| @layer, BEM, imbrication native | `css/main.css`, `css/components/*.css` |
| ≥ 5 composants, micro-interactions, reduced-motion | `css/components/*.css`, `css/utilities.css` |
| Mobile-first, Flexbox + Grid, `clamp()`, `@container` | `css/layout.css`, `css/components/motion-card.css`, `css/components/arena.css` |
| `<picture>` avif/webp/jpg, `srcset`/`sizes`, lazy, LCP | `tools/build_pages.py`, `assets/img/`, `tools/generate_images.py` |
| Icônes SVG, 2 polices `font-display: swap` | `assets/icons/sprite.svg`, `css/base.css`, `assets/fonts/` |
| Menu mobile (aria-expanded, Échap, focus) | `js/menu.js`, `css/components/header.css` |
| Thème persistant | `js/theme.js`, `js/storage.js` |
| Rendu JSON par fetch | `js/render.js` |
| Validation de formulaire accessible | `js/form.js`, `css/components/field.css` |
| Lien d'évitement, `:focus-visible`, annonces live | `js/a11y.js`, `css/base.css`, `css/components/header.css` |
| Contraste ≥ 4,5:1 (2 thèmes) | `tools/contrast-check.mjs` |
| IA embarquée | `js/ai/*.js` |
| View Transitions, scroll-driven, Popover, dialog | `css/components/extras.css`, `css/components/dialog.css` |
| PWA | `manifest.webmanifest`, `sw.js`, `js/pwa.js`, `offline.html` |
| Cahier des charges + zoning | `docs/cahier_des_charges.md`, `docs/maquettes/` |
| Rapport IA, rapport de présentation | `docs/rapport_ia.md`, `docs/rapport_presentation.md` |

## Lancer en local

Le site utilise des modules ES et `fetch` : il faut un petit serveur (pas d'ouverture en `file://`).

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

Contrôles qualité :

```bash
npx html-validate *.html
node tools/contrast-check.mjs
python3 tools/check_site.py   # nécessite playwright
```

Pour tester l'IA : Chrome récent sur ordinateur avec l'IA intégrée disponible (voir `chrome://on-device-internals`).

## Crédits

Polices Fraunces et Inter (SIL OFL). Illustrations générées par script. Code généré avec Claude Code, concept décidé avec Claude ; voir [`docs/rapport_ia.md`](docs/rapport_ia.md).
