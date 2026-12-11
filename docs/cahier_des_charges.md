# Cahier des charges : Agora

> « Débattre mieux, pas plus fort. »

Projet d'intégration web, réalisé seul par **Mohamed Trigui** (ESC Sfax, 2026–2027).
Contraintes du cours : HTML5, CSS3 et JavaScript (modules ES) uniquement, sans framework, sans bibliothèque et sans serveur.

## 1. Idée

Agora est une plateforme de débat assistée par une IA **qui tourne sur l'appareil**. L'utilisateur parcourt des motions
(questions de société), lit les arguments Pour et Contre, vote, propose ses propres arguments et s'entraîne dans une
« Arène » contre un adversaire IA, puis reçoit une fiche d'évaluation d'un juge IA.

Toute l'IA passe par les API intégrées à Chrome (Summarizer, LanguageModel, Translator, LanguageDetector). Il n'y a donc
ni serveur, ni clé d'API, ni bibliothèque, et aucune donnée ne quitte l'appareil. Quand ces API sont absentes, le site
reste complet : chaque fonction IA a un repli statique (résumé rédigé à la main, match de démonstration enregistré).

## 2. Public cible

- Lycéens et étudiants de **16 à 25 ans** qui veulent apprendre à argumenter.
- **Clubs de débat** (préparation de tournois, entraînement aux deux camps).
- **Enseignants d'argumentation** (support de cours, exemples d'arguments et de sophismes).

Contexte d'usage : surtout sur mobile, parfois en classe sur ordinateur, parfois avec une connexion faible (d'où la PWA).

## 3. Objectif

Faire pratiquer une argumentation **structurée et respectueuse** :

1. comprendre les deux camps d'une question (lecture, résumé, steelman) ;
2. construire un argument sourcé et sans sophisme (formulaire + coach IA) ;
3. s'entraîner en conditions réelles (Arène en 3 manches + juge).

Indicateurs de réussite : site utilisable sans JavaScript, conforme WCAG 2.2 AA, pages valides W3C, contraste ≥ 4,5:1
dans les deux thèmes, fonctionnement hors ligne après la première visite.

## 4. Arborescence

```mermaid
flowchart TD
    A["Accueil<br/>index.html"] --> B["Motions<br/>debats.html"]
    A --> D["Arène<br/>arene.html"]
    A --> E["Proposer<br/>proposer.html"]
    A --> F["À propos<br/>a-propos.html"]
    B --> C["Détail d'une motion<br/>debat.html?id=…"]
    C --> E
    C --> D
    A -. hors connexion .-> G["Hors ligne<br/>offline.html"]
```

Navigation principale (identique sur toutes les pages) : Accueil · Motions · Arène · Proposer · À propos.

## 5. Contenu

8 motions fictives en français, stockées dans `data/motions.json` **et** recopiées dans le HTML (fonctionnement sans JS) :

| id | Motion | Thème |
|---|---|---|
| `smartphones-lycee` | Faut-il interdire les smartphones au lycée ? | Éducation |
| `ia-examens` | L'IA doit-elle corriger les examens ? | Technologie |
| `teletravail-droit` | Le télétravail doit-il devenir un droit ? | Travail |
| `transports-gratuits` | Faut-il rendre les transports publics gratuits ? | Société |
| `reseaux-age` | Les réseaux sociaux doivent-ils vérifier l'âge ? | Technologie |
| `nucleaire-avenir` | Le nucléaire est-il une énergie d'avenir ? | Environnement |
| `notes-ecole` | Faut-il supprimer les notes à l'école ? | Éducation |
| `vote-obligatoire` | Le vote doit-il être obligatoire ? | Société |

