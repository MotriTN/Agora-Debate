# Cahier des charges : Hiwar · حوار

> **Debate, don't fight.** نتناقشو، ما نتخاصموش

Projet d'intégration web réalisé seul par **Mohamed Trigui** (ESC Sfax, 2026–2027).
Contraintes du cours : HTML5, CSS3 et JavaScript (modules ES) uniquement, sans framework ni bibliothèque. **Aucun backend** : le contenu est dans `data/*.json` et dans le HTML, les contributions sont enregistrées dans le navigateur ; chaque page reste utilisable sans JavaScript.

## 1. Idée

Hiwar (حوار, « dialogue ») est la place publique tunisienne du débat d'idées : un réseau ouvert, **sans compte**, où chacun peut lancer un débat, défendre son camp avec des sources, réfuter un argument précis et déclarer « J'ai changé d'avis » quand un argument l'a convaincu. Les positions sont anonymes ; ceux qui le souhaitent indiquent leur génération et leur gouvernorat pour montrer **comment la Tunisie pense**.

L'IA reste discrète : quelques aides facultatives, exécutées sur l'appareil (API intégrées à Chrome), repliées sous les arguments humains.

## 2. Public cible

- Jeunes de **16 à 30 ans** (Gen Z et Millennials), principalement sur mobile.
- Leurs parents et aînés (Gen X, 58+), pour confronter les générations.
- Clubs de débat, enseignants, associations, chercheurs (données ouvertes).

## 3. Objectifs

1. Offrir un espace de débat **respectueux** où l'on attaque les idées, jamais les personnes.
2. Rendre visible la diversité d'opinion entre **générations** et **régions** (côte / intérieur).
3. Valoriser le changement d'avis comme une force.
4. Respecter les contraintes tunisiennes : anonymat, multilinguisme, débit mobile limité, cadre légal sur la diffamation.

Indicateurs : pages valides W3C, WCAG 2.2 AA, contraste ≥ 4,5:1 dans les deux thèmes, fonctionnement sans JS, lecture hors ligne.

## 4. Arborescence

```mermaid
flowchart TD
    A["Accueil<br/>index.html"] --> B["Débats<br/>debats.html"]
    A --> E["Lancer un débat<br/>proposer.html"]
    A --> O["Observatoire<br/>observatoire.html"]
    A --> D["Salle d'entraînement<br/>arene.html"]
    A --> F["À propos<br/>a-propos.html"]
    B --> C["Débat<br/>debat.html?id=…"]
    C --> P["Profil<br/>profil.html?u=…"]
    A --> P
    A --> M["Modération<br/>moderation.html"]
    A -. hors connexion .-> G["Hors ligne<br/>offline.html"]
```

## 5. Contenu de départ

8 motions tunisiennes (fictives mais réalistes), avec contexte, 3 arguments par camp, synthèse, sources et répartition par génération :

| id | Motion | Thème |
|---|---|---|
| `bac-25-percent` | Supprimer la règle des 25 % au bac ? | Éducation |
| `private-tutoring` | Interdire aux enseignants de donner des cours particuliers à leurs élèves ? | Éducation |
| `brain-drain` | Les médecins et ingénieurs formés gratuitement doivent-ils servir en Tunisie avant d'émigrer ? | Économie |
| `derja-at-school` | Enseigner la Derja comme langue écrite ? | Culture |
| `wedding-costs` | Encourager un plafond des dépenses de mariage ? | Société |
| `water-pricing` | Augmenter le prix de l'eau face à la sécheresse ? | Environnement |
| `interior-investment` | Priorité d'investissement public aux régions intérieures ? | Économie |
| `military-service` | Un service civique ouvert à toutes et tous ? | Société |

## 6. Périmètre fonctionnel

| Page | Mise en page | Fonctions | Sans JS |
|---|---|---|---|
| Accueil | Hero + sections | Voix, tendances, activité en direct, débats divisés, thèmes, étapes | Contenu statique |
| Débats | Grille + barre latérale | Tri (tendance, récents, divisés, actifs), filtres, recherche | Cartes statiques, formulaire GET |
| Débat | Deux colonnes Pour / Contre | Position, courbe, générations, réfutations, votes, changement d'avis, signalement, outils modérateur | Débat d'exemple + liens `<noscript>` |
| Lancer un débat | Formulaire + aside | Motion, thème, contexte, premier argument, source, sujet sensible, charte | Validation native |
| Profil | Colonne + aside | Statistiques, édition, génération et gouvernorat facultatifs, classement | Classement statique |
| Observatoire | Sections de données | Totaux, opinion par thème, changements d'avis, fossé générationnel, export CSV/JSON | Chiffres statiques |
| Modération | Colonne + aside | Code modérateur, file de signalements, actions, journal public | Texte explicatif |
| Salle d'entraînement | Fil + tableau de score | Entraînement privé contre l'IA locale, fiche du juge | Match de démonstration |
| À propos | Colonne unique + FAQ | Charte, lignes rouges, contexte tunisien, confidentialité, accessibilité | Statique |
| Hors ligne | Message centré | Repli PWA | Statique |

### Contraintes tunisiennes prises en compte

