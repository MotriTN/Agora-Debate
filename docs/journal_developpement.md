# Journal de développement : Agora

Session unique de production avec Claude Code, du **11 décembre 2026 (23 h 44)** au **12 décembre 2026 (≈ 00 h 15)**, heure de Tunis.
Une branche et une Pull Request par phase, fusionnées sur `main`.

| Phase | Branche | PR | Contenu |
|---|---|---|---|
| 0 | `main` | — | Dépôt initialisé (`.gitignore`) |
| 1 | `docs/cahier` | #1 | Cahier des charges, 14 maquettes de zoning générées |
| 2 | `feat/foundations` | #2 | Tokens OKLCH, couches CSS, polices woff2, sprite SVG, 99 images |
| 3 | `feat/shell-components` | #3 | Composants CSS, menu, thème, stockage, annonceur |
| 4 | `feat/pages` | #4 | Données JSON, générateur de pages, 7 pages sans JS |
| 5 | `feat/js` | #5 | Rendu JSON, filtres, vote, formulaire, point d'entrée |
| 6 | `feat/ai` | #6 | 8 modules d'IA embarquée avec replis |
| 7 | `feat/extras` | #7 | View Transitions, animations au défilement, PWA |
| 8 | `chore/quality` | #8 | html-validate, contraste, liens, tests avec/sans JS |
| 9 | `docs/reports` | #9 | Captures, rapports, README, TASKS |

## Incidents et décisions

- **GitHub CLI** : la création de PR via GraphQL était refusée dans l'environnement ; PR ouvertes et fusionnées par l'API REST (`gh api`). La suppression des branches distantes était refusée : les branches fusionnées restent sur le dépôt.
- **Polices** : récupérées depuis npm (`@fontsource-variable/fraunces`, `@fontsource-variable/inter`), seuls les fichiers woff2 latin à graisse variable sont copiés, avec leur licence OFL.
- **Contraste** : terracotta et olive d'origine sous 4,5:1 sur le marbre ; ajout de teintes « 700 » pour le texte.
- **Validation** : règles stylistiques `no-redundant-role` (les `role="list"` sont volontaires pour Safari) et `no-inline-style` (variables CSS `--pro` et `view-transition-name`) désactivées dans `.htmlvalidate.json`.
- **Bug corrigé après captures** : l'attribut `hidden` était écrasé par `display: grid` des composants (barre de progression IA visible) ; règle `[hidden]` ajoutée dans la couche utilities. Ajout des classes `.h3` / `.h4`.
- **Rythme** : à la demande de l'auteur (« faster »), génération par gros lots et livraison supplémentaire en zip.

## Historique des commits

- `23:44` chore: initialize repository with .gitignore
- `23:46` build(tools): add zoning wireframe generator
- `23:46` docs(maquettes): add mobile and desktop zoning for 7 pages
- `23:47` docs(cahier): write cahier des charges with site map, scope and architecture
- `23:47` Merge pull request #1 from MotriTN/docs/cahier
- `23:51` feat(tokens): add primitive and semantic design tokens with dark remap
- `23:51` feat(css): add reset, base typography and self-hosted fonts
- `23:51` feat(layout): add mobile-first layout primitives and utilities
- `23:51` feat(icons): add hand-written SVG sprite and favicon
- `23:51` feat(img): generate palette artwork and PWA icons with cairo + Pillow
- `23:51` docs(readme): add README skeleton
- `23:51` Merge pull request #2 from MotriTN/feat/foundations
- `23:53` feat(components): add button, badge, meter, card, argument, field, accordion, dialog, ai-panel, arena and section styles
- `23:53` feat(js): add storage, theme toggle, mobile menu and announcer modules
- `23:53` Merge pull request #3 from MotriTN/feat/shell-components
- `23:59` feat(data): add 8 motions and pre-recorded arena demo
- `23:59` build(tools): add static page builder with shared shell
- `23:59` feat(pages): add 7 pages that work without JavaScript
- `23:59` Merge pull request #4 from MotriTN/feat/pages
- `00:00` feat(js): render motions and detail from JSON
- `00:00` feat(js): add URL-synced filters for theme, status and search
- `00:00` feat(js): add local vote with live meter
- `00:00` feat(js): add accessible proposal form validation
- `00:00` feat(js): add per-page entry point and service worker registration
- `00:00` Merge pull request #5 from MotriTN/feat/js
- `00:03` feat(ai): add on-device AI core and centralized prompts
- `00:03` feat(ai): add summarizer, steelman and translation on detail page
- `00:03` feat(ai): add arena opponent and structured judge
- `00:03` feat(ai): add tone coach and fallacy check
- `00:03` Merge pull request #6 from MotriTN/feat/ai
- `00:03` feat(extras): add view transitions and scroll-driven animations
- `00:03` feat(pwa): add manifest and offline-first service worker
- `00:03` Merge pull request #7 from MotriTN/feat/extras
- `00:05` chore(html): add html-validate config and fix button types and list label
- `00:05` fix(tokens): give dark sunken surface a primitive token
- `00:05` chore(quality): add contrast checker (all pairs ≥ 4.5:1 in both themes)
- `00:05` chore(quality): add link, import and headless no-JS checks
- `00:05` Merge pull request #8 from MotriTN/chore/quality