Chaque motion contient : thème, statut (ouvert / clos), contexte, 3 à 4 arguments Pour et 3 à 4 arguments Contre (pseudonyme
de l'auteur, nombre de votes), une synthèse rédigée à la main et des sources.

## 6. Périmètre fonctionnel

| Page | Mise en page | Fonctions retenues | Sans JavaScript |
|---|---|---|---|
| `index.html` Accueil | Hero + sections | Hero, 3 motions tendance, « Comment ça marche » en 3 étapes, appel à l'Arène, promesse de confidentialité | Statique |
| `debats.html` Motions | Grille de cartes + barre latérale de filtres | 8 cartes (titre, badge thème, jauge Pour/Contre, nombre d'arguments), filtres thème / statut / recherche | Cartes en HTML ; formulaire GET `?theme=&q=` lu par JS |
| `debat.html?id=` Détail | Deux colonnes Pour / Contre + panneau IA | Contexte, arguments, sources, vote local, résumé IA, steelman, traduction EN/AR | `<noscript>` : liens vers les 8 motions + fiche statique de repli |
| `arene.html` Arène | Fil de discussion + tableau de score | Choix de la motion et du camp, 3 manches contre l'IA, fiche du juge dans un `<dialog>`, historique en localStorage | Match de démonstration pré-enregistré |
| `proposer.html` Formulaire | Formulaire + aside de règles | Nom, email, motion, camp, argument (≥ 80 caractères), URL de source, consentement ; coach de ton et détection de sophismes | Validation native ; JS affiche la confirmation et enregistre en localStorage |
| `a-propos.html` | Colonne unique + FAQ `<details>` | Fonctionnement de l'IA locale, confidentialité, compatibilité, accessibilité, crédits | Statique |
| `offline.html` | Message centré | Page de repli PWA | Statique |

Trois mises en page distinctes au minimum : **hero + sections** (accueil), **grille de cartes** (motions),
**deux colonnes** (détail, arène, formulaire).

### Hors périmètre

Comptes utilisateurs, serveur, base de données partagée, modération réelle, API d'IA dans le cloud, API IA encore en
phase d'essai (Writer, Rewriter, Proofreader).

## 7. IA embarquée (`js/ai/`)

| # | Fonction | Page | API | Repli |
|---|---|---|---|---|
| 1 | Résumer chaque camp | `debat` | `Summarizer` (key-points, markdown, short) | Synthèse rédigée à la main |
| 2 | Steelman du camp opposé | `debat` | `LanguageModel` + prompt système | Bouton masqué |
| 3 | Traduire un argument EN / AR | `debat` | `LanguageDetector` + `Translator` ; arabe en `lang="ar" dir="rtl"` | Bouton masqué |
| 4 | Adversaire IA | `arene` | `LanguageModel.create({initialPrompts})` + `promptStreaming()` | Match de démonstration |
| 5 | Juge IA | `arene` | `prompt()` + `responseConstraint` (schéma JSON) | Fiche de la démo |
| 6 | Coach de ton + sophismes | `proposer` | `LanguageModel` + schéma `{tone, fallacies[], suggestion}` | Validation classique |

Règles communes (`ai-core.js`) : détection par `'X' in self` puis `availability()` ; contrôles IA affichés seulement si
le résultat n'est pas `unavailable` ; session créée au clic ; progression du téléchargement dans un `<progress>` via
`monitor` ; flux dans une région `aria-live="polite"` avec `aria-busy` ; bouton Stop (`AbortController`) ; mention
« Généré par IA locale — peut contenir des erreurs » ; session détruite à la fin ; prompts et schémas centralisés dans
`js/ai/prompts.js`.

## 8. Charte graphique

Palette reprise de ma précédente application Agora et adaptée (valeurs hex converties en OKLCH dans `css/tokens.css`) :

| Primitive | Clair | Sombre | Rôle sémantique |
|---|---|---|---|
| Terracotta | `#B5543A` | `#E08A6E` | `--color-accent`, `--color-con` |
| Olive | `#6B7F3A` | `#A3B56B` | `--color-pro` |
| Or | `#C9A227` | `#E3C35A` | `--color-ai` |
| Marbre / fond sombre | `#F7F3EE` | `#16130F` | `--color-bg` |
| Encre | `#1F2328` | `#EDE7DF` | `--color-text` |

Les teintes sont ajustées si besoin pour atteindre 4,5:1 sur chaque paire de texte (vérifié par `tools/contrast-check.mjs`).
Pour et Contre ne sont **jamais** signalés par la couleur seule : icône + libellé à chaque fois.

Typographie (2 polices auto-hébergées en woff2, `font-display: swap`) : **Fraunces** pour les titres, **Inter** pour le texte.
Échelle fluide `--font-size-0..6` en `clamp()`, espacements `--space-1..10`, rayons `--radius-1..3`.

## 9. Architecture

```
index.html debats.html debat.html arene.html proposer.html a-propos.html offline.html
manifest.webmanifest  sw.js  README.md  TASKS.md  .gitignore
css/
  main.css                 # @layer reset, tokens, base, layout, components, utilities; + @import
  reset.css tokens.css base.css layout.css utilities.css
  components/              # button, nav, motion-card, badge, meter, argument, field,
                           # accordion, dialog, ai-panel, chat, scoreboard, popover…
js/
  main.js                  # initialisation par page via body[data-page]
  menu.js theme.js a11y.js storage.js filters.js render.js form.js vote.js pwa.js
  ai/ ai-core.js prompts.js summarize.js translate.js steelman.js arena.js judge.js coach.js
data/ motions.json arena-demo.json
assets/ img/ (avif + webp + jpg en 480/800/1200)  icons/ (sprite SVG)  fonts/ (woff2)
tools/ generate_maquettes.py generate_images.py contrast-check.mjs capture.py
docs/ cahier_des_charges.md maquettes/ rapport_ia.md rapport_presentation.md
      journal_developpement.md presentation_orale.md captures/
```

### Ordre des couches CSS

`@layer reset, tokens, base, layout, components, utilities;` : nommage BEM avec préfixe `c-` pour les composants,
`l-` pour la mise en page, `u-` pour les utilitaires ; imbrication CSS native ; aucun `!important`.

Jetons sur deux niveaux : **primitives** (`--terracotta-600`, `--space-4`, `--font-size-2`) puis **sémantiques**
(`--color-bg`, `--color-text`, `--color-accent`, `--color-pro`, `--color-con`, `--color-ai`, `--gap-section`…). Le thème sombre
ne remappe que les jetons sémantiques, sous `[data-theme="dark"]` et `prefers-color-scheme: dark`, avec `color-scheme`.

### Modules JavaScript

| Module | Rôle |
|---|---|
| `main.js` | Lit `body[data-page]` et initialise les modules utiles à la page |
| `menu.js` | Menu mobile : `aria-expanded`, Échap, retour du focus |
| `theme.js` | Bascule clair / sombre, mémorisée en localStorage, défaut système |
| `a11y.js` | Annonceur `aria-live` partagé |
| `storage.js` | Lecture / écriture localStorage protégées par try/catch |
| `render.js` | `fetch` de `data/motions.json` et rendu des cartes et du détail |
| `filters.js` | Filtres thème / statut / recherche, synchronisés avec l'URL |
| `vote.js` | Vote local Pour / Contre |
| `form.js` | Validation accessible (`aria-invalid`, `aria-describedby`, statut live) |
| `pwa.js` | Enregistrement du service worker |
| `ai/*` | Fonctions IA embarquées (voir § 7) |

### Responsive

Mobile d'abord ; points de rupture vers 40, 64 et 80 rem ; Flexbox + Grid ; grille de cartes
`repeat(auto-fill, minmax(min(100%, 18rem), 1fr))` ; requêtes de conteneur sur la carte motion (horizontale dès 28 rem)
et sur le tableau de score de l'Arène.

### Améliorations progressives

View Transitions entre documents (titre de carte → h1 du détail), animations pilotées par le défilement dans
`@supports` (jauges, apparition des sections, barre de lecture), API Popover (filtres mobiles, info IA, partage),
`<dialog>` (fiche du juge, confirmation), PWA (manifeste, service worker, page hors ligne, chemins relatifs pour GitHub Pages).

## 10. Accessibilité (WCAG 2.2 AA)

Repères (`header`, `nav`, `main`, `footer`), un seul h1 par page, titres dans l'ordre, textes alternatifs, libellés de
formulaire, contraste ≥ 4,5:1 dans les deux thèmes, cibles ≥ 24 × 24 px, navigation complète au clavier sans piège,
lien d'évitement, `:focus-visible` visible, attribut `lang`, animations coupées sous `prefers-reduced-motion`.

## 11. Maquettes (zoning)

Fils de fer générés par `tools/generate_maquettes.py` : boîtes étiquetées, sans style.

### Accueil
![Accueil mobile](maquettes/accueil-mobile.svg) ![Accueil desktop](maquettes/accueil-desktop.svg)

### Motions
![Motions mobile](maquettes/debats-mobile.svg) ![Motions desktop](maquettes/debats-desktop.svg)

### Détail d'une motion
![Détail mobile](maquettes/debat-mobile.svg) ![Détail desktop](maquettes/debat-desktop.svg)

### Arène
![Arène mobile](maquettes/arene-mobile.svg) ![Arène desktop](maquettes/arene-desktop.svg)

### Proposer
![Proposer mobile](maquettes/proposer-mobile.svg) ![Proposer desktop](maquettes/proposer-desktop.svg)

### À propos
![À propos mobile](maquettes/a-propos-mobile.svg) ![À propos desktop](maquettes/a-propos-desktop.svg)

### Hors ligne
![Hors ligne mobile](maquettes/offline-mobile.svg) ![Hors ligne desktop](maquettes/offline-desktop.svg)

## 12. Planning

Une branche et une Pull Request par phase : cahier des charges → fondations → coquille et composants → pages → JavaScript →
IA embarquée → extras natifs → qualité → rapports. Détail dans `TASKS.md` et `docs/journal_developpement.md`.
