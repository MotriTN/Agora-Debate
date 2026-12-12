# Livrable 2 : dépôt GitHub

**Projet :** Hiwar · حوار, la place tunisienne du débat (« Debate, don't fight »)
**Auteur :** Mohamed Trigui, ESC Sfax, 2026–2027

## Lien du dépôt public

**https://github.com/MotriTN/Agora-Debate**

- Branche principale : `main`
- Une branche et une Pull Request par étape, Conventional Commits
- Lancer le site : `python3 -m http.server 8000` puis http://localhost:8000
- Code modérateur de démonstration : `HIWAR-MOD-2026`

## Organisation du code

| Dossier | Contenu |
|---|---|
| `*.html` | 10 pages sémantiques (générées par `tools/build_pages.py`) |
| `css/` | `main.css` (couches `@layer`), `tokens.css`, composants BEM |
| `js/` | Modules ES : données locales, fil de débat, filtres, formulaire, profil, observatoire, modération, accessibilité, thème, menu, effet magnétique |
| `js/ai/` | Aides IA facultatives sur l'appareil |
| `data/` | Contenu JSON (aucun backend) |
| `assets/` | Images optimisées (AVIF/WebP/JPG × 3 tailles), icônes SVG, 2 polices |
| `tools/` | Scripts : pages, images, maquettes, contraste, tests, captures |
| `docs/`, `livrables/` | Documents du cours (sources Markdown et PDF) |

## Historique des Pull Requests

| Date | Pull Request |
|---|---|
| 11/12/2026 23:47 | #1 : docs/cahier |
| 11/12/2026 23:51 | #2 : feat/foundations |
| 11/12/2026 23:53 | #3 : feat/shell-components |
| 11/12/2026 23:59 | #4 : feat/pages |
| 12/12/2026 00:00 | #5 : feat/js |
| 12/12/2026 00:03 | #6 : feat/ai |
| 12/12/2026 00:03 | #7 : feat/extras |
| 12/12/2026 00:05 | #8 : chore/quality |
| 12/12/2026 00:08 | #9 : docs/reports |
| 12/12/2026 02:03 | #10 : feat/supabase-backend |
| 12/12/2026 02:03 | #11 : feat/hiwar |
| 12/12/2026 02:03 | #12 : docs/readme |
| 12/12/2026 02:13 | #13 : docs/deliverables |

## Transparence

Projet réalisé seul (l'énoncé prévoit 3 à 4 membres) avec une forte utilisation de Claude Code : les commits portent la co-signature `Co-Authored-By: Claude`. Voir le livrable 3 (rapport d'intégration de l'IA).