- **Anonymat** : ni compte, ni email, ni téléphone ; identité d'appareil (UUID + secret dont seule l'empreinte est stockée).
- **Lignes rouges** : pas de personnes nommées, pas de régionalisme (jihawiya), pas d'attaque contre une religion, pas de diffamation ; la loi tunisienne sanctionne la diffamation et les fausses informations en ligne (dont le décret-loi 2022-54).
- **Langues** : Derja (lettres arabes ou latines), arabe standard, français, anglais ; `dir="auto"` sur les textes des utilisateurs.
- **Générations et régions** : facultatives, uniquement dans des totaux anonymes.
- **Navigation mobile** : barre d'onglets en bas d'écran, menu « Plus » accessible.
- **Débit** : mobile d'abord, mode « Data saver » qui masque les images décoratives.

### Hors périmètre

Comptes et mots de passe, messagerie privée, publicité, IA dans le cloud, application mobile native.

## 7. Architecture technique

```
*.html (10 pages générées par tools/build_pages.py)   manifest.webmanifest   sw.js
css/main.css → @layer reset, tokens, base, layout, components, utilities
js/main.js (initialisation par page)   js/api.js (données locales)   js/identity.js
js/thread.js filters.js home.js form.js profile.js observatory.js moderation.js magnetic.js
js/ai/ ai-core prompts summarize steelman translate coach arena judge
data/ motions.json arena-demo.json
assets/ img (avif/webp/jpg × 480/800/1200) icons fonts
tools/ build_pages.py generate_images.py generate_maquettes.py contrast-check.mjs check_site.py capture.py
```

- **Données (sans backend)** : le contenu de départ est dans `data/motions.json` et recopié dans le HTML. Avec JavaScript, il est chargé par `fetch()` puis enregistré dans `localStorage` ; toutes les actions (débat, argument, vote, signalement, modération) modifient cette copie locale avec les règles qu'appliquerait un serveur : identité d'appareil, longueur, mots interdits (dont Derja), limites de publication, débats clos. Le prototype montre l'expérience complète sur un appareil ; le partage entre utilisateurs demanderait un serveur, exclu par le cours.
- **Modération** : masquage automatique à 3 signalements ; rôle modérateur par code d'invitation ; journal public.
- **CSS** : jetons sur deux niveaux (primitives OKLCH → rôles sémantiques), thème sombre par remappage, BEM `c-` / `l-` / `u-`, imbrication native, sans `!important`, container queries (carte, tableau de score).
- **Extras** : View Transitions, animations au défilement, Popover API, `<dialog>`, PWA, effet magnétique (pointeur fin uniquement, coupé sous `prefers-reduced-motion`).

## 8. Charte graphique

| Rôle | Clair | Sombre |
|---|---|---|
| Accent (bleu Sidi Bou Saïd) | `#1E5AA8` | `#7FB2F0` |
| Contre (rouge du drapeau) | `#B3122E` | `#F28B8B` |
| Pour (olive) | `#5E7032` | `#A3B56B` |
| IA (sable) | `#8A6512` | `#E3C35A` |
| Fond (chaux) / texte | `#F8F6F1` / `#14202E` | `#0E1520` / `#E8EDF3` |

Polices : **Fraunces** (titres) et **Inter** (texte), woff2 auto-hébergées, `font-display: swap`. Illustrations générées par script : portes de Sidi Bou Saïd, arcades de médina, mosaïques, oliveraies, dunes, jasmin, lanternes. Pour et Contre sont toujours accompagnés d'une icône et d'un libellé.

## 9. Accessibilité

Repères ARIA, un h1 par page, titres ordonnés, textes alternatifs, libellés, contraste ≥ 4,5:1 (vérifié par script), cibles ≥ 24 px, clavier complet, lien d'évitement, `:focus-visible`, annonces `aria-live`, `lang` et `dir` corrects pour l'arabe.

## 10. Maquettes (zoning)

Générées par `tools/generate_maquettes.py`.

| Page | Mobile | Desktop |
|---|---|---|
| Accueil | ![](maquettes/accueil-mobile.svg) | ![](maquettes/accueil-desktop.svg) |
| Débats | ![](maquettes/debats-mobile.svg) | ![](maquettes/debats-desktop.svg) |
| Débat | ![](maquettes/debat-mobile.svg) | ![](maquettes/debat-desktop.svg) |
| Salle d'entraînement | ![](maquettes/arene-mobile.svg) | ![](maquettes/arene-desktop.svg) |
| Lancer un débat | ![](maquettes/proposer-mobile.svg) | ![](maquettes/proposer-desktop.svg) |
| Profil | ![](maquettes/profil-mobile.svg) | ![](maquettes/profil-desktop.svg) |
| Observatoire | ![](maquettes/observatoire-mobile.svg) | ![](maquettes/observatoire-desktop.svg) |
| Modération | ![](maquettes/moderation-mobile.svg) | ![](maquettes/moderation-desktop.svg) |
| À propos | ![](maquettes/a-propos-mobile.svg) | ![](maquettes/a-propos-desktop.svg) |
| Hors ligne | ![](maquettes/offline-mobile.svg) | ![](maquettes/offline-desktop.svg) |

## 11. Évolution du projet

V1 « Agora » (plateforme d'entraînement au débat avec IA, PR #1–#9) → V2 réseau social (modération, observatoire) → V3 **Hiwar**, adaptation tunisienne (PR #10–#13) → mise en conformité « aucun backend » (PR #14). Détails dans `journal_developpement.md`.
